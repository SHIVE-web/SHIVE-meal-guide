// "Why the pink sweetener exists" Short (Constantin Fahlberg, 1879: he didn't wash his hands after the lab, his bread
// tasted sweet, he went back and tasted the chemicals on his bench until he found saccharin).
// One continuous take through two rooms side by side: the lamp-lit dining room (the dinner, the guests who freeze) and,
// through the doorway, the lab (coal-tar barrel, the jars on his desk, two grinning chemists with popcorn, the chalk
// board that explains it). The one place change is a quick dissolve to a modern diner booth for the last line.
import {
  THREE, W, H, DUR, clamp, lerp, sstep, easeIO, easeOut, V, mulberry, popIn, wt, LS, LE,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS, HEAD_R,
  makeStick, blinkAt, signText, makeBoard, redrawBoard, glowSprite, makePuffs, burst,
  P, walkPose, cam, makeRig, installFrames, octx, moodTrack,
} from "../lib/core.js";

const PI = Math.PI;

// ================================================================== moods
Object.assign(MOODS, {
  dinner: { top: 0x1a2440, bot: 0x2a3050, sun: 0xffe0b8, sunI: 1.1, sunDir: [-4, 9, 10], hemiS: 0xffe0c0, hemiG: 0x3a2418, hemiI: 0.8, fog: 0x2a2030, fogN: 18, fogF: 60, exp: 0.98, sunSky: [1, 0.35, 0.2], stars: 0 },
  lab: { top: 0x1a2440, bot: 0x2a3050, sun: 0xe8f0ff, sunI: 1.2, sunDir: [6, 9, 8], hemiS: 0xe0e8e0, hemiG: 0x3a3428, hemiI: 0.95, fog: 0x2a3034, fogN: 18, fogF: 60, exp: 1.02, sunSky: [1, 0.35, 0.2], stars: 0 },
  diner: { top: 0x8ac8ff, bot: 0xf0f8ff, sun: 0xfff6e8, sunI: 2.2, sunDir: [8, 10, 6], hemiS: 0xffffff, hemiG: 0x806060, hemiI: 1.2, fog: 0xf0f0f8, fogN: 20, fogF: 80, exp: 1.12, sunSky: [1, 0.35, 0.2], stars: 0 },
});

// ================================================================== textures + materials
const T = {};
T.planks = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#6a4428"; g.fillRect(0, 0, w, h); for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#5e3c22" : "#744a2c"; g.fillRect(0, k * 32, w, 30); g.fillStyle = "#2e1a0c"; g.fillRect(0, k * 32 + 30, w, 2); } speckle(g, w, h, 300, ["#4a2e1a", "#84593a"], 1, 2, 0.4); }, [6, 6]);
T.paper = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#7a2a2e"; g.fillRect(0, 0, w, h); for (let k = 0; k < 8; k++) { g.fillStyle = "#8a3a3a"; g.fillRect(k * 32 + 12, 0, 8, h); } speckle(g, w, h, 200, ["#6a2226", "#9a4a46"], 1, 2, 0.3); for (let y = 30; y < h; y += 64) for (let x = 16; x < w; x += 64) { g.fillStyle = "rgba(240,200,120,0.35)"; g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); } }, [4, 2]);
T.tile = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#c8d0c4"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8a948a"; g.lineWidth = 3; for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(0, k * 32); g.lineTo(w, k * 32); g.stroke(); for (let j = 0; j < 4; j++) { const x = j * 64 + (k % 2) * 32; g.beginPath(); g.moveTo(x, k * 32); g.lineTo(x, k * 32 + 32); g.stroke(); } } speckle(g, w, h, 300, ["#b8c0b4", "#d8e0d4"], 1, 2, 0.4); }, [4, 2]);
T.checker = canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#f4f0ea" : "#1e1e24"; g.fillRect(x * 32, y * 32, 32, 32); } }, [8, 8]);
T.stink = canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = "rgba(140,200,80,0.95)"; g.lineWidth = 9; g.lineCap = "round"; for (const x of [34, 64, 94]) { g.beginPath(); for (let y = 0; y <= 1; y += 0.05) { const xx = x + Math.sin(y * 9) * 10; y ? g.lineTo(xx, 118 - y * 108) : g.moveTo(xx, 118); } g.stroke(); } });
const MAT = {
  planks: new THREE.MeshStandardMaterial({ map: T.planks, roughness: 0.8 }),
  paper: new THREE.MeshStandardMaterial({ map: T.paper, roughness: 0.9 }),
  tile: new THREE.MeshStandardMaterial({ map: T.tile, roughness: 0.6 }),
  wood: M.std(0x5a3620, { roughness: 0.65 }),
  woodL: M.std(0x8a5a32, { roughness: 0.6 }),
  cloth: M.std(0xf4eee0, { roughness: 0.9 }),
  brass: M.std(0xd8a84a, { roughness: 0.25, metalness: 0.9 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xe8f4f0, roughness: 0.05, transparent: true, opacity: 0.35 }),
  tar: new THREE.MeshStandardMaterial({ color: 0x0c0a08, roughness: 0.08, metalness: 0.2 }),
  dark: M.std(0x1a1a1e, { roughness: 0.4 }),
  bread: M.std(0xc8843a, { roughness: 0.7 }),
  plate: M.std(0xf4f4ee, { roughness: 0.3 }),
  pink: M.std(0xff7ab0, { roughness: 0.5 }),
  chrome: M.std(0xd8dce2, { roughness: 0.15, metalness: 0.9 }),
  vinyl: M.std(0xd02030, { roughness: 0.35 }),
  formica: M.std(0x9ad8d0, { roughness: 0.3 }),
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
function chair(parent, x, z, ry, mat = MAT.wood) { const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = ry; parent.add(c); const s = box(0.44, 0.05, 0.42, mat, 0, 0.45, 0, c); withOutline(s, 0.004); const b = box(0.44, 0.62, 0.04, mat, 0, 0.78, -0.2, c); withOutline(b, 0.004); for (const [dx, dz] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) box(0.04, 0.45, 0.04, mat, dx, 0.225, dz, c); return c; }

// ================================================================== the two rooms (dining room x<0, lab x>0)
const set = new THREE.Group(); scene.add(set);
const BACK = -3.0, MID = 0.0, DL = -5.2, LR = 6.6, DOOR_Z = -0.35;
{
  const fl = mesh(new THREE.PlaneGeometry(LR - DL, 7), MAT.planks, false, true); fl.rotation.x = -PI / 2; fl.position.set((LR + DL) / 2, 0, 0.5); set.add(fl);
  const bwD = mesh(new THREE.PlaneGeometry(-DL, 3.3), MAT.paper, false, true); bwD.position.set(DL / 2, 1.65, BACK); set.add(bwD);
  const bwL = mesh(new THREE.PlaneGeometry(LR, 3.3), MAT.tile, false, true); bwL.position.set(LR / 2, 1.65, BACK); set.add(bwL);
  const lw = mesh(new THREE.PlaneGeometry(7, 3.3), MAT.paper, false, true); lw.rotation.y = PI / 2; lw.position.set(DL, 1.65, 0.5); set.add(lw);
  const rw = mesh(new THREE.PlaneGeometry(7, 3.3), MAT.tile, false, true); rw.rotation.y = -PI / 2; rw.position.set(LR, 1.65, 0.5); set.add(rw);
  // the shared wall with a doorway: paper on the dining side, tile on the lab side
  const wp = (z0, z1, y0, y1) => { for (const [mat, ry, dx] of [[MAT.paper, -PI / 2, -0.06], [MAT.tile, PI / 2, 0.06]]) { const m = mesh(new THREE.PlaneGeometry(z1 - z0, y1 - y0), mat, false, true); m.rotation.y = ry; m.position.set(MID + dx, (y0 + y1) / 2, (z0 + z1) / 2); set.add(m); } };
  wp(BACK, DOOR_Z - 0.55, 0, 3.3); wp(DOOR_Z + 0.55, 1.2, 0, 3.3); wp(DOOR_Z - 0.55, DOOR_Z + 0.55, 2.2, 3.3);
  for (const z of [DOOR_Z - 0.58, DOOR_Z + 0.58]) { const j = box(0.18, 2.25, 0.08, MAT.wood, MID, 1.12, z, set); withOutline(j, 0.004); }
  const lin = box(0.18, 0.08, 1.24, MAT.wood, MID, 2.24, DOOR_Z, set); withOutline(lin, 0.004);
  const ceil = mesh(new THREE.PlaneGeometry(LR - DL, 7), M.std(0x3a2a20, { roughness: 0.9 })); ceil.rotation.x = PI / 2; ceil.position.set((LR + DL) / 2, 3.3, 0.5); set.add(ceil);
  // wainscot + skirting in the dining room, a dark night window, a framed portrait
  box(-DL, 0.9, 0.04, MAT.wood, DL / 2, 0.45, BACK + 0.02, set);
  const win = box(1.0, 1.2, 0.04, M.std(0x16224a, { emissive: 0x0a1430, emissiveIntensity: 0.8 }), -3.9, 1.9, BACK + 0.03, set);
  for (const [w, h, x, y] of [[1.1, 0.06, -3.9, 2.52], [1.1, 0.06, -3.9, 1.28], [0.06, 1.3, -4.43, 1.9], [0.06, 1.3, -3.37, 1.9], [0.04, 1.2, -3.9, 1.9], [1.0, 0.04, -3.9, 1.9]]) box(w, h, 0.07, MAT.woodL, x, y, BACK + 0.05, set);
  const moon = glowSprite(0xdde8ff, 0.5, TEX.glowWhite, set); moon.position.set(-3.7, 2.2, BACK + 0.06); moon.material.opacity = 0.6;
  const pic = makeBoard(0.7, 0.85, (g, w, h) => { g.fillStyle = "#3a2a1e"; g.fillRect(0, 0, w, h); g.fillStyle = "#c8b08a"; g.beginPath(); g.ellipse(w / 2, h * 0.42, w * 0.22, h * 0.2, 0, 0, 7); g.fill(); g.fillStyle = "#2a1e16"; g.fillRect(w * 0.25, h * 0.62, w * 0.5, h * 0.3); }, { frame: true, glow: 0.3, parent: set, res: 0.3 }); pic.position.set(-1.6, 2.05, BACK + 0.04);
}
// ---------------------------------------------------------------- the dinner table
const TBL = V(-2.5, 0, -1.25), TY = 0.74;
const lampLight = new THREE.PointLight(0xffb860, 2.2, 5, 1.6); set.add(lampLight);
const lampGlow = glowSprite(0xffc070, 1.0, TEX.glowWarm, set);
const fork = new THREE.Group(); set.add(fork);
const bread = new THREE.Group(); set.add(bread);
{
  const top = box(1.7, 0.05, 0.95, MAT.wood, TBL.x, TY - 0.025, TBL.z, set); withOutline(top, 0.005);
  const cl = box(1.76, 0.012, 1.0, MAT.cloth, TBL.x, TY + 0.004, TBL.z, set);
  const drape = box(1.78, 0.22, 0.02, MAT.cloth, TBL.x, TY - 0.1, TBL.z + 0.5, set);
  for (const [dx, dz] of [[-0.78, -0.4], [0.78, -0.4], [-0.78, 0.4], [0.78, 0.4]]) box(0.06, TY - 0.05, 0.06, MAT.wood, TBL.x + dx, (TY - 0.05) / 2, TBL.z + dz, set);
  // oil lamp
  const LAMP = V(TBL.x + 0.6, TY, TBL.z - 0.2); const lp = new THREE.Group(); lp.position.copy(LAMP); set.add(lp);
  cyl(0.08, 0.1, 0.04, MAT.brass, 0, 0.02, 0, lp, 18); cyl(0.07, 0.05, 0.12, MAT.brass, 0, 0.1, 0, lp, 18);
  cyl(0.06, 0.045, 0.22, new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffc060, emissiveIntensity: 1.5, transparent: true, opacity: 0.75 }), 0, 0.27, 0, lp, 18);
  lampGlow.position.copy(LAMP).add(V(0, 0.3, 0)); lampGlow.material.opacity = 0.4; lampGlow.scale.setScalar(0.7);
  lampLight.position.copy(LAMP).add(V(0, 0.6, 0.3));
  // plates, cups, a roast, the bread basket
  for (const [x, z] of [[-0.0, -0.3], [-0.6, 0.05], [0.6, 0.05]]) { cyl(0.13, 0.11, 0.015, MAT.plate, TBL.x + x, TY + 0.012, TBL.z + z, set, 24); }
  const roast = mesh(new THREE.SphereGeometry(0.13, 18, 12), M.std(0x8a4a22, { roughness: 0.6 })); roast.scale.set(1.3, 0.7, 1); roast.position.set(TBL.x - 0.3, TY + 0.07, TBL.z + 0.18); set.add(roast);
  cyl(0.18, 0.16, 0.02, MAT.plate, TBL.x - 0.3, TY + 0.012, TBL.z + 0.18, set, 24);
  for (const [x, z] of [[0.35, 0.25], [-0.62, -0.18], [0.62, -0.18]]) { const c = cyl(0.035, 0.03, 0.1, MAT.glass, TBL.x + x, TY + 0.05, TBL.z + z, set, 14); const w = cyl(0.03, 0.028, 0.05, M.std(0x7a1a2a, { roughness: 0.2 }), TBL.x + x, TY + 0.03, TBL.z + z, set, 14); }
  const loaf = mesh(new THREE.CapsuleGeometry(0.05, 0.1, 6, 12), MAT.bread); loaf.rotation.z = PI / 2; bread.add(loaf); withOutline(loaf, 0.004);
  const cut = mesh(new THREE.CircleGeometry(0.048, 16), M.std(0xf4dca8)); cut.rotation.y = PI / 2; cut.position.x = 0.1; bread.add(cut);
  box(0.012, 0.012, 0.14, MAT.chrome, 0, 0, 0, fork); box(0.03, 0.006, 0.04, MAT.chrome, 0, 0, 0.08, fork);
}
chair(set, TBL.x, TBL.z - 0.62, 0);
chair(set, TBL.x - 1.02, TBL.z - 0.06, 0.65);
chair(set, TBL.x + 1.02, TBL.z - 0.06, -0.65);
const BREAD_HOME = V(TBL.x + 0.05, TY + 0.06, TBL.z - 0.3);

// ---------------------------------------------------------------- the lab
const DESK = V(2.4, 0, -1.9), DY = 0.92, BARREL = V(0.95, 0, -2.45), BENCH = V(5.45, 0, -1.35), BOARD = V(3.95, 1.95, BACK + 0.04);
const JARS = [];
const JAR_COLS = [0x6ab04a, 0xe86a2a, 0xffffff, 0x8a5ad8, 0x3a9ad8, 0xc8c8c8];
{
  const d = box(1.7, 0.06, 0.6, MAT.woodL, DESK.x, DY - 0.03, DESK.z, set); withOutline(d, 0.005);
  box(1.66, DY - 0.06, 0.04, MAT.wood, DESK.x, (DY - 0.06) / 2, DESK.z + 0.28, set);
  for (const dx of [-0.8, 0.8]) box(0.06, DY - 0.06, 0.56, MAT.wood, DESK.x + dx, (DY - 0.06) / 2, DESK.z, set);
  for (let k = 0; k < 6; k++) {
    const j = new THREE.Group(); j.position.set(DESK.x - 0.62 + k * 0.25, DY, DESK.z + 0.06); set.add(j);
    const gl = cyl(0.06, 0.06, 0.2, MAT.glass, 0, 0.1, 0, j, 18);
    const ct = cyl(0.054, 0.054, 0.13, M.std(JAR_COLS[k], { roughness: 0.6, emissive: JAR_COLS[k], emissiveIntensity: k === 2 ? 0.25 : 0.08 }), 0, 0.07, 0, j, 18);
    const lid = cyl(0.064, 0.064, 0.03, MAT.dark, 0, 0.215, 0, j, 18);
    const lbl = makeBoard(0.1, 0.06, (g, w, h, st) => { g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, w, h); if (st === "skull") { signText(g, "☠", w / 2, h / 2 + 6, h * 0.7, "#1a1a1a", null); } else if (st === "sac") { signText(g, "SACCHARIN", w / 2, h / 2 + 3, h * 0.33, "#c8186a", null); } else signText(g, ["NO.1", "NO.2", "NO.3", "NO.4", "NO.5", "NO.6"][k], w / 2, h / 2 + 3, h * 0.45, "#3a2a1a", null); }, { frame: false, glow: 0.45, parent: j, state: k === 4 ? "skull" : "n", res: 0.3 });
    lbl.position.set(0, 0.1, 0.062);
    JARS.push({ g: j, home: j.position.clone(), lbl, k });
  }
  // shelves with bottles on the back wall behind the desk
  const r = mulberry(7);
  for (const y of [1.55, 2.15]) { const s = box(1.9, 0.04, 0.26, MAT.wood, 1.7, y, BACK + 0.14, set); withOutline(s, 0.003); for (let k = 0; k < 9; k++) { const c = [0x3a8a5a, 0x8a3a2a, 0x4a6ab8, 0xd8b84a, 0x8a8a9a][Math.floor(r() * 5)]; const b = cyl(0.04, 0.045, 0.16 + r() * 0.1, new THREE.MeshStandardMaterial({ color: c, roughness: 0.1, transparent: true, opacity: 0.8 }), 0.85 + k * 0.2, y + 0.1, BACK + 0.14, set, 12); } }
  // the coal-tar barrel
  const b = cyl(0.3, 0.27, 0.8, MAT.wood, BARREL.x, 0.4, BARREL.z, set, 28); withOutline(b, 0.005);
  for (const y of [0.12, 0.68]) cyl(0.305, 0.305, 0.04, M.std(0x3a3a3a, { metalness: 0.6, roughness: 0.4 }), BARREL.x, y, BARREL.z, set, 28);
  const tar = cyl(0.285, 0.285, 0.02, MAT.tar, BARREL.x, 0.79, BARREL.z, set, 28);
  const lbl = makeBoard(0.36, 0.16, (g, w, h) => { g.fillStyle = "#e8dcc0"; g.fillRect(0, 0, w, h); signText(g, "COAL TAR", w / 2, h / 2 + 4, h * 0.42, "#1a1a1a", null); }, { frame: false, glow: 0.4, parent: set, res: 0.3 }); lbl.position.set(BARREL.x, 0.45, BARREL.z + 0.3);
  // the other chemists' bench
  const bt = box(1.3, 0.06, 0.6, MAT.woodL, BENCH.x, DY - 0.03, BENCH.z, set); withOutline(bt, 0.005);
  box(1.26, DY - 0.06, 0.04, MAT.wood, BENCH.x, (DY - 0.06) / 2, BENCH.z + 0.28, set);
  for (let k = 0; k < 3; k++) { const f = cyl(0.03, 0.07, 0.16, MAT.glass, BENCH.x - 0.35 + k * 0.3, DY + 0.08, BENCH.z + 0.05, set, 14); cyl(0.05, 0.065, 0.06, M.std([0x4ad8a0, 0xd84a8a, 0x4a8ad8][k], { emissive: [0x2a8a60, 0x8a2a5a, 0x2a4a8a][k], emissiveIntensity: 0.4 }), BENCH.x - 0.35 + k * 0.3, DY + 0.04, BENCH.z + 0.05, set, 14); }
  // gas lamps
  for (const x of [1.6, 4.9]) { const gl = glowSprite(0xfff0c8, 0.7, TEX.glowWarm, set); gl.position.set(x, 2.6, BACK + 0.2); gl.material.opacity = 0.55; box(0.06, 0.3, 0.06, MAT.brass, x, 2.45, BACK + 0.12, set); }
}
const labLight = new THREE.PointLight(0xfff0d0, 4, 7, 1.4); labLight.position.set(2.8, 2.6, -1.0); set.add(labLight);
const bubbles = []; for (let k = 0; k < 5; k++) { const s = mesh(new THREE.SphereGeometry(0.05, 14, 10), MAT.tar); set.add(s); bubbles.push(s); }
const stink = []; for (let k = 0; k < 3; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.stink, transparent: true, depthWrite: false })); s.scale.setScalar(0.42); set.add(s); stink.push(s); }

// ---------------------------------------------------------------- the board: 300x, zero calories, how the body ignores it
function drawBoard(g, w, h, st) {
  g.fillStyle = "#22302a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8a5a32"; g.lineWidth = 22; g.strokeRect(11, 11, w - 22, h - 22);
  const n = +(st || 0);
  if (n === 0) { g.fillStyle = "rgba(240,240,230,0.5)"; g.font = "700 44px Fredoka"; g.textAlign = "center"; g.fillText("C₆H₄(CO)SO₂NH ?", w / 2, h * 0.35); g.fillText("COAL TAR + ??", w / 2, h * 0.6); return; }
  if (n <= 3) {
    signText(g, "300×", w / 2, h * 0.3, h * 0.26, "#ff7ab0", null);
    signText(g, "SWEETER THAN SUGAR", w / 2, h * 0.5, h * 0.075, "#fff7e0", null);
    if (n >= 2) { g.fillStyle = "#f4f0e8"; for (let k = 0; k < 60; k++) { const x = w * (0.14 + (k % 15) * 0.052), y = h * (0.57 + Math.floor(k / 15) * 0.045); g.fillRect(x, y, w * 0.04, h * 0.035); } }
    if (n >= 3) { g.save(); g.translate(w * 0.5, h * 0.84); g.rotate(-0.12); g.strokeStyle = "#ff3a3a"; g.lineWidth = 12; g.strokeRect(-w * 0.36, -h * 0.1, w * 0.72, h * 0.2); g.fillStyle = "rgba(34,48,42,0.85)"; g.fillRect(-w * 0.35, -h * 0.09, w * 0.7, h * 0.18); signText(g, "0 CALORIES", 0, h * 0.04, h * 0.12, "#ff4a4a", null); g.restore(); }
    return;
  }
  // body diagram
  const cx = w * 0.5; g.strokeStyle = "#f0e8d8"; g.lineWidth = 9; g.lineCap = "round";
  g.beginPath(); g.arc(cx, h * 0.2, h * 0.09, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(cx, h * 0.29); g.lineTo(cx, h * 0.62); g.moveTo(cx, h * 0.38); g.lineTo(cx - w * 0.14, h * 0.5); g.moveTo(cx, h * 0.38); g.lineTo(cx + w * 0.14, h * 0.5); g.moveTo(cx, h * 0.62); g.lineTo(cx - w * 0.1, h * 0.86); g.moveTo(cx, h * 0.62); g.lineTo(cx + w * 0.1, h * 0.86); g.stroke();
  // stomach "furnace" with a flame crossed out
  g.fillStyle = "#ff9a3a"; g.beginPath(); g.moveTo(cx - 20, h * 0.5); g.quadraticCurveTo(cx - 26, h * 0.42, cx, h * 0.38); g.quadraticCurveTo(cx + 26, h * 0.42, cx + 20, h * 0.5); g.fill();
  g.strokeStyle = "#ff3a3a"; g.lineWidth = 10; g.beginPath(); g.moveTo(cx - 40, h * 0.36); g.lineTo(cx + 40, h * 0.53); g.stroke();
  signText(g, "CAN'T BURN IT", w * 0.76, h * 0.46, h * 0.05, "#ff6a5a", null);
  if (n >= 5) { g.fillStyle = "#ff7ab0"; g.beginPath(); g.ellipse(cx, h * 0.245, 26, 12, 0, 0, 7); g.fill(); signText(g, "TONGUE: SWEET!", w * 0.25, h * 0.18, h * 0.05, "#ff7ab0", null); }
  if (n >= 6) { g.strokeStyle = "#ffd23f"; g.lineWidth = 9; g.setLineDash([16, 12]); g.beginPath(); g.moveTo(cx + 6, h * 0.26); g.lineTo(cx + 6, h * 0.92); g.stroke(); g.setLineDash([]); g.fillStyle = "#ffd23f"; g.beginPath(); g.moveTo(cx - 12, h * 0.9); g.lineTo(cx + 24, h * 0.9); g.lineTo(cx + 6, h * 0.97); g.fill(); signText(g, "STRAIGHT THROUGH", w * 0.25, h * 0.78, h * 0.05, "#ffd23f", null); }
}
const board = makeBoard(1.6, 1.1, drawBoard, { frame: false, glow: 0.55, parent: set, state: "0" }); board.position.copy(BOARD);

// props for line 10: the patent, money bags, the boss's pockets
const patent = makeBoard(0.5, 0.62, (g, w, h) => { g.fillStyle = "#f6eed8"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8a6a2a"; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); signText(g, "U.S. PATENT", w / 2, h * 0.18, h * 0.08, "#1a2a4a", null); signText(g, "SACCHARIN", w / 2, h * 0.36, h * 0.1, "#c8186a", null); g.fillStyle = "#8a7a6a"; for (let y = 0.48; y < 0.7; y += 0.06) g.fillRect(w * 0.15, h * y, w * 0.7, 4); signText(g, "C. FAHLBERG", w / 2, h * 0.8, h * 0.075, "#1a1a1a", null); g.fillStyle = "#c81a1a"; g.beginPath(); g.arc(w * 0.8, h * 0.88, 26, 0, 7); g.fill(); }, { frame: false, glow: 0.6, parent: set });
const bags = [];
for (let k = 0; k < 3; k++) { const g = new THREE.Group(); set.add(g); const b = mesh(new THREE.SphereGeometry(0.12, 18, 14), M.std(0xc8b07a, { roughness: 0.9 })); b.scale.set(1, 1.1, 1); b.position.y = 0.12; g.add(b); withOutline(b, 0.004); const n = cyl(0.04, 0.06, 0.06, M.std(0xa8905a), 0, 0.25, 0, g, 10); const s = makeBoard(0.12, 0.12, (gg, w, h) => { gg.clearRect(0, 0, w, h); signText(gg, "$", w / 2, h / 2 + 8, h * 0.8, "#2a6a2a", null); }, { frame: false, glow: 0.6, parent: g, transparent: true, res: 0.25 }); s.position.set(0, 0.13, 0.125); bags.push(g); }

// ================================================================== the modern diner (last line)
const diner = new THREE.Group(); diner.position.set(40, 0, 0); scene.add(diner);
const DT = V(0, 0, -1.2), DTY = 0.76;   // local to the diner group
const packetBox = new THREE.Group(); diner.add(packetBox);
const coffee = new THREE.Group(); diner.add(coffee);
const packet = new THREE.Group(); diner.add(packet);
{
  const fl = mesh(new THREE.PlaneGeometry(10, 8), new THREE.MeshStandardMaterial({ map: T.checker, roughness: 0.4 }), false, true); fl.rotation.x = -PI / 2; diner.add(fl);
  const bw = mesh(new THREE.PlaneGeometry(10, 3.4), M.std(0xf4e8d8, { roughness: 0.8 }), false, true); bw.position.set(0, 1.7, -2.6); diner.add(bw);
  box(10, 0.5, 0.04, MAT.vinyl, 0, 0.9, -2.57, diner);
  const winM = M.std(0xbfe4ff, { emissive: 0x9ad0ff, emissiveIntensity: 0.6 }); box(3.2, 1.1, 0.03, winM, 0, 1.85, -2.56, diner);
  for (const x of [-1.6, 0, 1.6]) box(0.06, 1.15, 0.05, MAT.chrome, x, 1.85, -2.54, diner);
  const neon = makeBoard(1.6, 0.4, (g, w, h) => { g.clearRect(0, 0, w, h); signText(g, "DINER", w / 2, h / 2 + 10, h * 0.7, "#ff5aa0", "#ffffff", "700", 0.05); }, { frame: false, glow: 1.2, parent: diner, transparent: true }); neon.position.set(-2.6, 2.6, -2.55);
  // booth: table + two red seats
  const tt = box(1.4, 0.05, 0.8, MAT.formica, DT.x, DTY - 0.025, DT.z, diner); withOutline(tt, 0.005); box(1.42, 0.04, 0.82, MAT.chrome, DT.x, DTY - 0.06, DT.z, diner);
  cyl(0.05, 0.05, DTY - 0.08, MAT.chrome, DT.x, (DTY - 0.08) / 2, DT.z, diner, 12); cyl(0.25, 0.25, 0.02, MAT.chrome, DT.x, 0.01, DT.z, diner, 24);
  const seat = box(1.5, 0.45, 0.55, MAT.vinyl, DT.x, 0.225, DT.z - 0.72, diner); withOutline(seat, 0.005); const back = box(1.5, 0.75, 0.15, MAT.vinyl, DT.x, 0.8, DT.z - 1.0, diner); withOutline(back, 0.005);
  // the caddy of pink packets
  packetBox.position.set(DT.x + 0.32, DTY, DT.z + 0.12);
  const cb = box(0.18, 0.08, 0.1, MAT.chrome, 0, 0.04, 0, packetBox); withOutline(cb, 0.003);
  for (let k = 0; k < 7; k++) { const p = box(0.035, 0.07, 0.09, MAT.pink, -0.06 + k * 0.02, 0.09, 0, packetBox); p.rotation.z = (k - 3) * 0.06; }
  const pl = makeBoard(0.16, 0.05, (g, w, h) => { g.fillStyle = "#ff7ab0"; g.fillRect(0, 0, w, h); signText(g, "SWEETENER", w / 2, h / 2 + 3, h * 0.5, "#ffffff", null); }, { frame: false, glow: 0.6, parent: packetBox, res: 0.3 }); pl.position.set(0, 0.04, 0.052);
  coffee.position.set(DT.x - 0.05, DTY, DT.z + 0.15);
  cyl(0.06, 0.05, 0.11, M.std(0xffffff, { roughness: 0.3 }), 0, 0.055, 0, coffee, 20); cyl(0.054, 0.054, 0.005, M.std(0x3a2214, { roughness: 0.1 }), 0, 0.1, 0, coffee, 20); cyl(0.1, 0.1, 0.01, M.std(0xffffff), 0, 0.005, 0, coffee, 20);
  box(0.035, 0.07, 0.09, MAT.pink, 0, 0, 0, packet);
}
const dinerLight = new THREE.PointLight(0xfff4e8, 4, 6, 1.4); dinerLight.position.set(0.3, 2.2, 0.2); diner.add(dinerLight);
const subBtn = new THREE.Group(); subBtn.position.set(DT.x - 0.42, DTY, DT.z + 0.18); diner.add(subBtn);
{ const b = cyl(0.09, 0.1, 0.05, MAT.dark, 0, 0.025, 0, subBtn, 28); withOutline(b, 0.004); }
const subDome = mesh(new THREE.SphereGeometry(0.075, 28, 14, 0, PI * 2, 0, PI / 2), M.std(0xe82020, { roughness: 0.25, emissive: 0xff1010, emissiveIntensity: 0.35 })); subDome.position.y = 0.05; subBtn.add(subDome);
const subLabel = makeBoard(0.32, 0.09, (g, w, h) => { g.fillStyle = "#e82020"; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 30); g.fill(); signText(g, "SUBSCRIBE", w / 2, h / 2 + 3, h * 0.6, "#ffffff", null); }, { frame: false, glow: 0.8, parent: subBtn, transparent: true }); subLabel.position.set(0, 0.004, 0.13); subLabel.rotation.x = -1.25;
const subSign = makeBoard(2.0, 0.56, (g, w, h) => { g.fillStyle = "#e82020"; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 60); g.fill(); g.lineWidth = 12; g.strokeStyle = "#ffffff"; g.stroke(); signText(g, "SUBSCRIBED! 🔔", w / 2, h / 2 + 6, h * 0.46, "#ffffff", null); }, { frame: false, glow: 0.9, parent: diner, transparent: true }); subSign.visible = false;

// ================================================================== effects
const sparkle = makePuffs(16, TEX.glowWhite, 0xffe08a, THREE.AdditiveBlending); adopt(sparkle, set);
const sugarFx = makePuffs(16, TEX.glowWhite, 0xffd8f0, THREE.AdditiveBlending); adopt(sugarFx, set);
const gagFx = makePuffs(10, TEX.smoke, 0x8ad84a); adopt(gagFx, set);
const fireFx = makePuffs(12, TEX.glowWarm, 0xff6a1a, THREE.AdditiveBlending); adopt(fireFx, set);
const steamFx = makePuffs(8, TEX.smoke, 0xffffff); adopt(steamFx, set);
const coinFx = makePuffs(14, TEX.glowWhite, 0xffd23f, THREE.AdditiveBlending); adopt(coinFx, set);
const chemGlow = glowSprite(0xb8ff4a, 0.22, TEX.glowWhite, set);
const subFx = makePuffs(18, TEX.glowWhite, 0xffd23f, THREE.AdditiveBlending); adopt(subFx, diner);
const dSparkle = makePuffs(12, TEX.glowWhite, 0xff9ad0, THREE.AdditiveBlending); adopt(dSparkle, diner);

// ================================================================== people
const HERO_OPT = { shirt: 0xf0ead8, vest: 0x2e4a3a, collar: true, tie: 0x8a1a1a, buttons: 0x8a8a8a, hat: "hair", hatColor: 0x2a1a10, shoes: 0x2a1a10, faceBase: { browCol: "#2a1a10", browW: 14, mustache: true } };
const hero = own(makeStick(HERO_OPT), set);
const heroD = own(makeStick(HERO_OPT), diner);
const napkin = mesh(new THREE.CircleGeometry(0.16, 3), MAT.cloth); napkin.rotation.z = -PI / 2; napkin.scale.set(1, 1.3, 1); napkin.position.set(0, 0.52, 0.185); hero.torso.add(napkin);
const lady = own(makeStick({ shirt: 0x7a3a6a, dress: 0x7a3a6a, collar: true, hat: "bonnet", hatColor: 0xe8d8c0, shoes: 0x2a1a1a, faceBase: { browCol: "#3a2a1a", browW: 12 } }), set);
const guest = own(makeStick({ shirt: 0x3a3a46, collar: true, bowtie: 0x1a1a1a, hat: "hair", hatColor: 0x8a8a8a, shoes: 0x111111, faceBase: { browCol: "#6a6a6a", browW: 15, mustache: true } }), set);
const chemA = own(makeStick({ shirt: 0x6a6a7a, apron: 0xf4f4f0, collar: true, hat: "hair", hatColor: 0x8a5a2a, shoes: 0x111111, faceBase: { browCol: "#5a3a1a", browW: 14 } }), set);
const chemB = own(makeStick({ shirt: 0x7a5a4a, apron: 0xf4f4f0, collar: true, hat: "bowler", hatColor: 0x2a2018, shoes: 0x111111, faceBase: { browCol: "#2a2018", browW: 15, mustache: true } }), set);
const boss = own(makeStick({ shirt: 0x4a4a56, collar: true, tie: 0x1a1a3a, hat: "top", hatColor: 0x5a5a62, shoes: 0x111111, beard: 0x8a8a8a, faceBase: { browCol: "#8a8a8a", browW: 16, mustache: true } }), set);
const pockets = []; for (const s of [-1, 1]) { const p = mesh(new THREE.BoxGeometry(0.09, 0.12, 0.02), MAT.cloth); p.position.set(s * 0.2, 0.12, 0.1); boss.torso.add(p); pockets.push(p); }
const popcorn = new THREE.Group(); set.add(popcorn);
{ const b = cyl(0.09, 0.07, 0.18, M.std(0xe82a2a), 0, 0.09, 0, popcorn, 16); withOutline(b, 0.003); for (let k = 0; k < 4; k++) cyl(0.092, 0.072, 0.02, M.std(0xffffff), 0, 0.03 + k * 0.045, 0, popcorn, 16); const r = mulberry(3); for (let k = 0; k < 12; k++) { const s = mesh(new THREE.SphereGeometry(0.025, 8, 6), M.std(0xfff4c8)); s.position.set((r() - 0.5) * 0.12, 0.19 + r() * 0.04, (r() - 0.5) * 0.12); popcorn.add(s); } }
const watch = new THREE.Group(); set.add(watch);
{ const c = cyl(0.045, 0.045, 0.02, MAT.brass, 0, 0, 0, watch, 20); c.rotation.x = PI / 2; const f = mesh(new THREE.CircleGeometry(0.038, 20), M.std(0xffffff)); f.position.z = 0.011; watch.add(f); }

const HERO_SEAT = V(TBL.x, 0, TBL.z - 0.6);   // behind the table, facing the camera
const LADY_SEAT = V(TBL.x - 0.98, 0, TBL.z + 0.02), GUEST_SEAT = V(TBL.x + 0.98, 0, TBL.z + 0.02);
const HERO_LAB = V(DESK.x, 0, DESK.z - 0.55);
const CHEM_A = V(BENCH.x - 0.35, 0, BENCH.z - 0.55), CHEM_B = V(BENCH.x + 0.3, 0, BENCH.z - 0.5);
const BOSS_IN = V(1.3, 0, -1.65);
const RUN = [HERO_SEAT, V(TBL.x + 0.95, 0, TBL.z - 0.8), V(-0.9, 0, DOOR_Z), V(0.6, 0, DOOR_Z), V(1.35, 0, -1.45), V(1.45, 0, HERO_LAB.z), HERO_LAB];
function pathAt(pts, u) { const n = pts.length - 1, x = clamp(u) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i; return new THREE.Vector3().lerpVectors(pts[i], pts[i + 1], f); }

// ================================================================== story times
const L = (n) => LS(n);
const tLicked = wt("licked", 1), tDinner = wt("dinner", 1), tFingers2 = wt("fingers", 1, "start", 1), tChem = wt("chemicals", 1), tBread1 = wt("bread", 1), tTasted = wt("tasted", 1), tCandy = wt("candy", 1);
const tFroze = wt("froze", 2), tYou = wt("you", 2), tPoison2 = wt("poison", 2), tHands = wt("hands", 2);
const tStared = wt("stared", 3), tSweet3 = wt("sweet", 3);
const t1879 = wt("1879", 4), tCoal = wt("coal", 4), tBlack = wt("black", 4), tGoo = wt("goo", 4);
const tRuns = wt("runs", 5), tLab = wt("lab", 5), tTasting = wt("tasting", 5), tDesk = wt("desk", 5);
const tChemists = wt("chemists", 6), tGrin = wt("grin", 6), tWhy = wt("why", 6), tTongue = wt("tongue", 6), tPoison6 = wt("poison", 6);
const tBitter = wt("bitter", 7), tAnother = wt("another", 7), tBurns = wt("burns", 7), tBut7 = wt("but", 7), tPure = wt("pure", 7), tSugar7 = wt("sugar", 7);
const t300 = wt("300", 8), tSweeter = wt("sweeter", 8), tZero = wt("zero", 8);
const tBody = wt("body", 9), tTastes = wt("tastes", 9), tPasses = wt("passes", 9);
const tNamed = wt("named", 10), tSacc = wt("saccharin", 10), tPatented = wt("patented", 10), tWithout = wt("without", 10), tBoss1 = wt("boss", 10), tRich = wt("rich", 10), tBoss2 = wt("boss", 10, "start", 1), tNothing = wt("nothing", 10);
const tEvery = wt("every", 11), tPink = wt("pink", 11), tStarted = wt("started", 11), tDirty = wt("dirty", 11), tHand = wt("hand", 11);
const tRun0 = tRuns - 0.25, tArrive = tTasting - 0.05;
const tSub = tHand + 0.15;
const CUT = L(11) - 0.05;   // the dissolve to the modern diner
const head = (p, y = 1.85) => p.clone().add(V(0, y, 0));
const SEATH = 1.55;   // head height when seated

// ================================================================== the camera: ONE take through both rooms
const take = makeRig([
  // HOOK: the licked fingers -> the dinner -> the stained fingers -> the bread
  K(-0.2, head(HERO_SEAT, SEATH - 0.15), 1.35, 8, 4, 42),
  K(tDinner - 0.1, head(HERO_SEAT, SEATH - 0.2), 1.55, 6, 6, 44),
  K(tDinner + 0.5, tg(TBL.x, 1.25, TBL.z - 0.2), 3.0, 0, 12, 46),
  K(tChem - 0.1, head(HERO_SEAT, SEATH - 0.2).add(V(0.12, 0, 0.3)), 1.05, 16, 6, 40),
  K(tBread1, head(HERO_SEAT, SEATH - 0.15).add(V(0, 0, 0.1)), 1.45, 8, 4, 42),
  K(tCandy + 0.15, head(HERO_SEAT, SEATH - 0.1), 1.3, 4, 4, 40),
  // everyone freezes; the lady's line
  K(L(2) + 0.25, tg(TBL.x - 0.3, 1.3, TBL.z - 0.1), 3.5, 0, 10, 50),
  K(tYou, tg(TBL.x - 0.5, 1.45, TBL.z - 0.25), 2.1, 10, 6, 44),
  K(tHands, tg(TBL.x - 0.55, 1.45, TBL.z - 0.25), 1.9, 12, 6, 42),
  // the deadpan: "It's sweet."
  K(L(3) + 0.2, head(HERO_SEAT, SEATH - 0.15), 1.5, 0, 4, 42),
  K(tSweet3 + 0.2, head(HERO_SEAT, SEATH - 0.12), 1.2, 2, 4, 40),
  // 1879: drift through the doorway to the coal tar
  K(t1879 + 0.3, tg(-0.6, 1.5, DOOR_Z - 0.3), 2.6, 30, 6, 46),
  K(tCoal, tg(0.8, 1.1, -1.9), 2.4, 20, 14, 46),
  K(tBlack, tg(BARREL.x, 0.85, BARREL.z), 1.3, 10, 30, 42),
  K(tGoo + 0.3, tg(BARREL.x, 0.85, BARREL.z), 1.05, 6, 34, 40),
  // he bursts through the door and runs to the desk
  K(L(5) + 0.1, tg(0.0, 1.4, DOOR_Z - 0.2), 2.8, 55, 6, 48),
  K(tLab + 0.2, tg(1.0, 1.4, -1.2), 3.0, 30, 8, 48),
  K(tTasting, tg(DESK.x - 0.1, 1.45, DESK.z - 0.3), 2.3, 8, 10, 46),
  K(tDesk + 0.3, tg(DESK.x - 0.1, 1.5, DESK.z - 0.4), 1.8, 4, 10, 44),
  // the chemists grin
  K(tChemists, tg(BENCH.x - 0.05, 1.6, BENCH.z - 0.4), 2.2, -18, 6, 44),
  K(tGrin + 0.2, tg(BENCH.x - 0.05, 1.7, BENCH.z - 0.5), 1.7, -16, 4, 42),
  K(tWhy + 0.2, tg(BENCH.x - 0.3, 1.7, BENCH.z - 0.5), 1.6, -12, 4, 42),
  K(tTongue, tg(DESK.x + 0.1, 1.45, DESK.z - 0.3), 2.0, -6, 8, 44),
  K(tPoison6 + 0.2, tg(DESK.x + 0.15, 1.42, DESK.z - 0.3), 1.75, -4, 8, 42),
  // bitter / burns / pure sugar
  K(L(7) + 0.1, head(HERO_LAB, 1.6), 1.9, 6, 6, 44),
  K(tBitter + 0.2, head(HERO_LAB, 1.65), 1.6, 4, 4, 42),
  K(tBurns + 0.2, head(HERO_LAB, 1.65), 1.55, -4, 4, 42),
  K(tBut7 + 0.1, head(HERO_LAB, 1.6), 1.7, 0, 6, 42),
  K(tSugar7 + 0.3, head(HERO_LAB, 1.55).add(V(0, 0, 0.1)), 1.5, 2, 8, 42),
  // the board
  K(L(8) + 0.2, BOARD.clone().add(V(0, -0.55, 0)), 2.9, -4, 2, 46),
  K(tZero + 0.2, BOARD.clone().add(V(0, -0.55, 0)), 2.75, -2, 2, 46),
  K(L(9) + 0.2, BOARD.clone().add(V(0, -0.55, 0)), 2.9, -2, 2, 46),
  K(tPasses + 0.4, BOARD.clone().add(V(0, -0.55, 0)), 2.75, 0, 2, 46),
  // saccharin, the patent, the money, the boss with nothing
  K(L(10) + 0.25, tg(DESK.x, 1.5, DESK.z - 0.3), 2.0, 8, 8, 44),
  K(tPatented + 0.1, tg(DESK.x - 0.05, 1.55, DESK.z - 0.3), 1.6, 6, 6, 42),
  K(tBoss1 + 0.1, tg(1.85, 1.5, -2.0), 3.2, 15, 8, 48),
  K(tRich + 0.2, tg(DESK.x - 0.2, 1.35, DESK.z), 2.6, 12, 14, 46),
  K(tBoss2 - 0.1, tg(BOSS_IN.x, 1.5, BOSS_IN.z), 2.2, 8, 4, 44),
  K(L(11) + 0.2, tg(BOSS_IN.x, 1.55, BOSS_IN.z), 1.95, 6, 4, 42),
]);
const takeD = makeRig([
  K(CUT, tg(40 + DT.x + 0.32, DTY + 0.1, DT.z + 0.12), 0.75, 8, 22, 40),
  K(tPink + 0.5, tg(40 + DT.x + 0.15, DTY + 0.3, DT.z), 1.4, 6, 14, 42),
  K(tStarted - 0.2, tg(40 + DT.x, 1.25, DT.z - 0.2), 2.2, 4, 10, 46),
  K(tSub, tg(40 + DT.x - 0.1, 1.3, DT.z - 0.2), 2.5, 2, 12, 46),
  K(DUR, tg(40 + DT.x - 0.1, 1.4, DT.z - 0.2), 2.8, 0, 12, 48),
]);
const mood = moodTrack([[0, "dinner"], [t1879, "dinner"], [tCoal, "lab"], [DUR + 1, "lab"]]);

// ================================================================== frame
function frameA(t) {
  [sparkle, sugarFx, gagFx, fireFx, steamFx, coinFx].forEach(hide);
  patent.visible = false; bags.forEach((b) => (b.visible = false)); chemGlow.visible = false;
  const fl = 0.92 + 0.08 * Math.sin(t * 11) * Math.sin(t * 6.3); lampLight.intensity = 2.2 * fl;
  // board states
  const bs = t < L(8) - 0.1 ? 0 : t < tSweeter ? 1 : t < tZero - 0.05 ? 2 : t < L(9) - 0.1 ? 3 : t < tTastes - 0.1 ? 4 : t < tPasses - 0.1 ? 5 : 6;
  redrawBoard(board, String(bs));
  if (t > tZero - 0.05 && t < tZero + 0.9) burst(sparkle, t, tZero - 0.05, BOARD.clone().add(V(0, -0.2, 0.15)), { life: 0.8, spread: 0.6, rise: 0.15, size: 0.07, op: 1, stagger: 0.25 });
  // coal tar bubbles + stink
  bubbles.forEach((b, k) => { const ph = (t * 0.9 + k * 0.37) % 1; const a = k * 2.4; b.position.set(BARREL.x + Math.cos(a) * 0.15 * (k % 3) / 2, 0.79, BARREL.z + Math.sin(a) * 0.15 * (k % 3) / 2); b.scale.setScalar(0.2 + 1.4 * Math.sin(PI * ph)); b.scale.y *= 0.6; });
  stink.forEach((s, k) => { const ph = (t * 0.45 + k * 0.33) % 1; s.position.set(BARREL.x - 0.15 + k * 0.15, 0.95 + ph * 0.7, BARREL.z + 0.05); s.material.opacity = 0.9 * Math.sin(PI * ph); });

  // ---------------------------------------------------------------- the hero
  bread.position.copy(BREAD_HOME); bread.rotation.set(0, 0.3, 0);
  JARS.forEach((j) => { j.g.position.copy(j.home); j.g.rotation.set(0, 0, 0); });
  redrawBoard(JARS[2].lbl, t > tSacc - 0.1 ? "sac" : "n");
  napkin.visible = t < tArrive + 1.5;
  if (t < tRun0) {
    const base = { ...SIT, lean: 0.12 };
    poseAt(hero, HERO_SEAT, 0, base);
    const m = mouthW(hero);
    let rh = [0.22, 0.85, 0.3], lh = [-0.22, 0.85, 0.3], f = { eyes: "squint", mouth: "smile", brow: 0 };
    if (t < tDinner) { const w = 0.02 * Math.sin(t * 30); rh = toL(hero, m.clone().add(V(0.02 + w, -0.02, 0.02))); f = { eyes: "closed", mouth: "tongue", brow: 0.3 }; }
    else if (t < tBread1 - 0.3) { rh = toL(hero, m.clone().add(V(0.1, 0.05, 0.22))); f = { eyes: "dot", mouth: "flat", brow: 0.1, look: { x: 0.3, y: 0.2 } }; }
    else if (t < L(2) + 0.1) { const bite = sstep(tBread1 - 0.3, tTasted - 0.05, t); const bp = new THREE.Vector3().lerpVectors(BREAD_HOME, m.clone().add(V(-0.02, -0.02, 0.06)), bite); bread.position.copy(bp); lh = toL(hero, bp.clone().add(V(-0.06, -0.02, 0))); rh = toL(hero, m.clone().add(V(0.12, -0.1, 0.22)));
      f = t > tCandy - 0.15 ? { eyes: "big", mouth: "o", brow: 1.0 } : { eyes: "dot", mouth: "teeth", brow: 0 }; }
    else { const bp = m.clone().add(V(-0.05, -0.2, 0.2)); bread.position.copy(bp); bread.rotation.set(0, 0.3, 0.4); lh = toL(hero, bp.clone().add(V(-0.06, -0.02, 0))); rh = toL(hero, bp.clone().add(V(0.08, 0.0, 0)));
      const talk = t > tSweet3 - 0.08 && t < tSweet3 + 0.35;
      f = t < L(3) ? { eyes: "dot", mouth: "flat", brow: 0, look: { x: 0, y: -0.4 } } : { eyes: "dot", mouth: talk ? "talkB" : "flat", brow: -0.2, look: { x: 0, y: -0.5 } }; }
    hero.pose(P({ ...base, rh, lh, nod: t > L(2) + 0.1 ? 0.12 : 0 }));
    face(hero, t, 0.3, f);
    if (t > tFingers2 - 0.2 && t < L(2)) { chemGlow.visible = true; chemGlow.position.copy(hero.handWorld("r")).add(V(0, 0.03, 0.04)); chemGlow.material.opacity = 0.75 + 0.2 * Math.sin(t * 9); chemGlow.scale.setScalar(0.24); }
    if (t > tCandy - 0.15 && t < tCandy + 1.0) burst(sparkle, t, tCandy - 0.15, m.clone().add(V(0, 0.1, 0.1)), { life: 0.8, spread: 0.35, rise: 0.25, size: 0.06, op: 1, stagger: 0.3 });
  } else if (t < tArrive) {
    const u = clamp((t - tRun0) / (tArrive - tRun0)), p = pathAt(RUN, easeIO(u)), p2 = pathAt(RUN, clamp(easeIO(u) + 0.02));
    poseAt(hero, p, facing(p, p2), {}); hero.pose({ ...walkPose(t * 15, 1.4), lean: 0.25 });
    face(hero, t, 0.3, { eyes: "big", mouth: "grin", brow: 0.8 });
    bread.position.copy(hero.handWorld("l")); bread.rotation.set(0, 0, 0.5);
  } else {
    poseAt(hero, HERO_LAB, 0, {});
    const m = mouthW(hero);
    const jw = (k) => JARS[k].home.clone().add(V(0, 0.22, 0));
    let rh = [0.25, 1.0, 0.3], lh = [-0.25, 1.0, 0.3], f = { eyes: "squint", mouth: "tongue", brow: -0.4 }, lean = 0.1, nod = 0;
    if (t < L(7)) {
      // frantic tasting: dip a finger in a jar, lick it, next jar
      const per = 0.55, ph = ((t - tArrive) / per) % 1, k = Math.floor((t - tArrive) / per) % 4;
      const jar = [0, 3, 5, 1][k], dip = jw(jar), lick = m.clone().add(V(0.03, -0.02, 0.02));
      const u = ph < 0.5 ? easeIO(ph / 0.5) : 1 - easeIO((ph - 0.5) / 0.5);
      rh = toL(hero, new THREE.Vector3().lerpVectors(lick, dip, 1 - u)); lh = [-0.28, 1.0, 0.32]; lean = 0.15 + 0.12 * (1 - u);
      f = u > 0.6 ? { eyes: "closed", mouth: "tongue", brow: 0.2 } : { eyes: "squint", mouth: "smile", brow: -0.3, look: { x: 0, y: -0.6 } };
      if (t > tTongue - 0.4 && t < L(7)) { const r = sstep(tTongue - 0.4, tPoison6, t); rh = toL(hero, new THREE.Vector3().lerpVectors(m.clone().add(V(0.15, -0.15, 0.25)), jw(4).add(V(0, 0.05, 0)), r)); f = { eyes: "big", mouth: "smile", brow: 0.6, look: { x: 0.4, y: -0.6 } }; lean = 0.15; }
    } else if (t < L(8)) {
      const step = (a, b, jar) => { const u = sstep(a, a + 0.3, t) * (1 - sstep(b - 0.25, b, t)); return { u, p: new THREE.Vector3().lerpVectors(jw(jar), m.clone().add(V(0.03, -0.02, 0.02)), u) }; };
      if (t < tAnother - 0.1) { const s = step(L(7) - 0.05, tAnother - 0.1, 0); rh = toL(hero, s.p); f = t > tBitter - 0.1 ? { eyes: "squint", mouth: "wavy", brow: -1.0, sweat: true } : { eyes: "closed", mouth: "tongue", brow: 0.3 }; if (t > tBitter - 0.1) { nod = -0.1; burst(gagFx, t, tBitter - 0.1, m.clone().add(V(0, 0.05, 0.1)), { life: 0.7, spread: 0.25, rise: 0.25, size: 0.16, op: 0.8, stagger: 0.4 }); } }
      else if (t < tBut7 - 0.1) { const s = step(tAnother - 0.1, tBut7 - 0.1, 5); rh = toL(hero, s.p); f = t > tBurns - 0.08 ? { eyes: "wide", mouth: "shout", brow: 1.0, sweat: true, blush: true } : { eyes: "closed", mouth: "tongue", brow: 0.3 };
        if (t > tBurns - 0.08) { burst(fireFx, t, tBurns - 0.08, m.clone().add(V(0, 0, 0.12)), { life: 0.45, spread: 0.12, rise: 0.05, size: 0.14, op: 1, stagger: 0.5, flatZ: 1 }); burst(steamFx, t, tBurns, hero.headG.localToWorld(V(0, 0.2, 0)), { life: 0.8, spread: 0.4, rise: 0.4, size: 0.14, op: 0.7, stagger: 0.4 }); } }
      else { const s = step(tBut7 - 0.1, L(8) + 3, 2); const hold = sstep(tPure - 0.4, tPure, t); rh = toL(hero, s.p); f = t > tSugar7 - 0.15 ? { eyes: "happy", mouth: "grin", brow: 0.9 } : { eyes: "closed", mouth: "tongue", brow: 0.4 };
        if (t > tPure - 0.4) { JARS[2].g.position.copy(new THREE.Vector3().lerpVectors(JARS[2].home, m.clone().add(V(-0.12, -0.3, 0.15)), hold)); lh = toL(hero, JARS[2].g.position.clone().add(V(-0.06, 0.1, 0))); burst(sugarFx, t, tPure - 0.4, JARS[2].g.position.clone().add(V(0, 0.2, 0)), { life: 0.9, spread: 0.3, rise: 0.4, size: 0.07, op: 1, stagger: 0.25 }); } }
    } else if (t < L(10)) {
      JARS[2].g.position.copy(m.clone().add(V(-0.12, -0.3, 0.15))); lh = toL(hero, JARS[2].g.position.clone().add(V(-0.06, 0.1, 0))); rh = [0.3, 1.5, 0.25]; f = { eyes: "happy", mouth: "grin", brow: 0.7 };
    } else {
      // names it, holds up the patent, the money drops, smug at the boss
      JARS[2].g.position.copy(JARS[2].home);
      if (t > tPatented - 0.15) { const pp = showPop(patent, t, tPatented - 0.15, 1); patent.position.copy(hero.root.localToWorld(V(0, 1.42, 0.42))); patent.rotation.set(-0.1, 0, 0); rh = toL(hero, patent.position.clone().add(V(0.22, -0.1, 0))); lh = toL(hero, patent.position.clone().add(V(-0.22, -0.1, 0))); }
      else { rh = toL(hero, JARS[2].home.clone().add(V(0.06, 0.2, 0.04))); lh = [-0.25, 1.0, 0.3]; }
      f = t > tBoss2 - 0.3 ? { eyes: "smug", mouth: "smirk", brow: 0.5, look: { x: 0.5, y: 0 } } : t > tPatented ? { eyes: "happy", mouth: "grin", brow: 0.6 } : { eyes: "dot", mouth: "smile", brow: 0.3 };
      if (t > tRich - 0.4) bags.forEach((b, k) => { b.visible = true; const t0 = tRich - 0.4 + k * 0.12, fu = clamp((t - t0) / 0.35); const y = DY + (1 - fu * fu) * 1.2; const bo = fu >= 1 ? 0.04 * Math.exp(-(t - t0 - 0.35) * 8) * Math.abs(Math.sin((t - t0) * 20)) : 0; b.position.set(DESK.x + 0.15 + k * 0.22, y + bo, DESK.z - 0.05); b.visible = t > t0; });
      if (t > tRich - 0.1 && t < tRich + 1.2) burst(coinFx, t, tRich - 0.1, V(DESK.x + 0.35, DY + 0.25, DESK.z), { life: 0.8, spread: 0.45, rise: 0.4, size: 0.07, op: 1, stagger: 0.3 });
    }
    hero.pose(P({ rh, lh, lean, nod })); face(hero, t, 0.3, f);
  }

  // ---------------------------------------------------------------- the dinner guests
  const froze = t > tFroze - 0.1;
  fork.visible = true;
  { const base = { ...SIT, lean: 0.1 };
    poseAt(lady, LADY_SEAT, 0.65, base);
    const fk = lady.root.localToWorld(V(0.2, 1.0, 0.35));
    const shout = t > tYou - 0.1 && t < tHands + 0.4;
    lady.pose(P({ ...base, rh: froze ? (shout ? [0.25, 1.35, 0.35] : [0.2, 1.05, 0.32]) : [0.2, 0.95, 0.35], lh: shout ? toL(lady, hero.headG.getWorldPosition(new THREE.Vector3()).lerp(lady.root.position.clone().add(V(0, 1.3, 0)), 0.55)) : [-0.2, 0.9, 0.3], lean: shout ? 0.2 : 0.08 }));
    face(lady, t, 0.6, shout ? { eyes: "wide", mouth: Math.floor(t * 9) % 2 ? "shout" : "teeth", brow: -1.0 } : froze ? { eyes: "wide", mouth: "o", brow: 1.0 } : { eyes: "dot", mouth: "smile", brow: 0.2 });
    // her fork drops when everyone freezes
    if (!froze) { fork.position.copy(lady.handWorld("r")); fork.rotation.set(-0.6, 0.4, 0); }
    else { const fu = clamp((t - (tFroze - 0.1)) / 0.3); fork.position.copy(lady.root.localToWorld(V(0.2, lerp(0.95, TY + 0.01 - 0, fu), 0.38))); fork.position.y = lerp(fork.position.y, TY + 0.012, fu); fork.rotation.set(-PI / 2 * fu, 0.4, 0.3 * fu); }
  }
  { const base = { ...SIT, lean: 0.1 };
    poseAt(guest, GUEST_SEAT, -0.65, base);
    const cupT = !froze;
    guest.pose(P({ ...base, rh: froze ? [0.22, 1.25, 0.32] : [0.2, 0.92, 0.35], lh: froze ? [-0.22, 1.25, 0.32] : [-0.2, 0.9, 0.3] }));
    face(guest, t, 0.9, froze ? { eyes: "wide", mouth: "o", brow: 1.0, sweat: t > tYou } : { eyes: "happy", mouth: "smile", brow: 0.3 });
  }

  // ---------------------------------------------------------------- the chemists with popcorn and a stopwatch
  { const laugh = Math.abs(Math.sin(t * 10));
    const grin = t > tGrin - 0.2;
    poseAt(chemA, CHEM_A, -0.45, {});
    const pc = chemA.root.localToWorld(V(-0.15, 1.05, 0.3)); popcorn.position.copy(pc).add(V(0, -0.08, 0));
    const eat = Math.max(0, Math.sin(t * 5.5)); const mm = mouthW(chemA);
    chemA.pose(P({ lh: toL(chemA, pc), rh: toL(chemA, new THREE.Vector3().lerpVectors(pc.clone().add(V(0.05, 0.12, 0)), mm, eat)), lean: grin ? -0.05 - 0.04 * laugh : 0 }));
    face(chemA, t, 0.4, grin ? { eyes: "happy", mouth: eat > 0.7 ? "talkB" : "grin", brow: 0.5 } : { eyes: "smug", mouth: "smirk", brow: 0.3 });
    poseAt(chemB, CHEM_B, -0.6, {});
    const wp = chemB.root.localToWorld(V(0.18, 1.45, 0.34)); watch.position.copy(wp); watch.rotation.set(0, -0.6, 0);
    chemB.pose(P({ rh: toL(chemB, wp.clone().add(V(0, -0.04, -0.02))), lh: [-0.25, 1.0, 0.25], lean: grin ? -0.08 - 0.05 * laugh : 0 }));
    face(chemB, t, 0.7, grin ? { eyes: "smug", mouth: Math.floor(t * 8) % 2 ? "grin" : "smirk", brow: 0.6 } : { eyes: "smug", mouth: "smirk", brow: 0.3 });
  }

  // ---------------------------------------------------------------- the boss: walks in, gets nothing
  { const t0 = tWithout - 0.6, u = clamp((t - t0) / 1.0);
    const p = new THREE.Vector3().lerpVectors(V(-0.6, 0, DOOR_Z), BOSS_IN, easeOut(u));
    const nothing = t > tNothing - 0.25;
    poseAt(boss, p, u < 1 ? facing(V(-0.6, 0, DOOR_Z), BOSS_IN) : nothing ? 0.15 : facing(BOSS_IN, HERO_LAB) + 0.5, {});
    if (u < 1) boss.pose(walkPose(t * 9, 1));
    else boss.pose(P(nothing ? { rh: [0.32, 0.95, 0.18], lh: [-0.32, 0.95, 0.18], nod: 0.15 } : t > tRich ? { rh: [0.25, 1.0, 0.3], lh: [-0.25, 1.0, 0.3] } : { rh: [0.3, 1.35, 0.3], lh: [-0.25, 1.0, 0.25] }));
    pockets.forEach((pk) => { pk.visible = nothing; }); boss.root.visible = t > t0;
    face(boss, t, 0.5, nothing ? { eyes: "dot", mouth: "flat", brow: -0.4, sweat: true } : t > tRich - 0.2 ? { eyes: "wide", mouth: "o", brow: 1.0 } : { eyes: "squint", mouth: "frown", brow: -0.6 });
  }

  const c0 = take(t);
  let c = { pos: c0.pos, look: c0.look, fov: c0.fov };
  [[tLicked, 0.06], [tChem, 0.06], [tCandy, 0.08], [tFroze, 0.08], [tPoison2, 0.08], [tGoo, 0.06], [tLab, 0.06], [tGrin, 0.06], [tBitter, 0.08], [tBurns, 0.1], [tSugar7, 0.1], [tPatented, 0.06], [tRich, 0.08], [tNothing, 0.06]].forEach(([tp, a]) => (c = pulse(c, t, tp - 0.04, a)));
  return { ...c, mood: mood(t), center: V(0, 0, -1.2), shadow: 9 };
}

function frameD(t) {
  hide(subFx); hide(dSparkle); subSign.visible = false; subDome.position.y = 0.05;
  poseAt(heroD, V(DT.x - 0.05, 0, DT.z - 0.62), 0, { ...SIT, hipY: 0.52 });
  const m = mouthW(heroD);
  const cup = coffee.position.clone().add(diner.position);
  const pour = sstep(tStarted - 0.3, tStarted + 0.1, t) * (1 - sstep(tDirty - 0.2, tDirty + 0.1, t));
  const reach = sstep(tSub - 0.35, tSub - 0.03, t), press = t > tSub ? Math.max(0, 1 - (t - tSub) / 0.25) : 0;
  const pk0 = packetBox.position.clone().add(diner.position).add(V(0, 0.14, 0)), pk1 = cup.clone().add(V(0.03, 0.2, 0));
  const grab = sstep(tPink - 0.1, tPink + 0.4, t);
  const pp = t < tStarted - 0.3 ? new THREE.Vector3().lerpVectors(pk0, heroD.root.localToWorld(V(0.2, 1.05, 0.35)), grab) : new THREE.Vector3().lerpVectors(heroD.root.localToWorld(V(0.2, 1.05, 0.35)), pk1, pour);
  packet.position.copy(pp).sub(diner.position); packet.rotation.set(0, 0, 1.6 * pour);
  const bw = subBtn.position.clone().add(diner.position).add(V(0, 0.12 - 0.04 * press, 0)); subDome.position.y = 0.05 - 0.035 * press;
  heroD.pose(P({ ...SIT, hipY: 0.52, rh: toL(heroD, pp.clone().add(V(0.02, 0, 0))), lh: reach > 0 ? new THREE.Vector3(-0.25, 0.95, 0.35).lerp(new THREE.Vector3(...toL(heroD, bw)), reach).toArray() : [-0.25, 0.95, 0.35], lean: 0.1 + 0.15 * reach }));
  face(heroD, t, 0.3, t > tSub ? { eyes: "happy", mouth: "grin", brow: 0.6 } : t > tDirty - 0.3 ? { eyes: "wink", mouth: "grin", brow: 0.5 } : { eyes: "happy", mouth: "smile", brow: 0.4 });
  if (pour > 0.5 && t < tDirty) burst(dSparkle, t, tStarted, pk1.clone().sub(diner.position).add(V(0, -0.05, 0)), { life: 0.5, spread: 0.06, rise: -0.15, size: 0.03, op: 1, stagger: 0.4 });
  if (t > tSub) burst(subFx, t, tSub, subBtn.position.clone().add(V(0, 0.15, 0)), { life: 0.9, spread: 0.6, rise: 0.7, size: 0.08, op: 1, stagger: 0.3 });
  const c0 = takeD(t);
  showPop(subSign, t, tSub + 0.05, 0.5); subSign.position.set(c0.look.x - 40, c0.look.y + 0.85, c0.look.z + 0.3); subSign.lookAt(c0.pos.clone().sub(diner.position).add(diner.position));
  let c = { pos: c0.pos, look: c0.look, fov: c0.fov };
  [[tPink, 0.06], [tSub, 0.08]].forEach(([tp, a]) => (c = pulse(c, t, tp - 0.04, a)));
  return { ...c, mood: "diner", center: V(40, 0, -1.2), shadow: 6 };
}

// ================================================================== thumbnail (?thumb)
const THUMB = new URLSearchParams(location.search).has("thumb");
function thumbText() {
  const g = octx; g.save(); g.textAlign = "center"; g.lineJoin = "round";
  const line = (txt, y, size, fill, stroke = "#14110f", sw = 0.2, rot = 0) => { g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, sans-serif`; g.lineWidth = size * sw; g.strokeStyle = stroke; g.strokeText(txt, 0, 0); g.fillStyle = fill; g.fillText(txt, 0, 0); g.restore(); };
  line("HE LICKED", H * 0.09, 120, "#ffffff");
  line("LAB CHEMICALS…", H * 0.155, 104, "#b8ff4a");
  line("AND FOUND SUGAR 🤢", H * 0.23, 88, "#ff7ab0", "#14110f", 0.2, -0.04);
  g.restore();
}
const thumbSeg = { t0: -1, t1: 1e9, show: [set], flash: 0, push: 0, hand: 0, setup: (t) => { const c = frameA(tBurns + 0.15); return { ...c, ...FR(head(HERO_LAB, 1.95), 2.5, 4, -2, 46) }; } };

installFrames({
  segments: THUMB ? [thumbSeg] : [
    { t0: -1, t1: CUT + 0.35, show: [set], setup: (t) => frameA(t), push: 0 },
    { t0: CUT, t1: DUR + 1, show: [diner], setup: (t) => frameD(t), push: 0, flash: 0.35 },
  ],
  allSets: [set, diner], flash: true, post: THUMB ? thumbText : null,
  warm: THUMB || new URLSearchParams(location.search).has("nowarm") ? [] : [0.3, 2.5, 4.5, 7, 9.5, 11.5, 14, 16.5, 18.5, 20.5, 23, 25.5, 27.5, 29.5, 31.5, 34, 36.5, 39, 41.5, 44, 46.5, 48.5],
});
