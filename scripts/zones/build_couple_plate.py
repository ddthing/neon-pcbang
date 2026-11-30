"""2인 커플존 (couple). Cut at 1x from art/zones/couple/src.png and laid out on the engine's seats: plank wall with
window and fan (row-carved above the desks), a rail around each 2-seat booth, the painting's mint round rug by the
door, a mint runner between the booth rows, the painting's four floor plants.   python3 scripts/zones/build_couple_plate.py"""
from plate_lib import *

zone = load_zone("couple"); p = Plate(zone); art = Painting("couple", p.W)
p.floor()
desk_top = min(p.px(0, s["deskY"])[1] for s in zone["seats"])
wall = wall_band(art, 42, desk_top - 7)
p.P[:wall.shape[0], :] = wall; p.shadow_below(0, p.W, wall.shape[0])
rows = {}
for s in zone["seats"]: rows.setdefault(s["deskY"], []).append(s)
rails = [(LAV, LAV_SH), (PINK, PINK_SH)]
bottoms = []
for i, (dy_w, seats) in enumerate(sorted(rows.items())):
    xs = [p.px(s["deskX"], 0)[0] for s in seats]; cy = max(p.px(0, s["y"])[1] for s in seats)
    _, dy = p.px(0, dy_w)
    p.rail(min(xs) - 8, dy - 5, max(xs) + 32 + 8, cy + 9, *rails[i]); bottoms.append((dy - 5, cy + 9))
gap0, gap1 = bottoms[0][1] + 2, bottoms[1][0] - 1
rr = rect_rug(w=60, h=min(22, gap1 - gap0 - 4)); p.stamp(rr, p.W // 2 - rr.shape[1] // 2, (gap0 + gap1) // 2 - rr.shape[0] // 2)
room = p.H - 4 - (bottoms[1][1] + 2)
ro = round_rug(w=48, h=min(30, room - 1))     # the painting's round rug is taller than the space left by the door
p.stamp(ro, p.W // 2 - ro.shape[1] // 2, p.H - 4 - ro.shape[0])
plants = {"ml": (11, 158, 31, 187), "mr": (133, 151, 155, 187), "bl": (11, 210, 31, 240), "br": (133, 210, 153, 240)}
cut = {k: art.sprite(b) for k, b in plants.items()}
mid = (gap0 + gap1) // 2
p.stamp(cut["ml"], 3, mid - cut["ml"].shape[0] // 2); p.stamp(cut["mr"], p.W - cut["mr"].shape[1] - 3, mid - cut["mr"].shape[0] // 2)
p.stamp(cut["bl"], 3, p.H - cut["bl"].shape[0] - 4); p.stamp(cut["br"], p.W - cut["br"].shape[1] - 4, p.H - cut["br"].shape[0] - 4)
rim(p)
save(p, "couple")
