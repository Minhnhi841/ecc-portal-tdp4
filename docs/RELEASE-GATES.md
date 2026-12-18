# Cổng TDP4: điều kiện phát hành

Căn cứ kế hoạch triển khai ngày 17/12/2026 và tài liệu quản trị V1.3 tại các điểm được cập nhật. Bản local không thay thế nghiệm thu production.

| Giai đoạn | Điều kiện chuyển bước |
|---|---|
| P0 | Kiểm tra chủ sở hữu, kho riêng và quyền ghi, tài khoản Worker, mức sử dụng, các đầu mối, hồ sơ riêng. Chỉ đọc metadata Community AI; không truy vấn hồ sơ thật. |
| P1–P2 | Chạy bản thử riêng; kiểm tra đúng năm tab, nút chat nổi, Liên hệ trong header, credit nguyên văn, đường dẫn chính thức và responsive. Không đăng nội dung chưa duyệt. |
| P3 | Áp dụng một luồng biên tập có người duyệt. Pages CMS Free không được dùng để cấp quyền tự xuất bản cho người soạn. Thử quyền bằng tài khoản được duyệt rồi thu hồi. |
| P4 | Xác nhận chủ Form/Sheet và người nhận; chốt thông báo quyền riêng tư, thời hạn lưu và kênh thay thế nếu phản ánh liên quan người xử lý. Kiểm thử signed-out, phân quyền và thông báo giả; chỉ nhận dữ liệu thật sau nghiệm thu. |
| P5 | Live ECC V28 sử dụng Zalo/Make bất đồng bộ, không xác nhận có API hỏi–đáp đồng bộ cho web. Giữ web chat tắt, không sửa hoặc dùng lại secret/Zalo ingress. Chỉ mở sau khi xác minh đường tích hợp tách biệt, dữ liệu ra/vào, giới hạn 5 câu/phút/phiên, 1.000 ký tự, timeout 20 giây, ngân sách web riêng (80% cảnh báo/100% tắt riêng web) và Zalo không đổi. |
| P6 | Security/UX/ACL/quota đã đạt, kiểm tra rollback đúng repo SHA và Worker version, Minh và chị Loan duyệt bản đầy đủ. Nếu bản thử giới hạn, Minh duyệt riêng phạm vi và ngày hết hạn. Không phát hành công khai tự động. |

## Phạm vi V2 ngày 18/12/2026

Bản thử dùng minh họa hội trường và ảnh cổng thật. Xem [trạng thái và danh sách chờ duyệt](STATUS-2026-12-18.md). Phương án đang giữ là chỉ đọc thông tin, không thu góp ý hoặc gửi câu hỏi đến bot. Nếu chọn phát hành phạm vi này, ghi rõ hai chức năng vẫn tắt và không coi P4, P5 đã nghiệm thu. Nếu muốn bật một trong hai, phải hoàn thành kiểm tra và phê duyệt tương ứng trước. Chỉ công bố khi được phép riêng.

## Phê duyệt cần gom một lần khi có bản nghiệm thu
- Xác nhận kho GitHub riêng và tài khoản Cloudflare quản trị đúng; không kích hoạt phí hoặc cấp app toàn bộ repo.
- Chốt link “Tra cứu thủ tục” trước phát hành: bản dựng giữ https://dichvucong.gov.vn/ như yêu cầu; thông báo chính thức ngày 29/05/2026 nêu https://ndc.dichvucong.gov.vn/. Không tự đổi. Xác minh nút trên điện thoại trước khi chốt.
- Xác nhận ai được duyệt nội dung; thông tin Liên hệ nào được công khai. Địa chỉ ba người nhận chỉ lưu vào cấu hình riêng sau khi xác minh, không lưu vào Git hoặc chat.
- Quyết định bản thử hay bản đầy đủ, và xác nhận phạm vi phát hành. Nếu chưa có kênh được duyệt, giữ phản ánh và chat tắt.

Thông báo DVC: https://vpcp.dichvucong.gov.vn/p/home/dvc-chi-tiet-tin-tuc.html?new_id=1002
