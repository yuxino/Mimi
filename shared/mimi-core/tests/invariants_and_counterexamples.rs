//! Comprehensive property-based verification and bounded exhaustive model
//! checking for `mimi-core`:
//!
//! 1. Stateful invariant & determinism properties across all public APIs.
//! 2. History-to-property regression suite turning every `mimi-core` historical
//!    bug fix (and the new counterexamples discovered in this audit) into
//!    general properties over randomized inputs.
//! 3. Bounded exhaustive proofs (complete `u16` HTTP domain + explicit-state
//!    BFS over small abstract state-machine models).
//! 4. Documented boundary counterexamples whose limits are intentional design
//!    trade-offs.

use mimi_core::live_pair_aligner::{
    LivePairAligner, LivePairEvent, LivePairIdentity, MAX_TRACKED_ITEMS,
};
use mimi_core::openai_transcript_committer::{
    OpenAITranscriptPairCommitter, TranscriptEvent, GEMINI_TRANSCRIPT_QUIET_MS,
};
use mimi_core::translation_policy::{
    self, RetryClass, FINAL_DEADLINE_MS, GEMINI_FINISH_TIMEOUT_MS, MAX_FINAL_QUEUE_DEPTH,
    MAX_TRANSLATION_ATTEMPTS, OPENAI_FINISH_TIMEOUT_MS, OPENAI_PROVIDER_FINISH_TIMEOUT_MS,
    PROVIDER_FINISH_TIMEOUT_MS,
};
use mimi_core::{
    bridge, NoopArchive, SubtitleEvent, SubtitleReducer, UtteranceRole, MAX_SUBTITLE_TEXT_BYTES,
};
use proptest::prelude::*;
use serde_json::json;
use std::collections::{HashMap, HashSet, VecDeque};

const HISTORY_LIMIT: usize = 5;

#[derive(Debug, Clone)]
enum ReducerAction {
    Apply(SubtitleEvent),
    RegisterIdentity(String),
    RegisterOrder(String, u64),
    ResetTransient,
    BeginNewSession,
    SetHistoryLimit(usize),
}

fn short_text() -> impl Strategy<Value = String> {
    prop_oneof![
        Just(String::new()),
        Just("  ".to_string()),
        "[a-z]{1,6}",
        "[a-z]{1,4}[.!?]",
        "[一-龥]{1,4}[。！？]?",
    ]
}

fn meaningful_text() -> impl Strategy<Value = String> {
    prop_oneof!["[a-z]{2,8}", "[一-龥]{2,6}"]
}

fn short_id() -> impl Strategy<Value = String> {
    prop_oneof![
        Just(String::new()),
        Just("a".to_string()),
        Just("b".to_string()),
        Just("c".to_string()),
        Just("d".to_string()),
    ]
}

fn subtitle_event() -> impl Strategy<Value = SubtitleEvent> {
    prop_oneof![
        (short_id(), 0u64..8).prop_map(|(utterance_id, source_order)| {
            SubtitleEvent::SourceBoundary {
                utterance_id,
                source_order,
            }
        }),
        short_text().prop_map(SubtitleEvent::SourceDraft),
        (0u64..4, short_text()).prop_map(|(utterance_id, text)| {
            SubtitleEvent::SourceUtteranceDraft { utterance_id, text }
        }),
        short_text().prop_map(SubtitleEvent::SourceFinal),
        short_text().prop_map(SubtitleEvent::TranslationDraft),
        short_text().prop_map(SubtitleEvent::TranslationFinal),
        (proptest::option::of(0u64..4), short_text(), short_text()).prop_map(
            |(source_utterance_id, source, translation)| SubtitleEvent::PreviewPair {
                source_utterance_id,
                source,
                translation,
            }
        ),
        Just(SubtitleEvent::ClearPreview),
        (0u64..4).prop_map(|source_utterance_id| SubtitleEvent::WithdrawPreview {
            source_utterance_id
        }),
        (short_id(), any::<bool>(), any::<bool>(), short_text()).prop_map(
            |(utterance_id, is_src, is_final, text)| SubtitleEvent::UtteranceText {
                utterance_id,
                role: if is_src {
                    UtteranceRole::Source
                } else {
                    UtteranceRole::Translation
                },
                text,
                is_final,
            }
        ),
        (short_text(), short_text()).prop_map(|(source, translation)| SubtitleEvent::FinalPair {
            source,
            translation,
        }),
        (short_id(), short_text(), short_text()).prop_map(|(utterance_id, source, translation)| {
            SubtitleEvent::IdentifiedFinalPair {
                utterance_id,
                source,
                translation,
            }
        }),
        (
            0u64..4,
            proptest::option::of(0u64..4),
            short_text(),
            short_text()
        )
            .prop_map(|(utterance_id, source_utterance_id, source, translation)| {
                SubtitleEvent::ConfirmedPair {
                    utterance_id,
                    source_utterance_id,
                    source,
                    translation,
                }
            }),
        Just(SubtitleEvent::Clear),
    ]
}

fn reducer_action() -> impl Strategy<Value = ReducerAction> {
    prop_oneof![
        8 => subtitle_event().prop_map(ReducerAction::Apply),
        2 => short_id().prop_map(ReducerAction::RegisterIdentity),
        3 => (short_id(), 0u64..8).prop_map(|(id, order)| ReducerAction::RegisterOrder(id, order)),
        1 => Just(ReducerAction::ResetTransient),
        1 => Just(ReducerAction::BeginNewSession),
        1 => (0usize..=HISTORY_LIMIT).prop_map(ReducerAction::SetHistoryLimit),
    ]
}

#[derive(Debug, Clone)]
enum AlignerAction {
    Observe {
        event: LivePairEvent,
        identity: LivePairIdentity,
        ts_ns: u64,
    },
    Discard(String),
    Clear,
}

fn aligner_id() -> impl Strategy<Value = String> {
    prop_oneof![
        Just("s1".to_string()),
        Just("s2".to_string()),
        Just("s3".to_string()),
        Just("r1".to_string()),
        Just("r2".to_string()),
        Just("r3".to_string()),
    ]
}

fn aligner_action() -> impl Strategy<Value = AlignerAction> {
    let event_strat = prop_oneof![
        (short_text(), proptest::option::of(Just("en".to_string())))
            .prop_map(|(text, language)| LivePairEvent::SourceDraft { text, language }),
        (short_text(), proptest::option::of(Just("en".to_string())))
            .prop_map(|(text, language)| LivePairEvent::SourceFinal { text, language }),
        short_text().prop_map(|text| LivePairEvent::TranslationDraft { text }),
        short_text().prop_map(|text| LivePairEvent::TranslationFinal { text }),
        Just(LivePairEvent::ItemCreated),
        Just(LivePairEvent::SessionFinished),
        any::<bool>().prop_map(|is_content| LivePairEvent::Passthrough { is_content }),
    ];
    let id_strat = (
        proptest::option::of(aligner_id()),
        proptest::option::of(aligner_id()),
    )
        .prop_map(|(item_id, previous_item_id)| LivePairIdentity {
            item_id,
            previous_item_id,
        });
    prop_oneof![
        10 => (event_strat, id_strat, 0u64..5_000_000_000u64).prop_map(|(event, identity, ts_ns)| {
            AlignerAction::Observe { event, identity, ts_ns }
        }),
        1 => aligner_id().prop_map(AlignerAction::Discard),
        1 => Just(AlignerAction::Clear),
    ]
}

#[derive(Debug, Clone)]
enum CommitterAction {
    Source(String, Option<u64>),
    Translation(String, Option<u64>),
    Settle(u64),
    TurnComplete(u64),
    IsolateSource,
    Finish,
    Reset,
}

fn committer_action() -> impl Strategy<Value = CommitterAction> {
    prop_oneof![
        6 => (short_text(), proptest::option::of(0u64..40_000)).prop_map(|(d, t)| CommitterAction::Source(d, t)),
        6 => (short_text(), proptest::option::of(0u64..40_000)).prop_map(|(d, t)| CommitterAction::Translation(d, t)),
        2 => (0u64..60_000).prop_map(CommitterAction::Settle),
        1 => (0u64..60_000).prop_map(CommitterAction::TurnComplete),
        1 => Just(CommitterAction::IsolateSource),
        1 => Just(CommitterAction::Finish),
        1 => Just(CommitterAction::Reset),
    ]
}

/// Replay is deterministic apart from two intentional run-to-run differences:
/// process-global `layout_epoch` counters and wall-clock `createdAt` stamps.
fn normalize_determinism(json: &str) -> String {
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
    // Default 256 cases keeps routine local/CI checks fast while still
    // respecting PROPTEST_CASES for deeper fuzzing runs.

    // =========================================================================
    // 1. General Stateful Invariants & Determinism
    // =========================================================================

    #[test]
    fn reducer_full_public_api_preserves_validated_state_and_owner_isolation(
        actions in proptest::collection::vec(reducer_action(), 0..60)
    ) {
        let mut reducer = SubtitleReducer::<NoopArchive>::new(HISTORY_LIMIT);
        for (step, action) in actions.into_iter().enumerate() {
            let had_confirmed_display = reducer.snapshot.display_pair_final && reducer.snapshot.display_pair.is_some();
            let is_clear_preview = matches!(action, ReducerAction::Apply(SubtitleEvent::ClearPreview));
            match action.clone() {
                ReducerAction::Apply(event) => reducer.apply(event),
                ReducerAction::RegisterIdentity(id) => reducer.register_source_identity(&id),
                ReducerAction::RegisterOrder(id, order) => {
                    let _ = reducer.register_source_order(&id, order);
                }
                ReducerAction::ResetTransient => reducer.reset_transient(),
                ReducerAction::BeginNewSession => reducer.begin_new_session(),
                ReducerAction::SetHistoryLimit(limit) => reducer.set_history_limit(limit),
            }
            prop_assert!(
                reducer.validate_state(HISTORY_LIMIT).is_ok(),
                "reducer state invalid after step {} ({:?}): snapshot={:?}",
                step, action, reducer.snapshot
            );
            // Implicit invariant (09d12d03f): ClearPreview never wipes a confirmed display_pair.
            if is_clear_preview && had_confirmed_display {
                prop_assert!(
                    reducer.snapshot.display_pair.is_some() && reducer.snapshot.display_pair_final,
                    "ClearPreview erased confirmed display_pair at step {}",
                    step
                );
            }
            // Implicit invariant (fbccb879d): realtime_preview never mixes distinct utterance_ids.
            if let Some(preview) = &reducer.snapshot.realtime_preview {
                if !preview.source.text.is_empty() && !preview.translation.text.is_empty() {
                    prop_assert_eq!(
                        &preview.source.utterance_id,
                        &preview.translation.utterance_id,
                        "realtime_preview mixed distinct owners at step {}",
                        step
                    );
                }
            }
        }
    }

    #[test]
    fn reducer_replay_is_deterministic(events in proptest::collection::vec(subtitle_event(), 0..40)) {
        let run = |events: &[SubtitleEvent]| {
            let mut reducer = SubtitleReducer::<NoopArchive>::new(HISTORY_LIMIT);
            for e in events {
                reducer.apply(e.clone());
            }
            normalize_determinism(&serde_json::to_string(&reducer.snapshot).unwrap())
        };
        prop_assert_eq!(run(&events), run(&events));
    }

    #[test]
    fn live_pair_aligner_preserves_state_bounds_and_never_cross_pairs(
        actions in proptest::collection::vec(aligner_action(), 0..80)
    ) {
        let mut aligner = LivePairAligner::default();
        let mut source_texts: HashMap<String, HashSet<String>> = HashMap::new();
        let mut translation_texts_for_source: HashMap<String, HashSet<String>> = HashMap::new();
        let mut links: HashMap<String, String> = HashMap::new();

        for (step, action) in actions.into_iter().enumerate() {
            let emitted = match action.clone() {
                AlignerAction::Observe { event, identity, ts_ns } => {
                    match &event {
                        LivePairEvent::ItemCreated => {
                            if let (Some(item), Some(prev)) = (&identity.item_id, &identity.previous_item_id) {
                                links.insert(item.clone(), prev.clone());
                            }
                        }
                        LivePairEvent::SourceDraft { text, .. } | LivePairEvent::SourceFinal { text, .. } => {
                            if let Some(item) = &identity.item_id {
                                links.remove(item);
                                source_texts.entry(item.clone()).or_default().insert(text.trim().to_string());
                            }
                        }
                        LivePairEvent::TranslationFinal { text } => {
                            if let Some(resp) = &identity.item_id {
                                if let Some(src) = links.get(resp) {
                                    translation_texts_for_source
                                        .entry(src.clone())
                                        .or_default()
                                        .insert(text.trim().to_string());
                                }
                            }
                        }
                        _ => {}
                    }
                    aligner.observe_at(&event, &identity, ts_ns)
                }
                AlignerAction::Discard(id) => {
                    aligner.discard_item(id);
                    Vec::new()
                }
                AlignerAction::Clear => {
                    aligner.clear_content();
                    Vec::new()
                }
            };
            prop_assert!(
                aligner.validate_state().is_ok(),
                "aligner state invalid at step {}: {:?}",
                step, action
            );
            prop_assert!(aligner.tracked_utterance_count() <= MAX_TRACKED_ITEMS);
            prop_assert!(aligner.response_count() <= MAX_TRACKED_ITEMS);
            prop_assert!(aligner.discarded_item_count() <= MAX_TRACKED_ITEMS);
            for ev in emitted {
                if let LivePairEvent::FinalPair { utterance_id, source, translation, .. } = ev {
                    prop_assert!(!source.trim().is_empty());
                    prop_assert!(!translation.trim().is_empty());
                    // Historical fix (0d2141a12): strict identity pairing — never cross-pair.
                    prop_assert!(
                        source_texts.get(&utterance_id).is_some_and(|s| s.contains(&source)),
                        "FinalPair source {:?} did not come from utterance {:?} at step {}",
                        source, utterance_id, step
                    );
                    prop_assert!(
                        translation_texts_for_source.get(&utterance_id).is_some_and(|t| t.contains(&translation)),
                        "FinalPair translation {:?} was not linked to utterance {:?} at step {}",
                        translation, utterance_id, step
                    );
                }
            }
        }
    }

    #[test]
    fn openai_committer_preserves_state_invariants(
        gemini_mode in any::<bool>(),
        actions in proptest::collection::vec(committer_action(), 0..80)
    ) {
        let mut committer = if gemini_mode {
            OpenAITranscriptPairCommitter::new_gemini()
        } else {
            OpenAITranscriptPairCommitter::new(16, Some("en".into()))
        };
        let expected_limit = if gemini_mode { 320 } else { 16 };
        let mut clock = 0u64;
        for (step, action) in actions.into_iter().enumerate() {
            let events = match action.clone() {
                CommitterAction::Source(delta, dt) => {
                    let ts = dt.map(|d| { clock = clock.saturating_add(d % 5000); clock });
                    committer.append_source_delta(&delta, ts)
                }
                CommitterAction::Translation(delta, dt) => {
                    let ts = dt.map(|d| { clock = clock.saturating_add(d % 5000); clock });
                    committer.append_translation_delta(&delta, ts)
                }
                CommitterAction::Settle(dt) => {
                    clock = clock.saturating_add(dt % 25_000);
                    committer.settle(clock)
                }
                CommitterAction::TurnComplete(dt) => {
                    clock = clock.saturating_add(dt % 5_000);
                    committer.note_turn_complete(clock);
                    Vec::new()
                }
                CommitterAction::IsolateSource => committer.isolate_source(),
                CommitterAction::Finish => committer.finish(),
                CommitterAction::Reset => {
                    committer.reset();
                    Vec::new()
                }
            };
            prop_assert!(
                committer.validate_state(expected_limit).is_ok(),
                "committer state invalid at step {} (gemini={}, action={:?})",
                step, gemini_mode, action
            );
            for ev in events {
                if let TranscriptEvent::SubtitleFinalPair { source, translation, .. } = ev {
                    prop_assert_eq!(source.trim(), source.as_str());
                    prop_assert_eq!(translation.trim(), translation.as_str());
                    prop_assert!(source.chars().any(|c| !c.is_whitespace() && c.is_alphanumeric()));
                    prop_assert!(translation.chars().any(|c| !c.is_whitespace() && c.is_alphanumeric()));
                }
            }
        }
    }

    // =========================================================================
    // 2. History-to-Property Regression Suite (each historical fix -> property)
    // =========================================================================

    /// Fix 87c93806c: isolating source hides stale originals, bounds translation,
    /// and returning originals NEVER pair with translation accumulated while isolated.
    #[test]
    fn prop_fix_87c93806c_isolated_translation_never_contaminates_returning_source(
        stale_src in meaningful_text(),
        isolated_trans in proptest::collection::vec(meaningful_text(), 1..8),
        new_src in meaningful_text(),
        new_trans in meaningful_text(),
    ) {
        let mut committer = OpenAITranscriptPairCommitter::new(12, Some("en".into()));
        let _ = committer.append_source_delta(&stale_src, Some(100));
        let iso_events = committer.isolate_source();
        prop_assert_eq!(iso_events.len(), 1);
        for (i, chunk) in isolated_trans.iter().enumerate() {
            let evs = committer.append_translation_delta(chunk, Some(200 + i as u64 * 50));
            // Must never confirm an unpaired final while source is isolated.
            let no_final = evs
                .iter()
                .all(|e| !matches!(e, TranscriptEvent::SubtitleFinalPair { .. }));
            prop_assert!(no_final, "isolated translation must never confirm a final pair");
            prop_assert!(committer.validate_state(12).is_ok());
        }
        // Source returns: isolated translation must be discarded, not paired with new_src.
        let ret_src = committer.append_source_delta(&format!("{new_src}."), Some(2000));
        let cleared_trans = ret_src
            .iter()
            .any(|e| matches!(e, TranscriptEvent::TranslationDraft(t) if t.is_empty()));
        let no_final_on_return = ret_src
            .iter()
            .all(|e| !matches!(e, TranscriptEvent::SubtitleFinalPair { .. }));
        prop_assert!(cleared_trans, "returning source must clear isolated translation draft");
        prop_assert!(no_final_on_return, "returning source must not pair with isolated translation");
        let _ = committer.append_translation_delta(&format!("{new_trans}."), Some(2100));
        let done = committer.finish();
        for ev in done {
            if let TranscriptEvent::SubtitleFinalPair { source, translation, .. } = ev {
                prop_assert_eq!(source, format!("{new_src}."));
                prop_assert_eq!(translation, format!("{new_trans}."));
            }
        }
    }

    /// Fix 2839d6cfe & fd86259fd: Gemini cumulative checkpoints commit only the
    /// newly extended suffix on subsequent quiet settles, never duplicating the prefix.
    #[test]
    fn prop_fix_fd86259fd_gemini_cumulative_checkpoint_commits_only_new_suffix(
        part1_src in "[a-z]{3,10}",
        part2_src in "[a-z]{3,10}",
        part1_tr in "[一-龥]{2,6}",
        part2_tr in "[一-龥]{2,6}",
    ) {
        let mut committer = OpenAITranscriptPairCommitter::new_gemini();
        // Establish cumulative evidence on both lanes.
        let p1s_half = &part1_src[..2];
        let p1t_half: String = part1_tr.chars().take(1).collect();
        let _ = committer.append_source_delta(p1s_half, Some(100));
        let _ = committer.append_source_delta(&part1_src, Some(200));
        let _ = committer.append_translation_delta(&p1t_half, Some(150));
        let _ = committer.append_translation_delta(&part1_tr, Some(250));

        let first = committer.settle(250 + GEMINI_TRANSCRIPT_QUIET_MS);
        prop_assert_eq!(
            first,
            vec![TranscriptEvent::SubtitleFinalPair {
                source: part1_src.clone(),
                language: None,
                translation: part1_tr.clone(),
            }]
        );

        // Cumulative resend of exact same prefix is ignored.
        let dup_s = committer.append_source_delta(&part1_src, Some(3_000));
        prop_assert!(dup_s.is_empty());

        // Cumulative extension after checkpoint emits ONLY part2 on next settle.
        let full_src = format!("{part1_src} {part2_src}");
        let full_tr = format!("{part1_tr}{part2_tr}");
        let _ = committer.append_source_delta(&full_src, Some(3_100));
        let _ = committer.append_translation_delta(&full_tr, Some(3_200));
        let second = committer.settle(3_200 + GEMINI_TRANSCRIPT_QUIET_MS);
        prop_assert_eq!(
            second,
            vec![TranscriptEvent::SubtitleFinalPair {
                source: part2_src,
                language: None,
                translation: part2_tr,
            }]
        );
        prop_assert!(committer.validate_state(320).is_ok());
    }

    /// Fix 1f6f26d59: A late HTTP ConfirmedPair for an older source_utterance_id
    /// remains durable in history, but NEVER overwrites a newer visible source draft.
    #[test]
    fn prop_fix_1f6f26d59_late_confirmation_never_overwrites_newer_visible_source(
        old_src in meaningful_text(),
        old_tr in meaningful_text(),
        new_src in meaningful_text(),
        old_id in 1u64..50,
        delta_id in 1u64..50,
    ) {
        let new_id = old_id + delta_id;
        let mut reducer = SubtitleReducer::<NoopArchive>::new(HISTORY_LIMIT);
        reducer.apply(SubtitleEvent::SourceUtteranceDraft {
            utterance_id: old_id,
            text: old_src.clone(),
        });
        reducer.apply(SubtitleEvent::SourceUtteranceDraft {
            utterance_id: new_id,
            text: new_src.clone(),
        });
        reducer.apply(SubtitleEvent::ConfirmedPair {
            utterance_id: 1,
            source_utterance_id: Some(old_id),
            source: old_src.clone(),
            translation: old_tr.clone(),
        });
        prop_assert_eq!(reducer.snapshot.source.text.as_str(), new_src.trim());
        prop_assert_eq!(reducer.snapshot.history.len(), 1);
        prop_assert_eq!(reducer.snapshot.history[0].source.as_str(), old_src.trim());
        prop_assert!(reducer.validate_state(HISTORY_LIMIT).is_ok());
    }

    /// Fix 4793d5145: WithdrawPreview only withdraws unconfirmed content owned by
    /// the matching source_utterance_id and never erases another utterance or a final.
    #[test]
    fn prop_fix_4793d5145_withdraw_preview_respects_ownership_and_finals(
        src_text in meaningful_text(),
        tr_text in meaningful_text(),
        owner_id in 1u64..100,
        other_id in 1u64..100,
    ) {
        prop_assume!(owner_id != other_id);
        let mut reducer = SubtitleReducer::<NoopArchive>::new(HISTORY_LIMIT);
        reducer.apply(SubtitleEvent::SourceUtteranceDraft {
            utterance_id: owner_id,
            text: src_text.clone(),
        });
        reducer.apply(SubtitleEvent::PreviewPair {
            source_utterance_id: Some(owner_id),
            source: src_text.clone(),
            translation: tr_text.clone(),
        });
        // Wrong owner cannot withdraw.
        reducer.apply(SubtitleEvent::WithdrawPreview {
            source_utterance_id: other_id,
        });
        prop_assert_eq!(reducer.snapshot.source.text.as_str(), src_text.trim());
        prop_assert!(reducer.snapshot.preview_pair.is_some());

        // Matching owner withdraws unconfirmed preview & source.
        reducer.apply(SubtitleEvent::WithdrawPreview {
            source_utterance_id: owner_id,
        });
        prop_assert!(reducer.snapshot.preview_pair.is_none());
        prop_assert!(reducer.snapshot.source.text.is_empty());

        // Once confirmed, even the matching owner cannot withdraw display_pair.
        reducer.apply(SubtitleEvent::ConfirmedPair {
            utterance_id: 1,
            source_utterance_id: Some(owner_id),
            source: src_text.clone(),
            translation: tr_text.clone(),
        });
        reducer.apply(SubtitleEvent::WithdrawPreview {
            source_utterance_id: owner_id,
        });
        prop_assert!(reducer.snapshot.display_pair_final);
        prop_assert!(reducer.snapshot.display_pair.is_some());
        prop_assert!(reducer.validate_state(HISTORY_LIMIT).is_ok());
    }

    /// Fix 27b13ea33: Duplicate IdentifiedFinalPair with the same utterance_id
    /// is idempotent and never appends a second history entry.
    #[test]
    fn prop_fix_27b13ea33_identified_final_pair_is_idempotent(
        id in "[a-z]{1,6}",
        src in meaningful_text(),
        tr in meaningful_text(),
        repeats in 2usize..6,
    ) {
        let mut reducer = SubtitleReducer::<NoopArchive>::new(HISTORY_LIMIT);
        for _ in 0..repeats {
            reducer.apply(SubtitleEvent::IdentifiedFinalPair {
                utterance_id: id.clone(),
                source: src.clone(),
                translation: tr.clone(),
            });
        }
        prop_assert_eq!(reducer.snapshot.history.len(), 1);
        prop_assert!(reducer.validate_state(HISTORY_LIMIT).is_ok());
    }

    /// Fix 0d2141a12 & 8e1b1a71f: Identified orphan translations without an
    /// ItemCreated link NEVER guess FIFO, and source_ordinal stays strictly increasing.
    #[test]
    fn prop_fix_0d2141a12_orphan_identified_translation_never_guesses_fifo(
        src_text in meaningful_text(),
        orphan_tr in meaningful_text(),
        count in 2usize..12,
    ) {
        let mut aligner = LivePairAligner::default();
        let mut prev_ord = None;
        for i in 0..count {
            let sid = format!("src-{i}");
            let _ = aligner.observe_at(
                &LivePairEvent::SourceFinal {
                    text: format!("{src_text} {i}"),
                    language: Some("en".into()),
                },
                &LivePairIdentity {
                    item_id: Some(sid.clone()),
                    previous_item_id: None,
                },
                i as u64 * 1_000_000,
            );
            let ord = aligner.source_ordinal(&sid);
            prop_assert!(ord.is_some());
            if let Some(p) = prev_ord {
                prop_assert!(ord.unwrap() > p);
            }
            prev_ord = ord;
        }
        // Unlinked response ID must emit nothing.
        let out_draft = aligner.observe_at(
            &LivePairEvent::TranslationDraft { text: orphan_tr.clone() },
            &LivePairIdentity {
                item_id: Some("orphan-resp".into()),
                previous_item_id: None,
            },
            999_000_000,
        );
        let out_final = aligner.observe_at(
            &LivePairEvent::TranslationFinal { text: orphan_tr },
            &LivePairIdentity {
                item_id: Some("orphan-resp".into()),
                previous_item_id: None,
            },
            1_000_000_000,
        );
        prop_assert!(out_draft.is_empty());
        prop_assert!(out_final.is_empty());
        prop_assert!(aligner.validate_state().is_ok());
    }

    /// Bridge stateless round-trip invariant: every Ok response from
    /// `bridge::exchange` produces a state accepted by the next call (never self-locking).
    #[test]
    fn prop_bridge_exchange_never_returns_unrestorable_state(
        events in proptest::collection::vec(subtitle_event(), 1..25)
    ) {
        let created: serde_json::Value = serde_json::from_str(
            &bridge::exchange(&json!({"operation":{"type":"create","history_limit":3}}).to_string())
                .unwrap(),
        )
        .unwrap();
        let mut state = created["state"].as_str().unwrap().to_owned();
        for event in events {
            let req = json!({
                "state": state,
                "operation": {
                    "type": "apply",
                    "event": event,
                }
            })
            .to_string();
            let resp_raw = bridge::exchange(&req).expect("valid bridge apply must succeed");
            let resp: serde_json::Value = serde_json::from_str(&resp_raw).unwrap();
            state = resp["state"].as_str().unwrap().to_owned();
        }
        // Final state must remain restorable by a subsequent reset call.
        let reset_req = json!({"state": state, "operation": {"type": "reset"}}).to_string();
        prop_assert!(bridge::exchange(&reset_req).is_ok());
    }

    /// Policy fail-closed invariant: arbitrary user text never tricks classify_failure.
    #[test]
    fn classify_failure_is_fail_closed_on_arbitrary_user_text(raw in ".*") {
        let class = translation_policy::classify_failure(&raw);
        if class != RetryClass::Permanent {
            let valid_exact = matches!(
                raw.as_str(),
                "translation_timeout" | "translation_network" | "translation_invalid_http"
            );
            let valid_prefixed = raw
                .strip_prefix("translation_http_")
                .or_else(|| raw.strip_prefix("translation_rejected_"))
                .is_some_and(|s| s.len() == 3 && s.bytes().all(|b| b.is_ascii_digit()));
            prop_assert!(
                valid_exact || valid_prefixed,
                "unexpected non-permanent classification for {:?}: {:?}",
                raw, class
            );
        }
    }
}

// =============================================================================
// 3. Bounded Exhaustive Proofs (Explicit-State Model Checking)
// =============================================================================

/// Complete formal verification over all 65,536 u16 HTTP status codes and the
/// bounded parameter space of `translation_policy`.
#[test]
fn exhaustive_proof_translation_policy_domain() {
    for status in 0u16..=u16::MAX {
        let class = translation_policy::classify_http(status);
        match status {
            429 => assert_eq!(class, RetryClass::RateLimited),
            408 | 500..=u16::MAX => assert_eq!(class, RetryClass::Temporary),
            _ => assert_eq!(class, RetryClass::Permanent),
        }
        if (100..=599).contains(&status) {
            let code_http = format!("translation_http_{status:03}");
            let code_rej = format!("translation_rejected_{status:03}");
            assert_eq!(translation_policy::classify_failure(&code_http), class);
            assert_eq!(translation_policy::classify_failure(&code_rej), class);
        }
    }

    let streaks: Vec<usize> = (0..=64)
        .chain([1000, usize::MAX / 2, usize::MAX - 1, usize::MAX])
        .collect();
    for class in [
        RetryClass::Permanent,
        RetryClass::Temporary,
        RetryClass::RateLimited,
    ] {
        let mut prev: Option<u64> = None;
        for &streak in &streaks {
            let delay = translation_policy::retry_delay_ms(class, streak);
            match class {
                RetryClass::Permanent => assert_eq!(delay, None),
                RetryClass::Temporary | RetryClass::RateLimited => {
                    let d = delay.expect("non-permanent must have delay");
                    assert!(d > 0 && d <= 8_000, "delay out of bounds: {d}");
                    if let Some(p) = prev {
                        assert!(d >= p, "delay not monotonic: {p} -> {d} at streak {streak}");
                    }
                    prev = Some(d);
                }
            }
        }
    }

    let attempts = [
        0,
        1,
        2,
        MAX_TRANSLATION_ATTEMPTS,
        MAX_TRANSLATION_ATTEMPTS + 1,
        usize::MAX,
    ];
    let remaining_samples = [
        0,
        1,
        599,
        600,
        601,
        3_999,
        4_000,
        4_001,
        7_999,
        8_000,
        8_001,
        FINAL_DEADLINE_MS,
        u64::MAX,
    ];
    for class in [
        RetryClass::Permanent,
        RetryClass::Temporary,
        RetryClass::RateLimited,
    ] {
        for &attempt in &attempts {
            for &streak in &[0, 1, 2, 5, usize::MAX] {
                for &rem in &remaining_samples {
                    let dec = translation_policy::retry_with_remaining(class, attempt, streak, rem);
                    let delay = translation_policy::retry_delay_ms(class, streak);
                    let expected_exhausted = attempt == 0 || attempt >= MAX_TRANSLATION_ATTEMPTS;
                    let expected_expired = rem == 0 || delay.is_some_and(|d| d >= rem);
                    let expected_retry =
                        !expected_exhausted && !expected_expired && delay.is_some();
                    assert_eq!(dec.exhausted, expected_exhausted);
                    assert_eq!(dec.expired, expected_expired);
                    assert_eq!(dec.retry, expected_retry);
                    if dec.retry {
                        assert_eq!(dec.delay_ms, delay.unwrap());
                        assert!(dec.delay_ms < rem);
                    } else {
                        assert_eq!(dec.delay_ms, 0);
                    }
                }
            }
        }
    }

    const {
        assert!(OPENAI_FINISH_TIMEOUT_MS < OPENAI_PROVIDER_FINISH_TIMEOUT_MS);
        assert!(GEMINI_FINISH_TIMEOUT_MS < PROVIDER_FINISH_TIMEOUT_MS);
    }
    assert!(translation_policy::can_enqueue(
        MAX_FINAL_QUEUE_DEPTH - 1,
        true
    ));
    assert!(!translation_policy::can_enqueue(
        MAX_FINAL_QUEUE_DEPTH,
        true
    ));
    assert!(!translation_policy::can_enqueue(0, false));
}

/// Bounded explicit-state BFS model check over `SubtitleReducer`:
/// exhaustively explores every reachable sequence up to depth 4 across the
/// 9 critical abstract actions (including the exact families that produced
/// counterexamples CE-1 and CE-2), deduplicating visited serialized states.
#[test]
fn bounded_bfs_model_check_subtitle_reducer_depth_4() {
    #[derive(Clone, Copy, Debug)]
    enum AbsOp {
        TransFinalA,
        TransDraftB,
        SourceDraftA,
        SourceUtteranceEmpty,
        RegisterOrderA1,
        RegisterOrderB2,
        IdentifiedFinalA,
        ResetTransient,
        Clear,
    }
    const OPS: [AbsOp; 9] = [
        AbsOp::TransFinalA,
        AbsOp::TransDraftB,
        AbsOp::SourceDraftA,
        AbsOp::SourceUtteranceEmpty,
        AbsOp::RegisterOrderA1,
        AbsOp::RegisterOrderB2,
        AbsOp::IdentifiedFinalA,
        AbsOp::ResetTransient,
        AbsOp::Clear,
    ];

    fn apply_op(r: &mut SubtitleReducer<NoopArchive>, op: AbsOp) {
        match op {
            AbsOp::TransFinalA => r.apply(SubtitleEvent::UtteranceText {
                utterance_id: "a".into(),
                role: UtteranceRole::Translation,
                text: "tA".into(),
                is_final: true,
            }),
            AbsOp::TransDraftB => r.apply(SubtitleEvent::UtteranceText {
                utterance_id: "b".into(),
                role: UtteranceRole::Translation,
                text: "tB".into(),
                is_final: false,
            }),
            AbsOp::SourceDraftA => r.apply(SubtitleEvent::SourceDraft("sA".into())),
            AbsOp::SourceUtteranceEmpty => r.apply(SubtitleEvent::SourceUtteranceDraft {
                utterance_id: 1,
                text: String::new(),
            }),
            AbsOp::RegisterOrderA1 => {
                let _ = r.register_source_order("a", 1);
            }
            AbsOp::RegisterOrderB2 => {
                let _ = r.register_source_order("b", 2);
            }
            AbsOp::IdentifiedFinalA => r.apply(SubtitleEvent::IdentifiedFinalPair {
                utterance_id: "a".into(),
                source: "sA".into(),
                translation: "tA".into(),
            }),
            AbsOp::ResetTransient => r.reset_transient(),
            AbsOp::Clear => r.apply(SubtitleEvent::Clear),
        }
    }

    let initial = SubtitleReducer::<NoopArchive>::new(2);
    let initial_json = serde_json::to_string(&initial).unwrap();
    let mut visited: HashSet<String> = HashSet::new();
    let mut queue: VecDeque<(String, Vec<AbsOp>)> = VecDeque::new();
    visited.insert(normalize_determinism(&initial_json));
    queue.push_back((initial_json, Vec::new()));

    let mut transitions_checked = 0usize;
    while let Some((state_json, trace)) = queue.pop_front() {
        if trace.len() >= 4 {
            continue;
        }
        for &op in &OPS {
            let mut reducer: SubtitleReducer<NoopArchive> =
                serde_json::from_str(&state_json).unwrap();
            apply_op(&mut reducer, op);
            transitions_checked += 1;

            let mut next_trace = trace.clone();
            next_trace.push(op);

            assert!(
                reducer.validate_state(2).is_ok(),
                "BFS found counterexample trace: {:?}",
                next_trace
            );
            assert!(reducer.snapshot.history.len() <= 2);
            if let Some(preview) = &reducer.snapshot.realtime_preview {
                if !preview.source.text.is_empty() && !preview.translation.text.is_empty() {
                    assert_eq!(
                        preview.source.utterance_id, preview.translation.utterance_id,
                        "BFS found cross-owner realtime_preview on {:?}",
                        next_trace
                    );
                }
            }

            let next_json = serde_json::to_string(&reducer).unwrap();
            let norm = normalize_determinism(&next_json);
            if visited.insert(norm) {
                queue.push_back((next_json, next_trace));
            }
        }
    }
    assert!(
        transitions_checked > 500,
        "unexpectedly small BFS graph: {transitions_checked}"
    );
}

// =============================================================================
// 4. Verified Fixes for Discovered Counterexamples & Documented Boundaries
// =============================================================================

/// Verifies the three concrete counterexamples found and fixed during this audit.
#[test]
fn discovered_counterexamples_are_fixed() {
    // CE-1: UtteranceText(Translation, final) -> ResetTransient -> RegisterOrder
    let mut r1 = SubtitleReducer::<NoopArchive>::new(HISTORY_LIMIT);
    r1.apply(SubtitleEvent::UtteranceText {
        utterance_id: "a".into(),
        role: UtteranceRole::Translation,
        text: "a".into(),
        is_final: true,
    });
    r1.reset_transient();
    assert!(r1.register_source_order("a", 1));
    assert!(r1.validate_state(HISTORY_LIMIT).is_ok());

    // CE-2: UtteranceText(Translation) -> SourceDraft -> RegisterOrder -> SourceUtteranceDraft("")
    let mut r2 = SubtitleReducer::<NoopArchive>::new(HISTORY_LIMIT);
    r2.apply(SubtitleEvent::UtteranceText {
        utterance_id: "d".into(),
        role: UtteranceRole::Translation,
        text: "a".into(),
        is_final: false,
    });
    r2.apply(SubtitleEvent::SourceDraft("a".into()));
    assert!(r2.register_source_order("d", 1));
    r2.apply(SubtitleEvent::SourceUtteranceDraft {
        utterance_id: 0,
        text: String::new(),
    });
    assert!(r2.validate_state(HISTORY_LIMIT).is_ok());

    // CE-3: Multi-byte UTF-8 with large pending limit cannot exceed MAX_SUBTITLE_TEXT_BYTES
    // without tripping safety reset (normal mode) or byte-aware truncation (isolated mode).
    let mut committer = OpenAITranscriptPairCommitter::new(2000, None);
    let emoji_chunk = "😀".repeat(4097);
    let mut saw_safety_error = false;
    for _ in 0..4 {
        let evs = committer.append_source_delta(&emoji_chunk, None);
        if evs.iter().any(|e| matches!(e, TranscriptEvent::Error { code, .. } if code == "openai_transcript_safety_limit")) {
            saw_safety_error = true;
        }
        assert!(committer.validate_state(2000).is_ok());
    }
    assert!(saw_safety_error);

    let mut iso_committer = OpenAITranscriptPairCommitter::new(20_000, None);
    iso_committer.isolate_source();
    let _ = iso_committer.append_translation_delta(&"😀".repeat(17_000), None);
    assert!(iso_committer.validate_state(20_000).is_ok());
}

/// Documented design boundary counterexample (not a bug; bounded tombstone trade-off):
/// When `clear_content()` retires more than `MAX_TRACKED_ITEMS` (64) distinct IDs
/// across sources and responses, the FIFO tombstone queue evicts the oldest IDs.
#[test]
fn documented_boundary_live_pair_clear_content_tombstone_window() {
    let mut aligner = LivePairAligner::default();
    for i in 0..40 {
        let sid = format!("s{i}");
        let rid = format!("r{i}");
        aligner.observe_at(
            &LivePairEvent::SourceDraft {
                text: format!("src {i}"),
                language: None,
            },
            &LivePairIdentity {
                item_id: Some(sid.clone()),
                previous_item_id: None,
            },
            i as u64,
        );
        aligner.observe_at(
            &LivePairEvent::ItemCreated,
            &LivePairIdentity {
                item_id: Some(rid),
                previous_item_id: Some(sid),
            },
            i as u64,
        );
    }
    aligner.clear_content();
    assert_eq!(aligner.discarded_item_count(), MAX_TRACKED_ITEMS);
    // The 80 retired IDs exceed the 64-entry tombstone cap, so `s0` was evicted.
    let late = aligner.observe_at(
        &LivePairEvent::SourceFinal {
            text: "late".into(),
            language: None,
        },
        &LivePairIdentity {
            item_id: Some("s0".into()),
            previous_item_id: None,
        },
        999,
    );
    assert_eq!(late.len(), 1);
    assert!(aligner.validate_state().is_ok());

    // Direct Rust API precondition: LivePairAligner expects callers (such as bridge::exchange)
    // to enforce MAX_SUBTITLE_TEXT_BYTES before calling observe_at / discard_item.
    let mut direct = LivePairAligner::default();
    direct.observe_at(
        &LivePairEvent::SourceDraft {
            text: "x".repeat(MAX_SUBTITLE_TEXT_BYTES + 1),
            language: None,
        },
        &LivePairIdentity {
            item_id: Some("s1".into()),
            previous_item_id: None,
        },
        1,
    );
    assert_eq!(direct.validate_state(), Err("live_pair_state_invalid"));
}
