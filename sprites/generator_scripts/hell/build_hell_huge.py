"""Idle animation + mockups for the Huge Abyssal tyrant (96x96 frame, 3x3 squares).
Run: python3 sprites/generator_scripts/hell/build_hell_huge.py [outdir]"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'npcs'))
sys.path.insert(0, HERE)
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from animate import frames, part, B, HAT, Z0, N, put
import hell_huge as HH

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', '..', 'per_character', 'hell_mockups')
os.makedirs(OUT, exist_ok=True)
add = lambda a, b: [x + y for x, y in zip(a, b)]
LATE = [0, 0, 0, 1, 1, 1, 0, 0]
BEAT = add(B, [0, -1, -2, -2, -1, 0, 0, 0])   # outer wing: a slow lift, always overlapping the inner wing
MID = add(B, [0, 0, -1, -1, -1, 0, 0, 0])
W_ = HH.W
WING = 'MmW'


def spec():
    outer = lambda x, y, c: (c in WING or (c == 'K' and y <= 3)) and (x <= 6 or x >= W_ - 7)
    mid = lambda x, y, c: (c in WING or (c == 'K' and y <= 3)) and (x <= 12 or x >= W_ - 13)
    ps = [part('outer', outer, Z0, BEAT, z=1),
          part('mid', mid, Z0, MID, z=1),
          part('wing', lambda x, y, c: c in WING, Z0, B, z=1),
          part('head', lambda x, y, c: y <= 24 and 28 <= x <= W_ - 29 and c not in 'F', Z0, HAT, z=5),
          part('hands', lambda x, y, c: y >= 43 and (x <= 23 or x >= W_ - 24), Z0, LATE, z=4),
          part('body', lambda x, y, c: y <= 45, Z0, B, z=3),
          part('legs', lambda x, y, c: True, z=2)]

    def fx(f, a, off):   # embers curl out of the maw; eyes pulse
        ox, oy = off['head']
        for i, x in enumerate((36, 41)):
            k = (f + i * 4) % 8
            if k < 5:
                put(a, x + ox + (k // 2) * (1 if i else -1), 19 + oy - k * 2, (255, 170, 70, 230 - 40 * k))
    return ps, fx


def frame_n(frs, size):
    A = np.stack([np.array(f)[:, :, 3] > 0 for f in frs]).any(0)
    ys, xs = np.nonzero(A)
    bottom = ys.max()
    fx_ = np.nonzero(A[bottom - 1:bottom + 1].any(0))[0]
    dx = size // 2 - int(np.floor((fx_.min() + fx_.max()) / 2)); dy = size - 1 - bottom
    assert xs.min() + dx >= 0 and xs.max() + dx < size and ys.min() + dy >= 0
    res = []
    for f in frs:
        g = Image.new('RGBA', (size, size), (0, 0, 0, 0)); g.alpha_composite(f, (dx, dy)); res.append(g)
    return res


def anim(v=None):
    cmap = dict(HH.CMAP)
    if v is not None:
        cmap.update(HH.VARIANTS[v])
    ps, fx = spec()
    return frame_n(frames(HH.GRID, cmap, ps, None, fx), 96)


if __name__ == '__main__':
    FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
    font = lambda n: ImageFont.truetype(FONT, n)
    BG, CELL, GRIDC, INK = (58, 50, 54), (78, 66, 68), (92, 80, 82), (236, 214, 190)
    sets = [('A', anim()), ('B', anim(0)), ('C', anim(1))]
    # scale row: other hell tokens next to it on a 16 px square grid
    sys.argv = sys.argv[:1]
    os.environ['HELL_ANIM_OUT'] = '/tmp/hell_anim_scratch'
    import io, contextlib
    with contextlib.redirect_stdout(io.StringIO()):
        import build_hell_enemies as BE
    pit = next(frs for k, n, v, frs in BE.entries if k == 'pitfiend' and v is None)
    horned = next(frs for k, n, v, frs in BE.entries if k == 'horned' and v is None)
    imp = next(frs for k, n, v, frs in BE.entries if k == 'imp' and v is None)
    Z = 4
    Wd, Hd = 3 * 104 + 8, 116
    Ws, Hs = 13 * 16, 112
    out = []
    for f in range(N):
        im = Image.new('RGBA', (Wd, Hd + Hs), BG + (255,)); d = ImageDraw.Draw(im)
        for i, (lab, frs) in enumerate(sets):
            x = 8 + i * 104
            d.rectangle([x, 12, x + 95, 12 + 95], fill=CELL)
            for g in range(1, 3):
                d.line([x + 32 * g, 12, x + 32 * g, 107], fill=GRIDC); d.line([x, 12 + 32 * g, x + 95, 12 + 32 * g], fill=GRIDC)
            d.ellipse([x + 48 - 22, 12 + 92, x + 48 + 22, 12 + 99], fill=(50, 40, 44))
            im.alpha_composite(frs[(f + i * 3) % N], (x, 12))
        # scale strip: map squares are 16 px; Huge = 3x3, Large = 2x2, Medium = 1x1 (tokens draw at 2x map scale)
        y0 = Hd + 4
        for gx in range(0, Wd, 16):
            d.line([gx, y0, gx, y0 + Hs - 8], fill=GRIDC)
        for gy in range(y0, y0 + Hs - 7, 16):
            d.line([0, gy, Wd, gy], fill=GRIDC)
        foot = y0 + 96
        for frs, cx in [(sets[0][1], 64), (pit, 160), (horned, 224), (imp, 280)]:
            fr = frs[f]; s = fr.size[0]
            im.alpha_composite(fr, (cx - s // 2, foot - s + 1))
        out.append(im)
    big = []
    for f, im in enumerate(out):
        b = im.resize((im.width * Z, im.height * Z), Image.NEAREST).convert('RGB'); d = ImageDraw.Draw(b)
        d.text((8 * Z, 1 * Z), 'Abyssal tyrant - Huge (3x3), 96x96 token, idle', fill=INK, font=font(7 * Z // 2))
        for i, (lab, _) in enumerate(sets):
            d.text(((8 + i * 104 + 2) * Z, 13 * Z), lab, fill=INK, font=font(4 * Z))
        d.text((8 * Z, (Hd - 1) * Z), 'scale next to the pit fiend, horned devil and imp', fill=(170, 150, 140), font=font(3 * Z))
        big.append(b)
    big[0].save(os.path.join(OUT, 'hell_tyrant_mockup.png'))
    big[0].save(os.path.join(OUT, 'hell_tyrant_idle.gif'), save_all=True, append_images=big[1:], duration=150, loop=0)
    # detachment check: every frame's opaque pixels form one 8-connected blob
    from PIL import Image as _I
    for lab, frs in sets:
        for i, fr in enumerate(frs):
            a = np.array(fr)[:, :, 3] == 255
            seen = np.zeros_like(a); n = 0
            for y0, x0 in zip(*np.nonzero(a)):
                if seen[y0, x0]: continue
                n += 1; st = [(y0, x0)]; seen[y0, x0] = 1
                while st:
                    y, x = st.pop()
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            Y, X = y + dy, x + dx
                            if 0 <= Y < a.shape[0] and 0 <= X < a.shape[1] and a[Y, X] and not seen[Y, X]:
                                seen[Y, X] = 1; st.append((Y, X))
            if n != 1: print(lab, 'frame', i, 'components', n)
    print('ok', OUT)
