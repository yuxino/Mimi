import { beforeEach, expect, it, vi } from "vitest";
import { invoke } from "@tauri-apps/api/core";
import { sessionExport, sessionHistoryDeleteMany, sessionHistoryRename, sessionArchiveAudio, sessionHistoryAudio } from "../../ipc";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn().mockResolvedValue(undefined) }));
beforeEach(() => vi.mocked(invoke).mockClear());

it("sends transcript options with the exact selected session and no recording source", async () => {
  const options = { format: "markdown", content: "translation", includeTimestamps: true } as const;
  await sessionExport("transcript", "saved-A", undefined, options);
  expect(invoke).toHaveBeenCalledExactlyOnceWith("session_export", {
    kind: "transcript", id: "saved-A", audioSource: null, options,
  });
});

it("keeps omitted transcript options compatible with the native defaults", async () => {
  await sessionExport("transcript", { revision: 0 });
  expect(invoke).toHaveBeenCalledExactlyOnceWith("session_export", {
    kind: "transcript", id: null, revision: 0, audioSource: null, options: null,
  });
});

it("pins a current microphone export to the revision shown in the form", async () => {
  await sessionExport("audio", { revision: 17 }, "microphone");
  expect(invoke).toHaveBeenCalledExactlyOnceWith("session_export", {
    kind: "audio", id: null, revision: 17, audioSource: "microphone", options: null,
  });
});

it("keeps a historical microphone export separate from transcript options", async () => {
  await sessionExport("audio", "saved-mic", "microphone");
  expect(invoke).toHaveBeenCalledExactlyOnceWith("session_export", {
    kind: "audio", id: "saved-mic", audioSource: "microphone", options: null,
  });
});

it.each(["Product review", ""])("renames only the selected session with title %j", async title => {
  await sessionHistoryRename("saved-A", title);
  expect(invoke).toHaveBeenCalledExactlyOnceWith("session_history_rename", { id: "saved-A", title });
});

it.each([undefined, "system", "microphone"] as const)("reads current audio with explicit source %s", async source => {
  await sessionArchiveAudio(source);
  expect(invoke).toHaveBeenCalledExactlyOnceWith("session_archive_audio", { audioSource: source ?? null });
});

it("sends the exact session ids for batch deletion", async () => {
  await sessionHistoryDeleteMany(["saved-A", "saved-B"]);
  expect(invoke).toHaveBeenCalledExactlyOnceWith("session_history_delete_many", { ids: ["saved-A", "saved-B"] });
});

it("only sends PCM offset and revision on explicit continuation and replay reads", async () => {
  await sessionHistoryAudio("a", "microphone");
  await sessionHistoryAudio("a", "microphone", { offset: 8_388_608, revision: 0 });
  await sessionArchiveAudio("system", { offset: 0, revision: 4_294_967_295 });
  expect(vi.mocked(invoke).mock.calls).toEqual([
    ["session_history_audio", { id: "a", audioSource: "microphone" }],
    ["session_history_audio", { id: "a", audioSource: "microphone", offset: 8_388_608, revision: 0 }],
    ["session_archive_audio", { audioSource: "system", offset: 0, revision: 4_294_967_295 }],
  ]);
});
