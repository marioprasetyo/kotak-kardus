from kit import *

BLUE, SKY, RUBBER, NAVY = 0x5f93c4, 0xa9cfe2, 0xfff3dc, 0x3b4a63
PEACH, CORAL, SOLE = 0xffd2a0, 0xe8735a, 0xd85f4e
VIEW = dict(aim=(0, .03, 0), eye=(.18, .74, .90), lens=46)
SPREAD = [(-.19, 0, -.17), (.19, 0, -.17), (-.17, 0, .15), (.17, 0, .15)]


def footprint(a, k, w=.060, l=.150, grow=0, round_=.86):
    """The outline of a child's shoe. a = PI/2 is the toe, toward the player. k tells left from right."""
    c, s = math.cos(a), math.sin(a)
    z = (l + grow) * power(s, round_)
    v = z / l
    wide = w * (1 + .10 * math.sin((v + .15) * PI * .55) - .15 * max(0, -v) ** 1.5) + grow
    # The inside edge runs straighter than the outside.
    return Vector((wide * power(c, .80) + k * .010 * v * v * (1 if v > 0 else .2), 0, z))


def sneaker(place, k):
    canvas, rubber, sky = paint(BLUE, 'cloth'), paint(RUBBER, finish=.25), paint(SKY, 'cloth')
    # Rubber sole with a stripe around it.
    def sole(a, t):
        y = [0, .003, .010, .020, .0270, .0290][round(t * 5)]
        return footprint(a, k, grow=[-.004, .0035, .0060, .0055, .0040, .0005][round(t * 5)]) + Vector((0, y, 0))
    bag(44, 5, sole, rubber, place, smooth=50)
    bag(44, 1, lambda a, t: footprint(a, k, grow=.0066) + Vector((0, .0130 + .0052 * t, 0)), paint(0xd8574b), place, cap=False)

    def mouth(a):
        s = math.sin(a)
        return Vector((.0335 * math.cos(a) + k * .002, .1010 - .0045 * s + .009 * max(0, -s) ** 3, -.058 + .050 * s))

    def upper(a, t, out=0):
        """From the sole up over the foot to the ankle."""
        low, high = footprint(a, k, grow=-.0015), mouth(a)
        toe = max(0, math.sin(a))
        rise = math.sin(t * PI / 2) ** (.80 - .12 * toe)
        inward = (1 - math.cos(t * PI / 2)) ** (.86 + .10 * toe)
        p = low.lerp(high, inward)
        p.y = .024 + (high.y - .024) * rise * (1 - .30 * toe ** 2 * math.sin(t * PI) ** 1.2)
        n = Vector((math.cos(a), .35 + .9 * t, math.sin(a))).normalized()
        crease = .0022 * noise.noise(Vector((p.x * 30, p.y * 30, p.z * 26 + k))) * math.sin(PI * t)
        return p + n * (out + crease)
    bag(44, 14, lambda a, t: upper(a, t), canvas, place, cap=False)
    # Toe cap and heel patch.
    def patch(mid, half, high, mat, out, cols=16, rows=7, point=2.2):
        def fn(u, t):
            q = 2 * u - 1
            edge = u in (0, 1) or t == 1
            return upper(mid + q * half, high * t * (1 - .55 * abs(q) ** point), -.001 if edge else out)
        sheet(cols, rows, fn, mat, place, smooth=60)
    patch(PI / 2, .84, .50, rubber, .0030)
    patch(-PI / 2, .50, .93, sky, .0026, cols=10)
    # Padded edge around the ankle, and the dark inside.
    tube([upper(i / 30 * 2 * PI, 1) + Vector((0, .0005, 0)) for i in range(30)], .0050, sky, place, n=8, closed=True)
    bag(26, 4, lambda a, t: mouth(a).lerp(Vector((k * .002, .034, -.050)) + Vector((.040 * math.cos(a), 0, .070 * math.sin(a))), t) - Vector((0, .002, 0)), paint(NAVY, 'cloth'), place, cap=False)
    sheet(12, 1, lambda u, t: (k * .002 + .040 * math.cos(u * 2 * PI) * t, .0345, -.050 + .070 * math.sin(u * 2 * PI) * t), paint(0x6f7f96, 'cloth'), place)
    # Tongue, eyelets and laces.
    def vamp(x, z, out=0):
        """The top of the foot between the toe cap and the ankle."""
        best = None
        for i in range(15):
            t = .5 + i / 28
            a = math.atan2(1, x / .034 * (1.4 - .5 * t))
            for _ in range(5):
                p = upper(a, t)
                a += (p.x - x) * 11
            if best is None or abs(p.z - z) < abs(best[0].z - z):
                best = (p, a, t)
        return upper(best[1], best[2], out)
    tongue = [vamp(0, .030, .0010), vamp(0, .010, .0020), Vector((k * .002, .1080, -.016)), Vector((k * .002, .1270, -.030))]
    tongue = curve(tongue, 5)
    sheet(6, len(tongue) - 1, lambda u, t: tongue[round(t * (len(tongue) - 1))] + Vector(((u - .5) * (.034 + .010 * t), -.0085 * (2 * u - 1) ** 2, 0)), sky, place, thick=.0035, smooth=70)
    lace = paint(0xfffaf0, 'cloth')
    rows_ = [.046, .029, .012, -.004]
    left, right = [vamp(-.0190, z, .0022) for z in rows_], [vamp(.0190, z, .0022) for z in rows_]
    for a, b in zip(left, right):
        for p in (a, b):
            loop(.0036, .0011, paint(0xd9a552, 'metal'), place @ Matrix.Translation(p) @ Matrix.Rotation(.75, 4, 'X'), n=9, m=4)
    def cord(a, b):
        mid = (a + b) / 2 + Vector((0, .0065, .0028))
        tube(curve([a + Vector((0, .0008, 0)), mid, b + Vector((0, .0008, 0))], 4), .0025, lace, place, n=5)
    cord(left[0], right[0])
    for i in range(3):
        cord(left[i], right[i + 1])
        cord(right[i], left[i + 1])
    knot = (left[3] + right[3]) / 2 + Vector((0, .0095, .004))
    blob(.0052, .0042, .0046, lace, place @ Matrix.Translation(knot), n=10)
    for s in (-1, 1):
        tube(curve([knot, knot + Vector((s * .014, .008, .005)), knot + Vector((s * .031, .001, .011)), knot + Vector((s * .024, -.004, .019)), knot], 4), .0023, lace, place, n=5)
        tube(curve([knot, knot + Vector((s * .010, .001, .013)), knot + Vector((s * .017, -.010, .027))], 4), .0021, lace, place, n=5)


def sneakers():
    for k in (-1, 1):
        sneaker(at(k * .0790, 0, 0, ry=-k * .055), k)
    return finish('sneakers', 768, tris=9000)


def sandals():
    """Rubber flip-flops, the pair every house keeps by the door."""
    for k in (-1, 1):
        place = at(k * .0745, 0, 0, ry=-k * .057)
        for lo, hi, grow, color in ((0, .0125, .0010, SOLE), (.0125, .0215, 0, PEACH)):
            def layer(a, t):
                j = round(t * 5)
                p = footprint(a, k, w=.0565, l=.150, round_=.72, grow=grow + [-.0025, 0, 0, 0, -.0022, -.008][j])
                p.y = [lo, lo + .002, (lo + hi) / 2, hi - .002, hi, hi - (.006 if color == PEACH else 0)][j]
                # The rubber has taken the shape of a foot.
                dent = .0024 * math.exp(-((p.z + .075) / .05) ** 2) + .0018 * math.exp(-((p.z - .055) / .05) ** 2)
                p.y -= dent * (j / 5) if color == PEACH else 0
                p.y += .0045 * max(0, p.z / .150) ** 3
                return p
            bag(44, 5, layer, paint(color, 'plain', finish=.12), place, smooth=50)
        def dish(u, t):
            p = footprint(u * 2 * PI, k, w=.0565, l=.150, round_=.72, grow=-.0060) * t
            return p.x, .0217 - .0030 * math.exp(-((p.z + .075) / .05) ** 2) * (1 - t * t) - .0022 * math.exp(-((p.z - .055) / .05) ** 2) * (1 - t * t) + .0045 * max(0, p.z / .150) ** 3, p.z
        sheet(40, 7, dish, paint(0xffdcb0, 'rib', repeat=.62, finish=.05), place, smooth=180, face=(0, 1, 0))
        coral = paint(CORAL, finish=.55)
        post = Vector((k * .006, .0400, .0700))
        lathe([(.0042, .016), (.0042, .038), (.0066, .0415), (0, .0440)], coral, place @ at(post.x, 0, post.z), n=10)
        for s in (-1, 1):
            path = curve([post, post + Vector((s * .012, .0085, -.020)), Vector((s * .0420 + k * .002, .0410, .0060)), Vector((s * .0520, .0290, -.0220)), Vector((s * .0505, .0170, -.0360))], 5)
            m = len(path) - 1
            def strap(a, t):
                i = round(t * m)
                p, d = path[i], (path[min(m, i + 1)] - path[max(0, i - 1)]).normalized()
                up = Vector((s * .62, .78, .10)).normalized()
                side = d.cross(up).normalized()
                up = side.cross(d).normalized() * (1 if side.cross(d).y > 0 else -1)
                w = .0052 + .0048 * math.sin(PI * min(1, t * 1.02)) ** .8
                return p + side * w * power(math.cos(a), .8) + up * .0030 * power(math.sin(a), .8)
            bag(12, m, strap, coral, place, smooth=70)
        # A small daisy where the straps meet.
        f = place @ at(post.x, post.y + .0068, post.z + .001, rx=.30)
        for i in range(6):
            a = i / 6 * 2 * PI
            blob(.0090, .0022, .0056, paint(0xfff6e2, finish=.4), f @ at(.0100 * math.cos(a), 0, .0100 * math.sin(a), ry=-a), n=10)
        blob(.0062, .0042, .0062, paint(0xf2ab3c, finish=.5), f @ at(0, .0018, 0), n=12)
    return finish('sandals', 512, tris=5000)


def socks(name, color, stripe, toe, seed):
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
        cut(m - 10, m, tip, .0011)
        # Turned heel, on the outside of the bend.
        def heel(u, t):
            i, a = 20 + round(u * 12), PI * (-.36 + .72 * t)
            rim = u in (0, 1) or t in (0, 1)
            return point(a, i, -.0008 if rim else .0014)
        sheet(12, 10, heel, tip, place, smooth=180)
    return finish(name, 512, tris=4500)


def tuple_dark(h):
    r, g_, b = (h >> 16) & 255, (h >> 8) & 255, h & 255
    return (int(r * .62) << 16) | (int(g_ * .52) << 8) | int(b * .52)


def footwear():
    sneakers()
    sandals()
    socks('peachSocks', 0xffab98, 0xfff3da, 0xfff0d6, 1)
    socks('sageSocks', 0x79b79c, 0xfff3da, 0xf4c98a, 6)
