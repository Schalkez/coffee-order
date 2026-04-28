# Bối Cảnh Hệ Thống Gọi Món QR

## Mục Tiêu Sản Phẩm

Xây dựng hệ thống gọi món web-only cho quán cafe:

- Mỗi bàn ngoài đời có một mã QR riêng được in ra và dán/đặt trên bàn.
- QR của bàn mở đường dẫn `/order?table=ID`.
- Khách ngồi tại bàn, quét QR, chọn món và gửi đơn.
- Nhân viên thấy đơn mới ở `/admin` và cập nhật trạng thái pha chế.
- MVP không có thanh toán, đăng nhập, thông báo push, analytics.

## Luồng Ngoài Đời

1. Chủ quán tạo bàn trong màn hình quản lý bàn.
2. Hệ thống sinh URL `/order?table=ID` và mã QR cho từng bàn.
3. Chủ quán tải hoặc in mã QR đó và dán/đặt đúng lên bàn tương ứng.
4. Khách quét QR trên bàn; hệ thống tự nhận biết `table_id` từ URL.
5. Đơn gửi về màn hình nhân viên, nhân viên chuyển trạng thái `pending` → `preparing` → `done`.

## Kiến Trúc Runtime

- Một app Next.js App Router duy nhất.
- Frontend và backend route handlers nằm chung repo.
- Chạy trên Cloudflare Workers qua OpenNext.
- Cloudflare D1 là database.
- Realtime MVP dùng polling mỗi 3 giây ở màn hình admin.

## Quyết Định Harness

- Dùng `wrangler.jsonc` theo khuyến nghị mới của Cloudflare Workers.
- Dùng OpenNext Cloudflare adapter với `open-next.config.ts`.
- Dùng `initOpenNextCloudflareForDev()` để `next dev` truy cập binding Cloudflare.
- Truy cập D1 qua `getCloudflareContext().env.DB` trong `lib/db.ts`.
- Không đặt `runtime = "edge"` trong route handlers.

## Tài Liệu Đã Đối Chiếu

- Cloudflare Next.js Workers guide: https://developers.cloudflare.com/workers/frameworks/web-apps/nextjs/
- OpenNext Cloudflare bindings guide: https://opennext.js.org/cloudflare/bindings
- Wrangler configuration guide: https://developers.cloudflare.com/workers/wrangler/configuration/
