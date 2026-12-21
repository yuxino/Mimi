import { describe, expect, it } from "vitest";
import type { GlossaryCatalog, ServiceProfile } from "../../../lib/types";
import {
  buildImportPreviewItems,
  exportGlossarySetJson,
  matchGlossaryInText,
  mergeImportedEntries,
  parseGlossaryImport,
  resolveActiveTermsWithOrigin,
  resolveGlossarySupport,
  summarizeActiveGlossary,
} from "./glossaryModel";

function profile(partial: Partial<ServiceProfile>): ServiceProfile {
  return {
    id: "p1",
    name: "Test Profile",
    provider: "alibabaCloud",
    credentialState: "present",
    ...partial,
  };
}

describe("resolveGlossarySupport", () => {
  it("maps every major provider and route to its real protocol support", () => {
    expect(
      resolveGlossarySupport(
        profile({ provider: "customOpenAIHttpASR", textTranslation: "openAICompatible" }),
        "zh",
      ),
    ).toEqual({ level: "full", liveUpdate: true, supportsRecentContext: true });

    expect(
      resolveGlossarySupport(
        profile({ provider: "alibabaCloud", textTranslation: "followService", qwenMtModel: "lite" }),
        "zh",
      ),
    ).toEqual({ level: "termsOnly", liveUpdate: true, supportsRecentContext: false });

    expect(
      resolveGlossarySupport(
        profile({ provider: "alibabaCloud", textTranslation: "followService", qwenMtModel: "flash" }),
        "zh",
      ),
    ).toEqual({ level: "full", liveUpdate: true, supportsRecentContext: false });

    expect(
      resolveGlossarySupport(
        profile({ provider: "alibabaCloud", alibabaRealtimeMode: "liveTranslate" }),
        "zh",
      ),
    ).toEqual({ level: "termsOnly", liveUpdate: false, supportsRecentContext: false });

    expect(
      resolveGlossarySupport(
        profile({ provider: "alibabaCloud", textTranslation: "deepL" }),
        "zh",
      ),
    ).toEqual({ level: "contextOnly", liveUpdate: true, supportsRecentContext: false });

    expect(
      resolveGlossarySupport(profile({ provider: "xAIRealtime" }), "zh"),
    ).toEqual({ level: "full", liveUpdate: false, supportsRecentContext: false });

    expect(
      resolveGlossarySupport(profile({ provider: "openRouterRealtime" }), "zh"),
    ).toEqual({ level: "full", liveUpdate: false, supportsRecentContext: false });

    expect(
      resolveGlossarySupport(profile({ provider: "appleSpeech", textTranslation: "apple" }), "zh"),
    ).toEqual({ level: "unsupported", liveUpdate: false, supportsRecentContext: false });

    expect(
      resolveGlossarySupport(
        profile({ provider: "customOpenAIHttpASR", textTranslation: "openAICompatible" }),
        "original",
      ),
    ).toEqual({ level: "originalOnly", liveUpdate: false, supportsRecentContext: false });
  });
});

describe("parseGlossaryImport", () => {
  it("parses plain JSON maps, entry arrays, and full exported glossary sets", () => {
    const mapResult = parseGlossaryImport('{"さくらみこ": "樱巫女", "配信": "直播"}');
    expect(mapResult.entries).toEqual([
      { source: "さくらみこ", target: "樱巫女" },
      { source: "配信", target: "直播" },
    ]);

    const arrayResult = parseGlossaryImport('[{"term":"みこ","translation":"巫女"},{"from":"リスナー","to":"观众"}]');
    expect(arrayResult.entries).toEqual([
      { source: "みこ", target: "巫女" },
      { source: "リスナー", target: "观众" },
    ]);

    const exported = exportGlossarySetJson({
      id: "set-1",
      name: "JP Livestream",
      enabled: true,
      context: "Casual stream tone",
      entries: [{ id: "e1", source: "てぇてぇ", target: "贴贴", enabled: true }],
    });
    const roundtrip = parseGlossaryImport(exported);
    expect(roundtrip.name).toBe("JP Livestream");
    expect(roundtrip.context).toBe("Casual stream tone");
    expect(roundtrip.entries).toEqual([{ source: "てぇてぇ", target: "贴贴" }]);
  });

  it("parses arrow, equals, tab, and quoted CSV lines while skipping headers and comments", () => {
    const text = [
      "# livestream terms",
      "source,target",
      "さくらみこ -> 樱巫女",
      "配信 => 直播",
      "リスナー\t观众",
      "スパチャ = 醒目留言",
      '"A, B","甲，乙"',
      "invalid line without separator",
    ].join("\n");
    const parsed = parseGlossaryImport(text);
    expect(parsed.entries).toEqual([
      { source: "さくらみこ", target: "樱巫女" },
      { source: "配信", target: "直播" },
      { source: "リスナー", target: "观众" },
      { source: "スパチャ", target: "醒目留言" },
      { source: "A, B", target: "甲，乙" },
    ]);
    expect(parsed.skippedCount).toBe(1);
  });
});

describe("mergeImportedEntries & summarizeActiveGlossary", () => {
  it("handles overwrite vs skip conflict strategies cleanly", () => {
    const existing = [{ id: "t1", source: "みこ", target: "美子", enabled: true }];
    const imported = [
      { source: "みこ", target: "樱巫女" },
      { source: "配信", target: "直播" },
    ];

    const overwritten = mergeImportedEntries(existing, imported, "overwrite");
    expect(overwritten.addedCount).toBe(1);
    expect(overwritten.updatedCount).toBe(1);
    expect(overwritten.entries.find((item) => item.source === "みこ")?.target).toBe("樱巫女");

    const skipped = mergeImportedEntries(existing, imported, "skip");
    expect(skipped.addedCount).toBe(1);
    expect(skipped.updatedCount).toBe(0);
    expect(skipped.skippedCount).toBe(1);
    expect(skipped.entries.find((item) => item.source === "みこ")?.target).toBe("美子");
  });

  it("tracks active counts and flags duplicate entries shadowed by earlier enabled sets", () => {
    const catalog: GlossaryCatalog = {
      schemaVersion: 1,
      enabled: true,
      includeRecentContext: true,
      sets: [
        {
          id: "s1",
          name: "Primary",
          enabled: true,
          context: "Primary stream",
          entries: [
            { id: "e1", source: "みこ", target: "樱巫女", enabled: true },
            { id: "e2", source: "配信", target: "直播", enabled: false },
          ],
        },
        {
          id: "s2",
          name: "Fallback",
          enabled: true,
          context: "",
          entries: [
            { id: "e3", source: "みこ", target: "美子", enabled: true },
            { id: "e4", source: "リスナー", target: "观众", enabled: true },
          ],
        },
      ],
    };
    const summary = summarizeActiveGlossary(catalog);
    expect(summary.enabledSetCount).toBe(2);
    expect(summary.activeTermCount).toBe(2);
    expect(summary.totalTermCount).toBe(4);
    expect(summary.hasActiveContext).toBe(true);
    expect(summary.overriddenEntryIds.has("e3")).toBe(true);
    expect(summary.overriddenEntryIds.has("e1")).toBe(false);
  });

  it("highlights longest non-overlapping glossary matches and preserves set origin precedence", () => {
    const catalog: GlossaryCatalog = {
      schemaVersion: 1,
      enabled: true,
      includeRecentContext: true,
      sets: [
        {
          id: "s1",
          name: "Hololive",
          enabled: true,
          context: "",
          entries: [
            { id: "e1", source: "みこ", target: "巫女", enabled: true },
            { id: "e2", source: "さくらみこ", target: "樱巫女", enabled: true },
            { id: "e3", source: "配信", target: "直播", enabled: true },
          ],
        },
        {
          id: "s2",
          name: "Fallback",
          enabled: true,
          context: "",
          entries: [
            { id: "e4", source: "みこ", target: "美子", enabled: true },
            { id: "e5", source: "てぇてぇ", target: "贴贴", enabled: true },
          ],
        },
      ],
    };
    const active = resolveActiveTermsWithOrigin(catalog);
    expect(active.find((t) => t.source === "みこ")?.target).toBe("巫女");

    const segments = matchGlossaryInText("さくらみこ今日の配信てぇてぇ", active);
    expect(segments).toEqual([
      { text: "さくらみこ", match: { source: "さくらみこ", target: "樱巫女", setId: "s1", setName: "Hololive" } },
      { text: "今日の" },
      { text: "配信", match: { source: "配信", target: "直播", setId: "s1", setName: "Hololive" } },
      { text: "てぇてぇ", match: { source: "てぇてぇ", target: "贴贴", setId: "s2", setName: "Fallback" } },
    ]);
  });

  it("builds structured import preview items with add, update, and skip statuses", () => {
    const existing = [
      { id: "t1", source: "みこ", target: "美子", enabled: true },
      { id: "t2", source: "配信", target: "直播", enabled: true },
    ];
    const imported = [
      { source: "みこ", target: "樱巫女" },
      { source: "配信", target: "直播" },
      { source: "リスナー", target: "观众" },
    ];

    expect(buildImportPreviewItems(existing, imported, "overwrite")).toEqual([
      { source: "みこ", target: "樱巫女", status: "update", previousTarget: "美子" },
      { source: "配信", target: "直播", status: "skip", previousTarget: "直播" },
      { source: "リスナー", target: "观众", status: "add" },
    ]);

    expect(buildImportPreviewItems(existing, imported, "skip")).toEqual([
      { source: "みこ", target: "樱巫女", status: "skip", previousTarget: "美子" },
      { source: "配信", target: "直播", status: "skip", previousTarget: "直播" },
      { source: "リスナー", target: "观众", status: "add" },
    ]);
  });
});

describe("glossary import boundaries", () => {
  it("preserves disabled flags through export and preview, including flag-only updates", () => {
    const entry = { id: "e", source: "A", target: "B", enabled: false };
    const json = exportGlossarySetJson({
      id: "s", name: "example", enabled: true, context: "", entries: [entry],
    });
    const parsed = parseGlossaryImport(json);
    const enabled = [{ ...entry, enabled: true }];
    expect(mergeImportedEntries([], parsed.entries, "overwrite").entries[0].enabled).toBe(false);
    expect(mergeImportedEntries(enabled, parsed.entries, "overwrite").entries).toEqual([entry]);
    expect(mergeImportedEntries(enabled, parsed.entries, "skip").entries).toEqual(enabled);
    expect(buildImportPreviewItems(enabled, parsed.entries, "overwrite")[0].status).toBe("update");
    expect(buildImportPreviewItems([entry], parsed.entries, "overwrite")[0].status).toBe("skip");
  });

  it("rejects broken JSON, invalid Unicode and incomplete quoted rows", () => {
    for (const input of ['{"A":"B","C":', '"A","B', "A=\u0080", "A=\ud800", "A,B,C"]) {
      expect(parseGlossaryImport(input).entries).toEqual([]);
    }
    expect(parseGlossaryImport('"A=B","C, D"\nE,F=G\nH\tI->J').entries).toEqual([
      { source: "A=B", target: "C, D" },
      { source: "E", target: "F=G" },
      { source: "H", target: "I->J" },
    ]);
  });

  it("matches the effective text route for a migrated DeepLX profile", () => {
    const support = (textTranslation: ServiceProfile["textTranslation"]) =>
      resolveGlossarySupport(profile({ provider: "deepLX", textTranslation }), "zh");
    expect(support("deepLX").level).toBe("unsupported");
    expect(support("deepL").level).toBe("contextOnly");
    expect(support("openAICompatible").supportsRecentContext).toBe(true);
  });
});

it("round-trips a disabled set and excludes disabled content when flattening catalogs", () => {
  const set = {
    id: "s", name: "inactive", enabled: false, context: "hidden",
    entries: [{ id: "e", enabled: true, source: "A", target: "B" }],
  };
  expect(parseGlossaryImport(exportGlossarySetJson(set)).enabled).toBe(false);
  const result = parseGlossaryImport(JSON.stringify({ sets: [set] }));
  expect(result.entries).toEqual([]);
  expect(result.context).toBeUndefined();
  expect(result.skippedCount).toBe(1);
});
