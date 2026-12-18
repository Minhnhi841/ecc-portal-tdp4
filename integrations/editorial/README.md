# Duyệt bài hoạt động trong Google Sheets

Sheet **Phê duyệt bài hoạt động website** nhận Form vào tab **Form Responses 1**. Minh chọn dòng trong tab này rồi chọn **TDP4 → Đưa bản gửi vào duyệt**. Tab **Duyệt bài** mở tại đúng bài. Chỉnh tiêu đề, tóm tắt và nội dung ở cột C–E. Chọn **TDP4 → Duyệt và đăng** và xác nhận. Cột F–J hiển thị trạng thái, giờ đăng dự kiến, mã tệp, liên kết commit (nếu có) và kết quả. Có thể dùng menu này cho cả phản hồi cũ và mới. Form, email báo phản hồi mới và phản hồi gốc vẫn dùng quy trình hiện có.

Form lưu tối đa 5 ảnh mỗi bản gửi trong thư mục Drive nội bộ. Tab **Duyệt bài** giữ liên kết ở cột K. Trong **TDP4 → Duyệt và đăng**, kiểm tra ảnh, bỏ chọn ảnh cần loại và nhập mô tả ảnh nếu có. Ảnh được chọn đầu tiên sẽ hiện trên thẻ bài. Ảnh đã chọn hiện trong album bài chi tiết. Trình duyệt chuyển ảnh sang JPEG với cạnh dài tối đa 1600 px và dung lượng tối đa 1 MB. Ảnh gửi lên GitHub đã bỏ metadata riêng tư. Tệp gốc và liên kết Drive nằm trong luồng duyệt nội bộ.

Bài chữ cũ vẫn duyệt được. Lệnh **Khởi tạo tab Duyệt bài** thêm cột K và bổ sung ảnh cho các dòng cũ khớp bản gửi gốc. Nếu ảnh mới chưa xuất hiện ở cột K, chọn lại phản hồi và dùng **Đưa bản gửi vào duyệt**.

Cán bộ có quyền trả lời Form. Chỉ cấp quyền sửa Sheet cho người quản trị được phép đăng và quản lý thông tin xác thực vì quyền này cũng cho phép sửa script gắn với Sheet.

## Cài đặt và thử

1. Trong Sheet mở **Extensions → Apps Script**. Thêm `Editorial.gs` và tệp HTML `ReviewPhotos`. Với project riêng cho bảng này, dùng manifest đi kèm. Nếu project đã có `onOpen`, gọi `addTdp4EditorialMenu()` trong hàm hiện có và giữ phạm vi quyền mà project đang dùng.
2. Mở lại Sheet trên máy tính và chọn **TDP4 → Khởi tạo tab Duyệt bài**. Chấp thuận quyền đọc Drive mà Google hiển thị để script đọc được ảnh trong thư mục nhận tệp của Form. Gửi một phản hồi giả rồi dùng menu để đưa vào duyệt. Chọn lại cùng phản hồi sẽ mở bản duyệt hiện có. Chế độ mặc định duyệt và kiểm tra ảnh, rồi ghi kết quả thử trong Sheet.
3. Khi muốn cho phép ghi vào nhánh `v2`, chủ kho lưu token GitHub trong **Script properties** với tên `TDP4_GITHUB_TOKEN`. Giới hạn token ở kho riêng `Minhnhi841/ecc-portal-tdp4` và quyền **Contents: Read and write**. Đặt `TDP4_EDITORIAL_MODE=WRITE` sau khi đã xác nhận nhánh đích. Kiểm tra một bài giả, bấm lại, sửa rồi duyệt lại, và gỡ qua menu. Theo dõi SHA và liên kết commit ngay trong Sheet.

Script ghi nội dung và ảnh đã chọn trong cùng một commit, giữ nguyên đường dẫn khi sửa, đối chiếu SHA trước khi ghi đè và nhận lại tệp đã ghi nếu phản hồi GitHub lần đầu bị gián đoạn. Nếu báo tệp thay đổi, đối chiếu phiên bản hiện tại trên GitHub trước khi xử lý. Chọn **Gỡ bài khỏi website** sẽ ghi `archived`, và bài biến mất khỏi bản dựng tiếp theo. Trạng thái **Đã ghi GitHub** chỉ xác nhận phiên bản đã có trong kho. Việc triển khai và kiểm tra URL diễn ra ở bước riêng sau khi có hosting. Có thể dừng ghi bằng cách bỏ `TDP4_EDITORIAL_MODE` hoặc thu hồi token.

- [Menu Apps Script](https://developers.google.com/apps-script/guides/menus)
- [Quyền project gắn với Sheet](https://developers.google.com/apps-script/guides/bound)
- [API tạo Git tree](https://docs.github.com/en/rest/git/trees#create-a-tree)

## Duyệt tin và xem bài trên máy

- Trong tab **Duyệt bài**, để trống **Chuyên mục** cho bài hoạt động. Với tin, điền **Tin tức** và dán URL HTTPS vào **Nguồn tin đã xác minh (HTTPS)** sau khi đã mở nguồn và đối chiếu nội dung. Giữ chuyên mục khi sửa bài đã ghi.
- Ở chế độ chạy thử, chọn **Tải gói xem thử** sau khi duyệt. Người vận hành dùng lệnh dưới đây trong thư mục V2, rồi mở `http://127.0.0.1:4622/` bằng Brave. Có thể truyền nhiều gói vào cùng lệnh. Dừng bằng Ctrl+C để bỏ bản dựng tạm.
- **Chạy thử đạt** xác nhận nội dung và ảnh đã qua kiểm tra. **Đã ghi GitHub** xác nhận commit trên nhánh v2. Kiểm tra URL của bài trên đúng bản triển khai trước khi báo bài đã xuất hiện.

```sh
node integrations/editorial/preview-approved.mjs "/đường/dẫn/gói-đã-duyệt.json"
```

## Hoàn tác

Dừng bản xem thử tạm bằng Ctrl+C. Đối với bài đã ghi GitHub, dùng menu gỡ bài trong Sheet và dựng lại. Nếu cần hoàn tác mã, dùng commit revert theo lịch sử nhánh v2 và dựng lại phiên bản trước. Công bố website cần phê duyệt riêng sau khi kiểm tra quyền sử dụng ảnh, nguồn tin và quyền riêng tư của Form góp ý.
