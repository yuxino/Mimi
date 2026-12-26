use crate::{manager, AudioSource, Error, SourceLanguage, TargetLanguage};
use std::{
    path::Path,
    process::Command,
    sync::atomic::{AtomicBool, Ordering},
};

const MIN_AVAILABLE: u64 = 1536 * 1024 * 1024;
static ACTIVE: AtomicBool = AtomicBool::new(false);

pub(super) struct Slot;
impl Slot {
    pub fn take() -> Result<Self, Error> {
        if ACTIVE.swap(true, Ordering::AcqRel) {
            Err(Error::InUse)
        } else {
            Ok(Self)
        }
    }
}
impl Drop for Slot {
    fn drop(&mut self) {
        ACTIVE.store(false, Ordering::Release);
    }
}

pub fn platform() -> Result<(), Error> {
    if cfg!(all(target_os = "macos", target_arch = "aarch64")) {
        Ok(())
    } else {
        Err(Error::Unsupported)
    }
}

pub fn validate(
    source: SourceLanguage,
    target: TargetLanguage,
    lane: AudioSource,
) -> Result<(), Error> {
    if !matches!(
        (source, target, lane),
        (
            SourceLanguage::English,
            TargetLanguage::SimplifiedChinese,
            AudioSource::System
        )
    ) {
        return Err(Error::Unsupported);
    }
    platform()
}

pub fn disk(root: &Path) -> Result<u64, manager::Error> {
    let out = Command::new("/bin/df")
        .env_clear()
        .arg("-kP")
        .arg(root)
        .output()?;
    if !out.status.success() {
        return Err(manager::Error::Disk);
    }
    let blocks: u64 = std::str::from_utf8(&out.stdout)
        .ok()
        .and_then(|s| {
            s.lines()
                .nth(1)?
                .split_ascii_whitespace()
                .nth(3)?
                .parse()
                .ok()
        })
        .ok_or(manager::Error::Disk)?;
    blocks.checked_mul(1024).ok_or(manager::Error::Disk)
}

// Deliberately approximate, fail closed. This is an admission check, not a
// hard RSS limit or a substitute for native memory-pressure notifications.
fn estimate(stats: &str) -> Option<u64> {
    let size = stats
        .lines()
        .next()?
        .split_once("page size of ")?
        .1
        .split_ascii_whitespace()
        .next()?
        .parse::<u64>()
        .ok()?;
    let pages = |key: &str| {
        stats.lines().find_map(|line| {
            line.strip_prefix(key)?
                .trim()
                .trim_end_matches('.')
                .parse::<u64>()
                .ok()
        })
    };
    pages("Pages free:")?
        .checked_add(pages("Pages inactive:")?)?
        .checked_mul(size)
}
fn admit(available: Option<u64>) -> Result<(), Error> {
    if available.is_some_and(|n| n >= MIN_AVAILABLE) {
        Ok(())
    } else {
        Err(Error::Memory)
    }
}
pub fn memory() -> Result<(), Error> {
    let out = Command::new("/usr/bin/vm_stat")
        .env_clear()
        .output()
        .map_err(|_| Error::Memory)?;
    if !out.status.success() {
        return Err(Error::Memory);
    }
    admit(std::str::from_utf8(&out.stdout).ok().and_then(estimate))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn rejects_unverified_directions_and_microphone() {
        for (s, t, a) in [
            (
                SourceLanguage::Automatic,
                TargetLanguage::SimplifiedChinese,
                AudioSource::System,
            ),
            (
                SourceLanguage::English,
                TargetLanguage::TraditionalChinese,
                AudioSource::System,
            ),
            (
                SourceLanguage::English,
                TargetLanguage::SimplifiedChinese,
                AudioSource::Microphone,
            ),
        ] {
            assert!(matches!(validate(s, t, a), Err(Error::Unsupported)));
        }
    }
    #[test]
    fn memory_floor_and_missing_values() {
        assert!(admit(estimate(
            "vm (page size of 16384 bytes)\nPages free: 1024.\nPages inactive: 97280."
        ))
        .is_ok());
        assert!(admit(Some(MIN_AVAILABLE - 1)).is_err());
        assert!(admit(estimate("unknown")).is_err());
        assert!(admit(estimate(
            "vm (page size of 16384 bytes)\nPages free: 18446744073709551615.\nPages inactive: 1."
        ))
        .is_err());
    }
    #[test]
    fn one_session_released_on_drop() {
        let slot = Slot::take().unwrap();
        assert!(matches!(Slot::take(), Err(Error::InUse)));
        drop(slot);
        assert!(Slot::take().is_ok());
    }
}
