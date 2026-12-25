// "Why Pans Are Nonstick" Short (Roy Plunkett, 1938: the "empty" gas tank that held Teflon).
// Places: the 1938 chemistry lab (the hero's bench with the tank in a vise, the platform scale, the alarm and
// DANGER sign, panicking colleagues, the rival's corner with popcorn and his sign), the molecule (a carbon chain
// wrapped in fluorine armour, a claw that cannot grip it, the TEFLON title) and a 1950s French kitchen
// (the stuck egg, the wife and her husband with the powder, then the egg that slides free).
import {
  THREE, W, H, DUR, clamp, lerp, sstep, easeIO, easeOut, V, mulberry, popIn, wt, LS, LE,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS, HEAD_R,
  makeStick, blinkAt, signText, makeBoard, redrawBoard, glowSprite, makePuffs, burst,
  P, walkPose, cam, makeRig, installFrames, octx,
} from "../lib/core.js";

const PI = Math.PI;

// ================================================================== moods
Object.assign(MOODS, {
  lab: { top: 0x4a5450, bot: 0x5a6460, sun: 0xfff2dc, sunI: 2.3, sunDir: [-4, 9, 7], hemiS: 0xf0f6f2, hemiG: 0x6a6058, hemiI: 1.45, fog: 0x4a5450, fogN: 22, fogF: 60, exp: 1.1, sunSky: [0, 1, 0], stars: 0 },
  alarm: { top: 0x4a3c3c, bot: 0x5a4a48, sun: 0xfff0e4, sunI: 2.2, sunDir: [-4, 9, 7], hemiS: 0xffe8e2, hemiG: 0x6a4a44, hemiI: 1.4, fog: 0x4a3a38, fogN: 22, fogF: 60, exp: 1.08, sunSky: [0, 1, 0], stars: 0 },
  morning: { top: 0x6a5a40, bot: 0x7a6a50, sun: 0xffdcaa, sunI: 2.6, sunDir: [6, 6, 6], hemiS: 0xfff0dc, hemiG: 0x6a5a40, hemiI: 1.4, fog: 0x6a5a40, fogN: 22, fogF: 60, exp: 1.02, sunSky: [0, 1, 0], stars: 0 },
  mol: { top: 0x081028, bot: 0x18285a, sun: 0xc8d8ff, sunI: 1.7, sunDir: [4, 8, 8], hemiS: 0x8aa0ff, hemiG: 0x1a1a3a, hemiI: 1.0, fog: 0x081028, fogN: 40, fogF: 120, exp: 1.05, sunSky: [0, 1, 0], stars: 1 },
  kitchen: { top: 0x6a5a48, bot: 0x7a6a58, sun: 0xfff0d0, sunI: 2.4, sunDir: [5, 8, 6], hemiS: 0xfff6ea, hemiG: 0x7a5a4a, hemiI: 1.4, fog: 0x6a5a48, fogN: 18, fogF: 50, exp: 1.0, sunSky: [0, 1, 0], stars: 0 },
});

// ================================================================== textures + materials
const T = {};
T.floor = canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? "#2e3436" : "#d8d2c2"; g.fillRect(x * 64, y * 64, 64, 64); } speckle(g, w, h, 400, ["rgba(0,0,0,0.08)", "rgba(255,255,255,0.06)"], 1, 2, 1); }, [10, 8]);
T.tiles = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#eae6da"; g.fillRect(0, 0, w, h); g.strokeStyle = "#b8b2a2"; g.lineWidth = 3; for (let k = 0; k <= 8; k++) { g.beginPath(); g.moveTo(0, k * 32); g.lineTo(w, k * 32); g.stroke(); } for (let r = 0; r < 8; r++) for (let k = 0; k <= 4; k++) { const x = k * 64 + (r % 2) * 32; g.beginPath(); g.moveTo(x, r * 32); g.lineTo(x, r * 32 + 32); g.stroke(); } }, [6, 1]);
T.paint = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#8aa89a"; g.fillRect(0, 0, w, h); speckle(g, w, h, 300, ["#80a090", "#94b2a4"], 1, 3, 0.5); }, [4, 2]);
T.check = canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? "#c83a3a" : "#f4eee0"; g.fillRect(x * 64, y * 64, 64, 64); } }, [6, 5]);
T.stripes = canvasTex(128, 128, (g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#ffffff" : "#e02a2a"; g.fillRect(k * 16, 0, 16, h); } });
const MAT = {
  steel: M.std(0x3a5a46, { roughness: 0.38, metalness: 0.55 }),
  steelCut: M.std(0xc8ccd0, { roughness: 0.25, metalness: 0.9 }),
  brass: M.std(0xc8a040, { roughness: 0.3, metalness: 0.8 }),
  bench: M.std(0x2a2a2c, { roughness: 0.55 }),
  wood: new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0x9a6a3a, roughness: 0.75 }),
  metal: M.std(0x9aa4aa, { roughness: 0.35, metalness: 0.7 }),
  red: M.std(0xc82a2a, { roughness: 0.45 }),
  powder: M.std(0xffffff, { roughness: 0.15, metalness: 0.0, emissive: 0xffffff, emissiveIntensity: 0.18 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xd8eef8, roughness: 0.05, transparent: true, opacity: 0.35 }),
  white: M.std(0xf4f2ee, { roughness: 0.4 }),
  dark: M.std(0x1a1a1e, { roughness: 0.35 }),
  carbon: M.std(0x2a2a30, { roughness: 0.3, metalness: 0.2 }),
  fluor: M.std(0x9ae86a, { roughness: 0.25, emissive: 0x3a8a2a, emissiveIntensity: 0.25 }),
  bond: M.std(0xd8d8e0, { roughness: 0.3 }),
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
function beret(ch, col) { const m = M.std(col, { roughness: 0.85 }); const b = mesh(new THREE.SphereGeometry(HEAD_R * 0.95, 24, 12), m); b.scale.set(1.05, 0.32, 1.05); b.position.set(0.06, HEAD_R * 0.86, -0.02); b.rotation.z = -0.22; ch.headG.add(b); withOutline(b, 0.006); const st = cyl(0.015, 0.015, 0.06, m, 0.02, HEAD_R * 1.0, 0, ch.headG, 6); }
function glasses(ch) {
  const m = M.std(0x1a1a1a); const g = new THREE.Group(); ch.headG.add(g); g.position.set(0, 0.04, HEAD_R * 0.93);
  for (const s of [-1, 1]) { const r = mesh(new THREE.TorusGeometry(0.075, 0.012, 6, 20), m); r.position.x = s * 0.1; g.add(r); }
  box(0.06, 0.012, 0.012, m, 0, 0.01, 0, g); return g;
}
// dial drawn on a square canvas: needle at u (0..1), label underneath
function drawDial(g, w, h, st) {
  const [u = "0", lab = "", col = "#14213d"] = String(st || "0").split(":");
  const cx = w / 2, cy = h * 0.52, r = w * 0.44;
  g.fillStyle = "#2a2a2a"; g.beginPath(); g.arc(cx, cy, r + 10, 0, 7); g.fill();
  g.fillStyle = "#f8f4e8"; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.strokeStyle = "#14213d"; g.lineWidth = 6;
  for (let k = 0; k <= 10; k++) { const a = PI * 0.8 + k / 10 * PI * 1.4; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78); g.lineTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92); g.stroke(); }
  g.strokeStyle = "#e82a2a"; g.lineWidth = 14; g.beginPath(); g.arc(cx, cy, r * 0.85, PI * 1.95, PI * 2.2); g.stroke();
  const a = PI * 0.8 + clamp(+u) * PI * 1.4; g.strokeStyle = "#c82020"; g.lineWidth = 12; g.lineCap = "round"; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r * 0.75, cy + Math.sin(a) * r * 0.75); g.stroke();
  g.fillStyle = "#14213d"; g.beginPath(); g.arc(cx, cy, 18, 0, 7); g.fill();
  if (lab) signText(g, lab, cx, cy + r * 0.48, r * 0.3, col, null);
}

// ================================================================== props
// the steel gas cylinder: two halves along local y (cut at y = 0), valve + gauge on the top half
function makeTank(parent) {
  const g = new THREE.Group(); parent.add(g);
  const lo = new THREE.Group(), hi = new THREE.Group(); g.add(lo, hi);
  const R = 0.16, L = 0.52;
  const b1 = cyl(R, R, L, MAT.steel, 0, -L / 2, 0, lo, 28); withOutline(b1, 0.006);
  const c1 = mesh(new THREE.SphereGeometry(R, 28, 12, 0, PI * 2, PI / 2, PI / 2), MAT.steel); c1.position.y = -L; lo.add(c1);
  const band1 = cyl(R + 0.004, R + 0.004, 0.06, M.std(0xe8c840, { roughness: 0.5 }), 0, -0.34, 0, lo, 28);
  const b2 = cyl(R, R, L, MAT.steel, 0, L / 2, 0, hi, 28); withOutline(b2, 0.006);
  const c2 = mesh(new THREE.SphereGeometry(R, 28, 12, 0, PI * 2, 0, PI / 2), MAT.steel); c2.position.y = L; hi.add(c2);
  const band2 = cyl(R + 0.004, R + 0.004, 0.06, M.std(0xe8c840, { roughness: 0.5 }), 0, 0.34, 0, hi, 28);
  const neck = cyl(0.045, 0.05, 0.1, MAT.brass, 0, L + 0.17, 0, hi, 14);
  const valve = box(0.1, 0.08, 0.08, MAT.brass, 0, L + 0.25, 0, hi); withOutline(valve, 0.004);
  const wheel = mesh(new THREE.TorusGeometry(0.07, 0.014, 8, 20), MAT.red); wheel.rotation.x = PI / 2; wheel.position.y = L + 0.32; hi.add(wheel);
  const spokes = box(0.14, 0.012, 0.012, MAT.red, 0, L + 0.32, 0, hi); const spokes2 = box(0.012, 0.012, 0.14, MAT.red, 0, L + 0.32, 0, hi);
  const nozzle = cyl(0.016, 0.02, 0.09, MAT.brass, 0.09, L + 0.25, 0, hi, 10); nozzle.rotation.z = PI / 2;
  const gauge = makeBoard(0.14, 0.14, drawDial, { frame: false, glow: 0.6, parent: hi, state: "0", res: 0.4, transparent: true }); gauge.position.set(0, L + 0.25, 0.045);
  // the cut faces + the powder inside (seen when the halves part)
  const cutA = mesh(new THREE.RingGeometry(R * 0.86, R, 28), MAT.steelCut); cutA.rotation.x = -PI / 2; cutA.position.y = 0.001; lo.add(cutA);
  const cutB = mesh(new THREE.RingGeometry(R * 0.86, R, 28), MAT.steelCut); cutB.rotation.x = PI / 2; cutB.position.y = -0.001; hi.add(cutB);
  const pw1 = mesh(new THREE.CircleGeometry(R * 0.86, 28), MAT.powder); pw1.rotation.x = -PI / 2; pw1.position.y = -0.002; lo.add(pw1);
  const pw2 = mesh(new THREE.CircleGeometry(R * 0.86, 28), MAT.powder); pw2.rotation.x = PI / 2; pw2.position.y = 0.002; hi.add(pw2);
  g.userData = { lo, hi, gauge, wheel, spokes: [spokes, spokes2], nozzle };
  return g;
}
function tankSplit(tk, u) { const { hi } = tk.userData; hi.position.set(0.04 * u, 0.22 * u, 0); hi.rotation.set(0, 0, -0.45 * u); }
function makeSaw(parent) {
  const g = new THREE.Group(); parent.add(g);
  const frameM = M.std(0xd83a2a, { roughness: 0.4, metalness: 0.3 });
  const handle = box(0.035, 0.11, 0.04, M.std(0x5a3a1a, { roughness: 0.7 }), 0, 0.03, -0.02, g); withOutline(handle, 0.003);
  box(0.015, 0.015, 0.48, frameM, 0, 0.12, 0.22, g); box(0.015, 0.12, 0.015, frameM, 0, 0.06, 0.45, g); box(0.015, 0.1, 0.015, frameM, 0, 0.07, 0.0, g);
  const blade = box(0.004, 0.025, 0.44, MAT.steelCut, 0, 0.0, 0.23, g);
  return g;
}
function makeFlask(parent, col, x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  const body = cyl(0.025, 0.09, 0.16, MAT.glass, 0, 0.08, 0, g, 16); const nk = cyl(0.025, 0.025, 0.08, MAT.glass, 0, 0.2, 0, g, 12);
  const liq = cyl(0.04, 0.085, 0.08, M.std(col, { roughness: 0.15, emissive: col, emissiveIntensity: 0.25 }), 0, 0.045, 0, g, 16);
  return g;
}
function makeBeaker(parent, col, x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  cyl(0.06, 0.06, 0.16, MAT.glass, 0, 0.08, 0, g, 16); cyl(0.056, 0.056, 0.09, M.std(col, { roughness: 0.15, emissive: col, emissiveIntensity: 0.2 }), 0, 0.05, 0, g, 16);
  return g;
}
function makeBucket(parent) {
  const g = new THREE.Group(); parent.add(g);
  const b = cyl(0.12, 0.085, 0.22, new THREE.MeshStandardMaterial({ map: T.stripes, roughness: 0.6 }), 0, 0.11, 0, g, 18); withOutline(b, 0.004);
  const r = mulberry(5); for (let k = 0; k < 16; k++) { const p = mesh(new THREE.SphereGeometry(0.026 + r() * 0.01, 8, 6), M.std(0xfff2c0, { roughness: 0.8 })); const a = r() * PI * 2, rr = r() * 0.09; p.position.set(Math.cos(a) * rr, 0.22 + r() * 0.05, Math.sin(a) * rr); g.add(p); }
  return g;
}

// ================================================================== 1. the lab (origin)
const lab = new THREE.Group(); scene.add(lab);
const ALARM = V(0.2, 2.62, -2.92);
let alarmGlow, alarmLamp;
{
  const fl = mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshStandardMaterial({ map: T.floor, roughness: 0.55 }), false, true); fl.rotation.x = -PI / 2; lab.add(fl);
  const lower = mesh(new THREE.PlaneGeometry(16, 1.3), new THREE.MeshStandardMaterial({ map: T.tiles, roughness: 0.5 })); lower.position.set(0, 0.65, -3); lab.add(lower);
  const upper = mesh(new THREE.PlaneGeometry(16, 3.2), new THREE.MeshStandardMaterial({ map: T.paint, roughness: 0.9 })); upper.position.set(0, 2.9, -3); lab.add(upper);
  for (const s of [-1, 1]) {
    const lw = mesh(new THREE.PlaneGeometry(12, 1.3), new THREE.MeshStandardMaterial({ map: T.tiles, roughness: 0.5 })); lw.position.set(s * 6, 0.65, 2); lw.rotation.y = -s * PI / 2; lab.add(lw);
    const uw = mesh(new THREE.PlaneGeometry(12, 3.2), new THREE.MeshStandardMaterial({ map: T.paint, roughness: 0.9 })); uw.position.set(s * 6, 2.9, 2); uw.rotation.y = -s * PI / 2; lab.add(uw);
  }
  const ceil = mesh(new THREE.PlaneGeometry(16, 12), M.std(0xe8e4d8)); ceil.position.y = 4.5; ceil.rotation.x = PI / 2; lab.add(ceil);
  // hanging bell lamps
  for (const [x, z] of [[-2.4, -0.2], [0, -0.4], [2.4, -0.2], [0, 2.2]]) {
    box(0.015, 1.3, 0.015, MAT.dark, x, 3.85, z, lab);
    const sh = cyl(0.08, 0.3, 0.2, M.std(0x2a4a3a, { roughness: 0.5, metalness: 0.4, side: THREE.DoubleSide }), x, 3.15, z, lab, 20);
    const bulb = mesh(new THREE.SphereGeometry(0.07, 12, 8), M.std(0xfff4d8, { emissive: 0xfff4d8, emissiveIntensity: 2.0 })); bulb.position.set(x, 3.03, z); lab.add(bulb);
    const gl = glowSprite(0xfff0c8, 1.0, TEX.glowWhite, lab); gl.position.set(x, 3.0, z); gl.material.opacity = 0.45;
  }
  // windows
  for (const x of [-4.0, 3.8]) { const wnd = makeBoard(1.5, 1.4, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#a8c8e8"); gr.addColorStop(1, "#e8eef0"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#6a7a6a"; g.fillRect(0, h * 0.75, w, h * 0.25); g.fillStyle = "#ffffff"; g.fillRect(w / 2 - 6, 0, 12, h); g.fillRect(0, h / 2 - 6, w, 12); }, { frame: true, frameMat: M.std(0xe8e4d8), glow: 0.9, parent: lab }); wnd.position.set(x, 2.35, -2.96); }
  // the chalkboard
  const cb = makeBoard(1.9, 1.0, (g, w, h) => { g.fillStyle = "#1e3a2e"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(255,255,255,0.85)"; g.fillStyle = "rgba(255,255,255,0.88)"; g.lineWidth = 6; g.font = `700 ${h * 0.14}px Fredoka, sans-serif`; g.fillText("F    F", w * 0.12, h * 0.25); g.fillText("C = C", w * 0.1, h * 0.5); g.fillText("F    F", w * 0.12, h * 0.75); g.fillText("TFE  →  ?", w * 0.55, h * 0.5); g.beginPath(); g.moveTo(w * 0.16, h * 0.3); g.lineTo(w * 0.16, h * 0.4); g.moveTo(w * 0.34, h * 0.3); g.lineTo(w * 0.34, h * 0.4); g.moveTo(w * 0.16, h * 0.56); g.lineTo(w * 0.16, h * 0.66); g.moveTo(w * 0.34, h * 0.56); g.lineTo(w * 0.34, h * 0.66); g.stroke(); }, { frame: true, glow: 0.35, parent: lab }); cb.position.set(-1.9, 2.25, -2.95);
  // DANGER sign + red alarm beacon
  const ds = makeBoard(1.25, 0.8, (g, w, h) => { g.fillStyle = "#ffd23f"; g.fillRect(0, 0, w, h); for (let k = -4; k < 14; k++) { g.fillStyle = "#14110f"; g.beginPath(); g.moveTo(k * 40, 0); g.lineTo(k * 40 + 20, 0); g.lineTo(k * 40 - 20, 40); g.lineTo(k * 40 - 40, 40); g.fill(); g.beginPath(); g.moveTo(k * 40, h - 40); g.lineTo(k * 40 + 20, h - 40); g.lineTo(k * 40 - 20, h); g.lineTo(k * 40 - 40, h); g.fill(); } signText(g, "DANGER", w / 2, h * 0.42, h * 0.24, "#c81a1a", null); signText(g, "EXPLOSIVE GAS", w / 2, h * 0.66, h * 0.15, "#14110f", null); }, { frame: false, glow: 0.6, parent: lab }); ds.position.set(1.35, 2.3, -2.95);
  box(0.24, 0.06, 0.16, MAT.dark, ALARM.x, ALARM.y - 0.12, ALARM.z + 0.04, lab);
  alarmLamp = mesh(new THREE.SphereGeometry(0.11, 16, 10, 0, PI * 2, 0, PI / 2), M.std(0xff2020, { emissive: 0xff1010, emissiveIntensity: 1.5, transparent: true, opacity: 0.9 })); alarmLamp.position.set(ALARM.x, ALARM.y - 0.09, ALARM.z + 0.04); lab.add(alarmLamp);
  alarmGlow = glowSprite(0xff2a1a, 1.6, TEX.glowWhite, lab); alarmGlow.position.copy(ALARM).add(V(0, 0, 0.15));
  const ttl = makeBoard(1.3, 0.38, (g, w, h) => { g.fillStyle = "#14213d"; g.fillRect(0, 0, w, h); signText(g, "CHEMISTRY LAB · 1938", w / 2, h / 2 + 4, h * 0.42, "#ffd23f", null); }, { frame: false, glow: 0.7, parent: lab }); ttl.position.set(-4.0, 3.4, -2.95);
  // wall shelves of bottles
  const r = mulberry(11);
  for (const [sx, sy] of [[-4.0, 1.35], [3.8, 1.35]]) { box(1.6, 0.04, 0.3, MAT.wood, sx, sy, -2.84, lab); for (let k = 0; k < 7; k++) { const c = [0x8a3a1a, 0x3a6a8a, 0xd8d0b0, 0x5a8a3a, 0x6a3a7a][Math.floor(r() * 5)]; cyl(0.05, 0.05, 0.16 + r() * 0.1, M.std(c, { roughness: 0.2 }), sx - 0.7 + k * 0.23, sy + 0.1, -2.82, lab, 12); } }
  // side benches with glassware
  for (const [x, z, ry] of [[-3.6, -1.8, 0], [3.6, -1.8, 0]]) {
    const bt = box(2.2, 0.06, 0.8, MAT.bench, x, 0.92, z, lab); withOutline(bt, 0.006); const bb = box(2.1, 0.88, 0.7, MAT.wood, x, 0.45, z, lab);
    makeFlask(lab, 0x3ad8a8, x - 0.6, 0.95, z, 1.2); makeFlask(lab, 0xe86a3a, x - 0.2, 0.95, z + 0.1, 1.0); makeBeaker(lab, 0x6a8ae8, x + 0.3, 0.95, z, 1.1); makeBeaker(lab, 0xe8d83a, x + 0.7, 0.95, z + 0.15, 0.9);
    const stand = box(0.02, 0.6, 0.02, MAT.metal, x + 0.95, 1.25, z - 0.2, lab); const ringS = mesh(new THREE.TorusGeometry(0.07, 0.008, 6, 16), MAT.metal); ringS.rotation.x = PI / 2; ringS.position.set(x + 0.88, 1.35, z - 0.2); lab.add(ringS);
  }
}
// the hero's bench (centre), the vise and the tank
{
  const top = box(3.0, 0.07, 0.9, MAT.bench, 0, 0.92, 0, lab); withOutline(top, 0.007);
  const base = box(2.9, 0.86, 0.8, MAT.wood, 0, 0.44, 0, lab); withOutline(base, 0.006);
  for (let k = 0; k < 3; k++) box(0.9, 0.02, 0.01, MAT.dark, -0.95 + k * 0.95, 0.65, 0.405, lab);
  makeFlask(lab, 0xe84a8a, 1.15, 0.955, 0.1, 1.0); makeBeaker(lab, 0x3ad8e8, -1.2, 0.955, 0.15, 1.0); makeFlask(lab, 0x8ae83a, -0.95, 0.955, -0.2, 0.8);
}
const vise = new THREE.Group(); lab.add(vise);
for (const s of [-1, 1]) { const j = box(0.12, 0.2, 0.28, M.std(0x3a4a8a, { roughness: 0.4, metalness: 0.4 }), s * 0.42, 1.05, -0.15, vise); withOutline(j, 0.004); }
const tank = makeTank(lab);
const subBtn = new THREE.Group(); subBtn.position.set(-0.62, 0.955, 0.12); lab.add(subBtn);
{ const b = cyl(0.17, 0.19, 0.08, MAT.dark, 0, 0.04, 0, subBtn, 24); withOutline(b, 0.005); }
const subDome = mesh(new THREE.SphereGeometry(0.13, 24, 12, 0, PI * 2, 0, PI / 2), M.std(0xe82020, { roughness: 0.25, emissive: 0xff1010, emissiveIntensity: 0.35 })); subDome.position.y = 0.08; subBtn.add(subDome);
const subLabel = makeBoard(0.5, 0.14, (g, w, h) => { g.fillStyle = "#e82020"; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 30); g.fill(); signText(g, "SUBSCRIBE", w / 2, h / 2 + 3, h * 0.6, "#ffffff", null); }, { frame: false, glow: 0.8, parent: subBtn, transparent: true }); subLabel.position.set(0, 0.04, 0.2); subLabel.rotation.x = -0.35;
const subSign = makeBoard(2.2, 0.62, (g, w, h) => { g.fillStyle = "#e82020"; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 60); g.fill(); g.lineWidth = 12; g.strokeStyle = "#ffffff"; g.stroke(); signText(g, "SUBSCRIBED! 🔔", w / 2, h / 2 + 6, h * 0.46, "#ffffff", null); }, { frame: false, glow: 0.9, parent: lab, transparent: true }); subSign.visible = false;
const subFx = makePuffs(18, TEX.glowWhite, 0xffd23f, THREE.AdditiveBlending); adopt(subFx, lab);
const saw = makeSaw(lab);
const powderPile = mesh(new THREE.SphereGeometry(0.16, 20, 10, 0, PI * 2, 0, PI / 2), MAT.powder); powderPile.scale.set(1.4, 0.45, 1.0); lab.add(powderPile);
const handPowder = mesh(new THREE.SphereGeometry(0.06, 12, 8), MAT.powder); lab.add(handPowder);
const sparks = makePuffs(18, TEX.glowWhite, 0xffb040, THREE.AdditiveBlending); adopt(sparks, lab);
const puff = makePuffs(16, TEX.smoke, 0xffffff); adopt(puff, lab);
const squirt = makePuffs(14, TEX.smoke, 0xffffff); adopt(squirt, lab);
const popcorn = makePuffs(18, TEX.glowWhite, 0xfff0c0); adopt(popcorn, lab);
const glints = makePuffs(10, TEX.glowWhite, 0xffffff, THREE.AdditiveBlending); adopt(glints, lab);
// the platform scale (left)
const SCALE = V(-2.2, 0, -0.35);
const scaleG = new THREE.Group(); scaleG.position.copy(SCALE); lab.add(scaleG);
{ const pf = box(0.62, 0.1, 0.62, MAT.metal, 0, 0.05, 0, scaleG); withOutline(pf, 0.005); const col = box(0.08, 1.45, 0.08, M.std(0x2a4a3a, { roughness: 0.4 }), 0.45, 0.75, -0.22, scaleG); }
const dial = makeBoard(0.52, 0.52, drawDial, { frame: false, glow: 0.65, parent: scaleG, state: "0", transparent: true }); dial.position.set(0.45, 1.62, -0.18);
// the rival's corner (right): chair, crate, popcorn, his sign
const RIV = V(3.7, 0, 1.25), RIV_RY = facing(V(3.7, 0, 1.25), V(0, 0, -0.4));
{
  const ch = new THREE.Group(); ch.position.copy(RIV); ch.rotation.y = RIV_RY; lab.add(ch);
  const seat = box(0.55, 0.06, 0.5, MAT.wood, 0, 0.45, -0.05, ch); withOutline(seat, 0.004);
  const back = box(0.55, 0.6, 0.05, MAT.wood, 0, 0.78, -0.3, ch); back.rotation.x = -0.25; withOutline(back, 0.004);
  for (const [dx, dz] of [[-0.24, -0.26], [0.24, -0.26], [-0.24, 0.16], [0.24, 0.16]]) box(0.04, 0.45, 0.04, MAT.wood, dx, 0.22, dz, ch);
  const crate = box(0.5, 0.36, 0.4, MAT.wood, 0, 0.18, 0.85, ch); withOutline(crate, 0.004);
  const post = box(0.04, 2.4, 0.04, MAT.wood, 0.45, 1.2, -0.45, ch);
}
const rivalSign = makeBoard(1.5, 0.62, (g, w, h) => { g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#c81a1a"; g.lineWidth = 10; g.strokeRect(12, 12, w - 24, h - 24); signText(g, "GAS DOESN'T", w / 2, h * 0.38, h * 0.24, "#c81a1a", null); signText(g, "HIDE, ROY.", w / 2, h * 0.72, h * 0.26, "#14213d", null); }, { frame: true, glow: 0.55, parent: lab });
{ const p = RIV.clone().add(V(Math.sin(RIV_RY) * -0.45 + Math.cos(RIV_RY) * 0.45, 2.35, Math.cos(RIV_RY) * -0.45 - Math.sin(RIV_RY) * 0.45)); rivalSign.position.copy(p); rivalSign.rotation.y = RIV_RY; }
const bucket = makeBucket(lab);
// people
const HERO = V(0, 0, -0.72);
const heroOpt = { shirt: 0xf4f4f0, collar: true, tie: 0x2a5a8a, buttons: 0x8a8a8a, hat: "hair", hatColor: 0x2a1a10, shoes: 0x2a1a10, faceBase: { browCol: "#2a1a10", browW: 13 } };
const hero = own(makeStick(heroOpt), lab);
const asst = own(makeStick({ shirt: 0xf4f4f0, collar: true, bowtie: 0xc82a2a, buttons: 0x8a8a8a, hat: "hair", hatColor: 0xc8622a, shoes: 0x3a2a1a, faceBase: { browCol: "#a84a1a", browW: 12 } }), lab); glasses(asst);
const rival = own(makeStick({ shirt: 0xe8e0d0, vest: 0x6a4a2a, collar: true, tie: 0x2a1a1a, hat: "hair", hatColor: 0x14110f, shoes: 0x14110f, faceBase: { browCol: "#14110f", browW: 15, mustache: true } }), lab);
const crowdSpots = [V(-1.45, 0, 0.85), V(-2.05, 0, -0.3), V(1.55, 0, 0.9), V(2.05, 0, -0.3)];
const crowd = [[0xd8a83a, 0x5a3a1e], [0x3a8ab8, 0x1a1a1a], [0x8a5aa8, 0xb8b8b8], [0x5aa86a, 0x7a4a2a]].map(([tie, hair]) => own(makeStick({ shirt: 0xf4f4f0, collar: true, tie, buttons: 0x8a8a8a, hat: "hair", hatColor: hair, faceBase: { browCol: "#2a1a10", browW: 12 } }), lab));
const ASST = V(-0.62, 0, -0.78);

function labBase(t, o = {}) {
  asst.root.visible = false; rival.root.visible = false; crowd.forEach((c) => (c.root.visible = false)); hero.root.visible = false;
  [sparks, puff, squirt, popcorn, glints, subFx].forEach(hide); powderPile.visible = false; handPowder.visible = false; subBtn.visible = false; subSign.visible = false; subDome.position.y = 0.08; alarmLamp.material.color.set(0xff2020); alarmLamp.material.emissive.set(0xff1010); alarmGlow.material.color.set(0xff2a1a);
  // tank on the bench (present) or standing on the scale (flashback)
  tankSplit(tank, o.split || 0);
  if (o.morning) { tank.position.copy(SCALE).add(V(0, 0.1 + 0.68, 0)); tank.rotation.set(0, 0, 0); vise.visible = false; redrawBoard(dial, o.dial || "0"); }
  else { tank.position.set(0, 1.1, -0.15); tank.rotation.set(0, 0, PI / 2); vise.visible = true; redrawBoard(dial, "0"); }
  redrawBoard(tank.userData.gauge, o.gauge || "0.02:EMPTY:#c81a1a");
  saw.visible = false;
  const on = o.alarm ?? !o.morning; const pulse = 0.5 + 0.5 * Math.sin(t * 9);
  alarmGlow.visible = on; alarmGlow.material.opacity = on ? 0.35 + 0.6 * pulse : 0; alarmGlow.scale.setScalar(1.2 + pulse * 0.8);
  alarmLamp.material.emissiveIntensity = on ? 0.6 + 1.6 * pulse : 0.15;
  bucket.visible = true; rivalIdle(t); bucketAtRival(t);
}
// hero sawing: blade on the tank at x = 0, strokes along z
const SAW_TOP = 1.27;
function sawAt(t, depth, fast = true) {
  const s = 0.07 * Math.sin(t * (fast ? 16 : 11));
  saw.visible = true; saw.position.set(0, SAW_TOP - depth, -0.15 - 0.23 + s); saw.rotation.set(0, 0, 0);
  return s;
}
function heroSaw(t, f, depth = 0.02, o = {}) {
  const s = sawAt(t, depth, o.fast ?? true);
  const toL = (w) => hero.root.worldToLocal(w.clone());
  poseAt(hero, HERO, 0, {});
  const rh = toL(V(0.0, SAW_TOP - depth + 0.03, -0.15 - 0.23 + s)), lh = toL(V(-0.02, SAW_TOP - depth + 0.12, -0.15 + 0.2 + s));
  hero.pose(P({ rh: [rh.x + 0.03, rh.y, rh.z], lh: [lh.x - 0.03, lh.y, lh.z], lean: 0.3, nod: 0.25, rpole: [0.7, -0.4, -0.4], lpole: [-0.7, -0.2, -0.3] }));
  face(hero, t, 0.3, f);
  if (o.sparks !== false) { const tt = t - (t % 0.5); burst(sparks, t, tt, V(0, SAW_TOP - depth, -0.15), { life: 0.45, spread: 0.45, rise: 0.35, size: 0.05, op: 1, stagger: 0.4, gravity: 0.5 }); }
}
function crowdPanic(t, o = {}) {
  crowd.forEach((c, i) => {
    const p = crowdSpots[i]; const ry = facing(p, V(p.x * 0.35, 0, 1.6));
    const ph = Math.sin(t * 14 + i * 1.3);
    const pose = o.duck ? { hipY: 0.6, lean: 0.35, lh: [-0.22, 1.7, 0.3], rh: [0.22, 1.7, 0.3], lf: [-0.16, 0.04, 0.12], rf: [0.16, 0.04, -0.05] } : i % 2 ? { lh: [-0.2, 2.05 + 0.04 * ph, 0.1], rh: [0.2, 2.05 - 0.04 * ph, 0.1], lean: -0.1, lpole: [-1, 0, 0], rpole: [1, 0, 0] } : { lh: [-0.25, 1.45, 0.4 + 0.06 * ph], rh: [0.25, 1.45, 0.4 - 0.06 * ph], lean: 0.05 };
    poseAt(c, p.clone().add(V(0, 0, 0)), ry, pose);
    face(c, t, 0.2 + i * 0.37, o.peek ? { eyes: "wide", mouth: "o", brow: 1.0, sweat: i % 2 === 0 } : { eyes: i % 2 ? "wide" : "squint", mouth: Math.floor(t * 8 + i) % 2 ? "shout" : "teeth", brow: i % 2 ? 1.0 : -0.8, sweat: true });
  });
}
function asstGrab(t, shout) {
  poseAt(asst, ASST, 0.2, {});
  const chest = hero.root.localToWorld(V(0, 1.42, 0.17)); const toL = (w) => asst.root.worldToLocal(w.clone());
  const sh = shout ? 0.035 * Math.sin(t * 22) : 0; const lh = toL(chest.clone().add(V(-0.07, sh, 0))), rh = toL(chest.clone().add(V(0.07, sh, 0)));
  asst.pose(P({ lh: [lh.x, lh.y, lh.z], rh: [rh.x, rh.y, rh.z], lean: 0.08, turn: 0.3, twist: 0.15, lpole: [-0.6, -0.6, 0], rpole: [0.6, -0.6, 0] }));
  face(asst, t, 0.5, shout ? { eyes: "wide", mouth: Math.floor(t * 9) % 2 ? "shout" : "teeth", brow: -1.0, sweat: true } : { eyes: "wide", mouth: "teeth", brow: 1.0, sweat: true });
}
// rival lounging: seated, feet on the crate, munching
function rivalIdle(t, f = { eyes: "smug", mouth: "smirk", brow: 0.4 }, munch = true) {
  const ph = (t * 1.6) % 1, toMouth = munch && ph < 0.45 ? Math.sin(PI * ph / 0.45) : 0;
  poseAt(rival, RIV, RIV_RY, { hipY: 0.5, lean: -0.28, lf: [-0.12, 0.42, 0.82], rf: [0.14, 0.4, 0.86], kpoleL: [0, 1, 0.4], kpoleR: [0, 1, 0.4], lh: [-0.12, 1.02, 0.32], rh: [lerp(0.28, 0.06, toMouth), lerp(1.02, 1.62, toMouth), lerp(0.2, 0.32, toMouth)] });
  face(rival, t, 0.6, toMouth > 0.6 ? Object.assign({}, f, { mouth: "o" }) : munch && ph > 0.5 && ph < 0.9 ? Object.assign({}, f, { mouth: Math.floor(t * 10) % 2 ? "talkA" : "smirk" }) : f);
}
function bucketAtRival() { bucket.position.copy(rival.handWorld("l")).add(V(0, -0.12, 0)); bucket.rotation.set(0, 0, 0); }

// ================================================================== 2. the molecule (-300,0,0)
const MP = V(-300, 0, 0);
const molG = new THREE.Group(); molG.position.copy(MP); scene.add(molG);
const MW = (x, y, z) => MP.clone().add(V(x, y, z));
const chain = new THREE.Group(); chain.position.set(0, 2.0, 0); molG.add(chain);
const carbons = [], fluors = [], bonds = [], fbonds = [];
function bondMesh(a, b, r, mat, parent) { const d = b.clone().sub(a); const m = mesh(new THREE.CylinderGeometry(r, r, d.length(), 10), mat); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); parent.add(m); return m; }
{
  const N = 9, pts = [];
  for (let i = 0; i < N; i++) pts.push(V(-2.0 + i * 0.5, i % 2 ? 0.17 : -0.17, 0));
  pts.forEach((p, i) => {
    const c = mesh(new THREE.SphereGeometry(0.2, 24, 16), MAT.carbon); c.position.copy(p); chain.add(c); withOutline(c, 0.008); carbons.push(c);
    if (i) bonds.push(bondMesh(pts[i - 1], p, 0.05, MAT.bond, chain));
    const up = i % 2 ? 1 : -1;
    for (const s of [-1, 1]) { const fp = p.clone().add(V(0, up * 0.3, s * 0.34)); const f = mesh(new THREE.SphereGeometry(0.21, 24, 16), MAT.fluor); f.position.copy(fp); chain.add(f); withOutline(f, 0.008); fluors.push(f); fbonds.push(bondMesh(p, fp, 0.04, MAT.bond, chain)); }
  });
}
const molHalo = glowSprite(0x6a9aff, 7, TEX.glowWhite, molG); molHalo.position.set(0, 2.0, -1.5); molHalo.material.opacity = 0.35;
const claw = new THREE.Group(); molG.add(claw);
{ const cm = M.std(0xb8c0c8, { roughness: 0.3, metalness: 0.8 }); cyl(0.05, 0.05, 2.4, cm, 0, 1.3, 0, claw, 12); const hub = mesh(new THREE.SphereGeometry(0.12, 16, 10), cm); claw.add(hub);
  for (const s of [-1, 1]) { const pr = new THREE.Group(); pr.position.set(s * 0.06, 0, 0); claw.add(pr); const b1 = box(0.05, 0.4, 0.08, cm, s * 0.05, -0.2, 0, pr); const b2 = box(0.05, 0.16, 0.08, cm, -s * 0.03, -0.42, 0, pr); b2.rotation.z = s * 0.7; claw.userData[s > 0 ? "R" : "L"] = pr; } }
const tagChain = pill("CARBON CHAIN", 1.7, molG, "#ffffff", "#14213d", 0.42);
const tagArmor = pill("FLUORINE ARMOR", 1.9, molG, "#9ae86a", "#14213d", 0.42);
const title = makeBoard(2.8, 1.15, (g, w, h) => { g.fillStyle = "#ffd23f"; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 60); g.fill(); g.lineWidth = 14; g.strokeStyle = "#14213d"; g.stroke(); signText(g, "TEFLON", w / 2, h * 0.5, h * 0.44, "#e82a2a", "#14213d"); signText(g, "1938", w / 2, h * 0.84, h * 0.13, "#14213d", null); }, { frame: false, glow: 0.8, parent: molG, transparent: true });
const confetti = makePuffs(22, TEX.glowWhite, 0xffd23f, THREE.AdditiveBlending); adopt(confetti, molG);
const slipFx = makePuffs(10, TEX.glowWhite, 0xc8ffb0, THREE.AdditiveBlending); adopt(slipFx, molG);
function molBase(t) {
  chain.position.set(0, 2.0, 0); chain.rotation.set(0.25, 0.4 * Math.sin(t * 0.7), 0.05 * Math.sin(t)); claw.visible = false; title.visible = false; tagChain.visible = false; tagArmor.visible = false; hide(confetti); hide(slipFx);
}
function chainBuild(t, tC, tF) {
  carbons.forEach((c, i) => { const p = popIn(t, tC + i * 0.07, 0.25); c.visible = p > 0.01; c.scale.setScalar(Math.max(0.01, p)); });
  bonds.forEach((b, i) => { b.visible = t > tC + (i + 1) * 0.07 + 0.1; });
  fluors.forEach((f, i) => { const p = popIn(t, tF + (i >> 1) * 0.06, 0.25); f.visible = p > 0.01; f.scale.setScalar(Math.max(0.01, p)); fbonds[i].visible = p > 0.5; });
}

// ================================================================== 3. the kitchen (300,0,0)
const KP = V(300, 0, 0);
const kit = new THREE.Group(); kit.position.copy(KP); scene.add(kit);
const KW = (x, y, z) => KP.clone().add(V(x, y, z));
let panG, egg, crust, plate, eggPlate;
{
  const fl = mesh(new THREE.PlaneGeometry(12, 10), new THREE.MeshStandardMaterial({ map: T.check, roughness: 0.5 }), false, true); fl.rotation.x = -PI / 2; kit.add(fl);
  const wm = M.std(0xf2e2a8, { roughness: 0.9 });
  const back = mesh(new THREE.PlaneGeometry(12, 6), wm); back.position.set(0, 3, -2.0); kit.add(back);
  for (const s of [-1, 1]) { const sd = mesh(new THREE.PlaneGeometry(10, 6), wm); sd.position.set(s * 3.6, 3, 0); sd.rotation.y = -s * PI / 2; kit.add(sd); }
  const cabM = M.std(0x8ad8c0, { roughness: 0.55 });
  for (const x of [-1.9, 1.4, 2.6]) { const cb = box(1.1, 0.9, 0.62, cabM, x, 0.45, -1.65, kit); withOutline(cb, 0.006); box(1.15, 0.05, 0.66, M.std(0xf4f0e8, { roughness: 0.35 }), x, 0.92, -1.65, kit); box(0.3, 0.025, 0.02, MAT.metal, x, 0.75, -1.33, kit); }
  for (const x of [-1.9, 1.9]) { const uc = box(1.5, 0.7, 0.4, cabM, x, 2.35, -1.8, kit); withOutline(uc, 0.006); }
  // the stove
  const st = box(1.0, 0.9, 0.66, M.std(0xf4f2ee, { roughness: 0.3 }), -0.25, 0.45, -1.62, kit); withOutline(st, 0.007);
  box(0.8, 0.45, 0.02, M.std(0x2a2a2a, { roughness: 0.2 }), -0.25, 0.42, -1.28, kit);
  for (const [dx, dz] of [[-0.22, -0.12], [0.22, -0.12], [-0.22, 0.14], [0.22, 0.14]]) cyl(0.1, 0.1, 0.02, MAT.dark, -0.25 + dx, 0.91, -1.62 + dz, kit, 18);
  box(1.0, 0.25, 0.06, M.std(0xf4f2ee, { roughness: 0.3 }), -0.25, 1.02, -1.96, kit);
  // window with curtains
  const wnd = makeBoard(1.3, 1.0, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#9ac8f0"); gr.addColorStop(1, "#e8f4f8"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#7ab86a"; g.fillRect(0, h * 0.72, w, h * 0.28); g.fillStyle = "#ffffff"; g.fillRect(w / 2 - 6, 0, 12, h); }, { frame: true, frameMat: M.std(0xffffff), glow: 0.9, parent: kit }); wnd.position.set(1.6, 1.85, -1.97);
  for (const s of [-1, 1]) { const cu = box(0.35, 1.15, 0.03, M.std(0xe86a6a, { roughness: 0.9 }), 1.6 + s * 0.72, 1.85, -1.92, kit); }
  // pan, egg, crust, plate
  panG = new THREE.Group(); kit.add(panG);
  const pan = cyl(0.19, 0.16, 0.045, M.std(0x1c1c20, { roughness: 0.25, metalness: 0.4 }), 0, 0.022, 0, panG, 28); withOutline(pan, 0.004);
  const handle = box(0.3, 0.03, 0.05, M.std(0x2a1a10, { roughness: 0.6 }), 0.33, 0.04, 0, panG); withOutline(handle, 0.003);
  crust = new THREE.Group(); panG.add(crust);
  { const cr = cyl(0.15, 0.15, 0.008, M.std(0x6a3a14, { roughness: 0.9 }), 0, 0.048, 0, crust, 24); const rr = mulberry(9); for (let k = 0; k < 9; k++) { const sp = cyl(0.018, 0.018, 0.01, M.std(0x1a0e06), (rr() - 0.5) * 0.22, 0.052, (rr() - 0.5) * 0.22, crust, 8); } }
  egg = new THREE.Group(); panG.add(egg);
  { const wh = mesh(new THREE.CircleGeometry(0.1, 20), M.std(0xfbfaf4, { roughness: 0.35 })); wh.rotation.x = -PI / 2; wh.scale.set(1.15, 1, 1); egg.add(wh); const yk = mesh(new THREE.SphereGeometry(0.04, 16, 10, 0, PI * 2, 0, PI / 2), M.std(0xffb21a, { roughness: 0.2 })); yk.position.set(0.01, 0, 0.005); egg.add(yk); }
  plate = cyl(0.17, 0.13, 0.025, MAT.white, 0.15, 0.93, -1.5, kit, 28); withOutline(plate, 0.004);
}
const sizzle = makePuffs(10, TEX.smoke, 0xffffff); adopt(sizzle, kit);
const jar = new THREE.Group(); kit.add(jar); { cyl(0.06, 0.06, 0.16, MAT.glass, 0, 0.08, 0, jar, 14); cyl(0.056, 0.056, 0.11, MAT.powder, 0, 0.06, 0, jar, 14); cyl(0.064, 0.064, 0.03, MAT.red, 0, 0.17, 0, jar, 14); }
const spatula = new THREE.Group(); kit.add(spatula); { box(0.08, 0.005, 0.1, MAT.metal, 0, 0, 0.05, spatula); box(0.02, 0.02, 0.28, M.std(0x2a1a10), 0, 0.01, -0.13, spatula); }
const wife = own(makeStick({ shirt: 0xe87a9a, dress: 0xe87a9a, apron: 0xffffff, hat: "hair", hatColor: 0x6a3a1a, shoes: 0x8a1a2a, faceBase: { browCol: "#5a2a10", browW: 11 } }), kit);
const marc = own(makeStick({ shirt: 0x2a3a6a, hat: "hair", hatColor: 0x2a1a10, shoes: 0x1a1a1a, belt: 0x5a3a1a, faceBase: { browCol: "#2a1a10", browW: 13, mustache: true } }), kit); beret(marc, 0x1a1a1e);
const yearsTag = pill("YEARS LATER · FRANCE", 2.6, kit, "#ffffff", "#14213d", 0.4);
const WIFE = V(-1.15, 0, -1.08), MARC = V(1.1, 0, 0.15);
function kitBase(t) { wife.root.visible = false; marc.root.visible = false; jar.visible = false; spatula.visible = false; yearsTag.visible = false; hide(sizzle); panG.position.set(-0.47, 0.93, -1.48); panG.rotation.set(0, 0, 0); egg.position.set(0, 0.052, 0); egg.rotation.set(0, 0, 0); egg.visible = true; crust.visible = false; }

// big planes (walls, ceilings, floors) never cast shadows, or the ceiling would black out the sun
for (const g of [lab, kit]) g.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.type === "PlaneGeometry") o.castShadow = false; });

// ================================================================== story times
const CUT = (n) => LS(n) - 0.1;
const C = (tt) => tt - 0.1;
const tExplosive = wt("explosive", 1), tIn1 = wt("in", 1), tWith1 = wt("with", 1), tStop = wt("stop", 1), tOpen1 = wt("open", 1);
const tGrabbed2 = wt("grabbed", 2), tYoure = wt("you're", 2), tEmpty2 = wt("empty", 2);
const tThen3 = wt("then", 3), tHeavy = wt("heavy", 3);
const tValve = wt("valve", 4), tNothing = wt("nothing", 4);
const tHiss = wt("hiss", 5), tSmell = wt("smell", 5), tEmpty5 = wt("empty", 5);
const tScale = wt("scale", 6), tSwore = wt("swore", 6), tInside = wt("inside", 6);
const tRival7 = wt("rival", 7), tPopcorn = wt("popcorn", 7), tSign = wt("sign", 7), tGas7 = wt("gas", 7);
const tBroken = wt("broken", 8);
const tHacksaw = wt("hacksaw", 9), tSparks = wt("sparks", 9);
const tBlade = wt("blade", 10), tSplit = wt("split", 10), tThrough10 = wt("through", 10);
const tWhite = wt("white", 11), tPowder = wt("powder", 11);
const tRival12 = wt("rival", 12), tGrabs12 = wt("grabs", 12), tLaugh = wt("laugh", 12), tShoots = wt("shoots", 12), tDown = wt("down", 12), tGoes = wt("goes", 12);
const tChains = wt("chains", 13), tWrapped = wt("wrapped", 13), tArmor = wt("armor", 13), tGrip = wt("grip", 13);
const tTeflon = wt("teflon", 14);
const tYears = wt("years", 15), tWife = wt("wife", 15), tPut = wt("put", 15), tPan = wt("pan", 15);
const tEgg = wt("egg", 16), tSlides = wt("slides", 16), tFree = wt("free", 16), tAll16 = wt("all", 16), tTank16 = wt("tank", 16);

// ================================================================== shots: line 1 (cold open)
const tg = (x, y, z) => V(x, y, z);
// 1a: the hacksaw biting into the tank, sparks, his gritted face above
const rig1a = makeRig([{ t: -0.1, c: FR(tg(0, 1.55, -0.4), 3.1, 32, 10, 44) }, { t: C(tExplosive), c: FR(tg(0, 1.55, -0.4), 2.75, 26, 10, 44) }]);
function setup1a(t) { labBase(t); heroSaw(t, { eyes: "squint", mouth: "tongue", brow: -0.9, sweat: true, look: { x: 0, y: -0.7 } }, 0.02, { t0: -0.2 }); return { ...zoomIn(rig1a(t), t, -0.1, 0.22, 0.3), mood: "alarm", center: V(0, 0, 0), shadow: 3, focus: 1.7 }; }
// 1b: DANGER · EXPLOSIVE GAS sign + the red alarm (whip)
const rig1b = makeRig([{ t: C(tExplosive), c: FR(tg(0.65, 2.45, -2.95), 2.5, 22, -6, 46) }, { t: C(tIn1), c: FR(tg(0.65, 2.45, -2.95), 2.2, 18, -6, 46) }]);
function setup1b(t) { labBase(t); heroSaw(t, { eyes: "squint", mouth: "teeth", brow: -0.9 }, 0.02, { sparks: false }); return { ...whip(rig1b(t), t, C(tExplosive), 0.5, 0.22), mood: "alarm", center: V(0, 0, -2), shadow: 4 }; }
// 1c: the packed lab — crane down over everyone to him at the bench
const rig1c = makeRig([{ t: C(tIn1), c: cam(V(0.6, 4.6, 8.0), V(0, 1.3, -0.3), 52) }, { t: C(tWith1), c: cam(V(0.4, 3.8, 6.8), V(0, 1.35, -0.3), 50) }]);
function setup1c(t) { labBase(t); heroSaw(t, { eyes: "squint", mouth: "tongue", brow: -0.9 }, 0.02, { t0: C(tIn1) }); crowdPanic(t); asst.root.visible = true; poseAt(asst, ASST.clone().add(V(-0.25, 0, 0.3)), facing(ASST, HERO), { lh: [-0.2, 2.0, 0.1], rh: [0.2, 2.0, 0.1], lpole: [-1, 0, 0], rpole: [1, 0, 0] }); face(asst, t, 0.5, { eyes: "wide", mouth: "shout", brow: 1.0, sweat: true }); return { ...rig1c(t), mood: "alarm", center: V(0, 0, 0), shadow: 7 }; }
// 1d: everyone screaming — two panicking colleagues close
const rig1d = makeRig([{ t: C(tWith1), c: FR(tg(-1.72, 1.75, 0.28), 4.0, 60, 4, 46) }, { t: C(tStop), c: FR(tg(-1.72, 1.75, 0.28), 3.5, 54, 4, 46) }]);
function setup1d(t) { labBase(t); heroSaw(t, { eyes: "squint", mouth: "tongue" }, 0.02, { t0: C(tWith1) }); crowdPanic(t); return { ...whip(rig1d(t), t, C(tWith1), -0.5, 0.22), mood: "alarm", center: V(2, 0, 0), shadow: 4 }; }
// 1e: back to him — still sawing; punch on "stop"
const rig1e = makeRig([{ t: C(tStop), c: FR(tg(0, 1.7, -0.55), 3.4, -14, 8, 44) }, { t: CUT(2) + 0.1, c: FR(tg(0, 1.7, -0.55), 3.0, -10, 8, 44) }]);
function setup1e(t) { labBase(t); heroSaw(t, { eyes: "squint", mouth: "tongue", brow: -1.0, sweat: true, look: { x: 0, y: -0.7 } }, 0.025, { t0: C(tStop) }); return { ...punch(rig1e(t), t, tStop - 0.04, 0.12, 0.1), mood: "alarm", center: V(0, 0, 0), shadow: 3 }; }

// ================================================================== shots: lines 2-3 (the collar grab, the cryptic answer)
const rig2a = makeRig([{ t: CUT(2) - 0.1, c: FR(tg(-0.3, 1.6, -0.7), 4.0, -18, 8, 44) }, { t: C(tYoure), c: FR(tg(-0.3, 1.62, -0.7), 3.5, -14, 8, 44) }]);
function setup2a(t) {
  labBase(t); const g = sstep(tGrabbed2 - 0.1, tGrabbed2 + 0.15, t);
  heroSaw(t, { eyes: "dot", mouth: "flat", look: { x: 0, y: -0.7 } }, 0.03, { t0: CUT(2) });
  if (g > 0.01) asstGrab(t, false); else { poseAt(asst, ASST.clone().add(V(-0.35, 0, 0.25)), PI / 2, { lh: [-0.25, 1.5, 0.35], rh: [0.25, 1.5, 0.35] }); face(asst, t, 0.5, { eyes: "wide", mouth: "teeth", brow: 1.0, sweat: true }); }
  return { ...punch(rig2a(t), t, tGrabbed2 - 0.04, 0.12, 0.1), mood: "alarm", center: V(0, 0, 0), shadow: 4 };
}
const asstHead = () => ASST.clone().add(V(0.02, 1.85, 0));
const rig2b = makeRig([{ t: C(tYoure), c: FR(asstHead().add(V(0, -0.1, 0)), 3.0, -8, 6, 42) }, { t: CUT(3) + 0.1, c: FR(asstHead().add(V(0, -0.1, 0)), 2.6, -6, 6, 42) }]);
function setup2b(t) { labBase(t); heroSaw(t, { eyes: "dot", mouth: "flat", look: { x: 0, y: -0.7 } }, 0.03, { sparks: false }); asstGrab(t, true); return { ...zoomIn(punch(rig2b(t), t, tEmpty2 - 0.04, 0.12, 0.1), t, C(tYoure), 0.14, 0.2), mood: "alarm", center: V(0, 0, 0), shadow: 3 }; }
const heroHead = () => HERO.clone().add(V(0, 1.78, 0.25));
const rig3a = makeRig([{ t: CUT(3) - 0.1, c: FR(heroHead().add(V(0, -0.1, 0)), 3.0, 12, 12, 42) }, { t: C(tThen3), c: FR(heroHead().add(V(0, -0.1, 0)), 2.7, 10, 12, 42) }]);
function setup3a(t) { labBase(t); heroSaw(t, { eyes: "dot", mouth: "flat", look: { x: 0, y: -0.8 } }, 0.035, { t0: CUT(3), fast: false }); asstGrab(t, false); return { ...rig3a(t), mood: "alarm", center: V(0, 0, 0), shadow: 3 }; }
// 3b: "Then why's it heavy?" — stops, pats the tank, deadpan smug look
const rig3b = makeRig([{ t: C(tThen3), c: FR(tg(0.1, 1.6, -0.45), 3.5, 28, 10, 44) }, { t: CUT(4) + 0.1, c: FR(tg(0.1, 1.6, -0.45), 3.1, 22, 10, 44) }]);
function setup3b(t) {
  labBase(t); sawAt(0, 0.035); saw.position.z = -0.3; poseAt(hero, HERO, 0, {});
  const pat = t > tHeavy - 0.1 ? Math.max(0, Math.sin((t - tHeavy + 0.1) * 18)) * 0.04 : 0;
  const rh = hero.root.worldToLocal(V(0.25, 1.28 + pat, -0.15));
  hero.pose(P({ rh: [rh.x, rh.y, rh.z], lh: [-0.3, 0.98, 0.1], lean: 0.12, rpole: [0.7, -0.4, -0.4] }));
  face(hero, t, 0.3, { eyes: "smug", mouth: "flat", brow: -0.4, look: { x: 0.5, y: 0 } });
  asst.root.visible = true; poseAt(asst, ASST.clone().add(V(-0.25, 0, 0.1)), PI / 2 + 0.3, { lh: [-0.25, 1.5, 0.35], rh: [0.25, 1.5, 0.35] }); face(asst, t, 0.5, { eyes: "big", mouth: "o", brow: 0.8 });
  return { ...punch(rig3b(t), t, tHeavy - 0.04, 0.1, 0.1), mood: "lab", center: V(0, 0, 0), shadow: 3 };
}

// ================================================================== shots: lines 4-6 (flashback: the valve, the scale)
const HERO_M = V(-2.86, 0, -0.3);
const VALVE_W = () => SCALE.clone().add(V(0, 0.1 + 0.68 + 0.52 + 0.32, 0));
function heroMorning(t, f, o = {}) {
  poseAt(hero, HERO_M, PI / 2 + (o.ry || 0), {});
  const vw = VALVE_W(); const toL = (w) => hero.root.worldToLocal(w.clone());
  const turn = o.turn ? Math.sin(t * 6) * 0.05 : 0;
  const rh = toL(vw.clone().add(V(-0.02, 0.02, 0.06 + turn))), lh = toL(vw.clone().add(V(-0.02, 0.02, -0.06 - turn)));
  const pose = o.hands === false ? { lh: [-0.3, 0.98, 0.1], rh: [0.3, 0.98, 0.1] } : { rh: [rh.x, rh.y, rh.z], lh: [lh.x, lh.y, lh.z], rpole: [0.6, -0.5, -0.3], lpole: [-0.6, -0.5, -0.3] };
  hero.pose(P(Object.assign(pose, { lean: o.lean ?? 0.12, nod: o.nod ?? 0, tilt: o.tilt ?? 0 }, o.extra || {})));
  face(hero, t, 0.3, f);
  tank.userData.wheel.rotation.z = o.turn ? t * 3 : 0;
}
const morningTag = pill("THAT MORNING", 1.9, lab, "#ffffff", "#14213d", 0.42);
const rig4a = makeRig([{ t: CUT(4) - 0.1, c: FR(VALVE_W().add(V(-0.3, 0.0, 0)), 3.1, 55, 6, 44) }, { t: C(tNothing), c: FR(VALVE_W().add(V(-0.3, 0.0, 0)), 2.7, 48, 6, 44) }]);
function setup4a(t) {
  labBase(t, { morning: true, dial: "0.82" }); heroMorning(t, { eyes: "happy", mouth: "smile", brow: 0.3 }, { turn: t > tValve - 0.4 });
  const c = rig4a(t); showPop(morningTag, t, CUT(4) + 0.05, 0.45); morningTag.position.copy(VALVE_W()).add(V(0.05, 0.9, 0.45)); morningTag.lookAt(c.pos);
  return { ...zoomIn(c, t, CUT(4), 0.15, 0.3), mood: "morning", center: SCALE, shadow: 3 };
}
// 4b: the nozzle — nothing. He leans in, puzzled
const rig4b = makeRig([{ t: C(tNothing), c: FR(VALVE_W().add(V(-0.2, 0.1, 0)), 2.1, 70, 4, 42) }, { t: CUT(5) + 0.1, c: FR(VALVE_W().add(V(-0.2, 0.1, 0)), 1.85, 64, 4, 42) }]);
function setup4b(t) { labBase(t, { morning: true, dial: "0.82" }); morningTag.visible = false; heroMorning(t, { eyes: "big", mouth: "flat", brow: 0.9, look: { x: 0.6, y: -0.2 } }, { lean: 0.2 }); return { ...punch(rig4b(t), t, tNothing - 0.04, 0.08, 0.1), mood: "morning", center: SCALE, shadow: 3 }; }
// 5a: ear to the nozzle (no hiss) / 5b: sniff (no smell) / 5c: the gauge needle on EMPTY
const rig5a = makeRig([{ t: CUT(5) - 0.1, c: FR(VALVE_W().add(V(-0.3, 0.15, 0)), 2.9, 30, 4, 44) }, { t: C(tSmell), c: FR(VALVE_W().add(V(-0.3, 0.15, 0)), 2.6, 26, 4, 44) }]);
function setup5a(t) { labBase(t, { morning: true, dial: "0.82" }); morningTag.visible = false; heroMorning(t, { eyes: "closed", mouth: "flat", brow: 0.6 }, { lean: 0.3, tilt: 0.45, extra: { hipX: 0.06 }, hands: false }); return { ...punch(rig5a(t), t, tHiss - 0.04, 0.08, 0.1), mood: "morning", center: SCALE, shadow: 3 }; }
const rig5b = makeRig([{ t: C(tSmell), c: FR(VALVE_W().add(V(-0.3, 0.2, 0)), 2.6, 80, 4, 44) }, { t: C(tEmpty5), c: FR(VALVE_W().add(V(-0.3, 0.2, 0)), 2.35, 74, 4, 44) }]);
function setup5b(t) { labBase(t, { morning: true, dial: "0.82" }); morningTag.visible = false; const sn = Math.floor(t * 7) % 2; heroMorning(t, { eyes: "squint", mouth: sn ? "o" : "flat", brow: 0.4 }, { lean: 0.38, nod: 0.15, hands: false }); return { ...whip(rig5b(t), t, C(tSmell), 0.4, 0.2), mood: "morning", center: SCALE, shadow: 3 }; }
const gaugeW = () => VALVE_W().add(V(0, -0.07, 0.05));
const rig5c = makeRig([{ t: C(tEmpty5), c: FR(gaugeW().add(V(0, -0.1, 0)), 0.85, 0, 2, 40) }, { t: CUT(6) + 0.1, c: FR(gaugeW().add(V(0, -0.1, 0)), 0.7, 0, 2, 40) }]);
function setup5c(t) { labBase(t, { morning: true, dial: "0.82", gauge: "0.0:EMPTY:#c81a1a" }); morningTag.visible = false; heroMorning(t, { eyes: "big", mouth: "flat" }, { hands: false }); return { ...punch(rig5c(t), t, tEmpty5 - 0.04, 0.15, 0.1), mood: "morning", center: SCALE, shadow: 3 }; }
// 6a: but the scale — needle swings up to HEAVY / 6b: he squints from the dial to the tank
const dialW = () => SCALE.clone().add(V(0.45, 1.62, -0.15));
const rig6a = makeRig([{ t: CUT(6) - 0.1, c: FR(dialW(), 1.6, 10, -4, 42) }, { t: C(tSwore), c: FR(dialW(), 1.35, 6, -4, 42) }]);
function setup6a(t) { const u = 0.1 + 0.78 * easeOut(clamp((t - tScale) / 0.45)) + 0.03 * Math.sin(t * 30) * Math.exp(-Math.max(0, t - tScale - 0.45) * 6); labBase(t, { morning: true, dial: u.toFixed(2) + (u > 0.75 ? ":FULL!:#c81a1a" : "") }); morningTag.visible = false; heroMorning(t, { eyes: "big", mouth: "o" }, { hands: false }); return { ...punch(rig6a(t), t, tScale - 0.04, 0.1, 0.1), mood: "morning", center: SCALE, shadow: 3 }; }
const rig6b = makeRig([{ t: C(tSwore), c: FR(HERO_M.clone().add(V(0.25, 1.75, 0)), 3.3, 62, 8, 44) }, { t: CUT(7) + 0.1, c: FR(HERO_M.clone().add(V(0.25, 1.75, 0)), 2.9, 56, 8, 44) }]);
function setup6b(t) { labBase(t, { morning: true, dial: "0.88:FULL!:#c81a1a" }); morningTag.visible = false; const look = t > tInside - 0.2 ? { x: 0.7, y: -0.3 } : { x: 0.5, y: 0.4 }; heroMorning(t, { eyes: "squint", mouth: "wavy", brow: -0.6, look }, { hands: false, lean: 0.05, extra: { rh: [0.1, 1.78, 0.32], lh: [-0.3, 0.98, 0.1] } }); return { ...punch(rig6b(t), t, tInside - 0.04, 0.08, 0.1), mood: "morning", center: SCALE, shadow: 3 }; }

// ================================================================== shots: lines 7-8 (the rival)
const rivHead = () => RIV.clone().add(V(0, 1.55, 0));
const rig7a = makeRig([{ t: CUT(7) - 0.1, c: cam(V(-0.6, 2.4, 4.6), V(1.0, 1.2, 0), 50) }, { t: C(tRival7), c: cam(V(0.4, 2.2, 4.8), V(3.4, 1.2, 1.0), 48) }]);
function setup7a(t) { labBase(t, { alarm: false }); heroSaw(t, { eyes: "squint", mouth: "tongue" }, 0.03, { sparks: false, fast: false }); saw.visible = true; return { ...rig7a(t), mood: "lab", center: V(1.5, 0, 0.5), shadow: 7 }; }
const rivAz = RIV_RY * 180 / PI;
const rig7b = makeRig([{ t: C(tRival7), c: FR(rivHead(), 3.5, rivAz - 18, 6, 44) }, { t: C(tSign), c: FR(rivHead(), 3.1, rivAz - 12, 6, 44) }]);
function setup7b(t) { labBase(t, { alarm: false }); rivalIdle(t, { eyes: "smug", mouth: "smirk", brow: 0.5 }); bucketAtRival(); if (t > tPopcorn - 0.1) burst(popcorn, t, tPopcorn - 0.1, rival.handWorld("r").add(V(0, 0.05, 0)), { life: 0.6, spread: 0.18, rise: 0.25, size: 0.05, op: 1, stagger: 0.5 }); return { ...punch(rig7b(t), t, tPopcorn - 0.04, 0.1, 0.1), mood: "lab", center: RIV, shadow: 3 }; }
const signW = () => rivalSign.position.clone();
const rig7c = makeRig([{ t: C(tSign), c: FR(signW(), 2.6, rivAz, 2, 44) }, { t: C(tGas7) + 0.5, c: FR(signW().add(V(0, -0.25, 0)), 2.6, rivAz - 6, 2, 46) }, { t: CUT(8) + 0.1, c: FR(rivHead().add(V(0, 0.35, 0)), 3.7, rivAz - 6, 4, 46) }]);
function setup7c(t) { labBase(t, { alarm: false }); rivalIdle(t, { eyes: "smug", mouth: t > tGas7 ? "grin" : "smirk", brow: 0.6 }); bucketAtRival(); return { ...punch(rig7c(t), t, tSign - 0.04, 0.08, 0.1), mood: "lab", center: RIV, shadow: 4 }; }
// 8: the narrator voices his smug thought — popcorn toss, the hero sawing far behind (foreshadowing)
const rig8 = makeRig([{ t: CUT(8) - 0.1, c: FR(rivHead(), 3.1, rivAz + 22, 4, 44) }, { t: CUT(9) + 0.1, c: FR(rivHead(), 2.7, rivAz + 16, 4, 44) }]);
function setup8(t) {
  labBase(t, { alarm: false }); heroSaw(t, { eyes: "squint", mouth: "tongue" }, 0.04, { sparks: false, fast: false }); hero.root.visible = true;
  rivalIdle(t, { eyes: t > tBroken - 0.1 ? "happy" : "smug", mouth: t > tBroken - 0.1 ? "grin" : "smirk", brow: 0.6, look: { x: -0.4, y: 0 } }); bucketAtRival();
  burst(popcorn, t, CUT(8) + 0.2, rival.handWorld("r").add(V(0, 0.08, 0)), { life: 0.9, spread: 0.12, rise: 0.5, size: 0.05, op: 1, stagger: 1.2, gravity: 0.6 });
  return { ...punch(rig8(t), t, tBroken - 0.04, 0.1, 0.1), mood: "lab", center: RIV, shadow: 4 };
}

// ================================================================== shots: lines 9-11 (the hacksaw, the split, the powder)
// 9a: he snatches the hacksaw off the bench
const rig9a = makeRig([{ t: CUT(9) - 0.1, c: FR(tg(0.4, 1.55, -0.5), 3.0, 34, 14, 44) }, { t: C(tSparks), c: FR(tg(0.3, 1.6, -0.5), 2.6, 28, 12, 44) }]);
function setup9a(t) {
  labBase(t); poseAt(hero, HERO, 0, {});
  const u = easeOut(clamp((t - (tHacksaw - 0.35)) / 0.35));
  const hw = V(lerp(0.55, 0.25, u), lerp(0.98, 1.62, u), lerp(0.0, -0.32, u));
  saw.visible = true; saw.position.copy(hw).add(V(0, -0.03, 0.02)); saw.rotation.set(lerp(0, -0.5, u), lerp(-PI / 2, 0, u), 0);
  const rh = hero.root.worldToLocal(hw.clone()); hero.pose(P({ rh: [rh.x, rh.y, rh.z], lh: [-0.3, 0.98, 0.1], lean: lerp(0.25, 0.05, u), rpole: [0.7, -0.4, -0.4] }));
  face(hero, t, 0.3, { eyes: u > 0.5 ? "squint" : "dot", mouth: u > 0.5 ? "teeth" : "flat", brow: -0.9 });
  return { ...punch(rig9a(t), t, tHacksaw - 0.04, 0.12, 0.1), mood: "lab", center: V(0, 0, 0), shadow: 3 };
}
// 9b: sawing — sparks fly, the colleagues duck behind him
const rig9b = makeRig([{ t: C(tSparks), c: FR(tg(0, 1.5, -0.4), 4.4, -26, 10, 46) }, { t: CUT(10) + 0.1, c: FR(tg(0, 1.5, -0.4), 3.9, -20, 10, 46) }]);
function setup9b(t) { labBase(t); heroSaw(t, { eyes: "squint", mouth: "teeth", brow: -1.0, sweat: true }, 0.05, { t0: C(tSparks) }); crowdPanic(t, { duck: true }); return { ...punch(rig9b(t), t, tSparks - 0.04, 0.1, 0.1), mood: "alarm", center: V(0, 0, 0), shadow: 4 }; }
// 10a: extreme close — the blade bites through
const cutW = V(0, SAW_TOP - 0.1, -0.15);
const rig10a = makeRig([{ t: CUT(10) - 0.1, c: FR(cutW.clone().add(V(0, 0.2, -0.15)), 1.8, 40, 14, 42) }, { t: C(tThrough10) + 0.3, c: FR(cutW.clone().add(V(0, 0.2, -0.15)), 1.5, 34, 14, 42) }]);
function setup10a(t) { const d = lerp(0.08, 0.2, sstep(CUT(10), tThrough10 + 0.2, t)); labBase(t); heroSaw(t, { eyes: "squint", mouth: "teeth", brow: -1.0, sweat: true }, d, { t0: CUT(10) }); return { ...punch(rig10a(t), t, tBlade - 0.04, 0.1, 0.1), mood: "alarm", center: V(0, 0, 0), shadow: 2, focus: 0.9 }; }
// 10b: the colleagues peek over the side bench — wide eyes
const rig10b = makeRig([{ t: C(tThrough10) + 0.3, c: FR(tg(-1.72, 1.7, 0.28), 3.9, 58, 4, 46) }, { t: C(tSplit), c: FR(tg(-1.72, 1.7, 0.28), 3.5, 52, 4, 46) }]);
function setup10b(t) { labBase(t); heroSaw(t, { eyes: "squint", mouth: "teeth" }, 0.2, { t0: CUT(10) }); crowdPanic(t, { peek: true }); return { ...rig10b(t), mood: "alarm", center: V(-1.5, 0, 0), shadow: 4 }; }
// 10c: the tank splits open — a puff of white
const rig10c = makeRig([{ t: C(tSplit), c: FR(tg(0, 1.45, -0.3), 3.2, 16, 12, 44) }, { t: CUT(11) + 0.1, c: FR(tg(0, 1.45, -0.3), 2.8, 12, 12, 44) }]);
function setup10c(t) {
  const sp = easeOut(clamp((t - tSplit) / 0.25)); labBase(t, { split: sp });
  if (t < tSplit) heroSaw(t, { eyes: "squint", mouth: "teeth", brow: -1.0 }, 0.22, { t0: CUT(10) }); else { poseAt(hero, HERO, 0, { lh: [-0.4, 1.7, 0.2], rh: [0.4, 1.7, 0.2], lean: -0.15, lpole: [-1, 0, 0], rpole: [1, 0, 0] }); face(hero, t, 0.3, { eyes: "wide", mouth: "o", brow: 1.0 }); saw.visible = true; saw.position.set(0.35, 0.96, 0.15); saw.rotation.set(0, -1.2, PI / 2); }
  burst(puff, t, tSplit, V(0, 1.15, -0.15), { life: 1.1, spread: 0.7, rise: 0.6, size: 0.45, op: 0.85, stagger: 0.15 });
  return { ...punch(rig10c(t), t, tSplit - 0.04, 0.15, 0.1), mood: "lab", center: V(0, 0, 0), shadow: 3 };
}
// 11a: he peers into the halves / 11b: close on the slippery white powder (glints)
function spilled(t) { powderPile.visible = true; powderPile.position.set(-0.05, 0.955, 0.12); }
const rig11a = makeRig([{ t: CUT(11) - 0.1, c: FR(heroHead().add(V(0, -0.2, 0)), 3.0, -16, 14, 42) }, { t: C(tWhite), c: FR(heroHead().add(V(0, -0.2, 0)), 2.7, -12, 14, 42) }]);
function setup11a(t) { labBase(t, { split: 1, alarm: false }); spilled(t); poseAt(hero, HERO, 0, { lean: 0.35, nod: 0.45, lh: [-0.25, 1.15, 0.5], rh: [0.25, 1.15, 0.5] }); face(hero, t, 0.3, { eyes: "big", mouth: "o", brow: 0.9, look: { x: 0, y: -0.8 } }); return { ...rig11a(t), mood: "lab", center: V(0, 0, 0), shadow: 3 }; }
const rig11b = makeRig([{ t: C(tWhite), c: FR(tg(0, 1.08, -0.05), 1.6, 8, 34, 40) }, { t: CUT(12) + 0.1, c: FR(tg(0, 1.08, -0.05), 1.3, 4, 34, 40) }]);
function setup11b(t) {
  labBase(t, { split: 1, alarm: false }); spilled(t);
  poseAt(hero, HERO, 0, {}); const fx = lerp(0.05, 0.3, sstep(tPowder - 0.2, tPowder + 0.5, t)); const fw = hero.root.worldToLocal(V(-0.05 + fx * 0.2, 1.0, 0.12 + fx * 0.3)); hero.pose(P({ rh: [fw.x, fw.y, fw.z], lean: 0.35, nod: 0.4 })); face(hero, t, 0.3, { eyes: "big", mouth: "o" });
  burst(glints, t, tWhite - 0.1, V(-0.05, 1.05, 0.05), { life: 0.6, spread: 0.25, rise: 0.12, size: 0.08, op: 1, stagger: 1.0 });
  return { ...punch(rig11b(t), t, tPowder - 0.04, 0.12, 0.1), mood: "lab", center: V(0, 0, 0), shadow: 2, focus: 1.1 };
}

// ================================================================== shots: line 12 (the rival's fall)
const RIV_GRAB = V(0.28, 0, 0.76), GRAB_RY = -PI / 2;
function rivalWalkIn(t, t0, t1) {
  const u = clamp((t - t0) / (t1 - t0)); const p = RIV.clone().lerp(RIV_GRAB, easeIO(u));
  const ry = u < 1 ? facing(RIV, RIV_GRAB) : GRAB_RY;
  const pose = u < 1 ? walkPose(t * 9, 1) : P({});
  return { p, ry, pose, u };
}
const rig12a = makeRig([{ t: CUT(12) - 0.1, c: cam(V(-1.0, 2.1, 4.2), V(0.9, 1.4, 0.5), 48) }, { t: C(tShoots), c: cam(V(-1.3, 2.0, 3.4), V(0.2, 1.45, 0.45), 46) }]);
function setup12a(t) {
  labBase(t, { split: 1, alarm: false }); spilled(t);
  poseAt(hero, HERO.clone().add(V(-0.35, 0, 0)), 0.3, { lh: [-0.3, 0.98, 0.1], rh: [0.3, 0.98, 0.1] }); face(hero, t, 0.3, { eyes: "dot", mouth: "flat", look: { x: 0.6, y: 0 } });
  const w = rivalWalkIn(t, CUT(12), tGrabs12 - 0.15);
  if (w.u < 1) { poseAt(rival, w.p, w.ry, w.pose); rival.pose(Object.assign(w.pose, { rh: [0.15, 1.1, 0.3] })); bucket.position.copy(rival.handWorld("r")).add(V(0, -0.12, 0)); face(rival, t, 0.6, { eyes: "smug", mouth: "smirk", brow: 0.6 }); }
  else {
    poseAt(rival, RIV_GRAB, GRAB_RY, {}); const tgt = rival.root.worldToLocal(V(-0.05, 1.02, 0.12)); const g = sstep(tGrabs12 - 0.15, tGrabs12 + 0.15, t);
    const up = sstep(tLaugh - 0.25, tLaugh + 0.05, t);
    rival.pose(P({ lh: [lerp(-0.3, tgt.x, g) * (1 - up) + up * -0.22, lerp(0.98, tgt.y, g) * (1 - up) + up * 1.62, lerp(0.1, tgt.z, g) * (1 - up) + up * 0.32], rh: [0.15, 1.1, 0.3], lean: lerp(0, 0.3, g) * (1 - up) - up * 0.12, side: lerp(0, 0.2, g) * (1 - up) }));
    bucket.position.copy(rival.handWorld("r")).add(V(0, -0.12, 0));
    face(rival, t, 0.6, t > tLaugh - 0.15 ? { eyes: "happy", mouth: Math.floor(t * 10) % 2 ? "grin" : "talkA", brow: 0.6 } : { eyes: "smug", mouth: "smirk", brow: 0.6 });
    if (g > 0.6) { handPowder.visible = true; handPowder.position.copy(rival.handWorld("l")).add(V(0, 0.04, 0)); }
  }
  return { ...punch(rig12a(t), t, tGrabs12 - 0.04, 0.08, 0.1), mood: "lab", center: V(0.5, 0, 0.5), shadow: 4 };
}
// 12b: close on his fist — the powder squirts out like soap
const rig12b = makeRig([{ t: C(tShoots), c: FR(RIV_GRAB.clone().add(V(-0.1, 1.7, -0.05)), 2.8, -64, 6, 42) }, { t: C(tDown), c: FR(RIV_GRAB.clone().add(V(-0.1, 1.7, -0.05)), 2.5, -58, 6, 42) }]);
function setup12b(t) {
  labBase(t, { split: 1, alarm: false }); spilled(t);
  poseAt(rival, RIV_GRAB, GRAB_RY, { lh: [-0.22, 1.62 + 0.03 * Math.sin(t * 25), 0.32], rh: [0.15, 1.1, 0.3], lean: -0.12 }); bucket.position.copy(rival.handWorld("r")).add(V(0, -0.12, 0));
  const sq = sstep(tShoots - 0.05, tShoots + 0.35, t);
  face(rival, t, 0.6, sq > 0.2 ? { eyes: "wide", mouth: "o", brow: 1.0, sweat: true } : { eyes: "happy", mouth: "grin", brow: 0.6 });
  handPowder.visible = sq < 0.9; handPowder.scale.setScalar(1 - sq); handPowder.position.copy(rival.handWorld("l")).add(V(0, 0.06 + sq * 0.3, 0));
  burst(squirt, t, tShoots - 0.05, rival.handWorld("l"), { life: 0.7, spread: 0.45, rise: 0.7, size: 0.16, op: 0.9, stagger: 0.25 });
  return { ...punch(rig12b(t), t, tShoots - 0.04, 0.1, 0.1), mood: "lab", center: V(0.5, 0, 0.5), shadow: 3 };
}
// 12c: down he goes — feet fly, popcorn everywhere / 12d: his dazed face on the floor, dusted white
function rivalFall(t, t0) {
  const u = clamp((t - t0) / 0.38), e = u * u;
  rival.root.visible = true; rival.root.position.copy(RIV_GRAB).add(V(-0.25 * e, 0.2 * Math.sin(PI * Math.min(1, u * 1.2)) * (1 - u) + 0.38 * e, 0)); rival.root.rotation.set(0, GRAB_RY, 0); rival.root.rotateX(-PI / 2 * e);
  rival.root.updateMatrixWorld(true);
  rival.pose(P({ lh: [-0.45, 1.6 + 0.3 * e, 0.2], rh: [0.45, 1.6 + 0.3 * e, 0.2], lf: [-0.15, 0.1 + 0.5 * (1 - e) * u, 0.4 * u], rf: [0.15, 0.15 + 0.6 * (1 - e) * u, 0.45 * u], lpole: [-1, 0, 0], rpole: [1, 0, 0] }));
  // the bucket flies off in an arc
  const b = clamp((t - t0) / 0.7); bucket.position.copy(RIV_GRAB).add(V(0.5 * b, 1.3 + 1.2 * b - 2.4 * b * b + 0.1, 0.55 * b)); bucket.position.y = Math.max(0.1, bucket.position.y); bucket.rotation.set(b * 5, 0, b * 3);
  burst(popcorn, t, t0, RIV_GRAB.clone().add(V(0, 1.6, 0.1)), { life: 1.2, spread: 0.9, rise: 1.2, size: 0.06, op: 1, stagger: 0.2, gravity: 1.8 });
  burst(squirt, t, t0 + 0.3, RIV_GRAB.clone().add(V(0.8, 0.2, 0)), { life: 0.9, spread: 0.8, rise: 0.25, size: 0.3, op: 0.7, stagger: 0.2 });
}
const rig12c = makeRig([{ t: C(tDown), c: cam(V(-1.3, 1.4, 3.4), V(0.8, 0.75, 0.76), 50) }, { t: tGoes - 0.25, c: cam(V(-1.1, 1.2, 3.1), V(1.0, 0.5, 0.76), 48) }]);
function setup12c(t) { labBase(t, { split: 1, alarm: false }); spilled(t); rivalFall(t, tDown - 0.1); face(rival, t, 0.6, { eyes: "wide", mouth: "shout", brow: 1.0, sweat: true }); poseAt(hero, HERO.clone().add(V(-0.35, 0, 0)), 0.3, { lh: [-0.3, 0.98, 0.1], rh: [0.3, 0.98, 0.1] }); face(hero, t, 0.3, { eyes: "dot", mouth: "flat", look: { x: 0.6, y: -0.3 } }); return { ...punch(rig12c(t), t, tDown - 0.04, 0.12, 0.1), mood: "lab", center: V(0.5, 0, 0.5), shadow: 4 }; }
const fallenHead = () => RIV_GRAB.clone().add(V(1.66, 0.38, 0));
const rig12d = makeRig([{ t: tGoes - 0.25, c: cam(fallenHead().add(V(-0.9, 2.4, 0.1)), fallenHead(), 44) }, { t: CUT(13) + 0.1, c: cam(fallenHead().add(V(-0.75, 2.1, 0.1)), fallenHead(), 44) }]);
function setup12d(t) { labBase(t, { split: 1, alarm: false }); spilled(t); rivalFall(t, tDown - 2); face(rival, t, 0.6, { eyes: Math.floor(t * 4) % 2 ? "closed" : "wide", mouth: "wavy", brow: 1.0 }); bucket.position.copy(RIV_GRAB).add(V(0.6, 0.12, 0.75)); bucket.rotation.set(PI / 2, 0, 0.4); burst(squirt, t, tGoes - 0.4, fallenHead(), { life: 1.0, spread: 0.6, rise: 0.15, size: 0.3, op: 0.6, stagger: 0.3 }); return { ...rig12d(t), mood: "lab", center: V(0.5, 0, 1.5), shadow: 3, focus: 1.8 }; }

// ================================================================== shots: lines 13-14 (the molecule, TEFLON)
const rig13a = makeRig([{ t: CUT(13) - 0.1, c: FR(MW(0, 2.0, 0), 7.5, 0, 6, 46) }, { t: C(tWrapped), c: FR(MW(0, 2.0, 0), 6.0, 10, 6, 46) }]);
function setup13a(t) {
  molBase(t); chainBuild(t, CUT(13) + 0.05, 99);
  const c = rig13a(t); showPop(tagChain, t, tChains - 0.1, 0.95); tagChain.position.set(0, 3.0, 0.3); tagChain.lookAt(c.pos);
  return { ...zoomIn(c, t, CUT(13), 0.2, 0.3), mood: "mol", center: MW(0, 0, 0), shadow: 6 };
}
const rig13b = makeRig([{ t: C(tWrapped), c: FR(MW(0, 2.3, 0), 6.8, -14, 10, 46) }, { t: CUT(14) + 0.1, c: FR(MW(0, 2.4, 0), 6.0, -8, 12, 46) }]);
function setup13b(t) {
  molBase(t); chainBuild(t, -10, tWrapped - 0.05);
  const c = rig13b(t); showPop(tagArmor, t, tArmor - 0.1, 0.9); tagArmor.position.set(0, 3.25, 0.3); tagArmor.lookAt(c.pos);
  // the claw comes down, clamps, and slides right off
  claw.visible = true; const d = easeOut(clamp((t - (tArmor + 0.05)) / 0.45)); const slip = clamp((t - (tGrip - 0.05)) / 0.3);
  claw.position.set(0.25 + slip * 0.7, lerp(4.6, 2.75, d) + slip * slip * 1.6, 0.0); claw.rotation.z = slip * -0.5;
  const close = sstep(tGrip - 0.35, tGrip - 0.1, t) * (1 - slip);
  claw.userData.L.rotation.z = lerp(-0.55, -0.1, close) - slip * 0.6; claw.userData.R.rotation.z = lerp(0.55, 0.1, close) + slip * 0.6;
  if (t > tGrip - 0.05) burst(slipFx, t, tGrip - 0.05, MW(0.3, 2.5, 0).sub(MP), { life: 0.5, spread: 0.5, rise: 0.2, size: 0.12, op: 1, stagger: 0.15 });
  return { ...punch(c, t, tGrip - 0.04, 0.1, 0.1), mood: "mol", center: MW(0, 0, 0), shadow: 6 };
}
const rig14 = makeRig([{ t: CUT(14) - 0.1, c: FR(MW(0, 2.3, 0), 6.4, 6, 6, 46) }, { t: CUT(15) + 0.1, c: FR(MW(0, 2.3, 0), 5.8, 2, 6, 46) }]);
function setup14(t) {
  molBase(t); chainBuild(t, -10, -10); chain.position.set(0, 1.5, -0.6);
  const c = rig14(t); showPop(title, t, tTeflon - 0.1, 0.62); title.position.set(0, 3.0, 0.6); title.lookAt(c.pos);
  if (t > tTeflon) burst(confetti, t, tTeflon, V(0, 2.85, 0.7), { life: 1.1, spread: 2.0, rise: 0.8, size: 0.12, op: 1, stagger: 0.3 });
  return { ...punch(c, t, tTeflon - 0.04, 0.12, 0.1), mood: "mol", center: MW(0, 0, 0), shadow: 6 };
}

// ================================================================== shots: lines 15-16 (the kitchen, the egg, the loop)
const rig15a = makeRig([{ t: CUT(15) - 0.1, c: cam(KW(0.6, 2.6, 4.9), KW(0.15, 1.3, -0.7), 50) }, { t: C(tWife), c: cam(KW(0.45, 2.3, 4.2), KW(0.05, 1.3, -0.7), 48) }]);
function wifeScrape(t, f) {
  poseAt(wife, WIFE, facing(WIFE, KW(-0.47, 0, -1.48).sub(KP)) , {});
  const pw = KW(-0.47, 0.99, -1.48); const toL = (w) => wife.root.worldToLocal(w.clone()); const s = 0.06 * Math.sin(t * 14);
  const rh = toL(pw.clone().add(V(s, 0.02, 0.1))), lh = toL(KW(-0.12, 0.99, -1.48));
  wife.pose(P({ rh: [rh.x, rh.y, rh.z], lh: [lh.x, lh.y, lh.z], lean: 0.25, nod: 0.25 })); face(wife, t, 0.4, f);
  spatula.visible = true; spatula.position.copy(wife.handWorld("r")).sub(KP).add(V(0, -0.03, 0)); spatula.rotation.set(0.3, facing(WIFE, KW(-0.47, 0, -1.48).sub(KP)) + PI, 0);
}
function marcAt(t, f, o = {}) {
  poseAt(marc, MARC, facing(MARC, WIFE) + (o.ry || 0), { rh: [0.22, 1.5, 0.32], lh: [-0.3, 0.98, 0.1], ...(o.extra || {}) }); face(marc, t, 0.7, f);
  jar.visible = true; jar.position.copy(marc.handWorld("r")).sub(KP).add(V(0, -0.06, 0));
}
function setup15a(t) {
  kitBase(t); crust.visible = true; egg.visible = false; wifeScrape(t, { eyes: "squint", mouth: "teeth", brow: -0.9, sweat: true });
  marcAt(t, { eyes: "happy", mouth: "smile" });
  const c = rig15a(t); showPop(yearsTag, t, tYears - 0.1, 0.9); yearsTag.position.set(0, 2.85, -1.2); yearsTag.lookAt(c.pos);
  burst(sizzle, t, CUT(15), V(-0.47, 1.0, -1.48), { life: 1.0, spread: 0.12, rise: 0.5, size: 0.15, op: 0.4, stagger: 1.0 });
  return { ...zoomIn(c, t, CUT(15), 0.2, 0.3), mood: "kitchen", center: KW(0, 0, -1), shadow: 4, flashIn: true };
}
// 15b: the stuck, burnt egg — she scrapes and scrapes; he shows her the jar
const rig15b = makeRig([{ t: C(tWife), c: FR(KW(-1.0, 1.55, -0.95), 3.4, 45, 10, 44) }, { t: C(tPut), c: FR(KW(-1.0, 1.55, -0.95), 3.0, 40, 10, 44) }]);
function wifeHoldPan(t, f, scrape) {
  const ry = facing(WIFE, MARC); const s = scrape ? 0.06 * Math.sin(t * 15) : 0;
  poseAt(wife, WIFE, ry, scrape ? { lh: [-0.12, 1.3, 0.42], rh: [0.12 + s, 1.38, 0.44], lean: 0.1, nod: 0.3 } : { rh: [0.2, 1.55 + 0.04 * Math.sin(t * 20), 0.45], lh: [-0.3, 1.9, 0.15], lean: 0.08, lpole: [-1, 0, 0] });
  face(wife, t, 0.4, f);
  const hand = wife.handWorld(scrape ? "l" : "r");
  panG.position.copy(hand).sub(KP).add(V(0, 0.02, 0)); panG.rotation.set(scrape ? 0.35 : 0.6, ry + PI / 2, scrape ? 0 : 0.2);
  if (scrape) { spatula.visible = true; spatula.position.copy(wife.handWorld("r")).sub(KP).add(V(0, 0.02, 0)); spatula.rotation.set(0.5, ry + PI, 0); }
}
function setup15b(t) { kitBase(t); crust.visible = true; egg.visible = false; wifeHoldPan(t, { eyes: "squint", mouth: Math.floor(t * 6) % 2 ? "teeth" : "frown", brow: -1.0, sweat: true }, true); marcAt(t, { eyes: "big", mouth: "grin", brow: 0.5 }, { extra: { rh: [0.18, 1.55, 0.35] } }); burst(sizzle, t, C(tWife), panG.position.clone().add(V(0, 0.08, 0)), { life: 1.0, spread: 0.12, rise: 0.5, size: 0.15, op: 0.4, stagger: 1.0 }); return { ...punch(rig15b(t), t, tWife - 0.04, 0.08, 0.1), mood: "kitchen", center: KW(0, 0, -1), shadow: 3 }; }
// 15c: "Put that on my frying pan!" — she thrusts the pan at him
const wifeHead = () => KW(WIFE.x, 1.85, WIFE.z);
const rig15c = makeRig([{ t: C(tPut), c: FR(wifeHead().add(V(0, -0.15, 0)), 3.2, 45, 4, 44) }, { t: CUT(16) + 0.1, c: FR(wifeHead().add(V(0, -0.15, 0)), 2.8, 40, 4, 44) }]);
function setup15c(t) {
  kitBase(t); crust.visible = true; egg.visible = false;
  wifeHoldPan(t, { eyes: "wide", mouth: Math.floor(t * 9) % 2 ? "shout" : "teeth", brow: -0.8 }, false);
  marcAt(t, { eyes: "big", mouth: "o", brow: 0.9 }, { extra: { rh: [0.2, 1.6, 0.32] } });
  return { ...punch(rig15c(t), t, tPan - 0.04, 0.12, 0.1), mood: "kitchen", center: KW(0, 0, -1), shadow: 3 };
}
// 16a: now — the egg slides right out onto the plate
const rig16a = makeRig([{ t: CUT(16) - 0.1, c: FR(KW(-0.16, 0.98, -1.48), 2.5, 0, 38, 42) }, { t: C(tAll16), c: FR(KW(-0.16, 0.98, -1.48), 2.2, -4, 38, 42) }]);
function setup16a(t) {
  kitBase(t); const tilt = sstep(tEgg - 0.3, tSlides, t); panG.rotation.set(0, 0, -0.35 * tilt);
  const sl = easeIO(clamp((t - tSlides) / 0.45)); egg.position.set(-0.08 + sl * 0.7, 0.052 + Math.sin(PI * sl) * 0.12 - sl * 0.02, 0);
  if (sl >= 1) { egg.position.set(0, 0, 0); egg.visible = false; }
  eggOnPlate(sl >= 1, t);
  burst(sizzle, t, CUT(16), V(-0.47, 1.0, -1.48), { life: 1.0, spread: 0.12, rise: 0.45, size: 0.13, op: 0.35, stagger: 1.0 });
  return { ...punch(rig16a(t), t, tFree - 0.04, 0.1, 0.1), mood: "kitchen", center: KW(0, 0, -1), shadow: 2, focus: 1.4 };
}
const eggCopy = egg.clone(); kit.add(eggCopy); eggCopy.visible = false;
function eggOnPlate(on, t) { eggCopy.visible = on; eggCopy.position.set(0.15, 0.948, -1.5); eggCopy.scale.setScalar(on ? 1 + 0.15 * Math.max(0, 1 - (t - tFree) / 0.2) : 1); }
// 16b: the loop — back in the lab: he holds up the cut tank, wink; the rival on the floor behind, dusted white
const tSub = tTank16 + 0.6;
const rig16b = makeRig([{ t: C(tAll16), c: FR(heroHead().add(V(0.3, -0.25, 0)), 4.0, -18, 8, 46) }, { t: tTank16, c: FR(heroHead().add(V(0.3, -0.25, 0)), 3.4, -14, 8, 46) }, { t: tSub - 0.1, c: FR(heroHead().add(V(-0.15, -0.35, 0.1)), 3.9, -6, 8, 46) }, { t: DUR, c: FR(heroHead().add(V(-0.25, -0.15, 0.2)), 4.9, -4, 8, 48) }]);
function setup16b(t) {
  labBase(t, { split: 1, alarm: false }); spilled(t);
  poseAt(hero, HERO, -0.15, {});
  subBtn.visible = true;
  const reach = sstep(tSub - 0.3, tSub - 0.02, t), press = t > tSub ? Math.max(0, 1 - (t - tSub) / 0.25) : 0;
  const bw = hero.root.worldToLocal(subBtn.localToWorld(V(0, 0.2 - 0.06 * press, 0)));
  const lh = [lerp(-0.3, bw.x, reach), lerp(0.98, bw.y, reach), lerp(0.1, bw.z, reach)];
  subDome.position.y = 0.08 - 0.05 * press;
  hero.pose(P({ rh: [0.3, 1.55, 0.35], lh, lean: -0.05 + 0.2 * reach, rpole: [0.7, -0.4, -0.4], lpole: [-0.7, -0.3, -0.3] }));
  face(hero, t, 0.3, t > tSub ? { eyes: "happy", mouth: "grin", brow: 0.6 } : t > tTank16 - 0.25 ? { eyes: "wink", mouth: "grin", brow: 0.5 } : { eyes: "smug", mouth: "smirk", brow: 0.2 });
  if (t > tSub) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 9);
    alarmLamp.material.color.set(0x30ff60); alarmLamp.material.emissive.set(0x20ff40); alarmLamp.material.emissiveIntensity = 0.8 + 1.4 * pulse;
    alarmGlow.visible = true; alarmGlow.material.color.set(0x30ff60); alarmGlow.material.opacity = 0.5 + 0.5 * pulse; alarmGlow.scale.setScalar(1.3 + pulse * 0.8);
    burst(subFx, t, tSub, subBtn.position.clone().add(V(0, 0.2, 0)), { life: 0.9, spread: 0.6, rise: 0.7, size: 0.08, op: 1, stagger: 0.3 });
  }
  // he holds the top half (with the valve) up like a trophy
  const hi = tank.userData.hi; tank.position.set(0, 1.1, -0.15); tank.rotation.set(0, 0, PI / 2); tank.updateMatrixWorld(true); hi.visible = true;
  const hw = hero.handWorld("r"); const local = tank.worldToLocal(hw.clone()); hi.position.copy(local).add(V(-0.05, -0.15, 0)); hi.rotation.set(0, 0, -PI / 2 + 0.3);
  rivalFall(t, -10); face(rival, t, 0.6, t > tSub + 0.3 ? { eyes: "dot", mouth: "wavy", brow: 0.8 } : { eyes: "closed", mouth: "wavy", brow: 1.0 }); bucket.position.copy(RIV_GRAB).add(V(0.6, 0.12, 0.75)); bucket.rotation.set(PI / 2, 0, 0.4);
  if (t > tSub + 0.3) { const up = easeOut(clamp((t - tSub - 0.3) / 0.3)); rival.pose(P({ lh: [-0.45, 1.9, 0.2], rh: [lerp(0.45, 0.25, up), lerp(1.9, 1.5, up), lerp(0.2, 0.75, up)], lf: [-0.15, 0.1, 0.4], rf: [0.15, 0.15, 0.45], lpole: [-1, 0, 0], rpole: [1, 0, 0] })); }
  const c = rig16b(t);
  const sp = showPop(subSign, t, tSub + 0.05, 0.72); subSign.position.set(-0.25, 2.72, 0.35); subSign.lookAt(c.pos);
  return { ...punch(punch(c, t, tTank16 - 0.04, 0.06, 0.12), t, tSub - 0.03, 0.08, 0.12), mood: "lab", center: V(0, 0, 0), shadow: 4 };
}

// ================================================================== thumbnail (?thumb)
const THUMB = new URLSearchParams(location.search).has("thumb");
const thumbSeg = { t0: -1, t1: 1e9, show: [lab], flash: 0, push: 0, hand: 0, setup: (t) => {
  labBase(2.3); heroSaw(2.3, { eyes: "squint", mouth: "tongue", brow: -0.9, sweat: true, look: { x: 0, y: -0.7 } }, 0.05, { t0: 2.0 });
  crowdPanic(2.3);
  return { ...FR(tg(0, 1.5, -0.4), 3.0, 22, 10, 46), mood: "alarm", center: V(0, 0, 0), shadow: 4 };
} };
function thumbText() {
  const g = octx; g.save(); g.textAlign = "center"; g.lineJoin = "round";
  const line = (txt, y, size, fill, stroke = "#14110f", sw = 0.2, rot = 0) => { g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, sans-serif`; g.lineWidth = size * sw; g.strokeStyle = stroke; g.strokeText(txt, 0, 0); g.fillStyle = fill; g.fillText(txt, 0, 0); g.restore(); };
  line("HE SAWED OPEN", H * 0.09, 116, "#ffffff");
  line("AN \"EMPTY\" TANK…", H * 0.16, 108, "#ffd23f");
  line("AND FOUND TEFLON 🍳", H * 0.235, 86, "#ff8a5a", "#14110f", 0.2, -0.04);
  g.restore();
}

// ================================================================== segments + frame loop
const allSets = [lab, molG, kit];
const DBG = (f) => (t) => { const c = f(t); if (window.DBGCAM) Object.assign(c, window.DBGCAM()); return c; };
installFrames({
  segments: THUMB ? [thumbSeg] : [
    { t0: -1, t1: C(tExplosive), show: [lab], setup: DBG(setup1a), push: 0.04 },
    { t0: C(tExplosive), t1: C(tIn1), show: [lab], setup: DBG(setup1b), push: 0.03 },
    { t0: C(tIn1), t1: C(tWith1), show: [lab], setup: DBG(setup1c), push: 0.0 },
    { t0: C(tWith1), t1: C(tStop), show: [lab], setup: DBG(setup1d), push: 0.02 },
    { t0: C(tStop), t1: CUT(2), show: [lab], setup: DBG(setup1e), push: 0.03 },
    { t0: CUT(2), t1: C(tYoure), show: [lab], setup: DBG(setup2a), push: 0.03 },
    { t0: C(tYoure), t1: CUT(3), show: [lab], setup: DBG(setup2b), push: 0.03 },
    { t0: CUT(3), t1: C(tThen3), show: [lab], setup: DBG(setup3a), push: 0.03 },
    { t0: C(tThen3), t1: CUT(4), show: [lab], setup: DBG(setup3b), push: 0.03 },
    { t0: CUT(4), t1: C(tNothing), show: [lab], setup: DBG(setup4a), flash: 0.4, push: 0.03 },
    { t0: C(tNothing), t1: CUT(5), show: [lab], setup: DBG(setup4b), push: 0.03 },
    { t0: CUT(5), t1: C(tSmell), show: [lab], setup: DBG(setup5a), push: 0.03 },
    { t0: C(tSmell), t1: C(tEmpty5), show: [lab], setup: DBG(setup5b), push: 0.02 },
    { t0: C(tEmpty5), t1: CUT(6), show: [lab], setup: DBG(setup5c), push: 0.03 },
    { t0: CUT(6), t1: C(tSwore), show: [lab], setup: DBG(setup6a), push: 0.03 },
    { t0: C(tSwore), t1: CUT(7), show: [lab], setup: DBG(setup6b), push: 0.03 },
    { t0: CUT(7), t1: C(tRival7), show: [lab], setup: DBG(setup7a), flash: 0.3, push: 0.0 },
    { t0: C(tRival7), t1: C(tSign), show: [lab], setup: DBG(setup7b), push: 0.03 },
    { t0: C(tSign), t1: CUT(8), show: [lab], setup: DBG(setup7c), push: 0.0 },
    { t0: CUT(8), t1: CUT(9), show: [lab], setup: DBG(setup8), push: 0.03 },
    { t0: CUT(9), t1: C(tSparks), show: [lab], setup: DBG(setup9a), push: 0.03 },
    { t0: C(tSparks), t1: CUT(10), show: [lab], setup: DBG(setup9b), push: 0.03 },
    { t0: CUT(10), t1: C(tThrough10) + 0.3, show: [lab], setup: DBG(setup10a), push: 0.03 },
    { t0: C(tThrough10) + 0.3, t1: C(tSplit), show: [lab], setup: DBG(setup10b), push: 0.02 },
    { t0: C(tSplit), t1: CUT(11), show: [lab], setup: DBG(setup10c), flash: 0.3, push: 0.03 },
    { t0: CUT(11), t1: C(tWhite), show: [lab], setup: DBG(setup11a), push: 0.03 },
    { t0: C(tWhite), t1: CUT(12), show: [lab], setup: DBG(setup11b), push: 0.03 },
    { t0: CUT(12), t1: C(tShoots), show: [lab], setup: DBG(setup12a), push: 0.02 },
    { t0: C(tShoots), t1: C(tDown), show: [lab], setup: DBG(setup12b), push: 0.03 },
    { t0: C(tDown), t1: tGoes - 0.25, show: [lab], setup: DBG(setup12c), push: 0.0 },
    { t0: tGoes - 0.25, t1: CUT(13), show: [lab], setup: DBG(setup12d), push: 0.03 },
    { t0: CUT(13), t1: C(tWrapped), show: [molG], setup: DBG(setup13a), flash: 0.35, push: 0.02 },
    { t0: C(tWrapped), t1: CUT(14), show: [molG], setup: DBG(setup13b), push: 0.02 },
    { t0: CUT(14), t1: CUT(15), show: [molG], setup: DBG(setup14), push: 0.02 },
    { t0: CUT(15), t1: C(tWife), show: [kit], setup: DBG(setup15a), flash: 0.4, push: 0.02 },
    { t0: C(tWife), t1: C(tPut), show: [kit], setup: DBG(setup15b), push: 0.03 },
    { t0: C(tPut), t1: CUT(16), show: [kit], setup: DBG(setup15c), push: 0.03 },
    { t0: CUT(16), t1: C(tAll16), show: [kit], setup: DBG(setup16a), push: 0.03 },
    { t0: C(tAll16), t1: DUR + 1, show: [lab], setup: DBG(setup16b), flash: 0.25, push: 0.03 },
  ],
  allSets, flash: true, post: THUMB ? thumbText : null,
  warm: THUMB || new URLSearchParams(location.search).has("nowarm") ? [] : [0.3, 1.5, 2.5, 3.5, 4.5, 6, 8, 9.8, 11, 12.8, 13.8, 14.6, 15.3, 16, 17, 19, 20.5, 22, 24.5, 26.8, 28.4, 29.5, 31, 32, 33, 34, 35.5, 37.5, 38.6, 39.3, 40.5, 42.5, 44, 45, 46, 47.5, 49.5, 51],
});
