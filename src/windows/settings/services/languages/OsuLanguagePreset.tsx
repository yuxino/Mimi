import { useState } from "react";
import { I18N, providerDisplayName } from "../../../../lib/i18n";
import { TARGET_LANGUAGE_DISPLAY_NAMES, type TargetLanguage } from "../../../../lib/types";
import { SettingsRow } from "../../controls/SettingsPrimitives";
import presets from "./osuPresets.json";

// Verified Osu Build 25 symbols for the explicit provider/target pairs. Each entry
// packs 25 × 25 modules in row order, MSB first. Leave four white modules per side.
function symbolPath(packed: string) {
  const bytes = atob(packed);
  let path = "";
  for (let i = 0; i < 625; i++) {
    if (bytes.charCodeAt(i >> 3) & (128 >> (i % 8))) path += `M${4 + i % 25} ${4 + Math.floor(i / 25)}h1v1h-1z`;
  }
  return path;
}

interface Preset {
  provider: "googleGeminiLive" | "openAIRealtime";
  target: TargetLanguage;
}

export function OsuLanguagePreset({ preset }: { preset: Preset }) {
  const { provider, target } = preset;
  const [expandedPreset, setExpandedPreset] = useState<Preset>();
  const open = expandedPreset === preset;
  const { osuLanguageQr: title, osuLanguageQrHelp: help } = I18N.settings;
  const key = `${provider} ${target}`;
  if (!Object.hasOwn(presets, key)) return null;
  const label = `${providerDisplayName(provider)} · ${TARGET_LANGUAGE_DISPLAY_NAMES[target]}`;
  return <SettingsRow label="Osu" feedback={open && <div style={{ textAlign: "center" }}>
    <svg role="img" aria-label={label} viewBox="0 0 33 33" width="231" height="231"
      shapeRendering="crispEdges" style={{ maxWidth: "100%", height: "auto" }}>
      <rect width="33" height="33" fill="white" />
      <path fill="black" d={symbolPath(presets[key as keyof typeof presets])} />
    </svg>
    <div><bdi>{label}</bdi></div>
    <div>{help}</div>
  </div>}>
    <button type="button" className="settings-button settings-button--quiet settings-button--compact osu-language-preset"
      aria-expanded={open} aria-label={`Osu · ${title}`} onClick={() => setExpandedPreset(open ? undefined : preset)}>{title}</button>
  </SettingsRow>;
}
