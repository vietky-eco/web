import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";

const index = JSON.parse(readFileSync(new URL("../../data/slug-index.json", import.meta.url)));
const paths = Object.entries(index)
  .filter(([, id]) => /^cul00(0[7-9]|1[0-9]|2[0-2])$/.test(id));

test("Các bài văn hóa và di tích đều đọc được và có nguồn", async ({ page }) => {
  expect(paths).toHaveLength(16);
  for (const [path] of paths) {
    await page.goto(path);
    await expect(page.locator("#detail-title")).toBeVisible();
    await expect(page.locator(".vk-detail-draft-notice")).toContainText("Bản thảo");
    await expect.poll(() => page.locator("#detail-content section").count()).toBeGreaterThanOrEqual(3);
    await expect(page.locator("#detail-source-list a").first()).toHaveAttribute("href", /^https:\/\//);
  }
});
