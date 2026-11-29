import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getPlaceNodes, projectCoordinates } from "../js/features/map-explorer.js";

test("chỉ đặt các địa danh có điểm đại diện và tọa độ nằm trong khung", async () => {
  const catalog = JSON.parse(await readFile(new URL("../data/catalog.json", import.meta.url)));
  const refs = JSON.parse(await readFile(new URL("../data/map/coordinate-references.json", import.meta.url)));
  const nodes = getPlaceNodes(catalog, refs.points);
  assert.deepEqual(nodes.map(item => item.id), ["plc0002", "plc0005"]);
  assert.ok(nodes.every(item => item.x >= 70 && item.x <= 620 && item.y >= 40 && item.y <= 390));
  assert.equal(projectCoordinates(100, 20), null);
  assert.deepEqual(getPlaceNodes([], refs.points), []);
  assert.deepEqual(getPlaceNodes(catalog, [null, {}, { placeId: "plc0002", latitude: 21, longitude: 105.8 }]), []);
});
