import { showDirectoryRecovery, showFeaturedImage } from "../components/directory-recovery.js";
import { loadCatalog } from "../core/catalog-loader.js";
import { loadContent } from "../core/content-loader.js";
import { detailPath, indexDetailPaths, loadSlugIndex } from "../core/detail-routes.js";

const PLACE_KIND_LABELS = {
  all: "Tất cả",
  capital: "Kinh đô",
  river: "Địa danh quân sự",
  heritage: "Di sản văn hóa",
};

const PLACE_META = {
  plc0001: { kind: "capital", imageId: "img0001" },
  plc0002: { kind: "capital", imageId: "img0016" },
  plc0003: { kind: "river", imageId: "img0015" },
  plc0004: { kind: "heritage", imageId: "img0053" },
  plc0005: { kind: "capital", imageId: "img0038", periodLabel: "Khởi dựng năm 1397" },
  plc0006: { kind: "heritage", imageId: "img0039" },
  plc0007: { kind: "heritage", imageId: "img0054" },
  plc0008: { kind: "river", imageId: "img0040" },
  plc0009: { kind: "heritage", imageId: "img0055" },
  plc0010: { kind: "heritage", imageId: "img0056" },
  plc0018: { kind: "river", imageId: "img0041" },
};

const DISPLAY_ORDER = [
  "plc0001",
  "plc0002",
  "plc0003",
  "plc0008",
  "plc0006",
  "plc0004",
  "plc0007",
  "plc0009",
  "plc0010",
  "plc0018",
  "plc0005",
];

const featuredWrap = document.getElementById("place-featured-wrap");
const featuredImg = document.getElementById("featured-place-img");
const featuredKind = document.getElementById("featured-place-kind");
const featuredTitle = document.getElementById("featured-place-title");
const featuredPeriods = document.getElementById("featured-place-periods");
const featuredSummary = document.getElementById("featured-place-summary");
const featuredTags = document.getElementById("featured-place-tags");
const featuredCta = document.getElementById("featured-place-cta");

const kindFiltersEl = document.getElementById("places-kind-filters");
const periodFiltersEl = document.getElementById("places-period-filters");
const searchInput = document.getElementById("places-filter-input");
const countLabel = document.getElementById("places-count");
const gridEl = document.getElementById("places-grid");
const emptyEl = document.getElementById("places-empty");
const resetBtn = document.getElementById("places-reset-btn");

let periods = [];
let periodById = new Map();
let places = [];
let pathsById = new Map();

let activeKind = "all";
let activePeriod = "all";
let query = "";

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function splitPeriodTitle(title) {
  const match = title.match(/^(.*?)\s*\(([^()]*)\)$/);
  return { name: match?.[1] || title, dates: match?.[2] || "" };
}

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function formatPeriods(periodIds = []) {
  return periodIds
    .map(id => periodById.get(id)?.title)
    .filter(Boolean)
    .map(title => splitPeriodTitle(title).name)
    .join(" · ");
}

function renderFeatured(place) {
  if (!place) {
    featuredWrap.hidden = true;
    return;
  }
  featuredWrap.hidden = false;
  const meta = PLACE_META[place.id];
  showFeaturedImage(featuredImg, place.image, place.title);
  featuredKind.textContent = PLACE_KIND_LABELS[meta?.kind] ?? "Địa danh lịch sử";
  featuredTitle.textContent = place.title;
  featuredPeriods.textContent = meta?.periodLabel ?? formatPeriods(place.periodIds);
  featuredSummary.textContent = place.summary || "";
  featuredCta.href = detailPath(place.id, pathsById);

  const tags = (place.related ?? []).slice(0, 3);
  featuredTags.replaceChildren(
    ...tags.map(item => createEl("li", "vk-place-tag", item.label)),
  );
  featuredTags.hidden = tags.length === 0;
}

function buildFilterButtons() {
  const kindCounts = {
    all: places.length,
    capital: places.filter(p => PLACE_META[p.id]?.kind === "capital").length,
    river: places.filter(p => PLACE_META[p.id]?.kind === "river").length,
    heritage: places.filter(p => PLACE_META[p.id]?.kind === "heritage").length,
  };
  for (const btn of kindFiltersEl.querySelectorAll(".vk-places-filter")) {
    const kind = btn.dataset.kind;
    const baseLabel = PLACE_KIND_LABELS[kind];
    btn.textContent = `${baseLabel} (${kindCounts[kind] ?? 0})`;
  }

  const allEraBtn = periodFiltersEl.querySelector('[data-period="all"]');
  const eraBtns = periods.map(period => {
    const { name } = splitPeriodTitle(period.title);
    const btn = createEl("button", "vk-places-filter vk-places-filter--era", name);
    btn.type = "button";
    btn.dataset.period = period.id;
    btn.setAttribute("aria-pressed", "false");
    return btn;
  });
  periodFiltersEl.replaceChildren(allEraBtn, ...eraBtns);
}

function buildPlaceCard(place) {
  const meta = PLACE_META[place.id];
  const card = createEl("article", "vk-place-card");

  const media = createEl("figure", "vk-place-card-media");
  if (place.image?.path) {
    const img = createEl("img");
    img.src = `/${place.image.path}`;
    img.alt = place.image.alt || place.title;
    if (place.image.width && place.image.height) {
      img.width = place.image.width;
      img.height = place.image.height;
    }
    img.loading = "eager";
    img.decoding = "async";
    media.append(img);
  }
  media.append(createEl("span", "vk-place-kind-badge", PLACE_KIND_LABELS[meta?.kind] ?? "Địa danh"));

  const body = createEl("div", "vk-place-card-body");
  body.append(createEl("p", "vk-place-card-periods", meta?.periodLabel ?? formatPeriods(place.periodIds)));

  const heading = createEl("h3", "vk-place-card-title");
  const link = createEl("a", "vk-place-card-link", place.title);
  link.href = detailPath(place.id, pathsById);
  heading.append(link);

  const summary = createEl("p", "vk-place-card-summary", place.summary || "");

  const footer = createEl("div", "vk-place-card-footer");
  const eventCount = place.eventIds?.length ?? 0;
  footer.append(
    createEl("span", "vk-place-card-meta", eventCount ? `${eventCount} sự kiện liên quan` : "Địa danh lịch sử"),
    createEl("span", "vk-place-card-cta", "Khám phá →"),
  );

  body.append(heading, summary, footer);
  card.append(media, body);
  return card;
}

function renderPlaces() {
  const filtered = places.filter(place => {
    const meta = PLACE_META[place.id];
    const matchKind = activeKind === "all" || meta?.kind === activeKind;
    if (!matchKind) return false;

    const matchPeriod = activePeriod === "all" || place.periodIds?.includes(activePeriod);
    if (!matchPeriod) return false;

    if (!query) return true;
    const periodLabels = (place.periodIds ?? []).map(id => periodById.get(id)?.title ?? "").join(" ");
    const relatedLabels = (place.related ?? []).map(item => item.label).join(" ");
    const haystack = normalizeText(`${place.title} ${place.summary ?? ""} ${periodLabels} ${relatedLabels}`);
    return haystack.includes(query);
  });

  if (!filtered.length) {
    gridEl.replaceChildren();
    gridEl.hidden = true;
    emptyEl.hidden = false;
    renderFeatured(null);
    countLabel.textContent = "0 địa danh phù hợp";
    return;
  }

  gridEl.hidden = false;
  emptyEl.hidden = true;
  renderFeatured(filtered[0]);
  gridEl.replaceChildren(...filtered.map(buildPlaceCard));
  countLabel.textContent = `Hiển thị ${filtered.length} địa danh lịch sử`;
}

async function initPlacesPage() {
  try {
    const [catalog, slugIndex] = await Promise.all([loadCatalog(), loadSlugIndex().catch(() => ({}))]);
    pathsById = indexDetailPaths(slugIndex);

    const periodIds = catalog.filter(entry => entry.type === "period").map(entry => entry.id);
    const placeIds = catalog.filter(entry => entry.type === "place").map(entry => entry.id);

    const [loadedPeriods, loadedPlaces] = await Promise.all([
      Promise.all(periodIds.map(id => loadContent(id).catch(() => null))),
      Promise.all(placeIds.map(id => loadContent(id).catch(() => null))),
    ]);

    periods = loadedPeriods.filter(Boolean).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
    periodById = new Map(periods.map(period => [period.id, period]));

    const orderIndex = new Map(DISPLAY_ORDER.map((id, i) => [id, i]));
    const rawPlaces = loadedPlaces
      .filter(Boolean)
      .sort((a, b) => (orderIndex.get(a.id) ?? 999) - (orderIndex.get(b.id) ?? 999));

    const imgIds = [...new Set(
      rawPlaces.map(place => place.coverImageId ?? PLACE_META[place.id]?.imageId).filter(Boolean),
    )];
    const loadedImgs = await Promise.all(
      imgIds.map(async id => [id, await loadContent(id).catch(() => null)]),
    );
    const imgById = new Map(loadedImgs);

    places = rawPlaces.map(place => ({
      ...place,
      image: imgById.get(place.coverImageId ?? PLACE_META[place.id]?.imageId) ?? null,
    }));

    const missing = loadedPlaces.filter(item => !item).length + loadedPeriods.filter(item => !item).length;
    if (missing) showDirectoryRecovery(countLabel, `Một số tư liệu (${missing}) chưa tải được; danh sách có thể chưa đầy đủ.`);
    buildFilterButtons();
    renderPlaces();
  } catch {
    featuredWrap.hidden = true;
    countLabel.textContent = "Không thể tải danh sách địa danh.";
    showDirectoryRecovery(countLabel, "Vui lòng thử tải lại danh sách.");
  }
}

kindFiltersEl.addEventListener("click", event => {
  const btn = event.target.closest(".vk-places-filter");
  if (!btn) return;
  activeKind = btn.dataset.kind;
  for (const item of kindFiltersEl.querySelectorAll(".vk-places-filter")) {
    const selected = item === btn;
    item.classList.toggle("is-active", selected);
    item.setAttribute("aria-pressed", String(selected));
  }
  renderPlaces();
});

periodFiltersEl.addEventListener("click", event => {
  const btn = event.target.closest(".vk-places-filter");
  if (!btn) return;
  activePeriod = btn.dataset.period;
  for (const item of periodFiltersEl.querySelectorAll(".vk-places-filter")) {
    const selected = item === btn;
    item.classList.toggle("is-active", selected);
    item.setAttribute("aria-pressed", String(selected));
  }
  renderPlaces();
});

searchInput.addEventListener("input", () => {
  query = normalizeText(searchInput.value);
  renderPlaces();
});

resetBtn.addEventListener("click", () => {
  searchInput.value = "";
  query = "";
  activeKind = "all";
  activePeriod = "all";
  for (const item of kindFiltersEl.querySelectorAll(".vk-places-filter")) {
    const selected = item.dataset.kind === "all";
    item.classList.toggle("is-active", selected);
    item.setAttribute("aria-pressed", String(selected));
  }
  for (const item of periodFiltersEl.querySelectorAll(".vk-places-filter")) {
    const selected = item.dataset.period === "all";
    item.classList.toggle("is-active", selected);
    item.setAttribute("aria-pressed", String(selected));
  }
  renderPlaces();
});

initPlacesPage();
