"""1인 집중 부스 (solo): 4 single booths, one per seat (lavender/pink/wood rails), plants between and in the
bottom corners, heart rug by the door. Painting: art/zones/solo/src.png.   python3 scripts/zones/build_solo_plate.py"""
from plate_lib import *

zone = load_zone("solo"); p = Plate(zone)
p.floor(); p.wall()
rails = {"so-0": (LAV, LAV_SH), "so-1": (LAV, LAV_SH), "so-2": (PINK, PINK_SH), "so-3": (WOOD_M, WOOD_D)}
for s in zone["seats"]:
    cx, cy = p.px(s["x"], s["y"]); dx, dy = p.px(s["deskX"], s["deskY"])
    left = min(cx, dx) - 8 if s["dir"] == "right" else dx - 2
    right = cx + 9 if s["dir"] == "left" else dx + 12
    p.frame(left, dy - 4, right, cy + 6, *rails[s["id"]])
p.stamp(plant(PINK, PINK_SH), 3, 46); p.stamp(plant(MINT, MINT_D), p.W - 13, 46)
p.stamp(plant(LAV, LAV_SH), 3, p.H - 15); p.stamp(plant(WOOD_D, GOLD_D), p.W - 13, p.H - 15)
h = heart_rug(); p.stamp(h, p.W // 2 - h.shape[1] // 2, p.H - h.shape[0] - 4)
p.rim()
save(p, "solo")
