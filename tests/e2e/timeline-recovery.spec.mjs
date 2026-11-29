import { expect, test } from "@playwright/test";

const path = "/chuyen-su/dong-thoi-gian?preview=1";

test("một sự kiện lỗi không làm mất dòng thời gian và có thể thử lại", async ({ page }) => {
  await page.route("**/data/evt/evt0009.json", route => route.fulfill({ status: 503 }));
  await page.goto(path);
  await expect(page.locator(".period-scroll")).toBeVisible();
  await expect(page.locator("#timeline-warning")).toContainText("dòng thời gian có thể chưa đầy đủ");
  await expect(page.locator('[data-event-id="evt0009"]')).toHaveCount(0);
  await expect(page.locator("[data-timeline-item]").first()).toBeVisible();
  await page.unroute("**/data/evt/evt0009.json");
  await page.getByRole("button", { name: "Tải lại dòng thời gian" }).click();
  await expect(page.locator("#timeline-warning")).toBeHidden();
  await expect(page.locator('[data-event-id="evt0009"]')).toBeVisible();
});

test("dữ liệu sự kiện sai được bỏ qua và thông báo thay vì làm hỏng toàn trang", async ({ page }) => {
  await page.route("**/data/evt/evt0009.json", async route => {
    const response = await route.fetch();
    const event = await response.json();
    event.time.order = -1;
    await route.fulfill({ json: event });
  });
  await page.goto(path);
  await expect(page.locator("#timeline-warning")).toBeVisible();
  await expect(page.locator('[data-event-id="evt0009"]')).toHaveCount(0);
  await expect(page.locator("[data-timeline-item]").first()).toBeVisible();
});

test("lỗi toàn bộ thời kỳ báo rõ và cho thử lại trên mobile", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.route("**/data/per/*.json", route => route.fulfill({ status: 503 }));
  await page.goto(path);
  await expect(page.locator("#event-count")).toHaveText("Không tải được thông tin thời kỳ.");
  await expect(page.locator("#timeline-warning")).toBeVisible();
  await expect(page.locator(".period-scroll")).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
