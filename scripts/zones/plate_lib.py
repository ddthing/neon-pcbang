"""Shared drawing for zone floor plates (half-resolution, drawn at 2x in game) in the 16-colour house palette.

Each zone script loads its zone from tycoon-engine.mjs (the seats own the coordinates), draws on a Plate and saves it
to public/assets/zones/<id>/. Pieces follow the Gemini paintings' style: plank wall with a window, light parquet,
coloured booth rails, potted plants (optionally flowering), rugs, an ink+wood rim with a door gap.
"""
import json, pathlib, subprocess, numpy as np
from PIL import Image
from scipy import ndimage

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAL = [c["hex"] for c in json.load(open(ROOT / "art/palette/palette.json"))["colors"]]
INK, OUTB, CREAM, CREAM_HI, WOOD_L, WOOD_M, WOOD_D, PINK, PINK_SH, LAV, LAV_SH, GOLD, GOLD_HI, GOLD_D, MINT, MINT_D = range(16)
SCALE = 2


def load_zone(zone_id):
    js = f'import("./public/tycoon-engine.mjs").then(m=>console.log(JSON.stringify(m.ZONES.find(z=>z.id==="{zone_id}"))))'
    return json.loads(subprocess.check_output(["node", "-e", js], cwd=ROOT))


class Plate:
    def __init__(self, zone):
        self.zone = zone; self.R = zone["rect"]
        self.W, self.H = self.R["w"] // SCALE, self.R["h"] // SCALE
        self.P = np.full((self.H, self.W), CREAM)

    # -- coordinates
    def px(self, wx, wy):
        return (wx - self.R["x"]) // SCALE, (wy - self.R["y"]) // SCALE

    def rect(self, x0, y0, x1, y1, c):
        self.P[max(0, y0):max(0, y1), max(0, x0):max(0, x1)] = c

    def stamp(self, s, x, y):
        h, w = s.shape
        for yy in range(h):
            for xx in range(w):
                if s[yy, xx] >= 0 and 0 <= y + yy < self.H and 0 <= x + xx < self.W: self.P[y + yy, x + xx] = s[yy, xx]

    # -- pieces
    def floor(self):
        """Light parquet planks, 4 px tall with staggered 12 px seams."""
        for y in range(self.H):
            for x in range(self.W):
                row = y // 4
                seam_x = (x + (row % 3) * 4) % 12 == 0
                self.P[y, x] = WOOD_L if (y % 4 == 3 or seam_x) else (CREAM if row % 2 == 0 else CREAM_HI)

    def wall(self, height=7, window=True):
        self.rect(0, 0, self.W, height, WOOD_M)
        for x in range(2, self.W, 3): self.rect(x, 1, x + 1, height - 1, WOOD_D)
        self.rect(0, height - 1, self.W, height, WOOD_D)
        if window:
            wx0 = self.W // 2 - 8
            self.rect(wx0, 1, wx0 + 16, height - 1, INK); self.rect(wx0 + 1, 2, wx0 + 15, height - 2, CREAM_HI)
            self.rect(wx0 + 7, 2, wx0 + 9, height - 2, INK)
            self.rect(wx0 + 1, 2, wx0 + 7, 3, LAV); self.rect(wx0 + 9, 2, wx0 + 15, 3, LAV)

    def vent(self, x, y=1):
        """Small wall fan (from the couple painting)."""
        self.rect(x, y, x + 5, y + 5, INK); self.rect(x + 1, y + 1, x + 4, y + 4, WOOD_L)
        self.P[y + 2, x + 2] = INK; self.P[y + 1, x + 2] = WOOD_D; self.P[y + 3, x + 2] = WOOD_D
        self.P[y + 2, x + 1] = WOOD_D; self.P[y + 2, x + 3] = WOOD_D

    def frame(self, left, top, right, bot, c, sh):
        """Booth rail around a seat group: 2 px rail, inner shadow line, floor shadow."""
        left, right = max(1, left), min(self.W - 1, right)
        self.rect(left, top, right, top + 2, c); self.rect(left, bot - 2, right, bot, c)
        self.rect(left, top, left + 2, bot, c); self.rect(right - 2, top, right, bot, c)
        self.rect(left + 2, top + 2, right - 2, top + 3, sh)
        self.rect(left, bot, right, bot + 1, sh)

    def rim(self, door=16):
        W, H = self.W, self.H
        self.rect(0, 0, W, 1, INK); self.rect(0, 0, 1, H, INK); self.rect(W - 1, 0, W, H, INK); self.rect(0, H - 1, W, H, INK)
        self.rect(1, 1, 2, H - 1, WOOD_D); self.rect(W - 2, 1, W - 1, H - 1, WOOD_D); self.rect(1, H - 2, W - 1, H - 1, WOOD_D)
        if door:
            d0 = W // 2 - door // 2; self.P[H - 2:H, d0:d0 + door] = CREAM


PLANT = [
    "   o o o  ",
    "  omomomo ",
    " omMmmMmo ",
    "omMmMmMmMo",
    " omMmmMmo ",
    "omMmMmMmo ",
    " oomMmMoo ",
    "  oooooo  ",
    "  oPPPPo  ",
    "  oPppPo  ",
    "  oPPPPo  ",
    "   oooo   ",
]
# flowers sit on the leaves: F = petal, c = centre
FLOWERS = {(0, 3): "F", (1, 2): "F", (1, 3): "c", (1, 4): "F", (2, 6): "F", (3, 5): "F", (3, 6): "c", (3, 7): "F", (4, 6): "F"}


def plant(pot, pot_sh, flower=None, centre=GOLD_HI):
    key = {"o": INK, "m": MINT, "M": MINT_D, "P": pot, "p": pot_sh, " ": -1}
    s = np.array([[key[c] for c in row] for row in PLANT])
    if flower is not None:
        for (y, x), k in FLOWERS.items(): s[y + 1, x] = flower if k == "F" else centre
    return s


def heart_rug(w=26, h=21):
    yy, xx = np.mgrid[0:h, 0:w] + 0.5
    r = w * 0.26
    lobes = ((xx - w * 0.29) ** 2 + (yy - h * 0.33) ** 2 <= r * r) | ((xx - w * 0.71) ** 2 + (yy - h * 0.33) ** 2 <= r * r)
    t = (yy - h * 0.42) / (h - h * 0.42)
    tri = (t >= 0) & (np.abs(xx - w / 2) <= (1 - t) * w * 0.49)
    return _rug(lobes | tri, PINK, PINK_SH)


def round_rug(w=24, h=20, c=MINT, sh=MINT_D):
    yy, xx = np.mgrid[0:h, 0:w] + 0.5
    return _rug(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2 <= 1, c, sh)


def rect_rug(w=28, h=12, c=MINT, sh=MINT_D):
    inside = np.ones((h, w), bool); inside[0, 0] = inside[0, -1] = inside[-1, 0] = inside[-1, -1] = False
    s = _rug(inside, c, sh)
    for x in range(4, w - 4, 6): s[h // 2, x] = sh   # a few woven dots, as in the painting
    return s


def _rug(inside, c, sh):
    inner = ndimage.binary_erosion(inside, iterations=2)
    s = np.full(inside.shape, -1); s[inside] = sh; s[inner] = c
    s[inside & ~ndimage.binary_erosion(inside)] = INK
    return s


def save(plate, zone_id):
    out = ROOT / "public/assets/zones" / zone_id; out.mkdir(parents=True, exist_ok=True)
    rgb = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in PAL], np.uint8)[plate.P]
    Image.fromarray(rgb).save(out / "plate.png", optimize=True)
    json.dump({"schema": "pcbang.zone-plate.v1", "zone": zone_id, "image": "plate.png", "scale": SCALE,
               "rect": plate.R, "palette": "art/palette/palette.json"}, open(out / "plate.json", "w"), indent=2)
    print(zone_id, "plate", plate.P.shape, (out / "plate.png").stat().st_size, "bytes")
