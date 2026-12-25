from kit import *

RED, DARK, BRASS, THREAD = 0xc23a30, 0x74402f, 0xe2a34a, 0xf2c79a
VIEW = dict(aim=(0, .19, 0), eye=(.36, .48, 1.20), lens=62)


def satchel():
    """A leather school bag, handed down once already. The buckles face +Z."""
    red, deep, brown, brass = paint(RED, 'leather'), paint(0x9d2c27, 'leather'), paint(DARK, 'leather'), paint(BRASS, 'metal')
    thread = paint(THREAD, 'cloth')
    # Body: a soft box, fuller at the bottom where the books sit.
    def body(a, t):
        phi = (.012 + .976 * t - .5) * PI
        k = math.cos(phi) ** .20
        y = .148 + .148 * power(math.sin(phi), .55)
        full = 1 + .10 * math.sin(min(1, (1 - y / .296) * 1.1) * PI * .72)
        return .176 * power(math.cos(a), .20) * k * (1 - .02 * y / .296), y, .061 * power(math.sin(a), .26) * k * full
    bag(52, 16, body, red, smooth=60)
    # Flap: over the top and down the front, with a gently curved edge.
    def flap(u, t, out=0):
        q = 2 * u - 1
        reach = .138 + .016 * math.cos(q * PI * .5) ** .8
        s = t * (.112 + .030 + reach)
        if s < .112:
            y, z = .2985, -.056 + s
        elif s < .142:
            b = (s - .112) / .030 * PI / 2
            y, z = .2985 - .0190 * (1 - math.cos(b)), .056 + .0190 * math.sin(b)
        else:
            y, z = .2795 - (s - .142), .0750 - .004 * math.sin((s - .142) / reach * PI)
        soft = .0016 * noise.noise(Vector((q * 5, y * 16, 2)))
        edge = power(max(0, 1 - abs(q) ** 14), .5)
        return q * .1815, y + out * (1 if s < .127 else 0) + soft, z + (out if s >= .127 else 0) + soft - .004 * (1 - edge)
    sheet(26, 26, flap, red, thick=.0055, smooth=50, cloth=(.36, .30))
    # Sewn line just inside the flap's edge: small separate stitches.
    def stitch(p, q, r=.0011):
        tube([p, q], r, thread, n=4)
    edge = [flap(.045, .50 + .455 * i / 12, .0036) for i in range(13)] + [flap(.045 + .91 * i / 34, .958, .0036) for i in range(1, 34)] + [flap(.955, .955 - .455 * i / 12, .0036) for i in range(13)]
    for a, b in zip(edge, edge[1:]):
        a, b = Vector(a), Vector(b)
        stitch(a.lerp(b, .16), a.lerp(b, .78))
    # Pocket under the flap.
    block(.270, .092, .020, red, at(0, .066, .0660), r=.009, seg=3)
    for a, b in zip(range(22), range(1, 23)):
        stitch((-.124 + .248 * (a + .15) / 22, .1040, .0766), (-.124 + .248 * (a + .78) / 22, .1040, .0766))
    # Straps and buckles.
    for x in (-.098, .098):
        def strap(u, t):
            y = .236 - .172 * t
            z = .0800 + .0045 * math.sin(t * PI)
            tip = max(0, t - .90) / .10
            return x + (u - .5) * .0310 * (1 - .75 * tip ** 2), y, z
        sheet(4, 14, strap, brown, thick=.0050, smooth=50, cloth=(.031, .17))
        for s in (-1, 1):
            for i in range(9):
                y = .226 - i * .0165
                if .108 < y < .150:
                    continue
                stitch((x + s * .0110, y, .0846), (x + s * .0110, y - .0095, .0850), .0009)
        for i in range(3):
            blob(.0018, .0018, .0010, paint(0x3d2320), at(x, .096 - i * .0125, .0862), n=6)
        # Buckle: a rounded frame, a pin and a keeper loop.
        cy = .1300
        frame = [(x - .0215, cy - .0150), (x + .0215, cy - .0150), (x + .0215, cy + .0150), (x - .0215, cy + .0150)]
        path = []
        for i in range(4):
            a, b = Vector((*frame[i], .0880)), Vector((*frame[(i + 1) % 4], .0880))
            path += [a.lerp(b, .14), a.lerp(b, .5), a.lerp(b, .86)]
        tube(path, .0036, brass, n=6, closed=True)
        tube([(x, cy + .0150, .0890), (x, cy, .0912), (x, cy - .0165, .0905)], .0024, brass, n=6)
        block(.0370, .0085, .0100, brown, at(x, .1020, .0830), r=.003, seg=1)
    # Handle, worn smooth, on two brass plates.
    arch = curve([(-.056, .298, -.006), (-.054, .330, -.006), (-.034, .358, -.006), (0, .366, -.006), (.034, .358, -.006), (.054, .330, -.006), (.056, .298, -.006)], 4)
    tube(arch, lambda t: .0088 + .0042 * math.sin(PI * t) ** 2, brown, n=12)
    for x in (-.056, .056):
        lathe([(0, .2985), (.0165, .2985), (.0165, .3025), (.0110, .3050), (0, .3050)], brass, at(x, 0, -.006), n=16)
    # Paper name tag on a string.
    tag = at(.1540, .172, .0870, rz=-.16)
    tube(curve([(.054, .306, .006), (.090, .286, .074), (.130, .244, .0850), (.1490, .200, .0880)], 4), .0013, thread, n=4)
    block(.0360, .0500, .0016, paint(0xfbeccb, 'paper'), tag, r=.004, seg=1)
    for i, w in enumerate((.022, .017, .020)):
        block(w, .0016, .0006, paint(0x86604f), tag @ at(0, .004 - i * .0095, .0010), r=.0002, seg=1)
    loop(.0036, .0010, brass, tag @ at(0, .0190, .0010, rx=PI / 2), n=10, m=4)
    return finish('satchel', 1024, pivot=(0, 0, .012), tris=7000)
