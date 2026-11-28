function el(doc, tag, className, text) {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function safeLink(doc, label, href) {
  if (typeof href !== "string" || !href.trim()) return el(doc, "span", "", label);
  try {
    const url = new URL(href, doc.baseURI);
    if (!["http:", "https:"].includes(url.protocol)) return el(doc, "span", "", label);
    const link = el(doc, "a", "", label);
    link.href = url.href;
    link.rel = "noopener noreferrer";
    return link;
  } catch {
    return el(doc, "span", "", label);
  }
}

export function isValidStageExplorer(explorer) {
  return Boolean(
    explorer &&
    typeof explorer === "object" &&
    !Array.isArray(explorer) &&
    typeof explorer.title === "string" &&
    explorer.title.trim() &&
    Array.isArray(explorer.stages) &&
    explorer.stages.length >= 2,
  );
}

export function initArticleStages(container, explorer, images = new Map()) {
  if (!isValidStageExplorer(explorer)) return;
  const doc = container.ownerDocument;
  const contentRoot = container.querySelector("#detail-content");
  if (!contentRoot) return;

  const anchor = explorer.afterSection
    ? container.querySelector(`#${explorer.afterSection}`)
    : null;

  const wrapper = el(doc, "aside", "vk-stage-explorer");
  wrapper.id = "detail-stage-explorer";
  wrapper.setAttribute("aria-labelledby", "vk-stage-explorer-title");

  const header = el(doc, "div", "vk-stage-header");
  header.append(el(doc, "p", "vk-stage-eyebrow", "Lược đồ & diễn biến tương tác"));
  const titleNode = el(doc, "h2", "vk-stage-title", explorer.title);
  titleNode.id = "vk-stage-explorer-title";
  header.append(titleNode);
  if (typeof explorer.intro === "string" && explorer.intro.trim()) {
    header.append(el(doc, "p", "vk-stage-intro", explorer.intro));
  }

  const timeline = el(doc, "div", "vk-stage-timeline");
  timeline.setAttribute("role", "tablist");
  timeline.setAttribute("aria-label", explorer.title);

  const stageGrid = el(doc, "div", "vk-stage-grid");
  const figure = el(doc, "figure", "vk-stage-figure");
  const mediaBox = el(doc, "div", "vk-stage-media");
  const img = el(doc, "img", "vk-stage-image");
  img.loading = "eager";
  img.decoding = "async";

  const zoomBtn = el(doc, "button", "vk-stage-zoom", "Phóng to tư liệu");
  zoomBtn.type = "button";
  zoomBtn.setAttribute("aria-haspopup", "dialog");
  mediaBox.append(img, zoomBtn);

  const figcaption = el(doc, "figcaption", "vk-stage-figcaption");
  figure.append(mediaBox, figcaption);

  const panel = el(doc, "div", "vk-stage-panel");
  const stepMeta = el(doc, "p", "vk-stage-step-meta");
  const stepTitle = el(doc, "h3", "vk-stage-step-title");
  const stepDesc = el(doc, "p", "vk-stage-step-desc");
  const highlightBox = el(doc, "div", "vk-stage-highlight");
  highlightBox.hidden = true;

  const controls = el(doc, "div", "vk-stage-controls");
  const prevBtn = el(doc, "button", "vk-stage-nav vk-stage-nav--prev", "Giai đoạn trước");
  prevBtn.type = "button";
  const progress = el(doc, "span", "vk-stage-progress");
  progress.setAttribute("aria-live", "polite");
  const nextBtn = el(doc, "button", "vk-stage-nav vk-stage-nav--next", "Giai đoạn tiếp");
  nextBtn.type = "button";
  controls.append(prevBtn, progress, nextBtn);

  panel.append(stepMeta, stepTitle, stepDesc, highlightBox, controls);
  stageGrid.append(figure, panel);

  const dialog = el(doc, "dialog", "vk-stage-dialog");
  dialog.setAttribute("aria-labelledby", "vk-stage-dialog-title");
  const dialogBar = el(doc, "div", "vk-stage-dialog-bar");
  const dialogTitle = el(doc, "h3", "vk-stage-dialog-title");
  dialogTitle.id = "vk-stage-dialog-title";
  const closeBtn = el(doc, "button", "vk-stage-dialog-close", "Đóng");
  closeBtn.type = "button";
  closeBtn.setAttribute("aria-label", "Đóng khung phóng to");
  dialogBar.append(dialogTitle, closeBtn);

  const dialogBody = el(doc, "div", "vk-stage-dialog-body");
  const dialogImg = el(doc, "img", "vk-stage-dialog-image");
  const dialogCaption = el(doc, "p", "vk-stage-dialog-caption");
  dialogBody.append(dialogImg, dialogCaption);
  dialog.append(dialogBar, dialogBody);

  wrapper.append(header, timeline, stageGrid, dialog);

  if (anchor && anchor.parentNode) {
    anchor.after(wrapper);
  } else {
    contentRoot.append(wrapper);
  }

  let activeIndex = 0;
  const tabButtons = [];

  function renderStage(index) {
    const safeIndex = Math.max(0, Math.min(index, explorer.stages.length - 1));
    activeIndex = safeIndex;
    const stage = explorer.stages[safeIndex];
    const media = images.get(stage.imageId);

    tabButtons.forEach((btn, idx) => {
      const selected = idx === safeIndex;
      btn.setAttribute("aria-selected", selected ? "true" : "false");
      btn.classList.toggle("is-active", selected);
    });

    stepMeta.textContent = `Giai đoạn ${safeIndex + 1} / ${explorer.stages.length} · ${stage.timeLabel}`;
    stepTitle.textContent = stage.title;
    stepDesc.textContent = stage.description;
    progress.textContent = `${safeIndex + 1} / ${explorer.stages.length}`;
    prevBtn.disabled = safeIndex === 0;
    nextBtn.disabled = safeIndex === explorer.stages.length - 1;

    if (typeof stage.highlight === "string" && stage.highlight.trim()) {
      highlightBox.textContent = stage.highlight;
      highlightBox.hidden = false;
    } else {
      highlightBox.textContent = "";
      highlightBox.hidden = true;
    }

    if (media?.path) {
      figure.hidden = false;
      figure.classList.toggle(
        "vk-stage-figure--portrait",
        Number.isInteger(media.height) && Number.isInteger(media.width) && media.height > media.width,
      );
      img.src = `/${media.path}`;
      img.alt = media.alt || stage.title;
      if (Number.isInteger(media.width) && Number.isInteger(media.height)) {
        img.width = media.width;
        img.height = media.height;
      }

      const captionText = stage.caption || media.caption || "";
      figcaption.textContent = captionText ? `${captionText} ` : "";
      if (media.credit && media.license) {
        if (media.licenseUrl) {
          figcaption.append(
            safeLink(doc, `Ảnh: ${media.credit}`, media.sourceUrl),
            doc.createTextNode(" · "),
            safeLink(doc, media.license, media.licenseUrl),
          );
        } else {
          figcaption.append(
            safeLink(doc, `Ảnh: ${media.credit} · ${media.license}`, media.sourceUrl),
          );
        }
      }

      dialogTitle.textContent = `${stage.timeLabel} — ${stage.title}`;
      dialogImg.src = `/${media.path}`;
      dialogImg.alt = media.alt || stage.title;
      dialogCaption.textContent = captionText;
    } else {
      figure.hidden = true;
    }
  }

  explorer.stages.forEach((stage, idx) => {
    const btn = el(doc, "button", "vk-stage-tab");
    btn.type = "button";
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", "false");
    btn.append(
      el(doc, "span", "vk-stage-tab-num", String(idx + 1).padStart(2, "0")),
      el(doc, "span", "vk-stage-tab-time", stage.timeLabel),
      el(doc, "span", "vk-stage-tab-title", stage.title),
    );
    btn.addEventListener("click", () => renderStage(idx));
    btn.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        const next = Math.min(explorer.stages.length - 1, idx + 1);
        renderStage(next);
        tabButtons[next]?.focus();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        const prev = Math.max(0, idx - 1);
        renderStage(prev);
        tabButtons[prev]?.focus();
      }
    });
    tabButtons.push(btn);
    timeline.append(btn);
  });

  prevBtn.addEventListener("click", () => renderStage(activeIndex - 1));
  nextBtn.addEventListener("click", () => renderStage(activeIndex + 1));

  function openZoom() {
    if (!dialog.open && typeof dialog.showModal === "function") {
      dialog.showModal();
      closeBtn.focus();
    }
  }

  zoomBtn.addEventListener("click", openZoom);
  img.addEventListener("click", openZoom);
  closeBtn.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  renderStage(0);
}
