//! Bounded, transient application ownership for a private Core Audio tap.
//! Process metadata stays local and never enters diagnostics or persisted settings.
use super::macos_tap::property;
use super::SystemAudioCaptureError;
use crate::core::audio::system_audio_target::{
    application_owns_audio_process, application_owns_responsible_audio_process,
};
use objc2::rc::Retained;
use objc2_app_kit::NSRunningApplication;
use objc2_core_audio::*;
use objc2_core_foundation::{CFRetained, CFString};
use objc2_foundation::NSString;
use std::path::PathBuf;
use std::ptr::NonNull;
use std::sync::OnceLock;

const MAX_AUDIO_PROCESSES: usize = 4096;

/// Both capture backends retain the original application, not just its PID.
/// AppKit can reuse a PID or change it after automatic termination.
#[derive(Clone, PartialEq)]
pub(super) struct CaptureInstance {
    app: Retained<NSRunningApplication>,
    pid: i32,
}

impl CaptureInstance {
    pub(super) fn new(app: Retained<NSRunningApplication>) -> Option<Self> {
        let pid = app.processIdentifier();
        (pid > 0 && !app.isTerminated()).then_some(Self { app, pid })
    }

    pub(super) fn is_current(&self) -> bool {
        !self.app.isTerminated()
            && self.app.processIdentifier() == self.pid
            && NSRunningApplication::runningApplicationWithProcessIdentifier(self.pid)
                .is_some_and(|current| current == self.app && !current.isTerminated())
    }

    fn owner(&self) -> Option<Owner> {
        if !self.is_current() {
            return None;
        }
        let path = self
            .app
            .bundleURL()
            .and_then(|url| url.path())
            .map(|path| PathBuf::from(path.to_string()))
            .filter(|path| path.is_absolute() && path.parent().is_some());
        Some(Owner {
            pid: self.pid,
            path,
        })
    }
}

#[derive(PartialEq)]
struct Owner {
    pid: i32,
    path: Option<PathBuf>,
}

/// Build both allowlists from the same live instances on each pass. Do not
/// retain detached roots or pair a missing bundle URL with a sibling's PID.
fn scan_live_owners<T>(
    apps: &[T],
    identify: impl Fn(&T) -> Option<Owner>,
    scan: impl FnOnce(&[i32], &[PathBuf]) -> Result<Vec<AudioObjectID>, SystemAudioCaptureError>,
) -> Result<Vec<AudioObjectID>, SystemAudioCaptureError> {
    let live: Vec<_> = apps
        .iter()
        .filter_map(|app| Some((app, identify(app)?)))
        .collect();
    if live.is_empty() {
        return Err(SystemAudioCaptureError::ApplicationUnavailable);
    }
    let pids: Vec<_> = live.iter().map(|(_, owner)| owner.pid).collect();
    let paths: Vec<_> = live
        .iter()
        .filter_map(|(_, owner)| owner.path.clone())
        .collect();
    let result = scan(&pids, &paths);
    // The process list is not atomic. Discard the whole pass on an exit,
    // identity change or move, even if another instance is still running.
    if live
        .into_iter()
        .any(|(app, before)| identify(app) != Some(before))
    {
        return Err(SystemAudioCaptureError::ApplicationUnavailable);
    }
    result
}

/// Keep the first inclusion list for the entire selection, including provider
/// retries. Neither a reused PID nor a matching bundle ID proves continuity.
/// Both backends validate before creating a native stream or tap.
pub(super) fn validate_instances<T: Clone + PartialEq>(
    original: &OnceLock<Vec<T>>,
    current: &[T],
) -> Result<(), SystemAudioCaptureError> {
    if current.is_empty() {
        return Err(SystemAudioCaptureError::ApplicationUnavailable);
    }
    let allowed = original.get_or_init(|| current.to_vec());
    if current.iter().all(|app| allowed.contains(app)) {
        Ok(())
    } else {
        Err(SystemAudioCaptureError::ApplicationUnavailable)
    }
}

pub(super) struct ApplicationTapTarget {
    id: String,
    apps: Vec<CaptureInstance>,
}

impl ApplicationTapTarget {
    pub(super) fn new(
        id: &str,
        original: &OnceLock<Vec<CaptureInstance>>,
    ) -> Result<Self, SystemAudioCaptureError> {
        let own = NSRunningApplication::currentApplication().bundleIdentifier();
        if own.as_ref().is_some_and(|own| own.to_string() == id) {
            return Err(SystemAudioCaptureError::ApplicationUnavailable);
        }
        let apps: Vec<_> =
            NSRunningApplication::runningApplicationsWithBundleIdentifier(&NSString::from_str(id))
                .into_iter()
                .filter_map(CaptureInstance::new)
                .collect();
        validate_instances(original, &apps)?;
        Ok(Self {
            id: id.into(),
            apps,
        })
    }

    pub(super) fn processes(&self) -> Result<Vec<AudioObjectID>, SystemAudioCaptureError> {
        // The worker's outer pool lives for the entire session. Release
        // temporary AppKit lookups and URL objects after each scan.
        objc2::rc::autoreleasepool(|_| {
            scan_live_owners(&self.apps, CaptureInstance::owner, |pids, paths| {
                self.processes_for_owners(pids, paths)
            })
        })
    }

    fn processes_for_owners(
        &self,
        pids: &[i32],
        paths: &[PathBuf],
    ) -> Result<Vec<AudioObjectID>, SystemAudioCaptureError> {
        let own_pid = std::process::id() as i32;
        let mut selected = Vec::new();
        for object in process_list()? {
            let Ok(pid) = property::<i32>(
                object,
                kAudioProcessPropertyPID,
                kAudioObjectPropertyScopeGlobal,
                None,
            ) else {
                continue;
            };
            let bundle = process_bundle_id(object);
            let path = process_path(pid);
            if application_owns_audio_process(
                own_pid,
                pid,
                bundle.as_deref(),
                &self.id,
                pids,
                paths,
                path.as_deref(),
            ) || application_owns_responsible_audio_process(
                own_pid,
                pid,
                responsible_pid(pid),
                pids,
            ) {
                selected.push(object);
            }
        }
        selected.sort_unstable();
        selected.dedup();
        // Empty means silence, never a global tap. A quiet app may create its
        // first audio process later; the worker refreshes this allowlist.
        Ok(selected)
    }
}

fn process_list() -> Result<Vec<AudioObjectID>, SystemAudioCaptureError> {
    let mut address = AudioObjectPropertyAddress {
        mSelector: kAudioHardwarePropertyProcessObjectList,
        mScope: kAudioObjectPropertyScopeGlobal,
        mElement: kAudioObjectPropertyElementMain,
    };
    let mut size = 0;
    super::macos_tap::status(unsafe {
        AudioObjectGetPropertyDataSize(
            kAudioObjectSystemObject as AudioObjectID,
            NonNull::from(&mut address),
            0,
            std::ptr::null(),
            NonNull::from(&mut size),
        )
    })?;
    if size as usize > MAX_AUDIO_PROCESSES * std::mem::size_of::<AudioObjectID>()
        || !(size as usize).is_multiple_of(std::mem::size_of::<AudioObjectID>())
    {
        return Err(SystemAudioCaptureError::NativeStartFailed);
    }
    if size == 0 {
        return Ok(Vec::new());
    }
    let mut objects = vec![0; size as usize / std::mem::size_of::<AudioObjectID>()];
    let capacity = size;
    super::macos_tap::status(unsafe {
        AudioObjectGetPropertyData(
            kAudioObjectSystemObject as AudioObjectID,
            NonNull::from(&mut address),
            0,
            std::ptr::null(),
            NonNull::from(&mut size),
            NonNull::new(objects.as_mut_ptr()).unwrap().cast(),
        )
    })?;
    if size > capacity || !(size as usize).is_multiple_of(std::mem::size_of::<AudioObjectID>()) {
        return Err(SystemAudioCaptureError::NativeStartFailed);
    }
    objects.truncate(size as usize / std::mem::size_of::<AudioObjectID>());
    Ok(objects)
}

fn process_bundle_id(object: AudioObjectID) -> Option<String> {
    // This property returns a +1 CFString, not a borrowed Objective-C value.
    let raw: *mut CFString = property(
        object,
        kAudioProcessPropertyBundleID,
        kAudioObjectPropertyScopeGlobal,
        None,
    )
    .ok()?;
    let value = unsafe { CFRetained::from_raw(NonNull::new(raw)?) };
    Some(value.to_string())
}

fn process_path(pid: i32) -> Option<PathBuf> {
    let mut bytes = [0u8; libc::PROC_PIDPATHINFO_MAXSIZE as usize];
    let length = unsafe { libc::proc_pidpath(pid, bytes.as_mut_ptr().cast(), bytes.len() as u32) };
    if length <= 0 {
        return None;
    }
    let path = std::ffi::CStr::from_bytes_until_nul(&bytes)
        .ok()?
        .to_str()
        .ok()?;
    Some(PathBuf::from(path))
}

// WebKit XPC audio helpers live outside the host bundle and are parented to
// launchd. macOS responsibility supplies their actual host, not that parent.
// This is an undocumented libSystem SPI (also used by Chromium); resolve it
// optionally instead of introducing a hard load-time dependency on old macOS.
// Missing symbols, failed lookups, and unrelated hosts never widen the tap.
fn responsible_pid(pid: i32) -> Option<i32> {
    type ResponsiblePid = unsafe extern "C" fn(libc::pid_t) -> libc::pid_t;
    static API: OnceLock<Option<ResponsiblePid>> = OnceLock::new();
    if pid <= 0 {
        return None;
    }
    let api = API.get_or_init(|| {
        // SAFETY: ABI matches libSystem's pid_t-to-pid_t entry point, as used
        // in Chromium base/process/process_info_mac.mm. No retained object
        // or process handle crosses this call.
        let symbol = unsafe {
            libc::dlsym(
                libc::RTLD_DEFAULT,
                c"responsibility_get_pid_responsible_for_pid".as_ptr(),
            )
        };
        if symbol.is_null() {
            None
        } else {
            Some(unsafe { std::mem::transmute::<*mut libc::c_void, ResponsiblePid>(symbol) })
        }
    });
    let responsible = unsafe { api.as_ref()?(pid) };
    (responsible > 0).then_some(responsible)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::cell::Cell;
    use std::path::Path;

    #[test]
    fn reconnect_rejects_relaunch_pid_reuse_and_new_siblings_until_manual_retry() {
        // All candidates have the selected bundle ID. The synthetic pair
        // stands for (PID, AppKit application identity).
        let original = OnceLock::new();
        let a = (41, 1);
        let sibling = (42, 2);
        let relaunched = (43, 3);
        let reused_pid = (41, 4);
        let changed_pid = (44, 1);
        validate_instances(&original, &[a, sibling]).unwrap();
        validate_instances(&original, &[sibling, a]).unwrap();
        validate_instances(&original, &[sibling]).unwrap();
        for candidates in [
            &[][..],
            &[relaunched],
            &[reused_pid],
            &[changed_pid],
            &[sibling, relaunched],
        ] {
            assert_eq!(
                validate_instances(&original, candidates),
                Err(SystemAudioCaptureError::ApplicationUnavailable)
            );
        }
        // A rejection never broadens the original selection.
        assert_eq!(original.get().unwrap(), &[a, sibling]);
        validate_instances(&OnceLock::new(), &[relaunched]).unwrap();
    }

    #[test]
    fn expired_sibling_loses_its_pid_path_and_responsibility_together() {
        let id = "org.fixture.player";
        let apps = [
            (28910, Some("/Live/Player.app")),
            (28911, Some("/Retired/Player.app")),
            (28915, None),
        ];
        let live = Cell::new(true);
        let identify = |&(pid, root): &(i32, Option<&str>)| {
            (pid != 28911 || live.get()).then(|| Owner {
                pid,
                path: root.map(PathBuf::from),
            })
        };
        let scan = |pids: &[i32], paths: &[PathBuf]| {
            let candidates = [
                (28910, id, "/Live/Player.app/Contents/MacOS/Player", 999),
                (
                    28911,
                    "other",
                    "/Retired/Player.app/Contents/Helpers/Other",
                    999,
                ),
                (
                    28912,
                    "helper",
                    "/Live/Player.app/Contents/Helpers/Helper",
                    999,
                ),
                (28913, "other", "/Other/Other.app/Contents/MacOS/Other", 999),
                (28914, "xpc", "/External/XPC", 28910),
                (28915, id, "/NoBundleURL/Player", 999),
                (28916, "xpc", "/External/XPC", 28911),
                (
                    28917,
                    "helper",
                    "/Retired/Player.app/Contents/Helpers/Old",
                    999,
                ),
                (28918, id, "/Retired/Player.app/Contents/MacOS/Player", 999),
            ];
            Ok(candidates
                .into_iter()
                .filter_map(|(pid, bundle, path, responsible)| {
                    (application_owns_audio_process(
                        99,
                        pid,
                        Some(bundle),
                        id,
                        pids,
                        paths,
                        Some(Path::new(path)),
                    ) || application_owns_responsible_audio_process(
                        99,
                        pid,
                        Some(responsible),
                        pids,
                    ))
                    .then_some(pid as u32)
                })
                .collect())
        };
        assert_eq!(
            scan_live_owners(&apps, identify, scan).unwrap(),
            [28910, 28912, 28914, 28915, 28916, 28917]
        );
        live.set(false);
        assert_eq!(
            scan_live_owners(&apps, identify, scan).unwrap(),
            [28910, 28912, 28914, 28915]
        );
    }

    #[test]
    fn lost_identity_or_path_change_during_scan_discards_all_candidates() {
        let current = Cell::new(Some("/Live/Player.app"));
        let identify = |_: &()| {
            current.get().map(|path| Owner {
                pid: 42,
                path: Some(path.into()),
            })
        };
        for changed in [Some("/Moved/Player.app"), None] {
            assert_eq!(
                scan_live_owners(&[()], identify, |_, _| {
                    current.set(changed);
                    Ok(vec![42])
                }),
                Err(SystemAudioCaptureError::ApplicationUnavailable)
            );
        }
        assert_eq!(
            scan_live_owners(&[()], identify, |_, _| panic!("no live target")),
            Err(SystemAudioCaptureError::ApplicationUnavailable)
        );
    }
}
