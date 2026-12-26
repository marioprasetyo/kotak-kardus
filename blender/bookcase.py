from kit import *

OAK, HONEY, PALE, CREAM = 0xd49665, 0xeeb37c, 0xf5c490, 0xffecc6
CORAL, SAGE, BRASS = 0xd9775f, 0x9fb488, 0xe0a048
VIEW = dict(aim=(-2.35, 1.56, .1), eye=(-1.75, 1.80, 1.9), lens=62, size=800)
X, W, D = -2.35, .760, .245


def bookcase():
    """A small case for books on the wall above the bed. Written in room coordinates; the wall is at z = 0."""
    oak, honey, pale, cream = paint(OAK, 'wood'), paint(HONEY, 'wood'), paint(PALE, 'wood'), paint(CREAM, 'wood', strength=.6)
    unseen = lambda c, n: n.z < -.5
    # Planks at the back, painted cream so the books stand out.
    for i in range(6):
        block(.1215, .640, .012, paint((CREAM, 0xffe5bb, 0xfff0d2)[i % 3], 'wood', strength=.6), at(X - .304 + i * .1216, 1.550, .008), r=.003, seg=1, grain='y', hide=unseen)
    # Sides with a rounded foot below the lowest board.
    for s in (-1, 1):
        def side(a, t, s=s):
            y = 1.150 + .735 * t
            deep = D * (1 if t > .16 else .30 + .70 * math.sin(t / .16 * PI / 2))
            return Vector((X + s * (W / 2 - .012) + .012 * power(math.cos(a), .3), y, .002 + deep / 2 + deep / 2 * power(math.sin(a), .3)))
        bag(20, 26, side, honey, smooth=50, grain='y')
    for y, m in ((1.232, oak), (1.548, oak)):
        block(W - .040, .024, D - .006, m, at(X, y, D / 2), r=.006, seg=2, hide=unseen)
        # A low lip keeps the books from sliding off.
        block(W - .040, .020, .012, honey, at(X, y + .008, D - .003), r=.005, seg=2)
    block(W + .050, .028, D + .022, honey, at(X, 1.878, (D + .022) / 2), r=.010, seg=3, hide=unseen)
    # Scalloped apron under the top and a carved crest over it.
    def scallop(u, t):
        return X + (u - .5) * (W - .044), 1.866 - (.010 + .016 * abs(math.sin(u * PI * 9)) ** .6) * t, D - .008
    sheet(90, 1, scallop, cream, thick=.008, smooth=50)
    def crest(u, t):
        q = 2 * u - 1
        return X + q * .200, 1.888 + .078 * t * max(0, math.cos(q * PI / 2)) ** .8 * (1 + .10 * math.cos(q * PI * 3)), D - .010
    sheet(30, 4, crest, honey, thick=.020, smooth=50)
    place = at(X, 1.922, D + .0040, rx=PI / 2)
    flower(place, .024, cream, paint(CORAL))
    for k in (-1, 1):
        tube([place @ Vector((k * .024, 0, 0)), place @ Vector((k * .062, .001, -.004)), place @ Vector((k * .104, 0, .010))], .0018, paint(SAGE), n=5)
        for dx, dz, turn in ((.046, -.010, .5), (.070, .010, -.5), (.098, .000, .3)):
            blob(.0130, .0036, .0060, paint(SAGE), place @ at(k * dx, 0, dz, ry=k * turn), n=8)
    # Pegs under the lowest board, for looks.
    for i in range(3):
        lathe([(.012, 0), (.013, .004), (.007, .010), (.006, .030), (.011, .038), (.012, .046), (.007, .052), (0, .053)], paint(BRASS, 'metal'), at(X + (i - 1) * .21, 1.196, .020, rx=PI / 2 - .25), n=12)
    block(W - .050, .040, .014, honey, at(X, 1.196, .012), r=.005, seg=2, hide=unseen)
    return finish('bookcase', 1024, tris=4200)
