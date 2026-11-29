import { expect, test } from "@playwright/test";

const CULTURE_PAGES = [
  { url: "/van-hoa/phong-tuc", heading: "Phong tục & Tập quán", minImgs: 6 },
  { url: "/van-hoa/tin-nguong", heading: "Tín ngưỡng & Tôn giáo", minImgs: 7 },
  { url: "/van-hoa/nghe-thuat", heading: "Nghệ thuật truyền thống", minImgs: 10 },
  { url: "/van-hoa/le-hoi", heading: "Lễ hội & Đời sống", minImgs: 6 },
];

test("4 trang Văn hóa hiển thị ảnh thật WebP sắc nét, #bai-viet liên kết thật và không tràn ngang trên desktop/mobile", async ({ page }) => {
  test.setTimeout(60_000);
  const errors = [];
  const brokenAssets = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400 && /\.(css|js|webp|json|svg|png)$/.test(response.url())) {
      brokenAssets.push(`${response.status()} ${response.url()}`);
    }
  });

  for (const item of CULTURE_PAGES) {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(item.url);

    await expect(page.getByRole("heading", { level: 1, name: item.heading })).toBeVisible();
    await expect(page.locator("#bai-viet")).toBeVisible();
    await expect(page.locator("#bai-viet .vk-topic-link")).toHaveCount(4);
    await expect(page.locator(".vk-culture-switcher")).toHaveCount(0);
    await expect(page.locator(".vk-culture-meta-strip")).toHaveCount(0);

    const arrowBtns = await page.locator(".vk-culture-jump-link, .vk-inline-cta").evaluateAll((els) =>
      els.filter((el) => el.textContent.includes("→")).length,
    );
    expect(arrowBtns).toBe(0);

    const imgs = page.locator("main img");
    const imgCount = await imgs.count();
    expect(imgCount).toBeGreaterThanOrEqual(item.minImgs);

    for (let i = 0; i < imgCount; i++) {
      await imgs.nth(i).scrollIntoViewIfNeeded();
      await expect.poll(() => imgs.nth(i).evaluate((el) => el.naturalWidth)).toBeGreaterThan(0);
    }

    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    await page.setViewportSize({ width: 360, height: 780 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }

  // 1. Phong tục & Tập quán — Vòng một năm nếp Việt + 3 hiện vật đều khung
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/van-hoa/phong-tuc");
  const trioHeights = await page.locator(".vk-customs-trio .vk-plate-frame").evaluateAll((els) =>
    els.map((el) => Math.round(el.getBoundingClientRect().height)),
  );
  expect(trioHeights).toHaveLength(3);
  expect(Math.max(...trioHeights) - Math.min(...trioHeights)).toBeLessThanOrEqual(1);

  await page.locator('[data-season-key="muagat"]').click();
  await expect(page.locator('[data-panel-season-key="muagat"]')).toBeVisible();
  await expect(page.locator("#season-ledger-title")).toContainText("Cơm mới rằm tháng Tám");
  await expect(page.locator("#season-ledger-link")).toHaveAttribute("href", "/dau-xua/hien-vat/gom-men-ngoc-ly-tran");

  // 2. Tín ngưỡng & Tôn giáo — Ba mạch tâm linh
  await page.goto("/van-hoa/tin-nguong");
  await page.locator('[data-belief-key="tamgiao"]').click();
  await expect(page.locator("#belief-stage-title")).toContainText("Văn Miếu");
  await expect(page.locator("#belief-stage-img")).toHaveAttribute("src", "/assets/img/img0039.webp");
  await expect.poll(() => page.locator("#belief-stage-img").evaluate((el) => el.naturalWidth)).toBeGreaterThan(0);

  // 3. Nghệ thuật truyền thống — Bàn giám định chất liệu
  await page.goto("/van-hoa/nghe-thuat");
  await page.locator('[data-art-lens="gom"]').click();
  await expect(page.locator("#arts-showcase-title")).toContainText("gốm men ngọc");
  await expect(page.locator("#arts-showcase-img")).toHaveAttribute(
    "src",
    "/assets/images/culture/arts-ly-celadon-vase.webp",
  );
  await expect.poll(() => page.locator("#arts-showcase-img").evaluate((el) => el.naturalWidth)).toBeGreaterThan(0);

  // 4. Lễ hội & Đời sống — Bốn mùa hội
  await page.goto("/van-hoa/le-hoi");
  await page.locator('[data-fest-key="hoalu"]').click();
  await expect(page.locator("#fest-stage-title")).toContainText("Lễ hội Hoa Lư");
  await expect(page.locator("#fest-stage-img")).toHaveAttribute(
    "src",
    "/assets/images/culture/festivals-hoa-lu.webp",
  );
  await expect.poll(() => page.locator("#fest-stage-img").evaluate((el) => el.naturalWidth)).toBeGreaterThan(0);

  expect(brokenAssets).toEqual([]);
  expect(errors).toEqual([]);
});
