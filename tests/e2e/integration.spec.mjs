import { expect, test } from "@playwright/test";

// Catalog hiện chỉ có bản nháp: mô phỏng trạng thái đã duyệt cho bài kiểm thử,
// không thay đổi dữ liệu thật hay chính sách công bố của ứng dụng.
async function usePublishedFixtures(page) {
  await page.route("**/data/catalog.json", async route => {
    const response = await route.fetch();
    const data = await response.json();
    await route.fulfill({ json: data.map(item => ({ ...item, status: "published" })) });
  });
  await page.route(/\/data\/(evt|per)\/[^/]+\.json$/, async route => {
    const response = await route.fetch();
    const data = await response.json();
    await route.fulfill({ json: { ...data, status: "published" } });
  });
}

test("Trang chủ → Timeline → Detail → nội dung liên quan", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await usePublishedFixtures(page);
  await page.goto("/");
  await page.locator(".vk-hero-actions").getByRole("link", { name: /Dòng thời gian/ }).click();
  await expect(page).toHaveURL(/\/chuyen-su\/dong-thoi-gian$/);
  await page.locator(".periods").getByRole("button", { name: /Thời Đinh/ }).click();
  const event = page.locator('[data-event-id="evt0001"]');
  await expect(event).toBeVisible();
  await event.getByRole("link", { name: /Thống nhất đất nước/ }).click();
  await expect(page.locator("#detail-title")).toContainText("Đại Cồ Việt");
  await page.locator("#detail-related-list").getByRole("link", { name: /Hoa Lư/ }).click();
  await expect(page.locator("#detail-title")).toContainText("Hoa Lư");
  expect(errors).toEqual([]);
});

test("Trang chủ → Search → Detail", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await usePublishedFixtures(page);
  await page.goto("/");
  await expect(page.locator(".vk-header[data-initialized]")).toBeVisible();
  await page.locator("#vk-search-input").fill("Đinh Bộ Lĩnh");
  await page.locator("#vk-search-form").getByRole("button", { name: "Tìm kiếm" }).click();
  const popup = page.locator(".sr-dialog[open]");
  const result = popup.locator('a[href$="/chuyen-su/nhan-vat/dinh-bo-linh"]');
  await expect(result).toBeVisible();
  await result.click();
  await expect(page.locator("#detail-title")).toContainText("Đinh Bộ Lĩnh");
  expect(errors).toEqual([]);
});

test("Detail xử lý ID không tồn tại, JSON lỗi và nguồn không tải được", async ({ page }) => {
  await page.goto("/chi-tiet?id=evt9999");
  await expect(page.locator("#detail-error-title")).toHaveText("Không tìm thấy bài viết");
  await page.route("**/data/evt/evt0001.json", route => route.fulfill({ status: 200, body: "{invalid", contentType: "application/json" }));
  await page.goto("/chi-tiet?id=evt0001");
  await expect(page.locator("#detail-error-title")).toHaveText("Không thể tải bài viết");
  await expect(page.locator("#detail-error-message")).toContainText("JSON");
  await page.unroute("**/data/evt/evt0001.json");
  await page.route("**/data/src/src0001.json", route => route.fulfill({ status: 503 }));
  await page.goto("/chi-tiet?id=evt0001");
  await expect(page.locator("#detail-title")).toContainText("Đại Cồ Việt");
  await expect(page.locator("#detail-source-list")).toContainText("Nguồn src0001 hiện chưa tải được");
});
