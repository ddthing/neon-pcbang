"""2인 커플존 (couple): two couple booths (2 seats side by side, facing the wall), mint rect rug between the rows,
round mint rug by the door, flowering plants, wall fan. Painting: art/zones/couple/src.png.
python3 scripts/zones/build_couple_plate.py"""
from plate_lib import *

zone = load_zone("couple"); p = Plate(zone)
p.floor(); p.wall(); p.vent(p.W - 12)
rows = {}
for s in zone["seats"]: rows.setdefault(s["deskY"], []).append(s)
rails = [(LAV, LAV_SH), (PINK, PINK_SH)]
for i, (dy_w, seats) in enumerate(sorted(rows.items())):
    xs = [p.px(s["deskX"], 0)[0] for s in seats]; cys = [p.px(0, s["y"])[1] for s in seats]
    _, dy = p.px(0, dy_w)
    p.frame(min(xs) - 4, dy - 4, max(xs) + 16 + 4, max(cys) + 5, *rails[i])
# rect rug in the aisle between the two booth rows, round rug by the door
top_bot = p.px(0, max(s["y"] for s in rows[min(rows)]))[1] + 7
second_top = p.px(0, max(rows))[1] - 4
rr = rect_rug(w=30, h=min(12, second_top - top_bot - 4))
p.stamp(rr, p.W // 2 - rr.shape[1] // 2, (top_bot + second_top) // 2 - rr.shape[0] // 2)
low_bot = p.px(0, max(s["y"] for s in rows[max(rows)]))[1] + 6
ro = round_rug(w=22, h=min(16, p.H - 3 - low_bot - 2)); p.stamp(ro, p.W // 2 - ro.shape[1] // 2, p.H - 3 - ro.shape[0])
# flowering plants in the corners, a leafy one beside the lower booth
p.stamp(plant(WOOD_D, GOLD_D, flower=PINK_SH), 2, p.H - 15)
p.stamp(plant(LAV, LAV_SH, flower=GOLD), p.W - 12, p.H - 15)
p.stamp(plant(MINT, MINT_D), p.W - 12, second_top - 16)
p.stamp(plant(PINK, PINK_SH, flower=PINK_SH), 2, second_top - 16)
p.rim()
save(p, "couple")
