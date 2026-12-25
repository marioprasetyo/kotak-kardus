from kit import *

SAGE, MINT, CREAM, GOLD = 0x77bd9d, 0xa2d6bf, 0xfff1d8, 0xe2a34a
VIEW = dict(aim=(0, .24, 0), eye=(.35, .42, 1.1), lens=52)
AXLE = .274


def fan():
    sage, mint, cream = paint(SAGE, 'glaze'), paint(MINT, 'glaze'), paint(CREAM, 'metal')
    base = curve([(.146, 0), (.149, .008), (.146, .018), (.118, .030), (.070, .040), (.044, .052), (.034, .070)], 2)
    lathe([(0, 0)] + [tuple(p) for p in base], sage, n=30)
    lathe([(.034, .066), (.024, .078), (.0215, .120), (.0215, .200), (.028, .212), (.030, .228)], mint, n=16)
    lathe([(.0345, .066), (.0370, .070), (.0345, .075)], paint(GOLD, 'metal'), n=16)
    # Three piano-key switches; one is always pressed.
    for i, x in enumerate((-.030, 0, .030)):
        block(.022, .011 if i != 1 else .006, .020, paint((CREAM, 0xe9705f, CREAM)[i], 'glaze'), at(x, .037, .098, rx=.28), r=.003, seg=2)
    motor = at(0, AXLE, 0, rx=PI / 2)
    lathe([(0, -.150), (.030, -.148), (.052, -.136), (.064, -.112), (.068, -.060), (.064, -.030), (.050, -.022), (0, -.022)], sage, motor, n=24)
    lathe([(.0675, -.082), (.0705, -.078), (.0705, -.070), (.0675, -.066)], cream, motor, n=24)
    # Wire guard: two shallow domes meeting at a rim.
    ring = lambda r, z, t, mat, n=36: loop(r, t, mat, at(0, AXLE, z, rx=PI / 2), n=n, m=5)
    ring(.190, .016, .0056, sage)
    for r, z in ((.146, .0455), (.098, .0600), (.052, .0675)):
        ring(r, z, .0026, cream, 30)
    ring(.130, -.018, .0024, cream, 28)
    for i in range(20):
        a = i / 20 * 2 * PI
        for front in (1, 0):
            if not front and i % 2:
                continue
            path = []
            for j in range(5):
                q = j / 4
                r = .034 + (.189 - .034) * q
                z = .016 + (.054 if front else -.040) * math.sqrt(max(0, 1 - q ** 2.2))
                # A slight swirl, as on old Indonesian desk fans.
                b = a + .30 * (1 - q) * front
                path.append((r * math.sin(b), AXLE + r * math.cos(b), z))
            tube(path, .0021, cream, n=4)
    lathe([(0, .080), (.020, .079), (.034, .074), (.037, .067), (.034, .062)], sage, motor, n=20)
    blob(.011, .011, .003, paint(GOLD, 'metal'), at(0, AXLE, .0800), n=12)
    finish('fan', 1024)

    blade = paint(MINT, 'glaze')
    for i in range(4):
        def petal(u, t):
            wide = (.018 + .056 * math.sin(PI * min(1, t * .80 + .06)) ** .8)
            r = .020 + .138 * t
            x = (u - .5) * 2 * wide + .020 * t
            return x, r * (1 - .10 * (2 * u - 1) ** 2 * t), .012 * (u - .5) * 2 * (1.2 - .5 * t)
        sheet(6, 7, petal, blade, at(0, AXLE, .012, rz=i * PI / 2), thick=.0022, smooth=60)
    lathe([(0, .030), (.018, .028), (.025, .020), (.025, -.004), (0, -.004)], sage, motor, n=16)
    return finish('fanBlades', 512, pivot=(0, AXLE, 0))
