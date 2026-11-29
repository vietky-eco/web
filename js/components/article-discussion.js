const STORAGE_KEY_PREFIX = "vietky:demo:discussion:";
export const MAX_COMMENT_LENGTH = 1000;

// Đúng 5 bài đọc chuyên sâu hiện có của Việt Ký (gắn theo ID thực thể ổn định).
export const DISCUSSION_ARTICLE_IDS = new Set([
  "evt0001",
  "evt0002",
  "evt0004",
  "evt0010",
  "evt0009",
]);

// Thảo luận mẫu từ dữ liệu tĩnh, không lưu vào localStorage để tránh nhân đôi khi tải lại.
const SAMPLE_DISCUSSIONS = {
  evt0001: [
    {
      author: "Minh Quân",
      timeLabel: "09:15 · 28/11/2026",
      body: "Vì sao sau khi thống nhất 12 sứ quân năm 968, Đinh Bộ Lĩnh vẫn giữ kinh đô ở Hoa Lư thay vì dời ngay ra vùng đồng bằng như Cổ Loa hay Đại La?",
      replies: [
        {
          author: "Thu Hà",
          timeLabel: "10:02 · 28/11/2026",
          body: "Bài viết có nêu rõ hai lý do chính: Hoa Lư vừa là căn cứ bản địa từ buổi đầu khởi nghiệp, vừa có núi đá bao bọc và sông ngòi xen kẽ thuận lợi phòng thủ trước sức ép phương Bắc khi triều đình mới còn non trẻ.",
        },
      ],
    },
    {
      author: "Quốc Bảo",
      timeLabel: "14:20 · 28/11/2026",
      body: "Chi tiết Trần Lãm ở Bố Hải Khẩu nhận cha con Đinh Bộ Lĩnh và giao binh quyền cho thấy ông không chỉ thắng bằng quân sự mà còn nhờ liên kết được với thế lực uy tín ở đồng bằng.",
    },
  ],
  evt0009: [
    {
      author: "Tuấn Kiệt",
      timeLabel: "10:12 · 24/11/2026",
      body: "Nếu không có trận đánh tan đoàn thuyền lương của Trương Văn Hổ ở Vân Đồn thì cục diện rút quân của Ô Mã Nhi tại Bạch Đằng có diễn ra sớm như vậy không?",
      replies: [
        {
          author: "Mai Chi",
          timeLabel: "10:45 · 24/11/2026",
          body: "Trận Vân Đồn cắt đứt nguồn tiếp tế chủ lực khiến quân Nguyên dù vào được Thăng Long vẫn rơi vào thế cô lập, buộc Thoát Hoan phải chia đường rút quân về nước và đẩy thủy quân vào bẫy sông Bạch Đằng.",
        },
      ],
    },
    {
      author: "Văn Hùng",
      timeLabel: "17:30 · 24/11/2026",
      body: "Bài viết nhấn mạnh rất đúng rằng cọc gỗ chỉ phát huy tác dụng nhờ tính toán chính xác con nước thủy triều cùng sự phối hợp giữa quân triều đình, quân địa phương và cư dân vùng sông nước.",
    },
  ],
};

function storageKey(articleId) {
  return `${STORAGE_KEY_PREFIX}${articleId}`;
}

function readStoredComments(articleId) {
  try {
    const raw = window.localStorage.getItem(storageKey(articleId));
    if (!raw) return { ok: true, items: [] };
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(
      item =>
        item &&
        typeof item === "object" &&
        typeof item.author === "string" &&
        typeof item.body === "string",
    )) throw new Error("Invalid stored comments");
    const usedIds = new Set(parsed.map(item => item.id).filter(Boolean));
    const items = parsed.map((item, index) => {
      if (item.id) return item;
      let id = `cmt-legacy-${index}`;
      while (usedIds.has(id)) id += "-legacy";
      usedIds.add(id);
      return { ...item, id };
    });
    return { ok: true, items };
  } catch {
    return {
      ok: false,
      items: [],
      error: "Không thể đọc dữ liệu bình luận từ bộ nhớ trình duyệt (localStorage).",
    };
  }
}

function writeStoredComments(articleId, items) {
  try {
    window.localStorage.setItem(storageKey(articleId), JSON.stringify(items));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Trình duyệt không cho phép lưu bình luận vào localStorage hoặc bộ nhớ đã đầy.",
    };
  }
}

function createEl(doc, tag, className, text) {
  const node = doc.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function formatTimestamp(isoString) {
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "Vừa xong";
    const timePart = date.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
    const datePart = date.toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
    return `${timePart} · ${datePart}`;
  } catch {
    return "Vừa xong";
  }
}

function renderCommentCard(doc, item, isSample, handlers = {}) {
  const { editingId = null, onStartEdit, onSaveEdit, onCancelEdit, onDelete } = handlers;
  const li = createEl(doc, "li", isSample ? "vk-discussion-item is-sample" : "vk-discussion-item");

  const header = createEl(doc, "div", "vk-discussion-item-head");
  const authorEl = createEl(doc, "strong", "vk-discussion-author", item.author);
  header.append(authorEl);

  if (isSample) {
    header.append(createEl(doc, "span", "vk-discussion-badge", "Thảo luận mẫu"));
    if (item.timeLabel) {
      header.append(createEl(doc, "span", "vk-discussion-time", item.timeLabel));
    }
  } else {
    const timeLabel = item.updatedAt
      ? `${formatTimestamp(item.createdAt)} · Đã chỉnh sửa`
      : formatTimestamp(item.createdAt);
    const timeEl = createEl(doc, "time", "vk-discussion-time", timeLabel);
    if (item.createdAt) timeEl.dateTime = item.createdAt;
    header.append(timeEl);
  }

  li.append(header);

  if (!isSample && editingId && item.id === editingId) {
    const editForm = createEl(doc, "form", "vk-discussion-edit-form");
    editForm.noValidate = true;

    const editTextarea = doc.createElement("textarea");
    editTextarea.className = "vk-discussion-edit-input";
    editTextarea.rows = 3;
    editTextarea.maxLength = MAX_COMMENT_LENGTH;
    editTextarea.value = item.body;
    editTextarea.setAttribute("aria-label", "Chỉnh sửa nội dung bình luận");

    const editFooter = createEl(doc, "div", "vk-discussion-edit-footer");
    const editCounter = createEl(
      doc,
      "span",
      "vk-discussion-counter",
      `${item.body.length} / ${MAX_COMMENT_LENGTH}`,
    );
    const editBtns = createEl(doc, "div", "vk-discussion-item-actions");
    const saveBtn = createEl(doc, "button", "vk-discussion-action-btn is-primary", "Lưu thay đổi");
    saveBtn.type = "submit";
    const cancelBtn = createEl(doc, "button", "vk-discussion-action-btn", "Hủy");
    cancelBtn.type = "button";
    editBtns.append(saveBtn, cancelBtn);
    editFooter.append(editCounter, editBtns);

    const editError = createEl(doc, "p", "vk-discussion-edit-error");
    editError.setAttribute("role", "alert");
    editError.hidden = true;

    editTextarea.addEventListener("input", () => {
      editCounter.textContent = `${editTextarea.value.length} / ${MAX_COMMENT_LENGTH}`;
    });
    cancelBtn.addEventListener("click", () => onCancelEdit?.());
    editForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const nextBody = editTextarea.value.trim();
      if (!nextBody) {
        editError.textContent = "Nội dung bình luận không được để trống.";
        editError.hidden = false;
        editTextarea.focus();
        return;
      }
      if (nextBody.length > MAX_COMMENT_LENGTH) {
        editError.textContent = `Bình luận tối đa ${MAX_COMMENT_LENGTH.toLocaleString("vi-VN")} ký tự.`;
        editError.hidden = false;
        editTextarea.focus();
        return;
      }
      onSaveEdit?.(item.id, nextBody);
    });

    editForm.append(editTextarea, editError, editFooter);
    li.append(editForm);
  } else {
    const bodyEl = createEl(doc, "p", "vk-discussion-body", item.body);
    li.append(bodyEl);

    if (!isSample) {
      const itemActions = createEl(doc, "div", "vk-discussion-item-actions");
      const editBtn = createEl(doc, "button", "vk-discussion-action-btn", "Chỉnh sửa");
      editBtn.type = "button";
      editBtn.addEventListener("click", () => onStartEdit?.(item.id));

      const deleteBtn = createEl(doc, "button", "vk-discussion-action-btn is-danger", "Xóa");
      deleteBtn.type = "button";
      deleteBtn.addEventListener("click", () => onDelete?.(item.id));

      itemActions.append(editBtn, deleteBtn);
      li.append(itemActions);
    }
  }

  if (isSample && Array.isArray(item.replies) && item.replies.length > 0) {
    const replyList = createEl(doc, "ul", "vk-discussion-replies");
    for (const reply of item.replies) {
      const replyLi = createEl(doc, "li", "vk-discussion-reply");
      const replyHead = createEl(doc, "div", "vk-discussion-item-head");
      replyHead.append(
        createEl(doc, "strong", "vk-discussion-author", reply.author),
        createEl(doc, "span", "vk-discussion-badge", "Thảo luận mẫu"),
      );
      if (reply.timeLabel) {
        replyHead.append(createEl(doc, "span", "vk-discussion-time", reply.timeLabel));
      }
      const replyBody = createEl(doc, "p", "vk-discussion-body", reply.body);
      replyLi.append(replyHead, replyBody);
      replyList.append(replyLi);
    }
    li.append(replyList);
  }

  return li;
}

export function initArticleDiscussion(articleElement, entityId) {
  if (!articleElement) return;
  const readingCol = articleElement.querySelector(".vk-detail-reading") ?? articleElement;
  readingCol.querySelector("#detail-discussion")?.remove();

  if (!DISCUSSION_ARTICLE_IDS.has(entityId)) return;

  const doc = articleElement.ownerDocument;
  const section = createEl(doc, "section", "vk-detail-discussion");
  section.id = "detail-discussion";
  section.setAttribute("aria-labelledby", "detail-discussion-title");

  const head = createEl(doc, "div", "vk-discussion-head");
  const heading = createEl(doc, "h2", null, "Thảo luận");
  heading.id = "detail-discussion-title";
  const countBadge = createEl(doc, "span", "vk-discussion-count", "0 ý kiến");
  head.append(heading, countBadge);

  const form = createEl(doc, "form", "vk-discussion-form");
  form.noValidate = true;

  const fieldAuthor = createEl(doc, "div", "vk-discussion-field");
  const labelAuthor = createEl(doc, "label", null, "Tên hiển thị");
  labelAuthor.htmlFor = "discussion-author";
  const inputAuthor = doc.createElement("input");
  inputAuthor.id = "discussion-author";
  inputAuthor.name = "author";
  inputAuthor.type = "text";
  inputAuthor.maxLength = 60;
  inputAuthor.required = true;
  inputAuthor.autocomplete = "nickname";
  inputAuthor.placeholder = "Ví dụ: Minh Khôi";
  fieldAuthor.append(labelAuthor, inputAuthor);

  const fieldBody = createEl(doc, "div", "vk-discussion-field");
  const bodyLabelRow = createEl(doc, "div", "vk-discussion-label-row");
  const labelBody = createEl(doc, "label", null, "Nội dung bình luận");
  labelBody.htmlFor = "discussion-body";
  const charCounter = createEl(doc, "span", "vk-discussion-counter", `0 / ${MAX_COMMENT_LENGTH}`);
  bodyLabelRow.append(labelBody, charCounter);

  const inputBody = doc.createElement("textarea");
  inputBody.id = "discussion-body";
  inputBody.name = "body";
  inputBody.rows = 4;
  inputBody.maxLength = MAX_COMMENT_LENGTH;
  inputBody.required = true;
  inputBody.placeholder = "Đặt câu hỏi hoặc chia sẻ góc nhìn của bạn về dấu mốc này...";
  fieldBody.append(bodyLabelRow, inputBody);

  const actions = createEl(doc, "div", "vk-discussion-actions");
  const submitBtn = createEl(doc, "button", "vk-discussion-submit", "Gửi bình luận");
  submitBtn.type = "submit";
  actions.append(submitBtn);

  const statusMsg = createEl(doc, "p", "vk-discussion-status");
  statusMsg.setAttribute("role", "alert");
  statusMsg.hidden = true;

  const demoNote = createEl(
    doc,
    "p",
    "vk-discussion-note",
    "Bình luận demo chỉ lưu trên trình duyệt này.",
  );

  form.append(fieldAuthor, fieldBody, actions, statusMsg, demoNote);

  const listWrap = createEl(doc, "div", "vk-discussion-list-wrap");
  const emptyMsg = createEl(
    doc,
    "p",
    "vk-discussion-empty",
    "Chưa có bình luận nào. Hãy chia sẻ câu hỏi hoặc ý kiến của bạn về bài viết này.",
  );
  emptyMsg.hidden = true;
  const list = createEl(doc, "ul", "vk-discussion-list");

  listWrap.append(emptyMsg, list);
  section.append(head, form, listWrap);
  readingCol.append(section);

  const sampleItems = SAMPLE_DISCUSSIONS[entityId] ?? [];
  let editingId = null;

  function setStatus(message, isError = true) {
    if (!message) {
      statusMsg.hidden = true;
      statusMsg.textContent = "";
      statusMsg.classList.remove("is-error", "is-success");
      return;
    }
    statusMsg.hidden = false;
    statusMsg.textContent = message;
    statusMsg.classList.toggle("is-error", isError);
    statusMsg.classList.toggle("is-success", !isError);
  }

  function handleSaveEdit(commentId, nextBody) {
    const readResult = readStoredComments(entityId);
    if (!readResult.ok) {
      setStatus(readResult.error, true);
      return;
    }
    const updated = readResult.items.map(item =>
      item.id === commentId
        ? { ...item, body: nextBody, updatedAt: new Date().toISOString() }
        : item,
    );
    const writeResult = writeStoredComments(entityId, updated);
    if (!writeResult.ok) {
      setStatus(writeResult.error, true);
      return;
    }
    editingId = null;
    setStatus("Đã cập nhật bình luận.", false);
    renderThread();
  }

  function handleDelete(commentId) {
    const readResult = readStoredComments(entityId);
    if (!readResult.ok) {
      setStatus(readResult.error, true);
      return;
    }
    const nextItems = readResult.items.filter(item => item.id !== commentId);
    const writeResult = writeStoredComments(entityId, nextItems);
    if (!writeResult.ok) {
      setStatus(writeResult.error, true);
      return;
    }
    if (editingId === commentId) editingId = null;
    setStatus("Đã xóa bình luận.", false);
    renderThread();
  }

  function renderThread() {
    const readResult = readStoredComments(entityId);
    if (!readResult.ok) {
      setStatus(readResult.error, true);
    }

    const userItems = readResult.items;
    const fragments = [];
    for (const item of userItems) {
      fragments.push(
        renderCommentCard(doc, item, false, {
          editingId,
          onStartEdit: (id) => {
            editingId = id;
            setStatus("");
            renderThread();
          },
          onCancelEdit: () => {
            editingId = null;
            renderThread();
          },
          onSaveEdit: handleSaveEdit,
          onDelete: handleDelete,
        }),
      );
    }
    for (const sample of sampleItems) {
      fragments.push(renderCommentCard(doc, sample, true));
    }

    const totalCount =
      userItems.length +
      sampleItems.reduce(
        (acc, item) => acc + 1 + (Array.isArray(item.replies) ? item.replies.length : 0),
        0,
      );
    countBadge.textContent = `${totalCount} ý kiến`;
    list.replaceChildren(...fragments);
    emptyMsg.hidden = fragments.length > 0;
  }

  inputBody.addEventListener("input", () => {
    charCounter.textContent = `${inputBody.value.length} / ${MAX_COMMENT_LENGTH}`;
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    setStatus("");

    const author = inputAuthor.value.trim();
    const body = inputBody.value.trim();

    if (!author) {
      setStatus("Vui lòng nhập tên hiển thị trước khi gửi.", true);
      inputAuthor.focus();
      return;
    }
    if (!body) {
      setStatus("Vui lòng nhập nội dung bình luận.", true);
      inputBody.focus();
      return;
    }
    if (body.length > MAX_COMMENT_LENGTH) {
      setStatus(`Bình luận tối đa ${MAX_COMMENT_LENGTH.toLocaleString("vi-VN")} ký tự.`, true);
      inputBody.focus();
      return;
    }

    const existing = readStoredComments(entityId);
    if (!existing.ok) {
      setStatus(existing.error, true);
      return;
    }
    const nextItems = [
      {
        id: `cmt-${Date.now()}`,
        author,
        body,
        createdAt: new Date().toISOString(),
      },
      ...existing.items,
    ];

    const writeResult = writeStoredComments(entityId, nextItems);
    if (!writeResult.ok) {
      setStatus(writeResult.error, true);
      return;
    }

    inputBody.value = "";
    charCounter.textContent = `0 / ${MAX_COMMENT_LENGTH}`;
    setStatus("Đã đăng bình luận trên trình duyệt này.", false);
    renderThread();
  });

  renderThread();
}
