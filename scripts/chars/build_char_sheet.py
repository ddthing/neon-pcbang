"""Assemble a character sheet (32x48 cells, feet on y=47) from cleaned poses.

  python3 scripts/chars/build_boss_sheet.py [name]      (default: boss)

Inputs: art/<name>/final/{front,side_right,back}.png and, when present, sit_play/serve_clean/happy_chat.png.
Output: public/assets/chars/<name>/<name>.png + animation.json.
Rows: idle down/up/right/left (4f) · walk down/up/right/left (6f) · then each pose present (2f breath)."""
import sys
import json, numpy as np
from PIL import Image, ImageOps
import pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
NAME = sys.argv[1] if len(sys.argv) > 1 else 'boss'
F = str(ROOT / 'art' / NAME / 'final') + '/'
OUT = str(ROOT / 'public/assets/chars' / NAME) + '/'
import os; os.makedirs(OUT, exist_ok=True)
CW, CH, LEG = 32, 48, 43          # rows >= LEG are legs/feet
def L(n): return np.array(Image.open(F + n + '.png').convert('RGBA'))
views = {'down': L('front'), 'up': L('back'), 'right': L('side_right')}
views['left'] = np.array(ImageOps.mirror(Image.fromarray(views['right'])))
CW = views['down'].shape[1]  # 32, or wider for big tails (feet stay on the cell centre)

def blank(): return np.zeros((CH, CW, 4), np.uint8)
def paste(dst, src, dy=0, dx=0, rows=slice(0, CH), cols=slice(0, CW)):
    s = np.zeros_like(src); s[rows, cols] = src[rows, cols]
    s = np.roll(np.roll(s, dy, 0), dx, 1)
    m = s[..., 3] > 0; dst[m] = s[m]; return dst

def breathe(img, down):
    """Upper body sinks 1px (feet stay), for idle/pose breathing."""
    f = blank(); paste(f, img, 0, 0, rows=slice(LEG, CH))
    paste(f, img, 1 if down else 0, 0, rows=slice(0, LEG)); return f

def underlay(frame, base, rows, cols=slice(0, CW)):
    """Fill transparent holes in `frame` with the standing pose, only inside rows/cols (no new silhouettes)."""
    hole = frame[..., 3] == 0
    area = np.zeros(hole.shape, bool); area[rows, cols] = True
    take = hole & area & (base[..., 3] > 0)
    frame[take] = base[take]
    return frame

def walk_frames(img, side):
    """6-frame walk from one standing pose.
    front/back: feet lift 1px in turn, body bobs 1px on the passing frames; the hip rows are back-filled
    from the standing pose so no transparent line opens between body and legs.
    side: the two feet slide 1px apart/together; the seam between them is back-filled the same way."""
    frames = []
    mid = CW // 2
    if not side:
        cyc = [(0, 0, 0), (0, 1, 0), (-1, 1, 0), (0, 0, 0), (0, 0, 1), (-1, 0, 1)]
    else:
        cyc = [(0, 1, -1), (-1, 0, 0), (0, -1, 1), (0, -1, 1), (-1, 0, 0), (0, 1, -1)]
    legs = img[LEG:, :, 3] > 0; xs = np.where(legs.any(0))[0]
    cut = (xs.min() + xs.max() + 1) // 2 if len(xs) else mid
    for bdy, a, b in cyc:
        f = blank()
        if not side:
            paste(f, img, -a, 0, rows=slice(LEG, CH), cols=slice(0, mid))
            paste(f, img, -b, 0, rows=slice(LEG, CH), cols=slice(mid, CW))
        else:
            paste(f, img, 0, b, rows=slice(LEG, CH), cols=slice(0, cut))
            paste(f, img, 0, a, rows=slice(LEG, CH), cols=slice(cut, CW))
        paste(f, img, bdy, 0, rows=slice(0, LEG))
        underlay(f, img, slice(LEG - 2, LEG + 1))                 # hip band under a bobbing body
        if side:
            underlay(f, img, slice(LEG, CH - 1), slice(cut - 1, cut + 1))  # seam between the feet
        frames.append(f)
    return frames

rows, meta = [], {}
for d in ('down', 'up', 'right', 'left'):
    rows.append(('idle_' + d, [views[d], views[d], breathe(views[d], True), breathe(views[d], True)]))
def stride_frames(base, stride):
    """Side walk from a drawn stride pose: contact (stride) -> passing (standing) -> passing up 1px, twice."""
    up = blank(); paste(up, base, 0, 0, rows=slice(LEG, CH)); paste(up, base, -1, 0, rows=slice(0, LEG))
    underlay(up, base, slice(LEG - 2, LEG + 1))
    return [stride, base, up, stride, base, up]

STRIDE = F + 'walk_right_stride.png'
side_walk = stride_frames(views['right'], L('walk_right_stride')) if os.path.exists(STRIDE) else walk_frames(views['right'], True)
for d in ('down', 'up', 'right', 'left'):
    if d == 'right':
        fr = side_walk
    elif d == 'left':  # mirrored art
        fr = [np.array(ImageOps.mirror(Image.fromarray(x))) for x in side_walk]
    else:
        fr = walk_frames(views[d], False)
    rows.append(('walk_' + d, fr))
for n in ('sit_play', 'serve_clean', 'happy_chat'):
    if os.path.exists(F + n + '.png'):
        p = L(n); rows.append((n, [p, breathe(p, True)]))
COLS = 6
sheet = np.zeros((len(rows) * CH, COLS * CW, 4), np.uint8)
anims = {}
for r, (name, frames) in enumerate(rows):
    for c, f in enumerate(frames): sheet[r*CH:(r+1)*CH, c*CW:(c+1)*CW] = f
    anims[name] = {"row": r, "frames": len(frames)}
Image.fromarray(sheet).save(OUT + NAME + '.png', optimize=True)
json.dump({"schema": "pcbang.chars.v1", "image": NAME + ".png", "cell": [CW, CH], "foot": [CW // 2, 47],
           "fps": 12, "columns": COLS, "animations": anims}, open(OUT + 'animation.json', 'w'), indent=2)
print(NAME, sheet.shape, os.path.getsize(OUT + NAME + '.png'), list(anims))
