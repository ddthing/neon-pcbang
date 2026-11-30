"""5인 길드 원형 테이블 (guild). From art/zones/guild/src.png at 1x: the painting's plants and team flags; drawn in the
painting's style: wall with window, fan and bunting, big gold round rug under the 5-seat table, side benches.
python3 scripts/zones/build_guild_plate.py"""
from plate_lib import *

zone = load_zone("guild"); p = Plate(zone); art = Painting("guild", p.W)
p.floor()
# this painting is drawn small (8 source px per world px), so its wall band comes out muddy: draw the wall
p.wall(); p.window(p.W // 2); p.vent(p.W // 2 + 26)
p.bunting(4, p.W // 2 - 22, y0=3, sag=4); p.bunting(p.W // 2 + 36, p.W - 4, y0=3, sag=4, colors=(MINT, GOLD_HI, LAV, PINK))
xs = [p.px(s["deskX"], 0)[0] for s in zone["seats"]] + [p.px(s["deskX"], 0)[0] + 32 for s in zone["seats"]]
ys = [p.px(0, s["deskY"])[1] for s in zone["seats"]] + [p.px(0, s["y"])[1] for s in zone["seats"]]
cx, cy = (min(xs) + max(xs)) // 2, (min(ys) + max(ys)) // 2 + 6
rug = round_rug(w=116, h=96, c=GOLD_HI, sh=GOLD)
p.stamp(rug, cx - rug.shape[1] // 2, cy - rug.shape[0] // 2)
for x in (4, p.W - 16):
    p.bench(x, 98, 12, 44)
    p.rect(x + 1, 135, x + 11, 141, MINT); p.rect(x + 1, 135, x + 11, 136, CREAM_HI); p.rect(x, 141, x + 12, 142, INK)
cut = {k: art.sprite(b) for k, b in {"flag_l": (33, 136, 48, 152), "flag_r": (112, 136, 128, 152), "red": (32, 102, 47, 122),
                                      "leafy": (112, 98, 130, 123), "yellow": (102, 138, 119, 157)}.items()}
p.stamp(cut["flag_l"], 24, p.H - 22); p.stamp(cut["flag_r"], p.W - 40, p.H - 22)
p.stamp(cut["red"], 3, 26); p.stamp(cut["leafy"], p.W - cut["leafy"].shape[1] - 3, 25)
rim(p)
save(p, "guild")
