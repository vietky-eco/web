import { loadCatalog } from "../core/catalog-loader.js";
import { detailPath, indexDetailPaths, loadSlugIndex } from "../core/detail-routes.js";
import { groupExploreRecords } from "../features/explore-routes.js";

const periodContainer = document.getElementById("explore-periods");
const topicContainer = document.getElementById("explore-topics");

function showMessage(container, text) {
  const message = document.createElement("p");
  message.className = "explore-message";
  message.textContent = text;
  container.replaceChildren(message);
}

function renderGroups(container, groups, paths) {
  if (!groups.length) {
    showMessage(container, "Nội dung đang được biên tập. Mời bạn quay lại sau.");
    return;
  }
  container.replaceChildren(...groups.map(group => {
    const section = document.createElement("section");
    section.className = "explore-group";
    const heading = document.createElement("h3");
    heading.textContent = group.title;
    const list = document.createElement("ul");
    group.items.forEach(item => {
      const row = document.createElement("li");
      const link = document.createElement("a");
      link.href = detailPath(item.id, paths);
      const title = document.createElement("strong");
      title.textContent = item.title;
      const summary = document.createElement("span");
      summary.textContent = item.summary;
      link.append(title, summary);
      row.append(link);
      list.append(row);
    });
    section.append(heading, list);
    return section;
  }));
}

async function initExplore() {
  try {
    const [catalog, index] = await Promise.all([loadCatalog(), loadSlugIndex().catch(() => ({}))]);
    const url = new URL(window.location.href);
    const preview = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) && url.searchParams.get("preview") === "1";
    const records = catalog.filter(item => item.status === "published" || preview);
    const { periods, topics } = groupExploreRecords(records);
    const paths = indexDetailPaths(index);
    renderGroups(periodContainer, periods, paths);
    renderGroups(topicContainer, topics, paths);
  } catch {
    const message = "Không tải được nội dung. Vui lòng tải lại trang để thử lại.";
    showMessage(periodContainer, message);
    showMessage(topicContainer, message);
  }
}

initExplore();
