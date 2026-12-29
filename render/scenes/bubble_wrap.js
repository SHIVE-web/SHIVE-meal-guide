// Bubble Wrap (New Jersey 1957 -> 1960s): two engineers heat-seal two shower curtains together, trap air inside and try
// to sell it as wallpaper. Nobody wants bumpy walls, the greenhouse plants hate it, and the box maker across town laughs.
// Then a brand-new computer has to cross the country by truck: the paper-packed crates arrive cracked, the bubble-wrapped
// one rolls out without a scratch. A macro cutaway shows the air cushion, then Sealed Air's billions, the bubble wrap that
// doesn't pop, Bubble Wrap Day, and the loop back to the wallpaper.
// Sets: A = the garage workshop (+ yard greenhouse, + the box maker's yard across town), B = the highway + delivery dock,
// C = macro inside one bubble.
import {
  THREE, W, H, DUR, clamp, lerp, sstep, easeIO, easeOut, V, mulberry, popIn, wt, LS,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS,
  makeStick, blinkAt, signText, makeBoard, redrawBoard, makePuffs, burst,
  P, walkPose, cam, makeRig, installFrames, octx, out, moodTrack, LOOK, glowSprite, HEAD_R, camera, energyAt, ePeak,
} from "../lib/core.js";
LOOK.skewLines = true;

const PI = Math.PI;
Object.assign(MOODS, {
  shop57: { top: 0x6a9ad8, bot: 0xffe4b8, sun: 0xffe2b0, sunI: 2.8, sunDir: [9, 3.6, 7], hemiS: 0xfff0dc, hemiG: 0x7a4a30, hemiI: 0.5, fog: 0xb0c4d8, fogN: 45, fogF: 170, exp: 1.08, sunSky: [1, 0.35, 0.2], stars: 0 },
  night57: { top: 0x1a2250, bot: 0x6a4a6a, sun: 0xffc890, sunI: 1.9, sunDir: [9, 3.0, 7], hemiS: 0x9aa8e0, hemiG: 0x3a2a3a, hemiI: 0.42, fog: 0x3a3a5a, fogN: 45, fogF: 170, exp: 0.95, sunSky: [1, 0.2, 0.2], stars: 0.8 },
  road60: { top: 0x3a86e0, bot: 0xffe0b0, sun: 0xffe0b0, sunI: 2.9, sunDir: [9, 4.0, 7], hemiS: 0xe8f4ff, hemiG: 0x8a6a4a, hemiI: 0.55, fog: 0xe8d8c0, fogN: 50, fogF: 220, exp: 1.06, sunSky: [-0.4, 0.3, -1], stars: 0 },
  macro: { top: 0x0a1a38, bot: 0x2a4a7a, sun: 0xd8ecff, sunI: 1.8, sunDir: [4, 6, 8], hemiS: 0xb8dcff, hemiG: 0x102038, hemiI: 0.4, fog: 0x0c1830, fogN: 12, fogF: 45, exp: 1.0, sunSky: [0, 0.4, -1], stars: 0.6 },
  shopDim: { top: 0x2a3a70, bot: 0xc89a8a, sun: 0xffc890, sunI: 2.2, sunDir: [9, 3.2, 7], hemiS: 0xb8c0e8, hemiG: 0x4a3a3a, hemiI: 0.4, fog: 0x8a90b0, fogN: 40, fogF: 170, exp: 0.92, sunSky: [1, 0.3, 0.2], stars: 0 },
});

// ================================================================== textures + materials
const T = {};
T.planks = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#c8844a"; g.fillRect(0, 0, w, h); for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#b8743a" : "#d8945a"; g.fillRect(0, k * 32, w, 30); } speckle(g, w, h, 300, ["#a8642a", "#e8a46a"], 1, 3, 0.3); }, [5, 5]);
T.wall = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#7ad8c8"; g.fillRect(0, 0, w, h); g.fillStyle = "#9ae8d8"; for (let k = 0; k < 8; k++) g.fillRect(k * 32, 0, 14, h); speckle(g, w, h, 160, ["#6ac8b8", "#aaf0e0"], 1, 2, 0.3); }, [5, 2]);
T.wains = canvasTex(256, 128, (g, w, h) => { g.fillStyle = "#ff8a4a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#d8642a"; g.lineWidth = 6; for (let k = 0; k < 4; k++) g.strokeRect(k * 64 + 8, 12, 48, h - 24); }, [6, 1]);
T.grass = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#6ad86a"; g.fillRect(0, 0, w, h); speckle(g, w, h, 600, ["#4ab84a", "#8ae88a", "#5ac85a"], 1, 3, 0.6); }, [12, 12]);
T.brick = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#d8664a"; g.fillRect(0, 0, w, h); g.fillStyle = "#f0e0d0"; for (let y = 0; y < 16; y++) { g.fillRect(0, y * 16, w, 2); for (let x = 0; x < 8; x++) g.fillRect(((x * 32) + (y % 2) * 16) % w, y * 16, 2, 16); } speckle(g, w, h, 200, ["#a84a3a", "#e8846a"], 1, 3, 0.4); }, [3, 3]);
T.road = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#4a4a54"; g.fillRect(0, 0, w, h); speckle(g, w, h, 500, ["#3a3a44", "#5a5a64"], 1, 3, 0.6); g.fillStyle = "#ffd23f"; for (let k = 0; k < 4; k++) g.fillRect(k * 64 + 8, h / 2 - 5, 40, 10); }, [30, 1]);
T.sand = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#f0c88a"; g.fillRect(0, 0, w, h); speckle(g, w, h, 500, ["#e0b070", "#f8d8a0", "#d8a060"], 1, 3, 0.6); }, [20, 20]);
T.crate = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#d8a060"; g.fillRect(0, 0, w, h); g.fillStyle = "#b8803a"; for (let k = 0; k < 5; k++) g.fillRect(0, k * 52, w, 6); g.strokeStyle = "#8a5a2a"; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14); g.beginPath(); g.moveTo(10, 10); g.lineTo(w - 10, h - 10); g.stroke(); });
T.news = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#f4f0e4"; g.fillRect(0, 0, w, h); g.fillStyle = "#3a3a3a"; g.font = "700 34px serif"; g.fillText("DAILY NEWS", 14, 40); for (let r = 0; r < 12; r++) for (let c = 0; c < 3; c++) g.fillRect(14 + c * 80, 60 + r * 16, 66, 6); });
T.stripes = canvasTex(256, 128, (g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#ffffff" : "#ff5a6a"; g.fillRect(k * 32, 0, 32, h); } }, [1, 1]);
T.curtainP = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#ff9ac8"; g.fillRect(0, 0, w, h); g.fillStyle = "#ffffff"; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 32 + (y % 2) * 16 + 8, y * 32 + 16, 6, 0, 7); g.fill(); } });
T.curtainB = canvasTex(256, 256, (g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? "#e8f6ff" : "#5ab8ff"; g.fillRect(k * 32, 0, 32, h); } });
const MAT = {
  planks: new THREE.MeshStandardMaterial({ map: T.planks, roughness: 0.7 }),
  wall: new THREE.MeshStandardMaterial({ map: T.wall, roughness: 0.9 }),
  wains: new THREE.MeshStandardMaterial({ map: T.wains, roughness: 0.6 }),
  grass: new THREE.MeshStandardMaterial({ map: T.grass, roughness: 1 }),
  brick: new THREE.MeshStandardMaterial({ map: T.brick, roughness: 0.9 }),
  road: new THREE.MeshStandardMaterial({ map: T.road, roughness: 0.9 }),
  sand: new THREE.MeshStandardMaterial({ map: T.sand, roughness: 1 }),
  crate: new THREE.MeshStandardMaterial({ map: T.crate, roughness: 0.8 }),
  news: new THREE.MeshStandardMaterial({ map: T.news, roughness: 0.9, side: THREE.DoubleSide }),
  stripes: new THREE.MeshStandardMaterial({ map: T.stripes, roughness: 0.7, side: THREE.DoubleSide }),
  curtainP: new THREE.MeshStandardMaterial({ map: T.curtainP, roughness: 0.8, side: THREE.DoubleSide }),
  curtainB: new THREE.MeshStandardMaterial({ map: T.curtainB, roughness: 0.8, side: THREE.DoubleSide }),
  wood: M.std(0xa8582a, { roughness: 0.55 }),
  iron: M.std(0x3a3a48, { roughness: 0.35, metalness: 0.7 }),
  steel: M.std(0xd8dce4, { roughness: 0.2, metalness: 0.9 }),
  red: M.std(0xe8303a, { roughness: 0.4 }),
  white: M.std(0xfff8f0, { roughness: 0.5 }),
  dark: M.std(0x1a1a1e, { roughness: 0.4 }),
  yellow: M.std(0xffd23f, { roughness: 0.5 }),
  blue: M.std(0x2b8eff, { roughness: 0.3, metalness: 0.3 }),
  purple: M.std(0x8a4ac8, { roughness: 0.45 }),
  green: M.std(0x5ac87a, { roughness: 0.6 }),
  leaf: M.std(0x3ab84a, { roughness: 0.7 }),
  pot: M.std(0xd86a3a, { roughness: 0.8 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xeef6ff, roughness: 0.05, transparent: true, opacity: 0.3 }),
  gold: M.std(0xffc83a, { roughness: 0.25, metalness: 0.9, emissive: 0x8a5a00, emissiveIntensity: 0.3 }),
  cab: M.std(0xe8303a, { roughness: 0.3, metalness: 0.4 }),
  grey: M.std(0x9aa4b8, { roughness: 0.4, metalness: 0.3 }),
  heat: M.std(0xff4a1a, { emissive: 0xff3a00, emissiveIntensity: 1.4, roughness: 0.4 }),
};

// ================================================================== helpers
const hide = (pool) => pool.forEach((p) => (p.s.visible = false));
const adopt = (pool, parent) => pool.forEach((p) => { scene.remove(p.s); parent.add(p.s); });
const face = (ch, t, seed, f) => ch.setFace(Object.assign({}, f, blinkAt(t, seed) && !f.eyes ? { eyes: "closed" } : {}), f.look || { x: 0, y: 0 });
const FR = (tg, d, az, el, fov = 46) => { const a = az * PI / 180, e = el * PI / 180; return cam(tg.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d)), tg.clone(), fov); };
function pulse(c, t, tp, a, dur = 0.45) { const u = (t - tp) / dur; if (u > 0 && u < 1) { const k = u < 0.2 ? easeOut(u / 0.2) : 1 - easeIO((u - 0.2) / 0.8); c.fov *= 1 - a * k; } return c; }
function poseAt(ch, pos, ry) { ch.root.visible = true; ch.root.position.copy(pos); ch.root.rotation.set(0, ry, 0); ch.root.updateMatrixWorld(true); }
const facing = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const tg = (x, y, z) => V(x, y, z);
const toL = (ch, w) => { const v = ch.root.worldToLocal(w.clone()); return [v.x, v.y, v.z]; };
function showPop(b, t, t0, s = 1) { const p = popIn(t, t0, 0.3); b.visible = p > 0.01; b.scale.setScalar(Math.max(0.01, p) * s); return p; }
const mouthW = (ch) => ch.headG.localToWorld(V(0, -0.13, 0.44));
const head = (p, y = 1.85) => p.clone().add(V(0, y, 0));
const vl = (a, b, u) => new THREE.Vector3().lerpVectors(a, b, u);
function loopBurst(pool, t, start, period, origin, o) { if (t < start) return; burst(pool, t, start + Math.floor((t - start) / period) * period, origin, o); }
const signBoard = (parent, w, h, txt, col, size = 0.55, fg = "#ffffff") => makeBoard(w, h, (g, ww, hh) => { g.clearRect(0, 0, ww, hh); g.fillStyle = col; g.beginPath(); g.roundRect(4, 4, ww - 8, hh - 8, 26); g.fill(); g.lineWidth = 8; g.strokeStyle = "#ffffff"; g.stroke(); signText(g, txt, ww / 2, hh / 2 + 6, hh * size, fg, null); }, { frame: false, glow: 0.9, parent, transparent: true });
const FRES = (col, p = 2.4, k = 1.6) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color(col) }, k: { value: k } },
  vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: `uniform vec3 col; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), ${p.toFixed(1)}); gl_FragColor = vec4(col * f * k, f); }` });
const FRES1 = (col, p = 2.4, k = 1.6) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { col: { value: new THREE.Color(col) }, k: { value: k } },
  vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
  fragmentShader: `uniform vec3 col; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), ${p.toFixed(1)}); gl_FragColor = vec4(col * f * k, f); }` });

// ================================================================== the hero object: a sheet of bubble wrap
// a clear film plus rows of glossy air domes (instanced), each with a fresnel rim so it reads as trapped air
const BUB_MAT = new THREE.MeshPhysicalMaterial({ color: 0xe4f6ff, roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.42, emissive: 0x5aa8ff, emissiveIntensity: 0.1, depthWrite: false });
const FILM_MAT = new THREE.MeshPhysicalMaterial({ color: 0xdff2ff, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
const DOME = new THREE.SphereGeometry(1, 14, 8, 0, PI * 2, 0, PI / 2);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
const DOME_Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(PI / 2, 0, 0));
function makeSheet(parent, w, h, cell = 0.08, rimCol = 0x8ad8ff) {
  const g = new THREE.Group(); parent.add(g);
  const film = mesh(new THREE.PlaneGeometry(w, h), FILM_MAT, false, false); g.add(film);
  const nx = Math.max(1, Math.round(w / cell)), ny = Math.max(1, Math.round(h / (cell * 0.87))), n = nx * ny, r = cell * 0.4;
  const domes = new THREE.InstancedMesh(DOME, BUB_MAT, n), rims = new THREE.InstancedMesh(DOME, FRES(rimCol, 2.0, 1.5), n);
  domes.castShadow = false; rims.frustumCulled = domes.frustumCulled = false;
  const pos = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) pos.push([-w / 2 + (i + 0.5 + (j % 2) * 0.5) * (w / (nx + 0.5)), -h / 2 + (j + 0.5) * (h / ny)]);
  g.add(domes, rims); g.userData = { domes, rims, pos, r, n, flat: new Float32Array(n).fill(1), w, h };
  setSheet(g, () => 1);
  return g;
}
// k(i, x, y) -> 0..1 dome height (0 = flat / not yet inflated / popped)
function setSheet(g, k) {
  const { domes, rims, pos, r, n } = g.userData;
  for (let i = 0; i < n; i++) { const [x, y] = pos[i]; const v = Math.max(0.001, k(i, x, y)); _p.set(x, y, 0); _s.set(r, r, r * 0.75 * v); _m.compose(_p, DOME_Q, _s);
    domes.setMatrixAt(i, _m); _s.set(r * 1.02, r * 1.02, r * 0.77 * v); _m.compose(_p, DOME_Q, _s); rims.setMatrixAt(i, _m); }
  domes.instanceMatrix.needsUpdate = rims.instanceMatrix.needsUpdate = true;
}

// sunglasses for the ending gag (same build as the cotton candy ones: wrap-around frames on the head group)
function makeShades(ch) {
  const shades = new THREE.Group(); ch.headG.add(shades); shades.visible = false;
  const frameM = new THREE.MeshPhysicalMaterial({ color: 0x0c0c10, roughness: 0.18, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05 });
  const lensM = new THREE.MeshPhysicalMaterial({ color: 0x141428, roughness: 0.02, metalness: 0.6, clearcoat: 1, emissive: 0x0a2a4a, emissiveIntensity: 0.35 });
  const shape = (wt, wb, h, r) => { const s = new THREE.Shape(), x0 = -wt / 2, x1 = wt / 2, b0 = -wb / 2, b1 = wb / 2, y0 = -h / 2, y1 = h / 2;
    s.moveTo(x0 + r, y1); s.lineTo(x1 - r, y1); s.quadraticCurveTo(x1, y1, x1, y1 - r); s.lineTo(b1, y0 + r); s.quadraticCurveTo(b1, y0, b1 - r, y0); s.lineTo(b0 + r, y0); s.quadraticCurveTo(b0, y0, b0, y0 + r); s.lineTo(x0, y1 - r); s.quadraticCurveTo(x0, y1, x0 + r, y1); return s; };
  const rimG = new THREE.ExtrudeGeometry(shape(0.23, 0.19, 0.14, 0.035), { depth: 0.02, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 6 });
  const lensG = new THREE.ExtrudeGeometry(shape(0.195, 0.16, 0.11, 0.03), { depth: 0.008, bevelEnabled: false, curveSegments: 6 });
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(sx * 0.118, 0.035, 0.372); piv.rotation.set(-0.06, sx * 0.34, sx * -0.04); shades.add(piv);
    const rim = mesh(rimG, frameM); rim.position.z = -0.006; piv.add(rim); withOutline(rim, 0.006);
    const ln = mesh(lensG, lensM); ln.position.z = 0.017; piv.add(ln);
    const hinge = box(0.05, 0.035, 0.03, frameM, sx * 0.12, 0.035, 0.0, piv); hinge.rotation.y = sx * 0.5;
    const arm = box(0.018, 0.026, 0.38, frameM, sx * 0.392, 0.05, 0.16, shades); arm.rotation.y = sx * -0.05; withOutline(arm, 0.004); }
  const bridge = mesh(new THREE.TorusGeometry(0.03, 0.012, 8, 14, PI), frameM); bridge.position.set(0, 0.062, 0.404); shades.add(bridge);
  const gl = glowSprite(0xffffff, 0.16, TEX.glowWhite, shades); gl.position.set(-0.15, 0.06, 0.43); shades.userData.glint = gl;
  const streak = mesh(new THREE.PlaneGeometry(0.03, 0.15), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), false, false);
  streak.position.set(-0.12, 0.035, 0.425); streak.rotation.z = -0.6; shades.add(streak); shades.userData.streak = streak;
  return shades;
}

// a 1960 computer cabinet: tape reels, a blinking light panel, a console
function makeComputer(parent) {
  const g = new THREE.Group(); parent.add(g);
  const body = box(1.0, 1.6, 0.7, M.std(0xb8c4d8, { roughness: 0.35, metalness: 0.3 }), 0, 0.85, 0, g); withOutline(body, 0.008);
  box(1.04, 0.08, 0.74, MAT.iron, 0, 1.69, 0, g); box(1.04, 0.1, 0.74, MAT.iron, 0, 0.05, 0, g);
  const win = box(0.8, 0.55, 0.02, M.std(0x2a3a5a, { roughness: 0.1, metalness: 0.4 }), 0, 1.22, 0.36, g);
  const reels = [];
  for (const sx of [-1, 1]) { const r = cyl(0.17, 0.17, 0.03, M.std(0xe8ecf4, { roughness: 0.3, metalness: 0.5 }), sx * 0.2, 1.22, 0.38, g, 28); r.rotation.x = PI / 2; withOutline(r, 0.004);
    const hub = cyl(0.05, 0.05, 0.04, MAT.dark, sx * 0.2, 1.22, 0.39, g, 12); hub.rotation.x = PI / 2; reels.push(r, hub); }
  const lights = [];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const col = [0xff3a3a, 0xffd23f, 0x3aff7a, 0x3ab8ff][(i + j) % 4];
    const l = cyl(0.025, 0.025, 0.02, M.std(col, { emissive: col, emissiveIntensity: 1.2 }), -0.28 + i * 0.11, 0.78 - j * 0.1, 0.36, g, 10); l.rotation.x = PI / 2; lights.push(l); }
  const lbl = makeBoard(0.6, 0.12, (c, w, h) => { c.fillStyle = "#1a2a4a"; c.fillRect(0, 0, w, h); signText(c, "COMPUTER", w / 2, h / 2 + 3, h * 0.62, "#e8f4ff", null); }, { frame: false, glow: 0.8, parent: g }); lbl.position.set(0, 1.56, 0.33);
  g.userData = { reels, lights };
  return g;
}
function spinComputer(c, t) { c.userData.reels.forEach((r, i) => (r.rotation.y = t * (i < 2 ? 3 : -4))); c.userData.lights.forEach((l, i) => (l.material.emissiveIntensity = (Math.sin(t * 7 + i * 1.7) > 0.2 ? 1.6 : 0.15))); }

// a wooden crate stuffed with crumpled newspaper (the box maker's way)
function makeCrate(parent) {
  const g = new THREE.Group(); parent.add(g); const planks = [];
  const sides = [[1.1, 1.2, 0.06, 0, 0.6, 0.42], [1.1, 1.2, 0.06, 0, 0.6, -0.42], [0.06, 1.2, 0.9, 0.53, 0.6, 0], [0.06, 1.2, 0.9, -0.53, 0.6, 0], [1.1, 0.06, 0.9, 0, 1.2, 0]];
  for (const [w, h, d, x, y, z] of sides) { const p = box(w, h, d, MAT.crate, x, y, z, g); withOutline(p, 0.006); planks.push({ m: p, x, y, z }); }
  const balls = []; const rn = mulberry(4);
  for (let k = 0; k < 9; k++) { const b = mesh(new THREE.IcosahedronGeometry(0.13, 0), MAT.news); b.position.set((rn() - 0.5) * 0.8, 1.22 + rn() * 0.06, (rn() - 0.5) * 0.6); b.rotation.set(rn() * 3, rn() * 3, 0); g.add(b); balls.push({ m: b, x: b.position.x, z: b.position.z }); }
  box(1.0, 1.1, 0.8, M.std(0x6a6a74), 0, 0.6, 0, g);
  g.userData = { planks, balls };
  return g;
}
function breakCrate(c, u) {   // 0 = intact, 1 = burst open
  const rn = mulberry(7);
  c.userData.planks.forEach((p, i) => { const dx = p.x * 2.4, dz = p.z * 2.4, k = easeOut(clamp(u));
    p.m.position.set(p.x + dx * k, Math.max(0.05, p.y + (i === 4 ? 1.2 : 0.4) * Math.sin(PI * clamp(u * 1.2)) * (1 - k * 0.3) - 1.0 * k * k), p.z + dz * k);
    p.m.rotation.set((rn() - 0.5) * 3 * k, (rn() - 0.5) * 2 * k, (rn() - 0.5) * 3 * k); });
  c.userData.balls.forEach((b, i) => { const k = clamp(u); b.m.position.set(b.x * (1 + 3 * k), 1.22 + 1.6 * Math.sin(PI * k) * (0.6 + (i % 3) * 0.2), b.z * (1 + 3 * k)); });
}

// a 1950s delivery truck: red cab, open flatbed with side rails
function makeTruck(parent) {
  const g = new THREE.Group(); parent.add(g);
  const cab = new THREE.Group(); g.add(cab); cab.position.set(2.2, 0, 0);
  const c1 = box(1.4, 1.3, 1.9, MAT.cab, 0, 1.25, 0, cab); withOutline(c1, 0.01);
  const hood = box(0.9, 0.8, 1.7, MAT.cab, 1.05, 1.0, 0, cab); withOutline(hood, 0.01);
  box(0.05, 0.55, 1.6, MAT.glass, 0.71, 1.62, 0, cab);
  box(0.06, 0.25, 1.5, MAT.steel, 1.52, 0.8, 0, cab);
  for (const sz of [-1, 1]) { const l = glowSprite(0xfff4c8, 0.35, TEX.glowWhite, cab); l.position.set(1.55, 1.0, sz * 0.6); cyl(0.1, 0.1, 0.05, M.std(0xffffe0, { emissive: 0xfff4c0, emissiveIntensity: 1 }), 1.52, 1.0, sz * 0.6, cab, 14).rotation.z = PI / 2; }
  const bed = box(4.0, 0.2, 2.1, MAT.wood, -0.6, 0.7, 0, g); withOutline(bed, 0.008);
  for (const sz of [-1, 1]) box(4.0, 0.35, 0.08, MAT.wood, -0.6, 1.0, sz * 1.02, g);
  const wheels = [];
  for (const [x, z] of [[2.9, 1.0], [2.9, -1.0], [-1.6, 1.0], [-1.6, -1.0], [-0.6, 1.0], [-0.6, -1.0]]) { const w = cyl(0.42, 0.42, 0.3, MAT.dark, x, 0.42, z, g, 22); w.rotation.x = PI / 2; const hub = cyl(0.18, 0.18, 0.32, MAT.steel, x, 0.42, z, g, 14); hub.rotation.x = PI / 2; wheels.push(w, hub); }
  g.userData = { wheels, cab };
  return g;
}

// sad potted plant with a little face
const PLANT_FACE = (mood) => canvasTex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.fillStyle = "#1a1410"; g.strokeStyle = "#1a1410"; g.lineWidth = 7; g.lineCap = "round";
  for (const s of [-1, 1]) { g.beginPath(); if (mood === "sad") { g.moveTo(64 + s * 26 - 9, 54); g.lineTo(64 + s * 26 + 9, 60); } else { g.arc(64 + s * 26, 56, 7, 0, 7); } g.stroke(); if (mood !== "sad") g.fill(); }
  g.beginPath(); if (mood === "sad") g.arc(64, 96, 16, PI * 1.15, PI * 1.85); else g.arc(64, 78, 16, 0.2, PI - 0.2); g.stroke(); });
const PF = { happy: new THREE.MeshBasicMaterial({ map: PLANT_FACE("happy"), transparent: true }), sad: new THREE.MeshBasicMaterial({ map: PLANT_FACE("sad"), transparent: true }) };
function makePlant(parent) {
  const g = new THREE.Group(); parent.add(g); const p = cyl(0.18, 0.13, 0.3, MAT.pot, 0, 0.15, 0, g, 16); withOutline(p, 0.006);
  const stem = new THREE.Group(); stem.position.y = 0.3; g.add(stem);
  cyl(0.025, 0.03, 0.45, MAT.leaf, 0, 0.22, 0, stem, 8);
  const hd = mesh(new THREE.SphereGeometry(0.16, 16, 12), MAT.leaf); hd.position.y = 0.5; hd.scale.set(1, 0.85, 0.8); stem.add(hd); withOutline(hd, 0.006);
  for (const s of [-1, 1]) { const lf = mesh(new THREE.SphereGeometry(0.1, 10, 8), MAT.leaf); lf.scale.set(1.4, 0.35, 0.8); lf.position.set(s * 0.13, 0.28, 0); lf.rotation.z = s * 0.4; stem.add(lf); }
  const fc = mesh(new THREE.PlaneGeometry(0.22, 0.22), PF.happy, false, false); fc.position.set(0, 0.5, 0.14); stem.add(fc);
  g.userData = { stem, fc }; return g;
}

// ================================================================== TAKE A: the garage workshop, the yard, the box maker's yard
const setA = new THREE.Group(); scene.add(setA);
const BACK = -3.2, LX = -4.8, RX = 4.6;
{
  const fl = mesh(new THREE.PlaneGeometry(9.4, 8), MAT.planks, false, true); fl.rotation.x = -PI / 2; fl.position.set(-0.1, 0, 0.8); setA.add(fl);
  const bw = mesh(new THREE.PlaneGeometry(9.4, 3.6), MAT.wall, false, true); bw.position.set(-0.1, 1.8, BACK); setA.add(bw);
  const wn = mesh(new THREE.PlaneGeometry(9.4, 0.9), MAT.wains, false, true); wn.position.set(-0.1, 0.45, BACK + 0.01); setA.add(wn);
  const lw = mesh(new THREE.PlaneGeometry(8, 3.6), MAT.wall, false, true); lw.rotation.y = PI / 2; lw.position.set(LX, 1.8, 0.8); setA.add(lw);
  // right wall with a big open garage door to the yard
  for (const [z0, z1] of [[BACK, -1.7], [1.7, 4.8]]) { const p = mesh(new THREE.PlaneGeometry(z1 - z0, 3.6), MAT.wall, false, true); p.rotation.y = -PI / 2; p.position.set(RX, 1.8, (z0 + z1) / 2); setA.add(p); }
  const lint = mesh(new THREE.PlaneGeometry(3.4, 0.8), MAT.wall, false, true); lint.rotation.y = -PI / 2; lint.position.set(RX, 3.2, 0); setA.add(lint);
  box(0.12, 2.9, 0.12, MAT.wood, RX, 1.45, -1.7, setA); box(0.12, 2.9, 0.12, MAT.wood, RX, 1.45, 1.7, setA); box(0.12, 0.12, 3.5, MAT.wood, RX, 2.85, 0, setA);
  // ceiling beams + hanging lamps
  for (const x of [-2.6, 0.4, 3.0]) { box(0.16, 0.16, 8, MAT.wood, x, 3.55, 0.8, setA); }
  for (const x of [-1.8, 1.6]) { cyl(0.008, 0.008, 0.8, MAT.dark, x, 3.1, -0.9, setA, 4); const sh = cyl(0.12, 0.34, 0.26, M.std(0xff6a8a, { roughness: 0.5, side: THREE.DoubleSide }), x, 2.62, -0.9, setA, 20); withOutline(sh, 0.006);
    const b = mesh(new THREE.SphereGeometry(0.08, 12, 8), M.std(0xfff4c8, { emissive: 0xffe8a0, emissiveIntensity: 1.6 })); b.position.set(x, 2.5, -0.9); setA.add(b); glowSprite(0xffd890, 1.0, TEX.glowWarm, setA).position.set(x, 2.5, -0.9);
    const pl = new THREE.PointLight(0xffd8a0, 2.2, 7, 1.6); pl.position.set(x, 2.4, -0.9); setA.add(pl); }
  // left-wall window with a view
  box(1.6, 1.2, 0.06, M.std(0xbfe8ff, { emissive: 0x9ad8ff, emissiveIntensity: 0.6 }), LX + 0.02, 1.9, -0.4, setA).rotation.y = PI / 2;
  for (const [y, h] of [[1.3, 0.08], [2.5, 0.08]]) box(0.1, h, 1.75, MAT.white, LX + 0.05, y, -0.4, setA);
  // shelves with paint cans and rolls of failed wallpaper
  box(2.0, 0.06, 0.4, MAT.wood, 3.2, 1.9, BACK + 0.2, setA); box(2.0, 0.06, 0.4, MAT.wood, 3.2, 1.3, BACK + 0.2, setA);
  for (let k = 0; k < 5; k++) cyl(0.12, 0.12, 0.26, [MAT.red, MAT.blue, MAT.yellow, MAT.purple, MAT.green][k], 2.4 + k * 0.38, 2.06, BACK + 0.2, setA, 14);
}
const BENCH = V(0.4, 0, -1.55), BTOP = 0.95;
{ const top = box(2.6, 0.1, 1.0, MAT.wood, BENCH.x, BTOP - 0.05, BENCH.z, setA); withOutline(top, 0.008);
  for (const [x, z] of [[-1.2, -0.42], [1.2, -0.42], [-1.2, 0.42], [1.2, 0.42]]) box(0.1, BTOP - 0.1, 0.1, MAT.wood, BENCH.x + x, (BTOP - 0.1) / 2, BENCH.z + z, setA); }
// the heat sealer: two rollers, a glowing heater bar, a crank; the curtains feed in from behind, bubble wrap comes out the front
const sealer = new THREE.Group(); sealer.position.set(BENCH.x, BTOP, BENCH.z - 0.1); setA.add(sealer);
const rollers = [];
{ for (const sx of [-1, 1]) { const s = box(0.08, 0.5, 0.36, MAT.iron, sx * 0.72, 0.25, 0, sealer); withOutline(s, 0.006); }
  for (const y of [0.18, 0.36]) { const r = cyl(0.08, 0.08, 1.4, MAT.steel, 0, y, 0, sealer, 24); r.rotation.z = PI / 2; withOutline(r, 0.005); rollers.push(r); }
  const hb = box(1.3, 0.05, 0.06, MAT.heat, 0, 0.27, 0.12, sealer); glowSprite(0xff6a2a, 1.0, TEX.glowWarm, sealer).position.set(0, 0.27, 0.16);
  const pl = new THREE.PointLight(0xff7a3a, 1.6, 2.5, 1.5); pl.position.set(0, 0.35, 0.3); sealer.add(pl); }
const crank = new THREE.Group(); crank.position.set(0.8, 0.36, 0); sealer.add(crank);
{ const a = box(0.04, 0.3, 0.04, MAT.red, 0.03, 0.15, 0, crank); box(0.04, 0.04, 0.12, MAT.red, 0.03, 0.3, 0.06, crank); }
// two shower curtains feeding in from the back
const curtP = mesh(new THREE.PlaneGeometry(1.3, 0.9), MAT.curtainP); curtP.position.set(BENCH.x, BTOP + 0.32, BENCH.z - 0.65); curtP.rotation.x = -0.9; setA.add(curtP);
const curtB = mesh(new THREE.PlaneGeometry(1.3, 0.9), MAT.curtainB); curtB.position.set(BENCH.x, BTOP + 0.22, BENCH.z - 0.62); curtB.rotation.x = -1.1; setA.add(curtB);
// the sheet coming out of the rollers, draped over the bench front
const benchSheet = makeSheet(setA, 1.25, 1.0, 0.075); benchSheet.position.set(BENCH.x, BTOP + 0.02, BENCH.z + 0.2); benchSheet.rotation.x = -PI / 2;
const dropSheet = makeSheet(setA, 1.25, 0.8, 0.075); dropSheet.position.set(BENCH.x, BTOP - 0.4, BENCH.z + 0.71); dropSheet.rotation.x = -0.12;
// the wallpaper: a whole wall panel of bubble wrap, pasted up on the back wall
const WALLP = V(-2.55, 1.7, BACK + 0.04);
const wallSheet = makeSheet(setA, 3.2, 2.3, 0.11); wallSheet.position.copy(WALLP);
const brushA = new THREE.Group(); setA.add(brushA);
{ box(0.05, 0.6, 0.05, MAT.wood, 0, -0.3, 0, brushA); const b = box(0.36, 0.14, 0.08, M.std(0xffd23f), 0, 0.02, 0, brushA); withOutline(b, 0.005); }
const bucket = cyl(0.22, 0.18, 0.36, M.std(0xb8c4d8, { metalness: 0.5, roughness: 0.3 }), -2.0, 0.18, BACK + 0.55, setA, 18); withOutline(bucket, 0.006);
// the stack of finished sheets (grows while he keeps sealing)
const stack = [];
for (let k = 0; k < 10; k++) { const s = makeSheet(setA, 1.1, 0.8, 0.1); s.position.set(-0.85 + (k % 2) * 0.03, 0.04 + k * 0.07, BENCH.z + 1.05); s.rotation.x = -PI / 2; s.rotation.z = (k % 3 - 1) * 0.06; s.visible = false; stack.push(s); }
// "1957" calendar + the SOLD: 0 sign + later the SEALED AIR sign and billions board
const calA = makeBoard(0.7, 0.9, (g, w, h, st) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.fillStyle = st === "day" ? "#ff4a98" : "#e8303a"; g.fillRect(0, 0, w, h * 0.26);
  if (st === "day") { signText(g, "JANUARY", w / 2, h * 0.15, h * 0.12, "#ffffff", null); signText(g, "BUBBLE WRAP", w / 2, h * 0.42, h * 0.1, "#2b8eff", null); signText(g, "DAY 🎉", w / 2, h * 0.58, h * 0.13, "#2b8eff", null); signText(g, "last Monday", w / 2, h * 0.8, h * 0.08, "#8a4ac8", null); }
  else { signText(g, "NEW JERSEY", w / 2, h * 0.15, h * 0.1, "#ffffff", null); signText(g, "1957", w / 2, h * 0.55, h * 0.3, "#2a2a2a", null); g.fillStyle = "#ccc"; for (let k = 0; k < 7; k++) g.fillRect(w * 0.12 + k * w * 0.11, h * 0.82, w * 0.08, h * 0.05); } }, { frame: false, glow: 0.5, parent: setA, state: "57" });
calA.position.set(1.55, 2.05, BACK + 0.03);
const soldSign = signBoard(setA, 1.9, 0.5, "WALLPAPER SOLD: 0 😢", "#e8303a", 0.3); soldSign.position.set(-2.4, 3.1, BACK + 0.05);
const sealedSign = makeBoard(2.2, 0.55, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = "#2b8eff"; g.beginPath(); g.roundRect(6, 6, w - 12, h - 12, 40); g.fill(); g.lineWidth = 10; g.strokeStyle = "#fff"; g.stroke(); signText(g, "SEALED AIR CORP. 🫧", w / 2, h / 2 + 6, h * 0.46, "#ffffff", null); }, { frame: false, glow: 0.9, parent: setA, transparent: true });
sealedSign.position.set(BENCH.x + 0.1, 3.0, BACK + 0.06); sealedSign.visible = false;
const billBoard = makeBoard(1.2, 0.8, (g, w, h, st) => { g.fillStyle = "#1e3a2a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#ffd23f"; g.lineWidth = 12; g.strokeRect(8, 8, w - 16, h - 16);
  signText(g, "SALES / YEAR", w / 2, h * 0.2, h * 0.11, "#ffd23f", null); const v = Number(String(st).slice(1)) || 0; signText(g, `$${v.toFixed(1)} BILLION`, w / 2, h * 0.56, h * 0.17, "#ffffff", null); signText(g, "💰💰💰", w / 2, h * 0.84, h * 0.12, "#fff", null); }, { frame: true, glow: 0.6, parent: setA, state: "r0" });
billBoard.position.set(3.0, 2.95, BACK + 0.05); billBoard.visible = false;
// the computer arrives through the garage door on a dolly, and gets wrapped
const compA = makeComputer(setA);
const dollyA = box(1.2, 0.08, 0.9, MAT.iron, 0, 0.12, 0, setA); const COMP_A = V(2.5, 0, 0.1);
const wrapA = new THREE.Group(); setA.add(wrapA);
{ for (const [w, rx, ry, x, z] of [[1.1, 0, 0, 0, 0.37], [1.1, 0, PI, 0, -0.37], [0.78, 0, PI / 2, 0.52, 0], [0.78, 0, -PI / 2, -0.52, 0]]) { const s = makeSheet(wrapA, w, 1.7, 0.1); s.position.set(x, 0.85, z); s.rotation.set(rx, ry, 0); }
  const top = makeSheet(wrapA, 1.1, 0.78, 0.1); top.position.set(0, 1.72, 0); top.rotation.x = -PI / 2; }
// the truck waiting outside the garage door
const truckA = makeTruck(setA); truckA.position.set(11.5, 0, 0.4); truckA.rotation.y = PI;
// the yard: grass, a greenhouse wrapped in bubble wrap, sad plants
const YARD = V(9.0, 0, -3.5);
{ const gr = mesh(new THREE.PlaneGeometry(40, 30), MAT.grass, false, true); gr.rotation.x = -PI / 2; gr.position.set(14, -0.01, -2); setA.add(gr);
  for (const [x, z, s] of [[15, -9, 1.4], [5.5, -9, 1.2], [18, 2, 1.1], [12, -12, 1.6]]) { cyl(0.18, 0.24, 2.0 * s, MAT.wood, x, s, z, setA, 10); const c = mesh(new THREE.SphereGeometry(1.1 * s, 18, 14), M.std(0x4ac85a, { roughness: 0.85 })); c.position.set(x, 2.4 * s, z); setA.add(c); withOutline(c, 0.01); }
  for (let k = 0; k < 12; k++) box(0.1, 0.9, 0.1, MAT.white, 6.0 + k * 1.0, 0.45, -7, setA);
  box(12, 0.08, 0.06, MAT.white, 11.5, 0.7, -7, setA); }
const greenhouse = new THREE.Group(); greenhouse.position.copy(YARD); setA.add(greenhouse);
{ for (const [x, z] of [[-1.3, -0.9], [1.3, -0.9], [-1.3, 0.9], [1.3, 0.9]]) box(0.08, 1.6, 0.08, MAT.white, x, 0.8, z, greenhouse);
  const roofL = box(2.8, 0.06, 1.15, MAT.white, 0, 1.95, -0.48, greenhouse); roofL.rotation.x = 0.55; const roofR = box(2.8, 0.06, 1.15, MAT.white, 0, 1.95, 0.48, greenhouse); roofR.rotation.x = -0.55;
  for (const [w, ry, x, z] of [[2.6, 0, 0, 0.92], [2.6, PI, 0, -0.92], [1.8, PI / 2, 1.32, 0], [1.8, -PI / 2, -1.32, 0]]) { const s = makeSheet(greenhouse, w, 1.55, 0.13); s.position.set(x, 0.8, z); s.rotation.y = ry; }
  for (const sz of [-1, 1]) { const s = makeSheet(greenhouse, 2.6, 1.1, 0.13); s.position.set(0, 1.97, sz * 0.48); s.rotation.x = -PI / 2 + sz * -0.55 * -1; } }
const plants = [0, 1, 2].map((k) => { const p = makePlant(setA); p.position.set(YARD.x - 0.7 + k * 0.7, 0, YARD.z + 1.45); return p; });
// across town: the box maker's yard (crates, a newspaper pile, a lounge chair, popcorn)
const BOXY = V(34, 0, 0);
{ const g = mesh(new THREE.PlaneGeometry(16, 12), MAT.planks, false, true); g.rotation.x = -PI / 2; g.position.set(BOXY.x, 0.005, BOXY.z); setA.add(g);
  const wl = mesh(new THREE.PlaneGeometry(16, 5), MAT.brick, false, true); wl.position.set(BOXY.x, 2.5, BOXY.z - 3.2); setA.add(wl);
  const sg = makeBoard(3.4, 0.75, (c, w, h) => { c.fillStyle = "#fff4dc"; c.fillRect(0, 0, w, h); c.strokeStyle = "#a8582a"; c.lineWidth = 18; c.strokeRect(9, 9, w - 18, h - 18); signText(c, "📦 BOXES & PAPER CO.", w / 2, h / 2 + 8, h * 0.44, "#a8582a", "#ffffff"); }, { frame: false, glow: 0.7, parent: setA }); sg.position.set(BOXY.x, 3.45, BOXY.z - 3.15);
  for (let k = 0; k < 7; k++) { const c = box(0.9, 0.9, 0.9, MAT.crate, BOXY.x + 1.6 + (k % 3) * 0.95, 0.45 + Math.floor(k / 3) * 0.9, BOXY.z - 2.4 + (k % 2) * 0.1, setA); withOutline(c, 0.006); }
  for (let k = 0; k < 6; k++) { const n = box(0.8, 0.12, 0.55, MAT.news, BOXY.x - 2.2, 0.06 + k * 0.13, BOXY.z - 1.6, setA); n.rotation.y = (k % 3 - 1) * 0.12; }
  const fs = signBoard(setA, 1.4, 0.5, "NEWSPAPER: FREE!", "#ff7a2a", 0.42); fs.position.set(BOXY.x - 2.2, 1.35, BOXY.z - 1.55); }
const lounge = new THREE.Group(); lounge.position.set(BOXY.x, 0, BOXY.z - 0.4); setA.add(lounge);
{ box(0.9, 0.08, 1.6, MAT.stripes, 0, 0.42, 0, lounge); const bk = box(0.9, 0.9, 0.08, MAT.stripes, 0, 0.8, -0.85, lounge); bk.rotation.x = -0.45; withOutline(bk, 0.006);
  for (const [x, z] of [[-0.42, -0.7], [0.42, -0.7], [-0.42, 0.7], [0.42, 0.7]]) box(0.05, 0.42, 0.05, MAT.wood, x, 0.21, z, lounge); }
function makePopcorn(parent) { const g = new THREE.Group(); parent.add(g); const b = cyl(0.17, 0.12, 0.34, MAT.stripes, 0, 0.17, 0, g, 20); withOutline(b, 0.005); const rn = mulberry(12);
  for (let k = 0; k < 14; k++) { const p = mesh(new THREE.IcosahedronGeometry(0.045, 0), M.std(0xfff4c8, { roughness: 0.9 })); p.position.set((rn() - 0.5) * 0.24, 0.36 + rn() * 0.08, (rn() - 0.5) * 0.24); g.add(p); } return g; }
const popA = makePopcorn(setA);

// ================================================================== TAKE B: the highway + the delivery dock
const setB = new THREE.Group(); scene.add(setB);
const DOCK = V(16, 0, -2.2), DOCK_H = 1.1;
{ const sd = mesh(new THREE.PlaneGeometry(160, 60), MAT.sand, false, true); sd.rotation.x = -PI / 2; sd.position.set(0, -0.02, -10); setB.add(sd);
  const rd = mesh(new THREE.PlaneGeometry(120, 4.2), MAT.road, false, true); rd.rotation.x = -PI / 2; rd.position.set(-20, 0.0, 0.6); setB.add(rd);
  const rn = mulberry(21);
  for (let k = 0; k < 18; k++) { const x = -50 + k * 4.4; cyl(0.06, 0.08, 4.2, MAT.wood, x, 2.1, -1.9, setB, 8); box(0.9, 0.06, 0.06, MAT.wood, x, 3.9, -1.9, setB); }
  for (let k = 0; k < 14; k++) { const x = -50 + rn() * 90, z = -6 - rn() * 14; const c = cyl(0.25, 0.3, 1.8 + rn(), M.std(0x4aa85a, { roughness: 0.8 }), x, 1.0, z, setB, 10); withOutline(c, 0.008); const arm = cyl(0.14, 0.16, 0.8, M.std(0x4aa85a), x + 0.35, 1.4, z, setB, 8); arm.rotation.z = -0.6; }
  for (let k = 0; k < 7; k++) { const m = mesh(new THREE.ConeGeometry(8 + rn() * 6, 7 + rn() * 6, 6), M.std([0xd88a5a, 0xc87a4a, 0xe8a070][k % 3], { roughness: 1 }), false, false); m.position.set(-60 + k * 20, 3, -45 - rn() * 10); setB.add(m); }
  // the delivery dock
  const pl = box(10, DOCK_H, 4.4, M.std(0xc8c0b0, { roughness: 0.9 }), DOCK.x, DOCK_H / 2, DOCK.z, setB); withOutline(pl, 0.01);
  const wl = box(10, 4.2, 0.3, MAT.brick, DOCK.x, 2.1 + DOCK_H, DOCK.z - 2.2, setB);
  const door = box(3.2, 2.8, 0.05, M.std(0x8a9aaa, { metalness: 0.4, roughness: 0.4 }), DOCK.x, DOCK_H + 1.4, DOCK.z - 2.04, setB);
  const sg = makeBoard(3.0, 0.6, (c, w, h) => { c.fillStyle = "#2b8eff"; c.fillRect(0, 0, w, h); signText(c, "DELIVERIES 🚚", w / 2, h / 2 + 6, h * 0.5, "#ffffff", null); }, { frame: false, glow: 0.8, parent: setB }); sg.position.set(DOCK.x, DOCK_H + 3.3, DOCK.z - 2.02);
  const ramp = box(1.2, 0.08, 2.2, M.std(0x9aa4b8, { metalness: 0.5 }), DOCK.x - 1.0, DOCK_H / 2, DOCK.z + 3.1, setB); ramp.rotation.x = -0.46; }
// potholes along the highway
const HOLES_X = [-14, -9.5, -5, -1.2];
for (const x of HOLES_X) { const h = mesh(new THREE.CircleGeometry(0.55, 20), M.std(0x1a1a22, { roughness: 1 })); h.rotation.x = -PI / 2; h.position.set(x, 0.012, 1.0); h.scale.set(1.3, 0.8, 1); setB.add(h);
  const rim = mesh(new THREE.TorusGeometry(0.55, 0.06, 6, 20), M.std(0x5a5a64)); rim.rotation.x = -PI / 2; rim.position.set(x, 0.02, 1.0); rim.scale.set(1.3, 0.8, 1); setB.add(rim); }
const truckB = makeTruck(setB);
const compB = makeComputer(setB);
const wrapB = new THREE.Group(); setB.add(wrapB);
{ for (const [w, ry, x, z] of [[1.1, 0, 0, 0.37], [1.1, PI, 0, -0.37], [0.78, PI / 2, 0.52, 0], [0.78, -PI / 2, -0.52, 0]]) { const s = makeSheet(wrapB, w, 1.7, 0.1); s.position.set(x, 0.85, z); s.rotation.y = ry; }
  const top = makeSheet(wrapB, 1.1, 0.78, 0.1); top.position.set(0, 1.72, 0); top.rotation.x = -PI / 2; }
const crates = [makeCrate(setB), makeCrate(setB)];
const dollyB = box(1.2, 0.08, 0.9, MAT.iron, 0, 0, 0, setB);
const popB = makePopcorn(setB);
const loungeB = lounge.clone(); setB.add(loungeB);
const sparkB = makePuffs(18, TEX.glowWhite, 0xffe08a, THREE.AdditiveBlending); adopt(sparkB, setB);
const smokeB = makePuffs(12, TEX.smoke, 0x9a9aa4); adopt(smokeB, setB);
const newsB = makePuffs(14, TEX.smoke, 0xf4f0e4); adopt(newsB, setB);
const glintB = makePuffs(16, TEX.glowWhite, 0xbfe8ff, THREE.AdditiveBlending); adopt(glintB, setB);
const kernels = makePuffs(18, TEX.glowWhite, 0xfff4c8); adopt(kernels, setB);
const dustB = makePuffs(10, TEX.smoke, 0xe8d0a8); adopt(dustB, setB);

// ================================================================== TAKE C: macro, inside one air bubble
const setC = new THREE.Group(); scene.add(setC);
const BR = 1.3;
const bigBub = new THREE.Group(); setC.add(bigBub);
const bubShell = mesh(new THREE.SphereGeometry(BR, 48, 24, 0, PI * 2, 0, PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xd8f0ff, roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.32, emissive: 0x3a8aff, emissiveIntensity: 0.15, side: THREE.DoubleSide, depthWrite: false }), false, false);
bigBub.add(bubShell);
const bubRim = mesh(new THREE.SphereGeometry(BR * 1.01, 48, 24, 0, PI * 2, 0, PI / 2), FRES1(0x7ad8ff, 2.2, 2.4), false, false); bigBub.add(bubRim);
const filmC = mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshPhysicalMaterial({ color: 0xbfe0ff, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.35, side: THREE.DoubleSide }), false, false); filmC.rotation.x = -PI / 2; setC.add(filmC);
const sideBubs = [];
for (const [x, z] of [[-3.0, 0.4], [3.0, -0.3], [-1.6, -2.7], [1.7, 2.7], [-1.5, 2.6], [1.6, -2.6]]) { const b = new THREE.Group(); b.position.set(x, 0, z); setC.add(b); b.add(bubShell.clone(), bubRim.clone()); sideBubs.push(b); }
// the machine sitting on top (a computer corner) and the bump pushing up from below
const machC = new THREE.Group(); setC.add(machC);
{ const pl = box(5.0, 0.3, 5.0, M.std(0xb8c4d8, { metalness: 0.4, roughness: 0.3 }), 0, 0.15, 0, machC); withOutline(pl, 0.01); box(1.4, 0.06, 0.8, M.std(0x2a3a5a), 0.6, 0.33, 1.2, machC);
  for (let i = 0; i < 6; i++) { const col = [0xff3a3a, 0xffd23f, 0x3aff7a][i % 3]; cyl(0.08, 0.08, 0.04, M.std(col, { emissive: col, emissiveIntensity: 1.4 }), -1.6 + i * 0.4, 0.32, 2.0, machC, 10); } }
const bumpC = new THREE.Group(); setC.add(bumpC);
{ const b = mesh(new THREE.SphereGeometry(1.0, 28, 16), M.std(0x5a5a64, { roughness: 0.8 })); b.scale.set(1.4, 0.7, 1.2); bumpC.add(b); withOutline(b, 0.01); }
const airDots = []; { const rn = mulberry(5); for (let k = 0; k < 60; k++) { const s = glowSprite(0xbfe8ff, 0.12, TEX.glowWhite, setC); airDots.push({ s, a: rn() * PI * 2, r: rn(), y: rn() }); } }
const arrows = [];
function makeArrow(col) { const g = new THREE.Group(); const m = M.std(col, { emissive: col, emissiveIntensity: 0.8, roughness: 0.4 }); cyl(0.09, 0.09, 0.7, m, 0, 0.35, 0, g, 12); const h = mesh(new THREE.ConeGeometry(0.22, 0.36, 16), m); h.position.y = 0.85; g.add(h); withOutline(h, 0.006); setC.add(g); return g; }
for (let k = 0; k < 3; k++) arrows.push(makeArrow(0xff4a6a)); for (let k = 0; k < 3; k++) arrows.push(makeArrow(0x3aff9a));
const shockRing = mesh(new THREE.TorusGeometry(1, 0.06, 8, 48), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }), false, false); shockRing.rotation.x = PI / 2; setC.add(shockRing);
{ const l1 = new THREE.PointLight(0x5ac8ff, 14, 14, 1.2); l1.position.set(-3, 3, 3); setC.add(l1); const l2 = new THREE.PointLight(0xff5ad8, 10, 14, 1.2); l2.position.set(3.5, 2, -3); setC.add(l2); const l3 = new THREE.PointLight(0xffffff, 4, 8, 1.5); l3.position.set(0, 0.8, 0); setC.add(l3); }

// ================================================================== cast
const hero = makeStick({ shirt: 0xfafcff, collar: true, tie: 0xe8303a, vest: 0x2b8eff, buttons: 0xffffff, hat: "spiky", hatColor: 0x6a3a1a, shoes: 0x3a2418, faceBase: { browCol: "#5a2a10", browW: 13, cute: true }, cute: true });
{ const gm = M.std(0x2a2a30, { roughness: 0.3 }), lm = M.std(0x8ad8ff, { roughness: 0.05, metalness: 0.4, emissive: 0x2a6aa8, emissiveIntensity: 0.4 });   // safety goggles on the forehead
  const band = mesh(new THREE.TorusGeometry(HEAD_R * 1.02, 0.02, 8, 40), gm); band.rotation.x = PI / 2 - 0.35; band.position.y = 0.16; hero.headG.add(band);
  for (const sx of [-1, 1]) { const g = cyl(0.075, 0.075, 0.05, gm, sx * 0.1, 0.27, HEAD_R * 0.86, hero.headG, 20); g.rotation.x = PI / 2 - 0.55; const l = cyl(0.06, 0.06, 0.052, lm, sx * 0.1, 0.275, HEAD_R * 0.86 + 0.005, hero.headG, 20); l.rotation.x = PI / 2 - 0.55; } }
const partner = makeStick({ shirt: 0xffd23f, apron: 0x8a4ac8, collar: true, hat: "quiff", hatColor: 0x1a1410, shoes: 0x3a2418, faceBase: { browCol: "#1a1410", browW: 13, mustache: true, cute: true }, cute: true });
const investor = makeStick({ shirt: 0xfafcff, vest: 0x3a3a48, collar: true, bowtie: 0xe8303a, hat: "bowler", hatColor: 0x1a1a22, shoes: 0x1a1a22, faceBase: { browCol: "#2a1a10", browW: 16, mustache: true, cute: true }, cute: true });
const rival = makeStick({ shirt: 0xfff4e0, apron: 0xa8582a, collar: true, bowtie: 0xffc83a, hat: "cap", hatColor: 0xff7a2a, shoes: 0x3a2418, faceBase: { browCol: "#3a2418", browW: 15, cute: true }, cute: true });
const ibm = makeStick({ shirt: 0xfafcff, vest: 0x2a4ab8, collar: true, tie: 0x1a2a6a, hat: "hair", hatColor: 0x3a2418, shoes: 0x1a1a22, faceBase: { browCol: "#3a2418", browW: 12, cute: true }, cute: true });
const kids = [0, 1, 2].map((k) => makeStick({ shirt: [0xff5a8a, 0x5ac87a, 0xffc83a][k], dress: k === 1 ? 0x5ac87a : undefined, hat: ["afro", "hair", "cap"][k], hatColor: [0x1a1410, 0xc8642a, 0x2b8eff][k], shoes: 0x3a2418, faceBase: { browW: 11, cute: true }, cute: true }));
kids.forEach((k) => k.root.scale.setScalar(0.82));
const ALL = [hero, partner, investor, rival, ibm, ...kids];
const shades = makeShades(hero);
const noPop = makeSheet(setA, 0.7, 0.5, 0.09); noPop.visible = false;
const subBtn = new THREE.Group(); setA.add(subBtn); subBtn.position.set(BENCH.x - 0.75, BTOP, BENCH.z + 0.28);
{ const b = cyl(0.11, 0.12, 0.05, MAT.dark, 0, 0.025, 0, subBtn, 28); withOutline(b, 0.004); }
const subDome = mesh(new THREE.SphereGeometry(0.09, 28, 14, 0, PI * 2, 0, PI / 2), M.std(0xe82020, { roughness: 0.25, emissive: 0xff1010, emissiveIntensity: 0.35 })); subDome.position.y = 0.05; subBtn.add(subDome);
{ const lb = makeBoard(0.36, 0.1, (g, w, h) => { g.fillStyle = "#e82020"; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 30); g.fill(); signText(g, "SUBSCRIBE", w / 2, h / 2 + 3, h * 0.6, "#ffffff", null); }, { frame: false, glow: 0.8, parent: subBtn, transparent: true }); lb.position.set(0, 0.03, 0.16); lb.rotation.x = -0.9; }
const rimL = new THREE.DirectionalLight(0x5ad8ff, 0), rimR = new THREE.DirectionalLight(0xff5ad8, 0);
rimL.position.set(-3, 3.2, -6); rimR.position.set(3.5, 3.2, -6); setA.add(rimL, rimR); rimL.target.position.set(0.4, 1.5, -2.4); rimR.target.position.set(0.4, 1.5, -2.4); setA.add(rimL.target, rimR.target);

// particles
const popPuff = makePuffs(14, TEX.glowWhite, 0xdff4ff, THREE.AdditiveBlending); adopt(popPuff, setA);
const sweat = makePuffs(10, TEX.glowWhite, 0x9ad8ff, THREE.AdditiveBlending); adopt(sweat, setA);
const steamA = makePuffs(10, TEX.smoke, 0xffe8d8); adopt(steamA, setA);
const confetti = makePuffs(26, TEX.glowWhite, 0xffd23f, THREE.AdditiveBlending); adopt(confetti, setA);
const confetti2 = makePuffs(20, TEX.glowWhite, 0xff6ab8, THREE.AdditiveBlending); adopt(confetti2, setA);
const coins = makePuffs(18, TEX.glowWhite, 0xffc83a, THREE.AdditiveBlending); adopt(coins, setA);
const kernA = makePuffs(14, TEX.glowWhite, 0xfff4c8); adopt(kernA, setA);
const motes = makePuffs(20, TEX.glowWhite, 0xfff0c8, THREE.AdditiveBlending); adopt(motes, setA);
const gloom = makePuffs(8, TEX.smoke, 0x8a9a8a); adopt(gloom, setA);

// ================================================================== timing
const L = (n) => LS(n);
const tGlued = wt("glued", 1), tCurt = wt("curtains", 1), tTrapped = wt("trapped", 1), tAir1 = wt("air", 1), tSell1 = wt("sell", 1), tWallp1 = wt("wallpaper", 1);
const tInvestor = wt("investor", 2), tGrabs = wt("grabs", 2), tCollar = wt("collar", 2), tPaid = wt("paid", 2), tFloat = wt("float", 2);
const tLook3 = wt("look", 3), tPops3 = wt("pops", 3), tTrust = wt("trust", 3);
const t1957 = wt("1957", 4), tNobody = wt("nobody", 4), tBumpy = wt("bumpy", 4);
const tGreen = wt("greenhouse", 5), tPlants = wt("plants", 5), tHate = wt("hate", 5);
const tAcross = wt("across", 6), tLaughs = wt("laughs", 6), tWhy = wt("why", 6), tFree = wt("free", 6);
const tSealing = wt("sealing", 7), tSheet = wt("sheet", 7);
const tIbm = wt("ibm", 8), tProblem = wt("problem", 8);
const tComputer = wt("computer", 9), tHouse = wt("house", 9), tCross = wt("cross", 9), tTruck9 = wt("truck", 9);
const tWrap = wt("wrap", 10), tBubbles10 = wt("bubbles", 10);
const tTruck11 = wt("truck", 11), tPothole = wt("pothole", 11), tHighway = wt("highway", 11);
const tCrates = wt("crates", 12), tCracked = wt("cracked", 12), tBubble12 = wt("bubble", 12), tRolls = wt("rolls", 12), tScratch = wt("scratch", 12);
const tPopcorn = wt("popcorn", 13), tFloor = wt("floor", 13);
const tTrick = wt("trick", 14), tCushion = wt("cushion", 14), tBump = wt("bump", 14), tSqueezes = wt("squeezes", 14), tPushes = wt("pushes", 14), tShock = wt("shock", 14), tNever = wt("never", 14), tMachine = wt("machine", 14);
const tSealed = wt("sealed", 15), tBillions = wt("billions", 15);
const tCraziest = wt("craziest", 16), tSold = wt("sold", 16), tPop16 = wt("pop", 16), tPeople = wt("people", 16), tHated = wt("hated", 16);
const tHoliday = wt("holiday", 17), tMonday = wt("monday", 17);
const tPop18 = wt("pop", 18), tRemember = wt("remember", 18), tWallp18 = wt("wallpaper", 18);
const tSub = wt("subscribe", 19) + 0.1, tPopping = wt("popping", 19);
const tB0 = L(11) - 0.15;                 // cut to the highway
const tDock = L(12) - 0.05;               // jump to the dock
const tC0 = L(14) - 0.15, tC1 = L(15) - 0.08;
const tFz0 = tWallp18 - 0.02, tFz1 = tWallp18 + 0.62;     // the irony freeze on "wallpaper"
const tEndFz = tPopping + 0.12;
const COUNT_T = 1.4;

// ================================================================== positions
const HY = 1.95;
const HERO_A = V(BENCH.x, 0, BENCH.z - 0.72), PART_A = V(-0.45, 0, BACK + 0.7), INV_A = V(BENCH.x - 1.1, 0, BENCH.z - 0.3);
const RIV_A = V(BOXY.x, 0.38, BOXY.z - 0.45);
const IBM_A = V(3.4, 0, -0.95);
const HHA = head(HERO_A, HY), PHA = head(PART_A, HY), IHA = head(INV_A, HY + 0.1), RHA = head(RIV_A, HY - 0.25), BHA = head(IBM_A, HY);
const COMPC = COMP_A.clone().add(V(0, 0.95, 0));
const DOCKTOP = DOCK.y + DOCK_H;
const RIV_B = V(DOCK.x + 3.0, DOCK_H + 0.38, DOCK.z - 0.4);
const RHB = head(RIV_B, HY - 0.25);
const TRUCK_DOCK = V(DOCK.x - 9.5, 0, DOCK.z + 3.4);

// ================================================================== cameras
const KS = (t, subj, D, az, el, fov = 44, frac = 0.15) => ({ t, c: FR(subj.clone().add(V(0, -frac * D, 0)), D, az, el, fov) });
const KF = (t, headP, D, az, el, fov = 44) => KS(t, headP, Math.max(3.7, D * 1.45), az, el + 8, fov, 0.13);
const KR = (t, pos, look, fov = 46) => ({ t, c: cam(pos, look, fov) });
function rig(keys) { keys.sort((a, b) => a.t - b.t); for (let i = 1; i < keys.length; i++) if (keys[i].t < keys[i - 1].t + 0.02) keys[i].t = keys[i - 1].t + 0.02; return makeRig(keys); }
const mid = (a, b, u = 0.5) => a.clone().lerp(b, u);
const ROLL = V(BENCH.x, BTOP + 0.3, BENCH.z - 0.1);
const takeA = rig([
  // hook: macro on the shower curtains squeezed through the hot rollers, air domes puffing up
  KR(-0.25, ROLL.clone().add(V(0.9, 0.35, 0.9)), ROLL.clone().add(V(0, -0.1, 0.1)), 40),
  KR(tCurt, ROLL.clone().add(V(0.35, 0.25, 1.0)), ROLL.clone().add(V(0, -0.15, 0.25)), 40),
  KR(tTrapped, ROLL.clone().add(V(-0.25, 0.1, 1.25)), ROLL.clone().add(V(0, -0.3, 0.5)), 40), KR(tAir1 - 0.06, ROLL.clone().add(V(-0.3, 0.05, 1.2)), ROLL.clone().add(V(0, -0.32, 0.5)), 40),
  // whip up to reveal him cranking, then whip to the wall: it's WALLPAPER
  KF(tAir1 + 0.08, HHA, 3.8, 10, 8), KF(tSell1 - 0.1, HHA, 4.2, 16, 8),
  KS(tWallp1 - 0.1, WALLP.clone().add(V(0, 0.15, 0)), 4.4, -6, 3, 46, 0.05), KS(L(2) - 0.12, WALLP.clone().add(V(0.2, 0.15, 0)), 4.0, 6, 3, 46, 0.05),
  // the investor storms in and grabs his collar
  KF(L(2) + 0.08, mid(HHA, IHA), 4.8, 22, 4), KF(tCollar, mid(HHA, IHA), 4.5, 18, 4), KF(tPaid, mid(HHA, IHA), 4.2, 15, 4), KF(tFloat + 0.2, mid(HHA, IHA), 4.0, 12, 4),
  // he doesn't look up; close on the bubble he pops; "Trust the air."
  KF(L(3) + 0.1, HHA, 3.0, -8, 10), KR(tPops3 - 0.15, ROLL.clone().add(V(-0.2, 0.55, 1.45)), ROLL.clone().add(V(-0.1, -0.25, 0.45)), 40), KF(tTrust - 0.12, HHA, 2.7, 4, 8, 42), KF(L(4) - 0.15, HHA, 2.5, 8, 8, 42),
  // whip: 1957 calendar -> the SOLD: 0 wallpaper wall
  KS(L(4) + 0.03, calA.position.clone(), 2.4, 10, 2, 44, 0), KS(tNobody - 0.15, calA.position.clone(), 2.1, -4, 2, 44, 0),
  KS(tNobody + 0.05, WALLP.clone().add(V(0.5, 0.45, 0)), 6.2, 10, 4, 46, 0.05), KS(L(5) - 0.1, WALLP.clone().add(V(0.5, 0.45, 0)), 5.6, -6, 4, 46, 0.05),
  // out the garage door to the greenhouse: the plants hate it
  KR(L(5) + 0.15, V(2.6, 1.9, 2.2), V(6.0, 1.3, -1.6), 50), KR(tGreen + 0.2, V(5.6, 1.9, 0.9), YARD.clone().add(V(0, 0.9, 0.6)), 48),
  KS(tPlants - 0.1, YARD.clone().add(V(0, 0.75, 1.45)), 3.0, 6, 10, 44, 0.05), KS(L(6) - 0.12, YARD.clone().add(V(0, 0.65, 1.45)), 2.6, -6, 12, 44, 0.05),
  // whip across town: the box maker laughs in his lounge chair
  KF(L(6) + 0.03, RHA, 4.6, -14, 6), KF(tLaughs, RHA, 3.9, -8, 6), KF(tWhy, RHA, 3.4, 0, 5), KF(L(7) - 0.12, RHA, 3.1, 6, 5),
  // whip back: he's still sealing, one sheet at a time (the stack grows, night falls)
  KF(L(7) + 0.03, HHA, 3.6, 22, 8), KS(tSealing + 0.2, tg(BENCH.x - 0.3, 1.5, BENCH.z + 0.5), 5.0, 26, 14, 46), KS(L(8) - 0.12, tg(BENCH.x - 0.3, 1.4, BENCH.z + 0.5), 4.6, 34, 14, 46),
  // the computer comes through the garage door
  KR(L(8) + 0.05, V(0.4, 1.8, 3.0), V(4.8, 1.2, 0.3), 50), KR(tProblem, V(0.9, 1.7, 2.8), V(4.2, 1.2, 0.3), 48),
  KR(tComputer - 0.05, COMPC.clone().add(V(-0.6, 0.5, 3.6)), COMPC.clone().add(V(0, 0.2, 0)), 46), KR(tHouse, COMPC.clone().add(V(-0.3, 0.45, 3.1)), COMPC.clone().add(V(0, 0.25, 0)), 46),
  KR(tCross, V(1.0, 1.8, 0.9), V(11.0, 1.3, 0.3), 50), KR(L(10) - 0.12, V(1.6, 1.7, 0.7), V(11.0, 1.3, 0.3), 46),
  // wrap it in bubbles
  KS(L(10) + 0.05, COMPC.clone().add(V(-0.5, 0.5, 0)), 6.4, -12, 10, 46, 0.08), KS(tB0 + 0.2, COMPC.clone().add(V(-0.4, 0.5, 0)), 5.8, -20, 10, 46, 0.08),
]);
const tTruckRun = (t) => clamp((t - (L(11) - 0.4)) / (L(12) - L(11) + 0.2));
const truckX = (t) => lerp(-22, 5, tTruckRun(t));
const takeB = rig([
  // the truck on the highway: low tracking shot beside it
  KR(tB0 - 0.1, V(truckX(tB0) + 5.5, 1.6, 10.5), V(truckX(tB0) + 0.2, 1.1, 0.6), 48),
  KR(tPothole - 0.25, V(truckX(tPothole) + 3.5, 1.0, 8.5), V(truckX(tPothole) - 0.4, 1.0, 0.6), 46),
  KR(tPothole + 0.4, V(truckX(tPothole + 0.4) + 2.5, 1.1, 8.0), V(truckX(tPothole + 0.4) - 0.4, 1.1, 0.6), 46),
  KR(tDock - 0.12, V(truckX(tDock) + 1.0, 1.6, 9.0), V(truckX(tDock) - 0.8, 1.2, 0.6), 48),
  // the dock: the paper crates burst, the bubble one rolls out
  KS(tDock + 0.05, tg(DOCK.x - 1.0, DOCKTOP + 0.8, DOCK.z + 0.4), 6.4, 8, 10, 48, 0.05), KS(tCracked - 0.1, tg(DOCK.x - 1.4, DOCKTOP + 0.6, DOCK.z + 0.4), 5.6, 14, 8, 48, 0.05),
  KS(tCracked + 0.5, tg(DOCK.x - 0.6, DOCKTOP + 0.6, DOCK.z + 0.6), 5.2, 4, 8, 48, 0.05),
  KS(tRolls, tg(DOCK.x - 1.0, DOCKTOP + 0.4, DOCK.z + 2.2), 6.0, -8, 8, 46, 0.05), KS(tScratch + 0.15, tg(DOCK.x - 1.0, DOCKTOP + 0.1, DOCK.z + 3.4), 5.0, -14, 8, 44, 0.05),
  // whip to the box maker: popcorn on the floor
  KF(L(13) - 0.05, RHB, 3.8, -10, 6), KF(tPopcorn, RHB, 3.4, -4, 6), KS(tFloor + 0.05, tg(RIV_B.x, DOCKTOP + 0.8, RIV_B.z), 4.2, -2, 12, 46, 0), KS(tC0 + 0.2, tg(RIV_B.x, DOCKTOP + 0.75, RIV_B.z), 4.0, 4, 12, 46, 0),
]);
const takeC = rig([
  KR(tC0 - 0.05, V(0, 1.6, 7.6), V(0, 0.8, 0), 46), KR(tCushion, V(1.6, 2.2, 5.0), V(0, 0.7, 0), 44),
  KR(tSqueezes, V(2.4, 1.2, 4.3), V(0, 0.5, 0), 44), KR(tPushes, V(1.0, 1.0, 4.6), V(0, 0.7, 0), 44),
  KR(tShock, V(-1.6, 1.6, 4.8), V(0, 1.1, 0), 44), KR(tMachine, V(-2.4, 3.0, 5.4), V(0, 1.6, 0), 46), KR(tC1 + 0.2, V(-2.8, 3.6, 6.2), V(0, 1.7, 0), 48),
]);
const takeE = rig([
  // the ending, back in the workshop
  KS(L(15) - 0.05, tg(BENCH.x + 0.6, 2.4, BENCH.z), 5.4, 10, 6, 48, 0.05), KS(tSealed + 0.1, tg(BENCH.x + 1.0, 2.5, BENCH.z), 5.0, 18, 6, 48, 0.05),
  KS(tBillions, billBoard.position.clone(), 2.9, 10, 2, 44, 0), KS(L(16) - 0.12, billBoard.position.clone(), 2.6, 0, 2, 44, 0),
  KF(L(16) + 0.03, HHA, 2.9, -8, 6, 42), KF(tSold, HHA, 3.2, 4, 6, 44),
  KS(tPop16 - 0.2, tg(2.5, 1.25, 0.6), 4.4, -10, 6, 46, 0.05), KS(tHated, tg(2.9, 1.25, 0.7), 4.8, -18, 6, 46, 0.05),
  KS(L(17) + 0.03, calA.position.clone(), 2.5, 12, 2, 44, 0), KS(tMonday, calA.position.clone().add(V(-0.3, -0.15, 0)), 3.2, -4, 2, 44, 0),
  KF(L(18) - 0.05, mid(HHA, head(V(-1.45, 0, BACK + 0.8), HY), 0.5), 4.4, 8, 4), KF(tPop18, head(V(-1.45, 0, BACK + 0.8), HY), 3.2, 10, 4),
  KF(tRemember, head(V(-1.45, 0, BACK + 0.8), HY), 2.8, 4, 4, 42), KF(tFz0, head(V(-1.45, 0, BACK + 0.8), HY), 2.7, 0, 4, 42), KF(tFz1 + 0.15, head(V(-1.45, 0, BACK + 0.8), HY), 2.9, -2, 4, 42),
  KS(L(19) - 0.05, tg(-1.0, 1.75, -1.9), 4.8, 0, 8, 46, 0.12), KS(tSub, tg(-1.0, 1.75, -1.9), 4.5, 4, 10, 46, 0.12), KS(tEndFz, tg(-1.3, 1.85, -2.2), 4.4, 6, 10, 46, 0.12), KS(DUR + 0.5, tg(-1.3, 1.85, -2.2), 4.3, 6, 10, 46, 0.12),
]);
const WHIPS = [[tAir1 + 0.01, 0, -1], [tWallp1 - 0.2, 1], [L(4) - 0.06, 1], [L(6) - 0.05, -1], [L(7) - 0.05, 1], [tDock - 0.04, 1], [L(13) - 0.12, -1], [L(16) - 0.05, 1], [L(17) - 0.05, -1]];
const moodA = moodTrack([[0, "shop57"], [tSealing - 0.2, "shop57"], [L(8) - 0.4, "night57"], [L(8) + 0.1, "shop57"], [DUR + 1, "shop57"]]);
const moodE = moodTrack([[0, "shop57"], [L(16) - 0.2, "shop57"], [L(16) + 0.3, "shopDim"], [L(17) - 0.1, "shopDim"], [L(17) + 0.3, "shop57"], [DUR + 1, "shop57"]]);

function hideAll() { ALL.forEach((c) => { c.root.visible = false; c.headG.scale.setScalar(1.1); }); }
const squash = (ch, k) => ch.headG.scale.set(1.1 * (1 - 0.05 * k), 1.1 * (1 + 0.08 * k), 1.1 * (1 - 0.03 * k));
let CAMSEG = "A";
const POOLS_A = [popPuff, sweat, steamA, confetti, confetti2, coins, kernA, motes, gloom];

// ================================================================== take A: workshop / yard / box maker / ending
const FREEZES = [[tFz0, tFz1], [tEndFz, 1e9]];
const freezeOf = (t) => FREEZES.find(([a, b]) => t > a && t < b);
function frameA(tr, ending = false) {
  CAMSEG = ending ? "E" : "A";
  const fz = ending ? freezeOf(tr) : null, t = fz ? fz[0] : tr;
  hideAll(); POOLS_A.forEach(hide);
  shades.visible = false; noPop.visible = false; sealedSign.visible = billBoard.visible = ending && t > tSealed - 0.2 && t < L(16) - 0.1;
  // the heat sealer: rollers turn, the heater glows, steam
  const ang = t * 7; rollers[0].rotation.x = ang; rollers[1].rotation.x = -ang; crank.rotation.x = -ang;
  burst(steamA, t, -1, ROLL.clone().add(V(0, 0.1, 0.1)), { life: 1.3, spread: 0.3, rise: 0.5, size: 0.14, op: 0.3, stagger: 1.3 });
  loopBurst(motes, t, -5, 6, V(-1.5, 2.0, 0.2), { life: 6, spread: 1.8, rise: 0.2, size: 0.03, op: 0.5, stagger: 0.37 });
  // the bench sheet inflates row by row out of the rollers during the hook, then stays puffy (one bubble pops on "pops")
  const inflate = sstep(tGlued - 0.2, tAir1 + 0.3, t);
  const popI = 40;
  setSheet(benchSheet, (i, x, y) => { const row = (y + 0.5) / 1.0; let k = clamp(inflate * 1.6 - (1 - row) * 0.6, 0, 1) * (0.9 + 0.1 * Math.sin(t * 5 + i));
    if (i === popI && t > tPops3) k *= 0.05; return k; });
  if (t > tPops3 && t < tPops3 + 0.6) burst(popPuff, t, tPops3, benchSheet.localToWorld(V(benchSheet.userData.pos[popI][0], benchSheet.userData.pos[popI][1], 0.05)), { life: 0.45, spread: 0.25, rise: 0.25, size: 0.07, op: 1, stagger: 0.05 });
  dropSheet.visible = t > tAir1 - 0.3;
  curtP.position.z = BENCH.z - 0.65 + 0.05 * Math.sin(t * 7); curtB.position.z = BENCH.z - 0.62 + 0.05 * Math.cos(t * 7);
  // the stack of sheets grows while he keeps sealing
  const nStack = ending ? 10 : Math.floor(lerp(0, 10, sstep(tSealing - 0.3, L(8) - 0.2, t)));
  stack.forEach((s, k) => (s.visible = k < nStack && t > tSealing - 0.4));
  redrawBoard(calA, ending && t > tHoliday - 0.25 ? "day" : "57");
  soldSign.visible = !ending && t > tNobody - 0.2 && t < L(8);
  if (soldSign.visible) soldSign.scale.setScalar(Math.max(0.01, popIn(t, tNobody - 0.2, 0.3)));
  // the wallpaper wall: puffs up on "wallpaper" in the hook; it's already up for the rest; pops on the loop line
  const wallIn = ending ? 1 : sstep(tWallp1 - 0.4, tWallp1 + 0.3, t);
  setSheet(wallSheet, (i, x, y) => { let k = clamp(wallIn * 2 - (x + 1.6) / 3.2, 0, 1); if (ending && i === 120 && t > tPop18) k *= 0.05; return k; });
  if (ending && t > tPop18 && t < tPop18 + 0.6) burst(popPuff, t, tPop18, wallSheet.localToWorld(V(wallSheet.userData.pos[120][0], wallSheet.userData.pos[120][1], 0.05)), { life: 0.45, spread: 0.3, rise: 0.25, size: 0.08, op: 1, stagger: 0.05 });
  brushA.visible = !ending && t < L(5);
  // greenhouse plants: happy, then they droop and frown under the bubbles
  plants.forEach((p, k) => { const sad = sstep(tPlants - 0.2 + k * 0.12, tHate + 0.2 + k * 0.12, t); p.userData.stem.rotation.z = (k - 1) * 0.15 + sad * (k === 1 ? 1.1 : 0.55) * (k % 2 ? 1 : -1); p.userData.stem.rotation.x = sad * 0.25;
    p.userData.fc.material = sad > 0.5 ? PF.sad : PF.happy; });
  if (t > tHate - 0.3 && t < L(6)) loopBurst(gloom, t, tHate - 0.3, 1.2, YARD.clone().add(V(0, 1.3, 1.45)), { life: 1.2, spread: 0.6, rise: 0.4, size: 0.4, op: 0.35, stagger: 0.4 });

  // ------------------------------------------------ the computer + its wrap + the truck outside
  const compIn = ending ? -1 : sstep(L(8) - 0.2, tComputer - 0.1, t);
  compA.visible = dollyA.visible = !ending && compIn > 0;
  const cp = vl(V(6.2, 0, 0.2), COMP_A, compIn); compA.position.copy(cp).add(V(0, 0.16, 0)); dollyA.position.copy(cp).add(V(0, 0.12, 0)); spinComputer(compA, t);
  const wrapU = sstep(tWrap - 0.15, tBubbles10 + 0.25, t);
  wrapA.visible = !ending && wrapU > 0.01; wrapA.position.copy(compA.position); wrapA.scale.set(1, Math.max(0.01, wrapU), 1);
  truckA.visible = !ending && t > L(8) - 0.3;
  if (truckA.visible) { const hop = t > tTruck9 - 0.05 && t < tTruck9 + 0.4 ? 0.06 * Math.sin((t - tTruck9) * 30) : 0; truckA.position.y = Math.max(0, hop); }

  // ------------------------------------------------ hero at the sealer
  if (!ending || t < L(18) - 0.2) {
    poseAt(hero, HERO_A, 0);
    const yank = !ending && t > tGrabs - 0.05 && t < L(3) + 0.1;
    const tug = yank ? Math.sin((t - tGrabs) * 16) : 0;
    if (yank) poseAt(hero, HERO_A.clone().add(V(-0.06 * Math.max(0, tug), 0, 0)), 0);
    const handle = sealer.localToWorld(V(0.83, 0.36 + 0.3 * Math.cos(ang), -0.3 * Math.sin(ang) + 0.06));
    let rh = toL(hero, handle), lh = toL(hero, ROLL.clone().add(V(-0.35, -0.12, 0.3))), lean = 0.18, nod = 0.12, tilt = 0, turn = 0;
    let f = { eyes: "squint", mouth: "tongue", brow: -0.3, look: { x: 0, y: -0.6 } };
    if (!ending) {
      if (t < L(2)) { const kick = t > tTrapped ? Math.exp(-6 * (t - tTrapped)) : 0; squash(hero, Math.max(kick, ePeak(t))); f.brow = -0.4 - 0.4 * ePeak(t); if (t > tWallp1 - 0.3) f = { eyes: "happy", mouth: "grin", brow: 0.7, look: { x: -0.5, y: 0 } }; }
      else if (t < L(4)) {
        lean = yank ? 0.22 + 0.2 * tug : 0.15; tilt = yank ? 0.15 * tug : 0; turn = yank ? 0.3 : 0;
        if (yank) { squash(hero, 0.4 * Math.abs(tug)); loopBurst(sweat, t, tGrabs, 0.7, hero.headG.localToWorld(V(0, 0.25, 0)), { life: 0.6, spread: 0.5, rise: 0.4, gravity: 1.1, size: 0.08, op: 1, stagger: 0.25 }); }
        f = t > L(3) ? { eyes: "smug", mouth: t > tTrust - 0.1 ? "talkB" : "smirk", brow: 0.5, look: { x: 0, y: -0.5 } } : { eyes: "squint", mouth: "teeth", brow: -0.7, look: { x: 0.1 * tug, y: -0.6 } };
        if (t > tPops3 - 0.3 && t < tPops3 + 0.3) lh = toL(hero, benchSheet.localToWorld(V(benchSheet.userData.pos[popI][0], benchSheet.userData.pos[popI][1], 0.1 - 0.08 * sstep(tPops3 - 0.15, tPops3, t))));
      } else if (t < L(7)) { f = { eyes: "dot", mouth: "flat", brow: -0.2, look: { x: 0, y: -0.5 } }; }
      else if (t < L(8)) { f = { eyes: "squint", mouth: "teeth", brow: -0.6, look: { x: 0, y: -0.6 } }; lean = 0.25; loopBurst(sweat, t, tSealing, 0.9, hero.headG.localToWorld(V(0, 0.25, 0)), { life: 0.6, spread: 0.4, rise: 0.35, gravity: 1.1, size: 0.07, op: 1, stagger: 0.25 }); }
      else { f = t > tComputer ? { eyes: "wide", mouth: "o", brow: 1.0, look: { x: 0.7, y: 0 } } : { eyes: "dot", mouth: "smile", brow: 0.4, look: { x: 0.6, y: 0 } }; turn = 0.5; rh = [0.3, 1.0, 0.1];
        if (t > tWrap - 0.3) { poseAt(hero, vl(HERO_A, COMP_A.clone().add(V(-0.9, 0, 0.5)), sstep(tWrap - 0.6, tWrap - 0.1, t)), 1.0); f = { eyes: "happy", mouth: "grin", brow: 0.6 }; rh = toL(hero, compA.position.clone().add(V(-0.45, 0.4 + 1.2 * wrapU, 0.38))); lh = toL(hero, compA.position.clone().add(V(-0.5, 0.3 + 1.1 * wrapU, -0.1))); lean = 0.1; } }
    } else {
      // ending: proud at the bench, rims, then the popless sheet
      rh = [0.3, 1.0, 0.1]; lh = [-0.3, 1.0, 0.1]; lean = 0.05; nod = 0; f = { eyes: "happy", mouth: "grin", brow: 0.6 };
      if (t > tBillions) { rh = [0.38, 1.6, 0.2]; lh = [-0.38, 1.6, 0.2]; f = { eyes: "happy", mouth: "grin", brow: 0.9 }; }
      if (t > L(16) - 0.1) { f = { eyes: "wide", pin: true, mouth: "o", brow: 1.1, look: { x: 0.5, y: 0 } }; rh = [0.3, 1.0, 0.1]; lh = [-0.3, 1.0, 0.1]; }
      if (t > L(17) - 0.1) { f = { eyes: "happy", mouth: "grin", brow: 0.9 }; rh = [0.38, 1.65, 0.2]; lh = [-0.38, 1.65, 0.2]; }
    }
    hero.pose(P({ rh, lh, lean, nod, tilt, turn })); face(hero, t, 0.3, f);
  }
  // ------------------------------------------------ the partner pastes the wallpaper (hook) and helps later
  if (!ending && t < L(8)) {
    poseAt(partner, PART_A, -1.25);
    const brushP = WALLP.clone().add(V(1.3 + 0.2 * Math.sin(t * 5), -0.2 + 0.4 * Math.cos(t * 3.4), 0.12)); brushA.position.copy(brushP);
    partner.pose(P({ rh: toL(partner, brushP.clone().add(V(0, -0.35, 0.02))), lh: [-0.3, 1.0, 0.1], lean: 0.05, turn: -0.4 }));
    face(partner, t, 0.7, t > tNobody - 0.2 ? { eyes: "dot", mouth: "frown", brow: -0.4 } : { eyes: "happy", mouth: "grin", brow: 0.5, look: { x: -0.4, y: 0 } });
  }
  // ------------------------------------------------ the investor storms in, grabs the collar, shouts
  if (!ending && t > L(2) - 0.25 && t < L(4)) {
    const inI = sstep(L(2) - 0.25, tGrabs - 0.05, t), from = V(-3.6, 0, BENCH.z + 0.6);
    poseAt(investor, vl(from, INV_A, inI), inI < 1 ? facing(from, INV_A) : 0.9);
    const grab = t > tGrabs - 0.1 && t < L(3) + 0.1, tug = grab ? Math.sin((t - tGrabs) * 16) : 0;
    const collar = hero.root.localToWorld(V(-0.06, 1.42, 0.12));
    if (inI < 1) investor.pose({ ...walkPose(t * 16, 1.3), lean: 0.14 });
    else investor.pose(P({ rh: grab ? toL(investor, collar) : [0.3, 1.2, 0.3], lh: grab ? toL(investor, collar.clone().add(V(0, 0.05, 0.08))) : [-0.3, 1.0, 0.1], lean: grab ? 0.3 - 0.16 * tug + 0.08 * ePeak(t, 0.45) : 0.05, nod: grab ? -0.12 - 0.1 * ePeak(t, 0.45) : 0 }));
    if (grab) squash(investor, ePeak(t, 0.45));
    face(investor, t, 0.5, grab ? { eyes: ePeak(t, 0.45) > 0.35 ? "wide" : "squint", pin: true, mouth: energyAt(t) > 0.35 ? "gape" : "wavy", open: 0.2 + 0.7 * ePeak(t, 0.3), brow: -1.3 - 0.4 * ePeak(t, 0.45), look: { x: 0.6, y: 0 } } : { eyes: "squint", mouth: "frown", brow: -1.0, look: { x: 0.6, y: 0 } });
  }
  // ------------------------------------------------ across town: the box maker laughs in his lounge chair
  if (!ending && t > L(6) - 0.5 && t < L(7) + 0.2) {
    poseAt(rival, RIV_A, 0.15);
    const laugh = t > tLaughs - 0.1 && t < tWhy - 0.05, smug = t >= tWhy - 0.05;
    const bob = laugh ? 0.03 * Math.abs(Math.sin(t * 13)) : 0;
    popA.position.copy(rival.root.localToWorld(V(0.36, 0.42, 0.25)));
    rival.pose(P({ hipY: 0.42 - bob, lf: [-0.13, 0.42, 0.9], rf: [0.13, 0.42, 0.9], rh: laugh ? [0.36, 0.9 + 0.1 * Math.abs(Math.sin(t * 9)), 0.35] : [0.32, 0.6, 0.3], lh: smug ? [-0.2, 1.3, -0.15] : laugh ? [-0.2, 0.6, 0.3] : [-0.3, 0.6, 0.1], lean: -0.35 - bob * 2, nod: laugh ? -0.15 : -0.05, tilt: smug ? 0.14 : 0 }));
    face(rival, t, 0.8, laugh ? { eyes: "happy", mouth: "grin", brow: 0.6 } : smug ? { eyes: "smug", mouth: "smirk", brow: 1.0 } : { eyes: "dot", mouth: "smirk", brow: 0.4 });
    if (laugh) squash(rival, ePeak(t));
  }
  popA.visible = !ending && t > L(6) - 0.5 && t < L(7) + 0.2;
  // ------------------------------------------------ the computer man
  if (!ending && t > L(8) - 0.3) {
    const p = vl(V(6.8, 0, 0.9), IBM_A, sstep(L(8) - 0.3, tComputer - 0.1, t)); const moving = t < tComputer - 0.1;
    poseAt(ibm, p, moving ? -PI / 2 : -0.7);
    if (moving) ibm.pose({ ...walkPose(t * 14, 1.1), lean: 0.2, rh: [0.3, 1.05, 0.45], lh: [-0.3, 1.05, 0.45] });
    else ibm.pose(P({ rh: t > tHouse - 0.2 && t < tCross ? [0.35, 1.6, 0.25] : [0.3, 1.0, 0.1], lh: t > tCross ? toL(ibm, V(11, 1.2, 0.4)) : [-0.3, 1.0, 0.1], lean: 0.04 }));
    face(ibm, t, 0.4, t < tComputer ? { eyes: "squint", mouth: "wavy", brow: -0.6, worry: true } : t < tWrap ? { eyes: "wide", mouth: "o", brow: 1.0, look: { x: -0.5, y: 0 } } : { eyes: "happy", mouth: "grin", brow: 0.6 });
    if (moving) loopBurst(sweat, t, L(8) - 0.3, 0.6, ibm.headG.localToWorld(V(0, 0.25, 0)), { life: 0.5, spread: 0.4, rise: 0.3, gravity: 1.0, size: 0.07, op: 1, stagger: 0.25 });
  }
  // ------------------------------------------------ ending extras
  if (ending) {
    rimL.intensity = rimR.intensity = 6 * sstep(L(16) - 0.2, L(16) + 0.4, t) * (1 - sstep(L(17) - 0.2, L(17) + 0.3, t));
    // sales board rolls up to billions, coins fly
    { const u = easeOut(clamp((t - tBillions + 0.2) / COUNT_T)); redrawBoard(billBoard, "r" + (u * 5.5).toFixed(1));
      if (t > tBillions - 0.2 && t < tBillions + COUNT_T + 0.5) loopBurst(coins, t, tBillions - 0.2, 0.7, billBoard.position.clone().add(V(0, 0.2, 0.2)), { life: 0.9, spread: 0.9, rise: 0.8, gravity: 1.2, size: 0.1, op: 1, stagger: 0.4 }); }
    if (t > tSealed - 0.2) sealedSign.scale.setScalar(Math.max(0.01, popIn(t, tSealed - 0.2, 0.3)));
    // the popless sheet: a kid squeezes it, nothing happens; everyone hates it
    if (t > L(16) + 0.2 && t < L(17)) {
      kids.forEach((k, i) => { const p = V(2.1 + i * 0.75, 0, 0.6 + (i % 2) * 0.3); poseAt(k, p, -0.4);
        const hate = t > tPeople - 0.1; if (i === 0) { noPop.visible = true; noPop.position.copy(k.root.localToWorld(V(0, 1.05, 0.38))); noPop.rotation.set(-0.3, -0.4, 0); setSheet(noPop, () => (t > tPop16 - 0.2 ? 0.08 : 0.08)); }
        const sq = i === 0 && t > tPop16 - 0.25 && t < tPop16 + 0.4 ? Math.abs(Math.sin((t - tPop16) * 18)) : 0;
        k.pose(P({ rh: hate ? [0.32, 1.25, 0.3] : i === 0 ? [0.16, 1.05 - 0.04 * sq, 0.42] : [0.3, 1.0, 0.1], lh: hate && i ? [-0.32, 1.25, 0.3] : i === 0 ? [-0.16, 1.05 - 0.04 * sq, 0.42] : [-0.3, 1.0, 0.1], lean: hate ? -0.1 : 0.08 }));
        face(k, t, i * 0.3, hate ? { eyes: "squint", mouth: "frown", brow: -1.1 } : i === 0 && t > tPop16 ? { eyes: "wide", mouth: "flat", brow: 0.6 } : { eyes: "dot", mouth: "smile", brow: 0.3 }); });
    }
    // Bubble Wrap Day: confetti
    if (t > tHoliday - 0.2 && t < L(18)) { burst(confetti, t, tHoliday - 0.2, calA.position.clone().add(V(0, 0.4, 0.5)), { life: 1.6, spread: 1.4, rise: 0.9, gravity: 1.4, size: 0.07, op: 1, stagger: 0.6 }); burst(confetti2, t, tHoliday, calA.position.clone().add(V(-0.3, 0.5, 0.5)), { life: 1.6, spread: 1.4, rise: 0.9, gravity: 1.4, size: 0.07, op: 1, stagger: 0.6 }); }
    // the loop: he stands at the bubble wallpaper, pops one bubble, the shades snap on, then SUBSCRIBE
    if (t > L(18) - 0.2) {
      const HP = V(-1.45, 0, BACK + 0.8); poseAt(hero, HP, -0.15);
      const popHand = wallSheet.localToWorld(V(wallSheet.userData.pos[120][0], wallSheet.userData.pos[120][1], 0.1 - 0.08 * sstep(tPop18 - 0.15, tPop18, t)));
      let rh = t > tPop18 - 0.4 && t < tPop18 + 0.3 ? toL(hero, popHand) : [0.3, 1.0, 0.1], lh = [-0.3, 1.0, 0.1], lean = 0.04, nod = 0, f = { eyes: "dot", mouth: "smile", brow: 0.4 };
      const snap = easeOut(clamp((t - tRemember + 0.05) / 0.14));
      if (t > tRemember - 0.25) { shades.visible = true; const ov = t > tRemember + 0.09 ? 0.14 * Math.exp(-14 * (t - tRemember - 0.09)) * Math.sin((t - tRemember - 0.09) * 40) : 0;
        shades.position.set(0, lerp(0.62, 0, snap), lerp(0.06, 0, snap)); shades.rotation.set(lerp(-1.15, 0, snap) + ov, 0, 0);
        const sw = clamp((t - tRemember - 0.12) / 0.35); shades.userData.glint.material.opacity = sw > 0 && sw < 1 ? Math.sin(PI * sw) : 0;
        const st = shades.userData.streak; st.position.x = lerp(-0.28, 0.28, sw); st.material.opacity = sw > 0 && sw < 1 ? 0.7 * Math.sin(PI * sw) : 0;
        const hit = t > tRemember + 0.05 ? Math.exp(-7 * (t - tRemember - 0.05)) : 0; nod = -0.12 * hit; lean -= 0.06 * hit; squash(hero, Math.max(hit, 0.6 * ePeak(t)));
        f = { eyes: "dot", mouth: "smirk", brow: 0.9, oneBrow: true };
        if (t > tRemember - 0.3 && t < tRemember + 0.1) rh = toL(hero, hero.headG.localToWorld(V(0.3, 0.1, 0.3))); }
      const reach = sstep(tSub - 0.35, tSub - 0.03, t), press = t > tSub ? Math.max(0, 1 - (t - tSub) / 0.25) : 0;
      subDome.position.y = 0.05 - 0.035 * press;
      if (reach > 0) { rh = toL(hero, vl(hero.root.localToWorld(V(0.25, 1.0, 0.3)), subBtn.position.clone().add(V(0, 0.12 - 0.04 * press, 0)), reach)); lean += 0.2 * reach; f = { eyes: "happy", mouth: "grin", brow: 0.6 }; }
      if (t > tSub) burst(confetti, t, tSub, subBtn.position.clone().add(V(0, 0.15, 0)), { life: 0.9, spread: 0.6, rise: 0.7, size: 0.08, op: 1, stagger: 0.3 });
      hero.pose(P({ rh, lh, lean, nod })); face(hero, t, 0.3, f);
    }
  }
  { const pin = ending ? popIn(t, L(19) - 0.4, 0.3) : 0; subBtn.visible = pin > 0.01; subBtn.scale.setScalar(Math.max(0.01, pin));
    if (subBtn.visible) subBtn.position.set(-0.55, BTOP, BENCH.z + 0.28); }

  const c0 = (ending ? takeE : takeA)(tr);
  let c = { pos: c0.pos, look: c0.look, fov: c0.fov };
  if (fz) { const end = fz[0] === tEndFz; c.fov *= 1 - (end ? 0.3 : 0.24) * easeOut(clamp((tr - fz[0]) / (end ? 0.18 : 0.35))); }
  if (!ending && t > tAir1 - 0.2 && t < tSell1) { c.focus = lerp(c.pos.distanceTo(ROLL), c.pos.distanceTo(HHA), sstep(tAir1 - 0.1, tAir1 + 0.35, t)); c.aperture = 0.012; }
  const pulses = ending ? [[tSealed, 0.06], [tBillions, 0.08], [tCraziest, 0.06], [tPop16, 0.05], [tHated, 0.07], [tHoliday, 0.07], [tPop18, 0.07], [tRemember, 0.07], [tSub, 0.08]]
    : [[tGlued, 0.06], [tTrapped, 0.07], [tWallp1, 0.08], [tGrabs, 0.08], [tFloat, 0.07], [tPops3, 0.08], [tTrust, 0.05], [t1957, 0.06], [tBumpy, 0.06], [tHate, 0.06], [tLaughs, 0.06], [tFree, 0.06], [tSheet, 0.05], [tProblem, 0.07], [tHouse, 0.07], [tBubbles10, 0.06]];
  pulses.forEach(([tp, a]) => (c = pulse(c, tr, tp - 0.04, a)));
  return { ...c, mood: ending ? moodE(t) : moodA(t), center: t > L(6) - 0.2 && t < L(7) && !ending ? V(BOXY.x, 0, BOXY.z) : V(1.0, 0, -1.0), shadow: 12 };
}

// ================================================================== take B: highway + dock
function frameB(t) {
  CAMSEG = "B"; hideAll();
  [sparkB, smokeB, newsB, glintB, kernels, dustB].forEach(hide);
  const onRoad = t < tDock;
  // the truck: drives along the road, bounces at each pothole; later parked at the dock
  let tp, bounce = 0;
  if (onRoad) {
    const x = truckX(t); tp = V(x, 0, 0.6);
    for (const hx of HOLES_X) { const d = t - (tPothole - 0.04) - (hx - HOLES_X[2]) * 0.03; void d; }
    const hitT = [tPothole - 0.6, tPothole, tHighway - 0.1];
    for (const h of hitT) { const d = t - h; if (d > 0 && d < 0.6) bounce += (h === tPothole ? 0.42 : 0.18) * Math.exp(-6 * d) * Math.abs(Math.sin(d * 16)); }
    truckB.position.set(x, bounce, 0.6); truckB.rotation.set(0, 0, 0.06 * bounce * Math.sin(t * 20));
    truckB.userData.wheels.forEach((w, i) => (w.rotation.y = t * 12 * (i % 2 ? 1 : 1)));
    if (bounce > 0.05) burst(dustB, t, tPothole, V(x - 1.6, 0.2, 0.6), { life: 0.7, spread: 0.8, rise: 0.3, size: 0.5, op: 0.5, stagger: 0.2 });
  } else { truckB.position.copy(TRUCK_DOCK); truckB.rotation.set(0, 0, 0); tp = TRUCK_DOCK; }
  // cargo: computer + crates ride the bed while on the road; on the dock they are unloaded
  const bedW = (lx, lz) => truckB.localToWorld(V(lx, 0.8, lz));
  if (onRoad) {
    const jump = bounce * 1.6;
    compB.position.copy(bedW(-1.4, 0)).add(V(0, jump * 0.3, 0)); compB.rotation.set(0, PI / 2, 0.02 * Math.sin(t * 30) * bounce);
    crates.forEach((c, i) => { c.position.copy(bedW(0.1 + i * 0.0, i ? 0.5 : -0.5)).add(V(i ? -1.0 : 0.2, jump * (0.6 + i * 0.3), 0)); c.rotation.set(0.1 * bounce * (i ? 1 : -1), 0, 0.15 * bounce); c.scale.setScalar(0.85); breakCrate(c, 0); });
  } else {
    const roll = sstep(tRolls - 0.3, tScratch, t);
    compB.position.set(lerp(DOCK.x - 1.0, DOCK.x - 1.0, roll), lerp(DOCKTOP + 0.12, 0.12, roll), lerp(DOCK.z + 0.8, DOCK.z + 3.9, roll)); compB.rotation.set(-0.46 * Math.sin(PI * roll), 0, 0);
    dollyB.position.copy(compB.position).add(V(0, -0.04, 0)); dollyB.rotation.copy(compB.rotation);
    const crk = sstep(tCracked - 0.1, tCracked + 0.4, t);
    crates.forEach((c, i) => { c.scale.setScalar(0.85); c.position.set(DOCK.x - 3.4 + i * 4.9, DOCKTOP, DOCK.z + 0.6); c.rotation.set(0, i ? -0.3 : 0.3, 0); breakCrate(c, crk);
      if (t > tCracked - 0.1 && t < tCracked + 1.4) { const o = c.position.clone().add(V(0, 0.8, 0.2)); burst(i ? smokeB : newsB, t, tCracked - 0.1, o, { life: 1.2, spread: 1.4, rise: 0.8, size: 0.5, op: 0.7, stagger: 0.3 }); burst(sparkB, t, tCracked, o, { life: 0.6, spread: 1.0, rise: 0.5, gravity: 1.0, size: 0.06, op: 1, stagger: 0.2 }); } });
    if (t > tScratch - 0.3) loopBurst(glintB, t, tScratch - 0.3, 0.8, compB.position.clone().add(V(0, 1.4, 0.4)), { life: 0.8, spread: 0.8, rise: 0.4, size: 0.1, op: 1, stagger: 0.4 });
  }
  dollyB.visible = !onRoad;
  wrapB.position.copy(compB.position); wrapB.rotation.copy(compB.rotation); spinComputer(compB, t);
  // the box maker on the dock with his popcorn
  if (!onRoad) {
    poseAt(rival, RIV_B, -0.5); loungeB.position.set(RIV_B.x, DOCKTOP, RIV_B.z); loungeB.rotation.y = -0.5;
    const shocked = t > tCracked + 0.8, drop = t > tFloor - 0.35;
    rival.pose(P({ hipY: 0.42, lf: [-0.13, 0.42, 0.9], rf: [0.13, 0.42, 0.9], rh: shocked && !drop ? [0.32, 0.95, 0.35] : drop ? toL(rival, rival.headG.localToWorld(V(0.34, -0.12, 0.2))) : [0.32, 0.6, 0.3], lh: drop ? toL(rival, rival.headG.localToWorld(V(-0.34, -0.12, 0.2))) : t < tCracked ? [-0.2, 1.3, -0.15] : [-0.3, 0.6, 0.1], lean: drop ? -0.05 : -0.35, nod: 0 }));
    if (drop) squash(rival, 0.6 + 0.4 * ePeak(t));
    face(rival, t, 0.8, drop ? { eyes: "wide", pin: true, eyeS: 1.25, mouth: "gape", open: 1, brow: 1.5 } : t > tScratch - 0.3 ? { eyes: "wide", pin: true, mouth: "o", brow: 1.2 } : t < tCracked + 0.3 ? { eyes: "smug", mouth: "smirk", brow: 1.0 } : { eyes: "happy", mouth: "grin", brow: 0.6 });
    const hand = rival.root.localToWorld(V(0.36, 0.62, 0.32));
    if (!drop) { popB.position.copy(hand); popB.rotation.set(0, 0, 0); }
    else { const u = clamp((t - tFloor + 0.35) / 0.35); popB.position.set(hand.x, lerp(hand.y, DOCKTOP + 0.0, u * u), hand.z + 0.3 * u); popB.rotation.set(0, 0, lerp(0, 1.5, u));
      if (t > tFloor - 0.05 && t < tFloor + 1.2) burst(kernels, t, tFloor - 0.05, V(hand.x, DOCKTOP + 0.15, hand.z + 0.3), { life: 0.9, spread: 0.9, rise: 0.7, gravity: 1.4, size: 0.08, op: 1, stagger: 0.3 }); }
  }
  popB.visible = !onRoad; loungeB.visible = !onRoad;
  const c0 = takeB(t);
  let c = { pos: c0.pos, look: c0.look, fov: c0.fov };
  if (onRoad) { c.pos = c.pos.clone().add(V(0, bounce * 0.25, 0)); }
  [[tPothole, 0.1], [tHighway, 0.05], [tCracked, 0.08], [tScratch, 0.08], [tPopcorn, 0.05], [tFloor, 0.08]].forEach(([tp2, a]) => (c = pulse(c, t, tp2 - 0.04, a)));
  return { ...c, mood: "road60", center: V(onRoad ? truckB.position.x : DOCK.x, 0, 0), shadow: 14 };
}

// ================================================================== take C: inside one air bubble
function frameC(t) {
  CAMSEG = "C"; hideAll();
  const push = sstep(tBump - 0.2, tSqueezes + 0.3, t) * (1 - sstep(tPushes - 0.1, tPushes + 0.4, t));
  const sq = 1 - 0.45 * push;
  bigBub.scale.set(1 + 0.25 * push, sq, 1 + 0.25 * push);
  bumpC.position.set(0, lerp(-1.4, -0.3, push) - 0.3, 0); bumpC.visible = t > tBump - 0.5;
  machC.position.y = BR * sq + 0.05 + 0.04 * Math.sin(t * 3); filmC.position.y = 0.0;
  sideBubs.forEach((b, i) => b.scale.set(1, 1 + 0.03 * Math.sin(t * 3 + i), 1));
  // air molecules: drift, then crowd together under the squeeze, then spring back
  airDots.forEach((d, i) => { const r = (0.3 + 0.65 * d.r) * BR * (1 + 0.2 * push), a = d.a + t * (0.4 + push * 1.6); const y = (0.15 + 0.7 * d.y) * BR * sq;
    d.s.position.set(Math.cos(a) * r * Math.sqrt(Math.max(0, 1 - (y / (BR * sq)) ** 2)), y, Math.sin(a) * r * Math.sqrt(Math.max(0, 1 - (y / (BR * sq)) ** 2)));
    d.s.material.opacity = 0.5 + 0.5 * push; d.s.scale.setScalar(0.1 + 0.08 * push); });
  bubRim.material.uniforms.k.value = 2.4 + 2.6 * push + 1.5 * ePeak(t, 0.5);
  // squeeze arrows (red, pointing in) then push-back arrows (green, pointing out)
  arrows.forEach((a, i) => { const back = i >= 3, k = i % 3, ang = (k - 1) * 0.7;
    const on = back ? sstep(tPushes - 0.2, tPushes + 0.1, t) * (1 - sstep(tShock + 0.3, tShock + 0.6, t)) : sstep(tSqueezes - 0.3, tSqueezes, t) * (1 - sstep(tPushes - 0.2, tPushes, t));
    a.visible = on > 0.01; a.scale.setScalar(Math.max(0.01, on) * 0.9);
    if (back) { a.position.set(Math.sin(ang) * 0.9, BR * 0.4, Math.cos(ang) * 0.4 + 0.6); a.rotation.set(0, 0, -ang * 0.6); }
    else { a.position.set(Math.sin(ang) * 1.4, -0.3, Math.cos(ang) * 0.5 + 0.8); a.rotation.set(0, 0, PI * 0 + ang * 0.5); } });
  // the shock wave travels up, then fades before it reaches the machine
  const su = clamp((t - tShock + 0.1) / 0.9); shockRing.visible = su > 0 && su < 1;
  shockRing.position.y = lerp(-0.2, BR * 0.75, su); shockRing.scale.setScalar(lerp(1.4, 0.6, su)); shockRing.material.opacity = 0.9 * (1 - su) * (1 - su);
  const c0 = takeC(t);
  let c = { pos: c0.pos, look: c0.look, fov: c0.fov };
  [[tCushion, 0.05], [tSqueezes, 0.06], [tPushes, 0.06], [tShock, 0.06], [tMachine, 0.05]].forEach(([tp, a]) => (c = pulse(c, t, tp - 0.04, a)));
  c.fov *= 1 - 0.035 * ePeak(t, 0.5);
  return { ...c, mood: "macro", center: V(0, 0, 0), shadow: 8 };
}

// ================================================================== overlays
const THUMB = new URLSearchParams(location.search).has("thumb");
const CLIPCHECK = new URLSearchParams(location.search).has("clip");
function thumbText() {
  const g = octx; g.save(); g.textAlign = "center"; g.lineJoin = "round";
  const line = (txt, y, size, fill, stroke = "#14110f", sw = 0.2, rot = 0) => { g.save(); g.translate(W / 2, y); g.rotate(rot); g.font = `700 ${size}px Fredoka, sans-serif`; g.lineWidth = size * sw; g.strokeStyle = stroke; g.strokeText(txt, 0, 0); g.fillStyle = fill; g.fillText(txt, 0, 0); g.restore(); };
  line("WHY", H * 0.085, 120, "#ffffff"); line("BUBBLE WRAP", H * 0.165, 132, "#8ad8ff"); line("EXISTS 🫧", H * 0.245, 120, "#ffd23f", "#14110f", 0.2, -0.03);
  g.restore();
}
const toScreen = (p) => { const v = p.clone().project(camera); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, z: v.z }; };
function impactLines(t, t0, centre, dur = 0.45) {
  const u = (t - t0) / dur; if (u < 0 || u > 1) return;
  const g = octx, rn = mulberry(Math.floor(t0 * 100)); g.save(); g.translate(centre.x, centre.y); g.globalAlpha = 1 - u;
  for (let k = 0; k < 22; k++) { const a = k * 2 * PI / 22 + (rn() - 0.5) * 0.15, r0 = 260 + rn() * 120 + u * 140, r1 = r0 + 160 + rn() * 220;
    g.beginPath(); g.moveTo(Math.cos(a - 0.02) * r0, Math.sin(a - 0.02) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.lineTo(Math.cos(a + 0.02) * r0, Math.sin(a + 0.02) * r0); g.closePath();
    g.fillStyle = "#ffffff"; g.strokeStyle = "#14110f"; g.lineWidth = 5; g.fill(); g.stroke(); }
  g.restore();
}
function chip(txt, x, y, t, t0, col = "#ff4a98", rot = 0, fs = 58) {
  const p = popIn(t, t0, 0.25); if (p <= 0.01) return;
  const g = octx; g.save(); g.translate(x, y); g.rotate(rot); g.scale(p, p); g.font = `700 ${fs}px Fredoka, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
  const w = g.measureText(txt).width + 70, hh = fs * 1.6; g.fillStyle = "rgba(20,17,15,0.35)"; g.beginPath(); g.roundRect(-w / 2 + 6, -hh / 2 + 8, w, hh, hh / 2); g.fill();
  g.fillStyle = col; g.strokeStyle = "#14110f"; g.lineWidth = 7; g.beginPath(); g.roundRect(-w / 2, -hh / 2, w, hh, hh / 2); g.fill(); g.stroke();
  g.fillStyle = "#ffffff"; g.fillText(txt, 0, 4); g.restore();
}
// facts in a slot at the TOP of the frame (never stacked on the captions); each ends before any top chip
const FACTS = [
  [tNobody + 0.05, "1957 · Alfred Fielding + Marc Chavannes"],
  [tComputer - 0.05, "Early 1960s · IBM ships its 1401 computer in it"],
  [tSealed + 0.1, "Sealed Air · founded 1960 · billions in sales"],
  [tHated + 0.15, "2015 · \"iBubble Wrap\" that doesn't pop"],
];
const CHIP_T = [tFloat - 0.05, tTrust - 0.1, tFree - 0.1, tHouse - 0.1, tB0, tCracked, tC0, tCraziest - 0.1, tHoliday - 0.2, tFz0];
const PILL_Y = Math.round(H * 0.085);
function factPill(t) {
  for (let i = 0; i < FACTS.length; i++) {
    const [t0, txt] = FACTS[i]; const t1 = Math.min(t0 + 3.0, (FACTS[i + 1] || [1e9])[0] - 0.1, L(19) - 0.3, ...CHIP_T.filter((c) => c > t0).map((c) => c - 0.1));
    if (t < t0 || t > t1) continue;
    const k = Math.max(0.01, popIn(t, t0, 0.25)) * (1 - sstep(t1 - 0.2, t1, t)); if (k <= 0.01) continue;
    const g = octx; g.save(); let size = 40; g.font = `700 ${size}px Fredoka, sans-serif`;
    while (g.measureText(txt).width > W * 0.74 && size > 28) { size -= 2; g.font = `700 ${size}px Fredoka, sans-serif`; }
    const tw = g.measureText(txt).width, bw = tw + 120, bh = 76;
    g.translate(W / 2, PILL_Y); g.scale(k, k);
    g.fillStyle = "rgba(20,17,15,0.3)"; g.beginPath(); g.roundRect(-bw / 2 + 4, -bh / 2 + 6, bw, bh, bh / 2); g.fill();
    const gr = g.createLinearGradient(0, -bh / 2, 0, bh / 2); gr.addColorStop(0, "#fff36a"); gr.addColorStop(1, "#ffc21a");
    g.fillStyle = gr; g.strokeStyle = "#14110f"; g.lineWidth = 5; g.beginPath(); g.roundRect(-bw / 2, -bh / 2, bw, bh, bh / 2); g.fill(); g.stroke();
    g.fillStyle = "#2b8eff"; g.beginPath(); g.arc(-bw / 2 + bh / 2, 0, bh / 2 - 8, 0, 7); g.fill();
    g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 34px Fredoka, sans-serif"; g.fillStyle = "#fff"; g.fillText("💡", -bw / 2 + bh / 2, 2);
    g.font = `700 ${size}px Fredoka, sans-serif`; g.fillStyle = "#14110f"; g.fillText(txt, bh / 2 - 20, 3); g.restore();
  }
}
const wcv = document.createElement("canvas"); wcv.width = W; wcv.height = H; const wctx = wcv.getContext("2d");
function whipFx(t) {
  for (const [t0, dir, dy = 0] of WHIPS) { const u = (t - t0 + 0.09) / 0.18; if (u <= 0 || u >= 1) continue;
    const k = Math.sin(PI * u); wctx.clearRect(0, 0, W, H); wctx.drawImage(out, 0, 0); const g = octx; g.save();
    for (let i = 1; i <= 7; i++) { g.globalAlpha = 0.2; g.drawImage(wcv, dir * i * 34 * k, dy * i * 34 * k); g.drawImage(wcv, -dir * i * 10 * k, -dy * i * 10 * k); }
    g.restore(); }
}
function freezeFx(t) {
  const fz = freezeOf(t); if (!fz || CAMSEG !== "E") return;
  const end = fz[0] === tEndFz, u = end ? (t - fz[0]) / 1.2 : (t - tFz0) / (tFz1 - tFz0), g = octx;
  g.save(); g.filter = "saturate(0.55) contrast(1.12)"; g.drawImage(out, 0, 0); g.filter = "none";
  const vg = g.createRadialGradient(W / 2, H * 0.38, W * 0.3, W / 2, H * 0.45, H * 0.62); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,10,30,0.6)"); g.fillStyle = vg; g.fillRect(0, 0, W, H);
  if (u < 0.12) { g.fillStyle = `rgba(255,255,255,${0.5 * (1 - u / 0.12)})`; g.fillRect(0, 0, W, H); }
  g.restore();
  if (end) return;
  chip("🧱 WALLPAPER  →  📦 BUBBLE WRAP", W / 2, H * 0.06, t, tFz0 + 0.05, "#2b8eff", -0.03, 46);
  chip("IRONY! 😂", W * 0.74, H * 0.125, t, tFz0 + 0.3, "#e82020", 0.06);
}
function clipCheck() {
  for (const ch of ALL) { if (!ch.root.visible) continue;
    const hc = ch.headG.getWorldPosition(new THREE.Vector3()), s = toScreen(hc); if (s.z > 1 || s.x < -200 || s.x > W + 200 || s.y < -200 || s.y > H + 200) continue;
    const top = toScreen(hc.clone().add(V(0, 0.62, 0))), dist = camera.position.distanceTo(hc);
    const bad = top.y < H * 0.02 || s.x < W * 0.06 || s.x > W * 0.94, band = dist < 6 && s.y > H * 0.58 && s.y < H * 0.75;
    if (bad || band) { octx.save(); octx.strokeStyle = bad ? "#ff0000" : "#ff9900"; octx.lineWidth = 10; octx.strokeRect(s.x - 60, s.y - 60, 120, 120); octx.restore(); } }
}
function post(t) {
  if (CAMSEG === "A") { const sp = toScreen(ROLL.clone().add(V(0, -0.1, 0.3))); impactLines(t, tTrapped - 0.05, sp, 0.4); if (t > tPops3 - 0.1 && t < tPops3 + 0.5) impactLines(t, tPops3 - 0.03, toScreen(benchSheet.localToWorld(V(benchSheet.userData.pos[40][0], benchSheet.userData.pos[40][1], 0))), 0.35); }
  if (CAMSEG === "A") {
    if (t > tFloat - 0.05 && t < L(3) + 0.1) chip("POOL FLOAT?! 🛟", W * 0.5, H * 0.1, t, tFloat - 0.05, "#e8303a", -0.04);
    if (t > tTrust - 0.1 && t < L(4) - 0.1) chip("TRUST THE AIR 🫧", W * 0.5, H * 0.1, t, tTrust - 0.1, "#2b8eff", 0.03);
    if (t > tFree - 0.1 && t < L(7) - 0.1) chip("PAPER = FREE 📰", W * 0.5, H * 0.1, t, tFree - 0.1, "#ff7a2a", -0.03);
    if (t > tHouse - 0.1 && t < tCross) chip("COSTS MORE THAN A 🏠!", W * 0.5, H * 0.1, t, tHouse - 0.1, "#8a4ac8", 0.03);
  }
  if (CAMSEG === "B") {
    if (t > tCracked && t < tRolls - 0.1) chip("CRACKED! 💥", W * 0.5, H * 0.1, t, tCracked, "#e8303a", -0.04);
    if (t > tScratch - 0.1 && t < L(13) - 0.15) chip("NOT A SCRATCH ✨", W * 0.5, H * 0.1, t, tScratch - 0.1, "#2b8eff", 0.03);
  }
  if (CAMSEG === "C") {
    if (t < tSqueezes - 0.2) chip("💨 AIR CUSHION", W / 2, H * 0.1, t, tCushion - 0.1, "#2b8eff", -0.03);
    if (t > tSqueezes - 0.2 && t < tPushes - 0.15) chip("⬇️ SQUEEZE", W / 2, H * 0.1, t, tSqueezes - 0.2, "#e8303a", 0.03);
    if (t > tPushes - 0.15 && t < tShock) chip("⬆️ PUSH BACK", W / 2, H * 0.1, t, tPushes - 0.15, "#1ab86a", -0.03);
    if (t > tShock) chip("🛡️ SHOCK STOPPED!", W / 2, H * 0.1, t, tShock + 0.05, "#ffb81a", 0.02);
  }
  if (CAMSEG === "E") {
    if (t > tCraziest - 0.1 && t < tHated + 0.1) chip(t > tPop16 - 0.1 ? "NO POP?! 😐" : "THE CRAZIEST PART 🤯", W * 0.5, H * 0.1, t, t > tPop16 - 0.1 ? tPop16 - 0.1 : tCraziest - 0.1, "#8a4ac8", -0.03);
    if (t > tHoliday - 0.2 && t < L(18) - 0.1) chip("BUBBLE WRAP DAY 🎉", W * 0.5, H * 0.1, t, tHoliday - 0.2, "#ff4a98", 0.03);
  }
  whipFx(t); freezeFx(t); factPill(t);
  if (CLIPCHECK) clipCheck();
}
const thumbSeg = { t0: -1, t1: 1e9, show: [setA], flash: 0, push: 0, setup: () => { const c = frameA(tAir1 + 0.6); return { ...c, ...FR(HHA.clone().add(V(0.1, -0.7, 0)), 4.2, 14, 2, 46) }; } };

installFrames({
  segments: THUMB ? [thumbSeg] : [
    { t0: -1, t1: tB0 + 0.12, show: [setA], setup: (t) => frameA(t), push: 0 },
    { t0: tB0, t1: tC0 + 0.15, show: [setB], setup: (t) => frameB(t), push: 0, flash: 0.5 },
    { t0: tC0, t1: tC1 + 0.15, show: [setC], setup: (t) => frameC(t), push: 0, flash: 0.6 },
    { t0: tC1, t1: DUR + 1, show: [setA], setup: (t) => frameA(t, true), push: 0, flash: 0.5 },
  ],
  allSets: [setA, setB, setC], flash: true, sat: 1.18, post: THUMB ? thumbText : post,
  warm: THUMB || new URLSearchParams(location.search).has("nowarm") ? [] : [0.3, 2.5, 5, 7.5, 10, 12.5, 15, 17.5, 20, 22.5, 25, 27.5, 30, 32.5, 35, 37.5, 40, 42.5, 45, 47.5, 50, 52.5, 55, 57.5, 60, 62.5],
});
