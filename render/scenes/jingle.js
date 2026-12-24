// "Why 'Jingle Bells' Went to Space" Short (Gemini 6, December 1965).
// Places: the cramped Gemini 6 capsule (Schirra + Stafford, the radio, the harmonica and bells), Houston Mission Control
// (controllers, the big tracking map), orbit over Earth (Gemini 6 + 7, the mystery light, Santa's sleigh and 8 reindeer,
// a "Soviet satellite", a saucer) and the Smithsonian display case.
import {
  THREE, W, H, DUR, clamp, lerp, sstep, easeIO, easeOut, V, vl, mulberry, popIn, wt, LS, LE,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS, HEAD_R,
  makeStick, blinkAt, talking, signText, makeBoard, redrawBoard, glowSprite, makePuffs, burst, hidePool,
  P, cam, makeRig, installFrames, octx,
} from "../lib/core.js";

const rnd2 = mulberry(1965);
const RR = (a, b) => a + (b - a) * rnd2();
const PI = Math.PI;

// ================================================================== moods
Object.assign(MOODS, {
  cap: { top: 0x20242c, bot: 0x30343c, sun: 0xfff0dc, sunI: 1.7, sunDir: [2, 8, 9], hemiS: 0xc8d0e0, hemiG: 0x3a3a40, hemiI: 1.0, fog: 0x20242c, fogN: 20, fogF: 60, exp: 1.05, sunSky: [0, 1, 0], stars: 0 },
  capRed: { top: 0x2a1418, bot: 0x30202a, sun: 0xffd8d0, sunI: 1.5, sunDir: [2, 8, 9], hemiS: 0xff9a9a, hemiG: 0x3a2020, hemiI: 1.0, fog: 0x2a1418, fogN: 20, fogF: 60, exp: 1.05, sunSky: [0, 1, 0], stars: 0 },
  mcc: { top: 0x3a4a5a, bot: 0x4a5a6a, sun: 0xf0f4ff, sunI: 1.9, sunDir: [-3, 10, 6], hemiS: 0xe0e8f4, hemiG: 0x404850, hemiI: 1.05, fog: 0x3a4a5a, fogN: 25, fogF: 70, exp: 1.0, sunSky: [0, 1, 0], stars: 0 },
  mccDim: { top: 0x1a2430, bot: 0x222c38, sun: 0xb8c8e8, sunI: 1.0, sunDir: [-3, 10, 6], hemiS: 0x8090b0, hemiG: 0x202830, hemiI: 0.6, fog: 0x1a2430, fogN: 25, fogF: 70, exp: 1.05, sunSky: [0, 1, 0], stars: 0 },
  space: { top: 0x01020a, bot: 0x050a1c, sun: 0xfff6e8, sunI: 3.0, sunDir: [9, 5, 7], hemiS: 0x7088c0, hemiG: 0x10141c, hemiI: 0.55, fog: 0x000000, fogN: 500, fogF: 900, exp: 1.05, sunSky: [0.8, 0.25, -0.5], stars: 1.0 },
  museum: { top: 0xf0e8d8, bot: 0xf8f0e0, sun: 0xfff0d8, sunI: 2.2, sunDir: [-4, 10, 8], hemiS: 0xfff4e4, hemiG: 0x6a5a48, hemiI: 1.1, fog: 0xf0e8d8, fogN: 25, fogF: 70, exp: 1.0, sunSky: [0, 1, 0], stars: 0 },
});

// ================================================================== textures + materials
const T = {};
T.carpet = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#3a4458"; g.fillRect(0, 0, w, h); speckle(g, w, h, 500, ["#465068", "#2e3648"], 1, 3, 0.6); }, [10, 10]);
T.wall = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#a8b4b8"; g.fillRect(0, 0, w, h); g.fillStyle = "#98a4a8"; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 4, h); }, [8, 2]);
T.marble = canvasTex(512, 512, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? "#e8e2d8" : "#d8d0c4"; g.fillRect(x * 128, y * 128, 128, 128); } speckle(g, w, h, 300, ["#c8c0b4", "#f4f0e8"], 1, 3, 0.4); }, [8, 8]);
T.museumWall = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#2a3a5a"; g.fillRect(0, 0, w, h); g.fillStyle = "#334468"; for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 6, h); }, [6, 2]);
T.capWall = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#4a5058"; g.fillRect(0, 0, w, h); g.strokeStyle = "#3a4048"; g.lineWidth = 4; for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.fillStyle = "#6a7078"; for (let y = 32; y < h; y += 64) for (let x = 16; x < w; x += 48) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } }, [6, 2]);
T.earth = canvasTex(1024, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#1a5aa8"); gr.addColorStop(0.5, "#2a78c8"); gr.addColorStop(1, "#1a5aa8"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const r = mulberry(7);
  for (let k = 0; k < 16; k++) { const cx = r() * w, cy = h * (0.25 + r() * 0.5); g.fillStyle = ["#4a9a4a", "#6aa84a", "#a8905a", "#3a8a48"][k % 4]; for (let j = 0; j < 9; j++) { g.beginPath(); g.ellipse(cx + (r() - 0.5) * 140, cy + (r() - 0.5) * 70, 30 + r() * 60, 18 + r() * 40, r() * 3, 0, 7); g.fill(); } }
  g.fillStyle = "rgba(255,255,255,0.75)"; for (let k = 0; k < 70; k++) { g.beginPath(); g.ellipse(r() * w, r() * h, 20 + r() * 70, 5 + r() * 10, (r() - 0.5) * 0.6, 0, 7); g.fill(); }
});
const MAT = {
  metal: M.std(0x8a949a, { roughness: 0.4, metalness: 0.5 }),
  steel: M.std(0xc8ccd4, { roughness: 0.3, metalness: 0.6 }),
  dark: M.std(0x22222a, { roughness: 0.6 }),
  capsule: M.std(0x26282e, { roughness: 0.5, metalness: 0.3 }),
  white: M.std(0xf2f2f0, { roughness: 0.5 }),
  red: M.std(0xd42a2a, { roughness: 0.5 }),
  gold: M.std(0xe8b030, { roughness: 0.35, metalness: 0.6 }),
  brown: M.std(0x8a5a32, { roughness: 0.8 }),
  console: M.std(0x7a8a84, { roughness: 0.6 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xd8f0ff, roughness: 0.05, transparent: true, opacity: 0.18, depthWrite: false }),
  velvet: M.std(0x8a1a2a, { roughness: 0.95 }),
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
  const b = makeBoard(w, 0.5, (g, cw, ch) => { g.fillStyle = col; g.beginPath(); g.roundRect(4, 4, cw - 8, ch - 8, 50); g.fill(); g.lineWidth = 10; g.strokeStyle = ink; g.stroke(); signText(g, text, cw / 2, ch / 2 + 5, ch * size, ink, null); }, { frame: false, glow: 0.7, transparent: true, parent });
  b.visible = false; return b;
}
function showPop(b, t, t0, s = 1) { const p = popIn(t, t0, 0.3); b.visible = p > 0.01; b.scale.setScalar(Math.max(0.01, p) * s); return p; }
function atHand(prop, ch, side, set, off = V(0, 0, 0)) { prop.visible = true; prop.position.copy(ch.handWorld(side)).sub(set.position).add(off); }
const SEAT = (o = {}) => Object.assign({ hipY: 0.52, lf: [-0.13, 0.04, 0.42], rf: [0.13, 0.04, 0.42], lh: [-0.3, 0.95, 0.22], rh: [0.3, 0.95, 0.22] }, o);

// props
function harmonica(parent) {
  const g = new THREE.Group(); parent.add(g);
  const b = box(0.16, 0.035, 0.045, MAT.steel, 0, 0, 0, g); withOutline(b, 0.004);
  box(0.15, 0.012, 0.047, MAT.brown, 0, 0, 0, g);
  for (let k = 0; k < 8; k++) box(0.01, 0.008, 0.002, MAT.dark, -0.06 + k * 0.0171, 0, 0.024, g);
  g.visible = false; return g;
}
function bells(parent) {
  const g = new THREE.Group(); parent.add(g);
  const strap = box(0.2, 0.025, 0.02, MAT.red, 0, 0, 0, g);
  for (let k = 0; k < 5; k++) { const s = mesh(new THREE.SphereGeometry(0.03, 12, 10), MAT.gold); s.position.set(-0.08 + k * 0.04, -0.03, 0.01); g.add(s); }
  g.visible = false; return g;
}
const noteTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = "#ffe36a"; g.strokeStyle = "#14213d"; g.lineWidth = 8; g.font = "700 104px Fredoka, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.strokeText("♪", w / 2, h / 2); g.fillText("♪", w / 2, h / 2); });
function notes(parent, n = 8) {
  const arr = []; for (let k = 0; k < n; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteTex, transparent: true, depthWrite: false })); s.visible = false; parent.add(s); arr.push(s); } return arr;
}
function floatNotes(arr, t, t0, origin, spread = 0.6, size = 0.16, speed = 0.35) {
  arr.forEach((s, k) => {
    const u = t - t0 - k * 0.22; if (u < 0) { s.visible = false; return; }
    const life = 2.2, ph = (u % life) / life;
    s.visible = true; s.material.opacity = Math.sin(PI * ph);
    s.position.set(origin.x + Math.sin(k * 2.1 + u * 1.3) * spread * ph + (k % 2 ? 0.1 : -0.1), origin.y + ph * spread * 1.4 * (1 + speed), origin.z + Math.cos(k * 1.7) * 0.15);
    s.scale.setScalar(size * (0.7 + 0.5 * Math.sin(PI * ph)));
  });
}

// ================================================================== characters
function astro(hairCol, stripe) {
  const ch = makeStick({ shirt: 0xdfe3e6, belt: 0x8a9096, shoes: 0xc8ccd0, hat: "hair", hatColor: hairCol, faceBase: { browCol: "#3a2a1a", browW: 12 } });
  const shell = mesh(new THREE.SphereGeometry(HEAD_R * 1.24, 28, 18, PI / 2 + 0.95, 2 * PI - 1.9, 0, PI * 0.8), M.std(0xf4f4f2, { roughness: 0.35, side: THREE.DoubleSide }));
  ch.headG.add(shell); withOutline(shell, 0.012);
  const strip = mesh(new THREE.SphereGeometry(HEAD_R * 1.26, 28, 6, PI / 2 + 1.0, 2 * PI - 2.0, PI * 0.08, PI * 0.1), M.std(stripe, { roughness: 0.4, side: THREE.DoubleSide })); ch.headG.add(strip);
  const neck = mesh(new THREE.TorusGeometry(HEAD_R * 0.75, 0.06, 8, 24), MAT.metal); neck.rotation.x = PI / 2; neck.position.y = -HEAD_R * 0.98; ch.headG.add(neck);
  const boom = box(0.02, 0.02, 0.3, MAT.dark, HEAD_R * 0.75, -HEAD_R * 0.35, 0.18, ch.headG); boom.rotation.y = -0.6;
  const micB = mesh(new THREE.SphereGeometry(0.035, 10, 8), MAT.dark); micB.position.set(HEAD_R * 0.38, -HEAD_R * 0.42, HEAD_R * 0.95); ch.headG.add(micB);
  return ch;
}
function controller(shirt, hairCol, tie) {
  const ch = makeStick({ shirt, collar: true, tie, hat: "hair", hatColor: hairCol, shoes: 0x1a1a1a, faceBase: { browCol: "#2a1a10", browW: 12 } });
  const band = mesh(new THREE.TorusGeometry(HEAD_R * 1.03, 0.018, 6, 24, PI), MAT.dark); ch.headG.add(band);
  for (const s of [-1, 1]) { const e = cyl(0.07, 0.07, 0.05, MAT.dark, s * HEAD_R * 1.02, 0, 0, ch.headG, 14); e.rotation.z = PI / 2; }
  const boom = box(0.015, 0.015, 0.34, MAT.dark, -HEAD_R * 0.9, -HEAD_R * 0.3, 0.17, ch.headG); boom.rotation.y = 0.75;
  return ch;
}
function santa() {
  const ch = makeStick({ shirt: 0xd42a2a, belt: 0x1a1a1a, shoes: 0x1a1a1a, beard: 0xffffff, hat: "hair", hatColor: 0xf4f4f4, faceBase: { browCol: "#f4f4f4", browW: 15, blush: true } });
  const hatM = M.std(0xd42a2a, { roughness: 0.7 }), fur = M.std(0xffffff, { roughness: 0.95 });
  const cone = mesh(new THREE.ConeGeometry(HEAD_R * 0.98, HEAD_R * 1.5, 22), hatM); cone.position.set(0, HEAD_R * 1.25, -0.04); cone.rotation.z = 0.35; ch.headG.add(cone); withOutline(cone, 0.01);
  const brim = mesh(new THREE.TorusGeometry(HEAD_R * 0.96, 0.08, 10, 28), fur); brim.rotation.x = PI / 2; brim.position.y = HEAD_R * 0.62; ch.headG.add(brim);
  const pom = mesh(new THREE.SphereGeometry(0.1, 12, 10), fur); pom.position.set(-HEAD_R * 0.62, HEAD_R * 1.85, -0.04); ch.headG.add(pom);
  const goatee = mesh(new THREE.SphereGeometry(HEAD_R * 0.42, 16, 12), fur); goatee.scale.set(1.25, 0.95, 0.6); goatee.position.set(0, -HEAD_R * 0.86, HEAD_R * 0.55); ch.headG.add(goatee);
  return ch;
}

// ================================================================== 1. Gemini 6 capsule interior (origin)
const cap = new THREE.Group(); scene.add(cap);
const redLight = glowSprite(0xff2a2a, 0.0, TEX.glowWhite, cap);
const winTex = canvasTex(256, 220, (g, w, h) => {
  g.fillStyle = "#02040c"; g.fillRect(0, 0, w, h); const r = mulberry(3); g.fillStyle = "#ffffff"; for (let k = 0; k < 60; k++) g.fillRect(r() * w, r() * h * 0.6, 2, 2);
  const gr = g.createRadialGradient(w / 2, h * 2.2, h * 1.4, w / 2, h * 2.2, h * 1.75); gr.addColorStop(0, "#2a78c8"); gr.addColorStop(0.88, "#5ab0f0"); gr.addColorStop(1, "rgba(120,190,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
{
  const wallM = new THREE.MeshStandardMaterial({ map: T.capWall, roughness: 0.8, side: THREE.BackSide });
  const shellC = mesh(new THREE.CylinderGeometry(1.5, 1.25, 3.0, 28, 1, true), wallM, false, true); shellC.position.set(0, 1.4, 0.2); cap.add(shellC);
  const top = mesh(new THREE.CircleGeometry(1.5, 28), M.std(0x3a4048, { side: THREE.DoubleSide })); top.rotation.x = PI / 2; top.position.set(0, 2.9, 0.2); cap.add(top);
  const fl = mesh(new THREE.CircleGeometry(1.3, 28), M.std(0x30343a)); fl.rotation.x = -PI / 2; fl.position.set(0, -0.08, 0.2); cap.add(fl);
  // seats
  for (const x of [-0.45, 0.45]) { const s = box(0.6, 0.12, 0.6, M.std(0x5a6068), x, 0.45, 0.05, cap); withOutline(s, 0.006); const b = box(0.6, 1.1, 0.12, M.std(0x5a6068), x, 1.0, -0.3, cap); b.rotation.x = -0.12; withOutline(b, 0.006); }
  // gauge panels behind/above heads + two small windows
  const gauges = makeBoard(1.9, 0.5, (g, w, h) => {
    g.fillStyle = "#2a2e34"; g.fillRect(0, 0, w, h); const r = mulberry(11);
    for (let k = 0; k < 14; k++) { const x = 40 + k * (w - 80) / 13, y = h * (k % 2 ? 0.35 : 0.65); g.fillStyle = "#e8e4d8"; g.beginPath(); g.arc(x, y, 34, 0, 7); g.fill(); g.strokeStyle = "#14161a"; g.lineWidth = 6; g.stroke(); g.strokeStyle = "#c82a2a"; g.lineWidth = 5; const a = r() * 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 26, y + Math.sin(a) * 26); g.stroke(); }
  }, { frame: true, frameMat: MAT.metal, glow: 0.3, parent: cap });
  gauges.position.set(0, 2.45, -0.75); gauges.rotation.x = 0.35;
  for (const x of [-0.45, 0.45]) {
    const wb = makeBoard(0.34, 0.3, (g, w, h) => { g.drawImage(winTex.image, 0, 0, w, h); }, { frame: true, frameMat: MAT.metal, glow: 0.9, parent: cap });
    wb.position.set(x, 1.98, -0.9);
  }
  const cons = box(0.24, 0.9, 0.5, M.std(0x3a3e44), 0, 0.45, 0.25, cap); withOutline(cons, 0.006);
  const consFace = makeBoard(0.22, 0.4, (g, w, h) => { g.fillStyle = "#2a2e34"; g.fillRect(0, 0, w, h); for (let k = 0; k < 6; k++) { g.fillStyle = ["#e8c030", "#40c060", "#e84040"][k % 3]; g.fillRect(20 + (k % 2) * 60, 30 + Math.floor(k / 2) * 80, 30, 30); } }, { frame: false, glow: 0.6, parent: cap });
  consFace.position.set(0, 0.7, 0.51); consFace.rotation.x = -0.2;
  redLight.position.set(0.85, 2.15, -0.55);
  const bulb = mesh(new THREE.SphereGeometry(0.07, 12, 10), M.std(0xff3030, { emissive: 0xff2020, emissiveIntensity: 0.8 })); bulb.position.copy(redLight.position); cap.add(bulb);
}
const schirra = own(astro(0x6a6a6a, 0x2a4a9a), cap);
const stafford = own(astro(0x6a4a2a, 0xc83a3a), cap);
const harm = harmonica(cap), bellsC = bells(cap);
const capNotes = notes(cap, 8);
const lblSchirra = label("WALLY SCHIRRA", 1.6, cap, "#ffffff", "#14213d", 0.4);
const lblStafford = label("TOM STAFFORD", 1.6, cap, "#ffffff", "#14213d", 0.4);
const lblFirst = label("FIRST MUSIC IN SPACE!", 2.4, cap, "#ffd23f", "#14213d", 0.4);
const CS = V(0, 0, 0);
const SCH = V(-0.45, 0, 0.05), STA = V(0.45, 0, 0.05);
function capBase() { [harm, bellsC, lblSchirra, lblStafford, lblFirst].forEach((o) => (o.visible = false)); capNotes.forEach((s) => (s.visible = false)); redLight.scale.setScalar(0.0001); }
function crew(t, sch = {}, sta = {}, fS = {}, fT = {}) {
  poseAt(schirra, SCH, 0.12, SEAT(sch)); poseAt(stafford, STA, -0.12, SEAT(sta));
  face(schirra, t, 0.2, Object.assign({ eyes: "dot", mouth: "smile" }, fS)); face(stafford, t, 0.9, Object.assign({ eyes: "dot", mouth: "flat" }, fT));
}
function alarmLight(t, on) { const k = on ? (Math.sin(t * 14) > 0 ? 1 : 0.25) : 0; redLight.scale.setScalar(Math.max(0.0001, 0.9 * k)); return k; }

// ================================================================== 2. Houston Mission Control (300,0,0)
const MCP = V(300, 0, 0);
const mcc = new THREE.Group(); mcc.position.copy(MCP); scene.add(mcc);
const MW = (x, y, z) => MCP.clone().add(V(x, y, z));
const mapBoard = makeBoard(7.2, 3.0, (g, w, h, st) => {
  g.fillStyle = "#0a1a3a"; g.fillRect(0, 0, w, h); const r = mulberry(5);
  g.fillStyle = "#2a5a7a"; for (let k = 0; k < 10; k++) { const cx = r() * w, cy = h * (0.2 + r() * 0.6); for (let j = 0; j < 6; j++) { g.beginPath(); g.ellipse(cx + (r() - 0.5) * 120, cy + (r() - 0.5) * 60, 30 + r() * 50, 16 + r() * 30, 0, 0, 7); g.fill(); } }
  g.strokeStyle = "rgba(120,160,200,0.35)"; g.lineWidth = 2; for (let x = 0; x < w; x += w / 12) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += h / 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  for (const [col, ph] of [["#ffd23f", 0], ["#6af0ff", 0.12]]) { g.strokeStyle = col; g.lineWidth = 7; g.beginPath(); for (let x = 0; x <= w; x += 8) { const y = h / 2 - Math.sin((x / w) * PI * 4 + ph) * h * 0.3; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  if (st === "santa") { g.fillStyle = "#ff3030"; g.beginPath(); g.arc(w * 0.62, h * 0.35, 26, 0, 7); g.fill(); signText(g, "?!", w * 0.62, h * 0.18, 70, "#ff5050", "#0a1a3a"); }
  signText(g, "GEMINI 6  ·  GEMINI 7", w / 2, h * 0.9, 56, "#ffffff", "#0a1a3a");
}, { frame: true, frameMat: MAT.dark, glow: 0.85, parent: mcc, state: "" });
mapBoard.position.set(0, 3.1, -4.2);
{
  const fl = mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshStandardMaterial({ map: T.carpet, roughness: 1 }), false, true); fl.rotation.x = -PI / 2; mcc.add(fl);
  const back = mesh(new THREE.PlaneGeometry(30, 8), new THREE.MeshStandardMaterial({ map: T.wall, roughness: 0.9 })); back.position.set(0, 4, -4.4); mcc.add(back);
  const front = mesh(new THREE.PlaneGeometry(30, 8), new THREE.MeshStandardMaterial({ map: T.wall, roughness: 0.9 })); front.position.set(0, 4, 6); front.rotation.y = PI; mcc.add(front);
  for (const s of [-1, 1]) { const sd = mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshStandardMaterial({ map: T.wall, roughness: 0.9 })); sd.position.set(s * 6.5, 4, 0); sd.rotation.y = -s * PI / 2; mcc.add(sd); }
  for (const s of [-1, 1]) { const sb = makeBoard(1.8, 1.4, (g, w, h) => { g.fillStyle = "#0a2a1a"; g.fillRect(0, 0, w, h); g.fillStyle = "#4af08a"; g.font = "700 40px monospace"; for (let k = 0; k < 7; k++) g.fillText(["GET 26:14:07", "ALT 161 NM", "VEL 25,700", "RNDZ OK", "G7 RANGE 9 FT", "CABIN 5.1 PSI", "O2 NOMINAL"][k], 24, 60 + k * 62); }, { frame: true, frameMat: MAT.dark, glow: 0.9, parent: mcc }); sb.position.set(s * 4.9, 3.0, -4.15); }
  const flag = makeBoard(0.9, 0.55, (g, w, h) => { for (let k = 0; k < 13; k++) { g.fillStyle = k % 2 ? "#ffffff" : "#c8202a"; g.fillRect(0, k * h / 13, w, h / 13 + 1); } g.fillStyle = "#1a2a6a"; g.fillRect(0, 0, w * 0.42, h * 0.54); }, { frame: false, glow: 0.4, parent: mcc }); flag.position.set(-4.9, 4.6, -4.15);
}
const consoles = [];
function makeConsole(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); mcc.add(g);
  const b = box(1.5, 0.85, 0.7, MAT.console, 0, 0.42, 0, g); withOutline(b, 0.006);
  const tp = box(1.5, 0.5, 0.35, MAT.console, 0, 1.05, -0.12, g); tp.rotation.x = -0.35; withOutline(tp, 0.006);
  const scr = makeBoard(0.5, 0.36, (gg, w, h) => { gg.fillStyle = "#082a14"; gg.fillRect(0, 0, w, h); gg.strokeStyle = "#4af08a"; gg.lineWidth = 4; gg.beginPath(); for (let k = 0; k <= w; k += 6) { const y = h / 2 + Math.sin(k * 0.05 + x) * h * 0.25; k ? gg.lineTo(k, y) : gg.moveTo(k, y); } gg.stroke(); }, { frame: false, glow: 0.9, parent: g });
  scr.position.set(-0.3, 1.1, 0.07); scr.rotation.x = -0.35;
  const scr2 = scr.clone(); scr2.position.x = 0.3; g.add(scr2);
  consoles.push(g); return g;
}
// controllers face the big map (-z); consoles sit in front of them (toward the map)
const ROW1 = [-2.0, 0, 2.0], ROW2 = [-1.0, 1.0];
ROW1.forEach((x) => makeConsole(x, -1.5)); ROW2.forEach((x) => makeConsole(x, 1.2));
const ctrl = [
  own(controller(0xf4f4f0, 0x2a1a10, 0x1a2a5a), mcc), own(controller(0xf4f4f0, 0x6a4a2a, 0x7a1a1a), mcc), own(controller(0xe8eef8, 0x1a1a1a, 0x2a4a2a), mcc),
  own(controller(0xf4f4f0, 0x8a6a3a, 0x3a3a3a), mcc), own(controller(0xe8eef8, 0x3a2a1a, 0x5a2a6a), mcc),
];
const CPOS = [MW(-2.0, 0, -0.8), MW(0, 0, -0.8), MW(2.0, 0, -0.8), MW(-1.0, 0, 1.9), MW(1.0, 0, 1.9)];
const speaker = makeBoard(0.6, 0.4, (g, w, h, st) => {
  g.fillStyle = "#3a3e44"; g.fillRect(0, 0, w, h); g.fillStyle = "#1a1c20"; for (let y = 20; y < h; y += 22) for (let x = 20; x < w; x += 22) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
  if (st) { g.strokeStyle = "#ffd23f"; g.lineWidth = 6; for (let k = 1; k <= 3; k++) { g.beginPath(); g.arc(w / 2, h / 2, k * 40 + (+st) * 6, -0.6, 0.6); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, k * 40 + (+st) * 6, PI - 0.6, PI + 0.6); g.stroke(); } }
}, { frame: true, frameMat: MAT.dark, glow: 0.6, parent: mcc, state: "" });
speaker.position.set(0, 0.55, -1.88); speaker.rotation.y = PI;
const lblSilent = label("DEAD SILENT…", 1.8, mcc, "#ffffff", "#14213d", 0.42);
function mccBase(state = "") { ctrl.forEach((c) => (c.root.visible = false)); redrawBoard(mapBoard, state); redrawBoard(speaker, ""); lblSilent.visible = false; }
function seatCtrl(t, i, mood, extra = {}) {
  const c = ctrl[i]; const p = CPOS[i];
  const base = mood === "cheer" ? { lh: [-0.4, 1.95 + 0.1 * Math.sin(t * 9 + i), 0.1], rh: [0.4, 1.95 + 0.1 * Math.sin(t * 9 + i + 1), 0.1] }
    : mood === "laugh" ? SEAT({ lh: [-0.25, 0.95, 0.3], rh: [0.25, 0.95, 0.3], nod: -0.15 + 0.12 * Math.abs(Math.sin(t * 11 + i)), lean: -0.1 })
    : mood === "freeze" ? SEAT({ lh: [-0.3, 1.1, 0.35], rh: [0.3, 1.1, 0.35], lean: 0.12 })
    : SEAT({ lh: [-0.28, 1.05, 0.35], rh: [0.28, 1.05, 0.35] });
  poseAt(c, p, PI + (i - 2) * 0.05 * (mood === "cheer" ? 0 : 1), Object.assign(base, extra));
  const f = mood === "cheer" ? { eyes: "happy", mouth: "grin", brow: 0.7 } : mood === "laugh" ? { eyes: "happy", mouth: "teeth", brow: 0.8 } : mood === "freeze" ? { eyes: "wide", mouth: "o", brow: 0.9, sweat: i % 2 === 0 } : mood === "shock" ? { eyes: "wide", mouth: "o", brow: 1.0, sweat: true } : { eyes: "dot", mouth: "flat" };
  face(c, t, i * 0.6, f);
}

// ================================================================== 3. orbit (0,0,300)
const SPP = V(0, 0, 300);
const space = new THREE.Group(); space.position.copy(SPP); scene.add(space);
const SW = (x, y, z) => SPP.clone().add(V(x, y, z));
const earth = mesh(new THREE.SphereGeometry(70, 64, 32), new THREE.MeshStandardMaterial({ map: T.earth, roughness: 0.9, emissive: 0x0a2a5a, emissiveIntensity: 0.35 }), false, false);
earth.position.set(0, -76, -10); space.add(earth);
const atmo = mesh(new THREE.SphereGeometry(71.6, 64, 32), new THREE.MeshBasicMaterial({ color: 0x6ab8ff, transparent: true, opacity: 0.32, side: THREE.BackSide, fog: false }), false, false); atmo.position.copy(earth.position); space.add(atmo);
function makeGemini(parent, s = 1) {
  const g = new THREE.Group(); parent.add(g);
  const cone = mesh(new THREE.CylinderGeometry(0.42, 0.95, 1.5, 28), MAT.capsule); cone.rotation.z = -PI / 2; cone.position.x = 0.75; g.add(cone); withOutline(cone, 0.015);
  const nose = mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.7, 24), MAT.capsule); nose.rotation.z = -PI / 2; nose.position.x = 1.85; g.add(nose); withOutline(nose, 0.012);
  const adapter = mesh(new THREE.CylinderGeometry(0.95, 1.25, 1.4, 28), MAT.white); adapter.rotation.z = -PI / 2; adapter.position.x = -0.7; g.add(adapter); withOutline(adapter, 0.015);
  for (let k = 0; k < 10; k++) { const r = box(0.04, 0.04, 1.2, MAT.metal, 0.75, Math.cos(k / 10 * PI * 2) * 0.68, Math.sin(k / 10 * PI * 2) * 0.68, g); r.rotation.x = k / 10 * PI * 2; r.visible = false; }
  for (const z of [-0.3, 0.3]) { const w = box(0.3, 0.2, 0.18, M.std(0x8ac8f0, { emissive: 0x3a6a8a, emissiveIntensity: 0.6 }), 0.95, 0.62, z, g); w.rotation.z = -0.5; }
  const flagB = makeBoard(0.5, 0.18, (gg, w, h) => { signText(gg, "UNITED STATES", w / 2, h / 2, h * 0.42, "#ffffff", null); }, { frame: false, glow: 0.4, transparent: true, parent: g }); flagB.position.set(-0.7, 0, 1.28);
  g.scale.setScalar(s); return g;
}
const gem6 = makeGemini(space), gem7 = makeGemini(space);
gem6.position.set(0, 0, 0); gem7.position.set(-5, 0.6, -2.5); gem7.rotation.y = 0.15;
// Santa's sleigh + eight reindeer (heading +x), with mystery glows
const sleigh = new THREE.Group(); space.add(sleigh);
{
  const body = box(1.3, 0.45, 0.8, MAT.red, 0, 0.35, 0, sleigh); withOutline(body, 0.012);
  const back = box(0.25, 0.75, 0.8, MAT.red, -0.6, 0.6, 0, sleigh); withOutline(back, 0.012);
  box(1.32, 0.06, 0.82, MAT.gold, 0, 0.6, 0, sleigh); box(0.27, 0.06, 0.82, MAT.gold, -0.6, 0.98, 0, sleigh);
  for (const z of [-0.38, 0.38]) { box(1.8, 0.05, 0.05, MAT.gold, 0.1, 0.02, z, sleigh); const curl = mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 16, PI * 1.3), MAT.gold); curl.position.set(1.0, 0.2, z); curl.rotation.z = -PI / 2; sleigh.add(curl); for (const x of [-0.4, 0.4]) box(0.04, 0.2, 0.04, MAT.gold, x, 0.12, z, sleigh); }
  const sack = mesh(new THREE.SphereGeometry(0.4, 16, 12), M.std(0x8a5a32, { roughness: 0.95 })); sack.position.set(-0.45, 0.85, 0); sack.scale.set(1, 1.1, 0.9); sleigh.add(sack);
}
const santaC = own(santa(), sleigh);
const deer = [];
for (let k = 0; k < 8; k++) {
  const g = new THREE.Group(); sleigh.add(g); const pr = Math.floor(k / 2), side = k % 2 ? 1 : -1;
  g.position.set(1.7 + pr * 0.95, 0.35, side * 0.32);
  const bm = M.std(0x8a5a32, { roughness: 0.85 });
  const b = mesh(new THREE.CapsuleGeometry(0.14, 0.42, 6, 12), bm); b.rotation.z = PI / 2; b.position.y = 0.35; g.add(b); withOutline(b, 0.008);
  const n = mesh(new THREE.CapsuleGeometry(0.06, 0.2, 4, 8), bm); n.position.set(0.3, 0.52, 0); n.rotation.z = -0.6; g.add(n);
  const hd = mesh(new THREE.SphereGeometry(0.1, 12, 10), bm); hd.position.set(0.4, 0.66, 0); hd.scale.set(1.3, 1, 1); g.add(hd);
  const nose = mesh(new THREE.SphereGeometry(0.035, 8, 6), MAT.dark); nose.position.set(0.53, 0.64, 0); g.add(nose);
  for (const z of [-0.05, 0.05]) { const a = cyl(0.012, 0.012, 0.25, MAT.gold, 0.36, 0.82, z * 2, g, 6); a.rotation.z = 0.3; a.rotation.x = z * 6; const a2 = cyl(0.01, 0.01, 0.12, MAT.gold, 0.42, 0.88, z * 2.6, g, 6); a2.rotation.z = -0.6; }
  const legs = []; for (const x of [-0.18, 0.18]) for (const z of [-0.08, 0.08]) { const l = cyl(0.025, 0.02, 0.32, bm, x, 0.16, z, g, 6); legs.push(l); }
  const glow = glowSprite(0xfff4d0, 0.6, TEX.glowWhite, g); glow.position.set(0.3, 0.5, 0);
  deer.push({ g, legs, glow, k });
}
const reins = []; for (const z of [-0.32, 0.32]) { const geo = new THREE.BufferGeometry().setFromPoints([V(0.6, 0.55, z * 0.8), V(4.8, 0.7, z)]); const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xe8b030 })); sleigh.add(l); reins.push(l); }
const sleighGlow = glowSprite(0xff3a3a, 1.0, TEX.glowWhite, sleigh); sleighGlow.position.set(0, 0.8, 0);
// the sleigh gets its own materials so darkening it for the mystery shots never touches shared ones
sleigh.traverse((o) => { if (o.isMesh && o.material && o.material.color) o.material = o.material.clone(); });
// Soviet-style satellite + flying saucer (what the controllers fear)
const sat = new THREE.Group(); space.add(sat);
{ const s = mesh(new THREE.SphereGeometry(0.5, 24, 16), MAT.steel); sat.add(s); withOutline(s, 0.012); for (let k = 0; k < 4; k++) { const a = cyl(0.015, 0.015, 2.2, MAT.steel, 0, 0, 0, sat, 6); a.rotation.z = PI / 2 + 0.3 + (k % 2) * 0.25; a.rotation.y = k * 0.5; a.position.set(-0.8, 0, (k - 1.5) * 0.15); a.translateY(-0.8); } const st = makeBoard(0.4, 0.4, (g, w, h) => { g.fillStyle = "#d82020"; g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? w * 0.18 : w * 0.45, a = -PI / 2 + k * PI / 5; g.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } g.fill(); }, { frame: false, glow: 0.7, transparent: true, parent: sat }); st.position.set(0, 0, 0.52); }
const saucer = new THREE.Group(); space.add(saucer);
{ const d = mesh(new THREE.SphereGeometry(1.2, 32, 12), MAT.steel); d.scale.set(1, 0.22, 1); saucer.add(d); withOutline(d, 0.012); const dome = mesh(new THREE.SphereGeometry(0.5, 24, 12, 0, PI * 2, 0, PI / 2), M.std(0x8af08a, { emissive: 0x2a8a2a, emissiveIntensity: 0.7, transparent: true, opacity: 0.85 })); dome.position.y = 0.15; saucer.add(dome); for (let k = 0; k < 8; k++) { const l = glowSprite(0x8aff8a, 0.35, TEX.glowWhite, saucer); l.position.set(Math.cos(k / 8 * PI * 2) * 1.05, -0.05, Math.sin(k / 8 * PI * 2) * 1.05); } }
const spaceNotes = notes(space, 10);
const lblUFO = label("UFO?!", 1.0, space, "#ff5050", "#ffffff", 0.5);
const lbl1965 = label("DECEMBER 1965", 1.9, space, "#ffffff", "#14213d", 0.44);
const lblRndz = label("FIRST SPACE RENDEZVOUS", 2.6, space, "#ffd23f", "#14213d", 0.4);
const lblSoviet = label("SOVIET SATELLITE?", 2.2, space, "#ffffff", "#c8202a", 0.42);
const lblWorse = label("…SOMETHING WORSE?", 2.2, space, "#8aff8a", "#14213d", 0.42);
const lblEight = label("8 SMALL MODULES?", 2.1, space, "#ffffff", "#14213d", 0.42);
const lblSanta = label("SANTA SIGHTED!", 2.0, space, "#ff5050", "#ffffff", 0.46);
function spaceBase() {
  sleigh.visible = false; sat.visible = false; saucer.visible = false; gem7.visible = false; gem6.visible = true;
  [lblUFO, lbl1965, lblRndz, lblSoviet, lblWorse, lblEight, lblSanta].forEach((b) => (b.visible = false)); spaceNotes.forEach((s) => (s.visible = false));
  earth.rotation.y = 0;
}
// the sleigh: mystery = dark silhouette with bright glows; reveal = lit
function sleighAt(t, pos, ry, mystery, s = 1, gs = 3.0) {
  sleigh.visible = true; sleigh.position.copy(pos).sub(SPP); sleigh.rotation.set(0, ry, 0); sleigh.scale.setScalar(s);
  sleighMeshes.forEach((m) => (m.visible = !mystery));
  sleighGlow.scale.setScalar(mystery ? gs : 0.0001); sleighGlow.material.opacity = 0.9;
  deer.forEach((d) => { d.g.position.y = 0.35 + 0.06 * Math.sin(t * 6 + d.k); d.legs.forEach((l, i) => (l.rotation.z = 0.5 * Math.sin(t * 10 + d.k + i * PI))); d.glow.scale.setScalar(mystery ? 2.2 : 0.0001); });
  reins.forEach((r) => (r.visible = !mystery));
}
const sleighMeshes = []; sleigh.traverse((o) => { if ((o.isMesh || o.isLine) && o.parent) sleighMeshes.push(o); });

// ================================================================== 4. the Smithsonian (-300,0,0)
const MUP = V(-300, 0, 0);
const mus = new THREE.Group(); mus.position.copy(MUP); scene.add(mus);
const UW = (x, y, z) => MUP.clone().add(V(x, y, z));
{
  const fl = mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshStandardMaterial({ map: T.marble, roughness: 0.4 }), false, true); fl.rotation.x = -PI / 2; mus.add(fl);
  const back = mesh(new THREE.PlaneGeometry(30, 9), new THREE.MeshStandardMaterial({ map: T.museumWall, roughness: 0.9 })); back.position.set(0, 4.5, -3.5); mus.add(back);
  const banner = makeBoard(3.6, 0.7, (g, w, h) => { g.fillStyle = "#f4ecd8"; g.fillRect(0, 0, w, h); signText(g, "SMITHSONIAN", w / 2, h / 2 + 4, h * 0.55, "#1a2a4a", null); }, { frame: true, frameMat: MAT.gold, glow: 0.5, parent: mus }); banner.position.set(0, 3.9, -3.4);
  const ped = box(1.1, 1.0, 0.8, M.std(0xf2ece0), 0, 0.5, -0.6, mus); withOutline(ped, 0.008);
  box(1.0, 0.04, 0.7, MAT.velvet, 0, 1.02, -0.6, mus);
  const glass = mesh(new THREE.BoxGeometry(1.08, 0.6, 0.78), MAT.glass, false, false); glass.position.set(0, 1.32, -0.6); mus.add(glass);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(glass.geometry), new THREE.LineBasicMaterial({ color: 0xc8ccd0 })); edges.position.copy(glass.position); mus.add(edges);
  const plaque = makeBoard(0.9, 0.34, (g, w, h) => { g.fillStyle = "#1a2a4a"; g.fillRect(0, 0, w, h); signText(g, "GEMINI 6 · DEC 1965", w / 2, h * 0.36, h * 0.2, "#ffd23f", null); signText(g, "first instruments played in space", w / 2, h * 0.7, h * 0.13, "#ffffff", null); }, { frame: true, frameMat: MAT.gold, glow: 0.5, parent: mus });
  plaque.position.set(0, 0.78, -0.18); plaque.rotation.x = -0.35;
  const spot = glowSprite(0xfff0c8, 2.4, TEX.glowWhite, mus); spot.position.set(0, 1.4, -0.5); spot.material.opacity = 0.25;
}
const harmM = harmonica(mus), bellsM = bells(mus);
harmM.visible = true; harmM.position.set(-0.2, 1.07, -0.6); harmM.rotation.set(0, 0.3, 0); harmM.scale.setScalar(1.6);
bellsM.visible = true; bellsM.position.set(0.22, 1.1, -0.55); bellsM.rotation.set(0, -0.3, 0); bellsM.scale.setScalar(1.6);
const gemM = makeGemini(mus, 0.6); gemM.position.set(-3.2, 3.2, -2.6); gemM.rotation.set(0, 0.5, 0.2);
const kid = own(makeStick({ shirt: 0x3a8ad8, hat: "cap", hatColor: 0xe84a3a, shoes: 0xf2f2f2, faceBase: { blush: true } }), mus);
const sparkM = makePuffs(14, TEX.glowWhite, 0xfff0b0, THREE.AdditiveBlending); adopt(sparkM, mus);

// ================================================================== story times
const CUT = (n) => LS(n) - 0.1;
const tObject1 = wt("object", 1), tToward = wt("toward", 1);
const tUfo = wt("ufo", 2);
const tDead = wt("dead", 3);
const t1965 = wt("1965", 4), tInside = wt("inside", 4);
const tSch5 = wt("schirra", 5), tSta5 = wt("stafford", 5), tHistory = wt("history", 5);
const tCeleb = wt("celebrating", 6);
const tCrackles = wt("crackles", 7);
const tSouth = wt("south", 8, "start", 0), tReenter = wt("reenter", 8);
const tFreeze = wt("freeze", 9), tSoviet = wt("soviet", 9), tWorse = wt("worse", 9);
const tCalm = wt("calm", 10), tCheerful = wt("cheerful", 10);
const tEight = wt("eight", 11), tSmaller = wt("smaller", 11);
const tDeadpan = wt("deadpan", 12);
const tRed = wt("red", 13), tSuit13 = wt("suit", 13);
const tGets = wt("gets", 14), tSanta = wt("santa", 14);
const tPulls = wt("pulls", 15), tHarm15 = wt("harmonica", 15);
const tShakes = wt("shakes", 16);
const tTogether = wt("together", 17), tFrom = wt("from", 17);
const tFirst = wt("first", 18);
const tSmith = wt("smithsonian", 19);
const tHouston20 = wt("houston", 20), tObject20 = wt("object", 20);
const tSuit21 = wt("suit", 21), tRed21 = wt("red", 21);

// ================================================================== shots: capsule
// close on one astronaut at the mic
function capClose(t, who, rig, f, mood = "cap", alarm = false, extra = {}) {
  capBase(); const k = alarmLight(t, alarm);
  crew(t, who === schirra ? extra : {}, who === stafford ? extra : {}, who === schirra ? f : { eyes: "dot", mouth: "flat", look: { x: -0.4, y: 0 } }, who === stafford ? f : { eyes: "dot", mouth: "smile", look: { x: 0.4, y: 0 } });
  return { ...rig(t), mood: alarm && k > 0.5 ? "capRed" : mood, center: CS, shadow: 3 };
}
const schCam = (d, az = 8, el = 4) => FR(V(-0.45, 1.38, 0.05), d + 1.15, az, el, 40);
const staCam = (d, az = -8, el = 4) => FR(V(0.45, 1.38, 0.05), d + 1.15, az, el, 40);
const rig1a = makeRig([{ t: -0.1, c: schCam(1.25, 10, 2) }, { t: tObject1, c: schCam(1.05, 6, 2) }]);
const setup1a = (t) => zoomIn(capClose(t, schirra, rig1a, { eyes: "dot", mouth: talking(t, LS(1), LE(1)) || "flat", brow: 0.5 }, "cap", true), t, -0.1, 0.12, 0.25);
const rig8a = makeRig([{ t: CUT(8) - 0.1, c: schCam(1.4, 14, 3) }, { t: tSouth, c: schCam(1.15, 8, 3) }]);
const setup8a = (t) => capClose(t, schirra, rig8a, { eyes: "dot", mouth: talking(t, LS(8), LE(8)) || "smile", brow: 0.4 }, "cap", false);
const rig10 = makeRig([{ t: CUT(10) - 0.1, c: schCam(1.6, 18, 4) }, { t: tCheerful, c: schCam(1.15, 8, 3) }, { t: CUT(11) + 0.1, c: schCam(1.05, 6, 3) }]);
const setup10 = (t) => punch(capClose(t, schirra, rig10, t > tCheerful - 0.1 ? { eyes: "happy", mouth: "grin", brow: 0.6 } : t > tCalm - 0.1 ? { eyes: "smug", mouth: "smirk", brow: 0.3 } : { eyes: "dot", mouth: "smile" }), t, tCheerful - 0.05, 0.1, 0.1);
const rig12 = makeRig([{ t: CUT(12) - 0.1, c: staCam(1.6, -16, 4) }, { t: CUT(13) + 0.1, c: staCam(1.1, -8, 3) }]);
const setup12 = (t) => punch(capClose(t, stafford, rig12, t > tDeadpan - 0.1 ? { eyes: "smug", mouth: "flat", brow: -0.2 } : { eyes: "dot", mouth: "flat", look: { x: -0.4, y: 0 } }), t, tDeadpan - 0.04, 0.12, 0.1);
const rig20a = makeRig([{ t: CUT(20) - 0.1, c: schCam(1.5, 12, 3) }, { t: tObject20, c: schCam(1.1, 6, 2) }]);
const setup20a = (t) => capClose(t, schirra, rig20a, { eyes: t > tHouston20 - 0.1 ? "wide" : "dot", mouth: t > tHouston20 - 0.1 ? (talking(t, tHouston20, LE(20)) || "o") : "smile", brow: 0.6 }, "cap", t > tHouston20 - 0.1);
// two-shot (cramped)
const two = (d, az = 0, el = 6, fov = 44) => FR(V(0, 1.38, 0.05), d + 1.4, az, el, fov);
const rig4b = makeRig([{ t: tInside - 0.15, c: two(2.3, 0, 8) }, { t: CUT(5) + 0.1, c: two(1.95, -4, 6) }]);
function setup4b(t) { capBase(); crew(t, {}, {}, { eyes: "dot", mouth: "smile", look: { x: 0.3, y: 0 } }, { eyes: "dot", mouth: "smile", look: { x: -0.3, y: 0 } }); return { ...zoomIn(rig4b(t), t, tInside - 0.1, 0.18, 0.25), mood: "cap", center: CS, shadow: 3 }; }
const rig5a = makeRig([{ t: CUT(5) - 0.1, c: two(2.1, 4, 6) }, { t: CUT(6) + 0.1, c: two(1.9, -2, 6) }]);
function setup5a(t) {
  capBase();
  crew(t, t > tSch5 ? { rh: [0.2, 1.55, 0.35] } : {}, t > tSta5 ? { lh: [-0.2, 1.55, 0.35] } : {}, { eyes: "happy", mouth: "grin", brow: 0.5 }, { eyes: "happy", mouth: "smile", brow: 0.4 });
  showPop(lblSchirra, t, tSch5 - 0.05, 0.36); lblSchirra.position.set(-0.36, 2.3, 0.4);
  showPop(lblStafford, t, tSta5 - 0.05, 0.36); lblStafford.position.set(0.36, 2.3, 0.4);
  return { ...rig5a(t), mood: "cap", center: CS, shadow: 3 };
}
// harmonica, bells, playing
const rig15 = makeRig([{ t: CUT(15) - 0.1, c: schCam(1.5, 16, 2) }, { t: tHarm15, c: schCam(1.15, 8, 1) }, { t: CUT(16) + 0.1, c: schCam(1.05, 6, 1) }]);
function setup15(t) {
  capBase(); const pull = sstep(tPulls - 0.1, tHarm15 + 0.2, t);
  crew(t, { rh: [lerp(0.1, 0.04, pull), lerp(1.0, 1.56, pull), lerp(0.3, 0.5, pull)] }, {}, { eyes: t > tHarm15 ? "happy" : "smug", mouth: "smirk", brow: 0.5, look: { x: 0, y: -0.3 } });
  atHand(harm, schirra, "r", cap, V(0, 0.02, 0.03)); harm.rotation.set(0, 0.12, 0); harm.scale.setScalar(Math.max(0.01, popIn(t, tPulls - 0.1, 0.3)));
  return { ...punch(rig15(t), t, tHarm15 - 0.04, 0.1, 0.1), mood: "cap", center: CS, shadow: 3 };
}
const rig16 = makeRig([{ t: CUT(16) - 0.1, c: staCam(1.5, -14, 2) }, { t: CUT(17) + 0.1, c: staCam(1.1, -6, 2) }]);
function setup16(t) {
  capBase(); const sh = t > tShakes - 0.1 ? Math.sin(t * 28) * 0.06 : 0;
  crew(t, {}, { rh: [0.4, 1.8 + sh, 0.3] }, { eyes: "dot", mouth: "smile" }, { eyes: t > tShakes ? "happy" : "dot", mouth: t > tShakes ? "grin" : "flat", brow: 0.5 });
  atHand(bellsC, stafford, "r", cap, V(0, -0.02, 0.03)); bellsC.rotation.set(0, 0, sh * 3); bellsC.scale.setScalar(1.2);
  return { ...punch(rig16(t), t, tShakes - 0.04, 0.1, 0.1), mood: "cap", center: CS, shadow: 3 };
}
const rig17a = makeRig([{ t: CUT(17) - 0.1, c: two(2.2, 0, 6) }, { t: tFrom, c: two(1.85, 0, 5) }]);
function setup17a(t) {
  capBase(); const sh = Math.sin(t * 28) * 0.05;
  crew(t, { rh: [0.04, 1.56, 0.5], lh: [-0.06, 1.54, 0.5], nod: 0.05 * Math.sin(t * 8) }, { rh: [0.4, 1.8 + sh, 0.3], lh: [-0.3, 1.0, 0.3] }, { eyes: "happy", mouth: "o", brow: 0.6 }, { eyes: "happy", mouth: "grin", brow: 0.6 });
  atHand(harm, schirra, "r", cap, V(-0.04, 0.02, 0.03)); harm.scale.setScalar(1); harm.rotation.set(0, 0.12, 0);
  atHand(bellsC, stafford, "r", cap, V(0, -0.02, 0.03)); bellsC.rotation.set(0, 0, sh * 3); bellsC.scale.setScalar(1.2);
  floatNotes(capNotes, t, tTogether - 0.1, V(-0.4, 1.75, 0.55), 0.5, 0.12, 0.3);
  return { ...punch(rig17a(t), t, tTogether - 0.04, 0.1, 0.1), mood: "cap", center: CS, shadow: 3 };
}
const rig18 = makeRig([{ t: CUT(18) - 0.1, c: FR(V(0, 1.6, 0.4), 2.7, 0, 6, 42) }, { t: CUT(19) + 0.1, c: FR(V(0, 1.6, 0.4), 2.2, 6, 6, 40) }]);
function setup18(t) {
  capBase(); crew(t, { rh: [0.3, 1.2, 0.35] }, { lh: [-0.3, 1.2, 0.35] }, { eyes: "happy", mouth: "grin", brow: 0.5, look: { x: 0.3, y: -0.2 } }, { eyes: "happy", mouth: "grin", brow: 0.5, look: { x: -0.3, y: -0.2 } });
  // zero-g: the harmonica and the bells drift between them
  harm.visible = true; harm.scale.setScalar(1.4); harm.position.set(-0.14, 1.82 + 0.05 * Math.sin(t * 1.8), 0.7); harm.rotation.set(0.3 * Math.sin(t), t * 0.6, 0.2);
  bellsC.visible = true; bellsC.scale.setScalar(1.4); bellsC.position.set(0.16, 1.78 + 0.05 * Math.sin(t * 2.1 + 1), 0.72); bellsC.rotation.set(0.2, -t * 0.5, 0.3 * Math.sin(t * 1.3));
  showPop(lblFirst, t, tFirst - 0.05, 0.4); lblFirst.position.set(0, 2.2, 0.6);
  floatNotes(capNotes, t, CUT(18), V(0, 1.8, 0.7), 0.35, 0.08, 0.2);
  return { ...rig18(t), mood: "cap", center: CS, shadow: 3 };
}

// ================================================================== shots: Mission Control
const rig1c = makeRig([{ t: tToward - 0.15, c: FR(MW(0, 1.6, -0.8), 2.7, 180, 4, 42) }, { t: CUT(2) + 0.1, c: FR(MW(0, 1.62, -0.8), 2.2, 180, 4, 40) }]);
function setup1c(t) { mccBase(); seatCtrl(t, 1, "shock"); seatCtrl(t, 0, "freeze"); seatCtrl(t, 2, "freeze"); return { ...zoomIn(rig1c(t), t, tToward - 0.1, 0.16, 0.2), mood: "mcc", center: MW(0, 0, 0), shadow: 6 }; }
const rig3 = makeRig([{ t: CUT(3) - 0.1, c: FR(MW(0, 2.4, -1.5), 8.0, 0, 16, 48) }, { t: CUT(4) + 0.1, c: FR(MW(0, 2.4, -1.5), 7.0, 0, 14, 48) }]);
function setup3(t) {
  mccBase(); for (let i = 0; i < 5; i++) seatCtrl(t, i, "sit");
  showPop(lblSilent, t, tDead - 0.05, 0.9); lblSilent.position.set(0, 4.95, -4.0);
  return { ...rig3(t), mood: t > tDead - 0.1 ? "mccDim" : "mcc", center: MW(0, 0, 0), shadow: 8 };
}
const rig6 = makeRig([{ t: CUT(6) - 0.1, c: FR(MW(0, 1.75, -0.2), 3.7, 180, 8, 52) }, { t: CUT(7) + 0.1, c: FR(MW(0, 1.75, -0.2), 3.3, 174, 8, 50) }]);
function setup6(t) { mccBase(); for (let i = 0; i < 5; i++) seatCtrl(t, i, t > tCeleb - 0.25 ? "cheer" : "sit", t > tCeleb - 0.25 ? { hipY: 0.78 } : {}); return { ...rig6(t), mood: "mcc", center: MW(0, 0, 0), shadow: 8 }; }
const rig7 = makeRig([{ t: CUT(7) - 0.1, c: FR(MW(0, 0.7, -1.9), 1.2, 180, 8, 44) }, { t: tCrackles + 0.15, c: FR(MW(0, 1.0, -1.6), 2.4, 182, 6, 44) }, { t: CUT(8) + 0.1, c: FR(MW(0, 1.2, -1.4), 2.6, 184, 6, 44) }]);
function setup7(t) {
  mccBase(); seatCtrl(t, 1, t > tCrackles - 0.1 ? "freeze" : "sit");
  const p = t > LS(7) ? Math.floor(t * 10) % 3 : 0; redrawBoard(speaker, t > LS(7) + 0.15 ? String(p) : "");
  return { ...punch(rig7(t), t, tCrackles - 0.05, 0.14, 0.1), mood: "mcc", center: MW(0, 0, 0), shadow: 5 };
}
const rig9a = makeRig([{ t: CUT(9) - 0.1, c: FR(MW(-0.15, 1.6, -0.8), 3.1, 186, 4, 44) }, { t: tSoviet, c: FR(MW(-0.1, 1.62, -0.8), 2.6, 182, 4, 42) }]);
function setup9a(t) { mccBase(); seatCtrl(t, 0, "freeze"); seatCtrl(t, 1, "freeze"); return { ...punch(rig9a(t), t, tFreeze - 0.04, 0.12, 0.1), mood: "mccDim", center: MW(-0.5, 0, -1), shadow: 5 }; }
const rig14a = makeRig([{ t: CUT(14) - 0.1, c: FR(MW(0, 1.7, -0.8), 3.0, 180, 6, 52) }, { t: CUT(15) + 0.1, c: FR(MW(0, 1.7, -0.8), 2.7, 176, 6, 50) }]);
function setup14a(t) { mccBase(t > tGets ? "santa" : ""); for (let i = 0; i < 3; i++) seatCtrl(t, i, t > tGets - 0.1 ? "laugh" : "freeze"); return { ...punch(rig14a(t), t, tGets - 0.04, 0.1, 0.1), mood: "mcc", center: MW(0, 0, -1), shadow: 6 }; }

// ================================================================== shots: orbit
const GEM = SW(0, 0, 0);
const OVER = (k) => cam(SW(2.6 - k * 0.3, 1.5, 3.2 - k * 0.4), SW(-9, 2.2, -16), 44 - k * 4);
const rig1b = makeRig([{ t: tObject1 - 0.15, c: OVER(0) }, { t: tToward, c: OVER(1) }]);
function approach(t, t0, t1) { const u = clamp((t - t0) / (t1 - t0)); return SW(lerp(-18, -12, u), lerp(3.2, 2.4, u), lerp(-30, -22, u)); }
function setup1b(t) { spaceBase(); sleighAt(t, approach(t, tObject1, tToward), 0.6, true, 1); return { ...zoomIn(rig1b(t), t, tObject1 - 0.1, 0.14, 0.2), mood: "space", center: GEM, shadow: 6 }; }
const rig2 = makeRig([{ t: CUT(2) - 0.1, c: FR(SW(0.3, 0.2, 0), 9.5, 35, 10, 44) }, { t: CUT(3) + 0.1, c: FR(SW(0.3, 0.2, 0), 7.2, 25, 8, 44) }]);
function setup2(t) {
  spaceBase(); sleighAt(t, SW(-9, 2.6, -20), 0.6, true, 1);
  showPop(lblUFO, t, tUfo - 0.05, 1.7); lblUFO.position.set(-4.6, 2.9, -9); lblUFO.lookAt(rig2(t).pos);
  earth.rotation.y = t * 0.004;
  return { ...punch(rig2(t), t, tUfo - 0.04, 0.1, 0.1), mood: "space", center: GEM, shadow: 6 };
}
const rig4a = makeRig([{ t: CUT(4) - 0.2, c: FR(SW(-2.5, 0.3, -1.2), 13, 20, 14, 46) }, { t: tInside, c: FR(SW(-2.5, 0.3, -1.2), 11.5, 14, 12, 46) }]);
function setup4a(t) {
  spaceBase(); gem7.visible = true; gem7.position.set(-5, 0.6, -2.5);
  showPop(lbl1965, t, t1965 - 0.05, 1.3); lbl1965.position.set(-2.5, 3.2, -1); lbl1965.lookAt(rig4a(t).pos);
  earth.rotation.y = t * 0.004;
  return { ...rig4a(t), mood: "space", center: GEM, shadow: 8 };
}
const rig5b = makeRig([{ t: tHistory - 0.15, c: FR(SW(-0.4, 1.6, -1.5), 15, 14, 6, 44) }, { t: CUT(6) + 0.1, c: FR(SW(-0.4, 1.6, -1.5), 13.2, 8, 6, 44) }]);
function setup5b(t) {
  spaceBase(); gem7.visible = true; gem7.position.set(-1.2, 3.0, -3.2);
  showPop(lblRndz, t, tHistory - 0.05, 1.2); lblRndz.position.set(-0.4, 5.6, -2.4); lblRndz.lookAt(rig5b(t).pos);
  return { ...zoomIn(rig5b(t), t, tHistory - 0.12, 0.15, 0.2), mood: "space", center: GEM, shadow: 8 };
}
const rig8b = makeRig([{ t: tSouth - 0.15, c: OVER(0.3) }, { t: CUT(9) + 0.1, c: OVER(1) }]);
function setup8b(t) {
  spaceBase(); const u = clamp((t - tSouth) / (CUT(9) - tSouth));
  sleighAt(t, SW(lerp(-16, -10, u), lerp(5.5, 0.8, u), lerp(-26, -20, u)), 0.6, true, 1);
  return { ...punch(rig8b(t), t, tReenter - 0.04, 0.1, 0.1), mood: "space", center: GEM, shadow: 6 };
}
const rig9b = makeRig([{ t: tSoviet - 0.15, c: FR(SW(-8, 2.3, -6), 6.0, 30, 6, 44) }, { t: tWorse, c: FR(SW(-8, 2.3, -6), 5.0, 20, 6, 44) }]);
function setup9b(t) { spaceBase(); gem6.visible = false; sat.visible = true; sat.position.set(-8, 2, -6); sat.rotation.set(0.2, t * 0.4, 0.1); showPop(lblSoviet, t, tSoviet, 0.72); lblSoviet.position.set(-8, 3.35, -5.6); lblSoviet.lookAt(rig9b(t).pos); return { ...zoomIn(rig9b(t), t, tSoviet - 0.12, 0.15, 0.2), mood: "space", center: SW(-8, 0, -6), shadow: 6 }; }
const rig9c = makeRig([{ t: tWorse - 0.15, c: FR(SW(-8, 2.3, -6), 6.2, -20, 8, 44) }, { t: CUT(10) + 0.1, c: FR(SW(-8, 2.3, -6), 5.2, -26, 8, 44) }]);
function setup9c(t) { spaceBase(); gem6.visible = false; saucer.visible = true; saucer.position.set(-8, 2 + 0.1 * Math.sin(t * 3), -6); saucer.rotation.set(0.25, t * 2, 0); showPop(lblWorse, t, tWorse, 1.0); lblWorse.position.set(-8, 3.45, -5.6); lblWorse.lookAt(rig9c(t).pos); return { ...zoomIn(rig9c(t), t, tWorse - 0.12, 0.15, 0.2), mood: "space", center: SW(-8, 0, -6), shadow: 6 }; }
const rig11 = makeRig([{ t: CUT(11) - 0.1, c: OVER(0.6) }, { t: CUT(12) + 0.1, c: OVER(1.6) }]);
function setup11(t) {
  spaceBase(); sleighAt(t, SW(-12.5 + (t - CUT(11)) * 0.5, 2.0, -16), 0.15, true, 1);
  deer.forEach((d) => d.glow.scale.setScalar(Math.max(0.0001, popIn(t, tEight - 0.1 + d.k * 0.06, 0.25) * 1.4)));
  showPop(lblEight, t, tSmaller - 0.05, 1.3); lblEight.position.set(-8.5, 4.4, -15); lblEight.lookAt(rig11(t).pos);
  return { ...punch(rig11(t), t, tEight - 0.04, 0.1, 0.1), mood: "space", center: GEM, shadow: 8 };
}
const SL = SW(-3, 1.0, -3);
const SF = SW(-2.7, 2.05, -2.95);
const rig13 = makeRig([{ t: CUT(13) - 0.1, c: FR(SF, 5.0, 34, 6, 44) }, { t: tRed - 0.05, c: FR(SF, 6.6, 34, 5, 42) }, { t: tRed + 0.25, c: FR(SF, 5.4, 30, 4, 42) }, { t: CUT(14) + 0.1, c: FR(SF, 5.0, 28, 4, 42) }]);
function santaPose(t, wave = true, wink = false) {
  poseAt(santaC, SL.clone().add(V(0.05, 0.12, 0)), 0.5, SEAT({ hipY: 0.5, lf: [-0.13, 0.2, 0.2], rf: [0.13, 0.2, 0.2], lh: [-0.3, 0.95, 0.25], rh: wave ? [0.45, 1.85 + 0.08 * Math.sin(t * 9), 0.15] : [0.3, 1.0, 0.25] }));
  santaC.root.position.set(0.05, 0.12, -0.08); santaC.root.rotation.y = -0.5 + 0.5;
  face(santaC, t, 0.4, wink ? { eyes: "wink", mouth: "grin", brow: 0.6, blush: true } : { eyes: "happy", mouth: "grin", brow: 0.6, blush: true });
}
function setup13(t) {
  spaceBase(); gem6.visible = false; const lit = t > tRed - 0.15;
  sleighAt(t, SL, 0.5, !lit, 1, 0.9); santaPose(t, lit);
  return { ...punch(punch(rig13(t), t, tRed - 0.04, 0.16, 0.1), t, tSuit13 - 0.04, 0.08, 0.1), mood: "space", center: SL, shadow: 5 };
}
const rig14b = makeRig([{ t: tSanta - 0.15, c: FR(SW(-1.2, 0.8, -1.4), 9.0, 30, 10, 44) }, { t: CUT(15) + 0.1, c: FR(SW(-1.2, 0.8, -1.4), 7.6, 22, 8, 44) }]);
function setup14b(t) {
  spaceBase(); sleighAt(t, SW(-3.6 + (t - tSanta) * 0.3, 1.0, -3.2), 0.0, false, 1); santaPose(t, true);
  showPop(lblSanta, t, tSanta, 1.0); lblSanta.position.set(-2.6, 3.4, -2.6); lblSanta.lookAt(rig14b(t).pos);
  return { ...zoomIn(rig14b(t), t, tSanta - 0.12, 0.14, 0.2), mood: "space", center: GEM, shadow: 8 };
}
const rig17b = makeRig([{ t: tFrom - 0.15, c: FR(SW(-1.0, 0.8, -1.2), 8.2, 30, 8, 44) }, { t: CUT(18) + 0.1, c: FR(SW(-1.0, 0.8, -1.2), 6.8, 22, 8, 44) }]);
function setup17b(t) {
  spaceBase(); sleighAt(t, SW(-4.2, 1.0, -3.4), 0.0, false, 1); santaPose(t, true);
  floatNotes(spaceNotes, t, tFrom - 0.3, SW(0.9, 0.9, 0.4).sub(SPP), 1.4, 0.45, 0.3);
  return { ...rig17b(t), mood: "space", center: GEM, shadow: 8 };
}
const rig20b = makeRig([{ t: tObject20 - 0.15, c: OVER(0) }, { t: CUT(21) + 0.1, c: OVER(1.2) }]);
function setup20b(t) { spaceBase(); sleighAt(t, approach(t, tObject20, CUT(21) + 0.4), 0.6, true, 1); return { ...zoomIn(rig20b(t), t, tObject20 - 0.1, 0.14, 0.2), mood: "space", center: GEM, shadow: 6 }; }
const rig21 = makeRig([{ t: CUT(21) - 0.1, c: FR(SF.clone().add(V(-0.25, 0.25, 0)), 4.6, 34, 5, 44) }, { t: tRed21, c: FR(SF.clone().add(V(-0.25, 0.25, 0)), 3.6, 28, 4, 42) }, { t: DUR, c: FR(SF.clone().add(V(-0.25, 0.25, 0)), 3.3, 26, 4, 40) }]);
function setup21(t) {
  spaceBase(); gem6.visible = false; sleighAt(t, SL, 0.5, false, 1); santaPose(t, t < tRed21 - 0.1, t > tRed21 - 0.05);
  return { ...punch(punch(rig21(t), t, tSuit21 - 0.04, 0.08, 0.1), t, tRed21 - 0.04, 0.14, 0.1), mood: "space", center: SL, shadow: 5 };
}

// ================================================================== shot: the Smithsonian
const rig19 = makeRig([{ t: CUT(19) - 0.1, c: FR(UW(-0.2, 1.2, -0.6), 4.2, 18, 10, 46) }, { t: tSmith, c: FR(UW(0, 0.95, -0.6), 2.6, 8, 16, 42) }, { t: CUT(20) + 0.1, c: FR(UW(0, 0.95, -0.6), 2.3, 6, 18, 42) }]);
function setup19(t) {
  poseAt(kid, UW(-0.95, 0, 0.1), 0.7, { lh: [-0.3, 0.98, 0.1], rh: [0.35, 1.25, 0.3], lean: 0.12 }); kid.root.scale.setScalar(0.8);
  face(kid, t, 0.3, { eyes: "big", mouth: "o", brow: 0.7, look: { x: 0.6, y: -0.2 } });
  if (t > tSmith) burst(sparkM, t, tSmith, UW(0, 1.3, -0.6), { life: 0.9, spread: 0.5, rise: 0.3, size: 0.07, op: 1, stagger: 0.4 });
  return { ...punch(rig19(t), t, tSmith - 0.04, 0.1, 0.1), mood: "museum", center: UW(0, 0, -0.5), shadow: 5 };
}

// ================================================================== thumbnail (?thumb)
const THUMB = new URLSearchParams(location.search).has("thumb");
const thumbSeg = { t0: -1, t1: 1e9, show: [space], flash: 0, push: 0, hand: 0, setup: (t) => {
  spaceBase(); sleighAt(0.3, SW(-2.2, 0.6, -1.4), 0.25, false, 1); santaPose(0.3, true);
  return { ...FR(SW(-1.5, 1.2, -1.2), 6.2, 22, 0, 46), mood: "space", center: GEM, shadow: 8 };
} };
function thumbText() {
  const g = octx; g.save(); g.textAlign = "center"; g.lineJoin = "round";
  const line = (txt, y, size, fill, stroke = "#14110f", sw = 0.2, rot = 0) => { g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, sans-serif`; g.lineWidth = size * sw; g.strokeStyle = stroke; g.strokeText(txt, 0, 0); g.fillStyle = fill; g.fillText(txt, 0, 0); g.restore(); };
  line("NASA SPOTTED", H * 0.1, 112, "#ffffff");
  line("A \u201cUFO\u201d", H * 0.17, 120, "#ffffff");
  line("IN A RED SUIT?!", H * 0.255, 130, "#ff4a4a", "#14110f", 0.2, -0.04);
  g.restore();
}

// ================================================================== segments + frame loop
const allSets = [cap, mcc, space, mus];
const DBG = (f) => (t) => { const c = f(t); if (window.DBGCAM) Object.assign(c, window.DBGCAM()); return c; };
const C1b = tObject1 - 0.1, C1c = tToward - 0.1, C4b = tInside - 0.1, C5b = tHistory - 0.1, C8b = tSouth - 0.1, C9b = tSoviet - 0.1, C9c = tWorse - 0.1, C14b = tSanta - 0.1, C17b = tFrom - 0.1, C20b = tObject20 - 0.1;
installFrames({
  segments: THUMB ? [thumbSeg] : [
    { t0: -1, t1: C1b, show: [cap], setup: DBG(setup1a), push: 0.03 },
    { t0: C1b, t1: C1c, show: [space], setup: DBG(setup1b), push: 0.03 },
    { t0: C1c, t1: CUT(2), show: [mcc], setup: DBG(setup1c), push: 0.03 },
    { t0: CUT(2), t1: CUT(3), show: [space], setup: DBG(setup2), push: 0.03 },
    { t0: CUT(3), t1: CUT(4), show: [mcc], setup: DBG(setup3), push: 0.03 },
    { t0: CUT(4) - 0.2, t1: C4b, show: [space], setup: DBG(setup4a), flash: 0.35, push: 0.02 },
    { t0: C4b, t1: CUT(5), show: [cap], setup: DBG(setup4b), push: 0.03 },
    { t0: CUT(5), t1: C5b, show: [cap], setup: DBG(setup5a), push: 0.03 },
    { t0: C5b, t1: CUT(6), show: [space], setup: DBG(setup5b), push: 0.03 },
    { t0: CUT(6), t1: CUT(7), show: [mcc], setup: DBG(setup6), push: 0.03 },
    { t0: CUT(7), t1: CUT(8), show: [mcc], setup: DBG(setup7), push: 0.04 },
    { t0: CUT(8), t1: C8b, show: [cap], setup: DBG(setup8a), push: 0.03 },
    { t0: C8b, t1: CUT(9), show: [space], setup: DBG(setup8b), push: 0.03 },
    { t0: CUT(9), t1: C9b, show: [mcc], setup: DBG(setup9a), push: 0.04 },
    { t0: C9b, t1: C9c, show: [space], setup: DBG(setup9b), push: 0.03 },
    { t0: C9c, t1: CUT(10), show: [space], setup: DBG(setup9c), push: 0.03 },
    { t0: CUT(10), t1: CUT(11), show: [cap], setup: DBG(setup10), push: 0.03 },
    { t0: CUT(11), t1: CUT(12), show: [space], setup: DBG(setup11), push: 0.03 },
    { t0: CUT(12), t1: CUT(13), show: [cap], setup: DBG(setup12), push: 0.03 },
    { t0: CUT(13), t1: CUT(14), show: [space], setup: DBG(setup13), flash: 0.3, push: 0.03 },
    { t0: CUT(14), t1: C14b, show: [mcc], setup: DBG(setup14a), push: 0.03 },
    { t0: C14b, t1: CUT(15), show: [space], setup: DBG(setup14b), push: 0.03 },
    { t0: CUT(15), t1: CUT(16), show: [cap], setup: DBG(setup15), push: 0.03 },
    { t0: CUT(16), t1: CUT(17), show: [cap], setup: DBG(setup16), push: 0.03 },
    { t0: CUT(17), t1: C17b, show: [cap], setup: DBG(setup17a), push: 0.03 },
    { t0: C17b, t1: CUT(18), show: [space], setup: DBG(setup17b), push: 0.03 },
    { t0: CUT(18), t1: CUT(19), show: [cap], setup: DBG(setup18), push: 0.03 },
    { t0: CUT(19), t1: CUT(20), show: [mus], setup: DBG(setup19), push: 0.03 },
    { t0: CUT(20), t1: C20b, show: [cap], setup: DBG(setup20a), push: 0.03 },
    { t0: C20b, t1: CUT(21), show: [space], setup: DBG(setup20b), push: 0.03 },
    { t0: CUT(21), t1: DUR + 1, show: [space], setup: DBG(setup21), push: 0.03 },
  ],
  allSets, flash: true, post: THUMB ? thumbText : null,
  warm: THUMB ? [] : [0.5, 1.4, 2.2, 4, 6.5, 9, 10.5, 13, 14.5, 16, 17.8, 19.5, 21, 22.8, 23.8, 24.8, 27, 30, 33, 35.3, 36.8, 38, 40.5, 43.5, 45.5, 46.5, 48, 51, 53.5, 55, 56.5],
});
