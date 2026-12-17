"""Idle animations for the hell (brimstone) enemy tokens, and their preview sheets.
Run: python3 sprites/generator_scripts/hell/build_hell_enemies.py
Writes sprites/game_ready/hell/: per-token 8-frame sheets (32x32, or 64x64 for Large tokens), an atlas JSON
that app/build_dustmap.py reads, and preview GIFs/PNGs."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'npcs'))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from animate import frames, part, B, HAT, LAG, TAIL, SWAY, Z0, N, put
import hell_enemies as HE

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.environ.get('HELL_ANIM_OUT', os.path.join(ROOT, 'game_ready', 'hell'))
os.makedirs(OUT, exist_ok=True)
HOVER = [0, 0, -1, -1, -1, -1, 0, 0]
FLAP = [0, -1, -1, 0, 1, 1, 0, 0]
add = lambda a, b: [x + y for x, y in zip(a, b)]
LATE = [0, 0, 0, 1, 1, 1, 0, 0]   # hanging parts sink a frame late and rise with the body: they overlap, never gap
TIP = add(B, [0, 0, -1, -1, -1, 0, 0, 0])   # wing tips: ride the body, lifted 1 px for a shrug (always touching)


def flicker(grid, chars, f, seed=1, lo='f', hi='F'):
    """Flames: each flame pixel flips between its two shades, tips blink off on some frames."""
    out = []
    for y, r in enumerate(grid):
        for x, ch in enumerate(r):
            if ch in chars:
                h = (x * 73 + y * 151 + seed * 37 + f * 29) % 11
                above = y == 0 or grid[y - 1][x] not in chars if x < len(grid[y - 1]) else True
                if above and h < 3:
                    out.append((x, y, '.'))
                elif h < 5:
                    out.append((x, y, lo if ch == hi else hi))
    return out


def glow(a, x, y, rgb, r=2, al=90):
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if 0 < dx * dx + dy * dy <= r * r:
                put(a, x + dx, y + dy, tuple(rgb) + (al,))


S = {}


def _imp():
    wingL = part('wingL', lambda x, y, c: c in 'Ww' and x <= 4, Z0, add(HOVER, FLAP), z=1)
    wingR = part('wingR', lambda x, y, c: c in 'Ww' and x >= 11, Z0, add(HOVER, FLAP), z=1)
    tail = part('tail', lambda x, y, c: c == 'T', Z0, HOVER, z=2)
    body = part('body', lambda x, y, c: True, Z0, HOVER, z=3)
    return dict(parts=[wingL, wingR, tail, body])


def _lemure():
    ps = [part('top', lambda x, y, c: y <= 5, Z0, [0, 0, 1, 1, 1, 1, 0, 0], z=3),
          part('mid', lambda x, y, c: y <= 9, Z0, [0, 0, 0, 1, 1, 0, 0, 0], z=2),
          part('rest', lambda x, y, c: True, z=1)]

    def fx(f, a, off):   # slow drip falling from its belly
        ox, oy = off['rest']
        k = f % 4
        put(a, 4 + ox, 11 + oy + k // 2, (140, 70, 66, 220))
        put(a, 11 + ox, 11 + oy + ((f + 2) % 4) // 2, (140, 70, 66, 220))
    return dict(parts=ps, fx=fx, patch=lambda f: [(5, 2, 'X'), (9, 2, 'X')] if f == 6 else [])


def _hellhound():
    g = HE.E['hellhound']['grid']
    ps = [part('head', lambda x, y, c: x <= 3 or (y <= 3 and x <= 5), Z0, B, z=4),
          part('tail', lambda x, y, c: x >= 17 and y <= 6, Z0, B, z=2),
          part('body', lambda x, y, c: y <= 7, Z0, B, z=3),
          part('legs', lambda x, y, c: True, z=1)]

    def fx(f, a, off):   # smoke and embers puff from its jaws
        ox, oy = off['head']
        if f in (2, 3, 4, 5):
            k = f - 2
            put(a, 1 + ox - k, 5 + oy - k // 2, (255, 150, 60, 200 - 40 * k))
            put(a, 0 + ox - k, 4 + oy - k, (120, 110, 110, 150 - 30 * k))
            put(a, -1 + ox - k, 5 + oy - k, (120, 110, 110, 110 - 20 * k))
    return dict(parts=ps, patch=lambda f: flicker(g, 'Ff', f), fx=fx)


def _brute():
    ps = [part('fists', lambda x, y, c: y >= 17 and (x <= 3 or x >= 18), Z0, LATE, z=4),
          part('tailtip', lambda x, y, c: c == 'T', [0, 0, 0, 1, 1, 0, 0, 0], LATE, z=1),
          part('tail', lambda x, y, c: c == 'b' and x >= 19 and y >= 15, Z0, LATE, z=1),
          part('body', lambda x, y, c: y <= 17, Z0, B, z=3),
          part('legs', lambda x, y, c: True, z=2)]

    def fx(f, a, off):   # hot snort from the nostrils
        ox, oy = off['body']
        if f in (4, 5, 6):
            k = f - 4
            for x in (9, 12):
                put(a, x + ox + (-1 if x == 9 else 1) * k, 10 + oy + k, (150, 140, 140, 170 - 50 * k))
    return dict(parts=ps, fx=fx)


def _carrion():
    shrug = [0, 0, -1, -1, -1, 0, 0, 0]
    ps = [part('tipL', lambda x, y, c: c in 'Ff' and x <= 1, Z0, TIP, z=1),
          part('tipR', lambda x, y, c: c in 'Ff' and x >= 22, Z0, TIP, z=1),
          part('head', lambda x, y, c: y <= 8 and c in 'PYb', [0, 0, 0, 1, 1, 0, -1, -1], HAT, z=5),
          part('body', lambda x, y, c: y <= 17, Z0, B, z=3),
          part('legs', lambda x, y, c: True, z=2)]
    return dict(parts=ps)


def _bonedevil():
    sway = [0, 0, 1, 1, 1, 0, 0, 0]
    ps = [part('tailtop', lambda x, y, c: c in 'Tk' and y <= 3, [0, 0, 0, 1, 1, 0, 0, 0], B, z=5),
          part('tail', lambda x, y, c: c in 'Tk' and y <= 9, Z0, B, z=5),
          part('body', lambda x, y, c: y <= 13, Z0, B, z=3),
          part('legs', lambda x, y, c: True, z=2)]

    def fx(f, a, off):
        ox, oy = off['tail']
        if f in (3, 4):   # venom bead on the stinger
            put(a, 14 + ox, 4 + oy, (120, 220, 90, 230))
    return dict(parts=ps, fx=fx)


def _cultist():
    hand = part('hand', lambda x, y, c: x >= 15 and 8 <= y <= 10, Z0, LATE, z=4)
    ps = [hand, part('body', lambda x, y, c: y <= 10, Z0, B, z=3), part('robe', lambda x, y, c: True, z=1)]

    def fx(f, a, off):   # candle flame flickers, with a small halo
        ox, oy = off['hand']
        lean = [0, 0, 1, 0, 0, -1, 0, 0][f]
        put(a, 17 + ox + lean, 7 + oy, (255, 226, 120, 255))
        put(a, 17 + ox, 6 + oy - (f % 2), (255, 160, 60, 220))
        glow(a, 17 + ox, 7 + oy, (255, 200, 110), r=2, al=60 if f % 3 else 90)
    return dict(parts=ps, fx=fx)


def _gunslinger():
    g = HE.E['gunslinger']['grid']
    ps = [part('flames', lambda x, y, c: c in 'Ff', Z0, HAT, z=6),
          part('hat', lambda x, y, c: y <= 5, Z0, HAT, z=5),
          part('gun', lambda x, y, c: x >= 16 and 15 <= y <= 16, Z0, LATE, z=4),
          part('tailL', lambda x, y, c: y >= 17 and c in 'Cc' and x < 11, [-t for t in TAIL], z=1),
          part('tailR', lambda x, y, c: y >= 17 and c in 'Cc' and x >= 11, TAIL, z=1),
          part('body', lambda x, y, c: y <= 16, Z0, B, z=3),
          part('legs', lambda x, y, c: True, z=2)]

    def fx(f, a, off):   # embers rising off the hat brim
        ox, oy = off['hat']
        for i, (x, y) in enumerate([(4, 3), (17, 3), (10, -1)]):
            k = (f + i * 3) % 8
            if k < 4:
                put(a, x + ox + (k % 2), y + oy - k, (255, 170, 70, 230 - 50 * k))
    return dict(parts=ps, patch=lambda f: flicker(g, 'Ff', f, seed=3), fx=fx)


def _pitfiend():
    shrug = [0, 0, -1, -1, -1, 0, 0, 0]
    ps = [part('tipL', lambda x, y, c: c in 'Ww' and x <= 3, Z0, TIP, z=1),
          part('tipR', lambda x, y, c: c in 'Ww' and x >= 40, Z0, TIP, z=1),
                    part('head', lambda x, y, c: y <= 11 and c not in 'Ww', Z0, HAT, z=5),
          part('fists', lambda x, y, c: y >= 27 and (x <= 14 or x >= 29), Z0, LATE, z=4),
          part('body', lambda x, y, c: y <= 29, Z0, B, z=3),
          part('legs', lambda x, y, c: True, z=2)]

    def fx(f, a, off):   # embers drift up off the shoulders
        ox, oy = off['body']
        for i, (x, y) in enumerate([(12, 12), (31, 12), (16, 11), (27, 11)]):
            k = (f + i * 2) % 8
            if k < 5:
                put(a, x + ox + (k % 2), y + oy - k, (255, 170, 70, 220 - 40 * k))
    return dict(parts=ps, fx=fx)


def _horned():
    ps = [part('tipL', lambda x, y, c: c in 'Ww' and x <= 1, Z0, TIP, z=1),
          part('tipR', lambda x, y, c: c in 'Ww' and x >= 38, Z0, TIP, z=1),
          part('fork', lambda x, y, c: c in 'Ss', Z0, B, z=4),
          part('head', lambda x, y, c: y <= 11 and c not in 'WwSs', Z0, HAT, z=5),
          part('tail', lambda x, y, c: c in 'Tb' and x <= 6, [0, 0, 0, -1, -1, 0, 0, 0], z=1),
          part('body', lambda x, y, c: y <= 24 and not (c in 'T'), Z0, B, z=3),
          part('legs', lambda x, y, c: True, z=2)]

    def fx(f, a, off):   # a glint runs down the fork's tines; embers off the horns
        ox, oy = off['body']
        if f in (1, 2):
            put(a, 32 + ox + (f - 1) * 2, 1 + oy, (255, 252, 236))
        k = f % 4
        put(a, 9 + ox, 3 + oy - k, (255, 170, 70, 200 - 45 * k))
    return dict(parts=ps, fx=fx)


def _golem():
    g = HE.E['golem']['grid']
    ps = [part('head', lambda x, y, c: y <= 9 and 14 <= x <= 29, Z0, HAT, z=5),
          part('fists', lambda x, y, c: y >= 25 and (x <= 9 or x >= 34), Z0, LATE, z=4),
          part('body', lambda x, y, c: y <= 26, Z0, B, z=3),
          part('legs', lambda x, y, c: True, z=2)]

    def patch(f):   # magma seams shimmer pixel by pixel; the chest core flares white on the in-breath
        out = []
        for y, r in enumerate(g):
            for x, ch in enumerate(r):
                if ch in 'Ll':
                    h = (x * 73 + y * 151 + f * 29) % 9
                    if h < 2:
                        out.append((x, y, 'l' if ch == 'L' else 'c'))
                    elif h == 2:
                        out.append((x, y, 'L' if ch == 'l' else 'o'))
                    elif ch == 'l' and 12 <= y <= 17 and f in (3, 4):
                        out.append((x, y, 'c'))
        return out

    def fx(f, a, off):   # lava drips off the knuckles; sparks rise off the shoulders; the chest core glows
        bx, by = off['body']; fx_, fy = off['fists']
        for x, ph in ((3, 0), (40, 4)):
            k = (f + ph) % 8
            if k < 4:
                put(a, x + fx_, 33 + fy + k, (255, 150 + 20 * (3 - k), 50, 240 - 40 * k))
        for i, (x, y) in enumerate([(6, 4), (37, 4), (12, 5)]):
            k = (f + i * 3) % 8
            if k < 5:
                put(a, x + bx + (k % 2), y + by - k, (255, 170, 70, 220 - 40 * k))
        glow(a, 21 + bx, 14 + by, (255, 170, 80), r=3, al=70 if f in (2, 3, 4) else 40)
    return dict(parts=ps, patch=patch, fx=fx)


for k in HE.ORDER:
    S[k] = globals()['_' + k]


def frame_n(frs, size):
    A = np.stack([np.array(f)[:, :, 3] > 0 for f in frs]).any(0)
    ys, xs = np.nonzero(A)
    bottom = ys.max()
    fx_ = np.nonzero(A[bottom - 1:bottom + 1].any(0))[0]
    feet = (fx_.min() + fx_.max()) / 2
    dx = size // 2 - int(np.floor(feet)); dy = size - 1 - bottom
    assert xs.min() + dx >= 0 and xs.max() + dx < size and ys.min() + dy >= 0, (xs.min() + dx, xs.max() + dx, ys.min() + dy)
    res = []
    for f in frs:
        g = Image.new('RGBA', (size, size), (0, 0, 0, 0)); g.alpha_composite(f, (dx, dy)); res.append(g)
    return res


def anim(key, variant=None):
    t = HE.E[key]; spec = S[key]()
    cmap = dict(t['cmap'])
    if variant is not None:
        cmap.update(t['variants'][variant])
    cmap.update(spec.get('cmap', {}))
    return frame_n(frames(t['grid'], cmap, spec['parts'], spec.get('patch'), spec.get('fx')), 64 if t.get('large') else 32)


entries = []
for k in HE.ORDER:
    entries.append((k, HE.E[k]['name'], None, anim(k)))
    for i in range(len(HE.E[k]['variants'])):
        entries.append((k, HE.E[k]['name'], i, anim(k, i)))
# Huge tokens (96x96, 3x3 squares): sheets and atlas only, not in the 32/64 preview lineups below
import build_hell_huge as HUGE
huge = [('tyrant', HUGE.HH.NAME, v, HUGE.anim(v)) for v in (None, 0, 1)]

import json
os.makedirs(os.path.join(OUT, 'sheets'), exist_ok=True)
meta = {"frame_duration_ms": 150, "frames_per_animation": N,
        "pivot": {"note": "bottom-centre standing point: (16, 31) in a 32x32 frame, (32, 63) in a 64x64 one, (48, 95) in a 96x96 one"}, "animations": {}}
for k, name, v, frs in entries + huge:
    sz = frs[0].size[0]
    sh = Image.new('RGBA', (sz * N, sz))
    for i, f in enumerate(frs):
        sh.alpha_composite(f, (sz * i, 0))
    aid = f"hell_{k}{'' if v is None else '_' + chr(98 + v)}_idle"
    sh.save(os.path.join(OUT, 'sheets', f"{aid}_{sz}x{sz}_sheet.png"))
    meta['animations'][aid] = {"name": name, "variant": 'A' if v is None else chr(66 + v), "size": sz, "frames": N, "loop": True}
json.dump(meta, open(os.path.join(OUT, 'hell_idle_atlas.json'), 'w'), indent=2)

FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
font = lambda n: ImageFont.truetype(FONT, n)
BG, CELL, SHAD, INK = (58, 50, 54), (78, 66, 68), (50, 40, 44), (236, 214, 190)


def lineup(items, cols, Z, title, sub, gif):
    """items: (label, frames) or None. A 64px token takes two slots and a taller row."""
    gap, lab, top = 4, 9, 14
    rows_, cur, n = [], [], 0
    for it in items:
        w = 2 if it and it[1][0].size[0] == 64 else 1
        if n + w > cols:
            rows_.append(cur); cur, n = [], 0
        cur.append(it); n += w
    if cur: rows_.append(cur)
    Wd = cols * (32 + gap) + gap
    rh = [max(32 if not it else it[1][0].size[0] for it in r) for r in rows_]
    Hd = top + sum(h + gap + lab for h in rh) + gap
    out = []
    for f in range(N if gif else 1):
        im = Image.new('RGBA', (Wd, Hd), BG + (255,)); d = ImageDraw.Draw(im)
        labels = []; y0 = top; idx = 0
        for r, h in zip(rows_, rh):
            x = gap
            for it in r:
                sz = 32 if not it else it[1][0].size[0]
                w = 32 if sz == 32 else 64 + gap
                if it:
                    label, frs = it
                    y = y0 + h - sz
                    d.rectangle([x, y0 + h - sz, x + w - 1, y0 + h - 1], fill=CELL)
                    cx = x + w // 2
                    d.ellipse([cx - 7 * sz // 32, y0 + h - 3, cx + 7 * sz // 32, y0 + h + 1], fill=SHAD)
                    im.alpha_composite(frs[(f + idx * 3) % N], (cx - sz // 2, y))
                    labels.append((label, cx, y0 + h + 1))
                idx += 1
                x += w + gap
            y0 += h + gap + lab
        big = im.resize((Wd * Z, Hd * Z), Image.NEAREST).convert('RGB'); d = ImageDraw.Draw(big)
        d.text((gap * Z, 2 * Z), title, fill=INK, font=font(5 * Z))
        if sub:
            tw = d.textlength(title, font=font(5 * Z))
            d.text((gap * Z + tw + 3 * Z, int(3.4 * Z)), sub, fill=(170, 150, 140), font=font(int(3 * Z)))
        for label, cx, y in labels:
            fs = font(int(3.4 * Z)); tw = d.textlength(label, font=fs)
            d.text((cx * Z - tw / 2, y * Z + Z), label, fill=INK, font=fs)
        out.append(big)
    return out


base = [(name, frs) for k, name, v, frs in entries if v is None]
fr = lineup(base, 6, 6, 'Hell enemies', 'brimstone set, 32x32 tokens at 6x (horned devil, pit fiend and lava golem are Large, 64x64)', False)
fr[0].save(os.path.join(OUT, 'hell_enemies_lineup.png'))
fr = lineup(base, 6, 5, 'Hell enemies - idle', '', True)
fr[0].save(os.path.join(OUT, 'hell_enemies_idle_lineup.gif'), save_all=True, append_images=fr[1:], duration=150, loop=0)
allv = []
for k in HE.ORDER:
    row = [(name if v is None else chr(66 + v), frs) for kk, name, v, frs in entries if kk == k]
    allv += row + ([None] * (4 - len(row)) if not HE.E[k].get('large') else [])
fr = lineup(allv, 8, 4, 'Hell enemies - all colour variants', '', True)
fr[0].save(os.path.join(OUT, 'hell_enemies_idle_all_variants.gif'), save_all=True, append_images=fr[1:], duration=150, loop=0)
print(len(entries), 'animations')
