import { expect, test } from "@playwright/test";

const categories = [
  ["/van-hoa/phong-tuc", "phong-tuc"],
  ["/van-hoa/tin-nguong", "tin-nguong"],
  ["/van-hoa/nghe-thuat", "nghe-thuat"],
  ["/van-hoa/le-hoi", "le-hoi"],
];
for (const [path, category] of categories) {
  test(`${category}: trạng thái công bố phản ánh dữ liệu thực`, async ({ page }) => {
    await page.route("**/data/catalog.json", async route => {
      const response = await route.fetch();
      const catalog = await response.json();
      let published = false;
      await route.fulfill({ json: catalog.map(item => {
        if (!published && item.categoryId === category && item.articleId) {
          published = true;
          return { ...item, status: "published" };
        }
        return item;
      }) });
    });
    await page.goto(path);
    await expect(page.locator("[data-topic-status]")).toHaveText("Đã có bài viết");
    await expect(page.locator("[data-topic-articles] a").first()).toBeVisible();
    await expect(page.locator("[data-topic-articles]")).not.toContainText("đang được biên soạn");
  });
}

test("xem bản thảo giữ chế độ xem khi mở bài; lỗi slug vẫn có đường dẫn ID", async ({ page }) => {
  await page.route("**/data/slug-index.json", route => route.fulfill({ status: 503 }));
  await page.goto("/van-hoa/nghe-thuat?preview=1");
  await expect(page.locator("[data-topic-status]")).toHaveText("Bản xem trước");
  await expect(page.locator("[data-topic-articles] a").first()).toHaveAttribute("href", /\/chi-tiet\?id=cul\d{4}&preview=1$/);
});

test("lỗi catalog không bị báo nhầm là đang biên soạn", async ({ page }) => {
  await page.route("**/data/catalog.json", route => route.fulfill({ status: 503 }));
  await page.goto("/van-hoa/phong-tuc");
  await expect(page.locator("[data-topic-status]")).toHaveText("Chưa tải được nội dung");
  await expect(page.locator("[data-topic-articles]")).toContainText("Không tải được bài viết");
});
