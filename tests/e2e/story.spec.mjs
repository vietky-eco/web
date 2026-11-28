import { expect, test } from "@playwright/test";

test("đọc story mẫu từ JSON và xem nguồn", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/pages/story.html?preview=1");
  await expect(page.getByRole("heading", { level: 1, name: "Từ Hoa Lư đến Đại Cồ Việt" })).toBeVisible();
  await expect(page.locator("#scn002")).toContainText("Trần Lãm");
  await expect(page.locator("#scn003 img")).toBeVisible();
  await expect(page.locator(".story-sources a").first()).toHaveAttribute("href", /^https:\/\//);
  expect(errors).toEqual([]);
});

test("bài vẫn đọc được khi ảnh hoặc nguồn không tải", async ({ page }) => {
  await page.route("**/data/img/img0001.json", route => route.fulfill({ status: 503 }));
  await page.route("**/data/src/*.json", route => route.fulfill({ status: 503 }));
  await page.goto("/pages/story.html?preview=1");
  await expect(page.locator("#scn002")).toContainText("Trần Lãm");
  await expect(page.locator("#scn003 img")).toHaveCount(0);
  await expect(page.locator(".story-sources")).toContainText("chưa tải được");
});

test("không công khai story nháp hoặc nội dung nháp được tham chiếu", async ({ page }) => {
  await page.goto("/pages/story.html");
  await expect(page.locator("#story-status")).toContainText("đang được biên tập");
  await page.route("**/data/sty/sty0001.json", async route => {
    const response = await route.fetch();
    await route.fulfill({ json: { ...await response.json(), status: "published" } });
  });
  await page.goto("/pages/story.html");
  await expect(page.locator("#story-status")).toContainText("Không tải được câu chuyện");
  await expect(page.locator("#story-content")).toBeEmpty();
});
