import { expect, test } from "@playwright/test";

const ARTIFACT_ROUTES = [
  ["/dau-xua/hien-vat/gach-dai-viet-quoc-quan-thanh-chuyen", "Gạch “Đại Việt quốc quân thành chuyên”", 3],
  ["/dau-xua/hien-vat/tien-thai-binh-hung-bao", "Tiền đồng Thái Bình Hưng Bảo", 3],
  ["/dau-xua/hien-vat/cot-kinh-phat-hoa-lu", "Cột kinh Phật thời Đinh tại Hoa Lư", 3],
  ["/dau-xua/hien-vat/ban-in-chieu-doi-do", "Bản in chữ Hán Chiếu dời đô (Thiên đô chiếu)", 3],
  ["/dau-xua/hien-vat/dau-chim-phuong-thoi-ly", "Đầu chim phượng đất nung thời Lý", 3],
  ["/dau-xua/hien-vat/coc-go-bach-dang-1288", "Cọc gỗ trận Bạch Đằng (1288)", 3],
  ["/dau-xua/hien-vat/chan-tang-rong-chua-phat-tich", "Chân tảng đá chạm đôi rồng chùa Phật Tích", 3],
  ["/dau-xua/hien-vat/cot-da-cham-rong-thang-long", "Cột đá chạm rồng và sóng nước khu vực Thăng Long", 3],
  ["/dau-xua/hien-vat/gach-vu-nu-long-doi", "Gạch đất nung khắc hình vũ nữ chùa Long Đọi", 3],
  ["/dau-xua/hien-vat/gom-men-ngoc-ly-tran", "Đĩa gốm men ngọc thế kỷ XI–XIV", 3],
  ["/dau-xua/hien-vat/thap-gom-hoa-nau-thoi-tran", "Thạp gốm hoa nâu thế kỷ XIII–XIV", 3],
  ["/dau-xua/hien-vat/trong-dong-long-doi-son", "Trống đồng Long Đọi Sơn", 3],
];

test("trang danh mục hiện vật hiển thị 12 hiện vật, bộ lọc nhóm/thời kỳ và không tràn ngang", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dau-xua/hien-vat");

  await expect(page.getByRole("heading", { level: 1, name: "Hiện vật lịch sử" })).toBeVisible();
  await expect(page.locator("#featured-artifact-title")).toHaveText("Gạch “Đại Việt quốc quân thành chuyên”");
  const cards = page.locator(".vk-artifact-card");
  await expect(cards).toHaveCount(12);
  await expect(page.locator(".vk-artifact-alcove-caption")).toHaveText("Kiến trúc & Gốm");
  await expect(page.locator("#artifacts-grid")).not.toContainText(/VK-HV/);

  for (let i = 0; i < 12; i++) {
    await expect.poll(() => cards.nth(i).locator("img").evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
  }

  await page.locator('[data-kind="architecture"]').click();
  await expect(cards).toHaveCount(7);
  await expect(page.locator("#artifacts-count")).toContainText("7 hiện vật");

  await page.locator('[data-period="per0001"]').click();
  await expect(cards).toHaveCount(1);

  await page.locator('[data-kind="all"]').click();
  await page.locator('[data-period="all"]').click();
  await expect(cards).toHaveCount(12);

  await page.locator("#artifacts-filter-input").fill("bach dang");
  await expect(cards).toHaveCount(1);
  await expect(page.locator("#featured-artifact-title")).toHaveText("Cọc gỗ trận Bạch Đằng (1288)");

  await page.locator("#artifacts-filter-input").fill("VK-HV-04");
  await expect(cards).toHaveCount(1);
  await expect(page.locator("#featured-artifact-title")).toContainText("Chiếu dời đô");
  await expect(page.locator("#artifacts-grid")).not.toContainText(/VK-HV/);

  await page.locator("#artifacts-filter-input").fill("khong ton tai xyz");
  await expect(page.locator("#artifacts-empty")).toBeVisible();
  await page.locator("#artifacts-reset-btn").click();
  await expect(cards).toHaveCount(12);

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(cards).toHaveCount(12);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("tất cả 12 trang chi tiết hiện vật hiển thị ảnh, nội dung và không tràn ngang", async ({ page }) => {
  test.setTimeout(60_000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  for (const [path, title, sectionCount] of ARTIFACT_ROUTES) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(path);
    await expect(page.locator("#detail-article")).toBeVisible();
    await expect(page.locator("#detail-title")).toHaveText(title);
    await expect(page.locator("#detail-content > section")).toHaveCount(sectionCount);
    const hasRomanPrefix = await page.locator("#detail-content > section h2").first().evaluate(
      el => getComputedStyle(el, "::before").content,
    );
    expect(hasRomanPrefix).toBe("none");
    await expect(page.locator("#detail-sources")).toBeVisible();

    const coverImg = page.locator("#detail-cover img");
    await expect(coverImg).toBeVisible();
    await expect.poll(() => coverImg.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(ARTIFACT_ROUTES[5][0]);
  await expect(page.locator("#detail-cover img")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
