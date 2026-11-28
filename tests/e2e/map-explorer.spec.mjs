import { expect, test } from "@playwright/test";

test("chọn điểm di sản và địa danh chưa có tọa độ", async ({ page }) => {
  await page.goto("/dau-xua/ban-do?preview=1");
  const map = page.locator("#map-diagram");
  await expect(map.getByRole("button", { name: "Thăng Long" })).toBeVisible();
  await map.getByRole("button", { name: "Thăng Long" }).press("Enter");
  await expect(page.locator("#map-details")).toContainText("Khu trung tâm Hoàng thành Thăng Long");
  await expect(page.locator("#map-details").getByRole("link", { name: "Nguồn tọa độ UNESCO" })).toHaveAttribute("href", "https://whc.unesco.org/en/list/1328/maps/");
  await page.locator("#map-place-select").selectOption("plc0001");
  await expect(page.locator("#map-details")).toContainText("Chưa có tọa độ");
  await page.locator("#map-details").getByRole("link", { name: /Đọc chi tiết/ }).click();
  await expect(page.locator("#detail-title")).toContainText("Hoa Lư");
});

test("báo lỗi khi không tải được dữ liệu tọa độ", async ({ page }) => {
  await page.route("**/data/map/coordinate-references.json", route => route.fulfill({ status: 503 }));
  await page.goto("/dau-xua/ban-do?preview=1");
  await expect(page.locator("#map-status")).toContainText("Không tải được địa danh");
});
