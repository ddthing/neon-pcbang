"""Assemble the boss cat sheet (32x48 cells, feet on y=47) from the cleaned poses.
Rows: idle down/up/right/left (4f) · walk down/up/right/left (6f) · sit_play · serve_clean · happy_chat (2f breath)."""
import json, numpy as np
from PIL import Image, ImageOps
import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
F = str(ROOT / 'art/boss/final') + '/'
OUT = str(ROOT / 'public/assets/chars/boss') + '/'
import os; os.makedirs(OUT, exist_ok=True)
CW, CH, LEG = 32, 48, 43          # rows >= LEG are legs/feet
def L(n): return np.array(Image.open(F + n + '.png').convert('RGBA'))
views = {'down': L('front'), 'up': L('back'), 'right': L('side_right')}
views['left'] = np.array(ImageOps.mirror(Image.fromarray(views['right'])))

def blank(): return np.zeros((CH, CW, 4), np.uint8)
def paste(dst, src, dy=0, dx=0, rows=slice(0, CH), cols=slice(0, CW)):
    s = np.zeros_like(src); s[rows, cols] = src[rows, cols]
    s = np.roll(np.roll(s, dy, 0), dx, 1)
    m = s[..., 3] > 0; dst[m] = s[m]; return dst

def breathe(img, down):
    """Upper body sinks 1px (feet stay), for idle/pose breathing."""
    f = blank(); paste(f, img, 0, 0, rows=slice(LEG, CH))
    paste(f, img, 1 if down else 0, 0, rows=slice(0, LEG)); return f

def walk_frames(img, side):
    frames = []
    # (body_dy, left_foot_lift, right_foot_lift) or for side views (body_dy, front_dx, back_dx)
    cyc = [(0,0,0),(-1,1,0),(-1,2,0),(0,0,0),(-1,0,1),(-1,0,2)] if not side else \
          [(0,1,-1),(-1,0,0),(0,-1,1),(0,-1,1),(-1,0,0),(0,1,-1)]
    mid = CW // 2
    for bdy, a, b in cyc:
        f = blank()
        if not side:
            paste(f, img, -a, 0, rows=slice(LEG, CH), cols=slice(0, mid))
            paste(f, img, -b, 0, rows=slice(LEG, CH), cols=slice(mid, CW))
        else:
            # split the two feet by column on the leg rows (front foot = toward facing side)
            legs = img[LEG:, :, 3] > 0; xs = np.where(legs.any(0))[0]
            cut = (xs.min() + xs.max() + 1) // 2 if len(xs) else mid
            paste(f, img, 0, b, rows=slice(LEG, CH), cols=slice(0, cut))
            paste(f, img, 0, a, rows=slice(LEG, CH), cols=slice(cut, CW))
        paste(f, img, bdy, 0, rows=slice(0, LEG))
        frames.append(f)
    return frames

rows, meta = [], {}
for d in ('down', 'up', 'right', 'left'):
    rows.append(('idle_' + d, [views[d], views[d], breathe(views[d], True), breathe(views[d], True)]))
for d in ('down', 'up', 'right', 'left'):
    fr = walk_frames(views[d], d in ('right', 'left'))
    if d == 'left':  # mirrored art: swap which foot leads so it matches 'right'
        fr = [np.array(ImageOps.mirror(Image.fromarray(x))) for x in walk_frames(views['right'], True)]
    rows.append(('walk_' + d, fr))
for n in ('sit_play', 'serve_clean', 'happy_chat'):
    p = L(n); rows.append((n, [p, breathe(p, True)]))
COLS = 6
sheet = np.zeros((len(rows) * CH, COLS * CW, 4), np.uint8)
anims = {}
for r, (name, frames) in enumerate(rows):
    for c, f in enumerate(frames): sheet[r*CH:(r+1)*CH, c*CW:(c+1)*CW] = f
    anims[name] = {"row": r, "frames": len(frames)}
Image.fromarray(sheet).save(OUT + 'boss.png', optimize=True)
json.dump({"schema": "pcbang.chars.v1", "image": "boss.png", "cell": [CW, CH], "foot": [16, 47],
           "fps": 12, "columns": COLS, "animations": anims}, open(OUT + 'animation.json', 'w'), indent=2)
print(sheet.shape, os.path.getsize(OUT + 'boss.png'), list(anims))
