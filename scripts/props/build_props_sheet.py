"""High-precision native-grid pixel-art extractor for the two uploaded prop sheets.

Recovers each sprite on its TRUE native art-pixel grid (S = 1024 / 480 ≈ 2.1333 px/cell)
using per-sprite sub-pixel phase locking, tight inner-core sampling (avoiding JPEG edge
ringing), frequency-ordered color consolidation (removing JPEG blotches while preserving
all dark gray, charcoal, screen, food, and accent colors faithfully), binary alpha (0/255),
and clean magenta background removal.

Outputs:
  - public/assets/props/pcbang-props.png
  - public/assets/props/props.json  (includes both native w/h and world drawW/drawH)
  - Zoomed preview PNGs in the artifact directory for visual review.
"""
from collections import Counter, deque
import hashlib
import json
import pathlib
import numpy as np
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parents[2]
ART_DIR = ROOT / "art" / "props"
OUT_DIR = ROOT / "public" / "assets" / "props"
PREVIEW_DIR = pathlib.Path(
    r"C:\Users\김소연\.gemini\antigravity\brain\2a321108-2d48-4114-8efc-7b472336ccf3"
)

S1_PATH = ART_DIR / "pc-chairs-src.jpg"
S2_PATH = ART_DIR / "store-facilities-src.jpg"

PITCH = 1024.0 / 480.0  # 2.133333... exact native pixel-art pitch of both 1024x571 sheets
OUTLINE_DARK = np.array([0x46, 0x37, 0x38], dtype=np.uint8)
WARM_WHITE = np.array([0xFF, 0xF7, 0xEC], dtype=np.uint8)


def load_clean_sheet(path: pathlib.Path, watermark_box=(980, 520)):
    """Load JPEG sheet, border-flood-fill magenta #FF00FF bg, and trim only outer magenta fringe."""
    rgb = np.array(Image.open(path).convert("RGB"), dtype=np.float32)
    h, w, _ = rgb.shape
    mag = np.sqrt(((rgb - np.array([255.0, 0.0, 255.0])) ** 2).sum(axis=2))
    cand = mag < 112.0

    # Border 4-connected flood-fill so interior pink/lavender/magenta pixels are never touched
    bg = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        if cand[0, x]:
            bg[0, x] = True
            q.append((0, x))
        if cand[h - 1, x] and not bg[h - 1, x]:
            bg[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if cand[y, 0] and not bg[y, 0]:
            bg[y, 0] = True
            q.append((y, 0))
        if cand[y, w - 1] and not bg[y, w - 1]:
            bg[y, w - 1] = True
            q.append((y, w - 1))
    while q:
        y, x = q.popleft()
        if y > 0 and not bg[y - 1, x] and cand[y - 1, x]:
            bg[y - 1, x] = True
            q.append((y - 1, x))
        if y + 1 < h and not bg[y + 1, x] and cand[y + 1, x]:
            bg[y + 1, x] = True
            q.append((y + 1, x))
        if x > 0 and not bg[y, x - 1] and cand[y, x - 1]:
            bg[y, x - 1] = True
            q.append((y, x - 1))
        if x + 1 < w and not bg[y, x + 1] and cand[y, x + 1]:
            bg[y, x + 1] = True
            q.append((y, x + 1))

    fg = ~bg
    # Remove only the bottom-right Gemini sparkle without clipping plant_tree pot
    wx0, wy0 = watermark_box
    fg[wy0:, wx0:] = False

    # Trim 1px outer magenta halo caused by JPEG ringing next to #FF00FF
    def outer_ring(mask):
        ring = np.zeros_like(mask)
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ys = slice(max(0, dy), h + min(0, dy))
            xs = slice(max(0, dx), w + min(0, dx))
            ys0 = slice(max(0, -dy), h + min(0, -dy))
            xs0 = slice(max(0, -dx), w + min(0, -dx))
            ring[ys, xs] |= (~mask)[ys0, xs0]
        return ring & mask

    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    ring1 = outer_ring(fg)
    halo = ring1 & (mag < 165.0) & (r > g + 35.0) & (b > g + 35.0)
    fg[halo] = False

    # Clean remaining faint magenta tint ONLY on the outermost 1px contour
    rgb_u8 = np.clip(np.round(rgb), 0, 255).astype(np.uint8)
    ring2 = outer_ring(fg)
    dark_halo = ring2 & (mag < 185.0) & (r > g + 22.0) & (b > g + 22.0) & ((r + g + b) < 390.0)
    rgb_u8[dark_halo] = OUTLINE_DARK

    return rgb_u8, fg


def find_best_phase(crop_rgb: np.ndarray, pitch: float) -> tuple[float, float]:
    """Find sub-pixel grid phase (phase_x, phase_y) in [0, pitch) maximizing boundary gradient energy."""
    f = crop_rgb.astype(np.float32)
    h, w, _ = f.shape
    dx = np.abs(np.diff(f, axis=1)).mean(axis=(0, 2))  # len w-1, boundary between x and x+1 is at x+1
    dy = np.abs(np.diff(f, axis=0)).mean(axis=(1, 2))  # len h-1

    def best_1d(sig, length):
        best_s = -1.0
        best_ph = 0.0
        steps = 32
        for i in range(steps):
            ph = (i / steps) * pitch
            # grid boundary positions in [1, length-1]
            pos = np.arange(ph, length - 0.5, pitch)
            idx = np.round(pos).astype(int) - 1
            idx = idx[(idx >= 0) & (idx < len(sig))]
            if len(idx) == 0:
                continue
            s = float(sig[idx].mean())
            if s > best_s:
                best_s = s
                best_ph = ph
        return best_ph

    return best_1d(dx, w), best_1d(dy, h)


def consolidate_colors(rgba: np.ndarray, dist_thresh: float = 16.0) -> np.ndarray:
    """Eliminate JPEG color speckles by clustering perceptually close colors per sprite
    without destroying intentional dark gray, outline, or pastel ramp shades."""
    out = rgba.copy()
    mask = out[..., 3] == 255
    if not mask.any():
        return out
    pixels = out[mask, :3]

    # Pre-bucket tiny ±2 JPEG jitter, then sort by frequency descending
    buckets = (pixels // 4) * 4
    counts = Counter(map(tuple, buckets.tolist()))

    # Compute true median RGB for each bucket
    bucket_medians = {}
    for bcol, cnt in counts.items():
        m = np.all(buckets == bcol, axis=1)
        med = np.median(pixels[m], axis=0)
        bucket_medians[bcol] = (med, cnt)

    reps = []  # list of (rgb_float, weight)
    mapping = {}
    for bcol, _ in counts.most_common():
        med, cnt = bucket_medians[bcol]
        best_idx = -1
        best_d = 1e9
        for i, (rcol, _) in enumerate(reps):
            # Redmean perceptual RGB distance
            rm = 0.5 * (med[0] + rcol[0])
            dr = med[0] - rcol[0]
            dg = med[1] - rcol[1]
            db = med[2] - rcol[2]
            d = np.sqrt((2 + rm / 256.0) * dr * dr + 4.0 * dg * dg + (2 + (255 - rm) / 256.0) * db * db) / 2.2
            if d < best_d:
                best_d = d
                best_idx = i
        if best_idx >= 0 and best_d <= dist_thresh:
            mapping[bcol] = reps[best_idx][0]
        else:
            reps.append((med, cnt))
            mapping[bcol] = med

    # Apply consolidated colors
    new_px = np.empty_like(pixels)
    for bcol, target in mapping.items():
        m = np.all(buckets == bcol, axis=1)
        c = np.clip(np.round(target), 0, 255).astype(np.uint8)
        # Keep strictly no pure #000000 and no pure #FFFFFF
        if int(c[0]) <= 18 and int(c[1]) <= 18 and int(c[2]) <= 18:
            c = OUTLINE_DARK
        elif int(c[0]) >= 250 and int(c[1]) >= 250 and int(c[2]) >= 250:
            c = WARM_WHITE
        new_px[m] = c
    out[mask, :3] = new_px
    return out


def extract_native_sprite(rgb: np.ndarray, fg: np.ndarray, box, pitch: float = PITCH) -> Image.Image:
    """Extract sprite at its exact native art-pixel resolution."""
    x0, y0, x1, y1 = box
    crop_rgb = rgb[y0:y1, x0:x1]
    crop_fg = fg[y0:y1, x0:x1]

    ys, xs = np.where(crop_fg)
    if len(ys) == 0:
        return Image.new("RGBA", (1, 1), (0, 0, 0, 0))
    crop_rgb = crop_rgb[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    crop_fg = crop_fg[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
    sh, sw = crop_fg.shape

    ph_x, ph_y = find_best_phase(crop_rgb, pitch)

    # Cell centers along X and Y covering the entire tight crop
    # Start one cell earlier if ph > pitch*0.5 so we never chop edge outline pixels
    start_x = ph_x - pitch if ph_x > pitch * 0.45 else ph_x
    start_y = ph_y - pitch if ph_y > pitch * 0.45 else ph_y
    cx_list = np.arange(start_x + 0.5 * pitch, sw + 0.35 * pitch, pitch)
    cy_list = np.arange(start_y + 0.5 * pitch, sh + 0.35 * pitch, pitch)

    tw = len(cx_list)
    th = len(cy_list)
    out = np.zeros((th, tw, 4), dtype=np.uint8)

    # Sample inner core of each cell (radius 0.28 * pitch ≈ 0.6px -> hits 1–2 purest center pixels)
    rad = 0.28 * pitch
    for ty, cy in enumerate(cy_list):
        ry0 = max(0, int(np.floor(cy - rad)))
        ry1 = min(sh, int(np.ceil(cy + rad)) + 1)
        if ry0 >= ry1:
            continue
        for tx, cx in enumerate(cx_list):
            rx0 = max(0, int(np.floor(cx - rad)))
            rx1 = min(sw, int(np.ceil(cx + rad)) + 1)
            if rx0 >= rx1:
                continue
            sub_fg = crop_fg[ry0:ry1, rx0:rx1]
            # Check center pixel or majority of core
            icy = min(sh - 1, max(0, int(round(cy))))
            icx = min(sw - 1, max(0, int(round(cx))))
            if not crop_fg[icy, icx] and float(sub_fg.mean()) < 0.5:
                continue
            vals = crop_rgb[ry0:ry1, rx0:rx1][sub_fg]
            if len(vals) == 0:
                continue
            col = np.median(vals, axis=0).astype(np.uint8)
            out[ty, tx, :3] = col
            out[ty, tx, 3] = 255

    # Trim transparent border rows/cols
    ay, ax = np.where(out[..., 3] == 255)
    if len(ay) > 0:
        out = out[ay.min() : ay.max() + 1, ax.min() : ax.max() + 1]

    # Remove stray isolated magenta pixels on outer contour if any survived
    r, g, b, a = out[..., 0].astype(int), out[..., 1].astype(int), out[..., 2].astype(int), out[..., 3]
    mag = np.sqrt((r - 255) ** 2 + g ** 2 + (b - 255) ** 2)
    stray = (a == 255) & (mag < 135)
    out[stray] = 0

    # Clean dark plum/magenta bleed ONLY on the 1px outermost silhouette contour
    oh, ow = out.shape[:2]
    opaque = out[..., 3] == 255
    contour = np.zeros_like(opaque)
    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        ys = slice(max(0, dy), oh + min(0, dy))
        xs = slice(max(0, dx), ow + min(0, dx))
        ys0 = slice(max(0, -dy), oh + min(0, -dy))
        xs0 = slice(max(0, -dx), ow + min(0, -dx))
        contour[ys, xs] |= (~opaque)[ys0, xs0]
    contour[0, :] |= opaque[0, :]; contour[-1, :] |= opaque[-1, :]
    contour[:, 0] |= opaque[:, 0]; contour[:, -1] |= opaque[:, -1]
    contour &= opaque
    r, g, b = out[..., 0].astype(int), out[..., 1].astype(int), out[..., 2].astype(int)
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    plum_edge = contour & (r > g + 14) & (b > g + 14) & (lum < 120)
    out[plum_edge, :3] = OUTLINE_DARK

    # Consolidate JPEG noise cleanly
    out = consolidate_colors(out, dist_thresh=15.0)

    # Trim again if stray removal cleared an edge
    ay, ax = np.where(out[..., 3] == 255)
    if len(ay) > 0:
        out = out[ay.min() : ay.max() + 1, ax.min() : ax.max() + 1]

    return Image.fromarray(out, "RGBA")


def post_polish(name: str, img: Image.Image) -> Image.Image:
    """Tiny targeted hand-polishes for known Gemini artifacts (steam tint & bottom-right watermark on plant_tree)."""
    arr = np.array(img)
    if name in ("food_ramen", "ramen_stove_3"):
        # Steam wisps at top rows had magenta bleed -> crisp warm cream steam
        h = arr.shape[0]
        top_cut = 10 if name == "food_ramen" else 11
        sub = arr[:top_cut]
        r, g, b, a = sub[..., 0].astype(int), sub[..., 1].astype(int), sub[..., 2].astype(int), sub[..., 3]
        steam = (a == 255) & (r > 155) & (b > 155) & (g > 115) & ((r + b) > 2 * g + 20)
        sub[steam, :3] = WARM_WHITE
        arr[:top_cut] = sub
    elif name == "plant_tree":
        # Mirror clean left half of pot onto right half to erase Gemini bottom-right sparkle completely
        h, w = arr.shape[:2]
        pot_y = int(h * 0.68)
        cx = w // 2
        for y in range(pot_y, h):
            for x in range(cx, w):
                mx = w - 1 - x
                if 0 <= mx < w:
                    arr[y, x] = arr[y, mx]
    return Image.fromarray(arr, "RGBA")


# (name, sheet_idx, (x0, y0, x1, y1), (world_draw_w, world_draw_h))
SPRITE_SPECS = [
    # --- Sheet 1: Row 1 & 2 (PC Desks) ---
    ("desk_dual_blue", 1, (19, 17, 137, 148), (34, 34)),
    ("desk_dual_dark", 1, (144, 17, 265, 147), (34, 34)),
    ("desk_basic_on", 1, (272, 18, 391, 131), (32, 30)),
    ("desk_basic_off", 1, (271, 164, 391, 280), (32, 30)),
    ("desk_tower_on", 1, (642, 164, 760, 280), (32, 30)),
    ("desk_tower_off", 1, (642, 18, 760, 131), (32, 30)),
    ("desk_headset_on", 1, (518, 16, 636, 131), (32, 30)),
    ("desk_pro_pink", 1, (518, 160, 636, 280), (32, 30)),
    ("desk_pro_blue", 1, (766, 16, 884, 131), (32, 30)),
    ("desk_side_basic", 1, (416, 16, 487, 131), (20, 32)),
    ("desk_side_tower", 1, (416, 158, 487, 280), (20, 32)),

    # --- Sheet 1: Row 3 (Gaming Chairs) ---
    ("chair_up_blue", 1, (48, 292, 107, 387), (18, 28)),
    ("chair_up_plum", 1, (546, 292, 606, 387), (18, 28)),
    ("chair_right_blue", 1, (175, 292, 231, 387), (17, 28)),
    ("chair_right_pink", 1, (300, 292, 356, 387), (17, 28)),
    ("chair_right_lav", 1, (674, 292, 730, 387), (17, 28)),
    ("chair_down_lav", 1, (424, 292, 485, 387), (18, 28)),
    ("chair_down_pink", 1, (795, 292, 856, 387), (18, 28)),

    # --- Sheet 1: Row 4 (Food & Trash) ---
    ("food_ramen", 1, (40, 397, 107, 468), (18, 18)),
    ("food_hotdog", 1, (128, 418, 194, 468), (18, 14)),
    ("food_drink", 1, (232, 407, 265, 468), (10, 18)),
    ("food_snack", 1, (318, 422, 352, 461), (12, 13)),
    ("trash_tray", 1, (390, 416, 457, 468), (18, 14)),

    # --- Sheet 1: Row 5 (Status Bubbles) ---
    ("bubble_coin", 1, (40, 488, 107, 555), (22, 22)),
    ("bubble_repair", 1, (128, 488, 194, 555), (22, 22)),
    ("bubble_angry", 1, (215, 488, 282, 555), (22, 22)),
    ("bubble_heart", 1, (303, 488, 369, 555), (22, 22)),
    ("bubble_food", 1, (390, 488, 457, 555), (22, 22)),
    ("bubble_clean", 1, (478, 488, 544, 555), (22, 22)),
    ("bubble_wifi", 1, (569, 488, 636, 555), (22, 22)),

    # --- Sheet 2: Row 1 (Counter & Kitchen) ---
    ("counter_pos_front", 2, (19, 29, 141, 135), (36, 30)),
    ("counter_pos_iso", 2, (151, 19, 265, 141), (34, 34)),
    ("counter_panel_4", 2, (277, 57, 521, 135), (68, 22)),
    ("counter_corner_l", 2, (531, 21, 645, 137), (32, 32)),
    ("counter_corner_r", 2, (663, 21, 751, 137), (26, 32)),
    ("kitchen_sink_stove", 2, (759, 19, 1005, 133), (68, 32)),

    # --- Sheet 2: Row 2 (Fridge, Snack Racks, Ramen Stove) ---
    ("fridge_front", 2, (23, 155, 137, 280), (30, 34)),
    ("fridge_iso", 2, (160, 149, 256, 286), (26, 36)),
    ("snack_rack_1", 2, (281, 160, 393, 280), (30, 32)),
    ("snack_rack_2", 2, (405, 160, 517, 280), (30, 32)),
    ("snack_rack_ramen", 2, (674, 160, 811, 280), (36, 32)),
    ("ramen_stove_3", 2, (844, 189, 999, 280), (42, 24)),

    # --- Sheet 2: Row 3 (Convenience) ---
    ("kiosk_front", 2, (34, 300, 94, 418), (20, 34)),
    ("kiosk_iso", 2, (123, 296, 182, 420), (20, 34)),
    ("water_cooler", 2, (542, 294, 587, 418), (16, 34)),
    ("cup_stand", 2, (606, 307, 666, 418), (18, 30)),
    ("microwave_rack", 2, (678, 315, 804, 418), (36, 28)),
    ("recycle_bins", 2, (838, 328, 988, 418), (42, 26)),

    # --- Sheet 2: Row 4 (Lobby & Props) ---
    ("sofa_1", 2, (30, 465, 103, 545), (22, 24)),
    ("sofa_mint", 2, (119, 465, 276, 545), (44, 24)),
    ("sofa_lav", 2, (292, 465, 446, 545), (44, 24)),
    ("arcade_cab", 2, (484, 434, 557, 549), (20, 32)),
    ("gacha_machine", 2, (580, 437, 634, 549), (16, 32)),
    ("vending_pink", 2, (655, 443, 713, 549), (18, 32)),
    ("change_machine", 2, (734, 446, 792, 549), (18, 32)),
    ("plant_tall", 2, (804, 435, 873, 549), (20, 32)),
    ("plant_small", 2, (877, 482, 926, 549), (16, 20)),
    ("plant_tree", 2, (934, 439, 990, 549), (18, 32)),
]


def pack_atlas(sprites: dict[str, Image.Image], draw_sizes: dict[str, tuple[int, int]], max_w: int = 768):
    """Pack native-resolution RGBA sprites cleanly by height."""
    pad = 2
    x = pad
    y = pad
    row_h = 0
    coords = {}
    placed = []
    # Sort by height descending for dense packing
    order = sorted(sprites.keys(), key=lambda k: (-sprites[k].height, k))
    for name in order:
        img = sprites[name]
        w, h = img.size
        if x + w + pad > max_w:
            x = pad
            y += row_h + pad
            row_h = 0
        dw, dh = draw_sizes[name]
        coords[name] = {"x": x, "y": y, "w": w, "h": h, "drawW": dw, "drawH": dh}
        placed.append((img, x, y))
        x += w + pad
        row_h = max(row_h, h)
    total_h = y + row_h + pad
    atlas = Image.new("RGBA", (max_w, total_h), (0, 0, 0, 0))
    for img, px, py in placed:
        atlas.paste(img, (px, py))
    return atlas, coords


def make_grid_preview(items: list[tuple[str, Image.Image]], cols: int, scale: int = 3) -> Image.Image:
    max_zw = max(img.width * scale for _, img in items)
    max_zh = max(img.height * scale for _, img in items)
    cell_w = max(220, max_zw + 28)
    cell_h = max(185, max_zh + 44)
    rows = (len(items) + cols - 1) // cols
    canvas = Image.new("RGBA", (cols * cell_w, rows * cell_h), (247, 239, 229, 255))
    draw = ImageDraw.Draw(canvas)
    for i, (name, img) in enumerate(items):
        r = i // cols
        c = i % cols
        ox = c * cell_w
        oy = r * cell_h
        draw.rectangle([ox + 4, oy + 4, ox + cell_w - 4, oy + cell_h - 4], outline=(207, 168, 130, 255), fill=(255, 247, 236, 255))
        zoomed = img.resize((img.width * scale, img.height * scale), Image.NEAREST)
        zx = ox + (cell_w - zoomed.width) // 2
        zy = oy + 10 + max(0, (cell_h - 36 - zoomed.height) // 2)
        canvas.alpha_composite(zoomed, (zx, zy))
        draw.text((ox + 10, oy + cell_h - 20), f"{name} ({img.width}x{img.height})", fill=(70, 55, 56, 255))
    return canvas


def make_closeup_compare(sprites: dict[str, Image.Image], s1_img: Image.Image, s2_img: Image.Image) -> Image.Image:
    """Side-by-side comparison: Original JPG crop vs Native-extracted crisp pixel art."""
    picks = [
        ("desk_headset_on", 1, (518, 16, 636, 131)),
        ("desk_basic_off", 1, (271, 164, 391, 280)),
        ("chair_down_pink", 1, (795, 292, 856, 387)),
        ("food_ramen", 1, (40, 397, 107, 468)),
        ("bubble_wifi", 1, (569, 488, 636, 555)),
        ("fridge_front", 2, (23, 155, 137, 280)),
        ("arcade_cab", 2, (484, 434, 557, 549)),
        ("plant_tree", 2, (934, 439, 990, 549)),
    ]
    cell_w = 480
    cell_h = 260
    cols = 2
    rows = (len(picks) + cols - 1) // cols
    canvas = Image.new("RGBA", (cols * cell_w, rows * cell_h), (247, 239, 229, 255))
    draw = ImageDraw.Draw(canvas)
    for i, (name, sidx, box) in enumerate(picks):
        r = i // cols
        c = i % cols
        ox = c * cell_w
        oy = r * cell_h
        draw.rectangle([ox + 6, oy + 6, ox + cell_w - 6, oy + cell_h - 6], outline=(180, 145, 120, 255), fill=(255, 247, 236, 255))
        src = (s1_img if sidx == 1 else s2_img).crop(box).convert("RGBA")
        sp = sprites[name]
        # Scale both to ~180px height for fair visual comparison
        th = 180
        src_z = src.resize((int(round(src.width * th / src.height)), th), Image.NEAREST)
        sp_scale = max(2, th // sp.height)
        sp_z = sp.resize((sp.width * sp_scale, sp.height * sp_scale), Image.NEAREST)
        canvas.alpha_composite(src_z, (ox + 20, oy + 40))
        canvas.alpha_composite(sp_z, (ox + cell_w // 2 + 20, oy + 40 + (th - sp_z.height) // 2))
        draw.text((ox + 20, oy + 16), f"{name} — ORIGINAL JPG", fill=(70, 55, 56, 255))
        draw.text((ox + cell_w // 2 + 20, oy + 16), f"EXTRACTED ({sp.width}x{sp.height} native, {sp_scale}x)", fill=(70, 55, 56, 255))
    return canvas


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)

    s1_raw = Image.open(S1_PATH).convert("RGB")
    s2_raw = Image.open(S2_PATH).convert("RGB")
    s1_rgb, s1_fg = load_clean_sheet(S1_PATH, watermark_box=(960, 510))
    s2_rgb, s2_fg = load_clean_sheet(S2_PATH, watermark_box=(982, 520))

    sprites = {}
    draw_sizes = {}
    s1_items = []
    s2_items = []
    for name, sidx, box, dsize in SPRITE_SPECS:
        rgb, fg = (s1_rgb, s1_fg) if sidx == 1 else (s2_rgb, s2_fg)
        img = post_polish(name, extract_native_sprite(rgb, fg, box, pitch=PITCH))
        sprites[name] = img
        draw_sizes[name] = dsize
        if sidx == 1:
            s1_items.append((name, img))
        else:
            s2_items.append((name, img))

    atlas, coords = pack_atlas(sprites, draw_sizes, max_w=768)
    atlas_path = OUT_DIR / "pcbang-props.png"
    atlas.save(atlas_path, optimize=True)
    digest = hashlib.sha256(atlas_path.read_bytes()).hexdigest()[:10]
    meta_path = OUT_DIR / "props.json"
    meta_path.write_text(
        json.dumps(
            {
                "image": "pcbang-props.png",
                "version": digest,
                "width": atlas.width,
                "height": atlas.height,
                "sprites": coords,
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    p1 = make_grid_preview(s1_items, cols=5, scale=3)
    p2 = make_grid_preview(s2_items, cols=5, scale=3)
    p3 = make_closeup_compare(sprites, s1_raw, s2_raw)

    p1.save(PREVIEW_DIR / "props-v2-sheet1-preview-3x.png")
    p2.save(PREVIEW_DIR / "props-v2-sheet2-preview-3x.png")
    p3.save(PREVIEW_DIR / "props-v2-closeup-compare.png")

    print(f"Packed {len(sprites)} native sprites into {atlas_path} ({atlas.size}, {atlas_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
