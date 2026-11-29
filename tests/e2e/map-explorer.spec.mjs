import { expect, test } from "@playwright/test";

test("chọn điểm di sản và địa danh chưa có tọa độ", async ({ page }) => {
  await page.goto("/dau-xua/ban-do?preview=1");
  const map = page.locator("#map-diagram");
  await expect(map.getByRole("button", { name: "Thăng Long" })).toBeVisible();
  await map.getByRole("button", { name: "Thăng Long" }).press("Enter");
  await expect(page.locator("#map-details")).toContainText("Khu trung tâm Hoàng thành Thăng Long");
  await expect(page.locator("#map-details").getByRole("link", { name: "Nguồn tọa độ" })).toHaveAttribute("href", "https://whc.unesco.org/en/list/1328/maps/");
  await page.locator("#map-place-select").selectOption("plc0001");
  await expect(page.locator("#map-details")).toContainText("Chưa có tọa độ");
  await page.locator("#map-details").getByRole("link", { name: /Đọc chi tiết/ }).click();
  await expect(page.locator("#detail-title")).toContainText("Hoa Lư");
});

test("vẫn xem được địa danh khi tọa độ không tải được", async ({ page }) => {
  await page.route("**/data/map/coordinate-references.json", route => route.fulfill({ status: 503 }));
  await page.goto("/dau-xua/ban-do?preview=1");
  await expect(page.locator("#map-coordinate-status")).toContainText("Không tải được tọa độ");
  await expect(page.locator("#map-diagram")).toBeHidden();
  await page.locator("#map-place-select").selectOption("plc0001");
  await expect(page.locator("#map-details")).toContainText("Không thể xác định tọa độ");
  await page.locator("#map-details").getByRole("link", { name: /Đọc chi tiết/ }).click();
  await expect(page.locator("#detail-title")).toContainText("Hoa Lư");
});

test("báo lỗi rõ ràng khi không tải được danh mục địa danh", async ({ page }) => {
  await page.route("**/data/catalog.json", route => route.fulfill({ status: 503 }));
  await page.goto("/dau-xua/ban-do?preview=1");
  await expect(page.locator("#map-status")).toContainText("Không tải được địa danh");
  await expect(page.locator("#map-content")).toBeHidden();
});

test("không mở nguồn tọa độ với đường dẫn không an toàn", async ({ page }) => {
  await page.route("**/data/map/coordinate-references.json", async route => {
    const response = await route.fetch();
    const data = await response.json();
    data.points[0].source = "javascript:alert(1)";
    await route.fulfill({ json: data });
  });
  await page.goto("/dau-xua/ban-do?preview=1");
  await page.locator("#map-place-select").selectOption("plc0002");
  await expect(page.locator("#map-details")).toContainText("Khu trung tâm Hoàng thành Thăng Long");
  await expect(page.locator("#map-details").getByRole("link", { name: "Nguồn tọa độ" })).toHaveCount(0);
});
