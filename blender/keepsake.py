"""A tabletop picture frame with a folding foot and a linen mount."""
from kit import *

VIEW = dict(aim=(0, .12, 0), eye=(.34, .28, .76), lens=66)
# Bottom edge stands 55 mm in front of centre. Lean the glass back ten degrees.
panel = at(0, .002, .055, rx=-.17)


def keepsake():
    teak = paint(0xad6138, 'wood')
    honey = paint(0xd99053, 'wood')
    brass = paint(0xe9b66c, 'metal')
    block(.322, .234, .018, teak, panel @ at(0, .117, 0), r=.005, seg=2)
    block(.286, .198, .004, paint(0xffefd0, 'paper'), panel @ at(0, .117, .010), r=.001, seg=1)
    for side in (-1, 1):
        block(.021, .234, .019, honey, panel @ at(side * .150, .117, .012), grain='y', r=.004, seg=2)
        block(.280, .021, .019, honey, panel @ at(0, .117 + side * .106, .012), r=.004, seg=2)
        block(.003, .192, .004, brass, panel @ at(side * .138, .117, .014), r=.001, seg=1)
        block(.276, .003, .004, brass, panel @ at(0, .117 + side * .094, .014), r=.001, seg=1)
    # A solid easel leg, hinged beneath the backboard.
    block(.064, .157, .012, teak, at(0, .068, -.023, rx=.59), r=.004, seg=2, grain='y')
    block(.071, .016, .013, brass, panel @ at(0, .130, -.011), r=.003, seg=1)
    return finish('keepsake', 512, tris=940)
