# Service setup guide

[Back to README](../README.md) · [简体中文](provider-setup.zh-CN.md) · [Usage & FAQ](usage.md)

Choose a service, get its credentials, and set it up in Mimi. You only need to enable the service you want to use.

<a id="choose"></a>

## Which setup fits?

| What you want | Choose |
| --- | --- |
| Already have OpenAI or Gemini API access | [OpenAI](#openai-realtime) or [Gemini](#google-gemini). Choose simultaneous translation, or ASR + MT to use a separate text translator |
| Already have an xAI API key | [xAI streaming recognition](#xai-grok), then [Grok text translation](#grok-text-translation) or another text service |
| Process locally on a Mac | [Apple Speech](#apple-speech) recognizes speech; [Apple Translation](#apple-translation) translates text. Requires Apple silicon, macOS 26+, and the language packs |
| Use another service for recognition and translation together | [Alibaba LiveTranslate](#alibaba-livetranslate), [Volcano Engine](#volcano-engine), [Tencent Cloud](#tencent-cloud), or [Baidu](#baidu-translate); use [Azure OpenAI](#azure-openai) if you have Azure deployments |
| Use DeepL, Grok, or another text translator | Choose ASR + MT with [Alibaba Cloud](#alibaba-cloud), [OpenAI](#openai-realtime), [Gemini](#google-gemini) or [Azure](#azure-openai). [xAI streaming recognition](#xai-grok), [OpenRouter recognition](#openrouter) and [custom HTTP transcription](#custom-recognition) also support [independent text translation](#text-translation) |
| Use Groq, SiliconFlow, local Faster-Whisper, a compatible gateway, or your own speech endpoint | [Custom recognition](#custom-recognition) (OpenAI-compatible HTTP transcription on desktop and Android). Desktop also supports custom WebSocket recognition and [endpoint overrides](#custom-endpoint) for selected built-in services |

Choose based on the languages you need, your accounts, and your budget. [Text translators](#text-translation) such as DeepL and Index-Translate only process text; they cannot listen to audio by themselves.

Alibaba LiveTranslate setup checked: **2026-10-13**; other service instructions last checked: **2026-10-06**. These instructions follow the current source. Older versions call Models & Services “Speech & Translation”; experimental features may not be released yet. Android differences are noted separately. Console menus, model access, trial allowances, and billing rules can change. Check the linked official documentation and your own account status.

<a id="setup"></a>

## Complete the setup in Mimi

1. Stop subtitles and open **Settings → Models & Services** on desktop or **Services** on Android. Choose a service directly on first use. For another configuration, select **Add Configuration** on desktop or **Add** on Android.
2. Enter each credential in its own field. Do not paste JSON or an entire code example. On Android, complete any separate translation settings or choose **No translation (original only)** before saving.
3. On desktop, save and run the available connection checks. On Android, run any available checks before saving. Mimi selects the first Android configuration automatically. Tap a later configuration in **Services** to use it.
4. Choose the languages, then turn on **Live Subtitles** on desktop or tap **Start captions** in **Captions** on Android. Play a short clip with speech to confirm that text appears. A successful connection check confirms only that check; it does not verify every language or long-running sessions.

Cloud recognition receives audio from the selected source, and remote text translation receives the recognized text. Running two audio sources generates separate service usage for each. **Mimi being free does not mean the service APIs are free**: check service activation, available credits, and billing before starting. Connection checks may also generate a small amount of API usage. Do not expose real credentials in issues, logs, or screenshots.

<a id="services"></a>

## Find your service

### Cloud and on-device services

| Service in Mimi | Setup / management | What you need |
| --- | --- | --- |
| [OpenAI Realtime](#openai-realtime) | [OpenAI API Keys](https://platform.openai.com/api-keys) | An API key for your OpenAI project |
| [Google Gemini](#google-gemini) | [Google AI Studio](https://aistudio.google.com/api-keys) | An API key with access to the translation or transcription model for your selected mode |
| [xAI Grok](#xai-grok) | [xAI Console](https://console.x.ai/) | An xAI API key for the selected team |
| [OpenRouter](#openrouter) | [OpenRouter API Keys](https://openrouter.ai/settings/keys) | An API key with access to your chosen transcription or realtime translation model |
| [Azure OpenAI](#azure-openai) | [Azure Portal](https://portal.azure.com/) / [Microsoft Foundry](https://ai.azure.com/) | Resource endpoint, transcription deployment name, and API key; simultaneous translation also needs a translation deployment |
| [Apple Speech](#apple-speech) | Choose and download a language inside Mimi | A supported Mac; no key is needed for recognition |

### More cloud services

These services connect to China mainland regional endpoints and usually require a China mainland account with real-name verification.

| Service in Mimi | Setup / management | What you need |
| --- | --- | --- |
| [Alibaba Cloud](#alibaba-cloud) | [Beijing API Keys](https://bailian.console.aliyun.com/cn-beijing/model/settings/api-key) · [Workspaces](https://bailian.console.aliyun.com/cn-beijing/settings/workspace) | A Beijing Model Studio API key; [LiveTranslate](#alibaba-livetranslate) also needs its workspace ID |
| [Volcano Engine](#volcano-engine) | [Doubao Speech API Key management](https://console.volcengine.com/speech/new/setting/apikeys?projectName=default) | An API key from the same project where Simultaneous Interpretation 2.0 is enabled |
| [Tencent Cloud](#tencent-cloud) | [ASR console](https://console.cloud.tencent.com/asr) | AppID, SecretID, and SecretKey |
| [Baidu Translate](#baidu-translate) | [Machine Translation console](https://console.bce.baidu.com/ai-engine/machinetranslation/overview/index) | The application's AppID and API Key; enter the API Key in Mimi's AppKey field |

### Custom recognition

| Service in Mimi | Setup / management | What you need |
| --- | --- | --- |
| [Custom Recognition (OpenAI-Compatible HTTP)](#custom-recognition) | Groq, SiliconFlow, local Faster-Whisper, or any compatible HTTP gateway | HTTP transcription URL, recognition model, and optional API key (quick presets on desktop and Android) |
| [Custom Recognition (OpenAI Realtime Compatible)](#custom-recognition) | Your Realtime-compatible service | WebSocket URL, recognition model, and API key (optional on loopback) |
| [Custom Recognition (DashScope Protocol)](#custom-recognition) | Your DashScope-compatible service | WebSocket URL, recognition model, and API key (optional on loopback) |

Only setting up text translation? Go to [Grok](#grok-text-translation), [Apple Translation](#apple-translation), [DeepL](#deepl), [DeepLX](#deeplx), [ChatMock](#chatmock), [OpenAI-compatible API / Index-Translate](#openai-compatible), or [Original text only](#original-only). To check which models Mimi calls, see [Current models and request paths](#current-models).

<a id="openai-realtime"></a>

## OpenAI Realtime

Links: [OpenAI API Keys](https://platform.openai.com/api-keys) · [Realtime translation guide](https://developers.openai.com/api/docs/guides/realtime-translation)

1. Sign in to the OpenAI developer platform and select the project you want to use.
2. Set up API billing for the project and confirm access to the models for the mode you want to use.
3. Create a project key in API Keys. In Mimi's **OpenAI** configuration, choose **Simultaneous translation** or **ASR + MT** and enter the key. For ASR + MT, [configure text translation](#text-translation) separately. On Android, save both together.

Simultaneous translation calls `gpt-realtime-translate` and uses `gpt-realtime-whisper` for the original text. ASR + MT uses `gpt-live-transcribe` for recognition, then the text service you choose. Desktop also supports optional same-protocol model overrides and an [optional custom API endpoint](#custom-endpoint) (leave blank for official defaults). Enter an OpenAI API key, not a ChatGPT password or login token. **ChatGPT subscriptions and API billing are separate**; see the [official explanation](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform).

Billing: check [API pricing](https://developers.openai.com/api/docs/pricing) and project usage. Creating a key alone does not mean model access or API credits are ready.

<a id="google-gemini"></a>

## Google Gemini

Links: [Google AI Studio API Keys](https://aistudio.google.com/api-keys) · [Official key guide](https://ai.google.dev/gemini-api/docs/api-key) · [Live translation documentation](https://ai.google.dev/gemini-api/docs/live-api/live-translate)

1. Sign in to Google AI Studio, accept the terms when prompted, and create or select an associated Google Cloud project.
2. Create a key for that project in API Keys and confirm access to the model for the mode you want to use.
3. Add **Google Gemini** in Mimi and choose **Simultaneous translation** or **ASR + MT**. Enter the **API Key**. For ASR + MT, [configure text translation](#text-translation) separately. On Android, save both together.

Simultaneous translation defaults to `gemini-4-live-translate`; ASR + MT defaults to `gemini-3.5-transcribe-live` for recognition, then the text service you choose. Both modes accept an optional same-protocol model ID override, and desktop also supports an [optional custom API endpoint](#custom-endpoint) for your own reverse proxy or compatible gateway (leave blank for official defaults). Use a Gemini Developer API key, not a Gemini website login or Vertex AI credentials. Model access, quotas, and network availability depend on your project.

Billing: check usage and the billing tier of the associated project in AI Studio, along with [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing). Do not assume that another Gemini model's free allowance applies to Live translation.

<a id="xai-grok"></a>

## xAI Grok

Links: [xAI Console](https://console.x.ai/) · [Official quickstart](https://docs.x.ai/developers/quickstart) · [Streaming STT](https://docs.x.ai/developers/model-capabilities/audio/speech-to-text) · [Grok Voice](https://docs.x.ai/developers/model-capabilities/audio/speech-to-speech)

1. Sign in to xAI Console and select or create a team. Check API access and credits for the xAI models you intend to use, then obtain an API key.
2. Add **xAI Grok** in Mimi. Select **Streaming speech recognition (ASR)** on desktop or **Streaming recognition + text translation** on Android. Enter the recognition key. On desktop, save the recognition settings now.
3. Under **Text translation**, keep **xAI Grok** or choose another supported text service. For Grok, enter its API key and choose the text model (default `grok-4.3`). On desktop, select **Save translation configuration**. On Android, **Save** stores both stages together.
4. Recognition and translation save their credentials separately. You may enter the same existing xAI key in both fields or use different keys; Mimi does not borrow a missing translation key from recognition. Check each stage separately.
5. Choose **No translation (original only)** or **Skip translation** when you do not need translated text. Recognition continues without text translation requests.

The streaming mode uses `grok-voice-transcribe-2.0` for recognition. Confirmed segments go to the independently selected text service; changing that service or its model does not change recognition. Desktop also supports an [optional custom API endpoint](#custom-endpoint) for routing speech traffic through a reverse proxy or compatible gateway. Grok text translation also works with the [other supported recognizers](#text-translation).

Existing Voice configurations retain **Grok Voice**, which uses `grok-voice-latest` and translates after speech pauses. Change the speech mode explicitly to try ASR, then configure text translation. If you tested the earlier unreleased combined ASR/Grok mode, Mimi copies that profile's saved key and model into its independent text settings once; later credential deletions are preserved.

Check allowances and charges in the console and [xAI API pricing](https://docs.x.ai/developers/pricing); a consumer subscription alone does not establish API availability.

<a id="azure-openai"></a>

## Azure OpenAI

Links: [Azure Portal](https://portal.azure.com/) · [Microsoft Foundry](https://ai.azure.com/) · [Official Realtime WebSocket guide](https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/realtime-audio-websockets#translate-audio-in-real-time)

1. Create or select an **Azure OpenAI resource** in an active Azure subscription and a region that supports the required models.
2. Choose the mode you want in Mimi. **Simultaneous translation** needs a `gpt-realtime-translate` deployment and a compatible original-transcription deployment, such as `gpt-realtime-whisper`. **ASR + MT** needs only a realtime transcription deployment; [text translation](#text-translation) is configured separately. Check the [official transcription guidance](https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/gpt-realtime-whisper) and your region's model availability. An ordinary chat deployment cannot replace a realtime model.
3. Copy the actual deployment names you need, plus the resource endpoint and key from **Keys and Endpoint**.
4. Fill in Mimi's **Azure OpenAI** configuration using the table below. ASR + MT does not require the Translation Deployment field. On Android, complete the ASR + MT text settings before saving.

| Mimi field | What to enter |
| --- | --- |
| Azure Resource Endpoint | The resource root URL, such as `https://YOUR-RESOURCE.openai.azure.com` |
| Translation Deployment | For simultaneous translation: the actual deployment name for `gpt-realtime-translate` in this resource |
| Transcription Deployment | The actual deployment name for a compatible realtime transcription model in the same resource |
| API Key | The key for this Azure OpenAI resource |

**A deployment name can differ from the model name.** Copy the name from the deployment list. Azure also requires an existing deployment name for input transcription; see the [Azure-specific Realtime rule](https://learn.microsoft.com/en-us/azure/foundry/openai/realtime-audio-reference). Enter only the resource root URL; do not append `/openai/v1` or an API path. Mimi currently accepts resource domains ending in `*.openai.azure.com`, `*.openai.azure.cn`, or `*.openai.azure.us`. An accepted domain does not mean the corresponding cloud or region offers the required models.

This service connects to **Azure OpenAI**, not an Azure Speech resource. A normal OpenAI API key, Speech key, or Azure subscription ID cannot replace the resource key here. Usage is billed to the Azure subscription; see [Azure OpenAI pricing](https://azure.microsoft.com/en-us/pricing/details/cognitive-services/openai-service/).

<a id="apple-speech"></a>

## Apple Speech (local recognition on Mac)

Apple Speech is available only on a Mac with **Apple silicon, macOS 26 or later, and an available system recognition engine**. Recognition requires no cloud service account or API key.

1. Stop subtitles and add an **Apple Speech** configuration.
2. Choose a language under **Recognition Language**. If it is missing, choose **Download and use** beside its status. Apple provides the packs, so this step may need an internet connection; Mimi selects the language when the download finishes.
3. For an already downloaded language, choose **Set recognition language**, then start subtitles. You do not need to find a language-pack setting in macOS System Settings. Download or save failures keep their error and retry action beside the selected language.
4. Select **No translation (original only)** if you only need the original text. To get translated text, configure one of the text translation services below separately.

Automatic language detection is not supported. The settings list shows this Mac’s supported languages and download status; a language can be applied only when its resources are ready and the translation configuration supports it. Tray and floating controls use that saved source and offer only ready, compatible choices. Apple Speech does not provide text translation itself; it can use the separate Apple Translation service. Using a remote translator still sends text to that service. See [language setup](speech-language-setup.md#english) for language parameters.

<a id="alibaba-cloud"></a>

## Alibaba Cloud (Model Studio)

**LiveTranslate** returns original and translated text from one service. **ASR + MT** lets you choose a separate text translator. New configurations start with LiveTranslate; existing ones keep their mode.

Links: [Beijing API Key management](https://bailian.console.aliyun.com/cn-beijing/model/settings/api-key) · [Beijing workspace management](https://bailian.console.aliyun.com/cn-beijing/settings/workspace) · [Official activation guidance](https://help.aliyun.com/zh/model-studio/faq-about-alibaba-cloud-model-studio) · [Get an API key](https://help.aliyun.com/zh/model-studio/get-api-key)

1. Sign in to Alibaba Cloud and complete any real-name verification required by the console. In Model Studio, select **China North 2 (Beijing)** and follow the prompts to enable model services in that region.
2. Open API Key management in the Beijing region and use an existing key belonging to the workspace you intend to use. A separate key is not required for each model.
3. If the workspace or key restricts model access, confirm that the models in the table below are authorized.
4. Add **Alibaba Cloud** in Mimi. For LiveTranslate, enter the workspace ID and key using the [steps below](#alibaba-livetranslate). For ASR + MT, enter the key under **Speech recognition → API Key**. That mode’s built-in text translator uses the same Model Studio credentials.

| Mode | Current model access required |
| --- | --- |
| ASR + MT | `qwen-audio-3.0-asr-flash-streaming` and `qwen-mt-lite` |
| ASR + MT with independent text translation or Skip translation | Recognition still uses `qwen-audio-3.0-asr-flash-streaming`; configure translation for the selected service |
| Simultaneous translation | `qwen3.8-livetranslate-flash-realtime` in the selected Beijing workspace |

Use a **Model Studio / DashScope API key**, not an Alibaba Cloud AccessKey ID / AccessKey Secret pair. By default, ASR + MT uses `dashscope.aliyuncs.com` and LiveTranslate uses a Beijing workspace-specific host. Desktop supports an [optional custom API endpoint](#custom-endpoint) for routing through your own reverse proxy or compatible gateway (leave blank for the official default); keys from other official regions cannot be used interchangeably. See the [official region guidance](https://help.aliyun.com/zh/model-studio/regions).

Billing: speech recognition and translation can both incur charges. Changing the text translation service still generates cloud recognition usage; whether it is charged depends on the recognition model's remaining trial allowance and billing status. Check [Model Studio pricing](https://help.aliyun.com/zh/model-studio/model-pricing) and the trial status of the models you use.

<a id="alibaba-livetranslate"></a>

### Configure simultaneous translation (desktop and Android)

**Simultaneous translation** uses the same implementation on desktop and Android. It uses `qwen3.8-livetranslate-flash-realtime` to return original and translated text from one audio session, with no translated speech playback. It currently supports **Beijing**, **automatic source recognition**, and **60 text translation targets plus Original**. Existing ASR + MT configurations stay unchanged.

1. Open [Beijing workspace management](https://bailian.console.aliyun.com/cn-beijing/settings/workspace) and [API Key management](https://bailian.console.aliyun.com/cn-beijing/model/settings/api-key), or click **Get workspace ID** and **Get API key** in Mimi's desktop Alibaba settings. Copy an existing workspace ID and a key belonging to that workspace. For an API Host such as `llm-xxx.cn-beijing.maas.aliyuncs.com`, the ID is just `llm-xxx`; a saved matching key can be reused.
2. Stop subtitles. Open **Settings → Models & Services** on desktop, or **Services** on Android. Add or edit an Alibaba Cloud configuration, choose **Simultaneous translation**, enter the workspace ID and API key, save, and select the configuration.
3. Choose **Automatic** recognition and the desired translation language from the available options, play a short non-sensitive sample, and turn on **Live Subtitles**. Stop afterward. **ASR + MT** remains available and restores the saved independent text translator.

If access is denied, check the workspace's model-call permission for `qwen3.8-livetranslate-flash-realtime` and any custom key model/IP restrictions. **API usage can be charged**; check trial allowance, expiry, and billing before starting. **Original** hides the translation but may still incur translation usage. A connection check does not verify subtitle quality or long-session stability.

Official references: [LiveTranslate setup and protocol](https://help.aliyun.com/zh/model-studio/qwen3-5-livetranslate-flash-realtime) · [Regions and workspace hosts](https://help.aliyun.com/zh/model-studio/regions) · [Workspace and model permissions](https://help.aliyun.com/zh/model-studio/permission-management-overview) · [API key permissions](https://help.aliyun.com/zh/model-studio/get-api-key) · [Pricing](https://help.aliyun.com/zh/model-studio/model-pricing) · [Trial allowances](https://help.aliyun.com/zh/model-studio/new-free-quota)

<a id="volcano-engine"></a>

## Volcano Engine (Doubao Speech)

Links: [New Doubao Speech console](https://console.volcengine.com/speech/new/overview?projectName=default) · [API Key management](https://console.volcengine.com/speech/new/setting/apikeys?projectName=default) · [Official new-console guide](https://docs.volcengine.com/docs/DoubaoVoice/QuickStartNewConsole?lang=zh)

1. Register or sign in to Volcano Engine and complete real-name verification.
2. Select a project in the **new Doubao Speech console**. The links above open `default`; switch projects first if you use another one.
3. In activation management (开通管理), confirm that **Simultaneous Interpretation 2.0** is enabled.
4. Create or copy a key in **API Key management for the same project**, then paste it into **Volcano Engine → API Key** in Mimi and save.

Mimi currently needs **one API key from the new Doubao Speech console** and uses the Simultaneous Interpretation 2.0 resource `volc.service_type.10053`. Do not enter a Volcano Ark model key or the old console's AppID / Access Token pair. Service activation, resource packages, and the key must belong to the corresponding project.

Official references: [API key usage](https://docs.volcengine.com/docs/DoubaoVoice/APIKeyUsage?lang=zh) · [Simultaneous Interpretation 2.0 integration](https://docs.volcengine.com/docs/DoubaoVoice/SimultaneousInterpretation20APIAccessDocumentation?lang=zh)

Billing: check the project's remaining trial allowance, resource packages, and postpaid settings in activation management. Usage may become postpaid when a trial runs out; successfully creating a key does not guarantee free usage. See the [billing overview](https://docs.volcengine.com/docs/DoubaoVoice/BillingOverview-15?lang=zh).

<a id="tencent-cloud"></a>

## Tencent Cloud

Links: [ASR console](https://console.cloud.tencent.com/asr) · [Account Information / AppID](https://console.cloud.tencent.com/developer) · [CAM API Keys](https://console.cloud.tencent.com/cam/capi)

1. Sign in to Tencent Cloud, complete verification, and enable speech recognition by following the [official setup steps](https://cloud.tencent.com/document/product/1093/54362).
2. Confirm that the account has an available resource package for **large-model realtime speech translation** or has enabled postpaid billing for that service.
3. Find **AppID** on Account Information. Create a key on CAM API Keys and save **SecretID / SecretKey** when it is created. For an existing key, use the values you saved earlier; SecretKey cannot be retrieved again afterward. All three credentials must belong to the same account.
4. Enter the three values in their respective fields in Mimi's **Tencent Cloud** configuration and save.

Mimi uses the ASR [realtime speech translation WebSocket API](https://cloud.tencent.com/document/product/1093/127565) with `hunyuan-translation-lite` for translation. AppID is not UIN, and a single Hunyuan API key cannot replace SecretID / SecretKey. This setup does not require the separate Tencent Machine Translation (TMT) service or speech synthesis for subtitles.

Billing: as of the check date, [Tencent Cloud's billing documentation](https://cloud.tencent.com/document/product/1093/35686) states that **large-model realtime speech translation has no free allowance**, and postpaid billing is disabled by default. A free allowance for ordinary realtime ASR does not cover this service. Check the specific product so that your credentials have an active service to use.

<a id="baidu-translate"></a>

## Baidu Translate (Baidu AI Cloud)

Links: [Machine Translation console](https://console.bce.baidu.com/ai-engine/machinetranslation/overview/index) · [Official setup process](https://ai.baidu.com/ai-doc/MT/2l317egif) · [Realtime speech translation API](https://ai.baidu.com/ai-doc/MT/Sl9p2h5k9)

1. Sign in to Baidu AI Cloud, complete any verification required by the console, and create an application under Machine Translation or open an existing one.
2. Confirm that the application has **realtime speech translation** access and an available trial, resource package, or paid service.
3. Open the application details, copy **AppID** and **API Key** from the same application, enter them in Mimi as shown below, and save.

| Mimi field | Baidu application field |
| --- | --- |
| AppID | AppID |
| AppKey | **API Key** |

Mimi's `AppKey` corresponds to `app_key` in the realtime API, which the official documentation defines as the application's **API Key**. Do not enter a Secret Key, OAuth Access Token, or a key for a different translation product. You do not need to request an OAuth token yourself.

Billing: see [realtime speech translation pricing](https://ai.baidu.com/ai-doc/MT/Tl9pjqsym). Activation and allowances for text translation or ordinary speech recognition do not replace realtime speech translation access.

<a id="openrouter"></a>

## OpenRouter

**Requires Mimi 1.8.1 or later.** If OpenRouter only appears under Text translation, [update Mimi](https://github.com/yuxino/Mimi/releases/latest) before adding a speech configuration. You can keep your existing text translation settings.

Open **Settings → Models & Services** on desktop or **Services** on Android. Choose **OpenRouter** under **Cloud services**. All three modes require an OpenRouter API key. Choose a mode when adding a configuration. On Android, tap **Add** to confirm the mode. You can keep a separate configuration for each mode. **Realtime speech recognition (Alpha) requires Mimi 1.8.2 or later.** Version 1.8.1 supports Speech recognition and Simultaneous translation (Alpha).

- **Speech recognition** is selected by default and uses `openai/whisper-1` to transcribe short segments. For translations, add a [text translation service](#text-translation). Search the model dropdown on desktop or tap **Fetch models** on Android. Both also accept a model ID entered by hand.
- **Realtime speech recognition (Alpha)** streams 16 kHz audio to `elevenlabs/scribe-v3-live` and shows original captions as you speak. The model ID is fixed. For translations, add a [text translation service](#text-translation). Billing follows connection time, including silence. Long sessions reconnect automatically and may briefly bill two connections.
- **Simultaneous translation (Alpha)** translates directly with a live voice model. No separate text service is needed. The default model is `x-ai/grok-voice` at `wss://openrouter.ai/api/alpha/realtime`. To override it, enter the full `provider/model` ID of a realtime translation model available to your account. The Alpha interface and available models may change.

Stop subtitles to change the mode of an existing configuration. On desktop, choose **Service type** and confirm. On Android, tap the current mode below the configuration name, select a mode, confirm and tap **Save**. Mimi keeps your OpenRouter API key and resets incompatible models. Simultaneous translation pauses the separate text translator. Switching back to recognition restores the previous translation settings. Duplicate the configuration first if you want to keep a different model for each mode.

For simultaneous translation, save the API key on desktop before clicking the download button beside the model. On Android, enter the API key and tap **Fetch models**. Choose a model and save your changes. If the list is empty, you can still enter a compatible model ID manually.

<a id="custom-recognition"></a>

## Custom speech recognition and custom API endpoints

Custom recognition connects Mimi to compatible third-party transcription services, API gateways, or local speech servers. Desktop and Android both support OpenAI-compatible HTTP transcription with quick presets. Apple Speech, the two custom WebSocket recognizers, and the optional custom endpoint field on built-in cloud services remain desktop-only.

### 1. Custom Recognition (OpenAI-Compatible HTTP)

Works with any service exposing a standard HTTP `POST /v1/audio/transcriptions` endpoint (no realtime WebSocket forwarding required). Mimi segments 16 kHz mono PCM16 audio locally with bounded RMS VAD (500 ms pre-roll, 600 ms trailing silence commit, 8 s maximum segment), uploads in-memory WAV clips in strict capture order, and feeds the result into your chosen [independent text translator](#text-translation).

1. Open **Settings → Models & Services** on desktop or **Services** on Android. Choose **OpenRouter → Speech recognition** under **Cloud services**, or choose **Custom recognition (OpenAI-compatible HTTP)** under Custom recognition. OpenRouter fixes the official endpoint and only asks for the model slug and API key; custom HTTP still exposes the address, model, and optional API key.
2. For custom HTTP, pick a **Quick setup** preset or keep **Custom** and fill in the service address, model ID, and optional API key. Use **Fetch models** to load the service's available transcription models into a dropdown and pick one; OpenRouter uses its dedicated speech-to-text catalog (`GET /api/v1/audio/transcriptions/models`), while other services use their OpenAI-compatible `/models` endpoint. You can still type a model manually when discovery fails or the list is incomplete. The OpenRouter quick preset remains available for existing custom HTTP configurations, but new setups should use the dedicated OpenRouter provider.

The editor keeps the list in memory for up to five minutes. To check again immediately, click **Fetch models** next to the desktop picker or tap **Refresh** in the Android model dialog. Changing the endpoint or key clears the list. The official OpenRouter catalog is public, so loading it does not verify your key. On desktop, use **Check Recognition** to test access.

<details>
<summary>Desktop example with search and manual model entry</summary>

![Recognition model menu with search, model IDs, and Custom model](assets/speech-model-picker-en.png)

</details>

| Quick preset | Default service address | Example model | API key |
| --- | --- | --- | --- |
| **Groq** | `https://api.groq.com/openai/v1` | `whisper-large-v3-turbo` | Your Groq API key |
| **SiliconFlow** | `https://api.siliconflow.cn/v1` | `FunAudioLLM/SenseVoiceSmall` | Your SiliconFlow API key |
| **OpenAI** | `https://api.openai.com/v1` | `gpt-transcribe` | Your OpenAI API key |
| **OpenRouter** | `https://openrouter.ai/api/v1` | `openai/whisper-1` | Your OpenRouter API key |
| **Faster-Whisper (Local)** | `http://127.0.0.1:8000/v1` | `whisper-1` | Leave blank if unauthenticated |
| **Custom (compatible gateway, etc.)** | Base URL (e.g. `https://your-gateway.example/v1`) or full `/audio/transcriptions` URL | Model ID supported by that server | Optional, as required by the service |

The OpenAI HTTP preset now selects [`gpt-transcribe`](https://developers.openai.com/api/docs/guides/speech-to-text) for new setups. Saved model IDs stay unchanged. OpenAI [plans to retire `gpt-4o-mini-transcribe` on February 26, 2027](https://developers.openai.com/api/docs/deprecations). If your saved profile uses that model, check [pricing](https://developers.openai.com/api/docs/models/gpt-transcribe) and access before editing the model field. Local Whisper and OpenRouter are separate services.

OpenRouter's `/audio/transcriptions` endpoint receives base64 WAV inside a JSON `input_audio` object. Mimi sends that body when the address is on `openrouter.ai` and keeps multipart form data for other HTTP services. Copy the full `provider/model` slug from the speech-to-text model page (for example `openai/whisper-1`, the default). Use transcription models only with this endpoint. OpenRouter requires an API key; a custom HTTP endpoint may omit one only when that service allows unauthenticated requests.

3. On desktop, click **Save recognition settings** and run **Check recognition** (sends a 500 ms synthetic silent WAV clip; never captures microphone or system audio). On Android, save the configuration directly (recognition connection checks are not shown on Android HTTP ASR yet).
4. Once recognition works, configure [independent text translation](#text-translation) (such as OpenAI-compatible API, Index-Translate, Ollama, DeepL, or Apple Translation) or choose **No translation (original only)**.

URL and credential rules:
- Mimi appends `/audio/transcriptions` automatically when not already present (it does not guess a missing `/v1` segment).
- Remote endpoints require `https://`; `http://` is permitted only on loopback (`localhost`, `127.0.0.1`, `[::1]`). Embedded credentials, query parameters, and fragments are rejected.
- An API key is optional. Editing the model while keeping the same endpoint preserves a saved key; changing the endpoint clears the old key so it is never sent to a different host.

<a id="mlx-whisper"></a>

#### MLX-Whisper on Apple silicon

[Mimi Companion](https://github.com/Zou-Zhongyuan/mimi-companion) is a third-party tool. Install its Python dependencies on your Mac, then start its local recognition server. In Mimi, add a custom HTTP recognizer and select **Faster-Whisper (Local)**. Keep the preset address and model (`whisper-1`) and leave the API key blank. For local translation, choose [Apple Translation](#apple-translation) if your Mac supports it.

Try transcribing a short speech sample while you're still online. Mimi Companion downloads the model from Hugging Face if needed. **Check recognition** sends silence, so it can pass before the model is ready.

The optional exporter reads all completed sessions by default. To hide caption previews in notifications and dialogs, pass `--no-notify --no-dialog` to the export script. To keep copies on your Mac, choose a folder that doesn't sync to the cloud and skip Google Drive uploads and Colab.

### 2. Custom realtime WebSocket recognition (OpenAI Realtime Compatible / DashScope Protocol)

For services implementing a bidirectional realtime speech WebSocket protocol:

1. Based on your service's protocol, add **Custom Recognition (OpenAI Realtime Compatible)** or **Custom Recognition (DashScope Protocol)**.
2. Enter the **WebSocket URL**, deployed **recognition model ID**, and **API key** (required for remote `wss://` endpoints; optional on local loopback `ws://` servers). Bare base WS URLs automatically complete `/v1/realtime` (OpenAI) or `/api-ws/v1/inference` (DashScope), while explicit custom paths are preserved.
3. Do not include a username, password, query parameters, or fragment in the URL. Mimi adds the connection parameters required for OpenAI transcription.
4. Enable **Skip translation** first, check recognition, and test a short speech sample. Once recognition works, configure independent text translation.

A normal webpage URL or Chat Completions endpoint cannot serve as a speech recognition endpoint; services that only expose HTTP `/v1/audio/transcriptions` should use **Custom Recognition (OpenAI-Compatible HTTP)** above. See [speech service and language setup](speech-language-setup.md#english) for examples, protocol requirements, and the meaning of **Service default** for languages. Activation, deployment fees, and local running costs depend on the service you use.

<a id="custom-endpoint"></a>

### 3. Optional custom API endpoints for built-in services

Desktop provides a **Custom API Endpoint (Optional)** field on **OpenAI Realtime**, **Google Gemini**, **xAI Grok**, and **Alibaba Cloud** (Audio 3.0 ASR, Qwen-MT, and LiveTranslate) for routing built-in protocols through your own reverse proxy or compatible gateway:

- **Blank or Use default**: connects to the official endpoint (`https://api.openai.com/v1`, `https://generativelanguage.googleapis.com`, `https://api.x.ai/v1`, `https://dashscope.aliyuncs.com`).
- **Path completion**: entering a base domain or versioned prefix automatically maps schemes (`https`/`wss`, or `http`/`ws` on loopback) and completes the protocol path without duplicating `/v1`, `/ws`, `/api-ws/v1`, or `/compatible-mode/v1`.
- **Security and saved keys**: remote endpoints require `https://` or `wss://`; loopback permits `http://` or `ws://`; credentials, queries, and fragments are disallowed. Editing or clearing the endpoint **does not delete your saved API key**. Your saved API key is sent to the entered address—only use services you trust.
- **Platform scope**: supported in the shared Rust runtime (`shared/mimi-runtime`) and Android JNI today; desktop UI is live now, and native Android UI entries are planned for a follow-up release.

<a id="text-translation"></a>

## Independent text translation

On desktop and Android, **ASR + MT with Alibaba Cloud, OpenAI, Gemini or Azure OpenAI**, **xAI streaming recognition**, [both OpenRouter recognition modes](#openrouter) and [custom HTTP transcription](#custom-recognition) support a separate text translator. Desktop also supports custom WebSocket recognition and, on supported Macs, Apple Speech. Simultaneous translation and Grok Voice use their service's own translation.

Stop subtitles before changing modes. For OpenAI, Gemini and Azure, choose **Translation mode → ASR + MT** in the configuration. For Alibaba, choose **ASR + MT**. For [xAI](#xai-grok), choose the streaming recognition mode.

On Android, **Save** closes the editor. Use **Test translation** before saving or reopen **Settings** beside the configuration in **Services**.

Complete the **Speech recognition** section first, then choose a service under **Text translation**. When you select Grok, DeepL, DeepLX, ChatMock, or an OpenAI-compatible API, enter its own translation credentials. Mimi does not use the recognition key in place of a missing translation key. Default Alibaba Cloud translation is covered in the [Alibaba Cloud section](#alibaba-cloud).

<a id="grok-text-translation"></a>

### Grok text translation

1. In a configuration that supports independent text translation, select **xAI Grok** under **Text translation**. This choice works with xAI ASR and with other supported recognizers.
2. Enter an xAI API key and a Chat Completions model ID available to that key; the model field starts with `grok-4.3`. Mimi uses xAI's fixed text endpoint, so no service address is required.
3. On desktop, click **Save translation configuration** and check text translation. On Android, tap **Test translation** before **Save**. The model and key are saved for this text service, independently of recognition. You can use an existing xAI key; a separate key per model is not required.

<a id="apple-translation"></a>

### Apple Translation

No service account, API key or text proxy is needed. This service requires a supported Apple silicon Mac running macOS 26 or later; the system supplies the actual supported languages.

1. Select **Apple Translation** under **Text translation** and save the configuration.
2. In **Audio & Languages**, make sure the configuration you just saved is selected under **Active configuration**. Choose a specific language under **Recognition Language** and a different one under **Translate To**.
    - **Ready** means you can start subtitles. To test the pair first, click **Check Translation** while subtitles are stopped.
    - If you see **Download or permission needed**, stop subtitles, then click **Download or enable languages**. Pausing alone leaves the button disabled. Confirm in the Apple window and wait for **Ready**. You can retry if you cancel.
    - If **Apple Translation does not support this language pair**, change the recognition language or translation target. No download button appears for that pair.

Translation resources are separate from Apple Speech recognition resources; existing resources are reused. Selecting the service, checking connections and starting subtitles never initiate hidden downloads. Text translation stays on the Mac; cloud recognition still sends audio to the selected recognition service. Apple Translation is not available on Android.

<a id="deepl"></a>

### DeepL

Links: [DeepL API plans](https://www.deepl.com/en/products/api) · [Account API Keys & Limits](https://app.deepl.com/your-account/keys) · [Official key guide](https://support.deepl.com/hc/en-us/articles/360020695820-API-key-for-DeepL-API)

1. Sign up for a **DeepL API** plan that suits your needs, then create or copy a key from API Keys & Limits in your account.
2. Select **DeepL** under **Text translation** in Mimi, enter the full **DeepL API key**, and save.
3. Run the text translation connection check. Mimi automatically selects the Free endpoint for keys ending in `:fx` and the Pro endpoint for other keys. No service address or model name is needed here.

If you cannot find a key, first confirm that you have an API plan. A subscription to the translation website or app is not an API plan. See [DeepL authentication](https://developers.deepl.com/docs/getting-started/auth) for endpoint rules, and check allowances and fees in your account.

<a id="deeplx"></a>

### DeepLX

Links: [Upstream DLX project (formerly DeepLX)](https://github.com/OwO-Network/DLX) · [Deployment guide](https://deeplx.owo.network/install/) · [API format](https://deeplx.owo.network/endpoints/free.html)

1. Deploy the service by following the upstream instructions, or obtain a service address and access token from your chosen provider.
2. Select **DeepLX** under **Text translation** and enter the service address. If the instance requires a Bearer token, enter it in **Access token (optional)**; otherwise leave it blank.
3. Save and check translation. Mimi appends `/translate` automatically and also accepts addresses that already end in `/translate`.

Local example: `http://127.0.0.1:1188/translate`. Use HTTPS for remote or LAN servers. Enter the token in its dedicated field, not in URL query parameters. DeepLX is an independent third-party service, not the official DeepL API; do not use an official DeepL API key as an instance token. Self-hosting does not mean the translation model runs locally. Costs and availability depend on the deployment and its upstream service.

<a id="chatmock"></a>

### ChatMock

Link: [ChatMock upstream project and installation instructions](https://github.com/RayBytes/ChatMock)

1. Install ChatMock by following its upstream instructions, **sign in to your account within ChatMock**, and start the service.
2. Select **ChatMock** under **Text translation** in Mimi. The default address for a service on the same computer is `http://127.0.0.1:8000/v1`.
3. Enter an actual model ID returned by the service's `/v1/models` endpoint. Leave Mimi's API key field blank if the service does not require Bearer authentication.
4. Save and check translation. For ChatMock on another computer or server, enter its HTTPS address.

Keep account sign-in inside ChatMock. **Do not enter a ChatGPT password or login token in Mimi.** A local address only means the interface is local; the models are still called online through the signed-in account. Account benefits, limits, and service availability depend on that account's actual status. The service must return final text; compatibility options include `--reasoning-compat legacy --reasoning-summary none`.

<a id="openai-compatible"></a>

### OpenAI-compatible API and Index-Translate

Enable a text model with your chosen provider and obtain its **service address, model ID, and an API key if required**. Select **OpenAI-compatible API** under **Text translation** in Mimi, enter each value, and save.

**Quick setup** offers these 14 editable presets. A preset fills the service address and any example model; enter an available model ID where the field is blank.

After choosing a preset, **Get API key** opens its official key console and **Setup guide** explains activation and model selection. The nearby help gives the steps for that service. Local servers offer **Install and set up** instead; keyless services show **No API key needed**. Only clicking an action opens a page, and your unsaved fields remain in the editor.

| Service | Model setup |
| --- | --- |
| [OpenAI](https://developers.openai.com/api/docs/models/gpt-6-luna) | An example model is filled in; confirm it is enabled for your key. |
| [Google Gemini](https://ai.google.dev/gemini-api/docs/openai) | Enter a model ID available to your key. |
| [OpenRouter](https://openrouter.ai/docs/quickstart) | Enter the complete model slug, including its provider prefix. |
| [DeepSeek](https://api-docs.deepseek.com/) | An example model is filled in; confirm it is enabled for your key. |
| [Ollama](https://docs.ollama.com/api/openai-compatibility) | Enter a downloaded model ID and start the local server. |
| [LM Studio](https://lmstudio.ai/docs/developer/openai-compat) | Enter the loaded server model ID and start the local server. |
| [Qwen](https://help.aliyun.com/zh/model-studio/compatibility-of-openai-with-dashscope) | An example model is filled in; confirm its region and access. |
| [Kimi](https://www.kimi.com/help/kimi-api/api-troubleshooting) | Enter a model ID from the matching regional API account. |
| [SiliconFlow](https://docs.siliconflow.cn/docs/api/chat-completions-post) | Enter an available model ID. |
| [Xindu](https://xindu.xyz) | Get an API key on the homepage. The preset uses `https://xindu.xyz/v1` and suggests `gpt-6.3-astra`. Choose a model available to your key. |
| [Volcano Ark / Doubao](https://docs.volcengine.com/docs/ark/base-url-and-authentication?lang=zh) | Enter the model or inference endpoint ID available to your Ark key. |
| [Tencent TokenHub](https://cloud.tencent.com/document/product/1823/130078) | Enter a model ID enabled in TokenHub. |
| [Baidu Qianfan](https://cloud.baidu.com/doc/qianfan-docs/s/Fm9l6ocai) | Enter a model ID enabled in Qianfan. |
| [Index-Translate](https://github.com/bilibili/Index-Translate/blob/main/inference/llm/call_api.py) | Fills `Index-Translate-35B-A3B`; no API key is required by the public example. |

Qwen and Volcano Ark default to Beijing; Tencent TokenHub defaults to Guangzhou. Kimi defaults to its China endpoint; international accounts can use `https://api.moonshot.ai/v1`. TokenHub Singapore accounts can use `https://tokenhub-intl.tencentmaas.com/v1`. Edit the address to match your account region, API product and key. These are the ordinary text-model APIs: Tencent speech AppID/SecretID/SecretKey, Baidu speech-translation AppID/AppKey and Doubao Speech keys are not substitutes. Ark plan subscriptions also use different endpoints from its ordinary API.

A preset does not save or connect. Selecting a preset for a different destination clears the entered key and prevents reuse of the old saved key; enter the text service’s key if needed, then save and check translation. Start and load local model servers first; Android also requires explicitly allowing local HTTP. The entries configure compatible APIs; selecting one does not verify account access, availability or translation speed.

The endpoint must support non-streaming Chat Completions and return `choices[0].message.content`. The service address can be an API base path such as `/v1` or the full `/chat/completions` path. Mimi appends only `/chat/completions`; **it does not add `/v1` automatically**. For example, `https://example.com/v1` produces requests to `https://example.com/v1/chat/completions`. Use HTTPS for remote services; HTTP is allowed for loopback addresses. Addresses cannot contain a username, password, query parameters, or fragment.

As of 2026-10-13, Bilibili's [official Index-Translate example](https://github.com/bilibili/Index-Translate/blob/main/inference/llm/call_api.py) provides this free public text translation endpoint without authentication:

| Mimi field | What to enter |
| --- | --- |
| Service address | `https://index-translate.bilibili.com/v1` |
| Model name | `Index-Translate-35B-A3B` |
| API key (optional) | Leave blank |

After saving, run the text translation connection check.

If a key was previously saved for this same address, choose **Remove translation key** and save. Simply leaving the input blank may retain the old key. Continued availability of the free endpoint depends on the upstream service. Index-Translate translates text only; cloud speech recognition may still incur charges.

<a id="original-only"></a>

### Original text only

In configurations that support independent text translation, enable **Skip translation** or choose **No translation (original only)** to stop text translation requests. On Android, this option is under **Text translation**.

**Subtitle display → Original only** changes only what is displayed; it does not disable translation requests. To reduce translation calls, use Skip translation or No translation as described above. Cloud recognition usage continues to accrue.

## Android setup notes

Android's built-in cloud speech services use the corresponding credentials described above. [OpenRouter](#openrouter) supports Simultaneous translation (Alpha) for direct speech translation. **OpenRouter → Speech recognition**, **OpenRouter → Realtime speech recognition (Alpha)**, and **Custom recognition (OpenAI-compatible HTTP)** can use a separate text translator, including the OpenRouter text preset.

Apple Speech, custom OpenAI Realtime and DashScope WebSocket recognition, and the optional custom endpoint field on built-in cloud services are still desktop-only. The [Alibaba Cloud table](#alibaba-cloud) describes the shared production models.

On a phone, `127.0.0.1` refers to the phone itself. To connect to ChatMock or DeepLX on a computer, normally use that computer's HTTPS service address. Local HTTP for independent text translation on Android requires explicit opt-in, while custom HTTP speech recognition accepts loopback HTTP (`localhost`, `127.0.0.1`, `[::1]`) directly. For emulator and USB development connections, see the [Android guide](../android/README.md#independent-text-translation).

<a id="troubleshooting"></a>

## Still not working?

| Problem | Check first |
| --- | --- |
| Authentication failure / 401 / 403 | Check that the key belongs to the correct product and is active, and that the project, account, region, and model permissions match |
| A key is saved, but the service reports that it is inactive or has insufficient quota | Confirm that you enabled the specific product described above; check trial expiry, resource-package eligibility, and postpaid activation |
| Model / deployment not found | Check model access for the account and region. Azure requires the actual deployment name; custom services require the actual model ID |
| Recognition produces original text but no translation | Check text translation separately. Confirm that Skip translation is off, No translation is not selected, and the target language is correct |
| Configuration saved, but no subtitles appear | Select the saved configuration, run any available connection checks, then start subtitles and play speech |
| One particular language fails | Check the specific model and API's support in [speech and language setup](speech-language-setup.md#english). An available UI option does not mean your account has access |

If the problem continues, report it in [Issues](https://github.com/yuxino/mimi/issues) with your Mimi version, operating system, service name, language pair, and sanitized error details. For audio permissions and installation problems, see the [usage guide](usage.md).

<a id="current-models"></a>

## Current models and request paths

This table describes the desktop app's default and optional request paths. Model IDs help you check access and understand usage. Built-in cloud speech services select their default model automatically and allow an optional same-protocol model ID override where supported (leave blank to use the default); Azure deployment names and independent text models use their corresponding fields. Providers can update models under the same ID, and an ID alone does not guarantee recognition quality or support for a particular language.

| Desktop service | Models or APIs used for recognition / original text and translation | How to select them in Mimi |
| --- | --- | --- |
| Alibaba Cloud — ASR + MT | Recognition: `qwen-audio-3.0-asr-flash-streaming`; default text translation: `qwen-mt-lite` | Built-in defaults with optional speech and Qwen-MT model overrides; the text translation service can be changed independently |
| Alibaba Cloud — LiveTranslate | `qwen3.8-livetranslate-flash-realtime`; original and translated text come from one realtime session | Select **Simultaneous translation** under **Recognition and translation** (optional model override); [setup](#alibaba-livetranslate) |
| Google Gemini — simultaneous translation | `gemini-4-live-translate`; original and translated text come from the same Live session | Select Simultaneous translation; built-in default with optional model override |
| Google Gemini — ASR + MT | Recognition: `gemini-3.5-transcribe-live`; text translation is configured separately | Select ASR + MT (optional recognition model override), then choose a text translator |
| Volcano Engine | Doubao Simultaneous Interpretation 2.0, resource ID `volc.service_type.10053`; `/api/v4/ast/v2/translate` | Built-in service endpoint; the request does not specify a public model ID |
| Tencent Cloud | ASR realtime speech translation; default translation model: `hunyuan-translation-lite` | Built-in default with optional translation model override; the service provides recognition without a separate ASR model ID in the request |
| Baidu Translate | Realtime speech translation at `/ws/realtime_speech_trans` | Built-in service endpoint; the request does not specify a public model ID |
| OpenAI — simultaneous translation | Translation: `gpt-realtime-translate`; original transcription: `gpt-realtime-whisper` | Select Simultaneous translation; built-in defaults with optional translation and source-transcription overrides |
| OpenAI — ASR + MT | Recognition: `gpt-live-transcribe`; text translation is configured separately | Select ASR + MT (optional recognition model override), then choose a text translator |
| Azure OpenAI — simultaneous translation | Translation: your deployment of `gpt-realtime-translate`; original text: your compatible realtime transcription deployment | Enter both actual deployment names |
| Azure OpenAI — ASR + MT | Recognition: your realtime transcription deployment; text translation is configured separately | Enter the resource endpoint, transcription deployment and key, then choose a text translator |
| xAI ASR | Recognition: `grok-voice-transcribe-2.0`; text translation is configured separately | Select ASR (optional recognition model override), then choose a text service and save each stage’s key |
| xAI Grok Voice | `grok-voice-latest`; recognition and translation share one Voice session | Existing Voice configurations retain this mode (optional model override) |
| [OpenRouter](#openrouter) — Speech recognition | `openai/whisper-1` by default for short audio segments | Fetch transcription models or enter a model ID. Add a text translator for translated captions |
| [OpenRouter](#openrouter) — Realtime speech recognition (Alpha, Mimi 1.8.2+) | `elevenlabs/scribe-v3-live` fixed streaming recognition | API key only. Add a text translator for translated captions |
| [OpenRouter](#openrouter) — Simultaneous translation (Alpha) | `x-ai/grok-voice` by default for direct speech translation | Requires access to a realtime translation model. Availability may change |
| Apple Speech | macOS `SpeechTranscriber` with downloaded language packs; text translation is configured separately | Select a local language pack; there is no cloud model ID |
| Custom Recognition (OpenAI-Compatible HTTP) | Recognition: `POST /audio/transcriptions` (local RMS VAD segmentation + the model ID you enter); text translation is configured separately | Includes Groq / SiliconFlow / OpenAI / OpenRouter / Faster-Whisper (Local) presets or a custom URL. OpenRouter sends base64 JSON; other addresses stay multipart. API key is optional except where the service requires one |
| Custom DashScope / OpenAI Realtime recognition | Recognition uses the model ID you enter; text translation is configured separately | Enter the endpoint and model yourself; API key required remotely, optional on loopback |

Alibaba Cloud’s ASR + MT mode uses `qwen-mt-lite` as its built-in text translator by default. It does not automatically switch to `qwen-mt-flash` or `qwen-mt-plus` for different recognition languages. In this mode, recognition receives a continuous audio stream over WebSocket, while remote independent text translation sends recognized text over HTTP. Apple Translation runs locally. Changing text translation does not change the recognition model.

Model and routing references: [New and existing desktop configurations](../src-tauri/src/settings_store/mod.rs) · [Shared service selection](../shared/mimi-runtime/src/clients/translation/translation_client.rs) · [Current translation modes](../shared/mimi-runtime/src/core/services/configuration.rs) · [Shared recognizers](../shared/mimi-runtime/src/clients/recognition/recognition_client.rs) · [Custom endpoint resolution](../shared/mimi-runtime/src/core/protocols/endpoint.rs) · [OpenAI-compatible HTTP ASR](../shared/mimi-runtime/src/core/protocols/recognition/openai_http_asr.rs) · [Provider protocols](../shared/mimi-runtime/src/core/protocols) · [Default Qwen-MT model](../shared/mimi-runtime/src/core/protocols/translation/qwen_mt.rs)

### Alibaba Cloud on Android

| Android mode | Current default models and requests |
| --- | --- |
| Simultaneous translation | Uses `qwen3.8-livetranslate-flash-realtime`; requires a Beijing workspace ID and key |
| ASR + MT | Uses the shared Audio3 recognizer (`qwen-audio-3.0-asr-flash-streaming`) and Qwen-MT; Lite is the default |
| ASR + MT with independent text translation / no translation | Uses the same Audio3 recognizer, then the selected text service if translation is enabled |

Production Android sessions use the same shared Rust provider factory as desktop. Historical Kotlin transport classes remain for offline regressions; their models are not the current production defaults. Saved advanced preferences do not override unsupported built-in transports. See [shared provider selection](../shared/mimi-runtime/src/clients/translation/translation_client.rs).

### Models used for independent text translation

| Text translation service | What Mimi selects |
| --- | --- |
| Alibaba Cloud two-stage mode (desktop / Android) | `qwen-mt-lite` |
| xAI Grok | Default `grok-4.3`; edit and save the model in the text translation service |
| Apple Translation | macOS Translation framework and downloaded system resources; no cloud model ID |
| DeepL | Official text translation API; Mimi does not specify `model_type` or a model ID |
| DeepLX | The `/translate` service at the configured address; Mimi does not select its upstream model |
| ChatMock / OpenAI-compatible API | The model ID you enter; there is no shared built-in default model |
| Index-Translate example | `Index-Translate-35B-A3B`, configured through the OpenAI-compatible API option |
| Skip translation / no translation | No text translation model is called |

Request references: [DeepL](../src-tauri/src/core/protocols/translation/deepl.rs) · [DeepLX](../src-tauri/src/core/protocols/translation/deeplx.rs) · [OpenAI-compatible text translation](../src-tauri/src/core/protocols/translation/openai_compatible.rs) · [Official Index example](https://github.com/bilibili/Index-Translate/blob/main/inference/llm/call_api.py)

Once configured, [start subtitles](#setup). For audio permissions, subtitle display, and saved sessions, see the [usage guide](usage.md).

[Back to services](#services) · [Back to home](../README.md)
