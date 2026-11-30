"""Pixelize a Gemini zone painting (magenta #FF00FF surround) to the zone plate grid in the 16-colour house palette.

  python3 scripts/zones/pixelize_plate.py SRC OUT.png --width 88

The room (non-magenta bounding box) is scaled so its width is --width plate pixels (plate = half the world
resolution, drawn at 2x), each plate pixel taking the most common palette colour of its source block.
"""
import argparse, json, pathlib, numpy as np
from PIL import Image
from collections import Counter

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAL = [c["hex"] for c in json.load(open(ROOT / "art/palette/palette.json"))["colors"]]
RGB = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in PAL], float)

# Gold shades are kept for yellow rugs/flowers only: the paintings' orange-brown wood would otherwise snap to
# gold-dark and read as a saturated orange frame, so wood-ish browns are matched against the wood ramp instead.
EXCLUDE_FOR_WOOD = (13,)

def to_palette(img, exclude=EXCLUDE_FOR_WOOD):
    """Nearest house colour per pixel (redmean distance)."""
    flat = img.reshape(-1, 3)
    rm = (flat[:, None, 0] + RGB[None, :, 0]) / 2
    d = (2 + rm / 256) * (flat[:, None, 0] - RGB[None, :, 0]) ** 2 + 4 * (flat[:, None, 1] - RGB[None, :, 1]) ** 2 \
        + (2 + (255 - rm) / 256) * (flat[:, None, 2] - RGB[None, :, 2]) ** 2
    d[:, list(exclude)] = np.inf
    return d.argmin(1).reshape(img.shape[:2])

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("src"); ap.add_argument("out"); ap.add_argument("--width", type=int, required=True)
    a = ap.parse_args()
    img = np.array(Image.open(a.src).convert("RGB")).astype(float); H, W, _ = img.shape
    fg = np.sqrt(((img - [255, 0, 255]) ** 2).sum(2)) > 120; fg[H - 260:, W - 260:] = False
    ys, xs = np.where(fg); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    crop = img[y0:y1, x0:x1]; S = (x1 - x0) / a.width; h = int(round((y1 - y0) / S))
    idx = np.zeros((h, a.width), int)
    pidx = to_palette(crop)
    for ty in range(h):
        for tx in range(a.width):
            # sample the inner 60% of each block: the paintings' own pixel edges blur into neighbours
            y0, y1 = ty * S, (ty + 1) * S; x0, x1 = tx * S, (tx + 1) * S
            m = 0.2 * S
            b = pidx[int(y0 + m):max(int(y0 + m) + 1, int(y1 - m)), int(x0 + m):max(int(x0 + m) + 1, int(x1 - m))]
            idx[ty, tx] = Counter(b.ravel().tolist()).most_common(1)[0][0]
    out = RGB[idx].astype(np.uint8)
    Image.fromarray(out).save(a.out)
    np.save(str(a.out).replace(".png", ".npy"), idx)
    print(a.out, out.shape, "source px per plate px", round(S, 2))

if __name__ == "__main__":
    main()
