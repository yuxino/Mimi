import { describe, expect, it, vi } from "vitest";
import { compactRepetition } from "./compactRepetition";

describe("compact subtitle repetition presentation", () => {
  it("consumes consecutive runs, then preserves delimiter and grapheme rules", () => {
    const runs = "中".repeat(120) + "ab".repeat(61) + "👩🏽‍🚀".repeat(30);
    const folded = "中 ×120ab ×61👩🏽‍🚀 ×30";
    expect(compactRepetition(runs + "尾")).toBe(folded + "尾");
    expect(compactRepetition(runs + "，" + "你好，".repeat(40))).toBe(folded + "，你好， ×40");
    expect(compactRepetition("ab".repeat(60) + "中".repeat(120) + "\u0301"))
      .toBe("ab ×60" + "中".repeat(120) + "\u0301");
    expect(compactRepetition("ab".repeat(60) + "x，".repeat(60))).toBe("ab ×60" + "x，".repeat(60));
  });

  it.each([
    ["missing", undefined],
    ["no Intl", undefined],
    ["constructor", class { constructor() { throw new Error("unavailable"); } }],
    ["segment", class { segment() { throw new Error("unavailable"); } }],
    ["iterator", class { *segment() { yield { index: 0, segment: "中" }; throw new Error("stopped"); } }],
    ["truncated", class { segment() { return [{ index: 0, segment: "中" }, { index: 1, segment: "中" }]; } }],
  ] as const)("keeps Unicode intact when segmentation fails (%s)", (scenario, Segmenter) => {
    vi.stubGlobal("Intl", scenario === "no Intl" ? undefined : { Segmenter });
    try {
      const input = "中".repeat(120);
      expect(compactRepetition(input)).toBe(input);
      expect(compactRepetition("🙂".repeat(120) + "\u200d🚀")).toBe("🙂".repeat(120) + "\u200d🚀");
      expect(compactRepetition("ab".repeat(60))).toBe("ab ×60");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("segments at most once across many separate short periods", () => {
    const scan = vi.spyOn(Intl.Segmenter.prototype, "segment");
    try {
      compactRepetition("ab".repeat(1024));
      compactRepetition(Array.from({ length: 512 }, (_, i) => String.fromCharCode(0x4e00 + i)).join(""));
      expect(scan).not.toHaveBeenCalled();
      const text = ("中".repeat(120) + "文英".repeat(60)).repeat(64);
      expect(compactRepetition(text)).toBe("中 ×120文英 ×60".repeat(64));
      expect(scan).toHaveBeenCalledTimes(1);
    } finally {
      scan.mockRestore();
    }
  });

  it.each([
    "👩🏽‍🚀".repeat(30) + "\u0301",
    "🙂".repeat(120) + "\u200d🚀",
    "👍".repeat(120) + "🏽",
    "✈".repeat(120) + "\ufe0f",
    "🇦".repeat(120),
    "🇦" + "🇨🇳".repeat(60),
    "e" + "\u0301".repeat(120),
    "a\u0600 ".repeat(40),
  ])("preserves an unsafe grapheme splice %#", text => {
    expect(compactRepetition(text)).toBe(text);
  });

  it("leaves an unsafe run intact while folding independent whole clusters", () => {
    const unsafe = "👩🏽‍🚀".repeat(30) + "\u0301";
    expect(compactRepetition("🇨🇳".repeat(60) + "|" + unsafe + "|" + "e\u0301".repeat(60)))
      .toBe("🇨🇳 ×60|" + unsafe + "|e\u0301 ×60");
  });

  it("finds threshold runs at every chunk alignment, including astral text", () => {
    for (let prefix = 0; prefix < 44; prefix += 1) {
      const before = "中".repeat(prefix);
      for (const unit of ["🙂abcdefghi", "abcdefghijklmnopqrstuvwxyz012345"]) {
        expect(compactRepetition(before + unit.repeat(12) + "!")).toBe(before + unit + " ×12!");
      }
    }
  });

  it("folds an extreme exact phrase run while retaining its surrounding text", () => {
    const unit = "Synthetic phrase, ";
    const original = `Before. ${unit.repeat(30)}After.`;

    expect(compactRepetition(original)).toBe("Before. Synthetic phrase, ×30 After.");
    expect(original).toBe(`Before. ${unit.repeat(30)}After.`);
  });

  it("handles a synthetic CJK phrase without copying the full run", () => {
    const original = `开头，${"合成词，".repeat(30)}结束。`;

    expect(compactRepetition(original)).toBe("开头，合成词， ×30结束。");
  });

  it.each([2, 3, 4, 5, 11])("retains an ordinary %i-fold repeat", (count) => {
    const original = "Synthetic repeated sentence, ".repeat(count);
    expect(compactRepetition(original)).toBe(original);
  });

  it("requires both twelve copies and at least 120 code points", () => {
    const tooShort = "短句，".repeat(12);
    expect(compactRepetition(tooShort)).toBe(tooShort);
    expect(compactRepetition("短句，".repeat(40))).toBe("短句， ×40");
    expect(compactRepetition("안녕하세요".repeat(24))).toBe("안녕하세요 ×24");
  });

  it("retains long repeated sentences whose period exceeds 32 code points", () => {
    const sentence = "An ordinary long sentence with different meaningful words. ";
    const original = sentence.repeat(20);
    expect(compactRepetition(original)).toBe(original);
  });

  it("accepts an exact 32-code-point phrase and leaves a 33-code-point period intact", () => {
    const exact = "abcdefghijklmnopqrstuvwxyz012345";
    const tooLong = `${exact}6`;
    expect(Array.from(exact)).toHaveLength(32);
    expect(compactRepetition(exact.repeat(12))).toBe(`${exact} ×12`);
    expect(compactRepetition(tooLong.repeat(12))).toBe(tooLong.repeat(12));
  });

  it("does not normalize similar wording, punctuation, case, or whitespace", () => {
    const original = [
      ...Array.from({ length: 20 }, (_, index) => `Synthetic phrase ${index}, `),
      "Same phrase, ".repeat(6),
      "Same phrase， ".repeat(6),
      "same phrase, ".repeat(6),
      "Same phrase,  ".repeat(6),
    ].join("");
    expect(compactRepetition(original)).toBe(original);
  });

  it("counts astral Unicode code points and retains complete emoji units", () => {
    expect(compactRepetition("🙂".repeat(119))).toBe("🙂".repeat(119));
    expect(compactRepetition("🙂".repeat(120))).toBe("🙂 ×120");
    expect(compactRepetition("👩🏽‍🚀".repeat(30))).toBe("👩🏽‍🚀 ×30");
    expect(compactRepetition("啊".repeat(120))).toBe("啊 ×120");
  });

  it("retains a partial unit after the exact whole run", () => {
    const original = `${"안녕하세요".repeat(24)}안녕`;
    expect(compactRepetition(original)).toBe("안녕하세요 ×24안녕");
  });

  it("folds independent runs in one text without joining them", () => {
    const original = `${"First phrase, ".repeat(20)}Break. ${"第二个短语，".repeat(24)}End.`;
    expect(compactRepetition(original)).toBe("First phrase, ×20 Break. 第二个短语， ×24End.");
  });

  it("keeps an identical delimiter from the preceding text outside the repeated phrase", () => {
    expect(compactRepetition(`Prefix,${"hello, ".repeat(20)}Suffix`)).toBe("Prefix,hello, ×20 Suffix");
    expect(compactRepetition("「短语」".repeat(30))).toBe("「短语」 ×30");
  });

  it("retains a partial prefix and uses the normally ordered delimited phrase", () => {
    expect(compactRepetition(`词，${"合成词，".repeat(30)}`)).toBe("词，合成词， ×30");
    expect(compactRepetition(`词，${"合成词，".repeat(30)}合成`)).toBe("词，合成词， ×30合成");
  });

  it("retains whitespace-only text", () => {
    const original = " \t\n".repeat(100);
    expect(compactRepetition(original)).toBe(original);
  });

  it("handles a 64 KiB periodic input in one bounded projection", () => {
    const original = "abcdefg ".repeat(8_192);
    expect(original.length).toBe(65_536);
    expect(compactRepetition(original)).toBe("abcdefg ×8192 ");
  });

  it("retains 64 KiB of overlapping multilingual phrases with differing Unicode text", () => {
    const encoder = new TextEncoder();
    const pieces: string[] = [];
    let bytes = 0;
    for (let index = 0; ; index += 1) {
      const phrase = `中한🙂${index.toString(36)} `;
      const phraseBytes = encoder.encode(phrase).length;
      if (bytes + phraseBytes > 65_536) break;
      pieces.push(phrase);
      bytes += phraseBytes;
    }
    const original = pieces.join("") + "x".repeat(65_536 - bytes);
    expect(encoder.encode(original)).toHaveLength(65_536);
    expect(compactRepetition(original)).toBe(original);
  });
});
