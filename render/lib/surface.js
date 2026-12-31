// Surface + lighting upgrades a scene can opt into:
//  procedural noise (tileable fbm), bump maps, roughness variation, grime, softbox key lights (RectAreaLight),
//  instance scattering (InstancedMesh props with random transforms/colours) and refractive water (transmission).
import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import { mulberry } from "./core.js";
RectAreaLightUniformsLib.init();

// ------------------------------------------------------------------ procedural noise
// tileable value-noise fbm on a w x h grid, values 0..1 (period = `scale` cells on the first octave)
export function fbm(w, h, { seed = 1, oct = 5, scale = 4, gain = 0.5 } = {}) {
  const out = new Float32Array(w * h); let amp = 1, norm = 0;
  for (let o = 0; o < oct; o++) {
    const p = scale << o, rn = mulberry(seed * 977 + o * 131), g = new Float32Array(p * p);
    for (let i = 0; i < p * p; i++) g[i] = rn();
    for (let y = 0; y < h; y++) {
      const fy = (y / h) * p, y0 = Math.floor(fy), ty = fy - y0, sy = ty * ty * (3 - 2 * ty), r0 = (y0 % p) * p, r1 = ((y0 + 1) % p) * p;
      for (let x = 0; x < w; x++) {
        const fx = (x / w) * p, x0 = Math.floor(fx), tx = fx - x0, sx = tx * tx * (3 - 2 * tx), c0 = x0 % p, c1 = (x0 + 1) % p;
        const a = g[r0 + c0] + (g[r0 + c1] - g[r0 + c0]) * sx, b = g[r1 + c0] + (g[r1 + c1] - g[r1 + c0]) * sx;
        out[y * w + x] += amp * (a + (b - a) * sy);
      }
    }
    norm += amp; amp *= gain;
  }
  for (let i = 0; i < out.length; i++) out[i] /= norm;
  return out;
}
// a linear (non-colour) texture from a per-pixel function f(x, y, i) -> 0..1 grey
export function dataTex(w, h, f, repeat, srgb = false) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"), img = g.createImageData(w, h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const v = Math.max(0, Math.min(255, Math.round(f(x, y, i) * 255))); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; if (repeat) t.repeat.copy(repeat);
  return t;
}
// darken a colour canvas texture with fbm grime (dirt in the low spots, scuffs), in place
export function grime(tex, { amt = 0.22, seed = 3, scale = 3 } = {}) {
  const c = tex.userData.canvas || tex.image, g = c.getContext("2d"), w = c.width, h = c.height, n = fbm(w, h, { seed, scale, oct: 5 });
  const img = g.getImageData(0, 0, w, h);
  for (let i = 0; i < w * h; i++) { const k = 1 - amt * Math.max(0, n[i] - 0.42) * 2.2; img.data[i * 4] *= k; img.data[i * 4 + 1] *= k; img.data[i * 4 + 2] *= k * 0.97; }
  g.putImageData(img, 0, 0); tex.needsUpdate = true; return tex;
}
// bump + roughness pair for a material whose colour map uses `repeat`.
// height(x, y) -> 0..1 base relief (e.g. recessed grout = 0); noise adds micro relief; rough = [min, max] driven by another fbm
export function surface(mat, { w = 256, h = 256, height = () => 1, noise = 0.25, rough = [0.4, 0.8], bump = 1.5, seed = 7, scale = 4, gloss = null } = {}) {
  const rep = mat.map ? mat.map.repeat : new THREE.Vector2(1, 1);
  const n1 = fbm(w, h, { seed, scale: scale * 2, oct: 4 }), n2 = fbm(w, h, { seed: seed + 50, scale, oct: 5 });
  mat.bumpMap = dataTex(w, h, (x, y, i) => height(x, y) * (1 - noise) + noise * n1[i], rep);
  mat.bumpScale = bump;
  // roughness variation: smooth wet/polished patches where n2 is high, rougher worn areas elsewhere
  mat.roughnessMap = dataTex(w, h, (x, y, i) => { let v = rough[1] - (rough[1] - rough[0]) * Math.min(1, Math.max(0, (n2[i] - 0.35) * 2.2)); if (gloss) v = Math.min(v, gloss(x, y, i)); return v; }, rep);
  mat.roughness = 1; mat.needsUpdate = true;
  return mat;
}

// ------------------------------------------------------------------ softbox key light
// a rectangular area light aimed at `target` (soft wrap-around key, soft speculars on glossy floors and chrome)
export function softbox(parent, pos, target, { w = 3, h = 2, color = 0xfff2e0, intensity = 4 } = {}) {
  const l = new THREE.RectAreaLight(color, intensity, w, h); l.position.copy(pos); l.lookAt(target); parent.add(l); return l;
}

// ------------------------------------------------------------------ instance scattering
// n copies of geo with one material; place(i, rn, obj, col) sets obj's transform (and col, if given) per instance
export function scatter(parent, geo, mat, n, place, { seed = 1, shadow = false, colors = false } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, n), o = new THREE.Object3D(), col = new THREE.Color(1, 1, 1), rn = mulberry(seed);
  im.castShadow = shadow; im.receiveShadow = true;
  for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); place(i, rn, o, col); o.updateMatrix(); im.setMatrixAt(i, o.matrix); if (colors) im.setColorAt(i, col); }
  im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  parent.add(im); return im;
}

// ------------------------------------------------------------------ refractive water
// animated ripple normal map (tileable): rings + fbm, as a tangent-space normal map
export function rippleNormal(size = 256, seed = 5) {
  const n = fbm(size, size, { seed, scale: 3, oct: 4 }), hgt = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = y * size + x; hgt[i] = n[i] * 0.8 + 0.2 * Math.sin((x / size) * Math.PI * 12 + n[i] * 6) * Math.sin((y / size) * Math.PI * 10 + n[i] * 5); }
  const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d"), img = g.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, dx = hgt[y * size + ((x + 1) % size)] - hgt[y * size + ((x - 1 + size) % size)], dy = hgt[((y + 1) % size) * size + x] - hgt[((y - 1 + size) % size) * size + x];
    const nx = -dx * 6, ny = -dy * 6, nz = 1, l = Math.hypot(nx, ny, nz);
    img.data[i * 4] = (nx / l * 0.5 + 0.5) * 255; img.data[i * 4 + 1] = (ny / l * 0.5 + 0.5) * 255; img.data[i * 4 + 2] = (nz / l * 0.5 + 0.5) * 255; img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// physically refracting water (transmission + IOR 1.33): the floor underneath bends through the ripples
// a bright sky dome for water reflections (blue overhead, warm horizon, soft sun), as an equirect env map
let SKY = null;
export function skyEnv() {
  if (SKY) return SKY;
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#2f7fe0"); gr.addColorStop(0.42, "#9fd0ff"); gr.addColorStop(0.5, "#fff1d8"); gr.addColorStop(0.58, "#c8a27a"); gr.addColorStop(1, "#6a5040");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  for (let k = 0; k < 14; k++) { g.fillStyle = "rgba(255,255,255,0.55)"; g.beginPath(); g.ellipse((k * 97) % 512, 40 + (k * 37) % 60, 40 + (k % 3) * 20, 12, 0, 0, 7); g.fill(); }
  const sun = g.createRadialGradient(380, 70, 0, 380, 70, 50); sun.addColorStop(0, "rgba(255,255,240,1)"); sun.addColorStop(1, "rgba(255,255,240,0)"); g.fillStyle = sun; g.fillRect(300, 0, 160, 150);
  SKY = new THREE.CanvasTexture(c); SKY.mapping = THREE.EquirectangularReflectionMapping; SKY.colorSpace = THREE.SRGBColorSpace; return SKY;
}
export function waterMaterial({ tint = 0xeaf6ff, ripples = rippleNormal(), strength = 0.6, repeat = 2, env = true } = {}) {
  ripples.repeat.set(repeat, repeat);
  return new THREE.MeshPhysicalMaterial({ color: tint, metalness: 0, roughness: 0.02, transmission: 1, ior: 1.333, thickness: 0.18, attenuationColor: new THREE.Color(0xb8e0ff), attenuationDistance: 1.6,
    normalMap: ripples, normalScale: new THREE.Vector2(strength, strength), clearcoat: 1, clearcoatRoughness: 0.01, specularIntensity: 1,
    envMap: env ? skyEnv() : null, envMapIntensity: 1.6 });
}
// an irregular puddle lying on the floor (y = lift); returns the mesh, whose material.normalMap.offset can be animated
export function puddle(parent, pos, r = 0.8, { seed = 2, lift = 0.006, mat = waterMaterial() } = {}) {
  const rn = mulberry(seed), s = new THREE.Shape(), N = 28, ph = [rn() * 6, rn() * 6, rn() * 6];
  for (let k = 0; k <= N; k++) { const a = (k / N) * Math.PI * 2, rr = r * (1 + 0.18 * Math.sin(a * 2 + ph[0]) + 0.1 * Math.sin(a * 3 + ph[1]) + 0.06 * Math.sin(a * 5 + ph[2]));
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr * 0.75; k ? s.lineTo(x, y) : s.moveTo(x, y); }
  const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 24), mat); m.rotation.x = -Math.PI / 2; m.position.copy(pos); m.position.y += lift; m.receiveShadow = true;
  parent.add(m); return m;
}

// ------------------------------------------------------------------ reflective + refractive puddles (three's Water2)
// real planar reflection (the storefront, sky, people) mixed with real refraction of the ground below, through two scrolling
// ripple normal maps. Water2 normally advances its flow on a wall clock; here it is driven by video time (setWaterTime).
import { Water } from "three/addons/objects/Water2.js";
let WT = 0;
export const setWaterTime = (t) => { WT = t; };
export function waterPuddle(parent, pos, r = 0.8, { seed = 2, lift = 0.008, color = 0xe6f2ff, reflectivity = 0.32, scale = 3 } = {}) {
  const rn = mulberry(seed), s = new THREE.Shape(), N = 28, ph = [rn() * 6, rn() * 6, rn() * 6];
  for (let k = 0; k <= N; k++) { const a = (k / N) * Math.PI * 2, rr = r * (1 + 0.18 * Math.sin(a * 2 + ph[0]) + 0.1 * Math.sin(a * 3 + ph[1]) + 0.06 * Math.sin(a * 5 + ph[2]));
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr * 0.75; k ? s.lineTo(x, y) : s.moveTo(x, y); }
  const geo = new THREE.ShapeGeometry(s, 24); geo.computeBoundingBox();
  // Water2 samples its normal maps with the mesh uvs: remap the shape's xy to 0..1
  const bb = geo.boundingBox, uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (geo.attributes.position.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (geo.attributes.position.getY(i) - bb.min.y) / (bb.max.y - bb.min.y));
  const w = new Water(geo, { color, scale, reflectivity, flowDirection: new THREE.Vector2(1, 0.35), flowSpeed: 0.03, textureWidth: 512, textureHeight: 512,
    normalMap0: rippleNormal(256, seed), normalMap1: rippleNormal(256, seed + 1) });
  w.rotation.x = -Math.PI / 2; w.position.copy(pos); w.position.y += lift;
  const ob = w.onBeforeRender;
  w.onBeforeRender = function (renderer, scene, camera) {
    ob.call(this, renderer, scene, camera);
    const c = w.material.uniforms.config.value, cycle = 0.15, half = cycle / 2; c.x = (WT * 0.03 + seed * 0.01) % cycle; c.y = (c.x + half) % cycle;
  };
  parent.add(w); return w;
}

// ------------------------------------------------------------------ Poly Haven (CC0) + Blender assets
// fetch first with: python3 scripts/polyhaven.py tex <id> | hdri <id> ; models from: python3 scripts/blender_prop.py
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
const TL_ = new THREE.TextureLoader();
const loadTex = (url, srgb, rep) => new Promise((ok) => TL_.load(url, (t) => {
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(rep[0], rep[1]); ok(t); }, undefined, () => ok(null)));
// a full PBR set (colour, OpenGL normal, roughness, AO) as a MeshStandardMaterial; missing maps are skipped
export async function polyTex(id, rep = [1, 1], { normal = 1, tint = 0xffffff, ...opts } = {}) {
  const b = `/assets/polyhaven/${id}/`, [map, nor, rough, ao] = await Promise.all([loadTex(b + "diff.jpg", true, rep), loadTex(b + "nor_gl.jpg", false, rep), loadTex(b + "rough.jpg", false, rep), loadTex(b + "ao.jpg", false, rep)]);
  return new THREE.MeshStandardMaterial({ color: tint, map, normalMap: nor, normalScale: new THREE.Vector2(normal, normal), roughnessMap: rough, roughness: rough ? 1 : 0.8, aoMap: ao, aoMapIntensity: 0.8, ...opts });
}
// an HDRI as scene environment (image-based lighting + reflections); optional visible sky background
export async function polyHdri(scene, renderer, id, { intensity = 0.4, background = false } = {}) {
  const hdr = await new RGBELoader().loadAsync(`/assets/polyhaven/${id}.hdr`); hdr.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(hdr).texture; pm.dispose();
  scene.environment = env; scene.environmentIntensity = intensity; if (background) { scene.background = hdr; scene.backgroundIntensity = 1; }
  return env;
}
// a GLB model exported from Blender (scripts/blender_prop.py), with shadows on every mesh
export async function glbModel(name) {
  const g = await new GLTFLoader().loadAsync(`/assets/models/${name}.glb`);
  g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  return g;
}
// a rectangular reflective + refractive water surface (rivers, lakes): w along x, d along z, lying at pos
export function waterPlane(parent, pos, w, d, { seed = 9, color = 0xcfeaff, reflectivity = 0.35, scale = 6, flow = [1, 0.15], speed = 0.05, res = 512 } = {}) {
  const geo = new THREE.PlaneGeometry(w, d);
  const wm = new Water(geo, { color, scale, reflectivity, flowDirection: new THREE.Vector2(...flow), flowSpeed: speed, textureWidth: res, textureHeight: res,
    normalMap0: rippleNormal(256, seed), normalMap1: rippleNormal(256, seed + 1) });
  wm.rotation.x = -Math.PI / 2; wm.position.copy(pos);
  const ob = wm.onBeforeRender;
  wm.onBeforeRender = function (renderer, scene, camera) {
    ob.call(this, renderer, scene, camera);
    const c = wm.material.uniforms.config.value, cycle = 0.15, half = cycle / 2; c.x = (WT * speed + seed * 0.01) % cycle; c.y = (c.x + half) % cycle;
  };
  parent.add(wm); return wm;
}
