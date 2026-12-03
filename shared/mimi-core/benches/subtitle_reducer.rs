//! Baseline for the per-event reducer cost on a realistic live stream:
//! growing source drafts, translation drafts, then a confirmed final pair.
use criterion::{criterion_group, criterion_main, Criterion, Throughput};
use mimi_core::{NoopArchive, SubtitleEvent, SubtitleReducer};

fn utterance_events(index: usize) -> Vec<SubtitleEvent> {
    let words: Vec<String> = (0..24).map(|w| format!("word{index}x{w}")).collect();
    let mut events = Vec::new();
    for end in 1..=words.len() {
        events.push(SubtitleEvent::SourceDraft(words[..end].join(" ")));
        if end % 3 == 0 {
            events.push(SubtitleEvent::TranslationDraft(format!(
                "译文{index} {}",
                "字".repeat(end)
            )));
        }
    }
    let full = words.join(" ");
    events.push(SubtitleEvent::SourceFinal(full));
    events.push(SubtitleEvent::TranslationFinal(format!("译文{index}完整")));
    events
}

fn bench(c: &mut Criterion) {
    let stream: Vec<SubtitleEvent> = (0..50).flat_map(utterance_events).collect();
    let mut group = c.benchmark_group("subtitle_reducer");
    group.throughput(Throughput::Elements(stream.len() as u64));
    group.bench_function("apply_50_utterances", |b| {
        b.iter(|| {
            let mut reducer = SubtitleReducer::<NoopArchive>::new(3);
            for event in &stream {
                reducer.apply(event.clone());
            }
            reducer
        })
    });
    group.finish();
}

criterion_group!(benches, bench);
criterion_main!(benches);
