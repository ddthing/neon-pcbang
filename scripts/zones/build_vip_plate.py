"""VIP 파티 라운지 (vip). Cut at 1x from art/zones/vip/src.png and laid out on the engine's 6 seats (2 rows of 3):
party wall with fan, window, bunting and streamers (row-carved), pink/lavender checker floor with sparkles, a rail
around each row, the painting's pennant booth banners in the aisle, its wooden railings and plants by the door.
python3 scripts/zones/build_vip_plate.py"""
from plate_lib import *

zone = load_zone("vip"); p = Plate(zone); art = Painting("vip", p.W)
p.checker(16)
desk_top = min(p.px(0, s["deskY"])[1] for s in zone["seats"])
wall = wall_band(art, 50, desk_top - 6)
p.P[:wall.shape[0], :] = wall; p.shadow_below(0, p.W, wall.shape[0])
rows = {}
for s in zone["seats"]: rows.setdefault(s["deskY"], []).append(s)
bounds = []
for i, (dy_w, seats) in enumerate(sorted(rows.items())):
    xs = [p.px(s["deskX"], 0)[0] for s in seats]; cy = max(p.px(0, s["y"])[1] for s in seats)
    _, dy = p.px(0, dy_w)
    bounds.append((dy - 4, cy + 7))
    p.rail(min(xs) - 9, dy - 4, max(xs) + 32 + 9, cy + 7, GOLD_HI, GOLD)   # gold VIP rails read on the checker
aisle0, aisle1 = bounds[0][1] + 2, bounds[1][0] - 2
# pennant booth banners from the painting, hung either side of the aisle
lav_banner = art.sprite((7, 76, 46, 102), clear=(PINK, CREAM, CREAM_HI, WOOD_L))
pink_banner = art.sprite((127, 79, 174, 102), clear=(PINK, LAV, CREAM, CREAM_HI, WOOD_L))
for b, x in ((lav_banner, 4), (pink_banner, p.W - 4 - pink_banner.shape[1])):
    b = b[:, :] if b.shape[0] <= aisle1 - aisle0 else carve_rows(b, aisle1 - aisle0)
    p.stamp(b, x, (aisle0 + aisle1) // 2 - b.shape[0] // 2)
for (x, y, c) in ((p.W // 2 - 20, aisle0 + 8, GOLD_HI), (p.W // 2 + 18, aisle1 - 8, PINK_SH), (p.W // 2, (aisle0 + aisle1) // 2, LAV_SH)):
    sparkle(p, x, y, c)
# wooden railings and plants by the door (as in the painting)
fence_l = art.sprite((24, 163, 70, 187), clear=(PINK, LAV, CREAM, CREAM_HI, WOOD_L))
fence_r = art.sprite((114, 163, 170, 187), clear=(PINK, LAV, CREAM, CREAM_HI, WOOD_L))
floor_y = p.H - 4
p.stamp(fence_l, p.W // 2 - 18 - fence_l.shape[1], floor_y - fence_l.shape[0])
p.stamp(fence_r, p.W // 2 + 18, floor_y - fence_r.shape[0])
# the painting's corner plants are dark tangles at this size: flowering pots in the house style instead
p.stamp(plant(PINK, PINK_SH, flower=PINK_SH), 3, floor_y - 26); p.stamp(plant(LAV, LAV_SH, flower=GOLD), p.W - 25, floor_y - 26)
rim(p)
p.P[p.H - 4:p.H - 1, p.W // 2 - 16:p.W // 2 + 16] = PINK
save(p, "vip")
