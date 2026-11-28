import { loadCatalog } from "../core/catalog-loader.js";
import { detailPath, indexDetailPaths, loadSlugIndex } from "../core/detail-routes.js";
import { getPlaceNodes } from "../features/map-explorer.js";

const status = document.getElementById("map-status");
const content = document.getElementById("map-content");
const select = document.getElementById("map-place-select");
const diagram = document.getElementById("map-diagram");
const details = document.getElementById("map-details");
const svgNamespace = "http://www.w3.org/2000/svg";

function svgElement(name, attributes = {}) {
  const element = document.createElementNS(svgNamespace, name);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  return element;
}

function renderPlaces(places, paths) {
  const nodes = getPlaceNodes(places);
  const rows = Math.ceil(nodes.length / 3);
  diagram.setAttribute("viewBox", `0 0 720 ${Math.max(220, rows * 135 + 10)}`);
  nodes.forEach(place => {
    const option = document.createElement("option");
    option.value = place.id;
    option.textContent = place.title;
    select.append(option);
    const marker = svgElement("g", { role: "button", tabindex: "0", "aria-label": place.title, "data-id": place.id });
    const circle = svgElement("circle", { cx: place.x, cy: place.y, r: 10 });
    const text = svgElement("text", { x: place.x, y: place.y + 35, "text-anchor": "middle" });
    text.textContent = place.title;
    marker.append(circle, text);
    marker.addEventListener("click", () => update(place.id));
    marker.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") { event.preventDefault(); update(place.id); }
    });
    diagram.append(marker);
  });

  function update(id) {
    const place = nodes.find(item => item.id === id);
    if (!place) return;
    select.value = id;
    diagram.querySelectorAll("[data-id]").forEach(marker => marker.setAttribute("aria-pressed", String(marker.dataset.id === id)));
    const title = document.createElement("h3");
    title.textContent = place.title;
    const summary = document.createElement("p");
    summary.textContent = place.summary;
    const link = document.createElement("a");
    link.href = detailPath(place.id, paths);
    link.textContent = "Đọc chi tiết →";
    details.replaceChildren(title, summary, link);
  }
  select.addEventListener("change", () => update(select.value));
  update(nodes[0].id);
}

async function initMap() {
  try {
    const [catalog, index] = await Promise.all([loadCatalog(), loadSlugIndex().catch(() => ({}))]);
    const url = new URL(window.location.href);
    const preview = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) && url.searchParams.get("preview") === "1";
    const places = catalog.filter(item => item.type === "place" && (item.status === "published" || preview));
    if (!places.length) { status.textContent = "Địa danh đang được biên tập. Mời bạn quay lại sau."; return; }
    renderPlaces(places, indexDetailPaths(index));
    status.hidden = true;
    content.hidden = false;
  } catch {
    status.textContent = "Không tải được địa danh. Vui lòng tải lại trang để thử lại.";
  }
}
initMap();
