// "Why Matches Exist" Short.
// Places: John Walker's 1826 chemist's shop (counter, shelves of jars, stone hearth + fireplace), a modern
// night camp (rubbing two sticks), a diagram stage (friction -> heat -> chemicals ignite) and a street of
// copycat match sellers. Cold open on the hearth flare; the ending returns to the hearth so it loops.
import {
  THREE, W, H, TL, DUR, clamp, lerp, sstep, easeIO, easeOut, easeIn, V, vl, mulberry, popIn, wt, LS, LE,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS, moodMix,
  makeStick, blinkAt, talking, signText, makeBoard, redrawBoard, glowSprite, makePuffs, burst, hidePool,
  blendPose, P, walkPose, cam, makeRig, installFrames,
} from "../lib/core.js";

const rnd2 = mulberry(1826);
const RR = (a, b) => a + (b - a) * rnd2();
const PI = Math.PI;

// ================================================================== moods
Object.assign(MOODS, {
  shop: { top: 0xffe2b8, bot: 0xffcf98, sun: 0xffe0b0, sunI: 1.9, sunDir: [7, 9, 6], hemiS: 0xfff0dc, hemiG: 0x8a6440, hemiI: 1.05, fog: 0x3a2818, fogN: 25, fogF: 70, exp: 1.02, sunSky: [0.6, 0.4, 1], stars: 0 },
  hearthLit: { top: 0xffe2b8, bot: 0xffcf98, sun: 0xffd0a0, sunI: 1.5, sunDir: [7, 9, 6], hemiS: 0xffe4c4, hemiG: 0x7a5434, hemiI: 0.9, fog: 0x3a2818, fogN: 25, fogF: 70, exp: 1.04, sunSky: [0.6, 0.4, 1], stars: 0 },
  camp: { top: 0x0a1230, bot: 0x22305a, sun: 0x9fb4ff, sunI: 0.9, sunDir: [6, 12, 8], hemiS: 0x6a7ac0, hemiG: 0x1a1a24, hemiI: 0.75, fog: 0x141c38, fogN: 14, fogF: 60, exp: 1.25, sunSky: [0.3, 0.5, -1], stars: 0.9 },
  diag: { top: 0x10203e, bot: 0x1c3460, sun: 0xfff0d8, sunI: 2.0, sunDir: [4, 10, 8], hemiS: 0xa8c0ff, hemiG: 0x1a2440, hemiI: 1.0, fog: 0x14264a, fogN: 30, fogF: 90, exp: 1.05, sunSky: [0, 0.8, -1], stars: 0 },
  street: { top: 0x6aa8e0, bot: 0xffe0b8, sun: 0xffe6c0, sunI: 2.5, sunDir: [-8, 13, 9], hemiS: 0xd0e4ff, hemiG: 0x7a6448, hemiI: 1.0, fog: 0xe8d8c0, fogN: 30, fogF: 120, exp: 1.0, sunSky: [-0.5, 0.3, -1], stars: 0 },
});

// ================================================================== textures + materials
const T = {};
T.floor = canvasTex(512, 512, (g, w, h) => {
  for (let x = 0; x < w; x += 64) { g.fillStyle = ["#7a5230", "#6e4828", "#83592f", "#694424"][(x / 64) % 4]; g.fillRect(x, 0, 64, h); g.fillStyle = "rgba(30,15,5,0.6)"; g.fillRect(x, 0, 3, h); }
  speckle(g, w, h, 400, ["#4a2e16", "#a07040"], 2, 9, 0.2);
}, [4, 4]);
T.plaster = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#d8c49c"; g.fillRect(0, 0, w, h); speckle(g, w, h, 500, ["#c4ae84", "#e6d6b2", "#b89c70"], 4, 22, 0.25); }, [3, 2]);
T.stone = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = "#8a8378"; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 64) for (let x = (y / 64) % 2 ? -48 : 0; x < w; x += 96) { g.fillStyle = ["#9a9284", "#857e72", "#a39a8a", "#7c7468"][((x + y) / 32 | 0) % 4]; g.fillRect(x + 3, y + 3, 90, 58); }
  speckle(g, w, h, 300, ["#6a645a", "#b0a898"], 2, 7, 0.3);
}, [2, 1]);
T.slab = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#9a9488"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(50,45,40,0.6)"; g.lineWidth = 4; g.strokeRect(2, 2, w / 2 - 2, h - 4); g.strokeRect(w / 2, 2, w / 2 - 2, h - 4); speckle(g, w, h, 260, ["#6e685e", "#bab2a2"], 2, 6, 0.35); });
T.cobble = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#6a6258"; g.fillRect(0, 0, w, h);
  const r = mulberry(5); for (let i = 0; i < 260; i++) { g.fillStyle = ["#8a8276", "#7a7266", "#968c7e", "#70685c"][i % 4]; g.beginPath(); g.ellipse(r() * w, r() * h, 14 + r() * 8, 10 + r() * 6, r() * 3, 0, 7); g.fill(); }
}, [8, 8]);
T.facade = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#b8a080"; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) { g.fillStyle = "rgba(90,60,40,0.18)"; g.fillRect(0, y, w, 2); }
  for (let fy = 0; fy < 3; fy++) for (let fx = 0; fx < 3; fx++) { const x = 40 + fx * 160, y = 40 + fy * 160; g.fillStyle = "#3a4a5a"; g.fillRect(x, y, 90, 110); g.strokeStyle = "#f2ead8"; g.lineWidth = 8; g.strokeRect(x, y, 90, 110); g.beginPath(); g.moveTo(x + 45, y); g.lineTo(x + 45, y + 110); g.moveTo(x, y + 55); g.lineTo(x + 90, y + 55); g.stroke(); }
});
T.grid = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#16294c"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(120,170,255,0.35)"; g.lineWidth = 2; for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); } }, [12, 12]);
T.sand = canvasTex(256, 128, (g, w, h) => { g.fillStyle = "#b8925a"; g.fillRect(0, 0, w, h); speckle(g, w, h, 1400, ["#7a5a30", "#e0c08a", "#5a4020"], 1, 3, 0.7); });
T.grass = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#1e3a24"; g.fillRect(0, 0, w, h); speckle(g, w, h, 900, ["#2a4a2e", "#14281a", "#36583a"], 2, 10, 0.5); }, [10, 10]);

const MAT = {
  floor: new THREE.MeshStandardMaterial({ map: T.floor, roughness: 0.85 }),
  plaster: new THREE.MeshStandardMaterial({ map: T.plaster, roughness: 0.95 }),
  stone: new THREE.MeshStandardMaterial({ map: T.stone, roughness: 0.9 }),
  slab: new THREE.MeshStandardMaterial({ map: T.slab, roughness: 0.85 }),
  wood: new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xc08a58, roughness: 0.7 }),
  darkWood: new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0x5a3820, roughness: 0.7 }),
  stick: M.std(0xe8cf98, { roughness: 0.8 }),
  blob: M.std(0x5a4a40, { roughness: 0.95 }),
  brass: M.std(0xc9a14a, { roughness: 0.3, metalness: 0.8 }),
  iron: M.std(0x2b2d31, { roughness: 0.5, metalness: 0.55 }),
  paper: M.std(0xf2ead2, { roughness: 0.9 }),
  sand: new THREE.MeshStandardMaterial({ map: T.sand, roughness: 1 }),
  paste: M.std(0x6a5a50, { roughness: 0.6 }),
  burnt: M.std(0x1a1614, { roughness: 0.9 }),
};

// ================================================================== flames + particles
const FLAME_CORE = new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.95, depthWrite: false });
const FLAME_OUT = new THREE.MeshBasicMaterial({ color: 0xff8a20, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending });
function makeFlame(parent) {
  const g = new THREE.Group();
  const o = mesh(new THREE.SphereGeometry(0.05, 14, 10), FLAME_OUT, false, false); o.scale.set(1, 2.1, 1); o.position.y = 0.07; g.add(o);
  const c = mesh(new THREE.SphereGeometry(0.03, 12, 8), FLAME_CORE, false, false); c.scale.set(1, 1.8, 1); c.position.y = 0.045; g.add(c);
  const s = glowSprite(0xffa040, 0.5, TEX.glowWarm, g); s.position.y = 0.06;
  g.userData = { o, c, s }; g.visible = false; parent.add(g); return g;
}
function flameAt(f, t, size, seed = 0) {
  f.visible = size > 0.01; if (!f.visible) return;
  const k = 1 + 0.12 * Math.sin(t * 23 + seed) + 0.08 * Math.sin(t * 37 + seed * 2);
  f.scale.set(size, size * k, size); f.rotation.z = 0.08 * Math.sin(t * 11 + seed);
  f.userData.s.material.opacity = 0.75;
}
const sparks = makePuffs(18, TEX.glowWarm, 0xffd070, THREE.AdditiveBlending);
const smoke = makePuffs(10, TEX.smoke, 0x8a8480);

// ================================================================== the shop (origin)
const shop = new THREE.Group(); scene.add(shop);
const own = (ch, parent) => { scene.remove(ch.root); parent.add(ch.root); return ch; };
const adopt = (pool, parent) => pool.forEach((p) => { scene.remove(p.s); parent.add(p.s); });
{
  const fl = mesh(new THREE.PlaneGeometry(9, 9), MAT.floor, false, true); fl.rotation.x = -PI / 2; shop.add(fl);
  const back = mesh(new THREE.PlaneGeometry(9, 4), MAT.plaster, false, true); back.position.set(0, 2, -3.2); shop.add(back);
  const left = mesh(new THREE.PlaneGeometry(9, 4), MAT.plaster, false, true); left.position.set(-3.6, 2, 0); left.rotation.y = PI / 2; shop.add(left);
  const right = mesh(new THREE.PlaneGeometry(9, 4), MAT.plaster, false, true); right.position.set(3.6, 2, 0); right.rotation.y = -PI / 2; shop.add(right);
  const ceil = mesh(new THREE.PlaneGeometry(9, 9), M.std(0x6a4a2e), false, false); ceil.rotation.x = PI / 2; ceil.position.y = 3.6; shop.add(ceil);
  for (let k = -3; k <= 3; k++) box(0.18, 0.18, 9, MAT.darkWood, k * 1.2, 3.5, 0, shop);
  box(9, 0.25, 0.05, MAT.darkWood, 0, 0.12, -3.17, shop);
}
// shelves of jars on the back wall
const JAR_COLS = [0x3a7a5a, 0xb84a2a, 0x2a4a8a, 0xd8b04a, 0x7a3a6a, 0xe8e0c8, 0x5a8a3a, 0xa86a2a];
for (let row = 0; row < 4; row++) {
  const y = 1.25 + row * 0.5;
  box(4.6, 0.05, 0.36, MAT.darkWood, 0.2, y, -3.0, shop);
  for (let k = 0; k < 13; k++) {
    const h = RR(0.18, 0.32), r = RR(0.06, 0.09), x = -1.9 + k * 0.35 + RR(-0.03, 0.03);
    const jar = mesh(new THREE.CylinderGeometry(r, r, h, 14), new THREE.MeshStandardMaterial({ color: JAR_COLS[(k + row * 3) % 8], roughness: 0.15, metalness: 0.05, transparent: true, opacity: 0.85 }));
    jar.position.set(x, y + 0.025 + h / 2, -2.98); shop.add(jar);
    cyl(r * 0.7, r * 0.7, 0.05, k % 2 ? MAT.darkWood : MAT.brass, x, y + 0.05 + h, -2.98, shop, 10);
    const lab = box(r * 1.2, h * 0.35, 0.005, MAT.paper, x, y + 0.025 + h * 0.5, -2.98 + r + 0.002, shop); lab.castShadow = false;
  }
}
const sign = makeBoard(3.2, 0.55, (g, w, h) => { g.fillStyle = "#1e3a2a"; g.fillRect(0, 0, w, h); signText(g, "JOHN WALKER · CHEMIST", w / 2, h / 2 + 4, h * 0.46, "#e8c86a", "#0a1a10", "700", 0.08); }, { frameMat: MAT.brass, glow: 0.35, parent: shop });
sign.position.set(0.2, 3.25, -3.12);
const calendar = makeBoard(0.5, 0.62, (g, w, h) => { g.fillStyle = "#f4ecd4"; g.fillRect(0, 0, w, h); g.fillStyle = "#9a2a1a"; g.fillRect(0, 0, w, h * 0.28); signText(g, "APRIL", w / 2, h * 0.14, h * 0.15, "#fff", null); signText(g, "1826", w / 2, h * 0.6, h * 0.32, "#2a1a10", null); }, { frame: false, glow: 0.3, parent: shop });
calendar.position.set(2.7, 2.0, -3.17);
// window + door on the right wall
const winGlow = mesh(new THREE.PlaneGeometry(1.4, 1.5), new THREE.MeshBasicMaterial({ color: 0xfff0d0 }), false, false); winGlow.position.set(3.58, 1.9, -1.0); winGlow.rotation.y = -PI / 2; shop.add(winGlow);
for (const dz of [-0.7, 0, 0.7]) box(0.06, 1.6, 0.06, MAT.darkWood, 3.56, 1.9, -1.0 + dz, shop);
for (const dy of [-0.75, 0, 0.75]) box(0.06, 0.06, 1.5, MAT.darkWood, 3.56, 1.9 + dy, -1.0, shop);
const door = box(0.08, 2.3, 1.1, MAT.darkWood, 3.56, 1.15, 1.6, shop);
const doorBell = cyl(0.06, 0.08, 0.1, MAT.brass, 3.45, 2.4, 1.1, shop, 12);
const sunBeam = new THREE.SpotLight(0xffe4b8, 30, 12, 0.55, 0.6, 1.2); sunBeam.position.set(5, 3.4, -1); sunBeam.target.position.set(0, 0, -1.2); sunBeam.castShadow = false; shop.add(sunBeam, sunBeam.target);
// counter with the chemist's tools
const CZ = -1.65;
{
  const c = box(3.4, 1.0, 0.75, MAT.wood, 0.4, 0.5, CZ, shop); withOutline(c, 0.008);
  box(3.5, 0.06, 0.85, MAT.darkWood, 0.4, 1.03, CZ, shop);
  for (let k = 0; k < 6; k++) box(0.5, 0.7, 0.02, MAT.darkWood, -0.9 + k * 0.55, 0.5, CZ + 0.38, shop);
}
const CT = 1.06; // counter top
const mortar = new THREE.Group(); mortar.position.set(-0.85, CT, CZ - 0.1); shop.add(mortar);
{ const m = mesh(new THREE.CylinderGeometry(0.13, 0.09, 0.14, 18, 1, true), M.std(0xe8e4dc, { side: THREE.DoubleSide })); m.position.y = 0.07; mortar.add(m); cyl(0.09, 0.09, 0.02, M.std(0xe8e4dc), 0, 0.01, 0, mortar, 18); const p = cyl(0.02, 0.03, 0.22, M.std(0xe8e4dc), 0.04, 0.16, 0, mortar, 10); p.rotation.z = -0.4; }
const scales = new THREE.Group(); scales.position.set(1.65, CT, CZ - 0.15); shop.add(scales);
{ cyl(0.012, 0.012, 0.45, MAT.brass, 0, 0.22, 0, scales, 8); const beam = box(0.5, 0.015, 0.015, MAT.brass, 0, 0.44, 0, scales); for (const s of [-1, 1]) { const pan = cyl(0.09, 0.06, 0.02, MAT.brass, s * 0.24, 0.26, 0, scales, 14); } cyl(0.08, 0.1, 0.03, MAT.darkWood, 0, 0.015, 0, scales, 14); }
const BOWL = V(0.05, CT, CZ - 0.05);
const bowl = new THREE.Group(); bowl.position.copy(BOWL); shop.add(bowl);
{ const b = mesh(new THREE.SphereGeometry(0.16, 22, 12, 0, PI * 2, PI / 2, PI / 2), M.std(0x8a5a3a, { side: THREE.DoubleSide, roughness: 0.5 })); b.position.y = 0.14; bowl.add(b); const paste = mesh(new THREE.CircleGeometry(0.14, 22), MAT.paste); paste.rotation.x = -PI / 2; paste.position.y = 0.1; bowl.add(paste); }
const cupSticks = new THREE.Group(); cupSticks.position.set(0.5, CT, CZ - 0.18); shop.add(cupSticks);
{ cyl(0.06, 0.05, 0.14, M.std(0xd8d0c0), 0, 0.07, 0, cupSticks, 14); for (let k = 0; k < 7; k++) { const s = cyl(0.006, 0.006, 0.3, MAT.stick, RR(-0.03, 0.03), 0.2, RR(-0.03, 0.03), cupSticks, 6); s.rotation.set(RR(-0.25, 0.25), 0, RR(-0.25, 0.25)); } }
const sandSheet = box(0.32, 0.006, 0.22, MAT.sand, 1.05, CT + 0.003, CZ + 0.15, shop);
// "Friction Lights" boxes
function boxLabelDraw(g, w, h) { g.fillStyle = "#e8d8a8"; g.fillRect(0, 0, w, h); g.strokeStyle = "#7a1a10"; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16); signText(g, "FRICTION", w / 2, h * 0.38, h * 0.26, "#7a1a10", null); signText(g, "LIGHTS", w / 2, h * 0.68, h * 0.26, "#7a1a10", null); }
const lightBoxes = [];
for (let k = 0; k < 6; k++) { const g = new THREE.Group(); const b = box(0.18, 0.06, 0.12, M.std(0xc8a870), 0, 0.03, 0, g); const lb = makeBoard(0.17, 0.11, boxLabelDraw, { frame: false, glow: 0.2, parent: g }); lb.rotation.x = -PI / 2; lb.position.y = 0.062 - 0.032; g.position.set(-0.55 + (k % 3) * 0.2, CT + Math.floor(k / 3) * 0.065, CZ + 0.17); shop.add(g); lightBoxes.push(g); }
// patent paper (the twist)
const patent = makeBoard(0.42, 0.56, (g, w, h) => { g.fillStyle = "#f4ecd4"; g.fillRect(0, 0, w, h); signText(g, "PATENT", w / 2, h * 0.14, h * 0.11, "#2a1a10", null); g.fillStyle = "rgba(60,40,20,0.5)"; for (let k = 0; k < 9; k++) g.fillRect(w * 0.12, h * (0.28 + k * 0.06), w * (0.76 - (k % 3) * 0.1), 5); g.strokeStyle = "#2a1a10"; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.15, h * 0.9); g.lineTo(w * 0.6, h * 0.9); g.stroke(); signText(g, "SIGN HERE", w * 0.38, h * 0.85, h * 0.04, "#6a4a2a", null, "600"); }, { frame: false, glow: 0.3, parent: shop });
patent.rotation.x = -PI / 2;
const quill = new THREE.Group(); { const q = cyl(0.004, 0.008, 0.3, M.std(0xf4f4f0), 0, 0.15, 0, quill, 6); const v = mesh(new THREE.PlaneGeometry(0.05, 0.22), M.std(0xf4f4f0, { side: THREE.DoubleSide })); v.position.y = 0.19; quill.add(v); } shop.add(quill);
// the fireplace + stone hearth on the left wall
const FP = V(-3.45, 0, -0.4);
const fire = new THREE.Group(); fire.position.copy(FP); shop.add(fire);
{
  box(0.5, 2.6, 2.0, MAT.stone, -0.1, 1.3, 0, fire);
  const hole = box(0.3, 0.9, 1.0, M.std(0x120c08), 0.12, 0.6, 0, fire);
  box(0.4, 0.12, 2.3, MAT.darkWood, 0.15, 1.6, 0, fire); // mantel
  box(0.6, 0.1, 1.2, M.std(0x3a3632), 0.15, 0.06, 0, fire); // inner floor
  for (let k = 0; k < 3; k++) { const l = cyl(0.06, 0.06, 0.6, MAT.darkWood, 0.15, 0.17 + (k === 2 ? 0.1 : 0), (k - 1) * 0.14, fire, 8); l.rotation.x = PI / 2; l.rotation.z = k === 2 ? 0.4 : 0; }
}
const HEARTH = V(-2.95, 0.09, -0.4); // top surface of the stone slab
{ const hs = box(0.95, 0.09, 1.9, MAT.slab, -2.98, 0.045, -0.4, shop); withOutline(hs, 0.006); }
const hearthFire = makeFlame(fire); hearthFire.position.set(0.15, 0.25, 0);
const hearthLight = new THREE.PointLight(0xff9a40, 0, 5, 1.5); hearthLight.position.set(0.6, 0.6, 0); fire.add(hearthLight);
// mantel clock (five minutes of striking)
function clockDraw(g, w, h, st) {
  g.fillStyle = "#f4ecd4"; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 6, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = "#2a1a10"; g.stroke();
  for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; g.fillStyle = "#2a1a10"; g.beginPath(); g.arc(w / 2 + Math.sin(a) * w * 0.38, h / 2 - Math.cos(a) * w * 0.38, 7, 0, 7); g.fill(); }
  const m = st || 0; const am = m / 60 * PI * 2, ah = (10 + m / 60) / 12 * PI * 2;
  g.lineCap = "round"; g.lineWidth = 12; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.sin(ah) * w * 0.22, h / 2 - Math.cos(ah) * w * 0.22); g.stroke();
  g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.sin(am) * w * 0.34, h / 2 - Math.cos(am) * w * 0.34); g.stroke();
}
const clock = makeBoard(0.42, 0.42, clockDraw, { frameMat: MAT.darkWood, glow: 0.25, parent: shop, state: 0 });
clock.position.set(-3.2, 1.95, -0.4); clock.rotation.y = PI / 2;
const candle = new THREE.Group(); { cyl(0.03, 0.03, 0.16, M.std(0xf4ecd8), 0, 0.08, 0, candle, 10); cyl(0.07, 0.07, 0.015, MAT.brass, 0, 0.008, 0, candle, 14); } candle.position.set(-3.2, 1.66, 0.5); shop.add(candle);
const candleFlame = makeFlame(candle); candleFlame.position.y = 0.16;
// flint, steel and a tuft of tinder on the hearth
const flint = mesh(new THREE.DodecahedronGeometry(0.045, 0), M.std(0x8a8a90, { roughness: 0.4 })); flint.scale.set(1.2, 0.8, 1); shop.add(flint);
const steel = mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 16, PI * 1.4), MAT.iron); shop.add(steel);
const tinder = new THREE.Group(); { for (let k = 0; k < 14; k++) { const f = cyl(0.004, 0.004, 0.12, M.std(0xb08a50), RR(-0.04, 0.04), 0.02, RR(-0.04, 0.04), tinder, 4); f.rotation.set(RR(0, PI), RR(0, PI), PI / 2); } } tinder.position.copy(HEARTH).add(V(0.05, 0.02, 0.35)); shop.add(tinder);
// the stirring stick / match: stick + crusty tip (its own flame)
function makeMatch(parent, len = 0.3) {
  const g = new THREE.Group(); const s = cyl(0.007, 0.007, len, MAT.stick, 0, len / 2, 0, g, 6);
  const tip = mesh(new THREE.SphereGeometry(0.016, 10, 8), MAT.blob.clone()); tip.scale.set(1, 1.5, 1); tip.position.y = len; g.add(tip);
  const fl = makeFlame(g); fl.position.y = len + 0.01;
  g.userData = { tip, fl, len }; parent.add(g); return g;
}
const hand1 = makeMatch(shop);
const matches = []; for (let k = 0; k < 6; k++) matches.push(makeMatch(shop, 0.24));
const rack = box(0.5, 0.05, 0.08, MAT.darkWood, 0.55, CT + 0.025, CZ + 0.15, shop);
adopt(sparks, shop); adopt(smoke, shop);
// ---- characters in the shop
const walker = own(makeStick({ shirt: 0xf2ece0, vest: 0x2a5a3a, collar: true, bowtie: 0x1a1a1a, buttons: 0xd4b06a, hat: "hair", hatColor: 0x9a9a9a, shoes: 0x2a1a10, faceBase: { mustache: true, browCol: "#6a6a6a", browW: 12 } }), shop);
const lady = own(makeStick({ shirt: 0x8a4a7a, dress: 0x8a4a7a, hat: "bonnet", hatColor: 0xf0d39a, faceBase: { blush: true } }), shop);
const gent = own(makeStick({ shirt: 0x34465f, tails: true, collar: true, bowtie: 0x7a1a1a, hat: "top", hatColor: 0x2a2a2e, shoes: 0x111111, faceBase: { browCol: "#3a3a3a" } }), shop);
const boy = own(makeStick({ shirt: 0xb85a2a, hat: "cap", hatColor: 0x5a5a62, belt: 0x3a2a1a, scale: 0.85 }), shop);
const shopCast = [walker, lady, gent, boy];
const pockets = []; for (const s of [-1, 1]) { const p = box(0.1, 0.13, 0.04, M.std(0xf4f0e6), s * 0.2, 0.12, 0.12, walker.torso); p.rotation.z = s * 0.3; p.visible = false; pockets.push(p); }

// ================================================================== the camp (modern night, rubbing two sticks)
const CP = V(0, 0, 300);
const camp = new THREE.Group(); camp.position.copy(CP); scene.add(camp);
{
  const gr = mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ map: T.grass, roughness: 1 }), false, true); gr.rotation.x = -PI / 2; camp.add(gr);
  for (let k = 0; k < 26; k++) { const a = k * 2.4, r = 5 + (k % 5) * 2.2; const tr = new THREE.Group(); cyl(0.12, 0.16, 1.2, MAT.darkWood, 0, 0.6, 0, tr, 8); for (let j = 0; j < 3; j++) { const c = mesh(new THREE.ConeGeometry(1.1 - j * 0.25, 1.5, 10), M.std(0x1a3a26, { roughness: 0.9 })); c.position.y = 1.5 + j * 0.8; tr.add(c); } tr.position.set(Math.cos(a) * r, 0, -Math.abs(Math.sin(a)) * r - 2); tr.scale.setScalar(0.9 + (k % 3) * 0.3); camp.add(tr); }
  const tent = mesh(new THREE.ConeGeometry(1.3, 1.6, 4), M.std(0xd06a2a, { roughness: 0.8 })); tent.position.set(2.2, 0.8, -2.2); tent.rotation.y = 0.6; camp.add(tent);
  const log = cyl(0.18, 0.18, 1.6, MAT.darkWood, -0.6, 0.18, 0.3, camp, 12); log.rotation.z = PI / 2;
  for (let k = 0; k < 8; k++) { const st = mesh(new THREE.DodecahedronGeometry(0.12, 0), M.std(0x6a665e)); const a = k / 8 * PI * 2; st.position.set(0.8 + Math.cos(a) * 0.4, 0.06, 0.3 + Math.sin(a) * 0.4); camp.add(st); }
  for (let k = 0; k < 5; k++) { const w = cyl(0.03, 0.03, 0.5, MAT.darkWood, 0.8, 0.1, 0.3, camp, 6); w.rotation.set(PI / 2.4, k * 1.25, 0); }
  const moon = glowSprite(0xf4f0e0, 3, TEX.glowWhite, camp); moon.position.set(-6, 9, -20);
  const moonD = mesh(new THREE.CircleGeometry(0.9, 24), new THREE.MeshBasicMaterial({ color: 0xf8f4e4, fog: false }), false, false); moonD.position.set(-6, 9, -20.1); camp.add(moonD);
}
const camper = own(makeStick({ shirt: 0xe07a2a, hat: "hair", hatColor: 0x2b1d14, shoes: 0x3a3a3a }), camp);
const rubA = cyl(0.015, 0.015, 0.45, MAT.darkWood, 0, 0, 0, camp, 6), rubB = cyl(0.02, 0.02, 0.55, MAT.darkWood, 0.8, 0.04, 0.3, camp, 6); rubB.rotation.z = PI / 2;
const campSmoke = makePuffs(8, TEX.smoke, 0xb0b0b0); adopt(campSmoke, camp);
const campLight = new THREE.PointLight(0x9ab0ff, 6, 10, 1.4); campLight.position.set(1.5, 3, 2.5); camp.add(campLight);

// ================================================================== the diagram stage (friction -> heat -> ignition)
const DGP = V(-300, 0, 0);
const diag = new THREE.Group(); diag.position.copy(DGP); scene.add(diag);
{
  const fl = mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: T.grid, roughness: 0.8 }), false, true); fl.rotation.x = -PI / 2; diag.add(fl);
  const bd = mesh(new THREE.CylinderGeometry(14, 14, 20, 48, 1, true, PI * 0.6, PI * 0.8), new THREE.MeshStandardMaterial({ map: T.grid, roughness: 0.9, side: THREE.BackSide }), false, false); bd.position.set(0, 10, 6); diag.add(bd);
}
const sandBlock = new THREE.Group(); diag.add(sandBlock);
{ const b = box(2.2, 0.3, 0.8, MAT.darkWood, 0, 0.15, 0, sandBlock); withOutline(b, 0.01); const s = box(2.1, 0.02, 0.72, MAT.sand, 0, 0.31, 0, sandBlock); }
const bigMatch = new THREE.Group(); diag.add(bigMatch);
const bigTipM = M.std(0x5a4a40, { roughness: 0.9, emissive: 0xff3a00, emissiveIntensity: 0 });
{ const s = cyl(0.07, 0.07, 2.6, MAT.stick, -1.3, 0, 0, bigMatch, 12); s.rotation.z = PI / 2; withOutline(s, 0.008); const tip = mesh(new THREE.SphereGeometry(0.2, 24, 16), bigTipM); tip.scale.set(1.5, 1, 1); withOutline(tip, 0.012); bigMatch.add(tip); }
const bigFlame = makeFlame(bigMatch); bigFlame.position.set(0.05, 0.05, 0);
const heatGlow = glowSprite(0xff5020, 1.2, TEX.glowWarm, bigMatch);
const heatRings = []; for (let k = 0; k < 3; k++) { const r = mesh(new THREE.TorusGeometry(0.3, 0.02, 6, 32), new THREE.MeshBasicMaterial({ color: 0xff7a30, transparent: true, opacity: 0.6, depthWrite: false }), false, false); bigMatch.add(r); heatRings.push(r); }
const dSparks = makePuffs(18, TEX.glowWarm, 0xffd070, THREE.AdditiveBlending); adopt(dSparks, diag);
function labelBoard(text, w, col = "#ffd23f", ink = "#14213d", size = 0.5) {
  return makeBoard(w, 0.42, (g, cw, ch) => { g.fillStyle = col; g.beginPath(); g.roundRect(4, 4, cw - 8, ch - 8, 40); g.fill(); g.lineWidth = 10; g.strokeStyle = ink; g.stroke(); signText(g, text, cw / 2, ch / 2 + 4, ch * size, ink, null); }, { frame: false, glow: 0.5, transparent: true, parent: diag });
}
const L_SECRET = labelBoard("THE SECRET", 2.0, "#fff2c8", "#14213d", 0.6);
const L_FRIC = labelBoard("FRICTION = HEAT", 2.4, "#ffb347");
const L_CHEM = labelBoard("HEAT LIGHTS THE TIP", 2.6, "#ff8a5a");
const L_TIP = labelBoard("CHEMICAL TIP", 1.6, "#f4ecd0", "#14213d", 0.48);
const diagLabels = [L_SECRET, L_FRIC, L_CHEM, L_TIP];

// ================================================================== the street of copycats
const STP = V(300, 0, 0);
const street = new THREE.Group(); street.position.copy(STP); scene.add(street);
{
  const gr = mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: T.cobble, roughness: 0.9 }), false, true); gr.rotation.x = -PI / 2; street.add(gr);
  const fm = new THREE.MeshStandardMaterial({ map: T.facade, roughness: 0.9 });
  for (let k = 0; k < 6; k++) { const hgt = 6 + (k % 3); const b = box(4.2, hgt, 3, fm, -7 + k * 4.25 - 2, hgt / 2, -6.5, street); const roof = box(4.4, 0.3, 3.2, MAT.darkWood, -7 + k * 4.25 - 2, hgt + 0.15, -6.5, street); }
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const hgt = 6 + ((k + 1) % 3); box(3, hgt, 4.2, fm, s * 8.5, hgt / 2, -3 + k * 4.25, street); }
}
const STALLS = [V(-0.9, 0, -2.2), V(1.2, 0, -4.4)];
const stallSigns = ["LUCIFERS!", "MATCHES · 1d"];
const coinBags = [];
STALLS.forEach((p, i) => {
  const g = new THREE.Group(); g.position.copy(p); street.add(g);
  const t = box(1.8, 0.9, 0.7, MAT.wood, 0, 0.45, 0, g); withOutline(t, 0.008);
  for (const sx of [-0.85, 0.85]) cyl(0.04, 0.04, 2.3, MAT.darkWood, sx, 1.15, -0.3, g, 8);
  const aw = box(2.0, 0.06, 1.1, M.std(i ? 0x2a6a9a : 0xb83a2a), 0, 2.3, 0.05, g); aw.rotation.x = 0.2;
  const sg = makeBoard(1.7, 0.45, (gg, w, h) => { gg.fillStyle = "#f4e8c8"; gg.fillRect(0, 0, w, h); signText(gg, stallSigns[i], w / 2, h / 2 + 4, h * 0.55, i ? "#1a3a6a" : "#8a1a10", null); }, { frameMat: MAT.darkWood, glow: 0.35, parent: g });
  sg.position.set(0, 2.78, 0.1);
  for (let k = 0; k < 8; k++) { const bx = box(0.16, 0.06, 0.11, M.std(i ? 0x3a6aa0 : 0xc83a2a), -0.6 + (k % 4) * 0.25, 0.93 + Math.floor(k / 4) * 0.065, 0.1, g); }
  for (let k = 0; k < 3; k++) { const bag = mesh(new THREE.SphereGeometry(0.16, 12, 10), M.std(0x9a7a4a, { roughness: 0.9 })); bag.scale.set(1, 1.2, 1); bag.position.set(0.55 - k * 0.3 + (i ? -0.2 : 0), 1.05, -0.15); g.add(bag); const tie = cyl(0.04, 0.06, 0.08, M.std(0x7a5a2a), 0, 0.2, 0, bag, 8); coinBags.push(bag); }
});
const copyA = own(makeStick({ shirt: 0x5a2a6a, tails: true, collar: true, bowtie: 0xd4b04a, hat: "top", hatColor: 0x3a1a4a, shoes: 0x111111, faceBase: { mustache: true, browCol: "#1a1a1a" } }), street);
const copyB = own(makeStick({ shirt: 0x2a4a2a, vest: 0x8a6a2a, collar: true, tie: 0x8a1a1a, hat: "bowler", hatColor: 0x2a2a2a, faceBase: { browCol: "#2a1a10" } }), street);
const CROWD = [
  { shirt: 0x8a5a3a, hat: "cap", hatColor: 0x4a4a52, belt: 0x2a1a10 }, { shirt: 0x6a7a9a, dress: 0x6a7a9a, hat: "bonnet", hatColor: 0xe8d0a0, faceBase: { blush: true } },
  { shirt: 0x3a3a46, tails: true, collar: true, bowtie: 0x1a1a1a, hat: "top", hatColor: 0x222226 }, { shirt: 0xa86a3a, hat: "hair", hatColor: 0x4a2a14, apron: 0xe8e0cc },
  { shirt: 0x9a3a4a, dress: 0x9a3a4a, hat: "bonnet", hatColor: 0xd8c08a }, { shirt: 0x4a6a4a, hat: "bowler", hatColor: 0x3a2a1a, collar: true, tie: 0x2a2a2a },
].map((d) => own(makeStick(d), street));
const walkerSt = own(makeStick(walker.opt), street);
const pocketsSt = []; for (const s of [-1, 1]) { const p = box(0.1, 0.13, 0.04, M.std(0xf4f0e6), s * 0.2, 0.12, 0.12, walkerSt.torso); p.rotation.z = s * 0.3; pocketsSt.push(p); }
const moth = new THREE.Group(); { const b = mesh(new THREE.SphereGeometry(0.02, 8, 6), M.std(0x8a7a6a)); b.scale.set(1, 1, 2); moth.add(b); for (const s of [-1, 1]) { const wgt = mesh(new THREE.CircleGeometry(0.04, 10), M.std(0xb8a890, { side: THREE.DoubleSide })); wgt.position.x = s * 0.04; wgt.userData.s = s; moth.add(wgt); } } street.add(moth);
const flyCoins = []; for (let k = 0; k < 10; k++) flyCoins.push(cyl(0.035, 0.035, 0.01, M.std(0xd4b04a, { metalness: 0.8, roughness: 0.25 }), 0, 0, 0, street, 14));

// ================================================================== helpers
function poseAt(ch, pos, ry, base, o = {}) {
  // hand targets given in the parent's space (set-local), converted into the character's own space
  ch.root.visible = true; ch.root.position.copy(pos); ch.root.rotation.set(0, ry, 0); ch.root.updateMatrix();
  const inv = ch.root.matrix.clone().invert(); const p = P(base);
  if (o.lh) p.lh = o.lh.clone().applyMatrix4(inv).toArray();
  if (o.rh) p.rh = o.rh.clone().applyMatrix4(inv).toArray();
  ch.root.updateMatrixWorld(true); ch.pose(p);
}
const face = (ch, t, seed, f) => ch.setFace(Object.assign({}, f, blinkAt(t, seed) && !f.eyes ? { eyes: "closed" } : {}));
const FR = (tg, d, az, el, fov = 44) => { const a = az * PI / 180, e = el * PI / 180; return cam(tg.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d)), tg.clone(), fov); };
const Y = V(0, 1, 0);
// a local frame for a character standing at pos facing ry: (side, up, forward) -> parent space
const frameOf = (pos, ry) => (x, y, z) => V(x, y, z).applyAxisAngle(Y, ry).add(pos);
const dirOf = (ry) => (x, y, z) => V(x, y, z).applyAxisAngle(Y, ry).normalize();
// a stick held in a hand: hand = grip point, dir = from the grip toward the tip
function holdStick(m, hand, dir, grip = 0.05) { m.visible = true; m.position.copy(hand).addScaledVector(dir, -grip); m.quaternion.setFromUnitVectors(Y, dir); }
function stickAtTip(m, tip, dir) { m.visible = true; m.position.copy(tip).addScaledVector(dir, -m.userData.len); m.quaternion.setFromUnitVectors(Y, dir); return tip.clone().addScaledVector(dir, -(m.userData.len - 0.05)); }
const tipPos = (m) => m.position.clone().add(Y.clone().applyQuaternion(m.quaternion).multiplyScalar(m.userData.len));
const _q = new THREE.Quaternion();
function matchFlame(m, t, size, seed = 0) {
  const f = m.userData.fl; f.visible = size > 0.01; if (!f.visible) return;
  const k = 1 + 0.14 * Math.sin(t * 23 + seed) + 0.08 * Math.sin(t * 37 + seed * 2);
  f.quaternion.copy(m.quaternion).invert(); f.scale.set(size, size * k, size); f.userData.s.material.opacity = 0.4;
}
const ignite = (t, t0, big = 1) => (t < t0 ? 0 : popIn(t, t0, 0.2) * (1 + big * 1.4 * Math.exp(-(t - t0) * 3.5)));
const mLight = new THREE.PointLight(0xffa040, 0, 4.5, 1.5); shop.add(mLight);
const mLight2 = new THREE.PointLight(0xffa040, 0, 3.5, 1.6); shop.add(mLight2);
const shopCoins = []; for (let k = 0; k < 6; k++) shopCoins.push(cyl(0.03, 0.03, 0.008, M.std(0xd4b04a, { metalness: 0.8, roughness: 0.25 }), 0, 0, 0, shop, 14));
// diagram labels: smaller so they fit the 9:16 frame
diagLabels.forEach((l) => l.scale.setScalar(0.72));
const WC = V(0.35, 0, -2.15);           // Walker behind the counter
sandSheet.position.set(0.88, CT + 0.003, -1.6);
rack.position.set(0.5, CT + 0.025, -1.42);
const RACK = (k) => V(0.3 + k * 0.08, CT + 0.035, -1.42);
patent.position.set(0.35, CT + 0.006, -1.62); quill.position.set(0.62, CT + 0.01, -1.6); quill.rotation.set(0, 0, 1.3);
const SQUAT = { hipY: 0.44, lean: 0.45, nod: 0.1, lf: [-0.17, 0.04, 0.2], rf: [0.17, 0.04, 0.3], kpoleL: [-0.3, 1, 1], kpoleR: [0.3, 1, 1], lpole: [-0.6, -0.4, -0.3], rpole: [0.6, -0.4, -0.3] };

function shopBase(t) {
  shopCast.forEach((c) => (c.root.visible = false)); pockets.forEach((p) => (p.visible = false));
  [sparks, smoke].forEach(hidePool);
  hand1.visible = false; matches.forEach((m) => { m.visible = false; m.userData.fl.visible = false; }); hand1.userData.fl.visible = false;
  hand1.userData.tip.scale.set(2.2, 2.4, 2.2);
  flint.visible = steel.visible = false;
  shopCoins.forEach((c) => (c.visible = false));
  mLight.intensity = mLight2.intensity = 0;
  hearthFire.visible = false; hearthLight.intensity = 0;
  flameAt(candleFlame, t, 1, 3);
  redrawBoard(clock, 0);
  lightBoxes.forEach((b, k) => { b.position.set(-0.55 + (k % 3) * 0.2, CT + Math.floor(k / 3) * 0.062, CZ - 0.05 + (k >= 3 ? 0 : 0)); b.rotation.set(0, 0.1 * (k % 2), 0); });
  patent.position.set(0.35, CT + 0.006, -1.62); patent.rotation.set(-PI / 2, 0, 0); patent.visible = quill.visible = false;
  doorBell.rotation.z = 0;
}
// ================================================================== story times
const tBurst1 = wt("burst", 1) - 0.1;
const tRub = wt("rub", 2);
const t1826 = wt("1826", 3), tShop3 = wt("shop", 3);
const tMixes = wt("mixes", 4), tSticks4 = wt("sticks", 4);
const tFlint5 = wt("flint", 5);
const STRIKES = [wt("flint", 5), wt("steel", 5) + 0.05, wt("tinder", 5), wt("strike", 6), wt("spark", 6)];
const tBlow = wt("blow", 6), tPray = wt("pray", 6), tCatch = wt("catches", 6), tFive = wt("five", 6);
const tCrusty = wt("crusty", 7), tDries = wt("dries", 7);
const tScrapes = wt("scrapes", 8), tOff8 = wt("off", 8);
const tWhoosh = cueTime("match_strike", 27);
const tRight = wt("right", 9);
const tDid = wt("did", 10), tFireEnd10 = LE(10);
const tGrabs = wt("grabs", 11), tDips = wt("dips", 11);
const tScr12a = wt("scrape", 12), tFl12a = wt("flame", 12), tScr12b = wt("scrape", 12, "start", 1), tFl12b = wt("flame", 12, "start", 1), tEvery = wt("every", 12);
const tSells = wt("sells", 13), tSandp = wt("sandpaper", 13);
const tGasp = wt("gasp", 14);
const tSecret = wt("secret", 16), tScraping = wt("scraping", 16), tTip16 = wt("tip", 16), tBurst16 = wt("burst", 16), tHeat16 = wt("heat", 16);
const tSets = wt("sets", 17), tChem = wt("chemicals", 17), tBurn = wt("burn", 17), tFast = wt("fast", 17);
const tTwist = wt("twist", 18), tPatents = wt("patents", 18);
const tCopy = wt("copycats", 19), tFortune = wt("fortune", 19);
const tTurns = wt("turns", 20), tNever20 = wt("never", 20), tCashed = wt("cashed", 20);
const tDirty21 = wt("dirty", 21);
function cueTime(name, near) { const c = TL.cues.filter((c) => c.name === name).sort((a, b) => Math.abs(a.t - near) - Math.abs(b.t - near))[0]; return c ? c.t : near; }
// cuts (each lands on a whoosh cue)
const C_A = 3.85, C_B = 6.72, C_C = LS(5) - 0.1, C_D = LS(7) - 0.1, C_E = LS(8) - 0.12, C_F = 32.9;
const C_I = LS(13) - 0.1, C_J = wt("customers", 14) - 0.1, C_K = LS(16) - 0.15, C_L = LS(18) - 0.1, C_M = LS(19) - 0.1, C_N = LS(21) - 0.15;

// ================================================================== the hearth scrape (A, F and the loop ending P)
// Walker squats on the hearth, angled toward the camera; the tip of his stick scrapes the stone slab.
const HRY = -PI / 2 + 0.75, HPOS = V(-2.2, 0, -0.42);
const HL = frameOf(HPOS, HRY), HD = dirOf(HRY);
function hearthScene(t, o) {
  shopBase(t);
  const m = hand1; m.userData.tip.scale.set(2.4, 2.6, 2.4);
  // scraping: the tip runs side to side across the stone
  const sc = sstep(o.s0 - 0.25, o.s0, t) * (1 - sstep(o.s1, o.s1 + 0.25, t));
  const ph = (t - o.s0) * (o.rate || 9);
  const sx = 0.16 * Math.sin(ph) * sc;
  let tip = HL(0.12 + sx, HEARTH.y + 0.018 + (1 - sc) * 0.07 + 0.012 * Math.abs(Math.cos(ph)) * sc, 0.5);
  let dir = HD(-0.12 - sx * 0.6, -0.85, 0.5);
  let hand = tip.clone().addScaledVector(dir, -(m.userData.len - 0.05));
  // after the burst: the burning stick comes up in front of his face
  const lift = o.lift ? easeIO(sstep(o.lift[0], o.lift[1], t)) : 0;
  if (lift > 0) {
    const hUp = HL(0.16, 1.02, 0.36), dUp = HD(-0.1, 1, 0.15);
    hand = vl(hand, hUp, lift); dir = dir.clone().lerp(dUp, lift).normalize();
  }
  // recoil at the burst
  const rec = o.tB != null && t > o.tB ? Math.exp(-(t - o.tB) * 5) * Math.sin(PI * clamp((t - o.tB) / 0.25)) : 0;
  hand.add(HD(0.0, 0.05, -0.1).multiplyScalar(rec * 1.6));
  holdStick(m, hand, dir);
  const lh = HL(-0.2, 0.62 + 0.25 * lift, 0.32 - 0.05 * rec);
  poseAt(walker, HPOS, HRY, { ...SQUAT, lean: lerp(SQUAT.lean, 0.3, lift) - 0.15 * rec, nod: lerp(0.12, -0.05, lift) - 0.2 * rec }, { rh: hand, lh });
  const lit = o.tB != null && t >= o.tB;
  const fs = lit ? ignite(t, o.tB, 1.3) * 1.5 : 0;
  matchFlame(m, t, fs, 1);
  if (lit) {
    const tp = tipPos(m);
    burst(sparks, t, o.tB, tp, { life: 0.7, spread: 0.45, rise: 0.4, size: 0.06, op: 1, gravity: 0.5 });
    burst(smoke, t, o.tB + 0.1, tp.clone().add(V(0, 0.1, 0)), { life: 1.6, spread: 0.2, rise: 0.8, size: 0.25, op: 0.35 });
    mLight.position.copy(tp).add(V(0.1, 0.15, 0.1)); mLight.intensity = 5 * fs;
  }
  // face
  let f;
  if (!lit) f = o.preFace || { eyes: "squint", mouth: "flat", brow: -0.5 };
  else if (o.talk && t > o.talk[0]) { const tk = talking(t, o.talk[0], o.talk[1]); f = { eyes: "wide", mouth: tk ? (tk === "talkA" ? "shout" : "o") : "o", brow: 0.8 }; }
  else f = { eyes: "wide", mouth: t < o.tB + 0.6 ? "shout" : "o", brow: 0.9 };
  face(walker, t, 0.3, f);
  return lit;
}
const HT = (y, f = 0.35, s = 0.1) => HL(s, y, f);
const HAZ = HRY * 180 / PI;   // camera targets around the hearth

// ================================================================== A: cold open (scrape -> burst)
const rigA = makeRig([
  { t: 0, c: FR(HT(0.98, 0.3), 3.2, HAZ + 38, 6, 44) },
  { t: tBurst1 - 0.25, c: FR(HT(0.9, 0.32), 2.85, HAZ + 34, 6, 44) },
  { t: tBurst1 + 0.25, c: FR(HT(1.08, 0.25), 3.45, HAZ + 40, 6, 44) },
  { t: C_A + 0.1, c: FR(HT(1.1, 0.25), 3.55, HAZ + 42, 6, 44) },
]);
function setupA(t) { const lit = hearthScene(t, { s0: -1, s1: tBurst1 - 0.05, tB: tBurst1, lift: [tBurst1 + 0.15, tBurst1 + 0.8] }); return { ...rigA(t), mood: lit ? "hearthLit" : "shop", center: HPOS, shadow: 5 }; }

// ================================================================== B: modern night camp, rubbing two sticks
const CL = (x, y, z) => CP.clone().add(V(x, y, z));
const CAMPER = V(0.8, 0, -0.32);
const rigB = makeRig([
  { t: C_A, c: FR(CL(0.8, 0.7, 0.05), 3.3, 18, 8, 44) },
  { t: C_B, c: FR(CL(0.8, 0.65, 0.05), 2.6, 12, 10, 44) },
]);
function setupB(t) {
  const u = t - C_A;
  const rub = Math.sin(u * 26);
  rubA.position.set(0.8, 0.04 + 0.21, 0.3); rubA.rotation.set(0.1, u * 22, 0);
  const lh = V(0.8 - 0.05 + 0.02 * rub, 0.36, 0.3 + 0.07 * rub), rh = V(0.8 + 0.05 + 0.02 * rub, 0.36, 0.3 - 0.07 * rub);
  poseAt(camper, CAMPER, 0, { ...SQUAT, lean: 0.5, nod: 0.05 + 0.03 * rub, twist: 0.04 * rub }, { lh, rh });
  const tired = t > tRub + 0.6;
  face(camper, t, 0.6, { eyes: tired ? "squint" : "dot", mouth: tired ? "wavy" : "teeth", brow: -0.6, sweat: true });
  burst(campSmoke, t, tRub + 0.3, V(0.8, 0.08, 0.3), { life: 1.4, spread: 0.08, rise: 0.4, size: 0.1, op: 0.25, stagger: 1.2 });
  return { ...rigB(t), mood: "camp", center: CL(0.8, 0, 0), shadow: 5 };
}

// ================================================================== C: 1826, the shop -> Walker mixing powders
const WCL = frameOf(WC, 0);
function walkerCounter(t, base, o) { poseAt(walker, WC, o.ry || 0, { lean: 0.12, nod: 0.12, ...base }, { lh: o.lh, rh: o.rh }); face(walker, t, 0.3, o.f || { eyes: "dot", mouth: "smile" }); }
function stirring(t, k = 1) {
  // left hand stirs the bowl with the stick
  const a = t * 5.5;
  const tip = BOWL.clone().add(V(0.06 * Math.cos(a) * k, 0.1, 0.05 * Math.sin(a) * k));
  const dir = V(0.25, -0.9, 0.3).normalize().multiplyScalar(-1);   // from grip to tip, pointing down into the bowl
  const d = V(-0.25, -0.9, -0.3).normalize();
  const hand = stickAtTip(hand1, tip, d);
  return hand;
}
const rigC = makeRig([
  { t: C_B - 0.3, c: FR(V(2.7, 2.0, -3.17), 1.25, -8, 0, 44) },
  { t: t1826 + 0.9, c: FR(V(2.65, 2.0, -3.17), 1.5, -14, 2, 44) },
  { t: tShop3 + 0.1, c: FR(V(0.5, 2.0, -2.2), 5.2, 10, 6, 50) },
  { t: tMixes, c: FR(V(0.3, 1.6, -2.0), 3.2, 6, 8, 46) },
  { t: C_C, c: FR(V(0.25, 1.5, -1.95), 2.5, 2, 10, 46) },
]);
function setupC(t) {
  shopBase(t);
  hand1.userData.tip.scale.set(1, 1, 1);
  const hand = stirring(t);
  walkerCounter(t, { nod: 0.3 }, { lh: hand, rh: V(0.62, 1.12, -1.7), f: { eyes: t > tSticks4 ? "happy" : "dot", mouth: "smile", brow: 0.2 } });
  doorBell.rotation.z = Math.sin((t - tShop3) * 14) * 0.5 * Math.exp(-Math.max(0, t - tShop3) * 2) * (t > tShop3 ? 1 : 0);
  return { ...rigC(t), mood: "shop", center: V(0.3, 0, -1.6), shadow: 6 };
}

// ================================================================== D: flint, steel, tinder (five minutes)
const DRY = HRY;
const DPOS = tinder.position.clone().sub(V(Math.sin(DRY), 0, Math.cos(DRY)).multiplyScalar(0.52)).setY(0);
const DL = frameOf(DPOS, DRY);
const rigD = makeRig([
  { t: C_C, c: FR(DL(0.05, 0.95, 0.3), 3.3, HAZ + 42, 8, 44) },
  { t: tBlow, c: FR(DL(0.05, 0.75, 0.35), 2.4, HAZ + 36, 8, 44) },
  { t: tCatch - 0.1, c: FR(DL(0.05, 1.0, 0.3), 2.9, HAZ + 38, 8, 44) },
  { t: tFive, c: FR(clock.position.clone(), 0.95, 80, 16, 44) },
  { t: C_D, c: FR(clock.position.clone(), 0.8, 82, 16, 44) },
]);
function setupD(t) {
  shopBase(t);
  // strikes: the steel snaps down across the flint
  let down = 0, lastS = -9;
  for (const s of STRIKES) { if (t >= s - 0.12 && t < s + 0.3) down = Math.max(down, t < s ? easeIn(sstep(s - 0.12, s, t)) : 1 - easeOut(sstep(s, s + 0.3, t))); if (t >= s) lastS = s; }
  const blow = sstep(tBlow - 0.15, tBlow + 0.1, t) * (1 - sstep(tPray - 0.05, tPray + 0.15, t));
  const pray = sstep(tPray - 0.1, tPray + 0.15, t);
  let lh = DL(-0.06, 0.4, 0.42), rh = DL(0.1, 0.56 - 0.18 * down, 0.4 - 0.02 * down);
  if (pray > 0) { lh = vl(lh, DL(-0.03, 0.85, 0.32), pray); rh = vl(rh, DL(0.03, 0.85, 0.32), pray); }
  poseAt(walker, DPOS, DRY, { ...SQUAT, lean: 0.55 + 0.25 * blow - 0.25 * pray, nod: 0.35 + 0.2 * blow - 0.3 * pray }, { lh, rh });
  flint.visible = steel.visible = true;
  flint.position.copy(walker.handWorld("l")).add(V(0, 0.03, 0)); steel.position.copy(walker.handWorld("r")).add(V(0, -0.02, 0)); steel.rotation.set(0, DRY, 0.5);
  if (lastS > 0) burst(sparks, t, lastS, flint.position.clone(), { life: 0.45, spread: 0.3, rise: -0.1, size: 0.045, op: 1, gravity: 0.6 });
  if (blow > 0.1) burst(smoke, t, tBlow, tinder.position.clone().add(V(0, 0.03, 0)), { life: 0.9, spread: 0.12, rise: 0.25, size: 0.1, op: 0.3 });
  const late = t > tCatch;
  face(walker, t, 0.3, pray > 0.5 ? { eyes: "closed", mouth: "wavy", brow: 0.3, worry: true } : blow > 0.3 ? { eyes: "squint", mouth: "o", brow: -0.2 } : { eyes: late ? "squint" : "dot", mouth: late ? "wavy" : "flat", brow: -0.5, sweat: t > STRIKES[3] });
  // the mantel clock runs through five minutes
  redrawBoard(clock, Math.round(5 * easeIO(sstep(tFive - 0.2, LE(6) + 0.2, t)) * 20) / 20 * 1 + 0.001 * 0);
  return { ...rigD(t), mood: "shop", center: DPOS, shadow: 5 };
}

// ================================================================== E: the crusty blob on the stirring stick
const rigE = makeRig([
  { t: C_D, c: FR(V(0.22, 1.85, -1.85), 2.1, 8, 2, 44) },
  { t: C_E, c: FR(V(0.22, 1.85, -1.85), 1.75, 6, 2, 44) },
]);
function setupE(t) {
  shopBase(t);
  const g = easeOut(sstep(tCrusty - 0.1, tDries + 0.5, t));
  hand1.userData.tip.scale.set(1 + 1.4 * g, (1 + 1.4 * g) * 1.1, 1 + 1.4 * g);
  const hand = V(0.18, 1.42, -1.78), dir = V(0.1, 1, 0.12).normalize();
  holdStick(hand1, hand, dir);
  walkerCounter(t, { nod: -0.05 }, { lh: hand, rh: V(0.64, 1.1, -1.7), f: t > wt("tip", 7) ? { eyes: "squint", mouth: "frown", brow: -0.7 } : { eyes: "dot", mouth: "flat", brow: 0.3 } });
  return { ...rigE(t), mood: "shop", center: WC, shadow: 4 };
}

// ================================================================== F: back to the hearth -> WHOOSH -> "Did my stick...?"
const rigF = makeRig([
  { t: C_E, c: FR(HT(0.95, 0.3), 3.3, HAZ + 48, 8, 44) },
  { t: tScrapes + 0.4, c: FR(HT(0.72, 0.42, 0.12), 2.4, HAZ + 40, 10, 44) },
  { t: tWhoosh - 0.1, c: FR(HT(0.22, 0.5, 0.12), 1.0, HAZ + 36, 14, 44) },      // heartbeat micro-hook: creep in on the tip
  { t: tWhoosh + 0.35, c: FR(HT(1.08, 0.25), 3.45, HAZ + 40, 6, 44) },
  { t: tRight, c: FR(HT(1.2, 0.2), 2.9, HAZ + 34, 4, 44) },
  { t: tDid, c: FR(HT(1.38, 0.2, 0.1), 2.35, HAZ + 28, 2, 44) },
  { t: C_F, c: FR(HT(1.4, 0.2, 0.1), 2.2, HAZ + 26, 2, 44) },
]);
function setupF(t) {
  const lit = hearthScene(t, { s0: tScrapes - 0.1, s1: tWhoosh - 0.05, tB: tWhoosh, rate: 11, lift: [tRight - 0.4, tRight + 0.3], talk: [tDid, tFireEnd10], preFace: { eyes: "squint", mouth: "frown", brow: -0.7 } });
  return { ...rigF(t), mood: lit ? "hearthLit" : "shop", center: HPOS, shadow: 5 };
}

// ================================================================== I: fresh sticks, dip, "Scrape. Flame. Scrape. Flame."
const SANDA = V(0.76, CT + 0.012, -1.6), SANDB = V(1.0, CT + 0.012, -1.6);
const STRIKE_DIR = V(0.15, -0.6, 0.55).normalize();
function strikeMatch(m, t, tS, dur = 0.45) {
  // tip drags across the sand sheet from SANDA to SANDB over [tS - dur, tS]; then flips upright
  const u = sstep(tS - dur, tS, t);
  const tip = vl(SANDA, SANDB, easeIn(u)); tip.y += (1 - sstep(tS - dur - 0.2, tS - dur, t)) * 0.08 + sstep(tS, tS + 0.25, t) * 0.25;
  const up = easeIO(sstep(tS + 0.05, tS + 0.4, t));
  const dir = STRIKE_DIR.clone().lerp(V(0.05, 1, 0.1).normalize(), up).normalize();
  if (up > 0) tip.add(V(-0.05, 0.12, -0.05).multiplyScalar(up));
  return stickAtTip(m, tip, dir);
}
const rigI = makeRig([
  { t: C_F, c: FR(V(0.45, 1.55, -1.8), 2.9, 10, 14, 46) },
  { t: tScr12a, c: FR(V(0.6, 1.45, -1.7), 2.3, 14, 16, 46) },
  { t: tEvery, c: FR(V(0.55, 1.5, -1.65), 2.5, 6, 12, 46) },
  { t: C_I, c: FR(V(0.5, 1.55, -1.65), 2.7, 4, 10, 46) },
]);
function setupI(t) {
  shopBase(t);
  let rh = WCL(0.32, 1.12, 0.45), lh = WCL(-0.3, 1.1, 0.4);
  const m0 = matches[0], m1 = matches[1];
  // grab from the cup, dip into the bowl
  if (t < tScr12a - 0.6) {
    const g = sstep(tGrabs - 0.2, tGrabs + 0.2, t), d = sstep(tDips - 0.25, tDips + 0.1, t) * (1 - sstep(tDips + 0.5, tDips + 0.8, t));
    const pCup = cupSticks.position.clone().add(V(0, 0.32, 0)), pBowl = BOWL.clone().add(V(0.02, 0.1, 0));
    let tip = vl(pCup, pBowl, sstep(tGrabs + 0.3, tDips - 0.2, t)); tip.y += 0.12 * (1 - d) * sstep(tGrabs + 0.2, tGrabs + 0.4, t);
    const dir = V(-0.1, -0.85, 0.35).normalize();
    if (g > 0.5) { rh = stickAtTip(m0, tip, dir); m1.visible = true; m1.position.copy(m0.position).add(V(0.02, 0, 0.01)); m1.quaternion.copy(m0.quaternion); }
    else rh = vl(rh, pCup.clone().add(V(0.05, 0.1, -0.15)), g * 2);
  } else if (t < tScr12b - 0.7) {
    rh = strikeMatch(m0, t, tScr12a + 0.35);
    m1.visible = true; m1.position.copy(RACK(1)); m1.quaternion.identity();
  } else {
    m0.visible = true; m0.position.copy(RACK(0)); m0.quaternion.identity();
    rh = strikeMatch(m1, t, tScr12b + 0.3);
  }
  matchFlame(m0, t, ignite(t, tScr12a + 0.38, 1) * 0.6, 1);
  matchFlame(m1, t, ignite(t, tScr12b + 0.33, 1) * 0.6, 2);
  // every single time: the rest of the rack lights in a row
  for (let k = 2; k < 6; k++) { const m = matches[k], tk = tEvery + (k - 2) * 0.2; m.visible = t > tk - 0.6; m.position.copy(RACK(k)); m.quaternion.identity(); m.position.y += 0.2 * (1 - easeOut(sstep(tk - 0.6, tk - 0.3, t))); matchFlame(m, t, ignite(t, tk, 0.6) * 0.45, k); }
  if (t > tScr12a + 0.35) burst(sparks, t, tScr12a + 0.35, SANDB, { life: 0.5, spread: 0.25, rise: 0.25, size: 0.04, op: 1, gravity: 0.5 });
  if (t > tScr12b + 0.3) burst(sparks, t, tScr12b + 0.3, SANDB, { life: 0.5, spread: 0.25, rise: 0.25, size: 0.04, op: 1, gravity: 0.5 });
  mLight.position.set(0.6, 1.5, -1.3); mLight.intensity = 2.2 * clamp((t > tScr12a + 0.38 ? 1 : 0) + (t > tEvery ? 1.5 : 0));
  const lit = t > tScr12a + 0.4;
  walkerCounter(t, { nod: 0.3, lean: 0.2 }, { lh, rh, f: lit ? { eyes: t > tEvery ? "happy" : "wide", mouth: "grin", brow: 0.7 } : { eyes: "dot", mouth: "smirk", brow: 0.3 } });
  return { ...rigI(t), mood: lit ? "hearthLit" : "shop", center: WC, shadow: 5 };
}

// ================================================================== J: selling "Friction Lights" -> K: customers gasp
const rigJ = makeRig([
  { t: C_I, c: FR(V(0.3, 1.55, -1.85), 2.5, -6, 6, 46) },
  { t: tSandp, c: FR(V(0.45, 1.4, -1.75), 2.0, 6, 10, 46) },
  { t: C_J, c: FR(V(0.55, 1.35, -1.7), 1.8, 8, 12, 46) },
]);
function setupJ(t) {
  shopBase(t);
  for (let k = 0; k < 6; k++) { const m = matches[k]; m.visible = true; m.position.copy(RACK(k)); m.quaternion.identity(); matchFlame(m, t, 0.42, k); }
  const up = easeOut(sstep(tSells - 0.3, tSells + 0.1, t)) * (1 - sstep(tSandp - 0.4, tSandp - 0.1, t));
  const bx = lightBoxes[0]; const boxHand = WCL(-0.22, 1.25 + 0.4 * up, 0.42 + 0.05 * up);
  bx.position.copy(boxHand).add(V(0, 0.03, 0.02)); bx.rotation.set(1.1 * up, 0, 0);
  let rh = WCL(0.3, 1.12, 0.45);
  if (t > tSandp - 0.7) rh = strikeMatch(hand1, t, tSandp + 0.45, 0.5);
  hand1.userData.tip.scale.set(1, 1, 1); matchFlame(hand1, t, ignite(t, tSandp + 0.48, 1) * 0.6, 3);
  // coins slide onto the counter
  shopCoins.forEach((c, i) => { const tc = tSells + 0.1 + i * 0.09; c.visible = t > tc; const u = clamp((t - tc) / 0.25); c.position.set(-0.2 + i * 0.07, CT + 0.005 + 0.4 * (1 - u) * (1 - u), -1.38 + 0.25 * (1 - u)); c.rotation.set(u * 0.2, i, 0); });
  mLight.position.set(0.6, 1.5, -1.3); mLight.intensity = 3.0;
  walkerCounter(t, { nod: 0.05, lean: 0.15 }, { lh: boxHand, rh, f: { eyes: "happy", mouth: t > tSells && t < tSandp ? (talking(t, tSells, tSandp) || "grin") : "grin", brow: 0.6 } });
  return { ...rigJ(t), mood: "hearthLit", center: WC, shadow: 5 };
}
const CUST = [
  { ch: lady, pos: V(0.36, 0, -0.7), ry: PI + 0.05, seed: 0.1 },
  { ch: gent, pos: V(-0.2, 0, -0.1), ry: PI - 0.3, seed: 0.5 },
  { ch: boy, pos: V(0.9, 0, -0.42), ry: PI + 0.35, seed: 0.9 },
];
const rigK = makeRig([
  { t: C_J, c: cam(V(0.34, 1.62, -2.45), V(0.34, 1.5, -0.4), 72) },
  { t: C_K, c: cam(V(0.34, 1.62, -2.3), V(0.34, 1.52, -0.4), 68) },
]);
function setupK(t) {
  shopBase(t);
  for (let k = 0; k < 6; k++) { const m = matches[k]; m.visible = true; m.position.copy(RACK(k)); m.quaternion.identity(); matchFlame(m, t, 0.42, k); }
  mLight.position.set(0.4, 1.5, -1.2); mLight.intensity = 3.5;
  const g = sstep(tGasp - 0.05, tGasp + 0.15, t);
  const q0 = LS(15), q1 = LE(15);
  CUST.forEach(({ ch, pos, ry, seed }, i) => {
    const jump = i === 2 ? Math.abs(Math.sin(clamp((t - tGasp) / 0.35) * PI)) * 0.12 : 0;
    const talk = i === 0 ? talking(t, q0, q1) : null;
    const handsUp = i === 0 ? g : g * 0.7;
    poseAt(ch, pos.clone().add(V(0, jump, 0)), ry, { lean: -0.15 * g, nod: -0.1 * g, lh: [-0.3, 0.98, 0.04], rh: [0.3, 0.98, 0.04] }, {});
    const L = frameOf(pos, ry);
    const s = ch.opt.scale || 1;
    ch.pose(P({ lean: -0.15 * g, nod: -0.1 * g, lh: [-0.3 + 0.12 * handsUp, 0.98 + 0.55 * handsUp, 0.04 + 0.2 * handsUp], rh: [0.3 - 0.12 * handsUp, 0.98 + 0.55 * handsUp, 0.04 + 0.2 * handsUp], hipY: 0.78 }));
    face(ch, t, seed, g > 0.5 ? { eyes: "wide", mouth: talk ? (talk === "talkA" ? "shout" : "o") : (i === 0 && t > q1 ? "grin" : "o"), brow: 0.9 } : { eyes: "dot", mouth: "smile" });
  });
  return { ...rigK(t), mood: "hearthLit", center: V(0.3, 0, -0.8), shadow: 5 };
}

// ================================================================== L: the diagram (friction -> heat -> chemicals)
const DG = (x, y, z) => DGP.clone().add(V(x, y, z));
L_SECRET.position.set(0, 2.85, 0); L_FRIC.position.set(0, 2.3, 0); L_CHEM.position.set(0, 1.75, 0);
const rigL = makeRig([
  { t: C_K, c: FR(DG(0, 1.45, 0), 5.6, 0, 8, 46) },
  { t: tHeat16, c: FR(DG(0.05, 1.35, 0), 5.0, 4, 9, 46) },
  { t: tChem, c: FR(DG(0.05, 1.4, 0), 4.8, 5, 8, 46) },
  { t: C_L, c: FR(DG(0.05, 1.5, 0), 5.1, 6, 8, 46) },
]);
function setupL(t) {
  // drags: back and forth across the sand, then rest at the right end
  const keys = [[C_K, -0.7], [tScraping, -0.7], [tScraping + 0.5, 0.7], [tScraping + 1.0, -0.5], [tBurst16 + 0.05, 0.6], [99, 0.6]];
  let x = -0.7; for (let i = 0; i < keys.length - 1; i++) if (t >= keys[i][0] && t < keys[i + 1][0]) x = lerp(keys[i][1], keys[i + 1][1], easeIO((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0])));
  const moving = keys.some((k, i) => i < keys.length - 2 && t > k[0] && t < keys[i + 1][0] && k[1] !== keys[i + 1][1]);
  bigMatch.position.set(x, 0.52, 0); bigMatch.rotation.set(0, 0, -0.12);
  const heat = sstep(tScraping + 0.3, tHeat16 + 0.1, t);
  bigTipM.emissiveIntensity = 1.6 * heat; bigTipM.color.setHex(heat > 0.5 ? 0x7a3a20 : 0x5a4a40);
  heatGlow.material.opacity = 0.9 * heat; heatGlow.scale.setScalar(0.8 + 1.0 * heat + 0.1 * Math.sin(t * 12));
  heatRings.forEach((r, k) => { const u = ((t - tBurst16) * 0.9 + k / 3) % 1; r.visible = t > tBurst16 && t < tChem + 0.2; r.scale.setScalar(0.6 + u * 2.4); r.material.opacity = 0.7 * (1 - u); r.rotation.set(0, 0, 0); });
  if (moving) burst(dSparks, t, Math.floor(t * 3) / 3, V(x, 0.34, 0), { life: 0.35, spread: 0.35, rise: 0.25, size: 0.07, op: 1, gravity: 0.8 });
  else hidePool(dSparks);
  const fl = t >= tChem ? ignite(t, tChem, 1.5) * (7 + 3 * sstep(tBurn - 0.1, tFast, t)) : 0;
  flameAt(bigFlame, t, fl, 2); bigFlame.position.set(0.05, 0.12, 0);
  if (t >= tChem) burst(dSparks, t, tChem, V(x, 0.6, 0), { life: 0.8, spread: 0.9, rise: 0.8, size: 0.12, op: 1, gravity: 0.6 });
  L_SECRET.visible = t > tSecret - 0.1; L_SECRET.scale.setScalar(0.72 * popIn(t, tSecret - 0.1));
  L_FRIC.visible = t > tBurst16 - 0.1; L_FRIC.scale.setScalar(0.72 * popIn(t, tBurst16 - 0.1));
  L_CHEM.visible = t > tSets - 0.05; L_CHEM.scale.setScalar(0.72 * popIn(t, tSets - 0.05));
  L_TIP.visible = t > tTip16 - 0.1 && t < tHeat16; L_TIP.position.set(x, 1.0, 0.25); L_TIP.scale.setScalar(0.6 * popIn(t, tTip16 - 0.1));
  return { ...rigL(t), mood: "diag", center: DG(0, 0, 0), shadow: 6 };
}

// ================================================================== M: the twist - no patent
const rigM = makeRig([
  { t: C_L, c: FR(V(0.32, 1.45, -1.85), 2.4, 0, 18, 46) },
  { t: tPatents - 0.1, c: FR(V(0.3, 1.32, -1.72), 1.95, 0, 34, 46) },     // creep in on the PATENT paper
  { t: C_M, c: FR(V(0.3, 1.5, -1.9), 2.3, 4, 14, 46) },
]);
function setupM(t) {
  shopBase(t);
  for (let k = 0; k < 6; k++) { const m = matches[k]; m.visible = true; m.position.copy(RACK(k)); m.quaternion.identity(); matchFlame(m, t, 0, k); }
  patent.visible = quill.visible = true;
  const push = easeIO(sstep(tPatents + 0.05, tPatents + 0.55, t));
  patent.position.set(lerp(0.35, -0.55, push), CT + 0.006, lerp(-1.62, -1.75, push)); patent.rotation.set(-PI / 2, 0, 0.5 * push);
  const shrug = sstep(tPatents + 0.6, tPatents + 0.9, t);
  let rh = vl(WCL(0.3, 1.12, 0.45), patent.position.clone().add(V(0.2, 0.04, 0.05)), sstep(tPatents - 0.25, tPatents + 0.05, t) * (1 - shrug));
  let lh = WCL(-0.3, 1.1, 0.4);
  if (shrug > 0) { rh = vl(rh, WCL(0.48, 1.4, 0.2), shrug); lh = vl(lh, WCL(-0.48, 1.4, 0.2), shrug); }
  walkerCounter(t, { nod: lerp(0.4, -0.05, shrug), tilt: 0.2 * shrug }, { lh, rh, f: shrug > 0.5 ? { eyes: "happy", mouth: "smile", brow: 0.6 } : { eyes: "dot", mouth: "flat", brow: 0 } });
  return { ...rigM(t), mood: "hearthLit", center: WC, shadow: 5 };
}

// ================================================================== N/O: copycats everywhere -> Walker's empty pockets
const SL = (x, y, z) => STP.clone().add(V(x, y, z));
const SELLERS = [{ ch: copyA, pos: STALLS[0].clone().add(V(0, 0, -0.65)) }, { ch: copyB, pos: STALLS[1].clone().add(V(0, 0, -0.65)) }];
const CROWD_POS = [[0, -1.05, 0.7, 0.6], [0, 1.05, 0.75, -0.6], [0, -1.35, 1.4, 0.4], [1, -1.05, 0.7, 0.6], [1, 1.05, 0.75, -0.6], [1, 1.4, 1.4, -0.4]];
const rigN = makeRig([
  { t: C_M, c: FR(SL(0.15, 1.75, -3.3), 9.5, 8, 14, 46) },
  { t: tFortune, c: FR(SL(0.05, 1.7, -3.1), 8.2, 6, 13, 46) },
  { t: tTurns - 0.2, c: FR(SL(0.05, 1.5, 0.2), 2.9, 6, 4, 46) },
  { t: tCashed, c: FR(SL(0.05, 1.35, 0.2), 2.4, 4, 4, 46) },
  { t: C_N + 0.2, c: FR(SL(0.05, 1.35, 0.2), 2.3, 4, 4, 46) },
]);
function setupN(t) {
  SELLERS.forEach(({ ch, pos }, i) => {
    const count = Math.sin(t * 8 + i) * 0.05;
    poseAt(ch, pos, 0, { nod: 0.05, lh: [-0.25, 1.05, 0.25], rh: [0.22, 1.12 + count, 0.25] }, {});
    const laugh = t > tCashed - 0.2;
    face(ch, t, 0.4 + i, laugh ? { eyes: "happy", mouth: Math.floor(t * 8) % 2 ? "grin" : "talkA", brow: 0.6 } : { eyes: "smug", mouth: "smirk", brow: -0.2 });
  });
  CROWD.forEach((ch, k) => {
    const [s, dx, dz, ry] = CROWD_POS[k]; const st = STALLS[s];
    const pos = st.clone().add(V(dx, 0, dz)); const reach = Math.max(0, Math.sin(t * 2.2 + k * 1.7));
    poseAt(ch, pos, PI + ry, { nod: 0.05, rh: [0.25, 1.0 + 0.35 * reach, 0.1 + 0.3 * reach] }, {});
    face(ch, t, k * 0.37, { eyes: "happy", mouth: Math.floor(t * 5 + k) % 3 ? "smile" : "grin" });
  });
  // coins fly from the crowd into the copycats' bags
  flyCoins.forEach((c, i) => {
    const s = i % 2, t0 = tFortune - 0.4 + i * 0.09, u = clamp((t - t0) / 0.55);
    c.visible = u > 0 && u < 1;
    const a = STALLS[s].clone().add(V(-0.4 + (i % 5) * 0.2, 1.3, 0.9)), b = STALLS[s].clone().add(V(0.3, 1.1, -0.15));
    c.position.copy(vl(a, b, u)); c.position.y += Math.sin(u * PI) * 0.6; c.rotation.set(u * 12, i, u * 7);
  });
  // Walker (front, poorer): turns out his pockets; a moth flies out
  const wpos = V(0.05, 0, 0.2);
  const show = t > tTurns - 0.4;
  walkerSt.root.visible = show;
  if (show) {
    const p = easeOut(sstep(tTurns - 0.05, tTurns + 0.3, t));
    pocketsSt.forEach((pk) => { pk.visible = p > 0.05; pk.scale.setScalar(Math.max(0.01, p)); });
    poseAt(walkerSt, wpos, 0.1, { nod: 0.12, tilt: 0.1, lh: [-0.27, 0.86, 0.16], rh: [0.27, 0.86, 0.16], lean: 0.05 }, {});
    face(walkerSt, t, 0.3, t > tNever20 ? { eyes: "dot", mouth: "frown", brow: 0.2, worry: true } : { eyes: "dot", mouth: "wavy", brow: 0.2, worry: true });
    const mu = t - tCashed + 0.1; moth.visible = mu > 0 && mu < 2.2; moth.scale.setScalar(2.6);
    if (moth.visible) { moth.position.set(0.3 + 0.12 * Math.sin(mu * 5) - mu * 0.12, 0.95 + mu * 0.75, 0.45 + 0.1 * Math.cos(mu * 4)); moth.children.forEach((w) => { if (w.userData.s) w.rotation.y = w.userData.s * (0.3 + 0.9 * Math.abs(Math.sin(mu * 30))); }); }
  } else { moth.visible = false; }
  return { ...rigN(t), mood: "street", center: SL(0, 0, -2), shadow: 9 };
}

// ================================================================== P: back to the hearth (loops into the cold open)
const rigP = makeRig([
  { t: C_N - 0.2, c: FR(HT(1.1, 0.25), 3.9, HAZ + 46, 8, 44) },
  { t: tDirty21, c: FR(HT(1.0, 0.3), 3.4, HAZ + 40, 6, 44) },
  { t: DUR + 0.5, c: FR(HT(0.98, 0.3), 3.2, HAZ + 38, 6, 44) },
]);
function setupP(t) { hearthScene(t, { s0: LS(21) + 0.3, s1: DUR + 9, tB: null, rate: 9, preFace: { eyes: "squint", mouth: "flat", brow: -0.5 } }); return { ...rigP(t), mood: "shop", center: HPOS, shadow: 5 }; }

// ================================================================== segments + frame loop
const allSets = [shop, camp, diag, street];
window.__T = THREE;
const DBG = (f) => (t) => { const c = f(t); if (window.DBGCAM) Object.assign(c, window.DBGCAM()); return c; };
installFrames({
  segments: [
    { t0: 0, t1: C_A, show: [shop], setup: DBG(setupA), push: 0.03 },
    { t0: C_A, t1: C_B + 0.15, show: [camp], setup: DBG(setupB), push: 0.05 },
    { t0: C_B - 0.25, t1: C_C, show: [shop], setup: DBG(setupC), flash: 0.45, push: 0.02 },
    { t0: C_C, t1: C_D, show: [shop], setup: DBG(setupD), push: 0.03 },
    { t0: C_D, t1: C_E, show: [shop], setup: DBG(setupE), push: 0.05 },
    { t0: C_E, t1: C_F, show: [shop], setup: DBG(setupF), push: 0.02 },
    { t0: C_F, t1: C_I, show: [shop], setup: DBG(setupI), push: 0.03 },
    { t0: C_I, t1: C_J, show: [shop], setup: DBG(setupJ), push: 0.04 },
    { t0: C_J, t1: C_K, show: [shop], setup: DBG(setupK), push: 0.05 },
    { t0: C_K, t1: C_L, show: [diag], setup: DBG(setupL), push: 0.02 },
    { t0: C_L, t1: C_M, show: [shop], setup: DBG(setupM), push: 0.02 },
    { t0: C_M, t1: C_N, show: [street], setup: DBG(setupN), push: 0.02 },
    { t0: C_N, t1: DUR + 1, show: [shop], setup: DBG(setupP), push: 0.02 },
  ],
  allSets, flash: true,
  warm: [0.5, 5, 9, 16, 22, 28, 36, 42, 45, 50, 55, 58, 65],
});
