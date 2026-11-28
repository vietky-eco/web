import { loadContent } from "../core/content-loader.js";

const supportedTypes = new Set(["hero", "narrative", "image"]);
const text = value => typeof value === "string" && value.trim().length > 0;

export function validateStory(story) {
  if (!story || !/^sty\d{4}$/.test(story.id) || !/^art\d{4}$/.test(story.articleId) ||
      !/^(evt|per|ppl|plc|cul)\d{4}$/.test(story.entityId) || !text(story.title) ||
      !["draft", "review", "published"].includes(story.status) || !Array.isArray(story.scenes) || !story.scenes.length) {
    throw new TypeError("Dữ liệu câu chuyện không hợp lệ.");
  }
  const ids = new Set();
  for (const scene of story.scenes) {
    if (!scene || !/^scn\d{3}$/.test(scene.id) || ids.has(scene.id) || !supportedTypes.has(scene.type) ||
        (scene.type === "image" && !/^img\d{4}$/.test(scene.imageId)) ||
        (scene.type === "narrative" && (!Array.isArray(scene.sectionIds) || !scene.sectionIds.length || scene.sectionIds.some(id => !/^sec\d{3}$/.test(id))))) {
      throw new TypeError("Cảnh trong câu chuyện không hợp lệ hoặc chưa được hỗ trợ.");
    }
    ids.add(scene.id);
  }
  return story;
}

function node(tag, className, value) {
  const result = document.createElement(tag);
  if (className) result.className = className;
  if (value) result.textContent = value;
  return result;
}

function safeHttp(value) {
  try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) ? url.href : null; } catch { return null; }
}

async function renderImage(id) {
  try {
    const image = await loadContent(id);
    if (!/^assets\/img\/img\d{4}\.(webp|png|jpe?g)$/.test(image.path) || !text(image.alt)) return null;
    const figure = node("figure", "story-image");
    const img = node("img");
    img.src = new URL(`../../${image.path}`, import.meta.url).href;
    img.alt = image.alt;
    img.loading = "lazy";
    img.addEventListener("error", () => figure.remove());
    figure.append(img);
    const caption = node("figcaption", "", [image.caption, image.credit, image.license].filter(Boolean).join(" · "));
    figure.append(caption);
    return figure;
  } catch { return null; }
}

export async function renderStory(container, input) {
  const story = validateStory(input);
  const article = await loadContent(story.articleId);
  if (article.entityId !== story.entityId) throw new Error("Bài viết không khớp câu chuyện.");
  const sections = new Map((article.sections || []).map(section => [section.id, section]));
  const fragment = document.createDocumentFragment();
  for (const scene of story.scenes) {
    const section = node("section", `story-scene story-scene--${scene.type}`);
    section.id = scene.id;
    if (scene.heading) section.append(node(scene.type === "hero" ? "h1" : "h2", "", scene.heading));
    if (scene.narration) section.append(node("p", "story-narration", scene.narration));
    if (scene.type === "narrative") {
      for (const id of scene.sectionIds) {
        const part = sections.get(id);
        if (!part || !text(part.body)) throw new Error(`Không tìm thấy nội dung ${id}.`);
        if (part.heading && part.heading !== scene.heading) section.append(node("h3", "", part.heading));
        part.body.split(/\n\s*\n/).filter(Boolean).forEach(paragraph => section.append(node("p", "", paragraph)));
      }
    }
    if (scene.type === "image") {
      const figure = await renderImage(scene.imageId);
      if (figure) section.append(figure);
    }
    fragment.append(section);
  }
  const references = await Promise.allSettled((story.sourceIds || []).map(id => loadContent(id)));
  const sources = node("section", "story-sources");
  const list = node("ul");
  references.filter(result => result.status === "fulfilled").forEach(({ value }) => {
    const url = safeHttp(value.url);
    if (!url) return;
    const item = node("li");
    const link = node("a", "", value.citation || value.title);
    link.href = url; link.target = "_blank"; link.rel = "noopener noreferrer";
    item.append(link); list.append(item);
  });
  if (list.children.length) { sources.append(node("h2", "", "Nguồn tư liệu"), list); fragment.append(sources); }
  container.replaceChildren(fragment);
}
