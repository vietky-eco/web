import { test, expect } from "@playwright/test";

const pages = [
  ["/van-hoa/phong-tuc", "Phong tục & Tập quán"],
  ["/van-hoa/tin-nguong", "Tín ngưỡng & Tôn giáo"],
  ["/van-hoa/nghe-thuat", "Nghệ thuật truyền thống"],
  ["/van-hoa/le-hoi", "Lễ hội & Đời sống"],
  ["/dau-xua/di-tich", "Di tích & Kiến trúc"],
];

for (const [path, title] of pages) {
  test(`${title}: trang giới thiệu và đường dẫn liên quan`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(path);
    await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();
    const articles = page.locator("[data-topic-articles]");
    await expect(articles.getByText("Đang tải bài viết…", { exact: true })).toHaveCount(0);
    await expect(articles.getByText("Đang tải danh sách hồ sơ liên quan…", { exact: true })).toHaveCount(0);
    await expect(articles.getByRole("link", { name: "Xem bản thảo trên máy này" })).toHaveCount(0);

    await page.goto(`${path}?preview=1`);
    await expect(articles.getByRole("link").first()).toHaveAttribute("href", /[?&]preview=1$/);
    await expect(articles.getByText("Bản thảo · đang chờ rà soát").first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

    if (path === "/dau-xua/di-tich") {
      await expect(page.getByRole("navigation", { name: "Cùng chuyên mục" }).getByRole("link")).toHaveCount(3);
      const discovery = page.getByRole("region", { name: "Tiếp tục khám phá" });
      await discovery.getByRole("link", { name: /Địa danh lịch sử/ }).click();
      await expect(page).toHaveURL(/\/dau-xua\/dia-danh$/);
      return;
    }

    const related = page.getByRole("link", { name: "Hiện vật & địa danh liên quan", exact: true });
    await expect(related).toHaveAttribute("href", "#bai-viet");
    await related.click();
    await expect(page).toHaveURL(/#bai-viet$/);
    await page.getByRole("navigation", { name: "Đường dẫn trang" }).getByRole("link", { name: "Văn hóa" }).click();
    await expect(page).toHaveURL(/\/kham-pha#van-hoa$/);
  });
}
