import { loadContent } from "../core/content-loader.js";
import { renderStory } from "../engine/story-renderer.js";

const status = document.getElementById("story-status");
const container = document.getElementById("story-content");
async function initStory() {
  try {
    const url = new URL(window.location.href);
    const id = url.searchParams.get("id") || "sty0001";
    const story = await loadContent(id);
    const preview = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) && url.searchParams.get("preview") === "1";
    if (story.status !== "published" && !preview) {
      status.textContent = "Câu chuyện đang được biên tập. Mời bạn quay lại sau.";
      return;
    }
    await renderStory(container, story, { preview });
    document.title = `${story.title} | Việt Ký`;
    status.hidden = true;
  } catch {
    status.textContent = "Không tải được câu chuyện. Vui lòng kiểm tra đường dẫn hoặc thử lại sau.";
  }
}
initStory();
