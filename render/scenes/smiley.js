// "Why the Smiley Face Exists" Short.
// Places: a bright stage (the 50-million-button hook, Harvey's $45, the button explosion, the money, the diagram, the phone),
// a 1960s insurance office (gloomy workers, the boss's call, the button press), Harvey's studio (drawing the face,
// the clock, the trademark form he never files, the steak), a street (1963 office front, the walk home, the 1970 booth)
// and a Paris street (the trademark stamp).
import {
  THREE, RoundedBoxGeometry, W, H, TL, DUR, clamp, lerp, sstep, easeIO, easeOut, easeIn, V, vl, mulberry, popIn, wt, LS, LE,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS, drawFace, HEAD_R,
  makeStick, blinkAt, talking, signText, makeBoard, redrawBoard, glowSprite, makePuffs, burst, hidePool,
  P, walkPose, cam, makeRig, installFrames, octx,
} from "../lib/core.js";

const rnd2 = mulberry(1963);
const RR = (a, b) => a + (b - a) * rnd2();
const PI = Math.PI;

// ================================================================== moods
Object.assign(MOODS, {
  stage: { top: 0xffc23a, bot: 0xfff0b0, sun: 0xfff4e0, sunI: 2.4, sunDir: [4, 10, 8], hemiS: 0xfff0d0, hemiG: 0x8a6a30, hemiI: 1.15, fog: 0xffe8a0, fogN: 30, fogF: 120, exp: 1.0, sunSky: [0, 0.8, -1], stars: 0 },
  stageDim: { top: 0x2a2a34, bot: 0x4a4a58, sun: 0xfff0d8, sunI: 2.0, sunDir: [2, 10, 6], hemiS: 0x8a8aa0, hemiG: 0x2a2a30, hemiI: 0.55, fog: 0x2a2a34, fogN: 30, fogF: 120, exp: 1.05, sunSky: [0, 0.8, -1], stars: 0 },
  office: { top: 0xd8e4dc, bot: 0xf0f0e0, sun: 0xfff6e0, sunI: 2.1, sunDir: [-5, 10, 7], hemiS: 0xf0f4f0, hemiG: 0x6a6450, hemiI: 1.05, fog: 0xe4e8dc, fogN: 20, fogF: 60, exp: 1.0, sunSky: [0, 1, 0], stars: 0 },
  gloom: { top: 0x8a9098, bot: 0xa8acb0, sun: 0xd8dce8, sunI: 1.3, sunDir: [-5, 10, 7], hemiS: 0xb0b8c8, hemiG: 0x4a4a48, hemiI: 0.8, fog: 0x9aa0a8, fogN: 20, fogF: 60, exp: 1.0, sunSky: [0, 1, 0], stars: 0 },
  studio: { top: 0xf0d8b0, bot: 0xfff0d8, sun: 0xffe8c0, sunI: 2.2, sunDir: [-6, 10, 8], hemiS: 0xfff0d8, hemiG: 0x6a5030, hemiI: 1.05, fog: 0xf0dcc0, fogN: 20, fogF: 60, exp: 1.02, sunSky: [0, 1, 0], stars: 0 },
  street: { top: 0x5aa8e6, bot: 0xdcecf4, sun: 0xfff0d0, sunI: 2.6, sunDir: [-7, 12, 9], hemiS: 0xd0e8ff, hemiG: 0x6a6048, hemiI: 1.0, fog: 0xd8e4ec, fogN: 30, fogF: 120, exp: 1.0, sunSky: [-0.5, 0.5, -1], stars: 0 },
  street70: { top: 0xf0904a, bot: 0xffe0a0, sun: 0xffd8a0, sunI: 2.5, sunDir: [-7, 10, 9], hemiS: 0xffe0c0, hemiG: 0x7a5030, hemiI: 1.0, fog: 0xf8d0a0, fogN: 30, fogF: 120, exp: 1.0, sunSky: [-0.5, 0.3, -1], stars: 0 },
  paris: { top: 0x7ab0e0, bot: 0xf0e8f0, sun: 0xfff0e0, sunI: 2.4, sunDir: [6, 12, 8], hemiS: 0xe0e8ff, hemiG: 0x6a6058, hemiI: 1.05, fog: 0xe0e4f0, fogN: 30, fogF: 120, exp: 1.0, sunSky: [0.5, 0.5, -1], stars: 0 },
});

// ================================================================== smiley drawing (canvas)
// st: { c: circle 0..1, d: dots 0..1, m: grin 0..1, fill, wink, ink, line }
function drawSmiley(g, cx, cy, r, st) {
  const ink = st.ink || "#151515", lw = st.line || r * 0.07;
  g.save(); g.lineCap = "round"; g.lineJoin = "round";
  if (st.fill) { g.fillStyle = st.fill; g.beginPath(); g.arc(cx, cy, r, 0, PI * 2); g.fill(); }
  if (st.c > 0) { g.strokeStyle = ink; g.lineWidth = lw; g.beginPath(); g.arc(cx, cy, r, -PI / 2, -PI / 2 + PI * 2 * Math.min(1, st.c)); g.stroke(); }
  if (st.d > 0) {
    g.fillStyle = ink;
    for (const s of [-1, 1]) {
      const k = clamp((st.d - (s > 0 ? 0.5 : 0)) * 2); if (k <= 0) continue;
      g.beginPath();
      if (st.wink && s > 0) { g.lineWidth = lw; g.strokeStyle = ink; g.moveTo(cx + s * r * 0.34 - r * 0.12, cy - r * 0.28); g.quadraticCurveTo(cx + s * r * 0.34, cy - r * 0.36, cx + s * r * 0.34 + r * 0.12, cy - r * 0.28); g.stroke(); }
      else { g.ellipse(cx + s * r * 0.34, cy - r * 0.28, r * 0.09 * k, r * 0.17 * k, 0, 0, PI * 2); g.fill(); }
    }
  }
  if (st.m > 0) {
    g.strokeStyle = ink; g.lineWidth = lw; g.beginPath();
    const a0 = PI * 0.18, a1 = PI * 0.82; g.arc(cx, cy + r * 0.02, r * 0.6, a0, a0 + (a1 - a0) * Math.min(1, st.m)); g.stroke();
  }
  g.restore();
}
const smileyTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#ffd21f"; g.fillRect(0, 0, w, h); drawSmiley(g, w / 2, h / 2, w * 0.4, { c: 0, d: 1, m: 1 }); });

// ================================================================== textures + materials
const T = {};
T.lino = canvasTex(512, 512, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#d8d0b8" : "#9aa890"; g.fillRect(x * 64, y * 64, 64, 64); } }, [6, 6]);
T.wall60 = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#b8d0c0"; g.fillRect(0, 0, w, h); g.fillStyle = "#a8c0b0"; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 6, h); }, [6, 2]);
T.wallpaper = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#f2dcb0"; g.fillRect(0, 0, w, h); g.fillStyle = "#e4c890"; for (let y = 0; y < h; y += 64) for (let x = (y / 64) % 2 ? 32 : 0; x < w; x += 64) { g.beginPath(); g.arc(x + 16, y + 16, 8, 0, 7); g.fill(); } }, [5, 2]);
T.brick = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#6a5a50"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < w; x += 64) { g.fillStyle = ["#a85a3e", "#9a4a32", "#b8674a"][((x / 64) + (y / 32)) % 3 | 0]; g.fillRect(x + 3, y + 3, 58, 26); } }, [4, 4]);
T.pave = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#9a968c"; g.fillRect(0, 0, w, h); g.strokeStyle = "#7a766c"; g.lineWidth = 3; for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); } }, [20, 20]);
T.road = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#4a4a4e"; g.fillRect(0, 0, w, h); speckle(g, w, h, 300, ["#5a5a5e", "#3e3e42"], 1, 4, 0.5); }, [20, 4]);
T.grad = canvasTex(64, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#ffffff"); gr.addColorStop(1, "#b0b0b0"); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let k = 0; k < 14; k++) { g.fillStyle = "rgba(255,255,255,0.12)"; g.fillRect(0, k * 40, w, 14); } });
const MAT = {
  wood: new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xb08050, roughness: 0.75 }),
  darkWood: new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0x6a4428, roughness: 0.75 }),
  metal: M.std(0x8a949a, { roughness: 0.4, metalness: 0.5 }),
  steel: M.std(0xc8ccd4, { roughness: 0.3, metalness: 0.6 }),
  dark: M.std(0x22222a, { roughness: 0.6 }),
  yellow: M.std(0xffd21f, { roughness: 0.45, emissive: 0x6a5000, emissiveIntensity: 0.25 }),
  white: M.std(0xf6f4ee, { roughness: 0.6 }),
  paper: M.std(0xfff8e8, { roughness: 0.9 }),
  green: M.std(0x6ab06a, { roughness: 0.6 }),
  cash: M.std(0x8ac48a, { roughness: 0.7 }),
  red: M.std(0xd83a3a, { roughness: 0.5 }),
  teal: M.std(0x3aa0a0, { roughness: 0.6 }),
  brick: new THREE.MeshStandardMaterial({ map: T.brick, roughness: 0.9 }),
  glass: M.std(0xbfe0f0, { roughness: 0.1, emissive: 0x405060, emissiveIntensity: 0.3 }),
};

// ================================================================== shared helpers
const own = (ch, parent) => { scene.remove(ch.root); parent.add(ch.root); return ch; };
const adopt = (pool, parent) => pool.forEach((p) => { scene.remove(p.s); parent.add(p.s); });
const face = (ch, t, seed, f) => ch.setFace(Object.assign({}, f, blinkAt(t, seed) && !f.eyes ? { eyes: "closed" } : {}), f.look || { x: 0, y: 0 });
const FR = (tg, d, az, el, fov = 46) => { const a = az * PI / 180, e = el * PI / 180; return cam(tg.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d)), tg.clone(), fov); };
function punch(c, t, tp, amt = 0.2, dur = 0.12) { if (t > tp) c.fov *= 1 - amt * easeOut((t - tp) / dur); return c; }
function zoomIn(c, t, t0, amt = 0.3, dur = 0.28) { const u = clamp((t - t0) / dur); c.fov *= 1 + amt * (1 - easeOut(u)); return c; }
function poseAt(ch, pos, ry, base) { ch.root.visible = true; const pr = ch.root.parent; if (pr && pr !== scene && pos.distanceTo(pr.position) < pos.length()) pos = pos.clone().sub(pr.position); ch.root.position.copy(pos); ch.root.rotation.set(0, ry, 0); ch.root.updateMatrixWorld(true); ch.pose(P(base)); }
function label(text, w, parent, col = "#ffd23f", ink = "#14213d", size = 0.46) {
  const b = makeBoard(w, 0.5, (g, cw, ch) => { g.fillStyle = col; g.beginPath(); g.roundRect(4, 4, cw - 8, ch - 8, 50); g.fill(); g.lineWidth = 10; g.strokeStyle = ink; g.stroke(); signText(g, text, cw / 2, ch / 2 + 5, ch * size, ink, null); }, { frame: false, glow: 0.55, transparent: true, parent });
  b.visible = false; return b;
}
function showPop(b, t, t0, s = 1) { const p = popIn(t, t0, 0.3); b.visible = p > 0.01; b.scale.setScalar(Math.max(0.01, p) * s); return p; }
// put a prop at a character's hand (prop lives in set coordinates)
function atHand(prop, ch, side, set, off = V(0, 0, 0)) { prop.visible = true; prop.position.copy(ch.handWorld(side)).sub(set.position).add(off); }
function bill(parent, s = 1) {
  const b = makeBoard(0.5, 0.24, (g, w, h) => {
    g.fillStyle = "#cfe8c0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#2f6a3a"; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = "#9ac890"; g.beginPath(); g.ellipse(w / 2, h / 2, h * 0.3, h * 0.36, 0, 0, 7); g.fill();
    signText(g, "$45", w / 2, h / 2 + 4, h * 0.46, "#1e4a28", "#ffffff", "700", 0.1);
  }, { frame: false, glow: 0.45, parent });
  b.scale.setScalar(s); b.visible = false; return b;
}

// ================================================================== characters
const harveyOpt = { shirt: 0xf2f0ea, vest: 0x4a6aa0, collar: true, bowtie: 0xc8302a, hat: "hair", hatColor: 0x5a3a20, shoes: 0x3a2a1a, faceBase: { browCol: "#4a2a10", browW: 12 } };

// ================================================================== 1. the stage (hook, explosion, money, diagram, phone)
const SP = V(0, 0, -300);
const stage = new THREE.Group(); stage.position.copy(SP); scene.add(stage);
const backMat = new THREE.MeshBasicMaterial({ map: T.grad, color: 0xffc23a, side: THREE.BackSide, fog: false });
const floorMat = M.std(0xffe070, { roughness: 0.7 });
{
  const fl = mesh(new THREE.CircleGeometry(30, 48), floorMat, false, true); fl.rotation.x = -PI / 2; stage.add(fl);
  const bd = mesh(new THREE.CylinderGeometry(16, 16, 24, 48, 1, true), backMat, false, false); bd.position.set(0, 10, 2); stage.add(bd);
}
// the button pile: instanced buttons (side, smiley face on top, white back)
const BTN_N = 460;
const btnGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.045, 24);
const btnMats = [MAT.yellow, new THREE.MeshStandardMaterial({ map: smileyTex, roughness: 0.45, emissive: 0xffffff, emissiveMap: smileyTex, emissiveIntensity: 0.18 }), MAT.white];
const pile = new THREE.InstancedMesh(btnGeo, btnMats, BTN_N); pile.castShadow = true; pile.receiveShadow = true; stage.add(pile);
const BTN = [];
for (let i = 0; i < BTN_N; i++) {
  const r = 2.4 * Math.sqrt(rnd2()), a = RR(0, PI * 2);
  const hgt = 1.5 * Math.pow(1 - r / 2.4, 1.3) * RR(0.75, 1.0) + 0.03;
  BTN.push({
    p: V(Math.cos(a) * r, hgt, Math.sin(a) * r - 1.0), rx: RR(-0.55, 0.55), rz: RR(-0.55, 0.55), ry: RR(0, PI * 2),
    late: rnd2() < 0.35, td: RR(-0.2, 1.4), v: V(RR(-2.4, 2.4), RR(4, 8.5), RR(-1.2, 3.2)), spin: RR(4, 12),
  });
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = V(1, 1, 1);
function setBtn(i, p, rx, ry, rz, s = 1) { _e.set(rx, ry, rz); _q.setFromEuler(_e); _s.setScalar(s); _m.compose(p, _q, _s); pile.setMatrixAt(i, _m); }
function pileRain(t) { // most already settled; the rest rain down before ~1.6 s
  pile.visible = true;
  BTN.forEach((b, i) => {
    if (!b.late) { setBtn(i, b.p, b.rx, b.ry, b.rz); return; }
    const u = t - b.td; if (u < -0.8) { setBtn(i, b.p, 0, 0, 0, 0.0001); return; }
    const y = u >= 0 ? b.p.y : b.p.y + 9 * u * u; setBtn(i, V(b.p.x, y, b.p.z), b.rx + (u < 0 ? u * b.spin : 0), b.ry, b.rz);
  });
  pile.instanceMatrix.needsUpdate = true;
}
function pileStill() { pile.visible = true; BTN.forEach((b, i) => setBtn(i, b.p, b.rx, b.ry, b.rz)); pile.instanceMatrix.needsUpdate = true; }
const BOX_P = V(0, 0, -0.6);
function pileExplode(t, te) { // buttons burst out of the box and land around it
  pile.visible = true;
  BTN.forEach((b, i) => {
    const u = t - te - (i % 7) * 0.025;
    if (u < 0) { setBtn(i, BOX_P, 0, 0, 0, 0.0001); return; }
    const p = BOX_P.clone().add(V(b.v.x * u, 0.9 + b.v.y * u - 4.9 * u * u, b.v.z * u));
    if (p.y < 0.03) p.y = 0.03;
    setBtn(i, p, b.rx + u * b.spin, b.ry, b.rz + u * b.spin * 0.6);
  });
  pile.instanceMatrix.needsUpdate = true;
}
const giftBox = new THREE.Group(); stage.add(giftBox); giftBox.position.copy(BOX_P);
{ const bx = box(1.0, 0.9, 1.0, M.std(0xd83a3a, { roughness: 0.5 }), 0, 0.45, 0, giftBox); withOutline(bx, 0.01); box(1.02, 0.92, 0.16, M.std(0xffffff), 0, 0.45, 0, giftBox); box(0.16, 0.92, 1.02, M.std(0xffffff), 0, 0.45, 0, giftBox); }
const boxLid = box(1.1, 0.14, 1.1, M.std(0xe84a4a, { roughness: 0.5 }), 0, 0.97, 0, giftBox);
const lblFifty = label("50,000,000", 2.2, stage, "#ffffff", "#14213d", 0.5);
const lblFiftyM = label("50 MILLION!", 2.3, stage, "#ffffff", "#c8302a", 0.5);
const lblMillions = label("$ MILLIONS / YEAR", 2.6, stage, "#c8f0b8", "#1e4a28", 0.42);
const harveyS = own(makeStick(harveyOpt), stage);
const billS = bill(stage, 1.0);
const spot = glowSprite(0xfff0c0, 3.2, TEX.glowWhite, stage); spot.visible = false;
// cash stacks + the Frenchman on top (O)
const stacks = [];
for (let k = 0; k < 16; k++) { const s = new THREE.Group(); const a = PI + (k / 15) * PI, r = k % 2 ? 1.75 : 1.05; s.position.set(Math.cos(a) * r, 0, Math.sin(a) * r - 0.8); stage.add(s); const b = box(0.5, 1, 0.26, MAT.cash, 0, 0.5, 0, s); withOutline(b, 0.006); const band = box(0.52, 0.12, 0.27, MAT.white, 0, 0.5, 0, s); s.userData.h = RR(0.6, 1.6); stacks.push(s); }
const coinsF = makePuffs(18, TEX.glowWarm, 0xffd040, THREE.AdditiveBlending); adopt(coinsF, stage);
// the diagram (Q): circle, dots, grin as 3D pieces
const diag = new THREE.Group(); diag.position.set(0, 2.3, -0.5); stage.add(diag);
const dFace = mesh(new THREE.CircleGeometry(1.25, 48), MAT.yellow); diag.add(dFace);
const dRing = mesh(new THREE.TorusGeometry(1.25, 0.06, 10, 64), MAT.dark); diag.add(dRing);
const dEyes = [-1, 1].map((s) => { const e = mesh(new THREE.SphereGeometry(0.13, 16, 12), MAT.dark); e.scale.set(0.7, 1.3, 0.4); e.position.set(s * 0.42, 0.35, 0.05); diag.add(e); return e; });
const dGrin = mesh(new THREE.TorusGeometry(0.75, 0.07, 10, 40, PI * 0.64), MAT.dark); dGrin.rotation.z = PI + PI * 0.18; dGrin.position.set(0, 0.02, 0.05); diag.add(dGrin);
const lblShapes = label("NO TRADEMARK", 1.9, stage, "#ffffff", "#14213d", 0.44);
const lblYellow = label("= FREE TO COPY", 2.1, stage, "#ffd21f", "#14213d", 0.44);
const lblJoy = label("FOREVER!", 1.5, stage, "#ff8ab0", "#14213d", 0.46);
const sparkS = makePuffs(20, TEX.glowWhite, 0xfff0b0, THREE.AdditiveBlending); adopt(sparkS, stage);
// the phone (S)
const kid = own(makeStick({ shirt: 0x2ab0a0, hat: "cap", hatColor: 0xff6a3a, shoes: 0xf2f2f2, faceBase: { blush: true } }), stage);
const phone = new THREE.Group(); stage.add(phone);
{ const b = mesh(new RoundedBoxGeometry(0.5, 0.95, 0.05, 3, 0.05), MAT.dark); phone.add(b); withOutline(b, 0.008); }
const screen = makeBoard(0.44, 0.86, (g, w, h, st) => {
  g.fillStyle = "#f4f6fa"; g.fillRect(0, 0, w, h); g.fillStyle = "#3a8af0"; g.fillRect(0, 0, w, h * 0.09);
  signText(g, "Mom", w / 2, h * 0.05, h * 0.04, "#ffffff", null);
  g.fillStyle = "#e4e6ea"; g.beginPath(); g.roundRect(w * 0.06, h * 0.14, w * 0.6, h * 0.08, 20); g.fill();
  signText(g, "How was your day?", w * 0.36, h * 0.18, h * 0.026, "#222", null, "600");
  if (st === "sent") {
    g.fillStyle = "#3a8af0"; g.beginPath(); g.roundRect(w * 0.42, h * 0.3, w * 0.52, h * 0.24, 30); g.fill();
    drawSmiley(g, w * 0.68, h * 0.42, h * 0.085, { c: 1, d: 1, m: 1, fill: "#ffd21f", line: h * 0.009 });
  }
  g.fillStyle = "#ffffff"; g.fillRect(0, h * 0.88, w, h * 0.12); g.fillStyle = "#d8dce4"; g.beginPath(); g.roundRect(w * 0.05, h * 0.9, w * 0.7, h * 0.07, 24); g.fill();
  drawSmiley(g, w * 0.86, h * 0.935, h * 0.03, { c: 1, d: 1, m: 1, fill: "#ffd21f", line: h * 0.004 });
}, { frame: false, glow: 0.9, parent: phone, state: "" });
screen.position.z = 0.03;
const emojiPop = makeBoard(0.6, 0.6, (g, w, h) => drawSmiley(g, w / 2, h / 2, w * 0.44, { c: 1, d: 1, m: 1, fill: "#ffd21f", line: w * 0.03 }), { frame: false, glow: 0.7, transparent: true, parent: stage });
emojiPop.visible = false;

// ================================================================== 2. the 1960s insurance office (origin)
const office = new THREE.Group(); scene.add(office);
const workers = [];
{
  const fl = mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshStandardMaterial({ map: T.lino, roughness: 0.8 }), false, true); fl.rotation.x = -PI / 2; office.add(fl);
  box(16, 4, 0.2, new THREE.MeshStandardMaterial({ map: T.wall60, roughness: 0.9 }), 0, 2, -3.2, office);
  for (const x of [-3.6, 0, 3.6]) { const wnd = box(2.0, 1.4, 0.05, MAT.glass, x, 2.3, -3.08, office); box(2.2, 0.08, 0.1, MAT.white, x, 1.56, -3.05, office); box(2.2, 0.08, 0.1, MAT.white, x, 3.04, -3.05, office); }
  for (let k = 0; k < 3; k++) { const x = -3.2 + k * 3.2; const d = box(1.5, 0.08, 0.8, MAT.darkWood, x, 0.78, -1.2, office); withOutline(d, 0.006); box(1.4, 0.74, 0.7, MAT.darkWood, x, 0.37, -1.25, office); const tw = box(0.42, 0.18, 0.32, MAT.dark, x - 0.2, 0.91, -1.25, office); box(0.36, 0.2, 0.02, MAT.paper, x - 0.2, 1.08, -1.35, office); box(0.4, 0.05, 0.3, MAT.paper, x + 0.35, 0.845, -1.2, office); }
  for (const x of [-6.2, 6.2]) { const fc = box(0.8, 1.5, 0.7, MAT.metal, x, 0.75, -2.7, office); withOutline(fc, 0.006); for (let j = 0; j < 3; j++) box(0.3, 0.04, 0.02, MAT.steel, x, 0.35 + j * 0.45, -2.34, office); }
  const cooler = new THREE.Group(); cooler.position.set(5.2, 0, -2.6); office.add(cooler); box(0.4, 1.0, 0.4, MAT.white, 0, 0.5, 0, cooler); cyl(0.17, 0.17, 0.45, MAT.glass, 0, 1.25, 0, cooler, 16);
  const lamp = box(3, 0.08, 0.4, M.std(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.8 }), 0, 3.85, -0.5, office);
  const pl = new THREE.PointLight(0xfff4e0, 10, 12, 1.2); pl.position.set(0, 3.6, 0.5); office.add(pl);
}
const memo = makeBoard(1.5, 0.9, (g, w, h) => { g.fillStyle = "#fffdf2"; g.fillRect(0, 0, w, h); g.fillStyle = "#c8302a"; g.fillRect(0, 0, w, h * 0.24); signText(g, "MEMO", w / 2, h * 0.12, h * 0.15, "#fff", null); signText(g, "WE MERGED!", w / 2, h * 0.48, h * 0.2, "#14213d", null); signText(g, "Company A + Company B", w / 2, h * 0.75, h * 0.1, "#555", null, "600"); }, { frame: false, glow: 0.5, parent: office });
memo.position.set(-1.8, 2.45, -3.05); memo.visible = false;
const workerOpts = [
  { shirt: 0xe8e4d8, collar: true, tie: 0x2a4a8a, hat: "hair", hatColor: 0x2a1a10, faceBase: { browCol: "#2a1a10" } },
  { shirt: 0xd8b8c8, dress: 0x7a5a8a, hat: "hair", hatColor: 0x8a5a2a, faceBase: { blush: true } },
  { shirt: 0xe0e8d8, collar: true, tie: 0x8a3a2a, hat: "hair", hatColor: 0x6a6a6a, faceBase: { mustache: true, browCol: "#5a5a5a" } },
];
workerOpts.forEach((o) => workers.push(own(makeStick(o), office)));
const boss = own(makeStick({ shirt: 0xf0f0ea, vest: 0x3a3a44, collar: true, tie: 0x8a1a1a, hat: "hair", hatColor: 0xa8a8a8, shoes: 0x1a1a1a, faceBase: { mustache: true, browCol: "#8a8a8a", browW: 13 } }), office);
const bossDesk = new THREE.Group(); bossDesk.position.set(2.8, 0, 1.0); office.add(bossDesk);
{ const d = box(1.6, 0.08, 0.85, MAT.wood, 0, 0.78, 0, bossDesk); withOutline(d, 0.006); box(1.5, 0.74, 0.75, MAT.darkWood, 0, 0.37, 0, bossDesk); }
const phoneBase = box(0.26, 0.1, 0.22, MAT.dark, -0.45, 0.87, 0.1, bossDesk);
const handset = new THREE.Group(); bossDesk.add(handset);
{ const h = cyl(0.03, 0.03, 0.26, MAT.dark, 0, 0, 0, handset, 8); h.rotation.z = PI / 2; for (const s of [-1, 1]) { const e = cyl(0.045, 0.04, 0.05, MAT.dark, s * 0.13, -0.03, 0, handset, 10); } }
const nameplate = label("ARTIST: HARVEY BALL", 2.4, office, "#fff2c8", "#14213d", 0.36);
// the button press on a desk (I)
const press = new THREE.Group(); press.position.set(0, 0.82, -1.2); office.add(press);
{ box(0.7, 0.1, 0.5, MAT.metal, 0, 0.05, 0, press); for (const s of [-1, 1]) box(0.06, 0.8, 0.06, MAT.steel, s * 0.3, 0.45, -0.15, press); box(0.7, 0.12, 0.2, MAT.metal, 0, 0.85, -0.15, press); const lv = cyl(0.02, 0.02, 0.5, MAT.red, 0.35, 0.95, -0.15, press, 8); lv.rotation.z = -0.8; }
const ram = box(0.24, 0.3, 0.24, MAT.steel, 0, 0.6, -0.05, press);
const pressBtns = [];
for (let k = 0; k < 6; k++) { const b = mesh(btnGeo, btnMats); b.scale.setScalar(0.8); press.add(b); pressBtns.push(b); }
const officeBtns = workers.map((w) => { const b = mesh(btnGeo, btnMats); b.scale.setScalar(0.6); b.rotation.x = PI / 2; office.add(b); return b; });

// ================================================================== 3. Harvey's studio (300,0,0)
const STP = V(300, 0, 0);
const studio = new THREE.Group(); studio.position.copy(STP); scene.add(studio);
{
  const fl = mesh(new THREE.PlaneGeometry(14, 12), new THREE.MeshStandardMaterial({ map: TEX.planks, roughness: 0.8, color: 0xc89a6a }), false, true); fl.rotation.x = -PI / 2; studio.add(fl);
  box(14, 4, 0.2, new THREE.MeshStandardMaterial({ map: T.wallpaper, roughness: 0.9 }), 0, 2, -3.0, studio);
  for (let k = 0; k < 3; k++) { const fr = box(0.7, 0.55, 0.04, MAT.darkWood, -2.6 + k * 0.95, 2.6 + (k % 2) * 0.2, -2.88, studio); const art = box(0.6, 0.45, 0.02, M.std([0x5a8ac8, 0xe8a04a, 0x6ab06a][k], { roughness: 0.8 }), -2.6 + k * 0.95, 2.6 + (k % 2) * 0.2, -2.85, studio); }
  const wnd = box(1.6, 1.3, 0.05, MAT.glass, 2.6, 2.3, -2.88, studio);
  const pl = new THREE.PointLight(0xffe8c0, 9, 10, 1.2); pl.position.set(0, 3.4, 0.8); studio.add(pl);
}
// drawing desk at the centre (top at y 0.95, slanted board)
const desk = new THREE.Group(); desk.position.set(0, 0, -1.2); studio.add(desk);
{ const tp = box(1.4, 0.06, 0.8, MAT.wood, 0, 0.92, 0, desk); withOutline(tp, 0.006); for (const sx of [-0.62, 0.62]) for (const sz of [-0.34, 0.34]) box(0.06, 0.92, 0.06, MAT.darkWood, sx, 0.46, sz, desk);
  const lampG = new THREE.Group(); lampG.position.set(-0.55, 0.95, -0.25); desk.add(lampG); cyl(0.1, 0.12, 0.04, MAT.dark, 0, 0.02, 0, lampG, 14); const arm = cyl(0.015, 0.015, 0.55, MAT.dark, 0.08, 0.3, 0, lampG, 6); arm.rotation.z = -0.3; const sh = cyl(0.06, 0.14, 0.14, M.std(0x3a7a4a), 0.2, 0.55, 0.05, lampG, 14); sh.rotation.z = -0.9; const lg = glowSprite(0xffe0a0, 0.6, TEX.glowWarm, lampG); lg.position.set(0.24, 0.48, 0.08); }
// the paper with the live drawing
const PAPER_ST = { c: 0, d: 0, m: 0 };
const paperB = makeBoard(0.62, 0.62, (g, w, h, st) => {
  g.fillStyle = "#ffd84a"; g.fillRect(0, 0, w, h); speckle(g, w, h, 60, ["#f8c830", "#ffe070"], 2, 8, 0.4);
  if (st) { const s = JSON.parse(st); drawSmiley(g, w / 2, h / 2, w * 0.38, { ...s, line: w * 0.035 }); }
}, { frame: false, glow: 0.35, parent: desk, state: "" });
paperB.rotation.x = -PI / 2; paperB.position.set(0.05, 0.955, 0.02);
const setPaper = (c, d, m, wink) => redrawBoard(paperB, JSON.stringify({ c: +c.toFixed(2), d: +d.toFixed(2), m: +m.toFixed(2), wink: !!wink }));
const pen = new THREE.Group(); studio.add(pen);
{ const b = cyl(0.016, 0.016, 0.22, MAT.dark, 0, 0.11, 0, pen, 8); const tip = mesh(new THREE.ConeGeometry(0.016, 0.04, 8), MAT.dark); tip.rotation.x = PI; tip.position.y = -0.02; pen.add(tip); }
const harvey = own(makeStick(harveyOpt), studio);
const billT = bill(studio, 1.0);
const priceTag = label("$45", 0.9, studio, "#c8f0b8", "#1e4a28", 0.6);
// wall clock (H)
const clock = new THREE.Group(); clock.position.set(1.4, 2.7, -2.86); studio.add(clock);
const clockFace = mesh(new THREE.CircleGeometry(0.36, 32), MAT.white); clock.add(clockFace); const cr = mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 32), MAT.dark); clock.add(cr);
const hMin = box(0.025, 0.3, 0.01, MAT.dark, 0, 0, 0.02, clock); hMin.geometry.translate(0, 0.15, 0);
const hHr = box(0.035, 0.2, 0.01, MAT.dark, 0, 0, 0.025, clock); hHr.geometry.translate(0, 0.1, 0);
const lblTen = label("10 MINUTES", 1.5, studio, "#ffffff", "#14213d", 0.44);
// trademark form (K)
const form = makeBoard(0.5, 0.66, (g, w, h) => {
  g.fillStyle = "#fbf6e8"; g.fillRect(0, 0, w, h); signText(g, "TRADEMARK", w / 2, h * 0.1, h * 0.07, "#14213d", null); signText(g, "APPLICATION", w / 2, h * 0.18, h * 0.055, "#14213d", null, "600");
  g.strokeStyle = "#8a8a8a"; g.lineWidth = 4; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(w * 0.1, h * (0.32 + k * 0.1)); g.lineTo(w * 0.9, h * (0.32 + k * 0.1)); g.stroke(); }
  g.fillStyle = "#14213d"; g.font = `600 ${h * 0.035}px Fredoka`; g.textAlign = "left"; g.fillText("NAME:", w * 0.1, h * 0.3); g.fillText("SIGNATURE:", w * 0.1, h * 0.8);
}, { frame: false, glow: 0.4, parent: studio });
form.visible = false;
const stampNever = makeBoard(0.62, 0.22, (g, w, h) => { g.strokeStyle = "#d82020"; g.lineWidth = 16; g.strokeRect(10, 10, w - 20, h - 20); signText(g, "NEVER FILED", w / 2, h / 2 + 4, h * 0.5, "#d82020", null); }, { frame: false, glow: 0.6, transparent: true, parent: studio });
stampNever.visible = false;
const dust = makePuffs(10, TEX.smoke, 0xd8d0c0); adopt(dust, studio);
const sparkT = makePuffs(18, TEX.glowWhite, 0xfff0b0, THREE.AdditiveBlending); adopt(sparkT, studio);
// dinner table + steak (R)
const table = new THREE.Group(); table.position.set(-2.6, 0, -0.4); studio.add(table);
{ const tp = box(1.2, 0.06, 0.8, MAT.wood, 0, 0.78, 0, table); withOutline(tp, 0.006); for (const sx of [-0.52, 0.52]) for (const sz of [-0.32, 0.32]) box(0.06, 0.78, 0.06, MAT.darkWood, sx, 0.39, sz, table);
  cyl(0.2, 0.2, 0.02, MAT.white, 0, 0.82, 0.15, table, 24); const st = mesh(new THREE.SphereGeometry(0.13, 16, 10), M.std(0x7a3a20, { roughness: 0.7 })); st.scale.set(1.2, 0.3, 0.85); st.position.set(0, 0.86, 0.15); table.add(st);
  const bone = mesh(new THREE.SphereGeometry(0.03, 8, 6), MAT.white); bone.scale.set(2, 0.6, 0.6); bone.position.set(0.09, 0.88, 0.12); table.add(bone);
  box(0.02, 0.01, 0.2, MAT.steel, 0.27, 0.815, 0.15, table); box(0.02, 0.01, 0.2, MAT.steel, -0.27, 0.815, 0.15, table); }
const steam = makePuffs(8, TEX.smoke, 0xffffff); adopt(steam, studio);
const chair = new THREE.Group(); chair.position.set(-2.6, 0, 0.3); studio.add(chair);
{ box(0.45, 0.05, 0.45, MAT.darkWood, 0, 0.48, 0, chair); for (const sx of [-0.2, 0.2]) for (const sz of [-0.2, 0.2]) box(0.04, 0.48, 0.04, MAT.darkWood, sx, 0.24, sz, chair); box(0.45, 0.5, 0.04, MAT.darkWood, 0, 0.75, 0.21, chair); }

// ================================================================== 4. the street (0,0,300): 1963 office front, walk home, 1970 booth
const STR = V(0, 0, 300);
const street = new THREE.Group(); street.position.copy(STR); scene.add(street);
{
  const sw = mesh(new THREE.PlaneGeometry(80, 6), new THREE.MeshStandardMaterial({ map: T.pave, roughness: 1 }), false, true); sw.rotation.x = -PI / 2; sw.position.set(0, 0.01, 0); street.add(sw);
  const rd = mesh(new THREE.PlaneGeometry(80, 14), new THREE.MeshStandardMaterial({ map: T.road, roughness: 1 }), false, true); rd.rotation.x = -PI / 2; rd.position.set(0, 0, 10); street.add(rd);
  const cols = [0xc8b89a, 0x9ab0c0, 0xd8c8a8, 0xb89a8a, 0xa8b89a, 0xd0b8a0];
  for (let k = 0; k < 9; k++) {
    const x = -16 + k * 4.0; if (Math.abs(x) < 2.5) continue;
    const hh = 4 + (k % 3) * 1.4; const b = box(3.8, hh, 3, M.std(cols[k % cols.length], { roughness: 0.9 }), x, hh / 2, -4.5, street);
    for (let f = 0; f < Math.floor(hh / 1.6); f++) for (const wx of [-1, 0, 1]) box(0.6, 0.8, 0.05, MAT.glass, x + wx * 1.1, 1.3 + f * 1.5, -2.98, street);
  }
  // the insurance office (centre): brick, columns, sign
  const ob = box(5, 6.5, 3, MAT.brick, 0, 3.25, -4.5, street); for (const x of [-1.6, -0.55, 0.55, 1.6]) { const c = cyl(0.14, 0.16, 2.6, MAT.white, x, 1.3, -2.85, street, 12); }
  box(5.2, 0.3, 0.6, MAT.white, 0, 2.75, -2.9, street); box(1.0, 2.0, 0.05, MAT.darkWood, 0, 1.0, -2.98, street);
  for (let f = 0; f < 2; f++) for (const wx of [-1.6, -0.55, 0.55, 1.6]) box(0.55, 0.9, 0.05, MAT.glass, wx, 3.8 + f * 1.4, -2.98, street);
  for (let k = 0; k < 8; k++) { const tx = -14 + k * 4 + 2; if (Math.abs(tx) < 3) continue; const tr = new THREE.Group(); tr.position.set(tx, 0, -2.2); street.add(tr); cyl(0.08, 0.1, 1.6, MAT.darkWood, 0, 0.8, 0, tr, 8); const c = mesh(new THREE.SphereGeometry(0.75, 12, 10), MAT.green); c.position.y = 2.1; tr.add(c); }
}
const officeSign = makeBoard(3.2, 0.6, (g, w, h) => { g.fillStyle = "#1e2a4a"; g.fillRect(0, 0, w, h); signText(g, "INSURANCE CO.", w / 2, h / 2 + 4, h * 0.56, "#f2e8c8", null); }, { frameMat: MAT.white, glow: 0.6, parent: street });
officeSign.position.set(0, 6.0, -2.95);
const placeSign = label("WORCESTER, MA · 1963", 3.0, street, "#fff2c8", "#14213d", 0.38);
placeSign.position.set(0, 7.2, -2.6);
const harveyW = own(makeStick(harveyOpt), street);
// 1970 booth (L)
const booth = new THREE.Group(); booth.position.set(0, 0, -1.4); street.add(booth);
{ const ct = box(2.4, 1.0, 0.7, M.std(0xff8a3a, { roughness: 0.6 }), 0, 0.5, 0, booth); withOutline(ct, 0.008); box(2.5, 0.06, 0.8, MAT.white, 0, 1.03, 0, booth); for (const s of [-1, 1]) box(0.08, 3.3, 0.08, MAT.white, s * 1.15, 1.65, -0.3, booth);
  const aw = mesh(new THREE.CylinderGeometry(0.5, 0.5, 2.5, 16, 1, false, 0, PI), M.std(0xffd21f, { side: THREE.DoubleSide })); aw.rotation.z = PI / 2; aw.rotation.y = PI / 2; aw.position.set(0, 3.35, -0.3); booth.add(aw);
  for (let k = 0; k < 7; k++) { const b = mesh(btnGeo, btnMats); b.rotation.x = 1.2; b.position.set(-0.9 + k * 0.3, 1.1, 0.15); booth.add(b); } }
const bigSmiley = makeBoard(1.2, 1.2, (g, w, h) => drawSmiley(g, w / 2, h / 2, w * 0.44, { c: 1, d: 1, m: 1, fill: "#ffd21f", line: w * 0.03 }), { frame: false, glow: 0.6, transparent: true, parent: booth });
bigSmiley.position.set(0, 4.35, -0.25);
const banner = makeBoard(2.6, 0.55, (g, w, h) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.strokeStyle = "#ff6a3a"; g.lineWidth = 12; g.strokeRect(8, 8, w - 16, h - 16); signText(g, "HAVE A HAPPY DAY!", w / 2, h / 2 + 4, h * 0.5, "#e84a2a", null); }, { frame: false, glow: 0.6, parent: booth });
banner.position.set(0, 2.7, 0.0);
const bro1 = own(makeStick({ shirt: 0xe8742a, collar: true, hat: "hair", hatColor: 0x3a2410, shoes: 0x6a3a1a, faceBase: { mustache: true, browCol: "#3a2410" } }), street);
const bro2 = own(makeStick({ shirt: 0x8a4aa8, collar: true, hat: "hair", hatColor: 0x6a3a1a, shoes: 0x2a2a2a, faceBase: { browCol: "#6a3a1a" } }), street);
const sparkW = makePuffs(18, TEX.glowWhite, 0xfff0b0, THREE.AdditiveBlending); adopt(sparkW, street);

// ================================================================== 5. Paris street (-300,0,0)
const PP = V(-300, 0, 0);
const paris = new THREE.Group(); paris.position.copy(PP); scene.add(paris);
{
  const gr = mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({ map: T.pave, roughness: 1, color: 0xd8d0c0 }), false, true); gr.rotation.x = -PI / 2; paris.add(gr);
  for (let k = 0; k < 7; k++) {
    const x = -12 + k * 4; const hh = 6.5; const b = box(3.9, hh, 3, M.std(0xeae0cc, { roughness: 0.9 }), x, hh / 2, -4.5, paris);
    box(4.0, 0.9, 3.1, M.std(0x5a6a7a), x, hh + 0.45, -4.5, paris);
    for (let f = 0; f < 3; f++) for (const wx of [-1.1, 0, 1.1]) { box(0.6, 1.0, 0.05, MAT.glass, x + wx, 2.4 + f * 1.6, -2.98, paris); box(0.7, 0.06, 0.25, MAT.dark, x + wx, 1.9 + f * 1.6, -2.88, paris); }
    if (Math.abs(x) > 1) { const aw = box(3.4, 0.08, 0.9, M.std(k % 2 ? 0xc8302a : 0x2a5a3a), x, 1.75, -2.6, paris); aw.rotation.x = 0.25; }
  }
}
const parisSign = label("PARIS", 1.5, paris, "#2a3a8a", "#ffffff", 0.5); parisSign.visible = true; parisSign.position.set(0.4, 3.0, -2.75);
const lblTM = label("™ TRADEMARKED!", 2.3, paris, "#ffffff", "#d82020", 0.42); lblTM.position.set(0.8, 3.0, -2.6);
const poster = makeBoard(1.3, 1.6, (g, w, h, st) => {
  g.fillStyle = "#fff6e0"; g.fillRect(0, 0, w, h); drawSmiley(g, w / 2, h * 0.45, w * 0.36, { c: 1, d: 1, m: 1, fill: "#ffd21f", line: w * 0.03 });
  signText(g, "SMILEY", w / 2, h * 0.86, h * 0.09, "#14213d", null);
  if (st === "tm") signText(g, "™", w * 0.85, h * 0.66, h * 0.16, "#d82020", null);
}, { frame: true, frameMat: MAT.darkWood, glow: 0.45, parent: paris, state: "" });
poster.position.set(0.4, 1.9, -2.92);
const french = own(makeStick({ shirt: 0x2a3a6a, collar: true, tie: 0xc8302a, hat: "hair", hatColor: 0x2a1a10, shoes: 0x1a1a1a, faceBase: { mustache: true, browCol: "#2a1a10", browW: 13 } }), paris);
{ const beret = mesh(new THREE.SphereGeometry(HEAD_R * 0.95, 20, 10), M.std(0x1a1a2a, { roughness: 0.8 })); beret.scale.set(1.05, 0.32, 1.05); beret.position.set(-0.04, HEAD_R * 0.86, 0); beret.rotation.z = 0.18; french.headG.add(beret); const nub = mesh(new THREE.SphereGeometry(0.03, 8, 6), beret.material); nub.position.set(-0.02, HEAD_R * 0.98, 0); french.headG.add(nub); }
const frenchO = own(makeStick({ shirt: 0x2a3a6a, collar: true, tie: 0xc8302a, hat: "hair", hatColor: 0x2a1a10, shoes: 0x1a1a1a, faceBase: { mustache: true, browCol: "#2a1a10", browW: 13 } }), stage);
{ const beret = mesh(new THREE.SphereGeometry(HEAD_R * 0.95, 20, 10), M.std(0x1a1a2a, { roughness: 0.8 })); beret.scale.set(1.05, 0.32, 1.05); beret.position.set(-0.04, HEAD_R * 0.86, 0); beret.rotation.z = 0.18; frenchO.headG.add(beret); }
const stamper = new THREE.Group(); paris.add(stamper);
{ cyl(0.05, 0.06, 0.28, MAT.darkWood, 0, 0.14, 0, stamper, 10); const k = mesh(new THREE.SphereGeometry(0.07, 10, 8), MAT.darkWood); k.position.y = 0.3; stamper.add(k); box(0.22, 0.06, 0.22, MAT.red, 0, -0.03, 0, stamper); }
const sparkP = makePuffs(14, TEX.glowWhite, 0xfff0b0, THREE.AdditiveBlending); adopt(sparkP, paris);

// ================================================================== story times
const tSelling1 = wt("selling", 1), tFifty1 = wt("fifty", 1), tMillion1 = wt("million", 1), tOf1 = wt("of", 1);
const tFF2 = wt("fortyfive", 2);
const tRich3 = wt("rich", 3), tCopy3 = wt("copy", 3);
const t1963 = wt("1963", 4);
const tMerged = wt("merged", 5), tNobody = wt("nobody", 5);
const tCalls = wt("calls", 6), tHarvey6 = wt("harvey", 6);
const tSmile7 = wt("smile", 7);
const tGrabs = wt("grabs", 8), tPaper = wt("paper", 8), tPen = wt("pen", 8);
const tCircle = wt("circle", 9), tDots = wt("dots", 9), tGrin = wt("grin", 9), tTen = wt("ten", 9), tDone = wt("done", 9);
const tPaid = wt("fortyfive", 10), tNo10 = wt("no", 10), tNot10 = wt("not", 10), tOnce = wt("once", 10);
const tButtons11 = wt("buttons", 11), tSpreading = wt("spreading", 11);
const tBrothers = wt("brothers", 12), tHave = wt("have", 12);
const tFree = wt("free", 13);
const tMillion14 = wt("million", 14), tHarveys14 = wt("harvey's", 14), tZero = wt("zero", 14);
const tTrade15 = wt("trademarks", 15), tEarns = wt("earns", 15), tMillions15 = wt("millions", 15), tYearly = wt("yearly", 15);
const tSue = wt("sue", 16);
const tShrugs = wt("shrugs", 17), tSteak = wt("steak", 17);
const tTM18 = wt("trademark", 18), tAnyone = wt("anyone", 18), tCopy18 = wt("copy", 18), tForever = wt("forever", 18);
const tTheyre19 = wt("they're", 19), tFifty19 = wt("fifty", 19), tMillion19 = wt("million", 19);
const tSmiles20 = wt("smiles", 20), tGood = wt("good", 20);
const CUT = (n) => LS(n) - 0.1;
const tExplode = LS(14) + 0.15;
const C_A = tFifty1 - 0.1, C_A2 = tOf1 - 0.05, C_K = tNo10 - 0.1, C_H = tTen - 0.1, C_P = tHarveys14 - 0.1, C_O2 = tEarns - 0.1, C_19 = tFifty19 - 0.1;

const SW = (x, y, z) => SP.clone().add(V(x, y, z));
const OW = (x, y, z) => V(x, y, z);
const TW = (x, y, z) => STP.clone().add(V(x, y, z));
const RW = (x, y, z) => STR.clone().add(V(x, y, z));
const PW = (x, y, z) => PP.clone().add(V(x, y, z));

// ================================================================== per-set reset
const allChars = [harveyS, kid, frenchO, ...workers, boss, harvey, harveyW, bro1, bro2, french];
function stageBase(col = 0xffc23a, floor = 0xffe070) {
  [harveyS, kid, frenchO].forEach((c) => (c.root.visible = false));
  backMat.color.setHex(col); floorMat.color.setHex(floor);
  pile.visible = false; giftBox.visible = false; billS.visible = false; spot.visible = false; diag.visible = false; phone.visible = false; emojiPop.visible = false;
  stacks.forEach((s) => (s.visible = false));
  [lblFifty, lblFiftyM, lblMillions, lblShapes, lblYellow, lblJoy].forEach((b) => (b.visible = false));
  hidePool(coinsF); hidePool(sparkS);
}
function officeBase() {
  [...workers, boss].forEach((c) => (c.root.visible = false)); memo.visible = false; nameplate.visible = false;
  handset.position.set(-0.45, 0.94, 0.1); handset.rotation.set(0, 0, 0); press.visible = false; officeBtns.forEach((b) => (b.visible = false));
}
function studioBase() {
  harvey.root.visible = false; heldPaper.visible = false; billT.visible = false; priceTag.visible = false; lblTen.visible = false; form.visible = false; stampNever.visible = false; pen.visible = false;
  hidePool(dust); hidePool(sparkT); hidePool(steam); setPaper(1, 1, 1);
}
function streetBase(seventies = false) {
  [harveyW, bro1, bro2].forEach((c) => (c.root.visible = false)); billW.visible = false; placeSign.visible = false; booth.visible = seventies; officeSign.visible = !seventies; hidePool(sparkW);
}
function parisBase() { french.root.visible = false; redrawBoard(poster, ""); hidePool(sparkP); parisSign.visible = true; parisSign.scale.setScalar(1); lblTM.visible = false; }

// ================================================================== A: fifty million buttons (stage)
const rigA = makeRig([
  { t: C_A - 0.1, c: FR(SW(0, 1.2, -1.0), 7.4, 0, 18, 48) },
  { t: C_A2 + 0.1, c: FR(SW(0, 1.1, -1.0), 5.6, 8, 14, 48) },
]);
function pileShot(t, t0, tm, rig) {
  stageBase(); pileRain(t - t0 + 0.6);
  showPop(lblFifty, t, tm - 0.05); lblFifty.position.set(0, 3.0, -0.6);
  burst(sparkS, t, tm - 0.05, SW(0, 2.9, -0.6), { life: 0.9, spread: 1.2, rise: 0.4, size: 0.12, op: 1, stagger: 0.4 });
  return { ...punch(zoomIn(rig(t), t, t0, 0.18, 0.2), t, tm - 0.05, 0.1, 0.1), mood: "stage", center: SW(0, 0, -1), shadow: 7 };
}
const setupA = (t) => pileShot(t, C_A, tMillion1, rigA);
const rig19 = makeRig([
  { t: C_19 - 0.1, c: FR(SW(0, 1.2, -1.0), 7.8, 0, 18, 48) },
  { t: CUT(20) + 0.1, c: FR(SW(0, 1.1, -1.0), 5.4, -8, 14, 48) },
]);
const setup19 = (t) => pileShot(t, C_19, tMillion19, rig19);
// ================================================================== shout: "Harvey, they're selling / making millions..." (office, the boss on the phone)
function shoutShot(t, ta, tb, rig, mood = "office") {
  officeBase(); bossPhone(t, [ta, tb], 0, -10, true);
  return { ...punch(rig(t), t, ta + 0.05, 0.12, 0.1), mood, center: OW(2.6, 0, 1.4), shadow: 5 };
}
const rigS1 = makeRig([
  { t: -0.1, c: FR(OW(2.62, 1.9, 1.75), 2.6, -6, 4, 44) },
  { t: C_A + 0.1, c: FR(OW(2.62, 1.92, 1.75), 2.1, -2, 4, 42) },
]);
const setupS1 = (t) => shoutShot(t, LS(1), tFifty1, rigS1);
const rigS16 = makeRig([
  { t: CUT(16) - 0.1, c: FR(OW(2.62, 1.85, 1.75), 3.2, 8, 4, 44) },
  { t: CUT(17) + 0.1, c: FR(OW(2.62, 1.9, 1.75), 2.3, 4, 4, 42) },
]);
const setupS16 = (t) => { const c = shoutShot(t, LS(16), LE(16), rigS16); return punch(c, t, tSue - 0.05, 0.12, 0.1); };
const rigS19 = makeRig([
  { t: CUT(19) - 0.1, c: FR(OW(2.62, 1.85, 1.75), 3.0, -10, 4, 44) },
  { t: C_19 + 0.1, c: FR(OW(2.62, 1.9, 1.75), 2.4, -6, 4, 42) },
]);
const setupS19 = (t) => shoutShot(t, tTheyre19, LE(19), rigS19);
// ================================================================== A2: ...and its artist got $45 (stage)
function harveyBill(t, ch, b, set, pos, ry, droop = 0) {
  poseAt(ch, pos, ry, { rh: [0.18, 1.32 - droop * 0.3, 0.32], lh: [-0.3, 0.98, 0.05], nod: droop * 0.2 });
  atHand(b, ch, "r", set, V(0, 0.12, 0.04)); b.rotation.set(0, ry, -0.1 - droop * 0.5);
}
const rigA2 = makeRig([
  { t: C_A2 - 0.1, c: FR(SW(0, 1.6, 1.4), 2.6, -4, 4, 44) },
  { t: CUT(2) + 0.2, c: FR(SW(0, 1.55, 1.4), 3.6, -6, 4, 46) },
  { t: CUT(3) + 0.1, c: FR(SW(0, 1.6, 1.4), 3.0, -2, 4, 44) },
]);
function setupA2(t) {
  stageBase(); pileStill();
  harveyBill(t, harveyS, billS, stage, SW(0.05, 0, 1.4), 0);
  face(harveyS, t, 0.3, t > tFF2 ? { eyes: "dot", mouth: "flat", brow: -0.1, look: { x: 0.2, y: 0.3 } } : { eyes: "dot", mouth: "smile", brow: 0.2 });
  return { ...punch(zoomIn(rigA2(t), t, C_A2, 0.15), t, tFF2 - 0.04, 0.14, 0.1), mood: "stage", center: SW(0, 0, 0), shadow: 6 };
}
// ================================================================== B: 1963, a Massachusetts insurance office (street)
const rigB = makeRig([
  { t: CUT(4) - 0.1, c: FR(RW(0, 4.6, -2.5), 15, 0, 6, 48) },
  { t: CUT(5) + 0.1, c: FR(RW(0, 4.3, -2.5), 12, 4, 6, 48) },
]);
function setupB(t) {
  streetBase(false); showPop(placeSign, t, t1963 - 0.05);
  const s = (t - CUT(4)) * 0.95; poseAt(harveyW, RW(-4 + s, 0, 0.6), PI / 2, walkPose(s / 0.85 * PI)); face(harveyW, t, 0.4, { mouth: "smile" });
  return { ...rigB(t), mood: "street", center: RW(0, 0, -2), shadow: 12 };
}
// ================================================================== C: merged, workers miserable (office, gloom)
const rigC = makeRig([
  { t: CUT(5) - 0.1, c: FR(OW(-1.2, 1.7, -0.6), 7.6, 0, 6, 48) },
  { t: tNobody, c: FR(OW(-1.2, 1.55, -0.5), 6.4, 4, 6, 46) },
  { t: CUT(6) + 0.1, c: FR(OW(-1.2, 1.5, -0.5), 6.0, 4, 6, 46) },
]);
function workersAt(t, mood) {
  const pos = [OW(-2.6, 0, -0.45), OW(-1.2, 0, -0.15), OW(0.25, 0, -0.45)];
  workers.forEach((w, i) => {
    const sag = mood === "sad" ? 1 : 0;
    const up = mood === "happy" ? Math.abs(Math.sin(t * 7 + i)) : 0;
    poseAt(w, pos[i], (i - 1) * -0.25, { hipY: 0.78 - 0.05 * sag, lh: [-0.26, 0.9 - 0.08 * sag + 0.6 * up, 0.08], rh: [0.26, 0.9 - 0.08 * sag + (mood === "happy" ? 0.5 : 0), 0.08], lean: 0.25 * sag, nod: 0.4 * sag });
    face(w, t, i, mood === "sad" ? { eyes: "closed", mouth: "frown", brow: -0.3, worry: true } : mood === "happy" ? { eyes: "happy", mouth: "grin", brow: 0.6 } : { eyes: "dot", mouth: "flat" });
  });
}
function setupC(t) {
  officeBase(); workersAt(t, t > tMerged ? "sad" : "flat");
  showPop(memo, t, tMerged - 0.05);
  return { ...punch(rigC(t), t, tMerged - 0.05, 0.1, 0.1), mood: "gloom", center: OW(-1, 0, -1), shadow: 8 };
}
// ================================================================== D: the boss calls Harvey Ball (office)
const rigD = makeRig([
  { t: CUT(6) - 0.1, c: FR(OW(2.6, 1.6, 1.6), 4.8, -12, 6, 46) },
  { t: CUT(7) + 0.1, c: FR(OW(2.6, 1.7, 1.6), 4.0, -8, 6, 44) },
]);
function bossPhone(t, talk, plead = 0, tl = tCalls, shock = false) {
  boss.root.visible = true;
  const lift = sstep(tl - 0.25, tl + 0.1, t);
  poseAt(boss, OW(2.6, 0, 1.75), 0.2, { rh: [0.24, lerp(0.98, 1.86, lift), lerp(0.25, 0.1, lift)], lh: plead ? [-0.35, 1.25 + 0.05 * Math.sin(t * 8), 0.35] : [-0.3, 0.98, 0.15], tilt: 0.12 * lift });
  const hw = boss.handWorld("r").sub(office.position).sub(bossDesk.position);
  if (lift > 0.05) { handset.position.copy(hw).add(V(0, 0.02, 0)); handset.rotation.set(0, 0.2, PI / 2 - 0.2); }
  const tk = talk ? talking(t, talk[0], talk[1]) : null;
  if (shock) { face(boss, t, 0.5, { eyes: "wide", mouth: tk ? (tk === "talkA" ? "shout" : "o") : "o", brow: 0.9, sweat: true }); boss.root.position.y += 0.03 * Math.sin(t * 40); return; }
  face(boss, t, 0.5, { eyes: plead ? "big" : "dot", mouth: tk || (plead ? "smile" : "flat"), brow: plead ? 0.8 : -0.1, worry: !!plead });
}
function setupD(t) {
  officeBase(); bossPhone(t, [LS(6), LE(6)]);
  // the boss sits facing the camera (behind his desk)
  showPop(nameplate, t, tHarvey6 - 0.05, 0.7); nameplate.position.set(2.6, 2.75, 1.4);
  return { ...punch(rigD(t), t, tHarvey6 - 0.05, 0.1, 0.1), mood: "office", center: OW(2.6, 0, 1.2), shadow: 6 };
}
// ================================================================== E: "Can you draw something that makes people smile?"
const rigE = makeRig([
  { t: CUT(7) - 0.1, c: FR(OW(2.62, 1.85, 1.75), 3.0, -4, 4, 44) },
  { t: CUT(8) + 0.1, c: FR(OW(2.62, 1.9, 1.75), 2.5, 0, 4, 42) },
]);
function setupE(t) {
  officeBase(); bossPhone(Math.max(t, tCalls + 0.2), [LS(7), LE(7)], 1);
  return { ...punch(zoomIn(rigE(t), t, CUT(7), 0.2), t, tSmile7 - 0.05, 0.12, 0.1), mood: "office", center: OW(2.6, 0, 1.4), shadow: 5 };
}
// ================================================================== F: Harvey grabs yellow paper and a black pen (studio)
const HD = V(0.05, 0, -0.55); // Harvey at the drawing desk (in front of it, facing -z)... seen from the side
const rigF = makeRig([
  { t: CUT(8) - 0.1, c: FR(TW(0.05, 1.45, -1.5), 3.8, 10, 14, 46) },
  { t: CUT(9) + 0.1, c: FR(TW(0.05, 1.3, -1.4), 3.0, 6, 22, 44) },
]);
function harveyAtDesk(t, drawing, extra = {}) {
  poseAt(harvey, TW(0.05, 0, -1.95), 0, { lean: 0.22, hipY: 0.76, rh: drawing ? drawing : [0.25, 0.98, 0.1], lh: [-0.2, 1.0, 0.45], nod: 0.3, ...extra });
}
function setupF(t) {
  studioBase(); setPaper(0, 0, 0);
  const grab = sstep(tGrabs - 0.1, tPaper, t);
  paperB.visible = t > tPaper - 0.25; if (paperB.visible) paperB.scale.setScalar(Math.max(0.01, popIn(t, tPaper - 0.25, 0.3)));
  harveyAtDesk(t, t > tPen ? [0.1, 1.02, 0.62] : [0.25, lerp(0.98, 1.1, grab), lerp(0.1, 0.55, grab)]);
  pen.visible = t > tPen - 0.1; if (pen.visible) { pen.position.copy(harvey.handWorld("r")).sub(STP); pen.rotation.set(0.5, 0, 0.3); pen.scale.setScalar(Math.max(0.01, popIn(t, tPen - 0.1, 0.25))); }
  face(harvey, t, 0.3, { eyes: "dot", mouth: "smile", brow: 0.3, look: { x: 0, y: -0.5 } });
  return { ...rigF(t), mood: "studio", center: TW(0, 0, -1), shadow: 5 };
}
// ================================================================== G: a circle, two dots, one big grin (paper close-up from above)
const PAPER_W = () => paperB.getWorldPosition(V(0, 0, 0));
const rigG = makeRig([
  { t: CUT(9) - 0.1, c: cam(TW(0.05, 2.15, -0.95), TW(0.05, 0.95, -1.18), 44) },
  { t: C_H + 0.1, c: cam(TW(0.05, 1.8, -1.0), TW(0.05, 0.95, -1.18), 44) },
]);
function setupG(t) {
  studioBase(); paperB.visible = true; paperB.scale.setScalar(1);
  const c = clamp((t - (tCircle - 0.12)) / 0.5), d = clamp((t - (tDots - 0.08)) / 0.35), m = clamp((t - (tGrin - 0.12)) / 0.4);
  setPaper(c, d, m);
  // the pen follows the stroke on the paper (paper centre at desk local (0.05, 0.955, 0.02))
  const r = 0.62 * 0.38; let px = 0, pz = 0;
  if (t < tDots - 0.08) { const a = -PI / 2 + PI * 2 * c; px = Math.cos(a) * r; pz = Math.sin(a) * r; }
  else if (t < tGrin - 0.12) { const s = d < 0.5 ? -1 : 1; px = s * r * 0.34; pz = -r * 0.28; }
  else { const a = PI * 0.18 + PI * 0.64 * m; px = Math.cos(a) * r * 0.6; pz = Math.sin(a) * r * 0.6; }
  pen.visible = true; pen.scale.setScalar(1.3); pen.position.set(0.05 + px, 0.98, -1.18 + pz); pen.rotation.set(0.25, 0, -0.25);
  harvey.root.visible = false;
  if (m > 0.98) burst(sparkT, t, tGrin + 0.3, TW(0.05, 1.05, -1.18), { life: 0.8, spread: 0.3, rise: 0.2, size: 0.06, op: 1, stagger: 0.3 });
  let cm = rigG(t); cm = punch(cm, t, tCircle - 0.05, 0.08, 0.08); cm = punch(cm, t, tDots - 0.05, 0.1, 0.08); cm = punch(cm, t, tGrin - 0.05, 0.12, 0.08);
  return { ...cm, mood: "studio", center: TW(0, 0, -1), shadow: 3 };
}
// ================================================================== H: ten minutes later, done. Paid: $45 (studio)
const rigH = makeRig([
  { t: C_H - 0.1, c: FR(TW(0.6, 1.9, -0.6), 4.6, 10, 6, 46) },
  { t: tPaid, c: FR(TW(0.3, 1.65, -0.4), 3.4, 4, 4, 44) },
  { t: C_K + 0.1, c: FR(TW(0.3, 1.65, -0.4), 3.1, 2, 4, 44) },
]);
function setupH(t) {
  studioBase(); paperB.visible = false;
  const spin = sstep(tTen - 0.1, tDone, t); hMin.rotation.z = -spin * PI * 2 * 1.0 - 0.3; hHr.rotation.z = -spin * PI / 6 - 1.0;
  showPop(lblTen, t, tTen - 0.05, 0.85); lblTen.position.set(1.4, 3.3, -2.7); if (t > tPaid - 0.2) lblTen.visible = false;
  const holdUp = t > tDone - 0.15;
  poseAt(harvey, TW(0.0, 0, -0.5), 0.1, holdUp ? { lh: [-0.3, 1.45, 0.3], rh: t > tPaid - 0.1 ? [0.2, 1.3, 0.32] : [0.3, 1.45, 0.3] } : { lh: [-0.3, 0.98, 0.05], rh: [0.3, 0.98, 0.05] });
  // the drawing in his left hand
  if (holdUp) { atHand(heldPaper, harvey, "l", studio, V(0, 0.18, 0.05)); heldPaper.rotation.set(0, 0.1, 0.08); heldPaper.scale.setScalar(Math.max(0.01, popIn(t, tDone - 0.15, 0.25))); }
  face(harvey, t, 0.3, t > tPaid ? { eyes: "happy", mouth: "grin", brow: 0.6 } : holdUp ? { eyes: "big", mouth: "grin", brow: 0.7 } : { eyes: "dot", mouth: "smile", look: { x: 0.6, y: 0.4 } });
  if (t > tPaid - 0.1) { atHand(billT, harvey, "r", studio, V(0, 0.12, 0.04)); billT.rotation.set(0, 0.1, -0.1); billT.scale.setScalar(Math.max(0.01, popIn(t, tPaid - 0.1, 0.3))); burst(sparkT, t, tPaid - 0.1, harvey.handWorld("r"), { life: 0.8, spread: 0.4, rise: 0.3, size: 0.08, op: 1, stagger: 0.3 }); }
  return { ...punch(rigH(t), t, tPaid - 0.04, 0.14, 0.1), mood: "studio", center: TW(0, 0, -1), shadow: 5 };
}
// held drawing: a second board copy that follows Harvey's left hand (avoids moving the desk paper)
const heldPaper = makeBoard(0.5, 0.5, (g, w, h) => { g.fillStyle = "#ffd84a"; g.fillRect(0, 0, w, h); drawSmiley(g, w / 2, h / 2, w * 0.38, { c: 1, d: 1, m: 1, line: w * 0.035 }); }, { frame: false, glow: 0.45, parent: studio });
heldPaper.visible = false;
// ================================================================== I: the company prints buttons, smiles spread (office)
const rigI = makeRig([
  { t: CUT(11) - 0.1, c: FR(OW(0, 1.2, -1.1), 2.6, 12, 18, 44) },
  { t: tSpreading - 0.1, c: FR(OW(-1.0, 1.55, -0.6), 7.0, 4, 8, 48) },
  { t: CUT(12) + 0.1, c: FR(OW(-1.0, 1.55, -0.6), 7.6, 0, 8, 48) },
]);
function setupI(t) {
  officeBase(); press.visible = true;
  const stroke = t > (tButtons11 - 0.35) - 0.1 ? Math.max(0, Math.sin((t - (tButtons11 - 0.35) + 0.1) * 12)) : 0; ram.position.y = 0.6 - 0.32 * stroke;
  pressBtns.forEach((b, k) => { const t0 = (tButtons11 - 0.35) + k * 0.2; const p = popIn(t, t0, 0.2); b.visible = p > 0.01; b.scale.setScalar(Math.max(0.01, p) * 0.8); b.position.set(-0.4 + (k % 3) * 0.14 + 0.62, 0.13 + Math.floor(k / 3) * 0.05, 0.12 + (k % 2) * 0.05); b.rotation.set(0.2, k, 0); });
  const happy = t > tSpreading - 0.15;
  workersAt(t, happy ? "happy" : "flat");
  workers.forEach((w, i) => { const b = officeBtns[i]; const p = popIn(t, tSpreading - 0.15 + i * 0.12, 0.25); b.visible = p > 0.01; b.scale.setScalar(Math.max(0.01, p) * 0.55); w.root.updateMatrixWorld(true); b.rotation.set(PI / 2, 0, 0); b.quaternion.premultiply(w.root.quaternion); b.position.copy(w.root.localToWorld(V(0.09, 1.22, 0.2))).sub(office.position); });
  return { ...punch(rigI(t), t, tButtons11 - 0.05, 0.1, 0.1), mood: happy ? "office" : "gloom", center: OW(0, 0, -1), shadow: 8 };
}
// ================================================================== J: Harvey goes home happy. Easy money, right? (street, dusk)
const billW = bill(street, 1.0);
// ================================================================== K: he never trademarks it. Not even once. (studio)
const rigK = makeRig([
  { t: C_K - 0.1, c: FR(TW(-0.6, 1.4, -0.6), 4.2, 10, 10, 46) },
  { t: tNot10 - 0.1, c: FR(TW(-0.1, 1.4, -0.8), 4.3, 4, 16, 44) },
  { t: CUT(11) + 0.1, c: FR(TW(-0.2, 1.3, -0.9), 3.6, 4, 22, 44) },
]);
function setupK(t) {
  studioBase(); paperB.visible = true; paperB.scale.setScalar(1);
  form.visible = true; form.position.set(-0.46, 0.962, -1.12); form.rotation.set(-PI / 2, 0, 0.1);
  // Harvey strolls past the form, whistling
  const s = clamp((t - C_K) / Math.max(0.5, tNot10 - 0.1 - C_K)); const x = lerp(-1.6, 0.4, s);
  poseAt(harvey, TW(x, 0, -0.35), PI / 2, { ...walkPose(t * 7.5, t < tNot10 - 0.1 ? 1 : 0), rh: [0.3, 1.0, 0.1] });
  if (t > tNot10 - 0.1) { harvey.root.rotation.y = 0.1; harvey.root.updateMatrixWorld(true); harvey.pose(P({ lh: [-0.4, 1.35, 0.25], rh: [0.4, 1.35, 0.25] })); }
  face(harvey, t, 0.3, t > tNot10 - 0.1 ? { eyes: "dot", mouth: "smile", brow: 0.6, look: { x: -0.6, y: 0 } } : { eyes: "happy", mouth: "o", brow: 0.3 });
  burst(dust, t, C_K, TW(-0.46, 1.05, -1.12), { life: 1.4, spread: 0.3, rise: 0.15, size: 0.1, op: 0.35, stagger: 1.2 });
  if (t > tOnce - 0.08) { showPop(stampNever, t, tOnce - 0.08, 0.9); stampNever.position.set(-0.46, 0.975, -1.12); stampNever.rotation.set(-PI / 2, 0, 0.25); }
  return { ...punch(punch(rigK(t), t, tNot10 - 0.06, 0.18, 0.06), t, tOnce - 0.06, 0.12, 0.08), mood: "studio", center: TW(-0.5, 0, -0.8), shadow: 5 };
}
// ================================================================== L: 1970, two brothers add "Have a Happy Day!" (street, booth)
const rigL = makeRig([
  { t: CUT(12) - 0.2, c: FR(RW(0, 2.7, -1.4), 8.0, 0, 6, 48) },
  { t: tHave, c: FR(RW(0, 2.6, -1.4), 6.9, -4, 5, 48) },
  { t: CUT(13) + 0.1, c: FR(RW(0, 2.6, -1.4), 6.6, -6, 5, 48) },
]);
function setupL(t) {
  streetBase(true);
  const unroll = easeOut(clamp((t - (tHave - 0.15)) / 0.45)); banner.scale.set(Math.max(0.01, unroll), 1, 1); banner.visible = unroll > 0.01;
  const pop1 = popIn(t, tBrothers - 0.1, 0.3);
  poseAt(bro1, RW(-0.6, 0, -1.95), 0.1, t > tHave - 0.15 ? { lh: [-0.4, 1.6, 0.25], rh: [0.36, 1.25, 0.3] } : { lh: [-0.3, 0.98, 0.1], rh: [0.3, 0.98, 0.1] });
  poseAt(bro2, RW(0.6, 0, -1.95), -0.1, t > tHave - 0.15 ? { lh: [-0.36, 1.25, 0.3], rh: [0.4, 1.6, 0.25] } : { lh: [-0.3, 0.98, 0.1], rh: [0.3, 0.98, 0.1] });
  [bro1, bro2].forEach((b, i) => { b.root.scale.setScalar(Math.max(0.01, pop1)); face(b, t, i, t > tHave ? { eyes: "happy", mouth: "grin", brow: 0.7 } : { eyes: "dot", mouth: "smile", brow: 0.3 }); });
  if (t > tHave) burst(sparkW, t, tHave, RW(0, 2.7, -1.3), { life: 0.9, spread: 1.0, rise: 0.4, size: 0.1, op: 1, stagger: 0.4 });
  return { ...rigL(t), mood: "street70", center: RW(0, 0, -1), shadow: 8 };
}
// ================================================================== M: their buttons explode. Fifty million in two years! (stage)
const rigM = makeRig([
  { t: CUT(14) - 0.1, c: FR(SW(0, 1.0, -0.6), 4.0, 0, 12, 46) },
  { t: tExplode + 0.3, c: FR(SW(0, 2.0, -0.6), 8.6, 0, 14, 50) },
  { t: C_P + 0.1, c: FR(SW(0, 2.0, -0.6), 9.4, 4, 14, 50) },
]);
function setupM(t) {
  stageBase(0xff8a3a, 0xffc070); giftBox.visible = true;
  const open = clamp((t - (tExplode - 0.08)) / 0.2); boxLid.position.set(0, 0.97 + open * 1.6, 0); boxLid.rotation.set(open * 1.2, 0, open * 0.6);
  giftBox.scale.set(1 + 0.06 * Math.sin(t * 30) * (t < tExplode ? 1 : 0), 1, 1);
  pileExplode(t, tExplode - 0.05);
  showPop(lblFiftyM, t, tMillion14 - 0.05, 1.1); lblFiftyM.position.set(0, 3.7, -0.6);
  return { ...rigM(t), mood: "stage", center: SW(0, 0, 0), shadow: 9 };
}
// ================================================================== N: then a Frenchman trademarks it across Europe (Paris)
const rigN = makeRig([
  { t: CUT(15) - 0.1, c: FR(PW(0.75, 1.9, -2.5), 5.4, 10, 4, 46) },
  { t: tTrade15, c: FR(PW(0.8, 1.85, -2.6), 4.2, -10, 4, 44) },
  { t: C_O2 + 0.1, c: FR(PW(0.8, 1.85, -2.6), 3.9, -12, 4, 44) },
]);
function setupN(t) {
  parisBase();
  const slam = t > tTrade15 - 0.12; const up = slam ? clamp(1 - (t - (tTrade15 - 0.12)) / 0.1) : 1;
  poseAt(french, PW(1.35, 0, -2.45), -PI / 2 + 0.75, {});
  // his hand drives the stamp onto the poster's lower-right corner
  const target = PW(0.86, 1.64, -2.84), rest = PW(1.05, 1.35, -2.25);
  const hw = vl(target.clone().add(V(0, 0, 0.05)), rest, slam ? up * 0.6 : 1);
  stamper.visible = true; stamper.position.copy(hw).sub(PP); stamper.rotation.set(PI / 2, 0, 0);
  french.root.updateMatrixWorld(true); const loc = french.root.worldToLocal(hw.clone().add(V(0, 0, 0.3)));
  french.pose(P({ rh: loc.toArray(), lh: [-0.3, 0.98, 0.05], turn: -0.2 }));
  if (t > tTrade15 - 0.02) { parisSign.visible = false; showPop(lblTM, t, tTrade15 - 0.02, 0.72); redrawBoard(poster, "tm"); burst(sparkP, t, tTrade15 - 0.02, target, { life: 0.8, spread: 0.4, rise: 0.2, size: 0.08, op: 1, stagger: 0.3 }); }
  face(french, t, 0.5, t > tTrade15 ? { eyes: "smug", mouth: "smirk", brow: 0.5, look: { x: 0.5, y: 0 } } : { eyes: "squint", mouth: "smirk", brow: -0.2, look: { x: 0.6, y: 0.2 } });
  return { ...punch(rigN(t), t, tTrade15 - 0.04, 0.14, 0.1), mood: "paris", center: PW(0, 0, -2), shadow: 7 };
}
// ================================================================== O: his company still makes millions every year (stage, money)
function moneyShot(t, t0, ta, tb, rig) {
  stageBase(0x6ac46a, 0xc8f0a0);
  stacks.forEach((s, k) => { s.visible = true; const g = easeOut(clamp((t - t0 - k * 0.06) / 0.6)) * (1 + 0.6 * sstep(ta, tb, t)); s.scale.set(1, Math.max(0.01, g * s.userData.h), 1); });
  poseAt(frenchO, SW(0, 0, -0.8), 0, { lh: [-0.4, 1.6, 0.2], rh: [0.4, 1.6, 0.2] }); frenchO.root.position.y = 0;
  face(frenchO, t, 0.5, { eyes: "happy", mouth: "grin", brow: 0.7 });
  showPop(lblMillions, t, ta - 0.05); lblMillions.position.set(0, 3.2, -0.6);
  burst(coinsF, t, ta - 0.1, SW(0, 1.8, -0.6), { life: 1.0, spread: 1.6, rise: 1.0, size: 0.14, op: 1, stagger: 1.0, gravity: 1.5 });
  return { ...punch(rig(t), t, tb - 0.04, 0.1, 0.1), mood: "stage", center: SW(0, 0, -0.8), shadow: 7 };
}
const rigO3 = makeRig([
  { t: CUT(3) - 0.1, c: FR(SW(0, 1.8, -0.8), 6.8, 0, 10, 48) },
  { t: CUT(4) + 0.1, c: FR(SW(0, 2.1, -0.8), 5.6, -6, 10, 48) },
]);
const setupO3 = (t) => moneyShot(t, CUT(3), tRich3, tCopy3, rigO3);
const rigO = makeRig([
  { t: C_O2 - 0.1, c: FR(SW(0, 1.8, -0.8), 6.4, 0, 10, 48) },
  { t: CUT(16) + 0.1, c: FR(SW(0, 2.1, -0.8), 5.6, 6, 10, 48) },
]);
const setupO = (t) => moneyShot(t, C_O2, tMillions15, tYearly, rigO);
// ================================================================== L2: "Why pay the artist when the face is free?" (street, the brothers, smug)
const rigL2 = makeRig([
  { t: CUT(13) - 0.1, c: FR(RW(0, 1.75, -1.95), 4.6, 6, 4, 44) },
  { t: CUT(14) + 0.1, c: FR(RW(0, 1.75, -1.95), 3.8, -4, 4, 42) },
]);
function setupL2(t) {
  streetBase(true); banner.visible = false;
  poseAt(bro1, RW(-0.6, 0, -1.95), 0.1, { lh: [-0.3, 0.98, 0.1], rh: [0.3, 1.3 + 0.05 * Math.sin(t * 9), 0.3] });
  poseAt(bro2, RW(0.6, 0, -1.95), -0.1, { lh: [-0.3, 1.3, 0.3], rh: [0.3, 0.98, 0.1] });
  [bro1, bro2].forEach((b, i) => face(b, t, i, { eyes: "smug", mouth: "smirk", brow: 0.5, look: { x: i ? -0.6 : 0.6, y: 0 } }));
  if (t > tFree - 0.05) burst(sparkW, t, tFree - 0.05, RW(-0.4, 1.6, -1.7), { life: 0.8, spread: 0.4, rise: 0.3, size: 0.08, op: 1, stagger: 0.3 });
  return { ...punch(rigL2(t), t, tFree - 0.04, 0.12, 0.1), mood: "street70", center: RW(0, 0, -1.5), shadow: 6 };
}
// ================================================================== U: Harvey finishes it: "Smiles? Good!" (studio, holding the drawing)
const rigU = makeRig([
  { t: CUT(20) - 0.1, c: FR(TW(0.1, 1.7, -0.45), 3.4, 6, 4, 44) },
  { t: tGood, c: FR(TW(0.0, 1.75, -0.45), 3.1, 2, 4, 42) },
  { t: DUR, c: FR(TW(0.0, 1.75, -0.45), 2.8, 0, 4, 40) },
]);
function setupU(t) {
  studioBase(); paperB.visible = false;
  poseAt(harvey, TW(0.0, 0, -0.5), 0.1, { lh: [-0.5, 1.4, 0.3], rh: [0.3, 0.98, 0.1] });
  atHand(heldPaper, harvey, "l", studio, V(0, 0.18, 0.05)); heldPaper.rotation.set(0, 0.1, 0.08); heldPaper.scale.setScalar(1);
  const tk = talking(t, LS(20), LE(20));
  face(harvey, t, 0.3, t > tGood - 0.05 ? { eyes: "wink", mouth: "grin", brow: 0.6, blush: true } : { eyes: "happy", mouth: tk || "smile", brow: 0.4 });
  if (t > tGood) burst(sparkT, t, tGood, TW(-0.35, 1.7, -0.3), { life: 1.0, spread: 0.5, rise: 0.4, size: 0.08, op: 1, stagger: 0.4 });
  return { ...punch(punch(rigU(t), t, tSmiles20 - 0.04, 0.08, 0.1), t, tGood - 0.04, 0.12, 0.1), mood: "studio", center: TW(0, 0, -0.5), shadow: 5 };
}
// ================================================================== P: Harvey's total earnings? Still $45 (stage, dim spotlight)
const rigP = makeRig([
  { t: C_P - 0.1, c: FR(SW(0, 1.6, 1.4), 4.4, 4, 6, 46) },
  { t: CUT(15) + 0.1, c: FR(SW(0, 1.65, 1.4), 3.2, 0, 4, 44) },
]);
function setupP(t) {
  stageBase(0x3a3a48, 0x5a5a68);
  const droop = sstep(tZero, tZero + 0.6, t);
  harveyBill(t, harveyS, billS, stage, SW(0.05, 0, 1.4), 0, droop);
  spot.visible = true; spot.position.copy(SW(0.05, 2.6, 1.3)).sub(SP); spot.material.opacity = 0.35;
  face(harveyS, t, 0.3, t > tZero ? { eyes: "dot", mouth: "frown", brow: -0.2, worry: true, look: { x: 0, y: -0.3 } } : { eyes: "dot", mouth: "flat", brow: 0 });
  return { ...punch(rigP(t), t, tZero - 0.04, 0.1, 0.1), mood: "stageDim", center: SW(0, 0, 1), shadow: 5 };
}
// ================================================================== Q: why did it spread? simple shapes, bright yellow, instant joy (stage diagram)
const rigQ = makeRig([
  { t: CUT(18) - 0.1, c: FR(SW(0, 3.3, -0.5), 7.0, 0, 2, 48) },
  { t: CUT(19) + 0.1, c: FR(SW(0, 3.3, -0.5), 6.4, 4, 2, 48) },
]);
function setupQ(t) {
  stageBase(0x4a8af0, 0xa8c8ff); diag.visible = true;
  const sp = popIn(t, tTM18 - 0.05, 0.3), ey = popIn(t, tAnyone - 0.05, 0.3), gr = popIn(t, tAnyone + 0.15, 0.3);
  dRing.scale.setScalar(Math.max(0.01, sp)); dEyes.forEach((e) => { e.visible = ey > 0.01; e.scale.set(0.7 * ey, 1.3 * ey, 0.4); }); dGrin.visible = gr > 0.01; dGrin.scale.setScalar(Math.max(0.01, gr));
  const yel = sstep(tCopy18 - 0.1, tCopy18 + 0.2, t); dFace.visible = yel > 0.01; dFace.scale.setScalar(Math.max(0.01, yel));
  diag.rotation.y = 0.15 * Math.sin(t * 1.3); diag.rotation.z = t > tForever ? 0.08 * Math.sin((t - tForever) * 14) * Math.exp(-(t - tForever) * 3) : 0;
  showPop(lblShapes, t, tTM18 - 0.05, 0.9); lblShapes.position.set(0, 5.3, -0.3);
  showPop(lblYellow, t, tCopy18 - 0.05, 0.9); lblYellow.position.set(0, 4.75, -0.3);
  showPop(lblJoy, t, tForever - 0.05, 1.0); lblJoy.position.set(0, 4.15, -0.3);
  if (t > tForever - 0.05) burst(sparkS, t, tForever - 0.05, SW(0, 2.3, 0), { life: 1.0, spread: 1.8, rise: 0.4, size: 0.14, op: 1, stagger: 0.4 });
  return { ...rigQ(t), mood: "stage", center: SW(0, 0, -0.5), shadow: 7 };
}
// ================================================================== R: "I can only eat one steak at a time!" (studio, dinner)
const rigR = makeRig([
  { t: CUT(17) - 0.1, c: FR(TW(-2.6, 1.3, 0.1), 2.5, 162, 16, 46) },
  { t: CUT(18) + 0.1, c: FR(TW(-2.6, 1.45, 0.15), 2.1, 170, 12, 44) },
]);
function setupR(t) {
  studioBase(); paperB.visible = false;
  const shrug = Math.max(0, Math.sin((t - tShrugs) * 6)) * (t > tShrugs - 0.1 && t < tShrugs + 0.9 ? 1 : 0);
  poseAt(harvey, TW(-2.6, 0, 0.32), PI, { hipY: 0.52, lf: [-0.13, 0.04, 0.42], rf: [0.13, 0.04, 0.42], lh: [-0.36, 1.0 + 0.25 * shrug, 0.3], rh: [0.36, 1.0 + 0.25 * shrug, 0.3], tilt: 0.1 * shrug });
  const tk = talking(t, wt("i", 17), LE(17));
  face(harvey, t, 0.3, { eyes: "happy", mouth: tk || "smile", brow: 0.4 + 0.3 * shrug });
  burst(steam, t, CUT(17), TW(-2.6, 0.9, -0.25), { life: 1.6, spread: 0.1, rise: 0.6, size: 0.12, op: 0.4, stagger: 1.6 });
  return { ...punch(rigR(t), t, tSteak - 0.05, 0.1, 0.1), mood: "studio", center: TW(-2.6, 0, 0), shadow: 5 };
}
// ================================================================== thumbnail shot (?thumb)
const THUMB = new URLSearchParams(location.search).has("thumb");
const thumbSeg = { t0: -1, t1: 1e9, show: [stage], flash: 0, push: 0, hand: 0, setup: (t) => {
  stageBase(); pileStill();
  harveyBill(0, harveyS, billS, stage, SW(0.05, 0, 1.2), 0); billS.scale.setScalar(1.5);
  harveyS.setFace({ eyes: "wide", mouth: "o", brow: 0.9 });
  return { ...FR(SW(0, 1.95, 0.7), 4.3, 0, 6, 46), mood: "stage", center: SW(0, 0, 0), shadow: 7 };
} };
function thumbText() {
  const g = octx; g.save(); g.textAlign = "center"; g.lineJoin = "round";
  const line = (txt, y, size, fill, stroke = "#14110f", sw = 0.2, rot = 0) => { g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, sans-serif`; g.lineWidth = size * sw; g.strokeStyle = stroke; g.strokeText(txt, 0, 0); g.fillStyle = fill; g.fillText(txt, 0, 0); g.restore(); };
  line("10-MINUTE DOODLE", H * 0.1, 108, "#ffffff");
  line("PAID JUST", H * 0.165, 100, "#ffffff");
  line("$45?!", H * 0.27, 230, "#7dff6a", "#14110f", 0.2, -0.05);
  g.restore();
}

// ================================================================== segments + frame loop
const allSets = [stage, office, studio, street, paris];
const DBG = (f) => (t) => { const c = f(t); if (window.DBGCAM) Object.assign(c, window.DBGCAM()); return c; };
installFrames({
  segments: THUMB ? [thumbSeg] : [
    { t0: -1, t1: C_A, show: [office], setup: DBG(setupS1), push: 0.03 },
    { t0: C_A, t1: C_A2, show: [stage], setup: DBG(setupA), push: 0.03 },
    { t0: C_A2, t1: CUT(3), show: [stage], setup: DBG(setupA2), push: 0.03 },
    { t0: CUT(3), t1: CUT(4), show: [stage], setup: DBG(setupO3), push: 0.03 },
    { t0: CUT(4) - 0.2, t1: CUT(5), show: [street], setup: DBG(setupB), flash: 0.35, push: 0.02 },
    { t0: CUT(5), t1: CUT(6), show: [office], setup: DBG(setupC), push: 0.03 },
    { t0: CUT(6), t1: CUT(7), show: [office], setup: DBG(setupD), push: 0.03 },
    { t0: CUT(7), t1: CUT(8), show: [office], setup: DBG(setupE), push: 0.03 },
    { t0: CUT(8), t1: CUT(9), show: [studio], setup: DBG(setupF), push: 0.03 },
    { t0: CUT(9), t1: C_H, show: [studio], setup: DBG(setupG), push: 0.03 },
    { t0: C_H, t1: C_K, show: [studio], setup: DBG(setupH), push: 0.03 },
    { t0: C_K, t1: CUT(11), show: [studio], setup: DBG(setupK), push: 0.03 },
    { t0: CUT(11), t1: CUT(12), show: [office], setup: DBG(setupI), push: 0.03 },
    { t0: CUT(12) - 0.2, t1: CUT(13), show: [street], setup: DBG(setupL), flash: 0.35, push: 0.02 },
    { t0: CUT(13), t1: CUT(14), show: [street], setup: DBG(setupL2), push: 0.03 },
    { t0: CUT(14), t1: C_P, show: [stage], setup: DBG(setupM), push: 0.02 },
    { t0: C_P, t1: CUT(15), show: [stage], setup: DBG(setupP), push: 0.03 },
    { t0: CUT(15), t1: C_O2, show: [paris], setup: DBG(setupN), push: 0.03 },
    { t0: C_O2, t1: CUT(16), show: [stage], setup: DBG(setupO), push: 0.03 },
    { t0: CUT(16), t1: CUT(17), show: [office], setup: DBG(setupS16), push: 0.03 },
    { t0: CUT(17), t1: CUT(18), show: [studio], setup: DBG(setupR), push: 0.03 },
    { t0: CUT(18), t1: CUT(19), show: [stage], setup: DBG(setupQ), push: 0.02 },
    { t0: CUT(19), t1: C_19, show: [office], setup: DBG(setupS19), push: 0.03 },
    { t0: C_19, t1: CUT(20), show: [stage], setup: DBG(setup19), push: 0.03 },
    { t0: CUT(20), t1: DUR + 1, show: [studio], setup: DBG(setupU), push: 0.03 },
  ],
  allSets, flash: true, post: THUMB ? thumbText : null,
  warm: THUMB ? [] : [0.5, 1.2, 1.8, 3, 6, 9, 12, 14.5, 16.5, 19, 21, 23, 25, 28, 31, 33.5, 35.5, 37.5, 40, 41.5, 43.5, 46, 49, 51.5, 52.8, 55],
});
