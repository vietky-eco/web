import { loadContent } from "../core/content-loader.js";

// Chỉ gợi ý câu chuyện liên kết đúng với thực thể và trạng thái biên tập tương ứng.
export async function renderStoryLinks(container, entity, article) {
  if (!Array.isArray(entity.storyIds) || !entity.storyIds.length || !article) return;
  const current = new URL(location.href);
  const preview = ["localhost", "127.0.0.1", "[::1]"].includes(current.hostname) && current.searchParams.get("preview") === "1";
  if (!preview && (entity.status !== "published" || article.status !== "published")) return;
  const results = await Promise.allSettled(entity.storyIds.map(id => loadContent(id)));
  const stories = results.filter(result => result.status === "fulfilled").map(result => result.value)
    .filter(story => story.entityId === entity.id && story.articleId === article.id &&
      typeof story.title === "string" && story.title.trim() && (preview || story.status === "published"));
  if (!stories.length) return;
  const nav = document.createElement("nav");
  nav.className = "vk-detail-stories";
  nav.setAttribute("aria-label", "Câu chuyện liên quan");
  const heading = document.createElement("h2");
  heading.textContent = "Khám phá qua câu chuyện";
  nav.append(heading);
  for (const story of stories) {
    const url = new URL("../../cau-chuyen", import.meta.url);
    url.searchParams.set("id", story.id);
    if (preview) url.searchParams.set("preview", "1");
    const link = document.createElement("a");
    link.href = url.href;
    link.textContent = story.title;
    nav.append(link);
  }
  container.querySelector("#detail-summary").after(nav);
}
