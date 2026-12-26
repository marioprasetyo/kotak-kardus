from kit import *

OAK, HONEY, PALE, BRASS, DARK = 0xd49665, 0xeeb37c, 0xf5c490, 0xdf9c48, 0x865037
VIEW = dict(aim=(0, .45, 0), eye=(.75, 1.35, 2.2), lens=46)


def desk():
    """Written around its own centre: the player sits at +Z."""
    oak, honey, pale = paint(OAK, 'wood'), paint(HONEY, 'wood'), paint(PALE, 'wood')
    # Three boards, so the top has real seams that catch shade.
    for i, z in enumerate((-.2295, 0, .2295)):
        block(1.48, .038, .2275, (honey, pale, honey)[i], at(0, .7735, z), r=.011, seg=2)
    block(1.43, .020, .645, oak, at(0, .7465, 0), r=.008, seg=2)
    # A real frame around two openings, so both drawers have somewhere to slide.
    block(1.33, .014, .520, oak, at(0, .627, -.004), r=.004, seg=1)
    block(1.33, .112, .020, oak, at(0, .682, -.252), r=.004, seg=1)
    for x, w in ((-.625, .070), (0, .024), (.625, .070)):
        block(w, .112, .504, oak, at(x, .682, 0), r=.004, seg=1, grain='z')

    # Legs: square where they meet the frame, turned below, matching the stool.
    turned = curve([(.024, 0), (.027, .018), (.022, .040), (.029, .13), (.035, .30), (.036, .42), (.027, .462), (.040, .480), (.040, .498), (.027, .514), (.041, .545), (.042, .575), (.034, .600)], 2)
    for x in (-.640, .640):
        for z in (-.246, .246):
            lathe([tuple(p) for p in turned], honey if x * z > 0 else oak, at(x, 0, z), n=14)
            block(.094, .148, .094, honey, at(x, .668, z), r=.008, seg=2, grain='y')
        tube([(x, .150, -.246 + .492 * i / 4) for i in range(5)], lambda t: .013 + .006 * math.sin(PI * t), oak, n=8)
    tube([(-.640 + 1.28 * i / 6, .150, 0) for i in range(7)], lambda t: .013 + .007 * math.sin(PI * t), oak, n=8)

    # A scalloped skirt under the drawers.
    def skirt(u, t):
        x = (u - .5) * 1.19
        drop = .030 * abs(math.sin(u * PI * 7)) ** .7 + .010
        return x, .626 - drop * t, .262
    sheet(84, 1, skirt, honey, thick=.014, smooth=30)

    piece('desk')
    drawer()
    piece('deskDrawer', tris=1700)
    finish_pieces('desk', 1024)


def drawer():
    """One drawer around the middle of its front. The game uses it twice."""
    oak, honey, pale = paint(OAK, 'wood'), paint(HONEY, 'wood'), paint(PALE, 'wood')
    block(.572, .108, .030, pale, r=.007, seg=2)
    for dy in (-.038, .038):
        block(.520, .013, .012, honey, at(0, dy, .017), r=.005, seg=1)
    for dx in (-.254, .254):
        block(.013, .088, .012, honey, at(dx, 0, .017), r=.005, seg=1, grain='y')
    block(.488, .058, .009, pale, at(0, 0, .015), r=.004, seg=1)
    lathe([(.031, 0), (.033, .004), (.029, .009), (.012, .012), (.011, .022), (.024, .030), (.029, .040), (.025, .050), (.012, .055), (0, .056)],
          paint(BRASS, 'metal'), at(0, 0, .018, rx=PI / 2), n=16)
    block(.528, .009, .440, oak, at(0, -.0390, -.232), r=.002, seg=1, hide=lambda c, n: n.y > .5)
    sheet(6, 4, lambda u, t: (-.250 + .500 * u, -.0335 + .0008 * math.sin(u * 11) * math.sin(t * 7), -.448 + .436 * t), paint(0xe3efe6, 'check', 0x9cc3b2), smooth=180, face=(0, 1, 0), cloth=(.50, .436))
    for x in (-.257, .257):
        block(.016, .080, .440, honey, at(x, -.002, -.232), r=.004, seg=1, grain='z')
    block(.504, .072, .015, honey, at(0, -.006, -.448), r=.004, seg=1)
