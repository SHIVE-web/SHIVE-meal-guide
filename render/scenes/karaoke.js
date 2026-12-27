// "Why Karaoke Exists" Short (Daisuke Inoue, 1971: a backing tape with the voice left out, a car stereo in a coin box,
// never patented). One place: a smoky 1971 Kobe snack bar (an empty stage with a drum kit, a piano and a lonely mic;
// Daisuke behind his "8 JUKE" machine; the owner; the businessman client; patrons chanting; the rival band leader in the
// corner booth with his trumpet and a "REAL MUSIC. NO MACHINES." sign; a wall board that explains the tape).
// The user wants very few cuts: the whole video is ONE moving camera take.
import {
  THREE, W, H, DUR, clamp, lerp, sstep, easeIO, easeOut, V, mulberry, popIn, wt, LS, LE,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS, HEAD_R,
  makeStick, blinkAt, signText, makeBoard, redrawBoard, glowSprite, makePuffs, burst,
  P, walkPose, cam, makeRig, installFrames, octx, angLerp, moodTrack,
} from "../lib/core.js";

const PI = Math.PI;

// ================================================================== moods (interior: the "sun" is the ceiling key light)
Object.assign(MOODS, {
  bar: { top: 0x2a1a1a, bot: 0x3a2420, sun: 0xffd8b0, sunI: 1.7, sunDir: [2, 10, 5], hemiS: 0xffd0a8, hemiG: 0x4a2a24, hemiI: 1.0, fog: 0x2a1a18, fogN: 14, fogF: 40, exp: 1.12, sunSky: [0, 1, 0], stars: 0 },
  hiss: { top: 0x1a1a24, bot: 0x22222c, sun: 0xc8d0ff, sunI: 0.95, sunDir: [2, 10, 5], hemiS: 0xb0b8e0, hemiG: 0x2a2430, hemiI: 0.62, fog: 0x18181f, fogN: 12, fogF: 36, exp: 1.02, sunSky: [0, 1, 0], stars: 0 },
  party: { top: 0x3a1a3a, bot: 0x4a2440, sun: 0xffe0c8, sunI: 1.9, sunDir: [2, 10, 5], hemiS: 0xffb8e8, hemiG: 0x4a2440, hemiI: 1.12, fog: 0x2a1828, fogN: 14, fogF: 40, exp: 1.16, sunSky: [0, 1, 0], stars: 0 },
});

// ================================================================== textures + materials
const T = {};
T.wood = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#6a3e24"; g.fillRect(0, 0, w, h); for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#5e3620" : "#74462a"; g.fillRect(0, k * 32, w, 30); } speckle(g, w, h, 300, ["#4e2c18", "#80522e"], 1, 2, 0.4); }, [6, 6]);
T.wall = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#7a2a2a"; g.fillRect(0, 0, w, h); for (let k = 0; k < 16; k++) { g.fillStyle = "rgba(0,0,0,0.08)"; g.fillRect(k * 16, 0, 2, h); } speckle(g, w, h, 200, ["#6a2222", "#8a3434"], 1, 2, 0.35); }, [5, 2]);
T.panel = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#3a2214"; g.fillRect(0, 0, w, h); for (let k = 0; k < 4; k++) { g.strokeStyle = "#2a160c"; g.lineWidth = 6; g.strokeRect(k * 64 + 6, 10, 52, h - 20); } }, [8, 1]);
T.grille = canvasTex(128, 128, (g, w, h) => { g.fillStyle = "#2a2a2a"; g.fillRect(0, 0, w, h); g.fillStyle = "#111"; for (let y = 6; y < h; y += 10) for (let x = 6; x < w; x += 10) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } });
const MAT = {
  wood: new THREE.MeshStandardMaterial({ map: T.wood, roughness: 0.7 }),
  dark: M.std(0x1a1a1e, { roughness: 0.4 }),
  black: M.std(0x111111, { roughness: 0.35 }),
  chrome: M.std(0xd8dce0, { roughness: 0.18, metalness: 0.9 }),
  brass: M.std(0xe8b84a, { roughness: 0.22, metalness: 0.9 }),
  teak: M.std(0x8a5a32, { roughness: 0.55 }),
  cream: M.std(0xf0e6cc, { roughness: 0.6 }),
  red: M.std(0xc82a2a, { roughness: 0.5 }),
  drum: M.std(0xd8302a, { roughness: 0.35, metalness: 0.2 }),
  skin: M.std(0xf4efe4, { roughness: 0.7 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xe8d8a0, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.55 }),
  beer: M.std(0xe8a830, { roughness: 0.2, emissive: 0x5a3000, emissiveIntensity: 0.3 }),
};

// ================================================================== shared helpers
const own = (ch, parent) => { scene.remove(ch.root); parent.add(ch.root); return ch; };
const adopt = (pool, parent) => pool.forEach((p) => { scene.remove(p.s); parent.add(p.s); });
const hide = (pool) => pool.forEach((p) => (p.s.visible = false));
const face = (ch, t, seed, f) => ch.setFace(Object.assign({}, f, blinkAt(t, seed) && !f.eyes ? { eyes: "closed" } : {}), f.look || { x: 0, y: 0 });
const FR = (tg, d, az, el, fov = 46) => { const a = az * PI / 180, e = el * PI / 180; return cam(tg.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d)), tg.clone(), fov); };
const K = (t, tgt, d, az, el, fov = 46) => ({ t, c: FR(tgt, d * 1.22, az, el, fov) });
function pulse(c, t, tp, a, dur = 0.45) { const u = (t - tp) / dur; if (u > 0 && u < 1) { const k = u < 0.2 ? easeOut(u / 0.2) : 1 - easeIO((u - 0.2) / 0.8); c.fov *= 1 - a * k; } return c; }
function poseAt(ch, pos, ry, base) { ch.root.visible = true; ch.root.position.copy(pos); ch.root.rotation.set(0, ry, 0); ch.root.updateMatrixWorld(true); ch.pose(P(base)); }
const facing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const tg = (x, y, z) => V(x, y, z);
function showPop(b, t, t0, s = 1) { const p = popIn(t, t0, 0.3); b.visible = p > 0.01; b.scale.setScalar(Math.max(0.01, p) * s); return p; }
const toL = (ch, w) => { const v = ch.root.worldToLocal(w.clone()); return [v.x, v.y, v.z]; };
function glasses(ch, dark = false) {
  const m = M.std(0x1a1a1a); const g = new THREE.Group(); ch.headG.add(g); g.position.set(0, 0.04, HEAD_R * 0.93);
  for (const s of [-1, 1]) { if (dark) { const l = mesh(new THREE.CircleGeometry(0.085, 20), M.std(0x0a0a0a, { roughness: 0.1, metalness: 0.5 })); l.position.set(s * 0.1, 0, 0.004); g.add(l); } const r = mesh(new THREE.TorusGeometry(0.08, 0.012, 8, 24), m); r.position.x = s * 0.1; g.add(r); }
  box(0.06, 0.012, 0.012, m, 0, 0.01, 0, g); return g;
}
function headband(ch, col) { const b = mesh(new THREE.TorusGeometry(HEAD_R * 1.0, 0.03, 8, 40), M.std(col, { roughness: 0.8 })); b.rotation.x = PI / 2 - 0.12; b.position.y = HEAD_R * 0.42; ch.headG.add(b); }

// ================================================================== the snack bar
const bar = new THREE.Group(); scene.add(bar);
const BACK = -3.6;
{
  const fl = mesh(new THREE.PlaneGeometry(10, 10.5), MAT.wood, false, true); fl.rotation.x = -PI / 2; fl.position.set(0, 0, 1.6); bar.add(fl);
  const wm = new THREE.MeshStandardMaterial({ map: T.wall, roughness: 0.85 });
  const bw = mesh(new THREE.PlaneGeometry(10, 3.4), wm, false, true); bw.position.set(0, 1.7, BACK); bar.add(bw);
  const lw = mesh(new THREE.PlaneGeometry(10.5, 3.4), wm, false, true); lw.position.set(-4.2, 1.7, 1.6); lw.rotation.y = PI / 2; bar.add(lw);
  const rw = mesh(new THREE.PlaneGeometry(10.5, 3.4), wm, false, true); rw.position.set(4.6, 1.7, 1.6); rw.rotation.y = -PI / 2; bar.add(rw);
  const pm = new THREE.MeshStandardMaterial({ map: T.panel, roughness: 0.7 });
  for (const [x, z, ry, L] of [[0, BACK + 0.01, 0, 10], [-4.19, 1.6, PI / 2, 10.5], [4.59, 1.6, -PI / 2, 10.5]]) { const p = mesh(new THREE.PlaneGeometry(L, 0.95), pm, false, true); p.position.set(x, 0.475, z); p.rotation.y = ry; bar.add(p); }
  const ceil = mesh(new THREE.PlaneGeometry(10, 10.5), M.std(0x2a1a14, { roughness: 0.9 }), false, false); ceil.rotation.x = PI / 2; ceil.position.set(0, 3.3, 1.6); bar.add(ceil);
}
// the stage: platform, empty drum kit, closed piano, lonely mic stand, spot glow
const STAGE_Z = -2.9;
{
  const pl = box(3.2, 0.25, 1.4, MAT.teak, 0, 0.125, STAGE_Z, bar); withOutline(pl, 0.006);
  const lip = box(3.22, 0.04, 0.05, MAT.brass, 0, 0.25, STAGE_Z + 0.7, bar);
  // drums
  const kick = cyl(0.32, 0.32, 0.36, MAT.drum, -0.95, 0.25 + 0.32, -3.0, bar, 40); kick.rotation.x = PI / 2; withOutline(kick, 0.006);
  const kf = mesh(new THREE.CircleGeometry(0.29, 40), MAT.skin); kf.position.set(-0.95, 0.57, -3.0 + 0.185); bar.add(kf);
  const sn = cyl(0.17, 0.17, 0.14, MAT.drum, -0.55, 0.85, -2.75, bar, 32); withOutline(sn, 0.004); cyl(0.165, 0.165, 0.01, MAT.skin, -0.55, 0.925, -2.75, bar, 32); cyl(0.012, 0.012, 0.6, MAT.chrome, -0.55, 0.5, -2.75, bar, 10);
  const tom = cyl(0.14, 0.14, 0.16, MAT.drum, -1.0, 1.02, -2.82, bar, 32); tom.rotation.x = 0.3; withOutline(tom, 0.004);
  for (const [x, z, y] of [[-1.42, -2.75, 1.3], [-0.4, -3.15, 1.4]]) { cyl(0.012, 0.012, y - 0.25, MAT.chrome, x, 0.25 + (y - 0.25) / 2, z, bar, 10); const c = cyl(0.26, 0.26, 0.01, MAT.brass, x, y, z, bar, 40); c.rotation.z = 0.15; }
  const stool = cyl(0.15, 0.15, 0.06, MAT.black, -0.95, 0.78, -2.45, bar, 24); cyl(0.02, 0.02, 0.5, MAT.chrome, -0.95, 0.5, -2.45, bar, 10);
  // piano (upright, lid closed)
  const pi = box(1.0, 1.1, 0.45, M.std(0x1a1210, { roughness: 0.25 }), 0.95, 0.25 + 0.55, -3.3, bar); withOutline(pi, 0.006);
  box(1.0, 0.08, 0.22, M.std(0x120c0a, { roughness: 0.2 }), 0.95, 0.25 + 0.72, -3.0, bar);
  // mic stand
  cyl(0.14, 0.16, 0.03, MAT.black, 0, 0.265, -2.45, bar, 24); cyl(0.012, 0.012, 1.25, MAT.chrome, 0, 0.9, -2.45, bar, 12);
  const sm = cyl(0.028, 0.02, 0.12, MAT.black, 0, 1.58, -2.42, bar, 16); sm.rotation.x = 0.5; const smh = mesh(new THREE.SphereGeometry(0.035, 16, 12), MAT.chrome); smh.position.set(0, 1.63, -2.39); bar.add(smh);
}
const spotGlow = glowSprite(0xfff0c8, 2.6, TEX.glowWhite, bar); spotGlow.position.set(0, 1.4, -3.1); spotGlow.material.opacity = 0.28;
// neon sign + paper lanterns + bottles
const neon = makeBoard(2.4, 0.62, (g, w, h) => { g.clearRect(0, 0, w, h); g.shadowColor = "#ff4ab8"; g.shadowBlur = 30; g.lineWidth = 10; g.strokeStyle = "#ff6ac8"; g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 50); g.stroke(); signText(g, "SNACK KOBE ♪", w / 2, h / 2 + 8, h * 0.48, "#ffd0f0", "#ff3aa8"); }, { frame: false, glow: 1.4, transparent: true, parent: bar });
neon.position.set(0, 2.72, BACK + 0.02);
const lanterns = [];
for (let k = 0; k < 6; k++) { const x = -3 + k * 1.3, z = -1.3 + (k % 2) * 0.7; const l = mesh(new THREE.SphereGeometry(0.19, 24, 16), M.std(0xe83a2a, { roughness: 0.6, emissive: 0xff5a2a, emissiveIntensity: 0.6 })); l.scale.y = 1.25; l.position.set(x, 2.95, z); bar.add(l); cyl(0.004, 0.004, 0.12, MAT.black, x, 3.24, z, bar, 6); const gl = glowSprite(0xff8a4a, 0.9, TEX.glowWarm, bar); gl.position.copy(l.position); gl.material.opacity = 0.4; lanterns.push(gl); }
{
  const ctr = box(0.7, 1.05, 4.2, MAT.teak, -3.55, 0.525, 0.2, bar); withOutline(ctr, 0.006); box(0.8, 0.05, 4.3, M.std(0x3a2414, { roughness: 0.4 }), -3.55, 1.07, 0.2, bar);
  const r = mulberry(3); for (let k = 0; k < 14; k++) { const col = [0x3a8a3a, 0x8a3a1a, 0xe8d8a0, 0x2a4a8a][k % 4]; const b = cyl(0.045, 0.05, 0.3, new THREE.MeshStandardMaterial({ color: col, roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.85 }), -4.08, 1.75 + Math.floor(k / 7) * 0.5, -1.6 + (k % 7) * 0.5 + r() * 0.1, bar, 14); }
  box(0.25, 0.04, 3.8, MAT.teak, -4.08, 1.6, -0.1, bar); box(0.25, 0.04, 3.8, MAT.teak, -4.08, 2.1, -0.1, bar);
}
// interior colour lights
const neonLight = new THREE.PointLight(0xff4ab8, 6, 7, 1.6); neonLight.position.set(0, 2.5, BACK + 0.6); bar.add(neonLight);
const warmLight = new THREE.PointLight(0xffa860, 5, 8, 1.6); warmLight.position.set(-1.5, 2.6, 0.8); bar.add(warmLight);
const partyLights = [0xff3a8a, 0x3ab8ff, 0xffe03a].map((c) => { const l = new THREE.PointLight(c, 0, 6, 1.5); bar.add(l); return l; });
const partySpots = [0xff3a8a, 0x3ab8ff, 0xffe03a].map((c) => { const s = glowSprite(c, 2.2, TEX.glowWhite, bar); s.material.opacity = 0; return s; });

// tables + chairs
function table(x, z, r = 0.45, h = 0.75) { const t = cyl(r, r, 0.05, MAT.teak, x, h, z, bar, 36); withOutline(t, 0.005); cyl(0.04, 0.04, h, MAT.black, x, h / 2, z, bar, 12); cyl(0.22, 0.25, 0.03, MAT.black, x, 0.015, z, bar, 24); return t; }
function glass(x, y, z, parent = bar) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); cyl(0.04, 0.035, 0.13, MAT.glass, 0, 0.065, 0, g, 18); cyl(0.036, 0.032, 0.1, MAT.beer, 0, 0.052, 0, g, 18); return g; }
const TBL_L = V(-1.55, 0, -0.55), TBL_F = V(-0.85, 0, 1.1), TBL_C = V(0.35, 0, -0.2), TBL_R = V(3.55, 0, 1.15);
for (const p of [TBL_L, TBL_F, TBL_C]) { table(p.x, p.z, 0.4, 1.0); glass(p.x + 0.12, 1.025, p.z + 0.05); glass(p.x - 0.14, 1.025, p.z - 0.08); }
table(TBL_R.x, TBL_R.z, 0.42, 0.72); glass(TBL_R.x - 0.15, 0.745, TBL_R.z - 0.05);

// ================================================================== the 8 JUKE machine on its table
const MT = V(1.95, 0, -1.7);
{ const top = box(1.1, 0.05, 0.62, MAT.teak, MT.x, 0.8, MT.z, bar); withOutline(top, 0.005); for (const [dx, dz] of [[-0.5, -0.26], [0.5, -0.26], [-0.5, 0.26], [0.5, 0.26]]) cyl(0.025, 0.025, 0.8, MAT.black, MT.x + dx, 0.4, MT.z + dz, bar, 12); }
const juke = new THREE.Group(); juke.position.set(MT.x - 0.1, 0.825, MT.z - 0.02); bar.add(juke);
{
  const body = box(0.62, 0.36, 0.38, M.std(0x9a5a2a, { roughness: 0.45 }), 0, 0.18, 0, juke); withOutline(body, 0.006);
  const fr = makeBoard(0.6, 0.34, (g, w, h) => {
    g.fillStyle = "#3a2010"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#1a1a1a"; g.beginPath(); g.roundRect(w * 0.05, h * 0.12, w * 0.5, h * 0.36, 10); g.fill(); g.fillStyle = "#555"; g.fillRect(w * 0.1, h * 0.26, w * 0.4, h * 0.06);
    signText(g, "8 JUKE", w * 0.3, h * 0.72, h * 0.2, "#ffd23f", null);
    g.fillStyle = "#c8c8c8"; for (const x of [0.66, 0.8]) { g.beginPath(); g.arc(w * x, h * 0.3, h * 0.07, 0, 7); g.fill(); }
    g.fillStyle = "#222"; g.beginPath(); g.arc(w * 0.78, h * 0.68, h * 0.2, 0, 7); g.fill(); g.fillStyle = "#111"; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y < 10) { g.beginPath(); g.arc(w * 0.78 + x * h * 0.05, h * 0.68 + y * h * 0.05, 3, 0, 7); g.fill(); }
  }, { frame: false, glow: 0.35, parent: juke, res: 0.8 });
  fr.position.set(0, 0.18, 0.19 - 0.03);
  // coin box on top + slot
  const cb = box(0.16, 0.12, 0.14, MAT.chrome, 0.2, 0.42, 0.02, juke); withOutline(cb, 0.004); box(0.07, 0.008, 0.02, MAT.black, 0.2, 0.481, 0.02, juke);
  const lbl = makeBoard(0.14, 0.05, (g, w, h) => { g.fillStyle = "#c81a1a"; g.fillRect(0, 0, w, h); signText(g, "¥100", w / 2, h / 2 + 3, h * 0.62, "#fff", null); }, { frame: false, glow: 0.6, parent: juke, res: 0.25 }); lbl.position.set(0.2, 0.42, 0.093 - 0.03);
}
const playBtn = cyl(0.035, 0.035, 0.03, M.std(0xe82020, { roughness: 0.3, emissive: 0xff2020, emissiveIntensity: 0.3 }), -0.16, 0.375, 0.08, juke, 20);
const slot = V(MT.x - 0.1 - 0.07, 0.825 + 0.25, MT.z - 0.02 + 0.2);   // the cassette slot (world)
// the hand-held mic (rests on the machine, later in the boss's hand) and the cassette
const mic = new THREE.Group(); bar.add(mic);
{ const hdl = cyl(0.022, 0.016, 0.16, MAT.black, 0, -0.08, 0, mic, 16); const hd = mesh(new THREE.SphereGeometry(0.04, 18, 14), MAT.chrome); mic.add(hd); withOutline(hd, 0.003); }
const tape = new THREE.Group(); bar.add(tape);
{ const sh = box(0.13, 0.082, 0.014, M.std(0x1a1a1a, { roughness: 0.3 }), 0, 0, 0, tape); withOutline(sh, 0.003); const lb = makeBoard(0.11, 0.05, (g, w, h) => { g.fillStyle = "#fff4d8"; g.fillRect(0, 0, w, h); g.fillStyle = "#e85a2a"; g.fillRect(0, 0, w, h * 0.3); signText(g, "NO VOCALS", w / 2, h * 0.68, h * 0.34, "#14213d", null); }, { frame: false, glow: 0.5, parent: tape, res: 0.3 }); lb.position.set(0, 0.012, 0.008 - 0.032); for (const s of [-1, 1]) { const r = mesh(new THREE.CircleGeometry(0.012, 12), MAT.chrome); r.position.set(s * 0.028, -0.018, 0.008); tape.add(r); } }
// subscribe button on the machine table + sign
const subBtn = new THREE.Group(); subBtn.position.set(MT.x + 0.38, 0.825, MT.z + 0.16); bar.add(subBtn);
{ const b = cyl(0.09, 0.1, 0.05, MAT.dark, 0, 0.025, 0, subBtn, 28); withOutline(b, 0.004); }
const subDome = mesh(new THREE.SphereGeometry(0.075, 28, 14, 0, PI * 2, 0, PI / 2), M.std(0xe82020, { roughness: 0.25, emissive: 0xff1010, emissiveIntensity: 0.35 })); subDome.position.y = 0.05; subBtn.add(subDome);
const subLabel = makeBoard(0.32, 0.09, (g, w, h) => { g.fillStyle = "#e82020"; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 30); g.fill(); signText(g, "SUBSCRIBE", w / 2, h / 2 + 3, h * 0.6, "#ffffff", null); }, { frame: false, glow: 0.8, parent: subBtn, transparent: true }); subLabel.position.set(0, 0.004, 0.13); subLabel.rotation.x = -1.25;
const subSign = makeBoard(2.2, 0.62, (g, w, h) => { g.fillStyle = "#e82020"; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 60); g.fill(); g.lineWidth = 12; g.strokeStyle = "#ffffff"; g.stroke(); signText(g, "SUBSCRIBED! 🔔", w / 2, h / 2 + 6, h * 0.46, "#ffffff", null); }, { frame: false, glow: 0.9, parent: bar, transparent: true }); subSign.visible = false;

// ================================================================== the rival's booth: trumpet + sign
const RIV = V(3.4, 0, 0.5), RIV_RY = facing(V(3.4, 0, 0.5), V(0.9, 0, -0.9)), rivAz = RIV_RY * 180 / PI;
{ const ch = new THREE.Group(); ch.position.copy(RIV); ch.rotation.y = RIV_RY; bar.add(ch); const st = M.std(0x7a1a1a, { roughness: 0.7 }); box(0.6, 0.12, 0.55, st, 0, 0.42, -0.05, ch); const bk = box(0.6, 0.8, 0.12, st, 0, 0.82, -0.32, ch); withOutline(bk, 0.005); }
const trumpet = new THREE.Group(); bar.add(trumpet);
const bell = new THREE.Group(); trumpet.add(bell);
{ const tb = cyl(0.016, 0.016, 0.34, MAT.brass, 0, 0, 0.12, trumpet, 14); tb.rotation.x = PI / 2; cyl(0.016, 0.016, 0.2, MAT.brass, 0, -0.05, 0.12, trumpet, 14).rotation.x = PI / 2; for (let k = 0; k < 3; k++) cyl(0.014, 0.014, 0.09, MAT.brass, 0, 0.03, 0.06 + k * 0.035, trumpet, 12);
  const mp = cyl(0.012, 0.02, 0.04, MAT.brass, 0, 0, -0.07, trumpet, 12); mp.rotation.x = PI / 2;
  bell.position.set(0, 0, 0.29); const b = mesh(new THREE.CylinderGeometry(0.09, 0.016, 0.16, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0xe8b84a, roughness: 0.22, metalness: 0.9, side: THREE.DoubleSide })); b.rotation.x = PI / 2; b.position.z = 0.08; bell.add(b); }
const SIGNP = V(3.95, 0, -0.45), SIGN_RY = facing(V(3.95, 0, -0.45), V(1.2, 0, 1.6)), signAz = SIGN_RY * 180 / PI;
const easel = new THREE.Group(); easel.position.copy(SIGNP); easel.rotation.y = SIGN_RY; bar.add(easel);
{ for (const s of [-1, 1]) { const l = box(0.04, 1.5, 0.04, MAT.teak, s * 0.38, 0.72, 0.05, easel); l.rotation.z = -s * 0.08; } const bl = box(0.04, 1.5, 0.04, MAT.teak, 0, 0.7, -0.3, easel); bl.rotation.x = 0.3; box(0.9, 0.04, 0.08, MAT.teak, 0, 0.62, 0.1, easel); }
const rivalSign = makeBoard(0.85, 0.65, (g, w, h) => { g.fillStyle = "#fffaf0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#c81a1a"; g.lineWidth = 12; g.strokeRect(12, 12, w - 24, h - 24); signText(g, "REAL MUSIC.", w / 2, h * 0.4, h * 0.15, "#c81a1a", null); signText(g, "NO MACHINES.", w / 2, h * 0.66, h * 0.15, "#14213d", null); }, { frame: true, glow: 0.45, parent: easel });
rivalSign.position.set(0, 1.0, 0.13); rivalSign.rotation.x = -0.06;

// ================================================================== the wall board: what the tape is
const WB = V(3.05, 1.95, BACK + 0.04);
function drawBoard(g, w, h, st) {
  g.fillStyle = "#1e3a2a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8a5a32"; g.lineWidth = 18; g.strokeRect(9, 9, w - 18, h - 18);
  signText(g, "THE TAPE", w / 2, h * 0.14, h * 0.09, "#fff7e0", null);
  const rows = [["DRUMS", "#ff8a3a"], ["PIANO", "#3ab8ff"], ["GUITAR", "#ffd23f"], ["VOICE", "#ff4ab8"]]; const n = +(st || 0);
  rows.forEach(([name, col], i) => {
    const y = h * (0.28 + i * 0.16); signText(g, name, w * 0.2, y + h * 0.04, h * 0.065, "#fff7e0", null);
    g.strokeStyle = "#fff7e0"; g.lineWidth = 4; g.strokeRect(w * 0.36, y - h * 0.035, w * 0.56, h * 0.09);
    if (i < 3 && n >= i + 1) { g.fillStyle = col; for (let x = 0; x < 20; x++) { const bh = h * 0.07 * (0.35 + 0.65 * Math.abs(Math.sin(x * 1.7 + i))); g.fillRect(w * 0.37 + x * w * 0.0275, y + h * 0.01 - bh / 2, w * 0.02, bh); } }
    if (i === 3 && n >= 4) signText(g, n >= 5 ? "YOU! 🎤" : "( empty )", w * 0.64, y + h * 0.035, h * 0.07, n >= 5 ? "#ff8ad8" : "#a8b8a8", null);
  });
  if (n >= 5) signText(g, "= KARAOKE", w / 2, h * 0.93, h * 0.08, "#ffd23f", null);
}
const wallBoard = makeBoard(1.7, 1.15, drawBoard, { frame: false, glow: 0.55, parent: bar, state: "0" }); wallBoard.position.copy(WB);

// ================================================================== effects
const noteFx = makePuffs(16, TEX.glowWhite, 0xff9ad8, THREE.AdditiveBlending); adopt(noteFx, bar);
const coinFx = makePuffs(18, TEX.glowWhite, 0xffd23f, THREE.AdditiveBlending); adopt(coinFx, bar);
const cashFx = makePuffs(18, TEX.glowWhite, 0x8ae88a); adopt(cashFx, bar);
const sparkle = makePuffs(14, TEX.glowWhite, 0xffffff, THREE.AdditiveBlending); adopt(sparkle, bar);
const hissFx = makePuffs(10, TEX.smoke, 0xb8c0d8); adopt(hissFx, bar);
const squeakFx = makePuffs(8, TEX.smoke, 0xe8e0c8); adopt(squeakFx, bar);
const subFx = makePuffs(18, TEX.glowWhite, 0xffd23f, THREE.AdditiveBlending); adopt(subFx, bar);
const patent = makeBoard(1.15, 0.42, (g, w, h) => { g.save(); g.translate(w / 2, h / 2); g.rotate(-0.08); g.strokeStyle = "#e82020"; g.lineWidth = 16; g.strokeRect(-w / 2 + 16, -h / 2 + 16, w - 32, h - 32); signText(g, "NO PATENT", 0, 12, h * 0.42, "#e82020", null); g.restore(); }, { frame: false, glow: 0.9, parent: bar, transparent: true }); patent.visible = false;
const coins = []; for (let k = 0; k < 10; k++) { const c = cyl(0.03, 0.03, 0.008, MAT.brass, 0, 0, 0, bar, 20); c.visible = false; coins.push(c); }

// ================================================================== people
const HERO = V(1.95, 0, -2.38);
const dai = own(makeStick({ shirt: 0x1a1a24, hat: "hair", hatColor: 0x14110f, shoes: 0x1a1a1a, faceBase: { browCol: "#14110f", browW: 14 } }), bar); headband(dai, 0xf4f0e8);
const OWNER = V(1.2, 0, -2.3);
const owner = own(makeStick({ shirt: 0xe8e0d0, apron: 0x2a5ab8, hat: "hair", hatColor: 0x8a8a8a, shoes: 0x3a2a1a, faceBase: { browCol: "#5a5a5a", browW: 15, mustache: true } }), bar);
const BOSS = V(0.55, 0, -0.8), BOSS_SING = V(0.15, 0, -1.6), GRAB = V(1.3, 0, -1.3);
const boss = own(makeStick({ shirt: 0x2a3550, collar: true, tie: 0xc82a2a, hat: "hair", hatColor: 0x1a1410, shoes: 0x111111, belt: 0x111111, faceBase: { browCol: "#1a1410", browW: 14 } }), bar); glasses(boss);
const rival = own(makeStick({ shirt: 0xe8d8a0, vest: 0x5a2a6a, collar: true, bowtie: 0x14110f, hat: "hair", hatColor: 0x14110f, shoes: 0x14110f, faceBase: { browCol: "#14110f", browW: 15, mustache: true } }), bar); glasses(rival, true);
const PATRONS = [V(-1.95, 0, -0.8), V(-1.2, 0, -1.0), V(-1.6, 0, -0.05), V(-1.6, 0, 1.3), V(-2.35, 0, 0.95), V(-2.8, 0, 0.2)];
const COLS = [[0xd8a83a, 0x2a1a10], [0x3a8ab8, 0x1a1a1a], [0xe87a9a, 0x6a3a1a], [0x5aa86a, 0x14110f], [0xe8c840, 0x4a2a14], [0x8a5aa8, 0x2a1a10]];
const crowd = COLS.map(([c, h], i) => own(makeStick(Object.assign({ shirt: c, hat: "hair", hatColor: h, faceBase: { browCol: "#2a1a10", browW: 12 } }, i === 2 || i === 4 ? { dress: c } : {})), bar));
const bossGlass = glass(0, 0, 0);

// ================================================================== story times
const L = (n) => LS(n);
const tSing = (k) => wt("sing", 1, "start", k);
const tChants = wt("chants", 1), tNo1 = wt("no", 1), tStage = wt("stage", 1);
const tDrums = wt("drums", 2), tPiano = wt("piano", 2), tSinger = wt("singer", 2), tJust = wt("just", 2), tTape2 = wt("tape", 2), tVoice2 = wt("voice", 2);
const tFails = wt("fails", 3), tClient = wt("client", 3);
const tGrabbed = wt("grabbed", 4), tPaid = wt("paid", 4), tCassette = wt("cassette", 4);
const tTrust = wt("trust", 5), tTape5 = wt("tape", 5);
const tRival = wt("rival", 6), tSmirked = wt("smirked", 6), tTrumpet6 = wt("trumpet", 6);
const tSign7 = wt("sign", 7), tReal7 = wt("real", 7), tMachines = wt("machines", 7);
const tEmpty = wt("empty", 8), tFree = wt("free", 8);
const tPresses = wt("presses", 9), tPlay = wt("play", 9), tHiss = wt("hiss", 9);
const tKicks = wt("kicks", 10), tGrabs = wt("grabs", 10), tMic = wt("mic", 10), tSings = wt("sings", 10);
const tBadly = wt("badly", 11), tGlor = wt("gloriously", 11), tOff = wt("offkey", 11);
const tCheers = wt("cheers", 12), tLines = wt("lines", 12), tCoins = wt("coins", 12);
const tTrumpet13 = wt("trumpet", 13), tSqueak = wt("squeak", 13);
const tVoice14 = wt("voice", 14), tKaraoke = wt("karaoke", 14);
const tPatented = wt("patented", 15), tMillions = wt("millions", 15);
const tScreams = wt("screams", 16), tTapeEnd = wt("tape", 16, "end");
const tSub = tTapeEnd + 0.9;
const head = (p, y = 1.85) => p.clone().add(V(0, y, 0));
const rivHead = () => RIV.clone().add(V(0, 1.5, 0));
const MUSIC_ON = tKicks - 0.1;

// ================================================================== the camera: ONE take
const take = makeRig([
  K(-0.2, tg(-1.5, 1.7, -0.45), 2.6, 58, 8, 44),
  K(tSing(1), tg(-1.45, 1.7, -0.45), 2.3, 64, 6, 44),
  K(tSing(2) + 0.15, head(BOSS), 2.3, -8, 4, 42),
  K(tChants, head(BOSS), 1.9, -4, 4, 40),
  K(tNo1 - 0.2, tg(0.0, 1.45, -0.6), 4.4, 0, 12, 46),
  K(tStage + 0.2, tg(0, 1.0, -2.8), 3.6, 0, 10, 46),
  K(L(2) - 0.05, tg(0, 0.95, -2.8), 3.1, 4, 9, 44),
  K(tDrums + 0.1, tg(-0.9, 0.85, -2.9), 1.9, 16, 18, 42),
  K(tPiano + 0.1, tg(0.75, 0.95, -3.0), 2.5, -25, 14, 44),
  K(tSinger + 0.1, tg(0, 1.45, -2.45), 1.6, -4, 4, 42),
  K(tJust + 0.35, head(HERO, 1.55), 2.7, -14, 6, 44),
  K(tTape2 + 0.2, HERO.clone().add(V(0.25, 1.72, 0.32)), 1.05, -10, 4, 40),
  K(L(3) - 0.1, HERO.clone().add(V(0.25, 1.72, 0.32)), 0.9, -6, 4, 38),
  K(tFails + 0.4, tg(1.25, 1.55, -1.6), 4.2, -20, 10, 46),
  K(tClient, head(BOSS), 2.5, 22, 6, 42),
  K(L(4) - 0.1, head(BOSS), 2.3, 24, 6, 42),
  K(tGrabbed + 0.2, tg(1.6, 1.65, -2.3), 3.0, 18, 8, 44),
  K(tPaid, tg(1.55, 1.72, -2.3), 2.3, 8, 6, 42),
  K(L(5) - 0.1, tg(1.55, 1.72, -2.3), 2.0, 10, 6, 42),
  K(L(5) + 0.4, head(HERO, 1.82), 2.4, -8, 8, 42),
  K(tTrust + 0.2, slot.clone().add(V(0.05, 0.05, 0)), 1.4, -8, 20, 42),
  K(L(6) - 0.05, slot.clone().add(V(0.05, 0.05, 0)), 1.25, -4, 22, 42),
  K(tRival - 0.1, tg(3.3, 1.3, 0.2), 2.6, rivAz + 40, 12, 48),
  K(tSmirked + 0.2, rivHead(), 3.0, rivAz + 28, 6, 44),
  K(L(7) - 0.1, rivHead(), 2.5, rivAz + 34, 6, 42),
  K(tSign7 + 0.5, SIGNP.clone().add(V(0, 0.85, 0)), 2.6, signAz, 4, 44),
  K(L(8) - 0.1, SIGNP.clone().add(V(0, 0.85, 0)), 2.3, signAz + 4, 4, 44),
  K(L(8) + 0.6, rivHead(), 2.5, rivAz + 48, 8, 44),
  K(L(9) - 0.1, rivHead(), 2.1, rivAz + 54, 8, 42),
  K(tPresses + 0.35, juke.position.clone().add(V(-0.1, 0.3, 0.1)), 1.3, -22, 32, 42),
  K(tPlay + 0.8, tg(1.0, 1.5, -1.0), 4.8, 0, 14, 48),
  K(L(10) - 0.1, tg(1.0, 1.5, -1.0), 4.2, 2, 14, 48),
  K(tKicks + 0.3, tg(1.0, 1.5, -1.0), 4.6, 12, 18, 50),
  K(tGrabs + 0.2, head(GRAB, 1.7), 2.6, 0, 6, 44),
  K(tSings, head(BOSS_SING, 1.8), 2.2, 10, 4, 42),
  K(tBadly + 0.4, head(BOSS_SING, 1.8), 2.0, -14, 4, 42),
  K(tGlor + 0.4, head(BOSS_SING, 1.65), 2.5, 22, 8, 44),
  K(tOff + 0.3, head(BOSS_SING, 1.85), 1.8, 2, 2, 40),
  K(L(12) - 0.1, head(BOSS_SING, 1.85), 1.9, -10, 2, 40),
  K(tCheers + 0.3, tg(0.3, 1.2, -0.3), 6.0, 14, 30, 50),
  K(tCoins + 0.2, tg(1.9, 1.1, -0.3), 5.6, 34, 34, 50),
  K(L(13) + 0.5, rivHead(), 3.2, rivAz + 20, 10, 46),
  K(tTrumpet13 + 0.1, rivHead().add(V(-0.2, -0.1, -0.1)), 2.1, rivAz + 36, 4, 42),
  K(L(14) - 0.1, rivHead(), 1.8, rivAz + 30, 4, 40),
  K(L(14) + 0.5, WB, 2.9, 0, 3, 44),
  K(L(15) - 0.1, WB, 2.5, 0, 3, 44),
  K(L(15) + 0.5, head(HERO, 1.75), 2.6, -6, 8, 44),
  K(L(16) - 0.1, head(HERO, 1.75), 2.3, -2, 8, 44),
  K(tScreams, tg(0.8, 1.45, -1.2), 4.6, 8, 16, 48),
  K(tTapeEnd - 0.3, tg(1.7, 1.5, -1.9), 3.0, 6, 10, 46),
  K(tSub - 0.1, tg(2.0, 1.35, -2.0), 2.5, 4, 12, 46),
  K(DUR, tg(1.9, 1.5, -2.0), 3.4, 2, 12, 48),
]);
const mood = moodTrack([[0, "bar"], [tPlay, "bar"], [tPlay + 0.5, "hiss"], [MUSIC_ON, "hiss"], [MUSIC_ON + 0.4, "party"], [DUR + 1, "party"]]);

// ================================================================== the whole story on one timeline
function chantPose(t, i, k = 1) { const ph = Math.sin(t * 11 + i * 1.3); return { rh: [0.25, 1.9 + 0.14 * ph * k, 0.2], lh: [-0.3, 1.0, 0.15], lean: -0.05 + 0.04 * ph }; }
function frame(t) {
  [noteFx, coinFx, cashFx, sparkle, hissFx, squeakFx, subFx].forEach(hide); coins.forEach((c) => (c.visible = false));
  patent.visible = false; subSign.visible = false; subDome.position.y = 0.05;
  const party = clamp((t - MUSIC_ON) / 0.4);
  partyLights.forEach((l, i) => { const a = t * 1.6 + i * 2.1; l.position.set(1.0 + Math.cos(a) * 2.2, 2.4, -0.6 + Math.sin(a) * 1.8); l.intensity = 7 * party; partySpots[i].position.set(l.position.x, 2.9, l.position.z); partySpots[i].material.opacity = 0.35 * party; });
  const hissDim = sstep(tPlay + 0.2, tPlay + 0.6, t) * (1 - party);
  neonLight.intensity = 6 * (1 - 0.6 * hissDim); warmLight.intensity = 5 * (1 - 0.6 * hissDim); spotGlow.material.opacity = 0.28 * (1 - 0.7 * hissDim);
  lanterns.forEach((g, i) => (g.material.opacity = 0.4 + 0.15 * Math.sin(t * 3 + i)));

  // the wall board fills on line 14
  redrawBoard(wallBoard, String(t < L(14) ? 0 : t < tVoice14 - 0.3 ? 3 : t < tKaraoke - 0.1 ? 4 : 5));

  // Daisuke
  poseAt(dai, HERO, 0, {});
  let tapePos = null;
  if (t < tJust) { dai.pose(P({ rh: [0.28, 1.1, 0.25], lh: [-0.25, 0.95, 0.3] })); tapePos = dai.handWorld("r").add(V(0, 0.05, 0.03)); face(dai, t, 0.3, { eyes: "dot", mouth: "flat", brow: -0.2, look: { x: -0.6, y: 0 } }); }
  else if (t < L(5) + 0.3) { const up = easeOut(clamp((t - tJust) / 0.35)); dai.pose(P({ rh: [0.28, lerp(1.1, 1.72, up), lerp(0.25, 0.32, up)], lh: [-0.25, 0.95, 0.3] })); tapePos = dai.handWorld("r").add(V(0, 0.06, 0.03)); face(dai, t, 0.3, t > tGrabbed ? { eyes: "dot", mouth: "flat", brow: 0, look: { x: 0, y: -0.6 } } : { eyes: "squint", mouth: "smirk", brow: 0.2 }); }
  else if (t < L(6) + 0.3) { const u = easeIO(clamp((t - (L(5) + 0.3)) / 0.6)); const a = slot.clone().add(V(0.1, 0.12, 0.05)); const b = slot.clone().add(V(0.02, 0.01, 0.02)); const hw = new THREE.Vector3().lerpVectors(HERO.clone().add(V(0.28, 1.72, 0.32)), u < 0.7 ? a : b, u); dai.pose(P({ rh: toL(dai, hw), lh: [-0.25, 0.95, 0.3], lean: 0.15 * u })); tapePos = hw.clone().add(V(0, 0.04 * (1 - u), 0)); face(dai, t, 0.3, { eyes: "dot", mouth: "flat", brow: -0.1, look: { x: 0, y: -0.8 } }); }
  else if (t < L(9)) { dai.pose(P({ rh: [0.25, 0.9, 0.35], lh: [-0.25, 0.9, 0.35] })); face(dai, t, 0.3, { eyes: "dot", mouth: "flat", brow: 0.1 }); }
  else if (t < MUSIC_ON) { const btn = juke.localToWorld(playBtn.position.clone().add(V(0, 0.05, 0))); const press = sstep(tPresses - 0.1, tPresses + 0.15, t); dai.pose(P({ rh: [0.25, 0.9, 0.35], lh: toL(dai, new THREE.Vector3().lerpVectors(HERO.clone().add(V(-0.25, 0.9, 0.35)), btn, press)), lean: 0.2 * press })); playBtn.position.y = 0.375 - (t > tPlay ? 0.012 : 0); face(dai, t, 0.3, t > tHiss - 0.3 ? { eyes: "dot", mouth: "flat", brow: 0.3, sweat: true } : { eyes: "dot", mouth: "flat", brow: 0 }); }
  else if (t < L(15)) { const ph = Math.sin(t * 8); dai.pose(P({ rh: [0.3, 1.15 + 0.1 * ph, 0.3], lh: [-0.3, 1.15 - 0.1 * ph, 0.3], nod: 0.15 * ph })); face(dai, t, 0.3, { eyes: "happy", mouth: "grin", brow: 0.4 }); }
  else if (t < L(16)) { dai.pose(P({ rh: [0.42, 1.3, 0.25], lh: [-0.42, 1.3, 0.25], tilt: 0.15 })); face(dai, t, 0.3, { eyes: "dot", mouth: "smile", brow: 0.6 }); }
  else {
    const reach = sstep(tSub - 0.3, tSub - 0.02, t), press = t > tSub ? Math.max(0, 1 - (t - tSub) / 0.25) : 0;
    const bw = subBtn.localToWorld(V(0, 0.12 - 0.04 * press, 0)); subDome.position.y = 0.05 - 0.035 * press;
    dai.pose(P({ lh: [-0.3, 1.2, 0.3], rh: new THREE.Vector3().fromArray([0.3, 1.2, 0.3]).lerp(new THREE.Vector3(...toL(dai, bw)), reach).toArray(), lean: 0.2 * reach }));
    face(dai, t, 0.3, t > tSub ? { eyes: "happy", mouth: "grin", brow: 0.6 } : t > tTapeEnd - 0.3 ? { eyes: "wink", mouth: "grin", brow: 0.5 } : { eyes: "happy", mouth: "smile", brow: 0.4 });
  }
  if (tapePos && t < L(6) + 0.3) { tape.visible = true; tape.position.copy(tapePos); tape.rotation.set(t < L(5) + 0.3 ? 0 : -PI / 2 * easeIO(clamp((t - (L(5) + 0.4)) / 0.4)), 0, 0); } else tape.visible = false;

  // the owner: wrings his hands, grabs the collar, then dances once the music hits
  if (t < tGrabbed - 0.1) { const ph = Math.sin(t * 9); poseAt(owner, OWNER, 0.15, { rh: [0.06, 1.15 + 0.03 * ph, 0.35], lh: [-0.06, 1.15 - 0.03 * ph, 0.35] }); face(owner, t, 0.5, { eyes: "wide", mouth: "teeth", brow: 1.0, sweat: true, look: { x: -0.4, y: 0 } }); }
  else if (t < L(5) + 0.4) {
    poseAt(owner, OWNER, PI / 2 - 0.15, {}); const chest = dai.root.localToWorld(V(0, 1.42, 0.17)); const sh = t > tPaid - 0.1 ? 0.035 * Math.sin(t * 22) : 0;
    owner.pose(P({ lh: toL(owner, chest.clone().add(V(-0.05, sh, -0.07))), rh: toL(owner, chest.clone().add(V(-0.05, sh, 0.07))), lean: 0.08, turn: -0.2 }));
    face(owner, t, 0.5, t > tPaid - 0.1 && t < L(5) ? { eyes: "wide", mouth: Math.floor(t * 9) % 2 ? "shout" : "teeth", brow: -1.0, sweat: true } : { eyes: "wide", mouth: "teeth", brow: 1.0, sweat: true });
  } else if (t < MUSIC_ON) { poseAt(owner, OWNER, 0.2, { rh: [0.2, 1.6, 0.3], lh: [-0.2, 1.6, 0.3] }); face(owner, t, 0.5, t > tHiss - 0.2 ? { eyes: "wide", mouth: "o", brow: 1, sweat: true } : { eyes: "squint", mouth: "frown", brow: -0.6 }); }
  else { const ph = Math.sin(t * 9); poseAt(owner, OWNER, 0.2, t > L(16) ? chantPose(t, 7) : { rh: [0.35, 1.5 + 0.15 * ph, 0.2], lh: [-0.35, 1.5 - 0.15 * ph, 0.2], hipX: 0.04 * ph }); face(owner, t, 0.5, { eyes: "happy", mouth: "grin", brow: 0.5 }); }

  // the boss: frozen with a drink, then grabs the mic and sings
  if (t < tGrabs - 0.9) {
    const ry = facing(BOSS, V(-0.6, 0, 1.5)); poseAt(boss, BOSS, ry, { rh: [0.22, 1.25, 0.35], lh: [-0.3, 0.98, 0.1] });
    bossGlass.position.copy(boss.handWorld("r")).add(V(0, -0.07, 0)); bossGlass.visible = true;
    face(boss, t, 0.7, t < L(3) ? { eyes: "wide", mouth: "wavy", brow: 1.0, sweat: true, blush: true } : t < MUSIC_ON ? { eyes: "squint", mouth: "frown", brow: -0.7, blush: true } : { eyes: "big", mouth: "o", brow: 0.8, blush: true });
    if (t > L(3) && t < L(4)) boss.pose(P({ rh: [0.1, 1.28, 0.3], lh: [-0.1, 1.24, 0.32] }));
    mic.position.copy(juke.localToWorld(V(-0.28, 0.4, 0.05))); mic.rotation.set(0, 0, PI / 2);
  } else {
    const u1 = clamp((t - (tGrabs - 0.9)) / 0.85), u2 = clamp((t - (tGrabs + 0.1)) / Math.max(0.4, tSings - 0.15 - (tGrabs + 0.1)));
    const u = u2; const p = u1 < 1 ? new THREE.Vector3().lerpVectors(BOSS, GRAB, easeIO(u1)) : new THREE.Vector3().lerpVectors(GRAB, BOSS_SING, easeIO(u2));
    const ry = u1 < 1 ? facing(BOSS, GRAB) : u2 < 1 ? facing(GRAB, BOSS_SING) : facing(BOSS_SING, V(0.2, 0, 2.5));
    poseAt(boss, p, ry, {}); bossGlass.visible = true; bossGlass.position.copy(TBL_C).add(V(0.25, 1.025, 0.15));
    if (u < 1) { boss.pose(walkPose(t * 8, 1)); if (t < tGrabs + 0.05) { mic.position.copy(juke.localToWorld(V(-0.28, 0.4, 0.05))); mic.rotation.set(0, 0, PI / 2); } else { boss.pose(P({ rh: [0.25, 1.4, 0.3] })); mic.position.copy(boss.handWorld("r")).add(V(0, 0.08, 0)); mic.rotation.set(0, 0, 0); } }
    else {
      const ph = Math.sin(t * 7), glor = t > tGlor - 0.1 && t < tOff - 0.1;
      boss.pose(P({ rh: [0.1, 1.75, 0.36], lh: glor ? [-0.6, 1.85, 0.1] : [-0.3, 1.1 + 0.1 * ph, 0.2], lean: glor ? -0.18 : -0.06 + 0.04 * ph, tilt: 0.08 * ph }));
      mic.position.copy(boss.handWorld("r")).add(V(0, 0.08, 0)); mic.rotation.set(-0.5, ry, 0);
      const fx = t < tBadly ? { eyes: "closed", mouth: "shout", brow: 0.6, blush: true } : t < tGlor - 0.1 ? { eyes: "squint", mouth: "wavy", brow: -0.8, blush: true } : t < tOff - 0.1 ? { eyes: "closed", mouth: "shout", brow: 1.0, blush: true } : t < L(12) ? { eyes: "squint", mouth: "teeth", brow: -1.0, sweat: true, blush: true } : { eyes: "happy", mouth: Math.floor(t * 8) % 2 ? "shout" : "grin", brow: 0.6, blush: true };
      face(boss, t, 0.7, fx);
      if (t > tSings - 0.1) burst(noteFx, t, tSings - 0.1, mic.position.clone().add(V(0, 0.15, 0.2)), { life: 1.2, spread: 0.6, rise: 0.8, size: 0.08, op: 1, stagger: 2.5 });
    }
  }

  // the patrons: chant, freeze at the hiss, wince at "badly", cheer, line up with coins, chant again
  const Q = (k) => { const a = -0.1 - k * 0.36; return V(MT.x + Math.sin(a) * 1.1, 0, MT.z + Math.cos(a) * 1.1); };
  crowd.forEach((c, i) => {
    const p0 = PATRONS[i], ry0 = facing(p0, BOSS);
    if (t < L(2)) { poseAt(c, p0, ry0, chantPose(t, i)); face(c, t, 0.2 + i * 0.3, { eyes: "happy", mouth: Math.floor(t * 9 + i) % 2 ? "shout" : "grin", brow: 0.5 }); }
    else if (t < tPlay) { poseAt(c, p0, ry0, t < L(4) ? chantPose(t, i, 0.4) : { rh: [0.25, 1.0, 0.25], lh: [-0.25, 1.0, 0.25] }); face(c, t, 0.2 + i * 0.3, t < L(4) ? { eyes: "happy", mouth: "grin", brow: 0.3 } : { eyes: "dot", mouth: "flat", brow: 0.2, look: { x: 0.6, y: 0 } }); }
    else if (t < MUSIC_ON) { poseAt(c, p0, facing(p0, MT), {}); face(c, t, 0.2 + i * 0.3, { eyes: "big", mouth: "o", brow: 0.8 }); }
    else if (t < L(12)) { const wince = t > tBadly - 0.1 && t < tGlor - 0.1 || t > tOff - 0.1; poseAt(c, p0, facing(p0, BOSS_SING), wince ? { rh: [0.18, 1.85, 0.12], lh: [-0.18, 1.85, 0.12] } : chantPose(t, i, 0.6)); face(c, t, 0.2 + i * 0.3, wince ? { eyes: "closed", mouth: "teeth", brow: -0.8 } : { eyes: "happy", mouth: "grin", brow: 0.5 }); }
    else if (t < L(14) + 0.2) {
      const u = clamp((t - (tLines - 0.4 + i * 0.12)) / 1.1), q = Q(i), p = new THREE.Vector3().lerpVectors(p0, q, easeIO(u));
      const cheer = t < tLines - 0.4; poseAt(c, p, u > 0 && u < 1 ? facing(p0, q) : u >= 1 ? facing(q, MT) : facing(p0, BOSS_SING), cheer ? { rh: [0.3, 1.95, 0.1], lh: [-0.3, 1.95, 0.1] } : { rh: [0.18, 1.3, 0.35], lh: [-0.3, 1.0, 0.15] });
      if (u > 0 && u < 1) c.pose(walkPose(t * 8 + i, 1));
      face(c, t, 0.2 + i * 0.3, { eyes: "happy", mouth: "grin", brow: 0.5 });
      if (u >= 1 && i < coins.length) { coins[i].visible = true; coins[i].position.copy(c.handWorld("r")).add(V(0, 0.04, 0)); coins[i].rotation.set(PI / 2, t * 3 + i, 0); }
    } else { const q = Q(i), p = new THREE.Vector3().lerpVectors(q, p0, easeIO(clamp((t - (L(14) + 0.2)) / 0.8))); poseAt(c, p, facing(p, BOSS_SING), t > L(16) ? chantPose(t, i) : { rh: [0.2, 1.05, 0.25], lh: [-0.2, 1.05, 0.25] }); if (t < L(14) + 1.0) c.pose(walkPose(t * 8 + i, 1)); face(c, t, 0.2 + i * 0.3, { eyes: "happy", mouth: Math.floor(t * 9 + i) % 2 ? "shout" : "grin", brow: 0.5 }); }
  });
  if (t > tCoins - 0.1 && t < L(14)) burst(coinFx, t, tCoins - 0.1, juke.position.clone().add(V(0.2, 0.5, 0.1)), { life: 0.8, spread: 0.3, rise: 0.5, size: 0.05, op: 1, stagger: 1.0 });
  if (t > tCheers - 0.1 && t < tCheers + 1.6) burst(sparkle, t, tCheers - 0.1, V(0.3, 2.2, -0.4), { life: 1.0, spread: 1.6, rise: 0.4, size: 0.1, op: 1, stagger: 0.4 });

  // the rival: smug with his trumpet, then the sad squeak
  const sad = t > tSqueak - 0.15;
  const blow = t > tTrumpet13 - 0.2 && t < tSqueak + 0.6;
  const raise = blow;
  poseAt(rival, RIV, RIV_RY, { hipY: 0.5, lean: -0.22, lf: [-0.14, 0.05, 0.5], rf: [0.14, 0.05, 0.55], kpoleL: [0, 1, 0.4], kpoleR: [0, 1, 0.4], rh: raise ? [0.07, 1.42, 0.5] : [0.16, 1.02, 0.36], lh: raise ? [-0.02, 1.4, 0.6] : (t > L(7) && t < L(8) ? [-0.55, 1.4, 0.45] : [-0.1, 1.0, 0.38]) });
  const rf = sad ? { eyes: "dot", mouth: "wavy", brow: 1.0, sweat: true } : blow ? { eyes: "closed", mouth: "o", brow: 0.4 } : t > L(8) && t < L(9) ? { eyes: "happy", mouth: Math.floor(t * 9) % 2 ? "grin" : "talkA", brow: 0.6 } : t > MUSIC_ON && t < L(13) ? { eyes: "dot", mouth: "frown", brow: 0.5 } : { eyes: "smug", mouth: "smirk", brow: 0.5 };
  face(rival, t, 0.6, rf);
  if (t > L(8) && t < L(9)) rival.torso.rotation.x = -0.22 - 0.07 * Math.abs(Math.sin(t * 12));
  const hm = rival.handWorld("r").add(rival.handWorld("l")).multiplyScalar(0.5);
  if (raise) { const mouth = rival.root.localToWorld(V(0, 1.5, 0.45)); trumpet.position.copy(mouth); trumpet.lookAt(rival.root.localToWorld(V(0, 1.42, 1.5))); }
  else { trumpet.position.copy(hm).add(V(0, 0.02, 0)); trumpet.lookAt(rival.root.localToWorld(V(0.6, 1.0, 0.9))); }
  bell.rotation.x = sad ? lerp(0, 0.9, easeOut(clamp((t - (tSqueak - 0.15)) / 0.4))) : 0; bell.scale.setScalar(blow && !sad ? 1 + 0.15 * Math.sin(t * 30) : 1);
  if (sad && t < tSqueak + 1.2) burst(squeakFx, t, tSqueak - 0.1, trumpet.localToWorld(V(0, -0.05, 0.4)), { life: 0.9, spread: 0.15, rise: 0.2, size: 0.12, op: 0.8, stagger: 0.3 });

  // hiss puffs out of the machine
  if (t > tPlay && t < MUSIC_ON) burst(hissFx, t, tPlay + 0.2, juke.position.clone().add(V(0.15, 0.25, 0.25)), { life: 1.2, spread: 0.15, rise: 0.35, size: 0.12, op: 0.35, stagger: 1.3 });
  // no patent: the stamp slams and the money flies off past him
  if (t > L(15) - 0.1 && t < L(16)) { showPop(patent, t, tPatented - 0.1, 0.62); patent.position.copy(HERO).add(V(0.0, 2.55, 0.35)); patent.lookAt(take(t).pos); burst(cashFx, t, tMillions - 0.3, juke.position.clone().add(V(0.0, 0.5, 0.1)), { life: 1.1, spread: 2.0, rise: 0.7, size: 0.09, op: 1, stagger: 0.7, flatZ: 0.3 }); }
  if (t > tKaraoke - 0.1 && t < L(15)) burst(sparkle, t, tKaraoke - 0.1, WB.clone().add(V(0, 0, 0.2)), { life: 0.8, spread: 0.9, rise: 0.2, size: 0.08, op: 1, stagger: 0.3 });
  // subscribe ending
  if (t > tSub) burst(subFx, t, tSub, subBtn.position.clone().add(V(0, 0.15, 0)), { life: 0.9, spread: 0.6, rise: 0.7, size: 0.08, op: 1, stagger: 0.3 });

  const c0 = take(t);
  showPop(subSign, t, tSub + 0.05, 0.5); subSign.position.set(c0.look.x, c0.look.y + 0.72, c0.look.z + 0.3); subSign.lookAt(c0.pos);
  let c = { pos: c0.pos, look: c0.look, fov: c0.fov };
  [[tSing(0), 0.06], [tSing(1), 0.07], [tSing(2), 0.1], [tStage, 0.06], [tDrums, 0.05], [tPiano, 0.05], [tSinger, 0.06], [tVoice2, 0.06], [tFails, 0.06], [tGrabbed, 0.08], [tCassette, 0.06], [tTape5, 0.06], [tSmirked, 0.06], [tMachines, 0.06], [tFree, 0.06], [tPlay, 0.06], [tHiss, 0.08], [tKicks, 0.1], [tSings, 0.06], [tBadly, 0.06], [tOff, 0.08], [tCheers, 0.06], [tCoins, 0.05], [tSqueak, 0.1], [tKaraoke, 0.08], [tPatented, 0.06], [tSub, 0.08]].forEach(([tp, a]) => (c = pulse(c, t, tp - 0.04, a)));
  return { ...c, mood: mood(t), center: V(0.5, 0, -0.8), shadow: 6 };
}

// ================================================================== thumbnail (?thumb)
const THUMB = new URLSearchParams(location.search).has("thumb");
function thumbText() {
  const g = octx; g.save(); g.textAlign = "center"; g.lineJoin = "round";
  const line = (txt, y, size, fill, stroke = "#14110f", sw = 0.2, rot = 0) => { g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, sans-serif`; g.lineWidth = size * sw; g.strokeStyle = stroke; g.strokeText(txt, 0, 0); g.fillStyle = fill; g.fillText(txt, 0, 0); g.restore(); };
  line("NO BAND.", H * 0.09, 120, "#ffffff");
  line("NO SINGER.", H * 0.16, 120, "#ffd23f");
  line("JUST A TAPE 🎤", H * 0.235, 96, "#ff8ad8", "#14110f", 0.2, -0.04);
  g.restore();
}
const thumbSeg = { t0: -1, t1: 1e9, show: [bar], flash: 0, push: 0, hand: 0, setup: (t) => { const c = frame(tSings + 0.4); return { ...c, ...FR(head(BOSS_SING, 1.6), 3.0, 14, 6, 46) }; } };

installFrames({
  segments: THUMB ? [thumbSeg] : [{ t0: -1, t1: DUR + 1, show: [bar], setup: (t) => { const c = frame(t); if (window.DBGCAM) Object.assign(c, window.DBGCAM()); return c; }, push: 0 }],
  allSets: [bar], flash: false, post: THUMB ? thumbText : null,
  warm: THUMB || new URLSearchParams(location.search).has("nowarm") ? [] : [0.3, 1.5, 3, 5, 7, 9.8, 12, 15.5, 19, 20.3, 22.5, 25, 28, 32, 34, 36, 38.5, 40, 41.5, 43.5, 47, 50, 53, 56, 60, 62],
});
