"""1인 집중 부스 (solo). Props are cut at 1x from the Gemini painting (art/zones/solo/src.png) and laid out on the
engine's 4 seats: plank wall + window (row-carved to clear the desks), a booth frame per seat (nine-sliced from the
painting's frames), the painting's six plants and its heart rug.   python3 scripts/zones/build_solo_plate.py"""
from plate_lib import *

zone = load_zone("solo"); p = Plate(zone); art = Painting("solo", p.W)
p.floor()
# wall: the painting's wall band (planks, window, wainscot) carved down so it ends above the desks
desk_top = min(p.px(0, s["deskY"])[1] for s in zone["seats"])
wall = wall_band(art, 58, desk_top - 6)
p.P[:wall.shape[0], :] = wall
p.shadow_below(0, p.W, wall.shape[0])
# booth rails around each seat, in the painting's colours (lavender, pink, lavender, wood)
rails = {"so-0": (LAV, LAV_SH), "so-1": (LAV, LAV_SH), "so-2": (PINK, PINK_SH), "so-3": (WOOD_M, WOOD_D)}
for s in zone["seats"]:
    cx, cy = p.px(s["x"], s["y"]); dx, dy = p.px(s["deskX"], s["deskY"])
    left = min(cx, dx) - 16 if s["dir"] == "right" else dx - 6
    right = cx + 18 if s["dir"] == "left" else dx + 26
    p.rail(left, dy - 4, right, cy + 8, *rails[s["id"]])
# the painting's plants and heart rug
# (the two plants under the painting's wall sit on the wainscot and do not cut out cleanly, so the floor ones are used)
plants = [art.sprite(b) for b in ((12, 169, 33, 201), (142, 164, 167, 201), (13, 229, 34, 257), (143, 228, 167, 256))]
mid = (p.px(0, zone["seats"][0]["y"])[1] + p.px(0, zone["seats"][2]["deskY"])[1]) // 2
for s, (x, y) in zip(plants, ((4, mid - 18), (p.W - 28, mid - 20), (5, p.H - 34), (p.W - 28, p.H - 34))):
    p.stamp(s, x, y)
heart = art.sprite((60, 205, 118, 250), clear=FLOORISH); p.stamp(heart, p.W // 2 - heart.shape[1] // 2, p.H - heart.shape[0] - 5)
rim(p)
save(p, "solo")
