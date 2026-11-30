"""Extract, clean, pixelize, and pack the two uploaded prop sheets into
public/assets/props/pcbang-props.png + public/assets/props/props.json,
and emit zoomed preview PNGs for visual inspection before renderer wiring.

Usage:
  python scripts/props/build_props_sheet.py
"""
from collections import Counter, deque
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

INK = np.array([0x5C, 0x47, 0x42], dtype=np.uint8)
CREAM_HI = np.array([0xFF, 0xF3, 0xE4], dtype=np.uint8)


def load_clean_sheet(path: pathlib.Path):
    """Load JPEG sheet, border-flood-fill magenta #FF00FF bg, and despill outer fringe."""
    rgb = np.array(Image.open(path).convert("RGB"), dtype=np.float32)
    h, w, _ = rgb.shape
    mag = np.sqrt(((rgb - np.array([255.0, 0.0, 255.0])) ** 2).sum(axis=2))
    cand = mag < 115.0

    # Border flood-fill so interior pink/lavender pixels are never removed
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
    # Remove bottom-right Gemini sparkle watermark without clipping plant_tree pot
    fg[h - 50 :, w - 44 :] = False

    # Despill 2px outer ring of foreground against JPEG magenta bleed
    ring1 = np.zeros_like(fg)
    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)):
        ys = slice(max(0, dy), h + min(0, dy))
        xs = slice(max(0, dx), w + min(0, dx))
        ys0 = slice(max(0, -dy), h + min(0, -dy))
        xs0 = slice(max(0, -dx), w + min(0, -dx))
        ring1[ys, xs] |= (~fg)[ys0, xs0]
    ring1 &= fg

    # Any border pixel that is still heavily magenta-tinted is treated as bg/fringe
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    magenta_fringe = ring1 & (mag < 165.0) & (r > g + 30.0) & (b > g + 30.0)
    fg[magenta_fringe] = False

    # Recompute 1px outer ring after trimming outer magenta fringe; snap dark fringe to INK
    ring2 = np.zeros_like(fg)
    for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        ys = slice(max(0, dy), h + min(0, dy))
        xs = slice(max(0, dx), w + min(0, dx))
        ys0 = slice(max(0, -dy), h + min(0, -dy))
        xs0 = slice(max(0, -dx), w + min(0, -dx))
        ring2[ys, xs] |= (~fg)[ys0, xs0]
    ring2 &= fg
    # If an outermost pixel is pinkish/magenta-blended dark outline, make it clean INK
    dark_or_fringe = ring2 & ((mag < 190.0) | ((r + g + b) / 3.0 < 125.0))
    rgb_u8 = np.clip(np.round(rgb), 0, 255).astype(np.uint8)
    rgb_u8[dark_or_fringe] = INK

    return rgb_u8, fg


def downsample_sprite(rgb: np.ndarray, fg: np.ndarray, box, target_w: int, target_h: int, outline_priority: bool = False) -> Image.Image:
    """Crop box (x0,y0,x1,y1) and downsample to (target_w, target_h) preserving crisp 1px outlines."""
    x0, y0, x1, y1 = box
    crop_rgb = rgb[y0:y1, x0:x1]
    crop_fg = fg[y0:y1, x0:x1]
    sh, sw = crop_fg.shape

    # Trim empty padding inside box first so sprite fills target accurately
    ys, xs = np.where(crop_fg)
    if len(ys) > 0:
        crop_rgb = crop_rgb[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
        crop_fg = crop_fg[ys.min() : ys.max() + 1, xs.min() : xs.max() + 1]
        sh, sw = crop_fg.shape

    out = np.zeros((target_h, target_w, 4), dtype=np.uint8)
    sx = sw / target_w
    sy = sh / target_h

    # Precompute dark outline mask in source
    luminance = (
        0.299 * crop_rgb[..., 0].astype(np.float32)
        + 0.587 * crop_rgb[..., 1].astype(np.float32)
        + 0.114 * crop_rgb[..., 2].astype(np.float32)
    )
    max_rgb = crop_rgb.max(axis=2).astype(np.float32)
    min_rgb = crop_rgb.min(axis=2).astype(np.float32)
    is_neutral_dark = (max_rgb - min_rgb) < 42.0
    is_outline = crop_fg & (luminance < (118.0 if outline_priority else 95.0)) & (is_neutral_dark | (luminance < 85.0))
    min_cov = 0.24 if outline_priority else 0.36
    min_out = 0.20 if outline_priority else 0.28

    for ty in range(target_h):
        by0 = int(np.floor(ty * sy))
        by1 = max(by0 + 1, int(np.ceil((ty + 1) * sy)))
        by1 = min(sh, by1)
        for tx in range(target_w):
            bx0 = int(np.floor(tx * sx))
            bx1 = max(bx0 + 1, int(np.ceil((tx + 1) * sx)))
            bx1 = min(sw, bx1)

            block_fg = crop_fg[by0:by1, bx0:bx1]
            cov = float(block_fg.mean())
            if cov < min_cov:
                continue

            block_rgb = crop_rgb[by0:by1, bx0:bx1][block_fg]
            block_out = is_outline[by0:by1, bx0:bx1][block_fg]

            # Preserve 1px warm-brown outlines when outline pixels are present in block
            if float(block_out.mean()) >= min_out:
                col = INK
            else:
                # Quantize to 16-step bins to reject JPEG compression noise, pick mode color, then median RGB of that bin
                q = (block_rgb // 16) * 16
                tuples = [tuple(int(v) for v in row) for row in q]
                top_bin = Counter(tuples).most_common(1)[0][0]
                match = np.all(q == top_bin, axis=1)
                col = np.median(block_rgb[match], axis=0).astype(np.uint8)

            # Enforce no pure #000000 or pure #FFFFFF
            if int(col[0]) < 24 and int(col[1]) < 24 and int(col[2]) < 24:
                col = INK
            elif int(col[0]) >= 248 and int(col[1]) >= 248 and int(col[2]) >= 248:
                col = CREAM_HI

            out[ty, tx, :3] = col
            out[ty, tx, 3] = 255

    # Clean single isolated pixels on borders if any magenta remains
    r, g, b, a = out[..., 0], out[..., 1], out[..., 2], out[..., 3]
    bad_mag = (a == 255) & (r > 195) & (b > 195) & (g < 120)
    out[bad_mag, :3] = INK

    return Image.fromarray(out, "RGBA")


# Exact sprite definitions from component analysis of both 1024x571 sheets:
# (name, sheet_idx, (x0, y0, x1, y1), (target_w, target_h))
SPRITE_SPECS = [
    # --- Sheet 1: Row 1 & 2 (PC Desks) ---
    ("desk_dual_blue", 1, (19, 17, 137, 148), (34, 32)),
    ("desk_dual_dark", 1, (144, 17, 265, 147), (34, 32)),
    ("desk_basic_on", 1, (272, 18, 391, 131), (32, 28)),
    ("desk_basic_off", 1, (271, 164, 391, 280), (32, 28)),
    ("desk_tower_on", 1, (889, 18, 1006, 131), (32, 28)),
    ("desk_tower_off", 1, (642, 18, 760, 131), (32, 28)),
    ("desk_headset_on", 1, (518, 16, 636, 131), (32, 28)),
    ("desk_pro_pink", 1, (518, 160, 636, 280), (32, 28)),
    ("desk_pro_blue", 1, (766, 16, 884, 131), (32, 28)),
    ("desk_side_basic", 1, (416, 16, 487, 131), (20, 32)),
    ("desk_side_tower", 1, (416, 158, 487, 280), (20, 32)),

    # --- Sheet 1: Row 3 (Gaming Chairs) ---
    ("chair_up_blue", 1, (48, 292, 107, 387), (18, 26)),
    ("chair_up_plum", 1, (546, 292, 606, 387), (18, 26)),
    ("chair_right_blue", 1, (175, 292, 231, 387), (16, 26)),
    ("chair_right_pink", 1, (300, 292, 356, 387), (16, 26)),
    ("chair_right_lav", 1, (674, 292, 730, 387), (16, 26)),
    ("chair_down_lav", 1, (424, 292, 485, 387), (18, 26)),
    ("chair_down_pink", 1, (795, 292, 856, 387), (18, 26)),

    # --- Sheet 1: Row 4 (Food & Trash) ---
    ("food_ramen", 1, (40, 397, 107, 468), (18, 18)),
    ("food_hotdog", 1, (128, 418, 194, 468), (18, 14)),
    ("food_drink", 1, (232, 407, 265, 468), (10, 16)),
    ("food_snack", 1, (318, 422, 352, 461), (12, 12)),
    ("trash_tray", 1, (390, 416, 457, 468), (18, 14)),

    # --- Sheet 1: Row 5 (Status Bubbles) ---
    ("bubble_coin", 1, (40, 488, 107, 555), (20, 20)),
    ("bubble_repair", 1, (128, 488, 194, 555), (20, 20)),
    ("bubble_angry", 1, (215, 488, 282, 555), (20, 20)),
    ("bubble_heart", 1, (303, 488, 369, 555), (20, 20)),
    ("bubble_food", 1, (390, 488, 457, 555), (20, 20)),
    ("bubble_clean", 1, (478, 488, 544, 555), (20, 20)),
    ("bubble_wifi", 1, (569, 488, 636, 555), (20, 20)),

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


def pack_atlas(sprites: dict[str, Image.Image], max_w: int = 384):
    """Pack RGBA sprites into a compact shelf atlas."""
    pad = 2
    x = pad
    y = pad
    row_h = 0
    coords = {}
    placed = []
    # Sort tallest first per rough tier for compact packing
    for name, img in sprites.items():
        w, h = img.size
        if x + w + pad > max_w:
            x = pad
            y += row_h + pad
            row_h = 0
        coords[name] = {"x": x, "y": y, "w": w, "h": h}
        placed.append((img, x, y))
        x += w + pad
        row_h = max(row_h, h)
    total_h = y + row_h + pad
    atlas = Image.new("RGBA", (max_w, total_h), (0, 0, 0, 0))
    for img, px, py in placed:
        atlas.paste(img, (px, py))
    return atlas, coords


def make_grid_preview(items: list[tuple[str, Image.Image]], cols: int, scale: int = 4) -> Image.Image:
    cell_w = 300
    cell_h = 185
    rows = (len(items) + cols - 1) // cols
    canvas = Image.new("RGBA", (cols * cell_w, rows * cell_h), (247, 239, 229, 255))
    draw = ImageDraw.Draw(canvas)
    for i, (name, img) in enumerate(items):
        r = i // cols
        c = i % cols
        ox = c * cell_w
        oy = r * cell_h
        draw.rectangle([ox + 4, oy + 4, ox + cell_w - 4, oy + cell_h - 4], outline=(207, 168, 130, 255), fill=(255, 243, 228, 255))
        zoomed = img.resize((img.width * scale, img.height * scale), Image.NEAREST)
        zx = ox + (cell_w - zoomed.width) // 2
        zy = oy + 12 + max(0, (cell_h - 40 - zoomed.height) // 2)
        canvas.alpha_composite(zoomed, (zx, zy))
        draw.text((ox + 10, oy + cell_h - 22), f"{name} ({img.width}x{img.height})", fill=(92, 71, 66, 255))
    return canvas


def make_zone_composite_preview(sprites: dict[str, Image.Image]) -> Image.Image:
    """Render all 5 zone plates + sample hall counter/kiosk with the new desks, chairs, trash & bubbles at 2x."""
    W, H = 800, 560
    canvas = Image.new("RGBA", (W, H), (236, 217, 192, 255))
    # Load zones directly from tycoon-engine.mjs
    import subprocess
    zones = json.loads(
        subprocess.check_output(
            ["node", "-e", 'import("./public/tycoon-engine.mjs").then(m=>console.log(JSON.stringify(m.ZONES)))'],
            cwd=ROOT,
        )
    )
    for z in zones:
        plate_path = ROOT / "public" / "assets" / "zones" / z["id"] / "plate.png"
        if plate_path.exists():
            pl = Image.open(plate_path).convert("RGBA")
            canvas.alpha_composite(pl, (z["rect"]["x"], z["rect"]["y"]))

    # Sample hall counter & kiosk placement preview
    canvas.alpha_composite(sprites["kiosk_front"], (342, 456))
    canvas.alpha_composite(sprites["fridge_front"], (468, 466))
    canvas.alpha_composite(sprites["ramen_stove_3"], (502, 474))
    canvas.alpha_composite(sprites["counter_pos_front"], (550, 470))
    canvas.alpha_composite(sprites["snack_rack_1"], (590, 470))
    canvas.alpha_composite(sprites["recycle_bins"], (648, 476))
    canvas.alpha_composite(sprites["sofa_mint"], (240, 488))
    canvas.alpha_composite(sprites["arcade_cab"], (208, 480))

    # Draw new chairs & desks on zone seats
    for z in zones:
        for idx, s in enumerate(z["seats"]):
            d = s["dir"]
            dx, dy = s["deskX"], s["deskY"]
            sx, sy = s["x"], s["y"]
            if d == "down":
                ch = sprites["chair_down_pink" if idx % 2 else "chair_down_lav"]
                canvas.alpha_composite(ch, (sx - ch.width // 2, sy - ch.height + 3))
                dk = sprites["desk_headset_on" if idx % 2 else "desk_tower_on"]
                canvas.alpha_composite(dk, (dx, dy))
            elif d == "up":
                dk = sprites["desk_pro_pink" if z["id"] == "vip" else "desk_tower_on"]
                canvas.alpha_composite(dk, (dx, dy))
                ch = sprites["chair_up_blue" if idx % 2 else "chair_up_plum"]
                canvas.alpha_composite(ch, (sx - ch.width // 2, sy - ch.height + 6))
            elif d == "right":
                dk = sprites["desk_side_tower"]
                canvas.alpha_composite(dk, (dx, dy))
                ch = sprites["chair_right_pink" if idx % 2 else "chair_right_blue"]
                canvas.alpha_composite(ch, (sx - ch.width // 2, sy - ch.height + 8))
            elif d == "left":
                dk = sprites["desk_side_tower"].transpose(Image.FLIP_LEFT_RIGHT)
                canvas.alpha_composite(dk, (dx, dy))
                ch = sprites["chair_right_lav"].transpose(Image.FLIP_LEFT_RIGHT)
                canvas.alpha_composite(ch, (sx - ch.width // 2, sy - ch.height + 8))

    # Sample trash tray and status bubbles
    canvas.alpha_composite(sprites["trash_tray"], (455, 244))
    canvas.alpha_composite(sprites["bubble_clean"], (454, 200))
    canvas.alpha_composite(sprites["bubble_food"], (526, 200))
    canvas.alpha_composite(sprites["bubble_repair"], (58, 72))

    return canvas.resize((W * 2, H * 2), Image.NEAREST)


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    PREVIEW_DIR.mkdir(parents=True, exist_ok=True)

    s1_rgb, s1_fg = load_clean_sheet(S1_PATH)
    s2_rgb, s2_fg = load_clean_sheet(S2_PATH)

    sprites = {}
    s1_items = []
    s2_items = []
    for name, sidx, box, (tw, th) in SPRITE_SPECS:
        rgb, fg = (s1_rgb, s1_fg) if sidx == 1 else (s2_rgb, s2_fg)
        img = downsample_sprite(rgb, fg, box, tw, th, outline_priority=name.startswith("bubble_"))
        sprites[name] = img
        if sidx == 1:
            s1_items.append((name, img))
        else:
            s2_items.append((name, img))

    atlas, coords = pack_atlas(sprites)
    atlas_path = OUT_DIR / "pcbang-props.png"
    atlas.save(atlas_path, optimize=True)
    meta_path = OUT_DIR / "props.json"
    meta_path.write_text(
        json.dumps({"image": "pcbang-props.png", "sprites": coords}, indent=2),
        encoding="utf-8",
    )

    p1 = make_grid_preview(s1_items, cols=6, scale=4)
    p2 = make_grid_preview(s2_items, cols=6, scale=4)
    p3 = make_zone_composite_preview(sprites)

    p1.save(PREVIEW_DIR / "props-sheet1-preview-4x.png")
    p2.save(PREVIEW_DIR / "props-sheet2-preview-4x.png")
    p3.save(PREVIEW_DIR / "props-ingame-composite-2x.png")

    print(f"Packed {len(sprites)} sprites into {atlas_path} ({atlas.size}, {atlas_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
