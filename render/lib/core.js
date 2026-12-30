// Shared engine for the 3D stickman Shorts: renderer, helpers, textures, characters, signs,
// particles, poses, camera rigs, shake, reference-style captions and the frame loop.
// A scene module (render/scenes/<name>.js) imports this, builds its sets and calls installFrames().
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
export { THREE, RoundedBoxGeometry };

export const FPS = 30;
export const TL = await (await fetch("/build/timeline.json")).json();
// narration energy (0..1) at time t, from the voice track; ePeak is the part above a threshold (0 when calm)
export const energyAt = (t) => { const e = TL.energy || []; const i = t * 30; const i0 = Math.max(0, Math.min(e.length - 1, Math.floor(i))); const i1 = Math.min(e.length - 1, i0 + 1); return e.length ? e[i0] + (e[i1] - e[i0]) * (i - i0) : 0; };
export const ePeak = (t, th = 0.55) => Math.max(0, (energyAt(t) - th) / (1 - th));
// frame size comes from the project (default vertical Short 1080x1920; long-form is 1920x1080)
export const W = TL.width || 1080, H = TL.height || 1920, LANDSCAPE = W > H;
await document.fonts.load("700 100px Fredoka"); await document.fonts.load("600 100px Fredoka");
export const DUR = TL.duration;

// ------------------------------------------------------------------ helpers
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, u) => a + (b - a) * u;
export const sstep = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
export const easeIO = (u) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(u));
export const easeOut = (u) => 1 - (1 - clamp(u)) ** 3;
export const easeIn = (u) => clamp(u) ** 3;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const vl = (a, b, u) => a.clone().lerp(b, u);
export function mulberry(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const rnd = mulberry(1234);
export const R = (a, b) => a + (b - a) * rnd();
export function popIn(t, t0, dur = 0.22) { const u = clamp((t - t0) / dur); if (u <= 0) return 0; const s = 1.70158 * 1.3; const v = u - 1; return 1 + v * v * ((s + 1) * v + s); }
// word time: n-th (0-based) word with this key in a line (or anywhere)
export function wt(key, line, which = "start", nth = 0) {
  const ws = TL.words.filter((w) => w.key === key && (line == null || w.line === line));
  if (!ws[nth]) throw new Error("word " + key + " " + line);
  return ws[nth][which];
}
export const LS = (n) => TL.lines[n - 1].start;
export const LE = (n) => TL.lines[n - 1].end;
export const cueT = (name, nth = 0, after = -1) => { const c = TL.cues.filter((c) => c.name === name && c.t >= after)[nth]; if (!c) throw new Error("cue " + name); return c.t; };

// ------------------------------------------------------------------ renderer
export const out = document.getElementById("out"); out.width = W; out.height = H;
export const octx = out.getContext("2d");
export const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.domElement.id = "gl"; document.body.appendChild(renderer.domElement);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 600);
// "real" look (project.json "look": "real", or ?real / ?flat in the URL): image-based light and reflections,
// ambient occlusion where things meet, camera depth of field, soft glow on bright lights, a light vignette
export const REAL = new URLSearchParams(location.search).has("real") || (TL.look === "real" && !new URLSearchParams(location.search).has("flat"));
let composer = null, bokeh = null; const QP = new URLSearchParams(location.search);
if (REAL) {
  renderer.shadowMap.type = THREE.VSMShadowMap;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.22;
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 2 }));
  composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, W, H);
  ao.updateGtaoMaterial({ radius: 0.5, distanceExponent: 1.4, thickness: 1.5, scale: 1.15, samples: 8 });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 4, rings: 2, samples: 8 });
  ao.blendIntensity = 1.0; if (!QP.has("noao")) composer.addPass(ao);
  // glows, particles and other see-through effects are not solid: keep them out of the occlusion pass
  const aoRender = ao.render.bind(ao); ao.render = (...a) => {
    const hid = [sky]; scene.traverseVisible((o) => { if (o.isSprite || o.isPoints || (o.material && !Array.isArray(o.material) && (o.material.blending === THREE.AdditiveBlending || (o.material.transparent && o.material.depthWrite === false)))) hid.push(o); });
    hid.forEach((o) => (o.visible = false)); aoRender(...a); hid.forEach((o) => (o.visible = true));
  };
  bokeh = new BokehPass(scene, camera, { focus: 3, aperture: 0.004, maxblur: 0.008 }); if (!QP.has("nobokeh")) composer.addPass(bokeh);
  if (!QP.has("nobloom")) composer.addPass(new UnrealBloomPass(new THREE.Vector2(W / 4, H / 4), 0.22, 0.45, 1.6));
  composer.addPass(new OutputPass());
  composer.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null }, amt: { value: 0.32 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: "uniform sampler2D tDiffuse; uniform float amt; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = vUv - 0.5; d.x *= 0.75; float v = smoothstep(0.85, 0.25, length(d)); c.rgb *= mix(1.0 - amt, 1.0, v); c.rgb = mix(c.rgb, c.rgb * vec3(1.03, 1.0, 0.96), 0.6); gl_FragColor = c; }",
  }));
}
scene.fog = new THREE.Fog(0xf2d6a8, 20, 90);

// ------------------------------------------------------------------ textures
export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.userData.canvas = c; t.userData.ctx = g;
  return t;
}
export function speckle(g, w, h, n, colors, rmin, rmax, alpha = 0.5, seed = 0) {
  const r2 = mulberry(w * 7 + h + n + seed);
  for (let i = 0; i < n; i++) {
    g.globalAlpha = alpha * (0.4 + 0.6 * r2());
    g.fillStyle = colors[Math.floor(r2() * colors.length)];
    const r = rmin + (rmax - rmin) * r2();
    g.beginPath(); g.ellipse(r2() * w, r2() * h, r, r * (0.5 + r2()), r2() * 3, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
}
export function radial(inner, outer) { return canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, inner); gr.addColorStop(0.35, inner.replace(/[\d.]+\)$/, "0.55)")); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }); }
export const TEX = {};
TEX.glowWarm = radial("rgba(255,220,140,1)", "rgba(255,120,30,0)");
TEX.glowWhite = radial("rgba(255,255,240,1)", "rgba(255,240,200,0)");
TEX.smoke = radial("rgba(230,230,230,0.9)", "rgba(200,200,200,0)");
TEX.wood = canvasTex(256, 512, (g, w, h) => {
  g.fillStyle = "#8b5a2b"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { g.strokeStyle = i % 2 ? "rgba(60,35,15,0.35)" : "rgba(180,120,70,0.3)"; g.lineWidth = 2 + (i % 3); g.beginPath(); const x = (i / 40) * w; g.moveTo(x, 0); g.bezierCurveTo(x + 10, h * 0.3, x - 10, h * 0.6, x + 4, h); g.stroke(); }
});
TEX.planks = canvasTex(512, 512, (g, w, h) => {
  for (let y = 0; y < h; y += 64) { g.fillStyle = ["#7a4f2a", "#86592f", "#6f4625", "#8f6236"][(y / 64) % 4]; g.fillRect(0, y, w, 64); g.fillStyle = "rgba(40,20,5,0.55)"; g.fillRect(0, y, w, 4); }
  speckle(g, w, h, 300, ["#5a3a1c", "#a07040"], 2, 10, 0.25);
}, [4, 4]);

// ------------------------------------------------------------------ materials
export const M = {
  std: (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85, metalness: 0 }, o)),
  black: new THREE.MeshBasicMaterial({ color: 0x111111 }),
  outline: new THREE.MeshBasicMaterial({ color: 0x141414, side: THREE.BackSide }),
};
// look switches a scene can set before it builds anything (premium lines)
export const LOOK = { skewLines: false };
export function withOutline(m, thick = 0.025) {
  const o = new THREE.Mesh(m.geometry, M.outline);
  o.userData.isOutline = true; o.castShadow = false;
  m.geometry.computeBoundingSphere();
  const r = m.geometry.boundingSphere.radius; const s = (r + thick) / r;
  o.scale.set(s, s, s);
  // ink like a pen: thicker on the bottom-right, thinner on the top-left
  if (LOOK.skewLines) { const k = thick * 0.55; o.position.set(k, -k, 0); o.scale.multiplyScalar(1 + thick / r * 0.3); }
  m.add(o); return m;
}
export function mesh(geo, mat, cast = true, recv = true) { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
export function box(w, h, d, mat, x = 0, y = 0, z = 0, parent) { const m = mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; }
export function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, parent, seg = 16) { const m = mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y, z); if (parent) parent.add(m); return m; }

// ------------------------------------------------------------------ sky + lights + moods
export const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color(0x6fb6e8) }, bot: { value: new THREE.Color(0xffd9a0) }, sunDir: { value: V(0.4, 0.2, -1).normalize() }, sunCol: { value: new THREE.Color(0xfff0c0) }, stars: { value: 0 } },
  vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `uniform vec3 top; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol; uniform float stars; varying vec3 vP;
    float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
    void main(){ float h = clamp(vP.y*1.6+0.15,0.0,1.0); vec3 c = mix(bot, top, pow(h,0.8));
      float s = max(dot(normalize(vP), sunDir),0.0); c += sunCol*pow(s,60.0)*0.8 + sunCol*pow(s,6.0)*0.18;
      vec2 q = floor(vec2(atan(vP.x, vP.z)*180.0, vP.y*260.0)); float st = step(0.996, h21(q)) * smoothstep(0.05, 0.4, vP.y);
      c += vec3(st) * stars;
      gl_FragColor = vec4(c,1.0);
      #include <colorspace_fragment>
    }`,
});
export const sky = new THREE.Mesh(new THREE.SphereGeometry(450, 32, 16), skyMat); sky.frustumCulled = false; scene.add(sky);
export const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x6b5a3a, 1.0); scene.add(hemi);
export const sun = new THREE.DirectionalLight(0xffe2b0, 2.6);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 90 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
if (REAL) { sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 7; sun.shadow.blurSamples = 16; sun.shadow.bias = -0.0002; }
scene.add(sun, sun.target);
export function setShadowBox(half) { const c = sun.shadow.camera; if (c.right !== half) { Object.assign(c, { left: -half, right: half, top: half, bottom: -half }); c.updateProjectionMatrix(); } }

export const MOODS = {
  golden: { top: 0x5ea8e6, bot: 0xffdcae, sun: 0xffe2b4, sunI: 2.7, sunDir: [-8, 14, 10], hemiS: 0xcde6ff, hemiG: 0x7a6440, hemiI: 1.05, fog: 0xf0dcb8, fogN: 30, fogF: 130, exp: 1.0, sunSky: [-0.5, 0.25, -1], stars: 0 },
  dusk: { top: 0x3c4c8a, bot: 0xff9a5c, sun: 0xffa868, sunI: 1.7, sunDir: [-10, 6, 8], hemiS: 0xb0bcf0, hemiG: 0x5a4030, hemiI: 0.8, fog: 0xd89a78, fogN: 40, fogF: 220, exp: 1.08, sunSky: [-0.6, 0.08, -1], stars: 0.15 },
  night: { top: 0x0b1430, bot: 0x2a3a6a, sun: 0x9fb4ff, sunI: 0.7, sunDir: [6, 14, 8], hemiS: 0x6070b0, hemiG: 0x20202a, hemiI: 0.6, fog: 0x1a2240, fogN: 50, fogF: 260, exp: 1.2, sunSky: [0.3, 0.6, -1], stars: 0.8 },
};
export function moodMix(a, b, u) {
  const A = typeof a === "string" ? MOODS[a] : a, Bm = typeof b === "string" ? MOODS[b] : b; const o = {};
  for (const k in A) {
    const col = ["top", "bot", "sun", "hemiS", "hemiG", "fog"].includes(k);
    if (col) o[k] = new THREE.Color(A[k]).lerp(new THREE.Color(Bm[k]), u);
    else if (Array.isArray(A[k])) o[k] = A[k].map((v, i) => lerp(v, Bm[k][i], u));
    else o[k] = lerp(A[k], Bm[k], u);
  }
  return o;
}
export function applyMood(m, center) {
  if (typeof m === "string") m = moodMix(m, m, 0);
  skyMat.uniforms.top.value.copy(m.top); skyMat.uniforms.bot.value.copy(m.bot);
  skyMat.uniforms.sunDir.value.set(...m.sunSky).normalize(); skyMat.uniforms.sunCol.value.copy(m.sun); skyMat.uniforms.stars.value = m.stars || 0;
  sun.color.copy(m.sun); sun.intensity = m.sunI;
  sun.position.set(center.x + m.sunDir[0], center.y + m.sunDir[1], center.z + m.sunDir[2]); sun.target.position.copy(center);
  hemi.color.copy(m.hemiS); hemi.groundColor.copy(m.hemiG); hemi.intensity = m.hemiI;
  scene.fog.color.copy(m.fog); scene.fog.near = m.fogN; scene.fog.far = m.fogF; renderer.toneMappingExposure = m.exp;
}
// mood keyframes [[t, mood], ...] -> mood at time t (always blended)
export function moodTrack(keys) {
  return (t) => { let i = 0; while (i < keys.length - 2 && t >= keys[i + 1][0]) i++; const [ta, a] = keys[i], [tb, b] = keys[i + 1]; return moodMix(a, b, sstep(ta, tb, t)); };
}

// ------------------------------------------------------------------ characters (reference style)
// Big round white head with a flat cartoon face, thin black stick limbs, role shown by hat + outfit.
const FACE_W = 1.75, FACE_H = 1.55;
export function drawFace(g, st, look) {
  const w = 512, h = 512; g.clearRect(0, 0, w, h);
  const ink = "#151515";
  const ex = 140, ey = 228, eyeR = st.eyes === "big" ? 30 : st.eyes === "squint" ? 18 : 23;
  const lx = look.x * 16, ly = look.y * 12;
  for (const s of [-1, 1]) {
    const x = w / 2 + s * ex * 0.62 + lx, y = ey + ly;
    g.fillStyle = ink; g.strokeStyle = ink; g.lineCap = "round";
    const closed = st.blink || st.eyes === "closed" || (st.eyes === "wink" && s === -1);
    if (closed) { g.lineWidth = 9; g.beginPath(); g.moveTo(x - 20, y); g.quadraticCurveTo(x, y + 12, x + 20, y); g.stroke(); }
    else if (st.eyes === "happy") { g.lineWidth = 10; g.beginPath(); g.moveTo(x - 22, y + 8); g.quadraticCurveTo(x, y - 18, x + 22, y + 8); g.stroke(); }
    else if (st.eyes === "wide" && st.cute) { const es = st.eyeS || 1, pp = st.pin ? 0.45 : 1; g.fillStyle = "#fff"; g.lineWidth = 7; g.beginPath(); g.ellipse(x, y, 40 * es, 48 * es, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = ink; g.beginPath(); g.ellipse(x + lx * 0.3, y + 6 + ly * 0.3, 22 * pp, 26 * pp, 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x + 8, y - 4, 8, 0, 7); g.fill(); g.beginPath(); g.arc(x - 8, y + 16, 4, 0, 7); g.fill(); }
    else if (st.eyes === "wide") { g.fillStyle = "#fff"; g.lineWidth = 7; g.beginPath(); g.ellipse(x, y, 34, 40, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(x + lx * 0.3, y + 4 + ly * 0.3, 12, 0, 7); g.fill(); }
    else if (st.eyes === "smug") { g.beginPath(); g.ellipse(x, y + 4, 22, 14, 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.fillRect(x - 30, y - 22, 60, 16); g.fillStyle = ink; g.lineWidth = 8; g.beginPath(); g.moveTo(x - 26, y - 6); g.lineTo(x + 26, y - 6); g.stroke(); }
    else if (st.cute && st.eyes !== "squint") { const rx = st.eyes === "big" ? 40 : 32, ry = st.eyes === "big" ? 50 : 42; g.beginPath(); g.ellipse(x, y + 2, rx, ry, 0, 0, 7); g.fill();
      const gr = g.createLinearGradient(0, y - ry, 0, y + ry); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, st.eyeTint || "rgba(90,60,40,0.9)"); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y + 8, rx * 0.8, ry * 0.75, 0, 0, 7); g.fill();
      g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x + rx * 0.3, y - ry * 0.38, rx * 0.36, ry * 0.3, -0.4, 0, 7); g.fill(); g.beginPath(); g.arc(x - rx * 0.35, y + ry * 0.4, rx * 0.15, 0, 7); g.fill(); }
    else { g.beginPath(); g.ellipse(x, y, eyeR * 0.85, eyeR * (st.eyes === "squint" ? 0.55 : 1.1), 0, 0, 7); g.fill(); g.fillStyle = "#fff"; g.beginPath(); g.arc(x + eyeR * 0.3, y - eyeR * 0.35, eyeR * 0.28, 0, 7); g.fill(); }
  }
  // brows
  g.strokeStyle = st.browCol || ink; g.lineCap = "round"; g.lineWidth = st.browW || 11;
  const b = st.brow || 0; // >0 raised, <0 angry/frown
  for (const s of [-1, 1]) {
    const x = w / 2 + s * ex * 0.62 + lx * 0.5, y = ey - 66 - (b > 0 ? b * 26 : 0) - (st.eyes === "wide" ? 12 : 0);
    const tilt = b < 0 ? -b * 16 : (st.worry ? -14 : 0);
    const raise = st.oneBrow && s === 1 ? 18 : 0;
    if (st.cute) { // heavy wedge: thick at the inner end, tapering out
      const yi = y - raise + (b < 0 ? tilt : -tilt * 0.6), yo = y - raise + (b < 0 ? -tilt : tilt * 0.6), th = (st.browW || 11) * 2.4;
      g.fillStyle = st.browCol || ink; g.beginPath();
      g.moveTo(x - s * 34, yo); g.quadraticCurveTo(x, y - raise - 14 - (b > 0 ? 6 : 0), x + s * 30, yi - th * 0.5); g.lineTo(x + s * 30, yi + th * 0.5); g.quadraticCurveTo(x, y - raise - 14 + th - (b > 0 ? 6 : 0), x - s * 34, yo + 3); g.closePath(); g.fill();
    } else { g.beginPath(); g.moveTo(x - s * 30, y - raise + (b < 0 ? -tilt : tilt * 0.6)); g.quadraticCurveTo(x, y - raise - 10 - (b > 0 ? 6 : 0), x + s * 30, y - raise + (b < 0 ? tilt : -tilt * 0.6)); g.stroke(); }
  }
  if (st.mustache) { g.fillStyle = st.browCol; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(w / 2 + s * 34, 318, 40, 15, s * -0.25, 0, 7); g.fill(); } }
  // mouth
  const my = st.mustache ? 352 : 330; g.lineWidth = 9; g.strokeStyle = ink; g.fillStyle = "#3a1414";
  const mouth = st.mouth;
  g.beginPath();
  if (mouth === "smile") { g.moveTo(w / 2 - 44, my - 8); g.quadraticCurveTo(w / 2, my + 30, w / 2 + 44, my - 8); g.stroke(); }
  else if (mouth === "grin" || mouth === "talkA") { const o = mouth === "talkA" ? 26 : 40; g.moveTo(w / 2 - 50, my - 10); g.quadraticCurveTo(w / 2, my + o + 22, w / 2 + 50, my - 10); g.closePath(); g.fill(); g.stroke(); if (mouth === "grin") { g.fillStyle = "#fff"; g.fillRect(w / 2 - 34, my - 6, 68, 9); } }
  else if (mouth === "talkB") { g.ellipse(w / 2, my + 4, 22, 14, 0, 0, 7); g.fill(); g.stroke(); }
  else if (mouth === "gape") { const o = st.open ?? 1, top = my - 12, hh = 40 + 110 * o; g.moveTo(w / 2 - 46, top); g.quadraticCurveTo(w / 2, top - 14, w / 2 + 46, top); g.lineTo(w / 2 + 38 + 8 * o, top + hh); g.quadraticCurveTo(w / 2, top + hh + 26, w / 2 - 38 - 8 * o, top + hh); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "#fff"; g.fillRect(w / 2 - 34, top - 4, 68, 12); g.fillStyle = "#e86a7a"; g.beginPath(); g.ellipse(w / 2, top + hh - 6, 28, 12 + 8 * o, 0, 0, 7); g.fill(); }
  else if (mouth === "o") { g.ellipse(w / 2, my + 8, 22, 30, 0, 0, 7); g.fill(); g.stroke(); }
  else if (mouth === "shout") { g.ellipse(w / 2, my + 14, 40, 46, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = "#e86a6a"; g.beginPath(); g.ellipse(w / 2, my + 40, 22, 12, 0, 0, 7); g.fill(); }
  else if (mouth === "teeth") { g.fillStyle = "#fff"; g.rect(w / 2 - 50, my - 14, 100, 34); g.fill(); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2 - 50, my + 3); g.lineTo(w / 2 + 50, my + 3); for (let k = -2; k <= 2; k++) { g.moveTo(w / 2 + k * 18, my - 14); g.lineTo(w / 2 + k * 18, my + 20); } g.stroke(); }
  else if (mouth === "frown") { g.moveTo(w / 2 - 38, my + 16); g.quadraticCurveTo(w / 2, my - 14, w / 2 + 38, my + 16); g.stroke(); }
  else if (mouth === "flat") { g.moveTo(w / 2 - 34, my + 4); g.lineTo(w / 2 + 34, my + 4); g.stroke(); }
  else if (mouth === "smirk") { g.moveTo(w / 2 - 36, my + 6); g.quadraticCurveTo(w / 2 + 10, my + 18, w / 2 + 42, my - 12); g.stroke(); }
  else if (mouth === "tongue") { g.moveTo(w / 2 - 40, my - 2); g.quadraticCurveTo(w / 2, my + 14, w / 2 + 40, my - 2); g.stroke(); g.fillStyle = "#e8607a"; g.beginPath(); g.ellipse(w / 2 + 16, my + 18, 17, 24, -0.3, 0, 7); g.fill(); g.lineWidth = 7; g.stroke(); g.beginPath(); g.moveTo(w / 2 + 13, my + 6); g.lineTo(w / 2 + 18, my + 28); g.lineWidth = 4; g.stroke(); }
  else if (mouth === "wavy") { g.moveTo(w / 2 - 40, my + 4); for (let k = 1; k <= 8; k++) g.lineTo(w / 2 - 40 + k * 10, my + 4 + (k % 2 ? -8 : 8)); g.stroke(); }
  if (st.blush || st.cute) { const k = st.blush ? 1 : 0.75; for (const s of [-1, 1]) { const gr = g.createRadialGradient(w / 2 + s * 132, 298, 2, w / 2 + s * 132, 298, 44 * k); gr.addColorStop(0, `rgba(255,120,140,${st.cute ? 0.55 : 0.32})`); gr.addColorStop(1, "rgba(255,120,140,0)"); g.fillStyle = gr; g.beginPath(); g.arc(w / 2 + s * 132, 298, 44 * k, 0, 7); g.fill(); } }
  if (st.sweat) { // blue sweat drop at the temple
    const x = w / 2 + 150, y = 150; g.fillStyle = "#7cc8ff"; g.strokeStyle = "#1c4a7a"; g.lineWidth = 6;
    g.beginPath(); g.moveTo(x, y - 40); g.quadraticCurveTo(x + 26, y + 4, x + 18, y + 18); g.arc(x, y + 14, 19, 0.2, Math.PI - 0.2); g.quadraticCurveTo(x - 26, y + 4, x, y - 40); g.fill(); g.stroke();
    g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x - 6, y + 8, 5, 9, -0.3, 0, 7); g.fill();
  }
}

export const HEAD_R = 0.37;
const hatParts = {
  top(headG, col) { const g = new THREE.Group(); const m = M.std(col, { roughness: 0.55 }); const crown = mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.44, 28), m); crown.position.y = 0.22; withOutline(crown, 0.01); g.add(crown); const brim = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 32), m); brim.scale.z = 0.9; g.add(brim); const band = mesh(new THREE.CylinderGeometry(0.212, 0.215, 0.07, 28), M.std(0x6a2a20)); band.position.y = 0.06; g.add(band); g.position.y = HEAD_R * 0.8; g.rotation.x = -0.08; headG.add(g); return g; },
  bowler(headG, col) { const g = new THREE.Group(); const m = M.std(col, { roughness: 0.55 }); const dome = mesh(new THREE.SphereGeometry(0.24, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), m); dome.scale.y = 0.9; withOutline(dome, 0.01); g.add(dome); const brim = mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.025, 32), m); brim.scale.z = 0.9; g.add(brim); g.position.y = HEAD_R * 0.8; g.rotation.x = -0.1; headG.add(g); return g; },
  cap(headG, col) { const g = new THREE.Group(); const m = M.std(col, { roughness: 0.8 }); const top = mesh(new THREE.SphereGeometry(HEAD_R * 1.04, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.42), m); top.scale.y = 0.85; withOutline(top, 0.008); g.add(top); const brim = mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 24, 1, false, -Math.PI / 2, Math.PI), m); brim.position.set(0, HEAD_R * 0.48, 0.2); brim.rotation.x = 0.12; brim.scale.z = 1.3; g.add(brim); g.rotation.x = -0.12; headG.add(g); return g; },
  bonnet(headG, col) { const g = new THREE.Group(); const m = M.std(col, { roughness: 0.8, side: THREE.DoubleSide }); const shell = mesh(new THREE.SphereGeometry(HEAD_R * 1.14, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), m); shell.rotation.x = -0.75; withOutline(shell, 0.008); g.add(shell); const rib = mesh(new THREE.TorusGeometry(0.07, 0.025, 8, 16), M.std(0xffffff)); rib.position.set(0.22, -0.28, 0.12); g.add(rib); headG.add(g); return g; },
  // funny hair for the cute style: a big curly quiff, spikes, an afro, a bald dome with side tufts
  quiff(headG, col) { const g = new THREE.Group(); const m = M.std(col, { roughness: 0.45 }); const top = mesh(new THREE.SphereGeometry(HEAD_R * 1.05, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.34), m); top.rotation.x = -0.25; g.add(top); withOutline(top, 0.006);
    for (const [x, y, z, r] of [[-0.06, 0.4, -0.04, 0.1], [0.0, 0.43, 0.08, 0.11], [0.06, 0.4, 0.2, 0.1], [0.1, 0.33, 0.29, 0.075]]) { const p = mesh(new THREE.SphereGeometry(r, 16, 12), m); p.position.set(x, y, z); p.scale.set(1.3, 0.75, 1); withOutline(p, 0.006); g.add(p); }
    headG.add(g); return g; },
  spiky(headG, col) { const g = new THREE.Group(); const m = M.std(col, { roughness: 0.45 }); const top = mesh(new THREE.SphereGeometry(HEAD_R * 1.04, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.32), m); top.rotation.x = -0.2; g.add(top);
    for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2, el = 0.5; const sp = mesh(new THREE.ConeGeometry(0.06, 0.2, 10), m); const dir = V(Math.sin(a) * Math.sin(el), Math.cos(el), Math.cos(a) * Math.sin(el)).normalize(); sp.position.copy(dir.clone().multiplyScalar(HEAD_R * 1.02)).add(V(0, 0.02, -0.02)); sp.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().add(V(0, 0.6, 0)).normalize()); withOutline(sp, 0.005); g.add(sp); }
    const sp = mesh(new THREE.ConeGeometry(0.07, 0.26, 10), m); sp.position.set(0, HEAD_R * 1.08, 0); withOutline(sp, 0.005); g.add(sp); headG.add(g); return g; },
  afro(headG, col) { const g = new THREE.Group(); const m = M.std(col, { roughness: 0.95 }); const r = mulberry(5);
    for (let k = 0; k < 22; k++) { const a = r() * Math.PI * 2, el = r() * 1.2; const b = mesh(new THREE.SphereGeometry(0.11 + r() * 0.04, 12, 10), m); b.position.set(Math.sin(a) * Math.sin(el) * HEAD_R * 1.05, HEAD_R * 0.55 + Math.cos(el) * HEAD_R * 0.55, Math.cos(a) * Math.sin(el) * HEAD_R * 0.9 - 0.06); if (b.position.z > HEAD_R * 0.55 && b.position.y < HEAD_R * 0.75) continue; g.add(b); }
    headG.add(g); return g; },
  tufts(headG, col) { const g = new THREE.Group(); const m = M.std(col, { roughness: 0.95 });
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const b = mesh(new THREE.SphereGeometry(0.075, 12, 10), m); b.position.set(s * HEAD_R * 0.95, 0.02 + k * 0.06, -0.06 + k * 0.03); b.scale.set(0.8, 0.7, 1); g.add(b); }
    const st = mesh(new THREE.TorusGeometry(0.04, 0.008, 6, 14, Math.PI * 1.5), M.std(col)); st.position.set(0, HEAD_R * 1.02, 0.02); st.rotation.y = Math.PI / 2; g.add(st); headG.add(g); return g; },
  hair(headG, col) { const g = new THREE.Group(); const m = M.std(col, { roughness: 0.6 }); const top = mesh(new THREE.SphereGeometry(HEAD_R * 1.04, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.36), m); top.rotation.x = -0.3; g.add(top); const sw = mesh(new THREE.SphereGeometry(0.13, 16, 10), m); sw.position.set(0.12, HEAD_R * 0.82, 0.16); sw.scale.set(1.6, 0.5, 0.9); sw.rotation.z = -0.3; g.add(sw); headG.add(g); return g; },
};
export function makeStick(opt) {
  const root = new THREE.Group();
  const shirt = M.std(opt.shirt, { roughness: 0.75 });
  const pelvis = new THREE.Group(); root.add(pelvis);
  const torso = new THREE.Group(); pelvis.add(torso);
  const body = mesh(new THREE.CapsuleGeometry(0.2, 0.36, 8, 16), shirt);
  body.position.y = 0.4; body.scale.set(1, 1, 0.85); withOutline(body, 0.022); torso.add(body);
  if (opt.belt) { const belt = mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.06, 24), M.std(opt.belt)); belt.position.y = 0.2; belt.scale.z = 0.85; torso.add(belt); }
  if (opt.straps) { for (const s of [-1, 1]) { const st = mesh(new THREE.BoxGeometry(0.05, 0.46, 0.02), M.std(opt.straps)); st.position.set(s * 0.09, 0.42, 0.172); torso.add(st); } }
  if (opt.vest) { const v = mesh(new THREE.CapsuleGeometry(0.205, 0.22, 8, 16), M.std(opt.vest)); v.position.y = 0.38; v.scale.set(1.01, 1, 0.87); torso.add(v); }
  if (opt.collar) { // white shirt V + bow tie or necktie
    const sh = mesh(new THREE.CircleGeometry(0.09, 3), M.std(0xffffff)); sh.position.set(0, 0.6, 0.172); sh.rotation.z = Math.PI / 2 + Math.PI / 6 - 0.52; sh.scale.set(1, 1.2, 1); torso.add(sh);
    if (opt.bowtie) { const bt = mesh(new THREE.SphereGeometry(0.04, 10, 8), M.std(opt.bowtie)); bt.scale.set(2.2, 1, 0.6); bt.position.set(0, 0.63, 0.18); torso.add(bt); }
    if (opt.tie) { const tie = mesh(new THREE.BoxGeometry(0.05, 0.26, 0.015), M.std(opt.tie)); tie.position.set(0, 0.5, 0.178); torso.add(tie); }
  }
  if (opt.buttons) { for (let i = 0; i < 3; i++) { const b = mesh(new THREE.SphereGeometry(0.014, 8, 6), M.std(opt.buttons)); b.position.set(0, 0.48 - i * 0.1, 0.176); torso.add(b); } }
  if (opt.tails) { const tl = mesh(new THREE.BoxGeometry(0.3, 0.34, 0.04), shirt); tl.position.set(0, 0.06, -0.15); tl.rotation.x = 0.12; withOutline(tl, 0.01); torso.add(tl); }
  if (opt.dress) { const d = mesh(new THREE.CylinderGeometry(0.2, 0.44, 0.72, 28, 1, true), M.std(opt.dress, { side: THREE.DoubleSide })); d.position.y = -0.17; withOutline(d, 0.012); torso.add(d); const hem = mesh(new THREE.TorusGeometry(0.44, 0.02, 6, 32), M.std(0xffffff)); hem.rotation.x = Math.PI / 2; hem.position.y = -0.52; torso.add(hem); }
  if (opt.apron) { const a = mesh(new THREE.BoxGeometry(0.3, 0.4, 0.02), M.std(opt.apron)); a.position.set(0, 0.25, 0.175); torso.add(a); }
  const headG = new THREE.Group(); headG.position.y = 0.8 + HEAD_R * 0.9; torso.add(headG);
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, emissive: 0xffffff, emissiveIntensity: 0.14 });
  const head = mesh(new THREE.SphereGeometry(HEAD_R, 48, 32), headMat); withOutline(head, 0.016); headG.add(head);
  const fc = document.createElement("canvas"); fc.width = fc.height = 512; const fg = fc.getContext("2d");
  const ftex = new THREE.CanvasTexture(fc); ftex.colorSpace = THREE.SRGBColorSpace; ftex.anisotropy = 4;
  const faceGeo = new THREE.SphereGeometry(HEAD_R * 1.004, 48, 32, Math.PI / 2 - FACE_W / 2, FACE_W, Math.PI / 2 - FACE_H / 2, FACE_H);
  const face = new THREE.Mesh(faceGeo, new THREE.MeshBasicMaterial({ map: ftex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  headG.add(face);
  if (opt.beard) { // chin-curtain beard: a dark band along the jaw below the mouth
    const bg = new THREE.SphereGeometry(HEAD_R * 1.035, 40, 16, Math.PI / 2 - 1.35, 2.7, Math.PI * 0.6, Math.PI * 0.36);
    const bd = mesh(bg, M.std(opt.beard, { roughness: 0.95 })); headG.add(bd);
  }
  let hat = null;
  if (opt.hat && hatParts[opt.hat]) hat = hatParts[opt.hat](headG, opt.hatColor ?? 0x1a1a1a);
  const limbGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
  const mk = (r) => { const m = mesh(limbGeo, M.black, true, false); m.userData.r = r; root.add(m); return m; };
  const limbs = { la: [mk(0.028), mk(0.026)], ra: [mk(0.028), mk(0.026)], ll: [mk(0.032), mk(0.03)], rl: [mk(0.032), mk(0.03)] };
  const jointGeo = new THREE.SphereGeometry(1, 10, 8);
  const hands = { l: mesh(jointGeo, M.black), r: mesh(jointGeo, M.black) }; hands.l.scale.setScalar(0.05); hands.r.scale.setScalar(0.05);
  const shoeM = opt.shoes ? M.std(opt.shoes, { roughness: 0.5 }) : M.black;
  const feet = { l: mesh(jointGeo, shoeM), r: mesh(jointGeo, shoeM) }; for (const f of [feet.l, feet.r]) f.scale.set(0.06, 0.04, 0.1);
  const elbows = [mesh(jointGeo, M.black), mesh(jointGeo, M.black), mesh(jointGeo, M.black), mesh(jointGeo, M.black)];
  elbows[0].scale.setScalar(0.027); elbows[1].scale.setScalar(0.027); elbows[2].scale.setScalar(0.031); elbows[3].scale.setScalar(0.031);
  root.add(hands.l, hands.r, feet.l, feet.r, ...elbows);
  const shL = new THREE.Object3D(), shR = new THREE.Object3D(); shL.position.set(-0.19, 0.64, 0); shR.position.set(0.19, 0.64, 0); torso.add(shL, shR);
  const hipL = new THREE.Object3D(), hipR = new THREE.Object3D(); hipL.position.set(-0.1, 0.06, 0); hipR.position.set(0.1, 0.06, 0); torso.add(hipL, hipR);
  const st = { fkey: "" };
  const ch = { root, pelvis, torso, headG, hands, hat, opt, st, face: { canvas: fc, ctx: fg, tex: ftex } };
  ch.setFace = (f, look = { x: 0, y: 0 }) => {
    const full = Object.assign({ eyes: "dot", brow: 0, mouth: "smile" }, opt.faceBase || {}, f);
    const key = JSON.stringify([full, look]);
    if (key !== st.fkey) { drawFace(fg, full, look); ftex.needsUpdate = true; st.fkey = key; }
  };
  const tmp = new THREE.Vector3();
  function seg(m, a, b) { const d = tmp.subVectors(b, a); const len = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(m.userData.r, len, m.userData.r); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }
  function ik(S, T, l1, l2, pole) {
    const dir = T.clone().sub(S); let d = dir.length(); dir.normalize();
    d = clamp(d, Math.abs(l1 - l2) + 0.01, (l1 + l2) * 0.999);
    const Tc = S.clone().addScaledVector(dir, d);
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d); const hgt = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const n = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (n.lengthSq() < 1e-6) n.set(0, 0, 1); n.normalize();
    return [S.clone().addScaledVector(dir, a).addScaledVector(n, hgt), Tc];
  }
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
    hands.l.position.copy(hl2); hands.r.position.copy(hr2); feet.l.position.copy(fl2).add(V(0, 0, 0.04)); feet.r.position.copy(fr2).add(V(0, 0, 0.04));
    elbows[0].position.copy(eL); elbows[1].position.copy(eR); elbows[2].position.copy(kL); elbows[3].position.copy(kR);
    ch.handL = hl2; ch.handR = hr2;
  };
  ch.place = (x, y, z, ry = 0) => { root.position.set(x, y, z); root.rotation.set(0, ry, 0); root.updateMatrixWorld(true); };
  // world position of a hand (after pose)
  ch.handWorld = (side = "r") => root.localToWorld((side === "r" ? ch.handR : ch.handL).clone());
  root.traverse((o) => { if (o.isMesh && !o.userData.isOutline && o.material !== M.black) o.castShadow = true; });
  if (opt.cute) { // chunkier limbs, mitten hands, round shoes, slightly bigger head
    for (const k of ["la", "ra", "ll", "rl"]) limbs[k].forEach((m) => (m.userData.r *= 1.35));
    hands.l.scale.setScalar(0.072); hands.r.scale.setScalar(0.072);
    for (const f of [feet.l, feet.r]) f.scale.set(0.085, 0.06, 0.125);
    elbows.forEach((e) => e.scale.multiplyScalar(1.35));
    headG.scale.setScalar(1.1); headMat.color.set(opt.skin ?? 0xfffaf4); headMat.emissive.set(opt.skin ?? 0xfffaf4); headMat.emissiveIntensity = 0.06;
    // like a ball: the middle stays white, the edges fade to a warm shade (not purple), lit side brighter
    headMat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <dithering_fragment>", `
      { float fr = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
        float edge = smoothstep(0.12, 0.95, fr);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * vec3(0.86, 0.6, 0.48), edge * 0.9); }
      #include <dithering_fragment>`); };
    body.scale.set(1.06, 0.92, 0.9);
    const skinM = M.std(opt.skin ?? 0xfffaf4, { roughness: 0.5, emissive: opt.skin ?? 0xfffaf4, emissiveIntensity: 0.12 });
    for (const s of [-1, 1]) { const e = mesh(new THREE.SphereGeometry(0.075, 14, 10), skinM); e.scale.set(0.45, 0.9, 0.7); e.position.set(s * HEAD_R * 0.98, -0.02, 0); withOutline(e, 0.008); headG.add(e); }
    if (opt.nose !== false) { const n = mesh(new THREE.SphereGeometry(0.045, 14, 10), M.std(opt.noseCol ?? 0xffa0a0, { roughness: 0.35, emissive: opt.noseCol ?? 0xff8080, emissiveIntensity: 0.15 })); n.position.set(0, -0.06, HEAD_R * 0.98); n.scale.set(1.1, 0.85, 0.8); headG.add(n); withOutline(n, 0.005); }
  }
  if (opt.scale) root.scale.setScalar(opt.scale);
  scene.add(root);
  return ch;
}
export function blinkAt(t, seed) { const p = 3.1 + seed * 0.7; const ph = (t + seed * 1.3) % p; return ph < 0.1; }
export function talking(t, a, b) { if (t < a || t > b) return null; return Math.floor((t - a) * 9) % 2 ? "talkA" : "talkB"; }

// ------------------------------------------------------------------ signs, glows, particles
export function signText(g, text, x, y, size, color = "#fff7e0", stroke = "#2b1606", font = "700", strokeK = 0.16) {
  g.font = `${font} ${size}px Fredoka`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  if (stroke) { g.lineWidth = size * strokeK; g.strokeStyle = stroke; g.strokeText(text, x, y); }
  g.fillStyle = color; g.fillText(text, x, y);
}
// flat board with a canvas face; draw(g, w, h, state)
export function makeBoard(w, h, draw, opts = {}) {
  const g = new THREE.Group();
  const px = 512 * (opts.res || 1);
  const tex = canvasTex(Math.round(px * w / h), px, (c, cw, chh) => draw(c, cw, chh, opts.state));
  if (opts.frame !== false) { const fm = opts.frameMat || new THREE.MeshStandardMaterial({ map: TEX.wood, color: opts.frameCol || 0x9a6a3a, roughness: 0.8 }); g.add(mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.06), fm)); }
  const faceM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: opts.glow ?? 0.2, transparent: !!opts.transparent, side: opts.transparent ? THREE.DoubleSide : THREE.FrontSide, depthWrite: !opts.transparent });
  const face = mesh(new THREE.PlaneGeometry(w, h), faceM, false, true); face.position.z = 0.032; g.add(face);
  g.userData.tex = tex; g.userData.draw = draw; g.userData.state = opts.state;
  if (opts.parent) opts.parent.add(g); else scene.add(g);
  return g;
}
export function redrawBoard(b, state) {
  if (b.userData.state === state) return;
  const t = b.userData.tex; const c = t.userData.ctx; c.clearRect(0, 0, t.userData.canvas.width, t.userData.canvas.height);
  b.userData.draw(c, t.userData.canvas.width, t.userData.canvas.height, state); t.needsUpdate = true; b.userData.state = state;
}
export function glowSprite(col, size, tex = TEX.glowWarm, parent = scene) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.scale.setScalar(size); parent.add(s); return s; }
export function makePuffs(n, tex, col, blending = THREE.NormalBlending) {
  const arr = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: col, transparent: true, depthWrite: false, blending })); s.visible = false; scene.add(s); arr.push({ s, a: rnd(), b: rnd(), c: rnd() }); } return arr;
}
export function burst(pool, t, t0, origin, o = {}) {
  const life = o.life || 0.8;
  for (const p of pool) {
    const u = (t - t0 - p.c * (o.stagger || 0)) / life;
    if (u < 0 || u > 1) { p.s.visible = false; continue; }
    const ang = p.a * Math.PI * 2, sp = (o.spread || 0.6) * (0.5 + p.b);
    p.s.visible = true;
    const gy = o.gravity ? -o.gravity * u * u : 0;
    p.s.position.set(origin.x + Math.cos(ang) * sp * Math.sqrt(u), origin.y + (o.rise || 0.4) * u * (o.riseJit ? 0.5 + p.b : 1) + gy, origin.z + Math.sin(ang) * sp * Math.sqrt(u) * (o.flatZ ?? 1));
    const sz = (o.size || 0.35) * (0.6 + u * (o.grow ?? 1.2)) * (0.7 + p.c * 0.6);
    p.s.scale.setScalar(sz); p.s.material.opacity = (o.op || 0.7) * (1 - u) * Math.min(1, u * 8);
  }
}
export const hidePool = (pool) => pool.forEach((p) => (p.s.visible = false));

// ------------------------------------------------------------------ poses + walking
export const angLerp = (a, b, u) => { const d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * u; };
export const fwd = (ry) => V(Math.sin(ry), 0, Math.cos(ry));
export function blendPose(a, b, u) {
  const o = {}; const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
  for (const k of keys) {
    const x = a[k], y = b[k];
    if (x === undefined) o[k] = y; else if (y === undefined) o[k] = x;
    else if (Array.isArray(x)) o[k] = x.map((v, i) => lerp(v, y[i], u)); else if (typeof x === "number") o[k] = lerp(x, y, u); else o[k] = u < 0.5 ? x : y;
  }
  return o;
}
export const STAND = { hipY: 0.78, lh: [-0.3, 0.98, 0.04], rh: [0.3, 0.98, 0.04], lf: [-0.13, 0.04, 0.03], rf: [0.13, 0.04, 0.03], lean: 0, nod: 0, tilt: 0, turn: 0, twist: 0, side: 0, lpole: [-0.6, -0.2, -0.8], rpole: [0.6, -0.2, -0.8], kpoleL: [0, 0, 1], kpoleR: [0, 0, 1] };
export const P = (o) => Object.assign({}, STAND, o);
export function walkPose(phase, amp = 1) {
  const s = Math.sin(phase), c = Math.cos(phase);
  return P({ hipY: 0.77 - Math.abs(c) * 0.025 * amp, lf: [-0.12, 0.04 + Math.max(0, -c) * 0.1 * amp, 0.03 + s * 0.24 * amp], rf: [0.12, 0.04 + Math.max(0, c) * 0.1 * amp, 0.03 - s * 0.24 * amp], lh: [-0.3, 0.98, 0.04 - s * 0.18 * amp], rh: [0.3, 0.98, 0.04 + s * 0.18 * amp], lean: 0.06 * amp });
}
export function walkPath(pts, t0, t1, t, ry0, ry1, stride = 0.95) {
  const segs = []; let L = 0;
  for (let i = 0; i < pts.length - 1; i++) { const l = pts[i].distanceTo(pts[i + 1]); segs.push(l); L += l; }
  const u = clamp((t - t0) / (t1 - t0)); const e = lerp(u, easeIO(u), 0.6); let d = e * L;
  let i = 0; while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++; }
  const a = pts[i], b = pts[i + 1]; const pos = vl(a, b, segs[i] ? d / segs[i] : 0);
  const dir = Math.atan2(b.x - a.x, b.z - a.z);
  let ry = angLerp(ry0, dir, sstep(0, 0.12, u)); ry = angLerp(ry, ry1, sstep(0.88, 1, u));
  const moving = Math.min(1, u * 8, (1 - u) * 8);
  return { pos, ry, pose: walkPose((e * L / stride) * Math.PI, moving), moving };
}
export function applyPose(ch, pos, ry, pose) { ch.root.position.copy(pos); ch.root.rotation.set(0, ry, 0); ch.root.updateMatrixWorld(true); ch.pose(pose); }
// attach a prop to a character's hand (world space); dir = extra local rotation
export function holdProp(ch, prop, side = "r", rot = [0, 0, 0]) {
  const p = ch.handWorld(side); prop.position.copy(p); prop.quaternion.copy(ch.root.getWorldQuaternion(new THREE.Quaternion()));
  prop.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot))); prop.visible = true;
}

// ------------------------------------------------------------------ camera
// frame a subject: ground centre c, half-width kept in frame, azimuth/elevation (deg), topY placed at topFrac from the top
export function cf(c, halfW, az, el, fov = 50, topY = 2.6, topFrac = 0.2) {
  const vf = (fov * Math.PI) / 360; const hf = Math.atan(Math.tan(vf) * W / H);
  const dist = halfW / Math.tan(hf); const halfH = dist * Math.tan(vf);
  const lookY = topY - (0.5 - topFrac) * 2 * halfH;
  const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180;
  const look = V(c.x, lookY, c.z);
  const pos = look.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(dist));
  return { pos, look, fov };
}
export const cam = (pos, look, fov = 50) => ({ pos, look, fov });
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
// smooth camera through keyframes [{t, c:{pos, look, fov}}]
export function makeRig(keys) {
  keys = keys.slice().sort((a, b) => a.t - b.t);
  const pc = new THREE.CatmullRomCurve3(keys.map((k) => k.c.pos), false, "centripetal");
  const lc = new THREE.CatmullRomCurve3(keys.map((k) => k.c.look), false, "centripetal");
  const idx = monotone(keys.map((k) => k.t), keys.map((_, i) => i));
  const n = keys.length - 1;
  return (t) => { const f = idx(t); const s = clamp(f / n); const i = Math.min(n - 1, Math.floor(f)); const fov = lerp(keys[i].c.fov, keys[i + 1].c.fov, easeIO(f - i)); return { pos: pc.getPoint(s), look: lc.getPoint(s), fov }; };
}
const SHAKES = TL.cues.filter((c) => c.shake > 0);
export function shakeAt(t) {
  let x = 0, y = 0, r = 0;
  for (const c of SHAKES) { const d = t - c.t; if (d < 0 || d > 0.5) continue; const a = c.shake * Math.exp(-d * 10); x += a * 0.06 * Math.sin(d * 95); y += a * 0.05 * Math.sin(d * 77 + 1.3); r += a * 0.01 * Math.sin(d * 63 + 0.4); }
  return { x, y, r };
}

// ------------------------------------------------------------------ captions (reference style)
// 1-3 words at a time, as spoken (case + punctuation kept), bold rounded white with a thick black
// outline, centred at ~64% height; accent colour only on key words.
// landscape (long-form): a lower-third line at ~84% height so captions never sit on faces
const CAP_Y = Math.round(H * (TL.caption_y || (LANDSCAPE ? 0.845 : 0.64)));
const CAP_SIZE = LANDSCAPE ? 84 : 112, CAP_MAXW = TL.caption_maxw || (LANDSCAPE ? 0.62 : 0.84), CAP_MIN = LANDSCAPE ? 52 : 64;
const chunks = [];
{
  const ws = TL.words;
  for (let i = 0; i < ws.length; i++) {
    const grp = [ws[i]];
    while (grp.length < 3) {
      const last = grp[grp.length - 1], nx = ws[i + grp.length];
      if (!nx || nx.line !== last.line || /[.,?!…;:]["”]?$/.test(last.text)) break;
      const txt = grp.map((w) => w.text).join(" ") + " " + nx.text;
      const span = nx.end - grp[0].start;
      if (txt.length > 13 || span > 0.55 || last.accent || nx.accent) break;
      grp.push(nx);
    }
    chunks.push({ words: grp, start: grp[0].start });
    i += grp.length - 1;
  }
  chunks.forEach((c, i) => { c.end = chunks[i + 1] ? Math.min(chunks[i + 1].start, c.words[c.words.length - 1].end + 0.6) : DUR + 1; });
}
const capClean = (s) => s.replace(/["“”]/g, "").replace(/\?!/, "?!");
export function drawCaption(t) {
  const c = chunks.find((c) => t >= c.start - 0.05 && t < c.end - 0.05);
  if (!c) return;
  const k = popIn(t, c.start - 0.05, 0.12);
  let size = CAP_SIZE; octx.font = `700 ${size}px Fredoka`;
  const parts = c.words.map((w) => ({ txt: capClean(w.text), acc: w.accent, w }));
  const full = parts.map((p) => p.txt).join(" ");
  while (octx.measureText(full).width > W * CAP_MAXW && size > CAP_MIN) { size -= 4; octx.font = `700 ${size}px Fredoka`; }
  const SPK = TL.caption_active ? 1.4 : 1;
  const total = octx.measureText(full).width + (parts.length - 1) * (SPK - 1) * octx.measureText(" ").width;
  const yo = (TL.caption_y_lines || []).find(([a, b]) => c.words[0].line >= a && c.words[0].line <= b);
  octx.save(); octx.translate(W / 2, yo ? Math.round(H * yo[2]) : CAP_Y); octx.scale(0.86 + 0.14 * k, 0.86 + 0.14 * k);
  let x = -total / 2;
  octx.textBaseline = "middle"; octx.textAlign = "left"; octx.lineJoin = "round";
  for (const p of parts) {
    const wpx = octx.measureText(p.txt).width;
    // active-word pop (opt-in): the word being spoken grows, lifts and turns yellow
    const on = TL.caption_active && c.words.length > 1 && t >= p.w.start - 0.03 && t < p.w.end + 0.05;
    const ws = TL.caption_active ? (on ? 1 + 0.12 * popIn(t, p.w.start - 0.03, 0.1) : 0.96) : 1;
    octx.save(); octx.translate(x + wpx / 2, on ? -size * 0.05 : 0); octx.scale(ws, ws); const xx = -wpx / 2;
    octx.save(); octx.shadowColor = "rgba(0,0,0,0.5)"; octx.shadowBlur = 14; octx.shadowOffsetY = 6;
    octx.lineWidth = size * 0.22; octx.strokeStyle = "#111"; octx.strokeText(p.txt, xx, 0); octx.restore();
    octx.lineWidth = size * 0.22; octx.strokeStyle = "#111"; octx.strokeText(p.txt, xx, 0);
    octx.fillStyle = on || p.acc ? "#ffd23f" : "#ffffff"; octx.fillText(p.txt, xx, 0); octx.restore();
    x += wpx + SPK * octx.measureText(" ").width;
  }
  octx.restore();
}

// ------------------------------------------------------------------ frame loop with dissolves
// segments: [{ t0, t1, show: [groups], setup(t) -> { pos, look, fov, mood, center, shadow } }]
// Neighbouring segments may overlap: the overlap becomes a dissolve (both rendered, blended).
const tmpCanvas = document.createElement("canvas"); tmpCanvas.width = W; tmpCanvas.height = H; const tctx = tmpCanvas.getContext("2d");
export function installFrames({ segments, allSets, flash, warm = [], sat = 0.96, post }) {
  function renderSeg(sg, t) {
    for (const g of allSets) g.visible = sg.show.includes(g);
    const c = sg.setup(t);
    // every shot breathes: a slow push-in over the shot plus a light handheld drift
    const si = segments.indexOf(sg), span = Math.max(0.3, Math.min(sg.t1, DUR) - sg.t0);
    const u = clamp((t - sg.t0) / span), push = sg.push ?? 0.05, hand = sg.hand ?? 1;
    camera.fov = c.fov * (1 - push * easeIO(u)); camera.updateProjectionMatrix();
    camera.position.copy(c.pos); camera.up.set(0, 1, 0); camera.lookAt(c.look);
    if (c.roll) camera.rotateZ(c.roll);
    if (hand) {
      const d = Math.min(1, c.pos.distanceTo(c.look) / 4) * hand, ph = si * 1.7;
      camera.translateX(d * 0.018 * Math.sin(t * 0.9 + ph) + d * 0.006 * Math.sin(t * 2.3 + ph * 2));
      camera.translateY(d * 0.014 * Math.sin(t * 1.15 + ph + 1) + d * 0.005 * Math.sin(t * 2.9 + ph));
      camera.rotateZ(0.004 * hand * Math.sin(t * 0.7 + ph));
    }
    const sh = shakeAt(t); camera.translateX(sh.x); camera.translateY(sh.y); camera.rotateZ(sh.r);
    applyMood(c.mood, c.center || V(c.look.x, 0, c.look.z));
    setShadowBox(c.shadow || 14);
    sky.position.copy(camera.position);
    if (composer) { bokeh.uniforms.focus.value = c.focus ?? camera.position.distanceTo(c.look); bokeh.uniforms.aperture.value = c.aperture ?? 0.004; composer.render(); }
    else renderer.render(scene, camera);
    return c;
  }
  function renderAt(t) {
    const act = segments.filter((s) => t >= s.t0 && t < s.t1);
    if (!act.length) act.push(t < segments[0].t0 ? segments[0] : segments[segments.length - 1]);
    octx.globalAlpha = 1; octx.filter = `saturate(${sat})`;
    renderSeg(act[0], t); octx.drawImage(renderer.domElement, 0, 0);
    if (act.length > 1) {
      const b = act[1]; const u = sstep(b.t0, act[0].t1, t);
      renderSeg(b, t); tctx.clearRect(0, 0, W, H); tctx.drawImage(renderer.domElement, 0, 0);
      octx.globalAlpha = u; octx.drawImage(tmpCanvas, 0, 0); octx.globalAlpha = 1;
      if (flash) { const fl = Math.sin(Math.PI * u) * (b.flash ?? 0); if (fl > 0) { octx.filter = "none"; octx.fillStyle = `rgba(255,244,220,${fl})`; octx.fillRect(0, 0, W, H); } }
    }
    octx.filter = "none";
    if (post) post(t);
    drawCaption(t);
  }
  window.TOTAL_FRAMES = Math.round(DUR * FPS);
  window.renderFrame = (f, fmt = "jpeg") => { renderAt(f / FPS); return out.toDataURL(fmt === "png" ? "image/png" : "image/jpeg", 0.94); };
  window.renderTime = (t) => { renderAt(t); return out.toDataURL("image/png"); };
  window.SHOT_TIMES = TL.lines.map((l) => [l.start, l.end]);
  for (const t of (REAL ? warm.filter((_, i) => i % 6 === 0) : warm)) renderAt(t);
  window.READY = true;
}
