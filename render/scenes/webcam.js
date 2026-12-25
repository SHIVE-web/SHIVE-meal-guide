// "Why the First Webcam Existed" Short (the Trojan Room coffee pot, Cambridge, 1991).
// Places: the 1991 computer lab (the hero's desk and beige CRT, the boss, the rival's desk with running shoes,
// colleagues' monitors), the coffee room three floors away (the filter-coffee machine, the camera on its clamp,
// a stepladder), the long stairwell between them, and "the internet" (a globe ringed by screens showing the pot,
// the WORLD'S FIRST WEBCAM title, the auction).
import {
  THREE, W, H, DUR, clamp, lerp, sstep, easeIO, easeOut, V, mulberry, popIn, wt, LS, LE,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS, HEAD_R,
  makeStick, blinkAt, talking, signText, makeBoard, redrawBoard, glowSprite, makePuffs, burst,
  P, walkPose, cam, makeRig, installFrames, octx,
} from "../lib/core.js";

const PI = Math.PI;

// ================================================================== moods
Object.assign(MOODS, {
  lab: { top: 0x4a5058, bot: 0x5a6068, sun: 0xfff4e4, sunI: 2.0, sunDir: [-4, 9, 7], hemiS: 0xe8eef4, hemiG: 0x5a5048, hemiI: 1.1, fog: 0x4a5058, fogN: 22, fogF: 60, exp: 1.0, sunSky: [0, 1, 0], stars: 0 },
  coffee: { top: 0x5a4a3a, bot: 0x6a5a48, sun: 0xfff0d8, sunI: 2.0, sunDir: [4, 9, 7], hemiS: 0xfff0e0, hemiG: 0x5a4030, hemiI: 1.1, fog: 0x5a4a3a, fogN: 18, fogF: 50, exp: 1.0, sunSky: [0, 1, 0], stars: 0 },
  stairs: { top: 0x3e444c, bot: 0x4e545c, sun: 0xf0f4ff, sunI: 1.9, sunDir: [-3, 10, 4], hemiS: 0xdfe6f0, hemiG: 0x3e3a36, hemiI: 1.1, fog: 0x3e444c, fogN: 14, fogF: 40, exp: 1.0, sunSky: [0, 1, 0], stars: 0 },
  web: { top: 0x0a1030, bot: 0x1a2a5a, sun: 0xc8d8ff, sunI: 1.6, sunDir: [4, 8, 8], hemiS: 0x8aa0ff, hemiG: 0x1a1a3a, hemiI: 1.0, fog: 0x0a1030, fogN: 40, fogF: 120, exp: 1.05, sunSky: [0, 1, 0], stars: 1 },
});

// ================================================================== textures + materials
const T = {};
T.carpet = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#4a5a6a"; g.fillRect(0, 0, w, h); speckle(g, w, h, 900, ["#3e4e5e", "#566676"], 1, 2, 0.6); }, [10, 10]);
T.tiles = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#d8d0c0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#a89c88"; g.lineWidth = 3; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, h); g.moveTo(0, k * 64); g.lineTo(w, k * 64); g.stroke(); } }, [8, 8]);
T.wall = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#d8d4c8"; g.fillRect(0, 0, w, h); speckle(g, w, h, 300, ["#ccc8bc", "#e2ded2"], 1, 3, 0.5); }, [4, 2]);
T.concrete = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#9a9a96"; g.fillRect(0, 0, w, h); speckle(g, w, h, 500, ["#8a8a86", "#aaaaa6"], 1, 3, 0.6); }, [4, 4]);
const MAT = {
  beige: M.std(0xd8ccb0, { roughness: 0.6 }),
  beigeD: M.std(0xb8ac90, { roughness: 0.6 }),
  dark: M.std(0x22222a, { roughness: 0.6 }),
  desk: M.std(0x8a6a48, { roughness: 0.7 }),
  metal: M.std(0x9aa4aa, { roughness: 0.35, metalness: 0.6 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xd8eef8, roughness: 0.05, transparent: true, opacity: 0.35 }),
  coffee: M.std(0x2a1408, { roughness: 0.2 }),
  white: M.std(0xf4f2ee, { roughness: 0.4 }),
  cable: M.std(0x1a1a1a, { roughness: 0.5 }),
  rail: M.std(0xc83a2a, { roughness: 0.5 }),
  wall: new THREE.MeshStandardMaterial({ map: T.wall, roughness: 0.9 }),
  gold: M.std(0xe8b030, { roughness: 0.35, metalness: 0.6 }),
};

// ================================================================== shared helpers
const own = (ch, parent) => { scene.remove(ch.root); parent.add(ch.root); return ch; };
const adopt = (pool, parent) => pool.forEach((p) => { scene.remove(p.s); parent.add(p.s); });
const face = (ch, t, seed, f) => ch.setFace(Object.assign({}, f, blinkAt(t, seed) && !f.eyes ? { eyes: "closed" } : {}), f.look || { x: 0, y: 0 });
const FR = (tg, d, az, el, fov = 46) => { const a = az * PI / 180, e = el * PI / 180; return cam(tg.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d)), tg.clone(), fov); };
function punch(c, t, tp, amt = 0.2, dur = 0.12) { if (t > tp) c.fov *= 1 - amt * easeOut((t - tp) / dur); return c; }
function zoomIn(c, t, t0, amt = 0.3, dur = 0.28) { const u = clamp((t - t0) / dur); c.fov *= 1 + amt * (1 - easeOut(u)); return c; }
function whip(c, t, t0, amt = 0.6, dur = 0.22) { const u = clamp((t - t0) / dur); if (u < 1) { const d = c.look.clone().sub(c.pos); const side = V(d.z, 0, -d.x).normalize(); c.look = c.look.clone().addScaledVector(side, amt * (1 - easeOut(u)) * d.length()); } return c; }
function poseAt(ch, pos, ry, base) { ch.root.visible = true; ch.root.position.copy(pos); ch.root.rotation.set(0, ry, 0); ch.root.updateMatrixWorld(true); ch.pose(P(base)); }
function label(text, w, parent, col = "#ffd23f", ink = "#14213d", size = 0.46) {
  const b = makeBoard(w, 0.5, (g, cw, ch) => { g.fillStyle = col; g.beginPath(); g.roundRect(4, 4, cw - 8, ch - 8, 50); g.fill(); g.lineWidth = 10; g.strokeStyle = ink; g.stroke(); signText(g, text, cw / 2, ch / 2 + 5, ch * size, ink, null); }, { frame: false, glow: 0.7, transparent: true, parent });
  b.visible = false; return b;
}
function showPop(b, t, t0, s = 1) { const p = popIn(t, t0, 0.3); b.visible = p > 0.01; b.scale.setScalar(Math.max(0.01, p) * s); return p; }
function cableLine(parent, pts, r = 0.012) { const c = new THREE.CatmullRomCurve3(pts); const m = mesh(new THREE.TubeGeometry(c, 40, r, 6, false), MAT.cable); parent.add(m); return m; }

// ------------------------------------------------------------------ the camera feed (pixelated greyscale)
const tiny = document.createElement("canvas"); tiny.width = 40; tiny.height = 48; const tg = tiny.getContext("2d");
function drawFeed(g, w, h, st) {
  const [mode, a = "0", b = ""] = String(st || "off").split(":");
  g.fillStyle = "#0a0f0a"; g.fillRect(0, 0, w, h);
  if (mode === "off") { g.fillStyle = "#1a2a1a"; g.fillRect(w * 0.05, h * 0.05, w * 0.9, h * 0.9); return; }
  if (mode === "static") {
    const r = mulberry(+a + 1); for (let y = 0; y < 48; y++) for (let x = 0; x < 40; x++) { const v = Math.floor(r() * 200 + 30); tg.fillStyle = `rgb(${v},${v},${v})`; tg.fillRect(x, y, 1, 1); }
  } else {
    // a grey coffee machine with a glass pot filled to `a` (0..1)
    const fill = +a; tg.fillStyle = "#8a8a8a"; tg.fillRect(0, 0, 40, 48);
    tg.fillStyle = "#6a6a6a"; tg.fillRect(0, 36, 40, 12);
    tg.fillStyle = "#3a3a3a"; tg.fillRect(8, 6, 24, 8); tg.fillRect(27, 6, 6, 32); tg.fillRect(6, 36, 28, 4);
    tg.fillStyle = "#c8c8c8"; tg.beginPath(); tg.ellipse(18, 28, 9, 9, 0, 0, 7); tg.fill(); tg.fillRect(13, 16, 10, 6);
    if (fill > 0.02) { tg.save(); tg.beginPath(); tg.ellipse(18, 28, 8, 8, 0, 0, 7); tg.clip(); tg.fillStyle = "#1a1a1a"; tg.fillRect(8, 36 - 16 * fill, 22, 16 * fill); tg.restore(); }
    tg.fillStyle = "#2a2a2a"; tg.fillRect(7, 24, 3, 7);
    const r = mulberry(7 + Math.floor(+b || 0)); for (let k = 0; k < 120; k++) { tg.fillStyle = `rgba(255,255,255,${r() * 0.12})`; tg.fillRect(Math.floor(r() * 40), Math.floor(r() * 48), 1, 1); }
  }
  g.imageSmoothingEnabled = false; g.drawImage(tiny, w * 0.05, h * 0.05, w * 0.9, h * 0.9); g.imageSmoothingEnabled = true;
  if (mode === "pot" && b === "live") { g.fillStyle = "#e82020"; g.beginPath(); g.arc(w * 0.14, h * 0.12, h * 0.035, 0, 7); g.fill(); signText(g, "LIVE", w * 0.3, h * 0.13, h * 0.07, "#ffffff", "#000000"); }
}

// ------------------------------------------------------------------ props
function makeCRT(parent, glow = 0.9) {
  const g = new THREE.Group(); parent.add(g);
  const body = box(0.5, 0.42, 0.46, MAT.beige, 0, 0.21, -0.05, g); withOutline(body, 0.006);
  const back = box(0.36, 0.3, 0.2, MAT.beigeD, 0, 0.21, -0.36, g);
  const stand = box(0.3, 0.04, 0.3, MAT.beigeD, 0, -0.02, -0.05, g);
  const scr = makeBoard(0.4, 0.32, drawFeed, { frame: false, glow, parent: g, state: "off", res: 0.4 }); scr.position.set(0, 0.22, 0.155);
  g.userData.scr = scr; return g;
}
function makeKeyboard(parent) { const g = new THREE.Group(); parent.add(g); const b = box(0.46, 0.03, 0.16, MAT.beige, 0, 0.015, 0, g); withOutline(b, 0.004); for (let i = 0; i < 4; i++) box(0.42, 0.012, 0.025, MAT.beigeD, 0, 0.035, -0.055 + i * 0.037, g); return g; }
function makeMug(parent, col = 0xe8e4dc) {
  const g = new THREE.Group(); parent.add(g);
  const c = cyl(0.045, 0.04, 0.1, M.std(col, { roughness: 0.4 }), 0, 0.05, 0, g, 14); withOutline(c, 0.003);
  const h = mesh(new THREE.TorusGeometry(0.028, 0.009, 6, 12), M.std(col)); h.position.set(0.05, 0.05, 0); g.add(h);
  const top = cyl(0.04, 0.04, 0.005, MAT.coffee, 0, 0.095, 0, g, 14); g.userData.top = top;
  const steam = []; for (let k = 0; k < 3; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glowWhite, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0.4 })); g.add(s); steam.push(s); }
  g.userData.steam = steam; g.visible = false; return g;
}
function mugSteam(m, t, on = true) { m.userData.steam.forEach((s, k) => { const u = (t * 0.7 + k / 3) % 1; s.visible = on; s.position.set(0.01 * Math.sin(t * 3 + k), 0.12 + u * 0.22, 0); s.scale.setScalar(0.05 + u * 0.08); s.material.opacity = 0.45 * Math.sin(PI * u); }); m.userData.top.visible = on; }
function makeCoffeeMachine(parent) {
  const g = new THREE.Group(); parent.add(g);
  const base = box(0.42, 0.06, 0.34, MAT.dark, 0, 0.03, 0, g); withOutline(base, 0.005);
  const col = box(0.14, 0.52, 0.3, MAT.dark, 0.14, 0.32, 0, g); withOutline(col, 0.005);
  const hood = box(0.38, 0.1, 0.32, MAT.dark, 0.02, 0.6, 0, g); withOutline(hood, 0.005);
  const plate = cyl(0.1, 0.1, 0.012, MAT.metal, -0.05, 0.065, 0, g, 18);
  const pot = new THREE.Group(); pot.position.set(-0.05, 0.07, 0); g.add(pot);
  const glass = mesh(new THREE.SphereGeometry(0.12, 20, 14), MAT.glass, false, false); glass.scale.y = 0.9; glass.position.y = 0.11; pot.add(glass);
  const neck = cyl(0.07, 0.09, 0.07, MAT.glass, 0, 0.23, 0, pot, 16);
  const collar = cyl(0.075, 0.075, 0.03, MAT.dark, 0, 0.26, 0, pot, 16);
  const handle = box(0.03, 0.14, 0.03, MAT.dark, -0.15, 0.13, 0, pot); withOutline(handle, 0.003);
  const brew = mesh(new THREE.SphereGeometry(0.115, 20, 14, 0, PI * 2, PI * 0.45, PI * 0.55), MAT.coffee, false, false); brew.position.y = 0.11; pot.add(brew);
  const drip = mesh(new THREE.SphereGeometry(0.012, 8, 6), MAT.coffee); drip.position.set(0, 0.2, 0); pot.add(drip); drip.visible = false;
  g.userData = { pot, brew, drip }; return g;
}
function potFill(m, f) { const b = m.userData.brew; b.visible = f > 0.02; b.scale.set(1, Math.max(0.05, f) * 0.9, 1); b.position.y = 0.11 - 0.105 * (1 - f) * 0.8; }
function makeCam(parent) {
  const g = new THREE.Group(); parent.add(g);
  const body = box(0.16, 0.11, 0.22, M.std(0x3a3a40, { roughness: 0.5 }), 0, 0, 0, g); withOutline(body, 0.005);
  const lens = cyl(0.045, 0.05, 0.08, MAT.dark, 0, 0, 0.14, g, 16); lens.rotation.x = PI / 2;
  const glass = mesh(new THREE.CircleGeometry(0.038, 16), M.std(0x4a6aa8, { roughness: 0.05, metalness: 0.6 })); glass.position.z = 0.181; g.add(glass);
  const led = mesh(new THREE.SphereGeometry(0.012, 8, 6), M.std(0xff2020, { emissive: 0xff2020, emissiveIntensity: 1.2 })); led.position.set(0.05, 0.04, 0.11); g.add(led);
  const flash = glowSprite(0xffffff, 0.0001, TEX.glowWhite, g); flash.position.z = 0.22;
  g.userData = { flash, led }; return g;
}
function camFlash(c, t, times) { let f = 0; times.forEach((tt) => { if (t > tt) f = Math.max(f, 1 - (t - tt) / 0.25); }); c.userData.flash.scale.setScalar(Math.max(0.0001, f * 0.9)); c.userData.led.material.emissiveIntensity = 0.6 + 0.6 * (Math.floor(t * 3) % 2); }

// characters
function glasses(ch) {
  const m = M.std(0x1a1a1a); const g = new THREE.Group(); ch.headG.add(g); g.position.set(0, 0.04, HEAD_R * 0.93);
  for (const s of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(0.075, 0.012, 6, 20), m); r.position.x = s * 0.1; g.add(r); }
  box(0.06, 0.012, 0.012, m, 0, 0.01, 0, g); return g;
}
function headband(ch, col) { const b = mesh(new THREE.TorusGeometry(HEAD_R * 1.0, 0.035, 8, 28), M.std(col)); b.rotation.x = PI / 2 - 0.15; b.position.y = 0.14; ch.headG.add(b); withOutline(b, 0.004); }
const heroOpt = { shirt: 0x3a6a4a, hat: "hair", hatColor: 0x5a3a1e, shoes: 0x2a1a10, faceBase: { browCol: "#3a2a1a", browW: 12 } };

// ================================================================== 1. the lab (origin)
const lab = new THREE.Group(); scene.add(lab);
{
  const fl = mesh(new THREE.PlaneGeometry(20, 14), new THREE.MeshStandardMaterial({ map: T.carpet, roughness: 0.95 }), false, true); fl.rotation.x = -PI / 2; lab.add(fl);
  const back = mesh(new THREE.PlaneGeometry(20, 6), MAT.wall); back.position.set(0, 3, -4.6); lab.add(back);
  for (const s of [-1, 1]) { const sd = mesh(new THREE.PlaneGeometry(14, 6), MAT.wall); sd.position.set(s * 6, 3, 0); sd.rotation.y = -s * PI / 2; lab.add(sd); }
  const ceil = mesh(new THREE.PlaneGeometry(20, 14), M.std(0xe8e4d8)); ceil.position.y = 3.2; ceil.rotation.x = PI / 2; lab.add(ceil);
  for (const x of [-3, 0, 3]) { const l = box(1.2, 0.03, 0.3, M.std(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.8 }), x, 3.18, 0.3, lab); }
  // windows on the back wall
  for (const x of [-4.2, 4.6]) { const wnd = makeBoard(1.4, 1.1, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#9ab8d8"); gr.addColorStop(1, "#d8e4ee"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#8a7a6a"; g.fillRect(0, h * 0.7, w, h * 0.3); g.fillStyle = "#ffffff"; g.fillRect(w / 2 - 6, 0, 12, h); }, { frame: true, frameMat: MAT.beigeD, glow: 0.8, parent: lab }); wnd.position.set(x, 2.0, -4.56); }
  const poster = makeBoard(1.0, 0.7, (g, w, h) => { g.fillStyle = "#14213d"; g.fillRect(0, 0, w, h); signText(g, "COMPUTER LAB", w / 2, h * 0.4, h * 0.16, "#ffd23f", null); signText(g, "CAMBRIDGE · 1991", w / 2, h * 0.68, h * 0.11, "#ffffff", null); }, { frame: false, glow: 0.7, parent: lab }); poster.position.set(-1.6, 2.35, -4.55);
}
function makeDesk(parent, x, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
  const top = box(1.5, 0.06, 0.8, MAT.desk, 0, 0.78, 0, g); withOutline(top, 0.006);
  for (const [dx, dz] of [[-0.68, -0.34], [0.68, -0.34], [-0.68, 0.34], [0.68, 0.34]]) box(0.06, 0.78, 0.06, MAT.desk, dx, 0.39, dz, g);
  const tower = box(0.2, 0.42, 0.42, MAT.beige, 0.55, 0.21, -0.1, g); withOutline(tower, 0.005);
  const crt = makeCRT(g); crt.position.set(0, 0.83, -0.12);
  const kb = makeKeyboard(g); kb.position.set(0, 0.81, 0.18);
  return { g, crt };
}
// hero's desk faces +z (hero stands behind it at z<0 looking +z? no: hero stands at +z side facing -z toward the screen)
const heroDesk = makeDesk(lab, 0, 0);
const deskCable = [cableLine(lab, [V(0.3, 0.8, 0.05), V(0.9, 0.82, 0.2), V(1.2, 0.05, 0.1), V(2.0, 0.02, -1.5), V(2.4, 0.02, -4.55)], 0.014), cableLine(lab, [V(-0.2, 0.8, 0.1), V(-0.6, 0.84, 0.3), V(-0.9, 0.02, 0.4), V(-1.6, 0.02, -4.5)], 0.012)];
const coils = []; for (let k = 0; k < 4; k++) { const c = mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 18), MAT.cable); c.position.set(-0.45 + k * 0.08, 0.82, 0.3); c.rotation.x = PI / 2; lab.add(c); coils.push(c); }
const sparks = makePuffs(14, TEX.glowWhite, 0xfff0a0, THREE.AdditiveBlending); adopt(sparks, lab);
const deskB = makeDesk(lab, -2.6, -0.4, 0.15), deskC = makeDesk(lab, 2.8, -0.6, -0.2), deskD = makeDesk(lab, -4.4, 0.8, 0.5);
// rival's desk (far right, down the hall feel): running shoes, stopwatch, best-time sign
const rivalDesk = makeDesk(lab, 4.6, 1.6, -0.6);
const shoes = new THREE.Group(); lab.add(shoes); shoes.position.set(4.25, 0.81, 1.75); shoes.rotation.y = -0.6;
for (const s of [-1, 1]) { const sh = box(0.12, 0.08, 0.28, M.std(0xffffff), s * 0.09, 0.04, 0, shoes); withOutline(sh, 0.004); box(0.125, 0.025, 0.285, M.std(0xe82a2a), s * 0.09, 0.012, 0, shoes); }
const bestSign = makeBoard(0.9, 0.5, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); signText(g, "PERSONAL BEST", w / 2, h * 0.3, h * 0.16, "#14213d", null); signText(g, "0:41 TO COFFEE", w / 2, h * 0.68, h * 0.2, "#e82a2a", null); }, { frame: true, frameMat: MAT.desk, glow: 0.6, parent: lab });
bestSign.position.set(5.2, 1.75, 1.1); bestSign.rotation.y = -0.6 - PI / 2 + PI / 2;
const hero = own(makeStick(heroOpt), lab); glasses(hero);
const boss = own(makeStick({ shirt: 0x2a2a3a, collar: true, tie: 0x8a1a1a, hat: "hair", hatColor: 0xb8b8b8, shoes: 0x111111, faceBase: { browCol: "#5a5a5a", browW: 14, mustache: true } }), lab);
const rival = own(makeStick({ shirt: 0xd82a2a, hat: "hair", hatColor: 0x1a1a1a, shoes: 0xffffff, belt: 0xffffff, faceBase: { browCol: "#1a1a1a", browW: 13 } }), lab); headband(rival, 0xffffff);
const mates = [0x8a5aa8, 0xd8a83a, 0x3a8ab8].map((c, i) => own(makeStick({ shirt: c, hat: "hair", hatColor: [0x2a1a10, 0xd8b060, 0x1a1a1a][i], faceBase: { browCol: "#2a1a10", browW: 12 } }), lab));
const labMugs = [makeMug(lab), makeMug(lab, 0xe8c840), makeMug(lab, 0x8ad8e8), makeMug(lab, 0xe86a6a)];
const HERO = V(0, 0, 0.75);
function labBase(t, feed) {
  boss.root.visible = false; rival.root.visible = false; labMugs.forEach((m) => (m.visible = false)); sparks.forEach((p) => (p.s.visible = false));
  [heroDesk, deskB, deskC, deskD, rivalDesk].forEach((d, i) => redrawBoard(d.crt.userData.scr, feed ? feed(i) : "off"));
  mates.forEach((m) => (m.root.visible = false));
}
// hero works at his desk (faces -z toward the CRT)
function heroAt(t, f, o = {}) {
  const ph = Math.sin(t * (o.fast ? 17 : 10));
  const base = o.type ? { lh: [-0.18, 0.88 + 0.03 * ph, 0.48], rh: [0.18, 0.88 - 0.03 * ph, 0.5], lean: 0.2, nod: 0.25 } : o.wire ? { lh: [-0.3, 0.95 + 0.04 * ph, 0.42], rh: [0.12, 0.98 - 0.04 * ph, 0.45], lean: 0.22, nod: 0.3 } : { lh: [-0.3, 0.98, 0.1], rh: [0.3, 0.98, 0.1] };
  poseAt(hero, o.pos || HERO, o.ry ?? PI, Object.assign(base, o.extra || {}));
  if (o.lift) hero.root.position.y += o.lift;
  face(hero, t, 0.3, f);
}
function matesAt(t, f, o = {}) {
  const spots = [[V(-2.65, 0, 0.35), PI + 0.15], [V(2.75, 0, 0.15), PI - 0.2], [V(-4.0, 0, 1.4), PI + 0.5]];
  mates.forEach((m, i) => { poseAt(m, spots[i][0], spots[i][1], o.sip ? { rh: [0.12, 1.42, 0.3], lh: [-0.3, 0.98, 0.1] } : { lh: [-0.18, 0.9, 0.45], rh: [0.18, 0.9, 0.45], lean: 0.15 }); face(m, t, 0.2 + i * 0.3, f); if (o.sip) { labMugs[i].visible = true; labMugs[i].position.copy(m.handWorld("r")).add(V(0, -0.06, 0.02)); mugSteam(labMugs[i], t); } });
}

// ================================================================== 2. the coffee room (300,0,0)
const CP = V(300, 0, 0);
const croom = new THREE.Group(); croom.position.copy(CP); scene.add(croom);
const CW = (x, y, z) => CP.clone().add(V(x, y, z));
{
  const fl = mesh(new THREE.PlaneGeometry(12, 10), new THREE.MeshStandardMaterial({ map: T.tiles, roughness: 0.7 }), false, true); fl.rotation.x = -PI / 2; croom.add(fl);
  const back = mesh(new THREE.PlaneGeometry(12, 6), M.std(0xc8b898, { roughness: 0.9 })); back.position.set(0, 3, -1.8); croom.add(back);
  for (const s of [-1, 1]) { const sd = mesh(new THREE.PlaneGeometry(10, 6), M.std(0xc8b898, { roughness: 0.9 })); sd.position.set(s * 3.4, 3, 0); sd.rotation.y = -s * PI / 2; croom.add(sd); }
  const counter = box(2.8, 0.9, 0.7, M.std(0x8a5a3a, { roughness: 0.7 }), 0, 0.45, -1.4, croom); withOutline(counter, 0.008);
  box(2.9, 0.05, 0.75, M.std(0xe8e0d0, { roughness: 0.4 }), 0, 0.92, -1.4, croom);
  const shelf = box(1.6, 0.05, 0.35, MAT.desk, 0.1, 2.15, -1.62, croom); withOutline(shelf, 0.005);
  const sign = makeBoard(1.4, 0.36, (g, w, h) => { g.fillStyle = "#f2ead6"; g.fillRect(0, 0, w, h); signText(g, "TROJAN ROOM · COFFEE", w / 2, h / 2 + 4, h * 0.42, "#5a2a14", null); }, { frame: true, frameMat: MAT.desk, glow: 0.5, parent: croom }); sign.position.set(-1.6, 2.5, -1.77);
  for (let k = 0; k < 5; k++) { const cup = cyl(0.045, 0.04, 0.1, M.std([0xe8e4dc, 0xe8c840, 0x8ad8e8, 0xe86a6a, 0x9ae88a][k], { roughness: 0.4 }), 0.6 + k * 0.13, 1.0, -1.25, croom, 12); }
  const doorway = makeBoard(1.0, 2.2, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#5a5e66"); gr.addColorStop(1, "#7a7e86"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, { frame: true, frameMat: MAT.desk, glow: 0.4, parent: croom }); doorway.position.set(2.6, 1.1, -1.77);
}
const machine = makeCoffeeMachine(croom); machine.position.set(-0.3, 0.945, -1.4);
const pcam = makeCam(croom); pcam.position.set(-0.32, 1.85, -1.1); pcam.rotation.set(-0.95, 0, 0);
{ const arm = box(0.04, 0.4, 0.04, MAT.metal, -0.32, 2.0, -1.45, croom); const arm2 = box(0.04, 0.04, 0.4, MAT.metal, -0.32, 2.12, -1.28, croom); }
const camCable = cableLine(croom, [V(-0.3, 1.9, -1.22), V(-0.1, 2.12, -1.5), V(0.8, 2.2, -1.68), V(2.0, 2.4, -1.72), V(2.6, 2.4, -1.7), V(3.3, 2.3, -1.2)], 0.014);
const ladder = new THREE.Group(); croom.add(ladder); ladder.position.set(-0.3, 0, -0.55);
{ for (const s of [-1, 1]) { const r = box(0.05, 1.7, 0.05, MAT.metal, s * 0.25, 0.85, 0, ladder); r.rotation.x = -0.12; } for (let k = 0; k < 5; k++) box(0.5, 0.04, 0.12, MAT.metal, 0, 0.2 + k * 0.32, -0.02 * k, ladder); }
const tapeRoll = cyl(0.05, 0.05, 0.03, M.std(0xb8a878), 0, 0, 0, croom, 14); tapeRoll.rotation.x = PI / 2;
const heroC = own(makeStick(heroOpt), croom); glasses(heroC);
const rivalC = own(makeStick({ shirt: 0xd82a2a, hat: "hair", hatColor: 0x1a1a1a, shoes: 0xffffff, belt: 0xffffff, faceBase: { browCol: "#1a1a1a", browW: 13 } }), croom); headband(rivalC, 0xffffff);
const dripPuffs = makePuffs(8, TEX.glowWhite, 0x5a3a1a); adopt(dripPuffs, croom);
const tapeS = makePuffs(12, TEX.glowWhite, 0xfff0a0, THREE.AdditiveBlending); adopt(tapeS, croom);
function croomBase(t) { heroC.root.visible = false; rivalC.root.visible = false; tapeRoll.visible = false; ladder.visible = false; potFill(machine, 0.12); machine.userData.pot.position.set(-0.05, 0.07, 0); machine.userData.pot.rotation.set(0, 0, 0); machine.userData.drip.visible = false; camFlash(pcam, t, []); dripPuffs.forEach((p) => (p.s.visible = false)); tapeS.forEach((p) => (p.s.visible = false)); }
function heroLadder(t, f) {
  ladder.visible = true; const ph = Math.sin(t * 15);
  poseAt(heroC, V(-0.3, 0.84, -0.62), PI - 1.3, { lh: [0.22, 1.0 + 0.03 * ph, 0.25], rh: [0.42, 1.06 - 0.03 * ph, 0.15], lean: 0.05, nod: -0.1 });
  face(heroC, t, 0.3, f);
  tapeRoll.visible = true; tapeRoll.position.copy(heroC.handWorld("r")).sub(CP).add(V(0.03, 0.02, 0));
}

// ================================================================== 3. the stairwell (0,0,300)
const SP = V(0, 0, 300);
const stairs = new THREE.Group(); stairs.position.copy(SP); scene.add(stairs);
const SW = (x, y, z) => SP.clone().add(V(x, y, z));
const RUN = 0.5, RISE = 0.3, NST = 32;
const stepAt = (s) => V(0, -s * RISE, -s * RUN); // top of step s (local)
{
  const cm = new THREE.MeshStandardMaterial({ map: T.concrete, roughness: 0.9 });
  for (let k = 0; k < NST; k++) { const st = box(2.2, RISE, RUN, cm, 0, -k * RISE - RISE / 2, -k * RUN, stairs); st.receiveShadow = true; const nose = box(2.2, 0.03, 0.06, M.std(0xe8c840), 0, -k * RISE - 0.015, -k * RUN + RUN / 2 - 0.03, stairs); }
  const top = box(2.2, 0.3, 3, cm, 0, -0.15, 1.75, stairs);
  for (const s of [-1, 1]) { const wall = mesh(new THREE.PlaneGeometry(22, 14), MAT.wall); wall.position.set(s * 1.1, -3, -7); wall.rotation.y = -s * PI / 2; stairs.add(wall); }
  // the red handrail along the right wall
  const rp = []; for (let k = -4; k <= NST; k += 4) rp.push(V(0.98, 0.9 - k * RISE, -k * RUN));
  const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp), 60, 0.035, 8), MAT.rail); stairs.add(rail);
  const floors = [["FLOOR 3 · LAB", 0], ["FLOOR 2", 11], ["FLOOR 1", 21], ["COFFEE ↓", 30]];
  floors.forEach(([txt, k]) => { const b = makeBoard(1.3, 0.42, (g, w, h) => { g.fillStyle = "#14213d"; g.fillRect(0, 0, w, h); signText(g, txt, w / 2, h / 2 + 4, h * 0.5, "#ffd23f", null); }, { frame: false, glow: 0.9, parent: stairs }); b.position.set(-1.07, 1.9 - k * RISE, -k * RUN); b.rotation.y = PI / 2; });
  for (let k = 2; k < NST; k += 8) { const l = glowSprite(0xfff4d8, 1.6, TEX.glowWhite, stairs); l.position.set(0, 2.8 - k * RISE, -k * RUN); l.material.opacity = 0.35; }
}
const runner = own(makeStick({ shirt: 0xd82a2a, hat: "hair", hatColor: 0x1a1a1a, shoes: 0xffffff, belt: 0xffffff, faceBase: { browCol: "#1a1a1a", browW: 13 } }), stairs); headband(runner, 0xffffff);
const crowd = [0x8a5aa8, 0xd8a83a, 0x3a8ab8, 0x5aa86a, 0xe87a3a, 0x6a6a8a].map((c, i) => own(makeStick({ shirt: c, hat: "hair", hatColor: [0x2a1a10, 0xd8b060, 0x1a1a1a, 0x7a4a2a, 0x1a1a1a, 0xb8b8b8][i], faceBase: { browCol: "#2a1a10", browW: 12 } }), stairs));
const crowdMugs = crowd.map((c, i) => makeMug(stairs, [0xe8e4dc, 0xe8c840, 0x8ad8e8, 0xe86a6a, 0x9ae88a, 0xffffff][i]));
const dust = makePuffs(14, TEX.glowWhite, 0xd8d4c8); adopt(dust, stairs);
function stairsBase() { runner.root.visible = false; crowd.forEach((c) => (c.root.visible = false)); crowdMugs.forEach((m) => (m.visible = false)); dust.forEach((p) => (p.s.visible = false)); }
// a stickman on the stairs at continuous step s (up = facing +z, i.e. climbing), running or strolling
function onStairs(ch, s, x, up, t, speed, f, seed, o = {}) {
  const p = stepAt(Math.max(0, s)); p.x = x; ch.root.visible = true;
  const ph = t * speed * PI * 2 + seed;
  const pose = walkPose(ph, o.run ? 1.5 : 1);
  if (o.run) { pose.lean = up ? 0.35 : -0.05; pose.lh = [-0.34, 1.05 + 0.15 * Math.sin(ph), 0.05 + 0.25 * Math.sin(ph)]; pose.rh = [0.34, 1.05 - 0.15 * Math.sin(ph), 0.05 - 0.25 * Math.sin(ph)]; }
  if (o.mug) pose.rh = [0.15, 1.1, 0.3];
  ch.root.position.copy(p).add(V(0, Math.abs(Math.sin(ph)) * (o.run ? 0.06 : 0.02), 0)); ch.root.rotation.set(0, up ? 0 : PI, 0); ch.root.updateMatrixWorld(true); ch.pose(pose);
  face(ch, t, seed, f);
}

// ================================================================== 4. the internet (-300,0,0)
const WP = V(-300, 0, 0);
const web = new THREE.Group(); web.position.copy(WP); scene.add(web);
const WW = (x, y, z) => WP.clone().add(V(x, y, z));
const globeTex = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = "#1a5aa8"; g.fillRect(0, 0, w, h); g.fillStyle = "#4ab86a"; const r = mulberry(31);
  for (let k = 0; k < 18; k++) { g.beginPath(); const x = r() * w, y = h * 0.15 + r() * h * 0.7; for (let j = 0; j < 9; j++) { const a = j / 9 * PI * 2; const rr = 20 + r() * 40; g.lineTo(x + Math.cos(a) * rr * 1.4, y + Math.sin(a) * rr); } g.fill(); }
  g.strokeStyle = "rgba(255,255,255,0.25)"; g.lineWidth = 2; for (let k = 1; k < 8; k++) { g.beginPath(); g.moveTo(0, k * h / 8); g.lineTo(w, k * h / 8); g.stroke(); }
});
const globe = mesh(new THREE.SphereGeometry(1.4, 40, 24), new THREE.MeshStandardMaterial({ map: globeTex, roughness: 0.6, emissive: 0x2a4a8a, emissiveIntensity: 0.3 })); globe.position.set(0, 2.0, -1); web.add(globe);
const halo = glowSprite(0x6a9aff, 4.8, TEX.glowWhite, web); halo.position.copy(globe.position); halo.material.opacity = 0.5;
const ring = []; for (let k = 0; k < 12; k++) { const m = makeBoard(0.62, 0.5, drawFeed, { frame: true, frameMat: MAT.beige, glow: 1.0, parent: web, state: "pot:0.8:live", res: 0.35 }); ring.push(m); }
const ringFlags = ["USA", "JAPAN", "UK", "BRAZIL", "INDIA", "AUSTRALIA", "GERMANY", "CANADA", "KENYA", "FRANCE", "MEXICO", "KOREA"];
const flagTags = ringFlags.map((n) => { const b = makeBoard(0.62, 0.16, (g, w, h) => { g.fillStyle = "#ffd23f"; g.fillRect(0, 0, w, h); signText(g, n, w / 2, h / 2 + 3, h * 0.6, "#14213d", null); }, { frame: false, glow: 0.8, parent: web }); return b; });
const banner93 = label("1993 · ON THE WEB", 2.6, web, "#ffffff", "#14213d", 0.42);
const counter = makeBoard(2.4, 0.6, (g, w, h, st) => { g.fillStyle = "#14213d"; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 40); g.fill(); signText(g, "VIEWERS: " + (st || "0"), w / 2, h / 2 + 6, h * 0.42, "#7aff8a", null); }, { frame: false, glow: 0.9, parent: web, state: "0" });
const title = makeBoard(3.0, 1.3, (g, w, h) => { g.fillStyle = "#ffd23f"; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 60); g.fill(); g.lineWidth = 14; g.strokeStyle = "#14213d"; g.stroke(); signText(g, "THE WORLD'S", w / 2, h * 0.32, h * 0.2, "#14213d", null); signText(g, "FIRST WEBCAM", w / 2, h * 0.66, h * 0.3, "#e82a2a", "#14213d"); }, { frame: false, glow: 0.8, parent: web, transparent: true });
const trophyCam = makeCam(web);
const pedestal = cyl(0.45, 0.55, 1.0, MAT.white, 0, 0.5, 0, web, 24); withOutline(pedestal, 0.008); pedestal.position.set(0, 0.5, 6);
const potShow = makeCoffeeMachine(web); potShow.position.set(0, 1.0, 6); potShow.scale.setScalar(1.8);
const sold = makeBoard(2.4, 1.1, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.strokeStyle = "#e82a2a"; g.lineWidth = 16; g.strokeRect(10, 10, w - 20, h - 20); signText(g, "SOLD!", w / 2, h * 0.38, h * 0.34, "#e82a2a", null); signText(g, "ONLINE AUCTION · 2001", w / 2, h * 0.74, h * 0.13, "#14213d", null); }, { frame: false, glow: 0.8, parent: web });
const gavelG = new THREE.Group(); web.add(gavelG); { const hd = cyl(0.09, 0.09, 0.34, M.std(0x6a3a1a), 0, 0, 0, gavelG, 14); hd.rotation.z = PI / 2; withOutline(hd, 0.005); const hn = box(0.05, 0.5, 0.05, M.std(0x8a5a2a), 0, -0.26, 0, gavelG); }
const confetti = makePuffs(20, TEX.glowWhite, 0xffd23f, THREE.AdditiveBlending); adopt(confetti, web);
function webBase(t) {
  globe.rotation.y = t * 0.4; pedestal.visible = false; potShow.visible = false; title.visible = false; trophyCam.visible = false; banner93.visible = false; counter.visible = false; sold.visible = false; gavelG.visible = false; confetti.forEach((p) => (p.s.visible = false));
  ring.forEach((m, i) => { m.visible = false; flagTags[i].visible = false; });
}
function ringAt(t, t0, cpos) {
  ring.forEach((m, i) => {
    const a = i / ring.length * PI * 2 + t * 0.25, rr = 2.4 + (i % 2) * 0.5, y = 2.0 + Math.sin(i * 1.7) * 1.3;
    const p = showPop(m, t, t0 + i * 0.12, 1); m.position.set(Math.sin(a) * rr, y, -1 + Math.cos(a) * rr); m.lookAt(cpos);
    redrawBoard(m, "pot:0.8:live:" + Math.floor(t * 3));
    const tag = flagTags[i]; tag.visible = p > 0.5; tag.position.copy(m.position).add(V(0, -0.36, 0)); tag.quaternion.copy(m.quaternion);
  });
}

// ================================================================== story times
const CUT = (n) => LS(n) - 0.1;
const tCoffee = wt("coffee", 1), tThree = wt("three", 1), tWith = wt("with", 1), tRacing = wt("racing", 1), tLast = wt("last", 1);
const tGrabs = wt("grabs", 2), tI2 = wt("i", 2), tSpying = wt("spying", 2);
const tLook = wt("look", 3), tWatch = wt("watch", 3);
const tRival4 = wt("rival", 4), tShoes = wt("shoes", 4);
const tFaster = wt("faster", 5);
const tSprint6 = wt("sprint", 6), tEmpty6 = wt("empty", 6);
const tCable = wt("cable", 7), tTime7 = wt("time", 7);
const tTiny = wt("tiny", 8), tFlickers = wt("flickers", 8), tEvery8 = wt("every", 8);
const tLive = wt("live", 9), tFull9 = wt("full", 9);
const tSprints = wt("sprints", 10), tJust = wt("just", 10), tStrolls = wt("strolls", 10), tMugs = wt("mugs", 10);
const tSnapped = wt("snapped", 11), tThree11 = wt("three", 11), tMinute = wt("minute", 11);
const tOnline = wt("online", 13), tMillions = wt("millions", 13);
const tFirst = wt("first", 14), tWebcam = wt("webcam", 14);
const tSold = wt("sold", 15), tDollars = wt("dollars", 15);
const tWalk = wt("walk", 16);
const feedStatic = (t) => "static:" + Math.floor(t * 12);
const feedPot = (t, fill = 0.85, live = true) => `pot:${fill}:${live ? "live" : ""}`;

// ================================================================== shots: the coffee room
// 1a: on the ladder, tongue out, taping the camera above the pot
const rig1a = makeRig([{ t: -0.1, c: FR(CW(-0.25, 2.05, -0.8), 3.9, 60, -2, 46) }, { t: tCoffee, c: FR(CW(-0.25, 2.1, -0.8), 3.4, 54, -2, 46) }]);
function setup1a(t) {
  croomBase(t); heroLadder(t, { eyes: "squint", mouth: "tongue", brow: -0.5, look: { x: 0, y: 0.6 } });
  burst(tapeS, t, 0.05, CW(-0.32, 1.92, -1.1).sub(CP), { life: 0.7, spread: 0.25, rise: 0.15, size: 0.06, op: 1, stagger: 0.4 });
  return { ...zoomIn(rig1a(t), t, -0.1, 0.22, 0.3), mood: "coffee", center: CW(0, 0, -1), shadow: 3 };
}
// 1b: the pot (nearly empty) under the camera
const rig1b = makeRig([{ t: tCoffee - 0.15, c: FR(CW(-0.35, 1.35, -1.35), 1.9, -38, 14, 42) }, { t: tThree, c: FR(CW(-0.35, 1.35, -1.35), 1.6, -32, 14, 42) }]);
function setup1b(t) { croomBase(t); heroLadder(t, { eyes: "squint", mouth: "tongue" }); camFlash(pcam, t, [tCoffee + 0.12]); return { ...punch(rig1b(t), t, wt("pot", 1) - 0.04, 0.14, 0.1), mood: "coffee", center: CW(0, 0, -1), shadow: 3 }; }
// 1c: "three floors" — dive straight down the stairwell
const rig1c = makeRig([{ t: tThree - 0.15, c: cam(SW(0, 3.4, 2.4), SW(0, -1.5, -6), 50) }, { t: tWith, c: cam(SW(0, 2.6, 0.2), SW(0, -7.5, -13), 54) }]);
function setup1c(t) { stairsBase(); return { ...rig1c(t), mood: "stairs", center: SW(0, -4, -8), shadow: 10 }; }
// 1d: the whole lab racing up the stairs, mugs out
const rig1d = makeRig([{ t: tWith - 0.15, c: cam(SW(0.2, 1.6, 1.6), SW(0, -0.6, -3), 52) }, { t: tLast, c: cam(SW(0.2, 1.5, 0.9), SW(0, -0.4, -2.2), 50) }]);
function setup1d(t) {
  stairsBase();
  crowd.forEach((c, i) => { const s = 7 + (i % 3) * 2.2 - (t - tWith) * 5.0 + Math.floor(i / 3) * 1.1; onStairs(c, s, -0.5 + (i % 3) * 0.5, true, t, 2.6, { eyes: i % 2 ? "wide" : "squint", mouth: i % 2 ? "o" : "teeth", brow: -0.6, sweat: i % 2 === 0 }, i * 0.7, { run: true }); crowdMugs[i].visible = true; crowdMugs[i].position.copy(c.handWorld("r")).sub(SP).add(V(0, -0.05, 0.03)); mugSteam(crowdMugs[i], t, false); });
  burst(dust, t, tWith, stepAt(5), { life: 1.0, spread: 1.0, rise: 0.3, size: 0.3, op: 0.5, stagger: 0.8 });
  return { ...whip(rig1d(t), t, tWith - 0.1, 0.5, 0.25), mood: "stairs", center: SW(0, -2, -3), shadow: 6 };
}
// 1e: back to him: the last cup taunt — tongue out, tape squeal, camera LED on
const rig1e = makeRig([{ t: tLast - 0.15, c: FR(CW(-0.25, 2.3, -0.7), 2.9, 74, 0, 44) }, { t: CUT(2) + 0.1, c: FR(CW(-0.25, 2.32, -0.7), 2.5, 70, 0, 44) }]);
function setup1e(t) { croomBase(t); heroLadder(t, { eyes: "happy", mouth: "tongue", brow: 0.3, look: { x: 0, y: 0.6 } }); return { ...punch(rig1e(t), t, tLast - 0.04, 0.1, 0.1), mood: "coffee", center: CW(0, 0, -1), shadow: 3 }; }
// 6b: the rival bursts in — holds up the empty pot, one sad drip
const rig6b = makeRig([{ t: tEmpty6 - 0.15, c: FR(CW(0.3, 1.5, -0.5), 3.4, 18, 4, 44) }, { t: CUT(7) + 0.1, c: FR(CW(0.3, 1.55, -0.5), 2.9, 12, 4, 44) }]);
function setup6b(t) {
  croomBase(t);
  poseAt(rivalC, V(0.25, 0, -0.55), 0.35, { rh: [0.25, 1.7, 0.3], lh: [-0.35, 0.9, 0.1], lean: -0.05 }); face(rivalC, t, 0.4, { eyes: "wide", mouth: "wavy", brow: 1.0, sweat: true });
  const pot = machine.userData.pot; const hw = rivalC.handWorld("r").sub(CP).sub(machine.position);
  pot.position.copy(hw).add(V(0.14, -0.15, 0)); pot.rotation.set(0, 0, 2.6); potFill(machine, 0);
  const dp = sstep(tEmpty6, tEmpty6 + 0.5, t); machine.userData.drip.visible = t > tEmpty6 && dp < 1; machine.userData.drip.position.set(0, 0.28 + dp * 0.4, 0);
  return { ...punch(rig6b(t), t, tEmpty6 - 0.04, 0.14, 0.1), mood: "coffee", center: CW(0, 0, -1), shadow: 3 };
}
// 11: mechanism — the camera snaps the pot three times a minute (flashes)
const rig11 = makeRig([{ t: CUT(11) - 0.1, c: FR(CW(-0.3, 1.5, -1.25), 2.2, 30, 10, 44) }, { t: CUT(12) + 0.1, c: FR(CW(-0.3, 1.5, -1.25), 1.7, 22, 10, 44) }]);
function setup11(t) { croomBase(t); potFill(machine, 0.85); camFlash(pcam, t, [tSnapped, tThree11, tMinute]); return { ...punch(punch(rig11(t), t, tSnapped - 0.04, 0.08, 0.1), t, tMinute - 0.04, 0.08, 0.1), mood: "coffee", center: CW(0, 0, -1), shadow: 3 }; }

// ================================================================== shots: the lab
const heroCam = (d, az = 0, el = 6, fov = 40) => FR(HERO.clone().add(V(0, 1.4, 0)), d + 1.9, 180 + az, el, fov); // from the screen side
// 2a: the boss grabs his collar while he wires
const BOSS = V(-0.85, 0, 0.95);
function bossGrab(t, shout) {
  poseAt(boss, BOSS, PI / 2 + 0.25, {});
  const chest = hero.root.localToWorld(V(0, 1.42, 0.16)); const toL = (w) => boss.root.worldToLocal(w.clone());
  const sh = shout ? 0.04 * Math.sin(t * 22) : 0; const lh = toL(chest.clone().add(V(0, sh, 0.07))), rh = toL(chest.clone().add(V(0, sh, -0.07)));
  boss.pose(P({ lh: [lh.x, lh.y, lh.z], rh: [rh.x, rh.y, rh.z], lean: 0.12, lpole: [-0.6, -0.6, 0], rpole: [0.6, -0.6, 0] }));
  face(boss, t, 0.5, shout ? { eyes: "wide", mouth: Math.floor(t * 9) % 2 ? "shout" : "teeth", brow: -1.0 } : { eyes: "squint", mouth: "frown", brow: -0.9 });
}
const rig2a = makeRig([{ t: CUT(2) - 0.1, c: FR(V(-0.4, 1.45, 0.85), 4.4, 208, 12, 44) }, { t: tI2, c: FR(V(-0.4, 1.47, 0.85), 3.9, 204, 12, 44) }]);
function setup2a(t) {
  labBase(t); const g = sstep(tGrabs - 0.1, tGrabs + 0.2, t);
  heroAt(t, { eyes: "dot", mouth: "flat", look: { x: 0, y: -0.6 } }, { wire: true, lift: 0.08 * g });
  if (g > 0.01) bossGrab(t, false); else { poseAt(boss, BOSS.clone().add(V(-0.3, 0, 0.2)), PI / 2 + 0.25, {}); face(boss, t, 0.5, { eyes: "squint", mouth: "frown", brow: -0.9 }); }
  return { ...punch(rig2a(t), t, tGrabs - 0.04, 0.12, 0.1), mood: "lab", center: V(0, 0, 0), shadow: 4 };
}
const bossCam = (d, az = 0, el = 4, fov = 40) => FR(BOSS.clone().add(V(0, 1.38, 0)), d + 1.9, az, el, fov);
const rig2b = makeRig([{ t: tI2 - 0.15, c: bossCam(1.3, 150, 5) }, { t: CUT(3) + 0.1, c: bossCam(1.0, 144, 5) }]);
function setup2b(t) { labBase(t); heroAt(t, { eyes: "dot", mouth: "flat", look: { x: 0, y: -0.6 } }, { wire: true, lift: 0.08 }); bossGrab(t, true); return { ...zoomIn(punch(rig2b(t), t, tSpying - 0.04, 0.1, 0.1), t, tI2 - 0.1, 0.14, 0.2), mood: "lab", center: V(0, 0, 0), shadow: 3 }; }
// 3a: doesn't look up (typing) / 3b: "Watch the pot." — taps the blank screen
const rig3a = makeRig([{ t: CUT(3) - 0.1, c: heroCam(1.5, 14, 14) }, { t: tWatch, c: heroCam(1.2, 10, 14) }]);
function setup3a(t) { labBase(t); heroAt(t, { eyes: "dot", mouth: "flat", look: { x: 0, y: -0.7 } }, { type: true }); bossGrab(t, false); boss.root.visible = t < tLook + 0.3; return { ...rig3a(t), mood: "lab", center: V(0, 0, 0), shadow: 3 }; }
const rig3b = makeRig([{ t: tWatch - 0.15, c: FR(V(0.05, 1.35, 0.4), 2.7, 118, 8, 44) }, { t: CUT(4) + 0.1, c: FR(V(0.05, 1.35, 0.4), 2.3, 112, 8, 44) }]);
function setup3b(t) { labBase(t, () => feedStatic(t)); heroAt(t, { eyes: "smug", mouth: "flat", brow: -0.3 }, { extra: { rh: [0.05, 1.18, 0.62], lh: [-0.3, 0.98, 0.1] } }); return { ...punch(rig3b(t), t, wt("pot", 3) - 0.04, 0.1, 0.1), mood: "lab", center: V(0, 0, 0), shadow: 3 }; }
// 4a/4b/5: down the hall — the rival's desk, shoes, best-time sign; smug stretch
const RIV = V(4.1, 0, 2.3);
function rivalAt(t, f, o = {}) {
  const ph = t * 10;
  const pose = o.jog ? Object.assign(walkPose(ph * 1.4, 0.7), { lh: [-0.3, 1.2 + 0.1 * Math.sin(ph), 0.2], rh: [0.3, 1.2 - 0.1 * Math.sin(ph), 0.2] }) : P(o.stretch ? { lh: [-0.2, 2.0, -0.05], rh: [0.2, 2.0, -0.05], lpole: [-1, 0, 0], rpole: [1, 0, 0] } : { lh: [-0.3, 0.98, 0.1], rh: [0.3, 0.98, 0.1] });
  rival.root.visible = true; rival.root.position.copy(RIV).add(V(0, o.jog ? Math.abs(Math.sin(ph * 1.4)) * 0.05 : 0, 0)); rival.root.rotation.set(0, o.ry ?? -0.5, 0); rival.root.updateMatrixWorld(true); rival.pose(pose); face(rival, t, 0.6, f);
}
const rig4a = makeRig([{ t: CUT(4) - 0.1, c: cam(V(1.0, 1.8, 4.6), V(4.3, 1.2, 1.4), 48) }, { t: tRival4, c: cam(V(1.6, 1.7, 4.4), V(4.3, 1.2, 1.5), 46) }]);
function setup4a(t) { labBase(t); heroAt(t, { eyes: "dot", mouth: "flat" }, { type: true }); rivalAt(t, { eyes: "smug", mouth: "smirk" }, { stretch: Math.floor(t * 1.2) % 2 === 0 }); return { ...whip(rig4a(t), t, CUT(4), -0.6, 0.25), mood: "lab", center: V(3, 0, 1), shadow: 5 }; }
const rivCam = (d, az = 0, el = 5, fov = 42) => FR(RIV.clone().add(V(0, 1.38, 0)), d + 1.9, az, el, fov);
const rig4b = makeRig([{ t: tRival4 - 0.15, c: rivCam(1.6, -40, 6) }, { t: CUT(5) + 0.1, c: rivCam(1.3, -34, 6) }]);
function setup4b(t) { labBase(t); rivalAt(t, { eyes: "smug", mouth: t > tShoes ? "grin" : "smirk", brow: 0.4 }, { stretch: true }); return { ...punch(rig4b(t), t, tShoes - 0.04, 0.1, 0.1), mood: "lab", center: V(4, 0, 2), shadow: 3 }; }
const rig5 = makeRig([{ t: CUT(5) - 0.1, c: rivCam(1.4, -20, 4) }, { t: CUT(6) + 0.1, c: rivCam(1.1, -16, 4) }]);
function setup5(t) { labBase(t); const jog = t > tFaster - 0.1; rivalAt(t, jog ? { eyes: "happy", mouth: "teeth", brow: 0.6 } : { eyes: "smug", mouth: "smirk", brow: 0.5, look: { x: 0.6, y: 0 } }, { jog }); return { ...punch(rig5(t), t, tFaster - 0.04, 0.1, 0.1), mood: "lab", center: V(4, 0, 2), shadow: 3 }; }
// 7: still wiring — plugs a cable into the PC, sparks
const rig7a = makeRig([{ t: CUT(7) - 0.1, c: heroCam(1.3, 24, 10) }, { t: tCable, c: heroCam(1.05, 20, 10) }]);
function setup7a(t) { labBase(t); heroAt(t, { eyes: "squint", mouth: "teeth", brow: -0.8, sweat: true }, { wire: true, fast: true }); return { ...rig7a(t), mood: "lab", center: V(0, 0, 0), shadow: 3 }; }
const rig7b = makeRig([{ t: tCable - 0.15, c: FR(V(0.5, 0.95, -0.1), 1.3, 150, 20, 42) }, { t: CUT(8) + 0.1, c: FR(V(0.5, 0.95, -0.1), 1.05, 140, 20, 42) }]);
function setup7b(t) {
  labBase(t); heroAt(t, { eyes: "squint", mouth: "teeth", brow: -0.8 }, { wire: true, fast: true, extra: { rh: [-0.42, 0.98, 0.72] } });
  [tCable, tTime7].forEach((tt) => burst(sparks, t, tt, V(0.5, 0.95, -0.12), { life: 0.5, spread: 0.3, rise: 0.25, size: 0.06, op: 1, stagger: 0.12 }));
  return { ...punch(punch(rig7b(t), t, tCable - 0.04, 0.1, 0.1), t, tTime7 - 0.04, 0.1, 0.1), mood: "lab", center: V(0, 0, 0), shadow: 3 };
}
// 8a: the screen — static, then a tiny grey picture flickers in; 8b: every screen in the lab lights up
const scrW = () => heroDesk.crt.userData.scr.getWorldPosition(new THREE.Vector3());
const rig8a = makeRig([{ t: CUT(8) - 0.1, c: FR(V(0, 1.05, 0.04), 1.1, 0, 2, 40) }, { t: tEvery8, c: FR(V(0, 1.05, 0.04), 0.8, 0, 2, 40) }]);
function feedAt(t, tOn) { if (t < tOn) return "off"; if (t < tOn + 0.9) return Math.floor(t * 14) % 3 === 0 ? feedPot(t, 0.15, false) : feedStatic(t); return feedPot(t, 0.15, false); }
function setup8a(t) { labBase(t, () => feedAt(t, tTiny - 0.1)); heroAt(t, { eyes: "big", mouth: "o", brow: 0.8 }, { type: false }); hero.root.visible = false; return { ...punch(rig8a(t), t, tFlickers - 0.04, 0.08, 0.1), mood: "lab", center: V(0, 0, 0), shadow: 3 }; }
const rig8b = makeRig([{ t: tEvery8 - 0.15, c: cam(V(0.3, 3.0, -3.9), V(-0.5, 1.3, 0.6), 52) }, { t: CUT(9) + 0.1, c: cam(V(0.2, 2.8, -3.5), V(-0.5, 1.3, 0.6), 52) }]);
function setup8b(t) { labBase(t, (i) => (t > tEvery8 + i * 0.12 ? feedPot(t, 0.15, false) : "off")); heroAt(t, { eyes: "big", mouth: "grin", brow: 0.8 }, { extra: { lh: [-0.4, 1.7, 0.2], rh: [0.4, 1.7, 0.2] } }); matesAt(t, { eyes: "big", mouth: "o", brow: 0.8 }); return { ...rig8b(t), mood: "lab", center: V(0, 0, 0), shadow: 6 }; }
// 9: the feed — the pot, LIVE, freshly full (the level rises)
const rig9 = makeRig([{ t: CUT(9) - 0.1, c: FR(V(0, 1.05, 0.04), 0.95, 0, 2, 40) }, { t: CUT(10) + 0.1, c: FR(V(0, 1.05, 0.04), 0.7, 0, 2, 40) }]);
function setup9(t) { const fill = Math.round(lerp(0.15, 0.95, sstep(tLive, tFull9 + 0.3, t)) * 20) / 20; labBase(t, () => feedPot(t, fill, t > tLive - 0.05)); heroAt(t, { eyes: "big", mouth: "grin" }); hero.root.visible = false; return { ...punch(punch(rig9(t), t, tLive - 0.04, 0.1, 0.1), t, tFull9 - 0.04, 0.08, 0.1), mood: "lab", center: V(0, 0, 0), shadow: 3 }; }
// 12: nobody walks to an empty pot — everyone sips at their desks, hero leans back
const rig12 = makeRig([{ t: CUT(12) - 0.1, c: cam(V(-1.3, 3.4, -4.4), V(-1.5, 1.3, 0.7), 58) }, { t: CUT(13) + 0.1, c: cam(V(-1.3, 3.2, -4.0), V(-1.5, 1.3, 0.7), 58) }]);
function setup12(t) { labBase(t, () => feedPot(t, 0.85, true)); matesAt(t, { eyes: "happy", mouth: "smile", blush: true }, { sip: true }); heroAt(t, { eyes: "happy", mouth: "smirk" }, { extra: { rh: [0.12, 1.42, 0.3], lean: -0.12 } }); labMugs[3].visible = true; labMugs[3].position.copy(hero.handWorld("r")).add(V(0, -0.06, 0.02)); mugSteam(labMugs[3], t); return { ...rig12(t), mood: "lab", center: V(0, 0, 0), shadow: 6 }; }
// 16: the ending — feet up, sipping, wink; the rival in the back, panting with an empty mug
const rig16 = makeRig([{ t: CUT(16) - 0.1, c: heroCam(2.4, -24, 12, 46) }, { t: tWalk, c: heroCam(2.0, -20, 12, 46) }, { t: DUR, c: heroCam(1.85, -18, 12, 46) }]);
function setup16(t) {
  labBase(t, () => feedPot(t, 0.85, true));
  heroAt(t, t > tWalk - 0.2 ? { eyes: "wink", mouth: "grin", brow: 0.5 } : { eyes: "happy", mouth: "smirk" }, { ry: PI - 0.4, extra: { rh: [0.14, 1.45, 0.3], lh: [-0.3, 0.98, 0.1], lean: -0.1 } });
  labMugs[3].visible = true; labMugs[3].position.copy(hero.handWorld("r")).add(V(0, -0.06, 0.02)); mugSteam(labMugs[3], t);
  rival.root.visible = true; rival.root.position.set(-1.45, 0, 0.5); rival.root.rotation.set(0, PI - 0.5, 0); rival.root.updateMatrixWorld(true); rival.pose(P({ lean: 0.45, lh: [-0.2, 0.55, 0.4], rh: [0.25, 1.15, 0.35], hipY: 0.72 }));
  face(rival, t, 0.6, { eyes: "closed", mouth: Math.floor(t * 5) % 2 ? "o" : "wavy", sweat: true, brow: 0.8 });
  labMugs[0].visible = true; labMugs[0].position.copy(rival.handWorld("r")).add(V(0, -0.06, 0.02)); mugSteam(labMugs[0], t, false);
  return { ...punch(rig16(t), t, tWalk - 0.04, 0.06, 0.12), mood: "lab", center: V(0, 0, 0), shadow: 4 };
}

// ================================================================== shots: the stairwell
// 6a: the rival sprints down three floors
const rig6a = makeRig([{ t: CUT(6) - 0.1, c: cam(SW(0.4, 1.8, 1.5), SW(0, -0.6, -2.5), 48) }, { t: tEmpty6, c: cam(SW(0.4, -1.2, -3.5), SW(0, -3.5, -7.5), 48) }]);
function runnerS(t, t0, speed = 6) { return (t - t0) * speed; }
function setup6a(t) { stairsBase(); const s = runnerS(t, CUT(6) - 0.3, 5); onStairs(runner, s, 0.1, false, t, 3.2, { eyes: "squint", mouth: "teeth", brow: -0.8, sweat: true }, 0.4, { run: true }); burst(dust, t, CUT(6), stepAt(2), { life: 0.8, spread: 0.5, rise: 0.2, size: 0.2, op: 0.4, stagger: 1.5 }); return { ...rig6a(t), mood: "stairs", center: SW(0, -2, -4), shadow: 6 }; }
// 10a: he sprints down again, smug; 10b: just as everyone strolls UP past him with full, steaming mugs
const rig10a = makeRig([{ t: CUT(10) - 0.1, c: cam(SW(-0.5, 1.6, 1.4), SW(0.1, -0.5, -2.5), 48) }, { t: tJust, c: cam(SW(-0.5, 0.4, -0.8), SW(0.1, -1.6, -4.6), 48) }]);
function setup10a(t) { stairsBase(); onStairs(runner, runnerS(t, CUT(10) - 0.3, 4.5), 0.3, false, t, 3.2, { eyes: "smug", mouth: "grin", brow: -0.4 }, 0.4, { run: true }); return { ...rig10a(t), mood: "stairs", center: SW(0, -2, -4), shadow: 6 }; }
const rig10b = makeRig([{ t: tJust - 0.15, c: cam(SW(0.6, -1.2, -11.8), SW(-0.1, -2.4, -7.5), 48) }, { t: CUT(11) + 0.1, c: cam(SW(0.6, -1.4, -11.0), SW(-0.1, -2.4, -7.5), 46) }]);
function setup10b(t) {
  stairsBase();
  const sR = 13 + clamp(t - tJust, 0, 0.35) * 4; onStairs(runner, sR, 0.35, false, t, t > tJust + 0.35 ? 0 : 3.2, t > tStrolls ? { eyes: "wide", mouth: "o", brow: 1.0, sweat: true } : { eyes: "smug", mouth: "grin" }, 0.4, { run: t < tJust + 0.35 });
  if (t > tJust + 0.35) runner.root.rotation.y = PI + 0.6;
  crowd.forEach((c, i) => { const s = 17 + i * 1.3 - (t - tJust) * 1.6; onStairs(c, s, -0.45 + (i % 2) * 0.25, true, t, 1.1, { eyes: "happy", mouth: "smile", blush: i % 2 === 0 }, i * 0.9, { mug: true }); crowdMugs[i].visible = true; crowdMugs[i].position.copy(c.handWorld("r")).sub(SP).add(V(0, -0.06, 0.02)); mugSteam(crowdMugs[i], t); });
  return { ...punch(rig10b(t), t, tMugs - 0.04, 0.1, 0.1), mood: "stairs", center: SW(0, -4, -8), shadow: 6 };
}

// ================================================================== shots: the internet
const rig13 = makeRig([{ t: CUT(13) - 0.1, c: FR(WW(0, 2.0, -1), 9.5, 0, 4, 50) }, { t: CUT(14) + 0.1, c: FR(WW(0, 2.0, -1), 7.8, 8, 4, 50) }]);
function setup13(t) {
  webBase(t); const c = rig13(t); ringAt(t, tOnline - 0.2, c.pos);
  showPop(banner93, t, CUT(13) + 0.05, 1.3); banner93.position.set(0, 4.3, -0.4); banner93.lookAt(c.pos);
  counter.visible = t > tMillions - 0.1; counter.scale.setScalar(0.9); counter.position.set(0, -0.15, 0.2); counter.lookAt(c.pos);
  const n = Math.floor(lerp(0, 2400000, sstep(tMillions - 0.1, LE(13) + 0.3, t)) / 1000) * 1000; redrawBoard(counter, n.toLocaleString("en-US") + (n >= 2400000 ? "+" : ""));
  return { ...zoomIn(c, t, CUT(13), 0.2, 0.3), mood: "web", center: WW(0, 0, 0), shadow: 8 };
}
const rig14 = makeRig([{ t: CUT(14) - 0.1, c: FR(WW(0, 2.4, 1.0), 5.2, 0, 2, 48) }, { t: CUT(15) + 0.1, c: FR(WW(0, 2.4, 1.0), 4.4, 4, 2, 48) }]);
function setup14(t) {
  webBase(t); const c = rig14(t); ringAt(t, -10, c.pos);
  showPop(title, t, tFirst - 0.1, 0.62); title.position.set(0, 3.25, 1.2);
  trophyCam.visible = true; trophyCam.position.set(0, 1.85, 1.5); trophyCam.rotation.set(0.1, t * 1.5, 0); trophyCam.scale.setScalar(3.2); camFlash(trophyCam, t, [tWebcam]);
  if (t > tWebcam) burst(confetti, t, tWebcam, WW(0, 2.6, 1.5).sub(WP), { life: 1.2, spread: 2.0, rise: 0.8, size: 0.12, op: 1, stagger: 0.4 });
  return { ...punch(c, t, tWebcam - 0.04, 0.12, 0.1), mood: "web", center: WW(0, 0, 1), shadow: 6 };
}
const rig15 = makeRig([{ t: CUT(15) - 0.1, c: FR(WW(0, 2.35, 6), 4.8, 10, 6, 46) }, { t: CUT(16) + 0.1, c: FR(WW(0, 2.35, 6), 4.1, 4, 6, 46) }]);
function setup15(t) {
  webBase(t); pedestal.visible = true; potShow.visible = true; potFill(potShow, 0.5);
  showPop(sold, t, tSold - 0.05, 0.7); sold.position.set(0, 3.05, 5.7);
  gavelG.visible = true; const sw = t > tSold - 0.15 ? Math.max(0, 1 - Math.abs(t - tSold) / 0.12) : 0; gavelG.position.set(0.95, 1.7, 6.3); gavelG.rotation.set(0, 0, 0.6 - sw * 1.0);
  if (t > tDollars) burst(confetti, t, tDollars, V(0, 3.0, 6), { life: 1.2, spread: 1.6, rise: 0.6, size: 0.1, op: 1, stagger: 0.4 });
  return { ...punch(rig15(t), t, tSold - 0.04, 0.12, 0.1), mood: "web", center: WW(0, 0, 6), shadow: 5 };
}

// ================================================================== thumbnail (?thumb)
const THUMB = new URLSearchParams(location.search).has("thumb");
const thumbSeg = { t0: -1, t1: 1e9, show: [croom], flash: 0, push: 0, hand: 0, setup: (t) => {
  croomBase(2); potFill(machine, 0.85); camFlash(pcam, 2, [1.95]);
  heroLadder(2, { eyes: "wink", mouth: "tongue", brow: 0.4, look: { x: 0.2, y: 0.3 } });
  return { ...FR(CW(-0.25, 2.0, -0.8), 4.4, 60, 0, 46), mood: "coffee", center: CW(0, 0, -1), shadow: 3 };
} };
function thumbText() {
  const g = octx; g.save(); g.textAlign = "center"; g.lineJoin = "round";
  const line = (txt, y, size, fill, stroke = "#14110f", sw = 0.2, rot = 0) => { g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, sans-serif`; g.lineWidth = size * sw; g.strokeStyle = stroke; g.strokeText(txt, 0, 0); g.fillStyle = fill; g.fillText(txt, 0, 0); g.restore(); };
  line("THE FIRST WEBCAM", H * 0.09, 112, "#ffffff");
  line("WATCHED…", H * 0.16, 104, "#ffd23f");
  line("A COFFEE POT ☕", H * 0.245, 124, "#ff8a5a", "#14110f", 0.2, -0.04);
  g.restore();
}

// ================================================================== segments + frame loop
const allSets = [lab, croom, stairs, web];
const DBG = (f) => (t) => { const c = f(t); if (window.DBGCAM) Object.assign(c, window.DBGCAM()); return c; };
const C = (tt) => tt - 0.1;
installFrames({
  segments: THUMB ? [thumbSeg] : [
    { t0: -1, t1: C(tCoffee), show: [croom], setup: DBG(setup1a), push: 0.04 },
    { t0: C(tCoffee), t1: C(tThree), show: [croom], setup: DBG(setup1b), push: 0.03 },
    { t0: C(tThree), t1: C(tWith), show: [stairs], setup: DBG(setup1c), push: 0.0 },
    { t0: C(tWith), t1: C(tLast), show: [stairs], setup: DBG(setup1d), push: 0.0 },
    { t0: C(tLast), t1: CUT(2), show: [croom], setup: DBG(setup1e), push: 0.03 },
    { t0: CUT(2), t1: C(tI2), show: [lab], setup: DBG(setup2a), push: 0.03 },
    { t0: C(tI2), t1: CUT(3), show: [lab], setup: DBG(setup2b), push: 0.03 },
    { t0: CUT(3), t1: C(tWatch), show: [lab], setup: DBG(setup3a), push: 0.03 },
    { t0: C(tWatch), t1: CUT(4), show: [lab], setup: DBG(setup3b), push: 0.03 },
    { t0: CUT(4), t1: C(tRival4), show: [lab], setup: DBG(setup4a), push: 0.02 },
    { t0: C(tRival4), t1: CUT(5), show: [lab], setup: DBG(setup4b), push: 0.03 },
    { t0: CUT(5), t1: CUT(6), show: [lab], setup: DBG(setup5), push: 0.03 },
    { t0: CUT(6), t1: C(tEmpty6), show: [stairs], setup: DBG(setup6a), push: 0.0 },
    { t0: C(tEmpty6), t1: CUT(7), show: [croom], setup: DBG(setup6b), push: 0.03 },
    { t0: CUT(7), t1: C(tCable), show: [lab], setup: DBG(setup7a), push: 0.03 },
    { t0: C(tCable), t1: CUT(8), show: [lab], setup: DBG(setup7b), push: 0.03 },
    { t0: CUT(8), t1: C(tEvery8), show: [lab], setup: DBG(setup8a), push: 0.03 },
    { t0: C(tEvery8), t1: CUT(9), show: [lab], setup: DBG(setup8b), push: 0.02 },
    { t0: CUT(9), t1: CUT(10), show: [lab], setup: DBG(setup9), push: 0.03 },
    { t0: CUT(10), t1: C(tJust), show: [stairs], setup: DBG(setup10a), push: 0.0 },
    { t0: C(tJust), t1: CUT(11), show: [stairs], setup: DBG(setup10b), push: 0.02 },
    { t0: CUT(11), t1: CUT(12), show: [croom], setup: DBG(setup11), push: 0.03 },
    { t0: CUT(12), t1: CUT(13), show: [lab], setup: DBG(setup12), push: 0.02 },
    { t0: CUT(13), t1: CUT(14), show: [web], setup: DBG(setup13), flash: 0.35, push: 0.02 },
    { t0: CUT(14), t1: CUT(15), show: [web], setup: DBG(setup14), push: 0.02 },
    { t0: CUT(15), t1: CUT(16), show: [web], setup: DBG(setup15), push: 0.02 },
    { t0: CUT(16), t1: DUR + 1, show: [lab], setup: DBG(setup16), push: 0.03 },
  ],
  allSets, flash: true, post: THUMB ? thumbText : null,
  warm: THUMB || new URLSearchParams(location.search).has("nowarm") ? [] : [0.3, 1.2, 2.2, 3.5, 5.0, 6.0, 7.5, 10, 11.9, 13, 14.5, 16.5, 19, 20.8, 22, 23.6, 25, 26.6, 28.5, 30.6, 32.5, 35, 37, 40, 43, 45.5, 48],
});
