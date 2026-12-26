from kit import *

OAK, HONEY, PALE, BAND = 0xd9995f, 0xefb67c, 0xf8c793, 0xb8794e
CREAM, BLUE, SKY, CORAL = 0xfff3dc, 0x526fa0, 0xbdd3e4, 0xd9775f
VIEW = dict(aim=(0, .45, 0), eye=(2.3, 1.75, 2.3), lens=44, size=900)


def post(x, z, top):
    """Square where the rails meet it, turned above and below."""
    oak, honey, band = paint(OAK, 'wood'), paint(HONEY, 'wood'), paint(BAND, 'wood')
    lathe([(0, 0), (.026, 0), (.036, .022), (.038, .052), (.027, .096), (.029, .112), (.040, .138), (.042, .176)], oak, at(x, 0, z), n=18)
    block(.086, .372, .086, oak, at(x, .360, z), r=.010, grain='y')
    s = (top - .546) / .30
    lathe([(.041, 0), (.045, .012), (.043, .028), (.029, .046), (.033, .090), (.0385, .140), (.036, .185), (.028, .218), (.0275, .226), (.041, .240), (.043, .254), (.040, .268), (.026, .282), (.022, .300)],
          oak, at(x, .546, z) @ Matrix.Diagonal((1, s, 1, 1)), n=20)
    for y in (.247, .046):
        loop(.0425 if y > .1 else .032, .0050, band, at(x, .546 + y * s, z), n=20, m=5)
    blob(.0530, .0530, .0530, honey, at(x, top + .044, z), n=20)
    blob(.0120, .0100, .0120, honey, at(x, top + .098, z), n=10)


def frame():
    oak, honey, pale = paint(OAK, 'wood'), paint(HONEY, 'wood'), paint(PALE, 'wood')
    for x in (-.584, .584):
        post(x, -1.01, .862)
        post(x, 1.01, .742)
        s = 1 if x > 0 else -1
        block(.046, .176, 1.950, oak, at(s * .600, .290, 0), r=.012, grain='z')
        for y in (.232, .348):
            tube([(s * .6235, y, -.955 + 1.91 * i / 6) for i in range(7)], .0052, pale, n=6, grain='z')
    # Headboard: a soft arch over turned spindles, with a carved flower.
    arch = lambda x: .800 + .078 * math.cos(x / .56 * PI / 2) ** 1.4
    path = [(-.552 + 1.104 * i / 22, arch(-.552 + 1.104 * i / 22), -1.01) for i in range(23)]
    beam(path, .074, .050, oak)
    tube([(p[0], p[1] - .024, -.984) for p in path], .0050, pale, n=6)
    block(1.10, .090, .046, oak, at(0, .520, -1.01), r=.012)
    for i in range(-5, 6):
        x = i * .0915
        h = arch(x) - .030 - .560
        lathe([(.0110, 0), (.0150, .02), (.0120, .06), (.0185, .24), (.0205, .42), (.0185, .60), (.0120, .84), (.0150, .95), (.0110, 1)], honey, at(x, .560, -1.01) @ Matrix.Diagonal((1, h, 1, 1)), n=10)
    flower(at(0, arch(0) - .002, -.982, rx=PI / 2), .030, pale, paint(CORAL))
    # Footboard: a framed panel with an arched top.
    low = lambda x: .520 + .050 * math.cos(x / .56 * PI / 2) ** 1.4
    def panel(u, t):
        x = -.545 + 1.09 * u
        return x, .238 + (low(x) - .010 - .238) * t, 1.010
    sheet(16, 4, panel, honey, thick=.030, smooth=40)
    beam([(-.552 + 1.104 * i / 22, low(-.552 + 1.104 * i / 22), 1.010) for i in range(23)], .056, .056, oak)
    block(1.10, .064, .054, oak, at(0, .234, 1.010), r=.012)
    inner = [(-.470 + .94 * i / 14, low(-.470 + .94 * i / 14) - .062, 1.030) for i in range(15)] + [(.470, .300, 1.030)] + [(.470 - .94 * i / 6, .300, 1.030) for i in range(1, 7)]
    tube(inner, .0072, pale, n=6, closed=True)
    ground = at(0, .418, 1.0290, rx=PI / 2)
    flower(ground, .046, pale, paint(CORAL))
    for s in (-1, 1):
        for i, (dx, dy, turn) in enumerate(((.088, -.010, .3), (.140, .006, -.35), (.190, -.012, .4))):
            blob(.0270, .0060, .0110, paint(0xa9b87f), ground @ at(s * dx, 0, -dy, ry=s * turn), n=10)
        tube(curve([(s * .050, .418, 1.030), (s * .110, .424, 1.031), (s * .220, .412, 1.030)], 5), .0030, paint(0x9aa86e), n=5)


def quilt(a, z, lift=0):
    """The blanket's surface. a is the distance across it from the middle, z runs along the bed."""
    s, b = (1 if a > 0 else -1), abs(a)
    side = max(0, b - .515)
    f = min(PI / 2, side * 15)
    drop = max(0, side - .1047)
    hang = min(1, drop / .19)
    wave = .021 * math.sin(z * 15 + s) + .012 * math.sin(z * 27 + 2 * s) + .010 * noise.noise(Vector((z * 5, s * 3, .5)))
    puff = .0085 * abs(math.sin(PI * a / .128) * math.sin(PI * (z + .02) / .128)) ** .55
    slack = .0055 * noise.noise(Vector((a * 4, z * 4, 1.5)))
    r = .068 + .070 * 0
    x = s * (min(.515, b) + .128 * math.sin(f) + (wave + .012) * hang ** 1.2 + (puff + lift) * math.sin(f))
    y = .5935 - .100 * (1 - math.cos(f)) - drop * .985 + (puff + slack + lift) * math.cos(f) + .006 * math.sin(z * 15 + s) * hang
    return Vector((x, y, z))


def blanket():
    cols, rows = 84, 66
    span, z0, z1 = 1.60, -.440, .968
    sheet(cols, rows, lambda u, t: quilt((u - .5) * span, z0 + (z1 - z0) * t), paint(BLUE, 'picture', 'batik.png', repeat=1.85), smooth=180, face=(0, 1, 0), cloth=(span, z1 - z0))
    # A plain border and cream piping along both hanging edges and the foot.
    border, cream = paint(0x44608f, 'cloth'), paint(CREAM, 'cloth')
    for s in (-1, 1):
        sheet(3, 66, lambda u, t: quilt(s * (span / 2 - .058 + .060 * u), z0 + (z1 - z0) * t) + Vector((s * .0028, 0, 0)), border, smooth=180, face=(s, 0, 0), cloth=(.06, 1.4))
        for d, r in ((.002, .0062), (-.058, .0036)):
            tube([quilt(s * (span / 2 + d), z0 + (z1 - z0) * i / 60) + Vector((s * .003, 0, 0)) for i in range(61)], r, cream, n=6, grain='z')
    sheet(84, 2, lambda u, t: quilt((u - .5) * span, z1 - .052 + .054 * t, .0026), border, smooth=180, face=(0, 1, 0), cloth=(1.6, .05))
    tube([quilt((i / 80 - .5) * span, z1 + .001, .001) for i in range(81)], .0062, cream, n=6)
    # The top sheet, folded back over the blanket with a scalloped edge.
    def fold(u, t):
        a = (u - .5) * span * .992
        p = quilt(a, z0 - .012 + .150 * t, 0)
        f = min(PI / 2, max(0, abs(a) - .515) * 15)
        h = .0085 + .0130 * math.sin(min(1, t * 1.5) * PI) ** .8 + .0040 * noise.noise(Vector((u * 9, t * 3, 4)))
        p += Vector(((1 if a > 0 else -1) * math.sin(f), math.cos(f), 0)) * h
        p.z += .011 * abs(math.sin(u * 27 * PI)) ** .7 * max(0, t - .8) * 5
        return p
    sheet(108, 9, fold, paint(SKY, 'cloth'), smooth=180, face=(0, 1, 0), cloth=(span, .16))
    tube([fold(i / 216, 1) for i in range(217)], .0034, cream, n=5)
    stitch = paint(CORAL, 'cloth')
    for i in range(70):
        u = (i + .2) / 70
        tube([fold(u, .80) + Vector((0, .0012, 0)), fold(u + .0075, .80) + Vector((0, .0012, 0))], .0018, stitch, n=4)


def pillow(place):
    w, d, h = .400, .205, .108
    cotton = paint(0xfff5e2, 'cloth')
    def skin(a, t, out=0):
        r = math.sin(t * PI) ** .62
        X, Z = power(math.cos(a), .52), power(math.sin(a), .52)
        x, z = X * r, Z * r
        bulk = (max(0, 1 - x ** 4) * max(0, 1 - z ** 4)) ** .52
        side = 1 if t < .5 else -1
        # A hollow where a head has rested, and creases that gather at the corners.
        dent = .020 * math.exp(-((x + .08) / .42) ** 2 - (z / .55) ** 2) if side > 0 else 0
        crease = .0105 * noise.noise(Vector((x * 3.2, z * 2.0, side))) + .0065 * math.sin((x * z) * 17) * abs(x * z)
        return Vector((x * (w + .022 * z * z), side * (h * bulk - dent) + crease * bulk + .010 * (x * x + z * z), z * (d + .020 * x * x)))
    bag(56, 26, lambda a, t: skin(a, .02 + .96 * t), cotton, place)
    rim = [skin(i / 72 * 2 * PI, .5) for i in range(72)]
    tube(rim, .0055, paint(CORAL, 'cloth'), place, n=6, closed=True)
    # A gathered frill all the way round.
    def frill(u, t):
        a = u * 2 * PI
        p = skin(a, .5)
        n = Vector((math.cos(a), 0, math.sin(a) * 1.4)).normalized()
        return p + n * .040 * t + Vector((0, (.0085 * math.sin(u * 2 * PI * 46) + .004 * math.sin(u * 2 * PI * 19)) * t - .010 * t * t, 0))
    sheet(230, 2, frill, cotton, place, thick=.0014, smooth=180, cloth=(1.3, .04))
    # Three small embroidered flowers in the corner.
    for x, z, c in ((.225, .105, CORAL), (.285, .060, 0xf0b655), (.165, .125, 0x8fb7a4)):
        t = .5
        best = min((( (skin(a_ / 60 * 2 * PI, t_ / 60) - Vector((x, .08, z))).length, a_, t_) for a_ in range(0, 20) for t_ in range(8, 29)), key=lambda q: q[0])
        p = skin(best[1] / 60 * 2 * PI, best[2] / 60)
        flower(place @ Matrix.Translation(p + Vector((0, .0035, .001))) @ Matrix.Rotation(.30, 4, 'X') @ Matrix.Rotation(-.30, 4, 'Z'), .0270, paint(c, 'cloth'), paint(CREAM, 'cloth'), n=5, h=.14)


def bolster(place):
    """The long hugging pillow every Indonesian bed has: a guling."""
    cotton = paint(0xfff3dc, 'cloth')
    def soft(r, y, a):
        c = .0050 * noise.noise(Vector((math.cos(a) * 1.4, math.sin(a) * 1.4, y * 5))) * min(1, r / .06)
        gather = .0045 * math.sin(a * 13) * max(0, (abs(y) - .300) / .06) * min(1, r / .03)
        return r + c + gather, y
    lie = place @ Matrix.Rotation(PI / 2, 4, 'X')
    lathe([(.020, -.368), (.052, -.366), (.086, -.352), (.103, -.325), (.108, -.285), (.109, -.20), (.106, -.10), (.107, 0), (.106, .10), (.109, .20), (.108, .285), (.103, .325), (.086, .352), (.052, .366), (.020, .368)], cotton, lie, n=34, wobble=soft, smooth=180)
    for y in (-.372, .372):
        lathe([(0, -.006), (.018, -.005), (.024, 0), (.018, .005), (0, .006)], paint(CORAL, 'cloth'), lie @ at(0, y, 0), n=16)
    for y, w, c in ((.255, .012, 0x7da7be), (.225, .006, CORAL), (-.255, .012, 0x7da7be), (-.225, .006, CORAL)):
        lathe([(.1080, y - w), (.1106, y - w * .8), (.1106, y + w * .8), (.1080, y + w)], paint(c, 'cloth'), lie, n=34, cap=False)


def bed():
    frame()
    # Mattress with piped edges. What the blanket covers is left out.
    ticking = paint(0xfff0d6, 'cloth')
    covered = lambda c, n: n.y < -.5 or (c.y > .50 and -.36 < c.z < .84 and abs(c.x) < .50) or (c.y > .40 and abs(c.x) < .55 and abs(c.z) < .95 and n.y < .3)
    block(1.170, .220, 1.965, ticking, at(0, .458, 0), r=.070, seg=5, smooth=180, hide=covered)
    # The part of the top that shows beside the pillow.
    sheet(10, 6, lambda u, t: ((u - .5) * 1.034, .5682 + .003 * math.sin(u * 11) * math.sin(t * PI), -.914 + .60 * t), ticking, smooth=180, face=(0, 1, 0), cloth=(1.03, .60))
    for y in (.500, .400):
        r = .5865
        path = [(sx * (r - .072 * (1 - math.cos(q))), y, sz * (.984 - .072 * (1 - math.sin(q)))) for sx, sz, qs in ((1, 1, (0, 1, 2)), (-1, 1, (2, 1, 0)), (-1, -1, (0, 1, 2)), (1, -1, (2, 1, 0))) for q in [i * PI / 4 for i in qs]]
        tube(path, .0065, paint(CORAL, 'cloth'), n=6, closed=True)
    pillow(at(0, .668, -.715, rx=.27, ry=-.07))
    bolster(at(-.348, .706, -.100, ry=-.16))
    piece('bed', tris=15000)
    blanket()
    piece('blanket', tris=13000)
    finish_pieces('bed', 2048, together=True)
