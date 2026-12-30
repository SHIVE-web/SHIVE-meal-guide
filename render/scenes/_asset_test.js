// smoke test for the asset loaders: Poly Haven PBR brick + HDRI lighting, Blender GLB crate, softbox, puddle
import { THREE, V, scene, renderer, installFrames, MOODS, makeStick } from "../lib/core.js";
import { polyTex, polyHdri, glbModel, softbox, waterPuddle, setWaterTime } from "../lib/surface.js";
const set = new THREE.Group(); scene.add(set);
await polyHdri(scene, renderer, "sunflowers_puresky", { intensity: 0.5 });
const brick = await polyTex("brick_wall_001", [3, 1.5]);
const wall = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), brick); wall.position.set(0, 1.5, -1.5); wall.receiveShadow = true; set.add(wall);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), new THREE.MeshStandardMaterial({ color: 0xc9b89a, roughness: 0.7 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; set.add(floor);
for (const x of [-0.9, 0.9]) { const c = (await glbModel("crate")).scene; c.position.set(x, 0, -0.6); set.add(c); }

softbox(set, V(1.5, 3, 3.5), V(0, 1, 0), { w: 3, h: 2, intensity: 3 });
waterPuddle(set, V(0.6, 0, 1.3), 0.7, { seed: 4 });
installFrames({ allSets: [set], segments: [{ t0: 0, t1: 999, show: [set], setup: (t) => (setWaterTime(t), { pos: V(0.3, 1.6, 5.2), look: V(0, 1.0, 0), fov: 50, mood: "golden" }) }] });
