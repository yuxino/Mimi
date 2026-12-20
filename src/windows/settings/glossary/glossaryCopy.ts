import { effectiveUiLanguage, type ResolvedUiLanguage } from "../../../lib/i18n";

export interface GlossaryCopy {
  pageHelp: string;
  enableAll: string;
  enableAllHelp: string;
  recentContextLabel: string;
  recentContextHelp: string;
  activeCount: (terms: number, sets: number) => string;
  supportFullLive: (name: string) => string;
  supportTermsLive: (name: string) => string;
  supportContextLive: (name: string) => string;
  supportFullReconnect: (name: string) => string;
  supportTermsReconnect: (name: string) => string;
  supportOriginalOnly: string;
  supportNoProfile: string;
  supportUnsupported: (name: string) => string;
  openModels: string;
  setsTitle: string;
  newSet: string;
  defaultSetName: (index: number) => string;
  copyName: (name: string) => string;
  emptyTitle: string;
  emptyDescription: string;
  emptyCreateAction: string;
  emptyImportAction: string;
  emptySamplePair1: [string, string];
  emptySamplePair2: [string, string];
  emptySampleConnector: [string, string];
  setEnabledLabel: string;
  setEnabledShort: string;
  renameSet: string;
  duplicateSet: string;
  deleteSet: string;
  deleteSetConfirm: (name: string) => string;
  contextTitle: string;
  contextHelp: string;
  contextPlaceholder: string;
  contextUnsaved: string;
  saveContext: string;
  termsTitle: string;
  sourcePlaceholder: string;
  targetPlaceholder: string;
  addTerm: string;
  updateExistingTerm: string;
  duplicateSourceHint: (target: string) => string;
  duplicateSourceError: string;
  searchPlaceholder: string;
  noSearchResults: string;
  noTermsHint: string;
  termEnabledLabel: (source: string) => string;
  editTerm: (source: string) => string;
  deleteTerm: (source: string) => string;
  saveEdit: string;
  cancelEdit: string;
  overriddenBadge: string;
  overriddenHelp: string;
  truncatedBadge: string;
  willUpdateBadge: string;
  sourceColumn: string;
  targetColumn: string;
  testMatchLabel: string;
  testMatchPlaceholder: string;
  testMatchNoHits: string;
  testMatchHits: (count: number) => string;
  importBadgeAdd: string;
  importBadgeUpdate: string;
  importBadgeSkip: string;
  importBadgeOverflow: string;
  importMoreItems: (count: number) => string;
  importContextDetected: string;
  importAction: string;
  exportAction: string;
  copyJsonAction: string;
  copiedToast: string;
  exportedToast: string;
  savedLiveToast: string;
  savedReconnectToast: string;
  saveFailedToast: string;
  loadFailed: string;
  retryLoad: string;
  setLimitReached: (limit: number) => string;
  entryLimitReached: (limit: number) => string;
  termTooLong: (limit: number) => string;
  contextTooLong: (limit: number) => string;
  invalidControlChars: string;
  importDialogTitle: string;
  importDialogHint: string;
  importPlaceholder: string;
  importPickFile: string;
  importDropzoneTitle: string;
  importDropzoneOr: string;
  importSourceEdit: string;
  importSourceDone: string;
  importSourceClear: string;
  importFormatJson: string;
  importFormatCsv: string;
  importFormatText: string;
  importNoValidEntries: string;
  importConflictLabel: string;
  importConflictOverwrite: string;
  importConflictSkip: string;
  importIncludeContext: string;
  importPreviewSummary: (total: number, added: number, updated: number, skipped: number) => string;
  importPreviewEmpty: string;
  importConfirm: (count: number) => string;
  importedToast: (added: number, updated: number) => string;
  cancel: string;
  moreActions: string;
}

const EN: GlossaryCopy = {
  pageHelp: "Define preferred translations for names, jargon, and background context so subtitles stay accurate and consistent.",
  enableAll: "Use custom glossaries",
  enableAllHelp: "When turned off, translation ignores all custom terms and context without deleting your lists.",
  recentContextLabel: "Use recent subtitles as context",
  recentContextHelp: "Sends the last few confirmed subtitle lines to OpenAI-compatible models to keep names, pronouns, and implied subjects consistent.",
  activeCount: (terms, sets) => `${terms} active terms · ${sets} enabled`,
  supportFullLive: (name) => `${name} supports glossary terms and context. Changes apply immediately.`,
  supportTermsLive: (name) => `${name} supports glossary terms (context notes are ignored by this model). Changes apply immediately.`,
  supportContextLive: (name) => `${name} supports background context only (inline glossary terms are not supported). Changes apply immediately.`,
  supportFullReconnect: (name) => `${name} supports glossary terms and context. Restart subtitles to apply changes to an active session.`,
  supportTermsReconnect: (name) => `${name} supports glossary terms. Restart subtitles to apply changes to an active session.`,
  supportOriginalOnly: "Original-only mode is active. Select a translation target language to apply glossaries.",
  supportNoProfile: "No translation service configured yet. Add an OpenAI-compatible model, Qwen-MT, DeepL, xAI Grok, or OpenRouter in Models & Services.",
  supportUnsupported: (name) => `${name} does not support custom glossaries. Switch to an OpenAI-compatible model, Qwen-MT, DeepL, xAI Grok, or OpenRouter to use them.`,
  openModels: "Models & Services",
  setsTitle: "Glossary lists",
  newSet: "New glossary",
  defaultSetName: (index) => index === 1 ? "Default glossary" : `Glossary ${index}`,
  copyName: (name) => `${name} copy`,
  emptyTitle: "No custom glossaries yet",
  emptyDescription: "Add names, terminology, or livestream context so Mimi translates them consistently—no external files or bridge required.",
  emptyCreateAction: "Create first glossary",
  emptyImportAction: "Import JSON / CSV / text",
  emptySamplePair1: ["さくらみこ", "Sakura Miko"],
  emptySamplePair2: ["配信", "livestream"],
  emptySampleConnector: [" の ", " "],
  setEnabledLabel: "Enable this glossary",
  setEnabledShort: "Active",
  renameSet: "Rename",
  duplicateSet: "Duplicate",
  deleteSet: "Delete",
  deleteSetConfirm: (name) => `Delete "${name}" and all of its terms?`,
  contextTitle: "Context & style notes",
  contextHelp: "Optional background details such as speaker names, stream topic, or preferred tone.",
  contextPlaceholder: "e.g. Japanese gaming livestream. Keep casual tone, preserve nicknames and gaming slang.",
  contextUnsaved: "Unsaved",
  saveContext: "Save notes",
  termsTitle: "Terms",
  sourcePlaceholder: "Source (e.g. さくらみこ)",
  targetPlaceholder: "Translation (e.g. Sakura Miko)",
  addTerm: "Add",
  updateExistingTerm: "Update",
  duplicateSourceHint: (target) => `Already mapped to "${target}" — submitting will update it.`,
  duplicateSourceError: "Another entry in this glossary already uses this source term.",
  searchPlaceholder: "Filter terms…",
  noSearchResults: "No matching terms.",
  noTermsHint: "Add your first term above, or import a JSON/CSV list.",
  termEnabledLabel: (source) => `Enable term ${source}`,
  editTerm: (source) => `Edit ${source}`,
  deleteTerm: (source) => `Delete ${source}`,
  saveEdit: "Save",
  cancelEdit: "Cancel",
  overriddenBadge: "Overridden",
  overriddenHelp: "An earlier enabled glossary already defines this source term and takes precedence.",
  truncatedBadge: "Over limit",
  willUpdateBadge: "Will update",
  sourceColumn: "Source",
  targetColumn: "Translation",
  testMatchLabel: "Test highlight",
  testMatchPlaceholder: "Type a sample line to preview glossary hits…",
  testMatchNoHits: "No active glossary terms matched in this line.",
  testMatchHits: (count) => `${count} matched`,
  importBadgeAdd: "New",
  importBadgeUpdate: "Update",
  importBadgeSkip: "Skip",
  importBadgeOverflow: "Limit",
  importMoreItems: (count) => `+${count} more terms`,
  importContextDetected: "Context included",
  importAction: "Import",
  exportAction: "Export JSON",
  copyJsonAction: "Copy JSON",
  copiedToast: "Glossary JSON copied.",
  exportedToast: "Glossary JSON downloaded.",
  savedLiveToast: "Glossary saved and applied.",
  savedReconnectToast: "Glossary saved. Restart subtitles for this service to pick up changes.",
  saveFailedToast: "Could not save glossary changes.",
  loadFailed: "Custom glossaries could not be loaded. Check glossaries.json before saving.",
  retryLoad: "Retry",
  setLimitReached: (limit) => `You can create up to ${limit} glossaries.`,
  entryLimitReached: (limit) => `Each glossary holds up to ${limit} terms.`,
  termTooLong: (limit) => `Terms must be ${limit} characters or fewer.`,
  contextTooLong: (limit) => `Context notes must be ${limit} characters or fewer.`,
  invalidControlChars: "Control characters are not allowed.",
  importDialogTitle: "Import terms",
  importDialogHint: "Supports JSON, CSV, TSV, or one source → target pair per line.",
  importPlaceholder: '{"さくらみこ": "Sakura Miko"}\n配信 -> livestream',
  importPickFile: "Choose file",
  importDropzoneTitle: "Drop .json, .csv, or .txt file here",
  importDropzoneOr: "or paste terms below",
  importSourceEdit: "Edit source",
  importSourceDone: "Hide source",
  importSourceClear: "Clear",
  importFormatJson: "JSON",
  importFormatCsv: "CSV / TSV",
  importFormatText: "Text list",
  importNoValidEntries: "No valid terms detected. Check JSON syntax or use one source → target pair per line.",
  importConflictLabel: "When a source term already exists",
  importConflictOverwrite: "Update translation",
  importConflictSkip: "Keep existing",
  importIncludeContext: "Also import background context from JSON",
  importPreviewSummary: (total, added, updated, skipped) =>
    `${total} parsed · ${added} new · ${updated} updated${skipped > 0 ? ` · ${skipped} skipped` : ""}`,
  importPreviewEmpty: "Paste terms or choose a file to preview.",
  importConfirm: (count) => `Import ${count}`,
  importedToast: (added, updated) =>
    added > 0 && updated > 0
      ? `Imported ${added} new and updated ${updated} terms.`
      : updated > 0
        ? `Updated ${updated} terms.`
        : `Imported ${added} terms.`,
  cancel: "Cancel",
  moreActions: "More actions",
};

const ZH: GlossaryCopy = {
  pageHelp: "为人名、专有名词指定译法，并补充场景背景说明，让实时字幕始终准确一致。",
  enableAll: "启用自定义词库",
  enableAllHelp: "关闭后翻译会暂时忽略所有自定义词条与背景说明，不会删除已保存内容。",
  recentContextLabel: "近期字幕上下文",
  recentContextHelp: "向 OpenAI 兼容模型附带最近几句已确认字幕，保持人名、代词与省略主语的连贯性。",
  activeCount: (terms, sets) => `${terms} 条生效 · ${sets} 个词库`,
  supportFullLive: (name) => `当前配置（${name}）支持术语表与背景上下文，修改后即时生效。`,
  supportTermsLive: (name) => `当前配置（${name}）支持术语表（该模型忽略背景上下文），修改后即时生效。`,
  supportContextLive: (name) => `当前配置（${name}）支持背景上下文（不支持内联术语表），修改后即时生效。`,
  supportFullReconnect: (name) => `当前配置（${name}）支持术语表与背景上下文，运行中修改需重新开始字幕生效。`,
  supportTermsReconnect: (name) => `当前配置（${name}）支持术语表，运行中修改需重新开始字幕生效。`,
  supportOriginalOnly: "当前处于仅显示原文模式，选择翻译目标语言后词库才会参与翻译。",
  supportNoProfile: "尚未配置翻译服务，可在「模型与服务」中添加 OpenAI 兼容、Qwen-MT、DeepL、xAI Grok 或 OpenRouter 等服务。",
  supportUnsupported: (name) => `当前配置（${name}）暂不支持自定义词库，可切换至 OpenAI 兼容、Qwen-MT、DeepL、xAI Grok 或 OpenRouter 等服务。`,
  openModels: "模型与服务",
  setsTitle: "词库分组",
  newSet: "新建词库",
  defaultSetName: (index) => index === 1 ? "默认词库" : `词库 ${index}`,
  copyName: (name) => `${name} 副本`,
  emptyTitle: "还没有自定义词库",
  emptyDescription: "直接在应用内维护人名、专有名词和直播背景说明，无需外部文件或桥接脚本。",
  emptyCreateAction: "创建首个词库",
  emptyImportAction: "导入 JSON / CSV / 文本",
  emptySamplePair1: ["さくらみこ", "樱巫女"],
  emptySamplePair2: ["配信", "直播"],
  emptySampleConnector: [" の ", " 的 "],
  setEnabledLabel: "启用此词库",
  setEnabledShort: "启用",
  renameSet: "重命名",
  duplicateSet: "复制词库",
  deleteSet: "删除词库",
  deleteSetConfirm: (name) => `确定删除“${name}”及其全部词条吗？`,
  contextTitle: "场景与上下文说明",
  contextHelp: "可选，用于描述直播主题、人物关系、口吻风格等背景信息。",
  contextPlaceholder: "例如：日语游戏直播，主播名叫〇〇，语气轻松口语化，保留常见简称与弹幕梗。",
  contextUnsaved: "未保存",
  saveContext: "保存说明",
  termsTitle: "术语映射",
  sourcePlaceholder: "原文（如 さくらみこ）",
  targetPlaceholder: "译法（如 樱巫女）",
  addTerm: "添加",
  updateExistingTerm: "更新",
  duplicateSourceHint: (target) => `该原文已存在（当前译法：“${target}”），提交将更新译法。`,
  duplicateSourceError: "当前词库中已存在相同的原文词条。",
  searchPlaceholder: "筛选词条…",
  noSearchResults: "没有匹配的词条。",
  noTermsHint: "在上方输入原文和译法按回车即可连续添加，或直接批量导入。",
  termEnabledLabel: (source) => `启用词条 ${source}`,
  editTerm: (source) => `编辑 ${source}`,
  deleteTerm: (source) => `删除 ${source}`,
  saveEdit: "保存",
  cancelEdit: "取消",
  overriddenBadge: "已被优先词库覆盖",
  overriddenHelp: "排在前面的已启用词库已定义同一原文，翻译时将优先使用前者。",
  truncatedBadge: "超出上限",
  willUpdateBadge: "即将更新",
  sourceColumn: "原文 / 术语",
  targetColumn: "指定译法",
  testMatchLabel: "命中试测",
  testMatchPlaceholder: "输入一句原文测试词库高亮命中（如：さくらみこ今日の配信てぇてぇ）",
  testMatchNoHits: "当前句子未命中已启用的词条。",
  testMatchHits: (count) => `命中 ${count} 处`,
  importBadgeAdd: "新增",
  importBadgeUpdate: "更新",
  importBadgeSkip: "跳过",
  importBadgeOverflow: "超限",
  importMoreItems: (count) => `另有 ${count} 条`,
  importContextDetected: "含背景说明",
  importAction: "批量导入",
  exportAction: "导出 JSON",
  copyJsonAction: "复制 JSON",
  copiedToast: "已复制词库 JSON。",
  exportedToast: "已导出词库 JSON。",
  savedLiveToast: "词库已保存并实时生效。",
  savedReconnectToast: "词库已保存，重新开始字幕后对当前实时服务生效。",
  saveFailedToast: "保存词库失败，请重试。",
  loadFailed: "无法读取词库文件，请检查 glossaries.json 后重试。",
  retryLoad: "重试",
  setLimitReached: (limit) => `最多可创建 ${limit} 个词库。`,
  entryLimitReached: (limit) => `单个词库最多包含 ${limit} 条词条。`,
  termTooLong: (limit) => `词条长度不能超过 ${limit} 个字符。`,
  contextTooLong: (limit) => `上下文说明不能超过 ${limit} 个字符。`,
  invalidControlChars: "不能包含控制字符。",
  importDialogTitle: "批量导入词条",
  importDialogHint: "支持 JSON、CSV、TSV 或每行一条（原文→译文 / 原文=译文）。",
  importPlaceholder: '{"さくらみこ": "樱巫女"}\n配信 -> 直播',
  importPickFile: "选择文件",
  importDropzoneTitle: "拖放 .json / .csv / .txt 文件到此处",
  importDropzoneOr: "或直接粘贴词表内容",
  importSourceEdit: "编辑原文",
  importSourceDone: "收起原文",
  importSourceClear: "清空",
  importFormatJson: "JSON",
  importFormatCsv: "CSV / TSV",
  importFormatText: "文本词表",
  importNoValidEntries: "未能识别有效词条，请检查 JSON 语法或每行使用 原文 → 译文 格式。",
  importConflictLabel: "遇到同名原文时",
  importConflictOverwrite: "更新为新译法",
  importConflictSkip: "保留已有译法",
  importIncludeContext: "同时导入 JSON 中的背景上下文说明",
  importPreviewSummary: (total, added, updated, skipped) =>
    `已识别 ${total} 条 · 新增 ${added} · 更新 ${updated}${skipped > 0 ? ` · 跳过 ${skipped}` : ""}`,
  importPreviewEmpty: "粘贴词条内容或选择文件以预览导入结果。",
  importConfirm: (count) => `导入 ${count} 条`,
  importedToast: (added, updated) =>
    added > 0 && updated > 0
      ? `已导入 ${added} 条新词条，更新 ${updated} 条。`
      : updated > 0
        ? `已更新 ${updated} 条词条。`
        : `已导入 ${added} 条新词条。`,
  cancel: "取消",
  moreActions: "更多操作",
};

const ZH_TW: GlossaryCopy = {
  ...ZH,
  pageHelp: "為人名、專有名詞指定譯法並補充場景背景說明，讓即時字幕始終準確一致。",
  enableAll: "啟用自訂詞庫",
  enableAllHelp: "關閉後翻譯會暫時忽略所有自訂詞條與背景說明，不會刪除已儲存內容。",
  recentContextLabel: "近期字幕上下文",
  recentContextHelp: "向 OpenAI 相容模型附帶最近幾句已確認字幕，保持人名、代詞與省略主語連貫。",
  activeCount: (terms, sets) => `${terms} 條生效 · ${sets} 個詞庫`,
  supportFullLive: (name) => `目前設定（${name}）支援術語表與背景上下文，修改後即時生效。`,
  supportTermsLive: (name) => `目前設定（${name}）支援術語表（此模型忽略背景上下文），修改後即時生效。`,
  supportContextLive: (name) => `目前設定（${name}）僅支援背景上下文（不支援內聯術語表），修改後即時生效。`,
  supportFullReconnect: (name) => `目前設定（${name}）支援術語表與背景上下文，執行中修改需重新開始字幕生效。`,
  supportTermsReconnect: (name) => `目前設定（${name}）支援術語表，執行中修改需重新開始字幕生效。`,
  supportOriginalOnly: "目前為僅顯示原文模式，選擇翻譯目標語言後詞庫才會套用。",
  supportNoProfile: "尚未設定翻譯服務，可在「模型與服務」中新增 OpenAI 相容、Qwen-MT、DeepL、xAI Grok 或 OpenRouter 等服務。",
  supportUnsupported: (name) => `目前設定（${name}）暫不支援自訂詞庫，可切換至 OpenAI 相容、Qwen-MT、DeepL、xAI Grok 或 OpenRouter 等服務。`,
  openModels: "模型與服務",
  setsTitle: "詞庫分組",
  newSet: "新增詞庫",
  defaultSetName: (index) => index === 1 ? "預設詞庫" : `詞庫 ${index}`,
  emptyTitle: "還沒有自訂詞庫",
  emptyDescription: "直接在應用程式內管理人名、專有名詞與直播背景說明，無需外部檔案或橋接腳本。",
  emptyCreateAction: "建立首個詞庫",
  emptyImportAction: "匯入 JSON / CSV / 文字",
  emptySamplePair1: ["さくらみこ", "櫻巫女"],
  emptySamplePair2: ["配信", "直播"],
  emptySampleConnector: [" の ", " 的 "],
  setEnabledLabel: "啟用此詞庫",
  setEnabledShort: "啟用",
  renameSet: "重新命名",
  duplicateSet: "複製詞庫",
  deleteSet: "刪除詞庫",
  deleteSetConfirm: (name) => `確定刪除「${name}」及其全部詞條嗎？`,
  contextTitle: "場景與上下文說明",
  contextHelp: "選填，用於描述直播主題、人物關係或語氣風格。",
  contextPlaceholder: "例如：日語遊戲直播，主播名為〇〇，語氣輕鬆口語化。",
  contextUnsaved: "未儲存",
  saveContext: "儲存說明",
  termsTitle: "術語對照",
  sourcePlaceholder: "原文（如 さくらみこ）",
  targetPlaceholder: "譯法（如 櫻巫女）",
  addTerm: "新增",
  duplicateSourceHint: (target) => `此原文已存在（目前譯法：「${target}」），送出將更新譯法。`,
  duplicateSourceError: "目前詞庫中已存在相同的原文詞條。",
  searchPlaceholder: "篩選詞條…",
  noSearchResults: "沒有符合的詞條。",
  noTermsHint: "在上方輸入原文與譯法按 Enter 即可連續新增，或直接批次匯入。",
  termEnabledLabel: (source) => `啟用詞條 ${source}`,
  editTerm: (source) => `編輯 ${source}`,
  deleteTerm: (source) => `刪除 ${source}`,
  saveEdit: "儲存",
  overriddenBadge: "已被優先詞庫覆蓋",
  overriddenHelp: "排在前面的已啟用詞庫已定義相同原文，翻譯時將優先使用前者。",
  truncatedBadge: "超出上限",
  willUpdateBadge: "即將更新",
  sourceColumn: "原文 / 術語",
  targetColumn: "指定譯法",
  testMatchLabel: "命中測試",
  testMatchPlaceholder: "輸入一句原文測試詞庫高亮命中…",
  testMatchNoHits: "目前句子未命中已啟用的詞條。",
  testMatchHits: (count) => `命中 ${count} 處`,
  importBadgeAdd: "新增",
  importBadgeUpdate: "更新",
  importBadgeSkip: "略過",
  importBadgeOverflow: "超限",
  importMoreItems: (count) => `另有 ${count} 條`,
  importContextDetected: "含背景說明",
  importAction: "批次匯入",
  exportAction: "匯出 JSON",
  copyJsonAction: "複製 JSON",
  copiedToast: "已複製詞庫 JSON。",
  exportedToast: "已匯出詞庫 JSON。",
  savedLiveToast: "詞庫已儲存並即時生效。",
  savedReconnectToast: "詞庫已儲存，重新開始字幕後套用至目前即時服務。",
  saveFailedToast: "儲存詞庫失敗，請重試。",
  loadFailed: "無法讀取詞庫檔案，請檢查 glossaries.json 後重試。",
  retryLoad: "重試",
  setLimitReached: (limit) => `最多可建立 ${limit} 個詞庫。`,
  entryLimitReached: (limit) => `單一詞庫最多包含 ${limit} 條詞條。`,
  termTooLong: (limit) => `詞條長度不可超過 ${limit} 個字元。`,
  contextTooLong: (limit) => `上下文說明不可超過 ${limit} 個字元。`,
  invalidControlChars: "不可包含控制字元。",
  importDialogTitle: "批次匯入詞條",
  importDialogHint: "支援 JSON、CSV、TSV 或每行一組（原文→譯文 / 原文=譯文）。",
  importPlaceholder: '{"さくらみこ": "櫻巫女"}\n配信 -> 直播',
  importPickFile: "選擇檔案",
  importDropzoneTitle: "拖放 .json / .csv / .txt 檔案至此",
  importDropzoneOr: "或直接貼上詞表內容",
  importSourceEdit: "編輯原文",
  importSourceDone: "收起原文",
  importSourceClear: "清空",
  importFormatJson: "JSON",
  importFormatCsv: "CSV / TSV",
  importFormatText: "文字詞表",
  importNoValidEntries: "未能識別有效詞條，請檢查 JSON 語法或每行使用 原文 → 譯文 格式。",
  importConflictLabel: "遇到重複原文時",
  importConflictOverwrite: "更新為新譯法",
  importConflictSkip: "保留現有譯法",
  importIncludeContext: "同時匯入 JSON 中的背景上下文說明",
  importPreviewSummary: (total, added, updated, skipped) =>
    `已識別 ${total} 條 · 新增 ${added} · 更新 ${updated}${skipped > 0 ? ` · 略過 ${skipped}` : ""}`,
  importPreviewEmpty: "貼上詞條內容或選擇檔案以預覽匯入結果。",
  importConfirm: (count) => `匯入 ${count} 條`,
  importedToast: (added, updated) =>
    added > 0 && updated > 0
      ? `已匯入 ${added} 條新詞條，更新 ${updated} 條。`
      : updated > 0
        ? `已更新 ${updated} 條詞條。`
        : `已匯入 ${added} 條新詞條。`,
  moreActions: "更多操作",
};

const JA: GlossaryCopy = {
  ...EN,
  pageHelp: "人名や専門用語の訳語と背景コンテキストを設定し、字幕の一貫性と精度を高めます。",
  enableAll: "カスタム用語集を使用",
  enableAllHelp: "オフにすると用語集を削除せずに一時的に翻訳への適用を停止します。",
  recentContextLabel: "直近の字幕をコンテキストに含める",
  recentContextHelp: "OpenAI 互換モデルへ直近の確定字幕を送り、人名・代名詞・主語省略の一貫性を保ちます。",
  activeCount: (terms, sets) => `有効な用語 ${terms} 件・${sets} 件の用語集が有効`,
  supportFullLive: (name) => `${name} は用語集とコンテキストに対応しています。変更は即時に反映されます。`,
  supportTermsLive: (name) => `${name} は用語集に対応しています（コンテキストは対象外）。変更は即時に反映されます。`,
  supportContextLive: (name) => `${name} は背景コンテキストのみ対応しています。変更は即時に反映されます。`,
  supportFullReconnect: (name) => `${name} は用語集とコンテキストに対応しています。実行中の字幕へ反映するには再開始してください。`,
  supportTermsReconnect: (name) => `${name} は用語集に対応しています。実行中の字幕へ反映するには再開始してください。`,
  supportOriginalOnly: "原文のみ表示中です。翻訳先の言語を選択すると用語集が適用されます。",
  supportNoProfile: "翻訳サービスが未設定です。「モデルとサービス」から OpenAI 互換、Qwen-MT、DeepL、xAI Grok、OpenRouter 等を追加してください。",
  supportUnsupported: (name) => `${name} はカスタム用語集に対応していません。OpenAI 互換、Qwen-MT、DeepL、xAI Grok、OpenRouter 等へ切り替えてください。`,
  openModels: "モデルとサービス",
  setsTitle: "用語集リスト",
  newSet: "新規用語集",
  defaultSetName: (index) => index === 1 ? "デフォルト用語集" : `用語集 ${index}`,
  copyName: (name) => `${name} のコピー`,
  emptyTitle: "カスタム用語集はまだありません",
  emptyDescription: "人名や配信の背景情報をアプリ内で直接管理できます。外部ファイルやブリッジは不要です。",
  emptyCreateAction: "最初の用語集を作成",
  emptyImportAction: "JSON / CSV / テキストをインポート",
  emptySamplePair1: ["Sakura Miko", "さくらみこ"],
  emptySamplePair2: ["livestream", "配信"],
  emptySampleConnector: [" ", " の "],
  setEnabledLabel: "この用語集を有効にする",
  setEnabledShort: "有効",
  renameSet: "名前を変更",
  duplicateSet: "複製",
  deleteSet: "削除",
  deleteSetConfirm: (name) => `「${name}」と含まれる用語をすべて削除しますか？`,
  contextTitle: "コンテキスト・文体メモ",
  contextHelp: "配信テーマ、登場人物、口調などの背景情報（任意）。",
  contextPlaceholder: "例：ゲーム実況配信。カジュアルな口調を保ち、配信者の愛称やゲーム用語をそのまま活かす。",
  contextUnsaved: "未保存",
  saveContext: "メモを保存",
  termsTitle: "用語一覧",
  sourcePlaceholder: "原文（例：さくらみこ）",
  targetPlaceholder: "訳語（例：Sakura Miko）",
  addTerm: "追加",
  updateExistingTerm: "更新",
  duplicateSourceHint: (target) => `すでに「${target}」で登録済みです。確定すると上書き更新します。`,
  duplicateSourceError: "この用語集には同じ原文の用語がすでに存在します。",
  searchPlaceholder: "用語を検索…",
  noSearchResults: "一致する用語がありません。",
  noTermsHint: "上の入力欄から Enter キーで連続登録、または一括インポートできます。",
  saveEdit: "保存",
  cancelEdit: "キャンセル",
  overriddenBadge: "優先用語集で上書き",
  overriddenHelp: "上位の有効な用語集に同じ原文があるため、そちらが優先されます。",
  truncatedBadge: "上限超過",
  willUpdateBadge: "更新予定",
  sourceColumn: "原文",
  targetColumn: "訳語",
  testMatchLabel: "一致テスト",
  testMatchPlaceholder: "例文を入力して用語のハイライトを確認…",
  testMatchNoHits: "有効な用語は一致しませんでした。",
  testMatchHits: (count) => `${count} 件一致`,
  importBadgeAdd: "新規",
  importBadgeUpdate: "更新",
  importBadgeSkip: "スキップ",
  importBadgeOverflow: "上限",
  importMoreItems: (count) => `ほか ${count} 件`,
  importContextDetected: "コンテキスト含む",
  importAction: "インポート",
  exportAction: "JSON を書き出し",
  copyJsonAction: "JSON をコピー",
  copiedToast: "用語集の JSON をコピーしました。",
  exportedToast: "用語集の JSON を保存しました。",
  savedLiveToast: "用語集を保存し即時反映しました。",
  savedReconnectToast: "用語集を保存しました。字幕を再開始すると反映されます。",
  saveFailedToast: "用語集の保存に失敗しました。",
  loadFailed: "用語集を読み込めませんでした。glossaries.json を確認してください。",
  retryLoad: "再試行",
  importDialogTitle: "用語をインポート",
  importPickFile: "ファイルを選択",
  importDropzoneTitle: ".json / .csv / .txt ファイルをドロップ",
  importDropzoneOr: "または直接テキストを貼り付け",
  importSourceEdit: "元テキストを編集",
  importSourceDone: "元テキストを隠す",
  importSourceClear: "クリア",
  importFormatJson: "JSON",
  importFormatCsv: "CSV / TSV",
  importFormatText: "テキスト",
  importNoValidEntries: "有効な用語が見つかりません。JSON 形式または「原文 → 訳語」の形式を確認してください。",
  importConflictLabel: "同じ原文がある場合",
  importConflictOverwrite: "訳語を更新",
  importConflictSkip: "既存の訳語を維持",
  importIncludeContext: "JSON 内のコンテキストも取り込む",
  importConfirm: (count) => `${count} 件をインポート`,
  cancel: "キャンセル",
  moreActions: "その他の操作",
};

const KO: GlossaryCopy = {
  ...EN,
  pageHelp: "인명, 전문 용어 번역과 배경 컨텍스트를 지정해 자막 정확도와 일관성을 높입니다.",
  enableAll: "사용자 지정 용어집 사용",
  recentContextLabel: "최근 자막을 컨텍스트로 포함",
  openModels: "모델 및 서비스",
  setsTitle: "용어집 목록",
  newSet: "새 용어집",
  defaultSetName: (index) => index === 1 ? "기본 용어집" : `용어집 ${index}`,
  emptyTitle: "사용자 지정 용어집이 없습니다",
  emptyCreateAction: "첫 용어집 만들기",
  emptyImportAction: "JSON / CSV / 텍스트 가져오기",
  contextTitle: "컨텍스트 및 스타일 메모",
  saveContext: "메모 저장",
  termsTitle: "용어",
  addTerm: "추가",
  updateExistingTerm: "업데이트",
  importAction: "가져오기",
  exportAction: "JSON 내보내기",
  copyJsonAction: "JSON 복사",
  saveEdit: "저장",
  cancelEdit: "취소",
  cancel: "취소",
};

const COPY: Record<ResolvedUiLanguage, GlossaryCopy> = {
  zh: ZH,
  "zh-TW": ZH_TW,
  en: EN,
  ja: JA,
  ko: KO,
  de: {
    ...EN,
    enableAll: "Benutzerdefinierte Glossare verwenden",
    recentContextLabel: "Aktuelle Untertitel als Kontext verwenden",
    openModels: "Modelle & Dienste",
    setsTitle: "Glossarlisten",
    newSet: "Neues Glossar",
    contextTitle: "Kontext & Stilhinweise",
    termsTitle: "Begriffe",
    addTerm: "Hinzufügen",
    importAction: "Importieren",
    exportAction: "JSON exportieren",
    cancel: "Abbrechen",
  },
  fr: {
    ...EN,
    enableAll: "Utiliser les glossaires personnalisés",
    recentContextLabel: "Utiliser les sous-titres récents comme contexte",
    openModels: "Modèles et services",
    setsTitle: "Listes de glossaire",
    newSet: "Nouveau glossaire",
    contextTitle: "Contexte et notes de style",
    termsTitle: "Termes",
    addTerm: "Ajouter",
    importAction: "Importer",
    exportAction: "Exporter JSON",
    cancel: "Annuler",
  },
  th: {
    ...EN,
    enableAll: "ใช้พจนานุกรมคำศัพท์แบบกำหนดเอง",
    recentContextLabel: "ใช้คำบรรยายล่าสุดเป็นบริบท",
    openModels: "โมเดลและบริการ",
    newSet: "สร้างชุดคำศัพท์",
    termsTitle: "คำศัพท์",
    addTerm: "เพิ่ม",
    importAction: "นำเข้า",
    exportAction: "ส่งออก JSON",
    cancel: "ยกเลิก",
  },
  ru: {
    ...EN,
    enableAll: "Использовать пользовательские глоссарии",
    recentContextLabel: "Использовать недавние субтитры как контекст",
    openModels: "Модели и сервисы",
    setsTitle: "Списки глоссариев",
    newSet: "Новый глоссарий",
    contextTitle: "Контекст и стиль",
    termsTitle: "Термины",
    addTerm: "Добавить",
    importAction: "Импорт",
    exportAction: "Экспорт JSON",
    cancel: "Отмена",
  },
  es: {
    ...EN,
    enableAll: "Usar glosarios personalizados",
    recentContextLabel: "Usar subtítulos recientes como contexto",
    openModels: "Modelos y servicios",
    setsTitle: "Listas de glosario",
    newSet: "Nuevo glosario",
    contextTitle: "Contexto y notas de estilo",
    termsTitle: "Términos",
    addTerm: "Añadir",
    importAction: "Importar",
    exportAction: "Exportar JSON",
    cancel: "Cancelar",
  },
  "pt-BR": {
    ...EN,
    enableAll: "Usar glossários personalizados",
    recentContextLabel: "Usar legendas recentes como contexto",
    openModels: "Modelos e serviços",
    setsTitle: "Listas de glossário",
    newSet: "Novo glossário",
    contextTitle: "Contexto e notas de estilo",
    termsTitle: "Termos",
    addTerm: "Adicionar",
    importAction: "Importar",
    exportAction: "Exportar JSON",
    cancel: "Cancelar",
  },
  it: {
    ...EN,
    enableAll: "Usa glossari personalizzati",
    recentContextLabel: "Usa i sottotitoli recenti come contesto",
    openModels: "Modelli e servizi",
    setsTitle: "Elenchi glossario",
    newSet: "Nuovo glossario",
    contextTitle: "Contesto e note di stile",
    termsTitle: "Termini",
    addTerm: "Aggiungi",
    importAction: "Importa",
    exportAction: "Esporta JSON",
    cancel: "Annulla",
  },
  vi: {
    ...EN,
    enableAll: "Dùng bộ thuật ngữ tùy chỉnh",
    recentContextLabel: "Dùng phụ đề gần đây làm ngữ cảnh",
    openModels: "Mô hình & Dịch vụ",
    setsTitle: "Danh sách thuật ngữ",
    newSet: "Tạo bộ thuật ngữ",
    contextTitle: "Ngữ cảnh & ghi chú phong cách",
    termsTitle: "Thuật ngữ",
    addTerm: "Thêm",
    importAction: "Nhập",
    exportAction: "Xuất JSON",
    cancel: "Hủy",
  },
  id: {
    ...EN,
    enableAll: "Gunakan glosarium kustom",
    recentContextLabel: "Gunakan takarir terbaru sebagai konteks",
    openModels: "Model & Layanan",
    setsTitle: "Daftar glosarium",
    newSet: "Glosarium baru",
    contextTitle: "Konteks & catatan gaya",
    termsTitle: "Istilah",
    addTerm: "Tambah",
    importAction: "Impor",
    exportAction: "Ekspor JSON",
    cancel: "Batal",
  },
  tr: {
    ...EN,
    enableAll: "Özel sözlükleri kullan",
    recentContextLabel: "Son altyazıları bağlam olarak kullan",
    openModels: "Modeller ve Hizmetler",
    setsTitle: "Sözlük listeleri",
    newSet: "Yeni sözlük",
    contextTitle: "Bağlam ve stil notları",
    termsTitle: "Terimler",
    addTerm: "Ekle",
    importAction: "İçe aktar",
    exportAction: "JSON dışa aktar",
    cancel: "İptal",
  },
  pl: {
    ...EN,
    enableAll: "Używaj własnych słowników",
    recentContextLabel: "Użyj ostatnich napisów jako kontekstu",
    openModels: "Modele i usługi",
    setsTitle: "Listy słowników",
    newSet: "Nowy słownik",
    contextTitle: "Kontekst i styl",
    termsTitle: "Terminy",
    addTerm: "Dodaj",
    importAction: "Importuj",
    exportAction: "Eksportuj JSON",
    cancel: "Anuluj",
  },
  nl: {
    ...EN,
    enableAll: "Aangepaste woordenlijsten gebruiken",
    recentContextLabel: "Recente ondertitels als context gebruiken",
    openModels: "Modellen en diensten",
    setsTitle: "Woordenlijsten",
    newSet: "Nieuwe woordenlijst",
    contextTitle: "Context en stijlnotities",
    termsTitle: "Termen",
    addTerm: "Toevoegen",
    importAction: "Importeren",
    exportAction: "JSON exporteren",
    cancel: "Annuleren",
  },
  uk: {
    ...EN,
    enableAll: "Використовувати власні глосарії",
    recentContextLabel: "Використовувати останні субтитри як контекст",
    openModels: "Моделі та сервіси",
    setsTitle: "Списки глосаріїв",
    newSet: "Новий глосарій",
    contextTitle: "Контекст і стиль",
    termsTitle: "Терміни",
    addTerm: "Додати",
    importAction: "Імпорт",
    exportAction: "Експорт JSON",
    cancel: "Скасувати",
  },
};

export function glossaryCopy(): GlossaryCopy {
  return COPY[effectiveUiLanguage()];
}
