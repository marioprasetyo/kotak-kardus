from kit import *

SKY, FUR, PINK, SUN, RED, INK, CREAM = 0x93bfd9, 0xfff0dc, 0xffb3a6, 0xf0c068, 0xdc4c40, 0x43292d, 0xfff3dc
VIEW = dict(aim=(.018, .070, 0), eye=(.13, .30, .70), lens=78)
TOP, ROUND = .0840, .0500


def mug():
    """The child's own cup: chubby sky blue enamel with the toy bunny painted on it, one ear up and one hanging."""
    sky, white, sun = paint(SKY, 'glaze'), paint(CREAM, 'glaze', crease=.4), paint(SUN, 'glaze')
    fur, pink, red, ink = paint(FUR, 'glaze', crease=.5), paint(PINK, 'glaze'), paint(RED, 'glaze'), paint(INK, 'glaze')
    nose = paint(0xa9554f, 'glaze')

    def belly(y):
        """Half the width at a height: widest in the middle, rounding in to the foot below 2 cm."""
        r = .0468 + .0036 * math.sin(PI * (max(0, y) / .088) ** .85)
        return r - .0135 * (1 - math.sqrt(max(0, 1 - (1 - y / .020) ** 2))) if y < .020 else r

    def uneven(r, y, a):
        return r * (1 + .006 * math.cos(2 * a + .5)), y

    # The outside, then the white lining seen from above. Skins that cover each other are left out.
    heights = (.0004, .0022, .0060, .0120, .0200, .0320, .0460, .0600, .0730, TOP)
    lathe([(0, .0030), (.0290, .0030), (.0315, .0004)] + [(belly(y), y) for y in heights] + [(.0452, TOP), (.0452, .0800)], sky, n=36, wobble=uneven, cap=False,
          hide=lambda c, n: c.x * n.x + c.z * n.z < -.0001 or (n.y > .5 and c.y < .02))
    lathe([(0, .0052), (.0330, .0052), (.0410, .0090), (.0452, .0200), (.0474, .0440), (.0452, TOP), (.0462, TOP), (.0484, .0440), (.0460, .0195), (.0415, .0080), (.0330, .0044), (0, .0044)], white, n=36, wobble=uneven, cap=False,
          hide=lambda c, n: c.x * n.x + c.z * n.z > .0001 or n.y < -.5)
    # A thick rolled rim and a round handle, both easy for small hands.
    loop(.0468, .0042, sun, at(0, TOP + .0004, 0), n=40, m=8, smooth=180)
    ear = curve([(.0440, .0690, 0), (.0590, .0740, 0), (.0730, .0670, 0), (.0780, .0510, 0), (.0710, .0350, 0), (.0590, .0265, 0), (.0450, .0265, 0)], 4)
    tube(ear, lambda t: .0056 + .0012 * abs(2 * t - 1) ** 3, sun, n=9, smooth=180)

    # The picture. Every shape is given flat, in metres from the middle of the front, and lies on the belly of the cup.
    def on(s, y, lift):
        a = PI / 2 - s / ROUND
        r = uneven(belly(y), y, a)[0] + lift
        return r * math.cos(a), y, r * math.sin(a)

    def shape(s, y, mat, lift, edge, n=14, rows=1, lean=0):
        """edge(angle) gives the outline as (across, up)."""
        c, d = math.cos(lean), math.sin(lean)
        def fn(u, t):
            q, w = edge(u * 2 * PI)
            k = .004 + .996 * t
            return on(s + k * (q * c - w * d), y + k * (q * d + w * c), lift)
        sheet(n, rows, fn, mat, smooth=180, face=(Vector(on(s, y, .01)) - Vector(on(s, y, 0))).normalized())

    def spot(s, y, a, b, mat, lift, **k):
        shape(s, y, mat, lift, lambda u: (a * math.cos(u), b * math.sin(u)), **k)

    def stripe(points, wide, mat, lift, n=9):
        """A brush stroke along a line, round at both ends."""
        p = curve([(x, y, 0) for x, y in points], 6)
        def fn(u, t):
            f = min(u * (len(p) - 1), len(p) - 1.001)
            i = int(f)
            q, way = p[i].lerp(p[i + 1], f - i), (p[i + 1] - p[i]).normalized()
            w = wide * (max(.0004, 1 - abs(2 * u - 1) ** 3.2)) ** .5 * (2 * t - 1)
            return on(q.x - way.y * w, q.y + way.x * w, lift)
        x, y = points[len(points) // 2]
        sheet(n, 2, fn, mat, smooth=180, face=(Vector(on(x, y, .01)) - Vector(on(x, y, 0))).normalized())

    up, over = [(-.0085, .0440), (-.0110, .0600), (-.0150, .0765)], [(.0085, .0440), (.0135, .0605), (.0225, .0660), (.0300, .0600), (.0315, .0510)]
    stripe(up, .0062, fur, .0003, n=12)
    stripe(over, .0060, fur, .0003, n=18)
    stripe([(-.0102, .0540), (-.0118, .0620), (-.0143, .0725)], .0032, pink, .0005, n=11)
    stripe([(.0118, .0555), (.0165, .0620), (.0232, .0636), (.0283, .0592), (.0300, .0540)], .0030, pink, .0005, n=15)
    spot(0, .0345, .0212, .0172, fur, .0004, n=32, rows=3)
    for k in (-1, 1):
        spot(.0092 * k, .0362, .0024, .0031, ink, .0007, n=14)
        spot(.0150 * k, .0302, .0042, .0028, pink, .0006, n=12)
        stripe([(0, .0290), (.0007 * k, .0268), (.0030 * k, .0256), (.0050 * k, .0266)], .00045, nose, .0006, n=7)
        # A red bow like the one the toy wears.
        shape(.0072 * k, .0170, red, .0008, lambda u, k=k: (.0078 * math.cos(u), .0068 * math.sin(u) * (.60 + .40 * k * math.cos(u))), n=16)
    spot(0, .0305, .0026, .0018, nose, .0007, n=12)
    spot(0, .0170, .0030, .0034, paint(0xb93c34, 'glaze'), .0010, n=12)
    # Daisies and dots all the way round, so it is pretty from behind too.
    petals = lambda size: lambda u: (size * (.66 + .34 * abs(math.cos(2.5 * u))) * math.cos(u), size * (.66 + .34 * abs(math.cos(2.5 * u))) * math.sin(u))
    for s, y, size in ((-.0400, .0560, .0078), (.0440, .0290, .0070), (-.0830, .0330, .0082), (.1330, .0560, .0084)):
        shape(s, y, white, .0003, petals(size), n=30, lean=s * 40)
        spot(s, y, size * .30, size * .30, sun, .0005, n=9)
    dice = random.Random(7)
    for s, y in ((-.0330, .0290), (-.0290, .0700), (.0420, .0640), (-.0560, .0360), (-.0570, .0710), (-.0740, .0600), (-.1000, .0560), (-.1130, .0340), (-.1220, .0680), (.1050, .0360), (.1080, .0690), (.1430, .0300), (-.0480, .0160), (.0580, .0130)):
        size = dice.uniform(.0014, .0021)
        spot(s, y, size, size, white, .0003, n=8)
    # The handle counts too, so the middle of the whole cup lies a little beside the middle of the bowl.
    # Everything above is in real size. A real cup disappears beside the duck, so it is drawn bigger.
    return finish('mug', 768, pivot=(.016, 0, 0), tris=3600, grow=1.6)
