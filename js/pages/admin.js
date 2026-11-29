import { loadContent } from "../core/content-loader.js";
import { detailPath, indexDetailPaths, loadSlugIndex } from "../core/detail-routes.js";
import {
  DEMO_ADMIN_EVENT_ID,
  getDemoDraft,
  getDemoPublished,
  publishDemoPost,
  saveDemoDraft,
  unpublishDemoPost,
} from "../core/demo-posts.js";

const eventNameEl = document.getElementById("admin-form-title");
const eventSummaryEl = document.getElementById("admin-event-summary");
const draftBadgeEl = document.getElementById("admin-draft-badge");
const publishBadgeEl = document.getElementById("admin-publish-badge");
const titleInput = document.getElementById("admin-post-title");
const contentInput = document.getElementById("admin-post-content");
const saveDraftBtn = document.getElementById("admin-save-draft-btn");
const publishBtn = document.getElementById("admin-publish-btn");
const unpublishBtn = document.getElementById("admin-unpublish-btn");
const viewLinkEl = document.getElementById("admin-view-link");
const feedbackEl = document.getElementById("admin-feedback");

function showFeedback(message, isError = false) {
  if (!message) {
    feedbackEl.hidden = true;
    feedbackEl.textContent = "";
    feedbackEl.classList.remove("is-error", "is-success");
    return;
  }
  feedbackEl.hidden = false;
  feedbackEl.textContent = message;
  feedbackEl.classList.toggle("is-error", isError);
  feedbackEl.classList.toggle("is-success", !isError);
}

function updateBadges() {
  const draft = getDemoDraft(DEMO_ADMIN_EVENT_ID);
  const published = getDemoPublished(DEMO_ADMIN_EVENT_ID);

  draftBadgeEl.textContent = draft ? "Đã có bản nháp cục bộ" : "Chưa có bản nháp";
  draftBadgeEl.classList.toggle("is-draft", Boolean(draft));

  publishBadgeEl.textContent = published
    ? "Đã xuất bản bài viết demo"
    : "Đang hiển thị JSON gốc";
  publishBadgeEl.classList.toggle("is-published", Boolean(published));
  unpublishBtn.disabled = !published;
}

function readFormValues() {
  return {
    title: titleInput.value.trim(),
    content: contentInput.value.trim(),
  };
}

function validateForm({ title, content }) {
  if (!title) {
    showFeedback("Vui lòng nhập tiêu đề bài viết.", true);
    titleInput.focus();
    return false;
  }
  if (!content) {
    showFeedback("Vui lòng nhập nội dung bài viết.", true);
    contentInput.focus();
    return false;
  }
  return true;
}

function initAdmin() {
  const defaultTitle = "Hội nghị Diên Hồng (trước kháng chiến 1285)";
  eventNameEl.textContent = `${defaultTitle} (${DEMO_ADMIN_EVENT_ID})`;
  const draft = getDemoDraft(DEMO_ADMIN_EVENT_ID);
  const published = getDemoPublished(DEMO_ADMIN_EVENT_ID);
  const saved = draft || published;
  titleInput.value = saved?.title ?? defaultTitle;
  contentInput.value = saved?.content ?? "";
  let formTouched = Boolean(saved);
  const markTouched = () => { formTouched = true; };
  titleInput.addEventListener("input", markTouched);
  contentInput.addEventListener("input", markTouched);

  updateBadges();

  saveDraftBtn.addEventListener("click", () => {
    const values = readFormValues();
    if (!validateForm(values)) return;
    const result = saveDemoDraft(DEMO_ADMIN_EVENT_ID, values);
    if (!result.ok) {
      showFeedback(result.error, true);
      return;
    }
    updateBadges();
    showFeedback("Đã lưu bản nháp trên trình duyệt này (chưa thay đổi bản đã xuất bản).");
  });

  publishBtn.addEventListener("click", () => {
    const values = readFormValues();
    if (!validateForm(values)) return;
    const result = publishDemoPost(DEMO_ADMIN_EVENT_ID, values);
    if (!result.ok) {
      showFeedback(result.error, true);
      return;
    }
    updateBadges();
    showFeedback("Đã xuất bản bài viết demo. Bạn có thể nhấn “Xem bài” để kiểm tra.");
  });

  unpublishBtn.addEventListener("click", () => {
    const result = unpublishDemoPost(DEMO_ADMIN_EVENT_ID);
    if (!result.ok) {
      showFeedback(result.error, true);
      return;
    }
    updateBadges();
    showFeedback("Đã gỡ bản xuất bản demo. Trang sự kiện đã trở về nội dung JSON gốc.");
  });

  loadContent(DEMO_ADMIN_EVENT_ID).then(entity => {
    const title = entity.title || defaultTitle;
    const summary = entity.summary || "";
    eventNameEl.textContent = `${title} (${DEMO_ADMIN_EVENT_ID})`;
    eventSummaryEl.textContent = summary;
    if (!formTouched) {
      titleInput.value = title;
      contentInput.value = summary
        ? `${summary}\n\nTriều Trần triệu tập các phụ lão cả nước về kinh đô Thăng Long trước cuộc kháng chiến chống quân Nguyên lần thứ hai năm 1285, thể hiện sự đồng lòng giữa triều đình và dân chúng trước nguy cơ ngoại xâm.`
        : "";
    }
  }).catch(() => {
    if (!formTouched) showFeedback("Không tải được JSON sự kiện gốc, dùng thông tin dự phòng.", true);
  });

  loadSlugIndex().then(slugIndex => {
    const resolvedUrl = detailPath(DEMO_ADMIN_EVENT_ID, indexDetailPaths(slugIndex));
    if (resolvedUrl && !resolvedUrl.startsWith("/pages/detail")) viewLinkEl.href = resolvedUrl;
  }).catch(() => {});
}

initAdmin();
