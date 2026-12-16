// "Why We Trust Elevators" Short. Mostly one flowing camera per place, joined by a few dissolves:
// modern lobby -> (into the portrait) 1854 street -> exhibition hall (one move, two quick cuts on the
// crowd) -> (push-in) blueprint of the safety catch -> 1857 store + skyline rising -> elevator shaft -> lobby.
import {
  THREE, W, H, TL, DUR, clamp, lerp, sstep, easeIO, easeOut, easeIn, V, vl, mulberry, R, popIn, wt, LS, LE, cueT,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS, moodMix, moodTrack,
  makeStick, blinkAt, talking, signText, makeBoard, redrawBoard, glowSprite, makePuffs, burst, hidePool,
  angLerp, blendPose, P, STAND, walkPose, walkPath, applyPose, cf, cam, makeRig, installFrames,
} from "../lib/core.js";

const rnd2 = mulberry(77);
const RR = (a, b) => a + (b - a) * rnd2();

// ================================================================== textures
function bricks(g, w, h, base, mortar, rowH = 18) {
  g.fillStyle = mortar; g.fillRect(0, 0, w, h);
  const r2 = mulberry(w + h + base.length);
  for (let y = 0, row = 0; y < h; y += rowH, row++) {
    for (let x = (row % 2) * -22; x < w; x += 44) {
      const c = new THREE.Color(base).offsetHSL(0, (r2() - 0.5) * 0.08, (r2() - 0.5) * 0.08);
      g.fillStyle = "#" + c.getHexString(); g.fillRect(x + 2, y + 2, 40, rowH - 3);
    }
  }
}
// one floor x two windows (4 m x 3.6 m)
function facadeTiles(o) {
  const draw = (g, w, h, emis) => {
    if (emis) { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); }
    else if (o.stone) { g.fillStyle = o.base; g.fillRect(0, 0, w, h); speckle(g, w, h, 300, [o.mortar, "#ffffff"], 2, 6, 0.2); g.fillStyle = "rgba(0,0,0,0.12)"; for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 3); }
    else bricks(g, w, h, o.base, o.mortar);
    for (const [k, x0] of [[0, 92], [1, 316]]) {
      const x = x0, y = 150, ww = 104, hh = 270;
      if (emis) { if ((k + o.seed) % 3 !== 2) { const gr = g.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, "#ffd890"); gr.addColorStop(1, "#ffb050"); g.fillStyle = gr; g.fillRect(x, y, ww, hh); g.fillStyle = "#000"; g.fillRect(x + ww / 2 - 4, y, 8, hh); g.fillRect(x, y + hh * 0.45, ww, 8); } continue; }
      if (o.shutters) { g.fillStyle = o.shutters; g.fillRect(x - 42, y, 38, hh); g.fillRect(x + ww + 4, y, 38, hh); g.fillStyle = "rgba(0,0,0,0.25)"; for (let s = y + 8; s < y + hh; s += 16) { g.fillRect(x - 40, s, 34, 3); g.fillRect(x + ww + 6, s, 34, 3); } }
      g.fillStyle = o.trim; g.fillRect(x - 14, y - 34, ww + 28, 30); g.fillRect(x - 10, y + hh, ww + 20, 18);
      const gr = g.createLinearGradient(x, y, x + ww, y + hh); gr.addColorStop(0, "#5d7a92"); gr.addColorStop(0.5, "#24323f"); gr.addColorStop(1, "#3c5568");
      g.fillStyle = gr; g.fillRect(x, y, ww, hh);
      g.fillStyle = "rgba(255,255,255,0.22)"; g.beginPath(); g.moveTo(x + 10, y + hh); g.lineTo(x + 40, y); g.lineTo(x + 60, y); g.lineTo(x + 30, y + hh); g.fill();
      g.fillStyle = "#f2ede0"; g.fillRect(x + ww / 2 - 4, y, 8, hh); g.fillRect(x, y + hh * 0.45, ww, 8);
      g.strokeStyle = "#f2ede0"; g.lineWidth = 8; g.strokeRect(x, y, ww, hh);
    }
  };
  const map = canvasTex(512, 460, (g, w, h) => draw(g, w, h, false));
  const emis = canvasTex(512, 460, (g, w, h) => draw(g, w, h, true));
  for (const t of [map, emis]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return { map, emis };
}
function shopfront(o) {
  return canvasTex(1024, 460, (g, w, h) => {
    g.fillStyle = o.wall; g.fillRect(0, 0, w, h);
    g.fillStyle = o.wood; g.fillRect(30, 40, w - 60, h - 40);
    g.fillStyle = "#1b1b1b"; g.fillRect(30, 40, w - 60, 8);
    // sign board
    g.fillStyle = o.sign; g.fillRect(60, 56, w - 120, 92); g.strokeStyle = "#d8b25a"; g.lineWidth = 6; g.strokeRect(66, 62, w - 132, 80);
    signText(g, o.name, w / 2, 104, o.name.length > 16 ? 50 : 62, "#f6e6b0", "#2a1a08", "700", 0.1);
    // windows + door
    const win = (x, ww) => { const gr = g.createLinearGradient(x, 170, x + ww, h - 40); gr.addColorStop(0, "#6f8ea4"); gr.addColorStop(1, "#2a3a48"); g.fillStyle = gr; g.fillRect(x, 170, ww, h - 230); g.fillStyle = "rgba(255,255,255,0.18)"; g.fillRect(x + 20, 170, 30, h - 230); g.strokeStyle = o.wood2; g.lineWidth = 10; g.strokeRect(x, 170, ww, h - 230); g.beginPath(); g.moveTo(x + ww / 2, 170); g.lineTo(x + ww / 2, h - 60); g.stroke(); for (let k = 0; k < 4; k++) { g.fillStyle = ["#c9a46a", "#9a5a3a", "#5a7a5a", "#d8d0c0"][k]; g.fillRect(x + 20 + k * (ww - 40) / 4, h - 110, (ww - 40) / 4 - 10, 46); } };
    win(60, 340); win(w - 400, 340);
    g.fillStyle = "#3a2414"; g.fillRect(w / 2 - 70, 170, 140, h - 170); g.fillStyle = "#6f8ea4"; g.fillRect(w / 2 - 50, 190, 100, 120); g.fillStyle = "#d8b25a"; g.beginPath(); g.arc(w / 2 + 44, 330, 8, 0, 7); g.fill();
  });
}
const T = {};
T.cobble = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#5e554a"; g.fillRect(0, 0, w, h);
  const r2 = mulberry(5);
  for (let y = 0, row = 0; y < h; y += 32, row++) for (let x = (row % 2) * 24; x < w + 24; x += 48) { const c = new THREE.Color("#8a7d6a").offsetHSL(0, 0, (r2() - 0.5) * 0.16); g.fillStyle = "#" + c.getHexString(); g.beginPath(); g.ellipse(x, y + 16, 21, 13, 0, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,0.12)"; g.beginPath(); g.ellipse(x - 5, y + 11, 10, 5, 0, 0, 7); g.fill(); }
}, [6, 30]);
T.flag = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#b9b2a4"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(60,50,40,0.5)"; g.lineWidth = 4; for (let y = 0; y < h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } for (let x = 0; x < w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } speckle(g, w, h, 200, ["#9c9486", "#d0c8b8"], 3, 9, 0.3); }, [2, 26]);
T.glass = canvasTex(512, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, "#dfeaf0"); gr.addColorStop(0.5, "#b4cad8"); gr.addColorStop(1, "#e8f0f4"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(255,255,255,0.35)"; for (let k = 0; k < 6; k++) { g.beginPath(); const x = k * 90; g.moveTo(x, h); g.lineTo(x + 60, 0); g.lineTo(x + 85, 0); g.lineTo(x + 25, h); g.fill(); }
  g.strokeStyle = "#f7f4ec"; g.lineWidth = 6; for (let i = 0; i <= w; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
  g.lineWidth = 16; for (let i = 0; i <= w; i += 256) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
}, [4, 2]);
T.marble = canvasTex(512, 512, (g, w, h) => {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#1c1c1e" : "#efece6"; g.fillRect(i * 128, j * 128, 128, 128); }
  g.strokeStyle = "rgba(150,150,150,0.35)"; g.lineWidth = 2; const r2 = mulberry(3); for (let k = 0; k < 30; k++) { g.beginPath(); let x = r2() * w, y = r2() * h; g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += (r2() - 0.5) * 60; y += r2() * 40; g.lineTo(x, y); } g.stroke(); }
}, [7, 5]);
T.wallpanel = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#efe2c6"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#6b3f22"; g.fillRect(0, h * 0.6, w, h * 0.4); g.fillStyle = "#c9a45a"; g.fillRect(0, h * 0.6 - 10, w, 10);
  g.strokeStyle = "#4e2c16"; g.lineWidth = 6; for (let x = 20; x < w; x += 128) g.strokeRect(x, h * 0.64, 88, h * 0.3);
  g.strokeStyle = "rgba(160,130,80,0.35)"; g.lineWidth = 3; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h * 0.58); g.stroke(); }
}, [6, 1]);
T.steel = canvasTex(256, 512, (g, w, h) => { g.fillStyle = "#a9adb2"; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(${Math.random() > 0.5 ? 255 : 60},${Math.random() > 0.5 ? 255 : 60},${Math.random() > 0.5 ? 255 : 60},0.06)`; g.fillRect(x, 0, 1, h); } });
T.concrete = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#77736c"; g.fillRect(0, 0, w, h); speckle(g, w, h, 1500, ["#6a665f", "#858078", "#5e5a54"], 2, 9, 0.45); g.fillStyle = "rgba(40,35,30,0.35)"; g.fillRect(0, 250, w, 6); }, [2, 10]);
T.grid = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#123a66"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(170,215,255,0.25)"; g.lineWidth = 2; for (let i = 0; i <= w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
  g.strokeStyle = "rgba(200,230,255,0.55)"; g.lineWidth = 4; for (let i = 0; i <= w; i += 128) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
}, [30, 30]);
T.office = (seed) => facadeTiles({ stone: true, base: ["#d9cdb6", "#b8b2a6", "#cdbf9f", "#9fa6ad"][seed % 4], mortar: "#8a8070", trim: "#efe6d2", seed });

// ================================================================== materials
const MAT = {
  sidewalk: new THREE.MeshStandardMaterial({ map: T.flag, roughness: 0.9 }),
  cobble: new THREE.MeshStandardMaterial({ map: T.cobble, roughness: 0.85 }),
  iron: M.std(0xece6d6, { roughness: 0.5, metalness: 0.2 }),
  darkIron: M.std(0x2d2f33, { roughness: 0.45, metalness: 0.5 }),
  glass: new THREE.MeshStandardMaterial({ map: T.glass, roughness: 0.3, metalness: 0.1, emissive: 0xffffff, emissiveMap: T.glass, emissiveIntensity: 0.35 }),
  wood: new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xc08a58, roughness: 0.7 }),
  darkWood: new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0x7a4a2a, roughness: 0.7 }),
  planks: new THREE.MeshStandardMaterial({ map: TEX.planks, roughness: 0.8 }),
  rope: M.std(0xc9a66b, { roughness: 0.95 }),
  steel: M.std(0x8d949c, { roughness: 0.35, metalness: 0.8 }),
  brass: M.std(0xc9a14a, { roughness: 0.3, metalness: 0.8 }),
  gold: M.std(0xd4a93c, { roughness: 0.25, metalness: 0.85 }),
  white: M.std(0xf2eee4, { roughness: 0.6 }),
};

// ================================================================== characters
const otis = makeStick({ shirt: 0x6a4428, tails: true, collar: true, bowtie: 0x1a1a1a, buttons: 0xd4b06a, hat: "top", hatColor: 0x1c1a1a, beard: 0x5a3a22, shoes: 0x2a1a10, faceBase: { browCol: "#4a2e18", browW: 14 } });
const helper = makeStick({ shirt: 0xf0ece0, straps: 0x5a3a22, hat: "cap", hatColor: 0x5c6066, belt: 0x3a2a1a });
const worker = makeStick({ shirt: 0xd8c8a8, apron: 0x8a6a44, hat: "cap", hatColor: 0xa03a2a, belt: 0x3a2a1a });
const gent = makeStick({ shirt: 0x34465f, tails: true, collar: true, bowtie: 0x7a1a1a, hat: "top", hatColor: 0x2a2a2e, shoes: 0x111111, faceBase: { mustache: true, browCol: "#3a3a3a" } });
const lady = makeStick({ shirt: 0xb86a8a, dress: 0xb86a8a, hat: "bonnet", hatColor: 0xf0d39a, faceBase: { blush: true } });
const modern = makeStick({ shirt: 0x1f2d4a, collar: true, tie: 0xc0392b, hat: "hair", hatColor: 0x2b1d14, shoes: 0x1a1a1a });
const CROWD_DEF = [
  { shirt: 0xc77d9a, dress: 0xc77d9a, hat: "bonnet", hatColor: 0xf3d9a0, faceBase: { blush: true } },
  { shirt: 0x4a5a3a, tails: true, collar: true, bowtie: 0x222222, hat: "top", hatColor: 0x222222 },
  { shirt: 0x7a3030, collar: true, bowtie: 0x222222, hat: "bowler", hatColor: 0x3a2a1e, faceBase: { mustache: true, browCol: "#5a3a20" } },
  { shirt: 0x8c7ab8, dress: 0x8c7ab8, hat: "bonnet", hatColor: 0xffffff, faceBase: { blush: true } },
  { shirt: 0x5a4a3a, straps: 0x2a2a2a, hat: "cap", hatColor: 0x4a4a4a },
  { shirt: 0x2f5a6a, tails: true, collar: true, bowtie: 0x7a1a1a, hat: "top", hatColor: 0x3a3a3a },
  { shirt: 0xd4a640, dress: 0xd4a640, hat: "bonnet", hatColor: 0xe8e0c8, faceBase: { blush: true } },
  { shirt: 0x6a6a6a, collar: true, bowtie: 0x222222, hat: "bowler", hatColor: 0x222222 },
  { shirt: 0x3a6a4a, dress: 0x3a6a4a, hat: "bonnet", hatColor: 0xf3d9a0, faceBase: { blush: true } },
  { shirt: 0x8a5a3a, tails: true, collar: true, bowtie: 0x222222, hat: "top", hatColor: 0x2a2018, faceBase: { mustache: true, browCol: "#6a4a2a" } },
  { shirt: 0xe08a3a, straps: 0x5a3a22, hat: "cap", hatColor: 0x3a5a8a, scale: 0.78, faceBase: { blush: true } },
  { shirt: 0x5a3a6a, collar: true, bowtie: 0xe0c060, hat: "top", hatColor: 0x1a1a1a },
  { shirt: 0x9a3a4a, dress: 0x9a3a4a, hat: "bonnet", hatColor: 0xffe0e8, faceBase: { blush: true } },
  { shirt: 0x46505a, tails: true, collar: true, bowtie: 0x222222, hat: "bowler", hatColor: 0x5a4030 },
];
const crowd = CROWD_DEF.map((d) => makeStick(d));
const everyone = [otis, helper, worker, gent, lady, modern, ...crowd];
const hideAll = () => everyone.forEach((c) => (c.root.visible = false));

// props
function makeAxe() {
  const g = new THREE.Group();
  const handle = cyl(0.022, 0.026, 0.8, MAT.wood, 0, 0.3, 0, g, 10);
  const head = mesh(new THREE.BoxGeometry(0.05, 0.13, 0.2), MAT.steel); head.position.set(0, 0.66, 0.06); withOutline(head, 0.008); g.add(head);
  const edge = mesh(new THREE.BoxGeometry(0.02, 0.17, 0.03), M.std(0xe8eef4, { metalness: 0.9, roughness: 0.2 })); edge.position.set(0, 0.66, 0.17); g.add(edge);
  scene.add(g); return g;
}
const axe = makeAxe();
const cup = new THREE.Group(); { cyl(0.045, 0.036, 0.13, M.std(0xffffff), 0, 0.06, 0, cup, 14); cyl(0.048, 0.048, 0.02, M.std(0x5a3a22), 0, 0.13, 0, cup, 14); cyl(0.047, 0.04, 0.05, M.std(0xb07a4a), 0, 0.05, 0, cup, 14); scene.add(cup); }
const ropeEnd = new THREE.Group(); { cyl(0.03, 0.03, 0.4, MAT.rope, 0, 0.2, 0, ropeEnd, 8); for (let k = 0; k < 5; k++) { const f = cyl(0.008, 0.004, 0.12, MAT.rope, 0, 0.42, 0, ropeEnd, 5); f.rotation.z = (k - 2) * 0.35; } scene.add(ropeEnd); }
function orientProp(prop, ch, side, from, extra = 0) {
  // point the prop's +y from the chest through the hand
  const hand = ch.handWorld(side); const chest = ch.root.localToWorld(V(...from));
  const dir = hand.clone().sub(chest).normalize();
  prop.position.copy(hand); prop.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
  if (extra) prop.rotateY(extra);
  prop.visible = true;
}

// rope made of cylinder segments through a list of points
function makeRope(n, r = 0.03, mat = MAT.rope) {
  const segs = []; const g = new THREE.Group();
  for (let i = 0; i < n; i++) { const m = mesh(new THREE.CylinderGeometry(r, r, 1, 8), mat, true, false); g.add(m); segs.push(m); }
  scene.add(g);
  const up = V(0, 1, 0); const d = new THREE.Vector3();
  g.userData.set = (pts) => {
    for (let i = 0; i < n; i++) {
      const a = pts[Math.min(i, pts.length - 2)], b = pts[Math.min(i + 1, pts.length - 1)];
      const m = segs[i]; if (i >= pts.length - 1) { m.visible = false; continue; }
      m.visible = true; d.subVectors(b, a); const L = d.length() || 1e-4;
      m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(up, d.normalize());
    }
  };
  return g;
}
// sample a quadratic bezier into points
const bez = (a, c, b, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return a.clone().multiplyScalar((1 - u) ** 2).add(c.clone().multiplyScalar(2 * u * (1 - u))).add(b.clone().multiplyScalar(u * u)); });

// ================================================================== STREET 1854 (origin)
const street = new THREE.Group(); scene.add(street);
const addS = (o) => { street.add(o); return o; };
{
  const ground = mesh(new THREE.PlaneGeometry(10, 70), MAT.cobble, false, true); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -3); addS(ground);
  for (const s of [-1, 1]) {
    const sw = mesh(new THREE.BoxGeometry(2.5, 0.18, 70), MAT.sidewalk, false, true); sw.position.set(s * 6.25, 0.09, -3); addS(sw);
    const curb = mesh(new THREE.BoxGeometry(0.2, 0.2, 70), M.std(0x9a9284), false, true); curb.position.set(s * 5.05, 0.1, -3); addS(curb);
  }
  const far = mesh(new THREE.PlaneGeometry(600, 600), M.std(0x7d8a5a), false, true); far.rotation.x = -Math.PI / 2; far.position.y = -0.02; addS(far);
}
const buildings = [];
const STYLES = [
  { base: "#9a4a36", mortar: "#d8c8b0", trim: "#e8dcc4", shutters: "#3a5a3a" },
  { base: "#c9b48a", mortar: "#8a7a60", trim: "#f4ecd8", shutters: "#5a3a2a", stone: true },
  { base: "#7a5040", mortar: "#c8b8a0", trim: "#d8ccb4" },
  { base: "#8e8c86", mortar: "#5a5852", trim: "#ece6d8", stone: true, shutters: "#2a3a5a" },
  { base: "#b0583c", mortar: "#e0d0b8", trim: "#f0e4cc", shutters: "#2a4a3a" },
];
const SHOPS = ["DRY GOODS", "HATS & CAPS", "TAILOR", "OYSTER HOUSE", "PRINTING", "BAKERY", "HARDWARE", "APOTHECARY", "BOOKS", "TOBACCO", "GROCER"];
function makeBuilding(side, z0, z1, floors, style, shop, opts = {}) {
  const g = new THREE.Group(); const w = Math.abs(z1 - z0); const zc = (z0 + z1) / 2; const depth = 10;
  const st = STYLES[style % STYLES.length]; const tiles = facadeTiles(Object.assign({ seed: style }, st));
  const map = tiles.map.clone(), emis = tiles.emis.clone(); map.needsUpdate = emis.needsUpdate = true;
  map.repeat.set(w / 4, floors - 1); emis.repeat.set(w / 4, floors - 1);
  const upM = new THREE.MeshStandardMaterial({ map, roughness: 0.85, emissive: 0xffffff, emissiveMap: emis, emissiveIntensity: 0 });
  const plain = M.std(new THREE.Color(st.base).getHex(), { roughness: 0.9 });
  const upGeo = new THREE.BoxGeometry(depth, 3.6, w); upGeo.translate(0, 1.8, 0);
  const upper = mesh(upGeo, side < 0 ? [upM, plain, plain, plain, plain, plain] : [plain, upM, plain, plain, plain, plain]);
  upper.position.set(0, 3.6, 0); upper.scale.y = floors - 1; g.add(upper);
  const shopM = new THREE.MeshStandardMaterial({ map: shopfront({ name: shop, wall: st.base, wood: ["#3a5a4a", "#5a2a2a", "#2a3a5a", "#4a3a2a"][style % 4], wood2: "#d8c8a0", sign: ["#1e3a2a", "#3a1414", "#14243a", "#2a1a0a"][style % 4] }), roughness: 0.8 });
  const gf = mesh(new THREE.BoxGeometry(depth, 3.6, w), side < 0 ? [shopM, plain, plain, plain, plain, plain] : [plain, shopM, plain, plain, plain, plain]); gf.position.y = 1.8; g.add(gf);
  const corM = M.std(new THREE.Color(st.trim).getHex(), { roughness: 0.7 });
  const cornice = box(depth + 0.7, 0.55, w + 0.2, corM, side * -0.35, 0, 0, g);
  const band = box(depth + 0.3, 0.3, w + 0.05, corM, side * -0.15, 3.6, 0, g);
  // awning
  if (!opts.noAwning) { const aw = mesh(new THREE.BoxGeometry(1.4, 0.06, w * 0.7), M.std(["#a83a2a", "#2a6a4a", "#d8c050", "#3a4a8a"][style % 4])); aw.position.set(side * -5.7, 3.0, 0); aw.rotation.z = side * 0.35; g.add(aw); }
  g.position.set(side * (7.5 + depth / 2), 0, zc);
  addS(g);
  const b = { g, upper, cornice, map, emis, upM, floors, floors0: floors, w, side, zc };
  b.setFloors = (f) => { b.floors = f; upper.scale.y = f - 1; map.repeat.y = f - 1; emis.repeat.y = f - 1; cornice.position.y = 3.6 + (f - 1) * 3.6 + 0.27; };
  b.setFloors(floors);
  buildings.push(b);
  return b;
}
const LEFT = [[34, 23, 6, 0], [23, 13, 5, 1], [13, 2, 6, 4], [2, -8, 5, 2], [-8, -18, 5, 3], [-18, -27, 6, 0], [-27, -34, 5, 1]];
const RIGHT = [[34, 24, 5, 2], [24, 14, 6, 3], [14, 4, 5, 0], [4, -6, 6, 1], [-6, -18, 5, -1], [-18, -27, 6, 4], [-27, -34, 5, 2]];
LEFT.forEach(([a, b, f, s], i) => makeBuilding(-1, a, b, f, s, SHOPS[i % SHOPS.length], { noAwning: i === 3 }));
RIGHT.forEach(([a, b, f, s], i) => { if (s >= 0) makeBuilding(1, a, b, f, s, SHOPS[(i + 5) % SHOPS.length]); });
const warehouse = buildings[3];
// gas lamps
const lampGlows = [];
for (const z of [16, 4, -10, -22]) for (const s of [-1, 1]) {
  const g = new THREE.Group(); cyl(0.07, 0.1, 3.4, MAT.darkIron, 0, 1.7, 0, g, 10); const lan = box(0.3, 0.42, 0.3, M.std(0xffe8a0, { emissive: 0xffc860, emissiveIntensity: 0.6 }), 0, 3.6, 0, g); withOutline(lan, 0.01); cyl(0.0, 0.24, 0.2, MAT.darkIron, 0, 3.92, 0, g, 4);
  g.position.set(s * 5.4, 0.18, z + s * 2); addS(g); lampGlows.push(lan);
}
// banner across the street: NEW YORK 1854
const banner = makeBoard(7.6, 1.5, (g, w, h) => {
  g.fillStyle = "#f2e6c8"; g.fillRect(0, 0, w, h); g.fillStyle = "#9a2a20"; g.fillRect(0, 0, w, 26); g.fillRect(0, h - 26, w, 26);
  signText(g, "NEW YORK", w * 0.36, h / 2 + 4, 200, "#1e2e4a", null); signText(g, "1854", w * 0.8, h / 2 + 4, 220, "#9a2a20", null);
  g.fillStyle = "#1e2e4a"; for (const x of [w * 0.62]) { g.beginPath(); g.arc(x, h / 2, 16, 0, 7); g.fill(); }
}, { frame: false, glow: 0.3, parent: street });
banner.position.set(0, 9.0, 2.0);
for (const s of [-1, 1]) { const rp = cyl(0.025, 0.025, 2.4, MAT.rope, s * 4.6, 9.6, 2.0, street, 6); rp.rotation.z = s * -1.25; }
// hoist: beam + pulley at the warehouse top, platform with crates
const HOIST = V(-5.9, 0, -3.0);
const hoistTopY = 5 * 3.6 - 1.2;
{
  const beam = box(2.4, 0.3, 0.3, MAT.darkWood, -6.7, hoistTopY + 0.4, HOIST.z, street);
  const wheel = mesh(new THREE.TorusGeometry(0.28, 0.07, 8, 20), MAT.darkIron); wheel.position.set(HOIST.x, hoistTopY + 0.1, HOIST.z); wheel.rotation.y = Math.PI / 2; addS(wheel);
  for (let f = 1; f < 5; f++) { const dr = box(0.1, 2.6, 1.8, M.std(0x2a1a10), -7.48, f * 3.6 + 1.3, HOIST.z, street); }
}
const hoistPlat = new THREE.Group(); addS(hoistPlat);
box(1.7, 0.14, 1.7, MAT.planks, 0, 0.07, 0, hoistPlat);
const crates = [];
for (const [x, z, s, y] of [[-0.4, -0.35, 0.7, 0.14], [0.38, -0.3, 0.6, 0.14], [-0.1, 0.4, 0.55, 0.14], [-0.3, -0.3, 0.5, 0.84]]) {
  const c = mesh(new THREE.BoxGeometry(s, s, s), MAT.wood); withOutline(c, 0.012); c.position.set(x, y + s / 2, z); hoistPlat.add(c); crates.push(c);
}
for (const s of [-1, 1]) { const ch = cyl(0.012, 0.012, 1.5, MAT.darkIron, s * 0.6, 0.85, 0, hoistPlat, 4); ch.rotation.x = s * 0.5; }
const hoistRope = makeRope(10); street.add(hoistRope);
// debris after the crash
const debris = [];
for (let i = 0; i < 22; i++) { const d = mesh(new THREE.BoxGeometry(RR(0.15, 0.6), 0.05, RR(0.08, 0.16)), MAT.wood); d.visible = false; addS(d); debris.push({ m: d, a: RR(0, Math.PI * 2), sp: RR(1.2, 3.2), up: RR(1.5, 4), spin: RR(-12, 12) }); }
const dust = makePuffs(18, TEX.smoke, 0xd8c8a8);
const fibers = makePuffs(10, TEX.glowWhite, 0xe8d0a0);

// ---- the 1857 store (white cast-iron palazzo) at the right side, z -6..-18
const STORE_Z = -12;
const store = new THREE.Group(); store.position.set(7.5, 0, STORE_Z); addS(store);
const storeFacadeTex = canvasTex(1024, 1280, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = "#f1ebdc"; g.fillRect(0, 0, w, h);
  const fl = 5, fh = h / fl;
  for (let f = 0; f < fl; f++) {
    const y0 = h - (f + 1) * fh;
    g.fillStyle = "#e2d9c4"; g.fillRect(0, y0, w, 14); g.fillRect(0, y0 + fh - 22, w, 22);
    for (let k = 0; k < 5; k++) {
      const x = 30 + k * (w - 60) / 5 + 22, ww = (w - 60) / 5 - 44, top = y0 + 40, bot = y0 + fh - 30;
      if (f === 0) { g.clearRect(x - 10, top + 20, ww + 20, bot - top - 20); continue; }
      g.clearRect(x, top + ww / 2, ww, bot - top - ww / 2); g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(x + ww / 2, top + ww / 2, ww / 2, Math.PI, 0); g.fill(); g.restore();
      g.strokeStyle = "#cfc4aa"; g.lineWidth = 10; g.beginPath(); g.arc(x + ww / 2, top + ww / 2, ww / 2 + 6, Math.PI, 0); g.stroke();
      g.fillStyle = "#e6dcc6"; g.fillRect(x - 18, top, 12, bot - top); g.fillRect(x + ww + 6, top, 12, bot - top);
    }
  }
  g.fillStyle = "#2a2018"; g.fillRect(140, h - fh + 4, w - 280, 52); signText(g, "E. V. HAUGHWOUT & CO.", w / 2, h - fh + 31, 40, "#f0d890", null);
});
storeFacadeTex.colorSpace = THREE.SRGBColorSpace;
{
  const facade = mesh(new THREE.PlaneGeometry(10.5, 18.5), new THREE.MeshStandardMaterial({ map: storeFacadeTex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 }));
  facade.rotation.y = -Math.PI / 2; facade.position.set(0, 9.25, 0); facade.castShadow = false; store.add(facade);
  const glassP = mesh(new THREE.PlaneGeometry(10.5, 18.5), new THREE.MeshStandardMaterial({ color: 0x6a8aa0, transparent: true, opacity: 0.28, roughness: 0.1, metalness: 0.3, depthWrite: false }), false, false);
  glassP.rotation.y = -Math.PI / 2; glassP.position.set(0.08, 9.25, 0); store.add(glassP);
  const inside = mesh(new THREE.BoxGeometry(9.6, 18.4, 10.4), M.std(0x5a4030, { side: THREE.BackSide, emissive: 0x3a2410, emissiveIntensity: 0.6 }), false, true); inside.position.set(4.9, 9.2, 0); store.add(inside);
  const cor = box(1.0, 0.7, 11, MAT.white, -0.3, 18.6, 0, store);
  // banner "PASSENGER ELEVATOR"
  const pb = makeBoard(4.4, 0.9, (g, w, h) => { g.fillStyle = "#1e3a6a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#f0d890"; g.lineWidth = 10; g.strokeRect(12, 12, w - 24, h - 24); signText(g, "NEW!  PASSENGER ELEVATOR", w / 2, h / 2 + 4, 120, "#fff3c8", null); }, { frame: false, glow: 0.45, parent: store });
  pb.rotation.y = -Math.PI / 2; pb.position.set(-0.25, 4.3, 0);
  // floor slabs visible through windows
  for (let f = 1; f < 5; f++) box(9.5, 0.2, 10.2, M.std(0x5a4030), 4.9, f * 3.7, 0, store);
  // warm interior glow
  const lamp = glowSprite(0xffc070, 6, TEX.glowWarm, store); lamp.position.set(2.5, 2.4, 0); lamp.material.opacity = 0.35;
}
// the 1857 passenger cab inside the store
const cab57 = new THREE.Group(); store.add(cab57);
{
  const fl = box(1.8, 0.12, 1.8, MAT.darkWood, 0, 0.06, 0, cab57);
  for (const [x, z] of [[-0.85, -0.85], [-0.85, 0.85], [0.85, -0.85], [0.85, 0.85]]) box(0.08, 2.5, 0.08, MAT.brass, x, 1.3, z, cab57);
  box(1.85, 0.25, 1.85, MAT.darkWood, 0, 2.6, 0, cab57);
  const bk = box(0.06, 2.3, 1.7, M.std(0xc08a5a, { emissive: 0xffb060, emissiveIntensity: 0.5 }), 0.88, 1.25, 0, cab57);
  for (let k = -3; k <= 3; k++) box(0.03, 1.2, 0.03, MAT.brass, -0.88, 0.7, k * 0.24, cab57);
  const lt = glowSprite(0xffd080, 1.4, TEX.glowWarm, cab57); lt.position.set(0, 2.3, 0);
  const rope57 = cyl(0.03, 0.03, 16, MAT.rope, 0, 10.8, 0, cab57, 6);
}
cab57.position.set(2.0, 0.15, 0.4);
// year sign post 1857
const signpost = new THREE.Group(); addS(signpost);
{
  cyl(0.06, 0.06, 2.8, MAT.darkIron, 0, 1.4, 0, signpost, 8);
  const b = makeBoard(1.3, 0.55, (g, w, h, st) => { g.fillStyle = "#1e2e4a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#f2e6c8"; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); signText(g, st || "1857", w / 2, h / 2 + 6, 190, "#f2e6c8", null); }, { frame: false, glow: 0.45, state: "1857", parent: signpost });
  b.position.set(0, 2.55, 0.04); signpost.userData.board = b;
}
signpost.position.set(5.3, 0.18, -7.6); signpost.rotation.y = -0.9;

// ---- skyline that rises after 1857
const towers = [];
{
  const spots = [[-24, -40, 18, 70], [26, -30, 16, 95], [-30, -75, 22, 130], [30, -85, 20, 160], [0, -110, 26, 190], [-55, -20, 18, 80], [55, -45, 18, 110], [-20, -140, 20, 140], [24, -150, 22, 120], [-60, -110, 22, 100], [62, -120, 22, 150], [-36, 10, 16, 60], [36, 4, 16, 75], [12, -70, 14, 105]];
  spots.forEach(([x, z, w, h], i) => {
    const g = new THREE.Group(); const tiles = T.office(i);
    const parts = [[w, h * 0.55], [w * 0.75, h * 0.28], [w * 0.5, h * 0.17]];
    let y = 0; const mats = [];
    for (const [pw, ph] of parts) {
      const map = tiles.map.clone(), emis = tiles.emis.clone(); map.needsUpdate = emis.needsUpdate = true;
      map.repeat.set(pw / 4, ph / 3.6); emis.repeat.set(pw / 4, ph / 3.6);
      const m = new THREE.MeshStandardMaterial({ map, roughness: 0.7, emissive: 0xffffff, emissiveMap: emis, emissiveIntensity: 0 }); mats.push(m);
      const b = mesh(new THREE.BoxGeometry(pw, ph, pw), m, false, false); b.position.y = y + ph / 2; g.add(b); y += ph;
    }
    if (i % 3 !== 1) { const sp = mesh(new THREE.ConeGeometry(w * 0.12, h * 0.18, 8), MAT.steel, false, false); sp.position.y = y + h * 0.09; g.add(sp); y += h * 0.18; }
    g.position.set(x, -y - 1, z); addS(g);
    towers.push({ g, mats, h: y, i });
  });
}

// ================================================================== EXHIBITION HALL (New York Crystal Palace) at the street end
const HZ0 = -36, HZ1 = -64, HX = 16, HWALL = 14;
const TC = V(0, 0, -52.2);           // the Otis tower
const GZ = -54.3, GY = 6.4;          // back gallery front edge + floor height
const hall = new THREE.Group(); scene.add(hall);
const hallDoors = new THREE.Group(); hall.add(hallDoors);   // closed once the camera is inside: interior shots never show the street
const addH = (o) => { hall.add(o); return o; };
{
  const glassM = MAT.glass;
  const wall = (w, h, x, y, z, ry = 0) => { const m = mesh(new THREE.BoxGeometry(w, h, 0.25), glassM, false, true); m.position.set(x, y, z); m.rotation.y = ry; addH(m); return m; };
  wall(12, HWALL, -10, HWALL / 2, HZ0); wall(12, HWALL, 10, HWALL / 2, HZ0); wall(8, 4, 0, HWALL - 2, HZ0);
  wall(2 * HX, HWALL, 0, HWALL / 2, HZ1);
  wall(HZ0 - HZ1, HWALL, -HX, HWALL / 2, (HZ0 + HZ1) / 2, Math.PI / 2); wall(HZ0 - HZ1, HWALL, HX, HWALL / 2, (HZ0 + HZ1) / 2, Math.PI / 2);
  const roofL = mesh(new THREE.BoxGeometry(2 * HX, 0.3, HZ0 - HZ1), glassM, false, false); roofL.position.set(0, HWALL, (HZ0 + HZ1) / 2); addH(roofL);
  const floor = mesh(new THREE.PlaneGeometry(2 * HX, HZ0 - HZ1), new THREE.MeshStandardMaterial({ map: TEX.planks, roughness: 0.75, color: 0xd8b890 }), false, true);
  floor.material.map = TEX.planks.clone(); floor.material.map.needsUpdate = true; floor.material.map.repeat.set(8, 7);
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.01, (HZ0 + HZ1) / 2); addH(floor);
  for (const s of [-1, 1]) {
    const d = mesh(new THREE.BoxGeometry(3.98, 10, 0.18), glassM, false, true); d.position.set(s * 2, 5, HZ0 + 0.05); hallDoors.add(d);
    for (let y = 0.1; y <= 10; y += 2.475) box(4, 0.14, 0.26, MAT.iron, s * 2, y, HZ0 + 0.05, hallDoors);
    for (const x of [0.07, 2, 3.93]) box(0.14, 10, 0.26, MAT.iron, s * 2 - 2 + x, 5, HZ0 + 0.05, hallDoors);
  }
  // door arch + name board
  const arch = mesh(new THREE.TorusGeometry(4, 0.25, 8, 24, Math.PI), MAT.iron); arch.position.set(0, 10, HZ0 + 0.2); addH(arch);
  const nb = makeBoard(9, 1.2, (g, w, h) => { g.fillStyle = "#1e2e4a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#e8d090"; g.lineWidth = 12; g.strokeRect(14, 14, w - 28, h - 28); signText(g, "NEW YORK CRYSTAL PALACE", w / 2, h / 2 + 6, 150, "#f6e6b0", null); }, { frame: false, glow: 0.5, parent: hall });
  nb.position.set(0, 12.6, HZ0 + 0.2);
  // corner towers + dome + flags
  for (const [x, z] of [[-HX, HZ0], [HX, HZ0], [-HX, HZ1], [HX, HZ1]]) { const t = mesh(new THREE.CylinderGeometry(1.4, 1.6, 20, 8), glassM, false, true); t.position.set(x, 10, z); addH(t); const c = mesh(new THREE.SphereGeometry(1.5, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), MAT.iron); c.position.set(x, 20, z); addH(c); }
  const dome = mesh(new THREE.SphereGeometry(10, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: T.glass, color: 0xffffff, roughness: 0.35, emissive: 0xffffff, emissiveMap: T.glass, emissiveIntensity: 0.45, side: THREE.DoubleSide }), false, false);
  dome.material.map = T.glass.clone(); dome.material.map.needsUpdate = true; dome.material.map.repeat.set(16, 4); dome.material.emissiveMap = dome.material.map;
  dome.position.set(0, HWALL, TC.z); addH(dome);
  const lantern = cyl(1.2, 1.4, 2.2, MAT.iron, 0, HWALL + 10.8, TC.z, hall, 12);
  for (const [x, z, c] of [[0, TC.z, "#c0392b"], [-HX, HZ0, "#2a5ab0"], [HX, HZ0, "#c0392b"], [-HX, HZ1, "#f0c040"], [HX, HZ1, "#2a8a4a"]]) {
    const top = x === 0 ? HWALL + 12 : 21.5; cyl(0.05, 0.05, 3, MAT.darkIron, x, top + 1.5, z, hall, 6);
    const fl = mesh(new THREE.PlaneGeometry(1.6, 0.9), M.std(new THREE.Color(c).getHex(), { side: THREE.DoubleSide })); fl.position.set(x + 0.8, top + 2.5, z); addH(fl);
  }
  // interior columns (dome ring + aisles)
  const colM = MAT.iron;
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8; const x = Math.cos(a) * 9.2, z = TC.z + Math.sin(a) * 9.2; cyl(0.2, 0.24, HWALL, colM, x, HWALL / 2, z, hall, 12); box(0.6, 0.35, 0.6, colM, x, HWALL - 0.2, z, hall); }
  for (const x of [-12.5, 12.5]) for (const z of [-39, -45, -51, -57, -62]) { cyl(0.18, 0.22, HWALL, colM, x, HWALL / 2, z, hall, 10); }
  const ring = mesh(new THREE.TorusGeometry(9.3, 0.22, 8, 48), colM); ring.rotation.x = Math.PI / 2; ring.position.set(0, HWALL, TC.z); addH(ring);
  // back gallery + railing + banner
  const slab = box(24, 0.4, 9.4, M.std(0xd9cdb2), 0, GY - 0.2, GZ - 4.7, hall);
  const fascia = box(24, 1.0, 0.12, M.std(0x7a2a2a), 0, GY - 0.6, GZ + 0.02, hall);
  for (let x = -11.8; x <= 11.8; x += 0.8) cyl(0.025, 0.025, 1.0, MAT.iron, x, GY + 0.5, GZ - 0.05, hall, 6);
  box(24, 0.07, 0.09, MAT.iron, 0, GY + 1.0, GZ - 0.05, hall);
  for (const x of [-11, 11]) cyl(0.2, 0.22, GY, colM, x, GY / 2, GZ - 0.2, hall, 10);
  const hb = makeBoard(10, 1.3, (g, w, h) => { g.fillStyle = "#7a2a2a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#e8d090"; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20); signText(g, "EXHIBITION OF THE INDUSTRY OF ALL NATIONS", w / 2, h / 2 + 4, 82, "#f6e6b0", null); }, { frame: false, glow: 0.35, parent: hall });
  hb.position.set(-6.0, GY - 0.95, GZ + 0.12); hb.scale.setScalar(0.62);
  const hb2 = hb.clone(); hb2.position.x = 6.0; addH(hb2);
  // hanging banners
  const BAN = [["#c0392b", "#ffffff"], ["#2a5ab0", "#f0c040"], ["#2a8a4a", "#ffffff"], ["#f0c040", "#c0392b"], ["#5a2a8a", "#ffffff"], ["#ffffff", "#2a5ab0"]];
  BAN.forEach(([a, b], i) => {
    const tex = canvasTex(128, 512, (g, w, h) => { const n = 5; for (let k = 0; k < n; k++) { g.fillStyle = k % 2 ? b : a; g.fillRect(0, (k * h) / n, w, h / n); } g.fillStyle = a; g.beginPath(); g.moveTo(0, h); g.lineTo(w / 2, h - 60); g.lineTo(w, h); g.fill(); });
    for (const s of [-1, 1]) { const bn = mesh(new THREE.PlaneGeometry(1.1, 4.4), new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.9 }), false, false); bn.position.set(s * (5 + i * 1.6), HWALL - 2.6, -40 - i * 3.6 * (i % 2 ? 1 : 0.6)); bn.rotation.y = s * 0.3; addH(bn); }
  });
  // exhibits along the sides
  const tableM = M.std(0x8a2a3a, { roughness: 0.9 });
  for (const [x, z, kind] of [[-10.5, -41, "gear"], [10.5, -42, "globe"], [-10.5, -47, "statue"], [10.5, -48, "engine"], [-10.5, -58, "gear"], [10.5, -58, "statue"]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); addH(g);
    box(2.2, 0.9, 1.4, tableM, 0, 0.45, 0, g);
    if (kind === "gear") { const gear = mesh(new THREE.TorusGeometry(0.55, 0.12, 6, 18), MAT.brass); gear.position.y = 1.6; g.add(gear); for (let k = 0; k < 10; k++) { const tth = box(0.16, 0.16, 0.12, MAT.brass, Math.cos(k * 0.628) * 0.68, 1.6 + Math.sin(k * 0.628) * 0.68, 0, g); tth.rotation.z = k * 0.628; } }
    if (kind === "globe") { const gl = mesh(new THREE.SphereGeometry(0.5, 24, 16), M.std(0x3a7ab0)); gl.position.y = 1.55; g.add(gl); cyl(0.04, 0.06, 0.4, MAT.brass, 0, 1.05, 0, g); }
    if (kind === "statue") { cyl(0.35, 0.4, 1.0, MAT.white, 0, 1.4, 0, g, 12); const s = mesh(new THREE.CapsuleGeometry(0.22, 0.6, 6, 12), MAT.white); s.position.y = 2.3; g.add(s); const hd = mesh(new THREE.SphereGeometry(0.18, 16, 12), MAT.white); hd.position.y = 2.85; g.add(hd); }
    if (kind === "engine") { cyl(0.25, 0.25, 0.9, MAT.darkIron, -0.4, 1.35, 0, g); const fw = mesh(new THREE.TorusGeometry(0.5, 0.06, 8, 24), MAT.darkIron); fw.position.set(0.45, 1.5, 0); g.add(fw); box(0.9, 0.08, 0.08, MAT.brass, 0.05, 1.5, 0, g); }
  }
  // potted palms
  const leafM = M.std(0x3f8a2e, { side: THREE.DoubleSide });
  for (const [x, z] of [[-7.5, -39], [7.5, -39], [-12, -53], [12, -53]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); addH(g); cyl(0.5, 0.38, 0.7, M.std(0x8a4a2a), 0, 0.35, 0, g, 12); cyl(0.07, 0.1, 2.2, MAT.darkWood, 0, 1.8, 0, g, 6);
    for (let k = 0; k < 7; k++) { const lf = mesh(new THREE.PlaneGeometry(0.4, 1.6), leafM, false, false); lf.position.set(Math.cos(k) * 0.5, 2.7, Math.sin(k) * 0.5); lf.rotation.set(-1.0, k * 0.9, 0, "YXZ"); g.add(lf); }
  }
  // light beams through the glass roof
  const beamTex = canvasTex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "rgba(255,240,200,0.0)"); gr.addColorStop(0.2, "rgba(255,240,200,0.5)"); gr.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  for (const [x, z, r] of [[-4, -45, 0.35], [5, -48, 0.3], [-2, -58, 0.32], [7, -40, 0.28]]) { const b = mesh(new THREE.PlaneGeometry(2.2, 18), new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: 0.32, fog: false }), false, false); b.position.set(x, 7, z); b.rotation.set(0, 0.6, r); addH(b); }
}
// Latting Observatory (wooden tower beside the palace) visible from the street
{
  const g = new THREE.Group(); g.position.set(30, 0, -48); scene.add(g); street.add(g);
  const m = mesh(new THREE.CylinderGeometry(1.6, 5, 70, 8, 6, true), new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xb08050, side: THREE.DoubleSide, roughness: 0.8 }), false, false); m.position.y = 35; g.add(m);
  for (let y = 10; y < 70; y += 12) { const r = mesh(new THREE.CylinderGeometry(5 - (y / 70) * 3.4 + 0.4, 5 - (y / 70) * 3.4 + 0.4, 0.4, 8), MAT.darkWood, false, false); r.position.y = y; g.add(r); }
}

// ---- the Otis tower: two toothed rails, platform with frame, wagon spring, pawls, pulley, rope
const RAIL_X = 1.15, RAIL_H = 12, PULLEY_Y = 12.3, FRAME_H = 3.35;
function buildTower(parent, style = "real") {
  const bp = style === "blue";
  const railM = bp ? M.std(0x7fb8ff, { emissive: 0x1a4a8a, emissiveIntensity: 0.6, roughness: 0.6 }) : MAT.darkWood;
  const toothM = bp ? M.std(0xffffff, { emissive: 0x6ab0ff, emissiveIntensity: 0.5 }) : MAT.darkIron;
  const g = new THREE.Group(); parent.add(g);
  const H = bp ? 7 : RAIL_H;
  for (const s of [-1, 1]) {
    const r = box(0.18, H, 0.24, railM, s * (RAIL_X + 0.09), H / 2, 0, g); if (!bp) withOutline(r, 0.01);
    const n = Math.floor((H - 0.6) / 0.2);
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.09, 0.16), toothM, n); im.castShadow = true;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 4)); const mx = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { mx.compose(V(s * (RAIL_X - 0.0), 0.5 + i * 0.2, 0), q, V(1, 1, 1)); im.setMatrixAt(i, mx); }
    g.add(im);
  }
  if (!bp) {
    box(2 * RAIL_X + 0.6, 0.35, 0.35, MAT.darkWood, 0, RAIL_H + 0.1, 0, g);
    box(2.8, 0.3, 2.4, MAT.darkWood, 0, 0.15, 0, g);
    const sign = makeBoard(2.6, 0.55, (c, w, h) => { c.fillStyle = "#1e2e4a"; c.fillRect(0, 0, w, h); c.strokeStyle = "#e8d090"; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16); signText(c, "OTIS SAFETY HOIST", w / 2, h / 2 + 4, 120, "#f6e6b0", null); }, { frame: false, glow: 0.5, parent: g });
    sign.position.set(0, RAIL_H + 0.65, 0.15);
    for (const s of [-1, 1]) { const br = box(0.12, 4, 0.12, MAT.darkWood, s * 2.0, 1.9, -0.9, g); br.rotation.z = s * 0.25; }
  }
  // pulley
  const pulley = mesh(new THREE.TorusGeometry(0.35, 0.07, 8, 24), MAT.darkIron); pulley.rotation.y = Math.PI / 2; pulley.position.set(0, PULLEY_Y, -0.35); if (!bp) g.add(pulley);
  // platform
  const plat = new THREE.Group(); g.add(plat);
  const floorM = bp ? M.std(0x9fcfff, { emissive: 0x2a5a9a, emissiveIntensity: 0.5 }) : MAT.planks;
  box(2.0, 0.14, 1.6, floorM, 0, -0.07, 0, plat);
  const frameM = bp ? railM : MAT.wood;
  for (const s of [-1, 1]) { const up = box(0.12, FRAME_H, 0.14, frameM, s * 0.98, FRAME_H / 2, 0, plat); if (!bp) withOutline(up, 0.008); }
  const cross = box(2.08, 0.16, 0.18, frameM, 0, FRAME_H, 0, plat);
  if (!bp) { const c1 = mesh(new THREE.BoxGeometry(0.62, 0.62, 0.62), MAT.wood); withOutline(c1, 0.01); c1.position.set(-0.62, 0.31, 0.38); plat.add(c1); const br = cyl(0.26, 0.26, 0.7, M.std(0x8a5a30), 0.66, 0.35, 0.42, plat, 14); withOutline(br, 0.01); }
  // wagon spring: 3 leaves of short segments along an arc
  const springM = bp ? M.std(0xffe070, { emissive: 0xffb020, emissiveIntensity: 0.0 }) : MAT.steel;
  const leaves = [];
  for (let l = 0; l < 3; l++) { const segs = []; for (let i = 0; i < 14; i++) { const m = mesh(new THREE.BoxGeometry(1, 0.035, 0.12 - l * 0.015), springM); plat.add(m); segs.push(m); } leaves.push({ segs, half: 0.92 - l * 0.22 }); }
  // pawls (hooks) at the spring ends, hinged near the rails
  const pawlM = bp ? M.std(0xff8a3a, { emissive: 0xff5a10, emissiveIntensity: 0.0 }) : MAT.darkIron;
  const pawls = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.9, FRAME_H + 0.05, 0); plat.add(p); const bar = box(0.3, 0.07, 0.1, pawlM, s * 0.13, 0, 0, p); const tip = box(0.08, 0.14, 0.1, pawlM, s * 0.27, -0.05, 0, p); p.userData.s = s; return p; });
  const hitch = cyl(0.05, 0.05, 0.14, MAT.darkIron, 0, FRAME_H + 0.2, 0, plat, 8);
  const T_ = { g, plat, leaves, pawls, hitch, springM, pawlM };
  // bow: 0 = held flat by the rope, 1 = sprung open (arched); engage 0..1 swings the hooks into the teeth
  T_.setSpring = (bow, engage) => {
    for (const { segs, half } of leaves) {
      const n = segs.length; const rise = 0.04 + bow * 0.36; const yb = FRAME_H + 0.12 + leaves.indexOf(leaves.find((x) => x.segs === segs)) * -0.04;
      for (let i = 0; i < n; i++) {
        const x0 = -half + (2 * half * i) / n, x1 = -half + (2 * half * (i + 1)) / n;
        const y = (x) => yb + rise * (1 - (x / half) ** 2) * (bow > 0 ? 1 : 1);
        const a = V(x0, y(x0), 0), b = V(x1, y(x1), 0); const d = b.clone().sub(a);
        segs[i].position.copy(a).addScaledVector(d, 0.5); segs[i].scale.set(d.length(), 1, 1); segs[i].rotation.set(0, 0, Math.atan2(d.y, d.x));
      }
    }
    hitch.position.y = FRAME_H + 0.2 + 0.04 + bow * 0.36;
    for (const p of pawls) p.rotation.z = p.userData.s * lerp(0.9, -0.28, engage);
  };
  T_.setSpring(0, 0);
  return T_;
}
const tower = buildTower(hall); tower.g.position.copy(TC);
const towerRope = makeRope(16); hall.add(towerRope);
const CLEAT_X = -1.45;
const cleat = box(0.12, 0.3, 0.12, MAT.darkIron, CLEAT_X, GY + 0.85, GZ - 0.05, hall);
const sparks = makePuffs(22, TEX.glowWarm, 0xffc060, THREE.AdditiveBlending);
const bgCrowd = [];
{ // cheap far crowd for depth
  for (let i = 0; i < 26; i++) {
    let a = -1.25 + (i / 25) * 2.5 + RR(-0.04, 0.04); const r = RR(8.4, 10.8); if (Math.abs(a - 0.45) < 0.12) a += 0.24; if (Math.abs(a + 0.3) < 0.12) a -= 0.24;
    const g = new THREE.Group(); g.position.set(TC.x + Math.sin(a) * r, 0, TC.z + Math.cos(a) * r); g.rotation.y = a + Math.PI; addH(g);
    const col = [0x4a3a2a, 0x2a3a5a, 0x7a3a3a, 0x3a5a3a, 0x8a7ab8, 0xc77d9a, 0x5a5a5a][i % 7];
    const b = mesh(new THREE.CapsuleGeometry(0.2, 0.5, 6, 10), M.std(col)); b.position.y = 1.15; g.add(b);
    const h = mesh(new THREE.SphereGeometry(0.3, 16, 12), M.std(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.1 })); h.position.y = 1.85; withOutline(h, 0.012); g.add(h);
    if (i % 3 !== 2) { const hat = cyl(0.16, 0.17, 0.32, M.std(0x1a1a1a), 0, 2.25, 0, g, 12); cyl(0.27, 0.27, 0.025, M.std(0x1a1a1a), 0, 2.1, 0, g, 16); }
    for (const s of [-1, 1]) { const lg = cyl(0.03, 0.03, 0.9, M.black, s * 0.09, 0.45, 0, g, 6); }
    bgCrowd.push({ g, ph: RR(0, 6) });
  }
}
// crowd placement (semicircle in front of the tower)
const CROWD_POS = [];
{
  const rows = [[3.6, [-0.85, -0.55, -0.05, 0.22, 0.75]], [5.0, [-1.0, -0.68, -0.08, 0.18, 0.72, 1.0]], [6.4, [-0.82, 0.08, 0.92]]];
  for (const [r, angs] of rows) for (const a of angs) CROWD_POS.push({ p: V(TC.x + Math.sin(a) * r + RR(-0.1, 0.1), 0, TC.z + Math.cos(a) * r + RR(-0.1, 0.1)), ry: a + Math.PI + RR(-0.12, 0.12) });
}
const LADY_I = 3; // crowd member for the "Wait, he's cutting it?!" close-up (front row, right of centre)

// ================================================================== BLUEPRINT (x-ray of the safety catch)
const BP = V(-220, 0, 0);
const blue = new THREE.Group(); blue.position.copy(BP); scene.add(blue);
{
  const fl = mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ map: T.grid, roughness: 0.9, emissive: 0xffffff, emissiveMap: T.grid, emissiveIntensity: 0.35 }), false, true); fl.rotation.x = -Math.PI / 2; blue.add(fl);
  const back = makeBoard(16, 9, (g, w, h) => {
    g.fillStyle = "#123a66"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(200,230,255,0.35)"; g.lineWidth = 2;
    for (let i = 0; i < w; i += 40) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } for (let i = 0; i < h; i += 40) { g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); }
    g.strokeStyle = "rgba(230,245,255,0.7)"; g.lineWidth = 5;
    const gear = (x, y, r) => { g.beginPath(); for (let k = 0; k <= 48; k++) { const a = (k / 48) * Math.PI * 2; const rr = r + (k % 4 < 2 ? 18 : 0); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.stroke(); g.beginPath(); g.arc(x, y, r * 0.3, 0, 7); g.stroke(); };
    gear(260, 300, 140); gear(470, 420, 80); gear(w - 300, h - 320, 160);
    g.beginPath(); g.moveTo(120, h - 140); g.lineTo(w - 120, h - 140); g.stroke(); for (const x of [120, w - 120]) { g.beginPath(); g.moveTo(x, h - 170); g.lineTo(x, h - 110); g.stroke(); }
    signText(g, "SAFETY HOIST  -  PLAN", w / 2, 110, 110, "rgba(230,245,255,0.85)", null, "600");
  }, { frame: false, glow: 0.6, res: 2, parent: blue });
  back.position.set(0, 5.5, -16);
}
const btower = buildTower(blue, "blue");
const bRope = makeRope(14, 0.035, M.std(0xe8c890, { emissive: 0xffb050, emissiveIntensity: 0 })); // world space
function bpLabel(text, wid = 1.6) {
  const b = makeBoard(wid, 0.42, (g, w, h) => { g.clearRect(0, 0, w, h); signText(g, text, w / 2, h / 2 - 6, 150, "#ffffff", "#0b2a50", "700", 0.14); g.fillStyle = "#ffe070"; g.fillRect(w * 0.08, h - 26, w * 0.84, 12); }, { frame: false, transparent: true, glow: 1.0, parent: blue });
  b.children[0].material.depthTest = false; b.children[0].renderOrder = 5; b.visible = false; return b;
}
const LBL = { spring: bpLabel("SPRING"), rope: bpLabel("ROPE PULLS UP", 2.6), hooks: bpLabel("HOOKS"), teeth: bpLabel("TEETH") };
const LBL_S = 0.7;
const arrowUp = new THREE.Group(); blue.add(arrowUp);
{ const am = new THREE.MeshBasicMaterial({ color: 0xffe070, fog: false }); const sh = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 8), am); sh.position.y = 0.35; arrowUp.add(sh); const hd = mesh(new THREE.ConeGeometry(0.14, 0.28, 12), am); hd.position.y = 0.84; arrowUp.add(hd); }
const bpSparks = makePuffs(18, TEX.glowWarm, 0xffd080, THREE.AdditiveBlending);

// ================================================================== MODERN LOBBY + SHAFT
const LB = V(220, 0, 0);
const lobby = new THREE.Group(); lobby.position.copy(LB); scene.add(lobby);
const addL = (o) => { lobby.add(o); return o; };
const WALLZ = -3.0, SHZ = -4.6, SH_TOP = 40;
const doorL = new THREE.Group(), doorR = new THREE.Group();
const portrait = new THREE.Group();
let indicator;
{
  const fl = mesh(new THREE.PlaneGeometry(14, 12), new THREE.MeshStandardMaterial({ map: T.marble, roughness: 0.28, metalness: 0.1 }), false, true); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0, 2.5); addL(fl);
  const ceil = mesh(new THREE.PlaneGeometry(14, 12), M.std(0xf4ead4), false, false); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4.6, 2.5); addL(ceil);
  const wallM = new THREE.MeshStandardMaterial({ map: T.wallpanel, roughness: 0.7 });
  const wm = T.wallpanel.clone(); wm.needsUpdate = true; wm.repeat.set(3, 1); const wallM2 = new THREE.MeshStandardMaterial({ map: wm, roughness: 0.7 });
  const seg = (x0, x1, y0, y1) => { const m = mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.2), wallM2, false, true); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, WALLZ - 0.1); addL(m); };
  seg(-7, -0.75, 0, 4.6); seg(0.75, 7, 0, 4.6); const top = mesh(new THREE.BoxGeometry(1.5, 2.2, 0.2), M.std(0xefe2c6), false, true); top.position.set(0, 3.5, WALLZ - 0.1); addL(top);
  for (const s of [-1, 1]) { const sw = mesh(new THREE.BoxGeometry(0.2, 4.6, 12), wallM, false, true); sw.position.set(s * 7, 2.3, 2.5); addL(sw); }
  // brass door frame
  for (const s of [-1, 1]) box(0.14, 2.5, 0.12, MAT.brass, s * 0.76, 1.25, WALLZ + 0.04, lobby);
  box(1.66, 0.16, 0.12, MAT.brass, 0, 2.48, WALLZ + 0.04, lobby);
  // sliding doors
  const dm = new THREE.MeshStandardMaterial({ map: T.steel, roughness: 0.35, metalness: 0.75 });
  for (const [d, s] of [[doorL, -1], [doorR, 1]]) { const p = mesh(new THREE.BoxGeometry(0.7, 2.4, 0.05), dm); p.position.set(s * 0.35, 1.2, 0); d.add(p); const ln = box(0.02, 2.4, 0.06, M.std(0x3a3a3a), -s * 0.0, 1.2, 0, d); d.position.set(0, 0, WALLZ - 0.24); addL(d); }
  // floor indicator dial
  indicator = makeBoard(1.1, 0.55, (g, w, h, n) => {
    g.fillStyle = "#2a2018"; g.fillRect(0, 0, w, h); g.strokeStyle = "#d4a93c"; g.lineWidth = 14; g.beginPath(); g.arc(w / 2, h - 20, h - 50, Math.PI, 0); g.stroke();
    for (let k = 0; k <= 10; k++) { const a = Math.PI + (k / 10) * Math.PI; g.fillStyle = "#f0d890"; g.beginPath(); g.arc(w / 2 + Math.cos(a) * (h - 80), h - 20 + Math.sin(a) * (h - 80), 7, 0, 7); g.fill(); }
    const a = Math.PI + clamp(n ?? 0) * Math.PI; g.strokeStyle = "#ff5a3a"; g.lineWidth = 10; g.beginPath(); g.moveTo(w / 2, h - 20); g.lineTo(w / 2 + Math.cos(a) * (h - 70), h - 20 + Math.sin(a) * (h - 70)); g.stroke();
  }, { frameMat: MAT.brass, glow: 0.5, state: 0, parent: lobby });
  indicator.position.set(0, 2.95, WALLZ + 0.02);
  // call buttons
  const pan = box(0.2, 0.36, 0.04, MAT.brass, 1.05, 1.2, WALLZ + 0.02, lobby); for (const y of [1.28, 1.12]) { const b = mesh(new THREE.SphereGeometry(0.035, 12, 8), M.std(0xfff0c0, { emissive: 0xffc040, emissiveIntensity: 0.7 })); b.position.set(1.05, y, WALLZ + 0.05); addL(b); }
  // sconces
  for (const x of [-2.2, 4.0]) { const sc = mesh(new THREE.ConeGeometry(0.16, 0.3, 12, 1, true), M.std(0xfff0d0, { emissive: 0xffd8a0, emissiveIntensity: 1.2, side: THREE.DoubleSide })); sc.rotation.x = Math.PI; sc.position.set(x, 2.6, WALLZ + 0.15); addL(sc); const gl = glowSprite(0xffd8a0, 1.4, TEX.glowWarm, lobby); gl.position.set(x, 2.7, WALLZ + 0.3); gl.material.opacity = 0.5; }
  // plant + bench
  const pg = new THREE.Group(); pg.position.set(-2.4, 0, -2.3); addL(pg); cyl(0.32, 0.25, 0.6, M.std(0x2a2a2a, { metalness: 0.4, roughness: 0.4 }), 0, 0.3, 0, pg, 16);
  for (let k = 0; k < 9; k++) { const lf = mesh(new THREE.PlaneGeometry(0.3, 1.1), M.std(0x3f8a3e, { side: THREE.DoubleSide }), false, false); lf.position.set(Math.cos(k * 0.7) * 0.18, 1.1, Math.sin(k * 0.7) * 0.18); lf.rotation.set(-0.5, k * 0.7, 0, "YXZ"); pg.add(lf); }
  const bench = new THREE.Group(); bench.position.set(-4.6, 0, -2.2); addL(bench); box(1.8, 0.1, 0.55, MAT.darkWood, 0, 0.48, 0, bench); for (const s of [-1, 1]) box(0.08, 0.48, 0.5, MAT.brass, s * 0.8, 0.24, 0, bench);
  // portrait of Otis (gold frame), drawn as a painting
  portrait.position.set(2.75, 1.85, WALLZ + 0.02); addL(portrait);
}
function drawPainting(g, w, h, st) {
  const gr = g.createRadialGradient(w / 2, h * 0.4, 40, w / 2, h / 2, h * 0.75); gr.addColorStop(0, "#5a6a4a"); gr.addColorStop(1, "#1e2418"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 500, ["#4a5a3a", "#2a3020", "#6a7a5a"], 3, 12, 0.25);
  // coat + shoulders
  g.fillStyle = "#6a4428"; g.beginPath(); g.ellipse(w / 2, h * 0.98, w * 0.42, h * 0.32, 0, Math.PI, 0); g.fill(); g.strokeStyle = "#151515"; g.lineWidth = 8; g.stroke();
  g.fillStyle = "#fff"; g.beginPath(); g.moveTo(w / 2 - 40, h * 0.68); g.lineTo(w / 2, h * 0.82); g.lineTo(w / 2 + 40, h * 0.68); g.fill(); g.fillStyle = "#151515"; g.beginPath(); g.ellipse(w / 2, h * 0.69, 24, 11, 0, 0, 7); g.fill();
  // axe on the shoulder
  g.strokeStyle = "#a0703a"; g.lineWidth = 16; g.beginPath(); g.moveTo(w * 0.78, h * 0.95); g.lineTo(w * 0.86, h * 0.42); g.stroke();
  g.fillStyle = "#9aa4ae"; g.strokeStyle = "#151515"; g.lineWidth = 6; g.beginPath(); g.moveTo(w * 0.84, h * 0.4); g.lineTo(w * 0.97, h * 0.36); g.lineTo(w * 0.96, h * 0.5); g.lineTo(w * 0.86, h * 0.47); g.closePath(); g.fill(); g.stroke();
  // cut rope
  g.strokeStyle = "#c9a66b"; g.lineWidth = 14; g.beginPath(); g.moveTo(w * 0.14, 0); g.quadraticCurveTo(w * 0.2, h * 0.25, w * 0.13, h * 0.38); g.stroke();
  g.lineWidth = 4; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(w * 0.13, h * 0.38); g.lineTo(w * 0.13 + k * 8, h * 0.42); g.stroke(); }
  // head
  const hx = w / 2, hy = h * 0.43, hr = w * 0.23;
  g.fillStyle = "#ffffff"; g.strokeStyle = "#151515"; g.lineWidth = 8; g.beginPath(); g.arc(hx, hy, hr, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#5a3a22"; g.beginPath(); g.arc(hx, hy, hr - 4, 0.15 * Math.PI, 0.85 * Math.PI); g.lineTo(hx - hr * 0.6, hy + hr * 0.45); g.quadraticCurveTo(hx, hy + hr * 0.62, hx + hr * 0.6, hy + hr * 0.45); g.closePath(); g.fill();
  g.fillStyle = "#151515";
  const wink = st === "wink";
  for (const s of [-1, 1]) { const x = hx + s * hr * 0.36, y = hy - hr * 0.1; if (wink && s === 1) { g.lineWidth = 7; g.beginPath(); g.moveTo(x - 14, y); g.quadraticCurveTo(x, y + 9, x + 14, y); g.stroke(); } else { g.beginPath(); g.ellipse(x, y, 11, 14, 0, 0, 7); g.fill(); } g.lineWidth = 7; g.beginPath(); g.moveTo(x - 18, y - 30 - (wink && s === -1 ? 8 : 0)); g.lineTo(x + 18, y - 34 - (wink && s === -1 ? 8 : 0)); g.stroke(); }
  g.lineWidth = 7; g.beginPath(); g.moveTo(hx - 26, hy + hr * 0.22); g.quadraticCurveTo(hx + 4, hy + hr * 0.4, hx + 30, hy + hr * 0.16); g.stroke();
  // top hat
  g.fillStyle = "#1c1a1a"; g.fillRect(hx - hr * 0.62, hy - hr * 2.05, hr * 1.24, hr * 1.2); g.fillRect(hx - hr * 1.0, hy - hr * 0.92, hr * 2.0, hr * 0.14); g.fillStyle = "#6a2a20"; g.fillRect(hx - hr * 0.62, hy - hr * 1.1, hr * 1.24, hr * 0.18);
  // plaque
  g.fillStyle = "#c9a14a"; g.fillRect(w * 0.22, h - 62, w * 0.56, 46); signText(g, "E. G. OTIS  1854", w / 2, h - 38, 30, "#2a1a08", null);
}
const painting = makeBoard(1.0, 1.3, drawPainting, { frameMat: MAT.gold, glow: 0.18, state: "normal", parent: portrait });
painting.children[0].scale.set(1.12, 1.1, 1);
// shaft (behind the wall), cab, cables, counterweight, safety brake
const shaft = new THREE.Group(); addL(shaft);
let shaftFront;
const shSparks = makePuffs(20, TEX.glowWarm, 0xffc060, THREE.AdditiveBlending);
{
  const cm = new THREE.MeshStandardMaterial({ map: T.concrete, roughness: 0.95 });
  const wl = (w, h, d, x, y, z) => { const m = mesh(new THREE.BoxGeometry(w, h, d), cm, false, true); m.position.set(x, y, z); shaft.add(m); return m; };
  wl(3.2, SH_TOP + 2, 0.2, 0, SH_TOP / 2 - 1, SHZ - 1.6); wl(0.2, SH_TOP + 2, 3.4, -1.6, SH_TOP / 2 - 1, SHZ); wl(0.2, SH_TOP + 2, 3.4, 1.6, SH_TOP / 2 - 1, SHZ);
  shaftFront = wl(3.2, SH_TOP - 4.4, 0.2, 0, 4.6 + (SH_TOP - 4.6) / 2, WALLZ - 0.3);
  for (const s of [-1, 1]) { const r = box(0.08, SH_TOP + 2, 0.14, MAT.steel, s * 1.3, SH_TOP / 2 - 1, SHZ, shaft); for (let y = 2; y < SH_TOP; y += 3) box(0.3, 0.08, 0.12, MAT.darkIron, s * 1.45, y, SHZ, shaft); }
  for (let f = 1; f <= 9; f++) { const nb = makeBoard(0.6, 0.45, (g, w, h) => { g.fillStyle = "#77736c"; g.fillRect(0, 0, w, h); signText(g, String(f + 1), w / 2, h / 2 + 4, 170, "#f2d04a", "#3a3020", "700", 0.06); }, { frame: false, glow: 0.4, parent: shaft }); nb.position.set(-0.9, f * 4 + 1.6, SHZ - 1.48); }
  for (let y = 3; y < SH_TOP; y += 6) { const bl = glowSprite(0xfff0c0, 0.9, TEX.glowWarm, shaft); bl.position.set(0.9, y, SHZ - 1.4); bl.material.opacity = 0.55; const bm = mesh(new THREE.SphereGeometry(0.05, 8, 6), M.std(0xffffff, { emissive: 0xfff0c0, emissiveIntensity: 2 })); bm.position.set(0.9, y, SHZ - 1.45); shaft.add(bm); }
  const sheave = mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.4, 24), MAT.darkIron); sheave.rotation.z = Math.PI / 2; sheave.position.set(0, SH_TOP - 0.5, SHZ - 0.3); shaft.add(sheave);
  box(1.2, 0.9, 1.0, M.std(0x3a6a8a, { roughness: 0.5 }), -0.9, SH_TOP - 0.3, SHZ - 0.6, shaft);
}
const cab = new THREE.Group(); shaft.add(cab);
const brakes = [];
let cabLight;
{
  const wood = new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xb07a4a, roughness: 0.5 });
  box(2.0, 0.12, 1.9, M.std(0x3a3a3a), 0, 0.06, 0, cab);
  box(2.0, 2.5, 0.08, M.std(0xcfd6dc, { metalness: 0.7, roughness: 0.15 }), 0, 1.3, -0.92, cab);
  for (const s of [-1, 1]) box(0.08, 2.5, 1.9, wood, s * 0.98, 1.3, 0, cab);
  box(2.0, 0.1, 1.9, M.std(0xf2ead8), 0, 2.58, 0, cab);
  for (const s of [-1, 1]) cyl(0.025, 0.025, 1.5, MAT.brass, s * 0.9, 0.95, 0, cab, 8).rotation.x = Math.PI / 2;
  const lp = mesh(new THREE.PlaneGeometry(1.2, 0.5), M.std(0xffffff, { emissive: 0xfff2d8, emissiveIntensity: 1.6 })); lp.rotation.x = Math.PI / 2; lp.position.set(0, 2.52, 0); cab.add(lp);
  cabLight = glowSprite(0xfff0d0, 2.4, TEX.glowWhite, cab); cabLight.position.set(0, 2.0, 0.3); cabLight.material.opacity = 0.35;
  // frame + crosshead + hitch
  box(2.4, 0.22, 0.25, MAT.darkIron, 0, 2.85, 0, cab); for (const s of [-1, 1]) box(0.12, 3.0, 0.2, MAT.darkIron, s * 1.12, 1.4, 0, cab);
  box(2.4, 0.2, 0.25, MAT.darkIron, 0, -0.08, 0, cab);
  // safety brakes (gear blocks gripping the rails)
  const bm = M.std(0xd63b2f, { emissive: 0xff3a10, emissiveIntensity: 0, roughness: 0.4 });
  for (const s of [-1, 1]) { const b = new THREE.Group(); b.position.set(s * 1.22, 0.05, 0); cab.add(b); box(0.22, 0.34, 0.34, bm, 0, 0, 0, b); const y1 = box(0.23, 0.06, 0.35, M.std(0xf2c40a), 0, 0.1, 0, b); const y2 = box(0.23, 0.06, 0.35, M.std(0xf2c40a), 0, -0.1, 0, b); brakes.push({ g: b, m: bm }); }
}
const cables = [];
for (let i = 0; i < 6; i++) { const c = cyl(0.02, 0.02, 1, MAT.steel, -0.25 + i * 0.1, 0, SHZ, shaft, 6); cables.push(c); }
const cw = box(0.6, 2.2, 0.3, M.std(0x5a5e66, { metalness: 0.6 }), 0.95, 10, SHZ - 1.2, shaft);
const cwCables = []; for (let i = 0; i < 3; i++) cwCables.push(cyl(0.018, 0.018, 1, MAT.steel, 0.85 + i * 0.1, 0, SHZ - 1.2, shaft, 6));
const brakeSign = makeBoard(1.4, 0.4, (g, w, h) => { g.fillStyle = "#f2c40a"; g.fillRect(0, 0, w, h); for (let x = -h; x < w; x += 60) { g.fillStyle = "#1a1a1a"; g.beginPath(); g.moveTo(x, h); g.lineTo(x + 30, h); g.lineTo(x + 30 + h, 0); g.lineTo(x + h, 0); g.fill(); } g.fillStyle = "#f2c40a"; g.fillRect(30, 30, w - 60, h - 60); signText(g, "SAFETY BRAKE", w / 2, h / 2 + 3, 120, "#1a1a1a", null); }, { frame: false, glow: 0.4, parent: shaft });
function setCab(y) {
  cab.position.set(0, y, SHZ);
  for (const c of cables) { const top = SH_TOP - 0.5, bot = y + 2.9; c.position.y = (top + bot) / 2; c.scale.y = Math.max(0.01, top - bot); }
  const cwy = clamp(SH_TOP - 8 - y * 0.9, 1.2, SH_TOP - 4); cw.position.y = cwy;
  for (const c of cwCables) { const top = SH_TOP - 0.5, bot = cwy + 1.1; c.position.y = (top + bot) / 2; c.scale.y = top - bot; }
}

// ================================================================== moods
Object.assign(MOODS, {
  lobby: { top: 0x6a5a48, bot: 0xd8b890, sun: 0xffe2c0, sunI: 1.5, sunDir: [3, 9, 10], hemiS: 0xfff0dc, hemiG: 0x6a5040, hemiI: 1.25, fog: 0x4a3a2a, fogN: 40, fogF: 120, exp: 1.05, sunSky: [0, 1, 0], stars: 0 },
  shaft: { top: 0x22252a, bot: 0x3a3c40, sun: 0xffe8c8, sunI: 1.6, sunDir: [0.5, 12, 3], hemiS: 0xe0e6f0, hemiG: 0x6a6258, hemiI: 1.7, fog: 0x2a2c30, fogN: 18, fogF: 70, exp: 1.3, sunSky: [0, 1, 0], stars: 0 },
  morning57: { top: 0x7aaad0, bot: 0xf3d8ac, sun: 0xffe6bc, sunI: 2.6, sunDir: [-14, 15, 5], hemiS: 0xd6e6f6, hemiG: 0x7a6a50, hemiI: 1.1, fog: 0xe6d6b8, fogN: 40, fogF: 170, exp: 1.0, sunSky: [-0.5, 0.3, 1], stars: 0 },
  morning: { top: 0x7aaad0, bot: 0xf3d8ac, sun: 0xffe6bc, sunI: 2.6, sunDir: [9, 16, 12], hemiS: 0xd6e6f6, hemiG: 0x7a6a50, hemiI: 1.0, fog: 0xe6d6b8, fogN: 40, fogF: 170, exp: 1.0, sunSky: [0.5, 0.3, 1], stars: 0 },
  hallLight: { top: 0x8ab8e0, bot: 0xf6e2bc, sun: 0xfff0d0, sunI: 2.4, sunDir: [6, 18, 10], hemiS: 0xfff6e8, hemiG: 0x9a8060, hemiI: 1.35, fog: 0xf0e6d2, fogN: 40, fogF: 160, exp: 1.0, sunSky: [0.3, 0.5, 1], stars: 0 },
  blueprint: { top: 0x0e2c52, bot: 0x16406e, sun: 0xd8ecff, sunI: 1.6, sunDir: [4, 10, 8], hemiS: 0xb8d8ff, hemiG: 0x0e2c52, hemiI: 1.4, fog: 0x103460, fogN: 14, fogF: 46, exp: 1.1, sunSky: [0, 1, 0], stars: 0 },
});

// ================================================================== timing anchors
const tStep = wt("step", 1), tCut1 = wt("cut", 1);
const t1854 = wt("1854", 2), tBld = wt("buildings", 2), tFloors = wt("floors", 2), tLift = wt("lift", 2);
const tSnap3 = wt("snap", 3), tDrops3 = wt("drops", 3), tRock = cueT("crash", 0, LS(3));
const tOtis4 = wt("otis", 4), tTower = wt("tower", 4), tHall = wt("hall", 4);
const tClimb = wt("climbs", 5), tRides = wt("rides", 5), tHelper = wt("helper", 5), tAxe = wt("axe", 5);
const tWait = wt("wait", 6);
const tSwing = cueT("axe_chop", 0, LS(7)), tSnap7 = wt("snaps", 7), tGasp = wt("gasps", 7);
const tDrop8 = wt("drops", 8), tStop = cueT("clank", 0, LS(8));
const tHat = wt("hat", 9), tSafe1 = wt("safe", 10), tGent = wt("gentlemen", 10), tCheer = cueT("cheer", 0, LS(10));
const tTrick = wt("trick", 11), tSpring = wt("spring", 11), tHeld = wt("held", 11), tPull = wt("pull", 11);
const tSlack = wt("slack", 12), tSnapOpen = wt("snaps", 12), tJams = cueT("clank", 0, LS(12)), tHooks = wt("hooks", 12), tTeeth = wt("teeth", 12);
const tYears = wt("years", 13), tElev13 = wt("elevator", 13), tStore = wt("store", 13);
const tSudden = wt("suddenly", 14), tClimb14 = wt("climb", 14);
const tCables = wt("cables", 15), tBrake = wt("brake", 15), tIdea = wt("idea", 15);
const tElev16 = wt("elevator", 16), tCut16 = wt("cut", 16), tRope16 = wt("rope", 16);
const tElevW = wt("elevator", 1), tYoure = wt("you're", 1), tHis1 = wt("his", 1), tRope1 = wt("rope", 1);

// segment boundaries (dissolves where they overlap)
// cold open (hook): cab drop + brake lock | axe cuts the rope | platform drops and locks
const CO_1 = tYoure - 0.11;                // cut: shaft -> axe close-up
const CO_2 = tHis1 + 0.06;                 // cut: axe -> platform lock
const tLockP = tRope1 + 0.18;              // platform catches (clank)
const S1_END = LS(2) + 0.35;               // cold open -> street 1854
const S2_START = S1_END - 0.45;
const CUT_A = tWait - 0.06;                // quick cut to the crowd close-up
const CUT_B = LE(6) + 0.02;                // cut to the raised axe (tension beat)
const CUT_B2 = tSwing + 0.3;               // cut back to the wide
const T_RAISE = Math.min(tSwing - 0.45, CUT_B - 0.15);
const CUT_C = tGasp - 0.35;                // cut to the crowd's faces
const CUT_D = LS(8) - 0.05;                // cut to the platform close-up
const S3_START = LS(11) - 0.25, S2_END = S3_START + 0.5;
const S4_START = tYears - 0.95, S3_END = S4_START + 0.5;
const S5_START = LS(15) - 0.3, S4_END = S5_START + 0.55;
const S6_START = LS(16) - 0.25, S5_END = S6_START + 0.45;

// ================================================================== story helpers
const PY0 = 0.3, PY1 = 5.25;                        // platform floor heights (rest, top)
const tRiseA = tRides - 0.1, tRiseB = tHelper - 0.15;
function platY(t) {
  let y = lerp(PY0, PY1, easeIO(clamp((t - tRiseA) / (tRiseB - tRiseA))));
  if (t > tDrop8) { const u = clamp((t - tDrop8) / (tStop - tDrop8)); y -= 0.16 * easeIn(u); }
  if (t > tStop) { const d = t - tStop; y += -0.01 * Math.exp(-d * 6) * Math.sin(d * 40); }
  return y;
}
function springState(t) { // bow, engage (real tower)
  if (t < tStop - 0.12) return [0, 0];
  const u = clamp((t - (tStop - 0.12)) / 0.12); return [easeOut(u), easeOut(u)];
}
function crowdLook(t) { return clamp(sstep(tRiseA - 0.3, tRiseA + 0.6, t)); }
function setHatLift(ch, y, rx = -0.08, rz = 0) { if (!ch.hat) return; ch.hat.position.y = (ch.opt.hat === "top" || ch.opt.hat === "bowler" ? 0.37 * 0.8 : 0) + y; ch.hat.rotation.set(rx, 0, rz); }
const HAND_DOWN = { lh: [-0.28, 0.9, 0.06], rh: [0.28, 0.9, 0.06] };
const AKIMBO = { lh: [-0.3, 0.86, 0.04], rh: [0.3, 0.86, 0.04], lpole: [-1, 0.2, -0.2], rpole: [1, 0.2, -0.2] };
const ARMS_CROSSED = { lh: [0.14, 1.12, 0.22], rh: [-0.14, 1.16, 0.24], lpole: [-0.8, -0.3, 0.6], rpole: [0.8, -0.3, 0.6] };
const GASP = { lh: [-0.14, 1.82, 0.26], rh: [0.14, 1.82, 0.26], lpole: [-1, -0.5, 0], rpole: [1, -0.5, 0], lean: -0.08 };
const CHEER = { lh: [-0.5, 1.95, 0.12], rh: [0.5, 1.95, 0.12], lpole: [-1, 0, -0.3], rpole: [1, 0, -0.3] };
const POINT_UP = { rh: [0.22, 1.95, 0.32], rpole: [1, -0.3, -0.3] };

// ================================================================== S1 / S6: lobby
const MOD_START = LB.clone().add(V(-3.2, 0, 1.0)), MOD_DOOR = LB.clone().add(V(-0.15, 0, WALLZ + 0.3)), MOD_IN = LB.clone().add(V(0, 0.12, SHZ + 0.15));
function doorsAt(open) { doorL.position.x = -open * 0.72; doorR.position.x = open * 0.72; }
function lobbyCommon(t, cabY, open) {
  hideAll(); axe.visible = cup.visible = ropeEnd.visible = false;
  setCab(cabY); doorsAt(open);
  brakes.forEach((b) => (b.m.emissiveIntensity = 0));
  redrawBoard(indicator, Math.round(clamp(cabY / 36) * 20) / 20);
  brakeSign.position.set(1.2, -10, SHZ - 1.45);
  shaftFront.visible = true; hidePool(shSparks);
}
function modernIdle(t, pos, ry, sip = 0) {
  modern.root.visible = true;
  const pose = P({ rh: lerp(0, 1, sip) > 0.5 ? [0.1, 1.72, 0.3] : [0.26, 1.05, 0.22], lh: [-0.28, 0.9, 0.06], rpole: [0.8, -0.4, -0.2], nod: sip > 0.5 ? -0.15 : 0 });
  applyPose(modern, pos, ry, pose);
  modern.setFace({ eyes: blinkAt(t, 0.3) ? "closed" : sip > 0.5 ? "happy" : "dot", mouth: sip > 0.5 ? "flat" : "smile" });
  cup.visible = true; cup.position.copy(modern.handWorld("r")); cup.rotation.set(sip > 0.5 ? -0.5 : 0, 0, 0);
}
// ================================================================== cold open: the hook (first ~4 s)
// shot 1: a modern cab drops in its shaft and the safety brake bites ("Every time you step into an elevator")
const CO_Y0 = 29, CO_YL = 21.6, CO_SNAP = 0.05, CO_LOCK = tElevW;
const CO_G = (2 * (CO_Y0 - CO_YL)) / (CO_LOCK - CO_SNAP) ** 2;
function coCabY(t) {
  if (t < CO_SNAP) return CO_Y0;
  if (t < CO_LOCK) return CO_Y0 - 0.5 * CO_G * (t - CO_SNAP) ** 2;
  const d = t - CO_LOCK; return CO_YL - 0.1 * Math.exp(-d * 9) * Math.sin(d * 32);
}
function setupCO1(t) {
  const cy = coCabY(t); lobbyCommon(t, cy, 0);
  shaftFront.visible = false; hidePool(sparks); hidePool(fibers); hidePool(bpSparks);
  const locked = t >= CO_LOCK;
  if (t >= CO_SNAP) cables.forEach((c, i) => { // snapped cables: whipping stubs riding down with the cab
    const len = lerp(SH_TOP - 0.5 - (CO_Y0 + 2.9), 2.2, easeOut(clamp((t - CO_SNAP) / 0.25)));
    c.scale.y = len; c.position.y = cy + 2.9 + len / 2;
    c.rotation.z = Math.sin(t * 18 + i * 1.3) * 0.14 * (locked ? Math.exp(-(t - CO_LOCK) * 3) : 1);
  });
  const hl = locked ? Math.max(0.4, Math.exp(-(t - CO_LOCK) * 2)) : 0;
  brakes.forEach((b) => (b.m.emissiveIntensity = hl * 1.3));
  if (locked) burst(shSparks, t, CO_LOCK - 0.02, LB.clone().add(V(1.22, cy + 0.05, SHZ + 0.15)), { life: 0.75, spread: 0.9, rise: 0.5, size: 0.15, grow: 0.2, op: 1, gravity: 1.6 });
  // the passenger: calm, weightless panic, then the slam and a shaky relief
  modern.root.visible = true;
  const mp = LB.clone().add(V(0.3, cy + 0.12, SHZ + 0.05));
  let pose, face;
  if (t < CO_SNAP) { pose = P({ rh: [0.26, 1.05, 0.22], lh: [-0.28, 0.9, 0.06], rpole: [0.8, -0.4, -0.2] }); face = { eyes: "dot", mouth: "smile" }; }
  else if (!locked) {
    const fl = sstep(CO_SNAP, CO_SNAP + 0.25, t);
    pose = blendPose(P({ rh: [0.26, 1.05, 0.22], lh: [-0.28, 0.9, 0.06] }), P({ lh: [-0.5, 2.0, 0.15], rh: [0.5, 2.0, 0.15], lpole: [-1, 0, -0.3], rpole: [1, 0, -0.3], lean: -0.1 }), fl);
    mp.y += 0.2 * fl; face = { eyes: "wide", mouth: "shout", sweat: true };
  } else {
    const d = t - CO_LOCK, up = 1 - Math.exp(-d * 5);
    pose = blendPose(P({ ...GASP, hipY: 0.66 }), P({ ...GASP, hipY: 0.78, nod: -0.1 }), up);
    face = d < 0.3 ? { eyes: "wide", mouth: "o", sweat: true } : { eyes: "dot", mouth: "wavy", sweat: true, brow: 0.5 };
  }
  applyPose(modern, mp, 0.35, pose); modern.setFace(face);
  cup.visible = true;
  if (t < CO_SNAP) { cup.position.copy(modern.handWorld("r")); cup.rotation.set(0, 0, 0); }
  else if (!locked) { cup.position.copy(modern.handWorld("r")).add(V(0.08, 0.4 * sstep(CO_SNAP, CO_SNAP + 0.45, t), 0.12)); cup.rotation.set(t * 7, 0, t * 5); }
  else { cup.position.copy(LB).add(V(0.75, cy + 0.17, SHZ + 0.45)); cup.rotation.set(Math.PI / 2, 0, 0.4); }
  // camera rides down with the cab, lagging high, then the stop throws it past and it settles in
  const lag = locked ? 0.6 * Math.exp(-(t - CO_LOCK) * 8) - 0.12 * Math.exp(-(t - CO_LOCK) * 4) * Math.sin((t - CO_LOCK) * 14) : 0.6 * sstep(CO_SNAP, CO_SNAP + 0.5, t);
  const z = locked ? easeOut(sstep(CO_LOCK, CO_1, t)) : 0;
  const pos = LB.clone().add(V(lerp(1.25, 1.05, z), cy + 1.2 + lag + 0.15 * z, SHZ + lerp(2.9, 2.5, z)));
  const look = LB.clone().add(V(lerp(0.45, 0.6, z), cy + 0.85 + lag * 0.4 + 0.2 * z, SHZ - 0.2));
  return { pos, look, fov: lerp(60, 54, z), mood: "shaft", center: LB.clone().add(V(0, cy, SHZ)), shadow: 6 };
}
// shot 2: the axe comes down on the rope ("you're trusting a man who cut...")
const coStory2 = (t) => (t < tCut1 ? tSwing - (tCut1 - t) : tSnap7 + (t - tCut1));
function setupCO2(t) {
  hideAll(); axe.visible = cup.visible = ropeEnd.visible = false; hidePool(shSparks); hallDoors.visible = true;
  const ts = coStory2(t); streetAt(ts); hallAt(ts);
  if (t > tCut1) burst(fibers, t, tCut1, V(CLEAT_X, GY + 1.0, GZ - 0.05), { life: 0.6, spread: 0.5, rise: 0.4, size: 0.07, op: 0.95, gravity: 1.0 });
  const k = sstep(CO_1, tCut1, t), up = sstep(tCut1 + 0.02, CO_2, t);
  const pos = V(lerp(-2.8, -2.6, k), GY + lerp(1.8, 1.65, k), GZ + lerp(3.4, 3.0, k));
  const look = V(-1.6, GY + 1.3 + 0.45 * easeOut(up), GZ - 0.15);
  return { pos, look, fov: lerp(48, 43, k), mood: "hallLight", center: V(-1.5, 0, GZ), shadow: 8 };
}
// shot 3: up on the platform, it drops and the hooks catch ("...his own rope")
const coStory3 = (t) => (t < tLockP ? lerp(tDrop8 - 0.05, tStop, clamp((t - CO_2) / (tLockP - CO_2))) : tStop + (t - tLockP));
function setupCO3(t) {
  hideAll(); axe.visible = cup.visible = ropeEnd.visible = false; hidePool(shSparks); hallDoors.visible = true;
  const ts = coStory3(t); streetAt(ts); hallAt(ts);
  const k = sstep(CO_2, S1_END, t);
  return { pos: HC(lerp(1.9, 1.5, k), PY1 + 2.1, lerp(3.8, 3.2, k)), look: HC(0.3, PY1 + 2.0, 0), fov: lerp(54, 47, k), mood: "hallLight", center: V(TC.x, 0, TC.z + 3), shadow: 13 };
}

// ================================================================== S2: street 1854 -> hall
const WORKER_P = V(-5.0, 0.18, -1.2), GENT_P = V(-3.4, 0.18, -2.7), OTIS_SPOT = V(-3.7, 0.18, -1.2);
const tRiseH0 = tLift - 0.1, tRiseH1 = tSnap3 + 0.1;     // hoist goes up
const tFall0 = tDrops3 - 0.12;                           // rope gives way
const HOIST_UP = 3 * 3.6 - 0.3;
function hoistY(t) {
  if (t < tFall0) return lerp(0.18, HOIST_UP, easeIO(clamp((t - tRiseH0) / (tRiseH1 - tRiseH0)))) + (t > tSnap3 && t < tFall0 ? Math.sin(t * 40) * 0.02 * sstep(tSnap3, tSnap3 + 0.2, t) : 0);
  const u = clamp((t - tFall0) / (tRock - tFall0)); return lerp(HOIST_UP, 0.18, u * u);
}
function streetAt(t) {
  street.updateMatrixWorld(true);
  // hoist + rope
  const hy = hoistY(t); const crashed = t >= tRock;
  hoistPlat.position.set(HOIST.x, hy, HOIST.z); hoistPlat.rotation.set(crashed ? 0.05 : Math.sin(t * 1.3) * 0.02, 0, crashed ? -0.04 : 0);
  crates.forEach((c, i) => { c.visible = !crashed || i === 0; if (crashed && i === 0) { c.rotation.set(0.3, 0.6, 0.4); } else c.rotation.set(0, 0, 0); });
  const top = V(HOIST.x, hoistTopY + 0.1, HOIST.z), attach = V(HOIST.x, hy + 1.6, HOIST.z);
  if (t < tFall0) hoistRope.userData.set([top, attach]);
  else { const u = clamp((t - tFall0) / 0.5); const end = vl(V(HOIST.x, hy + 1.6 + 0.5, HOIST.z), V(HOIST.x + 0.6, hoistTopY - 1.5, HOIST.z), easeOut(u)); hoistRope.userData.set(bez(top, V(HOIST.x - 0.4, hoistTopY - 0.5, HOIST.z), end, 6)); }
  // fibres popping while the rope strains
  if (t > tSnap3 && t < tFall0 + 0.2) burst(fibers, t, tSnap3, V(HOIST.x, (hoistTopY + hy) / 2 + 2, HOIST.z), { life: tFall0 - tSnap3 + 0.2, spread: 0.3, rise: -0.5, size: 0.08, op: 0.9, stagger: 0.8 }); else hidePool(fibers);
  if (t > tRock) {
    burst(dust, t, tRock, V(HOIST.x, 0.3, HOIST.z), { life: 1.6, spread: 2.2, rise: 1.0, size: 1.0, grow: 1.6, op: 0.75, flatZ: 0.8 });
    for (const d of debris) { const u = t - tRock; d.m.visible = u < 3; const x = Math.cos(d.a) * d.sp * Math.min(u, 0.6), z = Math.sin(d.a) * d.sp * Math.min(u, 0.6); const y = Math.max(0.2, 0.4 + d.up * u - 9.8 * u * u * 0.5); d.m.position.set(HOIST.x + x, y, HOIST.z + z); d.m.rotation.set(d.spin * Math.min(u, 0.5), d.a, d.spin * 0.5 * Math.min(u, 0.5)); }
  } else { hidePool(dust); debris.forEach((d) => (d.m.visible = false)); }
  // worker: invites the gentleman onto the lift, then watches it go up, then jumps back
  worker.root.visible = true;
  let wp = P(HAND_DOWN), wf = { eyes: "dot", mouth: "smile" };
  if (t > tLift - 1.4 && t < tLift + 0.3) { wp = P({ rh: [0.55, 1.15, 0.2], lh: [-0.28, 0.9, 0.06], rpole: [1, -0.4, -0.3], twist: -0.2 }); wf = { eyes: "dot", mouth: "grin" }; }
  if (t >= tLift + 0.3 && t < tSnap3) { wp = P({ ...POINT_UP, nod: -0.4 }); wf = { eyes: "dot", mouth: "smile", brow: 0.4 }; }
  if (t >= tSnap3 && t < tRock) { wp = P({ lh: [-0.2, 1.45, 0.3], rh: [0.2, 1.45, 0.3], nod: -0.45, lean: -0.05 }); wf = { eyes: "wide", mouth: "wavy", sweat: true, look: 1 }; }
  if (t >= tRock) { const k = sstep(tRock, tRock + 0.15, t); wp = blendPose(P({ nod: -0.3 }), P({ ...GASP, hipY: 0.74, lean: -0.2 }), k); wf = { eyes: "wide", mouth: "shout", sweat: true }; }
  applyPose(worker, WORKER_P.clone().add(V(t >= tRock ? 0.5 * sstep(tRock, tRock + 0.25, t) : 0, 0, t >= tRock ? 0.3 * sstep(tRock, tRock + 0.25, t) : 0)), t >= tLift + 0.3 && t < tRock ? 0.6 : 1.3, wp);
  worker.setFace(wf, { x: 0, y: t > tLift + 0.3 && t < tRock ? -1 : 0 });
  // gentleman: shakes his head "no thanks", watches, then flinches
  gent.root.visible = true;
  let gp = P(ARMS_CROSSED), gf = { eyes: "smug", mouth: "flat", oneBrow: true };
  if (t > tLift - 1.2 && t < tLift + 0.2) { gp.turn = Math.sin((t - (tLift - 1.2)) * 14) * 0.35; gf = { eyes: "squint", mouth: "frown", brow: -0.4 }; }
  if (t >= tSnap3 && t < tRock) { gp = P({ ...ARMS_CROSSED, nod: -0.4 }); gf = { eyes: "dot", mouth: "flat", brow: 0.5, sweat: true }; }
  if (t >= tRock) { const k = sstep(tRock, tRock + 0.15, t); gp = blendPose(P({ ...ARMS_CROSSED }), P({ ...GASP, lean: -0.25, hipY: 0.74 }), k); gf = { eyes: "wide", mouth: "o", sweat: true }; }
  if (t > tOtis4 + 0.3) { gp = P({ ...ARMS_CROSSED, turn: -0.5 }); gf = { eyes: "dot", mouth: "frown", brow: 0.3 }; }
  applyPose(gent, GENT_P.clone().add(V(t >= tRock ? 0.5 * sstep(tRock, tRock + 0.25, t) : 0, 0, 0)), t > tOtis4 + 0.3 ? -0.9 : -0.1, gp); gent.setFace(gf, { x: 0, y: t > tLift + 0.3 && t < tRock ? -1 : 0 }); setHatLift(gent, t > tRock && t < tRock + 0.5 ? Math.sin(((t - tRock) / 0.5) * Math.PI) * 0.25 : 0);
  // Otis arrives, inspects the frayed rope end, gets the idea
  if (t > tOtis4 - 1.1 && t < S2_FLY_T) {
    otis.root.visible = true;
    const w = walkPath([V(0.2, 0.18, -4.6), OTIS_SPOT], tOtis4 - 1.3, tOtis4 + 0.1, t, -0.9, 0.85, 0.9);
    let op = w.pose, of = { eyes: blinkAt(t, 1) ? "closed" : "dot", mouth: "flat", brow: 0.2 };
    if (t > tOtis4 + 0.15) { const k = sstep(tOtis4 + 0.15, tOtis4 + 0.45, t); op = blendPose(P({}), P({ rh: [0.12, 1.55, 0.36], lh: [-0.28, 0.9, 0.06], rpole: [1, -0.4, -0.2], nod: 0.15 }), k); of = { eyes: "squint", mouth: "flat", brow: -0.2 }; }
    if (t > tTower - 0.35) of = { eyes: "dot", mouth: "grin", oneBrow: true };
    applyPose(otis, w.pos, w.ry, op); otis.setFace(of, { x: 0.3, y: 0.2 }); setHatLift(otis, 0);
    if (t > tOtis4 + 0.3) { ropeEnd.visible = true; ropeEnd.position.copy(otis.handWorld("r")); ropeEnd.rotation.set(0.3, 0, 0.6); }
  }
  // 1854 state of things S4 changes
  buildings.forEach((b) => { b.upM.emissiveIntensity = 0; b.setFloors(b.floors0); });
  towers.forEach((tw) => (tw.g.position.y = -tw.h - 1));
  redrawBoard(signpost.userData.board, "1854"); cab57.position.set(2.0, 0.15, 0.4);
}
const S2_FLY_T = tTower - 0.1;
// ---- hall action
function towerAt(t) {
  const py = platY(t); tower.plat.position.set(0, py, 0);
  const [bow, eng] = springState(t); tower.setSpring(bow, eng);
  tower.g.updateMatrixWorld(true);
  const hitchW = tower.plat.localToWorld(V(0, FRAME_H + 0.28, 0));
  const pTopF = V(TC.x, PULLEY_Y, TC.z), pTopB = V(TC.x, PULLEY_Y, TC.z - 0.7), pApex = V(TC.x, PULLEY_Y + 0.36, TC.z - 0.35);
  const clt = V(CLEAT_X, GY + 0.95, GZ - 0.05);
  if (t < tSnap7) towerRope.userData.set([hitchW, pTopF, pApex, pTopB, clt]);
  else { // cut at the cleat: the free end whips up over the pulley and drops, the rest goes slack
    const u = clamp((t - tSnap7) / 2.2); const sl = easeOut(u);
    const free = vl(clt, V(0.5, PULLEY_Y - 1.5, TC.z - 0.4), sl);
    const mid = vl(V(0, (hitchW.y + PULLEY_Y) / 2, TC.z), V(0.35, (hitchW.y + PULLEY_Y) / 2 - 0.6, TC.z + 0.25), sl);
    towerRope.userData.set([...bez(hitchW, mid, pTopF, 6), pApex, ...bez(pTopB, V(0, PULLEY_Y + 0.6 * sl, TC.z - 0.8), free, 5)]);
  }
  if (t > tStop && t < tStop + 0.9) for (const s of [-1, 1]) { /* sparks at both hooks */ }
  if (t > tStop - 0.02) burst(sparks, t, tStop - 0.02, V(TC.x + 1.05, py + FRAME_H + 0.05, TC.z), { life: 0.7, spread: 0.9, rise: 0.6, size: 0.16, grow: 0.2, op: 1.0, gravity: 1.6 }); else hidePool(sparks);
  return py;
}
function otisHall(t, py) {
  otis.root.visible = true; ropeEnd.visible = false;
  const base = V(TC.x, 0, TC.z);
  let pos, ry, pose, face = { eyes: blinkAt(t, 1) ? "closed" : "dot", mouth: "smile" }, look = { x: 0, y: 0 };
  if (t < tClimb) { pos = base.clone().add(V(0.0, 0.3, 1.5)); ry = 0; pose = P(AKIMBO); face = { eyes: "dot", mouth: "grin" }; }
  else if (t < tClimb + 0.8) { // steps up onto the platform
    const u = easeIO((t - tClimb) / 0.8); pos = base.clone().add(V(0, lerp(0.3, py, u) + Math.sin(u * Math.PI) * 0.25, lerp(1.5, 0.1, u))); ry = lerp(Math.PI, 0, 0) ; ry = 0;
    pose = walkPose(u * Math.PI * 2, 1 - u * 0.3); face = { eyes: "dot", mouth: "smile" };
  } else if (t < tHelper - 0.4) { pos = base.clone().add(V(0, py, 0.1)); ry = 0; pose = P(AKIMBO); face = { eyes: "smug", mouth: "smirk" }; look = { x: 0.2, y: -0.4 }; }
  else if (t < tWait + 0.4) { // turns and hands the axe back to the helper
    const k = sstep(tHelper - 0.4, tHelper + 0.1, t); pos = base.clone().add(V(lerp(0, -0.72, k), py, lerp(0.1, -0.66, k))); ry = lerp(0, Math.PI + 0.35, k);
    pose = blendPose(P(AKIMBO), P({ rh: [-0.1, 1.25, 0.72], lh: [-0.3, 0.86, 0.04], lpole: [-1, 0.2, -0.2], rpole: [0.9, -0.3, -0.2], lean: 0.18 }), k);
    face = { eyes: "dot", mouth: "grin" };
  } else if (t < tSnap7) { // turns back to face the crowd, waits calmly
    const k = sstep(tWait + 0.4, tWait + 1.0, t); pos = base.clone().add(V(lerp(-0.72, 0, k), py, lerp(-0.66, 0.1, k))); ry = lerp(Math.PI + 0.35, Math.PI * 2, k);
    pose = P(AKIMBO); face = { eyes: "smug", mouth: "smirk" };
  } else if (t < tStop) { pos = base.clone().add(V(0, py, 0.1)); ry = 0; pose = P({ ...AKIMBO, nod: -0.2 }); face = { eyes: "dot", mouth: "flat", brow: 0.4 }; look = { x: 0, y: -0.8 }; }
  else if (t < LS(10) - 0.1) { pos = base.clone().add(V(0, py, 0.1)); ry = 0;
    const tip = sstep(tHat - 0.25, tHat, t) * (1 - sstep(tHat + 0.45, tHat + 0.75, t));
    pose = blendPose(P(AKIMBO), P({ rh: [0.14, 2.18, 0.12], lh: [-0.3, 0.86, 0.04], lpole: [-1, 0.2, -0.2], rpole: [1, 0, -0.4] }), tip);
    face = { eyes: t > tHat - 0.3 ? "smug" : "dot", mouth: "smirk", oneBrow: t > tHat - 0.3 };
    setHatLift(otis, tip * 0.14, -0.08 - tip * 0.25);
  } else { pos = base.clone().add(V(0, py, 0.1)); ry = 0; const k = sstep(LS(10) - 0.1, LS(10) + 0.2, t);
    pose = blendPose(P(AKIMBO), P({ lh: [-0.62, 1.4, 0.18], rh: [0.62, 1.4, 0.18], lpole: [-1, -0.3, -0.4], rpole: [1, -0.3, -0.4], nod: -0.05 }), k);
    const tk = talking(t, LS(10), LE(10)); face = { eyes: "happy", mouth: tk || "grin", brow: 0.3 };
  }
  if (!(t >= tStop && t < LS(10) - 0.1)) setHatLift(otis, t > tStop && t < tStop + 0.35 ? Math.sin(((t - tStop) / 0.35) * Math.PI) * 0.12 : 0);
  applyPose(otis, pos, ry, pose); otis.setFace(face, look);
  // axe: on the platform crate, in Otis's hand, then with the helper
  if (t >= tHelper - 0.4 && t < tAxe + 0.05) { orientProp(axe, otis, "r", [0.0, 1.0, 0.0]); }
}
function helperHall(t) {
  helper.root.visible = true;
  const pos = V(-1.7, GY, GZ - 0.25); let pose = P({ lh: [-0.28, 0.98, 0.1], rh: [0.28, 0.98, 0.1] }), face = { eyes: "dot", mouth: "smile" };
  if (t > tHelper - 0.3 && t < tAxe + 0.1) { pose = P({ rh: [-0.25, 1.2, 0.72], lean: 0.28, rpole: [0.9, -0.3, -0.2] }); face = { eyes: "wide", mouth: "o" }; }
  if (t >= tAxe + 0.1 && t < T_RAISE) { pose = P({ lh: [-0.05, 1.05, 0.32], rh: [0.08, 1.1, 0.36], lpole: [-0.8, -0.4, -0.2], rpole: [0.8, -0.4, -0.2] }); face = { eyes: "dot", mouth: "wavy", sweat: true, brow: 0.4 }; }
  if (t >= T_RAISE) {
    const up = sstep(T_RAISE, T_RAISE + 0.33, t), down = sstep(tSwing - 0.1, tSwing, t);
    const raised = P({ lh: [-0.02, 2.05, -0.05], rh: [0.06, 2.12, -0.02], lpole: [-1, 0, 0.2], rpole: [1, 0, 0.2], lean: -0.15 });
    const chop = P({ lh: [-0.02, 1.0, 0.5], rh: [0.06, 1.05, 0.55], lpole: [-1, 0.3, 0], rpole: [1, 0.3, 0], lean: 0.3 });
    pose = blendPose(blendPose(P({ lh: [-0.05, 1.05, 0.32], rh: [0.08, 1.1, 0.36] }), raised, up), chop, down);
    face = t > tSwing ? { eyes: "squint", mouth: "teeth", brow: -0.5 } : { eyes: "squint", mouth: "teeth", brow: -0.4 };
    if (t > tSnap7 + 0.2) { pose = P({ lh: [-0.02, 1.0, 0.45], rh: [0.06, 1.05, 0.5], nod: 0.35, lean: 0.25 }); face = { eyes: "wide", mouth: "o", sweat: true }; }
    if (t > tStop + 0.2) { pose = P({ rh: [0.06, 1.05, 0.5], lh: [-0.28, 0.98, 0.1], nod: 0.25 }); face = { eyes: "happy", mouth: "grin" }; }
    if (t > tCheer) { pose = P({ ...CHEER, rh: [0.5, 1.95, 0.12] }); face = { eyes: "happy", mouth: "grin" }; }
  }
  applyPose(helper, pos, 0, pose); helper.setFace(face, { x: 0, y: -0.2 });
  if (t >= tAxe + 0.05) { orientProp(axe, helper, "r", [0.0, 1.0, 0.0], 0); if (t > tSwing - 0.1 && t < tSnap7 + 0.2) { axe.rotateX(0.0); } }
}
function crowdHall(t, closeIdx = -1) {
  const look = crowdLook(t);
  CROWD_POS.forEach((cp, i) => {
    const ch = crowd[i]; if (!ch) return; ch.root.visible = true;
    const seed = i * 0.37; let pose = P({ ...HAND_DOWN, nod: -0.4 * look, tilt: Math.sin(t * 0.8 + i) * 0.04 }); let face = { eyes: blinkAt(t, seed) ? "closed" : "dot", mouth: "smile" };
    if (i % 4 === 1 && t > tRiseA && t < tWait) pose = P({ ...POINT_UP, nod: -0.4 });
    if (t > tAxe - 0.2) { face = { eyes: "dot", mouth: "o", brow: 0.4 }; }
    if (t > tWait - 0.1) { face = { eyes: "wide", mouth: i % 2 ? "o" : "wavy", sweat: i % 3 === 0 }; }
    if (t > tSnap7 - 0.05 && t < tStop + 0.15) { const k = sstep(tSnap7 - 0.05, tSnap7 + 0.15, t); pose = blendPose(pose, P({ ...GASP, nod: -0.4 }), k); face = { eyes: "wide", mouth: "shout", sweat: true }; }
    if (t > tStop + 0.15) { pose = P({ ...HAND_DOWN, nod: -0.35 }); face = { eyes: "dot", mouth: "o", brow: 0.6 }; }
    if (t > tCheer - 0.15) { const k = sstep(tCheer - 0.15, tCheer + 0.1, t); const bob = Math.abs(Math.sin((t - tCheer) * 7 + i)) * 0.06; pose = blendPose(pose, P({ ...CHEER, hipY: 0.78 + bob, nod: -0.25 }), k); face = { eyes: "happy", mouth: "grin" }; }
    applyPose(ch, cp.p, cp.ry, pose); ch.setFace(face, { x: 0, y: -look });
    if (ch.opt.hat !== "bonnet") setHatLift(ch, t > tCheer ? Math.max(0, Math.sin(clamp((t - tCheer - i * 0.04) / 1.1) * Math.PI)) * 0.9 : 0, -0.08, t > tCheer ? Math.sin((t - tCheer) * 6 + i) * 0.4 : 0);
  });
  bgCrowd.forEach((b) => { b.g.position.y = t > tCheer ? Math.abs(Math.sin((t - tCheer) * 6 + b.ph)) * 0.12 : 0; b.g.children[1].position.y = 1.85; });
}
function hallAt(t) {
  const py = towerAt(t);
  if (t > S2_FLY_T + 0.3) { otisHall(t, py); helperHall(t); crowdHall(t); }
  // tower assembles while the camera flies in
  const asm = sstep(tTower - 0.05, tHall - 0.1, t);
  tower.g.scale.set(1, Math.max(0.001, asm), 1); towerRope.visible = asm > 0.98;
  return py;
}
// ---- S2 camera: one move from the high street view to the hall
const HC = (x, y, z) => V(TC.x + x, y, TC.z + z);
const rigS2 = makeRig([
  { t: S2_START, c: cam(V(0.5, 21, 22), V(0, 9, -18), 56) },
  { t: t1854, c: cam(V(0.8, 10.5, 13), V(0, 8.6, 1.5), 52) },
  { t: tBld, c: cam(V(2.5, 11.2, -1.5), V(-7.5, 13, -10), 54) },
  { t: tFloors, c: cam(V(-1.5, 19.2, 2), V(-7.0, 18.5, -16), 54) },
  { t: tLift - 0.6, c: cam(V(0.6, 2.6, 2.8), V(-4.4, 1.6, -2.2), 50) },
  { t: tLift + 0.4, c: cam(V(0.4, 2.2, 2.6), V(-4.8, 2.6, -2.6), 52) },
  { t: tSnap3, c: cam(V(0.0, 1.1, 2.4), V(-5.8, 7.2, -3.0), 58) },
  { t: tDrops3, c: cam(V(-0.1, 1.15, 2.3), V(-5.8, 6.6, -3.0), 58) },
  { t: tRock - 0.15, c: cam(V(0.0, 1.6, 2.5), V(-5.4, 2.6, -2.8), 56) },
  { t: tRock + 0.6, c: cam(V(0.3, 2.1, 2.8), V(-4.8, 1.3, -2.4), 52) },
  { t: tOtis4 + 0.2, c: cam(V(-1.2, 1.9, 1.6), V(-3.7, 1.6, -1.2), 50) },
  { t: S2_FLY_T, c: cam(V(-1.5, 1.95, 1.0), V(-3.7, 1.75, -1.2), 46) },
  { t: S2_FLY_T + 0.7, c: cam(V(-1.0, 5.0, -8), V(0, 6, -34), 54) },
  { t: S2_FLY_T + 1.3, c: cam(V(0, 5.6, -27), V(0, 5.5, -45), 54) },
  { t: tHall, c: cam(HC(0.4, 4.6, 12.5), HC(0, 4.2, 0), 54) },
  { t: tClimb, c: cam(HC(3.26, 3.2, 6.75), HC(0, 2.0, 0.2), 52) },
  { t: tRides, c: cam(HC(2.73, 3.8, 6.45), HC(0, 3.6, 0), 52) },
  { t: tHelper - 0.3, c: cam(HC(3.2, 7.4, 3.4), HC(-1.0, 6.7, -1.4), 50) },
  { t: CUT_A, c: cam(HC(2.9, 7.5, 2.9), HC(-1.1, 6.8, -1.5), 48) },
]);
const lady0 = () => CROWD_POS[LADY_I];
function rigCutA(t) { // crowd close-up: "Wait, he's cutting it?!"
  const cp = lady0(); const f = V(Math.sin(cp.ry), 0, Math.cos(cp.ry));
  const u = clamp((t - CUT_A) / (CUT_B - CUT_A));
  const head = cp.p.clone().add(V(0, 1.85, 0));
  const pos = head.clone().addScaledVector(f, lerp(2.0, 1.7, u)).add(V(0, -0.3, 0)).addScaledVector(V(f.z, 0, -f.x), 0.12);
  return cam(pos, head.clone().add(V(0, 0.02, 0)), 50);
}
const rigAxe = makeRig([ // low angle on the raised axe: the beat before the swing
  { t: CUT_B, c: cam(V(-2.6, GY + 0.35, GZ + 2.6), V(-1.7, GY + 1.9, GZ - 0.25), 54) },
  { t: tSwing - 0.1, c: cam(V(-2.45, GY + 0.45, GZ + 2.25), V(-1.7, GY + 1.85, GZ - 0.25), 46) },
  { t: CUT_B2, c: cam(V(-2.4, GY + 0.5, GZ + 2.2), V(-1.65, GY + 1.5, GZ - 0.2), 45) },
]);
const rigS2b = makeRig([
  { t: CUT_B2, c: cam(HC(3.7, 3.3, 7.65), HC(0, 6.2, -1.6), 56) },
  { t: CUT_C, c: cam(HC(3.3, 3.6, 7.0), HC(0, 6.6, -1.4), 55) },
]);
const rigS2c = makeRig([
  { t: CUT_C, c: cam(HC(0.7, 2.5, 1.6), HC(-0.2, 1.75, 5.2), 56) },
  { t: CUT_D, c: cam(HC(0.6, 2.4, 2.0), HC(-0.2, 1.8, 5.2), 54) },
]);
const rigS2d = makeRig([
  { t: CUT_D, c: cam(HC(1.8, PY1 + 2.6, 3.0), HC(0.45, PY1 + 2.5, 0), 48) },
  { t: tStop, c: cam(HC(1.6, PY1 + 2.7, 2.6), HC(0.5, PY1 + 2.6, 0), 46) },
  { t: tHat - 0.4, c: cam(HC(1.0, PY1 + 1.3, 3.3), HC(0.0, PY1 + 2.0, 0.1), 46) },
  { t: tHat + 0.3, c: cam(HC(0.8, PY1 + 1.2, 3.0), HC(0.0, PY1 + 2.05, 0.1), 45) },
  { t: tCheer + 0.5, c: cam(HC(-2.96, 3.5, 9.55), HC(0, 5.0, 0), 54) },
  { t: LE(10) - 0.1, c: cam(HC(-2.5, 3.8, 8.6), HC(0, 5.4, 0), 52) },
  { t: S2_END, c: cam(HC(0.0, PY1 + 3.4, 2.2), HC(0, PY1 + 3.45, 0), 44) },
]);
function setupS2(t) {
  hideAll(); axe.visible = cup.visible = ropeEnd.visible = false; hidePool(shSparks);
  streetAt(t); hallAt(t);
  let c, mood, center;
  if (t < CUT_A) c = rigS2(t); else if (t < CUT_B) c = rigCutA(t); else if (t < CUT_B2) c = rigAxe(t); else if (t < CUT_C) c = rigS2b(t); else if (t < CUT_D) c = rigS2c(t); else c = rigS2d(t);
  hallDoors.visible = c.pos.z < HZ0 - 0.6;
  const inHall = t > S2_FLY_T + 1.0;
  mood = inHall ? "hallLight" : "morning";
  center = inHall ? V(TC.x, 0, TC.z + 3) : (t < tLift - 0.6 ? V(-3, 0, -2) : V(-4.5, 0, -2));
  return { ...c, mood, center, shadow: inHall ? 13 : t < tLift - 0.6 ? 26 : 10 };
}

// ================================================================== S3: blueprint of the catch
const bTOP = FRAME_H;
function setupS3(t) {
  hideAll(); axe.visible = cup.visible = ropeEnd.visible = false;
  // spring held flat until the rope goes slack, then snaps open and the hooks bite
  const bow = sstep(tSnapOpen - 0.05, tSnapOpen + 0.12, t);
  const eng = sstep(tJams - 0.25, tJams, t);
  btower.plat.position.set(0, 0, 0); btower.setSpring(bow, eng);
  btower.g.updateMatrixWorld(true);
  const hl = sstep(tSpring - 0.2, tSpring + 0.2, t) * (1 - sstep(tHeld + 0.4, tHeld + 0.9, t)) + 0.6 * sstep(tSnapOpen - 0.1, tSnapOpen + 0.1, t) * (1 - sstep(tJams + 0.3, tJams + 1.0, t));
  btower.springM.emissiveIntensity = hl * 0.9;
  btower.pawlM.emissiveIntensity = sstep(tHooks - 0.3, tHooks, t) * 0.9;
  // rope: taut up out of frame, then slack and falling
  const hitch = btower.plat.localToWorld(V(0, bTOP + 0.28 + bow * 0.36, 0));
  const slack = sstep(tSlack - 0.1, tSlack + 0.5, t);
  const topEnd = BP.clone().add(V(lerp(0, 0.7, slack), lerp(9.5, 4.8, easeOut(slack)), lerp(0, 0.4, slack)));
  const ctrl = BP.clone().add(V(lerp(0, 0.9, slack), lerp(6.5, 3.6, slack), 0.2 * slack));
  bRope.userData.set(bez(hitch, ctrl, topEnd, 12));
  bRope.children.forEach((m) => (m.material.emissiveIntensity = sstep(tHeld - 0.2, tHeld + 0.2, t) * (1 - slack) * 0.8));
  // arrow pulling up
  arrowUp.visible = t > tPull - 0.4 && t < tSlack; arrowUp.position.set(0.32, bTOP + 1.0 + ((t * 0.8) % 1) * 0.5, 0.2); arrowUp.scale.setScalar(popIn(t, tPull - 0.4) || 0.001);
  // labels pop on their words
  const lab = (b, t0, t1, p) => { const k = t > t0 && t < t1 ? popIn(t, t0) * (t > t1 - 0.15 ? clamp((t1 - t) / 0.15) : 1) : 0; b.visible = k > 0.01; b.position.copy(p); b.scale.setScalar(Math.max(0.001, k * LBL_S)); };
  lab(LBL.spring, tSpring - 0.1, tHooks - 0.2, V(-0.55, bTOP + 0.62, 0.3));
  lab(LBL.rope, tPull - 0.3, tSlack + 0.2, V(0.75, bTOP + 1.5, 0.2));
  lab(LBL.hooks, tHooks - 0.1, S3_END, V(0.62, bTOP - 0.32, 0.35));
  lab(LBL.teeth, tTeeth - 0.1, S3_END, V(1.42, bTOP + 0.45, 0.35));
  if (t > tJams - 0.02) burst(bpSparks, t, tJams - 0.02, BP.clone().add(V(1.08, bTOP + 0.05, 0)), { life: 0.6, spread: 0.6, rise: 0.4, size: 0.14, grow: 0.2, op: 1, gravity: 1.2 }); else hidePool(bpSparks);
  // Otis standing on the model platform, looking up
  otis.root.visible = true; applyPose(otis, BP.clone().add(V(-0.15, 0, 0.15)), 0.15, P({ ...AKIMBO, nod: -0.35 }));
  otis.setFace({ eyes: t > tSnapOpen ? "wide" : "dot", mouth: t > tJams ? "grin" : "flat", brow: 0.4 }, { x: 0.2, y: -1 }); setHatLift(otis, t > tJams && t < tJams + 0.35 ? Math.sin(((t - tJams) / 0.35) * Math.PI) * 0.1 : 0);
  const c = rigS3(t);
  return { ...c, mood: "blueprint", center: BP.clone().add(V(0, 0, 0)), shadow: 7 };
}
const BPC = (x, y, z) => BP.clone().add(V(x, y, z));
const rigS3 = makeRig([
  { t: S3_START, c: cam(BPC(0, bTOP + 0.45, 2.0), BPC(0, bTOP + 0.4, 0), 44) },
  { t: tSpring, c: cam(BPC(1.3, bTOP + 1.0, 3.6), BPC(0, bTOP + 0.35, 0), 48) },
  { t: tPull, c: cam(BPC(1.1, bTOP + 0.6, 4.6), BPC(0, bTOP + 1.1, 0), 50) },
  { t: tSlack + 0.2, c: cam(BPC(-1.2, bTOP + 1.1, 4.0), BPC(0, bTOP + 0.6, 0), 50) },
  { t: tSnapOpen + 0.3, c: cam(BPC(-0.4, bTOP + 0.7, 3.3), BPC(0.2, bTOP + 0.2, 0), 48) },
  { t: tHooks, c: cam(BPC(1.35, bTOP + 0.25, 2.6), BPC(1.0, bTOP + 0.05, 0), 42) },
  { t: S3_END, c: cam(BPC(1.45, bTOP + 0.35, 2.9), BPC(0.95, bTOP + 0.05, 0), 44) },
]);

// ================================================================== S4: the 1857 store, then the skyline grows
const tCab0 = tElev13 + 0.1, tCab1 = tSudden + 0.2;
const tGrow0 = tSudden - 0.1, tGrow1 = LE(14) + 0.1;
const STORE_DOOR = V(6.6, 0.18, STORE_Z + 0.4);
function setupS4(t) {
  hideAll(); axe.visible = cup.visible = ropeEnd.visible = false; hidePool(dust); hidePool(fibers); debris.forEach((d) => (d.m.visible = false));
  tower.g.scale.set(1, 1, 1); tower.plat.position.set(0, PY0, 0); tower.setSpring(0, 0); towerRope.visible = false; hidePool(sparks);
  hoistPlat.position.set(HOIST.x, 0.18, HOIST.z); crates.forEach((c) => { c.visible = true; c.rotation.set(0, 0, 0); }); hoistRope.userData.set([V(HOIST.x, hoistTopY + 0.1, HOIST.z), V(HOIST.x, 1.78, HOIST.z)]);
  redrawBoard(signpost.userData.board, "1857"); hallDoors.visible = false;
  // the gentleman (now happy to ride) and a lady walk in and ride the cab up
  const cabRise = easeIO(clamp((t - tCab0) / (tCab1 - tCab0)));
  cab57.position.set(2.0, 0.15 + cabRise * 11.5, 0.4);
  store.updateMatrixWorld(true);
  const inCab = (dx, dz) => cab57.localToWorld(V(dx, 0.12, dz));
  const pairs = [[gent, V(4.2, 0.18, -8.6), V(-0.3, 0, 0.35), 0.1], [lady, V(4.8, 0.18, -7.6), V(0.3, 0, -0.35), 0.5]];
  for (const [ch, from, off, seed] of pairs) {
    ch.root.visible = true;
    if (t < tElev13 - 0.1) { const w = walkPath([from, STORE_DOOR.clone().add(V(0, 0, off.z * 1.5)), V(9.3, 0.18, STORE_Z + 0.4 + off.z)], S4_START, tElev13 - 0.1, t, -1.2, Math.PI / 2, 0.85); applyPose(ch, w.pos, w.ry, w.pose); ch.setFace({ eyes: blinkAt(t, seed) ? "closed" : "dot", mouth: "grin" }); }
    else { const p = inCab(off.x, off.z); applyPose(ch, p, -Math.PI / 2, P(ch === gent ? { ...AKIMBO } : { lh: [-0.2, 1.0, 0.2], rh: [0.2, 1.0, 0.2] })); ch.setFace({ eyes: "happy", mouth: "grin", blush: ch === lady }); }
    setHatLift(ch, 0);
  }
  // skyline growth + dusk lights
  const g = sstep(tGrow0, tGrow1, t);
  buildings.forEach((b, i) => { const target = [12, 22, 9, 26, 16, 30, 14][i % 7] + (b.side > 0 ? 3 : 0); const k = sstep(tGrow0 + (i % 5) * 0.18, tGrow1 - 0.3 + (i % 3) * 0.1, t); b.setFloors(Math.round(lerp(b.floors0, target, k) * 4) / 4); });
  const lights = sstep(tGrow0 + 0.8, tGrow1, t);
  buildings.forEach((b) => (b.upM.emissiveIntensity = lights * 1.1));
  towers.forEach((tw) => { const k = easeOut(sstep(tGrow0 + (tw.i % 6) * 0.22, tGrow1 - 0.2 + (tw.i % 4) * 0.12, t)); tw.g.position.y = -(tw.h + 1) * (1 - k); tw.mats.forEach((m) => (m.emissiveIntensity = lights * 1.2)); });
  store.visible = true;
  const c = rigS4(t);
  const mood = moodMix("morning57", "dusk", sstep(tGrow0 + 0.3, tGrow1, t));
  return { ...c, mood, center: t < tGrow0 ? V(5, 0, -10) : V(0, 0, -20), shadow: t < tGrow0 ? 14 : 60 };
}
const rigS4 = makeRig([
  { t: S4_START, c: cam(V(1.2, 2.2, -1.5), V(7.5, 3.8, -11.5), 50) },
  { t: tElev13 - 0.3, c: cam(V(2.2, 2.4, -6.2), V(7.6, 2.6, -11.8), 50) },
  { t: tStore, c: cam(V(2.6, 5.8, -7.2), V(7.6, 8.8, -11.8), 52) },
  { t: tSudden + 0.4, c: cam(V(1.8, 13, -3.0), V(7, 14.5, -12), 56) },
  { t: tClimb14 + 0.6, c: cam(V(-4, 42, 22), V(0, 40, -30), 58) },
  { t: S4_END, c: cam(V(-14, 95, 62), V(0, 70, -40), 58) },
]);
// hide the hall in S4? keep it, it sits at the street end
// ================================================================== S5: the modern shaft
const cabYS5 = (t) => { const up = lerp(8, 22, easeIO(clamp((t - S5_START) / (tBrake - S5_START + 0.2)))); return up; };
const rigS5 = makeRig([
  { t: S5_START, c: cam(LB.clone().add(V(0.35, 36, SHZ + 0.6)), LB.clone().add(V(0, 12, SHZ - 0.1)), 62) },
  { t: tCables, c: cam(LB.clone().add(V(0.6, 29.5, SHZ + 1.0)), LB.clone().add(V(-0.1, 21, SHZ - 0.2)), 58) },
  { t: tBrake - 0.2, c: cam(LB.clone().add(V(-0.6, 20.3, SHZ + 1.15)), LB.clone().add(V(0.9, 21.7, SHZ - 0.6)), 56) },
  { t: S5_END, c: cam(LB.clone().add(V(-0.5, 20.5, SHZ + 1.15)), LB.clone().add(V(0.9, 21.75, SHZ - 0.6)), 52) },
]);
function setupS5(t) {
  const cy = cabYS5(t); lobbyCommon(t, cy, 0);
  const hl = sstep(tBrake - 0.2, tBrake + 0.1, t);
  brakes.forEach((b, i) => { b.m.emissiveIntensity = hl * (0.6 + 0.4 * Math.sin(t * 10)); b.g.scale.set(1, 1 + 0.04 * hl * Math.sin(t * 8), 1); });
  brakeSign.position.set(0.6, cy - 0.55, SHZ - 1.45 + 0.02);
  brakeSign.scale.setScalar(Math.max(0.001, popIn(t, tBrake - 0.1)));
  // passenger inside the cab, relaxed
  modernIdle(t, LB.clone().add(V(0, cy + 0.12, SHZ + 0.1)), Math.PI * 2 + 0.3, sstep(tIdea - 0.2, tIdea, t) * (1 - sstep(tIdea + 0.6, tIdea + 0.8, t)));
  const c = rigS5(t);
  return { ...c, mood: "shaft", center: LB.clone().add(V(0, cy, SHZ)), shadow: 6 };
}
// ================================================================== S6: back to the lobby (loops into the start)
const rigS6 = makeRig([
  { t: S6_START, c: cam(LB.clone().add(V(-0.4, 1.7, 3.2)), LB.clone().add(V(0.0, 1.45, WALLZ - 0.6)), 50) },
  { t: tElev16 + 0.6, c: cam(LB.clone().add(V(0.4, 1.7, 2.5)), LB.clone().add(V(0.1, 1.5, WALLZ - 0.8)), 50) },
  { t: tCut16 - 0.35, c: cam(LB.clone().add(V(2.5, 1.86, 0.1)), LB.clone().add(V(2.75, 1.86, WALLZ)), 46) },
  { t: DUR, c: cam(LB.clone().add(V(2.75, 1.86, -0.35)), LB.clone().add(V(2.75, 1.86, WALLZ)), 44) },
]);
function setupS6(t) {
  const open = sstep(tElev16 - 0.25, tElev16 + 0.35, t);
  lobbyCommon(t, 0, open);
  modernIdle(t, MOD_IN, Math.PI * 2, sstep(tCut16 - 0.9, tCut16 - 0.7, t) * (1 - sstep(tCut16 - 0.2, tCut16, t)));
  modern.setFace({ eyes: "happy", mouth: "grin" });
  redrawBoard(painting, t > tRope16 - 0.05 && t < DUR - 0.12 ? "wink" : "normal");
  const c = rigS6(t);
  return { ...c, mood: "lobby", center: LB.clone().add(V(0, 0, -1)), shadow: 8 };
}

// ================================================================== segments + frame loop
const allSets = [street, hall, blue, lobby];
installFrames({
  segments: [
    { t0: 0, t1: CO_1, show: [lobby], setup: setupCO1, push: 0.02 },
    { t0: CO_1, t1: CO_2, show: [street, hall], setup: setupCO2 },
    { t0: CO_2, t1: S1_END, show: [street, hall], setup: setupCO3 },
    { t0: S2_START, t1: CUT_A, show: [street, hall], setup: setupS2, flash: 0.55 },
    { t0: CUT_A, t1: CUT_B, show: [street, hall], setup: setupS2 },
    { t0: CUT_B, t1: CUT_B2, show: [street, hall], setup: setupS2 },
    { t0: CUT_B2, t1: CUT_C, show: [street, hall], setup: setupS2 },
    { t0: CUT_C, t1: CUT_D, show: [street, hall], setup: setupS2 },
    { t0: CUT_D, t1: S2_END, show: [street, hall], setup: setupS2 },
    { t0: S3_START, t1: S3_END, show: [blue], setup: setupS3, flash: 0.25 },
    { t0: S4_START, t1: S4_END, show: [street, hall], setup: setupS4, flash: 0.5 },
    { t0: S5_START, t1: S5_END, show: [lobby], setup: setupS5, flash: 0.2 },
    { t0: S6_START, t1: DUR + 1, show: [lobby], setup: setupS6, flash: 0.15 },
  ],
  allSets, flash: true,
  warm: [0.5, 2.5, 3.8, 8, 20, 26, 30, 40, 48, 52, 56, 61],
});
