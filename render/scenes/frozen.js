// "Why Frozen Food Exists" Short (Clarence Birdseye).
// Places: Clarence's tiny freezing shed (the $7 fan, brine buckets, ice, trays of fish, the investor, the banker),
// the snowy street outside (his shed next to the rival's big slow-freeze warehouse), the frozen Labrador ice
// (Inuit fishermen at an ice hole, young Clarence watching, the camp pan), and the food giant's boardroom
// (the side-by-side taste test, the ice-crystal chart, the $22,000,000 check).
import {
  THREE, W, H, DUR, clamp, lerp, sstep, easeIO, easeOut, V, mulberry, popIn, wt, LS, LE,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS, HEAD_R,
  makeStick, blinkAt, talking, signText, makeBoard, redrawBoard, glowSprite, makePuffs, burst,
  P, cam, makeRig, installFrames, octx,
} from "../lib/core.js";

const PI = Math.PI;

// ================================================================== moods
Object.assign(MOODS, {
  shed: { top: 0x3a3026, bot: 0x4a3c30, sun: 0xd8e8ff, sunI: 1.9, sunDir: [-4, 9, 7], hemiS: 0xd8e4f0, hemiG: 0x4a3a2a, hemiI: 1.05, fog: 0x3a3026, fogN: 18, fogF: 50, exp: 1.0, sunSky: [0, 1, 0], stars: 0 },
  shedDark: { top: 0x1e1a18, bot: 0x2a2420, sun: 0xa8b8d8, sunI: 1.6, sunDir: [-4, 9, 7], hemiS: 0x8090a8, hemiG: 0x2a2018, hemiI: 0.9, fog: 0x1e1a18, fogN: 18, fogF: 50, exp: 1.05, sunSky: [0, 1, 0], stars: 0 },
  street: { top: 0x8aa0b8, bot: 0xd8e0e8, sun: 0xfff4e4, sunI: 2.2, sunDir: [-6, 10, 8], hemiS: 0xe0e8f4, hemiG: 0x6a6a70, hemiI: 1.0, fog: 0xc8d4e0, fogN: 40, fogF: 160, exp: 1.0, sunSky: [-0.5, 0.4, -1], stars: 0 },
  arctic: { top: 0x5a7aa8, bot: 0xc8daf0, sun: 0xffe8d0, sunI: 2.3, sunDir: [8, 5, 6], hemiS: 0xd8e8ff, hemiG: 0x7a8aa0, hemiI: 1.0, fog: 0xc0d0e8, fogN: 40, fogF: 200, exp: 1.0, sunSky: [0.7, 0.15, -1], stars: 0 },
  board: { top: 0x3a2a24, bot: 0x4a382e, sun: 0xfff0d8, sunI: 2.1, sunDir: [-3, 10, 8], hemiS: 0xfff0e0, hemiG: 0x4a3a2a, hemiI: 1.1, fog: 0x3a2a24, fogN: 20, fogF: 60, exp: 1.0, sunSky: [0, 1, 0], stars: 0 },
});

// ================================================================== textures + materials
const T = {};
T.planks = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#7a5a3a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#5a3e24"; g.lineWidth = 4; for (let x = 0; x < w; x += 42) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } speckle(g, w, h, 260, ["#8a6a48", "#6a4a2e"], 1, 3, 0.5); }, [6, 2]);
T.floor = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#5a4430"; g.fillRect(0, 0, w, h); g.strokeStyle = "#3e2e1e"; g.lineWidth = 4; for (let y = 0; y < h; y += 36) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, [8, 8]);
T.snow = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#eef4ff"; g.fillRect(0, 0, w, h); speckle(g, w, h, 400, ["#d6e2f6", "#ffffff"], 1, 4, 0.6); }, [40, 40]);
T.ice = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#cfe4f4"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = 2; const r = mulberry(3); for (let k = 0; k < 20; k++) { g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let j = 0; j < 4; j++) { x += (r() - 0.5) * 80; y += (r() - 0.5) * 80; g.lineTo(x, y); } g.stroke(); } }, [30, 30]);
T.brick = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#8a3a2a"; g.fillRect(0, 0, w, h); g.fillStyle = "#c8b8a8"; for (let y = 0; y < h; y += 32) { g.fillRect(0, y, w, 3); for (let x = (y / 32) % 2 ? 0 : 32; x < w; x += 64) g.fillRect(x, y, 3, 32); } }, [4, 2]);
T.wallpaper = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#4a2a22"; g.fillRect(0, 0, w, h); g.fillStyle = "#5a3428"; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 12, h); }, [8, 2]);
const MAT = {
  metal: M.std(0x9aa4aa, { roughness: 0.35, metalness: 0.6 }),
  dark: M.std(0x22222a, { roughness: 0.6 }),
  wood: new THREE.MeshStandardMaterial({ map: T.planks, roughness: 0.85 }),
  bench: M.std(0x6a4a2e, { roughness: 0.8 }),
  ice: new THREE.MeshStandardMaterial({ color: 0xcfeaff, roughness: 0.1, transparent: true, opacity: 0.7, emissive: 0x4a8ab8, emissiveIntensity: 0.25 }),
  brine: M.std(0x6a9ab8, { roughness: 0.1, metalness: 0.1 }),
  bucket: M.std(0x7a8288, { roughness: 0.4, metalness: 0.5 }),
  white: M.std(0xf4f2ee, { roughness: 0.4 }),
  gold: M.std(0xe8b030, { roughness: 0.35, metalness: 0.6 }),
  table: M.std(0x4a2a18, { roughness: 0.5 }),
  green: M.std(0x2a6a3a, { roughness: 0.6 }),
};

// ================================================================== shared helpers
const own = (ch, parent) => { scene.remove(ch.root); parent.add(ch.root); return ch; };
const adopt = (pool, parent) => pool.forEach((p) => { scene.remove(p.s); parent.add(p.s); });
const face = (ch, t, seed, f) => ch.setFace(Object.assign({}, f, blinkAt(t, seed) && !f.eyes ? { eyes: "closed" } : {}), f.look || { x: 0, y: 0 });
const FR = (tg, d, az, el, fov = 46) => { const a = az * PI / 180, e = el * PI / 180; return cam(tg.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d)), tg.clone(), fov); };
function punch(c, t, tp, amt = 0.2, dur = 0.12) { if (t > tp) c.fov *= 1 - amt * easeOut((t - tp) / dur); return c; }
function zoomIn(c, t, t0, amt = 0.3, dur = 0.28) { const u = clamp((t - t0) / dur); c.fov *= 1 + amt * (1 - easeOut(u)); return c; }
function poseAt(ch, pos, ry, base) { ch.root.visible = true; ch.root.position.copy(pos); ch.root.rotation.set(0, ry, 0); ch.root.updateMatrixWorld(true); ch.pose(P(base)); }
function label(text, w, parent, col = "#ffd23f", ink = "#14213d", size = 0.46) {
  const b = makeBoard(w, 0.5, (g, cw, ch) => { g.fillStyle = col; g.beginPath(); g.roundRect(4, 4, cw - 8, ch - 8, 50); g.fill(); g.lineWidth = 10; g.strokeStyle = ink; g.stroke(); signText(g, text, cw / 2, ch / 2 + 5, ch * size, ink, null); }, { frame: false, glow: 0.7, transparent: true, parent });
  b.visible = false; return b;
}
function showPop(b, t, t0, s = 1) { const p = popIn(t, t0, 0.3); b.visible = p > 0.01; b.scale.setScalar(Math.max(0.01, p) * s); return p; }
const toLocal = (set, v) => v.clone().sub(set.position);

// props
function makeFish(parent, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const bodyM = M.std(0x8a9ab0, { roughness: 0.35, metalness: 0.3 });
  const body = mesh(new THREE.SphereGeometry(0.15, 18, 12), bodyM); body.scale.set(1.6, 0.62, 0.42); g.add(body); withOutline(body, 0.006);
  const belly = mesh(new THREE.SphereGeometry(0.15, 16, 10), M.std(0xe8ecf0, { roughness: 0.4 })); belly.scale.set(1.4, 0.38, 0.36); belly.position.y = -0.03; g.add(belly);
  const tail = mesh(new THREE.ConeGeometry(0.09, 0.14, 4), bodyM); tail.rotation.z = PI / 2; tail.position.x = -0.29; tail.scale.set(1, 1, 0.25); g.add(tail);
  for (const z of [-0.06, 0.06]) { const e = mesh(new THREE.SphereGeometry(0.022, 10, 8), M.std(0x111111)); e.position.set(0.17, 0.025, z); g.add(e); const ew = mesh(new THREE.SphereGeometry(0.03, 10, 8), MAT.white); ew.position.set(0.165, 0.025, z * 0.92); g.add(ew); }
  const frostS = glowSprite(0xdff4ff, 0.0001, TEX.glowWhite, g); frostS.material.opacity = 0.6;
  g.userData = { body, bodyM, tail, frostS, belly };
  g.scale.setScalar(s); return g;
}
function fishState(f, frozen = 0, mush = 0) {
  const d = f.userData;
  d.bodyM.color.setHex(0x8a9ab0).lerp(new THREE.Color(0xcfeaff), frozen * 0.7).lerp(new THREE.Color(0x8a8478), mush);
  d.bodyM.emissive.setHex(0x5a9ad8); d.bodyM.emissiveIntensity = frozen * 0.35 * (1 - mush);
  d.frostS.scale.setScalar(Math.max(0.0001, frozen * 0.55 * (1 - mush)));
  d.body.scale.set(1.6 + mush * 0.6, 0.62 * (1 - mush * 0.7), 0.42 + mush * 0.3); d.belly.visible = mush < 0.5; d.tail.rotation.x = mush * 1.2;
}
function makeFan(parent) {
  const g = new THREE.Group(); parent.add(g);
  const base = cyl(0.14, 0.17, 0.05, MAT.dark, 0, 0.025, 0, g, 20); withOutline(base, 0.005);
  cyl(0.025, 0.025, 0.28, MAT.dark, 0, 0.17, 0, g, 8);
  const head = new THREE.Group(); head.position.set(0, 0.36, 0); g.add(head);
  const motor = mesh(new THREE.SphereGeometry(0.07, 14, 10), MAT.dark); motor.scale.z = 1.4; motor.position.z = -0.06; head.add(motor);
  const blades = new THREE.Group(); blades.position.z = 0.05; head.add(blades);
  for (let k = 0; k < 4; k++) { const b = mesh(new THREE.SphereGeometry(0.1, 12, 8), MAT.gold); b.scale.set(0.45, 1, 0.08); b.position.y = 0.09; const pv = new THREE.Group(); pv.rotation.z = k * PI / 2; pv.add(b); blades.add(pv); }
  for (const r of [0.2, 0.12]) { const ring = mesh(new THREE.TorusGeometry(r, 0.006, 6, 32), MAT.metal); ring.position.z = 0.09; head.add(ring); }
  for (let k = 0; k < 8; k++) { const sp = box(0.006, 0.4, 0.006, MAT.metal, 0, 0, 0.09, head); sp.rotation.z = k * PI / 8; }
  const tag = makeBoard(0.2, 0.12, (gg, w, h) => { gg.fillStyle = "#f4e8c8"; gg.fillRect(0, 0, w, h); signText(gg, "$7", w / 2, h / 2 + 4, h * 0.7, "#c82020", null); }, { frame: false, glow: 0.6, parent: g });
  tag.position.set(0.17, 0.1, 0.1); tag.rotation.z = -0.2;
  g.userData = { blades, head, tag }; return g;
}
const notes = (parent, n, tex, col) => { const arr = []; for (let k = 0; k < n; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: col, transparent: true, depthWrite: false })); s.visible = false; parent.add(s); arr.push(s); } return arr; };
function snowfall(arr, t, o) { arr.forEach((s, k) => { const d = s.userData; s.visible = true; s.position.set(o.x + d.x + 0.3 * Math.sin(t * 0.8 + d.ph) + (o.wind || 0) * ((t * d.sp * 2 + d.ph) % 4), o.y + (((d.y0 - t * d.sp * (o.speed || 1)) % o.h) + o.h) % o.h, o.z + d.z); }); }
function makeSnow(parent, n, spanX, spanZ, h, seed = 5) { const r = mulberry(seed); const arr = []; for (let k = 0; k < n; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glowWhite, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0.85 })); s.userData = { x: (r() - 0.5) * spanX, z: (r() - 0.5) * spanZ, y0: r() * h, sp: 0.5 + r() * 0.6, ph: r() * 6 }; s.scale.setScalar(0.05 + r() * 0.07); parent.add(s); arr.push(s); } return arr; }

// ================================================================== characters
const clarenceOpt = { shirt: 0x6a7a8a, apron: 0xe8e4dc, hat: "cap", hatColor: 0x4a3a2e, shoes: 0x2a1a10, faceBase: { browCol: "#3a2a1a", browW: 12 } };
function suit(col, hat, hatColor, o = {}) { return makeStick(Object.assign({ shirt: col, collar: true, tie: 0x7a1a1a, buttons: 0xd8c890, hat, hatColor, shoes: 0x111111, faceBase: { browCol: "#2a1a10", browW: 13, mustache: true } }, o)); }
function parka(col, o = {}) {
  const ch = makeStick(Object.assign({ shirt: col, belt: 0x3a2a1a, shoes: 0x3a2a1a, hat: "hair", hatColor: 0x1a1a1a, faceBase: { browCol: "#1a1a1a", browW: 13, blush: true } }, o));
  const fur = M.std(0xe8dcc8, { roughness: 1 });
  const hood = mesh(new THREE.SphereGeometry(HEAD_R * 1.22, 24, 16, 0, PI * 2, 0, PI * 0.62), M.std(col, { roughness: 0.9, side: THREE.DoubleSide })); hood.rotation.x = -0.55; hood.position.z = -0.04; ch.headG.add(hood);
  const rim = mesh(new THREE.TorusGeometry(HEAD_R * 1.02, 0.07, 10, 28), fur); rim.position.z = HEAD_R * 0.32; rim.rotation.x = -0.3; ch.headG.add(rim); withOutline(rim, 0.006);
  for (let k = 0; k < 2; k++) { const band = mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.05, 24), fur); band.position.y = k ? -0.02 : 0.02; band.scale.z = 0.85; ch.torso.add(band); band.position.y = 0.03 + k * 0.55; }
  return ch;
}

// ================================================================== 1. the shed (origin)
const shed = new THREE.Group(); scene.add(shed);
{
  const fl = mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshStandardMaterial({ map: T.floor, roughness: 0.9 }), false, true); fl.rotation.x = -PI / 2; shed.add(fl);
  const back = mesh(new THREE.PlaneGeometry(14, 6), MAT.wood); back.position.set(0, 3, -2.2); shed.add(back);
  for (const s of [-1, 1]) { const sd = mesh(new THREE.PlaneGeometry(10, 6), MAT.wood); sd.position.set(s * 3.2, 3, 0); sd.rotation.y = -s * PI / 2; shed.add(sd); }
  const front = mesh(new THREE.PlaneGeometry(14, 6), MAT.wood); front.position.set(0, 3, 4.5); front.rotation.y = PI; shed.add(front);
  const roof = mesh(new THREE.PlaneGeometry(14, 10), MAT.wood); roof.position.set(0, 3.2, 0); roof.rotation.x = PI / 2; shed.add(roof);
  // bench + shelves
  const top = box(2.6, 0.08, 0.8, MAT.bench, 0, 0.9, 0.62, shed); withOutline(top, 0.006);
  for (const [x, z] of [[-1.2, 0.3], [1.2, 0.3], [-1.2, 0.95], [1.2, 0.95]]) box(0.08, 0.9, 0.08, MAT.bench, x, 0.45, z, shed);
  for (const y of [1.7, 2.3]) { const sh = box(2.4, 0.05, 0.35, MAT.bench, 0, y, -2.0, shed); withOutline(sh, 0.005); }
  for (let k = 0; k < 6; k++) { const jar = cyl(0.08, 0.08, 0.22, M.std([0x8ab8d8, 0xd8c88a, 0x9ad89a][k % 3], { roughness: 0.2, transparent: true, opacity: 0.8 }), -1.0 + k * 0.4, 1.84, -2.0, shed, 12); }
  // window with snow outside
  const win = makeBoard(1.0, 0.8, (g, w, h) => { g.fillStyle = "#c8d8ec"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffffff"; const r = mulberry(8); for (let k = 0; k < 50; k++) { g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 3, 0, 7); g.fill(); } g.fillStyle = "#6a4a2e"; g.fillRect(w / 2 - 5, 0, 10, h); g.fillRect(0, h / 2 - 5, w, 10); }, { frame: true, frameMat: MAT.bench, glow: 0.9, parent: shed });
  win.position.set(1.7, 2.1, -2.15);
  // ice blocks + brine buckets on the floor
  for (const [x, z, s] of [[-1.9, 0.2, 0.45], [-2.3, 0.5, 0.4], [-1.95, 0.25, 0.38]]) { const b = box(s, s, s, MAT.ice, x, s / 2 + (x === -1.95 ? 0.45 : 0), z, shed); }
  for (const x of [1.9, 2.4]) { const bk = cyl(0.25, 0.2, 0.45, MAT.bucket, x, 0.225, 0.4, shed, 18); withOutline(bk, 0.005); const br = cyl(0.23, 0.23, 0.01, MAT.brine, x, 0.42, 0.4, shed, 18); }
  const bulb = glowSprite(0xfff0c8, 1.6, TEX.glowWhite, shed); bulb.position.set(0, 2.9, 0.4); bulb.material.opacity = 0.5;
  cyl(0.005, 0.005, 0.3, MAT.dark, 0, 3.05, 0.4, shed, 4); const b2 = mesh(new THREE.SphereGeometry(0.06, 10, 8), M.std(0xfff4d0, { emissive: 0xffe0a0, emissiveIntensity: 1 })); b2.position.set(0, 2.88, 0.4); shed.add(b2);
}
// trays of fish on the bench
const trays = [];
for (const x of [-0.45, 0.45]) {
  const tr = box(0.7, 0.04, 0.45, MAT.metal, x, 0.96, 0.62, shed); withOutline(tr, 0.004);
  const fishes = []; for (let k = 0; k < 3; k++) { const f = makeFish(shed, 0.9); f.position.set(x - 0.2 + k * 0.2, 1.01, 0.62); f.rotation.set(0, PI / 2, 0); fishes.push(f); }
  trays.push({ tr, fishes });
}
const fan = makeFan(shed); fan.position.set(-1.05, 0.94, 0.62); fan.rotation.y = 0.5;
const fanWind = notes(shed, 10, TEX.glowWhite, 0xe8f6ff);
const frostShed = makePuffs(18, TEX.glowWhite, 0xe8f8ff, THREE.AdditiveBlending); adopt(frostShed, shed);
const snowDoor = makeSnow(shed, 60, 2, 1.5, 3, 11);
const popsicle = makeFish(shed, 1.3); { const stick = box(0.03, 0.34, 0.015, M.std(0xd8b880), -0.02, -0.2, 0, popsicle); popsicle.userData.stick = stick; }
const notice = makeBoard(0.9, 1.1, (g, w, h, st) => {
  g.fillStyle = "#f2ead6"; g.fillRect(0, 0, w, h);
  if (st === "due") { signText(g, "BANK NOTICE", w / 2, h * 0.14, h * 0.08, "#1a1a1a", null); for (let k = 0; k < 6; k++) { g.fillStyle = "#b8ac94"; g.fillRect(w * 0.12, h * (0.26 + k * 0.06), w * 0.76, 6); } g.save(); g.translate(w / 2, h * 0.72); g.rotate(-0.18); g.strokeStyle = "#d82020"; g.lineWidth = 12; g.strokeRect(-w * 0.42, -h * 0.09, w * 0.84, h * 0.18); signText(g, "PAST DUE", 0, 6, h * 0.12, "#d82020", null); g.restore(); }
  else { signText(g, "NOTICE", w / 2, h * 0.14, h * 0.09, "#1a1a1a", null); for (let k = 0; k < 6; k++) { g.fillStyle = "#b8ac94"; g.fillRect(w * 0.12, h * (0.26 + k * 0.06), w * 0.76, 6); } if (st === "broke") { g.save(); g.translate(w / 2, h * 0.7); g.rotate(-0.15); g.strokeStyle = "#d82020"; g.lineWidth = 12; g.strokeRect(-w * 0.44, -h * 0.09, w * 0.88, h * 0.18); signText(g, "BANKRUPT", 0, 6, h * 0.12, "#d82020", null); g.restore(); } }
}, { frame: false, glow: 0.5, parent: shed, state: "" });
const clar = own(makeStick(clarenceOpt), shed);
const investor = own(suit(0x3a2a4a, "top", 0x1a1a1a), shed);
const banker = own(suit(0x5a5a62, "bowler", 0x2a2a2a, { tie: 0x2a2a2a }), shed);
const doorG = new THREE.Group(); shed.add(doorG); doorG.position.set(-2.1, 0, -2.18);
{ const fr = box(1.0, 2.2, 0.08, MAT.bench, 0, 1.1, 0, doorG); withOutline(fr, 0.005); const open = makeBoard(0.84, 2.0, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#b8c8dc"); gr.addColorStop(1, "#eef4fc"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { frame: false, glow: 1.0, parent: doorG }); open.position.set(0, 1.05, 0.02); }
const C = V(0, 0, 0);
function shedBase(t) {
  investor.root.visible = false; banker.root.visible = false; popsicle.visible = false; notice.visible = false;
  snowDoor.forEach((s) => (s.visible = false)); fanWind.forEach((s) => (s.visible = false)); frostShed.forEach((p) => (p.s.visible = false));
  trays.forEach((tr) => tr.fishes.forEach((f) => fishState(f, 1, 0)));
  fan.userData.blades.rotation.z = -t * 18; fan.userData.head.rotation.y = 0.35 * Math.sin(t * 1.2);
}
function fanBlow(t, speed = 1) {
  fan.userData.blades.rotation.z = -t * 18 * speed;
  const o = fan.position.clone().add(V(0, 0.36, 0)); const dir = V(Math.sin(fan.rotation.y + fan.userData.head.rotation.y), 0, Math.cos(fan.rotation.y + fan.userData.head.rotation.y));
  fanWind.forEach((s, k) => { const u = ((t * 1.6 * speed + k / fanWind.length) % 1); s.visible = true; s.position.copy(o).addScaledVector(dir, 0.15 + u * 1.4).add(V(Math.sin(k * 2.3) * 0.12 * u, Math.cos(k * 1.7) * 0.1 * u, 0)); s.scale.set(0.12 + u * 0.18, 0.03, 1); s.material.opacity = 0.55 * Math.sin(PI * u); });
}
// Clarence at the bench (facing +z)
function clarAt(t, f, o = {}) {
  const work = o.work ?? true, ph = Math.sin(t * (o.fast ? 16 : 9));
  const base = work ? { lh: [-0.25, 1.05 + 0.03 * ph, 0.5], rh: [0.25, 1.05 - 0.03 * ph, 0.52], lean: 0.18, nod: 0.25 } : { lh: [-0.3, 0.98, 0.1], rh: [0.3, 0.98, 0.1] };
  poseAt(clar, o.pos || C, o.ry || 0, Object.assign(base, o.extra || {}));
  if (o.lift) clar.root.position.y += o.lift;
  face(clar, t, 0.3, f);
}

// ================================================================== 2. the snowy street (0,0,300)
const SP = V(0, 0, 300);
const street = new THREE.Group(); street.position.copy(SP); scene.add(street);
const SW = (x, y, z) => SP.clone().add(V(x, y, z));
{
  const gnd = mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ map: T.snow, roughness: 0.9 }), false, true); gnd.rotation.x = -PI / 2; street.add(gnd);
  // Clarence's tiny shed (left)
  const sh = new THREE.Group(); sh.position.set(-3.0, 0, -3); street.add(sh);
  const b = box(2.2, 2.0, 2.0, MAT.wood, 0, 1.0, 0, sh); withOutline(b, 0.012);
  const rf = mesh(new THREE.ConeGeometry(1.75, 0.9, 4), M.std(0x4a3a2a)); rf.rotation.y = PI / 4; rf.position.y = 2.45; rf.scale.z = 0.85; sh.add(rf); withOutline(rf, 0.01);
  const sn = mesh(new THREE.ConeGeometry(1.5, 0.4, 4), M.std(0xf4f8ff)); sn.rotation.y = PI / 4; sn.position.y = 2.75; sn.scale.z = 0.85; sh.add(sn);
  box(0.6, 1.2, 0.04, M.std(0x3a2a1a), -0.4, 0.6, 1.01, sh);
  const sgn = makeBoard(1.2, 0.3, (g, w, h) => { g.fillStyle = "#f2ead6"; g.fillRect(0, 0, w, h); signText(g, "C. BIRDSEYE", w / 2, h / 2 + 3, h * 0.55, "#2a1a10", null); }, { frame: true, frameMat: MAT.bench, glow: 0.4, parent: sh }); sgn.position.set(0.3, 1.65, 1.04);
  // the rival's big warehouse (right)
  const wh = new THREE.Group(); wh.position.set(4.2, 0, -5); street.add(wh);
  const wb = mesh(new THREE.BoxGeometry(6.5, 4.6, 4), new THREE.MeshStandardMaterial({ map: T.brick, roughness: 0.9 })); wb.position.y = 2.3; wh.add(wb); withOutline(wb, 0.015);
  const big = makeBoard(5.2, 1.0, (g, w, h) => { g.fillStyle = "#14213d"; g.fillRect(0, 0, w, h); signText(g, "FROZEN FISH · BY THE TON", w / 2, h / 2 + 4, h * 0.42, "#ffd23f", null); }, { frame: true, frameMat: MAT.gold, glow: 0.7, parent: wh }); big.position.set(0, 3.9, 2.05);
  box(2.4, 2.4, 0.05, M.std(0x5a5a62), -1.2, 1.2, 2.02, wh);
  for (let k = 0; k < 7; k++) { const cr = box(0.7, 0.45, 0.5, MAT.bench, 1.0 + (k % 3) * 0.75, 0.23 + Math.floor(k / 3) * 0.46, -1.3 + (k % 2) * 0.1, street); withOutline(cr, 0.006); }
}
const rival = own(suit(0x8a2a2a, "bowler", 0x1a1a1a, { vest: 0xe8d8b0, tie: 0x1a1a1a }), street);
const lounge = new THREE.Group(); street.add(lounge); lounge.position.set(2.7, 0, -1.5);
{ const seat = box(0.6, 0.06, 1.1, M.std(0x2a7a5a), 0, 0.06, 0, lounge); seat.rotation.x = 0; const backr = box(0.6, 0.6, 0.06, M.std(0x2a7a5a), 0, 0.35, -0.5, lounge); backr.rotation.x = -0.4;
  const um = mesh(new THREE.ConeGeometry(0.9, 0.35, 8, 1, true), M.std(0xe84a3a, { side: THREE.DoubleSide })); um.position.set(0.3, 1.7, -0.3); lounge.add(um); cyl(0.02, 0.02, 1.6, MAT.dark, 0.3, 0.85, -0.3, lounge, 6); }
const rivalSign = makeBoard(1.3, 0.55, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); signText(g, "SLOW & STEADY!", w / 2, h * 0.36, h * 0.24, "#c82020", null); signText(g, "no fancy fans", w / 2, h * 0.72, h * 0.18, "#14213d", null); }, { frame: true, frameMat: MAT.bench, glow: 0.6, parent: street });
rivalSign.position.set(1.0, 2.3, -1.1); rivalSign.rotation.y = 0.2; cyl(0.025, 0.025, 2.0, MAT.bench, 1.0, 1.0, -1.15, street, 6);
const rivalFish = makeFish(street, 1.2);
const popcorn = new THREE.Group(); street.add(popcorn); { const bx = cyl(0.09, 0.07, 0.2, M.std(0xe8e8e8), 0, 0, 0, popcorn, 10); withOutline(bx, 0.004); for (let k = 0; k < 4; k++) cyl(0.092, 0.072, 0.2, M.std(0xd82020), 0, 0, 0, popcorn, 10).scale.set(0.2, 1.01, 1.04) ; for (let k = 0; k < 9; k++) { const p = mesh(new THREE.SphereGeometry(0.03, 8, 6), M.std(0xfff4c8)); p.position.set(Math.sin(k * 2.1) * 0.05, 0.11 + (k % 3) * 0.02, Math.cos(k * 2.1) * 0.05); popcorn.add(p); } }
const snowSt = makeSnow(street, 140, 14, 8, 7, 3);
const RIV = SW(1.9, 0, -0.9);
function streetBase(t) { rivalFish.visible = false; snowfall(snowSt, t, { x: 0, y: 0, z: -1, h: 7 }); }
function rivalAt(t, f, o = {}) {
  poseAt(rival, RIV.clone().sub(SP), o.ry ?? -0.25, { lh: o.toss ? [-0.32, 1.6, 0.25] : [-0.18, 1.12, 0.3], rh: o.eat ? [0.06, 1.68 + 0.04 * Math.sin(t * 9), 0.3] : (o.rh || [0.3, 0.98, 0.1]), lean: -0.08 });
  popcorn.visible = !o.toss; popcorn.position.copy(rival.handWorld("l")).sub(SP).add(V(0.02, 0.06, 0.04));
  face(rival, t, 0.6, f);
}

// ================================================================== 3. frozen Labrador (300,0,0)
const LP = V(300, 0, 0);
const lab = new THREE.Group(); lab.position.copy(LP); scene.add(lab);
const LW = (x, y, z) => LP.clone().add(V(x, y, z));
{
  const gnd = mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ map: T.ice, roughness: 0.4 }), false, true); gnd.rotation.x = -PI / 2; lab.add(gnd);
  const hole = mesh(new THREE.CircleGeometry(0.42, 24), M.std(0x0a2a4a, { roughness: 0.05 })); hole.rotation.x = -PI / 2; hole.position.set(0, 0.012, 0.6); lab.add(hole);
  const rim = mesh(new THREE.TorusGeometry(0.44, 0.06, 8, 28), M.std(0xf4faff)); rim.rotation.x = PI / 2; rim.position.set(0, 0.02, 0.6); lab.add(rim);
  const mm = M.std(0x8a9ab8, { roughness: 0.9 }), cap2 = M.std(0xffffff);
  const r = mulberry(17); for (let k = 0; k < 10; k++) { const x = -70 + k * 15 + r() * 6, h = 10 + r() * 12, z = -60 - r() * 10; const m = mesh(new THREE.ConeGeometry(9 + r() * 5, h, 5), mm, false, false); m.position.set(x, h / 2 - 1, z); lab.add(m); const c = mesh(new THREE.ConeGeometry(4.6, h * 0.36, 5), cap2, false, false); c.position.set(x, h - 1 - h * 0.18, z + 0.3); lab.add(c); }
  // sled + camp
  const sled = box(1.4, 0.12, 0.5, MAT.bench, 2.4, 0.18, -0.6, lab); withOutline(sled, 0.006); for (const z of [-0.85, -0.35]) box(1.6, 0.04, 0.04, MAT.bench, 2.4, 0.04, z, lab);
  const fire = glowSprite(0xff9a3a, 0.9, TEX.glowWhite, lab); fire.position.set(-2.0, 0.35, 0.9); lab.userData.fire = fire;
  for (let k = 0; k < 4; k++) { const lg = cyl(0.04, 0.04, 0.5, MAT.bench, -2.0, 0.06, 0.9, lab, 6); lg.rotation.z = PI / 2; lg.rotation.y = k * PI / 4; }
}
const inuit = [own(parka(0x7a4a2a), lab), own(parka(0x5a3a2a, { hatColor: 0x2a1a10 }), lab)];
const youngC = own(parka(0x8a2a2a, { hatColor: 0x4a3a2e, faceBase: { browCol: "#3a2a1a", browW: 12 } }), lab);
const labFish = makeFish(lab, 1.4);
const pan = new THREE.Group(); lab.add(pan); { const p = cyl(0.22, 0.2, 0.05, MAT.dark, 0, 0, 0, pan, 20); const hdl = box(0.35, 0.025, 0.04, MAT.dark, 0.38, 0, 0, pan); }
const panFish = makeFish(lab, 1.0);
const thermo = makeBoard(0.45, 1.5, (g, w, h, st) => {
  const v = +st || 0; g.fillStyle = "#f4f0e6"; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 40); g.fill(); g.lineWidth = 8; g.strokeStyle = "#14213d"; g.stroke();
  g.fillStyle = "#ffffff"; g.fillRect(w / 2 - 14, h * 0.08, 28, h * 0.74); g.strokeStyle = "#14213d"; g.lineWidth = 4; g.strokeRect(w / 2 - 14, h * 0.08, 28, h * 0.74);
  const top = h * 0.82 - h * 0.7 * (1 - v); g.fillStyle = "#2a6ae8"; g.fillRect(w / 2 - 10, top, 20, h * 0.82 - top); g.beginPath(); g.arc(w / 2, h * 0.87, 34, 0, 7); g.fill(); g.stroke();
  for (let k = 0; k <= 6; k++) { g.fillStyle = "#14213d"; g.fillRect(w / 2 + 18, h * (0.1 + k * 0.115), 24, 5); }
  signText(g, v > 0.95 ? "-40°" : Math.round(lerp(0, -40, v)) + "°", w / 2, h * 0.04 + 30, 48, "#2a6ae8", "#ffffff");
}, { frame: false, glow: 0.7, parent: lab, state: "0", transparent: true });
thermo.position.set(-1.7, 1.45, -0.5);
const frostLab = makePuffs(18, TEX.glowWhite, 0xe8f8ff, THREE.AdditiveBlending); adopt(frostLab, lab);
const sparkLab = makePuffs(14, TEX.glowWhite, 0xfff0b0, THREE.AdditiveBlending); adopt(sparkLab, lab);
const snowLab = makeSnow(lab, 120, 10, 8, 6, 9);
const lblLab = label("LABRADOR · YEARS EARLIER", 2.8, lab, "#ffffff", "#14213d", 0.4);
const lblMonths = label("MONTHS LATER…", 2.0, lab, "#ffd23f", "#14213d", 0.44);
const HOLE = V(0, 0, 0.6);
function labBase(t) {
  labFish.visible = false; pan.visible = false; panFish.visible = false; thermo.visible = false; lblLab.visible = false; lblMonths.visible = false;
  frostLab.forEach((p) => (p.s.visible = false)); sparkLab.forEach((p) => (p.s.visible = false));
  snowfall(snowLab, t, { x: 0, y: 0, z: 0, h: 6, wind: 0.5, speed: 1.4 }); lab.userData.fire.scale.setScalar(0.8 + 0.15 * Math.sin(t * 13));
}
function inuitAt(t, pull = 0) {
  // fisherman 0 crouches at the hole and pulls the line; fisherman 1 stands with a spear
  poseAt(inuit[0], V(-0.55, 0, 0.55), PI / 2, { hipY: 0.5, lf: [-0.14, 0.04, 0.3], rf: [0.16, 0.04, 0.25], lh: [-0.05, lerp(0.55, 1.2, pull), 0.45], rh: [0.08, lerp(0.5, 1.05, pull), 0.5], lean: 0.25, nod: 0.2, kpole: [0, 0, 1] });
  face(inuit[0], t, 0.2, { eyes: "happy", mouth: "smile", brow: 0.3 });
  poseAt(inuit[1], V(0.75, 0, 0.0), -0.6, { lh: [-0.3, 1.0, 0.1], rh: [0.3, 1.4, 0.2] });
  face(inuit[1], t, 0.8, { eyes: "dot", mouth: "smile", brow: 0.2, look: { x: -0.5, y: -0.4 } });
}

// ================================================================== 4. the food giant's boardroom (-300,0,0)
const BP = V(-300, 0, 0);
const room = new THREE.Group(); room.position.copy(BP); scene.add(room);
const BW = (x, y, z) => BP.clone().add(V(x, y, z));
{
  const fl = mesh(new THREE.PlaneGeometry(20, 14), M.std(0x5a2a22, { roughness: 0.9 }), false, true); fl.rotation.x = -PI / 2; room.add(fl);
  const back = mesh(new THREE.PlaneGeometry(20, 7), new THREE.MeshStandardMaterial({ map: T.wallpaper, roughness: 0.9 })); back.position.set(0, 3.5, -3); room.add(back);
  for (const s of [-1, 1]) { const sd = mesh(new THREE.PlaneGeometry(14, 7), new THREE.MeshStandardMaterial({ map: T.wallpaper, roughness: 0.9 })); sd.position.set(s * 5, 3.5, 0); sd.rotation.y = -s * PI / 2; room.add(sd); }
  const tb = box(3.2, 0.1, 1.2, MAT.table, 0, 0.8, 0.4, room); withOutline(tb, 0.008); for (const [x, z] of [[-1.4, -0.05], [1.4, -0.05], [-1.4, 0.85], [1.4, 0.85]]) box(0.1, 0.8, 0.1, MAT.table, x, 0.4, z, room);
  const portrait = makeBoard(1.1, 1.3, (g, w, h) => { g.fillStyle = "#2a3a2a"; g.fillRect(0, 0, w, h); g.fillStyle = "#e8e0d0"; g.beginPath(); g.arc(w / 2, h * 0.42, w * 0.22, 0, 7); g.fill(); g.fillStyle = "#1a1a1a"; g.fillRect(w * 0.28, h * 0.62, w * 0.44, h * 0.38); }, { frame: true, frameMat: MAT.gold, glow: 0.4, parent: room }); portrait.position.set(-3.2, 2.8, -2.95);
  const chand = glowSprite(0xffe8b8, 2.6, TEX.glowWhite, room); chand.position.set(0, 3.6, 0.4); chand.material.opacity = 0.45;
}
const chart = makeBoard(3.0, 2.0, (g, w, h, st) => {
  const [mode, us] = (st || "slow:0").split(":"); const u = +us;
  g.fillStyle = "#1e3a2e"; g.fillRect(0, 0, w, h);
  signText(g, mode === "slow" ? "SLOW FREEZE" : "FAST FREEZE", w / 2, h * 0.1, h * 0.09, mode === "slow" ? "#ff8a7a" : "#8affc8", null);
  // a grid of meat cells
  const cols = 6, rows = 4, cw = w * 0.13, chh = h * 0.16, ox = w / 2 - cols * cw / 2, oy = h * 0.22;
  const r = mulberry(4);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = ox + i * cw, y = oy + j * chh; g.fillStyle = "#e89a8a"; g.strokeStyle = "#7a2a2a"; g.lineWidth = 5;
    const torn = mode === "slow" && u > 0.6 && r() < (u - 0.6) * 2.4;
    g.beginPath(); if (torn) { g.moveTo(x + 8, y + 8); g.lineTo(x + cw * 0.5, y + 22); g.lineTo(x + cw - 8, y + 6); g.lineTo(x + cw - 20, y + chh * 0.5); g.lineTo(x + cw - 6, y + chh - 8); g.lineTo(x + cw * 0.4, y + chh - 24); g.lineTo(x + 6, y + chh - 6); g.lineTo(x + 18, y + chh * 0.5); } else g.roundRect(x + 6, y + 6, cw - 12, chh - 12, 18);
    g.closePath(); g.fill(); g.stroke();
  }
  // ice crystals between cells
  const n = mode === "slow" ? 7 : 60, sz = mode === "slow" ? 90 : 14;
  for (let k = 0; k < n; k++) {
    const x = ox + r() * cols * cw, y = oy + r() * rows * chh, s = sz * clamp(u * 1.6 - k / n * 0.5) * (0.7 + r() * 0.6);
    if (s < 2) continue; g.save(); g.translate(x, y); g.rotate(r() * 3); g.strokeStyle = "#eaf8ff"; g.lineWidth = mode === "slow" ? 9 : 4;
    for (let a = 0; a < 6; a++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a * PI / 3) * s, Math.sin(a * PI / 3) * s); g.stroke(); if (mode === "slow") { g.beginPath(); g.moveTo(Math.cos(a * PI / 3) * s * 0.6, Math.sin(a * PI / 3) * s * 0.6); g.lineTo(Math.cos(a * PI / 3 + 0.5) * s * 0.85, Math.sin(a * PI / 3 + 0.5) * s * 0.85); g.stroke(); } }
    g.restore();
  }
}, { frame: true, frameMat: MAT.table, glow: 0.8, parent: room, state: "slow:0" });
chart.scale.setScalar(0.8);
chart.position.set(2.3, 2.6, -2.9);
const check = makeBoard(1.8, 0.8, (g, w, h) => {
  g.fillStyle = "#e8f4e0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#2a6a3a"; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, h - 24);
  signText(g, "PAY TO: C. BIRDSEYE", w * 0.36, h * 0.24, h * 0.1, "#1a3a2a", null);
  signText(g, "$22,000,000", w / 2, h * 0.56, h * 0.26, "#1a6a2a", "#ffffff");
  signText(g, "1929", w * 0.86, h * 0.86, h * 0.1, "#1a3a2a", null);
}, { frame: false, glow: 0.6, parent: room });
const plates = [-0.55, 0.55].map((x) => { const g = new THREE.Group(); g.position.set(x, 0.86, 0.45); room.add(g); const p = cyl(0.3, 0.26, 0.03, MAT.white, 0, 0, 0, g, 24); withOutline(p, 0.004); const dome = mesh(new THREE.SphereGeometry(0.27, 20, 12, 0, PI * 2, 0, PI / 2), M.std(0xd8dde2, { roughness: 0.25, metalness: 0.35 })); g.add(dome); withOutline(dome, 0.005); const f = makeFish(g, 1.2); f.position.y = 0.06; return { g, dome, f }; });
const mushPuddle = mesh(new THREE.CircleGeometry(0.22, 20), M.std(0x8a8270, { roughness: 0.3 })); mushPuddle.rotation.x = -PI / 2; plates[0].g.add(mushPuddle); mushPuddle.position.y = 0.02;
const exec = own(suit(0x1a2a4a, "hair", 0xb8b8b8, { bowtie: 0x8a1a1a, tie: undefined }), room);
const clarB = own(makeStick(Object.assign({}, clarenceOpt, { apron: undefined, collar: true, tie: 0x2a3a6a })), room);
const rivalB = own(suit(0x8a2a2a, "bowler", 0x1a1a1a, { vest: 0xe8d8b0, tie: 0x1a1a1a }), room);
const sparkB = makePuffs(16, TEX.glowWhite, 0xfff0b0, THREE.AdditiveBlending); adopt(sparkB, room);
const cash = []; { const r = mulberry(22); for (let k = 0; k < 40; k++) { const m = box(0.22, 0.004, 0.1, M.std(0x6ab86a, { emissive: 0x2a6a2a, emissiveIntensity: 0.3 }), 0, 0, 0, room); m.userData = { x: (r() - 0.5) * 3, z: (r() - 0.5) * 1.6, y0: r() * 3, sp: 0.6 + r() * 0.5, rx: r() * 6 }; m.visible = false; cash.push(m); } }
function cashRain(t, t0, cx = 0) { cash.forEach((m) => { const d = m.userData; if (t < t0) { m.visible = false; return; } m.visible = true; m.position.set(cx + d.x + 0.2 * Math.sin(t * 2 + d.rx), 3.2 - (((t - t0) * d.sp + d.y0 * 0.3) % 3.4), 0.4 + d.z); m.rotation.set(t * 2 + d.rx, d.rx, Math.sin(t * 3 + d.rx) * 0.6); }); }
function roomBase(t) {
  check.visible = false; cash.forEach((m) => (m.visible = false)); sparkB.forEach((p) => (p.s.visible = false)); mushPuddle.visible = false;
  plates.forEach((p) => { p.dome.visible = true; p.dome.position.set(0, 0, 0); fishState(p.f, 0, 0); p.f.rotation.set(0, 0, 0); p.f.position.set(0, 0.06, 0); });
  exec.root.visible = false; clarB.root.visible = false; rivalB.root.visible = false;
}
function domesUp(t, t0) { plates.forEach((p, i) => { const u = sstep(t0 + i * 0.1, t0 + i * 0.1 + 0.35, t); p.dome.position.y = u * 0.9; p.dome.position.x = u * (i ? 0.3 : -0.3); p.dome.visible = u < 0.98; }); }
const EX = V(0, 0, -0.45), CB = V(0.75, 0, 1.45), RB = V(-0.75, 0, 1.45);
function boardCast(t, fE, fC, fR, o = {}) {
  poseAt(exec, EX.clone(), 0, o.exec || { lh: [-0.25, 1.0, 0.45], rh: [0.25, 1.0, 0.45], lean: 0.15 }); face(exec, t, 0.4, fE);
  poseAt(clarB, CB.clone(), PI + 0.15, o.clar || {}); face(clarB, t, 0.2, fC);
  poseAt(rivalB, RB.clone(), PI - 0.15, o.rival || { lh: [-0.3, 0.98, 0.1], rh: [0.3, 0.98, 0.1] }); face(rivalB, t, 0.7, fR);
}

// ================================================================== story times
const CUT = (n) => LS(n) - 0.1;
const tFroze = wt("froze", 1), tFan = wt("fan", 1), tTiny = wt("tiny", 1), tAfter = wt("after", 1), tBroke = wt("broke", 1);
const tGrabs = wt("grabs", 2), tI2 = wt("i", 2), tPopsicle2 = wt("popsicle", 2);
const tLook = wt("look", 3), tFaster3 = wt("faster", 3);
const tRival4 = wt("rival", 4), tTon = wt("ton", 4);
const tFight = wt("fight", 5), tMush5 = wt("mush", 5);
const tSure = wt("sure", 6);
const tLabrador = wt("labrador", 7), tInuit = wt("inuit", 7);
const tForty = wt("forty", 8), tFish8 = wt("fish", 8), tFroze8 = wt("froze", 8), tSolid = wt("solid", 8);
const tThawed = wt("thawed", 9), tFresh = wt("freshcaught", 9);
const tBank = wt("bank", 10), tLoans = wt("loans", 10);
const tOne = wt("one", 11), tFaster11 = wt("faster", 11);
const tThaws = wt("thaws", 12), tSide = wt("side", 12, "start", 0);
const tCollapses = wt("collapses", 13), tGrey = wt("grey", 13);
const tTastes = wt("tastes", 14), tCaught = wt("caught", 14);
const tCrystals15 = wt("crystals", 15), tShred = wt("shred", 15);
const tTiny16 = wt("tiny", 16), tSurvives = wt("survives", 16);
const tMillion = wt("million", 17);
const tPopsicle18 = wt("popsicle", 18);

// ================================================================== shots: the shed
const clarCam = (d, az = 0, el = 6, fov = 40, x = 0) => FR(V(x, 1.4, 0.1), d + 1.9, az, el, fov);
// 1a: freezing fish, tongue out, frost burst, fan in his hair
const rig1a = makeRig([{ t: -0.1, c: FR(V(-0.35, 1.25, 0.4), 2.7, 16, 12, 42) }, { t: tFan, c: FR(V(-0.35, 1.28, 0.4), 2.3, 10, 10, 42) }]);
function setup1a(t) {
  shedBase(t); fanBlow(t, 1.6); clarAt(t, { eyes: "squint", mouth: "tongue", brow: -0.5 }, { fast: true });
  trays[0].fishes.forEach((f, k) => fishState(f, clamp((t - tFroze + 0.1 - k * 0.1) / 0.3), 0));
  burst(frostShed, t, tFroze - 0.05, V(-0.45, 1.05, 0.62), { life: 0.9, spread: 0.45, rise: 0.35, size: 0.12, op: 0.9, stagger: 0.3 });
  return { ...zoomIn(rig1a(t), t, -0.1, 0.2, 0.35), mood: "shed", center: C, shadow: 3 };
}
// 1b: the $7 fan
const rig1b = makeRig([{ t: tFan - 0.15, c: FR(V(-1.05, 1.2, 0.62), 1.5, 30, 6, 42) }, { t: tTiny, c: FR(V(-1.05, 1.2, 0.62), 1.25, 22, 6, 42) }]);
function setup1b(t) { shedBase(t); fanBlow(t, 1.6); clarAt(t, { eyes: "squint", mouth: "tongue" }, { fast: true }); return { ...punch(rig1b(t), t, tFan - 0.04, 0.14, 0.12), mood: "shed", center: C, shadow: 3 }; }
// 1c: the tiny shed outside, snowing
const rig1c = makeRig([{ t: tTiny - 0.15, c: FR(SW(-2.9, 1.4, -3), 5.2, 18, 10, 46) }, { t: tAfter, c: FR(SW(-2.9, 1.4, -3), 6.4, 22, 12, 46) }]);
function setup1c(t) { streetBase(t); rival.root.visible = false; return { ...rig1c(t), mood: "street", center: SW(-3, 0, -3), shadow: 6 }; }
// 1d: BANKRUPT
const rig1d = makeRig([{ t: tAfter - 0.15, c: FR(V(-0.5, 1.25, -2.0), 2.1, 8, 0, 42) }, { t: CUT(2) + 0.1, c: FR(V(-0.5, 1.25, -2.0), 1.75, 4, 0, 42) }]);
function setup1d(t) { shedBase(t); clar.root.visible = false; notice.visible = true; notice.position.set(-0.5, 1.5, -2.16); redrawBoard(notice, t > tBroke - 0.05 ? "broke" : ""); return { ...punch(rig1d(t), t, tBroke - 0.04, 0.16, 0.1), mood: "shed", center: C, shadow: 3 }; }
// 2a: investor grabs him by the collar (two-shot)
const INV = V(1.02, 0, 0.12);
function investorGrab(t, lift, shout) {
  const chest = clar.root.localToWorld(V(0, 1.42, 0.16));
  // investor faces -x; express hand targets in his local frame
  poseAt(investor, INV, -PI / 2, {});
  const toL = (w) => investor.root.worldToLocal(w.clone());
  const sh = 0.04 * Math.sin(t * 22) * (shout ? 1 : 0);
  const lh = toL(chest.clone().add(V(0, sh, 0.07))), rh = toL(chest.clone().add(V(0, sh, -0.07)));
  investor.pose(P({ lh: [lh.x, lh.y, lh.z], rh: [rh.x, rh.y, rh.z], lean: 0.12, lpole: [-0.6, -0.6, 0], rpole: [0.6, -0.6, 0] }));
  face(investor, t, 0.5, shout ? { eyes: "wide", mouth: Math.floor(t * 9) % 2 ? "shout" : "teeth", brow: -1.0 } : { eyes: "squint", mouth: "frown", brow: -0.9 });
}
const rig2a = makeRig([{ t: CUT(2) - 0.1, c: FR(V(0.55, 1.4, 0.1), 4.6, 8, 4, 44) }, { t: tI2, c: FR(V(0.55, 1.42, 0.1), 4.1, 4, 4, 44) }]);
function setup2a(t) {
  shedBase(t); fanBlow(t, 1);
  const g = sstep(tGrabs - 0.1, tGrabs + 0.2, t);
  clarAt(t, { eyes: "dot", mouth: "flat", brow: 0, look: { x: 0, y: -0.6 } }, { work: true, ry: 0.15 * g, lift: 0.1 * g });
  investorGrab(t, g, false);
  if (g < 0.01) investor.pose(P({ lh: [-0.3, 0.98, 0.1], rh: [0.3, 0.98, 0.1] }));
  return { ...punch(rig2a(t), t, tGrabs - 0.04, 0.12, 0.1), mood: "shed", center: C, shadow: 4 };
}
// 2b: investor's face, shouting
const invCam = (d, az = -60, el = 4, fov = 40) => FR(INV.clone().add(V(0, 1.38, 0)), d + 1.9, az, el, fov);
const rig2b = makeRig([{ t: tI2 - 0.15, c: invCam(1.5, -30, 3) }, { t: tPopsicle2, c: invCam(1.2, -24, 3) }]);
function setup2b(t) { shedBase(t); clarAt(t, { eyes: "dot", mouth: "flat", look: { x: 0, y: -0.6 } }, { ry: 0.15, lift: 0.1 }); investorGrab(t, 1, true); return { ...zoomIn(rig2b(t), t, tI2 - 0.1, 0.14, 0.2), mood: "shed", center: C, shadow: 3 }; }
// 2c: "fish popsicle" gag insert
const rig2c = makeRig([{ t: tPopsicle2 - 0.15, c: FR(V(0.1, 1.25, 0.75), 1.8, 10, 4, 40) }, { t: CUT(3) + 0.1, c: FR(V(0.1, 1.25, 0.75), 1.5, 6, 4, 40) }]);
function setup2c(t) {
  shedBase(t); clarAt(t, { eyes: "dot", mouth: "flat" }, { work: false }); popsicle.visible = true; popsicle.position.set(0.1, 1.5 + 0.03 * Math.sin(t * 6), 0.75); popsicle.rotation.set(0, 0, PI / 2 + 0.2 * Math.sin(t * 5)); fishState(popsicle, 1, 0);
  return { ...punch(rig2c(t), t, tPopsicle2 - 0.04, 0.14, 0.1), mood: "shed", center: C, shadow: 3 };
}
// 3: doesn't look up... "Faster." (cranks the fan)
const rig3 = makeRig([{ t: CUT(3) - 0.1, c: clarCam(1.6, 14, 8) }, { t: tFaster3, c: clarCam(1.2, 8, 8) }, { t: CUT(4) + 0.1, c: clarCam(1.1, 6, 8) }]);
function setup3(t) {
  shedBase(t); const fast = t > tFaster3 - 0.05; fanBlow(t, fast ? 2.6 : 1.2);
  clarAt(t, fast ? { eyes: "smug", mouth: "flat", brow: -0.3, look: { x: 0, y: -0.4 } } : { eyes: "dot", mouth: "flat", look: { x: 0, y: -0.7 } }, { fast, extra: fast ? { lh: [-0.42, 1.08, 0.45] } : {} });
  investorGrab(t, 1, false); investor.root.visible = t < tLook;
  burst(frostShed, t, tFaster3, V(-0.2, 1.05, 0.62), { life: 0.9, spread: 0.5, rise: 0.4, size: 0.12, op: 0.9, stagger: 0.3 });
  return { ...punch(rig3(t), t, tFaster3 - 0.04, 0.12, 0.1), mood: "shed", center: C, shadow: 3 };
}
// 10: the bank calls in his loans (banker at the door, snow blowing in)
const rig10 = makeRig([{ t: CUT(10) - 0.1, c: FR(V(-1.3, 1.6, -1.1), 3.8, 24, 6, 46) }, { t: tLoans, c: FR(V(-1.3, 1.6, -1.1), 3.2, 18, 6, 44) }]);
function setup10(t) {
  shedBase(t); fanBlow(t, 1);
  clarAt(t, t > tBank ? { eyes: "wide", mouth: "o", brow: 0.9, sweat: true, look: { x: -0.7, y: 0 } } : { eyes: "dot", mouth: "flat" }, { work: t < tBank, ry: t > tBank ? -0.5 : 0 });
  poseAt(banker, V(-2.0, 0, -1.6), 0.6, { rh: [0.3, 1.35, 0.35], lh: [-0.3, 0.98, 0.1] }); face(banker, t, 0.4, { eyes: "squint", mouth: "frown", brow: -0.8 });
  notice.visible = true; notice.scale.setScalar(0.42); notice.position.copy(banker.handWorld("r")).add(V(0.05, 0.1, 0.08)); notice.rotation.set(0, 0.6, 0); redrawBoard(notice, t > tBank - 0.05 ? "due" : "");
  snowfall(snowDoor, t, { x: -2.0, y: 0, z: -1.6, h: 3, wind: 0.6, speed: 2 });
  return { ...punch(rig10(t), t, tBank - 0.04, 0.12, 0.1), mood: "shedDark", center: C, shadow: 4 };
}
// 11: still freezing — gritted teeth, fan in his face, micro-cut to the tray
const rig11a = makeRig([{ t: CUT(11) - 0.1, c: clarCam(1.3, -10, 8) }, { t: tOne, c: clarCam(1.05, -6, 8) }]);
function setup11a(t) {
  shedBase(t); fanBlow(t, 2.2); clarAt(t, { eyes: "squint", mouth: "teeth", brow: -0.8, sweat: true }, { fast: true, extra: { nod: 0.15 } });
  snowfall(snowDoor, t, { x: -2.0, y: 0, z: -1.6, h: 3, wind: 0.6, speed: 2 });
  return { ...rig11a(t), mood: "shedDark", center: C, shadow: 3 };
}
const rig11b = makeRig([{ t: tOne - 0.15, c: FR(V(0.45, 1.0, 0.62), 1.2, 0, 50, 42) }, { t: CUT(12) + 0.1, c: FR(V(0.45, 1.0, 0.62), 0.95, 6, 52, 42) }]);
function setup11b(t) {
  shedBase(t); fanBlow(t, t > tFaster11 ? 3 : 2); clarAt(t, { eyes: "squint", mouth: "teeth" }, { fast: true });
  trays[1].fishes.forEach((f, k) => fishState(f, clamp((t - tOne - k * 0.35) / 0.25), 0));
  [0, 1, 2].forEach((k) => { if (t > tOne + k * 0.35) burst(frostShed, t, tOne + k * 0.35, trays[1].fishes[k].position.clone(), { life: 0.6, spread: 0.2, rise: 0.2, size: 0.08, op: 0.9, stagger: 0.1 }); });
  return { ...punch(rig11b(t), t, tFaster11 - 0.04, 0.1, 0.1), mood: "shedDark", center: C, shadow: 3 };
}
// 6: "So why is Clarence so sure?" — slow push on his face
const rig6 = makeRig([{ t: CUT(6) - 0.1, c: clarCam(1.6, 4, 6) }, { t: CUT(7) + 0.1, c: clarCam(1.05, 2, 6) }]);
function setup6(t) { shedBase(t); fanBlow(t, 1.2); clarAt(t, { eyes: "squint", mouth: "smirk", brow: -0.2, look: { x: 0.3, y: 0.1 } }, { work: false }); return { ...rig6(t), mood: "shed", center: C, shadow: 3 }; }
// 18: the ending — he licks a fish popsicle at the stunned investor
const rig18 = makeRig([{ t: CUT(18) - 0.1, c: FR(V(0.4, 1.4, 0.1), 4.2, -6, 4, 44) }, { t: tPopsicle18, c: FR(V(0.35, 1.42, 0.1), 3.6, -4, 4, 44) }, { t: DUR, c: FR(V(0.3, 1.44, 0.1), 3.3, -2, 4, 44) }]);
function setup18(t) {
  shedBase(t); fanBlow(t, 1);
  clarAt(t, t > tPopsicle18 - 0.1 ? { eyes: "wink", mouth: "grin", brow: 0.5 } : { eyes: "smug", mouth: "smirk", brow: 0.2 }, { work: false, ry: 0.5, extra: { rh: [0.4, 1.5, 0.28], lh: [-0.3, 0.98, 0.1] } });
  popsicle.visible = true; popsicle.position.copy(clar.handWorld("r")).add(V(0.02, 0.24, 0.02)); popsicle.rotation.set(0, 0.5, PI / 2); fishState(popsicle, 1, 0);
  poseAt(investor, INV.clone().add(V(0.2, 0, 0.2)), -PI / 2 + 0.3, { lh: [-0.3, 1.2, 0.2], rh: [0.3, 1.2, 0.2], lean: -0.1 });
  face(investor, t, 0.5, { eyes: "wide", mouth: "o", brow: 1.0, sweat: true });
  return { ...punch(rig18(t), t, tPopsicle18 - 0.04, 0.08, 0.12), mood: "shed", center: C, shadow: 4 };
}

// ================================================================== shots: the street
const rig4a = makeRig([{ t: CUT(4) - 0.1, c: FR(SW(1.2, 2.6, -3.2), 11, 4, 6, 50) }, { t: tRival4, c: FR(SW(1.2, 2.6, -3.2), 9.6, 2, 6, 50) }]);
function setup4a(t) { streetBase(t); rivalAt(t, { eyes: "smug", mouth: "smirk", brow: 0.3 }, { eat: true }); return { ...zoomIn(rig4a(t), t, CUT(4), 0.12, 0.25), mood: "street", center: SW(1, 0, -2), shadow: 9 }; }
const rivCam = (d, az = 0, el = 6, fov = 40) => FR(RIV.clone().add(V(0, 1.38, 0)), d + 1.9, az, el, fov);
const rig4b = makeRig([{ t: tRival4 - 0.15, c: rivCam(1.9, -12, 8) }, { t: CUT(5) + 0.1, c: rivCam(1.5, -8, 8) }]);
function setup4b(t) { streetBase(t); rivalAt(t, { eyes: "smug", mouth: talking(t, tRival4, tTon) ? "smirk" : "grin", brow: 0.4 }, { eat: true }); return { ...punch(rig4b(t), t, tTon - 0.04, 0.08, 0.1), mood: "street", center: SW(2, 0, -1), shadow: 4 }; }
const rig5 = makeRig([{ t: CUT(5) - 0.1, c: rivCam(1.4, 10, 6) }, { t: tMush5, c: rivCam(1.15, 6, 6) }, { t: CUT(6) + 0.1, c: rivCam(1.05, 4, 6) }]);
function setup5(t) {
  streetBase(t); const toss = t > tFight + 0.3;
  rivalAt(t, t > tMush5 - 0.1 ? { eyes: "happy", mouth: "teeth", brow: 0.6 } : { eyes: "smug", mouth: "smirk", brow: 0.4, look: { x: 0.4, y: 0 } }, { eat: !toss, toss });
  if (toss) { rivalFish.visible = true; const u = clamp((t - tFight - 0.3) / 0.9); rivalFish.position.copy(rival.handWorld("l")).sub(SP).add(V(-0.1 - u * 0.5, 0.15 + Math.sin(PI * u) * 0.35 - u * 1.4, 0.1)); rivalFish.rotation.set(0, 0.3, u * 3); fishState(rivalFish, 0.4, sstep(tMush5 - 0.1, tMush5 + 0.3, t)); }
  return { ...punch(rig5(t), t, tMush5 - 0.04, 0.1, 0.1), mood: "street", center: SW(2, 0, -1), shadow: 4 };
}

// ================================================================== shots: Labrador
const rig7a = makeRig([{ t: CUT(7) - 0.2, c: FR(LW(0, 1.4, 0.2), 9.0, 30, 12, 48) }, { t: tInuit, c: FR(LW(0, 1.3, 0.2), 7.2, 24, 10, 46) }]);
function setup7a(t) {
  labBase(t); inuitAt(t, 0); poseAt(youngC, V(1.4, 0, 1.3), -1.0, { lh: [-0.3, 0.98, 0.15], rh: [0.3, 0.98, 0.15] }); face(youngC, t, 0.3, { eyes: "big", mouth: "o", brow: 0.6, look: { x: -0.6, y: -0.4 } });
  showPop(lblLab, t, tLabrador - 0.1, 1.4); lblLab.position.set(0, 3.5, -0.5); lblLab.lookAt(rig7a(t).pos);
  return { ...rig7a(t), mood: "arctic", center: LW(0, 0, 0), shadow: 7 };
}
const rig7b = makeRig([{ t: tInuit - 0.15, c: FR(LW(0.1, 1.0, 0.4), 6.2, 64, 10, 44) }, { t: CUT(8) + 0.1, c: FR(LW(0.1, 1.0, 0.4), 5.4, 58, 10, 44) }]);
function setup7b(t) {
  labBase(t); inuitAt(t, 0.2 + 0.15 * Math.sin(t * 3)); poseAt(youngC, V(1.4, 0, 1.3), -1.0, { lh: [-0.3, 0.98, 0.15], rh: [0.3, 0.98, 0.15] }); face(youngC, t, 0.3, { eyes: "big", mouth: "o", brow: 0.6, look: { x: -0.6, y: -0.4 } });
  return { ...zoomIn(rig7b(t), t, tInuit - 0.1, 0.14, 0.2), mood: "arctic", center: LW(0, 0, 0), shadow: 4 };
}
const rig8a = makeRig([{ t: CUT(8) - 0.1, c: FR(LW(-1.6, 1.15, -0.5), 3.9, -34, 2, 42) }, { t: tFish8, c: FR(LW(-1.6, 1.15, -0.5), 3.4, -30, 2, 42) }]);
function setup8a(t) { labBase(t); inuitAt(t, 0.3); thermo.visible = true; redrawBoard(thermo, String(Math.round(sstep(tForty - 0.1, tForty + 0.5, t) * 20) / 20)); return { ...punch(rig8a(t), t, tForty - 0.04, 0.1, 0.1), mood: "arctic", center: LW(0, 0, 0), shadow: 4 }; }
const rig8b = makeRig([{ t: tFish8 - 0.15, c: FR(LW(-0.2, 1.0, 0.55), 2.9, 40, 8, 42) }, { t: tFroze8, c: FR(LW(-0.2, 1.0, 0.55), 2.4, 32, 8, 42) }, { t: CUT(9) + 0.1, c: FR(LW(-0.2, 1.0, 0.55), 2.25, 28, 8, 42) }]);
function setup8b(t) {
  labBase(t); const pull = sstep(tFish8 - 0.1, tFroze8, t); inuitAt(t, 0.3 + pull * 0.7);
  labFish.visible = true; labFish.position.copy(inuit[0].handWorld("r")).sub(LP).add(V(0.05, -0.12 + 0.03 * Math.sin(t * 20) * (1 - sstep(tFroze8, tSolid, t)), 0)); labFish.rotation.set(0, PI / 2, PI / 2 * 0.9 + (1 - pull) * 0.3 * Math.sin(t * 25));
  const fz = sstep(tFroze8 - 0.05, tSolid + 0.1, t); fishState(labFish, fz, 0);
  burst(frostLab, t, tFroze8 - 0.05, labFish.position.clone(), { life: 0.9, spread: 0.4, rise: 0.25, size: 0.12, op: 1, stagger: 0.25 });
  return { ...punch(punch(rig8b(t), t, tFroze8 - 0.04, 0.12, 0.1), t, tSolid - 0.04, 0.08, 0.1), mood: "arctic", center: LW(0, 0, 0), shadow: 3 };
}
const YC = V(-1.55, 0, 1.3);
const rig9 = makeRig([{ t: CUT(9) - 0.1, c: FR(LW(-1.75, 1.05, 1.1), 3.2, 30, 8, 44) }, { t: tFresh, c: FR(LW(-1.75, 1.1, 1.1), 2.7, 24, 6, 42) }, { t: CUT(10) + 0.1, c: FR(LW(-1.75, 1.1, 1.1), 2.55, 22, 6, 42) }]);
function setup9(t) {
  labBase(t); inuit.forEach((c) => (c.root.visible = false));
  const tasting = t > tFresh - 0.25;
  poseAt(youngC, YC, 0.35, tasting ? { hipY: 0.42, lf: [-0.15, 0.04, 0.35], rf: [0.15, 0.04, 0.35], rh: [0.08, 1.4, 0.32], lh: [-0.3, 0.8, 0.3], kpole: [0, 0, 1] } : { hipY: 0.42, lf: [-0.15, 0.04, 0.35], rf: [0.15, 0.04, 0.35], rh: [0.32, 0.72, 0.4], lh: [-0.3, 0.8, 0.3], kpole: [0, 0, 1] });
  face(youngC, t, 0.3, tasting && t > tFresh ? { eyes: "big", mouth: "grin", brow: 0.9, blush: true } : { eyes: "dot", mouth: tasting ? "o" : "flat", brow: 0.2, look: { x: 0.3, y: -0.6 } });
  pan.visible = true; pan.position.set(-2.0, 0.42, 0.9); panFish.visible = true;
  if (tasting) { panFish.position.copy(youngC.handWorld("r")).sub(LP).add(V(0, 0.05, 0.02)); panFish.scale.setScalar(0.7); panFish.rotation.set(0, 0.4, 0.3); } else { panFish.position.set(-2.0, 0.48, 0.9); panFish.scale.setScalar(1.0); panFish.rotation.set(0, 0.3, 0); }
  fishState(panFish, 1 - sstep(tThawed - 0.1, tThawed + 0.4, t), 0);
  showPop(lblMonths, t, CUT(9) + 0.05, 0.8); lblMonths.position.set(-1.75, 2.35, 1.0); lblMonths.lookAt(rig9(t).pos);
  if (t > tFresh) burst(sparkLab, t, tFresh - 0.05, youngC.handWorld("r"), { life: 0.8, spread: 0.45, rise: 0.4, size: 0.07, op: 1, stagger: 0.3 });
  return { ...punch(rig9(t), t, tFresh - 0.04, 0.12, 0.1), mood: "arctic", center: LW(-1.5, 0, 1), shadow: 4 };
}

// ================================================================== shots: the boardroom
const rig12a = makeRig([{ t: CUT(12) - 0.1, c: FR(BW(0, 1.3, 0.3), 6.0, 0, 22, 48) }, { t: tThaws, c: FR(BW(0, 1.25, 0.3), 5.2, 0, 22, 46) }]);
function setup12a(t) { roomBase(t); boardCast(t, { eyes: "dot", mouth: "flat", brow: -0.2 }, { eyes: "dot", mouth: "smile" }, { eyes: "smug", mouth: "smirk" }); return { ...zoomIn(rig12a(t), t, CUT(12), 0.12, 0.25), mood: "board", center: BW(0, 0, 0), shadow: 5 }; }
const rig12b = makeRig([{ t: tThaws - 0.15, c: FR(BW(-0.15, 1.15, 0.2), 3.4, 10, 24, 44) }, { t: CUT(13) + 0.1, c: FR(BW(0.15, 1.15, 0.2), 3.1, -8, 24, 44) }]);
function setup12b(t) { roomBase(t); boardCast(t, { eyes: "dot", mouth: "flat" }, { eyes: "dot", mouth: "smile" }, { eyes: "smug", mouth: "smirk" }); domesUp(t, tThaws - 0.05); return { ...rig12b(t), mood: "board", center: BW(0, 0, 0), shadow: 3 }; }
// 13a: the rival's fish collapses; 13b: the rival's face
const rig13a = makeRig([{ t: CUT(13) - 0.1, c: FR(BW(-0.55, 0.8, 0.45), 1.8, 16, 28, 42) }, { t: tGrey, c: FR(BW(-0.55, 0.8, 0.45), 1.5, 10, 30, 42) }]);
function setup13a(t) {
  roomBase(t); boardCast(t, { eyes: "squint", mouth: "wavy" }, { eyes: "dot", mouth: "smile" }, { eyes: "wide", mouth: "o" }); domesUp(t, -10);
  const m = sstep(tCollapses - 0.1, tCollapses + 0.5, t); fishState(plates[0].f, 0, m); mushPuddle.visible = m > 0.05; mushPuddle.scale.setScalar(Math.max(0.01, m)); fishState(plates[1].f, 0, 0);
  return { ...punch(rig13a(t), t, tCollapses - 0.04, 0.1, 0.1), mood: "board", center: BW(0, 0, 0), shadow: 3 };
}
const rivBCam = (d, az = 180, el = 4, fov = 40) => FR(RB.clone().add(BP).add(V(0, 1.38, 0)), d + 1.9, az, el, fov);
const rig13b = makeRig([{ t: tGrey - 0.15, c: rivBCam(1.1, 196, 3) }, { t: CUT(14) + 0.1, c: rivBCam(0.9, 192, 3) }]);
function setup13b(t) { roomBase(t); boardCast(t, { eyes: "squint", mouth: "wavy" }, { eyes: "dot", mouth: "smile" }, { eyes: "wide", mouth: "shout", brow: 1.0, sweat: true }, { rival: { lh: [-0.2, 1.75, 0.15], rh: [0.2, 1.75, 0.15], lpole: [-1, 0, 0], rpole: [1, 0, 0] } }); domesUp(t, -10); fishState(plates[0].f, 0, 1); mushPuddle.visible = true; return { ...zoomIn(rig13b(t), t, tGrey - 0.1, 0.16, 0.2), mood: "board", center: BW(0, 0, 1), shadow: 3 }; }
// 14: the executive tastes Clarence's fish
const exCam = (d, az = 0, el = 6, fov = 42) => FR(EX.clone().add(BP).add(V(0, 1.35, 0.1)), d + 1.9, az, el, fov);
const rig14 = makeRig([{ t: CUT(14) - 0.1, c: exCam(1.8, 10, 6) }, { t: tCaught, c: exCam(1.35, 6, 5) }, { t: CUT(15) + 0.1, c: exCam(1.25, 4, 5) }]);
function setup14(t) {
  roomBase(t); domesUp(t, -10); fishState(plates[0].f, 0, 1); mushPuddle.visible = true;
  const bite = t > tTastes - 0.1, wow = t > tCaught - 0.1;
  boardCast(t, wow ? { eyes: "big", mouth: "grin", brow: 1.0, blush: true } : bite ? { eyes: "closed", mouth: Math.floor(t * 8) % 2 ? "talkB" : "flat", brow: 0.3 } : { eyes: "squint", mouth: "flat", brow: -0.3 }, { eyes: "happy", mouth: "grin" }, { eyes: "wide", mouth: "o", sweat: true },
    { exec: bite ? { rh: [0.12, 1.55, 0.35], lh: wow ? [-0.45, 1.9, 0.1] : [-0.25, 1.0, 0.45], lean: 0.05 } : undefined });
  if (bite) { plates[1].f.position.copy(exec.handWorld("r")).sub(plates[1].g.position).sub(BP).add(V(0.0, 0.05, 0.05)); plates[1].f.rotation.set(0, PI / 2, 0); } else plates[1].f.position.set(0, 0.06, 0);
  if (wow) burst(sparkB, t, tCaught - 0.05, EX.clone().add(BP).add(V(0, 1.75, 0.3)), { life: 0.9, spread: 0.6, rise: 0.4, size: 0.08, op: 1, stagger: 0.3 });
  return { ...punch(rig14(t), t, tCaught - 0.04, 0.12, 0.1), mood: "board", center: BW(0, 0, 0), shadow: 3 };
}
// 15 / 16: the ice-crystal chart
const rig15 = makeRig([{ t: CUT(15) - 0.1, c: FR(BW(2.3, 1.95, -2.9), 6.6, -4, 2, 42) }, { t: CUT(16) + 0.1, c: FR(BW(2.3, 1.95, -2.9), 6.0, -2, 2, 42) }]);
function setup15(t) { roomBase(t); redrawBoard(chart, "slow:" + (Math.round(clamp((t - LS(15)) / (tShred + 0.3 - LS(15))) * 30) / 30)); return { ...punch(rig15(t), t, tShred - 0.04, 0.1, 0.1), mood: "board", center: BW(2, 0, -2), shadow: 4 }; }
const rig16 = makeRig([{ t: CUT(16) - 0.1, c: FR(BW(2.3, 1.95, -2.9), 6.3, 4, 2, 42) }, { t: CUT(17) + 0.1, c: FR(BW(2.3, 1.95, -2.9), 5.8, 2, 2, 42) }]);
function setup16(t) { roomBase(t); redrawBoard(chart, "fast:" + (Math.round(clamp((t - LS(16)) / (tTiny16 + 0.4 - LS(16))) * 30) / 30)); if (t > tSurvives) burst(sparkB, t, tSurvives - 0.05, BW(2.3, 2.2, -2.75), { life: 0.9, spread: 1.0, rise: 0.4, size: 0.1, op: 1, stagger: 0.3 }); return { ...punch(rig16(t), t, tSurvives - 0.04, 0.08, 0.1), mood: "board", center: BW(2, 0, -2), shadow: 4 }; }
// 17: the $22,000,000 check, cash rain
const rig17 = makeRig([{ t: CUT(17) - 0.1, c: FR(BW(0.45, 1.6, -0.3), 5.2, 0, 8, 46) }, { t: tMillion, c: FR(BW(0.45, 1.65, -0.3), 4.6, 0, 8, 46) }]);
function setup17(t) {
  roomBase(t); domesUp(t, -10);
  boardCast(t, { eyes: "happy", mouth: "grin", brow: 0.5 }, t > tMillion ? { eyes: "big", mouth: "grin", brow: 1.0, blush: true } : { eyes: "dot", mouth: "smile" }, { eyes: "wide", mouth: "o", sweat: true },
    { exec: { rh: [0.3, 1.85, 0.3], lh: [-0.3, 1.0, 0.2] }, clar: { rh: [0.3, 1.9, 0.3], lh: [-0.3, 1.0, 0.2] } });
  poseAt(clarB, V(0.95, 0, -0.35), -PI / 2 + 0.6, { rh: [0.3, 1.9, 0.3], lh: [-0.4, 1.7, 0.2] });
  check.visible = true; check.scale.setScalar(Math.max(0.01, popIn(t, CUT(17) + 0.05, 0.3)) * 0.42); check.position.set(0.35, 2.2, -0.2); check.rotation.set(0, 0, 0);
  cashRain(t, tMillion - 0.1, 0.5);
  return { ...punch(rig17(t), t, tMillion - 0.04, 0.12, 0.1), mood: "board", center: BW(0, 0, 0.5), shadow: 4 };
}

// ================================================================== thumbnail (?thumb)
const THUMB = new URLSearchParams(location.search).has("thumb");
const thumbSeg = { t0: -1, t1: 1e9, show: [shed], flash: 0, push: 0, hand: 0, setup: (t) => {
  shedBase(2); fanBlow(2, 1);
  clarAt(2, { eyes: "wink", mouth: "grin", brow: 0.5 }, { work: false, ry: 0.4, extra: { rh: [0.18, 1.62, 0.32], lh: [-0.3, 0.98, 0.1] } });
  popsicle.visible = true; popsicle.position.copy(clar.handWorld("r")).add(V(0, 0.2, 0.02)); popsicle.rotation.set(0, 0.4, PI / 2); fishState(popsicle, 1, 0);
  burst(frostShed, 2, 1.6, V(0.15, 1.85, 0.4), { life: 0.9, spread: 0.5, rise: 0.4, size: 0.14, op: 0.9 });
  return { ...FR(V(0.05, 1.95, 0.1), 2.9, 6, 2, 44), mood: "shed", center: C, shadow: 4 };
} };
function thumbText() {
  const g = octx; g.save(); g.textAlign = "center"; g.lineJoin = "round";
  const line = (txt, y, size, fill, stroke = "#14110f", sw = 0.2, rot = 0) => { g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, sans-serif`; g.lineWidth = size * sw; g.strokeStyle = stroke; g.strokeText(txt, 0, 0); g.fillStyle = fill; g.fillText(txt, 0, 0); g.restore(); };
  line("HE ATE A FISH", H * 0.09, 118, "#ffffff");
  line("FROZEN FOR MONTHS…", H * 0.16, 96, "#9adcff");
  line("$22,000,000!", H * 0.245, 136, "#7aff8a", "#14110f", 0.2, -0.04);
  g.restore();
}

// ================================================================== segments + frame loop
const allSets = [shed, street, lab, room];
const DBG = (f) => (t) => { const c = f(t); if (window.DBGCAM) Object.assign(c, window.DBGCAM()); return c; };
const C1b = tFan - 0.1, C1c = tTiny - 0.1, C1d = tAfter - 0.1, C2b = tI2 - 0.1, C2c = tPopsicle2 - 0.1, C4b = tRival4 - 0.1, C7b = tInuit - 0.1, C8b = tFish8 - 0.1;
const C11b = tOne - 0.1, C12b = tThaws - 0.1, C13b = tGrey - 0.1;
installFrames({
  segments: THUMB ? [thumbSeg] : [
    { t0: -1, t1: C1b, show: [shed], setup: DBG(setup1a), push: 0.04 },
    { t0: C1b, t1: C1c, show: [shed], setup: DBG(setup1b), push: 0.03 },
    { t0: C1c, t1: C1d, show: [street], setup: DBG(setup1c), push: 0.0 },
    { t0: C1d, t1: CUT(2), show: [shed], setup: DBG(setup1d), push: 0.03 },
    { t0: CUT(2), t1: C2b, show: [shed], setup: DBG(setup2a), push: 0.03 },
    { t0: C2b, t1: C2c, show: [shed], setup: DBG(setup2b), push: 0.03 },
    { t0: C2c, t1: CUT(3), show: [shed], setup: DBG(setup2c), push: 0.03 },
    { t0: CUT(3), t1: CUT(4), show: [shed], setup: DBG(setup3), push: 0.03 },
    { t0: CUT(4), t1: C4b, show: [street], setup: DBG(setup4a), push: 0.03 },
    { t0: C4b, t1: CUT(5), show: [street], setup: DBG(setup4b), push: 0.03 },
    { t0: CUT(5), t1: CUT(6), show: [street], setup: DBG(setup5), push: 0.03 },
    { t0: CUT(6), t1: CUT(7), show: [shed], setup: DBG(setup6), push: 0.03 },
    { t0: CUT(7) - 0.2, t1: C7b, show: [lab], setup: DBG(setup7a), flash: 0.4, push: 0.02 },
    { t0: C7b, t1: CUT(8), show: [lab], setup: DBG(setup7b), push: 0.03 },
    { t0: CUT(8), t1: C8b, show: [lab], setup: DBG(setup8a), push: 0.03 },
    { t0: C8b, t1: CUT(9), show: [lab], setup: DBG(setup8b), push: 0.03 },
    { t0: CUT(9), t1: CUT(10), show: [lab], setup: DBG(setup9), push: 0.03 },
    { t0: CUT(10) - 0.15, t1: CUT(11), show: [shed], setup: DBG(setup10), flash: 0.3, push: 0.03 },
    { t0: CUT(11), t1: C11b, show: [shed], setup: DBG(setup11a), push: 0.03 },
    { t0: C11b, t1: CUT(12), show: [shed], setup: DBG(setup11b), push: 0.03 },
    { t0: CUT(12), t1: C12b, show: [room], setup: DBG(setup12a), push: 0.03 },
    { t0: C12b, t1: CUT(13), show: [room], setup: DBG(setup12b), push: 0.0 },
    { t0: CUT(13), t1: C13b, show: [room], setup: DBG(setup13a), push: 0.03 },
    { t0: C13b, t1: CUT(14), show: [room], setup: DBG(setup13b), push: 0.03 },
    { t0: CUT(14), t1: CUT(15), show: [room], setup: DBG(setup14), push: 0.03 },
    { t0: CUT(15), t1: CUT(16), show: [room], setup: DBG(setup15), push: 0.03 },
    { t0: CUT(16), t1: CUT(17), show: [room], setup: DBG(setup16), push: 0.03 },
    { t0: CUT(17), t1: CUT(18), show: [room], setup: DBG(setup17), push: 0.03 },
    { t0: CUT(18), t1: DUR + 1, show: [shed], setup: DBG(setup18), push: 0.03 },
  ],
  allSets, flash: true, post: THUMB ? thumbText : null,
  warm: THUMB ? [] : [0.3, 1.5, 2.4, 3.2, 5.5, 7.2, 8.6, 10, 12.5, 13.6, 16, 18.5, 20.5, 22.5, 24, 25, 27, 29.5, 31.5, 33, 35.2, 36.4, 37.8, 39.4, 41, 44, 47, 50, 52],
});
