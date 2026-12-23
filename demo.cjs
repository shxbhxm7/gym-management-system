// Local preview of the bundled frontend. No database, credentials or network APIs.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "client", "dist");
if (!fs.existsSync(path.join(root, "index.html")))
  throw Error("Build the client first with npm --prefix client run build");
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
};
const files = new Map(
  fs
    .readdirSync(root, { recursive: true })
    .filter((f) => mime[path.extname(f)])
    .map((f) => ["/" + f.split(path.sep).join("/"), f]),
);
http
  .createServer((req, res) => {
    const url = req.url.split("?")[0];
    res.setHeader("Cache-Control", "no-store");
    if (url.startsWith("/api/")) {
      res.setHeader("Content-Type", "application/json");
      if (url === "/api/auth/config")
        return res.end('{"registrationOpen":false}');
      res.statusCode = 401;
      return res.end(
        JSON.stringify({
          message: "Offline preview. Select Explore read-only demo.",
        }),
      );
    }
    const file = files.get(url) || "index.html";
    res.setHeader("Content-Type", mime[path.extname(file)]);
    fs.createReadStream(path.join(root, file)).pipe(res);
  })
  .listen(4180, "127.0.0.1", () =>
    console.log(
      "Open http://127.0.0.1:4180 and select Explore read-only demo. Press Ctrl+C to stop.",
    ),
  );
