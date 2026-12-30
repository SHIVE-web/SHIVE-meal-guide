// Shopping Cart (Oklahoma City, 1937): Sylvan Goldman's shoppers stop buying the moment their baskets get heavy, so he
// bolts wheels and two baskets onto a folding chair. Nobody touches it, a customer yanks his sleeve, the rival grocer
// across the street laughs with cash floating around him. So Goldman hires fake shoppers who stroll past with carts
// loaded to the ceiling... Saturday hits, a basket drops, ten carts roll, and the rival's apron hits the floor.
// Ending: the register's receipt runs to the floor, the money flies, a top-down store maze shows the walk past every
// snack to the milk at the back, and the grinning cart rolls out pulling its own trailer.
// Sets: S = Goldman's store (front zone, aisles, checkout, milk cooler; no ceiling so the camera can crane to top-down),
//       O = his back office at night (the folding chair), R = the street outside the rival's store.
import {
  THREE, W, H, DUR, clamp, lerp, sstep, easeIO, easeOut, V, mulberry, popIn, wt, LS,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS,
  makeStick, blinkAt, signText, makeBoard, redrawBoard, makePuffs, burst,
  P, walkPose, cam, makeRig, installFrames, octx, out, moodTrack, LOOK, glowSprite, HEAD_R, camera, energyAt, ePeak,
} from "../lib/core.js";
import { surface, grime, softbox, scatter, waterMaterial, waterPuddle, setWaterTime } from "../lib/surface.js";
LOOK.skewLines = true;

const PI = Math.PI;
Object.assign(MOODS, {
  store37: { top: 0x6a9ad8, bot: 0xffe4b8, sun: 0xffe2b0, sunI: 2.8, sunDir: [9, 3.8, 7], hemiS: 0xfff0dc, hemiG: 0x7a4a30, hemiI: 0.55, fog: 0xb0c4d8, fogN: 60, fogF: 200, exp: 1.08, sunSky: [1, 0.35, 0.2], stars: 0 },
  sat37: { top: 0x4a9ae8, bot: 0xfff0c8, sun: 0xfff0c8, sunI: 3.0, sunDir: [8, 5.0, 7], hemiS: 0xfff8e8, hemiG: 0x8a5a3a, hemiI: 0.6, fog: 0xc8d8e8, fogN: 60, fogF: 200, exp: 1.1, sunSky: [1, 0.4, 0.2], stars: 0 },
  night37: { top: 0x141c48, bot: 0x4a3a6a, sun: 0xffc890, sunI: 1.6, sunDir: [9, 3.0, 7], hemiS: 0x8a98d8, hemiG: 0x2a1a2a, hemiI: 0.38, fog: 0x2a2a4a, fogN: 40, fogF: 140, exp: 0.95, sunSky: [1, 0.2, 0.2], stars: 0.9 },
  street37: { top: 0x3a86e0, bot: 0xffe0b0, sun: 0xffe0b0, sunI: 2.9, sunDir: [9, 3.6, 7], hemiS: 0xe8f4ff, hemiG: 0x8a6a4a, hemiI: 0.52, fog: 0xd8d0c0, fogN: 60, fogF: 220, exp: 1.06, sunSky: [-0.4, 0.3, -1], stars: 0 },
  streetDim: { top: 0x6a6a8a, bot: 0xc8a88a, sun: 0xffc8a0, sunI: 2.0, sunDir: [9, 2.6, 7], hemiS: 0xc8c0d8, hemiG: 0x4a3a3a, hemiI: 0.42, fog: 0xa8a0a0, fogN: 50, fogF: 200, exp: 0.92, sunSky: [-0.4, 0.2, -1], stars: 0 },
});

// ================================================================== textures + materials
const T = {};
T.tiles = canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#ff8a5a" : "#fff4dc"; g.fillRect(x * 32, y * 32, 32, 32); } speckle(g, w, h, 300, ["#e8c8a0", "#d86a3a"], 1, 2, 0.25); }, [10, 12]);
T.wall = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#ffe07a"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff09a"; for (let k = 0; k < 8; k++) g.fillRect(k * 32, 0, 14, h); speckle(g, w, h, 160, ["#f0d06a", "#fff4b0"], 1, 2, 0.3); }, [6, 2]);
T.wains = canvasTex(256, 128, (g, w, h) => { g.fillStyle = "#2ab8a8"; g.fillRect(0, 0, w, h); g.strokeStyle = "#1a8a7a"; g.lineWidth = 6; for (let k = 0; k < 4; k++) g.strokeRect(k * 64 + 8, 12, 48, h - 24); }, [8, 1]);
T.wire = canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = "#e8ecf4"; g.lineWidth = 7; for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(k * 16, 0); g.lineTo(k * 16, h); g.moveTo(0, k * 16); g.lineTo(w, k * 16); g.stroke(); } }, [3, 2]);
T.brick = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#c8563a"; g.fillRect(0, 0, w, h); g.fillStyle = "#f0e0d0"; for (let y = 0; y < 16; y++) { g.fillRect(0, y * 16, w, 2); for (let x = 0; x < 8; x++) g.fillRect(((x * 32) + (y % 2) * 16) % w, y * 16, 2, 16); } speckle(g, w, h, 200, ["#a84a3a", "#e8846a"], 1, 3, 0.4); }, [4, 3]);
T.road = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#4a4a54"; g.fillRect(0, 0, w, h); speckle(g, w, h, 500, ["#3a3a44", "#5a5a64"], 1, 3, 0.6); g.fillStyle = "#ffd23f"; for (let k = 0; k < 4; k++) g.fillRect(k * 64 + 8, h / 2 - 5, 40, 10); }, [12, 1]);
T.pave = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#e8dcc4"; g.fillRect(0, 0, w, h); g.strokeStyle = "#c8b898"; g.lineWidth = 3; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, h); g.moveTo(0, k * 64); g.lineTo(w, k * 64); g.stroke(); } }, [14, 3]);
T.planks = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#b8743a"; g.fillRect(0, 0, w, h); for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#a8642a" : "#c8844a"; g.fillRect(0, k * 32, w, 30); } }, [4, 4]);
T.officeWall = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#8a6ad8"; g.fillRect(0, 0, w, h); g.fillStyle = "#9a7ae8"; for (let k = 0; k < 8; k++) g.fillRect(k * 32, 0, 12, h); }, [4, 2]);
T.awn = canvasTex(256, 128, (g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#ffffff" : "#3ab86a"; g.fillRect(k * 32, 0, 32, h); } }, [2, 1]);
T.awnG = canvasTex(256, 128, (g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#ffffff" : "#e8303a"; g.fillRect(k * 32, 0, 32, h); } }, [2, 1]);
const MAT = {
  tiles: new THREE.MeshStandardMaterial({ map: T.tiles, roughness: 0.35 }),
  wall: new THREE.MeshStandardMaterial({ map: T.wall, roughness: 0.9 }),
  wains: new THREE.MeshStandardMaterial({ map: T.wains, roughness: 0.6 }),
  wire: new THREE.MeshStandardMaterial({ map: T.wire, alphaTest: 0.4, transparent: false, side: THREE.DoubleSide, metalness: 0.8, roughness: 0.25, color: 0xffffff }),
  brick: new THREE.MeshStandardMaterial({ map: T.brick, roughness: 0.9 }),
  road: new THREE.MeshStandardMaterial({ map: T.road, roughness: 0.9 }),
  pave: new THREE.MeshStandardMaterial({ map: T.pave, roughness: 0.9 }),
  planks: new THREE.MeshStandardMaterial({ map: T.planks, roughness: 0.7 }),
  officeWall: new THREE.MeshStandardMaterial({ map: T.officeWall, roughness: 0.9 }),
  awn: new THREE.MeshStandardMaterial({ map: T.awn, roughness: 0.7, side: THREE.DoubleSide }),
  awnG: new THREE.MeshStandardMaterial({ map: T.awnG, roughness: 0.7, side: THREE.DoubleSide }),
  wood: M.std(0xa8582a, { roughness: 0.55 }),
  shelf: M.std(0x2b8eff, { roughness: 0.45 }),
  shelfIn: M.std(0xe8f0ff, { roughness: 0.6 }),
  chrome: M.std(0xdfe4ec, { roughness: 0.15, metalness: 0.95 }),
  iron: M.std(0x3a3a48, { roughness: 0.35, metalness: 0.7 }),
  red: M.std(0xe8303a, { roughness: 0.4 }),
  white: M.std(0xfff8f0, { roughness: 0.5 }),
  dark: M.std(0x1a1a1e, { roughness: 0.4 }),
  yellow: M.std(0xffd23f, { roughness: 0.5 }),
  green: M.std(0x3ab86a, { roughness: 0.5 }),
  apron: M.std(0x2ac87a, { roughness: 0.7, side: THREE.DoubleSide }),
  glass: new THREE.MeshStandardMaterial({ color: 0xdff2ff, roughness: 0.05, transparent: true, opacity: 0.3 }),
  gold: M.std(0xffc83a, { roughness: 0.2, metalness: 0.95, emissive: 0x8a5a00, emissiveIntensity: 0.35 }),
  cooler: M.std(0xf4f8ff, { roughness: 0.3, metalness: 0.2 }),
  tumble: M.std(0xb8925a, { roughness: 1 }),
};

// ================================================================== helpers
const hide = (pool) => pool.forEach((p) => (p.s.visible = false));
const adopt = (pool, parent) => pool.forEach((p) => { scene.remove(p.s); parent.add(p.s); });
const face = (ch, t, seed, f) => ch.setFace(Object.assign({}, f, blinkAt(t, seed) && !f.eyes ? { eyes: "closed" } : {}), f.look || { x: 0, y: 0 });
const FR = (tg, d, az, el, fov = 46) => { const a = az * PI / 180, e = el * PI / 180; return cam(tg.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d)), tg.clone(), fov); };
function pulse(c, t, tp, a, dur = 0.45) { const u = (t - tp) / dur; if (u > 0 && u < 1) { const k = u < 0.2 ? easeOut(u / 0.2) : 1 - easeIO((u - 0.2) / 0.8); c.fov *= 1 - a * k; } return c; }
function poseAt(ch, pos, ry) { ch.root.visible = true; ch.root.position.copy(pos); ch.root.rotation.set(0, ry, 0); ch.root.updateMatrixWorld(true); }
const facing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const tg = (x, y, z) => V(x, y, z);
const toL = (ch, w) => { const v = ch.root.worldToLocal(w.clone()); return [v.x, v.y, v.z]; };
const head = (p, y = 1.95) => p.clone().add(V(0, y, 0));
const vl = (a, b, u) => new THREE.Vector3().lerpVectors(a, b, u);
function loopBurst(pool, t, start, period, origin, o) { if (t < start) return; burst(pool, t, start + Math.floor((t - start) / period) * period, origin, o); }
const signBoard = (parent, w, h, txt, col, size = 0.55, fg = "#ffffff") => makeBoard(w, h, (g, ww, hh) => { g.clearRect(0, 0, ww, hh); g.fillStyle = col; g.beginPath(); g.roundRect(4, 4, ww - 8, hh - 8, 26); g.fill(); g.lineWidth = 8; g.strokeStyle = "#ffffff"; g.stroke(); signText(g, txt, ww / 2, hh / 2 + 6, hh * size, fg, null); }, { frame: false, glow: 0.9, parent, transparent: true });
const squash = (ch, k) => ch.headG.scale.set(1.1 * (1 - 0.05 * k), 1.1 * (1 + 0.08 * k), 1.1 * (1 - 0.03 * k));

// the grinning ACTOR badge (the hook's face cutout)
const BADGE_TEX = (wink) => canvasTex(512, 512, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(256, 256, 250, 0, 7); g.fill(); g.lineWidth = 18; g.strokeStyle = "#14110f"; g.stroke();
  g.fillStyle = "#fff4e4"; g.beginPath(); g.arc(256, 246, 196, 0, 7); g.fill(); g.lineWidth = 12; g.stroke();
  g.fillStyle = "rgba(255,110,140,0.55)"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(256 + s * 118, 286, 40, 24, 0, 0, 7); g.fill(); }
  g.fillStyle = "#14110f"; g.strokeStyle = "#14110f"; g.lineCap = "round";
  for (const s of [-1, 1]) { const x = 256 + s * 74, y = 200;
    if (wink && s === 1) { g.lineWidth = 14; g.beginPath(); g.moveTo(x - 34, y); g.quadraticCurveTo(x, y - 30, x + 34, y); g.stroke(); continue; }
    g.beginPath(); g.ellipse(x, y, 40, 50, 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x - 12, y - 18, 14, 0, 7); g.fill(); g.beginPath(); g.arc(x + 14, y + 14, 7, 0, 7); g.fill(); g.fillStyle = "#14110f";
    g.lineWidth = 14; g.beginPath(); g.moveTo(x - 36, y - 76); g.lineTo(x + 30, y - 88 + s * 0); g.stroke(); }
  g.fillStyle = "#fff"; g.lineWidth = 12; g.beginPath(); g.moveTo(110, 286); g.quadraticCurveTo(256, 470, 402, 286); g.quadraticCurveTo(256, 330, 110, 286); g.fill(); g.stroke();
  g.lineWidth = 6; for (let k = 1; k < 6; k++) { const x = 110 + k * 48.7; g.beginPath(); g.moveTo(x, 300); g.lineTo(x, 300 + 80 * Math.sin(PI * k / 6)); g.stroke(); }
  g.fillStyle = "#e82060"; g.beginPath(); g.roundRect(136, 432, 240, 62, 30); g.fill(); g.lineWidth = 8; g.stroke(); signText(g, "ACTOR ⭐", 256, 465, 40, "#ffffff", null);
});
const BADGE_M = [false, true].map((wk) => new THREE.MeshBasicMaterial({ map: BADGE_TEX(wk), transparent: true, depthWrite: true, alphaTest: 0.1 }));

const BADGE_OFF = new THREE.Vector3(0.44, 1.44, 0.3);   // badge on a stalk at the cart's front-right corner
// 1937 Goldman cart: a folding-chair frame on four wheels, two wire baskets, a handle bar
function makeCart(parent, o = {}) {
  const g = new THREE.Group(); parent.add(g);
  const parts = { wheels: [], baskets: [], frame: [], handle: null };
  for (const sx of [-1, 1]) { // X legs of the folding chair
    for (const k of [-1, 1]) { const l = cyl(0.018, 0.018, 1.02, MAT.chrome, sx * 0.3, 0.5, 0, g, 8); l.rotation.x = k * 0.42; parts.frame.push(l); }
    const up = cyl(0.018, 0.018, 0.65, MAT.chrome, sx * 0.3, 0.98, -0.27, g, 8); parts.frame.push(up); }
  for (const [y, w] of [[0.42, 0.7], [0.86, 0.74]]) { const b = new THREE.Group(); b.position.y = y; g.add(b);
    const m = MAT.wire; const bx = (ww, hh, dd, x, yy, z) => { const p = mesh(new THREE.BoxGeometry(ww, hh, dd), m, false, false); p.position.set(x, yy, z); b.add(p); };
    bx(w, 0.01, 0.48, 0, 0, 0); bx(w, 0.26, 0.01, 0, 0.13, 0.24); bx(w, 0.26, 0.01, 0, 0.13, -0.24); bx(0.01, 0.26, 0.48, w / 2, 0.13, 0); bx(0.01, 0.26, 0.48, -w / 2, 0.13, 0);
    const rim = box(w + 0.03, 0.025, 0.51, MAT.chrome, 0, 0.26, 0, b); rim.material = MAT.chrome; const rimIn = box(w - 0.03, 0.03, 0.45, MAT.dark, 0, 0.26, 0, b); rimIn.visible = false;
    parts.baskets.push(b); }
  const hb = new THREE.Group(); hb.position.set(0, 1.28, -0.3); g.add(hb); const bar = cyl(0.025, 0.025, 0.72, M.std(0xe8303a, { roughness: 0.3 }), 0, 0, 0, hb, 10); bar.rotation.z = PI / 2; withOutline(bar, 0.004); parts.handle = hb;
  for (const [x, z] of [[-0.3, 0.42], [0.3, 0.42], [-0.3, -0.42], [0.3, -0.42]]) { const w = new THREE.Group(); w.position.set(x, 0.075, z); g.add(w); const tyre = cyl(0.075, 0.075, 0.05, MAT.dark, 0, 0, 0, w, 16); tyre.rotation.z = PI / 2; const hub = cyl(0.03, 0.03, 0.06, MAT.chrome, 0, 0, 0, w, 10); hub.rotation.z = PI / 2; parts.wheels.push(w); }
  if (o.badge) { const bd = mesh(new THREE.CircleGeometry(0.25, 40), BADGE_M[0], false, false); bd.position.copy(BADGE_OFF); g.add(bd); parts.badge = bd;
    const st = cyl(0.012, 0.012, 0.42, MAT.chrome, BADGE_OFF.x - 0.05, 1.05, BADGE_OFF.z - 0.06, g, 6); st.rotation.z = 0.12; }
  g.userData = parts;
  return g;
}
const rollWheels = (c, d) => c.userData.wheels.forEach((w) => (w.rotation.x = d / 0.075));
// a tower of groceries in a cart (grows with u)
const GROC_COLS = [0xff4a6a, 0xffd23f, 0x2b8eff, 0x3ab86a, 0xff8a2a, 0xb84ad8, 0xffffff];
function makeTower(parent, n = 12, seed = 3) {
  const g = new THREE.Group(); parent.add(g); const rn = mulberry(seed); const items = [];
  for (let k = 0; k < n; k++) { const w = 0.22 + rn() * 0.2, h = 0.2 + rn() * 0.2, d = 0.2 + rn() * 0.16; const b = box(w, h, d, M.std(GROC_COLS[k % GROC_COLS.length], { roughness: 0.5 }), (rn() - 0.5) * 0.36, 0, (rn() - 0.5) * 0.2, g); withOutline(b, 0.004); b.rotation.y = (rn() - 0.5) * 0.6; items.push({ m: b, h }); }
  let y = 0; items.forEach((it) => { it.y = y + it.h / 2; y += it.h * 0.92; });
  g.userData = { items, H: y }; return g;
}
function setTower(tw, u, t = 0) { tw.userData.items.forEach((it, k) => { const p = clamp(u * tw.userData.items.length - k); it.m.visible = p > 0.01; it.m.position.y = it.y + (1 - easeOut(p)) * 0.8; it.m.rotation.z = 0.04 * Math.sin(t * 3 + k); }); }
// a hand basket
function makeHandBasket(parent) { const g = new THREE.Group(); parent.add(g);
  const b = mesh(new THREE.BoxGeometry(0.42, 0.22, 0.3), MAT.wire, false, false); b.position.y = 0.11; g.add(b); box(0.44, 0.02, 0.32, MAT.chrome, 0, 0.22, 0, g);
  const hd = mesh(new THREE.TorusGeometry(0.17, 0.012, 6, 20, PI), MAT.chrome); hd.position.y = 0.22; g.add(hd);
  const rn = mulberry(9); for (let k = 0; k < 5; k++) { const p = box(0.12, 0.14, 0.1, M.std(GROC_COLS[k], { roughness: 0.5 }), (rn() - 0.5) * 0.28, 0.12, (rn() - 0.5) * 0.15, g); p.rotation.y = rn(); }
  return g; }

// sunglasses (the cart's... no: Goldman's ending gag) -- wrap-around extruded frames on the head group
function makeShades(ch) {
  const shades = new THREE.Group(); ch.headG.add(shades); shades.visible = false;
  const frameM = new THREE.MeshPhysicalMaterial({ color: 0x0c0c10, roughness: 0.18, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 });
  const lensM = new THREE.MeshPhysicalMaterial({ color: 0x141428, roughness: 0.02, metalness: 0.6, clearcoat: 1, emissive: 0x0a2a4a, emissiveIntensity: 0.35 });
  const shape = (wt, wb, h, r) => { const s = new THREE.Shape(), x0 = -wt / 2, x1 = wt / 2, b0 = -wb / 2, b1 = wb / 2, y0 = -h / 2, y1 = h / 2;
    s.moveTo(x0 + r, y1); s.lineTo(x1 - r, y1); s.quadraticCurveTo(x1, y1, x1, y1 - r); s.lineTo(b1, y0 + r); s.quadraticCurveTo(b1, y0, b1 - r, y0); s.lineTo(b0 + r, y0); s.quadraticCurveTo(b0, y0, b0, y0 + r); s.lineTo(x0, y1 - r); s.quadraticCurveTo(x0, y1, x0 + r, y1); return s; };
  const rimG = new THREE.ExtrudeGeometry(shape(0.23, 0.19, 0.14, 0.035), { depth: 0.02, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 6 });
  const lensG = new THREE.ExtrudeGeometry(shape(0.195, 0.16, 0.11, 0.03), { depth: 0.008, bevelEnabled: false, curveSegments: 6 });
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.118, 0.035, 0.372); piv.rotation.set(-0.06, sx * 0.34, sx * -0.04); shades.add(piv);
    const rim = mesh(rimG, frameM); rim.position.z = -0.006; piv.add(rim); withOutline(rim, 0.006);
    const ln = mesh(lensG, lensM); ln.position.z = 0.017; piv.add(ln);
    const arm = box(0.018, 0.026, 0.38, frameM, sx * 0.392, 0.05, 0.16, shades); arm.rotation.y = sx * -0.05; withOutline(arm, 0.004); }
  const bridge = mesh(new THREE.TorusGeometry(0.03, 0.012, 8, 14, PI), frameM); bridge.position.set(0, 0.062, 0.404); shades.add(bridge);
  const gl = glowSprite(0xffffff, 0.16, TEX.glowWhite, shades); gl.position.set(-0.15, 0.06, 0.43); shades.userData.glint = gl;
  return shades;
}
// "$" bill sprites
const BILL = canvasTex(128, 72, (g, w, h) => { g.fillStyle = "#5ac87a"; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 10); g.fill(); g.lineWidth = 5; g.strokeStyle = "#1a5a2a"; g.stroke(); g.fillStyle = "#e8ffe8"; g.beginPath(); g.arc(w / 2, h / 2, 22, 0, 7); g.fill(); signText(g, "$", w / 2, h / 2 + 3, 36, "#1a7a3a", null); });
function cashPool(n, parent) { const arr = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: BILL, transparent: true, depthWrite: false })); s.visible = false; parent.add(s); arr.push({ s, a: Math.random(), b: Math.random(), c: Math.random() }); } return arr; }
function floatCash(pool, t, center, r = 0.9, on = 1) { pool.forEach((p, i) => { const a = p.a * PI * 2 + t * (0.6 + p.b * 0.6), y = ((p.c + t * 0.25) % 1); p.s.visible = on > 0.01; p.s.position.set(center.x + Math.cos(a) * r * (0.7 + p.b * 0.5), center.y + y * 1.6 - 0.4, center.z + Math.sin(a) * r * 0.6);
  p.s.scale.set(0.3 * on, 0.17 * on, 1); p.s.material.rotation = Math.sin(t * 3 + i) * 0.4; p.s.material.opacity = on * Math.min(1, Math.sin(PI * y) * 2); }); }

// ================================================================== SET S: Goldman's store
const setS = new THREE.Group(); scene.add(setS);
const SX0 = -5.2, SX1 = 5.2, SZ0 = -8, SZ1 = 8.5, WALL_H = 3.4;
const ROWS = [-2.6, 0, 2.6], RZ0 = -5.6, RZ1 = 2.0;
const productIM = [];
{ const fl = mesh(new THREE.PlaneGeometry(SX1 - SX0, SZ1 - SZ0), MAT.tiles, false, true); fl.rotation.x = -PI / 2; fl.position.set(0, 0, (SZ0 + SZ1) / 2); setS.add(fl);
  const wl = (w, x, z, ry) => { const p = mesh(new THREE.PlaneGeometry(w, WALL_H), MAT.wall, false, true); p.position.set(x, WALL_H / 2, z); p.rotation.y = ry; setS.add(p); const wn = mesh(new THREE.PlaneGeometry(w, 0.8), MAT.wains, false, true); wn.position.set(x, 0.4, z); wn.rotation.y = ry; wn.translateZ(0.01); setS.add(wn); };
  wl(SX1 - SX0, 0, SZ0, 0); wl(SZ1 - SZ0, SX0, (SZ0 + SZ1) / 2, PI / 2); wl(SZ1 - SZ0, SX1, (SZ0 + SZ1) / 2, -PI / 2);
  // front wall with the entrance (doors at x 2.5..4.5) and big windows
  for (const [x0, x1] of [[SX0, -1.6], [-0.4, 2.5]]) { const p = mesh(new THREE.PlaneGeometry(x1 - x0, 0.9), MAT.wains, false, true); p.position.set((x0 + x1) / 2, 0.45, SZ1); p.rotation.y = PI; setS.add(p);
    const tp = mesh(new THREE.PlaneGeometry(x1 - x0, 0.7), MAT.wall, false, true); tp.position.set((x0 + x1) / 2, WALL_H - 0.35, SZ1); tp.rotation.y = PI; setS.add(tp);
    const gl = mesh(new THREE.PlaneGeometry(x1 - x0, WALL_H - 1.6), MAT.glass, false, false); gl.position.set((x0 + x1) / 2, 0.9 + (WALL_H - 1.6) / 2, SZ1); gl.rotation.y = PI; setS.add(gl); }
  { const p = mesh(new THREE.PlaneGeometry(1.2, WALL_H), MAT.wall, false, true); p.position.set(-1.0, WALL_H / 2, SZ1); p.rotation.y = PI; setS.add(p); }
  { const p = mesh(new THREE.PlaneGeometry(0.7, WALL_H), MAT.wall, false, true); p.position.set(4.85, WALL_H / 2, SZ1); p.rotation.y = PI; setS.add(p); const tp = mesh(new THREE.PlaneGeometry(2.0, 0.8), MAT.wall, false, true); tp.position.set(3.5, WALL_H - 0.4, SZ1); tp.rotation.y = PI; setS.add(tp); }
  // the street outside the windows
  const st = mesh(new THREE.PlaneGeometry(60, 30), MAT.pave, false, true); st.rotation.x = -PI / 2; st.position.set(0, -0.01, SZ1 + 15); setS.add(st);
  for (let k = 0; k < 6; k++) { const b = box(5, 4 + (k % 3), 3, [MAT.brick, M.std(0x8ad8ff), M.std(0xffa8c8)][k % 3], -14 + k * 6, 2.5, SZ1 + 12, setS); withOutline(b, 0.01); }
  // shelves: blue gondolas with three levels of colourful products each side, signs on top
  const rn = mulberry(17); const geo = new THREE.BoxGeometry(1, 1, 1);
  for (const x of ROWS) {
    const len = RZ1 - RZ0, cz = (RZ0 + RZ1) / 2;
    const base = box(0.9, 0.12, len, MAT.shelf, x, 0.06, cz, setS); const back = box(0.08, 1.62, len, MAT.shelf, x, 0.81, cz, setS); withOutline(back, 0.006);
    for (const y of [0.42, 0.86, 1.3]) for (const s of [-1, 1]) box(0.42, 0.03, len, MAT.shelfIn, x + s * 0.24, y, cz, setS);
    box(0.92, 0.05, len + 0.04, MAT.shelf, x, 1.64, cz, setS);
    const N = Math.floor(len / 0.27) * 3 * 2, im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.45 }), N); im.castShadow = true; im.receiveShadow = true; let i = 0;
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    for (const y of [0.42, 0.86, 1.3]) for (const s of [-1, 1]) for (let k = 0; k < Math.floor(len / 0.27); k++) {
      const h = 0.16 + rn() * 0.2, w = 0.2 + rn() * 0.12; m4.compose(V(x + s * 0.24, y + 0.015 + h / 2, RZ0 + 0.15 + k * 0.27), new THREE.Quaternion(), V(w, h, 0.2)); im.setMatrixAt(i, m4); im.setColorAt(i, col.setHex(GROC_COLS[Math.floor(rn() * 6)])); i++; }
    setS.add(im); productIM.push(im); }
}
// aisle signs lying on top of the gondolas (readable from the top-down camera) + standing ones for the floor shots
const AISLE = ["🥤 SODA", "🍬 CANDY", "🍟 CHIPS"];
const aisleTop = ROWS.map((x, i) => { const b = makeBoard(0.8, 2.4, (g, w, h, st) => { g.fillStyle = st === "on" ? "#ff4a98" : "#ffffff"; g.fillRect(0, 0, w, h); g.lineWidth = 14; g.strokeStyle = "#14110f"; g.strokeRect(7, 7, w - 14, h - 14);
  g.save(); g.translate(w / 2, h / 2); g.rotate(-PI / 2); signText(g, AISLE[i], 0, 10, w * 0.46, st === "on" ? "#ffffff" : "#ff4a98", null); g.restore(); }, { frame: false, glow: 0.7, parent: setS, state: "off" });
  b.rotation.x = -PI / 2; b.position.set(x, 1.68, (RZ0 + RZ1) / 2); return b; });
const aisleHang = ROWS.map((x, i) => { const b = signBoard(setS, 1.2, 0.4, AISLE[i], ["#ff7a2a", "#ff4a98", "#2b8eff"][i], 0.5); b.position.set(x, 2.5, RZ1 + 0.1); cyl(0.006, 0.006, 0.9, MAT.dark, x, 3.0, RZ1 + 0.1, setS, 4); return b; });
// milk cooler at the far back corner
const MILK = V(-3.7, 0, SZ0 + 0.5);
const milkGlow = [];
{ const c = box(2.6, 2.0, 0.8, MAT.cooler, MILK.x, 1.0, MILK.z, setS); withOutline(c, 0.01); box(2.4, 1.6, 0.02, MAT.glass, MILK.x, 1.05, MILK.z + 0.41, setS);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 7; k++) { const b = cyl(0.08, 0.09, 0.32, M.std(0xffffff, { roughness: 0.3, emissive: 0xbfe8ff, emissiveIntensity: 0.2 }), MILK.x - 1.0 + k * 0.33, 0.45 + r * 0.5, MILK.z + 0.2, setS, 12); milkGlow.push(b); const cap = cyl(0.05, 0.05, 0.05, MAT.red, b.position.x, b.position.y + 0.18, b.position.z, setS, 10); }
  const top = makeBoard(2.4, 0.9, (g, w, h, st) => { g.fillStyle = st === "on" ? "#2b8eff" : "#e8f4ff"; g.fillRect(0, 0, w, h); g.lineWidth = 14; g.strokeStyle = "#14110f"; g.strokeRect(7, 7, w - 14, h - 14); signText(g, "🥛 MILK", w / 2, h / 2 + 8, h * 0.5, st === "on" ? "#ffffff" : "#2b8eff", null); }, { frame: false, glow: 0.8, parent: setS, state: "off" });
  top.rotation.x = -PI / 2; top.position.set(MILK.x, 2.03, MILK.z); setS.userData.milkTop = top;
  const sg = signBoard(setS, 1.4, 0.42, "🥛 MILK", "#2b8eff", 0.55); sg.position.set(MILK.x, 2.5, MILK.z + 0.1); }
// checkout counter + register + long receipt
const REG = V(-3.4, 0, 4.4);
const regGroup = new THREE.Group(); setS.add(regGroup);
const receipt = mesh(new THREE.PlaneGeometry(0.22, 1), new THREE.MeshStandardMaterial({ color: 0xfffff4, roughness: 0.9, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.15 }), false, false);
{ const c = box(1.6, 0.95, 0.8, MAT.wood, REG.x, 0.475, REG.z, setS); withOutline(c, 0.008); box(1.64, 0.05, 0.84, MAT.red, REG.x, 0.97, REG.z, setS);
  const r = box(0.5, 0.36, 0.42, MAT.gold, REG.x + 0.3, 1.18, REG.z, regGroup); withOutline(r, 0.006); const tp = box(0.4, 0.14, 0.2, MAT.gold, REG.x + 0.3, 1.43, REG.z - 0.1, regGroup); tp.rotation.x = -0.4;
  for (let k = 0; k < 6; k++) { const kb = cyl(0.03, 0.03, 0.04, MAT.white, REG.x + 0.18 + (k % 3) * 0.12, 1.37, REG.z + 0.1 + Math.floor(k / 3) * 0.08, regGroup, 10); kb.rotation.x = -0.4; }
  receipt.position.set(REG.x + 0.3, 1.0, REG.z + 0.43); setS.add(receipt); }
const counterBoard = makeBoard(1.6, 0.6, (g, w, h, st) => { g.fillStyle = "#1e3a2a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#ffd23f"; g.lineWidth = 12; g.strokeRect(8, 8, w - 16, h - 16);
  const v = Number(String(st).slice(1)) || 0; signText(g, "$" + Math.round(v).toLocaleString("en-US"), w / 2, h / 2 + 8, h * 0.46, "#ffffff", null); }, { frame: true, glow: 0.6, parent: setS, state: "r0" });
counterBoard.position.set(REG.x + 0.1, 2.55, SZ1 - 0.08); counterBoard.rotation.y = PI;
// wall calendar on the right wall (the "1937" beat) and "SATURDAY"
const calS = makeBoard(0.9, 1.1, (g, w, h, st) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.fillStyle = st === "sat" ? "#ff4a98" : "#e8303a"; g.fillRect(0, 0, w, h * 0.26);
  if (st === "sat") { signText(g, "SATURDAY", w / 2, h * 0.15, h * 0.12, "#ffffff", null); signText(g, "🛒🛒🛒", w / 2, h * 0.55, h * 0.18, "#2a2a2a", null); }
  else { signText(g, "OKLAHOMA CITY", w / 2, h * 0.15, h * 0.075, "#ffffff", null); signText(g, "1937", w / 2, h * 0.55, h * 0.3, "#2a2a2a", null); g.fillStyle = "#ccc"; for (let k = 0; k < 7; k++) g.fillRect(w * 0.12 + k * w * 0.11, h * 0.82, w * 0.08, h * 0.05); } }, { frame: false, glow: 0.5, parent: setS, state: "37" });
calS.position.set(SX1 - 0.03, 2.1, 3.6); calS.rotation.y = -PI / 2;
const storeSign = signBoard(setS, 2.6, 0.55, "GOLDMAN'S GROCERY 🛒", "#e8303a", 0.42); storeSign.position.set(0.6, 2.95, SZ0 + 0.05);
// storefront facade for the 1937 dolly: brick front with the door gap (x 2.5..4.5), windows, awning, big sign
const facade = new THREE.Group(); setS.add(facade); facade.visible = false;
{ const fz = SZ1 + 0.08, bk = (x0, x1, y0, y1) => { const b = box(x1 - x0, y1 - y0, 0.14, MAT.brick, (x0 + x1) / 2, (y0 + y1) / 2, fz, facade); withOutline(b, 0.006); };
  bk(SX0, 2.5, 0, 0.9); bk(SX0, -1.6, 0.9, 2.7); bk(-1.6, -0.4, 0.9, 2.7); bk(4.5, SX1 + 0.3, 0, 2.7); bk(SX0, SX1 + 0.3, 2.7, 5.0);
  for (const [x0, x1] of [[SX0 + 0.1, -1.7], [-0.3, 2.4]]) { const aw = mesh(new THREE.PlaneGeometry(x1 - x0, 0.9), MAT.awnG); aw.position.set((x0 + x1) / 2, 2.62, fz + 0.4); aw.rotation.x = -0.95; facade.add(aw); }
  for (const s_ of [-1, 1]) box(0.12, 2.6, 0.2, MAT.wood, 3.5 + s_ * 1.06, 1.3, fz, facade);
  for (const [x0, x1] of [[SX0, -1.6], [-0.4, 2.5]]) { const gl = mesh(new THREE.PlaneGeometry(x1 - x0, 1.8), MAT.glass, false, false); gl.position.set((x0 + x1) / 2, 1.8, fz + 0.08); facade.add(gl); }
  const sg = makeBoard(3.6, 1.2, (g, w, h) => { g.fillStyle = "#e8303a"; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 40); g.fill(); g.lineWidth = 14; g.strokeStyle = "#ffffff"; g.stroke();
    signText(g, "GOLDMAN'S 🛒", w / 2, h * 0.42, h * 0.36, "#ffffff", "#14110f"); signText(g, "EST. 1937 · OKLAHOMA CITY", w / 2, h * 0.78, h * 0.13, "#ffd23f", null); }, { frame: false, glow: 1.0, parent: facade });
  sg.position.set(3.3, 3.55, fz + 0.09);
  for (const x of [-3.5, 1.0, 3.5]) { const l = glowSprite(0xfff0c0, 0.5, TEX.glowWhite, facade); l.position.set(x, 4.7, fz + 0.2); } }
// hanging lamps (hidden for the top-down shot)
const lamps = new THREE.Group(); setS.add(lamps);
for (const [x, z] of [[-1.3, 3.6], [1.3, 3.6], [-1.3, -2.5], [1.3, -2.5]]) { cyl(0.008, 0.008, 1.4, MAT.dark, x, 3.6, z, lamps, 4); const sh = cyl(0.1, 0.32, 0.24, M.std(0x2ab8a8, { roughness: 0.5, side: THREE.DoubleSide }), x, 2.9, z, lamps, 20); withOutline(sh, 0.006);
  const b = mesh(new THREE.SphereGeometry(0.07, 12, 8), M.std(0xfff4c8, { emissive: 0xffe8a0, emissiveIntensity: 1.6 })); b.position.set(x, 2.78, z); lamps.add(b); glowSprite(0xffd890, 0.9, TEX.glowWarm, lamps).position.set(x, 2.78, z);
  const pl = new THREE.PointLight(0xffd8a0, 2.0, 7, 1.6); pl.position.set(x, 2.7, z); lamps.add(pl); }
// carts: the hook cart (with the ACTOR badge), the lonely cart, three fake-shopper carts (with towers), the corral of ten
const hookCart = makeCart(setS, { badge: true });
const trophy = new THREE.Group(); setS.add(trophy);
{ const cup = mesh(new THREE.LatheGeometry([V(0, 0), V(0.12, 0), V(0.05, 0.05), V(0.04, 0.16), V(0.16, 0.24), V(0.2, 0.42), V(0.18, 0.44)].map((p) => new THREE.Vector2(p.x, p.y)), 24), MAT.gold); trophy.add(cup); withOutline(cup, 0.006);
  for (const s of [-1, 1]) { const h = mesh(new THREE.TorusGeometry(0.08, 0.018, 8, 16, PI), MAT.gold); h.position.set(s * 0.2, 0.32, 0); h.rotation.z = s * -PI / 2; trophy.add(h); }
  const st = glowSprite(0xffe8a0, 0.6, TEX.glowWhite, trophy); st.position.y = 0.3; }
const trailer = new THREE.Group(); setS.add(trailer);
{ const b = box(0.6, 0.3, 0.6, MAT.red, 0, 0.32, 0, trailer); withOutline(b, 0.005); for (const s of [-1, 1]) { const w = cyl(0.11, 0.11, 0.05, MAT.dark, s * 0.33, 0.11, 0, trailer, 14); w.rotation.z = PI / 2; } box(0.04, 0.04, 0.5, MAT.chrome, 0, 0.25, 0.5, trailer);
  const tw = makeTower(trailer, 6, 21); tw.position.y = 0.45; setTower(tw, 1); }
const loneCart = makeCart(setS);
const fakeCarts = [0, 1, 2].map(() => makeCart(setS));
const towers = fakeCarts.map((c, i) => { const tw = makeTower(c, 13, 5 + i); tw.position.set(0, 1.1, 0); return tw; });
const CORRAL = [];
for (let k = 0; k < 10; k++) { const c = makeCart(setS); CORRAL.push(c); }
const dropBasket = makeHandBasket(setS);
const handBaskets = [makeHandBasket(setS), makeHandBasket(setS)];
const shades = { visible: false };
// the top-down maze: glowing footstep dots along the route past every aisle to the milk
const ROUTE = [V(3.5, 0, 5.8), V(3.9, 0, 2.8), V(3.9, 0, -6.4), V(1.3, 0, -6.6), V(1.3, 0, 2.7), V(-1.3, 0, 2.9), V(-1.3, 0, -6.4), V(-3.6, 0, -6.6), V(-3.7, 0, -7.0)];
const routeCurve = new THREE.CatmullRomCurve3(ROUTE, false, "catmullrom", 0.1);
const DOTS = [];
for (let k = 0; k < 0; k++) { const p = routeCurve.getPointAt(k / 199); const s = glowSprite(k % 2 ? 0xffd23f : 0xff4a98, 0.8, TEX.glowWhite, setS); s.position.set(p.x, 0.08, p.z); s.visible = false; DOTS.push(s); }
const token = makeCart(setS); token.scale.setScalar(1.4);
const PATH_SEG = 600;
const pathLine = mesh(new THREE.TubeGeometry(routeCurve, PATH_SEG, 0.16, 8, false), new THREE.MeshBasicMaterial({ color: 0x00e5ff, toneMapped: false }), false, false);
const pathGlow = mesh(new THREE.TubeGeometry(routeCurve, PATH_SEG, 0.42, 8, false), new THREE.MeshBasicMaterial({ color: 0x7af0ff, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), false, false);
[pathLine, pathGlow].forEach((m) => { m.position.y = 0.12; m.visible = false; setS.add(m); });
const pathHead = glowSprite(0xffffff, 1.4, TEX.glowWhite, setS); pathHead.visible = false;
const setPath = (u) => { [pathLine, pathGlow].forEach((m) => { m.visible = u > 0.002; m.geometry.setDrawRange(0, Math.floor(PATH_SEG * u) * 8 * 6); }); };
// particles
const sweat = makePuffs(12, TEX.glowWhite, 0x9ad8ff, THREE.AdditiveBlending); adopt(sweat, setS);
const sparkS = makePuffs(18, TEX.glowWhite, 0xffe08a, THREE.AdditiveBlending); adopt(sparkS, setS);
const confetti = makePuffs(26, TEX.glowWhite, 0xffd23f, THREE.AdditiveBlending); adopt(confetti, setS);
const confetti2 = makePuffs(20, TEX.glowWhite, 0xff6ab8, THREE.AdditiveBlending); adopt(confetti2, setS);
const coins = makePuffs(20, TEX.glowWhite, 0xffc83a, THREE.AdditiveBlending); adopt(coins, setS);
const spill = makePuffs(10, TEX.glowWhite, 0xffffff, THREE.AdditiveBlending); adopt(spill, setS);
const dustS = makePuffs(14, TEX.smoke, 0xf0e0c8); adopt(dustS, setS);
const motes = makePuffs(20, TEX.glowWhite, 0xfff0c8, THREE.AdditiveBlending); adopt(motes, setS);
const cashS = cashPool(16, setS);

// ================================================================== SET O: the back office at night
const setO = new THREE.Group(); scene.add(setO);
const OX = -40;
const CHAIR = V(OX, 0, 0);
{ const fl = mesh(new THREE.PlaneGeometry(8, 8), MAT.planks, false, true); fl.rotation.x = -PI / 2; fl.position.set(OX, 0, 0); setO.add(fl);
  const bw = mesh(new THREE.PlaneGeometry(8, 3.6), MAT.officeWall, false, true); bw.position.set(OX, 1.8, -2.6); setO.add(bw);
  const lw = mesh(new THREE.PlaneGeometry(8, 3.6), MAT.officeWall, false, true); lw.rotation.y = PI / 2; lw.position.set(OX - 3.6, 1.8, 0.8); setO.add(lw);
  const rw = mesh(new THREE.PlaneGeometry(8, 3.6), MAT.officeWall, false, true); rw.rotation.y = -PI / 2; rw.position.set(OX + 3.6, 1.8, 0.8); setO.add(rw);
  const win = box(1.4, 1.1, 0.04, M.std(0x1a2a6a, { emissive: 0x2a3a8a, emissiveIntensity: 0.6 }), OX + 1.6, 2.0, -2.57, setO);
  const moon = glowSprite(0xfff4d0, 0.7, TEX.glowWhite, setO); moon.position.set(OX + 1.9, 2.25, -2.5);
  for (const [w, h, x, y] of [[1.5, 0.08, 0, 0.55], [1.5, 0.08, 0, -0.55], [0.08, 1.2, 0.72, 0], [0.08, 1.2, -0.72, 0], [0.06, 1.1, 0, 0]]) box(w, h, 0.06, MAT.white, OX + 1.6 + x, 2.0 + y, -2.54, setO);
  const desk = box(1.8, 0.08, 0.8, MAT.wood, OX - 1.9, 0.8, -1.8, setO); withOutline(desk, 0.008); for (const [x, z] of [[-0.8, -0.3], [0.8, -0.3], [-0.8, 0.3], [0.8, 0.3]]) box(0.07, 0.8, 0.07, MAT.wood, OX - 1.9 + x, 0.4, -1.8 + z, setO);
  const lampS = cyl(0.08, 0.22, 0.2, M.std(0x3ab86a, { side: THREE.DoubleSide }), OX - 1.4, 1.35, -1.8, setO, 18); cyl(0.015, 0.015, 0.5, MAT.dark, OX - 1.4, 1.08, -1.8, setO, 6);
  glowSprite(0xffd890, 1.0, TEX.glowWarm, setO).position.set(OX - 1.4, 1.22, -1.8); const pl = new THREE.PointLight(0xffd090, 3.0, 6, 1.4); pl.position.set(OX - 1.4, 1.2, -1.6); setO.add(pl);
  const pl2 = new THREE.PointLight(0x8aa8ff, 1.2, 8, 1.4); pl2.position.set(OX + 1.6, 2.0, -1.8); setO.add(pl2);
  const pinboard = makeBoard(1.3, 0.9, (g, w, h) => { g.fillStyle = "#d8a870"; g.fillRect(0, 0, w, h); for (let k = 0; k < 4; k++) { g.fillStyle = ["#fff8a0", "#a0e8ff", "#ffb0d0", "#c8ffb0"][k]; g.fillRect(30 + k * 170, 40 + (k % 2) * 60, 140, 140); } signText(g, "ARMS GET TIRED 😩", w / 2, h * 0.82, h * 0.13, "#3a2418", null); }, { frame: true, glow: 0.4, parent: setO });
  pinboard.position.set(OX - 1.9, 2.1, -2.55); }
// the folding chair (transforms into the cart)
const chair = new THREE.Group(); chair.position.copy(CHAIR); setO.add(chair);
const chairSeat = box(0.6, 0.05, 0.5, M.std(0xe8303a, { roughness: 0.4 }), 0, 0.48, 0, chair); withOutline(chairSeat, 0.005);
const chairBack = box(0.6, 0.32, 0.04, M.std(0xe8303a, { roughness: 0.4 }), 0, 0.98, -0.27, chair); withOutline(chairBack, 0.005);
const chairCart = makeCart(setO); chairCart.position.copy(CHAIR);
const wrench = new THREE.Group(); setO.add(wrench);
{ box(0.04, 0.3, 0.02, MAT.chrome, 0, 0, 0, wrench); const hd = mesh(new THREE.TorusGeometry(0.045, 0.016, 6, 14, PI * 1.4), MAT.chrome); hd.position.y = 0.17; wrench.add(hd); }
const sparkO = makePuffs(18, TEX.glowWhite, 0xffe08a, THREE.AdditiveBlending); adopt(sparkO, setO);
const bulbO = new THREE.Group(); setO.add(bulbO);
{ const b = mesh(new THREE.SphereGeometry(0.16, 18, 14), M.std(0xfff4a0, { emissive: 0xffe060, emissiveIntensity: 1.6 })); bulbO.add(b); box(0.1, 0.1, 0.1, MAT.iron, 0, -0.17, 0, bulbO); glowSprite(0xfff0a0, 1.0, TEX.glowWhite, bulbO); }
const sparkleO = makePuffs(20, TEX.glowWhite, 0xbfe8ff, THREE.AdditiveBlending); adopt(sparkleO, setO);

// ================================================================== SET R: outside the rival's store
const setR = new THREE.Group(); scene.add(setR);
const RX = 40;
const RIV = V(RX, 0, -1.6);
{ const rd = mesh(new THREE.PlaneGeometry(60, 6), MAT.road, false, true); rd.rotation.x = -PI / 2; rd.position.set(RX, 0, 3.4); setR.add(rd);
  const sw = mesh(new THREE.PlaneGeometry(60, 4), MAT.pave, false, true); sw.rotation.x = -PI / 2; sw.position.set(RX, 0.01, -0.6); setR.add(sw);
  const fr = mesh(new THREE.PlaneGeometry(14, 6), MAT.brick, false, true); fr.position.set(RX, 3, -2.6); setR.add(fr);
  const door = box(1.3, 2.3, 0.06, M.std(0x6a4a2a, { roughness: 0.6 }), RX, 1.15, -2.56, setR); withOutline(door, 0.006);
  for (const s of [-1, 1]) { const wn = box(2.2, 1.6, 0.05, M.std(0x9ad8ff, { emissive: 0x6ab8e8, emissiveIntensity: 0.4, roughness: 0.1 }), RX + s * 2.4, 1.5, -2.56, setR); withOutline(wn, 0.006); }
  const awn = mesh(new THREE.PlaneGeometry(7.4, 1.2), MAT.awn); awn.position.set(RX, 2.75, -2.1); awn.rotation.x = -0.9; setR.add(awn);
  const sg = makeBoard(4.2, 0.7, (g, w, h) => { g.fillStyle = "#fff4dc"; g.fillRect(0, 0, w, h); g.strokeStyle = "#2a8a5a"; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16); signText(g, "PENNY-WISE GROCERY", w / 2, h / 2 + 8, h * 0.44, "#2a8a5a", "#ffffff"); }, { frame: false, glow: 0.7, parent: setR }); sg.position.set(RX, 3.6, -2.55);
  const ws = signBoard(setR, 1.8, 0.55, "ARMS: FREE 💪", "#ff7a2a", 0.48); ws.position.set(RX + 2.4, 1.4, -2.5); setR.userData.armsSign = ws;
  const bs = signBoard(setR, 1.2, 0.36, "BASKETS ONLY", "#2a8a5a", 0.5); bs.position.set(RX - 2.4, 2.0, -2.5);
  // a stack of baskets by the door, crates of fruit
  for (let k = 0; k < 4; k++) { const b = makeHandBasket(setR); b.position.set(RX - 1.4, k * 0.12, -2.1); }
  for (let k = 0; k < 3; k++) { const c = box(0.6, 0.4, 0.45, MAT.wood, RX + 1.3 + k * 0.65, 0.2, -2.1, setR); const f = mesh(new THREE.SphereGeometry(0.26, 14, 10), M.std([0xff4a3a, 0xffa82a, 0x8ad83a][k], { roughness: 0.5 })); f.scale.y = 0.5; f.position.set(c.position.x, 0.42, -2.1); setR.add(f); }
  for (const x of [-6, 6]) { cyl(0.06, 0.08, 3.6, MAT.dark, RX + x, 1.8, 0.9, setR, 8); const l = glowSprite(0xfff0c0, 0.5, TEX.glowWhite, setR); l.position.set(RX + x, 3.6, 0.9); } }
const tumble = new THREE.Group(); setR.add(tumble);
{ const rn = mulberry(31); for (let k = 0; k < 16; k++) { const s = cyl(0.015, 0.015, 0.7, MAT.tumble, 0, 0, 0, tumble, 4); s.rotation.set(rn() * PI, rn() * PI, rn() * PI); } }
const apron = new THREE.Group(); setR.add(apron);
{ const a = box(0.4, 0.56, 0.02, MAT.apron, 0, 0, 0, apron); withOutline(a, 0.004); const pk = box(0.2, 0.1, 0.022, M.std(0xffffff), 0, -0.08, 0.004, apron); }
const cashR = cashPool(18, setR);
const dustR = makePuffs(10, TEX.smoke, 0xe8d0a8); adopt(dustR, setR);

// ================================================================== surface + light upgrade
// procedural grime, bump relief and roughness variation on every big surface
grime(T.tiles, { amt: 0.2, seed: 11 }); grime(T.brick, { amt: 0.22, seed: 12 }); grime(T.pave, { amt: 0.25, seed: 13 }); grime(T.planks, { amt: 0.16, seed: 14 });
surface(MAT.tiles, { height: (x, y) => (x % 32 < 2 || y % 32 < 2 ? 0.1 : 1), noise: 0.12, rough: [0.12, 0.5], bump: 2.2, seed: 21 });
surface(MAT.wall, { height: (x) => (x % 32 < 14 ? 0.9 : 1), noise: 0.45, rough: [0.65, 0.95], bump: 1.2, seed: 22, scale: 6 });
surface(MAT.wains, { w: 256, h: 128, height: (x, y) => { const k = x % 64; return (k > 5 && k < 11) || (k > 53 && k < 59) || (y > 9 && y < 15) || (y > 113 && y < 119) ? 1 : 0.45; }, noise: 0.08, rough: [0.3, 0.55], bump: 2.0, seed: 23 });
surface(MAT.brick, { height: (x, y) => { const r = Math.floor(y / 16); return y % 16 < 2 || ((x - (r % 2) * 16 + 256) % 32) < 2 ? 0.05 : 0.95; }, noise: 0.3, rough: [0.7, 0.98], bump: 3.0, seed: 24 });
surface(MAT.pave, { height: (x, y) => (x % 64 < 3 || y % 64 < 3 ? 0.05 : 1), noise: 0.3, rough: [0.45, 0.9], bump: 2.4, seed: 25 });
surface(MAT.road, { noise: 1, rough: [0.35, 0.95], bump: 2.0, seed: 26, scale: 8 });
surface(MAT.planks, { height: (x, y) => (y % 32 >= 30 ? 0.05 : 0.8 + 0.2 * Math.sin(x * 0.11 + Math.floor(y / 32) * 3) * Math.sin(x * 0.023)), noise: 0.2, rough: [0.3, 0.7], bump: 2.2, seed: 27 });
surface(MAT.officeWall, { height: (x) => (x % 32 < 12 ? 0.92 : 1), noise: 0.4, rough: [0.7, 0.95], bump: 1.0, seed: 28, scale: 6 });
surface(MAT.wood, { height: (x, y) => 0.6 + 0.4 * Math.sin(y * 0.2 + Math.sin(x * 0.05) * 3), noise: 0.25, rough: [0.35, 0.7], bump: 1.4, seed: 29 });
surface(MAT.shelf, { noise: 1, rough: [0.25, 0.55], bump: 0.25, seed: 30 });
surface(MAT.chrome, { noise: 1, rough: [0.06, 0.32], bump: 0.15, seed: 31, scale: 8 });
surface(MAT.iron, { noise: 1, rough: [0.2, 0.6], bump: 0.4, seed: 32 });
// softbox key lights: a big soft source per set (soft shadows wrap the round heads, soft speculars on floors and chrome)
softbox(setS, V(1.2, 4.8, 8.0), V(0, 0.9, 3.4), { w: 4.5, h: 2.4, intensity: 3.2, color: 0xfff1dc });
softbox(setS, V(-2.0, 4.6, -1.5), V(-0.5, 0.6, -4.5), { w: 4, h: 2, intensity: 1.6, color: 0xeaf2ff });
softbox(setO, V(OX + 1.6, 2.2, -2.3), CHAIR.clone().add(V(0, 0.8, 0.4)), { w: 1.4, h: 1.1, intensity: 7, color: 0xb8c8ff });
softbox(setO, V(OX - 0.6, 2.6, 2.4), CHAIR.clone().add(V(-0.6, 1.2, 0)), { w: 2.2, h: 1.4, intensity: 2.4, color: 0xffd8b0 });
softbox(setR, V(RX - 1.0, 4.6, 4.8), V(RX, 1.3, -1.6), { w: 4.5, h: 2.4, intensity: 2.8, color: 0xfff0dc });
// instance scattering
{ // price tags along every shelf edge
  const per = Math.floor((RZ1 - RZ0) / 0.27);
  scatter(setS, new THREE.BoxGeometry(0.07, 0.04, 0.006), M.std(0xffffff, { roughness: 0.5 }), ROWS.length * 2 * 3 * per, (i, rn, o, col) => {
    const k = i % per, lv = Math.floor(i / per) % 3, sd = Math.floor(i / per / 3) % 2 ? 1 : -1, row = Math.floor(i / per / 6);
    o.position.set(ROWS[row] + sd * 0.452, [0.42, 0.86, 1.3][lv] - 0.012, RZ0 + 0.15 + k * 0.27); o.rotation.y = sd * PI / 2;
    col.setHSL([0.13, 0.95, 0.55, 0.33][Math.floor(rn() * 4)], 0.85, 0.62); }, { seed: 41, colors: true });
  // tracked-in leaves and dirt by the door, paper scraps across the front of the store
  scatter(setS, new THREE.CircleGeometry(0.05, 6), M.std(0xffffff, { roughness: 0.9, side: THREE.DoubleSide }), 60, (i, rn, o, col) => {
    const out_ = i < 30; o.position.set(2.4 + rn() * 2.2, 0.004 + rn() * 0.002, out_ ? SZ1 + 0.2 + rn() * 3.5 : SZ1 - 0.3 - rn() * 2.2); o.rotation.set(-PI / 2, 0, rn() * 6); o.scale.set(0.7 + rn(), 0.4 + rn() * 0.5, 1);
    col.setHSL(0.05 + rn() * 0.07, 0.7, 0.3 + rn() * 0.15); }, { seed: 42, colors: true });
  scatter(setS, new THREE.PlaneGeometry(0.06, 0.13), M.std(0xfffbf0, { roughness: 0.85, side: THREE.DoubleSide }), 26, (i, rn, o) => {
    o.position.set(-4.6 + rn() * 9.2, 0.005, 2.6 + rn() * 5.4); o.rotation.set(-PI / 2, 0, rn() * 6); }, { seed: 43 });
  scatter(setS, new THREE.CylinderGeometry(0.018, 0.018, 0.004, 12), MAT.gold, 18, (i, rn, o) => {
    o.position.set(REG.x - 0.6 + rn() * 1.6, 0.003, REG.z - 0.9 + rn() * 1.6); o.rotation.set(rn() * 0.2, 0, rn() * 0.2); }, { seed: 44 });
  // office: bolts and washers around the chair, a few sketches on the floor
  scatter(setO, new THREE.CylinderGeometry(0.025, 0.025, 0.018, 6), MAT.chrome, 34, (i, rn, o) => {
    const a = rn() * 6.28, r = 0.4 + rn() * 0.9; o.position.set(CHAIR.x + Math.cos(a) * r, 0.009, CHAIR.z + Math.sin(a) * r); o.rotation.set(rn() < 0.5 ? PI / 2 : 0, rn() * 6, 0); }, { seed: 45 });
  scatter(setO, new THREE.PlaneGeometry(0.21, 0.29), M.std(0xfff8e8, { roughness: 0.9, side: THREE.DoubleSide }), 9, (i, rn, o) => {
    o.position.set(OX - 2.6 + rn() * 2.0, 0.004 + i * 0.0005, -1.2 + rn() * 1.4); o.rotation.set(-PI / 2, 0, rn() * 6); }, { seed: 46 });
  // street: pebbles on the road, leaves on the pavement, grass tufts along the wall
  scatter(setR, new THREE.DodecahedronGeometry(0.03, 0), M.std(0x8a8a90, { roughness: 0.9 }), 160, (i, rn, o, col) => {
    o.position.set(RX - 10 + rn() * 20, 0.01, 0.8 + rn() * 5); o.scale.set(0.5 + rn(), 0.4 + rn() * 0.4, 0.5 + rn()); o.rotation.set(rn() * 3, rn() * 3, 0);
    col.setHSL(0.6, 0.05, 0.35 + rn() * 0.3); }, { seed: 47, colors: true });
  scatter(setR, new THREE.CircleGeometry(0.06, 5), M.std(0xffffff, { roughness: 0.9, side: THREE.DoubleSide }), 90, (i, rn, o, col) => {
    o.position.set(RX - 9 + rn() * 18, 0.015, -2.4 + rn() * 4.0); o.rotation.set(-PI / 2 + (rn() - 0.5) * 0.4, 0, rn() * 6); o.scale.set(0.8 + rn(), 0.5 + rn() * 0.4, 1);
    col.setHSL(0.04 + rn() * 0.1, 0.8, 0.35 + rn() * 0.15); }, { seed: 48, colors: true });
  scatter(setR, new THREE.ConeGeometry(0.035, 0.22, 4), M.std(0xffffff, { roughness: 0.8 }), 120, (i, rn, o, col) => {
    o.position.set(RX - 7 + rn() * 14, 0.1, -2.5 + rn() * 0.12); o.rotation.set((rn() - 0.5) * 0.6, rn() * 3, (rn() - 0.5) * 0.6); o.scale.setScalar(0.6 + rn() * 0.8);
    col.setHSL(0.26 + rn() * 0.08, 0.6, 0.3 + rn() * 0.15); }, { seed: 49, colors: true });
}
// water refraction: a mopped puddle by the entrance (with a wet-floor sign), rain puddles outside the rival's store, a glass on the desk
const WATER = [];
{ waterPuddle(setS, V(1.1, 0, 6.9), 0.75, { seed: 3, reflectivity: 0.25 });
  const sgn = new THREE.Group(); sgn.position.set(0.25, 0, 7.35); sgn.rotation.y = 0.5; setS.add(sgn);
  for (const s_ of [-1, 1]) { const pl = box(0.34, 0.6, 0.015, MAT.yellow, 0, 0.29, s_ * 0.09, sgn); pl.rotation.x = s_ * 0.3; withOutline(pl, 0.004); }
  const wl = makeBoard(0.3, 0.3, (g, w, h) => { g.clearRect(0, 0, w, h); signText(g, "⚠️", w / 2, h * 0.38, h * 0.36, "#14110f", null); signText(g, "WET", w / 2, h * 0.8, h * 0.22, "#14110f", null); }, { frame: false, glow: 0.4, parent: sgn, transparent: true });
  wl.position.set(0, 0.36, 0.2); wl.rotation.x = -0.3;
  const bucket = cyl(0.2, 0.17, 0.32, MAT.red, -0.5, 0.16, 7.95, setS, 20); withOutline(bucket, 0.005);
  const mopW = mesh(new THREE.CircleGeometry(0.18, 20), waterMaterial({ repeat: 1 }), false, false); mopW.rotation.x = -PI / 2; mopW.position.set(-0.5, 0.3, 7.95); setS.add(mopW); WATER.push(mopW.material);
  const stick = cyl(0.015, 0.015, 1.1, MAT.wood, -0.45, 0.62, 8.0, setS, 6); stick.rotation.z = 0.22;
  waterPuddle(setR, V(RX - 1.6, 0.012, 0.3), 0.85, { seed: 5 });
  waterPuddle(setR, V(RX + 2.4, 0.004, 2.7), 1.25, { seed: 6 });
  waterPuddle(setR, V(RX - 3.6, 0.004, 4.2), 0.9, { seed: 7 });
  const glassM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, ior: 1.5, thickness: 0.02, roughness: 0.02, metalness: 0, clearcoat: 1 });
  const gl = mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.15, 24, 1, true), glassM, false, false); gl.position.set(OX - 2.35, 0.915, -1.75); setO.add(gl);
  const wt_ = mesh(new THREE.CylinderGeometry(0.046, 0.04, 0.1, 24), waterMaterial({ repeat: 1, strength: 0.1 }), false, false); wt_.position.set(OX - 2.35, 0.895, -1.75); setO.add(wt_); WATER.push(wt_.material); }
const animWater = (t) => (setWaterTime(t), WATER).forEach((m, i) => m.normalMap.offset.set(t * 0.012 + i * 0.3, t * 0.008 - i * 0.2));

// ================================================================== cast
const hero = makeStick({ shirt: 0xfafcff, vest: 0x1a3a8a, collar: true, bowtie: 0xe8303a, buttons: 0xffd23f, hat: "bowler", hatColor: 0x6a3a1a, shoes: 0x3a2418, faceBase: { browCol: "#3a2418", browW: 14, cute: true }, cute: true });
{ const gm = M.std(0x2a2a30, { roughness: 0.3 }); for (const sx of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(0.085, 0.014, 8, 24), gm); r.position.set(sx * 0.12, 0.04, 0.385); hero.headG.add(r); } const br = box(0.08, 0.014, 0.014, gm, 0, 0.05, 0.395, hero.headG); }
const rival = makeStick({ shirt: 0xfff4e0, collar: true, bowtie: 0x2a8a5a, hat: "cap", hatColor: 0x2ac87a, shoes: 0x3a2418, faceBase: { browCol: "#2a1a10", browW: 16, mustache: true, cute: true }, cute: true });
const customer = makeStick({ shirt: 0x8a4ac8, dress: 0x8a4ac8, hat: "bonnet", hatColor: 0xff4a6a, shoes: 0x3a2418, faceBase: { browCol: "#2a1a10", browW: 15, cute: true }, cute: true });
const fakes = [
  makeStick({ shirt: 0xffd23f, collar: true, tie: 0xff4a98, hat: "spiky", hatColor: 0xffb81a, shoes: 0x2b8eff, faceBase: { browCol: "#8a5a10", browW: 12, cute: true }, cute: true }),
  makeStick({ shirt: 0xfafcff, vest: 0x8a5a2a, bowtie: 0x2b8eff, hat: "tufts", hatColor: 0xe8e8e8, shoes: 0x3a2418, faceBase: { browCol: "#c8c8c8", browW: 15, mustache: true, cute: true }, cute: true }),
  makeStick({ shirt: 0xff6ab8, dress: 0xff6ab8, hat: "afro", hatColor: 0x1a1410, shoes: 0xffffff, faceBase: { browCol: "#1a1410", browW: 12, cute: true }, cute: true }),
];
const shoppers = [
  makeStick({ shirt: 0x2ab8a8, hat: "hair", hatColor: 0x6a3a1a, shoes: 0x3a2418, faceBase: { browW: 12, cute: true }, cute: true }),
  makeStick({ shirt: 0xff8a2a, dress: 0xff8a2a, hat: "bonnet", hatColor: 0xfff4dc, shoes: 0x3a2418, faceBase: { browW: 12, cute: true }, cute: true }),
];
const CROWD_N = 12;
const CROWD_COL = [0xff4a6a, 0x2b8eff, 0x3ab86a, 0xffd23f, 0xb84ad8, 0xff8a2a, 0x2ab8a8, 0xe8303a, 0x8ad83a, 0xff6ab8, 0x5a6ad8, 0xffa82a];
const crowd = []; for (let i = 0; i < CROWD_N; i++) crowd.push(makeStick({ shirt: CROWD_COL[i], dress: i % 3 === 1 ? CROWD_COL[i] : undefined, hat: ["cap", "hair", "bowler", "afro", "quiff", "tufts", "bonnet", "spiky"][i % 8], hatColor: CROWD_COL[(i + 5) % 12], shoes: 0x3a2418, faceBase: { browW: 12, cute: true }, cute: true }));
const ALL = [hero, rival, customer, ...fakes, ...shoppers, ...crowd];
const heroShades = makeShades(hero);
const rimL = new THREE.DirectionalLight(0x5ad8ff, 0), rimR = new THREE.DirectionalLight(0xff5ad8, 0);
rimL.position.set(-4, 3.2, -4); rimR.position.set(4, 3.2, -4); setS.add(rimL, rimR); rimL.target.position.set(0, 1.5, 3.5); rimR.target.position.set(0, 1.5, 3.5); setS.add(rimL.target, rimR.target);

// ================================================================== timing
const L = (n) => LS(n);
const tPut = wt("put", 1), tActing = wt("acting", 1), tAward = wt("award", 1), tThis = wt("cart", 1), tMan = wt("man", 1), tPaid = wt("paid", 1), tPush = wt("push", 1), tEmpty = wt("empty", 1), tMetal = wt("metal", 1);
const t1937 = wt("1937", 2), tGrocery = wt("grocery", 2), tFatal = wt("fatal", 2), tArms = wt("arms", 2), tTired = wt("tired", 2), tStopped = wt("stopped", 2);
const tSylvan = wt("sylvan", 3), tStared = wt("stared", 3), tChair = wt("chair", 3), tBolted = wt("bolted", 3), tWheels = wt("wheels", 3), tOnto = wt("onto", 3), tIt3 = wt("it", 3), tInvented = wt("invented", 3), tCart3 = wt("cart", 3);
const tNobody = wt("nobody", 4);
const tGrabs = wt("grabs", 5), tSleeve = wt("sleeve", 5), tPushed = wt("pushed", 5), tYours = wt("yours", 5);
const tLaughs = wt("laughs", 6), tWhy = wt("why", 6), tFree = wt("free", 6);
const tHires = wt("hires", 7), tFake = wt("fake", 7), tYoung = wt("young", 7), tOld = wt("old", 7), tGrin = wt("grinning", 7), tLottery = wt("lottery", 7);
const tLoad = wt("load", 8), tCeiling = wt("ceiling", 8), tStroll = wt("stroll", 8), tReal = wt("real", 8);
const tSat = wt("saturday", 9), tHits = wt("hits", 9);
const tBasket = wt("basket", 10), tDrops = wt("drops", 10), tTen = wt("ten", 10), tRoll = wt("roll", 10);
const tApron = wt("apron", 11), tFloor = wt("floor", 11);
const tBigger = wt("bigger", 12), tBills = wt("bills", 12);
const tMulti = wt("multimillionaire", 13), tStill = wt("still", 13), tMilk = wt("milk", 13), tBack = wt("back", 13), tWalk = wt("walk", 13), tEvery = wt("every", 13), tSnack = wt("snack", 13), tFirst = wt("first", 13);
const tFollow = wt("follow", 14), tTrailer = wt("trailer", 14), tTrailerE = wt("trailer", 14, "end");
const tEndFz = tTrailerE + 0.05;
const COUNT_T = 1.3;

// ================================================================== positions
const HY = 1.95;
const HOOK_X = 4.1;
const GOLD_H = V(2.4, 0, 0.6);                     // Goldman paying the actor in the hook
const SHOP0 = V(-1.3, 0, 3.7), SHOP1 = V(1.0, 0, 4.4);
const LONE = V(0.6, 0, 2.7);
const GOLD_Y = V(1.9, 0, 4.8), CUST_Y = V(0.75, 0, 4.95);
const FAKE_LINE = [V(-1.9, 0, 3.6), V(-0.3, 0, 3.9), V(1.3, 0, 3.6)];
const GOLD_F = V(3.0, 0, 4.4);
const REAL_W = [V(3.3, 0, 4.0), V(2.3, 0, 2.6)];
const STROLL_D = V(2.7, 0, 3.1), STROLL_DIR = Math.atan2(2.7, 3.1);
const GOLD_O = V(OX - 0.95, 0, 0.35);
const GOLD_REG = V(REG.x + 1.3, 0, REG.z + 1.2);
const HHO = head(GOLD_O, HY);
const RHR = head(RIV, HY);
const CORRAL_P = (k) => V(-4.3 + k * 0.16, 0, SZ1 - 0.75);

// ================================================================== cameras
const KS = (t, subj, D, az, el, fov = 44, frac = 0.15) => ({ t, c: FR(subj.clone().add(V(0, -frac * D, 0)), D, az, el, fov) });
const KF = (t, headP, D, az, el, fov = 44) => KS(t, headP, Math.max(3.7, D * 1.45), az, el + 8, fov, 0.13);
const KR = (t, pos, look, fov = 46) => ({ t, c: cam(pos, look, fov) });
function rig(keys) { keys.sort((a, b) => a.t - b.t); for (let i = 1; i < keys.length; i++) if (keys[i].t < keys[i - 1].t + 0.02) keys[i].t = keys[i - 1].t + 0.02; return makeRig(keys); }
const mid = (a, b, u = 0.5) => a.clone().lerp(b, u);
// hook: the cart rolls toward the camera along x = 1.3, from z -2.5 to 3.2
const hookZ = (t) => lerp(-1.6, 2.4, sstep(-0.3, tMetal + 0.3, t) * 0.5 + clamp((t + 0.3) / (tMetal + 0.6)) * 0.5);
const HOOKC = (t) => V(HOOK_X, 0, hookZ(t));
const BADGE_W = (t) => HOOKC(t).add(BADGE_OFF);
const PAIR = (t) => HOOKC(t).add(V(0.36, 0, -0.45));      // between the actor and Goldman
const rigS1a = rig([
  // the ACTOR badge slaps on: tight on the badge, then whip-zoom out
  KR(-0.3, BADGE_W(0).add(V(0.03, 0.03, 0.8)), BADGE_W(0), 40), KR(0.22, BADGE_W(0.22).add(V(0.08, 0.05, 1.05)), BADGE_W(0.22), 40),
  // the trophy drops on the cart: wide enough that both heads sit well below the headline
  KR(tAward - 0.05, HOOKC(tAward).add(V(0.7, 2.0, 4.6)), HOOKC(tAward).add(V(0.2, 1.6, -0.3)), 44),
  // "this man ... PAID": full bodies, heads in the middle third
  KR(tMan - 0.15, PAIR(tMan).add(V(-0.3, 1.85, 5.9)), PAIR(tMan).add(V(0, 1.6, 0)), 44), KR(tPaid, PAIR(tPaid).add(V(-0.5, 1.8, 5.6)), PAIR(tPaid).add(V(0, 1.58, 0)), 44),
  // "empty metal": tilt straight down into the empty basket (heads leave the top of frame)
  KR(tEmpty - 0.05, HOOKC(tEmpty).add(V(0.05, 2.3, 1.2)), HOOKC(tEmpty).add(V(0, 0.9, -0.05)), 46), KR(L(2) - 0.1, HOOKC(L(2) - 0.1).add(V(0.05, 2.35, 1.0)), HOOKC(L(2) - 0.1).add(V(0, 0.88, -0.05)), 44),
]);
const SHOPM = V(-0.15, 1.55, 4.05);
const rigS1b = rig([
  // 1937: one continuous dolly from the storefront sign, through the door, into the aisle
  KR(L(2) - 0.02, V(3.35, 3.4, SZ1 + 8.2), V(3.3, 3.35, SZ1), 46), KR(L(2) + 1.1, V(3.4, 2.75, SZ1 + 4.0), V(3.4, 2.2, SZ1 - 2.0), 48),
  KR(L(2) + 2.1, V(3.4, 1.95, SZ1 - 0.2), V(1.4, 1.55, 4.6), 50), KR(tArms, V(2.6, 2.0, 7.5), SHOPM, 46),
  KR(tTired, V(1.3, 1.95, 6.7), V(-1.0, 1.5, 3.8), 44), KR(tStopped, V(1.8, 2.1, 7.3), V(0.0, 1.42, 4.3), 46), KR(L(3) + 0.1, V(1.9, 2.15, 7.5), V(0.2, 1.42, 4.4), 46),
]);
const rigO = rig([
  KS(L(3) - 0.05, CHAIR.clone().add(V(-0.4, 1.3, 0)), 5.2, 30, 10, 46, 0.05), KF(tStared, mid(HHO, CHAIR.clone().add(V(0, 1.2, 0)), 0.35), 3.6, 32, 4),
  KS(tChair - 0.1, CHAIR.clone().add(V(-0.3, 0.9, 0)), 4.2, 24, 14, 44, 0.05),
  KS(tBolted, CHAIR.clone().add(V(-0.45, 1.15, 0)), 5.0, 18, 10, 44, 0.05), KS(tOnto, CHAIR.clone().add(V(-0.45, 1.15, 0)), 4.8, 10, 10, 44, 0.05),
  KS(tInvented - 0.1, CHAIR.clone().add(V(-0.45, 1.25, 0)), 5.2, 22, 8, 46, 0.05), KS(L(4), CHAIR.clone().add(V(-0.45, 1.25, 0)), 4.6, 14, 8, 46, 0.05),
]);
const rigS2 = rig([
  // "Nobody touched it." the lonely cart, shoppers walk around it
  KS(L(4) - 0.05, LONE.clone().add(V(0, 1.2, 0)), 5.6, -10, 16, 46, 0.05), KS(L(5) - 0.05, LONE.clone().add(V(0, 1.1, 0)), 5.0, 6, 14, 46, 0.05),
  // the sleeve yank
  KF(L(5) + 0.05, mid(head(GOLD_Y, HY), head(CUST_Y, HY)), 3.4, 8, 4), KF(tSleeve, mid(head(GOLD_Y, HY), head(CUST_Y, HY)), 3.2, 3, 4),
  KF(tPushed, mid(head(GOLD_Y, HY), head(CUST_Y, HY), 0.4), 3.1, -4, 4), KF(tYours - 0.3, mid(head(GOLD_Y, HY), head(CUST_Y, HY), 0.42), 3.0, -7, 4), KF(L(6) + 0.1, mid(head(GOLD_Y, HY), head(CUST_Y, HY)), 3.15, 2, 4),
]);
const rigR1 = rig([
  KS(L(6) - 0.05, tg(RX, 1.9, -1.8), 7.2, -12, 6, 48, 0.05), KF(tLaughs - 0.2, RHR, 3.8, -8, 4), KF(tWhy, RHR, 3.2, 4, 4), KF(tFree, RHR, 2.9, 10, 4), KF(L(7) + 0.1, RHR, 2.8, 12, 4),
]);
const rigS3 = rig([
  // the fake shoppers pop in, one by one
  KF(L(7) - 0.05, mid(head(GOLD_F, HY), head(FAKE_LINE[2], HY)), 4.6, -10, 4), KF(tFake, head(FAKE_LINE[0], HY), 3.6, -6, 4),
  KF(tYoung, head(FAKE_LINE[0], HY), 3.2, -4, 4), KF(tOld, head(FAKE_LINE[1], HY), 3.2, 0, 4), KF(tGrin, head(FAKE_LINE[2], HY), 3.2, 6, 4),
  KS(tLottery + 0.1, tg(-0.3, 1.6, 3.7), 6.6, 0, 8, 48, 0.05),
  // load carts to the ceiling: low angle up the towers
  KR(tLoad + 0.1, V(-0.3, 0.7, 8.3), V(-0.3, 2.3, 3.8), 52), KR(tCeiling, V(-0.3, 0.6, 8.2), V(-0.3, 2.9, 3.8), 52),
  // stroll past real shoppers (parallax orbit)
  // one basket drops
  KR(tBasket - 0.05, SHOP0.clone().add(V(-2.2, 2.3, 2.9)), SHOP0.clone().add(V(0, 0.85, 0)), 46), KR(tDrops + 0.2, SHOP0.clone().add(V(-2.1, 2.1, 2.7)), SHOP0.clone().add(V(0, 0.7, 0)), 46),
  // ten carts roll
  KR(tTen - 0.05, V(1.2, 4.8, 1.2), V(-2.4, 0.5, 6.2), 52), KR(L(11) + 0.1, V(1.0, 5.0, 1.6), V(-2.0, 0.5, 5.6), 52),
]);
const rigR2 = rig([
  KF(L(11) - 0.05, RHR, 3.6, -14, 4), KF(tApron - 0.05, RHR, 3.2, -8, 4), KS(tFloor - 0.2, tg(RX, 1.45, -1.6), 5.6, -4, 4, 46, 0), KS(L(12) + 0.1, tg(RX, 1.45, -1.6), 5.3, 4, 4, 46, 0),
]);
const rigS4 = rig([
  // bigger wheels, bigger bills: the register and the receipt running to the floor
  KR(L(12) - 0.05, REG.clone().add(V(1.9, 1.7, 2.6)), REG.clone().add(V(0.3, 1.0, 0)), 46), KR(tBills, REG.clone().add(V(1.6, 1.4, 2.2)), REG.clone().add(V(0.3, 0.7, 0.2)), 46),
  // multimillionaire: Goldman at the register, money everywhere
  KF(L(13) - 0.05, head(GOLD_REG, HY), 3.2, 8, 6), KF(tMulti + 0.4, head(GOLD_REG, HY), 3.0, 14, 6),
  // crane up to the top-down store maze
  KR(tStill - 0.05, V(-1.0, 3.6, 7.0), V(-1.0, 1.0, 1.0), 50), KR(tMilk - 0.15, V(-0.4, 12.0, 6.0), V(0, 0, -0.6), 50),
  KR(tBack, V(0, 20.0, 2.4), V(0, 0, 0.1), 50), KR(tFirst + 0.1, V(0, 20.6, 2.3), V(0, 0, 0.1), 50),
  // the grinning cart rolls out pulling its trailer
  KR(L(14) - 0.05, V(HOOK_X - 0.6, 2.0, 8.35), V(HOOK_X - 0.45, 1.2, 2.8), 48), KR(tTrailer, V(HOOK_X - 0.6, 1.95, 8.3), V(HOOK_X - 0.45, 1.2, 3.2), 46), KR(DUR + 0.5, V(HOOK_X - 0.6, 1.95, 8.3), V(HOOK_X - 0.45, 1.2, 3.3), 46),
]);
const moodS = moodTrack([[0, "store37"], [L(9) - 0.2, "store37"], [L(9) + 0.25, "sat37"], [DUR + 1, "sat37"]]);
// whip-smears: cuts between segments + in-take topic shifts
const WHIPS = [[L(3), -1], [L(4), 1], [L(5) - 0.0, 1], [L(6), -1], [L(7), 1], [tLoad, 0, -1], [tStroll - 0.07, 1], [tBasket - 0.07, 1], [tTen - 0.07, -1], [L(11), 1], [L(12), -1], [tStill + 0.0, 0, -1], [L(14) - 0.07, 1]];

function hideAll() { ALL.forEach((c) => { c.root.visible = false; c.headG.scale.setScalar(1.1); }); }
let CAMSEG = "S";
const POOLS_S = [sweat, sparkS, confetti, confetti2, coins, spill, dustS, motes];
const CARTS_S = [hookCart, loneCart, ...fakeCarts, ...CORRAL, token];
const FREEZES = [[tEndFz, 1e9]];
const freezeOf = (t) => FREEZES.find(([a, b]) => t > a && t < b);

// ================================================================== store frames
function frameS(tr, part) {
  CAMSEG = "S";
  const fz = freezeOf(tr), t = fz ? fz[0] : tr; animWater(t);
  hideAll(); POOLS_S.forEach(hide); CARTS_S.forEach((c) => (c.visible = false)); trophy.visible = false; trailer.visible = false; dropBasket.visible = false; handBaskets.forEach((b) => (b.visible = false));
  heroShades.visible = false; cashS.forEach((p) => (p.s.visible = false)); DOTS.forEach((d) => (d.visible = false));
  receipt.visible = false; counterBoard.visible = false; rimL.intensity = rimR.intensity = 0; setPath(0); pathHead.visible = false;
  facade.visible = part === 1 && t >= L(2) - 0.05 && t < tArms;
  const topDown = part === 4 && t > tStill + 0.2 && t < L(14) - 0.1;
  lamps.visible = !topDown; const shadesOn = !(part === 3 && t > tTen - 0.1); lamps.children.forEach((o) => { if (!o.isLight) o.visible = shadesOn; });
  aisleTop.forEach((b) => redrawBoard(b, "off")); redrawBoard(setS.userData.milkTop, "off");
  redrawBoard(calS, t > L(9) - 0.15 ? "sat" : "37");
  loopBurst(motes, t, -5, 6, V(0, 2.0, 3.0), { life: 6, spread: 2.4, rise: 0.25, size: 0.03, op: 0.5, stagger: 0.37 });
  CORRAL.forEach((c, k) => { c.visible = part >= 2 && !(part === 4 && t > L(13)); c.position.copy(CORRAL_P(k)); c.rotation.y = 0; c.scale.setScalar(1); });

  if (part === 1) {
    // ------------------------------------------------ the hook: the grinning cart + the paid actor
    if (t < L(2)) {
      const cp = HOOKC(t); hookCart.visible = true; hookCart.position.copy(cp); hookCart.rotation.y = 0; rollWheels(hookCart, cp.z);
      const slap = popIn(t, tPut - 0.25, 0.28); hookCart.userData.badge.scale.setScalar(Math.max(0.01, slap) * (1 + 0.08 * Math.sin(t * 9)));
      hookCart.userData.badge.material = t > tPush && Math.sin(t * 6) > 0.6 ? BADGE_M[1] : BADGE_M[0];
      // trophy drops onto the basket
      trophy.visible = t > tAward - 0.35; if (trophy.visible) { const u = clamp((t - tAward + 0.35) / 0.35); const bounce = u >= 1 ? 0.06 * Math.exp(-6 * (t - tAward)) * Math.abs(Math.sin((t - tAward) * 18)) : 0;
        trophy.position.copy(cp).add(V(0.15, lerp(2.4, 1.13, u * u) + bounce, 0.05)); trophy.rotation.set(0, t * 1.5, 0.1 * Math.sin(t * 7)); if (t > tAward && t < tAward + 0.6) burst(confetti, t, tAward, trophy.position.clone().add(V(0, 0.3, 0)), { life: 0.7, spread: 0.6, rise: 0.6, size: 0.07, op: 1, stagger: 0.2 }); }
      // the actor (fake 0) pushing it, grinning way too hard
      const ap = cp.clone().add(V(0, 0, -0.75)); poseAt(fakes[0], ap, 0);
      const step = walkPose(t * 9, 0.7); fakes[0].pose({ ...step, lean: 0.12, rh: toL(fakes[0], hookCart.localToWorld(V(0.25, 1.28, -0.3))), lh: t > tPaid + 0.15 && t < tEmpty ? [-0.36, 1.55, 0.2] : toL(fakes[0], hookCart.localToWorld(V(-0.25, 1.28, -0.3))) });
      squash(fakes[0], 0.3 + 0.5 * ePeak(t)); face(fakes[0], t, 0.2, { eyes: "happy", mouth: "grin", brow: 1.0 });
      // Goldman beside him, slipping him a dollar on "PAID"
      if (t > tMan - 0.5) { poseAt(hero, ap.clone().add(V(0.72, 0, 0.55)), -0.5); const give = sstep(tPaid - 0.3, tPaid, t) * (1 - sstep(tPaid + 0.45, tPaid + 0.7, t));
        const handW = vl(hero.root.localToWorld(V(-0.3, 1.0, 0.15)), ap.clone().add(V(0.3, 1.15, 0.3)), give);
        hero.pose(P({ lh: toL(hero, handW), rh: [0.3, 1.0, 0.1], lean: 0.08 * give })); face(hero, t, 0.3, { eyes: "dot", mouth: "smirk", brow: 0.6, oneBrow: true, look: { x: -0.6, y: 0 } });
        if (give > 0.05) { const s = cashS[0].s; s.visible = true; s.position.copy(handW).add(V(0, 0.08, 0.05)); s.scale.set(0.3, 0.17, 1); s.material.opacity = 1; s.material.rotation = 0.3; }
        if (t > tPaid && t < tPaid + 1.2) burst(coins, t, tPaid, ap.clone().add(V(0.3, 1.5, 0.3)), { life: 0.9, spread: 0.8, rise: 0.8, gravity: 1.2, size: 0.09, op: 1, stagger: 0.3 }); }
      if (t < tPut + 0.6) burst(sparkS, t, tPut - 0.2, cp.clone().add(V(0, 1.0, 0.35)), { life: 0.5, spread: 0.8, rise: 0.4, size: 0.07, op: 1, stagger: 0.1 });
    } else {
      // ------------------------------------------------ 1937: shoppers with heavy baskets, arms dragging, they stop buying
      const tire = sstep(tArms - 0.2, tTired + 0.3, t);
      [SHOP0, SHOP1].forEach((p0, i) => { const ch = shoppers[i]; const leave = i === 0 ? sstep(tStopped - 0.1, L(3) - 0.1, t) : 0;
        const p = vl(p0, V(3.4, 0, 6.2), leave * 0.55); poseAt(ch, p, leave > 0.05 ? facing(p0, V(3.4, 0, 6.2)) : (i ? -0.25 : 0.25));
        const hb = handBaskets[i]; hb.visible = !(i === 0 && t > tStopped - 0.05);
        const hand = ch.root.localToWorld(V(0.32, lerp(0.85, 0.55, tire), 0.12)); hb.position.copy(hand).add(V(0, -0.24, 0)); hb.rotation.set(0, ch.root.rotation.y, 0.1 * Math.sin(t * 5 + i));
        if (leave > 0.05) ch.pose({ ...walkPose(t * 12, 1), lean: 0.15 });
        else ch.pose(P({ hipY: 0.78 - 0.06 * tire, rh: toL(ch, hand.clone().add(V(0, 0.02, 0))), lh: [-0.3, lerp(0.95, 0.62, tire), 0.06], lean: 0.14 * tire, nod: 0.18 * tire, side: (i ? -1 : 1) * 0.1 * tire }));
        face(ch, t, i * 0.5, tire > 0.4 ? { eyes: "squint", mouth: i ? "wavy" : "teeth", brow: -0.8, worry: true } : { eyes: "dot", mouth: "smile", brow: 0.3 });
        if (tire > 0.3) loopBurst(sweat, t, tArms, 0.7 + i * 0.1, ch.headG.localToWorld(V(0, 0.25, 0)), { life: 0.6, spread: 0.45, rise: 0.35, gravity: 1.1, size: 0.07, op: 1, stagger: 0.25 }); });
      if (t > tStopped - 0.05) { dropBasket.visible = true; dropBasket.position.set(SHOP0.x + 0.35, 0, SHOP0.z + 0.2); dropBasket.rotation.set(0, 0.4, 0); }
    }
  } else if (part === 2) {
    // ------------------------------------------------ the lonely cart + the sleeve yank
    loneCart.visible = true;
    if (t < L(5)) {
      loneCart.position.copy(LONE); loneCart.rotation.y = 0.3;
      [shoppers[0], shoppers[1], customer].forEach((ch, i) => { const u = clamp((t - L(4) + 0.3 - i * 0.25) / 2.0); const p = V(lerp(-1.4, 2.6, u) - i * 0.4, 0, LONE.z - 1.1 - (i % 2) * 0.45);
        poseAt(ch, p, PI / 2 - 0.5); ch.pose({ ...walkPose(t * 10 + i, 0.9), lean: -0.05 }); face(ch, t, i, { eyes: "smug", mouth: "flat", brow: -0.4, look: { x: 0.6, y: 0 } }); });
    } else {
      loneCart.position.copy(GOLD_Y).add(V(0.78, 0, 0.05)); loneCart.rotation.y = PI / 2 - 0.2;
      const grab = t > tGrabs - 0.1, tug = grab ? Math.sin((t - tGrabs) * 15) : 0;
      poseAt(hero, GOLD_Y.clone().add(V(-0.06 * Math.max(0, tug), 0, 0)), -0.3);
      const sleeve = hero.root.localToWorld(V(-0.3, 1.18, 0.08));
      poseAt(customer, CUST_Y, 0.35);
      customer.pose(P({ rh: grab ? toL(customer, sleeve) : [0.3, 1.0, 0.1], lh: grab ? toL(customer, sleeve.clone().add(V(-0.06, -0.06, 0.04))) : [-0.3, 1.0, 0.1], lean: grab ? 0.22 - 0.12 * tug + 0.06 * ePeak(t, 0.45) : 0.05, nod: grab ? -0.1 - 0.1 * ePeak(t, 0.45) : 0, tilt: 0.05 * tug }));
      if (grab) squash(customer, ePeak(t, 0.45));
      face(customer, t, 0.5, grab ? { eyes: ePeak(t, 0.45) > 0.35 ? "wide" : "squint", pin: true, mouth: energyAt(t) > 0.35 ? "gape" : "wavy", open: 0.25 + 0.7 * ePeak(t, 0.3), brow: -1.4 - 0.3 * ePeak(t, 0.45), look: { x: 0.6, y: 0 } } : { eyes: "squint", mouth: "frown", brow: -1.0 });
      hero.pose(P({ lh: grab ? toL(hero, sleeve.clone().add(V(-0.12 * Math.max(0, tug), -0.1, 0.05))) : [-0.3, 1.0, 0.1], rh: toL(hero, loneCart.localToWorld(V(0.2, 1.28, -0.3))), lean: grab ? 0.05 + 0.1 * tug : 0, tilt: grab ? -0.12 - 0.08 * tug : 0, turn: grab ? -0.25 : 0 }));
      if (grab) { squash(hero, 0.3 * Math.abs(tug)); loopBurst(sweat, t, tGrabs, 0.55, hero.headG.localToWorld(V(0, 0.25, 0)), { life: 0.6, spread: 0.55, rise: 0.4, gravity: 1.1, size: 0.08, op: 1, stagger: 0.22 }); }
      face(hero, t, 0.3, grab ? { eyes: "wide", pin: true, mouth: "wavy", brow: 1.1, worry: true, look: { x: -0.6, y: 0 } } : { eyes: "dot", mouth: "smile", brow: 0.4 });
    }
  } else if (part === 3) {
    // ------------------------------------------------ fake shoppers pop in, load carts to the ceiling, stroll; Saturday
    const tPop = [tYoung, tOld, tGrin];
    const strollU = sstep(tStroll - 0.2, tHits + 0.5, t);
    if (t < tStroll - 0.3) { poseAt(hero, GOLD_F, -0.6); hero.pose(P({ rh: t < tLoad ? [0.32, 1.55, 0.25] : [0.3, 1.0, 0.1], lh: [-0.3, 1.0, 0.1], lean: 0.04 })); face(hero, t, 0.3, { eyes: "dot", mouth: "smirk", brow: 0.8, oneBrow: true, look: { x: -0.6, y: 0 } }); }
    fakes.forEach((ch, i) => { const pin = popIn(t, (i === 0 ? tFake : tPop[i]) - 0.15, 0.3); if (pin <= 0.01) return;
      const base = FAKE_LINE[i], rolling = strollU > 0.001, p = base.clone().addScaledVector(STROLL_D, strollU), ry = rolling ? STROLL_DIR : 0;
      poseAt(ch, p, ry); ch.root.scale.setScalar(Math.max(0.01, pin));
      const fc = fakeCarts[i]; const loadU = sstep(tLoad - 0.1 + i * 0.12, tCeiling + 0.2 + i * 0.12, t);
      fc.visible = t > tLoad - 0.3; fc.position.copy(p).add(V(Math.sin(ry) * 0.72, 0, Math.cos(ry) * 0.72)); fc.rotation.y = ry; setTower(towers[i], loadU, t); rollWheels(fc, strollU * 3.5);
      const hs = fc.visible ? [toL(ch, fc.localToWorld(V(0.25, 1.28, -0.3))), toL(ch, fc.localToWorld(V(-0.25, 1.28, -0.3)))] : null;
      if (rolling && strollU < 0.995) ch.pose({ ...walkPose(t * 8 + i, 0.7), lean: 0.1, rh: hs[0], lh: hs[1] });
      else ch.pose(P({ rh: hs ? hs[0] : i === 1 ? [0.3, 1.0, 0.1] : [0.34, 1.55, 0.25], lh: hs ? hs[1] : [-0.3, 1.0, 0.1], lean: i === 1 ? 0.22 : 0.02, nod: i === 1 ? 0.15 : 0, hipY: i === 1 ? 0.72 : 0.78 }));
      face(ch, t, i * 0.4, { eyes: i === 1 ? "happy" : "big", mouth: "grin", brow: 1.0 }); if (i === 2) squash(ch, 0.4 + 0.4 * ePeak(t));
      if (t > tPop[i] - 0.15 && t < tPop[i] + 0.5) burst(confetti, t, tPop[i] - 0.15, p.clone().add(V(0, 2.2, 0)), { life: 0.6, spread: 0.6, rise: 0.5, size: 0.07, op: 1, stagger: 0.15 }); });
    // real shoppers stare as the loaded carts roll past
    if (t > tStroll - 0.4) REAL_W.forEach((p, i) => { const ch = shoppers[i]; if (i === 0 && t > tBasket - 0.1) return; poseAt(ch, p, facing(p, FAKE_LINE[1].clone().addScaledVector(STROLL_D, strollU))); handBaskets[i].visible = true; const hand = ch.root.localToWorld(V(0.32, 0.6, 0.12)); handBaskets[i].position.copy(hand).add(V(0, -0.24, 0)); handBaskets[i].rotation.y = ch.root.rotation.y;
      ch.pose(P({ rh: toL(ch, hand), lh: [-0.3, 0.95, 0.1], lean: -0.08 })); face(ch, t, i, { eyes: "wide", pin: true, mouth: "o", brow: 1.2 }); });
    if (t > tStroll - 0.3) {
      // Saturday: the waiting crowd outside surges through the doors (already in view, no pop-in)
      const B0 = [[-1.4, 7.6], [-2.4, 7.2], [-0.6, 7.9], [-3.3, 7.7], [-1.9, 6.4], [-3.0, 6.6]].map(([x, z]) => V(x, 0, z)), B1 = [[-3.9, 0.6], [-1.3, 0.6], [1.3, 0.6], [3.9, 0.6], [-1.3, -1.6], [1.3, -1.6]].map(([x, z]) => V(x, 0, z));
      crowd.forEach((ch, i) => { const row = Math.floor(i / 6), s0 = tSat - 0.9 + (i % 6) * 0.12 + row * 0.3; const u = clamp((t - s0) / 2.8);
        const a = V(3.5 + ((i % 3) - 1) * 0.55, 0, SZ1 + 2.4 + row * 0.9 + (i % 2) * 0.4), b = (row ? B1 : B0)[i % 6];
        const p = vl(a, b, easeIO(u)); poseAt(ch, p, facing(a, b)); const run = u > 0 && u < 0.97;
        ch.pose(run ? { ...walkPose(t * 15 + i, 1.4), lean: 0.2, lh: [-0.32, 1.7, 0.2], rh: [0.32, 1.7, 0.2] } : P({ hipY: 0.78 + (u === 0 ? 0.03 * Math.abs(Math.sin(t * 7 + i)) : 0), lh: [-0.32, 1.65, 0.2], rh: [0.32, 1.65, 0.2] }));
        face(ch, t, i * 0.3, { eyes: "happy", mouth: "grin", brow: 0.9 });
        // ten carts roll: grabbed out of the corral
        if (i < 10 && t > tTen - 0.2 + i * 0.05) { const c = CORRAL[i]; const cu = clamp((t - tTen + 0.2 - i * 0.05) / 1.3); const from = CORRAL_P(i), to = V(-3.9 + (i % 5) * 1.95, 0, 4.6 - Math.floor(i / 5) * 1.3);
          c.position.copy(vl(from, to, easeOut(cu))); c.rotation.y = lerp(0, PI, easeOut(cu)); rollWheels(c, cu * 4); }
        if (u > 0.05 && u < 0.6) burst(dustS, t, s0, p.clone().add(V(0, 0.15, 0)), { life: 0.6, spread: 0.4, rise: 0.2, size: 0.3, op: 0.35, stagger: 0.1 }); });
    }
    if (t >= L(9)) {
      // one basket drops: the shopper at the front lets go
      const ch = shoppers[0]; poseAt(ch, SHOP0, 0.3); const drop = clamp((t - tDrops + 0.1) / 0.3);
      ch.pose(P({ rh: drop > 0 ? [0.3, 1.6, 0.3] : [0.32, 0.6, 0.12], lh: drop > 0 ? [-0.3, 1.6, 0.3] : [-0.3, 0.95, 0.1], lean: drop > 0 ? -0.1 : 0.05 }));
      face(ch, t, 0.2, drop > 0 ? { eyes: "big", mouth: "grin", brow: 1.0 } : { eyes: "squint", mouth: "wavy", brow: -0.6 });
      handBaskets[0].visible = true; const hand = ch.root.localToWorld(V(0.32, 0.6, 0.12)); handBaskets[0].position.copy(hand).add(V(0, -0.24 - (hand.y - 0.0) * drop * drop + 0.24 * drop, 0)); handBaskets[0].rotation.set(0, 0.3, drop * 0.6);
      if (t > tDrops + 0.15 && t < tDrops + 1.0) burst(spill, t, tDrops + 0.15, SHOP0.clone().add(V(0.35, 0.15, 0.2)), { life: 0.6, spread: 0.6, rise: 0.4, gravity: 1.2, size: 0.08, op: 1, stagger: 0.1 });
      if (t > tHits - 0.05 && t < tHits + 1.2) { burst(confetti, t, tHits - 0.05, V(3.5, 2.8, 6.0), { life: 1.4, spread: 1.6, rise: 0.8, gravity: 1.4, size: 0.08, op: 1, stagger: 0.5 }); burst(confetti2, t, tHits, V(3.0, 2.8, 5.6), { life: 1.4, spread: 1.6, rise: 0.8, gravity: 1.4, size: 0.08, op: 1, stagger: 0.5 }); }
    }
  } else {
    // ------------------------------------------------ the ending: bills, millions, the top-down maze, the cart's trailer
    if (t < tStill + 0.2) {
      if (t > L(13) - 0.25) poseAt(hero, GOLD_REG, 0.15);
      receipt.visible = true; const ru = easeOut(clamp((t - tBigger) / 1.6)); const len = 0.05 + 1.0 * ru; receipt.scale.set(1, len, 1); receipt.position.set(REG.x + 0.3, 1.0 - len / 2 + 0.05, REG.z + 0.43 + 0.05 * ru); receipt.rotation.x = -0.15;
      counterBoard.visible = t > L(13) - 0.3; redrawBoard(counterBoard, "r" + Math.round(1000000 * easeOut(clamp((t - L(13) + 0.1) / COUNT_T))));
      // a queue of overloaded carts at the register
      fakeCarts.forEach((c, i) => { c.visible = true; c.position.set(REG.x + 1.2 + i * 0.95, 0, REG.z + 0.6 + i * 0.25); c.rotation.y = -PI / 2 - 0.15; setTower(towers[i], 1, t); });
      if (t > L(13)) { rimL.intensity = rimR.intensity = 5 * sstep(L(13), L(13) + 0.4, t);
        hero.pose(P({ rh: [0.4, 1.7 + 0.1 * Math.sin(t * 8), 0.2], lh: [-0.4, 1.7 + 0.1 * Math.cos(t * 8), 0.2], lean: -0.05 })); face(hero, t, 0.3, { eyes: "happy", mouth: "grin", brow: 1.0 }); squash(hero, 0.5 * ePeak(t));
        loopBurst(coins, t, L(13), 0.6, head(GOLD_REG, HY + 0.3), { life: 0.9, spread: 1.0, rise: 0.9, gravity: 1.3, size: 0.1, op: 1, stagger: 0.35 });
        floatCash(cashS, t, head(GOLD_REG, 1.2), 1.0, sstep(L(13) - 0.1, L(13) + 0.3, t)); }
      else { hero.pose(P({ rh: toL(hero, regGroup.localToWorld(V(REG.x + 0.3, 1.4, REG.z + 0.1)).clone()), lh: [-0.3, 1.0, 0.1], lean: 0.12 })); face(hero, t, 0.3, { eyes: "wide", mouth: "o", brow: 1.1, look: { x: 0.4, y: -0.3 } }); }
      if (t > tBills - 0.1 && t < tBills + 1.0) burst(coins, t, tBills - 0.1, REG.clone().add(V(0.3, 1.5, 0.2)), { life: 0.8, spread: 0.7, rise: 0.7, gravity: 1.3, size: 0.09, op: 1, stagger: 0.3 });
    }
    if (topDown || (t > tStill - 0.2 && t < L(14))) {
      // the route to the milk: dots appear along it, the cart token rolls along, each aisle lights up as it passes
      const pu = clamp((t - tMilk + 0.35) / (tFirst - tMilk + 0.35));
      setPath(pu); pathLine.material.color.setHSL(0.52, 1, 0.55 + 0.12 * Math.sin(t * 9)); pathGlow.material.opacity = 0.4 + 0.12 * Math.sin(t * 7);
      token.visible = pu > 0; const tp = routeCurve.getPointAt(Math.min(0.999, pu)), tq = routeCurve.getPointAt(Math.min(1, pu + 0.002)); token.position.copy(tp); pathHead.visible = pu > 0.002 && pu < 0.999; pathHead.position.set(tp.x, 0.5, tp.z); pathHead.scale.setScalar(1.4 * (1 + 0.2 * Math.sin(t * 14))); token.rotation.y = Math.atan2(tq.x - tp.x, tq.z - tp.z) + PI;
      const passX = tp.x; aisleTop.forEach((b, i) => { if (pu > 0.12 && Math.abs(ROWS[i] - passX) < 1.5 && tp.z < 2.4) redrawBoard(b, "on"); });
      if (pu > 0.97) redrawBoard(setS.userData.milkTop, "on");
      milkGlow.forEach((m) => (m.material.emissiveIntensity = 0.2 + 1.2 * sstep(tBack - 0.2, tBack + 0.2, t)));
    } else milkGlow.forEach((m) => (m.material.emissiveIntensity = 0.2));
    if (t > L(14) - 0.15) {
      // "Follow before your cart asks for a trailer": the grinning cart rolls toward camera with a trailer hitched behind
      const z = lerp(-1.0, 3.6, easeOut(clamp((t - L(14) + 0.15) / 1.9))); const cp = V(HOOK_X, 0, z);
      hookCart.visible = true; hookCart.position.copy(cp); hookCart.rotation.y = 0; rollWheels(hookCart, z); hookCart.userData.badge.scale.setScalar(1 + 0.06 * Math.sin(t * 9));
      hookCart.userData.badge.material = t > tTrailer - 0.1 ? BADGE_M[1] : BADGE_M[0];
      trailer.visible = true; const tz = lerp(-1.0, 3.6, easeOut(clamp((t - L(14) + 0.35) / 1.9))); trailer.position.set(HOOK_X, 0, tz - 1.0); trailer.rotation.y = 0.05 * Math.sin(t * 6);
      const ap = cp.clone().add(V(0, 0, -0.75)); poseAt(fakes[2], ap.clone().add(V(0.42, 0, -0.1)), -0.3); fakes[2].pose(P({ rh: [0.34, 1.6, 0.3], lh: [-0.34, 1.6, 0.3] })); face(fakes[2], t, 0.2, { eyes: "happy", mouth: "grin", brow: 1.0 });
      poseAt(hero, V(HOOK_X - 1.0, 0, 3.4), 0.3); heroShades.visible = true; const snap = easeOut(clamp((t - tFollow + 0.05) / 0.16)); heroShades.position.set(0, lerp(0.62, 0, snap), lerp(0.06, 0, snap)); heroShades.rotation.set(lerp(-1.15, 0, snap), 0, 0);
      const sw = clamp((t - tFollow - 0.15) / 0.35); heroShades.userData.glint.material.opacity = sw > 0 && sw < 1 ? Math.sin(PI * sw) : 0;
      hero.pose(P({ rh: [0.36, 1.0, 0.3], lh: [-0.3, 1.0, 0.1], lean: -0.03 })); face(hero, t, 0.3, { eyes: "dot", mouth: "smirk", brow: 0.9, oneBrow: true });
      if (t > tTrailer) burst(confetti2, t, tTrailer, cp.clone().add(V(0, 1.5, 0.3)), { life: 0.9, spread: 0.9, rise: 0.7, size: 0.08, op: 1, stagger: 0.25 });
    }
  }
  const rg = part === 1 ? (tr < L(2) ? rigS1a : rigS1b) : [null, rigS2, rigS3, rigS4][part - 1];
  const c0 = rg(tr); let c = { pos: c0.pos, look: c0.look, fov: c0.fov };
  if (part === 3 && tr > tStroll - 0.08 && tr < tBasket - 0.07) {
    // one tracking move on the middle cart: 3/4 front as it rolls, orbiting behind it as Saturday hits so it rolls straight into the crowd
    const su = sstep(tStroll - 0.2, tHits + 0.5, tr), cp = FAKE_LINE[1].clone().addScaledVector(STROLL_D, su);
    const fw = V(Math.sin(STROLL_DIR), 0, Math.cos(STROLL_DIR)), sd = V(-fw.z, 0, fw.x), k = easeIO(clamp((tr - tReal + 0.3) / (tHits + 0.4 - tReal + 0.3)));
    const a = lerp(0.95, 2.6, k), R_ = lerp(5.6, 5.0, k);
    c.pos = cp.clone().addScaledVector(fw, Math.cos(a) * R_).addScaledVector(sd, Math.sin(a) * R_).add(V(0, lerp(2.9, 3.5, k), 0));
    c.look = cp.clone().addScaledVector(fw, lerp(0.3, 3.0, k)).add(V(0, lerp(1.3, 1.15, k), 0)); c.fov = lerp(48, 52, k);
  }
  if (fz) c.fov *= 1 - 0.18 * easeOut(clamp((tr - fz[0]) / 0.18));
  if (part === 1 && t < tAward) { c.focus = c.pos.distanceTo(BADGE_W(t)); c.aperture = 0.013; }
  if (part === 2 && t > L(5)) { c.focus = c.pos.distanceTo(mid(head(GOLD_Y, 1.3), head(CUST_Y, 1.3))); c.aperture = 0.011; }
  if (part === 4 && t > L(12) && t < tBills + 0.3) { c.focus = lerp(c.pos.distanceTo(REG.clone().add(V(0.3, 1.2, 0))), c.pos.distanceTo(REG.clone().add(V(0.3, 0.4, 0.3))), sstep(tBigger, tBills, t)); c.aperture = 0.012; }
  const P_ = { 1: [[tPut, 0.14], [tAward, 0.08], [tPaid, 0.08], [tEmpty, 0.05], [t1937, 0.06], [tArms, 0.05], [tTired, 0.06], [tStopped, 0.05]], 2: [[tNobody, 0.04], [tGrabs, 0.08], [tSleeve, 0.06], [tYours, 0.07]],
    3: [[tHires, 0.06], [tYoung, 0.06], [tOld, 0.06], [tGrin, 0.06], [tLottery, 0.06], [tCeiling, 0.07], [tSat, 0.07], [tHits, 0.1], [tDrops, 0.08], [tTen, 0.06], [tRoll, 0.06]], 4: [[tBills, 0.07], [tMulti, 0.08], [tMilk, 0.04], [tSnack, 0.04], [tFollow, 0.06], [tTrailer, 0.08]] }[part];
  P_.forEach(([tp, a]) => (c = pulse(c, tr, tp - 0.04, a)));
  return { ...c, mood: topDown ? "sat37" : moodS(t), center: topDown ? V(0, 0, -1) : V(c.look.x, 0, c.look.z), shadow: topDown ? 16 : 12 };
}

// ================================================================== office: the folding chair becomes the cart
function frameO(t) {
  CAMSEG = "O"; hideAll(); animWater(t); [sparkO, sparkleO].forEach(hide);
  const wh = popIn(t, tBolted - 0.15, 0.25), bk1 = popIn(t, tOnto - 0.1, 0.3), bk2 = popIn(t, tIt3 - 0.1, 0.3), hd = popIn(t, tInvented - 0.25, 0.3), gone = sstep(tInvented - 0.2, tInvented + 0.2, t);
  const P2 = chairCart.userData;
  P2.wheels.forEach((w, i) => w.scale.setScalar(Math.max(0.01, popIn(t, tBolted - 0.15 + i * 0.07, 0.25))));
  P2.baskets[0].scale.setScalar(Math.max(0.01, bk1)); P2.baskets[1].scale.setScalar(Math.max(0.01, bk2)); P2.handle.scale.setScalar(Math.max(0.01, hd));
  P2.frame.forEach((f) => (f.visible = true));
  chairSeat.visible = chairBack.visible = gone < 0.99; chairSeat.scale.setScalar(Math.max(0.01, 1 - gone)); chairBack.scale.setScalar(Math.max(0.01, 1 - gone));
  chairCart.position.y = CHAIR.y + 0.05 * Math.max(0, Math.sin((t - tCart3) * 14)) * (t > tCart3 && t < tCart3 + 0.5 ? 1 : 0); void wh;
  // Goldman: stares (hand on chin), the idea bulb pops, then the wrench
  poseAt(hero, GOLD_O, facing(GOLD_O, CHAIR) - 0.85);
  const work = t > tBolted - 0.3 && t < tInvented - 0.2;
  const wP = CHAIR.clone().add(V(-0.3 + 0.6 * ((Math.floor((t - tBolted) / 0.35) % 2)), 0.12, 0.42)); wrench.visible = t > tChair && t < tInvented;
  if (work) { const hand = wP.clone().add(V(-0.05, 0.12 + 0.04 * Math.sin(t * 30), 0)); hero.pose(P({ hipY: 0.5, lf: [-0.16, 0.04, 0.25], rf: [0.16, 0.04, -0.15], rh: toL(hero, hand), lh: toL(hero, CHAIR.clone().add(V(-0.25, 0.5, 0.2))), lean: 0.4, nod: 0.25 }));
    wrench.position.copy(hand); wrench.rotation.set(0, 0, Math.sin(t * 30) * 0.5); face(hero, t, 0.3, { eyes: "squint", mouth: "tongue", brow: -0.5, look: { x: 0, y: -0.7 } });
    loopBurst(sparkO, t, tBolted - 0.15, 0.35, wP, { life: 0.4, spread: 0.6, rise: 0.4, gravity: 1.2, size: 0.06, op: 1, stagger: 0.1 }); }
  else if (t < tBolted) { const thinking = t > tStared - 0.1; hero.pose(P({ rh: thinking ? toL(hero, hero.headG.localToWorld(V(0.05, -0.32, 0.3))) : [0.3, 1.0, 0.1], lh: [-0.3, 1.0, 0.1], tilt: thinking ? 0.12 : 0, nod: 0.05 }));
    face(hero, t, 0.3, t > tChair - 0.1 ? { eyes: "big", mouth: "o", brow: 1.2 } : { eyes: "squint", mouth: "flat", brow: -0.4, look: { x: 0.6, y: -0.4 } });
    if (thinking) { wrench.visible = t > tChair; wrench.position.copy(hero.root.localToWorld(V(-0.3, 1.0, 0.1))); } }
  else { hero.pose(P({ rh: [0.36, 1.65, 0.25], lh: [-0.36, 1.65, 0.25], lean: -0.04 })); face(hero, t, 0.3, { eyes: "happy", mouth: "grin", brow: 1.0 }); squash(hero, 0.5 * ePeak(t)); }
  // the idea bulb above his head on "chair"
  const bp = popIn(t, tChair - 0.1, 0.3) * (1 - sstep(tBolted - 0.1, tBolted + 0.1, t)); bulbO.visible = bp > 0.01; bulbO.scale.setScalar(Math.max(0.01, bp)); bulbO.position.copy(HHO).add(V(0, 0.75, 0));
  if (t > tInvented - 0.1) burst(sparkleO, t, tInvented - 0.1, CHAIR.clone().add(V(0, 1.0, 0)), { life: 1.0, spread: 1.0, rise: 0.8, size: 0.08, op: 1, stagger: 0.4 });
  const c0 = rigO(t); let c = { pos: c0.pos, look: c0.look, fov: c0.fov };
  [[tStared, 0.05], [tChair, 0.08], [tBolted, 0.08], [tWheels, 0.05], [tOnto, 0.05], [tIt3, 0.05], [tInvented, 0.08], [tCart3, 0.08]].forEach(([tp, a]) => (c = pulse(c, t, tp - 0.04, a)));
  return { ...c, mood: "night37", center: V(OX, 0, 0), shadow: 8 };
}

// ================================================================== rival: laughs with floating cash / the apron drop
function frameR(t, part) {
  CAMSEG = "R"; hideAll(); animWater(t); hide(dustR); cashR.forEach((p) => (p.s.visible = false));
  poseAt(rival, RIV, 0.05);
  tumble.visible = part === 2; apron.visible = true;
  const apronLocal = V(0, 1.02, 0.2);
  if (part === 1) {
    const laugh = t > tLaughs - 0.1 && t < tWhy - 0.05, smug = t >= tWhy - 0.05; const bob = laugh ? 0.03 * Math.abs(Math.sin(t * 13)) : 0;
    rival.pose(P({ hipY: 0.78 - bob, rh: laugh ? [0.3, 1.05 + 0.08 * Math.abs(Math.sin(t * 9)), 0.32] : smug ? [0.34, 1.0, -0.15] : [0.3, 1.0, 0.1], lh: smug ? [-0.34, 1.0, -0.15] : laugh ? [-0.3, 1.05, 0.32] : [-0.3, 1.0, 0.1], lean: laugh ? -0.15 - bob * 2 : -0.05, nod: laugh ? -0.12 : -0.04, tilt: smug ? 0.14 : 0 }));
    face(rival, t, 0.8, laugh ? { eyes: "happy", mouth: "grin", brow: 0.7 } : smug ? { eyes: "smug", mouth: "smirk", brow: 1.1 } : { eyes: "dot", mouth: "smirk", brow: 0.4 });
    if (laugh) squash(rival, ePeak(t));
    floatCash(cashR, t, head(RIV, 1.3), 1.0, sstep(tLaughs - 0.3, tLaughs + 0.2, t));
    setR.userData.armsSign.scale.setScalar(t > tFree - 0.2 ? 1 + 0.12 * Math.max(0, Math.sin((t - tFree) * 10)) * Math.exp(-3 * (t - tFree)) : 1);
  } else {
    const drop = clamp((t - tApron + 0.05) / Math.max(0.2, tFloor - tApron + 0.05));
    rival.pose(P({ rh: drop > 0 ? toL(rival, rival.headG.localToWorld(V(0.34, -0.1, 0.2))) : [0.3, 1.0, 0.1], lh: drop > 0 ? toL(rival, rival.headG.localToWorld(V(-0.34, -0.1, 0.2))) : [-0.3, 1.0, 0.1], lean: -0.05 }));
    if (drop > 0) squash(rival, 0.7 + 0.3 * ePeak(t));
    face(rival, t, 0.8, drop > 0 ? { eyes: "wide", pin: true, eyeS: 1.3, mouth: "gape", open: 1, brow: 1.5 } : { eyes: "dot", mouth: "flat", brow: -0.3, look: { x: 0.6, y: 0 } });
    const u = easeIO(drop); apronLocal.set(0, lerp(1.02, 0.03, u * u), lerp(0.2, 0.45, u));
    if (t > tFloor - 0.02 && t < tFloor + 0.9) burst(dustR, t, tFloor - 0.02, rival.root.localToWorld(V(0, 0.08, 0.45)), { life: 0.7, spread: 0.8, rise: 0.25, size: 0.35, op: 0.5, stagger: 0.1 });
    apron.userData.u = u;
    const tu = clamp((t - L(11) + 0.2) / 2.2); tumble.position.set(RX - 4 + 8 * tu, 0.35 + 0.15 * Math.abs(Math.sin(tu * 14)), 0.6); tumble.rotation.set(0, 0, -tu * 14);
  }
  apron.position.copy(rival.root.localToWorld(apronLocal.clone())); apron.rotation.set(-PI / 2 * (apron.userData.u || 0) * (part === 2 ? 1 : 0), rival.root.rotation.y, 0);
  if (part === 1) apron.userData.u = 0;
  const c0 = (part === 1 ? rigR1 : rigR2)(t); let c = { pos: c0.pos, look: c0.look, fov: c0.fov };
  (part === 1 ? [[tLaughs, 0.07], [tWhy, 0.05], [tFree, 0.07]] : [[tApron, 0.06]]).forEach(([tp, a]) => (c = pulse(c, t, tp - 0.04, a)));
  if (part === 2) { c = pulse(c, t, tFloor - 0.05, 0.3, 0.55); const d = t - tFloor + 0.02;
    if (d > 0 && d < 0.6) { const a = 0.07 * Math.exp(-d * 7); c.pos = c.pos.clone().add(V(a * Math.sin(d * 90), a * 0.8 * Math.sin(d * 71 + 1.1), 0)); c.look = c.look.clone().add(V(a * 0.5 * Math.sin(d * 83 + 0.5), 0, 0)); } }
  return { ...c, mood: part === 1 ? "street37" : "streetDim", center: V(RX, 0, 0), shadow: 10 };
}

// ================================================================== overlays
const THUMB = new URLSearchParams(location.search).has("thumb");
const CLIPCHECK = new URLSearchParams(location.search).has("clip");
function thumbText() {
  const g = octx; g.save(); g.textAlign = "center"; g.lineJoin = "round";
  const line = (txt, y, size, fill, stroke = "#14110f", sw = 0.2, rot = 0) => { g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, sans-serif`; g.lineWidth = size * sw; g.strokeStyle = stroke; g.strokeText(txt, 0, 0); g.fillStyle = fill; g.fillText(txt, 0, 0); g.restore(); };
  line("PAID TO PUSH", H * 0.085, 118, "#ffffff"); line("EMPTY CARTS?!", H * 0.16, 124, "#ffd23f", "#14110f", 0.2, -0.03); line("🛒 1937", H * 0.235, 96, "#ff6ab8");
  g.restore();
}
const toScreen = (p) => { const v = p.clone().project(camera); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, z: v.z }; };
function impactLines(t, t0, centre, dur = 0.45) {
  const u = (t - t0) / dur; if (u < 0 || u > 1) return;
  const g = octx, rn = mulberry(Math.floor(t0 * 100)); g.save(); g.translate(centre.x, centre.y); g.globalAlpha = 1 - u;
  for (let k = 0; k < 22; k++) { const a = k * 2 * PI / 22 + (rn() - 0.5) * 0.15, r0 = 300 + rn() * 120 + u * 140, r1 = r0 + 160 + rn() * 220;
    g.beginPath(); g.moveTo(Math.cos(a - 0.02) * r0, Math.sin(a - 0.02) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.lineTo(Math.cos(a + 0.02) * r0, Math.sin(a + 0.02) * r0); g.closePath();
    g.fillStyle = "#ffffff"; g.strokeStyle = "#14110f"; g.lineWidth = 5; g.fill(); g.stroke(); }
  g.restore();
}
function chip(txt, x, y, t, t0, col = "#ff4a98", rot = 0, fs = 58) {
  const p = popIn(t, t0, 0.25); if (p <= 0.01) return;
  const g = octx; g.save(); g.translate(x, y); g.rotate(rot); g.scale(p, p); g.font = `700 ${fs}px Fredoka, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  const w = g.measureText(txt).width + 70, hh = fs * 1.6; g.fillStyle = "rgba(20,17,15,0.35)"; g.beginPath(); g.roundRect(-w / 2 + 6, -hh / 2 + 8, w, hh, hh / 2); g.fill();
  g.fillStyle = col; g.strokeStyle = "#14110f"; g.lineWidth = 7; g.beginPath(); g.roundRect(-w / 2, -hh / 2, w, hh, hh / 2); g.fill(); g.stroke();
  g.fillStyle = "#ffffff"; g.fillText(txt, 0, 4); g.restore();
}
// the hook's kinetic title: each word slams in with a bounce and a tilt
function kinetic(t) {
  if (t > L(2) - 0.05) return;
  const words = [["PAID", 0], ["TO", 0], ["PUSH", 0], ["EMPTY", 1], ["CARTS?!", 1]], cols = ["#ffd23f", "#ffffff", "#ffffff", "#ffffff", "#ff4a98"];
  const out_ = 1 - sstep(L(2) - 0.3, L(2) - 0.08, t);
  const g = octx; g.save(); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  const rowY = [H * 0.07, H * 0.135], fs = [100, 112];
  const rows = [[], []]; words.forEach((w, i) => rows[w[1]].push(i));
  rows.forEach((idx, r) => { g.font = `700 ${fs[r]}px Fredoka, sans-serif`; const ws = idx.map((i) => g.measureText(words[i][0]).width), gap = 28, tot = ws.reduce((a, b) => a + b, 0) + gap * (idx.length - 1); let x = W / 2 - tot / 2;
    idx.forEach((i, k) => { const t0 = 0.02 + i * 0.13, p = popIn(t, t0, 0.22) * out_; const cx = x + ws[k] / 2; x += ws[k] + gap; if (p <= 0.01) return;
      g.save(); g.translate(cx, rowY[r]); g.rotate((i % 2 ? 0.05 : -0.05) * (1 + (1 - Math.min(1, p)) * 2)); g.scale(p, p);
      g.lineWidth = fs[r] * 0.22; g.strokeStyle = "#14110f"; g.strokeText(words[i][0], 0, 6); g.fillStyle = cols[i]; g.fillText(words[i][0], 0, 0); g.restore(); }); });
  g.restore();
}
const FACTS = [
  [t1937 + 0.6, "1937 · Humpty Dumpty stores, Oklahoma City"],
  [L(4) + 0.05, "His first cart: 2 wire baskets on a folding-chair frame"],
  [tLottery + 0.15, "He really hired models to push carts around"],
];
const CHIP_T = [tTired - 0.1, tCart3 - 0.1, tYours - 0.35, tFree - 0.15, tCeiling - 0.1, tSat - 0.05, tRoll - 0.2, tFloor - 0.1, tBills - 0.1, tMulti, tMilk - 0.2, tFollow];
const PILL_Y = Math.round(H * 0.085);
function factPill(t) {
  for (let i = 0; i < FACTS.length; i++) {
    const [t0, txt] = FACTS[i]; const t1 = Math.min(t0 + 3.0, (FACTS[i + 1] || [1e9])[0] - 0.1, ...CHIP_T.filter((c) => c > t0).map((c) => c - 0.1));
    if (t < t0 || t > t1) continue;
    const k = Math.max(0.01, popIn(t, t0, 0.25)) * (1 - sstep(t1 - 0.2, t1, t)); if (k <= 0.01) continue;
    const g = octx; g.save(); let size = 40; g.font = `700 ${size}px Fredoka, sans-serif`;
    while (g.measureText(txt).width > W * 0.74 && size > 28) { size -= 2; g.font = `700 ${size}px Fredoka, sans-serif`; }
    const tw = g.measureText(txt).width, bw = tw + 120, bh = 76;
    g.translate(W / 2, PILL_Y); g.scale(k, k);
    g.fillStyle = "rgba(20,17,15,0.3)"; g.beginPath(); g.roundRect(-bw / 2 + 4, -bh / 2 + 6, bw, bh, bh / 2); g.fill();
    const gr = g.createLinearGradient(0, -bh / 2, 0, bh / 2); gr.addColorStop(0, "#fff36a"); gr.addColorStop(1, "#ffc21a");
    g.fillStyle = gr; g.strokeStyle = "#14110f"; g.lineWidth = 5; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, bh / 2); g.fill(); g.stroke();
    g.fillStyle = "#e8303a"; g.beginPath(); g.arc(-bw / 2 + bh / 2, 0, bh / 2 - 8, 0, 7); g.fill();
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 34px Fredoka, sans-serif"; g.fillStyle = "#fff"; g.fillText("💡", -bw / 2 + bh / 2, 2);
    g.font = `700 ${size}px Fredoka, sans-serif`; g.fillStyle = "#14110f"; g.fillText(txt, bh / 2 - 20, 3); g.restore();
  }
}
const wcv = document.createElement("canvas"); wcv.width = W; wcv.height = H; const wctx = wcv.getContext("2d");
function whipFx(t) {
  for (const [t0, dir, dy = 0] of WHIPS) { const u = (t - t0 + 0.09) / 0.18; if (u <= 0 || u >= 1) continue;
    const k = Math.sin(PI * u); wctx.clearRect(0, 0, W, H); wctx.drawImage(out, 0, 0); const g = octx; g.save();
    for (let i = 1; i <= 7; i++) { g.globalAlpha = 0.2; g.drawImage(wcv, dir * i * 34 * k, dy * i * 34 * k); g.drawImage(wcv, -dir * i * 10 * k, -dy * i * 10 * k); }
    g.restore(); }
}
function freezeFx(t) {
  const fz = freezeOf(t); if (!fz) return;
  const u = (t - fz[0]) / 1.2, g = octx;
  g.save(); g.filter = "saturate(0.55) contrast(1.12)"; g.drawImage(out, 0, 0); g.filter = "none";
  const vg = g.createRadialGradient(W / 2, H * 0.4, W * 0.3, W / 2, H * 0.45, H * 0.62); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,10,30,0.6)"); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  if (u < 0.12) { g.fillStyle = `rgba(255,255,255,${0.5 * (1 - u / 0.12)})`; g.fillRect(0, 0, W, H); }
  g.restore();
}
function clipCheck() {
  for (const ch of ALL) { if (!ch.root.visible) continue;
    const hc = ch.headG.getWorldPosition(new THREE.Vector3()), s = toScreen(hc); if (s.z > 1 || s.x < -200 || s.x > W + 200 || s.y < -200 || s.y > H + 200) continue;
    const top = toScreen(hc.clone().add(V(0, 0.62, 0))), dist = camera.position.distanceTo(hc);
    const bad = top.y < H * 0.02 || s.x < W * 0.06 || s.x > W * 0.94, band = dist < 6 && s.y > H * 0.62 && s.y < H * 0.78;
    if (bad || band) { octx.save(); octx.strokeStyle = bad ? "#ff0000" : "#ff9900"; octx.lineWidth = 10; octx.strokeRect(s.x - 60, s.y - 60, 120, 120); octx.restore(); } }
}
function post(t) {
  if (CAMSEG === "S" && t < L(2)) { impactLines(t, tPut - 0.05, toScreen(BADGE_W(t)), 0.45); impactLines(t, tPaid - 0.04, { x: W / 2, y: H * 0.42 }, 0.35); }
  kinetic(t);
  const TOP = H * 0.105;
  if (CAMSEG === "S") {
    if (t > tTired - 0.1 && t < L(3)) chip("ARMS: EXHAUSTED 😩", W / 2, TOP, t, tTired - 0.1, "#e8303a", -0.03);
    if (t > tYours - 0.35 && t < L(6)) chip("BABY STROLLER?! 👶", W / 2, TOP, t, tYours - 0.35, "#8a4ac8", 0.03);
    if (t > tCeiling - 0.1 && t < tStroll - 0.1) chip("TO THE CEILING! 📦", W / 2, TOP, t, tCeiling - 0.1, "#2b8eff", -0.03);
    if (t > tSat - 0.05 && t < tBasket - 0.1) chip("SATURDAY 🛒💥", W / 2, TOP, t, tSat - 0.05, "#ff4a98", 0.03, 66);
    if (t > tRoll - 0.2 && t < L(11)) chip("10 CARTS ROLLING!", W / 2, TOP, t, tRoll - 0.2, "#1ab86a", -0.03);
    if (t > tBills - 0.1 && t < L(13)) chip("BIGGER CARTS = BIGGER BILLS 🧾", W / 2, TOP, t, tBills - 0.1, "#ff7a2a", -0.03, 48);
    if (t > tMulti && t < tStill) chip("MULTIMILLIONAIRE 💰", W / 2, TOP, t, tMulti, "#1ab86a", 0.03);
    if (t > tMilk - 0.2 && t < L(14) - 0.1) chip("🥛 MILK = WAY IN THE BACK", W / 2, TOP, t, tMilk - 0.2, "#2b8eff", -0.02, 52);
    if (t > tSnack - 0.1 && t < L(14) - 0.1) chip("PAST EVERY SNACK 🍟🍬🥤", W / 2, TOP + 120, t, tSnack - 0.1, "#ff4a98", 0.03, 46);
    if (t > tFollow && t < tEndFz) chip("FOLLOW 🛒➕🚚", W / 2, TOP, t, tFollow, "#e8303a", -0.03, 60);
  }
  if (CAMSEG === "O" && t > tCart3 - 0.1) chip("🪑 → 🛒 THE SHOPPING CART!", W / 2, TOP, t, tCart3 - 0.1, "#ffb81a", 0.02, 50);
  if (CAMSEG === "R") {
    if (t > tFree - 0.15 && t < L(7)) chip("ARMS ARE FREE 💪😏", W / 2, TOP, t, tFree - 0.15, "#ff7a2a", 0.03);
    if (t > tFloor - 0.1) chip("APRON DOWN! 😱", W / 2, TOP, t, tFloor - 0.1, "#e8303a", -0.04);
  }
  whipFx(t); freezeFx(t); factPill(t);
  if (CLIPCHECK) clipCheck();
}
const thumbSeg = { t0: -1, t1: 1e9, show: [setS], flash: 0, push: 0, hand: 0, setup: () => { const c = frameS(tPaid + 0.05, 1); const h = HOOKC(tPaid + 0.05); return { ...c, ...cam(h.clone().add(V(-0.6, 1.95, 3.9)), h.clone().add(V(0.25, 1.3, -0.3)), 44) }; } };

installFrames({
  segments: THUMB ? [thumbSeg] : [
    { t0: -1, t1: L(3), show: [setS], setup: (t) => frameS(t, 1), push: 0 },
    { t0: L(3), t1: L(4), show: [setO], setup: (t) => frameO(t), push: 0 },
    { t0: L(4), t1: L(6), show: [setS], setup: (t) => frameS(t, 2), push: 0 },
    { t0: L(6), t1: L(7), show: [setR], setup: (t) => frameR(t, 1), push: 0 },
    { t0: L(7), t1: L(11), show: [setS], setup: (t) => frameS(t, 3), push: 0 },
    { t0: L(11), t1: L(12), show: [setR], setup: (t) => frameR(t, 2), push: 0 },
    { t0: L(12), t1: DUR + 1, show: [setS], setup: (t) => frameS(t, 4), push: 0 },
  ],
  allSets: [setS, setO, setR], flash: true, sat: 1.18, post: THUMB ? thumbText : post,
  warm: THUMB || new URLSearchParams(location.search).has("nowarm") ? [] : [0.3, 2.5, 5, 7.5, 10, 12.5, 15, 17.5, 20, 22.5, 25, 27.5, 30, 32.5, 35, 37.5, 40, 42.5, 45, 47.5, 50],
});
