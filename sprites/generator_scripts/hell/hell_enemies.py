"""Hell (brimstone) enemy token mockups. Same grid method as npcs/enemies.py."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'npcs'))

E = {}
EMB = (255, 196, 72)      # glowing eyes / embers
FIRE = (240, 112, 36)
FIRED = (190, 60, 28)

# ------------------------------------------------------------- Imp (small, hovering)
E['imp'] = dict(name='Imp', grid=[
    "....h......h....",
    "....hh....hh....",
    ".....RRRRRR.....",
    "WW..RYRRRRYR..WW",
    "WwW.RRRttRRR.WwW",
    "WwwW.RRRRRR.WwwW",
    "WwwwWRRrrRRWwwwW",
    ".WwwRRRrrRRRwwW.",
    "..WW.RRrrRR.WW..",
    "......RRRR..TT..",
    "......R..R.T....",
    ".....RR..RR.....",
], cmap=dict(h=(236, 220, 190), R=(196, 56, 42), r=(150, 36, 30), Y=EMB, t=(246, 240, 228),
             W=(90, 30, 30), w=(140, 52, 40), T=(150, 36, 30)),
    variants=[dict(R=(120, 60, 110), r=(88, 40, 80), W=(56, 30, 60), w=(90, 50, 96), T=(88, 40, 80)),
              dict(R=(70, 64, 66), r=(48, 42, 46), W=(36, 30, 34), w=(96, 40, 34), T=(48, 42, 46), Y=(120, 230, 120))])

# ------------------------------------------------------------- Lemure (melting flesh blob)
E['lemure'] = dict(name='Lemure', grid=[
    ".....XXXXX......",
    "....XXXXXXX.....",
    "...XXEXXXEXX....",
    "...XXxXXXxXX....",
    "..XXXXmmmXXXX...",
    "..XXxXmmmXxXXX..",
    ".XXXXXXXXXXXXX..",
    "aXxXXXxXXXxXXXa.",
    "aaXXXXXXXXXXXaa.",
    ".XXXXXXXXXXXXXX.",
    "XdXXdXXXXdXXdXXX",
    "dd.ddddddddd.ddd",
], cmap=dict(X=(196, 124, 112), x=(156, 90, 84), E=EMB, m=(92, 24, 30), a=(176, 104, 96), d=(140, 70, 66)),
    variants=[dict(X=(150, 150, 120), x=(112, 112, 86), a=(130, 130, 100), d=(96, 96, 70), E=(180, 230, 90)),
              dict(X=(120, 92, 120), x=(88, 64, 88), a=(104, 78, 104), d=(76, 54, 78))])

# ------------------------------------------------------------- Hell hound (side view, flame mane)
E['hellhound'] = dict(name='Hell hound', grid=[
    "...F.F...............",
    "..FfFfF..F...........",
    "..XXXfFF.fF..F.......",
    ".XXEXXFfFfFFfF.......",
    "NXXXXXXXXXXXXXXXX.F..",
    "..ttXXXXXXXXXXXXXXfF.",
    "....XXXXXXXXXXXXXX.Ff",
    "....XXXXXXXXXXXXX....",
    "....XX.X.....XX.X....",
    "....X..X.....X..X....",
    "...NN.NN....NN.NN....",
], cmap=dict(X=(52, 42, 46), N=(28, 22, 26), E=EMB, t=(255, 150, 60), F=FIRE, f=EMB),
    variants=[dict(X=(110, 44, 34), N=(70, 28, 24)),
              dict(X=(96, 90, 86), N=(60, 54, 52), F=(236, 200, 60), f=(255, 246, 190), t=(255, 230, 120), E=(255, 246, 190))])

# ------------------------------------------------------------- Bone devil (scorpion tail over its head)
E['bonedevil'] = dict(name='Bone devil', grid=[
    "..........TTT.......",
    ".........T...T......",
    ".........T....k.....",
    "..........T...k.....",
    "...H....H.T.........",
    "...HBBBBH.T.........",
    "....BEBEB.T.........",
    "....BBtBB.T.........",
    "..W..BBB.T.......W..",
    ".WW.BBBBBBB.....WW..",
    "WwWBBbBBBbBBB..WwW..",
    "Ww.B.BbBbB.B.WwwW...",
    "W..B.BBBBB.B.WW.....",
    "...B..BbB..B........",
    "......BBB...........",
    ".....BB.BB..........",
    ".....B...B..........",
    ".....B...B..........",
    "....BB...BB.........",
], cmap=dict(B=(222, 210, 180), b=(170, 156, 128), H=(170, 156, 128), E=EMB, t=(92, 24, 30), T=(200, 186, 156),
             k=(196, 52, 40), W=(110, 96, 80), w=(150, 136, 110)),
    variants=[dict(B=(150, 160, 120), b=(110, 120, 86), T=(140, 150, 110), H=(110, 120, 86)),
              dict(B=(80, 72, 76), b=(56, 50, 54), T=(80, 72, 76), H=(56, 50, 54), k=(255, 196, 72))])

# ------------------------------------------------------------- Cultist (hooded, holding a candle)
E['cultist'] = dict(name='Cultist', grid=[
    ".........RR.........",
    "........RRRR........",
    ".......RRRRRR.......",
    ".......RrsssR.......",
    ".......RsEsER.......",
    ".......RrsssR.......",
    "......RRRrrRRR......",
    ".....RRRRGGRRRR.....",
    "....RR.RRRGRRR.RR...",
    "....RR.RRRRRRR.RRw..",
    "....ss.RRRRRRR.sw...",
    ".......RRRrRRRR.....",
    "......RRRRrRRRRR....",
    "......RRRRrRRRRR....",
    ".....RRRRRrRRRRRR...",
    ".....RRRRRrRRRRRR...",
    ".....RRRRRrRRRRRR...",
    ".....KK.......KK....",
], cmap=dict(R=(120, 30, 34), r=(84, 20, 24), s=(214, 170, 140), E=(40, 26, 24), G=(236, 196, 76),
             w=(240, 232, 210), K=(40, 26, 24)),
    variants=[dict(R=(44, 40, 46), r=(28, 24, 28), G=(196, 52, 40)),
              dict(R=(76, 56, 96), r=(52, 36, 70), s=(170, 150, 140), E=EMB)])



def sym(lefts, extra=()):
    """Rows given as left halves, mirrored to make the right half; extra = [(x, y, ch)] asymmetric pixels."""
    g = [list(r + r[::-1]) for r in lefts]
    for x, y, ch in extra:
        while y >= len(g):
            g.append(['.'] * len(g[0]))
        g[y][x] = ch
    return [''.join(r) for r in g]


# ------------------------------------------------------------- Horned brute (hunched ram-horned devil, replaces chain devil)
E['brute'] = dict(name='Horned brute', grid=sym([
    "...........",
    "........BBB",
    "......BBBBB",
    "..hhhh.BBBB",
    ".hHHHHhSSSS",
    "hH....HSYSS",
    "hH..hhHSSSS",
    "hH...hBSSss",
    ".hHHhBBBSns",
    "..BBBBBBBtS",
    ".BBBBBBBSSS",
    "BBBBbBBBBBB",
    "BBBB.BBbBss",
    "BBBB.BBBsss",
    "BBbB.BBbsss",
    "BBBB.BBBsss",
    "BBBB..BBBss",
    "BBbB..BBBBB",
    "BBBB..BBBB.",
    "BBBB..BBBB.",
    "kSSk..BbBB.",
    "kSSk...BBB.",
    "k.k...KKKK.",
], extra=[(19, 15, 'b'), (20, 16, 'b'), (21, 17, 'b'), (21, 18, 'T'), (20, 19, 'T')]),
    cmap=dict(B=(96, 48, 38), b=(66, 32, 26), S=(156, 62, 50), s=(184, 98, 76), n=(60, 24, 22), Y=EMB,
              t=(246, 240, 228), h=(222, 208, 178), H=(170, 150, 120), k=(222, 208, 178), K=(44, 30, 28), T=(40, 26, 24)),
    variants=[dict(B=(60, 54, 58), b=(40, 36, 40), S=(110, 96, 96), s=(140, 124, 120)),
              dict(B=(130, 74, 40), b=(94, 50, 28), S=(190, 90, 50), s=(214, 130, 80), h=(70, 56, 56), H=(44, 36, 36))])

# ------------------------------------------------------------- Carrion fiend (vulture-headed devil, replaces barbed devil)
E['carrion'] = dict(name='Carrion fiend', grid=sym([
    "............",
    "..........PP",
    ".........PPP",
    "FF.......PYP",
    "FfF......PPP",
    "FffF.....PPb",
    "FfffF...nnPb",
    "FffffF.nnnnb",
    "FffffFnnnnnn",
    "FffffFGGGnnn",
    "FffffGGGGGGG",
    "FfffGGG.GGgG",
    "FfffGG..GGGg",
    "FffGGG..GGgG",
    "FfFGG...GGGG",
    "FF.GG...GGgG",
    "F..kk...GGGG",
    "...k.k...GGG",
    ".........LL.",
    ".........L..",
    "........LL..",
    "........L...",
    ".......kLkk.",
]), cmap=dict(P=(206, 96, 92), Y=EMB, b=(222, 202, 124), n=(226, 214, 196), G=(112, 120, 100), g=(82, 90, 72),
              F=(52, 44, 48), f=(84, 66, 68), L=(204, 172, 104), k=(40, 26, 24)),
    variants=[dict(P=(150, 60, 60), G=(130, 70, 60), g=(96, 48, 42), F=(36, 30, 34), f=(60, 48, 50)),
              dict(P=(96, 86, 90), n=(60, 52, 56), G=(150, 140, 126), g=(112, 104, 94), F=(96, 40, 34), f=(140, 60, 44))])

# ------------------------------------------------------------- Damned gunslinger (flaming skull, burnt hat, long duster)
E['gunslinger'] = dict(name='Damned gunslinger', grid=[
    "........F..F.F........",
    ".......FfFFfFfF.......",
    "........HHHHHH........",
    "........HLHHHH........",
    "...HHHHHhhhhhhHHHHH...",
    ".....HHHHHHHHHHHH.....",
    "........SSSSSS........",
    "........SEESEE........",
    "........SSSnSS........",
    ".........sSsS.........",
    "......CCCVwwVCCC......",
    ".....CCCCVwwVCCCC.....",
    "....CCcCCVwbVCCcCC....",
    "....CC.CCVbVVCC.CC....",
    "....CC.CCVVVVCC.CC....",
    "....SS.CcGGYGcC.SSPP..",
    "....sS.CCDGGDCC.sSp...",
    "......CCCDDDDCCC......",
    ".....CCc.DDDD.cCC.....",
    ".....CC..DD.DD..CC....",
    "....Cc...DD.DD...cC...",
    ".........KK.KK........",
    "........KKK.KKK.......",
], cmap=dict(F=FIRE, f=EMB, H=(40, 32, 34), h=(24, 18, 20), L=(70, 58, 60), S=(232, 224, 200), s=(184, 174, 150),
             E=FIRE, n=(120, 110, 96), C=(112, 76, 52), c=(80, 52, 36), V=(44, 38, 42), w=(200, 180, 160),
             b=(150, 104, 60), G=(110, 66, 42), Y=(236, 196, 76), D=(64, 54, 56), K=(48, 32, 28),
             P=(196, 200, 206), p=(124, 122, 118)),
    variants=[dict(F=(110, 220, 120), f=(210, 255, 190), E=(110, 220, 120), C=(70, 64, 60), c=(48, 44, 42)),
              dict(F=(176, 90, 230), f=(236, 200, 255), E=(176, 90, 230), C=(120, 36, 34), c=(84, 24, 24), H=(90, 70, 52), h=(64, 48, 36))])

# ------------------------------------------------------------- Pit fiend (Large, 2x2 squares, 64x64 frame): V-shaped torso, straight heavy limbs
E['pitfiend'] = dict(name='Pit fiend', large=True, grid=sym([
    "..............h.......",
    ".............hh.......",
    ".............h........",
    "..W..........hh.......",
    ".WW...........hh......",
    "WwW............hh.RRRR",
    "WwwW...........hRRRRRR",
    "WwwwW...........rrrrRR",
    "WwwwwW..........RYYrRR",
    "WwwwwwW.........RRRRRR",
    "WwwwwwwW.........RtRtR",
    "WwwwwwwwW.........rRRR",
    "WwwwwwwwwW....RRRRrrRR",
    "WwwwwwwwwwWRRRRRRRRRRR",
    "WwwwwwwwwwRRllRRRRRRRR",
    "Wwwwwwwww.RRRRRRlllllR",
    "Wwwwwwww..RRRRRRRRRRRR",
    "Ww.wwww...RRRRrRRRRRRR",
    "W..www....RRRRrRRrrrrR",
    "W...ww....RRRR.RRRRRRR",
    "W....w....RRRR.RRRRRRR",
    "..........RRRR..RrrrRR",
    "..........RRRR..RRRRRR",
    "..........RRRR..RrrrRR",
    ".........RRRRR..RRRRRR",
    ".........RRRRR..RRRRRR",
    ".........RRRRR.GGGGGGG",
    ".........RRRRR.RRRRLLL",
    ".........RRRRR.RRRRLLL",
    ".........rrrrr.RRRRRLL",
    ".........k.k.k.RRRRR..",
    "...............RRRRR..",
    "...............rRRRR..",
    "................RRRR..",
    "................RRRR..",
    "................RRRR..",
    "................RRRR..",
    "...............KKKKK..",
    "..............KKKKKK..",
], extra=[(28, 32, 'T'), (29, 32, 'T'), (29, 33, 'T'), (30, 33, 'T'), (31, 33, 'T'), (32, 34, 'T'), (33, 35, 'T'), (34, 36, 'T'), (35, 36, 'T'), (36, 35, 'T'),
          (37, 34, 'T'), (37, 33, 'k'), (38, 34, 'k'), (38, 32, 'k')]),
    cmap=dict(h=(236, 220, 190), R=(170, 40, 34), r=(118, 26, 24), l=(206, 70, 52), Y=EMB, t=(246, 240, 228),
              W=(70, 24, 24), w=(120, 40, 34), G=(236, 196, 76), L=(60, 36, 34), k=(236, 220, 190), K=(50, 30, 28),
              T=(118, 26, 24)),
    variants=[dict(R=(80, 70, 76), r=(56, 48, 54), l=(110, 100, 106), W=(36, 30, 34), w=(80, 40, 36), T=(56, 48, 54)),
              dict(R=(110, 40, 90), r=(80, 26, 64), l=(146, 64, 122), W=(50, 24, 50), w=(90, 40, 90), T=(80, 26, 64))])

# ------------------------------------------------------------- Horned devil (Large: bat wings, great horns, barbed fork, whip tail)
_hd = sym([
    "..........h.........",
    ".........hh.........",
    "........hh..........",
    "........h...........",
    "........hh..........",
    "..........hhh.......",
    "............hhDDDDDD",
    "..............ddddDD",
    "..............DYYdDD",
    "..............DDDDDD",
    "..............DtDtDD",
    "...............ddDDD",
    "W.............dDDDDD",
    "WW.......DDDDDDDDDDD",
    "WwW.....DDDDDDDDdDDD",
    "WwwW...DDDD.DDDDDDDD",
    "WwwwW..DDDD.DDDDDDoo",
    "WwwwwWWDDD..DDDDDooo",
    "Www.ww.DDD...DDDDddd",
    "Ww..w..DDD...DDDDooo",
    "W......DDD...DDDDddd",
    ".......DDD...DDDDDoo",
    "......DDDD...DDDDDDD",
    "......DDDD...DdDDDDD",
    "......kDkD...DDDDD..",
    "......k.k....DDDDD..",
    ".............DDDD...",
    ".............dDDD...",
    "..............DDD...",
    "..............DDD...",
    "..............DD....",
    ".............KKKK...",
    "............KKKKK...",
], extra=[(x, y, 's') for x, y in [(31, 0), (33, 0), (35, 0), (31, 1), (33, 1), (35, 1), (31, 2), (32, 2), (33, 2), (34, 2), (35, 2)]]
   + [(33, y, 'S') for y in range(3, 30)]
   + [(x, y, 'T') for x, y in [(12, 27), (11, 28), (10, 28), (9, 29), (8, 29), (7, 28), (6, 27)]]
   + [(x, y, 'b') for x, y in [(5, 26), (5, 27), (4, 26), (6, 26)]])
E['horned'] = dict(name='Horned devil', large=True, grid=_hd,
    cmap=dict(h=(236, 220, 190), D=(78, 40, 36), d=(52, 26, 26), o=(198, 98, 50), Y=EMB, t=(246, 240, 228),
              W=(46, 24, 24), w=(100, 42, 34), k=(236, 220, 190), K=(40, 26, 24), S=(110, 104, 104), s=(196, 200, 206),
              T=(52, 26, 26), b=(236, 220, 190)),
    variants=[dict(D=(40, 36, 40), d=(26, 22, 26), o=(150, 60, 40), w=(70, 34, 34), T=(26, 22, 26)),
              dict(D=(90, 70, 40), d=(64, 48, 28), o=(220, 170, 80), W=(60, 40, 24), w=(120, 84, 44), T=(64, 48, 28))])

ORDER = ['imp', 'lemure', 'hellhound', 'brute', 'bonedevil', 'carrion', 'cultist', 'gunslinger', 'horned', 'pitfiend']
