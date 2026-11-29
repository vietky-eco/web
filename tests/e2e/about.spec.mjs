import { expect, test } from "@playwright/test";

test("trang Giới thiệu (/gioi-thieu) hiển thị đầy đủ ấn ký, tư liệu, đội ngũ và không tràn ngang", async ({ page }) => {
  const errors = [];
  const brokenAssets = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400 && /\.(css|js|webp|json|svg|png)$/.test(response.url())) {
      brokenAssets.push(`${response.status()} ${response.url()}`);
    }
  });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/gioi-thieu");

  await expect(page.getByRole("heading", { level: 1, name: "Lịch sử qua những câu chuyện." })).toBeVisible();
  await expect(page.locator(".vk-about-tagline")).toHaveText("Dấu Việt · Hồn Việt · Chuyện Việt");
  await expect(page.locator(".vk-about-stamp")).toBeVisible();
  await expect(page.locator(".vk-about-hero a")).toHaveCount(0);
  await expect(page.locator("#cau-chuyen")).toBeVisible();
  await expect(page.locator("#pham-vi")).toBeVisible();
  await expect(page.locator("#kham-pha")).toBeVisible();
  await expect(page.locator("#tu-lieu")).toBeVisible();
  await expect(page.locator("#doi-ngu")).toBeVisible();

  await expect(page.locator('#tu-lieu a[href="/nguon-tu-lieu"]')).toBeVisible();

  // Kiểm tra ảnh và biểu tượng Việt Ký tải đầy đủ
  const imgs = page.locator("main img");
  const imgCount = await imgs.count();
  expect(imgCount).toBe(4);
  for (let i = 0; i < imgCount; i++) {
    await imgs.nth(i).scrollIntoViewIfNeeded();
    await expect.poll(() => imgs.nth(i).evaluate((el) => el.naturalWidth)).toBeGreaterThan(0);
  }

  // Đội ngũ trình bày thuần chữ theo thứ tự chữ cái tên gọi: Long - Mạnh - Nguyên
  await expect(page.locator("#doi-ngu img")).toHaveCount(0);
  const memberNames = await page.locator(".vk-about-member h3").allTextContents();
  expect(memberNames).toEqual([
    "Võ Hữu Bảo Long",
    "Trần Đức Mạnh",
    "Phạm Đại Quốc Nguyên",
  ]);
  await expect(page.locator(".vk-about-member-role--lead")).toHaveText("Nhóm trưởng");
  await expect(page.locator("#doi-ngu")).toContainText("ThS. Võ Tấn Khoa");
  await expect(page.locator("#doi-ngu")).toContainText("Khoa Khoa học và Kỹ thuật Thông tin");
  await expect(page.locator("#doi-ngu")).toContainText("Nhóm 9 — IE104, Internet và Công nghệ Web.");
  await expect(page.locator("#doi-ngu")).toContainText("Trường Đại học Công nghệ Thông tin – ĐHQG-HCM.");

  const memberRects = await page.locator(".vk-about-member").evaluateAll((els) =>
    els.map((el) => Math.round(el.getBoundingClientRect().top)),
  );
  expect(Math.max(...memberRects) - Math.min(...memberRects)).toBeLessThanOrEqual(2);

  // Kiểm tra tràn ngang trên desktop, tablet, mobile
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.setViewportSize({ width: 768, height: 1024 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.setViewportSize({ width: 360, height: 780 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  expect(brokenAssets).toEqual([]);
  expect(errors).toEqual([]);
});
