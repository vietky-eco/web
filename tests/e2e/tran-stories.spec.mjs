import { expect, test } from "@playwright/test";

const stories = [
  ["evt0018", "Lập trang Vân Đồn (1149)"],
  ["evt0019", "Chuyển giao Lý – Trần (1225)"],
  ["evt0007", "Kháng chiến chống quân Mông Cổ (1258)"],
  ["evt0008", "Kháng chiến chống quân Nguyên (1285)"],
  ["evt0025", "Phát hành tiền giấy (1396)"],
  ["evt0026", "Xây thành Tây Đô (1397)"],
];

test("Các bài mới về Vân Đồn và thời Trần có nội dung và nguồn", async ({ page }) => {
  for (const [id, title] of stories) {
    await page.goto(`/chi-tiet?id=${id}`);
    await expect(page.locator("#detail-title")).toHaveText(title);
    await expect(page.locator("#detail-content section")).toHaveCount(3);
    await expect(page.locator("#detail-source-list a").first()).toHaveAttribute("href", /^https:\/\//);
  }
});
