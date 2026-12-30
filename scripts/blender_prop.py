#!/usr/bin/env python3
"""Model props in Blender (bpy, CPU, headless) and export GLB for the Three.js scenes: assets/models/<name>.glb.

Blender gives what Three.js primitives can't: bevels, subdivision surfaces, booleans, curves and real
UV-unwrapped meshes. Add a builder per prop below; load in a scene with `await glbModel("<name>")`.
  python3 scripts/blender_prop.py            -> builds every prop in PROPS
  python3 scripts/blender_prop.py crate      -> just one
"""
import math, os, sys
import bpy
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "models")

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name, rgb, rough=0.6, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1); b.inputs["Roughness"].default_value = rough; b.inputs["Metallic"].default_value = metal
    return m

def paint(obj, m):  # one material on every face (booleans can leave empty slots behind)
    obj.data.materials.clear(); obj.data.materials.append(m)
    for p in obj.data.polygons: p.material_index = 0

def finish(obj, bevel=0.0, subsurf=0, smooth=True):
    if bevel: m = obj.modifiers.new("bevel", "BEVEL"); m.width = bevel; m.segments = 3
    if subsurf: m = obj.modifiers.new("sub", "SUBSURF"); m.levels = subsurf; m.render_levels = subsurf
    if smooth: bpy.context.view_layer.objects.active = obj; obj.select_set(True); bpy.ops.object.shade_auto_smooth()
    return obj

def crate():  # rounded wooden crate with plank grooves (boolean) - example prop
    bpy.ops.mesh.primitive_cube_add(size=0.5, location=(0, 0, 0.25)); c = bpy.context.object
    for z in (0.17, 0.33):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, z)); g = bpy.context.object; g.scale = (0.6, 0.6, 0.012)
        b = c.modifiers.new("groove", "BOOLEAN"); b.object = g; b.operation = "DIFFERENCE"
        bpy.context.view_layer.objects.active = c; bpy.ops.object.modifier_apply(modifier=b.name); bpy.data.objects.remove(g)
    paint(c, mat("wood", (0.55, 0.33, 0.16), 0.7)); finish(c, bevel=0.02)

PROPS = {"crate": crate}

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for n in (sys.argv[1:] or PROPS):
        reset(); PROPS[n]()
        p = os.path.join(OUT, n + ".glb"); bpy.ops.export_scene.gltf(filepath=p, export_format="GLB", export_apply=True)
        print("wrote", p, os.path.getsize(p) // 1024, "KB")
