# Kế Hoạch Triển Khai

## Giai Đoạn 1: API Và Quy Tắc Dữ Liệu

- Xong: `/api/tables` và `/api/tables/:id`.
- Xong: `/api/menu` và `/api/menu/:id`.
- Xong: `/api/orders` và `/api/orders/:id`.
- Xong: validate `table_id`, tình trạng bán của món, số lượng dương, trạng thái hợp lệ.
- Xong: ghi đơn và chi tiết đơn bằng D1 batch để tránh ghi thiếu dữ liệu.

## Giai Đoạn 2: Giao Diện Khách

- Xong: tải các món đang bán.
- Xong: đọc mã bàn từ `/order?table=ID`.
- Xong: giỏ hàng với nút tăng/giảm số lượng.
- Xong: khoá nút gửi trong lúc submit để tránh bấm trùng.
- Xong: hiển thị lỗi mạng để khách thử lại.

## Giai Đoạn 3: Giao Diện Nhân Viên

- Xong: polling `/api/orders` mỗi 3 giây.
- Xong: sắp xếp đơn theo `created_at DESC`.
- Xong: highlight đơn mới chưa xuất hiện ở lần poll trước.
- Xong: nút trạng thái `pending`, `preparing`, `done` với nhãn tiếng Việt.

## Giai Đoạn 4: Quản Lý Thực Đơn Và Bàn

- Xong: tạo/sửa/tạm ẩn/xoá món.
- Xong: tạo/xoá bàn.
- Xong: sinh URL QR dạng `/order?table=ID`.
- Xong: hiển thị mã QR cho từng bàn để tải/in và dán đúng lên bàn ngoài đời.

## Giai Đoạn 5: Làm Chắc Hệ Thống

- Cần thêm: test API cho validation và D1 writes.
- Cần thêm: browser smoke test cho luồng khách gửi đơn và nhân viên đổi trạng thái.
- Trước deploy: chạy `npm run preview` hoặc `npx opennextjs-cloudflare preview`.
