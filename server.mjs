import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_PORT = 5176;
const rawPort = process.env.PORT;
const parsedPort = rawPort === undefined || rawPort === "" ? DEFAULT_PORT : Number(rawPort);
const PORT = Number.isInteger(parsedPort) && parsedPort >= 1 && parsedPort <= 65535 ? parsedPort : DEFAULT_PORT;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon"
};

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];

  if (urlPath === "/api/health") {
    return sendJson(res, 200, { ok: true, app: "TuDienTiengVietLop5" });
  }

  let relativePath = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  try {
    relativePath = decodeURIComponent(relativePath);
  } catch {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Bad Request");
    return;
  }

  const resolvedPath = path.resolve(__dirname, relativePath);
  const rootPrefix = __dirname.endsWith(path.sep) ? __dirname : __dirname + path.sep;
  if (resolvedPath !== __dirname && !resolvedPath.startsWith(rootPrefix)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  fs.stat(resolvedPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
      return;
    }

    const ext = path.extname(resolvedPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": contentType });
    fs.createReadStream(resolvedPath).pipe(res);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`TuDienTiengVietLop5 dang chay tai http://127.0.0.1:${PORT}`);
});
