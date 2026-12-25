"""The four pieces of clothing, folded. hanging.py makes the same four on their hangers."""
from kit import *

WHITE, CREAM, RED, WINE = 0xfffaf0, 0xfff1d8, 0xc9393b, 0x8f2734
MINT, DEEP, HONEY, WOODEN = 0x86c0a8, 0x3c8074, 0xf2b35c, 0x96603f
PETAL, CORAL, GOLD = 0xe98a80, 0xe0786c, 0xe2a546
VIEW = dict(aim=(0, .02, -.02), eye=(.34, .62, .86), lens=46)
SPREAD = [(-.18, 0, -.15), (.18, 0, -.15), (-.18, 0, .17), (.18, 0, .17)]

floral = lambda: paint(CREAM, 'floral', PETAL, repeat=2.0)
gingham = lambda: paint(HONEY, 'check', 0xffe9bd)


class Stack:
    """Cloth folded back and forth over itself. s runs along it: over the top toward the player, round the front, and under."""

    def __init__(self, w, d, th, layers, lift=0, z=0, seed=0, gap=.0012, puff=.0085, pleat=0):
        self.w, self.d, self.th, self.layers, self.z, self.seed, self.puff, self.pleat = w, d, th, layers, z, seed, puff, pleat
        self.step, self.base = th + gap, lift + th / 2
        self.r = self.step / 2
        self.flat, self.turn = 2 * d, PI * self.r
        self.length = layers * self.flat + (layers - 1) * self.turn

    def path(self, s):
        i = 0
        while True:
            y, k = self.base + (self.layers - 1 - i) * self.step, 1 if i % 2 == 0 else -1
            if s <= self.flat or i == self.layers - 1:
                return Vector((0, y, k * (s - self.d) + self.z)), Vector((0, k, 0)), i
            s -= self.flat
            if s <= self.turn:
                a = s / self.r
                return Vector((0, y - self.r + self.r * math.cos(a), k * (self.d + self.r * math.sin(a)) + self.z)), Vector((0, k * math.cos(a), math.sin(a))), i + .5
            s -= self.turn
            i += 1

    def point(self, q, s, side=1, out=0):
        """q runs -1..1 across the cloth. side 1 is the face you see on top."""
        p, n, i = self.path(s)
        end = min(1, s / .012, (self.length - s) / .012)
        edge = max(0, 1 - abs(q) ** 4.2) ** .46 * math.sqrt(max(0, 1 - (1 - end) ** 2))
        # Lower layers never line up perfectly.
        w = self.w * (1 + .016 * math.sin(i * 2.3 + self.seed) + .007 * math.sin(s * 23 + self.seed * 3))
        # Corners stay round, because folded cloth never makes a sharp one.
        w *= 1 - .055 * math.exp(-((s - self.flat - self.turn / 2) / .016) ** 2) - .045 * math.exp(-(s / .014) ** 2)
        x = q * w + .0028 * math.sin(i * 3.1 + self.seed)
        t = self.th / 2 * edge
        v = p + Vector((x, 0, 0)) + n * (side * t + side * out)
        if side > 0 and i < 1:
            f = min(1, max(0, 1 - (s - self.flat) / self.turn)) if s > self.flat else 1
            a = self.seed * 5.3
            soft = .0042 * noise.noise(Vector((x * 12 + a, s * 13, .4)))
            # Creases run in from the sides and gather where the cloth turns over.
            pull = .0062 * noise.noise(Vector((x * 6 + a, s * 34 + x * 22, 1.7))) * abs(q) ** 1.3
            fold = .0048 * noise.noise(Vector((x * 40 + a, s * 6, 3.1))) * math.exp(-((s - self.flat) / .05) ** 2)
            v += n * edge * f * (soft + pull + fold + self.puff * (1 - q * q) * math.sin(PI * min(1, s / self.flat)))
        if self.pleat and side > 0 and i < 1:
            v += n * edge * .0034 * ((x / self.pleat) % 1)
        return v

    def skin(self, mat, s0=0, s1=None, out=0, cols=56):
        s1 = self.length if s1 is None else s1
        stops = [s0]
        while stops[-1] < s1 - 1e-6:
            s = stops[-1]
            bend = any(abs(s - (k * (self.flat + self.turn) + self.flat + self.turn / 2)) < self.turn / 2 + .002 for k in range(self.layers))
            edge = s < .013 or s > self.length - .016
            stops.append(min(s1, s + (.0032 if bend or edge else .0125)))
        half = cols // 2
        def across(i):
            if self.pleat:
                u = i / half
                return (1 - 2 * u, 1) if i <= half else (2 * (i - half) / half - 1, -1)
            a = i / cols * 2 * PI
            return power(math.cos(a), .62), 1 if i <= half else -1
        rows = len(stops) - 1
        fn = lambda a, t: self.point(across(round(a / (2 * PI) * cols))[0], stops[round(t * rows)], across(round(a / (2 * PI) * cols))[1], out)
        flat = []
        for s in stops:
            for i in range(cols):
                q, side = across(i)
                flat.append((q * self.w if side > 0 else .5 - q * self.w, s))
        return bag(cols, rows, fn, mat, flat=flat, smooth=30 if self.pleat else 180)

    def top(self, x, s, out=0):
        return self.point(x / self.w, s, 1, out)

    def strip(self, x0, x1, s0, s1, mat, out=.0006, thick=.0016, cols=4, rows=20):
        # The border dips into the cloth beneath, so the patch reads as sewn on.
        def fn(u, t):
            i, j = round(u * (cols + 2)), round(t * (rows + 2))
            rim = i in (0, cols + 2) or j in (0, rows + 2)
            a, b = min(1, max(0, (i - 1) / cols)), min(1, max(0, (j - 1) / rows))
            return self.top(x0 + (x1 - x0) * a, s0 + (s1 - s0) * b, -.0010 if rim else out + thick)
        sheet(cols + 2, rows + 2, fn, mat, smooth=50, cloth=(x1 - x0, s1 - s0))

    def turned(self, x, s, out=0):
        """Stand something on the cloth."""
        return Matrix.Translation(self.top(x, s, out)) @ Vector((0, 1, 0)).rotation_difference(self.path(s)[1]).to_matrix().to_4x4()


def button(place, color, r=.0058):
    m = paint(color, 'glaze')
    lathe([(0, .0004), (r, .0004), (r * 1.04, .0016), (r * .92, .0026), (r * .66, .0021), (0, .0021)], m, place, n=14)
    for dx, dz in ((-1, -1), (1, 1), (-1, 1), (1, -1)):
        sheet(1, 1, lambda u, t: ((dx * .25 + (u - .5) * .26) * r, .0023, (dz * .25 + (t - .5) * .26) * r), paint(0x5a3a33), place)


def stitches(points, color, r=.0007, on=.62):
    m = paint(color, 'cloth')
    for a, b in zip(points, points[1:]):
        a, b = Vector(a), Vector(b)
        tube([a, a.lerp(b, on)], r, m, n=4)


def crest(place, s=1):
    """School badge: a gold-edged red shield with an open book."""
    def shield(w, h, y, mat):
        def fn(u, t):
            half = w * (1 if t < .5 else math.cos((t - .5) * PI) ** .62)
            return (2 * u - 1) * half * s, y * s, (t - .5) * h * s
        sheet(8, 12, fn, mat, place, thick=.0008, smooth=60)
    shield(.0128, .0310, .0012, paint(GOLD, 'cloth'))
    shield(.0106, .0266, .0024, paint(0xb52c31, 'cloth'))
    for k in (-1, 1):
        sheet(2, 1, lambda u, t, k=k: (k * .0072 * u * s, (.0036 + .0009 * math.sin(u * PI)) * s, (.0010 + .0062 * t - .0022 * u) * s), paint(CREAM), place, thick=.0005)
    blob(.0022 * s, .0010 * s, .0032 * s, paint(0xffd36a, 'glaze'), place @ at(0, .0036 * s, -.0062 * s), n=8)


def neck(st, s, rx, rz, deep):
    """The opening you see into, with a sewn-in name label."""
    c = st.top(0, s, .0010)
    sheet(28, 3, lambda u, t: (c.x + rx * t * math.cos(2 * PI * u), c.y + .0012 * t + .0010, c.z + rz * t * math.sin(2 * PI * u)), paint(deep, 'cloth'), smooth=180)
    tag = at(c.x, c.y + .0034, c.z - rz * .52)
    block(.0170, .0010, .0092, paint(0xfff6e2, 'cloth'), tag, r=.0004, seg=1)
    block(.0100, .0004, .0014, paint(0xb9564c), tag @ at(0, .0007, 0), r=.0001, seg=1)
    return c


def rib_collar(st, s, mat, edge=None, rx=.041, rz=.030, w=.0115):
    c = neck(st, s, rx, rz, 0x5d8f80)
    def band(u, t, grow=0, up=0):
        a, b = 2 * PI * u, t * PI
        r = 1 + 0 * a
        return (c.x + (rx + w * t + grow) * math.cos(a), c.y + .0010 + .0062 * math.sin(b) ** .7 + up, c.z + (rz + w * t + grow) * math.sin(a))
    sheet(44, 6, band, mat, smooth=180, cloth=(.26, w))
    if edge:
        loop(1, .0009 / .045, edge, at(c.x, c.y + .0030, c.z) @ Matrix.Diagonal((rx + w * .98, .05, rz + w * .98, 1)), n=40, m=5)


def shirt_collar(st, s, mat, deep, rx=.038, rz=.027, point=.036, wide=.030):
    """Two leaves that fold down from the neck and end in soft points."""
    c = neck(st, s, rx, rz, deep)
    def rim(f, k, y):
        return Vector((c.x + k * rx * math.sin(f), c.y + y, c.z - rz * math.cos(f)))
    for k in (-1, 1):
        outer = curve([rim(0, k, .003) + Vector((0, 0, -.022)), rim(.9, k, .003) + Vector((k * .016, 0, -.016)), rim(1.7, k, .003) + Vector((k * .026, 0, .003)),
                       rim(2.35, k, .003) + Vector((k * (wide + .004), 0, point * .62)), rim(PI, k, .003) + Vector((k * wide, 0, point))], 6)
        def leaf(u, t):
            f = PI * u * .985
            a = rim(f, k, .0125 - .0040 * u)
            i = u * (len(outer) - 1)
            b = outer[int(i)].lerp(outer[min(len(outer) - 1, int(i) + 1)], i % 1)
            p = a.lerp(b, t)
            p.y += .0055 * math.sin(PI * min(1, t * 1.15)) + .0008 * math.sin(u * 19)
            return p
        sheet(24, 6, leaf, mat, thick=.0024, smooth=60, cloth=(.10, .032))
        # Inside of the stand, so the collar has a front and a back.
        sheet(20, 2, lambda u, t: rim(PI * u, k, .0120 - .0105 * t) + Vector((0, 0, 0)), paint(deep, 'cloth'), smooth=180)
        stitches([leaf(i / 26, .88) + Vector((0, .0004, 0)) for i in range(2, 26)] + [leaf(.955, .88 - .11 * i) + Vector((0, .0004, 0)) for i in range(7)], 0xd8c3a4 if mat['finish'] else 0xffffff, .0005)
    return c


def round_collar(st, s, mat, piping, deep, rx=.040, rz=.030, w=.034):
    c = neck(st, s, rx, rz, deep)
    for k in (-1, 1):
        def leaf(u, t):
            f = PI * (.985 * u)
            reach = w * max(0, math.sin(min(1, u * .80 + .20) * PI)) ** .42
            r = t * reach
            return Vector((c.x + k * (rx + r) * math.sin(f), c.y + .0095 - .0075 * t + .0060 * math.sin(PI * t), c.z - (rz + r * .92) * math.cos(f)))
        sheet(28, 6, leaf, mat, thick=.0024, smooth=60, cloth=(.10, .034))
        tube([leaf(i / 30, 1) + Vector((0, .0008, 0)) for i in range(31)], .0015, piping, n=5)


def bow(place, mat, s=1):
    for k in (-1, 1):
        def wing(q):
            pinch = .30 + .70 * min(1, abs(q.x + k) / 1.15)
            return q.x, q.y * pinch, q.z * pinch * (1 + .10 * math.sin(q.x * 9))
        blob(.0175 * s, .0062 * s, .0125 * s, mat, place @ at(k * .0170 * s, .0048 * s, -.001 * s, ry=k * .16), n=18, shape=wing)
        sheet(3, 8, lambda u, t, k=k: (k * (.003 + .016 * t) * s + (u - .5) * (.0060 + .0070 * t) * s, (.0030 + .0016 * math.sin(t * 7)) * s, (.004 + .030 * t) * s - abs(u - .5) * .006 * t * s), mat, place, thick=.0012 * s, smooth=60)
    blob(.0060 * s, .0058 * s, .0066 * s, mat, place @ at(0, .0052 * s, 0), n=12)


def uniform():
    """Primary school uniform: a white shirt lying on its red pleated skirt."""
    skirt = Stack(.146, .121, .0118, 2, seed=2, puff=.001, pleat=.0243)
    skirt.skin(paint(RED, 'cloth'), cols=96)
    shirt = Stack(.127, .101, .0125, 2, lift=.0245, z=-.014, seed=4)
    white = paint(WHITE, 'cloth')
    shirt.skin(white)
    s = .043
    end = shirt.flat + shirt.turn * .9
    shirt.strip(-.0110, .0110, s + .030, end, white, thick=.0018, rows=26)
    for x in (-.0088, .0088):
        stitches([shirt.top(x, s + .036 + i * .0075, .0026) for i in range(20)], 0xd9c7ae, .0005)
    shirt_collar(shirt, s, white, 0xd9c9b4)
    for i in range(3):
        button(shirt.turned(0, s + .068 + i * .043, .0022), WOODEN, .0050)
    # Patch pocket with the badge.
    shirt.strip(.036, .086, .106, .162, white, thick=.0020, rows=8, cols=6)
    shirt.strip(.036, .086, .106, .1145, white, out=.0022, thick=.0014, rows=2, cols=6)
    stitches([shirt.top(.0385, .118 + i * .0062, .0028) for i in range(7)] + [shirt.top(.0385 + i * .0065, .1594, .0028) for i in range(8)] + [shirt.top(.0835, .1594 - i * .0062, .0028) for i in range(7)], 0xd9c7ae, .0005)
    crest(shirt.turned(.061, .137, .0022), .92)
    return finish('uniformFlat', 768, tris=8000)


def dress():
    """Cotton dress with small flowers, a round collar and a sash."""
    st = Stack(.146, .122, .0148, 3, seed=1)
    st.skin(floral())
    coral = paint(CORAL, 'cloth')
    st.skin(coral, st.length - .020, st.length, .0012, cols=48)
    round_collar(st, .050, coral, paint(CREAM, 'cloth'), 0xc9a892)
    st.strip(-.0085, .0085, .087, .166, paint(CREAM, 'cloth'), rows=10)
    for i in range(2):
        button(st.turned(0, .106 + .032 * i, .0020), 0xfff6e6, .0050)
    st.skin(coral, .1660, .1865, .0019, cols=56)
    bow(st.turned(0, .1765, .0012), coral, 1.25)
    return finish('dressFlat', 768, tris=6500)


def mint():
    """Ringer T-shirt: dark ribbing at the neck and two stripes across the chest."""
    st = Stack(.146, .122, .0145, 3, seed=3)
    st.skin(paint(MINT, 'cloth'))
    deep, cream = paint(DEEP, 'cloth'), paint(CREAM, 'cloth')
    st.skin(cream, .1300, .1465, .0007)
    st.skin(deep, .1525, .1625, .0007)
    st.skin(deep, st.length - .017, st.length, .0012, cols=48)
    rib_collar(st, .049, paint(DEEP, 'rib'), cream)
    return finish('mintFlat', 768, tris=5000)


def honey():
    """Checked shirt with an open collar, wooden buttons and a pocket."""
    st = Stack(.148, .122, .0148, 3, seed=6)
    cloth_ = gingham()
    st.skin(cloth_)
    s = .046
    st.strip(-.0125, .0125, s + .030, st.flat + st.turn * .9, cloth_, thick=.0019, rows=28)
    shirt_collar(st, s, cloth_, 0xc98f4d, point=.040, wide=.034)
    for i in range(3):
        button(st.turned(0, s + .072 + i * .049, .0022), WOODEN, .0062)
    st.strip(.044, .100, .118, .178, cloth_, thick=.0021, rows=8, cols=6)
    st.strip(.044, .100, .118, .128, paint(0xffe3ae, 'cloth'), out=.0023, thick=.0014, rows=2, cols=6)
    stitches([st.top(.0465, .131 + i * .0063, .0030) for i in range(8)] + [st.top(.0465 + i * .0066, .1752, .0030) for i in range(9)] + [st.top(.0975, .1752 - i * .0063, .0030) for i in range(8)], 0xfff3d8, .0006)
    return finish('honeyFlat', 768, tris=6500)


def clothes():
    for make in (uniform, dress, mint, honey):
        make()
