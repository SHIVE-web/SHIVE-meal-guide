// "Why Trampolines Exist" Short.
// Places: a 1930s circus tent (trapeze, safety net, stands with young George), the tent outside at dusk in Iowa,
// George's garage + driveway (the first trampoline), a park (the kangaroo stunt, photographers, orders) and a
// year-2000 arena. Cold open: George and the kangaroo bouncing; the ending lands an acrobat in the circus net and loops.
import {
  THREE, RoundedBoxGeometry, W, H, TL, DUR, clamp, lerp, sstep, easeIO, easeOut, easeIn, V, vl, mulberry, popIn, wt, LS, LE,
  scene, canvasTex, speckle, TEX, M, withOutline, mesh, box, cyl, MOODS,
  makeStick, blinkAt, talking, signText, makeBoard, redrawBoard, glowSprite, makePuffs, burst, hidePool,
  P, walkPose, cam, makeRig, installFrames,
} from "../lib/core.js";

const rnd2 = mulberry(2031);
const RR = (a, b) => a + (b - a) * rnd2();
const PI = Math.PI;

// ================================================================== moods
Object.assign(MOODS, {
  tent: { top: 0x1a0e20, bot: 0x3a1a2a, sun: 0xfff0d0, sunI: 2.3, sunDir: [3, 14, 6], hemiS: 0xffd0b0, hemiG: 0x3a2020, hemiI: 0.85, fog: 0x1a0e18, fogN: 30, fogF: 80, exp: 1.12, sunSky: [0, 1, 0], stars: 0 },
  iowa: { top: 0x2a3a7a, bot: 0xff9a5c, sun: 0xffb070, sunI: 1.9, sunDir: [-10, 7, 8], hemiS: 0xb8c0f0, hemiG: 0x5a4030, hemiI: 0.95, fog: 0xd89a78, fogN: 40, fogF: 180, exp: 1.1, sunSky: [-0.6, 0.1, -1], stars: 0.15 },
  garage: { top: 0x5ea8e6, bot: 0xffe2b8, sun: 0xffe6bc, sunI: 2.6, sunDir: [-7, 12, 10], hemiS: 0xcde6ff, hemiG: 0x7a6440, hemiI: 1.05, fog: 0xf0dcb8, fogN: 30, fogF: 130, exp: 1.0, sunSky: [-0.5, 0.3, -1], stars: 0 },
  park: { top: 0x4a9ae6, bot: 0xe6f2ff, sun: 0xfff4dc, sunI: 2.7, sunDir: [6, 12, 9], hemiS: 0xd8ecff, hemiG: 0x5a7a3a, hemiI: 1.05, fog: 0xd8e8f0, fogN: 40, fogF: 160, exp: 1.0, sunSky: [0.4, 0.5, -1], stars: 0 },
  parkGold: { top: 0x5a8ad6, bot: 0xffc88a, sun: 0xffc890, sunI: 2.4, sunDir: [-9, 6, 9], hemiS: 0xffe0c0, hemiG: 0x6a5a3a, hemiI: 1.0, fog: 0xf0c8a0, fogN: 40, fogF: 160, exp: 1.04, sunSky: [-0.6, 0.15, -1], stars: 0 },
  arena: { top: 0x0a1430, bot: 0x1a2a5a, sun: 0xf0f4ff, sunI: 2.5, sunDir: [3, 14, 6], hemiS: 0xc0d0ff, hemiG: 0x1a2040, hemiI: 0.95, fog: 0x0e1838, fogN: 30, fogF: 90, exp: 1.06, sunSky: [0, 1, 0], stars: 0 },
});

// ================================================================== textures + materials
const T = {};
T.stripe = canvasTex(256, 64, (g, w, h) => { for (let x = 0; x < w; x += 32) { g.fillStyle = (x / 32) % 2 ? "#f2e6cc" : "#c8302a"; g.fillRect(x, 0, 32, h); } }, [36, 1]);
T.stripeOut = canvasTex(256, 64, (g, w, h) => { for (let x = 0; x < w; x += 32) { g.fillStyle = (x / 32) % 2 ? "#f4ead2" : "#d23a2e"; g.fillRect(x, 0, 32, h); } }, [12, 1]);
T.sawdust = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#b8946a"; g.fillRect(0, 0, w, h); speckle(g, w, h, 900, ["#a07a52", "#c8a67a", "#8a6a48"], 2, 9, 0.45); }, [8, 8]);
T.net = canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = "#fffaf0"; g.lineWidth = 14; for (let x = 0; x <= w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(w, x); g.stroke(); } }, [10, 4.4]);
T.grass = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#5a9a3e"; g.fillRect(0, 0, w, h); speckle(g, w, h, 1400, ["#4a8a32", "#6aaa4a", "#3e7a2c", "#78b452"], 2, 8, 0.5); }, [20, 20]);
T.concrete = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#b8b2a6"; g.fillRect(0, 0, w, h); speckle(g, w, h, 600, ["#a8a296", "#c8c2b6", "#9a948a"], 2, 10, 0.4); g.fillStyle = "rgba(60,60,60,0.35)"; g.fillRect(0, h / 2 - 2, w, 4); }, [2, 4]);
T.siding = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#ece6d6"; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { g.fillStyle = "rgba(90,80,60,0.35)"; g.fillRect(0, y + 28, w, 4); } }, [3, 3]);
T.canvas = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#e2d6b4"; g.fillRect(0, 0, w, h); for (let k = 0; k < w; k += 6) { g.fillStyle = "rgba(120,100,60,0.12)"; g.fillRect(k, 0, 2, h); g.fillRect(0, k, w, 2); } }, [3, 2]);
T.webbing = canvasTex(256, 256, (g, w, h) => { g.fillStyle = "#26262e"; g.fillRect(0, 0, w, h); for (let k = 0; k < w; k += 8) { g.fillStyle = "rgba(255,255,255,0.06)"; g.fillRect(k, 0, 3, h); g.fillRect(0, k, w, 3); } }, [4, 2]);
T.corn = canvasTex(256, 64, (g, w, h) => { g.fillStyle = "#6a8a2e"; g.fillRect(0, 0, w, h); speckle(g, w, h, 300, ["#8aa63a", "#c8b448", "#4a6a24"], 2, 6, 0.6); }, [10, 1]);
T.arenaFloor = canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#1e4aa8"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 6; g.strokeRect(40, 40, w - 80, h - 80); }, [1, 1]);

const MAT = {
  wood: new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0xb08050, roughness: 0.75 }),
  darkWood: new THREE.MeshStandardMaterial({ map: TEX.wood, color: 0x6a4428, roughness: 0.75 }),
  iron: M.std(0x5a5a60, { roughness: 0.5, metalness: 0.5 }),
  rust: M.std(0x7a4a32, { roughness: 0.8, metalness: 0.2 }),
  steel: M.std(0xc8ccd4, { roughness: 0.3, metalness: 0.7 }),
  rubber: M.std(0x1c1c20, { roughness: 0.85 }),
  rope: M.std(0xc8aa78, { roughness: 0.9 }),
  canvas: new THREE.MeshStandardMaterial({ map: T.canvas, roughness: 0.9, side: THREE.DoubleSide }),
  webbing: new THREE.MeshStandardMaterial({ map: T.webbing, roughness: 0.7, side: THREE.DoubleSide }),
  net: new THREE.MeshStandardMaterial({ map: T.net, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9, emissive: 0xfff2d8, emissiveIntensity: 0.25 }),
  red: M.std(0xc8302a, { roughness: 0.6 }),
  gold: M.std(0xe8b840, { roughness: 0.35, metalness: 0.6 }),
  paper: M.std(0xf6f2e6, { roughness: 0.8 }),
};
const own = (ch, parent) => { scene.remove(ch.root); parent.add(ch.root); return ch; };
const adopt = (pool, parent) => pool.forEach((p) => { scene.remove(p.s); parent.add(p.s); });
const face = (ch, t, seed, f) => ch.setFace(Object.assign({}, f, blinkAt(t, seed) && !f.eyes ? { eyes: "closed" } : {}), f.look || { x: 0, y: 0 });
const FR = (tg, d, az, el, fov = 46) => { const a = az * PI / 180, e = el * PI / 180; return cam(tg.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(d)), tg.clone(), fov); };
const Y = V(0, 1, 0);
// camera accents. punch: quick fov punch-in that holds; zoomIn: cut lands wide and snaps in; whip: lands panned and swings in
function punch(c, t, tp, amt = 0.2, dur = 0.12) { if (t > tp) c.fov *= 1 - amt * easeOut((t - tp) / dur); return c; }
function zoomIn(c, t, t0, amt = 0.3, dur = 0.28) { const u = clamp((t - t0) / dur); c.fov *= 1 + amt * (1 - easeOut(u)); return c; }
function whip(c, t, t0, dir = 1, amt = 0.35, dur = 0.24) {
  const u = clamp((t - t0) / dur); const k = (1 - easeOut(u)) * amt * dir; if (k === 0) return c;
  const d = c.look.clone().sub(c.pos); const right = d.clone().cross(Y).normalize();
  c.look = c.look.clone().add(right.multiplyScalar(d.length() * k)); return c;
}
function poseAt(ch, pos, ry, base) { ch.root.visible = true; ch.root.position.copy(pos); ch.root.rotation.set(0, ry, 0); ch.root.updateMatrixWorld(true); ch.pose(P(base)); }
function ropeBetween(r, a, b) { r.visible = true; r.position.copy(a).add(b).multiplyScalar(0.5); r.scale.set(1, a.distanceTo(b), 1); r.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize()); }

// ---------------- a deformable sheet (net / trampoline mat). Geometry lies in xz, dips go down in y.
function makeSheet(w, l, mat, parent, y, sx = 28, sz = 16) {
  const geo = new THREE.PlaneGeometry(w, l, sx, sz); geo.rotateX(-PI / 2);
  const base = geo.attributes.position.array.slice();
  const m = mesh(geo, mat, false, true); m.position.y = y; parent.add(m);
  let key = "";
  m.userData.dip = (list) => {
    const k = list.map((d) => d.map((v) => v.toFixed(3)).join(",")).join(";"); if (k === key) return; key = k;
    const a = geo.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) {
      const x = base[i], z = base[i + 2];
      const ex = clamp(1 - (2 * x / w) ** 4), ez = clamp(1 - (2 * z / l) ** 4);
      let dy = 0;
      for (const [px, pz, d, s = 0.75] of list) dy -= d * Math.exp(-((x - px) ** 2 + (z - pz) ** 2) / (s * s));
      a[i + 1] = dy * ex * ez;
    }
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
  };
  return m;
}
// ---------------- a trampoline: frame on legs, a mat and links (ropes, rubber strips or springs)
function makeTramp(o) {
  const g = new THREE.Group(); o.parent.add(g);
  const fw = o.w + 2 * o.gap, fl = o.l + 2 * o.gap;
  const frame = [];
  for (const s of [-1, 1]) { const a = cyl(o.tube, o.tube, fw, o.frameMat, 0, o.h, s * fl / 2, g, 10); a.rotation.z = PI / 2; frame.push(a); const b = cyl(o.tube, o.tube, fl, o.frameMat, s * fw / 2, o.h, 0, g, 10); b.rotation.x = PI / 2; frame.push(b); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const lg = cyl(o.tube, o.tube, o.h, o.frameMat, sx * (fw / 2 - 0.05), o.h / 2, sz * (fl / 2 - 0.05), g, 8); frame.push(lg); }
  if (o.pads) for (const s of [-1, 1]) { const p1 = box(fw + 0.3, 0.08, o.gap + 0.12, o.pads, 0, o.h + 0.05, s * (fl / 2), g); const p2 = box(o.gap + 0.12, 0.08, fl, o.pads, s * (fw / 2), o.h + 0.05, 0, g); frame.push(p1, p2); }
  const sheet = makeSheet(o.w, o.l, o.matMat, g, o.h + 0.01);
  const links = {};
  for (const [name, mat, th] of o.links || []) {
    const arr = [];
    const add = (x0, z0, x1, z1) => { const c = cyl(th, th, 1, mat, 0, 0, 0, g, 6); const a = V(x0, o.h + 0.01, z0), b = V(x1, o.h, z1); ropeBetween(c, a, b); c.scale.y = a.distanceTo(b) + 0.04; arr.push(c); };
    const nx = Math.round(o.w / 0.3), nz = Math.round(o.l / 0.3);
    for (let i = 0; i <= nx; i++) { const x = -o.w / 2 + o.w * i / nx; add(x, o.l / 2, x, fl / 2); add(x, -o.l / 2, x, -fl / 2); }
    for (let i = 1; i < nz; i++) { const z = -o.l / 2 + o.l * i / nz; add(o.w / 2, z, fw / 2, z); add(-o.w / 2, z, -fw / 2, z); }
    links[name] = arr;
  }
  return { g, frame, sheet, links, h: o.h, top: o.h + 0.01 };
}

// ---------------- bouncing: hop(t, t0, period, height) -> feet offset above the mat, mat dip, phase
function hop(t, t0, per, h, c = 0.2, dmax = 0.32) {
  if (t < t0) return { y: 0, dip: 0, air: false, k: 0, v: 0, n: -1 };
  const f = (t - t0) / per, u = f % 1, n = Math.floor(f);
  if (u < c) { const s = Math.sin(PI * u / c); return { y: -dmax * s, dip: dmax * s, air: false, k: s, v: 0, n }; }
  const v = (u - c) / (1 - c); return { y: 4 * h * v * (1 - v), dip: 0, air: true, k: 0, v, n };
}
function bouncePose(hp, o = {}) {
  if (!hp.air) { const k = hp.k; return { hipY: 0.78 - 0.24 * k, lean: 0.14 * k, nod: -0.05 * k, lh: [-0.34, 0.92 - 0.12 * k, 0.18], rh: [0.34, 0.92 - 0.12 * k, 0.18], kpoleL: [0, 0, 1], kpoleR: [0, 0, 1] }; }
  const a = Math.sin(PI * hp.v);
  const up = o.arms ?? 1;
  return { hipY: 0.78, lean: -0.04 * a, lh: [-0.34 - 0.12 * a, 0.98 + 0.95 * a * up, 0.06], rh: [0.34 + 0.12 * a, 0.98 + 0.95 * a * up, 0.06], lf: [-0.13 - 0.06 * a, 0.04 + 0.05 * a, 0.05], rf: [0.13 + 0.06 * a, 0.04 + 0.05 * a, 0.05] };
}
// a fall into a net or mat: free fall from y0 at tr, land at tl on top, then bounces [contactDur, dip, height]
function fallBounce(t, tr, tl, y0, top, seq) {
  if (t < tr) return { y: y0, dip: 0, air: true, falling: false, v: 0.5 };
  if (t < tl) { const g = 2 * (y0 - top) / (tl - tr) ** 2; return { y: y0 - 0.5 * g * (t - tr) ** 2, dip: 0, air: true, falling: true, v: 0.5 }; }
  let tt = t - tl;
  for (const [cd, d, h] of seq) {
    if (tt < cd) { const s = Math.sin(PI * tt / cd); return { y: top - d * s, dip: d * s, air: false, k: s * Math.min(1, d / 0.4) }; }
    tt -= cd; const ad = 2 * Math.sqrt(2 * h / 9.0);
    if (tt < ad) { const v = tt / ad; return { y: top + 4 * h * v * (1 - v), dip: 0, air: true, falling: false, v }; }
    tt -= ad;
  }
  return { y: top - 0.06, dip: 0.06, air: false, k: 0.2, rest: true };
}

// ---------------- the kangaroo (built from primitives)
function makeRoo() {
  const root = new THREE.Group(); scene.add(root);
  const fur = M.std(0xb8784a, { roughness: 0.8 }), belly = M.std(0xecd2aa, { roughness: 0.8 }), dark = M.std(0x2a1a14), pink = M.std(0xe8a0a0);
  const body = new THREE.Group(); body.position.y = 0.55; root.add(body);
  const torso = mesh(new THREE.SphereGeometry(0.34, 22, 16), fur); torso.scale.set(0.95, 1.4, 0.92); torso.position.set(0, 0.36, 0); withOutline(torso, 0.02); body.add(torso);
  const bel = mesh(new THREE.SphereGeometry(0.28, 18, 12), belly); bel.scale.set(0.78, 1.2, 0.6); bel.position.set(0, 0.3, 0.14); body.add(bel);
  const head = new THREE.Group(); head.position.set(0, 0.98, 0.06); body.add(head);
  const hd = mesh(new THREE.SphereGeometry(0.23, 20, 16), fur); hd.scale.set(1, 1.02, 1); withOutline(hd, 0.015); head.add(hd);
  const sn = mesh(new THREE.SphereGeometry(0.13, 16, 12), belly); sn.scale.set(0.85, 0.72, 1.25); sn.position.set(0, -0.08, 0.17); head.add(sn); withOutline(sn, 0.01);
  const nose = mesh(new THREE.SphereGeometry(0.045, 10, 8), dark); nose.scale.set(1.3, 0.8, 0.8); nose.position.set(0, -0.04, 0.33); head.add(nose);
  const mouth = mesh(new THREE.TorusGeometry(0.045, 0.01, 6, 12, PI), dark); mouth.position.set(0, -0.13, 0.3); mouth.rotation.z = PI; head.add(mouth);
  const eyes = [], pupils = [], brows = [];
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(0.06, 12, 10), M.std(0xffffff, { roughness: 0.3 })); e.position.set(s * 0.09, 0.06, 0.18); head.add(e); eyes.push(e);
    const p = mesh(new THREE.SphereGeometry(0.032, 10, 8), dark); p.position.set(s * 0.095, 0.06, 0.235); head.add(p); pupils.push(p);
    const b = box(0.09, 0.02, 0.02, dark, s * 0.09, 0.15, 0.2, head); b.rotation.z = -s * 0.2; brows.push(b);
    const ear = mesh(new THREE.ConeGeometry(0.07, 0.3, 12), fur); ear.position.set(s * 0.12, 0.3, -0.03); ear.rotation.z = -s * 0.28; head.add(ear); withOutline(ear, 0.01);
    const ein = mesh(new THREE.ConeGeometry(0.04, 0.2, 10), pink); ein.position.set(s * 0.125, 0.29, 0.0); ein.rotation.z = -s * 0.28; head.add(ein);
    const arm = mesh(new THREE.CapsuleGeometry(0.045, 0.22, 6, 10), fur); arm.position.set(s * 0.2, 0.55, 0.22); arm.rotation.x = -1.0; body.add(arm);
    const th = mesh(new THREE.SphereGeometry(0.2, 16, 12), fur); th.scale.set(0.75, 1.0, 1.15); th.position.set(s * 0.2, 0.02, 0.02); body.add(th); withOutline(th, 0.012);
    const ft = mesh(new RoundedBoxGeometry(0.13, 0.08, 0.5, 2, 0.03), fur); ft.position.set(s * 0.17, 0.04, 0.14); root.add(ft); withOutline(ft, 0.008);
    const shin = mesh(new THREE.CapsuleGeometry(0.06, 0.3, 6, 10), fur); shin.position.set(s * 0.18, 0.25, -0.04); shin.rotation.x = 0.5; root.add(shin); shin.userData.s = s; brows.push(shin);
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.1, -0.22); body.add(tail);
  const tl = mesh(new THREE.CylinderGeometry(0.035, 0.12, 1.05, 12), fur); tl.position.y = -0.52; tail.add(tl); withOutline(tl, 0.01);
  const shins = brows.filter((b) => b.userData.s); const browsOnly = brows.filter((b) => !b.userData.s);
  root.traverse((o) => { if (o.isMesh && !o.userData.isOutline) o.castShadow = true; });
  const roo = { root, body, head, tail };
  // k: crouch 0..1, air: 0..1 stretch; ex: 'happy' | 'wide' | 'smug'
  roo.pose = (k = 0, air = 0, ex = "happy") => {
    body.position.y = 0.55 - 0.2 * k + 0.05 * air; body.rotation.x = 0.3 * k - 0.1 * air;
    tail.rotation.x = 2.2 - 0.35 * air + 0.2 * k; head.rotation.x = -0.25 * k + 0.1 * air;
    shins.forEach((s) => { s.position.y = 0.25 - 0.08 * k + 0.03 * air; s.rotation.x = 0.5 + 0.5 * k - 0.3 * air; });
    const wide = ex === "wide"; eyes.forEach((e) => e.scale.setScalar(wide ? 1.3 : 1));
    pupils.forEach((p) => p.scale.setScalar(wide ? 0.8 : 1));
    browsOnly.forEach((b, i) => { b.position.y = wide ? 0.19 : ex === "smug" ? 0.13 : 0.16; b.rotation.z = (i ? 1 : -1) * (ex === "smug" ? 0.35 : 0.15); });
    mouth.scale.set(1, ex === "happy" ? 1.3 : 0.8, 1);
  };
  return roo;
}

// ================================================================== 1. the circus tent (origin)
const circus = new THREE.Group(); scene.add(circus);
const NET_Y = 1.3, NET_W = 10, NET_L = 4.4;
const ANCHOR = V(0, 9.2, 0), SW_L = 2.2;
{
  const fl = mesh(new THREE.CircleGeometry(16, 48), new THREE.MeshStandardMaterial({ map: T.sawdust, roughness: 1 }), false, true); fl.rotation.x = -PI / 2; circus.add(fl);
  const wall = mesh(new THREE.CylinderGeometry(14, 14, 13, 64, 1, true), new THREE.MeshStandardMaterial({ map: T.stripe, roughness: 0.9, side: THREE.BackSide, color: 0x9a8070 }), false, false); wall.position.y = 6.5; circus.add(wall);
  const roof = mesh(new THREE.ConeGeometry(14, 6, 64, 1, true), new THREE.MeshStandardMaterial({ map: T.stripe, roughness: 0.9, side: THREE.BackSide, color: 0x6a5048 }), false, false); roof.position.y = 16; circus.add(roof);
  const ring = mesh(new THREE.TorusGeometry(6.2, 0.22, 10, 64), MAT.red); ring.rotation.x = PI / 2; ring.position.y = 0.2; circus.add(ring);
  // trapeze platforms + ladders + rigging
  for (const s of [-1, 1]) {
    const x = s * 4.6;
    box(1.2, 0.12, 1.0, MAT.wood, x, 5.5, 0, circus);
    for (const dz of [-0.45, 0.45]) cyl(0.04, 0.04, 5.5, MAT.iron, x + s * 0.5, 2.75, dz, circus, 8);
    for (let k = 0; k < 10; k++) { const r = cyl(0.025, 0.025, 0.9, MAT.iron, x + s * 0.5, 0.5 + k * 0.5, 0, circus, 6); r.rotation.x = PI / 2; }
    cyl(0.06, 0.06, 12, MAT.iron, x + s * 0.6, 6, -0.8, circus, 8);
    const sp = glowSprite(0xfff0c8, 2.2, TEX.glowWhite, circus); sp.position.set(x, 8.4, 2.5); sp.material.opacity = 0.35;
  }
  const bar = cyl(0.05, 0.05, 11, MAT.iron, 0, ANCHOR.y + 0.05, 0, circus, 8); bar.rotation.z = PI / 2;
  // net posts + edge ropes
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(0.06, 0.06, NET_Y + 0.15, MAT.iron, sx * (NET_W / 2 + 0.1), (NET_Y + 0.15) / 2, sz * (NET_L / 2 + 0.1), circus, 8);
  for (const s of [-1, 1]) { const r = cyl(0.03, 0.03, NET_W + 0.2, MAT.rope, 0, NET_Y, s * (NET_L / 2 + 0.05), circus, 6); r.rotation.z = PI / 2; const r2 = cyl(0.03, 0.03, NET_L + 0.2, MAT.rope, s * (NET_W / 2 + 0.05), NET_Y, 0, circus, 6); r2.rotation.x = PI / 2; }
  // stands (facing -z, toward the ring)
  for (let k = 0; k < 4; k++) { const b = box(12, 0.6 * (k + 1), 0.9, MAT.darkWood, 0, 0.3 * (k + 1), 7.4 + k * 0.9, circus); b.receiveShadow = true; box(12, 0.05, 0.9, MAT.red, 0, 0.6 * (k + 1) + 0.02, 7.4 + k * 0.9, circus); }
  // bunting
  for (let k = 0; k < 28; k++) { const a = k / 28 * PI * 2; const f = mesh(new THREE.ConeGeometry(0.22, 0.5, 3), M.std([0xe8b840, 0xc8302a, 0x2a6ab0][k % 3]), false, false); f.position.set(Math.cos(a) * 13.5, 10.6 - 0.4 * Math.abs(Math.sin(k * 1.7)), Math.sin(a) * 13.5); f.rotation.x = PI; circus.add(f); }
}
const netSheet = makeSheet(NET_W, NET_L, MAT.net, circus, NET_Y, 30, 14);
const tentFill = new THREE.PointLight(0xffd8a8, 30, 26, 1.3); tentFill.position.set(0, 9, 6); circus.add(tentFill);
const tentFill2 = new THREE.PointLight(0xffc890, 14, 14, 1.4); tentFill2.position.set(0, 3.5, 3.5); circus.add(tentFill2);
// trapeze swing: group rotates about the anchor
const swingG = new THREE.Group(); swingG.position.copy(ANCHOR); circus.add(swingG);
{ for (const s of [-1, 1]) cyl(0.012, 0.012, SW_L, MAT.rope, s * 0.32, -SW_L / 2, 0, swingG, 5); const b = cyl(0.03, 0.03, 0.72, MAT.wood, 0, -SW_L, 0, swingG, 8); b.rotation.z = PI / 2; }
const acro = own(makeStick({ shirt: 0xe23a8a, belt: 0xe8b840, hat: "hair", hatColor: 0x2a1a10, shoes: 0xf2f2f2, faceBase: { blush: true, browCol: "#2a1a10" } }), circus);
{ const bun = mesh(new THREE.SphereGeometry(0.13, 12, 10), M.std(0x2a1a10)); bun.position.set(0, 0.3, -0.22); acro.headG.add(bun); }
const george = own(makeStick({ shirt: 0xd8542e, belt: 0x3a2a1a, hat: "hair", hatColor: 0x4a2a14, shoes: 0x3a2a1a, scale: 0.92, faceBase: { browCol: "#3a2010", browW: 12 } }), circus);
const crowdC = [];
{
  const cols = [0x3a5a9a, 0x8a3a3a, 0x5a7a3a, 0x9a7a3a, 0x6a4a8a, 0x3a7a7a, 0xa85a3a];
  const seats = [[-3.4, 0], [-1.8, 1], [-0.6, 0], [2.2, 1], [3.6, 0], [-2.8, 2], [2.8, 2], [4.6, 1]];
  seats.forEach(([x, k], i) => { const c = own(makeStick({ shirt: cols[i % cols.length], hat: i % 3 === 0 ? "bowler" : "hair", hatColor: [0x2a2a2a, 0x3a2a1a, 0x5a3a1a][i % 3], faceBase: { mustache: i % 4 === 1, blush: i % 4 === 2 } }), circus); c.userData = { x, k, ph: RR(0, 6) }; crowdC.push(c); });
}
const bulb = new THREE.Group(); circus.add(bulb);
{ const b = mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff2a0 })); bulb.add(b); withOutline(b, 0.01); cyl(0.07, 0.08, 0.1, MAT.steel, 0, -0.17, 0, bulb, 10); const gl = glowSprite(0xffe070, 1.1, TEX.glowWarm, bulb); gl.material.opacity = 0.7; }
const sparkle = makePuffs(20, TEX.glowWhite, 0xfff0b0, THREE.AdditiveBlending); adopt(sparkle, circus);
const SEAT = (k) => ({ y: 0.6 * k, z: 7.4 + k * 0.9 });
const SITP = { hipY: 0.6, lf: [-0.13, 0.04, 0.42], rf: [0.13, 0.04, 0.42], kpoleL: [0, 1, 1], kpoleR: [0, 1, 1], lean: 0.06, lh: [-0.3, 0.62, 0.3], rh: [0.3, 0.62, 0.3] };
const GEO_SEAT = { x: 0.8, k: 1 };

// swing angle: zero (bottom) exactly at each release time
const SW_W = 2 * PI / 2.7, SW_A = 0.85;
function swingAt(t, tRel) { return SW_A * Math.sin(SW_W * (t - tRel)); }
const ACRO_HANG = SW_L + 2.12;  // anchor to feet

// ================================================================== 2. the tent outside, dusk, Iowa
const IP = V(0, 0, 300);
const iowa = new THREE.Group(); iowa.position.copy(IP); scene.add(iowa);
{
  const gr = mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshStandardMaterial({ map: T.grass, roughness: 1, color: 0xb8a070 }), false, true); gr.rotation.x = -PI / 2; iowa.add(gr);
  const wall = mesh(new THREE.CylinderGeometry(5.5, 5.5, 3.4, 48, 1, true), new THREE.MeshStandardMaterial({ map: T.stripeOut, roughness: 0.9, side: THREE.DoubleSide })); wall.position.set(0, 1.7, -4); iowa.add(wall); withOutline(wall, 0.02);
  const roof = mesh(new THREE.ConeGeometry(5.9, 3.8, 48, 1, true), new THREE.MeshStandardMaterial({ map: T.stripeOut, roughness: 0.9, side: THREE.DoubleSide })); roof.position.set(0, 3.4 + 1.9, -4); iowa.add(roof); withOutline(roof, 0.02);
  cyl(0.06, 0.06, 1.6, MAT.darkWood, 0, 7.6, -4, iowa, 8);
  const flag = mesh(new THREE.PlaneGeometry(0.8, 0.45), M.std(0xe8b840, { side: THREE.DoubleSide })); flag.position.set(0.42, 8.1, -4); iowa.add(flag);
  const door = mesh(new THREE.PlaneGeometry(1.8, 2.5), new THREE.MeshBasicMaterial({ color: 0xffc070 }), false, false); door.position.set(0, 1.25, -4 + 5.52); iowa.add(door);
  const dl = new THREE.PointLight(0xffb060, 12, 8, 1.5); dl.position.set(0, 1.6, 2.6); iowa.add(dl);
  // string lights from the top to poles
  for (let p = 0; p < 6; p++) {
    const a = PI * 0.15 + p / 5 * PI * 0.7; const pole = V(Math.cos(a) * 9, 0, -4 + Math.sin(a) * 9);
    cyl(0.05, 0.05, 2.6, MAT.darkWood, pole.x, 1.3, pole.z, iowa, 6);
    const top = V(0, 7.0, -4), end = V(pole.x, 2.6, pole.z);
    for (let k = 1; k < 9; k++) { const u = k / 9; const q = vl(top, end, u); q.y -= Math.sin(PI * u) * 0.6; const s = glowSprite([0xffe080, 0xff8060, 0x80c0ff][k % 3], 0.35, TEX.glowWarm, iowa); s.position.copy(q); }
  }
  // corn rows + barn far back
  for (let k = 0; k < 8; k++) { const r = mesh(new THREE.BoxGeometry(60, 1.6, 0.8), new THREE.MeshStandardMaterial({ map: T.corn, roughness: 1 })); r.position.set(0, 0.8, -16 - k * 1.6); iowa.add(r); }
  const barn = new THREE.Group(); barn.position.set(-14, 0, -24); iowa.add(barn); box(5, 3.5, 4, MAT.red, 0, 1.75, 0, barn); const br = box(5.4, 0.2, 4.4, MAT.darkWood, 0, 4.0, 0, barn); br.rotation.z = 0;
}
const iowaSign = makeBoard(2.4, 0.9, (g, w, h) => { g.fillStyle = "#2a1a10"; g.fillRect(0, 0, w, h); g.strokeStyle = "#e8b840"; g.lineWidth = 12; g.strokeRect(14, 14, w - 28, h - 28); signText(g, "IOWA · 1930s", w / 2, h / 2 + 6, h * 0.42, "#ffe6a8", null); }, { frameMat: MAT.wood, glow: 0.6, parent: iowa });
iowaSign.position.set(1.9, 2.2, 3.6); iowaSign.rotation.y = -0.25;
cyl(0.06, 0.06, 1.8, MAT.darkWood, 1.9, 0.9, 3.55, iowa, 6);
const circusSign = makeBoard(3.0, 0.7, (g, w, h) => { g.fillStyle = "#c8302a"; g.fillRect(0, 0, w, h); signText(g, "★ CIRCUS TONIGHT ★", w / 2, h / 2 + 6, h * 0.48, "#fff2c8", "#5a1010"); }, { frameMat: MAT.gold, glow: 0.55, parent: iowa });
circusSign.position.set(0, 3.0, 1.75);
const walkers = [0x3a5a9a, 0x8a5a3a, 0x5a7a3a].map((c, i) => own(makeStick({ shirt: c, hat: i === 1 ? "bowler" : "hair", hatColor: 0x2a2018, dress: i === 2 ? c : undefined, faceBase: { blush: i === 2 } }), iowa));

// ================================================================== 3. George's garage + driveway
const GP = V(300, 0, 0);
const garage = new THREE.Group(); garage.position.copy(GP); scene.add(garage);
const SID = new THREE.MeshStandardMaterial({ map: T.siding, roughness: 0.9 });
{
  const gr = mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ map: T.grass, roughness: 1 }), false, true); gr.rotation.x = -PI / 2; garage.add(gr);
  const dw = mesh(new THREE.PlaneGeometry(3.6, 9.5), new THREE.MeshStandardMaterial({ map: T.concrete, roughness: 0.95 }), false, true); dw.rotation.x = -PI / 2; dw.position.set(0, 0.01, 4.7); garage.add(dw);
  const sw = mesh(new THREE.PlaneGeometry(40, 1.4), new THREE.MeshStandardMaterial({ map: T.concrete, roughness: 0.95 }), false, true); sw.rotation.x = -PI / 2; sw.position.set(0, 0.012, 9.0); garage.add(sw);
  const inF = mesh(new THREE.PlaneGeometry(4.4, 5), M.std(0x8a8478, { roughness: 1 }), false, true); inF.rotation.x = -PI / 2; inF.position.set(0, 0.011, -2.5); garage.add(inF);
  box(4.6, 2.9, 0.12, SID, 0, 1.45, -5, garage);
  for (const s of [-1, 1]) box(0.12, 2.9, 5, SID, s * 2.24, 1.45, -2.5, garage);
  for (const s of [-1, 1]) box(0.92, 2.9, 0.14, SID, s * 1.76, 1.45, 0, garage);
  box(4.6, 0.6, 0.14, SID, 0, 2.6, 0, garage);
  const gs = new THREE.Shape(); gs.moveTo(-2.35, 0); gs.lineTo(2.35, 0); gs.lineTo(0, 1.1); gs.lineTo(-2.35, 0);
  for (const z of [0.07, -5.05]) { const gb = mesh(new THREE.ExtrudeGeometry(gs, { depth: 0.12, bevelEnabled: false }), SID); gb.position.set(0, 2.9, z - 0.06); garage.add(gb); }
  const rm = M.std(0x6a3a2a, { roughness: 0.85 });
  for (const s of [-1, 1]) { const r = box(2.75, 0.1, 5.6, rm, s * 1.2, 3.45, -2.5, garage); r.rotation.z = -s * Math.atan2(1.1, 2.35); }
  // trim around the door
  for (const s of [-1, 1]) box(0.1, 2.3, 0.18, M.std(0x6a8aa8), s * 1.3, 1.15, 0.02, garage);
  box(2.7, 0.1, 0.18, M.std(0x6a8aa8), 0, 2.3, 0.02, garage);
  const door = box(2.55, 0.05, 2.2, M.std(0x7a9ab8, { roughness: 0.7 }), 0, 2.22, -1.15, garage);
  // workbench + tools + tire stack inside
  box(2.2, 0.08, 0.7, MAT.wood, -0.8, 0.9, -4.5, garage); for (const sx of [-1.8, 0.2]) box(0.08, 0.9, 0.6, MAT.darkWood, sx, 0.45, -4.5, garage);
  box(2.0, 1.0, 0.04, M.std(0x8a6a4a), -0.8, 1.8, -4.92, garage);
  for (let k = 0; k < 5; k++) { const tl = box(0.05, 0.3, 0.02, MAT.iron, -1.5 + k * 0.35, 1.8, -4.88, garage); tl.rotation.z = RR(-0.3, 0.3); }
  for (let k = 0; k < 4; k++) { const tr = mesh(new THREE.TorusGeometry(0.34, 0.13, 10, 22), MAT.rubber); tr.rotation.x = PI / 2; tr.position.set(1.5, 0.13 + k * 0.26, -3.6); garage.add(tr); }
  const hl = new THREE.PointLight(0xffe0b0, 7, 7, 1.4); hl.position.set(0, 2.4, -2.5); garage.add(hl);
  // house next door + fence + trees
  const house = new THREE.Group(); house.position.set(-7.5, 0, -3); garage.add(house);
  box(7, 4.5, 6, M.std(0xe8d8b0), 0, 2.25, 0, house); const hr = box(7.6, 0.2, 6.6, rm, 0, 4.6, 0, house);
  for (const x of [-2, 2]) box(1, 1.2, 0.05, M.std(0x8ab8d8), x, 2.8, 3.02, house);
  for (let k = 0; k < 7; k++) { const tr = new THREE.Group(); cyl(0.15, 0.2, 2, MAT.darkWood, 0, 1, 0, tr, 8); const c = mesh(new THREE.SphereGeometry(1.4, 12, 10), M.std(0x4a8a3a, { flatShading: true })); c.position.y = 2.8; tr.add(c); tr.position.set(5 + k * 3.2, 0, -8 - (k % 2) * 3); garage.add(tr); }
  for (let k = 0; k < 18; k++) box(0.1, 0.9, 0.06, M.std(0xf2f0ea), 2.6 + k * 0.35, 0.45, 8.3, garage);
  box(6.4, 0.08, 0.06, M.std(0xf2f0ea), 5.6, 0.75, 8.3, garage);
}
const TR_Z = 3.2;
const trG = makeTramp({ parent: garage, w: 2.6, l: 1.5, gap: 0.22, h: 0.65, tube: 0.045, frameMat: MAT.rust, matMat: MAT.canvas, links: [["rope", MAT.rope, 0.012], ["rubber", MAT.rubber, 0.03]] });
trG.g.position.set(0, 0, TR_Z);
// scrap bundle + canvas roll (H), tires + cut strips (K)
const scrap = new THREE.Group(); garage.add(scrap);
for (let k = 0; k < 5; k++) { const p = cyl(0.04, 0.04, 2.4, k % 2 ? MAT.rust : MAT.iron, (k - 2) * 0.09, 0.05 + (k % 2) * 0.07, 0, scrap, 8); p.rotation.x = PI / 2; }
const roll = cyl(0.16, 0.16, 1.4, MAT.canvas, 0, 0, 0, garage, 14);
const looseTires = [];
for (let k = 0; k < 3; k++) { const tr = mesh(new THREE.TorusGeometry(0.34, 0.13, 10, 22), MAT.rubber); tr.rotation.x = PI / 2; tr.position.set(2.0, 0.13 + k * 0.26, TR_Z + 1.4); garage.add(tr); looseTires.push(tr); }
const cutTire = mesh(new THREE.TorusGeometry(0.34, 0.13, 10, 22, PI * 1.4), MAT.rubber); cutTire.rotation.set(PI / 2, 0, 0.5); cutTire.position.set(1.4, 0.13, TR_Z + 1.75); garage.add(cutTire);
const brush = new THREE.Group(); { cyl(0.012, 0.012, 0.28, MAT.wood, 0, 0.14, 0, brush, 6); box(0.05, 0.07, 0.02, M.std(0xc8302a), 0, 0.31, 0, brush); } garage.add(brush);
const nameSign = makeBoard(2.4, 0.6, (g, w, h, st) => {
  g.fillStyle = "#f4ead2"; g.fillRect(0, 0, w, h);
  const word = "TRAMPOLINE"; const n = Math.round((st || 0) * word.length);
  g.font = `700 ${h * 0.6}px Fredoka`; const tw = g.measureText(word).width;
  g.textAlign = "left"; g.textBaseline = "middle"; g.fillStyle = "#c8302a"; g.fillText(word.slice(0, n), (w - tw) / 2, h / 2 + 6);
}, { frameMat: MAT.darkWood, glow: 0.4, parent: garage, state: 0 });
nameSign.position.set(-2.55, 1.75, TR_Z - 0.2); nameSign.rotation.y = 0.35;
const nameStake = cyl(0.05, 0.05, 1.5, MAT.darkWood, -2.55, 0.75, TR_Z - 0.25, garage, 6);
const spanish = makeBoard(2.6, 0.62, (g, w, h) => { g.fillStyle = "#ffd23f"; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 50); g.fill(); g.lineWidth = 10; g.strokeStyle = "#14213d"; g.stroke(); signText(g, "TRAMPOLÍN = DIVING BOARD", w / 2, h / 2 + 5, h * 0.29, "#14213d", null); }, { frame: false, glow: 0.5, transparent: true, parent: garage });
spanish.position.set(-1.85, 2.6, TR_Z + 0.1); spanish.rotation.y = 0.12;
const diveBoard = new THREE.Group(); garage.add(diveBoard);
{ box(0.9, 0.05, 0.22, M.std(0x2a6ab0), 0.35, 0, 0, diveBoard); box(0.08, 0.35, 0.18, MAT.steel, 0, -0.18, 0, diveBoard); }
diveBoard.position.set(-0.55, 2.2, TR_Z + 0.3);
const saleSign = makeBoard(1.3, 0.75, (g, w, h) => { g.fillStyle = "#fff8e8"; g.fillRect(0, 0, w, h); signText(g, "FOR SALE", w / 2, h * 0.36, h * 0.3, "#c8302a", null); signText(g, "$", w / 2, h * 0.74, h * 0.34, "#2a6a2a", null); }, { frameMat: MAT.wood, glow: 0.4, parent: garage });
saleSign.position.set(1.9, 1.15, TR_Z + 1.25); saleSign.rotation.y = -0.25;
const saleStake = cyl(0.04, 0.04, 0.9, MAT.wood, 1.9, 0.45, TR_Z + 1.2, garage, 6);
const georgeG = own(makeStick({ shirt: 0xd8542e, belt: 0x3a2a1a, straps: 0x3a4a7a, hat: "hair", hatColor: 0x4a2a14, shoes: 0x3a2a1a, scale: 0.92, faceBase: { browCol: "#3a2010", browW: 12 } }), garage);
const neighbor = own(makeStick({ shirt: 0x7a5a3a, vest: 0x4a3a2a, hat: "bowler", hatColor: 0x2a2a2a, shoes: 0x2a2a2a, faceBase: { mustache: true, browCol: "#2a2a2a" } }), garage);
const dust = makePuffs(10, TEX.smoke, 0xd8c8a8); adopt(dust, garage);

// ================================================================== 4. the park (kangaroo stunt)
const PP = V(-300, 0, 0);
const park = new THREE.Group(); park.position.copy(PP); scene.add(park);
{
  const gr = mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshStandardMaterial({ map: T.grass, roughness: 1 }), false, true); gr.rotation.x = -PI / 2; park.add(gr);
  for (let k = 0; k < 16; k++) { const tr = new THREE.Group(); cyl(0.16, 0.22, 2.2, MAT.darkWood, 0, 1.1, 0, tr, 8); const c = mesh(new THREE.SphereGeometry(1.5, 12, 10), M.std([0x3a7a34, 0x4a8a3a, 0x5a9a44][k % 3], { flatShading: true })); c.position.y = 3.0; c.scale.set(1, 1.15, 1); tr.add(c); const a = PI * 0.95 + k / 15 * PI * 1.1; tr.position.set(Math.cos(a) * RR(12, 16), 0, Math.sin(a) * RR(10, 14) - 2); park.add(tr); }
  // rope fence behind
  for (let k = 0; k < 9; k++) cyl(0.04, 0.04, 0.9, MAT.wood, -4 + k, 0.45, -2.6, park, 6);
  const fr = cyl(0.015, 0.015, 8, MAT.rope, 0, 0.8, -2.6, park, 5); fr.rotation.z = PI / 2;
  for (const x of [-1.45, 1.45]) cyl(0.07, 0.07, 3.0, MAT.darkWood, x, 1.5, -4.25, park, 8);
}
const parkBanner = makeBoard(3.0, 1.25, (g, w, h) => { g.fillStyle = "#2a6ab0"; g.fillRect(0, 0, w, h); signText(g, "NISSEN", w / 2, h * 0.3, h * 0.34, "#ffd23f", "#14213d"); signText(g, "TRAMPOLINE", w / 2, h * 0.7, h * 0.3, "#fff2c8", "#14213d"); }, { frameMat: MAT.gold, glow: 0.45, parent: park });
parkBanner.position.set(0, 3.3, -4.2);
const trP = makeTramp({ parent: park, w: 3.6, l: 2.0, gap: 0.3, h: 0.8, tube: 0.05, frameMat: M.std(0x3a5a8a, { roughness: 0.4, metalness: 0.4 }), matMat: MAT.webbing, links: [["spring", MAT.steel, 0.018]] });
const gA = own(makeStick({ shirt: 0xf2f2ea, collar: true, tie: 0xc8302a, belt: 0x2a2a2a, hat: "hair", hatColor: 0x3a2410, shoes: 0x2a2a2a, faceBase: { browCol: "#3a2010", browW: 12 } }), park);
{ const pants = mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.1, 20), M.std(0x2a3a5a)); pants.position.y = 0.16; }
const roo = makeRoo(); scene.remove(roo.root); park.add(roo.root);
const crate = new THREE.Group(); crate.position.set(3.4, 0, -0.6); park.add(crate);
const CR = 1.4;
{ for (const s of [-1, 1]) box(0.06, CR, CR, MAT.wood, s * CR / 2, CR / 2, 0, crate); box(CR, 0.06, CR, MAT.wood, 0, CR, 0, crate); box(CR, CR, 0.06, MAT.wood, 0, CR / 2, -CR / 2, crate); box(CR, 0.06, CR, MAT.wood, 0, 0.03, 0, crate); }
const crateDoor = new THREE.Group(); crateDoor.position.set(0, 0, CR / 2); crate.add(crateDoor);
{ box(CR, CR, 0.06, MAT.wood, 0, CR / 2, 0, crateDoor); for (const y of [0.3, 1.1]) box(CR, 0.12, 0.08, MAT.darkWood, 0, y, 0.04, crateDoor); const d = box(0.1, CR * 1.3, 0.08, MAT.darkWood, 0, CR / 2, 0.05, crateDoor); d.rotation.z = 0.78; }
const crateLabel = makeBoard(0.9, 0.3, (g, w, h) => { g.fillStyle = "#e8d8b0"; g.fillRect(0, 0, w, h); signText(g, "FRAGILE ?!", w / 2, h / 2 + 4, h * 0.5, "#c8302a", null); }, { frame: false, glow: 0.3, parent: crateDoor });
crateLabel.position.set(0, 0.72, 0.09);
const crowdP = [];
{
  const cols = [0x3a5a9a, 0x8a3a3a, 0x5a7a3a, 0x9a7a3a, 0x6a4a8a, 0x3a7a7a];
  [[-3.2, -3.1], [-2.0, -3.3], [-0.8, -3.1], [0.6, -3.3], [1.8, -3.1], [3.0, -3.3]].forEach(([x, z], i) => { const c = own(makeStick({ shirt: cols[i], hat: ["bowler", "hair", "cap", "hair", "bowler", "hair"][i], hatColor: [0x2a2a2a, 0x5a3a1a, 0xc8302a, 0x2a1a10, 0x3a3a3a, 0x8a5a2a][i], dress: i === 3 ? cols[i] : undefined, faceBase: { mustache: i === 0, blush: i === 3 } }), park); c.userData = { x, z, ph: RR(0, 6) }; crowdP.push(c); });
}
const lady = own(makeStick({ shirt: 0xe86a8a, dress: 0xe86a8a, hat: "bonnet", hatColor: 0xf2e2b8, shoes: 0xf2f2f2, faceBase: { blush: true, browCol: "#5a3018" } }), park);
const photogs = [0, 1].map((i) => own(makeStick({ shirt: i ? 0x5a5a6a : 0x6a4a2a, vest: i ? 0x2a2a3a : undefined, hat: i ? "bowler" : "cap", hatColor: i ? 0x2a2a2a : 0x8a7a5a, faceBase: { mustache: !i } }), park));
const cameras = photogs.map(() => { const g = new THREE.Group(); box(0.24, 0.2, 0.2, M.std(0x1a1a1a), 0, 0, 0, g); const l = cyl(0.06, 0.07, 0.1, MAT.steel, 0, 0, 0.14, g, 12); l.rotation.x = PI / 2; const fl = box(0.12, 0.08, 0.04, MAT.steel, 0, 0.18, 0.02, g); const fg = glowSprite(0xffffff, 1.0, TEX.glowWhite, g); fg.position.set(0, 0.2, 0.1); g.userData.flash = fg; park.add(g); return g; });
const flashLight = new THREE.PointLight(0xffffff, 0, 10, 1.4); park.add(flashLight);
const paper = makeBoard(1.5, 1.95, (g, w, h) => {
  g.fillStyle = "#f2ecdc"; g.fillRect(0, 0, w, h);
  signText(g, "THE DAILY BOUNCE", w / 2, h * 0.07, h * 0.06, "#1a1a1a", null, "700");
  g.fillStyle = "#1a1a1a"; g.fillRect(20, h * 0.12, w - 40, 5);
  signText(g, "MAN BOUNCES", w / 2, h * 0.2, h * 0.085, "#1a1a1a", null); signText(g, "WITH KANGAROO!", w / 2, h * 0.3, h * 0.085, "#1a1a1a", null);
  g.fillStyle = "#8a8478"; g.fillRect(w * 0.1, h * 0.37, w * 0.8, h * 0.34);
  // cartoon of a man + kangaroo on the photo
  g.fillStyle = "#e8e2d2"; g.beginPath(); g.arc(w * 0.38, h * 0.47, h * 0.035, 0, 7); g.fill(); g.fillRect(w * 0.36, h * 0.5, w * 0.04, h * 0.1);
  g.fillStyle = "#c8a070"; g.beginPath(); g.ellipse(w * 0.62, h * 0.53, w * 0.06, h * 0.07, 0, 0, 7); g.fill(); g.beginPath(); g.arc(w * 0.63, h * 0.44, h * 0.03, 0, 7); g.fill();
  g.fillStyle = "#3a3a3a"; g.fillRect(w * 0.2, h * 0.64, w * 0.6, h * 0.02);
  g.fillStyle = "#9a9488"; for (let r = 0; r < 9; r++) { g.fillRect(w * 0.08, h * (0.75 + r * 0.025), w * 0.38, h * 0.01); g.fillRect(w * 0.54, h * (0.75 + r * 0.025), w * 0.38, h * 0.01); }
}, { frame: false, glow: 0.35, parent: park });
const envs = [];
for (let k = 0; k < 34; k++) { const e = box(0.26, 0.02, 0.17, MAT.paper, 0, 0, 0, park); const st = box(0.05, 0.022, 0.05, MAT.red, 0.08, 0.002, -0.04, e); e.userData = { x: RR(-1.4, 1.4), z: RR(-0.4, 1.2), d: RR(0, 1), r: RR(0, 6) }; envs.push(e); }
const pile = mesh(new THREE.SphereGeometry(0.7, 16, 10, 0, PI * 2, 0, PI / 2), MAT.paper); pile.scale.set(1.3, 0.5, 1); park.add(pile);
const parkSpark = makePuffs(16, TEX.glowWhite, 0xfff0c0, THREE.AdditiveBlending); adopt(parkSpark, park);

// ================================================================== 5. the year-2000 arena
const AP = V(0, 0, -300);
const arena = new THREE.Group(); arena.position.copy(AP); scene.add(arena);
{
  const fl = mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ map: T.arenaFloor, roughness: 0.6 }), false, true); fl.rotation.x = -PI / 2; arena.add(fl);
  const wall = mesh(new THREE.CylinderGeometry(18, 18, 16, 48, 1, true), M.std(0x0e1838, { side: THREE.BackSide, roughness: 1 }), false, false); wall.position.y = 8; arena.add(wall);
  // stands with an instanced crowd
  const head = new THREE.SphereGeometry(0.16, 8, 6); const im = new THREE.InstancedMesh(head, M.std(0xffffff, { roughness: 0.8 }), 420); arena.add(im);
  const m4 = new THREE.Matrix4(), col = new THREE.Color(); let n = 0;
  for (let k = 0; k < 6; k++) { const r = 10 + k * 1.0; const tier = mesh(new THREE.CylinderGeometry(r + 0.5, r + 0.5, 0.6 * (k + 1), 48, 1, true, PI * 0.55, PI * 0.9), M.std(0x223060, { side: THREE.DoubleSide }), false, true); tier.position.y = 0.3 * (k + 1); arena.add(tier); for (let j = 0; j < 70 && n < 420; j++) { const a = PI * 0.6 + j / 70 * PI * 0.8; m4.makeTranslation(Math.sin(a) * r, 0.6 * (k + 1) + 0.35, Math.cos(a) * r); im.setMatrixAt(n, m4); im.setColorAt(n, col.setHSL(RR(0, 1), 0.6, RR(0.4, 0.7))); n++; } }
  im.count = n;
  for (let k = 0; k < 6; k++) { const s = glowSprite(0xe8f0ff, 3, TEX.glowWhite, arena); s.position.set(-9 + k * 3.6, 11, -8); s.material.opacity = 0.5; }
}
const arenaFill = new THREE.PointLight(0xe8f0ff, 24, 20, 1.2); arenaFill.position.set(0, 9, 5); arena.add(arenaFill);
const banner2000 = makeBoard(4.2, 1.5, (g, w, h) => { g.fillStyle = "#14213d"; g.fillRect(0, 0, w, h); signText(g, "2000", w / 2, h / 2 + 10, h * 0.78, "#ffd23f", "#000"); }, { frameMat: MAT.gold, glow: 0.7, parent: arena });
banner2000.position.set(0, 5.9, -9.5);
const olySign = makeBoard(4.4, 0.8, (g, w, h) => { g.fillStyle = "#ffd23f"; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 60); g.fill(); g.lineWidth = 12; g.strokeStyle = "#14213d"; g.stroke(); signText(g, "OLYMPIC SPORT!", w / 2, h / 2 + 6, h * 0.5, "#14213d", null); }, { frame: false, glow: 0.6, transparent: true, parent: arena });
olySign.position.set(0, 7.85, -9.4);
const trA = makeTramp({ parent: arena, w: 4.3, l: 2.2, gap: 0.35, h: 1.15, tube: 0.06, frameMat: M.std(0x8a8a90, { metalness: 0.6, roughness: 0.3 }), matMat: MAT.webbing, pads: M.std(0xc8302a, { roughness: 0.6 }), links: [["spring", MAT.steel, 0.02]] });
const flipG = new THREE.Group(); arena.add(flipG);
const gym = makeStick({ shirt: 0x2a4ae0, belt: 0xffd23f, hat: "hair", hatColor: 0x2a1a10, shoes: 0xf2f2f2, faceBase: { browCol: "#2a1a10" } }); scene.remove(gym.root); flipG.add(gym.root);
const confetti = makePuffs(24, TEX.glowWhite, 0xffe080, THREE.AdditiveBlending); adopt(confetti, arena);

// ================================================================== story times
const tBounced = wt("bounced", 1), tKang1 = wt("kangaroo", 1);
const tNet2 = wt("net", 2);
const t1930 = wt("1930s", 3);
const tGeorge4 = wt("george", 4), tTrapeze = wt("trapeze", 4), tFly = wt("fly", 4);
const tFall = wt("fall", 5), tNet6 = wt("net", 6), tBounce6 = wt("bounce", 6), tUp6 = wt("up", 6);
const tThinks = wt("thinks", 7), tShow = wt("show", 8), tWhat = wt("what", 8);
const tDrags = wt("drags", 9), tGarage9 = wt("garage", 9);
const tBuilds = wt("builds", 10), tFrame = wt("frame", 10), tStretch = wt("stretches", 10), tJumps = wt("jumps", 10);
const tThud = wt("thud", 11), tStiff = wt("stiff", 11), tBarely = wt("barely", 11);
const tRubber = wt("rubber", 12), tTires = wt("tires", 12);
const tBoing = wt("boing", 13), tDoor = wt("door", 13);
const tNames = wt("names", 14), tTramp14 = wt("trampoline", 14), tSpanish = wt("spanish", 14), tDiving = wt("diving", 14);
const tNobody = wt("nobody", 15), tBuy = wt("buy", 15);
const tYears = wt("years", 16), tCraziest = wt("craziest", 16);
const tRents = wt("rents", 17), tKang17 = wt("kangaroo", 17);
const tSide = wt("side", 18);
const tIs = wt("is", 19), tKang19 = wt("kangaroo", 19);
const tPhotos = wt("photos", 20), tEvery = wt("everywhere", 20), tAnd20 = wt("and", 20), tOrders = wt("orders", 20), tPouring = wt("pouring", 20);
const t2000 = wt("2000", 21), tOly = wt("olympic", 21), tSport = wt("sport", 21);
const tBest22 = wt("best", 22);
const tCaught = wt("caught", 23), tAcrobat = wt("acrobat", 23);
// cuts (each lands on a whoosh cue)
const C_B = LS(2) - 0.12, C_C = LS(3) - 0.05, C_D = LS(4) - 0.1, C_E = LS(5) - 0.1, C_G = LS(7) - 0.1;
const C_H = LS(9) - 0.1, C_I = LS(10) - 0.1, C_K = LS(12) - 0.1, C_L = tBoing - 0.28, C_M = LS(14) - 0.1, C_N = LS(15) - 0.1;
const C_O = LS(16) - 0.12, C_Q = LS(18) - 0.1, C_R = LS(19) - 0.13, C_S = LS(20) - 0.1, C_S2 = tAnd20 - 0.04;
const C_T = LS(21) - 0.12, C_U = LS(22) - 0.1, C_V = LS(23) - 0.13;
// acrobat falls
const tRel1 = tFall - 0.12, tLand1 = tNet6 - 0.05;
const tLand2 = tCaught - 0.05, tRel2 = tLand2 - 1.25;

// ================================================================== circus helpers
function circusBase(t) {
  hidePool(sparkle); bulb.visible = false;
  crowdC.forEach((c, i) => { const { x, k, ph } = c.userData; const s = SEAT(k); const cheer = Math.max(0, Math.sin(t * 2 + ph)) * 0.2; poseAt(c, V(x, s.y, s.z), PI, { ...SITP, lh: [-0.3, 0.62 + cheer, 0.3], rh: [0.3, 0.62 + cheer * 1.5, 0.3], nod: 0.15, turn: 0.1 * Math.sin(t * 0.7 + ph) }); face(c, t, ph, { mouth: (i + Math.floor(t * 2)) % 3 ? "smile" : "o", eyes: "dot" }); });
}
// acrobat on the trapeze or falling; tRel/tLand pick the fall
function acroAt(t, tRel, tLand) {
  const th = swingAt(t, tRel);
  swingG.rotation.z = t < tRel ? th : swingAt(Math.min(t, tRel + 2.0), tRel) * Math.max(0, 1 - (t - tRel) / 3);
  if (t < tRel) {
    const p = V(0, -ACRO_HANG, 0).applyAxisAngle(V(0, 0, 1), th).add(ANCHOR);
    acro.root.visible = true; acro.root.position.copy(p); acro.root.rotation.set(0, 0, th); acro.root.updateMatrixWorld(true);
    const kick = Math.sin(SW_W * (t - tRel) + 0.6);
    acro.pose(P({ lh: [-0.16, 2.12, 0.0], rh: [0.16, 2.12, 0.0], lf: [-0.1, 0.05, 0.12 + 0.25 * kick], rf: [0.1, 0.05, 0.12 + 0.25 * kick], kpoleL: [0, 0, 1], kpoleR: [0, 0, 1], nod: 0.1 }));
    face(acro, t, 0.4, { eyes: "happy", mouth: "grin", brow: 0.4 });
    netSheet.userData.dip([]);
    return;
  }
  const y0 = ANCHOR.y - ACRO_HANG;
  const fb = fallBounce(t, tRel, tLand, y0, NET_Y, [[0.32, 0.75, 2.1], [0.24, 0.4, 0.8], [0.2, 0.2, 0.25]]);
  const dx = 1.1 * (1 - Math.exp(-(t - tRel) * 2.2));
  acro.root.visible = true; acro.root.position.set(dx, fb.y, 0); acro.root.rotation.set(0, 0, fb.falling ? 0.12 * Math.sin((t - tRel) * 3) : 0); acro.root.updateMatrixWorld(true);
  if (fb.falling) acro.pose(P({ lh: [-0.62, 1.75, 0.1], rh: [0.62, 1.75, 0.1], lf: [-0.22, 0.1, 0.1], rf: [0.22, 0.02, -0.05], nod: -0.1 }));
  else acro.pose(P(bouncePose(fb.air ? fb : { air: false, k: fb.k })));
  face(acro, t, 0.4, fb.falling ? { eyes: "wide", mouth: "o", brow: 0.9 } : { eyes: "happy", mouth: "grin", brow: 0.5, blush: true });
  netSheet.userData.dip(fb.dip > 0.001 ? [[dx, 0, fb.dip, 1.1]] : []);
}
function georgeSeat(t, f, look = 0) {
  const s = SEAT(GEO_SEAT.k);
  poseAt(george, V(GEO_SEAT.x, s.y, s.z), PI, { ...SITP, lean: 0.12, nod: look, ...(f.pose || {}) });
  face(george, t, 0.2, f.face);
}
const CW = (x, y, z) => V(x, y, z);

// ================================================================== A / U: George + kangaroo bounce (park)
const PW = (x, y, z) => PP.clone().add(V(x, y, z));
const GX = -0.85, KX = 0.85;
function duoScene(t, t0, per, h, ex = "happy") {
  parkBase(t);
  const a = hop(t, t0, per, h), b = hop(t, t0 + 0.04, per, h * 1.08);
  poseAt(gA, V(GX, trP.top + a.y, 0.1), 0.15, bouncePose(a));
  face(gA, t, 0.3, a.air ? { eyes: "happy", mouth: "grin", brow: 0.6 } : { eyes: "squint", mouth: "teeth", brow: 0.3 });
  roo.root.visible = true; roo.root.position.set(KX, trP.top + b.y, 0.1); roo.root.rotation.set(0, -0.2, 0);
  roo.pose(b.air ? 0 : b.k, b.air ? Math.sin(PI * b.v) : 0, ex);
  trP.sheet.userData.dip([a.dip > 0 ? [GX, 0.1, a.dip, 0.7] : [GX, 0.1, 0.02, 0.7], b.dip > 0 ? [KX, 0.1, b.dip, 0.7] : [KX, 0.1, 0.02, 0.7]]);
  return { a, b };
}
function parkBase(t) {
  [gA, lady, ...photogs].forEach((c) => (c.root.visible = false));
  roo.root.visible = false; cameras.forEach((c) => (c.visible = false)); paper.visible = false; envs.forEach((e) => (e.visible = false)); pile.visible = false;
  hidePool(parkSpark); flashLight.intensity = 0; crateDoor.rotation.x = 0; crate.visible = true;
  crowdP.forEach((c, i) => { const { x, z, ph } = c.userData; const w = Math.max(0, Math.sin(t * 5 + ph)); poseAt(c, V(x, 0, z), 0.1 * Math.sin(ph), { rh: [0.3, 1.2 + 0.8 * w, 0.15], lh: [-0.3, 0.98 + 0.4 * Math.max(0, Math.sin(t * 4 + ph * 2)), 0.1], hipY: 0.78 + 0.03 * w }); face(c, t, ph, { mouth: i % 2 ? "grin" : "o", eyes: i % 3 ? "happy" : "wide", brow: 0.5 }); });
  trP.sheet.userData.dip([]);
}
const BOUNCE_T0 = tBounced - 0.2 - 0.9 * 2;
const rigA = makeRig([
  { t: 0, c: FR(PW(0, 2.5, 0), 7.0, 12, 10, 48) },
  { t: C_B, c: FR(PW(0, 2.4, 0), 6.2, 4, 7, 48) },
]);
function setupA(t) { duoScene(t, BOUNCE_T0, 0.9, 1.25, t > tKang1 - 0.4 ? "wide" : "happy"); return { ...rigA(t), mood: "park", center: PW(0, 0, 0), shadow: 9 }; }

// ================================================================== B: the circus safety net
const rigB = makeRig([
  { t: C_B - 0.2, c: FR(CW(1.5, 1.3, 0.5), 3.0, 30, 22, 46) },
  { t: tNet2 - 0.6, c: FR(CW(0.5, 3.8, 0), 9.5, 18, 5, 50) },
  { t: C_C + 0.3, c: FR(CW(0.2, 5.2, 0), 10.5, 14, 4, 50) },
]);
function setupB(t) { circusBase(t); acroAt(t, tRel1, tLand1); georgeSeat(t, { face: { eyes: "dot", mouth: "o" } }, -0.3); return { ...rigB(t), mood: "tent", center: CW(0, 0, 2), shadow: 11 }; }

// ================================================================== C: outside the tent, Iowa, the 1930s
const IW = (x, y, z) => IP.clone().add(V(x, y, z));
const rigC = makeRig([
  { t: C_C - 0.2, c: FR(IW(0.4, 3.6, -1), 19, 10, 15, 48) },
  { t: C_D + 0.2, c: FR(IW(0.5, 2.6, 1.5), 12.5, 6, 8, 48) },
]);
function setupC(t) {
  const sp = popIn(t, t1930 - 0.05, 0.3); iowaSign.scale.setScalar(Math.max(0.01, sp));
  walkers.forEach((w, i) => { const s = (t - C_C) * 1.05 + i * 0.7; const pos = V(-1.2 + i * 1.2 + Math.sin(i) * 0.3, 0, 6.5 + i * 0.8 - s); poseAt(w, pos, PI, walkPose(s / 0.95 * PI)); face(w, t, i, { mouth: "smile" }); });
  return { ...rigC(t), mood: "iowa", center: IW(0, 0, 0), shadow: 14 };
}

// ================================================================== D: George in the stands watches the trapeze
const GW = () => { const s = SEAT(GEO_SEAT.k); return V(GEO_SEAT.x, s.y, s.z); };
const rigD = makeRig([
  { t: C_D - 0.1, c: FR(GW().add(V(0, 1.55, 0)), 2.7, 196, 4, 44) },
  { t: tTrapeze - 0.2, c: FR(GW().add(V(0, 1.75, 0)), 3.0, 205, 10, 44) },
  { t: tTrapeze + 0.45, c: FR(CW(0, 6.3, 0), 8.6, 24, -12, 52) },
  { t: C_E + 0.2, c: FR(CW(0.2, 6.0, 0), 8.0, 22, -12, 52) },
]);
function setupD(t) {
  circusBase(t); acroAt(t, tRel1, tLand1);
  const follow = Math.sin(SW_W * (t - tRel1)) * 0.5;
  georgeSeat(t, { face: { eyes: t > tTrapeze ? "wide" : "dot", mouth: t > tTrapeze ? "o" : "smile", brow: 0.6, look: { x: follow, y: -0.6 } }, pose: { turn: -follow * 0.6, lh: [-0.25, 0.9, 0.3], rh: [0.25, 0.9, 0.3] } }, -0.45);
  return { ...rigD(t), mood: "tent", center: CW(0, 0, 3), shadow: 11 };
}

// ================================================================== E: the fall + the bounce (one shot)
const rigE = makeRig([
  { t: C_E - 0.2, c: FR(CW(0, 5.9, 0), 7.8, 22, -12, 52) },
  { t: tRel1, c: FR(CW(0.1, 5.4, 0), 7.2, 20, -10, 52) },
  { t: tLand1 - 0.3, c: FR(CW(0.8, 2.6, 0), 6.0, 24, 10, 50) },
  { t: tLand1 + 0.15, c: FR(CW(0.9, 1.9, 0), 5.6, 26, 12, 50) },
  { t: tBounce6 + 0.35, c: FR(CW(1.0, 3.0, 0), 6.6, 24, 8, 50) },
  { t: C_G + 0.2, c: FR(CW(1.0, 2.4, 0), 6.4, 22, 8, 50) },
]);
function setupE(t) { circusBase(t); acroAt(t, tRel1, tLand1); georgeSeat(t, { face: { eyes: "wide", mouth: "o" } }); return { ...rigE(t), mood: "tent", center: CW(0, 0, 2), shadow: 11 }; }

// ================================================================== G: George thinks: what if the bounce WAS the show?
const rigG = makeRig([
  { t: C_G - 0.1, c: FR(GW().add(V(0, 1.55, 0)), 2.6, 192, 2, 42) },
  { t: tShow, c: FR(GW().add(V(-0.15, 1.85, 0)), 2.7, 186, 4, 42) },
  { t: C_H + 0.2, c: FR(GW().add(V(-0.15, 1.9, 0)), 2.6, 184, 4, 42) },
]);
function setupG(t) {
  circusBase(t); acroAt(t, tRel1, tLand1);
  const idea = t > tShow - 0.1;
  const fb = fallBounce(t, tRel1, tLand1, ANCHOR.y - ACRO_HANG, NET_Y, [[0.32, 0.75, 2.1], [0.24, 0.4, 0.8], [0.2, 0.2, 0.25]]);
  const ly = clamp((fb.y - 2.5) / 3, -1, 1);
  georgeSeat(t, { face: idea ? { eyes: "big", mouth: "grin", brow: 0.9, blush: true } : t > tThinks ? { eyes: "squint", mouth: "smirk", brow: -0.2, oneBrow: true, look: { x: 0.3, y: -0.5 } } : { eyes: "dot", mouth: "o", look: { x: 0.2, y: -0.5 + ly * 0.3 } }, pose: t > tThinks && !idea ? { rh: [0.12, 1.62, 0.28] } : idea ? { rh: [0.3, 1.6, 0.2], lh: [-0.3, 1.6, 0.2], hipY: 0.66 } : {} }, -0.15);
  if (idea) { const p = popIn(t, tShow - 0.1, 0.3); bulb.visible = true; bulb.scale.setScalar(Math.max(0.01, p)); bulb.position.copy(GW()).add(V(-0.5, 2.35, -0.1)); burst(sparkle, t, tShow - 0.05, bulb.position.clone(), { life: 1.0, spread: 0.7, rise: 0.3, size: 0.12, op: 1, stagger: 0.4 }); }
  return { ...rigG(t), mood: "tent", center: CW(0, 0, 5), shadow: 8 };
}

// ================================================================== garage helpers
const GA = (x, y, z) => GP.clone().add(V(x, y, z));
function garageBase(t) {
  [georgeG, neighbor].forEach((c) => (c.root.visible = false));
  scrap.visible = roll.visible = brush.visible = false; hidePool(dust);
  trG.g.visible = true; trG.frame.forEach((f) => { f.visible = true; f.scale.setScalar(1); });
  trG.sheet.visible = true; trG.sheet.scale.set(1, 1, 1); trG.sheet.position.x = 0; trG.sheet.userData.dip([]);
  trG.links.rope.forEach((r) => (r.visible = true)); trG.links.rubber.forEach((r) => (r.visible = false));
  looseTires.forEach((x) => (x.visible = true)); cutTire.visible = false;
  nameSign.visible = nameStake.visible = false; spanish.visible = diveBoard.visible = false; saleSign.visible = saleStake.visible = false;
}

// H: dragging scrap iron + canvas into the garage (camera inside, looking out)
const rigH = makeRig([
  { t: C_H - 0.2, c: cam(GA(0.4, 1.5, -4.4), GA(0, 1.25, 1.5), 50) },
  { t: C_I + 0.2, c: cam(GA(0.6, 1.6, -4.2), GA(0, 1.3, -0.4), 46) },
]);
function setupH(t) {
  garageBase(t); trG.g.visible = false;
  const u = clamp((t - (C_H - 0.2)) / (C_I - C_H + 0.3)); const z = lerp(3.8, -1.8, easeIO(u) * 0.6 + u * 0.4);
  const ph = (3.8 - z) / 0.85 * PI;
  const p = walkPose(ph, 0.9);
  poseAt(georgeG, V(-0.2, 0, z), PI, { ...p, lean: 0.2, rh: [0.28, 0.75, -0.42], lh: [-0.22, 1.42, 0.05] });
  georgeG.root.updateMatrixWorld(true);
  const hr = local(georgeG.handWorld("r"), garage);
  scrap.visible = true; scrap.position.set(hr.x + 0.05, 0.0, hr.z + 1.15); scrap.rotation.set(-0.3, 0.05 * Math.sin(t * 3), 0);
  const hl = local(georgeG.handWorld("l"), garage);
  roll.visible = true; roll.position.copy(hl).add(V(0, 0.06, 0)); roll.rotation.set(0, 0, PI / 2);
  burst(dust, t, C_H, V(hr.x, 0.1, hr.z + 2.0), { life: 1.0, spread: 0.6, rise: 0.3, size: 0.35, op: 0.4, stagger: 1.8 });
  face(georgeG, t, 0.2, { eyes: "squint", mouth: "teeth", brow: -0.5, sweat: true });
  return { ...rigH(t), mood: "garage", center: GA(0, 0, 0), shadow: 8 };
}
const local = (o, set) => o.clone().sub(set.position);

// I+J: builds the frame, stretches the canvas, jumps -> THUD
const GBX = -1.75;
// I1 builds the frame (push in), I2 stretches the canvas (close, push), I3 climbs + jumps, J the THUD (zoom cut)
const C_I2 = tStretch - 0.12, C_I3 = tJumps - 0.4, C_J = tThud - 0.1;
const rigI1 = makeRig([
  { t: C_I - 0.1, c: FR(GA(-1.0, 1.0, TR_Z), 5.6, 38, 16, 46) },
  { t: C_I2 + 0.1, c: FR(GA(-1.1, 1.05, TR_Z), 4.2, 30, 14, 44) },
]);
const rigI2 = makeRig([
  { t: C_I2 - 0.1, c: FR(GA(-1.5, 1.05, TR_Z + 0.1), 3.6, 66, 18, 44) },
  { t: C_I3 + 0.1, c: FR(GA(-1.4, 1.1, TR_Z + 0.1), 2.9, 56, 16, 42) },
]);
const rigI3 = makeRig([
  { t: C_I3 - 0.1, c: FR(GA(-0.5, 1.35, TR_Z), 5.6, -16, 10, 46) },
  { t: C_J + 0.1, c: FR(GA(-0.1, 1.55, TR_Z), 4.6, -6, 9, 46) },
]);
const rigJ = makeRig([
  { t: C_J - 0.1, c: FR(GA(-0.1, 1.7, TR_Z), 3.6, 14, 2, 44) },
  { t: tStiff, c: FR(GA(-0.1, 1.85, TR_Z), 3.3, 10, 4, 44) },
  { t: C_K + 0.2, c: FR(GA(-0.1, 1.95, TR_Z), 3.0, 4, 5, 44) },
]);
const garageI = (rig, t, fx) => { iScene(t); const c = rig(t); return { ...(fx ? fx(c) : c), mood: "garage", center: GA(0, 0, TR_Z), shadow: 7 }; };
const setupI1 = (t) => garageI(rigI1, t, (c) => zoomIn(c, t, C_I, 0.18));
const setupI2 = (t) => garageI(rigI2, t, (c) => whip(c, t, C_I2, 1, 0.3));
const setupI3 = (t) => garageI(rigI3, t, (c) => whip(c, t, C_I3, -1, 0.3));
const setupJ = (t) => garageI(rigJ, t, (c) => punch(zoomIn(c, t, C_J, 0.45, 0.2), t, tThud, 0.08, 0.1));
function iScene(t) {
  garageBase(t);
  // the frame pops in, bar by bar
  trG.frame.forEach((f, i) => { const p = popIn(t, tBuilds - 0.05 + i * 0.07, 0.25); f.visible = p > 0.01; f.scale.setScalar(Math.max(0.01, p)); });
  const st = easeOut(sstep(tStretch - 0.15, tStretch + 0.75, t));
  trG.sheet.visible = st > 0.01; trG.sheet.scale.set(Math.max(0.01, st), 1, 1); trG.sheet.position.x = -1.3 * (1 - st);
  trG.links.rope.forEach((r, i) => (r.visible = st > 0.98 && (i % 3 === 0 || t > tStretch + 0.9)));
  const onMat = sstep(tJumps - 0.55, tJumps - 0.15, t);
  if (onMat <= 0) {
    // building: standing at the -x side, hands on the frame / pulling canvas
    const pull = st > 0 && st < 1 ? Math.sin(t * 12) * 0.05 : 0;
    poseAt(georgeG, V(GBX - 0.15, 0, TR_Z + 0.1), PI / 2, { lean: 0.3, nod: 0.05, hipY: 0.74, lh: [-0.25, 0.75 + pull, 0.45], rh: [0.25, 0.75 - pull, 0.45] });
    face(georgeG, t, 0.2, t < tStretch ? { eyes: "squint", mouth: "smirk", brow: -0.2 } : { eyes: "squint", mouth: "teeth", brow: -0.4 });
  } else {
    // climb up, jump (small hop), THUD, then a barely-bounce
    const x = lerp(GBX, -0.1, onMat);
    let y = trG.top * onMat + Math.sin(PI * onMat) * 0.25, pose = { lean: 0.1 }, dip = 0;
    let f = { eyes: "big", mouth: "grin", brow: 0.6 };
    if (t > tJumps - 0.15) {
      const jt = t - (tJumps - 0.15), up = 0.55;
      const tLandJ = tThud - 0.04 - (tJumps - 0.15);
      if (jt < tLandJ) { const v = jt / tLandJ; y = trG.top + up * 4 * v * (1 - v); pose = { ...bouncePose({ air: true, v }), lean: 0 }; }
      else {
        const lt = jt - tLandJ;
        const squash = Math.exp(-lt * 3) * Math.min(1, lt * 20);
        dip = 0.05 * squash;
        pose = { hipY: 0.78 - 0.3 * squash, lean: 0.22 * squash, nod: 0.1 * squash, lh: [-0.42, 0.85, 0.18], rh: [0.42, 0.85, 0.18] };
        y = trG.top - dip;
        f = { eyes: "squint", mouth: "teeth", brow: -0.7, sweat: true };
        if (t > tStiff - 0.1) f = { eyes: "dot", mouth: "frown", brow: -0.4, worry: true };
        // barely a bounce
        const bt = t - (tBarely + 0.25);
        if (bt > 0 && bt < 0.4) { y += 0.08 * Math.sin(PI * bt / 0.4); }
        if (t > tBarely + 0.3) f = { eyes: "squint", mouth: "wavy", brow: -0.3, worry: true };
      }
    }
    poseAt(georgeG, V(x, y, TR_Z + 0.05), lerp(PI / 2, 0.2, onMat), pose);
    face(georgeG, t, 0.2, f);
    trG.sheet.userData.dip(dip > 0.002 ? [[x, 0.05, dip, 0.5]] : []);
    if (t > tThud - 0.05) burst(dust, t, tThud - 0.05, V(x, trG.top, TR_Z), { life: 0.7, spread: 0.9, rise: 0.15, size: 0.3, op: 0.5, flatZ: 0.6 });
  }
}

// K: rubber strips cut from old tires
const rigK = makeRig([
  { t: C_K - 0.2, c: FR(GA(0.7, 0.85, TR_Z + 0.9), 3.6, 196, 24, 46) },
  { t: tTires, c: FR(GA(0.5, 0.9, TR_Z + 1.0), 2.8, 212, 20, 44) },
  { t: C_L + 0.2, c: FR(GA(0.4, 0.9, TR_Z + 1.1), 2.4, 218, 18, 42) },
]);
function setupK(t) {
  garageBase(t); cutTire.visible = true; looseTires[2].visible = false;
  const n = trG.links.rubber.length;
  trG.links.rubber.forEach((r, i) => { const p = popIn(t, lerp(tRubber - 0.1, tTires + 0.1, i / n), 0.18); r.visible = p > 0.01; r.scale.x = r.scale.z = Math.max(0.01, p); });
  trG.links.rope.forEach((r, i) => { r.visible = t < lerp(tRubber - 0.1, tTires + 0.1, i / trG.links.rope.length); });
  const work = Math.sin(t * 9);
  poseAt(georgeG, V(0.4, 0, TR_Z + 1.55), PI, { hipY: 0.52, lean: 0.12, nod: 0.05, kpoleL: [0, 0.3, 1], kpoleR: [0, 0.3, 1], lf: [-0.16, 0.04, 0.12], rf: [0.16, 0.04, 0.12], lh: [-0.2, 0.68 + 0.04 * work, 0.45], rh: [0.2, 0.68 - 0.04 * work, 0.45] });
  face(georgeG, t, 0.2, t > tTires ? { eyes: "smug", mouth: "smirk", brow: 0.3 } : { eyes: "squint", mouth: "teeth", brow: -0.2 });
  return { ...whip(rigK(t), t, C_K, 1, 0.3), mood: "garage", center: GA(0, 0, TR_Z), shadow: 7 };
}

// L: BOING - higher than the garage door
const BOING_T0 = tBoing - 0.12;
const rigL = makeRig([
  { t: C_L - 0.1, c: cam(GA(0.9, 0.9, 10.5), GA(0, 2.0, 1.8), 50) },
  { t: tBoing + 0.8, c: cam(GA(1.0, 1.1, 10.0), GA(0, 3.0, 1.8), 50) },
  { t: C_M + 0.2, c: cam(GA(1.2, 1.2, 9.6), GA(0, 2.9, 1.8), 50) },
]);
function setupL(t) {
  garageBase(t); trG.links.rope.forEach((r) => (r.visible = false)); trG.links.rubber.forEach((r) => (r.visible = true));
  const tt = Math.max(t, BOING_T0);
  const a = hop(tt, BOING_T0, 1.5, 2.45, 0.14, 0.4);
  const pre = t < BOING_T0 ? { y: -0.15 * sstep(C_L - 0.1, BOING_T0, t), air: false, k: 0.5 * sstep(C_L - 0.1, BOING_T0, t), dip: 0.15 * sstep(C_L - 0.1, BOING_T0, t) } : a;
  poseAt(georgeG, V(0, trG.top + pre.y, TR_Z), 0, bouncePose(pre));
  face(georgeG, t, 0.2, pre.air ? { eyes: "big", mouth: "shout", brow: 0.9 } : { eyes: "squint", mouth: "grin", brow: 0.4 });
  trG.sheet.userData.dip(pre.dip > 0.002 ? [[0, 0, pre.dip, 0.7]] : []);
  return { ...punch(zoomIn(rigL(t), t, C_L, 0.35, 0.22), t, tBoing - 0.02, 0.1, 0.1), mood: "garage", center: GA(0, 0, 2), shadow: 9 };
}

// M: names it the trampoline (Spanish: trampolín = diving board)
const rigM = makeRig([
  { t: C_M - 0.2, c: FR(GA(-2.2, 1.75, TR_Z + 0.4), 6.6, 4, 6, 46) },
  { t: tSpanish, c: FR(GA(-2.15, 1.95, TR_Z + 0.4), 7.0, 2, 6, 46) },
  { t: C_N + 0.2, c: FR(GA(-2.1, 2.0, TR_Z + 0.4), 7.1, 0, 6, 46) },
]);
function setupM(t) {
  garageBase(t); trG.links.rope.forEach((r) => (r.visible = false)); trG.links.rubber.forEach((r) => (r.visible = true));
  nameSign.visible = nameStake.visible = true;
  const pr = clamp((t - (tTramp14 - 0.35)) / 0.75);
  redrawBoard(nameSign, Math.round(pr * 10) / 10);
  const signL = local(nameSign.localToWorld(V(lerp(-0.95, 0.95, pr), 0, 0.05)), garage);
  const gp = V(-1.25, 0, TR_Z + 0.85);
  // left hand paints (sign is to his left, -x)
  georgeG.root.position.copy(gp); georgeG.root.rotation.set(0, -0.35, 0); georgeG.root.updateMatrixWorld(true);
  const inv = georgeG.root.matrixWorld.clone().invert();
  const target = garage.localToWorld(signL.clone()); const lh = target.clone().applyMatrix4(inv);
  const reach = pr < 1 && t > tNames - 0.2;
  poseAt(georgeG, gp, -0.35, { lh: reach ? lh.toArray() : [-0.3, 0.98, 0.15], rh: t > tDiving ? [0.38, 1.55, 0.25] : [0.3, 0.98, 0.05], turn: reach ? -0.35 : 0, nod: -0.05 });
  brush.visible = true; brush.position.copy(local(georgeG.handWorld("l"), garage)); brush.rotation.set(0, 0, reach ? 1.2 : 0.2);
  face(georgeG, t, 0.2, t > tSpanish ? { eyes: "happy", mouth: "grin", brow: 0.5, blush: true } : { eyes: "squint", mouth: "smirk", brow: 0.2 });
  const sp = popIn(t, tSpanish - 0.1, 0.3); spanish.visible = sp > 0.01; spanish.scale.setScalar(Math.max(0.01, sp) * 0.72);
  const dp = popIn(t, tDiving - 0.05, 0.3); diveBoard.visible = false && dp > 0.01;
  return { ...rigM(t), mood: "garage", center: GA(-1, 0, TR_Z), shadow: 7 };
}

// N: but nobody wants to buy one
const rigN = makeRig([
  { t: C_N - 0.2, c: FR(GA(1.2, 1.3, TR_Z + 2.3), 7.4, 28, 11, 46) },
  { t: C_O + 0.2, c: FR(GA(1.3, 1.35, TR_Z + 2.3), 6.8, 24, 10, 46) },
]);
function setupN(t) {
  garageBase(t); trG.links.rope.forEach((r) => (r.visible = false)); trG.links.rubber.forEach((r) => (r.visible = true));
  saleSign.visible = saleStake.visible = true; nameSign.visible = nameStake.visible = true; redrawBoard(nameSign, 1);
  const sad = sstep(tBuy - 0.1, tBuy + 0.3, t);
  poseAt(georgeG, V(0.9, 0, TR_Z + 1.7), 0.5, { lh: [-0.3, lerp(1.5, 0.95, sad), 0.25], rh: [0.32, lerp(1.2, 0.95, sad), 0.1], nod: 0.25 * sad, hipY: 0.78 - 0.02 * sad });
  face(georgeG, t, 0.2, sad > 0.5 ? { eyes: "dot", mouth: "frown", brow: -0.3, worry: true } : { eyes: "big", mouth: "grin", brow: 0.7 });
  const u = clamp((t - (C_N - 0.2)) / (C_O - C_N + 0.4)); const x = lerp(-2.5, 5.0, u);
  const shake = t > tNobody && t < tBuy + 0.6 ? 0.5 * Math.sin((t - tNobody) * 14) : 0;
  poseAt(neighbor, V(x, 0, TR_Z - 1.45), PI / 2, { ...walkPose(x / 0.85 * PI, 0.9), turn: -0.9 + shake, nod: -0.05 });
  face(neighbor, t, 0.6, { eyes: "squint", mouth: "flat", brow: -0.5 });
  return { ...rigN(t), mood: "garage", center: GA(1, 0, TR_Z + 2), shadow: 9 };
}

// ================================================================== O+P: years later, the crate, the kangaroo
const tDoorOpen = tRents + 0.05;
const KOUT0 = tKang17 - 0.3;
const rigO = makeRig([
  { t: C_O - 0.2, c: FR(PW(0.5, 1.6, 0.2), 8.8, 0, 10, 48) },
  { t: tCraziest, c: FR(PW(2.7, 1.3, 0.4), 5.8, -20, 7, 46) },
  { t: tRents, c: FR(PW(3.0, 1.2, 0.5), 5.5, -22, 6, 46) },
  { t: C_Q + 0.2, c: FR(PW(3.1, 1.2, 1.0), 5.2, -24, 6, 46) },
]);
function setupO(t) {
  parkBase(t);
  const tt = clamp((t - C_O) / (tCraziest - C_O));
  const gpos = vl(PW(0.6, 0, 1.6), PW(1.9, 0, 0.9), easeIO(tt)).sub(PP);
  const walking = tt < 1;
  poseAt(gA, gpos, walking ? 1.0 : 0.6, walking ? { ...walkPose(tt * 5 * PI) } : { lh: [-0.3, 0.98, 0.1], rh: t > tRents - 0.25 && t < tRents + 0.3 ? [0.5, 1.2, 0.3] : [0.3, 1.0, 0.05], nod: -0.05 });
  face(gA, t, 0.3, t > tKang17 ? { eyes: "happy", mouth: "grin", brow: 0.7 } : { eyes: "smug", mouth: "smirk", brow: 0.4, oneBrow: true });
  // crate rattles, then the door drops
  const rattle = t > tCraziest - 0.2 && t < tDoorOpen ? 0.03 * Math.sin(t * 40) : 0;
  crate.rotation.z = rattle; crate.position.y = Math.abs(rattle) * 0.5;
  const dOpen = easeIn(sstep(tDoorOpen, tDoorOpen + 0.35, t)); crateDoor.rotation.x = dOpen * PI / 2;
  // kangaroo: inside, then hops out
  roo.root.visible = t > tDoorOpen - 0.1;
  const out = clamp((t - KOUT0) / 0.55);
  const kp = vl(V(3.4, 0, -0.65), V(3.3, 0, 1.6), out);
  const hy = out > 0 && out < 1 ? 0.9 * Math.sin(PI * out) : 0;
  if (t > KOUT0 + 0.55) { const h2 = hop(t, KOUT0 + 0.55, 0.75, 0.35); kp.y = h2.y > 0 ? h2.y : 0; roo.pose(h2.air ? 0 : h2.k * 0.6, h2.air ? Math.sin(PI * h2.v) : 0, "happy"); }
  else { kp.y = hy; roo.pose(out > 0 ? 0 : 0.2, out > 0 ? Math.sin(PI * out) : 0, t > tDoorOpen ? "wide" : "smug"); }
  roo.root.position.copy(kp); roo.root.rotation.set(0, -0.15, 0);
  if (t > KOUT0) burst(parkSpark, t, KOUT0, PW(3.3, 1.2, 1.2), { life: 0.9, spread: 1.0, rise: 0.5, size: 0.12, op: 0.9, stagger: 0.4 });
  return { ...punch(punch(rigO(t), t, tDoorOpen, 0.12, 0.1), t, tKang17 - 0.05, 0.2, 0.12), mood: "park", center: PW(2, 0, 0), shadow: 9 };
}

// Q: side by side
const rigQ = makeRig([
  { t: C_Q - 0.2, c: FR(PW(0, 2.6, 0), 8.8, -22, 6, 48) },
  { t: C_R + 0.2, c: FR(PW(0, 2.6, 0), 8.0, -14, 5, 48) },
]);
function setupQ(t) { duoScene(t, tSide - 0.12 - 0.8, 0.8, 1.15); return { ...punch(zoomIn(rigQ(t), t, C_Q, 0.2, 0.2), t, wt("side", 18, "start", 1) - 0.1, 0.14, 0.1), mood: "park", center: PW(0, 0, 0), shadow: 9 }; }

// R: "Is that man jumping with a KANGAROO?!"
const LADY = V(-3.4, 0, 1.4), LADY_RY = 1.2;
const rigR = makeRig([
  { t: C_R - 0.2, c: cam(PW(-1.5, 1.95, 3.7), PW(-3.0, 1.8, 1.3), 46) },
  { t: C_S + 0.2, c: cam(PW(-1.7, 1.95, 3.3), PW(-3.1, 1.85, 1.35), 46) },
]);
function setupR(t) {
  duoScene(t, tSide - 0.12 - 0.8, 0.8, 1.15, "wide");
  const tk = talking(t, tIs, LE(19));
  poseAt(lady, LADY, LADY_RY, { rh: [0.32, 1.45, 0.45], lh: [-0.2, 1.62, 0.25], nod: -0.1, tilt: 0.1 });
  face(lady, t, 0.5, { eyes: t > tKang19 - 0.1 ? "big" : "wide", mouth: t > tKang19 - 0.1 ? "shout" : (tk || "o"), brow: 1 });
  return { ...punch(zoomIn(rigR(t), t, C_R, 0.25, 0.2), t, tKang19 - 0.08, 0.22, 0.1), mood: "park", center: PW(-1, 0, 0), shadow: 9 };
}

// S1: flashbulbs + the newspaper
const PH = [V(-2.0, 0, 2.6), V(2.3, 0, 2.4)];
const rigS = makeRig([
  { t: C_S - 0.2, c: cam(PW(-0.6, 1.5, 6.6), PW(-0.2, 1.6, 1.0), 48) },
  { t: C_S2 + 0.2, c: cam(PW(-0.5, 1.6, 6.0), PW(-0.1, 1.7, 1.0), 48) },
]);
function setupS(t) {
  duoScene(t, tSide - 0.12 - 0.8, 0.8, 1.15, "happy");
  const flashes = [tPhotos, tEvery, tEvery + 0.35];
  photogs.forEach((p, i) => {
    const ry = Math.atan2(-PH[i].x * 0.9, -PH[i].z);
    poseAt(p, PH[i], ry, { lh: [-0.12, 1.55, 0.32], rh: [0.12, 1.55, 0.32], nod: 0.05 });
    const cmr = cameras[i]; cmr.visible = true; cmr.position.copy(local(p.handWorld("r"), park)).add(V(-0.12 * Math.cos(ry), 0.05, 0.12 * Math.sin(ry))); cmr.rotation.set(0, ry, 0);
    const f = flashes.reduce((m, ft, k) => (k % 2 === i ? Math.max(m, Math.exp(-Math.max(0, t - ft) * 12) * (t > ft ? 1 : 0)) : m), 0);
    cmr.userData.flash.material.opacity = f; cmr.userData.flash.scale.setScalar(0.4 + 1.6 * f);
    face(p, t, i + 0.2, { eyes: f > 0.3 ? "closed" : "squint", mouth: "grin" });
  });
  const fl = flashes.reduce((m, ft) => Math.max(m, t > ft ? Math.exp(-(t - ft) * 12) : 0), 0);
  flashLight.intensity = 40 * fl; flashLight.position.set(0, 2.5, 3);
  const pp = popIn(t, tEvery + 0.15, 0.35);
  paper.visible = pp > 0.01; paper.scale.setScalar(Math.max(0.01, pp) * 0.85); paper.position.set(-0.15, 1.9, 3.0); paper.rotation.set(-0.05, 0.12, (1 - Math.min(1, pp)) * 6 + 0.04);
  return { ...punch(punch(rigS(t), t, tPhotos, 0.08, 0.08), t, tEvery + 0.15, 0.1, 0.1), mood: "park", center: PW(0, 0, 1), shadow: 9, flashFx: fl };
}

// S2: orders pour in
const rigS2 = makeRig([
  { t: C_S2 - 0.2, c: FR(PW(-0.2, 1.5, 1.6), 4.4, 12, 12, 48) },
  { t: C_T + 0.2, c: FR(PW(-0.2, 1.7, 1.6), 5.4, 8, 14, 48) },
]);
function setupS2(t) {
  parkBase(t);
  const fill = sstep(tOrders, C_T + 0.2, t);
  poseAt(gA, V(-0.2, 0, 1.6), 0.05, { lh: [-0.42, 1.7, 0.3], rh: [0.42, 1.7, 0.3], hipY: 0.78 });
  face(gA, t, 0.3, { eyes: "big", mouth: "grin", brow: 0.9, blush: true });
  envs.forEach((e, i) => {
    const { x, z, d, r } = e.userData; const t0 = tOrders - 0.25 + d * 1.2 + (i % 2) * 0.15; const u = (t - t0) / 0.85;
    if (u < 0) return; e.visible = true; const yEnd = 0.06 + fill * 0.3 * (1 - Math.abs(x) / 1.6);
    e.position.set(-0.2 + x, Math.max(yEnd, 4.6 - 4.6 * u * u), 1.6 + z); e.rotation.set(u < 1 ? Math.sin(u * 8 + r) * 0.8 : 0.1, r + u * 3, u < 1 ? Math.cos(u * 7 + r) * 0.6 : 0);
  });
  pile.visible = fill > 0.02; pile.scale.set(1.3 * fill + 0.01, 0.55 * fill + 0.01, 1.0 * fill + 0.01); pile.position.set(-0.2, 0, 2.2);
  return { ...rigS2(t), mood: "park", center: PW(0, 0, 1), shadow: 8 };
}

// ================================================================== T: 2000, an Olympic sport
const AW = (x, y, z) => AP.clone().add(V(x, y, z));
const GYM_T0 = t2000 - 0.9;
const rigT = makeRig([
  { t: C_T - 0.2, c: FR(AW(0, 3.8, -1), 9.6, 8, 4, 50) },
  { t: tOly, c: FR(AW(0, 4.4, -1.5), 9.4, 4, 6, 50) },
  { t: C_U + 0.2, c: FR(AW(0, 4.5, -1.5), 9.2, 2, 6, 50) },
]);
function setupT(t) {
  const h = hop(t, GYM_T0, 1.45, 3.3, 0.16, 0.45);
  const flip = h.air && h.n % 2 === 1 ? easeIO(sstep(0.15, 0.85, h.v)) : 0;
  flipG.position.set(0, trA.top + h.y + 1.05, 0); flipG.rotation.set(-flip * PI * 2, 0, 0);
  gym.root.position.set(0, -1.05, 0);
  const tuck = Math.sin(PI * flip);
  const base = h.air ? bouncePose(h, { arms: 1 - tuck }) : bouncePose(h);
  if (tuck > 0.05) Object.assign(base, { lf: [-0.12, 0.04 + 0.4 * tuck, 0.05 + 0.3 * tuck], rf: [0.12, 0.04 + 0.4 * tuck, 0.05 + 0.3 * tuck], kpoleL: [0, 0.4, 1], kpoleR: [0, 0.4, 1], lh: [-0.22, lerp(1.2, 0.75, tuck), 0.38 * tuck + 0.06], rh: [0.22, lerp(1.2, 0.75, tuck), 0.38 * tuck + 0.06] });
  gym.pose(P(base)); face(gym, t, 0.1, { eyes: tuck > 0.3 ? "closed" : "happy", mouth: "grin", brow: 0.4 });
  trA.sheet.userData.dip(h.dip > 0.002 ? [[0, 0, h.dip, 0.8]] : []);
  const bp = popIn(t, t2000 - 0.05, 0.35); banner2000.scale.setScalar(Math.max(0.01, bp));
  const op = popIn(t, tOly - 0.05, 0.35); olySign.visible = op > 0.01; olySign.scale.setScalar(Math.max(0.01, op));
  if (t > tSport) burst(confetti, t, tSport - 0.1, AW(0, 5.5, -2), { life: 1.6, spread: 4.0, rise: -1.0, size: 0.2, op: 1, stagger: 0.9 });
  else hidePool(confetti);
  return { ...rigT(t), mood: "arena", center: AW(0, 0, 0), shadow: 10 };
}

// ================================================================== U: the bounce was the best part all along (park, golden)
const rigU = makeRig([
  { t: C_U - 0.2, c: FR(PW(0, 2.65, 0), 8.0, -14, 8, 48) },
  { t: C_V + 0.2, c: FR(PW(0, 2.65, 0), 7.4, -4, 6, 48) },
]);
function setupU(t) { duoScene(t, tBest22 - 0.15 - 1.0, 1.0, 1.35); return { ...rigU(t), mood: "parkGold", center: PW(0, 0, 0), shadow: 9 }; }

// ================================================================== V: the net catches one falling acrobat (loop back)
const rigV = makeRig([
  { t: C_V - 0.2, c: FR(CW(0.2, 5.2, 0), 9.0, 16, -4, 50) },
  { t: tRel2, c: FR(CW(0.2, 4.6, 0), 8.6, 16, -2, 50) },
  { t: tLand2 - 0.2, c: FR(CW(0.9, 2.4, 0), 7.0, 14, 8, 50) },
  { t: tLand2 + 0.3, c: FR(CW(1.0, 2.5, 0), 6.8, 12, 9, 50) },
  { t: DUR, c: FR(CW(1.0, 3.2, 0), 7.6, 10, 8, 50) },
]);
function setupV(t) { circusBase(t); acroAt(t, tRel2, tLand2); georgeSeat(t, { face: t > tLand2 ? { eyes: "happy", mouth: "grin", brow: 0.6 } : { eyes: "wide", mouth: "o" } }, -0.3); return { ...rigV(t), mood: "tent", center: CW(0, 0, 2), shadow: 11 }; }

// ================================================================== segments + frame loop
const allSets = [circus, iowa, garage, park, arena];
window.__T = THREE;
const DBG = (f) => (t) => { const c = f(t); if (window.DBGCAM) Object.assign(c, window.DBGCAM()); return c; };
installFrames({
  segments: [
    { t0: -1, t1: C_B, show: [park], setup: DBG(setupA), push: 0.03 },
    { t0: C_B, t1: C_C, show: [circus], setup: DBG(setupB), push: 0.02 },
    { t0: C_C, t1: C_D, show: [iowa], setup: DBG(setupC), push: 0.02 },
    { t0: C_D, t1: C_E, show: [circus], setup: DBG(setupD), push: 0.02 },
    { t0: C_E, t1: C_G, show: [circus], setup: DBG(setupE), push: 0.02 },
    { t0: C_G, t1: C_H, show: [circus], setup: DBG(setupG), push: 0.04 },
    { t0: C_H, t1: C_I, show: [garage], setup: DBG(setupH), push: 0.03 },
    { t0: C_I, t1: C_I2, show: [garage], setup: DBG(setupI1), push: 0.03 },
    { t0: C_I2, t1: C_I3, show: [garage], setup: DBG(setupI2), push: 0.03 },
    { t0: C_I3, t1: C_J, show: [garage], setup: DBG(setupI3), push: 0.02 },
    { t0: C_J, t1: C_K, show: [garage], setup: DBG(setupJ), push: 0.02 },
    { t0: C_K, t1: C_L, show: [garage], setup: DBG(setupK), push: 0.03 },
    { t0: C_L, t1: C_M, show: [garage], setup: DBG(setupL), push: 0.02 },
    { t0: C_M, t1: C_N, show: [garage], setup: DBG(setupM), push: 0.03 },
    { t0: C_N, t1: C_O, show: [garage], setup: DBG(setupN), push: 0.03 },
    { t0: C_O - 0.25, t1: C_Q, show: [park], setup: DBG(setupO), flash: 0.4, push: 0.03 },
    { t0: C_Q, t1: C_R, show: [park], setup: DBG(setupQ), push: 0.02 },
    { t0: C_R, t1: C_S, show: [park], setup: DBG(setupR), push: 0.04 },
    { t0: C_S, t1: C_S2, show: [park], setup: DBG(setupS), push: 0.03 },
    { t0: C_S2, t1: C_T, show: [park], setup: DBG(setupS2), push: 0.03 },
    { t0: C_T - 0.25, t1: C_U, show: [arena], setup: DBG(setupT), flash: 0.4, push: 0.02 },
    { t0: C_U, t1: C_V, show: [park], setup: DBG(setupU), push: 0.02 },
    { t0: C_V, t1: DUR + 1, show: [circus], setup: DBG(setupV), push: 0.02 },
  ],
  allSets, flash: true,
  warm: [0.5, 4, 6, 9, 12, 14, 17, 19, 22, 25, 28, 30, 34, 37, 40, 43, 45, 47, 48.5, 51, 54, 57],
});
