import { expect, test } from "@playwright/test";

const stories = [
  ["evt0011", "Ban hành Hình thư (1042)"],
  ["evt0012", "Đổi quốc hiệu Đại Việt (1054)"],
  ["evt0013", "Dựng Văn Miếu (1070)"],
  ["evt0014", "Khoa thi Nho học đầu tiên (1075)"],
  ["evt0015", "Lập Quốc Tử Giám (1076)"],
];

test("Các mốc giáo dục và nhà nước thời Lý có bài và nguồn", async ({ page }) => {
  for (const [id, title] of stories) {
    await page.goto(`/chi-tiet?id=${id}`);
    await expect(page.locator("#detail-title")).toHaveText(title);
    await expect(page.locator("#detail-content section")).toHaveCount(3);
    await expect(page.locator("#detail-source-list a").first()).toHaveAttribute("href", /^https:\/\//);
  }
});
