// Trục theo kinh độ/vĩ độ; chỉ hiển thị các điểm đại diện có nguồn.
export const MAP_BOUNDS = Object.freeze({ west: 105.4, east: 106.05, south: 19.9, north: 21.2 });
export function projectCoordinates(longitude, latitude) {
  const { west, east, south, north } = MAP_BOUNDS;
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude) || longitude < west || longitude > east || latitude < south || latitude > north) return null;
  return { x: 70 + (longitude - west) / (east - west) * 550, y: 40 + (north - latitude) / (north - south) * 350 };
}
export function getPlaceNodes(records, references) {
  const byId = new Map(records.filter(record => record.type === "place").map(record => [record.id, record]));
  return references.flatMap(reference => {
    if (!reference || typeof reference !== "object" ||
        typeof reference.name !== "string" || !reference.name.trim() ||
        typeof reference.coordinateText !== "string" || !reference.coordinateText.trim()) return [];
    const place = byId.get(reference.placeId);
    const position = projectCoordinates(reference.longitude, reference.latitude);
    return place && position ? [{ ...place, ...position, reference }] : [];
  });
}
