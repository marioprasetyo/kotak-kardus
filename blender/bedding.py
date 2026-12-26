"""Everything soft that goes on the bed: the pillow and the guling (bare, in their covers, and flat in shop plastic)
and the covers, folded. The bed cover once it is spread out is `blanket` in bed.py."""
from kit import *
from clothes import Stack

CREAM, SKY, CORAL = 0xfff3dc, 0xbdd3e4, 0xd9775f
PEACH, BUTTER = 0xf3b9a4, 0xf6d592
VIEW = dict(aim=(-.10, .04, -.16), eye=(-.10, 2.5, 1.9), lens=44, size=1000)
SPREAD = [(-.52, 0, -.62), (.46, 0, -.62), (-1.08, 0, .10), (-.80, 0, .10), (-.36, 0, .02), (.10, 0, .16), (.46, 0, -.06), (.44, 0, .34), (.80, 0, .20)]
# New and still plain. The covers bring the colour.
white = lambda: paint(0xe9e0d0, 'cloth')


def pillow(place, bare=False):
    w, d, h = .400, .205, .108
    cotton = white() if bare else paint(PEACH, 'cloth')
    def skin(a, t, out=0):
        r = math.sin(t * PI) ** .62
        X, Z = power(math.cos(a), .52), power(math.sin(a), .52)
        x, z = X * r, Z * r
        bulk = (max(0, 1 - x ** 4) * max(0, 1 - z ** 4)) ** .52
        side = 1 if t < .5 else -1
        # A hollow where a head has rested, and creases that gather at the corners.
        dent = (.006 if bare else .014) * math.exp(-((x + .08) / .42) ** 2 - (z / .55) ** 2) if side > 0 else 0
        crease = .0105 * noise.noise(Vector((x * 3.2, z * 2.0, side))) + .0065 * math.sin((x * z) * 17) * abs(x * z)
        return Vector((x * (w + .022 * z * z), side * (h * bulk - dent) + crease * bulk + .010 * (x * x + z * z), z * (d + .020 * x * x)))
    bag(56, 26, lambda a, t: skin(a, .02 + .96 * t), cotton, place)
    rim = [skin(i / 72 * 2 * PI, .5) for i in range(72)]
    tube(rim, .0045 if bare else .0055, paint(0x8fb0c4 if bare else CORAL, 'cloth'), place, n=6, closed=True)
    if bare:
        # The little cloth tag sewn into the seam.
        sheet(2, 3, lambda u, t: (.404 + .040 * t, .004 * math.sin(t * 3), .050 + .030 * u), paint(CREAM, 'cloth'), place, thick=.0016, cloth=(.03, .04))
        sheet(1, 1, lambda u, t: (.420 + .014 * t, .0042, .056 + .018 * u), paint(CORAL, 'cloth'), place)
        return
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


def bolster(place, bare=False):
    """The long hugging pillow every Indonesian bed has: a guling."""
    cotton = white() if bare else paint(BUTTER, 'cloth')
    def soft(r, y, a):
        c = .0050 * noise.noise(Vector((math.cos(a) * 1.4, math.sin(a) * 1.4, y * 5))) * min(1, r / .06)
        gather = .0045 * math.sin(a * 13) * max(0, (abs(y) - .300) / .06) * min(1, r / .03)
        return r + c + gather, y
    lie = place @ Matrix.Rotation(PI / 2, 4, 'X')
    lathe([(.020, -.368), (.052, -.366), (.086, -.352), (.103, -.325), (.108, -.285), (.109, -.20), (.106, -.10), (.107, 0), (.106, .10), (.109, .20), (.108, .285), (.103, .325), (.086, .352), (.052, .366), (.020, .368)], cotton, lie, n=34, wobble=soft, smooth=180)
    for y in (-.372, .372):
        lathe([(0, -.006), (.018, -.005), (.024, 0), (.018, .005), (0, .006)], paint(0x8fb0c4 if bare else CORAL, 'cloth'), lie @ at(0, y, 0), n=16)
    if bare:
        return
    for y, w, c in ((.255, .012, 0x7da7be), (.225, .006, CORAL), (-.255, .012, 0x7da7be), (-.225, .006, CORAL)):
        lathe([(.1070, y - w), (.1135, y - w * .8), (.1135, y + w * .8), (.1070, y + w)], paint(c, 'cloth'), lie, n=34, cap=False)


def pack(w, d, h, place, seed, turn=False):
    """Vacuum plastic sucked tight around something soft. w and d are half sizes. Sharp little ridges run everywhere."""
    film, rim = paint(0xe6dfd2, 'cloth', finish=1), paint(0xd7e6ec, 'plain', strength=.5, finish=1)
    def skin(a, t):
        phi = (.02 + .96 * t - .5) * PI
        r = math.cos(phi) ** .34
        x, z = w * power(math.cos(a), .34) * r, d * power(math.sin(a), .34) * r
        up = power(math.sin(phi), .62)
        # Ridges: fine folds that spring from the edges, and a few long ones that cross.
        fine = 1 - abs(noise.noise(Vector((x * 11 + seed, z * 11, seed)))) * 5
        long = 1 - abs(noise.noise(Vector((x * 4.5 + z * 3, z * 4.5 - x * 2 + seed, seed + 3)))) * 7
        ridge = .0070 * max(0, fine) ** 2 + .0085 * max(0, long) ** 2
        lump = .010 * noise.noise(Vector((x * 5, z * 5, seed + 9)))
        return x, h / 2 + h / 2 * up + ((ridge + lump) * max(0, up) if t > .5 else 0), z
    bag(84, 26, skin, film, place, smooth=38, grain='x')
    # The welded edge sticks out flat all the way round, a little wavy.
    def edge(u, t):
        a = u * 2 * PI
        k = 1 + t * .026 / min(w, d) * .9
        x, z = w * power(math.cos(a), .20) * (.985 + .026 / w * t), d * power(math.sin(a), .20) * (.985 + .026 / d * t)
        return x, h * .42 + .0045 * math.sin(a * 17 + seed) * t, z
    sheet(120, 2, edge, rim, place, thick=.0014, smooth=180)
    for t in (.35, .75):
        tube([edge(i / 100, t) for i in range(100)], .0011, paint(0xffffff, 'plain', finish=1), place, n=4, closed=True)


def sticker(place, r):
    """The shop's sticker: a little pillow on a round coral ground."""
    lathe([(0, .0002), (r, .0002), (r, .0022), (0, .0026)], paint(CORAL, 'glaze'), place, n=26)
    lathe([(r * .86, .0024), (r * .90, .0034), (r * .94, .0024)], paint(CREAM, 'glaze'), place, n=26, cap=False)
    blob(r * .56, .0030, r * .36, paint(CREAM, 'paper'), place @ at(0, .0026, 0), n=16, shape=lambda q: (power(q.x, .7), q.y, power(q.z, .7)))
    for k in (-1, 1):
        for j in (-1, 1):
            blob(r * .10, .0024, r * .10, paint(CREAM, 'paper'), place @ at(k * r * .54, .0026, j * r * .34), n=8)


def folded_cover():
    """The bed cover, folded for the box: batik outside, the plain sheet showing at the edges, tied with a ribbon."""
    slab(.186, .142, .017, paint(SKY, 'cloth'), at(0, 0, .002), seed=2)
    q = Stack(.184, .134, .0135, 4, lift=.015, seed=1, puff=.010)
    q.skin(paint(0x526fa0, 'picture', 'batik.png', repeat=1.85))
    ribbon = paint(CORAL, 'cloth')
    def band(u, t):
        a = t * 2 * PI
        z, y = .150 * power(math.cos(a), .30), .0405 + .0455 * power(math.sin(a), .34)
        return -.052 + (u - .5) * .022, y, z
    sheet(2, 60, band, ribbon, thick=.0014, smooth=180, cloth=(.022, .7))
    knot = at(-.052, .0885, .015)
    blob(.010, .007, .010, ribbon, knot, n=10)
    for k in (-1, 1):
        tube([(k * .008, .002, 0), (k * .034, .010, -.012), (k * .046, .006, .006), (k * .026, .002, .012), (k * .006, .001, .003)], .0055, ribbon, knot, n=6)
        tube([(k * .004, .001, .004), (k * .020, .001, .034), (k * .024, -.001, .058)], .0048, ribbon, knot, n=6)


def folded_case(color, seed, mark):
    q = Stack(.128, .098, .0100, 3, seed=seed, puff=.007)
    q.skin(paint(color, 'cloth'))
    mark(q)


def pillow_mark(q):
    # The frill peeks out along the front fold, and the same three flowers as on the made-up pillow.
    def frill(u, t):
        x = (u - .5) * .244
        return x, .013 + .0035 * math.sin(u * 95) * t + .004 * t, .099 + .026 * t
    sheet(110, 2, frill, paint(0xfff5e2, 'cloth'), thick=.0014, smooth=180, cloth=(.24, .03))
    tube([(x / 20 * .121, .0150, .1030) for x in range(-20, 21)], .0028, paint(CORAL, 'cloth'), n=5)
    for x, s, c in ((-.050, .110, CORAL), (.005, .085, 0xf0b655), (.058, .118, 0x8fb7a4)):
        flower(q.turned(x, s, .0012), .0190, paint(c, 'cloth'), paint(CREAM, 'cloth'), n=5, h=.14)


def guling_mark(q):
    for x, w, c in ((-.060, .010, 0x7da7be), (-.036, .005, CORAL), (.060, .010, 0x7da7be), (.036, .005, CORAL)):
        q.strip(x - w, x + w, .006, .194, paint(c, 'cloth'), cols=2, rows=16)


def bedding():
    up = lambda h: at(0, h, 0)
    pillow(up(.106), bare=True)
    piece('pillowBare', tris=1300)
    pillow(up(.106))
    piece('pillowCased', tris=3000)
    bolster(up(.1085), bare=True)
    piece('gulingBare', tris=900)
    bolster(up(.1085))
    piece('gulingCased', tris=1500)
    pack(.285, .165, .046, Matrix(), 1.3)
    sticker(at(.165, .0500, -.045, rx=.02), .050)
    piece('pillowPack', tris=1500)
    pack(.088, .335, .050, Matrix(), 5.1)
    sticker(at(0, .0545, -.200), .042)
    piece('gulingPack', tris=1300)
    folded_cover()
    piece('coverFolded', tris=1600)
    folded_case(PEACH, 3, pillow_mark)
    piece('pillowCaseFolded', tris=1000)
    folded_case(BUTTER, 6, guling_mark)
    piece('gulingCaseFolded', tris=800)
    finish_pieces('bedding', 1024)
