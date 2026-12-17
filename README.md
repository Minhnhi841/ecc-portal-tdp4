# Cổng thông tin Tổ dân phố 4
Bản xem trước **chỉ chạy trên Mac**, chưa phát hành. Giao diện không có dữ liệu cư dân, không nhận góp ý và không gửi câu hỏi tới ECC.

## Xem và kiểm tra
Cần Node.js 22 trở lên; không cần cài gói.
```sh
npm run build
npm test
npm run preview
```
Mở http://127.0.0.1:4173/ khi lệnh preview đang chạy. Dừng máy chủ bằng Ctrl+C. Nếu trùng cổng, chạy `PORT=4174 npm run preview`.

## Nội dung
`content/site.json` chứa thiết lập trang. Bài viết riêng trong `content/news` và `content/activities`, dịch vụ trong `content/services`; ảnh đã kiểm và duyệt để trong `media/`, không mang EXIF/vị trí. Đặt thời gian đăng và giờ dịch vụ dạng ISO với múi giờ, thí dụ `2026-12-17T20:00:00+07:00`. Tin tức cần URL và tên nguồn. Bài chưa xuất bản, đã lưu trữ hoặc chưa tới giờ không có trong bản build. Khung soạn duyệt và luồng xuất bản xem tài liệu trong `docs/`; không dùng `status` làm ranh giới phân quyền.

## Phát hành
Cấu hình Worker chỉ có Static Assets theo hướng dẫn Cloudflare. Không bật workers.dev hoặc preview URL, không có tuyến public hay nút tích hợp tự động; chưa xác nhận quyền build, ACL và rollback. Giữ địa chỉ tra cứu ban đầu của chủ dự án; không đổi trước xác nhận. Robots noindex không phải quyền truy cập. Không gửi preview tới host public trước nghiệm thu; không đưa thư mục Planning hoặc dữ liệu góp ý lên Git.
