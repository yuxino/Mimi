<div align="center">
  <img src="../../src-tauri/icons/128x128@2x.png" width="96" alt="mimi">
  <h1>Mimi</h1>
  <p>Phụ đề dịch trực tiếp cho video, livestream và lớp học trực tuyến.</p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/github/v/release/yuxino/mimi?style=flat&amp;logo=github&amp;logoColor=white" alt="Bản phát hành mới nhất"></a>
    <a href="https://github.com/yuxino/mimi/releases"><img src="https://img.shields.io/github/downloads/yuxino/mimi/total?style=flat&amp;labelColor=a85f82&amp;color=e889b5" alt="Tổng lượt tải xuống"></a>
    <a href="https://github.com/yuxino/mimi/actions/workflows/ci.yml?query=branch%3Amain"><img src="https://img.shields.io/github/actions/workflow/status/yuxino/mimi/ci.yml?style=flat&amp;logo=githubactions&amp;logoColor=white&amp;branch=main&amp;event=push&amp;label=CI" alt="Trạng thái CI trên nhánh main"></a>
    <a href="../../LICENSE"><img src="https://img.shields.io/github/license/yuxino/mimi?style=flat&amp;logo=opensourceinitiative&amp;logoColor=white" alt="Giấy phép MIT"></a>
  </p>
  <p>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/macOS-13%2B-555?style=flat&amp;logo=apple&amp;logoColor=white" alt="macOS 13+"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Windows-x64-0078D4?style=flat&amp;logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0wIDBoMTF2MTFIMHptMTMgMGgxMXYxMUgxM3pNMCAxM2gxMXYxMUgwem0xMyAwaDExdjExSDEzeiIvPjwvc3ZnPg%3D%3D&amp;logoColor=white" alt="Windows x64"></a>
    <a href="https://github.com/yuxino/mimi/releases/latest"><img src="https://img.shields.io/badge/Linux-x86__64-FCC624?style=flat&amp;logo=linux&amp;logoColor=white" alt="Linux"></a>
    <a href="../../android/README.md"><img src="https://img.shields.io/badge/Android-app-3DDC84?style=flat&amp;logo=android&amp;logoColor=white" alt="Android"></a>
  </p>
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Tải xuống Mimi</strong></a> · <a href="https://mimi.yuxino.cn/en/">Trang web</a> · <a href="../usage.vi.md">Hướng dẫn sử dụng</a> · <a href="../provider-setup.md#choose">Cấu hình dịch vụ</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md"><strong>Tiếng Việt</strong></a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a>
  </p>
</div>

**Phụ đề dịch trực tiếp mà không cần thêm một gói đăng ký nào nữa.** Mimi là giải pháp thay thế miễn phí, mã nguồn mở cho các ứng dụng phụ đề trực tiếp trả phí. Kết nối dịch vụ nhận dạng giọng nói và dịch thuật của riêng bạn để thêm phụ đề vào video, livestream và lớp học trực tuyến.

<!-- mimi-preview:start -->
![Mimi — hội thoại tiếng Anh kèm phụ đề tiếng Việt](../assets/readme-preview-vi.webp)
<!-- mimi-preview:end -->

## Tính năng nổi bật

<table>
  <tr>
    <td width="50%">
      <strong>Phụ đề song ngữ trực tiếp</strong><br>
      Hiển thị phụ đề tức thì cho video, livestream và lớp học trực tuyến. Chuyển đổi song ngữ, chỉ bản dịch hoặc chỉ nguyên bản bất cứ lúc nào, hỗ trợ khóa khung và nhấn xuyên.
    </td>
    <td width="50%">
      <strong>Thu âm theo từng ứng dụng</strong><br>
      Trên máy tính có thể chỉ nghe một ứng dụng cụ thể (macOS / Windows 11) hoặc một luồng phát riêng (Linux); hỗ trợ micrô hoặc chạy đồng thời cả hai nguồn.
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Dùng API key của bạn, không phí thuê bao</strong><br>
      Miễn phí và mã nguồn mở. Dùng dịch đồng thời trọn gói, tự phối ghép nhận dạng giọng nói và dịch văn bản, hoặc chạy cục bộ không cần key trên Mac Apple Silicon.
    </td>
    <td width="50%">
      <strong>Mặc định không lưu, ghi chú khi cần</strong><br>
      Mặc định không lưu phụ đề hay bản ghi âm. Trên máy tính bạn có thể bật lưu bất cứ lúc nào để tìm kiếm, xuất TXT / Markdown hoặc nghe lại WAV.
    </td>
  </tr>
</table>

## Nhà cung cấp hỗ trợ

Chỉ cần thiết lập dịch vụ bạn muốn dùng. Nhấp vào biểu tượng bất kỳ để xem [hướng dẫn thiết lập (tiếng Anh)](../provider-setup.md#choose).

### Nhận dạng giọng nói & dịch đồng thời

> **Dịch đồng thời** trả về cả nguyên bản và bản dịch từ một dịch vụ duy nhất. Các chế độ **nhận dạng giọng nói** có thể ghép tự do với bất kỳ dịch vụ dịch văn bản nào bên dưới hoặc chỉ hiện nguyên bản.

<table>
  <tr>
    <td align="center" width="20%">
      <a href="../provider-setup.md#openai-realtime"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/openai-white.svg"><img src="../../src/assets/providers/openai-black.svg" height="34" alt="OpenAI"></picture><br><strong>OpenAI</strong></a><br><sub>Trực tiếp · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#google-gemini"><img src="../../src/assets/providers/gemini.svg" height="28" alt="Google Gemini"><br><strong>Google Gemini</strong></a><br><sub>Trực tiếp · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#xai-grok"><img src="../../src/assets/providers/xai.png" height="28" alt="xAI Grok"><br><strong>xAI Grok</strong></a><br><sub>ASR luồng · Dịch</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#openrouter"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/openrouter-white.svg"><img src="../../src/assets/providers/openrouter.svg" height="24" alt="OpenRouter"></picture><br><strong>OpenRouter</strong></a><br><sub>ASR · Thời gian thực · Trực tiếp</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#azure-openai"><img src="../../src/assets/providers/azure.svg" height="28" alt="Azure OpenAI"><br><strong>Azure OpenAI</strong></a><br><sub>Trực tiếp · ASR</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="20%">
      <a href="../provider-setup.md#alibaba-cloud"><img src="../../src/assets/providers/alibaba-cloud.svg" height="24" alt="Alibaba Cloud"><br><strong>Alibaba Cloud</strong></a><br><sub>Trực tiếp · ASR</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#volcano-engine"><img src="../../src/assets/providers/volcano-engine.png" height="28" alt="Volcano Engine"><br><strong>Volcano Engine</strong></a><br><sub>Dịch đồng thời 2.0</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#tencent-cloud"><img src="../../src/assets/providers/tencent-cloud.svg" height="24" alt="Tencent Cloud"><br><strong>Tencent Cloud</strong></a><br><sub>Dịch giọng nói</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#baidu-translate"><img src="../../src/assets/providers/baidu-translate.jpg" height="28" alt="Baidu Translate"><br><strong>Baidu Translate</strong></a><br><sub>Dịch giọng nói</sub>
    </td>
    <td align="center" width="20%">
      <a href="../provider-setup.md#apple-speech"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/apple-white.svg"><img src="../../src/assets/providers/apple-black.svg" height="28" alt="Apple Speech"></picture><br><strong>Apple Speech</strong></a><br><sub>Cục bộ Mac · Không cần key</sub>
    </td>
  </tr>
</table>

Cũng hỗ trợ **[nhận dạng giọng nói tùy chỉnh](../provider-setup.md#custom-recognition)** (HTTP tương thích OpenAI có sẵn mẫu nhanh cho Groq, SiliconFlow và Faster-Whisper cục bộ, cùng WebSocket OpenAI Realtime / DashScope) và [endpoint tùy chỉnh](../provider-setup.md#custom-endpoint) trên máy tính.

### Dịch văn bản độc lập

> Tự do phối ghép với chế độ nhận dạng giọng nói (dịch vụ cục bộ của Apple và một số tuyến tùy chỉnh chỉ có trên máy tính).

<table>
  <tr>
    <td align="center" width="16%">
      <a href="../provider-setup.md#deepl"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/deepl-white.svg"><img src="../../src/assets/providers/deepl-blue.svg" height="28" alt="DeepL"></picture><br><strong>DeepL</strong></a><br><sub>API chính thức</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/deepseek.svg" height="28" alt="DeepSeek"><br><strong>DeepSeek</strong></a><br><sub>Mẫu nhanh</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/qwen.png" height="28" alt="Qwen"><br><strong>Qwen</strong></a><br><sub>Mẫu nhanh</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/kimi-dark.svg"><img src="../../src/assets/providers/kimi.svg" height="28" alt="Kimi"></picture><br><strong>Kimi</strong></a><br><sub>Mẫu nhanh</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/siliconflow-white.svg"><img src="../../src/assets/providers/siliconflow.svg" height="20" alt="SiliconFlow"></picture><br><strong>SiliconFlow</strong></a><br><sub>Mẫu nhanh</sub>
    </td>
    <td align="center" width="18%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/bilibili.png" height="32" alt="Index-Translate"><br><strong>Index-Translate</strong></a><br><sub>Bản công khai miễn phí</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="16%">
      <a href="../provider-setup.md#apple-translation"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/apple-white.svg"><img src="../../src/assets/providers/apple-black.svg" height="28" alt="Apple Translate"></picture><br><strong>Apple Translate</strong></a><br><sub>Cục bộ Mac · Không cần key</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../assets/ollama-dark.svg"><img src="../../src/assets/providers/ollama.svg" height="28" alt="Ollama"></picture><br><strong>Ollama</strong></a><br><sub>Ngoại tuyến cục bộ</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><picture><source media="(prefers-color-scheme: dark)" srcset="../../src/assets/providers/lm-studio-white.svg"><img src="../../src/assets/providers/lm-studio.svg" height="28" alt="LM Studio"></picture><br><strong>LM Studio</strong></a><br><sub>Ngoại tuyến cục bộ</sub>
    </td>
    <td align="center" width="16%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/tencent-cloud.svg" height="24" alt="TokenHub"><br><strong>TokenHub</strong></a><br><sub>Mẫu nhanh</sub>
    </td>
    <td align="center" width="17%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/baidu-qianfan.png" height="28" alt="Qianfan"><br><strong>Qianfan</strong></a><br><sub>Mẫu nhanh</sub>
    </td>
    <td align="center" width="18%">
      <a href="../provider-setup.md#openai-compatible"><img src="../../src/assets/providers/volcano-engine.png" height="28" alt="Volcano Ark"><br><strong>Volcano Ark</strong></a><br><sub>Mẫu nhanh</sub>
    </td>
  </tr>
</table>

Hỗ trợ thêm dịch văn bản **OpenAI, Gemini, xAI Grok, OpenRouter**, **[DeepLX](../provider-setup.md#deeplx)**, **[ChatMock](../provider-setup.md#chatmock)** và mọi **[endpoint tương thích OpenAI](../provider-setup.md#openai-compatible)**.

## Bắt đầu trong 3 bước

1. **Tải xuống và cài đặt**: chọn gói phù hợp tại [Releases](https://github.com/yuxino/mimi/releases/latest) (macOS 13+ DMG, Windows x64 EXE / ZIP, Linux AppImage / DEB), hoặc xem [hướng dẫn Android 10+](../../android/README.md#start).
2. **Thêm dịch vụ**: mở **Cài đặt → Mô hình & Dịch vụ**, chọn nhà cung cấp và lưu API key — hoặc bật [dịch vụ cục bộ của Apple](../provider-setup.md#apple-speech) trên Mac Apple Silicon (macOS 26+).
3. **Bật phụ đề**: chọn nguồn âm thanh và ngôn ngữ, bật **Phụ đề trực tiếp** rồi phát nội dung có lời nói.

> Dịch vụ đám mây cần API key riêng và có thể phát sinh chi phí; âm thanh hoặc văn bản nhận dạng được gửi tới dịch vụ bạn chọn. Xem quyền truy cập và cách xử lý sự cố trong [hướng dẫn sử dụng](../usage.vi.md) và [lỗi nhận dạng](../usage.vi.md#errors).

## Star History

<a href="https://www.star-history.com/#yuxino/mimi&amp;Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date&amp;theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=yuxino/mimi&amp;type=Date" />
  </picture>
</a>

---

<p align="center">
  <a href="../usage.vi.md">Hướng dẫn sử dụng</a> ·
  <a href="../provider-setup.md#choose">Cấu hình dịch vụ</a> ·
  <a href="../../.github/CONTRIBUTING.md">Đóng góp</a> ·
  <a href="../../.github/SECURITY.md">Bảo mật</a> ·
  <a href="https://github.com/yuxino/mimi/issues">Báo lỗi</a>
</p>

<p align="center"><a href="../../LICENSE">MIT</a> © 2026 yuxino</p>
