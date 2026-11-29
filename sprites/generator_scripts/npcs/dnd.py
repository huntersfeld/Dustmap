"""D&D species x class token mockups (static, no animation yet).

Same method and palette as townsfolk.py / enemies.py: every token is a character grid, one character
= one pixel, rendered by palette.render() which adds the 1 px dark outline. Instead of 117 hand-drawn
grids, a token is composed in layers on a shared skeleton:

  1. species body  (medium / small / dwarf build: torso, arms, legs, hands, feet, tail)
  2. species head  (hair, ears, horns, tusks, snout, beard)
  3. class outfit  (colour map for the clothing letters + structural overlays: robe, cape, tabard, fur)
  4. class headgear(hood, helm, wizard hat, feathered cap, circlet ...) stamped on the head
  5. species features that poke through headgear (elf ears, tiefling horns)
  6. class items   (weapons, shields, focus, instrument) gripped at the hand anchors

Letters used in the grids (colours come from the species skin/hair + the class outfit):
  R r hair      S s skin       E eye      N hands        M beard (hair colour)
  X x species feature (horns, scales accents)          U tusks / teeth
  T t torso     A a sleeves    B belt  Y buckle/gold   P p legs     K boots
  H h L headgear (main, dark, light)   G g steel        O o wood     W w cloth/white
  Q q V v class accents                F f fur / feather   I magic (drawn bright)
"""
from palette import render, C

# extra colours (everything else comes from palette.C)
C.update(
    scale_red=(186, 66, 50), scale_redd=(134, 42, 36),
    scale_blue=(70, 112, 178), scale_blued=(46, 78, 132),
    scale_green=(84, 140, 82), scale_greend=(56, 100, 58),
    scale_gold=(222, 178, 70), scale_goldd=(170, 128, 44),
    scale_silver=(190, 196, 204), scale_silverd=(140, 146, 158),
    scale_bronze=(176, 116, 58), scale_bronzed=(128, 80, 40),
    scale_copper=(196, 104, 66), scale_copperd=(146, 70, 44),
    scale_brass=(204, 164, 92), scale_brassd=(156, 120, 62),
    scale_black=(70, 66, 74), scale_blackd=(44, 40, 48),
    scale_white=(226, 230, 234), scale_whited=(178, 184, 194),
    orc=(132, 152, 104), orcd=(98, 116, 76), orc2=(118, 132, 120), orc2d=(86, 98, 88),
    orc3=(150, 140, 96), orc3d=(112, 104, 70),
    tief=(196, 76, 70), tiefd=(146, 50, 50), tief2=(150, 84, 150), tief2d=(108, 58, 112),
    tief3=(110, 120, 190), tief3d=(78, 86, 146), tief4=(214, 120, 106), tief4d=(168, 84, 76),
    horn=(70, 52, 50), hornd=(44, 32, 32), hornl=(110, 84, 76),
    hairwht=(236, 234, 226), hairsil=(200, 206, 214), hairpink=(222, 120, 160), hairteal=(80, 160, 156),
    hairblue=(96, 120, 196), hairplat=(240, 226, 178),
    eyegold=(250, 210, 90), eyeglow=(140, 240, 120),
    steel=(196, 200, 206), steeld=(132, 136, 146), steell=(236, 238, 242),
    plate=(176, 182, 192), plated=(120, 126, 138),
    fur=(150, 112, 76), furd=(110, 80, 54), furl=(196, 166, 126),
    leaf=(104, 156, 72), leafd=(70, 112, 50), moss=(132, 140, 70),
    robeblu=(62, 86, 170), robeblud=(42, 58, 124), robepur=(92, 56, 120), robepurd=(62, 36, 86),
    crimson=(170, 40, 56), crimsond=(118, 26, 40), saffron=(232, 146, 52), saffrond=(184, 104, 36),
    forest=(70, 104, 60), forestd=(48, 74, 42), dkleath=(64, 56, 60), dkleathd=(42, 36, 40),
    teal=(54, 130, 140), teald=(36, 92, 102),
    glowblu=(150, 220, 255), glowgrn=(150, 255, 140), glowmag=(255, 130, 220), glowgold=(255, 232, 140),
    glass=(170, 220, 240), apron=(140, 96, 62), aprond=(104, 68, 44),
)

W0, H0 = 30, 32          # working canvas; to_frame() later fits the result into 32x32
OX, OY = 4, 8            # where a body template's (0, 0) lands on the canvas

# ------------------------------------------------------------------ body builds
# Each build: grid (body only, head area left blank) + anchors. Head block is 8 wide at cols hx..hx+7,
# hair top at row 0. Hands are 'N'; rh/lh = the column just outside each hand on the grip row.
BUILDS = {
    'medium': dict(grid=[
        "......................",   # 0  head rows 0-5 come from the species head stamp
        "......................",
        "......................",
        "......................",
        "......................",
        "......................",
        "......AATTTTTTAA......",   # 6 shoulders
        ".....AAATTTTTTAAA.....",
        ".....AA.TtTTtT.AA.....",
        ".....AA.TTTTTT.AA.....",
        ".....NN.BBBYBB.NN.....",   # 10 hands / belt
        ".....NN.PPPPPP.NN.....",
        "........PPPPPP........",
        "........PPpPPP........",
        "........PP..PP........",
        "........PP..PP........",
        ".......KKK..KKK.......",   # 16 feet
    ], hx=7, sh=6, belt=10, hand=10, rh=17, lh=4, feet=16, legs=(8, 13), arms=(5, 16)),
    'small': dict(grid=[
        "......................",
        "......................",
        "......................",
        "......................",
        "......................",
        "......................",
        "......AATTTTTTAA......",   # 6
        ".....AA.TTTTTT.AA.....",
        ".....NN.BBBYBB.NN.....",   # 8
        "........PPPPPP........",
        "........PP..PP........",
        ".......KKK..KKK.......",   # 11
    ], hx=7, sh=6, belt=8, hand=8, rh=17, lh=4, feet=11, legs=(8, 13), arms=(5, 16)),
    'dwarf': dict(grid=[
        "......................",
        "......................",
        "......................",
        "......................",
        "......................",
        "......................",
        ".....AATTTTTTTTAA.....",   # 6 broad shoulders
        "....AAATTTTTTTTAAA....",
        "....AA.TTTTTTTT.AA....",
        "....AA.TTTTTTTT.AA....",
        "....NN.BBBBYBBB.NN....",   # 10
        "....NN.PPPPPPPP.NN....",
        ".......PPP..PPP.......",
        "......KKKK..KKKK......",   # 13
    ], hx=7, sh=6, belt=10, hand=10, rh=18, lh=3, feet=13, legs=(7, 14), arms=(4, 17)),
}

# ------------------------------------------------------------------ species heads
# Stamps are placed with their column 0 at hx-2 (12 wide) and their row 0 at the given y.
# '.' leaves what is there, '_' erases.
HEADS = {
    'human': (0, [
        "....RRRRRR..",
        "...RRRRRRRR.",
        "...RSSSSSSR.",
        "...RSESSESR.",
        "...RSSSSSSR.",
        "....SSssSS..",
    ]),
    'elf': (0, [
        "....RRRRRR..",
        "...RRRRRRRR.",
        "S..RSSSSSSR..S",
        ".SSRSESSESRSS",
        "...RSSSSSSR.",
        "...RSSssSSR.",
        "...R......R.",
        "...R......R.",
    ]),
    'halfelf': (0, [
        "....RRRRRR..",
        "...RRRRRRRR.",
        "...RSSSSSSR.",
        "..SRSESSESRS",
        "...RSSSSSSR.",
        "....SSssSS..",
    ]),
    'halforc': (0, [
        "....RRRRRR..",
        "...RRRRRRRR.",
        "...RssssssR.",
        "..sRSESSESRs",
        "...RSUSSUSR.",
        "....SSssSS..",
    ]),
    'tiefling': (0, [
        "....RRRRRR..",
        "...RRRRRRRR.",
        "...RSSSSSSR.",
        "...RSESSESR.",
        "...RSSSSSSR.",
        "....SSssSS..",
    ]),
    'dragonborn': (-1, [
        "...X......X.",
        "...xX....Xx.",
        "....XSSSSX..",
        "...SSSSSSSS.",
        "...SEsSSsES.",
        "...SSSSSSSS.",
        "....sSSSSs..",
        ".....SssS...",
    ]),
    'dwarf': (0, [
        "....RRRRRR..",
        "...RRRRRRRR.",
        "...RSSSSSSR.",
        "...RSESSESR.",
        "...RSSXXSSR.",
        "...MMMMMMMM.",
        "..MMMMMMMMMM",
        "...MMMMMMMM.",
        "....MMMMMM..",
        ".....MMMM...",
    ]),
    'gnome': (0, [
        "...R.RRRR.R.",
        "...RRRRRRRR.",
        "..SRSSSSSSRS",
        "...RSESSESR.",
        "...RSSXXSSR.",
        "....SSssSS..",
    ]),
    'halfling': (0, [
        "...R.RR.R...",
        "...RRRRRRRR.",
        "..RRSSSSSSRR",
        "..SRSESSESRS",
        "...RSXSSXSR.",
        "....SSssSS..",
    ]),
}

# species features that go on top of headgear: (y, stamp) like HEADS
OVER = {
    'elf': (2, ["S............S", ".SS........SS"]),
    'halfelf': (3, ["..S........S"]),
    'gnome': (2, ["..S........S"]),
    'tiefling': (-3, [
        "..X........X",
        "..xX......Xx",
        "...xX....Xx.",
    ]),
    'dragonborn': (-1, ["...X......X.", "...xX....Xx."]),
}

# skin / hair / eye tones per species; picked per class so a row reads as varied people
SPECIES = {
    'human': dict(name='Human', build='medium',
                  skins=[('skin', 'skind'), ('skin2', 'skin2d'), ('skin3', 'skin3d'), ('pale', 'paled')],
                  hairs=['hairbr', 'hairblk', 'hairred', 'hairblond', 'hairgry']),
    'elf': dict(name='Elf', build='medium',
                skins=[('pale', 'paled'), ('skin', 'skind'), ('skin2', 'skin2d'), ('skin3', 'skin3d')],
                hairs=['hairplat', 'hairsil', 'hairblk', 'hairred', 'hairblond']),
    'halfelf': dict(name='Half-Elf', build='medium',
                    skins=[('skin2', 'skin2d'), ('skin', 'skind'), ('skin3', 'skin3d'), ('pale', 'paled')],
                    hairs=['hairblk', 'hairbr', 'hairsil', 'hairred', 'hairblond']),
    'halforc': dict(name='Half-Orc', build='medium',
                    skins=[('orc', 'orcd'), ('orc2', 'orc2d'), ('orc3', 'orc3d')],
                    hairs=['hairblk', 'hairbr', 'hairgry', 'hairblk']),
    'tiefling': dict(name='Tiefling', build='medium',
                     skins=[('tief', 'tiefd'), ('tief2', 'tief2d'), ('tief3', 'tief3d'), ('tief4', 'tief4d')],
                     hairs=['hairblk', 'robepur', 'hairblue', 'hairred', 'hairbr'], eye='eyegold'),
    'dragonborn': dict(name='Dragonborn', build='medium',
                       skins=[('scale_red', 'scale_redd'), ('scale_blue', 'scale_blued'), ('scale_green', 'scale_greend'),
                              ('scale_gold', 'scale_goldd'), ('scale_silver', 'scale_silverd'), ('scale_bronze', 'scale_bronzed'),
                              ('scale_copper', 'scale_copperd'), ('scale_brass', 'scale_brassd'), ('scale_black', 'scale_blackd'),
                              ('scale_white', 'scale_whited')],
                       hairs=['horn'], eye='eyegold',
                       # one dragon colour per class, picked so scales never match the outfit
                       by_class={c: ('scale_' + k, 'scale_' + k + 'd') for c, k in dict(
                           barbarian='red', bard='blue', cleric='brass', druid='gold', fighter='copper',
                           monk='green', paladin='bronze', ranger='silver', rogue='white', sorcerer='black',
                           warlock='red', wizard='silver', artificer='green').items()}),
    'dwarf': dict(name='Dwarf', build='dwarf',
                  skins=[('skin', 'skind'), ('skin2', 'skin2d'), ('pale', 'paled'), ('skin3', 'skin3d')],
                  hairs=['hairred', 'hairbr', 'hairblk', 'hairgry', 'hairblond', 'hairwht']),
    'gnome': dict(name='Gnome', build='small',
                  skins=[('skin', 'skind'), ('pale', 'paled'), ('skin2', 'skin2d'), ('skin3', 'skin3d')],
                  hairs=['hairwht', 'hairpink', 'hairteal', 'hairred', 'hairblond']),
    'halfling': dict(name='Halfling', build='small',
                     skins=[('skin', 'skind'), ('skin2', 'skin2d'), ('skin3', 'skin3d'), ('pale', 'paled')],
                     hairs=['hairbr', 'hairred', 'hairblond', 'hairblk']),
}
# the class each species shows by default (tray swatch, section lineup)
ICON = dict(human='paladin', elf='ranger', dwarf='fighter', halfling='rogue', gnome='artificer',
            halforc='barbarian', halfelf='bard', tiefling='warlock', dragonborn='sorcerer')
SPECIES_ORDER = ['human', 'elf', 'dwarf', 'halfling', 'gnome', 'halforc', 'halfelf', 'tiefling', 'dragonborn']


# ------------------------------------------------------------------ helpers
LAB = {}   # (x, y) -> animation part for pixels stamped with a label (hat, tip, item, tail); filled by compose()


def stamp(g, rows, x, y, under=False, label=None, tip_rows=0):
    for j, r in enumerate(rows):
        for i, ch in enumerate(r):
            X, Y = x + i, y + j
            if ch == '.' or not (0 <= X < W0 and 0 <= Y < H0):
                continue
            if under and g[Y][X] != '.':
                continue
            g[Y][X] = '.' if ch == '_' else ch
            if label:
                LAB[(X, Y)] = 'tip' if j < tip_rows or (label == 'hat' and ch == 'F') else label
            else:
                LAB.pop((X, Y), None)


def item(g, rows, gx, gy, under=False, maxy=None, label='item'):
    """Stamp an item whose grip pixel is '@' at canvas (gx, gy); '@' becomes a hand pixel.
    maxy: lowest row the item may reach (the feet row), so short builds lift long items."""
    for j, r in enumerate(rows):
        if '@' in r:
            ay, ax = j, r.index('@')
    if maxy is not None:
        gy = min(gy, maxy - (len(rows) - 1 - ay))
    stamp(g, [r.replace('@', 'N') for r in rows], gx - ax, gy - ay, under, label=label)


def recolor_rect(g, x0, x1, y0, y1, frm, to):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if g[y][x] in frm:
                g[y][x] = to


# ------------------------------------------------------------------ class pieces
HEADGEAR = {
    # (y relative to hair top, rows), column 0 at hx-3 (14 wide)
    'hood': (-1, [
        ".....HHHH.....",
        "....HHHHHH....",
        "...HHHHHHHH...",
        "..HHhSSSShHH..",
        "..HHh....hHH..",
        "..HH......HH..",
        "..HHH....HHH..",
    ]),
    'wizard': (-7, [
        "........H.....",
        ".......HH.....",
        "......HHH.....",
        "......HHH.....",
        ".....HHYHH....",
        ".....HHHHH....",
        "....HHHHHHh...",
        "...hhYhhhhhh..",
        ".HHHHHHHHHHHH.",
    ]),
    'helm': (-2, [
        "......LL......",
        ".....HLHH.....",
        "....HLHHHH....",
        "...HHHHHHHH...",
        "...hhhhhhhh...",
        "...H..HH..H...",
        "...H......H...",
    ]),
    'cap': (-2, [
        ".........FF...",
        "...HHHHHFF....",
        "..HHHHHHHF....",
        "..hhQQQhhh....",
        ".......HHH....",
    ]),
    'circlet': (0, [
        "...F.......F..",
        "...ff.....ff..",
        "....FLLLLLF...",
    ]),
    'headband': (1, [
        "....QQQQQQQq..",
        "...........qq.",
    ]),
    'goggles': (0, [
        "....HHHHHH....",
        "...LLhLLhLL...",
        "...LQLhhLQL...",
    ]),
    'crown_hair': (-1, [
        "......RR......",
    ]),
}

ITEMS = {
    'greataxe': [
        "...L...",
        "GGGOGGG",
        "GGGOGGG",
        ".gG.Gg.",
        "...O...",
        "...O...",
        "...O...",
        "...O...",
        "...O...",
        "...O...",
        "...@...",
        "...O...",
        "...O...",
        "...o...",
    ],
    'sword': [
        "L.",
        "G.",
        "G.",
        "G.",
        "G.",
        "Gg",
        "QQQ",
        "@.",
        "o.",
    ],
    'longsword': [
        ".L.",
        ".G.",
        ".G.",
        ".G.",
        ".G.",
        ".G.",
        ".Gg",
        "QQQQ",
        ".@.",
        ".o.",
    ],
    'mace': [
        "GLG",
        "GGG",
        ".g.",
        ".O.",
        ".@.",
        ".o.",
    ],
    'staff_wiz': [
        ".II.",
        "IWWI",
        "IWWI",
        ".II.",
        ".O..",
        ".O..",
        ".O..",
        ".O..",
        ".O..",
        ".O..",
        ".O..",
        ".O..",
        ".@..",
        ".O..",
        ".O..",
        ".O..",
        ".o..",
    ],
    'staff_druid': [
        "F..F",
        ".FOF",
        "..O.",
        ".OO.",
        "..O.",
        "..O.",
        "..O.",
        "..O.",
        "..O.",
        "..O.",
        "..@.",
        "..O.",
        "..O.",
        "..O.",
        "..O.",
        "..o.",
    ],
    'dagger': [
        "@",
        "G",
        "g",
    ],
    'dagger_up': [
        "L",
        "G",
        "Q",
        "@",
    ],
    'rapier': [
        "...L",
        "..G.",
        ".G..",
        "QQ..",
        "@Q..",
    ],
    'wrench': [
        "G.G",
        "GGG",
        ".G.",
        ".G.",
        ".@.",
        ".g.",
    ],
    'orb_hand': [
        ".II.",
        "IIII",
        ".II.",
        ".@..",
    ],
    'flame_hand': [
        ".I..",
        ".II.",
        "IWII",
        ".II.",
        ".@..",
    ],
    'tome': [
        "VVV",
        "VYV",
        "VV@",
    ],
    'vial': [
        "W",
        "Q",
        "@",
    ],
    'fist': ["@"],
}
LEFT = {
    'shield_kite': [
        "GGGGG",
        "GVQVG",
        "GQQQG",
        "GVQV@",
        ".GVG.",
        "..G..",
    ],
    'shield_round': [
        ".GGG.",
        "GVVVG",
        "GVYV@",
        "GVVVG",
        ".GGG.",
    ],
    'bow': [
        "..O",
        ".OW",
        "O.W",
        "O.W",
        "O.W",
        "O.W",
        "O.W",
        "O.@",
        "O.W",
        "O.W",
        "O.W",
        "O.W",
        ".OW",
        "..O",
    ],
    'lute': [
        "..O..",
        "..O..",
        "..@..",
        ".QQQ.",
        "QQQQQ",
        "QQoQQ",
        "QQQQQ",
        ".QQQ.",
    ],
    'tome': [
        "VVV",
        "VYV",
        "VV@",
    ],
    'orb': [
        ".II.",
        "IIII",
        ".II.",
        "..@.",
    ],
}

# Class definitions: colours for the clothing letters, headgear, overlays and items.
CLASSES = {
    'barbarian': dict(name='Barbarian', head=None, bare=True,
                      cm=dict(T='S', t='s', A='S', a='s', B='fur', Y='bone', P='fur', p='furd', K='furd',
                              F='furl', f='fur', G='steel', g='steeld', O='wood', o='woodd'),
                      over=['pelt'], right='greataxe'),
    'bard': dict(name='Bard', head='cap',
                 cm=dict(T='red', t='redd', A='gold', a='goldd', B='belt', Y='gold', P='purple', p='purpled',
                         K='boot', H='red', h='redd', F='white', Q='gold', o='woodd', G='steel', g='steeld', L='steell'),
                 left='lute', lcm=dict(Q='wood', o='woodd', O='woodd'), right='rapier'),
    'cleric': dict(name='Cleric', head=None,
                   cm=dict(T='white', t='shirtd', A='plate', a='plated', B='belt', Y='gold', P='plate', p='plated',
                           K='boot', N='plate', G='steel', g='steeld', L='steell', O='wood', o='woodd',
                           V='white', Q='gold'),
                   over=['tabard_sun'], right='mace', left='shield_round', lcm=dict(V='white', Y='gold')),
    'druid': dict(name='Druid', head='circlet',
                  cm=dict(T='forest', t='forestd', A='forest', a='forestd', B='leather', Y='leaf', P='forest',
                          p='forestd', K='boot', F='leaf', f='leafd', L='wood', O='wood', o='woodd', W='moss'),
                  over=['robe', 'leaves'], right='staff_druid', rdx=1),
    'fighter': dict(name='Fighter', head='helm',
                    cm=dict(T='plate', t='plated', A='plate', a='plated', B='leather', Y='gold', P='blue', p='blued',
                            K='boot', N='plated', H='steel', h='steeld', L='steell', G='steel', g='steeld',
                            Q='gold', V='blue', o='woodd'),
                    over=['tunic_skirt'], right='sword', left='shield_kite', lcm=dict(V='blue', Q='white')),
    'monk': dict(name='Monk', head='headband',
                 cm=dict(T='saffron', t='saffrond', A='saffron', a='saffrond', B='crimson', Y='crimson', P='saffron',
                         p='saffrond', K='leather', N='S', Q='crimson', q='crimsond', W='white'),
                 over=['gi', 'wraps']),
    'paladin': dict(name='Paladin', head=None,
                    cm=dict(T='steell', t='plate', A='plate', a='plated', B='gold', Y='gold', P='plate', p='plated',
                            K='plated', N='plate', V='robeblu', v='robeblud', Q='gold', G='steel', g='steeld',
                            L='steell', o='gold'),
                    over=['cape', 'pauldrons', 'chest_gold'], right='longsword'),
    'ranger': dict(name='Ranger', head='hood',
                   cm=dict(T='leather', t='leatherd', A='forest', a='forestd', B='belt', Y='gold', P='khaki',
                           p='khakid', K='boot', H='forest', h='forestd', O='wood', o='woodd', W='shirtd',
                           V='forest', v='forestd', Q='red'),
                   over=['cloak', 'quiver'], left='bow'),
    'rogue': dict(name='Rogue', head='hood',
                  cm=dict(T='dkleath', t='dkleathd', A='dkleath', a='dkleathd', B='leather', Y='steel', P='black',
                          p='blackd', K='blackd', H='blackl', h='black', G='steel', g='steeld', L='steell',
                          Q='leather', V='blackl', v='black'),
                  over=['cloak', 'sash'], right='dagger', left='dagger'),
    'sorcerer': dict(name='Sorcerer', head=None,
                     cm=dict(T='crimson', t='crimsond', A='crimson', a='crimsond', B='gold', Y='gold', P='crimson',
                             p='crimsond', K='boot', Q='gold', I='glowmag', s='s', V='gold'),
                     over=['robe', 'collar', 'robe_trim'], right='flame_hand'),
    'warlock': dict(name='Warlock', head='hood',
                    cm=dict(T='robepur', t='robepurd', A='robepur', a='robepurd', B='black', Y='eyeglow', P='black',
                            p='blackd', K='blackd', H='blackl', h='black', V='blackl', v='black', I='glowgrn',
                            Q='eyeglow'),
                    over=['robe', 'cloak'], left='orb', right='tome', rcm=dict(V='black', Y='eyeglow')),
    'wizard': dict(name='Wizard', head='wizard',
                   cm=dict(T='robeblu', t='robeblud', A='robeblu', a='robeblud', B='gold', Y='gold', P='robeblu',
                           p='robeblud', K='boot', H='robeblu', h='robeblud', O='wood', o='woodd', I='glowblu',
                           W='white', V='gold'),
                   over=['robe', 'robe_trim'], right='staff_wiz', rdx=1, left='tome', lcm=dict(V='redd', Y='gold')),
    'artificer': dict(name='Artificer', head='goggles',
                      cm=dict(T='shirt', t='shirtd', A='shirtd', a='greyd', B='belt', Y='gold', P='pants',
                              p='pantsd', K='boot', H='leather', h='leatherd', L='steel', Q='glass', G='steel',
                              g='steeld', W='glowgold', V='apron', v='aprond'),
                      over=['apron', 'tool_belt'], right='wrench', left='vial', lcm=dict(Q='glowgrn')),
}
CLASS_ORDER = ['barbarian', 'bard', 'cleric', 'druid', 'fighter', 'monk', 'paladin', 'ranger', 'rogue',
               'sorcerer', 'warlock', 'wizard', 'artificer']


# ------------------------------------------------------------------ structural overlays
def ov(name, g, b):
    """b = build anchors already shifted onto the canvas."""
    sh, belt, feet, (l0, l1), (a0, a1), hx = b['sh'], b['belt'], b['feet'], b['legs'], b['arms'], b['hx']
    if name == 'robe':
        # skirt down to the boots: fill the leg gap, flare one pixel at the hem
        for y in range(belt + 1, feet):
            for x in range(l0, l1 + 1):
                g[y][x] = 't' if x in (l0, l1) else 'T'
        hem = feet - 1
        g[hem][l0 - 1] = 't'; g[hem][l1 + 1] = 't'
    elif name == 'robe_trim':
        hem = feet - 1
        for x in range(l0 - 1, l1 + 2):
            if g[hem][x] in 'Tt':
                g[hem][x] = 'V'
        for y in range(sh, belt):
            mx = (l0 + l1) // 2 + 1
            if g[y][mx] in 'Tt':
                g[y][mx] = 'V'
    elif name == 'collar':
        g[sh][hx] = 'V'; g[sh][hx + 7] = 'V'
        g[sh - 1][hx] = 'V' if g[sh - 1][hx] == '.' else g[sh - 1][hx]
        g[sh - 1][hx + 7] = 'V' if g[sh - 1][hx + 7] == '.' else g[sh - 1][hx + 7]
    elif name == 'pelt':
        # fur mantle across the shoulders
        for x in range(a0, a1 + 1):
            g[sh][x] = 'F' if x % 2 else 'f'
        for x in range(a0 + 1, a1):
            if g[sh + 1][x] in 'TtAa':
                g[sh + 1][x] = 'f' if x % 3 else 'F'
        # strap across the chest
        for i, y in enumerate(range(sh + 2, belt)):
            x = l0 + 1 + i * 2
            if x <= l1:
                g[y][x] = 'B'
    elif name == 'tabard_sun':
        mx = (l0 + l1) // 2
        for y in range(sh, belt + 3):
            for x in (mx, mx + 1):
                if g[y][x] in 'TtPpBY':
                    g[y][x] = 'W'
        g[sh + 2][mx] = 'Q'; g[sh + 2][mx + 1] = 'Q'
        for x in range(l0, l1 + 1):
            if g[sh][x] in 'Tt':
                g[sh][x] = 'A'
        for y in range(sh, belt):
            for x in (l0, l1):
                if g[y][x] in 'Tt':
                    g[y][x] = 'A'
    elif name == 'tunic_skirt':
        # mail skirt / tabard below the belt
        for x in range(l0, l1 + 1):
            if g[belt + 1][x] in 'Pp':
                g[belt + 1][x] = 'V'
        mx = (l0 + l1) // 2
        for y in range(sh + 1, belt):
            g[y][mx] = 'V'; g[y][mx + 1] = 'V'
    elif name == 'gi':
        for y in range(sh, belt):
            mx = (l0 + l1) // 2
            if sh <= y < sh + 3:
                g[y][mx + (y - sh) - 1] = 'W'
        # baggy trousers flare at the ankles
        for y in range(belt + 1, feet):
            if g[y][l0] == 'P':
                g[y][l0 - 1 if y == feet - 1 else l0] = 'P'
                g[y][l1 + 1 if y == feet - 1 else l1] = 'P'
    elif name == 'wraps':
        for y in range(b['hand'] - 1, b['hand'] + 1):
            for x in list(range(a0, a0 + 2)) + list(range(a1 - 1, a1 + 1)):
                if g[y][x] in 'NAa':
                    g[y][x] = 'W' if y == b['hand'] - 1 else 'N'
    elif name == 'cape':
        for y in range(sh + 1, feet):
            for x in (a0 - 1, a1 + 1):
                if g[y][x] == '.':
                    g[y][x] = 'V' if y < feet - 1 else 'v'
        for y in range(belt + 1, feet):
            for x in (a0, a1, a0 + 1, a1 - 1):
                if g[y][x] == '.':
                    g[y][x] = 'v'
    elif name == 'cloak':
        for y in range(sh + 1, feet):
            for x in (a0 - 1, a1 + 1):
                if g[y][x] == '.' and y > sh + 1:
                    g[y][x] = 'V' if y < feet - 1 else 'v'
        for y in range(belt + 1, feet):
            for x in (a0, a1):
                if g[y][x] == '.':
                    g[y][x] = 'v'
    elif name == 'pauldrons':
        for x in (a0 - 1, a0, a0 + 1, a1 - 1, a1, a1 + 1):
            g[sh][x] = 'L' if x in (a0, a1) else 'G'
        for x in (a0, a1):
            g[sh + 1][x] = 'g'
    elif name == 'chest_gold':
        mx = (l0 + l1) // 2
        g[sh + 1][mx] = 'Q'; g[sh + 1][mx + 1] = 'Q'
        g[sh + 2][mx] = 'Q'; g[sh + 2][mx + 1] = 'Q'
        for x in range(l0, l1 + 1):
            if g[belt + 1][x] in 'Pp':
                g[belt + 1][x] = 'V'
    elif name == 'leaves':
        for x, y in [(a0, sh), (a1, sh), (a0 + 2, sh + 1), (l1, belt + 2), (l0 + 1, feet - 2)]:
            if g[y][x] != '.':
                g[y][x] = 'F'
        g[sh][a0 + 1] = 'f'
    elif name == 'quiver':
        # arrow fletching peeking over the left shoulder (behind the head)
        x = a0 + 1
        stamp(g, ["Q.Q", "WQW", ".O.", ".o."], x - 1, sh - 4, under=True)
    elif name == 'sash':
        for i, y in enumerate(range(sh, belt)):
            x = l1 - i * 2
            if x >= l0:
                g[y][x] = 'Q'
                if x - 1 >= l0:
                    g[y][x - 1] = 'Q'
    elif name == 'apron':
        for y in range(sh + 1, belt + 4):
            for x in range(l0 + 1, l1):
                if g[y][x] in 'TtPpBY':
                    g[y][x] = 'V' if (x != l0 + 1 and x != l1 - 1) else 'v'
        g[sh][l0 + 1] = 'v'; g[sh][l1 - 1] = 'v'
    elif name == 'tool_belt':
        for x in range(l0, l1 + 1):
            if g[belt][x] in 'VvB':
                g[belt][x] = 'B'
        g[belt][l0] = 'G'; g[belt][l1] = 'Y'


# ------------------------------------------------------------------ compose
def compose(species, cls):
    sp, cl = SPECIES[species], CLASSES[cls]
    bd = BUILDS[sp['build']]
    g = [['.'] * W0 for _ in range(H0)]
    LAB.clear()
    stamp(g, bd['grid'], OX, OY)
    b = dict(bd)
    for k in ('hx', 'rh', 'lh'):
        b[k] = bd[k] + OX
    for k in ('sh', 'belt', 'hand', 'feet'):
        b[k] = bd[k] + OY
    b['legs'] = (bd['legs'][0] + OX, bd['legs'][1] + OX)
    b['arms'] = (bd['arms'][0] + OX, bd['arms'][1] + OX)
    hx, top = b['hx'], OY

    # tails go behind everything
    if species == 'tiefling':
        stamp(g, [".....x", "xX..x.", "XxXx.."], b['legs'][0] - 6, b['feet'] - 2, under=True, label='tail')
    if species == 'dragonborn':
        stamp(g, ["....sS", "s.sSS.", "sSSs.."], b['legs'][0] - 6, b['feet'] - 2, under=True, label='tail')

    # head
    hy, rows = HEADS[species]
    stamp(g, rows, hx - 3, top + hy)

    # class outfit overlays
    for o in cl.get('over', []):
        ov(o, g, b)

    # halfling bare feet
    if species == 'halfling':
        for x in range(W0):
            if g[b['feet']][x] == 'K':
                g[b['feet']][x] = 'N'
        for x in range(W0):
            if g[b['feet'] - 1][x] in 'Pp' and g[b['feet']][x] == 'N':
                pass

    # headgear
    if cl.get('head'):
        hy2, rows = HEADGEAR[cl['head']]
        stamp(g, rows, hx - 3, top + hy2, label='hat', tip_rows=3 if cl['head'] == 'wizard' else 0)
        if species == 'dragonborn' and cl['head'] in ('hood', 'helm'):
            pass

    # features over headgear
    if species in OVER:
        if not (species in ('dragonborn', 'tiefling') and cl.get('head') == 'wizard'):
            oy, rows = OVER[species]
            stamp(g, rows, hx - 3, top + oy)
        else:
            # horns come out the sides of the wizard hat brim
            stamp(g, ["XX........XX", "x..........x"], hx - 2, top + 2)

    # items
    private = {}
    for side, digits in (('right', '123456'), ('left', '789#$%')):
        if not cl.get(side):
            continue
        rows = ITEMS[cl[side]] if side == 'right' else (LEFT.get(cl[side]) or ITEMS[cl[side]])
        over = cl.get('rcm' if side == 'right' else 'lcm', {})
        tr = {}
        for k, d in zip(over, digits):
            tr[k] = d
            private[d] = over[k]
        rows = [''.join(tr.get(ch, ch) for ch in r) for r in rows]
        item(g, rows, b['rh'] + cl.get('rdx', 0) if side == 'right' else b['lh'], b['hand'], maxy=b['feet'] - 1)

    # colours
    if 'by_class' in sp:
        skin, skind = sp['by_class'][cls]
    else:
        skin, skind = sp['skins'][CLASS_ORDER.index(cls) % len(sp['skins'])]
    hair = sp['hairs'][CLASS_ORDER.index(cls) % len(sp['hairs'])]
    cmap = dict(R=hair, r=hair, M=hair, S=skin, s=skind, N=skin, E=sp.get('eye', 'eye'), U='bone',
                X='horn' if species != 'dwarf' and species != 'gnome' and species != 'halfling' else skind,
                x='hornd', W='white', w='shirtd', G='steel', g='steeld', L='steell', O='wood', o='woodd',
                F='leaf', f='leafd', I='glowblu', Q='gold', q='goldd', V='red', v='redd',
                H='hatbr', h='hatbrd')
    if species == 'dragonborn':
        cmap.update(X=skind, x=skind)
    if species == 'halfling':
        cmap['X'] = 'nose'
    if species == 'gnome':
        cmap['X'] = 'nose'
    if species == 'dwarf':
        cmap['X'] = skind
    for k, v in cl['cm'].items():
        cmap[k] = {'S': skin, 's': skind}.get(v, v)
    if cls == 'monk':
        cmap['N'] = skin
    if species == 'dragonborn':
        cmap['N'] = skin if cl['cm'].get('N') in (None, 'S') else cmap['N']
        cmap['s'] = skind
    cmap.update(private)
    cmap['*'] = (255, 252, 236)     # glint / magic flicker, used by the idle animation
    # hands that grip nothing move with the hand curve too
    for y in (b['hand'], b['hand'] + 1):
        for x in range(W0):
            if g[y][x] == 'N' and (x, y) not in LAB:
                LAB[(x, y)] = 'hand'
    compose.anchors = b
    return g, cmap, cl


def sprite(species, cls):
    g, cmap, cl = compose(species, cls)
    # apply per-item colour overrides by recolouring those letters only inside the item stamps:
    # simplest route: items use their own letters, so lcm/rcm just update the map
    cm = dict(cmap)
    rows = [''.join(r) for r in g]
    # trim empty rows/cols
    ys = [i for i, r in enumerate(rows) if r.strip('.')]
    rows = rows[ys[0]:ys[-1] + 1]
    xs = [i for i in range(W0) if any(r[i] != '.' for r in rows)]
    rows = [r[xs[0]:xs[-1] + 1] for r in rows]
    return render(rows, cm)


def frame(species, cls):
    """32x32 frame with the standing point (between the feet) at (16, 31), like the other tokens."""
    from PIL import Image
    g, _, _ = compose(species, cls)
    bd = BUILDS[SPECIES[species]['build']]
    rows = [''.join(r) for r in g]
    ys = [i for i, r in enumerate(rows) if r.strip('.')]
    xs = [i for i in range(W0) if any(r[i] != '.' for r in rows)]
    im = sprite(species, cls)
    feet_x = (bd['legs'][0] + bd['legs'][1]) / 2 + OX - xs[0] + 1   # +1 for the outline pad
    feet_y = bd['feet'] + OY - ys[0] + 1
    dx, dy = 16 - int(feet_x + 0.5), 30 - feet_y
    out = Image.new('RGBA', (32, 32), (0, 0, 0, 0))
    out.alpha_composite(im, (dx, dy)) if dx >= 0 and dy >= 0 else out.paste(im, (dx, dy), im)
    return out


# ------------------------------------------------------------------ idle animation
# Same rules as animate.py / the cowboys: 8 frames x 150 ms, body breathes on frames 2-5, headgear lags one
# frame on the way up (never down, so no gap opens), hands and held items follow a frame later, feet stay planted.
NF = 8
CURVES = dict(
    body=([0] * 8, [0, 0, 1, 1, 1, 1, 0, 0]),
    hat=([0] * 8, [0, 0, 1, 1, 1, 1, 1, 0]),
    tip=([0, 0, 0, 1, 1, 1, 0, 0], [0, 0, 1, 1, 1, 1, 1, 0]),     # wizard-hat tip / feather sway
    hand=([0] * 8, [0, 0, 0, 1, 1, 1, 0, 0]),
    item=([0] * 8, [0, 0, 0, 1, 1, 1, 0, 0]),
    tail=([0, 0, 0, -1, -1, -1, 0, 0], [0] * 8),
    legs=([0] * 8, [0] * 8),
)
ZORD = dict(tail=0, legs=1, body=2, hand=3, item=4, hat=5, tip=6)


def anim_frames(species, cls):
    """8 frames (32x32 RGBA) of the idle loop."""
    import numpy as np
    from PIL import Image
    from animate import _outline
    from palette import C as PC
    g, cmap, cl = compose(species, cls)
    b = compose.anchors
    lab = dict(LAB)
    glow = {(x, y) for y in range(H0) for x in range(W0) if g[y][x] == 'I'}
    eyes = {(x, y) for y in range(H0) for x in range(W0) if g[y][x] == 'E'}

    def colour(ch):
        v = cmap[ch]
        v = PC[v] if isinstance(v, str) else v
        return tuple(v[:3]) + ((v[3],) if len(v) > 3 else (255,))

    P = 2
    feet_x = (b['legs'][0] + b['legs'][1]) / 2 + P
    dx0, dy0 = 16 - int(feet_x + 0.5), 30 - (b['feet'] + P)
    out = []
    for f in range(NF):
        layers = {k: np.zeros((H0 + 2 * P, W0 + 2 * P, 4), np.uint8) for k in ZORD}
        for y in range(H0):
            for x in range(W0):
                ch = g[y][x]
                if ch == '.':
                    continue
                part = lab.get((x, y)) or ('body' if y <= b['belt'] else 'legs')
                if (x, y) in eyes and f == 6 and part == 'body':
                    ch = 's'                                  # blink
                if (x, y) in glow and (x * 3 + y + f) % 4 == 0:
                    ch = '*'                                  # magic flicker
                ddx, ddy = CURVES[part][0][f], CURVES[part][1][f]
                layers[part][y + P + ddy, x + P + ddx] = colour(ch)
        a = np.zeros_like(layers['body'])
        for k in sorted(ZORD, key=ZORD.get):
            m = layers[k][:, :, 3] > 0
            a[m] = layers[k][m]
        a = _outline(a)
        im = Image.fromarray(a)
        frame_im = Image.new('RGBA', (32, 32), (0, 0, 0, 0))
        frame_im.paste(im, (dx0, dy0), im)
        assert (np.array(frame_im)[:, :, 3] > 0).sum() == (a[:, :, 3] > 0).sum(), (species, cls, 'clipped')
        out.append(frame_im)
    return out
