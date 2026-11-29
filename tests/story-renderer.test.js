import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { validateStory } from "../js/engine/story-renderer.js";

const read = async path => JSON.parse(await readFile(new URL(path, import.meta.url)));

test("story mẫu tham chiếu bài viết, các đoạn và nguồn tồn tại", async () => {
  const story = validateStory(await read("../data/sty/sty0001.json"));
  const article = await read(`../data/art/${story.articleId}.json`);
  assert.equal(article.entityId, story.entityId);
  for (const scene of story.scenes) {
    for (const id of scene.sectionIds || []) assert.ok(article.sections.some(section => section.id === id));
  }
  for (const id of story.sourceIds) assert.equal((await read(`../data/src/${id}.json`)).id, id);
});

test("kiểm tra loại cảnh, trích dẫn, chuyển đoạn và ID trùng", async () => {
  const story = await read("../data/sty/sty0001.json");
  const withQuote = { ...story, scenes: [{ id: "scn001", type: "quote", quote: "Trích dẫn", attribution: "Nguồn thử" }, { id: "scn002", type: "transition", narration: "Tiếp theo" }] };
  assert.doesNotThrow(() => validateStory(withQuote));
  assert.throws(() => validateStory({ ...story, scenes: [{ id: "scn001", type: "quote", quote: "Thiếu nguồn" }] }));
  assert.throws(() => validateStory({ ...story, scenes: [{ id: "scn001", type: "transition" }] }));
  assert.throws(() => validateStory({ ...story, scenes: [story.scenes[0], story.scenes[0]] }));
});
