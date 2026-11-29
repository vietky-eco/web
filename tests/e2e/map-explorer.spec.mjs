import { expect, test } from "@playwright/test";

test("chọn điểm di sản và địa danh chưa có tọa độ", async ({ page }) => {
  await page.goto("/dau-xua/ban-do?preview=1");
  const map = page.locator("#map-diagram");
  await expect(map.getByRole("button", { name: "Thăng Long" })).toBeVisible();
  await map.getByRole("button", { name: "Thăng Long" }).press("Enter");
  await expect(page.locator("#map-details")).toContainText("Khu trung tâm Hoàng thành Thăng Long");
  await expect(page.locator("#map-details").getByRole("link", { name: "Nguồn tọa độ" })).toHaveAttribute("href", "https://whc.unesco.org/en/list/1328/maps/");
  await page.locator("#map-place-select").selectOption("plc0003");
  await expect(page.locator("#map-details")).toContainText("Chưa có tọa độ");
  await page.locator("#map-details").getByRole("link", { name: /Đọc chi tiết/ }).click();
  await expect(page.locator("#detail-title")).toContainText("Bạch Đằng");
});

test("đặt Hoa Lư, Tây Đô và Văn Miếu lên bản đồ kèm nguồn tọa độ", async ({ page }) => {
  await page.goto("/dau-xua/ban-do?preview=1");
  const map = page.locator("#map-diagram");
  for (const [name, source] of [
    ["Hoa Lư", "https://whc.unesco.org/en/list/1438/maps/"],
    ["Thành Tây Đô", "https://whc.unesco.org/en/list/1358/maps/"],
    ["Văn Miếu", "https://en.wikipedia.org/wiki/Temple_of_Literature,_Hanoi"],
  ]) {
    await map.getByRole("button", { name }).click();
    await expect(map.getByRole("button", { name })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#map-details").getByRole("link", { name: "Nguồn tọa độ" })).toHaveAttribute("href", source);
  }
  await expect(page.locator("#map-unplaced")).toContainText("Bạch Đằng");
  await expect(page.locator("#map-unplaced")).not.toContainText("Hoa Lư");
});

test("bản đồ có địa hình, sông và ảnh thu nhỏ của ba kinh đô", async ({ page }) => {
  await page.goto("/dau-xua/ban-do?preview=1");
  const map = page.locator("#map-diagram");
  await expect(map.locator(".map-relief")).toHaveAttribute("href", "/assets/map/dia-hinh-bac-bo.webp");
  await expect(map.locator(".map-river--1").first()).toBeAttached();
  await expect(map.locator(".map-marker--capital .map-thumb[href]")).toHaveCount(3);
  await expect(map.locator(".map-lens .map-lake")).toHaveCount(3);
  await map.locator(".map-lens-anchor").click();
  await expect(page.locator("#map-place-select")).toHaveValue("plc0002");
});

test("bản đồ Việt Nam toàn cảnh đánh dấu vùng phóng to, hai quần đảo và ba thành phố", async ({ page }) => {
  await page.goto("/dau-xua/ban-do?preview=1");
  const overview = page.locator("#map-diagram .map-overview");
  await expect(overview.locator(".map-overview-home")).toHaveCount(1);
  await expect(overview.locator(".map-overview-focus")).toHaveCount(1);
  for (const text of ["Hoàng Sa", "Trường Sa", "Hà Nội", "Huế", "TP. Hồ Chí Minh", "Biển Đông"]) {
    await expect(overview).toContainText(text);
  }
  await expect(page.locator("#map-diagram .map-overview-island").first()).toBeAttached();
});

test("vẫn vẽ bản đồ chi tiết khi không tải được bản đồ Việt Nam", async ({ page }) => {
  await page.route("**/data/map/vietnam-overview.json", route => route.fulfill({ status: 503 }));
  await page.goto("/dau-xua/ban-do?preview=1");
  await expect(page.locator("#map-diagram").getByRole("button", { name: "Hoa Lư" })).toBeVisible();
  await expect(page.locator("#map-diagram .map-overview")).toHaveCount(0);
  await expect(page.locator("#map-diagram")).toHaveAttribute("viewBox", "0 0 534 750");
});

test("nút Xem trên bản đồ chọn đúng địa danh", async ({ page }) => {
  await page.goto("/dau-xua/ban-do?preview=1");
  const trigger = page.locator("[data-map-focus='plc0005']");
  await expect(trigger).toBeVisible();
  await trigger.click();
  await expect(page.locator("#map-place-select")).toHaveValue("plc0005");
  await expect(page.locator("#map-details")).toContainText("Thành Nội, Thành nhà Hồ");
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

test("vẫn vẽ được sơ đồ khi lớp nền sông và bờ biển không tải được", async ({ page }) => {
  await page.route("**/data/map/basemap.json", route => route.fulfill({ status: 503 }));
  await page.goto("/dau-xua/ban-do?preview=1");
  await expect(page.locator("#map-diagram").getByRole("button", { name: "Thăng Long" })).toBeVisible();
  await expect(page.locator("#map-diagram .map-river")).toHaveCount(0);
  await expect(page.locator("#map-diagram .map-relief")).toHaveCount(0);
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
    data.points.find(point => point.placeId === "plc0002").source = "javascript:alert(1)";
    await route.fulfill({ json: data });
  });
  await page.goto("/dau-xua/ban-do?preview=1");
  await page.locator("#map-place-select").selectOption("plc0002");
  await expect(page.locator("#map-details")).toContainText("Khu trung tâm Hoàng thành Thăng Long");
  await expect(page.locator("#map-details").getByRole("link", { name: "Nguồn tọa độ" })).toHaveCount(0);
});

test("phần nội dung tĩnh vẫn đọc được khi không chạy JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/dau-xua/ban-do");
  await expect(page.getByRole("heading", { level: 1, name: "Bản đồ lịch sử" })).toBeVisible();
  await expect(page.locator("#hoa-lu")).toContainText("Hoa Lư là kinh đô của Đại Cồ Việt");
  await expect(page.locator("[data-map-focus]").first()).toBeHidden();
  await context.close();
});
