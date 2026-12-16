// Fire piston Short: 3D stickman scenes, camera, captions. Deterministic: frame f -> image.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const W = 1080, H = 1920, FPS = 30;
const TL = await (await fetch("/build/timeline.json")).json();
await document.fonts.load("700 100px Fredoka"); await document.fonts.load("600 100px Fredoka");
const DUR = TL.duration;

// ------------------------------------------------------------------ helpers
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, u) => a + (b - a) * u;
const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const easeIO = (u) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(u));
const softEase = (u) => lerp(clamp(u), easeIO(u), 0.55); // keeps the camera moving at the ends
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const vl = (a, b, u) => a.clone().lerp(b, u);
function mulberry(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rnd = mulberry(1234);
const R = (a, b) => a + (b - a) * rnd();
function pop(t, t0, dur = 0.25) { // overshoot pop-in scale
  const u = clamp((t - t0) / dur); if (u <= 0) return 0;
  return 1 + Math.sin(u * Math.PI) * 0.18 * (1 - u) + 0 * u - (1 - u) * (1 - u) * (1 - u) * 1;
}
function popIn(t, t0, dur = 0.22) { const u = clamp((t - t0) / dur); if (u <= 0) return 0; const s = 1.70158 * 1.3; const v = u - 1; return 1 + v * v * ((s + 1) * v + s); }

// word lookup: first word with key in line (or anywhere)
function wt(key, line, which = "start") {
  const w = TL.words.find((w) => w.key === key && (line == null || w.line === line));
  if (!w) throw new Error("word " + key + " " + line);
  return w[which];
}
const LS = (n) => TL.lines[n - 1].start;
const LE = (n) => TL.lines[n - 1].end;

// ------------------------------------------------------------------ renderer
const out = document.getElementById("out");
const octx = out.getContext("2d");
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.domElement.id = "gl";
document.body.appendChild(renderer.domElement);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 400);
scene.fog = new THREE.Fog(0xf2d6a8, 20, 90);

// ------------------------------------------------------------------ textures
function canvasTex(w, h, draw, repeat) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.userData.canvas = c; t.userData.ctx = g;
  return t;
}
function speckle(g, w, h, n, colors, rmin, rmax, alpha = 0.5) {
  const r2 = mulberry(w * 7 + h + n);
  for (let i = 0; i < n; i++) {
    g.globalAlpha = alpha * (0.4 + 0.6 * r2());
    g.fillStyle = colors[Math.floor(r2() * colors.length)];
    const r = rmin + (rmax - rmin) * r2();
    g.beginPath(); g.ellipse(r2() * w, r2() * h, r, r * (0.5 + r2()), r2() * 3, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
}
const TEX = {};
TEX.grass = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#6f9a3c"; g.fillRect(0, 0, w, h); speckle(g, w, h, 1800, ["#5d8a30", "#86ad4a", "#4f7a2a", "#9bbd5a"], 2, 7, 0.55); }, [26, 26]);
TEX.dirt = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#a57a4f"; g.fillRect(0, 0, w, h); speckle(g, w, h, 1500, ["#8c6640", "#b98d5e", "#7a5636", "#c49b6b"], 2, 8, 0.5); }, [3, 3]);
TEX.bamboo = canvasTex(512, 512, (g, w, h) => {
  for (let x = 0; x < w; x += 32) {
    const gr = g.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, "#9c7a3e"); gr.addColorStop(0.5, "#d6b672"); gr.addColorStop(1, "#8a6a32");
    g.fillStyle = gr; g.fillRect(x, 0, 32, h);
    g.fillStyle = "rgba(90,60,20,0.6)"; for (let y = (x * 7) % 90; y < h; y += 110) g.fillRect(x, y, 32, 5);
  }
}, [2, 1]);
TEX.thatch = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#b8924e"; g.fillRect(0, 0, w, h);
  const r2 = mulberry(9);
  for (let i = 0; i < 2600; i++) { g.strokeStyle = ["#9c7836", "#d2ad66", "#8a6a2c", "#e0c07a"][i % 4]; g.lineWidth = 1 + r2() * 2; const x = r2() * w, y = r2() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r2() - 0.5) * 6, y + 18 + r2() * 26); g.stroke(); }
  g.fillStyle = "rgba(80,55,20,0.35)"; for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 6);
}, [3, 2]);
TEX.wood = canvasTex(256, 512, (g, w, h) => {
  g.fillStyle = "#8b5a2b"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { g.strokeStyle = i % 2 ? "rgba(60,35,15,0.35)" : "rgba(180,120,70,0.3)"; g.lineWidth = 2 + (i % 3); g.beginPath(); const x = (i / 40) * w; g.moveTo(x, 0); g.bezierCurveTo(x + 10, h * 0.3, x - 10, h * 0.6, x + 4, h); g.stroke(); }
});
TEX.planks = canvasTex(512, 512, (g, w, h) => {
  for (let y = 0; y < h; y += 64) { g.fillStyle = ["#7a4f2a", "#86592f", "#6f4625", "#8f6236"][(y / 64) % 4]; g.fillRect(0, y, w, 64); g.fillStyle = "rgba(40,20,5,0.55)"; g.fillRect(0, y, w, 4); }
  speckle(g, w, h, 300, ["#5a3a1c", "#a07040"], 2, 10, 0.25);
}, [4, 4]);
TEX.trunk = canvasTex(128, 512, (g, w, h) => { g.fillStyle = "#8a6a46"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 22) { g.fillStyle = "rgba(60,40,20,0.55)"; g.fillRect(0, y, w, 6); g.fillStyle = "rgba(190,160,120,0.35)"; g.fillRect(0, y + 8, w, 4); } }, [1, 3]);
TEX.asphalt = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#4a4a50"; g.fillRect(0, 0, w, h); speckle(g, w, h, 2500, ["#3c3c42", "#5a5a60", "#66666c"], 1, 3, 0.6); }, [2, 30]);
TEX.straw = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#e2c27a"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(150,110,40,0.55)"; g.lineWidth = 3; for (let i = 0; i < w; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } for (let j = 0; j < h; j += 24) { g.beginPath(); g.moveTo(0, j); g.lineTo(w, j); g.stroke(); } });
function radial(inner, outer) { return canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(0.35, inner.replace(/[\d.]+\)$/, "0.55)")); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, w, h); }); }
TEX.glowWarm = radial("rgba(255,220,140,1)", "rgba(255,120,30,0)");
TEX.glowWhite = radial("rgba(255,255,240,1)", "rgba(255,240,200,0)");
TEX.smoke = radial("rgba(230,230,230,0.9)", "rgba(200,200,200,0)");
TEX.leaf = canvasTex(128, 512, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  g.fillStyle = "#3f8a2e"; g.beginPath(); g.moveTo(w / 2, 0);
  for (let i = 0; i <= 20; i++) { const y = (i / 20) * h; const ww = Math.sin((i / 20) * Math.PI) * w * 0.48 * (i % 2 ? 1 : 0.78); g.lineTo(w / 2 + ww, y); }
  for (let i = 20; i >= 0; i--) { const y = (i / 20) * h; const ww = Math.sin((i / 20) * Math.PI) * w * 0.48 * (i % 2 ? 0.78 : 1); g.lineTo(w / 2 - ww, y); }
  g.fill(); g.strokeStyle = "#a6cf5a"; g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
  g.strokeStyle = "rgba(30,80,20,0.6)"; g.lineWidth = 2; for (let i = 1; i < 20; i++) { const y = (i / 20) * h; g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w * 0.15, y + 20); g.moveTo(w / 2, y); g.lineTo(w * 0.85, y + 20); g.stroke(); }
});
TEX.fern = canvasTex(256, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.strokeStyle = "#2f7a2a"; g.lineWidth = 3;
  for (let k = 0; k < 7; k++) {
    const a = -Math.PI / 2 + (k - 3) * 0.33; const x0 = w / 2, y0 = h;
    g.beginPath(); g.moveTo(x0, y0); const x1 = x0 + Math.cos(a) * w * 0.48, y1 = y0 + Math.sin(a) * h * 0.95; g.quadraticCurveTo(x0 + Math.cos(a) * w * 0.2, y0 + Math.sin(a) * h * 0.6, x1, y1); g.stroke();
    for (let s = 0.15; s < 1; s += 0.07) { const px = lerp(x0, x1, s), py = lerp(y0, y1, s); g.fillStyle = ["#3d8c30", "#56a63e", "#2f7326"][Math.floor(s * 20) % 3]; g.beginPath(); g.ellipse(px, py, 12 * (1.1 - s), 5, a + 1.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(px, py, 12 * (1.1 - s), 5, a - 1.2, 0, 7); g.fill(); }
  }
});
TEX.sky = null;

// ------------------------------------------------------------------ materials
const M = {
  std: (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85, metalness: 0 }, o)),
  black: new THREE.MeshBasicMaterial({ color: 0x111111 }),
  outline: new THREE.MeshBasicMaterial({ color: 0x141414, side: THREE.BackSide }),
};
function withOutline(mesh, thick = 0.025) {
  const o = new THREE.Mesh(mesh.geometry, M.outline);
  o.userData.isOutline = true; o.castShadow = false;
  mesh.geometry.computeBoundingSphere();
  const r = mesh.geometry.boundingSphere.radius; const s = (r + thick) / r;
  o.scale.set(s, s, s); mesh.add(o); return mesh;
}
function mesh(geo, mat, cast = true, recv = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; return m; }

// ------------------------------------------------------------------ sky + lights
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x6fb6e8) }, bot: { value: new THREE.Color(0xffd9a0) }, sunDir: { value: V(0.4, 0.2, -1).normalize() }, sunCol: { value: new THREE.Color(0xfff0c0) } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol; varying vec3 vP;
    void main(){ float h = clamp(vP.y*1.6+0.15,0.0,1.0); vec3 c = mix(bot, top, pow(h,0.8));
      float s = max(dot(normalize(vP), sunDir),0.0); c += sunCol*pow(s,60.0)*0.8 + sunCol*pow(s,6.0)*0.18;
      gl_FragColor = vec4(c,1.0);
      #include <colorspace_fragment>
    }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), skyMat);
scene.add(sky);
const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x6b5a3a, 1.0); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffe2b0, 2.6);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 80 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
scene.add(sun, sun.target);

const MOODS = {
  golden: { top: 0x5ea8e6, bot: 0xffdcae, sun: 0xffe2b4, sunI: 2.7, sunDir: [-8, 14, 10], hemiS: 0xcde6ff, hemiG: 0x7a6440, hemiI: 1.05, fog: 0xf0dcb8, fogN: 24, fogF: 95, exp: 1.0, sunSky: [-0.5, 0.25, -1] },
  dusk: { top: 0x4a5c9a, bot: 0xffa868, sun: 0xffb070, sunI: 1.9, sunDir: [-10, 7, 8], hemiS: 0xb8c4f0, hemiG: 0x6a4a30, hemiI: 0.85, fog: 0xe8a878, fogN: 22, fogF: 90, exp: 1.05, sunSky: [-0.6, 0.12, -1] },
  rain: { top: 0x6d8094, bot: 0xb3c0ca, sun: 0xc8d8ea, sunI: 0.9, sunDir: [-6, 14, 6], hemiS: 0xc0d0e0, hemiG: 0x4a5560, hemiI: 1.35, fog: 0x9eafbd, fogN: 10, fogF: 55, exp: 1.0, sunSky: [0, 0.5, -1] },
  lab: { top: 0x1d3a4a, bot: 0x2c4a58, sun: 0xffd8a8, sunI: 1.6, sunDir: [4, 12, 10], hemiS: 0x6fa0c0, hemiG: 0x3a2a20, hemiI: 1.15, fog: 0x1f3644, fogN: 30, fogF: 120, exp: 1.35, sunSky: [0, -1, 0] },
  sunset: { top: 0x4e63ad, bot: 0xffb070, sun: 0xffbe80, sunI: 2.3, sunDir: [6, 8, -10], hemiS: 0xc0c8f0, hemiG: 0x6a5038, hemiI: 0.9, fog: 0xf0b088, fogN: 30, fogF: 140, exp: 1.02, sunSky: [0.4, 0.12, -1] },
};
function setMood(name, center) {
  const m = MOODS[name];
  skyMat.uniforms.top.value.set(m.top); skyMat.uniforms.bot.value.set(m.bot);
  skyMat.uniforms.sunDir.value.set(...m.sunSky).normalize(); skyMat.uniforms.sunCol.value.set(m.sun);
  sun.color.set(m.sun); sun.intensity = m.sunI;
  sun.position.set(center.x + m.sunDir[0], center.y + m.sunDir[1], center.z + m.sunDir[2]);
  sun.target.position.copy(center);
  hemi.color.set(m.hemiS); hemi.groundColor.set(m.hemiG); hemi.intensity = m.hemiI;
  scene.fog.color.set(m.fog); scene.fog.near = m.fogN; scene.fog.far = m.fogF;
  renderer.toneMappingExposure = m.exp;
  sky.position.copy(center);
}

// ------------------------------------------------------------------ characters
const FACE_W = 1.75, FACE_H = 1.55;
function drawFace(g, st, look) {
  const w = 512, h = 512; g.clearRect(0, 0, w, h);
  const ink = "#151515";
  const ex = 140, ey = 228, eyeR = st.eyes === "big" ? 30 : st.eyes === "squint" ? 18 : 23;
  const lx = look.x * 14, ly = look.y * 10;
  g.fillStyle = ink;
  for (const s of [-1, 1]) {
    const x = w / 2 + s * ex * 0.62 + lx, y = ey + ly;
    if (st.blink || st.eyes === "closed") { g.lineWidth = 9; g.strokeStyle = ink; g.lineCap = "round"; g.beginPath(); g.moveTo(x - 20, y); g.quadraticCurveTo(x, y + 12, x + 20, y); g.stroke(); }
    else if (st.eyes === "happy") { g.lineWidth = 10; g.strokeStyle = ink; g.lineCap = "round"; g.beginPath(); g.moveTo(x - 22, y + 8); g.quadraticCurveTo(x, y - 18, x + 22, y + 8); g.stroke(); }
    else { g.beginPath(); g.ellipse(x, y, eyeR * 0.85, eyeR * (st.eyes === "squint" ? 0.55 : 1.1), 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x + eyeR * 0.3, y - eyeR * 0.35, eyeR * 0.28, 0, 7); g.fill(); g.fillStyle = ink; }
  }
  // brows
  g.strokeStyle = st.browCol || ink; g.lineCap = "round"; g.lineWidth = st.browW || 11;
  const b = st.brow || 0; // >0 raised, <0 angry/frown
  for (const s of [-1, 1]) {
    const x = w / 2 + s * ex * 0.62 + lx * 0.5, y = ey - 62 - (b > 0 ? b * 26 : 0);
    const tilt = b < 0 ? -b * 16 : (st.worry ? -14 : 0);
    g.beginPath(); g.moveTo(x - s * 30, y + (b < 0 ? -tilt : tilt * 0.6)); g.quadraticCurveTo(x, y - 10 - (b > 0 ? 6 : 0), x + s * 30, y + (b < 0 ? tilt : -tilt * 0.6)); g.stroke();
  }
  if (st.mustache) { g.fillStyle = st.browCol; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(w / 2 + s * 34, 318, 40, 15, s * -0.25, 0, 7); g.fill(); } }
  // mouth
  const my = st.mustache ? 352 : 330; g.lineWidth = 9; g.strokeStyle = ink; g.fillStyle = "#3a1414";
  const mouth = st.mouth;
  g.beginPath();
  if (mouth === "smile") { g.moveTo(w / 2 - 44, my - 8); g.quadraticCurveTo(w / 2, my + 30, w / 2 + 44, my - 8); g.stroke(); }
  else if (mouth === "grin" || mouth === "talkA") { const o = mouth === "talkA" ? 26 : 40; g.moveTo(w / 2 - 50, my - 10); g.quadraticCurveTo(w / 2, my + o + 22, w / 2 + 50, my - 10); g.closePath(); g.fill(); g.stroke(); if (mouth === "grin") { g.fillStyle = "#fff"; g.fillRect(w / 2 - 34, my - 6, 68, 9); } }
  else if (mouth === "talkB") { g.ellipse(w / 2, my + 4, 22, 14, 0, 0, 7); g.fill(); g.stroke(); }
  else if (mouth === "o") { g.ellipse(w / 2, my + 8, 22, 30, 0, 0, 7); g.fill(); g.stroke(); }
  else if (mouth === "puff") { g.ellipse(w / 2, my + 2, 11, 11, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = "rgba(255,150,150,0.35)"; for (const s of [-1, 1]) { g.beginPath(); g.arc(w / 2 + s * 92, my - 18, 30, 0, 7); g.fill(); } }
  else if (mouth === "frown") { g.moveTo(w / 2 - 38, my + 16); g.quadraticCurveTo(w / 2, my - 14, w / 2 + 38, my + 16); g.stroke(); }
  else if (mouth === "flat") { g.moveTo(w / 2 - 34, my + 4); g.lineTo(w / 2 + 34, my + 4); g.stroke(); }
  else if (mouth === "smirk") { g.moveTo(w / 2 - 36, my + 6); g.quadraticCurveTo(w / 2 + 10, my + 18, w / 2 + 42, my - 12); g.stroke(); }
  if (st.blush) { g.fillStyle = "rgba(255,140,140,0.28)"; for (const s of [-1, 1]) { g.beginPath(); g.arc(w / 2 + s * 120, 300, 26, 0, 7); g.fill(); } }
}

const HEAD_R = 0.33;
function makeStick(opt) {
  const root = new THREE.Group();
  const shirt = M.std(opt.shirt, { roughness: 0.75 });
  const pelvis = new THREE.Group(); root.add(pelvis);
  const torso = new THREE.Group(); pelvis.add(torso);
  const body = mesh(new THREE.CapsuleGeometry(0.2, 0.4, 8, 16), shirt);
  body.position.y = 0.4; body.scale.set(1, 1, 0.85); withOutline(body, 0.022); torso.add(body);
  if (opt.belt) { const belt = mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.06, 24), M.std(opt.belt)); belt.position.y = 0.2; belt.scale.z = 0.85; torso.add(belt); }
  if (opt.straps) { for (const s of [-1, 1]) { const st = mesh(new THREE.BoxGeometry(0.05, 0.42, 0.02), M.std(opt.straps)); st.position.set(s * 0.09, 0.42, 0.172); torso.add(st); } const bib = mesh(new THREE.BoxGeometry(0.24, 0.2, 0.02), M.std(opt.straps)); bib.position.set(0, 0.32, 0.168); torso.add(bib); }
  const headG = new THREE.Group(); headG.position.y = 0.86 + HEAD_R * 0.92; torso.add(headG);
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, emissive: 0xffffff, emissiveIntensity: 0.12 });
  const head = mesh(new THREE.SphereGeometry(HEAD_R, 48, 32), headMat); withOutline(head, 0.018); headG.add(head);
  // face decal on a sphere patch
  const fc = document.createElement("canvas"); fc.width = fc.height = 512; const fg = fc.getContext("2d");
  const ftex = new THREE.CanvasTexture(fc); ftex.colorSpace = THREE.SRGBColorSpace; ftex.anisotropy = 4;
  const faceGeo = new THREE.SphereGeometry(HEAD_R * 1.004, 48, 32, Math.PI / 2 - FACE_W / 2, FACE_W, Math.PI / 2 - FACE_H / 2, FACE_H);
  const face = new THREE.Mesh(faceGeo, new THREE.MeshBasicMaterial({ map: ftex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  headG.add(face);
  // hair / hats
  const ink = M.std(0x1a1a1a, { roughness: 0.6 });
  if (opt.style === "grandpa") {
    const hairM = M.std(0xd8d8d8, { roughness: 0.9 });
    for (const s of [-1, 1]) { const tuft = mesh(new THREE.SphereGeometry(0.11, 16, 12), hairM); tuft.position.set(s * 0.29, -0.02, -0.08); tuft.scale.set(0.7, 1, 1.2); headG.add(tuft); }
    const back = mesh(new THREE.SphereGeometry(0.2, 16, 12), hairM); back.position.set(0, 0.0, -0.22); back.scale.set(1.4, 0.8, 0.7); headG.add(back);
    const hat = mesh(new THREE.ConeGeometry(0.62, 0.34, 40, 1, true), new THREE.MeshStandardMaterial({ map: TEX.straw, color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide }));
    hat.position.y = HEAD_R * 0.78 + 0.13; hat.rotation.x = -0.12; withOutline(hat, 0.012); headG.add(hat);
    const band = mesh(new THREE.TorusGeometry(0.3, 0.02, 8, 40), M.std(0x7a3b1c)); band.rotation.x = Math.PI / 2 - 0.12; band.position.y = HEAD_R * 0.78 + 0.0; headG.add(band);
  } else if (opt.style === "boy") {
    const cap = mesh(new THREE.SphereGeometry(HEAD_R * 1.03, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), ink); cap.rotation.x = -0.35; headG.add(cap);
    for (let i = 0; i < 4; i++) { const sp = mesh(new THREE.ConeGeometry(0.06, 0.18, 10), ink); sp.position.set(-0.1 + i * 0.07, HEAD_R * 0.95, 0.08 - i * 0.04); sp.rotation.z = -0.5 + i * 0.3; sp.rotation.x = 0.4; headG.add(sp); }
  } else if (opt.style === "trucker") {
    const capM = M.std(0xd83a2e, { roughness: 0.6 });
    const cap = mesh(new THREE.SphereGeometry(HEAD_R * 1.04, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.45), capM); cap.rotation.x = -0.15; withOutline(cap, 0.01); headG.add(cap);
    const brim = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 24, 1, false, -Math.PI / 2, Math.PI), capM); brim.position.set(0, HEAD_R * 0.5, 0.2); brim.rotation.x = 0.15; brim.scale.z = 1.4; headG.add(brim);
  }
  // limbs
  const limbGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
  const mk = (r) => { const m = mesh(limbGeo, M.black, true, false); m.userData.r = r; root.add(m); return m; };
  const limbs = { la: [mk(0.028), mk(0.026)], ra: [mk(0.028), mk(0.026)], ll: [mk(0.032), mk(0.03)], rl: [mk(0.032), mk(0.03)] };
  const jointGeo = new THREE.SphereGeometry(1, 10, 8);
  const hands = { l: mesh(jointGeo, M.black), r: mesh(jointGeo, M.black) }; hands.l.scale.setScalar(0.05); hands.r.scale.setScalar(0.05);
  const feet = { l: mesh(jointGeo, M.black), r: mesh(jointGeo, M.black) }; for (const f of [feet.l, feet.r]) f.scale.set(0.06, 0.04, 0.1);
  const elbows = [mesh(jointGeo, M.black), mesh(jointGeo, M.black), mesh(jointGeo, M.black), mesh(jointGeo, M.black)];
  elbows[0].scale.setScalar(0.027); elbows[1].scale.setScalar(0.027); elbows[2].scale.setScalar(0.031); elbows[3].scale.setScalar(0.031);
  root.add(hands.l, hands.r, feet.l, feet.r, ...elbows);
  const shL = new THREE.Object3D(), shR = new THREE.Object3D(); shL.position.set(-0.19, 0.66, 0); shR.position.set(0.19, 0.66, 0); torso.add(shL, shR);
  const hipL = new THREE.Object3D(), hipR = new THREE.Object3D(); hipL.position.set(-0.1, 0.06, 0); hipR.position.set(0.1, 0.06, 0); torso.add(hipL, hipR);
  const st = { fkey: "" };
  const ch = { root, pelvis, torso, headG, hands, opt, face: { canvas: fc, ctx: fg, tex: ftex }, st };
  ch.setFace = (f, look = { x: 0, y: 0 }) => {
    const full = Object.assign({ eyes: "dot", brow: 0, mouth: "smile" }, opt.faceBase || {}, f);
    const key = JSON.stringify([full, look]);
    if (key !== st.fkey) { drawFace(fg, full, look); ftex.needsUpdate = true; st.fkey = key; }
  };
  const tmp = new THREE.Vector3();
  function seg(m, a, b) {
    const d = tmp.subVectors(b, a); const len = d.length();
    m.position.copy(a).addScaledVector(d, 0.5);
    m.scale.set(m.userData.r, len, m.userData.r);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
  }
  function ik(S, T, l1, l2, pole) {
    const dir = T.clone().sub(S); let d = dir.length(); dir.normalize();
    d = clamp(d, Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.999);
    const Tc = S.clone().addScaledVector(dir, d);
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d); const hgt = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const n = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (n.lengthSq() < 1e-6) n.set(0, 0, 1); n.normalize();
    return [S.clone().addScaledVector(dir, a).addScaledVector(n, hgt), Tc];
  }
  // pose: positions in root-local space
  ch.pose = (p) => {
    pelvis.position.set(p.hipX || 0, p.hipY ?? 0.78, p.hipZ || 0);
    torso.rotation.set(p.lean || 0, p.twist || 0, p.side || 0);
    headG.rotation.set(p.nod || 0, p.turn || 0, p.tilt || 0);
    root.updateMatrixWorld(true);
    const loc = (o) => root.worldToLocal(o.getWorldPosition(new THREE.Vector3()));
    const sL = loc(shL), sR = loc(shR), hL = loc(hipL), hR = loc(hipR);
    const arm = 0.37, leg = 0.41;
    const lh = V(...(p.lh || [-0.3, 0.98, 0.04])), rh = V(...(p.rh || [0.3, 0.98, 0.04]));
    const lf = V(...(p.lf || [-0.13, 0.04, 0.03])), rf = V(...(p.rf || [0.13, 0.04, 0.03]));
    const [eL, hl2] = ik(sL, lh, arm, arm, V(...(p.lpole || [-0.6, -0.2, -0.8])));
    const [eR, hr2] = ik(sR, rh, arm, arm, V(...(p.rpole || [0.6, -0.2, -0.8])));
    const [kL, fl2] = ik(hL, lf, leg, leg, V(...(p.kpoleL || p.kpole || [0, 0, 1])));
    const [kR, fr2] = ik(hR, rf, leg, leg, V(...(p.kpoleR || p.kpole || [0, 0, 1])));
    seg(limbs.la[0], sL, eL); seg(limbs.la[1], eL, hl2); seg(limbs.ra[0], sR, eR); seg(limbs.ra[1], eR, hr2);
    seg(limbs.ll[0], hL, kL); seg(limbs.ll[1], kL, fl2); seg(limbs.rl[0], hR, kR); seg(limbs.rl[1], kR, fr2);
    hands.l.position.copy(hl2); hands.r.position.copy(hr2); feet.l.position.copy(fl2).add(V(0, 0.0, 0.04)); feet.r.position.copy(fr2).add(V(0, 0, 0.04));
    elbows[0].position.copy(eL); elbows[1].position.copy(eR); elbows[2].position.copy(kL); elbows[3].position.copy(kR);
    ch.handL = hl2; ch.handR = hr2;
  };
  ch.place = (x, y, z, ry = 0) => { root.position.set(x, y, z); root.rotation.set(0, ry, 0); root.updateMatrixWorld(true); };
  root.traverse((o) => { if (o.isMesh && !o.userData.isOutline && o.material !== M.black) o.castShadow = true; });
  scene.add(root);
  return ch;
}

const grandpa = makeStick({ shirt: 0x2f8f83, belt: 0x6b3a1e, style: "grandpa", faceBase: { browCol: "#9a9a9a", browW: 16, mustache: true } });
const boy = makeStick({ shirt: 0xf08a24, style: "boy", faceBase: { blush: true } });
const trucker = makeStick({ shirt: 0x4a78c2, straps: 0x2c4f8a, style: "trucker" });
boy.root.scale.setScalar(0.82);

// blink + talk helpers
function blinkAt(t, seed) { const p = 3.1 + seed * 0.7; const ph = (t + seed * 1.3) % p; return ph < 0.1; }
function talking(t, a, b) { if (t < a || t > b) return null; return Math.floor((t - a) * 9) % 2 ? "talkA" : "talkB"; }

// ------------------------------------------------------------------ props
function makePiston(scale = 1) {
  const g = new THREE.Group();
  const woodM = new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xc08a58, roughness: 0.7 });
  const tube = mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.5, 24), woodM); tube.position.y = 0.25; withOutline(tube, 0.012); g.add(tube);
  for (const y of [0.06, 0.44]) { const ring = mesh(new THREE.TorusGeometry(0.08, 0.012, 8, 24), M.std(0x3a2414)); ring.rotation.x = Math.PI / 2; ring.position.y = y; g.add(ring); }
  const plunger = new THREE.Group(); g.add(plunger);
  const rod = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 12), M.std(0xd9b27a)); rod.position.y = 0.36; plunger.add(rod);
  const knob = mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.07, 24), M.std(0x9c5a2a, { roughness: 0.6 })); knob.position.y = 0.63; withOutline(knob, 0.01); plunger.add(knob);
  const tinder = mesh(new THREE.IcosahedronGeometry(0.035, 1), new THREE.MeshStandardMaterial({ color: 0xe8d6a8, emissive: 0xff6a10, emissiveIntensity: 0 })); tinder.position.y = 0.1; plunger.add(tinder);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glowWarm, color: 0xffa040, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  glow.scale.setScalar(0.5); g.add(glow);
  const rim = mesh(new THREE.TorusGeometry(0.078, 0.012, 8, 24), new THREE.MeshStandardMaterial({ color: 0x3a2414, emissive: 0xff7a20, emissiveIntensity: 0 })); rim.rotation.x = Math.PI / 2; rim.position.y = 0.5; g.add(rim);
  g.scale.setScalar(scale);
  const p = { g, plunger, tinder, glow, rim };
  p.set = (out, heat, glowPos = "top") => { // out: 0 = pushed in, 1 = fully out (0.42)
    plunger.position.y = out * 0.42;
    tinder.material.emissiveIntensity = heat * 2.2;
    glow.material.opacity = clamp(heat) * 0.9; glow.position.y = glowPos === "top" ? 0.52 : plunger.position.y + 0.1;
    glow.scale.setScalar(0.35 + heat * 0.35);
    rim.material.emissiveIntensity = heat * 1.5;
  };
  scene.add(g); return p;
}
const piston = makePiston();

function makeSign(w, h, draw, opts = {}) {
  const g = new THREE.Group();
  const px = 512 * (opts.res || 1);
  const tex = canvasTex(Math.round(px * w / h), px, (c, cw, chh) => draw(c, cw, chh));
  const boardM = new THREE.MeshStandardMaterial({ map: TEX.wood, color: opts.frame || 0x9a6a3a, roughness: 0.8 });
  const faceM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: opts.glow ?? 0.18 });
  const board = mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.08), boardM); g.add(board);
  const face = mesh(new THREE.PlaneGeometry(w, h), faceM, false, true); face.position.z = 0.042; g.add(face);
  if (opts.posts !== false) { for (const s of [-1, 1]) { const post = mesh(new THREE.BoxGeometry(0.1, opts.postH || 1.2, 0.1), boardM); post.position.set(s * (w / 2 - 0.15), -(h / 2) - (opts.postH || 1.2) / 2 + 0.05, -0.02); g.add(post); } }
  g.userData.tex = tex; g.userData.draw = draw; g.userData.state = null;
  scene.add(g); return g;
}
function redrawSign(sign, state) {
  if (sign.userData.state === state) return;
  const t = sign.userData.tex; const c = t.userData.ctx; c.clearRect(0, 0, t.userData.canvas.width, t.userData.canvas.height);
  sign.userData.draw(c, t.userData.canvas.width, t.userData.canvas.height, state); t.needsUpdate = true; sign.userData.state = state;
}
function signText(g, text, x, y, size, color = "#fff7e0", stroke = "#2b1606", font = "700") {
  g.font = `${font} ${size}px Fredoka`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.lineWidth = size * 0.16; g.strokeStyle = stroke; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y);
}
function parchment(g, w, h, col = "#f3e2b8") { g.fillStyle = col; g.fillRect(0, 0, w, h); speckle(g, w, h, 160, ["#d9c08a", "#e8d3a2"], 4, 16, 0.4); }

// comic callouts (camera-facing billboards in the scene)
function makeCallout(text, color = "#ffd23f", shape = "burst", wpx = 640) {
  const c = canvasTex(wpx, 360, (g, w, h) => {
    g.save(); g.translate(w / 2, h / 2);
    g.fillStyle = color; g.strokeStyle = "#151515"; g.lineWidth = 14; g.lineJoin = "round";
    g.beginPath();
    if (shape === "burst") { const n = 14; for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2; const r = i % 2 ? 0.78 : 1; g.lineTo(Math.cos(a) * (w / 2 - 14) * r, Math.sin(a) * (h / 2 - 14) * r); } }
    else { g.ellipse(0, 0, w / 2 - 16, h / 2 - 22, 0, 0, 7); }
    g.closePath(); g.fill(); g.stroke(); g.restore();
    const size = text.length > 6 ? 108 : 140;
    g.font = `700 ${size}px Fredoka`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.lineWidth = 16; g.strokeStyle = "#151515"; g.strokeText(text, w / 2, h / 2 + 6); g.fillStyle = "#ffffff"; g.fillText(text, w / 2, h / 2 + 6);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: c, transparent: true, depthWrite: false, depthTest: false, fog: false }));
  s.renderOrder = 10; s.userData.aspect = wpx / 360; s.visible = false; scene.add(s); return s;
}
function showCallout(s, t, t0, t1, pos, size) {
  if (t < t0 || t > t1) { s.visible = false; return; }
  const k = popIn(t, t0) * (t > t1 - 0.12 ? clamp((t1 - t) / 0.12) : 1);
  s.visible = k > 0.01; s.position.copy(pos);
  s.scale.set(size * s.userData.aspect * k, size * k, 1);
  s.material.rotation = Math.sin(t * 3) * 0.04;
}
const CO = {
  thwump: makeCallout("THWUMP!", "#ffb02e"), gasp: makeCallout("GASP!", "#7fd3ff"), q: makeCallout("?", "#ffffff", "bubble", 360),
  ugh: makeCallout("UGH!", "#b8d6ff"), q2: makeCallout("?", "#ffffff", "bubble", 360), ex: makeCallout("!", "#ffd23f", "bubble", 360),
  slam: makeCallout("SLAM!", "#ff8a3d"), works: makeCallout("IT WORKS!", "#ffd23f", "burst", 760), vroom: makeCallout("VROOM!", "#ffb02e"),
  tube: makeCallout("TUBE", "#fff3c4", "bubble", 520), plunger: makeCallout("PLUNGER", "#fff3c4", "bubble", 640), shrug: makeCallout("HUH.", "#ffffff", "bubble", 480),
};

// glow sprite helper
function glowSprite(col, size, tex = TEX.glowWarm) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(size); scene.add(s); return s; }

// particles (puffs, sparks) as small pools of sprites / meshes, driven by time
function makePuffs(n, tex, col, blending = THREE.NormalBlending) {
  const arr = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: col, transparent: true, depthWrite: false, blending })); s.visible = false; scene.add(s); arr.push({ s, a: rnd(), b: rnd(), c: rnd() }); } return arr;
}
const dust = makePuffs(16, TEX.smoke, 0xe8d8b8);
const steam = makePuffs(10, TEX.smoke, 0xe8eef4);
const exhaust = makePuffs(14, TEX.smoke, 0x9a9a9a);
const sparks = makePuffs(24, TEX.glowWarm, 0xffc060, THREE.AdditiveBlending);
function burst(pool, t, t0, origin, o = {}) {
  const life = o.life || 0.8;
  for (const p of pool) {
    const u = (t - t0 - p.c * (o.stagger || 0)) / life;
    if (u < 0 || u > 1) { p.s.visible = false; continue; }
    const ang = p.a * Math.PI * 2, sp = (o.spread || 0.6) * (0.5 + p.b);
    p.s.visible = true;
    p.s.position.set(origin.x + Math.cos(ang) * sp * Math.sqrt(u), origin.y + (o.rise || 0.4) * u + (o.yJit || 0) * p.b, origin.z + Math.sin(ang) * sp * Math.sqrt(u) * (o.flatZ ?? 1));
    const sz = (o.size || 0.35) * (0.6 + u * (o.grow ?? 1.2)) * (0.7 + p.c * 0.6);
    p.s.scale.setScalar(sz); p.s.material.opacity = (o.op || 0.7) * (1 - u) * Math.min(1, u * 8);
  }
}
const hidePool = (pool) => pool.forEach((p) => (p.s.visible = false));

// ------------------------------------------------------------------ VILLAGE SET (origin)
const village = new THREE.Group(); scene.add(village);
const add = (o, parent = village) => { parent.add(o); return o; };
{
  const ground = mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ map: TEX.grass, roughness: 0.95 }), false, true); ground.rotation.x = -Math.PI / 2; add(ground);
  const clearing = mesh(new THREE.CircleGeometry(7, 48), new THREE.MeshStandardMaterial({ map: TEX.dirt, roughness: 0.95, transparent: false }), false, true); clearing.rotation.x = -Math.PI / 2; clearing.position.y = 0.01; add(clearing);
  const path = mesh(new THREE.PlaneGeometry(2.2, 30), new THREE.MeshStandardMaterial({ map: TEX.dirt, roughness: 0.95 }), false, true); path.rotation.x = -Math.PI / 2; path.rotation.z = 0.5; path.position.set(5, 0.008, 10); add(path);
}
// fire pit at origin
const firePit = new THREE.Group(); add(firePit);
{
  const stoneM = M.std(0x8d8a86, { roughness: 0.95 });
  for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; const s = mesh(new THREE.DodecahedronGeometry(0.17 + R(0, 0.05)), stoneM); s.position.set(Math.cos(a) * 0.62, 0.1, Math.sin(a) * 0.62); s.rotation.set(R(0, 3), R(0, 3), 0); s.scale.y = 0.7; firePit.add(s); }
  const logM = new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0x8a5a32 });
  for (let i = 0; i < 4; i++) { const l = mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.95, 10), logM); l.rotation.z = Math.PI / 2 - 0.35; l.rotation.y = (i / 4) * Math.PI * 2; l.position.y = 0.16; firePit.add(l); }
  const ash = mesh(new THREE.CircleGeometry(0.5, 24), M.std(0x3a3430)); ash.rotation.x = -Math.PI / 2; ash.position.y = 0.02; firePit.add(ash);
}
const flameMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
const flames = [];
for (let i = 0; i < 7; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.16 - i * 0.012, 0.8, 12, 1, true), flameMat(i < 3 ? 0xff7a1a : i < 5 ? 0xffb030 : 0xfff0a0, 0.75)); f.userData = { a: R(0, 6), r: R(0.02, 0.14), k: i }; firePit.add(f); flames.push(f); }
const fireGlow = glowSprite(0xffa040, 3.2); firePit.add(fireGlow); fireGlow.position.y = 0.6;
const fireLight = new THREE.PointLight(0xff9a40, 0, 12, 1.6); fireLight.position.y = 0.9; firePit.add(fireLight);
const nest = mesh(new THREE.IcosahedronGeometry(0.12, 1), new THREE.MeshStandardMaterial({ color: 0xd8c08a, roughness: 1, emissive: 0xff5a10, emissiveIntensity: 0 })); nest.scale.y = 0.6; nest.position.y = 0.24; firePit.add(nest);
function setFire(t, level) {
  for (const f of flames) {
    const k = f.userData.k; const fl = 0.85 + 0.25 * Math.sin(t * (9 + k) + f.userData.a) + 0.1 * Math.sin(t * 23 + k);
    f.visible = level > 0.02;
    f.scale.set(level * (1 - k * 0.06), level * fl * (0.7 + k * 0.08), level * (1 - k * 0.06));
    f.position.set(Math.cos(f.userData.a + t * 0.6) * f.userData.r * level, 0.3 + 0.4 * level * fl * (0.7 + k * 0.08), Math.sin(f.userData.a + t * 0.6) * f.userData.r * level);
  }
  fireGlow.material.opacity = clamp(level) * (0.75 + 0.1 * Math.sin(t * 13));
  fireLight.intensity = level * (14 + 3 * Math.sin(t * 17) + 2 * Math.sin(t * 29));
}
// huts
function makeHut(x, z, ry, s = 1, ladder = true) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); add(g);
  const bambooM = new THREE.MeshStandardMaterial({ map: TEX.bamboo, roughness: 0.8 });
  const stiltM = M.std(0x7a5a32);
  for (const [sx, sz] of [[-1.9, -1.5], [1.9, -1.5], [-1.9, 1.5], [1.9, 1.5]]) { const st = mesh(new THREE.CylinderGeometry(0.09, 0.1, 2.9, 10), stiltM); st.position.set(sx, 1.45, sz); g.add(st); }
  const deck = mesh(new THREE.BoxGeometry(4.4, 0.16, 3.6), new THREE.MeshStandardMaterial({ map: TEX.planks, color: 0xd0a070 })); deck.position.y = 2.9; g.add(deck);
  const walls = mesh(new THREE.BoxGeometry(3.8, 2.0, 3.0), bambooM); walls.position.y = 3.98; g.add(walls);
  const door = mesh(new THREE.PlaneGeometry(0.9, 1.5), M.std(0x3a2414)); door.position.set(0.6, 3.75, 1.505); g.add(door);
  const win = mesh(new THREE.PlaneGeometry(0.8, 0.6), new THREE.MeshStandardMaterial({ color: 0xffc070, emissive: 0xff9a40, emissiveIntensity: 0.6 })); win.position.set(-1.0, 4.1, 1.505); g.add(win);
  const roof = mesh(new THREE.ConeGeometry(3.6, 2.2, 4, 1), new THREE.MeshStandardMaterial({ map: TEX.thatch, roughness: 0.95 })); roof.rotation.y = Math.PI / 4; roof.position.y = 6.05; roof.scale.set(1.25, 1, 1.05); g.add(roof);
  // ladder
  if (ladder) for (const lx of [1.55, 2.15]) { const rail = mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.3, 8), stiltM); rail.position.set(lx, 1.5, 2.25); rail.rotation.x = -0.32; g.add(rail); }
  if (ladder) for (let i = 0; i < 6; i++) { const rung = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 8), stiltM); rung.rotation.z = Math.PI / 2; rung.position.set(1.85, 0.3 + i * 0.5, 2.55 - i * 0.165); g.add(rung); }
  // underside storage: pots and woodpile
  const potM = M.std(0xb5603a, { roughness: 0.8 });
  const pts = []; for (let i = 0; i <= 10; i++) { const v = i / 10; pts.push(new THREE.Vector2(0.18 + Math.sin(v * Math.PI) * 0.16 - (v > 0.85 ? (v - 0.85) * 0.6 : 0), v * 0.5)); }
  for (const [px, pz, sc] of [[-1.4, -0.9, 1], [-1.0, -1.1, 0.8], [-1.6, -0.4, 0.7]]) { const pot = mesh(new THREE.LatheGeometry(pts, 20), potM); pot.position.set(px, 0, pz); pot.scale.setScalar(sc); g.add(pot); }
  const logM = new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0x9a6a40 });
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) { const l = mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.2, 10), logM); l.rotation.x = Math.PI / 2; l.position.set(1.0 + i * 0.23 + r * 0.11, 0.11 + r * 0.2, -1.0); g.add(l); }
  // hanging lantern under the deck
  const lan = mesh(new THREE.SphereGeometry(0.12, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffd090, emissive: 0xffa040, emissiveIntensity: 1.4 })); lan.position.set(-1.4, 2.45, -0.9); g.add(lan);
  const cord = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 4), M.black); cord.position.set(-1.4, 2.67, -0.9); g.add(cord);
  return g;
}
const hut = makeHut(-5.2, -3.2, 0.35, 1, false);
makeHut(7.5, -9, -0.5, 0.9);
makeHut(-14, -14, 0.8, 0.85);
// stool + workbench under main hut
const stool = mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.42, 14), new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xa06a3a })); stool.position.set(0, 0.21, 0.2); hut.add(stool);
const bench = mesh(new THREE.BoxGeometry(1.2, 0.08, 0.6), new THREE.MeshStandardMaterial({ map: TEX.planks, color: 0xc08a58 })); bench.position.set(0.95, 0.62, 0.55); hut.add(bench);
for (const [bx, bz] of [[0.45, 0.3], [1.45, 0.3], [0.45, 0.8], [1.45, 0.8]]) { const leg = mesh(new THREE.BoxGeometry(0.06, 0.6, 0.06), M.std(0x6a4422)); leg.position.set(bx, 0.3, bz); hut.add(leg); }
const toolKnife = mesh(new THREE.BoxGeometry(0.03, 0.02, 0.22), M.std(0xc0c4c8, { metalness: 0.6, roughness: 0.35 })); scene.add(toolKnife);
const shavings = []; for (let i = 0; i < 14; i++) { const s = mesh(new THREE.TorusGeometry(0.03, 0.008, 4, 10, Math.PI * 1.3), M.std(0xe8c890)); s.userData = { a: rnd(), b: rnd(), c: rnd() }; scene.add(s); shavings.push(s); }
const spareTube = mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.5, 18), new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xc08a58 })); spareTube.rotation.z = Math.PI / 2; spareTube.position.set(1.1, 0.7, 0.6); hut.add(spareTube);
// fire drill (stick + board) for the rain scene
const drill = new THREE.Group(); add(drill);
{ const board = mesh(new THREE.BoxGeometry(0.7, 0.05, 0.16), new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xb07a48 })); board.position.y = 0.025; drill.add(board); const stick = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7, 8), M.std(0xc9955a)); stick.position.set(0.05, 0.4, 0); stick.name = "stick"; drill.add(stick); }
// vegetation
const clutter = [];
function makePalm(x, z, h = 6, lean = 0.25, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; add(g); clutter.push(g);
  const pts = []; for (let i = 0; i <= 8; i++) { const v = i / 8; pts.push(V(Math.sin(v * 1.2) * lean * h * 0.35, v * h, 0)); }
  const curve = new THREE.CatmullRomCurve3(pts);
  const trunk = mesh(new THREE.TubeGeometry(curve, 24, 0.16, 10), new THREE.MeshStandardMaterial({ map: TEX.trunk, roughness: 0.9 })); g.add(trunk);
  const top = pts[8];
  const leafM = new THREE.MeshStandardMaterial({ map: TEX.leaf, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 });
  for (let i = 0; i < 9; i++) {
    const geo = new THREE.PlaneGeometry(0.9, 3.2, 1, 10); const p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) { const yy = (p.getY(k) + 1.6) / 3.2; p.setZ(k, -yy * yy * 1.6); }
    geo.translate(0, 1.6, 0); geo.computeVertexNormals();
    const leaf = mesh(geo, leafM, true, false); leaf.position.copy(top); leaf.rotation.set(-1.05 + R(-0.2, 0.25), (i / 9) * Math.PI * 2 + R(0, 0.3), 0, "YXZ"); g.add(leaf);
  }
  for (let i = 0; i < 4; i++) { const c = mesh(new THREE.SphereGeometry(0.13, 10, 8), M.std(0x6a4a24)); c.position.copy(top).add(V(Math.cos(i * 1.6) * 0.16, -0.15, Math.sin(i * 1.6) * 0.16)); g.add(c); }
  return g;
}
const palmSpots = [[-9, -5, 7], [-7.5, 3, 6.2], [5.5, -4, 6.8], [8.6, 2, 7.4], [-3, -10, 7.8], [3, -12, 6.6], [-11, 6, 6], [0.5, -16, 8], [-16, -4, 7], [-4, 9, 6.4], [7.5, 9, 6.6]];
palmSpots.forEach(([x, z, h], i) => makePalm(x, z, h, R(0.15, 0.4), R(0, 6)));
const bushM = [M.std(0x3f7a2c), M.std(0x4d8c34), M.std(0x5e9a3c), M.std(0x2f6624)];
function makeBush(x, z, s = 1) { const g = new THREE.Group(); clutter.push(g); g.position.set(x, 0, z); g.scale.setScalar(s); for (let i = 0; i < 5; i++) { const b = mesh(new THREE.IcosahedronGeometry(R(0.35, 0.6), 1), bushM[i % 4]); b.position.set(R(-0.5, 0.5), R(0.25, 0.55), R(-0.4, 0.4)); g.add(b); } add(g); return g; }
const bushSpots = [[-7, -2], [-6.5, 1.2], [4, -2.6], [6.4, 0.5], [-2.8, -6.5], [2.2, -7], [8.5, -5.5], [-10, 1], [-3.8, 5.8], [3.6, 6.4], [-12, -8], [0, -9], [-8.5, 8], [7, 8.5]];
bushSpots.forEach(([x, z]) => makeBush(x, z, R(0.8, 1.4)));
const fernM = new THREE.MeshStandardMaterial({ map: TEX.fern, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85 });
for (let i = 0; i < 40; i++) { const a = R(0, Math.PI * 2), r = R(4.2, 16); if (Math.cos(a) * r > 8.5) continue; const g = new THREE.Group(); for (let k = 0; k < 3; k++) { const f = mesh(new THREE.PlaneGeometry(1.2, 1.2), fernM, false, false); f.position.y = 0.55; f.rotation.y = (k / 3) * Math.PI; g.add(f); } g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.scale.setScalar(R(0.7, 1.3)); add(g); clutter.push(g); }
for (let i = 0; i < 18; i++) { const a = R(0, Math.PI * 2), r = R(3, 12); const s = mesh(new THREE.DodecahedronGeometry(R(0.12, 0.3)), M.std(0x8a8680)); s.position.set(Math.cos(a) * r, 0.06, Math.sin(a) * r); s.scale.y = 0.6; add(s); clutter.push(s); }
// bamboo fence
for (let i = 0; i < 26; i++) { const p = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1 + R(0, 0.2), 8), M.std(0xb89a5a)); p.position.set(-1 + i * 0.32, 0.55, -7.5 + Math.sin(i * 0.3) * 0.3); add(p); }
{ const rail = mesh(new THREE.CylinderGeometry(0.035, 0.035, 8.2, 8), M.std(0xa08848)); rail.rotation.z = Math.PI / 2; rail.position.set(3, 0.8, -7.5); add(rail); }
// distant hills and mountains
for (let i = 0; i < 9; i++) { const hl = mesh(new THREE.SphereGeometry(R(10, 18), 24, 12), M.std([0x4e8a3a, 0x5a9444, 0x437c34][i % 3]), false, false); const a = -Math.PI / 2 + (i - 4) * 0.42; hl.position.set(Math.cos(a) * 45, -6, Math.sin(a) * 45); hl.scale.y = 0.55; add(hl); }
for (let i = 0; i < 7; i++) { const mt = mesh(new THREE.ConeGeometry(R(16, 24), R(18, 30), 8), M.std(0x5c7a7c, { flatShading: true }), false, false); const a = -Math.PI / 2 + (i - 3) * 0.55; mt.position.set(Math.cos(a) * 85, 6, Math.sin(a) * 85); add(mt); }
// sign: SOUTHEAST ASIA
const seaSign = makeSign(2.4, 0.9, (g, w, h) => { parchment(g, w, h, "#f6e7c1"); signText(g, "SOUTHEAST ASIA", w / 2, h * 0.5, h * 0.34, "#2f8f83", "#173a35"); }, { postH: 1.4 });
seaSign.position.set(-3.6, 1.8, -6.4); seaSign.rotation.y = 0.35; village.add(seaSign);
// "No spark / no match / no flame" placards
function placard(label, icon) {
  return makeSign(1.15, 1.15, (g, w, h, state) => {
    parchment(g, w, h);
    g.save(); g.translate(w / 2, h * 0.42); g.lineCap = "round"; g.lineJoin = "round";
    if (icon === "spark") { g.fillStyle = "#ffcf3a"; g.strokeStyle = "#2b1606"; g.lineWidth = 10; g.beginPath(); for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2; const r = i % 2 ? 40 : 120; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); g.stroke(); }
    if (icon === "match") { g.rotate(0.5); g.fillStyle = "#e8c18a"; g.strokeStyle = "#2b1606"; g.lineWidth = 10; g.fillRect(-14, -70, 28, 200); g.strokeRect(-14, -70, 28, 200); g.fillStyle = "#d8402a"; g.beginPath(); g.ellipse(0, -90, 30, 40, 0, 0, 7); g.fill(); g.stroke(); }
    if (icon === "flame") { g.fillStyle = "#ff8a2a"; g.strokeStyle = "#2b1606"; g.lineWidth = 10; g.beginPath(); g.moveTo(0, -130); g.bezierCurveTo(90, -40, 100, 60, 0, 110); g.bezierCurveTo(-100, 60, -90, -40, 0, -130); g.fill(); g.stroke(); g.fillStyle = "#ffd84a"; g.beginPath(); g.moveTo(0, -40); g.bezierCurveTo(45, 10, 45, 70, 0, 95); g.bezierCurveTo(-45, 70, -45, 10, 0, -40); g.fill(); }
    g.restore();
    if (state === "x") { g.strokeStyle = "#e0262a"; g.lineWidth = 34; g.lineCap = "round"; g.beginPath(); g.moveTo(w * 0.2, h * 0.16); g.lineTo(w * 0.8, h * 0.7); g.moveTo(w * 0.8, h * 0.16); g.lineTo(w * 0.2, h * 0.7); g.stroke(); }
    signText(g, label, w / 2, h * 0.86, h * 0.15, "#fff7e0");
  }, { postH: 0.9 });
}
const placards = [placard("NO SPARK", "spark"), placard("NO MATCH", "match"), placard("NO FLAME", "flame")];
placards.forEach((p, i) => { p.position.set(-2.0 + i * 1.1, 1.425 * 0.85, -1.6 + Math.abs(i - 1) * 0.25); p.userData.base = 0.85; p.rotation.y = (1 - i) * 0.18; village.add(p); });
// chalkboard for the plain-language why
const chalk = makeSign(2.6, 1.7, (g, w, h, state) => {
  g.fillStyle = "#24352c"; g.fillRect(0, 0, w, h); speckle(g, w, h, 200, ["#2e4338", "#1c2a22"], 6, 30, 0.4);
  if (state === undefined || state < 0) return;
  const s = state;
  g.strokeStyle = "#f4f1e4"; g.lineWidth = 8; g.lineCap = "round"; g.lineJoin = "round";
  // tube + plunger drawing
  const tx = w * 0.2, ty = h * 0.25;
  g.strokeRect(tx - 40, ty, 80, h * 0.55); g.beginPath(); g.moveTo(tx, ty - 70 + s * 60); g.lineTo(tx, ty + 60 + s * 60); g.moveTo(tx - 50, ty - 70 + s * 60); g.lineTo(tx + 50, ty - 70 + s * 60); g.stroke();
  g.fillStyle = s >= 1 ? "rgba(255,140,40,0.85)" : "rgba(140,200,255,0.5)"; g.fillRect(tx - 34, ty + 70 + s * 60, 68, h * 0.55 - 76 - s * 60);
  // arrow
  if (s >= 1) { g.beginPath(); g.moveTo(w * 0.34, h * 0.5); g.lineTo(w * 0.5, h * 0.5); g.moveTo(w * 0.47, h * 0.44); g.lineTo(w * 0.5, h * 0.5); g.lineTo(w * 0.47, h * 0.56); g.stroke(); }
  signText(g, "SQUEEZE AIR FAST", w * 0.62, h * 0.18, h * 0.1, "#f4f1e4", "#101a14");
  if (s >= 1) signText(g, "= HEAT", w * 0.7, h * 0.48, h * 0.16, "#ffb347", "#101a14");
  if (s >= 2) signText(g, "= FIRE!", w * 0.7, h * 0.74, h * 0.16, "#ff6a3a", "#101a14");
}, { postH: 1.5, glow: 0.25, frame: 0x7a5030 });
chalk.position.set(2.4, 2.3, -1.6); chalk.rotation.y = -0.4; village.add(chalk);
// rain
const RAIN_N = 2600;
const rainGeo = new THREE.BufferGeometry(); const rainPos = new Float32Array(RAIN_N * 6); rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
const rainSeed = []; for (let i = 0; i < RAIN_N; i++) rainSeed.push([R(-9, 9), R(0, 9), R(-7, 9), R(0.8, 1.2)]);
const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xdfe9f2, transparent: true, opacity: 0.55, fog: false })); rain.frustumCulled = false; scene.add(rain);
function setRain(t, on, center) {
  rain.visible = on; if (!on) return;
  for (let i = 0; i < RAIN_N; i++) { const [x, y0, z, sp] = rainSeed[i]; const y = ((y0 - t * 11 * sp) % 9 + 9) % 9; const X = center.x + x, Z = center.z + z; rainPos.set([X, y, Z, X + 0.03, y + 0.38, Z], i * 6); }
  rainGeo.attributes.position.needsUpdate = true;
}
const wetGround = mesh(new THREE.CircleGeometry(9, 32), new THREE.MeshStandardMaterial({ color: 0x5a6470, roughness: 0.2, metalness: 0.2, transparent: true, opacity: 0.35 }), false, true); wetGround.rotation.x = -Math.PI / 2; wetGround.position.y = 0.02; add(wetGround);

// ------------------------------------------------------------------ LAB SET (cutaway inside the tube) at x=60
const LAB = V(60, 0, 0);
const lab = new THREE.Group(); lab.position.copy(LAB); scene.add(lab);
const labParts = {};
{
  const floor = mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ map: TEX.planks, color: 0x9a7050 }), false, true); floor.rotation.x = -Math.PI / 2; lab.add(floor);
  const wall = mesh(new THREE.PlaneGeometry(30, 12), new THREE.MeshStandardMaterial({ map: TEX.bamboo, color: 0x6a7a80, roughness: 0.9 })); wall.position.set(0, 6, -4); lab.add(wall);
  for (const sx of [-1, 1]) { const sideW = mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ map: TEX.bamboo, color: 0x5a6a70 })); sideW.position.set(sx * 7, 6, 2); sideW.rotation.y = -sx * Math.PI / 2; lab.add(sideW); }
  // shelves with pots
  for (const sx of [-4.2, 4.2]) { const shelf = mesh(new THREE.BoxGeometry(2.4, 0.1, 0.6), M.std(0x6a4422)); shelf.position.set(sx, 3.2, -3.6); lab.add(shelf); for (let i = 0; i < 3; i++) { const pot = mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.4, 14), M.std([0xb5603a, 0x5a8a9a, 0xd8b060][i])); pot.position.set(sx - 0.7 + i * 0.7, 3.45, -3.6); lab.add(pot); } }
  const stand = mesh(new THREE.CylinderGeometry(1.0, 1.15, 0.4, 32), new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0x8a5a32 })); stand.position.y = 0.2; lab.add(stand);
  const glass = mesh(new THREE.CylinderGeometry(0.75, 0.75, 4.2, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false }), false, false);
  glass.position.y = 2.5; lab.add(glass);
  for (const y of [0.42, 4.6]) { const ring = mesh(new THREE.TorusGeometry(0.77, 0.07, 10, 40), new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0x9c6a3a })); ring.rotation.x = Math.PI / 2; ring.position.y = y; lab.add(ring); }
  const plg = new THREE.Group(); lab.add(plg);
  const head = mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.28, 40), M.std(0x7a4a26, { roughness: 0.6 })); plg.add(head);
  const gasket = mesh(new THREE.TorusGeometry(0.72, 0.05, 8, 40), M.std(0x222222)); gasket.rotation.x = Math.PI / 2; plg.add(gasket);
  const rod = mesh(new THREE.CylinderGeometry(0.16, 0.16, 4.5, 16), M.std(0xd9b27a)); rod.position.y = 2.35; plg.add(rod);
  const knob = mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.3, 32), M.std(0x9c5a2a)); knob.position.y = 4.6; plg.add(knob);
  labParts.plunger = plg;
  const tinder = mesh(new THREE.IcosahedronGeometry(0.28, 2), new THREE.MeshStandardMaterial({ color: 0xe8d6a8, roughness: 1, emissive: 0xff5a10, emissiveIntensity: 0 })); tinder.position.y = 0.62; tinder.scale.y = 0.55; lab.add(tinder); labParts.tinder = tinder;
  const tglow = glowSprite(0xff8a30, 2.2); tglow.position.set(LAB.x, 0.8, LAB.z); labParts.tglow = tglow;
  // air particles
  const N = 160; const geo = new THREE.SphereGeometry(0.07, 8, 6);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, emissive: 0xffffff, emissiveIntensity: 0.35 }), N);
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); lab.add(im); labParts.air = im; labParts.airSeed = Array.from({ length: N }, () => [Math.sqrt(rnd()) * 0.62, rnd() * Math.PI * 2, rnd(), rnd() * 10]);
  const labLight = new THREE.PointLight(0xff8a30, 0, 10, 1.5); labLight.position.set(0, 1.2, 0.8); lab.add(labLight); labParts.light = labLight;
}
const thermo = makeSign(1.7, 2.6, (g, w, h, state) => {
  parchment(g, w, h, "#f6e7c1"); const s = (state || 0) / 10;
  g.fillStyle = "#fff"; g.strokeStyle = "#2b1606"; g.lineWidth = 10;
  g.beginPath(); g.roundRect(w * 0.18, h * 0.08, w * 0.2, h * 0.62, w * 0.1); g.fill(); g.stroke();
  g.beginPath(); g.arc(w * 0.28, h * 0.76, w * 0.16, 0, 7); g.fillStyle = s > 0.5 ? "#e8402a" : "#4a90e2"; g.fill(); g.stroke();
  const top = h * 0.68 - (h * 0.56) * s; g.fillStyle = s > 0.5 ? "#e8402a" : "#4a90e2"; g.fillRect(w * 0.22, top, w * 0.12, h * 0.7 - top);
  for (let i = 0; i < 6; i++) { g.fillStyle = "#2b1606"; g.fillRect(w * 0.42, h * 0.12 + i * h * 0.1, w * 0.08, 6); }
  signText(g, "HOTTER", w * 0.73, h * 0.24, h * 0.085, s > 0.85 ? "#ff6a3a" : "#fff7e0");
  signText(g, "THAN", w * 0.73, h * 0.35, h * 0.07, s > 0.85 ? "#ff6a3a" : "#fff7e0");
  signText(g, "AN OVEN!", w * 0.68, h * 0.47, h * 0.07, s > 0.85 ? "#ff6a3a" : "#fff7e0");
  // oven icon
  g.fillStyle = "#555"; g.strokeStyle = "#2b1606"; g.lineWidth = 8; g.fillRect(w * 0.55, h * 0.62, w * 0.34, h * 0.24); g.strokeRect(w * 0.55, h * 0.62, w * 0.34, h * 0.24);
  g.fillStyle = s > 0.85 ? "#ff8a2a" : "#333"; g.fillRect(w * 0.6, h * 0.69, w * 0.24, h * 0.13);
}, { postH: 1.0, glow: 0.3 });
thermo.position.set(LAB.x + 2.7, 2.25, LAB.z - 0.6); thermo.rotation.y = -0.35;
const insideSign = makeSign(3.2, 0.75, (g, w, h) => { parchment(g, w, h, "#f6e7c1"); signText(g, "INSIDE THE TUBE", w / 2, h * 0.52, h * 0.46, "#e8702a", "#2b1606"); }, { posts: false });
insideSign.position.set(LAB.x, 6.6, LAB.z - 3.8);
function setLab(t, plungerY, heat, tinderHeat) {
  labParts.plunger.position.y = plungerY;
  const im = labParts.air; const m4 = new THREE.Matrix4(); const col = new THREE.Color();
  const lo = 0.62, hi = plungerY - 0.16; // gas column
  const cold = new THREE.Color(0x8fd0ff), warm = new THREE.Color(0xffb040), hot = new THREE.Color(0xff3a1a);
  labParts.airSeed.forEach(([r, a, v, ph], i) => {
    const jit = 0.03 + heat * 0.09;
    const y = lerp(lo, hi, v) + Math.sin(t * (8 + heat * 30) + ph) * jit;
    const x = Math.cos(a) * r + Math.sin(t * 11 + ph * 3) * jit, z = Math.sin(a) * r + Math.cos(t * 13 + ph) * jit;
    m4.makeTranslation(x, clamp(y, lo, Math.max(lo, hi)), z); im.setMatrixAt(i, m4);
    col.copy(cold).lerp(warm, clamp(heat * 1.6)).lerp(hot, clamp(heat * 1.6 - 0.6)); im.setColorAt(i, col);
  });
  im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
  labParts.tinder.material.emissiveIntensity = tinderHeat * 2.5;
  labParts.tglow.material.opacity = clamp(tinderHeat) * 0.9; labParts.tglow.scale.setScalar(1.4 + tinderHeat * 1.4);
  labParts.light.intensity = (heat * 0.4 + tinderHeat) * 18;
}

// ------------------------------------------------------------------ ROAD SET at x=-70
const ROAD = V(13, 0, 0);
const road = new THREE.Group(); road.position.copy(ROAD); road.rotation.y = -Math.PI / 2; scene.add(road);
const truck = new THREE.Group(); road.add(truck);
const wheels = [];
{
  const asphalt = mesh(new THREE.PlaneGeometry(7, 200), new THREE.MeshStandardMaterial({ map: TEX.asphalt, roughness: 0.9 }), false, true); asphalt.rotation.x = -Math.PI / 2; asphalt.rotation.z = Math.PI / 2; asphalt.position.y = 0.01; road.add(asphalt);
  for (let i = -40; i < 40; i++) { const d = mesh(new THREE.PlaneGeometry(1.6, 0.16), M.std(0xf2d24a), false, true); d.rotation.x = -Math.PI / 2; d.position.set(i * 3, 0.02, 0); road.add(d); }
  for (let i = -20; i < 20; i++) { for (const s of [-1, 1]) { const pole = mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), M.std(0xf4f4f0)); pole.position.set(i * 6, 0.4, s * 4.2); road.add(pole); } }
  // truck: cab + box, faces +x
  const red = M.std(0xd8402e, { roughness: 0.45, metalness: 0.1 });
  const cab = mesh(new RoundedBoxGeometry(2.3, 2.3, 2.4, 4, 0.18), red); cab.position.set(2.6, 1.75, 0); withOutline(cab, 0.03); truck.add(cab);
  const hood = mesh(new RoundedBoxGeometry(1.2, 1.2, 2.3, 4, 0.12), red); hood.position.set(4.1, 1.2, 0); truck.add(hood);
  const glassM = new THREE.MeshStandardMaterial({ color: 0x9fd0f0, roughness: 0.1, metalness: 0.3, emissive: 0x6090b0, emissiveIntensity: 0.25 });
  const wind = mesh(new THREE.PlaneGeometry(1.9, 0.9), glassM); wind.position.set(3.76, 2.3, 0); wind.rotation.y = Math.PI / 2; truck.add(wind);
  for (const s of [-1, 1]) { const sw = mesh(new THREE.PlaneGeometry(1.1, 0.8), glassM); sw.position.set(2.9, 2.3, s * 1.21); if (s < 0) sw.rotation.y = Math.PI; truck.add(sw); }
  const box = mesh(new RoundedBoxGeometry(6.2, 3.0, 2.5, 4, 0.12), M.std(0xf0ece4, { roughness: 0.6 })); box.position.set(-1.8, 2.2, 0); withOutline(box, 0.03); truck.add(box);
  const stripe = mesh(new THREE.PlaneGeometry(6.0, 0.35), M.std(0x2f8f83)); stripe.position.set(-1.8, 1.4, 1.26); truck.add(stripe);
  const stripe2 = stripe.clone(); stripe2.position.z = -1.26; stripe2.rotation.y = Math.PI; truck.add(stripe2);
  const chassis = mesh(new THREE.BoxGeometry(8.6, 0.35, 1.8), M.std(0x333333)); chassis.position.set(0.3, 0.75, 0); truck.add(chassis);
  for (const [wx, wz] of [[3.6, 1.05], [3.6, -1.05], [-0.6, 1.05], [-0.6, -1.05], [-3.4, 1.05], [-3.4, -1.05]]) {
    const wg = new THREE.Group(); wg.position.set(wx, 0.55, wz); truck.add(wg);
    const tire = mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.42, 24), M.std(0x1c1c1c)); tire.rotation.x = Math.PI / 2; wg.add(tire);
    const hub = mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.44, 12), M.std(0xbfbfbf, { metalness: 0.5, roughness: 0.4 })); hub.rotation.x = Math.PI / 2; wg.add(hub);
    for (let k = 0; k < 5; k++) { const bolt = mesh(new THREE.BoxGeometry(0.06, 0.06, 0.46), M.std(0x555555)); bolt.position.set(Math.cos(k * 1.256) * 0.16, Math.sin(k * 1.256) * 0.16, 0); wg.add(bolt); }
    wheels.push(wg);
  }
  const grill = mesh(new THREE.PlaneGeometry(1.6, 0.6), M.std(0x888888, { metalness: 0.6, roughness: 0.3 })); grill.position.set(4.71, 1.1, 0); grill.rotation.y = Math.PI / 2; truck.add(grill);
  for (const s of [-1, 1]) { const hl = mesh(new THREE.CircleGeometry(0.17, 16), new THREE.MeshStandardMaterial({ color: 0xfff6d0, emissive: 0xfff0b0, emissiveIntensity: 1.5 })); hl.position.set(4.72, 1.35, s * 0.85); hl.rotation.y = Math.PI / 2; truck.add(hl); }
  const stack = mesh(new THREE.CylinderGeometry(0.09, 0.09, 1.8, 12), M.std(0xd0d0d0, { metalness: 0.8, roughness: 0.25 })); stack.position.set(1.35, 3.2, 1.0); truck.add(stack);
  truck.userData.stackTop = V(1.35, 4.15, 1.0);
  // roadside palms and hills
  const palmSpotsR = [[-30, -9], [-18, 10], [-6, -11], [8, 9], [20, -10], [34, 11], [-40, 12], [44, -12]];
  for (const [x, z] of palmSpotsR.filter(([, z]) => z < 0)) { const p = makePalm(ROAD.x + x, ROAD.z + z, R(6, 8), R(0.15, 0.35), R(0, 6)); village.remove(p); road.add(p); p.position.set(x, 0, z); }
  for (let i = 0; i < 12; i++) { const b = makeBush(0, 0, R(1, 1.6)); village.remove(b); road.add(b); b.position.set(-50 + i * 9 + R(-2, 2), 0, -R(6, 9)); }
  for (let i = 0; i < 8; i++) { const mt = mesh(new THREE.ConeGeometry(R(18, 26), R(20, 32), 8), M.std(0x6a7a96, { flatShading: true }), false, false); mt.position.set(-60 + i * 18, 6, -70 - R(0, 15)); road.add(mt); }
}
const compare = makeSign(3.4, 2.0, (g, w, h) => {
  parchment(g, w, h, "#f6e7c1");
  signText(g, "FIRE PISTON", w * 0.25, h * 0.14, h * 0.095, "#2f8f83", "#173a35");
  signText(g, "DIESEL ENGINE", w * 0.75, h * 0.14, h * 0.095, "#d8402e", "#3a1210");
  g.strokeStyle = "#2b1606"; g.lineWidth = 9; g.lineJoin = "round"; g.lineCap = "round";
  // left: tube
  g.fillStyle = "#c08a58"; g.fillRect(w * 0.2, h * 0.32, w * 0.1, h * 0.48); g.strokeRect(w * 0.2, h * 0.32, w * 0.1, h * 0.48);
  g.fillStyle = "#ff8a2a"; g.fillRect(w * 0.21, h * 0.66, w * 0.08, h * 0.13);
  g.beginPath(); g.moveTo(w * 0.25, h * 0.26); g.lineTo(w * 0.25, h * 0.5); g.moveTo(w * 0.19, h * 0.26); g.lineTo(w * 0.31, h * 0.26); g.stroke();
  // right: engine cylinder
  g.fillStyle = "#9aa4ac"; g.fillRect(w * 0.68, h * 0.32, w * 0.14, h * 0.48); g.strokeRect(w * 0.68, h * 0.32, w * 0.14, h * 0.48);
  g.fillStyle = "#ff8a2a"; g.fillRect(w * 0.69, h * 0.36, w * 0.12, h * 0.12);
  g.fillStyle = "#555"; g.fillRect(w * 0.69, h * 0.5, w * 0.12, h * 0.08); g.beginPath(); g.moveTo(w * 0.75, h * 0.58); g.lineTo(w * 0.75, h * 0.86); g.stroke();
  signText(g, "=", w * 0.5, h * 0.52, h * 0.3, "#ffb347");
  signText(g, "SAME TRICK!", w * 0.5, h * 0.9, h * 0.1, "#fff7e0");
}, { postH: 1.6, glow: 0.22 });
road.add(compare); compare.position.set(1.5, 2.55, -5.6); compare.rotation.y = 0.1;

// ------------------------------------------------------------------ ONE-SHOT STORY
// One continuous camera move through one world. Characters walk between story spots, light and
// weather change smoothly, and the trip "inside the tube" is a push-in / pull-out match, not a cut.
const HUT = (x, y, z) => hut.localToWorld(V(x, y, z));
// frame a subject: centre c (ground point), half-width to keep in frame, azimuth/elevation in degrees,
// topY = highest point to keep (hat tops, signs) placed at topFrac from the top of the frame
function cf(c, halfW, az, el, fov = 50, topY = 2.6, topFrac = 0.2) {
  const vf = (fov * Math.PI) / 360; const hf = Math.atan(Math.tan(vf) * W / H);
  const dist = halfW / Math.tan(hf); const halfH = dist * Math.tan(vf);
  const lookY = topY - (0.5 - topFrac) * 2 * halfH;
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
  const look = V(c.x, lookY, c.z);
  const pos = look.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(dist));
  return { pos, look, fov };
}
const cfH = (c, halfW, az, ...rest) => cf(hut.localToWorld(c.clone()), halfW, az + (hut.rotation.y * 180) / Math.PI, ...rest);
scene.updateMatrixWorld(true);

// ---- timing anchors (all from the voice timeline)
const tSlam1 = wt("slammed", 1), tFire1 = wt("fire", 1);
const tSpark = wt("spark", 2), tMatch = wt("match", 2), tFlame = wt("flame", 2), tWhere = wt("where", 2);
const tRub = wt("rubbing", 4), tForever = wt("forever", 4);
const tTube = wt("tube", 5), tPlunger = wt("plunger", 5);
const q6a = wt("grandpa", 6), q6b = wt("hot", 6, "end"), q7a = wt("slam", 7), q7b = wt("watch", 7, "end");
const tSlam2 = TL.cues.filter((c) => c.name === "thwump")[1].t;
const tOven = wt("oven", 9), tLit = wt("lit", 10);
const tPull = wt("pull", 11), tBlow = wt("blow", 11), tFire11 = TL.cues.filter((c) => c.name === "flame_whoosh")[1].t;
const tSqueeze = wt("squeeze", 12), tBurn = wt("burn", 12);
const tDiesel = TL.cues.find((c) => c.name === "engine_roar").t;
const tWatch = wt("watch", 14);
const tWalkG = LS(3) + 0.2, tArrC = LS(3) + 3.0;          // grandpa walks to the rubbing spot
const tStand = tForever + 0.3, tSeat = tStand + 1.25;      // gives up, walks under the hut, sits
const tA = LS(9) - 0.05;                                    // into the tube
const tB = LS(11);                                          // back out of the tube
const tSwap = LS(13) + 1.0;                                 // camera is on the road: reset the fire-pit spot

// ---- story spots
const G1 = V(-1.3, 0, 1.1), G1ry = 0.45;
const B1 = V(0.9, 0, 1.8), B1ry = -0.6;
const C = HUT(-0.6, 0, 2.75); const Cry = hut.rotation.y;
const STOOL = HUT(0, 0, 0.2); const STOOLry = hut.rotation.y + 0.25;
const BH = HUT(-0.95, 0, 0.5); const BHry = hut.rotation.y + 1.25;
const G2 = V(0.8, 0, -0.6), G2ry = -0.93;
const B2 = V(-1.1, 0, -0.5), B2ry = 1.0;
const TR = V(10.2, 0, 4.4), TRry = -1.35;
const fwd = (ry) => V(Math.sin(ry), 0, Math.cos(ry));
drill.position.copy(C).addScaledVector(fwd(Cry), 0.45); drill.rotation.y = Cry;

// ---- pose helpers
const angLerp = (a, b, u) => { let d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * u; };
function blendPose(a, b, u) {
  const o = {}; const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    const x = a[k], y = b[k];
    if (x === undefined) o[k] = y; else if (y === undefined) o[k] = x;
    else if (Array.isArray(x)) o[k] = x.map((v, i) => lerp(v, y[i], u)); else o[k] = lerp(x, y, u);
  }
  return o;
}
const STAND = { hipY: 0.78, lh: [-0.3, 0.98, 0.04], rh: [0.3, 0.98, 0.04], lf: [-0.13, 0.04, 0.03], rf: [0.13, 0.04, 0.03], lean: 0, nod: 0, tilt: 0, turn: 0, lpole: [-0.6, -0.2, -0.8], rpole: [0.6, -0.2, -0.8], kpoleL: [0, 0, 1], kpoleR: [0, 0, 1] };
const SEAT = Object.assign({}, STAND, { hipY: 0.55, lf: [-0.2, 0.04, 0.42], rf: [0.2, 0.04, 0.42], kpoleL: [0, 1, 1], kpoleR: [0, 1, 1], lean: 0.15 });
const CROUCH = Object.assign({}, STAND, { hipY: 0.5, lf: [-0.22, 0.04, 0.3], rf: [0.22, 0.04, 0.32], kpoleL: [-0.4, 0.5, 1], kpoleR: [0.4, 0.5, 1], lean: 0.35, nod: 0.2 });
function walkPose(phase, amp = 1) {
  const s = Math.sin(phase), c = Math.cos(phase);
  return Object.assign({}, STAND, {
    hipY: 0.77 - Math.abs(c) * 0.025 * amp,
    lf: [-0.12, 0.04 + Math.max(0, -c) * 0.1 * amp, 0.03 + s * 0.24 * amp], rf: [0.12, 0.04 + Math.max(0, c) * 0.1 * amp, 0.03 - s * 0.24 * amp],
    lh: [-0.3, 0.98, 0.04 - s * 0.18 * amp], rh: [0.3, 0.98, 0.04 + s * 0.18 * amp], lean: 0.06 * amp,
  });
}
// walk along a polyline between t0 and t1; returns { pos, ry, pose } (pose is a walk cycle)
function walkPath(pts, t0, t1, t, ry0, ry1, stride = 0.95) {
  const segs = []; let L = 0;
  for (let i = 0; i < pts.length - 1; i++) { const l = pts[i].distanceTo(pts[i + 1]); segs.push(l); L += l; }
  const u = clamp((t - t0) / (t1 - t0)); const e = lerp(u, easeIO(u), 0.6); let d = e * L;
  let i = 0; while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++; }
  const a = pts[i], b = pts[i + 1]; const pos = vl(a, b, segs[i] ? d / segs[i] : 0);
  const dir = Math.atan2(b.x - a.x, b.z - a.z);
  let ry = angLerp(ry0, dir, sstep(0, 0.12, u)); ry = angLerp(ry, ry1, sstep(0.88, 1, u));
  const moving = Math.min(1, u * 8, (1 - u) * 8);
  return { pos, ry, pose: walkPose((e * L / stride) * Math.PI, moving) };
}
function applyPose(ch, pos, ry, pose) { ch.root.position.copy(pos); ch.root.rotation.set(0, ry, 0); ch.root.updateMatrixWorld(true); ch.pose(pose); }

// grandpa holding the piston at the chest; out = plunger lift 0..1
function pistonHold(base, out, opts = {}) {
  const tb = V(0.12, opts.tubeY ?? 0.6, 0.42);
  const knobY = tb.y + 0.63 + out * 0.42 + 0.05;
  return Object.assign({}, base, { lh: [tb.x - 0.1, tb.y + 0.2, tb.z], rh: [tb.x + 0.02, knobY, tb.z], lpole: [-0.8, -0.3, -0.2], rpole: [0.9, 0.2, -0.3], lean: opts.lean ?? 0.06, nod: opts.nod ?? 0.12, _tube: tb });
}
function placePiston(ch, tb, quatExtra) {
  piston.g.position.copy(ch.root.localToWorld(tb.clone()));
  piston.g.quaternion.copy(ch.root.quaternion); if (quatExtra) piston.g.quaternion.multiply(quatExtra);
}
function slamOut(t, tc) { if (t < tc - 0.1) return 1; if (t < tc) return lerp(1, 0, ((t - (tc - 0.1)) / 0.1) ** 2); return 0; }

// ---- light and weather over time (blended, never switched)
function moodMix(a, b, u) {
  const A = MOODS[a], Bm = MOODS[b]; const o = {};
  for (const k in A) {
    if (typeof A[k] === "number" && k !== "top" && k !== "bot" && k !== "sun" && k !== "hemiS" && k !== "hemiG" && k !== "fog") o[k] = lerp(A[k], Bm[k], u);
    else if (Array.isArray(A[k])) o[k] = A[k].map((v, i) => lerp(v, Bm[k][i], u));
    else o[k] = new THREE.Color(A[k]).lerp(new THREE.Color(Bm[k]), u);
  }
  return o;
}
function applyMood(m, center) {
  skyMat.uniforms.top.value.copy(m.top); skyMat.uniforms.bot.value.copy(m.bot);
  skyMat.uniforms.sunDir.value.set(...m.sunSky).normalize(); skyMat.uniforms.sunCol.value.copy(m.sun);
  sun.color.copy(m.sun); sun.intensity = m.sunI;
  sun.position.set(center.x + m.sunDir[0], center.y + m.sunDir[1], center.z + m.sunDir[2]); sun.target.position.copy(center);
  hemi.color.copy(m.hemiS); hemi.groundColor.copy(m.hemiG); hemi.intensity = m.hemiI;
  scene.fog.color.copy(m.fog); scene.fog.near = m.fogN; scene.fog.far = m.fogF; renderer.toneMappingExposure = m.exp;
}
const MOOD_TL = [
  [0, "dusk"], [LS(3) + 0.3, "dusk"], [LS(3) + 1.8, "golden"], [LS(4) - 0.3, "golden"], [LS(4) + 0.6, "rain"],
  [LE(5) + 0.1, "rain"], [LS(6) + 1.0, "golden"], [tA, "golden"],
  [tB, "dusk"], [LS(13) + 0.2, "dusk"], [LS(13) + 1.4, "sunset"], [tWatch - 0.1, "sunset"], [tWatch + 0.6, "dusk"], [DUR + 5, "dusk"],
];
function moodAt(t) {
  let i = 0; while (i < MOOD_TL.length - 2 && t >= MOOD_TL[i + 1][0]) i++;
  const [ta, a] = MOOD_TL[i], [tb, b] = MOOD_TL[i + 1];
  return moodMix(a, b, sstep(ta, tb, t));
}
const rainAmt = (t) => sstep(LS(4) - 0.3, LS(4) + 0.5, t) * (1 - sstep(LE(5) + 0.1, LS(6) + 0.8, t));
const fireLevel = (t) => sstep(tFire11 - 0.05, tFire11 + 0.4, t) * 1.1 * (1 - sstep(tSwap - 0.2, tSwap + 0.8, t));

// ---- the village, everything at time t
function resetFrame() {
  for (const k in CO) CO[k].visible = false;
  [dust, steam, exhaust, sparks].forEach(hidePool);
  shavings.forEach((s) => (s.visible = false)); toolKnife.visible = false;
  labParts.tglow.visible = false; [thermo, insideSign].forEach((s) => (s.visible = false));
}
function villageAt(t) {
  village.visible = road.visible = true; lab.visible = false;
  grandpa.root.visible = boy.root.visible = trucker.root.visible = true; drill.visible = true;
  compare.visible = true;
  // placards pop in on their words and stay
  [tSpark, tMatch, tFlame].forEach((tt, i) => { const p = placards[i]; const k = popIn(t, tt - 0.12, 0.2) * (1 - sstep(LS(3) + 0.1, LS(3) + 0.45, t)); p.scale.setScalar(Math.max(0.001, k * 0.85)); p.visible = k > 0.002; redrawSign(p, t > tt ? "x" : "plain"); });
  redrawSign(chalk, t < tSqueeze - 0.2 || t > tSwap ? -1 : t > tBurn - 0.1 ? 2 : t > tSqueeze + 0.15 ? 1 : 0);
  // fire pit
  const fl = fireLevel(t); setFire(t, fl);
  nest.material.emissiveIntensity = t > tBlow - 0.1 && t < tSwap ? (fl > 0.1 ? 0.6 : 1.5) : 0;
  const ra = rainAmt(t); wetGround.visible = ra > 0.02; wetGround.material.opacity = 0.35 * ra;
  rain.material.opacity = 0.55 * ra;
  grandpaAt(t); boyAt(t); truckAt(t);
}

function grandpaAt(t) {
  const g = grandpa; let face = { mouth: "smile", blink: blinkAt(t, 2) }, look = { x: 0, y: 0.3 };
  piston.g.visible = false;
  if (t < tWalkG) { // L1-L2: the slam at the fire pit
    piston.g.visible = true;
    const o = slamOut(t, tSlam1 + 0.03) * 0.7; const ps = pistonHold(STAND, o);
    applyPose(g, G1, G1ry, ps); placePiston(g, ps._tube);
    const heat = t > tSlam1 ? clamp((t - tSlam1) / 0.15) * (0.55 + 0.45 * sstep(tFire1 - 0.3, tFire1 + 0.2, t)) * (1 - 0.5 * sstep(LS(2) + 1, LS(3), t)) : 0;
    piston.set(o, heat);
    face = t < tSlam1 + 0.03 ? { eyes: "dot", brow: -0.6, mouth: "smirk" } : t < tFire1 ? { eyes: "squint", brow: -0.4, mouth: "grin" } : { eyes: t < LS(2) ? "big" : "dot", brow: t < LS(2) ? 1 : 0.3, mouth: "grin", blink: t > LS(2) && blinkAt(t, 2) };
    look = { x: 0.3, y: 0.5 };
  } else if (t < tArrC) { // walk to the rubbing spot (flashback)
    const w = walkPath([G1, V(-3.2, 0, 0.6), C], tWalkG, tArrC, t, G1ry, Cry);
    const hold = t < LS(3) + 1.6;
    let pose = w.pose;
    if (hold) { piston.g.visible = true; const ps = pistonHold(w.pose, 0.1); pose = Object.assign({}, w.pose, { lh: ps.lh, rh: ps.rh, lpole: ps.lpole, rpole: ps.rpole }); applyPose(g, w.pos, w.ry, pose); placePiston(g, ps._tube); piston.set(0.1, 0); }
    else applyPose(g, w.pos, w.ry, pose);
    face = { mouth: "smile", blink: blinkAt(t, 2) };
  } else if (t < tStand) { // rubbing sticks in the rain
    const ph = Math.sin(t * 2 * Math.PI * 3.2); const rubbing = t > tRub - 0.5 ? 1 : 0.3; const hy = 0.55 + 0.06 * Math.sin(t * 1.3);
    const st = drill.getObjectByName("stick"); st.rotation.y = t * 30;
    const rub = Object.assign({}, CROUCH, { lh: [-0.05 + ph * 0.08 * rubbing, hy, 0.44], rh: [0.15 - ph * 0.08 * rubbing, hy, 0.46], lpole: [-1, 0, 0], rpole: [1, 0, 0], nod: 0.25 });
    const arrive = sstep(tArrC - 0.05, tArrC + 0.35, t);
    applyPose(g, C, Cry, blendPose(walkPose(0, 0), rub, arrive));
    face = t > tForever - 0.2 ? { eyes: "closed", brow: -0.8, mouth: "frown" } : { eyes: "squint", brow: -0.6, mouth: "flat", worry: true };
    look = { x: 0, y: 0.6 };
    burst(steam, t, tForever - 0.1, drill.position.clone().add(V(0, 0.25, 0)), { life: 1.2, spread: 0.2, rise: 0.9, size: 0.25, op: 0.55, stagger: 0.5 });
  } else if (t < tSeat) { // gets up, walks under the hut, sits on the stool
    const up = sstep(tStand, tStand + 0.3, t), down = sstep(tSeat - 0.3, tSeat, t);
    const w = walkPath([C, HUT(-0.2, 0, 1.4), STOOL], tStand + 0.2, tSeat - 0.25, t, Cry, STOOLry);
    let pose = blendPose(CROUCH, w.pose, up); pose = blendPose(pose, SEAT, down);
    applyPose(g, w.pos, w.ry, pose); face = { mouth: "flat", brow: -0.3, blink: blinkAt(t, 2) };
  } else if (t < LS(6)) { // carving
    piston.g.visible = true; toolKnife.visible = true;
    const tubeL = V(-0.02, 0.86, 0.42);
    const stroke = Math.sin((t - tSeat) * 2 * Math.PI / 0.42) * 0.5 + 0.5;
    const rh = V(0.22 - stroke * 0.12, 1.0 + stroke * 0.05, 0.5 + stroke * 0.08);
    const carve = Object.assign({}, SEAT, { lean: 0.25, nod: 0.35, lh: [-0.12, 0.95, 0.4], rh: rh.toArray(), lpole: [-1, -0.3, 0], rpole: [1, -0.5, -0.3] });
    applyPose(g, STOOL, STOOLry, blendPose(SEAT, carve, sstep(tSeat, tSeat + 0.25, t)));
    placePiston(g, tubeL, new THREE.Quaternion().setFromEuler(new THREE.Euler(0.9, 0, -0.5))); piston.set(0.35, 0);
    toolKnife.position.copy(g.root.localToWorld(rh.clone().add(V(-0.04, 0.02, 0.06)))); toolKnife.quaternion.copy(g.root.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4, 0.9, 0)));
    shavings.forEach((s, i) => { const u2 = ((t - tSeat) * 0.9 + s.userData.a) % 1; s.visible = t > tSeat + 0.1; const p0 = toolKnife.position; s.position.set(p0.x + (s.userData.b - 0.5) * 0.3, Math.max(0.02, p0.y - u2 * 1.0), p0.z + (s.userData.c - 0.3) * 0.3); s.rotation.set(t * 4 + i, t * 3, 0); });
    face = { eyes: "dot", brow: -0.3, mouth: "smirk", blink: blinkAt(t, 4) }; look = { x: -0.2, y: 0.8 };
  } else if (t < LS(8)) { // seated, shows the finished piston; answers the boy
    piston.g.visible = true;
    const out = t > q7a ? 0.7 : 0.25;
    const ps = pistonHold(SEAT, out, { tubeY: 0.72, nod: 0.08 });
    applyPose(g, STOOL, STOOLry, ps); placePiston(g, ps._tube); piston.set(out, 0);
    face = t < LS(7) ? { eyes: "dot", brow: 0.3, mouth: "smile", blink: blinkAt(t, 5) } : { eyes: "squint", brow: -0.5, mouth: talking(t, q7a, q7b) || "grin" };
    look = { x: 0.5, y: 0.2 };
  } else if (t < tA + 0.1) { // stands and slams
    piston.g.visible = true;
    const o = slamOut(t, tSlam2 + 0.04) * 0.7;
    const up = sstep(LS(8), LS(8) + 0.45, t);
    const ps = pistonHold(STAND, o, { nod: 0.15 }); const seated = pistonHold(SEAT, 0.7, { tubeY: 0.72 });
    const pose = blendPose(seated, ps, up); const tb = vl(seated._tube, ps._tube, up);
    applyPose(g, STOOL, STOOLry, pose); placePiston(g, tb); piston.set(o, t > tSlam2 ? 0.35 : 0);
    face = t < tSlam2 ? { eyes: "squint", brow: -0.9, mouth: "flat" } : { eyes: "closed", brow: -0.9, mouth: "grin" };
    look = { x: 0, y: 0.7 };
    burst(dust, t, tSlam2 + 0.04, piston.g.position.clone().add(V(0, 0.55, 0)), { life: 0.6, spread: 0.35, rise: 0.2, size: 0.14, op: 0.6 });
  } else if (t < LS(12) + 0.2) { // at the fire pit: pull it out, blow, fire
    piston.g.visible = true;
    const outv = sstep(tPull - 0.1, tPull + 0.35, t); const blowing = t > tBlow - 0.1;
    const tb = V(0.05, 0.62, 0.46);
    const pose = Object.assign({}, CROUCH, { hipY: 0.55, lean: 0.38, nod: 0.2, lh: [-0.05, tb.y + 0.2, tb.z], rh: [tb.x + 0.02, tb.y + 0.68 + outv * 0.42, tb.z], lpole: [-1, -0.3, 0], rpole: [1, 0, -0.3] });
    applyPose(g, G2, G2ry, pose); placePiston(g, tb);
    piston.set(outv, t < tFire11 ? 0.9 : 0.5, outv > 0.05 ? "tip" : "top");
    face = t > tFire11 ? { eyes: "happy", brow: 1, mouth: "grin" } : blowing ? { eyes: "closed", brow: 0.2, mouth: "puff" } : { eyes: "dot", brow: 0.2, mouth: "smile" };
    look = { x: 0.4, y: 0.6 };
    burst(sparks, t, tFire11, V(0, 0.6, 0), { life: 1.0, spread: 0.6, rise: 1.4, size: 0.12, op: 1, stagger: 0.8 });
  } else if (t < tSwap) { // stands, turns to the board and points
    const u = sstep(LS(12) + 0.2, LS(12) + 0.75, t);
    const point = Object.assign({}, STAND, { rh: [0.66, 1.45, 0.12], rpole: [0.4, 0.6, -0.8], turn: 0.45 });
    applyPose(g, G2, angLerp(G2ry, 0.5, u), blendPose(CROUCH, point, u));
    face = { eyes: "dot", brow: 0.6, mouth: "smile", blink: blinkAt(t, 7) }; look = { x: 0.7, y: 0 };
  } else { // back at the start spot (off camera while we look at the road), raises the plunger again
    piston.g.visible = true;
    const lift = sstep(tWatch - 0.3, tWatch + 0.4, t); const out = lerp(0.15, 0.7, lift);
    const ps = pistonHold(STAND, out); applyPose(g, G1, G1ry, ps); placePiston(g, ps._tube); piston.set(out, 0);
    face = { eyes: "dot", brow: -0.6, mouth: "smirk", blink: blinkAt(t, 9) }; look = { x: 0.3, y: 0.5 };
  }
  g.setFace(face, look);
}

function boyAt(t) {
  const b = boy; let face = { mouth: "smile", blink: blinkAt(t, 1) }, look = { x: -0.5, y: 0.2 };
  const hands = { lh: [-0.2, 1.05, 0.25], rh: [0.2, 1.05, 0.25], lpole: [-1, -0.4, 0], rpole: [1, -0.4, 0] };
  if (t < LS(3) + 0.3) {
    const gasp = t > LS(2) && t < tWhere;
    const pose = t < LS(2) ? Object.assign({}, STAND, hands) : gasp ? Object.assign({}, STAND, { lh: [-0.14, 1.32, 0.22], rh: [0.14, 1.32, 0.22], lpole: [-1, -0.6, 0], rpole: [1, -0.6, 0], lean: -0.08 }) : Object.assign({}, STAND, { lh: [-0.42, 1.25, 0.1], rh: [0.42, 1.25, 0.1], lpole: [-0.6, -1, 0], rpole: [0.6, -1, 0], tilt: 0.15 });
    applyPose(b, B1, B1ry, pose);
    face = t < LS(2) ? (t > tFire1 ? { eyes: "big", brow: 1, mouth: "o" } : { eyes: "dot", brow: 0.4, mouth: "smile", blink: blinkAt(t, 1) }) : gasp ? { eyes: "big", brow: 1, mouth: "o" } : { eyes: "dot", brow: 0.8, worry: true, mouth: "frown" };
    look = t < LS(2) ? { x: -0.5, y: 0.2 } : { x: 0.4, y: 0 };
  } else if (t < LS(3) + 3.1) {
    const w = walkPath([B1, V(-2.9, 0, 1.9), V(-6.3, 0, 0.7), BH], LS(3) + 0.3, LS(3) + 3.1, t, B1ry, BHry, 0.8);
    applyPose(b, w.pos, w.ry, w.pose);
  } else if (t < tA + 0.1) {
    const asking = t > LS(6) && t < LS(7);
    const pose = asking ? Object.assign({}, STAND, { lh: [-0.34, 1.2, 0.2], rh: [0.3, 1.45, 0.1], lpole: [-1, -0.5, 0], rpole: [1, -0.3, 0], tilt: 0.12 }) : Object.assign({}, STAND, { lh: [-0.3, 0.98, 0.05], rh: [0.3, 0.98, 0.05] });
    applyPose(b, BH, BHry, pose);
    face = { eyes: t > LS(7) ? "big" : "dot", brow: asking ? 0.7 : t > LS(7) ? 1 : 0.2, mouth: talking(t, q6a, q6b) || (t > LS(8) ? "o" : "smile"), blink: blinkAt(t, 6) };
  } else if (t < tSwap) {
    const cheer = t > tFire11 + 0.1 && t < LS(12) + 0.5; const jump = cheer ? Math.abs(Math.sin((t - tFire11) * 7)) * 0.12 : 0;
    const pose = cheer ? Object.assign({}, STAND, { lh: [-0.4, 1.75, 0.1], rh: [0.4, 1.75, 0.1], lpole: [-1, 0, -0.5], rpole: [1, 0, -0.5] }) : t < tFire11 ? Object.assign({}, STAND, { lh: [-0.15, 1.2, 0.22], rh: [0.15, 1.2, 0.22], lpole: [-1, -0.5, 0], rpole: [1, -0.5, 0] }) : Object.assign({}, STAND, hands);
    applyPose(b, B2.clone().add(V(0, jump, 0)), B2ry, pose);
    face = cheer || t > LS(12) ? { eyes: "happy", brow: 1, mouth: "grin" } : { eyes: "big", brow: 0.6, mouth: "o" };
    look = { x: -0.4, y: 0.4 };
  } else {
    applyPose(b, B1, B1ry, Object.assign({}, STAND, hands));
    face = { eyes: "dot", brow: 0.4, mouth: "smile", blink: blinkAt(t, 3) };
  }
  b.setFace(face, look);
}

function truckAt(t) {
  // drives in on the road beside the village and stops by the trucker
  const u = clamp((t - (LS(13) - 1.2)) / (tDiesel + 0.5 - (LS(13) - 1.2)));
  const x = lerp(-42, -1.4, 1 - (1 - u) * (1 - u));
  truck.position.set(x, 0, 1.6); wheels.forEach((w) => (w.rotation.z = -x / 0.55)); road.updateMatrixWorld(true);
  const sp = truck.localToWorld(truck.userData.stackTop.clone());
  burst(exhaust, t, tDiesel, sp, { life: 1.2, spread: 0.3, rise: 1.6, size: 0.45, op: 0.55, stagger: 0.9, grow: 2 });
  const shrug = sstep(LS(14) + 0.4, LS(14) + 0.8, t) * (1 - sstep(tWatch + 0.3, tWatch + 0.6, t));
  applyPose(trucker, TR, TRry, Object.assign({}, STAND, { lh: [lerp(-0.3, -0.5, shrug), lerp(0.98, 1.3, shrug), lerp(0.04, 0.2, shrug)], rh: [lerp(0.3, 0.5, shrug), lerp(0.98, 1.3, shrug), lerp(0.04, 0.2, shrug)], lpole: [-1, -1, 0], rpole: [1, -1, 0], tilt: 0.1 * shrug }));
  trucker.setFace({ eyes: "squint", brow: 0.6 * shrug, mouth: "flat", blink: blinkAt(t, 8) }, { x: -0.6, y: 0 });
  return sp;
}

function calloutsAt(t) {
  showCallout(CO.thwump, t, tSlam1 + 0.03, LS(2) - 0.1, V(0.25, 2.55, 1.6), 0.62);
  showCallout(CO.gasp, t, LS(2) + 0.05, tSpark + 0.1, V(1.0, 2.6, 1.85), 0.45);
  showCallout(CO.q, t, tWhere, LS(3) + 0.25, V(1.0, 2.6, 1.85), 0.5);
  showCallout(CO.ugh, t, tForever - 0.05, tStand + 0.35, C.clone().add(V(0, 2.35, 0)).addScaledVector(fwd(Cry), 0.25), 0.42);
  showCallout(CO.tube, t, tTube - 0.05, LS(6) + 0.2, HUT(-0.5, 1.0, 1.0), 0.3);
  showCallout(CO.plunger, t, tPlunger - 0.05, LS(6) + 0.2, HUT(0.9, 1.62, 1.0), 0.3);
  showCallout(CO.q2, t, q6b - 0.25, LS(7) + 0.15, HUT(-1.6, 2.05, 0.7), 0.42);
  showCallout(CO.ex, t, q7b - 0.3, LS(8) + 0.2, HUT(0.8, 2.15, 0.6), 0.42);
  showCallout(CO.slam, t, tSlam2 + 0.04, tA, HUT(0.75, 2.4, 0.75), 0.36);
  showCallout(CO.works, t, tFire11 + 0.15, LS(12) + 0.2, V(0.1, 3.0, 0.2), 0.85);
  const sp = truck.localToWorld(truck.userData.stackTop.clone());
  showCallout(CO.vroom, t, tDiesel + 0.05, LS(14) + 0.1, sp.clone().add(V(0, 1.3, 0)), 1.2);
  showCallout(CO.shrug, t, LS(14) + 0.8, tWatch, TR.clone().add(V(0, 2.75, 0.95)), 0.5);
}

function labAt(t) {
  lab.visible = true; village.visible = road.visible = false;
  grandpa.root.visible = boy.root.visible = trucker.root.visible = false; piston.g.visible = false;
  thermo.visible = insideSign.visible = true; labParts.tglow.visible = true;
  const press = sstep(LS(9) - 0.1, tOven, t); const plY = lerp(4.0, 1.35, press);
  const heat = clamp(press * 1.1); const th = sstep(tLit - 0.15, tLit + 0.5, t);
  setLab(t, plY, heat, th); redrawSign(thermo, Math.round(heat * 10));
  burst(sparks, t, tLit, V(LAB.x, 0.75, LAB.z), { life: 0.9, spread: 0.45, rise: 0.4, size: 0.12, op: 1, stagger: 1.2 });
}

// ---- the camera: one smooth spline per place, joined by the push-in / pull-out
function monotone(xs, ys) { // Fritsch-Carlson monotone cubic
  const n = xs.length, d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) d.push((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  for (let i = 0; i < n - 1; i++) { if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b; if (s > 9) { const k = 3 / Math.sqrt(s); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i]; } }
  return (x) => {
    if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0; while (x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], u = (x - xs[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * ys[i + 1] + (u3 - u2) * h * m[i + 1];
  };
}
function makeRig(keys) {
  const pc = new THREE.CatmullRomCurve3(keys.map((k) => k.c.pos), false, "centripetal");
  const lc = new THREE.CatmullRomCurve3(keys.map((k) => k.c.look), false, "centripetal");
  const idx = monotone(keys.map((k) => k.t), keys.map((_, i) => i));
  const n = keys.length - 1;
  return (t) => { const s = clamp(idx(t) / n); const f = idx(t); const i = Math.min(n - 1, Math.floor(f)); const fov = lerp(keys[i].c.fov, keys[i + 1].c.fov, f - i); return { pos: pc.getPoint(s), look: lc.getPoint(s), fov }; };
}
// world positions the camera must hit exactly (computed from the characters at those moments)
function pistonPointAt(t, which) { resetFrame(); villageAt(t); piston.g.updateMatrixWorld(true); return piston.g.localToWorld(V(0, which === "top" ? 0.5 : 0.3, 0)); }
const pIn = pistonPointAt(tSlam2 + 0.2, "mid");
const pOut = pistonPointAt(tB, "top");
const camToward = (p, from, d, fov = 40) => { const dir = from.clone().sub(p).setY(0).normalize(); return { pos: p.clone().addScaledVector(dir, d).add(V(0, 0.04, 0)), look: p.clone(), fov }; };

const rigV1 = makeRig([
  { t: 0, c: cf(V(-0.2, 0, 1.45), 1.65, 14, 6, 50, 2.6, 0.22) },
  { t: tFire1, c: cf(V(-0.6, 0, 1.3), 1.3, 10, 4, 48, 2.6, 0.24) },
  { t: LS(2) + 0.5, c: cf(V(-0.45, 0, 0.15), 2.35, 4, 6, 50, 2.6, 0.22) },
  { t: LE(2), c: cf(V(-0.45, 0, 0.1), 2.15, 0, 5, 49, 2.6, 0.23) },
  { t: LS(3) + 1.7, c: cf(V(-2.2, 0, -0.4), 5.8, 28, 24, 50, 4.6, 0.3) },
  { t: LE(3), c: cf(C, 2.4, 30, 12, 50, 2.6, 0.24) },
  { t: LS(4) + 1.0, c: cf(C, 1.3, 26, 8, 50, 2.15, 0.24) },
  { t: tForever, c: cf(C, 1.2, 22, 7, 49, 2.1, 0.26) },
  { t: tSeat, c: cfH(V(0.0, 0, 0.9), 1.45, 10, 4, 50, 2.3, 0.24) },
  { t: LE(5), c: cfH(V(0.2, 0, 0.5), 1.15, 4, 3, 48, 2.2, 0.26) },
  { t: LS(6) + 0.6, c: cfH(V(0.45, 0, 0.8), 1.75, 18, 4, 50, 2.6, 0.22) },
  { t: LE(7), c: cfH(V(0.4, 0, 0.8), 1.55, -4, 3, 49, 2.6, 0.23) },
  { t: LS(8) + 0.6, c: cfH(V(0.2, 0, 0.35), 1.2, 38, 2, 50, 2.6, 0.22) },
  { t: tSlam2, c: cfH(V(0.15, 0, 0.35), 1.0, 32, 0, 48, 2.6, 0.24) },
]);
const pushEnd = camToward(pIn, rigV1(tSlam2).pos, 0.16, 38);
const LABC = (y) => V(LAB.x, y, LAB.z);
const rigLab = makeRig([
  { t: tA, c: { pos: V(LAB.x + 0.05, 4.02, 1.02), look: LABC(4.0), fov: 40 } },
  { t: tA + 1.3, c: cf(LABC(0), 2.6, 6, 6, 50, 5.6, 0.16) },
  { t: tOven, c: cf(LABC(0), 1.9, 3, 4, 48, 4.2, 0.18) },
  { t: tLit + 0.3, c: cf(LABC(0), 1.35, 0, 2, 46, 2.6, 0.24) },
  { t: tB, c: { pos: V(LAB.x + 0.02, 0.7, 1.0), look: LABC(0.64), fov: 40 } },
]);
const v2start = camToward(pOut, cf(V(0.3, 0, -0.2), 1.25, -18, 6, 48, 2.1, 0.26).pos, 0.28, 40);
const rigV2 = makeRig([
  { t: tB, c: v2start },
  { t: tB + 0.9, c: cf(V(0.3, 0, -0.2), 1.25, -18, 6, 48, 2.1, 0.26) },
  { t: tFire11 + 0.1, c: cf(V(0.2, 0, -0.25), 1.5, -12, 7, 49, 2.6, 0.24) },
  { t: LE(11) + 0.2, c: cf(V(0.1, 0, -0.3), 2.1, -8, 9, 50, 3.4, 0.2) },
  { t: LS(12) + 1.0, c: cf(V(1.4, 0, -1.1), 2.05, -6, 5, 50, 3.4, 0.2) },
  { t: LE(12), c: cf(V(1.6, 0, -1.2), 1.8, -12, 4, 48, 3.4, 0.22) },
  { t: LS(13) + 1.2, c: cf(V(12.5, 0, 0.5), 3.6, -78, 6, 50, 5.4, 0.22) },
  { t: LE(13), c: cf(V(12.0, 0, 1.6), 3.2, -72, 5, 49, 5.2, 0.22) },
  { t: LS(14) + 0.4, c: cf(V(10.8, 0, 3.4), 1.7, -70, 5, 50, 2.6, 0.22) },
  { t: tWatch - 0.15, c: cf(V(10.8, 0, 3.6), 1.5, -66, 4, 49, 2.6, 0.23) },
  { t: tWatch + 0.6, c: cf(V(-0.2, 0, 1.45), 1.85, 16, 7, 50, 2.6, 0.21) },
  { t: DUR, c: cf(V(-0.2, 0, 1.45), 1.66, 14, 6, 50, 2.6, 0.22) },
]);
function camAt(t) {
  if (t < tSlam2 + 0.12) return rigV1(t);
  if (t < tA) { // push into the tube until the wood fills the frame
    const a = rigV1(tSlam2 + 0.12); const u = clamp((t - (tSlam2 + 0.12)) / (tA - tSlam2 - 0.12)); const e = u * u * (3 - 2 * u) * 0.4 + u * u * 0.6;
    return { pos: vl(a.pos, pushEnd.pos, e), look: vl(a.look, pushEnd.look, e), fov: lerp(a.fov, pushEnd.fov, e) };
  }
  if (t < tB) return rigLab(t);
  return rigV2(t);
}

// ---- keep plants out from between the camera and the story (decided once for the whole move)
{
  const hid = new Set();
  for (let t = 0; t < DUR; t += 0.2) {
    if (t >= tA && t < tB) continue;
    const c = camAt(t); const dir = c.look.clone().sub(c.pos); const dist = dir.length(); dir.normalize();
    for (const o of clutter) {
      const p = o.getWorldPosition(new THREE.Vector3()); p.y = Math.max(p.y, 0.5);
      const rel = p.clone().sub(c.pos); const along = rel.dot(dir);
      if (along < -1 || along > dist * 0.8) continue;
      const off = rel.clone().addScaledVector(dir, -along); off.y *= 0.6;
      if (off.length() < 1.6 + along * 0.35) hid.add(o);
    }
  }
  hid.forEach((o) => (o.visible = false));
}

// ------------------------------------------------------------------ shake
const SHAKES = TL.cues.filter((c) => c.shake > 0);
function shakeAt(t) {
  let x = 0, y = 0, r = 0;
  for (const c of SHAKES) { const d = t - c.t; if (d < 0 || d > 0.45) continue; const a = c.shake * Math.exp(-d * 11); x += a * 0.05 * Math.sin(d * 95); y += a * 0.04 * Math.sin(d * 77 + 1.3); r += a * 0.008 * Math.sin(d * 63 + 0.4); }
  return { x, y, r };
}
// ------------------------------------------------------------------ captions
const CAP_Y = Math.round(H * 0.7);
const chunks = [];
{
  const ws = TL.words;
  for (let i = 0; i < ws.length; i++) {
    const w = ws[i]; const nx = ws[i + 1];
    const short = w.end - w.start < 0.2 && nx && nx.line === w.line && (w.text + nx.text).length <= 11 && !/[.,?!…]$/.test(w.text) && !w.accent && !nx.accent;
    if (short) { chunks.push({ words: [w, nx], start: w.start }); i++; } else chunks.push({ words: [w], start: w.start });
  }
  chunks.forEach((c, i) => { c.end = chunks[i + 1] ? chunks[i + 1].start : DUR + 1; });
}
function clean(s) { return s.replace(/["“”]/g, "").replace(/\.\.\.$/, "").replace(/[.,]$/, "").toUpperCase(); }
function drawCaption(t) {
  const c = chunks.find((c) => t >= c.start - 0.06 && t < c.end - 0.06);
  if (!c) return;
  let size = 132; octx.font = `700 ${size}px Fredoka`;
  const parts = c.words.map((w) => ({ txt: clean(w.text), acc: w.accent }));
  const full = parts.map((p) => p.txt).join(" ");
  while (octx.measureText(full).width > W * 0.82 && size > 70) { size -= 6; octx.font = `700 ${size}px Fredoka`; }
  const total = octx.measureText(full).width; let x = W / 2 - total / 2;
  octx.textBaseline = "middle"; octx.textAlign = "left"; octx.lineJoin = "round";
  for (const p of parts) {
    const wpx = octx.measureText(p.txt).width;
    octx.save(); octx.shadowColor = "rgba(0,0,0,0.55)"; octx.shadowBlur = 18; octx.shadowOffsetY = 8;
    octx.lineWidth = size * 0.2; octx.strokeStyle = "#111"; octx.strokeText(p.txt, x, CAP_Y); octx.restore();
    octx.lineWidth = size * 0.2; octx.strokeStyle = "#111"; octx.strokeText(p.txt, x, CAP_Y);
    octx.fillStyle = p.acc ? "#ffd23f" : "#ffffff"; octx.fillText(p.txt, x, CAP_Y);
    x += wpx + octx.measureText(" ").width;
  }
}
// ------------------------------------------------------------------ frame entry
function renderAt(t) {
  resetFrame();
  const inLab = t >= tA && t < tB;
  if (inLab) labAt(t); else { villageAt(t); calloutsAt(t); }
  const cam = camAt(t);
  camera.fov = cam.fov; camera.updateProjectionMatrix();
  camera.position.copy(cam.pos); camera.lookAt(cam.look);
  const sh = shakeAt(t); camera.translateX(sh.x); camera.translateY(sh.y); camera.rotateZ(sh.r);
  const ground = V(cam.look.x, 0, cam.look.z);
  if (inLab) { applyMood(moodMix("lab", "lab", 0), LAB); rain.visible = false; }
  else { applyMood(moodAt(t), ground); const ra = rainAmt(t); setRain(t, ra > 0.02, ground); }
  sky.position.copy(camera.position);
  renderer.render(scene, camera);
  octx.filter = "saturate(0.88)"; octx.globalAlpha = 1; octx.drawImage(renderer.domElement, 0, 0);
  octx.filter = "none";
  drawCaption(t);
}
window.TOTAL_FRAMES = Math.round(DUR * FPS);
window.renderFrame = (f, fmt = "jpeg") => { renderAt(f / FPS); return out.toDataURL(fmt === "png" ? "image/png" : "image/jpeg", 0.94); };
window.renderTime = (t) => { renderAt(t); return out.toDataURL("image/png"); };
window.SHOT_TIMES = TL.lines.map((l) => [l.start, l.end]);
// warm up: compile all materials
renderAt(0.5); renderAt(LS(9) + 1); renderAt(LS(4) + 1); renderAt(LS(13) + 1.5);
window.READY = true;
