// Bridge Gap: a builder saws a gap into his brand-new steel bridge ON PURPOSE. His smug neighbour builds the same bridge
// next to it with no gap and howls "Did a mouse eat your bridge?", the whole town laughs and every cart goes BUMP.
// Then a heatwave: ice cream melts, candles droop, a chicken lays an egg already fried. The neighbour struts onto his
// perfect bridge ("Now watch yours melt") - but hot steel grows, his has nowhere to go, it groans, and one degree later
// it buckles into a roller coaster. The gap just squeezes smaller, the builder's bridge stays flat (that's the bump in
// your car), and from the top of the hump: "Okay, send the mouse."
// One world, one moving take: a river canyon with two steel bridges side by side (A = the builder's, with the joint;
// B = the neighbour's, gapless, which deforms), the town street on the south bank, cafe, chicken coop, thermometer sign.
import {
  THREE, W, H, DUR, clamp, lerp, sstep, easeIO, easeOut, V, mulberry, popIn, wt, LS,
  scene, renderer, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS,
  makeStick, blinkAt, signText, makeBoard, redrawBoard, makePuffs, burst, hidePool,
  P, walkPose, cam, makeRig, installFrames, octx, out, moodTrack, LOOK, glowSprite, camera, talking,
} from "../lib/core.js";
import { surface, grime, softbox, scatter, waterPlane, setWaterTime, polyTex, polyHdri, glbModel } from "../lib/surface.js";
LOOK.skewLines = true;

const PI = Math.PI;
Object.assign(MOODS, {
  bridgeDay: { top: 0x3a8ae8, bot: 0xffe6b8, sun: 0xffe2b4, sunI: 2.75, sunDir: [9, 3.6, 7], hemiS: 0xe8f2ff, hemiG: 0x7a5a3a, hemiI: 0.5, fog: 0xcfe0f0, fogN: 90, fogF: 320, exp: 1.04, sunSky: [-0.3, 0.45, -1], stars: 0 },
  heat: { top: 0xe8783a, bot: 0xffd890, sun: 0xffb46a, sunI: 3.1, sunDir: [9, 4.2, 7], hemiS: 0xffd8a8, hemiG: 0x8a4a2a, hemiI: 0.55, fog: 0xf0b888, fogN: 80, fogF: 300, exp: 1.06, sunSky: [-0.3, 0.45, -1], stars: 0 },
});
const set = new THREE.Group(); scene.add(set);

// ================================================================== materials (Poly Haven PBR + procedural)
await polyHdri(scene, renderer, "sunflowers_puresky", { intensity: 0.22 });
const MAT = {
  cliff: await polyTex("cliff_side", [24, 2], { normal: 1.4, tint: 0xd8b890 }),
  grass: await polyTex("aerial_grass_rock", [30, 8], { normal: 1, tint: 0xb8e08a }),
  cobble: await polyTex("cobblestone_floor_01", [40, 10], { normal: 1.2, tint: 0xf4e4cc }),
  cobble2: await polyTex("cobblestone_floor_01", [2, 4], { normal: 1.2, tint: 0xf4e4cc }),
  brick: await polyTex("brick_wall_001", [2, 1.4], { normal: 1 }),
  steelA: M.std(0x1ab8a8, { roughness: 0.4, metalness: 0.55 }),
  steelB: M.std(0x8a3ad8, { roughness: 0.32, metalness: 0.6 }),
  rivet: M.std(0xd8dce4, { roughness: 0.25, metalness: 0.9 }),
  rivetB: M.std(0xffc83a, { roughness: 0.2, metalness: 0.95 }),
  concrete: M.std(0xd8d0c4, { roughness: 0.9 }),
  chrome: M.std(0xdfe4ec, { roughness: 0.15, metalness: 0.95 }),
  gold: M.std(0xffc83a, { roughness: 0.2, metalness: 0.95, emissive: 0x8a5a00, emissiveIntensity: 0.35 }),
  wood: M.std(0xb8743a, { roughness: 0.6 }),
  dark: M.std(0x1a1a1e, { roughness: 0.4 }),
  red: M.std(0xe8303a, { roughness: 0.4 }),
  white: M.std(0xfff8f0, { roughness: 0.5 }),
  yellow: M.std(0xffd23f, { roughness: 0.5 }),
  sand: M.std(0xc8a878, { roughness: 0.95 }),
};
const T = {};
T.deck = canvasTex(256, 512, (g, w, h) => { g.fillStyle = "#4a4a54"; g.fillRect(0, 0, w, h); speckle(g, w, h, 900, ["#3a3a44", "#5a5a66", "#62626e"], 1, 3, 0.6); g.fillStyle = "#ffd23f"; for (let k = 0; k < 4; k++) g.fillRect(w / 2 - 6, k * 128 + 20, 12, 80); g.fillStyle = "#f4f4f4"; g.fillRect(14, 0, 8, h); g.fillRect(w - 22, 0, 8, h); }, [1, 4]);
grime(T.deck, { amt: 0.25, seed: 5 });
MAT.deck = new THREE.MeshStandardMaterial({ map: T.deck, roughness: 0.85 });
surface(MAT.deck, { noise: 1, rough: [0.45, 0.95], bump: 2.0, seed: 8, scale: 8 });
surface(MAT.steelA, { noise: 1, rough: [0.25, 0.6], bump: 0.35, seed: 12, scale: 6 });
surface(MAT.steelB, { noise: 1, rough: [0.15, 0.5], bump: 0.3, seed: 13, scale: 6 });
surface(MAT.concrete, { noise: 1, rough: [0.7, 0.98], bump: 1.4, seed: 14, scale: 5 });
surface(MAT.wood, { height: (x, y) => 0.6 + 0.4 * Math.sin(y * 0.2 + Math.sin(x * 0.05) * 3), noise: 0.25, rough: [0.35, 0.7], bump: 1.4, seed: 15 });

// ================================================================== the canyon
const ZB = 6.8;                    // bridge ends (banks at |z| > ZB)
const BX = 7.5;                    // bridge B (the neighbour's) centre line; bridge A is at x = 0
const RIVER_Y = -5.2;
{ // banks: canyon walls with the real cliff texture, grass on the north, cobbled street on the south
  for (const s of [-1, 1]) {
    const mats = [MAT.cliff, MAT.cliff, s < 0 ? MAT.grass : MAT.cobble, MAT.cliff, s < 0 ? MAT.cliff : MAT.cliff, MAT.cliff];
    const b = new THREE.Mesh(new THREE.BoxGeometry(90, 8, 24), mats); b.position.set(4, -4, s * (ZB + 12)); b.receiveShadow = true; b.castShadow = true; set.add(b);
  }
  const floor = box(90, 1, 14, MAT.sand, 4, RIVER_Y - 1.2, 0, set); floor.receiveShadow = true;
  waterPlane(set, V(4, RIVER_Y, 0), 90, 13.8, { seed: 9, reflectivity: 0.3, scale: 5, flow: [1, 0.1], speed: 0.06 });
  // boulders along the river edges and the canyon foot
  scatter(set, new THREE.DodecahedronGeometry(0.5, 1), M.std(0xffffff, { roughness: 0.92 }), 80, (i, rn, o, col) => {
    const s = i % 2 ? 1 : -1; o.position.set(-30 + rn() * 70, RIVER_Y - 0.1 + rn() * 0.3, s * (ZB - 0.2 - rn() * 1.2)); o.scale.set(0.5 + rn() * 1.6, 0.4 + rn(), 0.5 + rn() * 1.4); o.rotation.set(rn() * 3, rn() * 3, 0);
    col.setHSL(0.08, 0.25, 0.35 + rn() * 0.25); }, { seed: 31, colors: true, shadow: true });
}
// ================================================================== bridge helpers
const RIV_GEO = new THREE.SphereGeometry(0.035, 8, 6);
function railPosts(n, parent, mat) { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.95, 0.07), mat, n); im.castShadow = true; parent.add(im); return im; }
const O3 = new THREE.Object3D();
const setI = (im, i, x, y, z, s = 1) => { O3.position.set(x, y, z); O3.rotation.set(0, 0, 0); O3.scale.setScalar(s); O3.updateMatrix(); im.setMatrixAt(i, O3.matrix); };
function abutment(x, z) { const a = box(3.8, 1.4, 1.0, MAT.concrete, x, -0.72, z, set); a.receiveShadow = true; withOutline(a, 0.01); }

// ------------------------------------------------------------------ bridge A: two halves meeting over a pier, with a finger joint
const GAP0 = 0.62, GAP1 = 0.12, HALF0 = ZB - GAP0 / 2;
const halves = [];
for (const s of [-1, 1]) {   // s = -1: north half (anchored at z = -ZB), +1: south half
  const g = new THREE.Group(); g.position.set(0, 0, s * ZB); set.add(g);
  const inner = new THREE.Group(); inner.rotation.y = s < 0 ? 0 : PI; g.add(inner);   // local +z points to the joint
  const L = HALF0;
  const deck = box(3.0, 0.3, L, MAT.deck, 0, -0.15, L / 2, inner); deck.receiveShadow = true; withOutline(deck, 0.01);
  for (const sx of [-1, 1]) {
    const gd = box(0.2, 0.7, L, MAT.steelA, sx * 1.42, -0.62, L / 2, inner); withOutline(gd, 0.01);
    const rail = box(0.08, 0.08, L, MAT.steelA, sx * 1.42, 0.95, L / 2, inner);
  }
  const posts = railPosts(2 * Math.ceil(L / 0.8), inner, MAT.steelA); let k = 0;
  for (let z = 0.2; z < L; z += 0.8) for (const sx of [-1, 1]) setI(posts, k++, sx * 1.42, 0.48, z);
  posts.count = k; posts.instanceMatrix.needsUpdate = true;
  const riv = new THREE.InstancedMesh(RIV_GEO, MAT.rivet, 400); k = 0;
  for (let z = 0.15; z < L; z += 0.32) for (const sx of [-1, 1]) for (const y of [-0.38, -0.86]) setI(riv, k++, sx * 1.53, y, z);
  riv.count = k; riv.instanceMatrix.needsUpdate = true; inner.add(riv);
  // finger plate: steel teeth sticking out of the deck end, offset so the two sides interleave
  for (let j = 0; j < 9; j++) { const x = -1.2 + j * 0.3 + (s < 0 ? 0 : 0.15); const tooth = box(0.12, 0.05, 0.24, MAT.chrome, x, -0.025, L + 0.1, inner); }
  halves.push({ g, s });
}
{ const pier = box(1.6, 5.2, 0.9, MAT.concrete, 0, RIVER_Y + 2.3, 0, set); withOutline(pier, 0.01); const cap = box(3.6, 0.3, 1.5, MAT.concrete, 0, -0.47, 0, set); withOutline(cap, 0.01); }
abutment(0, -ZB); abutment(0, ZB);
const gapAt = (t) => lerp(GAP0, GAP1, easeIO(sstep(tGroan - 0.4, tFlat + 0.2, t)));
function setGap(gp) { const k = (ZB - gp / 2) / HALF0; for (const h of halves) h.g.scale.set(1, 1, k); }

// ------------------------------------------------------------------ bridge B: one gapless span that grows, groans and buckles
const NSEG = 120, LB = 2 * ZB;
const deformables = [];
function deformBox(w, h, x, y, mat, outline = true) {
  const geo = new THREE.BoxGeometry(w, h, LB, 1, 1, NSEG); const m = mesh(geo, mat); m.position.set(x, y, 0); set.add(m); if (outline) withOutline(m, 0.01);
  deformables.push({ m, base: geo.attributes.position.array.slice() }); return m;
}
const deckB = deformBox(3.0, 0.3, BX, -0.15, MAT.deck); deckB.receiveShadow = true;
for (const sx of [-1, 1]) { deformBox(0.2, 0.7, BX + sx * 1.42, -0.62, MAT.steelB); deformBox(0.08, 0.08, BX + sx * 1.42, 0.95, MAT.gold, false); }
const postsB = railPosts(2 * 18, set, MAT.steelB), rivB = new THREE.InstancedMesh(RIV_GEO, MAT.rivetB, 2 * 2 * 44); set.add(rivB);
abutment(BX, -ZB); abutment(BX, ZB);
// hump: both ends pinned at the abutments, the middle bulges up (b = height), plus a groan shiver w
const hump = (z, b, w = 0, t = 0) => { const u = clamp((z + ZB) / LB); return b * (0.5 - 0.5 * Math.cos(2 * PI * u)) + w * Math.sin(5 * PI * u) * Math.sin(t * 38) * Math.sin(PI * u); };
let lastB = -1;
function setHump(b, w, t) {
  if (Math.abs(b - lastB) < 1e-5 && w === 0) return; lastB = b;
  for (const d of deformables) { const p = d.m.geometry.attributes.position, a = p.array; for (let i = 0; i < p.count; i++) a[i * 3 + 1] = d.base[i * 3 + 1] + hump(d.base[i * 3 + 2], b, w, t); p.needsUpdate = true; d.m.geometry.computeVertexNormals(); d.m.geometry.computeBoundingSphere(); }
  let k = 0; for (let j = 0; j < 18; j++) { const z = -ZB + 0.4 + j * 0.78; for (const sx of [-1, 1]) setI(postsB, k++, BX + sx * 1.42, 0.48 + hump(z, b, w, t), z); } postsB.instanceMatrix.needsUpdate = true;
  k = 0; for (let j = 0; j < 44; j++) { const z = -ZB + 0.2 + j * 0.31; for (const sx of [-1, 1]) for (const y of [-0.38, -0.86]) setI(rivB, k++, BX + sx * 1.53, y + hump(z, b, w, t), z); } rivB.instanceMatrix.needsUpdate = true;
}
const humpAt = (t) => 0.22 * easeIO(sstep(tGroan - 0.5, tNowhere + 0.3, t)) + 2.0 * easeOut(sstep(tRoller - 0.15, tCoaster + 0.15, t));
const shiverAt = (t) => 0.035 * (sstep(tGroan - 0.4, tGroan, t) - sstep(tCoaster + 0.4, tCoaster + 0.9, t));
const onB = (z, t) => hump(z, humpAt(t));

// ================================================================== the town (south bank) + north bank dressing
const HOUSE_COL = [0xff6a8a, 0xffd23f, 0x5ab8ff, 0x8ad83a, 0xff9a3a, 0xb88aff, 0x2ac8b8, 0xff7ab8];
for (let i = 0; i < 10; i++) {
  const x = -15 + i * 3.6, w = 3.0, h = 3.0 + (i % 3) * 0.7, d = 2.6, z = 15.2 + (i % 2) * 0.5;
  const hs = box(w, h, d, M.std(HOUSE_COL[i % 8], { roughness: 0.75 }), x, h / 2, z, set); withOutline(hs, 0.012); hs.castShadow = true;
  const roof = mesh(new THREE.ConeGeometry(w * 0.78, 1.4, 4), M.std(i % 2 ? 0xc84a3a : 0x5a4a8a, { roughness: 0.7 })); roof.rotation.y = PI / 4; roof.scale.set(1, 1, d / w); roof.position.set(x, h + 0.7, z); set.add(roof); withOutline(roof, 0.012);
  for (const wx of [-0.7, 0.7]) { const win = makeBoard(0.6, 0.7, (g, ww, hh) => { g.fillStyle = "#fff4c8"; g.fillRect(0, 0, ww, hh); g.strokeStyle = "#ffffff"; g.lineWidth = 14; g.strokeRect(0, 0, ww, hh); g.beginPath(); g.moveTo(ww / 2, 0); g.lineTo(ww / 2, hh); g.moveTo(0, hh / 2); g.lineTo(ww, hh / 2); g.stroke(); }, { frame: false, glow: 0.35, parent: set }); win.position.set(x + wx, h * 0.62, z - d / 2 - 0.02); win.rotation.y = PI; }
}
// cafe with a striped awning + table and umbrella
const CAFE = V(-4.4, 0, 11.0);
{ const c = box(3.4, 2.8, 2.4, MAT.brick, CAFE.x, 1.4, CAFE.z, set); c.castShadow = true;
  const awnT = canvasTex(256, 64, (g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#ffffff" : "#ff4a6a"; g.fillRect(k * 32, 0, 32, h); } });
  const awn = mesh(new THREE.BoxGeometry(3.6, 0.06, 1.2), new THREE.MeshStandardMaterial({ map: awnT, roughness: 0.7 })); awn.position.set(CAFE.x, 2.35, CAFE.z - 1.6); awn.rotation.x = -0.35; set.add(awn); withOutline(awn, 0.008);
  const sign = makeBoard(2.4, 0.55, (g, w, h) => { g.fillStyle = "#2a1a10"; g.fillRect(0, 0, w, h); signText(g, "☕ CAFE", w / 2, h / 2 + 4, h * 0.6, "#ffd23f", null); }, { frame: false, glow: 0.6, parent: set }); sign.position.set(CAFE.x, 2.75, CAFE.z - 1.22); sign.rotation.y = PI; }
const TABLE = V(-3.4, 0, 8.9);
{ cyl(0.45, 0.45, 0.05, MAT.white, TABLE.x, 0.78, TABLE.z, set, 24); cyl(0.04, 0.04, 0.78, MAT.dark, TABLE.x, 0.39, TABLE.z, set, 8);
  cyl(0.02, 0.02, 2.0, MAT.dark, TABLE.x, 1.0, TABLE.z, set, 6); const um = mesh(new THREE.ConeGeometry(1.1, 0.45, 12, 1, true), M.std(0x2ab8a8, { roughness: 0.6, side: THREE.DoubleSide })); um.position.set(TABLE.x, 2.05, TABLE.z); set.add(um); withOutline(um, 0.008); }
// chicken coop
const COOP = V(12.2, 0, 10.4), CHICK = V(10.9, 0, 8.6);
{ const cp = box(1.8, 1.3, 1.4, M.std(0xc8463a, { roughness: 0.8 }), COOP.x, 0.65, COOP.z, set); withOutline(cp, 0.01); const rf = mesh(new THREE.ConeGeometry(1.4, 0.7, 4), M.std(0xf4e4cc)); rf.rotation.y = PI / 4; rf.scale.set(1, 1, 0.8); rf.position.set(COOP.x, 1.65, COOP.z); set.add(rf); withOutline(rf, 0.01);
  scatter(set, new THREE.CylinderGeometry(0.02, 0.02, 0.05, 5), M.std(0xf0d878, { roughness: 0.9 }), 120, (i, rn, o) => { o.position.set(CHICK.x - 1.4 + rn() * 2.8, 0.01, CHICK.z - 0.6 + rn() * 1.8); o.rotation.set(PI / 2, 0, rn() * 6); }, { seed: 33 }); }
// thermometer sign (between the bridges, facing the canyon)
const THERMO = V(5.15, 0, 7.3);
const thermo = makeBoard(1.3, 2.9, (g, w, h, temp = 24) => {
  g.fillStyle = "#fff8ec"; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 40); g.fill(); g.lineWidth = 12; g.strokeStyle = "#14110f"; g.stroke();
  const tx = w / 2, top = 120, bot = h - 260, u = clamp((temp - 10) / 32), hot = temp >= 38;
  g.fillStyle = "#e8e8f0"; g.beginPath(); g.roundRect(tx - 34, top, 68, bot - top + 40, 34); g.fill(); g.lineWidth = 8; g.stroke();
  g.fillStyle = hot ? "#ff2a1a" : "#ff5a3a"; g.beginPath(); g.roundRect(tx - 22, bot - (bot - top - 20) * u, 44, (bot - top - 20) * u + 40, 22); g.fill();
  g.beginPath(); g.arc(tx, bot + 70, 70, 0, 7); g.fill(); g.lineWidth = 8; g.stroke();
  g.lineWidth = 6; for (let k = 0; k <= 8; k++) { const y = bot - (bot - top - 20) * k / 8; g.beginPath(); g.moveTo(tx + 40, y); g.lineTo(tx + (k % 2 ? 62 : 80), y); g.stroke(); }
  signText(g, `${temp}°C`, w / 2, h - 80, 108, hot ? "#ff2a1a" : "#14110f", "#ffffff", "700", 0.12);
  signText(g, "TODAY", w / 2, 64, 56, "#14110f", null);
}, { frame: false, glow: 0.45, parent: set, res: 1.2, state: 24 });
thermo.position.set(THERMO.x, 2.9, THERMO.z); thermo.rotation.y = PI;
{ cyl(0.06, 0.06, 1.5, MAT.dark, THERMO.x, 0.75, THERMO.z + 0.05, set, 8); }
const tempAt = (t) => Math.round(t < L(7) ? 24 : t < tHot ? lerp(26, 38, sstep(L(7), tHot - 0.3, t)) : t < tDegree ? 40 : 41);
// the neighbour's gloat sign at his bridge
{ const sg = makeBoard(2.0, 0.75, (g, w, h) => { g.fillStyle = "#8a3ad8"; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 30); g.fill(); g.lineWidth = 8; g.strokeStyle = "#ffc83a"; g.stroke(); signText(g, "✨ NO GAPS ✨", w / 2, h / 2 + 4, h * 0.42, "#ffffff", "#2a0a4a"); }, { frame: false, glow: 0.7, parent: set });
  sg.position.set(BX + 2.3, 1.7, ZB + 0.9); sg.rotation.y = PI - 0.25; cyl(0.04, 0.04, 1.3, MAT.gold, BX + 2.3, 0.65, ZB + 0.92, set, 8); }
// lamp posts + trees + bunting
for (const [x, z] of [[-1.9, 7.4], [1.9, 7.4], [BX + 2.0, -7.4], [-1.9, -7.4], [1.9, -7.4], [BX - 2.0, 7.4], [BX + 2.0, 7.4]]) { cyl(0.05, 0.06, 3.4, MAT.dark, x, 1.7, z, set, 8); const lp = mesh(new THREE.SphereGeometry(0.16, 12, 8), M.std(0xfff4c8, { emissive: 0xffe0a0, emissiveIntensity: 0.6 })); lp.position.set(x, 3.48, z); set.add(lp); }
scatter(set, new THREE.ConeGeometry(0.9, 2.2, 8), M.std(0xffffff, { roughness: 0.8 }), 34, (i, rn, o, col) => { const n = i < 20; o.position.set(-24 + rn() * 50, 1.6, n ? -(ZB + 2 + rn() * 12) : 17.5 + rn() * 5); o.scale.setScalar(0.7 + rn() * 0.7); col.setHSL(0.27 + rn() * 0.08, 0.55, 0.32 + rn() * 0.12); }, { seed: 35, colors: true, shadow: true });
scatter(set, new THREE.CylinderGeometry(0.1, 0.13, 0.9, 6), MAT.wood, 34, (i, rn, o) => { const n = i < 20; o.position.set(-24 + rn() * 50, 0.45, n ? -(ZB + 2 + rn() * 12) : 17.5 + rn() * 5); }, { seed: 35 });
scatter(set, new THREE.ConeGeometry(0.04, 0.2, 4), M.std(0xffffff, { roughness: 0.8 }), 260, (i, rn, o, col) => { o.position.set(-20 + rn() * 40, 0.1, -(ZB + 0.3 + rn() * 6)); o.rotation.set((rn() - 0.5) * 0.6, rn() * 3, 0); col.setHSL(0.27 + rn() * 0.08, 0.6, 0.3 + rn() * 0.15); }, { seed: 36, colors: true });
scatter(set, new THREE.CircleGeometry(0.06, 5), M.std(0xffffff, { roughness: 0.9, side: THREE.DoubleSide }), 70, (i, rn, o, col) => { o.position.set(-8 + rn() * 20, 0.012, ZB + 0.4 + rn() * 6); o.rotation.set(-PI / 2, 0, rn() * 6); col.setHSL(0.05 + rn() * 0.1, 0.8, 0.4); }, { seed: 37, colors: true });
{ // bunting across the south ends of both bridges
  const pts = []; for (let k = 0; k <= 24; k++) { const u = k / 24; pts.push(V(lerp(-1.9, BX + 2.0, u), 3.4 - 0.45 * Math.sin(PI * u), 7.4)); }
  const flagG = new THREE.ConeGeometry(0.13, 0.3, 3); for (let k = 0; k < 24; k++) { const f = mesh(flagG, M.std(HOUSE_COL[k % 8], { side: THREE.DoubleSide }), false, false); f.position.copy(pts[k]).add(V(0, -0.15, 0)); f.rotation.set(PI, 0, 0); set.add(f); }
  const line = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.01, 4), MAT.dark, false, false); set.add(line); }
// softbox keys: a big soft source over the bridges, one over the town street
softbox(set, V(3.0, 7, 12), V(3.5, 0.5, 2), { w: 8, h: 4, intensity: 2.2, color: 0xfff0dc });
softbox(set, V(-1.0, 5.5, 3.5), V(-2.5, 0.8, 9.5), { w: 5, h: 3, intensity: 1.6, color: 0xffe8d0 });
softbox(set, V(1.6, 2.8, -4.5), V(0.2, 1.0, 0.8), { w: 3.5, h: 2.2, intensity: 3.2, color: 0xfff4e8 });   // north fill: faces looking at the joint

// ================================================================== props
// newspaper boat hat
const NEWS = canvasTex(256, 128, (g, w, h) => { g.fillStyle = "#f4f0e4"; g.fillRect(0, 0, w, h); g.fillStyle = "#2a2a2a"; g.font = "700 26px Fredoka"; g.fillText("DAILY NEWS", 30, 32); g.fillStyle = "#8a8a8a"; for (let y = 46; y < h - 6; y += 9) for (let x = 10; x < w - 10; x += 60) g.fillRect(x, y, 48, 4); });
function newspaperHat(ch) {
  const s = new THREE.Shape(); s.moveTo(-0.36, 0); s.lineTo(0.36, 0); s.lineTo(0, 0.34); s.lineTo(-0.36, 0);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false }); geo.translate(0, 0, -0.08);
  const m = new THREE.MeshStandardMaterial({ map: NEWS, roughness: 0.85, emissive: 0xffffff, emissiveMap: NEWS, emissiveIntensity: 0.25 }); const hat = mesh(geo, m); hat.position.set(0, 0.27, 0); hat.rotation.x = -0.12; withOutline(hat, 0.006); ch.headG.add(hat);
  const band = box(0.74, 0.07, 0.2, M.std(0xe8e0d0), 0, 0.28, 0, ch.headG);
}
function makeSaw() { const g = new THREE.Group(); set.add(g); const blade = mesh(new THREE.BoxGeometry(0.02, 0.16, 0.62), MAT.chrome); blade.position.z = 0.36; g.add(blade);
  const teeth = mesh(new THREE.BoxGeometry(0.022, 0.03, 0.6), MAT.dark); teeth.position.set(0, -0.085, 0.36); g.add(teeth); const hd = box(0.05, 0.16, 0.14, MAT.red, 0, 0, 0, g); withOutline(hd, 0.005); return g; }
function makeMallet() { const g = new THREE.Group(); set.add(g); const h = cyl(0.025, 0.025, 0.55, MAT.wood, 0, 0.27, 0, g, 8); const hd = cyl(0.11, 0.11, 0.3, MAT.gold, 0, 0.56, 0, g, 18); hd.rotation.z = PI / 2; withOutline(hd, 0.006); return g; }
// tiny hard-hat mouse
function makeMouse() {
  const g = new THREE.Group(); set.add(g); const grey = M.std(0xb8b8c8, { roughness: 0.7 }), pink = M.std(0xff9ab0, { roughness: 0.5 });
  const body = mesh(new THREE.SphereGeometry(0.11, 16, 12), grey); body.scale.set(1, 0.9, 1.2); body.position.y = 0.11; g.add(body); withOutline(body, 0.004);
  const hd = new THREE.Group(); hd.position.set(0, 0.25, 0.06); g.add(hd);
  const head = mesh(new THREE.SphereGeometry(0.085, 16, 12), grey); hd.add(head); withOutline(head, 0.004);
  for (const sx of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.05, 12, 8), pink); e.scale.set(1, 1, 0.3); e.position.set(sx * 0.07, 0.07, -0.01); hd.add(e); withOutline(e, 0.003);
    const ey = mesh(new THREE.SphereGeometry(0.016, 8, 6), MAT.dark); ey.position.set(sx * 0.032, 0.015, 0.075); hd.add(ey); }
  const nose = mesh(new THREE.SphereGeometry(0.016, 8, 6), pink); nose.position.set(0, -0.01, 0.09); hd.add(nose);
  const hat = mesh(new THREE.SphereGeometry(0.075, 16, 8, 0, 2 * PI, 0, PI / 2), MAT.yellow); hat.position.y = 0.045; hd.add(hat); withOutline(hat, 0.004); const brim = cyl(0.095, 0.095, 0.01, MAT.yellow, 0, 0.045, 0.01, hd, 16);
  const tail = mesh(new THREE.TorusGeometry(0.08, 0.008, 6, 16, PI * 1.3), pink); tail.position.set(0, 0.08, -0.15); tail.rotation.y = PI / 2; g.add(tail);
  const arm = new THREE.Group(); arm.position.set(0.09, 0.17, 0.05); g.add(arm); const a = cyl(0.012, 0.012, 0.1, grey, 0, 0.05, 0, arm, 6);
  g.userData = { hd, arm }; g.scale.setScalar(1.5); return g;
}
const mouse = makeMouse();
// cake cart (wooden, two wheels) with a two-tier cake and candles that droop in the heat
const cart = new THREE.Group(); set.add(cart);
const cartWheels = [];
{ const bed = box(0.9, 0.12, 1.2, MAT.wood, 0, 0.7, 0, cart); withOutline(bed, 0.008); for (const sx of [-1, 1]) { const sd = box(0.04, 0.2, 1.2, MAT.wood, sx * 0.45, 0.86, 0, cart); }
  for (const sx of [-1, 1]) { const w = new THREE.Group(); w.position.set(sx * 0.5, 0.33, 0); cart.add(w); const rim = mesh(new THREE.TorusGeometry(0.3, 0.035, 8, 24), MAT.wood); rim.rotation.y = PI / 2; w.add(rim); withOutline(rim, 0.006);
    for (let k = 0; k < 4; k++) { const sp = box(0.03, 0.58, 0.03, MAT.wood, 0, 0, 0, w); sp.rotation.x = k * PI / 4; } cartWheels.push(w); }
  for (const sx of [-1, 1]) { const h = cyl(0.025, 0.025, 0.9, MAT.wood, sx * 0.4, 0.95, -0.95, cart, 6); h.rotation.x = -1.0; }
  const hb = cyl(0.03, 0.03, 0.85, MAT.wood, 0, 1.18, -1.28, cart, 6); hb.rotation.z = PI / 2; }
const cake = new THREE.Group(); cake.position.set(0, 0.76, 0.1); cart.add(cake);
{ const t1 = cyl(0.42, 0.42, 0.26, M.std(0xff8ab8, { roughness: 0.5 }), 0, 0.13, 0, cake, 32); withOutline(t1, 0.006); const t2 = cyl(0.28, 0.28, 0.22, M.std(0xfff4e8, { roughness: 0.5 }), 0, 0.37, 0, cake, 32); withOutline(t2, 0.006);
  for (let k = 0; k < 14; k++) { const a = k / 14 * 2 * PI, d = mesh(new THREE.SphereGeometry(0.045, 8, 6), M.std(HOUSE_COL[k % 8])); d.position.set(Math.cos(a) * 0.42, 0.26, Math.sin(a) * 0.42); cake.add(d); }
  const ch = mesh(new THREE.SphereGeometry(0.06, 10, 8), MAT.red); ch.position.y = 0.52; cake.add(ch); }
const candles = [];
for (let k = 0; k < 5; k++) { const a = k / 5 * 2 * PI + 0.3; const root = new THREE.Group(); root.position.set(Math.cos(a) * 0.17, 0.48, Math.sin(a) * 0.17); root.rotation.y = -a; cake.add(root);
  const segs = []; let parent = root; const col = M.std([0x5ab8ff, 0xffd23f, 0x8ad83a, 0xff6a8a, 0xb88aff][k], { roughness: 0.5 });
  for (let j = 0; j < 4; j++) { const s = new THREE.Group(); s.position.y = j ? 0.06 : 0; parent.add(s); const c = cyl(0.018, 0.018, 0.062, col, 0, 0.031, 0, s, 8); segs.push(s); parent = s; }
  const fl = glowSprite(0xffb040, 0.16, TEX.glowWarm, set); const tip = new THREE.Object3D(); tip.position.y = 0.09; parent.add(tip);
  candles.push({ segs, fl, tip }); }
// ice cream cone (held by the cafe guy) + melt puddle
const cone = new THREE.Group(); set.add(cone);
const scoop = mesh(new THREE.SphereGeometry(0.11, 16, 12), M.std(0xff9ac8, { roughness: 0.35 })); scoop.position.y = 0.1; cone.add(scoop); withOutline(scoop, 0.004);
{ const c = mesh(new THREE.ConeGeometry(0.085, 0.24, 14), M.std(0xd8a05a, { roughness: 0.7 })); c.rotation.x = PI; c.position.y = -0.08; cone.add(c); withOutline(c, 0.004); }
const drips = []; for (let k = 0; k < 3; k++) { const d = mesh(new THREE.CapsuleGeometry(0.02, 0.08, 4, 8), scoop.material); cone.add(d); drips.push(d); }
const meltPuddle = mesh(new THREE.CircleGeometry(0.3, 24), M.std(0xff9ac8, { roughness: 0.15 }), false, true); meltPuddle.rotation.x = -PI / 2; set.add(meltPuddle);
// chicken + egg
const chicken = new THREE.Group(); set.add(chicken);
{ const wM = M.std(0xfffaf4, { roughness: 0.7 }); const b = mesh(new THREE.SphereGeometry(0.24, 18, 12), wM); b.scale.set(0.9, 0.85, 1.15); b.position.y = 0.34; chicken.add(b); withOutline(b, 0.006);
  const hd = mesh(new THREE.SphereGeometry(0.13, 16, 12), wM); hd.position.set(0, 0.62, 0.2); chicken.add(hd); withOutline(hd, 0.005);
  for (let k = 0; k < 3; k++) { const c = mesh(new THREE.SphereGeometry(0.04, 8, 6), MAT.red); c.position.set(0, 0.75 + (k === 1 ? 0.02 : 0), 0.16 + k * 0.05); chicken.add(c); }
  const bk = mesh(new THREE.ConeGeometry(0.035, 0.09, 6), M.std(0xffa82a)); bk.rotation.x = PI / 2; bk.position.set(0, 0.6, 0.35); chicken.add(bk);
  const wt_ = mesh(new THREE.SphereGeometry(0.025, 8, 6), MAT.red); wt_.position.set(0, 0.54, 0.31); chicken.add(wt_);
  for (const sx of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.022, 8, 6), MAT.dark); e.position.set(sx * 0.07, 0.65, 0.31); chicken.add(e);
    const wg = mesh(new THREE.SphereGeometry(0.15, 12, 8), wM); wg.scale.set(0.3, 0.6, 1); wg.position.set(sx * 0.21, 0.36, 0); chicken.add(wg);
    const lg = cyl(0.015, 0.015, 0.14, M.std(0xffa82a), sx * 0.08, 0.07, 0, chicken, 6); }
  chicken.userData.body = b; chicken.userData.head = hd; }
const egg = mesh(new THREE.SphereGeometry(0.06, 14, 10), M.std(0xfff4e8, { roughness: 0.4 })); egg.scale.set(1, 1.3, 1); set.add(egg);
const fried = new THREE.Group(); set.add(fried);
{ const wh = mesh(new THREE.CircleGeometry(0.2, 24), M.std(0xffffff, { roughness: 0.3 }), false, true); wh.rotation.x = -PI / 2; wh.scale.set(1, 0.8, 1); fried.add(wh); const yk = mesh(new THREE.SphereGeometry(0.075, 16, 8, 0, 2 * PI, 0, PI / 2), M.std(0xffb81a, { roughness: 0.2, emissive: 0x8a4a00, emissiveIntensity: 0.2 })); yk.position.set(0.02, 0.005, 0.01); fried.add(yk); }
// the roadster (Blender model) + spinning wheels
const car = new THREE.Group(); set.add(car);
{ const g = await glbModel("roadster"); g.scene.scale.setScalar(1.05); car.add(g.scene); }
const carWheels = []; for (const [x, z] of [[-0.44, 0.65], [0.44, 0.65], [-0.44, -0.65], [0.44, -0.65]]) { const w = new THREE.Group(); w.position.set(x, 0.24, z); car.add(w); const ty = cyl(0.24, 0.24, 0.14, MAT.dark, 0, 0, 0, w, 20); ty.rotation.z = PI / 2; const hb = cyl(0.11, 0.11, 0.16, MAT.chrome, 0, 0, 0, w, 14); hb.rotation.z = PI / 2; carWheels.push(w); }
// the angry sun
const SUNP = V(-10, 26, -58);
const sunG = new THREE.Group(); sunG.position.copy(SUNP); set.add(sunG);
const sunFace = makeBoard(8, 8, (g, w, h, s = 0) => {
  g.clearRect(0, 0, w, h); const gr = g.createRadialGradient(w / 2, h / 2, w * 0.1, w / 2, h / 2, w / 2); gr.addColorStop(0, "#fff36a"); gr.addColorStop(0.8, s ? "#ff7a1a" : "#ffc83a"); gr.addColorStop(1, s ? "#ff4a1a" : "#ffa82a");
  g.fillStyle = gr; g.beginPath(); g.arc(w / 2, h / 2, w * 0.46, 0, 7); g.fill(); g.lineWidth = 18; g.strokeStyle = "#8a2a0a"; g.stroke();
  g.fillStyle = "#14110f"; g.strokeStyle = "#14110f"; g.lineCap = "round";
  for (const sx of [-1, 1]) { const x = w / 2 + sx * 90, y = h * 0.44; g.beginPath(); g.ellipse(x, y, 28, s ? 22 : 34, 0, 0, 7); g.fill();
    g.lineWidth = s ? 30 : 22; g.beginPath(); if (s) { g.moveTo(x - sx * 44, y - 34); g.lineTo(x + sx * 62, y - 84); } else { g.moveTo(x - 40, y - 60); g.quadraticCurveTo(x, y - 80, x + 40, y - 60); } g.stroke(); }
  if (s) { g.fillStyle = "rgba(230,40,20,0.55)"; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(w / 2 + sx * 135, h * 0.58, 46, 26, 0, 0, 7); g.fill(); }
    g.fillStyle = "#ffffff"; g.lineWidth = 14; g.beginPath(); g.roundRect(w / 2 - 92, h * 0.63, 184, 62, 18); g.fill(); g.stroke(); g.lineWidth = 8;
    for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(w / 2 - 92 + k * 36.8, h * 0.63); g.lineTo(w / 2 - 92 + k * 36.8, h * 0.63 + 62); g.stroke(); } g.beginPath(); g.moveTo(w / 2 - 92, h * 0.63 + 31); g.lineTo(w / 2 + 92, h * 0.63 + 31); g.stroke(); }
  else { g.lineWidth = 18; g.beginPath(); g.moveTo(w / 2 - 80, h * 0.62); g.quadraticCurveTo(w / 2, h * 0.72, w / 2 + 80, h * 0.62); g.stroke(); }
}, { frame: false, glow: 1.2, parent: sunG, transparent: true, state: 0 });
const sunGlow = glowSprite(0xffb040, 22, TEX.glowWarm, sunG);
const rays = []; for (let k = 0; k < 12; k++) { const r = mesh(new THREE.ConeGeometry(0.6, 2.2, 3), new THREE.MeshBasicMaterial({ color: 0xffb030, fog: false }), false, false); sunG.add(r); rays.push(r); }

// ================================================================== cast
const builder = makeStick({ shirt: 0x3a7ae8, straps: 0x1a4aa8, buttons: 0xffd23f, shoes: 0x3a2418, faceBase: { browCol: "#3a2418", browW: 15, cute: true }, cute: true });
{ const bib = box(0.26, 0.24, 0.02, M.std(0x2a5ac8, { roughness: 0.8 }), 0, 0.42, 0.18, builder.torso); const pk = box(0.12, 0.08, 0.025, M.std(0x1a4aa8), 0, 0.42, 0.19, builder.torso); }
newspaperHat(builder);
const neigh = makeStick({ shirt: 0x8a3ad8, vest: 0x5a1a9a, collar: true, bowtie: 0xffc83a, buttons: 0xffc83a, hat: "bowler", hatColor: 0x2a1a10, shoes: 0x1a1410, faceBase: { browCol: "#2a1a10", browW: 17, mustache: true, cute: true }, cute: true });
const cafeGuy = makeStick({ shirt: 0xfafcff, apron: 0x2ab8a8, hat: "quiff", hatColor: 0x6a3a1a, shoes: 0x3a2418, faceBase: { browCol: "#3a2418", browW: 13, cute: true }, cute: true });
const grandma = makeStick({ shirt: 0xb84ad8, dress: 0xb84ad8, hat: "bonnet", hatColor: 0xfff4dc, shoes: 0x3a2418, faceBase: { browCol: "#9a9a9a", browW: 12, cute: true }, cute: true });
const grandpa = makeStick({ shirt: 0xf4e8d0, vest: 0x3a6a3a, bowtie: 0xe8303a, collar: true, hat: "tufts", hatColor: 0xe8e8e8, shoes: 0x3a2418, faceBase: { browCol: "#d8d8d8", browW: 15, mustache: true, cute: true }, cute: true });
const girl = makeStick({ shirt: 0xff6ab8, dress: 0xff6ab8, hat: "afro", hatColor: 0x3a2010, shoes: 0xffffff, faceBase: { browCol: "#3a2010", browW: 11, cute: true }, cute: true });
const teen = makeStick({ shirt: 0xffd23f, hat: "spiky", hatColor: 0x1a1410, shoes: 0x2b8eff, faceBase: { browCol: "#1a1410", browW: 12, cute: true }, cute: true });
const ALL = [builder, neigh, cafeGuy, grandma, grandpa, girl, teen];
ALL.forEach((c) => { scene.remove(c.root); set.add(c.root); });
const saw = makeSaw(), mallet = makeMallet(), mouseSaw = makeSaw(); mouseSaw.scale.setScalar(0.3);
const face = (ch, t, seed, f) => ch.setFace(Object.assign({}, f, blinkAt(t, seed) && !f.eyes ? { eyes: "closed" } : {}), f.look || { x: 0, y: 0 });
const place = (ch, p, ry, pose) => { ch.root.visible = true; ch.root.position.copy(p); ch.root.rotation.set(0, ry, 0); ch.root.updateMatrixWorld(true); ch.pose(pose); };
const hold = (ch, prop, side, rot) => { const p = ch.handWorld(side); prop.position.copy(p); prop.quaternion.copy(ch.root.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot))); prop.visible = true; };
const squash = (ch, k) => ch.headG.scale.set(1.1 * (1 - 0.05 * k), 1.1 * (1 + 0.08 * k), 1.1 * (1 - 0.03 * k));

// effects
const sparks = makePuffs(18, TEX.glowWarm, 0xffc040, THREE.AdditiveBlending);
const sweat = makePuffs(14, TEX.glowWhite, 0x9ad8ff, THREE.AdditiveBlending);
const sweat2 = makePuffs(14, TEX.glowWhite, 0x9ad8ff, THREE.AdditiveBlending);
const dust = makePuffs(16, TEX.smoke, 0xe8d8c0);
const dustB = makePuffs(20, TEX.smoke, 0xe8d8c0);
const steam = makePuffs(16, TEX.smoke, 0xffffff);
const steamB = makePuffs(22, TEX.smoke, 0xfff0e0);
const haze = makePuffs(24, TEX.smoke, 0xffd8b0);
const POOLS = [sparks, sweat, sweat2, dust, dustB, steam, steamB, haze];
POOLS.forEach((pl) => pl.forEach((p) => { scene.remove(p.s); set.add(p.s); }));
function loopBurst(pool, t, start, period, origin, o) { if (t < start) return; burst(pool, t, start + Math.floor((t - start) / period) * period, origin, o); }

// ================================================================== timing
const L = (n) => LS(n);
const tBuilds = wt("builds", 1), tGap1 = wt("gap", 1), tPurpose = wt("purpose", 1);
const tNeigh = wt("neighbor", 2), tSame = wt("same", 2), tSteel2 = wt("steel", 2), tNot = wt("not", 2), tSingle = wt("single", 2);
const tLook = wt("look", 3), tHowls = wt("howls", 3);
const tMouse4 = wt("mouse", 4), tBridge4 = wt("bridge", 4);
const tTown = wt("town", 5), tLaugh = wt("laughing", 5);
const tCart = wt("cart", 6), tBump = wt("bump", 6);
const tHeat = wt("heatwave", 7);
const tIce = wt("ice", 8), tMelts = wt("melts", 8), tCandles = wt("candles", 8), tDroop = wt("droop", 8), tChicken = wt("chicken", 8), tEgg = wt("egg", 8), tFried = wt("fried", 8), tAlready = wt("already", 8);
const tStruts = wt("struts", 9), tPerfect9 = wt("perfect", 9);
const tNow = wt("now", 10), tMelt10 = wt("melt", 10);
const tGroan = wt("groan", 11);
const tHot = wt("hot", 12), tGrows = wt("grows", 12), tNowhere = wt("nowhere", 12);
const tDegree = wt("degree", 13), tRoller = wt("roller", 13), tCoaster = wt("coaster", 13);
const tGap14 = wt("gap", 14), tSqueeze = wt("squeezes", 14), tStays = wt("stays", 14), tFlat = wt("flat", 14);
const tBump15 = wt("bump", 15), tCar = wt("car", 15);
const tTop = wt("top", 16), tVoice = wt("voice", 16);
const tOkay = wt("okay", 17), tSend = wt("send", 17), tMouse17 = wt("mouse", 17);

// ================================================================== positions + motion
const HY = 1.95;
const BUILD_K = V(0.25, 0, 0.82);                       // builder kneeling at the joint, facing north (the gap)
const BUILD_S = V(-1.0, 0, -2.6);                         // builder standing by the east rail, calm
const NB1 = V(BX - 0.95, 0, -0.8);                      // neighbour hammering his west rail
const NSTR = [V(BX + 0.2, 0, ZB + 2.2), V(BX - 0.1, 0, 1.3)];  // the strut
const CROWD = [[grandma, V(1.5, 0, 8.6)], [girl, V(2.4, 0, 9.3)], [teen, V(3.3, 0, 8.7)], [grandpa, V(4.2, 0, 9.3)]];
const CAFE_P = V(TABLE.x - 1.25, 0, TABLE.z - 1.0);
const MOUSE_GAP = V(-0.7, 0, 0);
// cake cart: rolls north -> south over bridge A, the front wheel hits the joint on "BUMP", parks near the south end
const cartZ = (t) => { const z0 = -4.2, z1 = 3.6; if (t < tCart - 0.2) return z0; const zb = 0; const t0 = tCart - 0.2, t1 = tBump + 1.1;
  return t < tBump ? lerp(z0, zb, (t - t0) / (tBump - t0)) : lerp(zb, z1, easeOut(clamp((t - tBump) / (t1 - tBump)))); };
const CART_PARK = V(0, 0, 3.6);
// roadster: rolls north -> south on bridge A over the (closed-up) joint on "bump" (line 15)
const carZ = (t) => { const t0 = tGap14 - 0.2, z0 = -6.0; return t < tBump15 ? lerp(z0, -0.65, clamp((t - t0) / (tBump15 - t0))) : lerp(-0.65, 3.2, easeOut(clamp((t - tBump15) / 1.8))); };

// ================================================================== cameras
const KR = (t, pos, look, fov = 46) => ({ t, c: cam(pos, look, fov) });
function rig(keys) { keys.sort((a, b) => a.t - b.t); for (let i = 1; i < keys.length; i++) if (keys[i].t < keys[i - 1].t + 0.02) keys[i].t = keys[i - 1].t + 0.02; return makeRig(keys); }
const head = (p, y = HY) => p.clone().add(V(0, y, 0));
const NTOP = (t) => { const z = lerp(NSTR[1].z, 0.15, sstep(tRoller - 0.2, tCoaster + 0.4, t)); return V(BX - 0.1, onB(z, t), z); };
const R = rig([
  // HOOK: tight on the saw biting the steel -> his tongue-out face -> dive under the deck (the canyon below) -> whip back up
  KR(-0.3, V(1.7, 1.35, -2.65), V(0.2, 0.85, 0.5), 44), KR(tBuilds + 0.9, V(1.5, 1.28, -2.4), V(0.2, 0.88, 0.5), 44),
  KR(tBuilds + 1.12, V(-0.4, 1.15, -2.45), V(0.22, 1.0, 0.82), 42), KR(tGap1 - 0.2, V(-0.45, 1.1, -2.25), V(0.22, 0.98, 0.82), 42),
  KR(tGap1 + 0.05, V(2.9, 0.5, -2.2), V(0.7, -4.8, -0.3), 56), KR(tPurpose - 0.4, V(2.5, -0.2, -1.7), V(0.4, -5.0, 0.2), 58),
  KR(tPurpose - 0.12, V(1.9, 2.0, -4.6), V(0.25, 0.95, 0.6), 46), KR(L(2) - 0.05, V(1.8, 2.05, -4.4), V(0.25, 0.95, 0.6), 44),
  // the neighbour's gapless bridge next door
  KR(tNeigh - 0.15, V(3.4, 3.6, 7.6), V(BX - 0.6, 0.7, -0.6), 46), KR(tSame - 0.1, V(4.5, 2.3, 2.4), head(NB1, 1.35), 44),
  KR(tNot - 0.1, V(BX + 0.6, 0.75, ZB + 0.6), V(BX - 0.2, 0.25, -5.5), 50), KR(tSingle + 0.3, V(BX + 0.55, 0.7, ZB - 0.6), V(BX - 0.2, 0.25, -5.5), 50),
  // he takes one look and howls
  KR(L(3) + 0.05, V(BX - 3.6, 2.3, 0.6), head(NB1, 1.75), 44), KR(tHowls, V(BX - 3.3, 2.2, 0.3), head(NB1, 1.8), 44), KR(tMouse4 - 0.12, V(BX - 3.1, 2.2, 0.2), head(NB1, 1.8), 44),
  // "Did a MOUSE eat your bridge?" - the mouse pops out of the joint
  KR(tMouse4 - 0.02, MOUSE_GAP.clone().add(V(0.55, 0.42, 1.45)), MOUSE_GAP.clone().add(V(0, 0.28, 0)), 40), KR(L(5) - 0.08, MOUSE_GAP.clone().add(V(0.5, 0.4, 1.3)), MOUSE_GAP.clone().add(V(0, 0.3, 0)), 40),
  // the whole town laughing
  KR(L(5) + 0.02, V(2.85, 2.3, 3.4), V(2.85, 1.45, 9.0), 50), KR(L(6) - 0.1, V(2.85, 2.25, 4.0), V(2.85, 1.45, 9.0), 50),
  // every cart goes BUMP: low at the joint, the cart rolls at the lens
  KR(L(6) + 0.02, V(1.3, 0.5, 2.6), V(0, 0.7, -2.0), 46), KR(tBump - 0.3, V(1.25, 0.45, 2.2), V(0, 0.7, -0.6), 46), KR(tBump + 0.25, V(1.0, 0.55, 2.5), V(0, 0.75, 0.4), 46), KR(L(7) - 0.12, V(0.95, 0.6, 2.9), V(0, 0.8, 0.9), 46),
  // the heatwave rolls in: tilt up into the angry sun, push in
  KR(L(7) + 0.02, V(0.9, 1.4, 5.0), SUNP.clone().multiplyScalar(0.15).add(V(0, 0.6, 0)), 50), KR(tHeat + 0.2, V(0.9, 1.4, 5.0), SUNP, 34), KR(L(8) - 0.1, V(0.9, 1.4, 5.0), SUNP, 20),
  // montage: ice cream melts / candles droop / the chicken's egg comes out fried
  KR(tIce - 0.05, V(CAFE_P.x + 0.6, 1.75, CAFE_P.z - 2.9), head(CAFE_P, 1.45), 42), KR(tCandles - 0.12, V(CAFE_P.x + 0.5, 1.7, CAFE_P.z - 2.6), head(CAFE_P, 1.4), 42),
  KR(tCandles - 0.07, V(-1.4, 2.5, 3.4), CART_PARK.clone().add(V(-0.8, 1.3, 1.2)), 40),
  KR(tCandles - 0.02, CART_PARK.clone().add(V(0.7, 1.75, -1.4)), CART_PARK.clone().add(V(0, 1.25, 0.1)), 38), KR(tChicken - 0.12, CART_PARK.clone().add(V(0.6, 1.65, -1.25)), CART_PARK.clone().add(V(0, 1.22, 0.1)), 38),
  KR(tChicken - 0.02, CHICK.clone().add(V(-0.4, 0.75, -2.1)), CHICK.clone().add(V(0, 0.4, 0)), 42), KR(tEgg, CHICK.clone().add(V(-0.3, 0.6, -1.8)), CHICK.clone().add(V(0, 0.32, 0.15)), 42),
  KR(tFried + 0.3, CHICK.clone().add(V(-0.2, 0.75, -1.5)), CHICK.clone().add(V(0, 0.15, 0.35)), 40),
  // the neighbour struts onto his perfect bridge (tracking ahead of him), "Now watch yours melt."
  KR(L(9) - 0.02, V(BX - 1.6, 2.0, ZB - 0.6), head(NSTR[0], 1.5), 46), KR(tPerfect9, V(BX - 2.6, 2.1, 1.2), head(V(BX, 0, 4.0), 1.5), 46),
  KR(tNow - 0.1, V(BX - 3.6, 2.25, 2.4), head(NSTR[1], 1.75), 44), KR(L(11) - 0.1, V(BX - 3.2, 2.15, 2.1), head(NSTR[1], 1.8), 44),
  // the perfect one groans: low along the span, then the 40 degree thermometer, then the ends jammed against the bank
  KR(L(11) + 0.02, V(BX + 2.9, 1.2, 6.6), V(BX - 0.4, 1.0, 0.6), 48), KR(tHot - 0.12, V(BX + 2.7, 1.3, 6.0), V(BX - 0.4, 1.1, 0.7), 48),
  KR(tHot - 0.02, THERMO.clone().add(V(0.3, 2.9, -6.0)), THERMO.clone().add(V(0, 2.8, 0)), 40), KR(tGrows + 0.25, THERMO.clone().add(V(0.25, 2.9, -5.0)), THERMO.clone().add(V(0, 2.8, 0)), 40),
  KR(tNowhere - 0.15, V(BX + 3.3, -0.1, -ZB + 2.9), V(BX, -0.3, -ZB + 0.1), 46), KR(tDegree - 0.3, V(BX + 3.0, -0.05, -ZB + 2.6), V(BX, -0.25, -ZB + 0.1), 46),
  // one more degree -> ROLLER COASTER: whip out wide from the side as the span buckles
  KR(tDegree - 0.05, THERMO.clone().add(V(-0.3, 2.9, -5.2)), THERMO.clone().add(V(0, 2.8, 0)), 40), KR(tRoller - 0.25, THERMO.clone().add(V(-0.25, 2.9, -4.6)), THERMO.clone().add(V(0, 2.8, 0)), 40),
  KR(tRoller - 0.05, V(BX + 12.5, 3.3, 3.2), V(BX, 1.3, 0), 50), KR(tCoaster + 0.3, V(BX + 13.5, 3.1, 4.0), V(BX, 1.5, 0), 50), KR(L(14) - 0.08, V(BX + 13.2, 3.2, 4.4), V(BX, 1.5, 0), 50),
  // the gap just squeezes smaller... and bridge A stays flat (the roadster rolls over it)
  KR(L(14) + 0.02, V(1.0, 0.6, 1.35), V(0, 0.02, 0), 40), KR(tSqueeze + 0.2, V(0.95, 0.5, 1.15), V(0, 0.0, 0), 40),
  KR(tStays - 0.25, V(0.9, 1.0, 4.4), V(0.0, 0.6, -2.0), 48), KR(tFlat + 0.2, V(0.9, 1.0, 3.8), V(0.0, 0.6, -1.2), 48),
  // that's the bump you feel in your car
  KR(L(15) - 0.05, V(2.5, 2.3, 2.4), V(0, 0.7, carZ(L(15))), 46), KR(tBump15 + 0.2, V(2.5, 2.3, 2.8), V(0, 0.7, carZ(tBump15 + 0.2)), 46), KR(L(16) - 0.1, V(3.0, 2.6, 6.4), V(0, 0.75, carZ(L(16) - 0.1)), 46),
  // crane up to the top of the perfect one: the neighbour stuck on the hump
  KR(tTop - 0.15, V(BX - 4.4, 1.6, 4.0), V(BX, 1.6, 0.4), 46), KR(tVoice - 0.2, V(BX - 3.6, 4.1, 2.3), head(NTOP(tVoice), 1.3), 44), KR(tSend - 0.15, V(BX - 3.2, 4.05, 2.0), head(NTOP(tSend), 1.35), 44),
  // "send the mouse": whip down to the hard-hat mouse at the foot of the hump
  KR(tSend + 0.05, V(BX - 0.8, onB(3.4, 99) + 0.6, 5.0), V(BX - 0.1, onB(3.4, 99) + 0.3, 3.4), 40), KR(DUR + 0.3, V(BX - 0.75, onB(3.4, 99) + 0.55, 4.8), V(BX - 0.1, onB(3.4, 99) + 0.3, 3.4), 40),
]);
const moodF = moodTrack([[0, "bridgeDay"], [L(7) - 0.1, "bridgeDay"], [tHeat + 0.6, "heat"], [DUR + 1, "heat"]]);
const WHIPS = [[L(2) - 0.05, 1], [tMouse4 - 0.05, -1], [L(5), 1], [L(7) - 0.04, 1, 1], [tIce - 0.08, -1, -1], [tCandles - 0.06, 1], [tChicken - 0.06, 1], [L(9) - 0.05, -1], [L(11), 1], [tHot - 0.06, -1], [tNowhere - 0.18, 1], [tDegree - 0.08, -1], [tRoller - 0.08, 1], [L(14), -1], [tStays - 0.27, 1], [tTop - 0.17, -1, -1], [tSend + 0.03, 1, 1]];
function pulse(c, t, tp, a, dur = 0.45) { const u = (t - tp) / dur; if (u > 0 && u < 1) { const k = u < 0.2 ? easeOut(u / 0.2) : 1 - easeIO((u - 0.2) / 0.8); c.fov *= 1 - a * k; } return c; }

// ================================================================== per-frame
function frame(t) {
  setWaterTime(t);
  const hot = sstep(L(7), tHeat + 0.6, t);
  // ---- bridges
  setGap(gapAt(t));
  setHump(humpAt(t), shiverAt(t), t);
  if (t > tGroan - 0.5 && t < tCoaster + 1) { loopBurst(dustB, t, tGroan - 0.3, 0.6, V(BX + (Math.sin(t * 7) * 1.2), -0.2, -ZB + 0.3), { life: 0.7, spread: 0.8, rise: 0.5, size: 0.6, op: 0.6, stagger: 0.3 }); }
  else if (t > tCoaster - 0.05 && t < tCoaster + 1.2) burst(dustB, t, tCoaster - 0.05, V(BX, 0.4, -ZB + 0.6), { life: 1.0, spread: 1.6, rise: 1.0, size: 0.9, op: 0.7, stagger: 0.2 });
  else hidePool(dustB);
  if (t > tGroan - 0.3) loopBurst(steamB, t, tGroan - 0.3, 0.9, V(BX, 0.3 + humpAt(t) * 0.9, 0.2), { life: 0.9, spread: 1.4, rise: 0.9, size: 0.5, op: 0.45, stagger: 0.4 }); else hidePool(steamB);
  if (hot > 0.3) loopBurst(haze, t, L(7), 1.4, V(2.5, 0.1, 3.5), { life: 1.4, spread: 6, rise: 1.6, size: 1.4, op: 0.12 * hot, stagger: 0.7, flatZ: 0.6 }); else hidePool(haze);
  // ---- the sun: cheerful, then angry and swelling (rays spin)
  redrawBoard(sunFace, t > L(7) - 0.05 ? 1 : 0);
  const sw = 1 + 0.45 * easeOut(sstep(L(7), tHeat + 0.5, t));
  sunG.scale.setScalar(sw * (1 + 0.04 * Math.sin(t * 9) * hot)); sunG.lookAt(camera.position);
  rays.forEach((r, k) => { const a = k / 12 * 2 * PI + t * 0.5 * (1 + hot); r.position.set(Math.cos(a) * 5.2, Math.sin(a) * 5.2, -0.2); r.rotation.set(0, 0, a - PI / 2); });
  sunGlow.material.opacity = 0.6 + 0.4 * hot;
  // ---- thermometer
  redrawBoard(thermo, tempAt(t));
  // ---- builder
  if (t < L(2) - 0.15) { // kneeling, sawing, tongue out
    const s = Math.sin(t * 2 * PI * 3.0);
    place(builder, BUILD_K, PI, P({ hipY: 0.42, lean: 0.4, lf: [-0.17, 0.04, 0.3], rf: [0.16, 0.16, -0.4], kpoleR: [0, -1, 0.3], rh: [0.1, 0.5, 0.46 + 0.12 * s], lh: [-0.2, 0.55, 0.44], nod: 0.2, rpole: [0.6, 0.2, -0.8] }));
    face(builder, t, 1, { eyes: "squint", mouth: "tongue", brow: -0.4 });
    hold(builder, saw, "r", [-0.15, 0, 0]); saw.position.y = Math.max(saw.position.y, 0.08);
    loopBurst(sparks, t, -0.4, 0.33, V(0.12, 0.05, 0.12), { life: 0.35, spread: 0.5, rise: 0.4, gravity: 0.8, size: 0.07, op: 1, stagger: 0.25 });
  } else {
    hidePool(sparks);
    const pointing = t > tGap14 - 0.1 && t < tFlat + 0.4;
    const bp = pointing ? V(-1.05, 0, 1.3) : BUILD_S;
    place(builder, bp, pointing ? 1.0 : PI + 0.9 - 0.4 * sstep(tNeigh, tNeigh + 0.5, t), pointing
      ? P({ rh: [0.3, 1.0, 0.45], lh: [-0.2, 0.62, 0.16], nod: 0.25 })
      : P({ lh: [0.12, 0.72, 0.2], rh: [-0.12, 0.74, 0.22], lpole: [-0.6, -0.4, 0.8], rpole: [0.6, -0.4, 0.8] }));
    face(builder, t, 1, { eyes: pointing ? "happy" : "dot", mouth: "smile", brow: 0 });
    saw.visible = false;
    builder.root.visible = !(t > L(7) - 0.1 && t < tGap14 - 0.25);   // off-screen during the heat montage
  }
  // ---- neighbour
  neigh.root.visible = false; mallet.visible = false; neigh.headG.scale.setScalar(1.1);
  if (t < L(5) - 0.05) {
    const hit = Math.max(0, Math.sin(((t - 2.3) / 0.75) * 2 * PI));
    if (t < L(3)) { place(neigh, NB1, -0.75, P({ lean: 0.15, rh: [0.45, 0.95 + 0.3 * hit, 0.35 - 0.1 * hit], lh: [-0.25, 0.8, 0.3] })); face(neigh, t, 2, { eyes: "smug", mouth: "smirk", brow: 0.3 }); }
    else { const k = sstep(tHowls - 0.1, tHowls + 0.2, t), sh = Math.sin(t * 22) * k;
      place(neigh, NB1, -PI / 2 + 0.25, P({ lean: -0.15 * k, nod: -0.35 * k + 0.04 * sh, rh: [0.5, 1.0 + 0.1 * sh, 0.3], lh: [-0.1, 0.72, 0.22], rpole: [0.6, -0.4, -0.6] }));
      face(neigh, t, 2, k > 0.3 ? { eyes: "happy", mouth: t > tMouse4 - 0.1 ? talking(t, tMouse4 - 0.1, L(5)) || "shout" : "shout", brow: 0.6 } : { eyes: "smug", mouth: "smirk", brow: 0.3 }); squash(neigh, 0.5 * k * Math.abs(sh)); }
    hold(neigh, mallet, "r", [2.3, 0, 0.5]);
  } else if (t > L(9) - 0.3) {
    if (t < tNow - 0.2) { // the strut: chest out, swaggering arms, little bounce
      const u = clamp((t - (L(9) - 0.3)) / (tNow - 0.2 - (L(9) - 0.3))), e = easeIO(u), p = NSTR[0].clone().lerp(NSTR[1], e);
      const wp = walkPose(e * 9.5 * PI, 1.25); wp.lean = -0.12; wp.nod = -0.12; wp.lh = [-0.42, 1.05, 0.05]; wp.rh = [0.42, 0.85, 0.12]; wp.side = 0.08 * Math.sin(e * 9.5 * PI);
      p.y = onB(p.z, t) * (p.z < ZB ? 1 : 0); place(neigh, p, PI, wp); face(neigh, t, 2, { eyes: "smug", mouth: "smirk", brow: 0.35 });
    } else {
      const top = NTOP(t), up = sstep(tRoller - 0.1, tCoaster + 0.3, t), sit = sstep(tCoaster + 0.6, tTop, t);
      const wob = Math.sin(t * 17) * sstep(tGroan - 0.3, tGroan, t) * (1 - up);
      const pose = up < 0.5 && sit < 0.5
        ? P({ lean: 0.05, side: 0.1 * wob, rh: [0.4, 1.3, 0.4], lh: [-0.42, 1.05 + 0.1 * wob, 0.1], nod: -0.08 })
        : P({ hipY: lerp(0.62, 0.42, sit), lean: 0.3, lf: [-0.2, 0.04, 0.32], rf: [0.2, 0.04, 0.32], lh: [-0.36, 0.55, 0.32], rh: [0.36, 0.55, 0.32], nod: 0.1 - 0.25 * sstep(tOkay - 0.2, tOkay, t) });
      place(neigh, top, -PI / 2 + 0.4 + 0.5 * sit, pose);
      const scared = t > tGroan - 0.2;
      face(neigh, t, 2, t < tGroan - 0.2 ? { eyes: "smug", mouth: talking(t, tNow, L(11) - 0.15) || "smirk", brow: 0.35 }
        : t < tCoaster + 0.6 ? { eyes: "wide", mouth: "gape", open: 0.4 + 0.4 * up, brow: -0.5, sweat: true, worry: true }
          : { eyes: t > tOkay - 0.15 ? "squint" : "wide", mouth: t > tOkay - 0.15 ? talking(t, tOkay - 0.1, tMouse17 + 0.3) || "wavy" : "wavy", brow: -0.4, sweat: true, worry: true });
      if (scared) loopBurst(sweat, t, tGroan - 0.2, 0.55, neigh.headG.localToWorld(V(0, 0.25, 0)), { life: 0.55, spread: 0.5, rise: 0.4, gravity: 1.2, size: 0.07, op: 1, stagger: 0.25 }); else hidePool(sweat);
    }
    if (sstep(tCoaster, tCoaster + 0.3, t) < 0.5) hold(neigh, mallet, "r", [2.3, 0, 0.5]);
    else { mallet.visible = true; mallet.position.set(BX + 0.9, onB(1.6, t) + 0.1, 1.6); mallet.rotation.set(PI / 2, 0, 0.6); }
  }
  if (!(t > tGroan - 0.2 && neigh.root.visible)) hidePool(sweat);
  // ---- crowd (south bank): laughing, then sweltering, then shocked at the coaster
  CROWD.forEach(([ch, p], i) => {
    if (ch === grandpa && t > L(6) - 0.4 && t < L(7) + 0.3) return;          // grandpa is pushing the cake cart
    const lg = sstep(L(5) - 0.1, L(5) + 0.2, t) * (1 - sstep(L(6) + 0.6, L(7), t)) + sstep(tBump - 0.05, tBump + 0.15, t) * (1 - sstep(tBump + 0.8, L(7), t));
    const shock = sstep(tCoaster - 0.1, tCoaster + 0.1, t) * (1 - sstep(L(15), L(15) + 0.5, t));
    const b = Math.abs(Math.sin(t * 14 + i)) * lg;
    place(ch, p, PI + (i - 1.5) * 0.12, shock > 0.5 ? P({ lh: [-0.2, 1.75, 0.15], rh: [0.2, 1.75, 0.15], nod: -0.15 })
      : P({ hipY: 0.78 - 0.04 * b, lean: 0.25 * lg, nod: -0.25 * lg + 0.08 * b, lh: [-0.18, 0.62, 0.26], rh: [lg > 0.5 && i % 2 ? 0.45 : 0.18, lg > 0.5 && i % 2 ? 1.2 : 0.62, 0.3] }));
    face(ch, t, 3 + i, shock > 0.5 ? { eyes: "wide", mouth: "gape", open: 0.8, brow: -0.4 } : lg > 0.3 ? { eyes: "happy", mouth: "grin", brow: 0.4 } : hot > 0.5 ? { eyes: "squint", mouth: "wavy", sweat: true } : { mouth: "smile" });
    squash(ch, 0.4 * b);
  });
  // ---- grandpa + the cake cart
  { const z = cartZ(t), bumpK = Math.max(0, 1 - Math.abs(t - tBump - 0.05) / 0.14);
    cart.position.set(0, 0.12 * bumpK, t < tAlready ? z : CART_PARK.z); cart.rotation.set(-0.12 * bumpK, 0, 0);
    cartWheels.forEach((w) => (w.rotation.x = -z / 0.3));
    cake.rotation.z = 0.08 * Math.sin((t - tBump) * 30) * Math.exp(-Math.max(0, t - tBump) * 4) * (t > tBump ? 1 : 0); cake.position.y = 0.76 + 0.06 * bumpK;
    if (t > L(6) - 0.4 && t < L(7) + 0.3) { const gp = V(0, 0, cart.position.z - 1.55), wp = walkPose(z * 3.2, t < tBump + 1.1 ? 1 : 0.2);
      wp.lean = 0.25; wp.lh = [-0.38, 1.12, 0.48]; wp.rh = [0.38, 1.12, 0.48]; wp.hipY += 0.1 * bumpK; place(grandpa, gp, 0, wp);
      face(grandpa, t, 6, t > tBump - 0.05 && t < tBump + 0.6 ? { eyes: "wide", mouth: "o", brow: 0.5 } : { mouth: "smile", eyes: hot > 0.5 ? "squint" : "dot" }); }
    if (Math.abs(t - tBump) < 0.6) burst(dust, t, tBump, V(0, 0.05, 0.1), { life: 0.6, spread: 0.7, rise: 0.25, size: 0.35, op: 0.7, stagger: 0.1 }); else hidePool(dust);
    // candles: segments bend over in the heat, flames follow the tips
    const dr = easeIO(sstep(tCandles - 0.2, tDroop + 0.5, t));
    candles.forEach((c, k) => { c.segs.forEach((s, j) => (s.rotation.x = j ? dr * (0.45 + 0.08 * k) : 0)); c.fl.position.copy(c.tip.getWorldPosition(new THREE.Vector3())); c.fl.material.opacity = 0.9 - 0.4 * dr; });
  }
  // ---- cafe guy + the melting ice cream
  { const m = easeIO(sstep(tIce - 0.2, tCandles, t));
    place(cafeGuy, CAFE_P, PI + 0.25, P({ rh: [0.26, 1.18, 0.34], lh: [-0.28, 0.9 + 0.5 * sstep(tMelts, tMelts + 0.3, t), 0.3], nod: 0.15 * m }));
    face(cafeGuy, t, 7, m > 0.3 ? { eyes: "wide", mouth: "o", brow: 0.5, look: { x: 0.3, y: 0.5 } } : hot > 0.5 ? { eyes: "squint", mouth: "wavy", sweat: true } : { eyes: "happy", mouth: "grin" });
    hold(cafeGuy, cone, "r", [0, 0, 0]); cone.position.y += 0.1;
    scoop.scale.set(1 + 0.35 * m, 1 - 0.55 * m, 1 + 0.35 * m); scoop.position.y = 0.1 - 0.04 * m;
    drips.forEach((d, k) => { d.visible = m > 0.15; d.position.set(Math.cos(k * 2.1) * 0.09, 0.02 - 0.12 * m * (1 + k * 0.3), Math.sin(k * 2.1) * 0.09); d.scale.set(1, 0.5 + 1.8 * m, 1); });
    const hw = cafeGuy.handWorld("r"); meltPuddle.position.set(hw.x, 0.012, hw.z); meltPuddle.scale.setScalar(0.05 + 0.95 * m); meltPuddle.visible = m > 0.05; }
  // ---- chicken + egg
  { const sq = sstep(tLays - 0.15, tEgg, t) * (1 - sstep(tEgg + 0.15, tEgg + 0.5, t));
    chicken.position.copy(CHICK); chicken.rotation.y = PI + 0.25; chicken.userData.body.scale.set(0.9 + 0.12 * sq, 0.85 - 0.15 * sq, 1.15);
    chicken.userData.head.position.y = 0.62 - 0.08 * sq + 0.03 * Math.sin(t * 9) * (t > tAlready ? 1 : 0);
    const eu = clamp((t - tEgg) / 0.28), fr = t > tEgg + 0.28;
    egg.visible = t > tEgg - 0.02 && !fr; egg.position.set(CHICK.x + 0.05, 0.22 - 0.16 * eu * eu, CHICK.z - 0.42);
    fried.visible = fr; fried.position.set(CHICK.x + 0.05, 0.012, CHICK.z - 0.5); fried.scale.setScalar(easeOut(clamp((t - tEgg - 0.28) / 0.18)));
    if (fr) loopBurst(steam, t, tEgg + 0.28, 0.5, V(CHICK.x + 0.05, 0.05, CHICK.z - 0.5), { life: 0.7, spread: 0.3, rise: 0.7, size: 0.22, op: 0.55, stagger: 0.3 }); else hidePool(steam); }
  // ---- mouse: pops out of the joint (line 4), salutes at the foot of the hump (end)
  { mouse.visible = false; mouseSaw.visible = false;
    if (t > tMouse4 - 0.3 && t < L(5) + 0.1) { const up = easeOut(sstep(tMouse4 - 0.15, tMouse4 + 0.1, t)); mouse.visible = true; mouse.position.copy(MOUSE_GAP).add(V(0, -0.45 + 0.45 * up, 0)); mouse.rotation.set(0, 0.25, 0); mouse.userData.arm.rotation.z = -1.2 - 0.6 * Math.sin(t * 16); mouse.userData.hd.rotation.z = 0.2 * Math.sin(t * 6); }
    if (t > tSend - 0.2) { const z = 3.4, sal = sstep(tMouse17 - 0.05, tMouse17 + 0.2, t); mouse.visible = true; mouse.position.set(BX - 0.1, onB(z, t), z); mouse.rotation.set(0.12, -0.15, 0);
      mouse.userData.arm.rotation.z = lerp(-0.4, -2.5, sal); mouse.userData.hd.rotation.z = 0.15 * sal;
      mouseSaw.visible = true; mouseSaw.position.copy(mouse.position).add(V(-0.18, 0.18, -0.05)); mouseSaw.rotation.set(0.5, 0, 0.3); } }
  // ---- roadster on bridge A (teen driving, girl riding along)
  { const on = t > tGap14 - 0.25 && t < L(16) + 0.3; car.visible = on; teen.root.visible = teen.root.visible && !on; girl.root.visible = girl.root.visible && !on;
    if (on) { const z = carZ(t), hopF = Math.max(0, 1 - Math.abs(t - tBump15) / 0.1), hopR = Math.max(0, 1 - Math.abs(t - tBump15 - 0.3) / 0.1);
      car.position.set(0, 0.03 * (hopF + hopR), z); car.rotation.set(0.04 * (hopR - hopF), 0, 0); carWheels.forEach((w) => (w.rotation.x = z / 0.24));
      const seat = car.localToWorld(V(0.17, 0.42, -0.32)); place(teen, seat, 0, P({ hipY: 0.05, lf: [-0.12, -0.25, 0.45], rf: [0.12, -0.25, 0.45], lh: [-0.18, 0.75, 0.42], rh: [t > tCar - 0.1 ? 0.35 : 0.18, t > tCar - 0.1 ? 1.4 : 0.75, 0.42] }));
      face(teen, t, 8, { eyes: "happy", mouth: "grin", brow: 0.3 });
      const seat2 = car.localToWorld(V(-0.2, 0.42, -0.32)); place(girl, seat2, 0, P({ hipY: 0.05, lf: [-0.12, -0.25, 0.45], rf: [0.12, -0.25, 0.45], lh: [-0.3, 1.45, 0.2], rh: [0.15, 0.7, 0.3] }));
      face(girl, t, 9, { eyes: "happy", mouth: "grin" }); } }
}
const tLays = wt("lays", 8);

// ================================================================== overlays
const THUMB = new URLSearchParams(location.search).has("thumb");
const CLIPCHECK = new URLSearchParams(location.search).has("clip");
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
const CHIPS = [
  [tPurpose - 0.04, L(2) + 0.25, "ON PURPOSE?!", "#ff4a98", -0.04, 76],
  [tSingle - 0.05, L(3), "0 GAPS ✨", "#8a3ad8", 0.03, 62],
  [tMouse4 - 0.02, L(5) - 0.05, "A MOUSE?! 🐭", "#ff7a2a", -0.03, 62],
  [tBump - 0.03, L(7) - 0.05, "BUMP! 🎂", "#e8303a", 0.04, 76],
  [tHeat - 0.05, L(8) - 0.08, "HEATWAVE 🔥", "#ff5a1a", -0.03, 66],
  [tAlready, L(9) - 0.08, "ALREADY FRIED 🍳", "#ffb81a", 0.03, 58],
  [tHot - 0.02, tNowhere - 0.2, "40°C 🌡️", "#e8303a", -0.03, 72],
  [tNowhere - 0.1, tDegree - 0.1, "NOWHERE TO GO 😬", "#5a3ad8", 0.03, 56],
  [tDegree - 0.02, tRoller - 0.1, "41°C 🥵", "#e8303a", -0.04, 72],
  [tCoaster - 0.05, L(14) - 0.05, "ROLLER COASTER 🎢", "#ff4a98", 0.03, 62],
  [tFlat - 0.05, L(15) - 0.05, "STAYS FLAT ✅", "#1ab86a", -0.03, 62],
  [tBump15 - 0.03, L(16) - 0.1, "EXPANSION JOINT 🌉", "#2b8eff", 0.02, 54],
];
const FACTS = [
  [tSqueeze - 0.1, tFlat - 0.15, "Steel grows ~1.2 cm per 100 m for every 10°C"],
  [tTop - 0.1, tSend - 0.2, "That's why bridges have metal teeth you drive over"],
];
const PILL_Y = Math.round(H * 0.085);
function factPill(t) {
  for (const [t0, t1, txt] of FACTS) {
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
// heat shimmer: from the heatwave on, the lower part of the frame wobbles in horizontal slices + a warm grade
function heatFx(t) {
  const k = sstep(L(7), tHeat + 0.8, t) * 0.9; if (k <= 0.01) return;
  wctx.clearRect(0, 0, W, H); wctx.drawImage(out, 0, 0); const g = octx;
  for (let y = Math.round(H * 0.45); y < H; y += 12) { const dx = Math.sin(y * 0.045 + t * 9) * 3.2 * k; g.drawImage(wcv, 0, y, W, 12, dx, y, W, 12); }
  g.save(); g.globalCompositeOperation = "soft-light"; g.fillStyle = `rgba(255,120,40,${0.22 * k})`; g.fillRect(0, 0, W, H); g.restore();
}
function clipCheck() {
  for (const ch of ALL) { if (!ch.root.visible) continue;
    const hc = ch.headG.getWorldPosition(new THREE.Vector3()), s = toScreen(hc); if (s.z > 1 || s.x < -200 || s.x > W + 200 || s.y < -200 || s.y > H + 200) continue;
    const top = toScreen(hc.clone().add(V(0, 0.62, 0)));
    if (top.y < H * 0.02 || s.x < W * 0.06 || s.x > W * 0.94) { octx.save(); octx.strokeStyle = "#ff0000"; octx.lineWidth = 10; octx.strokeRect(s.x - 60, s.y - 60, 120, 120); octx.restore(); } }
}
function post(t) {
  heatFx(t);
  if (t > tPurpose - 0.1 && t < tPurpose + 0.5) impactLines(t, tPurpose - 0.04, { x: W / 2, y: H * 0.42 }, 0.4);
  if (t > tBump - 0.1 && t < tBump + 0.5) impactLines(t, tBump - 0.02, { x: W / 2, y: H * 0.45 }, 0.35);
  if (t > tCoaster - 0.1 && t < tCoaster + 0.5) impactLines(t, tCoaster - 0.02, { x: W / 2, y: H * 0.42 }, 0.4);
  const TOP = H * 0.105;
  for (const [t0, t1, txt, col, rot, fs] of CHIPS) if (t > t0 && t < t1) chip(txt, W / 2, TOP + (FACTS.some(([a, b]) => t > a && t < b) ? 130 : 0), t, t0, col, rot, fs);
  whipFx(t); factPill(t);
  if (CLIPCHECK) clipCheck();
}
function thumbText() {
  const g = octx; g.save(); g.textAlign = "center"; g.lineJoin = "round";
  const line = (txt, y, size, fill, rot = 0) => { g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, sans-serif`; g.lineWidth = size * 0.2; g.strokeStyle = "#14110f"; g.strokeText(txt, 0, 0); g.fillStyle = fill; g.fillText(txt, 0, 0); g.restore(); };
  line("WHY BRIDGES", H * 0.085, 124, "#ffffff"); line("HAVE GAPS 🌉", H * 0.165, 124, "#ffd23f", -0.03);
  g.restore();
}

// ================================================================== install
function setup(t) {
  frame(t);
  let c = R(t);
  c = pulse(c, t, tPurpose - 0.04, 0.22, 0.4); c = pulse(c, t, tBump, 0.12, 0.35); c = pulse(c, t, tCoaster, 0.18, 0.45); c = pulse(c, t, tMouse17 + 0.05, 0.08, 0.4);
  const look = c.look;
  return { ...c, mood: moodF(t), center: V(look.x, 0, look.z), shadow: 14, focus: c.pos.distanceTo(look), aperture: 0.006 };
}
const thumbSeg = { t0: -1, t1: 1e9, show: [set], flash: 0, push: 0, hand: 0, setup: () => { const t = tCoaster + 1.2; frame(t); return { ...cam(V(BX - 9.5, 3.0, 9.5), V(BX - 2.5, 1.0, 0.2), 48), mood: "heat", center: V(3.5, 0, 0), shadow: 16 }; } };
installFrames({
  segments: THUMB ? [thumbSeg] : [{ t0: -1, t1: DUR + 1, show: [set], setup, push: 0.03 }],
  allSets: [set], flash: false, sat: 1.18, post: THUMB ? thumbText : post,
  warm: THUMB || new URLSearchParams(location.search).has("nowarm") ? [] : [0.3, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40],
});
