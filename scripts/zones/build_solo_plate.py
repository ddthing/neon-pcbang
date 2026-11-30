"""1인 집중 부스 (solo): 4 single booths (one per seat; lavender/pink/wood rails), plants between the booths and in
the bottom corners, heart rug by the door. Painting: art/zones/solo/src.png.  python3 scripts/zones/build_solo_plate.py"""
from plate_lib import *

zone = load_zone("solo"); p = Plate(zone)
p.floor(); p.wall(); p.window(p.W // 2)
rails = {"so-0": (LAV, LAV_SH), "so-1": (LAV, LAV_SH), "so-2": (PINK, PINK_SH), "so-3": (WOOD_M, WOOD_D)}
for s in zone["seats"]:
    cx, cy = p.px(s["x"], s["y"]); dx, dy = p.px(s["deskX"], s["deskY"])
    left = min(cx, dx) - 16 if s["dir"] == "right" else dx - 6
    right = cx + 18 if s["dir"] == "left" else dx + 26
    p.rail(left, dy - 10, right, cy + 10, *rails[s["id"]])
mid = (p.px(0, zone["seats"][0]["y"])[1] + p.px(0, zone["seats"][2]["deskY"])[1]) // 2
p.stamp(plant(PINK, PINK_SH), 5, mid - 10); p.stamp(plant(MINT, MINT_D), p.W - 27, mid - 10)
p.stamp(plant(LAV, LAV_SH), 5, p.H - 30); p.stamp(plant(WOOD_D, GOLD_D), p.W - 27, p.H - 30)
h = heart_rug(); p.stamp(h, p.W // 2 - h.shape[1] // 2, p.H - h.shape[0] - 6)
rim(p)
save(p, "solo")
