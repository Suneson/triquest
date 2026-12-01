# render-fronts.py: for the machines an athlete stands on, which parts are in front of them, as a
# mask the size of the item's render (docs/ITEMS-3D.md, "Front layers").
#
# Same models, size, turn and camera as render-batch2.py, so the mask lies exactly on the render, and on
# its repaint, which keeps the render's outline. Instead of the lit model it draws white where the model
# is nearer the camera than a slice standing up through the middle of the machine (where the athlete
# runs, rows or rides) and black behind it. tools/cut-fronts.mjs cuts the item's picture with it: the
# handrails, the console and the front of the belt, drawn over the athlete by the base.
#
#   node tools/decode-glb.mjs art/items/glb <dec>
#   node tools/decode-glb.mjs "<MOSKE APP>/Items/z_GLB MODELS/levels" <dec levels>
#   ARGS="tools/render-items/rig.py|<dec>|<out>|<dec levels>" blender -b --python tools/render-items/render-fronts.py
#
# (Run it from PowerShell: Git Bash rewrites the paths in ARGS.) ONLY=<name>,<name> for some of them.
# Writes <out>/<name>-<a|b>-front.png.
import os, math
A = os.environ["ARGS"].split("|"); exec(open(A[0]).read())
RAW, OUT = A[1], A[2]
PPM = 420
# name: (model, size in metres, along, facing yaws a, b, the slice: metres towards the camera from the
# machine's middle). The treadmills' athlete stands 0.2 tiles behind the middle (js/core/placement.js
# RUNNER: u 1.5, v 1.8 on a 3 x 4 footprint, 1.9 m long), about 0.07 m further from the camera; the
# slice goes through their front, 0.13 m nearer than that, so the belt under their feet stays behind.
ITEMS = {
    'treadmill-t1': ('treadmill-t1', 1.9, 'h', (270, 0), 0.06),
    'treadmill-t2': ('treadmill-t2', 1.9, 'h', (270, 0), 0.06),
    'treadmill-t3': ('treadmill-t3', 1.9, 'h', (270, 0), 0.06),
}

def front_material(d, at):
    """White where a point is nearer the camera than the upright slice `at` metres in front of the middle."""
    m = bpy.data.materials.new('front'); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    geo = nt.nodes.new('ShaderNodeNewGeometry')
    dot = nt.nodes.new('ShaderNodeVectorMath'); dot.operation = 'DOT_PRODUCT'
    h = Vector((d.x, d.y, 0)).normalized()
    dot.inputs[1].default_value = (h.x, h.y, 0)
    gt = nt.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = at
    em = nt.nodes.new('ShaderNodeEmission')
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(geo.outputs['Position'], dot.inputs[0])
    nt.links.new(dot.outputs['Value'], gt.inputs[0])
    nt.links.new(gt.outputs['Value'], em.inputs['Color'])
    nt.links.new(em.outputs['Emission'], out.inputs['Surface'])
    return m

def front_pass(name, face, at):
    """The mask, from the camera setup() left: the model unlit, white in front of the slice, black behind."""
    sc = bpy.context.scene
    if 'floor' in sc.objects: bpy.data.objects.remove(sc.objects['floor'])
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    sc.cycles.samples = 16; sc.cycles.use_denoising = False
    sc.world.node_tree.nodes['Background'].inputs[1].default_value = 0
    for o in list(sc.objects):
        if o.type == 'LIGHT': bpy.data.objects.remove(o)
    bpy.context.view_layer.material_override = front_material(camera_dir(), at)
    render(f'{OUT}/{name}-{face}-front.png')

only = os.environ.get('ONLY')
for name, (model, size, axis, yaws, at) in ITEMS.items():
    if only and name not in only.split(','): continue
    for face, yaw in zip('ab', yaws):
        reset(); root, ms = load(f'{RAW}/{model}.glb')
        lo, hi = bounds(ms); ext = hi - lo
        s = size / (ext.z if axis == 'z' else max(ext.x, ext.y))
        root.scale = (s, s, s); bpy.context.view_layer.update()
        root.rotation_euler[2] = math.radians(yaw); ground(root, ms)
        setup(ms, px_per_unit=PPM, samples=16, shadow=False)
        front_pass(name, face, at)

# The levelled items (render-levels.py: the -lv1 model levelled, squared and turned as its pictures were;
# the higher levels are repaints of it, with its outline). Their models are a 4th path in ARGS, decoded
# from "<MOSKE APP>/Items/z_GLB MODELS/levels". cut-fronts.mjs lays lv1's mask on every level's picture.
LEVELLED = {'treadmill': 0.06}
if len(A) > 3:
    lv = open(os.path.join(os.path.dirname(A[0]), 'render-levels.py')).read()
    DEC = A[3]
    import shutil
    import numpy as np
    from mathutils import Matrix, Quaternion
    exec(lv[lv.index('PPM = 420'):lv.index("only = os.environ.get('ONLY')")])   # its ITEMS, VIEWS and helpers
    for base, at in LEVELLED.items():
        if only and base not in only.split(','): continue
        name = f'{base}-lv1'; size, axis, _ = ITEMS[name]
        src = f'{DEC}/{name}.glb'
        if not os.path.exists(src): print('no model', src); continue
        fix = None; skew = False
        for face, turn in zip('ab', VIEWS[base]):
            reset(); root, ms = load(src)
            root.rotation_mode = 'QUATERNION'
            if skew is False: skew = unskew(ms, name) if base in UNSKEW else None
            if skew is not None: apply_m(ms, skew)
            if fix is None: fix = straighten(root, ms, name)
            root.rotation_quaternion = Quaternion((0, 0, 1), math.radians(turn)) @ fix
            bpy.context.view_layer.update()
            lo, hi = bounds(ms); ext = hi - lo
            s = size / (ext.z if axis == 'z' else max(ext.x, ext.y))
            root.scale = (s, s, s); bpy.context.view_layer.update(); ground(root, ms)
            if base in FLATTEN: flatten(ms, name); ground(root, ms)
            setup(ms, px_per_unit=PPM, samples=16, shadow=False, map_sun=True)
            front_pass(name, face, at)
