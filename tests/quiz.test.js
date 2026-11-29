import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createQuizSession, validateQuiz, loadQuiz } from "../js/features/quiz.js";

const quiz = JSON.parse(await readFile(new URL("../data/quiz/history.json", import.meta.url)));

test("bộ câu hỏi tham chiếu nội dung và nguồn có thật", async () => {
  validateQuiz(quiz);
  assert.ok(quiz.questions.length >= 5);
  for (const question of quiz.questions) {
    for (const id of [question.entityId, ...question.sourceIds]) {
      const value = JSON.parse(await readFile(new URL(`../data/${id.slice(0, 3)}/${id}.json`, import.meta.url)));
      assert.equal(value.id, id);
    }
  }
});

test("lượt chơi chấm điểm, giải thích, ngăn trả lời lại và reset", () => {
  const session = createQuizSession(quiz);
  assert.equal(session.getState().feedback, null);
  assert.equal(session.getState().review, null);
  assert.throws(() => session.next());
  assert.throws(() => session.answer(-1), RangeError);
  const first = session.answer(quiz.questions[0].correctIndex);
  assert.equal(first.feedback.correct, true);
  assert.equal(first.score, 1);
  assert.throws(() => session.answer(0));
  session.next();
  for (const question of quiz.questions.slice(1)) {
    session.answer((question.correctIndex + 1) % question.options.length);
    session.next();
  }
  assert.equal(session.getState().complete, true);
  assert.equal(session.getState().score, 1);
  const review = session.getState().review;
  assert.equal(review.length, quiz.questions.length);
  assert.equal(review[0].correct, true);
  assert.equal(review[1].correct, false);
  assert.equal(review[1].correctAnswer, quiz.questions[1].options[quiz.questions[1].correctIndex]);
  review[0].question = "đã sửa";
  assert.notEqual(session.getState().review[0].question, "đã sửa");
  assert.throws(() => session.next());
  assert.equal(session.reset().score, 0);
  assert.equal(session.getState().index, 0);
});

test("từ chối dữ liệu lỗi và báo lỗi HTTP", async () => {
  const invalid = structuredClone(quiz);
  invalid.questions[0].correctIndex = 99;
  assert.throws(() => validateQuiz(invalid), TypeError);
  const original = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: false, status: 503 });
  try { await assert.rejects(loadQuiz(), /503/); } finally { globalThis.fetch = original; }
});
