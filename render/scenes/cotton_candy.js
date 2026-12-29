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
  P, walkPose, cam, makeRig, installFrames, octx, out, moodTrack, LOOK, glowSprite, HEAD_R, camera, energyAt, ePeak,
} from "../lib/core.js";
LOOK.skewLines = true;

const PI = Math.PI;
Object.assign(MOODS, {
  office97: { top: 0x6a8ab8, bot: 0xffe0b0, sun: 0xffe2b0, sunI: 2.9, sunDir: [9, 3.6, 7], hemiS: 0xfff0dc, hemiG: 0x7a4a30, hemiI: 0.5, fog: 0x9ab0c8, fogN: 45, fogF: 160, exp: 1.08, sunSky: [1, 0.35, 0.2], stars: 0 },
  street97: { top: 0x4a8ae0, bot: 0xffe4c0, sun: 0xffe6b8, sunI: 2.7, sunDir: [5, 9, 3], hemiS: 0xe8f2ff, hemiG: 0x7a5a3a, hemiI: 0.6, fog: 0xb8cce0, fogN: 40, fogF: 160, exp: 1.06, sunSky: [0.4, 0.6, -1], stars: 0 },
  fair04: { top: 0x3a86e0, bot: 0xffe8c8, sun: 0xffe0b0, sunI: 2.9, sunDir: [9, 4.2, 7], hemiS: 0xe8f4ff, hemiG: 0x7a6a4a, hemiI: 0.55, fog: 0xcfe0f0, fogN: 40, fogF: 170, exp: 1.06, sunSky: [-0.4, 0.3, -1], stars: 0 },
  macro: { top: 0x140a28, bot: 0x4a1a3a, sun: 0xffc8a8, sunI: 1.8, sunDir: [4, 6, 8], hemiS: 0xffb8e0, hemiG: 0x2a1028, hemiI: 0.35, fog: 0x1a0c26, fogN: 12, fogF: 45, exp: 1.0, sunSky: [0, 0.4, -1], stars: 0.6 },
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
function loopBurst(pool, t, start, period, origin, o) { if (t < start) return; burst(pool, t, start + Math.floor((t - start) / period) * period, origin, o); }
const SIT = { hipY: 0.5, lf: [-0.13, 0.04, 0.42], rf: [0.13, 0.04, 0.42], lh: [-0.22, 0.6, 0.25], rh: [0.22, 0.6, 0.25] };

// spun sugar: a translucent pink core, dozens of hair-thin glowing filaments wrapped around it, and sugar dust
const PUFF_MAT = new THREE.MeshStandardMaterial({ color: 0xff8cc8, emissive: 0xff4aa0, emissiveIntensity: 0.5, roughness: 1, transparent: true, opacity: 0.34, depthWrite: false });
const PUFF_MAT2 = new THREE.MeshStandardMaterial({ color: 0xffc4e2, emissive: 0xff7ab8, emissiveIntensity: 0.45, roughness: 1, transparent: true, opacity: 0.26, depthWrite: false });
const FIL_MAT = new THREE.MeshBasicMaterial({ color: 0xff9ad2, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
const FIL_MAT2 = new THREE.MeshBasicMaterial({ color: 0xfff0f8, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
const DUST_MAT = (r) => new THREE.PointsMaterial({ size: r * 0.09, map: TEX.glowWhite, color: 0xffd8ee, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
function makeCloud(parent, r = 0.15, cone = true, seed = 1) {
  const g = new THREE.Group(); parent.add(g); const rn = mulberry(seed);
  const inner = new THREE.Group(); g.add(inner);
  for (let k = 0; k < 6; k++) { const s = mesh(new THREE.SphereGeometry(r * (0.55 + rn() * 0.3), 18, 14), k % 2 ? PUFF_MAT : PUFF_MAT2, false, false); const a = k * 2.3, e = rn() * 1.2 - 0.5; s.position.set(Math.cos(a) * r * 0.42, Math.sin(e) * r * 0.42, Math.sin(a) * r * 0.42); s.scale.set(1, 0.85 + rn() * 0.3, 1); inner.add(s); }
  for (let k = 0; k < 54; k++) {   // filaments: loose loops around the core, each a slightly different tilt and radius
    const ax = new THREE.Vector3(rn() - 0.5, rn() - 0.5, rn() - 0.5).normalize(), rr = r * (0.55 + rn() * 0.6), a0 = rn() * 7, span = 2 + rn() * 3.5;
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), ax); const pts = [];
    for (let i = 0; i <= 8; i++) { const a = a0 + span * i / 8, j = 1 + (rn() - 0.5) * 0.25; pts.push(V(Math.cos(a) * rr * j, (rn() - 0.5) * r * 0.25, Math.sin(a) * rr * j).applyQuaternion(q)); }
    const tube = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, r * (0.008 + rn() * 0.008), 3, false), k % 3 ? FIL_MAT : FIL_MAT2, false, false); inner.add(tube);
  }
  { const n = 46, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = new THREE.Vector3(rn() - 0.5, rn() - 0.5, rn() - 0.5).normalize().multiplyScalar(r * (1.05 + rn() * 0.7)); pos.set([v.x, v.y, v.z], i * 3); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); const d = new THREE.Points(gg, DUST_MAT(r)); g.add(d); g.userData.dust = d; }
  const gl = glowSprite(0xff8ac8, r * 4.6, TEX.glowWhite, g); gl.material.opacity = 0.42;
  if (cone) { const c = mesh(new THREE.ConeGeometry(r * 0.32, r * 1.9, 14), MAT.cream); c.rotation.x = PI; c.position.y = -r * 1.5; g.add(c); withOutline(c, 0.003); }
  g.userData.inner = inner; return g;
}
function spinCloud(c, t, k = 1) { c.userData.inner.rotation.y = t * 0.35 * k; c.userData.inner.rotation.x = 0.15 * Math.sin(t * 0.8); c.userData.dust.rotation.y = -t * 0.5; c.userData.dust.position.y = 0.01 * Math.sin(t * 2); }
// a spinning ring of light over a spinner bowl
const RING_TEX = canvasTex(256, 256, (g, w, h) => { g.translate(w / 2, h / 2); for (let k = 0; k < 3; k++) { const a0 = k * 2.1; const gr = g.createLinearGradient(-w / 2, 0, w / 2, 0); gr.addColorStop(0, "rgba(255,140,210,0)"); gr.addColorStop(1, "rgba(255,220,240,1)"); g.strokeStyle = gr; g.lineWidth = 14; g.beginPath(); g.arc(0, 0, w * 0.4, a0, a0 + 1.6); g.stroke(); } g.strokeStyle = "rgba(255,160,220,0.35)"; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, w * 0.43, 0, 7); g.stroke(); });
function makeRing(parent, r) { const m = mesh(new THREE.PlaneGeometry(r * 2.3, r * 2.3), new THREE.MeshBasicMaterial({ map: RING_TEX, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), false, false); m.rotation.x = -PI / 2; parent.add(m); return m; }
const DROP_TEX = canvasTex(64, 64, (g) => { g.fillStyle = "#8fd8ff"; g.strokeStyle = "#1a3a5a"; g.lineWidth = 4; g.beginPath(); g.moveTo(32, 6); g.quadraticCurveTo(52, 34, 46, 44); g.arc(32, 42, 14, 0.2, PI - 0.2); g.quadraticCurveTo(12, 34, 32, 6); g.fill(); g.stroke(); g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(26, 38, 4, 7, 0.3, 0, 7); g.fill(); });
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
const ringA = makeRing(mach, 0.46); ringA.position.y = 1.07;
// hook prop: the giant sugar sack
const sack = new THREE.Group(); setA.add(sack);
{ const s = mesh(new THREE.SphereGeometry(0.28, 20, 16), MAT.burlap); s.scale.set(0.9, 1.15, 0.7); sack.add(s); withOutline(s, 0.005);
  const tie = cyl(0.07, 0.1, 0.12, MAT.burlap, 0, 0.36, 0, sack, 12);
  const lb = makeBoard(0.3, 0.16, (g, w, h) => { g.fillStyle = "#fff8e8"; g.fillRect(0, 0, w, h); signText(g, "SUGAR", w / 2, h / 2 + 4, h * 0.55, "#e8303a", null); }, { frame: false, glow: 0.6, parent: sack }); lb.position.set(0, 0, 0.2); }
// Wharton's cloud on a cone, a mug of coffee? no: the nurse's clipboard
const whCloud = makeCloud(setA, 0.13, true, 7);
const tooth = makeTooth(setA, 1.0); tooth.position.set(-0.45, 1.78, BACK + 0.16);
const sugarFx = makePuffs(16, TEX.glowWhite, 0xffffff, THREE.AdditiveBlending); adopt(sugarFx, setA);
const pinkSmoke = makePuffs(22, TEX.smoke, 0xff9ac8); adopt(pinkSmoke, setA);
const pinkSmoke2 = makePuffs(22, TEX.smoke, 0xffb8dc); adopt(pinkSmoke2, setA);
const sweat = makePuffs(12, DROP_TEX, 0xffffff); adopt(sweat, setA);
const sweatR = makePuffs(8, DROP_TEX, 0xffffff); adopt(sweatR, setA);
const meltSign = signBoard(setA, 1.0, 0.34, "MELTS! ✨", "#ff4a98", 0.56); meltSign.visible = false;
const steam = makePuffs(12, TEX.smoke, 0xffffff); adopt(steam, setA);
const sparkA = makePuffs(16, TEX.glowWhite, 0xffe08a, THREE.AdditiveBlending); adopt(sparkA, setA);
const pinkSpark = makePuffs(18, TEX.glowWhite, 0xff8ac8, THREE.AdditiveBlending); adopt(pinkSpark, setA);
const motes = makePuffs(14, TEX.glowWhite, 0xfff4d0, THREE.AdditiveBlending); adopt(motes, setA);
{ const beam = mesh(new THREE.PlaneGeometry(1.6, 3.2), new THREE.MeshBasicMaterial({ map: TEX.glowWarm, color: 0xfff0c0, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }), false, false);
  beam.position.set((WX0 + WX1) / 2 - 0.4, 1.1, BACK + 1.3); beam.rotation.set(-0.5, -0.3, -0.4); setA.add(beam); setA.userData.beam = beam; }
const winGlow = glowSprite(0xfff0c8, 2.2, TEX.glowWarm, setA); winGlow.position.set((WX0 + WX1) / 2, (WY0 + WY1) / 2, BACK + 0.2);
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
  } else if (s.startsWith("r")) {   // odometer: each digit rolls into the next
    const v = +s.slice(1); signText(g, "BOXES SOLD", w / 2, h * 0.17, h * 0.1, "#ffe08a", null);
    const cw = w * 0.115, chh = h * 0.36, cy = h * 0.55, slots = [4, 3, "c", 2, 1, 0]; const x0 = w / 2 - (slots.length * cw) / 2;
    slots.forEach((d, i) => { const x = x0 + i * cw;
      if (d === "c") { signText(g, ",", x + cw / 2, cy + chh * 0.25, chh * 0.7, "#ff8ac8", null); return; }
      g.fillStyle = "#14201c"; g.beginPath(); g.roundRect(x + 4, cy - chh / 2, cw - 8, chh, 12); g.fill();
      const p10 = 10 ** d, xx = v / p10, dig = Math.floor(xx) % 10, fr = xx - Math.floor(xx);
      const roll = d === 0 ? fr : clamp((fr * p10 - (p10 - 1)), 0, 1);
      g.save(); g.beginPath(); g.rect(x + 4, cy - chh / 2, cw - 8, chh); g.clip();
      signText(g, String(dig), x + cw / 2, cy + chh * 0.12 - roll * chh, chh * 0.78, "#ff8ac8", null);
      signText(g, String((dig + 1) % 10), x + cw / 2, cy + chh * 0.12 + (1 - roll) * chh, chh * 0.78, "#ff8ac8", null);
      g.restore(); g.strokeStyle = "#ffc83a"; g.lineWidth = 4; g.strokeRect(x + 4, cy - chh / 2, cw - 8, chh); });
    signText(g, "💰💰💰", w / 2, h * 0.88, h * 0.1, "#ffffff", null);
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
const ringB = makeRing(machB, 0.46); ringB.position.y = 0.79;
const bigCloud = makeCloud(setB, 0.3, true, 5);
const soda = new THREE.Group(); setB.add(soda);
{ const c = cyl(0.11, 0.11, 0.34, M.std(0xe8303a, { roughness: 0.25, metalness: 0.5 }), 0, 0.17, 0, soda, 24); withOutline(c, 0.004); cyl(0.1, 0.11, 0.02, MAT.steel, 0, 0.35, 0, soda, 24);
  const lb = makeBoard(0.2, 0.14, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); signText(g, "SODA", w / 2, h / 2 + 4, h * 0.5, "#e8303a", null); }, { frame: false, glow: 0.6, parent: soda }); lb.position.set(0, 0.17, 0.08); }
const toothB = makeTooth(setB, 1.2);
const jaw = new THREE.Group(); setB.add(jaw);
const jawStretch = mesh(new THREE.CylinderGeometry(0.075, 0.1, 1, 28, 1, true), M.std(0x6a0a22, { roughness: 0.6, emissive: 0x3a0010, emissiveIntensity: 0.5, side: THREE.DoubleSide })); setB.add(jawStretch);
const jawLips = []; for (const sx of [-1, 1]) { const l = mesh(new THREE.CylinderGeometry(0.038, 0.045, 1, 12), M.std(0xff8aa0, { roughness: 0.45 })); withOutline(l, 0.004); setB.add(l); jawLips.push(l); }
{ const chin = mesh(new THREE.SphereGeometry(0.2, 28, 14, 0, PI * 2, PI / 2, PI / 2), M.std(0xfffaf4, { roughness: 0.5, emissive: 0xfffaf4, emissiveIntensity: 0.08 })); chin.scale.set(1.05, 0.7, 0.85); jaw.add(chin); withOutline(chin, 0.008);
  const lip = mesh(new THREE.TorusGeometry(0.15, 0.03, 10, 28, PI), M.std(0xff7a92, { roughness: 0.5 })); lip.rotation.set(-PI / 2, 0, PI); lip.position.y = 0.005; jaw.add(lip);
  for (let k = 0; k < 6; k++) box(0.04, 0.05, 0.03, MAT.white, -0.1 + k * 0.04, 0.03, 0.1 - 0.012 * Math.abs(k - 2.5), jaw);
  const tongue = mesh(new THREE.SphereGeometry(0.1, 16, 10), M.std(0xff5a7a, { roughness: 0.45 })); tongue.scale.set(1, 0.32, 1.7); tongue.position.set(0, 0.02, 0.12); jaw.add(tongue); jaw.userData.tongue = tongue; }
const ticketSign = signBoard(setB, 0.9, 0.24, "IT'LL FLOP! 👎", "#d8241a", 0.5);
const nameSign = makeBoard(1.5, 0.52, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = "#8a4ac8"; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 30); g.fill(); g.lineWidth = 8; g.strokeStyle = "#ffffff"; g.stroke();
  signText(g, "\"COTTON CANDY\"", w / 2, h * 0.4, h * 0.3, "#ffffff", null); signText(g, "Dr. Josef Lascaux · 1921", w / 2, h * 0.76, h * 0.17, "#ffe0ff", null); }, { frame: false, glow: 0.9, parent: setB, transparent: true });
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

// ================================================================== TAKE C: macro cutaway inside the spinner head
const setC = new THREE.Group(); scene.add(setC);
const drum = new THREE.Group(); setC.add(drum);
const HOLES = 16, DR = 1.0;
const threads = [];
{
  const wall = mesh(new THREE.CylinderGeometry(DR, DR, 0.9, 72, 1, true), M.std(0xd8a840, { roughness: 0.28, metalness: 0.85 })); drum.add(wall); withOutline(wall, 0.01);
  const innerGlow = mesh(new THREE.CylinderGeometry(DR * 0.96, DR * 0.96, 0.88, 64, 1, true), new THREE.MeshBasicMaterial({ color: 0xff9a6a, side: THREE.BackSide })); drum.add(innerGlow);
  for (const y of [0.45, -0.45]) { const r = mesh(new THREE.TorusGeometry(DR, 0.05, 10, 72), MAT.brass); r.rotation.x = PI / 2; r.position.y = y; drum.add(r); }
  const cap = cyl(DR, DR, 0.04, M.std(0xb88a30, { roughness: 0.3, metalness: 0.85 }), 0, 0.47, 0, drum, 72);
  const molten = mesh(new THREE.SphereGeometry(0.55, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffb070 })); molten.scale.y = 0.5; molten.position.y = -0.2; drum.add(molten);
  glowSprite(0xff9a5a, 2.6, TEX.glowWarm, drum).position.set(0, 0, 0);
  const rn = mulberry(77);
  for (let k = 0; k < HOLES; k++) {
    const a = k * 2 * PI / HOLES, n = V(Math.sin(a), 0, Math.cos(a));
    const rim = mesh(new THREE.TorusGeometry(0.06, 0.016, 8, 20), M.std(0x5a3a10, { roughness: 0.4, metalness: 0.7 })); rim.position.copy(n.clone().multiplyScalar(DR + 0.004)); rim.lookAt(n.clone().multiplyScalar(3)); drum.add(rim);
    const hole = mesh(new THREE.CircleGeometry(0.058, 20), new THREE.MeshBasicMaterial({ color: 0xffc890 })); hole.position.copy(n.clone().multiplyScalar(DR + 0.006)); hole.lookAt(n.clone().multiplyScalar(3)); drum.add(hole);
    for (let j = 0; j < 3; j++) {   // threads trail behind the spin as they fly out and cool
      const jy = (rn() - 0.5) * 0.08, ja = (rn() - 0.5) * 0.08, pts = [];
      for (let i = 0; i <= 14; i++) { const u = i / 14, rr = DR + u * 2.6, an = a + ja - u * (0.9 + rn() * 0.1); pts.push(V(Math.sin(an) * rr, jy - 0.35 * u * u + 0.05 * Math.sin(u * 9 + k), Math.cos(an) * rr)); }
      const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 70, 0.0055, 4, false);
      const m = mesh(geo, j === 1 ? FIL_MAT2 : FIL_MAT, false, false); drum.add(m); threads.push({ m, k, j, n: geo.index.count });
    }
  }
}
const hairStrand = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-2.2, 0.9, 2.0), V(-0.6, 0.6, 2.2), V(0.8, 0.45, 2.1), V(2.4, 0.2, 1.7)]), 60, 0.07, 10, false), M.std(0x6a3a1a, { roughness: 0.6 })); drum.add(hairStrand); withOutline(hairStrand, 0.01);
const dustC = makePuffs(26, TEX.glowWhite, 0xffc8e8, THREE.AdditiveBlending); adopt(dustC, setC);
const glowC = makePuffs(10, TEX.glowWarm, 0xff8ac8, THREE.AdditiveBlending); adopt(glowC, setC);
{ const l = new THREE.PointLight(0xffa070, 6, 6, 1.5); l.position.set(0, 0, 0); drum.add(l); const l2 = new THREE.PointLight(0xff6ad0, 3, 9, 1.2); l2.position.set(1.5, 1.5, 3.5); setC.add(l2);
  const l3 = new THREE.PointLight(0xff3ac8, 16, 12, 1.2); l3.position.set(-3.2, 1.6, -2.2); setC.add(l3); const l4 = new THREE.PointLight(0x3ad8ff, 12, 12, 1.2); l4.position.set(3.0, -0.8, -2.4); setC.add(l4); }
const FRES = (col, p = 2.4, k = 1.6) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color(col) }, k: { value: k } },
  vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: `uniform vec3 col; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), ${p.toFixed(1)}); gl_FragColor = vec4(col * f * k, f); }` });
const rimShell = mesh(new THREE.CylinderGeometry(DR * 1.015, DR * 1.015, 0.92, 72, 1, true), FRES(0xff6ad8, 2.2, 2.2), false, false); drum.add(rimShell);
for (const y of [0.45, -0.45]) { const r = mesh(new THREE.TorusGeometry(DR, 0.062, 10, 72), FRES(0x7ae8ff, 1.6, 2.0), false, false); r.rotation.x = PI / 2; r.position.y = y; drum.add(r); }
const beads = [];
{ const rn = mulberry(31); for (let i = 0; i < 70; i++) { const th = threads[(i * 7) % threads.length]; const s = glowSprite(i % 3 ? 0xffd0ec : 0xfff4c8, 0.07 + rn() * 0.05, TEX.glowWhite, drum); beads.push({ s, th, o: rn(), v: 0.9 + rn() * 0.8 }); } }
for (const th of threads) th.curve = th.m.geometry.parameters.path;

// flying coins and dollar bills for the sales counter
const BILL_TEX = canvasTex(128, 64, (g, w, h) => { g.fillStyle = "#7ad87a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#2a7a3a"; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); signText(g, "$", w / 2, h / 2 + 3, h * 0.7, "#1e5a2a", null); });
const loot = [];
{ const coinG = new THREE.CylinderGeometry(0.06, 0.06, 0.014, 20), billG = new THREE.PlaneGeometry(0.2, 0.1), billM = new THREE.MeshStandardMaterial({ map: BILL_TEX, roughness: 0.8, side: THREE.DoubleSide }); const rn = mulberry(9);
  for (let k = 0; k < 30; k++) { const coin = k % 3 !== 2; const m = mesh(coin ? coinG : billG, coin ? MAT.gold : billM); setB.add(m); m.visible = false; loot.push({ m, a: rn(), b: rn(), c: rn(), w: k % 3 }); } }
// ================================================================== people
const hero = makeStick({ shirt: 0xfafcff, collar: true, bowtie: 0x2b8eff, buttons: 0x9a9a9a, hat: "quiff", hatColor: 0x8a4a22, shoes: 0x2b8eff, faceBase: { browCol: "#6a3a1a", browW: 13, mustache: true, cute: true }, cute: true });
addMirror(hero);
const nurse = makeStick({ shirt: 0x4a7ad8, dress: 0x4a7ad8, apron: 0xffffff, hat: "bonnet", hatColor: 0xffffff, shoes: 0xffffff, faceBase: { browCol: "#3a2418", browW: 12, cute: true, eyeTint: "rgba(40,90,160,0.9)" }, cute: true });
{ const c1 = box(0.1, 0.03, 0.02, MAT.red, 0, 0.42, HEAD_R + 0.06, nurse.headG); const c2 = box(0.03, 0.1, 0.02, MAT.red, 0, 0.42, HEAD_R + 0.06, nurse.headG); }
const rival = makeStick({ shirt: 0xfff4e0, vest: 0xff5a8a, apron: 0xffffff, collar: true, bowtie: 0xffc83a, hat: "top", hatColor: 0xf5c400, shoes: 0x3a2418, faceBase: { browCol: "#2a1a10", browW: 15, mustache: true, cute: true }, cute: true });
const wharton = makeStick({ shirt: 0xfff4e0, vest: 0x5ac87a, collar: true, bowtie: 0xffc83a, hat: "bowler", hatColor: 0x2a4a2a, shoes: 0x6a3a1a, faceBase: { browCol: "#5a3a1a", browW: 12, cute: true }, cute: true });
const lascaux = makeStick({ shirt: 0xfafcff, vest: 0x8a4ac8, collar: true, bowtie: 0xff6a8a, hat: "tufts", hatColor: 0xd8d8e0, shoes: 0x6a3ab0, faceBase: { browCol: "#b8b8c4", browW: 17, mustache: true, cute: true, oneBrow: true }, cute: true });
lascaux.root.scale.setScalar(0.93);
{ const wire = M.std(0xd8a840, { roughness: 0.25, metalness: 0.9 }), glass = new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0, clearcoat: 1 });
  for (const sx of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(0.085, 0.011, 8, 28), wire); r.position.set(sx * 0.11, 0.03, 0.385); r.rotation.y = sx * 0.3; lascaux.headG.add(r);
    const gl = mesh(new THREE.CircleGeometry(0.082, 24), glass, false, false); gl.position.copy(r.position).add(V(0, 0, 0.003)); gl.rotation.y = r.rotation.y; lascaux.headG.add(gl);
    const arm = box(0.012, 0.012, 0.36, wire, sx * 0.385, 0.05, 0.17, lascaux.headG); arm.rotation.y = sx * -0.06; }
  const br = mesh(new THREE.TorusGeometry(0.03, 0.009, 6, 12, PI), wire); br.position.set(0, 0.055, 0.405); lascaux.headG.add(br); }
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
const RIV_A = V(SHOP.x - 0.2, 0, SHOP.z + 1.5);
const WHA_A = V(MACH.x + 1.15, 0, MACH.z - 0.2);
const HERO_B = V(BOOTH.x - 0.05, 0, BOOTH.z - 0.55);
const WHA_B = V(BOOTH.x - 0.75, 0, BOOTH.z - 0.55);
const RIV_B = V(-3.15, 0, -0.45);
const LAS_B = V(BOOTH.x + 1.05, 0, BOOTH.z - 0.32);
// the line: from the booth front, out to the right, around the side of the pavilion
const QUEUE = (() => { const pts = [V(0.25, 0, -0.55), V(1.2, 0, -0.2), V(2.4, 0, -0.5), V(3.3, 0, -1.6), V(3.6, 0, -3.2), V(3.4, 0, -4.8), V(4.6, 0, -6.2), V(6.2, 0, -7.0), V(7.6, 0, -7.4), V(8.4, 0, -8.6), V(8.6, 0, -10.2)]; const curve = new THREE.CatmullRomCurve3(pts); return curve.getSpacedPoints(CROWD_N - 1); })();


// sunglasses that snap on at the end, and two rim lights for the twist
const shades = new THREE.Group(); hero.headG.add(shades); shades.visible = false;
{ const frameM = new THREE.MeshPhysicalMaterial({ color: 0x0c0c10, roughness: 0.18, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 });
  const lensM = new THREE.MeshPhysicalMaterial({ color: 0x141428, roughness: 0.02, metalness: 0.6, clearcoat: 1, emissive: 0x2a0a3a, emissiveIntensity: 0.35 });
  const shape = (wt, wb, h, r) => { const s = new THREE.Shape(), x0 = -wt / 2, x1 = wt / 2, b0 = -wb / 2, b1 = wb / 2, y0 = -h / 2, y1 = h / 2;
    s.moveTo(x0 + r, y1); s.lineTo(x1 - r, y1); s.quadraticCurveTo(x1, y1, x1, y1 - r); s.lineTo(b1, y0 + r); s.quadraticCurveTo(b1, y0, b1 - r, y0); s.lineTo(b0 + r, y0); s.quadraticCurveTo(b0, y0, b0, y0 + r); s.lineTo(x0, y1 - r); s.quadraticCurveTo(x0, y1, x0 + r, y1); return s; };
  const rimG = new THREE.ExtrudeGeometry(shape(0.23, 0.19, 0.14, 0.035), { depth: 0.02, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 6 });
  const lensG = new THREE.ExtrudeGeometry(shape(0.195, 0.16, 0.11, 0.03), { depth: 0.008, bevelEnabled: false, curveSegments: 6 });
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.118, 0.035, 0.372); piv.rotation.set(-0.06, sx * 0.34, sx * -0.04); shades.add(piv);
    const rim = mesh(rimG, frameM); rim.position.z = -0.006; piv.add(rim); withOutline(rim, 0.006);
    const ln = mesh(lensG, lensM); ln.position.z = 0.017; piv.add(ln);
    const hinge = box(0.05, 0.035, 0.03, frameM, sx * 0.12, 0.035, 0.0, piv); hinge.rotation.y = sx * 0.5;
    const arm = box(0.018, 0.026, 0.38, frameM, sx * 0.392, 0.05, 0.16, shades); arm.rotation.y = sx * -0.05; withOutline(arm, 0.004); }
  const bridge = mesh(new THREE.TorusGeometry(0.03, 0.012, 8, 14, PI), frameM); bridge.position.set(0, 0.062, 0.404); shades.add(bridge);
  const gl = glowSprite(0xffffff, 0.16, TEX.glowWhite, shades); gl.position.set(-0.15, 0.06, 0.43); shades.userData.glint = gl;
  const streak = mesh(new THREE.PlaneGeometry(0.03, 0.15), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), false, false);
  streak.position.set(-0.12, 0.035, 0.425); streak.rotation.z = -0.6; shades.add(streak); shades.userData.streak = streak; }
const rimL = new THREE.DirectionalLight(0xff5ad8, 0), rimR = new THREE.DirectionalLight(0x5ad8ff, 0);
rimL.position.set(BOOTH.x - 2.5, 3.2, BOOTH.z - 4.5); rimR.position.set(BOOTH.x + 2.5, 3.2, BOOTH.z - 4.5);
for (const l of [rimL, rimR]) { l.target.position.set(BOOTH.x, 1.7, BOOTH.z - 0.5); setB.add(l, l.target); }

// ================================================================== story times
const L = (n) => LS(n);
const tSugar1 = wt("sugar", 1), tDown1 = wt("down", 1);
const tCandy2 = wt("candy", 2), tInvented2 = wt("invented", 2), tDentist2 = wt("dentist", 2);
const tScream = wt("screaming", 3), tMachine3 = wt("machine", 3), tPatients3 = wt("patients", 3);
const tNash = wt("nashville", 4), t1897 = wt("1897", 4), tNurse = wt("nurse", 4), tGrabs = wt("grabs", 4), tRotten = wt("rotten", 4), tMore = wt("more", 4);
const tLook5 = wt("look", 5), tTrust = wt("trust", 5), tSpin5 = wt("spin", 5);
const tSmoke = wt("smoke", 6), tRun = wt("run", 6);
const tLaughs = wt("laughs", 7), tWho = wt("who", 7), tAir = wt("air", 7);
const tFaster1 = wt("faster", 8), tFaster2 = wt("faster", 8, "start", 1);
const tGrabs9 = wt("grabs", 9), tTastes = wt("tastes", 9);
const tMelts10 = wt("melts", 10);
const t1904 = wt("1904", 11), tFair11 = wt("fair", 11), tFloss = wt("floss", 11);
const tCents = wt("cents", 12), tHalf = wt("half", 12), tTicket = wt("ticket", 12);
const tEveryone = wt("everyone", 13), tFlop = wt("flop", 13);
const tLine = wt("line", 14), tGrows = wt("grows", 14), tBuilding = wt("building", 14);
const tSixty = wt("sixtyeight", 15), tJaw = wt("jaw", 15), tFloor = wt("floor", 15);
const tMelts16 = wt("melts", 16), tFlings = wt("flings", 16), tHoles = wt("holes", 16), tThreads = wt("threads", 16), tThinner = wt("thinner", 16), tHair = wt("hair", 16);
const tSoda = wt("soda", 17);
const tAnother = wt("another", 19), tDentist19 = wt("dentist", 19);
const tDentists20 = wt("dentists", 20), tFixed = wt("fixed", 20), tRotted = wt("rotted", 20);
const tPut21 = wt("put", 21), tAsk = wt("ask", 21), tInvented21 = wt("invented", 21);
const tSub = wt("subscribe", 22) + 0.1;
const tCut = L(11) - 0.12;
const tC0 = L(16) - 0.2, tC1 = L(17) - 0.05;              // the macro cutaway
const tFz0 = tFixed - 0.03, tFz1 = tRotted + 0.3;          // the freeze-zoom on the irony
const COUNT_T = 1.7;                                       // seconds for the counter to roll to 68,655
const tOut = wt("out", 22), tEndFz = tOut + 0.1;           // the final freeze-zoom + sub drop
const tWhipR = tSixty + COUNT_T + 0.2;                     // whip from the counter to the candy maker
// 0.15 s whip-pans on topic shifts: [time, direction]; post() smears the frame along the move
const WHIPS = [[tDentist2 - 0.145, 0, -1], [L(4) - 0.02, 1], [tNurse - 0.05, -1], [L(8) + 0.3, -1], [tWhipR + 0.075, 1], [L(17) + 0.02, -1], [L(21) - 0.05, 1]];

// ================================================================== cameras
// Framing rule: faces sit in the top third (subject placed 0.15 x distance above the aim point), at least 2.2 away,
// so heads, hats and chins never touch an edge, and the fact pill + captions below never cover a face.
const KS = (t, subj, D, az, el, fov = 44, frac = 0.15) => ({ t, c: FR(subj.clone().add(V(0, -frac * D, 0)), D, az, el, fov) });
const KF = (t, headP, D, az, el, fov = 44) => KS(t, headP, Math.max(2.8, D * 1.12), az, el, fov, 0.11);
const KR = (t, pos, look, fov = 46) => ({ t, c: cam(pos, look, fov) });
function rig(keys) { keys.sort((a, b) => a.t - b.t); for (let i = 1; i < keys.length; i++) if (keys[i].t < keys[i - 1].t + 0.02) keys[i].t = keys[i - 1].t + 0.02; return makeRig(keys); }
const HY = 1.95;                                            // head centre of a standing cute character
const HHA = head(HERO_A, HY), NHA = head(NURSE_A, HY), RHA = head(RIV_A, HY + 0.2), WHA = head(WHA_A, HY);
const HHB = head(HERO_B, HY), RHB = head(RIV_B, HY + 0.2), LHB = head(LAS_B, HY);
const BOWL = MACH.clone().add(V(0, 1.05, 0));
const WIN_C = V((WX0 + WX1) / 2 + 0.05, 1.75, BACK);
const mid = (a, b, u = 0.5) => a.clone().lerp(b, u);
const takeA = rig([
  // hook: whip-zoom from wide onto the sack slam, framed wide enough for his whole head, hair and mirror
  KR(-0.25, BOWL.clone().add(V(2.8, 2.7, 3.9)), BOWL.clone().add(V(0, 0.55, -0.3)), 60),
  KR(0.2, BOWL.clone().add(V(0.3, 1.55, 4.0)), BOWL.clone().add(V(0.02, 0.6, -0.5)), 46),
  KR(tDown1 + 0.1, BOWL.clone().add(V(0.18, 1.5, 3.65)), BOWL.clone().add(V(0.02, 0.62, -0.5)), 46),
  // dolly push-in down into the spinning bowl, then a rack up to the dentist
  KR(tCandy2, BOWL.clone().add(V(0.05, 1.15, 1.75)), BOWL.clone().add(V(0, 0.05, 0)), 42),
  KR(tDentist2 - 0.22, BOWL.clone().add(V(0.02, 0.9, 1.2)), BOWL.clone().add(V(0, 0, 0)), 40),
  KF(tDentist2 - 0.07, HHA, 3.4, 6, 7), KF(L(3) - 0.05, HHA, 3.1, 2, 7, 44),
  KS(L(3) + 0.25, tg(MACH.x + 0.1, 1.7, MACH.z - 0.4), 4.8, 10, 8, 46), KS(tMachine3 + 0.1, tg(MACH.x, 1.7, MACH.z - 0.4), 4.3, 4, 6, 46),
  KF(tPatients3 - 0.1, tg(BENCH.x, 1.66, BENCH.z + 0.1), 3.6, 26, 4), KF(L(4) - 0.1, tg(BENCH.x + 0.3, 1.66, BENCH.z + 0.1), 3.8, 30, 4),
  // whip to the calendar, a slow push, then whip to the nurse storming in
  KS(L(4) + 0.06, CAL.clone().add(V(0.05, 0.05, 0)), 2.9, -30, 2, 44, 0.05), KS(tNurse - 0.12, CAL.clone().add(V(0.05, 0.05, 0)), 2.55, -22, 2, 44, 0.05),
  KF(tNurse + 0.03, mid(HHA, NHA), 4.6, 8, 4), KF(tGrabs, mid(HHA, NHA), 4.3, 4, 4), KF(tRotten, mid(HHA, NHA), 4.0, -6, 4), KF(tMore + 0.2, mid(HHA, NHA), 3.7, -8, 4),
  KF(tLook5, HHA, 2.6, -8, 10, 42), KF(tSpin5 + 0.2, HHA, 2.3, -4, 8, 40),
  KS(L(6) + 0.1, tg(MACH.x - 0.8, 1.6, MACH.z - 0.8), 6.4, 14, 8, 48), KS(tRun + 0.1, tg(MACH.x - 1.0, 1.5, MACH.z - 0.6), 6.8, 18, 8, 48),
  // across the street, through the window: the smug candy maker, out from under his awning, then the shock of his life
  KR(L(7) + 0.05, V(WIN_C.x - 0.6, 1.85, 1.2), V(WIN_C.x, 1.75, BACK - 1)),
  KR(tLaughs - 0.25, V(WIN_C.x - 0.05, 1.85, BACK - 0.4), RHA.clone().add(V(0, -0.5, 0)), 44),
  KF(tLaughs + 0.2, RHA, 4.0, 0, 2), KF(tWho, RHA, 3.6, -4, 2), KF(tAir + 0.1, RHA, 3.3, -2, 2, 42), KF(L(8) + 0.22, RHA, 3.1, 0, 2, 42),
  // 0.15 s whip back to the office, landing on a dolly push into the spinning bowl
  KR(L(8) + 0.38, BOWL.clone().add(V(0.35, 1.5, 3.6)), BOWL.clone().add(V(0.05, 0.62, -0.5)), 46),
  KR(tFaster1, BOWL.clone().add(V(0.2, 1.42, 3.1)), BOWL.clone().add(V(0.04, 0.68, -0.48)), 46),
  KR(tFaster2 + 0.3, BOWL.clone().add(V(0.1, 1.38, 2.75)), BOWL.clone().add(V(0.03, 0.72, -0.46)), 46),
  KF(L(9) + 0.2, mid(HHA, WHA, 0.55), 3.8, 6, 6), KF(tTastes, WHA, 2.8, -10, 4, 42), KF(tMelts10, WHA, 2.5, -18, 4, 40), KF(L(11) + 0.3, WHA, 2.3, -20, 4, 40),
]);
const BC = tg(BOOTH.x, 1.9, BOOTH.z);
const takeB = rig([
  // 1904: a fast orbit around the booth that settles into a slow parallax drift past the FAIRY FLOSS sign
  KS(L(11) - 0.2, BC, 5.2, -80, 18, 50), KS(L(11) + 0.35, BC, 4.8, -50, 13, 48), KS(tFair11, BC, 4.6, -22, 9, 46),
  KS(tFloss + 0.1, tg(BOOTH.x, 2.85, BOOTH.z + 0.3), 4.4, -6, 3, 44), KS(L(12) - 0.05, tg(BOOTH.x, 2.85, BOOTH.z + 0.3), 4.2, 8, 3, 44),
  KS(L(12) + 0.1, EASEL.clone().add(V(0, 0.3, 0)), 3.5, 32, 3), KS(tTicket, EASEL.clone().add(V(0, 0.3, 0)), 3.1, 14, 2),
  KF(L(13), RHB, 3.1, -10, 4), KF(tFlop + 0.2, RHB, 2.6, -8, 4),
  KS(tLine, tg(1.2, 1.7, -1.0), 5.4, 14, 8, 46), KS(tGrows, tg(2.2, 1.6, -2.5), 8.4, 26, 16, 48), KS(tBuilding, tg(3.2, 1.3, -4.5), 13, 30, 30, 50),
  // the counter (rack focus from the flying coins to the board), then a 0.15 s whip to the candy maker
  KS(tSixty, EASEL, 3.6, 24, 2, 46), KS(tWhipR, EASEL, 3.15, 16, 2, 46),
  KF(tWhipR + 0.15, RHB, 3.5, -10, 6), KF(tJaw - 0.05, RHB, 3.15, -6, 6),
  KS(tFloor + 0.05, tg(RIV_B.x, 1.15, RIV_B.z), 4.7, -8, 10, 46, 0), KS(L(16), tg(RIV_B.x, 1.1, RIV_B.z), 4.4, -2, 10, 46, 0),
  // back from the macro shot: one giant cloud vs a can of soda
  KF(L(17) + 0.05, HHB, 3.1, 4, 6), KF(tSoda + 0.1, HHB, 2.8, 2, 6),
  KF(L(18), HHB, 2.9, 0, 4, 42), KF(L(19) - 0.1, HHB, 2.7, 0, 4, 42),
  KF(tAnother, mid(HHB, LHB), 4.3, 6, 4), KF(tDentist19 + 0.2, mid(HHB, LHB), 4.0, 2, 4), KF(tFz0, mid(HHB, LHB), 3.8, 0, 6), KF(tFz1 + 0.2, mid(HHB, LHB), 3.7, -2, 6),
  KF(L(21) + 0.1, HHB, 3.0, -6, 4, 42), KF(tAsk, HHB, 2.75, -2, 4, 42), KF(tInvented21 + 0.3, HHB, 2.7, 0, 4, 42),
  KF(L(22) - 0.25, HHB, 3.1, 0, 10), KF(tSub, HHB, 3.3, 0, 12, 46), KF(DUR + 0.5, HHB, 3.6, 0, 12, 47),
]);
// macro cutaway: keys in the drum's own frame (the camera rides with the spin, so the world sweeps past)
const takeC = rig([
  KR(tC0 - 0.05, V(0, 1.9, 4.6), V(0, 0, 0), 46), KR(tMelts16, V(0.6, 1.0, 3.5), V(0, 0.05, 0), 46),
  KR(tFlings, V(0.15, 0.32, 2.2), V(0, 0, DR), 44), KR(tHoles, V(0.02, 0.01, 1.24), V(0, 0, 0.9), 40),
  KR(tHoles + 0.3, V(0, 0, 0.7), V(0, 0, 0), 40), KR(tThreads + 0.05, V(0.95, 0.5, 2.7), V(0.2, -0.1, 1.45), 44),
  KR(tHair, V(1.3, 0.9, 3.7), V(0.1, -0.15, 1.5), 46), KR(tC1 + 0.2, V(1.6, 1.2, 4.4), V(0, -0.2, 1.4), 48),
]);
const moodA = moodTrack([[0, "office97"], [L(7) - 0.1, "office97"], [L(7) + 0.5, "street97"], [L(8) + 0.27, "street97"], [L(8) + 0.37, "office97"], [DUR + 1, "office97"]]);
const moodB = moodTrack([[0, "fair04"], [L(18) - 0.2, "fair04"], [L(18) + 0.3, "fairDim"], [L(21), "fairDim"], [L(21) + 0.5, "fair04"], [DUR + 1, "fair04"]]);

function hideAll() { ALL.forEach((c) => { c.root.visible = false; c.headG.scale.setScalar(1.1); }); }
// narration energy -> squash-and-stretch on a head (k 0..1)
const squash = (ch, k) => ch.headG.scale.set(1.1 * (1 - 0.05 * k), 1.1 * (1 + 0.08 * k), 1.1 * (1 - 0.03 * k));
let CAMSEG = "A";

// ================================================================== take A frame
function frameA(t) {
  CAMSEG = "A"; hideAll(); shades.visible = false;
  [sugarFx, pinkSmoke, pinkSmoke2, steam, sparkA, pinkSpark, motes, sweat, sweatR].forEach(hide);
  meltSign.visible = false;
  { const outside = t > L(7) + 0.2 && t < L(8) + 0.33; winGlow.visible = setA.userData.beam.visible = !outside; }
  const speed = t < L(8) ? 1 : 1 + 1.5 * sstep(tFaster1 - 0.2, tFaster2 + 0.3, t);
  const ang = t * 9 * speed;
  spinHead.rotation.y = ang * 2; flywheel.rotation.x = -ang; ringA.rotation.z = ang * 0.6; ringA.scale.setScalar(1 + 0.06 * Math.sin(t * 11));
  // the machine rattles harder once the nurse is yelling and when he goes faster
  const vib = (t > L(3) - 0.2 ? 0.016 : 0.008) * speed;
  mach.position.set(MACH.x + vib * Math.sin(t * 61), 0, MACH.z + vib * Math.cos(t * 53)); mach.rotation.z = vib * 0.8 * Math.sin(t * 47);
  bowlCloud.scale.setScalar((0.5 + 0.55 * sstep(L(2), L(6), t)) * (1 + 0.04 * Math.sin(t * 7))); spinCloud(bowlCloud, t * speed, 2);
  machLight.intensity = 1.4 + 0.5 * Math.sin(t * 13);
  burst(steam, t, -1, MACH.clone().add(V(-0.38, 1.3, -0.2)), { life: 1.2, spread: 0.12, rise: 0.6, size: 0.12, op: 0.35, stagger: 0.12 });
  loopBurst(pinkSpark, t, -1, 1.6, BOWL.clone().add(V(0, 0.05, 0)), { life: 0.9, spread: 0.5, rise: 0.3, size: 0.04, op: 0.9, stagger: 0.7 });
  // dense sweet smoke rolling out of the bowl from the screaming line through the patients' escape
  if (t > L(3) && t < L(8) + 0.5) { const big = t > L(6) - 0.2 ? 1.5 : 1;
    loopBurst(pinkSmoke, t, L(3), 2.2, BOWL.clone().add(V(0, 0.15, 0)), { life: 1.7, spread: 0.9 * big, rise: 0.9 * big, size: 0.32 * big, op: 0.5, stagger: 0.5 });
    loopBurst(pinkSmoke2, t, L(3) + 1.1, 2.2, BOWL.clone().add(V(0.1, 0.1, 0.1)), { life: 1.7, spread: 0.8 * big, rise: 1.0 * big, size: 0.3 * big, op: 0.45, stagger: 0.5 }); }
  loopBurst(motes, t, -5, 6, WIN_C.clone().add(V(-0.4, -0.6, 1.2)), { life: 6, spread: 1.4, rise: 0.15, size: 0.025, op: 0.6, stagger: 0.37 });

  // ------------------------------------------------ hero (behind the machine)
  const yank = t > tGrabs - 0.05 && t < L(5);
  const tug = yank ? Math.sin((t - tGrabs) * 17) : 0;
  poseAt(hero, HERO_A.clone().add(V(-0.07 * Math.max(0, tug), 0, 0)), 0);
  const handle = mach.localToWorld(V(FLY.x + 0.09, FLY.y + 0.18 * Math.sin(ang), FLY.z + 0.18 * Math.cos(ang)));
  let rh = toL(hero, handle), lh = [-0.25, 1.0, 0.3], f = { eyes: "dot", mouth: "smile", brow: 0.2, look: { x: 0, y: -0.4 } }, lean = 0.12, nod = 0.1, turn = 0, tilt = 0;
  sack.visible = false; whCloud.visible = false;
  if (t < L(2) + 0.15) {
    // the giant sack slams down on the bowl, squashes, then pours
    const drop = clamp((t + 0.25) / 0.47), land = 0.22;
    const y = t < land ? lerp(1.7, 0.55, drop * drop) : 0.55 + 0.05 * Math.exp(-8 * (t - land)) * Math.sin((t - land) * 30);
    const tip = t < land + 0.1 ? 0.25 : lerp(0.25, 0.95, sstep(land + 0.1, land + 0.45, t)) + 0.12 * Math.sin(t * 6);
    sack.visible = true; sack.position.copy(BOWL).add(V(-0.34, y, -0.02)); sack.rotation.set(0, 0, tip);
    const sq = t > land && t < land + 0.25 ? 1 - 0.22 * Math.sin(PI * (t - land) / 0.25) : 1; sack.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    rh = toL(hero, sack.position.clone().add(V(0.22, 0.05, 0))); lh = toL(hero, sack.position.clone().add(V(-0.15, 0.2, 0)));
    if (t > land + 0.1) burst(sugarFx, t, land + 0.1, BOWL.clone().add(V(0, 0.35, -0.1)), { life: 0.5, spread: 0.06, rise: -0.4, size: 0.05, op: 1, stagger: 1.2 });
    if (t > land && t < land + 0.6) burst(sparkA, t, land, BOWL.clone().add(V(0.1, 0.4, -0.1)), { life: 0.5, spread: 0.6, rise: 0.25, size: 0.05, op: 1, stagger: 0.1 });
    f = { eyes: "squint", mouth: "tongue", brow: -0.5 - 0.4 * ePeak(t), look: { x: 0, y: -0.6 } }; lean = 0.2;
    const kick = Math.max(t > land ? Math.exp(-7 * (t - land)) : 0, t > tDown1 ? Math.exp(-6 * (t - tDown1)) : 0);
    lean -= 0.32 * kick; tilt = 0.09 * kick * Math.sin(t * 30); squash(hero, Math.max(kick, ePeak(t)));
    if (t > tDown1 - 0.1) f = { eyes: "wide", pin: true, eyeS: 1 + 0.18 * kick, mouth: "gape", open: 0.35 + 0.5 * energyAt(t), brow: 1.2 + 0.35 * ePeak(t), look: { x: -0.6, y: 0 } };
  } else if (t < L(4)) {
    f = t < L(3) ? { eyes: "happy", mouth: "grin", brow: 0.6 } : { eyes: "dot", mouth: "grin", brow: 0.5, look: { x: -0.5, y: -0.3 } };
    lh = t < L(3) ? [-0.32, 1.45, 0.3] : [-0.25, 1.0, 0.3]; nod = 0;
  } else if (t < L(6)) {
    // the nurse yanks his collar back and forth; he keeps cranking and never looks up
    lean = yank ? 0.22 + 0.2 * tug - 0.1 * ePeak(t) : 0.15; turn = yank ? -0.35 : 0; tilt = yank ? 0.16 * tug : 0;
    if (yank) squash(hero, 0.5 * Math.abs(tug));
    f = t > L(5) ? { eyes: "smug", mouth: t > tTrust - 0.1 && t < tSpin5 + 0.4 ? "talkB" : "smirk", brow: 0.4, look: { x: 0, y: -0.6 } } : { eyes: "squint", mouth: "teeth", brow: -0.7 - 0.3 * Math.abs(tug), look: { x: 0.1 * tug, y: -0.6 } };
    if (yank) loopBurst(sweat, t, tGrabs, 0.75, hero.headG.localToWorld(V(0, 0.25, 0)), { life: 0.7, spread: 0.55, rise: 0.45, gravity: 1.1, size: 0.09, op: 1, stagger: 0.25 });
  } else if (t < L(9)) {
    f = t < L(8) ? { eyes: "happy", mouth: "grin", brow: 0.5 } : { eyes: "squint", mouth: "tongue", brow: -0.4, look: { x: 0.2, y: -0.5 } };
    lean = t > L(8) ? 0.25 : 0.12; nod = t > L(8) ? 0.15 : 0;
    if (t > tFaster1 - 0.1) loopBurst(sparkA, t, tFaster1 - 0.1, 0.7, handle, { life: 0.6, spread: 0.25, rise: 0.2, size: 0.05, op: 1, stagger: 0.15 });
  } else {
    f = { eyes: "happy", mouth: "grin", brow: 0.6, look: { x: 0.6, y: 0 } }; turn = 0.25;
    lh = t > tGrabs9 - 0.2 && t < tTastes ? toL(hero, BOWL.clone().add(V(0.15, 0.15, 0.1))) : [-0.25, 1.0, 0.3];
  }
  hero.pose(P({ rh, lh, lean, nod, turn, tilt })); face(hero, t, 0.3, f);

  // ------------------------------------------------ nurse
  if (t > L(3) - 0.5) {
    const inA = sstep(tNurse - 0.6, tGrabs - 0.05, t), from = V(NURSE_A.x - 1.5, 0, NURSE_A.z + 1.2);
    const away = sstep(L(6) - 0.2, L(7) - 0.1, t);
    let np = vl(from, NURSE_A, inA); if (away > 0) np = vl(NURSE_A, V(NURSE_A.x - 3.5, 0, NURSE_A.z + 2.5), away);
    const nry = away > 0 ? facing(NURSE_A, V(NURSE_A.x - 3.5, 0, 2.0)) : inA < 1 ? facing(from, NURSE_A) : 0.3;
    poseAt(nurse, np.clone().add(V(-0.05 * Math.max(0, tug), 0, 0)), nry);
    nurse.root.visible = t > tNurse - 0.6 && away < 0.98;
    const collar = hero.root.localToWorld(V(-0.08, 1.42, 0.12));
    const grab = t > tGrabs - 0.1 && t < L(5) + 0.3;
    if (inA < 1 || away > 0) nurse.pose({ ...walkPose(t * 15, 1.2), lean: 0.1 });
    else nurse.pose(P({ rh: grab ? toL(nurse, collar) : [0.25, 1.0, 0.3], lh: grab ? toL(nurse, collar.clone().add(V(0, 0.05, 0.08))) : [-0.25, 1.1, 0.3], lean: grab ? 0.3 - 0.16 * tug + 0.08 * ePeak(t, 0.45) : 0.05, nod: grab ? -0.12 - 0.1 * ePeak(t, 0.45) : 0 }));
    if (grab) squash(nurse, ePeak(t, 0.45));
    face(nurse, t, 0.6, grab ? { eyes: ePeak(t, 0.45) > 0.35 ? "wide" : "squint", pin: true, mouth: energyAt(t) > 0.35 ? "gape" : "wavy", open: 0.2 + 0.7 * ePeak(t, 0.3), brow: -1.2 - 0.4 * ePeak(t, 0.45), look: { x: 0.6, y: 0 } } : t > L(5) + 0.3 ? { eyes: "wide", mouth: "o", brow: 1.0, look: { x: 0.4, y: 0.3 } } : { eyes: "dot", mouth: "frown", brow: -0.5, look: { x: 0.6, y: 0 } });
  }
  // ------------------------------------------------ patients: sit, gasp, run
  patients.forEach((p, k) => {
    if (t > L(4) - 0.05 && t < tNurse) return;
    const run = sstep(tRun - 0.4 + k * 0.1, tRun + 1.0 + k * 0.1, t), OUT = V(-4.2, 0, 1.6 + k * 0.4);
    if (run > 0.995) return;
    if (run <= 0) { poseAt(p, PAT[k], 0); p.pose(P({ ...SIT, lh: k ? [-0.22, 0.6, 0.25] : toL(p, p.headG.localToWorld(V(-0.4, -0.15, 0.15))), nod: t > tScream ? -0.1 : 0.1 }));
      face(p, t, k * 0.4 + 0.2, t > tScream ? { eyes: "wide", mouth: "o", brow: 1.0, look: { x: 0.6, y: 0 } } : { eyes: "squint", mouth: "frown", brow: -0.6 }); }
    else { const ps = vl(PAT[k], OUT, run); poseAt(p, ps, facing(PAT[k], OUT)); p.pose({ ...walkPose(t * 18 + k, 1.4), lean: 0.2 }); face(p, t, 0.2, { eyes: "wide", mouth: "shout", brow: 1.0 }); }
  });
  // ------------------------------------------------ the candy maker: laughs, smug, then SHOCKED as pink sugar blows across the street
  poseAt(rival, RIV_A, 0);
  { const laugh = t > tLaughs - 0.1 && t < tWho - 0.05, smug = t >= tWho - 0.05 && t < L(8) + 0.05, shock = t >= L(8) + 0.05;
    const bob = laugh ? 0.03 * Math.abs(Math.sin(t * 13)) : 0, jump = shock ? 0.12 * Math.exp(-6 * (t - L(8) - 0.05)) * Math.abs(Math.sin((t - L(8)) * 14)) : 0;
    rival.root.position.y = jump;
    const cheek = (s) => toL(rival, rival.headG.localToWorld(V(s * 0.34, -0.12, 0.2)));
    rival.pose(P({ hipY: 0.78 - bob, rh: laugh ? [0.15, 0.85, 0.3] : smug ? [-0.18, 1.18, 0.24] : shock ? cheek(1) : [0.3, 1.0, 0.1], lh: laugh ? [-0.55, 1.35, 0.25] : smug ? [0.18, 1.12, 0.26] : shock ? cheek(-1) : [-0.3, 1.0, 0.1],
      lean: laugh ? -0.12 : smug ? -0.06 : shock ? -0.18 : 0, nod: laugh ? -0.15 : smug ? -0.08 : 0, tilt: smug ? 0.16 : 0 }));
    face(rival, t, 0.8, laugh ? { eyes: "happy", mouth: "big", brow: 0.6 } : smug ? { eyes: "smug", mouth: "smug", brow: 1.0 } : shock ? { eyes: "wide", pin: true, eyeS: 1.15, mouth: "gape", open: 0.7, brow: 1.4 } : { eyes: "dot", mouth: "smirk", brow: 0.4 });
    if (shock) squash(rival, Math.exp(-5 * (t - L(8) - 0.05)));
    if (shock && t < L(8) + 1.2) { burst(pinkSmoke2, t, L(8) - 0.25, RIV_A.clone().add(V(-1.4, 1.6, 1.2)), { life: 1.0, spread: 1.4, rise: 0.4, size: 0.4, op: 0.55, stagger: 0.3 });
      burst(sweatR, t, L(8) + 0.05, rival.headG.localToWorld(V(0, 0.3, 0)), { life: 0.7, spread: 0.6, rise: 0.5, gravity: 1.2, size: 0.1, op: 1, stagger: 0.2 }); } }
  // ------------------------------------------------ John Wharton walks in and tastes a cloud: it MELTS
  if (t > L(8) + 0.5) {
    const inW = sstep(L(8) + 0.5, L(9) + 0.3, t), from = V(WHA_A.x + 2.4, 0, WHA_A.z + 1.6);
    const wp = vl(from, WHA_A, inW); poseAt(wharton, wp, inW < 1 ? facing(from, WHA_A) : -0.45);
    const take = sstep(tGrabs9 - 0.2, tGrabs9 + 0.15, t);
    const mouth = mouthW(wharton);
    if (inW < 1) { wharton.pose({ ...walkPose(t * 15, 1.1), lean: 0.08 }); face(wharton, t, 0.5, { eyes: "dot", mouth: "smile", brow: 0.3 }); }
    else {
      const hold = wharton.root.localToWorld(V(0.32, 1.3, 0.35));
      const cp = take <= 0 ? null : t < tTastes - 0.2 ? vl(BOWL.clone().add(V(0.1, 0.12, 0)), hold, take) : vl(hold, mouth.clone().add(V(0.1, -0.12, 0.12)), sstep(tTastes - 0.2, tTastes + 0.1, t) * (t < tMelts10 ? 1 : 1 - sstep(tMelts10, tMelts10 + 0.4, t)));
      if (cp) { whCloud.visible = true; whCloud.position.copy(cp).add(V(0, 0.08, 0)); whCloud.scale.setScalar(t > tTastes + 0.2 ? 0.75 : 1); spinCloud(whCloud, t); }
      const ecstatic = t > tMelts10 - 0.2;
      wharton.pose(P({ rh: cp ? toL(wharton, cp.clone().add(V(0, -0.08, 0))) : [0.3, 1.0, 0.1], lh: ecstatic ? [-0.4, 1.6, 0.3] : [-0.28, 1.0, 0.2], lean: ecstatic ? -0.1 : 0.05, nod: ecstatic ? -0.15 : 0 }));
      face(wharton, t, 0.5, ecstatic ? { eyes: "happy", mouth: "big", brow: 0.9, blush: true } : t > tTastes ? { eyes: "closed", mouth: "o", brow: 0.6 } : { eyes: "wide", mouth: "smile", brow: 0.6, look: { x: -0.6, y: -0.3 } });
      if (ecstatic) { loopBurst(sparkA, t, tMelts10 - 0.2, 0.8, mouth.clone().add(V(0, 0.15, 0.1)), { life: 0.9, spread: 0.7, rise: 0.4, size: 0.07, op: 1, stagger: 0.3 });
        loopBurst(pinkSpark, t, tMelts10 - 0.1, 0.9, mouth.clone().add(V(0.1, 0.25, 0.1)), { life: 0.9, spread: 0.8, rise: 0.5, size: 0.06, op: 1, stagger: 0.3 });
      }
    }
  }
  { const sc = t > tScream - 0.1; tooth.userData.face.material = sc ? TFM.scared : TFM.happy; tooth.position.y = 1.78 + (sc ? 0.006 * Math.sin(t * 40) : 0.02 * Math.abs(Math.sin(t * 4))); }
  const c0 = takeA(t);
  let c = { pos: c0.pos, look: c0.look, fov: c0.fov };
  if (t > tInvented2 - 0.3 && t < L(3)) { c.focus = lerp(c.pos.distanceTo(BOWL), c.pos.distanceTo(HHA), sstep(tDentist2 - 0.05, tDentist2 + 0.4, t)); c.aperture = 0.012; }
  [[0.22, 0.1], [tDown1, 0.08], [tDentist2, 0.07], [tScream, 0.06], [tPatients3, 0.05], [t1897, 0.05], [tGrabs, 0.08], [tMore, 0.06], [tSpin5, 0.06], [tSmoke, 0.05], [tLaughs, 0.06], [tAir, 0.05], [L(8) + 0.05, 0.1], [tFaster1, 0.06], [tFaster2, 0.08], [tTastes, 0.05], [tMelts10, 0.08]].forEach(([tp, a]) => (c = pulse(c, t, tp - 0.04, a)));
  return { ...c, mood: moodA(t), center: V(2.0, 0, -2.5), shadow: 11 };
}

// ================================================================== take B frame
const FREEZES = [[tFz0, tFz1], [tEndFz, 1e9]];
const freezeOf = (t) => FREEZES.find(([a, b]) => t > a && t < b);
const inFreeze = (t) => !!freezeOf(t);
function frameB(tr) {
  CAMSEG = "B";
  const fz = freezeOf(tr), t = fz ? fz[0] : tr;   // the freeze-zoom: the world stops, the camera keeps pushing
  hideAll();
  [confetti, pinkB, goldB, smokeB, dustB].forEach(hide); loot.forEach((l) => (l.m.visible = false));
  ticketSign.visible = nameSign.visible = subSign.visible = false; subDome.position.y = 0.05;
  const ang = t * 12;
  spinHeadB.rotation.y = ang; ringB.rotation.z = ang * 0.5; machCloudB.scale.setScalar(1 + 0.05 * Math.sin(t * 6)); spinCloud(machCloudB, t);
  loopBurst(pinkB, t, -1, 1.6, machB.position.clone().add(V(0, 0.45, 0)), { life: 0.9, spread: 0.3, rise: 0.2, size: 0.04, op: 0.9, stagger: 0.7 });
  // rim lights swell in for the twist
  const rim = sstep(L(18) - 0.2, L(18) + 0.4, t) * (1 - sstep(L(21) + 0.3, L(21) + 0.9, t));
  rimL.intensity = 7.5 * rim; rimR.intensity = 5.5 * rim;
  // the counter rolls to 68,655 with coins and bills flying
  const n = 68655 * easeOut(clamp((t - tSixty + 0.05) / COUNT_T));
  redrawBoard(easel, t < L(14) ? "price" : t < tSixty - 0.05 ? "r0" : t < L(17) ? "r" + n.toFixed(2) : "soda");
  if (t > tSixty && t < tSixty + COUNT_T + 1.4) {
    const o = EASEL.clone().add(V(0.15, 0.1, 0.35));
    loot.forEach((l, i) => { const t0 = tSixty + l.w * 0.55 + l.c * 0.3, u = t - t0; if (u < 0 || u > 1.25) return;
      l.m.visible = true; l.m.position.set(o.x + (l.a - 0.35) * 2.0 * u, o.y + (1.6 + l.b * 1.2) * u - 2.6 * u * u, o.z + (0.4 + l.c * 0.9) * u);
      l.m.rotation.set(u * (6 + l.a * 8), u * (4 + l.b * 6), u * 3); });
    if (t > tSixty + COUNT_T - 0.1) burst(goldB, t, tSixty + COUNT_T - 0.1, EASEL.clone().add(V(0, 0.05, 0.2)), { life: 0.8, spread: 0.8, rise: 0.3, size: 0.09, op: 1, stagger: 0.15 });
  }

  // ------------------------------------------------ hero behind the counter
  poseAt(hero, HERO_B, 0);
  let rh = [0.25, 1.0, 0.3], lh = [-0.25, 1.0, 0.3], f = { eyes: "happy", mouth: "grin", brow: 0.5 }, lean = 0.05, nod = 0, turn = 0;
  bigCloud.visible = false; soda.visible = false; brush.visible = drill.visible = false; shades.visible = false;
  if (t < L(14)) {
    const hand = hero.root.localToWorld(V(0.42, 1.2 + 0.05 * Math.sin(t * 5), 0.45));
    bigCloud.visible = true; bigCloud.scale.setScalar(0.55); bigCloud.position.copy(hand).add(V(0, 0.15, 0)); spinCloud(bigCloud, t);
    rh = toL(hero, hand); lh = [-0.35, 1.5 + 0.08 * Math.sin(t * 9), 0.25];
  } else if (t < L(17)) {
    f = t > tSixty ? { eyes: "happy", mouth: "big", brow: 0.8 } : { eyes: "wide", mouth: "grin", brow: 0.8, look: { x: 0.6, y: 0 } };
    rh = [0.35, 1.55 + 0.06 * Math.sin(t * 10), 0.25]; lh = [-0.35, 1.55 + 0.06 * Math.sin(t * 10 + 1), 0.25];
  } else if (t < L(18)) {
    // a giant cloud held low beside him, next to a can of soda
    const hand = hero.root.localToWorld(V(-0.42, 1.05, 0.45));
    bigCloud.visible = true; bigCloud.scale.setScalar(1.15); bigCloud.position.copy(hand).add(V(0, 0.32, 0)); spinCloud(bigCloud, t);
    soda.visible = true; soda.position.set(HERO_B.x + 0.38, CTOP + 0.07, BOOTH.z + 0.15);
    lh = toL(hero, hand); rh = t > tSoda - 0.2 ? toL(hero, soda.position.clone().add(V(0.12, 0.3, 0.05))) : [0.25, 1.0, 0.3];
  } else if (t < L(19)) {
    f = { eyes: "squint", mouth: "smirk", brow: 0.6 }; nod = 0.08; lean = 0.12;
  } else if (t < L(21)) {
    f = t > tDentists20 ? { eyes: "smug", mouth: "grin", brow: 0.7, look: { x: 0.4, y: 0 } } : { eyes: "wide", mouth: "o", brow: 0.9, look: { x: 0.7, y: 0 } };
    turn = 0.2;
    if (t > tDentists20 - 0.2) { brush.visible = true; const hp = hero.root.localToWorld(V(-0.34, 1.3, 0.35)); brush.position.copy(hp); brush.rotation.set(0, 0, 0.3 + 0.1 * Math.sin(t * 8)); lh = toL(hero, hp.clone().add(V(0, -0.1, 0))); }
  } else {
    // dark sunglasses snap on at "ask"; then one clean SUBSCRIBE slap
    const snap = easeOut(clamp((t - tAsk + 0.05) / 0.14));
    if (t > tAsk - 0.25) { shades.visible = true; const ov = t > tAsk + 0.09 ? 0.14 * Math.exp(-14 * (t - tAsk - 0.09)) * Math.sin((t - tAsk - 0.09) * 40) : 0;
      shades.position.set(0, lerp(0.62, 0, snap), lerp(0.06, 0, snap)); shades.rotation.set(lerp(-1.15, 0, snap) + ov, 0, 0);
      const sw = clamp((t - tAsk - 0.12) / 0.35); shades.userData.glint.material.opacity = sw > 0 && sw < 1 ? Math.sin(PI * sw) : 0;
      const st = shades.userData.streak; st.position.x = lerp(-0.28, 0.28, sw); st.material.opacity = sw > 0 && sw < 1 ? 0.7 * Math.sin(PI * sw) : 0;
      const hit = t > tAsk + 0.05 ? Math.exp(-7 * (t - tAsk - 0.05)) : 0; nod = -0.12 * hit; lean = -0.06 * hit; squash(hero, Math.max(hit, 0.6 * ePeak(t))); }
    const reach = sstep(tSub - 0.35, tSub - 0.03, t), press = t > tSub ? Math.max(0, 1 - (t - tSub) / 0.25) : 0;
    subDome.position.y = 0.05 - 0.035 * press;
    const bw = subBtn.position.clone().add(V(0, 0.12 - 0.04 * press, 0));
    rh = reach > 0 ? toL(hero, vl(hero.root.localToWorld(V(0.25, 1.0, 0.3)), bw, reach)) : t > tAsk - 0.3 && t < tAsk + 0.1 ? toL(hero, hero.headG.localToWorld(V(0.3, 0.1, 0.3))) : [0.25, 1.0, 0.3];
    lean += 0.08 + 0.2 * reach;
    f = t > tSub ? { eyes: "happy", mouth: "grin", brow: 0.6 } : t > tAsk ? { eyes: "dot", mouth: "smirk", brow: 0.9 + 0.3 * ePeak(t), oneBrow: true } : t > tPut21 - 0.1 ? { eyes: "smug", mouth: "smirk", brow: 0.6 } : { eyes: "dot", mouth: "smile", brow: 0.3 };
    if (t > tSub) burst(confetti, t, tSub, subBtn.position.clone().add(V(0, 0.15, 0)), { life: 0.9, spread: 0.6, rise: 0.7, size: 0.08, op: 1, stagger: 0.3 });
  }
  hero.pose(P({ rh, lh, lean, nod, turn })); face(hero, t, 0.3, f);
  // the button only exists for the end card, and leaves once the SUBSCRIBED sign is up
  { const pin = popIn(t, L(22) - 0.35, 0.3) * (1 - sstep(tSub + 0.45, tSub + 0.7, t)); subBtn.visible = pin > 0.01; subBtn.scale.setScalar(Math.max(0.01, pin)); }
  poseAt(wharton, WHA_B, 0.25);
  wharton.pose(P({ rh: [0.25, 1.15 + 0.05 * Math.sin(t * 7), 0.4], lh: [-0.25, 1.0, 0.3], lean: 0.05 }));
  face(wharton, t, 0.5, t > tSixty && t < L(16) ? { eyes: "happy", mouth: "big", brow: 0.8 } : { eyes: "happy", mouth: "smile", brow: 0.4 });
  if (t > L(17) - 0.15) wharton.root.visible = false;
  // ------------------------------------------------ the candy maker: thumbs down, then the jaw on the floor
  poseAt(rival, RIV_B, 0.6);
  { const jawT = tJaw - 0.05, doubt = t > L(13) - 0.2 && t < L(14) + 0.6, shocked = t > tSixty - 0.1;
    rival.pose(P({ rh: doubt ? [0.32, 1.15, 0.35] : shocked ? [0.38, 1.5, 0.2] : [0.3, 1.0, 0.1], lh: shocked ? [-0.38, 1.5, 0.2] : [-0.3, 1.0, 0.1], lean: shocked ? -0.12 : 0.02 }));
    if (t > jawT) squash(rival, 0.6 + 0.4 * ePeak(t));
    face(rival, t, 0.8, t > jawT ? { eyes: "wide", pin: true, eyeS: 1.25, mouth: "gape", open: 1, brow: 1.5 } : shocked ? { eyes: "wide", pin: true, mouth: "o", brow: 1.2 } : doubt ? { eyes: "smug", mouth: "smug", brow: 0.9 } : { eyes: "squint", mouth: "smirk", brow: 0.4, look: { x: 0.6, y: 0 } });
    jaw.visible = jawStretch.visible = t > jawT && t < L(17); jawLips.forEach((l) => (l.visible = jaw.visible));
    if (jaw.visible) {
      const ry = 0.6, fw = V(Math.sin(ry), 0, Math.cos(ry)), side = V(Math.cos(ry), 0, -Math.sin(ry));
      const top = mouthW(rival).clone().addScaledVector(fw, 0.07).add(V(0, -0.03, 0));
      const u = t - jawT, fall = 0.4; let y;
      if (u < fall) y = lerp(top.y - 0.06, 0.13, (u / fall) ** 2); else { const v = u - fall; y = 0.13 + Math.abs(Math.sin(v * 9)) * 0.16 * Math.exp(-4 * v); }
      const bot = V(top.x, y, top.z).addScaledVector(fw, 0.06 * (1 - Math.exp(-4 * u)));
      jaw.position.copy(bot); jaw.rotation.set(0.12, ry, u > fall ? 0.15 * Math.exp(-3 * (u - fall)) * Math.sin(u * 12) : 0);
      const mid = top.clone().add(bot).multiplyScalar(0.5), len = Math.max(0.02, top.y - bot.y);
      jawStretch.position.copy(mid); jawStretch.rotation.set(0, ry, 0); jawStretch.scale.set(1, len, 0.7);
      jawLips.forEach((l, i) => { l.position.copy(mid).addScaledVector(side, (i ? 1 : -1) * 0.088).addScaledVector(fw, 0.02); l.scale.set(1, len, 1); });
      const roll = sstep(fall, fall + 0.45, u); jaw.userData.tongue.scale.set(1, 0.32, 1.7 + 1.6 * roll); jaw.userData.tongue.position.set(0, 0.02, 0.12 + 0.16 * roll);
      if (u > fall && u < fall + 0.8) burst(dustB, t, jawT + fall, V(bot.x, 0.05, bot.z), { life: 0.7, spread: 0.35, rise: 0.12, size: 0.14, op: 0.55, stagger: 0.2 }); }
  }
  // ------------------------------------------------ the second dentist pops in with the name
  if (t > tAnother - 0.35) {
    const inL = sstep(tAnother - 0.35, tAnother + 0.05, t);
    poseAt(lascaux, vl(V(LAS_B.x + 1.6, 0, LAS_B.z), LAS_B, inL), -0.5);
    lascaux.root.position.y = inL < 1 ? 0.25 * Math.abs(Math.sin(inL * PI * 2)) : 0.02 * Math.abs(Math.sin(t * 7));
    const tools = t > tDentists20 - 0.2, dp = lascaux.root.localToWorld(V(0.36, 1.25, 0.35));
    if (tools) { drill.visible = true; drill.position.copy(dp); drill.rotation.set(0, -0.3, 0.4 + 0.05 * Math.sin(t * 40)); }
    const point = toL(lascaux, hero.headG.getWorldPosition(new THREE.Vector3()).lerp(lascaux.headG.getWorldPosition(new THREE.Vector3()), 0.55).add(V(0, -0.35, 0.25)));
    lascaux.pose(P({ hipY: 0.74, rh: tools ? toL(lascaux, dp.clone().add(V(-0.05, -0.02, 0))) : point, lh: [-0.3, 0.95, 0.08], lean: 0.16, nod: 0.1 + 0.05 * Math.sin(t * 5), turn: -0.15 * Math.sin(t * 2.2), tilt: -0.1 }));
    face(lascaux, t, 0.9, tools ? { eyes: "dot", mouth: "grin", brow: 0.9, look: { x: -0.5, y: 0 } } : { eyes: "dot", mouth: "big", brow: 1.1, look: { x: -0.6, y: 0 } });
    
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
  const c0 = takeB(tr);
  let c = { pos: c0.pos, look: c0.look, fov: c0.fov };
  if (fz) { const end = fz[0] === tEndFz; c.fov *= 1 - (end ? 0.3 : 0.24) * easeOut(clamp((tr - fz[0]) / (end ? 0.18 : 0.35))); }
  if (tr > tSixty - 0.1 && tr < tWhipR) { c.focus = lerp(1.2, c.pos.distanceTo(EASEL), sstep(tSixty + 0.1, tSixty + 0.6, tr)); c.aperture = 0.014; }
  [[t1904, 0.06], [tFloss, 0.06], [tCents, 0.06], [tHalf, 0.05], [tFlop, 0.07], [tLine, 0.04], [tGrows, 0.04], [tSixty, 0.07], [tSixty + COUNT_T, 0.08], [tJaw, 0.06], [tFloor, 0.08], [tSoda, 0.06], [tAnother, 0.08], [tAsk, 0.07], [tSub, 0.08]].forEach(([tp, a]) => (c = pulse(c, tr, tp - 0.04, a)));
  return { ...c, mood: moodB(t), center: V(1.5, 0, -3.0), shadow: 13 };
}

// ================================================================== take C frame: through the spinner holes
function frameC(t) {
  CAMSEG = "C"; hideAll();
  [dustC, glowC].forEach(hide);
  drum.rotation.y = t * 2.2; drum.updateMatrixWorld(true);
  rimShell.material.uniforms.k.value = 2.2 + 2.8 * ePeak(t, 0.45);
  for (const th of threads) { const u = clamp((t - tFlings + 0.1 - (th.k % 4) * 0.05 - th.j * 0.08) / 0.9); th.m.visible = u > 0.01; th.m.geometry.setDrawRange(0, Math.floor(th.n * easeOut(u) / 6) * 6); }
  for (const b of beads) { const vis = b.th.m.visible; b.s.visible = vis; if (!vis) continue; const grown = Math.min(1, b.th.m.geometry.drawRange.count / b.th.n);
    const u = ((t * b.v * 1.1 + b.o) % 1) * grown; b.s.position.copy(b.th.curve.getPointAt(Math.min(0.999, u))); b.s.material.opacity = 0.95 * Math.sin(PI * Math.min(1, u / Math.max(0.05, grown))); }
  const hs = sstep(tHair - 0.35, tHair + 0.15, t); hairStrand.visible = hs > 0.01; hairStrand.position.set(lerp(-3.5, 0, hs), 0, 0.15);
  loopBurst(dustC, t, tC0 - 3, 3, V(0, 0, 2.2), { life: 3, spread: 3, rise: 0.4, size: 0.04, op: 0.8, stagger: 0.9 });
  loopBurst(glowC, t, tC0 - 2, 2, V(0, -0.3, 0), { life: 2, spread: 1.4, rise: 0.8, size: 0.6, op: 0.25, stagger: 0.7 });
  const c0 = takeC(t);
  const pos = c0.pos.clone().applyMatrix4(drum.matrixWorld), look = c0.look.clone().applyMatrix4(drum.matrixWorld);
  let c = { pos, look, fov: c0.fov };
  [[tMelts16, 0.05], [tHoles, 0.06], [tThinner, 0.05], [tHair, 0.07]].forEach(([tp, a]) => (c = pulse(c, t, tp - 0.04, a)));
  c.fov *= 1 - 0.035 * ePeak(t, 0.5);
  return { ...c, mood: "macro", center: V(0, 0, 0), shadow: 6 };
}

// ================================================================== overlays: hook impact, macro labels, freeze, fact pill
const THUMB = new URLSearchParams(location.search).has("thumb");
const CLIPCHECK = false;
function thumbText() {
  const g = octx; g.save(); g.textAlign = "center"; g.lineJoin = "round";
  const line = (txt, y, size, fill, stroke = "#14110f", sw = 0.2, rot = 0) => { g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, sans-serif`; g.lineWidth = size * sw; g.strokeStyle = stroke; g.strokeText(txt, 0, 0); g.fillStyle = fill; g.fillText(txt, 0, 0); g.restore(); };
  line("WHY", H * 0.085, 120, "#ffffff"); line("COTTON CANDY", H * 0.165, 132, "#ff8ac8"); line("EXISTS 🍭", H * 0.245, 120, "#ffd23f", "#14110f", 0.2, -0.03);
  g.restore();
}
const toScreen = (p) => { const v = p.clone().project(camera); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, z: v.z }; };
function impactLines(t, t0, centre, dur = 0.45) {
  const u = (t - t0) / dur; if (u < 0 || u > 1) return;
  const g = octx, rn = mulberry(Math.floor(t0 * 100)); g.save(); g.translate(centre.x, centre.y); g.globalAlpha = 1 - u;
  for (let k = 0; k < 22; k++) { const a = k * 2 * PI / 22 + (rn() - 0.5) * 0.15, r0 = 260 + rn() * 120 + u * 140, r1 = r0 + 160 + rn() * 220, w = 10 + rn() * 14;
    g.beginPath(); g.moveTo(Math.cos(a - 0.02) * r0, Math.sin(a - 0.02) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.lineTo(Math.cos(a + 0.02) * r0, Math.sin(a + 0.02) * r0); g.closePath();
    g.fillStyle = "#ffffff"; g.strokeStyle = "#14110f"; g.lineWidth = 5; g.fill(); g.stroke(); void w; }
  g.restore();
}
function chip(txt, x, y, t, t0, col = "#ff4a98", rot = 0, fs = 58) {
  const p = popIn(t, t0, 0.25); if (p <= 0.01) return;
  const g = octx; g.save(); g.translate(x, y); g.rotate(rot); g.scale(p, p); g.font = `700 ${fs}px Fredoka, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  const w = g.measureText(txt).width + 70, hh = fs * 1.6; g.fillStyle = "rgba(20,17,15,0.35)"; g.beginPath(); g.roundRect(-w / 2 + 6, -hh / 2 + 8, w, hh, hh / 2); g.fill();
  g.fillStyle = col; g.strokeStyle = "#14110f"; g.lineWidth = 7; g.beginPath(); g.roundRect(-w / 2, -hh / 2, w, hh, hh / 2); g.fill(); g.stroke();
  g.fillStyle = "#ffffff"; g.fillText(txt, 0, 4); g.restore();
}
// one-line facts in a slot at the TOP of the frame (never stacked on the captions); each ends before any top chip
const FACTS = [
  [tNurse + 0.05, "1897 · Dr. William Morrison + John C. Wharton"],
  [tFloss + 0.2, "1904 World's Fair · sold as \"Fairy Floss\""],
  [L(17) + 0.25, "1 serving ≈ 28 g sugar · a soda ≈ 39 g"],
];
const CHIP_T = [tMelts10, tEveryone, tC0, tFz0];
const PILL_Y = Math.round(H * 0.085);
function factPill(t) {
  for (let i = 0; i < FACTS.length; i++) {
    const [t0, txt] = FACTS[i]; let t1 = Math.min(t0 + 3.0, (FACTS[i + 1] || [1e9])[0] - 0.1, L(22) - 0.3, ...CHIP_T.filter((c) => c > t0).map((c) => c - 0.1));
    if (t < t0 || t > t1) continue;
    const k = Math.max(0.01, popIn(t, t0, 0.25)) * (1 - sstep(t1 - 0.2, t1, t)); if (k <= 0.01) continue;
    const g = octx; g.save(); let size = 40; g.font = `700 ${size}px Fredoka, sans-serif`;
    while (g.measureText(txt).width > W * 0.74 && size > 28) { size -= 2; g.font = `700 ${size}px Fredoka, sans-serif`; }
    const tw = g.measureText(txt).width, bw = tw + 120, bh = 76;
    g.translate(W / 2, PILL_Y); g.scale(k, k);
    g.fillStyle = "rgba(20,17,15,0.3)"; g.beginPath(); g.roundRect(-bw / 2 + 4, -bh / 2 + 6, bw, bh, bh / 2); g.fill();
    const gr = g.createLinearGradient(0, -bh / 2, 0, bh / 2); gr.addColorStop(0, "#fff36a"); gr.addColorStop(1, "#ffc21a");
    g.fillStyle = gr; g.strokeStyle = "#14110f"; g.lineWidth = 5; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, bh / 2); g.fill(); g.stroke();
    g.fillStyle = "#ff3a6a"; g.beginPath(); g.arc(-bw / 2 + bh / 2, 0, bh / 2 - 8, 0, 7); g.fill();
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
  const end = fz[0] === tEndFz, u = end ? (t - fz[0]) / 1.2 : (t - tFz0) / (tFz1 - tFz0), g = octx;
  g.save(); g.filter = "saturate(0.55) contrast(1.12)"; g.drawImage(out, 0, 0); g.filter = "none";
  const vg = g.createRadialGradient(W / 2, H * 0.38, W * 0.3, W / 2, H * 0.45, H * 0.62); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(20,0,20,0.6)"); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  if (u < 0.12) { g.fillStyle = `rgba(255,255,255,${0.5 * (1 - u / 0.12)})`; g.fillRect(0, 0, W, H); }
  g.restore();
  if (end) return;
  chip("🍭 MADE IT  →  FIXED IT 🦷", W / 2, H * 0.06, t, tFz0 + 0.05, "#8a4ac8", -0.03);
  chip("IRONY! 😂", W * 0.74, H * 0.125, t, tFz0 + 0.35, "#e82020", 0.06);
}
function clipCheck() {
  for (const ch of ALL) { if (!ch.root.visible) continue;
    const hc = ch.headG.getWorldPosition(new THREE.Vector3()), s = toScreen(hc); if (s.z > 1 || s.x < -200 || s.x > W + 200 || s.y < -200 || s.y > H + 200) continue;
    const top = toScreen(hc.clone().add(V(0, 0.62, 0))), dist = camera.position.distanceTo(hc);
    const bad = top.y < H * 0.02 || s.x < W * 0.06 || s.x > W * 0.94, band = dist < 6 && s.y > H * 0.58 && s.y < H * 0.75;
    if (bad || band) { octx.save(); octx.strokeStyle = bad ? "#ff0000" : "#ff9900"; octx.lineWidth = 10; octx.strokeRect(s.x - 60, s.y - 60, 120, 120); octx.restore(); } }
}
function post(t) {
  if (CAMSEG === "A") { const sp = toScreen(BOWL.clone().add(V(-0.34, 0.55, -0.02))); impactLines(t, 0.2, sp); impactLines(t, tDown1 - 0.05, sp, 0.35); }
  if (CAMSEG === "C") {
    if (t > tHoles + 0.15 && t < tThreads) { const k = Math.sin(PI * clamp((t - tHoles - 0.15) / (tThreads - tHoles - 0.15))); octx.fillStyle = `rgba(255,200,230,${0.7 * k})`; octx.fillRect(0, 0, W, H); }
    if (t < tHoles - 0.2) chip("🔥 HOT SUGAR", W / 2, H * 0.1, t, tMelts16, "#ff7a2a", -0.04);
    if (t > tHoles - 0.2) chip("🕳️ TINY HOLES", W / 2, H * 0.1, t, tHoles - 0.15, "#2b8eff", 0.03);
    if (t > tThinner - 0.1) chip("🧵 THINNER THAN A HAIR!", W / 2, H * 0.19, t, tThinner - 0.05, "#ff4a98", -0.02);
  }
  if (CAMSEG === "A" && t > tMelts10 - 0.05 && t < L(11) - 0.15) chip("MELTS! ✨", W * 0.3, H * 0.09, t, tMelts10, "#ff4a98", -0.05);
  if (CAMSEG === "B" && t > tAnother - 0.15 && t < tFz0 - 0.05) chip("📛 \"COTTON CANDY\" · Dr. Josef Lascaux", W / 2, H * 0.115, t, tAnother - 0.1, "#8a4ac8", -0.02, 42);
  if (CAMSEG === "B" && t > tEveryone - 0.05 && t < L(14) + 0.3) chip("IT'LL FLOP! 👎", W * 0.5, H * 0.09, t, tEveryone, "#d8241a", 0.04);
  whipFx(t); freezeFx(t); factPill(t);
  if (CLIPCHECK) clipCheck();
}
const thumbSeg = { t0: -1, t1: 1e9, show: [setB], flash: 0, push: 0, setup: () => { const c = frameB(L(12) + 0.6); return { ...c, ...FR(HHB.clone().add(V(0.15, 0.6, 0)), 3.4, 10, -4, 46) }; } };

installFrames({
  segments: THUMB ? [thumbSeg] : [
    { t0: -1, t1: tCut + 0.12, show: [setA], setup: (t) => frameA(t), push: 0 },
    { t0: tCut, t1: tC0 + 0.15, show: [setB], setup: (t) => frameB(t), push: 0, flash: 0.5 },
    { t0: tC0, t1: tC1 + 0.15, show: [setC], setup: (t) => frameC(t), push: 0, flash: 0.6 },
    { t0: tC1, t1: DUR + 1, show: [setB], setup: (t) => frameB(t), push: 0, flash: 0.5 },
  ],
  allSets: [setA, setB, setC], flash: true, sat: 1.18, post: THUMB ? thumbText : post,
  warm: THUMB || new URLSearchParams(location.search).has("nowarm") ? [] : [0.3, 2.5, 4.5, 7, 9.5, 11.5, 14, 16.5, 18.5, 20.5, 23, 25.5, 27.5, 29.5, 31.5, 34, 36.5, 39, 42.5, 44.5, 46.5, 49, 51.5, 54, 56.5, 59, 61.5],
});
