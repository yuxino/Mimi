import { describe, expect, it } from "vitest";
import { overlaySessionChromeLayout } from "./overlayChromeLayout";

const listening = { isActive: true, status: { kind: "listening" as const } };
const error = { isActive: false, status: { kind: "error" as const, message: "unavailable" } };

describe("subtitle action strip", () => {
  it.each([listening, error])("keeps six action slots beside a maximum-width language capsule at minimum width", session => {
    expect(overlaySessionChromeLayout(360, session)).toMatchObject({
      showPrimaryAction: true, showSessionAction: true, showCollapseAction: true, showClearAction: true, showPresentationActions: true,
      showSettingsAction: false,
    });
  });

  it("keeps four actions below the space needed for six buttons", () => {
    expect(overlaySessionChromeLayout(358, listening)).toMatchObject({
      showPrimaryAction: true, showSessionAction: true, showCollapseAction: true, showClearAction: true, showPresentationActions: false,
      showSettingsAction: false,
    });
  });

  it("reveals the settings action once the overlay has room beyond the six narrow controls", () => {
    expect(overlaySessionChromeLayout(384, listening)).toMatchObject({
      showPresentationActions: true, showSettingsAction: false,
    });
    expect(overlaySessionChromeLayout(385, listening)).toMatchObject({
      showPresentationActions: true, showSettingsAction: true,
    });
    expect(overlaySessionChromeLayout(400, listening)).toMatchObject({
      showPrimaryAction: true, showSessionAction: true, showCollapseAction: true, showClearAction: true, showPresentationActions: true,
      showSettingsAction: true,
    });
    expect(overlaySessionChromeLayout(568, listening)).toMatchObject({
      showPrimaryAction: true, showSessionAction: true, showCollapseAction: true, showClearAction: true, showPresentationActions: true,
      showSettingsAction: true, timingsFitBesideActions: true,
    });
    expect(overlaySessionChromeLayout(568, error)).toEqual(overlaySessionChromeLayout(568, listening));
  });

  it("keeps actions out of the idle surface", () => {
    expect(overlaySessionChromeLayout(568, { isActive: false, status: { kind: "idle" } })).toMatchObject({
      showControls: false, showPrimaryAction: false, showSessionAction: false, showCollapseAction: false, showClearAction: false,
      showPresentationActions: false, showSettingsAction: false,
    });
  });
});
