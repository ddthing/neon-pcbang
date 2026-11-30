"""2인 커플존 (couple): two couple booths (2 seats side by side facing the wall), mint rect rug between the rows,
round mint rug by the door, flowering plants, wall fan. Painting: art/zones/couple/src.png.
python3 scripts/zones/build_couple_plate.py"""
from plate_lib import *

zone = load_zone("couple"); p = Plate(zone)
p.floor(); p.wall(); p.window(p.W // 2); p.vent(p.W - 20)
rows = {}
for s in zone["seats"]: rows.setdefault(s["deskY"], []).append(s)
rails = [(LAV, LAV_SH), (PINK, PINK_SH)]
bottoms = []
for i, (dy_w, seats) in enumerate(sorted(rows.items())):
    xs = [p.px(s["deskX"], 0)[0] for s in seats]; cy = max(p.px(0, s["y"])[1] for s in seats)
    _, dy = p.px(0, dy_w)
    p.rail(min(xs) - 8, dy - 9, max(xs) + 32 + 8, cy + 9, *rails[i]); bottoms.append((dy - 9, cy + 9))
gap0, gap1 = bottoms[0][1] + 2, bottoms[1][0] - 1
rr = rect_rug(w=56, h=min(24, gap1 - gap0 - 4)); p.stamp(rr, p.W // 2 - rr.shape[1] // 2, (gap0 + gap1) // 2 - rr.shape[0] // 2)
room = p.H - 4 - (bottoms[1][1] + 2)
ro = round_rug(w=44, h=min(32, room - 2)); p.stamp(ro, p.W // 2 - ro.shape[1] // 2, p.H - 4 - ro.shape[0])
p.stamp(plant(PINK, PINK_SH, flower=PINK_SH), 4, (gap0 + gap1) // 2 - 13)
p.stamp(plant(MINT, MINT_D), p.W - 26, (gap0 + gap1) // 2 - 13)
p.stamp(plant(WOOD_D, GOLD_D, flower=PINK_SH), 4, p.H - 30)
p.stamp(plant(LAV, LAV_SH, flower=GOLD), p.W - 26, p.H - 30)
rim(p)
save(p, "couple")
