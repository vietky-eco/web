import { expect, test } from "@playwright/test";

function gate() {
  let release;
  const promise = new Promise(resolve => { release = resolve; });
  return { promise, release };
}

test("footer tải chậm không chặn header và tìm kiếm", async ({ page }) => {
  const wait = gate();
  await page.route("**/components/footer.html", async route => {
    const response = await route.fetch();
    await wait.promise;
    await route.fulfill({ response });
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator('.vk-header[data-initialized="true"]')).toBeVisible();
  await page.locator("#vk-search-input").fill("Hoa Lư");
  await page.locator("#vk-search-form").getByRole("button", { name: "Tìm kiếm", exact: true }).click();
  await expect(page.locator(".sr-dialog[open]")).toBeVisible();
  wait.release();
  await expect(page.locator(".site-footer")).toBeAttached();
});

test("header lỗi vẫn giữ liên kết trang chủ và footer", async ({ page }) => {
  await page.route("**/components/header.html", route => route.fulfill({ status: 503 }));
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#site-header").getByRole("link", { name: "Việt Ký" })).toBeVisible();
  await expect(page.locator(".site-footer")).toBeAttached();
});
