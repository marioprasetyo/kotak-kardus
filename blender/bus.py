from kit import *

RED, CREAM, GLASS, CHROME, RUBBER = 0xd9493b, 0xfff0d6, 0x8cc7cd, 0xe8dcc6, 0x47343a
VIEW = dict(aim=(0, .105, 0), eye=(.40, .34, .80), lens=62)


def bus():
    """A tin minibus like the ones that ran to the village, roof rack and all. It drives toward +X."""
    red, cream, glass = paint(RED, 'glaze'), paint(CREAM, 'glaze'), paint(GLASS, 'glaze')
    chrome, rubber = paint(CHROME, 'metal'), paint(RUBBER)
    def hull(w, y0, y1, d, lean, r):
        """A rounded box whose nose leans back as it rises."""
        def skin(a, t):
            phi = (.03 + .94 * t - .5) * PI
            k = math.cos(phi) ** r
            y = (y0 + y1) / 2 + (y1 - y0) / 2 * power(math.sin(phi), .62)
            x = w * power(math.cos(a), .26) * (.90 + .10 * k)
            up = (y - y0) / (y1 - y0)
            return x - (lean * up if x > 0 else -lean * .35 * up) * abs(x) / w, y, d * power(math.sin(a), .24) * (.90 + .10 * k)
        return skin
    bag(48, 12, hull(.1440, .030, .112, .0600, .004, .5), red, smooth=60, grain='x')
    bag(48, 12, hull(.1400, .100, .1860, .0560, .016, .5), cream, smooth=60, grain='x')
    # Bright strip around the waist, and a second one that dips to a V on the nose.
    def strip(a, t):
        return .1452 * power(math.cos(a), .26), .1085 + .0055 * t, .0612 * power(math.sin(a), .24)
    bag(48, 1, strip, chrome, cap=False)

    def pane(x, w, z, y=.1395, h=.0400):
        block(w + .0055, h + .0055, .0026, rubber, at(x, y, z), r=.006, seg=2)
        s = 1 if z > 0 else -1
        block(w, h, .0026, glass, at(x, y, z + s * .0012), r=.005, seg=2)
        # Painted glint.
        for dx, t in ((-.006, .0045), (.002, .0020)):
            block(t, h * .74, .0006, paint(0xdff3ee, 'glaze'), at(x + dx, y, z + s * .0027, rz=-.38), r=.0002, seg=1)
    for k in (-1, 1):
        for x, w in ((-.093, .046), (-.036, .052), (.022, .050), (.079, .044)):
            pane(x, w, k * .0558)
        # Door seams, handle and wheel arches.
        for x in (-.0065, .0510, .1040):
            block(.0011, .066, .0008, rubber, at(x, .073, k * .0600), r=.0002, seg=1)
        for x in (.0120, .0900):
            block(.0110, .0030, .0030, chrome, at(x, .0940, k * .0612), r=.001, seg=1)
        for x in (-.0860, .0860):
            face = at(x, .0345, k * .0560, rx=k * PI / 2)
            lathe([(0, .0052), (.0375, .0052), (.0385, .0040)], rubber, face, n=24)
            # Fat tyre with a bright hubcap.
            lathe([(0, -.006), (.026, -.006), (.0325, -.002), (.0345, .005), (.0335, .013), (.0290, .0165), (.0215, .0165), (.0205, .0145), (0, .0145)], paint(RUBBER, finish=.12), face, n=26)
            lathe([(.0205, .0140), (.0200, .0170), (.0150, .0185), (.0070, .0205), (0, .0210)], chrome, face, n=20)
            lathe([(.0065, .0204), (.0050, .0225), (0, .0232)], red, face, n=12)
    # Nose: two-part windscreen, round lamps, a bumper and a little flower badge.
    nose = lambda y, z, out=0: at(.1405 - .016 * max(0, (y - .100) / .086) + out, y, z, ry=PI / 2)
    for z in (-.0235, .0235):
        q = nose(.1420, z, -.0015) @ Matrix.Rotation(-.17, 4, 'X')
        block(.0460, .0430, .0026, rubber, q, r=.006, seg=2)
        block(.0405, .0375, .0030, glass, q @ at(0, 0, .0010), r=.005, seg=2)
        block(.0040, .0280, .0006, paint(0xdff3ee, 'glaze'), q @ at(-.006, 0, .0026, rz=-.38), r=.0002, seg=1)
        lamp = at(.1440, .0790, z * 1.62, rz=-PI / 2)
        lathe([(.0125, -.004), (.0135, .0010), (.0125, .0040), (.0105, .0045)], chrome, lamp, n=18)
        lathe([(.0108, .0030), (.0080, .0062), (0, .0076)], paint(0xffe6a0, 'glaze'), lamp, n=16)
        blob(.0030, .0040, .0055, paint(0xf0973a, 'glaze'), at(.1445, .0600, z * 1.75), n=8)
        # Back lamps.
        block(.0030, .0150, .0085, paint(0xa92d2a, 'glaze'), at(-.1440, .0760, z * 1.95), r=.002, seg=1)
    for i in range(5):
        a = i / 5 * 2 * PI
        blob(.0022, .0050, .0044, cream, at(.1452, .0800 + .0064 * math.cos(a), .0064 * math.sin(a), rx=a), n=8)
    blob(.0026, .0034, .0034, paint(0xe9a441, 'glaze'), at(.1462, .0800, 0), n=8)
    for x in (.1475, -.1475):
        tube([(x * .955, .0440, -.0590), (x, .0440, -.0470), (x * 1.008, .0440, 0), (x, .0440, .0470), (x * .955, .0440, .0590)], .0055, chrome, n=8)
    block(.0020, .0110, .0300, paint(0xf7e7c2, 'paper'), at(.1530, .0440, 0), r=.001, seg=1)
    # Roof rack with a suitcase, a rolled mat and a basket, tied down for the trip.
    for z in (-.0400, .0400):
        tube([(-.104, .1930, z), (.082, .1930, z)], .0022, chrome, n=6)
        for x in (-.096, -.012, .074):
            tube([(x, .1820, z), (x, .1930, z)], .0018, chrome, n=6)
    for x in (-.104, -.058, -.012, .034, .082):
        tube([(x, .1930, -.0400), (x, .1930, .0400)], .0018, chrome, n=6)
    case = at(-.066, .2055, .004, ry=.10)
    block(.056, .0230, .046, paint(0x9b6442, 'leather'), case, r=.005, seg=2)
    for dx in (-.017, .017):
        block(.0045, .0242, .0472, paint(0x6d412f, 'leather'), case @ at(dx, 0, 0), r=.002, seg=1)
    roll = at(.004, .2060, 0, rx=PI / 2)
    lathe([(0, -.036), (.0120, -.036), (.0130, -.033), (.0130, .033), (.0120, .036), (0, .036)], paint(0xe6bd78, 'cloth'), roll, n=18)
    for y in (-.019, .019):
        lathe([(.0132, y - .0018), (.0140, y), (.0132, y + .0018)], paint(0xc05a45, 'cloth'), roll, n=18, cap=False)
    lathe([(0, .1945), (.0165, .1945), (.0200, .2010), (.0215, .2110), (.0200, .2120), (.0180, .2060), (0, .2060)], paint(0xcf9a5a, 'cloth'), at(.053, 0, .002), n=18)
    for dx, dz, c in ((-.006, .004, 0xe9705f), (.007, .005, 0xf0b04e), (.001, -.007, 0x7ea873)):
        blob(.0078, .0072, .0078, paint(c, 'glaze'), at(.053 + dx, .2110, .002 + dz), n=10)
    return finish('bus', 1024, tris=9000)
