import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
const assets = readdirSync("dist/assets"),
  main = assets.find((n) => /^index-.*\.js$/.test(n)),
  css = assets.find((n) => /^index-.*\.css$/.test(n)),
  worker = assets.find((n) => /^generator\.worker-.*\.js$/.test(n));
if (!main || !css || !worker) throw new Error("Run npm run build first.");
let script = readFileSync(join("dist/assets", main), "utf8");
const workerCode = readFileSync(join("dist/assets", worker), "utf8");
script = script.replace(
  /new URL\("\/assets\/generator\.worker-[^"]+",import\.meta\.url\)/g,
  `URL.createObjectURL(new Blob([${JSON.stringify(workerCode)}],{type:'text/javascript'}))`,
);
if (script.includes("new URL(") && script.includes("import.meta.url"))
  throw new Error("Worker URL was not inlined.");
const art = Object.fromEntries(
  readdirSync("public/art")
    .filter((n) => n.endsWith(".webp"))
    .map((n) => [
      n.slice(0, -5),
      "data:image/webp;base64," +
        readFileSync(join("public/art", n)).toString("base64"),
    ]),
);
const favicon =
  "data:image/png;base64," +
  readFileSync("public/brand/favicon-32.png").toString("base64");
const html = `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#07172f"><title>Isles & Bridges — Offline Edition</title><link rel="icon" href="${favicon}"><style>${readFileSync(join("dist/assets", css), "utf8")}</style></head><body><div id="app"></div><script>globalThis.BRIDGES_OFFLINE_ART=${JSON.stringify(art)}</script><script type="module">${script.replaceAll("</script", "<\\/script")}</script></body></html>`;
mkdirSync("release", { recursive: true });
writeFileSync("release/Isles-and-Bridges.html", html);
console.log(
  `Offline edition: ${(Buffer.byteLength(html) / 1024 / 1024).toFixed(1)} MB; all ${Object.keys(art).length} images, game code, puzzles and generator embedded.`,
);
