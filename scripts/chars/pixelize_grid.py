"""Pixelize a Gemini render (magenta #FF00FF background) into a 32x48 sprite cell, feet on row 47.

  python3 pixelize_grid.py SRC OUT [--palette cat|bear] [--fit x0,y0,x1,y1] [--allow a,b] [--drop a,b]

Without --fit the boss master's grid is used (source 657 px tall -> 40 px, master at (2, 8)), so a pose drawn at the
same size and place as the master lines up pixel for pixel. With --fit, that box is scaled to 40 px tall and centred
on the figure's centre of mass (props in --drop colours are ignored for the centring).
--drop lists palette colours that are props/background (e.g. a vacuum cleaner); they and outline pixels that only
outlined them are removed. Prints the result as a character grid for hand touch-ups (see touchup.py).
"""
import argparse, numpy as np
from PIL import Image
from scipy import ndimage
from collections import Counter

OUTLINE = (0x5C, 0x47, 0x42)
COMMON = {
    "outline": OUTLINE, "eye": (0xFB, 0xEE, 0xBA), "pink": (0xF4, 0xB8, 0xB1), "mouth": (0xE0, 0x6E, 0x7A),
    "gray": (0xA6, 0xA7, 0x9D), "taupe": (0x95, 0x82, 0x7D), "bread": (0xE6, 0xA4, 0x5C), "bread-sh": (0xB8, 0x76, 0x3E),
    "wood": (0x8A, 0x5E, 0x48), "kbd": (0x4A, 0x48, 0x50),
    "sky": (0xAF, 0xCE, 0xF8), "teal": (0xB5, 0xE1, 0xDE), "steel": (0xBE, 0xBD, 0xC0), "steel-sh": (0x92, 0x8D, 0x97),
}
PALETTES = {
    "cat": {**COMMON, "fur": (0x55, 0x50, 0x51), "cream": (0xFB, 0xEB, 0xD4), "mint": (0xBD, 0xED, 0xBE),
            "mint-sh": (0x9E, 0xD4, 0xB1), "lav": (0xC7, 0xA9, 0xE3), "lav-sh": (0x86, 0x7C, 0xC5)},
    "calico": {**COMMON, "fur": (0xFE, 0xEC, 0xD1), "orange": (0xF9, 0xA8, 0x65), "patch": (0x7A, 0x55, 0x4C),
               "apron": (0xFD, 0xBE, 0xD8), "apron-sh": (0xC8, 0x85, 0x9A), "cheek": (0xF7, 0xB5, 0xA9),
               "mop": (0xD6, 0xD2, 0xD6), "mop-sh": (0xA4, 0x96, 0x94), "mop-b": (0x9A, 0x97, 0xA6), "handle": (0xAD, 0x9B, 0x89),
               "mop-c": (0xC5, 0xB1, 0xB2)},
    "squirrel": {**COMMON, "fur": (0xDE, 0x9D, 0x76), "fur-sh": (0xA0, 0x66, 0x52), "cream": (0xFE, 0xE8, 0xD0),
                 "patch": (0x7E, 0x53, 0x49), "orange": (0xEE, 0x8E, 0x5E), "blue": (0xA5, 0xCC, 0xE8),
                 "blue-sh": (0x80, 0x92, 0xB9), "cheek": (0xF8, 0xB5, 0x9A), "wrench": (0xCC, 0xC2, 0xC4),
                 "wrench-sh": (0xB3, 0x9C, 0x99), "wrench-d": (0x80, 0x74, 0x7F)},
    "dog": {**COMMON, "fur": (0xFE, 0xEA, 0xD3), "tan": (0xF8, 0xD1, 0xAF), "ear": (0xE6, 0xB5, 0x8F),
            "navy": (0x3E, 0x42, 0x60), "navy-d": (0x2A, 0x2D, 0x49), "board": (0x9E, 0x66, 0x57), "board-l": (0xBC, 0x8C, 0x78),
            "tie": (0xE9, 0x6E, 0x77), "clip": (0xC2, 0xC3, 0xCD), "vac": (0xC2, 0xE1, 0xFB), "vac-g": (0xA1, 0x9E, 0xA5),
            "vac-d": (0x7E, 0x7B, 0x92)},
    "bear": {**COMMON, "fur": (0xD4, 0x9A, 0x88), "fur-sh": (0xB0, 0x76, 0x6E), "tan": (0xFD, 0xDD, 0xBC),
             "apron": (0xFE, 0xC2, 0xDA), "apron-sh": (0xF2, 0xA2, 0xB8), "heart": (0xE8, 0x7F, 0x9A)},
}
BASE = {
    "cat": ["outline", "fur", "cream", "mint", "mint-sh", "lav", "lav-sh", "sky", "pink", "eye", "gray", "taupe"],
    "bear": ["outline", "fur", "fur-sh", "tan", "apron", "apron-sh", "heart", "pink"],
    "calico": ["outline", "fur", "orange", "patch", "apron", "apron-sh", "cheek"],
    "dog": ["outline", "fur", "tan", "ear", "navy", "navy-d", "board", "board-l", "tie", "pink"],
    "squirrel": ["outline", "fur", "fur-sh", "cream", "patch", "orange", "blue", "blue-sh", "cheek"],
}
KEY = {"outline": "o", "fur": "#", "cream": ".", "mint": "m", "mint-sh": "M", "lav": "L", "lav-sh": "V", "sky": "s",
       "pink": "p", "eye": "y", "mouth": "r", "gray": "g", "taupe": "t", "bread": "b", "bread-sh": "B", "wood": "w",
       "kbd": "k", "fur-sh": "f", "tan": "n", "apron": "a", "apron-sh": "A", "heart": "h", "teal": "T", "steel": "S",
       "steel-sh": "Z", "orange": "O", "patch": "P", "cheek": "c", "mop": "1", "mop-sh": "2", "mop-b": "3",
       "handle": "4", "mop-c": "5", "blue": "u", "blue-sh": "U", "wrench": "6", "wrench-sh": "7", "wrench-d": "8", "ear": "e", "navy": "v", "navy-d": "V", "board": "b", "board-l": "B", "tie": "r",
       "clip": "9", "vac": "0", "vac-g": "!", "vac-d": "?"}

S0 = 657 / 40
GX0, GY0 = 1158 - 2 * S0, 388 - 8 * S0

ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("out")
ap.add_argument("--palette", default="cat", choices=sorted(PALETTES))
ap.add_argument("--fit", default=None)
ap.add_argument("--allow", default="")
ap.add_argument("--drop", default="")
ap.add_argument("--cut-below", type=int, default=None)
ap.add_argument("--width", type=int, default=32, help="cell width (wide characters such as a big tail: 64)")
ap.add_argument("--anchor-x", type=int, default=None, help="with --fit: source x that lands on the cell centre (e.g. between the feet)")
ap.add_argument("--patch", type=int, default=0,
                help="dark fur patches: dark areas thicker than this many source px become 'patch' instead of outline")
a = ap.parse_args()

PAL = PALETTES[a.palette]
drop_names = [n for n in a.drop.split(",") if n]
use = BASE[a.palette] + [n for n in a.allow.split(",") if n] + drop_names
cols = np.array([PAL[n] for n in use], float)
o = use.index("outline")
drop = {use.index(n) for n in drop_names}

img = np.array(Image.open(a.src).convert("RGB")).astype(float); H, W, _ = img.shape
mag = np.sqrt(((img - [255, 0, 255]) ** 2).sum(2))
fg = mag > 90; fg[H - 260:, W - 260:] = False  # Gemini watermark corner
idx = ((cols[None] - img.reshape(-1, 3)[:, None]) ** 2).sum(2).argmin(1).reshape(H, W)
r, g, b = img[..., 0], img[..., 1], img[..., 2]
idx[(r > g + 12) & (r < 140) & (g < 90) & (b < 90)] = o   # dark brown line art -> outline
idx[(mag <= 160) & fg] = o                                 # magenta-blended fringe
if a.patch:
    # line art is thin; a dark area that survives an opening wider than the line is a fur patch
    dark = fg & (idx == o) & (mag > 160)
    thick = ndimage.binary_opening(dark, structure=np.ones((a.patch, a.patch), bool))
    idx[thick] = use.index("patch")

if a.fit:
    fx0, fy0, fx1, fy1 = map(int, a.fit.split(","))
    clip = np.zeros_like(fg); clip[fy0:fy1, fx0:fx1] = True; fg &= clip
    S = (fy1 - fy0) / 40; GY = fy0 - 8 * S
    body = fg & ~np.isin(idx, list(drop)) & (idx != o)
    cx = a.anchor_x if a.anchor_x is not None else np.where(body)[1].mean()
    GX = cx - (a.width / 2) * S
else:
    lab, k = ndimage.label(fg); fg = lab == (np.argmax(ndimage.sum(fg, lab, range(1, k + 1))) + 1)
    S, GX, GY = S0, GX0 + (32 - a.width) / 2 * S0, GY0
if a.cut_below: fg[a.cut_below:] = False

CW = a.width
out = np.full((48, CW), -1)
for ty in range(48):
    for tx in range(CW):
        y0, y1 = int(GY + ty * S), int(GY + (ty + 1) * S); x0, x1 = int(GX + tx * S), int(GX + (tx + 1) * S)
        if y1 <= 0 or x1 <= 0 or y0 >= H or x0 >= W: continue
        mm = fg[max(0, y0):y1, max(0, x0):x1]; ii = idx[max(0, y0):y1, max(0, x0):x1]
        if mm.mean() < 0.5: continue
        v = Counter(ii[mm].tolist()).most_common(1)[0][0]
        if v not in drop: out[ty, tx] = v

def neighbours(y, x, r=1):
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if (dy or dx) and 0 <= y + dy < 48 and 0 <= x + dx < CW: yield out[y + dy, x + dx]

# outline pixels that only outlined a dropped prop: no body colour anywhere around them
for _ in range(3):
    stray = [(y, x) for (y, x), v in np.ndenumerate(out) if v == o and not any(n >= 0 and n != o for n in neighbours(y, x))]
    for y, x in stray: out[y, x] = -1
lab2, k2 = ndimage.label(out >= 0)
if k2 > 1:
    keep = np.argmax(ndimage.sum(out >= 0, lab2, range(1, k2 + 1))) + 1; out[lab2 != keep] = -1
edge = out.copy()
for (y, x), v in np.ndenumerate(out):
    if v < 0: continue
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        yy, xx = y + dy, x + dx
        if not (0 <= yy < 48 and 0 <= xx < CW) or out[yy, xx] < 0: edge[y, x] = o; break
rgba = np.zeros((48, CW, 4), np.uint8)
for (y, x), v in np.ndenumerate(edge):
    if v >= 0: rgba[y, x, :3] = PAL[use[v]]; rgba[y, x, 3] = 255
Image.fromarray(rgba).save(a.out)
for y in range(48):
    print(f"{y:2d} " + "".join(" " if v < 0 else KEY[use[v]] for v in edge[y]))
