import { loadCatalog } from "../core/catalog-loader.js";
import { loadContent } from "../core/content-loader.js";
import { detailPath, indexDetailPaths, loadSlugIndex } from "../core/detail-routes.js";

const COMPASS_DIRECTIONS = {
  "chuyen-su": {
    angle: 0,
    caption: "Chuyện sử · Biến cố & dòng chảy bốn triều đại 968–1400",
  },
  "nhan-vat": {
    angle: 90,
    caption: "Nhân vật · Chân dung bậc khai quốc & danh tướng",
  },
  "hien-vat": {
    angle: 180,
    caption: "Hiện vật · Chứng tích khảo cổ & bảo vật cung đình",
  },
  "dia-danh": {
    angle: 270,
    caption: "Địa danh · Kinh thành cổ & chiến địa sông núi",
  },
};

const CHRONICLE_FRAMES = {
  per0001: {
    years: "968–980",
    caption: "Cổng Đông Môn tại khu di tích Cố đô Hoa Lư",
    imageId: "img0001",
    fallbackPath: "assets/img/img0001.webp",
    fallbackAlt: "Cổng Đông Môn tại khu di tích Cố đô Hoa Lư",
  },
  per0002: {
    years: "980–1009",
    caption: "Đền thờ vua Lê Đại Hành tại Hoa Lư",
    imageId: "img0008",
    fallbackPath: "assets/img/img0008.webp",
    fallbackAlt: "Đền thờ vua Lê Đại Hành tại Hoa Lư",
  },
  per0003: {
    years: "1009–1225",
    caption: "Cổng Đoan Môn tại Hoàng thành Thăng Long",
    imageId: "img0016",
    fallbackPath: "assets/img/img0016.webp",
    fallbackAlt: "Cổng Đoan Môn tại Hoàng thành Thăng Long",
  },
  per0004: {
    years: "1225–1400",
    caption: "Tranh tái hiện trận Bạch Đằng năm 1288",
    imageId: "img0057",
    fallbackPath: "assets/img/img0057.webp",
    fallbackAlt: "Tranh tái hiện chiến thắng Bạch Đằng năm 1288",
  },
};

const CURATED_ARTIFACTS = [
  {
    id: "cul0005",
    kicker: "THẾ KỶ XI · KIẾN TRÚC HOÀNG THÀNH",
    shortLabel: "Đất nung Thăng Long thời Lý",
    imageId: "img0020",
  },
  {
    id: "cul0002",
    kicker: "THẾ KỶ X · TIỀN TỆ BẢN ĐỊA",
    shortLabel: "Niên hiệu Thái Bình (970)",
    imageId: "img0005",
  },
  {
    id: "cul0001",
    kicker: "THẾ KỶ X · VẬT LIỆU KINH THÀNH",
    shortLabel: "Khai quật Cố đô Hoa Lư",
    imageId: "img0002",
  },
  {
    id: "cul0003",
    kicker: "THẾ KỶ X · ĐIÊU KHẮC ĐÁ & TÍN NGƯỠNG",
    shortLabel: "Cột kinh Hoa Lư",
    imageId: "img0009",
  },
  {
    id: "cul0006",
    kicker: "NĂM 1288 · THỦY CHIẾN BẠCH ĐẰNG",
    shortLabel: "Bãi cọc sông Bạch Đằng",
    imageId: "img0024",
  },
];

const CURATED_FIGURES = [
  { id: "ppl0001", eraLabel: "968 · Thời Đinh", imageId: "img0029" },
  { id: "ppl0002", eraLabel: "980 · Tiền Lê", imageId: "img0030" },
  { id: "ppl0003", eraLabel: "1009 · Thời Lý", imageId: "img0031" },
  { id: "ppl0006", eraLabel: "1288 · Thời Trần", imageId: "img0036" },
  { id: "ppl0030", eraLabel: "1400 · Cuối Trần", imageId: "img0037" },
];

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function setupCompass() {
  const compassEl = document.getElementById("home-compass");
  const captionEl = document.getElementById("home-compass-caption");
  const nodes = [...document.querySelectorAll(".vk-compass-node[data-direction]")];
  if (!compassEl || !nodes.length) return;

  let activeDirection = compassEl.dataset.active || "chuyen-su";
  let currentAngle = COMPASS_DIRECTIONS[activeDirection]?.angle ?? 0;

  function pointTo(directionKey) {
    const meta = COMPASS_DIRECTIONS[directionKey];
    if (!meta) return;

    if (directionKey !== activeDirection) {
      const normalizedCurrent = ((currentAngle % 360) + 360) % 360;
      const shortestDelta = ((meta.angle - normalizedCurrent + 540) % 360) - 180;
      currentAngle += shortestDelta;
      activeDirection = directionKey;

      if (captionEl) captionEl.textContent = meta.caption;
    }

    compassEl.dataset.active = directionKey;
    compassEl.style.setProperty("--compass-angle", `${currentAngle}deg`);

    nodes.forEach((node) => {
      const isActive = node.dataset.direction === directionKey;
      node.classList.toggle("is-active", isActive);
      if (isActive) {
        node.setAttribute("aria-current", "true");
      } else {
        node.removeAttribute("aria-current");
      }
    });
  }

  nodes.forEach((node) => {
    const dir = node.dataset.direction;
    node.addEventListener("mouseenter", () => pointTo(dir));
    node.addEventListener("focus", () => pointTo(dir));
    node.addEventListener("touchstart", () => pointTo(dir), { passive: true });
  });
}

function setupChronicle(imagesById) {
  const stageEl = document.getElementById("home-chronicle-stage");
  const steps = [...document.querySelectorAll(".vk-chapter-step[data-period]")];
  const imgEl = document.getElementById("home-chronicle-img");
  const yearsEl = document.getElementById("home-chronicle-years");
  const captionEl = document.getElementById("home-chronicle-caption");
  if (!steps.length || !imgEl) return;

  let activePeriod = steps[0].dataset.period;

  function activate(periodId) {
    if (periodId === activePeriod) return;
    const frame = CHRONICLE_FRAMES[periodId];
    if (!frame) return;
    activePeriod = periodId;
    if (stageEl) stageEl.dataset.period = periodId;

    steps.forEach(step => step.classList.toggle("is-active", step.dataset.period === periodId));

    const image = imagesById.get(frame.imageId);
    const nextSrc = image?.path ? `/${image.path}` : `/${frame.fallbackPath}`;
    const nextAlt = image?.alt || frame.fallbackAlt;

    imgEl.classList.add("is-switching");
    imgEl.src = nextSrc;
    imgEl.alt = nextAlt;
    if (yearsEl) yearsEl.textContent = frame.years;
    if (captionEl) captionEl.textContent = frame.caption;

    requestAnimationFrame(() => imgEl.classList.remove("is-switching"));
  }

  function syncActiveStep() {
    const stageRect = stageEl?.getBoundingClientRect();
    const triggerY = stageRect
      ? stageRect.top + stageRect.height * 0.58
      : window.innerHeight * 0.45;
    let currentStep = steps[0];
    for (const step of steps) {
      if (step.getBoundingClientRect().top <= triggerY) {
        currentStep = step;
      }
    }
    if (currentStep) activate(currentStep.dataset.period);
  }

  let ticking = false;
  window.addEventListener(
    "scroll",
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        syncActiveStep();
      });
    },
    { passive: true },
  );

  steps.forEach((step) => {
    step.addEventListener("mouseenter", () => activate(step.dataset.period));
    step.addEventListener("focusin", () => activate(step.dataset.period));
  });

  syncActiveStep();
}

function setupArtifactBench(recordsById, imagesById, pathsById) {
  const optionsEl = document.getElementById("home-artifact-options");
  const panelEl = document.getElementById("home-artifact-panel");
  const railEl = document.getElementById("home-artifact-rail");
  const imgEl = document.getElementById("home-artifact-img");
  const kickerEl = document.getElementById("home-artifact-kicker");
  const titleEl = document.getElementById("home-artifact-title");
  const summaryEl = document.getElementById("home-artifact-summary");
  const linkEl = document.getElementById("home-artifact-link");
  if (!optionsEl || !panelEl || !railEl || !imgEl || !titleEl) return;

  const buttons = CURATED_ARTIFACTS.map((item) => {
    const record = recordsById.get(item.id);
    if (!record) return null;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "vk-bench-item";
    btn.id = `home-artifact-tab-${item.id}`;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-controls", panelEl.id);
    btn.setAttribute("aria-selected", "false");
    btn.dataset.artifactId = item.id;
    btn.tabIndex = -1;

    const thumb = el("span", "vk-bench-thumb");
    thumb.setAttribute("aria-hidden", "true");
    const image = imagesById.get(item.imageId);
    if (image?.path) {
      const thumbnail = document.createElement("img");
      thumbnail.src = `/${image.path}`;
      thumbnail.alt = "";
      thumbnail.loading = "lazy";
      thumbnail.decoding = "async";
      thumb.append(thumbnail);
    }
    const labelWrap = el("span");
    labelWrap.append(
      el("strong", null, record.title),
      el("small", null, item.shortLabel),
    );

    btn.append(thumb, labelWrap);
    return btn;
  }).filter(Boolean);

  if (!buttons.length) return;
  railEl.replaceChildren(...buttons);
  optionsEl.hidden = false;

  function selectArtifact(id) {
    const config = CURATED_ARTIFACTS.find(item => item.id === id);
    const record = recordsById.get(id);
    if (!config || !record) return;

    buttons.forEach((btn) => {
      const active = btn.dataset.artifactId === id;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
      btn.tabIndex = active ? 0 : -1;
      if (active) panelEl.setAttribute("aria-labelledby", btn.id);
    });

    const image = imagesById.get(config.imageId);
    imgEl.hidden = !image?.path;
    if (image?.path) {
      imgEl.src = `/${image.path}`;
      imgEl.alt = image.alt || record.title;
    }

    if (kickerEl) kickerEl.textContent = config.kicker;
    titleEl.textContent = record.title;
    if (summaryEl) summaryEl.textContent = record.summary;
    if (linkEl) linkEl.href = detailPath(record.id, pathsById);
  }

  buttons.forEach((btn, idx) => {
    btn.addEventListener("click", () => selectArtifact(btn.dataset.artifactId));
    btn.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      const offset = event.key === "ArrowDown" ? 1 : -1;
      const target = buttons[(idx + offset + buttons.length) % buttons.length];
      target.focus();
      selectArtifact(target.dataset.artifactId);
    });
  });

  selectArtifact(buttons[0].dataset.artifactId);
}

function renderFigures(recordsById, imagesById, pathsById) {
  const stripEl = document.getElementById("home-figures-strip");
  if (!stripEl) return;

  const cards = CURATED_FIGURES.map((item) => {
    const record = recordsById.get(item.id);
    if (!record) return null;

    const card = el("a", "vk-figure-card");
    card.href = detailPath(record.id, pathsById);

    const media = el("figure", "vk-figure-portrait");
    const image = imagesById.get(item.imageId);
    if (image?.path) {
      const img = document.createElement("img");
      img.src = `/${image.path}`;
      img.alt = image.alt || record.title;
      img.loading = "lazy";
      img.decoding = "async";
      media.append(img);
    }

    card.append(
      media,
      el("p", "vk-figure-era", item.eraLabel),
      el("h3", null, record.title),
      el("p", "vk-figure-role", record.summary),
    );
    return card;
  }).filter(Boolean);

  stripEl.replaceChildren(...cards);
}

async function init() {
  setupCompass();

  try {
    const allImageIds = [
      ...Object.values(CHRONICLE_FRAMES).map(item => item.imageId),
      ...CURATED_ARTIFACTS.map(item => item.imageId),
      ...CURATED_FIGURES.map(item => item.imageId),
    ];

    const [catalog, slugIndex, loadedImages] = await Promise.all([
      loadCatalog(),
      loadSlugIndex().catch(() => ({})),
      Promise.all(
        [...new Set(allImageIds)].map(async (id) => {
          try {
            return [id, await loadContent(id)];
          } catch {
            return [id, null];
          }
        }),
      ),
    ]);

    const recordsById = new Map(catalog.map(record => [record.id, record]));
    const pathsById = indexDetailPaths(slugIndex);
    const imagesById = new Map(loadedImages.filter(([, img]) => Boolean(img?.path)));

    setupChronicle(imagesById);
    setupArtifactBench(recordsById, imagesById, pathsById);
    renderFigures(recordsById, imagesById, pathsById);
  } catch (error) {
    console.warn("Không thể khởi tạo dữ liệu động trên Homepage:", error);
  }
}

init();
