from kit import *

VIEW = dict(aim=(0, .12, 0), eye=(.35, .50, 1.1), lens=50)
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


def schoolbooks():
    list_ = [(.050, .254, 0xc9473b, True), (.034, .214, 0xf6e6c4, False), (.052, .268, 0x5786ad, True), (.040, .232, 0xf0b04e, False),
             (.054, .246, 0x74957f, True), (.036, .222, 0xc77a63, False), (.044, .262, 0xf3e3c2, True)]
    x = -.176
    for i, (w, h, c, tag) in enumerate(list_):
        lean = -.105 if i == len(list_) - 1 else 0
        shift = .012 if lean else 0
        bound(w, h, .168, c, at(x + w / 2 + shift + (.012 if lean else 0), 0, .004 * ((i * 7) % 3 - 1), rz=-lean), band=0xb8763e if c > 0xf00000 else GOLD, label=tag)
        x += w + .0012
    finish('schoolbooks', 1024)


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
    schoolbooks()
    diary()
    # Set them apart for the portrait only; the game places them itself.
