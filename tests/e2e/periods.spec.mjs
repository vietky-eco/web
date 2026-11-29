import { expect, test } from "@playwright/test";

test("trang Các thời kỳ hiển thị 4 chương vương triều và bảng thành tựu đối chiếu", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/chuyen-su/cac-thoi-ky");

  await expect(page.getByRole("heading", { level: 1, name: "Các thời kỳ" })).toBeVisible();
  await expect(page.locator(".vk-per-seg")).toHaveCount(0);

  const chapters = page.locator(".vk-per-chapter");
  await expect(chapters).toHaveCount(4);

  for (let i = 0; i < 4; i++) {
    const img = chapters.nth(i).locator("img");
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
  }

  const tranImg = page.locator("#chapter-per0004 img");
  await expect(tranImg).toHaveAttribute("src", "/assets/img/img0057.webp");
  await expect(tranImg).toHaveAttribute("alt", "Tranh tái hiện chiến thắng Bạch Đằng năm 1288");
  await expect(tranImg).toHaveAttribute("title", /Tranh tái hiện chiến thắng Bạch Đằng năm 1288/);
  await expect.poll(() => tranImg.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator("#chapter-per0004 .vk-per-cta")).toHaveText("Khám phá triều đại →");
  await expect(page.locator("#periods-compare-body tr")).toHaveCount(4);
  await expect(page.locator(".vk-per-table-list")).toHaveCount(4);

  const overflowDesktop = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflowDesktop).toBe(false);
  expect(errors).toEqual([]);
});

test("hồ sơ chi tiết từng triều đại tải đủ bài viết chuyên sâu, ảnh bìa và không tràn ngang", async ({ page }) => {
  const routes = [
    ["/chuyen-su/cac-thoi-ky/thoi-dinh", "Thời Đinh (968–980)"],
    ["/chuyen-su/cac-thoi-ky/thoi-tien-le-980-1009", "Thời Tiền Lê (980–1009)"],
    ["/chuyen-su/cac-thoi-ky/thoi-ly-1009-1225", "Thời Lý (1009–1225)"],
    ["/chuyen-su/cac-thoi-ky/thoi-tran-1225-1400", "Thời Trần (1225–1400)"],
  ];

  await page.setViewportSize({ width: 1280, height: 900 });

  for (const [url, expectedHeading] of routes) {
    await page.goto(url);
    await expect(page.getByRole("heading", { level: 1, name: expectedHeading })).toBeVisible();
    await expect.poll(() => page.locator("#detail-cover-image").evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
    await expect(page.locator("#detail-content > section")).toHaveCount(4);
    await expect(page.locator("#detail-content > section").first()).toHaveAttribute("id", "sec001");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  }
});

test("trang Các thời kỳ hiển thị gọn trên mobile và không tràn ngang", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await page.goto("/chuyen-su/cac-thoi-ky");

  await expect(page.getByRole("heading", { level: 1, name: "Các thời kỳ" })).toBeVisible();
  await expect(page.locator(".vk-per-chapter")).toHaveCount(4);

  const overflowMobile = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflowMobile).toBe(false);
});

test("nhấn Xem sự kiện thời kỳ ở Thời Đinh mở đúng Thời Đinh trên Dòng thời gian", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/chuyen-su/cac-thoi-ky");

  await page.locator("#chapter-per0001 .vk-per-secondary").click();
  await expect(page).toHaveURL(/\/chuyen-su\/dong-thoi-gian\?period=per0001$/);
  await expect(page.locator("#period-name")).toHaveText("Thời Đinh");
});
