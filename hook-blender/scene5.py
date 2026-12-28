"""HOOK v5 — dense miniature set, close-up balloon-head, prop-rich desert camp.

usage:  python scene5.py <outdir> <f0> <f1> <samples> <scale>
"""
import bpy, math, sys, os, random, time
T0=time.time()
def tick(tag):
    print('%.1fs %s' % (time.time()-T0, tag), flush=True)
from mathutils import Vector

outdir = sys.argv[1] if len(sys.argv) > 1 else 'frames5'
f0 = int(sys.argv[2]) if len(sys.argv) > 2 else 1
f1 = int(sys.argv[3]) if len(sys.argv) > 3 else 300
SAMPLES = int(sys.argv[4]) if len(sys.argv) > 4 else 2
SCALE = float(sys.argv[5]) if len(sys.argv) > 5 else 1.0
os.makedirs(outdir, exist_ok=True)
random.seed(1944)

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
COL = bpy.context.collection
S.render.fps = 30


def srgb(hexstr):
    h = hexstr.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i+2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return tuple(out)


PAL = {
    'sand':  srgb('#e0b283'),
    'sand2': srgb('#c98f5c'),
    'cream': srgb('#f3ddbd'),
    'rust':  srgb('#a8432a'),
    'rust2': srgb('#7d2f1d'),
    'olive': srgb('#6d7042'),
    'olive2': srgb('#4b4e2c'),
    'teal':  srgb('#2e8f96'),
    'ink':   srgb('#241f1c'),
    'wood':  srgb('#8a6236'),
    'wood2': srgb('#5e412a'),
    'sky':   srgb('#8fb3cf'),
    'haze':  srgb('#f0cfa8'),
}
U = 1.75 / 100.0


def pm(name, col, rough=0.88, nscale=0, var=0.14, bump=0.12, spec=0.12, metal=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    t = m.node_tree; p = t.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*col, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if 'Specular IOR Level' in p.inputs:
        p.inputs['Specular IOR Level'].default_value = spec
    if nscale:
        n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = nscale
        n.inputs['Detail'].default_value = 8.0
        n.inputs['Roughness'].default_value = 0.62
        r = t.nodes.new('ShaderNodeValToRGB')
        r.color_ramp.elements[0].position = 0.36
        r.color_ramp.elements[0].color = (col[0]*(1-var), col[1]*(1-var), col[2]*(1-var), 1)
        r.color_ramp.elements[1].position = 0.68
        r.color_ramp.elements[1].color = (min(1, col[0]*(1+var)), min(1, col[1]*(1+var)), min(1, col[2]*(1+var)), 1)
        t.links.new(n.outputs['Fac'], r.inputs['Fac'])
        t.links.new(r.outputs['Color'], p.inputs['Base Color'])
        if bump:
            b = t.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump
            b.inputs['Distance'].default_value = 0.22
            t.links.new(n.outputs['Fac'], b.inputs['Height'])
            t.links.new(b.outputs['Normal'], p.inputs['Normal'])
    return m


M_SAND  = pm('sand',  PAL['sand'],  .96, 26.0, .20, .55)
M_SAND2 = pm('sand2', PAL['sand2'], .96, 60.0, .22, .60)
M_WOOD  = pm('wood',  PAL['wood'],  .82, 34.0, .22, .40)
M_WOOD2 = pm('wood2', PAL['wood2'], .84, 42.0, .20, .40)
M_CANV  = pm('canvas', PAL['cream'], .92, 22.0, .12, .30)
M_OLIVE = pm('olive', PAL['olive'], .70, 30.0, .16, .28)
M_OLIVE2 = pm('olive2', PAL['olive2'], .74, 36.0, .16, .26)
M_RUB   = pm('rubber', srgb('#8b8a55'), .62, 26.0, .16, .30, .22)
M_RUBD  = pm('rubber_d', srgb('#5f5f3a'), .60, 30.0, .16, .28, .22)
M_BLUSH = pm('blush', srgb('#d59a7c'), .72, 0, 0, 0, .1)
M_HAZE  = pm('haze', srgb('#d8b394'), .95, 0, 0, 0, .05)
M_DRY   = pm('dry', srgb('#c9a06a'), .95, 0, 0, 0, .05)
M_TEAL  = pm('teal',  PAL['teal'], .62, 26.0, .14, .24, .20)
M_TEAL2 = pm('teal_d', tuple(c*0.74 for c in PAL['teal']), .62, 30.0, .14, .24, .20)
M_SKIN  = pm('skin',  srgb('#f6e6ce'), .48, 40.0, .05, .08, .18)
M_INK   = pm('ink',   PAL['ink'], .55, 0, 0, 0, .25)
M_RUST  = pm('rust',  PAL['rust'], .78, 28.0, .18, .32)
M_WHITE = pm('white', srgb('#fbf6ec'), .40, 0, 0, 0, .30)
M_GOLD  = pm('gold',  srgb('#d9a13b'), .40, 20.0, .10, .10, .40, .55)

# ------------------------------------------------ world: hazy golden sky
w = bpy.data.worlds.new('W'); S.world = w; w.use_nodes = True
t = w.node_tree; t.nodes.clear()
tc = t.nodes.new('ShaderNodeTexCoord')
sep = t.nodes.new('ShaderNodeSeparateXYZ')
mr = t.nodes.new('ShaderNodeMapRange')
mr.inputs['From Min'].default_value = -0.02
mr.inputs['From Max'].default_value = 0.62
ram = t.nodes.new('ShaderNodeValToRGB')
ram.color_ramp.elements[0].color = (*PAL['haze'], 1)
ram.color_ramp.elements[1].color = (0.22, 0.36, 0.58, 1)
e = ram.color_ramp.elements.new(0.26); e.color = (*srgb('#eabf95'), 1)
bg = t.nodes.new('ShaderNodeBackground')
bg.inputs['Strength'].default_value = 0.30
wo = t.nodes.new('ShaderNodeOutputWorld')
t.links.new(tc.outputs['Generated'], sep.inputs[0])
t.links.new(sep.outputs['Z'], mr.inputs['Value'])
t.links.new(mr.outputs['Result'], ram.inputs['Fac'])
t.links.new(ram.outputs['Color'], bg.inputs['Color'])
t.links.new(bg.outputs[0], wo.inputs[0])


def bevel(o, width=0.02, seg=2, angle=40):
    md = o.modifiers.new('b', 'BEVEL'); md.width = width; md.segments = seg
    md.limit_method = 'ANGLE'; md.angle_limit = math.radians(angle)
    return o


tick('world ok')
# ------------------------------------------------ ground: displaced sand with wind ripples
import bmesh
from mathutils import noise as mnoise

N = 170
SIZE = 130.0
me = bpy.data.meshes.new('gnd')
verts = []
for j in range(N + 1):
    for i in range(N + 1):
        x = (i / N - 0.5) * SIZE
        y = (j / N - 0.5) * SIZE
        h = 0.055 * mnoise.noise(Vector((x * 0.45, y * 0.45, 0.7)))
        h += 0.045 * math.sin(y * 2.6 + 1.4 * mnoise.noise(Vector((x * 0.3, y * 0.3, 2.1))))
        h -= 0.020 * (1 if (x * x + y * y) < 2.0 else 0)
        verts.append((x, y, h))
faces = []
for j in range(N):
    for i in range(N):
        a0 = j * (N + 1) + i
        faces.append((a0, a0 + 1, a0 + N + 2, a0 + N + 1))
me.from_pydata(verts, [], faces)
me.update()
gnd = bpy.data.objects.new('ground', me)
COL.objects.link(gnd)
gnd.data.materials.append(M_SAND)
for p_ in gnd.data.polygons:
    p_.use_smooth = True

# pebbles + dry brush as two merged meshes (fast)
bm = bmesh.new()
for i in range(320):
    ang = random.uniform(0, math.tau); r = random.uniform(0.5, 15)
    x, y = math.cos(ang) * r, math.sin(ang) * r * 0.9 + 1.0
    s = random.uniform(0.018, 0.09)
    ret = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=s)
    mat = random.choice([M_SAND2, M_SAND2, M_RUST])
    for v in ret['verts']:
        v.co.x = v.co.x * random.uniform(0.8, 1.3) + x
        v.co.y = v.co.y * random.uniform(0.7, 1.3) + y
        v.co.z = v.co.z * random.uniform(0.35, 0.7) + s * 0.4
peb_me = bpy.data.meshes.new('pebbles'); bm.to_mesh(peb_me); bm.free()
pebbles = bpy.data.objects.new('pebbles', peb_me); COL.objects.link(pebbles)
pebbles.data.materials.append(M_SAND2)

bm = bmesh.new()
for i in range(520):
    ang = random.uniform(0, math.tau); r = random.uniform(2.2, 26)
    cx, cy = math.cos(ang) * r, math.sin(ang) * r * 0.9 + 1.0
    for k in range(random.randint(2, 4)):
        rad = random.uniform(0.03, 0.09)
        ret = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=rad)
        ox = cx + random.uniform(-0.12, 0.12); oy = cy + random.uniform(-0.12, 0.12)
        for v in ret['verts']:
            v.co.x = v.co.x * 1.3 + ox
            v.co.y = v.co.y * 1.3 + oy
            v.co.z = v.co.z * 0.55 + rad * 0.5
grass_me = bpy.data.meshes.new('grass'); bm.to_mesh(grass_me); bm.free()
grass = bpy.data.objects.new('grass', grass_me); COL.objects.link(grass)
grass.data.materials.append(M_DRY)
grass.visible_shadow = False

tick('ground/pebbles ok')

# ------------------------------------------------ props: crates, sandbags, tent, sign
def box(size, loc, mat, rot=(0, 0, 0), bev=0.014, smooth=False):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = size; o.data.materials.append(mat)
    bevel(o, bev, 2)
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o


def crate(loc, size=(0.62, 0.46, 0.46), rot=(0, 0, 0), mat=M_WOOD, band=M_WOOD2):
    """planks built in world space around `loc` (no parenting quirks)"""
    cx, cy, cz = loc; bx, by, bz = size
    ca, sa = math.cos(rot[2]), math.sin(rot[2])
    def put(dx, dy, dz, sx, sy, sz, m):
        wx = cx + dx * ca - dy * sa
        wy = cy + dx * sa + dy * ca
        return box((sx, sy, sz), (wx, wy, cz + dz), m, rot, 0.008)
    put(0, 0, 0, bx, by, bz, mat)
    for sx in (-1, 1):
        for sy in (-1, 1):
            put(sx * bx * 0.47, sy * by * 0.47, 0, 0.045, 0.045, bz * 1.03, band)
    for k in (-1, 0, 1):
        put(0, 0, k * bz * 0.30, bx * 1.01, by * 1.01, 0.022, band)
    return None


crate((1.10, -0.62, 0.26), (0.72, 0.52, 0.52), (0, 0, math.radians(24)), M_RUST)
crate((-0.92, -0.28, 0.66), (0.50, 0.40, 0.36), (0, 0, math.radians(-12)), M_WOOD2, M_WOOD)
crate((1.06, -0.66, 0.76), (0.48, 0.36, 0.30), (0, 0, math.radians(-18)), M_OLIVE2, M_WOOD2)
crate((-0.95, -0.30, 0.23), (0.66, 0.46, 0.46), (0, 0, math.radians(26)), M_WOOD)
crate((-0.05, 2.30, 0.23), (0.62, 0.44, 0.46), (0, 0, math.radians(8)), M_WOOD)
crate((-0.04, 2.32, 0.68), (0.52, 0.40, 0.42), (0, 0, math.radians(-14)), M_WOOD2, M_WOOD)
crate((0.86, 2.75, 0.21), (0.58, 0.42, 0.42), (0, 0, math.radians(32)), M_OLIVE2, M_WOOD2)
for bx, by in ((-0.60, 3.05), (0.35, 3.25)):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.19, depth=0.52, location=(bx, by, 0.26), vertices=16)
    bo = bpy.context.object; bo.data.materials.append(M_RUST); bevel(bo, 0.012, 2)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.19, minor_radius=0.022, location=(bx, by, 0.40),
                                     major_segments=18, minor_segments=6)
    ro = bpy.context.object; ro.data.materials.append(M_WOOD2)

# sandbag wall (behind hero, right)
for i in range(14):
    row = i // 5
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, segments=16, ring_count=10,
                                         location=(0.95 + (i % 5) * 0.34 - row * 0.15,
                                                   1.95 + row * 0.10,
                                                   0.09 + row * 0.14))
    o = bpy.context.object; o.scale = (0.21, 0.13, 0.095)
    o.rotation_euler = (0, 0, random.uniform(-0.3, 0.3))
    for p in o.data.polygons: p.use_smooth = True
    o.data.materials.append(M_CANV)

# tent (canvas wedge + poles)
tp = box((2.6, 2.0, 0.07), (-2.25, 3.1, 1.30), M_RUST, (math.radians(30), 0, math.radians(10)), 0.01)
tp2 = box((2.6, 2.0, 0.07), (-2.25, 4.65, 1.30), M_RUST, (math.radians(-30), 0, math.radians(10)), 0.01)
for (px, py) in ((2.3, 2.55), (4.8, 2.55), (2.3, 4.2), (4.8, 4.2)):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.035, depth=1.85, location=(px, py, 0.92), vertices=8)
    po = bpy.context.object; po.data.materials.append(M_WOOD2)
box((2.3, 1.5, 0.03), (3.15, 4.0, 0.02), M_CANV, (0, 0, 0), 0.005)

# signboard on two posts (painted, no text)
for sx in (-0.52, 0.52):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.045, depth=1.55, location=(2.35 + sx, 2.55, 0.78), vertices=8)
    po = bpy.context.object; po.data.materials.append(M_WOOD2)
sign = box((1.32, 0.07, 0.62), (2.35, 2.55, 1.36), M_CANV, (0, 0, 0), 0.012)
box((1.20, 0.075, 0.50), (2.35, 2.545, 1.36), M_OLIVE, (0, 0, 0), 0.008)
box((1.06, 0.078, 0.10), (2.35, 2.542, 1.40), M_CANV, (0, 0, 0), 0.004)
box((0.72, 0.079, 0.06), (2.35, 2.541, 1.24), M_RUST, (0, 0, 0), 0.003)

# jerrycans
for i, (jx, jy) in enumerate(((0.60, -0.30), (0.79, -0.22), (0.62, -0.10))):
    box((0.15, 0.26, 0.36), (jx, jy, 0.18 + (0.36 if i == 2 else 0)), M_TEAL,
        (0, 0, random.uniform(-0.5, 0.5)), 0.02)
    box((0.09, 0.09, 0.05), (jx, jy - 0.02, 0.38 + (0.36 if i == 2 else 0)), M_TEAL2, (0, 0, 0), 0.01)

# telegraph poles + wires far back
for px, py in ((-9.5, 22.0), (-4.0, 24.0), (1.5, 26.0), (7.5, 23.0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=0.10, depth=7.0, location=(px, py, 3.5), vertices=6)
    po = bpy.context.object; po.data.materials.append(M_WOOD2)

tick('props ok')
# ------------------------------------------------ background mesas + far ridge
def mesa(x, y, w, h, d, mat):
    bpy.ops.mesh.primitive_cone_add(vertices=11, radius1=1.0, radius2=random.uniform(0.55, 0.78),
                                    depth=1.0, location=(x, y, h / 2))
    o = bpy.context.object; o.scale = (w, d, h)
    m = o.modifiers.new('s', 'SUBSURF'); m.levels = 1; m.render_levels = 1
    for v in o.data.vertices:
        v.co.x *= 1 + random.uniform(-0.10, 0.10)
        v.co.y *= 1 + random.uniform(-0.10, 0.10)
    o.data.materials.append(mat); bevel(o, 0.05)
    for p in o.data.polygons: p.use_smooth = True
    return o

for args in ((-58, 74, 26, 3.2, 9), (10, 78, 30, 3.8, 10), (62, 70, 22, 2.8, 8),
             (-70, 150, 16, 16, 12), (-40, 120, 13, 13, 10), (-14, 165, 18, 20, 14),
             (18, 135, 15, 17, 12), (46, 155, 20, 22, 15), (78, 120, 15, 14, 11),
             (-100, 175, 24, 24, 18), (110, 180, 26, 26, 18)):
    mesa(*args, M_HAZE)

tick('mesas ok')
# ------------------------------------------------ the inflatable rubber tank (background)
tp_ = []
def tbox(size, loc, mat, rot=(0, 0, 0), bev=0.14, sub=2):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object; o.scale = Vector(size); o.data.materials.append(mat)
    md = o.modifiers.new('b', 'BEVEL'); md.width = bev; md.segments = 3
    sd = o.modifiers.new('s', 'SUBSURF'); sd.levels = sub; sd.render_levels = sub
    tp_.append(o); return o

def tcyl(r, d, loc, rot, mat, v=16):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=d, location=loc, rotation=rot, vertices=v)
    o = bpy.context.object; o.data.materials.append(mat)
    md = o.modifiers.new('b', 'BEVEL'); md.width = min(0.06, r * 0.4); md.segments = 2
    tp_.append(o); return o

tbox((2.20, 4.00, 0.85), (0, 0.10, 1.05), M_RUB)
tbox((2.05, 1.10, 0.55), (0, -1.80, 0.92), M_RUB, rot=(math.radians(-22), 0, 0), bev=0.16)
tbox((1.35, 1.65, 0.55), (0, -0.30, 1.72), M_RUB, bev=0.15)
bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, location=(0, -0.32, 1.86), segments=20, ring_count=12)
dome = bpy.context.object; dome.scale = (0.66, 0.80, 0.44); dome.data.materials.append(M_RUB)
tp_.append(dome)
tcyl(0.105, 2.70, (0, -1.85, 1.74), (math.radians(90), 0, 0), M_RUB, 12)
tcyl(0.145, 0.34, (0, -3.14, 1.74), (math.radians(90), 0, 0), M_RUBD, 12)
for yy in (-1.35, 0.0, 1.35):
    for sx in (-1, 1):
        tcyl(0.34, 0.20, (sx * 1.02, yy, 0.60), (0, math.radians(90), 0), M_RUBD, 12)
bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, location=(0, 0.10, 0.66), segments=20, ring_count=12)
belly = bpy.context.object; belly.scale = (1.14, 2.02, 0.46); belly.data.materials.append(M_RUB)
tp_.append(belly)
for yy in (-1.75, -0.55, 0.65, 1.85):
    tbox((2.26, 0.06, 0.92), (0, yy, 1.05), M_RUBD, bev=0.02, sub=1)
bpy.ops.object.select_all(action='DESELECT')
for o in tp_: o.select_set(True)
bpy.context.view_layer.objects.active = tp_[0]
bpy.ops.object.convert(target='MESH')
bpy.ops.object.join()
tank = bpy.context.object; tank.name = 'tank'
for p in tank.data.polygons: p.use_smooth = True
bevel(tank, 0.04)

# tethers to the ground
def cable(p1, p2, r=0.014):
    a, b = Vector(p1), Vector(p2)
    mid = (a + b) / 2.0; dv = b - a
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=dv.length, location=mid, vertices=6)
    o = bpy.context.object
    o.rotation_euler = dv.to_track_quat('Z', 'Y').to_euler()
    o.data.materials.append(M_WOOD2)
    return o

tick('tank ok')
# ------------------------------------------------ Balloon-Head v1 (close-up detail)
def pk(child, parent):
    bpy.context.view_layer.update()
    child.parent = parent
    child.matrix_parent_inverse = parent.matrix_world.inverted()
    return child


def make_hero():
    parts = {}
    root = bpy.data.objects.new('hero', None); COL.objects.link(root); root.location = (0, 0, 0)

    def sphere(r_u, z_u, mat, scale=(1, 1, 1), seg=32, ring=22, x_u=0.0, y_u=0.0):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=r_u * U, location=(x_u * U, y_u * U, z_u * U),
                                             segments=seg, ring_count=ring)
        o = bpy.context.object; o.scale = scale; o.data.materials.append(mat)
        for p in o.data.polygons: p.use_smooth = True
        return o

    # torso: cropped jacket, 40 u tall, 24 -> 30 u
    bpy.ops.mesh.primitive_cone_add(vertices=28, radius1=15.0 * U, radius2=11.5 * U, depth=40 * U,
                                    location=(0, 0, 44 * U))
    torso = bpy.context.object; torso.name = 'torso'
    torso.scale = (1.0, 0.82, 1.0); torso.data.materials.append(M_OLIVE)
    bevel(torso, 0.014, 3)
    for p in torso.data.polygons: p.use_smooth = True
    pk(torso, root); parts['torso'] = torso

    # collar
    bpy.ops.mesh.primitive_torus_add(major_radius=12.0 * U, minor_radius=2.0 * U,
                                     location=(0, 0, 62.0 * U), major_segments=26, minor_segments=8)
    col_ = bpy.context.object; col_.scale = (1.0, 0.84, 1.0)
    col_.data.materials.append(M_OLIVE2); pk(col_, root)
    # belt
    bpy.ops.mesh.primitive_cylinder_add(radius=13.4 * U, depth=4.0 * U, location=(0, 0, 27.5 * U), vertices=28)
    belt = bpy.context.object; belt.scale = (1.0, 0.83, 1.0); belt.data.materials.append(M_INK)
    bevel(belt, 0.004, 2); pk(belt, root)
    box((4.2 * U, 1.2 * U, 3.0 * U), (0, -11.4 * U, 27.5 * U), M_GOLD, (0, 0, 0), 0.002)

    # head: big balloon, 44 u across, centred 78 u
    head = sphere(22, 78, M_SKIN, (1, 0.97, 1.02), 40, 28)
    head.name = 'head'; pk(head, root); parts['head'] = head

    # eyes: white sclera + dark pupil (cartoon appeal)
    for sx in (-1, 1):
        s_ = sphere(5.6, 80.5, M_WHITE, (0.94, 0.62, 1.10), 22, 16, x_u=sx * 7.2, y_u=-18.2)
        pk(s_, head)
        p_ = sphere(2.1, 80.2, M_INK, (1, 0.7, 1), 16, 12, x_u=sx * 7.3, y_u=-21.6)
        pk(p_, head)
        # brow
        bpy.ops.mesh.primitive_cube_add(size=1, location=(sx * 7.2 * U, -19.6 * U, 86.4 * U))
        bw = bpy.context.object; bw.scale = (6.2 * U, 1.5 * U, 1.3 * U)
        bw.rotation_euler = (0, math.radians(sx * -7), 0)
        bevel(bw, 0.002, 2); bw.data.materials.append(M_INK); pk(bw, head)

    # nose + smile
    nose = sphere(2.4, 74.5, M_SKIN, (1, 1.0, 1.0), 16, 12, y_u=-21.2); pk(nose, head)
    bpy.ops.mesh.primitive_torus_add(major_radius=4.6 * U, minor_radius=0.95 * U,
                                     location=(0, -20.2 * U, 71.6 * U), major_segments=20, minor_segments=8)
    smile = bpy.context.object; smile.rotation_euler = (math.radians(76), 0, 0)
    smile.scale = (1.0, 1.0, 0.5); smile.data.materials.append(M_INK); pk(smile, head)
    # cheeks
    for sx in (-1, 1):
        c = sphere(3.0, 73.4, M_BLUSH, (1, 0.3, 0.75), 14, 10, x_u=sx * 12.2, y_u=-16.0)
        pk(c, head)

    # flat cap: squashed dome + short peak
    bpy.ops.mesh.primitive_uv_sphere_add(radius=17.4 * U, location=(0, 0, 89.6 * U), segments=28, ring_count=16)
    cap = bpy.context.object; cap.scale = (1.04, 1.08, 0.64); cap.data.materials.append(M_OLIVE2)
    for p in cap.data.polygons: p.use_smooth = True
    bevel(cap, 0.008, 2); pk(cap, head)
    bpy.ops.mesh.primitive_cylinder_add(radius=19.6 * U, depth=2.6 * U, location=(0, 0, 86.9 * U), vertices=30)
    brim = bpy.context.object; brim.data.materials.append(M_OLIVE2)
    brim.scale = (1.0, 1.02, 1.0); bevel(brim, 0.006, 2); pk(brim, head)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -19.4 * U, 86.6 * U))
    peak = bpy.context.object; peak.scale = (15.0 * U, 7.0 * U, 1.6 * U)
    peak.rotation_euler = (math.radians(-6), 0, 0)
    bevel(peak, 0.004, 2); peak.data.materials.append(M_OLIVE2); pk(peak, head)

    # arms with mittens
    TILT = math.radians(11.0)
    for sx, key in ((-1, 'armL'), (1, 'armR')):
        sh = Vector((sx * 16.2 * U, -1.6 * U, 57.0 * U))
        bpy.ops.mesh.primitive_cylinder_add(radius=3.3 * U, depth=24 * U,
                                            location=(sh.x, sh.y, sh.z - 12 * U), vertices=12)
        arm = bpy.context.object; arm.name = key
        arm.data.materials.append(M_OLIVE2)
        bpy.context.scene.cursor.location = sh
        bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
        arm.rotation_euler = (0, sx * TILT, 0)
        for p in arm.data.polygons: p.use_smooth = True
        pk(arm, root); parts[key] = arm
        bpy.ops.mesh.primitive_uv_sphere_add(radius=5.6 * U, segments=18, ring_count=12,
                                             location=(sh.x + sx * 20 * U * math.sin(TILT),
                                                       sh.y - 1.4 * U,
                                                       sh.z - 22 * U * math.cos(TILT)))
        hand = bpy.context.object; hand.scale = (1.0, 0.92, 1.06)
        for p in hand.data.polygons: p.use_smooth = True
        hand.data.materials.append(srgb and M_OLIVE2)
        pk(hand, arm); parts[key + '_hand'] = hand

    # legs + boots
    for sx, key in ((-1, 'legL'), (1, 'legR')):
        hip = Vector((sx * 6.2 * U, 0, 24 * U))
        bpy.ops.mesh.primitive_cylinder_add(radius=3.0 * U, depth=22 * U,
                                            location=(hip.x, hip.y, hip.z - 11 * U), vertices=12)
        leg = bpy.context.object; leg.name = key
        leg.data.materials.append(M_INK)
        bpy.context.scene.cursor.location = hip
        bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
        pk(leg, root); parts[key] = leg
        bpy.ops.mesh.primitive_uv_sphere_add(radius=1.0, location=(hip.x, -2.4 * U, 1.9 * U), segments=16, ring_count=12)
        boot = bpy.context.object; boot.scale = (7.5 * U, 4.6 * U, 2.6 * U)
        for p in boot.data.polygons: p.use_smooth = True
        boot.data.materials.append(M_WOOD2); pk(boot, leg)

    parts['root'] = root
    return parts


hero = make_hero()
hero['root'].location = (0, 0, 0)
hero['root'].rotation_euler = (0, 0, math.radians(-15))

tick('hero ok')
# ------------------------------------------------ lights: warm key (back-right) + cool fill + rim
SUN = math.radians(71.0)
bpy.ops.object.light_add(type='SUN', location=(4, 6, 3))
key = bpy.context.object; key.data.energy = 10.5
key.data.color = (1.0, 0.72, 0.48); key.data.angle = math.radians(2.5)
key.rotation_euler = (-SUN + math.radians(-0.0), 0, math.radians(-40))

bpy.ops.object.light_add(type='AREA', location=(-4.2, -3.6, 3.2))
fill = bpy.context.object; fill.data.energy = 170; fill.data.size = 5.0
fill.data.color = (0.68, 0.80, 1.0)
fill.rotation_euler = (math.radians(64), 0, math.radians(-38))

bpy.ops.object.light_add(type='AREA', location=(2.6, 3.4, 2.4))
rim = bpy.context.object; rim.data.energy = 900; rim.data.size = 2.0
rim.data.color = (1.0, 0.62, 0.32)
rim.rotation_euler = (math.radians(78), 0, math.radians(178))

# dust motes catching light (one merged mesh, emissive)
bm = bmesh.new()
for i in range(300):
    x = random.uniform(-2.8, 4.6); y = random.uniform(-1.4, 5.0); z = random.uniform(0.22, 3.0)
    r = random.uniform(0.004, 0.010)
    ret = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r)
    for v in ret['verts']:
        v.co.x += x; v.co.y += y; v.co.z += z
mote_me = bpy.data.meshes.new('motes'); bm.to_mesh(mote_me); bm.free()
motes = bpy.data.objects.new('motes', mote_me); COL.objects.link(motes)
mm = pm('mote', srgb('#ffe6c4'), .9, 0, 0, 0, .1)
mm.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1.0, 0.86, 0.66, 1)
mm.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 2.6
motes.data.materials.append(mm)
motes.visible_shadow = False

# ------------------------------------------------ camera: 40 mm close-up, shallow DOF, slow push
bpy.ops.object.camera_add(location=(0.30, -4.15, 1.02))
cam = bpy.context.object; S.camera = cam
cam.data.lens = 35; cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 24.0
cam.data.dof.use_dof = True
cam.data.dof.aperture_fstop = 1.6
cam.data.dof.aperture_blades = 6
cam.data.dof.focus_object = hero['head']


def look_at(o, target):
    o.rotation_euler = (Vector(target) - o.location).to_track_quat('-Z', 'Y').to_euler()


# ------------------------------------------------ animation (10 s, 300 f)
SMOOTH = lambda u: u * u * (3 - 2 * u)
tank.location = (2.60, 11.50, 3.35)
for f in range(1, 301):
    tt = (f - 1) / 30.0
    u = (f - 1) / 299.0
    ee = SMOOTH(u)

    # camera push-in 3.05 -> 2.80 m, tiny rise
    d = 4.15 - 0.34 * ee
    cam.location = (0.30 * (d / 4.15), -d, 1.02 + 0.06 * ee)
    look_at(cam, (0.22, 0.0, 0.98))
    cam.keyframe_insert('location', frame=f)
    cam.keyframe_insert('rotation_euler', frame=f)

    # hero idle: breath + slow sway + glance up at the tank (t 3.4-5.2 s)
    br = math.sin(tt * 2 * math.pi * 0.55)
    glance = 0.0
    if 3.2 < tt < 5.6:
        g = (tt - 3.2) / 2.4
        glance = math.sin(g * math.pi) ** 1.5
    hero['root'].location = (0.012 * br, 0, 0.004 * br)
    hero['root'].rotation_euler = (0, 0, math.radians(-16) + math.radians(2.5) * br)
    hero['root'].keyframe_insert('location', frame=f)
    hero['root'].keyframe_insert('rotation_euler', frame=f)
    hero['head'].rotation_euler = (math.radians(-9) * glance, 0, math.radians(-4) * glance)
    hero['head'].keyframe_insert('rotation_euler', frame=f)
    for k, amp in (('armL', 3.0), ('armR', -2.4)):
        hero[k].rotation_euler = (math.radians(amp) * br, math.radians(0), math.radians(0))
        hero[k].keyframe_insert('rotation_euler', frame=f)

    # tank: lazy bob + yaw
    tank.location = (2.60 + 0.10 * math.sin(tt * 0.8), 11.50 + 0.06 * math.cos(tt * 0.6),
                     3.35 + 0.12 * math.sin(tt * 1.15))
    tank.rotation_euler = (0.04 * math.sin(tt * 0.9), 0.03 * math.cos(tt * 0.7), math.radians(-58) + 0.05 * tt)
    tank.keyframe_insert('location', frame=f)
    tank.keyframe_insert('rotation_euler', frame=f)

    # motes drift
    motes.location = (0.05 * math.sin(tt * 0.5), 0.02 * math.sin(tt * 0.33), 0.03 * math.sin(tt * 0.8))
    motes.keyframe_insert('location', frame=f)

# tethers (static, follow the tank roughly)
for b_pt, g_pt in (((2.3, 10.6, 3.6), (1.95, 9.9, 0.02)), ((3.1, 10.8, 3.6), (3.45, 10.0, 0.02)),
                   ((2.3, 12.5, 3.6), (2.05, 13.2, 0.02)), ((3.2, 12.6, 3.6), (3.55, 13.1, 0.02))):
    cable(b_pt, g_pt)

# ------------------------------------------------ render settings
S.render.engine = 'CYCLES'
S.cycles.device = 'CPU'
S.cycles.samples = SAMPLES
S.cycles.use_denoising = True
S.cycles.denoiser = 'OPENIMAGEDENOISE'
S.cycles.max_bounces = 4
S.cycles.diffuse_bounces = 2
S.cycles.glossy_bounces = 2
S.cycles.transmission_bounces = 0
S.cycles.volume_bounces = 0
S.cycles.use_adaptive_sampling = True
S.cycles.adaptive_threshold = 0.10
S.render.use_persistent_data = True
S.render.resolution_x = int(1080 * SCALE)
S.render.resolution_y = int(1920 * SCALE)
S.render.resolution_percentage = 100
S.render.image_settings.file_format = 'PNG'
S.render.image_settings.color_mode = 'RGB'
S.render.image_settings.compression = 40
S.render.filepath = os.path.join(outdir, 'v5_')
S.view_settings.view_transform = 'AgX'
S.view_settings.look = 'AgX - Medium High Contrast'
S.view_settings.exposure = 0.55

tick('anim ok')
if os.environ.get('DBG'):
    S.frame_set(int(os.environ.get('DBG_FRAME', 1)))
    S.render.filepath = '/tmp/dbg5.png'
    bpy.ops.render.render(write_still=True)
    print('DBG done')
    sys.exit(0)

S.frame_start = f0
S.frame_end = f1
bpy.ops.render.render(animation=True)
print('DONE', f0, f1)
