# V3 – Make / tự đăng bài TDP4 (nhánh thử riêng)
**Cập nhật 20/12/2026, 11:21 (VN). STAGING – chưa công bố, không dùng cho dữ liệu thật.**

## 1. Phạm vi và hiện trạng
- Kho riêng `Minhnhi841/ecc-portal-tdp4`, nhánh `v3-staging` tạo từ HEAD v2 `0897ce8d16d5d2dbcb7b2878bf1d7b5800ba9fae`. Main/v2 không đổi. Không thay đổi Community AI, Google Form góp ý và Apps Script góp ý. P1/P2 giữ lại làm đường quay lui; chưa ngắt trigger biên tập cũ cho đến cutover.
- Pages CMS: đã xác nhận tài khoản quản trị thấy đúng repo và nhánh V3; `.pages.yml` mới chỉ tại staging, hai collection Tin tức / Hoạt động khu dân cư, New entry bị vô hiệu, ID/slug/status/nguồn/ảnh chỉ đọc. Tiêu đề, tóm tắt và nội dung chỉnh được. Chưa có cộng tác viên CMS; không cấp thêm quyền. Các link Add trên overview có thể vẫn hiện dù New entry bị khóa tại collection; đó không phải ranh giới phân quyền. Chưa thử lưu thay đổi qua CMS; quản trị viên không dùng CMS để tạo bài mới, đổi status hoặc tải ảnh chưa kiểm. [Mở CMS V3](https://app.pagescms.org/github/Minhnhi841/ecc-portal-tdp4/v3-staging).
- Cloudflare kiểm kê API Pages: 0 project trong tài khoản được kết nối; hiện không có hosting, build/deploy Cloudflare hoặc URL public đã nghiệm thu. Không tự tạo website public. Cần thiết lập hosting/preview có giới hạn truy cập, kiểm cache, 404 và kết nối CMS trước quyết định phát hành.

## 2. Vận hành Form → Make
- [Form gửi bài](https://docs.google.com/forms/d/e/1FAIpQLSfp5FT2NnKkMcnQYy2MqylAuEzucq-Z2fh1sEtlhkAK7nSORQ/viewform): quyền responder Restricted; hiện chỉ một cán bộ đã được Minh chốt trong allowlist; thu email Verified; tắt chỉnh sửa phản hồi, cho gửi nhiều lượt. Tin tức yêu cầu HTTPS đúng tên miền `thanhnhat.daklak.gov.vn` hoặc `daklak.gov.vn`; hoạt động không bắt buộc nguồn. Không tự đăng từ nguồn giả mạo. Tối đa 5 ảnh JPEG/PNG ≤5 MiB/ảnh; Google Forms hiển thị giới hạn gốc 10 MB, hướng dẫn rõ 5 MB và Make từ chối tệp không đạt. Không gửi dữ liệu cá nhân hoặc ảnh gốc vào repo.
- [Sheet biên tập](https://docs.google.com/spreadsheets/d/1PXiqpsMYR2k4yE4McTw254x1g8SVtXvROmxzXHESDaA/edit) giữ `Form Responses 1` cột A:G và lịch sử. Không xóa/sắp xếp lại dữ liệu Form. Dòng cũ ≤5 không xử lý; gate thời điểm > 10:43 ngày 20/12/2026 (VN). Bốn dòng 6–9 trống khiến Watch New Rows nguồn gốc không nhận dòng 10. Tab [V3 Intake](https://docs.google.com/spreadsheets/d/1PXiqpsMYR2k4yE4McTw254x1g8SVtXvROmxzXHESDaA/edit#gid=320261221) là view công thức FILTER bỏ dòng trống sau 5, cột H giữ số dòng nguồn; không sửa công thức hay chèn/xóa/sắp xếp dòng gốc. Cursor Make chọn All trên view này (chỉ phản hồi mới), thực tế xử lý dòng 10 và 11 liền mạch.
- [Make scenario staging 7522736](https://us2.make.com/532220/scenarios/7522736/edit): Watch Rows → ghi RECEIVED → kiểm dòng/email/category/nguồn/timestamp/độ dài → tạo ID xác định từ sheet ID + gid + dòng gốc + timestamp → đọc HEAD và bài đã tồn tại (không ghi đè) → tách 0 ảnh/có ảnh → Drive metadata kiểm folder do Form tạo, mime và kích thước → download/resize ≤1200px/convert BMP rồi JPEG → kiểm marker JPEG và kích thước kết quả ≤1 MiB → tập hợp đủ số lượng ảnh, không trùng → commit atomic JSON + ảnh GitHub GraphQL theo expectedHeadOid → log SHA/route. Ảnh có tên theo ID bài + hash ID Drive, không ghi email/Drive ID gốc vào JSON bài. Không có bước duyệt người dùng.
- GitHub connection giới hạn đúng repo, Contents read/write, token lưu tại Make connection; không lưu token trong repo/blueprint/tài liệu. Google Sheets/Drive đã xác minh kết nối. Scenario staging **Inactive**, chỉ Run once; clone QA cũng inactive. Sequential xử lý để giảm xung đột; giới hạn 1 hàng mỗi lần chạy. Không chạy song song Make và P2 cùng quyền ghi production.
- [V3 Log](https://docs.google.com/spreadsheets/d/1PXiqpsMYR2k4yE4McTw254x1g8SVtXvROmxzXHESDaA/edit#gid=320261220): timestamp VN, chế độ, dòng Form, mã bài, chuyên mục, số ảnh, trạng thái, SHA, route/ghi chú. RECEIVED + STAGING_COMMITTED đã kiểm. Nếu chỉ RECEIVED hoặc Make báo lỗi, quản trị phải đối soát history; chưa có log terminal tự động cho mọi nhánh reject/error, retry/đối soát tự động chưa nghiệm thu; không coi đó là production ready. Các bài QC đã thêm STAGING_ARCHIVED_LOCAL404.
- Giữ V3 Intake/Log và bản ghi QA có nhãn, không xóa hàng gốc hoặc nội dung cũ.

## 3. Kết quả QC
| Ca | Kết quả | Credits |
|---|---|---:|
| Nội dung không ảnh, clone QA | PASS – commit `f194a57` | 6 |
| 1 ảnh JPEG, clone QA | PASS – `735b05f` | 14 |
| 5 ảnh JPEG/PNG, tin tức, clone QA | PASS – `06cdef2` | 34 |
| Google Form thật: dòng 10, không ảnh | PASS – run `aaff29aece2a48f596f4f7a26423b25d`, commit `c8dff0c78bfac6635ba499ad12e1b178303b7604` | 9 |
| Google Form thật: dòng 11, 1 ảnh PNG → JPEG | PASS – run `195389b3b99c478584519c20e1d7b2ce`, commit `a93833d2c20487308b77db6c9c8e022cb9d851d6` | 17 |
| Email không hợp lệ / dòng cũ / URL giả / ảnh trùng | PASS – không phát sinh commit (clone QA) | — |
| Ảnh repo tải lại: 7 JPEG | PASS – sạch metadata theo bộ kiểm Node; ảnh lớn 1200×800 | — |
| Build và HTTP preview local trước/sau archive 5 bài + 7 ảnh | PASS 200 → 404; tất cả bài QA status archived ở GitHub | — |
| Replay bài archived | PASS – QA kết nối và contract không hồi sinh/ghi đè | — |
| npm test | 14/14 (6 cũ + 8 V3) | — |
| Feedback test cô lập; P1/P2 cô lập | 7/7; 25/25 | — |

Gói Free 1000 credits/tháng, còn 290 tại lần đọc 20/12/2026, reset 22/12/2026 11:06 VN. Một scenario active là bot; không thay đổi bot. Bài 5 ảnh 34 credits trên clone chưa gồm Watch/log, dự kiến 37 nếu chi phí như 0/1 ảnh; chưa đo chính bản staging 5 ảnh. Các lượt Watch không lấy dữ liệu không có execution trong lịch sử; chưa đo độc lập chi phí poll trống (quota dùng chung). Không bật tự động trước khi chốt lịch theo số bài, chi phí poll thực tế và ngưỡng dự phòng 10%. Mốc kỹ thuật hiển thị Every 15 minutes nhưng Inactive.

## 4. Gỡ bài (Nhí thao tác)
Chủ dự án gửi URL chính xác hoặc ID bài và lý do. Nhí xác định đúng một bài, đối chiếu trạng thái trên HEAD và SHA, archive không xóa cứng; bảo toàn nội dung và ảnh lưu nội bộ. Công cụ `node integrations/v3/archive.mjs <ID hoặc /route/>` chỉ xem; `--apply <ID>` thực hiện ở local. Sau đó commit đúng nhánh bằng SHA (không force), build/redeploy, kiểm trang chủ/chuyên mục/link bài và ảnh riêng, cache/CDN, HTTP 404 trên URL thực. Nếu chưa có deploy hoặc chỉ check preview local, báo đúng phạm vi, không kết luận gỡ khỏi web công khai. Make kiểm bài đã tồn tại khi replay; không tự phục hồi. 
Tất cả 6 bài QA staging đã archive (5 bài QC mới và 1 bài kết nối trước). Gỡ thực tế trên host còn chờ thiết lập host. Ảnh giả lập còn giữ trong Drive/repo riêng phục vụ đối soát; không xuất bản lên dist khi không còn bài published tham chiếu.

## 5. Gate còn lại trước phát hành
1. Chốt quy trình cảnh báo/retry và kiểm ca 5 ảnh trên chính Form→Watch staging, kiểm 1 bài không hợp lệ và trạng thái log rõ ràng; thêm đối soát backlog; đo lượt poll trống và lịch tiết kiệm phù hợp quota bot. Không bật 15 phút mặc định.
2. Xác nhận quyền upload ảnh người dân, ACL và bộ nội dung thực đã được duyệt phạm vi công khai; runtime feedback giữ nguyên, cần kiểm gửi giả có thỏa thuận với người nhận, không thu dữ liệu thực khi chưa nghiệm thu.
3. Thiết lập Cloudflare Pages preview giới hạn truy cập, build `npm run build` → dist, Node ≥22; kiểm UI mobile, auto deploy theo branch, 404 và cache. Không tự công bố link public. CMS staging đã nhận config, kiểm lưu thay đổi qua CMS trên bài giả và xem kết quả deploy.
4. Minh và chị Loan nghiệm thu phạm vi; xác nhận chuyển nhánh đích, cập nhật Make branch và điểm cutover chỉ từ bài mới (dòng QA 10,11 đã archive; không replay), tắt trigger editorial P2 nhưng giữ feedback/bot; kiểm rollback SHA, bật lịch đã duyệt. Tiếp tục dùng Form hiện tại, không yêu cầu thao tác duyệt từng bài.
