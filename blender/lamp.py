from kit import *

MUSTARD, CREAM, WOOD, BRASS = 0xe8ae52, 0xfff0d4, 0xb9794c, 0xdf9c48
VIEW = dict(aim=(0, .21, 0), eye=(.35, .45, 1.0), lens=55)


def lamp():
    glaze = paint(MUSTARD, 'glaze')
    lathe([(0, 0), (.066, 0), (.071, .006), (.069, .014), (.058, .020), (.050, .022)], paint(WOOD, 'wood'), n=22)
    body = curve([(.044, .020), (.058, .034), (.074, .066), (.071, .100), (.050, .132), (.031, .152), (.026, .170), (.033, .184), (.030, .194), (.012, .198)], 2)
    lathe([tuple(p) for p in body], glaze, n=24)
    # Painted ring of leaves.
    for i in range(10):
        a = i / 10 * 2 * PI
        blob(.006, .017, .004, paint(CREAM), at(.0735 * math.sin(a), .078, .0735 * math.cos(a), ry=a, rz=.45), n=8)
    lathe([(.010, .196), (.010, .250), (.017, .254), (.017, .275), (.008, .279), (0, .279)], paint(BRASS, 'metal'), n=10)
    finish('lamp', 512)

    # The shade is its own piece so it can glow in the evening.
    pleat = lambda r, y, a: (r * (1 + .020 * math.cos(a * 26)), y)
    cloth = paint(CREAM, 'cloth', finish=-1)
    bm = [(.136, .248), (.133, .262), (.118, .310), (.103, .358), (.088, .398), (.085, .408)]
    rows = len(bm) - 1
    def wall(u, t):
        i = t * rows
        j = min(rows - 1, int(i))
        r = bm[j][0] + (bm[j + 1][0] - bm[j][0]) * (i - j)
        y = bm[j][1] + (bm[j + 1][1] - bm[j][1]) * (i - j)
        a = u * 2 * PI
        r = pleat(r, y, a)[0]
        return r * math.cos(a), y, r * math.sin(a)
    o = sheet(104, 5, wall, cloth, smooth=180, cloth=(.7, .16))
    loop(.137, .0046, paint(MUSTARD, 'cloth'), at(0, .249, 0), n=36, m=5)
    loop(.086, .0042, paint(MUSTARD, 'cloth'), at(0, .408, 0), n=28, m=5)
    blob(.024, .030, .024, paint(0xfff6df), at(0, .302, 0), n=12)
    return finish('lampShade', 512)
