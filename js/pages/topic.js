import { loadCatalog } from "../core/catalog-loader.js";
import { detailPath, indexDetailPaths, loadSlugIndex } from "../core/detail-routes.js";

const section = document.querySelector("[data-topic-category]");
const list = section.querySelector("[data-topic-articles]");
const topicStatus = document.querySelector("[data-topic-status]");

async function renderTopics() {
  try {
    const [catalog, index] = await Promise.all([loadCatalog(), loadSlugIndex().catch(() => ({}))]);
    const paths = indexDetailPaths(index);
    const url = new URL(window.location.href);
    const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    const preview = isLocal && url.searchParams.get("preview") === "1";
    const entries = catalog.filter(item => item.type === "culture" &&
      item.categoryId === section.dataset.topicCategory && item.articleId &&
      (item.status === "published" || preview));
    list.replaceChildren();
    if (topicStatus) {
      const published = entries.some(item => item.status === "published");
      topicStatus.textContent = published ? "Đã có bài viết" : (preview && entries.length ? "Bản xem trước" : "Đang biên soạn");
    }
    if (!entries.length) {
      const message = document.createElement("p");
      message.textContent = "Các bài viết cho chuyên mục đang được biên soạn.";
      list.append(message);
      if (isLocal && !preview) {
        const link = document.createElement("a");
        url.searchParams.set("preview", "1");
        link.href = url.href;
        link.textContent = "Xem bản thảo trên máy này";
        list.append(link);
      }
      return;
    }
    for (const item of entries) {
      const link = document.createElement("a");
      link.className = "vk-topic-link";
      const articleURL = new URL(detailPath(item.id, paths), location.href);
      if (preview) articleURL.searchParams.set("preview", "1");
      link.href = articleURL.href;
      const copy = document.createElement("span");
      const title = document.createElement("strong");
      title.textContent = item.title;
      const summary = document.createElement("small");
      summary.textContent = item.summary;
      copy.append(title, summary);
      if (item.status !== "published") {
        const status = document.createElement("small");
        status.className = "vk-topic-status";
        status.textContent = "Bản thảo · đang chờ rà soát";
        copy.append(status);
      }
      const arrow = document.createElement("span");
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "→";
      link.append(copy, arrow);
      list.append(link);
    }
  } catch {
    if (topicStatus) topicStatus.textContent = "Chưa tải được nội dung";
    list.textContent = "Không tải được bài viết. Vui lòng tải lại trang để thử lại.";
  }
}

renderTopics();
