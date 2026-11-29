import { expect, test } from "@playwright/test";

const stories = [
  ["phong-tuyen-nhu-nguyet-1077", "Phòng tuyến Như Nguyệt (1077)"],
  ["hoi-nghi-binh-than-1282", "Hội nghị Bình Than (1282)"],
  ["hoi-nghi-dien-hong-truoc-khang-chien-1285", "Hội nghị Diên Hồng (trước kháng chiến 1285)"],
  ["chien-thang-ham-tu-1285", "Chiến thắng Hàm Tử (1285)"],
  ["chien-thang-chuong-duong-1285", "Chiến thắng Chương Dương (1285)"],
  ["tran-van-don-1288", "Trận Vân Đồn (1288)"],
];

test("Các sự kiện Lý – Trần mới có bài chi tiết và nguồn", async ({ page }) => {
  for (const [slug, title] of stories) {
    await page.goto(`/chuyen-su/su-kien/${slug}`);
    await expect(page.locator("#detail-title")).toHaveText(title);
    await expect(page.locator("#detail-content section")).toHaveCount(3);
    await expect(page.locator("#detail-source-list a").first()).toHaveAttribute("href", /^https:\/\//);
  }
});
