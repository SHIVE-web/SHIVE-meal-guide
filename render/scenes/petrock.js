// "Why Pet Rocks Exist" Short (Gary Dahl, 1975: beach rocks in cardboard carriers, a joke training manual).
// Places: a sunny 1970s shopping street (Gary's folding table of pet-rock carriers on one sidewalk, his car being
// towed at the curb with the bank man, the pet shop across the road with its owner in a lawn chair, puppies and an
// A-frame "REAL PETS. REAL MONEY." sign; shoppers, a kid, a TV crew) and a numbers stage (the penny, the price tag,
// the sales counter). Ends with the in-story subscribe button.
import {
  THREE, W, H, DUR, clamp, lerp, sstep, easeIO, easeOut, V, mulberry, popIn, wt, LS, LE,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS, HEAD_R,
  makeStick, blinkAt, signText, makeBoard, redrawBoard, glowSprite, makePuffs, burst,
  P, walkPose, cam, makeRig, installFrames, octx, angLerp,
} from "../lib/core.js";

const PI = Math.PI;

// ================================================================== moods
Object.assign(MOODS, {
  street: { top: 0x6aa8e8, bot: 0xd8e8f4, sun: 0xfff0d0, sunI: 2.6, sunDir: [6, 10, 8], hemiS: 0xe8f4ff, hemiG: 0x8a7a5a, hemiI: 1.3, fog: 0xd8e8f4, fogN: 30, fogF: 110, exp: 1.05, sunSky: [0.4, 0.6, 0.5], stars: 0 },
  quiet: { top: 0x7aa2d8, bot: 0xd0dcea, sun: 0xfaf0e0, sunI: 2.4, sunDir: [6, 10, 8], hemiS: 0xe0e6f0, hemiG: 0x7a7a6a, hemiI: 1.28, fog: 0xd0dcea, fogN: 30, fogF: 110, exp: 1.03, sunSky: [0.4, 0.6, 0.5], stars: 0 },
  stage: { top: 0x0a3a3a, bot: 0x1a6a6a, sun: 0xfff4e0, sunI: 2.0, sunDir: [4, 8, 8], hemiS: 0xc8fff0, hemiG: 0x1a3a3a, hemiI: 1.1, fog: 0x0a3a3a, fogN: 40, fogF: 120, exp: 1.05, sunSky: [0, 1, 0], stars: 1 },
});

// ================================================================== textures + materials
const T = {};
T.asphalt = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#4a4a4e"; g.fillRect(0, 0, w, h); speckle(g, w, h, 900, ["#3e3e42", "#56565a"], 1, 2, 0.7); }, [12, 4]);
T.walk = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#d8d0c0"; g.fillRect(0, 0, w, h); speckle(g, w, h, 300, ["#c8c0b0", "#e2dace"], 1, 2, 0.6); g.strokeStyle = "#a89c88"; g.lineWidth = 3; g.strokeRect(0, 0, w, h); }, [16, 3]);
T.card = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#c8945a"; g.fillRect(0, 0, w, h); speckle(g, w, h, 250, ["#b8844a", "#d8a46a"], 1, 2, 0.5); });
T.stripes = canvasTex(256, 128, (g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#ffffff" : "#2a9a6a"; g.fillRect(k * 32, 0, 32, h); } });
const MAT = {
  card: new THREE.MeshStandardMaterial({ map: T.card, roughness: 0.85 }),
  rock: M.std(0x8f8a82, { roughness: 0.9 }),
  straw: M.std(0xe8c860, { roughness: 0.9 }),
  table: M.std(0xe8e4d8, { roughness: 0.6 }),
  metal: M.std(0x9aa4aa, { roughness: 0.35, metalness: 0.7 }),
  dark: M.std(0x1a1a1e, { roughness: 0.4 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xb8d8f0, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.3 }),
  tire: M.std(0x141414, { roughness: 0.8 }),
  copper: M.std(0xc8783a, { roughness: 0.3, metalness: 0.85 }),
  cash: M.std(0x7ac87a, { roughness: 0.7 }),
};

// ================================================================== shared helpers
const own = (ch, parent) => { scene.remove(ch.root); parent.add(ch.root); return ch; };
const adopt = (pool, parent) => pool.forEach((p) => { scene.remove(p.s); parent.add(p.s); });
const hide = (pool) => pool.forEach((p) => (p.s.visible = false));
const face = (ch, t, seed, f) => ch.setFace(Object.assign({}, f, blinkAt(t, seed) && !f.eyes ? { eyes: "closed" } : {}), f.look || { x: 0, y: 0 });
const FR = (tg, d, az, el, fov = 46) => { const a = az * PI / 180, e = el * PI / 180; return cam(tg.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d)), tg.clone(), fov); };
function punch(c, t, tp, amt = 0.2, dur = 0.12) { if (t > tp) c.fov *= 1 - amt * easeOut((t - tp) / dur); return c; }
function zoomIn(c, t, t0, amt = 0.3, dur = 0.28) { const u = clamp((t - t0) / dur); c.fov *= 1 + amt * (1 - easeOut(u)); return c; }
function whip(c, t, t0, amt = 0.6, dur = 0.22) { const u = clamp((t - t0) / dur); if (u < 1) { const d = c.look.clone().sub(c.pos); const side = V(d.z, 0, -d.x).normalize(); c.look = c.look.clone().addScaledVector(side, amt * (1 - easeOut(u)) * d.length()); } return c; }
function poseAt(ch, pos, ry, base) { ch.root.visible = true; ch.root.position.copy(pos); ch.root.rotation.set(0, ry, 0); ch.root.updateMatrixWorld(true); ch.pose(P(base)); }
const facing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
function pill(text, w, parent, col = "#ffd23f", ink = "#14213d", size = 0.46) {
  const b = makeBoard(w, 0.5, (g, cw, ch) => { g.fillStyle = col; g.beginPath(); g.roundRect(4, 4, cw - 8, ch - 8, 50); g.fill(); g.lineWidth = 10; g.strokeStyle = ink; g.stroke(); signText(g, text, cw / 2, ch / 2 + 5, ch * size, ink, null); }, { frame: false, glow: 0.7, transparent: true, parent });
  b.visible = false; return b;
}
function showPop(b, t, t0, s = 1) { const p = popIn(t, t0, 0.3); b.visible = p > 0.01; b.scale.setScalar(Math.max(0.01, p) * s); return p; }

// ================================================================== props
function rockGeo(seed, r = 0.09) {
  const g = new THREE.IcosahedronGeometry(r, r > 0.3 ? 6 : 4); const p = g.attributes.position; const rr = mulberry(seed);
  const bumps = [0, 1, 2, 3].map(() => V(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize()); for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); const n = v.clone().normalize(); v.multiplyScalar(0.9 + bumps.reduce((a, b, k) => a + 0.08 * Math.max(0, n.dot(b)) * (k % 2 ? -1 : 1), 0)); p.setXYZ(i, v.x, v.y * 0.72, v.z * 1.15); }
  g.computeVertexNormals(); return g;
}
function makeRock(parent, seed = 1, r = 0.09) { const m = mesh(rockGeo(seed, r), MAT.rock); parent.add(m); return m; }
// the gable-top cardboard carrier: walls, two roof flaps, a handle, air holes, a label
function makeCarrier(parent, o = {}) {
  const g = new THREE.Group(); parent.add(g);
  const Wd = 0.3, D = 0.2, Hh = 0.2;
  const base = box(Wd, Hh, D, MAT.card, 0, Hh / 2, 0, g); withOutline(base, 0.004);
  const roof = new THREE.Group(); roof.position.y = Hh; g.add(roof);
  for (const s of [-1, 1]) { const fl = new THREE.Group(); fl.position.set(0, 0, s * D / 2); roof.add(fl); box(Wd, 0.006, D * 0.6, MAT.card, 0, 0, -s * D * 0.3, fl); fl.rotation.x = s * 0.586; g.userData[s > 0 ? "flapF" : "flapB"] = fl; }
  const handle = box(0.16, 0.06, 0.012, MAT.card, 0, Hh + 0.09, 0, g);
  const holes = []; const hm = M.std(0x1a0e06);
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const h = mesh(new THREE.CircleGeometry(0.011, 16), hm); h.position.set(-0.1 + k * 0.05, 0.15 - (k % 2) * 0.03, s * (D / 2 + 0.0025)); if (s < 0) h.rotation.y = PI; g.add(h); holes.push(h); }
  const lbl = makeBoard(0.2, 0.07, (c, w, h) => { c.fillStyle = "#fff4d8"; c.fillRect(0, 0, w, h); signText(c, "PET ROCK", w / 2, h / 2 + 3, h * 0.62, "#c81a1a", null); }, { frame: false, glow: 0.5, parent: g, res: 0.3 }); lbl.position.set(0, 0.07, D / 2 + 0.004); lbl.scale.setScalar(1);
  // contents (seen when open)
  const straw = new THREE.Group(); straw.position.y = Hh * 0.55; g.add(straw);
  const rr = mulberry(o.seed || 3); for (let k = 0; k < 22; k++) { const s = cyl(0.008, 0.008, 0.12 + rr() * 0.08, MAT.straw, (rr() - 0.5) * 0.24, 0.05 + rr() * 0.04, (rr() - 0.5) * 0.15, straw, 7); s.rotation.set(PI / 2 + (rr() - 0.5) * 0.6, rr() * PI, (rr() - 0.5) * 0.4); }
  const rock = makeRock(g, o.seed || 3); rock.position.set(0, Hh * 0.55 + 0.06, 0);
  const manual = makeBoard(0.12, 0.16, (c, w, h) => { c.fillStyle = "#fff8e8"; c.fillRect(0, 0, w, h); c.fillStyle = "#c81a1a"; c.fillRect(0, 0, w, h * 0.22); signText(c, "TRAINING", w / 2, h * 0.13, h * 0.11, "#ffffff", null); signText(c, "MANUAL", w / 2, h * 0.36, h * 0.12, "#14213d", null); c.fillStyle = "#7a7a7a"; for (let k = 0; k < 5; k++) c.fillRect(w * 0.15, h * (0.5 + k * 0.08), w * 0.7, 6); }, { frame: false, glow: 0.4, parent: g, res: 0.5 });
  manual.position.set(0.08, Hh * 0.55 + 0.05, -0.03); manual.rotation.set(-PI / 2 + 0.25, 0, 0.3);
  g.userData = Object.assign(g.userData, { roof, handle, holes, straw, rock, manual });
  return g;
}
function carrierOpen(c, u) { const { flapF, flapB, handle, straw, rock, manual } = c.userData; const a = lerp(0.586, 2.5, u); flapF.rotation.x = a; flapB.rotation.x = -a; handle.visible = u < 0.15; const show = u > 0.15; straw.visible = show; rock.visible = show; manual.visible = show; }
function makeDog(parent, col = 0xc8945a, spot = 0xffffff) {
  const g = new THREE.Group(); parent.add(g); const m = M.std(col, { roughness: 0.8 }), m2 = M.std(spot, { roughness: 0.8 });
  const body = mesh(new THREE.CapsuleGeometry(0.09, 0.18, 10, 20), m); body.rotation.z = PI / 2; body.position.y = 0.2; g.add(body); withOutline(body, 0.005);
  const head = new THREE.Group(); head.position.set(0.18, 0.3, 0); g.add(head);
  const hs = mesh(new THREE.SphereGeometry(0.09, 24, 16), m); head.add(hs); withOutline(hs, 0.005);
  const sn = mesh(new THREE.SphereGeometry(0.05, 12, 8), m2); sn.position.set(0.07, -0.02, 0); sn.scale.set(1.2, 0.8, 1); head.add(sn);
  const nose = mesh(new THREE.SphereGeometry(0.018, 8, 6), MAT.dark); nose.position.set(0.12, 0, 0); head.add(nose);
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.014, 8, 6), MAT.dark); e.position.set(0.07, 0.035, s * 0.04); head.add(e); const ear = box(0.04, 0.09, 0.025, m2, -0.01, 0.02, s * 0.085, head); ear.rotation.x = s * 0.3; }
  const legs = []; for (const [x, z] of [[0.1, 0.05], [0.1, -0.05], [-0.1, 0.05], [-0.1, -0.05]]) { const l = cyl(0.022, 0.022, 0.14, m, x, 0.07, z, g, 14); legs.push(l); }
  const tail = cyl(0.012, 0.018, 0.12, m, -0.2, 0.28, 0, g, 12); tail.rotation.z = 0.8;
  g.userData = { head, tail, legs }; return g;
}
function dogAnim(d, t, seed, o = {}) { const { head, tail } = d.userData; tail.rotation.x = 0.6 * Math.sin(t * 20 + seed); head.rotation.z = o.chew ? 0.25 * Math.sin(t * 22 + seed) - 0.2 : 0.08 * Math.sin(t * 3 + seed); head.position.y = 0.3 + (o.chew ? 0.02 * Math.sin(t * 22 + seed) : 0); }

// ================================================================== 1. the street (origin)
const street = new THREE.Group(); scene.add(street);
const CURB = 1.8, FAR = 8.2, SHOP_Z = 12;
let towCar, towTruck, hook, petShopWin;
{
  const road = mesh(new THREE.PlaneGeometry(60, FAR - CURB), new THREE.MeshStandardMaterial({ map: T.asphalt, roughness: 0.9 }), false, true); road.rotation.x = -PI / 2; road.position.set(0, 0, (CURB + FAR) / 2); street.add(road);
  for (let k = -14; k < 14; k++) box(1.4, 0.005, 0.12, M.std(0xf0c830), k * 2.4, 0.003, (CURB + FAR) / 2, street);
  const wm = new THREE.MeshStandardMaterial({ map: T.walk, roughness: 0.8 });
  const w1 = box(60, 0.15, 6, wm, 0, 0.075 - 0.15, CURB - 3, street); w1.position.y = -0.075 + 0.0; // near sidewalk top at y = 0
  const w2 = box(60, 0.15, 5, wm, 0, -0.075, FAR + 2.5, street);
  // storefronts behind Gary (z = -3, facing +z) and across the road (z = 12, facing -z)
  const fronts = [["#e8a85a", "RECORDS"], ["#8ac8d8", "DINER"], ["#e86a6a", "SHOES"], ["#c8a8e8", "BOOKS"], ["#f2d65a", "DRUGS"], ["#9ad89a", "TV & RADIO"]];
  fronts.forEach(([col, name], i) => {
    const x = -15 + i * 6;
    const f = makeBoard(5.8, 4.2, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); g.fillStyle = "#2a3a4a"; g.fillRect(w * 0.1, h * 0.45, w * 0.5, h * 0.4); g.fillStyle = "#6a4a2a"; g.fillRect(w * 0.68, h * 0.45, w * 0.2, h * 0.55); g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(w * 0.12, h * 0.47, w * 0.12, h * 0.36); g.fillStyle = "#14213d"; g.fillRect(w * 0.05, h * 0.12, w * 0.9, h * 0.2); signText(g, name, w / 2, h * 0.23, h * 0.13, "#ffffff", null); }, { frame: false, glow: 0.25, parent: street });
    f.position.set(x, 2.1, -3);
  });
  const across = [["#f2a8c8", "FLOWERS"], ["#a8d8f2", "BANK"], null, ["#e8c87a", "HARDWARE"], ["#b8e8a8", "BAKERY"]];
  across.forEach((a, i) => {
    const x = -12 + i * 6; if (!a) return;
    const f = makeBoard(5.8, 4.2, (g, w, h) => { g.fillStyle = a[0]; g.fillRect(0, 0, w, h); g.fillStyle = "#2a3a4a"; g.fillRect(w * 0.1, h * 0.45, w * 0.5, h * 0.4); g.fillStyle = "#6a4a2a"; g.fillRect(w * 0.68, h * 0.45, w * 0.2, h * 0.55); g.fillStyle = "#14213d"; g.fillRect(w * 0.05, h * 0.12, w * 0.9, h * 0.2); signText(g, a[1], w / 2, h * 0.23, h * 0.13, "#ffffff", null); }, { frame: false, glow: 0.25, parent: street });
    f.position.set(x, 2.1, SHOP_Z); f.rotation.y = PI;
  });
  // the pet shop (across, x = 0): facade, big window, door, striped awning, sign
  const ps = makeBoard(5.8, 4.2, (g, w, h) => { g.fillStyle = "#f4ead0"; g.fillRect(0, 0, w, h); g.fillStyle = "#2a9a6a"; g.fillRect(0, 0, w, h * 0.3); signText(g, "PAWS PET SHOP", w / 2, h * 0.17, h * 0.13, "#ffffff", null); g.fillStyle = "#3a2a1a"; g.fillRect(w * 0.06, h * 0.42, w * 0.56, h * 0.46); g.fillStyle = "#6a4a2a"; g.fillRect(w * 0.7, h * 0.42, w * 0.22, h * 0.58); }, { frame: false, glow: 0.3, parent: street });
  ps.position.set(0, 2.1, SHOP_Z); ps.rotation.y = PI;
  petShopWin = mesh(new THREE.PlaneGeometry(3.2, 1.9), MAT.glass, false, false); petShopWin.position.set(0.7, 1.75, SHOP_Z - 0.06); petShopWin.rotation.y = PI; street.add(petShopWin);
  const aw = mesh(new THREE.PlaneGeometry(5.6, 1.0), new THREE.MeshStandardMaterial({ map: T.stripes, roughness: 0.7, side: THREE.DoubleSide })); aw.position.set(0, 3.0, SHOP_Z - 0.45); aw.rotation.set(-0.9, PI, 0); street.add(aw);
  // palm trees + lamp posts
  for (const [x, z] of [[-9, 1.4], [8.5, 1.4], [-6, 9.0], [6.5, 9.0]]) { const tr = cyl(0.12, 0.18, 5, M.std(0x8a6a4a, { roughness: 0.9 }), x, 2.5, z, street, 16); for (let k = 0; k < 6; k++) { const lf = mesh(new THREE.ConeGeometry(0.25, 2.0, 10), M.std(0x3a9a4a, { roughness: 0.7 })); lf.position.set(x + Math.cos(k) * 0.6, 4.9, z + Math.sin(k) * 0.6); lf.rotation.set(Math.sin(k) * 1.2, 0, -Math.cos(k) * 1.2); street.add(lf); } }
  // Gary's car (mustard 70s sedan) at the curb, and the tow truck
  towCar = new THREE.Group(); street.add(towCar);
  { const cm = M.std(0xd8a83a, { roughness: 0.35, metalness: 0.3 }); const b = box(3.0, 0.5, 1.4, cm, 0, 0.55, 0, towCar); withOutline(b, 0.008); const cab = box(1.6, 0.45, 1.3, cm, -0.1, 1.02, 0, towCar); withOutline(cab, 0.006); for (const s of [-1, 1]) { const wn = box(1.4, 0.32, 0.01, MAT.glass, -0.1, 1.04, s * 0.655, towCar); } for (const [x, z] of [[-1.0, 0.7], [1.0, 0.7], [-1.0, -0.7], [1.0, -0.7]]) { const w = cyl(0.3, 0.3, 0.2, MAT.tire, x, 0.3, z, towCar, 28); w.rotation.x = PI / 2; } box(0.05, 0.18, 1.2, MAT.metal, 1.52, 0.45, 0, towCar); box(0.05, 0.18, 1.2, MAT.metal, -1.52, 0.45, 0, towCar); }
  towTruck = new THREE.Group(); street.add(towTruck);
  { const tm = M.std(0xc82a2a, { roughness: 0.4, metalness: 0.3 }); const cab = box(1.4, 1.3, 1.6, tm, 0.6, 1.0, 0, towTruck); withOutline(cab, 0.008); box(1.8, 0.5, 1.6, M.std(0x2a2a2e), -0.9, 0.6, 0, towTruck); for (const [x, z] of [[0.7, 0.8], [-1.2, 0.8], [0.7, -0.8], [-1.2, -0.8]]) { const w = cyl(0.36, 0.36, 0.25, MAT.tire, x, 0.36, z, towTruck, 28); w.rotation.x = PI / 2; } const boom = box(1.6, 0.12, 0.12, MAT.metal, -1.1, 1.55, 0, towTruck); boom.rotation.z = 0.45; const lab = makeBoard(1.0, 0.3, (g, w, h) => { g.fillStyle = "#ffd23f"; g.fillRect(0, 0, w, h); signText(g, "BANK REPO", w / 2, h / 2 + 3, h * 0.55, "#14213d", null); }, { frame: false, glow: 0.6, parent: towTruck, res: 0.4 }); lab.position.set(0.6, 1.2, 0.81); }
  hook = cyl(0.012, 0.012, 1.0, MAT.metal, 0, 0, 0, street, 10);
}
const TABLE = V(0, 0, 0);
{
  const top = box(1.7, 0.05, 0.72, MAT.table, 0, 0.8, 0, street); withOutline(top, 0.006);
  for (const [x, z] of [[-0.78, -0.3], [0.78, -0.3], [-0.78, 0.3], [0.78, 0.3]]) { const l = cyl(0.02, 0.02, 0.8, MAT.metal, x, 0.4, z, street, 14); }
  const cloth = box(1.72, 0.4, 0.01, M.std(0xe86a3a, { roughness: 0.8 }), 0, 0.6, 0.365, street);
}
const tableSign = makeBoard(1.3, 0.55, (g, w, h) => { g.fillStyle = "#fff4d8"; g.fillRect(0, 0, w, h); g.strokeStyle = "#c81a1a"; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); signText(g, "PET ROCKS", w / 2, h * 0.42, h * 0.3, "#c81a1a", null); signText(g, "$3.95", w / 2, h * 0.76, h * 0.22, "#14213d", null); }, { frame: true, glow: 0.5, parent: street }); tableSign.position.set(1.25, 1.45, -0.1); tableSign.rotation.y = -0.3; tableSign.scale.setScalar(0.8);
{ box(0.04, 1.2, 0.04, MAT.metal, 1.25, 0.6, -0.14, street); }
// stacked carriers on the table, one demo carrier, one in his hands
const stack = []; { const r = mulberry(4); const SP = [[0.32, 0.825, -0.1], [0.66, 0.825, -0.05], [0.49, 1.13, -0.08], [1.25, 0, 0.35], [1.5, 0, 0.1], [1.38, 0.31, 0.22]]; SP.forEach(([x, y, z], k) => { const c = makeCarrier(street, { seed: 10 + k }); c.position.set(x, y, z); c.rotation.y = (r() - 0.5) * 0.3; carrierOpen(c, 0); stack.push(c); }); }
const demo = makeCarrier(street, { seed: 2 }); const work = makeCarrier(street, { seed: 5 });
const pencil = new THREE.Group(); street.add(pencil); { cyl(0.008, 0.008, 0.16, M.std(0xf0c830), 0, 0.08, 0, pencil, 12); cyl(0.0, 0.008, 0.025, M.std(0xe8c8a0), 0, -0.012, 0, pencil, 12); }
const manualBig = makeBoard(0.3, 0.4, (c, w, h) => { c.fillStyle = "#fff8e8"; c.fillRect(0, 0, w, h); c.fillStyle = "#c81a1a"; c.fillRect(0, 0, w, h * 0.24); signText(c, "TRAINING", w / 2, h * 0.14, h * 0.1, "#ffffff", null); signText(c, "MANUAL", w / 2, h * 0.36, h * 0.11, "#14213d", null); signText(c, "SIT · STAY", w / 2, h * 0.55, h * 0.07, "#5a5a5a", null); signText(c, "PLAY DEAD", w / 2, h * 0.67, h * 0.07, "#5a5a5a", null); signText(c, "COME (it won't)", w / 2, h * 0.79, h * 0.06, "#5a5a5a", null); }, { frame: false, glow: 0.5, parent: street, res: 0.7 });
// the rival's corner across the road: lawn chair, popcorn, the A-frame sign, puppies
const RIV = V(-1.3, 0, SHOP_Z - 1.4), RIV_RY = facing(V(-1.3, 0, SHOP_Z - 1.4), V(0, 0, 0));
{
  const ch = new THREE.Group(); ch.position.copy(RIV); ch.rotation.y = RIV_RY; street.add(ch);
  const fm = M.std(0xd8d8d8, { roughness: 0.4, metalness: 0.6 }); const web = M.std(0x3a9ac8, { roughness: 0.8 });
  box(0.55, 0.04, 0.5, web, 0, 0.4, -0.05, ch); const bk = box(0.55, 0.6, 0.04, web, 0, 0.72, -0.32, ch); bk.rotation.x = -0.35;
  for (const [x, z] of [[-0.26, -0.3], [0.26, -0.3], [-0.26, 0.2], [0.26, 0.2]]) cyl(0.015, 0.015, 0.4, fm, x, 0.2, z, ch, 12);
}
const aFrame = new THREE.Group(); aFrame.position.set(1.1, 0, SHOP_Z - 1.5); aFrame.rotation.y = PI + 0.25; street.add(aFrame);
function drawRivalSign(g, w, h, st) {
  g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#2a9a6a"; g.lineWidth = 14; g.strokeRect(14, 14, w - 28, h - 28);
  signText(g, "REAL PETS.", w / 2, h * 0.38, h * 0.12, "#2a9a6a", null); signText(g, "REAL MONEY.", w / 2, h * 0.62, h * 0.12, "#14213d", null);
  const bites = +(st || 0); if (bites > 0) { g.globalCompositeOperation = "destination-out"; const r = mulberry(8); for (let k = 0; k < bites * 5; k++) { const e = k % 3, x = e === 0 ? 0 : e === 1 ? w : r() * w, y = e === 2 ? h : h * (0.35 + r() * 0.65); for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(x + (r() - 0.5) * 60, y + (r() - 0.5) * 60, 28 + r() * 26, 0, 7); g.fill(); } } g.globalCompositeOperation = "source-over"; }
}
const rivalSign = makeBoard(1.1, 1.1, drawRivalSign, { frame: false, glow: 0.45, parent: aFrame, state: "0", transparent: true }); rivalSign.position.set(0, 0.62, 0.18); rivalSign.rotation.x = -0.16;
{ const back = box(1.1, 1.15, 0.02, MAT.card, 0, 0.6, -0.18, aFrame); back.rotation.x = 0.16; }
const dogs = [makeDog(street, 0xc8945a), makeDog(street, 0x3a2a1a, 0xc8945a), makeDog(street, 0xf0f0f0, 0x3a2a1a)];
const bucket = new THREE.Group(); street.add(bucket);
{ const st = canvasTex(128, 128, (g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#ffffff" : "#e02a2a"; g.fillRect(k * 16, 0, 16, h); } }); const b = cyl(0.12, 0.085, 0.22, new THREE.MeshStandardMaterial({ map: st, roughness: 0.6 }), 0, 0.11, 0, bucket, 32); withOutline(b, 0.004); const r = mulberry(5); for (let k = 0; k < 14; k++) { const p = mesh(new THREE.SphereGeometry(0.026, 8, 6), M.std(0xfff2c0, { roughness: 0.8 })); const a = r() * PI * 2, rr = r() * 0.09; p.position.set(Math.cos(a) * rr, 0.22 + r() * 0.05, Math.sin(a) * rr); bucket.add(p); } }
// effects
const popcorn = makePuffs(14, TEX.glowWhite, 0xfff0c0); adopt(popcorn, street);
const sparkle = makePuffs(14, TEX.glowWhite, 0xffffff, THREE.AdditiveBlending); adopt(sparkle, street);
const cashFx = makePuffs(18, TEX.glowWhite, 0x8ae88a); adopt(cashFx, street);
const chips = makePuffs(16, TEX.glowWhite, 0xfffaf0); adopt(chips, street);
const dust = makePuffs(10, TEX.smoke, 0xd8d0c0); adopt(dust, street);
const flyBoxes = []; for (let k = 0; k < 6; k++) { const c = makeCarrier(street, { seed: 30 + k }); c.visible = false; flyBoxes.push(c); }
const bankBoxes = []; for (let k = 0; k < 3; k++) { const c = makeCarrier(street, { seed: 40 + k }); c.visible = false; bankBoxes.push(c); }
// the subscribe button + sign (ending)
const subBtn = new THREE.Group(); subBtn.position.set(-0.7, 0.825, 0.2); street.add(subBtn);
{ const b = cyl(0.12, 0.14, 0.06, MAT.dark, 0, 0.03, 0, subBtn, 24); withOutline(b, 0.005); }
const subDome = mesh(new THREE.SphereGeometry(0.1, 24, 12, 0, PI * 2, 0, PI / 2), M.std(0xe82020, { roughness: 0.25, emissive: 0xff1010, emissiveIntensity: 0.35 })); subDome.position.y = 0.06; subBtn.add(subDome);
const subLabel = makeBoard(0.4, 0.11, (g, w, h) => { g.fillStyle = "#e82020"; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 30); g.fill(); signText(g, "SUBSCRIBE", w / 2, h / 2 + 3, h * 0.6, "#ffffff", null); }, { frame: false, glow: 0.8, parent: subBtn, transparent: true }); subLabel.position.set(0, 0.004, 0.17); subLabel.rotation.x = -1.25;
const subSign = makeBoard(2.2, 0.62, (g, w, h) => { g.fillStyle = "#e82020"; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 60); g.fill(); g.lineWidth = 12; g.strokeStyle = "#ffffff"; g.stroke(); signText(g, "SUBSCRIBED! 🔔", w / 2, h / 2 + 6, h * 0.46, "#ffffff", null); }, { frame: false, glow: 0.9, parent: street, transparent: true }); subSign.visible = false;
const subFx = makePuffs(18, TEX.glowWhite, 0xffd23f, THREE.AdditiveBlending); adopt(subFx, street);
// people
const HERO = V(0, 0, -0.72);
const gary = own(makeStick({ shirt: 0xe8883a, collar: true, tie: 0x6a3a1a, hat: "hair", hatColor: 0x4a2a14, shoes: 0x3a2a1a, belt: 0x5a3a1a, faceBase: { browCol: "#3a2a1a", browW: 14 } }), street);
const FRIEND = V(-0.62, 0, -0.78);
const friend = own(makeStick({ shirt: 0x5aa86a, hat: "hair", hatColor: 0xe8c860, shoes: 0xf0f0f0, faceBase: { browCol: "#c8a040", browW: 12 } }), street);
const rival = own(makeStick({ shirt: 0xf4f4f0, apron: 0x2a9a6a, hat: "cap", hatColor: 0x2a9a6a, shoes: 0x1a1a1a, faceBase: { browCol: "#14110f", browW: 15, mustache: true } }), street);
const banker = own(makeStick({ shirt: 0x2a2a3a, collar: true, tie: 0x8a1a1a, hat: "bowler", hatColor: 0x14110f, shoes: 0x111111, faceBase: { browCol: "#4a4a4a", browW: 13 } }), street);
const kid = own(makeStick({ shirt: 0xe82a2a, hat: "cap", hatColor: 0x2a5ab8, shoes: 0xffffff, scale: 0.68, faceBase: { browCol: "#3a2a1a", browW: 11 } }), street);
const tvman = own(makeStick({ shirt: 0x3a5a8a, hat: "cap", hatColor: 0x1a1a1a, shoes: 0x1a1a1a, faceBase: { browCol: "#2a1a10", browW: 12 } }), street);
const tvcam = new THREE.Group(); street.add(tvcam);
{ const b = box(0.22, 0.24, 0.5, M.std(0x2a2a2e, { roughness: 0.4 }), 0, 0, 0, tvcam); withOutline(b, 0.005); const l = cyl(0.07, 0.08, 0.16, MAT.dark, 0, 0, 0.32, tvcam, 14); l.rotation.x = PI / 2; const lamp = glowSprite(0xffffff, 0.5, TEX.glowWhite, tvcam); lamp.position.set(0, 0.18, 0.3); const tag = makeBoard(0.3, 0.1, (g, w, h) => { g.fillStyle = "#e82020"; g.fillRect(0, 0, w, h); signText(g, "TV NEWS", w / 2, h / 2 + 3, h * 0.6, "#ffffff", null); }, { frame: false, glow: 0.8, parent: tvcam, res: 0.3 }); tag.position.set(0.115, 0.02, 0); tag.rotation.y = PI / 2; }
const CROWD_COLS = [[0x8a5aa8, 0x2a1a10], [0xd8a83a, 0xd8b060], [0x3a8ab8, 0x1a1a1a], [0xe87a9a, 0x7a4a2a], [0x6a6a8a, 0xb8b8b8], [0xe8c840, 0x1a1a1a], [0x5aa86a, 0x5a3a1e], [0xc85a3a, 0x2a1a10]];
const crowd = CROWD_COLS.map(([c, h], i) => own(makeStick(Object.assign({ shirt: c, hat: "hair", hatColor: h, faceBase: { browCol: "#2a1a10", browW: 12 } }, i % 3 === 1 ? { dress: c } : {})), street));

function streetBase(t, o = {}) {
  [gary, friend, rival, banker, kid, tvman, ...crowd].forEach((c) => (c.root.visible = false));
  [popcorn, sparkle, cashFx, chips, dust, subFx].forEach(hide); flyBoxes.concat(bankBoxes).forEach((b) => (b.visible = false));
  tvcam.visible = false; manualBig.visible = false; pencil.visible = false; work.visible = false; subBtn.visible = !!o.sub; subSign.visible = false; subDome.position.y = 0.06;
  demo.position.set(-0.32, 0.825, 0.14); demo.rotation.set(0, 0.15, 0); carrierOpen(demo, o.open ?? 0); demo.userData.rock.position.set(0, 0.2, 0);
  // the car: parked, or hooked and lifted by the tow truck
  const lift = o.tow ?? 0;
  towTruck.position.set(5.0 + 1.2 * lift, 0, 2.9); towTruck.rotation.y = 0;
  towCar.position.set(1.9 + 1.2 * lift, 0.35 * lift, 2.9); towCar.rotation.set(0, 0, 0.18 * lift);
  towCar.visible = towTruck.visible = lift < 1.5;
  hook.visible = lift > 0.01 && lift < 1.5; { const top = V(towTruck.position.x - 1.78, 1.9, 2.9), bot = V(towCar.position.x + 1.52 + 0.1 * lift, towCar.position.y + 0.55 + 0.27 * lift, 2.9); hook.position.copy(top).add(bot).multiplyScalar(0.5); hook.scale.set(1, top.distanceTo(bot), 1); hook.lookAt(bot); hook.rotateX(PI / 2); }
  redrawBoard(rivalSign, String(o.bites || 0)); aFrame.visible = true;
  dogs.forEach((d, i) => { d.visible = true; d.position.set(-0.2 + i * 0.55, 0.55, SHOP_Z - 0.25); d.rotation.y = -PI / 2 + 0.3 * Math.sin(t + i); dogAnim(d, t, i); });
  rivalChair(t); bucketAtRival();
  if (o.banker !== false) bankerAtCar(t);
}
// Gary behind the table, poking holes in the carrier with a pencil
function garyPoke(t, f, o = {}) {
  const ph = Math.sin(t * 14); poseAt(gary, HERO, 0, {});
  work.visible = true; work.position.set(0.0, 1.05, -0.32); work.rotation.set(0, 0, 0); carrierOpen(work, 0);
  const tip = V(0.08 + 0.05 * Math.sin(t * 3), 1.15, -0.2 + 0.03 * Math.max(0, ph));
  pencil.visible = true; pencil.position.copy(tip); pencil.rotation.set(-PI / 2 + 0.3, 0, 0.2);
  const toL = (w) => gary.root.worldToLocal(w.clone());
  const rh = toL(tip.clone().add(V(0, 0.02, -0.12))), lh = toL(V(-0.14, 1.1, -0.32));
  gary.pose(P({ rh: [rh.x, rh.y, rh.z], lh: [lh.x, lh.y, lh.z], lean: 0.18, nod: 0.3, rpole: [0.7, -0.4, -0.4], lpole: [-0.7, -0.4, -0.4] }));
  face(gary, t, 0.3, f);
  const n = o.holes ?? 10; work.userData.holes.forEach((h, i) => (h.visible = i < n));
}
function crowdWalk(t, o = {}) {
  crowd.forEach((c, i) => {
    const dir = i % 2 ? 1 : -1, z = i % 2 ? 1.15 : 0.9 + (i % 3) * 0.15, speed = 1.0 + (i % 3) * 0.15;
    const x = ((i * 3.3 + t * speed * dir + 40) % 16) - 8;
    if (Math.abs(x) < 1.0 && o.avoid) { c.root.visible = false; return; }
    const pose = walkPose(t * 6.5 + i, 1);
    poseAt(c, V(x, 0, z + (Math.abs(x) < 1.2 ? 0.25 : 0)), dir > 0 ? PI / 2 : -PI / 2, {}); c.pose(pose);
    face(c, t, 0.2 + i * 0.3, o.f ? o.f(i) : { eyes: "dot", mouth: "smile", look: { x: 0, y: 0 } });
    if (o.turnHead) c.headG.rotation.y = dir > 0 ? 0.6 : -0.6;
  });
}
// crowd gathered in a semicircle in front of / around the table
const RING = [V(-1.7, 0, 0.55), V(-1.25, 0, 1.25), V(-0.45, 0, 1.6), V(0.45, 0, 1.6), V(1.25, 0, 1.25), V(1.7, 0, 0.55), V(-2.2, 0, 1.4), V(2.2, 0, 1.4)];
function crowdRing(t, f, o = {}) {
  crowd.forEach((c, i) => {
    const p = RING[i]; const ry = angLerp(facing(p, V(0, 0, -0.3)), facing(p, V(2, 0, 6)), o.toCam ?? 0.6);
    const ph = Math.sin(t * 12 + i * 1.7);
    const pose = o.wallet ? { rh: [0.25, 1.45 + 0.08 * ph, 0.4], lh: [-0.3, 0.98, 0.1], lean: 0.12 } : o.laugh ? { lh: [-0.18, 1.0 + 0.04 * ph, 0.25], rh: [0.18, 1.0 - 0.04 * ph, 0.25], lean: 0.15 + 0.08 * ph } : {};
    poseAt(c, p, ry, pose); face(c, t, 0.2 + i * 0.3, f(i));
  });
}
function rivalChair(t, f = { eyes: "smug", mouth: "smirk", brow: 0.5 }, munch = true) {
  const ph = (t * 1.6) % 1, toMouth = munch && ph < 0.45 ? Math.sin(PI * ph / 0.45) : 0;
  poseAt(rival, RIV, RIV_RY, { hipY: 0.48, lean: -0.28, lf: [-0.14, 0.05, 0.5], rf: [0.14, 0.05, 0.55], kpoleL: [0, 1, 0.4], kpoleR: [0, 1, 0.4], lh: [-0.12, 1.0, 0.32], rh: [lerp(0.28, 0.06, toMouth), lerp(1.0, 1.6, toMouth), lerp(0.2, 0.32, toMouth)] });
  face(rival, t, 0.6, toMouth > 0.6 ? Object.assign({}, f, { mouth: "o" }) : f);
}
function bucketAtRival() { bucket.visible = true; bucket.position.copy(rival.handWorld("l")).add(V(0, -0.12, 0)); bucket.rotation.set(0, 0, 0); }
const BANKER = V(3.4, 0, 1.45);
function bankerAtCar(t, f = { eyes: "squint", mouth: "smirk", brow: -0.6 }) { poseAt(banker, BANKER, facing(BANKER, V(2, 0, 3)), { rh: [0.32, 1.6, 0.45], lh: [-0.3, 0.98, 0.1] }); face(banker, t, 0.8, f); }
function friendGrab(t, shout) {
  poseAt(friend, FRIEND, 0.2, {});
  const chest = gary.root.localToWorld(V(0, 1.42, 0.17)); const toL = (w) => friend.root.worldToLocal(w.clone());
  const sh = shout ? 0.035 * Math.sin(t * 22) : 0; const lh = toL(chest.clone().add(V(-0.07, sh, 0))), rh = toL(chest.clone().add(V(0.07, sh, 0)));
  friend.pose(P({ lh: [lh.x, lh.y, lh.z], rh: [rh.x, rh.y, rh.z], lean: 0.08, turn: 0.3, twist: 0.15, lpole: [-0.6, -0.6, 0], rpole: [0.6, -0.6, 0] }));
  face(friend, t, 0.5, shout ? { eyes: "wide", mouth: Math.floor(t * 9) % 2 ? "shout" : "teeth", brow: -1.0, sweat: true } : { eyes: "wide", mouth: "teeth", brow: 1.0, sweat: true });
}

// ================================================================== 2. the numbers stage (-300,0,0)
const SP = V(-300, 0, 0);
const stage = new THREE.Group(); stage.position.copy(SP); scene.add(stage);
const SW = (x, y, z) => SP.clone().add(V(x, y, z));
const pedestal = cyl(0.55, 0.65, 1.1, M.std(0xf4f2ee, { roughness: 0.4 }), 0, 0.55, 0, stage, 64); withOutline(pedestal, 0.008);
const bigRock = makeRock(stage, 7, 0.5); bigRock.position.set(0, 1.45, 0);
const spot = glowSprite(0xfff4d8, 4.0, TEX.glowWhite, stage); spot.position.set(0, 2.0, -1.0); spot.material.opacity = 0.35;
const penny = new THREE.Group(); stage.add(penny);
{ const c = cyl(0.42, 0.42, 0.07, MAT.copper, 0, 0, 0, penny, 64); c.rotation.x = PI / 2; withOutline(c, 0.006); const f = makeBoard(0.6, 0.6, (g, w, h) => { g.fillStyle = "#c8783a"; g.beginPath(); g.arc(w / 2, h / 2, w * 0.48, 0, 7); g.fill(); signText(g, "1¢", w / 2, h / 2 + 8, h * 0.4, "#5a2a0a", null); }, { frame: false, glow: 0.4, parent: penny, transparent: true }); f.position.z = 0.04; }
const priceTag = makeBoard(1.4, 0.8, (g, w, h) => { g.fillStyle = "#ffd23f"; g.beginPath(); g.moveTo(w * 0.18, 6); g.lineTo(w - 6, 6); g.lineTo(w - 6, h - 6); g.lineTo(w * 0.18, h - 6); g.lineTo(6, h / 2); g.closePath(); g.fill(); g.lineWidth = 10; g.strokeStyle = "#14213d"; g.stroke(); signText(g, "$3.95", w * 0.58, h / 2 + 8, h * 0.42, "#c81a1a", null); }, { frame: false, glow: 0.8, parent: stage, transparent: true });
const counterB = makeBoard(2.6, 0.7, (g, w, h, st) => { g.fillStyle = "#14213d"; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 40); g.fill(); signText(g, "SOLD: " + (st || "0"), w / 2, h / 2 + 6, h * 0.42, "#7aff8a", null); }, { frame: false, glow: 0.9, parent: stage, state: "0" });
const stageBoxes = []; for (let k = 0; k < 10; k++) { const c = makeCarrier(stage, { seed: 60 + k }); c.scale.setScalar(1.6); stageBoxes.push(c); }
const confetti = makePuffs(22, TEX.glowWhite, 0xffd23f, THREE.AdditiveBlending); adopt(confetti, stage);
function stageBase(t) { bigRock.rotation.y = t * 0.5; penny.visible = false; priceTag.visible = false; counterB.visible = false; stageBoxes.forEach((b) => (b.visible = false)); hide(confetti); }

// ================================================================== story times
const CUT = (n) => LS(n) - 0.1;
const C = (tt) => tt - 0.1;
const tRock1 = wt("rock", 1), tPacked = wt("packed", 1), tBank1 = wt("bank", 1), tCar = wt("car", 1), tBox1 = wt("box", 1);
const tGrabbed = wt("grabbed", 2), tIts = wt("it's", 2), tPuppy = wt("puppy", 2);
const tRead = wt("read", 3), tManual = wt("manual", 3);
const tBox4 = wt("box", 4), tStraw = wt("straw", 4), tRock4 = wt("rock", 4), tTraining = wt("training", 4);
const tStreet5 = wt("street", 5), tPet5 = wt("pet", 5), tLaughed = wt("laughed", 5);
const tReal6 = wt("real", 6), tMoney6 = wt("money", 6);
const tBankrupt = wt("bankrupt", 7), tFree7 = wt("free", 7);
const tDay = wt("day", 8), tSilence = wt("silence", 8);
const tKid = wt("kid", 9), tOpens = wt("opens", 9), tReads = wt("reads", 9), tSit = wt("reads", 9, "end") + 0.44, CUT10 = tSit + 0.36;
const tRock10 = wt("rock", 10), tSits = wt("sits", 10), tPerfectly = wt("perfectly", 10);
const tLaughing = wt("laughing", 11), tReaches = wt("reaches", 11), tWallets = wt("wallets", 11);
const tLines = wt("lines", 12), tTv = wt("tv", 12), tBoxes = wt("boxes", 12), tFly = wt("fly", 12);
const tPuppies = wt("puppies", 13), tChew = wt("chew", 13), tSign13 = wt("sign", 13);
const tPenny = wt("penny", 14), tSold = wt("sold", 14), tMillion = wt("million", 14), tFour = wt("four", 14);
const tMan15 = wt("man", 15), tThree = wt("three", 15);
const tPet16 = wt("pet", 16), tNever = wt("never", 16), tFeeding = wt("feeding", 16);
const tSub = tFeeding + 0.9;
const tg = (x, y, z) => V(x, y, z);
const garyHead = () => HERO.clone().add(V(0, 1.75, 0.2));
const rivHead = () => RIV.clone().add(V(0, 1.5, 0));
const rivAz = RIV_RY * 180 / PI;

// ================================================================== line 1 (cold open)
const rig1a = makeRig([{ t: -0.1, c: FR(tg(0, 1.3, -0.4), 2.8, 20, 24, 44) }, { t: C(tRock1), c: FR(tg(0, 1.3, -0.4), 2.45, 14, 24, 44) }]);
function setup1a(t) { streetBase(t); garyPoke(t, { eyes: "squint", mouth: "tongue", brow: -0.8, look: { x: 0.2, y: -0.7 } }, { holes: Math.floor(clamp((t + 0.1) / 1.4) * 10) }); return { ...zoomIn(rig1a(t), t, -0.1, 0.22, 0.3), mood: "street", center: V(0, 0, 0), shadow: 4 }; }
// 1b: top-down into the open carrier — a plain rock drops into the straw
const rig1b = makeRig([{ t: C(tRock1), c: FR(tg(-0.32, 0.95, 0.14), 1.6, 10, 58, 42) }, { t: C(tPacked), c: FR(tg(-0.32, 0.95, 0.14), 1.35, 6, 60, 42) }]);
function setup1b(t) { streetBase(t, { open: 1 }); demo.userData.manual.visible = false; const d = clamp((t - (tRock1 - 0.2)) / 0.25); demo.userData.rock.position.set(0, 0.17 + 0.5 * (1 - d * d), 0); garyPoke(t, { eyes: "squint", mouth: "tongue" }); return { ...punch(rig1b(t), t, tRock1 + 0.04, 0.12, 0.1), mood: "street", center: V(0, 0, 0), shadow: 3 }; }
// 1c: the packed street — shoppers stream past his little table
const rig1c = makeRig([{ t: C(tPacked), c: cam(V(-3.5, 3.2, 7.5), V(0.5, 1.0, 0.4), 50) }, { t: C(tBank1), c: cam(V(-2.6, 2.6, 6.3), V(0.8, 1.0, 0.6), 48) }]);
function setup1c(t) { streetBase(t); garyPoke(t, { eyes: "squint", mouth: "tongue" }); crowdWalk(t); return { ...whip(rig1c(t), t, C(tPacked), 0.5, 0.22), mood: "street", center: V(0, 0, 1.5), shadow: 9 }; }
// 1d: the bank's tow truck hooks his car
const rig1d = makeRig([{ t: C(tBank1), c: FR(tg(3.2, 1.1, 2.4), 7.6, 28, 12, 46) }, { t: C(tCar), c: FR(tg(3.5, 1.1, 2.4), 6.8, 22, 12, 46) }]);
function setup1d(t) { streetBase(t, { tow: sstep(tBank1, tCar + 0.3, t) }); garyPoke(t, { eyes: "squint", mouth: "tongue" }); bankerAtCar(t, { eyes: "smug", mouth: "grin", brow: -0.4 }); burst(dust, t, tBank1 + 0.1, V(3.3, 0.2, 2.9), { life: 0.9, spread: 0.6, rise: 0.25, size: 0.4, op: 0.5, stagger: 0.4 }); return { ...whip(rig1d(t), t, C(tBank1), -0.5, 0.22), mood: "street", center: V(3, 0, 2), shadow: 6 }; }
// 1e: back to him — still poking, car rising behind him
const rig1e = makeRig([{ t: C(tCar), c: FR(tg(0.6, 1.5, -0.3), 4.2, -28, 8, 46) }, { t: CUT(2) + 0.1, c: FR(tg(0.6, 1.5, -0.3), 3.8, -24, 8, 46) }]);
function setup1e(t) { streetBase(t, { tow: 1 }); garyPoke(t, { eyes: "squint", mouth: "tongue", brow: -0.8 }); return { ...punch(rig1e(t), t, tCar - 0.04, 0.1, 0.1), mood: "street", center: V(1, 0, 1), shadow: 5 }; }

// ================================================================== lines 2-3 (collar grab, cryptic answer)
const rig2a = makeRig([{ t: CUT(2) - 0.1, c: FR(tg(-0.3, 1.6, -0.7), 4.6, -24, 8, 44) }, { t: C(tIts), c: FR(tg(-0.3, 1.62, -0.7), 4.1, -20, 8, 44) }]);
function setup2a(t) {
  streetBase(t, { tow: 1 }); const g = sstep(tGrabbed - 0.1, tGrabbed + 0.15, t);
  garyPoke(t, { eyes: "dot", mouth: "flat", look: { x: 0, y: -0.7 } });
  if (g > 0.01) friendGrab(t, false); else { poseAt(friend, FRIEND.clone().add(V(-0.35, 0, 0.25)), 0.3, { lh: [-0.25, 1.5, 0.35], rh: [0.25, 1.5, 0.35] }); face(friend, t, 0.5, { eyes: "wide", mouth: "teeth", brow: 1.0, sweat: true }); }
  return { ...punch(rig2a(t), t, tGrabbed - 0.04, 0.12, 0.1), mood: "street", center: V(0, 0, 0), shadow: 4 };
}
const friendHead = () => FRIEND.clone().add(V(0.02, 1.8, 0));
const rig2b = makeRig([{ t: C(tIts), c: FR(friendHead().add(V(0.2, -0.05, 0)), 3.2, -30, 6, 42) }, { t: CUT(3) + 0.1, c: FR(friendHead().add(V(0.2, -0.05, 0)), 2.8, -26, 6, 42) }]);
function setup2b(t) { streetBase(t, { tow: 1 }); garyPoke(t, { eyes: "dot", mouth: "flat", look: { x: 0, y: -0.7 } }); friendGrab(t, true); return { ...zoomIn(punch(rig2b(t), t, tPuppy - 0.04, 0.12, 0.1), t, C(tIts), 0.14, 0.2), mood: "street", center: V(0, 0, 0), shadow: 3 }; }
const rig3a = makeRig([{ t: CUT(3) - 0.1, c: FR(garyHead().add(V(0, -0.1, 0)), 3.0, 12, 10, 42) }, { t: C(tRead), c: FR(garyHead().add(V(0, -0.1, 0)), 2.7, 10, 10, 42) }]);
function setup3a(t) { streetBase(t, { tow: 1 }); garyPoke(t, { eyes: "dot", mouth: "flat", look: { x: 0, y: -0.8 } }); friendGrab(t, false); return { ...rig3a(t), mood: "street", center: V(0, 0, 0), shadow: 3 }; }
// 3b: "Read the manual." — still not looking, he holds the booklet up in the friend's face
const rig3b = makeRig([{ t: C(tRead), c: FR(tg(-0.2, 1.7, -0.5), 3.3, 8, 6, 44) }, { t: CUT(4) + 0.1, c: FR(tg(-0.2, 1.7, -0.5), 2.9, 4, 6, 44) }]);
function setup3b(t) {
  streetBase(t, { tow: 1 }); poseAt(gary, HERO, 0, {});
  const up = easeOut(clamp((t - (tRead - 0.25)) / 0.3));
  gary.pose(P({ lh: [lerp(-0.2, -0.32, up), lerp(1.1, 1.75, up), lerp(0.3, 0.3, up)], rh: [0.15, 1.12, 0.35], lean: 0.15, nod: 0.3, lpole: [-0.7, -0.4, -0.4] }));
  face(gary, t, 0.3, { eyes: "dot", mouth: "flat", brow: -0.3, look: { x: 0, y: -0.8 } });
  work.visible = true; work.position.set(0.0, 1.05, -0.32); carrierOpen(work, 0);
  manualBig.visible = true; manualBig.scale.setScalar(1.5); manualBig.position.copy(gary.handWorld("l")).add(V(0, 0.25, 0.06)); manualBig.rotation.set(0, 0.35, 0.05);
  poseAt(friend, FRIEND.clone().add(V(-0.1, 0, 0.1)), 0.4, { lh: [-0.25, 1.4, 0.3], rh: [0.25, 1.4, 0.3] }); face(friend, t, 0.5, { eyes: "big", mouth: "o", brow: 0.8 });
  return { ...punch(rig3b(t), t, tManual - 0.04, 0.12, 0.1), mood: "street", center: V(0, 0, 0), shadow: 3 };
}

// ================================================================== line 4 (inside every box)
const rig4 = makeRig([{ t: CUT(4) - 0.1, c: FR(tg(-0.32, 0.95, 0.14), 1.8, 8, 55, 42) }, { t: CUT(5) + 0.1, c: FR(tg(-0.32, 0.95, 0.14), 1.45, 2, 60, 42) }]);
function setup4(t) {
  streetBase(t, { open: easeOut(clamp((t - (tBox4 - 0.3)) / 0.4)) });
  const s = showPopGroup(demo.userData.straw, t, tStraw - 0.1), r = popIn(t, tRock4 - 0.1, 0.3), m = popIn(t, tTraining - 0.1, 0.3);
  demo.userData.rock.visible = r > 0.01; demo.userData.rock.scale.setScalar(Math.max(0.01, r)); demo.userData.manual.visible = m > 0.01; demo.userData.manual.scale.setScalar(Math.max(0.01, m));
  return { ...punch(punch(punch(rig4(t), t, tStraw - 0.04, 0.06, 0.1), t, tRock4 - 0.04, 0.06, 0.1), t, tTraining - 0.04, 0.06, 0.1), mood: "street", center: V(0, 0, 0), shadow: 2 };
}
function showPopGroup(g, t, t0) { const p = popIn(t, t0, 0.3); g.visible = p > 0.01; g.scale.setScalar(Math.max(0.01, p)); return p; }
function resetDemo() { demo.userData.straw.visible = true; demo.userData.straw.scale.setScalar(1); demo.userData.rock.visible = true; demo.userData.rock.scale.setScalar(1); demo.userData.manual.scale.setScalar(1); }

// ================================================================== lines 5-7 (the pet shop rival)
const rig5a = makeRig([{ t: CUT(5) - 0.1, c: cam(V(0.5, 2.0, 1.5), V(1.0, 1.6, 6.0), 50) }, { t: C(tPet5), c: cam(V(0.2, 2.2, 3.4), V(0.0, 1.8, SHOP_Z), 50) }]);
function setup5a(t) { streetBase(t, { tow: 2, banker: false }); crowdWalk(t, { avoid: true }); return { ...rig5a(t), mood: "street", center: V(0, 0, 8), shadow: 8 }; }
const rig5b = makeRig([{ t: C(tPet5), c: FR(rivHead(), 3.6, rivAz - 16, 6, 44) }, { t: CUT(6) + 0.1, c: FR(rivHead(), 3.1, rivAz - 10, 6, 44) }]);
function setup5b(t) { streetBase(t, { tow: 2, banker: false }); const lg = t > tLaughed - 0.1; rivalChair(t, lg ? { eyes: "happy", mouth: Math.floor(t * 9) % 2 ? "grin" : "talkA", brow: 0.6 } : { eyes: "smug", mouth: "smirk", brow: 0.5 }, !lg); if (lg) rival.torso.rotation.x = -0.28 - 0.08 * Math.abs(Math.sin(t * 12)); bucketAtRival(); return { ...punch(rig5b(t), t, tLaughed - 0.04, 0.1, 0.1), mood: "street", center: RIV, shadow: 4 }; }
const signW = () => aFrame.position.clone().add(V(0, 0.65, 0));
const rig6 = makeRig([{ t: CUT(6) - 0.1, c: FR(signW().add(V(0, -0.45, 0)), 3.9, 180 + 14, 6, 44) }, { t: C(tMoney6) + 0.2, c: FR(signW().add(V(0, -0.42, 0)), 3.5, 180 + 10, 6, 44) }, { t: CUT(7) + 0.1, c: FR(signW().add(V(-1.0, 0.5, 0)), 3.6, 180 + 4, 6, 46) }]);
function setup6(t) { streetBase(t, { tow: 2, banker: false }); rivalChair(t, { eyes: "smug", mouth: "grin", brow: 0.6 }); bucketAtRival(); return { ...punch(punch(rig6(t), t, tReal6 - 0.04, 0.08, 0.1), t, tMoney6 - 0.04, 0.08, 0.1), mood: "street", center: V(0, 0, 10), shadow: 4 }; }
// 7: his smug thought — popcorn toss, Gary small across the road behind him
const rig7 = makeRig([{ t: CUT(7) - 0.1, c: FR(rivHead().add(V(0, -0.1, 0)), 2.9, rivAz + 35, 8, 44) }, { t: CUT(8) + 0.1, c: FR(rivHead().add(V(0, -0.1, 0)), 2.5, rivAz + 28, 8, 44) }]);
function setup7(t) {
  streetBase(t, { tow: 2, banker: false }); garyPoke(t, { eyes: "squint", mouth: "tongue" });
  rivalChair(t, { eyes: t > tBankrupt - 0.1 ? "happy" : "smug", mouth: t > tBankrupt - 0.1 ? "grin" : "smirk", brow: 0.6 }); bucketAtRival();
  burst(popcorn, t, CUT(7) + 0.2, rival.handWorld("r").add(V(0, 0.08, 0)), { life: 0.9, spread: 0.12, rise: 0.5, size: 0.05, op: 1, stagger: 1.2, gravity: 0.6 });
  return { ...punch(rig7(t), t, tBankrupt - 0.04, 0.1, 0.1), mood: "street", center: RIV, shadow: 5 };
}

// ================================================================== line 8 (silence)
const rig8a = makeRig([{ t: CUT(8) - 0.1, c: cam(V(0.0, 4.5, 7.5), V(0, 0.9, 0.2), 48) }, { t: C(tSilence), c: cam(V(0.0, 3.8, 6.4), V(0, 0.9, 0.2), 48) }]);
function setup8a(t) { streetBase(t, { tow: 2, banker: false }); poseAt(gary, HERO, 0, { lh: [-0.25, 0.86, 0.35], rh: [0.25, 0.86, 0.35], lean: 0.05 }); face(gary, t, 0.3, { eyes: "dot", mouth: "flat", brow: 0.3 }); crowdWalk(t * 0.8, { avoid: true, f: () => ({ eyes: "closed", mouth: "flat" }) }); return { ...rig8a(t), mood: "quiet", center: V(0, 0, 0), shadow: 7 }; }
const rig8b = makeRig([{ t: C(tSilence), c: FR(garyHead(), 2.7, 0, 8, 42) }, { t: CUT(9) + 0.1, c: FR(garyHead(), 2.4, 0, 8, 42) }]);
function setup8b(t) { streetBase(t, { tow: 2, banker: false }); poseAt(gary, HERO, 0, { lh: [-0.25, 0.86, 0.35], rh: [0.25, 0.86, 0.35] }); face(gary, t, 0.3, { eyes: "dot", mouth: "flat", brow: 0.3, look: { x: Math.sin(t * 2) * 0.5, y: 0 } }); return { ...punch(rig8b(t), t, tSilence - 0.04, 0.06, 0.12), mood: "quiet", center: V(0, 0, 0), shadow: 3 }; }

// ================================================================== lines 9-10 (the kid, "Sit.")
const KID = V(-0.95, 0, 0.66), KID_RY = facing(V(-0.95, 0, 0.66), V(-0.32, 0, 0.14));
function kidAt(t, f, o = {}) {
  poseAt(kid, KID, KID_RY, {});
  const toL = (w) => kid.root.worldToLocal(w.clone());
  if (o.open) { const a = toL(V(-0.4, 1.0, 0.24)), b = toL(V(-0.26, 1.0, 0.06)); kid.pose(P({ rh: [a.x, a.y, a.z], lh: [b.x, b.y, b.z], lean: 0.25 })); }
  else if (o.read) { kid.pose(P({ rh: [0.12, 1.38, 0.42], lh: [-0.12, 1.38, 0.42], nod: 0.25 })); manualBig.visible = true; manualBig.position.copy(kid.handWorld("r").add(kid.handWorld("l")).multiplyScalar(0.5)).add(V(0, 0.08, 0)); manualBig.rotation.set(-0.3, KID_RY, 0); manualBig.scale.setScalar(0.9); }
  else if (o.point) { const a = toL(V(-0.42, 1.08, 0.24)); kid.pose(P({ rh: [a.x, a.y + 0.15, a.z], lh: [-0.12, 1.25, 0.35], lean: 0.12 })); manualBig.visible = true; manualBig.position.copy(kid.handWorld("l")).add(V(0, 0.1, 0)); manualBig.rotation.set(-0.3, KID_RY, 0); manualBig.scale.setScalar(0.75); }
  else kid.pose(walkPose(t * 7, 0.8));
  face(kid, t, 0.9, f);
}
const rig9a = makeRig([{ t: CUT(9) - 0.1, c: FR(tg(-0.6, 1.1, 0.3), 3.2, 40, 14, 44) }, { t: C(tOpens) + 0.3, c: FR(tg(-0.6, 1.05, 0.3), 2.7, 34, 16, 44) }]);
function setup9a(t) {
  const arrive = clamp((t - CUT(9)) / 0.7); streetBase(t, { tow: 2, banker: false, open: sstep(tOpens - 0.1, tOpens + 0.3, t) }); manualBig.scale.setScalar(1);
  poseAt(gary, HERO, 0, { lh: [-0.25, 0.86, 0.35], rh: [0.25, 0.86, 0.35] }); face(gary, t, 0.3, { eyes: "dot", mouth: "flat", look: { x: 0.7, y: 0 } });
  if (arrive < 1) { kidAt(t, { eyes: "big", mouth: "smile" }); kid.root.position.copy(KID.clone().add(V(-1.4 * (1 - arrive), 0, 0.5 * (1 - arrive)))); kid.root.updateMatrixWorld(true); } else kidAt(t, { eyes: "big", mouth: "o" }, { open: true });
  return { ...rig9a(t), mood: "street", center: V(0.5, 0, 0.5), shadow: 3 };
}
const kidHead = () => KID.clone().add(V(0, 1.3, 0));
const rig9b = makeRig([{ t: C(tOpens) + 0.3, c: FR(kidHead(), 2.0, 100, 6, 42) }, { t: C(tSit), c: FR(kidHead(), 1.8, 104, 6, 42) }]);
function setup9b(t) { streetBase(t, { tow: 2, banker: false, open: 1 }); demo.userData.manual.visible = false; kidAt(t, { eyes: "squint", mouth: "talkA", brow: -0.3, look: { x: 0, y: -0.6 } }, { read: true }); poseAt(gary, HERO, 0, { lh: [-0.25, 0.86, 0.35], rh: [0.25, 0.86, 0.35] }); face(gary, t, 0.3, { eyes: "dot", mouth: "flat", look: { x: 0.7, y: 0 } }); return { ...rig9b(t), mood: "street", center: V(0.5, 0, 0.5), shadow: 3 }; }
const rig9c = makeRig([{ t: C(tSit), c: FR(kidHead(), 1.6, 108, 4, 42) }, { t: CUT10, c: FR(kidHead(), 1.45, 110, 4, 42) }]);
function setup9c(t) { streetBase(t, { tow: 2, banker: false, open: 1 }); demo.userData.manual.visible = false; kidAt(t, { eyes: "squint", mouth: "shout", brow: -0.9 }, { point: true }); return { ...punch(rig9c(t), t, tSit - 0.04, 0.12, 0.1), mood: "street", center: V(0.5, 0, 0.5), shadow: 3 }; }
const rockW = () => V(-0.32, 1.0, 0.14);
const rig10a = makeRig([{ t: CUT10 - 0.05, c: FR(rockW().add(V(0, 0.12, 0)), 1.4, 30, 34, 40) }, { t: C(tPerfectly), c: FR(rockW().add(V(0, 0.12, 0)), 1.1, 24, 38, 40) }]);
function setup10a(t) { streetBase(t, { tow: 2, banker: false, open: 1 }); demo.userData.manual.visible = false; kidAt(t, { eyes: "big", mouth: "flat" }, { point: true }); return { ...rig10a(t), mood: "street", center: V(0.5, 0, 0.5), shadow: 2 }; }
const rig10b = makeRig([{ t: C(tPerfectly), c: FR(rockW().add(V(0, 0.15, 0)), 0.95, 16, 46, 38) }, { t: CUT(11) + 0.1, c: FR(rockW().add(V(0, 0.15, 0)), 0.85, 12, 48, 38) }]);
function setup10b(t) { streetBase(t, { tow: 2, banker: false, open: 1 }); demo.userData.manual.visible = false; const b = t > tPerfectly ? Math.max(0, 1 - (t - tPerfectly) / 0.2) : 0; demo.userData.rock.position.y = 0.17 - 0.012 * b; burst(sparkle, t, tPerfectly, V(-0.32, 1.05, 0.14), { life: 0.6, spread: 0.12, rise: 0.12, size: 0.05, op: 1, stagger: 0.3 }); return { ...punch(rig10b(t), t, tPerfectly - 0.04, 0.1, 0.1), mood: "street", center: V(0.5, 0, 0.5), shadow: 2, focus: 0.6 }; }

// ================================================================== lines 11-12 (laughing, wallets, lines, TV, boxes fly)
const rig11a = makeRig([{ t: CUT(11) - 0.1, c: cam(V(2.8, 4.4, 5.8), V(-0.2, 0.9, 0.3), 50) }, { t: C(tReaches), c: cam(V(2.3, 3.9, 5.0), V(-0.2, 0.95, 0.3), 48) }]);
function setup11a(t) {
  streetBase(t, { tow: 2, banker: false, open: 1 }); demo.userData.manual.visible = false;
  crowdRing(t, (i) => ({ eyes: "happy", mouth: Math.floor(t * 8 + i) % 2 ? "grin" : "talkA", brow: 0.5 }), { laugh: t > tLaughing - 0.6, toCam: 0.85 });
  kidAt(t, { eyes: "happy", mouth: "grin" }, { point: true });
  poseAt(gary, HERO, 0, { lh: [-0.3, 1.1, 0.3], rh: [0.3, 1.1, 0.3] }); face(gary, t, 0.3, { eyes: "happy", mouth: "smirk", brow: 0.3 });
  return { ...rig11a(t), mood: "street", center: V(0, 0, 0.5), shadow: 6 };
}
const rig11b = makeRig([{ t: C(tReaches), c: FR(tg(0.6, 1.4, 1.3), 3.4, 158, 22, 46) }, { t: CUT(12) + 0.1, c: FR(tg(0.6, 1.4, 1.3), 3.0, 162, 22, 46) }]);
function setup11b(t) {
  streetBase(t, { tow: 2, banker: false }); crowdRing(t, (i) => ({ eyes: "big", mouth: "grin", brow: 0.6 }), { wallet: true, toCam: 0 });
  burst(cashFx, t, tWallets - 0.1, V(0, 1.6, 1.0), { life: 0.9, spread: 1.0, rise: 0.6, size: 0.1, op: 1, stagger: 0.5 });
  return { ...punch(rig11b(t), t, tWallets - 0.04, 0.1, 0.1), mood: "street", center: V(0, 0, 1), shadow: 4 };
}
const LINE = (i) => V(1.6 + i * 0.75, 0, 0.75 + 0.12 * Math.sin(i * 2));
function crowdLine(t) { crowd.forEach((c, i) => { const p = LINE(i); poseAt(c, p, -PI / 2 + 0.2 * Math.sin(i), { rh: [0.25, 1.35, 0.3], lh: [-0.3, 0.98, 0.1] }); face(c, t, 0.2 + i * 0.3, { eyes: "happy", mouth: "smile" }); }); }
const rig12a = makeRig([{ t: CUT(12) - 0.1, c: cam(V(-2.5, 5.0, 6.0), V(3.0, 0.8, 0.6), 50) }, { t: C(tTv), c: cam(V(-2.0, 4.4, 5.0), V(3.2, 0.9, 0.6), 50) }]);
function setup12a(t) { streetBase(t, { tow: 2, banker: false }); crowdLine(t); poseAt(gary, HERO, 0, { lh: [-0.3, 1.1, 0.3], rh: [0.35, 1.2, 0.4] }); face(gary, t, 0.3, { eyes: "happy", mouth: "grin" }); return { ...rig12a(t), mood: "street", center: V(2, 0, 1), shadow: 8 }; }
const TV = V(1.95, 0, 2.3), TV_RY = facing(V(1.95, 0, 2.3), V(-0.6, 0, 1.2));
const rig12b = makeRig([{ t: C(tTv), c: FR(TV.clone().add(V(0, 1.6, 0)), 3.0, (TV_RY * 180 / PI) + 50, 6, 44) }, { t: C(tBoxes), c: FR(TV.clone().add(V(0, 1.6, 0)), 2.6, (TV_RY * 180 / PI) + 44, 6, 44) }]);
function setup12b(t) {
  streetBase(t, { tow: 2, banker: false }); crowdLine(t);
  poseAt(tvman, TV, TV_RY, { rh: [0.34, 1.62, 0.12], lh: [0.12, 1.55, 0.35] }); face(tvman, t, 0.4, { eyes: "squint", mouth: "flat", brow: -0.2 });
  tvcam.visible = true; tvcam.position.copy(tvman.root.localToWorld(V(0.48, 1.78, 0.1))); tvcam.rotation.set(0, TV_RY, 0);
  poseAt(gary, HERO, 0, { lh: [-0.3, 1.1, 0.3], rh: [0.35, 1.75, 0.2] }); face(gary, t, 0.3, { eyes: "happy", mouth: "grin", brow: 0.4 });
  return { ...punch(rig12b(t), t, tTv - 0.04, 0.1, 0.1), mood: "street", center: V(0, 0, 1), shadow: 4 };
}
const rig12c = makeRig([{ t: C(tBoxes), c: FR(tg(0.2, 1.4, 0.2), 5.6, 18, 28, 48) }, { t: CUT(13) + 0.1, c: FR(tg(0.2, 1.4, 0.2), 5.0, 14, 28, 48) }]);
function setup12c(t) {
  streetBase(t, { tow: 2, banker: false }); crowdRing(t, (i) => ({ eyes: "happy", mouth: "grin", brow: 0.5 }), { wallet: true });
  const ph = Math.sin(t * 10); poseAt(gary, HERO, 0, { lh: [-0.35, 1.5 + 0.1 * ph, 0.35], rh: [0.35, 1.5 - 0.1 * ph, 0.35], lean: 0.05 }); face(gary, t, 0.3, { eyes: "happy", mouth: "grin", brow: 0.5 });
  flyBoxes.forEach((b, i) => { const u = ((t - tBoxes + i * 0.22) % 1.3) / 1.3; if (t < tBoxes - 0.2 - i * 0.05) { b.visible = false; return; } b.visible = true; const tx = RING[i % 6]; b.position.set(lerp(0, tx.x, u), 1.4 + 1.2 * Math.sin(PI * u), lerp(-0.2, tx.z, u)); b.rotation.set(u * 4, u * 3 + i, 0); });
  burst(cashFx, t, tBoxes, V(0, 1.6, 0.6), { life: 1.0, spread: 1.4, rise: 0.8, size: 0.1, op: 1, stagger: 0.6 });
  return { ...punch(rig12c(t), t, tFly - 0.04, 0.1, 0.1), mood: "street", center: V(0, 0, 0.5), shadow: 5 };
}

// ================================================================== line 13 (the puppies eat the sign)
function puppiesChew(t, bites) { dogs.forEach((d, i) => { d.position.set(aFrame.position.x - 0.35 + i * 0.35, 0, aFrame.position.z - 0.32 - (i % 2) * 0.12); d.rotation.y = -PI / 2 + 0.25 * (i - 1); dogAnim(d, t, i, { chew: true }); }); redrawBoard(rivalSign, String(bites)); }
const rig13a = makeRig([{ t: CUT(13) - 0.1, c: FR(tg(0.85, 0.2, SHOP_Z - 1.5), 5.0, 180 + 18, 10, 46) }, { t: C(tChew), c: FR(tg(0.85, 0.2, SHOP_Z - 1.5), 4.5, 180 + 14, 10, 46) }]);
function setup13a(t) {
  streetBase(t, { tow: 2, banker: false });
  dogs.forEach((d, i) => { const u = clamp((t - (CUT(13) + i * 0.15)) / 0.8); d.position.set(lerp(-0.2 + i * 0.55, aFrame.position.x - 0.35 + i * 0.35, u), lerp(0.55, 0, Math.min(1, u * 1.5)), lerp(SHOP_Z - 0.25, aFrame.position.z - 0.32, u)); d.rotation.y = -PI / 2 - 0.4; dogAnim(d, t, i); });
  rivalChair(t, { eyes: "dot", mouth: "flat", brow: 0.4, look: { x: -0.6, y: 0 } }, false); bucketAtRival();
  return { ...punch(rig13a(t), t, tPuppies - 0.04, 0.08, 0.1), mood: "street", center: V(0, 0, 10), shadow: 4 };
}
const rig13b = makeRig([{ t: C(tChew), c: FR(signW().add(V(0, -0.55, 0)), 3.2, 180 + 22, 22, 44) }, { t: C(tSign13), c: FR(signW().add(V(0, -0.52, 0)), 2.9, 180 + 16, 22, 44) }]);
function setup13b(t) { streetBase(t, { tow: 2, banker: false }); const b = Math.min(4, Math.floor(clamp((t - tChew) / 1.1) * 5)); puppiesChew(t, b); burst(chips, t, tChew, signW().add(V(0, -0.3, -0.2)), { life: 0.6, spread: 0.5, rise: 0.35, size: 0.06, op: 1, stagger: 0.8, gravity: 0.8 }); rivalChair(t, { eyes: "wide", mouth: "o", brow: 1.0 }, false); bucketAtRival(); return { ...punch(rig13b(t), t, tChew - 0.04, 0.1, 0.1), mood: "street", center: V(0, 0, 10), shadow: 3 }; }
const rig13c = makeRig([{ t: C(tSign13), c: FR(rivHead(), 2.2, rivAz, 4, 42) }, { t: CUT(14) + 0.1, c: FR(rivHead(), 1.9, rivAz, 4, 42) }]);
function setup13c(t) { streetBase(t, { tow: 2, banker: false }); puppiesChew(t, 5); rivalChair(t, { eyes: "wide", mouth: Math.floor(t * 9) % 2 ? "shout" : "wavy", brow: 1.0, sweat: true }, false); rival.pose(P({ hipY: 0.48, lean: -0.1, lf: [-0.14, 0.05, 0.5], rf: [0.14, 0.05, 0.55], kpoleL: [0, 1, 0.4], kpoleR: [0, 1, 0.4], lh: [-0.2, 2.05, 0.05], rh: [0.2, 2.05, 0.05], lpole: [-1, 0, 0], rpole: [1, 0, 0] })); bucket.position.copy(RIV).add(V(0.35, 0.02, 0.25)); bucket.rotation.set(PI / 2, 0, 0.5); burst(popcorn, t, C(tSign13), RIV.clone().add(V(0.3, 0.3, 0.3)), { life: 0.8, spread: 0.5, rise: 0.2, size: 0.05, op: 1, stagger: 0.2 }); return { ...punch(rig13c(t), t, tSign13 - 0.04, 0.12, 0.1), mood: "street", center: RIV, shadow: 3 }; }

// ================================================================== line 14 (the numbers)
const rig14a = makeRig([{ t: CUT(14) - 0.1, c: FR(SW(0, 1.5, 0), 5.2, 0, 6, 46) }, { t: C(tSold), c: FR(SW(0, 1.5, 0), 4.6, 8, 6, 46) }]);
function setup14a(t) { stageBase(t); const c = rig14a(t); showPop(penny, t, tPenny - 0.1, 1); penny.position.set(-0.85, 1.7, 0.8); penny.rotation.set(0, t * 2, 0); return { ...zoomIn(punch(c, t, tPenny - 0.04, 0.1, 0.1), t, CUT(14), 0.2, 0.3), mood: "stage", center: SW(0, 0, 0), shadow: 5 }; }
const rig14b = makeRig([{ t: C(tSold), c: FR(SW(0, 1.7, 0), 5.6, -6, 8, 48) }, { t: CUT(15) + 0.1, c: FR(SW(0, 1.7, 0), 5.5, 0, 8, 48) }]);
function setup14b(t) {
  stageBase(t); const c = rig14b(t);
  penny.visible = true; penny.scale.setScalar(0.7); penny.position.set(-0.55, 2.05, 0.8); penny.rotation.set(0, t * 2, 0);
  counterB.visible = true; counterB.scale.setScalar(0.78); counterB.position.set(0, 2.95, 0.3); counterB.lookAt(c.pos);
  const n = Math.floor(lerp(0, 1500000, sstep(tSold, tMillion + 0.3, t)) / 1000) * 1000; redrawBoard(counterB, n.toLocaleString("en-US"));
  showPop(priceTag, t, tFour - 0.1, 0.55); priceTag.position.set(0.55, 2.05, 0.8); priceTag.lookAt(c.pos);
  stageBoxes.forEach((b, i) => { const u = ((t - tSold) * 0.7 + i / 10) % 1; b.visible = t > tSold; b.position.set(-2.4 + (i % 5) * 1.2, 4.5 - u * 5, -1.0 - (i % 2) * 0.6); b.rotation.set(u * 3, i, u * 2); });
  if (t > tMillion) burst(confetti, t, tMillion, V(0, 3.2, 0.4), { life: 1.1, spread: 2.0, rise: 0.8, size: 0.12, op: 1, stagger: 0.3 });
  return { ...punch(punch(c, t, tMillion - 0.04, 0.1, 0.1), t, tFour - 0.04, 0.08, 0.1), mood: "stage", center: SW(0, 0, 0), shadow: 5 };
}

// ================================================================== lines 15-16 (the bank man buys three; the ending)
const rig15 = makeRig([{ t: CUT(15) - 0.1, c: FR(tg(0.75, 1.45, 0.3), 4.6, 32, 8, 46) }, { t: CUT(16) + 0.1, c: FR(tg(0.75, 1.5, 0.3), 4.0, 26, 8, 46) }]);
function setup15(t) {
  streetBase(t, { tow: 2, banker: false });
  const B = V(0.95, 0, 0.75); poseAt(banker, B, facing(B, V(3, 0, 3.6)), { lh: [0.3, 1.0, 0.32], rh: [0.62, 1.0, 0.22], lean: -0.05, side: -0.08 }); face(banker, t, 0.8, t > tThree - 0.2 ? { eyes: "happy", mouth: "grin", brow: 0.4, blush: true } : { eyes: "dot", mouth: "smile", brow: 0.2 });
  const n = t > tThree - 0.3 ? 3 : t > tMan15 ? 2 : 1;
  bankBoxes.forEach((b, i) => { b.visible = i < n; const hm = banker.handWorld("r").add(banker.handWorld("l")).multiplyScalar(0.5); b.position.copy(hm).add(V(0, 0.0 + i * 0.235, 0)); b.rotation.set(0, facing(B, V(3, 0, 3.6)), 0.04 * (i - 1)); });
  poseAt(gary, HERO, 0, { lh: [-0.3, 1.1, 0.3], rh: [0.3, 1.4, 0.4] }); face(gary, t, 0.3, { eyes: "smug", mouth: "smirk", brow: 0.3, look: { x: 0.6, y: 0 } });
  return { ...punch(rig15(t), t, tThree - 0.04, 0.12, 0.1), mood: "street", center: V(0.5, 0, 0.5), shadow: 4 };
}
// 16a: the rock beside an untouched dog bowl — the puppy begs, the rock needs nothing
const bowl = cyl(0.12, 0.09, 0.07, M.std(0xe82a2a, { roughness: 0.4 }), 0, 0, 0, street, 36); bowl.visible = false;
const rig16a = makeRig([{ t: CUT(16) - 0.1, c: FR(tg(0.0, 1.0, 0.22), 2.3, 0, 22, 42) }, { t: C(tNever), c: FR(tg(0.0, 1.0, 0.22), 2.0, -4, 22, 42) }]);
function setup16a(t) {
  streetBase(t, { tow: 2, banker: false, open: 1 }); demo.userData.manual.visible = false; bowl.visible = true; bowl.position.set(0.0, 0.86, 0.3);
  const d = dogs[0]; d.position.set(0.32, 0.825, 0.3); d.visible = true; d.rotation.y = PI - 0.15; dogAnim(d, t, 0); d.userData.head.rotation.z = 0.25;
  burst(sparkle, t, tPet16, V(-0.32, 1.05, 0.14), { life: 0.6, spread: 0.12, rise: 0.12, size: 0.05, op: 1, stagger: 0.6 });
  return { ...rig16a(t), mood: "street", center: V(0, 0, 0), shadow: 2 };
}
const rig16b = makeRig([{ t: C(tNever), c: FR(garyHead().add(V(0.1, -0.3, 0.1)), 3.8, -8, 8, 46) }, { t: tSub - 0.1, c: FR(garyHead().add(V(-0.1, -0.35, 0.15)), 3.7, -6, 8, 46) }, { t: DUR, c: FR(garyHead().add(V(-0.2, -0.15, 0.25)), 4.8, -4, 8, 48) }]);
function setup16b(t) {
  streetBase(t, { tow: 2, banker: false, sub: true, bites: 5 }); bowl.visible = false; puppiesChew(t, 5);
  poseAt(gary, HERO, -0.1, {});
  const reach = sstep(tSub - 0.3, tSub - 0.02, t), press = t > tSub ? Math.max(0, 1 - (t - tSub) / 0.25) : 0;
  const bw = gary.root.worldToLocal(subBtn.localToWorld(V(0, 0.16 - 0.05 * press, 0)));
  subDome.position.y = 0.06 - 0.04 * press;
  gary.pose(P({ rh: [0.3, 1.6, 0.35], lh: [lerp(-0.3, bw.x, reach), lerp(0.98, bw.y, reach), lerp(0.1, bw.z, reach)], lean: 0.2 * reach, rpole: [0.7, -0.4, -0.4], lpole: [-0.7, -0.3, -0.3] }));
  face(gary, t, 0.3, t > tSub ? { eyes: "happy", mouth: "grin", brow: 0.6 } : t > tFeeding - 0.1 ? { eyes: "wink", mouth: "grin", brow: 0.5 } : { eyes: "smug", mouth: "smirk", brow: 0.3 });
  // a fan of cash in his raised hand
  burst(cashFx, t, C(tNever), gary.handWorld("r").add(V(0, 0.1, 0)), { life: 1.2, spread: 0.3, rise: 0.4, size: 0.08, op: 1, stagger: 1.0 });
  if (t > tSub) burst(subFx, t, tSub, subBtn.position.clone().add(V(0, 0.18, 0)), { life: 0.9, spread: 0.6, rise: 0.7, size: 0.08, op: 1, stagger: 0.3 });
  const c = rig16b(t); showPop(subSign, t, tSub + 0.05, 0.5); subSign.position.set(c.look.x, 2.5, 0.35); subSign.lookAt(c.pos);
  return { ...punch(punch(c, t, tFeeding - 0.04, 0.06, 0.12), t, tSub - 0.03, 0.08, 0.12), mood: "street", center: V(0, 0, 0), shadow: 4 };
}

// ================================================================== thumbnail (?thumb)
const THUMB = new URLSearchParams(location.search).has("thumb");
const thumbSeg = { t0: -1, t1: 1e9, show: [street], flash: 0, push: 0, hand: 0, setup: (t) => {
  streetBase(2, { tow: 2 }); garyPoke(2, { eyes: "squint", mouth: "tongue", brow: -0.6, look: { x: 0.2, y: -0.7 } });
  return { ...FR(tg(0.1, 1.4, -0.3), 3.2, 24, 8, 46), mood: "street", center: V(0, 0, 0), shadow: 4 };
} };
function thumbText() {
  const g = octx; g.save(); g.textAlign = "center"; g.lineJoin = "round";
  const line = (txt, y, size, fill, stroke = "#14110f", sw = 0.2, rot = 0) => { g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, sans-serif`; g.lineWidth = size * sw; g.strokeStyle = stroke; g.strokeText(txt, 0, 0); g.fillStyle = fill; g.fillText(txt, 0, 0); g.restore(); };
  line("HE SOLD ROCKS", H * 0.09, 120, "#ffffff");
  line("IN A BOX…", H * 0.16, 110, "#ffd23f");
  line("AND GOT RICH 💰", H * 0.235, 96, "#7aff8a", "#14110f", 0.2, -0.04);
  g.restore();
}

// ================================================================== ONE continuous street take (lines 1-13)
// The user wants very few cuts: the whole street story is a single moving camera that cranes, pans and pushes
// from beat to beat. Character state runs on one timeline so nothing pops between beats.
const K = (t, tgt, d, az, el, fov = 46) => ({ t, c: FR(tgt, d, az, el, fov) });
function pulse(c, t, tp, a, dur = 0.45) { const u = (t - tp) / dur; if (u > 0 && u < 1) { const k = u < 0.2 ? easeOut(u / 0.2) : 1 - easeIO((u - 0.2) / 0.8); c.fov *= 1 - a * k; } return c; }
const tvAz = TV_RY * 180 / PI;
const takeA = makeRig([
  K(-0.2, tg(0, 1.2, -0.35), 2.0, 18, 26, 44),
  K(tRock1, tg(0, 1.3, -0.3), 2.6, 24, 22, 44),
  K(tPacked + 0.25, tg(0.4, 1.1, 0.6), 5.8, 14, 30, 50),
  K(tBank1 + 0.15, tg(3.3, 1.1, 2.6), 6.2, 18, 18, 48),
  K(tCar + 0.2, tg(3.5, 1.2, 2.6), 5.5, 14, 15, 48),
  K(LS(2) + 0.35, tg(-0.3, 1.6, -0.7), 4.3, -22, 10, 44),
  K(tIts, tg(-0.35, 1.72, -0.7), 3.3, -28, 7, 42),
  K(LS(3) - 0.05, tg(-0.3, 1.75, -0.7), 2.9, -24, 6, 42),
  K(tRead, tg(-0.12, 1.72, -0.55), 3.2, 4, 8, 44),
  K(LS(4) + 0.4, tg(-0.32, 0.95, 0.14), 1.95, 8, 55, 42),
  K(LS(5) - 0.1, tg(-0.32, 0.95, 0.14), 1.55, 2, 60, 42),
  K(LS(5) + 0.55, tg(-0.4, 1.8, 4.5), 4.0, 120, 26, 50),
  K(tPet5 + 0.1, rivHead(), 3.5, rivAz - 16, 8, 44),
  K(LS(6) - 0.1, rivHead(), 3.0, rivAz - 10, 6, 44),
  K(LS(6) + 0.45, signW().add(V(0, -0.45, 0)), 3.8, 194, 6, 44),
  K(LS(7) - 0.15, signW().add(V(0, -0.42, 0)), 3.4, 190, 6, 44),
  K(LS(7) + 0.4, rivHead().add(V(0, -0.1, 0)), 2.8, rivAz + 24, 8, 44),
  K(LS(8) - 0.1, rivHead().add(V(0, -0.1, 0)), 2.4, rivAz + 30, 8, 44),
  K(tDay + 0.2, tg(0, 0.9, 0.3), 6.6, 10, 35, 48),
  K(LS(9) - 0.05, tg(0, 1.2, -0.2), 4.4, 6, 22, 46),
  K(tKid + 0.4, tg(-0.6, 1.05, 0.3), 3.0, 40, 14, 44),
  K(tReads, kidHead(), 2.0, 100, 6, 42),
  K(tSit, kidHead(), 1.65, 108, 4, 42),
  K(LS(10) + 0.3, rockW().add(V(0, 0.12, 0)), 1.3, 40, 36, 40),
  K(tPerfectly, rockW().add(V(0, 0.15, 0)), 0.95, 22, 46, 38),
  K(LS(11) - 0.05, rockW().add(V(0, 0.15, 0)), 0.85, 16, 48, 38),
  K(LS(11) + 1.3, tg(-0.2, 1.0, 0.4), 5.0, 30, 34, 50),
  K(tReaches, tg(0.2, 1.2, 0.6), 4.3, 20, 26, 48),
  K(LS(12) + 0.7, tg(0.3, 1.0, 0.5), 7.0, 24, 34, 50),
  K(tTv + 0.45, tg(1.0, 1.35, 1.7), 4.6, 22, 20, 46),
  K(tBoxes + 0.25, tg(0.2, 1.4, 0.2), 5.7, 16, 28, 48),
  K(LS(13) + 0.35, tg(0.5, 1.6, 6.0), 5.0, 120, 30, 50),
  K(tPuppies + 0.25, tg(0.85, 0.2, SHOP_Z - 1.5), 4.9, 198, 10, 46),
  K(tChew + 0.35, signW().add(V(0, -0.55, 0)), 3.1, 200, 22, 44),
  K(tSign13 + 0.2, rivHead(), 2.1, rivAz, 4, 42),
  K(CUT(14) + 0.2, rivHead(), 1.9, rivAz, 4, 42),
]);
const WALKZ = (i) => -1.75 - (i % 3) * 0.28;
function walkers(t, f) {
  crowd.forEach((c, i) => {
    const dir = i % 2 ? 1 : -1, speed = 0.9 + (i % 3) * 0.15, x = ((i * 3.3 + t * speed * dir + 40) % 18) - 9;
    poseAt(c, V(x, 0, WALKZ(i)), dir > 0 ? PI / 2 : -PI / 2, {}); c.pose(walkPose(t * 6.2 + i, 1)); face(c, t, 0.2 + i * 0.3, f(i));
  });
}
function garyIdle(t, f, hands = 0.86) { poseAt(gary, HERO, 0, { lh: [-0.25, hands, 0.35], rh: [0.25, hands, 0.35] }); face(gary, t, 0.3, f); }
function streetTake(t) {
  const L = (n) => LS(n);
  streetBase(t, { tow: t < L(4) ? sstep(tBank1, tCar + 0.3, t) : 2, banker: false, open: easeOut(clamp((t - (tBox4 - 0.3)) / 0.4)), bites: 0 });
  // the demo box's contents pop in on line 4 and stay
  if (t < L(5)) { const sp = showPopGroup(demo.userData.straw, t, tStraw - 0.1), r = popIn(t, tRock4 - 0.1, 0.3), m = popIn(t, tTraining - 0.1, 0.3); demo.userData.rock.visible = r > 0.01 && t > tBox4 - 0.2; demo.userData.rock.scale.setScalar(Math.max(0.01, r)); demo.userData.manual.visible = m > 0.01 && t > tBox4 - 0.2; demo.userData.manual.scale.setScalar(Math.max(0.01, m)); if (t < tBox4 - 0.2) demo.userData.straw.visible = false; }
  if (t > tOpens + 0.3) demo.userData.manual.visible = false;
  // the bank man and his tow truck (gone once the camera dives into the box)
  if (t < L(4)) bankerAtCar(t, t > tBank1 ? { eyes: "smug", mouth: "grin", brow: -0.4 } : undefined);
  if (t > tBank1 && t < tCar + 1) burst(dust, t, tBank1 + 0.1, V(3.3, 0.2, 2.9), { life: 0.9, spread: 0.6, rise: 0.25, size: 0.4, op: 0.5, stagger: 0.4 });
  // Gary
  if (t < tRead - 0.25) garyPoke(t, t < L(2) ? { eyes: "squint", mouth: "tongue", brow: -0.8, look: { x: 0.2, y: -0.7 } } : { eyes: "dot", mouth: "flat", look: { x: 0, y: -0.7 } }, { holes: Math.floor(clamp((t + 0.1) / 1.4) * 10) });
  else if (t < L(4) + 0.3) {
    poseAt(gary, HERO, 0, {}); const up = easeOut(clamp((t - (tRead - 0.25)) / 0.3));
    gary.pose(P({ lh: [lerp(-0.2, -0.32, up), lerp(1.1, 1.75, up), 0.3], rh: [0.15, 1.12, 0.35], lean: 0.15, nod: 0.3, lpole: [-0.7, -0.4, -0.4] }));
    face(gary, t, 0.3, { eyes: "dot", mouth: "flat", brow: -0.3, look: { x: 0, y: -0.8 } });
    work.visible = true; work.position.set(0.0, 1.05, -0.32); carrierOpen(work, 0);
    manualBig.visible = true; manualBig.scale.setScalar(1.5); manualBig.position.copy(gary.handWorld("l")).add(V(0, 0.25, 0.06)); manualBig.rotation.set(0, 0.35, 0.05);
  } else if (t < L(5)) garyIdle(t, { eyes: "dot", mouth: "smile", brow: 0.2 });
  else if (t < L(8)) garyPoke(t, { eyes: "squint", mouth: "tongue", brow: -0.6 });
  else if (t < L(11)) garyIdle(t, { eyes: "dot", mouth: "flat", brow: 0.3, look: t > L(9) ? { x: -0.7, y: -0.2 } : { x: Math.sin(t * 2) * 0.5, y: 0 } });
  else if (t < L(12)) { poseAt(gary, HERO, 0, { lh: [-0.3, 1.1, 0.3], rh: [0.3, 1.1, 0.3] }); face(gary, t, 0.3, { eyes: "happy", mouth: "smirk", brow: 0.3 }); }
  else { const ph = Math.sin(t * 10); poseAt(gary, HERO, 0, { lh: [-0.35, 1.5 + 0.1 * ph, 0.35], rh: [0.35, 1.5 - 0.1 * ph, 0.35], lean: 0.05 }); face(gary, t, 0.3, { eyes: "happy", mouth: "grin", brow: 0.5 }); }
  // the friend: walks in, grabs the collar, then stays as a bystander
  const PRE = FRIEND.clone().add(V(-0.35, 0, 0.25)), BY = FRIEND.clone().add(V(-0.2, 0, 0.12));
  if (t > L(2) - 0.9 && t < tGrabbed - 0.1) { const u = clamp((t - (L(2) - 0.9)) / 0.8); poseAt(friend, PRE.clone().add(V(-1.6 * (1 - u), 0, 0.3 * (1 - u))), 0.3, {}); friend.pose(u < 1 ? walkPose(t * 8, 1) : P({ lh: [-0.25, 1.5, 0.35], rh: [0.25, 1.5, 0.35] })); face(friend, t, 0.5, { eyes: "wide", mouth: "teeth", brow: 1.0, sweat: true }); }
  else if (t >= tGrabbed - 0.1 && t < tRead - 0.1) friendGrab(t, t > tIts - 0.05 && t < L(3));
  else if (t >= tRead - 0.1) { poseAt(friend, BY, 0.4, t > L(11) ? { lh: [-0.2, 1.05, 0.25], rh: [0.2, 1.05, 0.25], lean: 0.12 } : { lh: [-0.25, 1.4, 0.3], rh: [0.25, 1.4, 0.3] }); face(friend, t, 0.5, t > L(11) ? { eyes: "happy", mouth: "grin", brow: 0.5 } : t > L(8) ? { eyes: "squint", mouth: "smirk", brow: -0.4 } : { eyes: "big", mouth: "o", brow: 0.8 }); }
  // the street crowd: walking past until the laugh, then gathered around the table
  if (t < L(11)) walkers(t, (i) => t > L(8) && t < L(9) + 0.5 ? { eyes: "closed", mouth: "flat" } : { eyes: "dot", mouth: "smile" });
  else if (t < tReaches) crowdRing(t, (i) => ({ eyes: "happy", mouth: Math.floor(t * 8 + i) % 2 ? "grin" : "talkA", brow: 0.5 }), { laugh: true, toCam: 0.85 });
  else crowdRing(t, (i) => ({ eyes: "big", mouth: "grin", brow: 0.6 }), { wallet: true, toCam: 0.7 });
  if (t > tWallets - 0.1 && t < tWallets + 1.4) burst(cashFx, t, tWallets - 0.1, V(0, 1.6, 1.0), { life: 0.9, spread: 1.0, rise: 0.6, size: 0.1, op: 1, stagger: 0.5 });
  // the kid
  if (t > L(9) - 0.1) {
    const arrive = clamp((t - L(9)) / 0.7);
    if (arrive < 1) { kidAt(t, { eyes: "big", mouth: "smile" }); kid.root.position.copy(KID.clone().add(V(-1.4 * (1 - arrive), 0, 0.5 * (1 - arrive)))); kid.root.updateMatrixWorld(true); }
    else if (t < tOpens + 0.3) kidAt(t, { eyes: "big", mouth: "o" }, { open: true });
    else if (t < tSit) kidAt(t, { eyes: "squint", mouth: "talkA", brow: -0.3, look: { x: 0, y: -0.6 } }, { read: true });
    else if (t < L(11)) kidAt(t, t < L(10) ? { eyes: "squint", mouth: "shout", brow: -0.9 } : { eyes: "big", mouth: "flat" }, { point: true });
    else kidAt(t, { eyes: "happy", mouth: "grin" }, { point: true });
  }
  if (t > tPerfectly && t < tPerfectly + 0.8) { const b = Math.max(0, 1 - (t - tPerfectly) / 0.2); demo.userData.rock.position.y = 0.2 - 0.012 * b; burst(sparkle, t, tPerfectly, V(-0.32, 1.05, 0.14), { life: 0.6, spread: 0.12, rise: 0.12, size: 0.05, op: 1, stagger: 0.3 }); }
  // TV crew walks in, boxes fly
  if (t > L(12) - 0.3) { const u = clamp((t - (L(12) - 0.3)) / 0.9); const p = TV.clone().add(V(-2.4 * (1 - u), 0, 0.6 * (1 - u))); poseAt(tvman, p, TV_RY, { rh: [0.34, 1.62, 0.12], lh: [0.12, 1.55, 0.35] }); if (u < 1) { const w = walkPose(t * 7, 0.8); tvman.pose(Object.assign(w, { rh: [0.34, 1.62, 0.12], lh: [0.12, 1.55, 0.35] })); } face(tvman, t, 0.4, { eyes: "squint", mouth: "flat", brow: -0.2 }); tvcam.visible = true; tvcam.position.copy(tvman.root.localToWorld(V(0.48, 1.78, 0.1))); tvcam.rotation.set(0, TV_RY, 0); }
  if (t > tBoxes - 0.3) { flyBoxes.forEach((b, i) => { const u = ((t - tBoxes + i * 0.22) % 1.3) / 1.3; if (t < tBoxes - 0.2 - i * 0.05) { b.visible = false; return; } b.visible = true; const tx = RING[i % 6]; b.position.set(lerp(0, tx.x, u), 1.4 + 1.2 * Math.sin(PI * u), lerp(-0.2, tx.z, u)); b.rotation.set(u * 4, u * 3 + i, 0); }); burst(cashFx, t, tBoxes, V(0, 1.6, 0.6), { life: 1.0, spread: 1.4, rise: 0.8, size: 0.1, op: 1, stagger: 0.6 }); }
  // the rival across the road
  if (t > L(5) && t < L(6) && t > tLaughed - 0.1) { rivalChair(t, { eyes: "happy", mouth: Math.floor(t * 9) % 2 ? "grin" : "talkA", brow: 0.6 }, false); rival.torso.rotation.x = -0.28 - 0.08 * Math.abs(Math.sin(t * 12)); }
  else if (t > L(6) && t < L(7)) rivalChair(t, { eyes: "smug", mouth: "grin", brow: 0.6 });
  else if (t > L(7) && t < L(8)) { rivalChair(t, { eyes: t > tBankrupt - 0.1 ? "happy" : "smug", mouth: t > tBankrupt - 0.1 ? "grin" : "smirk", brow: 0.6 }); burst(popcorn, t, L(7) + 0.2, rival.handWorld("r").add(V(0, 0.08, 0)), { life: 0.9, spread: 0.12, rise: 0.5, size: 0.05, op: 1, stagger: 1.2, gravity: 0.6 }); }
  else if (t > L(12) && t < L(13)) rivalChair(t, { eyes: "dot", mouth: "frown", brow: 0.4, look: { x: 0.5, y: 0 } }, false);
  else if (t > L(13)) {
    if (t < tSign13) rivalChair(t, { eyes: t > tChew ? "wide" : "dot", mouth: t > tChew ? "o" : "flat", brow: t > tChew ? 1 : 0.4, look: { x: -0.6, y: 0 } }, false);
    else { rivalChair(t, { eyes: "wide", mouth: Math.floor(t * 9) % 2 ? "shout" : "wavy", brow: 1.0, sweat: true }, false); rival.pose(P({ hipY: 0.48, lean: -0.1, lf: [-0.14, 0.05, 0.5], rf: [0.14, 0.05, 0.55], kpoleL: [0, 1, 0.4], kpoleR: [0, 1, 0.4], lh: [-0.2, 2.05, 0.05], rh: [0.2, 2.05, 0.05], lpole: [-1, 0, 0], rpole: [1, 0, 0] })); }
  }
  bucketAtRival(); if (t > tSign13) { bucket.position.copy(RIV).add(V(0.35, 0.02, 0.25)); bucket.rotation.set(PI / 2, 0, 0.5); burst(popcorn, t, tSign13, RIV.clone().add(V(0.3, 0.3, 0.3)), { life: 0.8, spread: 0.5, rise: 0.2, size: 0.05, op: 1, stagger: 0.2 }); }
  // the puppies run to the sign and eat it
  if (t > L(13)) {
    if (t < tChew) dogs.forEach((d, i) => { const u = clamp((t - (L(13) + i * 0.15)) / 0.8); d.position.set(lerp(-0.2 + i * 0.55, aFrame.position.x - 0.35 + i * 0.35, u), lerp(0.55, 0, Math.min(1, u * 1.5)), lerp(SHOP_Z - 0.25, aFrame.position.z - 0.32, u)); d.rotation.y = -PI / 2 - 0.4; dogAnim(d, t, i); });
    else { puppiesChew(t, Math.min(5, Math.floor(clamp((t - tChew) / 1.1) * 5))); burst(chips, t, tChew, signW().add(V(0, -0.3, -0.2)), { life: 0.6, spread: 0.5, rise: 0.35, size: 0.06, op: 1, stagger: 0.8, gravity: 0.8 }); }
  }
  const c = takeA(t);
  let out = c;
  [[tRock1, 0.06], [tBank1, 0.05], [tGrabbed, 0.08], [tPuppy, 0.08], [tManual, 0.07], [tLaughed, 0.06], [tMoney6, 0.06], [tBankrupt, 0.07], [tSit, 0.08], [tPerfectly, 0.07], [tWallets, 0.06], [tFly, 0.06], [tChew, 0.07], [tSign13, 0.1]].forEach(([tp, a]) => (out = pulse(out, t, tp - 0.04, a)));
  return { ...out, mood: "street", center: V(c.look.x, 0, c.look.z), shadow: 8 };
}

const takeB = makeRig([K(CUT(14) - 0.1, SW(0, 1.5, 0), 5.4, -10, 6, 46), K(tSold, SW(0, 1.6, 0), 5.2, 0, 7, 47), K(CUT(15) + 0.1, SW(0, 1.7, 0), 5.5, 10, 8, 48)]);
function stageTake(t) { const r = t < C(tSold) ? setup14a(t) : setup14b(t); const c = takeB(t); counterB.lookAt(c.pos); priceTag.lookAt(c.pos); let out = pulse(pulse(pulse(c, t, tPenny - 0.04, 0.08), t, tMillion - 0.04, 0.1), t, tFour - 0.04, 0.08); return { ...r, ...out }; }
// ================================================================== ONE continuous ending take (lines 15-16 + subscribe)
const takeC = makeRig([
  K(CUT(15) - 0.1, tg(0.75, 1.45, 0.3), 4.6, 32, 8, 46),
  K(LS(16) - 0.1, tg(0.75, 1.5, 0.3), 4.0, 26, 8, 46),
  K(LS(16) + 0.5, tg(0.05, 1.0, 0.24), 2.3, 6, 22, 42),
  K(tNever - 0.1, tg(0.0, 1.0, 0.22), 2.0, 0, 22, 42),
  K(tNever + 0.5, garyHead().add(V(0.1, -0.3, 0.1)), 3.8, -8, 8, 46),
  K(tSub - 0.1, garyHead().add(V(-0.1, -0.35, 0.15)), 3.7, -6, 8, 46),
  K(DUR, garyHead().add(V(-0.2, -0.15, 0.25)), 4.8, -4, 8, 48),
]);
function endTake(t) {
  const c0 = setup16b(t); // characters + subscribe beat
  const B = V(0.95, 0, 0.75), n = t > tThree - 0.3 ? 3 : t > tMan15 ? 2 : 1;
  poseAt(banker, B, facing(B, V(3, 0, 3.6)), { lh: [0.3, 1.0, 0.32], rh: [0.62, 1.0, 0.22], lean: -0.05, side: -0.08 });
  face(banker, t, 0.8, t > tThree - 0.2 ? { eyes: "happy", mouth: "grin", brow: 0.4, blush: true } : { eyes: "dot", mouth: "smile", brow: 0.2 });
  bankBoxes.forEach((b, i) => { b.visible = i < n; const hm = banker.handWorld("r").add(banker.handWorld("l")).multiplyScalar(0.5); b.position.copy(hm).add(V(0, i * 0.235, 0)); b.rotation.set(0, facing(B, V(3, 0, 3.6)), 0.04 * (i - 1)); });
  if (t < LS(16)) { poseAt(gary, HERO, 0, { lh: [-0.3, 1.1, 0.3], rh: [0.3, 1.4, 0.4] }); face(gary, t, 0.3, { eyes: "smug", mouth: "smirk", brow: 0.3, look: { x: 0.6, y: 0 } }); }
  // the beggar puppy at the bowl next to the rock that needs nothing
  bowl.visible = true; bowl.position.set(0.0, 0.86, 0.3);
  const d = dogs[0]; d.visible = true; d.position.set(0.32, 0.825, 0.3); d.rotation.y = PI - 0.15; dogAnim(d, t, 0); d.userData.head.rotation.z = 0.25;
  carrierOpen(demo, 1); demo.userData.manual.visible = false;
  const c = takeC(t);
  let out = pulse(pulse(pulse(c, t, tThree - 0.04, 0.1), t, tFeeding - 0.04, 0.06), t, tSub - 0.03, 0.08);
  subSign.position.set(c.look.x, 2.5, 0.35); subSign.lookAt(c.pos);
  return { ...out, mood: "street", center: V(0, 0, 0.5), shadow: 5 };
}

// ================================================================== segments + frame loop
const allSets = [street, stage];
const DBG = (f) => (t) => { const c = f(t); if (window.DBGCAM) Object.assign(c, window.DBGCAM()); return c; };
const S = (t0, t1, f, o = {}) => ({ t0, t1, show: [o.set || street], setup: DBG((t) => { resetDemo(); return f(t); }), push: o.push ?? 0.03, flash: o.flash });
installFrames({
  segments: THUMB ? [thumbSeg] : [
    S(-1, CUT(14), streetTake, { push: 0 }),
    S(CUT(14), CUT(15), stageTake, { set: stage, flash: 0.25, push: 0 }),
    S(CUT(15), DUR + 1, endTake, { flash: 0.25, push: 0 }),
  ],
  allSets, flash: true, post: THUMB ? thumbText : null,
  warm: THUMB || new URLSearchParams(location.search).has("nowarm") ? [] : [0.3, 1.8, 2.8, 3.6, 4.4, 5.5, 7, 8.5, 9.5, 11, 14.3, 16, 18, 21, 24, 25.8, 27, 28.4, 29, 30, 31, 33, 35, 36.3, 37.5, 39, 40, 41.5, 42.6, 44, 46, 48, 50, 53],
});
