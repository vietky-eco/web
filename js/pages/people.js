import { showDirectoryRecovery, showFeaturedImage } from "../components/directory-recovery.js";
import { loadCatalog } from "../core/catalog-loader.js";
import { loadContent } from "../core/content-loader.js";
import { detailPath, indexDetailPaths, loadSlugIndex } from "../core/detail-routes.js";

const PRIMARY_PERIOD = {
  ppl0001: "per0001",
  ppl0002: "per0002",
  ppl0003: "per0003",
  ppl0004: "per0003",
  ppl0005: "per0004",
  ppl0006: "per0004",
  ppl0015: "per0003",
  ppl0016: "per0003",
  ppl0030: "per0004",
};

const DISPLAY_ORDER = [
  "ppl0001",
  "ppl0002",
  "ppl0003",
  "ppl0015",
  "ppl0016",
  "ppl0004",
  "ppl0005",
  "ppl0006",
  "ppl0030",
];

const PERSON_META = {
  ppl0001: { roles: ["monarch"], roleBadge: "Vua sáng lập nhà Đinh" },
  ppl0002: { roles: ["monarch", "general"], roleBadge: "Vua & Thống soái Tiền Lê" },
  ppl0003: { roles: ["monarch"], roleBadge: "Vua khai mở triều Lý" },
  ppl0015: { roles: ["monarch", "reformer"], roleBadge: "Vua ban hành Hình thư" },
  ppl0016: { roles: ["monarch", "reformer"], roleBadge: "Vua đặt quốc hiệu Đại Việt" },
  ppl0004: { roles: ["general"], roleBadge: "Danh tướng thời Lý" },
  ppl0005: { roles: ["monarch"], roleBadge: "Vua mở đầu triều Trần" },
  ppl0006: { roles: ["general"], roleBadge: "Quốc công Tiết chế thời Trần" },
  ppl0030: { roles: ["monarch", "reformer"], roleBadge: "Nhà cải cách & Lập nhà Hồ" },
};

const spotlight = document.getElementById("people-spotlight");
const spotlightImage = document.getElementById("spotlight-image");
const spotlightRole = document.getElementById("spotlight-role");
const spotlightName = document.getElementById("spotlight-name");
const spotlightEra = document.getElementById("spotlight-era");
const spotlightSummary = document.getElementById("spotlight-summary");
const spotlightTags = document.getElementById("spotlight-tags");
const spotlightCta = document.getElementById("spotlight-cta");

const periodFiltersEl = document.getElementById("people-period-filters");
const roleFiltersEl = document.getElementById("people-role-filters");
const searchInput = document.getElementById("people-filter-input");
const carouselWrap = document.getElementById("people-carousel-wrap");
const plaqueTrack = document.getElementById("people-plaques");
const prevButton = document.getElementById("plaque-prev");
const nextButton = document.getElementById("plaque-next");
const progressFill = document.getElementById("plaque-progress-fill");
const countLabel = document.getElementById("people-count");
const emptyState = document.getElementById("people-empty");
const resetButton = document.getElementById("people-reset-btn");
const directoryEl = document.getElementById("people-era-directory");

let periods = [];
let periodById = new Map();
let people = [];
let filteredPeople = [];
let pathsById = new Map();

let activePeriod = "all";
let activeRole = "all";
let query = "";
let selectedIndex = 0;
let windowStart = 0;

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

function shortName(title) {
  return title.replace(/\s*\([^)]*\)/g, "").trim();
}

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function getVisibleSlots() {
  const width = window.innerWidth;
  if (width >= 1220) return 5;
  if (width >= 760) return 4;
  if (width >= 440) return 3;
  return 2;
}

function renderSpotlight(person) {
  if (!person) return;
  spotlight.hidden = false;
  const primaryId = PRIMARY_PERIOD[person.id] ?? person.periodIds?.[0];
  const primaryPeriod = periodById.get(primaryId);
  const meta = PERSON_META[person.id] ?? { roleBadge: "Nhân vật lịch sử" };

  showFeaturedImage(spotlightImage, person.portrait, person.title);
  spotlightRole.textContent = meta.roleBadge;
  spotlightName.textContent = person.title;
  spotlightEra.textContent = primaryPeriod?.title ?? "";
  spotlightEra.hidden = !primaryPeriod;
  spotlightSummary.textContent = person.summary || "";
  spotlightCta.href = detailPath(person.id, pathsById);

  const milestones = (person.related ?? []).slice(0, 3);
  spotlightTags.replaceChildren(
    ...milestones.map(item => createEl("li", "vk-spotlight-tag", item.label)),
  );
  spotlightTags.hidden = milestones.length === 0;
}

function buildFilterButtons() {
  const allBtn = periodFiltersEl.querySelector('[data-period="all"]');
  allBtn.replaceChildren(
    document.createTextNode("Tất cả "),
    createEl("span", "vk-people-filter-count", `(${people.length})`),
  );

  const eraButtons = periods.map(period => {
    const { name } = splitPeriodTitle(period.title);
    const count = people.filter(
      person => (PRIMARY_PERIOD[person.id] ?? person.periodIds?.[0]) === period.id,
    ).length;
    const btn = createEl("button", "vk-people-filter");
    btn.type = "button";
    btn.dataset.period = period.id;
    btn.setAttribute("aria-pressed", "false");
    btn.append(
      document.createTextNode(`${name} `),
      createEl("span", "vk-people-filter-count", `(${count})`),
    );
    return btn;
  });

  periodFiltersEl.replaceChildren(allBtn, ...eraButtons);
}

function buildDirectory() {
  const cards = periods.map(period => {
    const groupPeople = people.filter(
      person => (PRIMARY_PERIOD[person.id] ?? person.periodIds?.[0]) === period.id,
    );
    const { name, dates } = splitPeriodTitle(period.title);
    const card = createEl("article", "vk-era-dir-card");
    const head = createEl("header", "vk-era-dir-head");
    head.append(
      createEl("h3", "vk-era-dir-title", name),
      createEl("span", "vk-era-dir-dates", dates),
    );

    const list = createEl("ul", "vk-era-dir-list");
    for (const person of groupPeople) {
      const li = createEl("li");
      const link = createEl("a", "vk-era-dir-link");
      link.href = detailPath(person.id, pathsById);
      if (person.portrait?.path) {
        const thumb = createEl("img", "vk-era-dir-thumb");
        thumb.src = `/${person.portrait.path}`;
        thumb.alt = "";
        thumb.width = 34;
        thumb.height = 34;
        thumb.loading = "lazy";
        thumb.decoding = "async";
        link.append(thumb);
      }
      link.append(createEl("span", "", person.title));
      li.append(link);
      list.append(li);
    }

    card.append(head, list);
    return card;
  });

  directoryEl.replaceChildren(...cards);
}

function renderPlaques({ focusSelected = false } = {}) {
  const total = filteredPeople.length;
  if (!total) {
    spotlight.hidden = true;
    carouselWrap.hidden = true;
    emptyState.hidden = false;
    progressFill.style.width = "0%";
    countLabel.textContent = "0 / 0";
    return;
  }

  carouselWrap.hidden = false;
  emptyState.hidden = true;

  selectedIndex = Math.max(0, Math.min(selectedIndex, total - 1));
  const slots = Math.min(getVisibleSlots(), total);
  plaqueTrack.style.setProperty("--plaque-slots", String(slots));

  windowStart = Math.max(
    0,
    Math.min(windowStart, Math.max(0, total - slots)),
  );
  if (selectedIndex < windowStart) windowStart = selectedIndex;
  if (selectedIndex >= windowStart + slots) windowStart = selectedIndex - slots + 1;

  const visible = filteredPeople.slice(windowStart, windowStart + slots);
  const plaqueNodes = visible.map((person, offset) => {
    const index = windowStart + offset;
    const isSelected = index === selectedIndex;
    const primaryId = PRIMARY_PERIOD[person.id] ?? person.periodIds?.[0];
    const primaryPeriod = periodById.get(primaryId);
    const { name, dates } = splitPeriodTitle(primaryPeriod?.title ?? "");

    const btn = createEl("button", isSelected ? "vk-plaque-card is-active" : "vk-plaque-card");
    btn.type = "button";
    btn.role = "option";
    btn.dataset.index = String(index);
    btn.dataset.personId = person.id;
    btn.setAttribute("aria-selected", String(isSelected));

    const portrait = createEl("span", "vk-plaque-portrait");
    if (person.portrait?.path) {
      const img = createEl("img");
      img.src = `/${person.portrait.path}`;
      img.alt = "";
      img.width = 68;
      img.height = 68;
      img.loading = "eager";
      img.decoding = "async";
      portrait.append(img);
    }

    const title = createEl("span", "vk-plaque-name", shortName(person.title));
    const meta = createEl("span", "vk-plaque-meta");
    if (dates) meta.append(createEl("span", "vk-plaque-dates", dates));
    if (name) meta.append(createEl("span", "vk-plaque-era", name));

    btn.append(portrait, title, meta);
    return btn;
  });

  plaqueTrack.replaceChildren(...plaqueNodes);
  prevButton.disabled = total <= 1 || selectedIndex === 0;
  nextButton.disabled = total <= 1 || selectedIndex === total - 1;
  progressFill.style.width = `${((selectedIndex + 1) / total) * 100}%`;
  countLabel.textContent = `${selectedIndex + 1} / ${total}`;

  renderSpotlight(filteredPeople[selectedIndex]);

  if (focusSelected) {
    const selectedBtn = plaqueTrack.querySelector(`.vk-plaque-card[data-index="${selectedIndex}"]`);
    selectedBtn?.focus({ preventScroll: true });
  }
}

function applyFilters({ preferId = null } = {}) {
  const currentId = preferId ?? filteredPeople[selectedIndex]?.id;

  filteredPeople = people.filter(person => {
    const primaryPeriodId = PRIMARY_PERIOD[person.id] ?? person.periodIds?.[0];
    const matchPeriod = activePeriod === "all" || primaryPeriodId === activePeriod;
    if (!matchPeriod) return false;

    const roles = PERSON_META[person.id]?.roles ?? [];
    const matchRole = activeRole === "all" || roles.includes(activeRole);
    if (!matchRole) return false;

    if (!query) return true;
    const periodLabels = (person.periodIds ?? [])
      .map(id => periodById.get(id)?.title ?? "")
      .join(" ");
    const relatedLabels = (person.related ?? []).map(item => item.label).join(" ");
    const haystack = normalizeText(
      `${person.title} ${person.summary ?? ""} ${periodLabels} ${relatedLabels}`,
    );
    return haystack.includes(query);
  });

  const keepIndex = currentId
    ? filteredPeople.findIndex(person => person.id === currentId)
    : -1;
  selectedIndex = keepIndex >= 0 ? keepIndex : 0;
  windowStart = 0;
  renderPlaques();
}

function setActivePeriod(periodId) {
  activePeriod = periodId;
  for (const button of periodFiltersEl.querySelectorAll(".vk-people-filter")) {
    const selected = button.dataset.period === periodId;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  }
  applyFilters();
}

function setActiveRole(roleId) {
  activeRole = roleId;
  for (const button of roleFiltersEl.querySelectorAll(".vk-people-filter")) {
    const selected = button.dataset.role === roleId;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  }
  applyFilters();
}

async function initPeoplePage() {
  try {
    const [catalog, slugIndex] = await Promise.all([loadCatalog(), loadSlugIndex().catch(() => ({}))]);
    pathsById = indexDetailPaths(slugIndex);

    const periodIds = catalog.filter(entry => entry.type === "period").map(entry => entry.id);
    const personIds = catalog.filter(entry => entry.type === "person").map(entry => entry.id);

    const [loadedPeriods, loadedPeople] = await Promise.all([
      Promise.all(periodIds.map(id => loadContent(id).catch(() => null))),
      Promise.all(personIds.map(id => loadContent(id).catch(() => null))),
    ]);

    periods = loadedPeriods
      .filter(Boolean)
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
    periodById = new Map(periods.map(period => [period.id, period]));

    const orderIndex = new Map(DISPLAY_ORDER.map((id, i) => [id, i]));
    const rawPeople = loadedPeople
      .filter(Boolean)
      .sort((a, b) => (orderIndex.get(a.id) ?? 999) - (orderIndex.get(b.id) ?? 999));

    const portraitIds = [...new Set(
      rawPeople.map(person => person.avatarImageId ?? person.coverImageId).filter(Boolean),
    )];
    const loadedPortraits = await Promise.all(
      portraitIds.map(async id => [id, await loadContent(id).catch(() => null)]),
    );
    const portraitById = new Map(loadedPortraits);

    people = rawPeople.map(person => ({
      ...person,
      portrait: portraitById.get(person.avatarImageId ?? person.coverImageId) ?? null,
    }));

    const missing = loadedPeople.filter(item => !item).length + loadedPeriods.filter(item => !item).length;
    if (missing) showDirectoryRecovery(countLabel, `Một số tư liệu (${missing}) chưa tải được; danh sách có thể chưa đầy đủ.`);
    buildFilterButtons();
    buildDirectory();
    applyFilters({ preferId: "ppl0001" });
  } catch {
    spotlight.hidden = true;
    carouselWrap.hidden = true;
    countLabel.textContent = "Không thể tải danh sách nhân vật.";
    showDirectoryRecovery(countLabel, "Vui lòng thử tải lại danh sách.");
  }
}

periodFiltersEl.addEventListener("click", event => {
  const button = event.target.closest(".vk-people-filter");
  if (button) setActivePeriod(button.dataset.period);
});

roleFiltersEl.addEventListener("click", event => {
  const button = event.target.closest(".vk-people-filter");
  if (button) setActiveRole(button.dataset.role);
});

plaqueTrack.addEventListener("click", event => {
  const button = event.target.closest(".vk-plaque-card");
  if (!button) return;
  selectedIndex = Number(button.dataset.index);
  renderPlaques();
});

plaqueTrack.addEventListener("keydown", event => {
  const total = filteredPeople.length;
  if (!total) return;
  const target = {
    ArrowLeft: Math.max(0, selectedIndex - 1),
    ArrowRight: Math.min(total - 1, selectedIndex + 1),
    Home: 0,
    End: total - 1,
  }[event.key];
  if (target !== undefined) {
    event.preventDefault();
    selectedIndex = target;
    renderPlaques({ focusSelected: true });
  }
});

prevButton.addEventListener("click", () => {
  if (selectedIndex > 0) {
    selectedIndex--;
    renderPlaques();
  }
});

nextButton.addEventListener("click", () => {
  if (selectedIndex < filteredPeople.length - 1) {
    selectedIndex++;
    renderPlaques();
  }
});

searchInput.addEventListener("input", () => {
  query = normalizeText(searchInput.value);
  applyFilters();
});

resetButton.addEventListener("click", () => {
  searchInput.value = "";
  query = "";
  activePeriod = "all";
  activeRole = "all";
  for (const button of periodFiltersEl.querySelectorAll(".vk-people-filter")) {
    const selected = button.dataset.period === "all";
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  }
  for (const button of roleFiltersEl.querySelectorAll(".vk-people-filter")) {
    const selected = button.dataset.role === "all";
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  }
  applyFilters({ preferId: "ppl0001" });
});

window.addEventListener("resize", () => {
  if (filteredPeople.length) renderPlaques();
});

initPeoplePage();
