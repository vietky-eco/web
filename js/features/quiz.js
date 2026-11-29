const DEFAULT_QUIZ_URL = new URL("../../data/quiz/history.json", import.meta.url);
const SOURCE_ID = /^src\d{4}$/;
const ENTITY_ID = /^(evt|per|ppl|plc|cul)\d{4}$/;
const nonempty = value => typeof value === "string" && value.trim().length > 0;

export function validateQuiz(quiz) {
  if (!quiz || typeof quiz !== "object" || Array.isArray(quiz) || !nonempty(quiz.id) ||
      !nonempty(quiz.title) || !["draft", "review", "published"].includes(quiz.status) ||
      !Array.isArray(quiz.questions) || !quiz.questions.length) {
    throw new TypeError("Bộ câu hỏi không hợp lệ.");
  }
  const ids = new Set();
  for (const item of quiz.questions) {
    if (!item || typeof item !== "object" || !nonempty(item.id) || ids.has(item.id) ||
        !nonempty(item.question) || !Array.isArray(item.options) || item.options.length < 2 ||
        item.options.some(option => !nonempty(option)) || new Set(item.options).size !== item.options.length ||
        !Number.isInteger(item.correctIndex) || item.correctIndex < 0 || item.correctIndex >= item.options.length ||
        !nonempty(item.explanation) || !ENTITY_ID.test(item.entityId) ||
        !Array.isArray(item.sourceIds) || !item.sourceIds.length || item.sourceIds.some(id => !SOURCE_ID.test(id))) {
      throw new TypeError("Câu hỏi không hợp lệ hoặc thiếu nguồn.");
    }
    ids.add(item.id);
  }
  return quiz;
}

export async function loadQuiz(url = DEFAULT_QUIZ_URL, { signal } = {}) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Không thể tải bộ câu hỏi (HTTP ${response.status}).`);
  return validateQuiz(await response.json());
}

// Giao diện chỉ đọc state; chọn đáp án một lần cho mỗi câu và reset tạo lượt mới.
export function createQuizSession(input) {
  const quiz = structuredClone(validateQuiz(input));
  let index = 0;
  let answers = [];

  function state() {
    const complete = index >= quiz.questions.length;
    const question = complete ? null : quiz.questions[index];
    const selected = answers[index];
    const answered = selected !== undefined;
    return {
      title: quiz.title, index, total: quiz.questions.length, complete,
      score: answers.reduce((total, answer, i) => total + Number(answer === quiz.questions[i].correctIndex), 0),
      question: question ? { id: question.id, text: question.question, options: [...question.options] } : null,
      selected: answered ? selected : null,
      review: complete ? quiz.questions.map((item, i) => ({
        id: item.id, question: item.question, selected: item.options[answers[i]],
        correctAnswer: item.options[item.correctIndex], correct: answers[i] === item.correctIndex,
        explanation: item.explanation, entityId: item.entityId,
      })) : null,
      feedback: answered ? {
        correct: selected === question.correctIndex,
        correctIndex: question.correctIndex,
        correctAnswer: question.options[question.correctIndex],
        explanation: question.explanation,
        entityId: question.entityId,
        sourceIds: [...question.sourceIds],
      } : null,
    };
  }

  return {
    getState: state,
    answer(optionIndex) {
      const question = quiz.questions[index];
      if (!question) throw new Error("Lượt chơi đã kết thúc.");
      if (answers[index] !== undefined) throw new Error("Câu hỏi đã được trả lời.");
      if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= question.options.length) {
        throw new RangeError("Lựa chọn không hợp lệ.");
      }
      answers[index] = optionIndex;
      return state();
    },
    next() {
      if (index >= quiz.questions.length) throw new Error("Lượt chơi đã kết thúc.");
      if (answers[index] === undefined) throw new Error("Hãy trả lời trước khi tiếp tục.");
      index++;
      return state();
    },
    reset() { index = 0; answers = []; return state(); },
  };
}
