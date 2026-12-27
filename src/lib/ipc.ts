/**
 * Thin wrappers over the Tauri handlers in `src-tauri/src/commands.rs`.
 * Keep command names and payload keys aligned with those handlers and the
 * frontend types in `src/lib/types.ts`.
 */

import { invoke } from "@tauri-apps/api/core";
import { effectiveUiLanguage } from "./i18n";
import { observeSessionWireReceived } from "./development/developmentTrace";
import { emit, listen, type UnlistenFn } from "@tauri-apps/api/event";
import type {
  AppleSpeechSupport,
  AppleTranslationSupport,
  AppleTranslationStatus,
  ProfileOptionsDraft,
  AudioInput,
  AudioSource,
  GlossaryCatalog,
  ProviderCredentialsInput,
  SessionStateEvent,
  SessionArchiveState,
  SessionExportKind,
  SessionExportOwner,
  SessionHistoryDeleteResult,
  TranscriptExportOptions,
  TranscriptPage,
  SessionHistoryItem,
  ServiceProvider,
  SettingsDraft,
  SettingsSnapshot,
  SourceLanguage,
  SystemAudioTarget,
  TargetLanguage,
  TextTranslation,
} from "./types";

/**
 * Whether the app is running inside Tauri. In a plain `vite dev` session there
 * are no `__TAURI_INTERNALS__`, so the store falls back to mock behavior.
 */
export const isTauri =
  typeof window !== "undefined" &&
  (window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__ !==
    undefined;

/** Set by native window creation after detecting GDK's actual display backend. */
export const hasEmbeddedOverlayControls = typeof window !== "undefined"
  && (window as unknown as { __MIMI_EMBEDDED_OVERLAY_CONTROL__?: boolean })
    .__MIMI_EMBEDDED_OVERLAY_CONTROL__ === true;

// ---------------------------------------------------------------------------
// Commands (frontend -> Rust)
// ---------------------------------------------------------------------------

export function getAppleSpeechSupport(): Promise<AppleSpeechSupport> {
  return isTauri ? invoke<AppleSpeechSupport>("get_apple_speech_support") : Promise.resolve({ available: false, languages: [] });
}

/** The explicit resource action may download a selected language; querying support never does. */
export function prepareAppleSpeechLanguage(sourceLanguage: Exclude<SourceLanguage, "auto">): Promise<AppleSpeechSupport> {
  return invoke<AppleSpeechSupport>("prepare_apple_speech_language", { sourceLanguage });
}

/** Local model discovery and status checks never request a download. */
export function getAppleTranslationSupport(): Promise<AppleTranslationSupport> {
  return isTauri ? invoke<AppleTranslationSupport>("get_apple_translation_support")
    : Promise.resolve({ available: false, sourceLanguages: [], targetLanguages: [] });
}

export function getAppleTranslationStatus(sourceLanguage: SourceLanguage, targetLanguage: TargetLanguage): Promise<AppleTranslationStatus> {
  return isTauri ? invoke<AppleTranslationStatus>("get_apple_translation_status", { sourceLanguage, targetLanguage })
    : Promise.resolve("unavailable");
}

/** Only this explicit action may present Apple's native model-download UI. */
export function prepareAppleTranslationLanguages(sourceLanguage: Exclude<SourceLanguage, "auto">, targetLanguage: Exclude<TargetLanguage, "original">): Promise<AppleTranslationStatus> {
  return invoke<AppleTranslationStatus>("prepare_apple_translation_languages", { sourceLanguage, targetLanguage, uiLanguage: effectiveUiLanguage() });
}

export function sessionStart(): Promise<void> {
  return invoke("session_start");
}

export type AlibabaSetupPage = "guide" | "apiKey" | "workspace";
export function openAlibabaSetupPage(page: AlibabaSetupPage): Promise<void> {
  return invoke("open_alibaba_setup_page", { page });
}

export type TextTranslationSetupPage = "apiKey" | "guide";
export function openServiceSetupPage(serviceId: string, page: TextTranslationSetupPage): Promise<void> {
  return invoke("open_service_setup_page", { serviceId, page });
}

export function openTextTranslationSetupPage(presetId: string, page: TextTranslationSetupPage): Promise<void> {
  return invoke("open_text_translation_setup_page", { presetId, page });
}

export type TencentSetupPage = "account" | "apiKey" | "asr";
export function openTencentSetupPage(page: TencentSetupPage): Promise<void> {
  return invoke("open_tencent_setup_page", { page });
}

export function sessionStop(): Promise<void> {
  return invoke("session_stop");
}

export function sessionTogglePaused(): Promise<void> {
  return invoke("session_toggle_paused");
}

export function sessionClearSubtitles(): Promise<void> {
  return invoke("session_clear_subtitles");
}

export function sessionSwitchSourceLanguage(
  language: SourceLanguage,
): Promise<void> {
  return invoke("session_switch_source_language", { language });
}

export function sessionSwitchAudioInput(input: AudioInput): Promise<void> {
  return invoke("session_switch_audio_input", { input });
}

export function sessionSwitchSystemAudioTarget(target: SystemAudioTarget): Promise<void> {
  return invoke("session_switch_system_audio_target", { target });
}

export function sessionSwitchTargetLanguage(language: TargetLanguage): Promise<void> {
  return invoke("session_switch_target_language", { language });
}

export function installedFontFamilies(): Promise<string[]> {
  return isTauri ? invoke<string[]>("installed_font_families") : Promise.resolve([]);
}

export function settingsGet(): Promise<SettingsSnapshot> {
  return invoke<SettingsSnapshot>("settings_get");
}

export function appIsUiTest(): Promise<boolean> {
  return invoke<boolean>("app_is_ui_test");
}

export function appUiTestFrontendReady(): Promise<void> {
  return invoke("app_ui_test_frontend_ready");
}

export function appIsPortable(): Promise<boolean> {
  return invoke<boolean>("app_is_portable");
}

export function appIsLinuxPackage(): Promise<boolean> {
  return invoke<boolean>("app_is_linux_package");
}

export function appOpenReleases(): Promise<void> {
  return invoke("app_open_releases");
}

export function settingsSave(draft: SettingsDraft): Promise<SettingsSnapshot> {
  return invoke<SettingsSnapshot>("settings_save", { draft });
}

export function glossaryGet(): Promise<GlossaryCatalog> {
  return isTauri
    ? invoke<GlossaryCatalog>("glossary_get")
    : Promise.resolve({ schemaVersion: 1, enabled: true, includeRecentContext: true, sets: [] });
}

export function glossarySave(catalog: GlossaryCatalog): Promise<GlossaryCatalog> {
  return isTauri
    ? invoke<GlossaryCatalog>("glossary_save", { catalog })
    : Promise.resolve(catalog);
}

export function glossaryExportSet(setId: string): Promise<boolean> {
  return invoke<boolean>("glossary_export_set", { setId });
}

export function listenGlossaryChanged(
  handler: (catalog: GlossaryCatalog) => void,
): Promise<UnlistenFn> {
  return listen<GlossaryCatalog>("glossary-changed", (event) =>
    handler(event.payload),
  );
}

export function profileCreate(
  provider: ServiceProvider,
  name: string,
): Promise<SettingsSnapshot> {
  return invoke<SettingsSnapshot>("profile_create", { provider, name });
}

export function profileDuplicate(profileId: string, name: string): Promise<SettingsSnapshot> {
  return invoke<SettingsSnapshot>("profile_duplicate", { profileId, name });
}

/** Switch one OpenRouter profile between its three service modes in place. */
export function profileSwitchOpenRouterMode(
  profileId: string,
  provider: ServiceProvider,
): Promise<SettingsSnapshot> {
  return invoke<SettingsSnapshot>("profile_switch_openrouter_mode", { profileId, provider });
}

export function profileUpdate(
  profileId: string,
  name: string | undefined,
  options?: ProfileOptionsDraft,
): Promise<SettingsSnapshot> {
  const { customSpeechSourceLanguages, languagePreset, ...otherOptions } = options ?? {};
  return invoke<SettingsSnapshot>("profile_update", {
    profileId, name, ...otherOptions,
    ...(options && Object.hasOwn(options, "languagePreset")
      ? { languagePresetPatch: { preset: languagePreset ?? null } } : {}),
    ...(options && Object.hasOwn(options, "customSpeechSourceLanguages")
      ? { customSpeechLanguagesPatch: { languages: customSpeechSourceLanguages ?? null } } : {}),
  });
}

export function profileSelect(profileId: string, sourceLanguage?: SourceLanguage): Promise<SettingsSnapshot> {
  return invoke<SettingsSnapshot>("profile_select", { profileId, ...(sourceLanguage ? { sourceLanguage } : {}) });
}

export function profileDelete(profileId: string): Promise<SettingsSnapshot> {
  return invoke<SettingsSnapshot>("profile_delete", { profileId });
}

export function profileSaveCredentials(
  profileId: string,
  credentials: ProviderCredentialsInput,
): Promise<SettingsSnapshot> {
  return invoke<SettingsSnapshot>("profile_save_credentials", {
    profileId,
    credentials,
  });
}

export function profileDeleteAPIKey(
  profileId: string,
): Promise<SettingsSnapshot> {
  return invoke<SettingsSnapshot>("profile_delete_api_key", { profileId });
}

export type StoredCredentialField = "apiKey" | "asrApiKey" | "token" | "secretId" | "secretKey" | "appKey";

/** Editor-local configuration; endpoints may contain private path segments. */
export interface CredentialEditorState {
  savedFields: StoredCredentialField[];
  endpoint?: string;
  model?: string;
  deployment?: string;
  transcriptionDeployment?: string;
  appId?: string;
}

/** Never retain this response in the shared settings store or diagnostics. */
export function profileCredentialEditorState(request: {
  profileId: string;
  textTranslation?: Exclude<TextTranslation, "followService">;
}): Promise<CredentialEditorState> {
  return invoke<CredentialEditorState>("profile_credential_editor_state", request);
}

/** Settings-only, explicit user reveal. Never includes secrets in a snapshot. */
export function profileRevealCredential(request: {
  profileId: string;
  field: StoredCredentialField;
  textTranslation?: Exclude<TextTranslation, "followService">;
}): Promise<string | null> {
  return invoke<string | null>("profile_reveal_credential", request);
}

export function overlaySetCollapsed(collapsed: boolean): Promise<void> {
  return invoke("overlay_set_collapsed", { collapsed });
}

export function overlaySetLocked(locked: boolean): Promise<void> {
  return invoke("overlay_set_locked", { locked });
}

export function overlayMoveStart(): Promise<void> {
  return invoke("overlay_move_start");
}

export type OverlayControlMode = "hidden" | "island" | "panel";

/** Toggles the child overlay control between its compact island and panel.
 * The native command keeps its established name for backwards compatibility. */
export function overlayPopoverToggle(): Promise<void> {
  return invoke("overlay_popover_toggle");
}

/** Returns the expanded child control to its compact island. */
export function overlayPopoverHide(): Promise<void> {
  return invoke("overlay_popover_hide");
}

export function overlayControlGetState(): Promise<OverlayControlMode> {
  return invoke<OverlayControlMode>("overlay_control_state");
}

export function overlayControlSetPanelHeight(height: number): Promise<void> {
  return invoke("overlay_control_set_panel_height", { height, pixelRatio: window.devicePixelRatio });
}

export function overlayControlSetIslandWidth(width: number): Promise<void> {
  return invoke("overlay_control_set_island_width", { width, pixelRatio: window.devicePixelRatio });
}

export function overlayControlSetPopupBounds(
  bounds: { x: number; y: number; width: number; height: number } | null,
  notification: { x: number; y: number; width: number; height: number } | null = null,
): Promise<void> {
  return invoke("overlay_control_set_popup_bounds", { bounds, notification });
}

/** Fetches the current session state snapshot (for windows that boot after
 * the last session-state broadcast). */
export function sessionGetState(): Promise<SessionStateEvent> {
  return invoke<SessionStateEvent>("session_get_state").then(state => {
    if (__MIMI_DEVELOPMENT_BUILD__) observeSessionWireReceived(state);
    return state;
  });
}

export function appQuit(): Promise<void> {
  return invoke("app_quit");
}

export type SettingsNavigationTarget = "service" | "voice" | "export" | "appleSpeechResources" | "activeProfile";

export function appShowSettings(
  target?: SettingsNavigationTarget,
): Promise<void> {
  return invoke("app_show_settings", { target: target ?? null });
}

// ---------------------------------------------------------------------------
// Events (Rust -> frontend)
// ---------------------------------------------------------------------------

export function listenSessionState(
  handler: (state: SessionStateEvent) => void,
): Promise<UnlistenFn> {
  return listen<SessionStateEvent>("session-state", (event) => {
    if (__MIMI_DEVELOPMENT_BUILD__) observeSessionWireReceived(event.payload);
    handler(event.payload);
  });
}

export function listenSettingsChanged(
  handler: (settings: SettingsSnapshot) => void,
): Promise<UnlistenFn> {
  return listen<SettingsSnapshot>("settings-changed", (event) =>
    handler(event.payload),
  );
}

export function listenOverlayControlMode(
  handler: (mode: OverlayControlMode) => void,
): Promise<UnlistenFn> {
  return listen<OverlayControlMode>("overlay-control-mode", (event) =>
    handler(event.payload),
  );
}

/** View-local logical coordinates for a nonactivating macOS overlay. */
export type OverlayPointerMotion = { x: number; y: number } | null;

export function setOverlayPointerCursor(point: NonNullable<OverlayPointerMotion>, pointing: boolean): Promise<boolean> {
  return invoke<boolean>("overlay_set_pointer_cursor", { ...point, pointing });
}

export function listenOverlayPointerMotion(
  handler: (point: OverlayPointerMotion) => void,
  label: "overlay" | "overlay-control" = "overlay",
): Promise<UnlistenFn> {
  return listen<OverlayPointerMotion>(
    "overlay-pointer-motion", (event) => handler(event.payload),
    { target: { kind: "WebviewWindow", label } },
  );
}

/** Receives an explicit category intent when another app window opens the
 * settings window for a specific task. */
export function listenSettingsNavigation(
  handler: (target: SettingsNavigationTarget) => void,
): Promise<UnlistenFn> {
  return listen<SettingsNavigationTarget>("settings-navigate", (event) =>
    handler(event.payload),
  );
}

/** Completes the navigation handshake after SettingsView has installed its
 * listener. This matters only when the native window had to be recreated. */
export function announceSettingsNavigationReady(): Promise<void> {
  return emit("settings-navigation-ready");
}

export function sessionArchiveState(): Promise<SessionArchiveState> {
  return invoke("session_archive_state");
}

export function sessionTranscriptPage(query: string, page: number): Promise<TranscriptPage> {
  return invoke("session_transcript_page", { query, page });
}

export function sessionHistoryList(): Promise<SessionHistoryItem[]> {
  return invoke("session_history_list");
}

export function sessionHistoryPage(id: string, query: string, page: number): Promise<TranscriptPage> {
  return invoke("session_history_page", { id, query, page });
}

interface AudioContinuation {
  offset: number;
  revision: number;
}

export function sessionArchiveAudio(audioSource?: AudioSource, continuation?: AudioContinuation): Promise<ArrayBuffer> {
  return invoke<ArrayBuffer>("session_archive_audio", { audioSource: audioSource ?? null, ...continuation });
}

export function sessionHistoryAudio(id: string, audioSource?: AudioSource, continuation?: AudioContinuation): Promise<ArrayBuffer> {
  return invoke("session_history_audio", { id, audioSource: audioSource ?? null, ...continuation });
}

export function sessionHistoryDelete(id: string): Promise<void> {
  return invoke("session_history_delete", { id });
}

export function sessionHistoryDeleteMany(ids: string[]): Promise<SessionHistoryDeleteResult> {
  return invoke("session_history_delete_many", { ids });
}

export function sessionHistoryRename(id: string, title: string): Promise<void> {
  return invoke("session_history_rename", { id, title });
}

export function sessionExport(kind: SessionExportKind, owner: SessionExportOwner, audioSource?: AudioSource, options?: TranscriptExportOptions): Promise<boolean> {
  const target = typeof owner === "string" ? { id: owner } : { id: null, revision: owner.revision };
  return invoke("session_export", { kind, ...target, audioSource: audioSource ?? null, options: options ?? null });
}

export function sessionArchiveClear(): Promise<void> {
  return invoke("session_archive_clear");
}

export interface DesktopShortcutCommands {
  toggleSession: string;
  toggleImmersive: string;
  toggleLock: string;
  cycleSubtitleDisplay: string;
}

export function appDesktopShortcutCommands(): Promise<DesktopShortcutCommands | null> {
  return invoke("app_desktop_shortcut_commands");
}

export interface ConnectionDiagnostic {
  credential: "present" | "missing" | "unavailable" | "serviceUnavailable" | "accessDenied" | "invalid";
  service: "available" | "unavailable" | "notTested";
  reason: null | "credentialsMissing" | "credentialsUnavailable" | "credentialsServiceUnavailable" | "credentialsAccessDenied" | "invalidConfiguration" | "unsupportedLanguage" | "localRecognitionOverloaded" | "localRecognitionTimeout" | "authenticationRejected" | "serviceNotActivated" | "openRouterPermissionDenied" | "permissionDenied" | "regionUnsupported" | "modelUnavailable" | "quotaExhausted" | "concurrencyLimited" | "serviceRejected" | "protocolInvalid" | "timeout" | "unreachable" | "textTranslationNotConfigured" | "appleSpeechAssetsMissing" | "appleSpeechPreparing" | "appleSpeechStatusFailed" | "appleSpeechLanguageUnsupported" | "appleSpeechUnavailable" | "appleSpeechRecognitionFailed";
  elapsedMs?: number | null;
}
export type ConnectionCheckStage = "speech" | "text";
export function testProfileConnection(profileId: string, stage?: ConnectionCheckStage, credentials?: ProviderCredentialsInput, sourceLanguage?: SourceLanguage): Promise<ConnectionDiagnostic> {
  return invoke("profile_test_connection", { profileId, ...(stage ? { stage } : {}), ...(credentials ? { credentials } : {}), ...(sourceLanguage ? { sourceLanguage } : {}) });
}

/** Lists transcription models available at an HTTP ASR profile's endpoint. */
export function listSpeechModels(profileId: string, endpoint: string, apiKey: string): Promise<string[]> {
  return invoke("profile_list_speech_models", { profileId, endpoint, apiKey });
}

export type SpeechModelSlot = "translation" | "recognition" | "sourceTranscription" | "qwenMt";

/** Lists a built-in speech provider's models for the given model override slot. */
export function listProviderModels(profileId: string, slot: SpeechModelSlot): Promise<string[]> {
  return invoke("profile_list_provider_models", { profileId, slot });
}

/** Opens one fixed macOS privacy page; never changes a grant. */
export function appOpenAudioPrivacySettings(): Promise<void> {
  return invoke("app_open_audio_privacy_settings");
}
