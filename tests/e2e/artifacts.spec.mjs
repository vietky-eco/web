import { expect, test } from "@playwright/test";

const ARTIFACT_ROUTES = [
  ["/dau-xua/hien-vat/gach-dai-viet-quoc-quan-thanh-chuyen", "Gạch “Đại Việt quốc quân thành chuyên”", 3],
  ["/dau-xua/hien-vat/tien-thai-binh-hung-bao", "Tiền đồng Thái Bình Hưng Bảo", 3],
  ["/dau-xua/hien-vat/cot-kinh-phat-hoa-lu", "Cột kinh Phật thời Đinh tại Hoa Lư", 3],
  ["/dau-xua/hien-vat/ban-in-chieu-doi-do", "Bản in chữ Hán Chiếu dời đô (Thiên đô chiếu)", 3],
  ["/dau-xua/hien-vat/dau-chim-phuong-thoi-ly", "Đầu chim phượng đất nung thời Lý", 3],
  ["/dau-xua/hien-vat/coc-go-bach-dang-1288", "Cọc gỗ trận Bạch Đằng (1288)", 3],
];

test("trang danh mục hiện vật hiển thị 6 hiện vật, bộ lọc nhóm/thời kỳ và không tràn ngang", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dau-xua/hien-vat");

  await expect(page.getByRole("heading", { level: 1, name: "Hiện vật lịch sử" })).toBeVisible();
  await expect(page.locator("#featured-artifact-title")).toHaveText("Gạch “Đại Việt quốc quân thành chuyên”");
  const cards = page.locator(".vk-artifact-card");
  await expect(cards).toHaveCount(6);

  for (let i = 0; i < 6; i++) {
    await expect.poll(() => cards.nth(i).locator("img").evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
  }

  await page.locator('[data-kind="architecture"]').click();
  await expect(cards).toHaveCount(2);
  await expect(page.locator("#artifacts-count")).toContainText("2 hiện vật");

  await page.locator('[data-period="per0001"]').click();
  await expect(cards).toHaveCount(1);

  await page.locator('[data-kind="all"]').click();
  await page.locator('[data-period="all"]').click();
  await expect(cards).toHaveCount(6);

  await page.locator("#artifacts-filter-input").fill("bach dang");
  await expect(cards).toHaveCount(1);
  await expect(page.locator("#featured-artifact-title")).toHaveText("Cọc gỗ trận Bạch Đằng (1288)");

  await page.locator("#artifacts-filter-input").fill("khong ton tai xyz");
  await expect(page.locator("#artifacts-empty")).toBeVisible();
  await page.locator("#artifacts-reset-btn").click();
  await expect(cards).toHaveCount(6);

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(cards).toHaveCount(6);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("tất cả 6 trang chi tiết hiện vật hiển thị ảnh, nội dung và không tràn ngang", async ({ page }) => {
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
