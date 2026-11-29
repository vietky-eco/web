import { expect, test } from "@playwright/test";

const pages = [
  { path: "/chuyen-su/su-kien", feature: "#event-featured-wrap", count: "#events-count", data: "**/data/evt/evt0001.json", link: "#featured-event-cta", id: "evt0001", title: "Thống nhất đất nước, lập Đại Cồ Việt (968)" },
  { path: "/chuyen-su/nhan-vat", feature: "#people-spotlight", count: "#people-count", data: "**/data/ppl/ppl0001.json", link: "#spotlight-cta", id: "ppl0001", title: "Đinh Bộ Lĩnh (Đinh Tiên Hoàng)" },
  { path: "/dau-xua/dia-danh", feature: "#place-featured-wrap", count: "#places-count", data: "**/data/plc/plc0001.json", link: "#featured-place-cta", id: "plc0001", title: "Hoa Lư" },
  { path: "/dau-xua/hien-vat", feature: "#artifact-featured-wrap", count: "#artifacts-count", data: "**/data/cul/cul0001.json", link: "#featured-artifact-cta", id: "cul0001", title: "Gạch “Đại Việt quốc quân thành chuyên”" },
];

for (const { path, feature, count, data, link, id, title } of pages) {
  test(`${path}: vẫn xem và mở bài khi danh mục đường dẫn lỗi`, async ({ page }) => {
    await page.route("**/data/slug-index.json", route => route.fulfill({ status: 503 }));
    await page.goto(path);
    await expect(page.locator(feature)).toBeVisible();
    await expect(page.locator(count)).not.toContainText("Không thể tải");
    await expect(page.locator(link)).toHaveAttribute("href", `/chi-tiet?id=${id}`);
    await page.locator(link).click();
    await expect(page.locator("#detail-title")).toHaveText(title);
    await expect(page).toHaveURL(new RegExp(`/chi-tiet\\?id=${id}$`));
  });

  test(`${path}: lỗi catalog có thông báo, không hiện nội dung giả và thử lại được`, async ({ page }) => {
    await page.route("**/data/catalog.json", route => route.fulfill({ status: 503 }));
    await page.goto(path);
    await expect(page.locator(count)).toContainText("Không thể tải");
    await expect(page.locator(feature)).toBeHidden();
    await expect(page.locator(".vk-directory-recovery")).toContainText("Vui lòng thử tải lại");
    await page.unroute("**/data/catalog.json");
    await page.getByRole("button", { name: "Tải lại danh sách" }).click();
    await expect(page.locator(feature)).toBeVisible();
  });

  test(`${path}: báo danh sách chưa đầy đủ khi một tư liệu lỗi`, async ({ page }) => {
    await page.route(data, route => route.fulfill({ status: 503 }));
    await page.goto(path);
    await expect(page.locator(".vk-directory-recovery")).toContainText("danh sách có thể chưa đầy đủ");
    await expect(page.locator(count)).not.toContainText("Đang tải");
  });
}

test("lọc không ra nhân vật ẩn tiêu điểm cũ và khôi phục khi xóa bộ lọc", async ({ page }) => {
  await page.goto("/chuyen-su/nhan-vat");
  await expect(page.locator("#people-spotlight")).toBeVisible();
  await page.locator("#people-filter-input").fill("khongcotulieuphuophopzz");
  await expect(page.locator("#people-empty")).toBeVisible();
  await expect(page.locator("#people-spotlight")).toBeHidden();
  await page.getByRole("button", { name: "Đặt lại bộ lọc" }).click();
  await expect(page.locator("#people-spotlight")).toBeVisible();
});

test("ảnh tiêu điểm lỗi không hiển thị ảnh vỡ; thông báo lỗi không tràn trên mobile", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.route("**/data/img/*.json", route => route.fulfill({ status: 503 }));
  await page.goto("/dau-xua/dia-danh");
  await expect(page.locator("#featured-place-title")).not.toHaveText("Đang tải…");
  await expect(page.locator("#featured-place-img")).toBeHidden();
  await expect(page.locator("#featured-place-cta")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
