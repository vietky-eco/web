// Bản đồ tọa độ: trục theo kinh độ/vĩ độ, cùng tỷ lệ theo cả hai chiều (~5,4 đơn vị/km).
// Chỉ hiển thị các điểm đại diện có nguồn; không biểu diễn ranh giới lịch sử.
export const MAP_BOUNDS = Object.freeze({ west: 105.4, east: 106.35, south: 19.9, north: 21.15 });
export const MAP_FRAME = Object.freeze({ x: 0, y: 0, width: 534, height: 750 });

const KM_PER_DEGREE = 111.2;

// Bản đồ Việt Nam toàn cảnh (gồm quần đảo Hoàng Sa và Trường Sa) để định vị vùng phóng to.
export const OVERVIEW_BOUNDS = Object.freeze({ west: 101.8, east: 116.6, south: 7.0, north: 23.6 });

/** Chiều cao khung để giữ cùng tỷ lệ km theo hai chiều tại vĩ độ giữa. */
export function equalScaleHeight(bounds, width) {
  const middle = (bounds.north + bounds.south) / 2 * Math.PI / 180;
  return width * (bounds.north - bounds.south) / ((bounds.east - bounds.west) * Math.cos(middle));
}

function lens({ longitude, latitude, radiusKm, cx, cy, r }) {
  const dLat = radiusKm / KM_PER_DEGREE;
  const dLon = dLat / Math.cos(latitude * Math.PI / 180);
  return {
    center: Object.freeze({ longitude, latitude }),
    radiusKm,
    circle: Object.freeze({ cx, cy, r }),
    bounds: Object.freeze({ west: longitude - dLon, east: longitude + dLon, south: latitude - dLat, north: latitude + dLat }),
    frame: Object.freeze({ x: cx - r, y: cy - r, width: 2 * r, height: 2 * r }),
  };
}

// Kính lúp quanh Thăng Long, vì Hoàng thành và Văn Miếu chỉ cách nhau khoảng 1 km.
export const MAP_INSET = Object.freeze({
  anchorPlaceId: "plc0002",
  ...lens({ longitude: 105.832, latitude: 21.046, radiusKm: 3.6, cx: 432, cy: 214, r: 86 }),
});

/** Chiếu không kiểm tra biên, dùng cho lớp nền vẽ lấn ra ngoài khung rồi được cắt. */
export function projectPoint(longitude, latitude, bounds = MAP_BOUNDS, frame = MAP_FRAME) {
  const { west, east, south, north } = bounds;
  return {
    x: frame.x + (longitude - west) / (east - west) * frame.width,
    y: frame.y + (north - latitude) / (north - south) * frame.height,
  };
}

export function projectCoordinates(longitude, latitude, bounds = MAP_BOUNDS, frame = MAP_FRAME) {
  const { west, east, south, north } = bounds;
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude) || longitude < west || longitude > east || latitude < south || latitude > north) return null;
  return projectPoint(longitude, latitude, bounds, frame);
}

/** Số đơn vị bản đồ trên mỗi km, tính theo chiều dọc (vĩ độ). */
export function unitsPerKm(bounds = MAP_BOUNDS, frame = MAP_FRAME) {
  return frame.height / ((bounds.north - bounds.south) * KM_PER_DEGREE);
}

function insetPosition(longitude, latitude) {
  const position = projectCoordinates(longitude, latitude, MAP_INSET.bounds, MAP_INSET.frame);
  if (!position) return null;
  const { cx, cy, r } = MAP_INSET.circle;
  return Math.hypot(position.x - cx, position.y - cy) <= r - 8 ? position : null;
}

export function getPlaceNodes(records, references) {
  const byId = new Map(records.filter(record => record.type === "place").map(record => [record.id, record]));
  return references.flatMap(reference => {
    if (!reference || typeof reference !== "object" ||
        typeof reference.name !== "string" || !reference.name.trim() ||
        typeof reference.coordinateText !== "string" || !reference.coordinateText.trim()) return [];
    const place = byId.get(reference.placeId);
    const position = projectCoordinates(reference.longitude, reference.latitude);
    if (!place || !position) return [];
    const inset = insetPosition(reference.longitude, reference.latitude);
    return [{ ...place, ...position, inset, reference }];
  });
}
