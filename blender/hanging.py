"""The same four pieces of clothing on their hangers. The origin sits just under the rail."""
from kit import *
from clothes import WHITE, CREAM, RED, WINE, MINT, DEEP, HONEY, WOODEN, CORAL, GOLD, floral, gingham, button, stitches, crest, bow

VIEW = dict(aim=(0, -.24, 0), eye=(.35, .10, 1.95), lens=46)
SPREAD = [(-.62, 0, 0), (-.20, 0, 0), (.22, 0, 0), (.62, 0, 0)]


class Top:
    """A shirt body hanging from two shoulders. a runs around it, t from the shoulders down to the hem."""

    def __init__(self, hem, wide, seed, waist=.138, depth=.050, dip=.075, folds=.011, count=3.4, curve_=0):
        self.hem, self.wide, self.seed, self.waist, self.depth, self.dip, self.folds, self.count, self.curve_ = hem, wide, seed, waist, depth, dip, folds, count, curve_

    def rim(self, q, front):
        """Height of the shoulder line, dipping at the neck."""
        return .050 - .083 * abs(q) ** 1.5 - (self.dip if front else .014) * max(0, 1 - (abs(q) / .37) ** 2) ** .62

    def width(self, t):
        s = lambda v: v * v * (3 - 2 * v)
        return .160 + (self.waist - .160) * s(min(1, t / .26)) + (self.wide - self.waist) * s(max(0, (t - .26) / .74))

    def point(self, a, t, out=0):
        c, s = math.cos(a), math.sin(a)
        q, f = power(c, .80), 1 if s >= 0 else -1
        return self.at_(q, f, t, out)

    def at_(self, q, f, t, out=0):
        aq = abs(q)
        top = self.rim(q, f > 0)
        y = top + (self.hem - top) * t + self.curve_ * aq ** 3 * t ** 3
        hole = .036 * math.sqrt(max(0, 1 - (aq / .37) ** 2))
        start = max(hole, .013 * (1 - aq ** 6))
        full = (self.depth + .016 * t) * math.sqrt(max(0, 1 - aq ** 3.0))
        round_ = math.sqrt(max(0, 1 - (1 - min(1, t / .17)) ** 2))
        z = start + (full - start) * round_ if full > start else full + (start - full) * (1 - round_)
        # Folds hang from the shoulders and open toward the hem.
        n = self.seed * 3.7 + (0 if f > 0 else 9)
        ripple = math.sin(q * self.count * PI + n + t * .9) + .55 * math.sin(q * self.count * 1.9 * PI - n + t * 1.7)
        z += self.folds * ripple * (.16 + .84 * t) * t ** .5 * (1 - aq ** 5)
        # Slanting creases from the neck and the armpits.
        drag = noise.noise(Vector((q * 5 + y * 22 + n, y * 9, .7))) * math.exp(-((t - .26) / .24) ** 2)
        z += (.0075 * drag + .0030 * noise.noise(Vector((q * 9 + n, y * 26, 2.2)))) * min(1, t * 8) * (1 - aq ** 6)
        x = q * (self.width(t) + out * .7) + .004 * t * math.sin(y * 21 + n)
        return Vector((x, y, f * (z + out)))

    def on(self, x, y, out=0, f=1):
        """The surface point in front of a given x and y."""
        t = .5
        for _ in range(7):
            q = max(-1, min(1, x / self.width(t)))
            top = self.rim(q, f > 0)
            t = max(0, min(1, (y - top) / (self.hem + self.curve_ * abs(q) ** 3 * t ** 3 - top)))
        return self.at_(q, f, t, out)

    def body(self, mat, t0=0, t1=1, out=0, rows=26, cols=68, thick=.0024):
        sheet(cols, rows, lambda u, t: self.point(u * 2 * PI, t0 + (t1 - t0) * t, out), mat, thick=thick, smooth=180, cloth=(self.wide * 4.1, abs(self.hem) * (t1 - t0) * 1.05))

    def patch(self, x0, x1, y0, y1, mat, out=.0024, cols=4, rows=10, shape=None):
        def fn(u, t):
            i, j = round(u * (cols + 2)), round(t * (rows + 2))
            rim = i in (0, cols + 2) or j in (0, rows + 2)
            a, b = min(1, max(0, (i - 1) / cols)), min(1, max(0, (j - 1) / rows))
            y = y0 + (y1 - y0) * b
            return self.on(x0 + (x1 - x0) * a, y - (shape(a) * b if shape else 0), -.0014 if rim else out)
        sheet(cols + 2, rows + 2, fn, mat, smooth=50, cloth=(x1 - x0, abs(y1 - y0)))

    def facing(self, x, y, out=0):
        """Stand something on the front, its own up pointing away from the cloth and its own back pointing up."""
        p, dx, dy = self.on(x, y, out), self.on(x + .006, y) - self.on(x - .006, y), self.on(x, y + .008) - self.on(x, y - .008)
        right = dx.normalized()
        normal = right.cross(dy).normalized()
        down = right.cross(normal)
        return Matrix.Translation(p) @ Matrix((right, normal, down)).transposed().to_4x4()

    def over(self, p, gap=.0040):
        """Lift a point until it lies on top of the cloth."""
        p = Vector(p)
        q = max(-1, min(1, p.x / .160))
        if p.z >= 0:
            p.z = max(p.z, self.on(p.x, p.y, gap).z)
        if abs(p.z) < .034:
            p.y = max(p.y, self.rim(q, False) - .55 * abs(p.z) + gap)
        return p

    def neck(self, f, k):
        """Around the neck: f from 0 at the back to PI at the front."""
        x = k * .056 * math.sin(f)
        return self.at_(x / .160, 1 if f > PI / 2 else -1, 0)


def hanger():
    wood, brass = paint(0xb87a45, 'wood'), paint(0xdfa550, 'metal')
    tube(curve([(-.142, -.046, 0), (-.096, -.010, 0), (-.040, .020, 0), (0, .030, 0), (.040, .020, 0), (.096, -.010, 0), (.142, -.046, 0)], 4), lambda t: .0072 + .0030 * math.sin(PI * t), wood, n=8)
    turn = Matrix.Rotation(.44, 4, 'Y')
    arc = [(0, .030, 0), (0, .070, 0), (0, .100, 0)] + [(.040 * math.cos(a), .148 + .041 * math.sin(a), 0) for a in [PI * (-.5 + j / 12) for j in range(0, 17)]]
    tube(arc, .0042, brass, turn, n=7)
    blob(.0062, .0062, .0062, brass, turn @ at(*arc[-1]), n=8)


def label(top, name=0xb9564c):
    p = top.at_(0, -1, .035)
    block(.026, .015, .0010, paint(0xfff6e2, 'cloth'), at(p.x, p.y, p.z + .0040, rx=.15), r=.0004, seg=1)
    block(.015, .0022, .0004, paint(name), at(p.x, p.y, p.z + .0052, rx=.15), r=.0001, seg=1)


def sleeves(mat, trim=None, stripe=None, long=.135, angle=.92, fat=(.060, .052), puff=0, seed=0, band=.13, gather=0):
    for k in (-1, 1):
        def arm(u, t, out=0):
            a = 2 * PI * u
            dx, dy = math.cos(angle), -math.sin(angle)
            bend = .010 * math.sin(t * PI)
            r = fat[0] + (fat[1] - fat[0]) * t + puff * math.sin(min(1, t * 1.06) * PI) ** .8 + out
            flat = r * (.74 + .10 * t) + puff * .3 * math.sin(t * PI)
            n = seed * 2.1 + k
            crease = .0046 * noise.noise(Vector((math.cos(a) * 1.7 + n, math.sin(a) * 1.7, t * 4.2))) * min(1, t * 4)
            crease += gather * math.sin(a * 11 + n) * (math.exp(-((t - .84) / .13) ** 2) + .8 * math.exp(-((t - .10) / .12) ** 2))
            up, side = math.cos(a) * (r + crease), math.sin(a) * (flat + crease)
            # The underside is shorter, so the sleeve falls close to the body.
            reach = t * long * (1 - .16 * max(0, -math.cos(a)))
            return Vector((k * (.100 + dx * reach + .80 * up + bend * .4), -.060 + dy * reach + .60 * up + bend, side))
        sheet(34, 14, lambda u, t: arm(u, t), mat, thick=.0024, smooth=180, cloth=(.33, long))
        if trim:
            sheet(34, 2, lambda u, t: arm(u, 1 - band + (band + .012) * t, .0018), trim, thick=.0026, smooth=180, cloth=(.33, long * band))
        if stripe:
            sheet(34, 1, lambda u, t: arm(u, 1 - band - .085 + .055 * t, .0012), stripe, smooth=180, cloth=(.33, .01))


def shirt_collar(top, mat, deep, tip=(.047, -.050), stand=.013):
    for k in (-1, 1):
        n = lambda f: top.neck(f, k)
        front = n(PI)
        ends = curve([n(0) + Vector((0, -.012, -.016)), n(.8) + Vector((k * .014, -.010, -.014)), n(PI / 2) + Vector((k * .026, -.004, .001)),
                      top.on(k * .070, front.y + .026, .0070), top.on(k * tip[0], front.y + tip[1], .0050)], 7)
        def leaf(u, t):
            f = PI * u * .99
            a = n(f) + Vector((0, stand - .005 * u, .002 * u))
            i = u * (len(ends) - 1)
            b = ends[int(i)].lerp(ends[min(len(ends) - 1, int(i) + 1)], i % 1)
            p = a.lerp(b, t)
            lift = math.sin(PI * min(1, t * 1.05))
            return top.over(p + Vector((0, .0065 * lift * (1 - .4 * u), (.0075 * u - .0035 * (1 - u)) * lift)), .0030) if t > .2 else p
        sheet(26, 6, leaf, mat, thick=.0026, smooth=60, cloth=(.12, .045))
        sheet(22, 2, lambda u, t: n(PI * u) + Vector((0, stand - .001 - .017 * t, 0)), paint(deep, 'cloth'), smooth=180)
        stitches([leaf(i / 28, .89) + Vector((0, 0, .0006 if i > 13 else 0)) for i in range(12, 28)] + [leaf(.955, .89 - .1 * i) + Vector((0, 0, .0006)) for i in range(7)], 0xd8c3a4, .0007)


def sew(top, x0, x1, y0, y1, color):
    """Stitches along the sides and bottom of a pocket."""
    n = lambda a, b: max(2, int(abs(b - a) / .0078))
    line = [(x0, y0 + (y1 - y0) * i / n(y0, y1)) for i in range(n(y0, y1) + 1)] + [(x0 + (x1 - x0) * i / n(x0, x1), y1) for i in range(1, n(x0, x1) + 1)] + [(x1, y1 + (y0 - y1) * i / n(y0, y1)) for i in range(1, n(y0, y1) + 1)]
    stitches([top.on(x, y, .0034) for x, y in line], color, .0007)


def uniform():
    hanger()
    white = paint(WHITE, 'cloth')
    top = Top(-.285, .124, 4, waist=.132, folds=.004)
    top.body(white, rows=20)
    label(top)
    sleeves(white, white, long=.130, seed=2)
    neck = top.neck(PI, 1).y
    top.patch(-.0125, .0125, neck + .004, -.262, white, rows=16)
    for x in (-.0098, .0098):
        stitches([top.on(x, neck - .006 - i * .0085, .0032) for i in range(27)], 0xd9c7ae, .0006)
    shirt_collar(top, white, 0xd9c9b4)
    for i in range(4):
        button(top.facing(0, neck - .034 - i * .047, .0026), WOODEN, .0058)
    top.patch(.040, .096, -.105, -.168, white, rows=6, shape=lambda a: .009 * (1 - abs(2 * a - 1)))
    top.patch(.040, .096, -.105, -.116, white, out=.0040, rows=2)
    sew(top, .0425, .0935, -.119, -.166, 0xd9c7ae)
    crest(top.facing(.068, -.141, .0032), 1.02)
    # Pressed pleats, each one lying over the next.
    def skirt(u, t, out=0):
        a = u * 2 * PI
        lap = (u * 22) % 1
        fold = (.013 * lap ** 1.4 - .004) * (.35 + .65 * t)
        sway = .006 * math.sin(a * 3 + .8) * t
        return Vector(((.139 + .070 * t + fold + out + sway) * math.cos(a), -.262 - .398 * t + .004 * math.sin(a * 5) * t, (.072 + .026 * t + fold * 1.15 + out + sway) * math.sin(a)))
    red = paint(RED, 'cloth')
    sheet(154, 8, skirt, red, thick=.0022, smooth=32, cloth=(1.1, .40))
    band = lambda u, t: Vector((.1445 * math.cos(2 * PI * u), -.253 - .034 * t, .0800 * math.sin(2 * PI * u)))
    sheet(48, 1, band, paint(WINE, 'leather'), thick=.0040, smooth=60, cloth=(.72, .034))
    for x in (-.074, .074):
        z = .0800 * math.sqrt(1 - (x / .1445) ** 2)
        block(.0120, .0460, .0060, red, at(x, -.272, z + .0030, ry=x * 5.4), r=.002, seg=1)
    z = .0845
    path = [(sx * .0215, -.272 + sy * .0150, z) for sx, sy in ((-1, -.7), (-.7, -1), (.7, -1), (1, -.7), (1, .7), (.7, 1), (-.7, 1), (-1, .7))]
    tube(path, .0034, paint(GOLD, 'metal'), n=6, closed=True)
    tube([(-.021, -.272, z + .001), (.018, -.272, z + .003)], .0022, paint(GOLD, 'metal'), n=6)
    return finish('uniformHung', 768, tris=9000)


def dress():
    hanger()
    cotton, coral, cream = floral(), paint(CORAL, 'cloth'), paint(CREAM, 'cloth')
    top = Top(-.232, .112, 1, waist=.126, folds=.003, dip=.060)
    top.body(cotton, rows=16)
    label(top)
    sleeves(cotton, coral, long=.098, angle=.74, fat=(.057, .047), puff=.017, seed=5, band=.15, gather=.0024)
    # Gathered skirt: small at the waist, generous at the hem.
    def skirt(u, t, out=0):
        a = u * 2 * PI
        n = noise.noise(Vector((math.cos(a) * 1.6, math.sin(a) * 1.6, .4)))
        fold = (.0045 + .0135 * t) * (math.sin(a * 11 + 1.5 * n + .6 * t) + .35 * math.sin(a * 23 + 3 * n))
        open_ = t ** .8
        return Vector(((.126 + .084 * open_ + fold * .8 + out) * math.cos(a), -.222 - .420 * t + .007 * math.sin(a * 3 + 1) * t, (.064 + .040 * open_ + fold + out) * math.sin(a)))
    sheet(120, 16, skirt, cotton, thick=.0022, smooth=180, cloth=(1.05, .42))
    sheet(120, 1, lambda u, t: skirt(u, .945 + .057 * t, .0016), coral, thick=.0026, smooth=180, cloth=(1.05, .03))
    sheet(120, 1, lambda u, t: skirt(u, .905 + .012 * t, .0014), coral, smooth=180, cloth=(1.05, .01))
    # Sash and its bow.
    sheet(56, 3, lambda u, t: Vector(((.1310 + .0022 * math.sin(t * PI)) * math.cos(2 * PI * u), -.205 - .032 * t + .002 * math.sin(u * 14), (.0705 + .0030 * math.sin(t * PI)) * math.sin(2 * PI * u))), coral, thick=.0026, smooth=180, cloth=(.62, .032))
    bow(at(0, -.221, .0735, rx=PI / 2), coral, 1.75)
    neck = top.neck(PI, 1).y
    top.patch(-.0095, .0095, neck + .002, -.200, cream, rows=10)
    for i in range(3):
        button(top.facing(0, neck - .044 - i * .036, .0026), 0xfff8ea, .0058)
    # Round collar.
    for k in (-1, 1):
        def leaf(u, t, k=k):
            f = PI * u * .985
            a = top.neck(f, k) + Vector((0, .0085, 0))
            reach = .046 * max(0, math.sin(min(1, .22 + u * .78) * PI)) ** .40
            away = Vector((k * math.sin(f), 0, 0))
            if f < PI / 2:
                b = a + away * reach * .75 + Vector((0, -.012, -.014 - .012 * math.cos(f)))
            else:
                g_ = -math.cos(f)
                x, y = a.x + k * math.sin(f) * reach * .85, a.y - .008 - reach * g_
                b = (a + away * reach * .75 + Vector((0, -.012, -.014))).lerp(top.on(x, y, .0052), min(1, g_ * 2.6))
            p = a.lerp(b, t) + Vector((0, .0040, .0050 * u)) * math.sin(PI * t)
            return top.over(p, .0048) if t > .2 else p
        sheet(30, 6, leaf, coral, thick=.0026, smooth=60, cloth=(.12, .045))
        tube([leaf(i / 32, 1) + Vector((0, 0, .0008)) for i in range(33)], .0017, cream, n=5)
    return finish('dressHung', 768, tris=10000)


def mint():
    hanger()
    cloth_, deep, cream = paint(MINT, 'cloth'), paint(DEEP, 'cloth'), paint(CREAM, 'cloth')
    top = Top(-.452, .158, 3, dip=.052)
    top.body(cloth_)
    label(top, 0x3c8074)
    top.body(cream, .355, .418, .0010, rows=3, thick=0)
    top.body(deep, .440, .478, .0010, rows=2, thick=0)
    top.body(deep, .958, 1.004, .0014, rows=2)
    sleeves(cloth_, deep, cream, long=.140, seed=3)
    rib = paint(DEEP, 'rib')
    def ring_(u, t):
        f = 2 * PI * u
        k = 1 if f <= PI else -1
        p = top.neck(f if f <= PI else 2 * PI - f, k)
        b = t * PI
        front = max(0, -math.cos(f))
        return p + Vector((k * abs(math.sin(f)) * .010 * (t - .30), .0060 - .016 * t * (.35 + .65 * front) + .0020 * math.sin(b), (.0030 + .0050 * math.sin(b)) * (1 if front > 0 else -1) * min(1, abs(math.cos(f)) * 3)))
    sheet(60, 6, ring_, rib, thick=.0020, smooth=180, cloth=(.30, .016))
    return finish('mintHung', 768, tris=7000)


def honey():
    hanger()
    check = gingham()
    top = Top(-.420, .156, 6, curve_=.022)
    top.body(check)
    label(top)
    sleeves(check, check, long=.138, seed=7)
    neck = top.neck(PI, 1).y
    top.patch(-.0140, .0140, neck + .004, -.412, check, rows=24)
    for x in (-.0112, .0112):
        stitches([top.on(x, neck - .006 - i * .0095, .0032) for i in range(37)], 0xfff0cf, .0007)
    shirt_collar(top, check, 0xc98f4d, tip=(.054, -.056))
    for i in range(5):
        button(top.facing(0, neck - .038 - i * .062, .0026), WOODEN, .0068)
    top.patch(.040, .104, -.118, -.190, check, rows=7, shape=lambda a: .010 * (1 - abs(2 * a - 1)))
    top.patch(.040, .104, -.118, -.131, paint(0xffe3ae, 'cloth'), out=.0040, rows=2)
    sew(top, .0430, .1010, -.134, -.188, 0xfff0cf)
    return finish('honeyHung', 768, tris=8500)


def hanging():
    for make in (uniform, dress, mint, honey):
        make()
