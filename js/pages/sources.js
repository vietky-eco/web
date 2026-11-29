import { normalizeSearchText } from "../features/search.js";

const input = document.getElementById("source-query");
const list = document.getElementById("source-list");
const status = document.getElementById("source-status");
let sources = [];

function sourceLink(url) {
  try {
    const parsed = new URL(url);
    return ["http:", "https:"].includes(parsed.protocol) && !parsed.username && !parsed.password ? parsed.href : null;
  } catch {
    return null;
  }
}

function render() {
  const words = normalizeSearchText(input.value).split(" ").filter(Boolean);
  const matches = sources.filter(source => {
    const text = normalizeSearchText([source.title, source.author, source.publisher, source.citation].filter(Boolean).join(" "));
    return words.every(word => text.includes(word));
  });
  list.replaceChildren();
  status.textContent = matches.length
    ? `${matches.length} nguồn`
    : (sources.length ? "Không tìm thấy nguồn phù hợp. Hãy thử từ khóa khác." : "Danh mục nguồn đang được biên soạn.");
  for (const source of matches) {
    const item = document.createElement("li");
    const title = document.createElement("h3");
    const url = sourceLink(source.url);
    if (url) {
      const link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = source.title;
      title.append(link);
    } else title.textContent = source.title;
    item.append(title);
    if (source.citation) {
      const citation = document.createElement("p");
      citation.textContent = source.citation;
      item.append(citation);
    }
    if (source.locator) {
      const locator = document.createElement("p");
      locator.textContent = `Vị trí tra cứu: ${source.locator}`;
      item.append(locator);
    }
    if (source.status !== "published") {
      const label = document.createElement("span");
      label.className = "vk-sources-draft";
      label.textContent = "Đang chờ rà soát";
      item.append(label);
    }
    list.append(item);
  }
}

async function init() {
  try {
    const response = await fetch(new URL("../../data/source-index.json", import.meta.url));
    if (!response.ok) throw new Error("Không tải được danh mục.");
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error("Danh mục không hợp lệ.");
    sources = data.filter(source => source && typeof source.title === "string" &&
      ["published", "draft", "review"].includes(source.status));
    input.disabled = false;
    input.addEventListener("input", render);
    render();
  } catch {
    status.textContent = "Không tải được danh mục nguồn. Vui lòng tải lại trang để thử lại.";
  }
}
init();
