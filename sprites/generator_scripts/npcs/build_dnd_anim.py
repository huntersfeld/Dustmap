"""Build idle animations for the D&D species x class tokens.
Run: python3 sprites/generator_scripts/npcs/build_dnd_anim.py
Outputs sprites/game_ready/dnd_species/: per-token 8-frame 32x32 sheets, a combined atlas + JSON
(same format as npcs_enemies_idle_atlas.json) and preview GIFs."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from PIL import Image, ImageDraw, ImageFont
import dnd

ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
OUT = os.environ.get('DND_ANIM_OUT', os.path.join(ROOT, 'game_ready', 'dnd_species'))
os.makedirs(os.path.join(OUT, 'sheets'), exist_ok=True)
N = dnd.NF

entries = []
for s in dnd.SPECIES_ORDER:
    for c in dnd.CLASS_ORDER:
        entries.append((s, c, dnd.anim_frames(s, c)))

atlas = Image.new('RGBA', (32 * N, 32 * len(entries)))
meta = {"frame_width": 32, "frame_height": 32, "frames_per_animation": N, "frame_duration_ms": 150,
        "fps": round(1000 / 150, 2), "pivot": {"x": 16, "y": 31, "note": "bottom-center, standing point"},
        "animations": {}}
for r, (s, c, frs) in enumerate(entries):
    aid = f'{s}_{c}_idle'
    sheet = Image.new('RGBA', (32 * N, 32))
    for i, f in enumerate(frs):
        sheet.alpha_composite(f, (32 * i, 0))
        atlas.alpha_composite(f, (32 * i, 32 * r))
    sheet.save(os.path.join(OUT, 'sheets', f'{aid}_32x32_sheet.png'))
    meta['animations'][aid] = {"atlas_row": r, "x": 0, "y": 32 * r, "frames": N, "loop": True, "group": "dnd",
                               "name": dnd.SPECIES[s]['name'], "variant": dnd.CLASSES[c]['name'],
                               "species": s, "class": c, "default": dnd.ICON[s] == c}
atlas.save(os.path.join(OUT, 'dnd_species_idle_atlas_32x32.png'))
json.dump(meta, open(os.path.join(OUT, 'dnd_species_idle_atlas.json'), 'w'), indent=2)

# preview GIF: the full species x class grid, animated, on the sand background
Z, FW, GAP, LW, TH = 4, 32, 4, 36, 10
cols, rows = dnd.CLASS_ORDER, dnd.SPECIES_ORDER
W = LW + len(cols) * (FW + GAP) + GAP
H = TH + len(rows) * (FW + GAP) + GAP
try:
    font = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', n)
    font(10)
except Exception:
    font = lambda n: ImageFont.load_default()
by = {(s, c): frs for s, c, frs in entries}
gif = []
for f in range(N):
    im = Image.new('RGBA', (W, H), (240, 202, 184))
    d = ImageDraw.Draw(im)
    for r, s in enumerate(rows):
        for ci, c in enumerate(cols):
            x, y = LW + GAP + ci * (FW + GAP), TH + GAP + r * (FW + GAP)
            d.rectangle([x, y, x + FW - 1, y + FW - 1], fill=(232, 190, 170))
            d.ellipse([x + 9, y + 29, x + 23, y + 33], fill=(212, 166, 154))
            im.alpha_composite(by[(s, c)][f], (x, y))
    big = im.resize((W * Z, H * Z), Image.NEAREST)
    d = ImageDraw.Draw(big)
    for ci, c in enumerate(cols):
        t = dnd.CLASSES[c]['name']
        x = (LW + GAP + ci * (FW + GAP) + FW / 2) * Z
        d.text((x - d.textlength(t, font=font(16)) / 2, 12), t, fill=(70, 44, 34), font=font(16))
    for r, s in enumerate(rows):
        d.text((10, (TH + GAP + r * (FW + GAP) + FW / 2) * Z - 10), dnd.SPECIES[s]['name'], fill=(70, 44, 34), font=font(17))
    gif.append(big.convert('RGB').quantize(colors=255, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE))
gif[0].save(os.path.join(OUT, 'dnd_species_idle_all.gif'), save_all=True, append_images=gif[1:], duration=150, loop=0)
print('wrote', OUT, len(entries), 'tokens')
