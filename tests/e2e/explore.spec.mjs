import { expect, test } from "@playwright/test";

test("trang Khám phá hiển thị đủ 3 chuyên mục, lăng kính 4 triều đại và tuyển tập chọn lọc", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/kham-pha");

  await expect(page.getByRole("heading", { level: 1, name: "Khám phá kho sử & văn hóa Việt Ký" })).toBeVisible();
  await expect(page.locator("#dau-xua")).toBeVisible();
  await expect(page.locator("#van-hoa")).toBeVisible();
  await expect(page.locator("#chuyen-su")).toBeVisible();
  await expect(page.locator(".vk-exp-channel")).toHaveCount(12);
  await expect(page.locator(".vk-exp-portal-card")).toHaveCount(2);

  // Chuyển lăng kính triều đại tự động sau 3.5 giây và thủ công sang Thời Trần
  await expect(page.locator("#exp-lens-seal")).toHaveText("968 – 980");
  await expect.poll(() => page.locator("#exp-lens-img").evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator("#exp-lens-seal")).toHaveText("980 – 1009", { timeout: 6000 });
  await expect(page.locator("#exp-lens-image-caption")).toBeVisible();
  await expect(page.locator('[data-channel="su-kien"] figcaption')).toHaveText("Tranh minh họa");

  await page.locator('.vk-exp-lens-tab[data-dynasty="per0004"]').click();
  await expect(page.locator("#exp-lens-seal")).toHaveText("1225 – 1400");
  await expect(page.locator("#exp-lens-title")).toHaveText("Thời Trần (1225–1400)");
  await expect(page.locator("#exp-lens-timeline-link")).toHaveAttribute("href", "/chuyen-su/dong-thoi-gian?period=per0004");
  await expect.poll(() => page.locator("#exp-lens-img").evaluate(el => el.naturalWidth)).toBeGreaterThan(0);

  // Lọc Tuyển tập nổi bật sang Danh nhân và kiểm tra giữ khung ảnh chân dung
  const showcaseCards = page.locator(".vk-exp-showcase-card");
  await expect(showcaseCards).toHaveCount(6);

  await page.locator('.vk-exp-filter-btn[data-collection="person"]').click();
  await expect(showcaseCards).toHaveCount(6);
  await expect(page.locator(".vk-exp-showcase-media--portrait")).toHaveCount(6);
  await expect(showcaseCards.first()).toContainText("Đinh Bộ Lĩnh");
  await expect.poll(() => showcaseCards.first().locator("img").evaluate(el => el.naturalWidth)).toBeGreaterThan(0);

  const overflowDesktop = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflowDesktop).toBe(false);
  await page.locator('.vk-exp-lens-tab[data-dynasty="per0002"]').click();
  await page.locator("#exp-lens-timeline-link").click();
  await expect(page).toHaveURL("/chuyen-su/dong-thoi-gian?period=per0002");
  await expect(page.getByRole("button", { name: /Thời Tiền Lê/ })).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});

test("trang Khám phá đáp ứng mượt trên mobile và không tràn ngang", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await page.goto("/kham-pha");

  await expect(page.getByRole("heading", { level: 1, name: "Khám phá kho sử & văn hóa Việt Ký" })).toBeVisible();
  await expect(page.locator(".vk-exp-channel")).toHaveCount(12);
  await expect(page.locator(".vk-exp-showcase-card")).toHaveCount(6);

  const overflowMobile = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflowMobile).toBe(false);
});

test("Khám phá công khai hiển thị các mục tuyển tập đã chọn khi catalog còn là bản thảo", async ({ page }) => {
  await page.route("**/data/catalog.json", async (route) => {
    const response = await route.fetch();
    const records = await response.json();
    await route.fulfill({ response, json: records.map(record => ({ ...record, status: "draft" })) });
  });
  await page.goto("/kham-pha?preview=0");
  const cards = page.locator(".vk-exp-showcase-card");
  await expect(cards).toHaveCount(6);
  await expect(cards.first()).toContainText("Thống nhất đất nước");
  await expect(page.locator("#exp-lens-highlights li")).toHaveCount(0);
  await page.getByRole("button", { name: "Danh nhân" }).click();
  await expect(cards).toHaveCount(6);
  await expect(cards.first()).toContainText("Đinh Bộ Lĩnh");
});

test("Khám phá vẫn chuyển được thời kỳ khi lỗi tải danh mục", async ({ page }) => {
  await page.route("**/data/catalog.json", route => route.abort());
  await page.goto("/kham-pha?preview=0");
  await expect(page.locator("#exp-showcase-grid")).toContainText("Chưa tải được tuyển tập");
  await page.locator('.vk-exp-lens-tab[data-dynasty="per0004"]').click();
  await expect(page.locator("#exp-lens-title")).toHaveText("Thời Trần (1225–1400)");
});
