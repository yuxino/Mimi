//! Property tests: whatever sequence of events a provider produces, the reducer
//! must keep its own validated state invariants and its bounded history.
use mimi_core::{NoopArchive, SubtitleEvent, SubtitleReducer, UtteranceRole};
use proptest::prelude::*;

const HISTORY_LIMIT: usize = 5;

fn text() -> impl Strategy<Value = String> {
    prop_oneof![
        Just(String::new()),
        Just("  ".to_string()),
        "[a-z ]{1,12}",
        "[一-龥]{1,8}",
    ]
}

fn id() -> impl Strategy<Value = String> {
    prop_oneof![Just("a".to_string()), Just("b".to_string()), Just("c".to_string())]
}

fn event() -> impl Strategy<Value = SubtitleEvent> {
    prop_oneof![
        (id(), 1u64..6).prop_map(|(utterance_id, source_order)| SubtitleEvent::SourceBoundary {
            utterance_id,
            source_order
        }),
        text().prop_map(SubtitleEvent::SourceDraft),
        (0u64..4, text()).prop_map(|(utterance_id, text)| SubtitleEvent::SourceUtteranceDraft {
            utterance_id,
            text
        }),
        text().prop_map(SubtitleEvent::SourceFinal),
        text().prop_map(SubtitleEvent::TranslationDraft),
        text().prop_map(SubtitleEvent::TranslationFinal),
        (proptest::option::of(0u64..4), text(), text()).prop_map(|(s, source, translation)| {
            SubtitleEvent::PreviewPair {
                source_utterance_id: s,
                source,
                translation,
            }
        }),
        Just(SubtitleEvent::ClearPreview),
        (0u64..4).prop_map(|source_utterance_id| SubtitleEvent::WithdrawPreview {
            source_utterance_id
        }),
        (id(), any::<bool>(), any::<bool>(), text()).prop_map(|(utterance_id, r, is_final, text)| {
            SubtitleEvent::UtteranceText {
                utterance_id,
                role: if r { UtteranceRole::Source } else { UtteranceRole::Translation },
                text,
                is_final,
            }
        }),
        (text(), text()).prop_map(|(source, translation)| SubtitleEvent::FinalPair {
            source,
            translation
        }),
        (id(), text(), text()).prop_map(|(utterance_id, source, translation)| {
            SubtitleEvent::IdentifiedFinalPair {
                utterance_id,
                source,
                translation,
            }
        }),
        (0u64..4, proptest::option::of(0u64..4), text(), text()).prop_map(
            |(utterance_id, source_utterance_id, source, translation)| SubtitleEvent::ConfirmedPair {
                utterance_id,
                source_utterance_id,
                source,
                translation
            }
        ),
        Just(SubtitleEvent::Clear),
    ]
}

/// Replay is deterministic apart from two intended sources, removed here.
/// `layout_epoch` comes from a process-global counter so identities never repeat
/// across reducers; it is the only intended source of run-to-run difference.
fn normalize_epoch(json: &str) -> String {
    let mut out = String::new();
    let mut rest = json;
    while let Some(at) = rest.find("audio3:") {
        let (head, tail) = rest.split_at(at + "audio3:".len());
        out.push_str(head);
        out.push('#');
        rest = tail.trim_start_matches(|c: char| c.is_ascii_digit());
    }
    out.push_str(rest);
    strip_wall_clock(serde_json::from_str(&out).unwrap()).to_string()
}

/// Wall-clock `createdAt` stamps are the other intended run-to-run difference.
fn strip_wall_clock(value: serde_json::Value) -> serde_json::Value {
    use serde_json::Value;
    match value {
        Value::Object(map) => Value::Object(
            map.into_iter()
                .filter(|(k, _)| !k.to_lowercase().contains("createdat"))
                .map(|(k, v)| (k, strip_wall_clock(v)))
                .collect(),
        ),
        Value::Array(items) => Value::Array(items.into_iter().map(strip_wall_clock).collect()),
        other => other,
    }
}

proptest! {
    #![proptest_config(ProptestConfig::with_cases(2000))]

    #[test]
    fn every_event_sequence_preserves_validated_state(events in proptest::collection::vec(event(), 0..60)) {
        let mut reducer = SubtitleReducer::<NoopArchive>::new(HISTORY_LIMIT);
        for (step, event) in events.into_iter().enumerate() {
            reducer.apply(event.clone());
            prop_assert!(
                reducer.validate_state(HISTORY_LIMIT).is_ok(),
                "state invalid after step {step}: {event:?}"
            );
        }
    }

    #[test]
    fn replay_is_deterministic(events in proptest::collection::vec(event(), 0..40)) {
        let run = |events: &[SubtitleEvent]| {
            let mut reducer = SubtitleReducer::<NoopArchive>::new(HISTORY_LIMIT);
            for e in events { reducer.apply(e.clone()); }
            normalize_epoch(&serde_json::to_string(&reducer.snapshot).unwrap())
        };
        prop_assert_eq!(run(&events), run(&events));
    }
}
