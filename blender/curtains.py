from kit import *

ROSE, CREAM, WOOD, BRASS, HONEY = 0xffab93, 0xfff0d2, 0x865037, 0xe5a04b, 0xffd393
VIEW = dict(aim=(-.46, 1.86, .2), eye=(-.3, 1.9, 3.6), lens=50)
TOP, DROP, TIE = 2.668, 1.640, .665


def width(t):
    """Full at the rail, swept in to the tie, then falling open again."""
    if t < TIE:
        s = t / TIE
        return .465 - .295 * (s * s * (3 - 2 * s)) ** 1.25
    s = (t - TIE) / (1 - TIE)
    return .170 + .235 * (1 - (1 - s) ** 2.1)


def drape(k):
    """k is -1 for the left curtain and 1 for the right. u runs from the outer edge toward the window."""
    outer = -.46 + (1.13 if k > 0 else -1.31)
    seed = 3.1 * k

    def fold(u, t):
        a = u * 2 * PI * 5.5 + .55 * math.sin(u * 7 + t * 2.4 + seed) + .5 * t * math.sin(seed + u * 4)
        soft = noise.noise(Vector((u * 5 + seed, t * 2.2, .3)))
        near = math.exp(-((t - TIE) / .10) ** 2)
        amp = (.019 + .017 * t + .004 * near) * (1 + .5 * soft)
        z = amp * (math.cos(a) + .24 * math.cos(2 * a + .6))
        # Folds lean over themselves a little, which is what makes cloth look heavy.
        lean = -.30 * amp * math.sin(2 * a) * (1 - near)
        return z, lean

    def surface(u, t):
        z, lean = fold(u, t)
        w = width(t)
        flare = .022 * max(0, (t - TIE) / (1 - TIE)) ** 1.4
        x = outer + k * flare - k * u * (w + flare) + lean
        # Cloth slackens and bellies out just above the tie.
        belly = .034 * math.exp(-((t - TIE + .115) / .085) ** 2)
        body = .235 + .040 * math.sin(t * PI) + belly * math.sin(PI * min(1, u * 1.1))
        y = TOP - DROP * t + .010 * math.cos(u * 2 * PI * 5.5) * t ** 7 + .030 * u * t ** 5
        return x, y, body + z

    rose, cream = paint(ROSE, 'print', CREAM, finish=-1), paint(CREAM, 'cloth', finish=-1)
    sheet(66, 30, surface, rose, smooth=180, face=(0, 0, 1), cloth=(1.0, 1.64))
    # A cream band sewn along the hem.
    def hem(u, t):
        x, y, z = surface(u, .925 + .035 * t)
        return x, y, z + .0035
    sheet(66, 1, hem, cream, smooth=180, face=(0, 0, 1))
    # The heading tape, pinched at every ring.
    def tape(u, t):
        x, y, z = surface(u, .018 * t)
        return x, y + .020 * (1 - t), z + .003
    sheet(66, 1, tape, rose, smooth=180, face=(0, 0, 1))

    # Sash, tied and pulled up toward the wall.
    mid = outer - k * (width(TIE) * .5)
    y0 = TOP - DROP * TIE
    def sash(u, t):
        a = u * 2 * PI
        puff = .012 * math.sin(PI * t)
        x = (.103 + puff) * math.cos(a)
        return mid + x, y0 + .022 - .058 * t + k * x * .34 + .004 * math.sin(a * 5), .262 + (.057 + puff) * math.sin(a)
    sheet(28, 4, sash, paint(HONEY, 'cloth'), smooth=180, thick=.002)
    # Little knot with two short tails.
    knot = (mid - k * .012, y0 - .010, .330)
    blob(.021, .019, .015, paint(HONEY, 'cloth'), at(*knot), n=12)
    for s, length in ((-1, .105), (1, .085)):
        sheet(3, 6, lambda u, t, s=s, length=length: (knot[0] + s * (.006 + .034 * t) + (u - .5) * (.014 + .018 * t), knot[1] - length * t, knot[2] + .004 + .012 * math.sin(t * 5)),
              paint(HONEY, 'cloth'), smooth=180, face=(0, 0, 1))
    for i in range(6):
        u = (i + .06) / 5.5
        x = surface(min(1, u), 0)[0]
        loop(.030, .0052, paint(BRASS, 'metal'), at(x, 2.690, .220, rz=PI / 2), n=12, m=4)


def curtains():
    """Both curtains and their rail, already where they hang in the room."""
    wood = paint(WOOD, 'wood')
    tube([(-1.90 + 2.80 * i / 4, 2.708, .220) for i in range(5)], .018, wood, n=10)
    for k in (-1, 1):
        x = 1.0 if k > 0 else -1.90
        x = .90 if k > 0 else -1.90
        lathe([(.018, 0), (.030, .004), (.030, .014), (.020, .022), (.040, .045), (.047, .070), (.036, .098), (.014, .112), (0, .115)],
              paint(0xd49665, 'wood'), at(x, 2.708, .220, rz=-k * PI / 2), n=14)
        # Brackets into the wall.
        block(.030, .060, .014, wood, at(x - k * .09, 2.700, .014), r=.004, seg=1)
        tube([(x - k * .09, 2.690, .014), (x - k * .09, 2.680, .13), (x - k * .09, 2.690, .220)], .009, wood, n=6)
        drape(k)
    # Flat places need fewer triangles than folds. Below about 7,000 the hem starts to look cut.
    return finish('curtains', 1024, tris=7000)
