import { expect, test } from "@playwright/test";

const fixtures = [
  { id: "src9001", title: "Tư liệu Thăng Long", citation: "Bảo tàng. Tư liệu Thăng Long.", publisher: "Bảo tàng", status: "published", url: "https://example.org/source" },
  { id: "src9002", title: "Nguồn đang biên soạn", citation: "Tư liệu nội bộ.", publisher: "Việt Ký", status: "draft", url: "javascript:alert(1)" },
];

test("danh mục công khai hiện cả nguồn đang rà soát và hỗ trợ tìm không dấu", async ({ page }) => {
  await page.route("**/data/source-index.json", route => route.fulfill({ json: fixtures }));
  await page.goto("/nguon-tu-lieu");
  await expect(page.locator("#source-list li")).toHaveCount(2);
  const link = page.getByRole("link", { name: "Tư liệu Thăng Long" });
  await expect(link).toHaveAttribute("href", "https://example.org/source");
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  await page.getByLabel("Tìm nguồn tư liệu").fill("thang long");
  await expect(page.locator("#source-list li")).toHaveCount(1);
  await page.getByLabel("Tìm nguồn tư liệu").fill("dang bien soan");
  await expect(page.locator("#source-list li")).toHaveCount(1);
  await expect(page.getByText("Đang chờ rà soát", { exact: true })).toBeVisible();
  await page.getByLabel("Tìm nguồn tư liệu").fill("không tồn tại");
  await expect(page.locator("#source-status")).toContainText("Không tìm thấy");
});

test("chặn liên kết không an toàn và không tràn mobile", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await page.route("**/data/source-index.json", route => route.fulfill({ json: fixtures }));
  await page.goto("/nguon-tu-lieu");
  await expect(page.locator("#source-list li")).toHaveCount(2);
  await expect(page.getByText("Đang chờ rà soát", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Nguồn đang biên soạn" })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("báo lỗi khi danh mục không tải được; chân trang có đường đi thực", async ({ page }) => {
  await page.route("**/data/source-index.json", route => route.fulfill({ status: 500 }));
  await page.goto("/nguon-tu-lieu");
  await expect(page.locator("#source-status")).toContainText("Không tải được");
  await expect(page.getByLabel("Tìm nguồn tư liệu")).toBeDisabled();
  const footer = page.locator(".site-footer");
  await expect(footer.getByRole("link", { name: "Bắt đầu khám phá" })).toHaveAttribute("href", /\/kham-pha$/);
  await expect(footer.locator("button:disabled, input[type=email]")).toHaveCount(0);
});
