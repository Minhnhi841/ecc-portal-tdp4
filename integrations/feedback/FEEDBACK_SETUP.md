# TDP4 — Thiết lập kênh phản ánh riêng

**Trạng thái:** mã và test giả lập tại máy; chưa tạo/publish Form thật, chưa cài trigger, chưa gửi email. Không dùng khung này để cam kết đã nghiệm thu production.

## Bản thử kín

1. Chỉ dùng tài khoản do chủ dự án phê duyệt; chọn quyền sở hữu và người trực thay khi bàn giao. Tạo Form thử với quyền trả lời giới hạn vào tài khoản thử. Tạo riêng Sheet trả lời, **Restricted**, không chung thư mục với CMS/KB. Không dùng dữ liệu người thật.
2. Form có hai câu bắt buộc tên chính xác **Loại nội dung** (chọn một: Góp ý / Phản ánh / Kiến nghị / Khác) và **Nội dung** (đoạn văn, tối đa 2.000 ký tự). Họ tên, liên hệ, địa điểm tùy chọn. Không tải tệp, không cài thu email, giới hạn một lượt, kết quả tổng hợp, sửa câu trả lời hoặc gửi biên nhận. Giữ cột thời gian do Forms tạo ở đầu bảng.
3. Trong Sheet chỉnh múi giờ Asia/Ho_Chi_Minh. Mở Extensions → Apps Script tại Sheet này, cài `Feedback.gs` và `appsscript.json`. Trong Project Settings → Script properties, cấu hình `FEEDBACK_SPREADSHEET_ID` theo ID Sheet riêng, `FEEDBACK_RESPONSE_SHEET_ID` theo gid của tab phản hồi, `FEEDBACK_MODE=DRY_RUN`. Không chia sẻ Properties ra chat hoặc Git.
4. Chủ tài khoản trigger chạy `setupTdp4Feedback` một lần. Kiểm tra tab Cases và một trigger From spreadsheet → On form submit cho `onTdp4FeedbackSubmit`. Apps Script chỉ liệt kê trigger thuộc tài khoản đang vận hành, nên tuyệt đối không cài song song từ tài khoản khác.
5. Gửi phiếu giả trong bản thử, xác minh mã phiếu và DRY_RUN, phản hồi gốc không đổi; xác minh tài khoản thường không thể xem Sheet. Bản thử hộp thư thực hiện trong tài nguyên thử với ba hộp thư thử đã được chủ dự án duyệt rõ; không đổi mode trên Sheet production để thử. Kiểm riêng cả ba hộp thư nhận đúng mã, không chứa nội dung/vị trí/danh tính và link không mở được cho người không có quyền.
6. Ca QA local: `node --check < Feedback.gs; node --test feedback.test.cjs`. Test dùng stub, không gọi Google.

## Cổng phát hành

- Minh và chị Loan duyệt phát hành đầy đủ, danh sách/địa chỉ xử lý, người sở hữu, thời hạn lưu giữ, kênh thay thế nếu phản ánh liên quan đến một người tiếp nhận, và bản thông báo quyền riêng tư. Kênh này không thay thế xử lý khẩn cấp/khiếu nại/tố cáo chính thức. Thông báo Form phải nêu mục đích, bên nhận, tùy chọn danh tính, cách liên hệ và tránh CCCD/OTP/mật khẩu/thông tin nhạy cảm không cần thiết.
- Sau phê duyệt, người sở hữu nhập `FEEDBACK_MINH_EMAIL`, `FEEDBACK_LOAN_EMAIL`, `FEEDBACK_HONG_EMAIL` đã xác minh. Chỉ khi xác nhận danh sách, vai trò và quyền trên Sheet thật mới nhập `FEEDBACK_RECIPIENTS_VERIFIED=YES` và chuyển `FEEDBACK_MODE=ENABLED`. Kiểm tra lại trigger duy nhất và hạn mức thực tế; không bật tự động gửi lại.
- Case handlers ngoài chủ tài khoản được cấp Viewer chỉ khi có phê duyệt; người sửa Sheet có thể sửa Apps Script gắn với Sheet nên không cấp Editor chỉ để cập nhật trạng thái. V1 chủ tài khoản cập nhật Cases. Nếu cần giao quyền sửa cho nhiều người, thiết kế kho xử lý tách khỏi trigger trước, không mở rộng quyền theo mặc định.
- Chỉ mở Form công khai khi người xử lý đã duyệt; kiểm thử trang trả lời bằng trình duyệt đăng xuất và di động, không cần đăng nhập, không lộ trang tổng hợp. Website chỉ nhận link trả lời đã duyệt, không nhận link quản trị, ID Sheet riêng hay địa chỉ recipients.
- Tab raw append-only: không sắp xếp/chèn/xóa/sửa dòng, không đổi schema hoặc định dạng thời gian trong lúc đang vận hành. Cases có cột Source row để người có quyền xem nội dung gốc, không lưu bản sao. Dùng view riêng nếu cần lọc; lập quy trình lưu giữ/xóa để không làm lệch record đang hoạt động.

## Xử lý sự cố

- `SENT` = MailApp đã nhận lệnh, không chứng minh hộp thư đã nhận. `FAILED` = lỗi trước gửi xác định; `REVIEW` = kết quả không chắc. `SENDING` còn treo phải đối chiếu như REVIEW. Không tự động gửi lại; chỉ người vận hành được duyệt mới xử lý thủ công cho người nhận xác định chưa được gửi sau khi đối chiếu. Không dùng nút thử bằng dữ liệu thật.
- Dừng chức năng: ẩn link trên portal, chủ Form dừng nhận phản hồi, giữ dữ liệu theo chính sách, trả mode về DRY_RUN hoặc tắt trigger của đúng project; không đụng Form/Script/Worker của Community AI.
