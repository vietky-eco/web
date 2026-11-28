// Sơ đồ danh mục: vị trí chỉ để sắp xếp đều, không là tọa độ địa lý.
export function getPlaceNodes(records) {
  const places = records.filter(record => record.type === "place");
  const columns = 3;
  return places.map((place, index) => ({
    ...place,
    x: 120 + (index % columns) * 240,
    y: 70 + Math.floor(index / columns) * 135,
  }));
}
