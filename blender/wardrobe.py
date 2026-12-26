from kit import *

FRAME, TRIM, OAK, BACK, HONEY = 0xffe3bd, 0xffecc6, 0xd9995f, 0xdcae85, 0xefb67c
BRASS, DARK, CORAL, SAGE = 0xe0a048, 0x7a4a34, 0xd9775f, 0x9fb488
VIEW = dict(aim=(1.68, 1.2, .3), eye=(1.0, 1.75, 5.2), lens=50, size=900)
frame = lambda: paint(FRAME, 'wood', strength=.72)
trim = lambda: paint(TRIM, 'wood', strength=.6)


def pull(x, y, z):
    """A brass handle hanging from two small roses."""
    brass = paint(BRASS, 'metal')
    for q in (-.104, .104):
        lathe([(0, 0), (.0230, 0), (.0250, .003), (.0200, .007), (.0110, .010), (.0085, .030), (.0100, .040), (0, .046)], brass, at(x + q, y, z, rx=PI / 2), n=16)
    path = curve([(x - .104, y, z + .036), (x - .100, y - .018, z + .042), (x - .062, y - .036, z + .047), (x, y - .041, z + .049), (x + .062, y - .036, z + .047), (x + .100, y - .018, z + .042), (x + .104, y, z + .036)], 4)
    tube(path, lambda t: .0072 + .0040 * math.sin(PI * t) ** 2, brass, n=8)


def raised(x, y, z, w, h, mat, edge):
    """A panel with a moulding around it."""
    block(w, h, .016, mat, at(x, y, z + .004), r=.007, seg=2)
    path = [(x - w / 2 - .004, y - h / 2 - .004, z + .004), (x + w / 2 + .004, y - h / 2 - .004, z + .004), (x + w / 2 + .004, y + h / 2 + .004, z + .004), (x - w / 2 - .004, y + h / 2 + .004, z + .004)]
    line = [Vector(a).lerp(Vector(b), f) for a, b in zip(path, path[1:] + path[:1]) for f in (.01, .5, .99)]
    tube(line, .0075, edge, n=6, closed=True)


def spray(place, s=1):
    """A carved flower with leaves on both sides."""
    flower(place, .030 * s, trim(), paint(CORAL))
    for k in (-1, 1):
        tube(curve([place @ Vector((k * .030 * s, 0, 0)), place @ Vector((k * .080 * s, .001, -.008 * s)), place @ Vector((k * .150 * s, 0, .004 * s))], 4), .0022 * s, paint(SAGE), n=5)
        for dx, dz, turn in ((.056, -.012, .5), (.082, .010, -.5), (.112, -.012, .45), (.146, .006, 0)):
            blob(.0170 * s, .0045 * s, .0076 * s, paint(SAGE), place @ at(k * dx * s, 0, dz * s, ry=k * turn), n=10)


def body():
    white, soft, oak, honey = frame(), trim(), paint(OAK, 'wood'), paint(HONEY, 'wood')
    unseen = lambda c, n: n.z < -.5 or (n.y < -.5 and c.y < .2) or (n.y > .5 and c.y > 2.41) or (n.x > .5 and c.x > 2.58)
    # Turned feet and a shaped apron between them.
    for x in (.851, 2.516):
        for z in (.150, .610):
            lathe([(0, 0), (.028, 0), (.044, .016), (.047, .044), (.034, .070), (.036, .080), (.050, .092), (.052, .110)], oak, at(x, 0, z), n=16)
    def apron(u, t):
        x = .800 + 1.755 * u
        wave = .030 * abs(math.sin(u * PI * 6)) ** .7 + .020 * math.exp(-((u - .5) / .09) ** 2)
        return x, .165 - (.085 - wave) * t, .700
    sheet(72, 2, apron, white, thick=.022, smooth=50)
    # Back of planks, each its own tint.
    for i in range(12):
        shade_ = (BACK, 0xe2b68d, 0xd6a67c)[(i * 5) % 3]
        block(.1500, 2.180, .030, paint(shade_, 'wood', strength=.8), at(.854 + i * .1512, 1.210, .100), r=.006, seg=1, grain='y', hide=unseen)
    # Sides and the divider.
    for x in (.788, 1.913, 2.568):
        block(.057, 2.192, .617, white, at(x, 1.213, .378), r=.009, seg=2, grain='y', hide=unseen)
        tube([(x, .60 + 1.64 * i / 5, .6870) for i in range(6)], .0060, soft, n=6, grain='y')
    for y, m in ((.132, white), (.310, white), (.535, white), (2.299, white)):
        block(1.835, .052, .640, m, at(1.680, y, .376), r=.009, seg=2, hide=unseen)
    for y in (.956, 1.409, 1.853):
        block(.612, .040, .616, soft, at(2.236, y, .378), r=.009, seg=2, hide=unseen)
        # A scalloped paper edging, like the ones cut for kitchen shelves.
        def edging(u, t, y=y):
            return 1.946 + .590 * u, y - .016 - (.012 + .018 * abs(math.sin(u * PI * 13)) ** .6) * t, .6885
        sheet(104, 1, edging, paint(0xfff8e6, 'paper'), smooth=180, face=(0, 0, 1))
    # Crown: stepped moulding and a carved crest.
    block(1.880, .034, .690, soft, at(1.680, 2.338, .374), r=.010, seg=2, hide=unseen)
    block(1.930, .030, .735, white, at(1.680, 2.366, .382), r=.013, seg=3, hide=unseen)
    def scallop(u, t):
        return .760 + 1.840 * u, 2.324 - (.010 + .020 * abs(math.sin(u * PI * 23)) ** .6) * t, .7180
    sheet(184, 1, scallop, soft, thick=.010, smooth=50)
    def crest(u, t):
        q = 2 * u - 1
        return 1.680 + q * .300, 2.376 + .112 * t * max(0, math.cos(q * PI / 2)) ** .75 * (1 + .10 * math.cos(q * PI * 3)), .690
    sheet(36, 4, crest, white, thick=.030, smooth=50)
    spray(at(1.680, 2.424, .7060, rx=PI / 2), 1.15)
    # Rail for the hangers.
    tube([(.802, 2.112, .370), (1.350, 2.112, .370), (1.902, 2.112, .370)], .0180, oak, n=14)
    for x, k in ((.816, 1), (1.886, -1)):
        lathe([(.018, 0), (.034, 0), (.034, .008), (.024, .014), (.0205, .026), (.018, .026)], paint(BRASS, 'metal'), at(x, 2.112, .370, rz=-k * PI / 2), n=18)
    # Below the drawer: a carved board. It has no handles, because it does not open.
    block(1.748, .134, .050, white, at(1.680, .223, .690), r=.010, seg=2, hide=unseen)
    raised(1.680, .223, .7130, 1.610, .076, soft, paint(OAK, 'wood'))
    for x in (1.120, 1.680, 2.240):
        spray(at(x, .223, .7260, rx=PI / 2), .95)
    basket(2.249, 1.876, .390)


def basket(x, y, z):
    """Woven from rattan, with a folded blanket looking out."""
    cane, dark = paint(0xe3ac66, 'cloth', finish=.15), paint(0xc98a4c, 'cloth', finish=.15)
    W, D, H = .232, .205, .205
    def wall(a, t, out=0):
        k = .93 + .07 * t
        bump = .0042 * math.sin(a * 20 + (PI if round(t * 12) % 2 else 0))
        q = .30
        return Vector((x + (W * k + bump + out) * power(math.cos(a), q), y + .004 + H * t, z + (D * k + bump + out) * power(math.sin(a), q)))
    bag(80, 12, lambda a, t: wall(a, t), cane, cap=False, smooth=60)
    for t, r in ((0, .0095), (1, .0125)):
        tube([wall(i / 48 * 2 * PI, t) for i in range(48)], r, dark, n=6, closed=True)
    for i in range(48):
        a, b = i / 48 * 2 * PI, (i + 1.6) / 48 * 2 * PI
        if math.sin(a) > -.2:
            tube([wall(a, .955, .010), wall((a + b) / 2, 1.06, .004), wall(b, 1.0, -.012)], .0030, cane, n=4)
    tube(curve([(x - .062, y + .150, z + D + .012), (x - .058, y + .186, z + D + .026), (x, y + .198, z + D + .031), (x + .058, y + .186, z + D + .026), (x + .062, y + .150, z + D + .012)], 4), .0075, dark, n=7)
    slab(.196, .165, .052, paint(0x8fb7a4, 'cloth'), at(x - .004, y + .160, z), seed=3, wrinkle=.006)
    slab(.186, .158, .046, paint(0xfff0d6, 'print', CORAL, repeat=2.2), at(x + .004, y + .203, z - .004, ry=.05), seed=8, wrinkle=.007)


def door(width, sign):
    """One door around its hinge. The woven panels are drawn by the game, so they stay sharp up close."""
    white, soft, brass = frame(), trim(), paint(BRASS, 'metal')
    side = lambda x: x * sign
    for x, w in ((.022, .074), (width - .037, .074)):
        block(w, 1.690, .056, white, at(side(x), 1.422, 0), r=.012, seg=3, grain='y')
    for y, h in ((.620, .092), (1.352, .078), (2.226, .084)):
        block(width - .100, h, .050, white, at(side(width / 2 - .007), y, 0), r=.010, seg=2)
    x0, x1 = .062, width - .077
    for y0, y1 in ((.668, 1.311), (1.393, 2.182)):
        corners = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
        for z in (.016, -.016):
            line = [Vector((side(a[0]), a[1], z)).lerp(Vector((side(b[0]), b[1], z)), f) for a, b in zip(corners, corners[1:] + corners[:1]) for f in (.004, .5, .996)]
            tube(line, .0085, soft, n=6, closed=True)
    # A turned knob on a brass rose.
    kx = side(width - .040)
    lathe([(0, 0), (.027, 0), (.029, .004), (.020, .008), (.011, .011), (.010, .022), (.020, .030), (.0310, .042), (.0330, .054), (.0270, .068), (.0140, .076), (0, .078)], paint(HONEY, 'glaze'), at(kx, 1.310, .026, rx=PI / 2), n=20)
    lathe([(.0110, .0002), (.0300, .0002), (.0310, .0030), (.0220, .0060)], brass, at(kx, 1.310, .0275, rx=PI / 2), n=20, cap=False)
    for y in (.780, 1.422, 2.080):
        lathe([(0, -.046), (.0085, -.044), (.0100, -.038), (.0100, .038), (.0085, .044), (0, .046)], brass, at(0, y, .022), n=10)
        for dy in (-.050, .050):
            blob(.0080, .0080, .0080, brass, at(0, y + dy, .022), n=8)
    spray(at(side(width / 2 - .007), 1.352, .0260, rx=PI / 2), .85 if width > .8 else .62)


def drawer():
    """The drawer around its own middle. Its floor is lined with flowered paper."""
    white, oak = frame(), paint(OAK, 'wood')
    block(1.752, .180, .050, white, at(0, .012, .004), r=.013, seg=3)
    raised(0, .012, .0270, 1.590, .098, trim(), oak)
    for x in (-.464, .464):
        pull(x, .018, .0400)
    block(1.700, .016, .530, oak, at(0, -.060, -.285), r=.003, seg=1, hide=lambda c, n: n.y > .5)
    sheet(12, 4, lambda u, t: (-.822 + 1.644 * u, -.0360 + .0012 * math.sin(u * 23) * math.sin(t * 9), -.548 + .530 * t), paint(0xfff2d8, 'floral', 0xeba594, repeat=.95), smooth=180, face=(0, 1, 0), cloth=(1.644, .53))
    for x in (-.834, .834):
        block(.026, .142, .530, oak, at(x, .020, -.285), r=.006, seg=2, grain='z')
    block(1.650, .124, .022, oak, at(0, .010, -.550), r=.006, seg=2)


def wardrobe():
    body()
    piece('wardrobe', tris=12000)
    door(1.095, 1)
    piece('doorLeft', tris=2800)
    door(.640, -1)
    piece('doorRight', tris=2500)
    drawer()
    piece('drawer', tris=2000)
    finish_pieces('wardrobe', 2048)
