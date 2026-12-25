//! Opt-in disk regression. Synthetic silence only; no devices or services.

use super::{
    append_recorded_audio, recording_stats, AudioInput, AudioRecordingStatus, AudioSource,
    SessionHistory,
};
use crate::core::lifecycle::session_archive::AUDIO_BYTE_LIMIT;
use crate::session_history::AudioIncomplete;
use crate::session_manager::Recording;
use std::io::{ErrorKind, Read, Seek};

const SOURCES: [AudioSource; 2] = [AudioSource::System, AudioSource::Microphone];
const CHUNK: usize = 8 * 1024 * 1024;
const REVISION: u32 = 0x0123_4567;
const START_MS: u64 = 100;
const CHECK_BYTES: usize = 64 * 1024;
static ZEROES: [u8; CHECK_BYTES] = [0; CHECK_BYTES];

#[test]
#[ignore = "writes 1 GiB of silence at each rate plus WAVs and streamed exports; needs 3 GiB free"]
fn dual_recording_reaches_one_gib_and_round_trips_both_tracks() {
    assert_eq!(AUDIO_BYTE_LIMIT, 1 << 30);
    // Feed System first each second. The last partial write lands on System
    // at 16 kHz but on Microphone at 24 kHz. Unequal lengths expose swaps.
    for (rate, lengths, durations_ms) in [
        (
            16_000_u32,
            [536_877_824, 536_864_000],
            [16_777_432, 16_777_000],
        ),
        (24_000, [536_880_000, 536_861_824], [11_185_000, 11_184_621]),
    ] {
        let directory = tempfile::tempdir().unwrap();
        let history = SessionHistory::new(directory.path().to_path_buf(), false);
        let id = uuid::Uuid::new_v4().to_string();
        history.begin(&id, START_MS).unwrap();
        let second = &ZEROES[..rate as usize * 2];
        let mut stats = recording_stats(AudioInput::Both);
        let mut written = [0_usize; 2];
        let mut transitions = Vec::new();
        let calls = AUDIO_BYTE_LIMIT.div_ceil(second.len());
        for n in 0..calls {
            let lane = n % 2;
            let source = SOURCES[lane];
            let expected = second.len().min(AUDIO_BYTE_LIMIT - n * second.len());
            let mut space = stats.space;
            let total = stats.audio_bytes;
            let outcome =
                append_recorded_audio(&mut stats, (7, 11), source, rate, second, |data| {
                    assert_eq!(data.len(), expected);
                    space.check(history.directory(), total, data.len())?;
                    history.append_pcm_from(&id, source, rate, data)?;
                    written[lane] += data.len();
                    Ok(())
                });
            stats.space = space;
            assert!(!outcome.write_failed);
            assert_eq!(stats.audio_bytes, n * second.len() + expected);
            assert_eq!(stats.audio_limited, n + 1 == calls);
            if outcome.status_changed {
                transitions.push((
                    n + 1,
                    stats.audio_evidence.write_status(stats.audio_limited),
                ));
            }
        }
        assert_eq!(written, lengths);
        assert_eq!(written.iter().sum::<usize>(), AUDIO_BYTE_LIMIT);
        assert_eq!(
            transitions,
            [
                (2, AudioRecordingStatus::Recording),
                (calls, AudioRecordingStatus::Limited)
            ]
        );
        for source in SOURCES {
            let outcome = append_recorded_audio(&mut stats, (7, 11), source, rate, second, |_| {
                panic!("a full recording must not invoke the writer")
            });
            assert!(!outcome.status_changed && !outcome.write_failed);
            assert_eq!(stats.audio_bytes, AUDIO_BYTE_LIMIT);
            assert!(stats.audio_limited);
            // The disk journal independently enforces the combined limit.
            assert_eq!(
                history
                    .append_pcm_from(&id, source, rate, &[0, 0])
                    .unwrap_err()
                    .kind(),
                ErrorKind::InvalidInput
            );
        }

        let end_ms = START_MS + calls.div_ceil(2) as u64 * 1_000;
        assert!(history
            .finalize_with_audio_status(&id, end_ms, false, Some(AudioIncomplete::Limit))
            .unwrap());
        // A leftover journal would take precedence over the finalized WAV.
        for entry in std::fs::read_dir(directory.path()).unwrap() {
            let entry = entry.unwrap();
            assert!(entry.path().extension().is_none_or(|ext| ext != "pcm"));
        }
        let history = SessionHistory::new(directory.path().to_path_buf(), false);
        let list = history.list().unwrap();
        assert_eq!(list.len(), 1);
        let item = &list[0];
        assert_eq!(item.id, id);
        assert_eq!((item.started_at_ms, item.ended_at_ms), (START_MS, end_ms));
        assert!(item.has_audio);
        assert!(
            !item.limited,
            "audio exhaustion must not mark subtitles as truncated"
        );
        assert_eq!(item.audio_incomplete, Some(AudioIncomplete::Limit));
        assert_eq!(item.audio_sources, SOURCES);
        assert_eq!(
            history.open_audio_selected(&id, None).unwrap_err().kind(),
            ErrorKind::InvalidInput
        );

        // Finalization peaks at two copies. Export and drop one track at a
        // time before cleaning up this rate and starting the next.
        for (lane, source) in SOURCES.into_iter().enumerate() {
            let mut recording =
                Recording::Track(history.open_audio_selected(&id, Some(source)).unwrap());
            let len = lengths[lane];
            check_playback(&mut recording, rate, len, durations_ms[lane]);
            let mut export = tempfile::tempfile_in(directory.path()).unwrap();
            recording.write_to(&mut export).unwrap();
            assert_eq!(export.metadata().unwrap().len(), len as u64 + 44);
            export.rewind().unwrap();
            let mut header = [0; 44];
            export.read_exact(&mut header).unwrap();
            check_wav(&header, rate, len);
            let mut buffer = [0; CHECK_BYTES];
            let mut remaining = len;
            while remaining > 0 {
                let n = remaining.min(buffer.len());
                export.read_exact(&mut buffer[..n]).unwrap();
                assert!(buffer[..n] == ZEROES[..n]);
                remaining -= n;
            }
            assert_eq!(export.read(&mut buffer).unwrap(), 0);
            eprintln!("rate={rate} source={source:?} pcm_bytes={len} chunks={} tail_bytes={} duration_ms={} export_bytes={}",
                len.div_ceil(CHUNK), len % CHUNK, durations_ms[lane], len + 44);
        }
        directory.close().unwrap();
    }
}

fn check_playback(recording: &mut Recording, rate: u32, len: usize, duration_ms: u64) {
    let mut offset = 0;
    let mut samples = 0_u64;
    for index in 0..len.div_ceil(CHUNK) {
        assert_eq!(offset, index * CHUNK);
        let packet = recording.playback_chunk(offset as u32, REVISION).unwrap();
        let size = CHUNK.min(len - offset);
        // Production framing adds 8 bytes of metadata and a 44-byte WAV
        // header to at most 8 MiB of PCM. Never collect or copy the chunks.
        assert_eq!(packet.len(), 52 + size);
        assert_eq!(&packet[..4], &(len as u32).to_le_bytes());
        assert_eq!(&packet[4..8], &REVISION.to_le_bytes());
        check_wav(&packet[8..52], rate, size);
        let samples_bytes = &packet[52..];
        assert!(samples_bytes
            .chunks(ZEROES.len())
            .all(|part| part == &ZEROES[..part.len()]));
        samples += (samples_bytes.len() / 2) as u64;
        offset += samples_bytes.len();
    }
    assert_eq!(offset, len);
    assert_eq!(samples * 1_000 / u64::from(rate), duration_ms);
    assert_eq!(
        recording
            .playback_chunk(len as u32, REVISION)
            .unwrap_err()
            .kind(),
        ErrorKind::InvalidInput
    );
    // Seek to the last sample and leave the handle at EOF before export.
    let last = recording.playback_chunk(len as u32 - 2, REVISION).unwrap();
    check_wav(&last[8..52], rate, 2);
    assert_eq!(&last[52..], &[0, 0]);
}

fn check_wav(header: &[u8], rate: u32, len: usize) {
    assert_eq!(&header[..4], b"RIFF");
    assert_eq!(&header[4..8], &(len as u32 + 36).to_le_bytes());
    assert_eq!(&header[8..16], b"WAVEfmt ");
    assert_eq!(&header[16..24], &[16, 0, 0, 0, 1, 0, 1, 0]);
    assert_eq!(&header[24..28], &rate.to_le_bytes());
    assert_eq!(&header[28..32], &(rate * 2).to_le_bytes());
    assert_eq!(&header[32..36], &[2, 0, 16, 0]);
    assert_eq!(&header[36..40], b"data");
    assert_eq!(&header[40..44], &(len as u32).to_le_bytes());
}
