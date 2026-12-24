//! Property-based invariant tests and counterexample probes for `mimi-runtime`
//! core state machines:
//!
//! 1. `core::lifecycle::recovery` — error normalization idempotence, mutual
//!    exclusion between retryable and user-action errors, bounded recovery
//!    termination, and wrap-around safety on lifecycle generation sequences.
//! 2. `core::lifecycle::mt_budget` — lease linearity, stale-token rejection,
//!    and route-scope isolation.
//! 3. `core::audio::pending_pcm` & `audio::send_pipeline` — exact guard
//!    conservation and single-report backpressure.
//! 4. `core::lifecycle::session` — dual-source (`System`/`Microphone`)
//!    isolation and bounded track invariants across arbitrary event streams.

use mimi_runtime::audio::send_pipeline::{AudioIngressError, AudioSendPipeline};
use mimi_runtime::core::audio::audio_input::{AudioInput, AudioSource};
use mimi_runtime::core::audio::pending_pcm::{PendingPcmGate, PendingPcmGuard};
use mimi_runtime::core::lifecycle::health::HEALTH_CHECK_INTERVAL;
use mimi_runtime::core::lifecycle::mt_budget::{MTBudgetContinuity, MTBudgetRoute, MTBudgetScope};
use mimi_runtime::core::lifecycle::recovery::{
    advance_lifecycle_sequence_if_current, normalize_provider_error_code,
    provider_error_is_retryable, provider_error_requires_user_action,
    provider_recovery_minimum_delay, recovery_delay, RecoveryContinuity, RecoverySchedule,
    NO_GENERATION, RECOVERY_ATTEMPTS,
};
use mimi_runtime::core::lifecycle::session::TranslationSessionController;
use mimi_runtime::core::protocols::realtime::live_translate::LiveTranslateServerEvent;
use mimi_runtime::core::services::provider::ProviderKind;
use mimi_runtime::core::subtitles::preview_pacing::MTRequestBudget;
use proptest::prelude::*;
use std::sync::atomic::{AtomicU64, AtomicUsize, Ordering};
use std::sync::Arc;
use std::time::{Duration, Instant};

const KNOWN_ERROR_CODES: &[&str] = &[
    "transport_error",
    "provider_permission_denied",
    "provider_region_unsupported",
    "provider_model_unavailable",
    "provider_timeout",
    "provider_unreachable",
    "translation_quota_exhausted",
    "custom_speech_unreachable",
    "custom_speech_not_connected",
    "custom_speech_health_timeout",
    "xai_stt_unreachable",
    "xai_stt_not_connected",
    "xai_stt_health_timeout",
    "gemini_transcribe_unreachable",
    "gemini_transcribe_not_connected",
    "gemini_transcribe_health_timeout",
    "provider_event_backlog_overflow",
    "live_translate_unexpected_session_end",
    "alibaba_realtime_service_unavailable",
    "alibaba_realtime_idle_timeout",
    "gemini_live_service_unavailable",
    "openai_realtime_session_expired",
    "openai_realtime_setup_expired",
    "openai_realtime_permission_denied",
    "openai_realtime_quota_exhausted",
    "openai_realtime_rate_limited",
    "openai_realtime_model_unavailable",
    "openai_realtime_invalid_request",
    "openai_realtime_service_error",
    "openai_realtime_service_unavailable",
    "tencent_configuration_rejected",
    "tencent_service_activation_required",
    "tencent_quota_exhausted",
    "tencent_capacity_exceeded",
    "tencent_provider_rejected",
    "translation_backlog_overflow",
    "translation_rate_limited",
    "translation_temporarily_unavailable",
    "apple_speech_runtime_service_unavailable",
    "apple_speech_runtime_timeout",
    "apple_speech_stream_closed",
    "apple_speech_result_backlog",
    "invalid_api_key",
    "authentication_error",
    "unauthorized",
    "translation_authentication_failed",
    "credential_authentication_failed",
    "custom_speech_authentication_failed",
    "xai_stt_authentication_failed",
    "gemini_transcribe_authentication_failed",
    "invalid_configuration",
    "apple_translation_unavailable",
    "apple_translation_assets_missing",
    "apple_translation_language_unsupported",
    "apple_translation_invalid_input",
    "custom_speech_credentials_missing",
    "custom_speech_endpoint_invalid",
    "custom_speech_model_invalid",
    "gemini_transcribe_credentials_missing",
    "gemini_transcribe_language_unsupported",
    "xai_stt_credentials_missing",
    "xai_stt_language_unsupported",
    "text_translation_credentials_missing",
    "provider_error",
];

#[derive(Debug, Clone)]
enum BudgetAction {
    Prepare {
        generation: u64,
        scope_id: Option<u8>,
    },
    TakeLease {
        generation: u64,
    },
    RememberFromLease {
        lease_index: usize,
        cooldown_ms: u64,
    },
    Reset,
}

fn scope_for(id: u8) -> MTBudgetScope {
    let route = match id % 3 {
        0 => MTBudgetRoute::DeepL,
        1 => MTBudgetRoute::XAI,
        _ => MTBudgetRoute::OpenAICompatible,
    };
    MTBudgetScope {
        profile_id: format!("profile-{}", id / 3),
        provider: ProviderKind::OpenAIRealtime,
        route,
    }
}

fn budget_action() -> impl Strategy<Value = BudgetAction> {
    prop_oneof![
        4 => (1u64..6, proptest::option::of(0u8..6)).prop_map(|(generation, scope_id)| {
            BudgetAction::Prepare { generation, scope_id }
        }),
        3 => (1u64..6).prop_map(|generation| BudgetAction::TakeLease { generation }),
        3 => (0usize..8, 1u64..5_000).prop_map(|(lease_index, cooldown_ms)| {
            BudgetAction::RememberFromLease { lease_index, cooldown_ms }
        }),
        1 => Just(BudgetAction::Reset),
    ]
}

#[derive(Debug, Clone)]
enum SessionOp {
    BeginSession,
    DidConnect,
    DidPause,
    BeginStopping,
    DidStop,
    ClearSubtitles,
    Event {
        source: AudioSource,
        kind: u8,
        text: String,
    },
    TickMs(u64),
}

fn session_op() -> impl Strategy<Value = SessionOp> {
    prop_oneof![
        1 => Just(SessionOp::BeginSession),
        1 => Just(SessionOp::DidConnect),
        1 => Just(SessionOp::DidPause),
        1 => Just(SessionOp::BeginStopping),
        1 => Just(SessionOp::DidStop),
        1 => Just(SessionOp::ClearSubtitles),
        6 => (
            prop_oneof![Just(AudioSource::System), Just(AudioSource::Microphone)],
            0u8..7,
            "[a-z]{0,8}",
        ).prop_map(|(source, kind, text)| SessionOp::Event { source, kind, text }),
        2 => (0u64..10_000).prop_map(SessionOp::TickMs),
    ]
}

proptest! {
    // Default 256 cases keeps routine local/CI checks fast while still
    // respecting PROPTEST_CASES for deeper fuzzing runs.

    /// Fix 82cb5e7ef & content-free diagnostics: normalizing any arbitrary or
    /// vendor-injected error code must be idempotent, return a bounded static
    /// ASCII identifier, and never contradict retryable vs user-action policy.
    #[test]
    fn error_normalization_is_idempotent_sanitized_and_policy_consistent(
        raw in prop_oneof![
            ".*",
            "tencent_provider_-?[0-9]{0,25}.*",
            prop::sample::select(KNOWN_ERROR_CODES).prop_map(str::to_string),
        ]
    ) {
        let norm = normalize_provider_error_code(&raw);
        let norm2 = normalize_provider_error_code(norm);
        prop_assert_eq!(norm, norm2, "normalization must be idempotent for {:?}", raw);
        prop_assert!(
            !norm.is_empty() && norm.bytes().all(|b| b.is_ascii_lowercase() || b == b'_'),
            "normalized label must be a sanitized static identifier, got {:?}",
            norm
        );
        // Retryable errors must never simultaneously demand user configuration action.
        prop_assert!(
            !(provider_error_is_retryable(&raw) && provider_error_requires_user_action(&raw)),
            "code {:?} is both retryable and requires user action",
            raw
        );
        // Normalization must preserve retryability identically.
        prop_assert_eq!(
            provider_error_is_retryable(&raw),
            provider_error_is_retryable(norm),
            "retryability diverged after normalization for {:?}",
            raw
        );
    }

    /// Recovery backoff delay is deterministic, overflow-free, and strictly
    /// bounded in [0, 5000ms] for every attempt and generation.
    #[test]
    fn recovery_delay_is_deterministic_and_bounded(
        attempt in prop_oneof![0usize..16, Just(usize::MAX)],
        generation in any::<u64>(),
    ) {
        let d1 = recovery_delay(attempt, generation);
        let d2 = recovery_delay(attempt, generation);
        prop_assert_eq!(d1, d2);
        if attempt == 0 {
            prop_assert_eq!(d1, Duration::ZERO);
        } else {
            // base_ms <= 4000, jitter_ms <= base_ms / 4 <= 1000 => max 5000ms
            prop_assert!(d1 >= Duration::from_millis(500));
            prop_assert!(d1 <= Duration::from_millis(5_000));
        }
    }

    /// Fix b66276428 & 1f6f26d59: RecoveryContinuity strictly bounds total
    /// consecutive unstable reconnects to RECOVERY_ATTEMPTS; only a matching
    /// generation surviving HEALTH_CHECK_INTERVAL resets the budget.
    #[test]
    fn recovery_continuity_strictly_bounds_unstable_reconnects(
        probe_deltas_ms in proptest::collection::vec(0u64..15_000, 1..20),
        min_delay_ms in 0u64..2_000,
    ) {
        let mut continuity = RecoveryContinuity::default();
        let mut now = Instant::now();
        let mut generation = 1u64;
        let mut unstable_streak = 0usize;
        for delta_ms in probe_deltas_ms {
            let mut schedule = continuity.take_for_failure(
                generation,
                generation + 1,
                Duration::from_millis(min_delay_ms),
            );
            match schedule.next_attempt() {
                Some(attempt) => {
                    prop_assert!(attempt.budget_index < RECOVERY_ATTEMPTS);
                    prop_assert!(attempt.delay >= Duration::from_millis(min_delay_ms));
                    unstable_streak += 1;
                    prop_assert!(
                        unstable_streak <= RECOVERY_ATTEMPTS,
                        "exceeded RECOVERY_ATTEMPTS without a stable health check"
                    );
                    generation += 1;
                    continuity.record_connected(schedule, now);
                    now += Duration::from_millis(delta_ms);
                    // Probe for a wrong generation must never reset continuity.
                    prop_assert!(!continuity.health_succeeded(generation.wrapping_add(1), now));
                    if continuity.health_succeeded(generation, now) {
                        prop_assert!(Duration::from_millis(delta_ms) >= HEALTH_CHECK_INTERVAL);
                        unstable_streak = 0;
                    }
                }
                None => {
                    prop_assert_eq!(unstable_streak, RECOVERY_ATTEMPTS);
                    break;
                }
            }
        }
    }

    /// MTBudgetContinuity: stale leases can never overwrite a newer owner's
    /// retained budget, different scopes never inherit each other's budget,
    /// and a generation can claim at most one lease per prepare.
    #[test]
    fn mt_budget_continuity_enforces_token_and_scope_isolation(
        actions in proptest::collection::vec(budget_action(), 1..60)
    ) {
        let base = Instant::now();
        let mut continuity = MTBudgetContinuity::default();
        let mut leases: Vec<(u64, MTBudgetScope)> = Vec::new();
        // Shadow model of the exact latest token + retained scope/cooldown.
        let mut expected_token = 0u64;
        let mut active_client: Option<(u64, u64, MTBudgetScope)> = None;
        let mut expected_retained: Option<(MTBudgetScope, Instant)> = None;

        for action in actions {
            match action {
                BudgetAction::Prepare { generation, scope_id } => {
                    let scope = scope_id.map(scope_for);
                    let got = continuity.prepare(generation, scope.clone());
                    match scope {
                        None => {
                            prop_assert!(got.is_none());
                            expected_token = expected_token.wrapping_add(1).max(1);
                            active_client = None;
                            expected_retained = None;
                        }
                        Some(scope) => {
                            if expected_retained.as_ref().is_some_and(|(prev, _)| prev != &scope) {
                                expected_retained = None;
                            }
                            expected_token = expected_token.wrapping_add(1).max(1);
                            active_client = Some((generation, expected_token, scope));
                            let got_until = got.and_then(|b| b.shared_cooldown_until());
                            let exp_until = expected_retained.as_ref().map(|(_, u)| *u);
                            prop_assert_eq!(got_until, exp_until);
                        }
                    }
                }
                BudgetAction::TakeLease { generation } => {
                    let lease = continuity.take_lease(generation);
                    if active_client.as_ref().is_some_and(|(g, _, _)| *g == generation) {
                        let (_, tok, sc) = active_client.take().unwrap();
                        let (got_tok, got_sc) = lease.expect("owner must receive lease once");
                        prop_assert_eq!(got_tok, tok);
                        prop_assert!(got_sc == sc);
                        leases.push((got_tok, got_sc));
                        // A second take_lease for the same generation must fail.
                        prop_assert!(continuity.take_lease(generation).is_none());
                    } else {
                        prop_assert!(lease.is_none());
                    }
                }
                BudgetAction::RememberFromLease { lease_index, cooldown_ms } => {
                    if let Some((tok, scope)) = leases.get(lease_index % leases.len().max(1)).cloned() {
                        let until = base + Duration::from_millis(cooldown_ms);
                        let mut pacing = mimi_runtime::core::subtitles::preview_pacing::PreviewRequestPacer::default();
                        pacing.set_shared_cooldown(Some(until));
                        let budget: MTRequestBudget = pacing.export_budget();
                        continuity.remember(tok, scope.clone(), budget);
                        if tok == expected_token {
                            expected_retained = Some((scope, until));
                        }
                    }
                }
                BudgetAction::Reset => {
                    continuity.reset();
                    expected_token = expected_token.wrapping_add(1).max(1);
                    active_client = None;
                    expected_retained = None;
                }
            }
        }
    }

    /// PendingPcmGate: exact conservation under arbitrary interleaved acquires,
    /// drops, clones, and independent generations.
    #[test]
    fn pending_pcm_gate_conserves_exact_guard_count(
        ops in proptest::collection::vec(prop_oneof![Just(true), Just(false)], 1..120)
    ) {
        let gate = PendingPcmGate::default();
        let observer = gate.clone();
        let other_gen = PendingPcmGate::default();
        let mut held: Vec<PendingPcmGuard> = Vec::new();
        let other_guard = other_gen.acquire();

        for acquire in ops {
            if acquire {
                held.push(gate.acquire());
            } else if !held.is_empty() {
                held.pop();
            }
            prop_assert_eq!(gate.has_pending(), !held.is_empty());
            prop_assert_eq!(observer.has_pending(), !held.is_empty());
            prop_assert!(other_gen.has_pending());
        }
        held.clear();
        prop_assert!(!gate.has_pending());
        prop_assert!(!observer.has_pending());
        prop_assert!(other_gen.has_pending());
        drop(other_guard);
        prop_assert!(!other_gen.has_pending());
    }

    /// TranslationSessionController: dual-source (System + Microphone) streams
    /// maintain bounded track counts, never cross-contaminate tracks, and clear
    /// cleanly across arbitrary lifecycle/event interleavings.
    #[test]
    fn session_controller_dual_source_invariants(
        ops in proptest::collection::vec(session_op(), 1..60)
    ) {
        let mut controller = TranslationSessionController::default();
        controller.set_audio_input(AudioInput::Both);
        let mut now = Instant::now();

        for op in ops {
            match op {
                SessionOp::BeginSession => controller.begin_session(),
                SessionOp::DidConnect => controller.did_connect(),
                SessionOp::DidPause => controller.did_pause(),
                SessionOp::BeginStopping => controller.begin_stopping(),
                SessionOp::DidStop => controller.did_stop(),
                SessionOp::ClearSubtitles => {
                    controller.clear_subtitles();
                    prop_assert!(controller.state.subtitles.source.text.is_empty());
                    prop_assert!(controller.state.subtitles.translation.text.is_empty());
                    prop_assert!(controller.state.subtitles.history.is_empty());
                }
                SessionOp::Event { source, kind, text } => {
                    let event = match kind {
                        0 => LiveTranslateServerEvent::SourceDraft { text, language: Some("en".into()) },
                        1 => LiveTranslateServerEvent::SourceFinal { text, language: Some("en".into()) },
                        2 => LiveTranslateServerEvent::TranslationDraft(text),
                        3 => LiveTranslateServerEvent::TranslationFinal(text),
                        4 => LiveTranslateServerEvent::SubtitleFinalPair {
                            source: text.clone(),
                            language: Some("en".into()),
                            translation: format!("tr-{text}"),
                        },
                        5 => LiveTranslateServerEvent::SessionFinished,
                        _ => LiveTranslateServerEvent::SessionUpdated,
                    };
                    controller.handle_from_at(source, event, now);
                }
                SessionOp::TickMs(ms) => {
                    now += Duration::from_millis(ms);
                    let _ = controller.tick(now);
                }
            }
            prop_assert!(controller.state.subtitles.tracks.len() <= 2);
            // System track and Microphone track must keep their own AudioSource identity.
            for track in &controller.state.subtitles.tracks {
                for pair in &track.history {
                    prop_assert_eq!(pair.audio_source, track.audio_source);
                }
            }
        }
    }
}

/// Exhaustive wrap-around and boundary proofs for lifecycle generation sequences
/// and error-recovery minimum delays.
#[test]
fn lifecycle_sequence_wraparound_never_produces_zero_generation() {
    let seq = AtomicU64::new(u64::MAX);
    let next = advance_lifecycle_sequence_if_current(&seq, u64::MAX).expect("CAS must succeed");
    assert_ne!(next, NO_GENERATION);
    assert_eq!(next, 1);
    assert_eq!(seq.load(Ordering::SeqCst), 1);

    // Mismatched expected sequence fails closed without mutating the atomic.
    assert_eq!(advance_lifecycle_sequence_if_current(&seq, 2), None);
    assert_eq!(seq.load(Ordering::SeqCst), 1);

    // Check RecoverySchedule terminates after exact RECOVERY_ATTEMPTS calls.
    let mut schedule = RecoverySchedule::new(1, 2, Duration::from_millis(100));
    for expected in 0..RECOVERY_ATTEMPTS {
        let attempt = schedule.next_attempt().expect("must yield attempt");
        assert_eq!(attempt.index, expected);
        assert_eq!(attempt.budget_index, expected);
        assert!(attempt.delay >= Duration::from_millis(100));
    }
    assert!(schedule.next_attempt().is_none());

    // Minimum delay policy consistency for normalized retryable codes.
    for &code in KNOWN_ERROR_CODES {
        let norm = normalize_provider_error_code(code);
        let d_raw = provider_recovery_minimum_delay(code);
        let d_norm = provider_recovery_minimum_delay(norm);
        assert_eq!(
            d_raw, d_norm,
            "minimum delay mismatch between raw {code:?} and normalized {norm:?}"
        );
    }
}

/// Async property-style stress test: AudioSendPipeline reports backpressure at
/// most once and releases every PendingPcmGuard on stop/backpressure.
#[tokio::test]
async fn send_pipeline_backpressure_reports_once_and_never_leaks_pending_guards() {
    let (block_tx, block_rx) = tokio::sync::oneshot::channel::<()>();
    let block_rx = Arc::new(tokio::sync::Mutex::new(Some(block_rx)));
    let errors = Arc::new(AtomicUsize::new(0));
    let errors_clone = Arc::clone(&errors);

    let pipeline = AudioSendPipeline::spawn(
        move |_pcm| {
            let block_rx = Arc::clone(&block_rx);
            async move {
                if let Some(rx) = block_rx.lock().await.take() {
                    let _ = rx.await;
                }
                Ok::<(), ()>(())
            }
        },
        move |_| {
            errors_clone.fetch_add(1, Ordering::SeqCst);
        },
    );
    let gate = pipeline.pending_pcm_gate();
    let ingress = pipeline.ingress().unwrap();

    let mut backpressure_count = 0usize;
    let mut closed_count = 0usize;
    for i in 0..40u8 {
        match ingress.try_send(vec![i, 128, 0, 128]) {
            Ok(()) => {}
            Err(AudioIngressError::Backpressure) => backpressure_count += 1,
            Err(AudioIngressError::Closed) => closed_count += 1,
        }
    }
    assert_eq!(
        backpressure_count, 1,
        "backpressure must be reported exactly once"
    );
    assert!(
        closed_count > 0,
        "subsequent sends after backpressure must return Closed"
    );
    assert!(gate.has_pending());

    drop(block_tx);
    pipeline.stop();
    // Allow aborted worker drop to release the in-flight guard.
    tokio::task::yield_now().await;
    tokio::time::sleep(Duration::from_millis(20)).await;
    assert!(
        !gate.has_pending(),
        "stop must release all pending PCM guards"
    );
}
