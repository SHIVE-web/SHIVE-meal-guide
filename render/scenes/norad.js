// "Why Does the Military Track Santa?" Short (CONAD, Colorado Springs, December 1955).
// Places: the 1955 command center (Colonel Shoup's desk and red phone, officers, the big plexiglass map, the radar scope,
// a wall calendar), a kid's living room (tree, rotary phone, the misprinted newspaper ad), a snowy Colorado town at night
// (houses, kids calling, the command-center building, Santa's sleigh overhead) and today's tracking room (volunteers in
// Santa hats, the big tracker screen, the call counter).
import {
  THREE, W, H, DUR, clamp, lerp, sstep, easeIO, easeOut, V, mulberry, popIn, wt, LS, LE,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS, HEAD_R,
  makeStick, blinkAt, talking, signText, makeBoard, redrawBoard, glowSprite, makePuffs, burst,
  P, cam, makeRig, installFrames, octx,
} from "../lib/core.js";

const PI = Math.PI;

// ================================================================== moods
Object.assign(MOODS, {
  hq: { top: 0x3a4438, bot: 0x4a5448, sun: 0xfff2dc, sunI: 1.9, sunDir: [-3, 10, 7], hemiS: 0xe8ecd8, hemiG: 0x40443a, hemiI: 1.05, fog: 0x3a4438, fogN: 25, fogF: 70, exp: 1.0, sunSky: [0, 1, 0], stars: 0 },
  hqRed: { top: 0x3a1418, bot: 0x4a2024, sun: 0xffc8c0, sunI: 1.6, sunDir: [-3, 10, 7], hemiS: 0xff9a9a, hemiG: 0x3a2020, hemiI: 0.95, fog: 0x3a1418, fogN: 25, fogF: 70, exp: 1.05, sunSky: [0, 1, 0], stars: 0 },
  home: { top: 0x5a3a2a, bot: 0x6a4a36, sun: 0xffe0b8, sunI: 2.0, sunDir: [4, 9, 8], hemiS: 0xffe4c8, hemiG: 0x5a4030, hemiI: 1.1, fog: 0x5a3a2a, fogN: 20, fogF: 60, exp: 1.0, sunSky: [0, 1, 0], stars: 0 },
  town: { top: 0x0a1230, bot: 0x2a3a6a, sun: 0xbcd0ff, sunI: 1.3, sunDir: [6, 12, 9], hemiS: 0x8090c8, hemiG: 0x30364a, hemiI: 0.9, fog: 0x1a2448, fogN: 40, fogF: 160, exp: 1.15, sunSky: [0.3, 0.6, -1], stars: 0.9 },
  townLit: { top: 0x0e1838, bot: 0x30406e, sun: 0xffe8c8, sunI: 2.4, sunDir: [4, 10, 9], hemiS: 0xb0b8e0, hemiG: 0x40384a, hemiI: 1.0, fog: 0x1a2448, fogN: 40, fogF: 160, exp: 1.1, sunSky: [0.3, 0.6, -1], stars: 0.9 },
  mod: { top: 0x101a30, bot: 0x18243c, sun: 0xe8f0ff, sunI: 1.8, sunDir: [-3, 10, 7], hemiS: 0xc8d8ff, hemiG: 0x283048, hemiI: 1.0, fog: 0x101a30, fogN: 25, fogF: 70, exp: 1.05, sunSky: [0, 1, 0], stars: 0 },
});

// ================================================================== textures + materials
const T = {};
T.lino = canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? "#6a7a6a" : "#5a6a5c"; g.fillRect(x * 64, y * 64, 64, 64); } speckle(g, w, h, 300, ["#7a8a7a", "#4a5a4c"], 1, 2, 0.4); }, [12, 12]);
T.hqWall = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#8a9a88"; g.fillRect(0, 0, w, h); g.fillStyle = "#7a8a78"; g.fillRect(0, h * 0.62, w, h * 0.38); g.fillStyle = "#5a6a58"; g.fillRect(0, h * 0.6, w, 6); }, [8, 1]);
T.wood = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#8a5a32"; g.fillRect(0, 0, w, h); g.strokeStyle = "#6a4222"; g.lineWidth = 3; for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } speckle(g, w, h, 200, ["#9a6a3a", "#7a4a2a"], 1, 3, 0.4); }, [6, 6]);
T.paper = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#e8dcc0"; g.fillRect(0, 0, w, h); g.fillStyle = "#c8b890"; for (let x = 0; x < w; x += 40) { for (let y = 0; y < h; y += 40) { g.beginPath(); g.arc(x + 20, y + 20, 6, 0, 7); g.fill(); } } }, [4, 2]);
T.snow = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#e8f0ff"; g.fillRect(0, 0, w, h); speckle(g, w, h, 400, ["#d0dcf4", "#ffffff"], 1, 4, 0.6); }, [30, 30]);
T.carpet = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#2a3448"; g.fillRect(0, 0, w, h); speckle(g, w, h, 500, ["#36405a", "#222a3a"], 1, 3, 0.6); }, [10, 10]);
const MAT = {
  metal: M.std(0x8a949a, { roughness: 0.4, metalness: 0.5 }),
  dark: M.std(0x22222a, { roughness: 0.6 }),
  black: M.std(0x15151a, { roughness: 0.35, metalness: 0.2 }),
  red: M.std(0xd42020, { roughness: 0.3, metalness: 0.1 }),
  beige: M.std(0xd8ccb0, { roughness: 0.5 }),
  white: M.std(0xf2f2f0, { roughness: 0.5 }),
  gold: M.std(0xe8b030, { roughness: 0.35, metalness: 0.6 }),
  desk: M.std(0x6a6a5a, { roughness: 0.5, metalness: 0.2 }),
  deskTop: M.std(0x3a4a3a, { roughness: 0.6 }),
  woodDark: new THREE.MeshStandardMaterial({ map: T.wood, color: 0x8a6a50, roughness: 0.8 }),
  console: M.std(0x7a8476, { roughness: 0.6 }),
  concrete: M.std(0xb8b4a8, { roughness: 0.9 }),
  modDesk: M.std(0xe8ecf0, { roughness: 0.4 }),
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
const SEAT = (o = {}) => Object.assign({ hipY: 0.52, lf: [-0.13, 0.04, 0.42], rf: [0.13, 0.04, 0.42], lh: [-0.3, 0.88, 0.32], rh: [0.3, 0.88, 0.32] }, o);
const ring = (t, t0) => (t > t0 ? Math.abs(Math.sin((t - t0) * 55)) * (Math.sin((t - t0) * 2.6 * PI) > -0.3 ? 1 : 0) : 0);

// a 1950s desk phone (base + handset + curly cord). Parts are children of the set so the handset can go to a hand.
function makePhone(set, pos, ry, mat = MAT.black) {
  const base = new THREE.Group(); base.position.copy(pos); base.rotation.y = ry; set.add(base);
  const b = box(0.3, 0.09, 0.26, mat, 0, 0.045, 0, base); withOutline(b, 0.005);
  const tp = box(0.24, 0.08, 0.2, mat, 0, 0.11, -0.01, base); tp.rotation.x = -0.25; withOutline(tp, 0.005);
  const dial = cyl(0.075, 0.075, 0.012, M.std(0xf0ece0, { roughness: 0.4 }), 0, 0.12, 0.105, base, 24); dial.rotation.x = PI / 2 - 0.35;
  const dc = cyl(0.03, 0.03, 0.014, mat, 0, 0.12, 0.108, base, 16); dc.rotation.x = PI / 2 - 0.35;
  for (const x of [-0.1, 0.1]) box(0.03, 0.06, 0.03, mat, x, 0.17, -0.04, base);
  const hs = new THREE.Group(); set.add(hs);
  const bar = box(0.3, 0.045, 0.06, mat, 0, 0, 0, hs); withOutline(bar, 0.005);
  for (const x of [-0.14, 0.14]) { const c = cyl(0.045, 0.05, 0.07, mat, x, -0.04, 0, hs, 14); withOutline(c, 0.004); }
  const N = 16, pts = new Float32Array(N * 3); const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
  const cord = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x111111 })); cord.frustumCulled = false; set.add(cord);
  const ph = { base, hs, cord, ry, pos: pos.clone(), set };
  ph.rest = (t = 0, rt = -1) => {
    const k = rt >= 0 ? ring(t, rt) : 0;
    hs.position.copy(pos).add(V(0, 0.2 + 0.025 * k, -0.04).applyAxisAngle(V(0, 1, 0), ry)); hs.rotation.set(0, ry, 0.12 * k * Math.sin(t * 90));
    base.position.copy(pos).add(V(0.008 * k * Math.sin(t * 70), 0, 0)); ph.updCord(false);
  };
  ph.inHand = (ch, side = "r", rz = 1.3, off = V(0, 0, 0)) => { hs.position.copy(ch.handWorld(side)).sub(set.position).add(off); hs.rotation.set(0, ch.root.rotation.y + (side === "r" ? 0.3 : -0.3), side === "r" ? rz : -rz); ph.updCord(true); };
  ph.updCord = (held) => {
    const a = pos.clone().add(V(-0.14, 0.05, -0.05).applyAxisAngle(V(0, 1, 0), ry)), e = hs.position.clone().add(V(-0.14, -0.06, 0).applyEuler(hs.rotation));
    for (let i = 0; i < N; i++) { const u = i / (N - 1); const p = a.clone().lerp(e, u); p.y -= Math.sin(PI * u) * (held ? 0.25 : 0.04); p.x += Math.sin(u * 40) * 0.012; pts.set([p.x, p.y, p.z], i * 3); }
    geo.attributes.position.needsUpdate = true;
  };
  return ph;
}
function santaHat(headG, s = 1) {
  const g = new THREE.Group(); headG.add(g);
  const hatM = M.std(0xd42a2a, { roughness: 0.7 }), fur = M.std(0xffffff, { roughness: 0.95 });
  const cone = mesh(new THREE.ConeGeometry(HEAD_R * 0.98, HEAD_R * 1.5, 22), hatM); cone.position.set(0, HEAD_R * 1.25, -0.04); cone.rotation.z = 0.35; g.add(cone); withOutline(cone, 0.01);
  const brim = mesh(new THREE.TorusGeometry(HEAD_R * 0.96, 0.08, 10, 28), fur); brim.rotation.x = PI / 2; brim.position.y = HEAD_R * 0.62; g.add(brim);
  const pom = mesh(new THREE.SphereGeometry(0.1, 12, 10), fur); pom.position.set(-HEAD_R * 0.62, HEAD_R * 1.85, -0.04); g.add(pom);
  g.scale.setScalar(s); g.visible = false; return g;
}

// ================================================================== characters
function officer(shirt, hairCol, opts = {}) {
  return makeStick(Object.assign({ shirt, collar: true, tie: 0x1a2438, buttons: 0xe8c040, hat: "hair", hatColor: hairCol, shoes: 0x1a1a1a, faceBase: { browCol: "#2a1a10", browW: 12 } }, opts));
}
function santa() {
  const ch = makeStick({ shirt: 0xd42a2a, belt: 0x1a1a1a, shoes: 0x1a1a1a, beard: 0xffffff, hat: "hair", hatColor: 0xf4f4f4, faceBase: { browCol: "#f4f4f4", browW: 15, blush: true } });
  const h = santaHat(ch.headG); h.visible = true;
  const goatee = mesh(new THREE.SphereGeometry(HEAD_R * 0.42, 16, 12), M.std(0xffffff, { roughness: 0.95 })); goatee.scale.set(1.25, 0.95, 0.6); goatee.position.set(0, -HEAD_R * 0.86, HEAD_R * 0.55); ch.headG.add(goatee);
  return ch;
}

// ================================================================== 1. 1955 command center (origin)
const hq = new THREE.Group(); scene.add(hq);
// North America outline (normalised) for the plexiglass map
const NA = [[0.08, 0.2], [0.2, 0.12], [0.36, 0.1], [0.5, 0.06], [0.62, 0.1], [0.72, 0.08], [0.82, 0.16], [0.86, 0.28], [0.8, 0.36], [0.74, 0.42], [0.7, 0.52], [0.66, 0.62], [0.58, 0.68], [0.52, 0.8], [0.46, 0.9], [0.42, 0.82], [0.36, 0.74], [0.3, 0.66], [0.24, 0.54], [0.2, 0.42], [0.12, 0.34]];
function drawNA(g, w, h, ox = 0, oy = 0, sx = 1, sy = 1) { g.beginPath(); NA.forEach(([x, y], i) => { const X = ox + x * w * sx, Y = oy + y * h * sy; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); }
const mapBoard = makeBoard(7.2, 3.0, (g, w, h, st) => {
  g.fillStyle = "#0e2238"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(140,190,230,0.3)"; g.lineWidth = 2; for (let x = 0; x < w; x += w / 14) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += h / 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.fillStyle = "#2a5a48"; drawNA(g, w, h, w * 0.12, 0, 0.76, 1); g.fill(); g.strokeStyle = "#8ad8a8"; g.lineWidth = 6; g.stroke();
  g.fillStyle = "#ffd23f"; g.beginPath(); g.arc(w * 0.44, h * 0.56, 14, 0, 7); g.fill(); signText(g, "COLORADO SPRINGS", w * 0.44, h * 0.63, 30, "#ffd23f", "#0e2238");
  if (st === "bombers") {
    for (const [x0, x1] of [[0.32, 0.38], [0.48, 0.46], [0.62, 0.54]]) {
      g.strokeStyle = "#ff3a3a"; g.lineWidth = 10; g.setLineDash([26, 16]); g.beginPath(); g.moveTo(w * x0, h * 0.02); g.lineTo(w * x1, h * 0.36); g.stroke(); g.setLineDash([]);
      g.fillStyle = "#ff3a3a"; g.beginPath(); g.moveTo(w * x1, h * 0.42); g.lineTo(w * x1 - 22, h * 0.34); g.lineTo(w * x1 + 22, h * 0.34); g.fill();
    }
    signText(g, "ALERT", w * 0.84, h * 0.12, 80, "#ff4a4a", "#0e2238");
  }
  if (st === "santa") {
    g.strokeStyle = "#ffffff"; g.lineWidth = 9; g.setLineDash([18, 16]); g.beginPath(); g.moveTo(w * 0.5, 0); g.quadraticCurveTo(w * 0.62, h * 0.25, w * 0.5, h * 0.42); g.stroke(); g.setLineDash([]);
    g.fillStyle = "#ff3030"; g.beginPath(); g.arc(w * 0.5, h * 0.42, 30, 0, 7); g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = 6; g.stroke();
    signText(g, "SANTA", w * 0.5, h * 0.3, 70, "#ffffff", "#c82020");
  }
  signText(g, "CONTINENTAL AIR DEFENSE", w / 2, h * 0.93, 52, "#ffffff", "#0e2238");
}, { frame: true, frameMat: MAT.dark, glow: 0.8, parent: hq, state: "" });
mapBoard.position.set(0, 3.1, -4.2);
const scope = makeBoard(1.6, 1.6, (g, w, h, st) => {
  const [mode, k] = (st || ":0").split(":"); const a = (+k) * 0.25;
  g.fillStyle = "#1a1e1a"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#0a2a14"; g.beginPath(); g.arc(w / 2, h / 2, w * 0.46, 0, 7); g.fill();
  g.strokeStyle = "rgba(90,240,140,0.4)"; g.lineWidth = 3; for (let r = 1; r <= 4; r++) { g.beginPath(); g.arc(w / 2, h / 2, w * 0.46 * r / 4, 0, 7); g.stroke(); }
  g.beginPath(); g.moveTo(w / 2, h * 0.04); g.lineTo(w / 2, h * 0.96); g.moveTo(w * 0.04, h / 2); g.lineTo(w * 0.96, h / 2); g.stroke();
  for (let s = 0; s < 14; s++) { g.strokeStyle = `rgba(110,255,160,${0.55 * (1 - s / 14)})`; g.lineWidth = 10; const aa = a - s * 0.05; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(aa) * w * 0.46, h / 2 + Math.sin(aa) * w * 0.46); g.stroke(); }
  if (mode === "b") for (const [x, y] of [[0.36, 0.22], [0.5, 0.16], [0.63, 0.24], [0.44, 0.3]]) { g.fillStyle = "#ff5a4a"; g.beginPath(); g.arc(w * x, h * y, 16, 0, 7); g.fill(); }
  if (mode === "s") { g.fillStyle = "#ff3030"; g.beginPath(); g.arc(w * 0.58, h * 0.3, 26, 0, 7); g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = 6; g.stroke(); for (let k2 = 0; k2 < 4; k2++) { g.fillStyle = "#9aff9a"; g.beginPath(); g.arc(w * (0.64 + k2 * 0.05), h * (0.27 - k2 * 0.02), 9, 0, 7); g.fill(); } }
}, { frame: true, frameMat: MAT.metal, glow: 0.95, parent: hq, state: ":0" });
scope.position.set(4.6, 2.9, -4.15);
const calendar = makeBoard(0.9, 1.1, (g, w, h, st) => {
  const [mon, day, yr] = (st || "DEC|25|1955").split("|");
  g.fillStyle = "#f8f4ea"; g.fillRect(0, 0, w, h); g.fillStyle = "#c82020"; g.fillRect(0, 0, w, h * 0.26);
  signText(g, mon, w / 2, h * 0.14, h * 0.15, "#ffffff", null); signText(g, day, w / 2, h * 0.52, h * 0.36, "#14213d", null); signText(g, yr, w / 2, h * 0.84, h * 0.17, "#c82020", null);
  for (let k = 0; k < 6; k++) { g.fillStyle = "#555"; g.beginPath(); g.arc(w * (0.15 + k * 0.14), h * 0.02, 8, 0, 7); g.fill(); }
}, { frame: false, glow: 0.45, parent: hq, state: "DEC|25|1955" });
calendar.position.set(3.4, 2.5, -2.24);
{
  const fl = mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshStandardMaterial({ map: T.lino, roughness: 0.8 }), false, true); fl.rotation.x = -PI / 2; hq.add(fl);
  const back = mesh(new THREE.PlaneGeometry(30, 8), new THREE.MeshStandardMaterial({ map: T.hqWall, roughness: 0.9 })); back.position.set(0, 4, -4.4); hq.add(back);
  const front = mesh(new THREE.PlaneGeometry(30, 8), new THREE.MeshStandardMaterial({ map: T.hqWall, roughness: 0.9 })); front.position.set(0, 4, 7); front.rotation.y = PI; hq.add(front);
  for (const s of [-1, 1]) { const sd = mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshStandardMaterial({ map: T.hqWall, roughness: 0.9 })); sd.position.set(s * 6.5, 4, 0); sd.rotation.y = -s * PI / 2; hq.add(sd); }
  // Shoup's desk
  const top = box(2.1, 0.07, 0.95, MAT.deskTop, 0, 0.77, 0.62, hq); withOutline(top, 0.006);
  const body = box(2.0, 0.72, 0.86, MAT.desk, 0, 0.37, 0.64, hq); withOutline(body, 0.006);
  const plate = makeBoard(0.9, 0.18, (g, w, h) => { g.fillStyle = "#2a2018"; g.fillRect(0, 0, w, h); signText(g, "COL. H. SHOUP", w / 2, h / 2 + 3, h * 0.6, "#ffd23f", null); }, { frame: true, frameMat: MAT.gold, glow: 0.4, parent: hq });
  plate.position.set(0, 0.58, 1.08);
  const chair = box(0.6, 1.0, 0.1, M.std(0x3a2a20), 0, 0.95, -0.28, hq); withOutline(chair, 0.006);
  box(0.6, 0.08, 0.55, M.std(0x3a2a20), 0, 0.46, 0, hq);
  const blotter = box(0.8, 0.01, 0.45, M.std(0x2a4a2a), -0.1, 0.81, 0.7, hq);
  const lamp = cyl(0.03, 0.03, 0.4, MAT.metal, -0.85, 1.0, 0.45, hq, 8); const shade = mesh(new THREE.ConeGeometry(0.14, 0.14, 16, 1, true), M.std(0x2a6a3a, { side: THREE.DoubleSide })); shade.position.set(-0.85, 1.22, 0.5); hq.add(shade);
  // partition with the calendar, filing cabinet
  const part = box(1.6, 3.3, 0.08, M.std(0x6a7a68), 3.4, 1.65, -2.3, hq); withOutline(part, 0.006);
  const cab = box(0.6, 1.3, 0.55, M.std(0x5a645a, { metalness: 0.3, roughness: 0.5 }), 4.7, 0.65, -2.0, hq); withOutline(cab, 0.006);
  // radar console under the scope, plus wall consoles
  for (const x of [-4.8, -3.0, 3.0, 4.8]) { const c = box(1.5, 1.0, 0.6, MAT.console, x, 0.5, -3.9, hq); withOutline(c, 0.006); const p2 = makeBoard(1.2, 0.4, (g, w, h) => { g.fillStyle = "#2a302a"; g.fillRect(0, 0, w, h); for (let k = 0; k < 12; k++) { g.fillStyle = ["#e8c030", "#40c060", "#e84040", "#f0f0f0"][k % 4]; g.beginPath(); g.arc(30 + (k % 6) * (w - 60) / 5, h * (k < 6 ? 0.3 : 0.7), 14, 0, 7); g.fill(); } }, { frame: false, glow: 0.6, parent: hq }); p2.position.set(x, 0.85, -3.58); p2.rotation.x = -0.4; }
  for (const x of [-4, 4]) { const lt = glowSprite(0xfff4d8, 3.0, TEX.glowWhite, hq); lt.position.set(x, 6.2, 0); lt.material.opacity = 0.3; }
}
// officers' desks + phones
const OFF = [V(-2.3, 0, -1.4), V(2.3, 0, -1.4), V(-3.8, 0, 0.3)];
OFF.forEach((p) => { const d = box(1.1, 0.06, 0.6, MAT.deskTop, p.x, 0.76, p.z + 0.62, hq); withOutline(d, 0.006); box(1.0, 0.72, 0.55, MAT.desk, p.x, 0.37, p.z + 0.64, hq); });
const redPh = makePhone(hq, V(0.55, 0.805, 0.6), -0.25, MAT.red);
const deskPh = [makePhone(hq, V(-0.55, 0.805, 0.62), 0.2), makePhone(hq, V(-0.88, 0.805, 0.86), 0.35)];
const offPh = OFF.map((p, i) => makePhone(hq, V(p.x + (i === 1 ? -0.25 : 0.25), 0.79, p.z + 0.62), i === 1 ? 0.3 : -0.3));
const allHqPh = [redPh, ...deskPh, ...offPh];
const shoup = own(officer(0x4a6080, 0xa8a8a8, { faceBase: { browCol: "#7a7a7a", browW: 13 } }), hq);
const shoupHat = santaHat(shoup.headG, 0.82);
const offs = [own(officer(0x56708e, 0x3a2a1a), hq), own(officer(0x56708e, 0x1a1a1a), hq), own(officer(0x56708e, 0x8a5a2a), hq)];
const hqRings = [label("RING!", 0.9, hq, "#ff4a4a", "#ffffff", 0.52), label("RING!", 0.9, hq, "#ff4a4a", "#ffffff", 0.52), label("RING!", 0.9, hq, "#ff4a4a", "#ffffff", 0.52), label("RING!", 0.9, hq, "#ff4a4a", "#ffffff", 0.52)];
const lblShoup = label("COL. HARRY SHOUP", 1.9, hq, "#ffffff", "#14213d", 0.42);
const lblFirst = label("THE FIRST SANTA TRACKER", 2.6, hq, "#ffd23f", "#14213d", 0.4);
const sparkHQ = makePuffs(14, TEX.glowWhite, 0xfff0b0, THREE.AdditiveBlending); adopt(sparkHQ, hq);
const SH = V(0, 0, 0);
function hqBase(map = "") {
  redrawBoard(mapBoard, map); offs.forEach((o) => (o.root.visible = false)); shoupHat.visible = false;
  [...hqRings, lblShoup, lblFirst].forEach((b) => (b.visible = false)); allHqPh.forEach((p) => p.rest());
  sparkHQ.forEach((p) => (p.s.visible = false)); redrawBoard(calendar, "DEC|25|1955");
}
function scopeAt(t, mode) { redrawBoard(scope, mode + ":" + (Math.floor(t * 12) % 26)); }
// Shoup seated at his desk. phone: null | "ear" (red phone at his right ear) | "low" (lowering it) | "fist" (clearing throat)
function shoupAt(t, f, o = {}) {
  const ph = o.phone || null, lowU = o.lowU || 0;
  const rh = ph === "ear" ? [0.25, 1.6, 0.12] : ph === "low" ? [lerp(0.25, 0.42, lowU), lerp(1.6, 1.0, lowU), lerp(0.12, 0.5, lowU)] : (o.rh || [0.3, 0.88, 0.32]);
  const lh = o.fist ? [-0.02, 1.48, 0.3] : (o.lh || [-0.3, 0.88, 0.32]);
  poseAt(shoup, SH, o.ry || 0, SEAT({ rh, lh, nod: o.nod || 0, tilt: o.tilt || 0, turn: o.turn || 0, lean: o.lean || 0 }));
  if (ph) redPh.inHand(shoup, "r", 1.35, V(0.02, 0.02, 0)); else redPh.rest(t, o.ringT ?? -1);
  face(shoup, t, 0.3, f);
}
function offAt(t, i, f, o = {}) {
  const p = o.pos || OFF[i];
  const ry = o.ry ?? (o.stare ? Math.atan2(SH.x - p.x, SH.z - p.z) : (i === 1 ? -0.25 : 0.25));
  const base = o.point ? { rh: [0.42, 1.55, 0.45], lh: [-0.3, 0.98, 0.1], lean: 0.08 } : o.cross ? { lh: [0.12, 1.2, 0.22], rh: [-0.12, 1.25, 0.24], lpole: [0, -1, 1], rpole: [0, -1, 1] } : o.phone ? { rh: [0.25, 1.86, 0.12], lh: [-0.3, 0.98, 0.1] } : {};
  poseAt(offs[i], p, ry, Object.assign(base, o.extra || {}));
  if (o.phone) offPh[i].inHand(offs[i], "r", 1.35, V(0.02, 0.02, 0)); else offPh[i].rest(t, o.ringT ?? -1);
  face(offs[i], t, 0.5 + i, f);
}
const shCam = (d, az = 0, el = 4, fov = 40) => FR(V(0, 1.38, 0.05), d + 1.15, az, el, fov);
const shHat = (d, az = 0, el = 4, fov = 40) => FR(V(0, 1.52, 0.05), d + 1.5, az, el, fov);
const offCam = (i, d, az = 0, el = 4, fov = 40) => FR(OFF[i].clone().add(V(0, 1.64, 0)), d + 1.15, az, el, fov);
const phoneCam = (ph, d, az = 0, el = 24, fov = 40) => FR(ph.pos.clone().add(V(0, 0.16, 0)), d, az, el, fov);

// ================================================================== 2. the kid's living room (300,0,0)
const HP = V(300, 0, 0);
const home = new THREE.Group(); home.position.copy(HP); scene.add(home);
const HW = (x, y, z) => HP.clone().add(V(x, y, z));
const treeLights = [];
const newspaper = makeBoard(1.0, 1.4, (g, w, h, st) => {
  g.fillStyle = "#f0e8d4"; g.fillRect(0, 0, w, h);
  signText(g, "THE GAZETTE", w / 2, h * 0.06, h * 0.05, "#1a1a1a", null);
  g.fillStyle = "#1a1a1a"; g.fillRect(w * 0.05, h * 0.1, w * 0.9, 4);
  g.fillStyle = "#c8bea8"; for (let k = 0; k < 16; k++) g.fillRect(w * 0.06, h * (0.13 + k * 0.012), w * 0.25, 5); for (let k = 0; k < 16; k++) g.fillRect(w * 0.69, h * (0.13 + k * 0.012), w * 0.25, 5);
  // the ad box
  const ax = w * 0.1, ay = h * 0.34, aw = w * 0.8, ah = h * 0.5;
  g.strokeStyle = "#1a1a1a"; g.lineWidth = 8; g.strokeRect(ax, ay, aw, ah); g.lineWidth = 3; g.strokeRect(ax + 12, ay + 12, aw - 24, ah - 24);
  signText(g, "HEY, KIDDIES!", w / 2, ay + ah * 0.12, h * 0.045, "#c82020", null);
  signText(g, "Call me on my private phone", w / 2, ay + ah * 0.24, h * 0.024, "#1a1a1a", null);
  signText(g, "any time, day or night!", w / 2, ay + ah * 0.31, h * 0.024, "#1a1a1a", null);
  // Santa face doodle
  const cx = w / 2, cy = ay + ah * 0.5; g.fillStyle = "#c82020"; g.beginPath(); g.moveTo(cx - 60, cy - 10); g.lineTo(cx + 10, cy - 90); g.lineTo(cx + 60, cy - 10); g.fill();
  g.fillStyle = "#ffffff"; g.strokeStyle = "#1a1a1a"; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy + 20, 48, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(cx, cy + 58, 58, 30, 0, 0, 7); g.fill(); g.stroke();
  g.fillStyle = "#1a1a1a"; g.beginPath(); g.arc(cx - 16, cy + 12, 5, 0, 7); g.arc(cx + 16, cy + 12, 5, 0, 7); g.fill();
  signText(g, "CALL SANTA:", w / 2, ay + ah * 0.76, h * 0.032, "#1a1a1a", null);
  signText(g, "ME 2-6681", w / 2, ay + ah * 0.88, h * 0.06, "#1a1a1a", null);
  if (st === "circle" || st === "wrong" || st === "digit") { g.strokeStyle = "#e82020"; g.lineWidth = 12; g.beginPath(); g.ellipse(w / 2, ay + ah * 0.88, aw * 0.42, ah * 0.075, -0.03, 0, 7); g.stroke(); }
  if (st === "digit") { g.strokeStyle = "#e82020"; g.lineWidth = 10; g.beginPath(); g.arc(w * 0.66, ay + ah * 0.88, h * 0.04, 0, 7); g.stroke(); signText(g, "1 WRONG DIGIT!", w / 2, h * 0.27, h * 0.05, "#e82020", "#ffffff"); }
  if (st === "wrong") { g.save(); g.translate(w / 2, h * 0.26); g.rotate(-0.12); g.strokeStyle = "#e82020"; g.lineWidth = 10; g.strokeRect(-w * 0.4, -h * 0.05, w * 0.8, h * 0.1); signText(g, "WRONG NUMBER!", 0, 4, h * 0.055, "#e82020", null); g.restore(); }
}, { frame: false, glow: 0.35, parent: home, state: "", res: 2 });
newspaper.rotation.x = -PI / 2; newspaper.position.set(-0.7, 0.475, 1.05); newspaper.rotation.z = 0.12;
{
  const fl = mesh(new THREE.PlaneGeometry(20, 14), new THREE.MeshStandardMaterial({ map: T.wood, roughness: 0.8 }), false, true); fl.rotation.x = -PI / 2; home.add(fl);
  const back = mesh(new THREE.PlaneGeometry(20, 7), new THREE.MeshStandardMaterial({ map: T.paper, roughness: 0.9 })); back.position.set(0, 3.5, -3); home.add(back);
  for (const s of [-1, 1]) { const sd = mesh(new THREE.PlaneGeometry(12, 7), new THREE.MeshStandardMaterial({ map: T.paper, roughness: 0.9 })); sd.position.set(s * 4.5, 3.5, 0); sd.rotation.y = -s * PI / 2; home.add(sd); }
  const win = makeBoard(1.3, 1.3, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#0a1430"); gr.addColorStop(1, "#2a3a6a"); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = "#ffffff"; const r = mulberry(4); for (let k = 0; k < 70; k++) { g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 4, 0, 7); g.fill(); } g.fillStyle = "#e8f0ff"; g.fillRect(0, h * 0.85, w, h * 0.15); g.fillStyle = "#f4ecd8"; g.fillRect(w / 2 - 6, 0, 12, h); g.fillRect(0, h / 2 - 6, w, 12); }, { frame: true, frameMat: M.std(0xf4ecd8), glow: 0.8, parent: home });
  win.position.set(1.5, 2.0, -2.95);
  // tree
  const tm = M.std(0x2a7a3a, { roughness: 0.8 });
  for (let k = 0; k < 4; k++) { const c = mesh(new THREE.ConeGeometry(0.85 - k * 0.18, 0.9, 18), tm); c.position.set(-1.7, 0.75 + k * 0.5, -1.8); home.add(c); withOutline(c, 0.01); }
  cyl(0.1, 0.1, 0.35, M.std(0x6a4a2a), -1.7, 0.17, -1.8, home, 10);
  const star = glowSprite(0xffe060, 0.6, TEX.glowWhite, home); star.position.set(-1.7, 2.75, -1.8);
  const r = mulberry(9); for (let k = 0; k < 22; k++) { const y = 0.45 + r() * 1.9, rad = (0.82 - (y - 0.45) * 0.36) * 0.95, a = r() * PI * 2; const l = glowSprite([0xff4040, 0xffe060, 0x40a0ff, 0x60ff80][k % 4], 0.22, TEX.glowWhite, home); l.position.set(-1.7 + Math.cos(a) * rad, y, -1.8 + Math.sin(a) * rad); treeLights.push(l); }
  for (const [x, z, c] of [[-1.3, -1.2, 0xd82a2a], [-2.1, -1.3, 0x2a6ad8], [-1.75, -1.0, 0xe8c030]]) { const p = box(0.32, 0.26, 0.32, M.std(c), x, 0.13, z, home); withOutline(p, 0.006); box(0.34, 0.04, 0.06, MAT.gold, x, 0.27, z, home); }
  // side table, coffee table, armchair
  const st = box(0.5, 0.05, 0.5, MAT.woodDark, 0.6, 0.72, -0.2, home); withOutline(st, 0.006); for (const [x, z] of [[0.4, -0.4], [0.8, -0.4], [0.4, 0], [0.8, 0]]) cyl(0.025, 0.025, 0.7, MAT.woodDark, x, 0.35, z, home, 8);
  const ct = box(1.3, 0.05, 0.8, MAT.woodDark, -0.7, 0.44, 1.05, home); withOutline(ct, 0.006); for (const [x, z] of [[-1.25, 0.7], [-0.15, 0.7], [-1.25, 1.4], [-0.15, 1.4]]) cyl(0.03, 0.03, 0.42, MAT.woodDark, x, 0.21, z, home, 8);
  const arm = box(1.1, 0.5, 0.9, M.std(0x8a3a2a), 2.2, 0.3, -1.6, home); withOutline(arm, 0.008); box(1.1, 0.9, 0.2, M.std(0x8a3a2a), 2.2, 0.75, -2.0, home);
  const lampG = glowSprite(0xffd8a0, 2.4, TEX.glowWhite, home); lampG.position.set(2.8, 2.2, -2.4); lampG.material.opacity = 0.35;
}
const kidPh = makePhone(home, V(0.6, 0.745, -0.2), -0.3);
const KID = V(0.1, 0, 0.1);
const kid = own(makeStick({ shirt: 0x3a8ad8, buttons: 0xffffff, hat: "hair", hatColor: 0x8a5a2a, shoes: 0xe8e0d0, faceBase: { blush: true } }), home);
kid.root.scale.setScalar(0.75);
function kidAt(t, f, o = {}) {
  const tt = o.talk;
  poseAt(kid, KID, o.ry ?? -0.15, { rh: [0.24, 1.88, 0.12], lh: o.wave ? [-0.4, 2.1 + 0.06 * Math.sin(t * 10), 0.15] : [-0.28, 0.98, 0.12], nod: o.nod || 0, tilt: o.tilt ?? 0.08 });
  kid.root.position.copy(KID); kid.root.scale.setScalar(0.75);
  kidPh.inHand(kid, "r", 1.35, V(0.01, 0.0, 0));
  face(kid, t, 0.2, f);
  treeLights.forEach((l, k) => l.scale.setScalar(0.18 + 0.08 * Math.sin(t * 3 + k)));
}
const kidCam = (d, az = 0, el = 4, fov = 40) => FR(KID.clone().add(HP).add(V(0, 1.2, 0)), d + 0.9, az, el, fov);
function homeBase() { redrawBoard(newspaper, ""); }

// ================================================================== 3. snowy town at night (0,0,300)
const TP = V(0, 0, 300);
const town = new THREE.Group(); town.position.copy(TP); scene.add(town);
const TW = (x, y, z) => TP.clone().add(V(x, y, z));
const snowFlakes = [];
const flakeTex = TEX.glowWhite;
{
  const gnd = mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ map: T.snow, roughness: 0.9 }), false, true); gnd.rotation.x = -PI / 2; town.add(gnd);
  const mm = M.std(0x5a6488, { roughness: 0.9 }), cap2 = M.std(0xf4f8ff, { roughness: 0.8 });
  const r = mulberry(21);
  for (let k = 0; k < 9; k++) { const x = -60 + k * 15 + r() * 6, h = 14 + r() * 12; const m = mesh(new THREE.ConeGeometry(10 + r() * 6, h, 5), mm, false, false); m.position.set(x, h / 2 - 1, -70 - r() * 10); town.add(m); const c = mesh(new THREE.ConeGeometry((10 + 3) * 0.42, h * 0.38, 5), cap2, false, false); c.position.set(x, h - 1 - h * 0.19, -70 - r() * 10 + 0.5); c.position.z = m.position.z; town.add(c); }
  const moon = glowSprite(0xfff4d8, 8, TEX.glowWhite, town); moon.position.set(18, 30, -60);
  const moonD = mesh(new THREE.SphereGeometry(2, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff4dc, fog: false })); moonD.position.set(18, 30, -61); town.add(moonD);
  for (let k = 0; k < 140; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flakeTex, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0.85 })); s.userData = { x: -12 + r() * 24, z: -10 + r() * 16, y0: r() * 9, sp: 0.6 + r() * 0.6, ph: r() * 6 }; s.scale.setScalar(0.08 + r() * 0.08); town.add(s); snowFlakes.push(s); }
}
// houses along the street
const HOUSES = [-5.4, -1.8, 1.8, 5.4];
const houseCols = [0xc85a4a, 0x4a7ab8, 0xe8c060, 0x5a9a6a];
HOUSES.forEach((x, i) => {
  const g = new THREE.Group(); g.position.set(x, 0, -4); town.add(g);
  const b = box(3.0, 2.4, 2.6, M.std(houseCols[i], { roughness: 0.8 }), 0, 1.2, 0, g); withOutline(b, 0.012);
  const roof = mesh(new THREE.ConeGeometry(2.4, 1.4, 4), M.std(0x5a3a2a)); roof.rotation.y = PI / 4; roof.position.y = 3.1; roof.scale.set(1.0, 1, 0.85); g.add(roof); withOutline(roof, 0.012);
  const snowR = mesh(new THREE.ConeGeometry(2.0, 0.6, 4), M.std(0xf4f8ff)); snowR.rotation.y = PI / 4; snowR.position.y = 3.55; snowR.scale.set(1, 1, 0.85); g.add(snowR);
  for (const wx of [-0.8, 0.8]) { const w = box(0.6, 0.6, 0.04, M.std(0xffe8a0, { emissive: 0xffc860, emissiveIntensity: 0.9 }), wx, 1.5, 1.31, g); }
  box(0.6, 1.1, 0.04, M.std(0x4a2a1a), 0, 0.55, 1.31, g);
  const wr = mesh(new THREE.TorusGeometry(0.16, 0.05, 8, 16), M.std(0x2a7a3a)); wr.position.set(0, 0.85, 1.36); g.add(wr);
});
const townKids = HOUSES.map((x, i) => { const k = own(makeStick({ shirt: [0xe84a4a, 0x8a4ad8, 0x3ab87a, 0xf08a2a][i], hat: "cap", hatColor: [0x2a4ad8, 0xe8c030, 0xd82a2a, 0x2a2a6a][i], shoes: 0x3a2a1a, faceBase: { blush: true } }), town); k.root.scale.setScalar(0.72); return k; });
const townPh = HOUSES.map((x) => makePhone(town, V(x + 0.55, 0.0, -2.0), 0));
const townRings = HOUSES.map(() => label("RING!", 0.8, town, "#ff4a4a", "#ffffff", 0.52));
// the command-center building (for the time jump)
const bld = new THREE.Group(); bld.position.set(40, 0, -10); town.add(bld);
{
  const b = box(9, 3.2, 5, MAT.concrete, 0, 1.6, 0, bld); withOutline(b, 0.015);
  for (let k = 0; k < 7; k++) box(0.7, 0.6, 0.04, M.std(0xffe8a0, { emissive: 0xffc860, emissiveIntensity: 0.8 }), -3.6 + k * 1.2, 2.0, 2.52, bld);
  const sign = makeBoard(5.2, 0.7, (g, w, h) => { g.fillStyle = "#1a2438"; g.fillRect(0, 0, w, h); signText(g, "AIR DEFENSE COMMAND", w / 2, h / 2 + 4, h * 0.5, "#ffffff", null); }, { frame: true, frameMat: MAT.metal, glow: 0.6, parent: bld }); sign.position.set(0, 3.7, 2.4);
  const dish = mesh(new THREE.SphereGeometry(1.1, 20, 10, 0, PI * 2, 0, PI / 2), M.std(0xe8e8e8, { side: THREE.DoubleSide })); dish.rotation.x = PI * 0.7; dish.position.set(3.2, 5.6, -0.6); bld.add(dish); withOutline(dish, 0.01);
  cyl(0.1, 0.1, 1.8, MAT.metal, 3.2, 4.3, -0.6, bld, 8);
  const beacon = glowSprite(0xff3030, 0.8, TEX.glowWhite, bld); beacon.position.set(-3.8, 4.0, 0);
  bld.userData.dish = dish; bld.userData.beacon = beacon;
}
const lbl1955 = label("DECEMBER 1955", 2.2, town, "#ffffff", "#14213d", 0.44);
const lblCO = label("COLORADO SPRINGS", 2.4, town, "#ffd23f", "#14213d", 0.4);
// Santa's sleigh (for the ending)
const sleigh = new THREE.Group(); town.add(sleigh);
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
  const nose = mesh(new THREE.SphereGeometry(0.035, 8, 6), k === 7 ? M.std(0xff2020, { emissive: 0xff2020, emissiveIntensity: 1 }) : MAT.dark); nose.position.set(0.53, 0.64, 0); g.add(nose);
  for (const z of [-0.05, 0.05]) { const a = cyl(0.012, 0.012, 0.25, MAT.gold, 0.36, 0.82, z * 2, g, 6); a.rotation.z = 0.3; a.rotation.x = z * 6; }
  const legs = []; for (const x of [-0.18, 0.18]) for (const z of [-0.08, 0.08]) legs.push(cyl(0.025, 0.02, 0.32, bm, x, 0.16, z, g, 6));
  deer.push({ g, legs, k });
}
for (const z of [-0.32, 0.32]) { const geo = new THREE.BufferGeometry().setFromPoints([V(0.6, 0.55, z * 0.8), V(4.8, 0.7, z)]); sleigh.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xe8b030 }))); }
function townBase(t) {
  sleigh.visible = false; townKids.forEach((k) => (k.root.visible = false)); townRings.forEach((b) => (b.visible = false)); [lbl1955, lblCO].forEach((b) => (b.visible = false));
  townPh.forEach((p) => { p.base.visible = false; p.hs.visible = false; p.cord.visible = false; });
  snowFlakes.forEach((s) => { const d = s.userData; s.position.set(d.x + 0.3 * Math.sin(t * 0.8 + d.ph), ((d.y0 - t * d.sp) % 9 + 9) % 9, d.z); });
  bld.userData.dish.rotation.z = t * 0.6; bld.userData.beacon.scale.setScalar(Math.sin(t * 6) > 0 ? 0.9 : 0.2);
}
function sleighAt(t, pos, ry, wave = true, wink = false) {
  sleigh.visible = true; sleigh.position.copy(pos).sub(TP); sleigh.rotation.set(0, ry, 0);
  deer.forEach((d) => { d.g.position.y = 0.35 + 0.06 * Math.sin(t * 6 + d.k); d.legs.forEach((l, i) => (l.rotation.z = 0.5 * Math.sin(t * 10 + d.k + i * PI))); });
  poseAt(santaC, V(0.05, 0.12, -0.08), 0, SEAT({ hipY: 0.5, lf: [-0.13, 0.2, 0.2], rf: [0.13, 0.2, 0.2], lh: [-0.3, 0.95, 0.25], rh: wave ? [0.45, 1.85 + 0.08 * Math.sin(t * 9), 0.15] : [0.3, 1.0, 0.25] }));
  face(santaC, t, 0.4, wink ? { eyes: "wink", mouth: "grin", brow: 0.6, blush: true } : { eyes: "happy", mouth: "grin", brow: 0.6, blush: true });
}

// ================================================================== 4. today's tracking room (-300,0,0)
const MP = V(-300, 0, 0);
const mod = new THREE.Group(); mod.position.copy(MP); scene.add(mod);
const MW = (x, y, z) => MP.clone().add(V(x, y, z));
const tracker = makeBoard(7.2, 3.6, (g, w, h, st) => {
  const u = (+st || 0) / 100;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, "#06122a"); gr.addColorStop(1, "#0c2450"); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(90,170,255,0.25)"; g.lineWidth = 2; for (let x = 0; x < w; x += w / 16) { g.beginPath(); g.moveTo(x, h * 0.16); g.lineTo(x, h); g.stroke(); } for (let y = h * 0.16; y < h; y += h / 9) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  const r = mulberry(31); g.fillStyle = "#1e5a8a"; for (let k = 0; k < 9; k++) { const cx = r() * w, cy = h * (0.3 + r() * 0.6); for (let j = 0; j < 7; j++) { g.beginPath(); g.ellipse(cx + (r() - 0.5) * 200, cy + (r() - 0.5) * 90, 40 + r() * 70, 20 + r() * 40, 0, 0, 7); g.fill(); } }
  // route
  const P0 = [w * 0.92, h * 0.34], P1 = [w * 0.5, h * 0.2], P2 = [w * 0.1, h * 0.6];
  const at = (s) => [(1 - s) ** 2 * P0[0] + 2 * (1 - s) * s * P1[0] + s * s * P2[0], (1 - s) ** 2 * P0[1] + 2 * (1 - s) * s * P1[1] + s * s * P2[1]];
  g.strokeStyle = "#ffd23f"; g.lineWidth = 8; g.setLineDash([20, 14]); g.beginPath(); for (let s = 0; s <= u; s += 0.01) { const [x, y] = at(s); s ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.setLineDash([]);
  const [sx, sy] = at(u); g.fillStyle = "#ff3030"; g.beginPath(); g.arc(sx, sy, 34, 0, 7); g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = 7; g.stroke();
  signText(g, "🎅", sx, sy + 2, 44, "#ffffff", null);
  g.fillStyle = "#c82020"; g.fillRect(0, 0, w, h * 0.16); signText(g, "TRACKING SANTA · LIVE", w / 2, h * 0.085, h * 0.09, "#ffffff", null);
}, { frame: true, frameMat: MAT.dark, glow: 0.95, parent: mod, state: "0" });
tracker.position.set(0, 3.1, -4.2);
const counter = makeBoard(2.6, 0.62, (g, w, h, st) => {
  g.fillStyle = "#14213d"; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 40); g.fill(); g.lineWidth = 10; g.strokeStyle = "#ffd23f"; g.stroke();
  signText(g, (st || "0") + " CALLS", w / 2, h / 2 + 5, h * 0.5, "#ffd23f", null);
}, { frame: false, glow: 0.9, transparent: true, parent: mod, state: "0" });
counter.position.set(0, 2.55, -1.2); counter.scale.setScalar(0.75);
{
  const fl = mesh(new THREE.PlaneGeometry(30, 20), new THREE.MeshStandardMaterial({ map: T.carpet, roughness: 1 }), false, true); fl.rotation.x = -PI / 2; mod.add(fl);
  const back = mesh(new THREE.PlaneGeometry(30, 8), M.std(0x1a2440, { roughness: 0.9 })); back.position.set(0, 4, -4.4); mod.add(back);
  for (const s of [-1, 1]) { const sd = mesh(new THREE.PlaneGeometry(14, 8), M.std(0x1a2440, { roughness: 0.9 })); sd.position.set(s * 6.5, 4, 0); sd.rotation.y = -s * PI / 2; mod.add(sd); }
  for (const x of [-1.9, 0, 1.9]) { const d = box(1.6, 0.06, 0.7, MAT.modDesk, x, 0.76, -0.45, mod); withOutline(d, 0.006); for (const s of [-1, 1]) box(0.05, 0.74, 0.6, MAT.metal, x + s * 0.75, 0.37, -0.45, mod); const mon = box(0.5, 0.32, 0.03, MAT.dark, x + 0.4, 1.0, -0.6, mod); }
  for (let k = 0; k < 10; k++) { const l = glowSprite([0xff4040, 0x40ff80, 0xffe060][k % 3], 0.3, TEX.glowWhite, mod); l.position.set(-5 + k * 1.1, 5.2 + 0.2 * Math.sin(k), -4.1); }
}
const VOL = [V(-1.9, 0, -1.1), V(0, 0, -1.1), V(1.9, 0, -1.1)];
const vols = VOL.map((p, i) => {
  const ch = own(makeStick({ shirt: [0x2a6a3a, 0x3a5a9a, 0x8a3a6a][i], collar: true, hat: "hair", hatColor: [0x3a2a1a, 0xc8a050, 0x1a1a1a][i], shoes: 0x1a1a1a, faceBase: { browCol: "#2a1a10", browW: 12 } }), mod);
  const hatG = santaHat(ch.headG); hatG.visible = true;
  const band = mesh(new THREE.TorusGeometry(HEAD_R * 1.03, 0.018, 6, 24, PI), MAT.dark); ch.headG.add(band);
  for (const s of [-1, 1]) { const e = cyl(0.07, 0.07, 0.05, MAT.dark, s * HEAD_R * 1.02, 0, 0, ch.headG, 14); e.rotation.z = PI / 2; }
  const boom = box(0.015, 0.015, 0.34, MAT.dark, -HEAD_R * 0.9, -HEAD_R * 0.3, 0.17, ch.headG); boom.rotation.y = 0.75;
  return ch;
});
function modBase(t, prog = 0) { redrawBoard(tracker, String(Math.round(prog * 100))); }
function volsAt(t, talk = true) {
  vols.forEach((v, i) => {
    poseAt(v, VOL[i], (i - 1) * -0.12, SEAT({ lh: [-0.28, 0.9, 0.36], rh: [0.28 + 0.03 * Math.sin(t * 7 + i), 0.9, 0.36] }));
    const tk = talk && Math.floor(t * 3 + i) % 3 !== 0;
    face(v, t, 0.7 + i, { eyes: "happy", mouth: tk ? (Math.floor(t * 9 + i) % 2 ? "talkA" : "grin") : "grin", brow: 0.5 });
  });
}

// ================================================================== story times
const CUT = (n) => LS(n) - 0.1;
const tSanta1 = wt("santa", 1), tPhone1 = wt("phone", 1), tNuclear = wt("nuclear", 1);
const tTop2 = wt("topsecret", 2), tRinging = wt("ringing", 2);
const tKid3 = wt("kid", 3), tSanta3 = wt("santa", 3);
const t1955 = wt("1955", 4), tInside = wt("inside", 4), tColorado = wt("colorado", 4);
const tHarry = wt("harry", 5), tSkies = wt("skies", 5), tSoviet = wt("soviet", 5);
const tReally6 = wt("really", 6);
const tPrank = wt("prank", 7), tHangs = wt("hangs", 7);
const tThroat = wt("throat", 8), tHo = wt("ho", 8);
const tRings9 = wt("rings", 9), tAg1 = wt("again", 9, "start", 0), tAg2 = wt("again", 9, "start", 1), tAg3 = wt("again", 9, "start", 2);
const tNews = wt("newspaper", 10), tNumber = wt("number", 10), tWrong10 = wt("wrong", 10);
const tKid11 = wt("kid", 11), tTown = wt("town", 11), tMilitary = wt("military", 11);
const tStare = wt("stare", 12);
const tHunting = wt("hunting", 13), tSanta13 = wt("santa", 13);
const tCalm = wt("calm", 14);
const tRadar = wt("radar", 15);
const tSilly = wt("silly", 16), tNew = wt("new", 16);
const tCalling17 = wt("calling", 17), tEvery17 = wt("every", 17);
const tNorad = wt("norad", 18), tSanta18 = wt("santa", 18);
const tHundred = wt("hundred", 19), tNight = wt("night", 19);
const tDigit = wt("digit", 20), tColonel20 = wt("colonel", 20), tHang20 = wt("hang", 20);
const tRings21 = wt("rings", 21);
const tPanic = wt("panic", 22), tKid22 = wt("kid", 22), tSanta22 = wt("santa", 22);

// ================================================================== shots: command center
// 1a / 1c / 2c / 21: the red phone
const redClose = (d, az, el = 26, fov = 40) => phoneCam(redPh, d, az, el, fov);
const rig1a = makeRig([{ t: -0.1, c: redClose(1.3, 10, 22) }, { t: tSanta1, c: redClose(0.95, 6, 24) }]);
function setup1a(t) { hqBase(); shoupAt(t, { eyes: "dot", mouth: "flat" }, { ringT: 0 }); return { ...zoomIn(rig1a(t), t, -0.1, 0.22, 0.4), mood: "hqRed", center: SH, shadow: 3 }; }
const rig1b = makeRig([{ t: tSanta1 - 0.15, c: shHat(1.95, 10, 4) }, { t: tPhone1, c: shHat(1.65, 6, 4) }]);
function setup1b(t) {
  hqBase(); shoupAt(t, { eyes: "happy", mouth: talking(t, tSanta1, tPhone1 - 0.05) || "grin", brow: 0.6, blush: true }, { phone: "ear", tilt: 0.1 });
  shoupHat.visible = true; shoupHat.scale.setScalar(Math.max(0.01, popIn(t, tSanta1 - 0.05, 0.25)));
  return { ...punch(rig1b(t), t, tSanta1 - 0.04, 0.12, 0.12), mood: "hq", center: SH, shadow: 3 };
}
const rig1c = makeRig([{ t: tPhone1 - 0.15, c: redClose(1.6, -14, 18) }, { t: tNuclear, c: redClose(1.2, -8, 20) }]);
function setup1c(t) { hqBase(); shoupAt(t, { eyes: "dot", mouth: "flat" }, { ringT: tPhone1 - 0.1 }); return { ...zoomIn(rig1c(t), t, tPhone1 - 0.1, 0.18, 0.25), mood: "hqRed", center: SH, shadow: 3 }; }
const rig1d = makeRig([{ t: tNuclear - 0.15, c: FR(V(0, 2.95, -4.2), 6.8, 0, 2, 50) }, { t: CUT(2) + 0.1, c: FR(V(0, 2.95, -4.2), 6.0, 0, 2, 50) }]);
function setup1d(t) { hqBase("bombers"); shoupAt(t, { eyes: "wide", mouth: "o" }); return { ...zoomIn(rig1d(t), t, tNuclear - 0.1, 0.18, 0.2), mood: "hqRed", center: V(0, 0, -2), shadow: 8 }; }
// 2a: officer shouts it
const rig2a = makeRig([{ t: CUT(2) - 0.1, c: offCam(0, 1.3, 12, 3) }, { t: tTop2, c: offCam(0, 1.05, 6, 3) }]);
function setup2a(t) { hqBase(); offAt(t, 0, { eyes: "wide", mouth: talking(t, LS(2), LE(2)) ? "shout" : "o", brow: 1.0, sweat: true }, { point: true, ry: 0.5 }); shoupAt(t, { eyes: "wide", mouth: "o" }, { ringT: LS(2) }); return { ...zoomIn(rig2a(t), t, CUT(2), 0.16, 0.2), mood: "hqRed", center: SH, shadow: 4 }; }
// 2b: Shoup's head snaps toward the phone
const rig2b = makeRig([{ t: tTop2 - 0.15, c: shCam(1.6, -10, 4) }, { t: tRinging, c: shCam(1.3, -6, 4) }]);
function setup2b(t) { hqBase(); shoupAt(t, { eyes: "wide", mouth: "o", brow: 0.9, look: { x: 0.7, y: -0.3 } }, { ringT: tTop2 - 0.1, turn: 0.35 * sstep(tTop2 - 0.1, tTop2 + 0.15, t), nod: 0.12 }); return { ...punch(rig2b(t), t, tTop2 - 0.04, 0.1, 0.1), mood: "hqRed", center: SH, shadow: 3 }; }
// 2c: the red phone, ringing hard
const rig2c = makeRig([{ t: tRinging - 0.15, c: redClose(1.1, 16, 24) }, { t: CUT(3) + 0.1, c: redClose(0.85, 10, 26) }]);
function setup2c(t) {
  hqBase(); shoupAt(t, { eyes: "wide", mouth: "o" }, { ringT: tRinging - 0.12 });
  return { ...punch(rig2c(t), t, tRinging - 0.04, 0.14, 0.1), mood: "hqRed", center: SH, shadow: 3 };
}
// 3b: Shoup on the line, stunned
const rig3b = makeRig([{ t: tSanta3 - 0.15, c: shCam(1.35, 8, 3) }, { t: CUT(4) + 0.1, c: shCam(1.1, 4, 3) }]);
function setup3b(t) { hqBase(); shoupAt(t, { eyes: "wide", mouth: "o", brow: 1.0 }, { phone: "ear", nod: -0.04 }); return { ...punch(rig3b(t), t, tSanta3 - 0.04, 0.12, 0.1), mood: "hq", center: SH, shadow: 3 }; }
// 4b: the command center, wide
const rig4b = makeRig([{ t: tInside - 0.15, c: FR(V(0, 2.1, -1.4), 9.6, 8, 12, 50) }, { t: CUT(5) + 0.1, c: FR(V(0, 2.1, -1.4), 7.8, 2, 10, 48) }]);
function setup4b(t) {
  hqBase(); shoupAt(t, { eyes: "dot", mouth: "flat", look: { x: 0, y: -0.5 } }, { nod: 0.15 });
  offAt(t, 0, { eyes: "dot", mouth: "flat", look: { x: 0, y: -0.4 } }, { ry: PI }); offAt(t, 1, { eyes: "dot", mouth: "flat" }, { ry: PI + 0.3 }); offAt(t, 2, { eyes: "dot", mouth: "flat" }, { ry: 0.5 });
  return { ...zoomIn(rig4b(t), t, tInside - 0.1, 0.16, 0.25), mood: "hq", center: V(0, 0, -1), shadow: 9 };
}
// 5a: Colonel Harry Shoup
const rig5a = makeRig([{ t: CUT(5) - 0.1, c: shCam(2.5, 14, 6) }, { t: tSkies, c: shCam(2.0, 8, 5) }, { t: tSoviet, c: shCam(1.85, 6, 5) }]);
function setup5a(t) {
  hqBase(); shoupAt(t, { eyes: "squint", mouth: "flat", brow: -0.3, look: { x: 0, y: 0.5 } }, { nod: -0.08, lh: [-0.1, 1.05, 0.35] });
  showPop(lblShoup, t, tHarry - 0.05, 0.46); lblShoup.position.set(0, 2.3, 0.3); lblShoup.lookAt(rig5a(t).pos);
  return { ...rig5a(t), mood: "hq", center: SH, shadow: 3 };
}
// 5b: radar scope, bombers
const rig5b = makeRig([{ t: tSoviet - 0.15, c: FR(V(4.6, 2.9, -4.15), 2.6, -6, 0, 44) }, { t: CUT(6) + 0.1, c: FR(V(4.6, 2.9, -4.15), 2.05, -2, 0, 44) }]);
function setup5b(t) { hqBase(); scopeAt(t, "b"); return { ...zoomIn(rig5b(t), t, tSoviet - 0.1, 0.18, 0.2), mood: "hqRed", center: V(4, 0, -3), shadow: 4 }; }
// 7: "a prank" -> almost hangs up
const rig7 = makeRig([{ t: CUT(7) - 0.1, c: shCam(1.5, -10, 3) }, { t: tHangs, c: shCam(1.25, -6, 3) }, { t: CUT(8) + 0.1, c: shCam(1.35, -4, 3) }]);
function setup7(t) {
  hqBase(); const u = sstep(tHangs - 0.2, LE(7), t);
  shoupAt(t, t > tPrank - 0.1 ? { eyes: "smug", mouth: "frown", brow: -0.6 } : { eyes: "squint", mouth: "flat", brow: -0.2 }, u > 0.01 ? { phone: "low", lowU: u } : { phone: "ear" });
  return { ...punch(rig7(t), t, tPrank - 0.04, 0.1, 0.1), mood: "hq", center: SH, shadow: 3 };
}
// 8: clears throat... "Ho ho ho!"
const rig8 = makeRig([{ t: CUT(8) - 0.1, c: shCam(1.6, 8, 3) }, { t: tHo, c: shHat(1.75, 4, 4) }, { t: CUT(9) + 0.1, c: shHat(1.6, 2, 4) }]);
function setup8(t) {
  hqBase(); const ho = t > tHo - 0.08;
  shoupAt(t, ho ? { eyes: "happy", mouth: talking(t, tHo, LE(8)) ? "grin" : "grin", brow: 0.7, blush: true } : t > tThroat - 0.3 ? { eyes: "closed", mouth: "flat", brow: 0.2 } : { eyes: "dot", mouth: "flat", brow: 0.2 },
    { phone: ho || t < tThroat - 0.4 ? "ear" : "ear", fist: !ho && t > tThroat - 0.4, nod: ho ? -0.1 + 0.08 * Math.abs(Math.sin((t - tHo) * 14)) : 0, tilt: ho ? 0.12 : 0 });
  if (ho) { shoupHat.visible = true; shoupHat.scale.setScalar(Math.max(0.01, popIn(t, tHo - 0.05, 0.3))); burst(sparkHQ, t, tHo - 0.05, V(0, 2.1, 0.1), { life: 0.8, spread: 0.6, rise: 0.4, size: 0.08, op: 1, stagger: 0.3 }); }
  return { ...punch(punch(rig8(t), t, tHo - 0.04, 0.16, 0.1), t, wt("ho", 8, "start", 2) - 0.04, 0.06, 0.1), mood: "hq", center: SH, shadow: 3 };
}
// 9a-d: the phones keep ringing
const rig9a = makeRig([{ t: CUT(9) - 0.1, c: FR(V(-0.1, 1.15, 0.5), 3.0, 6, 14, 44) }, { t: tAg1, c: FR(V(-0.1, 1.15, 0.5), 2.6, 2, 14, 44) }]);
function setup9a(t) {
  hqBase(); shoupAt(t, { eyes: t > tRings9 ? "wide" : "happy", mouth: t > tRings9 ? "o" : "smile", brow: 0.8, look: { x: -0.6, y: -0.4 } }, { ringT: -1, turn: t > tRings9 ? 0.3 : 0 });
  deskPh.forEach((p) => p.rest(t, tRings9 - 0.05));
  showPop(hqRings[1], t, tRings9 - 0.05, 0.4); hqRings[1].position.copy(deskPh[0].pos).add(V(-0.15, 0.6, 0)); hqRings[1].lookAt(rig9a(t).pos);
  return { ...punch(rig9a(t), t, tRings9 - 0.04, 0.1, 0.1), mood: "hq", center: SH, shadow: 4 };
}
const rig9b = makeRig([{ t: tAg1 - 0.15, c: offCam(0, 1.9, 14, 6) }, { t: tAg2, c: offCam(0, 1.6, 10, 6) }]);
function setup9b(t) {
  hqBase(); offAt(t, 0, { eyes: "wide", mouth: "o", brow: 0.9, look: { x: 0.4, y: -0.5 } }, { ringT: tAg1 - 0.1, ry: 0.2 });
  showPop(hqRings[2], t, tAg1 - 0.05, 0.42); hqRings[2].position.copy(OFF[0]).add(V(0.3, 2.28, 0.3)); hqRings[2].lookAt(rig9b(t).pos);
  return { ...punch(rig9b(t), t, tAg1 - 0.04, 0.1, 0.1), mood: "hq", center: OFF[0], shadow: 4 };
}
const rig9c = makeRig([{ t: tAg2 - 0.15, c: offCam(1, 1.9, -14, 6) }, { t: tAg3, c: offCam(1, 1.6, -10, 6) }]);
function setup9c(t) {
  hqBase(); offAt(t, 1, { eyes: "wide", mouth: "o", brow: 0.9, sweat: true, look: { x: -0.4, y: -0.5 } }, { ringT: tAg2 - 0.1, ry: -0.2 });
  showPop(hqRings[3], t, tAg2 - 0.05, 0.42); hqRings[3].position.copy(OFF[1]).add(V(-0.3, 2.28, 0.3)); hqRings[3].lookAt(rig9c(t).pos);
  return { ...punch(rig9c(t), t, tAg2 - 0.04, 0.1, 0.1), mood: "hq", center: OFF[1], shadow: 4 };
}
// wide: everybody on a phone
function allOnPhones(t) {
  shoupAt(t, { eyes: "happy", mouth: talking(t, 0, 1e9) || "grin", brow: 0.6 }, { phone: "ear" });
  offAt(t, 0, { eyes: "wide", mouth: "o", sweat: true }, { phone: true, ry: 0.3 }); offAt(t, 1, { eyes: "wide", mouth: "talkB", sweat: true }, { phone: true, ry: -0.3 }); offAt(t, 2, { eyes: "squint", mouth: "wavy" }, { phone: true, ry: 0.6 });
  deskPh.forEach((p) => p.rest(t, 0));
  [[0, deskPh[0].pos, 0.55], [1, OFF[0].clone().add(V(0, 2.4, 0)), 0.5], [2, OFF[1].clone().add(V(0, 2.4, 0)), 0.5], [3, OFF[2].clone().add(V(0, 2.4, 0)), 0.5]].forEach(([k, p, s]) => { hqRings[k].visible = true; hqRings[k].scale.setScalar(s * (1 + 0.08 * Math.sin(t * 20 + k))); hqRings[k].position.copy(p).add(k === 0 ? V(-0.2, 0.7, 0) : V(0, 0, 0)); });
}
const rig9d = makeRig([{ t: tAg3 - 0.15, c: FR(V(-0.6, 1.6, -0.6), 7.2, 4, 10, 50) }, { t: CUT(10) + 0.1, c: FR(V(-0.6, 1.6, -0.6), 6.2, 0, 10, 48) }]);
function setup9d(t) { hqBase(); allOnPhones(t); hqRings.forEach((b) => b.lookAt(rig9d(t).pos)); return { ...zoomIn(rig9d(t), t, tAg3 - 0.1, 0.16, 0.2), mood: "hq", center: V(0, 0, -1), shadow: 9 }; }
const rig11b = makeRig([{ t: tMilitary - 0.15, c: FR(V(-0.6, 1.6, -0.6), 7.6, -6, 12, 50) }, { t: CUT(12) + 0.1, c: FR(V(-0.6, 1.6, -0.6), 6.6, -2, 12, 48) }]);
function setup11b(t) { hqBase(); allOnPhones(t); hqRings.forEach((b) => b.lookAt(rig11b(t).pos)); return { ...zoomIn(rig11b(t), t, tMilitary - 0.1, 0.18, 0.2), mood: "hq", center: V(0, 0, -1), shadow: 9 }; }
// 12: officers stare at the colonel
const rig12 = makeRig([{ t: CUT(12) - 0.1, c: FR(V(0, 1.75, -0.9), 5.2, 0, 6, 46) }, { t: CUT(13) + 0.1, c: FR(V(0, 1.75, -0.9), 4.4, 0, 6, 44) }]);
function setup12(t) {
  hqBase(); shoupAt(t, { eyes: "happy", mouth: talking(t, LS(12), LE(12) + 0.5) || "grin", brow: 0.6 }, { phone: "ear" }); shoupHat.visible = true; shoupHat.scale.setScalar(1);
  const st = t > tStare - 0.2;
  offAt(t, 0, st ? { eyes: "squint", mouth: "flat", brow: -0.4, look: { x: 0.6, y: -0.3 } } : { eyes: "dot", mouth: "flat" }, { pos: V(-0.85, 0, -1.4), ry: st ? 0.55 : 0.2 });
  offAt(t, 1, st ? { eyes: "squint", mouth: "flat", brow: -0.4, look: { x: -0.6, y: -0.3 } } : { eyes: "dot", mouth: "flat" }, { pos: V(0.85, 0, -1.4), ry: st ? -0.55 : -0.2 });
  return { ...punch(rig12(t), t, tStare - 0.04, 0.1, 0.1), mood: "hq", center: V(0, 0, -0.5), shadow: 6 };
}
// 13: "We're hunting bombers, and you're playing Santa?!"
const rig13 = makeRig([{ t: CUT(13) - 0.1, c: offCam(0, 1.45, 16, 3) }, { t: tSanta13, c: offCam(0, 1.1, 10, 3) }, { t: CUT(14) + 0.1, c: offCam(0, 1.0, 8, 3) }]);
function setup13(t) { hqBase(); offAt(t, 0, { eyes: "wide", mouth: talking(t, LS(13), LE(13)) ? (Math.floor(t * 9) % 2 ? "shout" : "o") : "shout", brow: 1.0, sweat: true, look: { x: 0.5, y: -0.2 } }, { point: true, ry: 0.55 }); return { ...punch(rig13(t), t, tSanta13 - 0.04, 0.16, 0.1), mood: "hq", center: OFF[0], shadow: 4 }; }
// 14 / 15a: Shoup stays calm
const rig14 = makeRig([{ t: CUT(14) - 0.1, c: shHat(2.1, 10, 4) }, { t: CUT(15) + 0.1, c: shHat(1.75, 6, 4) }]);
function setup14(t) { hqBase(); shoupAt(t, t > tCalm - 0.15 ? { eyes: "closed", mouth: "smile", brow: 0.1 } : { eyes: "dot", mouth: "smile" }, { phone: "ear" }); shoupHat.visible = true; shoupHat.scale.setScalar(1); return { ...punch(rig14(t), t, tCalm - 0.04, 0.08, 0.15), mood: "hq", center: SH, shadow: 3 }; }
const rig15a = makeRig([{ t: CUT(15) - 0.1, c: shHat(1.7, -6, 4) }, { t: tRadar, c: shHat(1.5, -4, 4) }]);
function setup15a(t) { hqBase(); shoupAt(t, { eyes: "smug", mouth: talking(t, LS(15), LE(15)) || "smirk", brow: -0.1 }, { phone: "ear", tilt: -0.05 }); shoupHat.visible = true; shoupHat.scale.setScalar(1); return { ...rig15a(t), mood: "hq", center: SH, shadow: 3 }; }
// 15b: Santa goes up on the big map
const rig15b = makeRig([{ t: tRadar - 0.15, c: FR(V(0, 3.45, -4.2), 4.6, 0, 0, 48) }, { t: CUT(16) + 0.1, c: FR(V(0, 3.45, -4.2), 4.0, 0, 0, 48) }]);
function setup15b(t) { hqBase("santa"); return { ...punch(rig15b(t), t, tRadar - 0.04, 0.12, 0.12), mood: "hq", center: V(0, 0, -3), shadow: 6 }; }
// 16: the smug doubter and the calendar
const rig16 = makeRig([{ t: CUT(16) - 0.1, c: FR(V(2.8, 1.9, -1.8), 4.4, -6, 4, 44) }, { t: CUT(17) + 0.1, c: FR(V(2.8, 1.9, -1.8), 4.0, -3, 4, 44) }]);
function setup16(t) {
  hqBase(); offAt(t, 1, { eyes: "smug", mouth: "smirk", brow: 0.3, look: { x: -0.3, y: 0 } }, { cross: true, ry: -0.35 });
  redrawBoard(calendar, t > tNew - 0.05 ? "JAN|1|1956" : "DEC|25|1955");
  return { ...punch(rig16(t), t, tNew - 0.04, 0.08, 0.1), mood: "hq", center: OFF[1], shadow: 4 };
}
// 17: the calendar keeps flipping, Christmas after Christmas
const rig17 = makeRig([{ t: CUT(17) - 0.1, c: FR(V(3.2, 2.1, -2.24), 3.6, -4, 2, 40) }, { t: CUT(18) + 0.1, c: FR(V(3.2, 2.1, -2.24), 3.3, -2, 2, 40) }]);
function setup17(t) {
  hqBase(); const u = clamp((t - LS(17)) / (LE(17) + 0.3 - LS(17)));
  const yr = t < tEvery17 - 0.1 ? 1956 + Math.floor(clamp((t - LS(17)) / (tEvery17 - LS(17))) * 4) : Math.min(2025, 1960 + Math.floor(Math.pow(clamp((t - tEvery17 + 0.1) / (LE(17) - tEvery17)), 1.3) * 65));
  redrawBoard(calendar, "DEC|24|" + yr);
  return { ...rig17(t), mood: "hq", center: V(3, 0, -2), shadow: 4, _u: u };
}
// 20b: the colonel who didn't hang up
const rig20b = makeRig([{ t: tColonel20 - 0.15, c: shHat(2.4, 12, 5) }, { t: CUT(21) + 0.1, c: shHat(2.0, 6, 5) }]);
function setup20b(t) {
  hqBase(); shoupAt(t, { eyes: "happy", mouth: "grin", brow: 0.6, blush: true }, { phone: "ear", tilt: 0.08 }); shoupHat.visible = true; shoupHat.scale.setScalar(1);
  showPop(lblFirst, t, tHang20 - 0.05, 0.36); lblFirst.position.set(0.22, 2.58, 0.3); lblFirst.lookAt(rig20b(t).pos);
  return { ...zoomIn(rig20b(t), t, tColonel20 - 0.1, 0.12, 0.2), mood: "hq", center: SH, shadow: 3 };
}
// 21: the line rings again (the loop back to the hook)
const rig21 = makeRig([{ t: CUT(21) - 0.1, c: redClose(1.5, -12, 22) }, { t: tRings21, c: redClose(1.25, -6, 24) }, { t: CUT(22) + 0.1, c: redClose(1.15, -4, 24) }]);
function setup21(t) {
  hqBase(); shoupAt(t, { eyes: "dot", mouth: "flat" }, { ringT: tRings21 - 0.08 });
  showPop(hqRings[0], t, tRings21 - 0.05, 0.17); hqRings[0].position.copy(redPh.pos).add(V(-0.12, 0.36, 0.05)); hqRings[0].lookAt(rig21(t).pos); hqRings[0].rotation.z += 0.12 * Math.sin(t * 30);
  return { ...punch(rig21(t), t, tRings21 - 0.04, 0.12, 0.1), mood: t > tRings21 - 0.05 ? "hqRed" : "hq", center: SH, shadow: 3 };
}

// ================================================================== shots: the kid's living room
const rig3a = makeRig([{ t: CUT(3) - 0.1, c: kidCam(1.5, -10, 3) }, { t: tSanta3, c: kidCam(1.2, -6, 3) }]);
function setup3a(t) { homeBase(); kidAt(t, { eyes: "big", mouth: talking(t, tKid3, LE(3)) || "smile", brow: 0.7, look: { x: 0.2, y: -0.1 } }); return { ...zoomIn(rig3a(t), t, CUT(3), 0.14, 0.25), mood: "home", center: HP, shadow: 4 }; }
const rig6 = makeRig([{ t: CUT(6) - 0.1, c: kidCam(1.2, 8, 2) }, { t: CUT(7) + 0.1, c: kidCam(0.95, 4, 2) }]);
function setup6(t) { homeBase(); kidAt(t, { eyes: "big", mouth: talking(t, LS(6), LE(6)) || "o", brow: 0.9, look: { x: -0.2, y: 0.1 } }, { nod: -0.05 }); return { ...punch(rig6(t), t, tReally6 - 0.04, 0.08, 0.12), mood: "home", center: HP, shadow: 4 }; }
const rig10 = makeRig([{ t: CUT(10) - 0.1, c: FR(HW(-0.7, 0.48, 1.05), 2.2, 6, 76, 44) }, { t: tNumber, c: FR(HW(-0.7, 0.48, 1.12), 1.9, 4, 80, 42) }, { t: CUT(11) + 0.1, c: FR(HW(-0.7, 0.48, 1.12), 1.8, 4, 80, 42) }]);
function setup10(t) { homeBase(); kid.root.visible = false; redrawBoard(newspaper, t > tWrong10 - 0.05 ? "wrong" : t > tNumber - 0.05 ? "circle" : ""); return { ...punch(punch(rig10(t), t, tNumber - 0.04, 0.08, 0.1), t, tWrong10 - 0.04, 0.12, 0.1), mood: "home", center: HP, shadow: 4 }; }
const rig20a = makeRig([{ t: CUT(20) - 0.1, c: FR(HW(-0.7, 0.48, 1.12), 2.1, -6, 80, 42) }, { t: tDigit, c: FR(HW(-0.7, 0.48, 1.12), 1.8, -2, 82, 42) }]);
function setup20a(t) { homeBase(); kid.root.visible = false; redrawBoard(newspaper, t > tDigit - 0.05 ? "digit" : "circle"); return { ...punch(rig20a(t), t, tDigit - 0.04, 0.12, 0.1), mood: "home", center: HP, shadow: 4 }; }
const rig22a = makeRig([{ t: CUT(22) - 0.1, c: kidCam(1.4, -8, 3) }, { t: tKid22, c: kidCam(1.1, -4, 3) }]);
function setup22a(t) { homeBase(); kidAt(t, { eyes: t > tKid22 ? "happy" : "big", mouth: t > tKid22 ? "grin" : (talking(t, LS(22), tKid22) || "smile"), brow: 0.7 }, { wave: t > tKid22 }); return { ...punch(rig22a(t), t, tPanic - 0.04, 0.08, 0.1), mood: "home", center: HP, shadow: 4 }; }

// ================================================================== shots: the town
const rig4a = makeRig([{ t: CUT(4) - 0.2, c: FR(TW(40, 3.4, -10), 25, -18, 6, 46) }, { t: tInside, c: FR(TW(40, 3.4, -10), 22, -12, 6, 46) }]);
function setup4a(t) {
  townBase(t);
  showPop(lbl1955, t, t1955 - 0.05, 2.2); lbl1955.position.set(40, 9.6, -6); lbl1955.lookAt(rig4a(t).pos);
  showPop(lblCO, t, t1955 + 0.25, 1.8); lblCO.position.set(40, 8.2, -6); lblCO.lookAt(rig4a(t).pos);
  return { ...rig4a(t), mood: "town", center: TW(40, 0, -10), shadow: 14 };
}
const rig11a = makeRig([{ t: CUT(11) - 0.1, c: FR(TW(0.6, 1.5, -2.0), 8.0, 62, 7, 50) }, { t: tMilitary, c: FR(TW(0.6, 1.5, -2.0), 6.9, 58, 7, 50) }]);
function setup11a(t) {
  townBase(t);
  HOUSES.forEach((x, i) => {
    const k = townKids[i], p = TW(x, 0, -1.9);
    poseAt(k, p, 0, { rh: [0.24, 1.88, 0.12], lh: [-0.3, 0.98, 0.12], tilt: 0.08 }); k.root.position.copy(p).sub(TP); k.root.scale.setScalar(0.86);
    const ph = townPh[i]; ph.hs.visible = true; ph.cord.visible = true; ph.base.visible = true; ph.base.position.set(x + 0.55, 0, -2.0);
    ph.inHand(k, "r", 1.35, V(0.01, 0, 0));
    face(k, t, i * 0.7, { eyes: "big", mouth: Math.floor(t * 8 + i * 3) % 3 ? "talkA" : "grin", brow: 0.7 });
    const t0 = tKid11 - 0.1 + i * 0.22; showPop(townRings[i], t, t0, 0.6); townRings[i].position.set(x, 2.75 + 0.05 * Math.sin(t * 18 + i), -1.6); townRings[i].lookAt(rig11a(t).pos);
  });
  return { ...zoomIn(rig11a(t), t, CUT(11), 0.12, 0.25), mood: "town", center: TW(0, 0, -3), shadow: 12 };
}
// 22b: Santa over the town (the ending; runs past the end)
const SKY = TW(0.5, 5.2, -1.5);
const rig22b = makeRig([{ t: tSanta22 - 0.15, c: FR(SKY.clone().add(V(0.3, 0.9, 0)), 6.0, 24, 2, 44) }, { t: DUR, c: FR(SKY.clone().add(V(0.3, 0.9, 0)), 4.6, 18, 2, 42) }]);
function setup22b(t) {
  townBase(t); sleighAt(t, SKY.clone().add(V(-0.4 + (t - tSanta22) * 0.18, 0.05 * Math.sin(t * 2), 0)), 0.35, t < DUR - 1.1, t > DUR - 1.05);
  return { ...zoomIn(rig22b(t), t, tSanta22 - 0.1, 0.14, 0.22), mood: "townLit", center: TW(0, 0, -2), shadow: 10 };
}

// ================================================================== shots: today
const rig18 = makeRig([{ t: CUT(18) - 0.1, c: FR(MW(0, 2.6, -2.4), 8.6, 0, 6, 50) }, { t: CUT(19) + 0.1, c: FR(MW(0, 2.6, -2.4), 7.0, 0, 5, 48) }]);
function setup18(t) { modBase(t, clamp((t - LS(18)) / 6) * 0.6); volsAt(t); counter.visible = false; return { ...punch(rig18(t), t, tNorad - 0.04, 0.08, 0.12), mood: "mod", center: MW(0, 0, -1), shadow: 9 }; }
const rig19 = makeRig([{ t: CUT(19) - 0.1, c: FR(MW(0, 1.5, -1.1), 5.8, 0, 6, 46) }, { t: tNight, c: FR(MW(0, 1.5, -1.1), 5.0, 0, 6, 46) }]);
function setup19(t) {
  modBase(t, 0.6 + clamp((t - LS(19)) / 4) * 0.3); volsAt(t);
  counter.visible = true; const u = clamp((t - tHundred + 0.1) / (tNight - tHundred + 0.2)); const n = Math.round(easeOut(u) * 100000);
  redrawBoard(counter, u >= 1 ? "100,000+" : n.toLocaleString("en-US")); counter.scale.setScalar(0.75 + 0.05 * popIn(t, tNight - 0.05, 0.2) * (t < tNight + 0.3 ? 1 : 0));
  return { ...punch(rig19(t), t, tHundred - 0.04, 0.1, 0.1), mood: "mod", center: MW(0, 0, -1), shadow: 6 };
}

// ================================================================== thumbnail (?thumb)
const THUMB = new URLSearchParams(location.search).has("thumb");
const thumbSeg = { t0: -1, t1: 1e9, show: [hq], flash: 0, push: 0, hand: 0, setup: (t) => {
  hqBase("santa"); shoupAt(1, { eyes: "happy", mouth: "grin", brow: 0.7, blush: true }, { phone: "ear", tilt: 0.1 }); shoupHat.visible = true; shoupHat.scale.setScalar(1);
  return { ...FR(V(0.05, 1.82, 0.05), 3.7, 10, 2, 44), mood: "hq", center: SH, shadow: 4 };
} };
function thumbText() {
  const g = octx; g.save(); g.textAlign = "center"; g.lineJoin = "round";
  const line = (txt, y, size, fill, stroke = "#14110f", sw = 0.2, rot = 0) => { g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, sans-serif`; g.lineWidth = size * sw; g.strokeStyle = stroke; g.strokeText(txt, 0, 0); g.fillStyle = fill; g.fillText(txt, 0, 0); g.restore(); };
  line("KIDS CALLED SANTA…", H * 0.09, 100, "#ffffff");
  line("THE MILITARY", H * 0.16, 124, "#ff4a4a", "#14110f", 0.2, -0.03);
  line("ANSWERED!", H * 0.23, 124, "#ff4a4a", "#14110f", 0.2, -0.03);
  g.restore();
}

// ================================================================== segments + frame loop
const allSets = [hq, home, town, mod];
const DBG = (f) => (t) => { const c = f(t); if (window.DBGCAM) Object.assign(c, window.DBGCAM()); return c; };
const C1b = tSanta1 - 0.1, C1c = tPhone1 - 0.1, C1d = tNuclear - 0.1, C2b = tTop2 - 0.1, C2c = tRinging - 0.1, C3b = tSanta3 - 0.1, C4b = tInside - 0.1, C5b = tSoviet - 0.1;
const C9b = tAg1 - 0.1, C9c = tAg2 - 0.1, C9d = tAg3 - 0.1, C11b = tMilitary - 0.1, C15b = tRadar - 0.1, C20b = tColonel20 - 0.1, C22b = tSanta22 - 0.1;
installFrames({
  segments: THUMB ? [thumbSeg] : [
    { t0: -1, t1: C1b, show: [hq], setup: DBG(setup1a), push: 0.04 },
    { t0: C1b, t1: C1c, show: [hq], setup: DBG(setup1b), push: 0.03 },
    { t0: C1c, t1: C1d, show: [hq], setup: DBG(setup1c), push: 0.03 },
    { t0: C1d, t1: CUT(2), show: [hq], setup: DBG(setup1d), push: 0.03 },
    { t0: CUT(2), t1: C2b, show: [hq], setup: DBG(setup2a), push: 0.03 },
    { t0: C2b, t1: C2c, show: [hq], setup: DBG(setup2b), push: 0.03 },
    { t0: C2c, t1: CUT(3), show: [hq], setup: DBG(setup2c), push: 0.04 },
    { t0: CUT(3), t1: C3b, show: [home], setup: DBG(setup3a), push: 0.03 },
    { t0: C3b, t1: CUT(4), show: [hq], setup: DBG(setup3b), push: 0.03 },
    { t0: CUT(4) - 0.2, t1: C4b, show: [town], setup: DBG(setup4a), flash: 0.35, push: 0.02 },
    { t0: C4b, t1: CUT(5), show: [hq], setup: DBG(setup4b), push: 0.03 },
    { t0: CUT(5), t1: C5b, show: [hq], setup: DBG(setup5a), push: 0.03 },
    { t0: C5b, t1: CUT(6), show: [hq], setup: DBG(setup5b), push: 0.03 },
    { t0: CUT(6), t1: CUT(7), show: [home], setup: DBG(setup6), push: 0.03 },
    { t0: CUT(7), t1: CUT(8), show: [hq], setup: DBG(setup7), push: 0.03 },
    { t0: CUT(8), t1: CUT(9), show: [hq], setup: DBG(setup8), flash: 0.0, push: 0.03 },
    { t0: CUT(9), t1: C9b, show: [hq], setup: DBG(setup9a), push: 0.03 },
    { t0: C9b, t1: C9c, show: [hq], setup: DBG(setup9b), push: 0.03 },
    { t0: C9c, t1: C9d, show: [hq], setup: DBG(setup9c), push: 0.03 },
    { t0: C9d, t1: CUT(10), show: [hq], setup: DBG(setup9d), push: 0.03 },
    { t0: CUT(10), t1: CUT(11), show: [home], setup: DBG(setup10), push: 0.03 },
    { t0: CUT(11), t1: C11b, show: [town], setup: DBG(setup11a), push: 0.03 },
    { t0: C11b, t1: CUT(12), show: [hq], setup: DBG(setup11b), push: 0.03 },
    { t0: CUT(12), t1: CUT(13), show: [hq], setup: DBG(setup12), push: 0.03 },
    { t0: CUT(13), t1: CUT(14), show: [hq], setup: DBG(setup13), push: 0.03 },
    { t0: CUT(14), t1: CUT(15), show: [hq], setup: DBG(setup14), push: 0.03 },
    { t0: CUT(15), t1: C15b, show: [hq], setup: DBG(setup15a), push: 0.03 },
    { t0: C15b, t1: CUT(16), show: [hq], setup: DBG(setup15b), flash: 0.25, push: 0.03 },
    { t0: CUT(16), t1: CUT(17), show: [hq], setup: DBG(setup16), push: 0.03 },
    { t0: CUT(17), t1: CUT(18), show: [hq], setup: DBG(setup17), push: 0.03 },
    { t0: CUT(18) - 0.15, t1: CUT(19), show: [mod], setup: DBG(setup18), flash: 0.3, push: 0.03 },
    { t0: CUT(19), t1: CUT(20), show: [mod], setup: DBG(setup19), push: 0.03 },
    { t0: CUT(20), t1: C20b, show: [home], setup: DBG(setup20a), push: 0.03 },
    { t0: C20b, t1: CUT(21), show: [hq], setup: DBG(setup20b), push: 0.03 },
    { t0: CUT(21), t1: CUT(22), show: [hq], setup: DBG(setup21), push: 0.03 },
    { t0: CUT(22), t1: C22b, show: [home], setup: DBG(setup22a), push: 0.03 },
    { t0: C22b, t1: DUR + 1, show: [town], setup: DBG(setup22b), flash: 0.2, push: 0.03 },
  ],
  allSets, flash: true, post: THUMB ? thumbText : null,
  warm: THUMB ? [] : [0.3, 1.0, 1.7, 2.5, 3.3, 4.0, 4.9, 5.8, 7.0, 7.6, 9, 12, 13.6, 15, 17, 20, 21.5, 22.5, 23.4, 24.2, 25.5, 27.5, 29, 30, 32, 33.5, 35, 35.8, 37, 40, 42.5, 45.5, 47.2, 48.5, 50.5, 53, 55],
});
