import { createQuizSession, loadQuiz } from "../features/quiz.js";
import { loadContent } from "../core/content-loader.js";
import { detailPath, indexDetailPaths, loadSlugIndex } from "../core/detail-routes.js";

const app = document.getElementById("quiz-app");
const status = document.getElementById("quiz-status");
let session;
let paths = new Map();
let renderVersion = 0;
let showDraftSources = false;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text, className, action) {
  const control = element("button", className, text);
  control.type = "button";
  control.addEventListener("click", action);
  return control;
}

async function appendSources(target, ids, version) {
  const results = await Promise.allSettled(ids.map(id => loadContent(id)));
  if (version !== renderVersion) return;
  const sources = results.filter(result => result.status === "fulfilled")
    .map(result => result.value).filter(source => showDraftSources || source.status === "published");
  if (!sources.length) return;
  const list = element("ul", "quiz-sources");
  sources.forEach(source => {
    const item = element("li");
    try {
      const url = new URL(source.url);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return;
      const link = element("a", "", source.title || "Nguồn tham khảo");
      link.href = url.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      item.append(link);
      list.append(item);
    } catch { /* Bỏ qua nguồn thiếu URL hợp lệ. */ }
  });
  if (list.children.length) target.append(element("p", "quiz-source-label", "Nguồn tham khảo"), list);
}

function render({ focus = false } = {}) {
  const version = ++renderVersion;
  const state = session.getState();
  app.replaceChildren();
  if (state.complete) {
    app.append(element("p", "quiz-step", "HOÀN THÀNH"));
    const title = element("h2", "quiz-question", "Bạn đã hoàn thành!");
    title.tabIndex = -1;
    app.append(title, element("p", "quiz-result", `${state.score} / ${state.total} câu trả lời đúng`),
      element("p", "quiz-result-note", "Xem lại từng câu để tiếp tục tìm hiểu."));
    const review = element("section", "quiz-review");
    review.setAttribute("aria-labelledby", "quiz-review-title");
    const reviewTitle = element("h3", "quiz-review-title", "Xem lại câu trả lời");
    reviewTitle.id = "quiz-review-title";
    const list = element("ol", "quiz-review-list");
    for (const item of state.review) {
      const row = element("li", "quiz-review-item");
      const heading = element("h4", "", item.question);
      const result = element("p", "quiz-review-result", item.correct ? "Trả lời đúng" : "Chưa đúng");
      const answer = element("p", "", `Bạn chọn: ${item.selected}`);
      row.append(heading, result, answer);
      if (!item.correct) row.append(element("p", "", `Đáp án đúng: ${item.correctAnswer}`));
      row.append(element("p", "", item.explanation));
      const link = element("a", "quiz-detail-link", "Đọc thêm về câu này →");
      link.href = detailPath(item.entityId, paths);
      row.append(link);
      list.append(row);
    }
    review.append(reviewTitle, list);
    app.append(review, button("Chơi lại", "quiz-primary", () => { session.reset(); render({ focus: true }); }));
    if (focus) title.focus();
    return;
  }

  const top = element("div", "quiz-top");
  top.append(element("p", "quiz-step", `CÂU ${state.index + 1} / ${state.total}`), element("p", "quiz-score", `Đúng ${state.score} câu`));
  const progress = element("progress", "quiz-progress");
  progress.max = state.total;
  progress.value = state.index + (state.feedback ? 1 : 0);
  progress.setAttribute("aria-label", "Tiến độ trả lời");
  const form = element("form", "quiz-form");
  const fieldset = element("fieldset", "quiz-choices");
  const legend = element("legend", "quiz-question", state.question.text);
  fieldset.append(legend);
  state.question.options.forEach((choice, index) => {
    const label = element("label", "quiz-choice");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "answer";
    input.value = String(index);
    input.required = true;
    input.disabled = Boolean(state.feedback);
    input.checked = state.selected === index;
    label.append(input, element("span", "", choice));
    if (state.feedback && index === state.feedback.correctIndex) label.classList.add("is-correct");
    if (state.feedback && state.selected === index && !state.feedback.correct) label.classList.add("is-incorrect");
    fieldset.append(label);
  });
  form.append(fieldset);
  if (!state.feedback) {
    const submit = element("button", "quiz-primary", "Kiểm tra đáp án");
    submit.type = "submit";
    form.append(submit);
    form.addEventListener("submit", event => {
      event.preventDefault();
      const selected = form.querySelector('input[name="answer"]:checked');
      if (selected) { session.answer(Number(selected.value)); render({ focus: true }); }
    });
  } else {
    const feedback = element("div", "quiz-feedback");
    feedback.setAttribute("role", "status");
    const feedbackTitle = element("h3", "", state.feedback.correct ? "Chính xác" : "Chưa đúng");
    feedbackTitle.tabIndex = -1;
    feedback.append(feedbackTitle);
    if (!state.feedback.correct) feedback.append(element("p", "", `Đáp án đúng: ${state.feedback.correctAnswer}`));
    feedback.append(element("p", "", state.feedback.explanation));
    const link = element("a", "quiz-detail-link", "Đọc thêm về sự kiện →");
    link.href = detailPath(state.feedback.entityId, paths);
    feedback.append(link);
    form.append(feedback, button(state.index + 1 === state.total ? "Xem kết quả" : "Câu tiếp theo", "quiz-primary", () => { session.next(); render({ focus: true }); }));
    appendSources(feedback, state.feedback.sourceIds, version);
  }
  app.append(top, progress, form);
  if (focus) {
    const target = state.feedback ? form.querySelector(".quiz-feedback h3") : legend;
    target.tabIndex = -1;
    target.focus();
  }
}

async function initQuiz() {
  try {
    const [quiz, index] = await Promise.all([loadQuiz(), loadSlugIndex().catch(() => ({}))]);
    const url = new URL(window.location.href);
    const preview = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) && url.searchParams.get("preview") === "1";
    if (quiz.status !== "published" && !preview) {
      status.textContent = "Bộ câu hỏi đang được biên tập. Mời bạn quay lại sau.";
      if (["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) {
        const link = element("a", "quiz-preview-link", "Xem bản thảo trên máy này");
        url.searchParams.set("preview", "1");
        link.href = url.href;
        status.append(document.createTextNode(" "), link);
      }
      return;
    }
    showDraftSources = preview;
    const draftNotice = document.getElementById("quiz-draft-notice");
    draftNotice.hidden = quiz.status === "published";
    session = createQuizSession(quiz);
    paths = indexDetailPaths(index);
    status.hidden = true;
    app.hidden = false;
    render();
  } catch {
    status.textContent = "Không tải được bộ câu hỏi. Vui lòng tải lại trang để thử lại.";
  }
}
initQuiz();
