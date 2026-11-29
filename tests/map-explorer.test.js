import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { MAP_BOUNDS, MAP_FRAME, MAP_INSET, OVERVIEW_BOUNDS, getPlaceNodes, projectCoordinates, unitsPerKm } from "../js/features/map-explorer.js";

async function readData() {
  const catalog = JSON.parse(await readFile(new URL("../data/catalog.json", import.meta.url)));
  const refs = JSON.parse(await readFile(new URL("../data/map/coordinate-references.json", import.meta.url)));
  return { catalog, refs };
}

test("chỉ đặt các địa danh có điểm đại diện và tọa độ nằm trong khung", async () => {
  const { catalog, refs } = await readData();
  const nodes = getPlaceNodes(catalog, refs.points);
  assert.deepEqual(nodes.map(item => item.id), ["plc0001", "plc0002", "plc0005", "plc0006"]);
  assert.ok(nodes.every(item => item.x >= MAP_FRAME.x && item.x <= MAP_FRAME.x + MAP_FRAME.width && item.y >= MAP_FRAME.y && item.y <= MAP_FRAME.y + MAP_FRAME.height));
  assert.equal(projectCoordinates(100, 20), null);
  assert.deepEqual(getPlaceNodes([], refs.points), []);
  assert.deepEqual(getPlaceNodes(catalog, [null, {}, { placeId: "plc0002", latitude: 21, longitude: 105.8 }]), []);
});

test("các địa danh chưa có tọa độ đối chiếu không bị đặt lên bản đồ", async () => {
  const { catalog, refs } = await readData();
  const placed = new Set(getPlaceNodes(catalog, refs.points).map(item => item.id));
  ["plc0003", "plc0008", "plc0018"].forEach(id => assert.equal(placed.has(id), false, id));
});

test("Hoàng thành và Văn Miếu chỉ cách nhau khoảng 1 km nên được phóng to trong kính lúp", async () => {
  const { catalog, refs } = await readData();
  const nodes = getPlaceNodes(catalog, refs.points);
  const zoomed = nodes.filter(item => item.inset);
  assert.deepEqual(zoomed.map(item => item.id), ["plc0002", "plc0006"]);
  const { cx, cy, r } = MAP_INSET.circle;
  assert.ok(zoomed.every(item => Math.hypot(item.inset.x - cx, item.inset.y - cy) < r), "hai điểm nằm trong vòng kính lúp");
  const [hoangThanh, vanMieu] = zoomed;
  const mainGap = Math.hypot(hoangThanh.x - vanMieu.x, hoangThanh.y - vanMieu.y);
  const insetGap = Math.hypot(hoangThanh.inset.x - vanMieu.inset.x, hoangThanh.inset.y - vanMieu.inset.y);
  assert.ok(mainGap < 8, "trên bản đồ chính hai điểm gần như chồng nhau");
  assert.ok(insetGap > 20, "trong kính lúp hai điểm tách rời");
  assert.ok(Math.abs(unitsPerKm(MAP_INSET.bounds, MAP_INSET.frame) * MAP_INSET.radiusKm - r) < 0.5, "bán kính kính lúp đúng tỷ lệ");
  assert.equal(nodes.find(item => item.id === "plc0001").inset, null);
});

test("lớp nền cùng khung tọa độ với bản đồ và có ghi nguồn", async () => {
  const basemap = JSON.parse(await readFile(new URL("../data/map/basemap.json", import.meta.url)));
  assert.deepEqual(basemap.bounds, { ...MAP_BOUNDS });
  assert.match(basemap.relief.path, /^assets\/map\/[a-z0-9-]+\.webp$/);
  await readFile(new URL(`../${basemap.relief.path}`, import.meta.url));
  assert.ok(basemap.relief.sourceUrl.startsWith("https://"));
  assert.equal(basemap.water.license, "ODbL 1.0");
  assert.ok(basemap.rivers.some(river => river.name === "Sông Hồng" && river.rank === 1));
});

test("bản đồ Việt Nam toàn cảnh có lãnh thổ Việt Nam và hai quần đảo Hoàng Sa, Trường Sa", async () => {
  const overview = JSON.parse(await readFile(new URL("../data/map/vietnam-overview.json", import.meta.url)));
  const vietnam = overview.countries.find(country => country.key === "vn");
  assert.ok(vietnam?.rings.length > 0);
  const names = overview.archipelagos.map(item => item.name);
  assert.deepEqual(names, ["Quần đảo Hoàng Sa", "Quần đảo Trường Sa"]);
  const { west, east, south, north } = OVERVIEW_BOUNDS;
  overview.archipelagos.forEach(item => {
    assert.ok(item.points.length > 0, item.name);
    assert.ok(item.points.every(([lon, lat]) => lon >= west && lon <= east && lat >= south && lat <= north), item.name);
  });
  const inside = ([lon, lat]) => lon >= west && lon <= east && lat >= south && lat <= north;
  assert.ok(inside([MAP_BOUNDS.west, MAP_BOUNDS.north]) && inside([MAP_BOUNDS.east, MAP_BOUNDS.south]), "vùng phóng to nằm trong bản đồ toàn cảnh");
});

test("tỷ lệ theo chiều ngang và chiều dọc của sơ đồ khớp nhau", () => {
  const { west, east, south, north } = MAP_BOUNDS;
  const middleLatitude = (south + north) / 2;
  const kilometresEastWest = (east - west) * 111.32 * Math.cos(middleLatitude * Math.PI / 180);
  const horizontal = MAP_FRAME.width / kilometresEastWest;
  assert.ok(Math.abs(horizontal - unitsPerKm()) / unitsPerKm() < 0.02);
});
