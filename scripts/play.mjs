// Dependency-free local server. Only serves the built game on loopback.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
const root = resolve(fileURLToPath(new URL("../dist/", import.meta.url)));
try {
  await stat(resolve(root, "index.html"));
} catch {
  console.error("Please run npm install and npm run build first.");
  process.exit(1);
}
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".json": "application/json",
};
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost"),
      name = decodeURIComponent(url.pathname),
      path = resolve(root, "." + (name === "/" ? "/index.html" : name));
    if (path !== root && !path.startsWith(root + sep)) {
      res.writeHead(403);
      res.end();
      return;
    }
    const data = await readFile(path);
    res.writeHead(200, {
      "Content-Type": types[extname(path)] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
});
server.on("error", (e) => {
  console.error("Could not open local game:", e.message);
  process.exit(1);
});
server.listen(4173, "127.0.0.1", () =>
  console.log(
    "Isles & Bridges is ready: http://127.0.0.1:4173/\nKeep this window open while you play. Press Ctrl+C to stop.",
  ),
);
