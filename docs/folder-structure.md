# Cấu trúc repository Việt Ký

Tài liệu này mô tả vai trò chính của các thư mục trong repository. Không suy ra tệp có nội dung hoặc đã hoàn thành chỉ từ tên của nó.

| Đường dẫn | Vai trò |
| --- | --- |
| `index.html` | Điểm vào trang chủ. |
| `pages/` | Các trang HTML, gồm trang chi tiết và trang chuyên mục. |
| `components/` | Các fragment HTML dùng chung, như header và footer. |
| `css/token.css`, `css/base.css` | Biến thiết kế và kiểu dáng nền. |
| `css/components/`, `css/pages/` | Kiểu dáng cho thành phần dùng chung và từng trang. |
| `js/core/` | Các chức năng nền như tải component, catalog, tài nguyên và ánh xạ đường dẫn. |
| `js/components/` | Hành vi UI dùng chung như header, tìm kiếm và thành phần bài viết. |
| `js/features/`, `js/pages/`, `js/engine/` | Logic tính năng, khởi tạo từng trang và các renderer. Một số tệp có thể vẫn là placeholder. |
| `data/` | JSON nội dung theo prefix ID; `catalog.json` và `source-index.json` là chỉ mục được sinh; `slug-index.json` ánh xạ đường dẫn chi tiết. |
| `schemas/` | Các JSON Schema mô tả cấu trúc dữ liệu. |
| `assets/` | Ảnh, icon, audio và tài nguyên giao diện; kiểm tra metadata và giấy phép trước khi dùng. |
| `scripts/` | Server phát triển và các công cụ kiểm tra dữ liệu. `new-id.js` hiện là placeholder. |
| `tests/` | Kiểm thử module và Playwright trong `tests/e2e/`. |
| `vercel.json` | Rewrite đường dẫn triển khai; server local cũng đọc cấu hình này. |

## Luồng nội dung chi tiết

Trang chi tiết nhận ID hoặc slug. `js/pages/detail.js` dùng `content-loader.js` và `id-resolver.js` để tải Entity cùng các tài nguyên được tham chiếu, sau đó `article-renderer.js` dựng nội dung. Khi một ID không tồn tại hoặc JSON không hợp lệ, giao diện hiển thị trạng thái lỗi; nguồn hoặc ảnh lỗi được xử lý theo khả năng của trang.

## Dữ liệu và trạng thái

Entity gốc nằm trong `data/evt`, `data/per`, `data/ppl`, `data/plc`, `data/cul`. Một Entity liên kết bài, nguồn, thời kỳ hoặc đối tượng khác qua ID được khai báo rõ. File 0 byte không phải JSON và không phải bằng chứng rằng nội dung đã hoàn thành.

`draft`, `review`, `published` là các trạng thái biên tập. Các chức năng công khai có thể lọc chỉ nội dung `published`; kiểm tra logic của từng trang khi phát triển. Đây không phải kiểm soát truy cập: JSON và một số trang chi tiết vẫn có thể được truy cập trực tiếp. Xem README để biết cách chạy local, xem thử và cập nhật hai chỉ mục.
