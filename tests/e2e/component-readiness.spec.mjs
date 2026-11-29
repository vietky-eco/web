import { expect, test } from "@playwright/test";

function gate() {
  let release;
  const promise = new Promise(resolve => { release = resolve; });
  return { promise, release };
}

test("tìm kiếm trang chủ chờ header tải và giữ từ khóa", async ({ page }) => {
  const wait = gate();
  await page.route("**/components/header.html", async route => {
    const response = await route.fetch();
    await wait.promise;
    await route.fulfill({ response });
  });
  await page.goto("/?preview=1", { waitUntil: "domcontentloaded" });
  await page.getByLabel("Tìm sự kiện, nhân vật, địa danh").fill("Bạch Đằng");
  await page.locator("#home-search").getByRole("button", { name: /Tìm kiếm/ }).click();
  await expect(page.locator("#home-search-status")).toContainText("Đang chuẩn bị");
  wait.release();
  const dialog = page.locator(".sr-dialog[open]");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("searchbox", { name: "Từ khóa tìm kiếm" })).toHaveValue("Bạch Đằng");
  await expect(page.locator("#home-search-status")).toBeEmpty();
});

test("footer tải chậm không chặn header và tìm kiếm", async ({ page }) => {
  const wait = gate();
  await page.route("**/components/footer.html", async route => {
    const response = await route.fetch();
    await wait.promise;
    await route.fulfill({ response });
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('.vk-header[data-initialized="true"]')).toBeVisible();
  await page.locator("#home-query").fill("Hoa Lư");
  await page.locator("#home-search").getByRole("button", { name: /Tìm kiếm/ }).click();
  await expect(page.locator(".sr-dialog[open]")).toBeVisible();
  wait.release();
  await expect(page.locator(".site-footer")).toBeAttached();
});

test("header lỗi báo lỗi cạnh ô tìm kiếm thay vì thay nội dung trang chủ", async ({ page }) => {
  await page.route("**/components/header.html", route => route.fulfill({ status: 503 }));
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.locator("#home-search").getByRole("button", { name: /Tìm kiếm/ }).click();
  await expect(page.locator("#home-search-status")).toContainText("Không tải được tìm kiếm");
  await expect(page.locator("#site-header").getByRole("link", { name: "Việt Ký" })).toBeVisible();
});
