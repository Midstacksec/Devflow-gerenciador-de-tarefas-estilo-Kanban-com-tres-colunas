const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const url = require("url");

const PORT = 3000;
const DB_FILE = path.join(__dirname, "db.json");
const PUBLIC_DIR = path.join(__dirname, "public");

const MIME_TYPES = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

function loadDatabase() {
  if (!fs.existsSync(DB_FILE)) {
    const initial = {
      columns: [
        { id: "col-1", title: "A Fazer", order: 0 },
        { id: "col-2", title: "Em Progresso", order: 1 },
        { id: "col-3", title: "Concluído", order: 2 },
      ],
      tasks: [],
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return { columns: [], tasks: [] };
  }
}

function saveDatabase(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

function sendJSON(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function serveStatic(res, filePath) {
  const ext = path.extname(filePath);
  const mime = MIME_TYPES[ext] || "application/octet-stream";

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    res.writeHead(200, { "Content-Type": mime });
    res.end(data);
  });
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk.toString()));
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname;
  const method = req.method;

  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  if (pathname.startsWith("/api")) {
    const db = loadDatabase();

    if (pathname === "/api/board" && method === "GET") {
      return sendJSON(res, 200, db);
    }

    if (pathname === "/api/tasks" && method === "POST") {
      const body = await parseBody(req);
      if (!body.title || !body.columnId) {
        return sendJSON(res, 400, { error: "title and columnId are required" });
      }
      const task = {
        id: crypto.randomUUID(),
        title: body.title.trim(),
        description: body.description?.trim() || "",
        columnId: body.columnId,
        priority: body.priority || "medium",
        createdAt: new Date().toISOString(),
        tag: body.tag || "",
      };
      db.tasks.push(task);
      saveDatabase(db);
      return sendJSON(res, 201, task);
    }

    const taskMatch = pathname.match(/^\/api\/tasks\/([^/]+)$/);
    if (taskMatch) {
      const taskId = taskMatch[1];
      const taskIndex = db.tasks.findIndex((t) => t.id === taskId);

      if (method === "PUT") {
        if (taskIndex === -1) return sendJSON(res, 404, { error: "Task not found" });
        const body = await parseBody(req);
        db.tasks[taskIndex] = { ...db.tasks[taskIndex], ...body };
        saveDatabase(db);
        return sendJSON(res, 200, db.tasks[taskIndex]);
      }

      if (method === "DELETE") {
        if (taskIndex === -1) return sendJSON(res, 404, { error: "Task not found" });
        const removed = db.tasks.splice(taskIndex, 1);
        saveDatabase(db);
        return sendJSON(res, 200, removed[0]);
      }
    }

    return sendJSON(res, 404, { error: "Route not found" });
  }

  if (pathname === "/" || pathname === "/index.html") {
    return serveStatic(res, path.join(PUBLIC_DIR, "index.html"));
  }

  const filePath = path.join(PUBLIC_DIR, pathname);
  if (filePath.startsWith(PUBLIC_DIR)) {
    return serveStatic(res, filePath);
  }

  res.writeHead(403);
  res.end("Forbidden");
});

server.listen(PORT, () => {
  console.log(`DevFlow running at http://localhost:${PORT}`);
});
