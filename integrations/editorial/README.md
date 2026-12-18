# Duyệt bài hoạt động trong Google Sheets

Sheet **Phê duyệt bài hoạt động website** nhận Form vào tab **Form Responses 1**. Minh chọn dòng trong tab này rồi chọn **TDP4 → Đưa bản gửi vào duyệt**. Tab **Duyệt bài** mở tại đúng bài. Chỉnh tiêu đề, tóm tắt và nội dung ở cột C–E. Chọn **TDP4 → Duyệt và đăng** và xác nhận. Cột F–J hiển thị trạng thái, giờ đăng dự kiến, mã tệp, liên kết commit (nếu có) và kết quả. Có thể dùng menu này cho cả phản hồi cũ và mới. Form, email báo phản hồi mới và phản hồi gốc vẫn dùng quy trình hiện có.

Bản đầu ghi bài chữ. Cột **Hình ảnh hoạt động** giữ ảnh trong Form/Drive nội bộ cho bước duyệt quyền sử dụng và xử lý ảnh riêng. Bài đăng chỉ chứa bản chữ chốt trong tab duyệt. Cán bộ chỉ có quyền trả lời Form. Quyền sửa Sheet cũng cho phép sửa script gắn với Sheet, nên chỉ cấp cho người quản trị được phép đăng và quản lý thông tin xác thực.

## Cài đặt và thử

1. Trong Sheet mở **Extensions → Apps Script**. Thêm `Editorial.gs`. Với project riêng cho bảng này, dùng manifest đi kèm. Nếu project đã có `onOpen`, gọi `addTdp4EditorialMenu()` trong hàm hiện có và giữ phạm vi quyền mà project đang dùng.
2. Mở lại Sheet trên máy tính và chọn **TDP4 → Khởi tạo tab Duyệt bài**. Chấp thuận quyền mà Google hiển thị. Gửi một phản hồi giả rồi dùng menu để đưa vào duyệt. Chọn lại cùng phản hồi sẽ mở bản duyệt hiện có. Chế độ mặc định chỉ kiểm tra dữ liệu và ghi kết quả thử trong Sheet.
3. Khi muốn cho phép ghi vào nhánh `v2`, chủ kho lưu token GitHub trong **Script properties** với tên `TDP4_GITHUB_TOKEN`. Giới hạn token ở kho riêng `Minhnhi841/ecc-portal-tdp4` và quyền **Contents: Read and write**. Đặt `TDP4_EDITORIAL_MODE=WRITE` sau khi đã xác nhận nhánh đích. Kiểm tra một bài giả, bấm lại, sửa rồi duyệt lại, và gỡ qua menu. Theo dõi SHA và liên kết commit ngay trong Sheet.

Script giữ nguyên đường dẫn khi sửa, đối chiếu SHA trước khi ghi đè và nhận lại tệp đã ghi nếu phản hồi GitHub lần đầu bị gián đoạn. Nếu báo tệp thay đổi, đối chiếu phiên bản hiện tại trên GitHub trước khi xử lý. Chọn **Gỡ bài khỏi website** sẽ ghi `archived`, và bài biến mất khỏi bản dựng tiếp theo. Trạng thái **Đã ghi GitHub** chỉ xác nhận phiên bản đã có trong kho. Việc triển khai và kiểm tra URL diễn ra ở bước riêng sau khi có hosting. Có thể dừng ghi bằng cách bỏ `TDP4_EDITORIAL_MODE` hoặc thu hồi token.

- [Menu Apps Script](https://developers.google.com/apps-script/guides/menus)
- [Quyền project gắn với Sheet](https://developers.google.com/apps-script/guides/bound)
- [API ghi nội dung GitHub](https://docs.github.com/en/rest/repos/contents#create-or-update-file-contents)
