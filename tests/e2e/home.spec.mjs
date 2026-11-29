import { expect, test } from "@playwright/test";

test("Homepage hiển thị la bàn, bốn thời kỳ, hiện vật và nhân vật tiêu biểu", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toContainText("Khám phá lịch sử");
  await expect(page.locator("#home-compass")).toBeVisible();
  const compassImage = page.locator("#home-compass-img");
  const compassImagePath = "/assets/images/home/compass-landscape.webp";
  await expect(compassImage).toHaveAttribute("src", compassImagePath);
  await expect(page.locator("#home-compass-caption")).toContainText("Chuyện sử");
  await expect.poll(() => page.locator("#home-compass-img").evaluate(el => el.naturalWidth)).toBeGreaterThan(0);

  // Kim quay và chú thích đổi theo hướng, ảnh giữ nguyên.
  const nhanVatNode = page.locator('.vk-compass-node[data-direction="nhan-vat"]');
  await nhanVatNode.hover();
  await expect(page.locator("#home-compass")).toHaveAttribute("data-active", "nhan-vat");
  await expect(compassImage).toHaveAttribute("src", compassImagePath);
  await expect(page.locator("#home-compass-caption")).toContainText("Nhân vật");
  await expect.poll(() => page.locator("#home-compass-img").evaluate(el => el.naturalWidth)).toBeGreaterThan(0);

  await page.locator('.vk-compass-node[data-direction="hien-vat"]').hover();
  await expect(page.locator("#home-compass")).toHaveAttribute("data-active", "hien-vat");
  await expect(compassImage).toHaveAttribute("src", compassImagePath);

  await page.locator('.vk-compass-node[data-direction="dia-danh"]').hover();
  await expect(page.locator("#home-compass")).toHaveAttribute("data-active", "dia-danh");
  await expect(compassImage).toHaveAttribute("src", compassImagePath);

  // Scrollytelling 4 triều đại
  await expect(page.locator(".vk-chapter-step")).toHaveCount(4);
  const per0003 = page.locator('.vk-chapter-step[data-period="per0003"]');
  await per0003.scrollIntoViewIfNeeded();
  await per0003.hover();
  await expect(page.locator("#home-chronicle-years")).toHaveText("1009–1225");
  const chronicleImage = page.locator("#home-chronicle-img");
  await expect(chronicleImage).toHaveAttribute("src", "/assets/img/img0016.webp");
  await expect.poll(() => chronicleImage.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  const tranChapter = page.locator('.vk-chapter-step[data-period="per0004"]');
  await tranChapter.scrollIntoViewIfNeeded();
  await tranChapter.hover();
  await expect(chronicleImage).toHaveAttribute("src", "/assets/img/img0057.webp");
  await expect(chronicleImage).toHaveCSS("object-fit", "contain");
  await expect.poll(() => chronicleImage.evaluate(img => img.naturalWidth)).toBe(968);
  await expect(page.locator("#home-chronicle-caption")).toContainText("Bạch Đằng năm 1288");

  const benchItems = page.getByRole("tablist", { name: "Chọn hiện vật" }).getByRole("tab");
  const artifactPanel = page.getByRole("tabpanel");
  await expect(benchItems).toHaveCount(5);
  await expect(benchItems.first()).toHaveAttribute("aria-selected", "true");
  await benchItems.nth(1).click();
  await expect(page.locator("#home-artifact-title")).toContainText("Thái Bình");
  await benchItems.nth(1).press("ArrowDown");
  const brickTab = benchItems.nth(2);
  await expect(brickTab).toBeFocused();
  await expect(brickTab).toHaveAttribute("aria-selected", "true");
  await expect(artifactPanel).toHaveAccessibleName(/Gạch/);
  await expect.poll(() => artifactPanel.locator("img").evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
  await expect.poll(() => brickTab.locator("img").evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByRole("link", { name: /Xem tất cả hiện vật/ })).toHaveAttribute("href", "/dau-xua/hien-vat");
  await expect(page.getByText("Ba mạch chính của Việt Ký", { exact: true })).toHaveCount(0);

  // Chân dung 5 tiền nhân
  const figures = page.locator(".vk-figure-card");
  await expect(figures).toHaveCount(5);
  await figures.first().scrollIntoViewIfNeeded();
  await expect.poll(() => figures.first().locator("img").evaluate(el => el.naturalWidth)).toBeGreaterThan(0);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);

  // Click hướng Nhân vật điều hướng đúng trang chuyên mục
  await page.evaluate(() => window.scrollTo(0, 0));
  await nhanVatNode.click();
  await expect(page).toHaveURL(/\/chuyen-su\/nhan-vat$/);
  expect(errors).toEqual([]);
});

test("Homepage hiển thị gọn, không tràn ngang trên mobile 360px", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("#home-compass")).toBeVisible();
  await expect.poll(() => page.locator("#home-compass-img").evaluate(el => el.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator(".vk-figure-card")).toHaveCount(5);

  const tranFigure = page.locator('.vk-chapter-step[data-period="per0004"] figure');
  await tranFigure.scrollIntoViewIfNeeded();
  await expect(tranFigure.locator("img")).toHaveAttribute("src", "/assets/img/img0057.webp");
  await expect.poll(() => tranFigure.locator("img").evaluate(img => img.naturalWidth)).toBe(968);
  await expect(tranFigure.locator("figcaption")).toContainText("Bạch Đằng năm 1288");

  const overflowMobile = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflowMobile).toBe(false);
  expect(errors).toEqual([]);
});
