from kit import *

BLUE, SKY, RUBBER, NAVY = 0x5f93c4, 0xa9cfe2, 0xfff3dc, 0x3b4a63
PEACH, CORAL, SOLE = 0xffd2a0, 0xe8735a, 0xd85f4e
VIEW = dict(aim=(0, .02, -.01), eye=(.10, .66, .95), lens=62, size=1000)
SPREAD = [(-.17, 0, .06), (.17, 0, .06), (-.17, 0, -.26), (.17, 0, -.26)]


# A real shoe sole, measured along its length from heel (0) to toe (1).
# Each row is (along, reach toward the other foot, reach away from it), as parts of the length.
SOLE_ROWS = [(0, 0, 0), (.012, .045, .045), (.045, .082, .082), (.11, .108, .110), (.20, .115, .120), (.32, .106, .128), (.44, .104, .142),
             (.56, .128, .160), (.68, .158, .168), (.79, .164, .150), (.88, .148, .112), (.945, .116, .064), (.985, .078, .018), (1, .038, -.038)]


def _edge(column):
    """One side of the sole as evenly spaced points, heel to toe."""
    path = curve([(row[column], 0, row[0]) for row in SOLE_ROWS], 8)
    far = [0]
    for p, q in zip(path, path[1:]):
        far.append(far[-1] + (q - p).length)
    out, i = [], 0
    for j in range(129):
        want = far[-1] * j / 128
        while i < len(path) - 2 and far[i + 1] < want:
            i += 1
        out.append(path[i].lerp(path[i + 1], (want - far[i]) / max(1e-9, far[i + 1] - far[i])))
    return out


INNER, OUTER = _edge(1), _edge(2)


def footprint(a, k, length=.290, wide=1.10, grow=0):
    """The outline at angle a: PI/2 is the toe, toward the player, and -PI/2 the heel.
    k says which foot. The big toe lies on the side facing the other shoe, so the two are mirror images."""
    def spot(a):
        a = (a + PI / 2) % (2 * PI)
        right = a <= PI
        f = (a if right else 2 * PI - a) / PI * 128
        i = min(127, int(f))
        table = OUTER if right == (k > 0) else INNER
        p = table[i].lerp(table[i + 1], f - i)
        return Vector((p.x * (1 if right else -1) * wide * length, 0, (p.z - .5) * length))
    p = spot(a)
    if grow:
        d = spot(a + .05) - spot(a - .05)
        p += Vector((d.z, 0, -d.x)).normalized() * grow
    return p


def follow(table, t):
    """Smooth reading of a list of (t, a, b) rows."""
    for (t0, a0, b0), (t1, a1, b1) in zip(table, table[1:]):
        if t <= t1:
            f = (t - t0) / (t1 - t0)
            return a0 + (a1 - a0) * f, b0 + (b1 - b0) * f
    return table[-1][1:]


def smooth_table(rows, steps=8):
    return [tuple(p) for p in curve(rows, steps)]


# How the canvas climbs from the sole to the ankle: (t, how far in, how far up).
OVER_TOE = smooth_table([(0, 0, 0), (.14, .010, .20), (.28, .060, .36), (.42, .180, .455), (.58, .360, .550), (.76, .610, .730), (.90, .850, .905), (1, 1, 1)])
UP_SIDE = smooth_table([(0, 0, 0), (.18, -.04, .24), (.38, .06, .50), (.60, .30, .74), (.80, .64, .90), (1, 1, 1)])
UP_HEEL = smooth_table([(0, 0, 0), (.18, -.10, .22), (.38, -.06, .46), (.60, .14, .68), (.80, .52, .87), (1, 1, 1)])
TOP = .025


def mouth(a):
    s, c = math.sin(a), math.cos(a)
    return Vector((.0295 * c, .0840 + .0065 * s * s + (.006 * -s if s < 0 else 0), -.074 + .0475 * s))


def upper(a, t, k, out=0):
    """The canvas: a goes around the foot, t from the sole up to the ankle."""
    s = math.sin(a)
    low, high = footprint(a, k, grow=-.0010), mouth(a)
    toe = min(1, max(0, (s + .15) / .95))
    toe = toe * toe * (3 - 2 * toe)
    heel = max(0, -s) ** 2
    (it, ut), (i1, u1), (ih, uh) = follow(OVER_TOE, t), follow(UP_SIDE, t), follow(UP_HEEL, t)
    side_in, side_up = i1 + (ih - i1) * heel, u1 + (uh - u1) * heel
    inward, up = side_in + (it - side_in) * toe, side_up + (ut - side_up) * toe
    p = low.lerp(high, inward)
    p.y = TOP + (high.y - TOP) * up
    if out:
        e = .012
        da = upper(a + .06, t, k) - upper(a - .06, t, k)
        dt = upper(a, min(1, t + e), k) - upper(a, max(0, t - e), k)
        n = dt.cross(da).normalized()
        if n.dot(p - Vector((0, .02, p.z * .55))) < 0:
            n = -n
        p += n * out
    return p


def sneaker(place, k):
    canvas, rubber, sky = paint(BLUE, 'cloth'), paint(RUBBER, finish=.25), paint(SKY, 'cloth')
    # Rubber sole: straight walls, rounded edges, a red line around it.
    rows = [(-.0040, 0), (.0015, .0008), (.0030, .0040), (.0032, .0140), (.0030, .0235), (.0016, .0262), (-.0030, .0268)]
    bag(56, 6, lambda a, t: footprint(a, k, grow=rows[round(t * 6)][0]) + Vector((0, rows[round(t * 6)][1], 0)), rubber, place, smooth=50)
    bag(56, 1, lambda a, t: footprint(a, k, grow=.0039) + Vector((0, .0085 + .0042 * t, 0)), paint(0xd8574b), place, cap=False)
    crease = lambda p, t: .0016 * noise.noise(Vector((p.x * 34, p.y * 30, p.z * 30 + k))) * math.sin(PI * t)
    def skin(a, t):
        p = upper(a, t, k)
        return p + Vector((0, crease(p, t), 0))
    bag(56, 16, skin, canvas, place, cap=False)

    def find(x, z, out=0):
        """The point on top of the foot at a given x and z."""
        a, t = PI / 2 - x * 9, .62
        for _ in range(26):
            p = upper(a, t, k)
            a += max(-.12, min(.12, (p.x - x) * 9))
            t = min(1, max(.02, t + max(-.05, min(.05, (p.z - z) * 5))))
        return upper(a, t, k, out)

    # Rubber toe cap, cut straight across the toes the way real ones are.
    def cap(u, t):
        a = PI / 2 + (u - .5) * 2.30
        line = lambda p: .091 + 9 * (p.x + k * .006) ** 2
        lo, hi = 0, .9
        if upper(a, 0, k).z <= line(upper(a, 0, k)):
            hi = 0
        else:
            for _ in range(16):
                m = (lo + hi) / 2
                p = upper(a, m, k)
                lo, hi = (m, hi) if p.z > line(p) else (lo, m)
        return upper(a, hi * t, k, -.0008 if t == 1 or u in (0, 1) else .0019)
    sheet(24, 8, cap, rubber, place, smooth=60)
    # Heel strip with a little loop.
    def back(u, t):
        q = 2 * u - 1
        return upper(-PI / 2 + q * (.34 - .10 * t), .02 + .96 * t, k, -.0008 if u in (0, 1) else .0020)
    sheet(6, 10, back, sky, place, smooth=60)
    # The tongue shows between two stitched strips that carry the eyelets.
    def strip(x0, x1, z0, z1, mat, out, n=12):
        def fn(u, t):
            edge = u in (0, 1) or t in (0, 1)
            z = z0 + (z1 - z0) * t
            return find(x0 + (x1 - x0) * u, z, -.0008 if edge else out)
        sheet(4, n, fn, mat, place, smooth=60)
    strip(-.0105, .0105, .046, -.0285, sky, .0012)
    for s in (-1, 1):
        strip(s * .0095, s * .0205, .050, -.0265, paint(0x4d80b2, 'cloth'), .0026)
        for i in range(13):
            z = .046 - i * .0056
            tube([find(s * .0190, z, .0032), find(s * .0190, z - .0034, .0032)], .0006, paint(0xdfeaf2, 'cloth'), place, n=4)
    tongue = curve([find(0, -.012, .0014), find(0, -.024, .0020), Vector((0, .0985, -.0335)), Vector((0, .1085, -.0420))], 4)
    m = len(tongue) - 1
    def flap(u, t):
        q = 2 * u - 1
        round_ = max(0, t - .72) / .28
        return tongue[round(t * m)] + Vector((q * .0165 * (1 - .22 * round_ ** 2), -.0065 * q * q - .003 * round_ * q * q, -.003 * q * q))
    sheet(8, m, flap, sky, place, thick=.0034, smooth=70)
    # Padded edge around the ankle, and the dark inside.
    tube([mouth(i / 32 * 2 * PI) for i in range(32)], .0044, sky, place, n=8, closed=True)
    floor = lambda a: footprint(a, k, grow=-.012) * 1 + Vector((0, .031, 0))
    bag(28, 5, lambda a, t: mouth(a).lerp(Vector((.034 * math.cos(a), .031, -.062 + .070 * math.sin(a))), t) - Vector((0, .001, 0)), paint(NAVY, 'cloth'), place, cap=False)
    sheet(14, 2, lambda u, t: (.036 * math.cos(u * 2 * PI) * t, .0318, -.062 + .072 * math.sin(u * 2 * PI) * t), paint(0x7c8ba1, 'cloth'), place)
    # Laces: one straight bar at the bottom, then crossed up to a bow.
    lace = paint(0xfffaf0, 'cloth')
    rows_ = [.038, .021, .004, -.013]
    left, right = [find(-.0150, z, .0032) for z in rows_], [find(.0150, z, .0032) for z in rows_]
    for a, b in zip(left, right):
        for p in (a, b):
            loop(.0032, .0010, paint(0xd9a552, 'metal'), place @ Matrix.Translation(p) @ Matrix.Rotation(.42, 4, 'X'), n=9, m=4)
    def cord(a, b, lift=.0040):
        tube(curve([a, (a + b) / 2 + Vector((0, lift, .0010)), b], 5), .0022, lace, place, n=6)
    cord(left[0], right[0])
    for i in range(3):
        cord(left[i], right[i + 1], .0046)
        cord(right[i], left[i + 1], .0056)
    knot = (left[3] + right[3]) / 2 + Vector((0, .0072, .001))
    blob(.0046, .0036, .0040, lace, place @ Matrix.Translation(knot), n=10)
    for s in (-1, 1):
        tube(curve([knot, knot + Vector((s * .010, .007, .004)), knot + Vector((s * .024, .002, .009)), knot + Vector((s * .020, -.003, .015)), knot + Vector((s * .008, .001, .007)), knot], 4), .0020, lace, place, n=6)
        tube(curve([knot, knot + Vector((s * .007, .000, .010)), knot + Vector((s * .013, -.009, .022))], 4), .0019, lace, place, n=6)


def sneakers():
    for k in (-1, 1):
        sneaker(at(k * .0660, 0, 0, ry=k * .035), k)
    return finish('sneakers', 768, tris=7000)


def sandals():
    """Rubber flip-flops, the pair every house keeps by the door."""
    for k in (-1, 1):
        place = at(k * .0680, 0, 0, ry=k * .035)
        shape = lambda a, grow=0: footprint(a, k, length=.285, wide=1.16, grow=grow)
        middle = Vector((-k * .006, 0, .008))
        def body(rows, inside, mat, high):
            """One closed skin from the ground, up the edge, and across the top to its middle."""
            n = len(rows) + len(inside) - 1
            def fn(a, t):
                j = round(t * n)
                if j < len(rows):
                    return shape(a, rows[j][0]) + Vector((0, rows[j][1], 0))
                f = inside[j - len(rows)]
                p = middle.lerp(shape(a, rows[-1][0]), f)
                # The foam has taken the shape of a heel and the ball of a foot.
                p.y = high - (1 - f ** 3) * (.0022 * math.exp(-((p.z + .085) / .045) ** 2) + .0018 * math.exp(-((p.z - .045) / .045) ** 2))
                return p
            bag(52, n, fn, mat, place, smooth=55)
        body([(-.0030, 0), (.0010, .0012), (.0018, .0050), (.0014, .0092), (-.0010, .0098)], [.5, .05], paint(SOLE, finish=.12), .0098)
        body([(-.0030, .0092), (0, .0098), (.0008, .0130), (0, .0168), (-.0022, .0186), (-.0050, .0190)], [.93, .84, .72, .58, .42, .24, .06], paint(PEACH, finish=.08), .0190)
        # A moulded line just inside the edge.
        tube([shape(i / 60 * 2 * PI, -.0095) + Vector((0, .0186, 0)) for i in range(60)], .0011, paint(0xe9ac74), place, n=5, closed=True)
        # Straps: from between the first two toes, over the foot, down into the sides.
        coral = paint(CORAL, finish=.55)
        post = Vector((-k * .0150, .0330, .0760))
        lathe([(.0036, .014), (.0036, .032), (.0060, .0350), (0, .0372)], coral, place @ at(post.x, 0, post.z), n=10)
        for s in (-1, 1):
            foot = Vector((s * (.0400 if s == k else .0315), .0160, -.0130))
            path = curve([post, post.lerp(foot, .25) + Vector((s * .002, .0085, 0)), post.lerp(foot, .60) + Vector((s * .008, .0165, 0)), foot + Vector((s * .0035, .0120, .006)), foot], 6)
            m = len(path) - 1
            def strap(a, t):
                i = round(t * m)
                p, d = path[i], (path[min(m, i + 1)] - path[max(0, i - 1)]).normalized()
                up = Vector((s * (.10 + .75 * t), 1 - .35 * t, .12)).normalized()
                side = d.cross(up).normalized()
                up = side.cross(d).normalized()
                up = up if up.y > 0 else -up
                w = .0040 + .0042 * math.sin(PI * min(1, .12 + t * .80)) ** .7
                return p + side * w * power(math.cos(a), .8) + up * .0024 * power(math.sin(a), .8)
            bag(12, m, strap, coral, place, smooth=70)
        f = place @ at(post.x, post.y + .0058, post.z, rx=.25)
        for i in range(6):
            a = i / 6 * 2 * PI
            blob(.0074, .0020, .0047, paint(0xfff6e2, finish=.4), f @ at(.0082 * math.cos(a), 0, .0082 * math.sin(a), ry=-a), n=10)
        blob(.0050, .0036, .0050, paint(0xf2ab3c, finish=.5), f @ at(0, .0016, 0), n=12)
    return finish('sandals', 512, tris=4400)


def socks(name, color, stripe, toe, seed, size=512, tris=4500):
    """Two soft socks lying one on the other, cuffs away from the player."""
    main, band, tip, rib = paint(color, 'cloth'), paint(stripe, 'cloth'), paint(toe, 'cloth'), paint(color, 'rib')
    for layer, place in enumerate((at(.006, 0, .003, ry=-.16), at(-.007, .0215, -.002, ry=.07))):
        path = curve([(-.034, 0, -.098), (-.036, 0, -.060), (-.037, 0, -.018), (-.030, 0, .026), (-.004, 0, .054), (.030, 0, .064), (.060, 0, .068), (.078, 0, .070)], 8)
        m = len(path) - 1
        def point(a, i, out=0):
            t = i / m
            p = path[i]
            d = (path[min(m, i + 1)] - path[max(0, i - 1)]).normalized()
            side = Vector((-d.z, 0, d.x))
            heel = math.exp(-((t - .47) / .11) ** 2)
            end = math.sqrt(max(0, 1 - max(0, (t - .84) / .16) ** 2.4))
            w = (.0330 + .0045 * heel - .0035 * math.exp(-((t - .26) / .12) ** 2)) * end + out
            h = (.0106 + .0024 * heel + .0012 * math.sin(t * 9 + seed)) * (.35 + .65 * end) + out
            c, s = power(math.cos(a), .82), power(math.sin(a), .74)
            soft = .0032 * noise.noise(Vector((p.x * 34 + c * 2 + seed + layer * 5, p.z * 34, s * 1.3)))
            pucker = .0016 * math.sin(i * 1.5 + c * 2) * heel
            return p + side * (w * c + .0060 * heel) + Vector((0, .0112 + h * s + (soft + pucker if s > 0 else 0), 0))
        cut = lambda a, b, mat, out=0, cap=False: bag(28, b - a, lambda an, t: point(an, a + round(t * (b - a)), out), mat, place, cap=cap, flat=[(i / 28 * .16, (a + j) * .0055) for j in range(b - a + 1) for i in range(28)])
        cut(0, 9, rib, .0010)
        cut(8, m, main)
        # The mouth of the sock, a shade darker inside.
        sheet(28, 2, lambda u, t: point(u * 2 * PI, 0, -.0006 - .0085 * t) + Vector((0, 0, .010 * t)), paint(tuple_dark(color), 'cloth'), place, smooth=180)
        for a in (10, 14):
            cut(a, a + 2, band, .0010)
        cut(m - 10, m, tip, .0011, True)
        # Turned heel, on the outside of the bend.
        def heel(u, t):
            i, a = 20 + round(u * 12), PI * (-.36 + .72 * t)
            rim = u in (0, 1) or t in (0, 1)
            return point(a, i, -.0008 if rim else .0014)
        sheet(12, 10, heel, tip, place, smooth=180)
    return finish(name, size, tris=tris)


def tuple_dark(h):
    r, g_, b = (h >> 16) & 255, (h >> 8) & 255, h & 255
    return (int(r * .62) << 16) | (int(g_ * .52) << 8) | int(b * .52)


def footwear():
    sneakers()
    sandals()
    socks('peachSocks', 0xffab98, 0xfff3da, 0xfff0d6, 1)
    socks('sageSocks', 0x79b79c, 0xfff3da, 0xf4c98a, 6)
