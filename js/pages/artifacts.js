import { showDirectoryRecovery, showFeaturedImage } from "../components/directory-recovery.js";
import { loadCatalog } from "../core/catalog-loader.js";
import { loadContent } from "../core/content-loader.js";
import { detailPath, indexDetailPaths, loadSlugIndex } from "../core/detail-routes.js";

const ARTIFACT_META = {
  cul0001: {
    code: "VK-HV-01",
    kind: "architecture",
    kindLabel: "Kiến trúc & Gốm",
    material: "Gạch đất nung",
    repository: "Bảo tàng Lịch sử Quốc gia",
  },
  cul0002: {
    code: "VK-HV-02",
    kind: "inscription",
    kindLabel: "Tiền tệ & Văn bản",
    material: "Tiền đồng",
    repository: "Sưu tập tiền cổ Việt Nam",
  },
  cul0003: {
    code: "VK-HV-03",
    kind: "relic",
    kindLabel: "Tín ngưỡng & Quân sự",
    material: "Đá chạm khắc",
    repository: "Khu di tích Cố đô Hoa Lư",
  },
  cul0004: {
    code: "VK-HV-04",
    kind: "inscription",
    kindLabel: "Tiền tệ & Văn bản",
    material: "Bản in chữ Hán",
    repository: "Tư liệu mộc bản cổ",
  },
  cul0005: {
    code: "VK-HV-05",
    kind: "architecture",
    kindLabel: "Kiến trúc & Gốm",
    material: "Đất nung",
    repository: "Hoàng thành Thăng Long",
  },
  cul0006: {
    code: "VK-HV-06",
    kind: "relic",
    kindLabel: "Tín ngưỡng & Quân sự",
    material: "Cọc gỗ vót nhọn",
    repository: "Bảo tàng Lịch sử Quốc gia",
  },
  cul0030: {
    code: "VK-HV-07",
    kind: "architecture",
    kindLabel: "Kiến trúc & Gốm",
    material: "Đá xanh chạm khắc",
    repository: "Bảo tàng Lịch sử Quốc gia",
  },
  cul0031: {
    code: "VK-HV-08",
    kind: "architecture",
    kindLabel: "Kiến trúc & Gốm",
    material: "Đá chạm nổi",
    repository: "Bảo tàng Lịch sử Quốc gia",
  },
  cul0032: {
    code: "VK-HV-09",
    kind: "architecture",
    kindLabel: "Kiến trúc & Gốm",
    material: "Đất nung chạm nổi",
    repository: "Bảo tàng Mỹ thuật Việt Nam",
  },
  cul0033: {
    code: "VK-HV-10",
    kind: "architecture",
    kindLabel: "Kiến trúc & Gốm",
    material: "Gốm men ngọc",
    repository: "Bảo tàng Lịch sử Quốc gia",
  },
  cul0034: {
    code: "VK-HV-11",
    kind: "architecture",
    kindLabel: "Kiến trúc & Gốm",
    material: "Gốm hoa nâu",
    repository: "Bảo tàng Lịch sử Quốc gia",
  },
  cul0035: {
    code: "VK-HV-12",
    kind: "relic",
    kindLabel: "Tín ngưỡng & Quân sự",
    material: "Đồng đúc",
    repository: "Bảo tàng Lịch sử Quốc gia",
  },
};

const DISPLAY_ORDER = [
  "cul0001",
  "cul0002",
  "cul0003",
  "cul0004",
  "cul0005",
  "cul0006",
  "cul0030",
  "cul0031",
  "cul0032",
  "cul0033",
  "cul0034",
  "cul0035",
];

const featuredWrap = document.getElementById("artifact-featured-wrap");
const featuredImg = document.getElementById("featured-artifact-img");
const featuredCode = document.getElementById("featured-artifact-code");
const featuredKind = document.getElementById("featured-artifact-kind");
const featuredTitle = document.getElementById("featured-artifact-title");
const featuredPeriods = document.getElementById("featured-artifact-periods");
const featuredMaterial = document.getElementById("featured-artifact-material");
const featuredRepository = document.getElementById("featured-artifact-repository");
const featuredSummary = document.getElementById("featured-artifact-summary");
const featuredCta = document.getElementById("featured-artifact-cta");

const kindFiltersEl = document.getElementById("artifacts-kind-filters");
const periodFiltersEl = document.getElementById("artifacts-period-filters");
const searchInput = document.getElementById("artifacts-filter-input");
const countLabel = document.getElementById("artifacts-count");
const gridEl = document.getElementById("artifacts-grid");
const emptyEl = document.getElementById("artifacts-empty");
const resetBtn = document.getElementById("artifacts-reset-btn");

let periods = [];
let periodById = new Map();
let artifacts = [];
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

function renderFeatured(artifact) {
  if (!artifact) {
    featuredWrap.hidden = true;
    return;
  }
  featuredWrap.hidden = false;
  const meta = ARTIFACT_META[artifact.id] ?? {
    code: "VK-HV",
    kindLabel: "Hiện vật lịch sử",
    material: "Tư liệu bảo tàng",
    repository: "Bảo tàng / Di tích",
  };
  showFeaturedImage(featuredImg, artifact.image, artifact.title);
  if (artifact.image?.width && artifact.image?.height) {
    featuredImg.width = artifact.image.width;
    featuredImg.height = artifact.image.height;
  }
  featuredCode.textContent = meta.code;
  featuredKind.textContent = meta.kindLabel;
  featuredTitle.textContent = artifact.title;
  featuredPeriods.textContent = formatPeriods(artifact.periodIds);
  featuredMaterial.textContent = meta.material;
  featuredRepository.textContent = meta.repository;
  featuredSummary.textContent = artifact.summary || "";
  featuredCta.href = detailPath(artifact.id, pathsById);
}

function buildFilterButtons() {
  const counts = {
    all: artifacts.length,
    architecture: artifacts.filter(item => ARTIFACT_META[item.id]?.kind === "architecture").length,
    inscription: artifacts.filter(item => ARTIFACT_META[item.id]?.kind === "inscription").length,
    relic: artifacts.filter(item => ARTIFACT_META[item.id]?.kind === "relic").length,
  };
  for (const btn of kindFiltersEl.querySelectorAll(".vk-artifacts-filter")) {
    const kind = btn.dataset.kind;
    const label = {
      all: "Tất cả",
      architecture: "Kiến trúc & Gốm",
      inscription: "Tiền tệ & Văn bản",
      relic: "Tín ngưỡng & Quân sự",
    }[kind];
    btn.textContent = `${label} (${counts[kind] ?? 0})`;
  }

  const allEraBtn = periodFiltersEl.querySelector('[data-period="all"]');
  const eraBtns = periods.map(period => {
    const { name } = splitPeriodTitle(period.title);
    const btn = createEl("button", "vk-artifacts-filter vk-artifacts-filter--era", name);
    btn.type = "button";
    btn.dataset.period = period.id;
    btn.setAttribute("aria-pressed", "false");
    return btn;
  });
  periodFiltersEl.replaceChildren(allEraBtn, ...eraBtns);
}

function buildArtifactCard(artifact) {
  const meta = ARTIFACT_META[artifact.id] ?? {
    code: "VK-HV",
    kindLabel: "Hiện vật",
    material: "Tư liệu",
    repository: "Tư liệu bảo tàng",
  };
  const card = createEl("article", "vk-artifact-card");

  const media = createEl("figure", "vk-artifact-card-media");
  if (artifact.image?.path) {
    const img = createEl("img");
    img.src = `/${artifact.image.path}`;
    img.alt = artifact.image.alt || artifact.title;
    if (artifact.image.width && artifact.image.height) {
      img.width = artifact.image.width;
      img.height = artifact.image.height;
    }
    img.loading = "eager";
    img.decoding = "async";
    media.append(img);
  }

  const placard = createEl("div", "vk-artifact-placard");
  const periodText = formatPeriods(artifact.periodIds);
  placard.append(
    createEl(
      "p",
      "vk-artifact-card-periods",
      [meta.code, periodText, meta.kindLabel].filter(Boolean).join(" · "),
    ),
  );

  const heading = createEl("h3", "vk-artifact-card-title");
  const link = createEl("a", "vk-artifact-card-link", artifact.title);
  link.href = detailPath(artifact.id, pathsById);
  heading.append(link);

  const summary = createEl("p", "vk-artifact-card-summary", artifact.summary || "");

  const footer = createEl("div", "vk-artifact-card-footer");
  footer.append(
    createEl("span", "vk-artifact-card-meta", meta.material),
    createEl("span", "vk-artifact-card-cta", "Xem hồ sơ →"),
  );

  placard.append(heading, summary, footer);
  card.append(media, placard);
  return card;
}

function renderArtifacts() {
  const filtered = artifacts.filter(artifact => {
    const meta = ARTIFACT_META[artifact.id];
    const matchKind = activeKind === "all" || meta?.kind === activeKind;
    if (!matchKind) return false;

    const matchPeriod = activePeriod === "all" || artifact.periodIds?.includes(activePeriod);
    if (!matchPeriod) return false;

    if (!query) return true;
    const periodLabels = (artifact.periodIds ?? []).map(id => periodById.get(id)?.title ?? "").join(" ");
    const relatedLabels = (artifact.related ?? []).map(item => item.label).join(" ");
    const haystack = normalizeText(
      `${artifact.title} ${artifact.summary ?? ""} ${meta?.material ?? ""} ${meta?.code ?? ""} ${meta?.repository ?? ""} ${periodLabels} ${relatedLabels}`,
    );
    return haystack.includes(query);
  });

  if (!filtered.length) {
    gridEl.replaceChildren();
    gridEl.hidden = true;
    emptyEl.hidden = false;
    renderFeatured(null);
    countLabel.textContent = "0 hiện vật phù hợp";
    return;
  }

  gridEl.hidden = false;
  emptyEl.hidden = true;
  renderFeatured(filtered[0]);
  gridEl.replaceChildren(...filtered.map(buildArtifactCard));
  countLabel.textContent = `Hiển thị ${filtered.length} hiện vật lịch sử`;
}

async function initArtifactsPage() {
  try {
    const [catalog, slugIndex] = await Promise.all([loadCatalog(), loadSlugIndex().catch(() => ({}))]);
    pathsById = indexDetailPaths(slugIndex);

    const periodIds = catalog.filter(entry => entry.type === "period").map(entry => entry.id);
    const artifactIds = catalog
      .filter(entry => entry.type === "culture" && entry.categoryId === "hien-vat")
      .map(entry => entry.id);

    const [loadedPeriods, loadedArtifacts] = await Promise.all([
      Promise.all(periodIds.map(id => loadContent(id).catch(() => null))),
      Promise.all(artifactIds.map(id => loadContent(id).catch(() => null))),
    ]);

    periods = loadedPeriods.filter(Boolean).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
    periodById = new Map(periods.map(period => [period.id, period]));

    const orderIndex = new Map(DISPLAY_ORDER.map((id, i) => [id, i]));
    const rawArtifacts = loadedArtifacts
      .filter(Boolean)
      .sort((a, b) => (orderIndex.get(a.id) ?? 999) - (orderIndex.get(b.id) ?? 999));

    const imgIds = [...new Set(rawArtifacts.map(item => item.coverImageId).filter(Boolean))];
    const loadedImgs = await Promise.all(
      imgIds.map(async id => [id, await loadContent(id).catch(() => null)]),
    );
    const imgById = new Map(loadedImgs);

    artifacts = rawArtifacts.map(item => ({
      ...item,
      image: imgById.get(item.coverImageId) ?? null,
    }));

    const missing = loadedArtifacts.filter(item => !item).length + loadedPeriods.filter(item => !item).length;
    if (missing) showDirectoryRecovery(countLabel, `Một số tư liệu (${missing}) chưa tải được; danh sách có thể chưa đầy đủ.`);
    buildFilterButtons();
    renderArtifacts();
  } catch {
    featuredWrap.hidden = true;
    countLabel.textContent = "Không thể tải danh sách hiện vật.";
    showDirectoryRecovery(countLabel, "Vui lòng thử tải lại danh sách.");
  }
}

kindFiltersEl.addEventListener("click", event => {
  const btn = event.target.closest(".vk-artifacts-filter");
  if (!btn) return;
  activeKind = btn.dataset.kind;
  for (const item of kindFiltersEl.querySelectorAll(".vk-artifacts-filter")) {
    const selected = item === btn;
    item.classList.toggle("is-active", selected);
    item.setAttribute("aria-pressed", String(selected));
  }
  renderArtifacts();
});

periodFiltersEl.addEventListener("click", event => {
  const btn = event.target.closest(".vk-artifacts-filter");
  if (!btn) return;
  activePeriod = btn.dataset.period;
  for (const item of periodFiltersEl.querySelectorAll(".vk-artifacts-filter")) {
    const selected = item === btn;
    item.classList.toggle("is-active", selected);
    item.setAttribute("aria-pressed", String(selected));
  }
  renderArtifacts();
});

searchInput.addEventListener("input", () => {
  query = normalizeText(searchInput.value);
  renderArtifacts();
});

resetBtn.addEventListener("click", () => {
  searchInput.value = "";
  query = "";
  activeKind = "all";
  activePeriod = "all";
  for (const item of kindFiltersEl.querySelectorAll(".vk-artifacts-filter")) {
    const selected = item.dataset.kind === "all";
    item.classList.toggle("is-active", selected);
    item.setAttribute("aria-pressed", String(selected));
  }
  for (const item of periodFiltersEl.querySelectorAll(".vk-artifacts-filter")) {
    const selected = item.dataset.period === "all";
    item.classList.toggle("is-active", selected);
    item.setAttribute("aria-pressed", String(selected));
  }
  renderArtifacts();
});

initArtifactsPage();
