"""Shared drawing for zone floor plates in the 16-colour house palette.

Plates are drawn at 1 plate px = 1 world px (the same pixel size as the characters; Notion's half-res plate looked
too coarse next to them). Each zone script loads its zone from tycoon-engine.mjs (the seats own the coordinates),
lays the painting's pieces out around the seats and saves to public/assets/zones/<id>/.
Pieces follow the Gemini paintings: plank wall with wainscot, window, wall fan, bunting, basketweave parquet,
booth rails, benches, flags, potted plants (leafy or flowering), rugs with a stitched ring, wood rim with a door.
"""
import json, pathlib, subprocess, numpy as np
from PIL import Image
from scipy import ndimage

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAL = [c["hex"] for c in json.load(open(ROOT / "art/palette/palette.json"))["colors"]]
INK, OUTB, CREAM, CREAM_HI, WOOD_L, WOOD_M, WOOD_D, PINK, PINK_SH, LAV, LAV_SH, GOLD, GOLD_HI, GOLD_D, MINT, MINT_D = range(16)
SCALE = 1
WALL_H = 20


def load_zone(zone_id):
    js = f'import("./public/tycoon-engine.mjs").then(m=>console.log(JSON.stringify(m.ZONES.find(z=>z.id==="{zone_id}"))))'
    return json.loads(subprocess.check_output(["node", "-e", js], cwd=ROOT))


def grid(rows, key):
    w = max(len(r) for r in rows)
    return np.array([[key.get(c, -1) for c in row.ljust(w)] for row in rows])


class Plate:
    def __init__(self, zone):
        self.zone = zone; self.R = zone["rect"]
        self.W, self.H = self.R["w"] // SCALE, self.R["h"] // SCALE
        self.P = np.full((self.H, self.W), CREAM)

    def px(self, wx, wy):
        return (wx - self.R["x"]) // SCALE, (wy - self.R["y"]) // SCALE

    def rect(self, x0, y0, x1, y1, c):
        self.P[max(0, y0):max(0, y1), max(0, x0):max(0, x1)] = c

    def put(self, x, y, c):
        if 0 <= x < self.W and 0 <= y < self.H: self.P[y, x] = c

    def stamp(self, s, x, y):
        h, w = s.shape
        for yy in range(h):
            for xx in range(w):
                if s[yy, xx] >= 0: self.put(x + xx, y + yy, s[yy, xx])

    # ---------------------------------------------------------------- floor
    def floor(self, block=18):
        """Basketweave parquet: 18 px blocks of three 6 px boards, alternating direction (as in the paintings).
        Each board gets its own tone (cream / cream-hi) and a few grain flecks so the floor is not flat."""
        bw = block // 3
        for y in range(self.H):
            for x in range(self.W):
                bx, by = x // block, y // block
                horiz = (bx + by) % 2 == 0
                u, v = (y % block, x % block) if horiz else (x % block, y % block)
                board = (bx * 7 + by * 13 + (u // bw) * 5) % 3        # stable per-board tone
                if u % bw == bw - 1 or v == block - 1:
                    c = WOOD_L                                       # seams
                elif u % bw == 0:
                    c = CREAM_HI                                     # lit board edge
                else:
                    c = CREAM_HI if board == 0 else CREAM
                    if (v * 3 + u * 7 + bx * 11 + by * 5) % 23 == 0: c = WOOD_L   # grain fleck
                self.P[y, x] = c

    def checker(self, cell=16, a=PINK, b=LAV, a_hi=CREAM_HI):
        """Party checkerboard (VIP): soft pink / lavender squares with a lit top-left pixel."""
        for y in range(self.H):
            for x in range(self.W):
                c = a if ((x // cell) + (y // cell)) % 2 == 0 else b
                if x % cell == 0 and y % cell == 0: c = a_hi
                self.P[y, x] = c

    def shadow_below(self, x0, x1, y):
        """1 px soft floor shadow (wood-light) under a wall or furniture edge."""
        self.rect(x0, y, x1, y + 1, WOOD_L)

    # ---------------------------------------------------------------- walls
    def wall(self, h=WALL_H, x0=0, x1=None):
        x1 = self.W if x1 is None else x1
        self.rect(x0, 0, x1, h, WOOD_M)
        self.rect(x0, 0, x1, 2, WOOD_D)                          # top rail
        for x in range(x0 + 3, x1, 6):                           # plank seams with a lit edge
            self.rect(x, 2, x + 1, h - 5, WOOD_D); self.rect(x + 1, 2, x + 2, h - 5, WOOD_L)
        self.rect(x0, h - 5, x1, h - 4, WOOD_D)                  # wainscot rail
        self.rect(x0, h - 4, x1, h - 1, WOOD_L)
        for x in range(x0 + 1, x1, 3): self.rect(x, h - 4, x + 1, h - 1, WOOD_M)
        self.rect(x0, h - 1, x1, h, INK)
        self.shadow_below(x0, x1, h)

    def window(self, cx, w=40, h=15, y=2):
        x = cx - w // 2
        self.rect(x, y, x + w, y + h, INK)
        self.rect(x + 1, y + 1, x + w - 1, y + h - 1, WOOD_D)
        self.rect(x + 2, y + 2, x + w - 2, y + h - 2, CREAM_HI)
        self.rect(x + w // 2 - 1, y + 2, x + w // 2 + 1, y + h - 2, WOOD_D)    # mullion
        self.rect(x + 2, y + h // 2, x + w - 2, y + h // 2 + 1, WOOD_D)          # transom
        for i in range(3):                                                       # sky glint
            self.put(x + 4 + i, y + 3 + i, LAV); self.put(x + w // 2 + 3 + i, y + 3 + i, LAV)
        self.rect(x + 1, y + h, x + w - 1, y + h + 1, WOOD_D)                    # sill

    def vent(self, x, y=3):
        s = grid([
            "ooooooooo",
            "oSSSSSSSo",
            "oSoSSSoSo",
            "oSSoSoSSo",
            "oSSSoSSSo",
            "oSSoSoSSo",
            "oSoSSSoSo",
            "oSSSSSSSo",
            "ooooooooo"], {"o": INK, "S": WOOD_L})
        self.stamp(s, x, y)

    def bunting(self, x0, x1, y0=3, sag=3, colors=(LAV, PINK, MINT, GOLD_HI)):
        """String of pennants across the wall, sagging in the middle."""
        n = x1 - x0
        for i, x in enumerate(range(x0, x1)):
            t = i / max(1, n - 1)
            self.put(x, y0 + round(sag * 4 * t * (1 - t)), INK)
        k = 0
        for x in range(x0 + 2, x1 - 7, 10):
            t = (x + 3 - x0) / max(1, n - 1)
            y = y0 + round(sag * 4 * t * (1 - t)) + 1
            c = colors[k % len(colors)]; k += 1
            for r in range(6):                       # 7 px wide, 6 px tall pennant
                for dx in range(r // 2 * 1 + (r > 3), 7 - (r // 2 * 1 + (r > 3))):
                    edge = dx == (r // 2 + (r > 3)) or dx == 6 - (r // 2 + (r > 3)) or r == 0 or r == 5
                    self.put(x + dx, y + r, INK if edge else (CREAM_HI if r == 1 and dx == 2 else c))

    # ---------------------------------------------------------------- floor furniture
    def rail(self, left, top, right, bot, c, sh):
        """Booth rail: 4 px band (ink edges, coloured rail with a lit top edge), soft floor shadow below."""
        left, right = max(1, left), min(self.W - 1, right)
        outer = np.zeros(self.P.shape, bool); outer[top:bot, left:right] = True
        inner = np.zeros(self.P.shape, bool); inner[top + 4:bot - 4, left + 4:right - 4] = True
        band = outer & ~inner
        edge = band & (~ndimage.binary_erosion(outer) | ndimage.binary_dilation(inner))
        self.P[band] = c
        lit = np.zeros(self.P.shape, bool); lit[top + 1, left + 1:right - 1] = True; lit[top + 1:bot - 1, left + 1] = True
        self.P[band & lit] = CREAM_HI if c not in (WOOD_M, WOOD_D) else WOOD_L
        shade = np.zeros(self.P.shape, bool); shade[bot - 2, left + 1:right - 1] = True; shade[top + 1:bot - 1, right - 2] = True
        self.P[band & shade] = sh
        self.P[edge] = INK
        self.shadow_below(left + 1, right, bot)

    def bench(self, x, y, w, h, c=WOOD_M, sh=WOOD_D):
        """Long wooden bench seen from above, along a side wall."""
        self.rect(x, y, x + w, y + h, INK)
        self.rect(x + 1, y + 1, x + w - 1, y + h - 1, c)
        self.rect(x + 1, y + 1, x + w - 1, y + 2, WOOD_L)
        for yy in range(y + 4, y + h - 1, 5): self.rect(x + 1, yy, x + w - 1, yy + 1, sh)
        self.shadow_below(x + 1, x + w, y + h)

    def flag(self, x, y, c, sh, left=False, pole_h=24):
        """Team flag on a pole with a gold finial and a wooden foot; cloth 11x9 with a swallowtail."""
        self.rect(x, y, x + 3, y + 3, INK); self.put(x + 1, y + 1, GOLD_HI)
        self.rect(x + 1, y + 3, x + 2, y + pole_h, INK)
        self.rect(x - 1, y + pole_h, x + 4, y + pole_h + 3, INK); self.rect(x, y + pole_h + 1, x + 3, y + pole_h + 2, WOOD_D)
        cloth = grid([
            "ooooooooooo",
            "occcccccccoo",
            "oCccccccccco",
            "occcccccsoo ",
            "occcccccso  ",
            "occcccccsoo ",
            "occcccssccco",
            "occcccccccoo",
            "ooooooooooo "], {"o": INK, "c": c, "s": sh, "C": CREAM_HI})
        if left: cloth = cloth[:, ::-1]
        self.stamp(cloth, x - cloth.shape[1] + 1 if left else x + 2, y + 3)


def plant(pot, pot_sh, flower=None, centre=GOLD_HI, w=22, h=26):
    """Potted plant ~22x26: a cluster of shaded leaves (optionally with flowers) over a rimmed pot, ink outline."""
    yy, xx = np.mgrid[0:h, 0:w] + 0.5
    leaves = np.zeros((h, w), bool); dark = np.zeros((h, w), bool)
    for (cx, cy, rx, ry) in ((w * .5, h * .30, w * .22, h * .22), (w * .27, h * .40, w * .2, h * .14),
                             (w * .73, h * .40, w * .2, h * .14), (w * .36, h * .18, w * .14, h * .15),
                             (w * .64, h * .18, w * .14, h * .15), (w * .5, h * .5, w * .25, h * .1)):
        e = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1
        leaves |= e; dark |= e & (yy > cy + ry * 0.25)
    pot_m = np.zeros((h, w), bool); top = int(h * .58)
    for y in range(top, h):
        t = (y - top) / max(1, h - top - 1); half = w * (.30 - .07 * t)
        pot_m[y, int(w / 2 - half):int(w / 2 + half)] = True
    s = np.full((h, w), -1)
    s[leaves] = MINT; s[dark] = MINT_D
    vein = leaves & (np.abs(xx - w / 2) < 0.6) & (yy < h * .5); s[vein] = MINT_D
    s[pot_m] = pot
    s[pot_m & (yy > top + 3) & (xx > w * .55)] = pot_sh                     # shaded side
    s[pot_m & (yy < top + 2.5)] = pot_sh                                   # rim
    s[pot_m & (yy >= top + 1) & (yy < top + 1.9)] = CREAM_HI if pot not in (WOOD_D, WOOD_M) else WOOD_L
    if flower is not None:
        for (fx, fy) in ((w * .30, h * .26), (w * .52, h * .12), (w * .70, h * .30), (w * .42, h * .40), (w * .80, h * .44)):
            x, y = int(fx), int(fy)
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                if 0 <= y + dy < h and 0 <= x + dx < w: s[y + dy, x + dx] = flower
            s[y, x] = centre
    body = s >= 0
    s[body & ~ndimage.binary_erosion(body)] = INK
    s[pot_m & ~ndimage.binary_erosion(pot_m) ] = INK
    return s


STAR = ["   o   ", "  oSo  ", "ooSSSoo", " oSSSo ", " oSoSo ", " o   o "]


def sparkle(p, x, y, c=GOLD_HI):
    """4-point floor sparkle (VIP confetti glints)."""
    for dx, dy in ((0, -2), (0, -1), (0, 1), (0, 2), (-2, 0), (-1, 0), (1, 0), (2, 0)): p.put(x + dx, y + dy, c)
    p.put(x, y, CREAM_HI)


def star(c):
    return grid(STAR, {"o": INK, "S": c})


def _rug(inside, c, sh, stitch=True):
    inner = ndimage.binary_erosion(inside, iterations=2)
    s = np.full(inside.shape, -1); s[inside] = sh; s[inner] = c
    s[inside & ~ndimage.binary_erosion(inside)] = INK
    if stitch:                                    # dashed stitch ring a few px inside the edge
        ring = ndimage.binary_erosion(inside, iterations=4) & ~ndimage.binary_erosion(inside, iterations=5)
        ys, xs = np.where(ring)
        for y, x in zip(ys, xs):
            if (x + y) % 3: s[y, x] = sh
    return s


def heart_rug(w=52, h=42, c=PINK, sh=PINK_SH):
    yy, xx = np.mgrid[0:h, 0:w] + 0.5
    r = w * 0.26
    lobes = ((xx - w * 0.29) ** 2 + (yy - h * 0.33) ** 2 <= r * r) | ((xx - w * 0.71) ** 2 + (yy - h * 0.33) ** 2 <= r * r)
    t = (yy - h * 0.42) / (h - h * 0.42)
    tri = (t >= 0) & (np.abs(xx - w / 2) <= (1 - t) * w * 0.49)
    return _rug(lobes | tri, c, sh)


def round_rug(w=44, h=36, c=MINT, sh=MINT_D):
    yy, xx = np.mgrid[0:h, 0:w] + 0.5
    return _rug(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2 <= 1, c, sh)


def rect_rug(w=56, h=24, c=MINT, sh=MINT_D):
    inside = np.ones((h, w), bool)
    for (y, x) in ((0, 0), (0, 1), (1, 0), (0, w - 1), (0, w - 2), (1, w - 1), (h - 1, 0), (h - 2, 0), (h - 1, 1),
                   (h - 1, w - 1), (h - 2, w - 1), (h - 1, w - 2)):
        inside[y, x] = False
    s = _rug(inside, c, sh)
    for x in range(6, w - 6, 8):
        for y in (h // 2 - 2, h // 2 + 2): s[y, x] = sh
    return s


def rim(p, door=32, t=3):
    W, H = p.W, p.H
    for (x0, y0, x1, y1) in ((0, 0, t, H), (W - t, 0, W, H), (0, H - t, W, H)):
        p.rect(x0, y0, x1, y1, WOOD_M)
    p.rect(1, 0, 2, H, WOOD_L); p.rect(W - 2, 0, W - 1, H, WOOD_D); p.rect(0, H - 2, W, H - 1, WOOD_D)
    p.rect(0, 0, W, 1, INK); p.rect(0, 0, 1, H, INK); p.rect(W - 1, 0, W, H, INK); p.rect(0, H - 1, W, H, INK)
    p.rect(t, 0, t + 1, H - t, INK); p.rect(W - t - 1, 0, W - t, H - t, INK); p.rect(t, H - t - 1, W - t, H - t, INK)
    if door:
        d0 = W // 2 - door // 2
        p.rect(d0, H - t - 1, d0 + door, H, CREAM)
        p.rect(d0 - 1, H - t - 1, d0, H, INK); p.rect(d0 + door, H - t - 1, d0 + door + 1, H, INK)


def save(plate, zone_id):
    out = ROOT / "public/assets/zones" / zone_id; out.mkdir(parents=True, exist_ok=True)
    rgb = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in PAL], np.uint8)[plate.P]
    Image.fromarray(rgb).save(out / "plate.png", optimize=True)
    json.dump({"schema": "pcbang.zone-plate.v1", "zone": zone_id, "image": "plate.png", "scale": SCALE,
               "rect": plate.R, "palette": "art/palette/palette.json"}, open(out / "plate.json", "w"), indent=2)
    print(zone_id, "plate", plate.P.shape, (out / "plate.png").stat().st_size, "bytes")


# ------------------------------------------------------------------ pieces cut from the Gemini painting (1x)
FLOORISH = (CREAM, CREAM_HI, WOOD_L)


class Painting:
    """The zone's Gemini painting pixelized to 1 px = 1 world px (scripts/zones/pixelize_plate.py), as palette indices."""

    def __init__(self, zone_id, width):
        src = ROOT / "art/zones" / zone_id / "src.png"; out = ROOT / "art/zones" / zone_id / "paint1x.png"
        if src.exists() and (not out.exists() or out.stat().st_mtime < src.stat().st_mtime):
            # the Gemini original is kept locally only; re-pixelize when it is present and newer
            subprocess.check_call(["python3", str(ROOT / "scripts/zones/pixelize_plate.py"), str(src), str(out), "--width", str(width)])
        # paint1x.png (tracked in git) is already in the house palette: map each colour back to its index
        rgb = np.array(Image.open(out).convert("RGB")).astype(int)
        pal = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in PAL])
        self.idx = np.abs(rgb[:, :, None, :] - pal[None, None]).sum(-1).argmin(-1)

    def sprite(self, box, clear=FLOORISH + (WOOD_M,), parts=1):
        """Cut a prop: keep the largest connected blob(s) of non-floor pixels (parquet seams and neighbouring
        props drop out), fill its enclosed holes, re-outline its silhouette in ink."""
        x0, y0, x1, y1 = box
        s = self.idx[y0:y1, x0:x1].copy()
        solid = ~np.isin(s, clear)
        # long straight 1 px runs are floor seams / frame rails from the painting, not part of a plant or rug
        lines = ndimage.binary_opening(solid, np.ones((1, 15))) | ndimage.binary_opening(solid, np.ones((15, 1)))
        thin = lines & ~ndimage.binary_opening(solid, np.ones((3, 3)))
        solid &= ~(thin & np.isin(s, (INK, WOOD_D, WOOD_M, LAV, LAV_SH, PINK, PINK_SH)))
        lab, k = ndimage.label(solid, structure=np.ones((3, 3)))
        if k:
            sizes = ndimage.sum(solid, lab, range(1, k + 1))
            keep_ids = 1 + np.argsort(-sizes)[:parts]
            solid = np.isin(lab, keep_ids)
        keep = ndimage.binary_fill_holes(solid)
        s[~keep] = -1
        edge = keep & ~ndimage.binary_erosion(keep)
        s[edge & np.isin(s, clear)] = INK
        return s

    def block(self, box):
        x0, y0, x1, y1 = box
        return self.idx[y0:y1, x0:x1].copy()


def wall_band(art, height_src, rows):
    """The painting's back wall (planks, window, fan, bunting) carved to `rows` px; wood grain that snapped to the
    gold shades is turned back into light wood."""
    w = carve_rows(art.block((0, 0, art.idx.shape[1], height_src)), rows)
    w[w == GOLD] = WOOD_M; w[w == GOLD_HI] = WOOD_L
    return w


def carve_rows(img, rows):
    """Shrink an image vertically by dropping the rows most similar to the row above (keeps frames, rails, sills)."""
    img = img.copy()
    while img.shape[0] > rows:
        diff = [(img[i] != img[i - 1]).sum() for i in range(1, img.shape[0])]
        img = np.delete(img, int(np.argmin(diff)) + 1, axis=0)
    return img


def carve_cols(img, cols):
    return carve_rows(img.T, cols).T


def nine_slice(s, w, h, b):
    """Stretch a framed sprite to w x h, keeping a b px border: corners copied, edges/centre repeated."""
    sh, sw = s.shape
    def axis(n, size):
        idx = list(range(b)) + [b + (i % (size - 2 * b)) for i in range(n - 2 * b)] + list(range(size - b, size))
        return np.array(idx)
    ys, xs = axis(h, sh), axis(w, sw)
    return s[np.ix_(ys, xs)]
