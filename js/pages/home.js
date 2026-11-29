import { loadCatalog } from "../core/catalog-loader.js";
import { detailPath, indexDetailPaths, loadSlugIndex } from "../core/detail-routes.js";

const featured = document.getElementById("home-featured");
const timeline = document.getElementById("home-timeline-items");
const preferredIds = ["evt0001", "evt0003", "evt0010", "evt0015", "evt0009"];

function message(container, text) {
  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  container.replaceChildren(paragraph);
}

function linkFor(item, paths) {
  return detailPath(item.id, paths);
}

async function renderHome() {
  try {
    const [catalog, index] = await Promise.all([loadCatalog(), loadSlugIndex().catch(() => ({}))]);
    const url = new URL(window.location.href);
    const preview = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) && url.searchParams.get("preview") === "1";
    const events = catalog.filter(item => item.type === "event" && (item.status === "published" || preview));
    const preferred = preferredIds.map(id => events.find(item => item.id === id)).filter(Boolean);
    const selected = [...preferred, ...events.filter(item => !preferredIds.includes(item.id))].slice(0, 5);
    if (!selected.length) {
      message(featured, "Các câu chuyện đang được biên tập. Mời bạn quay lại sau.");
      message(timeline, "Chưa có mốc lịch sử được công bố.");
      return;
    }
    const paths = indexDetailPaths(index);
    featured.replaceChildren(...selected.slice(0, 3).map(item => {
      const card = document.createElement("a");
      card.className = "home-card";
      card.href = linkFor(item, paths);
      const year = document.createElement("span");
      year.className = "home-card-year";
      year.textContent = item.time?.label || "Mốc lịch sử";
      const title = document.createElement("h3");
      title.textContent = item.title;
      const summary = document.createElement("p");
      summary.textContent = item.summary;
      const more = document.createElement("span");
      more.className = "home-card-more";
      more.textContent = "Đọc câu chuyện →";
      card.append(year, title, summary, more);
      return card;
    }));
    timeline.replaceChildren(...selected.filter(item => item.year !== null).sort((a, b) => a.year - b.year).map(item => {
      const link = document.createElement("a");
      link.className = "home-timeline-item";
      link.href = linkFor(item, paths);
      const year = document.createElement("strong");
      year.textContent = item.time?.label || String(item.year);
      const title = document.createElement("span");
      title.textContent = item.title;
      link.append(year, title);
      return link;
    }));
    if (!timeline.children.length) message(timeline, "Chưa có mốc lịch sử có niên đại.");
  } catch {
    message(featured, "Không thể tải câu chuyện lúc này. Vui lòng tải lại trang để thử lại.");
    message(timeline, "Không thể tải các mốc lịch sử lúc này.");
  }
}

const searchStatus = document.getElementById("home-search-status");
const headerHost = document.getElementById("site-header");
let pendingQuery = null;
let readinessTimer;

function openSearch(query) {
  const form = document.getElementById("vk-search-form");
  const input = document.getElementById("vk-search-input");
  if (headerHost?.dataset.searchReady === "ready" && form && input) {
    clearTimeout(readinessTimer);
    pendingQuery = null;
    searchStatus.textContent = "";
    input.value = query.trim();
    form.requestSubmit();
    return;
  }
  if (headerHost?.dataset.searchReady === "error" || !headerHost) {
    searchStatus.textContent = "Không tải được tìm kiếm. Vui lòng tải lại trang để thử lại.";
    return;
  }
  pendingQuery = query;
  searchStatus.textContent = "Đang chuẩn bị tìm kiếm…";
  clearTimeout(readinessTimer);
  readinessTimer = setTimeout(() => {
    pendingQuery = null;
    searchStatus.textContent = "Tìm kiếm tải quá lâu. Vui lòng tải lại trang để thử lại.";
  }, 15000);
}

document.addEventListener("vk:header-ready", event => {
  if (pendingQuery === null) return;
  if (event.detail?.ready) openSearch(pendingQuery);
  else {
    clearTimeout(readinessTimer);
    pendingQuery = null;
    searchStatus.textContent = "Không tải được tìm kiếm. Vui lòng tải lại trang để thử lại.";
  }
});

document.getElementById("home-search").addEventListener("submit", event => {
  event.preventDefault();
  openSearch(document.getElementById("home-query").value);
});
document.querySelectorAll("[data-home-query]").forEach(button => {
  button.addEventListener("click", () => openSearch(button.dataset.homeQuery));
});
renderHome();
