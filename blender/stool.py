from kit import *

WOOD, HONEY, SAGE, CREAM = 0xd99a69, 0xe9b585, 0x93c0a8, 0xfff0d6


def stool():
    wood = paint(WOOD, 'wood')
    # Seat board with a soft rounded rim.
    lathe([(0, .392), (.196, .392), (.214, .396), (.226, .408), (.229, .420), (.224, .433), (.208, .440), (0, .440)], wood, n=28, grain='x')

    # A cushion you could sink into: puffed, tied down in the middle, with gathers running out from the button.
    def puff(r, y, a):
        q = r / .226
        pull = math.exp(-(q / .20) ** 2)
        folds = math.sin(a * 9 + 1.3 * math.sin(a * 2)) * .5 + math.sin(a * 14 + 2) * .3
        top = max(0, (y - .452) / .062)
        return r * (1 + .012 * math.sin(a * 5 + 1) * top), y - .034 * pull * top + .0098 * folds * top * math.exp(-((q - .36) / .26) ** 2)
    ring = curve([(.004, .516), (.05, .521), (.11, .522), (.165, .516), (.207, .500), (.229, .474), (.222, .452), (.200, .442)], 2)
    lathe([(0, .516)] + [tuple(p) for p in ring] + [(0, .440)], paint(SAGE, 'cloth'), n=44, wobble=puff, grain='x', smooth=80)
    loop(.2285, .0062, paint(CREAM, 'cloth'), at(0, .472, 0), n=44, m=5)
    blob(.017, .008, .017, paint(CREAM, 'cloth'), at(0, .4985, 0), n=12)

    # Turned legs, splayed, with rungs low enough to rest a foot on.
    leg = curve([(.019, 0), (.021, .02), (.0235, .09), (.026, .15), (.0215, .172), (.029, .186), (.029, .200), (.0215, .214), (.027, .27), (.025, .36), (.021, .40)], 2)
    feet, heads = [], []
    for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        a, b = Vector((sx * .162, 0, sz * .150)), Vector((sx * .124, .40, sz * .115))
        feet.append(a); heads.append(b)
        k = (b - a).length / .40
        lathe([(r, y * k) for r, y in leg], paint(HONEY if sx * sz > 0 else WOOD, 'wood'), between(a, b), n=12)
    for i, h in ((0, .40), (1, .53), (2, .40), (3, .53)):
        j = (i + 1) % 4
        a, b = feet[i].lerp(heads[i], h), feet[j].lerp(heads[j], h)
        tube([a.lerp(b, t / 4) for t in range(5)], lambda t: .0095 + .0045 * math.sin(PI * t), wood, n=8)
    return finish('stool', 512)
