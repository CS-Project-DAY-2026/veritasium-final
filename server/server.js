const http = require("http");
const fs = require("fs");
const path = require("path");

const repositoryRoot = path.resolve(__dirname, "..");
const publicRoot = path.join(repositoryRoot, "public");
const root = path.join(publicRoot, "client");
const assetsRoot = path.join(publicRoot, "assets");
const port = Number(process.env.PORT || 4173);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg"
};

http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || "/").split("?")[0]);
  const requested = urlPath === "/" ? "/index.html" : urlPath;
  const isAssetRequest = requested === "/assets" || requested.startsWith("/assets/");
  const base = isAssetRequest ? assetsRoot : root;
  const relativePath = isAssetRequest ? requested.slice("/assets".length) : requested;
  const filePath = path.resolve(base, "." + relativePath);
  if (!filePath.startsWith(base + path.sep) && filePath !== base) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(error.code === "ENOENT" ? 404 : 500);
      res.end(error.code === "ENOENT" ? "Not found" : "Server error");
      return;
    }
    res.writeHead(200, {
      "Content-Type": types[path.extname(filePath).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-cache"
    });
    res.end(data);
  });
}).listen(port, "0.0.0.0", () => {
  console.log(`Veritasium available at http://localhost:${port}`);
});
