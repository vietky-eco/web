import { expect, test } from "@playwright/test";

const stories = [
  { category: "nghe-thuat", title: "Ví, Giặm Nghệ Tĩnh: câu hát trong đời sống", source: "01008" },
  { category: "nghe-thuat", title: "Bài Chòi: cuộc chơi và câu hát miền Trung", source: "01222" },
  { category: "nghe-thuat", title: "Nghệ thuật làm gốm của người Chăm", source: "01574" },
  { category: "le-hoi", title: "Nghi lễ và trò chơi kéo co", source: "01080" },
];

for (const { category, title, source } of stories) {
  test(`${title}: mở bản thảo từ chuyên mục và xem nguồn`, async ({ page }) => {
    await page.goto(`/van-hoa/${category}?preview=0`);
    await expect(page.getByRole("link", { name: new RegExp(title) })).toHaveCount(0);
    await page.goto(`/van-hoa/${category}?preview=1`);
    await page.getByRole("link", { name: new RegExp(title) }).click();
    await expect(page.locator("#detail-title")).toHaveText(title);
    await expect(page.locator(".vk-detail-draft-notice")).toContainText("Bản thảo");
    await expect(page.locator("#detail-content section")).toHaveCount(4);
    await expect(page.locator("#detail-source-list a")).toHaveAttribute("href", new RegExp(`${source}$`));
    await expect(page).toHaveURL(/preview=1/);
  });
}
