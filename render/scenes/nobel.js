// "He Read His Own Obituary... So He Created the Nobel Prize" (long-form, 16:9).
// Eleven sets far apart in one scene; a shot list (one entry per beat) picks the set, poses the cast and
// moves the camera. Every time is anchored to a spoken word (wt/LS/LE), so a new voiceover only needs a re-run.
import {
  THREE, W, H, TL, DUR, clamp, lerp, sstep, easeIO, easeOut, easeIn, V, vl, mulberry, popIn, wt, LS, LE,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS, moodMix,
  makeStick, blinkAt, talking, signText, makeBoard, redrawBoard, glowSprite, makePuffs, burst, hidePool,
  blendPose, P, walkPath, applyPose, holdProp, cam, makeRig, installFrames, octx, cueT,
} from "../lib/core.js";

const rnd2 = mulberry(1896);
const RR = (a, b) => a + (b - a) * rnd2();
const PI = Math.PI;

// ================================================================== timing helpers
const L = (n) => LS(n);                                   // line start
const LEnd = (n) => LE(n);                                // line end
const KEY = (k) => k.toLowerCase().replace(/[^a-z0-9']/g, "");
const w = (key, line, n = 0) => wt(KEY(key), line, "start", n); // word start
const wE = (key, line, n = 0) => wt(KEY(key), line, "end", n);
// camera move between two shots' framings: cam(pos, look, fov) arrays relative to a set origin
const mv = (t, a, b, c0, c1, e = easeIO) => { const u = e(clamp((t - a) / Math.max(0.01, b - a))); return { pos: vl(c0.pos, c1.pos, u), look: vl(c0.look, c1.look, u), fov: lerp(c0.fov, c1.fov, u) }; };
const at = (O) => (p, l, f = 45) => cam(O.clone().add(V(...p)), O.clone().add(V(...l)), f);

// ================================================================== textures
function tex(w, h, draw, rep) { const t = canvasTex(w, h, draw); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
function wallpaper(base, stripe, motif) {
  return tex(256, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.fillStyle = stripe; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 14, h);
    if (motif) { g.fillStyle = motif; for (let y = 32; y < h; y += 96) for (let x = 32; x < w; x += 64) { g.beginPath(); g.ellipse(x + 7, y + ((x / 64) % 2) * 48, 9, 14, 0, 0, 7); g.fill(); } }
    speckle(g, w, h, 160, ["#000000", "#ffffff"], 1, 3, 0.05);
  }, [4, 1]);
}
const T = {
  apt: wallpaper("#6a2e2a", "#5a2622", "#8a4a3a"),
  study: wallpaper("#2e4a3a", "#284234", "#4a6a50"),
  lab: tex(512, 512, (g, w, h) => { g.fillStyle = "#8a6a52"; g.fillRect(0, 0, w, h); for (let y = 0, r = 0; y < h; y += 32, r++) for (let x = (r % 2) * -32; x < w; x += 64) { g.fillStyle = `hsl(${18 + RR(-4, 4)},${30 + RR(-6, 6)}%,${40 + RR(-6, 6)}%)`; g.fillRect(x + 2, y + 2, 60, 28); } }, [3, 1.5]),
  salon: wallpaper("#2a3a5a", "#24324e", "#c8a860"),
  news: tex(256, 256, (g, w, h) => { g.fillStyle = "#c8b89a"; g.fillRect(0, 0, w, h); speckle(g, w, h, 300, ["#a89878", "#d8c8aa"], 2, 8, 0.3); }, [4, 2]),
  hall: wallpaper("#7a2a2a", "#6a2424", "#d8b060"),
  marble: tex(512, 512, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#2a2a2a" : "#e8e2d6"; g.fillRect(x * 64, y * 64, 64, 64); } speckle(g, w, h, 200, ["#888", "#fff"], 1, 4, 0.15); }, [6, 6]),
  snow: tex(512, 512, (g, w, h) => { g.fillStyle = "#e8eef4"; g.fillRect(0, 0, w, h); speckle(g, w, h, 900, ["#ffffff", "#c8d2de", "#b8c4d2"], 2, 10, 0.4); }, [10, 10]),
  cobble: tex(512, 512, (g, w, h) => { g.fillStyle = "#3a3632"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 26) for (let x = (y / 26 % 2) * 14; x < w; x += 30) { g.fillStyle = `hsl(30,6%,${30 + RR(-8, 10)}%)`; g.beginPath(); g.ellipse(x, y, 13, 11, 0, 0, 7); g.fill(); } }, [12, 12]),
  grass: tex(512, 512, (g, w, h) => { g.fillStyle = "#5a7a3a"; g.fillRect(0, 0, w, h); speckle(g, w, h, 1400, ["#6a8a44", "#4a6a2e", "#7a9a52"], 2, 7, 0.5); }, [14, 14]),
  rock: tex(512, 512, (g, w, h) => { g.fillStyle = "#8a7e70"; g.fillRect(0, 0, w, h); speckle(g, w, h, 1200, ["#6a6056", "#a49888", "#5a5248"], 3, 16, 0.45); }, [3, 3]),
  water: tex(512, 512, (g, w, h) => { g.fillStyle = "#3e6e8e"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(220,240,255,0.35)"; g.lineWidth = 3; for (let i = 0; i < 90; i++) { const x = RR(0, w), y = RR(0, h), l = RR(20, 60); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 6, x + l, y); g.stroke(); } }, [10, 10]),
  bricks: tex(512, 512, (g, w, h) => { g.fillStyle = "#cfc4b0"; g.fillRect(0, 0, w, h); for (let y = 0, r = 0; y < h; y += 24, r++) for (let x = (r % 2) * -24; x < w; x += 48) { g.fillStyle = `hsl(${12 + RR(-4, 4)},${42 + RR(-6, 6)}%,${44 + RR(-8, 6)}%)`; g.fillRect(x + 2, y + 2, 44, 20); } }, [2, 2]),
  plaster: tex(256, 256, (g, w, h) => { g.fillStyle = "#e6d6b8"; g.fillRect(0, 0, w, h); speckle(g, w, h, 400, ["#d4c4a4", "#f2e6cc"], 2, 9, 0.35); }, [3, 3]),
  boards: tex(256, 512, (g, w, h) => { g.fillStyle = "#7a5634"; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = `hsl(28,${36 + RR(-6, 6)}%,${30 + RR(-5, 5)}%)`; g.fillRect(x + 1, 0, 30, h); } }, [3, 1]),
  grid: tex(512, 512, (g, w, h) => { g.fillStyle = "#123c6a"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(170,210,255,0.35)"; g.lineWidth = 1; for (let i = 0; i <= w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } g.lineWidth = 3; g.strokeStyle = "rgba(200,230,255,0.5)"; g.strokeRect(0, 0, w, h); }, [8, 8]),
  velvet: tex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, i % 2 ? "#7a1418" : "#a8242a"); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, [6, 1]),
};
const MAT = {
  wood: new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xa07040, roughness: 0.6 }),
  dark: new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0x5a3a24, roughness: 0.55 }),
  floor: new THREE.MeshStandardMaterial({ map: TEX.planks, color: 0xc8a070, roughness: 0.7 }),
  iron: M.std(0x2a2a2e, { metalness: 0.6, roughness: 0.45 }),
  brass: M.std(0xc8a040, { metalness: 0.8, roughness: 0.3 }),
  gold: M.std(0xe8b830, { metalness: 0.9, roughness: 0.25, emissive: 0x6a4a00, emissiveIntensity: 0.35 }),
  cloth: M.std(0xf4f0e6), stone: new THREE.MeshStandardMaterial({ map: T.rock, roughness: 0.95 }),
  glass: M.std(0xcfe6f0, { metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.45 }),
  nitro: M.std(0xf2d860, { emissive: 0xd8a020, emissiveIntensity: 0.6, transparent: true, opacity: 0.85, roughness: 0.15 }),
  paper: M.std(0xf2ead6), red: M.std(0xb02a2a), green: M.std(0x2a5a3a), white: M.std(0xffffff),
  candle: M.std(0xfff4d8, { emissive: 0xffd8a0, emissiveIntensity: 0.4 }),
};
const flame = () => { const g = new THREE.Group(); const f = mesh(new THREE.SphereGeometry(0.03, 10, 8), M.std(0xffd070, { emissive: 0xffa020, emissiveIntensity: 2 }), false, false); f.scale.set(1, 1.8, 1); g.add(f); const s = glowSprite(0xffb050, 0.9, TEX.glowWarm, g); s.material.opacity = 0.7; return g; };
function candle(parent, x, y, z, h = 0.22) { cyl(0.03, 0.03, h, MAT.candle, x, y + h / 2, z, parent, 10); const f = flame(); f.position.set(x, y + h + 0.04, z); parent.add(f); return f; }
function textBoard(w, h, drawFn, o = {}) { return makeBoard(w, h, drawFn, Object.assign({ frame: false, glow: 0.35 }, o)); }
function paperDraw(lines, o = {}) { // newspaper / document drawing helper
  return (g, w, h, st) => {
    g.fillStyle = o.bg || "#efe6cf"; g.fillRect(0, 0, w, h); speckle(g, w, h, 200, ["#d8ccb0", "#f8f0dc"], 1, 4, 0.3);
    let y = 30;
    for (const ln of (typeof lines === "function" ? lines(st) : lines)) {
      if (ln.rule) { g.fillStyle = "#2a2418"; g.fillRect(24, y, w - 48, ln.rule); y += ln.rule + 14; continue; }
      if (ln.text) { g.font = `${ln.bold === false ? 600 : 700} ${ln.size}px ${ln.serif ? "Georgia, serif" : "Fredoka"}`; g.fillStyle = ln.col || "#1e1a12"; g.textAlign = "center"; g.textBaseline = "top"; const tw = g.measureText(ln.text).width; if (tw > w - 50) g.font = `700 ${Math.floor(ln.size * (w - 50) / tw)}px ${ln.serif ? "Georgia, serif" : "Fredoka"}`; g.fillText(ln.text, w / 2, y); y += ln.size * 1.15 + (ln.gap || 8); continue; }
      if (ln.lines) { g.fillStyle = "rgba(40,34,24,0.45)"; for (let k = 0; k < ln.lines; k++) { const cols = ln.cols || 3, cw = (w - 48 - (cols - 1) * 18) / cols; for (let c = 0; c < cols; c++) g.fillRect(24 + c * (cw + 18), y, cw * (0.7 + 0.3 * ((k * 7 + c * 3) % 5) / 5), 7); y += 15; } y += 10; }
    }
  };
}

// ================================================================== cast (locked looks)
const ALF = { shirt: 0x2b2f3d, vest: 0x4a4236, collar: true, bowtie: 0x151515, tails: true, hat: "hair", hatColor: 0x3b2a1e, beard: 0x3b2a1e, shoes: 0x1a1a1a, faceBase: { browCol: "#3b2a1e" } };
const alfred = makeStick(ALF);
const alfredY = makeStick({ ...ALF, beard: undefined });
const immanuel = makeStick({ shirt: 0x6a4a30, vest: 0x8a6a3e, collar: true, tie: 0x2a2a2a, tails: true, hat: "top", hatColor: 0x2a2420, beard: 0xa8a8a8, faceBase: { browCol: "#8a8a8a" } });
const emil = makeStick({ shirt: 0x3c6a9a, apron: 0xd8c8a8, hat: "cap", hatColor: 0x5a4a3a, scale: 0.94 });
const sobrero = makeStick({ shirt: 0xeeeae0, collar: true, tie: 0x9a2a2a, hat: "hair", hatColor: 0x222222, faceBase: { mustache: true, browCol: "#222222" } });
const bertha = makeStick({ shirt: 0x5a3a7a, dress: 0x5a3a7a, collar: true, hat: "hair", hatColor: 0x6a4024, faceBase: { blush: true, browCol: "#6a4024" } });
{ const bun = mesh(new THREE.SphereGeometry(0.13, 16, 12), M.std(0x6a4024)); bun.position.set(0, 0.18, -0.3); bertha.headG.add(bun); }
const sohlman = makeStick({ shirt: 0x5d6472, collar: true, tie: 0x2a3a6a, hat: "bowler", hatColor: 0x2a2a2a, faceBase: { mustache: true, browCol: "#5a3a20" } });
const king = makeStick({ shirt: 0x1d2c66, collar: true, bowtie: 0xd8b040, tails: true, beard: 0xdddddd, hat: "hair", hatColor: 0xdddddd, buttons: 0xd8b040 });
{ const cr = new THREE.Group(); const gm = MAT.gold; const band = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 20, 1, true), gm); cr.add(band); for (let k = 0; k < 6; k++) { const s = mesh(new THREE.ConeGeometry(0.045, 0.14, 6), gm); s.position.set(Math.cos(k / 6 * PI * 2) * 0.21, 0.12, Math.sin(k / 6 * PI * 2) * 0.21); cr.add(s); } const jw = mesh(new THREE.SphereGeometry(0.035, 8, 6), M.std(0xc02020, { emissive: 0x801010 })); jw.position.set(0, 0, 0.22); cr.add(jw); cr.position.y = 0.36; king.headG.add(cr); }
const rontgen = makeStick({ shirt: 0x333a44, collar: true, bowtie: 0x111111, tails: true, beard: 0x6a6a6a, hat: "hair", hatColor: 0x5a5a5a });
const dunant = makeStick({ shirt: 0x1e1e1e, collar: true, bowtie: 0x111111, tails: true, beard: 0xf0f0f0, hat: "hair", hatColor: 0xf0f0f0 });
const passy = makeStick({ shirt: 0x3a3030, collar: true, tie: 0x111111, beard: 0xd0d0d0, hat: "hair", hatColor: 0xd0d0d0 });
const lawyer = makeStick({ shirt: 0x222222, collar: true, bowtie: 0x111111, tails: true, hat: "hair", hatColor: 0x8a8a8a, faceBase: { mustache: true, browCol: "#666666" } });
const rel = [
  makeStick({ shirt: 0x6a3a2a, collar: true, bowtie: 0x222222, hat: "bowler", hatColor: 0x2a2018, faceBase: { mustache: true, browCol: "#3a2a1a" } }),
  makeStick({ shirt: 0x2e6a5a, dress: 0x2e6a5a, hat: "bonnet", hatColor: 0xe8e0c8, faceBase: { blush: true } }),
  makeStick({ shirt: 0x3a4a6a, tails: true, collar: true, bowtie: 0x222222, hat: "top", hatColor: 0x1a1a1a }),
  makeStick({ shirt: 0x9a4a5a, dress: 0x9a4a5a, hat: "bonnet", hatColor: 0xffe0e8, faceBase: { blush: true } }),
];
const wit = [
  makeStick({ shirt: 0x4a5a3a, tails: true, collar: true, bowtie: 0x222222, hat: "top", hatColor: 0x222222 }),
  makeStick({ shirt: 0x7a3030, collar: true, bowtie: 0x222222, hat: "bowler", hatColor: 0x3a2a1e, faceBase: { mustache: true, browCol: "#5a3a20" } }),
  makeStick({ shirt: 0x46505a, tails: true, collar: true, bowtie: 0x222222, hat: "bowler", hatColor: 0x5a4030 }),
  makeStick({ shirt: 0x5a3a6a, collar: true, bowtie: 0xe0c060, hat: "top", hatColor: 0x1a1a1a, faceBase: { mustache: true, browCol: "#2a2a2a" } }),
];
const editor = makeStick({ shirt: 0xe6e0d0, vest: 0x5a4a3a, collar: true, tie: 0x2a2a2a, hat: "hair", hatColor: 0x2a2a2a, faceBase: { mustache: true, browCol: "#2a2a2a" } });
const reporter = makeStick({ shirt: 0x8a7a5a, collar: true, tie: 0x6a2a2a, hat: "cap", hatColor: 0x6a5a40 });
const printer = makeStick({ shirt: 0x5a6a7a, apron: 0x3a3a3a, hat: "cap", hatColor: 0x2a2a2a });
const miners = [makeStick({ shirt: 0x7a5a3a, straps: 0x2a2a2a, hat: "cap", hatColor: 0x8a6a2a }), makeStick({ shirt: 0x5a4a3a, straps: 0x2a2a2a, hat: "cap", hatColor: 0x6a6a6a })];
const soldiers = [0, 1, 2, 3].map(() => makeStick({ shirt: 0x2c3f6a, belt: 0x1a1a1a, buttons: 0xd8b040, hat: "cap", hatColor: 0x2c3f6a }));
const historians = [makeStick({ shirt: 0x6a5a4a, collar: true, bowtie: 0x222222, hat: "hair", hatColor: 0x9a9a9a, faceBase: { mustache: true, browCol: "#777" } }), makeStick({ shirt: 0x4a5a6a, collar: true, tie: 0x2a2a2a, hat: "hair", hatColor: 0x5a3a24 })];
const AUD_DEF = [
  { shirt: 0x4a5a3a, tails: true, collar: true, bowtie: 0x222222, hat: "hair", hatColor: 0x3a2a1a },
  { shirt: 0x8c7ab8, dress: 0x8c7ab8, hat: "bonnet", hatColor: 0xffffff, faceBase: { blush: true } },
  { shirt: 0x2f5a6a, tails: true, collar: true, bowtie: 0x7a1a1a, hat: "hair", hatColor: 0x8a8a8a },
  { shirt: 0xd4a640, dress: 0xd4a640, hat: "bonnet", hatColor: 0xe8e0c8, faceBase: { blush: true } },
  { shirt: 0x6a6a6a, collar: true, bowtie: 0x222222, hat: "hair", hatColor: 0x2a2a2a, faceBase: { mustache: true } },
  { shirt: 0x3a6a4a, dress: 0x3a6a4a, hat: "bonnet", hatColor: 0xf3d9a0, faceBase: { blush: true } },
  { shirt: 0x8a5a3a, tails: true, collar: true, bowtie: 0x222222, hat: "hair", hatColor: 0x6a4a2a },
  { shirt: 0x9a3a4a, dress: 0x9a3a4a, hat: "bonnet", hatColor: 0xffe0e8, faceBase: { blush: true } },
  { shirt: 0x46505a, tails: true, collar: true, bowtie: 0x222222, hat: "hair", hatColor: 0x1a1a1a },
  { shirt: 0x5a3a6a, collar: true, bowtie: 0xe0c060, hat: "hair", hatColor: 0x5a3a24, faceBase: { mustache: true } },
];
const aud = AUD_DEF.map((d) => makeStick(d));
const everyone = [alfred, alfredY, immanuel, emil, sobrero, bertha, sohlman, king, rontgen, dunant, passy, lawyer, ...rel, ...wit, editor, reporter, printer, ...miners, ...soldiers, ...historians, ...aud];

// poses
const HAND_DOWN = { lh: [-0.28, 0.9, 0.06], rh: [0.28, 0.9, 0.06] };
const AKIMBO = { lh: [-0.3, 0.86, 0.04], rh: [0.3, 0.86, 0.04], lpole: [-1, 0.2, -0.2], rpole: [1, 0.2, -0.2] };
const ARMS_CROSSED = { lh: [0.14, 1.12, 0.22], rh: [-0.14, 1.16, 0.24], lpole: [-0.8, -0.3, 0.6], rpole: [0.8, -0.3, 0.6] };
const GASP = { lh: [-0.14, 1.82, 0.26], rh: [0.14, 1.82, 0.26], lpole: [-1, -0.5, 0], rpole: [1, -0.5, 0], lean: -0.08 };
const CHEER = { lh: [-0.5, 1.95, 0.12], rh: [0.5, 1.95, 0.12], lpole: [-1, 0, -0.3], rpole: [1, 0, -0.3] };
const POINT = { rh: [0.3, 1.45, 0.5], rpole: [1, -0.3, -0.3] };
const HOLD = { lh: [-0.16, 1.2, 0.38], rh: [0.16, 1.2, 0.38], lpole: [-1, -0.4, 0], rpole: [1, -0.4, 0] };       // holding a paper / book up
const THINK = { rh: [0.08, 1.62, 0.3], lh: [-0.12, 1.12, 0.24], rpole: [1, -0.5, 0], nod: 0.1 };
const SIT = { hipY: 0.5, lf: [-0.13, 0.04, 0.42], rf: [0.13, 0.04, 0.42], kpoleL: [0, 1, 1], kpoleR: [0, 1, 1] };
const SAD = { nod: 0.38, lh: [-0.22, 0.9, 0.12], rh: [0.22, 0.9, 0.12] };
const WRITE = { rh: [0.12, 0.98, 0.46], lh: [-0.2, 0.96, 0.42], nod: 0.32, lean: 0.12 };
const ARGUE = { rh: [0.38, 1.4, 0.36], lh: [-0.3, 0.95, 0.1], rpole: [1, -0.2, -0.2], lean: 0.08 };
const pose = (ch, pos, ry, p, face, look) => { ch.root.visible = true; applyPose(ch, pos, ry, P(p || {})); if (face) ch.setFace(face, look || { x: 0, y: 0 }); };
const sit = (ch, pos, ry, extra = {}, face) => pose(ch, pos, ry, { ...SIT, ...extra }, face);
const tk = (t, line, base = "smile") => talking(t, LS(line), LE(line)) || base;   // talking mouth during a line
const blink = (t, s, eyes = "dot") => (blinkAt(t, s) ? "closed" : eyes);

// ================================================================== props
const toggles = [];
const tog = (o) => { toggles.push(o); o.visible = false; return o; };
function makeNewspaper(state) {
  return makeBoard(0.62, 0.82, paperDraw((st) => [
    { text: st === "prize" ? "LE FIGARO · 1901" : "PARIS · 13 AVRIL 1888", size: 26, serif: true, gap: 4 }, { rule: 4 },
    ...(st === "prize" ? [{ text: "LE PRIX NOBEL", size: 92, serif: true, gap: 6 }, { text: "THE FIRST NOBEL PRIZES", size: 34, col: "#8a1a1a" }]
      : st === "you" ? [{ text: "YOUR OBITUARY", size: 84, serif: true, gap: 6 }, { text: "WHAT WILL IT SAY?", size: 38, col: "#8a1a1a" }]
        : [{ text: "LE MARCHAND", size: 88, serif: true, gap: 2 }, { text: "DE LA MORT", size: 88, serif: true, gap: 2 }, { text: "EST MORT", size: 88, serif: true, gap: 8 }, { text: "\u201CTHE MERCHANT OF DEATH IS DEAD\u201D", size: 30, col: "#8a1a1a" }]),
    { rule: 3 }, { lines: 14, cols: 3 },
  ]), { frame: false, glow: 0.25, state: state || "death" });
}
const paperHand = tog(makeNewspaper("death"));                  // newspaper Alfred holds
const dynamite = tog(new THREE.Group());
{ const b = cyl(0.045, 0.045, 0.3, M.std(0xc0322a, { roughness: 0.6 }), 0, 0, 0, dynamite, 14); b.rotation.z = PI / 2; withOutline(b, 0.008); const wick = cyl(0.006, 0.006, 0.12, M.std(0x2a2a2a), 0.2, 0.03, 0, dynamite, 6); wick.rotation.z = -0.9; const fl = flame(); fl.scale.setScalar(0.7); fl.position.set(0.25, 0.08, 0); dynamite.add(fl); dynamite.userData.fl = fl; scene.add(dynamite); }
const flask = tog(new THREE.Group());
{ const body = mesh(new THREE.SphereGeometry(0.11, 20, 16), MAT.glass, false); body.position.y = 0.11; flask.add(body); const liq = mesh(new THREE.SphereGeometry(0.095, 20, 16, 0, PI * 2, PI * 0.45, PI * 0.55), MAT.nitro, false); liq.position.y = 0.11; flask.add(liq); cyl(0.03, 0.035, 0.12, MAT.glass, 0, 0.26, 0, flask, 12); const gl = glowSprite(0xffd060, 0.5, TEX.glowWarm, flask); gl.position.y = 0.12; gl.material.opacity = 0.45; scene.add(flask); }
const moneyBag = (parent, x, y, z, s = 1) => { const g = new THREE.Group(); const b = mesh(new THREE.SphereGeometry(0.16, 16, 12), M.std(0xb89a60)); b.scale.set(1, 1.1, 1); b.position.y = 0.16; withOutline(b, 0.01); g.add(b); cyl(0.05, 0.07, 0.08, M.std(0xb89a60), 0, 0.34, 0, g, 10); const d = makeBoard(0.16, 0.16, (c, w, h) => { c.clearRect(0, 0, w, h); signText(c, "$", w / 2, h / 2, 400, "#2a1a08", null); }, { frame: false, transparent: true, parent: g }); d.position.set(0, 0.18, 0.165); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g); return g; };
function coinPile(parent, x, z, n = 18, r = 0.4) { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const c = cyl(0.07, 0.07, 0.018, MAT.gold, RR(-r, r), 0.01 + (i % 6) * 0.018, RR(-r * 0.6, r * 0.6), g, 14); c.rotation.set(RR(-0.2, 0.2), 0, RR(-0.2, 0.2)); } g.position.set(x, 0, z); parent.add(g); return g; }
const medal = (parent, s = 1) => { const g = new THREE.Group(); const d = cyl(0.3, 0.3, 0.05, MAT.gold, 0, 0, 0, g, 40); d.rotation.x = PI / 2; withOutline(d, 0.01); const face = makeBoard(0.5, 0.5, (c, w, h) => { const gr = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, "#ffe68a"); gr.addColorStop(1, "#c8901a"); c.fillStyle = gr; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 2, 0, 7); c.fill(); c.fillStyle = "#a8741a"; c.beginPath(); c.arc(w / 2, h * 0.44, w * 0.2, 0, 7); c.fill(); c.fillStyle = "#8a5a10"; c.fillRect(w * 0.36, h * 0.6, w * 0.28, h * 0.14); c.strokeStyle = "#8a5a10"; c.lineWidth = 8; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 22, 0, 7); c.stroke(); signText(c, "ALFR. NOBEL", w / 2, h * 0.86, 44, "#6a4008", null); }, { frame: false, transparent: true, glow: 0.4, parent: g }); face.position.z = 0.0; g.scale.setScalar(s); parent.add(g); return g; };
const shaft = (len) => { const g = new THREE.Group(); return g; };

// ================================================================== set builders
function room(g, o) { // open towards +z; walls at x=±w/2, z=-d/2
  const { w = 10, d = 8, h = 4.2 } = o;
  const wallM = new THREE.MeshStandardMaterial({ map: o.wall, roughness: 0.85 });
  const fl = mesh(new THREE.PlaneGeometry(w, d + 6), o.floorM || MAT.floor, false, true); fl.rotation.x = -PI / 2; fl.position.z = 3; g.add(fl);
  box(w, h, 0.2, wallM, 0, h / 2, -d / 2, g); box(0.2, h, d + 6, wallM, -w / 2, h / 2, 3, g); box(0.2, h, d + 6, wallM, w / 2, h / 2, 3, g);
  const ce = box(w, 0.2, d + 6, M.std(o.ceil || 0xe8dcc8), 0, h, 3, g); ce.castShadow = false;
  const wm = o.wainscot || MAT.dark;
  box(w, 1.0, 0.06, wm, 0, 0.5, -d / 2 + 0.13, g); box(0.06, 1.0, d + 6, wm, -w / 2 + 0.13, 0.5, 3, g); box(0.06, 1.0, d + 6, wm, w / 2 - 0.13, 0.5, 3, g);
  box(w, 0.12, 0.12, MAT.dark, 0, h - 0.06, -d / 2 + 0.16, g);
  for (const win of o.windows || []) {
    const b = makeBoard(win.w, win.h, win.view, { frameMat: MAT.dark, glow: win.glow ?? 0.8, parent: g, state: win.state });
    b.position.set(win.x, win.y, -d / 2 + 0.12); if (win.side) { b.position.set(win.side * (w / 2 - 0.12), win.y, win.x); b.rotation.y = -win.side * PI / 2; }
    for (const k of [-1, 1]) { const c = box(0.5, win.h + 0.6, 0.08, MAT.velvetM, 0, 0, 0, g); c.position.copy(b.position); if (win.side) c.position.z += k * (win.w / 2 + 0.3); else c.position.x += k * (win.w / 2 + 0.3); c.position.y = win.y + 0.1; if (win.side) c.rotation.y = PI / 2; c.position.addScaledVector(win.side ? V(-win.side, 0, 0) : V(0, 0, 1), 0.08); }
    win.board = b;
  }
  return g;
}
MAT.velvetM = new THREE.MeshStandardMaterial({ map: T.velvet, roughness: 0.9 });
function viewDraw(kind) { // window views
  return (g, w, h, st) => {
    const night = st === "night";
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, night ? "#0c1430" : kind === "snow" ? "#9ab4d0" : "#8ec0ea"); sky.addColorStop(1, night ? "#2a3a6a" : kind === "snow" ? "#e6eef6" : "#f8e2b8"); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    if (night) { g.fillStyle = "#fff"; for (let i = 0; i < 40; i++) g.fillRect(RR(0, w), RR(0, h * 0.5), 2, 2); g.fillStyle = "#f6f0d0"; g.beginPath(); g.arc(w * 0.75, h * 0.2, 26, 0, 7); g.fill(); }
    const roofs = kind === "domes" ? "#4a6a8a" : night ? "#1a1e2e" : "#6a7888";
    g.fillStyle = roofs;
    for (let x = -20; x < w; x += RR(60, 110)) { const hh = RR(h * 0.25, h * 0.5); g.fillRect(x, h - hh, RR(60, 110), hh); g.fillStyle = night ? "#ffd070" : "#d8d0c0"; for (let k = 0; k < 4; k++) g.fillRect(x + 10 + k * 18, h - hh + 20 + (k % 2) * 30, 8, 12); g.fillStyle = roofs; }
    if (kind === "domes") for (const [x, s] of [[w * 0.3, 1], [w * 0.62, 1.3]]) { g.fillStyle = "#c8a040"; g.beginPath(); g.ellipse(x, h * 0.42, 34 * s, 44 * s, 0, PI, 0); g.fill(); g.fillRect(x - 3, h * 0.42 - 70 * s, 6, 30 * s); g.fillStyle = "#e6dcc8"; g.fillRect(x - 30 * s, h * 0.42, 60 * s, 90); }
    if (kind === "snow") { g.fillStyle = "#fff"; for (let i = 0; i < 70; i++) { g.beginPath(); g.arc(RR(0, w), RR(0, h), RR(1.5, 4), 0, 7); g.fill(); } }
    if (kind === "rain") { g.strokeStyle = "rgba(200,220,255,0.35)"; g.lineWidth = 2; for (let i = 0; i < 60; i++) { const x = RR(0, w), y = RR(0, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 24); g.stroke(); } }
    g.fillStyle = "#2a1a10"; g.fillRect(w / 2 - 5, 0, 10, h); g.fillRect(0, h * 0.5 - 5, w, 10);
  };
}
function chair(g, x, z, ry, mat = MAT.dark) { const c = new THREE.Group(); box(0.5, 0.06, 0.5, mat, 0, 0.47, 0, c); for (const [a, b] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) cyl(0.025, 0.025, 0.47, mat, a, 0.235, b, c, 8); box(0.5, 0.6, 0.06, mat, 0, 0.8, -0.22, c); c.position.set(x, 0, z); c.rotation.y = ry; g.add(c); return c; }
function table(g, x, z, w, d, h = 0.78, top = MAT.dark, cloth) { const t = new THREE.Group(); box(w, 0.06, d, cloth || top, 0, h, 0, t); if (cloth) box(w + 0.04, 0.3, d + 0.04, cloth, 0, h - 0.14, 0, t); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(0.04, 0.035, h, top, a * (w / 2 - 0.1), h / 2, b * (d / 2 - 0.1), t, 8); t.position.set(x, 0, z); g.add(t); return t; }
function shelf(g, x, z, ry, w = 2, h = 2.4) { const s = new THREE.Group(); box(w, h, 0.4, MAT.dark, 0, h / 2, 0, s); for (let y = 0.3; y < h - 0.2; y += 0.55) { box(w - 0.1, 0.04, 0.36, MAT.wood, 0, y, 0.02, s); for (let x2 = -w / 2 + 0.12; x2 < w / 2 - 0.1; x2 += RR(0.07, 0.11)) { const bh = RR(0.3, 0.45); box(0.06, bh, 0.28, M.std(new THREE.Color().setHSL(RR(0, 1), 0.4, 0.35).getHex()), x2, y + 0.02 + bh / 2, 0.04, s); } } s.position.set(x, 0, z); s.rotation.y = ry; g.add(s); return s; }
function chandelier(g, x, y, z, n = 6) { const c = new THREE.Group(); cyl(0.02, 0.02, 0.8, MAT.brass, 0, 0.4, 0, c, 6); const ring = mesh(new THREE.TorusGeometry(0.45, 0.025, 6, 24), MAT.brass); ring.rotation.x = PI / 2; c.add(ring); for (let k = 0; k < n; k++) { const a = k / n * PI * 2; candle(c, Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45, 0.14); } const gl = glowSprite(0xffd8a0, 3.2, TEX.glowWarm, c); gl.material.opacity = 0.35; c.traverse((o) => (o.castShadow = false)); c.position.set(x, y, z); g.add(c); return c; }
function portraitDraw(o) { // painted portrait of a stickman
  return (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h * 0.4, 30, w / 2, h / 2, h * 0.8); gr.addColorStop(0, o.bg || "#6a5a40"); gr.addColorStop(1, "#1e1810"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = o.coat || "#2b2f3d"; g.beginPath(); g.ellipse(w / 2, h * 1.0, w * 0.42, h * 0.32, 0, PI, 0); g.fill();
    const hx = w / 2, hy = h * 0.44, hr = w * 0.24;
    g.fillStyle = "#fff"; g.strokeStyle = "#151515"; g.lineWidth = 8; g.beginPath(); g.arc(hx, hy, hr, 0, 7); g.fill(); g.stroke();
    if (o.beard) { g.fillStyle = o.beard; g.beginPath(); g.arc(hx, hy, hr - 4, 0.12 * PI, 0.88 * PI); g.quadraticCurveTo(hx, hy + hr * 0.75, hx + hr * 0.6, hy + hr * 0.45); g.fill(); }
    if (o.hair) { g.fillStyle = o.hair; g.beginPath(); g.arc(hx, hy, hr + 2, PI * 1.08, PI * 1.92); g.fill(); }
    if (o.hat === "bowler") { g.fillStyle = "#222"; g.beginPath(); g.ellipse(hx, hy - hr * 0.78, hr * 0.75, hr * 0.55, 0, PI, 0); g.fill(); g.fillRect(hx - hr, hy - hr * 0.8, hr * 2, 10); }
    g.fillStyle = "#151515"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(hx + s * hr * 0.35, hy - hr * 0.1, 10, 13, 0, 0, 7); g.fill(); }
    if (o.mouth !== "none") { g.lineWidth = 7; g.beginPath(); g.moveTo(hx - 24, hy + hr * 0.24); g.quadraticCurveTo(hx, hy + hr * (o.smile === false ? 0.18 : 0.38), hx + 24, hy + hr * 0.24); g.stroke(); }
    if (o.plaque) { // engraved name plate: name on top, dates below, each line fitted to the plate
      const two = !!o.dates, ph = two ? 84 : 46, pw = w * 0.78, px = (w - pw) / 2, py = h - ph - 14;
      g.fillStyle = "#c9a14a"; g.fillRect(px, py, pw, ph); g.strokeStyle = "#7a5a1a"; g.lineWidth = 4; g.strokeRect(px + 3, py + 3, pw - 6, ph - 6);
      const fit = (s, size) => { g.font = `700 ${size}px Fredoka`; const tw = g.measureText(s).width; return Math.min(size, Math.floor(size * (pw - 24) / tw)); };
      signText(g, o.plaque, w / 2, py + (two ? 24 : ph / 2), fit(o.plaque, 30), "#2a1a08", null);
      if (two) signText(g, o.dates, w / 2, py + 60, fit(o.dates, 28), "#2a1a08", null);
    }
    if (o.ribbon) { g.fillStyle = "#111"; g.beginPath(); g.moveTo(w - 90, 0); g.lineTo(w, 0); g.lineTo(w, 90); g.closePath(); g.fill(); }
  };
}
function addSnow(n) { const pool = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glowWhite, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0.85 })); s.scale.setScalar(0.07); s.visible = false; scene.add(s); pool.push(s); } return pool; }
const snow = addSnow(160);
function snowAt(t, c, on = true) { snow.forEach((s, i) => { s.visible = on; if (!on) return; const x = ((i * 7.31) % 16) - 8, z = ((i * 3.77) % 12) - 6, y = 7 - ((t * 0.7 + i * 0.137) % 7); s.position.set(c.x + x + Math.sin(t + i) * 0.3, y, c.z + z); }); }

// pools
const smoke = makePuffs(28, TEX.smoke, 0x6a6460);
const fire = makePuffs(22, TEX.glowWarm, 0xffa040, THREE.AdditiveBlending);
const puffW = makePuffs(18, TEX.smoke, 0xf0ece6);
const sparks = makePuffs(18, TEX.glowWarm, 0xffd080, THREE.AdditiveBlending);
const allPools = [smoke, fire, puffW, sparks];
const debris = []; for (let i = 0; i < 18; i++) { const m = box(RR(0.1, 0.35), RR(0.05, 0.12), RR(0.2, 0.6), MAT.dark); m.visible = false; scene.add(m); debris.push({ m, a: RR(0, PI * 2), sp: RR(2, 6), up: RR(4, 9), spin: RR(-8, 8) }); }
function debrisAt(t, t0, o, scale = 1) { for (const d of debris) { const u = t - t0; d.m.visible = u > 0 && u < 3.5; if (!d.m.visible) continue; const k = Math.min(u, 1.6); d.m.position.set(o.x + Math.cos(d.a) * d.sp * k * scale, Math.max(0.1, o.y + d.up * u * scale - 4.9 * u * u), o.z + Math.sin(d.a) * d.sp * k * scale); d.m.rotation.set(d.spin * k, d.a, d.spin * 0.5 * k); } }
function boomAt(t, t0, o, s = 1) { // fireball + smoke column + debris
  if (t < t0) return;
  burst(fire, t, t0, o, { life: 0.9 * s, spread: 1.6 * s, rise: 1.6 * s, size: 1.6 * s, grow: 1.4, op: 1 });
  burst(smoke, t, t0 + 0.1, o.clone().add(V(0, 0.4 * s, 0)), { life: 4.0, spread: 2.2 * s, rise: 5 * s, size: 2.4 * s, grow: 2.4, op: 0.75, stagger: 0.6 });
}

// ================================================================== APT: Alfred's Paris apartment (1888) — breakfast, nights, Bertha
const O_APT = V(0, 0, 0), A = at(O_APT);
const apt = new THREE.Group(); apt.position.copy(O_APT); scene.add(apt);
const aptWin = { x: 1.6, y: 2.2, w: 1.8, h: 2.2, view: viewDraw("paris"), state: "day" };
room(apt, { w: 10, d: 7, h: 4.4, wall: T.apt, windows: [aptWin] });
{ const rug = mesh(new THREE.PlaneGeometry(5, 3.6), M.std(0x7a3a2a, { roughness: 1 }), false, true); rug.rotation.x = -PI / 2; rug.position.set(0, 0.01, 0.2); apt.add(rug);
  shelf(apt, 4.7, -1.2, -PI / 2, 2.2, 2.6); shelf(apt, -4.7, 1.4, PI / 2, 1.8, 2.4);
  // fireplace + mantel clock + portrait on the left of the back wall
  const fp = new THREE.Group(); box(1.8, 1.2, 0.4, M.std(0xd8ccb8), 0, 0.6, 0, fp); box(1.0, 0.7, 0.42, M.std(0x1a1410), 0, 0.42, 0.02, fp); box(2.0, 0.08, 0.5, M.std(0xe6dcc8), 0, 1.24, 0, fp); fp.position.set(-2.2, 0, -3.25); apt.add(fp);
  const fg = glowSprite(0xff8a30, 1.0, TEX.glowWarm, fp); fg.position.set(0, 0.45, 0.3); fg.material.opacity = 0.6;
  box(0.3, 0.36, 0.14, MAT.gold, -2.2, 1.46, -3.2, apt);
  const por = makeBoard(0.9, 1.1, portraitDraw({ beard: "#9a9a9a", coat: "#6a4a30", plaque: "IMMANUEL NOBEL", dates: "1801–1872" }), { frameMat: MAT.gold, parent: apt }); por.position.set(-2.2, 2.6, -3.38);
  chandelier(apt, 0, 3.4, 0.2);
  table(apt, 0, 0.3, 1.6, 1.0, 0.78, MAT.dark, MAT.cloth);
  chair(apt, 0, -0.45, 0); chair(apt, 1.15, 0.3, -PI / 2);
  // breakfast: cup, plate, croissant, coffee pot
  cyl(0.05, 0.04, 0.09, MAT.white, 0.35, 0.86, 0.35, apt, 14); cyl(0.14, 0.14, 0.015, MAT.white, -0.3, 0.82, 0.4, apt, 20);
  const cr = mesh(new THREE.TorusGeometry(0.06, 0.03, 8, 14, PI * 1.3), M.std(0xd8a050)); cr.position.set(-0.3, 0.86, 0.4); cr.rotation.x = -PI / 2; apt.add(cr);
  cyl(0.07, 0.09, 0.22, MAT.brass, 0.6, 0.92, 0.05, apt, 14);
}
const aptNight = tog(new THREE.Group()); apt.add(aptNight);
const aptCandles = [candle(aptNight, -0.4, 0.81, 0.15), candle(aptNight, 0.45, 0.81, 0.1, 0.18)];
const suitcases = tog(new THREE.Group()); apt.add(suitcases);
for (let i = 0; i < 4; i++) { const s = box(0.8 - i * 0.08, 0.26, 0.5, M.std([0x6a3a1a, 0x3a4a6a, 0x5a2a2a, 0x4a5a3a][i]), 3.0, 0.13 + i * 0.27, 1.2, suitcases); s.rotation.y = RR(-0.2, 0.2); withOutline(s, 0.01); for (let k = 0; k < 2; k++) { const st = makeBoard(0.18, 0.14, (g, w, h) => { g.fillStyle = ["#e8c060", "#c04040", "#40a0c0", "#f0f0f0"][(i + k) % 4]; g.beginPath(); g.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, 0, 0, 7); g.fill(); signText(g, ["PARIS", "WIEN", "LONDON", "ROMA", "SAN REMO", "HAMBURG"][(i * 2 + k) % 6], w / 2, h / 2, 34, "#2a1a08", null); }, { frame: false, parent: suitcases }); st.position.set(3.0 - 0.2 + k * 0.32, 0.13 + i * 0.27, 1.2 + 0.26); } }
const drafts = tog(new THREE.Group()); apt.add(drafts);
for (let i = 0; i < 9; i++) { const b = mesh(new THREE.IcosahedronGeometry(0.07, 0), MAT.paper); b.position.set(RR(-1.2, 1.2), 0.07, RR(-0.4, 1.2)); drafts.add(b); }
const willPage = tog(makeBoard(0.42, 0.56, paperDraw([{ text: "TESTAMENT", size: 64, serif: true }, { rule: 3 }, { lines: 22, cols: 1 }]), { frame: false, glow: 0.2, parent: apt }));
const quill = tog(new THREE.Group()); { const f = mesh(new THREE.ConeGeometry(0.03, 0.34, 6), MAT.white); f.rotation.z = 0.5; quill.add(f); } apt.add(quill);
const aptDyn = tog(dynamite); // the stick on the breakfast table (shared prop)
const aptMedal = tog(medal(apt, 0.35)); // dynamite -> medal swap
const aptPaperTable = tog(makeNewspaper("death")); apt.add(aptPaperTable);
const doorA = new THREE.Group(); apt.add(doorA); { box(1.1, 2.3, 0.08, MAT.dark, 0.55, 1.15, 0, doorA); const kn = mesh(new THREE.SphereGeometry(0.04, 8, 6), MAT.brass); kn.position.set(0.95, 1.1, 0.06); doorA.add(kn); } doorA.position.set(-4.85, 0, -0.6); doorA.rotation.y = PI / 2;
const calBoard = tog(makeBoard(0.6, 0.8, (g, w, h, st) => { g.fillStyle = "#f6f0e2"; g.fillRect(0, 0, w, h); g.fillStyle = "#a02a2a"; g.fillRect(0, 0, w, 120); signText(g, "1876", w / 2, 64, 64, "#fff", null); signText(g, String(st || 1), w / 2, h / 2 + 70, 280, "#2a2418", null); }, { frame: false, glow: 0.25, parent: apt, state: 1 }));
calBoard.position.set(3.4, 2.1, -3.38);

// ================================================================== STUDY: St Petersburg schoolroom (1840s)
const O_STU = V(400, 0, 0), SU = at(O_STU);
const study = new THREE.Group(); study.position.copy(O_STU); scene.add(study);
room(study, { w: 8, d: 6, h: 4, wall: T.study, windows: [{ x: 2.2, y: 2.1, w: 1.6, h: 2, view: viewDraw("domes"), state: "day" }] });
table(study, 0, -0.6, 1.8, 0.9, 0.76); chair(study, 0, 0.15, PI);
for (let i = 0; i < 5; i++) box(0.34, 0.07, 0.26, M.std(new THREE.Color().setHSL(i * 0.17, 0.4, 0.35).getHex()), -0.6, 0.83 + i * 0.07, -0.7, study);
{ const gl = new THREE.Group(); const s = mesh(new THREE.SphereGeometry(0.2, 20, 14), M.std(0x5a8ab0)); s.position.y = 0.25; gl.add(s); cyl(0.12, 0.14, 0.05, MAT.dark, 0, 0.02, 0, gl, 12); gl.position.set(-0.75, 0.79, -0.85); study.add(gl); }
const chalk = makeBoard(3.2, 1.6, (g, w, h, st) => { g.fillStyle = "#1e3328"; g.fillRect(0, 0, w, h); speckle(g, w, h, 300, ["#3a5a48"], 2, 8, 0.3); const items = ["SVENSKA", "РУССКИЙ", "FRANÇAIS", "ENGLISH", "DEUTSCH"]; const n = st | 0; items.slice(0, Math.min(5, n)).forEach((s, i) => signText(g, s, w * (0.2 + (i % 3) * 0.3), 110 + Math.floor(i / 3) * 140, 70, "#f4f0e0", null)); if (n >= 6) signText(g, "⚗ CHEMISTRY", w * 0.25, 410, 64, "#f6e08a", null); if (n >= 7) signText(g, "PHYSICS ⚛", w * 0.62, 410, 64, "#9ad8f0", null); if (n >= 8) signText(g, "✒ POETRY", w * 0.88, 410, 56, "#f0b0c0", null); }, { frameMat: MAT.wood, glow: 0.3, parent: study, state: 0, res: 1.4 });
chalk.position.set(-1.4, 2.2, -2.88);
shelf(study, 3.7, 0.4, -PI / 2, 1.6, 2.2);
const blanket = tog(mesh(new THREE.BoxGeometry(0.6, 0.5, 0.36), M.std(0x8a3a3a))); study.add(blanket);

// ================================================================== TOWN: Stockholm street (1833 winter / 1864 / 1900 summer)
const O_TWN = V(800, 0, 0), TW = at(O_TWN);
const town = new THREE.Group(); town.position.copy(O_TWN); scene.add(town);
const ground = mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ map: T.snow, roughness: 0.95 }), false, true); ground.rotation.x = -PI / 2; town.add(ground);
const groundSummer = mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ map: T.cobble, roughness: 0.9 }), false, true); groundSummer.rotation.x = -PI / 2; groundSummer.position.y = 0.005; town.add(groundSummer);
const roofSnow = [];
function facade(col, x, z, wid, hgt, ry, door) {
  const t = tex(512, 512, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); speckle(g, w, h, 200, ["#ffffff", "#000000"], 2, 6, 0.06); const cols = 3, rows = 3; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x0 = 50 + c * 150, y0 = 50 + r * 150; if (door && r === 2 && c === 1) continue; g.fillStyle = "#f2ecde"; g.fillRect(x0 - 8, y0 - 8, 96, 116); const gr = g.createLinearGradient(x0, y0, x0 + 80, y0 + 100); gr.addColorStop(0, "#4a6070"); gr.addColorStop(1, "#ffd890"); g.fillStyle = gr; g.fillRect(x0, y0, 80, 100); g.fillStyle = "#f2ecde"; g.fillRect(x0 + 37, y0, 6, 100); g.fillRect(x0, y0 + 46, 80, 6); } if (door) { g.fillStyle = "#3a2414"; g.fillRect(200, 340, 110, 172); g.fillStyle = "#c8a040"; g.beginPath(); g.arc(290, 430, 6, 0, 7); g.fill(); } });
  const b = new THREE.Group(); const m = box(wid, hgt, 6, new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }), 0, hgt / 2, 0, b);
  const roof = mesh(new THREE.CylinderGeometry(0.01, 3.4, 2.2, 4, 1), M.std(0x5a3a2e)); roof.rotation.y = PI / 4; roof.scale.set(wid / 4.6, 1, 1.4); roof.position.y = hgt + 1.1; b.add(roof);
  const sn = mesh(new THREE.CylinderGeometry(0.01, 3.5, 2.25, 4, 1), M.std(0xf4f8fc)); sn.rotation.y = PI / 4; sn.scale.set(wid / 4.5, 1, 1.42); sn.position.y = hgt + 1.15; b.add(sn); roofSnow.push(sn);
  box(0.5, 1.4, 0.5, M.std(0x6a4a3a), wid * 0.25, hgt + 1.4, 0, b);
  b.position.set(x, 0, z); b.rotation.y = ry; town.add(b); return b;
}
const TCOL = ["#d8a860", "#c8584a", "#e8d6a8", "#7a9ab0", "#d88a4a", "#b8c8a0", "#e0b8a0"];
for (let i = 0; i < 7; i++) { facade(TCOL[i], -12 + i * 4.6, -8, 4.4, 7 + (i % 3) * 0.8, 0, i === 3); facade(TCOL[(i + 3) % 7], -12 + i * 4.6, 8, 4.4, 6.5 + (i % 2), PI, false); }
const HOUSE_DOOR = V(1.8, 0, -4.95);  // the Nobel family door (house i=3)
const gasLamps = []; for (const x of [-6, 4, 12]) for (const z of [-4.2, 4.2]) { const l = new THREE.Group(); cyl(0.05, 0.07, 3.2, MAT.iron, 0, 1.6, 0, l, 8); box(0.3, 0.4, 0.3, MAT.glass, 0, 3.35, 0, l); const gl = glowSprite(0xffd890, 1.2, TEX.glowWarm, l); gl.position.y = 3.35; gasLamps.push(gl); l.position.set(x, 0, z); town.add(l); }
const doorNotice = tog(makeBoard(0.6, 0.8, (g, w, h, st) => { g.fillStyle = "#f2ead6"; g.fillRect(0, 0, w, h); speckle(g, w, h, 100, ["#d8ccb0"], 1, 4, 0.3); const s = st === "ban" ? ["FÖRBUD", "NITRO-", "GLYCERIN", "FORBIDDEN"] : ["KONKURS", "BANKRUPT", "1833", ""]; s.forEach((tx, i) => signText(g, tx, w / 2, 90 + i * 120, i === 0 ? 96 : 66, i === 0 ? "#a01a1a" : "#2a2418", null)); }, { frame: false, glow: 0.3, parent: town, state: "bank" }));
doorNotice.position.set(1.8, 1.6, -4.92);
const banner1833 = tog(makeBoard(6, 1.0, (g, w, h) => { g.fillStyle = "#1e3a6a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#f0d060"; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); signText(g, "STOCKHOLM · 1833", w / 2, h / 2 + 6, 150, "#f6e6b0", null); }, { frame: false, glow: 0.5, parent: town }));
banner1833.position.set(0, 6.0, -1);
const plaque1900 = tog(makeBoard(3.4, 0.9, (g, w, h) => { g.fillStyle = "#c9a14a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#5a3a10"; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); signText(g, "NOBELSTIFTELSEN · 1900", w / 2, h / 2 + 6, 110, "#2a1a08", null); }, { frame: false, glow: 0.4, parent: town }));
plaque1900.position.set(1.8, 3.4, -4.93);
const ribbon = tog(box(3.0, 0.12, 0.03, MAT.red, 1.8, 1.4, -4.2, town));
const bridgeModel = new THREE.Group(); town.add(bridgeModel); { box(1.4, 0.06, 0.3, MAT.wood, 0, 0.9, 0, bridgeModel); for (const x of [-0.6, 0.6]) cyl(0.03, 0.03, 0.9, MAT.wood, x, 0.45, 0, bridgeModel, 6); const arch = mesh(new THREE.TorusGeometry(0.6, 0.03, 6, 20, PI), MAT.iron); arch.position.y = 0.92; bridgeModel.add(arch); table(bridgeModel, 0, 0, 1.8, 0.6, 0.0); } bridgeModel.position.set(-2.4, 0.0, -2.6);
const baby = tog(new THREE.Group()); { const b = mesh(new THREE.SphereGeometry(0.15, 14, 10), MAT.white); b.scale.set(1.6, 1, 1); baby.add(b); const hd = mesh(new THREE.SphereGeometry(0.09, 14, 10), MAT.white); hd.position.x = 0.22; withOutline(hd, 0.008); baby.add(hd); } scene.add(baby);
const sickChair = chair(town, -6.5, -2.6, 0.6, MAT.wood); sickChair.visible = false; toggles.push(sickChair);

// interiors: walls must not block the sun's light into the room
for (const g of [apt, study]) g.traverse((o) => { if (o.isMesh && (o.geometry.type === "BoxGeometry") && (o.geometry.parameters.height >= 4 || o.geometry.parameters.depth >= 9 || o.geometry.parameters.width >= 8)) o.castShadow = false; });
const noWallShadow = (g) => g.traverse((o) => { if (o.isMesh && o.geometry.type === "BoxGeometry" && (o.geometry.parameters.height >= 3.5 || o.geometry.parameters.depth >= 9 || o.geometry.parameters.width >= 8)) o.castShadow = false; });

// ================================================================== LAB: Stockholm family workshop (1864) / factory
const O_LAB = V(2000, 0, 0), LB = at(O_LAB);
const lab = new THREE.Group(); lab.position.copy(O_LAB); scene.add(lab);
room(lab, { w: 10, d: 7, h: 4.2, wall: T.lab, floorM: new THREE.MeshStandardMaterial({ map: T.boards, roughness: 0.9 }), ceil: 0x8a7a68, windows: [{ x: 2.6, y: 2.4, w: 1.4, h: 1.4, view: viewDraw("paris"), state: "day", glow: 0.6 }] });
noWallShadow(lab);
const bench = table(lab, 0, -1.6, 3.6, 1.0, 0.92, MAT.wood);
const labGlass = []; for (let i = 0; i < 7; i++) { const g = new THREE.Group(); const b = mesh(new THREE.CylinderGeometry(0.05 + (i % 3) * 0.02, 0.08 + (i % 2) * 0.03, 0.26 + (i % 3) * 0.08, 14), MAT.glass, false); b.position.y = 0.15; g.add(b); const lq = mesh(new THREE.CylinderGeometry(0.045 + (i % 3) * 0.02, 0.075 + (i % 2) * 0.03, 0.12, 14), i % 2 ? MAT.nitro : M.std(0x7ab0d8, { transparent: true, opacity: 0.7 }), false); lq.position.y = 0.08; g.add(lq); g.position.set(-1.5 + i * 0.45, 0.95, -1.75 + (i % 2) * 0.2); lab.add(g); labGlass.push(g); }
const barrels = []; for (let i = 0; i < 4; i++) { const b = cyl(0.32, 0.32, 0.8, MAT.wood, -3.8 + (i % 2) * 0.7, 0.4, -2.6 + Math.floor(i / 2) * 0.75, lab, 16); withOutline(b, 0.01); barrels.push(b); }
shelf(lab, 4.7, -1, -PI / 2, 2, 2.4);
const labLamp = glowSprite(0xffc070, 3, TEX.glowWarm, lab); labLamp.position.set(0, 3.2, -1); labLamp.material.opacity = 0.35;
const labDanger = makeBoard(1.4, 0.7, (g, w, h) => { g.fillStyle = "#f0d040"; g.fillRect(0, 0, w, h); g.fillStyle = "#111"; for (let x = -h; x < w; x += 60) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 30, h); g.lineTo(x + 30 + h * 0.3, h - 40); g.lineTo(x + h * 0.3, h - 40); g.fill(); } signText(g, "NITROGLYCERIN", w / 2, h * 0.38, 90, "#111", null); }, { frame: false, glow: 0.35, parent: lab }); labDanger.position.set(-1.6, 2.6, -3.38);
const labRuin = tog(new THREE.Group()); lab.add(labRuin);
for (let i = 0; i < 22; i++) { const b = box(RR(0.3, 1.2), RR(0.06, 0.16), RR(0.2, 0.5), M.std(0x2a2018), RR(-3.5, 3.5), 0.05, RR(-2.8, 1.5), labRuin); b.rotation.set(RR(-0.3, 0.3), RR(0, PI), RR(-0.3, 0.3)); }
const labWhole = new THREE.Group(); lab.add(labWhole); for (const g of [...labGlass]) { lab.remove(g); labWhole.add(g); }
const kegs = tog(new THREE.Group()); lab.add(kegs); // factory crates of dynamite
for (let i = 0; i < 12; i++) { const c = box(0.6, 0.4, 0.4, MAT.wood, -2 + (i % 4) * 0.66, 0.2 + Math.floor(i / 8) * 0.42, 0.6 + (Math.floor(i / 4) % 2) * 0.46, kegs); withOutline(c, 0.008); const lb = makeBoard(0.4, 0.2, (g, w, h) => { g.fillStyle = "#e8dcc0"; g.fillRect(0, 0, w, h); signText(g, "DYNAMITE", w / 2, h / 2, 120, "#a01a1a", null); }, { frame: false, parent: kegs }); lb.position.set(c.position.x, c.position.y, c.position.z + 0.205); }
const memorial = tog(new THREE.Group()); lab.add(memorial); { candle(memorial, -0.3, 0.92, -1.3); candle(memorial, 0.3, 0.92, -1.3, 0.18); const fr = makeBoard(0.5, 0.62, portraitDraw({ coat: "#3c6a9a", plaque: "EMIL NOBEL", dates: "1843–1864", bg: "#4a4a50", ribbon: true }), { frameMat: MAT.dark, parent: memorial }); fr.position.set(0, 1.27, -1.5); fr.rotation.x = -0.1; }

// ================================================================== LAKE: Mälaren barge / Panama harbour / San Remo terrace
const O_LAK = V(1200, 0, 0), LK = at(O_LAK);
const lake = new THREE.Group(); lake.position.copy(O_LAK); scene.add(lake);
const waterMat = new THREE.MeshStandardMaterial({ map: T.water, roughness: 0.25, metalness: 0.2 });
const water = mesh(new THREE.PlaneGeometry(300, 300), waterMat, false, true); water.rotation.x = -PI / 2; lake.add(water);
for (let i = 0; i < 9; i++) { const hl = mesh(new THREE.SphereGeometry(RR(10, 18), 18, 10), M.std(0x4a6a3a, { roughness: 1 })); hl.scale.y = RR(0.2, 0.35); hl.position.set(-60 + i * 15 + RR(-4, 4), -1, -55 + RR(-6, 6)); lake.add(hl); for (let k = 0; k < 6; k++) { const tr = mesh(new THREE.ConeGeometry(1.2, 4, 7), M.std(0x2e4a2a)); tr.position.set(hl.position.x + RR(-8, 8), RR(2, 4), hl.position.z + RR(2, 8)); lake.add(tr); } }
const barge = new THREE.Group(); lake.add(barge);
{ const hull = box(7, 0.7, 3.4, MAT.dark, 0, 0.15, 0, barge); withOutline(hull, 0.015); box(7.2, 0.12, 3.6, MAT.wood, 0, 0.52, 0, barge); const hut = box(3, 2.2, 2.4, new THREE.MeshStandardMaterial({ map: T.boards, roughness: 0.9 }), 0.8, 1.68, -0.1, barge); withOutline(hut, 0.015); const rf = box(3.4, 0.14, 2.8, M.std(0x4a3a2e), 0.8, 2.85, -0.1, barge); rf.rotation.z = 0.05; const wd = makeBoard(0.6, 0.5, viewDraw("paris"), { frameMat: MAT.dark, glow: 0.8, parent: barge, state: "night" }); wd.position.set(0.8, 1.8, 1.12); for (let i = 0; i < 3; i++) cyl(0.25, 0.25, 0.6, MAT.wood, -2.6 + i * 0.6, 0.88, 1.0, barge, 12); cyl(0.04, 0.04, 2, MAT.iron, -3.2, 1.5, -1.2, barge, 6); }
const bargeGlow = glowSprite(0xffc070, 2.2, TEX.glowWarm, barge); bargeGlow.position.set(0.8, 1.8, 1.4); bargeGlow.material.opacity = 0.5;
barge.position.set(0, 0, 0);
// Panama ship (for the world-explosions montage)
const ship = tog(new THREE.Group()); lake.add(ship);
{ box(12, 1.6, 3, M.std(0x2a2a2a), 0, 0.6, 0, ship); box(12.2, 0.2, 3.1, M.std(0xa02020), 0, -0.1, 0, ship); for (const x of [-3, 1, 4]) cyl(0.12, 0.14, 8, MAT.wood, x, 5, 0, ship, 8); box(3, 1.2, 2.2, MAT.wood, 2.5, 2, 0, ship); cyl(0.5, 0.5, 2.6, M.std(0xc0a040), -0.8, 2.6, 0, ship, 14); }
ship.position.set(10, 0, -24);
// San Remo terrace: stone balustrade, empty chair, cypress, sunset sea
const terrace = new THREE.Group(); lake.add(terrace); terrace.position.set(-40, 0, 20);
{ const fl = box(10, 2.4, 6, new THREE.MeshStandardMaterial({ map: T.plaster, roughness: 0.9 }), 0, 1.2, 0, terrace); box(10, 0.12, 0.4, MAT.stone, 0, 3.4, 2.8, terrace); for (let i = 0; i < 19; i++) cyl(0.07, 0.1, 1, M.std(0xe6dcc8), -4.5 + i * 0.5, 2.9, 2.8, terrace, 10); const wl = box(10, 4, 0.3, new THREE.MeshStandardMaterial({ map: T.plaster }), 0, 4.4, -2.9, terrace); for (const x of [-4.2, 4.2]) { const c = mesh(new THREE.ConeGeometry(0.6, 4.6, 9), M.std(0x2a4a2a)); c.position.set(x, 4.7, 2.2); terrace.add(c); } table(terrace, 1.1, 0.4, 0.8, 0.8, 0.76, MAT.iron).position.y = 2.4; }
const emptyChair = chair(terrace, 0, 0.6, 0.4, MAT.iron); emptyChair.position.y = 2.4;
const terraceBlanket = box(0.48, 0.03, 0.46, M.std(0x7a4a3a), 0, 2.4 + 0.5, 0.6, terrace); terraceBlanket.rotation.y = 0.4;
const villaSign = makeBoard(1.6, 0.5, (g, w, h) => { g.fillStyle = "#d8c8a8"; g.fillRect(0, 0, w, h); signText(g, "VILLA NOBEL · SAN REMO", w / 2, h / 2, 64, "#3a2a18", null); }, { frame: false, parent: terrace }); villaSign.position.set(-2.6, 4.2, -2.73);

// ================================================================== MAP: world map table (bans, factories, routes)
const O_MAP = V(1600, 0, 0), MP = at(O_MAP);
const mapSet = new THREE.Group(); mapSet.position.copy(O_MAP); scene.add(mapSet);
room(mapSet, { w: 12, d: 8, h: 4.6, wall: T.salon, ceil: 0x3a3028 }); noWallShadow(mapSet);
table(mapSet, 0, 0, 6.6, 3.8, 0.85, MAT.dark);
const LAND = [ // rough continent polygons [lon, lat]
  [[-128, 50], [-123, 60], [-100, 68], [-80, 66], [-62, 50], [-70, 42], [-80, 32], [-82, 25], [-97, 26], [-105, 20], [-95, 15], [-80, 8], [-77, 8], [-90, 15], [-105, 22], [-117, 32], [-124, 40]],
  [[-80, 10], [-62, 11], [-50, 0], [-36, -6], [-40, -8]],
  [[-10, 36], [-9, 44], [-2, 48], [-5, 54], [5, 54], [8, 58], [12, 66], [25, 71], [40, 68], [60, 70], [72, 72], [72, 40], [48, 30], [36, 36], [26, 40], [22, 36], [12, 44], [14, 38], [5, 43], [-2, 37]],
  [[-17, 21], [-10, 31], [10, 37], [32, 31], [44, 12], [51, 11], [40, -8], [10, -8], [9, 4], [-8, 4], [-17, 14]],
  [[-8, 52], [-6, 55], [-3, 59], [1, 53], [-5, 50]],
  [[5, 58], [11, 59], [18, 63], [24, 66], [20, 69], [12, 66], [5, 62]],
];
const LON0 = -130, LON1 = 72, LAT0 = -8, LAT1 = 73;
const mxy = (lon, lat, w, h) => [((lon - LON0) / (LON1 - LON0)) * w, (1 - (lat - LAT0) / (LAT1 - LAT0)) * h];
const PLACES = { stockholm: [18, 59.3], petersburg: [30.3, 59.9], paris: [2.3, 48.9], hamburg: [10, 53.5], panama: [-79.5, 9], sanfran: [-122.4, 37.8], london: [-0.1, 51.5], sanremo: [7.8, 43.8], cannes: [7, 43.5], kristiania: [10.7, 59.9], newyork: [-74, 40.7], vienna: [16.4, 48.2], scotland: [-4.5, 55.8], glasgow: [-4.2, 55.9], spain: [-3.7, 40.4], italy: [12.5, 42], ger: [13, 52], usa: [-90, 39], russia: [45, 56], budapest: [19, 47.5], bofors: [14.4, 59.3] };
const FACT = ["stockholm", "hamburg", "paris", "glasgow", "spain", "italy", "ger", "usa", "newyork", "vienna", "budapest", "russia", "kristiania", "sanfran", "london", "scotland"];
function mapDraw(g, w, h, st) {
  st = st || {};
  g.fillStyle = "#e8d6aa"; g.fillRect(0, 0, w, h); speckle(g, w, h, 600, ["#d6c090", "#f2e4c0"], 2, 10, 0.4);
  g.fillStyle = "#b8d0d0"; g.fillRect(14, 14, w - 28, h - 28);
  g.strokeStyle = "rgba(60,80,90,0.18)"; g.lineWidth = 2; for (let lon = -120; lon <= 60; lon += 20) { const [x] = mxy(lon, 0, w, h); g.beginPath(); g.moveTo(x, 14); g.lineTo(x, h - 14); g.stroke(); } for (let lat = 0; lat <= 70; lat += 10) { const [, y] = mxy(0, lat, w, h); g.beginPath(); g.moveTo(14, y); g.lineTo(w - 14, y); g.stroke(); }
  for (const poly of LAND) { g.fillStyle = "#d8c08a"; g.strokeStyle = "#7a5a30"; g.lineWidth = 4; g.beginPath(); poly.forEach(([lo, la], i) => { const [x, y] = mxy(lo, la, w, h); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fill(); g.stroke(); }
  g.strokeStyle = "#7a5a30"; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
  const P2 = (k) => mxy(...PLACES[k], w, h);
  for (const r of st.routes || []) { const [a, b] = [P2(r[0]), P2(r[1])]; const u = r[2] ?? 1; g.strokeStyle = r[3] || "#a01a1a"; g.lineWidth = 9; g.setLineDash([22, 14]); g.beginPath(); g.moveTo(...a); const mx = (a[0] + b[0]) / 2, my = Math.min(a[1], b[1]) - 60; const N = 30; for (let i = 1; i <= N * u; i++) { const s = i / N; g.lineTo((1 - s) ** 2 * a[0] + 2 * (1 - s) * s * mx + s * s * b[0], (1 - s) ** 2 * a[1] + 2 * (1 - s) * s * my + s * s * b[1]); } g.stroke(); g.setLineDash([]); }
  for (let i = 0; i < (st.factories || 0); i++) { const [x, y] = P2(FACT[i % FACT.length]); const ox = (i >= FACT.length ? 26 : 0); g.fillStyle = "#4a3a2a"; g.fillRect(x - 18 + ox, y - 14, 36, 24); g.fillRect(x + 6 + ox, y - 34, 9, 22); g.fillStyle = "#e8c050"; g.fillRect(x - 12 + ox, y - 6, 8, 8); }
  for (const b of st.booms || []) { const [x, y] = P2(b); g.fillStyle = "#ff8a20"; g.beginPath(); for (let k = 0; k < 16; k++) { const r = k % 2 ? 22 : 48; const a = (k / 16) * PI * 2; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); g.fillStyle = "#ffe060"; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); }
  for (const b of st.bans || []) { const [x, y] = P2(b); g.strokeStyle = "#c01010"; g.lineWidth = 10; g.beginPath(); g.arc(x, y, 34, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x - 24, y - 24); g.lineTo(x + 24, y + 24); g.stroke(); }
  for (const p of st.pins || []) { const [x, y] = P2(p[0]); g.fillStyle = "#c01a1a"; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); g.strokeStyle = "#2a0a0a"; g.lineWidth = 4; g.stroke(); if (p[1]) signText(g, p[1], x + (p[2] || 0), y - 40, 46, "#2a1a08", "#f2e4c0", "700", 0.2); }
  if (st.title) { g.fillStyle = "rgba(242,228,192,0.92)"; g.fillRect(w / 2 - 520, h - 130, 1040, 100); signText(g, st.title, w / 2, h - 80, 72, "#5a1a10", null); }
}
const mapBoard = makeBoard(6.2, 3.4, mapDraw, { frame: false, glow: 0.4, parent: mapSet, res: 2.4, state: {} });
mapBoard.rotation.x = -PI / 2; mapBoard.position.set(0, 0.89, 0);
chandelier(mapSet, 0, 3.8, 0, 8);
const mapCounter = tog(makeBoard(2.6, 1.0, (g, w, h, st) => { g.fillStyle = "#1a1410"; g.fillRect(0, 0, w, h); g.strokeStyle = "#c8a040"; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); signText(g, st || "", w / 2, h / 2 + 6, 120, "#f6e6b0", null); }, { frame: false, glow: 0.7, parent: mapSet, state: "" }));
mapCounter.position.set(0, 2.6, -3.85);

// ================================================================== BLUE: blueprint explainer wall (mechanisms)
const O_BLU = V(2400, 0, 0), BL = at(O_BLU);
const blue = new THREE.Group(); blue.position.copy(O_BLU); scene.add(blue);
{ const fl = mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: T.grid, roughness: 0.8 }), false, true); fl.rotation.x = -PI / 2; blue.add(fl); }
const BP = { line: "#e6f2ff", dim: "rgba(200,225,255,0.55)", hot: "#ffd060", red: "#ff6a5a", green: "#8af0a0" };
function bpBg(g, w, h, title) { g.fillStyle = "#123c6a"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(170,210,255,0.22)"; g.lineWidth = 2; for (let x = 0; x < w; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.strokeStyle = BP.line; g.lineWidth = 8; g.strokeRect(16, 16, w - 32, h - 32); if (title) { signText(g, title, w / 2, 76, 70, BP.line, null); g.fillStyle = BP.dim; g.fillRect(w / 2 - 300, 120, 600, 4); } }
function bpLabel(g, s, x, y, sz = 48, col = BP.line) { signText(g, s, x, y, sz, col, "#0a2440", "700", 0.18); }
function bottle(g, x, y, s, fill, col) { g.strokeStyle = BP.line; g.lineWidth = 6; g.beginPath(); g.moveTo(x - 20 * s, y - 120 * s); g.lineTo(x - 20 * s, y - 70 * s); g.quadraticCurveTo(x - 70 * s, y - 50 * s, x - 70 * s, y); g.lineTo(x + 70 * s, y); g.quadraticCurveTo(x + 70 * s, y - 50 * s, x + 20 * s, y - 70 * s); g.lineTo(x + 20 * s, y - 120 * s); g.stroke(); g.fillStyle = col || BP.hot; g.globalAlpha = 0.85; g.fillRect(x - 66 * s, y - 50 * s * fill, 132 * s, 50 * s * fill); g.globalAlpha = 1; }
function stickD(g, x, y, l, lit) { g.fillStyle = "#c8443a"; g.strokeStyle = BP.line; g.lineWidth = 5; g.beginPath(); g.roundRect(x - l / 2, y - 26, l, 52, 20); g.fill(); g.stroke(); g.strokeStyle = "#f0f0f0"; g.beginPath(); g.moveTo(x + l / 2, y); g.quadraticCurveTo(x + l / 2 + 40, y - 10, x + l / 2 + 60, y - 40); g.stroke(); if (lit) { g.fillStyle = BP.hot; g.beginPath(); g.arc(x + l / 2 + 62, y - 44, 16, 0, 7); g.fill(); } }
// diagram states, each draws the full board
const DIAG = {
  nitro(g, w, h, u) { bpBg(g, w, h, "NITROGLYCERIN  C\u2083H\u2085N\u2083O\u2089"); bottle(g, w * 0.3, h * 0.78, 2.2, 0.7); bpLabel(g, "OILY LIQUID", w * 0.3, h * 0.88); const sh = u > 0.5; g.strokeStyle = sh ? BP.red : BP.dim; g.lineWidth = 6; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(w * 0.47, h * (0.4 + i * 0.08)); g.lineTo(w * 0.53, h * (0.4 + i * 0.08)); g.stroke(); } g.fillStyle = "#8a7e70"; g.beginPath(); g.moveTo(w * 0.6, h * 0.82); g.lineTo(w * 0.66, h * 0.4); g.lineTo(w * 0.86, h * 0.36); g.lineTo(w * 0.92, h * 0.82); g.fill(); if (sh) { g.strokeStyle = "#101010"; g.lineWidth = 7; g.beginPath(); g.moveTo(w * 0.7, h * 0.4); g.lineTo(w * 0.76, h * 0.56); g.lineTo(w * 0.72, h * 0.66); g.lineTo(w * 0.8, h * 0.82); g.moveTo(w * 0.76, h * 0.56); g.lineTo(w * 0.86, h * 0.6); g.stroke(); } bpLabel(g, "1 DROP \u2192 SHATTERS ROCK", w * 0.76, h * 0.9, 46, BP.hot); },
  unstable(g, w, h, u) { bpBg(g, w, h, "WILDLY UNSTABLE"); const icons = [["BUMP", "\u270A"], ["JOLT", "\u21AF"], ["HEAT", "\u2668"]]; icons.forEach(([s, ic], i) => { const x = w * (0.2 + i * 0.3), y = h * 0.5; const on = u > i / 3; g.strokeStyle = on ? BP.red : BP.dim; g.lineWidth = 8; g.beginPath(); g.arc(x, y, 130, 0, 7); g.stroke(); bpLabel(g, ic, x, y - 6, 150, on ? BP.hot : BP.dim); bpLabel(g, s, x, y + 190, 64, on ? BP.red : BP.dim); }); if (u > 0.95) bpLabel(g, "= BOOM", w / 2, h * 0.9, 80, BP.red); },
  mix(g, w, h, u) { bpBg(g, w, h, "1867 \u00B7 THE TRICK"); bottle(g, w * 0.2, h * 0.72, 1.8, 0.8); bpLabel(g, "NITROGLYCERIN", w * 0.2, h * 0.84, 44); bpLabel(g, "+", w * 0.37, h * 0.6, 120); g.fillStyle = "#e8e0d0"; g.beginPath(); g.moveTo(w * 0.44, h * 0.74); g.quadraticCurveTo(w * 0.53, h * 0.44, w * 0.62, h * 0.74); g.fill(); for (let i = 0; i < 40; i++) { g.fillStyle = BP.dim; g.beginPath(); g.arc(w * (0.46 + ((i * 37) % 15) / 100), h * (0.6 + ((i * 53) % 12) / 100), 5, 0, 7); g.fill(); } bpLabel(g, "KIESELGUHR", w * 0.53, h * 0.84, 44); if (u > 0.45) { bpLabel(g, "=", w * 0.69, h * 0.6, 120); g.save(); g.translate(w * 0.84, h * 0.58); g.scale(1.3, 1.3); g.fillStyle = "#e6f2ff"; g.font = "700 30px Fredoka"; g.textAlign = "center"; for (let k = 0; k < 6; k++) { g.strokeStyle = BP.line; g.lineWidth = 3; g.beginPath(); g.ellipse(-50 + k * 20, -10 + (k % 2) * 30, 28, 18, 0.4, 0, 7); g.stroke(); } g.restore(); bpLabel(g, "FOSSILS OF TINY ALGAE", w * 0.84, h * 0.84, 40, BP.hot); } },
  sponge(g, w, h, u) { bpBg(g, w, h, "LIKE A SPONGE"); const n = 48; for (let i = 0; i < n; i++) { const x = w * 0.15 + (i % 8) * 70, y = h * 0.3 + Math.floor(i / 8) * 70; g.strokeStyle = BP.line; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 28, 0, 7); g.stroke(); if (i / n < u * 1.4) { g.fillStyle = BP.hot; g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); } } bpLabel(g, "LIQUID TRAPPED IN THE PORES", w * 0.3, h * 0.9, 44); if (u > 0.5) { const k = clamp((u - 0.5) * 2); for (let i = 0; i < 3; i++) stickD(g, w * 0.76, h * (0.38 + i * 0.16), 300 * k + 40, false); bpLabel(g, "PASTE \u2192 STICKS", w * 0.76, h * 0.9, 50, BP.hot); } },
  safe(g, w, h, u) { bpBg(g, w, h, "SAFE TO HANDLE"); const panels = [["DROP IT", "\u2193"], ["CARRY IT", "\u2194"], ["NO BOOM", "\u2714"]]; panels.forEach(([s, ic], i) => { const x = w * (0.18 + i * 0.21), on = u > i * 0.22; g.strokeStyle = on ? BP.green : BP.dim; g.lineWidth = 7; g.strokeRect(x - 120, h * 0.3, 240, 300); stickD(g, x - 20, h * 0.44, 150, false); bpLabel(g, ic, x, h * 0.6, 90, on ? BP.green : BP.dim); bpLabel(g, s, x, h * 0.75, 44, on ? BP.green : BP.dim); }); const on = u > 0.66; g.strokeStyle = on ? BP.hot : BP.dim; g.strokeRect(w * 0.8 - 140, h * 0.3, 280, 300); g.fillStyle = "#b0b8c0"; g.fillRect(w * 0.8 - 30, h * 0.36, 60, 110); bpLabel(g, "BLASTING CAP", w * 0.8, h * 0.62, 40, on ? BP.hot : BP.dim); bpLabel(g, "ONLY THIS", w * 0.8, h * 0.72, 40, on ? BP.hot : BP.dim); bpLabel(g, "SETS IT OFF", w * 0.8, h * 0.78, 40, on ? BP.hot : BP.dim); },
  name(g, w, h, u) { bpBg(g, w, h, ""); bpLabel(g, "\u03B4\u03CD\u03BD\u03B1\u03BC\u03B9\u03C2", w / 2, h * 0.3, 150, BP.dim); bpLabel(g, "(DUNAMIS) = POWER", w / 2, h * 0.45, 64, BP.line); if (u > 0.5) bpLabel(g, "DYNAMITE", w / 2, h * 0.72, 220 * (0.8 + 0.2 * popIn(u, 0.5, 0.2)), BP.hot); },
  uses(g, w, h, u) { bpBg(g, w, h, "WHAT DYNAMITE BUILT"); const items = ["TUNNELS", "CANALS", "RAILWAYS", "MINES"]; items.forEach((s, i) => { const on = u > i / 4; const x = w * (0.16 + i * 0.226), y = h * 0.5; g.strokeStyle = on ? BP.hot : BP.dim; g.lineWidth = 7; g.strokeRect(x - 150, y - 170, 300, 260); g.lineWidth = 6; if (i === 0) { g.beginPath(); g.moveTo(x - 130, y + 70); g.lineTo(x - 20, y - 140); g.lineTo(x + 130, y + 70); g.stroke(); g.beginPath(); g.arc(x, y + 70, 50, PI, 0); g.stroke(); } if (i === 1) { for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x - 130, y - 40 + k * 30); g.bezierCurveTo(x - 60, y - 60 + k * 30, x + 40, y - 20 + k * 30, x + 130, y - 40 + k * 30); g.stroke(); } } if (i === 2) { g.beginPath(); g.moveTo(x - 130, y + 40); g.lineTo(x + 130, y + 40); g.moveTo(x - 130, y + 70); g.lineTo(x + 130, y + 70); g.stroke(); for (let k = 0; k < 7; k++) g.fillRect(x - 120 + k * 40, y + 32, 10, 50); g.strokeRect(x - 70, y - 60, 120, 80); } if (i === 3) { g.beginPath(); g.moveTo(x - 60, y + 70); g.lineTo(x - 60, y - 120); g.lineTo(x + 60, y - 120); g.lineTo(x + 60, y + 70); g.stroke(); g.beginPath(); g.moveTo(x - 100, y - 60); g.lineTo(x, y - 140); g.lineTo(x + 100, y - 60); g.stroke(); } bpLabel(g, s, x, y + 130, 50, on ? BP.hot : BP.dim); }); if (u > 0.9) bpLabel(g, "DECADES \u2192 YEARS", w / 2, h * 0.9, 64, BP.green); },
  money(g, w, h, u) { bpBg(g, w, h, "ALFRED NOBEL, INDUSTRIALIST"); const stats = [["20+", "COUNTRIES"], ["355", "PATENTS"], ["$$$", "ONE OF EUROPE'S RICHEST"]]; stats.forEach(([n, s], i) => { const on = u > i / 3; const x = w * (0.2 + i * 0.3); bpLabel(g, on ? (i === 1 ? String(Math.round(355 * clamp((u - 0.33) * 3))) : n) : "", x, h * 0.48, 160, BP.hot); bpLabel(g, on ? s : "", x, h * 0.68, i === 2 ? 34 : 48, BP.line); }); },
  armies(g, w, h, u) { bpBg(g, w, h, "BUT ARMIES WANT IT TOO"); g.strokeStyle = BP.line; g.lineWidth = 8; g.beginPath(); g.arc(w * 0.3, h * 0.66, 70, 0, 7); g.stroke(); g.beginPath(); g.moveTo(w * 0.3, h * 0.66); g.lineTo(w * 0.62, h * 0.44); g.lineTo(w * 0.64, h * 0.5); g.lineTo(w * 0.33, h * 0.72); g.stroke(); bpLabel(g, "BOFORS", w * 0.3, h * 0.86, 70, BP.red); if (u > 0.5) { g.fillStyle = BP.red; g.beginPath(); g.arc(w * 0.75, h * 0.36, 40 + 30 * clamp((u - 0.5) * 3), 0, 7); g.fill(); } bpLabel(g, "STEEL \u00B7 CANNONS", w * 0.72, h * 0.86, 56, BP.line); },
  will(g, w, h, u) { bpBg(g, w, h, "THE WILL"); const r = 230, cx = w * 0.3, cy = h * 0.56; const a = clamp(u * 1.4) * 0.94 * PI * 2; g.fillStyle = "rgba(200,225,255,0.18)"; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.fillStyle = BP.hot; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, -PI / 2, -PI / 2 + a); g.closePath(); g.fill(); bpLabel(g, Math.round(94 * clamp(u * 1.4)) + "%", cx, cy, 120, "#123c6a", null); bpLabel(g, "\u2192 PRIZES", cx, cy + r + 60, 54, BP.hot); bpLabel(g, "6% \u2192 FAMILY", cx + r + 40, cy - r + 10, 40, BP.dim); if (u > 0.55) { bpLabel(g, "FORTUNE INVESTED", w * 0.72, h * 0.36, 56); bpLabel(g, "\u2193", w * 0.72, h * 0.47, 80, BP.hot); bpLabel(g, "INTEREST", w * 0.72, h * 0.57, 60, BP.hot); bpLabel(g, "\u2193", w * 0.72, h * 0.67, 80, BP.hot); bpLabel(g, "PRIZES EVERY YEAR", w * 0.72, h * 0.77, 56, BP.green); } },
  five(g, w, h, u) { bpBg(g, w, h, "FIVE PRIZES"); const s = ["PHYSICS", "CHEMISTRY", "MEDICINE", "LITERATURE", "PEACE"]; const ic = ["\u269B", "\u2697", "\u2695", "\u270E", "\u262E"]; s.forEach((n, i) => { const on = u > i / 5.2; const x = w * (0.12 + i * 0.19); g.fillStyle = on ? (i === 4 ? "#5a8a5a" : "#c8a040") : "rgba(200,225,255,0.12)"; g.beginPath(); g.arc(x, h * 0.5, 110, 0, 7); g.fill(); g.strokeStyle = BP.line; g.lineWidth = 6; g.stroke(); bpLabel(g, ic[i], x, h * 0.5, 110, on ? "#fff" : BP.dim); bpLabel(g, n, x, h * 0.72, 40, on ? BP.line : BP.dim); }); },
  pickers(g, w, h, u) { bpBg(g, w, h, "WHO PICKS THE WINNERS?"); const s = [["SWEDISH ACADEMY", "LITERATURE"], ["ACADEMY OF SCIENCES", "PHYSICS \u00B7 CHEMISTRY"], ["KAROLINSKA", "MEDICINE"], ["NORWEGIAN PARLIAMENT", "PEACE"]]; s.forEach(([a, b], i) => { const on = u > i / 4; const y = h * (0.3 + i * 0.16); g.strokeStyle = on ? BP.line : BP.dim; g.lineWidth = 6; g.strokeRect(w * 0.12, y - 46, w * 0.42, 92); bpLabel(g, a, w * 0.33, y, 42, on ? BP.line : BP.dim); bpLabel(g, "\u2192", w * 0.6, y, 60, on ? BP.hot : BP.dim); bpLabel(g, b, w * 0.78, y, 42, on ? BP.hot : BP.dim); }); if (u > 0.9) bpLabel(g, "NOBODY ASKED THEM FIRST", w / 2, h * 0.94, 46, BP.red); },
};
const blueBoard = makeBoard(7.2, 4.05, (g, w, h, st) => { const [k, u] = (st || "nitro:0").split(":"); DIAG[k](g, w, h, +u); }, { frame: false, glow: 0.65, parent: blue, res: 2.2, state: "nitro:0" });
blueBoard.position.set(0, 2.4, -2);
const diagState = (k, u) => redrawBoard(blueBoard, k + ":" + (Math.round(clamp(u) * 24) / 24).toFixed(3));
// prop stand in front of the board (objects shown for mechanisms)
const bpStand = cyl(0.5, 0.6, 0.9, MAT.dark, 0, 0.45, 0.4, blue, 24);
const bpGlow = glowSprite(0x9ad0ff, 5, TEX.glowWhite, blue); bpGlow.position.set(0, 2.4, -2.6); bpGlow.material.opacity = 0.25;

// ================================================================== MTN: mountain, tunnel, railway, quarry, cannon
const O_MTN = V(2800, 0, 0), MT = at(O_MTN);
const mtn = new THREE.Group(); mtn.position.copy(O_MTN); scene.add(mtn);
{ const gr = mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ map: T.grass, roughness: 1 }), false, true); gr.rotation.x = -PI / 2; mtn.add(gr); }
const rockM = new THREE.MeshStandardMaterial({ map: T.rock, roughness: 0.95, flatShading: true });
const peak = mesh(new THREE.ConeGeometry(16, 18, 9, 3), rockM); peak.position.set(0, 9, -23.5); mtn.add(peak);
for (const [x, z, s] of [[-18, -22, 0.8], [17, -24, 0.9], [-30, -30, 1.1], [30, -32, 1.0]]) { const p = mesh(new THREE.ConeGeometry(14 * s, 16 * s, 8, 2), rockM); p.position.set(x, 8 * s, z); mtn.add(p); const sn = mesh(new THREE.ConeGeometry(4.2 * s, 4.6 * s, 8), M.std(0xf4f8fc)); sn.position.set(x, 16 * s - 2.1 * s + 0.2, z); mtn.add(sn); }
{ const sn = mesh(new THREE.ConeGeometry(4.6, 5.2, 9), M.std(0xf4f8fc)); sn.position.set(0, 18 - 2.5, -23.5); mtn.add(sn); }
const tunnel = new THREE.Group(); mtn.add(tunnel); { const ar = mesh(new THREE.TorusGeometry(1.8, 0.45, 8, 20, PI), MAT.stone); ar.position.set(0, 0, -7.4); tunnel.add(ar); const hole = mesh(new THREE.CircleGeometry(1.8, 24, 0, PI), M.std(0x050505)); hole.position.set(0, 0, -7.3); tunnel.add(hole); box(3.6, 0.1, 0.4, MAT.stone, 0, 0.05, -7.4, tunnel); }
const tunnelRock = tog(new THREE.Group()); mtn.add(tunnelRock); { const r = mesh(new THREE.IcosahedronGeometry(2.1, 1), rockM); r.scale.set(1, 0.95, 0.5); r.position.set(0, 1.2, -7.1); tunnelRock.add(r); }
const rails = new THREE.Group(); mtn.add(rails); for (const x of [-0.6, 0.6]) box(0.08, 0.1, 60, MAT.iron, x, 0.1, 22, rails); for (let z = -7; z < 52; z += 0.8) box(1.8, 0.08, 0.24, MAT.dark, 0, 0.04, z, rails);
const train = new THREE.Group(); mtn.add(train);
{ const bod = cyl(0.7, 0.7, 3.2, M.std(0x1e1e22, { metalness: 0.4 }), 0, 1.25, 0, train, 18); bod.rotation.x = PI / 2; withOutline(bod, 0.012); box(1.6, 1.8, 1.4, M.std(0x7a1a1a), 0, 1.5, 1.9, train); cyl(0.24, 0.32, 0.9, M.std(0x1e1e22), 0, 2.3, -1.1, train, 12); box(1.7, 0.3, 4.6, M.std(0x2a2a2a), 0, 0.5, 0.3, train); for (const z of [-1.2, 0.2, 1.6]) for (const x of [-0.72, 0.72]) { const wh = cyl(0.4, 0.4, 0.12, M.std(0xa01a1a), x, 0.45, z, train, 18); wh.rotation.z = PI / 2; } const hl = glowSprite(0xfff0c0, 1.4, TEX.glowWarm, train); hl.position.set(0, 1.3, -1.7); for (let k = 0; k < 3; k++) { const c = box(1.6, 1.3, 3.4, M.std([0x2e5a3a, 0x6a3a1a, 0x2e3a6a][k]), 0, 1.15, 4.5 + k * 3.8, train); withOutline(c, 0.01); } }
const trainSmoke = makePuffs(16, TEX.smoke, 0xe8e4de); allPools.push(trainSmoke);
const canal = new THREE.Group(); mtn.add(canal); { const wt2 = mesh(new THREE.PlaneGeometry(6, 70), waterMat, false, true); wt2.rotation.x = -PI / 2; wt2.position.set(-22, 0.03, 10); canal.add(wt2); for (const x of [-25.2, -18.8]) box(0.4, 0.8, 70, MAT.stone, x, 0.3, 10, canal); }
const quarry = new THREE.Group(); mtn.add(quarry); quarry.position.set(16, 0, 6);
{ for (let i = 0; i < 6; i++) { const r = mesh(new THREE.DodecahedronGeometry(RR(0.6, 1.4), 0), rockM); r.position.set(RR(-3, 3), RR(0.4, 1.0), RR(-3, 0)); quarry.add(r); } const wall = mesh(new THREE.BoxGeometry(9, 5, 2), rockM); wall.position.set(0, 2.5, -4); quarry.add(wall); }
const cannon = tog(new THREE.Group()); mtn.add(cannon);
{ const br = cyl(0.18, 0.28, 3, MAT.iron, 0, 0, 0, cannon, 18); br.rotation.x = PI / 2 - 0.25; br.position.set(0, 1.25, -0.6); withOutline(br, 0.012); box(1.2, 0.5, 1.6, MAT.iron, 0, 0.85, 0.4, cannon); for (const x of [-0.8, 0.8]) { const wh = mesh(new THREE.TorusGeometry(0.6, 0.08, 8, 20), MAT.dark); wh.rotation.y = PI / 2; wh.position.set(x, 0.6, 0.4); cannon.add(wh); } const fl = makeBoard(0.8, 0.5, (g, w, h) => { g.fillStyle = "#1c3c7a"; g.fillRect(0, 0, w, h); g.fillStyle = "#f0c830"; g.fillRect(w * 0.3, 0, w * 0.12, h); g.fillRect(0, h * 0.42, w, h * 0.16); signText(g, "BOFORS", w * 0.7, h * 0.78, 60, "#fff", null); }, { frame: false, parent: cannon }); fl.position.set(1.4, 2.2, 0.6); cyl(0.02, 0.02, 2.4, MAT.wood, 1.0, 1.2, 0.6, cannon, 6); }
cannon.position.set(-4, 0, 14);
const factoryM = new THREE.Group(); mtn.add(factoryM); factoryM.position.set(12, 0, 22);
{ box(8, 4, 5, new THREE.MeshStandardMaterial({ map: T.bricks }), 0, 2, 0, factoryM); for (const x of [-2.6, 0, 2.6]) { const r = mesh(new THREE.CylinderGeometry(0.01, 2.0, 1.2, 4, 1), M.std(0x5a4a3a)); r.rotation.y = PI / 4; r.position.set(x, 4.6, 0); factoryM.add(r); } cyl(0.4, 0.55, 7, new THREE.MeshStandardMaterial({ map: T.bricks }), 3.2, 3.5, -1.5, factoryM, 12); const sg = makeBoard(4, 0.8, (g, w, h) => { g.fillStyle = "#2a1a10"; g.fillRect(0, 0, w, h); signText(g, "NOBEL DYNAMITE CO.", w / 2, h / 2, 110, "#f6e6b0", null); }, { frame: false, glow: 0.4, parent: factoryM }); sg.position.set(0, 3.2, 2.53); }
const factSmoke = makePuffs(14, TEX.smoke, 0x8a8680); allPools.push(factSmoke);
const workers = [miners[0], miners[1]];

// ================================================================== SALON: Paris club / will reading / court / King
const O_SAL = V(3200, 0, 0), SA = at(O_SAL);
const salon = new THREE.Group(); salon.position.copy(O_SAL); scene.add(salon);
room(salon, { w: 12, d: 8, h: 4.6, wall: T.salon, floorM: new THREE.MeshStandardMaterial({ map: T.marble, roughness: 0.4 }), windows: [{ x: -3.2, y: 2.4, w: 1.6, h: 2.4, view: viewDraw("paris"), state: "night", glow: 0.9 }, { x: 3.2, y: 2.4, w: 1.6, h: 2.4, view: viewDraw("rain"), state: "night", glow: 0.9 }] });
noWallShadow(salon);
chandelier(salon, 0, 3.9, 0, 10);
const salTable = table(salon, 0, -0.4, 3.0, 1.2, 0.8, MAT.dark, M.std(0x2a5a3a));
const willDoc = makeBoard(0.42, 0.56, paperDraw([{ text: "TESTAMENT", size: 64, serif: true }, { text: "27 NOV 1895", size: 34, serif: true }, { rule: 3 }, { lines: 18, cols: 1 }, { text: "Alfred Nobel", size: 46, serif: true, col: "#1a2a6a" }]), { frame: false, glow: 0.3, parent: salon });
willDoc.rotation.x = -PI / 2; willDoc.position.set(0, 0.84, -0.3);
const salonPortrait = makeBoard(1.2, 1.5, portraitDraw({ beard: "#3b2a1e", hair: "#3b2a1e", coat: "#2b2f3d", plaque: "ALFRED NOBEL", dates: "1833–1896" }), { frameMat: MAT.gold, parent: salon }); salonPortrait.position.set(0, 2.8, -3.88);
const blackRibbon = tog(box(0.06, 1.7, 0.03, M.black || M.std(0x111111), 0.45, 2.8, -3.82, salon)); blackRibbon.rotation.z = -0.6;
const courtBench = tog(new THREE.Group()); salon.add(courtBench); { box(4, 1.2, 0.8, MAT.dark, 0, 0.6, -3.0, courtBench); box(4.2, 0.08, 1.0, MAT.wood, 0, 1.24, -3.0, courtBench); const gv = box(0.12, 0.12, 0.3, MAT.wood, 0.6, 1.34, -3.0, courtBench); gv.rotation.y = 0.4; }
const throne = tog(new THREE.Group()); salon.add(throne); { box(1.2, 0.5, 1, M.std(0x7a1418), 0, 0.5, 0, throne); box(1.2, 2.2, 0.2, MAT.gold, 0, 1.4, -0.5, throne); box(1.4, 0.3, 0.3, MAT.gold, 0, 2.5, -0.5, throne); } throne.position.set(0, 0.3, -2.6); box(3, 0.3, 2, M.std(0x7a1418), 0, 0.15, -2.6, throne).position.set(0, -0.15, 0);
const swedenFlag = tog(makeBoard(1.2, 0.76, (g, w, h) => { g.fillStyle = "#1e5aa8"; g.fillRect(0, 0, w, h); g.fillStyle = "#f6c800"; g.fillRect(w * 0.3, 0, w * 0.13, h); g.fillRect(0, h * 0.42, w, h * 0.16); }, { frame: false, parent: salon })); swedenFlag.position.set(-2.2, 2.6, -3.86);
const bondsStack = tog(new THREE.Group()); salon.add(bondsStack); for (let i = 0; i < 9; i++) { const b = box(0.4, 0.03, 0.28, M.std(i % 2 ? 0xe8dcb0 : 0xd8e8c8), RR(-0.05, 0.05), 0.84 + i * 0.03, 0.2, bondsStack); b.rotation.y = RR(-0.2, 0.2); }

// ================================================================== NEWS: newsroom + printing press + archive
const O_NEW = V(3600, 0, 0), NW = at(O_NEW);
const news = new THREE.Group(); news.position.copy(O_NEW); scene.add(news);
room(news, { w: 12, d: 8, h: 4.4, wall: T.news, floorM: new THREE.MeshStandardMaterial({ map: T.boards, roughness: 0.9 }), ceil: 0x6a5a48, windows: [{ x: 3.6, y: 2.4, w: 1.6, h: 2, view: viewDraw("paris"), state: "day", glow: 0.7 }] });
noWallShadow(news);
const press = new THREE.Group(); news.add(press); press.position.set(-2.8, 0, -1.6);
{ box(2.4, 1.0, 1.4, MAT.iron, 0, 0.5, 0, press); for (const x of [-0.9, 0.9]) box(0.2, 2.2, 1.2, MAT.iron, x, 1.6, 0, press); const rl = cyl(0.36, 0.36, 1.6, M.std(0x3a3a3e, { metalness: 0.6 }), 0, 1.7, 0, press, 20); rl.rotation.z = PI / 2; press.userData.roll = rl; const fw = mesh(new THREE.TorusGeometry(0.7, 0.07, 8, 24), MAT.iron); fw.position.set(1.15, 1.4, 0); fw.rotation.y = PI / 2; press.add(fw); press.userData.fw = fw; box(1.4, 0.04, 1.0, MAT.paper, 0, 1.03, 0.2, press); }
const pressSheets = []; for (let i = 0; i < 8; i++) { const s = makeBoard(0.62, 0.82, paperDraw([{ text: "LE MARCHAND DE LA MORT EST MORT", size: 48, serif: true }, { rule: 3 }, { lines: 20, cols: 3 }]), { frame: false, glow: 0.25, parent: news }); s.rotation.x = -PI / 2; s.visible = false; pressSheets.push(s); }
const deskE = table(news, 1.6, -1.2, 2.2, 1.0, 0.78, MAT.dark); chair(news, 1.6, -0.5, PI);
const typewriter = new THREE.Group(); news.add(typewriter); { box(0.5, 0.16, 0.36, MAT.iron, 0, 0, 0, typewriter); const pl = cyl(0.05, 0.05, 0.5, MAT.iron, 0, 0.12, -0.12, typewriter, 10); pl.rotation.z = PI / 2; box(0.36, 0.3, 0.01, MAT.paper, 0, 0.3, -0.13, typewriter); } typewriter.position.set(1.6, 0.89, -1.3);
const deadPortrait = makeBoard(0.7, 0.9, portraitDraw({ beard: "#5a4a3a", hair: "#5a4a3a", coat: "#2a3040", plaque: "LUDVIG NOBEL", dates: "1831–1888" }), { frameMat: MAT.dark, parent: news }); deadPortrait.position.set(0.6, 2.4, -3.88);
const alfPortrait = makeBoard(0.7, 0.9, portraitDraw({ beard: "#3b2a1e", hair: "#3b2a1e", coat: "#2b2f3d", plaque: "ALFRED NOBEL", dates: "1833–1896" }), { frameMat: MAT.dark, parent: news }); alfPortrait.position.set(2.6, 2.4, -3.88);
const mixArrow = tog(makeBoard(1.6, 0.5, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = "#c01a1a"; g.lineWidth = 16; g.lineCap = "round"; g.beginPath(); g.moveTo(40, h / 2); g.quadraticCurveTo(w / 2, -20, w - 60, h / 2); g.stroke(); g.beginPath(); g.moveTo(w - 100, h / 2 - 40); g.lineTo(w - 50, h / 2 + 4); g.lineTo(w - 110, h / 2 + 30); g.stroke(); signText(g, "WRONG BROTHER", w / 2, h - 40, 60, "#c01a1a", "#fff"); }, { frame: false, transparent: true, parent: news })); mixArrow.position.set(1.6, 3.1, -3.85);
const archive = new THREE.Group(); news.add(archive); for (let i = 0; i < 4; i++) shelf(archive, -5.0 + 0.0, -2 + i * 2.1, PI / 2, 2, 3);
const qmarks = tog(makeBoard(2.4, 1.2, (g, w, h) => { g.clearRect(0, 0, w, h); signText(g, "?  ?  ?", w / 2, h / 2, 300, "#ffd84a", "#2a1a08"); }, { frame: false, transparent: true, glow: 0.8, parent: news })); qmarks.position.set(-3.2, 3.0, 1.4); qmarks.rotation.y = PI / 2;
const archPapers = []; for (let i = 0; i < 3; i++) { const p = makeBoard(0.5, 0.66, paperDraw([{ text: ["LE FIGARO", "LE PETIT JOURNAL", "IDUN"][i], size: 50, serif: true }, { rule: 3 }, { lines: 20, cols: 2 }]), { frame: false, glow: 0.25, parent: news }); p.rotation.x = -PI / 2; p.position.set(-3.0 + i * 0.58, 0.84, 1.4); p.rotation.z = RR(-0.15, 0.15); archPapers.push(p); }
const archTable = table(news, -2.4, 1.4, 2.2, 1.0, 0.8, MAT.dark);

// ================================================================== HALL: Stockholm ceremony 1901
const O_HAL = V(4400, 0, 0), HL = at(O_HAL);
const hall = new THREE.Group(); hall.position.copy(O_HAL); scene.add(hall);
room(hall, { w: 18, d: 12, h: 7, wall: T.hall, floorM: new THREE.MeshStandardMaterial({ map: T.marble, roughness: 0.35 }), ceil: 0xd8c8a0, wainscot: MAT.gold });
noWallShadow(hall);
const stage = box(12, 0.6, 4, MAT.dark, 0, 0.3, -3.8, hall); withOutline(stage, 0.01);
box(12, 0.05, 4.1, M.std(0x7a1418), 0, 0.63, -3.8, hall);
for (const x of [-7.5, 7.5]) { const cur = mesh(new THREE.PlaneGeometry(3, 7), MAT.velvetM, false); cur.position.set(x, 3.5, -5.8); hall.add(cur); }
chandelier(hall, -4, 5.8, 0, 10); chandelier(hall, 4, 5.8, 0, 10); chandelier(hall, 0, 6, -3, 12);
const hallBanner = makeBoard(7, 1.1, (g, w, h) => { g.fillStyle = "#1e3a6a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#f0c850"; g.lineWidth = 12; g.strokeRect(12, 12, w - 24, h - 24); signText(g, "NOBELPRISET · 10 DECEMBER 1901", w / 2, h / 2 + 6, 120, "#f6e6b0", null); }, { frame: false, glow: 0.55, parent: hall }); hallBanner.position.set(0, 5.4, -5.85);
const hallPortrait = makeBoard(2, 2.5, portraitDraw({ beard: "#3b2a1e", hair: "#3b2a1e", coat: "#2b2f3d", plaque: "ALFRED NOBEL", dates: "1833–1896" }), { frameMat: MAT.gold, parent: hall }); hallPortrait.position.set(0, 3.3, -5.85);
const pedestals = []; ["PHYSICS", "CHEMISTRY", "MEDICINE", "LITERATURE", "PEACE"].forEach((n, i) => { const g = new THREE.Group(); cyl(0.3, 0.36, 1.1, M.std(0xe8e2d6), 0, 0.55, 0, g, 18); const lb = makeBoard(0.6, 0.18, (c, w, h) => { c.fillStyle = "#e8e2d6"; c.fillRect(0, 0, w, h); signText(c, n, w / 2, h / 2, 110, "#5a3a10", null); }, { frame: false, parent: g }); lb.position.set(0, 0.85, 0.37); const md = medal(g, 0.8); md.position.set(0, 1.4, 0); g.userData.medal = md; g.position.set(-4 + i * 2, 0.6, -3.4); hall.add(g); pedestals.push(g); });
const xrayBoard = tog(makeBoard(1.6, 2.0, (g, w, h) => { g.fillStyle = "#0a1420"; g.fillRect(0, 0, w, h); const gr = g.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, w * 0.6); gr.addColorStop(0, "rgba(160,200,230,0.5)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = "#e8f4ff"; g.lineCap = "round"; g.lineWidth = 26; const bx = w / 2, by = h * 0.92; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx, by - 330); g.stroke(); [[-150, -470], [-60, -560], [30, -580], [120, -540], [190, -300]].forEach(([dx, dy], i) => { g.lineWidth = 20; g.beginPath(); g.moveTo(bx + dx * 0.4, by - 330); g.lineTo(bx + dx, by + dy * 0.78); g.lineTo(bx + dx * 1.05, by + dy); g.stroke(); }); g.fillStyle = "#c8a040"; g.beginPath(); g.ellipse(bx - 60 * 0.95, by - 450, 26, 12, 0, 0, 7); g.fill(); signText(g, "X-RAY · 1895", w / 2, 60, 60, "#9ad8f0", null); }, { frame: true, glow: 0.8, parent: hall })); xrayBoard.position.set(-5, 2.2, -5.82);
const redCross = tog(makeBoard(1.8, 1.2, (g, w, h) => { g.fillStyle = "#fafafa"; g.fillRect(0, 0, w, h); g.fillStyle = "#d01818"; g.fillRect(w / 2 - 50, h / 2 - 170, 100, 340); g.fillRect(w / 2 - 170, h / 2 - 50, 340, 100); }, { frame: false, glow: 0.4, parent: hall })); redCross.position.set(5, 2.4, -5.82);
const book = tog(new THREE.Group()); { box(0.36, 0.5, 0.08, M.std(0x5a2a6a), 0, 0, 0, book); const cv = makeBoard(0.32, 0.46, (g, w, h) => { g.fillStyle = "#5a2a6a"; g.fillRect(0, 0, w, h); signText(g, "DIE WAFFEN", w / 2, h * 0.35, 64, "#f6e6b0", null); signText(g, "NIEDER!", w / 2, h * 0.5, 70, "#f6e6b0", null); signText(g, "B. v. SUTTNER", w / 2, h * 0.82, 40, "#e8c860", null); }, { frame: false, parent: book }); cv.position.z = 0.012; } scene.add(book);
const confetti = makePuffs(40, TEX.glowWhite, 0xffe08a, THREE.AdditiveBlending); allPools.push(confetti);
const audSeats = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) { const ch = chair(hall, -5.6 + c * 1.6, 1.0 + r * 1.6, PI, M.std(0x7a1418)); audSeats.push(ch); }

const allSets = [apt, study, town, lake, mapSet, lab, blue, mtn, salon, news, hall];

// ================================================================== moods (per set)
Object.assign(MOODS, {
  aptDay: { top: 0x8ec0ea, bot: 0xffe6c0, sun: 0xffe8c0, sunI: 2.0, sunDir: [3, 9, 6], hemiS: 0xffe6cc, hemiG: 0x6a4a34, hemiI: 1.25, fog: 0xe8d6b8, fogN: 30, fogF: 120, exp: 1.02, sunSky: [0.3, 0.4, -1], stars: 0 },
  aptNight: { top: 0x0c1430, bot: 0x2a3a6a, sun: 0xffb070, sunI: 0.9, sunDir: [2, 5, 4], hemiS: 0x8a6a5a, hemiG: 0x2a1a14, hemiI: 0.75, fog: 0x1a1420, fogN: 20, fogF: 90, exp: 1.18, sunSky: [0.3, 0.6, -1], stars: 0.6 },
  winter: { top: 0x7a94b8, bot: 0xdfe8f2, sun: 0xe8eef8, sunI: 1.5, sunDir: [-8, 12, 10], hemiS: 0xdce8f8, hemiG: 0x8a8a9a, hemiI: 1.15, fog: 0xc8d4e2, fogN: 14, fogF: 70, exp: 1.04, sunSky: [-0.5, 0.2, -1], stars: 0 },
  summer: MOODS.golden,
  mapRoom: { top: 0x1a1410, bot: 0x3a2a1e, sun: 0xffd8a0, sunI: 1.6, sunDir: [1, 10, 3], hemiS: 0xd8b890, hemiG: 0x2a1a10, hemiI: 0.9, fog: 0x2a1e14, fogN: 25, fogF: 90, exp: 1.1, sunSky: [0, 1, 0], stars: 0 },
  lab: { top: 0x8aa0b8, bot: 0xd8c8a8, sun: 0xffe0b0, sunI: 1.7, sunDir: [4, 10, 7], hemiS: 0xf0dcc0, hemiG: 0x5a4030, hemiI: 1.15, fog: 0xb8a890, fogN: 25, fogF: 100, exp: 1.04, sunSky: [0.3, 0.4, -1], stars: 0 },
  ruin: { top: 0x5a5a60, bot: 0x8a8078, sun: 0xd0c8c0, sunI: 1.1, sunDir: [4, 10, 7], hemiS: 0xa8a098, hemiG: 0x3a3430, hemiI: 0.9, fog: 0x6a625c, fogN: 6, fogF: 40, exp: 1.0, sunSky: [0.3, 0.4, -1], stars: 0 },
  blueprint: { top: 0x0a2440, bot: 0x123c6a, sun: 0xcfe6ff, sunI: 1.3, sunDir: [2, 10, 8], hemiS: 0xa8d0ff, hemiG: 0x0a2440, hemiI: 1.0, fog: 0x0a2440, fogN: 12, fogF: 50, exp: 1.05, sunSky: [0, 1, 0], stars: 0 },
  war: { top: 0x3a2a3a, bot: 0xc8603a, sun: 0xff8a50, sunI: 1.6, sunDir: [-10, 5, 6], hemiS: 0xb08070, hemiG: 0x3a2018, hemiI: 0.8, fog: 0x8a4a3a, fogN: 20, fogF: 120, exp: 1.06, sunSky: [-0.6, 0.06, -1], stars: 0.05 },
  salon: { top: 0x0b1430, bot: 0x2a3a6a, sun: 0xffd0a0, sunI: 1.5, sunDir: [1, 10, 4], hemiS: 0xe8c8a0, hemiG: 0x2a1a14, hemiI: 0.95, fog: 0x1a1420, fogN: 25, fogF: 90, exp: 1.12, sunSky: [0.3, 0.6, -1], stars: 0.6 },
  newsDay: { top: 0x8ec0ea, bot: 0xf0e0c0, sun: 0xffe6c0, sunI: 1.8, sunDir: [4, 10, 6], hemiS: 0xf0e0c8, hemiG: 0x5a4a38, hemiI: 1.15, fog: 0xc8b89a, fogN: 25, fogF: 100, exp: 1.04, sunSky: [0.3, 0.4, -1], stars: 0 },
  parisNight: { top: 0x070c20, bot: 0x1a2448, sun: 0x9fb4ff, sunI: 0.9, sunDir: [6, 14, 8], hemiS: 0x6a74b0, hemiG: 0x2a2430, hemiI: 0.85, fog: 0x10142a, fogN: 14, fogF: 70, exp: 1.45, sunSky: [0.3, 0.6, -1], stars: 0.7 },
  hall: { top: 0x2a1a10, bot: 0x5a3a20, sun: 0xffe0b0, sunI: 2.0, sunDir: [0, 14, 8], hemiS: 0xffe0c0, hemiG: 0x4a2a1a, hemiI: 1.2, fog: 0x3a2418, fogN: 30, fogF: 110, exp: 1.08, sunSky: [0, 1, 0], stars: 0 },
  sunset: MOODS.dusk,
});

// ================================================================== extra props
paperHand.add(box(0.62, 0.82, 0.01, MAT.paper, 0, 0, -0.005));
const adBoard = tog(makeBoard(0.5, 0.66, paperDraw([{ text: "NEUE FREIE PRESSE · 1876", size: 26, serif: true }, { rule: 3 }, { text: "WANTED", size: 70, serif: true }, { text: "A wealthy, educated", size: 30, serif: true }, { text: "older gentleman seeks", size: 30, serif: true }, { text: "a lady, versed in", size: 30, serif: true }, { text: "languages, as secretary", size: 30, serif: true }, { text: "and housekeeper.", size: 30, serif: true }, { rule: 2 }, { lines: 6, cols: 2 }]), { frame: false, glow: 0.3, parent: apt }));
const letters = []; for (let i = 0; i < 6; i++) { const l = tog(box(0.3, 0.02, 0.2, MAT.paper, 0, 0, 0, mapSet)); const st = box(0.06, 0.025, 0.06, MAT.red, 0.08, 0.005, 0.04, l); letters.push(l); }
const seaMines = tog(new THREE.Group()); lake.add(seaMines);
for (let i = 0; i < 5; i++) { const m = new THREE.Group(); const b = mesh(new THREE.SphereGeometry(0.45, 18, 12), MAT.iron); m.add(b); withOutline(b, 0.012); for (let k = 0; k < 10; k++) { const sp = cyl(0.03, 0.05, 0.25, MAT.brass, 0, 0, 0, m, 6); const d = V(Math.cos(k * 2.4) * Math.sin(k * 0.9 + 0.5), Math.cos(k * 0.9 + 0.5), Math.sin(k * 2.4) * Math.sin(k * 0.9 + 0.5)).normalize(); sp.position.copy(d.clone().multiplyScalar(0.5)); sp.quaternion.setFromUnitVectors(V(0, 1, 0), d); } m.position.set(-6 + i * 3, 0.15, 6 + (i % 2) * 2.5); seaMines.add(m); }
const revolver = tog(new THREE.Group()); { box(0.04, 0.09, 0.16, MAT.iron, 0, 0, 0, revolver); box(0.03, 0.03, 0.22, MAT.iron, 0, 0.04, 0.16, revolver); } scene.add(revolver);
const cab = new THREE.Group(); town.add(cab); cab.visible = false; toggles.push(cab);
{ const bd = box(1.6, 1.4, 2.0, M.std(0x1a1a22), 0, 1.4, 0, cab); withOutline(bd, 0.012); box(1.7, 0.1, 2.1, M.std(0x2a2a30), 0, 2.15, 0, cab); for (const sd of [-1, 1]) { const wn = makeBoard(0.9, 0.6, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = "rgba(255,216,144,0.28)"; g.fillRect(0, 0, w, h); g.strokeStyle = "#2a1a10"; g.lineWidth = 18; g.strokeRect(0, 0, w, h); }, { frame: false, glow: 0.9, transparent: true, parent: cab }); wn.position.set(sd * 0.81, 1.55, 0); wn.rotation.y = sd * PI / 2; }
  const inner = glowSprite(0xffc070, 1.2, TEX.glowWarm, cab); inner.position.set(0, 1.6, 0); inner.material.opacity = 0.35; for (const z of [-0.7, 0.8]) for (const x of [-0.85, 0.85]) { const wh = mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 22), M.std(0x6a2a1a)); wh.position.set(x, 0.45, z); wh.rotation.y = PI / 2; cab.add(wh); } cyl(0.03, 0.03, 2.6, MAT.wood, 0.4, 0.8, 2.0, cab, 6).rotation.x = PI / 2; cyl(0.03, 0.03, 2.6, MAT.wood, -0.4, 0.8, 2.0, cab, 6).rotation.x = PI / 2; const lamp = glowSprite(0xffd890, 0.8, TEX.glowWarm, cab); lamp.position.set(0.9, 2.0, 1.0); box(0.7, 0.1, 0.5, MAT.dark, 0, 2.0, 1.25, cab); }
const horse = new THREE.Group(); cab.add(horse); horse.position.set(0, 0, 3.0);
{ const hm = M.std(0x5a3a24); const hb = mesh(new THREE.CapsuleGeometry(0.34, 1.0, 6, 12), hm); hb.rotation.x = PI / 2; hb.position.y = 1.25; withOutline(hb, 0.012); horse.add(hb); const nk = mesh(new THREE.CapsuleGeometry(0.16, 0.6, 6, 10), hm); nk.position.set(0, 1.7, 0.6); nk.rotation.x = 0.7; horse.add(nk); const hd = mesh(new THREE.CapsuleGeometry(0.14, 0.4, 6, 10), hm); hd.position.set(0, 1.95, 0.95); hd.rotation.x = 1.6; withOutline(hd, 0.01); horse.add(hd); horse.userData.legs = []; for (const [x, z] of [[-0.18, 0.45], [0.18, 0.45], [-0.18, -0.45], [0.18, -0.45]]) { const lg = new THREE.Group(); lg.position.set(x, 1.0, z); horse.add(lg); cyl(0.05, 0.05, 1.0, hm, 0, -0.5, 0, lg, 8); horse.userData.legs.push(lg); } const mn = box(0.06, 0.4, 0.5, M.std(0x1a1a1a), 0, 1.95, 0.55, horse); mn.rotation.x = 0.7; }
const plaqueCover = tog(box(3.5, 1.0, 0.04, MAT.velvetM, 1.8, 3.4, -4.88, town));
const stageMedal = medal(scene, 0.4); stageMedal.visible = false; toggles.push(stageMedal);
const finalPaper = tog(makeNewspaper("you"));

// ================================================================== shot machinery
const SET_MOOD = new Map([[apt, "aptDay"], [study, "aptDay"], [town, "winter"], [lake, "golden"], [mapSet, "mapRoom"], [lab, "lab"], [blue, "blueprint"], [mtn, "golden"], [salon, "salon"], [news, "newsDay"], [hall, "hall"]]);
const SET_O = new Map([[apt, O_APT], [study, O_STU], [town, O_TWN], [lake, O_LAK], [mapSet, O_MAP], [lab, O_LAB], [blue, O_BLU], [mtn, O_MTN], [salon, O_SAL], [news, O_NEW], [hall, O_HAL]]);
const SHOTS = [];
const C = (n) => (n === 1 ? 0 : (LE(n - 1) + LS(n)) / 2);   // cut point in the gap before line n
function S(t0, set, fn, o = {}) { SHOTS.push({ t0, set, fn, ...o }); }
function reset() {
  for (const ch of everyone) { ch.root.visible = false; ch.root.scale.setScalar(1); }
  for (const o of toggles) o.visible = false;
  for (const p of allPools) hidePool(p);
  for (const d of debris) d.m.visible = false;
  for (const s of snow) s.visible = false;
  for (const s of pressSheets) s.visible = false;
  train.position.set(0, 0, 90); dynamite.scale.setScalar(1); dynamite.userData.fl.visible = true; flask.scale.setScalar(1); bondsStack.scale.set(1, 1, 1); doorA.rotation.y = PI / 2; book.scale.setScalar(1);
  redrawBoard(aptWin.board, "day");
}
const WP = (O, x, z, y = 0) => O.clone().add(V(x, y, z));
// camera: lerp two framings (set-local [pos, look, fov]) across the shot
const K = (O, a, b, e = easeIO) => (t, s) => mv(t, s.t0, s.t1, cam(WP(O, a[0][0], a[0][2], a[0][1]), WP(O, a[1][0], a[1][2], a[1][1]), a[2] || 40), cam(WP(O, b[0][0], b[0][2], b[0][1]), WP(O, b[1][0], b[1][2], b[1][1]), b[2] || a[2] || 40), e);
const RIG = (O, keys) => { const r = makeRig(keys.map(([t, p, l, f]) => ({ t, c: cam(WP(O, p[0], p[2], p[1]), WP(O, l[0], l[2], l[1]), f || 40) }))); return (t) => r(t); };
const F = (eyes = "dot", mouth = "smile", brow = 0, x = {}) => ({ eyes, mouth, brow, ...x });
const placeL = (o, x, y, z, rx = 0, ry = 0, rz = 0) => { o.visible = true; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
const placeW = (o, O, x, y, z, rx = 0, ry = 0, rz = 0) => { o.visible = true; o.position.copy(O).add(V(x, y, z)); o.rotation.set(rx, ry, rz); return o; };
function walk(ch, O, pts, t0, t1, t, ry0, ry1, face) { const w2 = walkPath(pts.map(([x, z]) => WP(O, x, z)), t0, t1, t, ry0, ry1); ch.root.visible = true; applyPose(ch, w2.pos, w2.ry, w2.pose); if (face) ch.setFace(face); return w2; }
const fl = (t, k = 0) => 0.85 + 0.15 * Math.sin(t * 17 + k) * Math.sin(t * 7.3 + k * 2);   // candle flicker
function townSeason(s) { const win = s === "winter"; ground.visible = win; groundSummer.visible = !win; roofSnow.forEach((r) => (r.visible = win)); gasLamps.forEach((g) => (g.material.opacity = s === "night" ? 0.95 : 0.25)); }
function readPaper(ch, O, x, z, t, lower = 0, face) { // seated reader holding the paper up
  sit(ch, WP(O, x, z), 0, { ...HOLD, lh: [-0.2, 1.05 - lower * 0.25, 0.42], rh: [0.2, 1.05 - lower * 0.25, 0.42], nod: 0.05 }, face);
  placeW(paperHand, O, x, 1.12 - lower * 0.3, z + 0.48, -0.12 - lower * 0.9, 0, 0);
}
const aptBreakfast = (t) => { };

// ================================================================== PART 1 — cold open (breakfast, 1888)
S(C(1), apt, (t, s) => { // opening the paper
  const u = sstep(LS(1), w("paper", 1), t);
  readPaper(alfred, O_APT, 0, -0.45, t, 1 - u, F(blink(t, 1), "smile"));
  return K(O_APT, [[2.4, 2.2, 5.2], [0, 1.2, -0.3], 42], [[0.6, 1.6, 2.6], [0, 1.35, -0.3], 36])(t, s);
});
S(C(2), apt, (t, s) => { // the rich apartment
  readPaper(alfred, O_APT, 0, -0.45, t, 0, F(blink(t, 1)));
  return K(O_APT, [[-3.6, 3.2, 3.6], [-1.4, 2.4, -2.6], 44], [[3.4, 2.6, 4.0], [0.2, 1.8, -1.6], 44])(t, s);
});
S(C(3), apt, (t, s) => { // headline close: genius -> monster
  readPaper(alfred, O_APT, 0, -0.45, t, 0, F("wide", "o", 1));
  return K(O_APT, [[0, 1.2, 1.9], [0, 1.12, 0.03], 34], [[0.05, 1.14, 1.25], [0, 1.12, 0.03], 32])(t, s);
});
S(C(4), apt, (t, s) => { // the quote: extreme close, dutch
  readPaper(alfred, O_APT, 0, -0.45, t, 0, F("wide", "o", 1));
  const c = K(O_APT, [[-0.2, 1.2, 1.0], [0, 1.15, 0.03], 30], [[0.1, 1.15, 0.85], [0, 1.15, 0.03], 27])(t, s); c.roll = 0.06; return c;
}, { push: 0.08 });
S(C(5), apt, (t, s) => { // he lowers the paper: alive
  const u = sstep(w("sitting", 5) - 0.2, w("sitting", 5) + 0.5, t);
  readPaper(alfred, O_APT, 0, -0.45, t, u, F(u > 0.5 ? "wide" : "dot", u > 0.5 ? "frown" : "flat", u > 0.5 ? -0.4 : 0, { sweat: u > 0.5 }));
  return K(O_APT, [[1.6, 1.7, 2.2], [0, 1.5, -0.4], 36], [[-0.4, 1.62, 1.6], [0, 1.55, -0.45], 32])(t, s);
});
S(C(6), hall, (t, s) => { // flash-forward: the medals
  const u = (t - s.t0); pedestals.forEach((p, i) => { p.userData.medal.rotation.y = u * 1.2 + i; });
  burst(confetti, t, s.t0 + 0.6, WP(O_HAL, 0, -2, 5), { life: 3.5, spread: 6, rise: -4, size: 0.14, grow: 0, op: 0.9, stagger: 1.5 });
  for (let i = 0; i < 10; i++) { const r = Math.floor(i / 5), c = i % 5; pose(aud[i], WP(O_HAL, -4 + c * 2 + (r ? 1 : 0), 1.0 + r * 1.6), PI, CHEER, F("happy", "grin")); }
  return K(O_HAL, [[0, 3.8, 7.5], [0, 2.2, -3.4], 44], [[0, 3.3, 4.4], [0, 2.1, -3.4], 40])(t, s);
}, { dis: 0.35, flash: 0.5 });
S(C(7), apt, (t, s) => { // dynamite fuse burns -> swap to a medal
  const tw = w("reputation", 7), swap = w("rest", 7);
  pose(alfred, WP(O_APT, 0.7, -0.6), -0.3, AKIMBO, F(blink(t, 2), t > swap ? "grin" : "smirk", t > swap ? 0.5 : 0.2));
  const fuse = clamp((t - s.t0) / (tw - s.t0));
  if (t < swap) { placeW(dynamite, O_APT, -0.2, 0.86, 0.35, 0, 0.4, 0); dynamite.userData.fl.visible = true; dynamite.userData.fl.position.x = 0.25 - fuse * 0.08; dynamite.userData.fl.scale.setScalar(0.7 * fl(t)); }
  else { const k = popIn(t, swap, 0.35); placeL(aptMedal, -0.2, 1.05, 0.35, 0, (t - swap) * 1.6, 0).scale.setScalar(0.35 * Math.max(0.01, k)); }
  if (t > tw && t < swap + 0.2) burst(puffW, t, tw, WP(O_APT, -0.2, 0.9, 0.35), { life: 0.8, spread: 0.6, rise: 0.6, size: 0.5 });
  return K(O_APT, [[1.0, 1.25, 1.9], [-0.1, 1.0, 0.2], 36], [[0.1, 1.7, 3.6], [0.3, 1.35, -0.3], 40])(t, s);
});

// ================================================================== PART 2 — the family (1833 – 1850)
S(C(8), town, (t, s) => { // Stockholm 1833, snow, crane down
  townSeason("winter"); snowAt(t, WP(O_TWN, 0, 0)); banner1833.visible = true;
  pose(immanuel, WP(O_TWN, 1.8, -3.9), 0, HOLD, F(blink(t, 3), "grin", 0.3)); holdProp(immanuel, baby, "r", [0, PI / 2, 0]); baby.position.x -= 0.16;
  return K(O_TWN, [[0, 7.5, 8], [0, 5.2, -4], 46], [[1.0, 1.9, 1.6], [1.8, 1.5, -4.2], 40])(t, s);
}, { dis: 0.5, flash: 0.35 });
S(C(9), town, (t, s) => { // Immanuel the inventor: bridge model, then "boom"
  townSeason("winter"); snowAt(t, WP(O_TWN, 0, 0));
  const tb = w("boom", 9);
  pose(immanuel, WP(O_TWN, -1.4, -2.2), -0.6, t > tb ? GASP : POINT, F(t > tb ? "wide" : "happy", t > tb ? "o" : "grin", 0.5));
  if (t > tb) burst(puffW, t, tb, WP(O_TWN, -2.4, 1.2, -2.6), { life: 1.2, spread: 1.0, rise: 1.0, size: 0.9 });
  return K(O_TWN, [[-5.0, 1.8, 1.8], [-2.2, 1.2, -2.5], 38], [[-0.4, 1.6, 2.0], [-2.0, 1.2, -2.5], 38])(t, s);
});
S(C(10), town, (t, s) => { // bankrupt notice slapped on the door
  townSeason("winter"); snowAt(t, WP(O_TWN, 0, 0));
  const ts = w("bankrupt", 10); doorNotice.visible = t > ts - 0.05; redrawBoard(doorNotice, "bank"); doorNotice.scale.setScalar(1 + 0.3 * (1 - clamp((t - ts) / 0.15)));
  pose(immanuel, WP(O_TWN, 0.9, -3.8), 0.3, SAD, F("dot", "frown", -0.2, { worry: true }));
  return K(O_TWN, [[3.4, 1.6, 0.8], [1.6, 1.5, -4.5], 40], [[2.4, 1.6, -2.3], [1.7, 1.55, -4.9], 34])(t, s);
});
S(C(11), mapSet, (t, s) => { // route to Russia
  const u = sstep(LS(11) + 0.3, LE(11) - 0.5, t);
  redrawBoard(mapBoard, { routes: [["stockholm", "petersburg", u]], pins: [["stockholm", "STOCKHOLM", -60], ...(u > 0.95 ? [["petersburg", "ST PETERSBURG", 80]] : [])] });
  return K(O_MAP, [[1.4, 3.2, 1.6], [1.6, 0.9, -1.1], 40], [[2.4, 2.6, 1.0], [2.1, 0.9, -1.2], 36])(t, s);
}, { dis: 0.4 });
S(C(12), lake, (t, s) => { // underwater mines for the Russian navy
  seaMines.visible = true; seaMines.children.forEach((m, i) => { m.position.y = 0.1 + 0.08 * Math.sin(t * 1.6 + i); m.rotation.z = 0.08 * Math.sin(t + i); });
  ship.visible = true; ship.position.set(4, 0, -18);
  pose(immanuel, WP(O_LAK, -2.4, 1.0, 0.58), -0.5, CHEER, F("happy", "grin", 0.4));
  return K(O_LAK, [[-7, 1.0, 12], [-1, 0.6, 6], 40], [[-2, 1.6, 11], [0, 1.4, 2], 42])(t, s);
}, { mood: "winter" });
S(C(13), study, (t, s) => { // young Alfred: sickly, shy, smart
  alfredY.root.visible = true; const sm = w("smart", 13);
  sit(alfredY, WP(O_STU, 0, 0.15), PI, { ...SAD, nod: t > sm ? 0 : 0.3 }, F(t > sm ? "big" : blink(t, 4), t > sm ? "grin" : "flat", t > sm ? 0.6 : -0.1, { blush: true })); alfredY.root.scale.setScalar(0.8);
  placeW(blanket, O_STU, 0, 0.85, 0.12).scale.set(1.1, 1, 1);
  return K(O_STU, [[2.2, 1.6, -2.0], [0, 1.0, 0.1], 40], [[1.0, 1.3, -1.6], [0, 1.15, 0.15], 34])(t, s);
}, { mood: "aptDay" });
S(C(14), study, (t, s) => { // chalkboard fills, word by word
  let n = 0; if (t > w("Five", 14)) n = 5; else if (t > w("tutors", 14)) n = 2; if (t > w("Chemistry", 14)) n = 6; if (t > w("physics", 14)) n = 7; if (t > w("poetry", 14)) n = 8;
  redrawBoard(chalk, n);
  pose(alfredY, WP(O_STU, 0.6, -2.2), PI - 0.3, POINT, F("happy", "grin", 0.4)); alfredY.root.scale.setScalar(0.88);
  return K(O_STU, [[-3.0, 2.2, 0.6], [-2.2, 2.2, -2.8], 40], [[0.2, 2.1, 1.4], [-0.9, 2.1, -2.8], 42])(t, s);
});
S(C(15), mapSet, (t, s) => { // sent abroad
  const u = sstep(LS(15), LE(15), t);
  redrawBoard(mapBoard, { routes: [["petersburg", "paris", u], ["petersburg", "hamburg", u * 0.9, "#3a5a8a"], ["paris", "newyork", Math.max(0, u * 1.4 - 0.4), "#3a5a8a"]], pins: [["petersburg", "ST PETERSBURG", 60], ["paris", u > 0.6 ? "PARIS" : "", -40]] });
  return K(O_MAP, [[2.6, 2.4, 2.4], [1.0, 0.9, -0.6], 42], [[-0.6, 2.8, 2.0], [0.2, 0.9, -0.8], 40])(t, s);
});
S(C(16), lab, (t, s) => { // Paris: he meets the liquid
  labDanger.visible = false; labRuin.visible = false; labWhole.visible = true;
  pose(alfredY, WP(O_LAB, 0, -0.7), 0, HOLD, F("big", "o", 0.6, { look: true }), { x: 0, y: 0.4 });
  holdProp(alfredY, flask, "r"); flask.position.x -= 0.16; flask.position.y += 0.05;
  return K(O_LAB, [[0.8, 1.7, 2.8], [0, 1.45, -0.7], 40], [[0.3, 1.6, 1.5], [0, 1.5, -0.7], 34])(t, s);
});

// ================================================================== PART 3 — nitroglycerin (1847 – 1864)
const bpCam = (t, s, a, b) => K(O_BLU, a || [[-1.6, 2.6, 4.2], [0, 2.4, -2], 44], b || [[1.2, 2.4, 3.4], [0, 2.4, -2], 42])(t, s);
S(C(17), blue, (t, s) => { diagState("nitro", 0); placeW(flask, O_BLU, 0, 0.9, 0.4); flask.scale.setScalar(1.6); return bpCam(t, s, [[0, 1.6, 2.6], [0, 1.4, 0.4], 36], [[0, 2.2, 4.2], [0, 2.2, -1.6], 44]); }, { dis: 0.45, flash: 0.4 });
S(C(18), lab, (t, s) => { // Sobrero backs away from it
  labWhole.visible = true; const sc = w("terrified", 18);
  const back = sstep(sc - 0.2, sc + 1.0, t);
  pose(sobrero, WP(O_LAB, 0.6 + back * 0.6, -0.5 + back * 1.0), -2.5, t > sc ? GASP : THINK, F(t > sc ? "wide" : "dot", t > sc ? "o" : "flat", t > sc ? 1 : 0, { sweat: t > sc }));
  placeW(flask, O_LAB, 0, 0.95, -1.4); flask.scale.setScalar(1.4);
  return K(O_LAB, [[-2.4, 1.6, 1.8], [0.2, 1.3, -1.0], 38], [[-1.2, 1.5, 2.6], [0.8, 1.4, -0.6], 40])(t, s);
});
S(C(19), blue, (t, s) => { diagState("nitro", sstep(w("tiny", 19), w("shatter", 19), t) * 0.6 + (t > w("shatter", 19) ? 0.4 : 0)); return bpCam(t, s, [[2.6, 2.3, 2.6], [1.3, 2.3, -2], 38], [[1.8, 2.4, 2.1], [1.7, 2.2, -2], 34]); });
S(C(20), blue, (t, s) => { const k = t > w("off", 20) ? 1 : t > w("heat", 20) ? 0.8 : t > w("jolt", 20) ? 0.5 : t > w("bump", 20) ? 0.2 : 0; diagState("unstable", k); return bpCam(t, s, [[-2.4, 2.4, 3.2], [0, 2.4, -2], 42], [[0.4, 2.3, 2.6], [0, 2.3, -2], 46]); });
S(C(21), mtn, (t, s) => { // miners love it... until it goes off
  const tk2 = w("killing", 21);
  miners.forEach((m, i) => pose(m, WP(O_MTN, 14.8 + i * 1.2, 7.8), -0.3 + i * 0.4, t > tk2 ? GASP : CHEER, F(t > tk2 ? "wide" : "happy", t > tk2 ? "o" : "grin", 0.5)));
  placeW(flask, O_MTN, 15.4, 0.05, 8.4);
  boomAt(t, tk2, WP(O_MTN, 16, 2.4, 3.2), 0.9);
  return K(O_MTN, [[11.4, 2.0, 13.8], [15.8, 1.6, 6.8], 42], [[12.6, 1.8, 12.4], [15.8, 1.6, 6.6], 38])(t, s);
});
S(C(22), lab, (t, s) => { // obsessed: night, one question
  labWhole.visible = true;
  sit(alfredY, WP(O_LAB, 0, -0.6), 0, { ...THINK, nod: 0.15 }, F(blink(t, 5), "flat", -0.3));
  placeW(flask, O_LAB, 0.4, 0.95, -1.5); flask.scale.setScalar(1.2);
  return K(O_LAB, [[2.4, 1.6, 2.0], [0, 1.25, -0.6], 38], [[-2.0, 1.6, 2.2], [0, 1.25, -0.6], 38])(t, s);
}, { mood: "aptNight" });
S(C(23), lab, (t, s) => { // back in Sweden: the family workshop
  labWhole.visible = true; labDanger.visible = true;
  pose(immanuel, WP(O_LAB, -1.0, -0.8), 0.5, POINT, F(blink(t, 6), "smile", 0.2));
  pose(alfredY, WP(O_LAB, 0.8, -0.85), -0.6, THINK, F(blink(t, 7), "flat"));
  const ew = walk(emil, O_LAB, [[3.4, 0.8], [1.6, 0.2], [-0.2, 0.4]], s.t0, s.t0 + 4, t, -PI / 2, PI, F(blink(t, 8), "grin"));
  return K(O_LAB, [[3.8, 2.0, 4.2], [0.6, 1.2, -0.6], 44], [[-2.6, 1.8, 3.8], [0, 1.2, -0.8], 44])(t, s);
}, { dis: 0.4 });
S(C(24), lab, (t, s) => { // 3 September 1864: the explosion
  const tb = w("explodes", 24) - 0.05;
  labWhole.visible = t < tb + 0.1; labDanger.visible = t < tb + 0.1; labRuin.visible = t > tb + 0.6;
  if (t < tb + 0.08) pose(emil, WP(O_LAB, 0.2, -0.95), PI, HOLD, F(blink(t, 8), "smile")), placeW(flask, O_LAB, 0.2, 0.95, -1.35);
  boomAt(t, tb, WP(O_LAB, 0.2, 1.0, -1.4), 1.3); debrisAt(t, tb, WP(O_LAB, 0.2, 1.0, -1.4), 0.6);
  const c = K(O_LAB, [[0.2, 1.4, 3.6], [0.2, 1.2, -1.2], 40], [[0.2, 1.8, 5.4], [0.2, 1.6, -1.2], 46], easeOut)(t, s);
  if (t > tb) c.mood = moodMix("lab", { ...MOODS.lab, sunI: 4, exp: 1.6, bot: 0xffa050 }, Math.exp(-(t - tb) * 2));
  return c;
}, { push: 0.02 });
S(C(25), lab, (t, s) => { labRuin.visible = true; burst(smoke, t, s.t0 - 2, WP(O_LAB, 0, 0.4, -1), { life: 6, spread: 3, rise: 2.4, size: 2.2, grow: 1.4, op: 0.45, stagger: 3 }); return K(O_LAB, [[-3.2, 1.2, 3.2], [0, 0.4, -1], 40], [[-1.6, 1.0, 2.0], [0, 0.4, -1], 36])(t, s); }, { mood: "ruin" });
S(C(26), lab, (t, s) => { labRuin.visible = true; memorial.visible = true; return K(O_LAB, [[0.6, 1.3, 1.0], [0, 1.25, -1.5], 34], [[0.1, 1.27, 0.2], [0, 1.27, -1.5], 30])(t, s); }, { mood: "ruin", push: 0.07 });
S(C(27), town, (t, s) => { // the ban; the father never recovers
  townSeason("summer"); const tb = w("bans", 27); doorNotice.visible = t > tb; redrawBoard(doorNotice, "ban"); doorNotice.scale.setScalar(1 + 0.3 * (1 - clamp((t - tb) / 0.15)));
  sickChair.visible = true; sit(immanuel, WP(O_TWN, -6.5, -2.6), 0.6, { ...SAD, nod: 0.45 }, F("closed", "frown", -0.2));
  const ts = w("health", 27);
  return t < ts ? K(O_TWN, [[3.4, 1.6, 0.6], [1.7, 1.6, -4.6], 40], [[2.6, 1.6, -2.2], [1.8, 1.6, -4.9], 34])(t, { t0: s.t0, t1: ts }) : K(O_TWN, [[-4.0, 1.4, 1.0], [-6.4, 1.0, -2.6], 38], [[-4.8, 1.3, 0.2], [-6.5, 1.0, -2.6], 34])(t, { t0: ts, t1: s.t1 });
}, { mood: "ruin" });
S(C(28), town, (t, s) => { // most people would walk away... he doesn't
  townSeason("summer"); const tn = w("doesn't", 28);
  const ww = walk(alfredY, O_TWN, [[2, 1], [2, 4.5]], s.t0, tn, t, 0, 0, F(blink(t, 9), "flat"));
  if (t > tn) { const u = sstep(tn, tn + 0.5, t); applyPose(alfredY, ww.pos, lerp(0, PI, u), P({ ...ARMS_CROSSED })); alfredY.setFace(F("smug", "smirk", -0.5)); }
  return K(O_TWN, [[2.2, 1.6, 9], [2, 1.4, 3], 40], [[2.3, 1.7, 7.2], [2, 1.6, 4.5], 34])(t, s);
}, { mood: "lab" });
S(C(29), lake, (t, s) => { // the barge on the lake
  barge.position.y = 0.04 * Math.sin(t * 1.2); barge.rotation.z = 0.015 * Math.sin(t * 0.9);
  pose(alfredY, WP(O_LAK, -2.0, 0.6, 0.58), 0.3, AKIMBO, F(blink(t, 10), "smile"));
  return K(O_LAK, [[-22, 11, 26], [0, 0.6, 0], 40], [[-9, 3.6, 10], [0, 1.2, 0], 40])(t, s);
}, { dis: 0.4 });
S(C(30), lake, (t, s) => { // he bets everything
  barge.position.y = 0.04 * Math.sin(t * 1.2);
  pose(alfredY, WP(O_LAK, -1.8, 1.2, 0.58), 0, HOLD, F("squint", "flat", -0.6, { sweat: true }), { x: 0, y: 0.5 });
  holdProp(alfredY, flask, "r"); flask.position.x -= 0.16;
  return K(O_LAK, [[-1.6, 2.5, 4.6], [-1.8, 2.2, 1.2], 38], [[-1.8, 2.45, 3.0], [-1.8, 2.35, 1.2], 32])(t, s);
}, { mood: "dusk", push: 0.08 });

// ================================================================== PART 4 — dynamite (1864 – 1890s)
S(C(31), mapSet, (t, s) => {
  const B = ["paris", "hamburg", "sanfran", "panama", "newyork", "london", "spain"]; const n = Math.floor(clamp((t - LS(31)) / (LE(31) - LS(31))) * B.length);
  redrawBoard(mapBoard, { booms: B.slice(0, n) });
  return K(O_MAP, [[0, 4.6, 2.0], [0, 0.9, 0], 50], [[-1.4, 3.4, 2.6], [-0.4, 0.9, -0.2], 46])(t, s);
}, { dis: 0.5, flash: 0.4 });
S(C(32), lake, (t, s) => { // Panama: the ship explodes
  ship.visible = true; ship.position.set(10, 0, -24); const tb = w("explodes", 32);
  boomAt(t, tb, WP(O_LAK, 10, 3, -24), 2.2);
  return K(O_LAK, [[-6, 2.2, 6], [8, 3, -22], 38], [[-3, 2.6, 2], [9, 3.4, -22], 34])(t, s);
}, { mood: "golden" });
S(w("Wells", 32) - 0.15, town, (t, s) => { // San Francisco office torn apart
  townSeason("summer"); const tb = w("torn", 32);
  boomAt(t, tb, WP(O_TWN, -3.2, 2.0, 5.4), 1.4); debrisAt(t, tb, WP(O_TWN, -3.2, 2, 5.2), 0.7);
  return K(O_TWN, [[-6, 1.6, -3], [-3, 2.4, 5.5], 40], [[-4.4, 1.4, -2], [-3, 2.6, 5.5], 44])(t, s);
}, { mood: "lab" });
S(C(33), mapSet, (t, s) => {
  const B = ["paris", "london", "ger", "usa", "spain", "italy", "vienna", "sanfran"]; const n = Math.floor(clamp((t - LS(33)) / (LE(33) - LS(33) + 0.2)) * B.length + 1);
  redrawBoard(mapBoard, { bans: B.slice(0, n), title: "BANNED" });
  return K(O_MAP, [[-2.6, 3.0, 1.8], [-1.2, 0.9, -0.2], 40], [[1.4, 3.6, 2.0], [0.2, 0.9, -0.2], 44])(t, s);
});
S(C(34), lab, (t, s) => { // 1867: the trick
  labWhole.visible = true; const te = w("trick", 34);
  pose(alfredY, WP(O_LAB, 0, -0.7), 0, t > te ? { ...POINT, rh: [0.25, 1.95, 0.25] } : THINK, F(t > te ? "big" : "dot", t > te ? "grin" : "flat", t > te ? 0.8 : -0.2));
  if (t > te) burst(sparks, t, te, WP(O_LAB, 0.25, 2.4, -0.7), { life: 0.7, spread: 0.7, rise: 0.4, size: 0.25 });
  return K(O_LAB, [[-0.8, 1.6, 2.6], [0, 1.6, -0.7], 40], [[0.6, 1.5, 3.0], [0, 1.75, -0.7], 44])(t, s);
}, { dis: 0.35, flash: 0.3 });
S(C(35), blue, (t, s) => { diagState("mix", sstep(LS(35), LE(35), t)); return bpCam(t, s, [[-1.8, 2.4, 4.4], [-0.6, 2.4, -2], 42], [[1.6, 2.4, 4.0], [0.8, 2.4, -2], 42]); }, { dis: 0.35 });
S(C(36), blue, (t, s) => { diagState("sponge", sstep(LS(36), LE(36), t)); return bpCam(t, s, [[-0.6, 2.6, 4.6], [0, 2.4, -2], 42], [[0.6, 2.4, 3.9], [0.4, 2.4, -2], 42]); });
S(C(37), blue, (t, s) => { const k = t > w("blasting", 37) ? 1 : t > w("won't", 37) ? 0.5 : t > w("carry", 37) ? 0.3 : 0.05; diagState("safe", k); return bpCam(t, s, [[-1.8, 2.4, 4.4], [-0.8, 2.4, -2], 42], [[1.8, 2.4, 4.2], [0.8, 2.4, -2], 42]); });
S(C(38), blue, (t, s) => { const td = w("Dynamite", 38); diagState("name", t > td ? 0.5 + clamp((t - td) / 0.25) * 0.5 : 0.2); placeW(dynamite, O_BLU, 0, 1.1, 0.4, 0, 0.5, 0); dynamite.scale.setScalar(t > td ? 3 * popIn(t, td, 0.3) + 0.001 : 0.001); dynamite.userData.fl.visible = t > td; return bpCam(t, s, [[0, 2.0, 4.6], [0, 2.2, -2], 44], [[0, 1.8, 2.8], [0, 1.9, -1], 40]); }, { push: 0.08 });
S(C(39), mtn, (t, s) => { // it changes the world: the mountain opens
  const tb = w("changes", 39); tunnelRock.visible = t < tb + 0.15;
  boomAt(t, tb, WP(O_MTN, 0, 1.6, -6.2), 1.6); debrisAt(t, tb, WP(O_MTN, 0, 1.4, -6), 0.9);
  train.position.set(0, 0, 40);
  return K(O_MTN, [[5, 2.4, 9], [0, 1.6, -7], 40], [[3, 6, 22], [0, 3.6, -8], 46])(t, s);
}, { dis: 0.5, flash: 0.5 });
S(C(40), mtn, (t, s) => { // tunnels, canals, railways, mines: one travelling shot
  const T1 = w("Tunnels", 40), T2 = w("Canals", 40), T3 = w("Railways", 40), T4 = w("Mines", 40), T5 = w("Jobs", 40);
  train.position.set(0, 0, lerp(-4, 30, clamp((t - T1 + 0.5) / 5)));
  burst(trainSmoke, t, t - 2.5, train.position.clone().add(O_MTN).add(V(0, 2.8, -1.1)), { life: 2.5, spread: 0.6, rise: 2.4, size: 1.0, grow: 1.6, op: 0.6, stagger: 1 });
  miners.forEach((m, i) => pose(m, WP(O_MTN, 15 + i * 1.4, 7.4), -0.4, i ? CHEER : POINT, F("happy", "grin")));
  const r = RIG(O_MTN, [[s.t0, [4, 3, 10], [0, 1.6, -6]], [T2 - 0.2, [-1, 3, 18], [0, 1.6, 8]], [T3 - 0.2, [-15, 5, 16], [-22, 0.5, 4]], [T4 - 0.2, [5, 3, 22], [0, 1.4, 14]], [T5, [11, 3.4, 15], [16, 1.6, 4]], [s.t1, [9, 4.0, 18], [14, 2.0, 4]]]);
  return r(t);
}, { push: 0.02, mood: "golden", shadow: 30 });
S(C(41), mapSet, (t, s) => { // factories in 20+ countries, 355 patents, richest
  const u = sstep(LS(41), w("patents", 41), t);
  redrawBoard(mapBoard, { factories: Math.round(u * 22), title: u > 0.98 ? "FACTORIES IN 20+ COUNTRIES" : "" });
  mapCounter.visible = t > w("three", 41) - 0.3; redrawBoard(mapCounter, t > w("richest", 41) ? "ONE OF EUROPE'S RICHEST" : Math.round(355 * sstep(w("three", 41), w("patents", 41) + 0.3, t)) + " PATENTS");
  return K(O_MAP, [[0, 2.2, 3.6], [0, 1.4, -1.4], 44], [[0.4, 2.4, 2.4], [0, 1.8, -2.4], 44])(t, s);
});
S(C(42), mtn, (t, s) => { cannon.visible = true; return K(O_MTN, [[2, 0.6, 18], [-4, 1.6, 14], 34], [[0, 1.2, 16.4], [-4, 1.6, 14], 40])(t, s); }, { mood: "war", dis: 0.4 });
S(C(43), mtn, (t, s) => { // armies, Bofors
  cannon.visible = true; const tf = w("Bofors", 43);
  soldiers.forEach((sd, i) => { const ww = walk(sd, O_MTN, [[-12 + i * 1.3, 18], [-1 + i * 1.3, 18]], s.t0, s.t0 + 3.5, t, PI / 2, 0.2, F(blink(t, i), "flat", -0.4)); });
  if (t > tf) { boomAt(t, tf, WP(O_MTN, -4, 1.9, 12.4), 0.6); }
  return K(O_MTN, [[4, 1.5, 24], [-3, 1.4, 15], 42], [[2, 2.6, 22], [-4, 1.6, 14], 40])(t, s);
}, { mood: "war" });
S(C(44), news, (t, s) => { // people start to notice
  pose(reporter, WP(O_NEW, 1.0, -0.4), PI - 0.4, WRITE, F("squint", "flat", -0.5));
  pose(editor, WP(O_NEW, 2.2, -0.5), PI + 0.3, ARMS_CROSSED, F("squint", "frown", -0.6));
  return K(O_NEW, [[1.6, 1.8, 2.6], [1.6, 1.7, -0.6], 40], [[1.6, 1.75, 1.6], [1.6, 1.75, -0.6], 34])(t, s);
}, { push: 0.1 });

// ================================================================== PART 5 — lonely, rich, and Bertha (1876 – 1890s)
S(C(45), apt, (t, s) => { // alone at a long dinner, candles
  aptNight.visible = true; aptCandles.forEach((c, i) => c.scale.setScalar(fl(t, i)));
  sit(alfred, WP(O_APT, 0, -0.45), 0, { ...SAD, nod: 0.25 }, F(blink(t, 11), "flat", -0.2));
  return K(O_APT, [[0.3, 1.6, 2.2], [0, 1.3, -0.3], 36], [[0, 2.4, 5.8], [0, 1.2, 0], 44])(t, s);
}, { mood: "aptNight", dis: 0.5, flash: 0.3 });
S(C(46), apt, (t, s) => { // suitcases: Europe's richest vagabond
  suitcases.visible = true;
  walk(alfred, O_APT, [[-3.6, 2.6], [2.0, 2.0], [2.4, 0.6]], s.t0, s.t0 + 5.5, t, PI / 2, PI / 2, F(blink(t, 12), "flat"));
  return K(O_APT, [[-1.2, 1.6, 5.4], [-0.4, 1.2, 1.8], 40], [[1.6, 1.4, 4.6], [2.8, 1.0, 1.2], 40])(t, s);
});
S(C(47), apt, (t, s) => { // 1876: the newspaper ad
  calBoard.visible = true; redrawBoard(calBoard, 6);
  sit(alfred, WP(O_APT, 0, -0.45), 0, WRITE, F(blink(t, 13), "smirk", 0.2));
  placeL(adBoard, 0, 0.82, 0.12, -PI / 2, 0, 0);
  const tg = w("gentleman", 47);
  return t < tg ? K(O_APT, [[3.0, 2.4, 1.0], [3.4, 2.1, -3.4], 34], [[2.0, 1.5, 1.2], [0, 1.0, -0.2], 38])(t, { t0: s.t0, t1: tg }) : K(O_APT, [[0, 1.9, 0.9], [0, 0.82, 0.12], 34], [[0.05, 1.5, 0.6], [0, 0.82, 0.14], 32])(t, { t0: tg, t1: s.t1 });
});
S(C(48), apt, (t, s) => { // Bertha arrives
  const op = sstep(s.t0, s.t0 + 0.8, t); doorA.rotation.y = PI / 2 + op * 1.3;
  walk(bertha, O_APT, [[-4.6, -0.2], [-2.6, 0.4]], s.t0 + 0.2, s.t1 - 0.2, t, PI / 2, PI / 2 - 0.3, F(blink(t, 14), "smile", 0.2));
  pose(alfred, WP(O_APT, 0.4, 0.2), -PI / 2 + 0.2, HAND_DOWN, F("big", "grin", 0.6, { blush: true }));
  return K(O_APT, [[0.6, 1.7, 3.6], [-2.4, 1.5, 0.2], 40], [[-0.8, 1.6, 3.0], [-2.8, 1.5, 0.2], 36])(t, s);
});
S(C(49), apt, (t, s) => { // a week later, she leaves
  doorA.rotation.y = PI / 2 + 1.3; calBoard.visible = true; redrawBoard(calBoard, 13);
  walk(bertha, O_APT, [[-2.2, 0.6], [-4.8, -0.2]], s.t0 + 0.5, w("loves", 49) + 0.3, t, -PI / 2, -PI / 2, F("happy", "grin", 0.4));
  pose(alfred, WP(O_APT, 0.4, 0.2), -PI / 2 + 0.2, SAD, F(blink(t, 15), "frown", -0.1, { worry: true }));
  return K(O_APT, [[2.6, 1.6, 2.4], [-1, 1.5, 0], 40], [[1.4, 1.6, 1.6], [0.4, 1.6, 0.2], 34])(t, s);
});
S(C(50), mapSet, (t, s) => { // letters, for the rest of his life
  const u = (t - s.t0) / 3; redrawBoard(mapBoard, { routes: [["paris", "vienna", 1, "#3a5a8a"], ["sanremo", "vienna", 1, "#6a3a8a"]], pins: [["paris", "ALFRED", -40], ["vienna", "BERTHA", 30]] });
  const [ax, ay] = mxy(...PLACES.paris, 6.2, 3.4), [bx, by] = mxy(...PLACES.vienna, 6.2, 3.4);
  letters.forEach((l, i) => { const k = (u + i / letters.length) % 1, dir = i % 2; const x = lerp(ax, bx, dir ? 1 - k : k) - 3.1, z = lerp(ay, by, dir ? 1 - k : k) - 1.7; placeL(l, x, 1.0 + Math.sin(k * PI) * 0.5, z, 0, k * 3, 0); });
  return K(O_MAP, [[0.6, 2.0, 1.6], [0.6, 1.0, -0.8], 40], [[1.2, 2.2, 1.2], [0.9, 1.0, -0.9], 38])(t, s);
}, { dis: 0.35 });
S(C(51), salon, (t, s) => { // the peace activist and her novel
  pose(bertha, WP(O_SAL, 0, -2.4), 0, t > w("novel", 51) ? HOLD : ARGUE, F(blink(t, 16), t > w("novel", 51) ? "grin" : "talkA", 0.3));
  if (t > w("novel", 51)) { holdProp(bertha, book, "r"); book.position.x -= 0.16; book.position.y += 0.1; }
  for (let i = 0; i < 8; i++) sit(aud[i], WP(O_SAL, -3.5 + i, 1.6 + (i % 2) * 0.8), PI, {}, F(blink(t, i), "smile", 0.2));
  return K(O_SAL, [[2.6, 2.9, 4.8], [0, 1.6, -2.4], 40], [[0.6, 2.3, 0.6], [0, 1.8, -2.4], 34])(t, s);
}, { mood: "salon" });
S(C(52), apt, (t, s) => { // "what is all this power for?"
  aptNight.visible = true; aptCandles.forEach((c, i) => c.scale.setScalar(fl(t, i)));
  sit(alfred, WP(O_APT, 0, -0.45), 0, {}, F(blink(t, 17), "flat", -0.2), { x: 0, y: 0 });
  sit(bertha, WP(O_APT, 1.15, 0.3), -PI / 2, ARGUE, F(blink(t, 18), w("power", 52) < t ? "o" : "flat", 0.8));
  return K(O_APT, [[-1.2, 1.7, 2.6], [0.6, 1.5, -0.1], 38], [[-0.6, 1.65, 1.9], [0.7, 1.55, 0.0], 32])(t, s);
}, { mood: "aptNight" });
S(C(53), apt, (t, s) => { // he has an answer
  aptNight.visible = true;
  sit(alfred, WP(O_APT, 0, -0.45), 0, THINK, F("smug", "smirk", 0.4));
  return K(O_APT, [[0.8, 1.6, 1.4], [0, 1.6, -0.45], 34], [[0.4, 1.62, 1.0], [0, 1.62, -0.45], 30])(t, s);
}, { mood: "aptNight" });
S(C(54), apt, (t, s) => { // "My factories may end war sooner than your congresses!"
  aptNight.visible = true; aptCandles.forEach((c, i) => c.scale.setScalar(fl(t, i)));
  pose(alfred, WP(O_APT, 0, -0.6), 0, { ...ARGUE, lean: 0.12 }, F("big", talking(t, LS(54), LE(54)) || "grin", 0.6));
  const c = K(O_APT, [[0.9, 1.2, 1.4], [0, 1.7, -0.6], 34], [[0.5, 1.3, 1.0], [0, 1.75, -0.6], 30])(t, s); c.roll = -0.04; return c;
}, { mood: "aptNight" });
S(C(55), mtn, (t, s) => { // weapons so terrible no one dares
  cannon.visible = true;
  soldiers.forEach((sd, i) => pose(sd, WP(O_MTN, -7 + i * 1.2, 17.4 + (i % 2) * 0.6), 0.6, GASP, F("wide", "o", 1, { sweat: true })));
  return K(O_MTN, [[-10, 1.4, 22], [-4, 1.6, 15], 42], [[-8, 2.0, 21], [-5, 1.4, 16], 36])(t, s);
}, { mood: "war" });
S(C(56), mtn, (t, s) => { // history proved him wrong
  cannon.visible = true;
  boomAt(t, s.t0 + 0.1, WP(O_MTN, -14, 1, -2), 2.6); boomAt(t, w("wrong", 56), WP(O_MTN, 10, 1, -4), 2.2);
  burst(factSmoke, t, s.t0 - 2, WP(O_MTN, 0, 1, -4), { life: 5, spread: 8, rise: 6, size: 4, grow: 1.2, op: 0.55, stagger: 3 });
  return K(O_MTN, [[0, 3, 30], [0, 3, 0], 44], [[0, 2.2, 24], [0, 4, 0], 40])(t, s);
}, { mood: "war", shadow: 30 });

// ================================================================== PART 6 — the obituary (1888)
S(C(57), news, (t, s) => { // Ludvig dies in Cannes
  return K(O_NEW, [[-0.4, 2.2, -1.4], [0.6, 2.4, -3.9], 36], [[0.4, 2.4, -2.4], [0.6, 2.4, -3.9], 30])(t, s);
}, { mood: "aptNight", dis: 0.5, flash: 0.3 });
S(w("Cannes", 57) - 0.1, mapSet, (t, s) => { redrawBoard(mapBoard, { pins: [["cannes", "CANNES · APRIL 1888", 0]] }); return K(O_MAP, [[0.6, 2.2, 1.2], [0.9, 0.9, -0.3], 38], [[0.8, 1.7, 0.6], [0.9, 0.9, -0.3], 34])(t, s); });
S(C(58), mapSet, (t, s) => { // the oil giant
  PLACES.baku = [49.9, 40.4]; redrawBoard(mapBoard, { factories: 0, pins: [["baku", "BAKU OIL", 0]], routes: [["baku", "petersburg", sstep(LS(58), LE(58), t), "#2a2a2a"]], title: "LUDVIG NOBEL · OIL GIANT" });
  return K(O_MAP, [[2.6, 2.6, 2.0], [2.6, 0.9, -0.2], 40], [[1.6, 3.0, 2.4], [1.8, 0.9, -0.4], 44])(t, s);
});
S(C(59), news, (t, s) => { // reporters mix up the brothers
  const tm = w("mixed", 59); mixArrow.visible = t > tm;
  pose(reporter, WP(O_NEW, 1.6, -2.4), PI, POINT, F(blink(t, 19), "grin", 0.3));
  return K(O_NEW, [[0.4, 2.2, -0.4], [0.6, 2.4, -3.9], 38], [[2.6, 2.3, -0.4], [2.4, 2.5, -3.9], 38])(t, s);
}, { mood: "newsDay" });
S(C(60), news, (t, s) => { // the presses roll
  press.userData.roll.rotation.x = t * 6; press.userData.fw.rotation.z = t * 3;
  pressSheets.forEach((p, i) => { const k = ((t - s.t0) * 0.8 + i / pressSheets.length) % 1; p.visible = true; p.position.set(-2.8 + 0.1 * i % 0.3, 1.06 + k * 0.02 + i * 0.012, -1.0 + k * 1.6); });
  pose(printer, WP(O_NEW, -1.2, -1.2), -PI / 2, POINT, F(blink(t, 20), "flat"));
  return K(O_NEW, [[0.4, 1.6, 2.2], [-2.8, 1.4, -1.4], 40], [[-1.0, 2.6, 1.6], [-2.8, 1.2, -1.2], 40])(t, s);
}, { mood: "newsDay" });
S(C(61), apt, (t, s) => { // callback: the headline
  readPaper(alfred, O_APT, 0, -0.45, t, 0, F("wide", "o", 1));
  const c = K(O_APT, [[0.25, 1.2, 1.05], [0, 1.15, 0.03], 30], [[-0.05, 1.14, 0.85], [0, 1.15, 0.03], 26])(t, s); c.roll = -0.06; return c;
}, { push: 0.08 });
S(C(62), news, (t, s) => { // "got rich by finding ways to kill more people"
  sit(editor, WP(O_NEW, 1.6, -2.0), 0, { ...WRITE, rh: [0.15, 0.98, 0.4], lh: [-0.15, 0.98, 0.4] }, F("squint", "smirk", -0.4));
  return K(O_NEW, [[2.8, 1.9, 1.4], [1.6, 1.3, -1.7], 38], [[1.9, 1.65, 0.4], [1.6, 1.4, -1.7], 34])(t, s);
}, { mood: "newsDay" });
S(C(63), news, (t, s) => { // historians still argue
  qmarks.visible = t > w("argue", 63);
  pose(historians[0], WP(O_NEW, -3.0, 0.6), 0.4, ARGUE, F(blink(t, 21), talking(t, LS(63), LE(63)) || "flat", -0.4));
  pose(historians[1], WP(O_NEW, -1.6, 0.6), -0.4, ARMS_CROSSED, F("squint", "frown", -0.5));
  return K(O_NEW, [[-1.0, 1.8, 3.8], [-2.4, 1.3, 1.0], 40], [[-3.6, 1.9, 3.4], [-2.4, 1.4, 1.0], 40])(t, s);
}, { mood: "newsDay" });
S(C(64), apt, (t, s) => { // he knew what people thought
  aptPaperTable.visible = true; placeL(aptPaperTable, 0.1, 0.82, 0.25, -PI / 2, 0, 0.3);
  sit(alfred, WP(O_APT, 0, -0.45), 0, { ...SAD, nod: 0.45 }, F(blink(t, 22), "frown", -0.1, { worry: true }), { x: 0, y: -1 });
  return K(O_APT, [[-1.8, 1.4, 2.4], [0, 1.2, -0.2], 38], [[-1.0, 1.4, 1.6], [0, 1.25, -0.3], 34])(t, s);
});
S(C(65), apt, (t, s) => { // whispers: night at the window
  aptNight.visible = true; redrawBoard(aptWin.board, "night");
  pose(alfred, WP(O_APT, 1.6, -2.6), PI, HAND_DOWN, F(blink(t, 23), "flat", -0.2));
  return K(O_APT, [[-0.6, 1.7, 1.4], [1.6, 1.8, -3.0], 40], [[0.6, 1.8, 0.2], [1.6, 1.9, -3.0], 34])(t, s);
}, { mood: "aptNight" });
S(C(66), apt, (t, s) => { // "How will the world remember me?"
  aptNight.visible = true; redrawBoard(aptWin.board, "night");
  pose(alfred, WP(O_APT, 1.6, -2.6), -0.25, SAD, F("dot", "flat", -0.1, { worry: true }), { x: 0.3, y: 0.2 });
  return K(O_APT, [[1.2, 1.8, -0.6], [1.6, 1.85, -2.6], 30], [[1.4, 1.85, -1.4], [1.6, 1.86, -2.6], 26])(t, s);
}, { mood: "aptNight", push: 0.06 });

// ================================================================== PART 7 — the secret will (1890 – 1896)
S(C(67), lab, (t, s) => { // keeps working, inventing, getting richer
  labWhole.visible = true; kegs.visible = true;
  pose(alfred, WP(O_LAB, -0.6, -0.9), PI, POINT, F(blink(t, 24), "smile", 0.2));
  walk(miners[0], O_LAB, [[3.6, 1.6], [-3.4, 1.6]], s.t0, s.t1, t, -PI / 2, -PI / 2, F("happy", "grin"));
  return K(O_LAB, [[3.6, 1.8, 4.4], [0, 1.0, 0.2], 44], [[-3.0, 2.2, 4.4], [0, 1.0, 0], 44])(t, s);
}, { dis: 0.5, flash: 0.3 });
S(LE(67) + 0.02, apt, (t, s) => { // quietly rewriting his will (hard cut as soon as L67 ends)
  aptNight.visible = true; aptCandles.forEach((c, i) => c.scale.setScalar(fl(t, i))); drafts.visible = true;
  sit(alfred, WP(O_APT, 0, -0.45), 0, WRITE, F(blink(t, 25), "flat", -0.2));
  placeL(willPage, 0.05, 0.82, 0.15, -PI / 2, 0, 0.1); placeL(quill, 0.15, 0.95, 0.1, 0, 0, 0);
  return K(O_APT, [[0, 2.1, 1.2], [0, 0.85, 0.15], 34], [[0.5, 1.6, 1.0], [0, 0.95, 0.0], 34])(t, s);
}, { mood: "aptNight" });
S(C(69), salon, (t, s) => { // 27 Nov 1895: the club, four witnesses, no lawyer
  sit(alfred, WP(O_SAL, 0, -1.3), 0, WRITE, F(blink(t, 26), "smile", 0.1));
  const nW = t > w("witnesses", 69) ? 4 : t > w("four", 69) ? 2 : 0;
  wit.forEach((ww, i) => { if (i < nW) pose(ww, WP(O_SAL, -1.6 + i * 1.07 + (i > 1 ? 0.5 : 0) - (i < 2 ? 0.5 : 0), 0.7), PI, HAND_DOWN, F(blink(t, i + 30), "smile")); });
  return K(O_SAL, [[3.2, 2.6, 3.0], [0, 1.0, -0.4], 42], [[-2.8, 2.2, 2.6], [0, 1.0, -0.4], 42])(t, s);
}, { dis: 0.35 });
S(C(70), salon, (t, s) => { // tells almost nobody
  pose(alfred, WP(O_SAL, 0, -1.0), 0, { rh: [0.04, 1.62, 0.36], rpole: [1, -0.5, 0] }, F("wink", "smirk", 0.3));
  return K(O_SAL, [[0.5, 1.7, 0.8], [0, 1.7, -1.0], 32], [[0.25, 1.72, 0.3], [0, 1.72, -1.0], 28])(t, s);
});
S(C(71), lake, (t, s) => { // 10 Dec 1896: San Remo; he dies
  const r = RIG(O_LAK, [[s.t0, [-40, 5.8, 31], [-40, 3.4, 19]], [w("dies", 71), [-38.6, 4.6, 25.4], [-40, 3.0, 20.4]], [s.t1, [-39.6, 3.9, 23.0], [-40, 2.9, 20.6]]]);
  return r(t);
}, { mood: "sunset", push: 0.02, dis: 0.5 });
S(C(72), salon, (t, s) => { // the will is opened: stunned
  const st = w("stunned", 72);
  pose(lawyer, WP(O_SAL, 0, -1.4), 0, HOLD, F(blink(t, 27), "flat", 0.2)); holdProp(lawyer, willDoc, "r"); willDoc.rotation.set(0, 0, 0); willDoc.position.x -= 0.16;
  rel.forEach((r, i) => pose(r, WP(O_SAL, -1.8 + i * 1.2, 0.8 + (i % 2) * 0.3), PI, t > st ? GASP : HAND_DOWN, F(t > st ? "wide" : blink(t, i), t > st ? "o" : "smile", t > st ? 1 : 0)));
  return K(O_SAL, [[1.0, 2.1, -3.4], [0, 1.5, 1.0], 42], [[0.2, 1.9, -3.0], [-0.4, 1.6, 0.9], 38])(t, s);
});
S(C(73), blue, (t, s) => { diagState("will", sstep(w("instead", 73), LE(73), t) * 0.55); return bpCam(t, s, [[-3.0, 2.6, 4.4], [-1.4, 2.3, -2], 42], [[-0.6, 2.2, 3.0], [-1.0, 2.3, -2], 36]); }, { dis: 0.35 });
S(C(74), blue, (t, s) => { diagState("will", 0.55 + sstep(LS(74), LE(74) - 1, t) * 0.45); return bpCam(t, s, [[2.4, 2.1, 3.0], [1.4, 2.4, -2], 36], [[-0.4, 2.6, 4.6], [0.2, 2.4, -2], 44]); });
S(C(75), blue, (t, s) => { const ks = ["five", "physics", "chemistry", "medicine", "literature"]; let k = 0; ks.forEach((x, i) => { if (t > w(x, 75)) k = i === 0 ? 0.01 : i / 5 + 0.01; }); diagState("five", k); return bpCam(t, s, [[-2.4, 2.3, 3.2], [-1.0, 2.3, -2], 42], [[0.6, 2.4, 3.6], [0.2, 2.3, -2], 42]); });
S(C(76), blue, (t, s) => { diagState("five", t > w("peace", 76) ? 1 : 0.8); return bpCam(t, s, [[1.6, 2.3, 2.6], [2.4, 2.2, -2], 36], [[2.4, 2.2, 1.6], [2.6, 2.1, -2], 30]); });
S(C(77), salon, (t, s) => { // one more strange request
  pose(lawyer, WP(O_SAL, 0, -1.4), 0, HOLD, F("squint", "flat", 0.4)); holdProp(lawyer, willDoc, "r"); willDoc.rotation.set(0, 0, 0); willDoc.position.x -= 0.16;
  rel.forEach((r, i) => pose(r, WP(O_SAL, -1.8 + i * 1.2, 0.8 + (i % 2) * 0.3), PI, { ...HAND_DOWN, lean: 0.15 }, F("dot", "flat", 0.3)));
  return K(O_SAL, [[0.9, 1.8, 0.2], [0, 1.7, -1.4], 36], [[0.5, 1.75, -0.4], [0, 1.75, -1.4], 32])(t, s);
});
S(C(78), salon, (t, s) => { // veins opened before cremation
  rel.forEach((r, i) => pose(r, WP(O_SAL, -1.8 + i * 1.2, 0.8 + (i % 2) * 0.3), PI, GASP, F("wide", "o", 1, { sweat: i % 2 === 0 })));
  return K(O_SAL, [[-1.8, 1.8, -0.8], [-0.6, 1.8, 0.9], 40], [[0.8, 1.8, -0.8], [0.6, 1.8, 0.9], 40])(t, s);
});
S(C(79), apt, (t, s) => { // his lifelong fear: buried alive
  aptNight.visible = true; aptCandles.forEach((c, i) => c.scale.setScalar(fl(t * 1.5, i)));
  sit(alfred, WP(O_APT, 0, -0.45), 0, { ...ARMS_CROSSED, lh: [0.18, 1.2, 0.2], rh: [-0.18, 1.25, 0.22] }, F("wide", "frown", -0.2, { sweat: true, worry: true }));
  const c = K(O_APT, [[0, 1.4, 1.4], [0, 1.6, -0.45], 34], [[0, 1.55, 0.9], [0, 1.63, -0.45], 28])(t, s); c.roll = 0.05; return c;
}, { mood: "aptNight", push: 0.08 });
S(C(80), salon, (t, s) => { // roadblock
  const ts = w("roadblock", 80); throne.visible = false;
  rel.forEach((r, i) => pose(r, WP(O_SAL, -1.8 + i * 1.2, 0.8 + (i % 2) * 0.3), PI, t > ts ? ARMS_CROSSED : HAND_DOWN, F("squint", "frown", -0.8)));
  return K(O_SAL, [[0.8, 2.6, -3.4], [0, 1.4, 0.9], 44], [[0, 2.0, -3.0], [0, 1.6, 0.9], 40])(t, s);
}, { dis: 0.12, flash: 0.6 });

// ================================================================== PART 8 — the fight for the fortune (1896 – 1900)
S(C(81), salon, (t, s) => { // "He gave it all away?!"
  pose(rel[0], WP(O_SAL, -0.6, 0.8), PI, { ...ARGUE, lean: 0.15 }, F("big", talking(t, LS(81), LE(81)) ? "shout" : "o", -0.9));
  pose(rel[1], WP(O_SAL, 0.6, 1.1), PI, GASP, F("wide", "o", 1));
  const c = K(O_SAL, [[-0.5, 1.6, -1.0], [-0.6, 1.75, 0.8], 34], [[-0.55, 1.7, -0.5], [-0.6, 1.8, 0.8], 28])(t, s); c.roll = 0.07; return c;
}, { push: 0.1 });
S(C(82), salon, (t, s) => { // relatives challenge the will in court
  courtBench.visible = true; pose(lawyer, WP(O_SAL, 0, -3.6), 0, t > w("challenge", 82) ? { rh: [0.3, 1.7, 0.3] } : HAND_DOWN, F("squint", "flat", -0.3));
  rel.forEach((r, i) => pose(r, WP(O_SAL, -2.6 + i * 0.9, -0.6), PI + 0.1 - i * 0.05, i % 2 ? POINT : ARGUE, F("squint", "frown", -0.8)));
  pose(sohlman, WP(O_SAL, 2.4, -0.4), -PI + 0.4, ARMS_CROSSED, F(blink(t, 28), "flat", -0.2));
  return K(O_SAL, [[3.8, 2.3, -2.6], [-0.6, 1.5, -0.4], 44], [[-3.6, 2.3, -2.6], [0.6, 1.5, -0.4], 44])(t, s);
});
S(C(83), salon, (t, s) => { // the King: unpatriotic
  throne.visible = true; swedenFlag.visible = true;
  sit(king, WP(O_SAL, 0, -2.6, 0.3), 0, { ...ARMS_CROSSED, hipY: 0.5 }, F("squint", "frown", -0.8));
  return K(O_SAL, [[0, 0.8, 1.2], [0, 1.8, -2.6], 38], [[0.8, 1.4, 0.6], [0, 1.9, -2.6], 34])(t, s);
});
S(C(84), blue, (t, s) => { diagState("pickers", sstep(w("names", 84), LE(84) + 0.2, t) * 0.92 + (t > w("agreed", 84) ? 0.08 : 0)); return bpCam(t, s, [[-2.4, 2.9, 4.8], [-0.8, 2.6, -2], 42], [[1.8, 2.1, 3.6], [0.8, 2.2, -2], 38]); }, { dis: 0.35 });
S(C(85), salon, (t, s) => { // a few handwritten pages
  placeL(willDoc, 0, 0.84, -0.3, -PI / 2, 0, 0.2);
  return K(O_SAL, [[0, 2.8, 0.6], [0, 0.84, -0.3], 36], [[0.1, 1.5, -0.1], [0, 0.84, -0.3], 30])(t, s);
}, { push: 0.07 });
S(C(86), salon, (t, s) => { // the twist: Ragnar Sohlman, 26
  pose(sohlman, WP(O_SAL, 0, -1.6), 0, t > w("engineer", 86) ? AKIMBO : HAND_DOWN, F(blink(t, 29), "smile", 0.3));
  return K(O_SAL, [[2.6, 1.6, 2.4], [0, 1.6, -1.6], 40], [[0.6, 1.8, 0.4], [0, 1.85, -1.6], 32])(t, s);
}, { dis: 0.3, flash: 0.35 });
S(C(87), mapSet, (t, s) => { // France might grab it
  redrawBoard(mapBoard, { pins: [["paris", "FRANCE?", -40], ["stockholm", "SWEDEN", -60]], title: "WHO GETS THE FORTUNE?", bans: t > w("grab", 87) ? ["paris"] : [] });
  return K(O_MAP, [[-0.8, 2.4, 1.6], [0.4, 0.9, -0.2], 40], [[0.4, 2.2, 1.0], [0.6, 0.9, -0.4], 36])(t, s);
});
S(C(88), town, (t, s) => { // the night ride across Paris with a revolver
  townSeason("night"); doorNotice.visible = false;
  const u = clamp((t - s.t0) / (s.t1 - s.t0)); cab.visible = true; cab.position.set(lerp(-14, 14, u), 0, 0.2); cab.rotation.y = PI / 2;
  horse.userData.legs.forEach((lg, i) => (lg.rotation.x = 0.5 * Math.sin(t * 9 + (i % 2 ? 0 : PI) + (i > 1 ? PI / 2 : 0))));
  const sp = cab.position.clone().add(O_TWN); sit(sohlman, sp, 0, { ...HOLD, rh: [0.2, 1.25, 0.3] }, F("squint", "flat", -0.5));
  if (t > w("revolver", 88)) { holdProp(sohlman, revolver, "r"); }
  const cx = cab.position.x; const tr = w("revolver", 88);
  const c = t < tr - 0.3 ? cam(WP(O_TWN, cx - 3.5, 4.6, 1.6), WP(O_TWN, cx + 1.6, 0.2, 1.4), 42) : cam(WP(O_TWN, cx + 1.4, 3.2, 1.9), WP(O_TWN, cx, 0.2, 1.8), 34);
  return c;
}, { mood: "parisNight", push: 0.02 });
S(C(89), salon, (t, s) => { // years of lawsuits, meetings
  courtBench.visible = true; bondsStack.visible = true; bondsStack.scale.y = 1 + clamp((t - s.t0) / 3) * 2;
  pose(lawyer, WP(O_SAL, 0, -3.6), 0, { rh: [0.3, 1.5 + 0.2 * Math.abs(Math.sin(t * 3)), 0.3] }, F("squint", "flat", -0.3));
  rel.forEach((r, i) => sit(r, WP(O_SAL, -2.6 + i * 0.9, 0.9), PI, i % 2 ? ARMS_CROSSED : {}, F(blink(t, i), "frown", -0.4)));
  sit(sohlman, WP(O_SAL, 1.8, 0.9), PI, THINK, F(blink(t, 29), "flat"));
  return K(O_SAL, [[3.4, 2.4, -2.6], [-0.4, 1.2, 0.9], 44], [[-3.2, 2.4, -2.4], [0.4, 1.2, 0.9], 44])(t, s);
});
S(C(90), town, (t, s) => { // 1900: the Nobel Foundation is born
  townSeason("summer"); plaque1900.visible = true; const tb = w("born", 90);
  plaqueCover.visible = t < tb; ribbon.visible = t < tb;
  pose(sohlman, WP(O_TWN, 0.6, -3.6), 0.3, t > tb ? CHEER : HOLD, F(t > tb ? "happy" : blink(t, 30), "grin", 0.4));
  for (let i = 0; i < 5; i++) pose(aud[i], WP(O_TWN, -2 + i * 1.3, -1.4 + (i % 2) * 0.6), PI + (i - 2) * 0.1, t > tb ? CHEER : HAND_DOWN, F("happy", "grin"));
  if (t > tb) burst(confetti, t, tb, WP(O_TWN, 1.8, 3.5, -4.2), { life: 2.5, spread: 3, rise: -2, size: 0.12, grow: 0, op: 0.9, stagger: 0.8 });
  return K(O_TWN, [[1.8, 1.8, 5.6], [1.6, 2.4, -4.6], 44], [[1.8, 2.4, 3.2], [1.8, 3.0, -4.8], 40])(t, s);
}, { mood: "summer" });

// ================================================================== PART 9 — 1901, the first prizes
const hallCrowd = (t, cheer) => { for (let i = 0; i < 10; i++) { const r = Math.floor(i / 5), c = i % 5; sit(aud[i], WP(O_HAL, -4.8 + c * 1.6 * 1.0 + (r ? 0.8 : 0), 1.0 + r * 1.6), PI, cheer ? { lh: [-0.4, 1.7, 0.2], rh: [0.4, 1.7, 0.2] } : {}, F(cheer ? "happy" : blink(t, i), cheer ? "grin" : "smile", 0.2)); } };
S(C(91), hall, (t, s) => { hallCrowd(t, false); return K(O_HAL, [[0, 5.8, 8], [0, 2.6, -4], 46], [[3, 2.6, 5], [0, 2.4, -4], 44])(t, s); }, { dis: 0.5, flash: 0.4 });
S(C(92), hall, (t, s) => { hallCrowd(t, t > w("handed", 92)); pedestals.forEach((p, i) => (p.userData.medal.rotation.y = t * 1.2 + i)); return K(O_HAL, [[-4.4, 2.3, 0.4], [-3.4, 2.0, -3.4], 38], [[3.4, 2.3, 0.4], [3.6, 2.0, -3.4], 38])(t, s); });
S(C(93), hall, (t, s) => { // Röntgen, X-rays
  xrayBoard.visible = true; pose(rontgen, WP(O_HAL, -4, -2.6, 0.6), 0.2, t > w("discovered", 93) ? HOLD : HAND_DOWN, F(blink(t, 31), "smile", 0.2));
  if (t > w("discovered", 93)) { holdProp(rontgen, stageMedal, "r"); stageMedal.position.x -= 0.16; }
  return K(O_HAL, [[-1.6, 1.8, 1.6], [-4.4, 2.0, -3.2], 38], [[-3.0, 2.0, 0.6], [-4.4, 2.1, -3.4], 34])(t, s);
});
S(C(94), hall, (t, s) => { // Dunant and Passy, Peace
  redCross.visible = true; pose(dunant, WP(O_HAL, 4, -2.6, 0.6), -0.2, HAND_DOWN, F(blink(t, 32), "smile", 0.2));
  if (t > w("Passy", 94) - 0.4) pose(passy, WP(O_HAL, 5.2, -2.4, 0.6), -0.4, HAND_DOWN, F(blink(t, 33), "grin", 0.3));
  return K(O_HAL, [[1.4, 1.9, 1.8], [4.4, 2.0, -3.0], 40], [[2.6, 2.0, 1.0], [4.6, 2.1, -3.0], 36])(t, s);
});
S(C(95), hall, (t, s) => { // 1905: Bertha wins it herself
  pose(bertha, WP(O_HAL, 0.8, -2.4, 0.6), PI * 0.85, HOLD, F(blink(t, 34), "grin", 0.4, { blush: true }), { x: 0, y: 0.6 });
  holdProp(bertha, book, "r"); book.position.x -= 0.16;
  hallCrowd(t, t > w("herself", 95));
  const r = RIG(O_HAL, [[s.t0, [3.2, 1.9, 1.6], [0.8, 2.0, -2.4]], [w("wins", 95), [2.2, 2.0, 0.6], [0.8, 2.1, -2.4]], [s.t1, [0.6, 2.3, 0.8], [0, 3.3, -5.8]]]);
  return r(t);
}, { push: 0.02 });

// ================================================================== PART 10 — the last invention
S(C(96), apt, (t, s) => { // dynamite... becomes the medal
  const sw = w("dynamite", 96);
  if (t < sw + 0.25) { placeW(dynamite, O_APT, -0.2, 0.86, 0.35, 0, 0.4, 0); dynamite.userData.fl.visible = false; }
  else { placeL(aptMedal, -0.2, 1.05, 0.35, 0, (t - sw) * 1.4, 0).scale.setScalar(0.35 * Math.max(0.01, popIn(t, sw + 0.25, 0.35))); burst(sparks, t, sw + 0.25, WP(O_APT, -0.2, 1.05, 0.35), { life: 0.8, spread: 0.5, rise: 0.4, size: 0.2 }); }
  return K(O_APT, [[0.8, 1.3, 1.6], [-0.2, 0.95, 0.35], 34], [[-0.2, 1.1, 1.2], [-0.2, 1.0, 0.35], 30])(t, s);
}, { dis: 0.5, flash: 0.35 });
S(C(97), hall, (t, s) => { hallCrowd(t, true); burst(confetti, t, s.t0, WP(O_HAL, 0, 5, -1), { life: 3.2, spread: 6, rise: -4, size: 0.14, grow: 0, op: 0.9, stagger: 1.4 }); pedestals.forEach((p, i) => (p.userData.medal.rotation.y = t * 1.2 + i)); return K(O_HAL, [[0, 2.2, 2.4], [0, 2.0, -3.4], 40], [[0, 3.6, 7.6], [0, 2.6, -3.4], 46])(t, s); });
S(C(98), apt, (t, s) => { // one last invention up his sleeve
  placeL(aptMedal, -0.2, 1.05, 0.35, 0, t * 1.2, 0).scale.setScalar(0.35);
  pose(alfred, WP(O_APT, 0.7, -0.6), -0.3, AKIMBO, F(t > w("sleeve", 98) ? "wink" : blink(t, 35), "smirk", 0.3), { x: 0.6, y: 0 });
  return K(O_APT, [[2.4, 1.7, 3.6], [0.4, 1.35, -0.4], 40], [[1.6, 1.7, 2.6], [0.5, 1.5, -0.5], 36])(t, s);
});
S(C(99), apt, (t, s) => { placeL(aptMedal, -0.2, 1.05, 0.35, 0, 0.5 + (t - s.t0) * 0.5, 0).scale.setScalar(0.35); burst(sparks, t, s.t0 + 0.2, WP(O_APT, -0.2, 1.15, 0.35), { life: 0.9, spread: 0.4, rise: 0.3, size: 0.12 }); return K(O_APT, [[-0.2, 1.08, 1.0], [-0.2, 1.05, 0.35], 30], [[-0.15, 1.06, 0.8], [-0.2, 1.05, 0.35], 26])(t, s); }, { push: 0.06 });
S(C(100), apt, (t, s) => { // it started with a newspaper mistake
  placeL(aptPaperTable, 0.1, 0.82, 0.25, -PI / 2, 0, 0.3);
  return K(O_APT, [[1.0, 1.8, 1.5], [0.1, 0.82, 0.25], 36], [[0.2, 1.7, 0.6], [0.1, 0.82, 0.25], 32])(t, s);
});
S(C(101), apt, (t, s) => { // your obituary: what would it say?
  const tw = w("obituary", 101);
  if (t < tw) placeL(aptPaperTable, 0.1, 0.82, 0.25, -PI / 2, 0, 0.3);
  else placeW(finalPaper, O_APT, 0.1, 0.83 + 0.0, 0.25, -PI / 2, 0, 0.3 * (1 - sstep(tw, tw + 0.6, t)));
  return K(O_APT, [[0.2, 2.5, 0.9], [0.1, 0.82, 0.25], 36], [[0.1, 2.15, 0.34], [0.1, 0.82, 0.25], 34])(t, s);
}, { push: 0.1 });

// ================================================================== assemble
const segs = SHOTS.map((sh, i) => {
  const nx = SHOTS[i + 1]; const t1 = nx ? nx.t0 + (nx.dis || 0) : DUR + 1;
  const O = SET_O.get(sh.set);
  return { t0: sh.t0, t1, show: [sh.set], flash: sh.flash || 0, push: sh.push ?? (sh.set === blue || sh.set === mapSet ? 0.14 : undefined), hand: sh.hand ?? (sh.set === blue || sh.set === mapSet ? 1.4 : undefined),
    setup: (t) => { reset(); const s = { t0: sh.t0, t1: Math.min(t1, DUR) }; const c = sh.fn(t, s); c.mood = c.mood || sh.mood || SET_MOOD.get(sh.set); c.shadow = c.shadow || sh.shadow || 14; return c; } };
});
// chapter cards: small title over the first 2.6 s of each part
const CH = [[8, "PART 2 · A FAMILY OF INVENTORS"], [17, "PART 3 · THE MOST DANGEROUS LIQUID"], [31, "PART 4 · DYNAMITE"], [45, "PART 5 · THE LONELY MILLIONAIRE"], [57, "PART 6 · THE OBITUARY"], [67, "PART 7 · THE SECRET WILL"], [80, "PART 8 · THE FIGHT FOR THE FORTUNE"], [91, "PART 9 · DECEMBER 10, 1901"], [96, "PART 10 · THE LAST INVENTION"]].map(([n, s]) => [SHOTS.find((x) => Math.abs(x.t0 - C(n)) < 0.01)?.t0 ?? LS(n), s]);  // card lands on the cut
function post(t) {
  for (const [t0, s] of CH) {
    const u = t - t0; if (u < 0 || u > 2.8) continue;
    const a = Math.min(1, u / 0.3, (2.8 - u) / 0.4), x = 70 - (1 - easeOut(clamp(u / 0.4))) * 60;
    octx.save(); octx.globalAlpha = a; octx.font = "700 44px Fredoka"; const tw = octx.measureText(s).width;
    octx.fillStyle = "rgba(14,12,10,0.78)"; octx.fillRect(x - 24, 56, tw + 48, 76); octx.fillStyle = "#e8b830"; octx.fillRect(x - 24, 56, 8, 76);
    octx.fillStyle = "#fff6e0"; octx.textBaseline = "middle"; octx.textAlign = "left"; octx.fillText(s, x, 96); octx.restore();
  }
  // final tail: gentle fade to black after the last word
  const tl = LE(101); if (t > tl + 0.2) { octx.fillStyle = `rgba(0,0,0,${clamp((t - tl - 0.2) / 0.8) * 0.85})`; octx.fillRect(0, 0, W, H); }
}
// ================================================================== thumbnail shot (?thumb): render at any t past the end (no captions)
const THUMB = new URLSearchParams(location.search).has("thumb");
const thumbPaper = makeBoard(0.62, 0.82, paperDraw([{ text: "PARIS · 1888", size: 30, serif: true, gap: 4 }, { rule: 4 }, { text: "MERCHANT", size: 104, serif: true, gap: 0 }, { text: "OF DEATH", size: 104, serif: true, gap: 0 }, { text: "IS DEAD", size: 112, serif: true, col: "#9a1010", gap: 8 }, { rule: 3 }, { lines: 12, cols: 3 }]), { frame: false, glow: 0.35 });
thumbPaper.add(box(0.62, 0.82, 0.01, MAT.paper, 0, 0, -0.005)); thumbPaper.visible = false;
const thumbMedal = medal(scene, 1); thumbMedal.visible = false;
const thumbGlow = glowSprite(0xffc040, 2.6, TEX.glowWarm); thumbGlow.visible = false;
const thumbSeg = { t0: -1, t1: 1e9, show: [apt], flash: 0, push: 0, hand: 0, setup: (t) => {
  reset(); thumbPaper.visible = thumbMedal.visible = thumbGlow.visible = false;
  const P0 = WP(O_APT, -0.55, 0.9);
  pose(alfred, P0, 0.25, { ...HOLD, lh: [-0.22, 1.18, 0.4], rh: [0.22, 1.24, 0.42], lean: -0.06 }, F("wide", "o", 1, { sweat: true }));
  placeW(thumbPaper, O_APT, -0.22, 1.36, 1.62, -0.04, 0.32, 0.06).scale.setScalar(0.78);
  placeW(thumbMedal, O_APT, 0.66, 1.5, 1.2, 0, -0.22, -0.12).scale.setScalar(0.72);
  placeW(thumbGlow, O_APT, 0.68, 1.5, 1.0); thumbGlow.scale.setScalar(3.4); thumbGlow.material.opacity = 0.8;
  placeW(dynamite, O_APT, 0.52, 0.97, 1.15, 0.0, -0.3, 0.06); dynamite.scale.setScalar(1.45); dynamite.userData.fl.scale.setScalar(1.1); dynamite.userData.fl.visible = true;
  aptNight.visible = false;
  redrawBoard(aptWin.board, "night");
  return { pos: WP(O_APT, 0.08, 3.7, 1.7), look: WP(O_APT, 0.05, 1.0, 1.55), fov: 32, mood: "aptNight" };
} };
installFrames({ segments: THUMB ? [thumbSeg] : segs, allSets, flash: true, post: THUMB ? null : post, warm: THUMB ? [] : [1, 30, 100] });
