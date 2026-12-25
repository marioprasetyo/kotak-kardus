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
    block(1.33, .118, .520, oak, at(0, .680, -.004), r=.005, seg=1)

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

    # Two drawers with a raised rim, a sunk panel and a turned knob.
    for x in (-.298, .298):
        block(.572, .108, .030, pale, at(x, .678, .264), r=.007, seg=2)
        for dy in (-.038, .038):
            block(.520, .013, .012, honey, at(x, .678 + dy, .281), r=.005, seg=1)
        for dx in (-.254, .254):
            block(.013, .088, .012, honey, at(x + dx, .678, .281), r=.005, seg=1, grain='y')
        block(.488, .058, .009, pale, at(x, .678, .279), r=.004, seg=1)
        lathe([(.031, 0), (.033, .004), (.029, .009), (.012, .012), (.011, .022), (.024, .030), (.029, .040), (.025, .050), (.012, .055), (0, .056)],
              paint(BRASS, 'metal'), at(x, .678, .282, rx=PI / 2), n=16)
    return finish('desk', 1024)
