from kit import *

VIEW = dict(aim=(0, .12, 0), eye=(.35, .50, 1.1), lens=50)
SPREAD = [(-.42, 0, 0), (.40, 0, .12)] + [(-.26 + i * .085, 0, -.05 * (i % 2)) for i in range(7)]
CREAM, GOLD, PAPER = 0xfff1d6, 0xe9b04f, 0xfbeccb


def flower(place, r, petal, heart=GOLD, n=5, lift=.0014):
    for i in range(n):
        a = i / n * 2 * PI
        blob(r * .40, r * .52, lift, petal, place @ at(r * .56 * math.sin(a), r * .56 * math.cos(a), 0, rz=-a), n=8)
    blob(r * .30, r * .30, lift * 1.5, paint(heart, 'paper'), place, n=8)


def cup():
    """An enamel mug that lost its handle's twin years ago, now full of pencils."""
    glaze = paint(0xf6bd63, 'glaze')
    lathe([(0, 0), (.046, 0), (.049, .004), (.0515, .060), (.054, .122), (.0562, .1275), (.0562, .1315), (.0530, .1325), (.0505, .128), (.0480, .060), (.0460, .012), (0, .010)], glaze, n=26)
    lathe([(.0545, .1255), (.0580, .1290), (.0545, .1330)], paint(0xc8583f, 'glaze'), n=26, cap=False)
    for i in range(3):
        a = (i - 1) * 1.05 + .1
        flower(at(.0530 * math.sin(a), .070, .0530 * math.cos(a), ry=a), .019, paint(CREAM, 'glaze'), 0xb25e34)
    colors = (0xd4493c, 0x5b89b0, 0xf0b24b, 0x5f9d83, 0xe88b77, 0x8b6aa0, 0xd49665)
    for i, c in enumerate(colors):
        a = i * 2.4
        foot = Vector((.022 * math.cos(a + 2.6), .014, .022 * math.sin(a + 2.6)))
        tip = Vector((.050 * math.cos(a), .205 + .040 * ((i * 37) % 10) / 10, .050 * math.sin(a)))
        up = between(foot, tip)
        L = (tip - foot).length
        lathe([(.0052, 0), (.0052, L - .026)], paint(c, 'glaze'), up, n=6, smooth=20)
        lathe([(.0052, L - .026), (.0018, L - .007)], paint(0xf4cf9d, 'wood'), up, n=6, smooth=20)
        lathe([(.0018, L - .007), (0, L)], paint(c), up, n=6)
    # A wooden ruler.
    a, b = Vector((-.012, .014, -.030)), Vector((-.036, .262, -.046))
    block(.022, .250, .0028, paint(0xeec27e, 'wood'), between(a, b) @ at(0, .125, 0, ry=.4), r=.001, seg=1, grain='y')
    finish('cup', 512)


def bound(w, h, d, color, place=Matrix(), band=GOLD, label=False, flat=False):
    """A book standing up with its spine toward +Z."""
    cover = paint(color, 'cloth')
    block(w - .007, h - .010, d - .012, paint(PAPER, 'paper'), place @ at(0, h / 2, -.002), r=.001, seg=1)
    for k in (-1, 1):
        block(.0042, h, d, cover, place @ at(k * (w / 2 - .0021), h / 2, 0), r=.0014, seg=1)
    # Rounded spine.
    def spine(u, t):
        a = (u - .5) * PI
        return w / 2 * math.sin(a), h * t, d / 2 - .004 + .0085 * math.cos(a)
    sheet(8, 1, spine, cover, place, thick=.002, cloth=(w * 1.4, h))
    def strip(y0, y1, mat, out=.0009, narrow=1.0):
        def f(u, t):
            a = (u - .5) * PI * narrow
            return (w / 2 + out) * math.sin(a), y0 + (y1 - y0) * t, d / 2 - .004 + (.0085 + out) * math.cos(a)
        sheet(8, 1, f, mat, place, face=(0, 0, 1))
    if not flat:
        gold = paint(band, 'metal')
        for y in (.030, .037, h - .034, h - .027):
            strip(y, y + .0032, gold)
        if label:
            strip(h * .52, h * .52 + .044, paint(CREAM, 'paper'), .0011, .80)


# Thickness, height and colour of each schoolbook, and what is painted on its cover.
BOOKS = [(.050, .254, 0xc9473b, True, 'flower'), (.034, .214, 0xf6e6c4, False, 'song'), (.052, .268, 0x5786ad, True, 'globe'), (.040, .232, 0xf0b04e, False, 'sum'),
         (.054, .246, 0x74957f, True, 'leaf'), (.036, .222, 0xc77a63, False, 'squares'), (.044, .262, 0xf3e3c2, True, 'plate')]


def cover(w, h, art, light):
    """The front cover looks toward +X. In the game that side faces up when the book lies down."""
    cream, coral, gold, green, navy = paint(CREAM, 'paper'), paint(0xd4604a, 'paper'), paint(GOLD, 'metal'), paint(0x5b9a78, 'paper'), paint(0x3f5f7d, 'paper')
    x = w / 2 + .0004
    def plate(z, y, wide, tall, mat, out=0):
        sheet(1, 1, lambda u, t: (x + out, y + (t - .5) * tall, z + (.5 - u) * wide), mat, face=(1, 0, 0))
    def disc(z, y, r, mat, tall=None, turn=0):
        blob(r, tall or r, .0011, mat, at(x + .0002, y, z, ry=PI / 2) @ at(rz=turn), n=14)
    line, mid, top = coral if light else gold, h * .43, h * .80
    # A thin painted border and a title label with two lines of writing.
    for y in (.016, h - .016):
        plate(-.002, y, .132, .0022, line)
    for z in (-.067, .063):
        plate(z, h / 2, .0022, h - .032, line)
    plate(-.002, top, .096, .036, line)
    plate(-.002, top, .091, .031, cream, .0004)
    ink = paint(0x7a4c3a, 'paper')
    plate(-.002, top + .006, .062, .0042, ink, .0008)
    plate(-.002, top - .006, .040, .0030, ink, .0008)
    if art == 'flower':
        flower(at(x, mid, -.002, ry=PI / 2), .040, cream, n=6)
        for s in (-1, 1):
            disc(-.002 + s * .046, mid - .040, .007, green, .018, s * .7)
    elif art == 'song':
        for z, y in ((.024, -.026), (-.022, -.018)):
            disc(z, mid + y, .013, coral, .010, .3)
            plate(z - .011, mid + y + .034, .0040, .068, coral)
        plate(-.010, mid + .046, .050, .0110, coral)
    elif art == 'globe':
        disc(-.002, mid, .047, cream)
        disc(-.002, mid, .043, paint(0x9fc7d6, 'paper'))
        for z, y, r, t, a in ((.012, .014, .017, .012, .4), (-.020, .004, .012, .020, -.3), (.010, -.020, .010, .013, .2)):
            blob(r, t, .0014, green, at(x + .0008, mid + y, z, ry=PI / 2) @ at(rz=a), n=10)
    elif art == 'sum':
        for z, y, c in ((.026, .026, coral), (-.030, .026, navy), (.026, -.030, navy), (-.030, -.030, coral)):
            plate(z, mid + y, .030, .0070, c)
            if z * y > 0:
                plate(z, mid + y, .0070, .030, c, .0002)
    elif art == 'leaf':
        plate(-.002, mid - .004, .0034, .098, cream)
        for k in range(3):
            for s in (-1, 1):
                disc(-.002 + s * .020, mid - .026 + k * .028, .010, cream, .021, s * .85)
        disc(-.002, mid + .052, .011, cream, .020)
    elif art == 'squares':
        for a in range(4):
            for b in range(4):
                if (a + b) % 2:
                    plate(-.002 + (a - 1.5) * .023, mid + (b - 1.5) * .023, .023, .023, cream)
    else:
        plate(-.002, mid, .070, .092, coral)
        flower(at(x + .0004, mid, -.002, ry=PI / 2), .026, cream)


def books():
    """Seven books, each an item of its own, sharing one picture."""
    for i, (w, h, c, tag, art) in enumerate(BOOKS):
        light = c > 0xf00000
        bound(w, h, .168, c, band=0xb8763e if light else GOLD, label=tag)
        cover(w, h, art, light)
        piece(f'book{i}')
    finish_pieces('books', 1024)


def diary():
    """Lies flat, cloth covered, with a ribbon and an elastic to keep secrets in."""
    lay = at(-.1035, .0205, 0, rx=0, rz=0) @ Matrix.Rotation(-PI / 2, 4, 'Z') @ Matrix.Rotation(0, 4, 'Y')
    teal = paint(0x4f9a88, 'cloth')
    block(.206, .0305, .262, paint(PAPER, 'paper'), at(.003, .0215, 0), r=.002, seg=1)
    for y in (.0045, .0385):
        block(.216, .0075, .276, teal, at(0, y, 0), r=.003, seg=2)
    def spine(u, t):
        a = (u - .5) * PI
        return -.1045 - .0085 * math.cos(a), .0215 + .0205 * math.sin(a), -.138 + .276 * t
    sheet(8, 1, spine, paint(0x37776a, 'cloth'), thick=.002, cloth=(.05, .276))
    block(.150, .0014, .178, paint(0xffbfae, 'print', CREAM, finish=0), at(.006, .0426, 0), r=.0005, seg=1)
    up = at(.006, .0436, .004, rx=-PI / 2)
    flower(up, .040, paint(CREAM, 'cloth'), n=6, lift=.0022)
    for sx, sy, r, c in ((-.046, .056, .018, 0xe9705f), (.048, -.058, .020, 0xe9705f), (.050, .050, .012, 0xf3c063), (-.050, -.052, .013, 0xf3c063)):
        flower(up @ at(sx, sy, 0), r, paint(c, 'cloth'), CREAM)
    for sx, sy, r in ((-.020, .060, .8), (.026, .064, -.5), (-.054, .010, 1.6), (.056, .004, 1.3), (.018, -.062, .4), (-.020, -.060, -.6)):
        blob(.0055, .0150, .0012, paint(0x5b9a78, 'cloth'), up @ at(sx, sy, 0, rz=r), n=8)
    block(.0075, .0442, .280, paint(0xd4493c, 'cloth'), at(.088, .0216, 0), r=.0012, seg=1)
    sheet(1, 6, lambda u, t: (-.060 + (u - .5) * .009 + .006 * math.sin(t * 4), .0225 - .0205 * t ** 1.5, .130 + .040 * t), paint(0xe9705f, 'cloth'), face=(0, 1, 0))
    finish('diary', 512)


def desktop():
    cup()
    for o in bpy.data.objects:
        o.hide_render = True
    diary()
    books()
    # Set them apart for the portrait only; the game places them itself.
