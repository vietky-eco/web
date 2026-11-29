// Báo dữ liệu thiếu nhưng giữ phần có thể đọc và cho phép tải lại.
export function showDirectoryRecovery(anchor, text) {
  let notice = anchor.parentElement.querySelector(".vk-directory-recovery");
  if (!notice) {
    notice = document.createElement("div");
    notice.className = "vk-directory-recovery";
    notice.setAttribute("role", "status");
    const message = document.createElement("p");
    const retry = document.createElement("button");
    retry.type = "button";
    retry.textContent = "Tải lại danh sách";
    retry.addEventListener("click", () => location.reload());
    notice.append(message, retry);
    anchor.parentElement.insertAdjacentElement("afterend", notice);
  }
  notice.querySelector("p").textContent = text;
}

export function showFeaturedImage(image, source, fallback) {
  image.hidden = !source?.path;
  if (source?.path) image.src = `/${source.path}`;
  else image.removeAttribute("src");
  image.alt = source?.alt || fallback || "";
}
