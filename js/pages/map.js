import { loadCatalog } from "../core/catalog-loader.js";
import { detailPath, indexDetailPaths, loadSlugIndex } from "../core/detail-routes.js";
import { getPlaceNodes } from "../features/map-explorer.js";

const status = document.getElementById("map-status");
const content = document.getElementById("map-content");
const select = document.getElementById("map-place-select");
const diagram = document.getElementById("map-diagram");
const details = document.getElementById("map-details");
const coordinateStatus = document.getElementById("map-coordinate-status");
const svgNamespace = "http://www.w3.org/2000/svg";

function svgElement(name, attributes = {}) {
  const element = document.createElementNS(svgNamespace, name);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  return element;
}

function renderPlaces(places, references, paths, coordinatesAvailable) {
  const nodes = getPlaceNodes(places, references);
  diagram.replaceChildren();
  select.replaceChildren();
  diagram.toggleAttribute("hidden", !coordinatesAvailable || !nodes.length);
  coordinateStatus.hidden = coordinatesAvailable && nodes.length > 0;
  coordinateStatus.textContent = coordinatesAvailable
    ? "Chưa có điểm tọa độ được đối chiếu trong vùng hiển thị. Bạn vẫn có thể chọn địa danh ở danh sách."
    : "Không tải được tọa độ. Bạn vẫn có thể chọn và đọc các địa danh trong danh sách.";
  const grid = svgElement("g", { "aria-hidden": "true", class: "map-grid" });
  [["105,4°Đ", 70, 410], ["106,05°Đ", 620, 410], ["21,2°B", 10, 45], ["19,9°B", 10, 390]].forEach(([label, x, y]) => {
    const mark = svgElement("text", { x, y });
    mark.textContent = label;
    grid.append(mark);
  });
  grid.append(svgElement("rect", { x: 70, y: 40, width: 550, height: 350 }));
  diagram.append(grid);
  places.forEach(place => {
    const option = document.createElement("option");
    option.value = place.id;
    option.textContent = place.title;
    select.append(option);
  });
  nodes.forEach(place => {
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
    const place = places.find(item => item.id === id);
    const reference = nodes.find(item => item.id === id)?.reference;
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
    const location = document.createElement("p");
    if (reference) {
      location.textContent = `Điểm đại diện: ${reference.name} · ${reference.coordinateText}. `;
      const source = document.createElement("a");
      try {
        const url = new URL(reference.source);
        if (["http:", "https:"].includes(url.protocol) && !url.username && !url.password) {
          source.href = url.href;
          source.textContent = "Nguồn tọa độ";
          source.target = "_blank";
          source.rel = "noopener noreferrer";
          location.append(source);
        }
      } catch { /* Không hiển thị liên kết khi nguồn không hợp lệ. */ }
    } else location.textContent = coordinatesAvailable
      ? "Chưa có tọa độ đại diện được đối chiếu; địa danh này chưa được đặt trên bản đồ."
      : "Không thể xác định tọa độ vì dữ liệu chưa tải được.";
    details.replaceChildren(title, summary, location, link);
  }
  select.addEventListener("change", () => update(select.value));
  update(places[0].id);
}

async function initMap() {
  try {
    const [catalog, index, references] = await Promise.all([
      loadCatalog(),
      loadSlugIndex().catch(() => ({})),
      fetch(new URL("../../data/map/coordinate-references.json", import.meta.url))
        .then(response => {
          if (!response.ok) throw new Error("Không tải được nguồn tọa độ.");
          return response.json();
        })
        .then(data => {
          if (!Array.isArray(data.points)) throw new Error("Dữ liệu tọa độ không hợp lệ.");
          return data.points;
        }).catch(() => null),
    ]);
    const url = new URL(window.location.href);
    const preview = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) && url.searchParams.get("preview") === "1";
    const places = catalog.filter(item => item.type === "place" && (item.status === "published" || preview));
    if (!places.length) { status.textContent = "Địa danh đang được biên tập. Mời bạn quay lại sau."; return; }
    renderPlaces(places, references ?? [], indexDetailPaths(index), references !== null);
    status.hidden = true;
    content.hidden = false;
  } catch {
    status.textContent = "Không tải được địa danh. Vui lòng tải lại trang để thử lại.";
  }
}
initMap();
