import { expect, test } from "@playwright/test";

test("từ bài sự kiện mở câu chuyện bản thảo trong chế độ xem thử", async ({ page }) => {
  await page.goto("/chi-tiet?id=evt0001&preview=1");
  const stories = page.getByRole("navigation", { name: "Câu chuyện liên quan" });
  const link = stories.getByRole("link", { name: "Từ Hoa Lư đến Đại Cồ Việt" });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute("href", /\/cau-chuyen\?id=sty0001&preview=1$/);
  await link.click();
  await expect(page.getByRole("heading", { level: 1, name: "Từ Hoa Lư đến Đại Cồ Việt" })).toBeVisible();
});

test("không gợi ý câu chuyện nháp trên trang thường", async ({ page }) => {
  await page.goto("/chi-tiet?id=evt0001");
  await expect(page.locator("#detail-title")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Câu chuyện liên quan" })).toHaveCount(0);
});

test("bỏ qua câu chuyện không khớp thực thể", async ({ page }) => {
  await page.route("**/data/sty/sty0001.json", async route => {
    const response = await route.fetch();
    await route.fulfill({ json: { ...await response.json(), entityId: "evt9999" } });
  });
  await page.goto("/chi-tiet?id=evt0001&preview=1");
  await expect(page.locator("#detail-title")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Câu chuyện liên quan" })).toHaveCount(0);
});

test("câu chuyện và bài đã duyệt được gợi ý trên trang công khai", async ({ page }) => {
  for (const pattern of ["**/data/evt/evt0001.json", "**/data/art/art0001.json", "**/data/sty/sty0001.json"]) {
    await page.route(pattern, async route => {
      const response = await route.fetch();
      await route.fulfill({ json: { ...await response.json(), status: "published" } });
    });
  }
  await page.goto("/chi-tiet?id=evt0001");
  await expect(page.getByRole("navigation", { name: "Câu chuyện liên quan" })
    .getByRole("link", { name: "Từ Hoa Lư đến Đại Cồ Việt" })).toHaveAttribute("href", /\/cau-chuyen\?id=sty0001$/);
});
