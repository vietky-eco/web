import { expect, test } from "@playwright/test";

const timelinePath = "/chuyen-su/dong-thoi-gian";

test("preview hiển thị sự kiện có năm và giữ sự kiện chưa rõ năm ngoài trục", async ({ page }) => {
  await page.goto(`${timelinePath}?preview=1`);
  await expect(page.locator("#timeline-preview-note")).toBeVisible();
  await expect(page.locator(".period-scroll")).toBeVisible();
  await expect(page.locator("#period-name")).toHaveText("Thời Trần");
  await expect(page.locator('[data-event-id="evt0009"]')).toBeVisible();
  await expect(page.locator('[data-event-id="evt0021"]')).toHaveCount(0);
  const undated = await page.request.get("/data/evt/evt0021.json");
  expect((await undated.json()).time).toBeUndefined();
  const count = await page.locator("[data-timeline-item]").count();
  await expect(page.locator("#event-count")).toHaveText(`${count} sự kiện`);
});

test("active dùng đỏ son, đi theo thời kỳ được chọn và hỗ trợ bàn phím", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${timelinePath}?preview=1`);
  const first = page.getByRole("button", { name: /Thời Đinh/ });
  await first.click();
  await expect(first).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#period-name")).toHaveText("Thời Đinh");
  await expect(page.locator(".pigment")).toHaveCSS("background-color", "rgb(139, 30, 30)");
  await expect(page.locator(".pigment")).toHaveCSS("mask-image", /ink-bleed\.png/);
  await expect.poll(() => page.evaluate(() => {
    const pigment = document.querySelector(".pigment").getBoundingClientRect();
    const selected = document.querySelector('.period[aria-pressed="true"]').getBoundingClientRect();
    return Math.abs(pigment.x + pigment.width / 2 - selected.x - selected.width / 2);
  })).toBeLessThan(3);
  await page.locator('.period[aria-pressed="true"]').focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#period-name")).toHaveText("Thời Tiền Lê");
  await expect(page.locator('.period[aria-pressed="true"]')).toBeFocused();
});

test("mobile đổi thời kỳ được và không tràn ngang", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${timelinePath}?preview=1`);
  await expect(page.locator(".period-scroll")).toBeVisible();
  await page.getByRole("button", { name: "Chọn thời kỳ sau" }).click();
  await expect(page.locator("#period-name")).toHaveText("Thời Đinh");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("trang thường giữ dữ liệu draft ngoài danh sách công bố", async ({ page }) => {
  await page.goto(timelinePath);
  await expect(page.locator("#event-count")).toHaveText("Chưa có thời kỳ được công bố.");
  await expect(page.locator(".period-scroll")).toBeHidden();
  await expect(page.locator("#timeline-preview-note")).toBeHidden();
  await expect(page.locator("[data-timeline-item]")).toHaveCount(0);
});

test("đổi từ kỳ trống sang kỳ có sự kiện phục hồi danh sách", async ({ page }) => {
  await page.route("**/data/catalog.json", async route => {
    const response = await route.fetch();
    const rows = await response.json();
    await route.fulfill({ json: rows.filter(row =>
      row.type !== "event" || !row.periodIds.includes("per0001")
    ) });
  });
  await page.goto(`${timelinePath}?preview=1`);
  await page.getByRole("button", { name: /Thời Đinh/ }).click();
  await expect(page.locator(".timeline-page-events-empty")).toBeVisible();
  await expect(page.locator("#timeline")).toBeHidden();
  await page.getByRole("button", { name: /Thời Trần/ }).click();
  await expect(page.locator("#timeline")).toBeVisible();
  await expect(page.locator(".timeline-page-events-empty")).toBeHidden();
});
