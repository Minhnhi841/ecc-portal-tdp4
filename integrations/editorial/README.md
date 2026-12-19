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
