"""Shared tools for making Kotak Kardus objects in Blender.

Shapes are written in the game's own space: metres, Y up, +Z toward the player.
Every object ends as one mesh with one painted picture that already holds its soft corner shade.
"""
import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix, noise

PI = math.pi
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('KK_OUT', os.path.join(HERE, '..', 'public', 'models'))


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.samples = 12
    s.cycles.use_denoising = False
    # The processor paints pictures this small in seconds. The graphics chip needs minutes of setup first.
    s.cycles.device = 'CPU'
    s.render.threads_mode = 'FIXED'
    s.render.threads = int(os.environ.get('KK_THREADS', 8))


def g(x, y, z):
    """Game position to Blender position."""
    return Vector((x, -z, y))


def rgb(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c)


# ---------------------------------------------------------------- paint

_paints = {}


# How each surface takes light in the game. Above zero is polish, below zero is soft fibre.
# At -1 cloth is thin enough for daylight to glow through it.
FINISH = {'plain': .30, 'wood': .42, 'glaze': 1, 'enamel': 1, 'cloth': -.55, 'print': -.55, 'plush': -.8, 'paper': 0, 'metal': .85, 'leather': .5, 'check': -.55, 'rib': -.55, 'floral': -.55, 'picture': -.55, 'card': 0}


def paint(color, kind='plain', second=None, strength=1.0, finish=None, repeat=1, crease=1.0):
    """A hand-painted surface. kind: plain, wood, cloth, print, glaze, enamel, metal, plush or paper.
    crease is how dark the painted corner shade gets: less than 1 keeps the inside of a white cup white."""
    key = (color, kind, second, strength, finish, repeat, crease)
    if key in _paints:
        return _paints[key]
    m = bpy.data.materials.new(f'{kind}-{color:06x}')
    m['finish'] = float(FINISH[kind] if finish is None else finish)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    n = lambda k, **v: _node(t, k, v)
    link = t.links.new
    base = rgb(color)
    co = n('ShaderNodeAttribute', attribute_name='co').outputs['Vector']

    def scaled(x, y, z):
        q = n('ShaderNodeVectorMath', operation='MULTIPLY')
        link(co, q.inputs[0])
        q.inputs[1].default_value = (x, y, z)
        return q.outputs[0]

    def cloud(vec, scale, detail=3, rough=.55, warp=0):
        q = n('ShaderNodeTexNoise')
        link(vec, q.inputs['Vector'])
        q.inputs['Scale'].default_value = scale
        q.inputs['Detail'].default_value = detail
        q.inputs['Roughness'].default_value = rough
        q.inputs['Distortion'].default_value = warp
        return q.outputs[0]

    def remap(v, a, b, c=0, d=1):
        q = n('ShaderNodeMapRange', clamp=True)
        q.interpolation_type = 'SMOOTHSTEP'
        link(v, q.inputs[0])
        for i, x in enumerate((a, b, c, d)):
            q.inputs[i + 1].default_value = x
        return q.outputs[0]

    def mix(fac, a, b, mode='MIX'):
        q = n('ShaderNodeMix', data_type='RGBA', blend_type=mode)
        fi, ai, bi = q.inputs[0], q.inputs[6], q.inputs[7]
        for v, s in ((fac, fi), (a, ai), (b, bi)):
            if hasattr(v, 'links'):
                link(v, s)
            elif isinstance(v, (int, float)):
                s.default_value = v
            else:
                s.default_value = (*v, 1)
        return q.outputs[2]

    if kind == 'picture':
        # A drawn pattern repeated across cloth. second is its file, repeat is how many fit in a metre.
        pic = n('ShaderNodeTexImage')
        pic.image = bpy.data.images.load(os.path.join(HERE, 'pictures', second), check_existing=True)
        link(scaled(repeat, repeat, 0), pic.inputs['Vector'])
    k = strength
    deep = tuple(c * f for c, f in zip(base, (.74, .64, .62)))
    pale = tuple(min(1, c * 1.10 + .035) for c in base)
    # Broad washes first, then directional strokes, the way paint is laid down.
    c = mix(remap(cloud(scaled(1, 1, 1), 5, 2), .32, .72, 0, .42 * k), base, deep)
    c = mix(remap(cloud(scaled(1, 3.4, 3.4), 9, 3, .6, .6), .50, .74, 0, .62 * k), c, pale)
    if kind == 'wood':
        # Long curved grain, like thin brush lines that part around a knot.
        bend = n('ShaderNodeVectorMath', operation='ADD')
        link(scaled(1.1, 6.5, 6.5), bend.inputs[0])
        push = n('ShaderNodeTexNoise')
        link(scaled(1.7, 3.2, 3.2), push.inputs['Vector'])
        push.inputs['Scale'].default_value = 1.6
        push.inputs['Detail'].default_value = 1
        wide = n('ShaderNodeVectorMath', operation='SCALE')
        link(push.outputs[1], wide.inputs[0])
        wide.inputs[3].default_value = 1.9
        link(wide.outputs[0], bend.inputs[1])
        w = n('ShaderNodeTexWave', wave_type='BANDS', bands_direction='DIAGONAL')
        link(bend.outputs[0], w.inputs['Vector'])
        w.inputs['Scale'].default_value = 2.1
        w.inputs['Distortion'].default_value = 1.2
        w.inputs['Detail'].default_value = 2
        c = mix(remap(w.outputs[1], .70, .99, 0, .50 * k), c, tuple(v * f for v, f in zip(base, (.70, .56, .50))))
        c = mix(remap(w.outputs[1], .34, .04, 0, .34 * k), c, pale)
        # Dry-brush streaks over the top.
        lines = cloud(scaled(1, 21, 21), 4.2, 4, .66, .8)
        c = mix(remap(lines, .55, .70, 0, .42 * k), c, deep)
        c = mix(remap(cloud(scaled(1, 34, 34), 5.6, 2), .57, .72, 0, .42 * k), c, tuple(min(1, v * 1.24 + .05) for v in base))
    elif kind in ('cloth', 'print', 'check', 'rib', 'floral'):
        def bands(axis, period, a, b, amount):
            w = n('ShaderNodeTexWave', wave_type='BANDS', bands_direction=axis)
            link(scaled(1, 1, 1), w.inputs['Vector'])
            w.inputs['Scale'].default_value = 2 * PI / 20 / period
            return remap(w.outputs[1], a, b, 0, amount)
        if kind == 'check':
            # Woven gingham: where two stripes cross, the colour is stronger.
            for axis in ('X', 'Y'):
                c = mix(bands(axis, .026 / repeat, .46, .54, .46), c, rgb(second or 0xfff0d2))
        if kind == 'rib':
            c = mix(bands('X', .0052 / repeat, .35, .75, .55), c, deep)
        if kind in ('print', 'floral'):
            # Small five-petalled blossoms with a dot of colour, scattered like a 1990s curtain print.
            v = n('ShaderNodeTexVoronoi', feature='F1')
            link(scaled(repeat, repeat, repeat), v.inputs['Vector'])
            v.inputs['Scale'].default_value = 9.5
            v.inputs['Randomness'].default_value = .62
            away = n('ShaderNodeVectorMath', operation='SUBTRACT')
            grid = n('ShaderNodeVectorMath', operation='SCALE')
            if kind == 'floral':
                # Cloth laid flat has no depth, so every blossom shows whole.
                v.voronoi_dimensions = '2D'
                link(scaled(1, 1, 0), grid.inputs[0])
            else:
                link(co, grid.inputs[0])
            grid.inputs[3].default_value = repeat
            link(grid.outputs[0], away.inputs[0])
            link(v.outputs['Position'], away.inputs[1])
            xy = n('ShaderNodeSeparateXYZ')
            link(away.outputs[0], xy.inputs[0])

            def math_(op, a, b=None):
                q = n('ShaderNodeMath', operation=op)
                for i, val in enumerate((a, b)):
                    if val is None:
                        continue
                    if hasattr(val, 'links'):
                        link(val, q.inputs[i])
                    else:
                        q.inputs[i].default_value = val
                return q.outputs[0]
            pick = n('ShaderNodeSeparateXYZ')
            link(v.outputs['Color'], pick.inputs[0])
            angle = math_('ADD', math_('ARCTAN2', xy.outputs[1], xy.outputs[0]), math_('MULTIPLY', pick.outputs[1], 6.283))
            petal = math_('ADD', .72, math_('MULTIPLY', .28, math_('COSINE', math_('MULTIPLY', angle, 5))))
            size = math_('MULTIPLY', petal, math_('ADD', .018, math_('MULTIPLY', .012, pick.outputs[0])))
            length = n('ShaderNodeVectorMath', operation='LENGTH')
            link(away.outputs[0], length.inputs[0])
            far = math_('SUBTRACT', length.outputs['Value'], size)
            c = mix(remap(far, .0012, -.0012, 0, .88), c, rgb(second or 0xfff0d2))
            c = mix(remap(length.outputs['Value'], .0068, .0046, 0, .95), c, rgb(0xe9a441))
        for axis in ('X', 'Y'):
            w = n('ShaderNodeTexWave', wave_type='BANDS', bands_direction=axis)
            link(scaled(1, 1, 1), w.inputs['Vector'])
            w.inputs['Scale'].default_value = 58
            w.inputs['Distortion'].default_value = 1.6
            w.inputs['Detail Scale'].default_value = 3
            c = mix(remap(w.outputs[1], .30, .95, 0, .24 * k), c, pale if axis == 'X' else deep)
        # Slubs: the thicker threads you see in cheap cotton.
        c = mix(remap(cloud(scaled(3, 90, 3), 3.0, 2), .60, .74, 0, .30 * k), c, pale)
    elif kind == 'picture':
        thread = lambda axis: remap(waves(axis, .0062), .3, .95, 0, .16 * k)
        def waves(axis, period):
            w = n('ShaderNodeTexWave', wave_type='BANDS', bands_direction=axis)
            link(scaled(1, 1, 1), w.inputs['Vector'])
            w.inputs['Scale'].default_value = 2 * PI / 20 / period
            w.inputs['Distortion'].default_value = 1.2
            return w.outputs[1]
        c = pic.outputs[0]
        c = mix(remap(cloud(scaled(1, 1, 1), 5, 3), .36, .72, 0, .26 * k), c, (.80, .76, .84), 'MULTIPLY')
        c = mix(thread('X'), c, (.78, .76, .82), 'MULTIPLY')
        c = mix(thread('Y'), c, pale)
    elif kind == 'card':
        # Kraft board: faint flutes running through it, fibres, and a few rubbed places.
        w = n('ShaderNodeTexWave', wave_type='BANDS', bands_direction='Y')
        link(scaled(1, 1, 1), w.inputs['Vector'])
        w.inputs['Scale'].default_value = 2 * PI / 20 / .0085
        c = mix(remap(w.outputs[1], .2, .9, 0, .15 * k), c, deep)
        c = mix(remap(cloud(scaled(1, 7, 7), 60, 3, .7), .58, .72, 0, .30 * k), c, deep)
        c = mix(remap(cloud(scaled(1, 5, 5), 42, 3, .7), .60, .74, 0, .40 * k), c, pale)
    elif kind == 'glaze':
        c = mix(remap(cloud(scaled(1, 1, 1), 130, 1), .69, .75, 0, .32 * k), c, deep)
    elif kind == 'enamel':
        # Speckled kitchen enamel: a second colour that ran down through the first before it was fired.
        run = cloud(scaled(.62, 1, 1), 30, 2, .46, 1.3)
        c = mix(remap(run, .500, .530, 0, .96), c, rgb(second or 0xfff3dc))
        c = mix(remap(cloud(scaled(1, 1, 1), 150, 1), .66, .69, 0, .85), c, base)
    elif kind == 'leather':
        # Soft creases and scuffs, as on a bag that has been to school every day.
        c = mix(remap(cloud(scaled(1, 1, 1), 95, 2, .6, .4), .50, .68, 0, .34 * k), c, deep)
        c = mix(remap(cloud(scaled(1, 1, 1), 16, 4, .7, 1.2), .60, .74, 0, .42 * k), c, tuple(min(1, v * 1.35 + .05) for v in base))
    elif kind == 'plush':
        c = mix(remap(cloud(scaled(1, 1, 1), 210, 2, .7), .42, .66, 0, .30 * k), c, deep)
        c = mix(remap(cloud(scaled(1, 1, 1), 150, 2, .7), .54, .70, 0, .40 * k), c, pale)
    elif kind == 'paper':
        w = n('ShaderNodeTexWave', wave_type='BANDS', bands_direction='Y')
        link(scaled(1, 1, 1), w.inputs['Vector'])
        w.inputs['Scale'].default_value = 90
        c = mix(remap(w.outputs[1], .3, .9, 0, .25 * k), c, deep)

    geo = n('ShaderNodeNewGeometry')
    # Worn, brighter edges wherever a surface turns.
    bevel = n('ShaderNodeBevel', samples=6)
    bevel.inputs['Radius'].default_value = .006
    dot = n('ShaderNodeVectorMath', operation='DOT_PRODUCT')
    link(bevel.outputs[0], dot.inputs[0])
    link(geo.outputs['Normal'], dot.inputs[1])
    c = mix(remap(dot.outputs['Value'], .995, .90, 0, .55 * k), c, tuple(min(1, v * 1.22 + .07) for v in base))
    # Light from above is painted in very gently.
    up = n('ShaderNodeSeparateXYZ')
    link(geo.outputs['Normal'], up.inputs[0])
    c = mix(remap(up.outputs[2], .1, -1, 0, .34), c, deep)
    # Soft shade in the creases, warm rather than grey.
    for dist, amount in ((.10, .62), (.018, .55)):
        ao = n('ShaderNodeAmbientOcclusion', samples=12)
        ao.inputs['Distance'].default_value = dist
        c = mix(remap(ao.outputs['AO'], .96, .12, 0, amount * crease), c, mix(1.0, c, (.42, .25, .25), 'MULTIPLY'))
    e = n('ShaderNodeEmission')
    link(c, e.inputs[0])
    link(e.outputs[0], n('ShaderNodeOutputMaterial').inputs[0])
    _paints[key] = m
    return m


def _node(tree, kind, props):
    q = tree.nodes.new(kind)
    for a, b in props.items():
        setattr(q, a, b)
    return q


# ---------------------------------------------------------------- shapes

_parts = []
_seed = random.Random(1995)


def add(bm, mat, place=Matrix(), grain='x', smooth=40, soft=0, face=None, flat=None, hide=None):
    """Turn a bmesh written in game space into a part. grain is the direction strokes follow."""
    me = bpy.data.meshes.new('part')
    if soft:
        bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=soft, use_grid_fill=True, smooth=1)
    shift = Vector([_seed.uniform(-9, 9) for _ in range(3)])
    order = {'x': (0, 1, 2), 'y': (1, 0, 2), 'z': (2, 0, 1)}[grain]
    co = [(Vector((*flat[i % len(flat)], 0)) if flat else Vector([v.co[j] for j in order])) + shift for i, v in enumerate(bm.verts)]
    for v in bm.verts:
        v.co = g(*(place @ v.co))
    bm.normal_update()
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # A closed shape must face outward, or its shade is painted from the inside.
    if all(e.is_manifold for e in bm.edges) and bm.calc_volume(signed=True) < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.normal_update()
    if face:
        want = g(*face)
        if sum(f.normal.dot(want) * f.calc_area() for f in bm.faces) < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
    kept = range(len(co))
    if hide:
        # Leave out what nobody can ever see, so the picture spends its space on the rest.
        gone = [f for f in bm.faces if hide(Vector((f.calc_center_median().x, f.calc_center_median().z, -f.calc_center_median().y)), Vector((f.normal.x, f.normal.z, -f.normal.y)))]
        bm.verts.index_update()
        tag = bm.verts.layers.int.new('was')
        for i, v in enumerate(bm.verts):
            v[tag] = i
        bmesh.ops.delete(bm, geom=gone, context='FACES')
        kept = [v[tag] for v in bm.verts]
        bm.verts.layers.int.remove(tag)
    co = [co[i] for i in kept]
    bm.to_mesh(me)
    bm.free()
    at = me.attributes.new('co', 'FLOAT_VECTOR', 'POINT')
    for i, c in enumerate(co):
        at.data[i].vector = c
    fin = me.attributes.new('_finish', 'FLOAT', 'POINT')
    fin.data.foreach_set('value', [mat['finish']] * len(me.vertices))
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    me.set_sharp_from_angle(angle=math.radians(smooth))
    me.materials.append(mat)
    o = bpy.data.objects.new('part', me)
    bpy.context.scene.collection.objects.link(o)
    _parts.append(o)
    return o


def at(x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(s, 4)


def between(a, b):
    """Place something standing on Y so it runs from a to b."""
    a, b = Vector(a), Vector(b)
    return Matrix.Translation(a) @ Vector((0, 1, 0)).rotation_difference(b - a).to_matrix().to_4x4()


def lathe(profile, mat, place=Matrix(), n=28, wobble=None, cap=True, **k):
    """Spin a profile of (radius, height) points around Y. Smoothed through the points."""
    pts = [Vector(p) for p in profile]
    bm = bmesh.new()
    rings = []
    for r, y in pts:
        if r < 1e-5:
            rings.append([bm.verts.new((0, wobble(0, y, 0)[1] if wobble else y, 0))])
        else:
            ring = []
            for i in range(n):
                a = i / n * 2 * PI
                rr, yy = (r, y) if not wobble else wobble(r, y, a)
                ring.append(bm.verts.new((rr * math.cos(a), yy, rr * math.sin(a))))
            rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            q = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            q = list(dict.fromkeys(q))
            if len(q) > 2:
                bm.faces.new(q)
    for ring in (rings[0], rings[-1]):
        if cap and len(ring) > 1:
            bm.faces.new(ring)
    return add(bm, mat, place, **{'grain': 'y', **k})


def curve(points, steps=6):
    """Smooth a list of points with a Catmull-Rom curve."""
    p = [Vector(q) for q in points]
    out = []
    for i in range(len(p) - 1):
        a, b, c, d = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]
        for j in range(steps):
            t = j / steps
            out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [p[-1]]


def block(w, h, d, mat, place=Matrix(), r=.01, seg=3, **k):
    """A box with properly rounded edges, centred on its own middle."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * w, v.co.y * h, v.co.z * d))
    r = min(r, .49 * min(w, h, d))
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=seg, profile=.5, affect='EDGES')
    return add(bm, mat, place, **k)


def blob(a, b, c, mat, place=Matrix(), n=24, shape=None, **k):
    """An egg shape with the three given radii."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=max(8, n * 2 // 3), radius=1)
    for v in bm.verts:
        q = Vector((v.co.x, v.co.z, v.co.y))
        if shape:
            q = Vector(shape(q))
        v.co = Vector((q.x * a, q.y * b, q.z * c))
    return add(bm, mat, place, **k)


def power(v, e):
    return math.copysign(abs(v) ** e, v)


def bag(cols, rows, fn, mat, place=Matrix(), cap=True, **k):
    """A closed skin around a shape: fn(angle, t) gives each point, t running from one end to the other."""
    bm = bmesh.new()
    rings = [[bm.verts.new(fn(i / cols * 2 * PI, j / rows)) for i in range(cols)] for j in range(rows + 1)]
    for a, b in zip(rings, rings[1:]):
        for i in range(cols):
            j = (i + 1) % cols
            bm.faces.new((a[i], a[j], b[j], b[i]))
    if cap:
        bm.faces.new(rings[0])
        bm.faces.new(rings[-1])
    return add(bm, mat, place, **{'smooth': 180, **k})


def slab(w, d, h, mat, place=Matrix(), seed=0, wrinkle=.0022, n=44, **k):
    """One layer of folded cloth: soft edges, square corners, a few creases. w and d are half sizes."""
    def skin(a, t):
        phi = (.006 + .988 * t - .5) * PI
        r = math.cos(phi) ** .30
        x, z = w * power(math.cos(a), .36) * r, d * power(math.sin(a), .36) * r
        crease = noise.noise(Vector((x * 13 + seed * 7, z * 13, seed))) + .6 * noise.noise(Vector((x * 34, z * 9 + seed * 3, seed)))
        side = 1 + .012 * math.sin(a * 3 + seed * 2)
        return x * side, h / 2 + h / 2 * power(math.sin(phi), .75) + (wrinkle * crease if t > .5 else 0), z * side
    return bag(n, 14, skin, mat, place, **{'grain': 'z', **k})


def beam(points, h, d, mat, place=Matrix(), depth=(0, 0, 1), **k):
    """A plank with softened edges that follows a path. h is across the bend, d is along depth."""
    p = [Vector(q) for q in points]
    m, side = len(p) - 1, Vector(depth)
    def skin(a, t):
        i = round(t * m)
        run = (p[min(m, i + 1)] - p[max(0, i - 1)]).normalized()
        up = side.cross(run).normalized()
        return p[i] + up * h / 2 * power(math.sin(a), .34) + side * d / 2 * power(math.cos(a), .34)
    return bag(20, m, skin, mat, place, **{'smooth': 50, 'grain': 'x', **k})


def flower(place, r, petal, heart, n=6, h=.30):
    """A small carved flower lying on its own flat ground, facing up along Y."""
    for i in range(n):
        a = i / n * 2 * PI
        blob(r * .46, r * h, r * .29, petal, place @ at(r * .56 * math.cos(a), 0, r * .56 * math.sin(a), ry=-a), n=10)
    blob(r * .27, r * h * 1.5, r * .27, heart, place, n=10)


def tube(points, r, mat, place=Matrix(), n=8, closed=False, **k):
    """A round rod along a path. r may be a number or a function of 0..1."""
    p = [Vector(q) for q in points]
    bm = bmesh.new()
    rings = []
    m = len(p)
    ref = None
    for i, q in enumerate(p):
        d = (p[(i + 1) % m] - p[i - 1]) if closed else (p[min(i + 1, m - 1)] - p[max(i - 1, 0)])
        d.normalize()
        ref = (ref or d.orthogonal())
        ref = (ref - d * ref.dot(d)).normalized()
        side = d.cross(ref)
        rr = r(i / max(1, m - 1)) if callable(r) else r
        rings.append([bm.verts.new(q + (ref * math.cos(a) + side * math.sin(a)) * rr) for a in [j / n * 2 * PI for j in range(n)]])
    for i in range(m if closed else m - 1):
        a, b = rings[i], rings[(i + 1) % m]
        # Closed loops may come back turned, so line the last ring up with the first.
        off = min(range(n), key=lambda s: (a[0].co - b[s].co).length) if closed and i == m - 1 else 0
        for j in range(n):
            bm.faces.new((a[j], a[(j + 1) % n], b[(j + 1 + off) % n], b[(j + off) % n]))
    if not closed:
        bm.faces.new(rings[0])
        bm.faces.new(rings[-1])
    return add(bm, mat, place, **{'grain': 'x', **k})


def loop(r, tube_r, mat, place=Matrix(), n=40, m=8, **k):
    return tube([(r * math.cos(i / n * 2 * PI), 0, r * math.sin(i / n * 2 * PI)) for i in range(n)], tube_r, mat, place, m, True, **k)


def sheet(cols, rows, fn, mat, place=Matrix(), thick=0, cloth=None, **k):
    """A surface from fn(u, t), both 0..1. cloth is its size laid flat, so weave and print follow the folds."""
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new('sheet')
    v = [[bm.verts.new(fn(i / cols, j / rows)) for i in range(cols + 1)] for j in range(rows + 1)]
    for j in range(rows):
        for i in range(cols):
            f = bm.faces.new((v[j][i], v[j][i + 1], v[j + 1][i + 1], v[j + 1][i]))
            for l, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                l[uv].uv = (a / cols, b / rows)
    if cloth:
        k['flat'] = [(i / cols * cloth[0], j / rows * cloth[1]) for j in range(rows + 1) for i in range(cols + 1)]
    if thick:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=thick)
    return add(bm, mat, place, **k)


def fuse(count, mat, voxel=.006, tris=3000, soften=5):
    """Melt the last few parts into one soft body, like stuffing sewn into a single skin."""
    global _parts
    group, _parts = _parts[-count:], _parts[:-count]
    bpy.ops.object.select_all(action='DESELECT')
    for o in group:
        o.select_set(True)
    bpy.context.view_layer.objects.active = group[0]
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    q = o.modifiers.new('melt', 'REMESH')
    q.mode, q.voxel_size = 'VOXEL', voxel
    bpy.ops.object.modifier_apply(modifier='melt')
    q = o.modifiers.new('soften', 'SMOOTH')
    q.factor, q.iterations = .5, soften
    bpy.ops.object.modifier_apply(modifier='soften')
    o.data.calc_loop_triangles()
    q = o.modifiers.new('slim', 'DECIMATE')
    q.ratio = min(1, tris / len(o.data.loop_triangles))
    bpy.ops.object.modifier_apply(modifier='slim')
    me = o.data
    if 'co' in me.attributes:
        me.attributes.remove(me.attributes['co'])
    a = me.attributes.new('co', 'FLOAT_VECTOR', 'POINT')
    for i, v in enumerate(me.vertices):
        a.data[i].vector = (v.co.x, v.co.z, -v.co.y)
    if '_finish' in me.attributes:
        me.attributes.remove(me.attributes['_finish'])
    me.attributes.new('_finish', 'FLOAT', 'POINT').data.foreach_set('value', [mat['finish']] * len(me.vertices))
    me.materials.clear()
    me.materials.append(mat)
    me.polygons.foreach_set('material_index', [0] * len(me.polygons))
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    _parts.append(o)
    return o


# ---------------------------------------------------------------- finish

def finish(name, size=512, pivot=(0, 0, 0), keep_uv=False, tris=0, grow=1):
    """Join the parts made so far, paint them into one picture and keep a single clean mesh.
    grow draws a small thing bigger than life: model it in its real size, and it is enlarged after painting."""
    global _parts
    bpy.ops.object.select_all(action='DESELECT')
    for o in _parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = _parts[0]
    if len(_parts) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    _parts = []
    o.name = o.data.name = name
    o.data.calc_loop_triangles()
    if tris and tris < len(o.data.loop_triangles):
        q = o.modifiers.new('slim', 'DECIMATE')
        q.ratio = tris / len(o.data.loop_triangles)
        bpy.ops.object.modifier_apply(modifier='slim')
    if not keep_uv:
        while o.data.uv_layers:
            o.data.uv_layers.remove(o.data.uv_layers[0])
        o.data.uv_layers.new(name='UVMap')
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.006)
        bpy.ops.uv.average_islands_scale()
        bpy.ops.uv.pack_islands(margin=.006, rotate=True)
        bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new(name, size, size)
    for slot in o.material_slots:
        t = slot.material.node_tree
        q = t.nodes.new('ShaderNodeTexImage')
        q.image = img
        t.nodes.active = q
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    # Only this object may shade itself while it is painted.
    others = [x for x in bpy.data.objects if x is not o and not x.hide_render]
    for x in others:
        x.hide_render = True
    bpy.ops.object.bake(type='EMIT', margin=6)
    for x in others:
        x.hide_render = False
    for slot in o.material_slots:
        t = slot.material.node_tree
        for q in [q for q in t.nodes if q.type == 'TEX_IMAGE' and q.image == img]:
            t.nodes.remove(q)
    img.pack()
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = .9
    q = m.node_tree.nodes.new('ShaderNodeTexImage')
    q.image = img
    m.node_tree.links.new(q.outputs[0], b.inputs['Base Color'])
    o.data.materials.clear()
    o.data.materials.append(m)
    o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons))
    if 'co' in o.data.attributes:
        o.data.attributes.remove(o.data.attributes['co'])
    p = g(*pivot)
    o.data.transform(Matrix.Scale(grow, 4) @ Matrix.Translation(-p))
    o.location = p * grow
    me = o.data
    me.calc_loop_triangles()
    print(f'MADE {name}: {len(me.loop_triangles)} triangles, {size}px')
    return o


_pieces = []


def piece(name, pivot=(0, 0, 0), tris=0):
    """Close off the parts made so far as one object that can move on its own. finish_pieces paints them all."""
    global _parts
    bpy.ops.object.select_all(action='DESELECT')
    for o in _parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = _parts[0]
    if len(_parts) > 1:
        bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    _parts = []
    o.name = o.data.name = name
    o.data.calc_loop_triangles()
    if tris and tris < len(o.data.loop_triangles):
        q = o.modifiers.new('slim', 'DECIMATE')
        q.ratio = tris / len(o.data.loop_triangles)
        bpy.ops.object.modifier_apply(modifier='slim')
    _pieces.append((o, pivot))


def finish_pieces(name, size=1024, together=False):
    """Paint every piece into one shared picture. together lets them shade each other, for things that never move apart.
    together='below' shades each piece only by the ones made before it, for a cover that is put on later."""
    global _pieces
    objects = [o for o, _ in _pieces]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:
        while o.data.uv_layers:
            o.data.uv_layers.remove(o.data.uv_layers[0])
        o.data.uv_layers.new(name='UVMap')
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    gap = 6 / size
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=gap)
    bpy.ops.uv.average_islands_scale()
    bpy.ops.uv.pack_islands(margin=gap, rotate=True)
    bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new(name, size, size)
    for m in {slot.material for o in objects for slot in o.material_slots}:
        q = m.node_tree.nodes.new('ShaderNodeTexImage')
        q.image = img
        q.name = 'target'
        m.node_tree.nodes.active = q
    everything = [x for x in bpy.data.objects]
    for o in objects:
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        for x in everything:
            x.hide_render = not (x is o or (together and x in objects and (together != 'below' or objects.index(x) < objects.index(o))))
        bpy.ops.object.bake(type='EMIT', margin=4, use_clear=False)
    for x in everything:
        x.hide_render = False
    img.pack()
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    q = m.node_tree.nodes.new('ShaderNodeTexImage')
    q.image = img
    m.node_tree.links.new(q.outputs[0], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .9
    for o, pivot in _pieces:
        me = o.data
        me.materials.clear()
        me.materials.append(m)
        me.polygons.foreach_set('material_index', [0] * len(me.polygons))
        if 'co' in me.attributes:
            me.attributes.remove(me.attributes['co'])
        p = g(*pivot)
        me.transform(Matrix.Translation(-p))
        o.location = p
        me.calc_loop_triangles()
        print(f'MADE {o.name}: {len(me.loop_triangles)} triangles, shares {size}px')
    _pieces = []


def export(name, objects=None):
    os.makedirs(OUT, exist_ok=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects or [o for o in bpy.data.objects if o.type == 'MESH']:
        o.select_set(True)
    path = os.path.abspath(os.path.join(OUT, name + '.glb'))
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_image_format='WEBP',
                              export_image_quality=86, export_yup=True, export_apply=True, export_animations=False, export_attributes=True)
    print('SAVED', path, os.path.getsize(path) // 1024, 'KB')


def studio(path, aim=(0, .25, 0), eye=(.7, .8, 1.3), lens=50, size=700):
    """A quick portrait under plain soft light, for judging the shape before it enters the game."""
    s = bpy.context.scene
    w = bpy.data.worlds.new('studio')
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (1, .95, .9, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = .75
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy, sun.data.angle = 2.2, .35
    sun.rotation_euler = (.6, .35, .4)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.lens = lens
    cam.location = g(*eye)
    cam.rotation_euler = (g(*aim) - g(*eye)).to_track_quat('-Z', 'Y').to_euler()
    for o in (sun, cam):
        s.collection.objects.link(o)
    s.camera = cam
    s.render.resolution_x = s.render.resolution_y = size
    s.cycles.samples = 32
    s.view_settings.view_transform = 'Standard'
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
    for o in (sun, cam):
        bpy.data.objects.remove(o)
