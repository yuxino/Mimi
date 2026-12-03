//! Benchmarks covering the real CPU hotspots in `mimi-core`:
//! 1. `OpenAITranscriptPairCommitter` long continuous streaming (currently O(N^2) char scans + String clones)
//! 2. `SubtitleReducer::validate_state` & `LivePairAligner::validate_state` (called twice per Android JNI event)
//! 3. `bridge::exchange` stateless round-trip
//! 4. `LivePairAligner` sustained stream throughput
use criterion::{black_box, criterion_group, criterion_main, Criterion, Throughput};
use mimi_core::live_pair_aligner::{LivePairAligner, LivePairEvent, LivePairIdentity};
use mimi_core::openai_transcript_committer::OpenAITranscriptPairCommitter;
use mimi_core::{bridge, NoopArchive, SubtitleEvent, SubtitleReducer, UtteranceRole};
use serde_json::json;

fn bench_openai_committer(c: &mut Criterion) {
    // Realistic long streaming speech without immediate punctuation (e.g. 600 small deltas, ~3000 chars)
    let deltas: Vec<(&str, u64)> = (0..600)
        .map(|i| {
            let chunk = if i % 4 == 0 {
                "这是一个实时流式识别的片段 "
            } else {
                "continuous speech token "
            };
            (chunk, (i as u64) * 80)
        })
        .collect();

    let mut group = c.benchmark_group("openai_committer");
    group.throughput(Throughput::Elements((deltas.len() * 2) as u64));
    group.bench_function("timed_stream_600_pairs_no_punct", |b| {
        b.iter(|| {
            let mut committer = OpenAITranscriptPairCommitter::new(320, Some("en".into()));
            let mut total_events = 0usize;
            for &(chunk, ts) in &deltas {
                total_events += committer.append_source_delta(chunk, Some(ts)).len();
                total_events += committer
                    .append_translation_delta("流式译文片段", Some(ts + 50))
                    .len();
            }
            total_events += committer.finish().len();
            black_box(total_events)
        })
    });

    // Gemini cumulative snapshots growing up to ~1500 chars across checkpoints
    let mut cumulative = String::new();
    let mut gemini_snapshots = Vec::with_capacity(200);
    for i in 0..200 {
        cumulative.push_str("实时字幕测试词 ");
        if i % 40 == 39 {
            cumulative.push('。');
        }
        gemini_snapshots.push(cumulative.clone());
    }
    group.bench_function("gemini_cumulative_200_snapshots", |b| {
        b.iter(|| {
            let mut committer = OpenAITranscriptPairCommitter::new_gemini();
            let mut total = 0usize;
            for (i, snap) in gemini_snapshots.iter().enumerate() {
                let ts = (i as u64) * 100;
                total += committer.append_source_delta(snap, Some(ts)).len();
                total += committer
                    .append_translation_delta(snap, Some(ts + 20))
                    .len();
                if i % 40 == 39 {
                    total += committer.settle(ts + 2_500).len();
                }
            }
            black_box(total)
        })
    });
    group.finish();
}

fn bench_validate_state(c: &mut Criterion) {
    let mut reducer = SubtitleReducer::<NoopArchive>::new(6);
    for i in 1..=64u64 {
        let id = format!("item-{i:03}");
        reducer.register_source_order(&id, i);
        reducer.apply(SubtitleEvent::UtteranceText {
            utterance_id: id.clone(),
            role: UtteranceRole::Source,
            text: format!("Source utterance number {i} with realistic caption length."),
            is_final: false,
        });
        reducer.apply(SubtitleEvent::IdentifiedFinalPair {
            utterance_id: id,
            source: format!("Source utterance number {i} with realistic caption length."),
            translation: format!("第 {i} 条真实长度的实时翻译字幕内容。"),
        });
    }

    let mut aligner = LivePairAligner::default();
    for i in 0..64u64 {
        let sid = format!("src-{i:03}");
        let rid = format!("rsp-{i:03}");
        aligner.observe_at(
            &LivePairEvent::SourceDraft {
                text: format!("Live recognition draft text {i}"),
                language: Some("en".into()),
            },
            &LivePairIdentity {
                item_id: Some(sid.clone()),
                previous_item_id: None,
            },
            i * 1_000_000,
        );
        aligner.observe_at(
            &LivePairEvent::ItemCreated,
            &LivePairIdentity {
                item_id: Some(rid),
                previous_item_id: Some(sid),
            },
            i * 1_000_000,
        );
    }

    let mut group = c.benchmark_group("validate_state");
    group.bench_function("reducer_full_64_ids", |b| {
        b.iter(|| assert!(black_box(reducer.validate_state(6).is_ok())))
    });
    group.bench_function("aligner_full_64_ids", |b| {
        b.iter(|| assert!(black_box(aligner.validate_state().is_ok())))
    });
    group.finish();
}

fn bench_bridge_roundtrip(c: &mut Criterion) {
    let created: serde_json::Value = serde_json::from_str(
        &bridge::exchange(&json!({"operation":{"type":"create","history_limit":3}}).to_string())
            .unwrap(),
    )
    .unwrap();
    let mut state = created["state"].as_str().unwrap().to_string();
    for i in 1..=32 {
        let req = json!({
            "state": state,
            "operation": {
                "type": "apply",
                "event": {
                    "type": "identified_final_pair",
                    "utterance_id": format!("u-{i}"),
                    "source": format!("Sample English caption sentence number {i}."),
                    "translation": format!("示例中文实时翻译字幕第 {i} 句。")
                }
            }
        })
        .to_string();
        let resp: serde_json::Value =
            serde_json::from_str(&bridge::exchange(&req).unwrap()).unwrap();
        state = resp["state"].as_str().unwrap().to_string();
    }
    let req = json!({
        "state": state,
        "operation": {
            "type": "apply",
            "event": {
                "type": "utterance_text",
                "utterance_id": "u-33",
                "role": "source",
                "text": "Live streaming draft update for benchmark measurement",
                "is_final": false
            }
        }
    })
    .to_string();

    let mut group = c.benchmark_group("bridge_exchange");
    group.bench_function("apply_draft_with_32_ids", |b| {
        b.iter(|| black_box(bridge::exchange(black_box(&req)).unwrap()))
    });
    group.finish();
}

criterion_group!(
    benches,
    bench_openai_committer,
    bench_validate_state,
    bench_bridge_roundtrip
);
criterion_main!(benches);
