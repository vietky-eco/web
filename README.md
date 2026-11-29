# Việt Ký Web

Website khám phá lịch sử và văn hóa Việt Nam.

## Tech Stack

- HTML5
- CSS3
- Vanilla JavaScript

## Chạy local

Chạy `npm ci` rồi `npm start` và mở `http://127.0.0.1:4173`. Server local đọc các route trong `vercel.json` để hỗ trợ đường dẫn như `/chuyen-su/su-kien`.

## Danh mục nguồn

Sau khi thêm hoặc sửa tệp trong `data/src/`, chạy `node scripts/build-source-index.mjs` để cập nhật `data/source-index.json`. Kiểm tra bằng `node scripts/build-source-index.mjs --check`. Chỉ nguồn có trạng thái `published` xuất hiện trong danh mục công khai; dùng `?preview=1` trên localhost để xem bản thảo.
