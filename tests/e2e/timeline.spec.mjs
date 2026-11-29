import { expect, test } from "@playwright/test";

const timelinePath = "/chuyen-su/dong-thoi-gian";

test("preview hiển thị sự kiện có năm và giữ sự kiện chưa rõ năm ngoài trục", async ({ page }) => {
  await page.goto(`${timelinePath}?preview=1`);
  await expect(page.getByText("Bản xem trước", { exact: false })).toHaveCount(0);
  await expect(page.locator(".period-scroll")).toBeVisible();
  await expect(page.locator("#period-name")).toHaveText("Thời Trần");
  await expect(page.locator('[data-event-id="evt0009"]')).toBeVisible();
  await expect(page.locator('[data-event-id="evt0021"]')).toHaveCount(0);
  const undated = await page.request.get("/data/evt/evt0021.json");
  expect((await undated.json()).time).toBeUndefined();
  const count = await page.locator("[data-timeline-item]").count();
  await expect(page.locator("#event-count")).toHaveText(`${count} sự kiện`);
  await expect(page.locator('[data-event-id="evt0009"] img')).toHaveAttribute("src", "/assets/img/img0057.webp");
  await page.locator('[data-event-id="evt0009"] a').click();
  await expect(page).toHaveURL("/chuyen-su/su-kien/tran-bach-dang-1288");
  await expect(page.locator("#detail-title")).toHaveText("Trận Bạch Đằng (1288)");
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
  const media = page.locator('[data-event-id="evt0009"] .tl-card-media');
  await expect(media).toHaveCSS("aspect-ratio", "16 / 9");
  await page.getByRole("button", { name: "Chọn thời kỳ sau" }).click();
  await expect(page.locator("#period-name")).toHaveText("Thời Đinh");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("trang thường hiển thị timeline mặc định trên localhost và tôn trọng chế độ public ?preview=0", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(timelinePath);
  await expect(page.locator(".period-scroll")).toBeVisible();
  const firstCard = page.locator(".tl-card").first();
  await expect(firstCard).toBeVisible();
  const firstImg = page.locator(".tl-card-media img").first();
  await expect(firstImg).toBeVisible();
  await expect.poll(() => firstImg.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator(".tl-card", { hasText: "Xem chi tiết" })).toHaveCount(0);

  await page.goto(`${timelinePath}?preview=0`);
  await expect(page.locator(".period-scroll")).toBeVisible();
  await expect(page.locator('[data-event-id="evt0009"]')).toBeVisible();
  await expect(page.locator('[data-event-id="evt0025"]')).toBeVisible();
  await expect(page.locator('[data-event-id="evt0035"]')).toHaveCount(0);
  await expect(page.locator('[data-event-id="evt0009"] img')).toHaveCount(0);
  const citadel = page.locator('[data-event-id="evt0026"]');
  await expect(citadel.locator("img")).toHaveAttribute("src", "/assets/img/img0038.webp");
  await expect(citadel.getByText("Ảnh: Loi Nguyen Duc · CC BY 2.0")).toBeVisible();
  await citadel.locator("a").click();
  await expect(page.locator("#detail-cover figcaption a", { hasText: "CC BY 2.0" }))
    .toHaveAttribute("href", "https://creativecommons.org/licenses/by/2.0/");
  await expect(page.locator(".vk-detail-draft-notice")).toHaveCount(0);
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
