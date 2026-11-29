import "../../assets/vendor/lucide/lucide.min.js";
import { loadCatalog } from "../core/catalog-loader.js";
import { loadContent } from "../core/content-loader.js";
import { detailPath, indexDetailPaths, loadSlugIndex } from "../core/detail-routes.js";

const EXPLORE_ICONS = {
  heritage: "landmark",
  culture: "flower-2",
  story: "route",
  place: "map-pin",
  architecture: "landmark",
  artifact: "drum",
  map: "map",
  custom: "hand-heart",
  belief: "flame",
  art: "drama",
  festival: "flag-triangle-right",
  timeline: "list-ordered",
  period: "layers",
  event: "calendar-days",
  person: "contact-round",
  quiz: "award",
  sources: "book-open",
};

const DYNASTY_META = {
  per0001: {
    seal: "968 – 980",
    kicker: "Cố đô Hoa Lư · Nhà Đinh",
    title: "Thời Đinh (968–980)",
    summary: "Đinh Bộ Lĩnh dẹp loạn mười hai sứ quân, dựng nước Đại Cồ Việt, đặt kinh đô Hoa Lư và đúc tiền Thái Bình Hưng Bảo.",
    imageId: "img0006",
    highlights: ["evt0001", "ppl0001", "cul0002"],
  },
  per0002: {
    seal: "980 – 1009",
    kicker: "Chuyển giao Hoa Lư · Nhà Tiền Lê",
    title: "Thời Tiền Lê (980–1009)",
    summary: "Lê Hoàn lên ngôi trước nguy cơ ngoại xâm, đại thắng quân Tống năm 981 và mở rộng bang giao, nông nghiệp lễ tịch điền.",
    imageId: "img0042",
    highlights: ["evt0004", "ppl0002", "evt0005"],
  },
  per0003: {
    seal: "1009 – 1225",
    kicker: "Kinh đô Thăng Long · Nhà Lý",
    title: "Thời Lý (1009–1225)",
    summary: "Lý Công Uẩn dời đô ra Thăng Long, ban hành Hình thư, dựng Văn Miếu và đánh thắng quân Tống trên phòng tuyến Như Nguyệt.",
    imageId: "img0016",
    highlights: ["evt0010", "ppl0003", "plc0006"],
  },
  per0004: {
    seal: "1225 – 1400",
    kicker: "Hào khí Đông A · Nhà Trần",
    title: "Thời Trần (1225–1400)",
    summary: "Ba lần đánh tan quân xâm lược Mông – Nguyên với đỉnh cao Hàm Tử, Chương Dương và trận thủy chiến Bạch Đằng năm 1288.",
    imageId: "img0021",
    highlights: ["evt0009", "ppl0006", "cul0006"],
  },
};

const SHOWCASE_GROUPS = {
  all: [
    { id: "evt0001", fallbackImageId: "img0006", typeLabel: "Sự kiện · 968" },
    { id: "plc0002", fallbackImageId: "img0016", typeLabel: "Địa danh · Thăng Long" },
    { id: "cul0002", fallbackImageId: "img0005", typeLabel: "Hiện vật · Tiền cổ" },
    { id: "ppl0001", fallbackImageId: "img0029", typeLabel: "Nhân vật · Khai quốc" },
    { id: "evt0009", fallbackImageId: "img0021", typeLabel: "Sự kiện · 1288" },
    { id: "cul0005", fallbackImageId: "img0020", typeLabel: "Hiện vật · Thời Lý" },
  ],
  place: [
    { id: "plc0001", fallbackImageId: "img0001", typeLabel: "Địa danh · Kinh đô đầu" },
    { id: "plc0002", fallbackImageId: "img0016", typeLabel: "Địa danh · Kinh thành" },
    { id: "plc0003", fallbackImageId: "img0015", typeLabel: "Địa danh · Chiến địa" },
    { id: "plc0005", fallbackImageId: "img0038", typeLabel: "Địa danh · Đá xếp" },
    { id: "plc0006", fallbackImageId: "img0039", typeLabel: "Địa danh · Giáo dục" },
    { id: "plc0008", fallbackImageId: "img0040", typeLabel: "Địa danh · Phòng tuyến" },
  ],
  event: [
    { id: "evt0001", fallbackImageId: "img0006", typeLabel: "Sự kiện · 968" },
    { id: "evt0004", fallbackImageId: "img0015", typeLabel: "Sự kiện · 981" },
    { id: "evt0005", fallbackImageId: "img0042", typeLabel: "Sự kiện · 982" },
    { id: "evt0010", fallbackImageId: "img0016", typeLabel: "Sự kiện · 1010" },
    { id: "evt0011", fallbackImageId: "img0032", typeLabel: "Sự kiện · 1042" },
    { id: "evt0009", fallbackImageId: "img0021", typeLabel: "Sự kiện · 1288" },
  ],
  culture: [
    { id: "cul0001", fallbackImageId: "img0002", typeLabel: "Hiện vật · Vật liệu thành" },
    { id: "cul0002", fallbackImageId: "img0005", typeLabel: "Hiện vật · Tiền đồng" },
    { id: "cul0003", fallbackImageId: "img0009", typeLabel: "Hiện vật · Đá khắc kinh" },
    { id: "cul0004", fallbackImageId: "img0018", typeLabel: "Hiện vật · Thư tịch" },
    { id: "cul0005", fallbackImageId: "img0020", typeLabel: "Hiện vật · Điêu khắc Lý" },
    { id: "cul0006", fallbackImageId: "img0024", typeLabel: "Hiện vật · Thủy chiến" },
  ],
  person: [
    { id: "ppl0001", fallbackImageId: "img0029", typeLabel: "Nhân vật · Thời Đinh" },
    { id: "ppl0002", fallbackImageId: "img0030", typeLabel: "Nhân vật · Thời Tiền Lê" },
    { id: "ppl0003", fallbackImageId: "img0031", typeLabel: "Nhân vật · Thời Lý" },
    { id: "ppl0015", fallbackImageId: "img0032", typeLabel: "Nhân vật · Thời Lý" },
    { id: "ppl0016", fallbackImageId: "img0033", typeLabel: "Nhân vật · Thời Lý" },
    { id: "ppl0006", fallbackImageId: "img0036", typeLabel: "Nhân vật · Thời Trần" },
  ],
};

function renderExploreIcons(root) {
  root.querySelectorAll("[data-vk-graphic]").forEach((element) => {
    const iconName = EXPLORE_ICONS[element.dataset.vkGraphic];
    if (!iconName) return;
    const icon = document.createElement("i");
    icon.dataset.lucide = iconName;
    element.replaceChildren(icon);
  });

  if (globalThis.lucide?.createIcons) {
    globalThis.lucide.createIcons({
      root,
      attrs: {
        "stroke-width": 1.75,
        "aria-hidden": "true",
        focusable: "false",
      },
    });
  }
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

async function loadImageMap(ids) {
  const uniqueIds = [...new Set(ids.filter(Boolean))];
  const entries = await Promise.all(
    uniqueIds.map(async (id) => {
      try {
        return [id, await loadContent(id)];
      } catch {
        return [id, null];
      }
    }),
  );
  return new Map(entries.filter(([, img]) => img && typeof img.path === "string" && img.path.trim()));
}

async function loadRecordImages(ids, imagesById) {
  const recordCoverById = new Map();
  const extraImageIds = [];

  await Promise.all(
    ids.map(async (id) => {
      try {
        const doc = await loadContent(id);
        const imageId = doc.coverImageId ?? doc.images?.[0] ?? null;
        if (imageId) {
          recordCoverById.set(id, imageId);
          if (!imagesById.has(imageId)) extraImageIds.push(imageId);
        }
      } catch {
        // Giữ fallbackImageId nếu không tải được chi tiết bản ghi.
      }
    }),
  );

  if (extraImageIds.length > 0) {
    const extraMap = await loadImageMap(extraImageIds);
    for (const [id, img] of extraMap) {
      imagesById.set(id, img);
    }
  }

  return recordCoverById;
}

function setupDynastyLens({ recordsById, imagesById, pathsById }) {
  const lensEl = document.querySelector(".vk-exp-lens");
  const tabs = [...document.querySelectorAll(".vk-exp-lens-tab[data-dynasty]")];
  const imgEl = document.getElementById("exp-lens-img");
  const imageCaption = document.getElementById("exp-lens-image-caption");
  const sealEl = document.getElementById("exp-lens-seal");
  const kickerEl = document.getElementById("exp-lens-kicker");
  const titleEl = document.getElementById("exp-lens-title");
  const summaryEl = document.getElementById("exp-lens-summary");
  const highlightsEl = document.getElementById("exp-lens-highlights");
  const timelineLinkEl = document.getElementById("exp-lens-timeline-link");
  const detailLinkEl = document.getElementById("exp-lens-detail-link");

  if (!tabs.length || !imgEl || !titleEl) return;

  const order = tabs.map(tab => tab.dataset.dynasty);
  const DURATION_MS = 3500;
  let activeId = order[0];
  let paused = false;
  let elapsed = 0;
  let lastTick = performance.now();

  function renderDynasty(periodId) {
    const meta = DYNASTY_META[periodId];
    if (!meta) return;
    activeId = periodId;
    elapsed = 0;
    if (lensEl) lensEl.style.setProperty("--vk-lens-progress", "0");

    tabs.forEach((tab) => {
      const active = tab.dataset.dynasty === periodId;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });

    const image = imagesById.get(meta.imageId);
    if (image) {
      imgEl.src = `/${image.path}`;
      imgEl.alt = image.alt || meta.title;
    }
    if (imageCaption) imageCaption.hidden = image?.id !== "img0042";

    if (sealEl) sealEl.textContent = meta.seal;
    if (kickerEl) kickerEl.textContent = meta.kicker;
    titleEl.textContent = meta.title;
    if (summaryEl) summaryEl.textContent = meta.summary;

    if (highlightsEl) {
      highlightsEl.replaceChildren(
        ...meta.highlights
          .map((id) => {
            const record = recordsById.get(id);
            if (!record) return null;
            const li = el("li");
            const link = el("a", null, record.title);
            link.href = detailPath(id, pathsById);
            li.append(link);
            return li;
          })
          .filter(Boolean),
      );
    }

    if (timelineLinkEl) timelineLinkEl.href = `/chuyen-su/dong-thoi-gian?period=${encodeURIComponent(periodId)}`;
    if (detailLinkEl) detailLinkEl.href = detailPath(periodId, pathsById);
  }

  function tick(now) {
    const dt = now - lastTick;
    lastTick = now;

    if (!paused && !document.hidden && order.length > 1) {
      elapsed += dt;
      const ratio = Math.min(1, elapsed / DURATION_MS);
      if (lensEl) lensEl.style.setProperty("--vk-lens-progress", ratio.toFixed(4));

      if (elapsed >= DURATION_MS) {
        const nextIndex = (order.indexOf(activeId) + 1) % order.length;
        renderDynasty(order[nextIndex]);
      }
    }

    requestAnimationFrame(tick);
  }

  if (lensEl) {
    lensEl.addEventListener("mouseenter", () => {
      paused = true;
    });
    lensEl.addEventListener("mouseleave", () => {
      paused = false;
      lastTick = performance.now();
    });
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener("click", () => {
      renderDynasty(tab.dataset.dynasty);
      lastTick = performance.now();
    });
    tab.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const offset = event.key === "ArrowRight" ? 1 : -1;
      const target = tabs[(idx + offset + tabs.length) % tabs.length];
      target.focus();
      renderDynasty(target.dataset.dynasty);
      lastTick = performance.now();
    });
  });

  renderDynasty("per0001");
  requestAnimationFrame(tick);
}

function setupShowcase({ recordsById, recordCoverById, imagesById, pathsById }) {
  const filterButtons = [...document.querySelectorAll(".vk-exp-filter-btn[data-collection]")];
  const grid = document.getElementById("exp-showcase-grid");
  if (!grid) return;

  function renderCollection(collectionKey) {
    const items = SHOWCASE_GROUPS[collectionKey] ?? SHOWCASE_GROUPS.all;

    filterButtons.forEach((btn) => {
      const active = btn.dataset.collection === collectionKey;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    const cards = items
      .map((item) => {
        const record = recordsById.get(item.id);
        if (!record) return null;

        const card = el("a", "vk-exp-showcase-card");
        card.href = detailPath(record.id, pathsById);

        const imageId = recordCoverById.get(record.id) ?? item.fallbackImageId;
        const image = imagesById.get(imageId);
        const isPortrait = Boolean(
          image &&
          Number.isFinite(image.width) &&
          Number.isFinite(image.height) &&
          image.height > image.width,
        );

        const media = el(
          "figure",
          isPortrait ? "vk-exp-showcase-media vk-exp-showcase-media--portrait" : "vk-exp-showcase-media",
        );

        if (image) {
          const img = document.createElement("img");
          img.src = `/${image.path}`;
          img.alt = image.alt || record.title;
          img.loading = "lazy";
          img.decoding = "async";
          media.append(img);
          if (image.id === "img0042") {
            media.append(el("figcaption", "vk-exp-image-caption", "Tranh minh họa"));
          }
        }

        const body = el("div", "vk-exp-showcase-body");
        body.append(
          el("p", "vk-exp-showcase-meta", item.typeLabel),
          el("h3", null, record.title),
          el("p", "vk-exp-showcase-summary", record.summary),
        );

        card.append(media, body);
        return card;
      })
      .filter(Boolean);

    grid.replaceChildren(...(cards.length ? cards : [
      el("p", "vk-exp-showcase-message", "Nội dung tuyển tập đang được biên tập."),
    ]));
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => renderCollection(btn.dataset.collection));
  });

  renderCollection("all");
}

async function init() {
  const main = document.getElementById("main-content");
  if (main) renderExploreIcons(main);

  try {
    const showcaseIds = new Set(Object.values(SHOWCASE_GROUPS).flat().map(item => item.id));
    const dynastyImageIds = Object.values(DYNASTY_META).map(item => item.imageId);
    const fallbackImageIds = [
      ...new Set(Object.values(SHOWCASE_GROUPS).flat().map(item => item.fallbackImageId)),
    ];

    const [catalog, slugIndex, initialImages] = await Promise.all([
      loadCatalog().catch(() => null),
      loadSlugIndex().catch(() => ({})),
      loadImageMap([...dynastyImageIds, ...fallbackImageIds]),
    ]);

    const url = new URL(window.location.href);
    const localPreview = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
      url.searchParams.get("preview") !== "0";
    const recordsById = new Map((catalog ?? [])
      .filter(record => record.status === "published" || localPreview)
      .map(record => [record.id, record]));
    const pathsById = indexDetailPaths(slugIndex);

    setupDynastyLens({
      recordsById,
      imagesById: initialImages,
      pathsById,
    });

    if (!catalog) {
      document.getElementById("exp-showcase-grid")?.replaceChildren(
        el("p", "vk-exp-showcase-message", "Chưa tải được tuyển tập. Bạn có thể tải lại trang."),
      );
      return;
    }

    // Tuyển tập hiển thị các mục đã được chọn riêng cho trang Khám phá.
    const showcaseRecordsById = new Map(catalog
      .filter(record => showcaseIds.has(record.id))
      .map(record => [record.id, record]));
    const recordCoverById = await loadRecordImages([...showcaseRecordsById.keys()], initialImages);

    setupShowcase({
      recordsById: showcaseRecordsById,
      recordCoverById,
      imagesById: initialImages,
      pathsById,
    });
  } catch (error) {
    console.warn("Không thể khởi tạo dữ liệu động cho trang Khám phá:", error);
  }
}

init();
