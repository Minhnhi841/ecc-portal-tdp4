# Cổng thông tin Tổ dân phố 4

**Cập nhật tên miền 20/12/2026.** Địa chỉ công khai ưu tiên: [https://tdp4thanhnhat.dpdns.org/](https://tdp4thanhnhat.dpdns.org/). DigitalPlat DNS giữ 4 bản ghi A `@` (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153); thêm CNAME `www` → `minhnhi841.github.io.` (TTL 300 giây), cả hai DNS node đã publish. GitHub đã cấp chứng chỉ domain chính, Enforce HTTPS bật. Cấu hình workflow production `PORTAL_BASE_PATH: ''` để phục vụ từ root (không còn prefix repo), commit `7783bea`, [Actions run](https://github.com/Minhnhi841/ecc-portal-tdp4/actions/runs/50639651345) build/test/deploy PASS. Đã mở trang chủ, kiểm liên kết menu, CSS, ảnh trang chủ và mở [bài bầu cử](https://tdp4thanhnhat.dpdns.org/hoat-dong/v3-3023abc29111c8cf8d18cf2177000b6b/) với cả 4 ảnh 1200×900 tải thành công; GitHub báo DNS check successful, URL HTTPS có `www` đã chuyển hướng thành công về tên miền chính. Make giữ Run once thủ công và không đổi luồng đăng/gỡ. Domain hết hạn 20/12/2027. Theo dashboard DigitalPlat ngày 20/12/2026, gia hạn miễn phí trong 120 ngày trước hạn (từ 22/08/2027); gia hạn sớm hơn có thể sử dụng credits. Khuyến nghị thực hiện gia hạn từ 22/08/2027 và hoàn tất trước 20/12/2027, kiểm tra lại chính sách tại thời điểm gia hạn. Chi phí domain và hosting hiện tại: 0 đồng.

**Cập nhật production 20/12/2026, 19:19 VN.** Minh xác nhận đưa V3 công khai và dùng bài bầu cử dòng Form 14 để kiểm thử. [Website](https://minhnhi841.github.io/ecc-portal-tdp4/) đã hoạt động; [bài bầu cử](https://minhnhi841.github.io/ecc-portal-tdp4/hoat-dong/v3-3023abc29111c8cf8d18cf2177000b6b/) hiển thị cả 4 ảnh (1200×900). 

- Bổ sung `trandangminh8401@gmail.com` vào allowlist Make và Monitor, giữ email cũ. Dòng 14 chuyển REJECTED_EMAIL → VALID → COMMITTED_STAGING → LIVE_VERIFIED, không gửi lại Form. Run `1b76ae664f7b4659a7a3bf1fe18f934d` tốn 32 credits, commit `f51d9f7`.
- PR #1 merge `v3-staging` vào `main`, release SHA `db932ae94bd82bd4130d1122d4b3b57f81893628`. [Actions run](https://github.com/Minhnhi841/ecc-portal-tdp4/actions/runs/50624013175) build/test/deploy đều success. Bài đã kiểm trang chủ, trang bài và 4 ảnh; một bài QA archive hiển thị trang không tìm thấy trên host. Form góp ý vẫn nhúng; chưa kiểm gửi thực/điện thoại thật.
- Make scenario 7522736 đã chuyển đích HEAD / commit sang `main`, ghi log PRODUCTION_COMMITTED. V3 Monitor phân biệt commit production và LIVE_VERIFIED. Chưa thử một submission mới sau khi đổi nhánh; chỉ chạy Run once thủ công đến reset credits theo Minh, không bật lịch. Khi bài mới ở Monitor PENDING, bấm Run once trong Make; xem commit và Actions hoàn tất, rồi xác minh URL. Không replay dòng cũ.
- CMS production dùng nhánh main; chưa kiểm thao tác lưu CMS trên main. P1/P2 giữ đường quay lui, chưa tắt trigger biên tập cũ; không dùng P2 để đăng. Bot không đổi. Hạn chế archive trên kho Public vẫn như đã xác nhận. 

Các phần dưới ghi lại lịch sử staging trước khi phát hành; trạng thái production ở trên được ưu tiên.


## V3 staging • 20/12/2026

**Điểm dừng:** Hạ tầng và luồng đăng/gỡ trên staging đã chuẩn bị; chờ xác nhận phát hành bản thử công khai để nghiệm thu trên GitHub Pages. Không bật Make, merge main hoặc tắt P2 trong checkpoint này. [Bảng nghiệm thu và bước tiếp tục](integrations/v3/README.md#checkpoint-bàn-giao--20122026).
- Nhánh `v3-staging` riêng, baseline v2 `0897ce8`. [Tiến độ & vận hành V3](integrations/v3/README.md) • [Make staging (Inactive)](https://us2.make.com/532220/scenarios/7522736/edit) • [Pages CMS V3](https://app.pagescms.org/github/Minhnhi841/ecc-portal-tdp4/v3-staging).
- PASS Form thật → Sheet `V3 Intake` (bỏ dòng trống, giữ số dòng gốc) → Make → GitHub staging: bài 0 ảnh (9 credits), bài 1 ảnh (17 credits), bài tin tức 5 ảnh (37 credits), bài nguồn sai bị chặn (2 credits, không GitHub). ghi bài + ảnh trong cùng commit; nhật ký RECEIVED / STAGING_COMMITTED và archive đã ghi. [V3 Monitor](https://docs.google.com/spreadsheets/d/1PXiqpsMYR2k4yE4McTw254x1g8SVtXvROmxzXHESDaA/edit#gid=320261222) tự đối soát, hiển thị nguồn sai/treo log/pending; không tự retry. Chỉ nhận email Verified được phép, bài mới; không duyệt thủ công.
- PASS 14/14 website, 7/7 góp ý cô lập, 25/25 biên tập cũ cô lập. Archive 6 bài và 12 ảnh HTTP 200→404 trên preview local. 7 bài QA và 1 bài hoạt động cũ đã archive trong repo; không hiển thị trên website, lịch sử Git đã public.
- Hosting GitHub Pages Free: repo đã chuyển Public theo quyết định của chủ dự án, bao gồm lịch sử Git và bài archive; gỡ bài chỉ ẩn trên website, không thu hồi được lịch sử/bản sao. Đã lưu source GitHub Actions, Enforce HTTPS bật. URL dự kiến `https://minhnhi841.github.io/ecc-portal-tdp4/`; chưa deploy. Workflow chỉ nằm ở staging, chỉ phát hành từ main; build `PORTAL_BASE_PATH=/ecc-portal-tdp4` đã qua 14/14 test và 162 kiểm tra đường dẫn nội bộ. Chưa kiểm 404 remote, chưa nghiệm thu retry tự động, feedback thực và lịch tiết kiệm. Một poll trống không có execution mới, credit chưa đổi trong mẫu đo; dự trù 1 credit/poll đến khi có số liệu dài hơn. Giữ lịch Make tắt và P2/bot/góp ý nguyên trạng đến cutover được duyệt riêng (Minh + chị Loan).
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

Menu TDP4 hỗ trợ nhập một phản hồi vào tab duyệt, biên tập, duyệt ảnh đính kèm và xác nhận ghi bài vào nhánh `v2` của kho hiện đã Public và gỡ bài. Xem [cách cài đặt và thử Apps Script](integrations/editorial/README.md).

Nhánh V2 trong kho hiện đã Public giữ bài ra quân dạng chữ. Bộ ảnh ra quân còn chờ rà quyền sử dụng và nằm trong bản xem thử trên Mac.

### Giao diện bản 4621 (18/12/2026)
- Trang chủ có ảnh thu nhỏ và tóm tắt cho tin tức lẫn hoạt động khu dân cư.
- Bài cuộc thi chuyển đổi số của phường Thành Nhất có áp phích và trình xem quyết định, thể lệ ngay trên trang.
- Nhánh `v2` là bản dự phòng, không phải bản phát hành; mã nguồn có thể truy cập công khai. Ảnh ra quân chưa xác nhận quyền phổ biến tiếp tục chỉ lưu trên bản nội bộ Mac.
