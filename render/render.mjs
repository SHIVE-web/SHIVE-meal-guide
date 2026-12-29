// Drive render/index.html in headless Chromium and turn frames into video.
//   node render/render.mjs preview [t1,t2,...]      -> previews/*.png (default: 3 stills per shot)
//   node render/render.mjs video [--workers 4]       -> outputs/<project>_short.mp4 (with outputs/final_mix.mp3)
// The project (name + scene module) comes from inputs/project.json.
import { createServer } from "node:http";
import { readFile, mkdir, writeFile, rm } from "node:fs/promises";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".woff2": "font/woff2" };

function serve() {
  return new Promise((res) => {
    const srv = createServer(async (req, rsp) => {
      try {
        const p = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname));
        if (!p.startsWith(ROOT)) throw new Error("outside");
        const body = await readFile(p);
        rsp.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" }); rsp.end(body);
      } catch { rsp.writeHead(404); rsp.end(); }
    });
    srv.listen(0, "127.0.0.1", () => res(srv));
  });
}

async function openPage(browser, port) {
  const page = await browser.newPage({ viewport: { width: PROJECT.width || 1080, height: PROJECT.height || 1920 }, deviceScaleFactor: 1 });
  page.on("pageerror", (e) => { console.error("PAGE ERROR", e.message); process.exit(2); });
  page.on("console", (m) => { if (m.type() === "error") console.error("console:", m.text()); });
  await page.goto(`http://127.0.0.1:${port}/render/index.html?scene=${SCENE}`);
  await page.waitForFunction(() => window.READY === true, null, { timeout: 1200000 });
  return page;
}
const launch = () => chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const PROJECT = JSON.parse(await readFile(path.join(ROOT, "inputs/project.json"), "utf8"));
const SCENE = PROJECT.scene || PROJECT.name;
const b64 = (d) => Buffer.from(d.split(",")[1], "base64");

function run(cmd, args, opts = {}) {
  return new Promise((res, rej) => { const p = spawn(cmd, args, { stdio: ["pipe", "inherit", "inherit"], ...opts }); p.on("close", (c) => (c === 0 ? res() : rej(new Error(cmd + " exited " + c)))); if (opts.input) { p.stdin.end(opts.input); } });
}

async function preview(times) {
  const srv = await serve(); const browser = await launch(); const page = await openPage(browser, srv.address().port);
  if (!times) {
    const shots = await page.evaluate(() => window.SHOT_TIMES);
    times = []; shots.forEach(([a, b]) => { b = Math.min(b, a + 30); times.push(a + 0.15, (a + b) / 2, b - 0.15); });
  }
  await mkdir(path.join(ROOT, "previews"), { recursive: true });
  for (const t of times) {
    const t0 = Date.now();
    const d = await page.evaluate((t) => window.renderTime(t), t);
    const name = `previews/t${t.toFixed(2).padStart(6, "0")}.png`;
    await writeFile(path.join(ROOT, name), b64(d));
    console.log(name, `${Date.now() - t0} ms`);
  }
  await browser.close(); srv.close();
}

async function renderChunk(port, a, b, outFile) {
  const browser = await launch(); const page = await openPage(browser, port);
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", "30", "-c:v", "mjpeg", "-i", "-",
    "-vf", "unsharp=5:5:0.45:5:5:0", "-c:v", "libx264", "-preset", "medium", "-crf", "15", "-pix_fmt", "yuv420p", "-r", "30", outFile], { stdio: ["pipe", "inherit", "inherit"] });
  const done = new Promise((res, rej) => ff.on("close", (c) => (c === 0 ? res() : rej(new Error("ffmpeg " + c)))));
  const t0 = Date.now();
  for (let f = a; f < b; f++) {
    const d = await page.evaluate((f) => window.renderFrame(f), f);
    if (!ff.stdin.write(b64(d))) await new Promise((r) => ff.stdin.once("drain", r));
    if ((f - a) % 60 === 0) console.log(`[${a}-${b}] frame ${f} (${((Date.now() - t0) / Math.max(1, f - a + 1)).toFixed(0)} ms/f)`);
  }
  ff.stdin.end(); await done; await browser.close();
}

async function video(workers) {
  const srv = await serve(); const port = srv.address().port;
  const tl = JSON.parse(await readFile(path.join(ROOT, "build/timeline.json"), "utf8"));
  const total = Math.round(tl.duration * 30);
  const dir = path.join(ROOT, "build/chunks"); await rm(dir, { recursive: true, force: true }); await mkdir(dir, { recursive: true });
  const per = Math.ceil(total / workers); const files = [];
  const jobs = [];
  for (let w = 0; w < workers; w++) {
    const a = w * per, b = Math.min(total, (w + 1) * per); if (a >= b) break;
    const f = path.join(dir, `chunk_${w}.mp4`); files.push(f); jobs.push(renderChunk(port, a, b, f));
  }
  await Promise.all(jobs); srv.close();
  const list = path.join(dir, "list.txt"); await writeFile(list, files.map((f) => `file '${f}'`).join("\n"));
  const silent = path.join(dir, "video.mp4");
  await run("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", silent]);
  await mux(silent, tl);
  console.log("wrote", `${total} frames`);
}
// re-render only the end: keep the first `fromSec` seconds of the existing output, render the rest
async function videoFrom(fromSec, workers = 4) {
  const srv = await serve(); const port = srv.address().port;
  const tl = JSON.parse(await readFile(path.join(ROOT, "build/timeline.json"), "utf8"));
  const total = Math.round(tl.duration * 30), F = Math.round(fromSec * 30);
  const name = path.join(ROOT, `outputs/${PROJECT.name}${(PROJECT.width || 1080) > (PROJECT.height || 1920) ? "" : "_short"}.mp4`);
  const dir = path.join(ROOT, "build/chunks"); await rm(dir, { recursive: true, force: true }); await mkdir(dir, { recursive: true });
  const head = path.join(dir, "head.mp4");
  await run("ffmpeg", ["-y", "-loglevel", "error", "-i", name, "-an", "-frames:v", String(F), "-c:v", "libx264", "-preset", "medium", "-crf", "15", "-pix_fmt", "yuv420p", "-r", "30", head]);
  const per = Math.ceil((total - F) / workers); const files = [head]; const jobs = [];
  for (let w = 0; w < workers; w++) { const a = F + w * per, b = Math.min(total, F + (w + 1) * per); if (a >= b) break; const f = path.join(dir, `chunk_${w}.mp4`); files.push(f); jobs.push(renderChunk(port, a, b, f)); }
  await Promise.all(jobs); srv.close();
  const list = path.join(dir, "list.txt"); await writeFile(list, files.map((f) => `file '${f}'`).join("\n"));
  const silent = path.join(dir, "video.mp4");
  await run("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", silent]);
  await mux(silent, tl);
  console.log("wrote", `${total} frames (${total - F} new)`);
}
// resumable render: 120-frame pieces saved under build/segs/ (finished pieces survive a restart and are skipped)
async function videoResume(workers = 4) {
  const { existsSync, renameSync, readdirSync, unlinkSync } = await import("node:fs");
  const srv = await serve(); const port = srv.address().port;
  const tl = JSON.parse(await readFile(path.join(ROOT, "build/timeline.json"), "utf8"));
  const total = Math.round(tl.duration * 30), N = 120;
  const dir = path.join(ROOT, "build/segs"); await mkdir(dir, { recursive: true });
  const stamp = path.join(dir, "stamp.txt"), key = `${PROJECT.name}:${total}:${tl.duration}`;
  if (!existsSync(stamp) || (await readFile(stamp, "utf8")) !== key) { for (const x of readdirSync(dir)) unlinkSync(path.join(dir, x)); await writeFile(stamp, key); }
  for (const x of readdirSync(dir)) if (x.endsWith(".part.mp4")) unlinkSync(path.join(dir, x));
  const all = []; for (let a = 0; a < total; a += N) all.push([a, Math.min(total, a + N)]);
  const segFile = ([a]) => path.join(dir, `seg_${String(a).padStart(5, "0")}.mp4`);
  const todo = all.filter((s) => !existsSync(segFile(s)));
  console.log(`${all.length - todo.length}/${all.length} pieces already done`);
  const worker = async () => { while (todo.length) { const s = todo.shift(); const part = segFile(s).replace(".mp4", ".part.mp4"); await renderChunk(port, s[0], s[1], part); renameSync(part, segFile(s)); console.log("piece done", s[0]); } };
  await Promise.all(Array.from({ length: workers }, worker)); srv.close();
  const list = path.join(dir, "list.txt"); await writeFile(list, all.map((s) => `file '${segFile(s)}'`).join("\n"));
  const silent = path.join(dir, "video.mp4");
  await run("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", silent]);
  await mux(silent, tl);
  console.log("wrote", `${total} frames`);
}
// master the mix to about -14 LUFS for Shorts and put it on the picture (the picture is copied untouched);
// "master_boost" windows from the timeline lift whole lines (e.g. the hook and the ending) after mastering
async function mux(silent, tl) {
  await mkdir(path.join(ROOT, "outputs"), { recursive: true });
  const outMp4 = path.join(ROOT, `outputs/${PROJECT.name}${(PROJECT.width || 1080) > (PROJECT.height || 1920) ? "" : "_short"}.mp4`);
  let af = `aresample=48000,dynaudnorm=f=150:g=15:p=0.9:m=8,acompressor=threshold=-24dB:ratio=4:attack=5:release=200:makeup=3,loudnorm=I=${tl.master_lufs ?? -14.6}:TP=-1.5:LRA=${tl.master_lufs ? 2 : 3}`;
  const mb = tl.master_boost || [];
  if (mb.length) {
    const terms = mb.map(([a, b, g]) => `${(g - 1).toFixed(3)}*clip(min((t-${a})/0.3\\,(${b}-t)/0.3)\\,0\\,1)`).join("+");
    af += `,volume='1+${terms}':eval=frame`;
  }
  af += ",aresample=48000,alimiter=limit=0.7:attack=5:release=80:level=false";   // loudnorm runs at 192 kHz: resample first, or the limiter misses the overs   // always end on a limiter: AAC must never go over 0 dB
  await run("ffmpeg", ["-y", "-loglevel", "error", "-i", silent, "-i", path.join(ROOT, "outputs/final_mix.mp3"),
    "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", af, "-ar", "48000", "-c:a", "aac", "-b:a", "192k",
    "-shortest", "-movflags", "+faststart", outMp4]);
  console.log("wrote", outMp4);
  await qa(outMp4);
}
// export checks: decodes cleanly, loudness/peak, no black flashes, no frozen picture (every shot must move)
async function qa(file) {
  const { spawnSync } = await import("node:child_process");
  const err = spawnSync("ffmpeg", ["-v", "error", "-i", file, "-f", "null", "-"], { encoding: "utf8" }).stderr.trim();
  const r = spawnSync("ffmpeg", ["-i", file, "-af", "ebur128=peak=true", "-vf", "blackdetect=d=0.03:pic_th=0.98,freezedetect=n=0.0003:d=1", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 1 << 28 }).stderr;
  const I = (r.match(/I:\s+(-?[\d.]+) LUFS/g) || []).pop(), P = (r.match(/Peak:\s+(-?[\d.]+) dBFS/g) || []).pop();
  const bad = r.split("\n").filter((l) => /black_start|freeze_start|freeze_duration/.test(l));
  console.log(`QA: ${err ? "DECODE ERRORS: " + err.split("\n")[0] : "decodes OK"} | ${I || "?"} | ${P || "?"}`);
  console.log(bad.length ? "QA: CHECK THESE:\n  " + bad.join("\n  ") : "QA: no black frames, no frozen picture");
}
// re-master the audio onto an already rendered video (no re-render; timing must be unchanged)
async function remux() {
  const tl = JSON.parse(await readFile(path.join(ROOT, "build/timeline.json"), "utf8"));
  const name = `outputs/${PROJECT.name}${(PROJECT.width || 1080) > (PROJECT.height || 1920) ? "" : "_short"}.mp4`;
  const silent = path.join(ROOT, "build/remux_silent.mp4");
  await run("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(ROOT, name), "-an", "-c:v", "copy", silent]);
  await mux(silent, tl);
}

const [mode, arg, arg2] = process.argv.slice(2);
if (mode === "preview") await preview(arg ? arg.split(",").map(Number) : null);
else if (mode === "video") await video(arg === "--workers" ? Number(arg2) : 4);
else if (mode === "video-from") await videoFrom(Number(arg), arg2 ? Number(arg2) : 4);
else if (mode === "remux") await remux();
else if (mode === "video-resume") await videoResume(arg ? Number(arg) : 4);
else console.log("usage: render.mjs preview [times] | video [--workers N] | video-from SECONDS [workers] | remux");
