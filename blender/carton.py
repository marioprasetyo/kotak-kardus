from kit import *

KRAFT, EDGE, TAPE, PRINT, CREASE = 0xdca565, 0xf0c68c, 0xf6d592, 0x9a5b3a, 0xcf955a
VIEW = dict(aim=(0, .24, .05), eye=(.75, 1.15, 1.25), lens=40, size=800)
card = lambda: paint(KRAFT, 'card')
# The card is this thick. The long walls stand one card higher than the short ones, so the long flaps
# close over the short flaps. The game turns the flaps around these same lines (src/unpacking/cartons.js).
THICK, LONG, SHORT, X, Z = .0085, .366, .3565, .3610, .2680


def sized(t):
    return max(0, min(1, t)) ** 2 * (3 - 2 * max(0, min(1, t)))


def wall(w, h, mat, place, seed):
    """One side of the box, from the floor up to the fold. The top edge is dead straight, because a flap hangs on it."""
    def fn(u, t):
        x, y = (u - .5) * w, t * h
        n = noise.noise(Vector((x * 3.4 + seed * 5, y * 4.2, seed)))
        return x, y, .0045 * n * math.sin(PI * t) * sized(4 * min(u, 1 - u))
    middle(10, 6, fn, mat, place)


def flap(w, length, mat, place, seed, lift):
    """Runs from the fold (y = 0) to its free edge. It leaves the fold straight and only then starts to bend."""
    # Rows crowd together near the free edge, where the corners are cut round.
    half = lambda t: w / 2 - .010 * sized(t * 1.6) - .024 * (1 - math.sqrt(1 - max(0, (t * length - length + .024) / .024) ** 2))
    def fn(u, t):
        t = 1 - (1 - t) ** 1.7
        x, y = (2 * u - 1) * half(t), t * length
        n = noise.noise(Vector((x * 3.4 + seed * 5, y * 5, seed)))
        return x, y, (.0035 * n + lift) * sized(t * 1.5)
    middle(14, 8, fn, mat, place)
    # The cut edge shows the pale waves inside.
    def edge(u, t):
        x, y, z = fn(u, 1)
        return x, y + .0007, z + (t - .5) * THICK * .92 + .0005 * math.sin(x * 420)
    sheet(56, 1, edge, paint(EDGE, 'card'), place, smooth=180)


def middle(cols, rows, fn, mat, place):
    """Card with fn running through the middle of its thickness, so it turns exactly around its fold."""
    bm = bmesh.new()
    face = [[[bm.verts.new((x, y, z + k * THICK / 2)) for x, y, z in [fn(i / cols, j / rows) for i in range(cols + 1)]] for j in range(rows + 1)] for k in (1, -1)]
    quad = lambda *v: bm.faces.new(v)
    for k in (0, 1):
        for j in range(rows):
            for i in range(cols):
                f = face[k]
                quad(f[j][i], f[j][i + 1], f[j + 1][i + 1], f[j + 1][i])
    a, b = face
    for i in range(cols):
        for j in (0, rows):
            quad(a[j][i], a[j][i + 1], b[j][i + 1], b[j][i])
    for j in range(rows):
        for i in (0, cols):
            quad(a[j][i], a[j + 1][i], b[j + 1][i], b[j][i])
    add(bm, mat, place, smooth=50)


def fold(w, place):
    """The rounded crease between a wall and its flap. Whatever the angle, it closes the joint."""
    tube([(-w / 2, 0, 0), (w / 2, 0, 0)], THICK / 2 + .0004, paint(CREASE, 'card'), place, n=10, smooth=180)


def arrow(place, s=1):
    ink = paint(PRINT, 'paper')
    for x in (-.026, .026):
        sheet(1, 1, lambda u, t, x=x: ((x + (u - .5) * .011) * s, (-.030 + .040 * t) * s, 0), ink, place, face=(0, 0, 1))
        sheet(1, 3, lambda u, t, x=x: ((x + (u - .5) * .036 * (1 - t)) * s, (.008 + .026 * t) * s, 0), ink, place, face=(0, 0, 1))
    sheet(1, 1, lambda u, t: ((u - .5) * .096 * s, (-.044 + .008 * t) * s, 0), ink, place, face=(0, 0, 1))


def frame(along, out, up, origin):
    """Local x along the fold, y away from it, z upward."""
    return Matrix.Translation(origin) @ Matrix((along, out, up)).transposed().to_4x4()


def carton():
    """A moving box made like a real one: one folded sheet. Each flap turns around the fold it shares with its wall."""
    m = card()
    block(.722, .012, .540, m, at(0, .006, 0), r=.004, seg=1)
    for k in (-1, 1):
        wall(2 * X + THICK, LONG - .006, m, at(0, .006, k * Z, ry=0 if k > 0 else PI), 2 + k)
        wall(2 * Z - THICK, SHORT - .006, m, at(k * X, .006, 0, ry=k * PI / 2), 6 + k)
        fold(2 * X + THICK, at(0, LONG, k * Z))
        fold(2 * Z - THICK, at(k * X, SHORT, 0, ry=PI / 2))
        # Hand hole, and the end of the tape stuck down the side.
        face = at(k * .3700, .255, 0, ry=k * PI / 2)
        sheet(16, 1, lambda u, t: (.044 * power(math.cos(u * 2 * PI), .6) * t, .0135 * power(math.sin(u * 2 * PI), .7) * t, .0008), paint(0x7d5334, 'card'), face, smooth=180, face=(k, 0, 0))
        sheet(1, 4, lambda u, t: ((u - .5) * .112, .100 - .066 * t + .003 * math.sin(u * 9) * t, .0010 + .0008 * math.sin(t * 6)), paint(TAPE, 'paper', finish=.5), face, face=(k, 0, 0))
        # The corners are folds too.
        for x in (-X, X):
            tube([(x, .010, k * Z), (x, .180, k * Z), (x, LONG, k * Z)], THICK / 2 + .0006, m, n=8, grain='y')
    arrow(at(.262, .120, .2790), 1.15)
    piece('cartonBody', tris=2300)
    up = (0, 1, 0)
    for k, name in ((-1, 'cartonSideLeft'), (1, 'cartonSideRight')):
        flap(2 * Z - THICK - .004, .205, m, frame((0, 0, -k), (-k, 0, 0), up, (0, 0, 0)), 11 + k, -.0012)
        piece(name, tris=420)
    for k, name in ((-1, 'cartonLidBack'), (1, 'cartonLidFront')):
        flap(2 * X + THICK, .2665, m, frame((k, 0, 0), (0, 0, -k), up, (0, 0, 0)), 16 + k, .0012)
        piece(name, tris=480)
    finish_pieces('carton', 1024)


def POSE(objects):
    """For the portrait only: the box standing open, as the game shows it."""
    turns = {'cartonSideLeft': (-X, SHORT, 0, 'Z', 2.07), 'cartonSideRight': (X, SHORT, 0, 'Z', -2.07), 'cartonLidBack': (0, LONG, -Z, 'X', -2.35), 'cartonLidFront': (0, LONG, Z, 'X', 4.0)}
    swap = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    for o in objects:
        if o.name in turns:
            x, y, z, axis, a = turns[o.name]
            o.matrix_world = swap @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, axis) @ swap.inverted()
