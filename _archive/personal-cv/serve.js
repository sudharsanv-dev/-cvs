import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3050;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2"
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  let pathname = decodeURIComponent(url.pathname);

  if (pathname === "/") {
    pathname = "/index.html";
  } else if (!path.extname(pathname) && fs.existsSync(path.join(__dirname, `${pathname}.html`))) {
    pathname = `${pathname}.html`;
  }

  const filePath = path.join(__dirname, pathname);

  // Security check: ensure path is within directory
  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403, { "Content-Type": "text/plain" });
    return res.end("403 Forbidden");
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <title>404 Not Found</title>
          <style>
            body { background: #07080B; color: #F4F4F6; font-family: sans-serif; display: grid; place-content: center; height: 100vh; margin: 0; }
            h1 { font-size: 3rem; margin: 0 0 1rem 0; color: #00F2FE; }
            a { color: #4FACFE; text-decoration: none; }
          </style>
        </head>
        <body>
          <h1>404 // NODE NOT FOUND</h1>
          <p>Requested asset does not exist in CV registry.</p>
          <a href="/">Return to Orbit &rarr;</a>
        </body>
        </html>
      `);
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";

    res.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=3600",
      "Access-Control-Allow-Origin": "*"
    });

    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`\n==================================================`);
  console.log(`  TESLA-GRADE CV & PORTFOLIO ENGINE ACTIVE`);
  console.log(`  Local URL:   http://localhost:${PORT}`);
  console.log(`  Print CV:    http://localhost:${PORT}/resume.html`);
  console.log(`==================================================\n`);
});
