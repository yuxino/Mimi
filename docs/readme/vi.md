<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>Phụ đề dịch trực tiếp cho video, livestream và lớp học trực tuyến.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Bản phát hành mới nhất"></a>
    <a href="https://github.com/yuxino/mimi/stargazers"><img src="https://img.shields.io/github/stars/yuxino/mimi?style=flat&amp;logo=github&amp;color=e889b5" alt="GitHub Stars"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=555&amp;color=e889b5" alt="Tổng lượt tải xuống"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="Trạng thái CI trên nhánh main"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="Giấy phép MIT"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Tải xuống Mimi</strong></a> · <a href="https://mimi.yuxino.cn/en/">Trang web</a> · <a href="../usage.vi.md">Hướng dẫn sử dụng</a> · <a href="../provider-setup.md#choose">Cấu hình dịch vụ</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md"><strong>Tiếng Việt</strong></a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a>
  </p>
</div>

<!-- mimi-preview:start -->
![Mimi — hội thoại tiếng Anh kèm phụ đề tiếng Việt](../assets/readme-preview-vi.webp)
<!-- mimi-preview:end -->

## Tải xuống

<p>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/macos.svg" height="38" alt="macOS 13+ (DMG)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/windows.svg" height="38" alt="Windows x64 (EXE / ZIP)"></a>
  <a href="https://github.com/yuxino/mimi/releases/latest"><img src="../assets/platforms/linux.svg" height="38" alt="Linux x86_64 (AppImage / DEB)"></a>
  <a href="../../android/README.md#start"><img src="../assets/platforms/android.svg" height="38" alt="Android 10+ (APK)"></a>
</p>

[Cấu hình dịch vụ](../provider-setup.md#choose) · [Hướng dẫn sử dụng](../usage.vi.md) · [Đóng góp](../../.github/CONTRIBUTING.md) · [Bảo mật](../../.github/SECURITY.md)

## Tính năng

- **Phụ đề song ngữ trực tiếp**: chuyển song ngữ / bản dịch / nguyên bản tức thì, ghim nổi & nhấn xuyên
- **Thu âm theo từng ứng dụng**: một app (macOS / Win 11), một luồng (Linux), micrô hoặc cả hai
- **Miễn phí, mã nguồn mở & BYOK**: không phí thuê bao; Mac Apple Silicon (macOS 26+) chạy cục bộ không cần key
- **Mặc định không lưu**: tùy chọn lưu trên máy tính và xuất TXT / Markdown / WAV

## Nhà cung cấp

Hai cách dùng đơn giản, chọn cách phù hợp với bạn:

- **Dịch trực tiếp (1 bước)**: `Âm thanh → Nguyên bản + Bản dịch` trong một dịch vụ, cài đặt nhanh nhất
- **Nhận dạng + Dịch**: `Âm thanh → Nhận dạng giọng nói → Dịch văn bản`, tự do phối ghép hoặc chỉ hiện nguyên bản

**Dịch vụ giọng nói** (nhấp biểu tượng để cấu hình; hầu hết hỗ trợ cả hai chế độ)

<p>
  <a href="../provider-setup.md#openai-realtime"><img src="../assets/providers/openai.svg" height="36" alt="OpenAI"></a>
  <a href="../provider-setup.md#google-gemini"><img src="../assets/providers/gemini.svg" height="36" alt="Google Gemini"></a>
  <a href="../provider-setup.md#xai-grok"><img src="../assets/providers/xai.svg" height="36" alt="xAI Grok"></a>
  <a href="../provider-setup.md#openrouter"><img src="../assets/providers/openrouter.svg" height="36" alt="OpenRouter"></a>
  <a href="../provider-setup.md#azure-openai"><img src="../assets/providers/azure.svg" height="36" alt="Azure OpenAI"></a>
  <a href="../provider-setup.md#alibaba-cloud"><img src="../assets/providers/alibaba-cloud.svg" height="36" alt="Alibaba Cloud"></a>
  <a href="../provider-setup.md#volcano-engine"><img src="../assets/providers/volcano-engine.svg" height="36" alt="Volcano Engine"></a>
  <a href="../provider-setup.md#tencent-cloud"><img src="../assets/providers/tencent-cloud.svg" height="36" alt="Tencent Cloud"></a>
  <a href="../provider-setup.md#baidu-translate"><img src="../assets/providers/baidu-translate.svg" height="36" alt="Baidu Translate"></a>
  <a href="../provider-setup.md#apple-speech"><img src="../assets/providers/apple-speech.svg" height="36" alt="Apple Speech"></a>
</p>

Cũng hỗ trợ [nhận dạng giọng nói tùy chỉnh](../provider-setup.md#custom-recognition) (HTTP tương thích OpenAI: Groq / SiliconFlow / Faster-Whisper cục bộ, và Realtime / DashScope WS) cùng [endpoint tùy chỉnh](../provider-setup.md#custom-endpoint).

**Dịch văn bản** (phối ghép cùng Nhận dạng + Dịch)

<p>
  <a href="../provider-setup.md#deepl"><img src="../assets/providers/deepl.svg" height="36" alt="DeepL"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/deepseek.svg" height="36" alt="DeepSeek"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/qwen.svg" height="36" alt="Qwen"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/kimi.svg" height="36" alt="Kimi"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/siliconflow.svg" height="36" alt="SiliconFlow"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/index-translate.svg" height="36" alt="Index-Translate"></a>
  <a href="../provider-setup.md#apple-translation"><img src="../assets/providers/apple-translate.svg" height="36" alt="Apple Translate"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/ollama.svg" height="36" alt="Ollama"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/lm-studio.svg" height="36" alt="LM Studio"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/tokenhub.svg" height="36" alt="TokenHub"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/qianfan.svg" height="36" alt="Qianfan"></a>
  <a href="../provider-setup.md#openai-compatible"><img src="../assets/providers/volcano-ark.svg" height="36" alt="Volcano Ark"></a>
</p>

Hỗ trợ thêm OpenAI / Gemini / xAI Grok / OpenRouter, [DeepLX](../provider-setup.md#deeplx), [ChatMock](../provider-setup.md#chatmock) và mọi [API tương thích OpenAI](../provider-setup.md#openai-compatible).

## Star History

Nếu Mimi hữu ích với bạn, hãy tặng dự án một **Star** ⭐ nhé!

<a href="https://www.star-history.com/#yuxino/mimi&amp;Date">
  <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
</a>

---

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
