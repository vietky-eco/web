import { expect, test } from "@playwright/test";

for (const width of [390, 1280]) {
  test(`từ chân trang mở được trắc nghiệm ở ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.route("**/data/quiz/history.json", async route => {
      const response = await route.fetch();
      await route.fulfill({ json: { ...await response.json(), status: "draft" } });
    });
    await page.goto("/");
    const footer = page.locator(".site-footer");
    const link = footer.getByRole("link", { name: "Trắc nghiệm" });
    await expect(link).toBeVisible();
    await link.click();
    await expect(page).toHaveURL("/trac-nghiem");
    await expect(page.getByRole("heading", { level: 1, name: /Một chút tò mò/ })).toBeVisible();
    await expect(page.locator("#quiz-status")).toContainText("đang được biên tập");
    await expect(page.locator(".site-footer").getByRole("link", { name: "Trắc nghiệm" })).toHaveAttribute("aria-current", "page");
  });
}
