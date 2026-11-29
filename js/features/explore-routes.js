const TOPICS = [
  { type: "event", title: "Sự kiện lịch sử" },
  { type: "person", title: "Nhân vật lịch sử" },
  { type: "place", title: "Địa danh lịch sử" },
  { type: "culture", title: "Văn hóa" },
];

// Một sự kiện có thể thuộc nhiều thời kỳ; không tự suy đoán thời kỳ từ niên đại.
export function groupExploreRecords(records) {
  const periods = records.filter(item => item.type === "period").map(period => ({
    title: period.title,
    id: period.id,
    items: records.filter(item => item.type !== "period" && item.periodIds.includes(period.id)),
  })).filter(group => group.items.length);
  const topics = TOPICS.map(({ type, title }) => ({
    title,
    id: type,
    items: records.filter(item => item.type === type),
  })).filter(group => group.items.length);
  return { periods, topics };
}
