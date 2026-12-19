// node render/thumb.mjs <out.png>  -> renders the scene's ?thumb shot at the project size (no captions)
import { createServer } from "node:http"; import { readFile, writeFile } from "node:fs/promises"; import path from "node:path"; import { fileURLToPath } from "node:url"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".woff2": "font/woff2" };
const P = JSON.parse(await readFile(path.join(ROOT, "inputs/project.json"), "utf8"));
const srv = createServer(async (q, r) => { try { const p = path.join(ROOT, decodeURIComponent(new URL(q.url, "http://x").pathname)); if (!p.startsWith(ROOT)) throw 0; const b = await readFile(p); r.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise((res) => srv.listen(0, "127.0.0.1", res));
const br = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const pg = await br.newPage({ viewport: { width: P.width || 1080, height: P.height || 1920 } });
pg.on("pageerror", (e) => { console.error("PAGE ERROR", e.message); process.exit(2); });
await pg.goto(`http://127.0.0.1:${srv.address().port}/render/index.html?scene=${P.scene}&thumb=1`);
await pg.waitForFunction(() => window.READY === true, null, { timeout: 300000 });
const d = await pg.evaluate(() => window.renderTime(5000));
await writeFile(process.argv[2] || "previews/thumb_raw.png", Buffer.from(d.split(",")[1], "base64"));
await br.close(); srv.close();
