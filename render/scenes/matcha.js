// "Why Matcha Is Bright Green" Short.
// Places: an old Uji tea field (rows of tea bushes, a farmer's hut with a stone mill, a reed-mat shade roof),
// a modern cafe (the matcha latte), a diagram stage (a leaf with a face, the sun, chlorophyll) and a modern
// farm under black shade nets. Cold open: the mats go on and the leaves glow; the ending returns to it so it loops.
import {
  THREE, RoundedBoxGeometry, W, H, TL, DUR, clamp, lerp, sstep, easeIO, easeOut, easeIn, V, vl, mulberry, popIn, wt, LS, LE,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS, drawFace,
  makeStick, blinkAt, talking, signText, makeBoard, glowSprite, makePuffs, burst, hidePool,
  P, cam, makeRig, installFrames,
} from "../lib/core.js";

const rnd2 = mulberry(1450);
const RR = (a, b) => a + (b - a) * rnd2();
const PI = Math.PI;

// ================================================================== moods
Object.assign(MOODS, {
  uji: { top: 0x6aaee6, bot: 0xe8f2e4, sun: 0xfff0d2, sunI: 2.6, sunDir: [7, 11, 7], hemiS: 0xd8ecff, hemiG: 0x6a7a4a, hemiI: 1.0, fog: 0xcfe0e6, fogN: 35, fogF: 150, exp: 1.0, sunSky: [0.55, 0.62, 0.55], stars: 0 },
  shade: { top: 0x6aaee6, bot: 0xe8f2e4, sun: 0xfff0d2, sunI: 2.4, sunDir: [7, 11, 7], hemiS: 0xc0d8c8, hemiG: 0x3a4a2a, hemiI: 0.62, fog: 0xcfe0e6, fogN: 35, fogF: 150, exp: 1.08, sunSky: [0.55, 0.62, 0.55], stars: 0 },
  cafe: { top: 0xffe8cc, bot: 0xffd8b0, sun: 0xffe6c4, sunI: 1.9, sunDir: [-6, 9, 7], hemiS: 0xfff2e2, hemiG: 0x8a6a4a, hemiI: 1.1, fog: 0xe8d8c4, fogN: 25, fogF: 70, exp: 1.0, sunSky: [-0.5, 0.4, 1], stars: 0 },
  diag: { top: 0x10203e, bot: 0x1c3460, sun: 0xfff0d8, sunI: 2.0, sunDir: [4, 10, 8], hemiS: 0xa8c0ff, hemiG: 0x1a2440, hemiI: 1.0, fog: 0x14264a, fogN: 30, fogF: 90, exp: 1.05, sunSky: [0, 0.8, -1], stars: 0 },
  farm: { top: 0x5aa2e2, bot: 0xeaf4ea, sun: 0xfff4dc, sunI: 2.7, sunDir: [-6, 12, 8], hemiS: 0xd8ecff, hemiG: 0x5a6a3a, hemiI: 1.05, fog: 0xd8e8ee, fogN: 40, fogF: 160, exp: 1.0, sunSky: [-0.4, 0.5, -1], stars: 0 },
});

// ================================================================== textures + materials
const T = {};
T.soil = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#7a6a48"; g.fillRect(0, 0, w, h); speckle(g, w, h, 900, ["#5a4a30", "#8a7a52", "#6a8a40", "#4a6a2a"], 2, 12, 0.45); }, [14, 14]);
T.leaf = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); speckle(g, w, h, 700, ["#c8c8c8", "#ffffff", "#9a9a9a", "#e0e0e0"], 3, 10, 0.55); }, [6, 1]);
T.reed = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#b89a5a"; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 5) { g.fillStyle = ["#a08448", "#c8aa68", "#94783e"][(x / 5) % 3]; g.fillRect(x, 0, 3, h); } g.fillStyle = "rgba(60,40,15,0.5)"; for (let y = 32; y < h; y += 64) g.fillRect(0, y, w, 4); }, [3, 1]);
T.plaster = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#e6dcc4"; g.fillRect(0, 0, w, h); speckle(g, w, h, 300, ["#d4c8ac", "#f2ead6"], 4, 18, 0.25); }, [2, 2]);
T.grid = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#16294c"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(120,170,255,0.35)"; g.lineWidth = 2; for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); } }, [12, 12]);
T.hills = canvasTex(512, 256, (g, w, h) => { g.fillStyle = "#4a7a3a"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 12) { g.fillStyle = y % 24 ? "#3a6a2e" : "#5a8a44"; g.fillRect(0, y, w, 7); } }, [4, 2]);

const MAT = {
  soil: new THREE.MeshStandardMaterial({ map: T.soil, roughness: 1 }),
  sunLeaf: new THREE.MeshStandardMaterial({ map: T.leaf, color: 0x7a8a3e, roughness: 0.8 }),
  shadeLeaf: new THREE.MeshStandardMaterial({ map: T.leaf, color: 0x7a8a3e, roughness: 0.7, emissive: 0x30ff50, emissiveIntensity: 0 }),
  reed: new THREE.MeshStandardMaterial({ map: T.reed, roughness: 0.95, side: THREE.DoubleSide }),
  wood: new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xb08050, roughness: 0.75 }),
  darkWood: new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0x5a3820, roughness: 0.75 }),
  bamboo: M.std(0xc8b070, { roughness: 0.6 }),
  stone: M.std(0x8a8880, { roughness: 0.85 }),
  plaster: new THREE.MeshStandardMaterial({ map: T.plaster, roughness: 0.95 }),
  powder: M.std(0x7a6a3a, { roughness: 1 }),
  tea: M.std(0x6a5a30, { roughness: 0.3 }),
  ceramic: M.std(0x3a3a40, { roughness: 0.4 }),
  white: M.std(0xf6f2ea, { roughness: 0.35 }),
  latte: M.std(0x7ac850, { roughness: 0.4 }),
  net: new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.9, transparent: true, opacity: 0.92, side: THREE.DoubleSide }),
};
const C_DULL = new THREE.Color(0x7a8a3e), C_GLOW = new THREE.Color(0x2ee04e), C_BROWN = new THREE.Color(0x7a6232), C_MATCHA = new THREE.Color(0x56c83a);
const sparkle = makePuffs(22, TEX.glowWhite, 0xb8ffb0, THREE.AdditiveBlending);
const steam = makePuffs(8, TEX.smoke, 0xe8e8e8);
const own = (ch, parent) => { scene.remove(ch.root); parent.add(ch.root); return ch; };
const adopt = (pool, parent) => pool.forEach((p) => { scene.remove(p.s); parent.add(p.s); });
// conical straw farmer's hat (kasa)
function kasa(ch, col = 0xd8b868) {
  const g = new THREE.Group(); const m = M.std(col, { roughness: 0.9, side: THREE.DoubleSide });
  const c = mesh(new THREE.ConeGeometry(0.62, 0.32, 28, 1, true), m); withOutline(c, 0.01); g.add(c);
  const k = mesh(new THREE.SphereGeometry(0.04, 8, 6), M.std(0x8a6a3a)); k.position.y = 0.17; g.add(k);
  g.position.y = 0.42; g.rotation.x = -0.12; ch.headG.add(g); return g;
}

// ================================================================== the Uji tea field (origin)
const field = new THREE.Group(); scene.add(field);
{
  const gr = mesh(new THREE.PlaneGeometry(120, 120), MAT.soil, false, true); gr.rotation.x = -PI / 2; field.add(gr);
  // distant mountains
  for (let k = 0; k < 9; k++) { const r = 14 + (k % 3) * 6; const mt = mesh(new THREE.ConeGeometry(r, r * 0.8, 10), M.std([0x5a7a5a, 0x6a8a6a, 0x4a6a5a][k % 3], { roughness: 1, flatShading: true }), false, false); mt.position.set(-60 + k * 16, r * 0.4 - 1, -55 - (k % 2) * 12); field.add(mt); }
  // tree line
  for (let k = 0; k < 22; k++) { const tr = new THREE.Group(); cyl(0.12, 0.16, 1.4, MAT.darkWood, 0, 0.7, 0, tr, 8); const c = mesh(new THREE.SphereGeometry(1.0, 10, 8), M.std(0x3a6a34, { flatShading: true })); c.position.y = 2.0; c.scale.set(1, 1.3, 1); tr.add(c); tr.position.set(-16 + k * 1.6 + RR(-0.4, 0.4), 0, -12 - RR(0, 3)); tr.scale.setScalar(RR(0.9, 1.4)); field.add(tr); }
}
// rows of tea bushes (x from -2.2 to 9); the five rows under the roof are split at the roof edge
const ROOF = { x0: -1.6, x1: 5.0, z0: -4.6, z1: 1.4, y: 2.45 };
const ROW_Z = [-6.4, -5.2, -4.0, -2.8, -1.6, -0.4, 0.8, 2.6, 3.8];
const shadeRows = [];
function bushRow(x0, x1, z, mat) {
  const len = x1 - x0; const b = mesh(new RoundedBoxGeometry(len, 0.9, 0.78, 4, 0.32), mat); b.position.set((x0 + x1) / 2, 0.45, z); field.add(b); withOutline(b, 0.008);
  for (let k = 0; k < len / 0.5; k++) { const s = mesh(new THREE.SphereGeometry(0.22, 10, 8), mat); s.position.set(x0 + 0.25 + k * 0.5, 0.82 + RR(-0.03, 0.05), z + RR(-0.2, 0.2)); s.scale.set(1.2, 0.55, 1.1); field.add(s); }
  return b;
}
ROW_Z.forEach((z) => {
  const under = z > ROOF.z0 && z < ROOF.z1;
  if (under) { shadeRows.push(bushRow(-1.45, 4.85, z, MAT.shadeLeaf)); bushRow(5.15, 9.0, z, MAT.sunLeaf); }
  else bushRow(-2.2, 9.0, z, MAT.sunLeaf);
});
// shade roof (tana): posts, beams, reed mats that slide on from +x, side curtains on +z
const roofG = new THREE.Group(); field.add(roofG);
const posts = [], beams = [], mats = [], curtains = [];
for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = lerp(ROOF.x0, ROOF.x1, i / 3), z = lerp(ROOF.z0, ROOF.z1, j / 3); const p = cyl(0.045, 0.05, ROOF.y, MAT.bamboo, x, ROOF.y / 2, z, roofG, 8); p.userData.k = i * 4 + j; posts.push(p); }
for (let j = 0; j < 4; j++) { const z = lerp(ROOF.z0, ROOF.z1, j / 3); const b = cyl(0.035, 0.035, ROOF.x1 - ROOF.x0 + 0.3, MAT.bamboo, (ROOF.x0 + ROOF.x1) / 2, ROOF.y, z, roofG, 8); b.rotation.z = PI / 2; beams.push(b); }
const MAT_W = (ROOF.z1 - ROOF.z0) / 6, MAT_L = ROOF.x1 - ROOF.x0 + 0.2;
for (let k = 0; k < 6; k++) { const m = mesh(new THREE.BoxGeometry(MAT_L, 0.03, MAT_W + 0.04), MAT.reed); m.position.set(0, ROOF.y + 0.04, ROOF.z0 + MAT_W * (k + 0.5)); roofG.add(m); mats.push(m); }
const matX = (u) => lerp(ROOF.x1 + MAT_L * 0.5 + 0.5, (ROOF.x0 + ROOF.x1) / 2, u); // u = 0 off, 1 fully on
const CUR_H = 1.45;
for (let k = 0; k < 5; k++) { const g = new THREE.Group(); g.position.set(ROOF.x0 + 0.66 + k * 1.32, ROOF.y, ROOF.z1 + 0.03); const c = mesh(new THREE.BoxGeometry(1.32, CUR_H, 0.025), MAT.reed); c.position.y = -CUR_H / 2; g.add(c); const roll = cyl(0.05, 0.05, 1.34, MAT.reed, 0, -0.05, 0.02, g, 10); roll.rotation.z = PI / 2; g.userData = { c, roll }; roofG.add(g); curtains.push(g); }
const rope = cyl(0.008, 0.008, 1, M.std(0x8a7a5a), 0, 0, 0, field, 5);
const glowLight = new THREE.PointLight(0x60ff70, 0, 7, 1.6); glowLight.position.set(1.7, 1.4, -1.6); field.add(glowLight);
const sunGlow = new THREE.PointLight(0xfff0c0, 0, 6, 1.5); field.add(sunGlow);
function setRoof(o) {
  roofG.visible = !!o.show;
  posts.forEach((p) => { const u = o.posts == null ? 1 : o.posts(p.userData.k); p.visible = u > 0.01; p.scale.set(1, Math.max(0.01, u), 1); p.position.y = ROOF.y * u / 2; });
  beams.forEach((b, j) => { const u = o.beams == null ? 1 : o.beams(j); b.visible = u > 0.01; b.scale.set(1, Math.max(0.01, u), 1); });
  mats.forEach((m, k) => { const u = o.mats == null ? 1 : o.mats(k); m.visible = u > 0.01; m.position.x = matX(u); });
  curtains.forEach((c, k) => { c.visible = !!o.curtains; const sc = 1 - 0.8 * (o.lift && k === 2 ? o.lift : 0); c.userData.c.scale.y = sc; c.userData.c.position.y = -CUR_H * sc / 2; c.userData.roll.position.y = -CUR_H * sc + 0.02; c.userData.roll.scale.setScalar(1); c.userData.roll.scale.set(1 + 1.6 * (1 - sc), 1, 1 + 1.6 * (1 - sc)); });
}
function setGlow(g) {
  MAT.shadeLeaf.color.copy(C_DULL).lerp(C_GLOW, g); MAT.shadeLeaf.emissiveIntensity = 0.55 * g;
  glowLight.intensity = 9 * g;
}
// the farmer's hut with the work table, stone mill, tea bowl, brazier
const HUT = V(-5.0, 0, -2.2);
{
  const h = new THREE.Group(); h.position.copy(HUT); field.add(h);
  box(3.4, 3.0, 0.15, MAT.plaster, 0, 1.5, -0.6, h);
  for (const s of [-1, 1]) { box(0.15, 3.0, 1.6, MAT.plaster, s * 1.7, 1.5, 0.1, h); cyl(0.07, 0.07, 3.0, MAT.darkWood, s * 1.7, 1.5, 0.95, h, 8); }
  const rf = box(4.0, 0.12, 2.6, MAT.darkWood, 0, 3.25, 0.2, h); rf.rotation.x = 0.22;
  box(3.4, 0.12, 0.12, MAT.darkWood, 0, 2.95, 0.95, h);
  // short noren curtains
  for (let k = 0; k < 3; k++) box(0.5, 0.5, 0.02, M.std(0x2a3a6a), -0.6 + k * 0.6, 2.62, 0.97, h);
}
const sign = makeBoard(1.6, 0.42, (g, w, h) => { g.fillStyle = "#2a1a10"; g.fillRect(0, 0, w, h); signText(g, "UJI · JAPAN", w / 2, h / 2 + 4, h * 0.5, "#f2e2b8", null); }, { frameMat: MAT.wood, glow: 0.35, parent: field });
sign.position.set(HUT.x, 2.3, HUT.z - 0.5);
const TABLE = V(-5.0, 0.95, -1.15);
const hutFill = new THREE.PointLight(0xfff0d8, 6, 5, 1.4); hutFill.position.set(-4.6, 2.2, 0.6); field.add(hutFill);
{ const t = box(1.7, 0.08, 0.75, MAT.wood, TABLE.x, TABLE.y - 0.04, TABLE.z, field); withOutline(t, 0.006); for (const sx of [-0.75, 0.75]) for (const sz of [-0.3, 0.3]) box(0.06, 0.91, 0.06, MAT.darkWood, TABLE.x + sx, 0.455, TABLE.z + sz, field); }
const MILL = V(TABLE.x - 0.45, TABLE.y, TABLE.z - 0.05);
const millTop = new THREE.Group(); millTop.position.copy(MILL).add(V(0, 0.2, 0)); field.add(millTop);
{ cyl(0.2, 0.22, 0.12, MAT.stone, MILL.x, MILL.y + 0.06, MILL.z, field, 20); cyl(0.25, 0.25, 0.02, MAT.stone, MILL.x, MILL.y + 0.01, MILL.z, field, 20); const t = cyl(0.19, 0.19, 0.12, MAT.stone, 0, 0, 0, millTop, 20); withOutline(t, 0.005); const hnd = cyl(0.015, 0.015, 0.16, MAT.darkWood, 0.15, 0.12, 0, millTop, 6); }
const millPowder = mesh(new THREE.SphereGeometry(0.1, 14, 8, 0, PI * 2, 0, PI / 2), MAT.powder); millPowder.position.copy(MILL).add(V(0.0, 0.02, 0.2)); millPowder.scale.set(1, 0.4, 1); field.add(millPowder);
const BOWL = V(TABLE.x + 0.18, TABLE.y, TABLE.z + 0.12);
const bowl = new THREE.Group(); bowl.position.copy(BOWL); field.add(bowl);
{ const b = mesh(new THREE.CylinderGeometry(0.11, 0.07, 0.09, 20, 1, true), M.std(0x3a3a42, { side: THREE.DoubleSide, roughness: 0.4 })); b.position.y = 0.045; bowl.add(b); cyl(0.07, 0.07, 0.01, M.std(0x3a3a42), 0, 0.005, 0, bowl, 16); const tea = mesh(new THREE.CircleGeometry(0.1, 20), MAT.tea); tea.rotation.x = -PI / 2; tea.position.y = 0.075; bowl.add(tea); }
const tray = new THREE.Group(); tray.position.set(TABLE.x + 0.55, TABLE.y, TABLE.z - 0.1); field.add(tray);
{ box(0.4, 0.03, 0.3, MAT.bamboo, 0, 0.015, 0, tray); for (let k = 0; k < 10; k++) { const l = mesh(new THREE.SphereGeometry(0.04, 8, 6), MAT.sunLeaf); l.scale.set(1, 0.25, 0.55); l.position.set(RR(-0.15, 0.15), 0.035, RR(-0.1, 0.1)); l.rotation.y = RR(0, PI); tray.add(l); } }
const brazier = new THREE.Group(); brazier.position.copy(tray.position).sub(V(0, 0.0, 0)); field.add(brazier);
{ box(0.34, 0.12, 0.26, M.std(0x3a2a22), 0, -0.06, 0, brazier); const e = glowSprite(0xff6a20, 0.3, TEX.glowWarm, brazier); e.position.y = -0.02; }
brazier.position.y = TABLE.y - 0.01; tray.position.y = TABLE.y + 0.04;
const fan = new THREE.Group(); { const f = mesh(new THREE.CircleGeometry(0.15, 16, 0, PI), M.std(0xe8d8b8, { side: THREE.DoubleSide })); f.position.y = 0.12; fan.add(f); cyl(0.01, 0.01, 0.14, MAT.darkWood, 0, 0.05, 0, fan, 5); } field.add(fan);
const tinyLeaf = mesh(new THREE.SphereGeometry(0.035, 10, 6), MAT.sunLeaf); tinyLeaf.scale.set(1, 1.6, 0.3); field.add(tinyLeaf);
const whisk = new THREE.Group(); { cyl(0.02, 0.025, 0.1, MAT.bamboo, 0, 0.12, 0, whisk, 8); const h = mesh(new THREE.CylinderGeometry(0.035, 0.012, 0.08, 12, 1, true), MAT.bamboo); h.position.y = 0.04; whisk.add(h); } field.add(whisk);
adopt(sparkle, field); adopt(steam, field);
// characters in the field
const farmer = own(makeStick({ shirt: 0x34508a, belt: 0x2a1a10, hat: "hair", hatColor: 0x1a1410, shoes: 0x3a2a1a, faceBase: { browCol: "#1a1410", browW: 13 } }), field);
kasa(farmer);
const helper = own(makeStick({ shirt: 0x6a4a2a, belt: 0x2a2a2a, hat: "hair", hatColor: 0x2a2018, shoes: 0x2a2a2a }), field); kasa(helper, 0xc8a860);
const nb1 = own(makeStick({ shirt: 0x8a3a3a, belt: 0x1a1a1a, hat: "hair", hatColor: 0x1a1410, faceBase: { mustache: true, browCol: "#1a1410" } }), field); kasa(nb1, 0xe0c078);
const nb2 = own(makeStick({ shirt: 0x5a6a3a, dress: 0x5a6a3a, hat: "hair", hatColor: 0x2a1a10, faceBase: { blush: true } }), field);
const fieldCast = [farmer, helper, nb1, nb2];
const hammer = new THREE.Group(); { cyl(0.012, 0.012, 0.3, MAT.darkWood, 0, 0.15, 0, hammer, 6); const hd = cyl(0.04, 0.04, 0.12, MAT.darkWood, 0, 0.3, 0, hammer, 10); hd.rotation.z = PI / 2; } field.add(hammer);

// ================================================================== the modern cafe
const CP = V(0, 0, 300);
const cafe = new THREE.Group(); cafe.position.copy(CP); scene.add(cafe);
{
  const fl = mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ map: TEX.planks, roughness: 0.7 }), false, true); fl.rotation.x = -PI / 2; cafe.add(fl);
  const back = mesh(new THREE.PlaneGeometry(12, 5), M.std(0x3a5a4a), false, true); back.position.set(0, 2.5, -2.5); cafe.add(back);
  const win = mesh(new THREE.PlaneGeometry(2.6, 1.7), new THREE.MeshBasicMaterial({ color: 0xfff4dc }), false, false); win.position.set(-1.2, 1.9, -2.48); cafe.add(win);
  for (const dx of [-1.3, 0, 1.3]) box(0.06, 1.7, 0.04, M.std(0xf2f0ea), -1.2 + dx, 1.9, -2.45, cafe);
  box(2.7, 0.06, 0.06, M.std(0xf2f0ea), -1.2, 1.9, -2.45, cafe);
  for (let k = 0; k < 3; k++) { box(1.6, 0.05, 0.3, MAT.wood, 1.7, 1.3 + k * 0.5, -2.35, cafe); for (let j = 0; j < 4; j++) { const c = cyl(0.06, 0.05, 0.12, M.std([0xf2f0ea, 0x56c83a, 0xe8b878, 0x3a3a40][(j + k) % 4]), 1.15 + j * 0.36, 1.39 + k * 0.5, -2.32, cafe, 12); } }
  const pot = cyl(0.18, 0.14, 0.35, M.std(0xe8e2d8), -2.6, 0.175, -1.8, cafe, 14); const pl = mesh(new THREE.SphereGeometry(0.45, 10, 8), M.std(0x3a8a3a, { flatShading: true })); pl.position.set(-2.6, 0.75, -1.8); cafe.add(pl);
  const tb = cyl(0.5, 0.5, 0.04, MAT.wood, 0, 0.76, 0, cafe, 28); withOutline(tb, 0.006); cyl(0.04, 0.04, 0.74, M.std(0x2a2a2a), 0, 0.37, 0, cafe, 8); cyl(0.25, 0.25, 0.03, M.std(0x2a2a2a), 0, 0.015, 0, cafe, 16);
  box(0.5, 0.05, 0.45, MAT.darkWood, 0, 0.47, -0.75, cafe); box(0.5, 0.55, 0.05, MAT.darkWood, 0, 0.75, -0.98, cafe);
  for (const sx of [-0.22, 0.22]) for (const sz of [-0.53, -0.95]) box(0.04, 0.47, 0.04, MAT.darkWood, sx, 0.235, sz, cafe);
  const sg = makeBoard(1.3, 0.4, (g, w, h) => { g.fillStyle = "#f4efe2"; g.fillRect(0, 0, w, h); signText(g, "MATCHA LATTE", w / 2, h / 2 + 4, h * 0.42, "#2e7a2e", null); }, { frame: false, glow: 0.35, parent: cafe }); sg.position.set(1.7, 2.95, -2.45);
}
const cup = new THREE.Group(); cafe.add(cup);
{ const c = mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.13, 20, 1, true), M.std(0xf6f2ea, { side: THREE.DoubleSide, roughness: 0.35 })); c.position.y = 0.065; cup.add(c); cyl(0.055, 0.055, 0.01, MAT.white, 0, 0.005, 0, cup, 16); const top = mesh(new THREE.CircleGeometry(0.066, 20), MAT.latte); top.rotation.x = -PI / 2; top.position.y = 0.12; cup.add(top); const art = mesh(new THREE.CircleGeometry(0.025, 14), MAT.white); art.rotation.x = -PI / 2; art.position.y = 0.121; art.scale.set(1, 1.4, 1); cup.add(art); const hd = mesh(new THREE.TorusGeometry(0.035, 0.01, 6, 14, PI), MAT.white); hd.position.set(0.075, 0.065, 0); hd.rotation.z = -PI / 2; cup.add(hd); }
const cupPuff = makePuffs(8, TEX.smoke, 0x8a7a50); adopt(cupPuff, cafe);
const guest = own(makeStick({ shirt: 0xe86a8a, hat: "hair", hatColor: 0x5a3018, shoes: 0xf2f2f2, faceBase: { blush: true, browCol: "#5a3018" } }), cafe);
// long hair on the back of her head
{ const hm = M.std(0x5a3018, { roughness: 0.6 }); const back = mesh(new THREE.SphereGeometry(0.39, 20, 14, 0, PI * 2, 0, PI * 0.75), hm); back.position.set(0, -0.02, -0.07); back.scale.set(1, 1.15, 0.9); back.rotation.x = -0.5; guest.headG.add(back); }

// ================================================================== the diagram stage: a leaf, the sun, chlorophyll
const DGP = V(-300, 0, 0);
const diag = new THREE.Group(); diag.position.copy(DGP); scene.add(diag);
{
  const fl = mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: T.grid, roughness: 0.8 }), false, true); fl.rotation.x = -PI / 2; diag.add(fl);
  const bd = mesh(new THREE.CylinderGeometry(14, 14, 20, 48, 1, true, PI * 0.6, PI * 0.8), new THREE.MeshStandardMaterial({ map: T.grid, roughness: 0.9, side: THREE.BackSide }), false, false); bd.position.set(0, 10, 6); diag.add(bd);
}
const leafM = M.std(0x9aba4a, { roughness: 0.6, emissive: 0x30c040, emissiveIntensity: 0 });
const leafG = new THREE.Group(); leafG.position.set(0, 1.35, 0); diag.add(leafG);
{
  const s = new THREE.Shape(); s.moveTo(0, -0.95); s.bezierCurveTo(0.78, -0.55, 0.82, 0.45, 0, 1.05); s.bezierCurveTo(-0.82, 0.45, -0.78, -0.55, 0, -0.95);
  const lf = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 24 }), leafM); leafG.add(lf); withOutline(lf, 0.012);
  const rib = box(0.025, 1.7, 0.02, M.std(0xd8e8a0), 0, 0.05, 0.065, leafG);
  const st = cyl(0.03, 0.03, 0.9, M.std(0x6a8a3a), 0, -1.35, 0.02, leafG, 8);
}
const leafFaceCv = document.createElement("canvas"); leafFaceCv.width = leafFaceCv.height = 512;
const leafFaceTex = new THREE.CanvasTexture(leafFaceCv); leafFaceTex.colorSpace = THREE.SRGBColorSpace;
const leafFace = mesh(new THREE.PlaneGeometry(0.85, 0.85), new THREE.MeshBasicMaterial({ map: leafFaceTex, transparent: true, depthWrite: false }), false, false); leafFace.position.set(0, 0.28, 0.075); leafG.add(leafFace);
let leafFaceKey = "";
function setLeafFace(f) { const k = JSON.stringify(f); if (k === leafFaceKey) return; leafFaceKey = k; const g = leafFaceCv.getContext("2d"); drawFace(g, Object.assign({ eyes: "dot", brow: 0, mouth: "smile" }, f), { x: 0, y: 0 }); leafFaceTex.needsUpdate = true; }
const dots = [];
{ let n = 0; while (dots.length < 46 && n < 2000) { n++; const x = RR(-0.6, 0.6), y = RR(-0.75, 0.85); if ((x / 0.58) ** 2 + ((y - 0.05) / 0.85) ** 2 > 1) continue; if (Math.abs(x) < 0.32 && y > 0.0 && y < 0.55) continue; if (Math.abs(x) < 0.03) continue; const d = mesh(new THREE.SphereGeometry(0.035, 10, 8), M.std(0x1aa83a, { emissive: 0x2aff4a, emissiveIntensity: 0.4 })); d.position.set(x, y, 0.07); leafG.add(d); dots.push(d); } }
const sunG = new THREE.Group(); sunG.position.set(0.62, 2.85, 0.2); sunG.scale.setScalar(0.8); diag.add(sunG);
{ const s = mesh(new THREE.SphereGeometry(0.3, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffe060 })); sunG.add(s); withOutline(s, 0.012); const gl = glowSprite(0xffd040, 1.6, TEX.glowWarm, sunG); for (let k = 0; k < 10; k++) { const r = box(0.05, 0.22, 0.02, new THREE.MeshBasicMaterial({ color: 0xffd040 }), 0, 0, 0, sunG); const a = k / 10 * PI * 2; r.position.set(Math.sin(a) * 0.46, Math.cos(a) * 0.46, 0); r.rotation.z = -a; } }
const photons = makePuffs(14, TEX.glowWhite, 0xfff2a0, THREE.AdditiveBlending); adopt(photons, diag);
const dMat = mesh(new THREE.BoxGeometry(1.5, 0.03, 0.7), MAT.reed); dMat.rotation.set(0.9, 0, 0.3); diag.add(dMat);
const sweets = [], bitters = [];
for (let k = 0; k < 3; k++) { const c = mesh(new RoundedBoxGeometry(0.16, 0.16, 0.16, 2, 0.03), M.std(0xfff8f0, { roughness: 0.3 })); c.position.set(-1.05 + (k % 2) * 0.2, 0.25 + k * 0.17, 0.3); diag.add(c); withOutline(c, 0.006); sweets.push(c); }
for (let k = 0; k < 3; k++) { const b = mesh(new THREE.IcosahedronGeometry(0.1, 0), M.std(0x6a3a8a, { flatShading: true })); b.position.set(1.0 + (k % 2) * 0.2, 0.25 + k * 0.17, 0.3); diag.add(b); withOutline(b, 0.006); bitters.push(b); }
function labelBoard(text, w, col = "#ffd23f", ink = "#14213d", size = 0.5) {
  const b = makeBoard(w, 0.42, (g, cw, ch) => { g.fillStyle = col; g.beginPath(); g.roundRect(4, 4, cw - 8, ch - 8, 40); g.fill(); g.lineWidth = 10; g.strokeStyle = ink; g.stroke(); signText(g, text, cw / 2, ch / 2 + 4, ch * size, ink, null); }, { frame: false, glow: 0.5, transparent: true, parent: diag });
  b.visible = false; return b;
}
const LABELS = [
  ["THE SECRET", 1.7, "#fff2c8", 0.58],
  ["CHLOROPHYLL = SUN CATCHER", 3.0, "#9ef08a", 0.42],
  ["NO SUN? MAKE MORE!", 2.4, "#ffb347", 0.48],
  ["MORE CHLOROPHYLL = GREENER", 3.0, "#5ee06a", 0.42],
  ["MORE SWEET, LESS BITTER", 2.8, "#ffd6f0", 0.44],
].map(([t, w, c, s]) => { const b = labelBoard(t, w, c, "#14213d", s); b.position.set(-0.15, 3.62, 0.3); return b; });

// ================================================================== the modern farm under black shade nets
const STP = V(300, 0, 0);
const farm = new THREE.Group(); farm.position.copy(STP); scene.add(farm);
{
  const gr = mesh(new THREE.PlaneGeometry(120, 120), MAT.soil, false, true); gr.rotation.x = -PI / 2; farm.add(gr);
  for (let i = 0; i < 9; i++) {
    const z = -1.0 - i * 1.7, len = 22;
    const b = mesh(new RoundedBoxGeometry(len, 0.9, 0.85, 4, 0.32), MAT.shadeLeaf.clone()); b.material.color.setHex(0x2ec84a); b.material.emissiveIntensity = 0.12; b.position.set(0, 0.45, z); farm.add(b);
    const n = mesh(new THREE.BoxGeometry(len, 0.02, 1.35), MAT.net); n.position.set(0, 1.75, z); farm.add(n);
    for (let x = -10; x <= 10; x += 4) cyl(0.03, 0.03, 1.75, M.std(0x9a9a9a, { metalness: 0.5 }), x, 0.875, z + 0.68, farm, 6);
  }
  for (let k = 0; k < 4; k++) { const h = mesh(new THREE.SphereGeometry(16, 24, 12, 0, PI * 2, 0, PI / 2), new THREE.MeshStandardMaterial({ map: T.hills, roughness: 1 }), false, false); h.scale.set(1.6, 0.35, 1); h.position.set(-30 + k * 22, -1, -34 - (k % 2) * 8); farm.add(h); }
  const fs = makeBoard(1.8, 0.45, (g, w, h) => { g.fillStyle = "#1f4a2a"; g.fillRect(0, 0, w, h); signText(g, "UJI TEA FARM", w / 2, h / 2 + 4, h * 0.5, "#f2f0d8", null); }, { frameMat: MAT.darkWood, glow: 0.35, parent: farm }); fs.position.set(-2.4, 1.7, 0.6);
  cyl(0.05, 0.05, 1.5, MAT.darkWood, -2.4, 0.75, 0.55, farm, 8);
}
const modern = own(makeStick({ shirt: 0x2a8a8a, belt: 0x2a2a2a, hat: "cap", hatColor: 0xf2f2f2, shoes: 0x3a3a3a, faceBase: { browCol: "#2a1a10" } }), farm);

// ================================================================== helpers
function poseAt(ch, pos, ry, base, o = {}) {
  ch.root.visible = true; ch.root.position.copy(pos); ch.root.rotation.set(0, ry, 0); ch.root.updateMatrix();
  const inv = ch.root.matrix.clone().invert(); const p = P(base);
  if (o.lh) p.lh = o.lh.clone().applyMatrix4(inv).toArray();
  if (o.rh) p.rh = o.rh.clone().applyMatrix4(inv).toArray();
  ch.root.updateMatrixWorld(true); ch.pose(p);
}
const face = (ch, t, seed, f) => ch.setFace(Object.assign({}, f, blinkAt(t, seed) && !f.eyes ? { eyes: "closed" } : {}));
const FR = (tg, d, az, el, fov = 44) => { const a = az * PI / 180, e = el * PI / 180; return cam(tg.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d)), tg.clone(), fov); };
const Y = V(0, 1, 0);
const frameOf = (pos, ry) => (x, y, z) => V(x, y, z).applyAxisAngle(Y, ry).add(pos);
const local = (o, set) => o.clone().sub(set.position);
function ropeBetween(a, b) { rope.visible = true; rope.position.copy(a).add(b).multiplyScalar(0.5); rope.scale.set(1, a.distanceTo(b), 1); rope.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize()); }
function fieldBase(t) {
  fieldCast.forEach((c) => (c.root.visible = false));
  hammer.visible = fan.visible = tinyLeaf.visible = whisk.visible = rope.visible = false;
  [sparkle, steam].forEach(hidePool);
  setRoof({ show: false }); setGlow(0); sunGlow.intensity = 0;
  MAT.powder.color.copy(C_BROWN); MAT.tea.color.copy(C_BROWN).multiplyScalar(0.85);
  millTop.rotation.y = 0; bowl.position.copy(BOWL);
}
function glowSparkle(t, t0, center, spread = 2.2) { if (t > t0) burst(sparkle, t, t0, center, { life: 1.6, spread, rise: 0.6, size: 0.12, op: 1, stagger: 1.4, flatZ: 0.6 }); }

// ================================================================== story times
const tHid = wt("hid", 1), tTurned = wt("turned", 1), tGreen1 = wt("green", 1);
const tBrown2 = wt("brown", 2), tBitter2 = wt("bitter", 2);
const tUji = wt("uji", 3), tGrind = wt("grind", 4), tPowder = wt("powder", 4);
const tDull = wt("dull", 5), tBitter5 = wt("bitter", 5);
const tYounger = wt("younger", 6), tStill1 = wt("still", 6), tFaster = wt("faster", 6), tStill2 = wt("still", 6, "start", 1);
const tTry = wt("try", 7), tCrazy = wt("crazy", 7);
const tBuild = wt("build", 8), tReeds = wt("reeds", 8), tStraw = wt("straw", 8), tFields = wt("fields", 8);
const tBlocking = wt("blocking", 9), tFrom9 = wt("from", 9), tThat9 = wt("that", 9);
const tStare = wt("stare", 10);
const tLift = wt("lift", 12), tPeek = wt("peek", 12);
const tGlowing = wt("glowing", 13), tGreen13 = wt("green", 13);
const tSame = wt("same", 14);
const tSweet = wt("sweet", 15), tGone = wt("gone", 15);
const tSecret = wt("secret", 16), tCatch = wt("catch", 16), tChloro16 = wt("chlorophyll", 16);
const tBlock17 = wt("block", 17), tPanics = wt("panics", 17);
const tPumps = wt("pumps", 18), tFlood = wt("flooding", 18), tGreen18 = wt("green", 18);
const tSweet19 = wt("sweet", 19), tBitter19 = wt("bitter", 19);
const tTwist = wt("twist", 20), tNobody = wt("nobody", 20), tEvery = wt("every", 20);
const tGreenest = wt("greenest", 21), tDark21 = wt("dark", 21);
const tHid22 = wt("hid", 22);
// cuts (each lands on a whoosh cue)
const C_A = LS(2) - 0.12, C_B = LS(3) - 0.05, C_D = LS(8) - 0.1;
const C_G1 = tBlocking - 0.08, C_G2 = tFrom9 - 0.08, C_G3 = tThat9 - 0.08, C_H = LS(10) - 0.1, C_I = LS(12) - 0.1;
const C_J = LS(15) - 0.12, C_K = LS(16) - 0.18, C_L = LS(20) - 0.12, C_M = LS(21) - 0.12, C_N = LS(22) - 0.12;

// ================================================================== A / N: the mats go on (cold open + loop ending)
const FA = V(-2.15, 0, 0.12), FA_RY = PI / 2;   // farmer at the -x end of the roof, facing +x, pulling the last mat by a rope
const FAL = frameOf(FA, FA_RY);
function matsOnScene(t, pull0, pull1, glowT) {
  fieldBase(t);
  const u = easeIO(sstep(pull0, pull1, t));
  setRoof({ show: true, mats: (k) => (k === 5 ? lerp(0.25, 1, u) : 1) });
  const edge = V(matX(lerp(0.25, 1, u)) - MAT_L / 2, ROOF.y + 0.04, mats[5].position.z);
  // hand-over-hand pulling
  const ph = sstep(pull0 - 0.2, pull1, t) * 9;
  const pr = Math.sin(ph * PI);
  const rh = FAL(0.12, 1.3 + 0.12 * pr, 0.4 - 0.12 * Math.abs(pr)), lh = FAL(-0.12, 1.3 - 0.12 * pr, 0.4 - 0.12 * Math.abs(Math.cos(ph * PI)));
  poseAt(farmer, FA, FA_RY, { lean: -0.12, nod: -0.25 }, { lh, rh });
  ropeBetween(farmer.handWorld("r").clone(), edge);
  const g = glowT != null ? easeOut(sstep(glowT - 0.5, glowT + 0.25, t)) : 0;
  setGlow(g);
  if (g > 0) glowSparkle(t, glowT - 0.3, V(1.6, 1.1, -1.0), 2.6);
  face(farmer, t, 0.2, g > 0.3 ? { eyes: "wide", mouth: "grin", brow: 0.8 } : { eyes: "squint", mouth: "teeth", brow: -0.4 });
  return g;
}
const rigA = makeRig([
  { t: 0, c: FR(V(-0.9, 1.35, 0.3), 4.2, 62, 8, 46) },
  { t: tTurned, c: FR(V(-0.8, 1.3, 0.2), 3.6, 60, 9, 46) },
  { t: C_A + 0.1, c: FR(V(-0.4, 1.2, 0.0), 4.0, 64, 10, 46) },
]);
function setupA(t) { const g = matsOnScene(t, -4, tTurned - 0.1, tGreen1); return { ...rigA(t), mood: g > 0.2 ? "shade" : "uji", center: V(1, 0, -1), shadow: 9 }; }
const rigN = makeRig([
  { t: C_N - 0.2, c: FR(V(-0.6, 1.3, 0.1), 5.0, 66, 12, 46) },
  { t: tHid22, c: FR(V(-0.85, 1.35, 0.3), 4.5, 63, 9, 46) },
  { t: DUR, c: FR(V(-0.9, 1.35, 0.3), 4.2, 62, 8, 46) },
]);
// the ending mirrors the first frame: the pull finishes exactly at the end so frame 0 continues it
function setupN(t) { matsOnScene(t, DUR - 4, DUR + tTurned - 0.1, null); return { ...rigN(t), mood: "uji", center: V(1, 0, -1), shadow: 9 }; }

// ================================================================== B / M: the modern cafe latte
const CL = (x, y, z) => CP.clone().add(V(x, y, z));
const GPOS = V(0, 0, -0.62);
const GL = frameOf(GPOS, 0);
const SIT = { hipY: 0.5, lf: [-0.13, 0.04, 0.42], rf: [0.13, 0.04, 0.42], kpoleL: [0, 1, 1], kpoleR: [0, 1, 1], lean: 0.08 };
function cafeScene(t, o) {
  // o: sip window [s0, s1], brownAt, sour
  const lift = easeIO(sstep(o.s0 - 0.35, o.s0, t)) * (1 - easeIO(sstep(o.s1, o.s1 + 0.4, t)));
  const hold = GL(0.08, 1.05 + 0.1 * Math.sin(t * 1.3), 0.5);
  const mouth = GL(0.06, 1.38, 0.42);
  const rh = vl(hold, mouth, lift);
  poseAt(guest, GPOS, 0, { ...SIT, nod: -0.1 * lift }, { rh, lh: GL(-0.25, 0.86, 0.35) });
  cup.position.copy(local(guest.handWorld("r"), cafe)).add(V(0.0, -0.06, 0.03)); cup.rotation.set(-0.9 * lift, 0, 0);
  const br = o.brownAt != null ? sstep(o.brownAt - 0.1, o.brownAt + 0.25, t) : 0;
  MAT.latte.color.copy(C_MATCHA).lerp(C_BROWN, br);
  if (o.brownAt != null && t > o.brownAt - 0.1) burst(cupPuff, t, o.brownAt - 0.1, cup.position.clone().add(V(0, 0.15, 0)), { life: 0.8, spread: 0.12, rise: 0.25, size: 0.12, op: 0.6 });
  else hidePool(cupPuff);
  return lift;
}
const rigB = makeRig([
  { t: C_A, c: FR(CL(0.02, 1.4, -0.4), 2.9, 8, 6, 46) },
  { t: tBrown2, c: FR(CL(0.05, 1.3, -0.3), 2.3, 6, 10, 46) },
  { t: C_B + 0.2, c: FR(CL(0.02, 1.45, -0.5), 2.5, 4, 4, 46) },
]);
function setupB(t) {
  cafeScene(t, { s0: tBitter2 - 0.15, s1: tBitter2 + 0.5, brownAt: tBrown2 });
  const sour = t > tBitter2 + 0.1;
  face(guest, t, 0.4, sour ? { eyes: "squint", mouth: "wavy", brow: -0.7, sweat: t > tBitter2 + 0.5 } : t > tBrown2 ? { eyes: "wide", mouth: "o", brow: 0.7 } : { eyes: "happy", mouth: "smile", brow: 0.3 });
  return { ...rigB(t), mood: "cafe", center: CP, shadow: 4 };
}
const rigM = makeRig([
  { t: C_M, c: FR(CL(0.03, 1.4, -0.4), 2.8, -8, 6, 46) },
  { t: C_N + 0.2, c: FR(CL(0.03, 1.45, -0.5), 2.3, -4, 4, 46) },
]);
function setupM(t) {
  const lift = cafeScene(t, { s0: tGreenest, s1: tGreenest + 0.8 });
  face(guest, t, 0.4, lift > 0.5 ? { eyes: "closed", mouth: "o", brow: 0.4 } : t > tGreenest ? { eyes: "happy", mouth: "grin", brow: 0.6 } : { eyes: "dot", mouth: "smile", brow: 0.3 });
  return { ...rigM(t), mood: "cafe", center: CP, shadow: 4 };
}

// ================================================================== C: 500 years ago, Uji -> the hut, grinding -> bitter
const FT = V(TABLE.x, 0, TABLE.z - 0.68);   // farmer behind the work table, facing +z
const FTL = frameOf(FT, 0);
function atTable(t, base, o) { poseAt(farmer, FT, 0, { lean: 0.1, nod: 0.15, ...base }, { lh: o.lh, rh: o.rh }); face(farmer, t, 0.2, o.f); }
function grinding(t, t0, t1) {
  const on = sstep(t0 - 0.2, t0, t) * (1 - sstep(t1, t1 + 0.2, t));
  const a = (t - t0) * 6 * on; millTop.rotation.y = a;
  return MILL.clone().add(V(Math.cos(a) * 0.15, 0.3, -Math.sin(a) * 0.15));
}
const rigC = makeRig([
  { t: C_B - 0.3, c: FR(V(1.5, 1.6, -2.0), 13.5, 34, 16, 50) },
  { t: tUji + 0.2, c: FR(V(-1.5, 1.6, -1.8), 9.5, 26, 12, 50) },
  { t: tGrind, c: FR(V(TABLE.x, 1.55, TABLE.z - 0.3), 3.4, 8, 10, 46) },
  { t: tDull, c: FR(V(TABLE.x - 0.05, 1.45, TABLE.z - 0.2), 2.7, 6, 14, 46) },
  { t: LS(6) - 0.1, c: FR(V(TABLE.x, 1.55, TABLE.z - 0.3), 2.9, 4, 10, 46) },
]);
function setupC(t) {
  fieldBase(t);
  const rh = grinding(t, tGrind - 0.1, tDull - 0.3);
  // look at the powder, then sip from the bowl -> bitter
  const sip = easeIO(sstep(tBitter5 - 0.6, tBitter5 - 0.2, t)) * (1 - easeIO(sstep(tBitter5 + 0.6, tBitter5 + 1.0, t)));
  const lhRest = FTL(-0.32, 1.02, 0.4);
  const lh = vl(lhRest, FTL(0.0, 1.45, 0.42), sip);
  if (sip > 0.02) { bowl.position.copy(local(farmer.handWorld("l"), field)); bowl.position.y -= 0.06; }
  atTable(t, { nod: lerp(0.3, -0.05, sip) }, { lh, rh: t > tGrind - 0.4 && t < tDull - 0.1 ? rh : FTL(0.3, 1.02, 0.4), f: t > tBitter5 - 0.05 ? { eyes: "squint", mouth: "wavy", brow: -0.8 } : t > tDull ? { eyes: "dot", mouth: "flat", brow: -0.3 } : { eyes: "happy", mouth: "smile", brow: 0.3 } });
  if (sip > 0.02) bowl.position.copy(local(farmer.handWorld("l"), field)).add(V(0, -0.07, 0));
  millPowder.scale.set(1, 0.4 * (0.4 + 0.6 * sstep(tGrind, tPowder + 0.5, t)), 1);
  return { ...rigC(t), mood: "uji", center: V(-2, 0, -1), shadow: 10 };
}
// ================================================================== D-: younger leaves? faster drying? still brown
const rigC2 = makeRig([
  { t: LS(6) - 0.1, c: FR(V(TABLE.x, 1.55, TABLE.z - 0.3), 2.9, 4, 10, 46) },
  { t: tStill1, c: FR(V(TABLE.x - 0.05, 1.45, TABLE.z - 0.2), 2.4, 2, 16, 46) },
  { t: tFaster, c: FR(V(TABLE.x + 0.2, 1.5, TABLE.z - 0.25), 2.7, 10, 10, 46) },
  { t: tStill2, c: FR(V(TABLE.x + 0.1, 1.45, TABLE.z - 0.2), 2.3, 6, 14, 46) },
  { t: LS(7) + 0.3, c: FR(V(TABLE.x, 1.75, TABLE.z - 0.55), 2.9, 4, 6, 46) },
  { t: C_D, c: FR(V(TABLE.x, 1.8, TABLE.z - 0.6), 2.5, 4, 4, 46) },
]);
function setupC2(t) {
  fieldBase(t);
  let lh = FTL(-0.32, 1.02, 0.4), rh = FTL(0.3, 1.02, 0.4), f;
  if (t < tFaster - 0.2) {
    // hold a tiny young leaf up, drop it in the mill, grind
    const up = sstep(tYounger - 0.3, tYounger, t) * (1 - sstep(tYounger + 0.5, tYounger + 0.7, t));
    rh = vl(FTL(0.3, 1.02, 0.4), FTL(0.18, 1.62, 0.45), up);
    tinyLeaf.visible = up > 0.05; tinyLeaf.position.copy(local(farmer.handWorld("r"), field)).add(V(0, 0.07, 0));
    if (t > tYounger + 0.6) rh = grinding(t, tYounger + 0.6, tFaster - 0.4);
    f = t > tStill1 ? { eyes: "dot", mouth: "frown", brow: 0.2, worry: true } : { eyes: "happy", mouth: "grin", brow: 0.5 };
  } else {
    // fan the drying tray like crazy
    const fanOn = sstep(tFaster - 0.1, tFaster + 0.1, t) * (1 - sstep(tStill2 - 0.2, tStill2, t));
    rh = vl(FTL(0.3, 1.02, 0.4), FTL(0.42 + 0.08 * Math.sin(t * 40), 1.28, 0.55), fanOn);
    fan.visible = t < tStill2 + 0.4; fan.position.copy(local(farmer.handWorld("r"), field)); fan.rotation.set(0, 0.5, 0.4 * Math.sin(t * 40) * fanOn);
    burst(steam, t, tFaster, tray.position.clone().add(V(0, 0.05, 0)), { life: 1.0, spread: 0.12, rise: 0.4, size: 0.14, op: 0.45, stagger: 1.2 });
    f = t > tStill2 ? { eyes: "closed", mouth: "frown", brow: 0.3, worry: true, sweat: true } : { eyes: "wide", mouth: "teeth", brow: -0.3, sweat: true };
  }
  // idea: then the farmers try something crazy
  if (t > LS(7) - 0.2) { f = t > tCrazy - 0.2 ? { eyes: "smug", mouth: "grin", brow: 0.6, oneBrow: true } : { eyes: "dot", mouth: "o", brow: 0.6 }; rh = FTL(0.25, 1.4 + 0.03 * Math.sin(t * 5), 0.25); }
  atTable(t, { nod: t > LS(7) - 0.2 ? -0.12 : 0.25, tilt: t > tCrazy ? 0.12 : 0 }, { lh, rh, f });
  millPowder.scale.set(1, 0.4, 1);
  return { ...rigC2(t), mood: "uji", center: V(-4, 0, -1), shadow: 6 };
}

// ================================================================== D: building the shade roof
const rigD = makeRig([
  { t: C_D, c: FR(V(1.6, 1.3, -1.6), 9.5, 46, 22, 50) },
  { t: tStraw, c: FR(V(1.6, 1.5, -1.6), 8.8, 40, 20, 50) },
  { t: C_G1 + 0.1, c: FR(V(1.6, 1.4, -1.6), 8.4, 36, 18, 50) },
]);
function buildRoof(t) {
  setRoof({ show: true,
    posts: (k) => easeOut(sstep(tBuild - 0.15 + (k % 8) * 0.05, tBuild + 0.25 + (k % 8) * 0.05, t)),
    beams: (j) => easeOut(sstep(tRoofsB + j * 0.08, tRoofsB + 0.25 + j * 0.08, t)),
    mats: (k) => easeIO(sstep(tReeds - 0.2 + k * 0.18, tReeds + 0.5 + k * 0.18, t)) });
}
const tRoofsB = wt("roofs", 8);
function setupD(t) {
  fieldBase(t); buildRoof(t);
  const sw = Math.abs(Math.sin(t * 9));
  poseAt(farmer, V(-2.0, 0, 1.75), PI * 0.75, { lean: 0.1 }, { rh: V(-1.72, 1.2 + 0.35 * sw, 1.5), lh: V(-1.75, 1.05, 1.62) });
  hammer.visible = true; hammer.position.copy(local(farmer.handWorld("r"), field)); hammer.rotation.set(0, 0, -0.6 + 0.9 * sw);
  poseAt(helper, V(5.6, 0, -1.0), -PI / 2, { lean: -0.05 }, { rh: V(5.15, 1.8, -0.9), lh: V(5.15, 1.75, -1.25) });
  face(farmer, t, 0.2, { eyes: "squint", mouth: "grin", brow: -0.2 }); face(helper, t, 0.7, { eyes: "dot", mouth: "teeth", brow: -0.4, sweat: true });
  const covered = sstep(tReeds, tFields + 0.3, t);
  return { ...rigD(t), mood: "uji", center: V(1.6, 0, -1.6), shadow: 10 };
}
// ================================================================== G: punch-ins (blocking the sun / from plants / that need sun)
const SUN_DIR = V(...MOODS.uji.sunSky).normalize();
function setupG1(t) {
  fieldBase(t);
  // looking up through the last gap in the roof at the sun: a mat slides over it
  const u = easeIO(sstep(tBlocking + 0.05, tFrom9 - 0.25, t));
  setRoof({ show: true, mats: (k) => (k === 4 ? lerp(0.1, 1, u) : 1) });
  const p = V(1.0, 1.5, mats[4].position.z - 0.6);
  const look = p.clone().add(SUN_DIR.clone().multiplyScalar(10));
  return { pos: p, look, fov: 56, mood: u > 0.8 ? "shade" : "uji", center: V(1.6, 0, -1.6), shadow: 9 };
}
function setupG2(t) {
  fieldBase(t); setRoof({ show: true });
  const u = sstep(C_G2, C_G3, t);
  const tg = V(0.8 + 0.3 * u, 0.85, -1.6);
  return { ...FR(tg, 1.9 - 0.4 * u, 70, 16, 46), mood: "shade", center: V(1.6, 0, -1.6), shadow: 9 };
}
const FG3 = V(1.6, 0, -1.0);
function setupG3(t) {
  fieldBase(t); setRoof({ show: true });
  const sh = sstep(tThat9 + 0.1, tThat9 + 0.4, t);
  const L = frameOf(FG3, 0.3);
  poseAt(farmer, FG3, 0.3, { tilt: 0.18 * sh, nod: -0.05 }, { lh: L(-0.45, 1.35 * sh + 0.98 * (1 - sh), 0.25), rh: L(0.45, 1.35 * sh + 0.98 * (1 - sh), 0.25) });
  face(farmer, t, 0.2, { eyes: "smug", mouth: "grin", brow: 0.7, oneBrow: true });
  return { ...FR(V(1.75, 1.75, -1.0), 2.4, 22, 6, 46), mood: "shade", center: V(1.6, 0, -1.6), shadow: 9 };
}
// ================================================================== H: the neighbors stare
const NB1 = V(7.4, 0, 2.45), NB2 = V(8.0, 0, 1.4), FH = V(5.55, 0, 2.05);
const rigH = makeRig([
  { t: C_H, c: FR(V(6.6, 1.5, 1.9), 6.4, 16, 8, 46) },
  { t: LS(11), c: FR(V(7.6, 1.6, 1.95), 4.6, 46, 6, 46) },
  { t: C_I, c: FR(V(7.6, 1.65, 1.95), 4.2, 48, 5, 46) },
]);
function setupH(t) {
  fieldBase(t); setRoof({ show: true });
  const q0 = LS(11), q1 = LE(11);
  const point = sstep(q0 - 0.2, q0 + 0.1, t);
  poseAt(nb1, NB1, -PI / 2 - 0.25, { lean: -0.08 }, { rh: vl(NB1.clone().add(V(-0.1, 0.98, 0.3)), NB1.clone().add(V(-0.75, 1.75, 0.1)), point), lh: NB1.clone().add(V(0.05, 0.98, -0.3)) });
  poseAt(nb2, NB2, -PI / 2 + 0.2, { lean: -0.05 }, { lh: NB2.clone().add(V(-0.05, 1.45, 0.25)), rh: NB2.clone().add(V(-0.05, 1.45, -0.15)) });
  poseAt(farmer, FH, PI / 2, { nod: -0.05 }, { rh: FH.clone().add(V(0.25, 1.0, 0.3)), lh: FH.clone().add(V(0.0, 0.98, -0.3)) });
  const tk = talking(t, q0, q1);
  face(nb1, t, 0.5, tk ? { eyes: "wide", mouth: tk === "talkA" ? "shout" : "o", brow: 0.9 } : { eyes: "wide", mouth: "flat", brow: 0.6 });
  face(nb2, t, 0.9, { eyes: "wide", mouth: "o", brow: 0.8 });
  face(farmer, t, 0.2, { eyes: "smug", mouth: "smirk", brow: 0.3 });
  return { ...rigH(t), mood: "uji", center: V(5, 0, 0), shadow: 9 };
}
// ================================================================== I: weeks later - lift the curtain, peek inside -> glowing green
const FI = V(1.04, 0, 1.88);
const rigI = makeRig([
  { t: C_I, c: FR(V(1.1, 1.5, 1.7), 4.8, -30, 8, 46) },
  { t: tPeek - 0.1, c: FR(V(1.1, 1.45, 1.5), 3.0, -24, 6, 46) },               // micro-hook: creep in, music dips
  { t: tGlowing + 0.05, c: FR(V(1.0, 1.05, 0.2), 2.4, 20, 4, 50) },             // over his shoulder: the glow
  { t: tGreen13 + 0.3, c: FR(V(1.2, 1.0, -0.7), 3.1, 14, 8, 50) },
  { t: LS(14) - 0.05, c: FR(V(1.04, 1.7, 1.85), 1.75, 172, 0, 46) },            // from inside: his amazed face
  { t: C_J, c: FR(V(1.04, 1.7, 1.85), 1.55, 174, 0, 46) },
]);
function setupI(t) {
  fieldBase(t);
  const lift = easeIO(sstep(tLift - 0.1, tLift + 0.6, t));
  setRoof({ show: true, curtains: true, lift });
  // curtain 2 spans x 0.38..1.7; the farmer lifts its near edge with both hands
  const hy = ROOF.y - CUR_H * (1 - 0.8 * lift) + 0.03;
  poseAt(farmer, FI, PI, { lean: 0.15 * lift, nod: -0.05 }, { lh: V(1.3, hy, 1.5), rh: V(0.78, hy, 1.5) });
  const g = easeOut(sstep(tGlowing - 0.4, tGreen13, t));
  setGlow(0.15 + 0.85 * g);
  glowSparkle(t, tGlowing - 0.2, V(0.8, 1.0, -0.5), 2.4);
  sunGlow.intensity = 0;
  face(farmer, t, 0.2, t > tGlowing - 0.3 ? (t > LS(14) - 0.05 ? (talking(t, LS(14), LE(14)) ? { eyes: "wide", mouth: talking(t, LS(14), LE(14)) === "talkA" ? "shout" : "o", brow: 0.9 } : { eyes: "wide", mouth: "grin", brow: 0.9 }) : { eyes: "wide", mouth: "o", brow: 0.9 }) : { eyes: "dot", mouth: "flat", brow: 0.2 });
  const inside = t > tGlowing - 0.1 && t < LS(14) - 0.1;
  return { ...rigI(t), mood: inside ? "shade" : "uji", center: V(1, 0, -0.5), shadow: 9 };
}
// ================================================================== J: grind the shaded leaves -> green powder, sip -> sweet
const rigJ = makeRig([
  { t: C_J, c: FR(V(TABLE.x - 0.1, 1.4, TABLE.z - 0.15), 2.4, 10, 18, 46) },
  { t: tGone, c: FR(V(TABLE.x, 1.55, TABLE.z - 0.3), 2.6, 4, 10, 46) },
  { t: C_K + 0.2, c: FR(V(TABLE.x, 1.65, TABLE.z - 0.45), 2.2, 2, 6, 46) },
]);
function setupJ(t) {
  fieldBase(t);
  MAT.powder.color.copy(C_MATCHA); MAT.tea.color.copy(C_MATCHA).multiplyScalar(0.9);
  const rh = grinding(t, C_J, tGone - 0.3);
  const sip = easeIO(sstep(tSweet - 0.45, tSweet - 0.05, t)) * (1 - easeIO(sstep(tSweet + 0.7, tSweet + 1.1, t)));
  const lh = vl(FTL(-0.32, 1.02, 0.4), FTL(0.0, 1.45, 0.42), sip);
  atTable(t, { nod: lerp(0.25, -0.05, sip) }, { lh, rh: t < tGone - 0.1 ? rh : FTL(0.3, 1.02 + 0.2 * sstep(tSweet + 0.8, tSweet + 1.1, t), 0.4), f: t > tSweet + 0.1 ? { eyes: "happy", mouth: "grin", brow: 0.6, blush: true } : sip > 0.5 ? { eyes: "closed", mouth: "o", brow: 0.2 } : { eyes: "dot", mouth: "smile", brow: 0.4 } });
  if (sip > 0.02) bowl.position.copy(local(farmer.handWorld("l"), field)).add(V(0, -0.07, 0));
  millPowder.scale.set(1, 0.45, 1);
  if (t > tGone) glowSparkle(t, tGone, BOWL.clone().add(V(0, 0.3, 0)), 0.4);
  return { ...rigJ(t), mood: "uji", center: V(-4, 0, -1), shadow: 6 };
}

// ================================================================== K: the diagram (sun, chlorophyll, shade)
const DG = (x, y, z) => DGP.clone().add(V(x, y, z));
const rigK = makeRig([
  { t: C_K, c: FR(DG(0, 2.0, 0), 5.9, 0, 4, 46) },
  { t: tPanics, c: FR(DG(0, 2.0, 0), 5.3, 4, 4, 46) },
  { t: tGreen18, c: FR(DG(0, 2.0, 0), 5.5, -3, 4, 46) },
  { t: C_L, c: FR(DG(0, 2.0, 0), 5.7, 0, 4, 46) },
]);
const LABEL_T = [tSecret - 0.1, tChloro16 - 0.1, tPanics - 0.1, tPumps + 0.4, tSweet19 - 0.1, 999];
function setupK(t) {
  // labels: one at a time, popping in
  LABELS.forEach((b, i) => { const on = t >= LABEL_T[i] && t < LABEL_T[i + 1]; b.visible = on; if (on) b.scale.setScalar(0.62 * popIn(t, LABEL_T[i])); });
  // the shade mat slides between the sun and the leaf
  const shade = easeIO(sstep(tBlock17 - 0.1, tBlock17 + 0.45, t));
  dMat.position.set(lerp(3.2, 0.3, shade), 2.3, 0.25); dMat.visible = shade > 0.01;
  // sunlight photons stream to the chlorophyll dots while the sun is unblocked
  const sunOn = t > tCatch - 0.3 && shade < 0.6;
  photons.forEach((p, i) => {
    if (!sunOn) { p.s.visible = false; return; }
    const u = ((t * 0.9 + i / photons.length) % 1);
    const d = dots[(i * 7) % dots.length]; const to = DG(0, 1.35, 0).add(d.position);
    p.s.visible = true; p.s.position.copy(vl(sunG.position.clone().add(DGP), to, u)); p.s.scale.setScalar(0.12); p.s.material.opacity = Math.sin(u * PI);
  });
  // extra chlorophyll: more dots, deeper green leaf
  const more = easeOut(sstep(tPumps, tGreen18 + 0.2, t));
  const nVis = Math.round(lerp(16, dots.length, more));
  dots.forEach((d, i) => { d.visible = i < nVis; const pop = i >= 16 ? popIn(t, tPumps + (i - 16) * 0.05, 0.2) : 1; d.scale.setScalar(Math.max(0.01, pop)); d.material.emissiveIntensity = t > tCatch && shade < 0.6 ? 0.9 : 0.35; });
  leafM.color.setHex(0x9aba4a).lerp(new THREE.Color(0x1ec43c), more); leafM.emissiveIntensity = 0.35 * more;
  const panic = t > tPanics - 0.1 && t < tPumps + 0.3;
  setLeafFace(panic ? { eyes: "wide", mouth: "shout", brow: 0.9, sweat: true } : t > tPumps + 0.3 ? { eyes: "happy", mouth: "grin", brow: 0.6, blush: true } : shade > 0.5 ? { eyes: "dot", mouth: "o", brow: 0.5, worry: true } : { eyes: "happy", mouth: "smile", brow: 0.3 });
  leafG.rotation.z = panic ? 0.06 * Math.sin(t * 30) : 0.03 * Math.sin(t * 1.5);
  // sweet cubes pop in, bitter spikes shrink
  sweets.forEach((c, k) => { const p = popIn(t, tSweet19 + k * 0.12); c.visible = p > 0.01; c.scale.setScalar(Math.max(0.01, p)); c.rotation.y = t * 0.8; });
  bitters.forEach((b, k) => { const u = sstep(tBitter19 - 0.1 + k * 0.08, tBitter19 + 0.25 + k * 0.08, t); b.visible = t > tSweet19 - 0.1 && u < 0.99; b.scale.setScalar(Math.max(0.01, popIn(t, tSweet19 + 0.05 + k * 0.1) * (1 - u))); b.rotation.set(t, t * 1.3, 0); });
  sunG.rotation.z = t * 0.4;
  return { ...rigK(t), mood: "diag", center: DG(0, 0, 0), shadow: 6 };
}

// ================================================================== L: the twist - every real matcha farm still does it
const SL = (x, y, z) => STP.clone().add(V(x, y, z));
const MF = V(0.2, 0, 1.6);
const rigL = makeRig([
  { t: C_L, c: FR(SL(1.5, 0.5, -7), 24, 12, 48, 50) },
  { t: tNobody + 0.6, c: FR(SL(1.2, 0.6, -6), 20, 10, 42, 50) },
  { t: tEvery + 0.3, c: FR(SL(0.4, 1.3, 0.0), 6.5, 10, 12, 50) },
  { t: C_M + 0.2, c: FR(SL(0.2, 1.6, 1.2), 4.2, 8, 6, 46) },
]);
function setupL(t) {
  const up = sstep(tEvery + 0.6, tEvery + 0.9, t);
  poseAt(modern, MF, 0.15, { nod: -0.05 }, { rh: MF.clone().add(V(0.3, lerp(0.98, 1.7, up), 0.25)), lh: MF.clone().add(V(-0.3, 0.98, 0.05)) });
  face(modern, t, 0.3, up > 0.5 ? { eyes: "wink", mouth: "grin", brow: 0.6 } : { eyes: "dot", mouth: "smile", brow: 0.3 });
  return { ...rigL(t), mood: "farm", center: SL(0, 0, -4), shadow: 14 };
}

// ================================================================== segments + frame loop
const allSets = [field, cafe, diag, farm];
window.__T = THREE;
const DBG = (f) => (t) => { const c = f(t); if (window.DBGCAM) Object.assign(c, window.DBGCAM()); return c; };
installFrames({
  segments: [
    { t0: 0, t1: C_A, show: [field], setup: DBG(setupA), push: 0.03 },
    { t0: C_A, t1: C_B + 0.15, show: [cafe], setup: DBG(setupB), push: 0.05 },
    { t0: C_B - 0.25, t1: LS(6) - 0.1, show: [field], setup: DBG(setupC), flash: 0.45, push: 0.02 },
    { t0: LS(6) - 0.1, t1: C_D, show: [field], setup: DBG(setupC2), push: 0.02 },
    { t0: C_D, t1: C_G1, show: [field], setup: DBG(setupD), push: 0.03 },
    { t0: C_G1, t1: C_G2, show: [field], setup: DBG(setupG1), push: 0.06 },
    { t0: C_G2, t1: C_G3, show: [field], setup: DBG(setupG2), push: 0.06 },
    { t0: C_G3, t1: C_H, show: [field], setup: DBG(setupG3), push: 0.08 },
    { t0: C_H, t1: C_I, show: [field], setup: DBG(setupH), push: 0.03 },
    { t0: C_I - 0.2, t1: C_J, show: [field], setup: DBG(setupI), flash: 0.35, push: 0.02 },
    { t0: C_J, t1: C_K, show: [field], setup: DBG(setupJ), push: 0.03 },
    { t0: C_K, t1: C_L, show: [diag], setup: DBG(setupK), push: 0.02 },
    { t0: C_L, t1: C_M, show: [farm], setup: DBG(setupL), push: 0.02 },
    { t0: C_M, t1: C_N, show: [cafe], setup: DBG(setupM), push: 0.04 },
    { t0: C_N, t1: DUR + 1, show: [field], setup: DBG(setupN), push: 0.02 },
  ],
  allSets, flash: true,
  warm: [0.5, 4, 8, 17, 24, 26, 29, 33, 36, 40, 45, 50, 56, 60, 64],
});
