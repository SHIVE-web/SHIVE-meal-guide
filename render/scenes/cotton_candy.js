// Cotton Candy (Nashville 1897 -> St. Louis 1904): a dentist, Dr. William Morrison, spun sugar into clouds in a
// screaming machine right in his own waiting room. Take 1 (one continuous move): the dentist office, the nurse
// grabbing his collar, the patients running, a fly-through of the window to the candy maker across the street, and
// John Wharton tasting the first cloud. Take 2: the 1904 World's Fair booth "FAIRY FLOSS 25c", the line that
// wraps the building, 68,655 boxes, the jaw on the floor, how the machine works, the second dentist who named it
// "cotton candy", and SUBSCRIBE on the booth counter.
import {
  THREE, W, H, DUR, clamp, lerp, sstep, easeIO, easeOut, V, mulberry, popIn, wt, LS,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS,
  makeStick, blinkAt, signText, makeBoard, redrawBoard, makePuffs, burst,
  P, walkPose, cam, makeRig, installFrames, octx, moodTrack, LOOK, glowSprite, HEAD_R,
} from "../lib/core.js";
LOOK.skewLines = true;

const PI = Math.PI;
Object.assign(MOODS, {
  office97: { top: 0x6a8ab8, bot: 0xffe0b0, sun: 0xffe2b0, sunI: 2.9, sunDir: [9, 3.6, 7], hemiS: 0xfff0dc, hemiG: 0x7a4a30, hemiI: 0.5, fog: 0x9ab0c8, fogN: 45, fogF: 160, exp: 1.08, sunSky: [1, 0.35, 0.2], stars: 0 },
  street97: { top: 0x4a8ae0, bot: 0xffe4c0, sun: 0xffe6b8, sunI: 2.7, sunDir: [5, 9, 3], hemiS: 0xe8f2ff, hemiG: 0x7a5a3a, hemiI: 0.6, fog: 0xb8cce0, fogN: 40, fogF: 160, exp: 1.06, sunSky: [0.4, 0.6, -1], stars: 0 },
  fair04: { top: 0x3a86e0, bot: 0xffe8c8, sun: 0xffe0b0, sunI: 2.9, sunDir: [9, 4.2, 7], hemiS: 0xe8f4ff, hemiG: 0x7a6a4a, hemiI: 0.55, fog: 0xcfe0f0, fogN: 40, fogF: 170, exp: 1.06, sunSky: [-0.4, 0.3, -1], stars: 0 },
  fairDim: { top: 0x2a3a70, bot: 0xc89a8a, sun: 0xffc890, sunI: 2.2, sunDir: [9, 3.2, 7], hemiS: 0xb8c0e8, hemiG: 0x4a3a3a, hemiI: 0.4, fog: 0x8a90b0, fogN: 40, fogF: 170, exp: 0.9, sunSky: [-0.4, 0.3, -1], stars: 0 },
});

// ================================================================== textures + materials
const T = {};
T.tiles = canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#2fb8a8" : "#fff4dc"; g.fillRect(x * 32, y * 32, 32, 32); } speckle(g, w, h, 300, ["#c8b890", "#1a7a70"], 1, 2, 0.25); }, [7, 7]);
T.paper = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#9ff0d8"; g.fillRect(0, 0, w, h); g.fillStyle = "#c4fae8"; for (let k = 0; k < 8; k++) g.fillRect(k * 32, 0, 12, h); g.fillStyle = "#ff8ab8"; for (let k = 0; k < 20; k++) { g.beginPath(); g.arc((k * 67) % w + 10, (k * 41) % h, 3.5, 0, 7); g.fill(); } }, [6, 2]);
T.wains = canvasTex(256, 128, (g, w, h) => { g.fillStyle = "#ff7a6a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#c84a3a"; g.lineWidth = 6; for (let k = 0; k < 4; k++) g.strokeRect(k * 64 + 8, 12, 48, h - 24); }, [6, 1]);
T.cobble = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#c8a878"; g.fillRect(0, 0, w, h); const r = mulberry(3); for (let k = 0; k < 140; k++) { g.fillStyle = ["#b89868", "#d8b888", "#a88858"][k % 3]; g.beginPath(); g.ellipse(r() * w, r() * h, 9 + r() * 6, 7 + r() * 4, r() * 3, 0, 7); g.fill(); } }, [8, 8]);
T.brick = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#d8664a"; g.fillRect(0, 0, w, h); g.fillStyle = "#f0e0d0"; for (let y = 0; y < 16; y++) { g.fillRect(0, y * 16, w, 2); for (let x = 0; x < 8; x++) g.fillRect(((x * 32) + (y % 2) * 16) % w, y * 16, 2, 16); } speckle(g, w, h, 200, ["#a84a3a", "#e8846a"], 1, 3, 0.4); }, [3, 3]);
T.pave = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#efe2c4"; g.fillRect(0, 0, w, h); g.strokeStyle = "#d8c8a0"; g.lineWidth = 3; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, h); g.moveTo(0, k * 64); g.lineTo(w, k * 64); g.stroke(); } speckle(g, w, h, 200, ["#d0c098", "#fff6e0"], 1, 3, 0.4); }, [14, 14]);
T.stripes = canvasTex(256, 128, (g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#ffffff" : "#ff6aa8"; g.fillRect(k * 32, 0, 32, h); } }, [1, 1]);
T.stripesY = canvasTex(256, 128, (g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#ffffff" : "#ffc83a"; g.fillRect(k * 32, 0, 32, h); } }, [1, 1]);
const MAT = {
  tiles: new THREE.MeshStandardMaterial({ map: T.tiles, roughness: 0.35 }),
  paper: new THREE.MeshStandardMaterial({ map: T.paper, roughness: 0.9 }),
  wains: new THREE.MeshStandardMaterial({ map: T.wains, roughness: 0.6 }),
  cobble: new THREE.MeshStandardMaterial({ map: T.cobble, roughness: 0.95 }),
  brick: new THREE.MeshStandardMaterial({ map: T.brick, roughness: 0.9 }),
  pave: new THREE.MeshStandardMaterial({ map: T.pave, roughness: 0.9 }),
  stripes: new THREE.MeshStandardMaterial({ map: T.stripes, roughness: 0.7 }),
  stripesY: new THREE.MeshStandardMaterial({ map: T.stripesY, roughness: 0.7, side: THREE.DoubleSide }),
  wood: M.std(0xa8582a, { roughness: 0.55 }),
  purple: M.std(0x8a4ac8, { roughness: 0.45 }),
  iron: M.std(0x3a3a48, { roughness: 0.35, metalness: 0.7 }),
  brass: M.std(0xd8a840, { roughness: 0.3, metalness: 0.85 }),
  steel: M.std(0xd8dce4, { roughness: 0.2, metalness: 0.9 }),
  red: M.std(0xe8303a, { roughness: 0.4 }),
  leather: M.std(0xd8283a, { roughness: 0.35 }),
  white: M.std(0xfff8f0, { roughness: 0.5 }),
  pink: M.std(0xff7eb6, { roughness: 0.85, emissive: 0xff4a98, emissiveIntensity: 0.35 }),
  pinkL: M.std(0xffb8d8, { roughness: 0.9, emissive: 0xff7ab8, emissiveIntensity: 0.3 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xeef6ff, roughness: 0.05, transparent: true, opacity: 0.35 }),
  burlap: M.std(0xe8d4a8, { roughness: 1.0 }),
  blue: M.std(0x2b8eff, { roughness: 0.2, metalness: 0.6, emissive: 0x1a5ad8, emissiveIntensity: 0.35 }),
  dark: M.std(0x1a1a1e, { roughness: 0.4 }),
  cream: M.std(0xfff1c9, { roughness: 0.7 }),
  green: M.std(0x5ac87a, { roughness: 0.6 }),
  gold: M.std(0xffc83a, { roughness: 0.25, metalness: 0.9, emissive: 0x8a5a00, emissiveIntensity: 0.3 }),
};

// ================================================================== helpers
const hide = (pool) => pool.forEach((p) => (p.s.visible = false));
const adopt = (pool, parent) => pool.forEach((p) => { scene.remove(p.s); parent.add(p.s); });
const face = (ch, t, seed, f) => ch.setFace(Object.assign({}, f, blinkAt(t, seed) && !f.eyes ? { eyes: "closed" } : {}), f.look || { x: 0, y: 0 });
const FR = (tg, d, az, el, fov = 46) => { const a = az * PI / 180, e = el * PI / 180; return cam(tg.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d)), tg.clone(), fov); };
const K = (t, tgt, d, az, el, fov = 46) => ({ t, c: FR(tgt, d * 1.85, az, el, fov) });
const KC = (t, pos, look, fov = 46) => ({ t, c: cam(pos, look, fov) });
function pulse(c, t, tp, a, dur = 0.45) { const u = (t - tp) / dur; if (u > 0 && u < 1) { const k = u < 0.2 ? easeOut(u / 0.2) : 1 - easeIO((u - 0.2) / 0.8); c.fov *= 1 - a * k; } return c; }
function poseAt(ch, pos, ry) { ch.root.visible = true; ch.root.position.copy(pos); ch.root.rotation.set(0, ry, 0); ch.root.updateMatrixWorld(true); }
const facing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const tg = (x, y, z) => V(x, y, z);
const toL = (ch, w) => { const v = ch.root.worldToLocal(w.clone()); return [v.x, v.y, v.z]; };
function showPop(b, t, t0, s = 1) { const p = popIn(t, t0, 0.3); b.visible = p > 0.01; b.scale.setScalar(Math.max(0.01, p) * s); return p; }
const mouthW = (ch) => ch.headG.localToWorld(V(0, -0.13, 0.44));
const head = (p, y = 1.85) => p.clone().add(V(0, y, 0));
const vl = (a, b, u) => new THREE.Vector3().lerpVectors(a, b, u);
const SIT = { hipY: 0.5, lf: [-0.13, 0.04, 0.42], rf: [0.13, 0.04, 0.42], lh: [-0.22, 0.6, 0.25], rh: [0.22, 0.6, 0.25] };

// a fluffy glowing pink cloud of cotton candy (radius ~r) with an optional paper cone
function makeCloud(parent, r = 0.15, cone = true, seed = 1) {
  const g = new THREE.Group(); parent.add(g); const rn = mulberry(seed);
  const inner = new THREE.Group(); g.add(inner);
  for (let k = 0; k < 9; k++) { const s = mesh(new THREE.SphereGeometry(r * (0.5 + rn() * 0.35), 16, 12), k % 3 ? MAT.pink : MAT.pinkL); const a = k * 2.1, e = rn() * 1.2 - 0.4; s.position.set(Math.cos(a) * r * 0.55, Math.sin(e) * r * 0.5, Math.sin(a) * r * 0.55); inner.add(s); }
  const core = mesh(new THREE.SphereGeometry(r * 0.75, 18, 14), MAT.pink); inner.add(core); withOutline(core, 0.004);
  const gl = glowSprite(0xff8ac8, r * 4.2, TEX.glowWhite, g); gl.material.opacity = 0.35;
  if (cone) { const c = mesh(new THREE.ConeGeometry(r * 0.32, r * 1.9, 14), MAT.cream); c.rotation.x = PI; c.position.y = -r * 1.5; g.add(c); withOutline(c, 0.003); }
  g.userData.inner = inner; return g;
}
// a cute 3D tooth buddy with a face
function toothFace(kind) { return canvasTex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.fillStyle = "#1a1410";
  if (kind === "scared") { for (const x of [42, 86]) { g.fillStyle = "#fff"; g.beginPath(); g.arc(x, 52, 16, 0, 7); g.fill(); g.strokeStyle = "#1a1410"; g.lineWidth = 4; g.stroke(); g.fillStyle = "#1a1410"; g.beginPath(); g.arc(x, 55, 7, 0, 7); g.fill(); } g.beginPath(); g.ellipse(64, 92, 12, 15, 0, 0, 7); g.fill(); }
  else { for (const x of [42, 86]) { g.beginPath(); g.ellipse(x, 54, 10, 13, 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x + 4, 49, 4, 0, 7); g.fill(); g.fillStyle = "#1a1410"; } g.lineWidth = 6; g.strokeStyle = "#1a1410"; g.beginPath(); g.moveTo(48, 82); g.quadraticCurveTo(64, 98, 80, 82); g.stroke(); }
  g.fillStyle = "rgba(255,110,140,0.6)"; for (const x of [22, 106]) { g.beginPath(); g.arc(x, 74, 11, 0, 7); g.fill(); } }); }
const TFM = { happy: new THREE.MeshBasicMaterial({ map: toothFace("happy"), transparent: true, depthWrite: false }), scared: new THREE.MeshBasicMaterial({ map: toothFace("scared"), transparent: true, depthWrite: false }) };
function makeTooth(parent, s = 1) {
  const g = new THREE.Group(); parent.add(g); g.scale.setScalar(s);
  const crown = mesh(new THREE.SphereGeometry(0.1, 20, 16), MAT.white); crown.scale.set(1.15, 0.9, 0.9); crown.position.y = 0.12; g.add(crown); withOutline(crown, 0.004);
  for (const sx of [-1, 1]) { const r = mesh(new THREE.ConeGeometry(0.045, 0.14, 12), MAT.white); r.rotation.x = PI; r.rotation.z = sx * 0.25; r.position.set(sx * 0.05, 0.03, 0); g.add(r); withOutline(r, 0.003); }
  const fc = mesh(new THREE.PlaneGeometry(0.13, 0.13), TFM.happy, false, false); fc.position.set(0, 0.12, 0.092); g.add(fc); g.userData.face = fc;
  return g;
}
// the head mirror every dentist wears: a band and a shiny blue disc
function addMirror(ch) {
  const band = mesh(new THREE.TorusGeometry(HEAD_R * 1.01, 0.018, 8, 40), MAT.dark); band.rotation.x = PI / 2 - 0.25; band.position.y = 0.13; ch.headG.add(band);
  const d = cyl(0.11, 0.11, 0.018, MAT.blue, 0, 0.27, HEAD_R * 0.9, ch.headG, 28); d.rotation.x = PI / 2 - 0.45; withOutline(d, 0.006);
  const hole = cyl(0.025, 0.025, 0.02, MAT.dark, 0, 0.27, HEAD_R * 0.9 + 0.004, ch.headG, 12); hole.rotation.x = PI / 2 - 0.45;
  const gl = glowSprite(0x8ac8ff, 0.28, TEX.glowWhite, ch.headG); gl.position.set(0, 0.28, HEAD_R + 0.02); gl.material.opacity = 0.5;
}
const signBoard = (parent, w, h, txt, col, size = 0.55, fg = "#ffffff") => makeBoard(w, h, (g, ww, hh) => { g.clearRect(0, 0, ww, hh); g.fillStyle = col; g.beginPath(); g.roundRect(4, 4, ww - 8, hh - 8, 26); g.fill(); g.lineWidth = 8; g.strokeStyle = "#ffffff"; g.stroke(); signText(g, txt, ww / 2, hh / 2 + 6, hh * size, fg, null); }, { frame: false, glow: 0.9, parent, transparent: true });

// ================================================================== TAKE A: the 1897 dentist office + the street
const setA = new THREE.Group(); scene.add(setA);
const BACK = -3.0, LX = -3.2, RX = 6.2;
const WX0 = 2.7, WX1 = 4.8, WY0 = 0.85, WY1 = 2.75;
{
  const fl = mesh(new THREE.PlaneGeometry(RX - LX, 7), MAT.tiles, false, true); fl.rotation.x = -PI / 2; fl.position.set((RX + LX) / 2, 0, 0.5); setA.add(fl);
  // back wall with a big open window to the street
  const wall = (x0, x1, y0, y1, mat = MAT.paper) => { const m = mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), mat, false, true); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, BACK); setA.add(m); return m; };
  wall(LX, WX0, 1.0, 3.3); wall(WX1, RX, 1.0, 3.3); wall(WX0, WX1, WY1, 3.3);
  wall(LX, RX, 0, 1.0, MAT.wains);
  // outside face of the wall around the window (seen from the street)
  { const o = mesh(new THREE.PlaneGeometry(RX - LX, 3.6), MAT.brick, false, true); o.rotation.y = PI; o.position.set((RX + LX) / 2, 1.8, BACK - 0.12); setA.add(o); }
  for (const [x, ry] of [[LX, PI / 2], [RX, -PI / 2]]) { const w = mesh(new THREE.PlaneGeometry(7, 3.3), MAT.paper, false, true); w.rotation.y = ry; w.position.set(x, 1.65, 0.5); setA.add(w); }
  const ceil = mesh(new THREE.PlaneGeometry(RX - LX, 7), M.std(0xfff0d8, { roughness: 0.9 })); ceil.rotation.x = PI / 2; ceil.position.set((RX + LX) / 2, 3.3, 0.5); setA.add(ceil);
  box(RX - LX, 0.06, 0.06, MAT.wood, (RX + LX) / 2, 1.02, BACK + 0.04, setA);
  // window frame
  for (const [w, h, x, y] of [[WX1 - WX0 + 0.16, 0.1, (WX0 + WX1) / 2, WY0], [WX1 - WX0 + 0.16, 0.1, (WX0 + WX1) / 2, WY1], [0.1, WY1 - WY0, WX0, (WY0 + WY1) / 2], [0.1, WY1 - WY0, WX1, (WY0 + WY1) / 2]]) { const b = box(w, h, 0.22, MAT.wood, x, y, BACK, setA); withOutline(b, 0.004); }
  box(WX1 - WX0 + 0.3, 0.06, 0.3, MAT.wood, (WX0 + WX1) / 2, WY0 - 0.02, BACK + 0.12, setA);
  // hanging gas lamps
  for (const x of [-1.2, 1.4, 4.0]) { cyl(0.006, 0.006, 0.6, MAT.dark, x, 3.0, -1.2, setA, 6); const b = mesh(new THREE.SphereGeometry(0.08, 14, 10), M.std(0xfff4d0, { emissive: 0xffd890, emissiveIntensity: 1.8 })); b.position.set(x, 2.62, -1.2); setA.add(b); const sh = mesh(new THREE.ConeGeometry(0.22, 0.16, 18, 1, true), M.std(0xff7eb6, { side: THREE.DoubleSide })); sh.position.set(x, 2.74, -1.2); setA.add(sh); glowSprite(0xffd890, 0.75, TEX.glowWarm, setA).position.set(x, 2.6, -1.2); }
}
// the street outside: cobbles, sidewalk, the candy shop across the road, brick neighbours
const SHOP = V(3.75, 0, -8.6);
{
  const st = mesh(new THREE.PlaneGeometry(20, 12), MAT.cobble, false, true); st.rotation.x = -PI / 2; st.position.set(2, -0.01, -9); setA.add(st);
  const sw = box(20, 0.12, 1.6, MAT.pave, 2, 0.06, SHOP.z + 0.8, setA);
  const fac = box(4.4, 4.0, 0.3, M.std(0xff8ab8, { roughness: 0.7 }), SHOP.x, 2.0, SHOP.z - 0.15, setA); withOutline(fac, 0.006);
  box(4.6, 0.25, 0.4, MAT.white, SHOP.x, 4.05, SHOP.z - 0.1, setA);
  // display window with jars
  box(2.2, 1.5, 0.05, MAT.glass, SHOP.x - 0.8, 1.35, SHOP.z + 0.02, setA);
  for (let k = 0; k < 6; k++) { const j = cyl(0.12, 0.12, 0.3, MAT.glass, SHOP.x - 1.6 + k * 0.32, 0.85, SHOP.z - 0.05, setA, 16); const c = cyl(0.11, 0.11, 0.2, M.std([0xff3a5a, 0x3a8aff, 0xffc83a, 0x5ac87a, 0xff7eb6, 0xa85aff][k], { emissive: 0x2a1a1a }), SHOP.x - 1.6 + k * 0.32, 0.8, SHOP.z - 0.05, setA, 16); }
  box(0.9, 2.1, 0.06, M.std(0x7a3a1a), SHOP.x + 1.2, 1.05, SHOP.z + 0.02, setA);
  // striped awning
  const aw = mesh(new THREE.PlaneGeometry(4.4, 1.1), MAT.stripesY); aw.position.set(SHOP.x, 2.75, SHOP.z + 0.5); aw.rotation.x = -1.0; setA.add(aw);
  const sg = makeBoard(3.2, 0.7, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.strokeStyle = "#ffc83a"; g.lineWidth = 18; g.strokeRect(9, 9, w - 18, h - 18); signText(g, "CANDY SHOP 🍬", w / 2, h / 2 + 8, h * 0.5, "#ff4a8a", "#ffffff"); }, { frame: false, glow: 0.8, parent: setA }); sg.position.set(SHOP.x, 3.55, SHOP.z + 0.03);
  // neighbours
  for (const [x, wdt, hgt, col] of [[-0.6, 4.2, 4.6, null], [8.3, 4.6, 5.2, 0x8ac8ff]]) { const b = box(wdt, hgt, 0.6, col ? M.std(col, { roughness: 0.8 }) : MAT.brick, x, hgt / 2, SHOP.z - 0.3, setA); withOutline(b, 0.006);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) box(0.6, 0.8, 0.05, M.std(0xfff4c8, { emissive: 0xffd890, emissiveIntensity: 0.3 }), x - wdt / 2 + 0.8 + c * (wdt - 1.6) / 2, 1.6 + r * 1.6, SHOP.z + 0.02, setA); }
  // lamp post + a little horse-hitching rail
  cyl(0.05, 0.06, 3.0, MAT.iron, 1.2, 1.5, SHOP.z + 1.3, setA, 10); const lp = mesh(new THREE.SphereGeometry(0.14, 12, 10), M.std(0xfff4d0, { emissive: 0xffe0a0, emissiveIntensity: 1.2 })); lp.position.set(1.2, 3.05, SHOP.z + 1.3); setA.add(lp);
}
// office furniture: dentist chair, bench for patients, posters, calendar, shelves
const MACH = V(1.35, 0, -1.05);
const CAL = V(-2.75, 1.78, BACK + 0.03);
const BENCH = V(-1.7, 0, -2.45);
{
  // dentist chair
  const ch = new THREE.Group(); ch.position.set(-0.05, 0, -2.25); setA.add(ch);
  cyl(0.18, 0.28, 0.5, MAT.iron, 0, 0.25, 0, ch, 16); const seat = box(0.62, 0.14, 0.6, MAT.leather, 0, 0.56, 0.05, ch); withOutline(seat, 0.005);
  const bk = box(0.6, 0.85, 0.14, MAT.leather, 0, 1.0, -0.28, ch); bk.rotation.x = -0.25; withOutline(bk, 0.005);
  const hr = box(0.3, 0.16, 0.14, MAT.leather, 0, 1.52, -0.42, ch); hr.rotation.x = -0.25;
  for (const s of [-1, 1]) box(0.08, 0.08, 0.5, MAT.brass, s * 0.33, 0.75, 0.05, ch);
  const spit = cyl(0.16, 0.08, 0.14, MAT.steel, 0.55, 0.85, -0.1, ch, 20); cyl(0.03, 0.03, 0.8, MAT.brass, 0.55, 0.42, -0.1, ch, 8);
  // bench
  const b = box(1.6, 0.08, 0.45, MAT.wood, BENCH.x, 0.46, BENCH.z, setA); withOutline(b, 0.004); box(1.6, 0.5, 0.06, MAT.wood, BENCH.x, 0.75, BENCH.z - 0.22, setA);
  for (const dx of [-0.7, 0.7]) box(0.06, 0.46, 0.4, MAT.wood, BENCH.x + dx, 0.23, BENCH.z, setA);
  // posters + sign
  const ds = makeBoard(1.8, 0.5, (g, w, h) => { g.fillStyle = "#2a3a6a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#ffc83a"; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14); signText(g, "DR. W. MORRISON · DENTIST", w / 2, h / 2 + 6, h * 0.36, "#ffe08a", null); }, { frame: false, glow: 0.7, parent: setA }); ds.position.set(-1.6, 2.55, BACK + 0.03);
  const tp = makeBoard(0.7, 0.9, (g, w, h) => { g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#2b8eff"; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = "#ffffff"; g.strokeStyle = "#1a1410"; g.lineWidth = 8; g.beginPath(); g.moveTo(w * 0.25, h * 0.3); g.quadraticCurveTo(w * 0.5, h * 0.18, w * 0.75, h * 0.3); g.lineTo(w * 0.7, h * 0.62); g.lineTo(w * 0.6, h * 0.62); g.lineTo(w * 0.5, h * 0.46); g.lineTo(w * 0.4, h * 0.62); g.lineTo(w * 0.3, h * 0.62); g.closePath(); g.fill(); g.stroke();
    signText(g, "BRUSH DAILY!", w / 2, h * 0.84, h * 0.09, "#e8303a", null); }, { frame: false, glow: 0.6, parent: setA }); tp.position.set(0.55, 2.05, BACK + 0.03);
  // shelf with jars of SUGAR and tools
  const sh = box(1.3, 0.05, 0.26, MAT.wood, -0.1, 1.75, BACK + 0.14, setA); withOutline(sh, 0.003);
  for (let k = 0; k < 4; k++) { cyl(0.08, 0.08, 0.22, MAT.glass, -0.55 + k * 0.3, 1.89, BACK + 0.14, setA, 14); cyl(0.07, 0.07, 0.14, MAT.white, -0.55 + k * 0.3, 1.85, BACK + 0.14, setA, 14); }
  // plants
  for (const [x, z, s] of [[-2.8, BACK + 0.4, 1.1], [5.7, BACK + 0.4, 1.0]]) {
    const p = new THREE.Group(); p.position.set(x, 0, z); p.scale.setScalar(s); setA.add(p);
    cyl(0.14, 0.11, 0.26, M.std(0x2b8eff, { roughness: 0.6 }), 0, 0.13, 0, p, 18); const r = mulberry(x * 10 | 0);
    for (let k = 0; k < 9; k++) { const l = mesh(new THREE.SphereGeometry(0.09, 10, 8), M.std([0x4aa84a, 0x6ac85a, 0x3a8a3a][k % 3], { roughness: 0.7 })); l.scale.set(0.5, 1.4, 0.25); const a = k * 0.7; l.position.set(Math.cos(a) * 0.08, 0.38 + r() * 0.15, Math.sin(a) * 0.08); l.rotation.set(Math.sin(a) * 0.6, a, Math.cos(a) * 0.6); p.add(l); }
  }
}
const cal = makeBoard(0.5, 0.62, (g, w, h, st) => {
  g.fillStyle = "#f8f4ec"; g.fillRect(0, 0, w, h); g.fillStyle = "#e8303a"; g.fillRect(0, 0, w, h * 0.3);
  signText(g, "NASHVILLE", w / 2, h * 0.17, h * 0.085, "#ffffff", null); signText(g, "1897", w / 2, h * 0.58, h * 0.26, "#2a2a3a", null);
  g.fillStyle = "#c8c0b0"; for (let c = 0; c < 7; c++) g.fillRect(w * (0.08 + c * 0.125), h * 0.82, w * 0.08, h * 0.06);
}, { frame: false, glow: 0.55, parent: setA }); cal.position.copy(CAL);

// the screaming sugar machine: iron pedestal, a wide steel bowl, a spinning head, a big flywheel with a crank
const mach = new THREE.Group(); mach.position.copy(MACH); setA.add(mach);
const spinHead = new THREE.Group(); const flywheel = new THREE.Group();
const FLY = V(0.5, 0.72, -0.3);   // flywheel centre (machine-local), turns in the y-z plane
{
  const p = cyl(0.14, 0.26, 0.78, MAT.iron, 0, 0.39, 0, mach, 20); withOutline(p, 0.006);
  const bowl = mesh(new THREE.CylinderGeometry(0.5, 0.36, 0.26, 36, 1, true), M.std(0xd8dce4, { roughness: 0.2, metalness: 0.85, side: THREE.DoubleSide })); bowl.position.y = 0.92; mach.add(bowl); withOutline(bowl, 0.006);
  cyl(0.36, 0.36, 0.02, MAT.steel, 0, 0.8, 0, mach, 36);
  const rim = mesh(new THREE.TorusGeometry(0.5, 0.025, 8, 40), MAT.brass); rim.rotation.x = PI / 2; rim.position.y = 1.05; mach.add(rim);
  spinHead.position.y = 0.92; mach.add(spinHead);
  const hd = cyl(0.09, 0.09, 0.12, MAT.brass, 0, 0, 0, spinHead, 18); withOutline(hd, 0.004);
  for (let k = 0; k < 8; k++) { const a = k * PI / 4; const h2 = mesh(new THREE.SphereGeometry(0.012, 6, 5), MAT.dark); h2.position.set(Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09); spinHead.add(h2); }
  // drive: motor box, belt, flywheel with crank handle
  const mb = box(0.36, 0.3, 0.3, M.std(0x2b8eff, { roughness: 0.4 }), 0.42, 0.15, -0.3, mach); withOutline(mb, 0.005);
  const gauge = cyl(0.07, 0.07, 0.02, MAT.white, 0.42, 0.2, -0.14, mach, 18); gauge.rotation.x = PI / 2;
  flywheel.position.copy(FLY); mach.add(flywheel);
  const fw = mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 32), MAT.red); fw.rotation.y = PI / 2; flywheel.add(fw); withOutline(fw, 0.004);
  for (let k = 0; k < 4; k++) { const s = box(0.02, 0.38, 0.02, MAT.iron, 0, 0, 0, flywheel); s.rotation.x = k * PI / 4; }
  const arm = box(0.03, 0.03, 0.18, MAT.iron, 0.04, 0, 0.09, flywheel); const kn = cyl(0.025, 0.025, 0.1, MAT.wood, 0.09, 0, 0.18, flywheel, 10); kn.rotation.z = PI / 2;
  const chim = cyl(0.04, 0.05, 0.5, MAT.brass, -0.38, 1.0, -0.2, mach, 12);
  const sign = makeBoard(0.5, 0.16, (g, w, h) => { g.fillStyle = "#ffc83a"; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 20); g.fill(); signText(g, "SUGAR SPINNER", w / 2, h / 2 + 4, h * 0.46, "#2a1a10", null); }, { frame: false, glow: 0.7, parent: mach, transparent: true }); sign.position.set(0, 0.52, 0.27);
}
const bowlCloud = makeCloud(mach, 0.2, false, 3); bowlCloud.position.set(0, 1.0, 0);
// hook prop: the giant sugar sack
const sack = new THREE.Group(); setA.add(sack);
{ const s = mesh(new THREE.SphereGeometry(0.28, 20, 16), MAT.burlap); s.scale.set(0.9, 1.15, 0.7); sack.add(s); withOutline(s, 0.005);
  const tie = cyl(0.07, 0.1, 0.12, MAT.burlap, 0, 0.36, 0, sack, 12);
  const lb = makeBoard(0.3, 0.16, (g, w, h) => { g.fillStyle = "#fff8e8"; g.fillRect(0, 0, w, h); signText(g, "SUGAR", w / 2, h / 2 + 4, h * 0.55, "#e8303a", null); }, { frame: false, glow: 0.6, parent: sack }); lb.position.set(0, 0, 0.2); }
// Wharton's cloud on a cone, a mug of coffee? no: the nurse's clipboard
const whCloud = makeCloud(setA, 0.13, true, 7);
const tooth = makeTooth(setA, 1.0); tooth.position.set(-0.45, 1.78, BACK + 0.16);
const sugarFx = makePuffs(16, TEX.glowWhite, 0xffffff, THREE.AdditiveBlending); adopt(sugarFx, setA);
const pinkSmoke = makePuffs(18, TEX.smoke, 0xff9ac8); adopt(pinkSmoke, setA);
const steam = makePuffs(12, TEX.smoke, 0xffffff); adopt(steam, setA);
const sparkA = makePuffs(16, TEX.glowWhite, 0xffe08a, THREE.AdditiveBlending); adopt(sparkA, setA);
const pinkSpark = makePuffs(18, TEX.glowWhite, 0xff8ac8, THREE.AdditiveBlending); adopt(pinkSpark, setA);
const motes = makePuffs(14, TEX.glowWhite, 0xfff4d0, THREE.AdditiveBlending); adopt(motes, setA);
{ const beam = mesh(new THREE.PlaneGeometry(1.6, 3.2), new THREE.MeshBasicMaterial({ map: TEX.glowWarm, color: 0xfff0c0, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }), false, false);
  beam.position.set((WX0 + WX1) / 2 - 0.4, 1.1, BACK + 1.3); beam.rotation.set(-0.5, -0.3, -0.4); setA.add(beam); }
glowSprite(0xfff0c8, 2.2, TEX.glowWarm, setA).position.set((WX0 + WX1) / 2, (WY0 + WY1) / 2, BACK + 0.2);
{ const l = new THREE.PointLight(0xffe8c0, 2, 7, 1.4); l.position.set(1.2, 2.6, -0.4); setA.add(l); }
const machLight = new THREE.PointLight(0xff7ab8, 0, 3, 1.6); machLight.position.set(MACH.x, 1.4, MACH.z + 0.2); setA.add(machLight);

// ================================================================== TAKE B: the 1904 World's Fair
const setB = new THREE.Group(); scene.add(setB);
const BOOTH = V(0, 0, -1.5), CTOP = 1.0, CFRONT = BOOTH.z + 0.38;
const EASEL = V(-2.05, 1.55, -1.25);
{
  const gr = mesh(new THREE.PlaneGeometry(40, 30), MAT.pave, false, true); gr.rotation.x = -PI / 2; gr.position.set(0, 0, -6); setB.add(gr);
  // the pavilion: columns, frieze, a golden dome
  const PZ = -9.5;
  const body = box(15, 5.0, 3, M.std(0xfaf4e8, { roughness: 0.8 }), 0, 2.5, PZ - 1.5, setB); withOutline(body, 0.008);
  for (let k = 0; k < 12; k++) { const c = cyl(0.22, 0.25, 4.2, MAT.white, -6.6 + k * 1.2, 2.1, PZ + 0.3, setB, 14); withOutline(c, 0.005); }
  box(15.2, 0.6, 0.8, M.std(0xfff0d0, { roughness: 0.7 }), 0, 4.5, PZ + 0.2, setB);
  const dome = mesh(new THREE.SphereGeometry(2.6, 32, 16, 0, PI * 2, 0, PI / 2), MAT.gold); dome.position.set(0, 5.0, PZ - 1.5); setB.add(dome); withOutline(dome, 0.01);
  const fr = makeBoard(7, 0.55, (g, w, h) => { g.fillStyle = "#2a3a8a"; g.fillRect(0, 0, w, h); signText(g, "1904 WORLD'S FAIR · ST. LOUIS", w / 2, h / 2 + 6, h * 0.55, "#ffe08a", null); }, { frame: false, glow: 0.7, parent: setB }); fr.position.set(0, 4.5, PZ + 0.62);
  for (const x of [-6, 6]) { cyl(0.04, 0.04, 2.2, MAT.dark, x, 6.1, PZ - 1.5, setB, 8); const fl = box(0.9, 0.55, 0.02, M.std(x < 0 ? 0xe8303a : 0x2b8eff, { side: THREE.DoubleSide }), x + 0.45, 6.9, PZ - 1.5, setB); }
  // bunting
  const cols = [0xe8303a, 0x2b8eff, 0xffc83a, 0xff7eb6, 0x5ac87a];
  for (const [z, y] of [[-3.6, 3.6], [0.8, 3.9]]) { cyl(0.05, 0.05, y + 0.2, MAT.wood, -5.5, (y + 0.2) / 2, z, setB, 8); cyl(0.05, 0.05, y + 0.2, MAT.wood, 5.5, (y + 0.2) / 2, z, setB, 8);
    for (let k = 0; k < 22; k++) { const x = -5.3 + k * 0.5, yy = y - 0.35 * Math.sin((k / 21) * PI); const f = mesh(new THREE.ConeGeometry(0.13, 0.3, 3), M.std(cols[k % 5], { roughness: 0.6 })); f.rotation.x = PI; f.position.set(x, yy - 0.12, z); setB.add(f); } }
  // the booth
  const counter = box(2.3, CTOP, 0.75, MAT.stripes, BOOTH.x, CTOP / 2, BOOTH.z, setB); withOutline(counter, 0.006);
  box(2.45, 0.07, 0.86, M.std(0xfff1c9), BOOTH.x, CTOP + 0.035, BOOTH.z, setB);
  for (const dx of [-1.1, 1.1]) for (const dz of [-0.35, 0.35]) cyl(0.04, 0.04, 2.5, MAT.white, BOOTH.x + dx, 1.25, BOOTH.z + dz, setB, 10);
  const roof = box(2.6, 0.12, 1.2, MAT.stripes, BOOTH.x, 2.55, BOOTH.z + 0.1, setB); roof.rotation.x = 0.18; withOutline(roof, 0.005);
  for (let k = 0; k < 9; k++) { const sc = mesh(new THREE.SphereGeometry(0.15, 12, 8, 0, PI * 2, PI / 2, PI / 2), k % 2 ? MAT.pink : MAT.white); sc.position.set(BOOTH.x - 1.2 + k * 0.3, 2.45, BOOTH.z + 0.68); setB.add(sc); }
  const bs = makeBoard(2.1, 0.62, (g, w, h) => { g.fillStyle = "#ffffff"; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 30); g.fill(); g.strokeStyle = "#ff4a98"; g.lineWidth = 14; g.stroke(); signText(g, "FAIRY FLOSS", w / 2, h * 0.42, h * 0.38, "#ff4a98", null); signText(g, "25¢ A BOX", w / 2, h * 0.8, h * 0.22, "#2b8eff", null); }, { frame: false, glow: 0.8, parent: setB }); bs.position.set(BOOTH.x, 3.0, BOOTH.z + 0.3);
  // boxes of floss stacked on the counter
  for (let k = 0; k < 6; k++) { const b = box(0.16, 0.12, 0.12, k % 2 ? MAT.pink : M.std(0xffffff), BOOTH.x + 0.55 + (k % 3) * 0.17, CTOP + 0.13 + Math.floor(k / 3) * 0.12, BOOTH.z + 0.05, setB); withOutline(b, 0.003); }
  // ticket booth
  const tb = box(1.0, 2.0, 0.8, M.std(0x2b8eff, { roughness: 0.6 }), -4.3, 1.0, -3.2, setB); withOutline(tb, 0.006);
  const ts = makeBoard(1.1, 0.4, (g, w, h) => { g.fillStyle = "#ffc83a"; g.fillRect(0, 0, w, h); signText(g, "TICKETS 50¢", w / 2, h / 2 + 6, h * 0.5, "#2a1a10", null); }, { frame: false, glow: 0.7, parent: setB }); ts.position.set(-4.3, 2.25, -2.75);
  // balloons + trees + lamp posts
  for (let k = 0; k < 6; k++) { const b = mesh(new THREE.SphereGeometry(0.16, 14, 12), M.std(cols[k % 5], { roughness: 0.3, emissive: cols[k % 5], emissiveIntensity: 0.15 })); b.scale.y = 1.15; b.position.set(3.6 + (k % 3) * 0.28, 2.6 + Math.floor(k / 3) * 0.3 + (k % 2) * 0.1, -2.6); setB.add(b); }
  cyl(0.01, 0.01, 1.4, M.std(0xffffff), 3.9, 1.8, -2.6, setB, 4);
  for (const [x, z] of [[-6.5, -5], [6.8, -5.5], [-7.5, -1]]) { cyl(0.12, 0.16, 1.6, MAT.wood, x, 0.8, z, setB, 10); const c = mesh(new THREE.SphereGeometry(0.9, 16, 12), M.std(0x4ab85a, { roughness: 0.8 })); c.position.set(x, 2.1, z); setB.add(c); withOutline(c, 0.008); }
}
const easel = makeBoard(1.4, 1.05, (g, w, h, st) => {
  g.fillStyle = "#22302a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#ffc83a"; g.lineWidth = 20; g.strokeRect(10, 10, w - 20, h - 20);
  const s = st || "price";
  if (s === "price") {
    signText(g, "FAIRY FLOSS", w * 0.27, h * 0.25, h * 0.08, "#ff8ac8", null); signText(g, "25¢", w * 0.27, h * 0.5, h * 0.22, "#ff8ac8", null);
    signText(g, "FAIR TICKET", w * 0.73, h * 0.25, h * 0.08, "#8ac8ff", null); signText(g, "50¢", w * 0.73, h * 0.5, h * 0.22, "#8ac8ff", null);
    signText(g, "= HALF THE TICKET! 😱", w / 2, h * 0.82, h * 0.085, "#ffe08a", null);
  } else if (s.startsWith("n")) {
    signText(g, "BOXES SOLD", w / 2, h * 0.2, h * 0.1, "#ffe08a", null);
    signText(g, (+s.slice(1)).toLocaleString("en-US"), w / 2, h * 0.55, h * 0.27, "#ff8ac8", null);
    signText(g, "💰💰💰", w / 2, h * 0.84, h * 0.1, "#ffffff", null);
  } else if (s === "how") {
    signText(g, "THE TRICK", w / 2, h * 0.13, h * 0.08, "#ffe08a", null);
    const cx = w * 0.3, cy = h * 0.52; g.fillStyle = "#d8a840"; g.beginPath(); g.arc(cx, cy, h * 0.12, 0, 7); g.fill();
    g.fillStyle = "#22302a"; for (let k = 0; k < 8; k++) { const a = k * PI / 4; g.beginPath(); g.arc(cx + Math.cos(a) * h * 0.085, cy + Math.sin(a) * h * 0.085, h * 0.015, 0, 7); g.fill(); }
    g.strokeStyle = "#ff8ac8"; g.lineWidth = 4; for (let k = 0; k < 16; k++) { const a = k * PI / 8; g.beginPath(); g.moveTo(cx + Math.cos(a) * h * 0.13, cy + Math.sin(a) * h * 0.13); g.quadraticCurveTo(cx + Math.cos(a + 0.4) * h * 0.22, cy + Math.sin(a + 0.4) * h * 0.22, cx + Math.cos(a + 0.7) * h * 0.3, cy + Math.sin(a + 0.7) * h * 0.3); g.stroke(); }
    signText(g, "HOT SUGAR", cx, h * 0.27, h * 0.065, "#ff8a5a", null); signText(g, "TINY HOLES", cx, h * 0.88, h * 0.065, "#8ac8ff", null);
    g.fillStyle = "#ffe08a"; g.beginPath(); g.moveTo(w * 0.55, cy - 14); g.lineTo(w * 0.62, cy); g.lineTo(w * 0.55, cy + 14); g.fill(); g.fillRect(w * 0.48, cy - 5, w * 0.07, 10);
    signText(g, "THREADS", w * 0.8, h * 0.42, h * 0.08, "#ff8ac8", null); signText(g, "THINNER THAN", w * 0.8, h * 0.56, h * 0.06, "#ffffff", null); signText(g, "A HAIR! 🧵", w * 0.8, h * 0.68, h * 0.07, "#ffffff", null);
  } else if (s === "soda") {
    signText(g, "SUGAR IN ONE…", w / 2, h * 0.15, h * 0.08, "#ffe08a", null);
    signText(g, "☁️ FLOSS", w * 0.27, h * 0.42, h * 0.1, "#ff8ac8", null); signText(g, "28 g", w * 0.27, h * 0.65, h * 0.17, "#ff8ac8", null);
    signText(g, "🥤 SODA", w * 0.73, h * 0.42, h * 0.1, "#ff6a5a", null); signText(g, "39 g", w * 0.73, h * 0.65, h * 0.17, "#ff6a5a", null);
    signText(g, "MOSTLY AIR!", w / 2, h * 0.87, h * 0.08, "#9aff7a", null);
  }
}, { frame: false, glow: 0.6, parent: setB, state: "price" });
easel.position.copy(EASEL); easel.rotation.y = 0.35;
{ for (const [dx, rz] of [[-0.45, 0.12], [0.45, -0.12]]) { const l = box(0.06, 1.9, 0.06, MAT.wood, EASEL.x + dx * Math.cos(0.35), 0.95, EASEL.z - dx * Math.sin(0.35) - 0.05, setB); l.rotation.z = rz; } }
// props that move in take B
const machB = new THREE.Group(); machB.position.set(BOOTH.x - 0.5, CTOP + 0.035, BOOTH.z); machB.scale.setScalar(0.55); setB.add(machB);
const spinHeadB = new THREE.Group();
{ cyl(0.14, 0.26, 0.5, MAT.iron, 0, 0.25, 0, machB, 18); const bw = mesh(new THREE.CylinderGeometry(0.5, 0.36, 0.26, 36, 1, true), M.std(0xd8dce4, { roughness: 0.2, metalness: 0.85, side: THREE.DoubleSide })); bw.position.y = 0.64; machB.add(bw); withOutline(bw, 0.006);
  cyl(0.36, 0.36, 0.02, MAT.steel, 0, 0.52, 0, machB, 36); spinHeadB.position.y = 0.64; machB.add(spinHeadB); cyl(0.09, 0.09, 0.12, MAT.brass, 0, 0, 0, spinHeadB, 18); }
const machCloudB = makeCloud(machB, 0.24, false, 11); machCloudB.position.set(0, 0.74, 0);
const bigCloud = makeCloud(setB, 0.3, true, 5);
const soda = new THREE.Group(); setB.add(soda);
{ const c = cyl(0.11, 0.11, 0.34, M.std(0xe8303a, { roughness: 0.25, metalness: 0.5 }), 0, 0.17, 0, soda, 24); withOutline(c, 0.004); cyl(0.1, 0.11, 0.02, MAT.steel, 0, 0.35, 0, soda, 24);
  const lb = makeBoard(0.2, 0.14, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); signText(g, "SODA", w / 2, h / 2 + 4, h * 0.5, "#e8303a", null); }, { frame: false, glow: 0.6, parent: soda }); lb.position.set(0, 0.17, 0.08); }
const toothB = makeTooth(setB, 1.2);
const jaw = new THREE.Group(); setB.add(jaw);
{ const j = mesh(new THREE.TorusGeometry(0.1, 0.035, 10, 20, PI), M.std(0xff8a9a, { roughness: 0.5 })); j.rotation.z = PI; jaw.add(j); withOutline(j, 0.004);
  for (let k = 0; k < 5; k++) { const t = box(0.03, 0.035, 0.03, MAT.white, -0.07 + k * 0.035, -0.06 + 0.01 * Math.abs(k - 2), 0.0, jaw); }
  const tg2 = mesh(new THREE.SphereGeometry(0.045, 10, 8), M.std(0xff5a7a)); tg2.scale.set(1.2, 0.5, 1); tg2.position.set(0, -0.07, 0.02); jaw.add(tg2); }
const ticketSign = signBoard(setB, 0.9, 0.24, "IT'LL FLOP! 👎", "#d8241a", 0.5);
const nameSign = signBoard(setB, 1.2, 0.34, "\"COTTON CANDY\" 1921", "#8a4ac8", 0.42);
const brush = new THREE.Group(); setB.add(brush);
{ box(0.05, 0.6, 0.04, M.std(0x2b8eff), 0, 0, 0, brush); const hd = box(0.08, 0.16, 0.08, MAT.white, 0, 0.36, 0.02, brush); for (let k = 0; k < 4; k++) box(0.012, 0.05, 0.06, M.std(0xffffff), -0.03 + k * 0.02, 0.38, 0.08, brush); }
const drill = new THREE.Group(); setB.add(drill);
{ const b = cyl(0.04, 0.03, 0.34, MAT.steel, 0, 0, 0, drill, 14); b.rotation.z = PI / 2; const tip = cyl(0.008, 0.002, 0.12, MAT.dark, 0.22, 0, 0, drill, 8); tip.rotation.z = PI / 2; }
// SUBSCRIBE button on the booth counter
const subBtn = new THREE.Group(); subBtn.position.set(BOOTH.x + 0.1, CTOP + 0.07, BOOTH.z + 0.22); setB.add(subBtn);
{ const b = cyl(0.11, 0.12, 0.05, MAT.dark, 0, 0.025, 0, subBtn, 28); withOutline(b, 0.004); }
const subDome = mesh(new THREE.SphereGeometry(0.09, 28, 14, 0, PI * 2, 0, PI / 2), M.std(0xe82020, { roughness: 0.25, emissive: 0xff1010, emissiveIntensity: 0.35 })); subDome.position.y = 0.05; subBtn.add(subDome);
const subLabel = makeBoard(0.36, 0.1, (g, w, h) => { g.fillStyle = "#e82020"; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 30); g.fill(); signText(g, "SUBSCRIBE", w / 2, h / 2 + 3, h * 0.6, "#ffffff", null); }, { frame: false, glow: 0.8, parent: subBtn, transparent: true }); subLabel.position.set(0, 0.03, 0.16); subLabel.rotation.x = -0.9;
const subSign = makeBoard(2.0, 0.56, (g, w, h) => { g.fillStyle = "#e82020"; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 60); g.fill(); g.lineWidth = 12; g.strokeStyle = "#ffffff"; g.stroke(); signText(g, "SUBSCRIBED! 🔔", w / 2, h / 2 + 6, h * 0.46, "#ffffff", null); }, { frame: false, glow: 0.9, parent: setB, transparent: true }); subSign.visible = false;
const confetti = makePuffs(20, TEX.glowWhite, 0xffd23f, THREE.AdditiveBlending); adopt(confetti, setB);
const pinkB = makePuffs(18, TEX.glowWhite, 0xff8ac8, THREE.AdditiveBlending); adopt(pinkB, setB);
const goldB = makePuffs(18, TEX.glowWhite, 0xffd23f, THREE.AdditiveBlending); adopt(goldB, setB);
const smokeB = makePuffs(10, TEX.smoke, 0xff9ac8); adopt(smokeB, setB);
const dustB = makePuffs(10, TEX.smoke, 0xe8dcc0); adopt(dustB, setB);

// ================================================================== people
const hero = makeStick({ shirt: 0xfafcff, collar: true, bowtie: 0x2b8eff, buttons: 0x9a9a9a, hat: "quiff", hatColor: 0x8a4a22, shoes: 0x2b8eff, faceBase: { browCol: "#6a3a1a", browW: 13, mustache: true, cute: true }, cute: true });
addMirror(hero);
const nurse = makeStick({ shirt: 0x4a7ad8, dress: 0x4a7ad8, apron: 0xffffff, hat: "bonnet", hatColor: 0xffffff, shoes: 0xffffff, faceBase: { browCol: "#3a2418", browW: 12, cute: true, eyeTint: "rgba(40,90,160,0.9)" }, cute: true });
{ const c1 = box(0.1, 0.03, 0.02, MAT.red, 0, 0.42, HEAD_R + 0.06, nurse.headG); const c2 = box(0.03, 0.1, 0.02, MAT.red, 0, 0.42, HEAD_R + 0.06, nurse.headG); }
const rival = makeStick({ shirt: 0xfff4e0, vest: 0xff5a8a, apron: 0xffffff, collar: true, bowtie: 0xffc83a, hat: "top", hatColor: 0xf5c400, shoes: 0x3a2418, faceBase: { browCol: "#2a1a10", browW: 15, mustache: true, cute: true }, cute: true });
const wharton = makeStick({ shirt: 0xfff4e0, vest: 0x5ac87a, collar: true, bowtie: 0xffc83a, hat: "bowler", hatColor: 0x2a4a2a, shoes: 0x6a3a1a, faceBase: { browCol: "#5a3a1a", browW: 12, cute: true }, cute: true });
const lascaux = makeStick({ shirt: 0xfafcff, vest: 0x8a4ac8, collar: true, bowtie: 0xff6a8a, hat: "tufts", hatColor: 0xd8d8e0, shoes: 0x6a3ab0, faceBase: { browCol: "#9a9aa8", browW: 14, mustache: true, cute: true }, cute: true });
addMirror(lascaux);
const patients = [0, 1].map((k) => { const p = makeStick({ shirt: [0xffc83a, 0xa85aff][k], hat: ["cap", "hair"][k], hatColor: [0x2b8eff, 0x3a2418][k], shoes: 0x3a2418, faceBase: { browCol: "#3a2418", browW: 12, cute: true }, cute: true });
  const b = mesh(new THREE.TorusGeometry(HEAD_R * 1.04, 0.04, 8, 30), MAT.white); p.headG.add(b);
  for (const s of [-1, 1]) { const kn = mesh(new THREE.SphereGeometry(0.06, 10, 8), MAT.white); kn.scale.set(1.3, 0.8, 0.8); kn.position.set(s * 0.06, HEAD_R + 0.05, 0); p.headG.add(kn); }
  return p; });
const CROWD_N = 22;
const crowd = [];
{ const r = mulberry(21), shirts = [0xff5a5a, 0x2b8eff, 0xffc83a, 0x5ac87a, 0xff7eb6, 0xa85aff, 0xff8a3a, 0x3ad8c8], hats = ["bowler", "cap", "bonnet", "top", "hair", "afro", "spiky", "quiff"];
  for (let k = 0; k < CROWD_N; k++) { const girl = k % 3 === 1; const c = makeStick({ shirt: shirts[k % 8], dress: girl ? shirts[(k + 3) % 8] : undefined, hat: hats[Math.floor(r() * 8)], hatColor: shirts[(k + 5) % 8], shoes: 0x3a2418, faceBase: { cute: true, browW: 11 }, cute: true }); c.root.scale.setScalar(0.92 + r() * 0.12); crowd.push(c); } }
const ALL = [hero, nurse, rival, wharton, lascaux, ...patients, ...crowd];

// spots
const HERO_A = V(MACH.x + 0.4, 0, MACH.z - 0.85);
const NURSE_A = V(MACH.x - 0.42, 0, MACH.z - 0.75);
const PAT = [V(BENCH.x - 0.4, 0, BENCH.z + 0.1), V(BENCH.x + 0.4, 0, BENCH.z + 0.1)];
const RIV_A = V(SHOP.x - 0.2, 0, SHOP.z + 0.8);
const WHA_A = V(MACH.x + 1.15, 0, MACH.z - 0.2);
const HERO_B = V(BOOTH.x - 0.05, 0, BOOTH.z - 0.55);
const WHA_B = V(BOOTH.x - 0.75, 0, BOOTH.z - 0.55);
const RIV_B = V(-3.15, 0, -0.45);
const LAS_B = V(BOOTH.x + 0.7, 0, BOOTH.z - 0.5);
// the line: from the booth front, out to the right, around the side of the pavilion
const QUEUE = (() => { const pts = [V(0.25, 0, -0.55), V(1.2, 0, -0.2), V(2.4, 0, -0.5), V(3.3, 0, -1.6), V(3.6, 0, -3.2), V(3.4, 0, -4.8), V(4.6, 0, -6.2), V(6.2, 0, -7.0), V(7.6, 0, -7.4), V(8.4, 0, -8.6), V(8.6, 0, -10.2)]; const curve = new THREE.CatmullRomCurve3(pts); return curve.getSpacedPoints(CROWD_N - 1); })();

// ================================================================== story times
const L = (n) => LS(n);
const tSugar1 = wt("sugar", 1), tDown1 = wt("down", 1);
const tCandy2 = wt("candy", 2), tRots = wt("rots", 2), tInvented2 = wt("invented", 2), tDentist2 = wt("dentist", 2);
const tScream = wt("screaming", 3), tMachine3 = wt("machine", 3), tPatients3 = wt("patients", 3);
const tNash = wt("nashville", 4), t1897 = wt("1897", 4), tNurse = wt("nurse", 4), tGrabs = wt("grabs", 4), tRotten = wt("rotten", 4), tMore = wt("more", 4);
const tMorr5 = wt("morrison", 5), tLook5 = wt("look", 5), tTrust = wt("trust", 5), tSpin5 = wt("spin", 5);
const tSmoke = wt("smoke", 6), tRun = wt("run", 6);
const tAcross = wt("across", 7), tLaughs = wt("laughs", 7), tWho = wt("who", 7), tAir = wt("air", 7);
const tKeeps = wt("keeps", 8), tFaster1 = wt("faster", 8), tFaster2 = wt("faster", 8, "start", 1);
const tFriend = wt("friend", 9), tGrabs9 = wt("grabs", 9), tCloud9 = wt("cloud", 9), tTastes = wt("tastes", 9);
const tMelts10 = wt("melts", 10), tChew = wt("chew", 10);
const t1904 = wt("1904", 11), tFair11 = wt("fair", 11), tFloss = wt("floss", 11);
const tCents = wt("cents", 12), tHalf = wt("half", 12), tTicket = wt("ticket", 12);
const tEveryone = wt("everyone", 13), tFlop = wt("flop", 13);
const tLine = wt("line", 14), tGrows = wt("grows", 14), tWraps = wt("wraps", 14), tBuilding = wt("building", 14);
const tSixty = wt("sixtyeight", 15), tBoxes15 = wt("boxes", 15), tJaw = wt("jaw", 15), tFloor = wt("floor", 15);
const tTrick = wt("trick", 16), tFlings = wt("flings", 16), tHoles = wt("holes", 16), tHair = wt("hair", 16);
const tGiant = wt("giant", 17), tSoda = wt("soda", 17);
const tCraziest = wt("craziest", 18);
const tName = wt("name", 19), tAnother = wt("another", 19), tDentist19 = wt("dentist", 19);
const tDentists20 = wt("dentists", 20), tFixed = wt("fixed", 20), tRotted = wt("rotted", 20);
const tNext = wt("next", 21), tPut21 = wt("put", 21), tAsk = wt("ask", 21), tInvented21 = wt("invented", 21);
const tSubW = wt("subscribe", 22), tOut = wt("out", 22);
const tSub = tSubW + 0.1;
const tCut = L(11) - 0.12;

// ================================================================== cameras
const HHA = head(HERO_A, 1.72), NHA = head(NURSE_A, 1.72), RHA = head(RIV_A, 1.72), WHA = head(WHA_A, 1.72);
const BOWL = MACH.clone().add(V(0, 1.05, 0));
const WIN_C = V((WX0 + WX1) / 2 + 0.05, 1.75, BACK);
const takeA = makeRig([
  // hook: he pours a giant sack of sugar into the roaring machine; the nurse shouts
  K(-0.2, BOWL.clone().add(V(0.15, 0.25, -0.3)), 1.15, 12, 14, 42),
  K(tDown1 + 0.1, BOWL.clone().add(V(0.0, 0.35, -0.35)), 1.45, 4, 10, 44),
  // the candy... invented by a dentist
  K(tCandy2, BOWL.clone().add(V(0, 0.05, 0)), 0.85, 0, 26, 40),
  K(tInvented2, HHA.clone().add(V(0, 0.05, 0)), 1.25, 6, 6, 42),
  K(tDentist2 + 0.2, HHA.clone().add(V(0, 0.1, 0)), 0.95, 4, 6, 40),
  // the screaming machine, his own patients
  K(L(3) + 0.2, tg(MACH.x + 0.1, 1.3, MACH.z - 0.4), 2.6, 8, 8, 46),
  K(tMachine3 + 0.1, tg(MACH.x, 1.25, MACH.z - 0.4), 2.2, 4, 6, 46),
  K(tPatients3 - 0.1, tg(BENCH.x, 1.05, BENCH.z + 0.2), 2.2, 26, 4, 44),
  K(L(4) + 0.1, tg(BENCH.x + 0.3, 1.1, BENCH.z + 0.2), 2.4, 30, 4, 44),
  // Nashville 1897; the nurse grabs his collar
  K(tNash + 0.05, CAL.clone().add(V(0, -0.1, 0)), 1.3, -6, 2, 44),
  K(t1897 + 0.3, CAL.clone().add(V(-0.2, -0.2, 0)), 1.6, -4, 2, 44),
  K(tGrabs, HHA.clone().lerp(NHA, 0.5).add(V(0, -0.2, 0)), 2.3, 4, 4, 44),
  K(tRotten, HHA.clone().lerp(NHA, 0.5).add(V(0, -0.15, 0)), 2.15, -6, 4, 44),
  K(tMore + 0.2, HHA.clone().lerp(NHA, 0.5).add(V(0, -0.12, 0)), 1.95, -8, 4, 44),
  // he doesn't look up: trust the spin
  K(tLook5, HHA.clone().add(V(0, -0.2, 0)), 1.35, -8, 10, 42),
  K(tSpin5 + 0.2, HHA.clone().add(V(0, -0.12, 0)), 1.0, -4, 8, 40),
  // sweet smoke, the patients run
  K(L(6) + 0.1, tg(MACH.x - 0.8, 1.35, MACH.z - 0.8), 3.4, 14, 8, 48),
  K(tRun + 0.1, tg(MACH.x - 1.0, 1.25, MACH.z - 0.6), 3.6, 18, 8, 48),
  // across the street: fly through the window to the candy maker
  KC(L(7) + 0.05, V(WIN_C.x - 0.6, 1.8, 1.2), V(WIN_C.x, 1.75, BACK - 1), 46),
  KC(tLaughs - 0.25, V(WIN_C.x - 0.05, 1.78, BACK - 0.4), RHA.clone().add(V(0, -0.15, 0)), 44),
  K(tLaughs + 0.2, RHA.clone().add(V(0, -0.15, 0)), 1.9, 0, 4, 44),
  K(tWho, RHA.clone().add(V(0, -0.1, 0)), 1.35, -4, 4, 42),
  K(tAir + 0.1, RHA.clone().add(V(0, -0.08, 0)), 1.15, -2, 4, 40),
  // back inside: faster, faster
  KC(L(8) - 0.05, V(WIN_C.x + 0.1, 1.78, BACK - 0.5), HHA.clone().add(V(0, -0.3, 0)), 44),
  KC(tKeeps, V(WIN_C.x - 0.4, 1.8, BACK + 0.6), HHA.clone().add(V(0, -0.35, 0)), 44),
  K(tFaster1, HHA.clone().add(V(0, -0.45, 0)), 1.6, 16, 10, 44),
  K(tFaster2 + 0.3, HHA.clone().add(V(0, -0.45, 0)), 1.25, 12, 10, 42),
  // his friend tastes the first cloud
  K(L(9) + 0.2, HHA.clone().lerp(WHA, 0.55).add(V(0, -0.3, 0)), 2.0, 6, 6, 44),
  K(tTastes, WHA.clone().add(V(-0.1, -0.2, 0)), 1.5, -10, 4, 42),
  K(tMelts10, WHA.clone().add(V(-0.05, -0.1, 0)), 1.35, -18, 4, 40),
  K(L(11) + 0.3, WHA.clone().add(V(-0.05, -0.08, 0)), 1.25, -20, 4, 40),
]);
const HHB = head(HERO_B, 1.72), RHB = head(RIV_B, 1.72), LHB = head(LAS_B, 1.72);
const takeB = makeRig([
  // 1904: crane down from the fair to the booth
  K(L(11) - 0.2, tg(0, 3.4, -5.5), 6.5, -6, 16, 50),
  K(tFair11 + 0.2, tg(0, 2.2, -2.0), 4.4, -2, 8, 48),
  K(tFloss + 0.1, tg(BOOTH.x, 2.6, BOOTH.z + 0.3), 2.4, 0, 2, 44),
  // 25c a box, half a ticket
  K(L(12) + 0.1, EASEL.clone(), 2.88, 20, 2, 44),
  K(tTicket, EASEL.clone(), 2.44, 20, 2, 44),
  // everyone says it'll flop
  K(L(13), RHB.clone().add(V(0.2, -0.2, 0)), 1.7, -10, 4, 44),
  K(tFlop + 0.2, RHB.clone().add(V(0.15, -0.15, 0)), 1.35, -8, 4, 42),
  // the line starts, grows, wraps around the building
  K(tLine, tg(1.2, 1.3, -1.0), 3.2, 14, 8, 46),
  K(tGrows, tg(2.2, 1.2, -2.5), 5.2, 26, 16, 48),
  K(tBuilding, tg(3.2, 1.0, -4.5), 9.0, 30, 30, 50),
  // 68,000 boxes; the jaw on the floor
  K(tSixty, EASEL.clone(), 2.50, 20, 2, 44),
  K(tJaw - 0.1, RHB.clone().add(V(0, -0.35, 0)), 1.6, -6, 6, 44),
  K(tFloor + 0.1, RHB.clone().add(V(0, -1.0, 0.2)), 1.75, -6, 18, 44),
  // the trick: board diagram + the spinning head
  K(L(16) + 0.1, EASEL.clone(), 2.50, 20, 2, 44),
  K(tFlings, EASEL.clone(), 2.31, 20, 2, 44),
  K(tHair + 0.3, EASEL.clone(), 2.25, 20, 2, 44),
  // one giant cloud vs a can of soda
  K(L(17) + 0.1, HHB.clone().add(V(-0.1, -0.3, 0.2)), 1.9, 4, 6, 44),
  K(tSoda + 0.1, HHB.clone().add(V(0.0, -0.35, 0.25)), 1.7, 2, 6, 44),
  // whisper: the craziest part
  K(L(18), HHB.clone().add(V(0, -0.05, 0)), 1.5, 0, 4, 42),
  K(L(19) - 0.1, HHB.clone().add(V(0, -0.02, 0)), 0.95, 0, 4, 38),
  // another dentist
  K(tAnother, HHB.clone().lerp(LHB, 0.5).add(V(0, -0.15, 0)), 1.9, 0, 4, 44),
  K(tDentist19 + 0.2, HHB.clone().lerp(LHB, 0.5).add(V(0, -0.1, 0)), 1.7, 0, 4, 44),
  K(tFixed, HHB.clone().lerp(LHB, 0.5).add(V(0, -0.15, 0)), 1.6, 0, 6, 44),
  // next time your dentist says...
  K(L(21) + 0.2, HHB.clone().add(V(0, -0.1, 0)), 1.35, -4, 4, 42),
  K(tInvented21, HHB.clone().add(V(0, -0.05, 0)), 1.05, -2, 4, 40),
  // SUBSCRIBE
  K(L(22) - 0.25, HHB.clone().add(V(0.05, -0.45, 0.2)), 1.6, 0, 10, 44),
  K(tSub, HHB.clone().add(V(0.05, -0.5, 0.25)), 1.75, 0, 12, 46),
  K(DUR + 0.5, HHB.clone().add(V(0.05, -0.45, 0.25)), 2.1, 0, 12, 48),
]);
const moodA = moodTrack([[0, "office97"], [L(7) - 0.1, "office97"], [L(7) + 0.5, "street97"], [L(8) - 0.3, "street97"], [L(8) + 0.4, "office97"], [DUR + 1, "office97"]]);
const moodB = moodTrack([[0, "fair04"], [L(18) - 0.2, "fair04"], [L(18) + 0.3, "fairDim"], [L(19), "fairDim"], [L(19) + 0.4, "fair04"], [DUR + 1, "fair04"]]);

function hideAll() { ALL.forEach((c) => (c.root.visible = false)); }

// ================================================================== take A frame
function frameA(t) {
  hideAll();
  [sugarFx, pinkSmoke, steam, sparkA, pinkSpark, motes].forEach(hide);
  // machine: on from the start, screaming; faster from line 8
  const speed = t < L(8) ? 1 : 1 + 1.5 * sstep(tFaster1 - 0.2, tFaster2 + 0.3, t);
  const ang = t * 9 * speed;
  spinHead.rotation.y = ang * 2; flywheel.rotation.x = -ang;
  const sh = 0.006 * speed; mach.position.set(MACH.x + sh * Math.sin(t * 61), 0, MACH.z + sh * Math.cos(t * 53));
  const grow = 0.45 + 0.55 * sstep(L(2), L(6), t);
  bowlCloud.scale.setScalar(grow * (1 + 0.04 * Math.sin(t * 7))); bowlCloud.userData.inner.rotation.y = ang * 0.3;
  bowlCloud.visible = !(t > tGrabs9 - 0.1 && t < tGrabs9 + 0.3) || true;
  machLight.intensity = 1.2 + 0.4 * Math.sin(t * 13);
  burst(steam, t, -1, MACH.clone().add(V(-0.38, 1.3, -0.2)), { life: 1.2, spread: 0.12, rise: 0.6, size: 0.12, op: 0.35, stagger: 0.12 });
  burst(pinkSpark, t, -1, BOWL.clone().add(V(0, 0.05, 0)), { life: 0.9, spread: 0.45, rise: 0.25, size: 0.04, op: 0.9, stagger: 0.07 });
  if (t > L(6) - 0.1 && t < L(7) + 0.5) burst(pinkSmoke, t, L(6) - 0.1, BOWL.clone().add(V(0, 0.15, 0)), { life: 1.8, spread: 1.0, rise: 1.0, size: 0.35, op: 0.55, stagger: 0.08 });
  burst(motes, t, -5, WIN_C.clone().add(V(-0.4, -0.6, 1.2)), { life: 6, spread: 1.4, rise: 0.15, size: 0.025, op: 0.6, stagger: 0.37 });

  // ------------------------------------------------ hero (behind the machine)
  poseAt(hero, HERO_A, 0);
  const fly = mach.localToWorld(FLY.clone().add(V(0.09, 0.18 * Math.sin(-ang + PI / 2) * 0 + 0, 0)));
  const handle = mach.localToWorld(V(FLY.x + 0.09, FLY.y + 0.18 * Math.sin(ang), FLY.z + 0.18 * Math.cos(ang)));
  let rh = toL(hero, handle), lh = [-0.25, 1.0, 0.3], f = { eyes: "dot", mouth: "smile", brow: 0.2, look: { x: 0, y: -0.4 } }, lean = 0.12, nod = 0.1, turn = 0;
  sack.visible = false; whCloud.visible = false;
  if (t < L(2) + 0.15) {
    // pouring the giant sack over the bowl
    const tip = 0.9 + 0.15 * Math.sin(t * 6);
    sack.visible = true; sack.position.copy(BOWL).add(V(0.15, 0.55, -0.15)); sack.rotation.set(0, 0, tip);
    rh = toL(hero, sack.position.clone().add(V(0.22, 0.05, 0))); lh = toL(hero, sack.position.clone().add(V(-0.15, 0.2, 0)));
    burst(sugarFx, t, -1, BOWL.clone().add(V(0, 0.35, -0.1)), { life: 0.5, spread: 0.06, rise: -0.4, size: 0.05, op: 1, stagger: 0.03 });
    f = { eyes: "squint", mouth: "tongue", brow: -0.3, look: { x: 0, y: -0.6 } }; lean = 0.2;
    if (t > tDown1 - 0.1) f = { eyes: "wide", mouth: "o", brow: 1.0, look: { x: -0.6, y: 0 } };
  } else if (t < L(4)) {
    // proud: the dentist with his machine
    f = t < L(3) ? { eyes: "happy", mouth: "grin", brow: 0.6 } : { eyes: "dot", mouth: "grin", brow: 0.5, look: { x: -0.5, y: -0.3 } };
    lh = t < L(3) ? [-0.32, 1.45, 0.3] : [-0.25, 1.0, 0.3]; nod = 0;
  } else if (t < L(6)) {
    // the nurse yanks his collar; he keeps cranking and never looks up
    const yank = t > tGrabs - 0.05 && t < L(5);
    lean = yank ? 0.25 + 0.05 * Math.sin(t * 30) : 0.15; turn = yank ? -0.25 : 0;
    f = t > L(5) ? { eyes: "smug", mouth: t > tTrust - 0.1 && t < tSpin5 + 0.4 ? "talkB" : "smirk", brow: 0.4, look: { x: 0, y: -0.6 } } : { eyes: "squint", mouth: "flat", brow: 0, look: { x: 0, y: -0.6 } };
  } else if (t < L(9)) {
    f = t < L(8) ? { eyes: "happy", mouth: "grin", brow: 0.5 } : { eyes: "squint", mouth: "tongue", brow: -0.4, look: { x: 0.2, y: -0.5 } };
    lean = t > L(8) ? 0.25 : 0.12; nod = t > L(8) ? 0.15 : 0;
    if (t > tFaster1 - 0.1) burst(sparkA, t, tFaster1 - 0.1, handle, { life: 0.6, spread: 0.2, rise: 0.2, size: 0.05, op: 1, stagger: 0.15 });
  } else {
    f = { eyes: "happy", mouth: "grin", brow: 0.6, look: { x: 0.6, y: 0 } }; turn = 0.25;
    lh = t > tGrabs9 - 0.2 && t < tTastes ? toL(hero, BOWL.clone().add(V(0.15, 0.15, 0.1))) : [-0.25, 1.0, 0.3];
  }
  hero.pose(P({ rh, lh, lean, nod, turn })); face(hero, t, 0.3, f);

  // ------------------------------------------------ nurse
  if (t > L(3) - 0.5) {
    const inA = sstep(tNurse - 0.6, tGrabs - 0.05, t), from = V(NURSE_A.x - 1.5, 0, NURSE_A.z + 1.2);
    const away = sstep(L(6) - 0.2, L(7) - 0.1, t);
    let np = vl(from, NURSE_A, inA); if (away > 0) np = vl(NURSE_A, V(NURSE_A.x - 3.5, 0, NURSE_A.z + 2.5), away);
    const nry = away > 0 ? facing(NURSE_A, V(NURSE_A.x - 3.5, 0, 2.0)) : inA < 1 ? facing(from, NURSE_A) : 0.3;
    poseAt(nurse, np, nry);
    nurse.root.visible = t > tNurse - 0.6 && away < 0.98;
    const collar = hero.root.localToWorld(V(-0.08, 1.42, 0.12));
    const grab = t > tGrabs - 0.1 && t < L(5) + 0.3;
    if (inA < 1 || away > 0) nurse.pose({ ...walkPose(t * 15, 1.2), lean: 0.1 });
    else nurse.pose(P({ rh: grab ? toL(nurse, collar) : [0.25, 1.0, 0.3], lh: grab ? toL(nurse, collar.clone().add(V(0, 0.05, 0.08))) : [-0.25, 1.1, 0.3], lean: grab ? 0.2 + 0.06 * Math.sin(t * 30) : 0.05 }));
    face(nurse, t, 0.6, grab ? { eyes: "squint", mouth: Math.floor(t * 9) % 2 ? "shout" : "wavy", brow: -1.0, look: { x: 0.6, y: 0 } } : t > L(5) + 0.3 ? { eyes: "wide", mouth: "o", brow: 1.0, look: { x: 0.4, y: 0.3 } } : { eyes: "dot", mouth: "frown", brow: -0.5, look: { x: 0.6, y: 0 } });
  }
  // ------------------------------------------------ patients: sit, gasp, run
  patients.forEach((p, k) => {
    const run = sstep(tRun - 0.4 + k * 0.1, tRun + 1.0 + k * 0.1, t), OUT = V(-4.2, 0, 1.6 + k * 0.4);
    if (run > 0.995) return;
    if (run <= 0) { poseAt(p, PAT[k], 0); p.pose(P({ ...SIT, lh: k ? [-0.22, 0.6, 0.25] : toL(p, p.headG.localToWorld(V(-0.4, -0.15, 0.15))), nod: t > tScream ? -0.1 : 0.1 }));
      face(p, t, k * 0.4 + 0.2, t > tScream ? { eyes: "wide", mouth: "o", brow: 1.0, look: { x: 0.6, y: 0 } } : { eyes: "squint", mouth: "frown", brow: -0.6 }); }
    else { const ps = vl(PAT[k], OUT, run); poseAt(p, ps, facing(PAT[k], OUT)); p.pose({ ...walkPose(t * 18 + k, 1.4), lean: 0.2 }); face(p, t, 0.2, { eyes: "wide", mouth: "shout", brow: 1.0 }); }
  });
  // ------------------------------------------------ the candy maker across the street
  poseAt(rival, RIV_A, 0);
  { const laugh = t > tLaughs - 0.1 && t < L(8);
    const bob = laugh ? 0.03 * Math.abs(Math.sin(t * 13)) : 0;
    rival.pose(P({ hipY: 0.78 - bob, rh: laugh ? [0.15, 0.85, 0.3] : [0.3, 1.0, 0.1], lh: laugh ? [-0.55, 1.35, 0.25] : [-0.3, 1.0, 0.1], lean: laugh ? -0.12 : 0, nod: laugh ? -0.15 : 0 }));
    face(rival, t, 0.8, laugh ? { eyes: "happy", mouth: "big", brow: 0.6 } : t > tWho - 0.1 ? { eyes: "smug", mouth: "smirk", brow: 0.7 } : { eyes: "dot", mouth: "smirk", brow: 0.4 }); }
  // ------------------------------------------------ John Wharton walks in and tastes a cloud
  if (t > L(8) + 0.5) {
    const inW = sstep(L(8) + 0.5, L(9) + 0.3, t), from = V(WHA_A.x + 2.4, 0, WHA_A.z + 1.6);
    const wp = vl(from, WHA_A, inW); poseAt(wharton, wp, inW < 1 ? facing(from, WHA_A) : -0.45);
    const take = sstep(tGrabs9 - 0.2, tGrabs9 + 0.15, t);
    const mouth = mouthW(wharton);
    if (inW < 1) { wharton.pose({ ...walkPose(t * 15, 1.1), lean: 0.08 }); face(wharton, t, 0.5, { eyes: "dot", mouth: "smile", brow: 0.3 }); }
    else {
      const cp = take <= 0 ? null : t < tTastes - 0.2 ? vl(BOWL.clone().add(V(0.1, 0.12, 0)), wharton.root.localToWorld(V(0.25, 1.35, 0.35)), take) : vl(wharton.root.localToWorld(V(0.25, 1.35, 0.35)), mouth.clone().add(V(0.06, -0.02, 0.12)), sstep(tTastes - 0.2, tTastes + 0.1, t));
      if (cp) { whCloud.visible = true; whCloud.position.copy(cp).add(V(0, 0.1, 0)); whCloud.scale.setScalar(t > tTastes + 0.2 ? 0.75 : 1); }
      const ecstatic = t > tMelts10 - 0.2;
      wharton.pose(P({ rh: cp ? toL(wharton, cp.clone().add(V(0, -0.08, 0))) : [0.3, 1.0, 0.1], lh: ecstatic ? [-0.4, 1.6, 0.3] : [-0.28, 1.0, 0.2], lean: ecstatic ? -0.1 : 0.05, nod: ecstatic ? -0.15 : 0 }));
      face(wharton, t, 0.5, ecstatic ? { eyes: "happy", mouth: "big", brow: 0.9, blush: true } : t > tTastes ? { eyes: "closed", mouth: "o", brow: 0.6 } : { eyes: "wide", mouth: "smile", brow: 0.6, look: { x: -0.6, y: -0.3 } });
      if (ecstatic) burst(sparkA, t, tMelts10 - 0.2, mouth.clone().add(V(0, 0.1, 0.1)), { life: 0.9, spread: 0.5, rise: 0.3, size: 0.06, op: 1, stagger: 0.25 });
    }
  }
  // tooth buddy on the shelf: happy, then scared of all that sugar
  { const sc = t > tScream - 0.1; tooth.userData.face.material = sc ? TFM.scared : TFM.happy; tooth.position.y = 1.78 + (sc ? 0.006 * Math.sin(t * 40) : 0.02 * Math.abs(Math.sin(t * 4))); }
  const c0 = takeA(t);
  let c = { pos: c0.pos, look: c0.look, fov: c0.fov };
  [[tSugar1, 0.05], [tDown1, 0.08], [tDentist2, 0.07], [tScream, 0.06], [tPatients3, 0.05], [t1897, 0.05], [tGrabs, 0.07], [tMore, 0.06], [tSpin5, 0.06], [tSmoke, 0.05], [tLaughs, 0.06], [tAir, 0.05], [tFaster1, 0.06], [tFaster2, 0.08], [tTastes, 0.05], [tMelts10, 0.07]].forEach(([tp, a]) => (c = pulse(c, t, tp - 0.04, a)));
  return { ...c, mood: moodA(t), center: V(2.0, 0, -2.5), shadow: 11 };
}

// ================================================================== take B frame
function frameB(t) {
  hideAll();
  [confetti, pinkB, goldB, smokeB, dustB].forEach(hide);
  ticketSign.visible = nameSign.visible = subSign.visible = false; subDome.position.y = 0.05;
  const ang = t * 12;
  spinHeadB.rotation.y = ang; machCloudB.scale.setScalar(1 + 0.05 * Math.sin(t * 6)); machCloudB.userData.inner.rotation.y = ang * 0.2;
  burst(pinkB, t, -1, machB.position.clone().add(V(0, 0.45, 0)), { life: 0.9, spread: 0.3, rise: 0.2, size: 0.04, op: 0.9, stagger: 0.07 });
  // board states
  const n = Math.round(68655 * easeOut(clamp((t - tSixty + 0.1) / 1.6)));
  redrawBoard(easel, t < L(14) ? "price" : t < L(16) ? "n" + (Math.round(n / 137) * 137 === n ? n : n - (n % 37)) : t < L(17) ? "how" : "soda");
  if (t > tSixty && t < tSixty + 2.0) burst(goldB, t, tSixty, EASEL.clone().add(V(0, 0, 0.2)), { life: 0.9, spread: 0.7, rise: 0.3, size: 0.07, op: 1, stagger: 0.12 });

  // ------------------------------------------------ hero behind the counter
  poseAt(hero, HERO_B, 0);
  let rh = [0.25, 1.0, 0.3], lh = [-0.25, 1.0, 0.3], f = { eyes: "happy", mouth: "grin", brow: 0.5 }, lean = 0.05, nod = 0, turn = 0;
  bigCloud.visible = false; soda.visible = false; brush.visible = drill.visible = false;
  if (t < L(14)) {
    // handing out clouds; waves
    const hand = hero.root.localToWorld(V(0.3, 1.25 + 0.05 * Math.sin(t * 5), 0.55));
    bigCloud.visible = true; bigCloud.scale.setScalar(0.55); bigCloud.position.copy(hand).add(V(0, 0.15, 0));
    rh = toL(hero, hand); lh = [-0.35, 1.5 + 0.08 * Math.sin(t * 9), 0.25];
  } else if (t < L(17)) {
    f = t > tSixty ? { eyes: "happy", mouth: "big", brow: 0.8 } : { eyes: "wide", mouth: "grin", brow: 0.8, look: { x: 0.6, y: 0 } };
    rh = [0.35, 1.55 + 0.06 * Math.sin(t * 10), 0.25]; lh = [-0.35, 1.55 + 0.06 * Math.sin(t * 10 + 1), 0.25];
  } else if (t < L(18)) {
    // a giant cloud next to a can of soda
    const hand = hero.root.localToWorld(V(-0.25, 1.4, 0.5));
    bigCloud.visible = true; bigCloud.scale.setScalar(1.25); bigCloud.position.copy(hand).add(V(0, 0.35, 0));
    soda.visible = true; soda.position.set(HERO_B.x + 0.35, CTOP + 0.07, BOOTH.z + 0.15);
    lh = toL(hero, hand); rh = t > tSoda - 0.2 ? toL(hero, soda.position.clone().add(V(0.12, 0.3, 0.05))) : [0.25, 1.0, 0.3];
    f = t > L(18) ? { eyes: "squint", mouth: "smirk", brow: 0.6, look: { x: 0, y: 0 } } : { eyes: "happy", mouth: "grin", brow: 0.5 };
    nod = t > L(18) ? 0.08 : 0; lean = t > L(18) ? 0.12 : 0.05;
  } else if (t < L(21)) {
    // two dentists: brush and drill, grinning
    f = t > tDentists20 ? { eyes: "smug", mouth: "grin", brow: 0.7, look: { x: 0.4, y: 0 } } : { eyes: "wide", mouth: "o", brow: 0.9, look: { x: 0.7, y: 0 } };
    turn = 0.2;
    if (t > tDentists20 - 0.2) { brush.visible = true; const hp = hero.root.localToWorld(V(-0.3, 1.45, 0.35)); brush.position.copy(hp); brush.rotation.set(0, 0, 0.3 + 0.1 * Math.sin(t * 8)); lh = toL(hero, hp.clone().add(V(0, -0.1, 0))); }
  } else {
    // to camera: wink, point; then slap SUBSCRIBE
    const reach = sstep(tSub - 0.35, tSub - 0.03, t), press = t > tSub ? Math.max(0, 1 - (t - tSub) / 0.25) : 0;
    subDome.position.y = 0.05 - 0.035 * press;
    const bw = subBtn.position.clone().add(V(0, 0.12 - 0.04 * press, 0));
    rh = reach > 0 ? toL(hero, vl(hero.root.localToWorld(V(0.25, 1.0, 0.3)), bw, reach)) : t > tAsk - 0.1 ? [0.18, 1.45, 0.55] : [0.25, 1.0, 0.3];
    lean = 0.08 + 0.2 * reach;
    f = t > tSub ? { eyes: "happy", mouth: "grin", brow: 0.6 } : t > tInvented21 - 0.1 ? { eyes: "wink", mouth: "grin", brow: 0.6, blush: true } : t > tPut21 - 0.1 ? { eyes: "smug", mouth: "smirk", brow: 0.6 } : { eyes: "dot", mouth: "smile", brow: 0.3 };
    if (t > tSub) burst(confetti, t, tSub, subBtn.position.clone().add(V(0, 0.15, 0)), { life: 0.9, spread: 0.6, rise: 0.7, size: 0.08, op: 1, stagger: 0.3 });
  }
  hero.pose(P({ rh, lh, lean, nod, turn })); face(hero, t, 0.3, f);
  // Wharton helps at the counter (until the crowd shows)
  poseAt(wharton, WHA_B, 0.25);
  wharton.pose(P({ rh: [0.25, 1.15 + 0.05 * Math.sin(t * 7), 0.4], lh: [-0.25, 1.0, 0.3], lean: 0.05 }));
  face(wharton, t, 0.5, t > tSixty && t < L(16) ? { eyes: "happy", mouth: "big", brow: 0.8 } : { eyes: "happy", mouth: "smile", brow: 0.4 });
  if (t > L(19) - 0.3) wharton.root.visible = false;
  // ------------------------------------------------ the candy maker: thumbs down, then the jaw on the floor
  poseAt(rival, RIV_B, 0.6);
  { const jawT = tJaw - 0.05;
    const doubt = t > L(13) - 0.2 && t < L(14) + 0.6;
    const shocked = t > tSixty - 0.1;
    rival.pose(P({ rh: doubt ? [0.32, 1.15, 0.35] : shocked ? [0.38, 1.5, 0.2] : [0.3, 1.0, 0.1], lh: shocked ? [-0.38, 1.5, 0.2] : [-0.3, 1.0, 0.1], lean: shocked ? -0.1 : 0.02 }));
    face(rival, t, 0.8, t > jawT ? { eyes: "wide", mouth: "big", brow: 1.0 } : shocked ? { eyes: "wide", mouth: "o", brow: 1.0 } : doubt ? { eyes: "smug", mouth: "smirk", brow: 0.7 } : { eyes: "squint", mouth: "smirk", brow: 0.4, look: { x: 0.6, y: 0 } });
    if (doubt) { showPop(ticketSign, t, tEveryone, 0.55); ticketSign.position.copy(RHB).add(V(0.25, 0.42, 0.2)); ticketSign.rotation.z = 0.08 * Math.sin(t * 3); }
    jaw.visible = t > jawT && t < L(17);
    if (jaw.visible) { const m0 = mouthW(rival); const u = t - jawT, fall = 0.45; let y;
      if (u < fall) y = lerp(m0.y - 0.05, 0.1, (u / fall) ** 2); else { const v = u - fall; y = 0.1 + Math.abs(Math.sin(v * 9)) * 0.18 * Math.exp(-4 * v); }
      jaw.position.set(m0.x, y, m0.z + 0.05); jaw.rotation.set(0, 0.35, u > fall ? 0.2 * Math.exp(-3 * (u - fall)) * Math.sin(u * 12) : 0);
      if (u > fall && u < fall + 0.8) burst(dustB, t, jawT + fall, V(m0.x, 0.05, m0.z + 0.05), { life: 0.7, spread: 0.3, rise: 0.1, size: 0.12, op: 0.5, stagger: 0.2 }); }
  }
  // ------------------------------------------------ the second dentist pops in with the name
  if (t > tAnother - 0.35) {
    const inL = sstep(tAnother - 0.35, tAnother + 0.05, t);
    poseAt(lascaux, vl(V(LAS_B.x + 1.6, 0, LAS_B.z), LAS_B, inL), -0.3);
    const tools = t > tDentists20 - 0.2;
    const dp = lascaux.root.localToWorld(V(0.32, 1.4, 0.35));
    if (tools) { drill.visible = true; drill.position.copy(dp); drill.rotation.set(0, -0.3, 0.4 + 0.05 * Math.sin(t * 40)); }
    lascaux.pose(P({ rh: tools ? toL(lascaux, dp.clone().add(V(-0.05, -0.02, 0))) : [0.32, 1.55, 0.3], lh: [-0.32, 1.55, 0.3], lean: 0.02 }));
    face(lascaux, t, 0.9, tools ? { eyes: "smug", mouth: "grin", brow: 0.7, look: { x: -0.5, y: 0 } } : { eyes: "happy", mouth: "big", brow: 0.8 });
    if (t < tDentists20 - 0.2) { showPop(nameSign, t, tAnother - 0.1, 0.55); nameSign.position.copy(LHB).add(V(0, 0.5, 0.25)); }
    if (t > tAnother - 0.1 && t < tAnother + 0.9) burst(goldB, t, tAnother - 0.1, LHB.clone().add(V(0, 0.2, 0.1)), { life: 0.8, spread: 0.6, rise: 0.3, size: 0.07, op: 1, stagger: 0.25 });
  }
  toothB.position.set(BOOTH.x + 0.75, CTOP + 0.07, BOOTH.z + 0.25); toothB.rotation.y = -0.3;
  toothB.userData.face.material = t > tFixed - 0.2 && t < L(21) ? TFM.scared : TFM.happy;
  toothB.visible = t > L(19);
  // ------------------------------------------------ the crowd line
  const nShow = t < tLine - 0.1 ? 0 : Math.round(lerp(1, CROWD_N, easeIO(clamp((t - tLine + 0.1) / (tBuilding - tLine + 0.5)))));
  crowd.forEach((c, k) => {
    if (k >= nShow || (t > L(17) - 0.15 && k < 6)) return;
    const p = QUEUE[k], nx = QUEUE[Math.max(0, k - 1)];
    const t0 = tLine - 0.1 + (k / CROWD_N) * (tBuilding - tLine + 0.5);
    const drop = 1 - popIn(t, t0, 0.3);
    poseAt(c, p.clone().add(V(0, drop * 0.6, 0)), k === 0 ? PI : facing(p, nx));
    const cheer = t > tSixty && t < L(16) && k % 2 === 0;
    c.pose(P({ hipY: 0.78 - 0.02 * Math.abs(Math.sin(t * 5 + k)), rh: cheer ? [0.35, 1.6, 0.2] : [0.3, 1.0, 0.1], lh: cheer ? [-0.35, 1.6, 0.2] : [-0.3, 1.0, 0.1], turn: 0.1 * Math.sin(t * 1.3 + k) }));
    if (k % 4 === (Math.floor(t * 3) % 4)) face(c, t, k * 0.3, cheer ? { eyes: "happy", mouth: "big", brow: 0.6 } : { eyes: k % 3 ? "dot" : "happy", mouth: "smile", brow: 0.3 });
  });
  const c0 = takeB(t);
  let c = { pos: c0.pos, look: c0.look, fov: c0.fov };
  [[t1904, 0.06], [tFloss, 0.06], [tCents, 0.05], [tHalf, 0.05], [tFlop, 0.07], [tLine, 0.04], [tGrows, 0.04], [tSixty, 0.07], [tJaw, 0.06], [tFloor, 0.08], [tHoles, 0.05], [tSoda, 0.06], [tAnother, 0.07], [tRotted, 0.06], [tInvented21, 0.06], [tSub, 0.08]].forEach(([tp, a]) => (c = pulse(c, t, tp - 0.04, a)));
  if (t > tSub - 0.2) { showPop(subSign, t, tSub + 0.05, 0.38); subSign.position.copy(HHB).add(V(0, 0.62, 0.75)); subSign.lookAt(c0.pos); }
  return { ...c, mood: moodB(t), center: V(1.5, 0, -3.0), shadow: 13 };
}

// ================================================================== thumbnail + fact cards
const THUMB = new URLSearchParams(location.search).has("thumb");
function thumbText() {
  const g = octx; g.save(); g.textAlign = "center"; g.lineJoin = "round";
  const line = (txt, y, size, fill, stroke = "#14110f", sw = 0.2, rot = 0) => { g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, sans-serif`; g.lineWidth = size * sw; g.strokeStyle = stroke; g.strokeText(txt, 0, 0); g.fillStyle = fill; g.fillText(txt, 0, 0); g.restore(); };
  line("WHY", H * 0.085, 120, "#ffffff");
  line("COTTON CANDY", H * 0.165, 132, "#ff8ac8");
  line("EXISTS 🍭", H * 0.245, 120, "#ffd23f", "#14110f", 0.2, -0.03);
  g.restore();
}
const FACTS = [
  [t1897 - 0.1, "Dr. William Morrison + candy", "maker John C. Wharton, Tennessee"],
  [L(11) + 0.4, "1904 St. Louis World's Fair:", "sold as \"Fairy Floss\""],
  [tSixty + 0.2, "68,655 boxes sold", "at 25¢ each!"],
  [L(17) + 0.2, "1 serving ≈ 28 g of sugar,", "a can of soda ≈ 39 g"],
  [tAnother, "Dentist Josef Lascaux named it", "\"cotton candy\" in the 1920s"],
  [L(21) + 0.3, "Brush after sweets! 🪥", "Cotton candy day: December 7"],
];
function factCards(t) {
  for (let i = 0; i < FACTS.length; i++) {
    const [t0, a, b] = FACTS[i], t1 = Math.min(t0 + 3.2, (FACTS[i + 1] || [1e9])[0] - 0.1, DUR - 0.3);
    if (t < t0 || t > t1) continue;
    const p = popIn(t, t0, 0.3), out = 1 - sstep(t1 - 0.25, t1, t); const k = Math.max(0.01, p) * out; if (k <= 0.01) continue;
    const g = octx; g.save(); g.translate(W / 2, H * 0.715); g.scale(k, k); g.rotate(-0.02 + 0.01 * Math.sin(t * 3));
    const bw = W * 0.86, bh = 190; g.fillStyle = "rgba(20,17,15,0.35)"; g.beginPath(); g.roundRect(-bw / 2 + 8, -bh / 2 + 10, bw, bh, 40); g.fill();
    const gr = g.createLinearGradient(0, -bh / 2, 0, bh / 2); gr.addColorStop(0, "#fff36a"); gr.addColorStop(1, "#ffc21a"); g.fillStyle = gr; g.strokeStyle = "#14110f"; g.lineWidth = 9; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, 40); g.fill(); g.stroke();
    g.fillStyle = "#ff3a6a"; g.beginPath(); g.roundRect(-bw / 2 + 22, -bh / 2 - 34, 230, 66, 24); g.fill(); g.stroke();
    g.font = "700 44px Fredoka, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#ffffff"; g.fillText("💡 FACT", -bw / 2 + 137, -bh / 2 + 2);
    g.fillStyle = "#14110f"; g.font = "700 50px Fredoka, sans-serif"; g.fillText(a, 0, -22); g.fillText(b, 0, 46); g.restore();
  }
}
const thumbSeg = { t0: -1, t1: 1e9, show: [setB], flash: 0, push: 0, setup: () => { const c = frameB(L(12) + 0.6); return { ...c, ...FR(HHB.clone().add(V(0.15, 0.55, 0)), 3.4, 10, -4, 46) }; } };

installFrames({
  segments: THUMB ? [thumbSeg] : [
    { t0: -1, t1: tCut + 0.12, show: [setA], setup: (t) => frameA(t), push: 0 },
    { t0: tCut, t1: DUR + 1, show: [setB], setup: (t) => frameB(t), push: 0, flash: 0.5 },
  ],
  allSets: [setA, setB], flash: true, sat: 1.18, post: THUMB ? thumbText : factCards,
  warm: THUMB || new URLSearchParams(location.search).has("nowarm") ? [] : [0.3, 2.5, 4.5, 7, 9.5, 11.5, 14, 16.5, 18.5, 20.5, 23, 25.5, 27.5, 29.5, 31.5, 34, 36.5, 39, 41.5, 44, 46.5, 49, 51.5, 54, 56.5, 59, 61.5, 63.5],
});
