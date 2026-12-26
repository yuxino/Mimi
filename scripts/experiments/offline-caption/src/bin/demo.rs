//! Offline regression with the one pinned whisper.cpp public sample.
//! Emits only timings, counts and boolean acceptance signals.
use mimi_offline_caption_lab::{
    manager, AudioSource, Desktop, Error, Event, ProviderEventReceiver, SourceLanguage,
    TargetLanguage, PROFILE,
};
use mimi_runtime::core::lifecycle::session::TranslationSessionController;
use sha2::{Digest, Sha256};
use std::{
    fs::File,
    io::{self, Read, Seek, SeekFrom},
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicBool, AtomicU64, Ordering},
        Arc,
    },
    time::Duration,
};
use tokio::time::{sleep_until, Instant};

const LANE: AudioSource = AudioSource::System;
const SRC: SourceLanguage = SourceLanguage::English;
const DST: TargetLanguage = TargetLanguage::SimplifiedChinese;

fn sample() -> io::Result<File> {
    let mut f = File::open(
        Path::new(env!("CARGO_MANIFEST_DIR")).join("target/native/whisper/samples/jfk.wav"),
    )?;
    let mut hash = Sha256::new();
    io::copy(&mut f, &mut hash)?;
    if format!("{:x}", hash.finalize())
        != "59dfb9a4acb36fe2a2affc14bacbee2920ff435cb13cc314a08c13f66ba7860e"
    {
        return Err(io::Error::other("unexpected WAV"));
    }
    // Data starts at byte 78 of this exact RIFF file, after its LIST chunk.
    f.seek(SeekFrom::Start(78))?;
    Ok(f)
}

async fn consume(mut rx: ProviderEventReceiver, begin: Instant) -> Result<usize, Error> {
    let mut controller = TranslationSessionController::default();
    controller.begin_session();
    let mut count = 0;
    let mut keyword = false;
    // Word-level online edit distance. The same public reference is repeated,
    // so this measures segmentation on one recording, not corpus accuracy.
    let words: Vec<_> = "and so my fellow americans ask not what your country can do for you ask what you can do for your country"
        .split_whitespace().cycle().take(44).collect();
    let mut row: Vec<usize> = (0..=words.len()).collect();
    let mut negation_pairs = 0;
    while let Some(e) = rx.recv_with_revision().await {
        let ended = matches!(&e.event, Event::SessionFinished);
        match &e.event {
            Event::SubtitleConfirmedPair {
                source,
                translation,
                utterance_id,
                ..
            } => {
                count += 1;
                if *utterance_id != count as u64 {
                    return Err(Error::Engine);
                }
                for word in source
                    .split(|c: char| !c.is_ascii_alphanumeric())
                    .filter(|s| !s.is_empty())
                {
                    let mut diagonal = row[0];
                    row[0] += 1;
                    for (j, target) in words.iter().enumerate() {
                        let old = row[j + 1];
                        row[j + 1] = (row[j].min(old) + 1)
                            .min(diagonal + usize::from(!word.eq_ignore_ascii_case(target)));
                        diagonal = old;
                    }
                }
                if source.to_ascii_lowercase().contains("not")
                    && translation.contains(['不', '别', '勿', '莫'])
                {
                    negation_pairs += 1;
                }
                keyword |=
                    source.to_ascii_lowercase().contains("country") && translation.contains("国");
                println!(
                    "pair={} elapsed_ms={} source_bytes={} target_bytes={}",
                    count,
                    begin.elapsed().as_millis(),
                    source.len(),
                    translation.len()
                );
            }
            Event::SessionCreated => controller.did_connect(),
            Event::SessionFinished => {}
            _ => return Err(Error::Engine),
        }
        let is_pair = matches!(&e.event, Event::SubtitleConfirmedPair { .. });
        if e.apply_to(&mut controller, LANE).confirmed_pair.is_some() != is_pair {
            return Err(Error::Engine);
        }
        if ended {
            if !keyword || count < 2 {
                return Err(Error::Translation);
            }
            println!(
                "word_edits={} reference_words={} negation_marker_pairs={}",
                row[words.len()],
                words.len(),
                negation_pairs
            );
            return Ok(count);
        }
    }
    Err(Error::Closed)
}

#[tokio::main(worker_threads = 2)]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let mut args = std::env::args_os().skip(1);
    let cache = PathBuf::from(args.next().ok_or("wire cache or offline bundle required")?);
    let node = PathBuf::from(args.next().ok_or("absolute node path required")?);
    let dir = tempfile::tempdir()?;
    let root = dir.path().canonicalize()?;
    let service = Desktop::new(root.clone(), node)?;
    let progress = Arc::new(AtomicU64::new(0));
    let counter = progress.clone();
    let install = Instant::now();
    service
        .prepare(
            cache.clone(),
            Arc::new(AtomicBool::new(false)),
            move |done, total| {
                assert!(done <= total);
                counter.store(done, Ordering::Relaxed);
            },
        )
        .await?;
    assert!(service.installed());
    let imported = progress.load(Ordering::Relaxed);
    let expected = if cache.is_file() {
        cache.metadata()?.len()
    } else {
        97_338_216
    };
    assert_eq!(imported, expected);
    assert!(matches!(imported, 97_338_216 | 110_506_650));
    println!(
        "install_ms={} imported_bytes={imported}",
        install.elapsed().as_millis()
    );
    let stop = Arc::new(AtomicBool::new(false));
    let flag = stop.clone();
    let result = service
        .prepare(cache.clone(), stop, move |_, _| {
            flag.store(true, Ordering::Release)
        })
        .await;
    assert!(matches!(result, Err(Error::Pack(manager::Error::Cancelled))) && service.installed());
    let broken = Desktop::new(root.clone(), root.join("missing-node"))?;
    let mut selected = "original".to_string();
    let failed = broken
        .activate(SRC, DST, LANE, |id| {
            selected = id.to_owned();
            true
        })
        .await;
    assert!(matches!(failed, Err(Error::Engine)) && selected == "original");
    println!("cancelled_update=preserved failed_start=unchanged");
    let startup = Instant::now();
    let (provider, rx) = service
        .choose(
            (SRC, DST, LANE),
            root.join("cache-not-needed"),
            Arc::new(AtomicBool::new(false)),
            |_, _| panic!("existing install should not import twice"),
            |id| {
                selected = id.to_owned();
                true
            },
        )
        .await?;
    assert_eq!(selected, PROFILE);
    println!("verified_ready_ms={}", startup.elapsed().as_millis());
    assert!(matches!(
        service.remove().await,
        Err(Error::Pack(manager::Error::Busy))
    ));
    let begin = Instant::now();
    let sink = tokio::spawn(consume(rx, begin));
    let mut clock = 0;
    // Repeat identical public speech after a real one-second gap, then drain
    // the second utterance at EOF. Replay in wall time, with no capture device.
    for index in 0..2 {
        let mut file = sample()?;
        let mut frame = [0; 3200];
        for i in 0..(if index == 0 { 120 } else { 110 }) {
            if i < 110 {
                file.read_exact(&mut frame)?;
            } else {
                frame.fill(0);
            }
            clock += 100;
            sleep_until(begin + Duration::from_millis(clock)).await;
            provider.push(LANE, &frame)?;
        }
    }
    let drain = Instant::now();
    provider.finish().await?;
    let count = sink.await??;
    println!(
        "confirmed={} matched_bilingual_keyword=true drain_ms={}",
        count,
        drain.elapsed().as_millis()
    );
    service.remove().await?;
    assert!(!service.installed());
    let cold = Instant::now();
    let (running, mut events) = service
        .choose(
            (SRC, DST, LANE),
            cache,
            Arc::new(AtomicBool::new(false)),
            |_, _| {},
            |id| id == PROFILE,
        )
        .await?;
    println!("prepare_and_activate_ms={}", cold.elapsed().as_millis());
    let mut file = sample()?;
    let mut packet = [0; 3200];
    for _ in 0..20 {
        file.read_exact(&mut packet)?;
        running.push(LANE, &packet)?;
    }
    running.cancel().await;
    while let Ok(e) = events.try_recv_with_revision() {
        assert!(!e.is_content());
    }
    service.remove().await?;
    assert!(!service.installed());
    println!("busy_delete=blocked restart_cancel=ok removed=true");
    Ok(())
}
