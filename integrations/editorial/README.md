# Duyệt bài trong Google Sheets

Form gửi Hoạt động khu dân cư và Tin tức vào tab **Form Responses 1**. Người gửi chọn chuyên mục, điền tiêu đề và nội dung, rồi đính kèm tối đa 5 ảnh nếu cần. Với Tin tức, dán nguồn công khai HTTPS để người duyệt đối chiếu.

Khi được cài và cấp quyền, trigger P1 tự đưa mỗi bản gửi vào tab **Duyệt bài**. Cột **Kết quả** báo tiến độ kiểm tra. Nếu cần sửa, kiểm tra nội dung và ảnh, chọn dòng rồi dùng **TDP4 → Kiểm tra lại bản gửi**. Nếu trigger chưa bật, chọn bản gửi trong **Form Responses 1** và dùng **TDP4 → Đưa bản gửi vào duyệt**. Các phản hồi cũ vẫn dùng được menu nhập tay.

P1 đọc ảnh từ thư mục nhận tệp của Form trong Drive, kiểm tra định dạng và giới hạn, rồi ưu tiên tạo JPEG sạch tối đa 1600 px cạnh dài và 1 MB. Bản tối ưu có thể lưu tạm trong bộ nhớ đệm riêng của project trong 30 phút. Nếu bộ nhớ đệm hết hạn, menu duyệt xử lý lại từ ảnh gốc. Liên kết gốc nằm trong Sheet nội bộ. Quản trị viên xem trước và quyết định **Duyệt và đăng** qua menu, với xác nhận riêng. Tin tức cần nguồn HTTPS đã được quản trị viên đối chiếu. Chỉ người có quyền quyết định công bố mới được chỉnh sửa Sheet và script gắn với Sheet.

## Cài đặt và thử riêng tư

1. Mở đúng Apps Script gắn với Sheet. Ở project đang vận hành, tệp `Code.gs` tương ứng với `Editorial.gs` trong kho. Thêm `IntakeP1.gs` và đối chiếu mã HEAD trước khi cập nhật. Dùng `ReviewPhotos.html` và manifest đã xác minh cùng phiên bản. P1 không thêm OAuth scope vào manifest.
2. Kiểm cột nguồn và chuyên mục trong dòng tiêu đề Form. Tên lần lượt là **Liên kết nguồn tin (HTTPS)** và **Chuyên mục**. Giữ ba câu hỏi gốc **Tên hoạt động**, **Nội dung đăng tải**, **Hình ảnh hoạt động** và cột **Timestamp**. Trong Apps Script, chủ Sheet thêm đúng một trigger **Head → From spreadsheet → On form submit** cho hàm `tdp4OnEditorialFormSubmit`. Chủ Sheet tự xử lý màn hình xác thực của Google nếu hiện.
3. Chạy `npm test` và `node --test integrations/editorial/editorial.test.cjs` trong bản sao cô lập. Bộ ca P1 có dữ liệu tổng hợp nằm trong workspace nội bộ. Khi thử qua Form thật, dùng phản hồi tổng hợp và kiểm tra **Chờ duyệt** và cột **Kết quả** trước khi đánh giá ảnh. Kiểm tra SHA nhánh và trạng thái website trước và sau để xác nhận bước tiếp nhận chưa đăng bài.
4. Để tắt tiếp nhận tự động, xóa riêng trigger `tdp4OnEditorialFormSubmit` trong danh sách **Triggers**. Menu nhập tay tiếp tục dùng được.

Script ghi nội dung và ảnh đã chọn trong cùng một commit, giữ nguyên đường dẫn khi sửa, đối chiếu SHA trước khi ghi đè và nhận lại tệp đã ghi nếu phản hồi GitHub lần đầu bị gián đoạn. Nếu báo tệp thay đổi, đối chiếu phiên bản hiện tại trên GitHub trước khi xử lý. Chọn **Gỡ bài khỏi website** sẽ ghi `archived`, và bài biến mất khỏi bản dựng tiếp theo. Trạng thái **Đã ghi GitHub** chỉ xác nhận phiên bản đã có trong kho. Việc triển khai và kiểm tra URL diễn ra ở bước riêng sau khi có hosting. Có thể dừng ghi bằng cách bỏ `TDP4_EDITORIAL_MODE` hoặc thu hồi token.

- [Menu Apps Script](https://developers.google.com/apps-script/guides/menus)
- [Quyền project gắn với Sheet](https://developers.google.com/apps-script/guides/bound)
- [API tạo Git tree](https://docs.github.com/en/rest/git/trees#create-a-tree)

## Duyệt tin và xem bài trên máy

- Các bài cũ để trống **Chuyên mục** được hiểu là hoạt động. Giữ chuyên mục khi sửa bài đã ghi. Với tin, mở nguồn HTTPS trong cột M và đối chiếu nội dung trước khi xác nhận đăng.
- Dùng **TDP4 → Xem trước bài và ảnh** để xem ngay trong Sheet. Nếu đã có gói JSON được duyệt từ luồng cũ, chạy lệnh dưới đây trong thư mục V2, rồi mở `http://127.0.0.1:4622/` bằng Brave. Có thể truyền nhiều gói vào cùng lệnh. Dừng bằng Ctrl+C để bỏ bản dựng tạm.
- **Chạy thử đạt** xác nhận nội dung và ảnh đã qua kiểm tra. **Đã ghi GitHub** xác nhận commit trên nhánh v2. Kiểm tra URL của bài trên đúng bản triển khai trước khi báo bài đã xuất hiện.

```sh
node integrations/editorial/preview-approved.mjs "/đường/dẫn/gói-đã-duyệt.json"
```

## Hoàn tác

Dừng bản xem thử tạm bằng Ctrl+C. Đối với bài đã ghi GitHub, dùng menu gỡ bài trong Sheet và dựng lại. Nếu cần hoàn tác mã, dùng commit revert theo lịch sử nhánh v2 và dựng lại phiên bản trước. Công bố website cần phê duyệt riêng sau khi kiểm tra quyền sử dụng ảnh, nguồn tin và quyền riêng tư của Form góp ý.

## Web App quản trị P2

### Sử dụng sau khi kích hoạt

- Mở **Chờ duyệt**, chọn bài, kiểm nội dung và ảnh. Với tin, mở liên kết công khai rồi xác nhận đã đối chiếu nguồn. Chọn **Duyệt và đăng** khi quyết định công bố.
- Mở **Đã ghi GitHub**, chọn bài, bấm **Gỡ bài** và xác nhận đúng tiêu đề. Thông báo xác nhận kết quả ghi ở GitHub. Việc kiểm tra website thuộc P3.
- Khi báo bài, ảnh hoặc chế độ ghi đã thay đổi, mở lại bài trước khi tiếp tục. Nếu GitHub đã ghi nhưng dòng Sheet vừa đổi, đối chiếu trước khi thử lại. Dùng menu Sheet để sửa dữ liệu hoặc xử lý ảnh lỗi.

### Kích hoạt riêng tư

P2 trong kho là bản chờ kích hoạt. Giữ manifest và trigger P1 đang chạy cho tới khi chủ tài khoản có mặt để xử lý xác thực của Google. Cài đồng bộ `Code.gs` (từ `Editorial.gs`), `IntakeP1.gs`, `AdminP2.gs`, HTML `AdminP2View` và manifest. `ReviewPhotos.html` của P1 dùng tiếp. So sánh HEAD với mốc đã nghiệm thu để giữ các thay đổi sau đó.

1. Điền `TDP4_ADMIN_EMAIL` bằng email chủ dự án đã xác minh và `TDP4_ADMIN_SHEET_ID` bằng ID bảng biên tập đã gắn. Giữ `TDP4_ADMIN_WEB_WRITE` trống lúc kiểm. Các chế độ của menu Sheet dùng cấu hình hiện có.
2. Chủ tài khoản xem xét hai quyền P2 cần bổ sung. `spreadsheets` thay `spreadsheets.currentonly` vì Web App mở bảng theo ID. `userinfo.email` cho phép kiểm email phiên đăng nhập. Nếu chủ tài khoản từ chối hoặc Google chặn xác thực, quay lại mốc P1 ngay và kiểm trigger P1. [Giới hạn script gắn với bảng](https://developers.google.com/apps-script/guides/bound), [Quyền của openById](https://developers.google.com/apps-script/reference/spreadsheet/spreadsheet-app#openById(String)), [Quyền Session](https://developers.google.com/apps-script/reference/base/session)
3. Tạo một bản triển khai Web App với **Execute as → User accessing the web app** và **Who has access → Only myself**. Sau khi chủ tài khoản tự xác thực, xác minh URL riêng bằng đúng tài khoản, rồi kiểm ngoài phiên đăng nhập hoặc qua tài khoản khác trong phiên Brave tách biệt. [Cấu hình manifest](https://developers.google.com/apps-script/manifest/web-app-api-executable)
4. Dùng dữ liệu tổng hợp và chế độ chạy thử để kiểm giao diện thật, quyền và Form vào Chờ duyệt. Giữ `TDP4_ADMIN_WEB_WRITE` trống, trigger P1 và menu Sheet dự phòng.
5. Để rút URL, lưu trữ bản triển khai Web App. Giữ cấu hình menu và trigger P1. Chỉ phục hồi mã, scope và Script Properties P2 nếu quay lui toàn bộ.

### Ca ghi–gỡ QC riêng

Chỉ chạy sau khi xác minh bản triển khai riêng, Gmail phụ bị chặn, đích `v2` của kho riêng, phạm vi của thông tin xác thực đã lưu và phương án phục hồi. Chuẩn bị một phản hồi Form tổng hợp mới có PNG và tiêu đề bắt đầu bằng `[QC-P2]`. Đối chiếu ID bản gửi trước khi chọn. Cài cả `AdminP2.gs` và `Code.gs` (từ `Editorial.gs`) cùng phiên bản. Manifest và các quyền hiện có giữ nguyên.

- Chủ tài khoản nhập ID 64 ký tự từ cột **Mã bản gửi** vào Script Property `TDP4_ADMIN_QC_SELECT`, rồi chạy `tdp4ArmAdminQc` từ trình chỉnh sửa Apps Script. Hàm chỉ chạy trong ngữ cảnh Sheet gắn với script và kiểm đúng một dòng Chờ duyệt có ảnh và lấy revision phía server. Hàm tự xóa thông số chọn sau khi đọc. Giữ `TDP4_ADMIN_WEB_WRITE` trống. Không nhập hoặc sửa `TDP4_ADMIN_QC_GRANT` bằng tay.
- Phạm vi QC hết hạn sau 10 phút tính từ lúc cấp, kể cả khi đã đăng. Chỉ nút của đúng dòng, ID và revision đã chọn mới ghi được. Sau khi đăng, mở lại cùng bài trong tab **Đã ghi GitHub** để thử **Hủy**, rồi xác nhận gỡ. Máy chủ chỉ chuyển sang quyền gỡ khi revision mới khớp kết quả ghi của chính lần đăng đó.
- Dừng ca bằng `tdp4DisarmAdminQc` trong trình chỉnh sửa. Khi yêu cầu GitHub đã gửi hoặc kết quả chưa rõ, đối chiếu nhánh và Sheet trước khi làm tiếp. Phạm vi bị khóa sau lỗi ghi và không tự cho phép thử lại. Nếu hết hạn sau khi đăng, việc gỡ bài tổng hợp cần đối chiếu và xử lý riêng theo phương án phục hồi.

Kiểm thử phát triển chạy backend với dịch vụ giả lập rồi mở giao diện qua Brave. Bộ kiểm thử P1/P2 chứa dữ liệu tổng hợp nằm ở workspace nội bộ. Dùng dữ liệu tổng hợp trong ca thử sau kích hoạt.
