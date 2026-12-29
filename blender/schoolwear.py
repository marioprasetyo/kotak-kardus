"""Lia's six folded clothing studies. Build separately from the playable inventory."""
from math import cos, sin, pi
from kit import at, paint, finish, tube, flower, g, sheet, block
from clothes import Stack, CREAM, CORAL, bow, button
from footwear import socks
from hanging import Top, hanger, sleeves, label

VIEW = dict(aim=(.19, .10, 0), eye=(.29, 1.55, 1.24), lens=46, size=1200)
# The order of meshes in Blender is alphabetical. Place each by name for a consistent portrait.
POSITIONS = {
    'redStripeHung': (.753, .49, .0),
    'redStripe': (-.313, 0, -.16), 'patchShorts': (0, 0, -.16), 'blueJeans': (.313, 0, -.16),
    'whitePair': (-.31, 0, .159), 'undershirt': (0, 0, .159), 'foldedWhite': (.306, 0, .159),
}


def POSE(objects):
    for obj in objects:
        obj.location = g(*POSITIONS[obj.name])


def collar(cloth, s, rx, rz, width, mat, inside):
    """The inside fabric and the binding follow the uneven top of the fold."""
    def point(u, t):
        a = 2 * pi * u
        return cloth.top(rx * t * cos(a), s + rz * t * sin(a), .0045 - .0025 * t)
    sheet(28, 5, point, paint(inside, 'cloth'), smooth=180)
    def edge(u, t):
        a = 2 * pi * u
        return cloth.top((rx + width * t) * cos(a), s + (rz + width * t) * sin(a),
                         .001 + .0015 * (1 - t) + .005 * sin(pi * t))
    sheet(32, 5, edge, mat, smooth=180, cloth=(.26, width))
    tag = cloth.turned(0, s - rz * .5, .005)
    block(.017, .001, .009, paint(0xfff6e2, 'cloth'), tag, r=.0004, seg=1)
    block(.01, .0004, .0014, paint(0xb9564c), tag @ at(0, .0007, 0), r=.0001, seg=1)


def striped_shirt():
    st = Stack(.134, .106, .014, 3, seed=4)
    cream, red = paint(0xfff8e9, 'cloth'), paint(0xc94942, 'rib')
    st.skin(cream, cols=32)
    for s in (.105, .134, .163, .192):
        st.skin(red, s, s + .011, .001, cols=32)
    collar(st, .052, .041, .03, .0115, red, 0xbb8773)
    st.strip(.069, .111, .082, .132, red, out=.0018, rows=6)
    flower(st.turned(.09, .106, .0046), .012, cream, paint(0xeaa741), n=5, h=.10)
    finish('redStripe', 512, tris=2030)


def hanging_shirt():
    hanger()
    cotton = paint(0xfff8e9, 'cloth')
    coral = paint(0xc94942, 'cloth')
    shirt = Top(-.452, .158, 4, dip=.052)
    shirt.body(cotton)
    label(shirt, 0xc94942)
    for y in (.246, .338, .430, .522):
        shirt.body(coral, y, y + .036, .0016, rows=3, thick=0)
    sleeves(cotton, coral, cotton, long=.14, seed=4)
    shirt.patch(.06, .105, -.178, -.235, coral, out=.004, rows=7)
    flower(shirt.facing(.083, -.203, .006), .012, cotton, paint(0xeaa741), n=5, h=.12)
    # Follow the neckline over both shoulders and back to the label.
    rim = [shirt.neck(i * pi / 32, side) for side in (1, -1)
           for i in (range(32) if side == 1 else range(32, 0, -1))]
    tube(rim, .006, paint(0xc94942, 'rib'), closed=True, n=8)
    finish('redStripeHung', 512, tris=4900)


def trousers(denim):
    w = .132 if denim else .114
    st = Stack(w, .117 if denim else .096, .0145, 4 if denim else 3, seed=8 if denim else 6)
    blue = paint(0x597797 if denim else 0x85b5ca, 'cloth')
    st.skin(blue, cols=32)
    st.skin(paint(0x416280 if denim else 0x72a0b4, 'rib'), .015, .045, .0015, cols=32)
    edge = paint(0xffc07a if denim else 0xf8dfbc, 'cloth')
    for x in (-.071, .071):
        st.strip(x - .006, x + .006, .011, .049, blue, out=.002, rows=5)
    # The checked patch is hand-sewn. The jeans have a double row of gold thread.
    pocket = paint(0x4b698f, 'cloth') if denim else paint(CREAM, 'check', CORAL)
    st.strip(.022, .087, .063, .123, pocket, rows=8)
    for inset in ((0, .004) if denim else (0,)):
        needle = [(.026 + inset, .066), (.026 + inset, .116 - inset),
                  (.055, .120 - inset), (.083 - inset, .116 - inset), (.083 - inset, .066)]
        tube([st.top(x, s, .003) for x, s in needle], .0009, edge, n=5)
    tube([st.top(-.013, .042 + i * .012, .0012) for i in range(7)], .0011, edge, n=5)
    if denim:
        st.strip(-.106, -.063, .019, .041, paint(0xb67a4d, 'cloth'), out=.0027, rows=4)
        st.skin(paint(0x90b2c7, 'cloth'), .202, .229, .0012, cols=32)
    else:
        button(st.turned(-.013, .03, .002), 0xffda8c)
        st.skin(paint(CREAM, 'cloth'), .174, .186, .0012, cols=32)
    finish('blueJeans' if denim else 'patchShorts', 448, tris=1470)


def schoolwear():
    striped_shirt()
    hanging_shirt()
    trousers(False)
    trousers(True)
    socks('whitePair', 0xfffcf3, 0xb95c57, 0xe9d6c5, 7, size=384, tris=1620)
    vest = Stack(.097, .089, .011, 3, seed=9)
    vest.skin(paint(0xfffaf1, 'rib'), cols=28)
    binding = paint(0xb4cfc1, 'rib')
    collar(vest, .05, .037, .036, .008, binding, 0x97afa2)
    for side in (-1, 1):
        tube([vest.top(side * (.064 + .025 * (i / 12) ** 2), .008 + i * .006, .0018)
              for i in range(13)], .0025, binding, n=6)
    finish('undershirt', 384, tris=1270)
    small = Stack(.087, .062, .010, 3, seed=10, puff=.003)
    small.skin(paint(0xfffaf2, 'cloth'), cols=28)
    small.skin(paint(0xf0b9a5, 'rib'), .009, .026, .001, cols=24)
    bow(small.turned(0, .021, .002), paint(0xc86461), .51)
    finish('foldedWhite', 320, tris=1080)
