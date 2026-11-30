"""6인 그룹 아일랜드 (island). Cut at 1x from art/zones/island/src.png and laid out on the engine's seats: the plank
wall with its three windows, fans and bunting (row-carved), the painting's lavender star rug nine-sliced into one long
runner under the 3 facing pairs, a rail around each pair, the painting's plant clusters and team flags.
python3 scripts/zones/build_island_plate.py"""
from plate_lib import *

zone = load_zone("island"); p = Plate(zone); art = Painting("island", p.W)
p.floor()
wall = wall_band(art, 42, 26)
p.P[:wall.shape[0], :] = wall; p.shadow_below(0, p.W, wall.shape[0])
xs = sorted({p.px(s["deskX"], 0)[0] for s in zone["seats"]})
top = min(p.px(0, s["deskY"])[1] for s in zone["seats"]); bot = max(p.px(0, s["deskY"])[1] + 24 for s in zone["seats"])
star_rug = art.sprite((50, 82, 128, 119), clear=FLOORISH)        # left end of the painting's runner
half = star_rug[:, :star_rug.shape[1] // 2]
star_rug = np.hstack([half, half[:, ::-1]])                        # give it the matching right end
rug = nine_slice(star_rug, p.W - 56, bot - top + 14, 5)
p.stamp(rug, 28, top - 7)
rails = [(LAV, LAV_SH), (PINK, PINK_SH), (MINT, MINT_D)]
for i, x in enumerate(xs):
    seats = [s for s in zone["seats"] if p.px(s["deskX"], 0)[0] == x]
    cy0 = min(p.px(0, s["y"])[1] for s in seats); cy1 = max(p.px(0, s["y"])[1] for s in seats)
    p.rail(x - 10, cy0 - 14, x + 42, cy1 + 6, *rails[i])
left = art.sprite((7, 124, 41, 186), parts=6); right = art.sprite((329, 118, 362, 186), parts=6)
p.stamp(left, 3, p.H - 4 - left.shape[0]); p.stamp(right, p.W - 4 - right.shape[1], p.H - 4 - right.shape[0])
fl = art.sprite((127, 160, 144, 182)); fr = art.sprite((224, 160, 244, 182))
gap0 = (xs[0] + 42 + xs[1] - 10) // 2; gap1 = (xs[1] + 42 + xs[2] - 10) // 2
p.stamp(fl, gap0 - fl.shape[1] // 2, p.H - 4 - fl.shape[0]); p.stamp(fr, gap1 - fr.shape[1] // 2, p.H - 4 - fr.shape[0])
rim(p)
save(p, "island")
