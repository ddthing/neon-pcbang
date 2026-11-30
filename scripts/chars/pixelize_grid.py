"""Pixelize Gemini poses on the boss master's exact grid (same scale/origin), into a 32x48 cell.
usage: pixelize_grid.py SRC OUT [--cut-below Y] [--drop wood,kbd]"""
import argparse, numpy as np
from PIL import Image
from scipy import ndimage
from collections import Counter
S = 657 / 40                      # source px per sprite px (master: 657 px tall -> 40 px)
GX, GY = 1158 - 2 * S, 388 - 8 * S  # grid origin so the master sits at (2, 8) in a 32x48 cell
PAL = {
  "outline": (0x5C,0x47,0x42), "fur": (0x55,0x50,0x51),
  "cream": (0xFB,0xEB,0xD4), "mint": (0xBD,0xED,0xBE), "mint-sh": (0x9E,0xD4,0xB1),
  "lav": (0xC7,0xA9,0xE3), "lav-sh": (0x86,0x7C,0xC5), "sky": (0xAF,0xCE,0xF8),
  "pink": (0xF4,0xB8,0xB1), "eye": (0xFB,0xEE,0xBA), "mouth": (0xE0,0x6E,0x7A),
  "gray": (0xA6,0xA7,0x9D), "taupe": (0x95,0x82,0x7D),
  "bread": (0xE6,0xA4,0x5C), "bread-sh": (0xB8,0x76,0x3E),
  "wood": (0x8A,0x5E,0x48), "kbd": (0x4A,0x48,0x50),
}
ap = argparse.ArgumentParser(); ap.add_argument("src"); ap.add_argument("out")
ap.add_argument("--cut-below", type=int, default=None, help="drop source rows below this y")
ap.add_argument("--drop", default="", help="palette names to treat as background")
ap.add_argument("--allow", default="", help="extra palette names allowed (others never chosen)")
ap.add_argument("--fit", default=None, help="x0,y0,x1,y1: fit this figure to 40px tall, feet on row 47, centred on its centre of mass")
a = ap.parse_args()
base = ["outline","fur","cream","mint","mint-sh","lav","lav-sh","sky","pink","eye","gray","taupe"]
use = base + [n for n in a.allow.split(",") if n] + [n for n in a.drop.split(",") if n]
cols = np.array([PAL[n] for n in use], float)
img = np.array(Image.open(a.src).convert("RGB")).astype(float); H, W, _ = img.shape
mag = np.sqrt(((img - [255,0,255]) ** 2).sum(2)); fg = mag > 90; fg[H-260:, W-260:] = False
lab, k = ndimage.label(fg); big = np.argmax(ndimage.sum(fg, lab, range(1, k + 1))) + 1; fg = lab == big
if a.fit:
    fx0, fy0, fx1, fy1 = map(int, a.fit.split(","))
    fg = np.sqrt(((img - [255,0,255]) ** 2).sum(2)) > 90; fg[H-260:, W-260:] = False
    clip = np.zeros_like(fg); clip[fy0:fy1, fx0:fx1] = True; fg &= clip
    S = (fy1 - fy0) / 40; GY = fy0 - 8 * S
    cx = np.where(fg)[1].mean(); GX = cx - 16 * S
if a.cut_below: fg[a.cut_below:] = False
idx = ((cols[None] - img.reshape(-1,3)[:, None]) ** 2).sum(2).argmin(1).reshape(H, W)
r, g, b = img[...,0], img[...,1], img[...,2]
o = use.index("outline")
idx[(r > g + 12) & (r < 140) & (g < 90) & (b < 90)] = o   # dark brown blends -> outline
idx[(mag <= 160) & fg] = o                                 # magenta fringe
drop = {use.index(n) for n in a.drop.split(",") if n}
out = np.full((48, 32), -1)
for ty in range(48):
    for tx in range(32):
        y0, y1 = int(GY + ty * S), int(GY + (ty + 1) * S); x0, x1 = int(GX + tx * S), int(GX + (tx + 1) * S)
        if y1 <= 0 or x1 <= 0 or y0 >= H or x0 >= W: continue
        mm = fg[max(0,y0):y1, max(0,x0):x1]; ii = idx[max(0,y0):y1, max(0,x0):x1]
        if mm.mean() < 0.5: continue
        v = Counter(ii[mm].tolist()).most_common(1)[0][0]
        if v in drop: continue
        out[ty, tx] = v
# keep the largest connected sprite blob, then a 1px outline on the silhouette edge
lab2, k2 = ndimage.label(out >= 0)
if k2 > 1:
    keep = np.argmax(ndimage.sum(out >= 0, lab2, range(1, k2 + 1))) + 1; out[(lab2 != keep)] = -1
edge = out.copy()
for (y, x), v in np.ndenumerate(out):
    if v < 0: continue
    for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
        yy, xx = y + dy, x + dx
        if not (0 <= yy < 48 and 0 <= xx < 32) or out[yy, xx] < 0: edge[y, x] = o; break
rgba = np.zeros((48, 32, 4), np.uint8)
for (y, x), v in np.ndenumerate(edge):
    if v >= 0: rgba[y, x, :3] = PAL[use[v]]; rgba[y, x, 3] = 255
Image.fromarray(rgba).save(a.out)
KEY = {"outline":"o","fur":"#","cream":".","mint":"m","mint-sh":"M","lav":"L","lav-sh":"V","sky":"s","pink":"p","eye":"y","mouth":"r","gray":"g","taupe":"t","bread":"b","bread-sh":"B","wood":"w","kbd":"k"}
for y in range(48):
    print(f"{y:2d} " + "".join(" " if v < 0 else KEY[use[v]] for v in edge[y]))
