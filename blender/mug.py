from kit import *

GREEN, WHITE, BLUE, IRON, RUST = 0x62a582, 0xfff3dc, 0x526fa0, 0x5a4240, 0xb0714c
VIEW = dict(aim=(.016, .074, 0), eye=(.21, .32, .67), lens=78)
WALL, FLOOR = .0500, .0055


def mug():
    """A speckled enamel mug, "blirik" in Yogyakarta: green run through white, a blue rim, knocked about for years."""
    green, white, blue = paint(GREEN, 'enamel', WHITE), paint(WHITE, 'glaze', crease=.4), paint(BLUE, 'glaze')
    iron, rust = paint(IRON, 'paper'), paint(RUST, 'paper')

    def worn(r, y, a):
        """Not quite round any more, with one dent low on the left where it was dropped."""
        away = math.atan2(math.sin(a - 2.35), math.cos(a - 2.35))
        dent = .0048 * math.exp(-(away / .30) ** 2 - ((y - .036) / .015) ** 2)
        return r * (1 + .009 * math.cos(2 * a + .5)) - (dent if r > .03 else 0), y

    # The outside. Its inner skin is left out, because the white lining covers it.
    lathe([(0, .0030), (.0360, .0030), (.0385, .0004), (.0425, .0004), (.0462, .0026), (.0484, .0072), (.0492, .0140), (.0494, .0240), (.0496, .0340), (.0498, .0440), (.0500, .0600), (WALL, .0930),
           (.0484, .0930), (.0476, .0140), (.0420, .0048), (0, .0048)], green, n=40, wobble=worn, cap=False,
          hide=lambda c, n: c.x * n.x + c.z * n.z < -.0001 * abs(n.y) and n.y > -.9 or (n.y > .5 and c.y < .02))
    # The white lining, seen from above.
    lathe([(0, FLOOR), (.0380, FLOOR), (.0440, .0078), (.0468, .0135), (.0474, .0340), (.0480, .0600), (.0482, .0930), (.0488, .0930), (.0484, .0340), (.0476, .0120), (.0420, .0050), (0, .0050)], white, n=40, wobble=worn, cap=False,
          hide=lambda c, n: c.x * n.x + c.z * n.z > .0001 or n.y < -.5)
    # A ring where years of tea have dried.
    lathe([(.0350, FLOOR + .0004), (.0385, FLOOR + .0009), (.0372, FLOOR + .0012)], paint(0xe2b684, 'paper'), n=40, wobble=worn, cap=False, face=(0, 1, 0))
    # The rolled rim, dipped in blue.
    loop(.0500, .0036, blue, at(0, .0935, 0), n=44, m=9)
    # The handle is a flat strap, pinched where it was welded on.
    ear = curve([(.0480, .0795, 0), (.0590, .0815, 0), (.0725, .0790, 0), (.0815, .0675, 0), (.0815, .0520, 0), (.0740, .0375, 0), (.0620, .0275, 0), (.0480, .0235, 0)], 3)
    beam(ear, .0044, .0135, green, smooth=70)
    for y, lean in ((.0800, -.14), (.0238, .24)):
        blob(.0030, .0062, .0088, green, at(.0502, y, 0, rz=lean), n=12)
    # Chips, where the enamel jumped off: a rusty edge with bare iron inside. Each follows the surface it sits on.
    def chip(skin, a, b, wide, high, seed):
        dice = random.Random(seed)
        ragged = [dice.uniform(.62, 1.10) for _ in range(9)]
        out = (Vector(skin(a, b, .01)) - Vector(skin(a, b, 0))).normalized()
        for mat, size, lift in ((rust, 1, .00025), (iron, .68, .00045)):
            def patch(u, t, size=size, lift=lift):
                k = size * ragged[round(u * 9) % 9] * (.03 + .97 * t)
                return skin(a + wide * k * math.cos(u * 2 * PI), b + high * k * math.sin(u * 2 * PI), lift)
            sheet(9, 2, patch, mat, smooth=180, face=out)

    def on_rim(a, b, lift):
        r = .0500 + (.0036 + lift) * math.cos(b)
        return r * math.cos(a), .0935 + (.0036 + lift) * math.sin(b), r * math.sin(a)

    def on_side(a, y, lift):
        # Below 14 mm the wall rounds in to the foot.
        r = worn(.0496 if y > .014 else .0425 + .0070 * math.sqrt(max(0, 1 - (1 - y / .014) ** 2)), y, a)[0] + lift
        return r * math.cos(a), y - lift * .5, r * math.sin(a)
    chip(on_rim, 1.20, .75, .090, 1.15, 3)
    chip(on_rim, 1.42, .55, .040, .70, 5)
    chip(on_rim, 3.75, 1.10, .070, 1.05, 8)
    chip(on_rim, 5.20, 1.70, .055, .90, 13)
    chip(on_side, 1.92, .0075, .115, .0040, 11)
    chip(on_side, .78, .0580, .042, .0030, 17)
    # The handle counts too, so the middle of the whole mug lies a little beside the middle of the cup.
    # Everything above is in real size. A real mug disappears beside the duck, so it is drawn bigger.
    return finish('mug', 512, pivot=(.016, 0, 0), tris=3200, grow=1.6)
