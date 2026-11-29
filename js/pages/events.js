import { showDirectoryRecovery, showFeaturedImage } from "../components/directory-recovery.js";
import { loadCatalog } from "../core/catalog-loader.js";
import { loadContent } from "../core/content-loader.js";
import { detailPath, indexDetailPaths, loadSlugIndex } from "../core/detail-routes.js";

const TOPIC_MAP = {
  polity: new Set([
    "evt0001", "evt0002", "evt0003", "evt0006", "evt0010",
    "evt0012", "evt0019", "evt0027", "evt0033", "evt0037", "evt0038",
  ]),
  military: new Set([
    "evt0004", "evt0005", "evt0007", "evt0008", "evt0009",
    "evt0016", "evt0017", "evt0020", "evt0021", "evt0022",
    "evt0023", "evt0024", "evt0029", "evt0034", "evt0036",
  ]),
  culture: new Set([
    "evt0011", "evt0013", "evt0014", "evt0015", "evt0018",
    "evt0025", "evt0026", "evt0028", "evt0031", "evt0032",
    "evt0035", "evt0039",
  ]),
};

const TOPIC_LABELS = {
  all: "Tất cả",
  polity: "Lập triều & Chính trị",
  military: "Kháng chiến & Quân sự",
  culture: "Thể chế & Văn hóa",
};

const FLAGSHIP_CONFIG = [
  { id: "evt0001", shortName: "Lập Đại Cồ Việt", imageId: "img0006" },
  { id: "evt0002", shortName: "Biến cố nhà Đinh", imageId: "img0008" },
  { id: "evt0004", shortName: "Kháng chiến chống Tống", imageId: "img0013" },
  { id: "evt0010", shortName: "Dời đô Thăng Long", imageId: "img0016" },
  { id: "evt0009", shortName: "Trận Bạch Đằng", imageId: "img0021" },
];

const featuredWrap = document.getElementById("event-featured-wrap");
const featuredImg = document.getElementById("featured-event-img");
const featuredYear = document.getElementById("featured-event-year");
const featuredTitle = document.getElementById("featured-event-title");
const featuredMeta = document.getElementById("featured-event-meta");
const featuredSummary = document.getElementById("featured-event-summary");
const featuredTags = document.getElementById("featured-event-tags");
const featuredCta = document.getElementById("featured-event-cta");
const switcherEl = document.getElementById("featured-event-switcher");

const topicFiltersEl = document.getElementById("events-topic-filters");
const periodFiltersEl = document.getElementById("events-period-filters");
const searchInput = document.getElementById("events-filter-input");
const featureOnlyBtn = document.getElementById("events-feature-only");
const countLabel = document.getElementById("events-count");
const listEl = document.getElementById("events-list");
const emptyEl = document.getElementById("events-empty");
const resetBtn = document.getElementById("events-reset-btn");

let periods = [];
let periodById = new Map();
let events = [];
let flagships = [];
let imagesById = new Map();
let pathsById = new Map();

let activeFeaturedId = "evt0001";
let activeTopic = "all";
let activePeriod = "all";
let featureOnly = false;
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

function getTopicKey(eventId) {
  if (TOPIC_MAP.polity.has(eventId)) return "polity";
  if (TOPIC_MAP.military.has(eventId)) return "military";
  return "culture";
}

function formatPeriods(periodIds = []) {
  return periodIds
    .map(id => periodById.get(id)?.title)
    .filter(Boolean)
    .map(title => splitPeriodTitle(title).name)
    .join(" · ");
}

function renderFeatured() {
  const flagship = flagships.find(item => item.event.id === activeFeaturedId) ?? flagships[0];
  if (!flagship) {
    featuredWrap.hidden = true;
    return;
  }
  featuredWrap.hidden = false;
  const { event, image } = flagship;
  const topicLabel = TOPIC_LABELS[getTopicKey(event.id)];
  const periodLabel = formatPeriods(event.periodIds);

  showFeaturedImage(featuredImg, image, event.title);
  featuredYear.textContent = event.time?.label || "Sử liệu";
  featuredTitle.textContent = event.title;
  featuredMeta.textContent = [periodLabel, topicLabel].filter(Boolean).join(" · ");
  featuredSummary.textContent = event.summary || "";
  featuredCta.href = detailPath(event.id, pathsById);

  const tags = (event.related ?? []).slice(0, 3);
  featuredTags.replaceChildren(
    ...tags.map(item => createEl("li", "vk-event-tag", item.label)),
  );
  featuredTags.hidden = tags.length === 0;

  for (const btn of switcherEl.querySelectorAll(".vk-event-switch-btn")) {
    const selected = btn.dataset.eventId === event.id;
    btn.classList.toggle("is-active", selected);
    btn.setAttribute("aria-selected", String(selected));
  }
}

function buildSwitcher() {
  const buttons = flagships.map(({ event, shortName }) => {
    const btn = createEl("button", "vk-event-switch-btn");
    btn.type = "button";
    btn.dataset.eventId = event.id;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", String(event.id === activeFeaturedId));
    btn.append(
      createEl("span", "vk-event-switch-year", event.time?.label || "Mốc"),
      createEl("span", "vk-event-switch-name", shortName),
    );
    return btn;
  });
  switcherEl.replaceChildren(...buttons);
}

function buildFilterButtons() {
  const counts = {
    all: events.length,
    polity: events.filter(item => getTopicKey(item.id) === "polity").length,
    military: events.filter(item => getTopicKey(item.id) === "military").length,
    culture: events.filter(item => getTopicKey(item.id) === "culture").length,
  };
  for (const btn of topicFiltersEl.querySelectorAll(".vk-events-filter")) {
    const topic = btn.dataset.topic;
    btn.textContent = `${TOPIC_LABELS[topic]} (${counts[topic] ?? 0})`;
  }

  const allEraBtn = periodFiltersEl.querySelector('[data-period="all"]');
  const eraBtns = periods.map(period => {
    const { name } = splitPeriodTitle(period.title);
    const btn = createEl("button", "vk-events-filter vk-events-filter--era", name);
    btn.type = "button";
    btn.dataset.period = period.id;
    btn.setAttribute("aria-pressed", "false");
    return btn;
  });
  periodFiltersEl.replaceChildren(allEraBtn, ...eraBtns);

  const deepCount = events.filter(item => Boolean(item.articleId)).length;
  featureOnlyBtn.textContent = `Chỉ hiện bài chuyên sâu (${deepCount})`;
}

function buildEventCard(event) {
  const hasArticle = Boolean(event.articleId);
  const topicLabel = TOPIC_LABELS[getTopicKey(event.id)];
  const periodLabel = formatPeriods(event.periodIds);
  const hasYear = Boolean(event.time?.label);

  const card = createEl(
    "article",
    `vk-event-card${hasArticle ? " vk-event-card--featured-article" : ""}`,
  );

  const dateCol = createEl("div", "vk-event-card-date");
  const yearEl = createEl(
    "span",
    `vk-event-card-year${hasYear ? "" : " vk-event-card-year--approx"}`,
    event.time?.label || "Chưa rõ năm",
  );
  dateCol.append(yearEl, createEl("span", "vk-event-card-era", periodLabel));

  const body = createEl("div", "vk-event-card-body");
  const head = createEl("div", "vk-event-card-head");

  const heading = createEl("h3", "vk-event-card-title");
  const link = createEl("a", "vk-event-card-link", event.title);
  link.href = detailPath(event.id, pathsById);
  heading.append(link);

  const badges = createEl("div", "vk-event-card-badges");
  badges.append(createEl("span", "vk-event-badge", topicLabel));
  if (hasArticle) {
    badges.append(createEl("span", "vk-event-badge vk-event-badge--rich", "Bài chuyên sâu"));
  }
  head.append(heading, badges);

  const summary = createEl("p", "vk-event-card-summary", event.summary || "");

  const footer = createEl("div", "vk-event-card-footer");
  const relatedText = (event.related ?? []).slice(0, 2).map(item => item.label).join(" · ");
  footer.append(
    createEl("span", "vk-event-card-meta", relatedText || "Tư liệu sử học"),
    createEl("span", "vk-event-card-cta", hasArticle ? "Đọc bài chuyên sâu →" : "Xem tóm tắt →"),
  );

  body.append(head, summary, footer);
  card.append(dateCol, body);
  return card;
}

function renderEvents() {
  const filtered = events.filter(event => {
    const matchTopic = activeTopic === "all" || getTopicKey(event.id) === activeTopic;
    if (!matchTopic) return false;

    const matchPeriod = activePeriod === "all" || event.periodIds?.includes(activePeriod);
    if (!matchPeriod) return false;

    if (featureOnly && !event.articleId) return false;

    if (!query) return true;
    const periodLabels = (event.periodIds ?? []).map(id => periodById.get(id)?.title ?? "").join(" ");
    const relatedLabels = (event.related ?? []).map(item => item.label).join(" ");
    const haystack = normalizeText(
      `${event.title} ${event.summary ?? ""} ${event.time?.label ?? ""} ${periodLabels} ${relatedLabels}`,
    );
    return haystack.includes(query);
  });

  if (!filtered.length) {
    listEl.replaceChildren();
    listEl.hidden = true;
    emptyEl.hidden = false;
    countLabel.textContent = "0 sự kiện phù hợp";
    return;
  }

  listEl.hidden = false;
  emptyEl.hidden = true;
  listEl.replaceChildren(...filtered.map(buildEventCard));
  countLabel.textContent = `Hiển thị ${filtered.length} sự kiện lịch sử`;
}

async function initEventsPage() {
  try {
    const [catalog, slugIndex] = await Promise.all([loadCatalog(), loadSlugIndex().catch(() => ({}))]);
    pathsById = indexDetailPaths(slugIndex);

    const periodIds = catalog.filter(entry => entry.type === "period").map(entry => entry.id);
    const eventIds = catalog.filter(entry => entry.type === "event").map(entry => entry.id);
    const imgIds = FLAGSHIP_CONFIG.map(item => item.imageId);

    const [loadedPeriods, loadedEvents, loadedImages] = await Promise.all([
      Promise.all(periodIds.map(id => loadContent(id).catch(() => null))),
      Promise.all(eventIds.map(id => loadContent(id).catch(() => null))),
      Promise.all(imgIds.map(id => loadContent(id).catch(() => null))),
    ]);

    periods = loadedPeriods.filter(Boolean).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
    periodById = new Map(periods.map(period => [period.id, period]));
    imagesById = new Map(loadedImages.filter(Boolean).map(img => [img.id, img]));

    events = loadedEvents
      .filter(Boolean)
      .sort((a, b) => (a.time?.sortYear ?? 9999) - (b.time?.sortYear ?? 9999) || a.id.localeCompare(b.id));

    const eventById = new Map(events.map(item => [item.id, item]));
    flagships = FLAGSHIP_CONFIG
      .map(cfg => ({
        ...cfg,
        event: eventById.get(cfg.id),
        image: imagesById.get(cfg.imageId),
      }))
      .filter(item => Boolean(item.event));

    const missing = loadedEvents.filter(item => !item).length + loadedPeriods.filter(item => !item).length;
    if (missing) showDirectoryRecovery(countLabel, `Một số tư liệu (${missing}) chưa tải được; danh sách có thể chưa đầy đủ.`);
    buildSwitcher();
    buildFilterButtons();
    renderFeatured();
    renderEvents();
  } catch {
    featuredWrap.hidden = true;
    countLabel.textContent = "Không thể tải danh sách sự kiện.";
    showDirectoryRecovery(countLabel, "Vui lòng thử tải lại danh sách.");
  }
}

switcherEl.addEventListener("click", event => {
  const btn = event.target.closest(".vk-event-switch-btn");
  if (!btn) return;
  activeFeaturedId = btn.dataset.eventId;
  renderFeatured();
});

topicFiltersEl.addEventListener("click", event => {
  const btn = event.target.closest(".vk-events-filter");
  if (!btn) return;
  activeTopic = btn.dataset.topic;
  for (const item of topicFiltersEl.querySelectorAll(".vk-events-filter")) {
    const selected = item === btn;
    item.classList.toggle("is-active", selected);
    item.setAttribute("aria-pressed", String(selected));
  }
  renderEvents();
});

periodFiltersEl.addEventListener("click", event => {
  const btn = event.target.closest(".vk-events-filter");
  if (!btn) return;
  activePeriod = btn.dataset.period;
  for (const item of periodFiltersEl.querySelectorAll(".vk-events-filter")) {
    const selected = item === btn;
    item.classList.toggle("is-active", selected);
    item.setAttribute("aria-pressed", String(selected));
  }
  renderEvents();
});

featureOnlyBtn.addEventListener("click", () => {
  featureOnly = !featureOnly;
  featureOnlyBtn.classList.toggle("is-active", featureOnly);
  featureOnlyBtn.setAttribute("aria-pressed", String(featureOnly));
  renderEvents();
});

searchInput.addEventListener("input", () => {
  query = normalizeText(searchInput.value);
  renderEvents();
});

resetBtn.addEventListener("click", () => {
  searchInput.value = "";
  query = "";
  activeTopic = "all";
  activePeriod = "all";
  featureOnly = false;
  featureOnlyBtn.classList.remove("is-active");
  featureOnlyBtn.setAttribute("aria-pressed", "false");
  for (const item of topicFiltersEl.querySelectorAll(".vk-events-filter")) {
    const selected = item.dataset.topic === "all";
    item.classList.toggle("is-active", selected);
    item.setAttribute("aria-pressed", String(selected));
  }
  for (const item of periodFiltersEl.querySelectorAll(".vk-events-filter")) {
    const selected = item.dataset.period === "all";
    item.classList.toggle("is-active", selected);
    item.setAttribute("aria-pressed", String(selected));
  }
  renderEvents();
});

initEventsPage();
