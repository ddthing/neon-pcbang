"""Apply hand pixel edits to a 32x48 sprite. Edits: list of (row, col, string); ' ' in string = leave."""
import numpy as np
from PIL import Image
C={'o':(0x5C,0x47,0x42),'#':(0x55,0x50,0x51),'.':(0xFB,0xEB,0xD4),'m':(0xBD,0xED,0xBE),'M':(0x9E,0xD4,0xB1),
   'L':(0xC7,0xA9,0xE3),'V':(0x86,0x7C,0xC5),'s':(0xAF,0xCE,0xF8),'p':(0xF4,0xB8,0xB1),'y':(0xFB,0xEE,0xBA),
   'g':(0xA6,0xA7,0x9D),'t':(0x95,0x82,0x7D),'r':(0xE0,0x6E,0x7A),'b':(0xE6,0xA4,0x5C),'B':(0xB8,0x76,0x3E),'k':(0x4A,0x48,0x50)}
INV={v:k for k,v in C.items()}
def load(p):
    im=np.array(Image.open(p).convert('RGBA'))
    return [[(' ' if px[3]==0 else INV[tuple(px[:3])]) for px in row] for row in im]
def save(g,p):
    out=np.zeros((len(g),len(g[0]),4),np.uint8)
    for y,row in enumerate(g):
        for x,ch in enumerate(row):
            if ch!=' ': out[y,x,:3]=C[ch]; out[y,x,3]=255
    Image.fromarray(out).save(p)
def put(g,r,c0,s):
    for i,ch in enumerate(s):
        if ch!='_': g[r][c0+i]=ch
def clean_apron(g,r0,r1,c0,c1,hem_row=None):
    for r in range(r0,r1):
        for c in range(c0,c1):
            if g[r][c] in 'gt': g[r][c]='m'
            if g[r][c]=='o' and g[r][c-1] in 'mM' and g[r][c+1] in 'mM': g[r][c]='m'
            if g[r][c]=='o' and g[r-1][c]=='m' and g[r+1][c]=='m': g[r][c]='m'
    if hem_row is not None:
        for c in range(c0,c1):
            if g[hem_row][c]=='m': g[hem_row][c]='M'
def show(g): print('\n'.join(f'{i:2d} '+''.join(r) for i,r in enumerate(g)))
