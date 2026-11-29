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
