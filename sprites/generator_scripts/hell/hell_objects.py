"""Hell object mockups: decor, light sources and interactive pieces, as outlined pixel grids."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'npcs'))
from palette import render

BONE, BONED = (232, 224, 200), (184, 174, 150)
OBS, OBSD, OBSL = (46, 38, 52), (30, 24, 34), (92, 80, 110)
IRON, IROND, IRONL = (84, 78, 80), (56, 52, 54), (130, 124, 124)
FIRE, FIRED, EMB, HOT = (240, 112, 36), (190, 60, 28), (255, 196, 72), (255, 240, 170)
BLOOD = (120, 24, 26)
RUNE = (255, 120, 50)

O = {}
# glow: (x, y within sprite, radius in px, rgb) -> drawn as an additive light on the map
O['bones'] = dict(name='Bone pile', cat='Decor', grid=[
    "....bb..........",
    "...bBBb.bb......",
    ".bBkBkBbBBb..b..",
    "bBBBBBBBBkBb.Bb.",
    ".bBBbBBBBBBBBBBb",
    "..bb.BBb.bBBbb..",
], cmap=dict(B=BONE, b=BONED, k=(40, 26, 24)))

O['spike'] = dict(name='Impaling spike', cat='Decor', grid=[
    "....S....",
    "...BSB...",
    "..BBBBB..",
    "..BkBkB..",
    "..BBBBB..",
    "...BbB...",
    "....S....",
    "....S....",
    "....s....",
    "....S....",
    "....s....",
    "...rSs...",
    "..rrSss..",
    ".rrrsssr.",
], cmap=dict(S=IRONL, s=IROND, B=BONE, b=BONED, k=(40, 26, 24), r=(70, 54, 52)))

O['chains'] = dict(name='Hanging chains', cat='Decor', grid=[
    "IIIIIIIIIIIIII",
    "II..........II",
    "I.c...C..c..I.",
    "I.C...c..C..I.",
    "I.c...C..c..I.",
    "I.C...c..C..I.",
    "I.c...H..c..I.",
    "I.C......C..I.",
    "I.H......c..I.",
    "I........H..I.",
    "I...........I.",
    "I...........I.",
    "I...........I.",
    "II.........II.",
], cmap=dict(I=(70, 54, 52), C=IRONL, c=IROND, H=(170, 170, 176)))

O['gibbet'] = dict(name='Gibbet cage', cat='Decor', grid=[
    "IIIIIIIII.....",
    "I.......I.....",
    "I.......c.....",
    "I......CCC....",
    "I.....CB.BC...",
    "I.....CkBkC...",
    "I.....CBBBC...",
    "I.....C.B.C...",
    "I.....CbBbC...",
    "I.....C.B.C...",
    "I.....C.b.C...",
    "I......CCC....",
    "I.............",
    "I.............",
    "I.............",
    "I.............",
    "rr............",
], cmap=dict(I=(70, 54, 52), C=IRON, c=IROND, B=BONE, b=BONED, k=(40, 26, 24), r=(60, 48, 46)))

O['shards'] = dict(name='Obsidian shards', cat='Decor', grid=[
    ".....L.........",
    ".....LO........",
    "....LOO....L...",
    "....LOd...LO...",
    "..L.LOd...LOd..",
    "..LOLOdd.LOOd..",
    ".LOdLOOdLLOOd..",
    ".LOdLOOdLOOdd..",
    "LOOddOdddOOdd..",
], cmap=dict(L=OBSL, O=OBS, d=OBSD))

O['vent'] = dict(name='Sulfur vent', cat='Decor', grid=[
    "...yyyyyy...",
    "..yYYYYYYy..",
    ".yYYkkkkYYy.",
    "yYYkKKKKkYYy",
    "yYYkKKKKkYYy",
    ".yYYkkkkYYy.",
    "..yyYYYYyy..",
], cmap=dict(Y=(220, 200, 80), y=(170, 150, 56), k=(80, 64, 40), K=(40, 30, 26)),
    smoke=(6, 3, (230, 220, 150)))

O['statue'] = dict(name='Demon statue', cat='Decor', grid=[
    "..h.......h...",
    "..hh.....hh...",
    "...hSSSSSh....",
    "....SeSSeS....",
    "....SSSSSS....",
    "W....SSSS....W",
    "WW.SSSSSSSS.WW",
    "WwWSSsSSsSSWwW",
    "WwwSS.SSS.SSwW",
    ".WwSS.SSS.SSW.",
    "..W...SsS...W.",
    "......S.S.....",
    ".....SS.SS....",
    "..PPPPPPPPPP..",
    "..PpppppppppP.",
    "..PPPPPPPPPP..",
], cmap=dict(h=(150, 140, 136), S=(120, 112, 112), s=(90, 84, 84), e=(255, 80, 40), W=(80, 74, 76), w=(104, 98, 98),
             P=(96, 84, 82), p=(70, 60, 60)))

O['throne'] = dict(name='Infernal throne', cat='Decor', grid=[
    "..h..........h..",
    "..hh.OOOOOO.hh..",
    "...hOOOOOOOOh...",
    "...OOLLLLLLOO...",
    "...OLrrrrrrLO...",
    "...OLrrrrrrLO...",
    "...OLrrrrrrLO...",
    "..BOLrrrrrrLOB..",
    "..BOOOOOOOOOOB..",
    "..BOrrrrrrrrOB..",
    "..BOOOOOOOOOOB..",
    "...OO......OO...",
    "..GGGGGGGGGGGG..",
    "..GgggggggggggG.",
], cmap=dict(h=BONE, O=OBS, L=OBSL, r=(150, 30, 34), B=BONE, G=(90, 70, 66), g=(66, 50, 48)))

O['anvil'] = dict(name='Hell-forge anvil', cat='Decor', grid=[
    ".IIIIIIIIIIII..",
    "IIlllllllllIIII",
    ".IIIIIIIIIIIIII",
    "....iIIIIi.....",
    ".....IIII......",
    "....iIIIIi.....",
    "...IIIIIIII....",
], cmap=dict(I=IRON, i=IROND, l=(255, 150, 60)),
    glow=(6, 1, 10, (255, 120, 40)))

O['sigil'] = dict(name='Floor sigil', cat='Decor', flat=True, grid=[
    ".....rrrrrr.....",
    "...rr......rr...",
    "..r...r..r...r..",
    ".r.....rr.....r.",
    ".r..r.rrrr.r..r.",
    "r....rr..rr....r",
    "r...r.r..r.r...r",
    "r..r..r..r..r..r",
    "r..r..r..r..r..r",
    "r...r.r..r.r...r",
    "r....rr..rr....r",
    ".r..r.rrrr.r..r.",
    ".r.....rr.....r.",
    "..r...r..r...r..",
    "...rr......rr...",
    ".....rrrrrr.....",
], cmap=dict(r=RUNE), glow=(8, 8, 14, (255, 90, 40)))

# ---------------------------------------------------------------- lights
O['brazier'] = dict(name='Hellfire brazier', cat='Lights', grid=[
    "....f..F..f...",
    "...FfF.fF.Ff..",
    "..FfhfFfhfFfF.",
    ".IIIIIIIIIIII.",
    "..iIIIIIIIIi..",
    "...iIIIIIIi...",
    ".....iIIi.....",
    "......II......",
    ".....I..I.....",
    "....I....I....",
    "...II....II...",
], cmap=dict(F=FIRE, f=EMB, h=HOT, I=IRON, i=IROND), glow=(7, 2, 40, (255, 120, 40)))

O['fissure'] = dict(name='Lava fissure', cat='Lights', flat=True, grid=[
    "kk..............",
    ".kOk............",
    "..kOOk.....kk...",
    "...kOYOk..kOOk..",
    "....kOYOkkOYOk..",
    ".....kOYYOOk....",
    "......kOOk..kk..",
    ".......kOOk.kOk.",
    "........kOOkOk..",
    ".........kkOk...",
    "...........k....",
], cmap=dict(k=(34, 26, 28), O=(230, 90, 30), Y=(255, 210, 90)), glow=(8, 5, 30, (255, 100, 30)))

O['soullantern'] = dict(name='Soul lantern', cat='Lights', grid=[
    "....II....",
    "...I..I...",
    "..IIIIII..",
    "..IgGGgI..",
    "..IGWWGI..",
    "..IGWWGI..",
    "..IgGGgI..",
    "..IIIIII..",
    "....II....",
    "....II....",
    "....II....",
    "....II....",
    "...IIII...",
], cmap=dict(I=IROND, G=(120, 230, 140), g=(70, 170, 100), W=(220, 255, 220)), glow=(4, 4, 34, (110, 230, 130)))

# ---------------------------------------------------------------- interact
O['hellgate'] = dict(name='Hellgate', cat='Interact', grid=[
    "........hh............hh........",
    ".........hhOOOOOOOOOOhh.........",
    ".......OOOOLLLLLLLLLLOOOO.......",
    ".....OOOLLLrrrrrrrrrrLLLOOO.....",
    "....OOLLrrRRRRRRRRRRRRrrLLOO....",
    "...OOLrrRRRyyyyyyyyyyRRRrrLOO...",
    "...OLrRRRyyyYYYYYYYYyyyRRRrLO...",
    "..OOLrRRyyYYYWWWWWWYYYyyRRrLOO..",
    "..OLrRRyyYYWWWWWWWWWWYYyyRRrLO..",
    "..OLrRRyYYWWWWWWWWWWWWYYyRRrLO..",
    "..OLrRRyYYWWWWWWWWWWWWYYyRRrLO..",
    "..OLrRRyYYWWWWWWWWWWWWYYyRRrLO..",
    "..OLrRRyYYWWWWWWWWWWWWYYyRRrLO..",
    "..OLrRRyYYWWWWWWWWWWWWYYyRRrLO..",
    "..OLrRRyYYWWWWWWWWWWWWYYyRRrLO..",
    ".OOOOOOOOOOOOOOOOOOOOOOOOOOOOOO.",
    "OOLLLLLLLLLLLLLLLLLLLLLLLLLLLLOO",
], cmap=dict(h=BONE, O=OBS, L=OBSL, r=(120, 24, 26), R=(190, 40, 30), y=(230, 90, 30), Y=(255, 160, 50),
             W=(255, 220, 120)), glow=(16, 9, 40, (255, 110, 40)))

O['circle'] = dict(name='Summoning circle', cat='Interact', flat=True, grid=[
    "........RRRRRRRR........",
    ".....RRR........RRR.....",
    "...RR....r....r....RR...",
    "..R.....rr....rr.....R..",
    ".R...rrrrrrrrrrrrrr...R.",
    ".R....r..........r....R.",
    "R......r........r......R",
    "R...r...r......r...r...R",
    "R...rr...r....r...rr...R",
    "R....rr...r..r...rr....R",
    "R.....rr...rr...rr.....R",
    "R......rr.rrrr.rr......R",
    ".R......rrr..rrr......R.",
    ".R.......r....r.......R.",
    "..R..................R..",
    "...RR..............RR...",
    ".....RRR........RRR.....",
    "........RRRRRRRR........",
], cmap=dict(R=(200, 40, 34), r=(230, 80, 40)), glow=(12, 9, 26, (255, 60, 40)), candles=True)

O['geyser'] = dict(name='Fire geyser plate', cat='Interact', flat=True, grid=[
    "PPPPPPPPPPPPPP",
    "PpppppppppppPP",
    "Pp.kk.kk.kk.PP",
    "Pp.kK.kK.kK.PP",
    "Pp..........PP",
    "Pp.kk.kk.kk.PP",
    "Pp.kK.kK.kK.PP",
    "Pp..........PP",
    "Pp.kk.kk.kk.PP",
    "Pp.kK.kK.kK.PP",
    "PPPPPPPPPPPPPP",
], cmap={'P': (100, 86, 84), 'p': (130, 116, 112), '.': (70, 58, 58), 'k': (40, 30, 30), 'K': (255, 120, 40)},
    solid_dots=True)

O['keg'] = dict(name='Brimstone keg', cat='Interact', grid=[
    "...wwwwww...",
    "..WWWWWWWW..",
    ".WWWWwwWWWW.",
    ".IIIIIIIIII.",
    ".WWWYYYYWWW.",
    ".WWYkYYkYWW.",
    ".WWWYYYYWWW.",
    ".WWWWYYWWWW.",
    ".IIIIIIIIII.",
    ".WWWWWWWWWW.",
    "..WWWWWWWW..",
], cmap=dict(W=(96, 50, 40), w=(70, 36, 30), I=IROND, Y=(230, 200, 70), k=(96, 50, 40)), fuse=True)

ORDER = ['bones', 'spike', 'chains', 'gibbet', 'shards', 'vent', 'statue', 'throne', 'anvil', 'sigil',
         'brazier', 'fissure', 'soullantern', 'hellgate', 'circle', 'geyser', 'keg']


def sprite(k):
    t = O[k]
    g = t['grid']
    if t.get('solid_dots'):
        # '.' is a real colour here
        cm = {kk: v for kk, v in t['cmap'].items()}
        g = [r.replace('.', ',') for r in g]
        cm[','] = cm.pop('.')
        return render(g, cm)
    im = render(g, t['cmap'])
    if t.get('flat'):
        # flat floor marks: no outline, slightly transparent
        import numpy as np
        from PIL import Image
        a = np.array(im)
        a[(a[:, :, :3] == (40, 26, 24)).all(2)] = 0
        a[:, :, 3] = (a[:, :, 3] > 0) * 230
        im = Image.fromarray(a)
    return im
