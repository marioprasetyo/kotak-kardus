from kit import *

FUR, PINK, INK, RED, CREAM = 0xfff0dc, 0xffb3a6, 0x43292d, 0xdc4c40, 0xfff3dc
VIEW = dict(aim=(0, .24, 0), eye=(.25, .45, 1.15), lens=60)
FLAT = lambda z: Matrix.Diagonal((1, 1, z, 1))


def toys():
    """Bunny: a stuffed toy that has been hugged for years, sitting on its own point on the floor."""
    fur = paint(FUR, 'plush')
    head = at(0, .272, .012, rz=-.12)
    n = 0
    def part(*a, **k):
        nonlocal n
        n += 1
        blob(*a, **k)
    part(.107, .128, .094, fur, at(0, .130, 0), shape=lambda q: (q.x * (1 - .16 * q.y), q.y, q.z * (1 - .10 * q.y)))
    part(.130, .113, .105, fur, head, shape=lambda q: (q.x * (1 - .10 * q.y), q.y, q.z))
    for k in (-1, 1):
        part(.060, .052, .082, fur, at(.086 * k, .050, .066, ry=k * .32), n=16)
        part(.040, .082, .038, fur, at(.096 * k, .146, .046, rx=-.35, rz=k * .52), n=16)
        part(.034, .026, .024, fur, head @ at(.020 * k, -.028, .092), n=14)
    part(.030, .030, .028, fur, at(0, .062, -.100), n=12)
    # One ear stands, the other gave up long ago.
    up = curve([(-.050, .070, 0), (-.066, .120, -.004), (-.086, .175, -.012), (-.096, .226, -.022)], 4)
    over = curve([(.050, .070, 0), (.078, .118, .002), (.114, .146, .010), (.150, .134, .022), (.170, .092, .032)], 4)
    fat = lambda t: .024 + .017 * math.sin(PI * min(1, t * .92 + .06)) - .012 * max(0, t - .8) * 5
    for path in (up, over):
        tube([Vector((p.x, p.y, p.z / .55)) for p in path], fat, fur, head @ FLAT(.55), n=12)
        n += 1
    fuse(n, fur, voxel=.0055, tris=4200, soften=6)

    pink = paint(PINK, 'cloth')
    for path in (up, over):
        inner = path[2:-1]
        tube([Vector((p.x, p.y, p.z / .30)) for p in inner], lambda t: .003 + .0205 * math.sin(PI * (t * .94 + .03)) ** .8, pink,
             head @ Matrix.Translation((0, 0, .0185)) @ FLAT(.30), n=12)
    ink = paint(INK, 'glaze')
    for k in (-1, 1):
        blob(.0125, .0155, .008, ink, head @ at(.050 * k, .008, .0975, ry=k * .42), n=16)
        blob(.0038, .0042, .002, paint(0xffffff, 'glaze'), head @ at(.050 * k - .004, .0135, .1050, ry=k * .3), n=8)
        blob(.021, .013, .004, pink, head @ at(.082 * k, -.022, .0800, ry=k * .72), n=14)
        # Soles of the feet, with three sewn toes.
        f = at(.086 * k, .050, .066, ry=k * .32)
        blob(.030, .024, .004, pink, f @ at(0, -.004, .0800), n=14)
        for j in (-1, 0, 1):
            blob(.0075, .0075, .003, pink, f @ at(j * .021, .029 - abs(j) * .006, .0735, rx=-.35), n=8)
        # Mouth: two stitched curves.
        tube([head @ Vector((k * (.001 + .017 * t), -.026 - .010 * math.sin(PI * t * .8), .1190 - .006 * t)) for t in (0, .25, .5, .75, 1)], .0017, paint(0x9c5a50, 'cloth'), n=4)
    # Ibu's letter says she sewed this ear back on, so her stitches show.
    for i in range(4):
        q = head @ Vector((.036 + .012 * i, .0905 - .0035 * i, .0300 - .0012 * i))
        tube([q + Vector((-.0035, -.0060, 0)), q + Vector((0, 0, .0022)), q + Vector((.0035, .0060, 0))], .0016, paint(0xc4473d, 'cloth'), n=4)
    blob(.0125, .0085, .007, paint(0xb5605a, 'cloth'), head @ at(0, -.014, .1165), n=12)
    # Seam down the tummy.
    for i in range(5):
        y = .070 + i * .020
        z = .094 * math.sqrt(max(0, 1 - ((y - .130) / .128) ** 2)) + .002
        tube([(-.006, y - .002, z), (0, y, z + .0015), (.006, y + .002, z)], .0014, paint(0xc98f76, 'cloth'), n=4)
    # Bow.
    red = paint(RED, 'print', CREAM, finish=-.55)
    for k in (-1, 1):
        blob(.041, .029, .018, red, at(k * .040, .186, .096, ry=k * .35, rz=k * .22), n=16,
             shape=lambda q, k=k: (q.x, q.y * (.45 + .55 * min(1, abs(q.x + k) * .75)), q.z * (.5 + .5 * min(1, abs(q.x + k) * .75))))
        sheet(3, 5, lambda u, t, k=k: (k * (.008 + .026 * t) + (u - .5) * (.014 + .016 * t), .180 - .052 * t, .107 + .010 * math.sin(t * 3) - .012 * t), red, cloth=(.03, .06), face=(0, 0, 1))
    blob(.0145, .0155, .0125, paint(RED, 'cloth'), at(0, .186, .110), n=12)
    return finish('bunny', 512)
