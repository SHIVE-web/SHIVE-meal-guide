// "Why Doughnuts Have Holes" Short.
// Places: a cargo ship at sea in 1847 (deck, galley corner, crew mess, cannon, wheel), a diagram stage
// (cake vs ring in hot oil) and a modern doughnut shop. Cold open on the punch, quick cut to the shop,
// then the ship story, the diagram, the captain and back to the shop so the ending loops to the start.
import {
  THREE, W, H, TL, DUR, clamp, lerp, sstep, easeIO, easeOut, easeIn, V, vl, mulberry, R, popIn, wt, LS, LE, cueT,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS, moodMix,
  makeStick, blinkAt, talking, signText, makeBoard, redrawBoard, glowSprite, makePuffs, burst, hidePool,
  blendPose, P, STAND, cam, makeRig, installFrames,
} from "../lib/core.js";

const rnd2 = mulberry(91);
const RR = (a, b) => a + (b - a) * rnd2();
const PI = Math.PI;

// ================================================================== moods
Object.assign(MOODS, {
  sea: { top: 0x4a96de, bot: 0xffdcae, sun: 0xffe4b8, sunI: 2.6, sunDir: [-9, 14, 8], hemiS: 0xcfe6ff, hemiG: 0x6a5a40, hemiI: 1.0, fog: 0xf2dcbc, fogN: 60, fogF: 330, exp: 1.0, sunSky: [-0.6, 0.18, -1], stars: 0 },
  galley: { top: 0x4a96de, bot: 0xffdcae, sun: 0xffdcb0, sunI: 2.3, sunDir: [-7, 12, 9], hemiS: 0xffe8cc, hemiG: 0x7a5a3a, hemiI: 1.15, fog: 0xf2dcbc, fogN: 60, fogF: 330, exp: 1.02, sunSky: [-0.6, 0.18, -1], stars: 0 },
  sunset: { top: 0x3a4c8c, bot: 0xff9858, sun: 0xffa060, sunI: 2.0, sunDir: [-10, 5, -9], hemiS: 0xc0b8e8, hemiG: 0x5a3a2a, hemiI: 0.85, fog: 0xe8a070, fogN: 60, fogF: 330, exp: 1.08, sunSky: [-0.5, 0.06, -1], stars: 0.05 },
  diag: { top: 0x10203e, bot: 0x1c3460, sun: 0xfff0d8, sunI: 2.0, sunDir: [4, 10, 8], hemiS: 0xa8c0ff, hemiG: 0x1a2440, hemiI: 1.0, fog: 0x14264a, fogN: 30, fogF: 90, exp: 1.05, sunSky: [0, 0.8, -1], stars: 0 },
  shop: { top: 0xffe4c8, bot: 0xffd2b0, sun: 0xfff0dc, sunI: 1.6, sunDir: [3, 10, 7], hemiS: 0xfff2e4, hemiG: 0xb08870, hemiI: 1.35, fog: 0xf6d8c0, fogN: 30, fogF: 120, exp: 1.0, sunSky: [0, 0.8, -1], stars: 0 },
});

// ================================================================== textures + materials
const T = {};
T.deck = canvasTex(512, 512, (g, w, h) => {
  for (let x = 0; x < w; x += 64) { g.fillStyle = ["#b48a58", "#a87e4c", "#bc9462", "#a37848"][(x / 64) % 4]; g.fillRect(x, 0, 64, h); g.fillStyle = "rgba(50,30,10,0.6)"; g.fillRect(x, 0, 3, h); }
  for (let x = 0; x < w; x += 64) for (let y = (x * 3) % 256; y < h; y += 256) { g.fillStyle = "rgba(50,30,10,0.5)"; g.fillRect(x, y, 64, 3); g.fillStyle = "#3a2a18"; g.beginPath(); g.arc(x + 10, y + 12, 3, 0, 7); g.arc(x + 54, y + 12, 3, 0, 7); g.fill(); }
  speckle(g, w, h, 400, ["#7a5530", "#d0a878"], 2, 9, 0.2);
}, [1, 1]);
T.hull = canvasTex(512, 256, (g, w, h) => {
  for (let y = 0; y < h; y += 32) { g.fillStyle = ["#4a2e1a", "#553420", "#42281a", "#5a3a24"][(y / 32) % 4]; g.fillRect(0, y, w, 32); g.fillStyle = "rgba(20,10,4,0.6)"; g.fillRect(0, y, w, 3); }
  speckle(g, w, h, 200, ["#2a180c", "#7a5232"], 2, 8, 0.25);
}, [6, 1]);
T.sail = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = "#f2e8d0"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(150,120,80,0.35)"; g.lineWidth = 2; for (let x = 0; x < w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  speckle(g, w, h, 120, ["#d8c8a8", "#fff8e8"], 3, 12, 0.25);
});
T.awning = canvasTex(256, 256, (g, w, h) => { for (let x = 0; x < w; x += 32) { g.fillStyle = (x / 32) % 2 ? "#e8dcc0" : "#b8453a"; g.fillRect(x, 0, 32, h); } speckle(g, w, h, 100, ["#8a6a4a"], 2, 8, 0.15); }, [2, 1]);
T.wall = canvasTex(512, 512, (g, w, h) => {
  for (let y = 0; y < h; y += 48) { g.fillStyle = ["#8a6038", "#94683e", "#7e5832", "#9a6e44"][(y / 48) % 4]; g.fillRect(0, y, w, 48); g.fillStyle = "rgba(40,20,8,0.55)"; g.fillRect(0, y, w, 3); }
  speckle(g, w, h, 300, ["#5a3a1c", "#b08050"], 2, 9, 0.22);
}, [2, 1]);
T.tin = canvasTex(256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, "#8a9096"); gr.addColorStop(0.3, "#e4e8ec"); gr.addColorStop(0.55, "#a8aeb4"); gr.addColorStop(1, "#6a7076"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
T.lid = canvasTex(128, 128, (g, w, h) => { g.fillStyle = "#c8ced4"; g.fillRect(0, 0, w, h); g.fillStyle = "#2a2a2a"; for (let r = 12; r < 60; r += 14) for (let a = 0; a < 7; a += 6.28 / Math.round(r / 2.2)) { g.beginPath(); g.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 3, 0, 7); g.fill(); } g.beginPath(); g.arc(64, 64, 3, 0, 7); g.fill(); });
T.oil = canvasTex(256, 256, (g, w, h) => {
  const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, "#f0b040"); gr.addColorStop(1, "#a86410"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(255,240,190,${0.25 + 0.4 * rnd2()})`; g.lineWidth = 2; g.beginPath(); g.arc(RR(20, 236), RR(20, 236), RR(3, 10), 0, 7); g.stroke(); }
});
T.grid = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#16294c"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(120,170,255,0.35)"; g.lineWidth = 2; for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); } }, [12, 12]);
T.tile = canvasTex(512, 512, (g, w, h) => { for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { g.fillStyle = ((x + y) / 64) % 2 ? "#f4ece0" : "#e86a8a"; g.fillRect(x, y, 64, 64); } }, [8, 8]);
T.shopWall = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#fbe6d4"; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 40) { g.fillStyle = (x / 40) % 2 ? "rgba(240,140,170,0.35)" : "rgba(255,255,255,0.2)"; g.fillRect(x, 0, 40, h); } }, [3, 1]);

const MAT = {
  deck: new THREE.MeshStandardMaterial({ map: T.deck, roughness: 0.85 }),
  hull: new THREE.MeshStandardMaterial({ map: T.hull, roughness: 0.8 }),
  rail: M.std(0x6a4426, { roughness: 0.7 }),
  wood: new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xc08a58, roughness: 0.7 }),
  darkWood: new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0x6a4024, roughness: 0.75 }),
  wall: new THREE.MeshStandardMaterial({ map: T.wall, roughness: 0.85 }),
  sail: new THREE.MeshStandardMaterial({ map: T.sail, roughness: 0.9, side: THREE.DoubleSide }),
  awning: new THREE.MeshStandardMaterial({ map: T.awning, roughness: 0.9, side: THREE.DoubleSide }),
  rope: M.std(0xc9a66b, { roughness: 0.95 }),
  iron: M.std(0x2b2d31, { roughness: 0.5, metalness: 0.55 }),
  tin: new THREE.MeshStandardMaterial({ map: T.tin, roughness: 0.3, metalness: 0.75 }),
  lid: new THREE.MeshStandardMaterial({ map: T.lid, roughness: 0.35, metalness: 0.7 }),
  plate: M.std(0xf4f0e6, { roughness: 0.4 }),
  brass: M.std(0xc9a14a, { roughness: 0.3, metalness: 0.8 }),
  ball: M.std(0x1c1c1e, { roughness: 0.35, metalness: 0.6 }),
  oil: new THREE.MeshStandardMaterial({ map: T.oil, roughness: 0.15, metalness: 0.1, emissive: 0xffa030, emissiveMap: T.oil, emissiveIntensity: 0.35 }),
};
const DOUGH = { raw: new THREE.Color(0xf3e2b8), gold: new THREE.Color(0xd88a2c), burnt: new THREE.Color(0x2a1a10) };
function doughMat() { return M.std(0xf3e2b8, { roughness: 0.75 }); }
function setDough(m, gold, burnt = 0) { m.color.copy(DOUGH.raw).lerp(DOUGH.gold, gold).lerp(DOUGH.burnt, burnt); m.roughness = lerp(0.75, 0.55, gold); }

// ================================================================== the ship (deck at y = 0, bow toward -z)
const ship = new THREE.Group(); scene.add(ship);
const sea = new THREE.Group(); scene.add(sea);
const addSh = (o) => { ship.add(o); return o; };
const HULL = [[0, -16], [1.0, -13.5], [1.75, -10], [2.05, -6], [2.15, -1], [2.1, 4], [1.95, 8.5], [1.6, 11.5], [1.4, 12.4]];
function hullShape(k = 1) {
  const s = new THREE.Shape();
  const pts = [...HULL.map(([x, z]) => [x * k, z]), ...HULL.slice().reverse().map(([x, z]) => [-x * k, z])];
  pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z)));
  return s;
}
{
  const hg = new THREE.ExtrudeGeometry(hullShape(1), { depth: 2.6, bevelEnabled: false, curveSegments: 4 });
  hg.rotateX(-PI / 2); hg.translate(0, -2.6, 0);
  // planar UVs on the deck (top cap), wrapped along the hull sides
  const pos = hg.attributes.position, uv = hg.attributes.uv;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); if (Math.abs(y) < 1e-3) uv.setXY(i, x / 1.6, z / 1.6); else uv.setXY(i, z / 4, y / 2.6); }
  const hull = mesh(hg, [MAT.deck, MAT.hull]); addSh(hull);
  const ring = hullShape(1); ring.holes.push(hullShape(0.9));
  const bg = new THREE.ExtrudeGeometry(ring, { depth: 0.55, bevelEnabled: false, curveSegments: 4 }); bg.rotateX(-PI / 2);
  addSh(mesh(bg, MAT.rail));
  const cap = new THREE.ExtrudeGeometry((() => { const r = hullShape(1.02); r.holes.push(hullShape(0.86)); return r; })(), { depth: 0.06, bevelEnabled: false }); cap.rotateX(-PI / 2); cap.translate(0, 0.55, 0);
  addSh(mesh(cap, MAT.darkWood));
  const stripe = new THREE.ExtrudeGeometry((() => { const r = hullShape(1.012); r.holes.push(hullShape(0.98)); return r; })(), { depth: 0.18, bevelEnabled: false }); stripe.rotateX(-PI / 2); stripe.translate(0, -0.55, 0);
  addSh(mesh(stripe, M.std(0xe8dcc0)));
}
// masts, yards, sails, rigging
function rod(a, b, r, mat, parent) { const d = b.clone().sub(a); const m = mesh(new THREE.CylinderGeometry(r, r, d.length(), 6), mat, false, false); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); parent.add(m); return m; }
function sailGeo(w, h, bulge) { const g = new THREE.PlaneGeometry(w, h, 12, 8); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (w / 2), y = p.getY(i) / (h / 2); p.setZ(i, bulge * (1 - x * x) * (1 - 0.4 * y * y)); } g.computeVertexNormals(); return g; }
const sails = [];
for (const [mz, mh] of [[-7.5, 15], [5.5, 13.5]]) {
  cyl(0.16, 0.2, mh, MAT.darkWood, 0, mh / 2, mz, ship, 12);
  for (const [yy, ww, hh] of [[mh * 0.42, 5.4, 3.6], [mh * 0.7, 4.4, 3.0], [mh * 0.93, 3.2, 2.0]]) {
    const yard = cyl(0.07, 0.07, ww + 0.6, MAT.darkWood, 0, yy, mz + 0.25, ship, 8); yard.rotation.z = PI / 2;
    const s = mesh(sailGeo(ww, hh, -0.55), MAT.sail); s.position.set(0, yy - hh / 2 - 0.05, mz + 0.35); ship.add(s); sails.push(s);
    for (const sx of [-1, 1]) rod(V(sx * (ww / 2 + 0.2), yy, mz + 0.25), V(sx * 2.0, 0.6, mz + 2.5), 0.012, MAT.rope, ship);
  }
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) rod(V(sx * 0.15, mh * 0.85, mz), V(sx * 2.05, 0.6, mz - 1 + k), 0.014, MAT.rope, ship);
  const nest = cyl(0.55, 0.45, 0.3, MAT.darkWood, 0, mh * 0.8, mz, ship, 14);
}
rod(V(0, 14, -7.5), V(0, 1.2, -17.5), 0.018, MAT.rope, ship); // forestay
rod(V(0, 0.9, -15.5), V(0, 1.6, -19.5), 0.09, MAT.darkWood, ship); // bowsprit
{ const jib = new THREE.Shape(); jib.moveTo(0, 0); jib.lineTo(0, 9.5); jib.lineTo(-4.8, 0); const jg = new THREE.ShapeGeometry(jib); const j = mesh(jg, MAT.sail); j.position.set(0, 1.5, -9.2); j.rotation.y = -PI / 2; ship.add(j); }
// barrels, crates, coils
function barrel(x, z, s = 1, parent = ship) {
  const g = new THREE.Group(); const b = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.8, 16), MAT.wood); b.scale.set(1, 1, 1); b.position.y = 0.4; g.add(b);
  const belly = mesh(new THREE.SphereGeometry(0.34, 16, 10), MAT.wood); belly.scale.set(1, 1.15, 1); belly.position.y = 0.4; g.add(belly);
  for (const y of [0.12, 0.68]) { const h = mesh(new THREE.TorusGeometry(0.315, 0.018, 6, 20), MAT.iron); h.rotation.x = PI / 2; h.position.y = y; g.add(h); }
  g.position.set(x, 0, z); g.scale.setScalar(s); parent.add(g); return g;
}
function crate(x, z, s = 0.7, ry = 0, label) {
  const g = new THREE.Group(); const c = mesh(new THREE.BoxGeometry(s, s, s), MAT.wood); c.position.y = s / 2; withOutline(c, 0.01); g.add(c);
  for (const yy of [0.08, s - 0.08]) box(s + 0.02, 0.06, s + 0.02, MAT.darkWood, 0, yy, 0, g);
  if (label) { const b = makeBoard(s * 0.8, s * 0.36, (gg, w, h) => { gg.clearRect(0, 0, w, h); signText(gg, label, w / 2, h / 2, h * 0.62, "#2a1a0c", null); }, { frame: false, transparent: true, glow: 0.05, parent: g }); b.position.set(0, s / 2, s / 2 + 0.005); }
  g.position.set(x, 0, z); g.rotation.y = ry; ship.add(g); return g;
}
barrel(-1.45, -5.0); barrel(-1.0, -5.4, 0.9); barrel(1.5, 4.0); barrel(1.4, 4.7, 0.9); barrel(-1.55, 7.6);
crate(1.35, -5.2, 0.75, 0.2, "SALT"); crate(-1.3, 3.2, 0.7, -0.15, "FLOUR"); crate(-1.35, 3.95, 0.6, 0.3);
for (const [x, z] of [[1.4, -8.8], [-1.4, 8.8]]) { for (let k = 0; k < 4; k++) { const c = mesh(new THREE.TorusGeometry(0.28 - k * 0.04, 0.035, 6, 20), MAT.rope); c.rotation.x = PI / 2; c.position.set(x, 0.04 + k * 0.06, z); ship.add(c); } }
// ship's wheel at the stern
const wheel = new THREE.Group(); wheel.position.set(0, 1.25, 10.3); ship.add(wheel);
{
  box(0.24, 1.0, 0.24, MAT.darkWood, 0, -0.75, 0.15, wheel);
  const rim = mesh(new THREE.TorusGeometry(0.5, 0.035, 8, 32), MAT.wood); wheel.add(rim);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * PI * 2; const sp = cyl(0.022, 0.022, 1.3, MAT.wood, 0, 0, 0, wheel, 6); sp.rotation.z = a; const kn = mesh(new THREE.SphereGeometry(0.04, 8, 6), MAT.wood); kn.position.set(Math.cos(a + PI / 2) * 0.65, Math.sin(a + PI / 2) * 0.65, 0); wheel.add(kn); }
  const hub = cyl(0.08, 0.08, 0.1, MAT.brass, 0, 0, 0, wheel, 12); hub.rotation.x = PI / 2;
}
// stern cabin + lantern
box(4.0, 1.6, 0.25, MAT.wall, 0, 0.8, 11.6, ship); box(4.1, 0.08, 1.8, MAT.darkWood, 0, 1.62, 11.9, ship);
// cannon + cannonball stack (the crew's "cannonballs" joke)
const cannon = new THREE.Group(); cannon.position.set(1.45, 0, 1.9); cannon.rotation.y = PI / 2; ship.add(cannon);
{
  box(0.6, 0.22, 0.9, MAT.darkWood, 0, 0.2, 0, cannon);
  for (const sx of [-1, 1]) for (const sz of [-0.32, 0.32]) { const wh = cyl(0.13, 0.13, 0.08, MAT.darkWood, sx * 0.33, 0.13, sz, cannon, 14); wh.rotation.z = PI / 2; }
  const barrelC = mesh(new THREE.CylinderGeometry(0.11, 0.17, 1.3, 16), MAT.iron); barrelC.rotation.x = PI / 2 - 0.08; barrelC.position.set(0, 0.48, 0.3); withOutline(barrelC, 0.01); cannon.add(barrelC);
}
const ballStack = new THREE.Group(); ballStack.position.set(0.95, 0, 2.55); ship.add(ballStack);
{ const r = 0.1; let k = 0; for (let lvl = 0; lvl < 3; lvl++) { const n = 3 - lvl; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const b = mesh(new THREE.SphereGeometry(r, 16, 12), MAT.ball); b.position.set((i - (n - 1) / 2) * 2 * r, r + lvl * r * 1.45, (j - (n - 1) / 2) * 2 * r); ballStack.add(b); k++; } } }

// ---- galley corner: deckhouse wall at z = -3.2 with shelves, awning, iron stove with an oil pot, work table
const GZW = -3.2;
box(4.2, 2.6, 0.3, MAT.wall, 0, 1.3, GZW - 0.15, ship);
box(4.4, 0.14, 2.0, MAT.darkWood, 0, 2.68, GZW - 0.8, ship);
{ const aw = mesh(new THREE.PlaneGeometry(4.4, 2.0, 8, 2), MAT.awning); aw.rotation.x = -PI / 2 + 0.22; aw.position.set(0, 2.5, GZW + 0.95); ship.add(aw);
  for (const sx of [-2.05, 2.05]) cyl(0.04, 0.04, 2.3, MAT.darkWood, sx, 1.15, GZW + 1.85, ship, 8); }
const shelf = box(1.6, 0.05, 0.3, MAT.darkWood, 1.0, 1.85, GZW + 0.15, ship);
for (let k = 0; k < 5; k++) { const j = cyl(0.07, 0.08, RR(0.16, 0.28), M.std([0xb85a30, 0x3a6a8a, 0xe0d0a0, 0x7a3a2a, 0x5a7a4a][k], { roughness: 0.5 }), 0.4 + k * 0.3, 1.97, GZW + 0.15, ship, 12); j.position.y = 1.875 + j.geometry.parameters.height / 2; }
for (let k = 0; k < 3; k++) { const pan = new THREE.Group(); cyl(0.17 - k * 0.03, 0.15 - k * 0.03, 0.05, MAT.iron, 0, 0, 0, pan, 16).rotation.x = PI / 2; cyl(0.015, 0.015, 0.25, MAT.iron, 0, 0.27 - k * 0.03, 0, pan, 6); pan.position.set(-1.6 + k * 0.42, 2.1, GZW + 0.05); ship.add(pan); }
const flourSack = new THREE.Group(); { const s = mesh(new THREE.SphereGeometry(0.28, 14, 10), M.std(0xe6dcc0)); s.scale.set(1, 1.3, 0.85); s.position.y = 0.34; flourSack.add(s); } flourSack.position.set(1.75, 0, GZW + 0.4); ship.add(flourSack);
const STOVE = V(-1.05, 0, GZW + 0.55);
const stove = new THREE.Group(); stove.position.copy(STOVE); ship.add(stove);
{
  const body = box(0.85, 0.72, 0.75, MAT.iron, 0, 0.36, 0, stove); withOutline(body, 0.01);
  box(0.9, 0.05, 0.8, M.std(0x3a3c40, { metalness: 0.6, roughness: 0.4 }), 0, 0.745, 0, stove);
  cyl(0.07, 0.07, 2.0, MAT.iron, -0.25, 1.75, -0.25, stove, 10);
  const door = box(0.3, 0.22, 0.02, M.std(0x1a1a1a), 0.12, 0.3, 0.38, stove);
}
const fireGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.18), new THREE.MeshBasicMaterial({ color: 0xff8a20 })); fireGlow.position.set(0.12, 0.3, 0.395); stove.add(fireGlow);
const pot = new THREE.Group(); pot.position.set(0.05, 0.77, 0.05); stove.add(pot);
{
  const wall = mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.26, 28, 1, true), M.std(0x222428, { metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide })); wall.position.y = 0.13; pot.add(wall);
  cyl(0.26, 0.26, 0.02, MAT.iron, 0, 0.01, 0, pot, 24);
  const rim = mesh(new THREE.TorusGeometry(0.3, 0.018, 8, 28), MAT.iron); rim.rotation.x = PI / 2; rim.position.y = 0.26; pot.add(rim);
  for (const s of [-1, 1]) { const h = mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12, PI), MAT.iron); h.position.set(s * 0.31, 0.24, 0); h.rotation.y = PI / 2; pot.add(h); }
}
const oil = mesh(new THREE.CircleGeometry(0.285, 32), MAT.oil, false, true); oil.rotation.x = -PI / 2; oil.position.y = 0.21; pot.add(oil);
const potLight = new THREE.PointLight(0xffa040, 0, 3.5, 1.6); potLight.position.set(0, 0.6, 0.3); pot.add(potLight);
const bubbles = []; for (let i = 0; i < 26; i++) { const b = mesh(new THREE.SphereGeometry(0.012 + rnd2() * 0.012, 8, 6), M.std(0xffe0a0, { roughness: 0.1, emissive: 0xffb050, emissiveIntensity: 0.5 }), false, false); b.userData = { a: rnd2() * 7, r: 0.05 + rnd2() * 0.21, p: rnd2() }; pot.add(b); bubbles.push(b); }
function bubbleAt(t, k = 1) { for (const b of bubbles) { const u = (t * (1.5 + k) + b.userData.p) % 1; const a = b.userData.a + t * 0.3; b.position.set(Math.cos(a) * b.userData.r, 0.215, Math.sin(a) * b.userData.r); b.scale.setScalar(Math.sin(PI * u) * k + 0.001); } }
// cakes and rings in the pot (pot-local)
const POT_SLOTS = [[-0.12, -0.08], [0.11, -0.1], [-0.08, 0.12], [0.13, 0.1]];
const potCakes = POT_SLOTS.map(([x, z]) => { const m = mesh(new THREE.SphereGeometry(0.085, 20, 14), doughMat()); m.scale.set(1, 0.62, 1); m.position.set(x, 0.22, z); pot.add(m); return m; });
const ringGeo = new THREE.TorusGeometry(0.075, 0.042, 14, 28);
const potRings = POT_SLOTS.map(([x, z]) => { const m = mesh(ringGeo, doughMat()); m.rotation.x = PI / 2; m.scale.set(1, 1, 0.8); m.position.set(x, 0.22, z); pot.add(m); return m; });
// work table in front of Hanson
const TABLE = V(0.45, 0, GZW + 1.25);
const table = new THREE.Group(); table.position.copy(TABLE); ship.add(table);
{ const top = box(1.2, 0.07, 0.62, MAT.wood, 0, 0.86, 0, table); withOutline(top, 0.008); for (const sx of [-0.52, 0.52]) for (const sz of [-0.24, 0.24]) box(0.07, 0.83, 0.07, MAT.darkWood, sx, 0.415, sz, table);
  const board = box(0.5, 0.025, 0.36, M.std(0xd8b080, { roughness: 0.8 }), -0.05, 0.907, 0.02, table);
  for (let k = 0; k < 40; k++) { const f = mesh(new THREE.CircleGeometry(RR(0.01, 0.03), 8), M.std(0xfaf4e4), false, false); f.rotation.x = -PI / 2; f.position.set(RR(-0.3, 0.2), 0.921, RR(-0.15, 0.18)); table.add(f); } }
const TY = 0.92; // table-top (table-local) height of the floured board
// table props (table-local)
const doughBall = mesh(new THREE.SphereGeometry(0.1, 24, 16), doughMat()); doughBall.scale.set(1, 0.55, 1); doughBall.position.set(-0.05, TY + 0.05, 0.03); table.add(doughBall);
const doughRing = mesh(new THREE.TorusGeometry(0.068, 0.04, 14, 28), doughMat()); doughRing.rotation.x = PI / 2; doughRing.scale.set(1, 1, 0.75); doughRing.position.set(-0.05, TY + 0.03, 0.03); table.add(doughRing);
const plug = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.055, 14), doughMat()); table.add(plug);
const spareDough = []; for (let k = 0; k < 3; k++) { const m = mesh(new THREE.SphereGeometry(0.09, 18, 12), doughMat()); m.scale.set(1, 0.55, 1); m.position.set(-0.3 + k * 0.0, TY + 0.045, -0.2 + k * 0.1); m.position.x = 0.3; m.position.z = -0.16 + k * 0.13; table.add(m); spareDough.push(m); }
// the pepper box: tin body + perforated domed lid (the lid is the cutter)
const pepperBox = new THREE.Group(); ship.add(pepperBox);
const pbBody = cyl(0.045, 0.045, 0.13, MAT.tin, 0, 0.065, 0, pepperBox, 20); withOutline(pbBody, 0.004);
const pbLid = new THREE.Group(); pbLid.position.y = 0.13; pepperBox.add(pbLid);
{ cyl(0.048, 0.048, 0.03, MAT.tin, 0, 0.015, 0, pbLid, 20); const d = mesh(new THREE.SphereGeometry(0.048, 20, 8, 0, PI * 2, 0, PI / 2), MAT.lid); d.scale.y = 0.5; d.position.y = 0.03; pbLid.add(d); }
const glint = glowSprite(0xffffff, 0.3, TEX.glowWhite, ship); glint.visible = false;
// plates of cakes on the mess table and the cut-open cake
const MESS = V(0.25, 0, 0.6);
const mess = new THREE.Group(); mess.position.copy(MESS); ship.add(mess);
{ const top = box(1.5, 0.06, 0.8, MAT.wood, 0, 0.72, 0, mess); withOutline(top, 0.008); box(1.0, 0.68, 0.5, MAT.darkWood, 0, 0.35, 0, mess);
  for (const sx of [-0.95, 0.95]) barrel(sx, 0, 0.62, mess); barrel(0, -0.72, 0.62, mess); }
const messPlate = cyl(0.26, 0.2, 0.03, MAT.plate, 0, 0.765, 0, mess, 24);
const messCakes = []; for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2; const m = mesh(new THREE.SphereGeometry(0.075, 18, 12), doughMat()); m.scale.set(1, 0.62, 1); m.position.set(Math.cos(a) * 0.13, 0.81, Math.sin(a) * 0.1); mess.add(m); messCakes.push(m); }
const messRings = []; for (let k = 0; k < 7; k++) { const a = (k / 6) * PI * 2; const m = mesh(new THREE.TorusGeometry(0.065, 0.036, 12, 24), doughMat()); m.rotation.x = PI / 2 - 0.15; const r = k === 6 ? 0 : 0.14; m.position.set(Math.cos(a) * r, 0.8 + (k === 6 ? 0.06 : 0), Math.sin(a) * r * 0.75); setDough(m.material, 1); mess.add(m); messRings.push(m); }
for (let k = 0; k < 3; k++) { const mug = cyl(0.045, 0.04, 0.1, M.std(0x8a6a44), -0.55 + k * 0.55, 0.8, 0.25, mess, 12); }
// cut-open cake (half sphere + cut face) - shown in hands / on a plate
function cutFaceDraw(g, w, h, st) {
  g.clearRect(0, 0, w, h);
  const shell = st === "burnt" ? "#0e0804" : "#c97a22", mid = st === "burnt" ? "#24140a" : "#e0a048";
  g.fillStyle = shell; g.beginPath(); g.arc(w / 2, h / 2, w / 2, 0, 7); g.fill();
  g.fillStyle = mid; g.beginPath(); g.arc(w / 2, h / 2, w * 0.4, 0, 7); g.fill();
  g.fillStyle = "#f6ecc8"; g.beginPath(); g.arc(w / 2, h / 2, w * 0.3, 0, 7); g.fill();
  const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.27); gr.addColorStop(0, "#fffbe8"); gr.addColorStop(1, "#ece0b0"); g.fillStyle = gr; g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.27, w * 0.25, 0, 0, 7); g.fill();
  g.fillStyle = "rgba(255,255,255,0.7)"; g.beginPath(); g.ellipse(w * 0.44, h * 0.42, w * 0.08, w * 0.04, -0.5, 0, 7); g.fill();
}
const cutTex = canvasTex(256, 256, (g, w, h) => cutFaceDraw(g, w, h, "raw"));
const cutTexB = canvasTex(256, 256, (g, w, h) => cutFaceDraw(g, w, h, "burnt"));
const cutFaceM = new THREE.MeshStandardMaterial({ map: cutTex, roughness: 0.6 });
function setCut(st) { cutFaceM.map = st === "burnt" ? cutTexB : cutTex; }
const cutCake = new THREE.Group(); ship.add(cutCake);
const cutShellM = doughMat();
{ const s = mesh(new THREE.SphereGeometry(0.1, 24, 14, 0, PI), cutShellM); s.scale.set(1, 0.62, 1); cutCake.add(s);
  const f = mesh(new THREE.CircleGeometry(0.1, 32), cutFaceM); f.scale.set(1, 0.62, 1); f.rotation.y = PI; f.position.z = -0.001; cutCake.add(f); }
const goo = new THREE.Group(); cutCake.add(goo);
{ const gm = M.std(0xf4ecc4, { roughness: 0.2 }); const s = mesh(new THREE.CylinderGeometry(0.012, 0.02, 1, 10), gm); s.position.y = -0.5; goo.add(s); const d = mesh(new THREE.SphereGeometry(0.022, 10, 8), gm); d.position.y = -1; goo.add(d); goo.userData = { s, d }; }
function setGoo(len) { goo.visible = len > 0.005; goo.userData.s.scale.y = Math.max(0.001, len); goo.userData.s.position.y = -len / 2; goo.userData.d.position.y = -len; }
// smoke, flames and crumbs
const smoke = makePuffs(18, TEX.smoke, 0x3a3430);
const flames = makePuffs(14, TEX.glowWarm, 0xff7a20, THREE.AdditiveBlending);
const crumbs = makePuffs(12, TEX.glowWhite, 0xf0d090);
const steam = makePuffs(12, TEX.smoke, 0xf4f0e8);
[...smoke, ...flames, ...crumbs, ...steam].forEach((p) => { scene.remove(p.s); ship.add(p.s); });
// seagulls
const gulls = [];
for (let k = 0; k < 4; k++) { const g = new THREE.Group(); const body = mesh(new THREE.SphereGeometry(0.12, 10, 8), M.std(0xf4f4f0), false, false); body.scale.set(0.8, 0.7, 1.6); g.add(body); const wings = []; for (const s of [-1, 1]) { const wg = new THREE.Group(); const wm = box(0.7, 0.02, 0.22, M.std(0xe8e8e4), s * 0.35, 0, 0, wg); const tip = box(0.25, 0.021, 0.16, M.std(0x2a2a2a), s * 0.6, 0, 0, wg); wg.userData.s = s; g.add(wg); wings.push(wg); } g.userData = { wings, ph: k * 1.7, r: 9 + k * 2.5, y: 9 + k * 1.3, sp: 0.25 + k * 0.05 }; sea.add(g); gulls.push(g); }
function gullsAt(t) { for (const g of gulls) { const u = g.userData; const a = t * u.sp + u.ph; g.position.set(Math.cos(a) * u.r, u.y + Math.sin(t * 0.8 + u.ph) * 0.6, -4 + Math.sin(a) * u.r); g.rotation.y = -a; const f = Math.sin(t * 7 + u.ph) * 0.5; u.wings.forEach((w) => (w.rotation.z = w.userData.s * f)); } }
// the sea (world space, animated swell)
const seaGeo = new THREE.PlaneGeometry(900, 900, 140, 140); seaGeo.rotateX(-PI / 2);
const seaM = new THREE.MeshStandardMaterial({ color: 0x2a6f9a, roughness: 0.25, metalness: 0.15, flatShading: true });
const seaMesh = mesh(seaGeo, seaM, false, true); seaMesh.position.y = -1.35; sea.add(seaMesh);
const seaBase = Float32Array.from(seaGeo.attributes.position.array);
let seaT = -1;
function seaAt(t) {
  if (seaT === t) return; seaT = t;
  const p = seaGeo.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = seaBase[i * 3], z = seaBase[i * 3 + 2]; const d = Math.hypot(x, z); const amp = d < 30 ? 0.35 : 0.35 + Math.min(1, (d - 30) / 80) * 0.5;
    p.setY(i, amp * (Math.sin(x * 0.11 + t * 1.1) * 0.6 + Math.sin(z * 0.15 - t * 0.9 + x * 0.05) * 0.5 + Math.sin((x + z) * 0.31 + t * 1.9) * 0.18)); }
  p.needsUpdate = true; seaGeo.computeVertexNormals();
}
const foam = []; for (const s of [-1, 1]) { const f = mesh(new THREE.PlaneGeometry(1.6, 26, 1, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }), false, false); f.rotation.x = -PI / 2; f.position.set(s * 2.6, -1.2, -1); sea.add(f); foam.push(f); }
// ship motion (rocking at sea)
function rockShip(t, k = 1) {
  ship.rotation.set(0.012 * k * Math.sin(t * 0.7 + 1), 0, 0.028 * k * Math.sin(t * 0.95));
  ship.position.set(0, 0.07 * k * Math.sin(t * 0.95 + 0.6), 0); ship.updateMatrixWorld(true);
  seaAt(t); gullsAt(t);
  sails.forEach((s, i) => (s.scale.z = 1 + 0.06 * Math.sin(t * 1.3 + i)));
}
// ship-local camera -> world
const SC = (c) => ({ pos: ship.localToWorld(c.pos.clone()), look: ship.localToWorld(c.look.clone()), fov: c.fov });

// ================================================================== characters
const own = (ch, parent) => { scene.remove(ch.root); parent.add(ch.root); return ch; };
const hanson = own(makeStick({ shirt: 0x4a78b0, apron: 0xf2ece0, belt: 0x3a2a1a, hat: "hair", hatColor: 0x9a6430, shoes: 0x3a2a1a, faceBase: { browCol: "#6a4020" } }), ship);
const captain = own(makeStick({ shirt: 0x1d2a4a, collar: true, tie: 0x1d2a4a, buttons: 0xd4b06a, hat: "cap", hatColor: 0x1d2a4a, beard: 0x8a5a2a, shoes: 0x1a1a1a, faceBase: { browCol: "#6a4020", browW: 13 } }), ship);
const salt = own(makeStick({ shirt: 0xa83a2a, belt: 0x2a1a10, hat: "cap", hatColor: 0x3a5a8a, faceBase: { mustache: true, browCol: "#2a1a10", browW: 14 } }), ship);
const mate = own(makeStick({ shirt: 0xe8e2d2, straps: 0x3a5a8a, hat: "cap", hatColor: 0xc8b48a, faceBase: { browCol: "#3a2a1a" } }), ship);
const bosun = own(makeStick({ shirt: 0x3a6a4a, belt: 0x2a1a10, hat: "hair", hatColor: 0x1a1410, faceBase: { mustache: true, browCol: "#1a1410" } }), ship);
const crew = [salt, mate, bosun];
// captain's gold cap band
if (captain.hat) { const band = mesh(new THREE.TorusGeometry(0.385, 0.02, 6, 28), MAT.brass); band.rotation.x = PI / 2; band.position.y = 0.17; captain.hat.add(band); }
const shipCast = [hanson, captain, ...crew];
function poseAt(ch, pos, ry, base, o = {}) {
  // hand targets given in the parent's space (ship-local), converted into the character's own space
  ch.root.visible = true; ch.root.position.copy(pos); ch.root.rotation.set(0, ry, 0); ch.root.updateMatrix();
  const inv = ch.root.matrix.clone().invert(); const p = P(base);
  if (o.lh) p.lh = o.lh.clone().applyMatrix4(inv).toArray();
  if (o.rh) p.rh = o.rh.clone().applyMatrix4(inv).toArray();
  ch.root.updateMatrixWorld(true); ch.pose(p);
}
const face = (ch, t, seed, f) => ch.setFace(Object.assign({}, f, blinkAt(t, seed) && !f.eyes ? { eyes: "closed" } : {}));

// ================================================================== diagram stage: cake vs ring in hot oil
const DG = V(300, 0, 0);
const diag = new THREE.Group(); diag.position.copy(DG); scene.add(diag);
{
  const fl = mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: T.grid, roughness: 0.8 }), false, true); fl.rotation.x = -PI / 2; diag.add(fl);
  const bd = mesh(new THREE.CylinderGeometry(14, 14, 20, 48, 1, true, PI * 0.6, PI * 0.8), new THREE.MeshStandardMaterial({ map: T.grid, roughness: 0.9, side: THREE.BackSide }), false, false); bd.position.set(0, 10, 6); diag.add(bd);
}
const DOIL = mesh(new THREE.PlaneGeometry(6.4, 2.4), new THREE.MeshStandardMaterial({ color: 0xe88a20, emissive: 0xff8a10, emissiveIntensity: 0.55, roughness: 0.2, transparent: true, opacity: 0.85 }), false, false);
DOIL.rotation.x = -PI / 2; DOIL.position.set(0, 0.02, 0); diag.add(DOIL);
const diagGlow = glowSprite(0xff9030, 5, TEX.glowWarm, diag); diagGlow.position.set(0, 0.4, 0.2); diagGlow.material.opacity = 0.35;
// cooked-from-the-outside cross-section (u = how far the cooking has reached, 0..1 of the radius)
function crossDraw(g, w, h, st) {
  const [u, ring] = st; g.clearRect(0, 0, w, h);
  const draw = (cx, cy, r) => {
    g.fillStyle = "#b8661a"; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
    g.fillStyle = "#e3a24a"; g.beginPath(); g.arc(cx, cy, r * 0.88, 0, 7); g.fill();
    const rr = r * 0.88 * (1 - u);
    if (rr > 1) { const gr = g.createRadialGradient(cx, cy, 0, cx, cy, rr); gr.addColorStop(0, "#fffbe6"); gr.addColorStop(0.8, "#f4e8bc"); gr.addColorStop(1, "#ecd79a"); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.fill(); }
    // airy crumb dots in the cooked part
    g.fillStyle = "rgba(255,240,200,0.5)"; const r3 = mulberry(Math.round(cx + cy)); for (let k = 0; k < 60; k++) { const a = r3() * 7, d = (rr + (r * 0.86 - rr) * r3()) ; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2 + r3() * 4, 0, 7); g.fill(); }
  };
  draw(w / 2, h / 2, w / 2 - 2);
}
const cakeTex = canvasTex(512, 512, (g, w, h) => crossDraw(g, w, h, [0, false]));
const ringTex = canvasTex(256, 256, (g, w, h) => crossDraw(g, w, h, [0, true]));
function setCross(tex, u) { const q = Math.round(u * 40) / 40; if (tex.userData.q === q) return; tex.userData.q = q; crossDraw(tex.userData.ctx, tex.userData.canvas.width, tex.userData.canvas.height, [q]); tex.needsUpdate = true; }
const CAKE_C = V(-1.45, 1.0, 0), RING_C = V(1.55, 0.62, 0);
const bigCake = new THREE.Group(); bigCake.position.copy(CAKE_C); diag.add(bigCake);
{ const m = M.std(0xc8782a, { roughness: 0.55 }); const s = mesh(new THREE.SphereGeometry(1, 40, 24, PI, PI), m); s.scale.set(1, 0.7, 1); withOutline(s, 0.02); bigCake.add(s);
  const f = mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ map: cakeTex, roughness: 0.6, emissive: 0xffffff, emissiveMap: cakeTex, emissiveIntensity: 0.12 })); f.scale.set(1, 0.7, 1); f.position.z = 0.002; bigCake.add(f); }
const bigRing = new THREE.Group(); bigRing.position.copy(RING_C); diag.add(bigRing);
{ const m = M.std(0xc8782a, { roughness: 0.55 }); const g = new THREE.TorusGeometry(0.8, 0.42, 24, 40, PI); g.rotateX(-PI / 2); const s = mesh(g, m); s.scale.set(1, 0.85, 1); bigRing.add(s);
  for (const sx of [-0.8, 0.8]) { const f = mesh(new THREE.CircleGeometry(0.42, 40), new THREE.MeshStandardMaterial({ map: ringTex, roughness: 0.6, emissive: 0xffffff, emissiveMap: ringTex, emissiveIntensity: 0.12 })); f.position.set(sx, 0, 0.002); f.scale.set(1, 0.85, 1); bigRing.add(f); } }
// heat arrows (orange): each arrow slides in from the oil toward a target
function makeArrow(len = 0.5) { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xff8a1a, emissive: 0xff6a00, emissiveIntensity: 0.6, roughness: 0.4 }); const sh = cyl(0.045, 0.045, len, m, 0, len / 2, 0, g, 10); const hd = mesh(new THREE.ConeGeometry(0.11, 0.2, 14), m); hd.position.y = len + 0.1; g.add(hd); diag.add(g); g.userData.len = len; return g; }
const cakeArrows = [], ringArrows = [];
for (let k = 0; k < 7; k++) { const a = PI * (0.08 + 0.84 * (k / 6)); cakeArrows.push({ g: makeArrow(), a }); }
for (let k = 0; k < 8; k++) { const side = k < 4 ? -1 : 1, j = k % 4; ringArrows.push({ g: makeArrow(0.3), side, a: [PI * 0.15, PI * 0.5, PI * 0.85, PI * 1.5][j] }); }
function arrowsAt(list, centerFn, r0, r1, u, vis, ey = 1) {
  for (const A of list) { const g = A.g; g.visible = vis; if (!vis) continue; const c = centerFn(A); const a = A.a; const dir = V(-Math.cos(a), -Math.sin(a), 0);
    const re = 1 / Math.sqrt(Math.cos(a) ** 2 + (Math.sin(a) / ey) ** 2); const r = lerp(r0, r1, easeOut(u)) * re + 0.04 * Math.sin(u * 30 + a * 3); g.position.copy(c).addScaledVector(dir, -r - g.userData.len - 0.2); g.quaternion.setFromUnitVectors(V(0, 1, 0), dir); g.scale.setScalar(clamp(u * 4)); }
}
function labelBoard(text, w, col = "#ffd23f", ink = "#14213d", size = 0.62) {
  const b = makeBoard(w, 0.42, (g, cw, ch) => { g.fillStyle = col; g.beginPath(); g.roundRect(4, 4, cw - 8, ch - 8, 40); g.fill(); g.lineWidth = 10; g.strokeStyle = ink; g.stroke(); signText(g, text, cw / 2, ch / 2 + 4, ch * size, ink, null); }, { frame: false, glow: 0.5, transparent: true, parent: diag });
  return b;
}
const L_SECRET = labelBoard("THE SECRET", 2.2, "#fff2c8");
const L_OUT = labelBoard("OUTSIDE COOKS FIRST", 2.3, "#ffb347", "#14213d", 0.5);
const L_FAR = labelBoard("CENTER COOKS LAST", 2.3, "#f4ecd0", "#14213d", 0.5);
const L_NONE = labelBoard("NOTHING LEFT RAW!", 2.5, "#9df29d", "#14213d", 0.5);
const L_CAKE = labelBoard("CAKE", 1.0, "#ffffff"), L_RING = labelBoard("RING", 1.0, "#ffffff");
const diagLabels = [L_SECRET, L_OUT, L_FAR, L_NONE, L_CAKE, L_RING];
const timerDial = new THREE.Group(); diag.add(timerDial);
const dbub = []; for (let i = 0; i < 30; i++) { const b = mesh(new THREE.SphereGeometry(0.04 + rnd2() * 0.05, 8, 6), M.std(0xffd080, { emissive: 0xffa040, emissiveIntensity: 0.7, roughness: 0.1 }), false, false); b.userData = { x: RR(-3, 3), z: RR(-1, 1), p: rnd2() }; diag.add(b); dbub.push(b); }
function diagBubbles(t) { for (const b of dbub) { const u = (t * 1.2 + b.userData.p) % 1; b.position.set(b.userData.x, 0.03, b.userData.z); b.scale.setScalar(Math.sin(PI * u) + 0.001); } }

// ================================================================== modern doughnut shop
const SP = V(-300, 0, 0);
const shop = new THREE.Group(); shop.position.copy(SP); scene.add(shop);
const addSp = (o) => { shop.add(o); return o; };
{
  const fl = mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ map: T.tile, roughness: 0.45 }), false, true); fl.rotation.x = -PI / 2; shop.add(fl);
  const wl = mesh(new THREE.PlaneGeometry(14, 6), new THREE.MeshStandardMaterial({ map: T.shopWall, roughness: 0.8 }), false, true); wl.position.set(0, 3, -3.4); shop.add(wl);
  for (const sx of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(10, 6), new THREE.MeshStandardMaterial({ map: T.shopWall, roughness: 0.8 }), false, true); sw.position.set(sx * 5, 3, 1.6); sw.rotation.y = -sx * PI / 2; shop.add(sw); }
  const ceil = mesh(new THREE.PlaneGeometry(14, 14), M.std(0xfff4ea), false, false); ceil.rotation.x = PI / 2; ceil.position.y = 4.2; shop.add(ceil);
}
const COUNTER_Z = -1.2;
{
  const c = box(4.4, 1.0, 0.8, M.std(0xf2a0b8, { roughness: 0.5 }), 0, 0.5, COUNTER_Z, shop); withOutline(c, 0.01);
  box(4.5, 0.06, 0.9, M.std(0xfaf6f0, { roughness: 0.3 }), 0, 1.03, COUNTER_Z, shop);
  for (let k = 0; k < 9; k++) box(0.04, 0.9, 0.02, M.std(0xffffff), -2 + k * 0.5, 0.5, COUNTER_Z + 0.41, shop);
  // glass case
  const glass = new THREE.MeshStandardMaterial({ color: 0xe8f6ff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.18, depthWrite: false });
  box(2.6, 0.6, 0.7, glass, -0.6, 1.36, COUNTER_Z, shop);
  box(2.62, 0.03, 0.72, M.std(0xd0d4d8, { metalness: 0.6, roughness: 0.3 }), -0.6, 1.67, COUNTER_Z, shop);
  box(2.6, 0.02, 0.66, M.std(0xffffff), -0.6, 1.33, COUNTER_Z, shop);
  // register
  const reg = box(0.45, 0.3, 0.35, M.std(0x3a3a44, { roughness: 0.4 }), 1.4, 1.21, COUNTER_Z - 0.05, shop); withOutline(reg, 0.008);
}
const GLAZES = [0xf28ab0, 0x5a3420, 0xfaf4ea, 0xffd23f, 0x7ac0f0];
function shopDonut(parent, x, y, z, glaze, s = 1) {
  const g = new THREE.Group();
  const d = mesh(new THREE.TorusGeometry(0.075, 0.045, 14, 28), M.std(0xd98c3a, { roughness: 0.6 })); d.rotation.x = PI / 2; d.scale.set(1, 1, 0.8); g.add(d);
  const gz = mesh(new THREE.TorusGeometry(0.075, 0.047, 10, 28, PI * 2), M.std(glaze, { roughness: 0.25 })); gz.rotation.x = PI / 2; gz.scale.set(1, 1, 0.45); gz.position.y = 0.014; g.add(gz);
  if (glaze !== 0x5a3420) for (let k = 0; k < 10; k++) { const a = rnd2() * 7, r = 0.075 + (rnd2() - 0.5) * 0.05; const sp = box(0.02, 0.006, 0.006, M.std([0xff4a4a, 0x4ad0ff, 0xffe04a, 0x8a4aff][k % 4]), Math.cos(a) * r, 0.04, Math.sin(a) * r, g); sp.rotation.y = rnd2() * 3; }
  g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g); return g;
}
const caseDonuts = [];
for (let row = 0; row < 2; row++) for (let k = 0; k < 9; k++) caseDonuts.push(shopDonut(shop, -1.75 + k * 0.29, 1.37, COUNTER_Z - 0.15 + row * 0.27, GLAZES[(k + row * 2) % 5]));
for (let k = 0; k < 6; k++) { const tr = box(0.5, 0.02, 0.35, M.std(0xffffff), -1.8 + k * 0.72, 2.25, -3.2, shop); for (let j = 0; j < 3; j++) shopDonut(shop, -1.95 + k * 0.72 + j * 0.15, 2.28, -3.2, GLAZES[(k + j) % 5], 0.9); }
box(4.6, 0.05, 0.4, M.std(0xffffff), 0, 2.22, -3.2, shop);
const menu = makeBoard(2.6, 1.1, (g, w, h) => {
  g.fillStyle = "#2a1a2a"; g.fillRect(0, 0, w, h);
  signText(g, "DONUTS", w / 2, h * 0.3, h * 0.3, "#ffd23f", "#000", "700", 0.1);
  signText(g, "GLAZED ........ $2.50", w / 2, h * 0.62, h * 0.13, "#ffffff", null, "600");
  signText(g, "SPRINKLE ...... $2.75", w / 2, h * 0.82, h * 0.13, "#ffffff", null, "600");
}, { frameCol: 0xf28ab0, glow: 0.45, parent: shop });
menu.position.set(0, 3.25, -3.33);
for (const x of [-1.4, 0.2, 1.6]) { cyl(0.008, 0.008, 1.0, M.black, x, 3.7, COUNTER_Z, shop, 6); const sh = mesh(new THREE.ConeGeometry(0.22, 0.2, 20, 1, true), M.std(0xf28ab0, { side: THREE.DoubleSide })); sh.position.set(x, 3.12, COUNTER_Z); shop.add(sh); const gl = glowSprite(0xfff0d0, 0.8, TEX.glowWhite, shop); gl.position.set(x, 3.0, COUNTER_Z); }
const shopLight = new THREE.PointLight(0xfff0e0, 14, 12, 1.4); shopLight.position.set(0, 3.4, 1.0); shop.add(shopLight);
const customer = own(makeStick({ shirt: 0x2e9a8a, hat: "hair", hatColor: 0x2b1d14, shoes: 0xf2f2f2 }), shop);
const clerk = own(makeStick({ shirt: 0xfaf6f0, apron: 0xf28ab0, hat: "cap", hatColor: 0xf28ab0, faceBase: { blush: true } }), shop);
const handDonut = shopDonut(shop, 0, 0, 0, 0xf28ab0, 1.4);
const coins = []; for (let k = 0; k < 3; k++) { const c = cyl(0.03, 0.03, 0.008, M.std(0xd4b04a, { metalness: 0.8, roughness: 0.25 }), 0, 0, 0, shop, 16); coins.push(c); }

// ================================================================== props held in hands
const skimmer = new THREE.Group(); ship.add(skimmer);
{ cyl(0.012, 0.012, 0.55, MAT.iron, 0, -0.275, 0, skimmer, 6); const d = cyl(0.07, 0.07, 0.01, M.std(0x3a3c40, { metalness: 0.7, roughness: 0.4 }), 0, -0.56, 0, skimmer, 16); }
const heldBall = mesh(new THREE.SphereGeometry(0.1, 18, 12), MAT.ball); ship.add(heldBall);
const heldCake = mesh(new THREE.SphereGeometry(0.1, 18, 12), doughMat()); setDough(heldCake.material, 1); heldCake.scale.set(1, 0.85, 1); ship.add(heldCake);
const heldRing = mesh(new THREE.TorusGeometry(0.065, 0.036, 12, 24), doughMat()); setDough(heldRing.material, 1); ship.add(heldRing);
function aimAt(o, from, to) { o.position.copy(from); o.quaternion.setFromUnitVectors(V(0, -1, 0), to.clone().sub(from).normalize()); o.visible = true; }

// camera from a target: distance, azimuth (deg, 0 = from +z, 90 = from +x), elevation (deg)
const FR = (tg, d, az, el, fov = 44) => { const a = az * PI / 180, e = el * PI / 180; return cam(tg.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d)), tg.clone(), fov); };
// ================================================================== story times
const tGrab = wt("grabbed", 1), tPunch = wt("punched", 1), tBreak = wt("breakfast", 1);
const tChanged = wt("changed", 2);
const tFry = wt("frying", 4), tGolden = wt("golden", 5), tRaw5 = wt("raw", 5);
const tBite = wt("bite", 6), tGooey6 = wt("gooey", 6);
const tGroan = wt("groans", 7), tCannon = wt("cannonballs", 8);
const tLonger = wt("longer", 9), tBurns = wt("burns", 9), tBlack = wt("black", 9);
const tHotter = wt("hotter", 10), tBurnt = wt("shell", 10) - 0.25, tGooey10 = wt("gooey", 10);
const tStares = wt("stares", 11), tDough11 = wt("dough", 11), tPepper11 = wt("pepper", 11);
const tPress = wt("presses", 13), tPops = wt("pops", 13);
const tOil14 = wt("oil", 14);
const tCrispy = wt("crispy", 15), tWipes = wt("wipes", 16), tMinutes = wt("minutes", 16);
const tSecret = wt("secret", 17), tOutside17 = wt("outside", 17);
const tFar = wt("farthest", 18), tLast = wt("last", 18);
const tNo19 = wt("no", 19), tNothing = wt("nothing", 19);
const tCaptain = wt("captain", 20);
const tPay = wt("pay", 21), tDn21 = wt("doughnuts", 21), tMiddle = wt("middle", 21);
// cuts
const C_A = LS(2) - 0.1, C_B = LS(3) - 0.05, C_C = LS(5) - 0.08, C_D = LS(6) - 0.12, C_E = LS(7) - 0.1, C_E2 = LS(8) - 0.08;
const C_F = LS(9) - 0.05, C_G = LS(11) - 0.12, C_H = LS(13) - 0.08, C_H2 = LS(14) - 0.1, C_I = LS(15) - 0.08;
const C_J = LS(17) - 0.15, C_K = LS(20) - 0.2, C_L = LS(21) - 0.15;

// ================================================================== ship helpers
const TL3 = (x, y, z) => V(TABLE.x + x, y, TABLE.z + z);         // table-local -> ship
const ML3 = (x, y, z) => V(MESS.x + x, y, MESS.z + z);            // mess-local -> ship
const POT = STOVE.clone().add(V(0.05, 0.77, 0.05));                // pot base (ship)
const OILY = POT.y + 0.21;
const PB_REST = TL3(0.38, TY, 0.14);
const HANS_TABLE = TL3(-0.05, 0, -0.58);
const HANS_STOVE = V(-0.38, 0, GZW + 0.78);
const SIT = { hipY: 0.56, lf: [-0.14, 0.04, 0.4], rf: [0.14, 0.04, 0.4], kpoleL: [0, 1, 1], kpoleR: [0, 1, 1], lean: 0.05 };
function shipBase(t) {
  rockShip(t);
  shipCast.forEach((c) => (c.root.visible = false));
  pepperBox.visible = true; pepperBox.scale.setScalar(1.5); pepperBox.position.copy(PB_REST); pepperBox.rotation.set(0, 0, 0); pbLid.position.y = 0.13;
  cutCake.visible = false; setGoo(0); glint.visible = false; heldBall.visible = heldCake.visible = heldRing.visible = skimmer.visible = false;
  [smoke, flames, crumbs, steam].forEach(hidePool);
  doughBall.visible = true; doughRing.visible = false; plug.visible = false;
  potCakes.forEach((m) => (m.visible = true)); potRings.forEach((m) => (m.visible = false));
  messCakes.forEach((m) => (m.visible = true)); messRings.forEach((m) => (m.visible = false));
  potLight.intensity = 0.35 + 0.08 * Math.sin(t * 13); fireGlow.material.color.setHex(0xff8a20);
  bubbleAt(t, 1); setCut("raw"); setDough(cutShellM, 1);
  captain.root.visible = false;
}
// the pepper-box punch: grab, flip, slam (tDown), lift; the centre plug pops out at tPop
function punch(t, tG, tDown, tPop) {
  const k1 = easeIO(sstep(tG - 0.25, tG + 0.2, t));
  const raised = TL3(-0.05, 1.45, 0.03);
  const down = t < tDown ? easeIn(sstep(tDown - 0.12, tDown, t)) : 1 - easeOut(sstep(tDown + 0.12, tDown + 0.42, t));
  const pos = vl(PB_REST.clone().add(V(0, 0.2, 0)), raised, k1); pos.y = lerp(pos.y, 1.2, down * k1) + Math.sin(PI * sstep(tG + 0.2, tDown - 0.12, t)) * 0.06;
  pepperBox.position.copy(pos); pepperBox.rotation.set(PI * k1, 0, 0);
  if (k1 < 0.02) pepperBox.position.copy(PB_REST);
  const cut = t >= tDown;
  doughBall.visible = !cut; doughRing.visible = cut;
  doughBall.scale.set(1 + 0.1 * down * (1 - cut), 0.55 * (1 - 0.2 * down * (1 - cut)), 1 + 0.1 * down * (1 - cut));
  if (cut) {
    const u = t - tPop; plug.visible = u < 0.9;
    if (u < 0) { plug.position.set(-0.05, TY + 0.035, 0.03); plug.rotation.set(0, 0, 0); }
    else { plug.position.set(-0.05 + 0.25 * u, TY + 0.035 + 1.9 * u - 3.2 * u * u, 0.03 + 0.9 * u); plug.rotation.set(u * 9, 0, u * 6); }
  }
  return pos.clone().add(V(0.0, 0.02, 0)); // right-hand target
}
function hansonAtTable(t, rh, f, extra = {}) {
  poseAt(hanson, HANS_TABLE, 0, { lean: 0.12, nod: 0.18, ...extra }, { lh: TL3(-0.4, 0.95, -0.14), rh });
  face(hanson, t, 0.2, f);
}

// ================================================================== A: cold open, the punch
const rigA = makeRig([
  { t: 0, c: FR(TL3(-0.05, 1.6, -0.2), 2.5, 22, 4, 42) },
  { t: tPunch - 0.25, c: FR(TL3(-0.05, 1.45, -0.15), 2.05, 18, 10, 42) },
  { t: tPunch + 0.15, c: FR(TL3(-0.05, 1.3, -0.08), 1.55, 14, 14, 42) },
  { t: C_A, c: FR(TL3(-0.05, 1.35, -0.1), 1.45, 12, 12, 42) },
]);
function setupA(t) {
  shipBase(t);
  const rh = punch(t, tGrab, tPunch, tBreak + 0.1);
  const hit = t > tPunch - 0.05;
  hansonAtTable(t, rh, hit ? { eyes: t < tPunch + 0.35 ? "wide" : "happy", mouth: "grin", brow: 0.4 } : { eyes: "squint", mouth: "flat", brow: -0.5 }, { nod: 0.25 });
  if (hit) burst(crumbs, t, tPunch, TL3(-0.05, TY + 0.05, 0.03), { life: 0.6, spread: 0.35, rise: 0.25, size: 0.05, op: 0.9, gravity: 0.6 });
  return { ...SC(rigA(t)), mood: "galley", center: TABLE, shadow: 5 };
}
// ================================================================== B: the modern shop (every doughnut on Earth)
const SPL = (x, y, z) => SP.clone().add(V(x, y, z));
const rigB = makeRig([
  { t: C_A, c: cam(SPL(-1.9, 1.62, 0.15), SPL(-1.35, 1.3, -1.2), 44) },
  { t: tChanged + 0.3, c: cam(SPL(-0.75, 1.62, 0.1), SPL(-0.35, 1.32, -1.25), 44) },
  { t: C_B + 0.35, c: cam(SPL(0.35, 1.7, 0.4), SPL(0.0, 1.4, -1.3), 46) },
]);
function shopBase(t) {
  customer.root.visible = clerk.root.visible = false; handDonut.visible = false; coins.forEach((c) => (c.visible = false));
  caseDonuts.forEach((d, i) => (d.rotation.y = 0.2 * Math.sin(t * 0.5 + i)));
}
function setupB(t) {
  shopBase(t);
  poseAt(clerk, V(1.35, 0, -1.95), -0.2, { lh: [-0.3, 1.02, 0.25], rh: [0.32, 1.25, 0.25], rpole: [1, -0.3, 0] });
  face(clerk, t, 0.8, { eyes: "happy", mouth: "grin" });
  return { ...rigB(t), mood: "shop", center: SP, shadow: 6 };
}
// ================================================================== C: the ship at sea -> Hanson frying
const C_C0 = LS(4) - 0.06;                 // hard cut: wide ship -> galley
const rigC = makeRig([
  { t: C_B - 0.3, c: cam(V(15, 8.5, 21), V(0, 3.2, -2), 52) },
  { t: C_C0, c: cam(V(10.5, 4.2, 12.5), V(-0.5, 2.4, -2.5), 50) },
]);
const rigC2 = makeRig([
  { t: C_C0, c: FR(V(-0.6, 1.5, -2.4), 4.2, -40, 14, 48) },
  { t: tFry, c: FR(V(-0.7, 1.4, -2.4), 3.3, -62, 10, 46) },
  { t: C_C, c: FR(V(-0.75, 1.35, -2.45), 2.8, -68, 10, 44) },
]);
function fryPose(t, f, flip = 0) {
  const stir = V(-0.8 + 0.05 * Math.sin(t * 3), OILY + 0.32, POT.z + 0.05 * Math.cos(t * 3));
  poseAt(hanson, HANS_STOVE, -1.25, { lean: 0.1, nod: 0.25, turn: -0.15 }, { rh: stir, lh: HANS_STOVE.clone().add(V(-0.15, 0.95, 0.25)) });
  aimAt(skimmer, stir, V(POT.x + 0.05 * Math.sin(t * 2), OILY, POT.z));
  face(hanson, t, 0.2, f);
}
function messCrew(t, look = 0) {
  poseAt(salt, ML3(-0.95, 0, 0), PI / 2, { ...SIT, nod: 0.05 }, { lh: ML3(-0.6, 0.82, -0.12), rh: ML3(-0.6, 0.82, 0.14) });
  poseAt(mate, ML3(0.95, 0, 0), -PI / 2, { ...SIT }, { lh: ML3(0.6, 0.82, 0.12), rh: ML3(0.6, 0.82, -0.14) });
  poseAt(bosun, ML3(0, 0, -0.72), 0, { ...SIT, lean: 0.1 }, { lh: ML3(-0.18, 0.82, -0.3), rh: ML3(0.18, 0.82, -0.3) });
  face(salt, t, 0.1, { mouth: "flat" }); face(mate, t, 0.5, { mouth: "smile" }); face(bosun, t, 0.9, { mouth: "flat" });
}
function setupC(t) {
  shipBase(t);
  const g = sstep(tFry, tGolden + 0.3, t); potCakes.forEach((m, i) => { setDough(m.material, g); m.position.y = 0.22 + 0.006 * Math.sin(t * 6 + i); });
  fryPose(t, { mouth: talking(t, tFry - 0.2, LE(4)) ? "smile" : "smile", eyes: "dot", brow: 0.2 });
  messCrew(t); messCakes.forEach((m) => (m.visible = false));
  burst(steam, t, ((t * 1.2) | 0) / 1.2, POT.clone().add(V(0, 0.3, 0)), { life: 1.0, spread: 0.15, rise: 0.6, size: 0.25, op: 0.25 });
  if (t < C_C0) return { ...SC(rigC(t)), mood: "sea", center: V(0, 0, -1), shadow: 16 };
  return { ...SC(rigC2(t)), mood: "galley", center: V(-0.5, 0, -2), shadow: 7 };
}
// ================================================================== D: golden outside, raw middle
const CUT_PLATE = TL3(-0.42, TY, 0.08);
const plateD = cyl(0.13, 0.1, 0.02, MAT.plate, CUT_PLATE.x, TY + 0.01, CUT_PLATE.z, ship, 20);
const rigD = makeRig([
  { t: C_C, c: cam(V(-0.55, 1.42, -1.95), V(-1.0, OILY, -2.62), 44) },
  { t: tGolden + 0.1, c: cam(V(-0.6, 1.36, -1.9), V(-0.95, OILY, -2.6), 40) },
  { t: tRaw5 - 0.25, c: FR(CUT_PLATE.clone().add(V(0, 0.12, 0)), 1.25, 12, 22, 40) },
  { t: C_D, c: FR(CUT_PLATE.clone().add(V(0, 0.1, 0)), 1.05, 8, 20, 38) },
]);
function setupD(t) {
  shipBase(t);
  potCakes.forEach((m, i) => { setDough(m.material, 1); m.position.y = 0.22 + 0.006 * Math.sin(t * 6 + i); });
  bubbleAt(t, 1.3);
  fryPose(t, { mouth: "smile" });
  cutCake.visible = true; cutCake.position.copy(CUT_PLATE).add(V(0, 0.09, 0)); cutCake.rotation.set(0, PI + 0.15, 0); cutCake.scale.setScalar(1.25);
  setGoo(0.06 * sstep(tRaw5 - 0.1, tRaw5 + 0.6, t));
  return { ...SC(rigD(t)), mood: "galley", center: V(-0.5, 0, -2.2), shadow: 4 };
}
// ================================================================== E: the bite
const SALT_SEAT = ML3(-0.95, 0, 0);
const rigE = makeRig([
  { t: C_D, c: FR(ML3(-0.75, 1.5, 0.0), 2.3, 42, 4, 42) },
  { t: C_E, c: FR(ML3(-0.75, 1.52, 0.0), 2.0, 40, 4, 42) },
]);
function setupE(t) {
  shipBase(t); messCrew(t);
  messCakes.forEach((m) => setDough(m.material, 1));
  const toMouth = sstep(C_D, tBite - 0.05, t) * (1 - sstep(tBite + 0.15, tGooey6 - 0.05, t) * 0.55);
  const mouthP = SALT_SEAT.clone().add(V(0.33, 1.6, 0.0));
  const rest = ML3(-0.55, 0.95, 0.12);
  const hp = vl(rest, mouthP.clone().add(V(0.12, -0.05, 0.02)), toMouth);
  poseAt(salt, SALT_SEAT, PI / 2, { ...SIT, nod: 0.05 * toMouth }, { rh: hp, lh: ML3(-0.6, 0.82, -0.12) });
  const bitten = t > tBite + 0.1;
  face(salt, t, 0.1, !bitten ? { eyes: "happy", mouth: toMouth > 0.8 ? "o" : "smile" } : t < tGooey6 ? { eyes: "dot", mouth: "teeth", brow: -0.2 } : { eyes: "squint", mouth: "wavy", brow: -0.6, sweat: true });
  cutCake.visible = bitten; heldCake.visible = !bitten;
  heldCake.position.copy(hp).add(V(0.02, 0.06, 0)); heldCake.scale.set(0.8, 0.62, 0.8);
  if (bitten) { cutCake.position.copy(hp).add(V(0.02, 0.05, 0)); cutCake.rotation.set(0, -PI / 2 + 0.2, 0); cutCake.scale.setScalar(0.9); setGoo(0.08 * sstep(tGooey6 - 0.1, tGooey6 + 0.5, t)); }
  return { ...SC(rigE(t)), mood: "galley", center: MESS, shadow: 5 };
}
// ================================================================== F: the crew groans / cannonballs
const rigF = makeRig([
  { t: C_E, c: FR(ML3(0, 1.15, -0.2), 4.5, -24, 16, 46) },
  { t: C_E2, c: FR(ML3(0, 1.15, -0.2), 4.1, -20, 15, 46) },
]);
function setupF(t) {
  shipBase(t);
  messCakes.forEach((m) => setDough(m.material, 1));
  const g = sstep(tGroan - 0.15, tGroan + 0.3, t);
  poseAt(salt, SALT_SEAT, PI / 2, { ...SIT, nod: 0.35 * g, lean: 0.05 + 0.2 * g }, { lh: ML3(-0.62, 0.8, -0.1), rh: ML3(-0.62, 0.8, 0.12) });
  poseAt(mate, ML3(0.95, 0, 0), -PI / 2, { ...SIT, nod: 0.3 * g, lean: 0.25 * g }, { lh: ML3(0.6, 0.8, 0.12), rh: ML3(0.62, 0.8, -0.14) });
  poseAt(bosun, ML3(0, 0, -0.72), 0, { ...SIT, nod: -0.2 * g, tilt: 0.2 * g }, { lh: ML3(-0.12, 1.9 * g + 0.82 * (1 - g), -0.45), rh: ML3(0.12, 1.9 * g + 0.82 * (1 - g), -0.45) });
  const gf = g > 0.3 ? { eyes: "closed", mouth: "wavy", brow: -0.5 } : { mouth: "flat" };
  face(salt, t, 0.1, gf); face(mate, t, 0.5, gf); face(bosun, t, 0.9, g > 0.3 ? { eyes: "closed", mouth: "frown", brow: 0.4 } : { mouth: "flat" });
  return { ...SC(rigF(t)), mood: "galley", center: MESS, shadow: 5 };
}
const MATE_BALLS = V(0.45, 0, 2.35);
const rigF2 = makeRig([
  { t: C_E2, c: FR(MATE_BALLS.clone().add(V(0, 1.55, 0)), 2.9, 10, 4, 42) },
  { t: C_F, c: FR(MATE_BALLS.clone().add(V(0, 1.55, 0)), 2.5, 6, 4, 42) },
]);
function setupF2(t) {
  shipBase(t);
  const up = easeOut(sstep(C_E2, C_E2 + 0.35, t));
  const lh = MATE_BALLS.clone().add(V(-0.2, 1.05 + 0.5 * up, 0.32)), rh = MATE_BALLS.clone().add(V(0.2, 1.05 + 0.5 * up + 0.05 * Math.sin(t * 9), 0.32));
  poseAt(mate, MATE_BALLS, 0.05, { lean: -0.04, tilt: 0.12 * Math.sin(t * 4) }, { lh, rh });
  face(mate, t, 0.5, { eyes: "wide", mouth: talking(t, LS(8), LE(8)) ? "shout" : "teeth", brow: -0.6 });
  heldCake.visible = true; heldCake.position.copy(lh).add(V(0, 0.09, 0.02)); heldCake.scale.set(0.95, 0.88, 0.95);
  heldBall.visible = true; heldBall.position.copy(rh).add(V(0, 0.09, 0.02));
  return { ...SC(rigF2(t)), mood: "galley", center: MATE_BALLS, shadow: 5 };
}
// ================================================================== G: longer -> black, hotter -> flames, burnt shell + goo
const rigG = makeRig([
  { t: C_F, c: FR(V(-0.7, 1.4, -2.4), 3.1, -64, 10, 46) },
  { t: tHotter, c: FR(V(-0.75, 1.35, -2.45), 2.8, -66, 9, 46) },
  { t: tBurnt - 0.15, c: FR(V(-0.55, 1.5, -2.3), 2.3, -66, 6, 44) },
  { t: C_G, c: FR(V(-0.55, 1.5, -2.3), 2.1, -66, 6, 42) },
]);
function setupG(t) {
  shipBase(t);
  const burnt = sstep(tLonger, tBlack, t);
  potCakes.forEach((m, i) => { setDough(m.material, 1, burnt); m.position.y = 0.22 + 0.006 * Math.sin(t * 6 + i); });
  bubbleAt(t, 1.4);
  if (t > tBurns - 0.2) burst(smoke, t, tBurns - 0.2 + (((t - tBurns) * 1.5) | 0) / 1.5 * 0, POT.clone().add(V(0, 0.35, 0)), { life: 1.8, spread: 0.35, rise: 1.4, size: 0.5, grow: 2, op: 0.55, stagger: 1.2 });
  const flare = sstep(tHotter - 0.05, tHotter + 0.2, t) * (1 - 0.85 * sstep(tHotter + 0.5, tBurnt, t));
  potLight.intensity = 0.35 + 2.5 * flare * (1 - sstep(tBurnt - 0.4, tBurnt, t)); fireGlow.material.color.setHex(flare > 0.3 ? 0xffd040 : 0xff8a20);
  if (flare > 0.02) burst(flames, t, tHotter - 0.05, POT.clone().add(V(0, 0.28, 0)), { life: 0.9, spread: 0.3, rise: 0.7, size: 0.35, op: flare, stagger: 0.6 });
  const holding = t > tBurnt - 0.35;
  if (!holding) fryPose(t, t > tBurns ? { eyes: "wide", mouth: "o", sweat: true } : { mouth: "flat", brow: -0.2 });
  else {
    const hp = HANS_STOVE.clone().add(V(-0.3, 1.4, 0.0));
    poseAt(hanson, HANS_STOVE, -1.15, { lean: 0.02, nod: 0.1 }, { rh: hp, lh: HANS_STOVE.clone().add(V(-0.25, 0.9, 0.1)) });
    face(hanson, t, 0.2, { eyes: "squint", mouth: "wavy", brow: -0.6, sweat: true });
    setCut("burnt"); setDough(cutShellM, 1, 1);
    cutCake.visible = true; cutCake.position.copy(hp).add(V(0.02, 0.08, 0.02)); cutCake.rotation.set(0, PI - 1.15, 0); cutCake.scale.setScalar(1.0);
    setGoo(0.09 * sstep(tGooey10 - 0.15, tGooey10 + 0.45, t));
  }
  return { ...SC(rigG(t)), mood: "galley", center: V(-0.5, 0, -2.2), shadow: 4 };
}
// ================================================================== H: the stare (micro-hook) and the idea
const FACE_H = HANS_TABLE.clone().add(V(0, 1.92, 0));
const rigH = makeRig([
  { t: C_G, c: FR(FACE_H.clone().add(V(0, -0.35, 0)), 2.7, 8, 4, 44) },
  { t: tDough11 + 0.1, c: FR(FACE_H.clone().add(V(0, -0.25, 0)), 2.1, 6, 4, 42) },
  { t: tPepper11 - 0.05, c: FR(PB_REST.clone().add(V(0, 0.1, 0)), 1.0, 22, 22, 38) },
  { t: LS(12) - 0.05, c: FR(PB_REST.clone().add(V(0, 0.1, 0)), 0.85, 20, 20, 36) },
  { t: LS(12) + 0.35, c: FR(FACE_H.clone().add(V(0, -0.25, 0)), 2.0, 4, 2, 42) },
  { t: C_H, c: FR(FACE_H.clone().add(V(0, -0.22, 0)), 1.75, 2, 2, 42) },
]);
function setupH(t) {
  shipBase(t);
  const lookBox = sstep(tPepper11 - 0.3, tPepper11, t), lookDown = sstep(tDough11 - 0.3, tDough11, t) * (1 - lookBox);
  const idea = t > LS(12) - 0.1;
  poseAt(hanson, HANS_TABLE, 0, { lean: 0.08, nod: 0.25 * lookDown + 0.2 * lookBox - (idea ? 0.1 : 0), turn: 0.45 * lookBox * (idea ? 0 : 1) }, { lh: TL3(-0.4, 0.95, -0.14), rh: idea ? TL3(0.25, 1.75, -0.3) : TL3(0.3, 0.95, -0.12) });
  hanson.setFace(idea ? { eyes: "wide", mouth: talking(t, LS(12), LE(12)) || "grin", brow: 0.7 } : { eyes: "dot", mouth: "flat", brow: -0.3 }, idea ? { x: 0, y: 0 } : { x: 0.8 * lookBox, y: lookDown + lookBox * 0.6 });
  if (t > tPepper11 - 0.05 && t < LS(12) + 0.3) { glint.visible = true; glint.position.copy(PB_REST).add(V(0.03, 0.17, 0.04)); const g = Math.sin(PI * clamp((t - tPepper11 + 0.05) / 0.5)); glint.scale.setScalar(0.05 + 0.3 * g); glint.material.rotation = t * 3; }
  return { ...SC(rigH(t)), mood: "galley", center: TABLE, shadow: 4 };
}
// ================================================================== I: press the lid, pop the centre; I2: oil through the hole
const rigI = makeRig([
  { t: C_H, c: FR(TL3(-0.05, 1.42, -0.2), 2.4, 22, 18, 42) },
  { t: tPress + 0.25, c: FR(TL3(-0.05, 1.4, -0.2), 2.15, 18, 18, 42) },
  { t: C_H2, c: FR(TL3(-0.05, 1.4, -0.2), 2.0, 15, 16, 42) },
]);
function setupI(t) {
  shipBase(t);
  const rh = punch(t, C_H - 0.1, tPress + 0.25, tPops);
  hansonAtTable(t, rh, t > tPops ? { eyes: "happy", mouth: "grin", brow: 0.5 } : { eyes: "dot", mouth: "flat", brow: -0.3 });
  if (t > tPress + 0.2) burst(crumbs, t, tPress + 0.25, TL3(-0.05, TY + 0.05, 0.03), { life: 0.6, spread: 0.3, rise: 0.2, size: 0.05, op: 0.9, gravity: 0.6 });
  return { ...SC(rigI(t)), mood: "galley", center: TABLE, shadow: 4 };
}
const rigI2 = makeRig([
  { t: C_H2, c: cam(V(-0.62, 1.38, -2.12), V(-1.0, OILY, -2.6), 44) },
  { t: C_I, c: cam(V(-0.72, 1.28, -2.25), V(-1.0, OILY, -2.6), 38) },
]);
function setupI2(t) {
  shipBase(t);
  potCakes.forEach((m) => (m.visible = false));
  const g = sstep(LS(14) - 0.2, C_I + 0.4, t);
  potRings.forEach((m, i) => { m.visible = true; setDough(m.material, g); m.position.y = 0.225 + 0.006 * Math.sin(t * 6 + i); });
  bubbles.forEach((b, i) => { const s = POT_SLOTS[i % 4]; const u = (t * 2.2 + b.userData.p) % 1; const a = b.userData.a + t; const r = i < 16 ? 0.012 : 0.095; b.position.set(s[0] + Math.cos(a) * r, 0.215 + (i < 16 ? 0.02 * u : 0), s[1] + Math.sin(a) * r); b.scale.setScalar((Math.sin(PI * u) + 0.001) * (i < 16 ? 1.2 : 0.8)); });
  fryPose(t, { eyes: "happy", mouth: "grin" });
  potLight.intensity = 0.7;
  burst(steam, t, ((t * 1.4) | 0) / 1.4, POT.clone().add(V(0, 0.3, 0)), { life: 1.0, spread: 0.15, rise: 0.6, size: 0.22, op: 0.25 });
  return { ...SC(rigI2(t)), mood: "galley", center: V(-0.8, 0, -2.4), shadow: 4 };
}
// ================================================================== J: crispy, golden, fluffy - the crew wipes out the batch
const rigJ = makeRig([
  { t: C_I, c: FR(ML3(-0.75, 1.5, 0.0), 2.3, 42, 4, 42) },
  { t: tCrispy + 0.6, c: FR(ML3(-0.75, 1.5, 0.0), 2.1, 40, 4, 42) },
  { t: LS(16) - 0.05, c: FR(ML3(0, 1.2, -0.3), 4.5, -24, 15, 46) },
  { t: C_J, c: FR(ML3(0, 1.2, -0.3), 4.1, -20, 14, 46) },
]);
function setupJ(t) {
  shipBase(t);
  messCakes.forEach((m) => (m.visible = false));
  const left = t < LS(16) ? 7 : Math.max(0, 7 - Math.floor(((t - tWipes + 0.05) / (tMinutes - tWipes + 0.05)) * 7));
  messRings.forEach((m, i) => (m.visible = i < left));
  const bite = t > tCrispy - 0.08;
  const mouthP = SALT_SEAT.clone().add(V(0.33, 1.6, 0.0));
  const toM = t < LS(16) ? sstep(C_I, tCrispy - 0.1, t) : 0.2 + 0.2 * Math.sin(t * 14);
  const hp = vl(ML3(-0.55, 0.95, 0.12), mouthP.clone().add(V(0.12, -0.05, 0.02)), toM);
  poseAt(salt, SALT_SEAT, PI / 2, { ...SIT }, { rh: hp, lh: ML3(-0.6, 0.82, -0.12) });
  face(salt, t, 0.1, bite ? { eyes: "happy", mouth: t < LS(16) ? (talking(t, tCrispy, LE(15)) ? "talkA" : "grin") : "grin", blush: true } : { eyes: "dot", mouth: "o" });
  heldRing.visible = true; heldRing.position.copy(hp).add(V(0.03, 0.04, 0)); heldRing.rotation.set(0, PI / 2, 0);
  if (bite) burst(crumbs, t, tCrispy, mouthP.clone().add(V(0.14, -0.05, 0)), { life: 0.7, spread: 0.25, rise: 0.1, size: 0.04, op: 0.95, gravity: 0.8 });
  const grab = t > LS(16) ? Math.sin(t * 12) : 0;
  poseAt(mate, ML3(0.95, 0, 0), -PI / 2, { ...SIT }, { lh: ML3(0.6, 0.85, 0.12), rh: ML3(0.35 - 0.2 * Math.max(0, grab), 0.85 + 0.15 * Math.abs(grab), -0.02) });
  poseAt(bosun, ML3(0, 0, -0.72), 0, { ...SIT, lean: 0.12 }, { lh: ML3(-0.15, 0.85 + 0.12 * Math.abs(Math.sin(t * 10 + 1)), -0.25 + 0.15 * Math.max(0, -grab)), rh: ML3(0.18, 0.84, -0.3) });
  face(mate, t, 0.5, { eyes: "happy", mouth: "grin" }); face(bosun, t, 0.9, { eyes: "happy", mouth: "grin" });
  // Hanson proud behind them, at the galley
  poseAt(hanson, V(-0.1, 0, -1.5), 0.2, { lh: [-0.3, 0.86, 0.04], rh: [0.3, 0.86, 0.04], lpole: [-1, 0.2, -0.2], rpole: [1, 0.2, -0.2] });
  face(hanson, t, 0.2, { eyes: "happy", mouth: "grin", blush: true });
  return { ...SC(rigJ(t)), mood: "galley", center: MESS, shadow: 6 };
}
// ================================================================== K: the diagram
const DGL = (x, y, z) => DG.clone().add(V(x, y, z));
const rigK = makeRig([
  { t: C_J - 0.2, c: cam(DGL(0, 2.2, 8.4), DGL(0, 1.35, 0), 50) },
  { t: tSecret + 0.3, c: cam(DGL(0, 2.1, 7.6), DGL(0, 1.3, 0), 50) },
  { t: tOutside17, c: cam(DGL(-1.45, 1.55, 4.4), DGL(-1.45, 0.75, 0), 50) },
  { t: tLast + 0.3, c: cam(DGL(-1.4, 1.45, 4.0), DGL(-1.45, 0.75, 0), 50) },
  { t: tNo19 + 0.15, c: cam(DGL(1.5, 1.55, 5.1), DGL(1.55, 0.5, 0), 50) },
  { t: C_K, c: cam(DGL(1.5, 1.5, 4.7), DGL(1.55, 0.5, 0), 50) },
]);
function showLabel(b, t, t0, pos, s = 1) { const k = popIn(t, t0); b.visible = k > 0.01; b.position.copy(pos); b.scale.setScalar(Math.max(0.001, k * s)); }
function setupK(t) {
  diagBubbles(t);
  const uc = 0.62 * easeOut(sstep(tOutside17 - 0.3, tLast, t));
  setCross(cakeTex, uc);
  const ur = easeOut(sstep(tNo19 - 0.2, tNothing + 0.2, t));
  setCross(ringTex, ur);
  arrowsAt(cakeArrows, () => CAKE_C.clone().add(V(0, 0, 0.06)), 1.9, 1.02, sstep(tOutside17 - 0.4, tOutside17 + 0.5, t), t > tOutside17 - 0.4 && t < tNo19 + 0.3, 0.7);
  arrowsAt(ringArrows, (A) => RING_C.clone().add(V(A.side * 0.8, 0, 0.06)), 1.0, 0.44, sstep(tNo19 - 0.3, tNo19 + 0.4, t), t > tNo19 - 0.3);
  ringArrows.forEach((A) => A.g.scale.multiplyScalar(0.7));
  diagLabels.forEach((b) => (b.visible = false));
  if (t < tOutside17) showLabel(L_SECRET, t, tSecret - 0.05, V(0, 2.75, 0.3), 1);
  if (t >= tOutside17 - 0.2 && t < tFar - 0.1) showLabel(L_OUT, t, tOutside17 - 0.15, V(-1.45, 2.0, 0.4), 0.68);
  if (t >= tFar - 0.1 && t < tNo19 - 0.2) showLabel(L_FAR, t, tFar - 0.1, V(-1.45, 2.0, 0.4), 0.68);
  if (t >= tNothing - 0.2) showLabel(L_NONE, t, tNothing - 0.1, V(1.55, 1.7, 0.4), 0.72);
  showLabel(L_CAKE, t, C_J, V(-1.45, 0.12, 1.15), 0.7); showLabel(L_RING, t, C_J, V(1.55, 0.12, 1.15), 0.7);
  // pale centre pulses on "cooks last"
  return { ...rigK(t), mood: "diag", center: DG, shadow: 8 };
}
// ================================================================== L: Hanson the sea captain
const WHEEL = V(0, 0, 10.3);
const rigL = makeRig([
  { t: C_K - 0.3, c: FR(V(0, 1.75, 10.6), 3.4, 160, 4, 44) },
  { t: C_L, c: FR(V(0, 1.85, 10.6), 2.6, 170, 6, 42) },
]);
function setupL(t) {
  shipBase(t);
  potCakes.forEach((m) => (m.visible = false));
  const sal = sstep(tCaptain - 0.2, tCaptain + 0.15, t);
  const hl = V(-0.3, 1.25 + 0.42, 10.25), hr = vl(V(0.3, 1.25 + 0.42, 10.25), V(0.2, 2.15, 10.55), sal);
  poseAt(captain, V(0, 0, 10.95), PI, { lean: -0.03 }, { lh: hl, rh: hr });
  face(captain, t, 0.4, { eyes: sal > 0.5 ? "happy" : "dot", mouth: "grin", brow: 0.3 });
  wheel.rotation.z = 0.25 * Math.sin(t * 0.8);
  return { ...SC(rigL(t)), mood: "sunset", center: WHEEL, shadow: 8 };
}
// ================================================================== M: back to the shop (loops to the start)
const rigM = makeRig([
  { t: C_L - 0.2, c: cam(SPL(1.35, 1.65, 2.2), SPL(0.55, 1.45, -0.9), 48) },
  { t: tDn21, c: cam(SPL(1.0, 1.8, 1.55), SPL(0.5, 1.75, -0.6), 44) },
  { t: tMiddle, c: cam(SPL(0.7, 1.95, 1.45), SPL(0.48, 1.85, -0.45), 40) },
  { t: DUR, c: cam(SPL(0.66, 1.95, 1.25), SPL(0.48, 1.86, -0.45), 40) },
]);
function setupM(t) {
  shopBase(t);
  const CUST = V(0.5, 0, -0.45);
  const turn = easeIO(sstep(tPay + 0.25, tDn21 + 0.25, t));
  const ry = lerp(PI * 0.82, 0.1, turn);
  const pay = sstep(tPay - 0.35, tPay - 0.05, t) * (1 - sstep(tPay + 0.2, tPay + 0.4, t));
  const eye = sstep(tDn21 + 0.1, tMiddle - 0.1, t);
  const eyeP = V(0.43, 1.93, 0.0);
  const holdP = vl(V(0.72, 1.2, -0.2), eyeP, eye);
  const rest = CUST.clone().add(V(0.12, 1.0, -0.25));
  const rh = vl(rest, V(0.55, 1.12, -0.92), pay);
  poseAt(customer, CUST, ry, { nod: -0.05 * eye }, turn > 0.5 ? { lh: holdP, rh: CUST.clone().add(V(0.27, 0.9, 0.05)) } : { lh: CUST.clone().add(V(-0.05, 1.05, -0.28)), rh });
  customer.setFace({ eyes: t > tMiddle ? "wink" : "happy", mouth: "grin", blush: eye > 0.5 });
  poseAt(clerk, V(0.75, 0, -1.95), 0.1, {}, { rh: V(0.75, 1.2 + 0.05 * Math.sin(t * 3), -1.5), lh: V(0.4, 1.05, -1.6) });
  face(clerk, t, 0.8, { eyes: "happy", mouth: "smile" });
  handDonut.visible = true;
  if (turn > 0.5) { handDonut.position.copy(holdP).add(V(0.0, 0.0, 0.06 * eye)); handDonut.rotation.set(PI / 2 * eye, 0, 0); }
  else { handDonut.position.copy(customer.handWorld("l")).sub(SP).add(V(0, 0.04, 0)); handDonut.rotation.set(0, 0, 0); }
  coins.forEach((c, i) => { c.visible = t > tPay - 0.35; const land = t > tPay + 0.05; c.position.copy(land ? V(0.55 + i * 0.07, 1.065 + i * 0.008, -0.95) : customer.handWorld("r").sub(SP).add(V(i * 0.02, 0.03, 0))); });
  return { ...rigM(t), mood: "shop", center: SP, shadow: 6 };
}

// ================================================================== segments + frame loop
const allSets = [ship, sea, diag, shop];
installFrames({
  segments: [
    { t0: 0, t1: C_A, show: [ship, sea], setup: setupA, push: 0.04 },
    { t0: C_A, t1: C_B + 0.15, show: [shop], setup: setupB, push: 0.06 },
    { t0: C_B - 0.25, t1: C_C0, show: [ship, sea], setup: setupC, flash: 0.45, push: 0.03 },
    { t0: C_C0, t1: C_C, show: [ship, sea], setup: setupC, push: 0.04 },
    { t0: C_C, t1: C_D, show: [ship, sea], setup: setupD },
    { t0: C_D, t1: C_E, show: [ship, sea], setup: setupE },
    { t0: C_E, t1: C_E2, show: [ship, sea], setup: setupF },
    { t0: C_E2, t1: C_F, show: [ship, sea], setup: setupF2, push: 0.08 },
    { t0: C_F, t1: C_G, show: [ship, sea], setup: setupG },
    { t0: C_G, t1: C_H, show: [ship, sea], setup: setupH, push: 0.04 },
    { t0: C_H, t1: C_H2, show: [ship, sea], setup: setupI },
    { t0: C_H2, t1: C_I, show: [ship, sea], setup: setupI2 },
    { t0: C_I, t1: C_J + 0.2, show: [ship, sea], setup: setupJ },
    { t0: C_J - 0.2, t1: C_K + 0.15, show: [diag], setup: setupK, flash: 0.35, push: 0.03 },
    { t0: C_K - 0.25, t1: C_L + 0.15, show: [ship, sea], setup: setupL, flash: 0.3 },
    { t0: C_L - 0.2, t1: DUR + 1, show: [shop], setup: setupM, flash: 0.2, push: 0.03 },
  ],
  allSets, flash: true,
  warm: [0.5, 4, 7, 13, 30, 45, 51, 54],
});
