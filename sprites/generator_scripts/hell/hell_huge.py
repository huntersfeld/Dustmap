"""Huge (3x3 squares, 96x96 frame) hell token: the Abyssal tyrant.
A green-scaled, ram-horned, bat-winged demon with a tan plated belly, a shaggy mane, taloned bird feet
and a belt of skulls. Drawn with shape primitives into a character grid (left half, then mirrored),
so it animates and outlines with the same part animator as the other hell tokens.
"""
from PIL import Image, ImageDraw

DX, DY = 5, 1          # drawing offset: body coordinates are laid out for a 78-wide grid
W, H = 78 + 2 * DX, 69   # grid size; mirror line through the centre
CH = '.GglPpqHhiFfMmWYRtKkBSoe'
code = {c: i for i, c in enumerate(CH)}


def build():
    im = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(im)
    o = lambda pts: [(x + DX, y + DY) for x, y in pts]
    P = lambda pts, c: d.polygon(o(pts), fill=code[c])
    E = lambda box, c: d.ellipse([box[0] + DX, box[1] + DY, box[2] + DX, box[3] + DY], fill=code[c])
    L = lambda pts, c, w=1: d.line(o(pts), fill=code[c], width=w)
    px = lambda x, y, c: im.putpixel((x + DX, y + DY), code[c])

    # ---- wing (behind): shoulder -> wrist -> four finger bones, deeply scalloped membrane
    sh, wr = (28, 24), (12, 7)
    tips = [(-5, 2), (-5, 24), (0, 40), (11, 47)]
    P([sh, wr, tips[0], (-1, 12), tips[1], (2, 30), tips[2], (9, 39), tips[3], (19, 41), (26, 36)], 'M')
    P([wr, tips[1], (2, 30), tips[2], (9, 39), tips[3], (19, 41), (24, 32)], 'm')
    P([wr, tips[1], (1, 26), (7, 20)], 'M')
    L([sh, wr], 'W', 3)
    for t in tips:
        L([wr, t], 'W', 1)
    L([wr, (10, 3), (9, 0)], 'W', 1)          # thumb claw
    px(9, -1, 'K'); px(-5, 1, 'K'); px(-4, 1, 'K')
    for t in tips[1:]:
        px(t[0], t[1] + 1, 'W')

    # ---- legs: shaggy thighs set apart, backward-bent shins, scaly tarsi, big splayed talons
    P([(26, 44), (37, 44), (36, 50), (34, 55), (28, 55), (25, 49)], 'G')
    P([(25, 46), (28, 54), (26, 54), (24, 49)], 'F')                       # fur on the outer thigh
    for x, y in [(24, 51), (25, 53), (27, 56), (23, 48)]:
        px(x, y, 'F')
    for x, y in [(25, 48), (26, 51)]:
        px(x, y, 'f')
    P([(27, 54), (34, 54), (32, 60), (27, 60)], 'G')                       # shin to the hock
    L([(27, 55), (27, 59)], 'g')
    P([(27, 59), (31, 59), (31, 64), (27, 64)], 'g')                       # tarsus
    for y in (60, 62):
        L([(27, y), (31, y)], 'G')
    for x0, x1 in [(28, 21), (29, 27), (30, 35)]:                         # three splayed toes
        L([(x0, 64), (x1, 66)], 'g', 2)
    for x, y in [(19, 66), (20, 66), (20, 67), (26, 67), (27, 67), (35, 67), (36, 67), (37, 66)]:
        px(x, y, 'K')
    for x, y in [(29, 46), (32, 48), (30, 51), (34, 46), (33, 51), (30, 56)]:
        px(x, y, 'g')

    # ---- hip fur and skull belt
    P([(27, 40), (39, 40), (39, 47), (36, 49), (34, 46), (31, 49), (29, 46), (26, 48)], 'F')
    for x, y in [(28, 43), (31, 44), (34, 43), (36, 45), (30, 47)]:
        px(x, y, 'f')
    L([(27, 40), (39, 41)], 'B', 2)

    # ---- torso: broad chest tapering to the waist, plated belly
    P([(20, 22), (39, 20), (39, 41), (29, 41), (27, 34), (22, 28)], 'G')
    P([(22, 27), (27, 34), (29, 41), (25, 40), (21, 32)], 'g')
    P([(30, 24), (39, 23), (39, 40), (31, 40), (29, 32)], 'P')
    for y in (27, 31, 35, 38):
        L([(30, y), (39, y)], 'p')
    L([(38, 24), (38, 40)], 'p')
    for y in (24, 28, 32, 36):
        L([(32, y), (36, y)], 'q')
    L([(30, 24), (29, 32), (31, 40)], 'p')

    # ---- mane / shoulder fur, shaggy and spilling over the shoulders
    P([(18, 21), (25, 16), (33, 17), (35, 22), (28, 25), (22, 28), (17, 26)], 'F')
    for x, y in [(20, 22), (23, 19), (27, 21), (30, 19), (19, 25), (31, 23), (25, 24)]:
        px(x, y, 'f')
    for x, y in [(17, 27), (19, 28), (21, 29), (16, 25)]:
        px(x, y, 'F')

    # ---- arm: thick upper arm, forearm, clawed hand hanging at the side
    P([(16, 24), (23, 24), (23, 33), (21, 36), (15, 35), (14, 28)], 'G')
    P([(14, 28), (16, 35), (15, 35)], 'g')
    P([(14, 35), (21, 35), (21, 44), (16, 44), (13, 40)], 'G')
    L([(14, 36), (14, 43)], 'g')
    L([(17, 34), (21, 34)], 'g')
    for x, y in [(19, 27), (17, 30), (18, 39), (20, 41), (16, 38)]:
        px(x, y, 'l')
    for x, y in [(13, 37), (13, 39), (22, 26)]:
        px(x, y, 'g')
    E((13, 43, 21, 48), 'G')
    L([(14, 47), (14, 48)], 'g'); L([(16, 48), (16, 49)], 'g'); L([(18, 48), (18, 49)], 'g'); L([(20, 47), (20, 48)], 'g')
    for x, y in [(14, 49), (16, 50), (18, 50), (20, 49), (13, 49), (15, 51), (17, 51)]:
        px(x, y, 'K')
    L([(26, 22), (31, 22)], 'F'); px(27, 23, 'F'); px(29, 23, 'F'); px(28, 22, 'f')
    for x, y in [(24, 24), (26, 26), (27, 29)]:
        px(x, y, 'l')

    # ---- horns: thick, ridged, sweeping out then up, tips curling forward
    hp = [(35, 14), (31, 12), (28, 9), (27, 5), (27, 2), (28, 0), (30, -1)]
    for i in range(len(hp) - 1):
        L([hp[i], hp[i + 1]], 'H', 4 if i < 2 else 3 if i < 4 else 2)
    for x, y in [(34, 14), (32, 12), (30, 10), (28, 8), (27, 6), (26, 4), (26, 2)]:
        L([(x - 2, y + (1 if y > 9 else 0)), (x + 1, y - (1 if y > 9 else 0))], 'h')
    px(30, -1, 'i'); px(31, -1, 'i'); px(29, -1, 'i')

    # ---- head: sunk between the shoulders, heavy brow, glowing eyes, fanged snout
    P([(33, 13), (39, 12), (39, 26), (37, 26), (33, 22), (32, 16)], 'G')
    L([(33, 15), (39, 14)], 'g', 2)
    L([(34, 17), (35, 17)], 'Y'); px(36, 17, 'g')
    px(33, 18, 'F'); px(32, 19, 'F'); px(32, 21, 'F'); px(33, 23, 'F')       # cheek tufts
    P([(35, 20), (39, 20), (39, 25), (37, 25)], 'R')                         # open maw
    px(36, 20, 't'); px(38, 20, 't'); px(37, 21, 't')
    px(38, 24, 't'); px(37, 24, 't')
    L([(39, 16), (39, 18)], 'g')
    px(34, 12, 'F'); px(36, 11, 'F'); px(38, 12, 'F')
    px(37, 18, 'g')

    g = [[CH[im.getpixel((x, y))] for x in range(W)] for y in range(H)]
    half = W // 2
    for y in range(H):
        for x in range(half):
            g[y][W - 1 - x] = g[y][x]
    # ---- asymmetric: skulls hanging off the belt
    skull = [".SSS.", "SoSoS", "SSSSS", ".S.S."]
    for sx, sy in [(27, 41), (34, 42), (45, 41), (52, 41), (40, 44)]:
        for j, r in enumerate(skull):
            for i, ch in enumerate(r):
                if ch != '.':
                    g[sy + j + DY][sx + i + DX] = ch
    return [''.join(r) for r in g]


NAME = 'Abyssal tyrant'
GRID = build()
CMAP = dict(G=(82, 120, 52), g=(50, 80, 36), l=(122, 158, 76), P=(198, 166, 112), p=(124, 94, 58), q=(224, 198, 142),
            H=(170, 138, 100), h=(96, 72, 54), i=(230, 216, 184), F=(60, 42, 32), f=(98, 70, 48),
            M=(204, 90, 58), m=(150, 56, 42), W=(80, 42, 34), Y=(255, 196, 72), R=(112, 20, 24), t=(246, 240, 228),
            K=(236, 222, 192), k=(170, 150, 120), B=(92, 58, 36), S=(232, 222, 196), o=(44, 30, 28), e=(255, 160, 60))
VARIANTS = [dict(G=(150, 44, 36), g=(100, 26, 24), l=(196, 80, 60), M=(110, 40, 40), m=(76, 26, 28), W=(46, 22, 22)),
            dict(G=(70, 66, 72), g=(44, 40, 46), l=(104, 100, 106), P=(150, 130, 110), p=(96, 80, 66), q=(176, 158, 136),
                 M=(90, 50, 96), m=(60, 32, 66), W=(36, 26, 40), Y=(130, 240, 120))]

if __name__ == '__main__':
    print('\n'.join(GRID))
