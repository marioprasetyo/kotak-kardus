from kit import *

VIEW = dict(aim=(0, .125, .02), eye=(.32, .32, .72), lens=58)


def duck():
    """A squeaky bath duck, a little faded on top. It looks toward +Z."""
    yellow = paint(0xffc53a, finish=.72)
    blob(.094, .072, .112, yellow, at(0, .072, -.004), shape=lambda q: (q.x * (1 - .10 * q.y), max(q.y, -.93), q.z))
    blob(.079, .076, .076, yellow, at(0, .172, .052))
    blob(.050, .040, .050, yellow, at(0, .118, .040), n=16)
    # Perky tail.
    tube(curve([(0, .076, -.070), (0, .098, -.104), (0, .128, -.128), (0, .140, -.134)], 4), lambda t: .040 * (1 - t) ** .7 + .006, yellow, n=12)
    # A tuft that no comb could fix.
    tube(curve([(0, .238, .046), (0, .262, .040), (.004, .272, .054)], 4), lambda t: .013 * (1 - t) + .004, yellow, n=10)
    tube(curve([(.004, .238, .040), (.012, .254, .026), (.016, .258, .022)], 4), lambda t: .010 * (1 - t) + .004, yellow, n=10)
    fuse(6, yellow, voxel=.0050, tris=2400, soften=6)
    wing = paint(0xf5b02c, finish=.6)
    for k in (-1, 1):
        w = at(k * .0880, .084, -.012, ry=k * .10, rz=-k * .16)
        blob(.017, .036, .058, wing, w, n=18, shape=lambda q: (q.x, q.y * (1 - .28 * q.z) + .22 * max(0, -q.z) ** 2, q.z))
        # Three pressed feathers along the back edge.
        for i in range(3):
            blob(.010, .012, .024, wing, w @ at(k * .004, .010 - .018 * i, -.045 + .008 * i, rx=.35 - .25 * i), n=10)
        blob(.0098, .0125, .0065, paint(0x43292d, 'glaze'), at(k * .038, .186, .1195, ry=k * .52), n=14)
        blob(.0030, .0034, .0018, paint(0xffffff, 'glaze'), at(k * .038 - .003, .1908, .1258, ry=k * .4), n=8)
        blob(.0145, .0095, .0035, paint(0xff9d6c, finish=.3), at(k * .0575, .160, .1035, ry=k * .86), n=12)
    beak = paint(0xf58232, finish=.6)
    blob(.036, .0125, .034, beak, at(0, .1625, .1300, rx=-.10), n=20, shape=lambda q: (q.x * (1 - .22 * max(0, q.z)), q.y * (1 + .3 * q.y), q.z))
    blob(.029, .0085, .026, paint(0xdb6426, finish=.5), at(0, .1495, .1250, rx=.16), n=16)
    for k in (-1, 1):
        blob(.0020, .0014, .0030, paint(0xb9501c), at(k * .008, .1748, .138), n=6)
    return finish('duck', 512, tris=4500)
