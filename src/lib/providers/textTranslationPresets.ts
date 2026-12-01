import { OPENAI_COMPATIBLE_PRESETS } from "../generated/providerCopy";
import type { ResolvedUiLanguage } from "../i18n";

export type CompatiblePreset = (typeof OPENAI_COMPATIBLE_PRESETS)[number];

const ZH_PRESET_PRIORITY: readonly string[] = [
  "deepseek",
  "qwen",
  "openai",
  "gemini",
  "kimi",
  "siliconflow",
  "openrouter",
  "volcanoArk",
  "tencentTokenHub",
  "baiduQianfan",
  "indexTranslate",
  "ollama",
  "lmStudio",
];

/** Order editable quick-setup presets for the current UI language without hiding any service. */
export function orderedCompatiblePresets(language: ResolvedUiLanguage): readonly CompatiblePreset[] {
  if (language !== "zh") return OPENAI_COMPATIBLE_PRESETS;
  const byId = new Map<string, CompatiblePreset>(OPENAI_COMPATIBLE_PRESETS.map(preset => [preset.id, preset]));
  const ordered: CompatiblePreset[] = [];
  for (const id of ZH_PRESET_PRIORITY) {
    const preset = byId.get(id);
    if (preset) {
      ordered.push(preset);
      byId.delete(id);
    }
  }
  for (const preset of byId.values()) ordered.push(preset);
  return ordered;
}

/** Recognize an editable preset without persisting a second provider identity. */
export function compatiblePresetForEndpoint(endpoint: string) {
  try {
    const url = new URL(endpoint.trim());
    if (url.username || url.password || url.search || url.hash) return undefined;
    url.pathname = url.pathname.replace(/\/+$/, "").replace(/\/chat\/completions$/, "");
    return OPENAI_COMPATIBLE_PRESETS.find(preset => new URL(preset.endpoint).href.replace(/\/+$/, "") === url.href.replace(/\/+$/, ""));
  } catch {
    return undefined;
  }
}
