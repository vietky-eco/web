import { createQuizSession, loadQuiz } from "../features/quiz.js";
import { loadContent } from "../core/content-loader.js";
import { detailPath, indexDetailPaths, loadSlugIndex } from "../core/detail-routes.js";

const app = document.getElementById("quiz-app");
const status = document.getElementById("quiz-status");
let session;
let paths = new Map();
let renderVersion = 0;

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
  const sources = results.filter(result => result.status === "fulfilled").map(result => result.value);
  if (!sources.length) return;
  const list = element("ul", "quiz-sources");
  sources.forEach(source => {
    const item = element("li");
    try {
      const url = new URL(source.url);
      if (!["http:", "https:"].includes(url.protocol)) return;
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

function render() {
  const version = ++renderVersion;
  const state = session.getState();
  app.replaceChildren();
  if (state.complete) {
    app.append(element("p", "quiz-step", "HOÀN THÀNH"));
    const title = element("h2", "quiz-question", "Bạn đã hoàn thành!");
    title.tabIndex = -1;
    app.append(title, element("p", "quiz-result", `${state.score} / ${state.total} câu trả lời đúng`),
      element("p", "quiz-result-note", "Mỗi câu trả lời là một cơ hội tìm hiểu thêm về lịch sử."),
      button("Chơi lại", "quiz-primary", () => { session.reset(); render(); }));
    title.focus();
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
      if (selected) { session.answer(Number(selected.value)); render(); }
    });
  } else {
    const feedback = element("div", "quiz-feedback");
    feedback.setAttribute("role", "status");
    feedback.append(element("h3", "", state.feedback.correct ? "Chính xác" : "Chưa đúng"),
      element("p", "", state.feedback.explanation));
    const link = element("a", "quiz-detail-link", "Đọc thêm về sự kiện →");
    link.href = detailPath(state.feedback.entityId, paths);
    feedback.append(link);
    form.append(feedback, button(state.index + 1 === state.total ? "Xem kết quả" : "Câu tiếp theo", "quiz-primary", () => { session.next(); render(); }));
    appendSources(feedback, state.feedback.sourceIds, version);
  }
  app.append(top, progress, form);
}

async function initQuiz() {
  try {
    const [quiz, index] = await Promise.all([loadQuiz(), loadSlugIndex().catch(() => ({}))]);
    const url = new URL(window.location.href);
    const preview = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) && url.searchParams.get("preview") === "1";
    if (quiz.status !== "published" && !preview) {
      status.textContent = "Bộ câu hỏi đang được biên tập. Mời bạn quay lại sau.";
      return;
    }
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
