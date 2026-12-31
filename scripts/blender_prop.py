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

def roadster():  # cute 1930s roadster body (wheels are added in Three.js so they can spin); length along +z, ~2.2 long
    red = mat("paint", (0.85, 0.06, 0.08), 0.25, 0.1); cream = mat("cream", (0.95, 0.86, 0.65), 0.4)
    chrome = mat("chrome", (0.9, 0.9, 0.92), 0.12, 1.0); dark = mat("seat", (0.12, 0.06, 0.04), 0.6)
    def part(op, loc, scale, m, sub=2, bev=0.0, rot=(0, 0, 0), **kw):
        op(location=loc, rotation=rot, **kw); o = bpy.context.object; o.scale = scale; paint(o, m)
        bpy.context.view_layer.objects.active = o; bpy.ops.object.transform_apply(scale=True)
        finish(o, bevel=bev, subsurf=sub); return o
    cube, cylr, sph = bpy.ops.mesh.primitive_cube_add, bpy.ops.mesh.primitive_cylinder_add, bpy.ops.mesh.primitive_uv_sphere_add
    part(cube, (0, 0.42, 0), (0.42, 0.18, 1.0), red, 2, 0.05)            # tub (x half-width, y half-height, z half-length)
    part(cube, (0, 0.55, 0.55), (0.34, 0.1, 0.45), red, 2, 0.04)          # hood
    part(cylr, (0, 0.5, 1.02), (0.3, 0.2, 0.06), chrome, 1, rot=(math.pi / 2, 0, 0))  # grille
    part(cube, (0, 0.54, -0.35), (0.36, 0.06, 0.3), dark, 1, 0.03)        # seat cushion
    part(cube, (0, 0.78, -0.62), (0.36, 0.22, 0.06), dark, 2, 0.03)       # seat back
    for sx in (-1, 1):
        for sz in (0.62, -0.62):                                          # mudguards: flattened half spheres over the wheels
            part(sph, (sx * 0.44, 0.38, sz), (0.16, 0.2, 0.3), cream, 1, segments=24, ring_count=12)
        part(sph, (sx * 0.24, 0.62, 1.0), (0.08, 0.08, 0.05), chrome, 1, segments=16, ring_count=8)  # headlights
    bpy.ops.object.select_all(action="SELECT"); bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]; bpy.ops.object.join()

PROPS = {"crate": crate, "roadster": roadster}

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for n in (sys.argv[1:] or PROPS):
        reset(); PROPS[n]()
        p = os.path.join(OUT, n + ".glb"); bpy.ops.export_scene.gltf(filepath=p, export_format="GLB", export_apply=True)
        print("wrote", p, os.path.getsize(p) // 1024, "KB")
