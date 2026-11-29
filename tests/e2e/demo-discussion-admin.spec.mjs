import { expect, test } from "@playwright/test";

const DEEP_ARTICLES = [
  {
    id: "evt0001",
    url: "/chuyen-su/su-kien/thong-nhat-dat-nuoc-lap-dai-co-viet-968",
    title: "Thống nhất đất nước, lập Đại Cồ Việt (968)",
  },
  {
    id: "evt0002",
    url: "/chuyen-su/su-kien/bien-co-cung-dinh-nha-dinh-979",
    title: "Biến cố cung đình nhà Đinh (979)",
  },
  {
    id: "evt0004",
    url: "/chuyen-su/su-kien/khang-chien-chong-tong-981",
    title: "Kháng chiến chống Tống (981)",
  },
  {
    id: "evt0010",
    url: "/chuyen-su/su-kien/doi-do-ra-thang-long-1010",
    title: "Dời đô ra Thăng Long (1010)",
  },
  {
    id: "evt0009",
    url: "/chuyen-su/su-kien/tran-bach-dang-1288",
    title: "Trận Bạch Đằng (1288)",
  },
];

const DEMO_EVENT_URL = "/chuyen-su/su-kien/hoi-nghi-dien-hong-truoc-khang-chien-1285";
const DEMO_EVENT_ORIGINAL_TITLE = "Hội nghị Diên Hồng (trước kháng chiến 1285)";
const ARTICLES_WITH_SAMPLES = new Set(["evt0001", "evt0009"]);

test("Bảo vệ bình luận lỗi và cho phép sửa, xóa bình luận định dạng cũ", async ({ page }) => {
  const key = "vietky:demo:discussion:evt0002";
  await page.goto(DEEP_ARTICLES[1].url);
  const broken = '{"not":"a comment list"}';
  await page.evaluate(({ key, broken }) => localStorage.setItem(key, broken), { key, broken });
  await page.reload();
  await page.locator("#discussion-author").fill("Độc giả");
  await page.locator("#discussion-body").fill("Nội dung chưa lưu");
  await page.locator(".vk-discussion-submit").click();
  await expect(page.locator(".vk-discussion-status.is-error")).toContainText("Không thể đọc");
  await expect(page.locator("#discussion-body")).toHaveValue("Nội dung chưa lưu");
  expect(await page.evaluate(key => localStorage.getItem(key), key)).toBe(broken);

  await page.evaluate(key => localStorage.setItem(key, JSON.stringify([
    { author: "Cũ", body: "Bình luận cũ" },
    { author: "Khác", body: "Bình luận khác" },
  ])), key);
  await page.reload();
  const comments = page.locator("#detail-discussion .vk-discussion-item:not(.is-sample)");
  await comments.first().getByRole("button", { name: "Chỉnh sửa" }).click();
  await comments.first().locator(".vk-discussion-edit-input").fill("Đã cập nhật");
  await comments.first().getByRole("button", { name: "Lưu thay đổi" }).click();
  await page.reload();
  await expect(comments.first().locator(".vk-discussion-body")).toHaveText("Đã cập nhật");
  await comments.first().getByRole("button", { name: "Xóa" }).click();
  await page.reload();
  await expect(comments).toHaveCount(1);
  await expect(comments.first().locator(".vk-discussion-body")).toHaveText("Bình luận khác");
});

test("Thảo luận 5 bài chuyên sâu: mẫu tĩnh không nhân đôi, chặn input rỗng, textContent an toàn và chia sẻ ID", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  await page.setViewportSize({ width: 1280, height: 900 });

  // Mở đủ 5 bài chuyên sâu: kiểm tra khối Thảo luận, thảo luận mẫu và ghi chú demo
  for (const item of DEEP_ARTICLES) {
    await page.goto(item.url);
    await expect(page.locator("#detail-title")).toHaveText(item.title);
    const discussion = page.locator("#detail-discussion");
    await expect(discussion).toBeVisible();
    await expect(discussion.locator(".vk-discussion-note")).toHaveText(
      "Bình luận demo chỉ lưu trên trình duyệt này.",
    );
    const samples = discussion.locator(".vk-discussion-item.is-sample");
    await expect(samples).toHaveCount(ARTICLES_WITH_SAMPLES.has(item.id) ? 2 : 0);
  }

  // Không hiện khối Thảo luận ngoài 5 bài chuyên sâu
  await page.goto(DEMO_EVENT_URL);
  await expect(page.locator("#detail-title")).toHaveText(DEMO_EVENT_ORIGINAL_TITLE);
  await expect(page.locator("#detail-discussion")).toHaveCount(0);

  // Quay lại evt0001: kiểm tra chặn rỗng, XSS textContent, lưu localStorage và không trùng mẫu sau reload
  await page.goto(DEEP_ARTICLES[0].url);
  await expect(page.locator("#detail-discussion")).toBeVisible();
  const initialSampleCount = await page.locator("#detail-discussion .vk-discussion-item.is-sample").count();
  expect(initialSampleCount).toBe(2);

  await page.locator("#discussion-author").fill("   ");
  await page.locator("#discussion-body").fill("Nội dung thử");
  await page.locator(".vk-discussion-submit").click();
  await expect(page.locator(".vk-discussion-status")).toContainText("tên hiển thị");

  await page.locator("#discussion-author").fill("Minh Khôi");
  await page.locator("#discussion-body").fill("   ");
  await page.locator(".vk-discussion-submit").click();
  await expect(page.locator(".vk-discussion-status")).toContainText("nội dung bình luận");

  const xssText = "<script>window.__xss=1</script> Hoa Lư có thế núi rất hiểm.";
  await page.locator("#discussion-body").fill(xssText);
  await page.locator(".vk-discussion-submit").click();

  const userComment = page.locator("#detail-discussion .vk-discussion-item:not(.is-sample)").first();
  await expect(userComment).toContainText("Minh Khôi");
  await expect(userComment.locator(".vk-discussion-time")).toContainText(/\d{2}:\d{2}\s*·\s*\d{2}\/\d{2}\/\d{4}/);
  await expect(userComment.locator(".vk-discussion-body")).toHaveText(xssText);
  expect(await page.evaluate(() => Boolean(window.__xss))).toBe(false);

  // Tải lại: bình luận vẫn còn, thảo luận mẫu không bị nhân đôi
  await page.reload();
  await expect(page.locator("#detail-discussion .vk-discussion-item:not(.is-sample)")).toHaveCount(1);
  await expect(page.locator("#detail-discussion .vk-discussion-item.is-sample")).toHaveCount(initialSampleCount);

  // Chỉnh sửa bình luận và tải lại
  const updatedCommentText = "Đã chỉnh sửa: Hoa Lư có địa thế núi đá hiểm trở thuận lợi phòng thủ.";
  await userComment.getByRole("button", { name: "Chỉnh sửa" }).click();
  await userComment.locator(".vk-discussion-edit-input").fill(updatedCommentText);
  await userComment.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(userComment.locator(".vk-discussion-body")).toHaveText(updatedCommentText);
  await expect(userComment.locator(".vk-discussion-time")).toContainText("Đã chỉnh sửa");

  // Mở URL thứ 2 (legacy ?id=evt0001) -> dùng chung ID, thấy bình luận đã chỉnh sửa
  await page.goto("/chi-tiet?id=evt0001");
  await expect(page.locator("#detail-discussion .vk-discussion-item:not(.is-sample)")).toHaveCount(1);
  await expect(page.locator("#detail-discussion .vk-discussion-body").first()).toHaveText(updatedCommentText);

  // Xóa bình luận vừa đăng -> biến mất ngay cả sau tải lại
  await page.locator("#detail-discussion .vk-discussion-item:not(.is-sample)").first().getByRole("button", { name: "Xóa" }).click();
  await expect(page.locator("#detail-discussion .vk-discussion-item:not(.is-sample)")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("#detail-discussion .vk-discussion-item:not(.is-sample)")).toHaveCount(0);

  // Mở bài khác (evt0002) -> không thấy bình luận của evt0001
  await page.goto(DEEP_ARTICLES[1].url);
  await expect(page.locator("#detail-discussion")).toBeVisible();
  await expect(page.locator("#detail-discussion .vk-discussion-item:not(.is-sample)")).toHaveCount(0);

  // Mô phỏng trình duyệt chặn ghi localStorage -> hiển thị thông báo lỗi rõ ràng
  await page.evaluate(() => {
    window.localStorage.setItem = () => {
      throw new Error("QuotaExceededError");
    };
  });
  await page.locator("#discussion-author").fill("Độc giả");
  await page.locator("#discussion-body").fill("Kiểm tra lỗi lưu trình duyệt.");
  await page.locator(".vk-discussion-submit").click();
  await expect(page.locator(".vk-discussion-status.is-error")).toContainText("localStorage");

  // Kiểm tra mobile 360px không tràn ngang
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto(DEEP_ARTICLES[0].url);
  await expect(page.locator("#detail-discussion")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test("Trang admin giữ nội dung đang nhập khi dữ liệu gốc tải chậm", async ({ page }) => {
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  await page.route("**/data/evt/evt0021.json", async route => {
    await gate;
    await route.continue();
  });

  await page.goto("/admin", { waitUntil: "domcontentloaded" });
  await page.locator("#admin-post-title").fill("Tiêu đề đang biên tập");
  await page.locator("#admin-post-content").fill("Nội dung đang biên tập");
  await page.locator("#admin-save-draft-btn").click();
  await expect(page.locator("#admin-draft-badge")).toHaveText("Đã có bản nháp cục bộ");
  release();
  await expect(page.locator("#admin-event-summary")).not.toBeEmpty();
  await expect(page.locator("#admin-post-title")).toHaveValue("Tiêu đề đang biên tập");
  await expect(page.locator("#admin-post-content")).toHaveValue("Nội dung đang biên tập");
  await page.reload();
  await expect(page.locator("#admin-post-title")).toHaveValue("Tiêu đề đang biên tập");
  await expect(page.locator("#admin-post-content")).toHaveValue("Nội dung đang biên tập");
});

test("Trang /admin demo đăng bài: lưu nháp, xuất bản, nháp không ghi đè xuất bản, gỡ xuất bản về JSON gốc", async ({ page }) => {
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));

  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/admin");

  await expect(page.locator(".vk-admin-mode-banner")).toHaveText(
    "Chế độ demo · Dữ liệu chỉ lưu trên trình duyệt này",
  );
  await expect(page.locator("#admin-form-title")).toContainText(DEMO_EVENT_ORIGINAL_TITLE);

  // 1. Lưu nháp -> reload vẫn còn -> trang sự kiện chưa hiện bản nháp
  const draftTitle1 = "Hội nghị Diên Hồng — Bản nháp kiểm thử";
  const draftBody1 = "Đoạn một bản nháp.\n\nĐoạn hai bản nháp.";
  await page.locator("#admin-post-title").fill(draftTitle1);
  await page.locator("#admin-post-content").fill(draftBody1);
  await page.locator("#admin-save-draft-btn").click();
  await expect(page.locator("#admin-draft-badge")).toHaveText("Đã có bản nháp cục bộ");

  await page.reload();
  await expect(page.locator("#admin-post-title")).toHaveValue(draftTitle1);
  await expect(page.locator("#admin-post-content")).toHaveValue(draftBody1);

  await page.locator("#admin-view-link").click();
  await expect(page).toHaveURL(DEMO_EVENT_URL);
  await expect(page.locator("#detail-title")).toHaveText(DEMO_EVENT_ORIGINAL_TITLE);
  await expect(page.locator("#detail-demo-badge")).toHaveCount(0);

  // 2. Xuất bản -> chỉnh nháp thêm không làm đổi bản đã xuất bản -> Xem bài thấy đúng bản đã xuất bản
  await page.goto("/admin");
  const pubTitle = "Hội nghị Diên Hồng — Bản xuất bản demo";
  const pubBody = "Nội dung xuất bản chính thức bản demo.\n\nThể hiện khí thế đồng lòng năm 1285.";
  await page.locator("#admin-post-title").fill(pubTitle);
  await page.locator("#admin-post-content").fill(pubBody);
  await page.locator("#admin-publish-btn").click();
  await expect(page.locator("#admin-publish-badge")).toHaveText("Đã xuất bản bài viết demo");

  await page.locator("#admin-post-title").fill("Nháp sửa sau khi xuất bản");
  await page.locator("#admin-save-draft-btn").click();

  await page.locator("#admin-view-link").click();
  await expect(page.locator("#detail-demo-badge")).toHaveText("Bài viết demo");
  await expect(page.locator(".vk-detail-draft-notice")).toHaveCount(0);
  await expect(page.locator("#detail-title")).toHaveText(pubTitle);
  await expect(page.locator("#detail-content")).toContainText("Thể hiện khí thế đồng lòng năm 1285.");

  // 3. Gỡ xuất bản -> trang sự kiện trở về JSON gốc
  await page.goto("/admin");
  await page.locator("#admin-unpublish-btn").click();
  await expect(page.locator("#admin-publish-badge")).toHaveText("Đang hiển thị JSON gốc");

  await page.locator("#admin-view-link").click();
  await expect(page.locator("#detail-title")).toHaveText(DEMO_EVENT_ORIGINAL_TITLE);
  await expect(page.locator("#detail-demo-badge")).toHaveCount(0);

  // 4. Mobile 360px trên /admin không tràn ngang
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/admin");
  await expect(page.locator("#admin-editor-form")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
