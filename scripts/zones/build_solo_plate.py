"""Build the 1인 집중 부스 (solo) zone plate: 88x124 plate px = the zone rect 176x248 at half resolution.

Layout follows the Gemini painting (art/zones/solo/src.png) but is laid out on the engine's seats, which own the
coordinates (Notion 7-C step 3: fix the art, never the seats). Plants and the heart rug are cut from the pixelized
painting (art/zones/solo/raw.npy, made by pixelize_plate.py); floor, wall, window, booth frames and the border are
drawn in the 16-colour house palette.

  python3 scripts/zones/build_solo_plate.py
"""
import json, pathlib, subprocess, numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAL = [c["hex"] for c in json.load(open(ROOT / "art/palette/palette.json"))["colors"]]
INK, OUTB, CREAM, CREAM_HI, WOOD_L, WOOD_M, WOOD_D, PINK, PINK_SH, LAV, LAV_SH, GOLD, GOLD_HI, GOLD_D, MINT, MINT_D = range(16)
SCALE = 2

zone = json.loads(subprocess.check_output(
    ["node", "-e", 'import("./public/tycoon-engine.mjs").then(m=>console.log(JSON.stringify(m.ZONES.find(z=>z.id==="solo"))))'],
    cwd=ROOT))
R = zone["rect"]; PW, PH = R["w"] // SCALE, R["h"] // SCALE
P = np.full((PH, PW), CREAM)
def px(wx, wy): return (wx - R["x"]) // SCALE, (wy - R["y"]) // SCALE
def rect(x0, y0, x1, y1, c): P[max(0, y0):y1, max(0, x0):x1] = c

# floor: light parquet planks, 4 px tall with staggered 12 px seams (calm under the desks)
for y in range(PH):
    for x in range(PW):
        row = y // 4
        seam_x = (x + (row % 3) * 4) % 12 == 0
        P[y, x] = WOOD_L if (y % 4 == 3 or seam_x) else (CREAM if row % 2 == 0 else CREAM_HI)

# back wall with plank lines and a window in the middle
WALL = 7
rect(0, 0, PW, WALL, WOOD_M)
for x in range(2, PW, 3): rect(x, 1, x + 1, WALL - 1, WOOD_D)
rect(0, WALL - 1, PW, WALL, WOOD_D)
wx0 = PW // 2 - 8
rect(wx0, 1, wx0 + 16, WALL - 1, INK); rect(wx0 + 1, 2, wx0 + 15, WALL - 2, CREAM_HI)
rect(wx0 + 7, 2, wx0 + 9, WALL - 2, INK); rect(wx0 + 1, 2, wx0 + 7, 3, LAV); rect(wx0 + 9, 2, wx0 + 15, 3, LAV)

# booth frames: one per seat, enclosing the chair and the desk (colours from the painting)
frame_cols = {"so-0": (LAV, LAV_SH), "so-1": (LAV, LAV_SH), "so-2": (PINK, PINK_SH), "so-3": (WOOD_M, WOOD_D)}
for s in zone["seats"]:
    cx, cy = px(s["x"], s["y"])
    dx, dy = px(s["deskX"], s["deskY"])
    left = min(cx, dx) - 8 if s["dir"] == "right" else dx - 2
    right = cx + 9 if s["dir"] == "left" else dx + 12
    left, right = max(1, left), min(PW - 1, right)
    top, bot = dy - 4, cy + 6
    c, sh = frame_cols[s["id"]]
    rect(left, top, right, top + 2, c); rect(left, bot - 2, right, bot, c)
    rect(left, top, left + 2, bot, c); rect(right - 2, top, right, bot, c)
    rect(left + 2, top + 2, right - 2, top + 3, sh)            # inner shadow line under the top rail
    rect(left, bot, right, bot + 1, sh)                        # shadow on the floor

# plants (hand-drawn in the painting's style; pot colours from the painting) and the heart rug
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
def plant(pot, pot_sh):
    key = {"o": INK, "m": MINT, "M": MINT_D, "P": pot, "p": pot_sh, " ": -1}
    return np.array([[key[c] for c in row] for row in PLANT])
def stamp(s, x, y):
    h, w = s.shape
    for yy in range(h):
        for xx in range(w):
            if s[yy, xx] >= 0 and 0 <= y + yy < PH and 0 <= x + xx < PW: P[y + yy, x + xx] = s[yy, xx]
def heart_rug(w=26, h=21):
    from scipy import ndimage
    yy, xx = np.mgrid[0:h, 0:w] + 0.5
    r = w * 0.26
    lobes = ((xx - w * 0.29) ** 2 + (yy - h * 0.33) ** 2 <= r * r) | ((xx - w * 0.71) ** 2 + (yy - h * 0.33) ** 2 <= r * r)
    t = (yy - h * 0.42) / (h - h * 0.42)                       # 0 at the lobes' waist, 1 at the tip
    tri = (t >= 0) & (np.abs(xx - w / 2) <= (1 - t) * w * 0.49)
    inside = lobes | tri
    inner = ndimage.binary_erosion(inside, iterations=3)
    s = np.full((h, w), -1); s[inside] = PINK_SH; s[inner] = PINK
    s[inside & ~ndimage.binary_erosion(inside)] = INK
    return s
stamp(plant(PINK, PINK_SH), 3, 46); stamp(plant(MINT, MINT_D), PW - 13, 46)
stamp(plant(LAV, LAV_SH), 3, PH - 15); stamp(plant(WOOD_D, GOLD_D), PW - 13, PH - 15)
heart = heart_rug()
stamp(heart, PW // 2 - heart.shape[1] // 2, PH - heart.shape[0] - 4)

# border: ink outline + wood rim, with the door gap at the bottom centre
rect(0, 0, PW, 1, INK); rect(0, 0, 1, PH, INK); rect(PW - 1, 0, PW, PH, INK); rect(0, PH - 1, PW, PH, INK)
rect(1, 1, 2, PH - 1, WOOD_D); rect(PW - 2, 1, PW - 1, PH - 1, WOOD_D); rect(1, PH - 2, PW - 1, PH - 1, WOOD_D)
d0 = PW // 2 - 8; P[PH - 2:PH, d0:d0 + 16] = CREAM

out = ROOT / "public/assets/zones/solo"; out.mkdir(parents=True, exist_ok=True)
rgb = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in PAL], np.uint8)[P]
Image.fromarray(rgb).save(out / "plate.png", optimize=True)
json.dump({"schema": "pcbang.zone-plate.v1", "zone": "solo", "image": "plate.png", "scale": SCALE,
           "rect": R, "palette": "art/palette/palette.json"}, open(out / "plate.json", "w"), indent=2)
print("plate", P.shape, (out / "plate.png").stat().st_size, "bytes")
