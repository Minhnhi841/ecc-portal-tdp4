# Cổng thông tin Tổ dân phố 4
Bản xem trước **chỉ chạy trên Mac**, chưa phát hành. Website không lưu dữ liệu cư dân và không gửi câu hỏi tới ECC.

## V3 staging • 20/12/2026
- Nhánh `v3-staging` thử riêng, baseline V2 `0897ce8`. [Tiến độ và contract V3](integrations/v3/README.md). Mã chuẩn hóa, kiểm ảnh sạch, chặn replay và hỗ trợ lưu trữ bài đã qua thử cục bộ; chưa nối Make thật hay triển khai Cloudflare.
- 14/14 kiểm thử website (8 ca mới), 7/7 góp ý cô lập và 25/25 biên tập cũ cô lập đạt. Bài giả và ảnh riêng 200 trước gỡ, 404 sau gỡ.
- Đang chờ quyền Make, email cán bộ được phép, chuẩn hóa Form, cấu hình GitHub giới hạn kho, kiểm Pages CMS và môi trường triển khai. Không bật public, không thay đổi bot/góp ý, chưa tắt P2.
- V2/P1/P2 dưới đây là hiện trạng và đường quay lui, không phải quy trình tự đăng V3.

## V2 trên Mac • 18/12/2026

- [Trang chủ](http://127.0.0.1:4621/) dùng minh họa đã duyệt. [Liên hệ](http://127.0.0.1:4621/lien-he/) dùng bản WebP từ ảnh chụp cổng thật. Thông tin đầu mối đang chờ xác nhận.
- [Ảnh chụp Brave](review/index.html) · [Kết quả thử](docs/UI-V2.md) · [Trạng thái và quyết định còn thiếu](docs/STATUS-2026-12-18.md) · [Điều kiện phát hành](docs/RELEASE-GATES.md)
- Chỉ phục vụ trên 127.0.0.1. Bot vẫn tắt. [Góp ý – Phản ánh](http://127.0.0.1:4621/gop-y/) nhúng Google Forms qua `feedbackFormUrl`. Khả năng gửi phản hồi phụ thuộc vào trạng thái xuất bản và quyền trả lời của biểu mẫu trên Google Forms. Bản này chưa có cấu hình triển khai.

## Xem và kiểm tra
Cần Node.js 22 trở lên; không cần cài gói.
```sh
npm run build
npm test
node --test integrations/feedback/feedback.test.cjs
PORT=4621 npm run preview
```
Mở http://127.0.0.1:4621/ khi lệnh preview đang chạy. Dừng máy chủ bằng Ctrl+C. Nếu trùng cổng, chạy `PORT=4174 npm run preview`.

## Nội dung
`content/site.json` chứa thiết lập trang. Bài viết riêng trong `content/news` và `content/activities`, dịch vụ trong `content/services`; ảnh đã kiểm và duyệt để trong `media/`, không mang EXIF/vị trí. Đặt thời gian đăng và giờ dịch vụ dạng ISO với múi giờ, thí dụ `2026-12-17T20:00:00+07:00`. Tin tức cần URL và tên nguồn. Bài chưa xuất bản, đã lưu trữ hoặc chưa tới giờ không có trong bản build. Khung soạn duyệt và luồng xuất bản xem tài liệu trong `docs/`; không dùng `status` làm ranh giới phân quyền.

## Phát hành

Chỉ phát hành sau khi chốt phạm vi và có phê duyệt riêng. Giữ địa chỉ tra cứu hiện tại tới khi chủ dự án chốt địa chỉ đích. Không đưa bản gốc ảnh, thư mục review, Planning hoặc dữ liệu góp ý vào nội dung phục vụ web. Chỉ thư mục dist được dùng cho bản xem trước.

## Hoạt động khu dân cư

Xem [quy trình nhận, duyệt và đưa bài lên V2](docs/EDITORIAL.md).

## Duyệt bài trong Google Sheets

Menu TDP4 hỗ trợ nhập một phản hồi vào tab duyệt, biên tập, duyệt ảnh đính kèm và xác nhận ghi bài vào nhánh `v2` của kho riêng và gỡ bài. Xem [cách cài đặt và thử Apps Script](integrations/editorial/README.md).

Nhánh V2 trong kho riêng giữ bài ra quân dạng chữ. Bộ ảnh ra quân còn chờ rà quyền sử dụng và nằm trong bản xem thử trên Mac.

### Giao diện bản 4621 (18/12/2026)
- Trang chủ có ảnh thu nhỏ và tóm tắt cho tin tức lẫn hoạt động khu dân cư.
- Bài cuộc thi chuyển đổi số của phường Thành Nhất có áp phích và trình xem quyết định, thể lệ ngay trên trang.
- Nhánh `v2` là mã nguồn riêng tư, không phải bản phát hành. Ảnh ra quân chưa xác nhận quyền phổ biến tiếp tục chỉ lưu trên bản nội bộ Mac.
