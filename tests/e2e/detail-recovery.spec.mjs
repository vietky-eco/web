import { expect, test } from "@playwright/test";

const entityUrl = "**/data/evt/evt0001.json";
const articleUrl = "**/data/art/art0001.json";

async function useArticle(page) {
  await page.route(entityUrl, async route => {
    const response = await route.fetch();
    await route.fulfill({ json: { ...await response.json(), articleId: "art0001" } });
  });
}

test("bài chi tiết lỗi vẫn giữ tóm tắt, nguồn và có thể tải lại", async ({ page }) => {
  await useArticle(page);
  await page.route(articleUrl, route => route.fulfill({ status: 503 }));
  await page.goto("/chi-tiet?id=evt0001");
  await expect(page.locator("#detail-title")).toContainText("Đại Cồ Việt");
  await expect(page.locator("#detail-summary")).not.toBeEmpty();
  await expect(page.locator(".vk-detail-recovery")).toContainText("Không tải được bài viết đầy đủ");
  await expect(page.locator("#detail-source-list li").first()).toBeVisible();
  await expect(page.locator("#detail-error")).toBeHidden();
  await page.unroute(articleUrl);
  await page.getByRole("button", { name: "Tải lại bài viết" }).click();
  await expect(page.locator(".vk-detail-recovery")).toHaveCount(0);
  await expect(page.locator("#detail-content section").first()).toBeVisible();
});

test("không hiển thị bài thuộc thực thể khác, vẫn giữ thông tin gốc", async ({ page }) => {
  await useArticle(page);
  await page.route(articleUrl, route => route.fulfill({ json: {
    id: "art0001", entityId: "evt9999", title: "Bài không liên quan", sections: [{ id: "wrong", heading: "Không được hiển thị", body: "Sai dữ liệu" }], sourceIds: [], status: "draft",
  } }));
  await page.goto("/chi-tiet?id=evt0001");
  await expect(page.locator("#detail-title")).toContainText("Đại Cồ Việt");
  await expect(page.locator(".vk-detail-recovery")).toBeVisible();
  await expect(page.getByText("Không được hiển thị")).toHaveCount(0);
});
