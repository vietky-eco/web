const DRAFT_KEY_PREFIX = "vietky:demo:admin:draft:";
const PUBLISHED_KEY_PREFIX = "vietky:demo:admin:published:";

export const DEMO_ADMIN_EVENT_ID = "evt0021";

function safeRead(key) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (typeof parsed.title !== "string" || typeof parsed.content !== "string") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function safeWrite(key, payload) {
  try {
    window.localStorage.setItem(key, JSON.stringify(payload));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Trình duyệt không thể lưu dữ liệu demo vào bộ nhớ cục bộ (localStorage).",
    };
  }
}

function safeRemove(key) {
  try {
    window.localStorage.removeItem(key);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Trình duyệt không thể xóa dữ liệu demo khỏi bộ nhớ cục bộ (localStorage).",
    };
  }
}

export function getDemoDraft(eventId) {
  if (!eventId) return null;
  return safeRead(`${DRAFT_KEY_PREFIX}${eventId}`);
}

export function saveDemoDraft(eventId, { title, content }) {
  if (!eventId) return { ok: false, error: "Thiếu ID sự kiện." };
  return safeWrite(`${DRAFT_KEY_PREFIX}${eventId}`, {
    title,
    content,
    updatedAt: new Date().toISOString(),
  });
}

export function getDemoPublished(eventId) {
  if (!eventId) return null;
  return safeRead(`${PUBLISHED_KEY_PREFIX}${eventId}`);
}

export function publishDemoPost(eventId, { title, content }) {
  if (!eventId) return { ok: false, error: "Thiếu ID sự kiện." };
  const draftResult = saveDemoDraft(eventId, { title, content });
  if (!draftResult.ok) return draftResult;
  return safeWrite(`${PUBLISHED_KEY_PREFIX}${eventId}`, {
    title,
    content,
    publishedAt: new Date().toISOString(),
  });
}

export function unpublishDemoPost(eventId) {
  if (!eventId) return { ok: false, error: "Thiếu ID sự kiện." };
  return safeRemove(`${PUBLISHED_KEY_PREFIX}${eventId}`);
}
