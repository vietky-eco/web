# Việt Ký Web

Website khám phá lịch sử và văn hóa Việt Nam, xây dựng bằng HTML, CSS và JavaScript thuần. Dữ liệu nội dung được lưu trong các tệp JSON của repository.

## Yêu cầu

- Node.js 24 và npm (phiên bản Node đang dùng trong CI).
- Trình duyệt hiện đại. Kiểm thử giao diện tự động dùng Chromium do Playwright cài đặt.

## Chạy trên máy

```bash
git clone https://github.com/vietky-eco/web.git
cd web
npm ci
npm start
```

Mở <http://127.0.0.1:4173>. Server local sử dụng các route trong `vercel.json`, ví dụ `/chuyen-su/dong-thoi-gian` và `/chi-tiet?id=evt0001`. Dừng server bằng `Ctrl+C`.

Không mở `index.html` trực tiếp bằng `file://`: ứng dụng tải component và JSON qua HTTP. Một server tĩnh thông thường có thể mở các tệp HTML, nhưng không tự hỗ trợ các route thân thiện như cấu hình Vercel; dùng `npm start` để kiểm tra đầy đủ các route.

Trên localhost, trang tìm kiếm, Khám phá, trắc nghiệm, bản đồ, các chuyên mục văn hóa và Nguồn tư liệu hỗ trợ `?preview=1` để xem bản thảo. Dòng thời gian trên localhost mặc định hiển thị bản thảo; thêm `?preview=0` để kiểm tra trạng thái công khai. Ví dụ: <http://127.0.0.1:4173/van-hoa/nghe-thuat?preview=1>.

Trạng thái biên tập và tham số xem thử chỉ điều khiển giao diện, không phải cơ chế kiểm soát truy cập: các tệp JSON và một số đường dẫn chi tiết vẫn có thể truy cập trực tiếp. Không lưu thông tin riêng tư hoặc bí mật trong repository. Xem thử không đồng nghĩa nội dung đã được duyệt xuất bản.

## Kiểm tra

```bash
npm run lint
node scripts/check-repo.mjs
node scripts/build-catalog.js --check
node scripts/build-source-index.mjs --check
node scripts/validate-content.js
node --test tests/*.test.js
```

`build-catalog.js --check` và `build-source-index.mjs --check` đối chiếu hai chỉ mục với dữ liệu gốc; `validate-content.js` kiểm tra một số quy tắc JSON, ID và tham chiếu. Các lệnh này không thay thế kiểm định JSON Schema đầy đủ, kiểm tra bản quyền hoặc review sử liệu.

Để chạy kiểm thử trình duyệt lần đầu:

```bash
npx playwright install chromium
npm run test:e2e
```

Playwright khởi chạy server local qua cấu hình tại `playwright.config.mjs`. Nếu thiếu thư viện hệ thống, xem thông báo cài đặt của Playwright và hướng dẫn phù hợp với hệ điều hành. Bộ `tests/e2e/deploy-smoke.spec.mjs` dành cho kiểm thử site triển khai; xem `playwright.deploy.config.mjs` trước khi chạy riêng bộ đó.

## Cấu trúc dữ liệu

| Prefix | Nội dung | Ví dụ |
| --- | --- | --- |
| `evt` | Sự kiện | `data/evt/evt0001.json` |
| `per` | Thời kỳ | `data/per/per0001.json` |
| `ppl` | Nhân vật | `data/ppl/ppl0001.json` |
| `plc` | Địa danh | `data/plc/plc0001.json` |
| `cul` | Văn hóa | `data/cul/cul0001.json` |
| `art` | Bài viết | `data/art/art0001.json` |
| `src` | Nguồn tư liệu | `data/src/src0001.json` |
| `sty`, `tml`, `img` | Story, timeline, metadata ảnh | `data/img/img0001.json` |

ID có ba chữ cái và bốn chữ số; tên file phải khớp ID. Các ID ở các nhóm là độc lập: `evt0001` không tự động tương ứng với `art0001`; quan hệ được khai báo qua trường như `articleId`, `periodIds` và `sourceIds`. Không phải tệp placeholder rỗng nào cũng là dữ liệu sử dụng được.

`data/catalog.json` là chỉ mục được sinh từ các Entity (`evt`, `per`, `ppl`, `plc`, `cul`); `data/source-index.json` là chỉ mục nguồn được sinh từ `data/src/`. `data/slug-index.json` ánh xạ URL chi tiết sang ID. Quy tắc và các trường được khai báo trong `schemas/`; xem thêm [tổng quan thư mục](docs/folder-structure.md).

## Thêm hoặc sửa nội dung

1. Chọn ID chưa được sử dụng trong đúng thư mục; kiểm tra cả tên file placeholder. `scripts/new-id.js` hiện chưa triển khai cấp ID tự động.
2. Tạo hoặc sửa JSON theo schema tương ứng. Với một sự kiện, tham khảo `data/evt/evt0001.json`: ghi tiêu đề, tóm tắt, thời gian nếu biết, ID thời kỳ và `sourceIds` phù hợp. Không suy đoán ngày tháng, quan hệ hay vị trí khi nguồn chưa chứng minh.
3. Tạo hoặc cập nhật bản ghi nguồn trong `data/src/`, có thông tin trích dẫn và URL hoặc vị trí tra cứu. Nếu có bài, ảnh hoặc nội dung liên quan, kiểm tra từng ID và tệp tham chiếu. Với ảnh, ghi tác giả, giấy phép và nguồn theo metadata.
4. Giữ trạng thái `draft` hoặc `review` cho nội dung chưa được duyệt; chỉ chuyển `published` sau quy trình kiểm chứng của nhóm. Việc JSON hợp lệ hoặc có URL không chứng minh nội dung đã được duyệt.
5. Nếu thay đổi Entity, chạy `node scripts/build-catalog.js`; nếu thay đổi nguồn, chạy `node scripts/build-source-index.mjs`. Kiểm tra diff của các chỉ mục, cập nhật `data/slug-index.json` khi thêm đường dẫn chi tiết, rồi chạy các lệnh kiểm tra ở trên. Kiểm tra thủ công URL chi tiết và nguồn liên quan qua server local.

## Nguồn và giới hạn nội dung

Nguồn cụ thể được ghi theo `sourceIds` trong từng bản ghi; danh mục nguồn nằm ở `data/src/`. Ví dụ, `src0001` dẫn đến bài [Nhà Đinh với sự nghiệp thống nhất đất nước](https://baotanglichsu.vn/VI/Articles/3096/10060/nha-djinh-voi-su-nghiep-thong-nhat-djat-nuoc.html) tại Bảo tàng Lịch sử quốc gia. Đọc từng bản ghi nguồn để biết tác giả, vị trí trích dẫn và trạng thái kiểm duyệt.

Dữ liệu trong repository đang được biên tập; nhiều bản ghi và tài nguyên vẫn là bản nháp hoặc placeholder. Không mặc định nguồn, ảnh, ranh giới hay suy luận lịch sử đã được xác minh chỉ vì chúng có mặt trong kho dữ liệu.

## Giấy phép

Mã nguồn được phân phối theo [Apache License 2.0](LICENSE). Giấy phép nội dung, hình ảnh và tư liệu bên thứ ba phải được kiểm tra theo từng nguồn và metadata tương ứng.
