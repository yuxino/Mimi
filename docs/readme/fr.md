<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>Des sous-titres traduits en direct pour les vidéos que vous regardez.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Dernière version"></a>
    <a href="https://github.com/yuxino/mimi/stargazers"><img src="https://img.shields.io/github/stars/yuxino/mimi?style=flat&amp;logo=github&amp;color=e889b5" alt="GitHub Stars"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=555&amp;color=e889b5" alt="Nombre total de téléchargements"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="État de la CI sur main"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="Licence MIT"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Télécharger Mimi</strong></a> · <a href="https://mimi.yuxino.cn/fr/">Site web</a> · <a href="../usage.fr.md">Mode d’emploi</a> · <a href="../provider-setup.md#choose">Configuration</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md"><strong>Français</strong></a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md">Tiếng Việt</a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a> · <a href="ar.md" dir="rtl">العربية</a>
  </p>
</div>

<p align="center"><strong>Ordinateur</strong></p>

<!-- mimi-preview:start -->
![Mimi — dialogue anglais avec sous-titres français](../assets/readme-preview-fr.webp)
<!-- mimi-preview:end -->

<p align="center"><strong>Android</strong> · <a href="https://mimi.yuxino.cn/fr/?lang=fr#android-setup">Voir l’écran d’accueil de Mimi</a></p>

<p align="center" dir="ltr">
  <img width="648" src="../assets/android/fr-overlay.webp" alt="Sous-titres flottants bilingues en mode paysage">
  <img width="164" src="../assets/android/fr-style.webp" alt="Réglages des sous-titres">
</p>

<p align="center"><em>Captures réalisées sur un émulateur Android 15. Les deux aperçus utilisent un dialogue d’exemple.</em></p>

## Téléchargement

<p>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/macos.svg" height="90" alt="macOS 13+ (DMG)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/windows.svg" height="90" alt="Windows x64 (EXE / MSI / ZIP)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/linux.svg" height="90" alt="Linux x86_64 (AppImage / DEB)"></a>
  <a href="../../android/README.md#start"><img src="../assets/platforms/android.svg" height="90" alt="Android 10+ (APK)"></a>
</p>

[Configuration](../provider-setup.md#choose) · [Mode d’emploi](../usage.fr.md) · [Contribuer](../../.github/CONTRIBUTING.md) · [Sécurité](../../.github/SECURITY.md)

## Points clés

- **Sous-titres bilingues en direct** : bilingue, traduction ou original au choix, fenêtre épinglée et clic traversant
- **Capture par application** : une seule app (macOS / Win 11), un flux (Linux), micro ou les deux à la fois
- **Logiciel libre et gratuit.** Les services cloud nécessitent vos propres identifiants et peuvent facturer l’utilisation. Sur un Mac avec puce Apple sous macOS 26 ou version ultérieure, les packs de langues compatibles permettent la reconnaissance vocale et la traduction en local.
- **La sauvegarde des sous-titres est désactivée par défaut.** Sur ordinateur et sur Android, vous pouvez les sauvegarder et les exporter en TXT ou Markdown. Sur ordinateur, l’enregistrement audio est également désactivé par défaut. Le son du système et celui du micro se partagent une limite de 1 GiB par session. Vous pouvez exporter chaque piste dans un fichier WAV distinct.

## Fournisseurs

Deux façons simples d’utiliser Mimi :

- **Traduction directe** : `Audio → Original + Traduction` en un seul service, le plus simple
- **Reconnaissance + Traduction** : `Audio → Reconnaissance vocale → Traduction texte`, mixez librement vos modèles ou gardez l’original seul

**Services vocaux**

Sélectionnez un logo pour consulter le guide de configuration. Les modes et les langues varient selon le service.

<p>
  <a href="../provider-setup.md#openai-realtime"><img src="../assets/providers/openai.svg" height="48" alt="OpenAI"></a>
  <a href="../provider-setup.md#google-gemini"><img src="../assets/providers/gemini.svg" height="48" alt="Google Gemini"></a>
  <a href="../provider-setup.md#xai-grok"><img src="../assets/providers/xai.svg" height="48" alt="xAI Grok"></a>
  <a href="../provider-setup.md#openrouter"><img src="../assets/providers/openrouter.svg" height="48" alt="OpenRouter"></a>
  <a href="../provider-setup.md#azure-openai"><img src="../assets/providers/azure.svg" height="48" alt="Azure OpenAI"></a>
  <a href="../provider-setup.md#alibaba-cloud"><img src="../assets/providers/alibaba-cloud.svg" height="48" alt="Alibaba Cloud"></a>
  <a href="../provider-setup.md#volcano-engine"><img src="../assets/providers/volcano-engine.svg" height="48" alt="Volcano Engine"></a>
  <a href="../provider-setup.md#tencent-cloud"><img src="../assets/providers/tencent-cloud.svg" height="48" alt="Tencent Cloud"></a>
  <a href="../provider-setup.md#baidu-translate"><img src="../assets/providers/baidu-translate.svg" height="48" alt="Baidu Translate"></a>
  <a href="../provider-setup.md#apple-speech"><img src="../assets/providers/apple-speech.svg" height="48" alt="Apple Speech"></a>
</p>

Prend aussi en charge la [reconnaissance personnalisée](../provider-setup.md#custom-recognition) (HTTP compatible OpenAI : OpenAI / OpenRouter / Groq / SiliconFlow / Faster-Whisper local, et Realtime / DashScope WS) et les [endpoints personnalisés](../provider-setup.md#custom-endpoint).

**Traduction de texte** (à associer au mode Reconnaissance + Traduction)

<p>
  <a href="../provider-setup.md#deepl"><img src="../assets/providers/deepl.svg" height="48" alt="DeepL"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/deepseek.svg" height="48" alt="DeepSeek"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/qwen.svg" height="48" alt="Qwen"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/kimi.svg" height="48" alt="Kimi"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/siliconflow.svg" height="48" alt="SiliconFlow"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/index-translate.svg" height="48" alt="Index-Translate"></a>
  <a href="../provider-setup.md#apple-translation"><img src="../assets/providers/apple-translate.svg" height="48" alt="Apple Translate"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/ollama.svg" height="48" alt="Ollama"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/lm-studio.svg" height="48" alt="LM Studio"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/tokenhub.svg" height="48" alt="TokenHub"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/qianfan.svg" height="48" alt="Qianfan"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/volcano-ark.svg" height="48" alt="Volcano Ark"></a>
</p>

Prend aussi en charge OpenAI / Gemini / xAI Grok / OpenRouter, [DeepLX](../provider-setup.md#deeplx), [ChatMock](../provider-setup.md#chatmock) et toute [API compatible OpenAI](../provider-setup.md#openai-compatible).

## Star History

Si Mimi vous est utile, pensez à laisser une **Star** !

<a href="https://www.star-history.com/#yuxino/mimi&amp;Date">
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
</a>

---

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
