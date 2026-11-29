import { expect, test } from "@playwright/test";

const quiz = {
  id: "test-quiz", title: "Bộ câu hỏi mẫu", status: "published", questions: [
    { id: "q1", question: "Quốc hiệu năm 968?", options: ["Đại Cồ Việt", "Đại Nam"], correctIndex: 0, explanation: "Quốc hiệu là Đại Cồ Việt.", entityId: "evt0001", sourceIds: ["src0001"] },
    { id: "q2", question: "Dời đô năm nào?", options: ["968", "1010"], correctIndex: 1, explanation: "Dời đô năm 1010.", entityId: "evt0010", sourceIds: ["src0004"] },
  ],
};

test("trả lời, xem lời giải, ôn lại và chơi lại bằng bàn phím", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/data/quiz/history.json", route => route.fulfill({ json: quiz }));
  await page.goto("/trac-nghiem");
  await expect(page.getByRole("group", { name: "Quốc hiệu năm 968?" })).toBeVisible();
  await page.getByRole("radio", { name: "Đại Nam" }).check();
  await page.getByRole("button", { name: "Kiểm tra đáp án" }).click();
  await expect(page.getByRole("heading", { name: "Chưa đúng" })).toBeFocused();
  await expect(page.locator(".quiz-feedback")).toContainText("Đáp án đúng: Đại Cồ Việt");
  await page.getByRole("button", { name: "Câu tiếp theo" }).click();
  await expect(page.getByText("Dời đô năm nào?", { exact: true })).toBeFocused();
  await page.getByRole("radio", { name: "1010" }).check();
  await page.getByRole("button", { name: "Kiểm tra đáp án" }).click();
  await expect(page.getByRole("heading", { name: "Chính xác" })).toBeFocused();
  await page.getByRole("button", { name: "Xem kết quả" }).click();
  await expect(page.getByRole("heading", { name: "Bạn đã hoàn thành!" })).toBeFocused();
  await expect(page.locator(".quiz-result")).toHaveText("1 / 2 câu trả lời đúng");
  await expect(page.locator(".quiz-review-item")).toHaveCount(2);
  await expect(page.locator(".quiz-review-item").first()).toContainText("Bạn chọn: Đại Nam");
  await expect(page.locator(".quiz-review-item").first()).toContainText("Đáp án đúng: Đại Cồ Việt");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("button", { name: "Chơi lại" }).click();
  await expect(page.getByText("Quốc hiệu năm 968?", { exact: true })).toBeFocused();
  await expect(page.locator(".quiz-review-item")).toHaveCount(0);
});

test("bản thảo chỉ được mở bằng xem thử trên localhost", async ({ page }) => {
  await page.route("**/data/quiz/history.json", route => route.fulfill({ json: { ...quiz, status: "draft" } }));
  await page.goto("/trac-nghiem");
  await expect(page.locator("#quiz-status")).toContainText("đang được biên tập");
  await expect(page.locator("#quiz-app")).toBeHidden();
  await page.getByRole("link", { name: "Xem bản thảo trên máy này" }).click();
  await expect(page.locator("#quiz-draft-notice")).toBeVisible();
  await expect(page.locator("#quiz-app")).toBeVisible();
});

test("câu hỏi công khai không hiển thị nguồn nháp hoặc đường dẫn không an toàn", async ({ page }) => {
  await page.route("**/data/quiz/history.json", route => route.fulfill({ json: quiz }));
  await page.route("**/data/src/src0001.json", route => route.fulfill({ json: { id: "src0001", title: "Nguồn bản thảo", status: "draft", url: "https://example.org" } }));
  await page.goto("/trac-nghiem");
  await page.getByRole("radio", { name: "Đại Cồ Việt" }).check();
  const loaded = page.waitForResponse("**/data/src/src0001.json");
  await page.getByRole("button", { name: "Kiểm tra đáp án" }).click();
  await loaded;
  await expect(page.locator(".quiz-feedback")).not.toContainText("Nguồn bản thảo");
});

test("nguồn công khai với URL chứa thông tin đăng nhập không được liên kết", async ({ page }) => {
  await page.route("**/data/quiz/history.json", route => route.fulfill({ json: quiz }));
  await page.route("**/data/src/src0001.json", route => route.fulfill({ json: { id: "src0001", title: "Nguồn không an toàn", status: "published", url: "https://user:pass@example.org" } }));
  await page.goto("/trac-nghiem");
  await page.getByRole("radio", { name: "Đại Cồ Việt" }).check();
  const loaded = page.waitForResponse("**/data/src/src0001.json");
  await page.getByRole("button", { name: "Kiểm tra đáp án" }).click();
  await loaded;
  await expect(page.locator(".quiz-feedback")).not.toContainText("Nguồn không an toàn");
});
