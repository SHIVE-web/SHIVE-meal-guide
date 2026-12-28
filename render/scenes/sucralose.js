// "Accidental sweeteners, part 2": sucralose (London, 1976: a student told to TEST a new chlorinated sugar heard
// TASTE, and tasted it). One continuous take through a 1970s college lab: the boss grabbing his arm, the window with
// the London skyline, the chalkboard where three pieces of sugar are swapped for chlorine, two smirking students
// with popcorn, the frantic tasting, then the board explaining 600x and why the body ignores it. The one place
// change is a quick dissolve to the modern diner of part 1 (yellow packet, the book for part 3, SUBSCRIBE).
import {
  THREE, W, H, DUR, clamp, lerp, sstep, easeIO, easeOut, V, mulberry, popIn, wt, LS,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS,
  makeStick, blinkAt, signText, makeBoard, redrawBoard, glowSprite, makePuffs, burst,
  P, walkPose, cam, makeRig, installFrames, octx, moodTrack,
} from "../lib/core.js";

const PI = Math.PI;

// ================================================================== moods
Object.assign(MOODS, {
  lab70: { top: 0x3a4a6a, bot: 0x6a7a8a, sun: 0xfff4e0, sunI: 1.3, sunDir: [4, 9, 9], hemiS: 0xf0f4e8, hemiG: 0x4a3a28, hemiI: 1.0, fog: 0x3a4044, fogN: 18, fogF: 60, exp: 1.02, sunSky: [1, 0.35, 0.2], stars: 0 },
  diner: { top: 0x8ac8ff, bot: 0xf0f8ff, sun: 0xfff6e8, sunI: 2.2, sunDir: [8, 10, 6], hemiS: 0xffffff, hemiG: 0x806060, hemiI: 1.2, fog: 0xf0f0f8, fogN: 20, fogF: 80, exp: 1.12, sunSky: [1, 0.35, 0.2], stars: 0 },
});

// ================================================================== textures + materials
const T = {};
T.lino = canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? "#a8642a" : "#d8a050"; g.fillRect(x * 64, y * 64, 64, 64); } speckle(g, w, h, 500, ["#8a5020", "#e8b868"], 1, 2, 0.35); }, [6, 6]);
T.tile = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#b8d0b0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#7e9a7c"; g.lineWidth = 3; for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(0, k * 32); g.lineTo(w, k * 32); g.stroke(); g.beginPath(); g.moveTo(k * 32, 0); g.lineTo(k * 32, h); g.stroke(); } speckle(g, w, h, 300, ["#a8c0a0", "#c8e0c0"], 1, 2, 0.4); }, [6, 3]);
T.checker = canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#f4f0ea" : "#1e1e24"; g.fillRect(x * 32, y * 32, 32, 32); } }, [8, 8]);
const MAT = {
  lino: new THREE.MeshStandardMaterial({ map: T.lino, roughness: 0.5 }),
  tile: new THREE.MeshStandardMaterial({ map: T.tile, roughness: 0.6 }),
  wood: M.std(0x6a4426, { roughness: 0.65 }),
  bench: M.std(0x2a2a30, { roughness: 0.35 }),
  orange: M.std(0xe0701e, { roughness: 0.5 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xe8f4f0, roughness: 0.05, transparent: true, opacity: 0.35 }),
  powder: M.std(0xffffff, { roughness: 0.9, emissive: 0xffffff, emissiveIntensity: 0.15 }),
  steel: M.std(0xd0d4da, { roughness: 0.2, metalness: 0.9 }),
  dark: M.std(0x1a1a1e, { roughness: 0.4 }),
  yellow: M.std(0xffd23f, { roughness: 0.5 }),
  chrome: M.std(0xd8dce2, { roughness: 0.15, metalness: 0.9 }),
  vinyl: M.std(0xd02030, { roughness: 0.35 }),
  formica: M.std(0x9ad8d0, { roughness: 0.3 }),
  plate: M.std(0xf4f4ee, { roughness: 0.3 }),
};

// ================================================================== shared helpers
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
const SIT = { hipY: 0.5, lf: [-0.14, 0.04, 0.48], rf: [0.14, 0.04, 0.5], kpoleL: [0, 1, 0.4], kpoleR: [0, 1, 0.4] };
const head = (p, y = 1.85) => p.clone().add(V(0, y, 0));

// ================================================================== the 1976 lab
const set = new THREE.Group(); scene.add(set);
const BACK = -3.0, LX = -1.6, RX = 7.4;
const DESK = V(2.4, 0, -1.9), DY = 0.92, BOARD = V(4.55, 2.0, BACK + 0.04), BENCH = V(6.25, 0, -1.55);
const WIN = V(0.35, 1.85, BACK + 0.02), CAL = V(1.25, 2.15, BACK + 0.03);
{
  const fl = mesh(new THREE.PlaneGeometry(RX - LX, 7), MAT.lino, false, true); fl.rotation.x = -PI / 2; fl.position.set((RX + LX) / 2, 0, 0.5); set.add(fl);
  const bw = mesh(new THREE.PlaneGeometry(RX - LX, 3.3), MAT.tile, false, true); bw.position.set((RX + LX) / 2, 1.65, BACK); set.add(bw);
  for (const [x, ry] of [[LX, PI / 2], [RX, -PI / 2]]) { const w = mesh(new THREE.PlaneGeometry(7, 3.3), MAT.tile, false, true); w.rotation.y = ry; w.position.set(x, 1.65, 0.5); set.add(w); }
  const ceil = mesh(new THREE.PlaneGeometry(RX - LX, 7), M.std(0xe8e4d8, { roughness: 0.9 })); ceil.rotation.x = PI / 2; ceil.position.set((RX + LX) / 2, 3.3, 0.5); set.add(ceil);
  box(RX - LX, 0.9, 0.04, M.std(0xd88a3a, { roughness: 0.6 }), (RX + LX) / 2, 0.45, BACK + 0.02, set);   // orange 70s dado
  // fluorescent tubes
  for (const x of [0.6, 2.6, 4.6, 6.4]) { box(1.3, 0.04, 0.18, M.std(0xffffff, { emissive: 0xf4fff4, emissiveIntensity: 1.4 }), x, 3.27, -1.4, set); }
  // window with the London skyline (clock tower), grey drizzle sky
  const win = makeBoard(1.3, 1.25, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#8a9ab0"); gr.addColorStop(1, "#c8ccd4"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "#4a5266"; for (let k = 0; k < 9; k++) { const bw = 40 + (k * 37) % 50, bh = 90 + (k * 53) % 120; g.fillRect(k * 60 - 10, h - bh, bw, bh); }
    g.fillStyle = "#3a4256"; g.fillRect(w * 0.62, h * 0.18, w * 0.1, h * 0.82); g.beginPath(); g.moveTo(w * 0.6, h * 0.19); g.lineTo(w * 0.67, h * 0.04); g.lineTo(w * 0.74, h * 0.19); g.fill();
    g.fillStyle = "#f4e8c0"; g.beginPath(); g.arc(w * 0.67, h * 0.27, w * 0.035, 0, 7); g.fill();
    g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 2; for (let k = 0; k < 40; k++) { const x = (k * 71) % w, y = (k * 113) % h; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 22); g.stroke(); }
  }, { frame: false, glow: 0.75, parent: set }); win.position.copy(WIN);
  for (const [w, h, x, y] of [[1.42, 0.07, 0, 0.66], [1.42, 0.07, 0, -0.66], [0.07, 1.4, -0.68, 0], [0.07, 1.4, 0.68, 0], [0.05, 1.3, 0, 0], [1.3, 0.05, 0, 0]]) box(w, h, 0.07, MAT.wood, WIN.x + x, WIN.y + y, BACK + 0.05, set);
  // shelves of reagent bottles
  const r = mulberry(11);
  for (const y of [1.6, 2.2]) { const s = box(1.5, 0.04, 0.26, MAT.wood, 2.45, y, BACK + 0.14, set); withOutline(s, 0.003); for (let k = 0; k < 7; k++) { const c = [0x8a4a1a, 0x3a6a8a, 0xd8b84a, 0x6a8a4a, 0x8a8a9a][Math.floor(r() * 5)]; cyl(0.045, 0.05, 0.16 + r() * 0.1, new THREE.MeshStandardMaterial({ color: c, roughness: 0.1, transparent: true, opacity: 0.85 }), 1.85 + k * 0.2, y + 0.1, BACK + 0.14, set, 12); } }
  // the desk: black bench top, drawers, the vial of white powder and a spoon, test tubes, a sugar jar
  const d = box(1.8, 0.06, 0.66, MAT.bench, DESK.x, DY - 0.03, DESK.z, set); withOutline(d, 0.005);
  box(1.76, DY - 0.06, 0.04, MAT.orange, DESK.x, (DY - 0.06) / 2, DESK.z + 0.31, set);
  for (const dx of [-0.85, 0.85]) box(0.06, DY - 0.06, 0.6, MAT.wood, DESK.x + dx, (DY - 0.06) / 2, DESK.z, set);
  const rack = new THREE.Group(); rack.position.set(DESK.x + 0.55, DY, DESK.z - 0.05); set.add(rack);
  box(0.4, 0.03, 0.1, MAT.wood, 0, 0.14, 0, rack); for (let k = 0; k < 5; k++) { cyl(0.018, 0.018, 0.2, MAT.glass, -0.16 + k * 0.08, 0.12, 0, rack, 10); cyl(0.016, 0.016, 0.08, M.std([0x4ad8a0, 0xd84a8a, 0x4a8ad8, 0xffd23f, 0xe86a2a][k], { emissive: 0x222222 }), -0.16 + k * 0.08, 0.06, 0, rack, 10); }
  const sj = new THREE.Group(); sj.position.set(DESK.x - 0.6, DY, DESK.z - 0.05); set.add(sj);
  cyl(0.07, 0.07, 0.2, MAT.glass, 0, 0.1, 0, sj, 18); cyl(0.064, 0.064, 0.14, MAT.powder, 0, 0.07, 0, sj, 18); cyl(0.074, 0.074, 0.03, MAT.dark, 0, 0.215, 0, sj, 18);
  const sl = makeBoard(0.12, 0.06, (g, w, h) => { g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, w, h); signText(g, "SUGAR", w / 2, h / 2 + 3, h * 0.45, "#3a2a1a", null); }, { frame: false, glow: 0.45, parent: sj, res: 0.3 }); sl.position.set(0, 0.1, 0.072);
  // other students' bench on the right, with a bunsen burner and flasks
  const bt = box(1.3, 0.06, 0.6, MAT.bench, BENCH.x, DY - 0.03, BENCH.z, set); withOutline(bt, 0.005);
  box(1.26, DY - 0.06, 0.04, MAT.orange, BENCH.x, (DY - 0.06) / 2, BENCH.z + 0.28, set);
  for (let k = 0; k < 3; k++) { cyl(0.03, 0.07, 0.16, MAT.glass, BENCH.x - 0.35 + k * 0.3, DY + 0.08, BENCH.z, set, 14); cyl(0.05, 0.065, 0.06, M.std([0x4ad8a0, 0xd84a8a, 0x4a8ad8][k], { emissive: [0x2a8a60, 0x8a2a5a, 0x2a4a8a][k], emissiveIntensity: 0.4 }), BENCH.x - 0.35 + k * 0.3, DY + 0.04, BENCH.z, set, 14); }
  // a sack of sugar on the floor ("a sugar company")
  const sack = mesh(new THREE.SphereGeometry(0.28, 18, 14), M.std(0xd8c8a0, { roughness: 0.95 })); sack.scale.set(1, 1.25, 0.8); sack.position.set(0.95, 0.34, BACK + 0.45); set.add(sack); withOutline(sack, 0.005);
  const sk = makeBoard(0.36, 0.2, (g, w, h) => { g.fillStyle = "#d8c8a0"; g.fillRect(0, 0, w, h); signText(g, "SUGAR CO.", w / 2, h * 0.42, h * 0.26, "#8a2a1a", null); signText(g, "PURE CANE", w / 2, h * 0.76, h * 0.16, "#3a2a1a", null); }, { frame: false, glow: 0.4, parent: set, res: 0.3 }); sk.position.set(0.95, 0.38, BACK + 0.68);
}
{ const c = box(1.7, 0.85, 0.5, MAT.orange, BOARD.x, 0.425, BACK + 0.27, set); withOutline(c, 0.005); box(1.74, 0.05, 0.54, MAT.bench, BOARD.x, 0.875, BACK + 0.27, set);
  for (let k = 0; k < 4; k++) { const x = BOARD.x - 0.6 + k * 0.4, col = [0x4ad8a0, 0xffd23f, 0xd84a8a, 0x4a8ad8][k]; cyl(0.04, 0.09, 0.2 + 0.04 * (k % 2), MAT.glass, x, 1.0, BACK + 0.3, set, 14); cyl(0.07, 0.085, 0.08, M.std(col, { emissive: col, emissiveIntensity: 0.25 }), x, 0.94, BACK + 0.3, set, 14); } }
const labLight = new THREE.PointLight(0xfff8e8, 4, 7, 1.4); labLight.position.set(2.8, 2.7, -0.8); set.add(labLight);
// powder vial + spoon (props that move)
const vial = new THREE.Group(); set.add(vial);
{ cyl(0.05, 0.05, 0.16, MAT.glass, 0, 0.08, 0, vial, 18); cyl(0.045, 0.045, 0.09, MAT.powder, 0, 0.045, 0, vial, 18); }
const vialLbl = makeBoard(0.09, 0.05, (g, w, h, st) => { g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, w, h); signText(g, st === "s" ? "SUCRALOSE" : "TGS-?", w / 2, h / 2 + 3, h * (st === "s" ? 0.3 : 0.45), st === "s" ? "#b8860b" : "#3a2a1a", null); }, { frame: false, glow: 0.5, parent: vial, state: "n", res: 0.3 }); vialLbl.position.set(0, 0.08, 0.052);
const VIAL_HOME = V(DESK.x + 0.05, DY, DESK.z + 0.05);
const spoon = new THREE.Group(); set.add(spoon);
{ const h = box(0.012, 0.012, 0.16, MAT.steel, 0, 0, -0.06, spoon); const b = mesh(new THREE.SphereGeometry(0.025, 12, 8), MAT.steel); b.scale.set(1, 0.4, 1.3); b.position.z = 0.04; spoon.add(b); const p = mesh(new THREE.SphereGeometry(0.018, 10, 8), MAT.powder); p.scale.set(1, 0.5, 1.2); p.position.set(0, 0.008, 0.04); spoon.add(p); spoon.userData.powder = p; }
// wall calendar 1976
const cal = makeBoard(0.5, 0.62, (g, w, h, st) => { g.fillStyle = "#f8f4ec"; g.fillRect(0, 0, w, h); g.fillStyle = "#c83a1a"; g.fillRect(0, 0, w, h * 0.3); signText(g, "1976", w / 2, h * 0.2, h * 0.17, "#ffffff", null); g.fillStyle = "#3a3a3a"; for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) g.fillRect(w * (0.08 + c * 0.125), h * (0.38 + r * 0.11), w * 0.08, h * 0.06); if (st === "x") { g.strokeStyle = "#c83a1a"; g.lineWidth = 8; g.beginPath(); g.arc(w * 0.58, h * 0.6, w * 0.08, 0, 7); g.stroke(); } }, { frame: false, glow: 0.55, parent: set, state: "n" }); cal.position.copy(CAL);
// TEST / TASTE pop signs over the boss and the hero in the hook
const testSign = makeBoard(0.62, 0.24, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = "#2a8a3a"; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 26); g.fill(); signText(g, "TEST ✔", w / 2, h / 2 + 6, h * 0.55, "#ffffff", null); }, { frame: false, glow: 0.9, parent: set, transparent: true });
const tasteSign = makeBoard(0.66, 0.24, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = "#d8241a"; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 26); g.fill(); signText(g, "TASTE ✖", w / 2, h / 2 + 6, h * 0.55, "#ffffff", null); }, { frame: false, glow: 0.9, parent: set, transparent: true });

// ---------------------------------------------------------------- the chalkboard
function hexRing(g, cx, cy, r, subs) {
  g.strokeStyle = "#f0e8d8"; g.lineWidth = 7; g.beginPath();
  for (let k = 0; k <= 6; k++) { const a = PI / 6 + k * PI / 3, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a); k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
  subs.forEach(([k, cl]) => { const a = PI / 6 + k * PI / 3, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a), x2 = cx + r * 1.62 * Math.cos(a), y2 = cy + r * 1.62 * Math.sin(a);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); g.fillStyle = cl ? "#6ae04a" : "#ff6a5a"; g.beginPath(); g.arc(x2, y2, r * 0.3, 0, 7); g.fill();
    signText(g, cl ? "Cl" : "OH", x2, y2 + r * 0.11, r * 0.3, "#14201a", null); });
}
function drawBoard(g, w, h, st) {
  g.fillStyle = "#22302a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8a5a32"; g.lineWidth = 22; g.strokeRect(11, 11, w - 22, h - 22);
  const n = +(st || 0);
  if (n <= 2) {
    // sugar: two rings with OH groups; state 1: three of them swapped to chlorine; state 2: + pool cleaner
    signText(g, n === 0 ? "SUGAR" : "SUGAR + 3 CHLORINE", w / 2, h * 0.14, h * 0.075, n === 0 ? "#fff7e0" : "#9aff7a", null);
    hexRing(g, w * 0.33, h * 0.5, h * 0.14, [[0, n >= 1], [2, false], [4, n >= 1]]);
    hexRing(g, w * 0.66, h * 0.5, h * 0.14, [[1, false], [3, n >= 1], [5, false]]);
    g.strokeStyle = "#f0e8d8"; g.lineWidth = 7; g.beginPath(); g.moveTo(w * 0.33 + h * 0.14, h * 0.5); g.lineTo(w * 0.66 - h * 0.14, h * 0.5); g.stroke();
    if (n >= 2) {
      g.fillStyle = "#4ab8ff"; g.beginPath(); g.roundRect(w * 0.06, h * 0.72, w * 0.88, h * 0.2, 20); g.fill();
      g.strokeStyle = "#ffffff"; g.lineWidth = 5; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(w * (0.1 + k * 0.14), h * 0.8); g.quadraticCurveTo(w * (0.17 + k * 0.14), h * 0.76, w * (0.24 + k * 0.14), h * 0.8); g.stroke(); }
      signText(g, "CHLORINE = POOL CLEANER 🏊", w / 2, h * 0.865, h * 0.065, "#ffffff", "#14304a");
    }
    return;
  }
  if (n <= 4) {
    signText(g, "600×", w / 2, h * 0.3, h * 0.26, "#ffd23f", null);
    signText(g, "SWEETER THAN SUGAR", w / 2, h * 0.47, h * 0.075, "#fff7e0", null);
    g.fillStyle = "#f4f0e8"; for (let k = 0; k < 75; k++) { const x = w * (0.11 + (k % 25) * 0.031), y = h * (0.54 + Math.floor(k / 25) * 0.04); g.fillRect(x, y, w * 0.024, h * 0.03); }
    if (n >= 4) { g.save(); g.translate(w * 0.5, h * 0.82); g.rotate(-0.1); g.strokeStyle = "#ff3a3a"; g.lineWidth = 12; g.strokeRect(-w * 0.38, -h * 0.09, w * 0.76, h * 0.18); g.fillStyle = "rgba(34,48,42,0.85)"; g.fillRect(-w * 0.37, -h * 0.08, w * 0.74, h * 0.16); signText(g, "≈0 CALORIES", 0, h * 0.04, h * 0.11, "#ff4a4a", null); g.restore(); }
    return;
  }
  if (n === 9) {
    // the oven: sugar burns, sucralose survives
    signText(g, "IN THE OVEN 🔥", w / 2, h * 0.13, h * 0.08, "#fff7e0", null);
    for (const [x, ok] of [[0.27, false], [0.73, true]]) {
      const ox = w * x, oy = h * 0.47; g.fillStyle = "#3a3a42"; g.beginPath(); g.roundRect(ox - w * 0.17, oy - h * 0.2, w * 0.34, h * 0.36, 16); g.fill();
      g.fillStyle = "#ff8a3a"; g.fillRect(ox - w * 0.13, oy - h * 0.13, w * 0.26, h * 0.22);
      g.fillStyle = ok ? "#e8b87a" : "#2a1a12"; g.beginPath(); g.roundRect(ox - w * 0.09, oy - h * 0.05, w * 0.18, h * 0.12, 10); g.fill();
      if (ok) { g.fillStyle = "#fff4f8"; g.fillRect(ox - w * 0.09, oy - h * 0.065, w * 0.18, h * 0.03); g.fillStyle = "#ff3a5a"; g.beginPath(); g.arc(ox, oy - h * 0.085, h * 0.02, 0, 7); g.fill(); }
      else { g.fillStyle = "rgba(90,90,90,0.8)"; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(ox - w * 0.05 + k * w * 0.05, oy - h * 0.1 - k * 4, h * 0.03, 0, 7); g.fill(); } }
      signText(g, ok ? "SUCRALOSE ✅" : "SUGAR", ox, h * 0.76, h * 0.065, ok ? "#ffd23f" : "#fff7e0", null);
      signText(g, ok ? "SURVIVES" : "BURNS", ox, h * 0.86, h * 0.06, ok ? "#9aff7a" : "#ff6a5a", null);
    }
    return;
  }
  if (n >= 10) {
    // tasted in 1976 ... tested until 1998
    signText(g, "1976", w * 0.18, h * 0.3, h * 0.12, "#ff7ab0", null); signText(g, "TASTED 👅", w * 0.18, h * 0.45, h * 0.06, "#ff7ab0", null);
    g.strokeStyle = "#f0e8d8"; g.lineWidth = 8; g.beginPath(); g.moveTo(w * 0.32, h * 0.35); g.lineTo(w * 0.66, h * 0.35); g.stroke();
    g.fillStyle = "#f0e8d8"; g.beginPath(); g.moveTo(w * 0.66, h * 0.3); g.lineTo(w * 0.7, h * 0.35); g.lineTo(w * 0.66, h * 0.4); g.fill();
    const piles = n >= 11 ? 8 : 3;
    for (let k = 0; k < piles; k++) for (let j = 0; j <= k % 4; j++) { g.fillStyle = j % 2 ? "#e8e4d8" : "#ffffff"; g.fillRect(w * (0.12 + k * 0.095), h * (0.82 - j * 0.045), w * 0.075, h * 0.035); }
    if (n >= 11) { signText(g, "1998", w * 0.83, h * 0.3, h * 0.12, "#9aff7a", null); signText(g, "TESTED ✅", w * 0.83, h * 0.45, h * 0.06, "#9aff7a", null); signText(g, "20+ YEARS OF TESTS", w / 2, h * 0.6, h * 0.07, "#ffd23f", null); }
    return;
  }
  // body diagram: tongue fooled, body not, straight through
  const cx = w * 0.5; g.strokeStyle = "#f0e8d8"; g.lineWidth = 9; g.lineCap = "round";
  g.beginPath(); g.arc(cx, h * 0.2, h * 0.09, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(cx, h * 0.29); g.lineTo(cx, h * 0.62); g.moveTo(cx, h * 0.38); g.lineTo(cx - w * 0.14, h * 0.5); g.moveTo(cx, h * 0.38); g.lineTo(cx + w * 0.14, h * 0.5); g.moveTo(cx, h * 0.62); g.lineTo(cx - w * 0.1, h * 0.86); g.moveTo(cx, h * 0.62); g.lineTo(cx + w * 0.1, h * 0.86); g.stroke();
  g.fillStyle = "#ff7ab0"; g.beginPath(); g.ellipse(cx, h * 0.245, 26, 12, 0, 0, 7); g.fill(); signText(g, "TONGUE: SUGAR!", w * 0.25, h * 0.18, h * 0.05, "#ff7ab0", null);
  if (n >= 6) { signText(g, "BODY: NOPE", w * 0.76, h * 0.38, h * 0.05, "#9aff7a", null); g.fillStyle = "#ff9a3a"; g.beginPath(); g.moveTo(cx - 20, h * 0.5); g.quadraticCurveTo(cx - 26, h * 0.42, cx, h * 0.38); g.quadraticCurveTo(cx + 26, h * 0.42, cx + 20, h * 0.5); g.fill(); }
  if (n >= 7) { g.strokeStyle = "#ff3a3a"; g.lineWidth = 10; g.beginPath(); g.moveTo(cx - 40, h * 0.36); g.lineTo(cx + 40, h * 0.53); g.stroke(); signText(g, "CAN'T BURN IT", w * 0.76, h * 0.47, h * 0.05, "#ff6a5a", null); }
  if (n >= 8) { g.strokeStyle = "#ffd23f"; g.lineWidth = 9; g.setLineDash([16, 12]); g.beginPath(); g.moveTo(cx + 6, h * 0.26); g.lineTo(cx + 6, h * 0.92); g.stroke(); g.setLineDash([]); g.fillStyle = "#ffd23f"; g.beginPath(); g.moveTo(cx - 12, h * 0.9); g.lineTo(cx + 24, h * 0.9); g.lineTo(cx + 6, h * 0.97); g.fill(); signText(g, "STRAIGHT THROUGH", w * 0.25, h * 0.78, h * 0.05, "#ffd23f", null); }
}
const board = makeBoard(1.6, 1.1, drawBoard, { frame: false, glow: 0.55, parent: set, state: "0" }); board.position.copy(BOARD);
// the yellow packet (line 9) that pops up in the lab
const ypack = makeBoard(0.42, 0.3, (g, w, h) => { g.fillStyle = "#ffd23f"; g.fillRect(0, 0, w, h); g.strokeStyle = "#ffffff"; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); signText(g, "SWEETENER", w / 2, h * 0.47, h * 0.16, "#ffffff", "#b8860b"); signText(g, "NO-CALORIE", w / 2, h * 0.72, h * 0.09, "#8a6a0a", null); }, { frame: false, glow: 0.7, parent: set });

// ================================================================== the modern diner (lines 10-11)
const diner = new THREE.Group(); diner.position.set(40, 0, 0); scene.add(diner);
const DT = V(0, 0, -1.2), DTY = 0.76;
const packetBox = new THREE.Group(); diner.add(packetBox);
const coffee = new THREE.Group(); diner.add(coffee);
const packet = new THREE.Group(); diner.add(packet);
const book = new THREE.Group(); diner.add(book);
const page = new THREE.Group(); book.add(page);
{
  const fl = mesh(new THREE.PlaneGeometry(10, 8), new THREE.MeshStandardMaterial({ map: T.checker, roughness: 0.4 }), false, true); fl.rotation.x = -PI / 2; diner.add(fl);
  const bw = mesh(new THREE.PlaneGeometry(10, 3.4), M.std(0xf4e8d8, { roughness: 0.8 }), false, true); bw.position.set(0, 1.7, -2.6); diner.add(bw);
  box(10, 0.5, 0.04, MAT.vinyl, 0, 0.9, -2.57, diner);
  box(3.2, 1.1, 0.03, M.std(0xbfe4ff, { emissive: 0x9ad0ff, emissiveIntensity: 0.6 }), 0, 1.85, -2.56, diner);
  for (const x of [-1.6, 0, 1.6]) box(0.06, 1.15, 0.05, MAT.chrome, x, 1.85, -2.54, diner);
  const neon = makeBoard(1.6, 0.4, (g, w, h) => { g.clearRect(0, 0, w, h); signText(g, "DINER", w / 2, h / 2 + 10, h * 0.7, "#ffd23f", "#ffffff", "700", 0.05); }, { frame: false, glow: 1.2, parent: diner, transparent: true }); neon.position.set(-2.6, 2.6, -2.55);
  const tt = box(1.4, 0.05, 0.8, MAT.formica, DT.x, DTY - 0.025, DT.z, diner); withOutline(tt, 0.005); box(1.42, 0.04, 0.82, MAT.chrome, DT.x, DTY - 0.06, DT.z, diner);
  cyl(0.05, 0.05, DTY - 0.08, MAT.chrome, DT.x, (DTY - 0.08) / 2, DT.z, diner, 12); cyl(0.25, 0.25, 0.02, MAT.chrome, DT.x, 0.01, DT.z, diner, 24);
  const seat = box(1.5, 0.45, 0.55, MAT.vinyl, DT.x, 0.225, DT.z - 0.72, diner); withOutline(seat, 0.005); const back = box(1.5, 0.75, 0.15, MAT.vinyl, DT.x, 0.8, DT.z - 1.0, diner); withOutline(back, 0.005);
  packetBox.position.set(DT.x + 0.32, DTY, DT.z + 0.12);
  const cb = box(0.18, 0.08, 0.1, MAT.chrome, 0, 0.04, 0, packetBox); withOutline(cb, 0.003);
  for (let k = 0; k < 7; k++) { const p = box(0.035, 0.07, 0.09, k % 3 === 1 ? M.std(0xff7ab0) : MAT.yellow, -0.06 + k * 0.02, 0.09, 0, packetBox); p.rotation.z = (k - 3) * 0.06; }
  coffee.position.set(DT.x - 0.05, DTY, DT.z + 0.15);
  cyl(0.06, 0.05, 0.11, M.std(0xffffff, { roughness: 0.3 }), 0, 0.055, 0, coffee, 20); cyl(0.054, 0.054, 0.005, M.std(0x3a2214, { roughness: 0.1 }), 0, 0.1, 0, coffee, 20); cyl(0.1, 0.1, 0.01, M.std(0xffffff), 0, 0.005, 0, coffee, 20);
  box(0.035, 0.07, 0.09, MAT.yellow, 0, 0, 0, packet);
  // the book for part 3
  const cover = makeBoard(0.2, 0.26, (g, w, h) => { g.fillStyle = "#2a4a8a"; g.fillRect(0, 0, w, h); signText(g, "PART 3", w / 2, h * 0.42, h * 0.16, "#ffd23f", null); signText(g, "?", w / 2, h * 0.75, h * 0.3, "#ffffff", null); }, { frame: false, glow: 0.6, parent: book, res: 0.3 });
  cover.rotation.x = -PI / 2; cover.position.set(-0.105, 0.025, 0);
  box(0.42, 0.02, 0.27, M.std(0xf8f4ea), 0, 0.012, 0, book);
  const pg = box(0.2, 0.004, 0.26, M.std(0xfffcf2), 0.1, 0, 0, page); page.position.set(0, 0.024, 0);
  book.position.set(DT.x - 0.38, DTY, DT.z + 0.12); book.rotation.y = 0.15;
}
const dinerLight = new THREE.PointLight(0xfff4e8, 4, 6, 1.4); dinerLight.position.set(0.3, 2.2, 0.2); diner.add(dinerLight);
const subBtn = new THREE.Group(); subBtn.position.set(DT.x + 0.5, DTY, DT.z + 0.22); diner.add(subBtn);
{ const b = cyl(0.09, 0.1, 0.05, MAT.dark, 0, 0.025, 0, subBtn, 28); withOutline(b, 0.004); }
const subDome = mesh(new THREE.SphereGeometry(0.075, 28, 14, 0, PI * 2, 0, PI / 2), M.std(0xe82020, { roughness: 0.25, emissive: 0xff1010, emissiveIntensity: 0.35 })); subDome.position.y = 0.05; subBtn.add(subDome);
const subLabel = makeBoard(0.32, 0.09, (g, w, h) => { g.fillStyle = "#e82020"; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 30); g.fill(); signText(g, "SUBSCRIBE", w / 2, h / 2 + 3, h * 0.6, "#ffffff", null); }, { frame: false, glow: 0.8, parent: subBtn, transparent: true }); subLabel.position.set(0, 0.004, 0.13); subLabel.rotation.x = -1.25;
const subSign = makeBoard(2.0, 0.56, (g, w, h) => { g.fillStyle = "#e82020"; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 60); g.fill(); g.lineWidth = 12; g.strokeStyle = "#ffffff"; g.stroke(); signText(g, "SUBSCRIBED! 🔔", w / 2, h / 2 + 6, h * 0.46, "#ffffff", null); }, { frame: false, glow: 0.9, parent: diner, transparent: true }); subSign.visible = false;

// ================================================================== effects
const sparkle = makePuffs(16, TEX.glowWhite, 0xffe08a, THREE.AdditiveBlending); adopt(sparkle, set);
const goldFx = makePuffs(18, TEX.glowWhite, 0xffd23f, THREE.AdditiveBlending); adopt(goldFx, set);
const greenFx = makePuffs(14, TEX.glowWhite, 0x8aff5a, THREE.AdditiveBlending); adopt(greenFx, set);
const powderFx = makePuffs(10, TEX.smoke, 0xffffff); adopt(powderFx, set);
const subFx = makePuffs(18, TEX.glowWhite, 0xffd23f, THREE.AdditiveBlending); adopt(subFx, diner);
const dSparkle = makePuffs(12, TEX.glowWhite, 0xffe070, THREE.AdditiveBlending); adopt(dSparkle, diner);

// ================================================================== people
const HERO_OPT = { shirt: 0xf4f4f0, apron: 0xf8f8f4, collar: true, tie: 0x8a5a1a, buttons: 0x9a9a9a, hat: "hair", hatColor: 0x141010, shoes: 0x2a1a10, faceBase: { browCol: "#141010", browW: 15 } };
const hero = own(makeStick(HERO_OPT), set);
const heroD = own(makeStick(HERO_OPT), diner);
const boss = own(makeStick({ shirt: 0xe8e0d0, vest: 0x7a5a3a, collar: true, tie: 0x3a2a5a, buttons: 0x4a3a2a, hat: "hair", hatColor: 0xb8b8b8, shoes: 0x2a1a10, faceBase: { browCol: "#9a9a9a", browW: 17, mustache: true } }), set);
const stuA = own(makeStick({ shirt: 0xc8743a, apron: 0xf4f4f0, collar: true, hat: "hair", hatColor: 0x8a5a2a, shoes: 0x111111, faceBase: { browCol: "#5a3a1a", browW: 14 } }), set);
const stuB = own(makeStick({ shirt: 0x5a7a3a, apron: 0xf4f4f0, collar: true, hat: "hair", hatColor: 0x2a2018, shoes: 0x111111, faceBase: { browCol: "#2a2018", browW: 15, mustache: true } }), set);
const popcorn = new THREE.Group(); set.add(popcorn);
{ const b = cyl(0.09, 0.07, 0.18, M.std(0xe82a2a), 0, 0.09, 0, popcorn, 16); withOutline(b, 0.003); for (let k = 0; k < 4; k++) cyl(0.092, 0.072, 0.02, M.std(0xffffff), 0, 0.03 + k * 0.045, 0, popcorn, 16); const r = mulberry(3); for (let k = 0; k < 12; k++) { const s = mesh(new THREE.SphereGeometry(0.025, 8, 6), M.std(0xfff4c8)); s.position.set((r() - 0.5) * 0.12, 0.19 + r() * 0.04, (r() - 0.5) * 0.12); popcorn.add(s); } }
const watch = new THREE.Group(); set.add(watch);
{ const c = cyl(0.045, 0.045, 0.02, M.std(0xd8a84a, { metalness: 0.9, roughness: 0.25 }), 0, 0, 0, watch, 20); c.rotation.x = PI / 2; const f = mesh(new THREE.CircleGeometry(0.038, 20), M.std(0xffffff)); f.position.z = 0.011; watch.add(f); }

const HERO_P = V(DESK.x, 0, DESK.z - 0.58);
const BOSS_P = V(DESK.x + 0.8, 0, DESK.z - 0.22);
const STU_A = V(BENCH.x - 0.4, 0, BENCH.z + 0.55), STU_B = V(BENCH.x + 0.3, 0, BENCH.z + 0.5);

// ================================================================== story times
const L = (n) => LS(n);
const tSwal = wt("swallowed", 1), tPowder = wt("powder", 1), tChl1 = wt("chlorine", 1), tBoss1 = wt("boss", 1), tWrong = wt("wrong", 1);
const tOven = wt("oven", 10), tCake = wt("cake", 10);
const tFunny = wt("funny", 12), tTasted = wt("tasted", 12), tYears = wt("years", 12), tTesting = wt("testing", 12);
const tGrab = wt("grabbed", 2), tTest = wt("test", 2), tTaste = wt("taste", 2), tDie = wt("die", 2);
const tLicked = wt("licked", 3), tSweet2 = wt("sweet", 3);
const t1976 = wt("1976", 4), tLondon = wt("london", 4), tCompany = wt("company", 4), tChemical = wt("chemical", 4), tMade = wt("made", 4);
const tSwap = wt("swap", 5), tChlorine = wt("chlorine", 5), tPool = wt("pool", 5);
const tSmirk = wt("smirk", 6), tWhy = wt("why", 6), tLearn = wt("learn", 6);
const tLick6 = wt("lick", 7), tSweet6a = wt("sweet", 7), tAnother2 = wt("another", 7, "start", 1), tSweeter6 = wt("sweeter", 7), tBut6 = wt("but", 7), tCrazy = wt("crazy", 7);
const t600 = wt("600", 8), tZero = wt("zero", 8);
const tTongue = wt("tongue", 9), tBody = wt("body", 9), tBurn = wt("burn", 9), tPasses = wt("passes", 9);
const tSucra = wt("sucralose", 11), tYellow9 = wt("yellow", 11), tSplenda = wt("splenda", 11);
const tCoffee = wt("coffee", 13), tStarted = wt("started", 13), tMisheard = wt("misheard", 13);
const tPart = wt("part", 14), tLicked11 = wt("licked", 14), tTurn = wt("turn", 14), tPage = wt("page", 14);
const tSub = tPage + 0.15;
const CUT = L(13) - 0.05;
const SEAT_D = V(DT.x - 0.05, 0, DT.z - 0.62);

// ================================================================== camera: one take in the lab
const HH = head(HERO_P, 1.72), BH = head(BOSS_P, 1.72);
const take = makeRig([
  // hook: the grab, the spoon in his mouth, TEST vs TASTE
  K(-0.2, HH.clone().add(V(0, -0.3, 0.1)), 2.1, 8, 8, 42),
  K(tPowder, HH.clone().add(V(0, -0.25, 0.1)), 1.85, 4, 4, 40),
  K(tChl1 + 0.2, HH.clone().add(V(0, -0.22, 0.05)), 1.65, 2, 4, 40),
  K(tBoss1 - 0.1, HH.clone().lerp(BH, 0.5).add(V(0, -0.2, 0)), 2.7, -4, 4, 46),
  K(L(2) - 0.05, HH.clone().lerp(BH, 0.5).add(V(0, -0.25, 0)), 2.5, -4, 4, 44),
  K(tTest, HH.clone().lerp(BH, 0.5).add(V(0, 0.05, 0)), 2.8, -2, 4, 46),
  K(tTaste + 0.2, HH.clone().lerp(BH, 0.5).add(V(0, 0.05, 0)), 2.7, 0, 4, 46),
  K(tDie + 0.2, BH.clone().add(V(-0.2, -0.15, 0)), 2.0, -10, 4, 44),
  // the deadpan: "It's sweet."
  K(L(3) + 0.15, HH.clone().add(V(0, -0.05, 0)), 1.35, 0, 4, 42),
  K(tSweet2 + 0.3, HH.clone().add(V(0, -0.05, 0)), 1.05, 2, 4, 40),
  // 1976, London: drift left to the calendar and the window
  K(t1976 + 0.1, CAL.clone().add(V(0, -0.15, 0)), 1.6, 8, 2, 44),
  K(tLondon + 0.3, WIN.clone().add(V(0.3, -0.1, 0)), 2.3, 10, 2, 46),
  K(tCompany + 0.2, tg(0.95, 0.75, BACK + 0.5), 1.8, 6, 14, 46),
  K(tMade + 0.1, tg(DESK.x - 0.3, DY + 0.55, DESK.z - 0.2), 1.9, 4, 16, 44),
  // the board: three pieces of sugar swapped for chlorine, pool cleaner
  K(L(5) + 0.25, BOARD.clone().add(V(0, -0.5, 0)), 3.3, -4, 2, 46),
  K(tChlorine + 0.2, BOARD.clone().add(V(0, -0.5, 0)), 3.1, -2, 2, 46),
  K(tPool + 0.3, BOARD.clone().add(V(0, -0.5, 0)), 3.2, 0, 2, 46),
  // the smirking students
  K(L(6) + 0.2, tg(STU_A.x + 0.35, 1.55, STU_A.z), 2.8, -10, 6, 44),
  K(tSmirk + 0.2, tg(STU_A.x + 0.35, 1.6, STU_A.z), 2.45, -8, 4, 44),
  K(tLearn, tg(STU_A.x + 0.35, 1.6, STU_A.z), 2.3, -6, 4, 44),
  // tasting, sweeter, CRAZY sweet
  K(L(7) + 0.15, HH.clone().add(V(0, -0.4, 0.1)), 2.3, 6, 8, 44),
  K(tSweeter6, HH.clone().add(V(0, -0.35, 0.1)), 2.05, 2, 6, 44),
  K(tBut6 + 0.1, HH.clone().add(V(0, -0.25, 0.1)), 1.8, 0, 4, 42),
  K(tCrazy + 0.4, HH.clone().add(V(0, -0.2, 0)), 1.8, 0, 4, 42),
  // the board again: 600x, zero calories, then the body
  K(L(8) + 0.2, BOARD.clone().add(V(0, -0.5, 0)), 2.85, -4, 2, 46),
  K(tZero + 0.2, BOARD.clone().add(V(0, -0.5, 0)), 2.7, -2, 2, 46),
  K(L(9) + 0.2, BOARD.clone().add(V(0, -0.5, 0)), 2.85, 0, 2, 46),
  K(tPasses + 0.4, BOARD.clone().add(V(0, -0.5, 0)), 3.1, 2, 2, 46),
  K(L(10) + 0.2, BOARD.clone().add(V(0, -0.5, 0)), 3.25, -2, 2, 46),
  K(tCake + 0.2, BOARD.clone().add(V(0, -0.5, 0)), 3.05, 0, 2, 46),
  // the name, the yellow packet
  K(L(11) + 0.2, tg(DESK.x, 1.4, DESK.z - 0.3), 2.3, 6, 8, 44),
  K(tSucra + 0.2, tg(DESK.x, 1.4, DESK.z - 0.2), 2.05, 4, 8, 44),
  K(tSplenda, tg(DESK.x + 0.1, 1.5, DESK.z - 0.2), 2.1, 2, 6, 44),
  K(L(12) - 0.15, tg(DESK.x + 0.1, 1.5, DESK.z - 0.2), 1.9, 0, 6, 44),
  K(L(12) + 0.6, BOARD.clone().add(V(0, -0.5, 0)), 3.25, -2, 2, 46),
  K(CUT + 0.4, BOARD.clone().add(V(0, -0.5, 0)), 3.0, 2, 2, 46),
]);
const takeD = makeRig([
  K(CUT, tg(40 + DT.x + 0.3, DTY + 0.1, DT.z + 0.12), 0.75, 8, 22, 40),
  K(L(13) + 0.6, tg(40 + DT.x, 1.15, DT.z - 0.15), 1.9, 6, 12, 46),
  K(tCoffee + 0.2, tg(40 + DT.x, 1.1, DT.z - 0.1), 1.8, 4, 12, 46),
  K(tMisheard, tg(40 + DT.x, 1.2, DT.z - 0.2), 2.0, 4, 10, 46),
  K(tPart + 0.2, tg(40 + DT.x - 0.25, DTY + 0.35, DT.z), 1.4, -6, 18, 44),
  K(tTurn + 0.2, tg(40 + DT.x - 0.2, DTY + 0.4, DT.z - 0.1), 1.6, -4, 14, 44),
  K(tSub, tg(40 + DT.x, 1.3, DT.z - 0.2), 2.5, 2, 12, 46),
  K(DUR, tg(40 + DT.x, 1.4, DT.z - 0.2), 2.8, 0, 12, 48),
]);
const mood = moodTrack([[0, "lab70"], [DUR + 1, "lab70"]]);

// ================================================================== frame: the lab take
function frameA(t) {
  [sparkle, goldFx, greenFx, powderFx].forEach(hide);
  testSign.visible = tasteSign.visible = ypack.visible = false;
  const bs = t < tSwap - 0.1 ? 0 : t < tPool - 0.1 ? 1 : t < L(8) - 0.1 ? 2 : t < tZero - 0.05 ? 3 : t < L(9) - 0.1 ? 4 : t < tBody - 0.1 ? 5 : t < tBurn - 0.1 ? 6 : t < tPasses - 0.1 ? 7 : t < L(10) - 0.1 ? 8 : t < L(11) - 0.1 ? 9 : t < L(12) - 0.1 ? 8 : t < tYears - 0.1 ? 10 : 11;
  redrawBoard(board, String(bs));
  redrawBoard(cal, t > t1976 - 0.05 ? "x" : "n");
  if (t > tSwap - 0.1 && t < tSwap + 0.9) burst(greenFx, t, tSwap - 0.1, BOARD.clone().add(V(0, 0, 0.15)), { life: 0.8, spread: 0.6, rise: 0.1, size: 0.07, op: 1, stagger: 0.25 });
  if (t > tZero - 0.05 && t < tZero + 0.9) burst(sparkle, t, tZero - 0.05, BOARD.clone().add(V(0, -0.3, 0.15)), { life: 0.8, spread: 0.6, rise: 0.15, size: 0.07, op: 1, stagger: 0.25 });
  if (t > t1976 - 0.05 && t < t1976 + 0.8) burst(sparkle, t, t1976 - 0.05, CAL.clone().add(V(0, 0.2, 0.1)), { life: 0.7, spread: 0.3, rise: 0.1, size: 0.05, op: 1, stagger: 0.3 });

  // ---------------------------------------------------------------- hero
  poseAt(hero, HERO_P, 0, {});
  const m = mouthW(hero);
  vial.position.copy(VIAL_HOME); vial.rotation.set(0, 0, 0); redrawBoard(vialLbl, t > tSucra - 0.1 ? "s" : "n");
  spoon.userData.powder.visible = true;
  const dipP = VIAL_HOME.clone().add(V(0, 0.14, 0));
  let rh = [0.25, 1.0, 0.3], lh = [-0.25, 1.0, 0.3], f = { eyes: "dot", mouth: "flat", brow: 0 }, lean = 0.05, nod = 0, turn = 0;
  if (t < L(3)) {
    // spoon in his mouth, the boss yanking his arm
    const yank = t > tGrab - 0.1 ? 0.04 * Math.sin(t * 22) * (1 - sstep(tDie, tDie + 0.4, t)) : 0;
    const up = sstep(0.0, 0.55, t);
    const sp = new THREE.Vector3().lerpVectors(VIAL_HOME.clone().add(V(-0.05, 0.22, 0.08)), m.clone().add(V(0.02 + yank, -0.03, 0.06)), up);
    rh = toL(hero, sp.clone().add(V(0.1, -0.05, 0.08))); lh = toL(hero, VIAL_HOME.clone().add(V(-0.05, 0.1, 0.02)));
    spoon.position.copy(sp); spoon.rotation.set(0.25, -0.4, 0);
    vial.position.copy(hero.root.localToWorld(V(-0.2, 1.0, 0.3)));
    f = up < 0.6 ? { eyes: "happy", mouth: "tongue", brow: 0.4 } : { eyes: "closed", mouth: "o", brow: 0.3 }; turn = t < L(2) ? 0 : -0.15;
    if (t > tChl1 - 0.15 && t < L(2)) { burst(greenFx, t, tChl1 - 0.15, sp.clone().add(V(0, 0.04, 0.05)), { life: 0.7, spread: 0.12, rise: 0.15, size: 0.05, op: 1, stagger: 0.3 }); }
  } else if (t < L(4)) {
    rh = toL(hero, m.clone().add(V(0.16, -0.22, 0.18))); spoon.position.copy(hero.handWorld("r")).add(V(0, 0.03, 0.03)); spoon.rotation.set(-0.3, -0.5, 0); spoon.userData.powder.visible = false;
    f = t < tSweet2 - 0.2 ? { eyes: "dot", mouth: "tongue", brow: 0, look: { x: 0, y: 0 } } : { eyes: "dot", mouth: t < tSweet2 + 0.35 ? "talkB" : "flat", brow: -0.2 };
    if (t > tSweet2 - 0.05 && t < tSweet2 + 0.9) burst(sparkle, t, tSweet2 - 0.05, m.clone().add(V(0, 0.15, 0.1)), { life: 0.8, spread: 0.35, rise: 0.25, size: 0.05, op: 1, stagger: 0.3 });
  } else if (t < L(7)) {
    // idle: writing notes, glancing at the board / the students
    spoon.position.copy(VIAL_HOME.clone().add(V(0.15, 0.01, 0.12))); spoon.rotation.set(0, 0.6, 0);
    rh = toL(hero, VIAL_HOME.clone().add(V(-0.25, 0.08, 0.2 + 0.02 * Math.sin(t * 9)))); lh = [-0.28, 0.98, 0.3]; lean = 0.15; nod = 0.15;
    f = t > L(6) ? { eyes: "dot", mouth: "flat", brow: 0, look: { x: 0, y: -0.5 } } : { eyes: "dot", mouth: "smile", brow: 0.2, look: { x: 0.5, y: 0 } };
  } else if (t < L(8)) {
    // frantic licks: dip, lick, dip; each one sweeter, then CRAZY sweet
    // the spoon is at his mouth on each word ("lick", "sweet", "another", "sweeter") and dips in between
    const u = Math.max(...[tLick6 - 0.05, tSweet6a + 0.1, tAnother2 + 0.3, tSweeter6].map((tk) => 1 - sstep(0.12, 0.38, Math.abs(t - tk))));
    const ph = u > 0.5 ? 0.3 : 0.9;
    const lick = m.clone().add(V(0.02, -0.03, 0.05));
    let sp = new THREE.Vector3().lerpVectors(dipP, lick, u);
    if (t > tBut6 - 0.2) sp = lick.clone().add(V(0.1, -0.12, 0.1));
    spoon.position.copy(sp); spoon.rotation.set(0.2, -0.4, 0); spoon.userData.powder.visible = ph < 0.55;
    rh = toL(hero, sp.clone().add(V(0.09, -0.05, 0.08))); lh = toL(hero, VIAL_HOME.clone().add(V(-0.06, 0.08, 0.02))); lean = 0.12 + 0.1 * (1 - u);
    const lvl = t < tAnother2 ? 0 : t < tBut6 ? 1 : 2;
    f = t > tCrazy - 0.1 ? { eyes: "wide", mouth: "shout", brow: 1.0, blush: true } : u > 0.6 ? { eyes: "closed", mouth: "tongue", brow: 0.3 + 0.3 * lvl } : { eyes: lvl ? "big" : "happy", mouth: "smile", brow: 0.3 + 0.3 * lvl };
    if (t > tCrazy - 0.1) { nod = -0.12 * Math.abs(Math.sin(t * 18)); burst(goldFx, t, tCrazy - 0.1, hero.headG.localToWorld(V(0, 0.1, 0.1)), { life: 0.9, spread: 0.6, rise: 0.4, size: 0.08, op: 1, stagger: 0.3 }); }
    else if (t > tSweet6a - 0.05) burst(sparkle, t, tSweet6a - 0.05, m.clone().add(V(0, 0.1, 0.1)), { life: 0.6, spread: 0.25 + 0.15 * lvl, rise: 0.2, size: 0.04 + 0.015 * lvl, op: 1, stagger: 0.4 });
  } else {
    // naming it, holding up the vial, the yellow packet
    spoon.position.copy(VIAL_HOME.clone().add(V(0.15, 0.01, 0.12))); spoon.rotation.set(0, 0.6, 0);
    const up = sstep(tSucra - 0.4, tSucra, t);
    vial.position.copy(new THREE.Vector3().lerpVectors(VIAL_HOME, hero.root.localToWorld(V(-0.1, 1.38, 0.38)), up));
    lh = toL(hero, vial.position.clone().add(V(-0.05, 0.08, 0)));
    rh = t > tYellow9 - 0.2 ? [0.3, 1.32, 0.42] : [0.25, 1.0, 0.3];
    f = t > L(11) + 0.1 ? { eyes: "happy", mouth: "grin", brow: 0.6 } : { eyes: "dot", mouth: "smile", brow: 0.3 };
    if (t > tYellow9 - 0.2) { showPop(ypack, t, tYellow9 - 0.2, 1); ypack.position.copy(hero.root.localToWorld(V(0.36, 1.45, 0.45))); ypack.rotation.set(0, 0, 0.08 * Math.sin(t * 3)); }
    if (t > tSplenda - 0.05 && t < tSplenda + 1.0) burst(goldFx, t, tSplenda - 0.05, ypack.position.clone().add(V(0, 0, 0.1)), { life: 0.8, spread: 0.5, rise: 0.3, size: 0.06, op: 1, stagger: 0.3 });
  }
  hero.pose(P({ rh, lh, lean, nod, turn })); face(hero, t, 0.3, f);

  // ---------------------------------------------------------------- the boss: grabs, shouts, then walks off
  { const out = sstep(L(3) + 0.6, L(4) + 0.4, t);
    const EXIT = V(5.0, 0, 0.6), inU = sstep(tBoss1 - 0.5, L(2) - 0.1, t);
    const bp = inU < 1 ? new THREE.Vector3().lerpVectors(EXIT, BOSS_P, inU) : new THREE.Vector3().lerpVectors(BOSS_P, EXIT, out);
    boss.root.visible = out < 0.999 && inU > 0;
    poseAt(boss, bp, inU < 1 ? facing(EXIT, BOSS_P) : out > 0.02 ? facing(BOSS_P, EXIT) : -0.85, {});
    if (inU < 1) { boss.pose({ ...walkPose(t * 16, 1.5), lean: 0.3 }); face(boss, t, 0.5, { eyes: "wide", mouth: "shout", brow: 1.0, sweat: true }); }
    else if (out < 0.02) {
      const arm = hero.root.localToWorld(V(0.24, 1.18, 0.22)), shout = t > tTest - 0.15 && t < tDie + 0.5;
      const shake = t > tGrab - 0.1 ? 0.04 * Math.sin(t * 22) : 0;
      boss.pose(P({ rh: toL(boss, t > tGrab - 0.2 ? arm.clone().add(V(0, shake, 0)) : boss.root.localToWorld(V(-0.25, 1.0, 0.3))), lh: shout ? [-0.25, 1.55 + 0.05 * Math.sin(t * 14), 0.3] : [-0.25, 1.0, 0.3], lean: shout ? 0.18 : 0.05 }));
      face(boss, t, 0.5, shout ? { eyes: "wide", mouth: Math.floor(t * 9) % 2 ? "shout" : "teeth", brow: -1.0, sweat: t > tDie } : t > L(3) ? { eyes: "squint", mouth: "frown", brow: -0.8 } : { eyes: "wide", mouth: "o", brow: 1.0 });
    } else { boss.pose({ ...P({}), ...{} }); face(boss, t, 0.5, { eyes: "squint", mouth: "frown", brow: -0.6 }); }
    const SP = HH.clone().lerp(BH, 0.5).add(V(0, 0.72, 0.55));
    if (t > tTest - 0.1 && t < tTaste - 0.1) { showPop(testSign, t, tTest - 0.1, 0.8); testSign.position.copy(SP); }
    if (t > tTaste - 0.1 && t < L(3) + 0.3) { showPop(tasteSign, t, tTaste - 0.1, 0.8); tasteSign.position.copy(SP); tasteSign.rotation.z = 0.08 * Math.sin(t * 20) * (1 - sstep(tTaste, tTaste + 0.6, t)); }
  }

  // ---------------------------------------------------------------- the smirking students
  { const laugh = Math.abs(Math.sin(t * 10)), smirk = t > tSmirk - 0.2;
    const look = facing(STU_A, HERO_P);
    poseAt(stuA, STU_A, -0.3, {});
    const pc = stuA.root.localToWorld(V(-0.15, 1.05, 0.3)); popcorn.position.copy(pc).add(V(0, -0.08, 0));
    const eat = Math.max(0, Math.sin(t * 5.5)), mm = mouthW(stuA);
    stuA.pose(P({ lh: toL(stuA, pc), rh: toL(stuA, new THREE.Vector3().lerpVectors(pc.clone().add(V(0.05, 0.12, 0)), mm, eat)), lean: smirk ? -0.05 - 0.04 * laugh : 0 }));
    face(stuA, t, 0.4, smirk ? { eyes: "smug", mouth: eat > 0.7 ? "talkB" : "smirk", brow: 0.5, look: { x: -0.7, y: 0 } } : { eyes: "dot", mouth: "smile", brow: 0.2 });
    poseAt(stuB, STU_B, -0.45, {});
    const wp = stuB.root.localToWorld(V(0.18, 1.45, 0.34)); watch.position.copy(wp); watch.rotation.set(0, -0.45, 0);
    stuB.pose(P({ rh: toL(stuB, wp.clone().add(V(0, -0.04, -0.02))), lh: [-0.25, 1.0, 0.25], lean: smirk ? -0.08 - 0.05 * laugh : 0 }));
    face(stuB, t, 0.7, smirk ? { eyes: "smug", mouth: Math.floor(t * 8) % 2 ? "grin" : "smirk", brow: 0.6, look: { x: -0.7, y: 0 } } : { eyes: "squint", mouth: "smirk", brow: 0.3 });
  }

  const c0 = take(t);
  let c = { pos: c0.pos, look: c0.look, fov: c0.fov };
  [[tGrab, 0.06], [tTaste, 0.08], [tDie, 0.06], [tSweet2, 0.06], [tChlorine, 0.08], [tSmirk, 0.05], [tCrazy, 0.12], [t600, 0.06], [tZero, 0.06], [tSucra, 0.06], [tSplenda, 0.08]].forEach(([tp, a]) => (c = pulse(c, t, tp - 0.04, a)));
  return { ...c, mood: mood(t), center: V(2.5, 0, -1.2), shadow: 9 };
}

// ================================================================== frame: the diner
function frameD(t) {
  hide(subFx); hide(dSparkle); subSign.visible = false; subDome.position.y = 0.05;
  poseAt(heroD, SEAT_D, 0, { ...SIT, hipY: 0.52 });
  const m = mouthW(heroD), off = diner.position;
  const cup = coffee.position.clone().add(off);
  const pk0 = packetBox.position.clone().add(off).add(V(0, 0.14, 0)), pk1 = cup.clone().add(V(0.03, 0.2, 0)), hold = heroD.root.localToWorld(V(0.2, 1.05, 0.35));
  const grab = sstep(CUT + 0.1, CUT + 0.6, t), pour = sstep(tCoffee - 0.3, tCoffee + 0.1, t) * (1 - sstep(tMisheard - 0.2, tMisheard + 0.1, t));
  const pp = t < tCoffee - 0.3 ? new THREE.Vector3().lerpVectors(pk0, hold, grab) : new THREE.Vector3().lerpVectors(hold, pk1, pour);
  packet.visible = t < tMisheard + 0.1; packet.position.copy(pp).sub(off); packet.rotation.set(0, 0, 1.6 * pour);
  // part 3: lick a finger, turn the page; then slap SUBSCRIBE
  const bk = book.position.clone().add(off);
  const lickU = sstep(tLicked11 - 0.3, tLicked11, t) * (1 - sstep(tLicked11 + 0.35, tTurn - 0.05, t));
  const turnU = sstep(tTurn - 0.1, tTurn + 0.45, t);
  page.rotation.z = PI * turnU;
  const lhIdle = bk.clone().add(V(-0.1, 0.06, 0.08));
  let lh = toL(heroD, lhIdle);
  if (t > tLicked11 - 0.3 && t < tTurn - 0.05) lh = toL(heroD, new THREE.Vector3().lerpVectors(lhIdle, m.clone().add(V(-0.03, -0.02, 0.04)), lickU));
  if (t > tTurn - 0.1) lh = toL(heroD, bk.clone().add(V(0.1 - 0.2 * turnU, 0.06 + 0.12 * Math.sin(PI * turnU), 0)));
  const reach = sstep(tSub - 0.35, tSub - 0.03, t), press = t > tSub ? Math.max(0, 1 - (t - tSub) / 0.25) : 0;
  const bw = subBtn.position.clone().add(off).add(V(0, 0.12 - 0.04 * press, 0)); subDome.position.y = 0.05 - 0.035 * press;
  const rIdle = t < tMisheard + 0.1 ? pp.clone().add(V(0.02, 0, 0)) : cup.clone().add(V(0.08, 0.06, 0));
  const rh = toL(heroD, new THREE.Vector3().lerpVectors(rIdle, bw, reach));
  heroD.pose(P({ ...SIT, hipY: 0.52, rh, lh, lean: 0.1 + 0.12 * reach }));
  face(heroD, t, 0.3, t > tSub ? { eyes: "happy", mouth: "grin", brow: 0.6 } : lickU > 0.5 ? { eyes: "closed", mouth: "tongue", brow: 0.3 } : t > tTurn ? { eyes: "wink", mouth: "grin", brow: 0.5 } : t > tMisheard - 0.3 ? { eyes: "smug", mouth: "smirk", brow: 0.5 } : { eyes: "happy", mouth: "smile", brow: 0.4 });
  if (pour > 0.5 && t < tMisheard) burst(dSparkle, t, tCoffee, pk1.clone().sub(off).add(V(0, -0.05, 0)), { life: 0.5, spread: 0.06, rise: -0.15, size: 0.03, op: 1, stagger: 0.4 });
  if (t > tSub) burst(subFx, t, tSub, subBtn.position.clone().add(V(0, 0.15, 0)), { life: 0.9, spread: 0.6, rise: 0.7, size: 0.08, op: 1, stagger: 0.3 });
  const c0 = takeD(t);
  showPop(subSign, t, tSub + 0.05, 0.5); subSign.position.set(c0.look.x - 40, c0.look.y + 0.85, c0.look.z + 0.3); subSign.lookAt(c0.pos);
  let c = { pos: c0.pos, look: c0.look, fov: c0.fov };
  [[tCoffee, 0.05], [tTurn, 0.06], [tSub, 0.08]].forEach(([tp, a]) => (c = pulse(c, t, tp - 0.04, a)));
  return { ...c, mood: "diner", center: V(40, 0, -1.2), shadow: 6 };
}

// ================================================================== overlay: PART 2 tag (first 3 s) + thumbnail text
const THUMB = new URLSearchParams(location.search).has("thumb");
function tag(t) {
  const a = Math.min(1, t / 0.15) * (1 - sstep(2.7, 3.1, t)); if (a <= 0) return;
  const g = octx; g.save(); g.globalAlpha = a; g.translate(W * 0.24, H * 0.06); g.rotate(-0.05); g.scale(0.8, 0.8);
  g.fillStyle = "#ffd23f"; g.strokeStyle = "#14110f"; g.lineWidth = 10; g.beginPath(); g.roundRect(-190, -62, 380, 124, 30); g.fill(); g.stroke();
  g.font = "700 84px Fredoka, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#14110f"; g.fillText("PART 2", 0, 6); g.restore();
}
function thumbText() {
  const g = octx; g.save(); g.textAlign = "center"; g.lineJoin = "round";
  const line = (txt, y, size, fill, stroke = "#14110f", sw = 0.2, rot = 0) => { g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, sans-serif`; g.lineWidth = size * sw; g.strokeStyle = stroke; g.strokeText(txt, 0, 0); g.fillStyle = fill; g.fillText(txt, 0, 0); g.restore(); };
  line("BOSS: \"TEST IT\"", H * 0.09, 104, "#ffffff");
  line("HE HEARD \"TASTE IT\"", H * 0.155, 92, "#ffd23f");
  line("…AND FOUND SPLENDA 😳", H * 0.225, 76, "#9aff7a", "#14110f", 0.2, -0.03);
  g.save(); g.translate(W * 0.84, H * 0.91); g.rotate(-0.08); g.fillStyle = "#ffd23f"; g.strokeStyle = "#14110f"; g.lineWidth = 8; g.beginPath(); g.roundRect(-140, -50, 280, 100, 24); g.fill(); g.stroke(); g.font = "700 64px Fredoka, sans-serif"; g.textBaseline = "middle"; g.fillStyle = "#14110f"; g.fillText("PART 2", 0, 4); g.restore();
  g.restore();
}
const thumbSeg = { t0: -1, t1: 1e9, show: [set], flash: 0, push: 0, setup: () => { const c = frameA(tTaste + 0.3); testSign.visible = tasteSign.visible = false; return { ...c, ...FR(HH.clone().lerp(BH, 0.5).add(V(0, 0.2, 0)), 3.2, -4, 2, 46) }; } };

installFrames({
  segments: THUMB ? [thumbSeg] : [
    { t0: -1, t1: CUT + 0.35, show: [set], setup: (t) => frameA(t), push: 0 },
    { t0: CUT, t1: DUR + 1, show: [diner], setup: (t) => frameD(t), push: 0, flash: 0.35 },
  ],
  allSets: [set, diner], flash: true, post: THUMB ? thumbText : tag,
  warm: THUMB || new URLSearchParams(location.search).has("nowarm") ? [] : [0.3, 2.5, 4.5, 7, 9.5, 11.5, 14, 16.5, 18.5, 20.5, 23, 25.5, 27.5, 29.5, 31.5, 34, 36.5, 39, 41.5, 44, 46.5, 49, 51.5, 54, 56.5, 59, 61.5],
});
