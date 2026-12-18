# Tổ dân phố 4 • Hoàn thiện bản xem trước V2

Minh chốt bố cục V2. Chị Loan đã xem và khá đồng thuận. Bản này chỉ chạy trên Mac. Việc công bố vẫn chờ nghiệm thu riêng.

## Xem trên Mac

1. Mở [trang chủ V2](http://127.0.0.1:4621/) hoặc [trang Liên hệ](http://127.0.0.1:4621/lien-he/). Mở [bảng so sánh](../review/index.html) từ Finder để xem các ảnh chụp kể cả khi máy chủ đã dừng.
2. Nếu máy chủ đã dừng, mở Terminal trong thư mục `ecc-portal-tdp4-ui-v2` và dùng Node.js 22 trở lên. Không cần cài gói.

```sh
npm run build
PORT=4621 npm run preview
```

3. Giữ cửa sổ Terminal đang chạy trong lúc xem. Dùng Ctrl+C khi cần dừng tiến trình vừa mở. Thư mục V2 độc lập với bản cũ. Không bật chia sẻ mạng.
4. Muốn thử lại các kiểm thử tự động, chạy hai lệnh bên dưới trong cùng thư mục. Bài kiểm thử trang sẽ dựng lại dist. Không chỉnh tệp trong dist bằng tay.

```sh
npm test
node --test integrations/feedback/feedback.test.cjs
```

## Bản sửa

Nút Hỏi Community Bot từng che dòng ghi công trên màn hình 360 × 720 px. Bản sửa dành một hàng riêng dưới vùng cuộn, có khoảng cách an toàn ở cạnh dưới. Nút luôn ở trong tầm bấm. Khi màn hình thấp, cuộn phần nội dung phía trên nút để đọc chân trang. Hộp thoại cuộn riêng, giữ nút Đóng trong tầm nhìn khi chiều cao hạn chế và chừa chỗ cho viền chọn bàn phím. Khi in, trang hiện đầy đủ nội dung và ẩn nút bot.

Bố cục trang chủ, năm mục điều hướng, Liên hệ, dòng ghi công, thời hạn dịch vụ và liên kết tra cứu được giữ nguyên. Góp ý và gửi chat vẫn tắt. Không thay đổi máy chủ, tích hợp hoặc dữ liệu cư dân.

- [Trước khi sửa](../review/footer-before-360.png) · [Khi mở bản mới](../review/brave-minh-hoa-360.png) · [Khi cuộn hết](../review/brave-footer-360.png)
- [Chiều ngang 568 × 320](../review/dialog-tab-568x320.png) · [Chân trang ở 320 × 240](../review/footer-320x240.png)

## Ảnh hội trường và ảnh Liên hệ

Ngày 18/12, hai vị trí đã có hình và mô tả tiếng Việt. Khi thay ảnh, kiểm tra quyền sử dụng và bỏ EXIF, vị trí. Kiểm tra kỹ khuôn mặt, biển số, giấy tờ và thông tin cá nhân trước khi đưa vào thư mục. Không dùng ảnh chứa thông tin liên hệ thay cho chữ dễ đọc bằng trình đọc màn hình.

| Vị trí | Hai trường trong content/site.json | Hiển thị |
| --- | --- | --- |
| Trang chủ | heroImage và heroAlt | Minh họa 1600 × 900, giữ trọn tỷ lệ 16:9 bên phải chữ trên máy tính và dưới nút tra cứu trên điện thoại. |
| Liên hệ | contactImage và contactAlt | Ảnh chụp cổng thật 1280 × 960, giữ nguyên khung 4:3 dưới tiêu đề. |

Khi thay ảnh, dùng thư mục `media/` ở gốc V2, đặt tệp JPG, JPEG, PNG hoặc WebP tối đa 1 MiB mỗi ảnh. Dùng tên tệp gồm chữ cái Latin không dấu, số, gạch dưới hoặc gạch nối và đuôi viết thường. Điền đường dẫn tương đối như `media/hoi-truong.webp` vào trường Image tương ứng và mô tả đúng ảnh vào trường Alt. Để cả hai giá trị rỗng nếu chưa có ảnh. Nếu đổi kích thước ảnh, cập nhật thuộc tính chiều rộng và chiều cao tương ứng trong src/build.mjs để giữ chỗ trước khi ảnh tải xong. Chạy `npm run build`, tải lại hai trang và kiểm tra độ rõ cùng mô tả. Thông tin đầu mối liên hệ vẫn chờ xác nhận riêng.

## Kết quả kiểm tra

| Phạm vi | Kết quả |
| --- | --- |
| Kiểm thử Node | 5/5 kiểm thử trang và 7/7 kiểm thử giả lập góp ý. Đã kiểm tra dịch vụ hết hạn, vị trí ảnh độc lập, thiếu mô tả và đường dẫn ảnh sai và so sánh từng tệp với bản trong dist. |
| Brave trên Mac và Chromium | 7 trang và 404 ở 320 × 240, 320 × 568, 360 × 720, 390 × 844, 568 × 320, 640 × 360, 720 × 450, 768 × 1024, 1024 × 768 và 1440 × 900. Không tràn ngang. Nút luôn nằm ngoài vùng cuộn ở 11 vị trí được đo trên mỗi trang. |
| Bàn phím và liên kết | Trên Brave, đã đi qua năm mục chính, Liên hệ, Quyền riêng tư, liên kết bỏ qua điều hướng, Tab, Enter, Escape, mở và đóng hộp thoại, trả tiêu điểm. Đã xác nhận liên kết tra cứu trỏ tới https://dichvucong.gov.vn/. |
| Tải hình chậm | Trì hoãn tải minh họa trên Brave. Nút tra cứu giữ nguyên vị trí và kích thước ở 320 × 568, 390 × 844, 568 × 320 và 1440 × 900. |
| Mô phỏng chạm | Brave trên Mac mở năm mục chính, hộp thoại, Liên hệ, Quyền riêng tư và quay lại trang chủ ở 320 × 568, 390 × 844 và 568 × 320. |
| WebKit có sẵn trên Mac | 40/40 lượt với WKWebView tạm thời, kiểm tra menu, chiều rộng, nút bot, hộp thoại và chân trang. Mức 100% dùng 360 × 720, 568 × 320 và 1440 × 900. Mức pageZoom 200% dùng 640 × 640 và 1440 × 900, vùng nhìn thực tế lần lượt 320 × 320 và 720 × 450 CSS px. |

Để kiểm tra thủ công, mở V2 ở chiều rộng 360 px và chiều cao 720 px. Cuộn hết trang, mở Quyền riêng tư rồi quay lại. Chọn Hỏi Community Bot, dùng Tab để tới Tra cứu thủ tục và Escape để trở về nút. Thử lại ở chiều ngang và mức thu phóng 200%.

## Giới hạn và quyết định còn chờ

Brave đã chạy tự động bằng trình duyệt cài trên Mac với hồ sơ tạm, không hiển thị cửa sổ. Các kích thước điện thoại và thao tác chạm là mô phỏng. Chưa thử thiết bị thật, trình đọc màn hình, thu phóng trong Brave hoặc trang Dịch vụ công bên ngoài. Mức 200% đã thử bằng WKWebView. Không tiếp tục dùng ứng dụng Safari theo lựa chọn của Minh.

Xem [trạng thái 18/12](STATUS-2026-12-18.md) và [điều kiện phát hành](RELEASE-GATES.md).
