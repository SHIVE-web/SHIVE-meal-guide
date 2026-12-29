// Penicillin (London, 1928): he left dirty lab dishes out for a month, came back to a fuzzy green mold with a clean
// germ-free circle around it, and that mess became the first antibiotic. One continuous take through a 1920s
// hospital lab: the pile of dishes, the lab partner holding his nose, the calendar and the London window, the
// chalkboard (the clean circle, 12 years, the germ wall bursting, the Illinois cantaloupe), the two shrugging
// doctors with their tea, the three "dead" tests, the war glow, the Nobel medal, and SUBSCRIBE by the dish pile.
import {
  THREE, W, H, DUR, clamp, lerp, sstep, easeIO, easeOut, V, mulberry, popIn, wt, LS,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS,
  makeStick, blinkAt, signText, makeBoard, redrawBoard, makePuffs, burst,
  P, walkPose, cam, makeRig, installFrames, octx, moodTrack, LOOK, glowSprite,
} from "../lib/core.js";
LOOK.skewLines = true;

const PI = Math.PI;

Object.assign(MOODS, {
  lab28: { top: 0x6a5a4a, bot: 0xb8a080, sun: 0xffe2b0, sunI: 2.9, sunDir: [9, 3.6, 7], hemiS: 0xfff0dc, hemiG: 0x7a4a30, hemiI: 0.5, fog: 0x5a4a3a, fogN: 45, fogF: 140, exp: 1.08, sunSky: [1, 0.35, 0.2], stars: 0 },
  war28: { top: 0x5a2010, bot: 0x8a4020, sun: 0xff9a60, sunI: 2.2, sunDir: [9, 3.6, 7], hemiS: 0xffb890, hemiG: 0x4a1a10, hemiI: 0.5, fog: 0x402018, fogN: 45, fogF: 140, exp: 1.0, sunSky: [1, 0.35, 0.2], stars: 0 },
});

// ================================================================== textures + materials
const T = {};
T.planks = canvasTex(256, 256, (g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#c86a3a" : "#d87a44"; g.fillRect(0, k * 32, w, 32); g.fillStyle = "#3a2414"; g.fillRect(0, k * 32, w, 2); g.fillRect((k * 97) % w, k * 32, 2, 32); } speckle(g, w, h, 400, ["#5a3a20", "#8a6040"], 1, 2, 0.35); }, [5, 5]);
T.plaster = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#ffe48a"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffd65a"; for (let k = 0; k < 8; k++) g.fillRect(k * 32, 0, 14, h); g.fillStyle = "#ffffff"; for (let k = 0; k < 24; k++) { g.beginPath(); g.arc((k * 53) % w + 8, (k * 97) % h, 3, 0, 7); g.fill(); } }, [6, 2]);
T.panel = canvasTex(256, 128, (g, w, h) => { g.fillStyle = "#1fb8b0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#11807a"; g.lineWidth = 6; for (let k = 0; k < 4; k++) g.strokeRect(k * 64 + 8, 12, 48, h - 24); speckle(g, w, h, 200, ["#5a3418", "#7a4a28"], 1, 2, 0.3); }, [6, 1]);
// petri dish tops: germ lawn, mold with the clean ring, all dead (grey)
function agar(kind) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = kind === "dead" ? "#b8b4a4" : "#f0d890"; g.beginPath(); g.arc(128, 128, 128, 0, 7); g.fill();
    const r = mulberry(kind === "mold" ? 5 : 9);
    const mx = 150, my = 112, ring = 64;
    for (let k = 0; k < 160; k++) {
      const x = 20 + r() * 216, y = 20 + r() * 216; if ((x - 128) ** 2 + (y - 128) ** 2 > 112 ** 2) continue;
      if (kind === "mold" && (x - mx) ** 2 + (y - my) ** 2 < ring ** 2) continue;
      g.fillStyle = kind === "dead" ? "#8a8678" : ["#f8f0c8", "#e8c060", "#fff4d8"][k % 3]; g.beginPath(); g.arc(x, y, 4 + r() * 5, 0, 7); g.fill();
    }
    if (kind === "mold") {
      g.fillStyle = "rgba(255,250,230,0.55)"; g.beginPath(); g.arc(mx, my, ring, 0, 7); g.fill();
      for (let k = 0; k < 40; k++) { const a = r() * 7, d = r() * 30; g.fillStyle = ["#4a8a2a", "#6ab83a", "#2a5a1a", "#9ad860"][k % 4]; g.beginPath(); g.arc(mx + Math.cos(a) * d, my + Math.sin(a) * d, 6 + r() * 8, 0, 7); g.fill(); }
      g.fillStyle = "#f4f8e8"; g.beginPath(); g.arc(mx, my, 7, 0, 7); g.fill();
    }
  });
}
T.germs = agar("germs"); T.mold = agar("mold"); T.dead = agar("dead");
const MAT = {
  planks: new THREE.MeshStandardMaterial({ map: T.planks, roughness: 0.6 }),
  plaster: new THREE.MeshStandardMaterial({ map: T.plaster, roughness: 0.9 }),
  panel: new THREE.MeshStandardMaterial({ map: T.panel, roughness: 0.6 }),
  wood: M.std(0xff7a3a, { roughness: 0.55 }),
  bench: M.std(0x7a3fb0, { roughness: 0.4 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xeef6f4, roughness: 0.05, transparent: true, opacity: 0.4 }),
  brass: M.std(0xc8a040, { roughness: 0.3, metalness: 0.8 }),
  gold: M.std(0xffc83a, { roughness: 0.25, metalness: 0.9, emissive: 0x8a5a00, emissiveIntensity: 0.3 }),
  dark: M.std(0x1a1a1e, { roughness: 0.4 }),
  mold: M.std(0x5aa02a, { roughness: 1.0, emissive: 0x2a5a10, emissiveIntensity: 0.25 }),
  suit: M.std(0x6a4a2a, { roughness: 0.8 }),
  cup: M.std(0xf4f0e8, { roughness: 0.3 }),
};
const agarMat = { germs: new THREE.MeshStandardMaterial({ map: T.germs, roughness: 0.4 }), mold: new THREE.MeshStandardMaterial({ map: T.mold, roughness: 0.4 }), dead: new THREE.MeshStandardMaterial({ map: T.dead, roughness: 0.4 }) };

// ================================================================== helpers
const own = (ch, parent) => { scene.remove(ch.root); parent.add(ch.root); return ch; };
const adopt = (pool, parent) => pool.forEach((p) => { scene.remove(p.s); parent.add(p.s); });
const hide = (pool) => pool.forEach((p) => (p.s.visible = false));
const face = (ch, t, seed, f) => ch.setFace(Object.assign({}, f, blinkAt(t, seed) && !f.eyes ? { eyes: "closed" } : {}), f.look || { x: 0, y: 0 });
const FR = (tg, d, az, el, fov = 46) => { const a = az * PI / 180, e = el * PI / 180; return cam(tg.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d)), tg.clone(), fov); };
const K = (t, tgt, d, az, el, fov = 46) => ({ t, c: FR(tgt, d * 1.2, az, el, fov) });
function pulse(c, t, tp, a, dur = 0.45) { const u = (t - tp) / dur; if (u > 0 && u < 1) { const k = u < 0.2 ? easeOut(u / 0.2) : 1 - easeIO((u - 0.2) / 0.8); c.fov *= 1 - a * k; } return c; }
function poseAt(ch, pos, ry, base) { ch.root.visible = true; ch.root.position.copy(pos); ch.root.rotation.set(0, ry, 0); ch.root.updateMatrixWorld(true); ch.pose(P(base)); }
const facing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const tg = (x, y, z) => V(x, y, z);
const toL = (ch, w) => { const v = ch.root.worldToLocal(w.clone()); return [v.x, v.y, v.z]; };
function showPop(b, t, t0, s = 1) { const p = popIn(t, t0, 0.3); b.visible = p > 0.01; b.scale.setScalar(Math.max(0.01, p) * s); return p; }
const mouthW = (ch) => ch.headG.localToWorld(V(0, -0.13, 0.44));
const noseW = (ch) => ch.headG.localToWorld(V(0, -0.02, 0.42));
const head = (p, y = 1.85) => p.clone().add(V(0, y, 0));
function makeDish(kind, parent) {
  const g = new THREE.Group(); parent.add(g);
  const rim = cyl(0.075, 0.075, 0.02, MAT.glass, 0, 0.01, 0, g, 24); rim.castShadow = false;
  const top = mesh(new THREE.CircleGeometry(0.07, 28), agarMat[kind]); top.rotation.x = -PI / 2; top.position.y = 0.012; g.add(top);
  g.userData.top = top;
  if (kind === "mold") { const b = mesh(new THREE.SphereGeometry(0.022, 12, 8), MAT.mold); b.scale.y = 0.45; b.position.set(0.018, 0.014, -0.012); g.add(b); }
  return g;
}

// ================================================================== the 1928 lab
const set = new THREE.Group(); scene.add(set);
const BACK = -3.0, LX = -1.6, RX = 7.4;
const DESK = V(2.4, 0, -1.9), DY = 0.92, BOARD = V(4.55, 2.0, BACK + 0.04), BENCH = V(6.25, 0, -1.55);
const WIN = V(0.35, 1.85, BACK + 0.02), CAL = V(1.3, 2.15, BACK + 0.03);
const PILE = V(DESK.x - 0.6, DY, DESK.z + 0.02);
{
  const fl = mesh(new THREE.PlaneGeometry(RX - LX, 7), MAT.planks, false, true); fl.rotation.x = -PI / 2; fl.position.set((RX + LX) / 2, 0, 0.5); set.add(fl);
  const bw = mesh(new THREE.PlaneGeometry(RX - LX, 3.3), MAT.plaster, false, true); bw.position.set((RX + LX) / 2, 1.65, BACK); set.add(bw);
  for (const [x, ry] of [[LX, PI / 2], [RX, -PI / 2]]) { const w = mesh(new THREE.PlaneGeometry(7, 3.3), MAT.plaster, false, true); w.rotation.y = ry; w.position.set(x, 1.65, 0.5); set.add(w); }
  const ceil = mesh(new THREE.PlaneGeometry(RX - LX, 7), M.std(0xd8ccb0, { roughness: 0.9 })); ceil.rotation.x = PI / 2; ceil.position.set((RX + LX) / 2, 3.3, 0.5); set.add(ceil);
  const pn = mesh(new THREE.PlaneGeometry(RX - LX, 1.0), MAT.panel, false, true); pn.position.set((RX + LX) / 2, 0.5, BACK + 0.02); set.add(pn);
  box(RX - LX, 0.05, 0.05, MAT.wood, (RX + LX) / 2, 1.02, BACK + 0.04, set);
  // hanging bulbs
  for (const x of [0.6, 2.6, 4.6, 6.4]) { cyl(0.006, 0.006, 0.6, MAT.dark, x, 3.0, -1.6, set, 6); const b = mesh(new THREE.SphereGeometry(0.07, 14, 10), M.std(0xfff4d0, { emissive: 0xffe0a0, emissiveIntensity: 1.6 })); b.position.set(x, 2.66, -1.6); set.add(b); const sh = mesh(new THREE.ConeGeometry(0.2, 0.14, 18, 1, true), M.std(0x2a4a3a, { side: THREE.DoubleSide })); sh.position.set(x, 2.74, -1.6); set.add(sh); }
}
// window: grey London, Big Ben; turns orange in the war
const win = makeBoard(1.3, 1.25, (g, w, h, st) => {
  const war = st === "war";
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, war ? "#6a1a0a" : "#8a96a8"); gr.addColorStop(1, war ? "#ff8a3a" : "#c8c8c8"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  if (war) { g.strokeStyle = "rgba(255,240,200,0.5)"; g.lineWidth = 14; for (const [x, a] of [[0.2, -0.4], [0.8, 0.35]]) { g.beginPath(); g.moveTo(w * x, h); g.lineTo(w * x + Math.sin(a) * h, 0); g.stroke(); } }
  g.fillStyle = war ? "#2a1008" : "#4a5266"; for (let k = 0; k < 9; k++) { const bw = 40 + (k * 37) % 50, bh = 90 + (k * 53) % 120; g.fillRect(k * 60 - 10, h - bh, bw, bh); }
  g.fillStyle = war ? "#1a0804" : "#3a4256"; g.fillRect(w * 0.62, h * 0.18, w * 0.1, h * 0.82); g.beginPath(); g.moveTo(w * 0.6, h * 0.19); g.lineTo(w * 0.67, h * 0.04); g.lineTo(w * 0.74, h * 0.19); g.fill();
  g.fillStyle = "#f4e8c0"; g.beginPath(); g.arc(w * 0.67, h * 0.27, w * 0.035, 0, 7); g.fill();
}, { frame: false, glow: 0.75, parent: set, state: "n" }); win.position.copy(WIN);
for (const [w, h, x, y] of [[1.42, 0.07, 0, 0.66], [1.42, 0.07, 0, -0.66], [0.07, 1.4, -0.68, 0], [0.07, 1.4, 0.68, 0], [0.05, 1.3, 0, 0], [1.3, 0.05, 0, 0]]) box(w, h, 0.07, MAT.wood, WIN.x + x, WIN.y + y, BACK + 0.05, set);
// shelves of glass dishes and brown bottles
{ const r = mulberry(11);
  for (const y of [1.6, 2.2]) { const s = box(1.5, 0.04, 0.26, MAT.wood, 2.45, y, BACK + 0.14, set); withOutline(s, 0.003);
    for (let k = 0; k < 4; k++) { const c = [0x6a3a10, 0x3a5a2a, 0x8a6a2a][Math.floor(r() * 3)]; cyl(0.045, 0.05, 0.18 + r() * 0.08, new THREE.MeshStandardMaterial({ color: c, roughness: 0.1, transparent: true, opacity: 0.88 }), 1.85 + k * 0.17, y + 0.11, BACK + 0.14, set, 12); }
    for (let k = 0; k < 3; k++) for (let j = 0; j < 3 + (k % 2); j++) { const d = makeDish("germs", set); d.position.set(2.65 + k * 0.17, y + 0.02 + j * 0.022, BACK + 0.14); } } }
// the desk: dark wood, a microscope, papers everywhere ("famously messy"), the pile of dirty dishes
const pileDishes = [];
let moldInPile;
{
  const d = box(1.8, 0.06, 0.66, MAT.bench, DESK.x, DY - 0.03, DESK.z, set); withOutline(d, 0.005);
  box(1.76, DY - 0.06, 0.04, MAT.wood, DESK.x, (DY - 0.06) / 2, DESK.z + 0.31, set);
  for (const dx of [-0.85, 0.85]) box(0.06, DY - 0.06, 0.6, MAT.wood, DESK.x + dx, (DY - 0.06) / 2, DESK.z, set);
  // microscope
  const ms = new THREE.Group(); ms.position.set(DESK.x + 0.62, DY, DESK.z - 0.12); set.add(ms);
  box(0.14, 0.03, 0.16, MAT.dark, 0, 0.015, 0, ms); const arm = box(0.04, 0.26, 0.04, MAT.dark, 0, 0.15, -0.05, ms); arm.rotation.x = 0.2;
  const tube = cyl(0.025, 0.025, 0.2, MAT.brass, 0, 0.26, 0.0, ms, 12); tube.rotation.x = -0.35; box(0.1, 0.01, 0.08, MAT.dark, 0, 0.1, 0.02, ms);
  // papers
  const r = mulberry(4);
  for (let k = 0; k < 9; k++) { const p = box(0.16, 0.004, 0.21, M.std(k % 3 ? 0xf4eedc : 0xe8dcc0), DESK.x - 0.2 + (r() - 0.5) * 1.0, DY + 0.002 + k * 0.002, DESK.z + (r() - 0.5) * 0.4, set); p.rotation.y = (r() - 0.5) * 1.2; }
  // books
  for (let k = 0; k < 3; k++) box(0.22, 0.05, 0.16, M.std([0x7a1a1a, 0x1a3a5a, 0x3a5a2a][k]), DESK.x + 0.25, DY + 0.025 + k * 0.05, DESK.z - 0.2, set).rotation.y = k * 0.2;
  // the pile of dirty dishes, crooked, one with the mold
  for (let k = 0; k < 14; k++) {
    const kind = k === 9 ? "mold" : "germs";
    const dd = makeDish(kind, set); const col = k % 3, lay = Math.floor(k / 3);
    dd.position.set(PILE.x + (col - 1) * 0.1 + (r() - 0.5) * 0.03, PILE.y + lay * 0.024, PILE.z + (r() - 0.5) * 0.08 + (col === 1 ? 0.06 : 0));
    dd.rotation.set((r() - 0.5) * 0.25, r() * 3, (r() - 0.5) * 0.25); pileDishes.push(dd);
    if (kind === "mold") { moldInPile = dd; dd.position.set(PILE.x + 0.02, PILE.y + 0.12, PILE.z + 0.1); dd.rotation.set(0.35, 0, 0); }
  }
  // a dirty tea mug in the pile
  cyl(0.04, 0.035, 0.08, MAT.cup, PILE.x + 0.16, PILE.y + 0.04, PILE.z - 0.08, set, 14);
}
// the doctors' bench on the right: tea pot, cups, flasks
{ const bt = box(1.3, 0.06, 0.6, MAT.bench, BENCH.x, DY - 0.03, BENCH.z, set); withOutline(bt, 0.005);
  box(1.26, DY - 0.06, 0.04, MAT.wood, BENCH.x, (DY - 0.06) / 2, BENCH.z + 0.28, set);
  const pot = mesh(new THREE.SphereGeometry(0.09, 16, 12), M.std(0xf0e8d8)); pot.scale.y = 0.85; pot.position.set(BENCH.x + 0.35, DY + 0.08, BENCH.z - 0.05); set.add(pot); withOutline(pot, 0.004);
  for (let k = 0; k < 2; k++) { cyl(0.035, 0.08, 0.16, MAT.glass, BENCH.x - 0.4 + k * 0.3, DY + 0.08, BENCH.z, set, 14); cyl(0.06, 0.075, 0.05, M.std([0xd8a03a, 0x8a3a2a][k], { emissive: 0x2a1a0a }), BENCH.x - 0.4 + k * 0.3, DY + 0.03, BENCH.z, set, 14); } }
// board counter
{ const c = box(1.7, 0.85, 0.5, MAT.wood, BOARD.x, 0.425, BACK + 0.27, set); withOutline(c, 0.005); box(1.74, 0.05, 0.54, MAT.bench, BOARD.x, 0.875, BACK + 0.27, set);
  for (let k = 0; k < 3; k++) { const x = BOARD.x - 0.5 + k * 0.5; cyl(0.04, 0.09, 0.2, MAT.glass, x, 1.0, BACK + 0.3, set, 14); cyl(0.07, 0.085, 0.08, M.std([0x8ac85a, 0xd8b84a, 0xc86a3a][k], { emissive: 0x1a1a0a }), x, 0.94, BACK + 0.3, set, 14); } }
for (const x of [0.6, 2.6, 4.6, 6.4]) glowSprite(0xffd890, 0.7, TEX.glowWarm, set).position.set(x, 2.62, -1.6);
glowSprite(0xfff0c8, 1.8, TEX.glowWarm, set).position.set(WIN.x, WIN.y, BACK + 0.15);
const labLight = new THREE.PointLight(0xffe8c0, 2, 7, 1.4); labLight.position.set(2.8, 2.6, -0.8); set.add(labLight);
const warLight = new THREE.PointLight(0xff5a2a, 0, 6, 1.4); warLight.position.set(0.6, 1.9, -2.2); set.add(warLight);

// calendar: AUGUST -> SEPTEMBER (a month), then 1928, then 1940
const cal = makeBoard(0.5, 0.62, (g, w, h, st) => {
  g.fillStyle = "#f8f4ec"; g.fillRect(0, 0, w, h); g.fillStyle = st === "1940" ? "#2a5a8a" : "#a83a1a"; g.fillRect(0, 0, w, h * 0.3);
  const top = st === "aug" ? "AUGUST" : st === "sep" ? "SEPT." : st;
  signText(g, top, w / 2, h * 0.2, h * (top.length > 4 ? 0.12 : 0.17), "#ffffff", null);
  g.fillStyle = "#3a3a3a"; for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) g.fillRect(w * (0.08 + c * 0.125), h * (0.38 + r * 0.11), w * 0.08, h * 0.06);
  if (st === "1928") { g.strokeStyle = "#a83a1a"; g.lineWidth = 8; g.beginPath(); g.arc(w * 0.33, h * 0.49, w * 0.08, 0, 7); g.stroke(); }
}, { frame: false, glow: 0.55, parent: set, state: "aug" }); cal.position.copy(CAL);
const calPage = makeBoard(0.5, 0.62, (g, w, h) => { g.fillStyle = "#f8f4ec"; g.fillRect(0, 0, w, h); g.fillStyle = "#a83a1a"; g.fillRect(0, 0, w, h * 0.3); signText(g, "AUGUST", w / 2, h * 0.2, h * 0.12, "#ffffff", null); g.fillStyle = "#3a3a3a"; for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) g.fillRect(w * (0.08 + c * 0.125), h * (0.38 + r * 0.11), w * 0.08, h * 0.06); }, { frame: false, glow: 0.55, parent: set });

// ---------------------------------------------------------------- the chalkboard
function germ(g, x, y, r, dead, wall = true) {
  g.fillStyle = dead ? "#7a7a6a" : "#ffd23f"; g.beginPath(); g.ellipse(x, y, r * 1.5, r, 0, 0, 7); g.fill();
  if (wall) { g.strokeStyle = dead ? "#5a5a4a" : "#ff8a2a"; g.lineWidth = r * 0.35; g.stroke(); }
  if (dead) { g.strokeStyle = "#ff3a3a"; g.lineWidth = r * 0.35; g.beginPath(); g.moveTo(x - r, y - r * 0.8); g.lineTo(x + r, y + r * 0.8); g.moveTo(x + r, y - r * 0.8); g.lineTo(x - r, y + r * 0.8); g.stroke(); }
  else { g.fillStyle = "#14201a"; g.beginPath(); g.arc(x - r * 0.45, y - r * 0.15, r * 0.18, 0, 7); g.arc(x + r * 0.45, y - r * 0.15, r * 0.18, 0, 7); g.fill(); }
}
function drawBoard(g, w, h, st) {
  g.fillStyle = "#22302a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8a5a32"; g.lineWidth = 22; g.strokeRect(11, 11, w - 22, h - 22);
  const n = +(st || 0);
  if (n <= 3) {
    // the dish: germs everywhere, the mold, the clean circle, every germ inside it dead
    const cx = w / 2, cy = h * 0.54, R = h * 0.36, mr = h * 0.2;
    signText(g, n >= 3 ? "MOLD KILLS GERMS!" : n >= 2 ? "A CLEAN CIRCLE?!" : "THE DISH", w / 2, h * 0.12, h * 0.075, n >= 3 ? "#9aff7a" : "#fff7e0", null);
    g.strokeStyle = "#f0e8d8"; g.lineWidth = 8; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
    const r = mulberry(2);
    for (let k = 0; k < 46; k++) { const a = r() * 7, d = R * (0.15 + 0.8 * Math.sqrt(r())); const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.95; const inside = d < mr;
      if (inside && n >= 3) germ(g, x, y, h * 0.018, true, false); else if (!(inside && n >= 2 && n < 3)) germ(g, x, y, h * 0.018, false, false); }
    if (n >= 1) { if (n >= 2) { g.setLineDash([14, 10]); g.strokeStyle = "#9aff7a"; g.lineWidth = 7; g.beginPath(); g.arc(cx, cy, mr, 0, 7); g.stroke(); g.setLineDash([]); }
      for (let k = 0; k < 18; k++) { const a = k * 0.35, d = (k % 3) * h * 0.022; g.fillStyle = ["#4a8a2a", "#6ab83a", "#9ad860"][k % 3]; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, h * 0.035, 0, 7); g.fill(); }
      signText(g, "MOLD", cx, cy + h * 0.012, h * 0.04, "#14201a", null); }
    return;
  }
  if (n <= 5) {
    // 12 years, nobody cares
    signText(g, "1928", w * 0.2, h * 0.32, h * 0.13, "#ffd23f", null);
    g.strokeStyle = "#f0e8d8"; g.lineWidth = 8; g.beginPath(); g.moveTo(w * 0.36, h * 0.3); g.lineTo(w * 0.62, h * 0.3); g.stroke();
    g.fillStyle = "#f0e8d8"; g.beginPath(); g.moveTo(w * 0.62, h * 0.25); g.lineTo(w * 0.67, h * 0.3); g.lineTo(w * 0.62, h * 0.35); g.fill();
    signText(g, "1940", w * 0.8, h * 0.32, h * 0.13, "#ffd23f", null);
    signText(g, "12 YEARS", w / 2, h * 0.56, h * 0.11, "#fff7e0", null);
    if (n >= 5) signText(g, "NOBODY CARES 😴", w / 2, h * 0.78, h * 0.085, "#ff8a7a", null);
    return;
  }
  if (n === 6) {
    // war: the medicine
    signText(g, "WWII 💥", w / 2, h * 0.16, h * 0.09, "#ff8a5a", null);
    const bx = w / 2, by = h * 0.56; g.fillStyle = "#8a5a2a"; g.beginPath(); g.roundRect(bx - w * 0.1, by - h * 0.2, w * 0.2, h * 0.36, 18); g.fill();
    g.fillStyle = "#2a1a10"; g.fillRect(bx - w * 0.05, by - h * 0.29, w * 0.1, h * 0.09);
    g.fillStyle = "#f4f0e0"; g.fillRect(bx - w * 0.09, by - h * 0.06, w * 0.18, h * 0.12);
    signText(g, "PENICILLIN", w / 2, h * 0.88, h * 0.1, "#9aff7a", null);
    return;
  }
  if (n <= 10) {
    // the germ's wall breaks, it bursts; your cell has no wall -> safe
    signText(g, n >= 10 ? "YOUR CELLS: NO WALL ✅" : n >= 8 ? "PENICILLIN BREAKS IT" : "GERMS HAVE A WALL", w / 2, h * 0.13, h * 0.07, n >= 10 ? "#9aff7a" : n >= 8 ? "#ff8a5a" : "#fff7e0", null);
    const gx = n >= 10 ? w * 0.3 : w / 2, gy = h * 0.52, gr = h * (n >= 10 ? 0.15 : 0.2);
    if (n < 9) {
      g.fillStyle = "#ffd23f"; g.beginPath(); g.ellipse(gx, gy, gr * 1.5, gr, 0, 0, 7); g.fill(); g.strokeStyle = "#ff8a2a"; g.lineWidth = gr * 0.22; g.stroke();
      g.fillStyle = "#14201a"; g.beginPath(); g.arc(gx - gr * 0.4, gy - gr * 0.1, gr * 0.12, 0, 7); g.arc(gx + gr * 0.4, gy - gr * 0.1, gr * 0.12, 0, 7); g.fill();
      if (n === 8) { g.strokeStyle = "#ffffff"; g.lineWidth = 6; for (const a of [0.3, 1.9, 3.6, 5.0]) { g.beginPath(); const x = gx + Math.cos(a) * gr * 1.5, y = gy + Math.sin(a) * gr; g.moveTo(x, y); g.lineTo(x - Math.cos(a) * 30 + 12, y - Math.sin(a) * 30 - 10); g.lineTo(x - Math.cos(a) * 50, y - Math.sin(a) * 50); g.stroke(); } }
      if (n === 7) signText(g, "WALL", gx, gy + gr * 1.45, h * 0.06, "#ff8a2a", null);
    } else {
      for (let k = 0; k < 9; k++) { const a = k * 0.7, d = gr * (1.3 + (k % 3) * 0.3); g.fillStyle = k % 2 ? "#ffd23f" : "#ff8a2a"; g.beginPath(); g.ellipse(gx + Math.cos(a) * d * 1.3, gy + Math.sin(a) * d, gr * 0.28, gr * 0.16, a, 0, 7); g.fill(); }
      signText(g, "POP!", gx, gy + h * 0.03, h * 0.1, "#ff5a3a", null);
      if (n < 10) signText(g, "GERM BURSTS 💥", w / 2, h * 0.86, h * 0.07, "#ffd23f", null);
    }
    if (n >= 10) { const cx = w * 0.72; g.fillStyle = "#ffb0c8"; g.beginPath(); g.arc(cx, gy, gr * 1.1, 0, 7); g.fill(); g.fillStyle = "#c86a8a"; g.beginPath(); g.arc(cx, gy, gr * 0.35, 0, 7); g.fill(); signText(g, "SAFE ✅", cx, gy + gr * 1.7, h * 0.07, "#9aff7a", null); signText(g, "GERM 💥", w * 0.3, gy + gr * 1.9, h * 0.06, "#ff8a5a", null); }
    return;
  }
  if (n <= 12) {
    // the rotten cantaloupe, an Illinois grocery store
    signText(g, "BEST MOLD FOUND ON…", w / 2, h * 0.13, h * 0.07, "#fff7e0", null);
    const cx = w * 0.32, cy = h * 0.52, r = h * 0.2;
    g.fillStyle = "#d8b860"; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.strokeStyle = "#a88a3a"; g.lineWidth = 4; for (let k = -3; k <= 3; k++) { g.beginPath(); g.ellipse(cx, cy, r * Math.abs(k) / 3.5 + 2, r, 0, 0, 7); g.stroke(); }
    g.fillStyle = "#5aa02a"; for (const [dx, dy, s] of [[0.3, -0.3, 0.3], [-0.35, 0.2, 0.25], [0.1, 0.4, 0.2]]) { g.beginPath(); g.arc(cx + dx * r, cy + dy * r, s * r, 0, 7); g.fill(); }
    signText(g, "A ROTTEN 🍈", cx, cy + r * 1.5, h * 0.065, "#ffd23f", null);
    if (n >= 12) {
      const sx = w * 0.72, sy = h * 0.5; g.fillStyle = "#c8443a"; g.fillRect(sx - w * 0.16, sy - h * 0.16, w * 0.32, h * 0.08); g.fillStyle = "#f4e8d0"; g.fillRect(sx - w * 0.15, sy - h * 0.08, w * 0.3, h * 0.24);
      g.fillStyle = "#8ac8e8"; g.fillRect(sx - w * 0.12, sy - h * 0.04, w * 0.1, h * 0.1); g.fillStyle = "#6a3a1a"; g.fillRect(sx + w * 0.03, sy - h * 0.02, w * 0.08, h * 0.18);
      signText(g, "GROCERY", sx, sy - h * 0.105, h * 0.045, "#ffffff", null);
      signText(g, "ILLINOIS, USA", sx, sy + h * 0.25, h * 0.06, "#9aff7a", null);
    }
    return;
  }
}
const board = makeBoard(1.6, 1.1, drawBoard, { frame: false, glow: 0.55, parent: set, state: "0" }); board.position.copy(BOARD);

// pop signs
const signBoard = (w, h, txt, col, size = 0.55) => makeBoard(w, h, (g, ww, hh) => { g.clearRect(0, 0, ww, hh); g.fillStyle = col; g.beginPath(); g.roundRect(4, 4, ww - 8, hh - 8, 26); g.fill(); signText(g, txt, ww / 2, hh / 2 + 6, hh * size, "#ffffff", null); }, { frame: false, glow: 0.9, parent: set, transparent: true });
const deadSigns = [0, 1, 2].map(() => signBoard(0.36, 0.15, "DEAD ✖", "#d8241a"));
const pillSign = signBoard(0.8, 0.2, "ANTIBIOTICS 💊", "#2a7ad8", 0.5);

// props that move
const dish = makeDish("mold", set);                       // the one he picks up
const testDishes = [0, 1, 2].map(() => { const g = new THREE.Group(); set.add(g); const live = makeDish("germs", g), dead = makeDish("dead", g); g.userData = { live, dead }; return g; });
const dropper = new THREE.Group(); set.add(dropper);
{ cyl(0.008, 0.008, 0.12, MAT.glass, 0, 0, 0, dropper, 8); const b = mesh(new THREE.SphereGeometry(0.018, 10, 8), M.std(0xc82a2a)); b.scale.y = 1.4; b.position.y = 0.07; dropper.add(b); }
const suitcase = new THREE.Group(); set.add(suitcase);
{ const b = box(0.4, 0.28, 0.12, M.std(0x7a4a22, { roughness: 0.7 }), 0, 0.14, 0, suitcase); withOutline(b, 0.004); box(0.12, 0.02, 0.02, MAT.dark, 0, 0.3, 0, suitcase); box(0.41, 0.03, 0.125, M.std(0x4a2a12), 0, 0.14, 0, suitcase); }
const bottle = new THREE.Group(); set.add(bottle);
{ cyl(0.035, 0.035, 0.12, new THREE.MeshStandardMaterial({ color: 0x8a5a1a, roughness: 0.1, transparent: true, opacity: 0.9 }), 0, 0.06, 0, bottle, 16); cyl(0.015, 0.015, 0.03, MAT.dark, 0, 0.135, 0, bottle, 10);
  const lb = makeBoard(0.07, 0.04, (g, w, h) => { g.fillStyle = "#f4f0e0"; g.fillRect(0, 0, w, h); signText(g, "PENICILLIN", w / 2, h / 2 + 3, h * 0.28, "#2a5a1a", null); }, { frame: false, glow: 0.5, parent: bottle, res: 0.3 }); lb.position.set(0, 0.06, 0.037); }
const melon = new THREE.Group(); set.add(melon);
{ const m = mesh(new THREE.SphereGeometry(0.1, 20, 14), M.std(0xc8a858, { roughness: 0.9 })); melon.add(m); withOutline(m, 0.004);
  for (const [x, y, z, s] of [[0.06, 0.05, 0.06, 0.04], [-0.05, 0.02, 0.08, 0.035], [0.0, 0.08, -0.04, 0.03]]) { const b = mesh(new THREE.SphereGeometry(s, 10, 8), MAT.mold); b.position.set(x, y, z); melon.add(b); } }
const medal = new THREE.Group(); set.add(medal);
{ const d = cyl(0.06, 0.06, 0.012, MAT.gold, 0, 0, 0, medal, 24); d.rotation.x = PI / 2; withOutline(d, 0.003); const rb = box(0.04, 0.16, 0.005, M.std(0x2a4ab8), 0, 0.1, -0.004, medal); }
const flies = [0, 1, 2].map(() => { const f = mesh(new THREE.SphereGeometry(0.012, 8, 6), MAT.dark, false, false); set.add(f); return f; });
const teaA = new THREE.Group(), teaB = new THREE.Group(); set.add(teaA, teaB);
for (const tc of [teaA, teaB]) { cyl(0.035, 0.03, 0.06, MAT.cup, 0, 0.03, 0, tc, 14); cyl(0.06, 0.06, 0.006, MAT.cup, 0, 0, 0, tc, 18); }
// SUBSCRIBE on the desk
const subBtn = new THREE.Group(); subBtn.position.set(DESK.x + 0.3, DY, DESK.z + 0.18); set.add(subBtn);
{ const b = cyl(0.09, 0.1, 0.05, MAT.dark, 0, 0.025, 0, subBtn, 28); withOutline(b, 0.004); }
const subDome = mesh(new THREE.SphereGeometry(0.075, 28, 14, 0, PI * 2, 0, PI / 2), M.std(0xe82020, { roughness: 0.25, emissive: 0xff1010, emissiveIntensity: 0.35 })); subDome.position.y = 0.05; subBtn.add(subDome);
const subLabel = makeBoard(0.32, 0.09, (g, w, h) => { g.fillStyle = "#e82020"; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 30); g.fill(); signText(g, "SUBSCRIBE", w / 2, h / 2 + 3, h * 0.6, "#ffffff", null); }, { frame: false, glow: 0.8, parent: subBtn, transparent: true }); subLabel.position.set(0, 0.004, 0.13); subLabel.rotation.x = -1.25;
const subSign = makeBoard(2.0, 0.56, (g, w, h) => { g.fillStyle = "#e82020"; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 60); g.fill(); g.lineWidth = 12; g.strokeStyle = "#ffffff"; g.stroke(); signText(g, "SUBSCRIBED! 🔔", w / 2, h / 2 + 6, h * 0.46, "#ffffff", null); }, { frame: false, glow: 0.9, parent: set, transparent: true }); subSign.visible = false;

// ---------------------------------------------------------------- cute extras
// germ buddies: little yellow jelly blobs with faces that live on the moldy dish
function germFace(kind) { return canvasTex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.fillStyle = "#1a1410";
  if (kind === "scared") { for (const x of [42, 86]) { g.fillStyle = "#fff"; g.beginPath(); g.arc(x, 54, 17, 0, 7); g.fill(); g.fillStyle = "#1a1410"; g.beginPath(); g.arc(x, 56, 8, 0, 7); g.fill(); } g.beginPath(); g.ellipse(64, 92, 13, 16, 0, 0, 7); g.fill(); }
  else if (kind === "dead") { g.strokeStyle = "#1a1410"; g.lineWidth = 7; for (const x of [42, 86]) { g.beginPath(); g.moveTo(x - 10, 46); g.lineTo(x + 10, 66); g.moveTo(x + 10, 46); g.lineTo(x - 10, 66); g.stroke(); } g.beginPath(); g.moveTo(48, 94); g.lineTo(80, 94); g.stroke(); }
  else { for (const x of [42, 86]) { g.beginPath(); g.ellipse(x, 56, 11, 14, 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x + 4, 51, 4, 0, 7); g.fill(); g.fillStyle = "#1a1410"; } g.lineWidth = 6; g.strokeStyle = "#1a1410"; g.beginPath(); g.moveTo(50, 84); g.quadraticCurveTo(64, 98, 78, 84); g.stroke(); }
  g.fillStyle = "rgba(255,110,120,0.55)"; for (const x of [24, 104]) { g.beginPath(); g.arc(x, 76, 10, 0, 7); g.fill(); } }); }
const GF = { happy: germFace("happy"), scared: germFace("scared"), dead: germFace("dead") };
const GFM = Object.fromEntries(Object.entries(GF).map(([k, tx]) => [k, new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })]));
function makeGerm(col, parent) { const g = new THREE.Group(); parent.add(g);
  const b = mesh(new THREE.SphereGeometry(0.03, 18, 12), M.std(col, { roughness: 0.25, emissive: col, emissiveIntensity: 0.25 })); b.scale.set(1.15, 0.9, 1); g.add(b); withOutline(b, 0.003);
  for (const s of [-1, 1]) { const a = cyl(0.002, 0.002, 0.025, M.black, s * 0.012, 0.035, 0, g, 5); a.rotation.z = -s * 0.4; const tip = mesh(new THREE.SphereGeometry(0.005, 6, 5), M.black); tip.position.set(s * 0.018, 0.047, 0); g.add(tip); }
  const fc = mesh(new THREE.PlaneGeometry(0.05, 0.05), GFM.happy, false, false); fc.position.set(0, 0, 0.0305); g.add(fc); g.userData.face = fc; return g; }
const germs = [0xffd23f, 0xffb03a, 0xff9ac0].map((c) => makeGerm(c, set));
// a sleeping orange cat on the books
const cat = new THREE.Group(); set.add(cat);
{ const fur = M.std(0xf0a050, { roughness: 0.85 }), wh = M.std(0xfff4e8, { roughness: 0.85 });
  const bd = mesh(new THREE.SphereGeometry(0.11, 20, 14), fur); bd.scale.set(1.35, 0.7, 1); cat.add(bd); withOutline(bd, 0.004);
  const hd = mesh(new THREE.SphereGeometry(0.075, 20, 14), fur); hd.position.set(0.14, 0.02, 0.03); cat.add(hd); withOutline(hd, 0.004); cat.userData.head = hd;
  for (const s of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(0.025, 0.05, 10), fur); e.position.set(0.14 + s * 0.04, 0.085, 0.02); e.rotation.z = -s * 0.3; cat.add(e); }
  const mz = mesh(new THREE.SphereGeometry(0.035, 12, 10), wh); mz.scale.set(1, 0.7, 0.6); mz.position.set(0.15, -0.01, 0.085); cat.add(mz);
  const ff = makeBoard(0.09, 0.05, (g, w, h, st) => { g.clearRect(0, 0, w, h); g.strokeStyle = "#2a1a10"; g.lineWidth = 6; g.lineCap = "round";
    for (const x of [0.28, 0.72]) { g.beginPath(); if (st === "open") { g.fillStyle = "#2a1a10"; g.arc(w * x, h * 0.45, 10, 0, 7); g.fill(); } else { g.moveTo(w * x - 12, h * 0.4); g.quadraticCurveTo(w * x, h * 0.6, w * x + 12, h * 0.4); g.stroke(); } } }, { frame: false, glow: 0.7, parent: cat, transparent: true, state: "z", res: 0.6 });
  ff.position.set(0.15, 0.03, 0.105); cat.userData.face = ff;
  const tl = mesh(new THREE.TorusGeometry(0.1, 0.017, 8, 16, PI * 0.9), fur); tl.rotation.set(PI / 2, 0, 0.3); tl.position.set(-0.02, -0.05, 0.02); cat.add(tl); for (const k of [0, 1, 2]) { const st = box(0.06, 0.012, 0.005, M.std(0xc87a30), -0.02 + k * 0.05, 0.075, 0.0, cat); st.rotation.z = 0.2; }
  cat.position.set(DESK.x + 0.27, DY + 0.24, DESK.z - 0.2); cat.rotation.y = -0.5; }
const zzz = makeBoard(0.12, 0.08, (g, w, h) => { g.clearRect(0, 0, w, h); signText(g, "z z", w / 2, h * 0.62, h * 0.6, "#8ab8ff", "#ffffff"); }, { frame: false, glow: 1, parent: set, transparent: true });
// potted plants and a sunbeam through the window
for (const [x, z, s] of [[-0.9, BACK + 0.4, 1.2], [7.0, BACK + 0.4, 1.0], [DESK.x - 0.82, DESK.z - 0.12, 0.45]]) {
  const p = new THREE.Group(); p.position.set(x, z === DESK.z - 0.12 ? DY : 0, z); p.scale.setScalar(s); set.add(p);
  cyl(0.14, 0.11, 0.26, M.std(0xd86a4a, { roughness: 0.7 }), 0, 0.13, 0, p, 18); const r = mulberry(x * 10 | 0);
  for (let k = 0; k < 9; k++) { const l = mesh(new THREE.SphereGeometry(0.09, 10, 8), M.std([0x4aa84a, 0x6ac85a, 0x3a8a3a][k % 3], { roughness: 0.7 })); l.scale.set(0.5, 1.4, 0.25); const a = k * 0.7; l.position.set(Math.cos(a) * 0.08, 0.38 + r() * 0.15, Math.sin(a) * 0.08); l.rotation.set(Math.sin(a) * 0.6, a, Math.cos(a) * 0.6); p.add(l); }
}
const beam = mesh(new THREE.PlaneGeometry(1.4, 3.2), new THREE.MeshBasicMaterial({ map: TEX.glowWarm, color: 0xfff0c0, transparent: true, opacity: 0.18, depthWrite: false, blending: THREE.AdditiveBlending }), false, false);
beam.position.set(WIN.x + 0.5, 1.1, BACK + 1.2); beam.rotation.set(-0.5, 0.3, 0.5); set.add(beam);
const motes = makePuffs(16, TEX.glowWhite, 0xfff4d0, THREE.AdditiveBlending); adopt(motes, set);

// effects
const sparkle = makePuffs(16, TEX.glowWhite, 0xffe08a, THREE.AdditiveBlending); adopt(sparkle, set);
const goldFx = makePuffs(18, TEX.glowWhite, 0xffd23f, THREE.AdditiveBlending); adopt(goldFx, set);
const greenFx = makePuffs(14, TEX.glowWhite, 0x8aff5a, THREE.AdditiveBlending); adopt(greenFx, set);
const stink = makePuffs(10, TEX.smoke, 0x9ac85a); adopt(stink, set);
const redFx = makePuffs(14, TEX.glowWhite, 0xff4a2a, THREE.AdditiveBlending); adopt(redFx, set);
const dust = makePuffs(10, TEX.smoke, 0xd8ccb0); adopt(dust, set);
const subFx = makePuffs(18, TEX.glowWhite, 0xffd23f, THREE.AdditiveBlending); adopt(subFx, set);

// ================================================================== people
const hero = own(makeStick({ shirt: 0xfafcff, collar: true, bowtie: 0xe8405a, buttons: 0x9a9a9a, hat: "quiff", hatColor: 0xd8642a, shoes: 0xff4a6a, faceBase: { browCol: "#a8441a", browW: 13, cute: true } , cute: true }), set);
const partner = own(makeStick({ shirt: 0xfafcff, collar: true, tie: 0x3a8ad8, buttons: 0x9a9a9a, hat: "spiky", hatColor: 0xffc83a, shoes: 0x3a8ad8, faceBase: { browCol: "#c8901a", browW: 12, cute: true, eyeTint: "rgba(40,90,160,0.9)" }, cute: true }), set);
const docA = own(makeStick({ shirt: 0xe8e0d0, vest: 0x8a6ab8, collar: true, tie: 0xffb03a, hat: "tufts", hatColor: 0xd8d8e0, shoes: 0x6a3ab0, faceBase: { browCol: "#9a9aa8", browW: 14, mustache: true, cute: true }, cute: true }), set);
const docB = own(makeStick({ shirt: 0xe8e0d0, vest: 0x4ab89a, collar: true, bowtie: 0xff6a8a, hat: "afro", hatColor: 0x3a2418, shoes: 0x2ab89a, faceBase: { browCol: "#2a2018", browW: 13, cute: true }, cute: true }), set);

const HERO_P = V(DESK.x - 0.05, 0, DESK.z - 0.58);
const DOOR = V(4.1, 0, DESK.z - 0.6);
const PART_P = V(DESK.x - 1.05, 0, DESK.z - 0.2);
const DOC_A = V(BENCH.x - 0.4, 0, BENCH.z + 0.55), DOC_B = V(BENCH.x + 0.3, 0, BENCH.z + 0.5);

// ================================================================== story times
const L = (n) => LS(n);
const tDishes1 = wt("dishes", 1), tMonth1 = wt("month", 1), tMess = wt("mess", 1), tLives = wt("lives", 1);
const tCame = wt("came", 2), tBack = wt("back", 2), tOneDish = wt("dish", 2), tFuzzy = wt("fuzzy", 2), tMold2 = wt("mold", 2), tVery = wt("very", 2), tWrong = wt("wrong", 2);
const tHeld = wt("held", 3), tNose = wt("nose", 3), tGerms3 = wt("germs", 3), tSniff = wt("sniffing", 3);
const tStared = wt("stared", 4), tEating = wt("eating", 4);
const t1928 = wt("1928", 5), tLondon = wt("london", 5), tGlass = wt("glass", 5), tMessy = wt("messy", 5);
const tMold6 = wt("mold", 6), tCircle = wt("circle", 6), tEvery = wt("every", 6), tDead6 = wt("dead", 6);
const tShrug = wt("shrug", 7), tWhy = wt("why", 7), tPlate = wt("plate", 7);
const tTests = wt("tests", 8), tOne8 = wt("one", 8), tDeadA = wt("dead", 8), tAnother = wt("another", 8), tDeadB = wt("dead", 8, "start", 1), tThird = wt("third", 8), tDeadC = wt("dead", 8, "start", 2);
const tEnough = wt("enough", 9), t12 = wt("12", 9), tNobody = wt("nobody", 9);
const tWar = wt("war", 10), tScient = wt("scientists", 10), tPen10 = wt("penicillin", 10);
const tWall = wt("wall", 11), tPen11 = wt("penicillin", 11), tBreaks = wt("breaks", 11), tBursts = wt("bursts", 11), tCells = wt("cells", 11), tSafe = wt("safe", 11);
const tBest = wt("best", 12), tCant = wt("cantaloupe", 12), tIll = wt("illinois", 12);
const tNobel = wt("nobel", 13), tNot = wt("not", 13), tDishes13 = wt("dishes", 13);
const tAnti = wt("antibiotics", 14), tThank = wt("thank", 14), tCleaned = wt("cleaned", 14), tUp = wt("up", 14);
const tSub = tUp + 0.12;

// ================================================================== camera: one take
const HH = head(HERO_P, 1.72), PH = head(PART_P, 1.72);
const DH = V(DESK.x - 0.05, DY + 0.45, DESK.z - 0.2);   // where he holds the dish up
const BRD = BOARD.clone().add(V(0, -0.5, 0));
const take = makeRig([
  // hook: the pile of dirty dishes, the month, the glow
  K(-0.2, PILE.clone().add(V(0, 0.08, 0)), 0.55, 10, 30, 40),
  K(tDishes1 + 0.2, PILE.clone().add(V(0, 0.1, 0)), 0.75, 6, 24, 42),
  K(tMonth1 - 0.1, tg(1.55, 1.75, DESK.z - 0.4), 2.0, 6, 4, 44),
  K(tMess, PILE.clone().add(V(0.05, 0.12, 0)), 0.9, 2, 18, 42),
  K(tLives + 0.2, PILE.clone().add(V(0.02, 0.14, 0.08)), 0.6, 0, 14, 40),
  // he comes back, picks it up
  K(L(2) + 0.2, tg(DESK.x + 0.3, 1.35, DESK.z - 0.3), 2.6, 6, 6, 46),
  K(tOneDish + 0.1, tg(DESK.x - 0.2, 1.4, DESK.z - 0.3), 2.0, 4, 6, 44),
  K(tMold2, DH.clone().add(V(0, 0.15, 0)), 1.25, 2, 8, 42),
  K(tVery, HH.clone().add(V(0, -0.05, 0.3)), 1.05, 0, 4, 40),
  K(tWrong + 0.2, HH.clone().add(V(0, -0.08, 0.32)), 0.85, 0, 4, 40),
  // the partner holds his nose
  K(L(3) + 0.1, HH.clone().lerp(PH, 0.5).add(V(0, -0.25, 0)), 2.6, 4, 4, 46),
  K(tGerms3, HH.clone().lerp(PH, 0.5).add(V(0, -0.2, 0)), 2.4, 2, 4, 46),
  K(tSniff, HH.clone().lerp(PH, 0.5).add(V(0, -0.2, 0)), 2.25, 0, 4, 46),
  // "It's eating them."
  K(L(4) + 0.1, HH.clone().add(V(0, -0.1, 0)), 1.75, -4, 4, 42),
  K(tEating + 0.3, HH.clone().add(V(0, -0.05, 0)), 1.5, -2, 4, 40),
  // 1928, London; glass dishes; messy desk
  K(t1928 + 0.1, CAL.clone().add(V(0, -0.15, 0)), 1.6, 8, 2, 44),
  K(tLondon + 0.3, WIN.clone().add(V(0.3, -0.1, 0)), 2.3, 10, 2, 46),
  K(tGlass, tg(2.85, 1.9, BACK + 0.2), 1.4, 34, 4, 44),
  K(tMessy, tg(DESK.x - 0.1, DY + 0.4, DESK.z), 1.9, 4, 26, 44),
  // the board: the clean circle
  K(L(6) + 0.2, BRD, 3.3, -4, 2, 46),
  K(tCircle + 0.2, BRD, 3.05, -2, 2, 46),
  K(tDead6 + 0.2, BRD, 3.15, 0, 2, 46),
  // the shrugging doctors
  K(L(7) + 0.2, tg(DOC_A.x + 0.35, 1.55, DOC_A.z), 2.8, -10, 6, 44),
  K(tShrug + 0.2, tg(DOC_A.x + 0.35, 1.6, DOC_A.z), 2.45, -8, 4, 44),
  K(tPlate, tg(DOC_A.x + 0.35, 1.6, DOC_A.z), 2.3, -6, 4, 44),
  // three tests: dead, dead, DEAD
  K(L(8) + 0.1, tg(DESK.x, 1.3, DESK.z - 0.1), 2.0, 4, 14, 44),
  K(tOne8, tg(DESK.x, 1.22, DESK.z), 1.55, 2, 18, 44),
  K(tDeadA, tg(DESK.x, 1.22, DESK.z), 1.5, 0, 18, 44),
  K(tDeadC, tg(DESK.x, 1.28, DESK.z - 0.05), 1.6, 0, 16, 44),
  // 12 years: board, then the sad hero
  K(L(9) + 0.7, BRD, 3.15, -2, 2, 46),
  K(tNobody, BRD, 3.0, 0, 2, 46),
  // war: window glow, he holds up penicillin
  K(L(10) + 0.05, tg(DESK.x - 0.6, 1.5, DESK.z - 0.3), 2.8, 10, 4, 46),
  K(tScient, HH.clone().add(V(0.1, -0.2, 0)), 2.3, 4, 4, 44),
  K(tPen10 + 0.2, HH.clone().add(V(0.1, -0.15, 0)), 2.05, 2, 4, 42),
  // the germ wall
  K(L(11) + 0.2, BRD, 3.2, -2, 2, 46),
  K(tBursts + 0.1, BRD, 2.95, 0, 2, 46),
  K(tSafe + 0.2, BRD, 3.15, 2, 2, 46),
  // the cantaloupe
  K(L(12) + 0.1, HH.clone().add(V(0.05, -0.3, 0)), 2.0, 4, 6, 44),
  K(tCant + 0.2, HH.clone().add(V(0.05, -0.25, 0)), 2.1, 2, 6, 42),
  K(tIll - 0.1, BRD, 3.2, -2, 2, 46),
  K(L(13) - 0.2, BRD, 3.05, 0, 2, 46),
  // the Nobel, the pile of dishes
  K(L(13) + 0.1, tg(DESK.x - 0.3, 1.45, DESK.z - 0.3), 2.6, 4, 6, 46),
  K(tNot, tg(DESK.x - 0.35, 1.35, DESK.z - 0.2), 2.3, 2, 8, 44),
  K(tDishes13 + 0.1, tg(DESK.x - 0.4, 1.25, DESK.z - 0.1), 2.0, 2, 12, 44),
  // antibiotics, thank him, SUBSCRIBE
  K(L(14) + 0.2, tg(DESK.x - 0.1, 1.4, DESK.z - 0.2), 2.2, 0, 8, 44),
  K(tThank, tg(DESK.x - 0.05, 1.45, DESK.z - 0.2), 2.0, -2, 8, 44),
  K(tSub, tg(DESK.x + 0.05, 1.35, DESK.z - 0.1), 2.3, 0, 12, 46),
  K(DUR, tg(DESK.x + 0.05, 1.4, DESK.z - 0.1), 2.6, 0, 12, 48),
]);
const mood = moodTrack([[0, "lab28"], [tWar - 0.1, "lab28"], [tWar + 0.4, "war28"], [L(11) - 0.2, "war28"], [L(11) + 0.4, "lab28"], [DUR + 1, "lab28"]]);

// ================================================================== frame
function frame(t) {
  [sparkle, goldFx, greenFx, stink, redFx, dust, subFx, motes].forEach(hide);
  deadSigns.forEach((s) => (s.visible = false));
  { const p = popIn(t, L(14) - 0.2, 0.3); subBtn.visible = p > 0.01; subBtn.scale.setScalar(Math.max(0.01, p)); } pillSign.visible = subSign.visible = false; subDome.position.y = 0.05;
  // board + calendar + window
  const bs = t < L(6) ? 0 : t < tCircle - 0.1 ? 1 : t < tDead6 - 0.1 ? 2 : t < L(9) ? 3 : t < tNobody - 0.1 ? 4 : t < L(10) ? 5 : t < L(11) - 0.1 ? 6 : t < tPen11 - 0.1 ? 7 : t < tBursts - 0.1 ? 8 : t < tCells - 0.1 ? 9 : t < L(12) ? 10 : t < tIll - 0.15 ? 11 : 12;
  redrawBoard(board, String(bs));
  const flip = sstep(tMonth1 - 0.2, tMonth1 + 0.25, t);
  redrawBoard(cal, t < tMonth1 - 0.2 ? "aug" : t < t1928 - 0.1 ? "sep" : t < t12 - 0.1 ? "1928" : "1940");
  calPage.visible = flip > 0 && flip < 1; calPage.position.copy(CAL).add(V(0, 0.31 - 0.31 * Math.cos(flip * PI), 0.02 + 0.3 * Math.sin(flip * PI))); calPage.rotation.set(-flip * PI, 0, 0);
  redrawBoard(win, t > tWar - 0.1 && t < L(11) ? "war" : "n");
  warLight.intensity = t > tWar - 0.1 && t < L(11) ? 3 + 2 * Math.sin(t * 9) : 0;
  if (t > tWar - 0.1 && t < tWar + 1.0) burst(redFx, t, tWar - 0.1, WIN.clone().add(V(0, 0, 0.3)), { life: 0.9, spread: 0.6, rise: 0.2, size: 0.12, op: 1, stagger: 0.25 });
  if (t > tCircle - 0.1 && t < tCircle + 0.9) burst(greenFx, t, tCircle - 0.1, BOARD.clone().add(V(0, -0.05, 0.15)), { life: 0.8, spread: 0.5, rise: 0.1, size: 0.07, op: 1, stagger: 0.25 });
  if (t > tBursts - 0.1 && t < tBursts + 0.9) burst(goldFx, t, tBursts - 0.1, BOARD.clone().add(V(0, -0.05, 0.15)), { life: 0.8, spread: 0.7, rise: 0.15, size: 0.08, op: 1, stagger: 0.2 });
  if (t > t1928 - 0.05 && t < t1928 + 0.8) burst(sparkle, t, t1928 - 0.05, CAL.clone().add(V(0, 0.2, 0.1)), { life: 0.7, spread: 0.3, rise: 0.1, size: 0.05, op: 1, stagger: 0.3 });
  // flies around the pile
  flies.forEach((f, k) => { const a = t * (5 + k) + k * 2; f.visible = t < L(2) + 0.5 || (t > L(13) && t < DUR); f.position.copy(PILE).add(V(Math.cos(a) * 0.18, 0.2 + 0.05 * Math.sin(a * 1.7), Math.sin(a) * 0.14)); });
  if (t > tLives - 0.15 && t < L(2)) burst(goldFx, t, tLives - 0.15, moldInPile.position.clone().add(V(0, 0.04, 0.03)), { life: 0.8, spread: 0.2, rise: 0.2, size: 0.05, op: 1, stagger: 0.3 });
  if (t < tMess + 0.3) burst(stink, t, -0.5, PILE.clone().add(V(0, 0.16, 0.05)), { life: 1.6, spread: 0.12, rise: 0.3, size: 0.05, op: 0.22, stagger: 0.5 });

  // ---------------------------------------------------------------- hero
  const pick = sstep(tOneDish - 0.25, tOneDish + 0.15, t);
  moldInPile.visible = pick < 0.5;
  const enter = sstep(L(2) - 0.4, tBack + 0.25, t);
  let hp = HERO_P, hry = 0;
  if (enter < 1) { hp = new THREE.Vector3().lerpVectors(DOOR, HERO_P, enter); hry = facing(DOOR, HERO_P); }
  poseAt(hero, hp, hry, {});
  hero.root.visible = t > L(2) - 0.45;
  const m = mouthW(hero), nz = noseW(hero);
  dish.visible = false; dropper.visible = false; suitcase.visible = t > L(2) - 0.45 && t < L(5); bottle.visible = false; melon.visible = false; medal.visible = t > tNobel - 0.15;
  testDishes.forEach((d) => (d.visible = false));
  teaA.visible = teaB.visible = true;
  let rh = [0.25, 1.0, 0.3], lh = [-0.25, 1.0, 0.3], f = { eyes: "dot", mouth: "flat", brow: 0 }, lean = 0.05, nod = 0, turn = 0, pose = null;
  const dishHand = (pos) => { dish.visible = true; dish.position.copy(pos); dish.rotation.set(0.9, 0, 0); return toL(hero, pos.clone().add(V(0.06, -0.04, -0.02))); };
  if (enter < 1) {
    pose = { ...walkPose(t * 15, 1.2), lean: 0.12 };
    suitcase.position.copy(hero.root.localToWorld(V(0.3, 0.55, 0))); suitcase.rotation.set(0, hry, 0);
    face(hero, t, 0.3, { eyes: "happy", mouth: "smile", brow: 0.3 });
  } else if (t < L(5)) {
    suitcase.position.copy(hero.root.localToWorld(V(0.45, 0, 0.1))); suitcase.rotation.set(0, 0.2, 0);
    // pick the moldy dish off the pile, hold it up, sniff it, stare at it
    const held = DH.clone().add(V(0.05, 0, 0.1));
    const from = moldInPile.position.clone();
    const sniff = t > tSniff - 0.3 && t < L(4) ? sstep(tSniff - 0.3, tSniff, t) : 0;
    let dp = pick < 1 ? new THREE.Vector3().lerpVectors(from, held, pick) : held.clone();
    if (t > tVery - 0.2 && t < L(3)) dp = held.clone().lerp(HH.clone().add(V(0.0, -0.12, 0.34)), sstep(tVery - 0.2, tVery + 0.3, t));
    if (sniff > 0) dp = held.clone().lerp(nz.clone().add(V(0, -0.04, 0.12)), sniff);
    if (t > tOneDish - 0.4) rh = dishHand(dp); else rh = [0.25, 1.0, 0.3];
    lh = t > tOneDish - 0.4 ? toL(hero, dp.clone().add(V(-0.08, -0.03, -0.02))) : [-0.25, 1.0, 0.3];
    f = t < tMold2 ? { eyes: "dot", mouth: "smile", brow: 0.2, look: { x: -0.4, y: -0.5 } } : t < L(3) ? { eyes: "wide", mouth: "o", brow: 1.0, look: { x: 0, y: -0.4 } } : sniff > 0.5 ? { eyes: "closed", mouth: "smile", brow: 0.3 } : t < L(4) ? { eyes: "dot", mouth: "flat", brow: 0, look: { x: 0, y: -0.4 } } : { eyes: "squint", mouth: t > tEating - 0.1 && t < tEating + 0.45 ? "talkB" : "flat", brow: -0.3, look: { x: 0, y: -0.4 } };
    lean = 0.1;
    if (sniff > 0.5) burst(stink, t, tSniff - 0.1, dp.clone().add(V(0, 0.04, 0)), { life: 0.8, spread: 0.1, rise: 0.2, size: 0.06, op: 0.5, stagger: 0.3 });
    if (t > tEating - 0.1 && t < L(5)) burst(greenFx, t, tEating - 0.1, dp.clone().add(V(0, 0.03, 0.03)), { life: 0.6, spread: 0.08, rise: 0.12, size: 0.04, op: 1, stagger: 0.3 });
  } else if (t < L(8)) {
    // idle: dish down, writing in the papers, glancing at the board
    rh = toL(hero, V(DESK.x - 0.2, DY + 0.06, DESK.z + 0.1 + 0.02 * Math.sin(t * 9))); lh = [-0.28, 0.98, 0.3]; lean = 0.15; nod = 0.12;
    dish.visible = true; dish.position.set(DESK.x - 0.35, DY, DESK.z + 0.12); dish.rotation.set(0, 0, 0);
    f = t > L(7) ? { eyes: "dot", mouth: "flat", brow: 0, look: { x: 0, y: -0.5 } } : { eyes: "dot", mouth: "smile", brow: 0.2, look: { x: 0.5, y: 0 } };
  } else if (t < L(9)) {
    // three dishes, a drop of mold juice on each: dead, dead, DEAD
    const kills = [tDeadA, tDeadB, tDeadC], aims = [tOne8, tAnother, tThird];
    let k = aims.filter((a) => t > a - 0.3).length - 1; k = Math.max(0, k);
    testDishes.forEach((d, i) => { d.visible = true; d.position.set(DESK.x - 0.22 + i * 0.22, DY, DESK.z + 0.14); const dead = t > kills[i] - 0.08; d.userData.live.visible = !dead; d.userData.dead.visible = dead;
      if (dead) { showPop(deadSigns[i], t, kills[i] - 0.08, 0.5 + (i === 2 ? 0.15 : 0)); deadSigns[i].position.set(d.position.x, DY + 0.22 + i * 0.03, d.position.z + 0.08); deadSigns[i].rotation.z = (i - 1) * 0.1; }
      if (t > kills[i] - 0.08 && t < kills[i] + 0.6) burst(redFx, t, kills[i] - 0.08, d.position.clone().add(V(0, 0.05, 0)), { life: 0.5, spread: 0.12, rise: 0.15, size: 0.04, op: 1, stagger: 0.3 }); });
    const target = testDishes[k].position.clone().add(V(0, 0.16 - 0.05 * Math.max(0, Math.sin((t - aims[k]) * 10)), 0));
    dropper.visible = true; dropper.position.copy(target); dropper.rotation.set(0, 0, 0);
    rh = toL(hero, target.clone().add(V(0.0, 0.08, 0))); lh = toL(hero, V(DESK.x - 0.45, DY + 0.05, DESK.z + 0.05)); lean = 0.25; nod = 0.2;
    dish.visible = true; dish.position.set(DESK.x - 0.5, DY, DESK.z + 0.12); dish.rotation.set(0, 0, 0);
    f = t > tDeadC - 0.1 ? { eyes: "wide", mouth: "shout", brow: 1.0 } : { eyes: "squint", mouth: "tongue", brow: -0.2, look: { x: 0, y: -0.6 } };
    if (t > tDeadC - 0.1) { nod = -0.1; burst(goldFx, t, tDeadC - 0.1, hero.headG.localToWorld(V(0, 0.2, 0.1)), { life: 0.8, spread: 0.5, rise: 0.3, size: 0.07, op: 1, stagger: 0.3 }); }
  } else if (t < L(10)) {
    // not enough; slumped for 12 years, dust settles
    bottle.visible = true; bottle.position.set(DESK.x - 0.1, DY, DESK.z + 0.12); bottle.scale.setScalar(0.5);
    rh = toL(hero, V(DESK.x - 0.05, DY + 0.08, DESK.z + 0.05)); lh = toL(hero, hero.headG.localToWorld(V(-0.3, -0.3, 0.1))); lean = 0.3; nod = 0.35;
    f = { eyes: "closed", mouth: "frown", brow: -0.6 };
    if (t > t12 - 0.1) burst(dust, t, t12 - 0.1, HH.clone().add(V(0, 0.2, 0.1)), { life: 1.2, spread: 0.4, rise: -0.2, size: 0.08, op: 0.5, stagger: 0.4 });
  } else if (t < L(12)) {
    // war: he jumps up and holds the penicillin bottle high
    const up = sstep(tScient - 0.4, tScient, t);
    bottle.visible = true; bottle.scale.setScalar(1);
    const bp = new THREE.Vector3().lerpVectors(V(DESK.x - 0.1, DY, DESK.z + 0.12), hero.root.localToWorld(V(0.32, 1.65, 0.35)), up);
    bottle.position.copy(bp); bottle.rotation.set(0, 0, 0.1 * Math.sin(t * 4) * up);
    rh = toL(hero, bp.clone().add(V(0.02, 0.05, -0.02))); lh = t > tPen10 - 0.2 ? [-0.32, 1.55, 0.3] : [-0.25, 1.0, 0.3];
    f = t < tScient - 0.3 ? { eyes: "wide", mouth: "o", brow: 1.0, look: { x: -0.6, y: 0 } } : { eyes: "happy", mouth: "grin", brow: 0.6 };
    if (t > tPen10 - 0.1 && t < tPen10 + 1.1) burst(goldFx, t, tPen10 - 0.1, bp.clone().add(V(0, 0.08, 0.05)), { life: 0.9, spread: 0.5, rise: 0.3, size: 0.07, op: 1, stagger: 0.3 });
    if (t > L(11)) { bottle.position.set(DESK.x - 0.1, DY, DESK.z + 0.12); rh = toL(hero, V(DESK.x - 0.05, DY + 0.08, DESK.z + 0.1)); lh = [-0.28, 0.98, 0.3]; f = { eyes: "dot", mouth: "smile", brow: 0.3, look: { x: 0.7, y: 0 } }; turn = 0.3; }
  } else if (t < L(13)) {
    // the rotten cantaloupe
    const up = sstep(tBest - 0.2, tCant - 0.1, t);
    melon.visible = true; const mp = new THREE.Vector3().lerpVectors(V(DESK.x + 0.1, DY + 0.1, DESK.z + 0.12), hero.root.localToWorld(V(0.05, 1.42, 0.42)), up);
    melon.position.copy(mp); melon.rotation.set(0, t * 0.6, 0);
    rh = toL(hero, mp.clone().add(V(0.1, -0.04, -0.02))); lh = toL(hero, mp.clone().add(V(-0.1, -0.04, -0.02)));
    f = t > tCant ? { eyes: "squint", mouth: "wavy", brow: -0.5, look: { x: 0, y: -0.3 } } : { eyes: "dot", mouth: "smile", brow: 0.2 };
    if (t > tCant - 0.05 && t < tCant + 0.9) burst(stink, t, tCant - 0.05, mp.clone().add(V(0, 0.1, 0)), { life: 0.8, spread: 0.12, rise: 0.25, size: 0.06, op: 0.5, stagger: 0.3 });
    if (t > tIll - 0.2) { melon.position.set(DESK.x + 0.1, DY + 0.1, DESK.z + 0.12); rh = [0.25, 1.0, 0.3]; lh = [-0.25, 1.0, 0.3]; f = { eyes: "dot", mouth: "smile", brow: 0.2, look: { x: 0.7, y: 0 } }; turn = 0.3; }
  } else {
    // the Nobel medal; he points at the pile of dishes; antibiotics; thanks; SUBSCRIBE
    const reach = sstep(tSub - 0.35, tSub - 0.03, t), press = t > tSub ? Math.max(0, 1 - (t - tSub) / 0.25) : 0;
    subDome.position.y = 0.05 - 0.035 * press;
    const bw = subBtn.position.clone().add(V(0, 0.12 - 0.04 * press, 0));
    const pointPile = t > tNot - 0.2 && t < L(14);
    lh = pointPile ? toL(hero, PILE.clone().add(V(0.15, 0.35, 0.2))) : t > tThank - 0.1 && t < tSub - 0.4 ? [-0.2, 1.3, 0.35] : [-0.25, 1.0, 0.3];
    rh = reach > 0 ? toL(hero, new THREE.Vector3().lerpVectors(hero.root.localToWorld(V(0.25, 1.0, 0.3)), bw, reach)) : t < tNot ? [0.12, 1.3, 0.3] : [0.25, 1.0, 0.3];
    lean = 0.08 + 0.15 * reach; turn = pointPile ? -0.35 : 0;
    f = t > tSub ? { eyes: "happy", mouth: "grin", brow: 0.6 } : pointPile ? { eyes: "wink", mouth: "grin", brow: 0.5 } : t > tThank ? { eyes: "smug", mouth: "smirk", brow: 0.5 } : { eyes: "happy", mouth: "grin", brow: 0.6, blush: true };
    if (t > tNobel - 0.1 && t < tNobel + 1.2) burst(goldFx, t, tNobel - 0.1, hero.root.localToWorld(V(0, 1.35, 0.3)), { life: 1.0, spread: 0.6, rise: 0.4, size: 0.07, op: 1, stagger: 0.3 });
    if (t > tAnti - 0.15 && t < tSub - 0.2) { showPop(pillSign, t, tAnti - 0.15, 0.5); pillSign.position.copy(HH).add(V(0.28, 0.32, 0.5)); }
    if (t > tSub) burst(subFx, t, tSub, subBtn.position.clone().add(V(0, 0.15, 0)), { life: 0.9, spread: 0.6, rise: 0.7, size: 0.08, op: 1, stagger: 0.3 });
  }
  if (t > L(5) && t < L(8)) dish.visible = true;
  if (t > L(8)) { dish.visible = false; }
  if (medal.visible) { medal.position.copy(hero.root.localToWorld(V(0, 1.32, 0.2))); medal.rotation.set(0, hero.root.rotation.y + turn, 0.1 * Math.sin(t * 6)); const p = popIn(t, tNobel - 0.15, 0.3); medal.scale.setScalar(Math.max(0.01, p)); }
  if (pose) hero.pose(pose); else hero.pose(P({ rh, lh, lean, nod, turn }));
  if (!pose) face(hero, t, 0.3, f);

  // ---------------------------------------------------------------- the partner: holds his nose, yells, points
  { const away = sstep(L(4) + 0.3, L(5) + 0.2, t), OUT = V(0.4, 0, 1.2);
    const ry = away > 0 ? facing(PART_P, OUT) : 0.55;
    poseAt(partner, new THREE.Vector3().lerpVectors(PART_P, OUT, away), ry, {});
    partner.root.visible = t > L(2) - 0.2 && away < 0.999;
    const yell = t > L(3) && t < L(4) + 0.3, clap = false;
    const nose = noseW(partner);
    const rhP = yell || (t > L(2) + 1.5 && t < L(5)) ? toL(partner, nose.clone().add(V(0.0, -0.03, 0.05))) : clap ? [0.06, 1.2 + 0.05 * Math.abs(Math.sin(t * 14)), 0.38] : [0.25, 1.0, 0.3];
    const lhP = yell ? toL(partner, hero.root.localToWorld(V(-0.1, 1.3, 0.4)).lerp(partner.root.localToWorld(V(-0.3, 1.3, 0.4)), 0.5)) : clap ? [-0.06, 1.2 + 0.05 * Math.abs(Math.sin(t * 14 + 1)), 0.38] : [-0.25, 1.0, 0.3];
    if (away > 0) partner.pose({ ...walkPose(t * 14, 1.1), lean: 0.1 }); else partner.pose(P({ rh: rhP, lh: lhP, lean: yell ? 0.15 : 0.02 }));
    face(partner, t, 0.6, yell ? { eyes: "squint", mouth: Math.floor(t * 9) % 2 ? "shout" : "wavy", brow: -1.0, look: { x: 0.6, y: 0 } } : clap ? { eyes: "happy", mouth: "grin", brow: 0.5 } : t < L(5) ? { eyes: "squint", mouth: "wavy", brow: -0.6, look: { x: 0.6, y: 0 } } : { eyes: "dot", mouth: "flat", brow: 0, look: { x: 0.6, y: 0 } });
    if (yell) burst(stink, t, L(3), nose.clone().add(V(0.1, 0, 0.1)), { life: 0.8, spread: 0.15, rise: 0.2, size: 0.05, op: 0.4, stagger: 0.4 });
  }

  // ---------------------------------------------------------------- the doctors with tea: shrug, sip
  { const shrug = t > tShrug - 0.2 && t < L(8), clap = t > tNobel - 0.1 && t < L(14);
    for (const [ch, pos, ry, cup, seed] of [[docA, DOC_A, -0.3, teaA, 0.4], [docB, DOC_B, -0.45, teaB, 0.7]]) {
      poseAt(ch, pos, ry, {});
      const sip = Math.max(0, Math.sin(t * 2.2 + seed * 4)) ** 4, mm = mouthW(ch);
      const hold = ch.root.localToWorld(V(0.2, 1.05, 0.3));
      const cp = shrug ? ch.root.localToWorld(V(0.38, 1.35, 0.15)) : new THREE.Vector3().lerpVectors(hold, mm.clone().add(V(0.03, -0.06, 0.06)), sip);
      cup.position.copy(cp).add(V(0, -0.04, 0));
      ch.pose(P({ rh: clap ? [0.06, 1.2 + 0.05 * Math.abs(Math.sin(t * 13 + seed)), 0.38] : toL(ch, cp), lh: clap ? [-0.06, 1.2 + 0.05 * Math.abs(Math.sin(t * 13 + seed + 1)), 0.38] : shrug ? [-0.38, 1.35, 0.15] : [-0.25, 1.0, 0.25], lean: shrug ? -0.05 : 0, nod: shrug ? -0.08 : 0 }));
      if (clap) cup.position.copy(BENCH).add(V(seed - 0.5, DY + 0.03, 0.1));
      face(ch, t, seed, clap ? { eyes: "happy", mouth: "smile", brow: 0.3, look: { x: -0.7, y: 0 } } : shrug ? { eyes: "smug", mouth: "smirk", brow: 0.6, look: { x: -0.7, y: 0 } } : { eyes: "dot", mouth: sip > 0.6 ? "o" : "flat", brow: 0.1, look: { x: -0.7, y: 0 } });
    }
  }

  // germ buddies ride on the moldy dish: happy, then scared of the mold, then dead
  { const host = moldInPile.visible ? moldInPile : dish.visible ? dish : null;
    const kind = t < tMold2 - 0.1 ? "happy" : t < L(4) + 0.2 ? "scared" : "dead";
    germs.forEach((g, k) => { g.visible = !!host && t < L(5) + 0.5; if (!g.visible) return;
      host.updateMatrixWorld(true); const off = [V(-0.04, 0.03, 0.03), V(0.0, 0.03, 0.05), V(0.04, 0.03, 0.02)][k];
      g.position.copy(host.localToWorld(off.clone())).add(V(0, kind === "happy" ? 0.012 * Math.abs(Math.sin(t * 7 + k * 2)) : kind === "scared" ? 0.006 * Math.sin(t * 40 + k) : -0.012, 0));
      g.rotation.set(0, 0, kind === "dead" ? 1.3 : 0.15 * Math.sin(t * 5 + k)); g.scale.setScalar(1.15);
      g.userData.face.material = GFM[kind]; });
  }
  { const awake = (t > tWrong - 0.1 && t < tWrong + 1.2) || (t > tWar - 0.1 && t < tWar + 1.5) || (t > tDeadC - 0.1 && t < tDeadC + 1.0) || t > tSub - 0.1;
    redrawBoard(cat.userData.face, awake ? "open" : "z"); cat.userData.head.position.y = 0.02 + (awake ? 0.03 : 0.004 * Math.sin(t * 2));
    cat.scale.set(1, 1 + 0.03 * Math.sin(t * 2.2), 1);
    zzz.visible = !awake; zzz.position.copy(cat.position).add(V(0.12, 0.17 + 0.03 * Math.sin(t * 1.5), 0.05)); }
  burst(motes, t, -5, WIN.clone().add(V(0.6, -0.6, 1.0)), { life: 6, spread: 1.4, rise: 0.15, size: 0.025, op: 0.6, stagger: 0.37 });
  const c0 = take(t);
  let c = { pos: c0.pos, look: c0.look, fov: c0.fov };
  [[tLives, 0.06], [tWrong, 0.08], [tGerms3, 0.05], [tEating, 0.06], [tCircle, 0.06], [tDead6, 0.06], [tShrug, 0.05], [tDeadA, 0.05], [tDeadB, 0.06], [tDeadC, 0.1], [tWar, 0.08], [tPen10, 0.06], [tBursts, 0.08], [tCant, 0.06], [tNobel, 0.06], [tSub, 0.08]].forEach(([tp, a]) => (c = pulse(c, t, tp - 0.04, a)));
  if (t > tSub - 0.2) { subSign.visible = false; showPop(subSign, t, tSub + 0.05, 0.38); subSign.position.set(c0.look.x, c0.look.y + 0.72, c0.look.z + 0.3); subSign.lookAt(c0.pos); }
  return { ...c, mood: mood(t), center: V(2.5, 0, -1.2), shadow: 9 };
}

// ================================================================== thumbnail
const THUMB = new URLSearchParams(location.search).has("thumb");
function thumbText() {
  const g = octx; g.save(); g.textAlign = "center"; g.lineJoin = "round";
  const line = (txt, y, size, fill, stroke = "#14110f", sw = 0.2, rot = 0) => { g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, sans-serif`; g.lineWidth = size * sw; g.strokeStyle = stroke; g.strokeText(txt, 0, 0); g.fillStyle = fill; g.fillText(txt, 0, 0); g.restore(); };
  line("WHY", H * 0.085, 120, "#ffffff");
  line("PENICILLIN", H * 0.165, 150, "#9aff7a");
  line("EXISTS 🦠", H * 0.245, 120, "#ffd23f", "#14110f", 0.2, -0.03);
  g.restore();
}
// knowledge cards: one bright fact per beat, under the captions and above the app buttons
const FACTS = [
  [t1928 - 0.1, "Alexander Fleming", "St Mary's Hospital, London"],
  [tNobody - 0.3, "Pure penicillin was", "super hard to make"],
  [tScient - 0.1, "Oxford: Florey & Chain", "made it a medicine (1940)"],
  [tIll - 0.4, "Found in 1943 by Mary Hunt,", "nicknamed \"Moldy Mary\""],
  [tNobel - 0.1, "1945 Nobel Prize, shared", "with Florey & Chain"],
  [tAnti - 0.1, "Antibiotics kill BACTERIA,", "not cold or flu viruses!"],
];
function factCards(t) {
  for (let i = 0; i < FACTS.length; i++) {
    const [t0, a, b] = FACTS[i], t1 = Math.min(t0 + 3.2, (FACTS[i + 1] || [1e9])[0] - 0.1, DUR - 0.3);
    if (t < t0 || t > t1) continue;
    const p = popIn(t, t0, 0.3), out = 1 - sstep(t1 - 0.25, t1, t); const k = Math.max(0.01, p) * out; if (k <= 0.01) continue;
    const g = octx; g.save(); g.translate(W / 2, H * 0.715); g.scale(k, k); g.rotate(-0.02 + 0.01 * Math.sin(t * 3));
    const bw = W * 0.84, bh = 190; g.fillStyle = "rgba(20,17,15,0.35)"; g.beginPath(); g.roundRect(-bw / 2 + 8, -bh / 2 + 10, bw, bh, 40); g.fill();
    const gr = g.createLinearGradient(0, -bh / 2, 0, bh / 2); gr.addColorStop(0, "#fff36a"); gr.addColorStop(1, "#ffc21a"); g.fillStyle = gr; g.strokeStyle = "#14110f"; g.lineWidth = 9; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, 40); g.fill(); g.stroke();
    g.fillStyle = "#ff3a6a"; g.beginPath(); g.roundRect(-bw / 2 + 22, -bh / 2 - 34, 230, 66, 24); g.fill(); g.stroke();
    g.font = "700 44px Fredoka, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText("💡 FACT", -bw / 2 + 137, -bh / 2 + 2);
    g.fillStyle = "#14110f"; g.font = "700 54px Fredoka, sans-serif"; g.fillText(a, 0, -22); g.fillText(b, 0, 46); g.restore();
  }
}
const thumbSeg = { t0: -1, t1: 1e9, show: [set], flash: 0, push: 0, setup: () => { const c = frame(tPen10 + 0.5); hide(goldFx); return { ...c, ...FR(HH.clone().add(V(0.12, 0.2, 0)), 2.8, 4, -4, 46) }; } };

installFrames({
  segments: THUMB ? [thumbSeg] : [{ t0: -1, t1: DUR + 1, show: [set], setup: (t) => frame(t), push: 0 }],
  allSets: [set], flash: false, sat: 1.18, post: THUMB ? thumbText : factCards,
  warm: THUMB || new URLSearchParams(location.search).has("nowarm") ? [] : [0.3, 2.5, 4.5, 7, 9.5, 11.5, 14, 16.5, 18.5, 20.5, 23, 25.5, 27.5, 29.5, 31.5, 34, 36.5, 39, 41.5, 44, 46.5, 49, 51.5, 54, 56.5, 59, 61.5, 63.5],
});
