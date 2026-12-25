from kit import *

TEAL, CREAM, GOLD, INK, RED = 0x63b0b3, 0xfff1d6, 0xe2a34a, 0x4a3032, 0xd9574a
VIEW = dict(aim=(0, .13, 0), eye=(.25, .30, .75), lens=62)


def clock():
    teal, gold, ink = paint(TEAL, 'glaze'), paint(GOLD, 'metal'), paint(INK, 'metal')
    face = at(0, .128, 0, rx=PI / 2)
    lathe([(0, -.040), (.070, -.040), (.092, -.036), (.104, -.024), (.107, -.006), (.107, .016), (.105, .026)], teal, face, n=32)
    lathe([(.1055, .024), (.1075, .030), (.1050, .040), (.0985, .044), (.0930, .041), (.0915, .034), (.0915, .030)], gold, face, n=32)
    lathe([(0, .0310), (.0925, .0310), (.0925, .0290), (0, .0290)], paint(CREAM, 'paper'), face, n=32)
    # Hour marks, longer at the quarters, and small printed flowers in the middle.
    for i in range(12):
        a = i / 12 * 2 * PI
        r, size = (.0735, .017) if i % 3 == 0 else (.0775, .008)
        block(.0052 if i % 3 == 0 else .0036, size, .0014, ink, at(r * math.sin(a), .128 + r * math.cos(a), .0318, rz=-a), r=.0005, seg=1)
    for i in range(5):
        a = i / 5 * 2 * PI
        blob(.0068, .0088, .0009, paint(0xffb09c, 'paper'), at(.011 * math.sin(a), .096 + .011 * math.cos(a), .0315, rz=-a), n=8)
    blob(.0050, .0050, .0012, paint(GOLD, 'paper'), at(0, .096, .0318), n=8)
    def hand(length, wide, a, z):
        def shape(u, t):
            w = wide * (1 - .55 * t) * (1.0 if t > .12 else .8)
            return (u - .5) * w, -.012 + (length + .012) * t, 0
        sheet(2, 6, shape, ink, at(0, .128, z, rz=-a), thick=.0014)
    hand(.047, .0085, -1.02, .0345)
    hand(.068, .0062, 1.03, .0365)
    lathe([(0, .0385), (.0062, .0385), (.0062, .033)], paint(RED, 'glaze'), face, n=12)
    # Two bells, a hammer between them and a carry handle.
    for k in (-1, 1):
        p = at(k * .062, .226, 0, rz=-k * .52)
        lathe([(.0455, 0), (.0475, .004), (.0460, .012), (.0385, .027), (.0240, .038), (.0090, .042), (0, .0425)], teal, p, n=22)
        lathe([(.0480, -.002), (.0495, .002), (.0480, .006)], gold, p, n=22)
        blob(.0065, .0065, .0065, gold, p @ at(0, .046, 0), n=10)
        tube([(k * .050, .204, 0), (k * .058, .224, 0)], .006, gold, n=8)
        # Legs end in little round feet.
        tube([(k * .058, .046, .004), (k * .078, .010, .010)], lambda t: .0085 - .002 * t, gold, n=8)
        blob(.0105, .0095, .0105, gold, at(k * .080, .0095, .010), n=12)
    tube([(0, .230, 0), (0, .262, 0)], .0032, gold, n=6)
    blob(.0115, .0070, .0070, gold, at(0, .264, 0), n=10)
    tube(curve([(-.058, .262, 0), (-.050, .292, 0), (0, .312, 0), (.050, .292, 0), (.058, .262, 0)], 3), .0042, gold, n=6)
    return finish('clock', 512)
