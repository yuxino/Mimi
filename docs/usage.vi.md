# Cách dùng Mimi

[Về README](readme/vi.md)

[English](usage.md) · [简体中文](usage.zh-CN.md) · [繁體中文](usage.zh-TW.md) · [日本語](usage.ja.md) · [ภาษาไทย](usage.th.md) · [한국어](usage.ko.md) · [Français](usage.fr.md) · [Deutsch](usage.de.md) · [Русский](usage.ru.md) · [Español](usage.es.md) · [Português (Brasil)](usage.pt-BR.md) · [Italiano](usage.it.md) · [Tiếng Việt](usage.vi.md) · [Bahasa Indonesia](usage.id.md) · [Türkçe](usage.tr.md) · [Polski](usage.pl.md) · [Nederlands](usage.nl.md) · [Українська](usage.uk.md) · [Bahasa Melayu](usage.ms.md)

Liên kết kích hoạt, trường thông tin xác thực và mẫu hiện tại nằm trong [hướng dẫn cấu hình dịch vụ (tiếng Anh)](provider-setup.md#services).

Bạn cần:

- [Cài đặt và cập nhật](#start)
- [Hiển thị phụ đề](#subtitles)
- [Âm thanh và phiên đã lưu](#saving)
- [Lỗi nhận dạng](#errors)

Các phiên bản cũ gọi Mô hình & dịch vụ là «Giọng nói và dịch».

<a id="start"></a>

## Cài đặt và cập nhật

**Android 10+** · Trong **Dịch vụ**, chọn dịch vụ nhận dạng giọng nói rồi lưu cấu hình. Trong **Phụ đề**, chọn nguồn vào âm thanh và ngôn ngữ. [Hướng dẫn cho Android (tiếng Anh)](../android/README.md#start)

**macOS · Windows · Linux**

1. Tải DMG Apple silicon hoặc Intel cho macOS, EXE, MSI hoặc ZIP di động cho Windows x64, hoặc .deb / AppImage cho Linux x86_64 từ [bản phát hành mới nhất](https://github.com/yuxino/mimi/releases/latest), hoặc biên dịch từ mã nguồn.
2. <a id="desktop-service"></a>Mở Cài đặt → Mô hình & dịch vụ, thêm một cấu hình, nhập thông tin xác thực mà dịch vụ yêu cầu rồi lưu. Chọn ngôn ngữ nhận dạng và ngôn ngữ dịch.
3. Phát nội dung có tiếng nói và bật Phụ đề trực tiếp trong Phụ đề. Bạn cũng có thể bắt đầu từ menu gốc của biểu tượng mimi trên thanh menu hoặc khay hệ thống. Trên macOS 14.2+, thu Tất cả ứng dụng hoặc một ứng dụng cụ thể hỗ trợ Chỉ ghi âm thanh hệ thống. Quyền màn hình đã cấp được dùng lại, không xin thêm quyền chỉ dành cho âm thanh. macOS 13–14.1 cần Ghi màn hình và âm thanh hệ thống.

Biểu tượng khay dùng menu hệ thống để bắt đầu hoặc dừng phụ đề, chế độ hiển thị, Cài đặt và Thoát; trên macOS còn có Hiện trong Dock. Cấu hình dịch vụ, ngôn ngữ, khóa và chế độ đắm chìm trong Cài đặt. Máy Mac được hỗ trợ có thể dùng nhận dạng giọng nói cục bộ miễn phí của Apple mà không cần khóa API; hãy chuẩn bị gói ngôn ngữ và chọn dịch văn bản riêng.

Dịch vụ đám mây cần thông tin xác thực API của bạn; việc dùng có thể bị tính phí. Thông tin xác thực trên máy tính nằm trong tệp văn bản riêng, được bảo vệ bằng quyền tệp cục bộ.

Trên macOS, bản cài Windows và AppImage Linux, mở Cài đặt → Chung → Cập nhật phần mềm. Mimi tải bản cập nhật kèm tiến trình rồi để bạn cài. Windows mở lại Mimi khi xong; macOS và AppImage Linux có thao tác riêng để khởi động lại và hoàn tất cập nhật. Các phiên bản cũ hơn v1.3.8 cần cài thủ công một lần để bật cập nhật trong ứng dụng.

Xem [cấu hình dịch vụ giọng nói và tham số ngôn ngữ (tiếng Anh)](speech-language-setup.md#english) để biết ví dụ WebSocket tùy chỉnh, phát hiện tự động so với gợi ý, và phạm vi ngôn ngữ của từng tích hợp.

### Nền tảng

- macOS 13+ (Apple silicon và Intel): chọn `_aarch64.dmg` cho Apple silicon hoặc `_x64.dmg` cho Intel. Gói Intel có từ v1.4.4; quá trình biên dịch và ký đã được kiểm tra, nhưng hành vi thu và quyền trên phần cứng Intel chưa được xác minh. DMG không được Apple công chứng. Nếu lần mở đầu bị chặn, chọn Vẫn mở trong Cài đặt Hệ thống → Quyền riêng tư và Bảo mật. Khi nâng cấp từ bản cũ, đọc ghi chú quyền bên dưới.
- Windows x64: có trình cài EXE / MSI bản xem trước chưa ký và, từ v1.4.3, ZIP di động; SmartScreen có thể cảnh báo. Giải nén `mimi_<version>_x64-portable.zip` và mở `mimi.exe` mà không cài đặt. WebView2 phải đã được cài (thường có sẵn trên Windows 11). ZIP không chuyển cài đặt, thông tin xác thực hay tệp đã xuất vào thư mục của nó; cài đặt và thông tin xác thực riêng vẫn ở thư mục người dùng của ứng dụng, bản xuất ở nơi bạn đã lưu. Cập nhật bản này bằng cách thoát Mimi và thay bằng ZIP mới từ Releases. Bản di động không chạy trình cập nhật bộ cài trong ứng dụng.

- Linux x86_64 bản xem trước (nền Ubuntu 22.04+): dùng gói `.deb` hoặc AppImage. Cần PulseAudio hoặc PipeWire với `pipewire-pulse`, thiết bị đầu ra mặc định hoạt động và quyền truy cập tệp thông tin xác thực riêng. Mặc định, âm thanh hệ thống dùng monitor của đầu ra hiện tại; bạn cũng có thể chọn một luồng phát. Khởi động lại phiên sau khi đổi thiết bị đầu ra mặc định. Nên dùng X11; bộ tổng hợp Wayland có thể hạn chế vị trí, luôn trên cùng và xuyên click. Với phím tắt Wayland, dùng lệnh hiển thị trong Cài đặt để tạo phím tắt hệ thống. Dùng Cài đặt nếu màn hình không có biểu tượng khay. Thu nhỏ để phụ đề tiếp tục; đóng cửa sổ sẽ thoát Mimi trên Linux. Không có gói Linux ARM64. Xem [cài đặt và kiểm tra Linux (tiếng Anh)](development/linux.md).

### Quyền âm thanh hệ thống trên macOS

Với Tất cả ứng dụng và một ứng dụng đã chọn, trên macOS 14.2+, bản cài mới xin Chỉ ghi âm thanh hệ thống. Để chuyển một bản cài sẵn có, thoát Mimi, gỡ hoặc tắt mục Ghi màn hình và âm thanh hệ thống trong Cài đặt Hệ thống → Quyền riêng tư và Bảo mật, mở lại Mimi rồi bắt đầu phụ đề. Cho phép Chỉ ghi âm thanh hệ thống khi được hỏi, hoặc bật Mimi trong mục đó. Khởi động lại Mimi nếu macOS yêu cầu. Việc chuyển là tùy chọn; quyền màn hình hiện có vẫn dùng được. Nếu thiếu quyền âm thanh, mở trang quyền riêng tư của hệ thống từ thông báo lỗi, cho phép Mimi, làm theo hướng dẫn khởi động lại của hệ thống rồi thử lại.

### Quyền macOS sau khi cập nhật

Quy trình phát hành yêu cầu một chứng chỉ tự ký cố định cho mọi bản macOS. Các bản đến v1.4.1 dùng chữ ký tạm thay đổi theo từng lần biên dịch; cài bản đầu tiên có danh tính cố định có thể cần cấp lại quyền ghi một lần. Thay đổi mã nguồn này không đổi ứng dụng đã cài. Chữ ký cố định ngăn danh tính đổi theo từng bản dựng; không hứa rằng macOS sẽ không bao giờ hỏi lại. Xóa chứng chỉ ký cục bộ không đổi danh tính của ứng dụng đã cài và cũng không sửa việc này. Giữ ứng dụng phát hành ở `/Applications/mimi.app`; dùng `/Applications/mimi-dev.app` để phát triển. Mỗi ứng dụng giữ chốt ký và quyền ghi riêng; bản phát triển không được kế thừa danh tính đã đổi của ứng dụng phát hành.

Quyền ghi đã bật nhưng Mimi vẫn báo bị từ chối: trước hết thoát rồi mở lại Mimi và làm theo lời nhắc thông thường. Nếu vẫn bị từ chối:

1. Thoát ứng dụng bị ảnh hưởng. Trong Cài đặt Hệ thống → Quyền riêng tư và Bảo mật → Ghi màn hình và âm thanh hệ thống (nhãn thay đổi theo phiên bản macOS), chọn và chỉ gỡ mục cũ: **mimi** cho ứng dụng phát hành hoặc **mimi-dev** cho bản phát triển.
2. Dùng + để thêm đúng `/Applications/mimi.app` hoặc `/Applications/mimi-dev.app`, bật quyền và tự hoàn tất xác thực hệ thống. Để nguyên ứng dụng Mimi còn lại và các mục không liên quan.
3. Mở lại đúng ứng dụng đó, bắt đầu phụ đề bằng phím tắt hoặc nút Bắt đầu, và phát âm thanh có lời nói để kiểm tra phụ đề thực sự xuất hiện. Một công tắc đang bật không đủ để xác nhận đã khôi phục.

Việc này gỡ quyền ghi cũ, không phải chứng chỉ hay khóa API. Nếu một lần không đủ, đừng lặp lại việc đặt lại; hãy [báo lỗi](https://github.com/yuxino/mimi/issues), kèm phiên bản macOS, phiên bản Mimi và nguồn cài đặt. Không gửi khóa API hay nội dung phụ đề.

Thông tin xác thực trên máy tính nằm trong tệp văn bản riêng được bảo vệ bằng quyền tệp. Thông tin xác thực hệ thống cũ được nhập một lần và xóa sau khi bản đã lưu được kiểm tra. Lần nhập đó có thể cần quyền kho cũ; sau đó, chuyển, lưu và cập nhật chỉ dùng tệp. Thông tin xác thực cục bộ thiếu hoặc hỏng không quay lại Keychain. Yêu cầu `codesign` cho khóa riêng ký là lời nhắc riêng lúc biên dịch.

## Cấu hình dịch vụ

Mỗi cấu hình dịch vụ trên máy tính có thể nhớ một cặp ngôn ngữ nhận dạng và dịch. Kích hoạt cấu hình và chọn ngôn ngữ, rồi mở chi tiết trong Cài đặt → Mô hình & dịch vụ và dùng **Ghi nhớ ngôn ngữ hiện tại**. Để đổi hoặc xóa cặp đã lưu, hãy dùng rõ **Cập nhật thành ngôn ngữ hiện tại** hoặc **Xóa cặp đã lưu**.

Chuyển sang hoặc áp dụng lại một cấu hình sẽ khôi phục cặp đã lưu. Thay đổi ngôn ngữ tạm thời không ghi đè cặp đó. Điều khiển nổi hiện cặp đã lưu dưới tên cấu hình. Bấm thông tin dịch vụ ở đầu phụ đề để mở chi tiết cấu hình hiện tại.

<a id="saving"></a>

## Âm thanh và phiên đã lưu

Máy tính mặc định dùng âm thanh hệ thống. Trong Cài đặt hoặc điều khiển nổi, chọn âm thanh hệ thống, micrô hoặc cả hai. Micrô dùng micrô mặc định của hệ thống và xin quyền khi bắt đầu thu, nếu cần. Khi bật cả hai, mỗi nguồn có kết nối nhận dạng, phụ đề và mức dùng dịch vụ riêng. Đổi nguồn sẽ tắt ghi âm; bật lại trong Lưu & xuất nếu cần.

<a id="desktop-audio"></a>Trên macOS và Windows bản dựng 20348 trở lên, dùng bộ chọn ứng dụng để dịch âm thanh của một ứng dụng. Trên Linux, bộ chọn đó chọn một luồng phát, hiện dạng tên ứng dụng · tên luồng. Bắt đầu phát và làm mới nếu chưa thấy; các luồng của cùng một ứng dụng là các lựa chọn riêng.

Trong Cài đặt → Lưu & xuất, chọn có lưu phụ đề hoặc ghi các nguồn âm thanh đã chọn hay không. Cả hai công tắc mặc định tắt. Khi bật, nội dung được ghi dần vào tệp phiên cục bộ riêng; âm thanh hệ thống và micrô vẫn tách biệt. Tắt một tùy chọn sẽ xóa nội dung của phiên hiện tại; phiên đã lưu phải xóa rõ ràng.

Tìm phiên đã lưu theo tên hoặc lọc phiên có chữ hoặc âm thanh. Chọn một phiên để mở chế độ đọc; Quay lại khôi phục vị trí danh sách. Tìm văn bản gốc và bản dịch, đọc một ngôn ngữ hoặc cả hai, và sao chép từng đoạn. Chế độ đọc có Xuất và Thêm; Thêm gồm Đổi tên và Xóa cho phiên đã lưu.

Dùng Xuất để chọn TXT, Markdown hoặc WAV trong các định dạng có sẵn. Bản xuất chữ gồm toàn bộ phiên đã chọn, không phụ thuộc kết quả tìm: chọn văn bản gốc, bản dịch hoặc cả hai, có thể kèm thời điểm xác nhận. Với WAV, chọn nguồn âm thanh khi cả hai đã được ghi. Có thể xuất phiên đã lưu khi phụ đề trực tiếp đang chạy; hãy dừng phụ đề trực tiếp trước khi xuất phiên hiện tại.

Dừng phụ đề trực tiếp trước khi phát bản ghi. Bấm Phát trong chế độ đọc để tải và phát âm thanh, rồi tạm dừng, xem thời gian đã phát và tổng, hoặc kéo thanh tiến trình để tua. Thử lại nếu tải hoặc phát thất bại. Phiên hiện tại đã dừng cũng có thể phát âm thanh còn lại; Dừng thường chuyển phiên đó vào danh sách đã lưu.

Bắt đầu phiên máy tính khác sẽ giữ trên màn hình các phụ đề đã xác nhận trong giới hạn. Xóa sẽ gỡ chúng. Việc này không bật lưu bản chép, không chép dòng cũ vào bản chép đã lưu của phiên mới, và không khôi phục phụ đề chưa lưu sau khi thoát ứng dụng.

Mỗi phiên lưu tối đa 10.000 cặp phụ đề đã xác nhận hoặc 2 MiB văn bản, tùy giới hạn nào đạt trước. Âm thanh hệ thống và micrô được ghi riêng, dùng chung giới hạn 1 GiB. Chỉ nội dung đã đạt giới hạn mới ngừng được lưu. Phụ đề trực tiếp vẫn hiển thị.

Khi ghi liên tục cả hai nguồn cùng lúc, bạn có thể ghi khoảng 3 giờ 6 phút ở 24 kHz hoặc 4 giờ 39 phút ở 16 kHz. Nếu chỉ ghi một nguồn, thời lượng tăng gần gấp đôi. Khi kết thúc phiên, việc chuyển sang WAV có thể tạm thời cần thêm dung lượng trống tương đương kích thước bản ghi. Nếu ổ đĩa thiếu chỗ trống, quá trình ghi âm có thể dừng sớm hoặc không lưu được bản ghi.

Dấu thời gian của phụ đề cho biết thời điểm xác nhận từng câu. Tệp WAV bỏ qua các khoảng tạm dừng và kết nối lại nên thời gian phát không khớp trực tiếp với dấu thời gian của phụ đề.

<a id="subtitles"></a>

## Hiển thị phụ đề

Chọn ngôn ngữ giao diện máy tính trong Cài đặt → Chung: tiếng Trung giản thể, tiếng Trung phồn thể, tiếng Anh, tiếng Nhật, tiếng Đức, tiếng Hàn, tiếng Pháp, tiếng Thái, tiếng Nga, tiếng Tây Ban Nha, tiếng Bồ Đào Nha Brazil, tiếng Ý, tiếng Việt, tiếng Indonesia, tiếng Thổ Nhĩ Kỳ, tiếng Ba Lan, tiếng Hà Lan, tiếng Ukraina, tiếng Ả Rập hoặc tiếng Mã Lai. Tùy chọn hệ thống theo ngôn ngữ hệ thống; đổi ngôn ngữ giao diện vẫn giữ nội dung đang sửa và trạng thái phụ đề. Ngôn ngữ nhận dạng và ngôn ngữ dịch được chọn riêng.

Trong Cài đặt, chọn một trong năm mẫu màu phụ đề (mặc định trắng), hoặc dùng mẫu tùy chỉnh phía sau để mở bộ chọn màu của máy tính. Âm thanh hệ thống và micrô có màu riêng. Bản xem trước và phụ đề nổi cập nhật ngay, kể cả chế độ đắm chìm. Ở chế độ song ngữ, bản gốc trông nhạt hơn bản dịch.

Hiển thị thời gian có trong cài đặt phụ đề và điều khiển nổi, mặc định tắt. Khi bật, hiện giờ địa phương lúc xác nhận (HH:mm:ss) cạnh phụ đề đã xác nhận của cả âm thanh hệ thống và micrô, kể cả chế độ đắm chìm. Đó là lúc phụ đề được xác nhận, không phải lúc bắt đầu nói. Dòng micrô còn lại giữ biểu tượng nguồn nhỏ khi chuyển về âm thanh hệ thống. Điều khiển nổi cũng có tạm dừng và tiếp tục.

Chọn Chỉ bản dịch, Bản gốc + bản dịch hoặc Chỉ bản gốc trong Cài đặt, bảng điều khiển nổi hoặc khay. Đổi ngay bằng ⌘⇧B trên macOS hoặc Ctrl+Shift+B trên Windows/Linux X11. Trên Wayland, gán `mimi --cycle-subtitle-display` trong cài đặt máy tính. Việc này đổi nội dung nhìn thấy mà không khởi động lại bản dịch. Chế độ song ngữ ghép câu đã xác nhận và xem trước bản gốc đã nhận dạng khi bản dịch còn chờ.

Khóa hoặc mở khóa vị trí cửa sổ phụ đề nổi bằng ⌘⇧L trên macOS hoặc Ctrl+Shift+L trên Windows/Linux X11. Trên Wayland, gán `mimi --toggle-lock` trong cài đặt máy tính.

Khi bật Hiển thị phụ đề sớm hơn, cửa sổ hiện bản nháp vẫn có thể đổi. Tắt để chờ kết quả đã xác nhận; nói liên tục có thể khiến phụ đề xuất hiện muộn hơn. Lựa chọn hiển thị này không biến bản nháp thành lịch sử đã lưu.

<a id="errors"></a>

## Lỗi nhận dạng

Lỗi nhận dạng vẫn hiện trong cửa sổ phụ đề cùng các phụ đề đã có. Mở bảng điều khiển nổi để xem giải thích đầy đủ và cách khôi phục. Lỗi cấu hình đã nhận diện sẽ mở cài đặt Mô hình & dịch vụ; lỗi kết nối hoặc dịch vụ tạm thời có Thử lại. Sửa hoặc đổi cấu hình liên quan sẽ đưa phiên lỗi về trạng thái chờ mà không bắt đầu thu âm. Bật lại Phụ đề trực tiếp khi sẵn sàng.

Cài đặt → Chẩn đoán hiện ảnh chụp đầu vào âm thanh, trạng thái dịch, số đo và sự kiện gần đây, kèm lối tắt tới cài đặt liên quan. Làm mới hoặc sao chép báo cáo để gửi phản hồi trên GitHub; hãy xem lại trước khi gửi. Báo cáo không gồm thông tin xác thực và chữ phụ đề. Những quan sát này không xác định nguyên nhân: số sự kiện không phải số câu, và số đo không phải độ trễ tổng của phụ đề.

## Tài liệu khác

[Đóng góp](../.github/CONTRIBUTING.md) · [Bảo mật và quyền riêng tư](../.github/SECURITY.md)
