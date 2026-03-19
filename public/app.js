const API = "http://localhost:3000/api";

let allTasks = [];
let allColumns = [];
let draggedTaskId = null;

async function fetchBoard() {
  const res = await fetch(`${API}/board`);
  const data = await res.json();
  allColumns = data.columns;
  allTasks = data.tasks;
  renderBoard(allTasks);
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

function buildTaskCard(task) {
  const card = document.createElement("div");
  card.className = "task-card";
  card.dataset.id = task.id;
  card.draggable = true;

  const priorityLabel = {
    high: "Alta",
    medium: "Média",
    low: "Baixa",
  };

  card.innerHTML = `
    <div class="task-top">
      <span class="task-title">${escapeHtml(task.title)}</span>
      <div class="task-actions">
        <button class="task-btn delete" data-id="${task.id}" title="Deletar">✕</button>
      </div>
    </div>
    ${task.description ? `<p class="task-desc">${escapeHtml(task.description)}</p>` : ""}
    <div class="task-footer">
      <div class="task-meta">
        <span class="priority-badge priority-${task.priority}">${priorityLabel[task.priority]}</span>
        ${task.tag ? `<span class="task-tag">${escapeHtml(task.tag)}</span>` : ""}
      </div>
      <span class="task-date">${formatDate(task.createdAt)}</span>
    </div>
  `;

  card.addEventListener("dragstart", (e) => {
    draggedTaskId = task.id;
    setTimeout(() => card.classList.add("dragging"), 0);
    e.dataTransfer.effectAllowed = "move";
  });

  card.addEventListener("dragend", () => {
    card.classList.remove("dragging");
    draggedTaskId = null;
  });

  card.querySelector(".delete").addEventListener("click", async (e) => {
    e.stopPropagation();
    const id = e.currentTarget.dataset.id;
    await deleteTask(id);
  });

  return card;
}

function renderBoard(tasks) {
  const board = document.getElementById("board");
  board.innerHTML = "";

  allColumns.forEach((col) => {
    const colTasks = tasks.filter((t) => t.columnId === col.id);

    const column = document.createElement("div");
    column.className = `column col-${col.id.split("-")[1]}`;
    column.dataset.colId = col.id;

    column.innerHTML = `
      <div class="column-header">
        <div class="column-title-wrap">
          <div class="column-dot"></div>
          <span class="column-title">${col.title}</span>
        </div>
        <span class="column-count">${colTasks.length}</span>
      </div>
      <div class="column-body" data-col="${col.id}">
        ${colTasks.length === 0 ? `<div class="empty-state"><span class="empty-icon">○</span><span class="empty-text">Nenhuma tarefa</span></div>` : ""}
      </div>
    `;

    const body = column.querySelector(".column-body");

    colTasks.forEach((t) => {
      body.appendChild(buildTaskCard(t));
    });

    column.addEventListener("dragover", (e) => {
      e.preventDefault();
      column.classList.add("drag-over");
    });

    column.addEventListener("dragleave", () => {
      column.classList.remove("drag-over");
    });

    column.addEventListener("drop", async (e) => {
      e.preventDefault();
      column.classList.remove("drag-over");
      if (!draggedTaskId) return;
      await moveTask(draggedTaskId, col.id);
    });

    board.appendChild(column);
  });
}

async function deleteTask(id) {
  await fetch(`${API}/tasks/${id}`, { method: "DELETE" });
  allTasks = allTasks.filter((t) => t.id !== id);
  renderBoard(allTasks);
}

async function moveTask(taskId, newColId) {
  const task = allTasks.find((t) => t.id === taskId);
  if (!task || task.columnId === newColId) return;

  await fetch(`${API}/tasks/${taskId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ columnId: newColId }),
  });

  task.columnId = newColId;
  renderBoard(allTasks);
}

async function createTask(payload) {
  const res = await fetch(`${API}/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) return null;
  const task = await res.json();
  allTasks.push(task);
  renderBoard(allTasks);
  return task;
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function openModal() {
  document.getElementById("modalOverlay").classList.add("open");
  document.getElementById("taskTitle").focus();
}

function closeModal() {
  document.getElementById("modalOverlay").classList.remove("open");
  document.getElementById("taskTitle").value = "";
  document.getElementById("taskDesc").value = "";
  document.getElementById("taskTag").value = "";
  document.getElementById("taskPriority").value = "medium";
  document.getElementById("taskColumn").value = "col-1";
}

document.getElementById("openModal").addEventListener("click", openModal);
document.getElementById("closeModal").addEventListener("click", closeModal);
document.getElementById("cancelModal").addEventListener("click", closeModal);

document.getElementById("modalOverlay").addEventListener("click", (e) => {
  if (e.target === document.getElementById("modalOverlay")) closeModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});

document.getElementById("submitTask").addEventListener("click", async () => {
  const title = document.getElementById("taskTitle").value.trim();
  if (!title) {
    document.getElementById("taskTitle").focus();
    return;
  }

  const payload = {
    title,
    description: document.getElementById("taskDesc").value.trim(),
    columnId: document.getElementById("taskColumn").value,
    priority: document.getElementById("taskPriority").value,
    tag: document.getElementById("taskTag").value.trim(),
  };

  await createTask(payload);
  closeModal();
});

document.getElementById("taskTitle").addEventListener("keydown", (e) => {
  if (e.key === "Enter") document.getElementById("submitTask").click();
});

document.getElementById("searchInput").addEventListener("input", (e) => {
  const query = e.target.value.toLowerCase().trim();
  if (!query) {
    renderBoard(allTasks);
    return;
  }
  const filtered = allTasks.filter(
    (t) =>
      t.title.toLowerCase().includes(query) ||
      t.description?.toLowerCase().includes(query) ||
      t.tag?.toLowerCase().includes(query)
  );
  renderBoard(filtered);
});

fetchBoard();
