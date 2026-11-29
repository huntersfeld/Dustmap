"""Build the D&D species x class mockup sheets into sprites/mockups/dnd_species/.
Run from anywhere: python3 sprites/generator_scripts/npcs/build_dnd.py"""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from PIL import Image, ImageDraw, ImageFont
import dnd, townsfolk as TF
from palette import to_frame
from sheet import lineup

ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.environ.get('DND_MOCKUP_OUT', os.path.join(ROOT, 'mockups', 'dnd_species'))
os.makedirs(OUT, exist_ok=True)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
SAND, CELL, SHAD, INK, SUB = (240, 202, 184), (232, 190, 170), (212, 166, 154), (70, 44, 34), (130, 90, 70)


def font(n):
    try: return ImageFont.truetype(FONT, n)
    except Exception: return ImageFont.load_default()


def titled(img, title, sub):
    pad = 70
    im = Image.new('RGB', (img.width, img.height + pad), SAND)
    d = ImageDraw.Draw(im)
    d.text((36, 14), title, fill=INK, font=font(30))
    d.text((36 + d.textlength(title, font=font(30)) + 16, 24), sub, fill=SUB, font=font(18))
    im.paste(img.convert('RGB'), (0, pad))
    return im


# 1. full grid: species rows x class columns, with headers
Z, FW, GAP = 5, 32, 4
LW, TH = 34, 10              # row-label width / header height, in token pixels
cols, rows = dnd.CLASS_ORDER, dnd.SPECIES_ORDER
W = LW + len(cols) * (FW + GAP) + GAP
H = TH + len(rows) * (FW + GAP) + GAP
small = Image.new('RGBA', (W, H), SAND)
d = ImageDraw.Draw(small)
for r, s in enumerate(rows):
    for c, k in enumerate(cols):
        x, y = LW + GAP + c * (FW + GAP), TH + GAP + r * (FW + GAP)
        d.rectangle([x, y, x + FW - 1, y + FW - 1], fill=CELL)
        d.ellipse([x + 16 - 7, y + 29, x + 16 + 7, y + 33], fill=SHAD)
        small.alpha_composite(dnd.frame(s, k), (x, y))
big = small.resize((W * Z, H * Z), Image.NEAREST)
d = ImageDraw.Draw(big)
for c, k in enumerate(cols):
    t = dnd.CLASSES[k]['name']
    x = (LW + GAP + c * (FW + GAP) + FW / 2) * Z
    d.text((x - d.textlength(t, font=font(20)) / 2, 18), t, fill=INK, font=font(20))
for r, s in enumerate(rows):
    t = dnd.SPECIES[s]['name']
    y = (TH + GAP + r * (FW + GAP) + FW / 2) * Z
    d.text((16, y - 12), t, fill=INK, font=font(22))
titled(big, 'D&D species x class', '9 species (rows), 13 classes as the variants (columns); static 32x32 tokens at 5x'
       ).save(f'{OUT}/dnd_species_by_class.png')

# 2. section lineup: one iconic pick per species (what the section shows before you choose a class)
ICON = dict(human='paladin', elf='ranger', dwarf='fighter', halfling='rogue', gnome='artificer',
            halforc='barbarian', halfelf='bard', tiefling='warlock', dragonborn='sorcerer')
fr = [dnd.frame(s, ICON[s]) for s in rows]
lb = [dnd.SPECIES[s]['name'] for s in rows]
titled(lineup(fr, lb, 9, Z=6), 'D&D species', 'section lineup, each shown in one class; 32x32 tokens at 6x'
       ).save(f'{OUT}/dnd_species_lineup.png')

# 3. scale check next to the party cowboys and townsfolk on the 16 px grid
party = Image.open(os.path.join(ROOT, 'game_ready', 'all_cowboys_idle_atlas_32x32.png')).convert('RGBA')
cast = [party.crop((0, 0, 32, 32)), party.crop((0, 96, 32, 128)), to_frame(TF.sprite('miner'))]
cast += [dnd.frame(s, ICON[s]) for s in rows]
W2, H2 = 16 * (len(cast) * 2 + 1), 16 * 4
sc = Image.new('RGBA', (W2, H2), (232, 196, 150, 255)); d = ImageDraw.Draw(sc)
for x in range(0, W2, 16): d.line([(x, 0), (x, H2)], fill=(214, 176, 132))
for y in range(0, H2, 16): d.line([(0, y), (W2, y)], fill=(214, 176, 132))
for i, f in enumerate(cast):
    cx, cy = 16 + 32 * i + 8, 16 * 2 + 8
    d.ellipse([cx - 6, cy - 2, cx + 6, cy + 2], fill=(196, 150, 110))
    sc.alpha_composite(f, (cx - 16, cy - 31))
titled(sc.resize((W2 * 5, H2 * 5), Image.NEAREST), 'Scale check',
       'two cowboys + miner, then the 9 species, on the 5 ft grid (16 px squares), 5x').save(f'{OUT}/dnd_scale_check.png')

# 4. static atlas: one row per species, one column per class (frame 0 only)
atlas = Image.new('RGBA', (32 * len(cols), 32 * len(rows)))
meta = {"frame_width": 32, "frame_height": 32, "pivot": {"x": 16, "y": 31, "note": "bottom-center, standing point"},
        "status": "static mockups (frame 0 only, no animation yet)", "sprites": {}}
for r, s in enumerate(rows):
    for c, k in enumerate(cols):
        atlas.alpha_composite(dnd.frame(s, k), (c * 32, r * 32))
        meta['sprites'][f'{s}_{k}'] = {"species": s, "class": k, "x": c * 32, "y": r * 32}
atlas.save(f'{OUT}/dnd_static_atlas_32x32.png')
json.dump(meta, open(f'{OUT}/dnd_static_atlas.json', 'w'), indent=2)
print('wrote', OUT)
