"""Brimstone terrain mockup renderer: 16 px = one 5 ft square, like Dustmap.
Terrain: ash (base), brimstone (raised, glowing-crack cliff faces), lava, skull road, citadel floor, abyss pit."""
import numpy as np
from PIL import Image, ImageDraw

SQ = 16


def hash2(x, y, s=0):
    h = (x * 374761393 + y * 668265263 + s * 2246822519) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    return (h ^ (h >> 16)) / 4294967295.0


def vnoise(W, H, cell, seed):
    gx, gy = W // cell + 2, H // cell + 2
    xs, ys = np.meshgrid(np.arange(gx), np.arange(gy))
    g = hash2(xs, ys, seed)
    X = np.arange(W) / cell; Y = np.arange(H) / cell
    x0 = X.astype(int); y0 = Y.astype(int); fx = X - x0; fy = Y - y0
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
    a = g[np.ix_(y0, x0)]; b = g[np.ix_(y0, x0 + 1)]; c = g[np.ix_(y0 + 1, x0)]; d = g[np.ix_(y0 + 1, x0 + 1)]
    fx = fx[None, :]; fy = fy[:, None]
    return a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy


def fbm(W, H, seed, cells=(32, 16, 8)):
    out = np.zeros((H, W)); amp = 1; tot = 0
    for i, c in enumerate(cells):
        out += amp * vnoise(W, H, c, seed + i * 17); tot += amp; amp *= 0.5
    return out / tot


def poly_mask(W, H, polys, width=None):
    im = Image.new('L', (W, H), 0); d = ImageDraw.Draw(im)
    for p in polys:
        pts = [(x * SQ, y * SQ) for x, y in p]
        if width:
            d.line(pts, fill=255, width=int(width * SQ), joint='curve')
            r = width * SQ / 2
            for x, y in pts:
                d.ellipse([x - r, y - r, x + r, y + r], fill=255)
        else:
            d.polygon(pts, fill=255)
    return np.array(im) > 127


def rough(mask, seed, amt=4):
    H, W = mask.shape
    dx = ((fbm(W, H, seed, (12, 6)) - 0.5) * 2 * amt).astype(int)
    dy = ((fbm(W, H, seed + 5, (12, 6)) - 0.5) * 2 * amt).astype(int)
    ys, xs = np.mgrid[0:H, 0:W]
    return mask[np.clip(ys + dy, 0, H - 1), np.clip(xs + dx, 0, W - 1)]


def dist_in(mask, cap=40):
    """Chamfer-ish distance (px) from the mask's edge, inside the mask."""
    d = np.where(mask, cap, 0).astype(float)
    for _ in range(cap):
        p = np.pad(d, 1, mode='edge')
        nb = np.minimum.reduce([p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]]) + 1
        nd = np.where(mask, np.minimum(d, nb), 0)
        if (nd == d).all():
            break
        d = nd
    return d


def mix(a, b, t):
    t = np.asarray(t)[..., None] if np.ndim(t) else t
    return a * (1 - t) + np.asarray(b, float) * t


def paint(W, H, L, raised, seed=7):
    """L: dict of boolean masks: lava, road, citadel, pit. raised: brimstone plateau mask (+1 level).
    Returns (rgb float array, glow list) ."""
    ys, xs = np.mgrid[0:H, 0:W]
    n1 = fbm(W, H, seed); n2 = fbm(W, H, seed + 3, (6, 3)); hi = hash2(xs, ys, seed)
    img = np.zeros((H, W, 3))
    # ---- ash
    ash = mix(np.array([70., 62, 64]), [92, 82, 82], n1)
    ash = ash * (0.94 + 0.1 * n2[..., None])
    img[:] = ash
    speck = hi > 0.93; img[speck] *= 0.78
    light = (hi < 0.03); img[light] = img[light] * 0.6 + np.array([150, 140, 136]) * 0.4
    emb = hash2(xs, ys, seed + 9) > 0.9975; img[emb] = [236, 120, 44]
    # ---- brimstone top: basalt with dark crack web
    cr = np.abs(fbm(W, H, seed + 21, (10, 5)) - 0.5) < 0.014
    top = mix(np.array([82., 56, 56]), [104, 70, 64], n1) * (0.92 + 0.12 * n2[..., None])
    img[raised] = top[raised]
    img[raised & cr] = [50, 34, 36]
    glowcr = raised & (np.abs(fbm(W, H, seed + 31, (24, 12)) - 0.5) < 0.006) & (fbm(W, H, seed + 32, (40,)) > 0.55)
    img[glowcr] = [220, 96, 40]
    # ---- citadel floor: obsidian flagstones, 8 px tiles, staggered
    cit = L['citadel']
    row = ys // 8; tx = (xs + (row % 2) * 4) // 8
    tn = hash2(tx, row, seed + 40)
    fl = mix(np.array([46., 40, 52]), [56, 48, 62], tn)
    gx = (xs + (row % 2) * 4) % 8; gy = ys % 8
    fl[(gx == 0) | (gy == 0)] = [26, 20, 28]
    fl[((gx == 1) | (gy == 1)) & ~((gx == 0) | (gy == 0))] *= 1.25
    hot = ((gx == 0) | (gy == 0)) & (hash2(tx, row, seed + 41) > 0.95)
    fl[hot] = [200, 60, 34]
    citm = rough(cit, seed + 2, 2)
    img[citm] = fl[citm]
    # ---- skull road
    road = rough(L['road'], seed + 4, 3) & ~citm
    rb = mix(np.array([112., 98, 90]), [126, 112, 102], n2)
    img[road] = rb[road]
    edge = road & ~np.roll(road, 2, 0) | road & ~np.roll(road, -2, 0)
    img[edge] *= 0.82
    # skulls and loose bones on a jittered 7 px lattice, each with a dark outline
    SK = [".bbb.", "bkbkb", "bbbbb", ".b.b."]
    BN = [["bb.bb"], ["b...", ".bb.", "...b"], ["...b", ".bb.", "b..."]]
    for cy in range(0, H, 6):
        for cx in range(0, W, 7):
            h = hash2(cx, cy, seed + 50)
            if h < 0.3:
                continue
            ox = cx + int(hash2(cx, cy, seed + 51) * 3); oy = cy + int(hash2(cx, cy, seed + 52) * 3)
            pat = SK if h > 0.62 else BN[int(h * 97) % 3]
            pts = [(ox + i, oy + j, c) for j, r in enumerate(pat) for i, c in enumerate(r) if c != '.']
            if all(0 < x < W - 1 and 0 < y < H - 1 and road[y, x] for x, y, _ in pts):
                shade = 0.82 + 0.18 * hash2(cx, cy, seed + 53)
                S_ = {(x, y) for x, y, _ in pts}
                for x, y, _ in pts:
                    for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                        if (nx, ny) not in S_ and road[ny, nx]:
                            img[ny, nx] = [50, 40, 40]
                for x, y, c in pts:
                    img[y, x] = np.array([222, 212, 188]) * shade if c == 'b' else [52, 40, 40]
    # ---- lava + scorched band
    lava = rough(L['lava'], seed + 6, 4)
    d_out = dist_in(~lava, 8)
    band = (~lava) & (d_out <= 7) & (d_out > 0) & ~raised
    t = (1 - d_out / 8.0) * 0.75
    img[band] = mix(img, [118, 50, 34], t)[band]
    d = dist_in(lava, 40)
    flow = fbm(W, H, seed + 60, (20, 10, 5))
    dd = d + (flow - 0.5) * 10
    cols = [(0, (40, 30, 30)), (2.5, (112, 26, 20)), (6, (168, 40, 22)), (12, (212, 74, 26)), (20, (240, 124, 36)), (32, (255, 190, 80))]
    lv = np.zeros((H, W, 3))
    for (a, ca), (b, cb) in zip(cols, cols[1:]):
        m = (dd >= a) & (dd < b)
        lv[m] = mix(np.array(ca, float), cb, ((dd - a) / (b - a)))[m]
    lv[dd >= cols[-1][0]] = cols[-1][1]
    lv[dd < 0] = cols[0][1]
    # crust plates drifting on the surface
    plate = (fbm(W, H, seed + 70, (7, 4)) > 0.7) & (d > 4)
    plate_edge = plate & ~(np.roll(plate, 1, 0) & np.roll(plate, -1, 0) & np.roll(plate, 1, 1) & np.roll(plate, -1, 1))
    lv[plate] = mix(np.array([52., 38, 36]), [70, 52, 48], n2)[plate]
    lv[plate_edge] = [255, 170, 60]
    # bright flow streaks
    streak = (np.abs(fbm(W, H, seed + 80, (16, 8)) - 0.5) < 0.008) & (d > 8) & ~plate
    lv[streak] = [255, 236, 150]
    rim = lava & (d <= 1)
    lv[rim] = [30, 22, 24]
    img[lava] = lv[lava]
    # ---- abyss pit: inner north wall, black floor glowing red from below
    pit = rough(L['pit'], seed + 8, 3)
    dp = dist_in(pit, 40)
    # wall: pit pixels within 12 px below the pit's north edge
    above_out = np.zeros_like(pit)
    for k in range(1, 13):
        above_out |= np.roll(~pit, k, 0)
    wall = pit & above_out
    k_from = np.zeros((H, W))
    for k in range(12, 0, -1):
        k_from[np.roll(~pit, k, 0) & pit] = k
    wcol = mix(np.array([70., 50, 50]), [24, 16, 18], k_from / 12.0)
    strata = (ys % 3 == 0)
    wcol[strata] *= 0.8
    floor = mix(np.array([20., 12, 14]), [150, 30, 20], np.clip(dp / 26.0, 0, 1) ** 1.6)
    img[pit] = floor[pit]
    img[wall] = wcol[wall]
    pe = pit & (hash2(xs, ys, seed + 90) > 0.985) & ~wall
    img[pe] = [255, 150, 60]
    # ---- brimstone cliff face (one level) south of the plateau, plus cast shadow
    FH = 12
    face = np.zeros((H, W), bool); depth = np.zeros((H, W))
    for k in range(FH, 0, -1):
        m = np.roll(raised, k, 0) & ~raised
        m[:k] = False
        face |= m; depth[m] = k
    fcol = mix(np.array([70., 46, 46]), [40, 26, 30], depth / FH)
    fcol[(xs + (hash2(xs // 3, 0, seed) * 4).astype(int)) % 5 == 0] *= 0.75   # vertical fractures
    glowf = face & (np.abs(fbm(W, H, seed + 95, (8, 4)) - 0.5) < 0.012)
    fcol[glowf] = [240, 110, 40]
    img[face] = fcol[face]
    sh = np.zeros((H, W), bool)
    for k in range(1, 6):
        sh |= np.roll(face, k, 0) & np.roll(face, k, 1)
    sh &= ~face & ~raised & ~lava
    img[sh] *= 0.68
    # dark outline around raised edge, lava rim and pit rim
    for m in (raised, pit):
        e = m & ~(np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1))
        img[e] = [34, 22, 24]
    return np.clip(img, 0, 255), dict(lava=lava, pit=pit, raised=raised, face=face)


def add_glow(img, x, y, r, rgb, strength=0.55):
    H, W = img.shape[:2]
    x0, x1, y0, y1 = max(0, int(x - r)), min(W, int(x + r)), max(0, int(y - r)), min(H, int(y + r))
    yy, xx = np.mgrid[y0:y1, x0:x1]
    f = np.clip(1 - np.hypot(xx - x, yy - y) / r, 0, 1) ** 2 * strength
    img[y0:y1, x0:x1] += f[..., None] * np.array(rgb, float)


def lava_glow(img, lava, pit, strength=0.5):
    """Lava and the pit light the ground around them (a blurred mask, added)."""
    m = lava.astype(float) + pit.astype(float) * 0.5
    for _ in range(3):
        m = sum(np.roll(np.roll(m, dy, 0), dx, 1) for dy in (-4, 0, 4) for dx in (-4, 0, 4)) / 9
    out = ~lava
    img[out] += (m[..., None] * np.array([150, 50, 18]) * strength)[out]
