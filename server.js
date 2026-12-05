import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8080);
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".ico": "image/x-icon"
};

function readBody(req, maxBytes = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        req.destroy();
        reject(new Error("Payload too large"));
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function proxyGemini(res, targetUrl, bodyText, useHeaderKey = false) {
  if (!GEMINI_API_KEY) {
    res.writeHead(503, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: { message: "Server GEMINI_API_KEY not configured." } }));
    return;
  }

  const headers = { "Content-Type": "application/json" };
  let url = targetUrl;
  if (useHeaderKey) {
    headers["x-goog-api-key"] = GEMINI_API_KEY;
  } else {
    url = `${targetUrl}?key=${encodeURIComponent(GEMINI_API_KEY)}`;
  }

  try {
    const upstream = await fetch(url, {
      method: "POST",
      headers,
      body: bodyText
    });
    const text = await upstream.text();
    res.writeHead(upstream.status, {
      "Content-Type": upstream.headers.get("content-type") || "application/json"
    });
    res.end(text);
  } catch (err) {
    res.writeHead(502, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: { message: err.message || "Upstream Gemini request failed" } }));
  }
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const pathname = decodeURIComponent(urlObj.pathname);

  if (pathname === "/api/config" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify({ serverKeyConfigured: Boolean(GEMINI_API_KEY) }));
    return;
  }

  if (req.method === "POST" && pathname === "/api/diagnose") {
    const body = await readBody(req).catch((e) => {
      res.writeHead(413, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: { message: e.message } }));
      return null;
    });
    if (body !== null) {
      await proxyGemini(
        res,
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
        body
      );
    }
    return;
  }

  if (req.method === "POST" && pathname === "/api/tts") {
    const body = await readBody(req, 1024 * 1024).catch(() => null);
    if (body !== null) {
      await proxyGemini(
        res,
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent",
        body
      );
    }
    return;
  }

  if (req.method === "POST" && pathname === "/api/decisions") {
    const body = await readBody(req, 12 * 1024 * 1024).catch(() => null);
    if (body !== null) {
      await proxyGemini(
        res,
        "https://generativelanguage.googleapis.com/v1beta/decisions",
        body,
        true
      );
    }
    return;
  }

  // Static file serving
  const relPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const safePath = path.normalize(relPath).replace(/^(\.\.[/\\])+/, "");
  const fullPath = path.join(__dirname, safePath);

  if (!fullPath.startsWith(__dirname) || safePath.startsWith(".")) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.stat(fullPath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404);
      res.end("Not Found");
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    const mime = MIME_TYPES[ext] || "application/octet-stream";
    const cacheControl =
      ext === ".js" || ext === ".css" || ext === ".html"
        ? "no-cache"
        : "public, max-age=86400";
    res.writeHead(200, { "Content-Type": mime, "Cache-Control": cacheControl });
    fs.createReadStream(fullPath).pipe(res);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`FixLah listening on http://0.0.0.0:${PORT} (serverKey=${Boolean(GEMINI_API_KEY)})`);
});
