import { expect, test } from "@playwright/test";

const CHARACTER_ROUTES = [
  ["/chuyen-su/nhan-vat/dinh-bo-linh", "Đinh Bộ Lĩnh (Đinh Tiên Hoàng)", "Thời Đinh"],
  ["/chuyen-su/nhan-vat/le-hoan-le-dai-hanh", "Lê Hoàn (Lê Đại Hành)", "Thời Tiền Lê"],
  ["/chuyen-su/nhan-vat/ly-cong-uan-ly-thai-to", "Lý Công Uẩn (Lý Thái Tổ)", "Thời Lý"],
  ["/chuyen-su/nhan-vat/ly-thai-tong", "Lý Thái Tông", "Thời Lý"],
  ["/chuyen-su/nhan-vat/ly-thanh-tong", "Lý Thánh Tông", "Thời Lý"],
  ["/chuyen-su/nhan-vat/ly-thuong-kiet", "Lý Thường Kiệt", "Thời Lý"],
  ["/chuyen-su/nhan-vat/tran-canh-tran-thai-tong", "Trần Cảnh (Trần Thái Tông)", "Thời Trần"],
  ["/chuyen-su/nhan-vat/tran-quoc-tuan-tran-hung-dao", "Trần Quốc Tuấn (Trần Hưng Đạo)", "Thời Trần"],
  ["/chuyen-su/nhan-vat/ho-quy-ly", "Hồ Quý Ly", "Thời Trần"],
];

test("trang danh mục nhân vật hiển thị spotlight, thẻ bài minh họa và bộ lọc thời kỳ/vai trò", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/chuyen-su/nhan-vat");

  await expect(page.getByRole("heading", { level: 1, name: "Nhân vật lịch sử" })).toBeVisible();
  await expect(page.locator("#people-count")).toHaveText("1 / 9");
  await expect(page.locator("#spotlight-name")).toHaveText("Đinh Bộ Lĩnh (Đinh Tiên Hoàng)");
  await expect(page.locator(".vk-era-dir-card")).toHaveCount(4);
  await expect(page.locator(".vk-era-dir-link")).toHaveCount(9);

  const plaques = page.locator(".vk-plaque-card");
  await expect(plaques).toHaveCount(5);

  await expect.poll(() => page.locator("#spotlight-image").evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
  for (let i = 0; i < 5; i++) {
    await expect.poll(() => plaques.nth(i).locator("img").evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
  }

  await plaques.nth(1).click();
  await expect(page.locator("#spotlight-name")).toHaveText("Lê Hoàn (Lê Đại Hành)");
  await expect(page.locator("#people-count")).toHaveText("2 / 9");

  await page.locator("#plaque-next").click();
  await expect(page.locator("#spotlight-name")).toHaveText("Lý Công Uẩn (Lý Thái Tổ)");
  await expect(page.locator("#people-count")).toHaveText("3 / 9");

  await page.locator('[data-period="per0003"]').click();
  await expect(plaques).toHaveCount(4);
  await expect(page.locator("#people-count")).toHaveText("1 / 4");

  await page.locator('[data-period="per0002"]').click();
  await expect(plaques).toHaveCount(1);
  await expect(page.locator("#spotlight-name")).toHaveText("Lê Hoàn (Lê Đại Hành)");

  await page.locator('[data-period="per0003"]').click();
  await page.locator('[data-role="general"]').click();
  await expect(plaques).toHaveCount(1);
  await expect(page.locator("#spotlight-name")).toHaveText("Lý Thường Kiệt");

  await page.locator('[data-period="all"]').click();
  await expect(plaques).toHaveCount(3);
  await page.locator('[data-role="all"]').click();
  await expect(page.locator("#people-count")).toContainText("/ 9");

  await page.locator("#people-filter-input").fill("hung dao");
  await expect(plaques).toHaveCount(1);
  await expect(page.locator("#spotlight-name")).toHaveText("Trần Quốc Tuấn (Trần Hưng Đạo)");

  await page.locator("#people-filter-input").fill("khong ton tai xyz");
  await expect(page.locator("#people-empty")).toBeVisible();
  await page.locator("#people-reset-btn").click();
  await expect(page.locator("#people-count")).toHaveText("1 / 9");

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".vk-plaque-card")).toHaveCount(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("tất cả 9 trang chi tiết nhân vật hiển thị tranh minh họa, bố cục immersive và không tràn ngang", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  for (const [path, title, eraLabel] of CHARACTER_ROUTES) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(path);
    await expect(page.locator("#detail-article")).toBeVisible();
    await expect(page.locator("body")).toHaveClass(/vk-detail-page--person/);
    await expect(page.locator("body")).toHaveClass(/vk-detail-page--immersive/);
    await expect(page.locator("#detail-title")).toHaveText(title);
    await expect(page.locator("#detail-meta")).toContainText(eraLabel);
    await expect(page.locator("#detail-content > section")).toHaveCount(3);
    await expect(page.locator("#detail-sources")).toBeVisible();

    const coverImg = page.locator("#detail-cover img");
    await expect(coverImg).toBeVisible();
    await expect.poll(() => coverImg.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(CHARACTER_ROUTES[7][0]);
  await expect(page.locator("#detail-cover img")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
