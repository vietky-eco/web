import { expect, test } from "@playwright/test";

test("trang Khám phá nối nội dung theo thời kỳ và chủ đề", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/kham-pha?preview=1");
  await expect(page.getByRole("heading", { level: 1, name: /Mỗi câu chuyện\s+.*một lối bắt đầu/i })).toBeVisible();
  for (const section of ["dau-xua", "van-hoa", "chuyen-su"]) {
    await expect(page.locator(`#${section}`)).toBeVisible();
    await expect(page.locator(`#${section} a`)).toHaveCount(4);
  }
  await expect(page.locator("#explore-periods .explore-group").first()).toBeVisible();
  await expect(page.locator("#explore-topics .explore-group").first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Theo chủ đề/ })).toHaveAttribute("href", "#chu-de");
  await expect(page.locator("#explore-topics a").first()).toHaveAttribute("href", /\//);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("trang Khám phá có trạng thái trống công khai và không tràn trên mobile", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await page.route("**/data/catalog.json", route => route.fulfill({ json: [] }));
  await page.goto("/kham-pha");
  await expect(page.getByRole("heading", { level: 1, name: /Mỗi câu chuyện\s+.*một lối bắt đầu/i })).toBeVisible();
  await expect(page.locator("#explore-periods")).toContainText("Nội dung đang được biên tập");
  await expect(page.locator("#van-hoa a")).toHaveCount(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("nhóm nội dung thu gọn, mở rộng bằng bàn phím và không mất liên kết", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/kham-pha?preview=1");
  const group = page.locator("#explore-topics .explore-group").first();
  await expect(group).toBeVisible();
  await expect(group.locator("li:visible")).toHaveCount(3);
  const all = await group.locator("li").count();
  expect(all).toBeGreaterThan(3);
  const toggle = group.locator(".explore-show-more");
  await expect(toggle).toContainText("Xem thêm");
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(group.locator("li:visible")).toHaveCount(all);
  await expect(toggle).toHaveText("Thu gọn");
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(group.locator("li:visible")).toHaveCount(3);
  await expect(toggle).toBeFocused();
  await expect(page.locator(".explore-intro")).toHaveCSS("display", "grid");
  await expect(page.locator(".explore-intro-image img")).toBeVisible();
});
