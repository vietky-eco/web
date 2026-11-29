import { expect, test } from "@playwright/test";

const PLACE_ROUTES = [
  ["/dau-xua/dia-danh/hoa-lu", "Hoa Lư", 4],
  ["/dau-xua/dia-danh/thang-long", "Thăng Long", 3],
  ["/dau-xua/dia-danh/song-bach-dang", "Sông Bạch Đằng", 3],
  ["/dau-xua/dia-danh/thanh-tay-do", "Thành Tây Đô", 3],
  ["/dau-xua/dia-danh/van-mieu", "Văn Miếu", 3],
  ["/dau-xua/dia-danh/song-nhu-nguyet", "Sông Như Nguyệt", 3],
  ["/dau-xua/dia-danh/dong-bo-dau", "Đông Bộ Đầu", 3],
];

test("trang danh mục địa danh hiển thị 7 địa danh, bộ lọc loại hình/thời kỳ và không tràn ngang", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/dau-xua/dia-danh");

  await expect(page.getByRole("heading", { level: 1, name: "Địa danh lịch sử" })).toBeVisible();
  await expect(page.locator("#featured-place-title")).toHaveText("Hoa Lư");
  const cards = page.locator(".vk-place-card");
  await expect(cards).toHaveCount(7);
  await expect(cards.first().locator(".vk-place-card-summary")).toHaveText(
    await page.locator("#featured-place-summary").innerText(),
  );
  await expect(cards.first().locator(".vk-place-card-meta")).toHaveText(/sự kiện liên quan$/);
  await expect(cards.first().locator(".vk-place-card-cta")).toHaveText("Khám phá →");
  await expect(page.locator("#featured-place-cta")).toHaveText("Khám phá →");
  await expect(page.locator('[data-kind="river"]')).toContainText("Địa danh quân sự");
  await expect(page.locator('[data-kind="heritage"]')).toContainText("Di sản văn hóa");
  const tayDo = cards.filter({ has: page.getByRole("heading", { name: "Thành Tây Đô", exact: true }) });
  await expect(tayDo.locator(".vk-place-kind-badge")).toHaveText("Kinh đô");
  await expect(tayDo.locator(".vk-place-card-periods")).toHaveText("Khởi dựng năm 1397");

  for (let i = 0; i < 7; i++) {
    await expect.poll(() => cards.nth(i).locator("img").evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
  }

  await page.locator('[data-kind="capital"]').click();
  await expect(cards).toHaveCount(3);
  await expect(page.locator("#places-count")).toContainText("3 địa danh");

  await page.locator('[data-period="per0004"]').click();
  await expect(cards).toHaveCount(2);

  await page.locator('[data-kind="all"]').click();
  await page.locator('[data-period="all"]').click();
  await expect(cards).toHaveCount(7);

  await page.locator("#places-filter-input").fill("nhu nguyet");
  await expect(cards).toHaveCount(1);
  await expect(page.locator("#featured-place-title")).toHaveText("Sông Như Nguyệt");

  await page.locator("#places-filter-input").fill("khong ton tai xyz");
  await expect(page.locator("#places-empty")).toBeVisible();
  await page.locator("#places-reset-btn").click();
  await expect(cards).toHaveCount(7);

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(cards).toHaveCount(7);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("tất cả 7 trang chi tiết địa danh hiển thị ảnh, nội dung và không tràn ngang", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  for (const [path, title, sectionCount] of PLACE_ROUTES) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(path);
    await expect(page.locator("#detail-article")).toBeVisible();
    await expect(page.locator("#detail-title")).toHaveText(title);
    await expect(page.locator("#detail-content > section")).toHaveCount(sectionCount);
    await expect(page.locator("#detail-sources")).toBeVisible();

    const coverImg = page.locator("#detail-cover img");
    await expect(coverImg).toBeVisible();
    await expect.poll(() => coverImg.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(PLACE_ROUTES[1][0]);
  await expect(page.locator("#detail-cover img")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
