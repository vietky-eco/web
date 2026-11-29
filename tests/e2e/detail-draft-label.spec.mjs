import { expect, test } from "@playwright/test";

test("Nhãn bản thảo phản ánh trạng thái sự kiện và bài viết", async ({ page }) => {
  let entityStatus = "draft";
  let articleStatus = "published";
  for (const [pattern, getStatus] of [
    ["**/data/evt/evt0001.json", () => entityStatus],
    ["**/data/art/art0001.json", () => articleStatus],
  ]) {
    await page.route(pattern, async route => {
      const response = await route.fetch();
      const data = await response.json();
      data.status = getStatus();
      await route.fulfill({ response, json: data });
    });
  }

  await page.goto("/chi-tiet?id=evt0001");
  await expect(page.locator(".vk-detail-draft-notice")).toContainText("Bản thảo");
  entityStatus = "published";
  articleStatus = "draft";
  await page.reload();
  await expect(page.locator(".vk-detail-draft-notice")).toContainText("Bản thảo");
  articleStatus = "published";
  await page.reload();
  await expect(page.locator("#detail-title")).toHaveText("Thống nhất đất nước, lập Đại Cồ Việt (968)");
  await expect(page.locator(".vk-detail-draft-notice")).toHaveCount(0);
});
