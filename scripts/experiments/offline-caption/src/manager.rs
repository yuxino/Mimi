//! One app-private pack. The caller provides a read-only, flat wire cache.
//! Only the small receipt is replaced; an unpublished generation is never leased.
use flate2::read::MultiGzDecoder;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{
    fs::{self, File, TryLockError},
    io::{self, Read, Seek, Write},
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicBool, Ordering},
        Mutex,
    },
};

const MANIFEST: &str = include_str!("../pack.json");
const RESERVE: u64 = 256 * 1024 * 1024;
const PREFIX: &str = "generation-";

#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error("offline pack in use")]
    Busy,
    #[error("installation cancelled")]
    Cancelled,
    #[error("insufficient free disk space")]
    Disk,
    #[error("invalid pack manifest, path or receipt")]
    Invalid,
    #[error("pack size or SHA-256 mismatch")]
    Integrity,
    #[error("offline pack I/O failed")]
    Io(#[from] io::Error),
}

#[derive(Deserialize)]
struct Pack {
    id: String,
    version: String,
    files: Vec<Asset>,
}

#[derive(Deserialize)]
struct Asset {
    name: String,
    wire_name: String,
    wire_bytes: u64,
    disk_bytes: u64,
    wire_sha256: String,
    sha256: String,
}

#[derive(Serialize, Deserialize)]
struct Receipt {
    generation: String,
    version: String,
    manifest_sha256: String,
}

pub struct Manager {
    root: PathBuf,
    pack: Pack,
    revision: String,
    cancelled: Mutex<bool>,
}

pub struct Lease {
    path: PathBuf,
    _lock: File,
}

impl Lease {
    pub fn path(&self) -> &Path {
        &self.path
    }
}

fn leaf(name: &str) -> bool {
    !name.is_empty()
        && !name.starts_with('.')
        && !name.ends_with('.')
        && name
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"._-".contains(&b))
}

fn directory(path: &Path) -> Result<(), Error> {
    fs::symlink_metadata(path)?
        .is_dir()
        .then_some(())
        .ok_or(Error::Invalid)
}

fn regular(path: &Path, len: u64) -> Result<(), Error> {
    let meta = fs::symlink_metadata(path)?;
    (meta.is_file() && meta.len() == len)
        .then_some(())
        .ok_or(Error::Integrity)
}

/// Enforce the uncompressed limit *before* writing each block, including when
/// the gzip header/trailer reports misleading lengths. Never buffer a full model.
fn verify(
    mut input: impl Read,
    mut output: impl Write,
    mut remaining: u64,
    expected: &str,
    mut progress: impl FnMut(u64) -> Result<(), Error>,
) -> Result<(), Error> {
    let mut sha = Sha256::new();
    let mut buf = [0; 64 * 1024];
    loop {
        let n = input.read(&mut buf)?;
        if n == 0 {
            break;
        }
        remaining = remaining.checked_sub(n as u64).ok_or(Error::Integrity)?;
        progress(n as u64)?;
        sha.update(&buf[..n]);
        output.write_all(&buf[..n])?;
    }
    if remaining != 0 || format!("{:x}", sha.finalize()) != expected {
        return Err(Error::Integrity);
    }
    Ok(())
}

impl Manager {
    pub fn new(root: PathBuf) -> Result<Self, Error> {
        Self::from_manifest(root, MANIFEST)
    }

    fn from_manifest(root: PathBuf, manifest: &str) -> Result<Self, Error> {
        let pack: Pack = serde_json::from_str(manifest).map_err(|_| Error::Invalid)?;
        if !leaf(&pack.id)
            || pack.version.is_empty()
            || pack.files.is_empty()
            || pack
                .files
                .iter()
                .any(|f| !leaf(&f.name) || !leaf(&f.wire_name))
        {
            return Err(Error::Invalid);
        }
        fs::create_dir_all(&root)?;
        directory(&root)?;
        let root = root.join(&pack.id);
        fs::create_dir_all(&root)?;
        directory(&root)?;
        Ok(Self {
            root,
            pack,
            revision: format!("{:x}", Sha256::digest(manifest)),
            cancelled: Mutex::new(false),
        })
    }

    // Independent handles let concurrent recognizers retain shared leases even
    // if their original manager has been dropped. Never wait on a UI callback.
    fn lock(&self, shared: bool) -> Result<File, Error> {
        directory(&self.root)?;
        let path = self.root.join(".lock");
        if fs::symlink_metadata(&path).is_ok_and(|m| !m.is_file()) {
            return Err(Error::Invalid);
        }
        let lock = File::options()
            .read(true)
            .write(true)
            .create(true)
            .truncate(false)
            .open(path)?;
        let result = if shared {
            lock.try_lock_shared()
        } else {
            lock.try_lock()
        };
        result.map_err(|err| match err {
            TryLockError::WouldBlock => Error::Busy,
            TryLockError::Error(err) => Error::Io(err),
        })?;
        Ok(lock)
    }

    fn receipt(&self) -> Result<Option<Receipt>, Error> {
        let path = self.root.join("current");
        let meta = match fs::symlink_metadata(&path) {
            Err(err) if err.kind() == io::ErrorKind::NotFound => return Ok(None),
            other => other?,
        };
        if !meta.is_file() || meta.len() > 4096 {
            return Err(Error::Invalid);
        }
        let receipt: Receipt =
            serde_json::from_slice(&fs::read(path)?).map_err(|_| Error::Invalid)?;
        if !leaf(&receipt.generation) || !receipt.generation.starts_with(PREFIX) {
            return Err(Error::Invalid);
        }
        Ok(Some(receipt))
    }

    fn current(&self, hash: bool) -> Result<PathBuf, Error> {
        directory(&self.root)?;
        let receipt = self.receipt()?.ok_or(Error::Invalid)?;
        if receipt.version != self.pack.version || receipt.manifest_sha256 != self.revision {
            return Err(Error::Invalid);
        }
        let path = self.root.join(receipt.generation);
        directory(&path)?;
        for asset in &self.pack.files {
            let file = path.join(&asset.name);
            regular(&file, asset.disk_bytes)?;
            if hash {
                verify(
                    File::open(file)?,
                    io::sink(),
                    asset.disk_bytes,
                    &asset.sha256,
                    |_| Ok(()),
                )?;
            }
        }
        Ok(path)
    }

    /// Fast presence check only. Every consumer must acquire a verified lease.
    pub fn installed(&self) -> bool {
        self.current(false).is_ok()
    }

    pub fn lease(&self) -> Result<Lease, Error> {
        let lock = self.lock(true)?;
        Ok(Lease {
            path: self.current(true)?,
            _lock: lock,
        })
    }

    pub fn cancel(&self) {
        *self.cancelled.lock().unwrap() = true;
    }

    fn check_cancelled(&self, cancel: &AtomicBool) -> Result<(), Error> {
        if cancel.load(Ordering::Acquire) || *self.cancelled.lock().unwrap() {
            Err(Error::Cancelled)
        } else {
            Ok(())
        }
    }

    pub fn install(
        &self,
        source: &Path,
        free_disk_bytes: u64,
        callback: impl Fn(u64, u64),
    ) -> Result<(), Error> {
        self.install_cancellable(source, free_disk_bytes, callback, &AtomicBool::new(false))
    }

    /// The caller owns a fresh flag per request, including while queued on
    /// spawn_blocking. Never reset it when the worker finally obtains the lock.
    pub fn install_cancellable(
        &self,
        source: &Path,
        free_disk_bytes: u64,
        callback: impl Fn(u64, u64),
        cancel: &AtomicBool,
    ) -> Result<(), Error> {
        if cancel.load(Ordering::Acquire) {
            return Err(Error::Cancelled);
        }
        let _lock = {
            let mut cancelled = self.cancelled.lock().unwrap();
            let lock = self.lock(false)?;
            *cancelled = false;
            lock
        };
        self.check_cancelled(cancel)?;
        let old = self.receipt()?;
        let (total, needed) = self
            .pack
            .files
            .iter()
            .try_fold((0_u64, RESERVE), |(wire, disk), f| {
                Some((
                    wire.checked_add(f.wire_bytes)?,
                    disk.checked_add(f.disk_bytes)?,
                ))
            })
            .ok_or(Error::Invalid)?;
        if free_disk_bytes < needed {
            return Err(Error::Disk);
        }
        directory(source)?;
        let stage = tempfile::Builder::new()
            .prefix(PREFIX)
            .tempdir_in(&self.root)?;
        let mut done = 0;
        for asset in &self.pack.files {
            self.check_cancelled(cancel)?;
            let path = source.join(&asset.wire_name);
            regular(&path, asset.wire_bytes)?;
            let mut wire = File::open(path)?;
            let mut output = File::create_new(stage.path().join(&asset.name))?;
            let progress = |n| {
                done += n;
                callback(done, total);
                self.check_cancelled(cancel)
            };
            if asset.wire_name.ends_with(".gz") {
                // Verify compressed data before passing any of it to the decoder.
                verify(
                    &mut wire,
                    io::sink(),
                    asset.wire_bytes,
                    &asset.wire_sha256,
                    progress,
                )?;
                wire.rewind()?;
                verify(
                    MultiGzDecoder::new(wire),
                    &mut output,
                    asset.disk_bytes,
                    &asset.sha256,
                    |_| self.check_cancelled(cancel),
                )?;
            } else {
                // Identical raw payloads need one read and one digest, even for
                // the large ASR file. A lease still verifies the persisted file.
                if asset.wire_bytes != asset.disk_bytes || asset.wire_sha256 != asset.sha256 {
                    return Err(Error::Integrity);
                }
                verify(
                    wire,
                    &mut output,
                    asset.wire_bytes,
                    &asset.wire_sha256,
                    progress,
                )?;
            }
            output.sync_all()?;
        }
        let receipt = Receipt {
            generation: stage
                .path()
                .file_name()
                .unwrap()
                .to_string_lossy()
                .into_owned(),
            version: self.pack.version.clone(),
            manifest_sha256: self.revision.clone(),
        };
        let mut next = tempfile::NamedTempFile::new_in(&self.root)?;
        next.write_all(&serde_json::to_vec(&receipt).map_err(|_| Error::Invalid)?)?;
        next.as_file().sync_all()?;
        {
            let cancelled = self.cancelled.lock().unwrap();
            if *cancelled || cancel.load(Ordering::Acquire) {
                return Err(Error::Cancelled);
            }
            next.persist(self.root.join("current"))
                .map_err(|e| Error::Io(e.error))?;
            let _ = stage.keep();
        }
        // A failed cleanup cannot roll back an already committed receipt.
        if let Some(old) = old {
            let path = self.root.join(old.generation);
            if directory(&path).is_ok() {
                let _ = fs::remove_dir_all(path);
            }
        }
        Ok(())
    }

    pub fn remove(&self) -> Result<(), Error> {
        let _lock = self.lock(false)?;
        if let Some(receipt) = self.receipt()? {
            let path = self.root.join(receipt.generation);
            if path.try_exists()? {
                directory(&path)?;
                fs::remove_dir_all(path)?;
            }
            fs::remove_file(self.root.join("current"))?;
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use flate2::{write::GzEncoder, Compression};
    use serde_json::{json, Value};
    use std::cell::Cell;

    fn sample() -> (tempfile::TempDir, Value) {
        let source = tempfile::tempdir().unwrap();
        let payload = b"model";
        let mut encoder = GzEncoder::new(Vec::new(), Compression::fast());
        encoder.write_all(payload).unwrap();
        let wire = encoder.finish().unwrap();
        fs::write(source.path().join("x.gz"), &wire).unwrap();
        let manifest = json!({
            "id":"test", "version":"1", "files":[{
                "name":"x","wire_name":"x.gz","disk_bytes":payload.len(),"wire_bytes":wire.len(),
                "wire_sha256":format!("{:x}", Sha256::digest(&wire)),
                "sha256":format!("{:x}", Sha256::digest(payload))
            }]
        });
        (source, manifest)
    }

    fn manager(root: &Path, manifest: &Value) -> Manager {
        Manager::from_manifest(root.into(), &manifest.to_string()).unwrap()
    }

    #[test]
    fn embedded_manifest_loads_without_downloading() {
        let root = tempfile::tempdir().unwrap();
        let m = Manager::new(root.path().into()).unwrap();
        assert!(!m.installed());
        assert!(m.lease().is_err());
    }

    #[test]
    fn request_cancelled_before_worker_start_never_opens_source() {
        let root = tempfile::tempdir().unwrap();
        let (source, manifest) = sample();
        let m = manager(root.path(), &manifest);
        let cancel = AtomicBool::new(true);
        assert!(matches!(
            m.install_cancellable(&source.path().join("absent"), 0, |_, _| panic!(), &cancel),
            Err(Error::Cancelled)
        ));
        assert_eq!(fs::read_dir(&m.root).unwrap().count(), 0);
        let next = AtomicBool::new(false);
        assert!(matches!(
            m.install_cancellable(
                source.path(),
                u64::MAX,
                |_, _| next.store(true, Ordering::Release),
                &next
            ),
            Err(Error::Cancelled)
        ));
        assert!(!m.installed());
        assert!(matches!(
            m.install(source.path(), 256 * 1024 * 1024, |_, _| panic!()),
            Err(Error::Disk)
        ));
        m.install(source.path(), RESERVE + 5, |_, _| {}).unwrap();
        assert!(m.installed());
    }

    #[test]
    fn raw_file_requires_matching_wire_and_disk_integrity() {
        let root = tempfile::tempdir().unwrap();
        let (source, mut manifest) = sample();
        fs::write(source.path().join("x"), b"model").unwrap();
        let asset = &mut manifest["files"][0];
        asset["wire_name"] = json!("x");
        asset["wire_bytes"] = asset["disk_bytes"].clone();
        asset["wire_sha256"] = asset["sha256"].clone();
        let good = manager(root.path(), &manifest);
        good.install(source.path(), u64::MAX, |_, _| {}).unwrap();
        manifest["files"][0]["sha256"] = json!("bad");
        let bad = manager(root.path(), &manifest);
        assert!(matches!(
            bad.install(source.path(), u64::MAX, |_, _| {}),
            Err(Error::Integrity)
        ));
        fs::write(source.path().join("x"), b"bogus").unwrap();
        assert!(matches!(
            good.install(source.path(), u64::MAX, |_, _| {}),
            Err(Error::Integrity)
        ));
        assert!(good.lease().is_ok());
    }

    #[test]
    fn simultaneous_leases_block_mutation_across_managers() {
        let root = tempfile::tempdir().unwrap();
        let (source, manifest) = sample();
        let m = manager(root.path(), &manifest);
        let other = manager(root.path(), &manifest);
        let last = Cell::new(0);
        m.install(source.path(), u64::MAX, |n, total| {
            assert!(last.replace(n) < n && n <= total);
            assert!(matches!(other.lease(), Err(Error::Busy)));
            assert!(matches!(m.remove(), Err(Error::Busy)));
            assert!(matches!(
                m.install(source.path(), u64::MAX, |_, _| {}),
                Err(Error::Busy)
            ));
        })
        .unwrap();
        assert_eq!(
            last.get(),
            manifest["files"][0]["wire_bytes"].as_u64().unwrap()
        );
        let a = m.lease().unwrap();
        let b = other.lease().unwrap();
        assert_eq!(fs::read(a.path().join("x")).unwrap(), b"model");
        assert!(matches!(
            other.install(source.path(), u64::MAX, |_, _| {}),
            Err(Error::Busy)
        ));
        drop(a);
        assert!(matches!(m.remove(), Err(Error::Busy)));
        drop(b);
        m.remove().unwrap();
        other.remove().unwrap();
        assert!(!other.installed());
        assert!(source.path().join("x.gz").exists());
    }

    #[test]
    fn failed_update_keeps_old_generation_and_retry_publishes_once() {
        let root = tempfile::tempdir().unwrap();
        let (source, mut manifest) = sample();
        let old = manager(root.path(), &manifest);
        old.install(source.path(), u64::MAX, |_, _| {}).unwrap();
        let old_path = old.lease().unwrap().path().to_owned();
        manifest["version"] = json!("2");
        let new = manager(root.path(), &manifest);
        assert!(!new.installed());
        assert!(matches!(
            new.install(source.path(), RESERVE + 4, |_, _| panic!()),
            Err(Error::Disk)
        ));
        assert!(matches!(
            new.install(source.path(), RESERVE + 5, |_, _| new.cancel()),
            Err(Error::Cancelled)
        ));
        for (field, bad) in [
            ("wire_sha256", json!("bad")),
            ("sha256", json!("bad")),
            ("disk_bytes", json!(4)),
        ] {
            let mut broken = manifest.clone();
            broken["files"][0][field] = bad;
            let m = manager(root.path(), &broken);
            assert!(matches!(
                m.install(source.path(), u64::MAX, |_, _| {}),
                Err(Error::Integrity)
            ));
            assert_eq!(old.lease().unwrap().path(), old_path);
        }
        assert_eq!(
            fs::read_dir(&old.root)
                .unwrap()
                .flatten()
                .filter(|e| e.path().is_dir())
                .count(),
            1
        );
        new.install(source.path(), RESERVE + 5, |_, _| {}).unwrap();
        assert!(!old_path.exists());
        assert!(new.installed());
        let file = new.lease().unwrap().path().join("x");
        fs::write(&file, b"bogus").unwrap();
        assert!(matches!(new.lease(), Err(Error::Integrity)));
        fs::write(file, b"lost").unwrap();
        assert!(!new.installed());
    }

    #[test]
    fn paths_cannot_escape_the_pack() {
        let root = tempfile::tempdir().unwrap();
        let (source, mut manifest) = sample();
        let m = manager(root.path(), &manifest);
        manifest["files"][0]["wire_name"] = json!("../outside");
        assert!(Manager::from_manifest(root.path().into(), &manifest.to_string()).is_err());
        fs::write(
            m.root.join("current"),
            br#"{"generation":"generation-foo/../..","version":"1","manifest_sha256":"bad"}"#,
        )
        .unwrap();
        assert!(matches!(m.remove(), Err(Error::Invalid)));
        assert!(m.install(source.path(), u64::MAX, |_, _| {}).is_err());
    }

    #[cfg(unix)]
    #[test]
    fn rejects_symlink_in_cache() {
        let root = tempfile::tempdir().unwrap();
        let (source, manifest) = sample();
        let file = source.path().join("x.gz");
        let target = source.path().join("real");
        fs::rename(&file, &target).unwrap();
        std::os::unix::fs::symlink(target, file).unwrap();
        let m = manager(root.path(), &manifest);
        assert!(m.install(source.path(), u64::MAX, |_, _| {}).is_err());
        assert!(!m.installed());
    }
}
