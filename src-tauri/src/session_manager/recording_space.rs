//! Budget pending PCM and the temporary WAVs needed to finish it. Other
//! applications can still consume space, so every actual write stays fallible.
use std::{io, path::Path};

const HEADROOM: u64 = 64 * 1024 * 1024;
const RECHECK_BYTES: usize = 1024 * 1024;

#[derive(Default, Clone, Copy)]
pub(super) struct RecordingSpace {
    remaining: usize,
}

impl RecordingSpace {
    pub(super) fn check(&mut self, path: &Path, written: usize, next: usize) -> io::Result<()> {
        self.check_with(written, next, || available_bytes(path))
    }

    fn check_with(
        &mut self,
        written: usize,
        next: usize,
        available: impl FnOnce() -> io::Result<u64>,
    ) -> io::Result<()> {
        if next > self.remaining {
            // PCM up to "written" already occupies space. Each new byte
            // consumes one more on disk and needs one more at finalization.
            self.remaining = 0;
            let budget = available()?.saturating_sub(HEADROOM + written as u64) / 2;
            if budget < next as u64 {
                return Err(io::ErrorKind::StorageFull.into());
            }
            self.remaining = budget.min(RECHECK_BYTES as u64) as usize;
        }
        self.remaining = self.remaining.saturating_sub(next);
        Ok(())
    }
}

#[cfg(unix)]
fn available_bytes(path: &Path) -> io::Result<u64> {
    use std::os::unix::ffi::OsStrExt;
    let path = std::ffi::CString::new(path.as_os_str().as_bytes())?;
    let mut stat = std::mem::MaybeUninit::<libc::statvfs>::uninit();
    // SAFETY: the directory string is NUL-terminated and stat points at
    // writable storage of the correct size. Only a successful call initializes it.
    if unsafe { libc::statvfs(path.as_ptr(), stat.as_mut_ptr()) } != 0 {
        return Err(io::Error::last_os_error());
    }
    // SAFETY: statvfs succeeded above. Field widths differ by Unix target.
    let stat = unsafe { stat.assume_init() };
    #[allow(clippy::unnecessary_cast)]
    Ok((stat.f_bavail as u64).saturating_mul(stat.f_frsize as u64))
}

#[cfg(windows)]
fn available_bytes(path: &Path) -> io::Result<u64> {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::Storage::FileSystem::GetDiskFreeSpaceExW;
    let path: Vec<_> = path.as_os_str().encode_wide().chain([0]).collect();
    let mut available = 0;
    // SAFETY: path lives through the call and ends in NUL, available is
    // writable and both optional total-size outputs may be null.
    if unsafe {
        GetDiskFreeSpaceExW(
            path.as_ptr(),
            &mut available,
            std::ptr::null_mut(),
            std::ptr::null_mut(),
        )
    } == 0
    {
        return Err(io::Error::last_os_error());
    }
    Ok(available)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reserves_full_finalization_and_rechecks_with_bounded_frequency() {
        let mut space = RecordingSpace::default();
        space
            .check_with(100, 10, || Ok(HEADROOM + 100 + 40))
            .unwrap();
        space
            .check_with(110, 10, || panic!("still within allowance"))
            .unwrap();
        assert_eq!(
            space
                .check_with(120, 2, || Ok(HEADROOM + 123))
                .unwrap_err()
                .kind(),
            io::ErrorKind::StorageFull
        );
        space
            .check_with(120, RECHECK_BYTES, || Ok(u64::MAX))
            .unwrap();
        assert!(space
            .check_with(120 + RECHECK_BYTES, 2, || Err(
                io::ErrorKind::PermissionDenied.into()
            ))
            .is_err());
    }

    #[test]
    fn reads_actual_recording_volume_and_reports_a_missing_directory() {
        let dir = tempfile::tempdir().unwrap();
        available_bytes(dir.path()).unwrap();
        assert!(available_bytes(&dir.path().join("missing")).is_err());
    }
}
