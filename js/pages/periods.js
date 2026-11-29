import { loadContent } from "../core/content-loader.js";
import { detailPath, indexDetailPaths, loadSlugIndex } from "../core/detail-routes.js";

const DYNASTY_DOSSIERS = [
  {
    id: "per0001",
    eraTag: "Dựng nền tự chủ",
    duration: "12 năm",
    nationalName: "Đại Cồ Việt",
    capitalLabel: "Hoa Lư (Ninh Bình)",
    hallmark: "Thống nhất 12 sứ quân · Tiền Thái Bình Hưng Bảo",
    achievements: [
      "Dẹp loạn 12 sứ quân, thống nhất đất nước năm 968.",
      "Đặt quốc hiệu Đại Cồ Việt, niên hiệu Thái Bình (970).",
      "Đúc tiền đồng Thái Bình Hưng Bảo – đồng tiền bản địa đầu tiên.",
    ],
    defense: "Dựa địa thế núi đá Hoa Lư phòng ngự vững chắc trước sức ép phương Bắc.",
    fallbackImageId: "img0006",
  },
  {
    id: "per0002",
    eraTag: "Giữ nước & Khuyến nông",
    duration: "29 năm",
    nationalName: "Đại Cồ Việt",
    capitalLabel: "Hoa Lư (Ninh Bình)",
    hallmark: "Phá Tống 981 · Lễ tịch điền khuyến nông",
    achievements: [
      "Tổ chức lễ tịch điền đầu tiên (987) mở đầu truyền thống khuyến nông.",
      "Đào vét kênh ngòi, phát triển giao thông thủy bộ và đúc tiền Thiên Phúc.",
      "Giữ vững bang giao hòa hiếu với nhà Tống sau chiến tranh.",
    ],
    defense: "Đẩy lùi cuộc tiến công của nhà Tống năm 981. Năm 982, Lê Đại Hành tiến quân sang Champa.",
    fallbackImageId: "img0008",
  },
  {
    id: "per0003",
    eraTag: "Kỷ nguyên văn hiến Thăng Long",
    duration: "216 năm",
    nationalName: "Đại Cồ Việt → Đại Việt (1054)",
    capitalLabel: "Hoa Lư → Thăng Long (1010)",
    hallmark: "Chiếu dời đô · Hình thư 1042 · Văn Miếu 1070",
    achievements: [
      "Dời đô ra Thăng Long (1010) mở rộng tầm vóc quốc gia.",
      "Ban hành bộ luật Hình thư (1042) và đổi quốc hiệu Đại Việt (1054).",
      "Dựng Văn Miếu (1070), mở khoa thi đầu tiên (1075), phát triển nghệ thuật Lý.",
    ],
    defense: "Chủ động tập kích châu Ung – Khâm – Liêm rồi đại thắng quân Tống tại phòng tuyến sông Như Nguyệt (1077).",
    fallbackImageId: "img0016",
  },
  {
    id: "per0004",
    eraTag: "Hào khí Đông A",
    duration: "175 năm",
    nationalName: "Đại Việt",
    capitalLabel: "Thăng Long (Hà Nội)",
    hallmark: "Ba lần thắng Mông – Nguyên · Thiền phái Trúc Lâm",
    achievements: [
      "Xây dựng chế độ Thái thượng hoàng và chính sách ngụ binh ư nông.",
      "Đắp đê quai vạc bảo vệ nông nghiệp đồng bằng Bắc Bộ.",
      "Sáng lập Thiền phái Trúc Lâm, phát triển chữ Nôm và quốc sử (Lê Văn Hưu).",
    ],
    defense: "Đẩy lùi ba cuộc tiến công của quân Mông – Nguyên, với các trận Đông Bộ Đầu, Hàm Tử, Chương Dương và Bạch Đằng.",
    coverImageId: "img0057",
    fallbackImageId: "img0024",
  },
];

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderChapters(container, dossiers, entitiesById, imagesById, pathsById) {
  const articles = dossiers.map((dossier, idx) => {
    const entity = entitiesById.get(dossier.id);
    if (!entity) return null;

    const article = el("article", idx % 2 === 1 ? "vk-per-chapter vk-per-chapter--reverse" : "vk-per-chapter");
    article.id = `chapter-${dossier.id}`;

    const head = el("header", "vk-per-chapter-head");
    head.append(el("span", "vk-per-chapter-ordinal", dossier.eraTag));
    const badges = el("div", "vk-per-chapter-badges");
    badges.append(
      el("span", "vk-per-pill", dossier.duration),
      el("span", "vk-per-pill", dossier.capitalLabel),
    );
    head.append(badges);

    const grid = el("div", "vk-per-chapter-grid");
    const media = el("figure", "vk-per-chapter-media");
    const image = imagesById.get(dossier.coverImageId) ??
      imagesById.get(entity.coverImageId) ?? imagesById.get(dossier.fallbackImageId);
    if (image?.path) {
      const img = document.createElement("img");
      img.src = `/${image.path}`;
      img.alt = image.alt || entity.title;
      img.loading = idx === 0 ? "eager" : "lazy";
      img.decoding = "async";
      media.append(img);
      if (image.caption) {
        const credit = [image.credit, image.license].filter(Boolean).join(" · ");
        const caption = [image.caption, credit].filter(Boolean).join(" ");
        img.title = caption;
        media.append(el("figcaption", "vk-per-image-caption", caption));
      }
    }

    const body = el("div", "vk-per-chapter-body");
    body.append(
      el("h2", "vk-per-chapter-title", entity.title),
      el("p", "vk-per-chapter-summary", entity.summary),
    );

    const specs = el("dl", "vk-per-specs");
    const specItems = [
      ["Quốc hiệu", dossier.nationalName],
      ["Kinh đô", dossier.capitalLabel],
      ["Dấu ấn chính", dossier.hallmark],
    ];
    for (const [label, value] of specItems) {
      const box = el("div", "vk-per-spec");
      box.append(el("dt", null, label), el("dd", null, value));
      specs.append(box);
    }
    body.append(specs);

    if (Array.isArray(entity.related) && entity.related.length) {
      const list = el("ul", "vk-per-links");
      list.setAttribute("aria-label", `Tư liệu tiêu biểu ${entity.title}`);
      for (const item of entity.related.slice(0, 4)) {
        const li = el("li");
        const link = el("a", null, item.label || item.targetId);
        link.href = detailPath(item.targetId, pathsById);
        li.append(link);
        list.append(li);
      }
      body.append(list);
    }

    const actions = el("div", "vk-per-actions");
    const cta = el("a", "vk-per-cta", "Khám phá triều đại →");
    cta.href = detailPath(dossier.id, pathsById);
    const timelineLink = el("a", "vk-per-secondary", "Xem sự kiện thời kỳ");
    timelineLink.href = `/chuyen-su/dong-thoi-gian?period=${encodeURIComponent(dossier.id)}`;
    actions.append(cta, timelineLink);
    body.append(actions);

    grid.append(media, body);
    article.append(head, grid);
    return article;
  }).filter(Boolean);

  container.replaceChildren(...articles);
}

function renderComparisonTable(tbody, dossiers, entitiesById, pathsById) {
  const rows = dossiers.map((dossier) => {
    const entity = entitiesById.get(dossier.id);
    if (!entity) return null;

    const tr = el("tr");

    const tdDynasty = el("td", "vk-per-table-col-dynasty");
    const link = el("a", "vk-per-table-dynasty", entity.title.replace(/\s*\([^)]*\)$/, ""));
    link.href = detailPath(dossier.id, pathsById);
    const spanText = entity.title.match(/\(([^)]+)\)/)?.[1] || dossier.duration;
    tdDynasty.append(link, el("span", "vk-per-table-span", `${spanText} · ${dossier.duration}`));

    const tdCapital = el("td", "vk-per-table-col-meta");
    tdCapital.dataset.label = "Quốc hiệu & Kinh đô";
    tdCapital.append(
      el("strong", "vk-per-table-nation", dossier.nationalName),
      el("span", "vk-per-table-capital", dossier.capitalLabel),
    );

    const tdAchievements = el("td");
    tdAchievements.dataset.label = "Thành tựu & Đóng góp";
    const ul = el("ul", "vk-per-table-list");
    for (const point of dossier.achievements) {
      ul.append(el("li", null, point));
    }
    tdAchievements.append(ul);

    const tdDef = el("td", null, dossier.defense);
    tdDef.dataset.label = "Dấu ấn giữ nước";

    tr.append(tdDynasty, tdCapital, tdAchievements, tdDef);
    return tr;
  }).filter(Boolean);

  tbody.replaceChildren(...rows);
}

async function init() {
  const chaptersEl = document.getElementById("periods-chapters");
  const compareBodyEl = document.getElementById("periods-compare-body");
  if (!chaptersEl || !compareBodyEl) return;

  try {
    const [slugIndex, entities] = await Promise.all([
      loadSlugIndex().catch(() => ({})),
      Promise.all(DYNASTY_DOSSIERS.map(item => loadContent(item.id).catch(() => null))),
    ]);

    const pathsById = indexDetailPaths(slugIndex);
    const entitiesById = new Map(entities.filter(Boolean).map(entity => [entity.id, entity]));
    const imageIds = [
      ...new Set(
        DYNASTY_DOSSIERS.flatMap(item => [
          item.coverImageId, entitiesById.get(item.id)?.coverImageId, item.fallbackImageId,
        ]).filter(Boolean),
      ),
    ];

    const imageEntries = await Promise.all(
      imageIds.map(async (id) => {
        try {
          return [id, await loadContent(id)];
        } catch {
          return [id, null];
        }
      }),
    );
    const imagesById = new Map(imageEntries.filter(([, img]) => img?.path));

    renderChapters(chaptersEl, DYNASTY_DOSSIERS, entitiesById, imagesById, pathsById);
    renderComparisonTable(compareBodyEl, DYNASTY_DOSSIERS, entitiesById, pathsById);
  } catch (error) {
    console.warn("Không thể tải dữ liệu Các thời kỳ:", error);
  }
}

init();
