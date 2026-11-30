"""Shared apron bodies (rows 28-47 of a 32x48 cell) for staff in the pink apron, so every staff member wears the
exact same apron. Characters: o outline, # fur, n paw/sole, a apron, A apron shade, h heart. Halves are mirrored
about x = 15.5."""

BACK_LEFT = {
    28: "        oo#a####", 29: "       o###a####", 30: "      o####a####", 31: "     o#####a####",
    32: "    o###o##a####", 33: "    o###o##a####", 34: "    o###o##aAA##", 35: "    o###o#aaAaaA",
    36: "    onnno##aAA#A", 37: "     ooooo####A#", 38: "        o####A##", 39: "        o#######",
    40: "        o#######", 41: "         o######", 42: "         o######", 43: "         o####oo",
    44: "         o####o ", 45: "         o####o ", 46: "         onnnno ", 47: "          oooo  ",
}

def back_rows():
    return {r: s + s[::-1] for r, s in BACK_LEFT.items()}

def side_straps(g):
    """Add the halter strap round the neck and the waist tie with its bow tails to a side view (facing right)."""
    # halter strap: from the bib top across the shoulder to the back of the neck
    for c in range(12, 32):
        if g[28][c] == '#': g[28][c] = 'a'
    # waist tie: band across the back half (the arm hides the middle), bow tails hang at the back
    for c in range(9, 15):
        if g[35][c] == '#': g[35][c] = 'a'
    for r, c in ((36, 9), (37, 9), (36, 10), (38, 10)):
        if g[r][c] == '#': g[r][c] = 'A'
    return g
