import { expect, test } from "@playwright/test";

const stories = [
  ["evt0003", "Lê Hoàn lên ngôi (980)"],
  ["evt0006", "Lý Công Uẩn lên ngôi (1009)"],
  ["evt0016", "Tiến công Ung – Khâm – Liêm (1075–1076)"],
  ["evt0027", "Hồ Quý Ly thay nhà Trần (1400)"],
  ["evt0028", "Lễ tịch điền Đọi Sơn (987)"],
];

test("Bài mới về các sự kiện chuyển tiếp có nguồn và nhãn bản thảo", async ({ page }) => {
  for (const [id, title] of stories) {
    await page.goto(`/chi-tiet?id=${id}`);
    await expect(page.locator("#detail-title")).toHaveText(title);
    await expect(page.locator(".vk-detail-draft-notice")).toBeVisible();
    await expect(page.locator("#detail-content section")).toHaveCount(3);
    await expect(page.locator("#detail-source-list a").first()).toHaveAttribute("href", /^https:\/\//);
  }
});
