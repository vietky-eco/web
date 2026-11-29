import { loadCatalog } from "../core/catalog-loader.js";
import { loadContent } from "../core/content-loader.js";
import { detailPath, indexDetailPaths, loadSlugIndex } from "../core/detail-routes.js";
import {
  MAP_BOUNDS, MAP_FRAME, MAP_INSET, OVERVIEW_BOUNDS,
  equalScaleHeight, getPlaceNodes, projectPoint, unitsPerKm,
} from "../features/map-explorer.js";

const status = document.getElementById("map-status");
const content = document.getElementById("map-content");
const select = document.getElementById("map-place-select");
const diagram = document.getElementById("map-diagram");
const plate = document.getElementById("map-plate");
const details = document.getElementById("map-details");
const announce = document.getElementById("map-announce");
const unplaced = document.getElementById("map-unplaced");
const coordinateStatus = document.getElementById("map-coordinate-status");

const SVG_NS = "http://www.w3.org/2000/svg";

// Ảnh đại diện cho từng địa danh; bản ghi ảnh (nguồn, giấy phép, chú thích) nằm ở data/img.
const PLACE_IMAGES = {
  plc0001: "img0001",
  plc0002: "img0016",
  plc0003: "img0015",
  plc0005: "img0038",
  plc0006: "img0039",
  plc0008: "img0040",
  plc0018: "img0041",
};

// Ba kinh đô theo thời gian; năm và phía đặt nhãn chỉ để trình bày.
const CAPITALS = [
  { id: "plc0001", year: "968", side: "start" },
  { id: "plc0002", year: "1010", side: "end" },
  { id: "plc0005", year: "1400", side: "start" },
];

// Nhãn sông đặt theo tỷ lệ dọc đoạn dài nhất của mỗi sông.
const WATER_LABELS = [
  { name: "Sông Hồng", at: 0.5 },
  { name: "Sông Đáy", at: 0.42 },
  { name: "Sông Mã", at: 0.3 },
  { name: "Sông Hoàng Long", at: 0.25 },
];

// Tên vùng địa lý hiện nay, giúp người đọc định hướng.
const REGION_LABELS = [
  { lines: ["Đồng bằng", "sông Hồng"], longitude: 106.06, latitude: 20.42 },
  { lines: ["Vịnh Bắc Bộ"], longitude: 106.22, latitude: 19.975, water: true },
];

// Ba thành phố lớn hiện nay trên bản đồ Việt Nam toàn cảnh, giúp người đọc định vị.
const CITIES = [
  { name: "Hà Nội", longitude: 105.8542, latitude: 21.0285, side: "end" },
  { name: "Huế", longitude: 107.5909, latitude: 16.4637, side: "start" },
  { name: "TP. Hồ Chí Minh", longitude: 106.7009, latitude: 10.7769, side: "start" },
];

const OVERVIEW_LABELS = [
  { lines: ["Trung Quốc"], longitude: 103.0, latitude: 23.05, anchor: "middle" },
  { lines: ["Lào"], longitude: 103.4, latitude: 19.0, anchor: "middle" },
  { lines: ["Thái Lan"], longitude: 101.95, latitude: 15.6, anchor: "start" },
  { lines: ["Campuchia"], longitude: 104.75, latitude: 12.7, anchor: "middle" },
  { lines: ["Biển Đông"], longitude: 112.3, latitude: 13.4, anchor: "middle", water: true },
];

// Khoảng cách và bề rộng bản đồ toàn cảnh khi đặt cạnh hoặc đặt trên bản đồ chi tiết.
const OVERVIEW_SIDE_WIDTH = 380;
const OVERVIEW_GAP = 46;

function create(tag, attributes = {}, ...children) {
  const namespace = attributes.svg ? SVG_NS : null;
  const node = namespace ? document.createElementNS(namespace, tag) : document.createElement(tag);
  Object.entries(attributes).forEach(([key, value]) => {
    if (key === "svg" || value == null || value === false) return;
    node.setAttribute(key, value === true ? "" : String(value));
  });
  node.append(...children);
  return node;
}

const svg = (tag, attributes, ...children) => create(tag, { ...attributes, svg: true }, ...children);
const fixed = value => Number(value.toFixed(1));
const lineData = points => points.map((point, index) => `${index ? "L" : "M"}${fixed(point.x)} ${fixed(point.y)}`).join("");
const projectLine = (line, bounds = MAP_BOUNDS, frame = MAP_FRAME) => line.map(([lon, lat]) => projectPoint(lon, lat, bounds, frame));

function safeUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

function validLines(lines) {
  return (Array.isArray(lines) ? lines : []).filter(line => Array.isArray(line) && line.length > 1 &&
    line.every(point => Array.isArray(point) && Number.isFinite(point[0]) && Number.isFinite(point[1])));
}

const sameBounds = (a, b) => Boolean(a) && ["west", "east", "south", "north"].every(key => Math.abs(a[key] - b[key]) < 1e-6);

function buildGround(basemap) {
  const { x, y, width, height } = MAP_FRAME;
  const ground = svg("g", { "aria-hidden": "true", "clip-path": "url(#map-clip-frame)" });
  ground.append(svg("rect", { class: "map-field", x, y, width, height }));

  const relief = basemap?.relief;
  if (sameBounds(basemap?.bounds, MAP_BOUNDS) && /^assets\/[a-z0-9/-]+\.webp$/.test(relief?.path ?? "")) {
    const image = svg("image", { class: "map-relief", href: `/${relief.path}`, x, y, width, height, preserveAspectRatio: "none" });
    image.addEventListener("error", () => image.remove(), { once: true });
    ground.append(image);
  }

  (Array.isArray(basemap?.rivers) ? basemap.rivers : []).forEach(river => {
    const rank = [1, 2, 3].includes(river.rank) ? river.rank : 3;
    validLines(river.lines).forEach(line => {
      ground.append(svg("path", { class: `map-river map-river--${rank}`, d: lineData(projectLine(line)) }));
    });
  });
  return ground;
}

/** Điểm và hướng tại một tỷ lệ dọc đường gấp khúc, dùng để đặt nhãn sông. */
function placeAlong(points, at) {
  const lengths = [0];
  for (let i = 1; i < points.length; i += 1) {
    lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  }
  const total = lengths.at(-1);
  const pointAt = distance => {
    const d = Math.min(Math.max(distance, 0), total);
    const i = Math.max(1, lengths.findIndex(length => length >= d));
    const t = (d - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
    return { x: points[i - 1].x + (points[i].x - points[i - 1].x) * t, y: points[i - 1].y + (points[i].y - points[i - 1].y) * t };
  };
  const centre = pointAt(total * at);
  const before = pointAt(total * at - 22);
  const after = pointAt(total * at + 22);
  let angle = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;
  if (angle > 90) angle -= 180;
  if (angle < -90) angle += 180;
  return { ...centre, angle };
}

function riverLabel(text, points, at, className = "map-water-label") {
  const { x, y, angle } = placeAlong(points, at);
  const radians = angle * Math.PI / 180;
  const lx = fixed(x + Math.sin(radians) * 7);
  const ly = fixed(y - Math.cos(radians) * 7);
  const label = svg("text", { class: className, x: lx, y: ly, "text-anchor": "middle", transform: `rotate(${fixed(angle)} ${lx} ${ly})` });
  label.textContent = text;
  return label;
}

function buildLabels(basemap) {
  const group = svg("g", { "aria-hidden": "true", "clip-path": "url(#map-clip-frame)" });
  if (!basemap) return group;
  WATER_LABELS.forEach(({ name, at }) => {
    const river = (Array.isArray(basemap.rivers) ? basemap.rivers : []).find(item => item.name === name);
    const lines = validLines(river?.lines).map(line => projectLine(line));
    if (!lines.length) return;
    const longest = lines.reduce((best, line) => (line.length > best.length ? line : best));
    group.append(riverLabel(name, longest, at));
  });
  REGION_LABELS.forEach(({ lines, longitude, latitude, water }) => {
    const { x, y } = projectPoint(longitude, latitude);
    const label = svg("text", { class: water ? "map-region map-region--water" : "map-region", x: fixed(x), y: fixed(y), "text-anchor": "middle" });
    lines.forEach((line, index) => label.append(svg("tspan", { x: fixed(x), dy: index ? "1.25em" : 0 }, line)));
    group.append(label);
  });
  return group;
}

function buildScale(bounds, frame, kilometres, x, y) {
  const length = unitsPerKm(bounds, frame) * kilometres;
  const bar = svg("g", { class: "map-scale", "aria-hidden": "true" });
  const label = svg("text", { x: fixed(x + length + 6), y, dy: "0.35em" });
  label.textContent = `${kilometres} km`;
  bar.append(svg("path", { d: `M${x} ${y - 4}V${y + 4}M${x} ${y}H${fixed(x + length)}M${fixed(x + length)} ${y - 4}V${y + 4}` }), label);
  return bar;
}

function bindSelect(node, id, onSelect) {
  node.addEventListener("click", () => onSelect(id));
  node.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelect(id);
    }
  });
}

function markerLabels(position, side, title, year, offset) {
  const direction = side === "end" ? -1 : 1;
  const x = fixed(position.x + direction * offset);
  const name = svg("text", { class: "map-label", x, y: fixed(position.y), "text-anchor": side, dy: year ? "-0.15em" : "0.35em" });
  name.textContent = title;
  if (!year) return [name];
  const caption = svg("text", { class: "map-label-year", x, y: fixed(position.y), "text-anchor": side, dy: "1.3em" });
  caption.textContent = year;
  return [name, caption];
}

/** Kinh đô: ảnh thu nhỏ trong vòng son, đặt đúng tâm tọa độ. */
function buildCapital(place, position, { side, year }, onSelect) {
  const { x, y } = position;
  const clipId = `map-thumb-${place.id}`;
  const marker = svg("g", { class: "map-marker map-marker--capital", role: "button", tabindex: 0, "aria-label": place.title, "aria-pressed": "false", "data-id": place.id });
  const thumb = svg("image", { class: "map-thumb", x: fixed(x - 21), y: fixed(y - 21), width: 42, height: 42, preserveAspectRatio: "xMidYMid slice", "clip-path": `url(#${clipId})` });
  thumb.addEventListener("error", () => thumb.remove(), { once: true });
  marker.append(
    svg("clipPath", { id: clipId }, svg("circle", { cx: fixed(x), cy: fixed(y), r: 21 })),
    svg("circle", { class: "map-marker-hit", cx: fixed(x), cy: fixed(y), r: 28 }),
    svg("circle", { class: "map-marker-focus", cx: fixed(x), cy: fixed(y), r: 29 }),
    svg("circle", { class: "map-thumb-base", cx: fixed(x), cy: fixed(y), r: 21 }),
    svg("circle", { class: "map-marker-dot", cx: fixed(x), cy: fixed(y), r: 4 }),
    thumb,
    svg("circle", { class: "map-thumb-ring", cx: fixed(x), cy: fixed(y), r: 21 }),
    ...markerLabels(position, side, place.title, year, 31),
  );
  loadImage(place.id).then(loaded => {
    if (loaded?.image?.path) thumb.setAttribute("href", `/${loaded.image.path}`);
  });
  bindSelect(marker, place.id, onSelect);
  return marker;
}

/** Di tích: chấm tròn nhỏ hơn kinh đô. */
function buildMarker(place, position, { side = "start", onSelect }) {
  const { x, y } = position;
  const marker = svg("g", { class: "map-marker", role: "button", tabindex: 0, "aria-label": place.title, "aria-pressed": "false", "data-id": place.id });
  marker.append(
    svg("circle", { class: "map-marker-hit", cx: fixed(x), cy: fixed(y), r: 18 }),
    svg("circle", { class: "map-marker-focus", cx: fixed(x), cy: fixed(y), r: 13 }),
    svg("circle", { class: "map-marker-ring", cx: fixed(x), cy: fixed(y), r: 7.5 }),
    svg("circle", { class: "map-marker-dot", cx: fixed(x), cy: fixed(y), r: 3.5 }),
    ...markerLabels(position, side, place.title, "", 13),
  );
  bindSelect(marker, place.id, onSelect);
  return marker;
}

/** Kính lúp quanh Thăng Long: hồ, sông Hồng, Hoàng thành và Văn Miếu ở tỷ lệ lớn. */
function buildLens(nodes, basemap, onSelect) {
  const anchor = nodes.find(node => node.id === MAP_INSET.anchorPlaceId);
  if (!anchor?.inset) return null;
  const { cx, cy, r } = MAP_INSET.circle;
  const toLens = line => projectLine(line, MAP_INSET.bounds, MAP_INSET.frame);
  const group = svg("g", { class: "map-lens" });
  const body = svg("g", { "clip-path": "url(#map-clip-lens)", "aria-hidden": "true" });
  body.append(svg("circle", { class: "map-lens-field", cx, cy, r }));

  const lakes = Array.isArray(basemap?.lens?.lakes) ? basemap.lens.lakes : [];
  lakes.forEach(lake => {
    const rings = validLines(lake.rings);
    if (rings.length) body.append(svg("path", { class: "map-lake", d: rings.map(ring => `${lineData(toLens(ring))}Z`).join("") }));
  });
  const rivers = Array.isArray(basemap?.lens?.rivers) ? basemap.lens.rivers : [];
  const riverLines = rivers.flatMap(river => validLines(river.lines).map(toLens));
  riverLines.forEach(points => body.append(svg("path", { class: "map-lens-river", d: lineData(points) })));
  const westLake = lakes.find(lake => lake.name === "Hồ Tây");
  const westRing = validLines(westLake?.rings)[0];
  if (westRing) {
    const points = toLens(westRing);
    const label = svg("text", { class: "map-water-label map-water-label--lens", "text-anchor": "middle",
      x: fixed(points.reduce((sum, point) => sum + point.x, 0) / points.length),
      y: fixed(points.reduce((sum, point) => sum + point.y, 0) / points.length) });
    label.textContent = "Hồ Tây";
    body.append(label);
  }
  body.append(buildScale(MAP_INSET.bounds, MAP_INSET.frame, 1, cx - 14, cy + r - 17));

  const title = svg("text", { class: "map-lens-title", x: cx, y: cy + r + 22, "text-anchor": "middle", "aria-hidden": "true" });
  title.textContent = "Thăng Long, nhìn gần";
  group.append(body, svg("circle", { class: "map-lens-ring", cx, cy, r, "aria-hidden": "true" }), title);

  // Hoàng thành chính là điểm Thăng Long; ở đây chỉ là dấu phụ, chọn bằng chuột như điểm chính.
  const citadel = svg("g", { class: "map-lens-anchor", "aria-hidden": "true", "data-id": anchor.id });
  citadel.append(
    svg("rect", { class: "map-lens-seal", x: fixed(anchor.inset.x - 5.5), y: fixed(anchor.inset.y - 5.5), width: 11, height: 11, rx: 1.5 }),
    ...markerLabels(anchor.inset, "end", "Hoàng thành", "", 11),
  );
  citadel.addEventListener("click", () => onSelect(anchor.id));
  group.append(citadel);
  nodes.filter(node => node.inset && node.id !== anchor.id).forEach(node => group.append(buildMarker(node, node.inset, { side: "end", onSelect })));

  const dx = cx - anchor.x;
  const dy = cy - anchor.y;
  const length = Math.hypot(dx, dy) || 1;
  const leader = svg("path", { class: "map-lens-leader", "aria-hidden": "true",
    d: `M${fixed(anchor.x + dx / length * 25)} ${fixed(anchor.y + dy / length * 25)}L${fixed(cx - dx / length * (r + 3))} ${fixed(cy - dy / length * (r + 3))}` });
  return { group, leader };
}

/** Bố cục: bản đồ Việt Nam đặt bên trái (khung rộng) hoặc bên trên (khung hẹp) bản đồ chi tiết. */
function plateLayout(hasOverview, horizontal) {
  if (!hasOverview) return { width: MAP_FRAME.width, height: MAP_FRAME.height, detail: { x: 0, y: 0 }, overview: null, horizontal };
  if (horizontal) {
    const height = equalScaleHeight(OVERVIEW_BOUNDS, OVERVIEW_SIDE_WIDTH);
    return {
      width: OVERVIEW_SIDE_WIDTH + OVERVIEW_GAP + MAP_FRAME.width,
      height: MAP_FRAME.height,
      overview: { x: 0, y: 34, width: OVERVIEW_SIDE_WIDTH, height },
      detail: { x: OVERVIEW_SIDE_WIDTH + OVERVIEW_GAP, y: 0 },
      horizontal,
    };
  }
  const width = MAP_FRAME.width;
  const height = equalScaleHeight(OVERVIEW_BOUNDS, width);
  return {
    width,
    height: 34 + height + OVERVIEW_GAP + MAP_FRAME.height,
    overview: { x: 0, y: 34, width, height },
    detail: { x: 0, y: 34 + height + OVERVIEW_GAP },
    horizontal,
  };
}

function overviewLabel({ lines, x, y, anchor, className }) {
  const label = svg("text", { class: className, x: fixed(x), y: fixed(y), "text-anchor": anchor });
  lines.forEach((line, index) => label.append(svg("tspan", { x: fixed(x), dy: index ? "1.2em" : 0 }, line)));
  return label;
}

/** Bản đồ Việt Nam ngày nay, đánh dấu vùng được phóng to ở bản đồ chi tiết. */
function buildOverview(overview, frame) {
  const project = (longitude, latitude) => projectPoint(longitude, latitude, OVERVIEW_BOUNDS, frame);
  const group = svg("g", { class: "map-overview", "aria-hidden": "true" });
  const body = svg("g", { "clip-path": "url(#map-clip-overview)" });
  body.append(svg("rect", { class: "map-overview-sea", ...frame }));

  (Array.isArray(overview.countries) ? overview.countries : []).forEach(country => {
    const rings = validLines(country.rings);
    if (!rings.length) return;
    const d = rings.map(ring => `${lineData(ring.map(([lon, lat]) => project(lon, lat)))}Z`).join("");
    body.append(svg("path", { class: country.key === "vn" ? "map-overview-home" : "map-overview-land", d }));
  });

  (Array.isArray(overview.archipelagos) ? overview.archipelagos : []).forEach(archipelago => {
    const points = validLines([archipelago.points])[0];
    if (!points) return;
    const projected = points.map(([lon, lat]) => project(lon, lat));
    projected.forEach(point => body.append(svg("circle", { class: "map-overview-island", cx: fixed(point.x), cy: fixed(point.y), r: 1.5 })));
    const centre = projected.reduce((sum, point) => ({ x: sum.x + point.x / projected.length, y: sum.y + point.y / projected.length }), { x: 0, y: 0 });
    const bottom = Math.max(...projected.map(point => point.y));
    body.append(overviewLabel({ lines: ["Quần đảo", archipelago.name.replace(/^Quần đảo\s*/, "")], x: centre.x, y: bottom + 14, anchor: "middle", className: "map-overview-label map-overview-label--home" }));
  });

  OVERVIEW_LABELS.forEach(({ lines, longitude, latitude, anchor, water }) => {
    const { x, y } = project(longitude, latitude);
    body.append(overviewLabel({ lines, x, y, anchor, className: water ? "map-overview-label map-overview-label--water" : "map-overview-label" }));
  });

  CITIES.forEach(({ name, longitude, latitude, side }) => {
    const { x, y } = project(longitude, latitude);
    const offset = side === "end" ? -7 : 7;
    const label = svg("text", { class: "map-overview-city", x: fixed(x + offset), y: fixed(y), dy: "0.35em", "text-anchor": side });
    label.textContent = name;
    body.append(svg("circle", { class: "map-overview-city-dot", cx: fixed(x), cy: fixed(y), r: 2.8 }), label);
  });

  const topLeft = project(MAP_BOUNDS.west, MAP_BOUNDS.north);
  const bottomRight = project(MAP_BOUNDS.east, MAP_BOUNDS.south);
  const focus = { x: fixed(topLeft.x), y: fixed(topLeft.y), width: fixed(bottomRight.x - topLeft.x), height: fixed(bottomRight.y - topLeft.y) };
  body.append(svg("rect", { class: "map-overview-focus", ...focus }));

  const title = svg("text", { class: "map-overview-title", x: frame.x, y: frame.y - 12 });
  title.textContent = "Việt Nam ngày nay";
  group.append(body, svg("rect", { class: "map-frame", ...frame }), title);
  return { group, focus };
}

function buildPlate(nodes, basemap, overview, onSelect, horizontal) {
  const layout = plateLayout(Boolean(overview), horizontal);
  const { x, y, width, height } = MAP_FRAME;
  const { cx, cy, r } = MAP_INSET.circle;
  diagram.setAttribute("viewBox", `0 0 ${fixed(layout.width)} ${fixed(layout.height)}`);
  const defs = svg("defs", {},
    svg("clipPath", { id: "map-clip-frame" }, svg("rect", { x, y, width, height })),
    svg("clipPath", { id: "map-clip-lens" }, svg("circle", { cx, cy, r })));
  diagram.replaceChildren(defs);

  if (layout.overview) {
    const frame = Object.fromEntries(Object.entries(layout.overview).map(([key, value]) => [key, fixed(value)]));
    defs.append(svg("clipPath", { id: "map-clip-overview" }, svg("rect", frame)));
    const { group, focus } = buildOverview(overview, frame);
    diagram.append(group);
    // Hai đường nối khung vùng Bắc Bộ trên bản đồ Việt Nam với bản đồ chi tiết.
    const { x: dx, y: dy } = layout.detail;
    const ends = layout.horizontal
      ? [[focus.x + focus.width, focus.y, dx, dy], [focus.x + focus.width, focus.y + focus.height, dx, dy + height]]
      : [[focus.x, focus.y + focus.height, dx, dy], [focus.x + focus.width, focus.y + focus.height, dx + width, dy]];
    diagram.append(svg("path", { class: "map-overview-leader", "aria-hidden": "true",
      d: ends.map(([x1, y1, x2, y2]) => `M${fixed(x1)} ${fixed(y1)}L${fixed(x2)} ${fixed(y2)}`).join("") }));
  }

  const detail = svg("g", { class: "map-detail", transform: `translate(${fixed(layout.detail.x)} ${fixed(layout.detail.y)})` });
  detail.append(
    buildGround(basemap),
    buildLabels(basemap),
    buildScale(MAP_BOUNDS, MAP_FRAME, 20, x + 18, y + height - 20),
  );

  const lens = buildLens(nodes, basemap, onSelect);
  if (lens) detail.append(lens.leader);

  // Thứ tự DOM cũng là thứ tự phím Tab: các kinh đô theo thời gian, kính lúp ở cuối.
  const order = node => {
    const index = CAPITALS.findIndex(capital => capital.id === node.id);
    return index < 0 ? CAPITALS.length : index;
  };
  [...nodes].sort((a, b) => order(a) - order(b)).forEach(node => {
    if (node.inset && node.id !== MAP_INSET.anchorPlaceId) return;
    const capital = CAPITALS.find(item => item.id === node.id);
    detail.append(capital ? buildCapital(node, node, capital, onSelect) : buildMarker(node, node, { onSelect }));
  });
  if (lens) detail.append(lens.group);
  detail.append(svg("rect", { class: "map-frame", x, y, width, height, "aria-hidden": "true" }));
  diagram.append(detail);
}

const imageCache = new Map();
function loadImage(placeId) {
  const imageId = PLACE_IMAGES[placeId];
  if (!imageId) return Promise.resolve(null);
  if (!imageCache.has(imageId)) {
    imageCache.set(imageId, loadContent(imageId).then(async image => {
      const sourceId = image.sourceIds?.[0];
      const source = sourceId ? await loadContent(sourceId).catch(() => null) : null;
      return { image, sourceUrl: source ? safeUrl(source.url) : null };
    }).catch(() => null));
  }
  return imageCache.get(imageId);
}

function buildFigure({ image, sourceUrl }) {
  if (!image?.path) return null;
  const projectIllustration = image.kind === "illustration" && !image.sourceIds?.length;
  const credit = create("span", { class: "vk-map-credit" }, `${image.kind === "photograph" ? "Ảnh" : "Hình"}: ${image.credit} · ${image.license}`);
  if (sourceUrl) credit.append(" · ", create("a", { href: sourceUrl, target: "_blank", rel: "noopener noreferrer" }, "Nguồn ảnh"));
  const caption = create("figcaption", {}, create("span", {}, image.caption), credit);
  if (projectIllustration) caption.append(create("span", { class: "vk-map-credit vk-map-credit--note" }, "Tranh minh họa của dự án, không phải tư liệu lịch sử."));
  const picture = create("img", { src: `/${image.path}`, alt: image.alt ?? "", decoding: "async" });
  picture.addEventListener("error", () => picture.closest("figure")?.remove(), { once: true });
  return create("figure", { class: "vk-map-figure" }, create("div", { class: "vk-map-figure-frame", "data-kind": image.kind }, picture), caption);
}

function renderExplorer({ places, references, paths, basemap, overview, coordinatesAvailable }) {
  const nodes = coordinatesAvailable ? getPlaceNodes(places, references) : [];
  const plotted = new Set(nodes.map(node => node.id));
  const showPlate = coordinatesAvailable && nodes.length > 0;
  let currentId = null;

  diagram.toggleAttribute("hidden", !showPlate);
  plate.hidden = !showPlate;
  content.classList.toggle("vk-map-layout--list", !showPlate);
  coordinateStatus.hidden = showPlate;
  coordinateStatus.textContent = coordinatesAvailable
    ? "Chưa có điểm tọa độ được đối chiếu trong vùng hiển thị. Bạn vẫn có thể chọn địa danh ở danh sách."
    : "Không tải được tọa độ. Bạn vẫn có thể chọn và đọc các địa danh trong danh sách.";

  select.replaceChildren(...places.map(place => create("option", { value: place.id }, place.title)));
  select.addEventListener("change", () => update(select.value));
  function markSelected(id) {
    document.querySelectorAll("#map-diagram [data-id], #map-unplaced [data-id]").forEach(item => {
      const selected = item.dataset.id === id;
      item.dataset.selected = String(selected);
      if (item.hasAttribute("aria-pressed")) item.setAttribute("aria-pressed", String(selected));
    });
  }

  // Khung rộng: bản đồ Việt Nam đặt bên trái; khung hẹp: đặt bên trên. Chỉ vẽ lại khi đổi cách xếp.
  let horizontal = null;
  function drawPlate() {
    const next = plate.clientWidth >= 560;
    if (next === horizontal) return;
    horizontal = next;
    const focused = document.activeElement?.closest?.("#map-diagram [data-id]")?.dataset.id;
    buildPlate(nodes, basemap, overview, id => update(id), next);
    if (currentId) markSelected(currentId);
    if (focused) diagram.querySelector(`[role="button"][data-id="${focused}"]`)?.focus({ preventScroll: true });
  }
  if (showPlate) {
    drawPlate();
    if ("ResizeObserver" in window) new ResizeObserver(drawPlate).observe(plate);
  }

  const missing = places.filter(place => !plotted.has(place.id));
  unplaced.hidden = !missing.length;
  if (missing.length) {
    const list = create("ul", { class: "vk-map-unplaced-list" }, ...missing.map(place => {
      const button = create("button", { type: "button", class: "vk-map-unplaced-button", "data-id": place.id, "aria-pressed": "false" }, place.title);
      button.addEventListener("click", () => update(place.id));
      return create("li", {}, button);
    }));
    unplaced.replaceChildren(
      create("h3", {}, "Chưa đặt được lên bản đồ"),
      create("p", {}, "Những nơi này chưa có tọa độ đại diện được đối chiếu nguồn, nên chưa được đánh dấu."),
      list,
    );
  }

  async function update(id) {
    const place = places.find(item => item.id === id);
    if (!place) return;
    currentId = id;
    select.value = id;
    markSelected(id);
    announce.textContent = `Đã chọn ${place.title}`;

    const reference = nodes.find(item => item.id === id)?.reference;
    const location = create("p", { class: "vk-map-location" });
    if (reference) {
      location.textContent = `Điểm đại diện: ${reference.name} · ${reference.coordinateText}. `;
      const href = safeUrl(reference.source);
      if (href) location.append(create("a", { href, target: "_blank", rel: "noopener noreferrer" }, "Nguồn tọa độ"));
    } else {
      location.textContent = coordinatesAvailable
        ? "Chưa có tọa độ đại diện được đối chiếu; địa danh này chưa được đặt trên bản đồ."
        : "Không thể xác định tọa độ vì dữ liệu chưa tải được.";
    }
    const link = create("a", { class: "vk-map-detail-link", href: detailPath(place.id, paths) }, "Đọc chi tiết →");
    const body = create("div", { class: "vk-map-details-body" }, create("h3", {}, place.title), create("p", { class: "vk-map-summary" }, place.summary), location, link);
    details.replaceChildren(body);

    const loaded = await loadImage(id);
    if (currentId !== id || !loaded) return;
    const figure = buildFigure(loaded);
    if (figure) details.prepend(figure);
  }

  document.querySelectorAll("[data-map-focus]").forEach(trigger => {
    if (!places.some(place => place.id === trigger.dataset.mapFocus)) return;
    trigger.hidden = false;
    trigger.addEventListener("click", () => {
      update(trigger.dataset.mapFocus);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      content.closest("section")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      diagram.querySelector(`[role="button"][data-id="${trigger.dataset.mapFocus}"]`)?.focus({ preventScroll: true });
    });
  });

  update(places[0].id);
}

async function initMap() {
  try {
    const [catalog, index, references, basemap, overview] = await Promise.all([
      loadCatalog(),
      loadSlugIndex().catch(() => ({})),
      fetch(new URL("../../data/map/coordinate-references.json", import.meta.url))
        .then(response => {
          if (!response.ok) throw new Error("Không tải được nguồn tọa độ.");
          return response.json();
        })
        .then(data => {
          if (!Array.isArray(data.points)) throw new Error("Dữ liệu tọa độ không hợp lệ.");
          return data.points;
        }).catch(() => null),
      fetch(new URL("../../data/map/basemap.json", import.meta.url))
        .then(response => (response.ok ? response.json() : null))
        .catch(() => null),
      fetch(new URL("../../data/map/vietnam-overview.json", import.meta.url))
        .then(response => (response.ok ? response.json() : null))
        .then(data => (Array.isArray(data?.countries) && data.countries.length ? data : null))
        .catch(() => null),
    ]);
    const url = new URL(window.location.href);
    const preview = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) && url.searchParams.get("preview") === "1";
    const places = catalog.filter(item => item.type === "place" && (item.status === "published" || preview));
    if (!places.length) { status.textContent = "Địa danh đang được biên tập. Mời bạn quay lại sau."; return; }
    renderExplorer({ places, references: references ?? [], paths: indexDetailPaths(index), basemap, overview, coordinatesAvailable: references !== null });
    status.hidden = true;
    content.hidden = false;
  } catch {
    status.textContent = "Không tải được địa danh. Vui lòng tải lại trang để thử lại.";
  }
}
initMap();
