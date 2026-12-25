from kit import *

KRAFT, EDGE, TAPE, PRINT = 0xdca565, 0xf0c68c, 0xf6d592, 0x9a5b3a
VIEW = dict(aim=(0, .18, 0), eye=(.75, .95, 1.35), lens=44, size=700)
SPREAD = [(0, 0, 0), (-.36, .36, 0), (.36, .36, 0), (0, .37, -.271), (0, .37, .271)]
card = lambda: paint(KRAFT, 'card')


def board(w, h, mat, place, seed, bend=.0035, thick=.0085, cols=16, rows=9):
    """A sheet of corrugated card, never quite flat, with soft corners."""
    def fn(u, t):
        x, y = (u - .5) * w, (t - .5) * h
        n = noise.noise(Vector((x * 3.4 + seed * 5, y * 4.2, seed)))
        corner = max(0, abs(2 * u - 1) - .88) * max(0, abs(2 * t - 1) - .80) * 40
        return x, y, bend * n - .004 * corner
    sheet(cols, rows, fn, mat, place, thick=thick, smooth=50)
    # The cut edge shows the pale waves inside.
    for a, b in (((-w / 2, h / 2), (w / 2, h / 2)),):
        def edge(u, t):
            x = a[0] + (b[0] - a[0]) * u
            return x, h / 2 + .0006, bend * noise.noise(Vector((x * 3.4 + seed * 5, h / 2 * 4.2, seed))) + (t - .5) * .0080 + .0012 * math.sin(x * 420)
        sheet(60, 1, edge, paint(EDGE, 'card'), place, smooth=180)


def arrow(place, s=1):
    ink = paint(PRINT, 'paper')
    for x in (-.026, .026):
        sheet(1, 1, lambda u, t, x=x: ((x + (u - .5) * .011) * s, (-.030 + .040 * t) * s, 0), ink, place, face=(0, 0, 1))
        sheet(1, 3, lambda u, t, x=x: ((x + (u - .5) * .036 * (1 - t)) * s, (.008 + .026 * t) * s, 0), ink, place, face=(0, 0, 1))
    sheet(1, 1, lambda u, t: ((u - .5) * .096 * s, (-.044 + .008 * t) * s, 0), ink, place, face=(0, 0, 1))


def carton():
    """A moving box. The flaps are separate so they can open, and each sits at its own hinge."""
    m = card()
    block(.722, .012, .540, m, at(0, .006, 0), r=.004, seg=1)
    for k in (-1, 1):
        board(.732, .350, m, at(0, .181, k * .2680, ry=0 if k > 0 else PI), 2 + k)
        board(.534, .350, m, at(k * .3610, .181, 0, ry=k * PI / 2), 6 + k)
        # Hand hole, and the end of the tape stuck down the side.
        face = at(k * .3685, .255, 0, ry=k * PI / 2)
        sheet(16, 1, lambda u, t: (.044 * power(math.cos(u * 2 * PI), .6) * t, .0135 * power(math.sin(u * 2 * PI), .7) * t, .0012), paint(0x7d5334, 'card'), face, smooth=180)
        sheet(1, 4, lambda u, t: ((u - .5) * .112, .100 - .066 * t + .003 * math.sin(u * 9) * t, .0016 + .0010 * math.sin(t * 6)), paint(TAPE, 'paper', finish=.5), face, face=(0, 0, 1))
        for x in (-.364, .364):
            tube([(x, .014, k * .2690), (x, .180, k * .2700), (x, .352, k * .2690)], .0055, m, n=6, grain='y')
    arrow(at(.262, .120, .2790), 1.15)
    piece('cartonBody', tris=1700)
    for k, name in ((-1, 'cartonSideLeft'), (1, 'cartonSideRight')):
        board(.524, .205, m, at(-k * .1030, 0, 0, ry=0) @ Matrix.Rotation(k * PI / 2, 4, 'Y') @ Matrix.Rotation(-PI / 2, 4, 'X'), 11 + k, bend=.0025, cols=12, rows=6)
        piece(name, tris=420)
    for k, name in ((-1, 'cartonLidBack'), (1, 'cartonLidFront')):
        board(.732, .266, m, at(0, .002, -k * .1335) @ Matrix.Rotation(-PI / 2, 4, 'X') @ Matrix.Rotation(0 if k > 0 else PI, 4, 'Z'), 16 + k, bend=.0028, cols=14, rows=6)
        piece(name, tris=480)
    finish_pieces('carton', 1024)
