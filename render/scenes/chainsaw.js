// "Why Chainsaws Were Invented" Short.
// Places: a pine forest (a lumberjack, a giant tree that falls), a Scottish street at night (late 1700s),
// a candlelit surgery (two doctors, a fireplace with a stork stuck in it - the family-friendly stand-in for the
// stuck baby - a workbench, a drawer, the 1840s ether doctor), a 1920s workshop and a chain diagram.
// Cold open: the chainsaw roaring at the tree; the ending lands on the stork + baby and loops back.
import {
  THREE, RoundedBoxGeometry, W, H, TL, DUR, clamp, lerp, sstep, easeIO, easeOut, easeIn, V, vl, mulberry, popIn, wt, LS, LE,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS, drawFace,
  makeStick, blinkAt, talking, signText, makeBoard, glowSprite, makePuffs, burst, hidePool,
  P, walkPose, cam, makeRig, installFrames, octx,
} from "../lib/core.js";

const rnd2 = mulberry(1788);
const RR = (a, b) => a + (b - a) * rnd2();
const PI = Math.PI;

// ================================================================== moods
Object.assign(MOODS, {
  forest: { top: 0x5a9ad6, bot: 0xe2eedc, sun: 0xfff0d0, sunI: 2.6, sunDir: [7, 12, 6], hemiS: 0xd0e8ff, hemiG: 0x4a5a2a, hemiI: 1.0, fog: 0xc8dcd0, fogN: 25, fogF: 110, exp: 1.0, sunSky: [0.5, 0.5, -1], stars: 0 },
  scotNight: { top: 0x0c1430, bot: 0x2a3a6a, sun: 0xa8b8ff, sunI: 0.9, sunDir: [6, 12, 8], hemiS: 0x7080c0, hemiG: 0x2a2420, hemiI: 0.75, fog: 0x1a2240, fogN: 30, fogF: 120, exp: 1.2, sunSky: [0.3, 0.6, -1], stars: 0.8 },
  candle: { top: 0x2a1a10, bot: 0x4a2a18, sun: 0xffd8a0, sunI: 1.4, sunDir: [-4, 10, 6], hemiS: 0xffd0a0, hemiG: 0x3a2418, hemiI: 0.75, fog: 0x2a1a10, fogN: 20, fogF: 60, exp: 1.15, sunSky: [0, 1, 0], stars: 0 },
  candleDim: { top: 0x1a1008, bot: 0x2a1a10, sun: 0xffc890, sunI: 1.0, sunDir: [-4, 10, 6], hemiS: 0xd8a878, hemiG: 0x2a1810, hemiI: 0.55, fog: 0x1a1008, fogN: 20, fogF: 60, exp: 1.12, sunSky: [0, 1, 0], stars: 0 },
  clinic: { top: 0xe8f0f4, bot: 0xf4f8f8, sun: 0xfff8f0, sunI: 2.2, sunDir: [-4, 10, 6], hemiS: 0xf0f8ff, hemiG: 0x8a8070, hemiI: 1.15, fog: 0xe8eef0, fogN: 20, fogF: 60, exp: 1.0, sunSky: [0, 1, 0], stars: 0 },
  shop: { top: 0x6a5a48, bot: 0xd8c0a0, sun: 0xffe0b0, sunI: 2.1, sunDir: [-6, 10, 8], hemiS: 0xffe8c8, hemiG: 0x5a4430, hemiI: 1.0, fog: 0xc8b090, fogN: 20, fogF: 60, exp: 1.02, sunSky: [0, 1, 0], stars: 0 },
  blue: { top: 0x10203e, bot: 0x1c3460, sun: 0xfff0d8, sunI: 2.0, sunDir: [4, 10, 8], hemiS: 0xa8c0ff, hemiG: 0x1a2440, hemiI: 1.0, fog: 0x14264a, fogN: 30, fogF: 90, exp: 1.05, sunSky: [0, 0.8, -1], stars: 0 },
});

// ================================================================== textures + materials
const T = {};
T.forest = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#5a6a34"; g.fillRect(0, 0, w, h); speckle(g, w, h, 1400, ["#4a5a2a", "#6a7a3e", "#7a5a34", "#3e4e24"], 2, 9, 0.5); }, [18, 18]);
T.brick = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#6a5a50"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < w; x += 64) { g.fillStyle = ["#9a4a32", "#8a3e2a", "#a85a3e"][(x + y) % 3 === 0 ? 0 : (x / 64) % 2 ? 1 : 2]; g.fillRect(x + 3, y + 3, 58, 26); } }, [3, 3]);
T.stone = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#7a7468"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 40) for (let x = (y / 40) % 2 ? -30 : 0; x < w; x += 60) { g.fillStyle = ["#8a8478", "#6e6a60", "#9a9488"][((x + y) / 20) % 3 | 0]; g.fillRect(x + 3, y + 3, 54, 34); } }, [2, 2]);
T.cobble = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#3a3632"; g.fillRect(0, 0, w, h); speckle(g, w, h, 260, ["#5a564e", "#6a665c", "#4a4640"], 8, 14, 0.9); }, [10, 4]);
T.plaster = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#d8c8a8"; g.fillRect(0, 0, w, h); speckle(g, w, h, 300, ["#c8b898", "#e4d6b8"], 4, 16, 0.3); }, [3, 2]);
T.grid = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#16294c"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(120,170,255,0.35)"; g.lineWidth = 2; for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); } }, [12, 12]);
T.bark = canvasTex(128, 256, (g, w, h) => { g.fillStyle = "#6a4a30"; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 10) { g.fillStyle = ["#5a3a24", "#7a5636", "#4a3020"][(x / 10) % 3]; g.fillRect(x, 0, 6, h); } }, [3, 2]);
const MAT = {
  wood: new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xb08050, roughness: 0.75 }),
  darkWood: new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0x5a3820, roughness: 0.75 }),
  brick: new THREE.MeshStandardMaterial({ map: T.brick, roughness: 0.9 }),
  stone: new THREE.MeshStandardMaterial({ map: T.stone, roughness: 0.95 }),
  plaster: new THREE.MeshStandardMaterial({ map: T.plaster, roughness: 0.95 }),
  bark: new THREE.MeshStandardMaterial({ map: T.bark, roughness: 0.9 }),
  brass: M.std(0xc8a050, { roughness: 0.35, metalness: 0.7 }),
  steel: M.std(0xc8ccd4, { roughness: 0.3, metalness: 0.7 }),
  dark: M.std(0x1a1a1e, { roughness: 0.6 }),
  orange: M.std(0xe8742a, { roughness: 0.45 }),
  pine: M.std(0x2e5a34, { roughness: 0.9, flatShading: true }),
  pine2: M.std(0x3a6a3a, { roughness: 0.9, flatShading: true }),
  cloth: M.std(0xa8d0f0, { roughness: 0.9 }),
  white: M.std(0xf6f4ee, { roughness: 0.6 }),
  sawdust: M.std(0xe8c890, { roughness: 1 }),
  glass: M.std(0x9ad0c8, { roughness: 0.15, transparent: true, opacity: 0.7 }),
};
const own = (ch, parent) => { scene.remove(ch.root); parent.add(ch.root); return ch; };
const adopt = (pool, parent) => pool.forEach((p) => { scene.remove(p.s); parent.add(p.s); });
const face = (ch, t, seed, f) => ch.setFace(Object.assign({}, f, blinkAt(t, seed) && !f.eyes ? { eyes: "closed" } : {}), f.look || { x: 0, y: 0 });
const FR = (tg, d, az, el, fov = 46) => { const a = az * PI / 180, e = el * PI / 180; return cam(tg.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d)), tg.clone(), fov); };
const Y = V(0, 1, 0);
function punch(c, t, tp, amt = 0.2, dur = 0.12) { if (t > tp) c.fov *= 1 - amt * easeOut((t - tp) / dur); return c; }
function zoomIn(c, t, t0, amt = 0.3, dur = 0.28) { const u = clamp((t - t0) / dur); c.fov *= 1 + amt * (1 - easeOut(u)); return c; }
function whip(c, t, t0, dir = 1, amt = 0.35, dur = 0.24) {
  const u = clamp((t - t0) / dur); const k = (1 - easeOut(u)) * amt * dir; if (k === 0) return c;
  const d = c.look.clone().sub(c.pos); const right = d.clone().cross(Y).normalize();
  c.look = c.look.clone().add(right.multiplyScalar(d.length() * k)); return c;
}
function poseAt(ch, pos, ry, base) { ch.root.visible = true; const pr = ch.root.parent; if (pr && pr !== scene && pos.distanceTo(pr.position) < pos.length()) pos = pos.clone().sub(pr.position); ch.root.position.copy(pos); ch.root.rotation.set(0, ry, 0); ch.root.updateMatrixWorld(true); ch.pose(P(base)); }
function label(text, w, parent, col = "#ffd23f", ink = "#14213d", size = 0.46) {
  const b = makeBoard(w, 0.5, (g, cw, ch) => { g.fillStyle = col; g.beginPath(); g.roundRect(4, 4, cw - 8, ch - 8, 50); g.fill(); g.lineWidth = 10; g.strokeStyle = ink; g.stroke(); signText(g, text, cw / 2, ch / 2 + 5, ch * size, ink, null); }, { frame: false, glow: 0.55, transparent: true, parent });
  b.visible = false; return b;
}
function showPop(b, t, t0, s = 1) { const p = popIn(t, t0, 0.3); b.visible = p > 0.01; b.scale.setScalar(Math.max(0.01, p) * s); return p; }

// ---------------- a chain loop on a bar (in the XY plane, bar along x). update(phase in metres)
function makeChainBar(len, r, n, tooth, barMat, toothMat, parent) {
  const g = new THREE.Group(); parent.add(g);
  const bar = mesh(new RoundedBoxGeometry(len + 2 * r, 2 * r * 0.92, r * 0.35, 3, r * 0.9), barMat); g.add(bar); withOutline(bar, r * 0.06);
  const PER = 2 * len + 2 * PI * r;
  const teeth = [];
  for (let i = 0; i < n; i++) { const t = mesh(new THREE.BoxGeometry(tooth, tooth * 0.9, r * 0.5), toothMat); g.add(t); const tip = mesh(new THREE.ConeGeometry(tooth * 0.45, tooth * 0.9, 4), toothMat); tip.position.set(tooth * 0.25, tooth * 0.75, 0); tip.rotation.z = -0.5; t.add(tip); teeth.push(t); }
  const at = (s) => {
    s = ((s % PER) + PER) % PER;
    if (s < len) return [-len / 2 + s, r, 0];
    s -= len; if (s < PI * r) { const a = s / r; return [len / 2 + Math.sin(a) * r, Math.cos(a) * r, -a]; }
    s -= PI * r; if (s < len) return [len / 2 - s, -r, -PI];
    s -= len; const a = s / r; return [-len / 2 - Math.sin(a) * r, -Math.cos(a) * r, -PI - a];
  };
  g.userData.update = (ph) => teeth.forEach((t, i) => { const [x, y, a] = at(i * PER / n + ph); t.position.set(x, y, 0); t.rotation.z = a; });
  g.userData.update(0);
  return g;
}
// ---------------- the modern chainsaw: body at origin, bar forward along +z
function makeChainsaw(parent, s = 1) {
  const g = new THREE.Group(); parent.add(g); g.scale.setScalar(s);
  const body = mesh(new RoundedBoxGeometry(0.24, 0.26, 0.42, 3, 0.05), MAT.orange); body.position.set(0, 0, -0.05); g.add(body); withOutline(body, 0.008);
  box(0.25, 0.08, 0.3, MAT.dark, 0, -0.12, -0.05, g);
  const th = mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 16, PI), MAT.dark); th.position.set(0, 0.13, 0.0); th.rotation.y = PI / 2; g.add(th);
  const rh = box(0.05, 0.05, 0.22, MAT.dark, 0, 0.06, -0.32, g);
  const cb = makeChainBar(0.62, 0.055, 26, 0.03, MAT.steel, MAT.dark, g); cb.rotation.y = -PI / 2; cb.position.set(0, -0.02, 0.5);
  const guard = box(0.02, 0.2, 0.03, MAT.dark, 0, 0.12, 0.16, g);
  g.userData = { chain: cb, frontHandle: V(-0.02, 0.24, 0.0), rearHandle: V(0, 0.08, -0.32) };
  return g;
}
// ---------------- the little hand-cranked saw (1780s): brass bar + chain + crank wheel
function makeCrankSaw(parent, s = 1) {
  const g = new THREE.Group(); parent.add(g); g.scale.setScalar(s);
  const cb = makeChainBar(0.3, 0.035, 18, 0.02, MAT.brass, MAT.steel, g); cb.rotation.y = -PI / 2; cb.position.set(0, 0, 0.18);
  const hnd = cyl(0.025, 0.03, 0.16, MAT.darkWood, 0, 0, -0.06, g, 10); hnd.rotation.x = PI / 2;
  const wheel = new THREE.Group(); wheel.position.set(0.06, 0, 0.02); g.add(wheel);
  const wd = cyl(0.045, 0.045, 0.02, MAT.brass, 0, 0, 0, wheel, 16); wd.rotation.z = PI / 2;
  const arm = box(0.012, 0.09, 0.015, MAT.brass, 0.02, 0.045, 0, wheel); const knob = cyl(0.012, 0.012, 0.05, MAT.darkWood, 0.045, 0.085, 0, wheel, 8); knob.rotation.z = PI / 2;
  g.userData = { chain: cb, wheel, grip: V(0, 0, -0.08), knob: V(0.07, 0.085, 0.02) };
  return g;
}
// ---------------- the stork with a baby bundle
function makeStork(parent) {
  const root = new THREE.Group(); parent.add(root);
  const wm = M.std(0xf8f8f4, { roughness: 0.7 }), bk = M.std(0xf08a30, { roughness: 0.5 }), blk = M.std(0x1a1a1a);
  const body = mesh(new THREE.SphereGeometry(0.3, 20, 14), wm); body.scale.set(0.85, 0.8, 1.3); body.position.set(0, 1.05, -0.05); root.add(body); withOutline(body, 0.014);
  const neckG = new THREE.Group(); neckG.position.set(0, 1.2, 0.25); root.add(neckG);
  const nk = cyl(0.06, 0.08, 0.55, wm, 0, 0.25, 0, neckG, 10); nk.rotation.x = 0.25;
  const head = new THREE.Group(); head.position.set(0, 0.56, 0.08); neckG.add(head);
  const hd = mesh(new THREE.SphereGeometry(0.12, 16, 12), wm); head.add(hd); withOutline(hd, 0.01);
  const beak = mesh(new THREE.ConeGeometry(0.04, 0.42, 10), bk); beak.rotation.x = PI / 2; beak.position.set(0, -0.03, 0.3); head.add(beak);
  for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.025, 8, 6), blk); e.position.set(s * 0.08, 0.04, 0.07); head.add(e); }
  const wings = [];
  for (const s of [-1, 1]) {
    const wg = new THREE.Group(); wg.position.set(s * 0.2, 1.12, -0.05); root.add(wg);
    const wgm = mesh(new THREE.SphereGeometry(0.28, 14, 10), wm); wgm.scale.set(0.25, 0.55, 1.2); wgm.position.set(s * 0.05, -0.02, 0); wg.add(wgm);
    const tip = mesh(new THREE.SphereGeometry(0.18, 12, 8), blk); tip.scale.set(0.22, 0.4, 0.9); tip.position.set(s * 0.05, -0.04, -0.3); wg.add(tip);
    wg.userData.s = s; wings.push(wg);
  }
  for (const s of [-1, 1]) { cyl(0.015, 0.015, 0.8, bk, s * 0.1, 0.4, -0.05, root, 6); box(0.08, 0.02, 0.14, bk, s * 0.1, 0.01, 0.0, root); }
  // the bundle hangs from the beak tip
  const bundle = new THREE.Group(); bundle.position.set(0, -0.08, 0.42); head.add(bundle);
  cyl(0.008, 0.008, 0.12, M.std(0xffffff), 0, -0.04, 0, bundle, 5);
  const bag = mesh(new THREE.SphereGeometry(0.16, 16, 12), MAT.cloth); bag.scale.set(1, 0.9, 0.85); bag.position.y = -0.22; bundle.add(bag); withOutline(bag, 0.01);
  const knot = mesh(new THREE.SphereGeometry(0.05, 10, 8), MAT.cloth); knot.position.y = -0.08; bundle.add(knot);
  const cv = document.createElement("canvas"); cv.width = cv.height = 512; const ftex = new THREE.CanvasTexture(cv); ftex.colorSpace = THREE.SRGBColorSpace;
  const babyFace = mesh(new THREE.CircleGeometry(0.1, 20), new THREE.MeshBasicMaterial({ map: ftex })); babyFace.position.set(0, -0.22, 0.137); bundle.add(babyFace);
  let fk = ""; const setBaby = (f) => { const k = JSON.stringify(f); if (k === fk) return; fk = k; const g = cv.getContext("2d"); drawFace(g, Object.assign({ eyes: "happy", mouth: "smile", brow: 0, blush: true }, f), { x: 0, y: 0 }); g.globalCompositeOperation = "destination-over"; g.fillStyle = "#f8dcc4"; g.fillRect(0, 0, 512, 512); g.globalCompositeOperation = "source-over"; ftex.needsUpdate = true; };
  setBaby({});
  root.traverse((o) => { if (o.isMesh && !o.userData.isOutline) o.castShadow = true; });
  return {
    root, head, neckG, bundle, setBaby,
    pose(flap = 0, neck = 0, sway = 0) { wings.forEach((w) => { w.rotation.z = w.userData.s * (0.1 + 1.1 * flap); }); neckG.rotation.x = neck; bundle.rotation.x = sway - neck; head.rotation.x = -neck * 0.5; },
  };
}

// ================================================================== 1. the forest (origin)
const forest = new THREE.Group(); scene.add(forest);
{
  const gr = mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: T.forest, roughness: 1 }), false, true); gr.rotation.x = -PI / 2; forest.add(gr);
  for (let k = 0; k < 70; k++) {
    const a = RR(0, PI * 2), r = RR(7, 30); const x = Math.cos(a) * r, z = Math.sin(a) * r - 6;
    if (z > 4 && Math.abs(x) < 8) continue;
    if (Math.hypot(x - 6.5, z + 4.5) < 2.6 || Math.hypot(x - 2.0, z + 0.5) < 3.0 || Math.hypot(x - 6.0, z - 0.5) < 3.5) continue;
    const tr = new THREE.Group(); tr.position.set(x, 0, z); forest.add(tr); const s = RR(0.8, 1.6); tr.scale.setScalar(s);
    cyl(0.12, 0.18, 1.6, MAT.bark, 0, 0.8, 0, tr, 8);
    for (let j = 0; j < 3; j++) { const c = mesh(new THREE.ConeGeometry(1.3 - j * 0.3, 1.6, 8), j % 2 ? MAT.pine2 : MAT.pine); c.position.y = 1.9 + j * 0.85; tr.add(c); }
  }
  for (let k = 0; k < 6; k++) { const st = cyl(0.35, 0.4, 0.35, MAT.bark, -6 + k * 2.6, 0.17, 3 + (k % 2) * 1.5, forest, 12); const top = cyl(0.33, 0.33, 0.01, MAT.sawdust, -6 + k * 2.6, 0.355, 3 + (k % 2) * 1.5, forest, 12); }
}
// the giant tree: pivot at the cut (y 0.45), falls toward +x
const GT = V(0, 0, -1.2);
const stump = cyl(0.62, 0.7, 0.45, MAT.bark, GT.x, 0.225, GT.z, forest, 18); cyl(0.6, 0.6, 0.01, MAT.sawdust, GT.x, 0.455, GT.z, forest, 18);
const treeG = new THREE.Group(); treeG.position.set(GT.x + 0.6, 0.45, GT.z); forest.add(treeG);
{
  const tr = cyl(0.55, 0.62, 7.5, MAT.bark, -0.6, 3.75, 0, treeG, 16); withOutline(tr, 0.02);
  for (let j = 0; j < 5; j++) { const c = mesh(new THREE.ConeGeometry(2.8 - j * 0.45, 2.4, 10), j % 2 ? MAT.pine2 : MAT.pine); c.position.set(-0.6, 5.0 + j * 1.3, 0); treeG.add(c); }
}
const lumber = own(makeStick({ shirt: 0xc8302a, straps: 0x2a3a6a, belt: 0x2a1a10, hat: "cap", hatColor: 0x2a6a3a, shoes: 0x3a2a1a, faceBase: { mustache: true, browCol: "#3a2010", browW: 13 } }), forest);
const saw1 = makeChainsaw(lumber.root, 1.0);
const jacks = [0x2a5a9a, 0x8a5a2a, 0x3a7a4a, 0x7a3a6a].map((c, i) => own(makeStick({ shirt: c, straps: i % 2 ? 0x2a2a2a : undefined, hat: ["cap", "hair", "bowler", "cap"][i], hatColor: [0xc8302a, 0x3a2410, 0x2a2a2a, 0xe8b840][i], faceBase: { mustache: i % 2 === 0, browCol: "#2a1a10" } }), forest));
const chips = makePuffs(18, TEX.smoke, 0xe8c890); adopt(chips, forest);
const dustF = makePuffs(14, TEX.smoke, 0xc8b898); adopt(dustF, forest);
const lumber2 = own(makeStick({ shirt: 0x2a5a9a, straps: 0x2a2a2a, hat: "cap", hatColor: 0xe8742a, faceBase: { mustache: true } }), forest);
const saw2 = makeChainsaw(lumber2.root, 1.0);
const T2 = V(6.5, 0, -4.5);
{ const tr = new THREE.Group(); tr.position.copy(T2); forest.add(tr); cyl(0.32, 0.38, 4.5, MAT.bark, 0, 2.25, 0, tr, 12); for (let j = 0; j < 4; j++) { const c = mesh(new THREE.ConeGeometry(2.0 - j * 0.4, 1.9, 9), j % 2 ? MAT.pine2 : MAT.pine); c.position.y = 3.3 + j * 1.0; tr.add(c); } }

// ================================================================== 2. a Scottish street at night, late 1700s
const SCP = V(0, 0, 300);
const street = new THREE.Group(); street.position.copy(SCP); scene.add(street);
{
  const gr = mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ map: T.cobble, roughness: 1 }), false, true); gr.rotation.x = -PI / 2; street.add(gr);
  const rm = M.std(0x3a3a44, { roughness: 0.85 });
  for (let k = 0; k < 6; k++) {
    const h = new THREE.Group(); h.position.set(-7.5 + k * 3.0, 0, -3); street.add(h); const hh = 3.6 + (k % 3) * 0.6;
    box(2.9, hh, 3, MAT.stone, 0, hh / 2, 0, h);
    const rf = box(3.1, 0.18, 3.4, rm, 0, hh + 0.55, 0, h); const rf2 = mesh(new THREE.CylinderGeometry(0.01, 1.75, 1.1, 4), rm); rf2.rotation.y = PI / 4; rf2.scale.set(1.25, 1, 1.4); rf2.position.y = hh + 0.55; h.add(rf2);
    box(0.5, 1.4, 0.5, MAT.stone, 0.8, hh + 1.0, -0.4, h);
    for (const x of [-0.8, 0.8]) { const wnd = mesh(new THREE.PlaneGeometry(0.55, 0.75), new THREE.MeshBasicMaterial({ color: k % 2 && x > 0 ? 0x2a2a3a : 0xffc870 }), false, false); wnd.position.set(x, hh * 0.62, 1.51); h.add(wnd); }
    box(0.7, 1.6, 0.05, MAT.darkWood, 0, 0.8, 1.51, h);
    const s = glowSprite(0xffb050, 0.9, TEX.glowWarm, h); s.position.set(-0.8, hh * 0.62, 1.6); s.material.opacity = 0.45;
  }
  const lp = new THREE.Group(); lp.position.set(2.2, 0, 0.6); street.add(lp); cyl(0.05, 0.06, 2.6, MAT.dark, 0, 1.3, 0, lp, 8); const lb = box(0.22, 0.3, 0.22, MAT.glass, 0, 2.7, 0, lp); const lg = glowSprite(0xffc060, 1.4, TEX.glowWarm, lp); lg.position.y = 2.7;
  const pl = new THREE.PointLight(0xffb060, 10, 9, 1.4); pl.position.set(2.2, 2.6, 0.6); street.add(pl);
  const moon = mesh(new THREE.SphereGeometry(1.2, 20, 14), new THREE.MeshBasicMaterial({ color: 0xf2ecd0 }), false, false); moon.position.set(-6, 14, -30); street.add(moon); const mg = glowSprite(0xd8e0ff, 7, TEX.glowWhite, street); mg.position.copy(moon.position);
}
const scotSign = makeBoard(2.3, 0.85, (g, w, h) => { g.fillStyle = "#1e2a4a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#e8d8a8"; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); signText(g, "SCOTLAND", w / 2, h * 0.36, h * 0.3, "#f2e8c8", null); signText(g, "LATE 1700s", w / 2, h * 0.7, h * 0.24, "#ffd23f", null); }, { frameMat: MAT.darkWood, glow: 0.65, parent: street });
scotSign.position.set(-0.8, 3.7, 1.2);
cyl(0.05, 0.05, 3.3, MAT.darkWood, -0.8, 1.65, 1.15, street, 6);
const smoke = makePuffs(14, TEX.smoke, 0x9a9aa8); adopt(smoke, street);
const walker = own(makeStick({ shirt: 0x3a5a3a, vest: 0x2a2a2a, hat: "top", hatColor: 0x1a1a1a, faceBase: { mustache: true } }), street);

// ================================================================== 3. the candlelit surgery (fireplace, bench, drawer, door)
const SP = V(300, 0, 0);
const surg = new THREE.Group(); surg.position.copy(SP); scene.add(surg);
const FP_W = 0.9, FP_H = 0.95; // fireplace opening
{
  const fl = mesh(new THREE.PlaneGeometry(14, 12), new THREE.MeshStandardMaterial({ map: TEX.planks, roughness: 0.8, color: 0x9a7a5a }), false, true); fl.rotation.x = -PI / 2; surg.add(fl);
  box(14, 4, 0.2, MAT.plaster, 0, 2, -3.1, surg);
  for (const s of [-1, 1]) box(0.2, 4, 8, MAT.plaster, s * 5.5, 2, 0.9, surg);
  box(14, 0.2, 0.25, MAT.darkWood, 0, 0.1, -2.95, surg);
  // fireplace surround (the inner ring of bricks is separate so it can be cut away)
  box(2.6, 2.3, 0.3, MAT.brick, 0, 1.15, -2.92, surg).visible = false;
  const sur = new THREE.Group(); sur.position.set(0, 0, -2.85); surg.add(sur);
  // outer surround pieces around a 1.5 x 1.35 hole
  box(0.55, 2.3, 0.3, MAT.brick, -1.025, 1.15, 0, sur); box(0.55, 2.3, 0.3, MAT.brick, 1.025, 1.15, 0, sur); box(1.5, 0.95, 0.3, MAT.brick, 0, 1.825, 0, sur);
  const mant = box(2.9, 0.14, 0.5, MAT.darkWood, 0, 1.6, 0.12, sur); withOutline(mant, 0.008);
  const back = mesh(new THREE.PlaneGeometry(1.5, 1.35), new THREE.MeshBasicMaterial({ color: 0x120a06 }), false, false); back.position.set(0, 0.675, -0.1); sur.add(back);
  for (let k = 0; k < 2; k++) { const c = new THREE.Group(); c.position.set(-0.9 + k * 1.8, 1.67, 0.15); sur.add(c); cyl(0.04, 0.04, 0.22, MAT.white, 0, 0.11, 0, c, 8); const f = glowSprite(0xffb050, 0.4, TEX.glowWarm, c); f.position.y = 0.28; }
  // door on the left part of the back wall + a sconce
  box(1.1, 2.2, 0.1, MAT.darkWood, -3.4, 1.1, -2.98, surg); const knob = mesh(new THREE.SphereGeometry(0.05, 8, 6), MAT.brass); knob.position.set(-3.0, 1.05, -2.9); surg.add(knob);
  box(1.3, 0.1, 0.14, MAT.darkWood, -3.4, 2.25, -2.95, surg);
  const sc = new THREE.Group(); sc.position.set(-2.4, 1.8, -2.95); surg.add(sc); cyl(0.035, 0.035, 0.18, MAT.white, 0, 0.09, 0.08, sc, 8); const sf = glowSprite(0xffb050, 0.45, TEX.glowWarm, sc); sf.position.set(0, 0.25, 0.08);
  // workbench on the right
  const wb = box(1.8, 0.08, 0.8, MAT.wood, 2.9, 0.95, -2.3, surg); withOutline(wb, 0.006); for (const sx of [2.1, 3.7]) for (const sz of [-2.6, -2.0]) box(0.07, 0.95, 0.07, MAT.darkWood, sx, 0.475, sz, surg);
  for (let k = 0; k < 6; k++) { const tl = box(0.03, 0.25, 0.01, MAT.steel, 2.3 + k * 0.22, 1.9, -2.98, surg); tl.rotation.z = RR(-0.2, 0.2); }
  box(1.6, 0.6, 0.04, MAT.darkWood, 2.9, 1.9, -3.0, surg);
  // drawer cabinet between the door and the fireplace
  box(1.0, 1.0, 0.55, MAT.darkWood, -1.95, 0.5, -2.7, surg);
  // a bed with a closed curtain on the right wall (implied, never shown inside)
  const cur = mesh(new THREE.PlaneGeometry(2.4, 2.6), M.std(0x8a3a3a, { side: THREE.DoubleSide, roughness: 0.9 })); cur.position.set(5.35, 1.3, 0.5); cur.rotation.y = -PI / 2; surg.add(cur);
}
const drawerG = new THREE.Group(); drawerG.position.set(-1.95, 0.72, -2.42); surg.add(drawerG);
{ box(0.85, 0.3, 0.5, MAT.wood, 0, 0, -0.2, drawerG); const k = mesh(new THREE.SphereGeometry(0.04, 8, 6), MAT.brass); k.position.set(0, 0, 0.06); drawerG.add(k); }
const cobweb = mesh(new THREE.CircleGeometry(0.35, 8, 0, PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, side: THREE.DoubleSide })); cobweb.position.set(-2.44, 1.0, -2.42); surg.add(cobweb);
// inner brick ring around the 0.9 x 0.95 opening, cut away in J
const ring = [];
{
  const add = (x, y, w, h) => { const b = box(w, h, 0.3, MAT.brick, x, y, -2.85, surg); withOutline(b, 0.004); ring.push(b); };
  for (let k = 0; k < 6; k++) { add(-0.6, 0.11 + k * 0.22, 0.3, 0.21); add(0.6, 0.11 + k * 0.22, 0.3, 0.21); }
  for (let k = 0; k < 3; k++) add(-0.3 + k * 0.3, 1.18, 0.29, 0.34);
}
const fireLight = new THREE.PointLight(0xffb060, 16, 9, 1.3); fireLight.position.set(0.5, 2.4, 0.8); surg.add(fireLight);
const candleL = new THREE.PointLight(0xffa050, 8, 6, 1.4); candleL.position.set(-2.4, 2.0, -2.2); surg.add(candleL);
const stork = makeStork(surg);
const crankSaw = makeCrankSaw(surg, 1.0);
const knife = new THREE.Group(); { box(0.012, 0.012, 0.09, MAT.darkWood, 0, 0, -0.04, knife); const bl = box(0.008, 0.02, 0.07, MAT.steel, 0, 0, 0.04, knife); } surg.add(knife); knife.scale.setScalar(3);
const parts = [];
{ const fr = cyl(0.03, 0.03, 0.16, MAT.darkWood, 0, 0, 0, surg, 8); fr.rotation.x = PI / 2; parts.push(fr); const bar = box(0.36, 0.06, 0.02, MAT.brass, 0, 0, 0, surg); parts.push(bar); const ch = new THREE.Group(); for (let k = 0; k < 10; k++) { const l = mesh(new THREE.TorusGeometry(0.02, 0.006, 6, 10), MAT.steel); l.position.x = -0.18 + k * 0.04; l.rotation.y = (k % 2) * PI / 2; ch.add(l); } surg.add(ch); parts.push(ch); const wl = cyl(0.045, 0.045, 0.02, MAT.brass, 0, 0, 0, surg, 16); wl.rotation.x = PI / 2; parts.push(wl); }
const aitken = own(makeStick({ shirt: 0x2a3a5a, vest: 0x8a6a3a, collar: true, tie: 0xf6f4ee, tails: true, hat: "hair", hatColor: 0xeceae4, shoes: 0x1a1a1a, faceBase: { browCol: "#9a9a9a", browW: 12 } }), surg);
const jeffray = own(makeStick({ shirt: 0x5a2a2a, vest: 0x2a2a2a, collar: true, tie: 0xf6f4ee, tails: true, hat: "hair", hatColor: 0xe4e0d8, shoes: 0x1a1a1a, faceBase: { browCol: "#9a9a9a", browW: 12, mustache: false } }), surg);
for (const d of [aitken, jeffray]) { const tail = mesh(new THREE.SphereGeometry(0.09, 10, 8), M.std(0xeceae4)); tail.position.set(0, 0.0, -0.36); d.headG.add(tail); const bow = mesh(new THREE.SphereGeometry(0.05, 8, 6), M.std(0x1a1a1a)); bow.scale.set(1.6, 0.8, 0.6); bow.position.set(0, 0.06, -0.42); d.headG.add(bow); }
const husband = own(makeStick({ shirt: 0x6a5a3a, vest: 0x3a2a1a, hat: "hair", hatColor: 0x5a3a1a, faceBase: { browCol: "#3a2010" } }), surg);
const midwife = own(makeStick({ shirt: 0x6a7a8a, dress: 0x6a7a8a, apron: 0xf2f0ea, hat: "bonnet", hatColor: 0xf2f0ea, faceBase: { blush: true } }), surg);
const etherDoc = own(makeStick({ shirt: 0x1a1a24, vest: 0x5a5a64, collar: true, bowtie: 0x8a1a1a, hat: "hair", hatColor: 0x2a2018, faceBase: { mustache: true, browCol: "#2a2018" } }), surg);
const ether = new THREE.Group(); surg.add(ether);
{ const b = cyl(0.09, 0.1, 0.28, MAT.glass, 0, 0.14, 0, ether, 14); cyl(0.04, 0.04, 0.08, MAT.glass, 0, 0.32, 0, ether, 10); cyl(0.045, 0.045, 0.05, MAT.darkWood, 0, 0.38, 0, ether, 10); }
const etherLabel = makeBoard(0.3, 0.12, (g, w, h) => { g.fillStyle = "#f4ecd6"; g.fillRect(0, 0, w, h); signText(g, "ETHER", w / 2, h / 2 + 4, h * 0.62, "#1a3a6a", null); }, { frame: false, glow: 0.4, parent: ether });
etherLabel.position.set(0, 0.15, 0.1);
const sketch = makeBoard(1.0, 0.75, (g, w, h) => {
  g.fillStyle = "#efe4c8"; g.fillRect(0, 0, w, h); g.strokeStyle = "#3a2a1a"; g.lineWidth = 8; g.lineJoin = "round";
  g.beginPath(); g.roundRect(w * 0.14, h * 0.36, w * 0.72, h * 0.28, h * 0.14); g.stroke();
  for (let k = 0; k < 13; k++) { const x = w * 0.18 + k * w * 0.05; g.beginPath(); g.moveTo(x, h * 0.36); g.lineTo(x + w * 0.02, h * 0.29); g.lineTo(x + w * 0.035, h * 0.36); g.stroke(); g.beginPath(); g.moveTo(x, h * 0.64); g.lineTo(x + w * 0.015, h * 0.71); g.lineTo(x + w * 0.035, h * 0.64); g.stroke(); }
  g.fillStyle = "#3a2a1a"; g.font = `700 ${h * 0.1}px Fredoka`; g.textAlign = "center"; g.fillText("chain of teeth?", w / 2, h * 0.16); g.fillText("→ → →", w / 2, h * 0.9);
}, { frameMat: MAT.darkWood, glow: 0.5, parent: surg });
const lblNoAnes = label("NO ANESTHESIA!", 2.0, surg, "#ffb3a8", "#4a0e0e", 0.44);
const lblAitken = label("JOHN AITKEN", 1.8, surg, "#fff2c8", "#14213d", 0.42);
const lblJeffray = label("JAMES JEFFRAY", 1.9, surg, "#fff2c8", "#14213d", 0.4);
const bulb = new THREE.Group(); surg.add(bulb);
{ const b = mesh(new THREE.SphereGeometry(0.14, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff2a0 })); bulb.add(b); withOutline(b, 0.01); cyl(0.06, 0.07, 0.09, MAT.steel, 0, -0.15, 0, bulb, 10); const gl = glowSprite(0xffe070, 1.0, TEX.glowWarm, bulb); gl.material.opacity = 0.7; }
const spark = makePuffs(20, TEX.glowWhite, 0xfff0b0, THREE.AdditiveBlending); adopt(spark, surg);
const brickDust = makePuffs(16, TEX.smoke, 0xb88a6a); adopt(brickDust, surg);

// ================================================================== 4. the 1920s workshop
const WP = V(-300, 0, 0);
const shop = new THREE.Group(); shop.position.copy(WP); scene.add(shop);
{
  const fl = mesh(new THREE.PlaneGeometry(14, 12), M.std(0x6a6258, { roughness: 1 }), false, true); fl.rotation.x = -PI / 2; shop.add(fl);
  box(14, 4.5, 0.2, MAT.brick, 0, 2.25, -3, shop);
  const wb = box(3.0, 0.1, 1.0, MAT.wood, 0, 0.95, -1.6, shop); withOutline(wb, 0.006); for (const sx of [-1.4, 1.4]) for (const sz of [-1.95, -1.25]) box(0.08, 0.95, 0.08, MAT.darkWood, sx, 0.475, sz, shop);
  for (let k = 0; k < 4; k++) { const gear = mesh(new THREE.TorusGeometry(0.25 + k * 0.05, 0.05, 6, 12), MAT.steel); gear.position.set(-2.8 + k * 0.6, 2.6 + (k % 2) * 0.4, -2.88); shop.add(gear); }
  const lamp = cyl(0.25, 0.08, 0.25, M.std(0x2a4a2a), 0, 3.2, -1.4, shop, 14); const lg = glowSprite(0xffe0a0, 1.4, TEX.glowWarm, shop); lg.position.set(0, 3.0, -1.4);
  const pl = new THREE.PointLight(0xffe0b0, 12, 8, 1.3); pl.position.set(0, 3.0, -1.0); shop.add(pl);
}
const cal = makeBoard(1.2, 1.4, (g, w, h) => { g.fillStyle = "#f4ecd6"; g.fillRect(0, 0, w, h); g.fillStyle = "#c8302a"; g.fillRect(0, 0, w, h * 0.3); signText(g, "1920s", w / 2, h * 0.16, h * 0.18, "#fff", null); g.fillStyle = "#3a3a3a"; for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) g.fillRect(w * 0.08 + c * w * 0.12, h * 0.38 + r * h * 0.11, w * 0.08, h * 0.07); }, { frame: false, glow: 0.45, parent: shop });
cal.position.set(1.25, 2.55, -2.88); cal.scale.setScalar(0.8);
const engineer = own(makeStick({ shirt: 0x5a7aa8, straps: 0x2a3a5a, hat: "cap", hatColor: 0x3a3a3a, shoes: 0x2a2a2a, faceBase: { mustache: true, browCol: "#2a1a10" } }), shop);
const bigSaw = new THREE.Group(); shop.add(bigSaw);
const bigBar = makeChainBar(0.9, 0.07, 30, 0.035, MAT.steel, MAT.dark, bigSaw); bigBar.position.set(0.7, 0, 0);
const engine = new THREE.Group(); bigSaw.add(engine);
{ const b = mesh(new RoundedBoxGeometry(0.55, 0.42, 0.4, 3, 0.05), MAT.orange); engine.add(b); withOutline(b, 0.008); for (let k = 0; k < 5; k++) box(0.02, 0.3, 0.42, MAT.dark, -0.18 + k * 0.08, 0.05, 0, engine); const ex = cyl(0.04, 0.04, 0.2, MAT.steel, -0.2, 0.28, 0.1, engine, 8); const sm = cyl(0.06, 0.06, 0.08, MAT.dark, 0.1, 0.25, 0, engine, 10); }
engine.position.set(0, 0.06, 0);
const exhaust = makePuffs(10, TEX.smoke, 0x8a8a8a); adopt(exhaust, shop);

// ================================================================== 5. the chain diagram
const DP = V(0, 0, -300);
const diag = new THREE.Group(); diag.position.copy(DP); scene.add(diag);
{
  const fl = mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: T.grid, roughness: 0.8 }), false, true); fl.rotation.x = -PI / 2; diag.add(fl);
  const bd = mesh(new THREE.CylinderGeometry(14, 14, 20, 48, 1, true, PI * 0.6, PI * 0.8), new THREE.MeshStandardMaterial({ map: T.grid, roughness: 0.9, side: THREE.BackSide }), false, false); bd.position.set(0, 10, 6); diag.add(bd);
}
const dBar = makeChainBar(2.4, 0.42, 30, 0.2, MAT.steel, M.std(0xe8742a, { roughness: 0.4, emissive: 0x803010, emissiveIntensity: 0.3 }), diag); dBar.position.set(0, 1.9, 0);
const log = new THREE.Group(); diag.add(log); { const l = cyl(0.55, 0.55, 2.0, MAT.bark, 0, 0, 0, log, 18); l.rotation.x = PI / 2; const e = cyl(0.53, 0.53, 0.02, MAT.sawdust, 0, 0, 1.0, log, 18); e.rotation.x = PI / 2; }
log.position.set(0, 0.55, 0.4);
const lblTeeth = label("TINY TEETH", 1.7, diag, "#ffd23f", "#14213d", 0.48); lblTeeth.position.set(0, 3.0, 0.3);
const lblLoop = label("MOVING LOOP", 1.8, diag, "#9ef08a", "#14213d", 0.46); lblLoop.position.set(0, 3.65, 0.3);
const arrows = [];
for (let k = 0; k < 2; k++) { const a = new THREE.Group(); const sh = box(0.5, 0.08, 0.04, M.std(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 }), 0, 0, 0, a); const hd = mesh(new THREE.ConeGeometry(0.12, 0.22, 3), M.std(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 })); hd.rotation.z = -PI / 2 * (k ? -1 : 1); hd.position.x = k ? -0.32 : 0.32; a.add(hd); a.position.set(0, k ? 1.15 : 2.65, 0.3); diag.add(a); arrows.push(a); }
const chewChips = makePuffs(16, TEX.smoke, 0xe8c890); adopt(chewChips, diag);

// ================================================================== story times
const tThey1 = wt("they", 1), tBabies1 = wt("babies", 1);
const t1700 = wt("1700s", 2);
const tDanger = wt("dangerous", 3), tAnes3 = wt("anesthesia", 3);
const tStuck = wt("stuck", 4), tWiden = wt("widen", 4);
const tTools = wt("tools", 5), tKnife = wt("knife", 5), tSteady = wt("steady", 5);
const tAitken = wt("aitken", 6), tJeffray = wt("jeffray", 6), tIdea = wt("idea", 6);
const tTeeth7 = wt("teeth", 7);
const tBuild = wt("build", 8), tSaw8 = wt("saw", 8), tChain8 = wt("chain", 8);
const tCr1 = wt("crank", 9), tCr2 = wt("crank", 9, "start", 1), tCr3 = wt("crank", 9, "start", 2);
const tFaster = wt("faster", 10), tCleaner = wt("cleaner", 10), tCuts = wt("cuts", 10);
const tWorks = wt("works", 11), tThrilled = wt("thrilled", 11);
const tRight = wt("right", 12), tNot = wt("not", 12);
const tAnes13 = wt("anesthesia", 13), tSafer = wt("safer", 13);
const tNobody = wt("nobody", 14), tAnymore = wt("anymore", 14);
const t1920 = wt("1920s", 15), tEngine = wt("engine", 15);
const tCutting = wt("cutting", 16), tSeconds = wt("seconds", 16);
const tTeeth17 = wt("teeth", 17), tLoop = wt("loop", 17), tChew = wt("chewing", 17);
const tGreatest = wt("greatest", 18);
const tDoctors19 = wt("doctors", 19);
const tRoaring = wt("roaring", 20);
const tDelivery = wt("delivery", 21), tBabies21 = wt("babies", 21);
const CUT = (n) => LS(n) - 0.1;
const C_A2 = tThey1 - 0.1;
const tFall = tSeconds - 0.55; // the giant tree starts to fall

// ================================================================== helpers per set
const FW = (x, y, z) => V(x, y, z);
const SW = (x, y, z) => SP.clone().add(V(x, y, z));
function forestBase(t) {
  [lumber, lumber2, ...jacks].forEach((c) => (c.root.visible = false)); hidePool(chips); hidePool(dustF);
  treeG.rotation.set(0, 0, 0); treeG.visible = true; stump.visible = true;
}
// lumberjack sawing at the giant tree (stands at -x side of the trunk, facing +x)
const LJ = V(-1.4, 0, -0.85), LJ_RY = PI / 2 + 0.25;
function sawing(t, ch, saw, pos, ry, rev = 1, lean = 0.25) {
  const jig = 0.015 * Math.sin(t * 60) * rev;
  saw.position.set(0.0, 0.62 + jig, 0.42); saw.rotation.set(0.35, 0, 0);
  saw.updateMatrix();
  const fh = saw.userData.frontHandle.clone().applyMatrix4(saw.matrix), rh = saw.userData.rearHandle.clone().applyMatrix4(saw.matrix);
  poseAt(ch, pos, ry, { lean, hipY: 0.7, lf: [-0.2, 0.04, 0.12], rf: [0.2, 0.04, -0.1], lh: fh.toArray(), rh: rh.toArray(), nod: 0.1 });
  saw.userData.chain.userData.update(t * 2.5 * rev);
}
function treeFall(t) { const u = easeIn(sstep(tFall, tFall + 1.05, t)); treeG.rotation.z = -u * PI / 2 * 0.985; return u; }

function surgBase(t) {
  [aitken, jeffray, husband, midwife, etherDoc].forEach((c) => (c.root.visible = false));
  stork.root.visible = false; crankSaw.visible = false; crankSaw.scale.setScalar(1); knife.visible = false; parts.forEach((p) => (p.visible = false));
  ether.visible = false; sketch.visible = false; bulb.visible = false; cobweb.visible = false;
  [lblNoAnes, lblAitken, lblJeffray].forEach((b) => (b.visible = false));
  ring.forEach((b) => { b.visible = true; b.scale.setScalar(1); });
  drawerG.position.z = -2.42; hidePool(spark); hidePool(brickDust);
  stork.setBaby({}); fireLight.intensity = 16;
}
// the stork stuck in the fireplace: head + neck out of the opening, bundle dangling
function storkStuck(t, wiggle = 1) {
  stork.root.visible = true; stork.root.position.set(0, -0.35, -3.25); stork.root.rotation.set(0, 0, 0);
  const w = Math.sin(t * 14) * wiggle;
  stork.pose(0.15 + 0.12 * Math.abs(w), 0.65 + 0.05 * w, 0.2 * w);
  stork.root.rotation.z = 0.05 * w;
}
// the stork free in the room, flapping, bundle swinging
function storkFree(t, pos, ry, hop = 0) { stork.root.visible = true; stork.root.position.copy(pos).add(V(0, hop, 0)); stork.root.rotation.set(0, ry, 0); const f = Math.abs(Math.sin(t * 9)); stork.pose(f, -0.1, 0.25 * Math.sin(t * 4)); }
// doctor holding the crank saw (right hand on the grip, left on the crank knob)
function holdCrank(t, d, pos, ry, cranking = 0, extra = {}) {
  crankSaw.visible = true; scene.remove(crankSaw); d.root.add(crankSaw);
  crankSaw.position.set(0.05, 1.05, 0.42); crankSaw.rotation.set(0, 0, 0);
  const ang = t * 10 * cranking; crankSaw.userData.wheel.rotation.x = ang;
  crankSaw.updateMatrix();
  const grip = crankSaw.userData.grip.clone().applyMatrix4(crankSaw.matrix);
  const kn = V(0.07, 0.085 * Math.cos(ang), 0.02 + 0.085 * Math.sin(ang)).applyMatrix4(crankSaw.matrix);
  poseAt(d, pos, ry, { rh: grip.toArray(), lh: cranking ? kn.toArray() : [0.02, 1.02, 0.36], ...extra });
  crankSaw.userData.chain.userData.update(t * 0.9 * cranking);
}
function releaseCrank() { if (crankSaw.parent !== surg) { crankSaw.parent.remove(crankSaw); surg.add(crankSaw); } }

// ================================================================== A: cold open - the chainsaw at the giant tree
const rigA = makeRig([
  { t: 0, c: FR(FW(-0.8, 1.3, -0.9), 4.4, 28, 8, 48) },
  { t: C_A2 + 0.1, c: FR(FW(-0.85, 1.35, -0.9), 3.4, 22, 6, 46) },
]);
function setupA(t) {
  forestBase(t); releaseCrank();
  sawing(t, lumber, saw1, LJ, LJ_RY, 1);
  face(lumber, t, 0.3, { eyes: "squint", mouth: "grin", brow: -0.3 });
  burst(chips, t, -1.0, FW(-0.5, 0.8, -1.0), { life: 0.6, spread: 0.7, rise: 0.4, size: 0.12, op: 0.9, stagger: 2.5, gravity: 1.2 });
  return { ...rigA(t), mood: "forest", center: FW(0, 0, 0), shadow: 8 };
}

// ================================================================== A2 / U: the stork brings the baby (surgery) - loop ending
const STK = V(0.6, 0, -0.4);
function storkArrive(t, tIn) {
  const u = easeOut(clamp((t - tIn) / 0.6));
  const pos = vl(V(2.2, 1.6, -0.2), STK, u); const hop = (1 - u) * 0.3;
  storkFree(t, pos, -0.5 - 0.3 * (1 - u), hop);
  stork.setBaby(t > tIn + 0.4 ? { eyes: "happy", mouth: "grin", blush: true } : { eyes: "closed", mouth: "smile" });
}
function doctorsCheer(t, k = 1) {
  const w = Math.max(0, Math.sin(t * 6)) * k;
  poseAt(aitken, V(-0.55, 0, 0.3), 0.35, { lh: [-0.36, 1.25 + 0.6 * w, 0.2], rh: [0.36, 1.55, 0.25] });
  poseAt(jeffray, V(-1.35, 0, -0.1), 0.45, { lh: [-0.36, 1.55, 0.2], rh: [0.36, 1.25 + 0.6 * w, 0.2] });
  face(aitken, t, 0.2, { eyes: "happy", mouth: "grin", brow: 0.6 }); face(jeffray, t, 0.7, { eyes: "happy", mouth: "grin", brow: 0.6, blush: true });
}
const rigA2 = makeRig([
  { t: C_A2 - 0.1, c: FR(SW(-0.35, 1.4, -0.1), 5.6, 14, 6, 46) },
  { t: CUT(2) + 0.1, c: FR(SW(-0.3, 1.45, -0.1), 5.0, 10, 6, 46) },
]);
function setupA2(t) { surgBase(t); releaseCrank(); storkArrive(t, C_A2 + 0.05); doctorsCheer(t); burst(spark, t, tBabies1 - 0.1, SW(0.6, 1.2, -0.2), { life: 0.9, spread: 0.6, rise: 0.4, size: 0.1, op: 1, stagger: 0.4 }); return { ...zoomIn(rigA2(t), t, C_A2, 0.2), mood: "candle", center: SW(0, 0, 0), shadow: 6 }; }
const rigU = makeRig([
  { t: CUT(21) - 0.1, c: FR(SW(-0.35, 1.5, -0.1), 6.2, 20, 8, 46) },
  { t: tBabies21, c: FR(SW(-0.3, 1.45, -0.1), 5.4, 14, 6, 46) },
  { t: DUR, c: FR(SW(-0.3, 1.42, -0.1), 5.2, 14, 6, 46) },
]);
function setupU(t) { surgBase(t); releaseCrank(); storkArrive(t, tDelivery - 0.4); doctorsCheer(t, t > tBabies21 - 0.1 ? 1 : 0.3); if (t > tBabies21 - 0.1) burst(spark, t, tBabies21 - 0.1, SW(0.6, 1.2, -0.2), { life: 0.9, spread: 0.6, rise: 0.4, size: 0.1, op: 1, stagger: 0.4 }); return { ...rigU(t), mood: "candle", center: SW(0, 0, 0), shadow: 6 }; }

// ================================================================== B: Scotland, late 1700s
const STW = (x, y, z) => SCP.clone().add(V(x, y, z));
const rigB = makeRig([
  { t: CUT(2) - 0.1, c: FR(STW(-0.6, 3.0, -1), 13, 8, 14, 48) },
  { t: CUT(3) + 0.1, c: FR(STW(-0.8, 2.8, 0.2), 8.5, 4, 8, 48) },
]);
function setupB(t) {
  showPop(scotSign, t, t1700 - 0.05);
  for (let k = 0; k < 6; k++) { /* chimney smoke */ }
  burst(smoke, t, CUT(2) - 2, STW(-3.7, 6.2, -3.4), { life: 3.0, spread: 0.6, rise: 2.4, size: 0.8, op: 0.35, stagger: 3.0 });
  const s = (t - CUT(2)) * 0.9; poseAt(walker, STW(-3.5 + s, 0, 1.6), PI / 2, walkPose(s / 0.85 * PI)); face(walker, t, 0.4, { mouth: "smile" });
  return { ...rigB(t), mood: "scotNight", center: STW(0, 0, 0), shadow: 12 };
}

// ================================================================== C: childbirth is dangerous, no anesthesia (outside the door)
const rigC = makeRig([
  { t: CUT(3) - 0.1, c: FR(SW(-2.9, 1.5, -2.0), 5.4, 18, 4, 46) },
  { t: CUT(4) + 0.1, c: FR(SW(-2.9, 1.6, -2.0), 4.6, 12, 4, 46) },
]);
function setupC(t) {
  surgBase(t); releaseCrank(); fireLight.intensity = 6;
  const u = (t - CUT(3)) / 1.4; const x = -3.0 + 0.9 * Math.sin(u * PI);
  const dir = Math.cos(u * PI) > 0 ? PI / 2 : -PI / 2;
  poseAt(husband, SW(x, 0, -1.7), dir * 0.85, { ...walkPose(t * 7, 0.8), lh: [-0.12, 1.55, 0.22], rh: [0.12, 1.55, 0.22], nod: 0.1 });
  face(husband, t, 0.3, { eyes: "wide", mouth: "wavy", brow: -0.6, worry: true, sweat: true });
  const p = showPop(lblNoAnes, t, tAnes3 - 0.05); lblNoAnes.position.copy(SW(-3.0, 2.75, -2.2)).sub(SP);
  return { ...rigC(t), mood: "candleDim", center: SW(-3, 0, -1), shadow: 6 };
}

// ================================================================== D: a baby gets stuck (the stork in the fireplace)
const rigD = makeRig([
  { t: CUT(4) - 0.1, c: FR(SW(0, 1.0, -2.5), 4.2, 6, 10, 46) },
  { t: tWiden, c: FR(SW(0, 0.95, -2.5), 3.2, 12, 8, 44) },
  { t: CUT(5) + 0.1, c: FR(SW(0, 0.95, -2.5), 2.9, 14, 8, 44) },
]);
function setupD(t) {
  surgBase(t); releaseCrank(); storkStuck(t, t > tStuck - 0.1 ? 1 : 0.3);
  stork.setBaby({ eyes: "wide", mouth: "o" });
  const arr = sstep(tWiden - 1.0, tWiden - 0.2, t);
  poseAt(aitken, SW(lerp(-2.6, -1.0, arr), 0, -1.6), lerp(PI / 2, 0.6, arr), arr < 1 ? walkPose(t * 8, 1 - arr) : { lh: [-0.4, 1.3, 0.3], rh: [0.4, 1.3, 0.3] });
  face(aitken, t, 0.2, { eyes: "wide", mouth: "o", brow: 0.7, worry: true });
  return { ...punch(rigD(t), t, tStuck - 0.05, 0.12, 0.1), mood: "candle", center: SW(0, 0, -2), shadow: 6 };
}

// ================================================================== E: only tools: a tiny knife, a steady hand
const rigE = makeRig([
  { t: CUT(5) - 0.1, c: FR(SW(-0.75, 1.35, -2.4), 4.4, 12, 6, 44) },
  { t: tKnife, c: FR(SW(-0.7, 1.3, -2.4), 3.6, 8, 4, 42) },
  { t: CUT(6) + 0.1, c: FR(SW(-0.7, 1.25, -2.4), 3.2, 6, 4, 40) },
]);
function setupE(t) {
  surgBase(t); releaseCrank(); storkStuck(t, 0.4); stork.setBaby({ eyes: "dot", mouth: "flat" });
  const pos = SW(-1.1, 0, -2.35); const ry = PI / 2 - 0.35;
  const chip = Math.max(0, Math.sin(t * 7)) * 0.04;
  poseAt(aitken, pos, ry, { lean: 0.15, hipY: 0.74, rh: [0.12, 1.05 + chip, 0.48], lh: [-0.15, 1.15, 0.38], nod: 0.15 });
  knife.visible = t > tTools - 0.1; knife.position.copy(aitken.handWorld("r")).sub(SP); knife.rotation.set(0.4, ry - 0.2, 0);
  face(aitken, t, 0.2, { eyes: "squint", mouth: "teeth", brow: -0.5, sweat: t > tSteady });
  if (t > tSteady - 0.1) burst(brickDust, t, tSteady - 0.1, SW(-0.6, 1.0, -2.6), { life: 0.6, spread: 0.15, rise: 0.05, size: 0.06, op: 0.6, stagger: 1.5, gravity: 0.6 });
  return { ...punch(rigE(t), t, tKnife - 0.05, 0.12, 0.1), mood: "candle", center: SW(-0.5, 0, -2), shadow: 5 };
}

// ================================================================== F: two doctors have an idea
const DA = V(-0.45, 0, -0.6), DJ = V(0.45, 0, -0.6);
const rigF = makeRig([
  { t: CUT(6) - 0.1, c: FR(SW(0, 1.55, -0.6), 4.4, 4, 4, 46) },
  { t: CUT(7) + 0.1, c: FR(SW(0, 1.65, -0.6), 3.5, -4, 4, 44) },
]);
function setupF(t) {
  surgBase(t); releaseCrank();
  const idea = t > tIdea - 0.05;
  poseAt(aitken, SW(-0.45, 0, -0.6), 0.12, idea ? { rh: [0.3, 1.9, 0.2] } : { lh: [-0.2, 1.0, 0.25], rh: [0.15, 1.55, 0.25] });
  poseAt(jeffray, SW(0.45, 0, -0.6), -0.12, idea ? { lh: [-0.3, 1.9, 0.2] } : { lh: [-0.15, 1.5, 0.25], rh: [0.2, 1.0, 0.25] });
  face(aitken, t, 0.2, idea ? { eyes: "big", mouth: "grin", brow: 0.9 } : { eyes: "squint", mouth: "flat", brow: -0.3, look: { x: 0.4, y: 0 } });
  face(jeffray, t, 0.6, idea ? { eyes: "big", mouth: "grin", brow: 0.9 } : { eyes: "squint", mouth: "smirk", brow: -0.2, look: { x: -0.4, y: 0 } });
  showPop(lblAitken, t, tAitken - 0.05, 0.45); lblAitken.position.set(-0.32, 2.45, -0.4);
  showPop(lblJeffray, t, tJeffray - 0.05, 0.45); lblJeffray.position.set(0.32, 2.78, -0.4);
  if (idea) { const p = popIn(t, tIdea - 0.05, 0.3); bulb.visible = true; bulb.scale.setScalar(Math.max(0.01, p)); bulb.position.set(0, 2.25, -0.5); burst(spark, t, tIdea - 0.05, SW(0, 2.25, -0.5), { life: 0.9, spread: 0.6, rise: 0.3, size: 0.1, op: 1, stagger: 0.4 }); [lblAitken, lblJeffray].forEach((b) => (b.visible = false)); }
  return { ...rigF(t), mood: "candle", center: SW(0, 0, -0.6), shadow: 6 };
}

// ================================================================== G: "What if a little chain of teeth did the cutting?"
const rigG = makeRig([
  { t: CUT(7) - 0.1, c: FR(SW(0.3, 1.55, -0.5), 3.9, 6, 4, 46) },
  { t: CUT(8) + 0.1, c: FR(SW(0.3, 1.6, -0.5), 3.4, 0, 4, 44) },
]);
function setupG(t) {
  surgBase(t); releaseCrank();
  sketch.visible = true; sketch.position.set(0.7, 1.4, -0.3); sketch.scale.setScalar(0.85); sketch.rotation.set(0, -0.15, 0);
  poseAt(jeffray, SW(-0.05, 0, -0.6), 0.25, { rh: [0.42, 1.25, 0.35], lh: [-0.3, 1.0, 0.1] });
  const tk = talking(t, LS(7), LE(7));
  face(jeffray, t, 0.6, { eyes: "big", mouth: tk || "grin", brow: 0.8, look: { x: 0.2, y: 0 } });
  return { ...punch(zoomIn(rigG(t), t, CUT(7), 0.2), t, tTeeth7 - 0.05, 0.14, 0.1), mood: "candle", center: SW(0, 0, -0.6), shadow: 6 };
}

// ================================================================== H: build the hand-cranked saw (workbench)
const BENCH = V(2.9, 0.99, -2.25);
const rigH = makeRig([
  { t: CUT(8) - 0.1, c: FR(SW(2.9, 1.45, -2.2), 5.8, 0, 14, 46) },
  { t: tSaw8, c: FR(SW(2.9, 1.15, -2.2), 3.4, 0, 20, 44) },
  { t: CUT(9) + 0.1, c: FR(SW(2.9, 1.05, -2.2), 2.6, 0, 24, 44) },
]);
function setupH(t) {
  surgBase(t); releaseCrank();
  const pts = [V(-0.35, 0.03, 0.1), V(0, 0.03, 0.0), V(0, 0.08, 0.15), V(0.3, 0.04, 0.05)];
  parts.forEach((p, i) => { const pp = popIn(t, tBuild - 0.05 + i * 0.22, 0.25); p.visible = pp > 0.01; p.scale.setScalar(Math.max(0.01, pp)); p.position.copy(BENCH).add(pts[i]); });
  const done = t > tSaw8 - 0.05;
  if (done) { parts.forEach((p) => (p.visible = false)); crankSaw.visible = true; const pp = popIn(t, tSaw8 - 0.05, 0.3); crankSaw.scale.setScalar(Math.max(0.01, pp) * 1.6); crankSaw.position.copy(BENCH).add(V(0, 0.06, 0.05)); crankSaw.rotation.set(0, PI / 2, 0); crankSaw.userData.chain.userData.update(t > tChain8 ? (t - tChain8) * 0.6 : 0); }
  const ham = Math.max(0, Math.sin(t * 12));
  poseAt(aitken, SW(1.75, 0, -2.15), PI / 2 - 0.3, { lean: 0.2, rh: [0.1, 1.05 + 0.12 * ham, 0.48], lh: [-0.15, 1.0, 0.42] });
  poseAt(jeffray, SW(4.05, 0, -2.15), -PI / 2 + 0.3, { lean: 0.2, lh: [-0.1, 1.05, 0.48], rh: [0.15, 1.05, 0.42] });
  face(aitken, t, 0.2, { eyes: "squint", mouth: "teeth", brow: -0.3 }); face(jeffray, t, 0.6, { eyes: done ? "big" : "dot", mouth: done ? "grin" : "o", brow: 0.5 });
  return { ...rigH(t), mood: "candle", center: SW(2.8, 0, -2), shadow: 5 };
}

// ================================================================== I: crank, crank, crank (micro punch-ins)
const rigI = makeRig([
  { t: CUT(9) - 0.1, c: FR(SW(0.05, 1.55, 0.0), 3.0, 26, 6, 44) },
  { t: CUT(10) + 0.1, c: FR(SW(0.05, 1.5, 0.0), 2.4, 16, 6, 42) },
]);
function setupI(t) {
  surgBase(t);
  const crank = t > tCr1 - 0.1 ? 1 : 0;
  holdCrank(t, aitken, SW(0, 0, -0.3), 0.15, crank * (1 + (t > tCr2 ? 0.6 : 0) + (t > tCr3 ? 0.8 : 0)), { nod: 0.15 });
  face(aitken, t, 0.2, { eyes: "big", mouth: "grin", brow: 0.6 });
  let c = rigI(t); c = punch(c, t, tCr1 - 0.04, 0.12, 0.08); c = punch(c, t, tCr2 - 0.04, 0.12, 0.08); c = punch(c, t, tCr3 - 0.04, 0.12, 0.08);
  return { ...c, mood: "candle", center: SW(0, 0, 0), shadow: 5 };
}

// ================================================================== J: faster, cleaner, smaller cuts (the ring of bricks goes)
const rigJ = makeRig([
  { t: CUT(10) - 0.1, c: FR(SW(-0.3, 1.0, -2.4), 3.6, 30, 8, 46) },
  { t: CUT(11) + 0.1, c: FR(SW(-0.2, 0.95, -2.4), 2.8, 18, 8, 44) },
]);
function setupJ(t) {
  surgBase(t); storkStuck(t, 0.6); stork.setBaby({ eyes: "wide", mouth: "o" });
  const u = clamp((t - (tFaster - 0.1)) / (CUT(11) - tFaster - 0.1));
  const n = ring.length; let edge = null;
  ring.forEach((b, i) => { const k = (i / n); const gone = u > k; b.visible = !gone; if (!gone && !edge) edge = b; });
  const target = edge ? edge.position.clone().add(V(0, 0, 0.18)) : V(0, 1.2, -2.6);
  // the saw is held at the edge of the ring, Aitken behind it
  const pos = SW(-1.15, 0, -1.75); poseAt(aitken, pos, 0.75, { lean: 0.2 });
  crankSaw.visible = true; releaseCrank(); crankSaw.position.copy(target).add(V(-0.12, 0, 0.12)); crankSaw.rotation.set(0, 0.8, 0); crankSaw.userData.chain.userData.update(t * 3);
  crankSaw.userData.wheel.rotation.x = t * 25;
  aitken.root.updateMatrixWorld(true);
  const inv = aitken.root.matrixWorld.clone().invert();
  const g = surg.localToWorld(crankSaw.position.clone()).applyMatrix4(inv);
  aitken.pose(P({ lean: 0.2, rh: g.toArray(), lh: g.clone().add(V(-0.08, 0.06, 0.02)).toArray(), nod: 0.15 }));
  face(aitken, t, 0.2, { eyes: "squint", mouth: "grin", brow: -0.2 });
  burst(brickDust, t, tFaster - 0.2, SW(target.x, target.y, -2.6), { life: 0.6, spread: 0.4, rise: 0.2, size: 0.18, op: 0.7, stagger: 2.2, gravity: 0.8 });
  let c = rigJ(t); c = punch(c, t, tCleaner - 0.04, 0.08, 0.08); c = punch(c, t, tCuts - 0.04, 0.08, 0.08);
  return { ...c, mood: "candle", center: SW(0, 0, -2), shadow: 5 };
}

// ================================================================== K: it works! doctors are thrilled
const rigK = makeRig([
  { t: CUT(11) - 0.1, c: FR(SW(0, 1.3, -1.6), 4.6, 10, 6, 46) },
  { t: CUT(12) + 0.1, c: FR(SW(-0.5, 1.45, -1.2), 5.6, 14, 6, 46) },
]);
function setupK(t) {
  surgBase(t); ring.forEach((b) => (b.visible = false));
  const out = easeOut(clamp((t - (tWorks - 0.1)) / 0.45));
  if (t < tWorks - 0.1) storkStuck(t, 1); else storkFree(t, vl(V(0, 0, -2.6), V(0.5, 0, -1.4), out), 0, Math.sin(PI * out) * 0.6);
  stork.setBaby(t > tWorks ? { eyes: "happy", mouth: "grin", blush: true } : { eyes: "wide", mouth: "o" });
  const w = t > tThrilled - 0.15 ? Math.abs(Math.sin((t - tThrilled) * 9)) : 0;
  poseAt(aitken, SW(-0.9, 0.15 * w, -1.0), 0.6, { lh: [-0.36, 1.6 + 0.3 * w, 0.2], rh: [0.36, 1.6 + 0.3 * w, 0.2] });
  poseAt(jeffray, SW(-1.6, 0.15 * w, -0.6), 0.7, { lh: [-0.36, 1.6 + 0.3 * w, 0.2], rh: [0.36, 1.6 + 0.3 * w, 0.2] });
  face(aitken, t, 0.2, { eyes: "happy", mouth: "grin", brow: 0.7 }); face(jeffray, t, 0.6, { eyes: "happy", mouth: "grin", brow: 0.7, blush: true });
  if (t > tWorks - 0.1) burst(spark, t, tWorks - 0.1, SW(0.4, 1.3, -1.6), { life: 1.0, spread: 0.9, rise: 0.4, size: 0.1, op: 1, stagger: 0.5 });
  return { ...punch(rigK(t), t, tWorks - 0.05, 0.12, 0.1), mood: "candle", center: SW(-0.5, 0, -1), shadow: 6 };
}

// ================================================================== L: problem solved, right? not quite. (fake-out)
const rigL = makeRig([
  { t: CUT(12) - 0.1, c: FR(SW(-0.4, 1.6, -0.6), 3.8, 8, 4, 46) },
  { t: tNot - 0.1, c: FR(SW(-0.4, 1.65, -0.6), 3.2, 2, 4, 44) },
  { t: CUT(13) + 0.1, c: FR(SW(-0.4, 1.7, -0.6), 3.0, 0, 4, 44) },
]);
function setupL(t) {
  surgBase(t); ring.forEach((b) => (b.visible = false));
  const shake = t < tNot - 0.1 ? Math.sin(t * 12) * 0.05 : 0;
  const n = t > tNot - 0.1;
  poseAt(aitken, SW(-0.8, 0, -0.6), 0.45, { rh: [0.36, 1.15 + shake, 0.4], lh: n ? [-0.3, 0.98, 0.1] : [-0.3, 1.6, 0.1] });
  poseAt(jeffray, SW(0.0, 0, -0.6), -0.45, { lh: [-0.36, 1.15 + shake, 0.4], rh: n ? [0.3, 0.98, 0.1] : [0.3, 1.6, 0.1] });
  face(aitken, t, 0.2, n ? { eyes: "dot", mouth: "flat", brow: -0.2, worry: true, look: { x: 0.8, y: 0 } } : { eyes: "smug", mouth: "smirk", brow: 0.5 });
  face(jeffray, t, 0.6, n ? { eyes: "dot", mouth: "flat", brow: -0.2, worry: true, look: { x: 0.8, y: 0 } } : { eyes: "smug", mouth: "grin", brow: 0.5 });
  return { ...punch(rigL(t), t, tNot - 0.08, 0.22, 0.06), mood: n ? "candleDim" : "candle", center: SW(-0.4, 0, -0.6), shadow: 6 };
}

// ================================================================== M: anesthesia and safer surgery arrive
const rigM = makeRig([
  { t: CUT(13) - 0.1, c: FR(SW(1.4, 1.4, -0.8), 3.6, -10, 6, 46) },
  { t: CUT(14) + 0.1, c: FR(SW(1.4, 1.45, -0.8), 2.8, -2, 6, 44) },
]);
function setupM(t) {
  surgBase(t); ring.forEach((b) => (b.visible = false));
  const lift = sstep(tAnes13 - 0.2, tAnes13 + 0.2, t);
  poseAt(etherDoc, SW(1.2, 0, -0.9), 0.15, { rh: [0.34, lerp(1.0, 1.5, lift), 0.35], lh: [-0.3, 1.0, 0.15] });
  ether.visible = true; const pe = popIn(t, tAnes13 - 0.1, 0.3); ether.scale.setScalar(Math.max(0.01, pe)); ether.position.copy(etherDoc.handWorld("r")).sub(SP).add(V(0.02, -0.1, 0.05));
  face(etherDoc, t, 0.4, { eyes: t > tSafer ? "happy" : "dot", mouth: "smile", brow: 0.4 });
  if (t > tSafer - 0.1) burst(spark, t, tSafer - 0.1, ether.position.clone().add(SP).add(V(0, 0.3, 0)), { life: 0.9, spread: 0.5, rise: 0.3, size: 0.09, op: 1, stagger: 0.4 });
  return { ...rigM(t), mood: "clinic", center: SW(1.2, 0, -1), shadow: 6 };
}

// ================================================================== N: nobody needs the baby saw anymore (the drawer)
const rigN = makeRig([
  { t: CUT(14) - 0.1, c: FR(SW(-1.6, 1.4, -2.3), 3.8, 6, 12, 46) },
  { t: CUT(15) + 0.1, c: FR(SW(-1.7, 1.2, -2.4), 2.8, 4, 12, 44) },
]);
function setupN(t) {
  surgBase(t); ring.forEach((b) => (b.visible = false)); fireLight.intensity = 7;
  const open = t < tAnymore - 0.3 ? 1 : 1 - easeIn(sstep(tAnymore - 0.3, tAnymore + 0.15, t));
  drawerG.position.z = -2.42 + 0.42 * open;
  crankSaw.visible = true; releaseCrank(); crankSaw.scale.setScalar(1);
  const drop = sstep(tNobody - 0.2, tNobody + 0.3, t);
  crankSaw.position.set(-1.95, lerp(1.25, 0.82, drop), drawerG.position.z - 0.15); crankSaw.rotation.set(0, PI / 2, lerp(0.4, 0, drop)); crankSaw.userData.wheel.rotation.x = 0;
  if (t > tAnymore) crankSaw.visible = false;
  cobweb.visible = t > tAnymore + 0.1;
  poseAt(aitken, SW(-0.95, 0, -2.15), -PI / 2 + 0.35, { lean: 0.12, rh: t < tNobody + 0.2 ? [0.05, 1.25, 0.45] : [0.3, 0.98, 0.05], lh: [-0.3, 0.98, 0.05], nod: 0.25 });
  face(aitken, t, 0.2, { eyes: "dot", mouth: "frown", brow: -0.3, worry: true });
  return { ...rigN(t), mood: "candleDim", center: SW(-1.9, 0, -2.2), shadow: 5 };
}

// ================================================================== O: 1920s, engineers add an engine
const WW = (x, y, z) => WP.clone().add(V(x, y, z));
const rigO = makeRig([
  { t: CUT(15) - 0.1, c: FR(WW(0.2, 1.75, -1.4), 7.0, 10, 8, 46) },
  { t: tEngine, c: FR(WW(0.0, 1.5, -1.4), 5.0, 6, 8, 44) },
  { t: CUT(16) + 0.1, c: FR(WW(0.0, 1.5, -1.4), 4.5, 4, 8, 44) },
]);
function setupO(t) {
  const pc = popIn(t, t1920 - 0.05, 0.3); cal.scale.setScalar(Math.max(0.01, pc) * 0.8);
  bigSaw.position.set(-0.1, 1.08, -1.5); bigSaw.rotation.set(0, 0, 0);
  const pe = popIn(t, tEngine - 0.08, 0.28); engine.visible = pe > 0.01; engine.scale.setScalar(Math.max(0.01, pe)); engine.position.set(0, 0.16 + (1 - Math.min(1, pe)) * 0.5, 0);
  bigBar.userData.update(t > tEngine ? (t - tEngine) * 3 : 0);
  const ham = Math.max(0, Math.sin(t * 11));
  poseAt(engineer, WW(-0.5, 0, -0.75), 0.4, t < tEngine ? { lean: 0.2, rh: [0.25, 1.05 + 0.15 * ham, 0.55], lh: [-0.2, 1.0, 0.5] } : { lh: [-0.36, 1.7, 0.2], rh: [0.36, 1.7, 0.2] });
  face(engineer, t, 0.3, t > tEngine ? { eyes: "big", mouth: "grin", brow: 0.8 } : { eyes: "squint", mouth: "teeth", brow: -0.3 });
  if (t > tEngine) burst(exhaust, t, tEngine, WW(-0.3, 1.6, -1.4), { life: 1.2, spread: 0.4, rise: 0.8, size: 0.35, op: 0.4, stagger: 1.2 });
  return { ...punch(rigO(t), t, tEngine - 0.05, 0.14, 0.1), mood: "shop", center: WW(0, 0, -1.5), shadow: 6 };
}

// ================================================================== P: giant trees in seconds
const rigP = makeRig([
  { t: CUT(16) - 0.1, c: FR(FW(-0.8, 1.4, -0.9), 4.4, 26, 10, 48) },
  { t: tFall, c: FR(FW(0.6, 2.2, -0.9), 7.5, 2, 8, 50) },
  { t: CUT(17) + 0.1, c: FR(FW(2.2, 1.6, -1.0), 9.5, 0, 10, 50) },
]);
function setupP(t) {
  forestBase(t); releaseCrank();
  const f = treeFall(t);
  sawing(t, lumber, saw1, LJ, LJ_RY, 1.3);
  if (f > 0.2) { poseAt(lumber, LJ.clone().add(V(-0.4 * f, 0, 0.4 * f)), LJ_RY - 0.6, { lh: [-0.3, 1.0, 0.3], rh: [0.3, 1.0, 0.3], lean: -0.1 }); saw1.position.set(0.0, 0.9, 0.3); }
  face(lumber, t, 0.3, f > 0.2 ? { eyes: "wide", mouth: "grin", brow: 0.8 } : { eyes: "squint", mouth: "grin", brow: -0.3 });
  burst(chips, t, CUT(16), FW(-0.5, 0.8, -1.0), { life: 0.6, spread: 0.8, rise: 0.45, size: 0.13, op: 0.9, stagger: 1.6, gravity: 1.2 });
  if (t > tFall + 0.95) burst(dustF, t, tFall + 0.95, FW(3.8, 0.4, -1.2), { life: 1.4, spread: 2.6, rise: 0.6, size: 0.9, op: 0.5, stagger: 0.3 });
  return { ...rigP(t), mood: "forest", center: FW(1, 0, -1), shadow: 11 };
}

// ================================================================== Q: same trick (diagram)
const DW = (x, y, z) => DP.clone().add(V(x, y, z));
const rigQ = makeRig([
  { t: CUT(17) - 0.1, c: FR(DW(0, 2.3, 0), 9.0, 8, 6, 48) },
  { t: tLoop, c: FR(DW(0, 2.5, 0), 8.4, 3, 6, 48) },
  { t: CUT(18) + 0.1, c: FR(DW(0, 2.5, 0), 8.0, -2, 6, 48) },
]);
function setupQ(t) {
  dBar.userData.update(t * 1.4);
  showPop(lblTeeth, t, tTeeth17 - 0.05);
  showPop(lblLoop, t, tLoop - 0.05);
  arrows.forEach((a, k) => { a.visible = t > tLoop - 0.05; a.position.x = (k ? -1 : 1) * ((t * 1.4) % 1.2 - 0.6); });
  const chew = t > tChew - 0.1;
  log.position.y = chew ? lerp(0.55, 0.95, sstep(tChew - 0.1, tChew + 0.3, t)) : 0.55;
  if (chew) burst(chewChips, t, tChew - 0.1, DW(0, 1.45, 0.4), { life: 0.6, spread: 0.8, rise: 0.4, size: 0.14, op: 0.9, stagger: 1.2, gravity: 1.0 });
  else hidePool(chewChips);
  return { ...rigQ(t), mood: "blue", center: DW(0, 0, 0), shadow: 7 };
}

// ================================================================== R: lumberjacks call it the greatest tool ever built!
const JP = [V(-1.4, 0, 1.4), V(-0.5, 0, 1.8), V(0.5, 0, 1.8), V(1.4, 0, 1.4)];
const rigR = makeRig([
  { t: CUT(18) - 0.1, c: FR(FW(0, 1.6, 1.6), 7.0, 0, 6, 48) },
  { t: tGreatest, c: FR(FW(0, 1.65, 1.6), 6.0, -5, 6, 46) },
  { t: CUT(19) + 0.1, c: FR(FW(0, 1.65, 1.6), 5.7, -7, 6, 46) },
]);
function setupR(t) {
  forestBase(t); releaseCrank(); treeG.rotation.z = -PI / 2 * 0.985;
  sawing(t, lumber, saw1, FW(0.1, 0, 2.1), 0.0, 0.6, 0);
  poseAt(lumber, FW(0.1, 0, 2.1), 0, { lh: [-0.1, 1.9, 0.2], rh: [0.1, 1.9, 0.2] }); saw1.position.set(0, 2.05, 0.15); saw1.rotation.set(-0.5, 0, 0);
  const tk = talking(t, LS(18), LE(18));
  face(lumber, t, 0.3, { eyes: "big", mouth: tk ? "shout" : "grin", brow: 0.9 });
  jacks.forEach((j, i) => { const w = Math.max(0, Math.sin(t * 7 + i)); const p = JP[i]; poseAt(j, FW(p.x * 1.4, 0, p.z - 0.3), -p.x * 0.15, { lh: [-0.36, 1.3 + 0.6 * w, 0.2], rh: [0.36, 1.6 + 0.3 * w, 0.2], hipY: 0.78 + 0.04 * w }); face(j, t, i, { eyes: "happy", mouth: i % 2 ? "grin" : "shout", brow: 0.7 }); });
  return { ...punch(zoomIn(rigR(t), t, CUT(18), 0.2), t, tGreatest - 0.05, 0.12, 0.1), mood: "forest", center: FW(0, 0, 1.5), shadow: 8 };
}

// ================================================================== S: funny thing is, it was built for doctors first
const rigS = makeRig([
  { t: CUT(19) - 0.1, c: FR(SW(-0.2, 1.75, -0.6), 3.6, 10, 4, 44) },
  { t: CUT(20) + 0.1, c: FR(SW(-0.2, 1.8, -0.6), 2.9, 4, 4, 42) },
]);
function setupS(t) {
  surgBase(t); ring.forEach((b) => (b.visible = false));
  holdCrank(t, aitken, SW(-0.25, 0, -0.7), 0.15, 0, { nod: -0.05 });
  crankSaw.position.set(0.15, 1.25, 0.35); crankSaw.rotation.set(0, -0.6, 0.6);
  crankSaw.updateMatrix(); const g = crankSaw.userData.grip.clone().applyMatrix4(crankSaw.matrix);
  aitken.pose(P({ rh: g.toArray(), lh: [-0.3, 0.98, 0.1], nod: -0.05 }));
  face(aitken, t, 0.2, t > tDoctors19 - 0.1 ? { eyes: "wink", mouth: "smirk", brow: 0.5, oneBrow: true } : { eyes: "smug", mouth: "smirk", brow: 0.3 });
  return { ...punch(rigS(t), t, tDoctors19 - 0.05, 0.1, 0.1), mood: "candle", center: SW(0, 0, -0.6), shadow: 5 };
}

// ================================================================== T: next time you hear one roaring in the woods
const rigT = makeRig([
  { t: CUT(20) - 0.1, c: FR(FW(5.9, 1.4, -4.3), 6.8, 28, 2, 48) },
  { t: CUT(21) + 0.1, c: FR(FW(5.8, 1.3, -4.3), 4.6, 24, 2, 46) },
]);
function setupT(t) {
  forestBase(t); releaseCrank(); treeG.visible = false; stump.visible = false;
  sawing(t, lumber2, saw2, T2.clone().add(V(-0.75, 0, 0.3)), PI / 2 + 0.3, t > tRoaring - 0.15 ? 1.4 : 0.5);
  face(lumber2, t, 0.5, { eyes: "squint", mouth: "grin", brow: -0.2 });
  burst(chips, t, CUT(20), T2.clone().add(V(-0.35, 0.75, 0.15)), { life: 0.6, spread: 0.6, rise: 0.4, size: 0.12, op: 0.9, stagger: 1.6, gravity: 1.2 });
  return { ...rigT(t), mood: "forest", center: FW(5, 0, -3), shadow: 10 };
}

// ================================================================== segments + frame loop
const allSets = [forest, street, surg, shop, diag];
window.__T = THREE;
const DBG = (f) => (t) => { const c = f(t); if (window.DBGCAM) Object.assign(c, window.DBGCAM()); return c; };
// ================================================================== thumbnail shot (?thumb): render any t past the end
const THUMB = new URLSearchParams(location.search).has("thumb");
const thumbSeg = { t0: -1, t1: 1e9, show: [surg], flash: 0, push: 0, hand: 0, setup: (t) => {
  surgBase(0); ring.forEach((b) => (b.visible = false));
  // Aitken thrusts the little crank saw toward the lens; the stork + baby look on, shocked
  holdCrank(1.0, aitken, SW(-0.25, 0, -0.45), 0.35, 0, {});
  crankSaw.scale.setScalar(2.4); crankSaw.position.set(0.2, 1.35, 0.5); crankSaw.rotation.set(0.15, -0.5, 0.25);
  crankSaw.updateMatrix(); const g = crankSaw.userData.grip.clone().applyMatrix4(crankSaw.matrix);
  aitken.pose(P({ rh: g.toArray(), lh: [-0.36, 1.7, 0.2], nod: -0.05, tilt: 0.12 }));
  crankSaw.userData.chain.userData.update(0.3);
  aitken.setFace({ eyes: "wide", mouth: "grin", brow: 0.9 });
  storkFree(0.35, V(0.75, 0, -0.55), -0.45, 0); stork.pose(0.9, -0.05, 0.15);
  stork.setBaby({ eyes: "wide", mouth: "o", blush: true });
  return { ...FR(SW(0.05, 1.5, -0.35), 4.0, 6, 4, 46), mood: "candle", center: SW(0, 0, -0.5), shadow: 5 };
} };
function thumbText() {
  const g = octx; g.save(); g.textAlign = "center"; g.lineJoin = "round";
  const line = (txt, y, size, fill, stroke = "#14110f", sw = 0.2, rot = 0) => {
    g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, sans-serif`;
    g.lineWidth = size * sw; g.strokeStyle = stroke; g.strokeText(txt, 0, 0);
    g.fillStyle = fill; g.fillText(txt, 0, 0); g.restore();
  };
  const grd = g.createLinearGradient(0, 0, 0, H * 0.36); grd.addColorStop(0, "rgba(0,0,0,0.55)"); grd.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grd; g.fillRect(0, 0, W, H * 0.36);
  line("CHAINSAWS", H * 0.1, 150, "#ffffff");
  line("WERE MADE FOR", H * 0.155, 92, "#ffffff");
  line("BABIES?!", H * 0.255, 210, "#ffd23f", "#14110f", 0.2, -0.05);
  g.restore();
}
installFrames({
  segments: THUMB ? [thumbSeg] : [
    { t0: -1, t1: C_A2, show: [forest], setup: DBG(setupA), push: 0.03 },
    { t0: C_A2, t1: CUT(2), show: [surg], setup: DBG(setupA2), push: 0.03 },
    { t0: CUT(2) - 0.2, t1: CUT(3), show: [street], setup: DBG(setupB), flash: 0.35, push: 0.02 },
    { t0: CUT(3), t1: CUT(4), show: [surg], setup: DBG(setupC), push: 0.03 },
    { t0: CUT(4), t1: CUT(5), show: [surg], setup: DBG(setupD), push: 0.03 },
    { t0: CUT(5), t1: CUT(6), show: [surg], setup: DBG(setupE), push: 0.03 },
    { t0: CUT(6), t1: CUT(7), show: [surg], setup: DBG(setupF), push: 0.03 },
    { t0: CUT(7), t1: CUT(8), show: [surg], setup: DBG(setupG), push: 0.03 },
    { t0: CUT(8), t1: CUT(9), show: [surg], setup: DBG(setupH), push: 0.03 },
    { t0: CUT(9), t1: CUT(10), show: [surg], setup: DBG(setupI), push: 0.03 },
    { t0: CUT(10), t1: CUT(11), show: [surg], setup: DBG(setupJ), push: 0.03 },
    { t0: CUT(11), t1: CUT(12), show: [surg], setup: DBG(setupK), push: 0.03 },
    { t0: CUT(12), t1: CUT(13), show: [surg], setup: DBG(setupL), push: 0.03 },
    { t0: CUT(13), t1: CUT(14), show: [surg], setup: DBG(setupM), push: 0.03 },
    { t0: CUT(14), t1: CUT(15), show: [surg], setup: DBG(setupN), push: 0.03 },
    { t0: CUT(15) - 0.2, t1: CUT(16), show: [shop], setup: DBG(setupO), flash: 0.35, push: 0.03 },
    { t0: CUT(16), t1: CUT(17), show: [forest], setup: DBG(setupP), push: 0.02 },
    { t0: CUT(17), t1: CUT(18), show: [diag], setup: DBG(setupQ), push: 0.02 },
    { t0: CUT(18), t1: CUT(19), show: [forest], setup: DBG(setupR), push: 0.03 },
    { t0: CUT(19), t1: CUT(20), show: [surg], setup: DBG(setupS), push: 0.03 },
    { t0: CUT(20), t1: CUT(21), show: [forest], setup: DBG(setupT), push: 0.02 },
    { t0: CUT(21), t1: DUR + 1, show: [surg], setup: DBG(setupU), push: 0.03 },
  ],
  allSets, flash: true, post: THUMB ? thumbText : null,
  warm: THUMB ? [] : [0.5, 2.5, 4, 6, 9, 13, 16, 19, 22, 24, 26, 28, 30, 33, 35, 38, 40.5, 43, 46, 48.5, 51, 54],
});
