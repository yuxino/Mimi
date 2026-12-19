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
  <p><a href="https://github.com/yuxino/mimi/releases/latest"><strong>Tải xuống Mimi</strong></a> · <a href="https://mimi.yuxino.cn/en/">Trang web</a> · <a href="../usage.vi.md">Hướng dẫn sử dụng</a></p>
  <p>
    <a href="../../README_EN.md">English</a> · <a href="../../README.md">简体中文</a> · <a href="zh-TW.md">繁體中文</a> · <a href="ja.md">日本語</a> · <a href="th.md">ภาษาไทย</a> · <a href="ko.md">한국어</a> · <a href="fr.md">Français</a> · <a href="de.md">Deutsch</a> · <a href="ru.md">Русский</a> · <a href="es.md">Español</a> · <a href="pt-BR.md">Português (Brasil)</a> · <a href="it.md">Italiano</a> · <a href="vi.md"><strong>Tiếng Việt</strong></a> · <a href="id.md">Bahasa Indonesia</a> · <a href="tr.md">Türkçe</a> · <a href="pl.md">Polski</a> · <a href="nl.md">Nederlands</a> · <a href="uk.md">Українська</a>
  </p>
</div>

**Phụ đề dịch trực tiếp mà không cần thêm một gói đăng ký nào nữa.** Mimi là giải pháp thay thế miễn phí, mã nguồn mở cho các ứng dụng phụ đề trực tiếp trả phí. Kết nối dịch vụ nhận dạng giọng nói và dịch thuật của riêng bạn để thêm phụ đề vào video, livestream và lớp học trực tuyến.

<!-- mimi-preview:start -->
![Mimi — hội thoại tiếng Anh kèm phụ đề tiếng Việt](../assets/readme-preview-vi.webp)
<!-- mimi-preview:end -->

## Các tính năng nổi bật

- **Đọc song ngữ.** Theo dõi video, livestream và lớp học trực tuyến bằng phụ đề song ngữ, hoặc chỉ hiển thị bản dịch hay chỉ bản gốc.
- **Không che khuất hình ảnh.** Di chuyển vị trí phụ đề và tùy chỉnh cỡ chữ, màu sắc. Chế độ đắm chìm ẩn các nút điều khiển, còn chế độ bấm xuyên cho phép bạn thao tác với ứng dụng bên dưới.
- **Chọn nguồn âm thanh cần nghe.** Trên máy tính, thu âm thanh của riêng một ứng dụng trên macOS / Windows 11, hoặc một luồng phát riêng lẻ trên Linux.
- **Lưu lại để xem sau.** Trên máy tính, bật lưu phụ đề hoặc ghi âm để xuất phụ đề TXT / Markdown hoặc âm thanh WAV. Cả hai đều tắt theo mặc định.

## Bắt đầu nhanh

Các dịch vụ đám mây cần khóa API của riêng bạn và nhà cung cấp có thể tính phí theo mức sử dụng. Âm thanh được thu hoặc văn bản đã nhận dạng sẽ được gửi đến dịch vụ bạn chọn.

Các máy Mac dùng chip Apple Silicon được hỗ trợ trên macOS 26+ cũng có thể dùng [dịch vụ cục bộ của Apple (tiếng Anh)](../provider-setup.md#apple-speech) mà không cần khóa API sau khi tải xuống các gói ngôn ngữ cần thiết.

**Nhận dạng giọng nói OpenRouter:** OpenRouter là một tùy chọn nhà cung cấp riêng trong nhóm Dịch vụ đám mây, có biểu tượng thương hiệu riêng bên cạnh OpenAI, Gemini, xAI, Azure và những nhà cung cấp khác. Trên máy tính và Android, tùy chọn này đều nằm trong nhóm đó. Nhập khóa API OpenRouter của bạn; mô hình mặc định là `openai/whisper-1`. Điểm cuối cố định là `https://openrouter.ai/api/v1`, và âm thanh được gửi dưới dạng JSON mã hóa base64 đến `/api/v1/audio/transcriptions`. Văn bản đã nhận dạng được dịch bằng một dịch vụ dịch văn bản riêng (cài đặt sẵn văn bản OpenRouter hiện có vẫn dùng được để dịch).

1. **Tải xuống và cài đặt.** Chọn gói phù hợp với hệ điều hành trên [trang tải xuống](https://github.com/yuxino/mimi/releases/latest): DMG cho macOS 13+ (Apple Silicon hoặc Intel), EXE cho Windows x64, hoặc AppImage / DEB cho Linux x86_64. Với Android 10+, hãy làm theo [hướng dẫn cài đặt (tiếng Anh)](../../android/README.md#start).
2. **Thiết lập dịch vụ.** Mở Cài đặt → Mô hình & dịch vụ, thêm OpenAI, Gemini, xAI hoặc dịch vụ được hỗ trợ khác, nhập thông tin xác thực rồi lưu. [Hướng dẫn thiết lập (tiếng Anh)](../provider-setup.md#choose) giải thích cách lấy và nhập thông tin.
3. **Chọn âm thanh và ngôn ngữ.** Mở Âm thanh & ngôn ngữ rồi chọn ngôn ngữ nói và ngôn ngữ dịch. Âm thanh máy tính được chọn mặc định. Chọn Micrô để dịch giọng nói của chính bạn, hoặc chọn cả hai nguồn.
4. **Bắt đầu phụ đề.** Bật Phụ đề trực tiếp trên trang Phụ đề, cấp các quyền được yêu cầu rồi phát video, livestream hoặc nội dung khác có lời nói.

## Cần trợ giúp?

[Hướng dẫn sử dụng](../usage.vi.md) bao gồm cài đặt, cấp quyền, hiển thị và lưu trữ. Nếu phụ đề không xuất hiện, hãy bắt đầu từ mục [lỗi nhận dạng](../usage.vi.md#errors). Bạn cũng có thể [báo cáo sự cố](https://github.com/yuxino/mimi/issues).

## Đóng góp

Chúng tôi hoan nghênh các pull request và đóng góp có sự hỗ trợ của AI. Xem [hướng dẫn đóng góp (tiếng Anh và tiếng Trung)](../../.github/CONTRIBUTING.md) để bắt đầu.

<details>
<summary>Người đóng góp và cộng đồng</summary>

## Người đóng góp

Cảm ơn tất cả mọi người đã viết mã, báo lỗi, dùng thử Mimi hoặc chia sẻ ứng dụng (๑•̀ㅂ•́)و✧

Đặc biệt cảm ơn [@yebuwudong](https://github.com/yebuwudong) với [ứng dụng Android](https://github.com/yuxino/mimi/pull/37), và [@LLLin000](https://github.com/LLLin000) với [hiệu ứng chuyển động phụ đề](https://github.com/yuxino/mimi/pull/67) cùng [các cải tiến âm thanh trên Windows](https://github.com/yuxino/mimi/pull/89).

Cũng xin cảm ơn [@Chtholly000](https://github.com/Chtholly000) đã cải thiện [phụ đề liên tục của Gemini và cơ chế luân chuyển kết nối theo lịch](https://github.com/yuxino/Mimi/pull/176).

Cảm ơn [@EmmetZ](https://github.com/EmmetZ) đã sửa [điều khiển lớp phủ Wayland](https://github.com/yuxino/Mimi/pull/242), đồng thời bổ sung [thu luồng phát riêng lẻ trên Linux](https://github.com/yuxino/Mimi/pull/275) và [biểu tượng ứng dụng cho luồng phát](https://github.com/yuxino/Mimi/pull/304).

Cảm ơn [@wangmian0](https://github.com/wangmian0) đã [tắt chế độ suy luận trong dịch phụ đề trực tiếp với DeepSeek](https://github.com/yuxino/Mimi/pull/270).

Cảm ơn [@hubumulity](https://github.com/hubumulity) với [tùy chọn số lượng phụ đề hiển thị](https://github.com/yuxino/Mimi/pull/303).

Cảm ơn [@ryannyui](https://github.com/ryannyui) với [các bản sửa lỗi tương thích đồ họa cho Linux AppImage và nâng cấp bộ công cụ biên dịch](https://github.com/yuxino/Mimi/pull/312).

Cảm ơn [@djdjfjfkeocj](https://github.com/djdjfjfkeocj) đã đề xuất nhận dạng giọng nói OpenRouter và chia sẻ tài liệu API.

<p>
  <a href="https://github.com/yuxino"><img src="../assets/contributors/yuxino.svg" width="40" height="40" alt="@yuxino"></a>
  <a href="https://github.com/LLLin000"><img src="../assets/contributors/LLLin000.svg" width="40" height="40" alt="@LLLin000"></a>
  <a href="https://github.com/yebuwudong"><img src="../assets/contributors/yebuwudong.svg" width="40" height="40" alt="@yebuwudong"></a>
  <a href="https://github.com/Chtholly000"><img src="../assets/contributors/Chtholly000.svg" width="40" height="40" alt="@Chtholly000"></a>
  <a href="https://github.com/inhome"><img src="../assets/contributors/inhome.svg" width="40" height="40" alt="@inhome"></a>
  <a href="https://github.com/EmmetZ"><img src="../assets/contributors/EmmetZ.svg" width="40" height="40" alt="@EmmetZ"></a>
  <a href="https://github.com/wangmian0"><img src="../assets/contributors/wangmian0.svg" width="40" height="40" alt="@wangmian0"></a>
  <a href="https://github.com/hubumulity"><img src="../assets/contributors/hubumulity.svg" width="40" height="40" alt="@hubumulity"></a>
  <a href="https://github.com/ryannyui"><img src="../assets/contributors/ryannyui.svg" width="40" height="40" alt="@ryannyui"></a>
  <a href="https://github.com/djdjfjfkeocj"><img src="../assets/contributors/djdjfjfkeocj.svg" width="40" height="40" alt="@djdjfjfkeocj"></a>
</p>

[Tất cả người đóng góp](https://github.com/yuxino/mimi/graphs/contributors)

## Cộng đồng

Cảm ơn cộng đồng tại [V2EX](https://www.v2ex.com/), [LINUX DO](https://linux.do/), [Appinn](https://meta.appinn.net/), [NodeLoc](https://www.nodeloc.com/), [Solo](https://solo.xin/), [Xinquji](https://xinquji.com/posts/859305) và [Eleduck](https://eleduck.com/) đã dùng thử Mimi, đóng góp phản hồi và giới thiệu rộng rãi.

</details>

[MIT](../../LICENSE) © 2026 yuxino
