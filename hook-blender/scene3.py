"""HOOK v3 — painterly miniature 3D, reference style (bpy / Cycles headless).

A tiny cartoon GI leads an inflatable rubber tank on a leash across a golden field at dusk.
One continuous shot: low macro on the boots -> crane up and back to the wide reveal.

usage:  python scene3.py <outdir> <f0> <f1> <samples> <scale>
"""
import bpy, math, sys, os, random
from mathutils import Vector, Euler

outdir = sys.argv[1] if len(sys.argv) > 1 else 'frames3'
f0 = int(sys.argv[2]) if len(sys.argv) > 2 else 1
f1 = int(sys.argv[3]) if len(sys.argv) > 3 else 300
SAMPLES = int(sys.argv[4]) if len(sys.argv) > 4 else 8
SCALE = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0
os.makedirs(outdir, exist_ok=True)
random.seed(21)

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
COL = bpy.context.collection

# ---------------------------------------------------------------- materials
def pm(name, col, rough=0.9, metal=0.0, nscale=0, var=0.10, bump=0.10, emit=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    t = m.node_tree; p = t.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*col, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if 'Specular IOR Level' in p.inputs:
        p.inputs['Specular IOR Level'].default_value = 0.15
    if emit:
        p.inputs['Emission Color'].default_value = (*col, 1)
        p.inputs['Emission Strength'].default_value = emit
    if nscale:
        n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = nscale
        n.inputs['Detail'].default_value = 8.0; n.inputs['Roughness'].default_value = 0.6
        r = t.nodes.new('ShaderNodeValToRGB')
        r.color_ramp.elements[0].color = (col[0]*(1-var), col[1]*(1-var), col[2]*(1-var), 1)
        r.color_ramp.elements[1].color = (min(1,col[0]*(1+var)), min(1,col[1]*(1+var)), min(1,col[2]*(1+var)), 1)
        t.links.new(n.outputs['Fac'], r.inputs['Fac'])
        t.links.new(r.outputs['Color'], p.inputs['Base Color'])
        if bump:
            b = t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump
            t.links.new(n.outputs['Fac'], b.inputs['Height'])
            t.links.new(b.outputs['Normal'], p.inputs['Normal'])
    return m

INK = bpy.data.materials.new('ink'); INK.use_nodes = True
_it = INK.node_tree; _it.nodes.clear()
_geo = _it.nodes.new('ShaderNodeNewGeometry')
_e = _it.nodes.new('ShaderNodeEmission')
_e.inputs['Color'].default_value = (0.035, 0.028, 0.024, 1); _e.inputs['Strength'].default_value = 1.0
_tr = _it.nodes.new('ShaderNodeBsdfTransparent')
_mx = _it.nodes.new('ShaderNodeMixShader')
_o = _it.nodes.new('ShaderNodeOutputMaterial')
_it.links.new(_geo.outputs['Backfacing'], _mx.inputs['Fac'])
_it.links.new(_e.outputs[0], _mx.inputs[1])
_it.links.new(_tr.outputs[0], _mx.inputs[2])
_it.links.new(_mx.outputs[0], _o.inputs['Surface'])

PAL = {
    'sky_hi':  (0.24, 0.34, 0.52),
    'sky_lo':  (1.00, 0.58, 0.24),
    'ground':  (0.44, 0.31, 0.15),
    'road':    (0.60, 0.45, 0.25),
    'grass':   (0.58, 0.52, 0.20),
    'hill_far':(0.52, 0.44, 0.36),
    'hill_mid':(0.34, 0.28, 0.18),
    'tree':    (0.20, 0.24, 0.12),
    'barn':    (0.47, 0.20, 0.14),
    'roof':    (0.24, 0.20, 0.17),
    'rubber':  (0.30, 0.32, 0.16),
    'rubber_d':(0.19, 0.21, 0.11),
    'skin':    (0.93, 0.90, 0.84),
    'coat':    (0.26, 0.30, 0.16),
    'coat2':   (0.30, 0.22, 0.14),
    'helmet':  (0.32, 0.34, 0.18),
    'rope':    (0.62, 0.50, 0.30),
    'black':   (0.05, 0.05, 0.05),
    'cream':   (0.90, 0.85, 0.70),
}

def outline(obj, t=0.012):
    return obj  # ink lines come from Freestyle

def smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj

# ---------------------------------------------------------------- world
w = bpy.data.worlds.new('W'); S.world = w; w.use_nodes = True
t = w.node_tree; t.nodes.clear()
tc = t.nodes.new('ShaderNodeTexCoord')
sep = t.nodes.new('ShaderNodeSeparateXYZ')
mr = t.nodes.new('ShaderNodeMapRange')
mr.inputs['From Min'].default_value = -0.05
mr.inputs['From Max'].default_value = 0.62
r = t.nodes.new('ShaderNodeValToRGB')
r.color_ramp.elements[0].color = (*PAL['sky_lo'], 1)
r.color_ramp.elements[1].color = (*PAL['sky_hi'], 1)
e = r.color_ramp.elements.new(0.38); e.color = (0.98, 0.74, 0.44, 1)
bg = t.nodes.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = 1.35
wo = t.nodes.new('ShaderNodeOutputWorld')
t.links.new(tc.outputs['Generated'], sep.inputs[0])
t.links.new(sep.outputs['Z'], mr.inputs['Value'])
t.links.new(mr.outputs['Result'], r.inputs['Fac'])
t.links.new(r.outputs['Color'], bg.inputs['Color'])
t.links.new(bg.outputs[0], wo.inputs[0])

# ---------------------------------------------------------------- ground
def plane(size, loc, mat, name='p'):
    bpy.ops.mesh.primitive_plane_add(size=size, location=loc)
    o = bpy.context.object; o.name = name; o.data.materials.append(mat)
    return o

ground_mat = pm('ground', PAL['ground'], .95, 0, 6.0, .28, .18)
plane(600, (0, 0, 0), ground_mat, 'ground')

# road strip along X
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0.012))
road = bpy.context.object; road.scale = (220, 3.4, 1)
road.data.materials.append(pm('road', PAL['road'], .95, 0, 12.0, .22, .2))

# ---------------------------------------------------------------- hills (depth layers)
def ridge(z, y, scale, col, name, hmin=6, hmax=16):
    verts, faces = [], []
    n = 26
    for i in range(n + 1):
        x = (i / n - 0.5) * 320 * scale
        h = hmin + (hmax - hmin) * (0.5 + 0.5 * math.sin(i * 1.7 + z))
        h *= 0.8 + 0.4 * random.random()
        verts += [(x, y, z), (x, y, z + h)]
    for i in range(n):
        a = i * 2
        faces.append((a, a + 2, a + 3, a + 1))
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    ob = bpy.data.objects.new(name, me); COL.objects.link(ob)
    ob.data.materials.append(pm(name, col, .95, 0, 3.0, .12, 0))
    return ob

ridge(0, 74, 1.0, PAL['hill_far'], 'hillfar', 7, 15)
ridge(0, 46, 1.0, ('%s' % 'hillmid') and PAL['hill_mid'], 'hillmid', 5, 11)

# trees: rounded canopies on thin trunks
tree_mat = pm('tree', PAL['tree'], .9, 0, 22, .35, .3)
trunk_mat = pm('trunk', (0.18, 0.12, 0.08), .95, 0, 30, .2, .2)
for i in range(30):
    x = random.uniform(-56, 56); y = random.uniform(26, 58)
    h = random.uniform(3.2, 6.6); rr = random.uniform(0.9, 1.9)
    bpy.ops.mesh.primitive_cylinder_add(radius=0.13, depth=h * 0.55, location=(x, y, h * 0.27), vertices=6)
    tk = bpy.context.object; tk.data.materials.append(trunk_mat); outline(tk, 0.05)
    for k in range(2):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=rr * (1 - 0.28 * k), location=(x + random.uniform(-.3, .3), y, h * 0.55 + k * rr * 0.75),
                                            segments=14, ring_count=9)
        cn = bpy.context.object; cn.scale = (1.0, 1.0, 0.85)
        for pp in cn.data.polygons: pp.use_smooth = True
        cn.data.materials.append(tree_mat); outline(cn, 0.05)

# barn + roof
bpy.ops.mesh.primitive_cube_add(size=1, location=(-24, 44, 2.2))
barn = bpy.context.object; barn.scale = (7, 5, 4.4)
barn.data.materials.append(pm('barn', PAL['barn'], .92, 0, 14, .22, .25)); outline(barn, 0.07)
bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=5.6, radius2=0, depth=2.6,
                                location=(-24, 44, 5.7), rotation=(0, 0, math.radians(45)))
roof = bpy.context.object; roof.scale = (1.0, 0.72, 1.0)
roof.data.materials.append(pm('roof', PAL['roof'], .9, 0, 20, .2, .2)); outline(roof, 0.06)

# telegraph poles + wires
pole_mat = pm('pole', (0.26, 0.19, 0.12), .95, 0, 40, .2, .2)
pole_x = [-40, -26, -12, 2, 16, 30]
for x in pole_x:
    bpy.ops.mesh.primitive_cylinder_add(radius=0.11, depth=7.2, location=(x, 26, 3.6), vertices=7)
    p = bpy.context.object; p.data.materials.append(pole_mat); outline(p, 0.05)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, 26, 6.6))
    cb = bpy.context.object; cb.scale = (1.5, 0.12, 0.12)
    cb.data.materials.append(pole_mat); outline(cb, 0.04)

# fence posts along the road
for i in range(-16, 17):
    x = i * 3.0
    bpy.ops.mesh.primitive_cylinder_add(radius=0.075, depth=1.25, location=(x, 2.4, 0.6), vertices=6)
    fp = bpy.context.object; fp.data.materials.append(pole_mat); outline(fp, 0.03)

# ---------------------------------------------------------------- scatter: rocks, grass, bushes
rock_mat = pm('rock', (0.36, 0.29, 0.20), .95, 0, 9.0, .3, .45)
for i in range(90):
    x = random.uniform(-30, 30); y = random.uniform(-9, 22)
    if abs(y) < 2.2: continue
    s = random.uniform(0.10, 0.55)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=s, location=(x, y, s * 0.55))
    o = bpy.context.object
    o.scale = (1, random.uniform(0.7, 1.3), random.uniform(0.5, 0.9))
    o.rotation_euler = (random.uniform(0, 3), random.uniform(0, 3), random.uniform(0, 3))
    o.data.materials.append(rock_mat); outline(o, 0.02 + s * 0.02)

# grass: clumped tufts as one mesh
gv, gf = [], []
grass_mat = pm('grassblade', PAL['grass'], .9, 0, 90, .5, .1)
for c in range(2600):
    cx = random.uniform(-32, 32); cy = random.uniform(-9, 22)
    if abs(cy) < 2.0: continue
    n = random.randint(4, 8)
    for k in range(n):
        x = cx + random.uniform(-0.16, 0.16); y = cy + random.uniform(-0.16, 0.16)
        h = random.uniform(0.16, 0.52); wd = random.uniform(0.010, 0.022)
        lean = random.uniform(-0.5, 0.5); la = random.uniform(0, 6.28)
        tx, ty = math.cos(la) * lean * h, math.sin(la) * lean * h
        px, py = -math.sin(la) * wd, math.cos(la) * wd
        b = len(gv)
        gv += [(x - px, y - py, 0), (x + px, y + py, 0), (x + tx, y + ty, h)]
        gf.append((b, b + 1, b + 2))
for c in range(900):
    side = 1 if random.random() > 0.5 else -1
    cx = random.uniform(-32, 32); cy = side * random.uniform(2.0, 2.9)
    for k in range(random.randint(3, 6)):
        x = cx + random.uniform(-0.14, 0.14); y = cy + random.uniform(-0.14, 0.14)
        h = random.uniform(0.18, 0.55); wd = random.uniform(0.010, 0.020)
        lean = random.uniform(-0.5, 0.5); la = random.uniform(0, 6.28)
        tx, ty = math.cos(la) * lean * h, math.sin(la) * lean * h
        px, py = -math.sin(la) * wd, math.cos(la) * wd
        b = len(gv)
        gv += [(x - px, y - py, 0), (x + px, y + py, 0), (x + tx, y + ty, h)]
        gf.append((b, b + 1, b + 2))

gme = bpy.data.meshes.new('grass'); gme.from_pydata(gv, [], gf); gme.update()
gob = bpy.data.objects.new('grass', gme); COL.objects.link(gob)
gob.data.materials.append(grass_mat)

# clouds
cloud_mat = pm('cloud', (0.94, 0.86, 0.78), 1.0, 0, 3.0, .12, 0)
for i in range(9):
    cx = random.uniform(-70, 70); cy = random.uniform(90, 150); cz = random.uniform(14, 34)
    for k in range(random.randint(3, 5)):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=random.uniform(3.5, 7.0),
                                            location=(cx + random.uniform(-9, 9), cy, cz + random.uniform(-1.5, 1.5)),
                                            segments=14, ring_count=9)
        cl = bpy.context.object; cl.scale = (1.5, 1.0, 0.55)
        for pp in cl.data.polygons: pp.use_smooth = True
        cl.data.materials.append(cloud_mat)

# roadside signpost
bpy.ops.mesh.primitive_cylinder_add(radius=0.07, depth=2.0, location=(3.4, 2.0, 1.0), vertices=6)
sp = bpy.context.object; sp.data.materials.append(trunk_mat); outline(sp, 0.03)
bpy.ops.mesh.primitive_cube_add(size=1, location=(3.4, 1.94, 1.95))
sign = bpy.context.object; sign.scale = (1.3, 0.09, 0.5)
sign.data.materials.append(pm('sign', (0.80, 0.72, 0.52), .9, 0, 30, .18, .12)); outline(sign, 0.03)
bpy.ops.object.text_add(location=(2.78, 1.86, 1.82), rotation=(math.radians(90), 0, 0))
tx = bpy.context.object
tx.data.body = 'DUMMY CO.'
tx.data.size = 0.26
tx.data.extrude = 0.01
tx.data.materials.append(pm('stencil', (0.16, 0.13, 0.10), .9))

# ---------------------------------------------------------------- the inflatable tank
tank_parts = []
def tbox(size, loc, mat, rot=(0, 0, 0), bevel=0.05, sub=2):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = Vector(size); o.data.materials.append(mat)
    md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = 3
    sd = o.modifiers.new('s', 'SUBSURF'); sd.levels = sub; sd.render_levels = sub
    tank_parts.append(o); return o

def tcyl(rr, dd, loc, rot, mat, v=20):
    bpy.ops.mesh.primitive_cylinder_add(radius=rr, depth=dd, location=loc, rotation=rot, vertices=v)
    o = bpy.context.object; o.data.materials.append(mat)
    md = o.modifiers.new('b', 'BEVEL'); md.width = min(0.09, rr * 0.4); md.segments = 2
    tank_parts.append(o); return o

RUB = pm('rubber', PAL['rubber'], .62, 0, 26, .16, .35)
RUBD = pm('rubber_d', PAL['rubber_d'], .55, 0, 30, .16, .3)

tbox((2.35, 4.4, 0.95), (0, 0.1, 1.02), RUB, bevel=0.16, sub=2)          # hull
tbox((1.05, 1.35, 0.42), (0, -1.75, 1.05), RUB, rot=(math.radians(18), 0, 0), bevel=0.12)  # glacis bulge
tbox((1.05, 0.62, 0.55), (0, -2.35, 0.72), RUBD, bevel=0.14)             # front track lump L
tbox((1.05, 0.62, 0.55), (0.0, -2.35, 0.72), RUBD, bevel=0.14)
for sx in (-1, 1):
    tcyl(0.46, 4.1, (sx * 1.02, 0.05, 0.52), (math.radians(90), 0, 0), RUBD, 18)  # track tubes
    my = bpy.context.object; my.scale = (0.62, 1.0, 1.0)
tbox((1.55, 1.75, 0.40), (0, -0.25, 1.66), RUB, bevel=0.14)              # turret base
bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, location=(0, -0.35, 1.62), segments=22, ring_count=12)
dome = bpy.context.object; dome.scale = (0.78, 0.9, 0.52); dome.data.materials.append(RUB)
tank_parts.append(dome)
tcyl(0.22, 0.5, (0, -1.35, 1.52), (math.radians(90), 0, 0), RUBD, 14)     # mantlet
tcyl(0.10, 2.6, (0, -2.85, 1.52), (math.radians(90), 0, 0), RUB, 12)      # barrel
tcyl(0.14, 0.28, (0, -4.15, 1.52), (math.radians(90), 0, 0), RUBD, 12)    # muzzle
tcyl(0.20, 0.12, (0.34, 0.1, 2.06), (0, 0, 0), RUBD, 14)                  # hatch
tcyl(0.035, 1.1, (-0.6, 0.7, 2.3), (0, 0, 0), RUBD, 6)                    # aerial
for yy in (-1.7, -0.5, 0.75, 1.9):                                        # seams
    tbox((2.42, 0.06, 1.0), (0, yy, 1.02), RUBD, bevel=0.02, sub=1)

bpy.ops.object.select_all(action='DESELECT')
for o in tank_parts: o.select_set(True)
bpy.context.view_layer.objects.active = tank_parts[0]
bpy.ops.object.convert(target='MESH')
bpy.ops.object.join()
tank = bpy.context.object; tank.name = 'tank'
for p in tank.data.polygons: p.use_smooth = True
outline(tank, 0.035)
tank.location = (0.0, -1.2, 0.0)

# ---------------------------------------------------------------- cartoon GI
def pk(child, parent):
    """parent while keeping the child's world transform"""
    bpy.context.view_layer.update()
    child.parent = parent
    child.matrix_parent_inverse = parent.matrix_world.inverted()
    return child

def make_hero(name, coat_col, helmet_col, feet_col, root_loc=(0, 0, 0)):
    parts = {}
    root = bpy.data.objects.new(name, None); COL.objects.link(root)
    root.location = root_loc
    skin = pm(name + '_skin', PAL['skin'], .55, 0, 0, 0, 0)
    coat = pm(name + '_coat', coat_col, .85, 0, 30, .16, .2)
    helm = pm(name + '_helm', helmet_col, .7, 0, 20, .15, .25)
    blk = pm(name + '_blk', PAL['black'], .6)
    cream = pm(name + '_cream', PAL['cream'], .8, 0, 40, .1, .15)
    boot = pm(name + '_boot', feet_col, .8, 0, 30, .15, .2)

    def ball(r, loc, mat, scale=(1, 1, 1), seg=18, ring=12, sh=True):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=loc, segments=seg, ring_count=ring)
        o = bpy.context.object; o.scale = scale; o.data.materials.append(mat)
        if sh:
            for pp in o.data.polygons: pp.use_smooth = True
        return o

    # ---- body ----
    bpy.ops.mesh.primitive_cone_add(vertices=18, radius1=0.20, radius2=0.275, depth=0.56,
                                    location=(0, 0, 0.56))
    body = bpy.context.object; body.name = name + '_body'
    body.scale = (1.0, 0.84, 1.0); body.data.materials.append(coat)
    pk(body, root); parts['body'] = body

    bpy.ops.mesh.primitive_cylinder_add(radius=0.212, depth=0.06, location=(0, 0, 0.42), vertices=18)
    belt = bpy.context.object; belt.scale = (1.0, 0.86, 1.0)
    belt.data.materials.append(blk); pk(belt, root)

    bpy.ops.mesh.primitive_torus_add(major_radius=0.245, minor_radius=0.055, location=(0, 0, 0.82),
                                     major_segments=18, minor_segments=8)
    collar = bpy.context.object; collar.scale = (1.0, 0.88, 0.9)
    for pp in collar.data.polygons: pp.use_smooth = True
    collar.data.materials.append(pm(name + '_collar', PAL['cream'], .8, 0, 40, .1, .15))
    pk(collar, root)

    # ---- head ----
    HEAD_Z = 1.16
    head = ball(0.375, (0, 0, HEAD_Z), skin, (1.02, 0.95, 1.0), 30, 22)
    head.name = name + '_head'
    pk(head, root); parts['head'] = head

    F = -0.335           # face plane offset (front of the head, -Y)
    for sx in (-1, 1):
        pk(ball(0.135, (sx * 0.135, F - 0.015, HEAD_Z + 0.055), cream, (0.95, 0.62, 1.10), 18, 14), head)
        pk(ball(0.062, (sx * 0.140, F - 0.115, HEAD_Z + 0.045), blk, (1, 1, 1.02), 14, 12), head)
        pk(ball(0.021, (sx * 0.158, F - 0.160, HEAD_Z + 0.080), cream, (1, 1, 1), 8, 6), head)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(sx * 0.145, F - 0.055, HEAD_Z + 0.215))
        br = bpy.context.object; br.scale = (0.165, 0.045, 0.042)
        br.rotation_euler = (0, 0, math.radians(-11 * sx))
        br.data.materials.append(blk); pk(br, head)
        # moustache
        pk(ball(0.052, (sx * 0.070, F - 0.075, HEAD_Z - 0.175), blk, (1.35, 0.45, 0.30), 12, 8), head)

    pk(ball(0.055, (0, F - 0.085, HEAD_Z - 0.075), skin, (1, 1.05, 0.9), 12, 10), head)

    # ---- helmet ----
    helm_o = ball(0.40, (0, 0.012, HEAD_Z + 0.155), helm, (1.06, 1.10, 0.62), 26, 16)
    pk(helm_o, head)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.385, minor_radius=0.052,
                                     location=(0, 0.012, HEAD_Z + 0.085), major_segments=24, minor_segments=8)
    brim = bpy.context.object; brim.scale = (1.06, 1.12, 0.7)
    for pp in brim.data.polygons: pp.use_smooth = True
    brim.data.materials.append(helm); pk(brim, head)

    # ---- legs (origin at the hip) ----
    for sx, key in ((-1, 'legL'), (1, 'legR')):
        hip = Vector((sx * 0.135, 0, 0.36))
        bpy.ops.mesh.primitive_cylinder_add(radius=0.058, depth=0.38, location=(hip.x, hip.y, hip.z - 0.19), vertices=10)
        leg = bpy.context.object; leg.name = name + '_' + key
        leg.data.materials.append(blk)
        bpy.context.scene.cursor.location = hip
        bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
        pk(leg, root); parts[key] = leg
        bpy.ops.mesh.primitive_cube_add(size=1, location=(hip.x, hip.y - 0.07, hip.z - 0.40))
        ft = bpy.context.object; ft.scale = (0.135, 0.26, 0.10)
        ft.data.materials.append(boot); pk(ft, leg)

    # ---- arms (origin at the shoulder) ----
    for sx, key in ((-1, 'armL'), (1, 'armR')):
        sh = Vector((sx * 0.315, 0, 0.82))
        bpy.ops.mesh.primitive_cylinder_add(radius=0.05, depth=0.44, location=(sh.x, sh.y, sh.z - 0.22), vertices=10)
        arm = bpy.context.object; arm.name = name + '_' + key
        arm.data.materials.append(blk)
        bpy.context.scene.cursor.location = sh
        bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
        pk(arm, root); parts[key] = arm
        pk(ball(0.072, (sh.x, sh.y, sh.z - 0.46), skin, (1, 1, 1), 12, 8), arm)

    parts['root'] = root
    return parts

hero = make_hero('hero', PAL['coat'], PAL['helmet'], (0.22, 0.16, 0.10))
hero['root'].rotation_euler = (0, 0, math.radians(74))
hero2 = make_hero('hero2', PAL['coat2'], (0.28, 0.26, 0.20), (0.18, 0.13, 0.09), (-3.6, 0.55, 0))
hero2['root'].rotation_euler = (0, 0, math.radians(74))
hero2['root'].scale = (0.92, 0.92, 0.92)

# rig rides along the road; hero and tank are its children
rig = bpy.data.objects.new('rig', None); COL.objects.link(rig)
hero['root'].parent = rig
hero2['root'].parent = rig
tank.parent = rig
tank.location = (1.15, 2.55, 2.75)
tank.rotation_euler = (0.04, 0.02, math.radians(-58))
tank.scale = (0.92, 0.92, 0.92)

# ---------------------------------------------------------------- tethers
rope_mat = pm('rope', PAL['rope'], .9, 0, 50, .25, .2)
def rope(p0, p1, r=0.022, sag=0.12):
    p0, p1 = Vector(p0), Vector(p1)
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'
    cu.bevel_depth = r; cu.bevel_resolution = 2
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(2)
    mid = (p0 + p1) / 2 - Vector((0, 0, sag))
    for bp, pt in zip(sp.bezier_points, [p0, mid, p1]):
        bp.co = pt; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    ob = bpy.data.objects.new('rope', cu); COL.objects.link(ob)
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.convert(target='MESH')
    ob = bpy.context.object; ob.data.materials.append(rope_mat); outline(ob, 0.012)
    return ob

HAND = Vector((0.36, 0.55, 1.02))
rope((0.15, 3.75, 2.75), HAND, 0.018, 0.04)              # leash: tank rear -> hero hand
rope((2.15, 3.35, 2.75), (3.9, 5.4, 0.02), 0.016, 0.16)   # guy-line -> stake
rope((-0.35, 0.55, 2.95), (-2.4, -1.6, 0.02), 0.016, 0.16)
for st in [(3.3, 5.2), (-2.4, -1.6)]:
    bpy.ops.mesh.primitive_cylinder_add(radius=0.06, depth=0.6, location=(st[0], st[1], 0.28), vertices=7)
    sk = bpy.context.object; sk.data.materials.append(pole_mat); outline(sk, 0.02)

# ---------------------------------------------------------------- light
bpy.ops.object.light_add(type='SUN', location=(-14, -16, 13))
sun = bpy.context.object
sun.data.energy = 4.6; sun.data.color = (1.0, 0.66, 0.38); sun.data.angle = math.radians(3.0)
sun.rotation_euler = (Vector((2, 0, 2.0)) - sun.location).to_track_quat('-Z', 'Y').to_euler()

bpy.ops.object.light_add(type='AREA', location=(9, -11, 6))
fill = bpy.context.object
fill.data.energy = 700; fill.data.size = 18; fill.data.color = (0.55, 0.66, 0.95)
fill.rotation_euler = (Vector((0, 0, 1.5)) - fill.location).to_track_quat('-Z', 'Y').to_euler()

bpy.ops.object.light_add(type='AREA', location=(-3, 6, 0.6))
bounce = bpy.context.object
bounce.data.energy = 260; bounce.data.size = 10; bounce.data.color = (1.0, 0.55, 0.28)
bounce.rotation_euler = (math.radians(-60), 0, math.radians(200))

# sun disc for glow
bpy.ops.mesh.primitive_uv_sphere_add(radius=6.0, location=(-70, 150, 22))
sd = bpy.context.object
sm = bpy.data.materials.new('sun'); sm.use_nodes = True
st = sm.node_tree; st.nodes.clear()
se = st.nodes.new('ShaderNodeEmission')
se.inputs['Color'].default_value = (1.0, 0.78, 0.5, 1); se.inputs['Strength'].default_value = 22
so = st.nodes.new('ShaderNodeOutputMaterial'); st.links.new(se.outputs[0], so.inputs['Surface'])
sd.data.materials.append(sm)

# ---------------------------------------------------------------- camera + animation
bpy.ops.object.camera_add(location=(2.6, -5.4, 0.55))
cam = bpy.context.object; S.camera = cam
cam.data.lens = 26
cam.data.dof.use_dof = True
cam.data.dof.aperture_fstop = 2.8

def look_at(o, target):
    o.rotation_euler = (Vector(target) - o.location).to_track_quat('-Z', 'Y').to_euler()

S.render.fps = 30
SPEED = 0.62
for f in range(1, 302):
    tt = (f - 1) / 30.0
    # the whole rig walks +X along the road
    rig.location = (SPEED * tt, 0, 0.0)
    rig.keyframe_insert('location', frame=f)

    def walk(parts, phase=0.0, amp=1.0):
        s = math.sin(tt * 2 * math.pi * 1.15 + phase)
        parts['legL'].rotation_euler = (math.radians(30) * s * amp, 0, 0)
        parts['legR'].rotation_euler = (-math.radians(30) * s * amp, 0, 0)
        parts['armL'].rotation_euler = (-math.radians(22) * s * amp, 0, math.radians(6))
        parts['armR'].rotation_euler = (math.radians(18) * s * amp, 0, math.radians(-14))
        parts['body'].location.z = 0.62 + 0.02 * abs(math.cos(tt * 2 * math.pi * 1.15))
        parts['head'].rotation_euler = (math.radians(3) * s, 0, math.radians(4) * math.sin(tt * 1.1))
        for k in ('legL', 'legR', 'armL', 'armR'):
            parts[k].keyframe_insert('rotation_euler', frame=f)
        parts['body'].keyframe_insert('location', frame=f)
        parts['head'].keyframe_insert('rotation_euler', frame=f)

    walk(hero, 0.0, 1.0)
    walk(hero2, 1.9, 0.9)

    # tank bob
    tank.location = (1.15 + 0.12 * math.sin(tt * 1.1), 2.55, 2.75 + 0.14 * math.sin(tt * 1.5))
    tank.rotation_euler = (0.045 * math.sin(tt * 1.3), 0.03 * math.cos(tt * 0.9), math.radians(-58) + 0.06 * math.sin(tt * 0.8))
    tank.keyframe_insert('location', frame=f)
    tank.keyframe_insert('rotation_euler', frame=f)

    # camera: 3/4 front on the hero, then rise and pull back to reveal the field
    u = (f - 1) / 300.0
    ee = u * u * (3 - 2 * u)
    hx = SPEED * tt
    cam.location = (hx + 2.9 - 1.0 * ee, -4.3 - 3.2 * ee, 1.15 + 1.6 * ee)
    look_at(cam, (hx + 0.35, 0.35, 1.35 + 0.85 * ee))
    cam.keyframe_insert('location', frame=f)
    cam.keyframe_insert('rotation_euler', frame=f)
    cam.data.dof.focus_distance = 3.1 + 5.5 * ee

# ---------------------------------------------------------------- render
S.render.engine = 'CYCLES'
S.cycles.device = 'CPU'
S.cycles.samples = SAMPLES
S.cycles.use_denoising = True
S.cycles.denoiser = 'OPENIMAGEDENOISE'
S.cycles.max_bounces = 3
S.cycles.diffuse_bounces = 2
S.cycles.glossy_bounces = 1
S.cycles.transmission_bounces = 0
S.cycles.volume_bounces = 0
S.cycles.use_fast_gi = True
S.cycles.caustics_reflective = False
S.cycles.caustics_refractive = False
S.cycles.use_adaptive_sampling = True
S.cycles.adaptive_threshold = 0.08
S.render.resolution_x = int(720 * SCALE)
S.render.resolution_y = int(1280 * SCALE)
S.render.resolution_percentage = 100
S.render.image_settings.file_format = 'PNG'
S.render.image_settings.color_mode = 'RGB'
S.render.image_settings.compression = 40
S.render.filepath = os.path.join(outdir, 'g_')
for nm in ('grass', 'hillfar', 'hillmid'):
    ob = bpy.data.objects.get(nm)
    if ob: ob.visible_shadow = False

S.render.use_persistent_data = True
S.render.use_freestyle = False
S.render.line_thickness_mode = 'ABSOLUTE'
S.render.line_thickness = 2.0
vl = bpy.context.view_layer
vl.use_freestyle = True
fs = vl.freestyle_settings
fs.crease_angle = math.radians(124)
ls = fs.linesets[0] if len(fs.linesets) else fs.linesets.new('ink')
ls.select_silhouette = True
ls.select_border = True
ls.select_crease = False
ls.select_edge_mark = False
lst = bpy.data.linestyles.new('inkstyle')
lst.color = (0.05, 0.04, 0.035)
lst.thickness = 2.1
lst.use_chaining = True
ls.linestyle = lst
S.view_settings.view_transform = 'Standard'
S.view_settings.look = 'None'
S.view_settings.exposure = -0.15

if os.environ.get('DBG'):
    d0 = int(os.environ.get('DBG_FRAME', 1))
    S.frame_set(d0)
    S.render.filepath = '/tmp/dbg3.png'
    bpy.ops.render.render(write_still=True)
    print('DBG done')
    sys.exit(0)

S.frame_start = f0
S.frame_end = f1
bpy.ops.render.render(animation=True)
print('DONE', f0, f1)
