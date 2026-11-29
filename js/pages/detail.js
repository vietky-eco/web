import { loadContent } from "../core/content-loader.js";
import {
  detailPath,
  indexDetailPaths,
  loadSlugIndex,
} from "../core/detail-routes.js";
import { renderArticle } from "../engine/article-renderer.js";
import { renderStoryLinks } from "../components/story-links.js";
import { initArticleContents } from "../components/article-contents.js";
import { initArticleGlossary } from "../components/article-glossary.js";
import { initArticleAudio, isValidArticleAudio } from "../components/article-audio.js";
import { initArticleStages, isValidStageExplorer } from "../components/article-stages.js";
import { initArticleDiscussion } from "../components/article-discussion.js";
import { DEMO_ADMIN_EVENT_ID, getDemoPublished } from "../core/demo-posts.js";

const CATEGORIES = {
  "/chuyen-su/su-kien": ["Sự kiện lịch sử", "CHUYỆN SỬ"],
  "/chuyen-su/nhan-vat": ["Nhân vật lịch sử", "CHUYỆN SỬ"],
  "/chuyen-su/cac-thoi-ky": ["Các thời kỳ", "CHUYỆN SỬ"],
  "/chuyen-su/dong-thoi-gian": ["Dòng thời gian", "CHUYỆN SỬ"],
  "/dau-xua/dia-danh": ["Địa danh lịch sử", "DẤU XƯA"],
  "/dau-xua/di-tich": ["Di tích & Kiến trúc", "DẤU XƯA"],
  "/dau-xua/hien-vat": ["Hiện vật lịch sử", "DẤU XƯA"],
  "/van-hoa/phong-tuc": ["Phong tục & Tập quán", "VĂN HÓA"],
  "/van-hoa/tin-nguong": ["Tín ngưỡng & Tôn giáo", "VĂN HÓA"],
  "/van-hoa/nghe-thuat": ["Nghệ thuật truyền thống", "VĂN HÓA"],
  "/van-hoa/le-hoi": ["Lễ hội & Đời sống", "VĂN HÓA"],
};
const LEGACY_PATHS = new Set([
  "/pages/detail.html",
  "/pages/detail",
  "/chi-tiet",
]);

class DetailRouteError extends Error {}

async function resolveRoute() {
  let path;
  try {
    path = decodeURI(window.location.pathname).replace(/\/+$/, "");
  } catch {
    throw new DetailRouteError("Đường dẫn bài viết không hợp lệ.");
  }

  if (LEGACY_PATHS.has(path)) {
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id)
      throw new DetailRouteError(
        "Đường dẫn chưa có ID bài viết. Hãy chọn một bài viết trong chuyên mục.",
      );
    // URL cũ vẫn đọc được ngay cả khi danh mục slug tạm thời không tải được.
    const index = await loadSlugIndex().catch(() => ({}));
    return {
      id,
      index,
      path: Object.keys(index).find((key) => index[key] === id) ?? path,
    };
  }

  const index = await loadSlugIndex();
  if (!Object.hasOwn(index, path)) {
    throw new DetailRouteError(
      "Không có bài viết tương ứng với đường dẫn này.",
    );
  }
  return { id: index[path], index, path };
}

function updateCategory(path, id) {
  const fallback = {
    evt: "/chuyen-su/su-kien",
    per: "/chuyen-su/cac-thoi-ky",
    ppl: "/chuyen-su/nhan-vat",
    plc: "/dau-xua/dia-danh",
  };
  const categoryPath = path.slice(0, path.lastIndexOf("/"));
  const href = Object.hasOwn(CATEGORIES, categoryPath)
    ? categoryPath
    : (fallback[id.slice(0, 3)] ?? "/");
  const [label, eyebrow] = CATEGORIES[href] ?? ["Trang chủ", "VIỆT KÝ"];
  const category = document.getElementById("detail-category-link");
  category.href = href;
  category.textContent = label;
  document.getElementById("detail-back-link").href = href;
  document.getElementById("detail-eyebrow").textContent = eyebrow;
}

async function loadSources(entity, article) {
  const ids = [
    ...new Set([...(entity.sourceIds ?? []), ...(article?.sourceIds ?? [])]),
  ];
  return Promise.all(
    ids.map(async (id) => {
      try {
        return await loadContent(id);
      } catch {
        return { id, unavailable: true };
      }
    }),
  );
}

async function loadArticleImages(article) {
  const ids = new Set([
    article?.coverImageId,
    article?.contextImageId,
    ...(article?.sections ?? []).map(section => section.imageId),
    ...(article?.stageExplorer?.stages ?? []).map(stage => stage.imageId),
  ]);
  ids.delete(undefined);
  const images = await Promise.all([...ids].map(async id => {
    const image = await loadContent(id).catch(() => null);
    if (!image) return [id, null];
    const sourceId = image.sourceIds?.[0];
    const source = sourceId ? await loadContent(sourceId).catch(() => null) : null;
    return [id, { ...image, sourceUrl: source?.url }];
  }));
  return new Map(images);
}

function showError(error) {
  const notFound =
    error instanceof DetailRouteError ||
    ["InvalidResourceIdError", "ResourceNotFoundError"].includes(error.name);
  const title = notFound ? "Không tìm thấy bài viết" : "Không thể tải bài viết";
  document.title = `${title} | Việt Ký`;
  document.getElementById("detail-error-title").textContent = title;
  document.getElementById("detail-error-message").textContent = error.message;
  document.getElementById("detail-error").hidden = false;
  document.getElementById("detail-article").hidden = true;
  document.getElementById("detail-back").hidden = true;
}

function initImmersiveSpreads(articleElement) {
  const doc = articleElement.ownerDocument;
  let spreadCount = 0;
  for (const container of articleElement.querySelectorAll("#detail-context, #detail-content > section")) {
    const portraitFigure = container.querySelector(":scope > figure.vk-detail-inline-image--portrait");
    const paragraphs = [...container.querySelectorAll(":scope > p")];
    if (!portraitFigure || paragraphs.length < 2) continue;
    const spread = doc.createElement("div");
    spread.className = "vk-immersive-spread";
    if (spreadCount % 2 === 1) spread.classList.add("vk-immersive-spread--reverse");
    spreadCount++;

    const proseCol = doc.createElement("div");
    proseCol.className = "vk-immersive-spread-prose";
    for (const p of paragraphs) proseCol.append(p);

    const mediaCol = doc.createElement("div");
    mediaCol.className = "vk-immersive-spread-media";
    mediaCol.append(portraitFigure);

    spread.append(proseCol, mediaCol);
    container.append(spread);
  }
}

function initPersonDossierHighlights(articleElement, entity, related, article) {
  const intro = articleElement.querySelector(".vk-detail-intro");
  if (!intro) return;
  intro.querySelector(".vk-person-dossier")?.remove();
  if (entity.type !== "person") return;

  const doc = articleElement.ownerDocument;
  const dossier = doc.createElement("div");
  dossier.className = "vk-person-dossier";

  const stats = doc.createElement("div");
  stats.className = "vk-person-dossier-facts";
  const sectionsCount = article?.sections?.length ?? 0;
  const facts = [];
  if (sectionsCount) facts.push(`${sectionsCount} phần tiểu sử`);
  if (related.length) facts.push(`${related.length} tư liệu liên kết`);
  if (article?.glossary?.length) facts.push(`${article.glossary.length} thuật ngữ chú giải`);

  for (const text of facts) {
    const badge = doc.createElement("span");
    badge.className = "vk-person-fact";
    badge.textContent = text;
    stats.append(badge);
  }
  if (facts.length) dossier.append(stats);

  if (related.length) {
    const nav = doc.createElement("nav");
    nav.className = "vk-person-milestones";
    nav.setAttribute("aria-label", "Dấu mốc và địa danh liên quan");

    const label = doc.createElement("p");
    label.className = "vk-person-milestones-label";
    label.textContent = "Dấu mốc & Địa danh gắn liền";
    nav.append(label);

    const list = doc.createElement("div");
    list.className = "vk-person-milestone-chips";
    for (const item of related.slice(0, 4)) {
      const chip = doc.createElement("a");
      chip.className = "vk-person-milestone-chip";
      chip.href = item.href;
      chip.textContent = item.label;
      list.append(chip);
    }
    nav.append(list);
    dossier.append(nav);
  }

  if (dossier.hasChildNodes()) intro.append(dossier);
}

async function initDetail() {
  try {
    const { id, index, path } = await resolveRoute();
    const entity = await loadContent(id);
    const demoPost = entity.id === DEMO_ADMIN_EVENT_ID ? getDemoPublished(entity.id) : null;
    const displayEntity = demoPost ? { ...entity, title: demoPost.title } : entity;
    let article = null;
    let articleUnavailable = false;
    if (demoPost) {
      article = {
        entityId: entity.id,
        title: demoPost.title,
        sections: [{ id: "demo-article", heading: "Nội dung bài viết", body: demoPost.content }],
      };
    } else if (entity.articleId) {
      try {
        article = await loadContent(entity.articleId);
        if (article.entityId !== entity.id) {
          article = null;
          articleUnavailable = true;
        }
      } catch {
        articleUnavailable = true;
      }
    }
    const relatedIds = new Set((entity.related ?? []).map(item => item.targetId));
    const personIds = [...new Set(entity.personIds ?? [])]
      .filter(personId => personId !== entity.id && !relatedIds.has(personId));
    const [sources, images, people, periods] = await Promise.all([
      loadSources(entity, article),
      loadArticleImages(article),
      Promise.all(personIds.map(personId => loadContent(personId).catch(() => null))),
      entity.type === "person" && !entity.time?.label && entity.periodIds?.length
        ? Promise.all(entity.periodIds.map(periodId => loadContent(periodId).catch(() => null)))
        : Promise.resolve([]),
    ]);
    const periodMeta = periods
      .filter(period => period?.title)
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99))
      .map(period => period.title)
      .join(" · ");
    const pathsById = indexDetailPaths(index);
    const related = (entity.related ?? []).map((item) => ({
      label: item.label || item.targetId,
      href: detailPath(item.targetId, pathsById),
    }));
    const articleElement = document.getElementById("detail-article");
    renderArticle(articleElement, displayEntity, article, {
      sources,
      related,
      people: people.filter(person => person?.type === "person" && person.title)
        .map(person => ({ label: person.title, href: detailPath(person.id, pathsById) })),
      cover: images.get(article?.coverImageId),
      sectionImages: images,
      meta: periodMeta,
    });
    if (demoPost) {
      const badge = document.createElement("span");
      badge.id = "detail-demo-badge";
      badge.className = "vk-detail-demo-badge";
      badge.textContent = "Bài viết demo";
      document.getElementById("detail-eyebrow").after(badge);
    }
    if (articleUnavailable) {
      const notice = document.createElement("div");
      notice.className = "vk-detail-recovery";
      notice.setAttribute("role", "status");
      const message = document.createElement("p");
      message.textContent = "Không tải được bài viết đầy đủ. Bạn vẫn có thể đọc tóm tắt và xem các nguồn bên dưới.";
      const retry = document.createElement("button");
      retry.type = "button";
      retry.textContent = "Tải lại bài viết";
      retry.addEventListener("click", () => location.reload());
      notice.append(message, retry);
      articleElement.querySelector("#detail-summary").after(notice);
      articleElement.querySelector("#detail-content .vk-detail-empty")?.remove();
    }
    if (entity.type === "culture" && ["phong-tuc", "tin-nguong", "nghe-thuat", "le-hoi", "di-tich"].includes(entity.categoryId) && entity.status !== "published") {
      const notice = document.createElement("p");
      notice.className = "vk-detail-draft-notice";
      notice.textContent = "Bản thảo đang chờ rà soát. Nội dung và nguồn tham khảo có thể được cập nhật.";
      articleElement.querySelector("#detail-summary").after(notice);
    }
    document.body.classList.toggle("vk-detail-page--hoa-lu", entity.id === "plc0001");
    document.body.classList.toggle("vk-detail-page--person", entity.type === "person");
    initPersonDossierHighlights(articleElement, entity, related, article);
    const coverImage = document.getElementById("detail-cover-image");
    if (coverImage) coverImage.loading = entity.type === "person" ? "eager" : "lazy";
    document.body.classList.toggle(
      "vk-detail-page--sidebar",
      ["plc0001", "evt0001", "evt0002", "ppl0001", "evt0004", "evt0010"].includes(entity.id) ||
      Boolean(article?.sections?.length) ||
      article?.presentation === "immersive",
    );
    document.body.classList.toggle(
      "vk-detail-page--immersive",
      article?.presentation === "immersive",
    );
    updateCategory(path, id);
    document.title = `${displayEntity.title} | Việt Ký`;
    document.querySelector('meta[name="description"]').content =
      entity.summary || entity.title;
    document.getElementById("detail-breadcrumb-current").textContent =
      displayEntity.title;
    articleElement.hidden = false;
    document.getElementById("detail-back").hidden = false;
    renderStoryLinks(articleElement, entity, article);
    initArticleContents(articleElement);
    if (article?.glossary?.length) {
      articleElement.classList.add("vk-detail-article--glossary");
      initArticleGlossary(articleElement, article.glossary);
    }
    if (isValidArticleAudio(article?.audio)) {
      initArticleAudio(articleElement, article.audio);
    }
    if (article?.presentation === "immersive") {
      initImmersiveSpreads(articleElement);
    }
    if (isValidStageExplorer(article?.stageExplorer)) {
      initArticleStages(articleElement, article.stageExplorer, images);
    }
    initArticleDiscussion(articleElement, entity.id);
  } catch (error) {
    showError(error);
  } finally {
    document.getElementById("detail-loading").hidden = true;
  }
}

initDetail();
