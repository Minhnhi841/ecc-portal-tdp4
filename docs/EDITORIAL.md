# Biên tập Hoạt động khu dân cư TDP4

## Cán bộ gửi bài

1. Mở liên kết **Gửi bài hoạt động TDP4** do Minh cung cấp. Đăng nhập đúng tài khoản Google đã được Minh cho phép.
2. Điền **Tên hoạt động** và **Kể vài dòng về hoạt động**. Điền ngày nếu nhớ, hoặc để trống.
3. Bấm **Submit / Gửi**. Màn hình hiện “Đã gửi để duyệt, chưa đăng lên web”.

Minh nhận và xử lý ảnh riêng nếu bài cần ảnh. Form hiện có ba ô, chưa có nút tải ảnh. Cán bộ không cần viết tóm tắt, tìm URL nguồn, nén ảnh, soạn alt hoặc dùng GitHub.

## Minh nhận và duyệt

- Mở biểu mẫu **Gửi bài hoạt động TDP4** trong Google Forms trên tài khoản quản trị đã xác nhận. Vào **Responses → Individual** để xem từng bản gửi.
- Ghi quyết định trong hồ sơ riêng của người duyệt. Dùng Nháp, Chờ duyệt, Đã duyệt hoặc Trả sửa. Cán bộ gửi bài không chỉnh biểu mẫu quản trị hoặc bản nội dung đã chốt. Chỉ giao phần đã duyệt cho người có quyền quản lý mã nguồn để đưa lên V2.
- Người duyệt rà ngày, sự kiện, nguồn, quyền sử dụng ảnh và thông tin riêng tư. Nếu yêu cầu sửa, hướng dẫn cán bộ gửi lại hoặc bổ sung qua kênh riêng theo thỏa thuận của tổ. Phần góp ý của cư dân dùng luồng riêng.
- Không cấp Pages CMS Free cho người chỉ soạn bài. Vai trò cộng tác viên của Pages CMS Free không đáp ứng yêu cầu duyệt trước khi ghi lên nhánh phát hành. [Tài liệu Pages CMS](https://pagescms.org/docs/guides/collaborators/)

## Trạng thái và kiểm chứng

- Tài khoản quản trị là chủ sở hữu duy nhất. Cả **Editor view** và **Responder view** đều **Restricted**. Kênh đang mở nhận riêng theo danh sách quyền hiện có. Chưa mời cán bộ. Kết quả trả lời không hiện cho người gửi.
- Đã dùng tài khoản chủ sở hữu điền hai ô bắt buộc, để trống ngày, bấm gửi và thấy đúng lời xác nhận. Một phản hồi thử tên “Bài thử quy trình TDP4” vẫn còn trong Responses để nhận diện lần thử. Brave 390 px với hồ sơ chưa đăng nhập bị chặn khỏi màn hình gửi.
- Khi có danh sách được duyệt, chỉ thêm quyền **Responder**. Trước khi nhận bản thật, thử bằng một tài khoản được mời, một tài khoản đã đăng nhập ngoài danh sách và tài khoản đã thu hồi quyền. Kiểm tra người gửi cũng không có quyền xem phản hồi, sửa biểu mẫu hoặc vào kho mã nguồn. Các ca này chưa thử vì chưa cấp quyền cho tài khoản khác.
- Trên Brave ở 390 px, nháp giả không có thẻ và đường dẫn trả 404. Sau bước duyệt mô phỏng, thẻ và bài xuất hiện. Sau khi gỡ fixture, hai tệp bài thật khớp từng byte với bản trước thử và cả hai trang trả HTTP 200. Kích thước điện thoại là mô phỏng. Thao tác gửi Forms của chủ sở hữu đã thử ở cửa sổ Brave trên Mac.

## Đưa bài Hoạt động đã duyệt lên V2

1. Minh đọc bản gửi và giữ bản gốc trong kênh nhận riêng. Việc chọn trạng thái, xác minh ngày, kiểm nguồn, tóm tắt và duyệt ảnh thuộc về Minh hoặc người được giao. Ghi quyết định cùng bản nội dung chốt trong hồ sơ riêng của người duyệt (Nháp, Chờ duyệt, Đã duyệt hoặc Trả sửa).
2. Sau khi chốt Đã duyệt, Minh giao cho người có quyền quản lý mã nguồn bản chữ và ảnh được phép hiển thị. Chỉ copy phần nội dung đã duyệt sang website. Ngày hoạt động khác ngày đăng và có thể không biết.
3. Người quản lý mã nguồn sao chép [mẫu JSON](templates/hoat-dong-da-duyet.json) vào `content/activities/<slug>.json`. Tên tệp, `id` và `slug` dùng cùng chuỗi không dấu, viết thường và nối bằng gạch ngang. Thay nội dung mẫu và `publishedAt` bằng giờ dự kiến hiển thị trên V2, có múi giờ `+07:00`. `published` cho phép hiện trên bản dựng. Thao tác này thuộc người quản lý mã nguồn sau khi có duyệt. Nếu có nguồn công khai đã kiểm, điền cả tên và URL HTTPS. Nếu có ảnh đã duyệt, dùng bản bỏ EXIF trong `media/` và thêm từng mục vào `gallery` theo dạng `{"path":"media/ten-anh.webp","alt":"Mô tả ảnh bằng tiếng Việt"}`. Ảnh đầu tiên được dùng trên thẻ khi chưa có ảnh bìa riêng.
4. Chạy `npm run build` và `npm test`. Mở tab [Hoạt động](http://127.0.0.1:4621/hoat-dong/) rồi kiểm tra thẻ, bài chi tiết, nguồn và bộ ảnh. Nếu máy chủ chưa chạy, dùng `PORT=4621 npm run preview` trong thư mục V2. Giữ slug khi sửa bài cũ. Để gỡ bài khỏi V2, chuyển sang `archived` và dựng lại.

Trạng thái trong JSON điều khiển đầu ra của trình dựng. Quyền Drive và quyền quản lý mã nguồn là hai phần riêng. Mẫu chỉ dành cho người quản lý mã nguồn. Người gửi điền tên hoạt động, vài dòng kể việc đã làm và ngày nếu nhớ.

## Duyệt bài trong Google Sheets

Có thể dùng [menu TDP4 trong bảng duyệt](../integrations/editorial/README.md) để biên tập và tạo tệp bài chữ trên nhánh `v2`. Tài liệu này mô tả cả quy trình sửa tệp thủ công khi cần xử lý ảnh đã duyệt.
