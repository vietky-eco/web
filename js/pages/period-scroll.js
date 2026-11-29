import { loadCatalog } from "../core/catalog-loader.js";
import { loadContent } from "../core/content-loader.js";
import { indexDetailPaths, loadSlugIndex } from "../core/detail-routes.js";
import { sortEvents, renderTimeline } from "../features/timeline.js";

const $ = selector => document.querySelector(selector);
const list = $("#timeline");
const count = $("#event-count");
const rail = $(".periods");
const dots = $(".dots");
const slots = 4;
const canPreview = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) ||
  /^vietky-[a-z0-9-]+\.vercel\.app$/.test(location.hostname);
const params = new URLSearchParams(location.search);
const preview = canPreview && params.get("preview") !== "0";
const visible = record => preview || record.status === "published";
const previewCoverIds = new Map([["evt0009", "img0057"]]);
let periods = [];
let placesById = new Map();
let imagesById = new Map();
let pathsById = new Map();
let events = [];
let current = 0;
let firstVisible = 0;

function periodLabel(title) {
  const match = title.match(/^(.*?)\s*\(([^()]*)\)$/);
  return { name: match?.[1] || title, dates: match?.[2] || "" };
}

function renderOverview(period) {
  const { name, dates } = periodLabel(period.title);
  $("#period-name").textContent = name;
  $("#period-dates").textContent = dates;
  $("#period-dates").hidden = !dates;
  const summary = period.summary?.trim() || "";
  $("#period-summary").textContent = summary;
  $("#period-summary").hidden = !summary;

  const capitals = [];
  for (const { placeId, context } of period.capitals || []) {
    const place = placesById.get(placeId);
    if (!place) continue;
    const entry = document.createElement("span");
    entry.textContent = place.title;
    if (context) {
      const note = document.createElement("small");
      note.textContent = " (" + context + ")";
      entry.append(note);
    }
    capitals.push(entry);
  }
  $("#period-capital").replaceChildren(...capitals);
  $(".timeline-page-capital").hidden = !capitals.length;
  $(".timeline-page-chapter-copy").hidden = !summary && !capitals.length;
  $(".timeline-page-overview").hidden = false;
}

function select(index) {
  current = (index + periods.length) % periods.length;
  const period = periods[current];
  firstVisible = Math.min(current, Math.max(firstVisible, current - slots + 1));
  const buttons = periods.slice(firstVisible, firstVisible + slots).map((record, offset) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "period";
    button.dataset.index = firstVisible + offset;
    button.setAttribute("aria-pressed", String(record.id === period.id));
    const name = document.createElement("strong");
    const dates = document.createElement("span");
    const label = periodLabel(record.title);
    name.textContent = label.name;
    dates.textContent = label.dates;
    button.append(name, dates);
    return button;
  });
  const hadFocus = rail.contains(document.activeElement);
  rail.replaceChildren(...buttons);
  $(".composition").dataset.selected = current - firstVisible;
  if (hadFocus) buttons[current - firstVisible].focus({preventScroll:true});
  [...dots.children].forEach((dot, i) => dot.classList.toggle("current", i === current));
  const inPeriod = events.filter(event => event.periodIds?.includes(period.id));
  renderOverview(period);
  $(".timeline-page-events-empty").hidden = inPeriod.length > 0;
  if (inPeriod.length) {
    renderTimeline(list, inPeriod, imagesById, pathsById);
  } else {
    list.replaceChildren();
    list.hidden = true;
    list.dataset.timelineState = "empty";
  }
  count.textContent = inPeriod.length + " sự kiện";
}

async function init() {
  try {
    const [rawCatalog, slugIndex] = await Promise.all([
      loadCatalog(),
      loadSlugIndex().catch(() => ({})),
    ]);
    pathsById = indexDetailPaths(slugIndex);
    const catalog = rawCatalog.filter(visible);
    placesById = new Map(catalog.filter(record => record.type === "place").map(place => [place.id, place]));
    const periodIds = catalog.filter(r => r.type === "period").map(r => r.id);
    const loadedPeriods = await Promise.all(periodIds.map(id => loadContent(id).catch(() => null)));
    let missing = loadedPeriods.filter(period => !period || period.type !== "period" ||
      typeof period.title !== "string" || !period.title.trim()).length;
    periods = loadedPeriods.filter(period => period && period.type === "period" &&
      typeof period.title === "string" && period.title.trim() && visible(period))
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
    const warning = $("#timeline-warning");
    function showWarning() {
      warning.hidden = false;
      warning.querySelector("p").textContent = `Một số dữ liệu (${missing}) chưa tải được hoặc không hợp lệ; dòng thời gian có thể chưa đầy đủ.`;
    }
    if (!periods.length) {
      count.textContent = missing ? "Không tải được thông tin thời kỳ." : "Chưa có thời kỳ được công bố.";
      if (missing) showWarning();
      return;
    }
    const loadedEvents = await Promise.all(
      catalog.filter(record => record.type === "event").map(record => loadContent(record.id).catch(() => null))
    );
    const validEvents = [];
    for (const event of loadedEvents) {
      if (!event || event.type !== "event" || typeof event.title !== "string" || !event.title.trim()) {
        missing++;
        continue;
      }
      if (!visible(event)) continue;
      // Không xác định được năm là một trạng thái dữ liệu, không phải lỗi tải.
      if (event.time?.sortYear == null) continue;
      if (!Number.isInteger(event.time.sortYear) || typeof event.time.label !== "string" ||
          !event.time.label.trim() || !Array.isArray(event.periodIds) ||
          (event.summary !== undefined && typeof event.summary !== "string") ||
          (event.time.order !== undefined && (!Number.isInteger(event.time.order) || event.time.order < 0))) {
        missing++;
        continue;
      }
      validEvents.push(event);
    }
    if (missing) showWarning();
    // Giữ dữ liệu chưa xác định năm ngoài trục, không suy ra năm từ tiêu đề.
    events = sortEvents(validEvents);
    const imageIds = new Set(events.map(event => event.coverImageId).filter(Boolean));
    if (preview) {
      for (const event of events) {
        const imageId = previewCoverIds.get(event.id);
        if (imageId) imageIds.add(imageId);
      }
    }
    const loadedImages = await Promise.all(
      [...imageIds].map(async id => [id, await loadContent(id).catch(() => null)]),
    );
    imagesById = new Map(loadedImages.filter(([, img]) => Boolean(img?.path) && visible(img)));
    if (preview) {
      events = events.map(event => {
        const coverImageId = previewCoverIds.get(event.id);
        return imagesById.has(coverImageId) ? { ...event, coverImageId } : event;
      });
    }
    if (periods.length > slots) {
      for (const period of periods) {
        const dot = document.createElement("span");
        dot.className = "dot";
        dot.dataset.period = period.id;
        dots.append(dot);
      }
      dots.hidden = false;
    }
    $(".previous").hidden = $(".next").hidden = periods.length === 1;
    $(".period-scroll").hidden = false;
    const requestedPeriod = periods.findIndex(period => period.id === params.get("period"));
    const defaultPeriod = periods.findIndex(period => period.id === "per0004");
    select(requestedPeriod >= 0 ? requestedPeriod : Math.max(0, defaultPeriod));
  } catch {
    count.textContent = "Không thể tải dòng thời gian. Vui lòng tải lại trang.";
  }
}
rail.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (button) select(Number(button.dataset.index));
});
rail.addEventListener("keydown", event => {
  const from = Number(event.target.closest("button")?.dataset.index);
  const target = {ArrowLeft:from-1, ArrowRight:from+1, Home:0, End:periods.length-1}[event.key];
  if (target !== undefined) { event.preventDefault(); select(target); }
});
$(".previous").addEventListener("click", () => select(current-1));
$(".next").addEventListener("click", () => select(current+1));
$("#timeline-retry").addEventListener("click", () => location.reload());
list.addEventListener("click", event => {
  const card = event.target.closest("details");
  if (card && !event.target.closest("summary, a")) card.querySelector("summary").click();
});
init();
