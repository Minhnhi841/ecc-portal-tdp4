# V3 – Make / tự đăng bài TDP4

**Cập nhật production 20/12/2026, 19:19 VN.** Minh xác nhận đưa V3 công khai và dùng bài bầu cử dòng Form 14 để kiểm thử. [Website](https://minhnhi841.github.io/ecc-portal-tdp4/) đã hoạt động; [bài bầu cử](https://minhnhi841.github.io/ecc-portal-tdp4/hoat-dong/v3-3023abc29111c8cf8d18cf2177000b6b/) hiển thị cả 4 ảnh (1200×900). 

- Bổ sung `trandangminh8401@gmail.com` vào allowlist Make và Monitor, giữ email cũ. Dòng 14 chuyển REJECTED_EMAIL → VALID → COMMITTED_STAGING → LIVE_VERIFIED, không gửi lại Form. Run `1b76ae664f7b4659a7a3bf1fe18f934d` tốn 32 credits, commit `f51d9f7`.
- PR #1 merge `v3-staging` vào `main`, release SHA `db932ae94bd82bd4130d1122d4b3b57f81893628`. [Actions run](https://github.com/Minhnhi841/ecc-portal-tdp4/actions/runs/50624013175) build/test/deploy đều success. Bài đã kiểm trang chủ, trang bài và 4 ảnh; một bài QA archive hiển thị trang không tìm thấy trên host. Form góp ý vẫn nhúng; chưa kiểm gửi thực/điện thoại thật.
- Make scenario 7522736 đã chuyển đích HEAD / commit sang `main`, ghi log PRODUCTION_COMMITTED. V3 Monitor phân biệt commit production và LIVE_VERIFIED. Chưa thử một submission mới sau khi đổi nhánh; chỉ chạy Run once thủ công đến reset credits theo Minh, không bật lịch. Khi bài mới ở Monitor PENDING, bấm Run once trong Make; xem commit và Actions hoàn tất, rồi xác minh URL. Không replay dòng cũ.
- CMS production dùng nhánh main; chưa kiểm thao tác lưu CMS trên main. P1/P2 giữ đường quay lui, chưa tắt trigger biên tập cũ; không dùng P2 để đăng. Bot không đổi. Hạn chế archive trên kho Public vẫn như đã xác nhận. 

Các phần dưới ghi lại lịch sử staging trước khi phát hành; trạng thái production ở trên được ưu tiên.


## Checkpoint bàn giao · 20/12/2026

| Hạng mục | Trạng thái |
|---|---|
| Form biên tập → Sheets → Make → GitHub staging (0/1/5 ảnh) | PASS; 9/17/37 credits, không duyệt thủ công |
| Quyền và dữ liệu đầu vào | PASS các ca email/nguồn/dòng cũ đã kiểm; 1 email được duyệt, chỉ xử lý bài mới |
| Gỡ bài | PASS local 200→404, 7 bài QA archive; còn 1 bài hoạt động cũ đã archive; chưa kiểm 404 trên hosting |
| Build Pages | PASS 14/14 test, 11 HTML/162 link; workflow chỉ ở staging |
| GitHub Pages | Repo Public; Actions source đã lưu, HTTPS bật; chưa deploy |
| CMS | Cấu hình staging đã kiểm; chưa thử lưu bài giả |
| Góp ý | Giữ nguyên, 7/7 test cô lập; chưa nghiệm thu gửi và thông báo thực tế |
| Make | Inactive; không có incomplete execution khi kiểm lại; kết nối Sheets/Drive OK; chưa chốt lịch |
| Phát hành | CHỜ quyết định mở bản thử công khai; chưa merge main hoặc chuyển production |

**Điểm tiếp tục:** Sau khi Minh xác nhận phạm vi bản thử công khai, kiểm tra quyền nội dung/ảnh và triển khai bản thử đã duyệt; kiểm URL, mobile, bài mới, ảnh, archive/404 và cache trên host. Không tự chuyển sang production. Trước cutover chính thức cần Minh + chị Loan nghiệm thu, chốt quota/lịch Make, kiểm feedback thật, thử lưu CMS, xác nhận rollback và ngắt riêng trigger biên tập P2. Giữ bot và form góp ý nguyên trạng. Không replay dòng cũ. Không dùng Git public để chứa nội dung riêng, dữ liệu góp ý hoặc khóa truy cập.

**Mốc bàn giao:** build Pages `32b8426`, workflow `c0a9ecc`, quyết định public `37ff70f`, cấu hình Pages `b972b53`, README `3263d87`. Chưa có deployment trên Pages.

## 1. Phạm vi và hiện trạng
- Kho `Minhnhi841/ecc-portal-tdp4` (Public từ 20/12/2026), nhánh `v3-staging` tạo từ HEAD v2 `0897ce8d16d5d2dbcb7b2878bf1d7b5800ba9fae`. Main/v2 không đổi. Không thay đổi Community AI, Google Form góp ý và Apps Script góp ý. P1/P2 giữ lại làm đường quay lui; chưa ngắt trigger biên tập cũ cho đến cutover.
- Pages CMS: đã xác nhận tài khoản quản trị thấy đúng repo và nhánh V3; `.pages.yml` mới chỉ tại staging, hai collection Tin tức / Hoạt động khu dân cư, New entry bị vô hiệu, ID/slug/status/nguồn/ảnh chỉ đọc. Tiêu đề, tóm tắt và nội dung chỉnh được. Chưa có cộng tác viên CMS; không cấp thêm quyền. Các link Add trên overview có thể vẫn hiện dù New entry bị khóa tại collection; đó không phải ranh giới phân quyền. Chưa thử lưu thay đổi qua CMS; quản trị viên không dùng CMS để tạo bài mới, đổi status hoặc tải ảnh chưa kiểm. [Mở CMS V3](https://app.pagescms.org/github/Minhnhi841/ecc-portal-tdp4/v3-staging).
- Hosting: Minh chọn GitHub Pages Free thay Cloudflare Access do yêu cầu thẻ thanh toán. Đã chuyển repo sang Public, GitHub xác nhận visibility public; đã lưu Pages source GitHub Actions, Enforce HTTPS bật, chưa deploy website. Minh xác nhận công khai repo hiện tại và toàn bộ lịch sử, kể cả bài đã archive và các liên kết/chi tiết vận hành nội bộ đang có; quyền truy cập các dịch vụ quản trị không thay đổi. Archive chỉ gỡ khỏi website, không thể thu hồi nội dung trong Git hoặc bản sao của người khác. Đã kiểm kê 3 nhánh/41 commit cũ, 108 phiên bản blob text bằng mẫu token phổ biến (không phát hiện khóa dạng đã kiểm), 26 blob ảnh (2 JPEG cũ có EXIF, không phát hiện trường GPS/thiết bị/chủ sở hữu trong các tag kiểm). Kết quả scan mẫu không phải bảo đảm không còn dữ liệu nhạy cảm; không commit dữ liệu riêng, ảnh chưa phép, token hoặc bản gốc.
- GitHub Pages project site dự kiến `https://minhnhi841.github.io/ecc-portal-tdp4/`. Build hỗ trợ `PORTAL_BASE_PATH=/ecc-portal-tdp4`, chạy local mặc định `/`. Kiểm thử 14/14 và 11 HTML/162 đường dẫn nội bộ, không link thiếu. Workflow `.github/workflows/pages.yml` nằm tại staging, chỉ build và deploy khi `main` được cập nhật hoặc chạy thủ công trên `main`; đưa lên Pages duy nhất thư mục dist. Không bật lịch Make hoặc merge staging vào main trước khi chốt phát hành.

## 2. Vận hành Form → Make
- [Form gửi bài](https://docs.google.com/forms/d/e/1FAIpQLSfp5FT2NnKkMcnQYy2MqylAuEzucq-Z2fh1sEtlhkAK7nSORQ/viewform): quyền responder Restricted; hiện chỉ một cán bộ đã được Minh chốt trong allowlist; thu email Verified; tắt chỉnh sửa phản hồi, cho gửi nhiều lượt. Tin tức yêu cầu HTTPS đúng tên miền `thanhnhat.daklak.gov.vn` hoặc `daklak.gov.vn`; hoạt động không bắt buộc nguồn. Không tự đăng từ nguồn giả mạo. Tối đa 5 ảnh JPEG/PNG ≤5 MiB/ảnh; Google Forms hiển thị giới hạn gốc 10 MB, hướng dẫn rõ 5 MB và Make từ chối tệp không đạt. Không gửi dữ liệu cá nhân hoặc ảnh gốc vào repo.
- [Sheet biên tập](https://docs.google.com/spreadsheets/d/1PXiqpsMYR2k4yE4McTw254x1g8SVtXvROmxzXHESDaA/edit) giữ `Form Responses 1` cột A:G và lịch sử. Không xóa/sắp xếp lại dữ liệu Form. Dòng cũ ≤5 không xử lý; gate thời điểm > 10:43 ngày 20/12/2026 (VN). Bốn dòng 6–9 trống khiến Watch New Rows nguồn gốc không nhận dòng 10. Tab [V3 Intake](https://docs.google.com/spreadsheets/d/1PXiqpsMYR2k4yE4McTw254x1g8SVtXvROmxzXHESDaA/edit#gid=320261221) là view công thức FILTER bỏ dòng trống sau 5, cột H giữ số dòng nguồn; không sửa công thức hay chèn/xóa/sắp xếp dòng gốc. Cursor Make chọn All trên view này (chỉ phản hồi mới), thực tế xử lý dòng 10, 11, 12 rồi 13 liền mạch. Sau khi lưu lại bản ổn định 11:16, cursor tiếp tục dòng 13 đúng như mong đợi.
- [Make scenario staging 7522736](https://us2.make.com/532220/scenarios/7522736/edit): Watch Rows → ghi RECEIVED → kiểm dòng/email/category/nguồn/timestamp/độ dài → tạo ID xác định từ sheet ID + gid + dòng gốc + timestamp → đọc HEAD và bài đã tồn tại (không ghi đè) → tách 0 ảnh/có ảnh → Drive metadata kiểm folder do Form tạo, mime và kích thước → download/resize ≤1200px/convert BMP rồi JPEG → kiểm marker JPEG và kích thước kết quả ≤1 MiB → tập hợp đủ số lượng ảnh, không trùng → commit atomic JSON + ảnh GitHub GraphQL theo expectedHeadOid → log SHA/route. Ảnh có tên theo ID bài + hash ID Drive, không ghi email/Drive ID gốc vào JSON bài. Không có bước duyệt người dùng.
- GitHub connection giới hạn đúng repo, Contents read/write, token lưu tại Make connection; không lưu token trong repo/blueprint/tài liệu. Google Sheets/Drive đã xác minh kết nối. Scenario staging **Inactive**, chỉ Run once; clone QA cũng inactive. Sequential xử lý để giảm xung đột; giới hạn 1 hàng mỗi lần chạy. Không chạy song song Make và P2 cùng quyền ghi production.
- [V3 Log](https://docs.google.com/spreadsheets/d/1PXiqpsMYR2k4yE4McTw254x1g8SVtXvROmxzXHESDaA/edit#gid=320261220): timestamp VN, chế độ, dòng Form, mã bài, chuyên mục, số ảnh, trạng thái, SHA, route/ghi chú. RECEIVED + STAGING_COMMITTED đã kiểm. Tab [V3 Monitor](https://docs.google.com/spreadsheets/d/1PXiqpsMYR2k4yE4McTw254x1g8SVtXvROmxzXHESDaA/edit#gid=320261222) đối soát tự động bằng công thức, không dùng credits: PENDING, COMMITTED_STAGING, ARCHIVED, REJECTED_* và NEEDS_REVIEW; không sửa tab công thức. Bài không đạt bộ lọc trước GitHub chỉ ghi RECEIVED trong Make; Monitor hiển thị lý do từ chối, QC đã ghi QA_REJECTED_SOURCE thủ công sau khi kiểm history. Thử thêm router ghi REJECTED_INPUT phát sinh lỗi phạm vi module; đã quay về cấu hình 11:16 đã kiểm thử; không giữ bản lỗi. Với NEEDS_REVIEW, xem Make history (7 ngày), kiểm Drive/HEAD và SHA; nếu chưa commit thì replay đúng execution hoặc chọn lại cursor theo ID hàng helper trước hàng cần xử lý, rồi Run once. Nếu đã commit nhưng thiếu log, đối chiếu SHA và ghi log thủ công, không tạo lại bài. Không chỉnh sửa/đảo thứ tự hàng gốc, không retry tự động. Các bài QC có STAGING_ARCHIVED_LOCAL404.
- Giữ V3 Intake/Log và bản ghi QA có nhãn, không xóa hàng gốc hoặc nội dung cũ.

## 3. Kết quả QC
| Ca | Kết quả | Credits |
|---|---|---:|
| Nội dung không ảnh, clone QA | PASS – commit `f194a57` | 6 |
| 1 ảnh JPEG, clone QA | PASS – `735b05f` | 14 |
| 5 ảnh JPEG/PNG, tin tức, clone QA | PASS – `06cdef2` | 34 |
| Google Form thật: dòng 10, không ảnh | PASS – run `aaff29aece2a48f596f4f7a26423b25d`, commit `c8dff0c78bfac6635ba499ad12e1b178303b7604` | 9 |
| Google Form thật: dòng 11, 1 ảnh PNG → JPEG | PASS – run `195389b3b99c478584519c20e1d7b2ce`, commit `a93833d2c20487308b77db6c9c8e022cb9d851d6` | 17 |
| Google Form thật: dòng 12, 5 ảnh tin tức | PASS – run `54cf90a713e24dd4aa303dd841a4e509`, commit `5f52a73fa047f7fc394cf81eaec948f5afa9355f` | 37 |
| Google Form thật: dòng 13, URL ngoài allowlist | PASS – run `9a49f7b8c25c4d0ba4a9e5f9d8eab4fb`, chỉ Watch + log, không GitHub; Monitor REJECTED_SOURCE | 2 |
| Email không hợp lệ / dòng cũ / URL giả / ảnh trùng | PASS – không phát sinh commit (clone QA) | — |
| Ảnh repo tải lại: 12 JPEG | PASS – sạch metadata theo bộ kiểm Node; ảnh lớn 1200×800 | — |
| Build và HTTP preview local trước/sau archive 6 bài + 12 ảnh | PASS 200 → 404; tất cả bài QA status archived ở GitHub | — |
| Replay bài archived | PASS – QA kết nối và contract không hồi sinh/ghi đè | — |
| npm test | 14/14 (6 cũ + 8 V3) | — |
| Feedback test cô lập; P1/P2 cô lập | 7/7; 25/25 | — |

Gói Free 1000 credits/tháng, còn 251 credits (25,1%) tại lần đọc 20/12/2026 ~16:56, reset 22/12/2026 11:06 VN. Một scenario active là bot; không thay đổi bot. Đã đo 9/17/37 credits với 0/1/5 ảnh, nguồn sai 2 credits. Một lượt Run once trống 16:54: không có execution mới trong history, số operation tổ chức tăng 1 (756→757), số credits còn 251 không đổi tại lần đọc kế tiếp. Đây là một mẫu chia sẻ quota, không đủ bảo đảm poll định kỳ miễn phí; dự trù bảo thủ 1 credit/poll, 15 phút 2.880/tháng, 1 giờ 720, 4 lần/ngày 120 (30 ngày). Đề xuất bắt đầu 2–4 lần/ngày trong giai đoạn ít bài sau reset và chốt quota riêng cho bot, theo dõi thực tế; có thể Run once khi cần. Không tự bật lịch. Mốc kỹ thuật hiển thị Every 15 minutes nhưng Inactive.

## 4. Gỡ bài (Nhí thao tác)
Chủ dự án gửi URL chính xác hoặc ID bài và lý do. Nhí xác định đúng một bài, đối chiếu trạng thái trên HEAD và SHA, archive không xóa cứng; bảo toàn nội dung và ảnh trong Git (có thể truy cập công khai). Công cụ `node integrations/v3/archive.mjs <ID hoặc /route/>` chỉ xem; `--apply <ID>` thực hiện ở local. Sau đó commit đúng nhánh bằng SHA (không force), build/redeploy, kiểm trang chủ/chuyên mục/link bài và ảnh riêng, cache/CDN, HTTP 404 trên URL thực. Nếu chưa có deploy hoặc chỉ check preview local, báo đúng phạm vi, không kết luận gỡ khỏi web công khai. Make kiểm bài đã tồn tại khi replay; không tự phục hồi. 
Tất cả 7 bài QA staging đã archive (6 bài QC và 1 bài kết nối trước). Gỡ thực tế trên host còn chờ deploy và kiểm thử URL. Ảnh giả lập còn giữ trong Drive và repo Public phục vụ đối soát; không xuất bản lên dist khi không còn bài published tham chiếu.

## 5. Gate còn lại trước phát hành
1. Đã kiểm 5 ảnh trên Form→Watch và 1 bài nguồn sai, đối soát backlog V3 Monitor và một poll trống; quy trình retry thủ công. Còn phải chốt lịch tiết kiệm với Minh, đo dài hơn nếu cần. Không bật 15 phút mặc định.
2. Xác nhận quyền upload ảnh người dân, ACL và bộ nội dung thực đã được duyệt phạm vi công khai; runtime feedback giữ nguyên, cần kiểm gửi giả có thỏa thuận với người nhận, không thu dữ liệu thực khi chưa nghiệm thu.
3. Đã cấu hình Pages source GitHub Actions và bật Enforce HTTPS. Chưa deploy website; chưa công bố website chính thức; chờ nghiệm thu phạm vi nội dung, chức năng và chuyển main chỉ khi Minh và chị Loan xác nhận. Khi deploy kiểm HTTP 200/404, mobile và cache, rồi mới chuyển Make sang nhánh production tương ứng. CMS staging đã nhận config, còn kiểm lưu thay đổi qua CMS trên bài giả và xem kết quả deploy.
4. Minh và chị Loan nghiệm thu phạm vi; xác nhận chuyển nhánh đích, cập nhật Make branch và điểm cutover chỉ từ bài mới (dòng QA 10–12 đã archive; dòng 13 QA bị từ chối; không replay), tắt trigger editorial P2 nhưng giữ feedback/bot; kiểm rollback SHA, bật lịch đã duyệt. Tiếp tục dùng Form hiện tại, không yêu cầu thao tác duyệt từng bài.
