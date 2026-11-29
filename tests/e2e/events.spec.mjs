import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const catalog = JSON.parse(readFileSync(new URL("../../data/catalog.json", import.meta.url)));
const detailedEventCount = catalog.filter(item => item.type === "event" && item.articleId).length;

test("trang danh mục sự kiện hiển thị 5 tiêu điểm, 38 sự kiện theo niên đại và bộ lọc chuẩn", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/chuyen-su/su-kien");

  await expect(page.getByRole("heading", { level: 1, name: "Sự kiện lịch sử" })).toBeVisible();
  await expect(page.locator("#featured-event-title")).toHaveText("Thống nhất đất nước, lập Đại Cồ Việt (968)");
  await expect.poll(() => page.locator("#featured-event-img").evaluate(el => el.naturalWidth)).toBeGreaterThan(0);

  const switcherBtns = page.locator(".vk-event-switch-btn");
  await expect(switcherBtns).toHaveCount(5);
  await switcherBtns.nth(4).click();
  await expect(page.locator("#featured-event-title")).toHaveText("Trận Bạch Đằng (1288)");
  await expect.poll(() => page.locator("#featured-event-img").evaluate(el => el.naturalWidth)).toBeGreaterThan(0);

  const cards = page.locator(".vk-event-card");
  await expect(cards).toHaveCount(38);
  await expect(page.locator("#events-count")).toHaveText("Hiển thị 38 sự kiện lịch sử");

  await page.locator('[data-topic="military"]').click();
  await expect(cards).toHaveCount(15);

  await page.locator('[data-period="per0004"]').click();
  await expect(cards).toHaveCount(10);

  await page.locator('[data-topic="all"]').click();
  await page.locator('[data-period="all"]').click();
  await expect(cards).toHaveCount(38);

  await page.locator("#events-feature-only").click();
  await expect(cards).toHaveCount(detailedEventCount);
  await page.locator("#events-feature-only").click();
  await expect(cards).toHaveCount(38);

  await page.locator("#events-filter-input").fill("hinh thu");
  await expect(cards).toHaveCount(1);
  await expect(cards.first().locator(".vk-event-card-title")).toHaveText("Ban hành Hình thư (1042)");

  await page.locator("#events-filter-input").fill("khong ton tai xyz");
  await expect(page.locator("#events-empty")).toBeVisible();
  await page.locator("#events-reset-btn").click();
  await expect(cards).toHaveCount(38);

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(cards).toHaveCount(38);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.locator("#featured-event-cta").click();
  await expect(page).toHaveURL("/chuyen-su/su-kien/tran-bach-dang-1288");
  await expect(page.locator("#detail-title")).toHaveText("Trận Bạch Đằng (1288)");
  expect(errors).toEqual([]);
});
