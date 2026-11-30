"""6인 그룹 아일랜드 (island): long lavender star rug under the 3 facing desk pairs, a coloured rail around each pair
(lavender / pink / mint), three windows with wall fans between, bunting in the wall corners, flowering plant clusters
in the bottom corners, team flags either side of the door. Painting: art/zones/island/src.png.
python3 scripts/zones/build_island_plate.py"""
from plate_lib import *

zone = load_zone("island"); p = Plate(zone)
p.floor(); p.wall()
xs = sorted({p.px(s["deskX"], 0)[0] for s in zone["seats"]})
for a, b in zip(xs, xs[1:]): p.window((a + b) // 2 + 16, w=40)      # windows in the gaps between the pairs
p.bunting(4, 40, y0=3, sag=4); p.bunting(p.W - 40, p.W - 4, y0=3, sag=4, colors=(MINT, GOLD_HI, LAV, PINK))
p.vent(44); p.vent(p.W - 53)
# long star rug under the island
top = min(p.px(0, s["deskY"])[1] for s in zone["seats"]); bot = max(p.px(0, s["deskY"])[1] + 24 for s in zone["seats"])
rug = rect_rug(w=p.W - 56, h=bot - top + 14, c=LAV, sh=LAV_SH)
rx, ry = 28, top - 7
p.stamp(rug, rx, ry)
for i, x in enumerate(range(rx + 8, rx + rug.shape[1] - 12, 14)):
    p.stamp(star(GOLD_HI if i % 2 == 0 else PINK), x, ry + (5 if i % 2 == 0 else rug.shape[0] - 12))
# a rail around each facing pair (chair above + desk + chair below)
rails = [(LAV, LAV_SH), (PINK, PINK_SH), (MINT, MINT_D)]
for i, x in enumerate(xs):
    seats = [s for s in zone["seats"] if p.px(s["deskX"], 0)[0] == x]
    cy0 = min(p.px(0, s["y"])[1] for s in seats); cy1 = max(p.px(0, s["y"])[1] for s in seats)
    p.rail(x - 10, cy0 - 14, x + 42, cy1 + 6, *rails[i])
# plant clusters in the bottom corners, flags by the door
for (x, y, args) in ((4, p.H - 52, (PINK, PINK_SH, PINK_SH)), (22, p.H - 34, (LAV, LAV_SH, GOLD)), (4, p.H - 30, (WOOD_D, GOLD_D, None)),
                     (p.W - 26, p.H - 52, (MINT, MINT_D, None)), (p.W - 44, p.H - 34, (WOOD_D, GOLD_D, PINK_SH)), (p.W - 26, p.H - 30, (LAV, LAV_SH, GOLD))):
    p.stamp(plant(args[0], args[1], flower=args[2]), x, y)
gap0 = (xs[0] + 42 + xs[1] - 10) // 2; gap1 = (xs[1] + 42 + xs[2] - 10) // 2   # between the rails
p.flag(gap0 - 6, p.H - 32, PINK, PINK_SH); p.flag(gap1 + 3, p.H - 32, MINT, MINT_D, left=True)
rim(p)
save(p, "island")
