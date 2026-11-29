import { expect, test } from "@playwright/test";

for (const width of [390, 1280]) {
  test(`Tìm Đinh và xem dòng thời gian công khai ở ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto("/?preview=0");
    const search = page.locator("#vk-search-input");
    await search.fill("Đinh");
    await search.press("Enter");
    const dialog = page.locator(".sr-dialog[open]");
    await expect(dialog.locator(".sr-result").filter({ hasText: "Thống nhất đất nước, lập Đại Cồ Việt" })).toBeVisible();
    await expect(dialog.locator(".sr-result").filter({ hasText: "Biến cố cung đình nhà Đinh" })).toBeVisible();

    await page.goto("/?preview=0");
    await search.fill("Hình thư");
    await search.press("Enter");
    await expect(dialog.locator('a[href*="/ban-hanh-hinh-thu-1042"]')).toBeVisible();

    await page.goto("/chuyen-su/dong-thoi-gian?preview=0");
    await expect(page.locator('[data-event-id="evt0009"]')).toBeVisible();
    await page.getByRole("button", { name: /Thời Đinh/ }).click();
    await expect(page.locator('[data-event-id="evt0001"]')).toBeVisible();
    await expect(page.locator('[data-event-id="evt0002"]')).toBeVisible();
    await expect(page.locator('[data-event-id="evt0003"]')).toHaveCount(0);
    await expect(page.locator(".tl-card-media img")).toHaveCount(0);
    await page.locator('[data-event-id="evt0001"] a').click();
    await expect(page.locator("#detail-title")).toHaveText("Thống nhất đất nước, lập Đại Cồ Việt (968)");
    await expect(page.locator(".vk-detail-draft-notice")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
