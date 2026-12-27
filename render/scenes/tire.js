// "Why Tires Exist" Short (Charles Goodyear, 1839: rubber + sulfur dropped on a hot stove = vulcanized rubber).
// One place: Charles's freezing Woburn kitchen in winter (the cast-iron stove, a pot of rubber goo, a sulfur jar,
// a snow bucket, his failed rubber goods on the wall, the slate where he works it out, the front door with the debt
// collector banging on it) and, through the big side window, the snowy street with the general store across it,
// where the shop owner in a shiny rubber coat gloats under "RUBBER IS DEAD, CHARLIE".
// The user wants very few cuts: the whole video is ONE moving camera take.
import {
  THREE, W, H, DUR, clamp, lerp, sstep, easeIO, easeOut, V, mulberry, popIn, wt, LS, LE,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS, HEAD_R,
  makeStick, blinkAt, signText, makeBoard, redrawBoard, glowSprite, makePuffs, burst,
  P, walkPose, cam, makeRig, installFrames, octx, moodTrack,
} from "../lib/core.js";

const PI = Math.PI;

// ================================================================== moods
Object.assign(MOODS, {
  kitchen: { top: 0x8aa6c8, bot: 0xdfe8f0, sun: 0xe8f0ff, sunI: 1.9, sunDir: [12, 9, 3], hemiS: 0xdce6f4, hemiG: 0x4a3a30, hemiI: 1.0, fog: 0xc8d4e2, fogN: 22, fogF: 80, exp: 1.08, sunSky: [1, 0.35, 0.2], stars: 0 },
  smoke: { top: 0x6a7488, bot: 0xb8bcc4, sun: 0xffd8b0, sunI: 1.3, sunDir: [12, 9, 3], hemiS: 0xffc898, hemiG: 0x3a2a1e, hemiI: 0.8, fog: 0x7a6a5a, fogN: 10, fogF: 50, exp: 1.02, sunSky: [1, 0.35, 0.2], stars: 0 },
  win: { top: 0x7aa6e0, bot: 0xf0f4ff, sun: 0xfff4e0, sunI: 2.1, sunDir: [12, 9, 3], hemiS: 0xf0ecf0, hemiG: 0x5a4030, hemiI: 1.1, fog: 0xd8e2f0, fogN: 24, fogF: 90, exp: 1.12, sunSky: [1, 0.35, 0.2], stars: 0 },
});

// ================================================================== textures + materials
const T = {};
T.planks = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#7a5232"; g.fillRect(0, 0, w, h); for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#6e4a2c" : "#84593a"; g.fillRect(0, k * 32, w, 30); g.fillStyle = "#3a2414"; g.fillRect(0, k * 32 + 30, w, 2); } speckle(g, w, h, 300, ["#5a3a22", "#94683f"], 1, 2, 0.4); }, [6, 6]);
T.wall = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#a8988a"; g.fillRect(0, 0, w, h); for (let k = 0; k < 8; k++) { g.fillStyle = "rgba(40,30,24,0.35)"; g.fillRect(0, k * 32 + 29, w, 3); } speckle(g, w, h, 400, ["#988878", "#b8a898"], 1, 2, 0.4); }, [4, 2]);
T.snow = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#eef4ff"; g.fillRect(0, 0, w, h); speckle(g, w, h, 400, ["#d6e2f6", "#ffffff"], 1, 4, 0.6); }, [40, 40]);
T.road = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#c8ccd4"; g.fillRect(0, 0, w, h); speckle(g, w, h, 500, ["#b0b4bc", "#dde0e6", "#a89c8c"], 1, 3, 0.6); }, [2, 20]);
T.clap = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#b8443a"; g.fillRect(0, 0, w, h); for (let k = 0; k < 10; k++) { g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(0, k * 26 + 23, w, 3); } }, [3, 2]);
T.frost = canvasTex(512, 512, (g, w, h) => { g.clearRect(0, 0, w, h); const gr = g.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.72); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(1, "rgba(235,245,255,0.9)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = mulberry(4); g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = 2; for (let k = 0; k < 90; k++) { const a = r() * 7, x = w / 2 + Math.cos(a) * w * (0.36 + r() * 0.2), y = h / 2 + Math.sin(a) * h * (0.36 + r() * 0.2); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 40, y + (r() - 0.5) * 40); g.stroke(); } });
T.cracks = canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = "#e8f0ff"; g.lineWidth = 3; const r = mulberry(8); for (let k = 0; k < 9; k++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += (r() - 0.5) * 70; y += (r() - 0.3) * 50; g.lineTo(x, y); } g.stroke(); } });
const MAT = {
  planks: new THREE.MeshStandardMaterial({ map: T.planks, roughness: 0.8 }),
  wall: new THREE.MeshStandardMaterial({ map: T.wall, roughness: 0.85 }),
  iron: M.std(0x2a2828, { roughness: 0.6, metalness: 0.3 }),
  ironHi: M.std(0x3a3636, { roughness: 0.35, metalness: 0.7 }),
  wood: M.std(0x6a4426, { roughness: 0.7 }),
  dark: M.std(0x1a1a1e, { roughness: 0.4 }),
  snow: new THREE.MeshStandardMaterial({ map: T.snow, roughness: 0.95 }),
  snowW: M.std(0xf4f8ff, { roughness: 0.9 }),
  brass: M.std(0xd8a84a, { roughness: 0.25, metalness: 0.9 }),
  tin: M.std(0xb8bcc2, { roughness: 0.3, metalness: 0.8 }),
  sulfur: M.std(0xf2d42a, { roughness: 0.8, emissive: 0x6a5000, emissiveIntensity: 0.2 }),
  rubberOld: M.std(0x3a2a1e, { roughness: 0.25, metalness: 0.05 }),
  coat: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.12, metalness: 0.15 }),
  tire: M.std(0x161616, { roughness: 0.6 }),
};

// ================================================================== shared helpers
const own = (ch, parent) => { scene.remove(ch.root); parent.add(ch.root); return ch; };
const adopt = (pool, parent) => pool.forEach((p) => { scene.remove(p.s); parent.add(p.s); });
const hide = (pool) => pool.forEach((p) => (p.s.visible = false));
const face = (ch, t, seed, f) => ch.setFace(Object.assign({}, f, blinkAt(t, seed) && !f.eyes ? { eyes: "closed" } : {}), f.look || { x: 0, y: 0 });
const FR = (tg, d, az, el, fov = 46) => { const a = az * PI / 180, e = el * PI / 180; return cam(tg.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d)), tg.clone(), fov); };
const K = (t, tgt, d, az, el, fov = 46) => ({ t, c: FR(tgt, d * 1.2, az, el, fov) });
const KP = (t, pos, look, fov = 46) => ({ t, c: cam(pos, look, fov) });
function pulse(c, t, tp, a, dur = 0.45) { const u = (t - tp) / dur; if (u > 0 && u < 1) { const k = u < 0.2 ? easeOut(u / 0.2) : 1 - easeIO((u - 0.2) / 0.8); c.fov *= 1 - a * k; } return c; }
function shake(c, t, t0, amt = 0.04, dur = 0.35) { const u = (t - t0) / dur; if (u > 0 && u < 1) { const k = amt * (1 - u); c.pos = c.pos.clone().add(V(Math.sin(t * 90) * k, Math.cos(t * 77) * k, 0)); } return c; }
function poseAt(ch, pos, ry, base) { ch.root.visible = true; ch.root.position.copy(pos); ch.root.rotation.set(0, ry, 0); ch.root.updateMatrixWorld(true); ch.pose(P(base)); }
const facing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const tg = (x, y, z) => V(x, y, z);
const toL = (ch, w) => { const v = ch.root.worldToLocal(w.clone()); return [v.x, v.y, v.z]; };
function showPop(b, t, t0, s = 1) { const p = popIn(t, t0, 0.3); b.visible = p > 0.01; b.scale.setScalar(Math.max(0.01, p) * s); return p; }
function makeSnow(parent, n, spanX, spanZ, h, seed = 5) { const r = mulberry(seed); const arr = []; for (let k = 0; k < n; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glowWhite, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0.85 })); s.userData = { x: (r() - 0.5) * spanX, z: (r() - 0.5) * spanZ, y0: r() * h, sp: 0.5 + r() * 0.6, ph: r() * 6 }; s.scale.setScalar(0.05 + r() * 0.07); parent.add(s); arr.push(s); } return arr; }
function snowfall(arr, t, o) { arr.forEach((s) => { const d = s.userData; s.visible = true; s.position.set(o.x + d.x + 0.3 * Math.sin(t * 0.8 + d.ph) + (o.wind || 0) * ((t * d.sp * 2 + d.ph) % 4), o.y + (((d.y0 - t * d.sp * (o.speed || 1)) % o.h) + o.h) % o.h, o.z + d.z); }); }
function scarf(ch, col) { const m = M.std(col, { roughness: 0.9 }); const s = mesh(new THREE.TorusGeometry(0.15, 0.055, 10, 28), m); s.rotation.x = PI / 2; s.position.y = 0.78; ch.torso.add(s); const tail = box(0.08, 0.3, 0.03, m, 0.08, 0.6, 0.19, ch.torso); tail.rotation.z = 0.15; return s; }

// ================================================================== the kitchen
const set = new THREE.Group(); scene.add(set);
const BACK = -3.0, LEFT = -3.0, RIGHT = 3.0;
const WIN = { z0: -1.9, z1: 0.3, y0: 0.85, y1: 2.45 }, WIN_C = V(RIGHT, 1.65, -0.8);
{
  const fl = mesh(new THREE.PlaneGeometry(6, 6.5), MAT.planks, false, true); fl.rotation.x = -PI / 2; fl.position.set(0, 0, 0.25); set.add(fl);
  const bw = mesh(new THREE.PlaneGeometry(6, 3.2), MAT.wall, false, true); bw.position.set(0, 1.6, BACK); set.add(bw);
  const lp = (z0, z1, y0, y1) => { const m = mesh(new THREE.PlaneGeometry(z1 - z0, y1 - y0), MAT.wall, false, true); m.rotation.y = PI / 2; m.position.set(LEFT, (y0 + y1) / 2, (z0 + z1) / 2); set.add(m); const o = mesh(new THREE.PlaneGeometry(z1 - z0, y1 - y0), new THREE.MeshStandardMaterial({ map: T.clap, roughness: 0.8 }), false, true); o.rotation.y = -PI / 2; o.position.set(LEFT - 0.1, (y0 + y1) / 2, (z0 + z1) / 2); set.add(o); };
  { const d0 = -0.7 - 0.5, d1 = -0.7 + 0.5, w0 = -0.7 + 0.95, w1 = -0.7 + 1.55; lp(BACK, d0, 0, 3.2); lp(d0, d1, 2.15, 3.2); lp(d1, w0, 0, 3.2); lp(w0, w1, 0, 1.35); lp(w0, w1, 2.05, 3.2); lp(w1, 3.5, 0, 3.2); }
  const gL = mesh(new THREE.PlaneGeometry(20, 30), MAT.snow, false, true); gL.rotation.x = -PI / 2; gL.position.set(LEFT - 10.05, -0.005, 0); set.add(gL);
  for (let k = 0; k < 5; k++) { const tr = new THREE.Group(); tr.position.set(LEFT - 4 - (k % 2) * 3, 0, -4 + k * 2.6); set.add(tr); cyl(0.1, 0.14, 1.2, M.std(0x4a3020), 0, 0.6, 0, tr, 8); for (let j = 0; j < 3; j++) { const c = mesh(new THREE.ConeGeometry(0.9 - j * 0.22, 1.1, 14), M.std(0x2a5a3a, { roughness: 0.9 })); c.position.y = 1.4 + j * 0.6; tr.add(c); const sc = mesh(new THREE.ConeGeometry(0.7 - j * 0.2, 0.4, 14), MAT.snowW); sc.position.y = 1.75 + j * 0.6; tr.add(sc); } }
  // right wall with a big window hole (four pieces), double-sided so the outside looks like a red clapboard house
  const ext = new THREE.MeshStandardMaterial({ map: T.clap, roughness: 0.8 });
  const piece = (z0, z1, y0, y1) => { const w = z1 - z0, h = y1 - y0; const g = new THREE.Group(); g.position.set(RIGHT, (y0 + y1) / 2, (z0 + z1) / 2); set.add(g); const a = mesh(new THREE.PlaneGeometry(w, h), MAT.wall, false, true); a.rotation.y = -PI / 2; g.add(a); const b = mesh(new THREE.PlaneGeometry(w, h), ext, false, true); b.rotation.y = PI / 2; b.position.x = 0.12; g.add(b); };
  piece(BACK, WIN.z0, 0, 3.2); piece(WIN.z1, 3.5, 0, 3.2); piece(WIN.z0, WIN.z1, 0, WIN.y0); piece(WIN.z0, WIN.z1, WIN.y1, 3.2);
  // window frame + mullions + frost
  const fm = MAT.wood;
  box(0.16, 0.08, WIN.z1 - WIN.z0 + 0.16, fm, RIGHT, WIN.y0 - 0.02, (WIN.z0 + WIN.z1) / 2, set); box(0.16, 0.08, WIN.z1 - WIN.z0 + 0.16, fm, RIGHT, WIN.y1 + 0.02, (WIN.z0 + WIN.z1) / 2, set);
  box(0.16, WIN.y1 - WIN.y0, 0.08, fm, RIGHT, (WIN.y0 + WIN.y1) / 2, WIN.z0 - 0.02, set); box(0.16, WIN.y1 - WIN.y0, 0.08, fm, RIGHT, (WIN.y0 + WIN.y1) / 2, WIN.z1 + 0.02, set);
  const sill = box(0.4, 0.05, WIN.z1 - WIN.z0 + 0.2, fm, RIGHT - 0.12, WIN.y0 - 0.06, (WIN.z0 + WIN.z1) / 2, set); withOutline(sill, 0.004);
  for (const z of [WIN.z0 + 0.55, (WIN.z0 + WIN.z1) / 2 + 0.55]) {} // (mullions removed: the camera flies through this window)
  for (const s of [0, 1]) { const f = mesh(new THREE.PlaneGeometry(0.5, WIN.y1 - WIN.y0), new THREE.MeshBasicMaterial({ map: T.frost, transparent: true, depthWrite: false, side: THREE.DoubleSide })); f.rotation.y = -PI / 2; f.position.set(RIGHT - 0.03, (WIN.y0 + WIN.y1) / 2, s ? WIN.z1 - 0.25 : WIN.z0 + 0.25); set.add(f); }
  const snowSill = mesh(new THREE.BoxGeometry(0.3, 0.07, WIN.z1 - WIN.z0), MAT.snowW); snowSill.position.set(RIGHT + 0.2, WIN.y0 + 0.0, (WIN.z0 + WIN.z1) / 2); set.add(snowSill);
  const ceil = mesh(new THREE.PlaneGeometry(6, 6.5), M.std(0x4a3220, { roughness: 0.9 }), false, false); ceil.rotation.x = PI / 2; ceil.position.set(0, 3.2, 0.25); set.add(ceil);
  for (let k = 0; k < 5; k++) box(0.14, 0.16, 6.5, MAT.wood, -2.4 + k * 1.2, 3.1, 0.25, set);
}
// the cast-iron stove + pipe + firebox glow
const STOVE = V(-0.6, 0, -2.45), STOVE_TOP = 0.86;
const fireGlow = glowSprite(0xff7a2a, 1.4, TEX.glowWarm, set);
const stoveLight = new THREE.PointLight(0xff8a3a, 3.5, 4.5, 1.6); set.add(stoveLight);
const plateGlow = glowSprite(0xff4a1a, 0.28, TEX.glowWarm, set);
const crustLight = new THREE.PointLight(0xfff0d8, 0, 3, 1.5); set.add(crustLight);
{
  const g = new THREE.Group(); g.position.copy(STOVE); set.add(g);
  const body = box(1.0, 0.62, 0.62, MAT.iron, 0, 0.18 + 0.31, 0, g); withOutline(body, 0.006);
  const top = box(1.08, 0.06, 0.7, MAT.ironHi, 0, STOVE_TOP - 0.03, 0, g); withOutline(top, 0.005);
  for (const [x, z] of [[-0.42, -0.24], [0.42, -0.24], [-0.42, 0.24], [0.42, 0.24]]) { const l = cyl(0.04, 0.03, 0.18, MAT.iron, x, 0.09, z, g, 10); }
  for (const x of [-0.24, 0.24]) { const p = cyl(0.17, 0.17, 0.015, MAT.ironHi, x, STOVE_TOP + 0.008, 0.02, g, 32); }
  const door = box(0.42, 0.3, 0.03, MAT.ironHi, -0.1, 0.46, 0.32, g); withOutline(door, 0.004);
  const grate = mesh(new THREE.PlaneGeometry(0.32, 0.2), new THREE.MeshBasicMaterial({ color: 0xff8a2a })); grate.position.set(-0.1, 0.46, 0.337); g.add(grate);
  for (let k = 0; k < 5; k++) box(0.012, 0.2, 0.01, MAT.iron, -0.24 + k * 0.07, 0.46, 0.34, g);
  const pipe = cyl(0.08, 0.08, 2.4, MAT.iron, 0.3, STOVE_TOP + 1.2, -0.15, g, 20); withOutline(pipe, 0.004);
  const kettle = new THREE.Group(); kettle.position.set(0.24, STOVE_TOP + 0.02, 0.02); g.add(kettle);
}
fireGlow.position.copy(STOVE).add(V(-0.1, 0.46, 0.45)); fireGlow.material.opacity = 0.7;
stoveLight.position.copy(STOVE).add(V(0, 0.9, 0.7));
// the rubber pot (on the right plate), stirring stick, sulfur jar
const PLATE_L = STOVE.clone().add(V(0.24, STOVE_TOP + 0.02, 0.02));   // where the goo lands
const pot = new THREE.Group(); pot.position.copy(STOVE).add(V(-0.24, STOVE_TOP + 0.015, 0.02));
const POT_HOME = pot.position.clone(); set.add(pot);
{ const b = cyl(0.13, 0.11, 0.16, MAT.iron, 0, 0.08, 0, pot, 28); withOutline(b, 0.004); const goo = cyl(0.12, 0.12, 0.01, M.std(0xc8a060, { roughness: 0.2 }), 0, 0.14, 0, pot, 28); const h = box(0.18, 0.02, 0.02, MAT.iron, 0.2, 0.13, 0, pot); }
const stick = cyl(0.012, 0.012, 0.42, MAT.wood, 0, 0, 0, set, 8);
const jar = new THREE.Group(); set.add(jar);
{ const j = cyl(0.06, 0.06, 0.15, new THREE.MeshStandardMaterial({ color: 0xe8f0e0, roughness: 0.05, transparent: true, opacity: 0.45 }), 0, 0.075, 0, jar, 20); const s = cyl(0.055, 0.055, 0.1, MAT.sulfur, 0, 0.055, 0, jar, 20); const l = makeBoard(0.1, 0.05, (g, w, h) => { g.fillStyle = "#fff4d8"; g.fillRect(0, 0, w, h); signText(g, "SULFUR", w / 2, h / 2 + 3, h * 0.5, "#8a2a1a", null); }, { frame: false, glow: 0.5, parent: jar, res: 0.25 }); l.position.set(0, 0.08, 0.062 - 0.032); }
const JAR_HOME = STOVE.clone().add(V(0.62, 0.0, 0.28));
// the goo blob on the left plate -> crust (two hinged halves so the edge can bend)
const gooMat = new THREE.MeshStandardMaterial({ color: 0xc8a060, roughness: 0.18, metalness: 0.02 });
const goo = mesh(new THREE.SphereGeometry(0.1, 32, 20), gooMat); set.add(goo);
const crust = new THREE.Group(); set.add(crust);
const crustMat = new THREE.MeshStandardMaterial({ color: 0x2e241c, roughness: 0.9 });
const edgeMat = new THREE.MeshStandardMaterial({ color: 0xb8783a, roughness: 0.4, emissive: 0x3a1a00, emissiveIntensity: 0.3 });
const halfA = new THREE.Group(), halfB = new THREE.Group(); crust.add(halfA, halfB);
for (const [g, th] of [[halfA, 0], [halfB, PI]]) {
  const d = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.024, 32, 1, false, th, PI), crustMat); g.add(d);
  const e = mesh(new THREE.TorusGeometry(0.12, 0.014, 8, 24, PI), edgeMat); e.rotation.x = PI / 2; e.rotation.z = th - PI / 2 + PI / 2; g.add(e);
  const r = mulberry(th ? 3 : 5); for (let k = 0; k < 7; k++) { const a = th + 0.2 + r() * (PI - 0.4), rr = r() * 0.09; const b = mesh(new THREE.SphereGeometry(0.012 + r() * 0.01, 8, 6), crustMat); b.position.set(Math.sin(a) * rr, 0.013, Math.cos(a) * rr); g.add(b); }
}
withOutline(halfA.children[0], 0.003); withOutline(halfB.children[0], 0.003);
// snow bucket beside him
const BUCKET = V(0.95, 0, -1.55);
{ const b = cyl(0.2, 0.16, 0.36, MAT.wood, BUCKET.x, 0.18, BUCKET.z, set, 24); withOutline(b, 0.004); for (const y of [0.06, 0.3]) cyl(0.205, 0.205, 0.025, MAT.tin, BUCKET.x, y, BUCKET.z, set, 24); const s = mesh(new THREE.SphereGeometry(0.19, 24, 12, 0, PI * 2, 0, PI / 2), MAT.snowW); s.scale.y = 0.45; s.position.set(BUCKET.x, 0.35, BUCKET.z); set.add(s); }
// kitchen table + chair + lantern + subscribe button
const TABLE = V(1.35, 0, -0.95), TOPY = 0.8;
{ const t = box(1.2, 0.06, 0.75, MAT.wood, TABLE.x, TOPY - 0.03, TABLE.z, set); withOutline(t, 0.005); for (const [dx, dz] of [[-0.52, -0.3], [0.52, -0.3], [-0.52, 0.3], [0.52, 0.3]]) box(0.06, TOPY - 0.06, 0.06, MAT.wood, TABLE.x + dx, (TOPY - 0.06) / 2, TABLE.z + dz, set);
  const ch = new THREE.Group(); ch.position.set(TABLE.x + 0.3, 0, TABLE.z + 0.62); ch.rotation.y = 0.3; set.add(ch); box(0.42, 0.05, 0.4, MAT.wood, 0, 0.46, 0, ch); box(0.42, 0.5, 0.04, MAT.wood, 0, 0.72, -0.19, ch); for (const [dx, dz] of [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]]) box(0.04, 0.46, 0.04, MAT.wood, dx, 0.23, dz, ch);
  const ln = new THREE.Group(); ln.position.set(TABLE.x + 0.35, TOPY, TABLE.z - 0.15); set.add(ln); cyl(0.07, 0.08, 0.03, MAT.brass, 0, 0.015, 0, ln, 16); cyl(0.05, 0.05, 0.16, new THREE.MeshStandardMaterial({ color: 0xfff0c0, emissive: 0xffc860, emissiveIntensity: 1.4, transparent: true, opacity: 0.8 }), 0, 0.11, 0, ln, 16); cyl(0.04, 0.07, 0.04, MAT.brass, 0, 0.21, 0, ln, 16);
  const lg = glowSprite(0xffc070, 0.8, TEX.glowWarm, ln); lg.position.y = 0.12; lg.material.opacity = 0.6;
  const ll = new THREE.PointLight(0xffc070, 3, 4, 1.6); ll.position.set(TABLE.x + 0.35, TOPY + 0.3, TABLE.z - 0.15); set.add(ll);
  for (let k = 0; k < 3; k++) { const p = makeBoard(0.2, 0.26, (g, w, h) => { g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, w, h); signText(g, "UNPAID", w / 2, h * 0.3, h * 0.13, "#a81a1a", null); g.fillStyle = "#8a7a6a"; for (let y = 0.45; y < 0.9; y += 0.1) g.fillRect(w * 0.15, h * y, w * 0.7, 3); }, { frame: false, glow: 0.3, parent: set, res: 0.3 }); p.position.set(TABLE.x - 0.25 + k * 0.12, TOPY + 0.002 + k * 0.002, TABLE.z + 0.05 - k * 0.04); p.rotation.set(-PI / 2, 0, 0.3 - k * 0.35); }
}
const subBtn = new THREE.Group(); subBtn.position.set(TABLE.x - 0.4, TOPY, TABLE.z - 0.2); set.add(subBtn);
{ const b = cyl(0.09, 0.1, 0.05, MAT.dark, 0, 0.025, 0, subBtn, 28); withOutline(b, 0.004); }
const subDome = mesh(new THREE.SphereGeometry(0.075, 28, 14, 0, PI * 2, 0, PI / 2), M.std(0xe82020, { roughness: 0.25, emissive: 0xff1010, emissiveIntensity: 0.35 })); subDome.position.y = 0.05; subBtn.add(subDome);
const subLabel = makeBoard(0.32, 0.09, (g, w, h) => { g.fillStyle = "#e82020"; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 30); g.fill(); signText(g, "SUBSCRIBE", w / 2, h / 2 + 3, h * 0.6, "#ffffff", null); }, { frame: false, glow: 0.8, parent: subBtn, transparent: true }); subLabel.position.set(0, 0.004, 0.13); subLabel.rotation.x = -1.25;
const subSign = makeBoard(2.2, 0.62, (g, w, h) => { g.fillStyle = "#e82020"; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 60); g.fill(); g.lineWidth = 12; g.strokeStyle = "#ffffff"; g.stroke(); signText(g, "SUBSCRIBED! 🔔", w / 2, h / 2 + 6, h * 0.46, "#ffffff", null); }, { frame: false, glow: 0.9, parent: set, transparent: true }); subSign.visible = false;

// failed rubber goods on the back-left wall: three mailbags on hooks, two boots on a bench
const GOODS = V(-2.05, 0, BACK + 0.25);
const bags = [];
{ box(1.3, 0.06, 0.06, MAT.wood, GOODS.x, 2.05, BACK + 0.04, set);
  for (let k = 0; k < 3; k++) { const x = GOODS.x - 0.42 + k * 0.42; cyl(0.012, 0.012, 0.1, MAT.iron, x, 2.0, BACK + 0.08, set, 6).rotation.x = PI / 2;
    const bg = new THREE.Group(); bg.position.set(x, 1.98, BACK + 0.16); set.add(bg);
    const body = mesh(new THREE.BoxGeometry(0.3, 0.42, 0.12), MAT.rubberOld); body.position.y = -0.24; bg.add(body); withOutline(body, 0.004);
    const flap = mesh(new THREE.BoxGeometry(0.31, 0.12, 0.125), MAT.rubberOld); flap.position.y = -0.06; bg.add(flap);
    const lb = makeBoard(0.2, 0.07, (g, w, h) => { g.fillStyle = "#e8dcc0"; g.fillRect(0, 0, w, h); signText(g, "U.S. MAIL", w / 2, h / 2 + 3, h * 0.55, "#14213d", null); }, { frame: false, glow: 0.4, parent: bg, res: 0.25 }); lb.position.set(0, -0.26, 0.062 - 0.03);
    bags.push(bg); }
  const bench = box(1.2, 0.06, 0.4, MAT.wood, GOODS.x, 0.45, GOODS.z + 0.1, set); withOutline(bench, 0.004); for (const dx of [-0.52, 0.52]) box(0.06, 0.42, 0.36, MAT.wood, GOODS.x + dx, 0.21, GOODS.z + 0.1, set);
}
function makeBoot() { const g = new THREE.Group(); const leg = mesh(new THREE.CylinderGeometry(0.08, 0.085, 0.3, 20), MAT.rubberOld); leg.position.y = 0.15; g.add(leg); withOutline(leg, 0.004); const ft = mesh(new THREE.CapsuleGeometry(0.075, 0.12, 6, 12), MAT.rubberOld); ft.rotation.x = PI / 2; ft.position.set(0, 0.06, 0.08); g.add(ft); return g; }
const bootMelt = makeBoot(); bootMelt.position.set(GOODS.x - 0.3, 0.48, GOODS.z + 0.1); set.add(bootMelt);
const puddle = mesh(new THREE.CircleGeometry(0.2, 28), new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.1 })); puddle.rotation.x = -PI / 2; puddle.position.set(GOODS.x - 0.3, 0.482, GOODS.z + 0.12); set.add(puddle);
const bootL = makeBoot(), bootR = makeBoot(); for (const b of [bootL, bootR]) { b.position.set(GOODS.x + 0.3, 0.48, GOODS.z + 0.1); set.add(b); }
const crackDecal = mesh(new THREE.CylinderGeometry(0.087, 0.087, 0.3, 20, 1, true), new THREE.MeshBasicMaterial({ map: T.cracks, transparent: true, depthWrite: false })); crackDecal.position.set(GOODS.x + 0.3, 0.63, GOODS.z + 0.1); set.add(crackDecal);
const drips = makePuffs(10, TEX.glowWhite, 0x5a4030); adopt(drips, set);

// the slate on the back wall: how the heat locks the rubber
const SLATE = V(1.7, 1.78, BACK + 0.05);
function drawSlate(g, w, h, st) {
  g.fillStyle = "#24302a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8a5a32"; g.lineWidth = 22; g.strokeRect(11, 11, w - 22, h - 22);
  const n = +(st || 0);
  if (n === 0) { g.fillStyle = "rgba(240,240,230,0.55)"; g.font = "700 46px Fredoka"; g.textAlign = "center"; g.fillText("RUBBER + ? = ?", w / 2, h * 0.3); g.fillText("ASH? LEAD? LIME?", w / 2, h * 0.5); g.fillText("SULFUR??", w / 2, h * 0.7); return; }
  if (n >= 4) { signText(g, "VULCANIZED", w / 2, h * 0.38, h * 0.17, "#ffd23f", null); signText(g, "RUBBER", w / 2, h * 0.62, h * 0.17, "#fff7e0", null); return; }
  const r = mulberry(2), L = []; for (let k = 0; k < 5; k++) L.push(h * (0.2 + k * 0.13));
  g.lineWidth = 7; g.strokeStyle = "#f0e8d8"; L.forEach((y, k) => { g.beginPath(); for (let x = 0; x <= 1; x += 0.02) { const yy = y + Math.sin(x * 22 + k * 2) * h * 0.025; x ? g.lineTo(w * (0.08 + x * 0.84), yy) : g.moveTo(w * 0.08, yy); } g.stroke(); });
  if (n >= 2) { g.fillStyle = "#ffd23f"; g.strokeStyle = "#ffd23f"; g.lineWidth = 7; for (let k = 0; k < 4; k++) for (let j = 0; j < 5; j++) { const x = w * (0.16 + j * 0.17 + (k % 2) * 0.08); g.beginPath(); g.moveTo(x, L[k]); g.lineTo(x, L[k + 1]); g.stroke(); g.beginPath(); g.arc(x, (L[k] + L[k + 1]) / 2, 9, 0, 7); g.fill(); } }
  signText(g, n >= 3 ? "LOCKED: NO MELT, NO CRACK" : n >= 2 ? "SULFUR LOCKS THE STRANDS" : "RUBBER STRANDS", w / 2, h * 0.9, h * 0.075, n >= 2 ? "#ffd23f" : "#fff7e0", null);
}
const slate = makeBoard(1.45, 1.0, drawSlate, { frame: false, glow: 0.55, parent: set, state: "0" }); slate.position.copy(SLATE);

// the front door on the left wall (debt collector outside), opens on line 15
const DOOR_Z = -0.7;
const doorHinge = new THREE.Group(); doorHinge.position.set(LEFT + 0.03, 0, DOOR_Z - 0.48); set.add(doorHinge);
{ const d = box(0.07, 2.1, 0.96, MAT.wood, 0, 1.05, 0.48, doorHinge); withOutline(d, 0.005); for (const y of [0.4, 1.0, 1.7]) box(0.08, 0.06, 0.9, M.std(0x4a2e18), 0, y, 0.48, doorHinge);
  const kn = mesh(new THREE.SphereGeometry(0.035, 12, 10), MAT.brass); kn.position.set(0.06, 1.0, 0.85); doorHinge.add(kn); }
box(0.14, 2.2, 0.08, MAT.wood, LEFT + 0.03, 1.1, DOOR_Z - 0.52, set); box(0.14, 2.2, 0.08, MAT.wood, LEFT + 0.03, 1.1, DOOR_Z + 0.52, set); box(0.14, 0.08, 1.12, MAT.wood, LEFT + 0.03, 2.2, DOOR_Z, set);
// a small window beside the door so the collector's face shows while he bangs
{ box(0.1, 0.06, 0.6, MAT.wood, LEFT + 0.03, 1.35, DOOR_Z + 1.25, set); box(0.1, 0.06, 0.6, MAT.wood, LEFT + 0.03, 2.05, DOOR_Z + 1.25, set); box(0.1, 0.7, 0.06, MAT.wood, LEFT + 0.03, 1.7, DOOR_Z + 0.95, set); box(0.1, 0.7, 0.06, MAT.wood, LEFT + 0.03, 1.7, DOOR_Z + 1.55, set);
}
const lwHole = null; // (left wall plane is solid; the side window shows a sky card and the collector's head pokes in front of it)
const iou = makeBoard(0.42, 0.3, (g, w, h) => { g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, w, h); g.strokeStyle = "#a81a1a"; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); signText(g, "PAY UP!", w / 2, h * 0.36, h * 0.2, "#a81a1a", null); signText(g, "$200,000", w / 2, h * 0.68, h * 0.2, "#14213d", null); }, { frame: false, glow: 0.5, parent: set });
// the modern tire that rolls in on line 15
const tire = new THREE.Group(); set.add(tire);
{ const t = mesh(new THREE.TorusGeometry(0.26, 0.11, 18, 48), MAT.tire); tire.add(t); withOutline(t, 0.005); for (let k = 0; k < 24; k++) { const a = k / 24 * PI * 2; const tr = box(0.05, 0.22, 0.05, MAT.tire, Math.cos(a) * 0.365, Math.sin(a) * 0.365, 0, tire); tr.rotation.z = a; }
  const hub = cyl(0.17, 0.17, 0.12, MAT.tin, 0, 0, 0, tire, 28); hub.rotation.x = PI / 2; }
const tireTag = makeBoard(0.9, 0.36, (g, w, h) => { g.fillStyle = "#fffaf0"; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 26); g.fill(); g.strokeStyle = "#14213d"; g.lineWidth = 8; g.stroke(); signText(g, "NAMED AFTER HIM", w / 2, h * 0.36, h * 0.2, "#14213d", null); signText(g, "NOT HIS COMPANY", w / 2, h * 0.7, h * 0.2, "#c81a1a", null); }, { frame: false, glow: 0.6, parent: set, transparent: true }); tireTag.visible = false;

// ================================================================== outside: the snowy street + general store
const STORE_X = 9.0;
{
  const gnd = mesh(new THREE.PlaneGeometry(40, 60), MAT.snow, false, true); gnd.rotation.x = -PI / 2; gnd.position.set(RIGHT + 20.05, -0.005, 0); set.add(gnd);
  const rd = mesh(new THREE.PlaneGeometry(2.4, 60), new THREE.MeshStandardMaterial({ map: T.road, roughness: 0.95 }), false, true); rd.rotation.x = -PI / 2; rd.position.set(5.8, 0.002, 0); set.add(rd);
  // the store
  const st = new THREE.Group(); st.position.set(STORE_X, 0, -0.6); set.add(st);
  const fac = box(0.3, 4.2, 6.0, M.std(0x7a8a6a, { roughness: 0.8 }), 0.9, 2.1, 0, st); withOutline(fac, 0.006); box(3.0, 3.6, 6.0, M.std(0x6a7a5a), 2.4, 1.8, 0, st);
  const porch = box(1.4, 0.3, 5.0, MAT.wood, 0.1, 0.15, 0, st); withOutline(porch, 0.005);
  for (const z of [-2.3, -0.8, 0.8, 2.3]) { const p = box(0.1, 2.5, 0.1, MAT.wood, -0.5, 1.55, z, st); withOutline(p, 0.003); }
  const roof = box(1.6, 0.1, 5.4, M.std(0x4a3a2a), 0.05, 2.85, 0, st); const rs = box(1.62, 0.1, 5.42, MAT.snowW, 0.05, 2.93, 0, st);
  for (const z of [-1.6, 1.6]) { const wdw = box(0.05, 0.9, 1.0, M.std(0xffe6a8, { emissive: 0xffc860, emissiveIntensity: 0.8 }), 0.74, 1.4, z, st); box(0.06, 0.06, 1.05, MAT.wood, 0.73, 1.4, z, st); }
  const sb = makeBoard(3.2, 0.62, (g, w, h) => { g.fillStyle = "#f0e2c0"; g.fillRect(0, 0, w, h); signText(g, "GENERAL STORE", w / 2, h / 2 + 6, h * 0.5, "#6a1a1a", null); }, { frame: true, glow: 0.4, parent: st }); sb.position.set(0.72, 3.45, 0); sb.rotation.y = -PI / 2;
  const r = mulberry(9);
  for (let k = 0; k < 4; k++) { const h = new THREE.Group(); h.position.set(STORE_X + 1 + r() * 2, 0, (k < 2 ? -9 : 7) + (k % 2) * 5); set.add(h); box(4, 3 + r() * 1.5, 3.6, M.std([0xc85a4a, 0xe8dcc0, 0x6a8ab8, 0xd8c890][k], { roughness: 0.8 }), 0, 1.8, 0, h); const rf = box(4.2, 0.2, 3.8, MAT.snowW, 0, 3.8, 0, h); }
  for (let k = 0; k < 8; k++) { const p = new THREE.Group(); p.position.set(4.3 + r() * 0.4, 0, -8 + k * 2.4); set.add(p); const m = mesh(new THREE.SphereGeometry(0.4, 16, 10), MAT.snowW); m.scale.y = 0.4; p.add(m); }
  for (let k = 0; k < 6; k++) { const tr = new THREE.Group(); tr.position.set(14 + r() * 6, 0, -10 + k * 4); set.add(tr); cyl(0.1, 0.14, 1.2, M.std(0x4a3020), 0, 0.6, 0, tr, 8); for (let j = 0; j < 3; j++) { const c = mesh(new THREE.ConeGeometry(0.9 - j * 0.22, 1.1, 14), M.std(0x2a5a3a, { roughness: 0.9 })); c.position.y = 1.4 + j * 0.6; tr.add(c); const sc = mesh(new THREE.ConeGeometry(0.7 - j * 0.2, 0.4, 14), MAT.snowW); sc.position.y = 1.75 + j * 0.6; tr.add(sc); } }
}
const RIV_CHAIR = V(STORE_X - 0.55, 0.3, -1.1), RIV_STAND = V(STORE_X - 0.75, 0.3, -0.85);
const RIV_RY = -PI / 2 - 0.35;
{ const ch = new THREE.Group(); ch.position.copy(RIV_CHAIR); ch.rotation.y = RIV_RY; set.add(ch); box(0.5, 0.05, 0.48, MAT.wood, 0, 0.45, 0, ch); box(0.5, 0.7, 0.05, MAT.wood, 0, 0.82, -0.24, ch); for (const s of [-1, 1]) { const rk = mesh(new THREE.TorusGeometry(0.42, 0.02, 6, 20, 1.2), MAT.wood); rk.rotation.set(0, PI / 2, PI + 0.95); rk.position.set(s * 0.22, 0.42, 0.0); ch.add(rk); box(0.04, 0.42, 0.04, MAT.wood, s * 0.22, 0.22, 0.18, ch); box(0.04, 0.42, 0.04, MAT.wood, s * 0.22, 0.22, -0.18, ch); } }
const rivalSign = makeBoard(1.5, 0.75, (g, w, h) => { g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#c81a1a"; g.lineWidth = 12; g.strokeRect(12, 12, w - 24, h - 24); signText(g, "RUBBER IS DEAD,", w / 2, h * 0.4, h * 0.17, "#c81a1a", null); signText(g, "CHARLIE", w / 2, h * 0.68, h * 0.2, "#14213d", null); }, { frame: true, glow: 0.5, parent: set });
rivalSign.position.set(STORE_X - 0.15, 2.0, 0.95); rivalSign.rotation.y = -PI / 2 - 0.25;
const mug = new THREE.Group(); set.add(mug); { const m = cyl(0.045, 0.04, 0.1, M.std(0xe8e0d0, { roughness: 0.5 }), 0, 0.05, 0, mug, 16); const c = cyl(0.04, 0.04, 0.01, M.std(0x8a4a1a), 0, 0.095, 0, mug, 16); }
const snowOut = makeSnow(set, 170, 9, 10, 6, 3);
const snowNear = makeSnow(set, 50, 1.4, 2.4, 3, 7);

// ================================================================== effects
const steam = makePuffs(14, TEX.smoke, 0xe8e8e8); adopt(steam, set);
const smokeFx = makePuffs(18, TEX.smoke, 0xa49e98); adopt(smokeFx, set);
const sulfurFx = makePuffs(16, TEX.glowWhite, 0xffe040); adopt(sulfurFx, set);
const frostFx = makePuffs(16, TEX.glowWhite, 0xd8ecff, THREE.AdditiveBlending); adopt(frostFx, set);
const breathH = makePuffs(6, TEX.smoke, 0xffffff), breathB = makePuffs(6, TEX.smoke, 0xffffff), breathR = makePuffs(6, TEX.smoke, 0xffffff); [breathH, breathB, breathR].forEach((p) => adopt(p, set));
const sparkle = makePuffs(16, TEX.glowWhite, 0xffe08a, THREE.AdditiveBlending); adopt(sparkle, set);
const shardFx = makePuffs(14, TEX.glowWhite, 0xc8d8ff, THREE.AdditiveBlending); adopt(shardFx, set);
const subFx = makePuffs(18, TEX.glowWhite, 0xffd23f, THREE.AdditiveBlending); adopt(subFx, set);
const bangFx = makePuffs(8, TEX.smoke, 0xd8d0c0); adopt(bangFx, set);

// ================================================================== people
const HERO = V(0.42, 0, -2.0), HERO_RY = -PI / 2 + 0.3;
const charles = own(makeStick({ shirt: 0xe8e0cc, vest: 0x5a3a22, collar: true, buttons: 0x8a8a8a, hat: "hair", hatColor: 0x3a2414, shoes: 0x2a1a10, faceBase: { browCol: "#3a2414", browW: 14 } }), set); scarf(charles, 0xb83a2a);
const BIL0 = V(1.45, 0, -0.95), BIL_SIDE = V(2.55, 0, -1.9), BIL_GRAB = V(0.98, 0, -1.82);
const bil = own(makeStick({ shirt: 0x2a4a3a, collar: true, tie: 0x6a1a1a, hat: "top", hatColor: 0x1a1a1a, shoes: 0x111111, faceBase: { browCol: "#2a1a10", browW: 15 } }), set);
const COL_OUT = V(LEFT - 0.45, 0, DOOR_Z + 1.25), COL_IN = V(-1.85, 0, -0.75);
const collector = own(makeStick({ shirt: 0x5a5a62, collar: true, tie: 0x1a1a1a, hat: "bowler", hatColor: 0x2a2018, shoes: 0x111111, faceBase: { browCol: "#2a2018", browW: 16, mustache: true } }), set);
const rival = own(makeStick({ shirt: 0xc83a3a, hat: "top", hatColor: 0x3a2a1a, shoes: 0x14110f, faceBase: { browCol: "#14110f", browW: 15, mustache: true } }), set);
// the rival's shiny rubber coat: four panels around the torso (they crack and fall on line 12)
const coat = [];
for (let k = 0; k < 4; k++) {
  const th = k * PI / 2 - PI / 4;
  const p = mesh(new THREE.CylinderGeometry(0.225, 0.24, 0.62, 12, 1, true, th, PI / 2), MAT.coat); p.material.side = THREE.DoubleSide; p.position.y = 0.38; rival.torso.add(p);
  const cr = mesh(new THREE.CylinderGeometry(0.228, 0.243, 0.62, 12, 1, true, th, PI / 2), new THREE.MeshBasicMaterial({ map: T.cracks, transparent: true, depthWrite: false, opacity: 0 })); p.add(cr);
  coat.push({ p, cr, th: th + PI / 4, rest: p.position.clone() });
}
const coatCollar = mesh(new THREE.TorusGeometry(0.17, 0.045, 8, 24), MAT.coat); coatCollar.rotation.x = PI / 2; coatCollar.position.y = 0.72; rival.torso.add(coatCollar);

function SIGN_SHOT() { return rivalSign.position.clone().add(V(0, -0.35, -0.75)); }
// ================================================================== story times (v2: 13 lines)
const L = (n) => LS(n);
const tGlue = wt("glue", 1), tRedhot = wt("redhot", 1), tStove1 = wt("stove", 1), tDebt1 = wt("debt", 1), tCollector = wt("collector", 1), tDoor1 = wt("door", 1);
const tGrabbed = wt("grabbed", 2), tPaid = wt("paid", 2), tBread = wt("bread", 2), tSoup = wt("soup", 2);
const tLook = wt("look", 3), tWatch = wt("watch", 3), tEdges = wt("edges", 3);
const tMelted = wt("melted", 4), tPuddles = wt("summer", 4), tCracked = wt("cracked", 4), tGlass = wt("winter", 4);
const tMailbags = tGlass - 0.3, tHooks = L(5) - 0.1, tDripping = tGlass;
const tStreet = wt("street", 5), tLaughed = wt("laughed", 5), tRubber5 = wt("rubber", 5), tDead = wt("dead", 5);
const tChase = wt("chase", 6), tBurn = wt("burn", 6), tFree = wt("free", 6);
const tSecret = wt("secret", 7), tYellow = wt("yellow", 7), tSulfur = wt("sulfur", 7);
const tSmoke = wt("smokes", 8), tAll = wt("all", 8), tBlack = tAll, tCrispy = wt("crispy", 8), tCrust = wt("crust", 8);
const tBends = wt("bends", 9), tEdge = tBends + 0.35, tSnaps = wt("snaps", 9), tFreezes = wt("freezes", 9), tBouncing = wt("bouncing", 9);
const tCoat = wt("coat", 10), tCracks = wt("cracks", 10), tFalls = wt("falls", 10), tApart = tFalls + 0.3;
const tSul11 = wt("sulfur", 11), tNo1 = wt("no", 11), tVulc = wt("vulcanized", 11);
const tDebt = wt("debt", 12), tTire = wt("tire", 12), tNever = wt("never", 12);
const tRoad = wt("road", 13), tStoveEnd = wt("stove", 13, "end");
const tSub = wt("redhot", 13) - 0.1;
const head = (p, y = 1.85) => p.clone().add(V(0, y, 0));
const rivHead = (stand) => (stand ? RIV_STAND : RIV_CHAIR).clone().add(V(0, stand ? 1.85 : 1.45, 0));
const RIV_STAND_T = tLaughed - 0.3;   // he gets up out of the rocking chair to laugh across the street
const DOOR_OPEN = tDebt - 0.5;

// ================================================================== the camera: ONE take
const IN_WIN = V(2.3, 1.65, -0.8), OUT_WIN = V(3.9, 1.7, -0.8);
const TWO = tg(0.7, 1.75, -1.9);
const take = makeRig([
  // HOOK: open INSIDE the collar grab, dip to the splat, whip to the collector at the window
  K(-0.2, tg(0.62, 1.72, -1.92), 2.75, -32, 6, 46),
  K(0.6, tg(0.5, 1.62, -1.95), 2.45, -30, 9, 46),
  K(tGlue + 0.18, PLATE_L.clone().add(V(0.05, 0.1, 0)), 1.15, -16, 26, 44),
  K(tStove1 + 0.1, PLATE_L.clone().add(V(0.05, 0.08, 0)), 0.95, -12, 28, 42),
  K(tCollector - 0.05, tg(LEFT, 1.62, DOOR_Z + 0.75), 2.5, 78, 4, 44),
  K(tDoor1 + 0.25, tg(LEFT, 1.62, DOOR_Z + 0.75), 2.35, 80, 4, 44),
  K(L(2) + 0.4, tg(0.8, 1.7, -1.6), 3.0, -10, 8, 46),
  K(tGrabbed + 0.1, TWO, 2.6, -32, 6, 46),
  K(tBread, tg(0.72, 1.8, -1.88), 2.15, -36, 5, 44),
  K(tSoup + 0.25, tg(0.72, 1.8, -1.88), 2.05, -36, 5, 44),   // joke beat: hold
  K(L(3) + 0.05, tg(0.7, 1.8, -1.9), 2.0, -32, 5, 44),
  K(tLook + 0.15, head(HERO, 1.75), 1.6, -10, 6, 42),
  K(tWatch + 0.1, PLATE_L.clone().add(V(0.05, 0.05, 0)), 1.0, 12, 40, 42),
  K(tEdges + 0.4, PLATE_L.clone().add(V(0.05, 0.05, 0)), 0.85, 8, 42, 42),
  // five years of failures on the goods wall
  K(L(4) + 0.45, tg(GOODS.x, 1.3, GOODS.z), 2.7, 16, 6, 46),
  K(tMelted + 0.2, tg(GOODS.x - 0.3, 0.7, GOODS.z + 0.1), 1.25, 10, 18, 42),
  K(tCracked, tg(GOODS.x + 0.15, 0.68, GOODS.z + 0.1), 1.25, -8, 16, 42),
  K(tGlass + 0.15, tg(GOODS.x + 0.3, 0.68, GOODS.z + 0.1), 1.05, -14, 14, 40),
  K(L(5) - 0.1, tg(GOODS.x + 0.1, 1.55, GOODS.z), 1.9, 8, 4, 44),
  // across the street: out through the window
  KP(L(5) + 0.45, IN_WIN.clone().add(V(-0.6, 0, 0)), V(9, 1.6, -0.9), 46),
  KP(tStreet + 0.55, OUT_WIN, V(9, 1.6, -0.9), 46),
  K(tLaughed + 0.2, rivHead(true), 2.6, -95, 4, 44),
  KP(tRubber5 - 0.2, V(3.5, 1.95, 1.1), V(8.6, 1.95, 0.12), 54),
  KP(L(6) - 0.05, V(3.75, 1.95, 1.05), V(8.6, 1.95, 0.1), 53),
  K(tChase + 0.25, rivHead(true), 1.9, -80, 6, 42),
  K(tBurn, rivHead(true), 1.7, -72, 6, 40),
  K(tFree, rivHead(true).add(V(-0.4, 0, -0.3)), 2.6, -90, 6, 46),
  // REHOOK: back in through the window, straight onto the sulfur
  KP(L(7) - 0.1, OUT_WIN.clone().add(V(0.3, 0, 0)), V(-1, 1.3, -2.3), 46),
  KP(L(7) + 0.5, V(-0.25, 2.25, -0.95), V(-0.35, 0.95, -2.42), 46),
  KP(tSecret, V(-0.22, 2.12, -1.15), V(-0.35, 0.95, -2.42), 44),
  K(tYellow, PLATE_L.clone().add(V(0.05, 0.28, 0.02)), 1.15, 0, 32, 42),
  K(tSulfur + 0.4, PLATE_L.clone().add(V(0.05, 0.2, 0)), 1.25, -10, 26, 44),
  K(tSmoke + 0.4, PLATE_L.clone().add(V(0.05, 0.25, 0)), 1.3, -14, 22, 44),
  K(tAll + 0.25, head(HERO, 1.7), 1.9, -40, 6, 44),
  K(tCrispy - 0.1, PLATE_L.clone().add(V(0.03, 0.05, 0)), 0.8, 6, 40, 40),
  K(tCrust + 0.3, PLATE_L.clone().add(V(0.03, 0.05, 0)), 0.65, 2, 44, 38),
  // the reveal
  K(L(9) + 0.2, tg(0.15, 1.45, -1.95), 1.55, -30, 8, 42),
  K(tSnaps + 0.15, tg(0.2, 1.4, -1.85), 1.2, -24, 8, 40),
  K(tFreezes + 0.2, tg(0.85, 0.8, -1.7), 1.6, -34, 24, 44),
  K(tBouncing + 0.05, tg(0.2, 0.95, -1.6), 2.4, -28, 10, 46),
  K(L(10) - 0.1, tg(0.2, 0.9, -1.6), 2.5, -32, 10, 46),
  // just as: the rival's coat
  KP(L(10) + 0.2, IN_WIN.clone().add(V(-1.0, 0.05, 0.4)), V(8.6, 1.6, -0.9), 40),
  KP(tCracks, IN_WIN.clone().add(V(0.2, 0.05, 0.2)), V(8.4, 1.55, -0.85), 30),
  KP(tFalls + 0.55, IN_WIN.clone().add(V(0.45, 0.02, 0.1)), V(8.3, 1.4, -0.85), 28),
  // mechanism on the slate
  KP(L(11) + 0.35, tg(1.4, 1.65, -0.2), SLATE.clone().add(V(0, -0.3, 0)), 46),
  K(tNo1, SLATE.clone().add(V(0, -0.3, 0)), 2.15, -6, 2, 46),
  K(tVulc + 0.1, SLATE.clone().add(V(0, -0.32, 0)), 2.0, 0, 2, 46),
  K(L(12) - 0.15, SLATE.clone().add(V(0, -0.32, 0)), 1.9, 2, 2, 46),
  // twist: the collector bursts in, the tire rolls in
  K(L(12) + 0.25, tg(-1.3, 1.5, -0.9), 3.6, 40, 10, 48),
  K(tDebt + 0.3, tg(-1.6, 1.6, -0.8), 3.0, 52, 6, 46),
  K(tTire + 0.3, tg(-1.3, 1.3, -0.95), 3.6, 46, 9, 50),
  K(tNever + 0.2, tg(-1.2, 1.2, -1.0), 3.7, 44, 10, 50),
  // loop line + subscribe
  K(L(13) + 0.3, tg(0.25, 1.5, -1.7), 2.8, -20, 8, 46),
  K(tRoad, tg(0.3, 1.35, -1.7), 2.4, -26, 8, 44),
  K(tSub - 0.2, tg(0.65, 1.3, -1.35), 2.6, -30, 12, 46),
  K(DUR, tg(0.6, 1.45, -1.35), 3.0, -26, 12, 48),
]);
const mood = moodTrack([[0, "kitchen"], [tSulfur, "kitchen"], [tSmoke, "smoke"], [tAll + 0.3, "smoke"], [tCrispy - 0.2, "kitchen"], [L(11), "kitchen"], [tVulc, "win"], [DUR + 1, "win"]]);

// ================================================================== the whole story on one timeline
function breath(pool, ch, t, t0) { const m = ch.root.localToWorld(V(0, 1.7, 0.3)); burst(pool, t, t0, m, { life: 1.0, spread: 0.12, rise: 0.12, size: 0.14, op: 0.35, stagger: 0.25, flatZ: 0.4 }); }
function frame(t) {
  [steam, smokeFx, sulfurFx, frostFx, breathH, breathB, breathR, sparkle, shardFx, subFx, bangFx, drips].forEach(hide);
  subSign.visible = false; subDome.position.y = 0.05; iou.visible = false; tireTag.visible = false;
  snowfall(snowOut, t, { x: 6.5, y: 0, z: -0.8, h: 6, wind: 0.4 }); snowfall(snowNear, t, { x: RIGHT + 0.8, y: 0, z: -0.8, h: 3, wind: 0.3 });
  const fl = 0.85 + 0.15 * Math.sin(t * 13) * Math.sin(t * 7.3);
  stoveLight.intensity = 3.5 * fl * (t > tSmoke - 0.5 && t < tCrust + 0.5 ? 1.25 : 1); fireGlow.material.opacity = 0.7 * fl;
  crustLight.position.copy(PLATE_L).add(V(-0.3, 0.7, 0.5)); crustLight.intensity = 3.5 * sstep(tSmoke - 0.3, tBlack, t) * (1 - sstep(L(9) + 0.5, L(9) + 1, t));
  plateGlow.position.copy(PLATE_L).add(V(0, 0.02, 0)); plateGlow.material.opacity = 0.35 * fl * (1 - sstep(tSmoke - 0.5, tSmoke, t)) + 0.35 * fl * sstep(L(9), L(9) + 0.3, t);
  // breathing fog in the freezing kitchen
  const bp = Math.floor(t / 2.3) * 2.3; breath(breathH, charles, t, bp + 0.3); breath(breathB, bil, t, bp + 1.2);

  // slate
  redrawBoard(slate, String(t < L(11) ? 0 : t < tSul11 - 0.1 ? 1 : t < tNo1 - 0.1 ? 2 : t < tVulc - 0.1 ? 3 : 4));
  if (t > tVulc - 0.1 && t < L(12)) burst(sparkle, t, tVulc - 0.1, SLATE.clone().add(V(0, 0, 0.2)), { life: 0.9, spread: 0.8, rise: 0.2, size: 0.08, op: 1, stagger: 0.3 });

  // ---------------------------------------------------------------- the goo / crust
  const gooT0 = tGlue + 0.12;  // the splat
  goo.visible = t < tCrust - 0.05; crust.visible = !goo.visible;
  if (goo.visible) {
    const fall = clamp((t - (gooT0 - 0.35)) / 0.35);
    if (t < gooT0) { goo.position.copy(PLATE_L).add(V(0.05, 0.55 * (1 - fall) + 0.06, 0.05)); goo.scale.set(0.7, 0.9, 0.7); goo.visible = t > gooT0 - 0.35; }
    else { const sq = 1 + 0.5 * Math.exp(-(t - gooT0) * 6) * Math.cos((t - gooT0) * 25); goo.position.copy(PLATE_L).add(V(0, 0.025, 0)); goo.scale.set(1.25 * sq, 0.32 / sq, 1.25 * sq); }
    const sul = sstep(tYellow, tSulfur + 0.5, t), burnt = sstep(tSmoke - 0.4, tBlack + 0.2, t);
    gooMat.color.setHex(0xc8a060).lerp(new THREE.Color(0xd8c040), sul * (1 - burnt)).lerp(new THREE.Color(0x1c1410), burnt); gooMat.roughness = lerp(0.18, 0.9, burnt);
    if (t > gooT0 && t < L(2) + 0.5) burst(steam, t, gooT0, PLATE_L.clone().add(V(0, 0.05, 0)), { life: 1.0, spread: 0.12, rise: 0.5, size: 0.14, op: 0.6, stagger: 1.2 });
  }
  if (t > tSulfur + 0.3 && t < tCrispy - 0.12) burst(smokeFx, t, tSulfur + 0.3, PLATE_L.clone().add(V(0, 0.05, 0)), { life: 1.7, spread: 0.25, rise: 1.0, size: 0.55, op: Math.max(0.01, (t > tSmoke - 0.3 ? 1 : 0.45) * (1 - sstep(tCrispy - 0.9, tCrispy - 0.1, t))), stagger: 2.6, grow: 2.4 });
  if (t > tYellow - 0.05 && t < tSulfur + 0.8) burst(sulfurFx, t, tYellow - 0.05, PLATE_L.clone().add(V(0.02, 0.3, 0.0)), { life: 0.6, spread: 0.06, rise: -0.25, size: 0.03, op: 1, stagger: 0.5 });

  // ---------------------------------------------------------------- Charles
  poseAt(charles, HERO, HERO_RY, {});
  let held = null;  // world point for the crust while in hand
  jar.position.copy(JAR_HOME).add(V(0, STOVE_TOP, 0)); jar.rotation.set(0, 0, 0);
  const lad = (p) => toL(charles, p);
  const HOLD = [-0.12, 1.08, 0.36];
  const holdW = () => charles.root.localToWorld(V(-0.12, 0.98, 0.36));
  stick.position.copy(t < L(4) ? holdW() : POT_HOME).add(V(0.02, 0.2, 0)); stick.rotation.set(0.2, 0, 0.25);
  if (t < gooT0 + 0.25) {  // flings the goo from the pot onto the hot plate
    const u = clamp((t - (gooT0 - 0.6)) / 0.5); const hw = new THREE.Vector3().lerpVectors(holdW().add(V(0.05, 0.2, 0.05)), PLATE_L.clone().add(V(0.1, 0.45, 0.1)), easeOut(u));
    charles.pose(P({ rh: lad(hw), lh: HOLD, lean: 0.18 })); stick.position.copy(hw).add(V(0, -0.12, 0)); stick.rotation.set(0.3, 0, lerp(0.25, -0.9, u));
    face(charles, t, 0.3, { eyes: "squint", mouth: "tongue", brow: -0.6 });
  } else if (t < L(4)) {
    const shk = t < L(3) ? (t > tGrabbed - 0.2 ? 0.03 : 0.015) * Math.sin(t * 24) : 0;
    const pointU = sstep(tWatch - 0.2, tWatch + 0.1, t);
    charles.pose(P({ rh: lad(new THREE.Vector3().lerpVectors(HERO.clone().add(V(0.15, 1.0, -0.2)), PLATE_L.clone().add(V(0.08, 0.3, 0.12)), pointU)), lh: HOLD, lean: 0.05 + shk, tilt: shk }));
    if (t < L(2)) face(charles, t, 0.3, { eyes: "squint", mouth: "tongue", brow: -0.5, look: { x: -0.4, y: -0.5 } }); else
    face(charles, t, 0.3, { eyes: "dot", mouth: t > tWatch - 0.1 && t < tEdges + 0.35 ? (Math.floor(t * 9) % 2 ? "talkA" : "flat") : "flat", brow: -0.1, look: { x: -0.5, y: -0.6 } });
  } else if (t < tSecret) { charles.pose(P({ rh: lad(PLATE_L.clone().add(V(0.1, 0.3, 0.1))), lh: [-0.25, 1.0, 0.25], lean: 0.12, nod: 0.1 * Math.sin(t * 2) })); face(charles, t, 0.3, { eyes: "squint", mouth: "tongue", brow: -0.5, look: { x: -0.4, y: -0.5 } }); }
  else if (t < tAll) {  // pours sulfur, stirs
    const pour = sstep(tYellow - 0.45, tYellow - 0.05, t) * (1 - sstep(tSulfur + 0.25, tSulfur + 0.55, t));
    const jp = new THREE.Vector3().lerpVectors(JAR_HOME.clone().add(V(0, STOVE_TOP + 0.08, 0)), PLATE_L.clone().add(V(0.08, 0.38, 0.05)), pour);
    jar.position.copy(jp).add(V(0, -0.08, 0)); jar.rotation.set(0, 0, 1.9 * pour);
    const stir = t > tSulfur + 0.4; const sp = PLATE_L.clone().add(V(Math.cos(t * 9) * 0.05, 0.25, Math.sin(t * 9) * 0.05));
    if (stir) { stick.position.copy(sp); stick.rotation.set(0.2, 0, 0.35); }
    charles.pose(P({ lh: lad(jp.clone().add(V(0, 0.0, 0))), rh: stir ? lad(sp.clone().add(V(0, 0.18, 0))) : [0.25, 1.0, 0.25], lean: 0.2 }));
    face(charles, t, 0.3, t > tSmoke - 0.3 ? { eyes: "squint", mouth: "teeth", brow: -0.8, sweat: true } : { eyes: "squint", mouth: "tongue", brow: -0.6 });
  } else if (t < L(9)) { charles.pose(P({ rh: [0.25, 1.0, 0.3], lh: [-0.25, 1.0, 0.3], lean: 0.1 })); face(charles, t, 0.3, t > tCrispy - 0.2 ? { eyes: "dot", mouth: "wavy", brow: 1.0, sweat: true, look: { x: -0.5, y: -0.6 } } : { eyes: "big", mouth: "o", brow: 0.8 }); }
  else if (t < L(10) + 0.4) {
    // picks it up, bends the edge (snaps back), dunks it in the snow, drops it: it bounces
    const pick = sstep(L(9) - 0.05, L(9) + 0.3, t), dunk = sstep(tFreezes - 0.35, tFreezes, t) * (1 - sstep(tFreezes + 0.35, tFreezes + 0.6, t)), drop = t > tBouncing - 0.55;
    const front = HERO.clone().add(V(0, 0, 0)).add(V(Math.sin(HERO_RY + 0.6) * 0.4, 1.3, Math.cos(HERO_RY + 0.6) * 0.4));
    const bucketTop = BUCKET.clone().add(V(0, 0.42, 0));
    let hp = new THREE.Vector3().lerpVectors(PLATE_L.clone().add(V(0, 0.06, 0)), front, pick);
    if (t > tFreezes - 0.5) hp = new THREE.Vector3().lerpVectors(front, bucketTop, dunk);
    if (!drop) held = hp.clone();
    charles.pose(P({ rh: lad(hp.clone().add(V(0.09, 0.02, 0))), lh: lad(hp.clone().add(V(-0.09, 0.02, 0))), lean: 0.15 + 0.25 * dunk }));
    if (drop) charles.pose(P({ rh: [0.4, 1.7, 0.2], lh: [-0.4, 1.7, 0.2], lean: -0.05 }));
    face(charles, t, 0.3, t < tSnaps - 0.05 ? { eyes: "big", mouth: "o", brow: 0.6, look: { x: 0, y: -0.6 } } : drop ? { eyes: "happy", mouth: "grin", brow: 0.8 } : { eyes: "wide", mouth: "grin", brow: 0.9 });
  } else if (t < L(13)) { charles.pose(P({ rh: [0.35, 1.25, 0.3], lh: [-0.3, 1.0, 0.25] })); held = charles.handWorld("r").add(V(0, 0.06, 0.02)); face(charles, t, 0.3, t > tDebt - 0.2 && t < tNever + 0.6 ? { eyes: "dot", mouth: "frown", brow: 0.6 } : { eyes: "happy", mouth: "smile", brow: 0.5 }); }
  else {
    const reach = sstep(tSub - 0.3, tSub - 0.02, t), press = t > tSub ? Math.max(0, 1 - (t - tSub) / 0.25) : 0;
    const walk = clamp((t - (L(13) + 0.2)) / 0.8), p = new THREE.Vector3().lerpVectors(HERO, V(0.55, 0, -1.45), easeIO(walk));
    poseAt(charles, p, walk < 1 ? facing(HERO, V(0.55, 0, -1.45)) : facing(V(0.55, 0, -1.45), V(0.2, 0, 1)), {});
    if (walk > 0 && walk < 1) charles.pose(walkPose(t * 8, 1));
    else { const bw = subBtn.localToWorld(V(0, 0.12 - 0.04 * press, 0)); subDome.position.y = 0.05 - 0.035 * press; charles.pose(P({ lh: [-0.3, 1.3, 0.3], rh: new THREE.Vector3(0.35, 1.25, 0.3).lerp(new THREE.Vector3(...toL(charles, bw)), reach).toArray(), lean: 0.2 * reach })); }
    held = charles.handWorld("l").add(V(0, 0.06, 0.02));
    face(charles, t, 0.3, t > tSub ? { eyes: "happy", mouth: "grin", brow: 0.6 } : t > tStoveEnd - 0.4 ? { eyes: "wink", mouth: "grin", brow: 0.5 } : { eyes: "happy", mouth: "smile", brow: 0.5 });
  }
  if (t < L(4)) pot.position.copy(charles.handWorld("l")).add(V(0, -0.1, 0)); else pot.position.copy(POT_HOME);
  // crust placement + bend + bounce
  halfB.rotation.set(0, 0, 0);
  if (crust.visible) {
    crust.rotation.set(0, 0, 0);
    if (held) { crust.position.copy(held); crust.rotation.set(0.9, HERO_RY, 0); }
    else if (t > tBouncing - 0.55 && t < L(10) + 2) { // dropped: bounces on the floor in front of him
      const t0 = tBouncing - 0.55, s = t - t0; const base = HERO.clone().add(V(-0.25, 0, 0.45));
      let y = 1.3, tt = s, v0 = 0, hgt = 1.3, k = 0; // simple bounce sequence
      const g = 9.8; let tFall = Math.sqrt(2 * hgt / g);
      if (tt < tFall) y = hgt - 0.5 * g * tt * tt; else { tt -= tFall; let h2 = hgt * 0.62; while (k < 6) { const tb = 2 * Math.sqrt(2 * h2 / g); if (tt < tb) { const vv = Math.sqrt(2 * g * h2); y = vv * tt - 0.5 * g * tt * tt; break; } tt -= tb; h2 *= 0.62; k++; } if (k >= 6) y = 0; }
      crust.position.copy(base).add(V(0, 0.015 + Math.max(0, y), 0)); crust.rotation.set(s * 6, 0, s * 3);
    } else { crust.position.copy(PLATE_L).add(V(0, 0.014, 0)); }
    if (t > tBends - 0.1 && t < tSnaps + 0.6) { const b = sstep(tBends - 0.1, tEdge + 0.1, t); const back = t > tSnaps - 0.05 ? Math.exp(-(t - tSnaps + 0.05) * 7) * Math.cos((t - tSnaps + 0.05) * 30) : 1; halfB.rotation.set(1.3 * b * back, 0, 0); }
  }
  if (t > tFreezes && t < tFreezes + 1.2) burst(frostFx, t, tFreezes, BUCKET.clone().add(V(0, 0.5, 0)), { life: 0.8, spread: 0.3, rise: 0.4, size: 0.06, op: 1, stagger: 0.4 });

  // ---------------------------------------------------------------- the brother-in-law
  const REL = L(3) + 0.35;  // lets go of the collar
  if (t < REL) {
    const joke = t > tSoup + 0.3;  // the silent beat: he freezes mid-shout and stares at us
    const p = BIL_GRAB; const turn = joke ? sstep(tSoup + 0.3, tSoup + 0.5, t) : 0;
    poseAt(bil, p, facing(p, HERO) + 0.85 + 0.45 * turn, {}); const chest = charles.root.localToWorld(V(0.13, 1.42, 0.1));
    const sh = joke ? 0 : (t > tGrabbed - 0.2 ? 0.035 : 0.018) * Math.sin(t * 24);
    bil.pose(P({ lh: toL(bil, chest.clone().add(V(0, sh, -0.06))), rh: toL(bil, chest.clone().add(V(0, sh + 0.05, 0.06))), lean: 0.18 }));
    face(bil, t, 0.6, joke ? { eyes: "dot", mouth: "flat", brow: 0.2, sweat: true } : t > tPaid - 0.1 && t < tSoup + 0.3 ? { eyes: "wide", mouth: Math.floor(t * 9) % 2 ? "shout" : "teeth", brow: -1.0, sweat: true } : { eyes: "wide", mouth: "teeth", brow: -1.0 });
  } else if (t < L(8)) { const wu = clamp((t - REL) / 1.2), wp = new THREE.Vector3().lerpVectors(BIL_GRAB, BIL_SIDE, easeIO(wu)); poseAt(bil, wp, wu < 1 ? facing(BIL_GRAB, BIL_SIDE) : facing(BIL_SIDE, HERO), { rh: [0.18, 1.85, 0.12], lh: [-0.18, 1.85, 0.12] }); face(bil, t, 0.6, { eyes: "closed", mouth: "frown", brow: -0.6 }); }
  else if (t < L(9)) { poseAt(bil, BIL_SIDE, facing(BIL_SIDE, HERO), { rh: [0.06, 1.75, 0.3], lh: [-0.25, 1.0, 0.2], nod: 0.25 }); face(bil, t, 0.6, t > tCrispy ? { eyes: "closed", mouth: "frown", brow: -1, sweat: true } : { eyes: "squint", mouth: "smirk", brow: 0.3 }); }
  else if (t < L(11)) { poseAt(bil, BIL_SIDE, facing(BIL_SIDE, HERO), { rh: [0.25, 1.75, 0.15], lh: [-0.25, 1.75, 0.15] }); face(bil, t, 0.6, { eyes: "wide", mouth: "o", brow: 1.0 }); }
  else { poseAt(bil, BIL_SIDE, facing(BIL_SIDE, V(0.2, 0, 1)), { rh: [0.3, 1.0, 0.3], lh: [-0.3, 1.0, 0.3] }); face(bil, t, 0.6, t > L(13) ? { eyes: "happy", mouth: "grin", brow: 0.5 } : { eyes: "dot", mouth: "smile", brow: 0.4 }); }

  // ---------------------------------------------------------------- the debt collector + the door
  const bangT = t < L(3) ? (t * 3.4) % 1 : 1;
  const open = sstep(DOOR_OPEN, DOOR_OPEN + 0.35, t);
  doorHinge.rotation.y = -0.04 * Math.max(0, 1 - bangT * 4) - 1.35 * open;
  if (t < DOOR_OPEN) {
    poseAt(collector, COL_OUT, PI / 2, {}); const fist = bangT < 0.25 ? 1 : 0;
    collector.pose(P({ rh: [0.15, 1.7 - 0.15 * fist, 0.38], lh: [-0.25, 1.0, 0.25], lean: 0.08 * fist }));
    face(collector, t, 0.9, t < L(3) ? { eyes: "squint", mouth: Math.floor(t * 8) % 2 ? "shout" : "teeth", brow: -1 } : { eyes: "squint", mouth: "frown", brow: -0.8 });
    collector.root.visible = t < L(4) + 0.5;
    if (t > tDebt1 - 0.3 && t < L(2) + 0.4) burst(bangFx, t, tDebt1 - 0.3, V(LEFT + 0.12, 1.4, DOOR_Z), { life: 0.5, spread: 0.2, rise: 0.15, size: 0.1, op: 0.5, stagger: 0.7 });
  } else {
    const u = clamp((t - (DOOR_OPEN + 0.15)) / 0.8), p = new THREE.Vector3().lerpVectors(V(LEFT - 0.4, 0, DOOR_Z), COL_IN, easeIO(u));
    poseAt(collector, p, u < 1 ? PI / 2 : facing(COL_IN, HERO), u < 1 ? {} : { rh: [0.25, 1.5, 0.45], lh: [-0.3, 1.0, 0.2] }); if (u < 1) collector.pose(walkPose(t * 8, 1));
    face(collector, t, 0.9, t > L(13) ? { eyes: "big", mouth: "o", brow: 0.8 } : { eyes: "squint", mouth: Math.floor(t * 8) % 2 ? "shout" : "teeth", brow: -1 });
    if (u >= 1 && t < L(13) + 0.5) { iou.visible = true; iou.scale.setScalar(1.5); iou.position.copy(collector.root.localToWorld(V(0.05, 1.55, 0.45))); iou.rotation.set(0, facing(COL_IN, HERO), 0); }
  }
  // the tire rolls in through the open door and leans by the stove
  const tr0 = tTire - 0.5, tru = clamp((t - tr0) / 1.3);
  tire.visible = t > tr0;
  if (tire.visible) { const a = V(LEFT - 0.5, 0.37, DOOR_Z), b = V(-0.4, 0.37, -1.35); const p = new THREE.Vector3().lerpVectors(a, b, easeOut(tru)); tire.position.copy(p); const ry = facing(a, b); tire.rotation.set(0, ry + PI / 2, 0); tire.rotateZ(-easeOut(tru) * 6.5 - (tru >= 1 ? 0 : 0)); if (tru >= 1) tire.rotation.x = 0;
    if (t > tTire + 0.6 && t < L(13) + 0.5) { tireTag.visible = true; const pp = showPop(tireTag, t, tTire + 0.6, 0.85); tireTag.position.copy(b).add(V(0, 0.85, 0.1)); } }

  // ---------------------------------------------------------------- the rival across the street
  const stand = t > RIV_STAND_T;
  if (!stand) { const rock = 0.06 * Math.sin(t * 2.5); poseAt(rival, RIV_CHAIR.clone().add(V(0, 0, 0)), RIV_RY, { hipY: 0.5, lean: -0.22 + rock, lf: [-0.14, 0.05, 0.5], rf: [0.14, 0.05, 0.55], kpoleL: [0, 1, 0.4], kpoleR: [0, 1, 0.4], rh: [0.2, 1.2, 0.35], lh: [-0.2, 1.0, 0.3] }); face(rival, t, 0.5, { eyes: "smug", mouth: "smirk", brow: 0.4 }); }
  else {
    const cracked = t > tFalls - 0.05;
    const laugh = t < L(7) ? Math.abs(Math.sin(t * 12)) : 0;
    const shiver = cracked ? 0.03 * Math.sin(t * 40) : 0;
    poseAt(rival, RIV_STAND.clone().add(V(0, 0, shiver)), RIV_RY,
      cracked ? { rh: [0.12, 1.35, 0.25], lh: [-0.12, 1.35, 0.25], lean: 0.05 + shiver } :
      t > tCoat - 0.6 ? { rh: [0.3, 1.25, 0.3], lh: [-0.2, 1.0, 0.25] } :
      t > L(6) && t < L(7) ? { rh: [0.2, 1.2, 0.35], lh: [-0.6, 1.5, 0.3], lean: -0.12 } : { rh: [0.2, 1.2, 0.35], lh: [-0.3, 1.0, 0.25], lean: -0.1 - 0.08 * laugh });
    if (t > L(6) && t < L(7)) rival.torso.rotation.x = -0.15 - 0.06 * laugh;
    face(rival, t, 0.5, cracked ? { eyes: "wide", mouth: "wavy", brow: 1.0, sweat: true, blush: true } : t > tCoat - 0.3 ? { eyes: "big", mouth: "o", brow: 0.8 } : t < L(7) ? { eyes: "happy", mouth: Math.floor(t * 9) % 2 ? "grin" : "talkA", brow: 0.6 } : { eyes: "smug", mouth: "smirk", brow: 0.4 });
    if (cracked) breath(breathR, rival, t, tFalls);
  }
  mug.visible = t < tCoat - 0.3 || !stand; mug.position.copy(rival.handWorld("r")).add(V(0, -0.04, 0)); mug.rotation.set(0, 0, 0);
  const crk = sstep(tCracks - 0.1, tCracks + 0.25, t);
  coat.forEach((c, k) => {
    c.cr.material.opacity = crk; c.p.position.copy(c.rest); c.p.rotation.set(0, 0, 0); c.p.visible = true;
    const fu = t - (tFalls - 0.05 + k * 0.06);
    if (fu > 0) { const dir = V(Math.sin(c.th), 0, Math.cos(c.th)); c.p.position.addScaledVector(dir, 0.35 * fu); c.p.position.y = c.rest.y - 4.9 * fu * fu; c.p.rotation.set(dir.z * fu * 3, 0, -dir.x * fu * 3); if (c.rest.y - 4.9 * fu * fu < -0.95) { c.p.position.y = -0.95; } }
  });
  coatCollar.visible = t < tFalls;
  if (t > tFalls - 0.1 && t < tFalls + 1.2) burst(shardFx, t, tFalls - 0.1, rival.root.localToWorld(V(0, 1.2, 0)), { life: 0.7, spread: 0.5, rise: 0.3, size: 0.06, op: 1, stagger: 0.2, gravity: 1.5 });

  // ---------------------------------------------------------------- the failed rubber goods
  const melt = sstep(tMelted - 0.1, tPuddles + 0.3, t);
  bootMelt.scale.set(1 + 0.15 * melt, 1 - 0.8 * melt, 1 + 0.15 * melt); bootMelt.rotation.z = 0.4 * melt; bootMelt.position.y = 0.48; puddle.scale.setScalar(0.3 + 1.3 * melt);
  if (t > tMelted && t < L(5)) burst(drips, t, tMelted, V(GOODS.x - 0.3, 0.5, GOODS.z + 0.28), { life: 0.5, spread: 0.08, rise: -0.45, size: 0.03, op: 1, stagger: 1.5, flatZ: 0.1, grow: 0 });
  const crk2 = sstep(tCracked - 0.15, tCracked + 0.1, t), split = sstep(tGlass - 0.1, tGlass + 0.25, t);
  crackDecal.material.opacity = crk2; crackDecal.visible = split < 0.05;
  bootL.position.set(GOODS.x + 0.3 - 0.07 * split, 0.48, GOODS.z + 0.1); bootL.rotation.set(0, 0, 0.5 * split);
  bootR.position.set(GOODS.x + 0.3 + 0.07 * split, 0.48, GOODS.z + 0.1); bootR.rotation.set(0, PI, -0.5 * split); bootR.visible = split > 0.01; bootL.scale.set(1, 1, 1);
  if (t > tGlass - 0.1 && t < tGlass + 0.9) burst(shardFx, t, tGlass - 0.1, V(GOODS.x + 0.3, 0.75, GOODS.z + 0.15), { life: 0.6, spread: 0.25, rise: 0.15, size: 0.04, op: 1, stagger: 0.1, gravity: 0.8 });
  const sag = sstep(tMailbags - 0.3, tHooks, t);
  bags.forEach((b, k) => { b.scale.set(1 - 0.12 * sag, 1 + 0.45 * sag, 1); b.rotation.z = 0.05 * Math.sin(t * 2 + k) * sag; });
  if (t > tDripping - 0.3 && t < L(5) + 0.6) burst(drips, t, tDripping - 0.3, V(GOODS.x, 1.35, GOODS.z + 0.2), { life: 0.6, spread: 0.45, rise: -0.9, size: 0.035, op: 1, stagger: 1.2, flatZ: 0.1, grow: 0 });

  // ---------------------------------------------------------------- subscribe ending
  if (t > tSub) burst(subFx, t, tSub, subBtn.position.clone().add(V(0, 0.15, 0)), { life: 0.9, spread: 0.6, rise: 0.7, size: 0.08, op: 1, stagger: 0.3 });
  const c0 = take(t);
  showPop(subSign, t, tSub + 0.05, 0.5); subSign.position.set(c0.look.x, c0.look.y + 1.0, c0.look.z + 0.3); subSign.lookAt(c0.pos);
  let c = { pos: c0.pos, look: c0.look, fov: c0.fov };
  [[tGlue + 0.15, 0.08], [tDoor1, 0.06], [tGrabbed, 0.08], [tBread, 0.08], [tEdges, 0.06], [tPuddles, 0.05], [tGlass, 0.08], [tLaughed, 0.06], [tFree, 0.06], [tSulfur, 0.06], [tSmoke, 0.06], [tCrust, 0.1], [tSnaps, 0.1], [tBouncing, 0.08], [tCracks, 0.08], [tApart, 0.1], [tDebt, 0.06], [tSub, 0.08]].forEach(([tp, a]) => (c = pulse(c, t, tp - 0.04, a)));
  [[tDoor1, 0.025], [tGrabbed, 0.03], [tApart, 0.03], [DOOR_OPEN + 0.3, 0.03]].forEach(([tp, a]) => (c = shake(c, t, tp, a)));
  return { ...c, mood: mood(t), center: V(1.5, 0, -1.0), shadow: 9 };
}

// ================================================================== thumbnail (?thumb)
const THUMB = new URLSearchParams(location.search).has("thumb");
function thumbText() {
  const g = octx; g.save(); g.textAlign = "center"; g.lineJoin = "round";
  const line = (txt, y, size, fill, stroke = "#14110f", sw = 0.2, rot = 0) => { g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, sans-serif`; g.lineWidth = size * sw; g.strokeStyle = stroke; g.strokeText(txt, 0, 0); g.fillStyle = fill; g.fillText(txt, 0, 0); g.restore(); };
  line("HE THREW GLUE", H * 0.09, 112, "#ffffff");
  line("ON A STOVE…", H * 0.155, 112, "#ffd23f");
  line("AND SAVED TIRES 🛞", H * 0.23, 92, "#ff9a4a", "#14110f", 0.2, -0.04);
  g.restore();
}
const thumbSeg = { t0: -1, t1: 1e9, show: [set], flash: 0, push: 0, hand: 0, setup: (t) => { const c = frame(tSnaps + 0.1); return { ...c, ...FR(tg(0.2, 1.95, -1.85), 2.6, -32, 4, 46) }; } };

installFrames({
  segments: THUMB ? [thumbSeg] : [{ t0: -1, t1: DUR + 1, show: [set], setup: (t) => frame(t), push: 0 }],
  allSets: [set], flash: false, post: THUMB ? thumbText : null,
  warm: THUMB || new URLSearchParams(location.search).has("nowarm") ? [] : [0.3, 1.5, 3.4, 6, 8.2, 9.8, 12.5, 15.5, 17, 20, 23.3, 25.5, 27.5, 30, 31.5, 33.8, 36.5, 39, 42.5, 46.8],
});
