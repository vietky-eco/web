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
    await expect(page.getByText("Các bài viết riêng cho chuyên mục đang được biên soạn.", { exact: false })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Cùng chuyên mục" }).getByRole("link")).toHaveCount(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole("link", { name: /Địa danh lịch sử Những địa điểm/ }).click();
    await expect(page).toHaveURL(/\/dau-xua\/dia-danh$/);
  });
}
