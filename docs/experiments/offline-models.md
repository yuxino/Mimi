# 免费轻量离线模型（实验，未接入 Mimi）

目标：Windows / Android 首次使用无需账户、API Key 或付费接口即可体验英文识别及英译中，同时保持安装包小。此 PR 仅新增独立实验、CI 和可删除的实验缓存，不引入应用依赖、不影响正式包，也不启用遥测。英语之外的语言、设备适配与实时字幕行为尚未验证。

## 候选与实际文件大小

| 模型 | 仅下载（十进制 MB） | 解压后占用（十进制 MB） | 用途 |
|---|---:|---:|---|
| Whisper multilingual tiny Q5_1 | 32.15 | 32.15 | 轻量语音识别 |
| Whisper multilingual base Q5_1 | 59.71 | 59.71 | 较大识别模型 |
| Mozilla en-zh base-memory | 36.75 | 49.91 | 英译中，含两个词表与 shortlist |

tiny + 英译中合计下载 **68.90 MB**，占用 **82.07 MB**（不含运行时）。本次 Linux 测试的 Bergamot WASM npm 压缩包约 1.85 MB，解包后的 WASM 约 5.17 MB；Whisper CLI 与四个动态库合计约 3.86 MB。它们不是 Windows/Android 正式包体积，不能保证那些平台的总安装包一定小于 100 MB。

- Whisper 权重及实现：[whisper.cpp model card](https://huggingface.co/ggerganov/whisper.cpp)、[source](https://github.com/ggml-org/whisper.cpp)。MIT。
- Mozilla 翻译权重：[model registry](https://storage.googleapis.com/moz-fx-translations-data--303e-prod-translations-data/db/models.json)、[training and licensing](https://github.com/mozilla/translations)。模型 MPL-2.0；实验使用 [Bergamot](https://github.com/browsermt/bergamot-translator) MPL-2.0 WASM 版本。正式分发前审核每项许可证、第三方声明及源码提供义务。
- 免费指本地推理不收取模型/API 服务费；下载流量、电量和存储仍由设备承担。初次下载需要联网，之后模型推理不要求网络。

## 第一轮 CPU 实测

Linux x86-64；Whisper 4 线程、禁用 GPU、固定英文、每段重新启动 CLI（含冷加载）。7 段干净音频（LibriSpeech 内部测试小样本同一朗读者的 6 段 + whisper.cpp JFK 例子），另外 2 段增加 10 dB SNR 白噪声。WER 忽略大小写标点但不合并缩写（例如 Mr./Mister），不是代表性大规模基准。

| 模型 | 干净 WER ↓ | 人工噪声 WER ↓ | 干净音频耗时中位数 | 干净 RTF 中位数 ↓ |
|---|---:|---:|---:|---:|
| tiny Q5_1 | 6.67% | 14.81% | 0.98 s | 0.151 |
| base Q5_1 | 5.71% | 14.81% | 1.81 s | 0.320 |

RTF 是计算耗时 / 原始音频时长，不是直播首句或最终字幕延迟。音频样本来源：[Hugging Face LibriSpeech ASR dummy](https://huggingface.co/datasets/hf-internal-testing/librispeech_asr_dummy)、[LibriSpeech](https://www.openslr.org/12)、Whisper 固定版本示例。CI 下载公开测试数据，不包含用户录音。

翻译以自编 10 条句子测试，第一次约 2.76 秒（含运行时和模型初始化）；之后单句约 26–74 ms。人工检查发现数字 15/50、否定以及技术句基本保留原意，但 “seven thirty” 漏掉 half hour，习语 “raining cats and dogs” 直译，名字也被音译。样本过小，不能据此宣布实际翻译准确率、达到商用质量或支持所有语言。此模型只建议作为零门槛体验候选；不要用于需要可靠数字的字幕场景。完整公开测试结果由 CI artifact 提供。

## 应用集成验收条件（后续 PR）

- 设置页面明确标识「免费 · 本地识别」「免费 · 本地翻译」，展示每个模型的真实下载大小、解压后的占用以及支持语言。提示免费本地推理仍可能消耗 CPU/电量。
- 默认不下载；只有用户主动选择才下载。识别和翻译分别安装、选择和升级，支持仅安装识别；不捆绑模型、不无提示自动下载其他语言或切换云端。
- 每个模型独立提供删除和重新下载。使用中的模型先停止对应会话或提示退出；取消下载应清理临时文件；错误/中断/哈希校验失败不能留下半安装状态。删除只影响所选模型，不影响其他模型或用户记录。
- 下载与运行日志不得记录用户音频、字幕、API Key 等；不加遥测。不替换已有 Apple 或自定义 HTTP 服务。运行阶段不得无提示联网回退。
- Windows 实机与 Android 真机至少验证持续字幕 30 分钟、冷启动、首次稳定字幕延迟、CPU/RSS、手机耗电与发热、无网首次已安装模型使用及失败路径。扩充不同口音、直播噪声、领域、数字/否定/专名等真实公开样本。尚未满足前不设正式默认引擎。

## 可复现

CI workflow: `.github/workflows/offline-model-experiment.yml`。Ubuntu CPU，PR 路径触发或手动触发，独立运行、不会打包/发布。准备 CMake、C++ 编译器、ffmpeg、Node 24、Python 3.12 和 pyarrow 20.0.0 后运行：

```sh
bash scripts/experiments/offline-models/run.sh "$(mktemp -d)"
```

实验缓存管理（指定专用目录；并不是 Mimi 应用数据目录）：

```sh
python3 -B scripts/experiments/offline-models/packs.py --cache /tmp/mimi-model-cache status
python3 -B scripts/experiments/offline-models/packs.py --cache /tmp/mimi-model-cache install asr-tiny
python3 -B scripts/experiments/offline-models/packs.py --cache /tmp/mimi-model-cache remove asr-tiny
```

脚本验证固定文件大小和 SHA-256，临时构建后才公布完整模型；独立删除并验证其他模型仍然可用。CI 最后删除全部实验模型。正式的模型设置 UI、实时流式集成和 Android/Windows 打包不在本 PR 中。

## 补充：日语、韩语、普通话（第二轮 CPU 实测）

第一轮 CI 的 Ubuntu 默认 Python 为 3.14.4，PyArrow 20 无匹配 wheel，回退源码编译后因缺失 Arrow SDK 失败；模型 benchmark 尚未运行。已固定 Ubuntu 24.04 和 Python 3.12，并使用仅 wheel 的安装方式。

增加 11 段真实公开 [FLEURS](https://huggingface.co/datasets/google/fleurs) 测试音频（[mteb/fleurs](https://huggingface.co/datasets/mteb/fleurs) 固定数据集 revision `c170aa8edef91f66587fc80354e143dfcc7aaaa6`，源数据集 CC BY 4.0）。5 段日语、3 段韩语、3 段普通话；仅测试时下载约 8 MB 音频，不打包到应用。每条数据固定 ID、参考文本及音频 SHA-256，数据集更新不会静默替换样本。依然是指定语种、4 线程 CPU、冷启动逐段识别，不是流式字幕性能。

CER 为字符错误率，NFKC 标准化、忽略标点/空格。普通话同时报告 OpenCC `t2s` 繁转简后的 CER（数字写法差异仍计错）。

| 语种 | Tiny CER | Base CER | Tiny 耗时中位数 | Base 耗时中位数 |
|---|---:|---:|---:|---:|
| 日语 (5 段) | 44.40% | 28.00% | 1.40 s | 2.64 s |
| 韩语 (3 段) | 18.90% | 12.60% | 1.14 s | 2.33 s |
| 普通话 (3 段)，原始 CER | 41.98% | 32.10% | 1.32 s | 2.14 s |
| 普通话，繁转简 CER | 34.57% | 9.88% | 同上 | 同上 |

这批小样本显示 Base 优于 Tiny，特别是 CJK；**不应将 Tiny 作为日语默认引擎**。两者都可能误识别日语专名。英语 WER 不能直接与上述 CER 比较；还需更多语者、真实直播、短片段和真机测试。

### 日/韩译中：体积与质量

Mozilla 注册表目前没有直接 ja-zh 或 ko-zh 模型（官方 Argos 模型索引也无这两条直接路径）。本实验比较本地 ASR → 原文 → 英文 → 中文与原音频 → Whisper 英语 → 中文。未测试直接翻译模型，不将中转冒充直译。以下均为不含运行时的模型文件，按语言单独点选/删除：

| 识别 + 翻译路径 | 下载 | 解压占用 |
|---|---:|---:|
| Tiny + ja-en base-memory（Mozilla Android 发布）+ en-zh | 107.04 MB | 136.84 MB |
| Tiny + ja-en tiny（Mozilla **未发布实验权重**）+ en-zh | 93.34 MB | 118.32 MB |
| Base + ja-en base-memory + en-zh | 134.60 MB | 164.39 MB |
| Tiny + ko-en base-memory + en-zh | 106.14 MB | 136.07 MB |
| Tiny 直接语音转英语 + en-zh | 68.90 MB | 82.07 MB |

用 7 条自编日语、3 条韩语字幕测试，以及真实音频的参考文本、Tiny/Base 识别结果，和日语 Whisper speech-to-English 的两次推理结果，共得到 66 条分阶段翻译记录。日语两种文本中转模型能处理七点半、15/5 等常见数字，但都把忙碌的习语直译，并将直播/配信误成送货；韩语模型有将「明天」误为「今天」的情况。日语音频直接译英语的 Tiny/Base 路径出现无关订阅/评论提示等幻觉，几乎无法保真，**不建议用它节省模型**。这不是一般直播准确率的估计，也未测过直接日译中。

在云端运行过程中，日语 base-memory（日→英→中）测试的后续总耗时中位数约 118 ms，实验 tiny 约 98 ms（第二段英译中复用已加载模型，首条包括初始化；两组耗时不可等价于端到端字幕延迟）。模型表现目前优先保留现有付费/用户自定义引擎；免费英文体验可另行评估，日语优先寻找质量明显更好的轻量 ASR 候选，无需默认下载多个语言包。

新增 CI 报告 `cjk-asr.json`、`cjk-mt.jsonl`、`cjk-pack-sizes.json` 以及单独删除 ja-en tiny 后的结果；只在明确调用实验时下载。要求日语模型包删除不影响其他语言与英译中包，不将模型或语音数据放入生产包。Python 测试环境另需 `opencc-python-reimplemented==0.1.7`。
