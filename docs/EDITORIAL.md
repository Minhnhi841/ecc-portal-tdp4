# Biên tập nội dung TDP4: quy trình miễn phí

**Quyết định trước nghiệm thu:** Không cấp quyền Pages CMS Free cho người chỉ được soạn bài. Kết nối Pages CMS/GitHub không đồng nghĩa có quyền duyệt trước xuất bản; Free cho phép cộng tác viên tạo/sửa/xóa nội dung được cấu hình và không có giới hạn theo nhánh. Không mua Pro, không vận hành hai luồng song song.

## Một luồng duyệt, không phát sinh tiền
1. Người biên tập gửi bản thảo bằng biểu mẫu biên tập dành riêng cho danh sách tài khoản được duyệt, không dùng Form góp ý của cư dân. Nếu Google Forms không giới hạn được đúng người, dùng mẫu bản thảo trong thư mục Drive chia sẻ Restricted cho đúng người, không mở Form công khai.
2. Trường tối thiểu: loại bài (Tin tức / Hoạt động / Dịch vụ), nhan đề, tóm tắt, nội dung, nguồn chính thức cho tin dẫn nguồn, hình đã được phép sử dụng, mô tả hình. Dịch vụ phải có thời điểm bắt đầu/kết thúc theo giờ Việt Nam và đường dẫn đã kiểm tra. Không dán dữ liệu cư dân.
3. Minh hoặc người được giao duyệt nội dung và hình. Giữ bản thảo và quyết định trong Drive riêng; trạng thái nội bộ: Nháp → Chờ duyệt → Đã duyệt / Trả sửa. Người gửi không có quyền xuất bản hoặc chỉnh file đã duyệt.
4. Chỉ người được cấp quyền repo cập nhật bài đã duyệt. Dùng slug ổn định và hình đã xóa EXIF; xem bản dựng, kiểm tra nguồn, alt, thời hạn và đối chiếu thay đổi với bản đã duyệt. Không đưa bản thảo, thông tin cư dân hoặc ảnh chưa duyệt vào Git.
5. Kiểm tra bài sau khi deploy; sửa cùng slug. Gỡ bài bằng bản cập nhật có kiểm tra, lưu ý cache và lịch sử Git có thể giữ bản cũ. Thu hồi quyền khi đổi người.

## Bằng chứng cần có
Tài khoản thử gửi được nhưng không đọc hồ sơ cư dân, sửa bản đã duyệt, vào repo hay xuất bản; sau thu hồi không gửi/sửa được qua đường cũ. Người xuất bản chạy đủ build/test và đối chiếu SHA với version triển khai. Không mời hoặc gửi thư tới tài khoản thật khi chưa được duyệt.

Nguồn: https://pagescms.org/docs/guides/collaborators/ và https://pagescms.org/pricing/
