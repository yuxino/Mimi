// Browser geometry regression. Serve the repository with npm run dev, then
// import this function from an ego-browser nodejs round with its managed Page.
// Platform bridges and device state are fixtures, not native-device evidence.
export async function verifyXaiSettingsLayout(page, baseUrl = "http://127.0.0.1:1420") {
  await page.goto(new URL("/scripts/frontend/fixtures/settings-layout.html", baseUrl).href);
  await page.waitForFunction(() => window.layoutReady === true);
  await page.cdp("Page.bringToFront", {});
  await page.cdp("Emulation.setFocusEmulationEnabled", { enabled: true });
  const failures = [];
  let checked = 0;
  for (const width of [520, 952]) for (const language of ["en", "zh", "zh-TW", "ja", "de", "fr", "ko", "th", "ru", "es", "pt-BR", "it", "vi", "id", "tr", "pl", "nl", "uk", "ar", "ms"]) for (const theme of ["light", "dark"]) for (const mode of ["voice", "asrMt"]) {
    await page.cdp("Emulation.setDeviceMetricsOverride", { width, height: 1000, deviceScaleFactor: 1, mobile: false });
    await page.cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
    const issues = await page.evaluate(async next => {
      await window.applyLayoutCase({ ...next, platform: "macos", state: "idle", editor: true, provider: "xAIRealtime", profileName: "xAI", textTranslation: "xAI", profileOverrides: { xaiSpeechMode: next.mode } });
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const issues = [];
      if (document.documentElement.scrollWidth > innerWidth + 1) issues.push("page overflow");
      const section = document.querySelector(".xai-speech-settings");
      if (!section) return ["missing xAI speech mode"];
      const model = document.querySelector('.service-stage--translation input[id$="-model"], .service-stage--translation textarea[id$="-model"]');
      if (Boolean(model) !== (next.mode === "asrMt")) issues.push("wrong model visibility");
      for (const control of document.querySelectorAll(".xai-speech-settings button, .service-stage--translation button, .service-stage--translation input, .service-stage--translation textarea")) {
        const bounds = control.getBoundingClientRect();
        if (bounds.width && (bounds.left < 0 || bounds.right > innerWidth + 1)) issues.push("control outside viewport");
        if (control.tagName === "BUTTON" && !control.disabled && getComputedStyle(control).cursor !== "pointer") issues.push("button cursor");
      }
      return issues;
    }, { width, language, theme, mode });
    checked += 1;
    if (issues.length) failures.push({ width, language, theme, mode, issues });
  }
  return { checked, failures };
}

export async function verifyProfileActionsLayout(page, baseUrl = "http://127.0.0.1:1420", { platforms = ["macos", "windows", "linux"], states = ["idle", "paused", "confirmation"], widths = [520, 828, 952, 1600], languages = ["en", "zh", "zh-TW", "ja", "de", "fr", "ko", "th", "ru", "es", "pt-BR", "it", "vi", "id", "tr", "pl", "nl", "uk", "ar", "ms"], themes = ["light", "dark"] } = {}) {
  await page.goto(new URL("/scripts/frontend/fixtures/settings-layout.html", baseUrl).href);
  await page.waitForFunction(() => window.layoutReady === true);
  await page.cdp("Page.bringToFront", {});
  await page.cdp("Emulation.setFocusEmulationEnabled", { enabled: true });
  const failures = [];
  let checked = 0;
  for (const width of widths) for (const language of languages) for (const theme of themes) {
    await page.cdp("Emulation.setDeviceMetricsOverride", { width, height: 1000, deviceScaleFactor: 1, mobile: false });
    await page.cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
    for (const platform of platforms) for (const state of states) {
      const next = { width, language, theme, platform, state: state === "paused" ? "paused" : "idle", listProfiles: true,
        profileName: "Long configuration 名称 音声設定 ".repeat(6), deviceName: "Fixture headphones", profileDeleteConfirmation: state === "confirmation" };
      const issues = await page.evaluate(async next => {
        await window.applyLayoutCase(next);
        // A viewport change intentionally dismisses menus. Let its resize/scroll
        // events finish before testing a subsequently opened menu.
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const issues = [];
        const rect = node => node.getBoundingClientRect();
        const overlaps = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        for (const row of document.querySelectorAll(".service-row")) {
          const identity = row.querySelector(".service-row__main"), actions = row.querySelector(".service-row__actions");
          if (row.scrollWidth > row.clientWidth + 1 || overlaps(rect(identity), rect(actions))) issues.push("row identity/actions overflow or overlap");
          const buttons = [...actions.querySelectorAll("button")];
          if (buttons.length !== 3 || identity.tagName !== "DIV") issues.push("common actions or More missing");
          if (buttons.some(button => Math.abs(rect(button).top - rect(buttons[0]).top) > 1)) issues.push("row actions split into multiple lines");
          const icon = identity.querySelector(":scope > .provider-icon");
          const copy = identity.querySelector(".service-row__copy");
          for (const artwork of icon.querySelectorAll("img, svg")) {
            const gap = document.dir === "rtl" ? rect(artwork).left - rect(copy).right : rect(copy).left - rect(artwork).right;
            if (rect(artwork).width > 0 && (gap < 4 || rect(artwork).width > rect(icon).width + 1)) issues.push("provider artwork crowds the profile name");
          }
          if (Boolean(row.querySelector(".profile-active-badge")) !== (row.dataset.active === "true")) issues.push("current configuration marker missing");
          for (let index = 0; index < buttons.length; index++) {
            const button = buttons[index], bounds = rect(button);
            if (!button.getAttribute("aria-label")?.includes(next.profileName) || !button.textContent.trim()) issues.push("unlabeled row action");
            if (button.scrollWidth > button.clientWidth + 1 || bounds.left < rect(row).left - 1 || bounds.right > rect(row).right + 1) issues.push("row action clipped");
            if (bounds.height < 32) issues.push("row action too small");
            for (const other of buttons.slice(index + 1)) if (overlaps(bounds, rect(other))) issues.push("row actions overlap");
            if (!button.disabled && getComputedStyle(button).cursor !== "pointer") issues.push("row action cursor");
          }
          if (!next.profileDeleteConfirmation) {
            row.querySelector(".service-row__more").click();
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            const menu = document.querySelector('[role="menu"]');
            if (!menu || rect(menu).left < 0 || rect(menu).right > innerWidth + 1 || rect(menu).bottom > innerHeight + 1) issues.push("action menu clipped or missing");
            if (menu) {
              const items = [...menu.querySelectorAll('[role="menuitem"]')];
              if (items.length !== 2 || items.some(item => item.disabled !== (next.state === "paused"))) issues.push("row mutation stop guard");
              menu.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
              await new Promise(resolve => requestAnimationFrame(resolve));
            }
          }
          const name = row.querySelector("strong");
          if (!name.title || rect(name).width < 100) issues.push("long profile name squeezed");
        }
        const dialog = document.querySelector('[role="alertdialog"]');
        if (Boolean(dialog) !== next.profileDeleteConfirmation) issues.push("row deletion dialog missing");
        if (dialog && (dialog.scrollWidth > dialog.clientWidth + 1 || rect(dialog).left < 0 || rect(dialog).right > innerWidth + 1)) issues.push("row deletion dialog clipped");
        return issues;
      }, next);
      checked++;
      if (issues.length) failures.push({ width, language, theme, platform, state, issues });
    }
  }
  return { checked, failures };
}

export async function verifyQwenMTModelLayout(page, baseUrl = "http://127.0.0.1:1420", { storageModes = ["localFile"] } = {}) {
  await page.goto(new URL("/scripts/frontend/fixtures/settings-layout.html", baseUrl).href);
  await page.waitForFunction(() => window.layoutReady === true);
  await page.cdp("Page.bringToFront", {});
  await page.cdp("Emulation.setFocusEmulationEnabled", { enabled: true });
  const failures = [];
  let checked = 0;
  for (const width of [520, 952]) for (const language of ["en", "zh", "zh-TW", "ja", "de", "fr", "ko", "th", "ru", "es", "pt-BR", "it", "vi", "id", "tr", "pl", "nl", "uk", "ar", "ms"]) for (const theme of ["light", "dark"]) {
    await page.cdp("Emulation.setDeviceMetricsOverride", { width, height: 1000, deviceScaleFactor: 1, mobile: false });
    await page.cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
    for (const credentialStorage of storageModes) for (const model of ["lite", "flash", "plus"]) {
      const issues = await page.evaluate(async next => {
        await window.applyLayoutCase({ ...next, editor: true, platform: "macos", state: "idle", provider: "alibabaCloud", textTranslation: "followService",
          profileOverrides: { qwenMtModel: next.model, credentialStorage: next.credentialStorage } });
        // Let pending viewport-resize handlers settle before opening the popup.
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const issues = [];
        const picker = [...document.querySelectorAll('.service-editor-module--models [role="combobox"]')].find(node => node.textContent.startsWith("Qwen-MT"));
        if (!picker) return ["model picker missing"];
        const row = picker.closest(".settings-field");
        const rect = node => node.getBoundingClientRect();
        if (row.scrollWidth > row.clientWidth + 1 || rect(picker).left < rect(row).left - 1 || rect(picker).right > rect(row).right + 1) issues.push("model row overflow");
        const labelBounds = rect(row.firstElementChild), pickerBounds = rect(picker);
        const labelEnd = document.dir === "rtl" ? -labelBounds.left : labelBounds.right;
        const pickerStart = document.dir === "rtl" ? -pickerBounds.right : pickerBounds.left;
        if (labelBounds.bottom > pickerBounds.top + 1 && labelEnd > pickerStart + 1) issues.push("model label overlaps picker");
        const help = row.querySelector(".settings-help-control__button");
        if (!help || getComputedStyle(help).cursor !== "pointer") issues.push("model help missing or wrong cursor");
        if (getComputedStyle(picker).cursor !== "pointer") issues.push("model picker cursor");
        picker.click();
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const options = [...document.querySelectorAll('[role="option"]')];
        if (options.map(node => node.textContent.split("（")[0]).join("|") !== "Qwen-MT Lite|Qwen-MT Flash|Qwen-MT Plus") issues.push("model choices missing");
        for (const option of options) if (option.scrollWidth > option.clientWidth + 1 || rect(option).left < 0 || rect(option).right > innerWidth + 1) issues.push("model option clipped");
        return issues;
      }, { width, language, theme, credentialStorage, model });
      checked += 1;
      if (issues.length) failures.push({ width, language, theme, credentialStorage, model, issues });
    }
  }
  return { checked, failures };
}

export default async function verifySettingsLayout(page, baseUrl = "http://127.0.0.1:1420", { widths = [520, 680, 760, 952, 1920], appleOnly = false, appleTranslationOnly = false } = {}) {
  await page.goto(new URL("/scripts/frontend/fixtures/settings-layout.html", baseUrl).href);
  await page.waitForFunction(() => window.layoutReady === true);
  await page.waitForFunction(() => getComputedStyle(document.querySelector("#audio-input .settings-row + .settings-row")).marginTop === "16px");
  await page.cdp("Emulation.setFocusEmulationEnabled", { enabled: true });
  const failures = [];
  let checked = 0;
  for (const width of widths) {
    await page.cdp("Emulation.setDeviceMetricsOverride", { width, height: 1000, deviceScaleFactor: 1, mobile: false });
    for (const language of ["en", "zh", "zh-TW", "ja", "de", "fr", "ko", "th", "ru", "es", "pt-BR", "it", "vi", "id", "tr", "pl", "nl", "uk", "ar", "ms"]) for (const theme of ["light", "dark"]) {
      await page.cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
      for (const platform of (appleOnly || appleTranslationOnly ? ["macos"] : ["windows", "macos", "linux"])) {
        const cases = (appleOnly || appleTranslationOnly ? [] : platform === "windows" ? ["idle", "receiving", "silent", "noData", "paused", "missing", "empty", "failed"] : ["idle"])
          .map(state => ({ width, language, theme, platform, state, deviceName: "FixtureHeadphones音声出力 / ".repeat(24) }));
        if (platform === "macos" && !appleTranslationOnly) {
          for (const variant of ["ready", "missing", "prepared", "failed", "installed", "paused"]) cases.push({ width, language, theme, platform, state: variant === "paused" ? "paused" : "idle", editor: true, provider: "appleSpeech", appleExpanded: true,
            appleSpeechVariant: variant, appleSpeechSelection: ["missing", "prepared", "failed"].includes(variant) ? "ja" : variant === "installed" ? "fr" : undefined,
            appleSpeechApply: ["prepared", "failed", "installed"].includes(variant), appleSpeechPrepareError: variant === "failed" ? "fixture_prepare_failed" : undefined,
            profileName: "Apple Speech", sourceLanguage: "en", targetLanguage: "original", appleSupport: { available: true, languages: [
              { sourceLanguage: "en", locale: "en-US", installed: true },
              { sourceLanguage: "ja", locale: "ja-JP", installed: false, status: "supported" },
              { sourceLanguage: "fr", locale: "fr-FR", installed: true },
            ] } });
        }
        if (platform === "macos" && !appleOnly) {
          for (const variant of ["missing", "ready", "prepared", "cancelled", "failed", "paused", "sameLanguage"]) {
            cases.push({ width, language, theme, platform, state: variant === "paused" ? "paused" : "idle", editor: true,
              provider: "appleSpeech", profileName: "Apple Speech", textTranslation: "apple", sourceLanguage: "en", targetLanguage: variant === "sameLanguage" ? "en" : "zh",
              appleTranslationExpanded: true, appleTranslationVariant: variant,
              appleTranslationStatus: variant === "ready" ? "installed" : "supported",
              appleTranslationPrepare: ["prepared", "cancelled", "failed"].includes(variant),
              appleTranslationPrepareError: variant === "cancelled" ? "apple_translation_cancelled" : variant === "failed" ? "apple_translation_failed" : undefined,
              appleTranslationSupport: { available: true, sourceLanguages: ["en", "zh", "ja"], targetLanguages: ["en", "zh", "ja"] },
              appleSupport: { available: true, languages: [{ sourceLanguage: "en", locale: "en-US", installed: true }, { sourceLanguage: "zh", locale: "zh-CN", installed: false, status: "supported" }] } });
          }
        }
        if (platform === "windows") {
          cases.push({ width, language, theme, platform, state: "idle", listProfiles: true,
            profileName: "Long configuration 名称 音声設定 ".repeat(6), deviceName: "Fixture headphones" });
          for (const provider of ["alibabaCloud", "customDashScopeASR", "openAIRealtime"]) {
            cases.push({ width, language, theme, platform, state: "idle", editor: true, provider, deviceName: "Fixture headphones" });
            cases.push({ width, language, theme, platform, state: "idle", editor: true, provider, reveal: true, deviceName: "Fixture headphones" });
          }
          cases.push({ width, language, theme, platform, state: "idle", providerPicker: true, deviceName: "Fixture headphones" });
          cases.push({ width, language, theme, platform, state: "idle", providerConfirmation: true, deviceName: "Fixture headphones" });
          for (const category of ["subtitle-settings", "application-settings", "session-export", "diagnostics", "getting-started"]) {
            cases.push({ width, language, theme, platform, category, state: "idle", deviceName: "Fixture headphones" });
            if (category === "getting-started") cases.push({ width, language, theme, platform, category, guideTab: "operations", state: "idle" });
          }
        }
        const results = [];
        // Keep each browser evaluation below its timeout when rendering is throttled.
        for (let offset = 0; offset < cases.length; offset += 4) {
          results.push(...await page.evaluate(async candidates => {
          const results = [];
          for (const next of candidates) {
            await window.applyLayoutCase(next);
            if (next.guideTab === "operations") document.querySelector("#quick-start-tab-operations").click();
            await new Promise(resolve => setTimeout(resolve, 0));
            const issues = [];
            const rect = node => node.getBoundingClientRect();
            const rtl = document.dir === "rtl";
            if (rtl !== (next.language === "ar")) issues.push("unexpected settings direction");
            const gap = (a, b) => rtl ? a.left - b.right : b.left - a.right;
            if (next.guideTab === "operations") {
              const panel = document.querySelector("#quick-start-panel-operations");
              const rows = [...panel.querySelectorAll("dl > div")];
              if (panel.hidden || rows.length !== 5) issues.push("common actions missing");
              for (let index = 0; index < rows.length; index++) {
                const bounds = rect(rows[index]);
                if (Math.abs(bounds.left - rect(panel).left) > 1 || Math.abs(bounds.right - rect(panel).right) > 1) issues.push("inconsistent common-action columns");
                if (index > 0 && Math.abs(bounds.top - rect(rows[index - 1]).bottom) > 1) issues.push("inconsistent common-action row spacing");
              }
            }
            const frame = document.querySelector(".settings-console__frame");
            if (frame.scrollWidth > frame.clientWidth + 1) issues.push("frame overflow");
            const brand = document.querySelector(".settings-brand");
            if (brand.scrollWidth > brand.clientWidth + 1) issues.push("sidebar title overflow");
            if (document.querySelector(".services-hint, .settings-diagnostic-privacy")) issues.push("detached help footer");
            for (const group of document.querySelectorAll(".credential-storage-help, .service-detail__name-help, .provider-picker__name-help, .provider-picker__group-heading, .service-stage__name-help")) {
              const context = group.firstElementChild, help = group.querySelector(".settings-help-control__button");
              if (help && rect(group).width > 0 && gap(rect(context), rect(help)) > 8) issues.push("detached contextual help");
            }
            for (const dialog of document.querySelectorAll('[role="dialog"], [role="alertdialog"]')) {
              if (dialog.scrollWidth > dialog.clientWidth + 1 || rect(dialog).left < 0 || rect(dialog).right > innerWidth + 1) issues.push("dialog overflow");
            }
            for (const button of document.querySelectorAll(".saved-credential-input__toggle")) {
              const group = button.closest(".config-input");
              const input = group.querySelector("input"), paste = group.querySelector(".config-input__paste");
              if (!button.getAttribute("aria-label") || !button.title) issues.push("unlabeled credential eye");
              if (gap(rect(input), rect(button)) < 0 || gap(rect(button), rect(paste)) < 0) issues.push("credential action overlap");
              if (group.querySelectorAll("input").length !== 1) issues.push("duplicate credential input");
            }
            const hasOutline = node => {
              const style = getComputedStyle(node);
              return style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
            };
            for (const group of document.querySelectorAll(".config-input")) {
              const input = group.querySelector("input");
              if (!input || input.disabled || rect(group).width === 0) continue;
              const actions = [...group.querySelectorAll("button")];
              for (let index = 0; index < actions.length; index++) {
                const bounds = rect(actions[index]);
                if (bounds.left < rect(group).left || bounds.right > rect(group).right + 1) issues.push("field action outside input");
                for (const other of actions.slice(index + 1)) {
                  const next = rect(other);
                  if (bounds.left < next.right && next.left < bounds.right) issues.push("field actions overlap");
                }
              }
              if (group.querySelector(".saved-credential-input__toggle") && group.querySelector(".config-input__copy")) issues.push("secret has copy action");
              input.focus({ preventScroll: true });
              if (!hasOutline(group)) issues.push("compound field missing focus outline");
              if (hasOutline(input)) issues.push("compound field inner focus outline");
              for (const button of group.querySelectorAll("button:not(:disabled)")) {
                button.focus({ preventScroll: true });
                if (hasOutline(group)) issues.push("compound action has field focus outline");
                if (button.matches(":focus-visible") && !hasOutline(button)) issues.push("compound action missing focus outline");
              }
              document.activeElement?.blur();
            }
            const audioRows = [...document.querySelectorAll("#audio-input .settings-card__body > .settings-row")].filter(row => rect(row).width > 0);
            for (let i = 1; i < audioRows.length; i++) {
              if (rect(audioRows[i]).top - rect(audioRows[i - 1]).bottom < 12) issues.push("crowded audio rows");
            }
            for (const row of document.querySelectorAll(".settings-row")) {
              const label = row.querySelector(".settings-row__label");
              const control = row.querySelector(".settings-row__control");
              const lr = rect(label), cr = rect(control), rr = rect(row);
              if (rr.width === 0 || rr.height === 0) continue;
              if (row.scrollWidth > row.clientWidth + 1 || cr.left < rr.left - 1 || cr.right > rr.right + 1) issues.push("row overflow");
              if (gap(lr, cr) < -1 && lr.bottom > cr.top + 1 && cr.bottom > lr.top + 1 && cr.width > 0) issues.push("label/control overlap");
              if (row.querySelector(".settings-row__copy").offsetWidth < 100 && row.querySelector('[role="combobox"]')) issues.push("squeezed picker label");
              const feedback = row.querySelector(".settings-row__feedback");
              if (feedback && rect(feedback).top < cr.bottom - 1) issues.push("feedback beside control");
              if (row.querySelector('.settings-row__control [role="status"]')) issues.push("status inside control");
            }
            if (next.appleExpanded) {
              const apple = document.querySelector(".apple-speech-settings");
              const speech = apple?.querySelector("#apple-speech-resources");
              if (!speech?.querySelector(".apple-speech-tutorial")) issues.push("Apple guide missing");
              if (speech?.querySelectorAll('button[role="combobox"]').length !== 1 || apple?.querySelector(".apple-speech-pack-manager")) issues.push("Apple duplicate language selector");
              const requests = window.layoutFixtureRequests;
              if (requests.speechPrepare !== (["prepared", "failed"].includes(next.appleSpeechVariant) ? 1 : 0)) issues.push("Apple speech unexpected preparation");
              if (requests.speechSave !== (["prepared", "installed"].includes(next.appleSpeechVariant) ? 1 : 0)) issues.push("Apple speech selection not applied once");
              if (next.appleSpeechVariant === "failed" && !speech.querySelector('[role="alert"]')) issues.push("Apple speech failure missing");
              if (["prepared", "installed"].includes(next.appleSpeechVariant) && speech.querySelector(".apple-speech-resource-actions button")) issues.push("Apple speech selected action remains");
              for (const group of apple?.querySelectorAll(".apple-speech-resource-actions, .apple-speech-tutorial") ?? []) {
                if (group.scrollWidth > group.clientWidth + 1 || rect(group).left < rect(apple).left - 1 || rect(group).right > rect(apple).right + 1) issues.push("Apple resource overflow");
              }
              for (const button of apple?.querySelectorAll("button[aria-expanded]") ?? []) {
                if (!button.disabled && getComputedStyle(button).cursor !== "pointer") issues.push("Apple disclosure cursor");
              }
              const tutorial = apple?.querySelector(".apple-speech-tutorial");
              if (tutorial && parseFloat(getComputedStyle(tutorial).fontSize) < 14) issues.push("Apple tutorial small print");
              if (tutorial && getComputedStyle(tutorial.querySelector("ol")).listStyleType !== "decimal") issues.push("Apple tutorial missing step numbers");
            }
            if (next.appleTranslationExpanded) {
              const translation = document.querySelector(".apple-translation-settings");
              const stage = translation?.closest(".service-stage--translation");
              const tutorial = stage?.querySelector(".apple-speech-tutorial");
              if (!translation || !tutorial) issues.push("Apple translation guide missing");
              if (stage?.querySelector("header")?.nextElementSibling !== tutorial) issues.push("Apple translation detached guide");
              if (stage?.lastElementChild?.className !== "apple-speech-connection-check") issues.push("Apple translation detached check");
              const languages = stage?.querySelector(".apple-translation-language-controls");
              if (!languages?.querySelector('[role="combobox"]') || languages.nextElementSibling !== translation) issues.push("Apple translation detached target");
              const languagePickers = [...(languages?.querySelectorAll('[role="combobox"]') ?? [])];
              const speechPicker = document.querySelector('#apple-speech-resources [role="combobox"]');
              const servicePicker = stage?.querySelector('.settings-field [role="combobox"]');
              for (const picker of languagePickers) {
                for (const reference of [speechPicker, servicePicker].filter(Boolean)) {
                  if (Math.abs(rect(picker).left - rect(reference).left) > 1 || Math.abs(rect(picker).right - rect(reference).right) > 1) issues.push("Apple translation language column misaligned");
                }
              }
              if ([...document.querySelectorAll('#translation-languages, [role="switch"]')].some(node => rect(node).width > 0)) issues.push("Apple translation duplicate language section");
              for (const group of stage?.querySelectorAll(".apple-speech-resource-actions, .apple-speech-tutorial, .settings-feedback") ?? []) {
                if (group.scrollWidth > group.clientWidth + 1 || rect(group).left < rect(translation).left - 1 || rect(group).right > rect(translation).right + 1) issues.push("Apple translation overflow");
                if (parseFloat(getComputedStyle(group).fontSize) < 14) issues.push("Apple translation small print");
              }
              if (tutorial && getComputedStyle(tutorial.querySelector("ol")).listStyleType !== "decimal") issues.push("Apple translation missing step numbers");
              if (document.querySelector('input[type="password"], .network-proxy-form')) issues.push("Apple translation credentials/proxy visible");
              const download = translation?.querySelector(".apple-speech-resource-actions button");
              const variant = next.appleTranslationVariant;
              const attempts = ["prepared", "cancelled", "failed"].includes(variant) ? 1 : 0;
              if (window.layoutFixtureRequests.translationPrepare !== attempts) issues.push("Unexpected native preparation count");
              if (variant !== "sameLanguage") {
                const expected = ["ready", "prepared"].includes(variant)
                  ? window.layoutFixtureLabels.appleReady
                  : window.layoutFixtureLabels.appleNeedsSetup;
                if (!translation?.querySelector(".apple-speech-resource-status")?.textContent.includes(expected)) issues.push("Apple translation readiness label");
              }
              if (["missing", "cancelled", "failed", "paused"].includes(variant) !== Boolean(download)) issues.push("Apple translation download visibility");
              if (download && (variant === "paused") !== download.disabled) issues.push("Apple translation stop lock");
              if (variant === "sameLanguage" && window.layoutFixtureRequests.translationStatus !== 0) issues.push("Same-language resource query");
              if (["cancelled", "failed"].includes(variant) && !translation?.querySelector(".settings-feedback")) issues.push("Apple translation preparation feedback missing");
            }
            const output = [...document.querySelectorAll(".settings-row")].find(row => row.querySelector('[role="combobox"]')?.getAttribute("aria-label") === window.layoutFixtureLabels.output);
            if (next.listProfiles && !document.querySelector("#service-profiles-panel:not(.is-inactive) .service-row")) issues.push("configuration list missing");
            if (!next.category && !next.editor && !next.listProfiles && !next.providerPicker && !next.providerConfirmation && (next.platform === "windows") !== Boolean(output)) issues.push("platform output visibility");
            if (!next.editor && output && ["idle", "paused"].includes(next.state) && output.querySelector('[role="status"]')) issues.push("persistent idle guidance");
            if (!document.querySelector(".settings-console").classList.contains(`settings-console--${next.theme}`)) issues.push("wrong fixture theme");
            results.push(issues);
          }
          return results;
          }, cases.slice(offset, offset + 4)));
        }
        results.forEach((issues, index) => {
          if (issues.length) failures.push({ ...cases[index], deviceName: undefined, issues });
          checked++;
        });
      }
    }
  }
  await page.cdp("Emulation.clearDeviceMetricsOverride");
  await page.cdp("Emulation.setEmulatedMedia", { features: [] });
  await page.cdp("Emulation.setFocusEmulationEnabled", { enabled: false });
  if (failures.length) throw new Error(JSON.stringify({ checked, failureCount: failures.length, issueCounts: Object.fromEntries([...new Set(failures.flatMap(f => f.issues))].map(issue => [issue, failures.filter(f => f.issues.includes(issue)).length])), failures: failures.slice(0, 12) }));
  return { checked, failures };
}

/** Actual settings and floating controls; catalogs and native actions are fixtures. */
export async function verifyLanguageCatalogLayouts(page, baseUrl = "http://127.0.0.1:1420", {
  surfaces = ["settings", "overlay"], overlayWidths = [240, 280, 360, 420],
  languages = ["zh", "zh-TW", "en", "ja", "de", "fr", "ko", "th", "ru", "es", "pt-BR", "it", "vi", "id", "tr", "pl", "nl", "uk", "ar", "ms"], themes = ["light", "dark"],
} = {}) {
  await page.goto(new URL("/scripts/frontend/fixtures/settings-layout.html", baseUrl).href);
  await page.waitForFunction(() => window.layoutReady === true);
  const failures = [];
  let checked = 0;
  for (const surface of surfaces) {
    for (const width of surface === "settings" ? [520, 952] : overlayWidths) {
      await page.cdp("Emulation.setDeviceMetricsOverride", { width, height: 1000, deviceScaleFactor: 1, mobile: false });
      for (const language of languages) for (const theme of themes) {
        await page.cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: theme }] });
        const cases = surface === "settings"
          ? [{ provider: "googleGeminiLive", sourceLanguage: "auto", targetLanguage: "pt-BR", count: 78, targetMenu: true },
            { provider: "tencentCloud", sourceLanguage: "zh_en", targetLanguage: "en", count: 9 },
            { provider: "volcanoEngine", sourceLanguage: "zh_en", targetLanguage: "zh_en", count: 23 }]
          : [{ provider: "googleGeminiLive", sourceLanguage: "auto", targetLanguage: "pt-BR", count: 78, targetMenu: true },
            { provider: "xAIRealtime", sourceLanguage: "auto", targetLanguage: "pt-PT", count: 21 },
            { provider: "tencentCloud", sourceLanguage: "zh_en", targetLanguage: "en", count: 9 },
            { provider: "volcanoEngine", sourceLanguage: "zh_en", targetLanguage: "zh_en", count: 23 },
            { provider: "alibabaCloud", sourceLanguage: "en", targetLanguage: "zh_tw", count: 32, targetMenu: true }];
        for (const entry of cases) {
          const issues = await page.evaluate(async ({ entry, surface, language, theme }) => {
            await window.applyLayoutCase({ ...entry, surface: surface === "settings" ? undefined : surface,
              category: surface === "settings" ? "voice-settings" : undefined,
              platform: "macos", language, theme, state: "idle",
              profileName: entry.provider, textTranslation: "followService" });
            // Current language preferences live beside the active profile in
            // Audio & Languages, rather than inside the service editor.
            const scope = surface === "settings" ? document.querySelector("#voice-settings-panel") : document;
            if (!scope || surface === "settings" && (location.hash !== "#voice-settings" || scope.getBoundingClientRect().width === 0)) return ["Audio & Languages page missing or hidden"];
            const label = entry.targetMenu ? window.layoutFixtureLabels.target : surface === "overlay" ? window.layoutFixtureLabels.overlaySource
              : window.layoutFixtureLabels.source;
            const trigger = [...scope.querySelectorAll('button[role="combobox"]')].find(button => button.getAttribute("aria-label") === label);
            if (!trigger) return ["language picker missing"];
            const sourceLabel = surface === "overlay" ? window.layoutFixtureLabels.overlaySource : window.layoutFixtureLabels.source;
            const pickers = [...scope.querySelectorAll('button[role="combobox"]')];
            const source = pickers.find(button => button.getAttribute("aria-label") === sourceLabel);
            const target = pickers.find(button => button.getAttribute("aria-label") === window.layoutFixtureLabels.target);
            if (!source || !target) return ["source or target picker missing"];
            if (entry.provider === "googleGeminiLive" && !source.disabled) return ["automatic source should be visibly locked"];
            await document.fonts.ready;
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            const issues = [];
            const rtl = language === "ar";
            if (getComputedStyle(source).direction !== (rtl ? "rtl" : "ltr")) issues.push("unexpected language picker direction");
            if (surface === "overlay" && getComputedStyle(source.closest(".overlay-control-panel")).direction !== "ltr") issues.push("native scrollbar edge changed");
            const start = rtl ? "right" : "left", end = rtl ? "left" : "right";
            const sourceRect = source.getBoundingClientRect(), targetRect = target.getBoundingClientRect();
            if (surface === "settings" && (Math.abs(sourceRect.left - targetRect.left) > 1 || Math.abs(sourceRect.right - targetRect.right) > 1)) return ["language controls misaligned"];
            let expectedTarget;
            if (surface === "overlay") {
              const mountedModule = path => {
                const loaded = performance.getEntriesByType("resource").filter(item => new URL(item.name).pathname === path);
                return import(loaded.filter(item => new URL(item.name).search).at(-1)?.name ?? loaded.at(-1)?.name ?? path);
              };
              const { useStore } = await mountedModule("/src/lib/store.ts");
              const { speechLanguageGuidance, targetLanguageOptionLabel } = await mountedModule("/src/lib/providers/speechLanguageGuidance.ts");
              const { SUBTITLE_DISPLAY_OPTIONS } = await mountedModule("/src/lib/subtitles/subtitleDisplay.ts");
              const settings = useStore.getState().settings;
              const panel = document.querySelector(".overlay-control-panel");
              const content = panel.querySelector(".overlay-control-panel__content");
              const inside = (box, bounds) => box.left >= bounds.left - 1 && box.right <= bounds.right + 1 && box.top >= bounds.top - 1 && box.bottom <= bounds.bottom + 1;
              const contentClip = () => {
                const frame = panel.getBoundingClientRect(), box = content.getBoundingClientRect(), padding = getComputedStyle(content);
                return {
                  left: Math.max(0, frame.left + panel.clientLeft, box.left + parseFloat(padding.paddingLeft)),
                  right: Math.min(innerWidth, frame.left + panel.clientLeft + panel.clientWidth, box.right - parseFloat(padding.paddingRight)),
                  top: Math.max(0, frame.top + panel.clientTop, box.top + parseFloat(padding.paddingTop)),
                  bottom: Math.min(innerHeight, frame.top + panel.clientTop + panel.clientHeight, box.bottom - parseFloat(padding.paddingBottom)),
                };
              };
              const checkPanelTarget = (button, name) => {
                if (!button?.getClientRects().length || getComputedStyle(button).visibility !== "visible") { issues.push(`${name}: target missing or hidden`); return; }
                button.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
                const box = button.getBoundingClientRect();
                if (box.width < 24 || box.height < 24 || !inside(box, contentClip())) issues.push(`${name}: incomplete click target`);
                // Disabled choices still require complete bounds, while only
                // available choices must receive clicks over their whole area.
                else if (!button.disabled && ![box.left + 5, box.left + box.width / 2, box.right - 5].every(x =>
                  [box.top + 5, box.top + box.height / 2, box.bottom - 5].every(y => button.contains(document.elementFromPoint(x, y))))) issues.push(`${name}: click target covered`);
                return box;
              };
              const checkUnbrokenWords = (text, issue) => {
                // Latin/Cyrillic words include their combining accents. CJK
                // and Thai retain their natural character/word line breaks.
                const range = document.createRange();
                const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
                for (let node = walker.nextNode(); node; node = walker.nextNode()) for (const word of node.textContent.matchAll(/[\p{Script=Latin}\p{Script=Cyrillic}][\p{Script=Latin}\p{Script=Cyrillic}\p{M}]*/gu)) {
                  range.setStart(node, word.index);
                  range.setEnd(node, word.index + word[0].length);
                  if (range.getClientRects().length !== 1) issues.push(issue);
                }
              };
              const expectedSource = speechLanguageGuidance(settings).optionLabel(entry.sourceLanguage);
              expectedTarget = targetLanguageOptionLabel(settings, entry.targetLanguage);
              if (source.querySelector(".mimi-select__label")?.textContent !== expectedSource
                || target.querySelector(".mimi-select__label")?.textContent !== expectedTarget) issues.push("selected language text missing or stale");
              if (language === "en" && entry.provider === "alibabaCloud"
                && (expectedSource !== "English" || expectedTarget !== "Traditional Chinese")) issues.push("English to Traditional Chinese sample missing");
              const pair = document.querySelector(".overlay-control-language-pair");
              const columns = [source, target].map(button => button.closest(".overlay-control-picker"));
              const boxes = columns.map(column => column.getBoundingClientRect());
              const pairBox = pair.getBoundingClientRect();
              const overlaps = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
              if (Math.abs(boxes[0].top - boxes[1].top) <= 1) {
                if (overlaps(...boxes)
                  || Math.abs(boxes[0][start] - pairBox[start]) > 1 || Math.abs(boxes[1][end] - pairBox[end]) > 1) issues.push("side-by-side language columns overlap or misalign");
                if (Math.abs(sourceRect.height - targetRect.height) > 1 || Math.abs(sourceRect.top - targetRect.top) > 1) issues.push("side-by-side language fields have uneven height or alignment");
              } else if (boxes[1].top < boxes[0].bottom - 1 || boxes.some(box => Math.abs(box.left - pairBox.left) > 1 || Math.abs(box.right - pairBox.right) > 1)) issues.push("stacked language rows misalign");
              if (entry.provider === "alibabaCloud" && (source.disabled || target.disabled)) issues.push("English to Traditional Chinese pickers unavailable");
              for (const [index, button] of [source, target].entries()) {
                const column = columns[index], box = boxes[index], field = button.getBoundingClientRect();
                const label = column.querySelector(".overlay-control-picker__label");
                const labelBox = label.getBoundingClientRect();
                if (label.firstElementChild?.textContent !== (index === 0 ? sourceLabel : window.layoutFixtureLabels.target)) issues.push("language field label missing or stale");
                if (Math.abs(field[end] - box[end]) > 1 || Math.abs(labelBox[start] - box[start]) > 1
                  || field.left < box.left - 1 || field.right > box.right + 1 || field.bottom > box.bottom + 1
                  || labelBox.left < box.left - 1 || labelBox.right > box.right + 1
                  || overlaps(labelBox, field)) issues.push("language label and value overlap or lose row alignment");
                for (const text of [label.firstElementChild, button.querySelector(".mimi-select__label")]) {
                  const range = document.createRange();
                  range.selectNodeContents(text);
                  const lines = [...range.getClientRects()].filter(line => line.width > 0);
                  const visible = text.getBoundingClientRect();
                  if (!text.textContent.trim() || !lines.length || lines.some(line => line.left < visible.left - 1 || line.right > visible.right + 1 || line.top < visible.top - 1 || line.bottom > visible.bottom + 1)
                    || text.scrollWidth > text.clientWidth + 1) issues.push("language text missing or clipped");
                  checkUnbrokenWords(text, "language text splits a word");
                }
                checkPanelTarget(button, "language picker");
              }
              const tracks = [];
              for (const audioSource of ["system", "microphone"]) {
                const row = panel.querySelector(`[data-audio-source="${audioSource}"]`);
                const expected = audioSource === "system" || settings.microphoneInputAvailable;
                if (Boolean(row) !== Boolean(expected)) issues.push(`${audioSource}: audio row missing or unexpected`);
                if (!row || !settings.microphoneInputAvailable) continue;
                const button = row.querySelector('button[role="switch"]');
                const box = checkPanelTarget(button, `${audioSource} switch`);
                const track = button?.querySelector(".overlay-control-capture__track");
                if (!track?.getClientRects().length || getComputedStyle(track).visibility !== "visible") { issues.push(`${audioSource}: switch track missing or hidden`); continue; }
                const bounds = track.getBoundingClientRect();
                tracks.push(bounds);
                if (!box || bounds.width <= 0 || bounds.height <= 0 || !inside(bounds, box) || !inside(bounds, contentClip())
                  || Math.abs(bounds.top + bounds.height / 2 - box.top - box.height / 2) > 1
                  || ![bounds.left + 3, bounds.left + bounds.width / 2, bounds.right - 3].every(x => track.contains(document.elementFromPoint(x, bounds.top + bounds.height / 2)))) issues.push(`${audioSource}: switch track clipped or covered`);
              }
              if (tracks.length === 2 && ["left", "right", "width", "height"].some(edge => Math.abs(tracks[0][edge] - tracks[1][edge]) > 1)) issues.push("system and microphone switch tracks misaligned");
              const application = panel.querySelector('[data-audio-source="system"] .overlay-control-capture__application');
              if (settings.audioInput !== "microphone") {
                checkPanelTarget(application?.querySelector('button[role="combobox"]'), "audio application picker");
                checkPanelTarget(application?.querySelector(".application-audio-picker__refresh"), "audio application refresh");
              } else if (application?.getClientRects().length) issues.push("inactive system application picker visible");
              const displayButtons = [...document.querySelectorAll(".overlay-control-display button")];
              if (displayButtons.length !== SUBTITLE_DISPLAY_OPTIONS.length
                || displayButtons.filter(button => button.getAttribute("aria-pressed") === "true").length !== 1) issues.push("subtitle display choices or unique current state missing");
              for (const [index, option] of SUBTITLE_DISPLAY_OPTIONS.entries()) {
                const button = displayButtons[index];
                if (!button) continue;
                const description = document.getElementById(button.getAttribute("aria-describedby"));
                if (button.textContent !== option.shortLabel || description?.textContent !== option.label) issues.push("subtitle display short name or full description missing or stale");
                if (button.getAttribute("aria-pressed") !== String(option.value === settings.subtitleDisplayMode) || button.disabled) issues.push("subtitle display state incorrect or unavailable");
                const box = checkPanelTarget(button, "subtitle display"), range = document.createRange();
                range.selectNodeContents(button);
                const glyphs = [...range.getClientRects()].filter(glyph => glyph.width > 0);
                if (!box || !glyphs.length || glyphs.some(glyph => !inside(glyph, box))) issues.push("subtitle display glyph outside its button");
                checkUnbrokenWords(button, "subtitle display text splits a word");
              }
            }
            if (surface === "settings") {
              const profile = scope.querySelector('#voice-model button[role="combobox"]');
              if (!profile) return ["active configuration field missing from Audio & Languages"];
              const profileRect = profile.getBoundingClientRect();
              if (Math.abs(profileRect.left - sourceRect.left) > 1 || Math.abs(profileRect.right - sourceRect.right) > 1) return ["language controls misaligned with configuration field"];
            }
            const heading = scope.querySelector(".profile-language-settings__heading");
            if (surface === "settings" && !heading) return ["language catalog help heading missing"];
            if (heading) {
              const title = heading.querySelector("h3").getBoundingClientRect(), help = heading.querySelector("button").getBoundingClientRect();
              if ((rtl ? title.left - help.right : help.left - title.right) > 12 || Math.abs((title.top + title.height / 2) - (help.top + help.height / 2)) > 1) return ["detached language catalog help"];
            }
            trigger.scrollIntoView({ block: "nearest" });
            // The picker dismisses on page scroll; settle our reveal before opening it.
            await new Promise(resolve => requestAnimationFrame(resolve));
            trigger.click();
            await new Promise(resolve => setTimeout(resolve, 0));
            if (document.querySelectorAll('[role="option"]').length !== entry.count) issues.push("catalog options missing");
            if (!document.querySelector("input.mimi-select__search")) issues.push("search unavailable");
            if (document.documentElement.scrollWidth > innerWidth + 1) issues.push("page horizontal overflow");
            for (const element of document.querySelectorAll(".mimi-select__menu")) {
              const rect = element.getBoundingClientRect();
              const background = getComputedStyle(element).backgroundColor;
              const alpha = /^rgba\(.*?,\s*([\d.]+)\)$/.exec(background)?.[1];
              if (background === "transparent" || (alpha !== undefined && Number(alpha) < 1)) {
                issues.push("controls show through the open menu");
              }
              if (rect.left < -1 || rect.right > innerWidth + 1 || rect.top < -1 || rect.bottom > innerHeight + 1) issues.push("menu outside viewport");
            }
            if (surface === "overlay" && entry.provider === "alibabaCloud") {
              const selected = document.querySelector('[role="option"][aria-selected="true"]');
              if (selected?.querySelector(".mimi-select__label")?.textContent !== expectedTarget) issues.push("Traditional Chinese menu selection missing");
              if (selected) {
                const box = selected.getBoundingClientRect();
                if (box.height < 24 || box.left < -1 || box.right > innerWidth + 1 || box.top < -1 || box.bottom > innerHeight + 1
                  || ![box.left + 2, box.right - 2].every(x => selected.contains(document.elementFromPoint(x, box.top + box.height / 2)))) issues.push("selected language menu target clipped or covered");
              }
            }
            if ([...document.querySelectorAll('[role="alert"]')].some(node => node.getBoundingClientRect().width > 0)) issues.push("unexpected action error");
            return issues;
          }, { entry, surface, language, theme });
          checked++;
          if (issues.length) failures.push({ surface, width, language, theme, provider: entry.provider, issues });
        }
      }
    }
  }
  await page.cdp("Emulation.clearDeviceMetricsOverride");
  await page.cdp("Emulation.setEmulatedMedia", { features: [] });
  if (failures.length) throw new Error(JSON.stringify({ checked, failures }));
  return { checked, failures };
}
