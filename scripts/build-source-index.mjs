// Tạo danh mục nguồn từ dữ liệu gốc; không sao chép ghi chú biên tập.
import { readdir, readFile, writeFile } from "node:fs/promises";

const sourceDirectory = new URL("../data/src/", import.meta.url);
const indexURL = new URL("../data/source-index.json", import.meta.url);
const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== "--check")) {
  throw new Error("Cách dùng: node scripts/build-source-index.mjs [--check]");
}
const records = [];
for (const name of (await readdir(sourceDirectory)).filter(name => /^src\d{4}\.json$/.test(name)).sort()) {
  const content = await readFile(new URL(name, sourceDirectory), "utf8");
  if (!content.trim()) continue;
  const source = JSON.parse(content);
  if (source.id !== name.slice(0, -5) || typeof source.title !== "string" ||
      !["draft", "review", "published"].includes(source.status)) {
    throw new Error(`Nguồn không hợp lệ: ${name}`);
  }
  if (source.status === "published" && source.reviewStatus !== "verified") {
    throw new Error(`Nguồn công bố chưa được xác minh: ${name}`);
  }
  const record = { id: source.id, title: source.title, status: source.status };
  for (const key of ["citation", "author", "publisher", "publicationYear", "url", "locator", "reviewStatus"]) {
    if (source[key] !== undefined) record[key] = source[key];
  }
  records.push(record);
}
const expected = JSON.stringify(records, null, 2) + "\n";
if (args[0] === "--check") {
  const actual = await readFile(indexURL, "utf8").catch(() => "");
  if (actual !== expected) throw new Error("Danh mục nguồn chưa khớp. Chạy node scripts/build-source-index.mjs.");
} else {
  await writeFile(indexURL, expected);
}
console.log(`Danh mục nguồn ${args[0] ? "khớp" : "đã tạo"}: ${records.length} nguồn.`);
