"""5인 길드 원형 테이블 (guild): big gold round rug under the 5-seat table, pennant bunting on the wall either side of
the window, wall fan, mint-capped benches along the side walls, team flags by the door, plants in the top corners.
Painting: art/zones/guild/src.png.  python3 scripts/zones/build_guild_plate.py"""
from plate_lib import *

zone = load_zone("guild"); p = Plate(zone)
p.floor(); p.wall(); p.window(p.W // 2)
p.vent(p.W // 2 + 26)
p.bunting(4, p.W // 2 - 22, y0=3, sag=4); p.bunting(p.W // 2 + 36, p.W - 4, y0=3, sag=4, colors=(MINT, GOLD_HI, LAV, PINK))
# the table: round rug centred on the seats' desks
xs = [p.px(s["deskX"], 0)[0] for s in zone["seats"]] + [p.px(s["deskX"], 0)[0] + 32 for s in zone["seats"]]
ys = [p.px(0, s["deskY"])[1] for s in zone["seats"]] + [p.px(0, s["y"])[1] for s in zone["seats"]]
cx, cy = (min(xs) + max(xs)) // 2, (min(ys) + max(ys)) // 2 + 4
rug = round_rug(w=112, h=96, c=GOLD_HI, sh=GOLD)
p.stamp(rug, cx - rug.shape[1] // 2, cy - rug.shape[0] // 2)
# benches along the side walls (wood seat, mint cushion end) in the lower half
for x in (4, p.W - 16):
    p.bench(x, 98, 12, 44)
    p.rect(x + 1, 135, x + 11, 141, MINT); p.rect(x + 1, 135, x + 11, 136, CREAM_HI); p.rect(x, 141, x + 12, 142, INK)
# team flags by the door, plants in the top corners
p.flag(28, p.H - 32, PINK, PINK_SH); p.flag(p.W - 31, p.H - 32, MINT, MINT_D, left=True)
p.stamp(plant(LAV, LAV_SH, flower=GOLD), 4, WALL_H + 2); p.stamp(plant(WOOD_D, GOLD_D), p.W - 26, WALL_H + 2)
rim(p)
save(p, "guild")
