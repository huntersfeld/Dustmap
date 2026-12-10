"""Design mockups for the brimstone set (sample map, terrain swatches, objects sheet). Reference art only: the app's
own terrain and object drawing lives in app/dustmap_src.html. Run build_hell_enemies.py first (it uses the token sheets)."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'npcs'))
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from palette import outline
import hell_terrain as T
import hell_objects as HO

ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.environ.get('HELL_MOCK_OUT', os.path.join(ROOT, 'per_character', 'hell_mockups'))
SH = os.path.join(ROOT, 'game_ready', 'hell', 'sheets')
os.makedirs(OUT, exist_ok=True)
SQ = 16
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
font = lambda n: ImageFont.truetype(FONT, n)
INK = (236, 214, 190)


# ------------------------------------------------------------------ citadel buildings
def spire(w=3, h=3, seed=0):
    """Obsidian spire seen from above at an angle: pyramid roof, front wall with a glowing door."""
    PW, PH = w * SQ - 4, h * SQ - 4
    roofh = PH - 12
    im = Image.new('RGBA', (PW, PH), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    # front wall
    d.rectangle([1, roofh - 2, PW - 2, PH - 1], fill=(38, 30, 42))
    for x in range(3, PW - 3, 5):
        d.line([x, roofh, x, PH - 2], fill=(30, 24, 34))
    cx = PW // 2
    d.rectangle([cx - 3, PH - 9, cx + 3, PH - 1], fill=(255, 120, 40))
    d.rectangle([cx - 2, PH - 8, cx + 2, PH - 1], fill=(255, 200, 90))
    d.rectangle([4, roofh + 3, 6, roofh + 6], fill=(230, 80, 36)); d.rectangle([PW - 7, roofh + 3, PW - 5, roofh + 6], fill=(230, 80, 36))
    # pyramid roof: four facets to a peak
    px, py = cx, roofh // 2
    d.polygon([(0, 0), (PW - 1, 0), (px, py)], fill=(70, 58, 82))
    d.polygon([(0, 0), (0, roofh), (px, py)], fill=(56, 46, 66))
    d.polygon([(PW - 1, 0), (PW - 1, roofh), (px, py)], fill=(40, 32, 48))
    d.polygon([(0, roofh), (PW - 1, roofh), (px, py)], fill=(48, 38, 56))
    for a, b in [((0, 0), (px, py)), ((PW - 1, 0), (px, py)), ((0, roofh), (px, py)), ((PW - 1, roofh), (px, py))]:
        d.line([a, b], fill=(104, 90, 124))
    d.rectangle([px - 1, py - 1, px + 1, py + 1], fill=(255, 196, 72))
    # bone horns at the corners
    for x, y in [(0, 0), (PW - 3, 0)]:
        d.rectangle([x, y, x + 2, y + 2], fill=(232, 224, 200))
    return outline(im)


def forge(w=4, h=3):
    PW, PH = w * SQ - 4, h * SQ - 4
    im = Image.new('RGBA', (PW, PH), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    roofh = PH - 10
    d.rectangle([0, 0, PW - 1, roofh], fill=(58, 48, 54))
    for y in range(2, roofh, 4):
        d.line([0, y, PW - 1, y], fill=(48, 40, 46))
    d.rectangle([0, roofh, PW - 1, PH - 1], fill=(40, 32, 38))
    d.rectangle([6, roofh + 2, PW - 7, PH - 2], fill=(200, 60, 24))
    d.rectangle([8, roofh + 3, PW - 9, PH - 3], fill=(255, 170, 60))
    d.rectangle([PW - 12, 2, PW - 5, 9], fill=(30, 24, 28))
    return outline(im)


def cage(w=2, h=2):
    PW, PH = w * SQ - 4, h * SQ - 4
    im = Image.new('RGBA', (PW, PH), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, PW - 1, PH - 1], outline=(84, 78, 80))
    for x in range(0, PW, 4):
        d.line([x, 0, x, PH - 1], fill=(110, 104, 104))
    d.rectangle([0, 0, PW - 1, 2], fill=(56, 52, 54))
    d.rectangle([PW // 2 - 3, PH // 2 - 1, PW // 2 + 2, PH // 2 + 5], fill=(232, 224, 200))
    d.rectangle([PW // 2 - 2, PH // 2 + 1, PW // 2 - 2, PH // 2 + 1], fill=(40, 26, 24))
    d.rectangle([PW // 2 + 1, PH // 2 + 1, PW // 2 + 1, PH // 2 + 1], fill=(40, 26, 24))
    return outline(im)


# ------------------------------------------------------------------ helpers
def shadow(base, x, y, w):
    """soft translucent shadow ellipse (drawn into the float image)"""
    H, W = base.shape[:2]
    for yy in range(int(y - 2), int(y + 3)):
        for xx in range(int(x - w), int(x + w) + 1):
            if 0 <= xx < W and 0 <= yy < H and ((xx - x) / w) ** 2 + ((yy - y) / 2.6) ** 2 <= 1:
                base[yy, xx] *= 0.72


def blit(base, im, x, y):
    """alpha-blend an RGBA sprite into the float image, top-left at (x, y)"""
    a = np.array(im).astype(float)
    H, W = base.shape[:2]
    h, w = a.shape[:2]
    x0, y0 = max(0, x), max(0, y); x1, y1 = min(W, x + w), min(H, y + h)
    if x1 <= x0 or y1 <= y0:
        return
    s = a[y0 - y:y1 - y, x0 - x:x1 - x]
    al = s[:, :, 3:4] / 255
    base[y0:y1, x0:x1] = base[y0:y1, x0:x1] * (1 - al) + s[:, :, :3] * al


def place_obj(img, k, cx, cy, glows):
    """cx, cy = map px of the object's base centre"""
    t = HO.O[k]; im = HO.sprite(k)
    w, h = im.size
    if not t.get('flat'):
        shadow(img, cx + 1, cy - 1, max(3, w / 2.4))
    x, y = int(cx - w / 2), int(cy - h + 1) if not t.get('flat') else int(cy - h / 2)
    blit(img, im, x, y)
    if 'glow' in t:
        gx, gy, r, rgb = t['glow']; glows.append((x + gx + 1, y + gy + 1, r, rgb))
    if t.get('candles'):
        for dx, dy in [(-10, -7), (10, -7), (-11, 6), (11, 6), (0, 11)]:
            img[cy + dy - 1:cy + dy + 2, cx + dx] = [232, 222, 200]
            img[cy + dy - 2, cx + dx] = [255, 210, 90]
            glows.append((cx + dx, cy + dy - 2, 9, (255, 170, 70)))
    if t.get('fuse'):
        img[y - 1, x + w // 2 + 1] = [200, 170, 120]; img[y - 2, x + w // 2 + 2] = [255, 200, 80]
    if 'smoke' in t:
        sx, sy, c = t['smoke']
        for i in range(6):
            px, py = x + sx + int(np.sin(i) * 2), y + sy - 2 - i * 2
            if 0 <= py:
                img[py, px] = img[py, px] * 0.5 + np.array(c) * 0.5


def token_frame(key, v=None, f=0):
    import glob
    p = glob.glob(os.path.join(SH, f"hell_{key}{'' if v is None else '_' + v}_idle_*_sheet.png"))[0]
    sh = Image.open(p); s = sh.size[1]
    return sh.crop((f * s, 0, f * s + s, s))


def place_token(img, key, sx, sy, v=None, f=0):
    """sx, sy: square coordinates of the token's standing square (centre)"""
    fr = token_frame(key, v, f); s = fr.size[0]
    cx, cy = sx * SQ + SQ // 2 + (SQ // 2 if s == 64 else 0), sy * SQ + SQ // 2 + 7 + (SQ // 2 if s == 64 else 0)
    shadow(img, cx, cy - 1, 6 if s == 32 else 13)
    blit(img, fr, int(cx - s / 2), int(cy - s + 1))


def finish(img, glows, lava=None, pit=None, grid=True):
    for x, y, r, rgb in glows:
        T.add_glow(img, x, y, r, rgb)
    if lava is not None:
        T.lava_glow(img, lava, pit)
    img = np.clip(img, 0, 255)
    if grid:
        H, W = img.shape[:2]
        img[::SQ, :] = img[::SQ, :] * 0.88 + 255 * 0.04
        img[:, ::SQ] = img[:, ::SQ] * 0.88 + 255 * 0.04
    return Image.fromarray(img.astype(np.uint8))


# ------------------------------------------------------------------ 1) sample scene
def scene():
    C, R = 36, 24; W, H = C * SQ, R * SQ
    lava = T.poly_mask(W, H, [[(-1, 8.5), (5, 9.5), (10, 12), (14, 15.5), (17, 19.5), (20, 25)]], width=4.2)
    lava |= T.poly_mask(W, H, [[(21, 6), (24, 6.5), (25, 9), (22, 10), (20, 8)]])   # pool in the plateau's lee
    road = T.poly_mask(W, H, [[(-1, 20), (6, 21), (12, 19.5), (19, 18), (26, 18.5), (30, 18)]], width=2.2)
    cit = T.poly_mask(W, H, [[(25, 13), (36, 12.5), (36, 24), (24, 24), (23.5, 18)]])
    pit = T.poly_mask(W, H, [[(2, 13), (7, 12.5), (8.5, 15), (6.5, 17.5), (2.5, 17), (1.5, 15)]])
    plateau = T.poly_mask(W, H, [[(9, -1), (36, -1), (36, 9), (30, 10.5), (26, 10.5), (19, 5), (13, 5), (9, 3)]])
    plateau = T.rough(plateau, 33, 4) & ~T.rough(lava, 13, 4)
    img, M = T.paint(W, H, dict(lava=lava, road=road, citadel=cit, pit=pit), plateau, seed=7)
    glows = []
    # citadel buildings
    for fn, sx, sy in [(spire, 27, 13), (spire, 31, 13), (forge, 31, 19), (cage, 26, 21)]:
        im = fn(); blit(img, im, sx * SQ + 2, sy * SQ + 2)
    glows += [(28.5 * SQ, 15.7 * SQ, 26, (255, 120, 40)), (32.5 * SQ, 15.7 * SQ, 26, (255, 120, 40)), (33 * SQ, 21.7 * SQ, 34, (255, 120, 40))]
    # bridge over the lava (existing bridge object, bone-and-iron recolour)
    bx0, bx1, by = 14 * SQ, 19 * SQ + 4, int(18.1 * SQ)
    for x in range(bx0, bx1):
        for y in range(by - 10, by + 11):
            edge = y in (by - 10, by + 10)
            plank = (x - bx0) % 4 == 0
            img[y, x] = [34, 22, 24] if edge else ([62, 44, 40] if plank else [96, 70, 58])
        img[by - 11, x] = [222, 212, 188] if x % 6 else [34, 22, 24]; img[by + 11, x] = [222, 212, 188] if x % 6 else [34, 22, 24]
    for x, y in [(bx0, by - 12), (bx1 - 2, by - 12), (bx0, by + 10), (bx1 - 2, by + 10)]:
        img[y:y + 3, x:x + 3] = [56, 52, 54]
    # objects
    objs = [('brazier', 25, 17), ('brazier', 25, 21), ('bones', 4, 20), ('bones', 20, 14), ('spike', 12, 17), ('spike', 12, 22),
            ('spike', 20, 21), ('shards', 15, 3), ('shards', 33, 4), ('vent', 6, 4), ('vent', 2, 6), ('statue', 22, 3),
            ('throne', 29, 4), ('chains', 34, 22), ('gibbet', 9, 15), ('soullantern', 8, 20), ('fissure', 3, 2),
            ('hellgate', 30, 2), ('circle', 17, 2), ('geyser', 22, 19), ('keg', 13, 21), ('keg', 14, 22),
            ('anvil', 29, 21), ('sigil', 4, 9) if False else ('sigil', 27, 19)]
    for k, sx, sy in objs:
        t = HO.O[k]
        cx = sx * SQ + SQ // 2
        cy = sy * SQ + SQ // 2 + (7 if not t.get('flat') else 0)
        if k == 'hellgate':
            cy = sy * SQ + 2 * SQ
        place_obj(img, k, cx, cy, glows)
    # tokens
    for key, sx, sy, v in [('imp', 18, 3, None), ('imp', 23, 8, 'b'), ('cultist', 16, 1, None), ('cultist', 19, 1, 'b'),
                           ('pitfiend', 28, 6, None), ('horned', 12, 7, None), ('carrion', 26, 4, None), ('brute', 32, 8, None),
                           ('hellhound', 9, 21, None), ('hellhound', 10, 19, 'b'), ('lemure', 4, 18, None), ('lemure', 2, 11, 'b'),
                           ('bonedevil', 23, 16, None), ('gunslinger', 21, 22, None), ('brute', 29, 17, 'b')]:
        place_token(img, key, sx, sy, v)
    return finish(img, glows, M['lava'], M['pit'])


# ------------------------------------------------------------------ 2) terrain swatches
def swatches():
    tiles = []
    C, R = 10, 7; W, H = C * SQ, R * SQ
    blank = np.zeros((H, W), bool)
    def one(name, sub, **kw):
        L = dict(lava=blank, road=blank, citadel=blank, pit=blank); raised = blank
        for k, v in kw.items():
            if k == 'raised': raised = v
            else: L[k] = v
        img, M = T.paint(W, H, L, raised, seed=11)
        glows = []
        if kw.get('citadel') is not None:
            blit(img, spire(), 3 * SQ + 2, 1 * SQ + 2)
            glows.append((4.5 * SQ, 3.7 * SQ, 26, (255, 120, 40)))
            blit(img, cage(), 7 * SQ + 2, 4 * SQ + 2)
        tiles.append((name, sub, finish(img, glows, M['lava'], M['pit'])))
    one('T1 Ash waste', 'base ground: embers, bone flecks')
    one('T2 Brimstone', 'raised: basalt top, glowing-crack cliff', raised=T.rough(T.poly_mask(W, H, [[(-1, -1), (11, -1), (11, 3), (6, 4.5), (2, 3.5), (-1, 4)]]), 3, 3))
    one('T3 Lava', 'black crust shore, scorched band, hot core', lava=T.poly_mask(W, H, [[(-1, 3), (4, 4), (11, 2.5)]], width=4.5))
    one('T6 Skull road', 'packed bone and skull cobbles', road=T.poly_mask(W, H, [[(-1, 4.5), (4, 3), (11, 3.5)]], width=2.4))
    one('T7 Infernal citadel', 'obsidian flagstones; fills with spires, cages, forges', citadel=T.poly_mask(W, H, [[(0.5, 0.5), (9.5, 0.5), (9.5, 6.5), (0.5, 6.5)]]))
    one('T8 Abyss pit', 'lowered: rock wall, red glow from below', pit=T.poly_mask(W, H, [[(1.5, 1.5), (8, 1), (9, 4), (7, 6), (2, 5.8), (1, 4)]]))
    Z = 3; gap = 12; top = 40; lab = 44
    Wd = 3 * (W * Z + gap) + gap; Hd = top + 2 * (H * Z + lab + gap)
    sheet = Image.new('RGB', (Wd, Hd), (40, 34, 38)); d = ImageDraw.Draw(sheet)
    d.text((gap, 8), 'Brimstone terrain', fill=INK, font=font(24))
    d.text((gap + 250, 14), '16 px squares at 3x, each tile 10 x 7 squares', fill=(170, 150, 140), font=font(15))
    for i, (n, s, im) in enumerate(tiles):
        x = gap + (i % 3) * (W * Z + gap); y = top + (i // 3) * (H * Z + lab + gap)
        sheet.paste(im.resize((W * Z, H * Z), Image.NEAREST), (x, y))
        d.text((x, y + H * Z + 4), n, fill=INK, font=font(17))
        d.text((x, y + H * Z + 25), s, fill=(170, 150, 140), font=font(13))
    return sheet


# ------------------------------------------------------------------ 3) objects sheet
def objects_sheet():
    Z = 5; cell = 40; gap = 4; top = 18; lab = 12
    groups = [(c, [k for k in HO.ORDER if HO.O[k]['cat'] == c]) for c in ('Decor', 'Lights', 'Interact')]
    cols = 6
    rows_ = sum((len(ks) + cols - 1) // cols for _, ks in groups)
    Wd = cols * (cell + gap) + gap + 30; Hd = top + rows_ * (cell + lab + gap) + len(groups) * 10
    blank = np.zeros((Hd, Wd), bool)
    img, _ = T.paint(Wd, Hd, dict(lava=blank, road=blank, citadel=blank, pit=blank), blank, seed=19)
    img *= 0.8
    glows = []; labels = []; heads = []
    y = top
    for cname, ks in groups:
        heads.append((cname, y)); y += 10
        for i, k in enumerate(ks):
            if i and i % cols == 0:
                y += cell + lab + gap
            x = 30 + gap + (i % cols) * (cell + gap)
            img[y:y + cell, x:x + cell] = img[y:y + cell, x:x + cell] * 1.25
            t = HO.O[k]
            cy = y + cell - 6 if not t.get('flat') else y + cell // 2
            place_obj(img, k, x + cell // 2, cy, glows)
            labels.append((t['name'], x + cell // 2, y + cell))
        y += cell + lab + gap
    im = finish(img, glows, grid=False)
    big = im.resize((Wd * Z, Hd * Z), Image.NEAREST); d = ImageDraw.Draw(big)
    d.text((gap * Z, 3 * Z), 'Brimstone objects', fill=INK, font=font(5 * Z))
    for n, yy in heads:
        d.text((gap * Z, (yy + 2) * Z), n, fill=(255, 170, 90), font=font(int(3.2 * Z)))
    for n, cx, yy in labels:
        fs = font(int(2.6 * Z)); tw = d.textlength(n, font=fs)
        d.text((cx * Z - tw / 2, (yy + 1) * Z), n, fill=INK, font=fs)
    return big


if __name__ == '__main__':
    s = scene(); s.resize((s.width * 3, s.height * 3), Image.NEAREST).save(os.path.join(OUT, 'hell_sample_map.png'))
    swatches().save(os.path.join(OUT, 'hell_terrain_swatches.png'))
    objects_sheet().save(os.path.join(OUT, 'hell_objects.png'))
    print('ok')
