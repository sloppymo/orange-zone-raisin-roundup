import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(__file__),'../tools'))
from oz import *
# Four background sets, 3 colours + black each. Nothing outside these appears in the farm.
E0,E1,E2=0x07,0x17,0x27          # earth & wood
R0,R1,R2=0x06,0x16,0x27          # barn rust
M0,M1,M2=0x0B,0x08,0x1B          # moss
H0,H1,H2=0x0C,0x1C,0x3A          # farmhouse
GROUND=152                        # play-field y of the walking surface (screen y 184)
# ---------- ground ----------
def ground(w,seed=0,left=False,right=False):
    """Surface band. Row 0 is the walking line. left/right = crumbled pit edge."""
    a=Art(w,8)
    for x in range(w):
        a.px(x,0,E2 if h2(x,0,seed)>.06 else E1)
        a.px(x,1,E1 if h2(x,1,seed)>.3 else E0)
        r=h2(x,2,seed); a.px(x,2,E1 if r>.68 else E0 if r>.12 else K)
        r=h2(x,3,seed); a.px(x,3,E1 if (x+3)%2 and r>.6 else E0 if r>.25 else K)
        r=h2(x,4,seed); a.px(x,4,E0 if (x+4)%2==0 and r>.12 else E1 if r>.93 else K)
        r=h2(x,5,seed); a.px(x,5,E0 if (x+5)%2==0 and r>.5 else K)
        if h2(x//5,6,seed)>.55 and x%3==0: a.px(x,6,E0)
    for on,rng in((left,range(0,4)),(right,range(w-1,w-5,-1))):
        if on:
            for i,x in enumerate(rng):
                for y in range(2+i*2,8): a.px(x,y,K)
    return a
def root(l=12,seed=0):
    a=Art(4,l)
    for y in range(l):
        a.px(1,y,E1 if h2(1,y,seed)>.3 else E0)
        if y<l*.7: a.px(2,y,E0 if h2(2,y,seed)>.25 else E1)
    a.px(0,2,E0); a.px(3,3,E0); a.px(3,l//2,E0)
    return a
def brick(w,h,seed=0):
    a=Art(w,h)
    for y in range(h):
        for x in range(w):
            c=R0 if h2(x,y,seed)>.45 else E0
            if y==0: c=E1 if h2(x,y,seed+3)>.45 else E0
            if x==0 and y<h-1: c=E1 if h2(x,y,seed+3)>.4 else R0
            if h2(x,y,seed+9)>.94 and 0<y: c=K
            a.px(x,y,c)
    for x,y in((0,0),(w-1,h-1)): a.px(x,y,K) if h2(x,y,seed)>.5 else None
    return a
def foundation(spec,seed=0):
    """spec: rows of (x, [brick widths]) from top; 5 px bricks, 1 px joints."""
    w=max(x+sum(b)+len(b) for x,b in spec); a=Art(w,6*len(spec))
    for j,(x,b) in enumerate(spec):
        for i,bw in enumerate(b): a.stamp(brick(bw,5,seed+j*7+i),x,j*6); x+=bw+1
    return a
WEED=[grid(t,{'#':E1,'o':E2,'-':E0}) for t in ("""
......o........
..o...#...o....
...#..#..#...o.
o..#..#..#..#..
.#..#.#.#...#..
.#..#.#.#..#..o
..#.-##.#.#..#.
o..#.-#-#.#.#..
.#.-#.#-.#-#...
..#--#-#-#--...
...-#--#--#....
""","""
....o....
.o..#..o.
..#.#.#..
o.#.#.#.o
.#.#-#.#.
.#-#-#-#.
..--#--..
""","""
..o..
o.#.o
.#-#.
.--#.
""")]
def dirt(w,seed=0):
    a=Art(w,5)
    for x in range(w):
        a.px(x,0,(E2 if h2(x,0,seed)>.8 else E1) if (x%3!=2 and h2(x//3,0,seed)>.2) else -1)
        a.px(x,1,E0 if h2(x,1,seed)>.3 else E1 if h2(x,1,seed)>.12 else -1)
        if (x%2==0) and h2(x,2,seed)>.25: a.px(x,2,E0)
        if x%3==1 and h2(x,3,seed)>.45: a.px(x,3,E0)
        if h2(x,4,seed)>.93: a.px(x,4,E0)
    return a
PUDDLE=grid("""
#.###..###.###############..###..##...
...........##############...........#.
......##..############..##..........##
.......#####..##########.....###......
..............##########..............
.........###############..#######.....
............############..............
..............##################......
...............############...........
""",{'#':H0})
def timber(w,h,seed=0,light=True):
    """Weathered post or beam: lit left/top edge, speckled grain."""
    a=Art(w,h); v=h>=w
    for y in range(h):
        for x in range(w):
            r=h2(x,y,seed); c=E1 if r>.55 else E0
            e=x if v else y
            if light and e==0: c=E2 if r>.62 else E1
            if e==(w if v else h)-1: c=E0 if r>.2 else E1
            if h2(x,y,seed+5)>.955: c=K
            a.px(x,y,c)
    return a
def slope(w,drop,t=5,seed=0):
    """Rafter falling to the right by `drop` over `w`."""
    a=Art(w,drop+t)
    for x in range(w):
        y0=x*drop//w
        for k in range(t):
            r=h2(x,k,seed); c=E2 if k==0 and r>.35 else E1 if k<2 or r>.55 else E0
            if 0<k<t-1 and h2(x,k,seed+4)>.93: c=K
            a.px(x,y0+k,c)
    return a
# ---------- farmhouse ----------
def siding(w,h,seed=0,holes=()):
    """Clapboards: 4 px boards with 1 px black shadow lines and staggered butt joints."""
    a=Art(w,h); y=0; j=0
    while y<h:
        bh=min(4,h-y); joint=int(h2(j,1,seed)*34)+5
        for x in range(w):
            if (x-joint)%37==0: continue
            for k in range(bh):
                c=H0
                if k==0 and h2(x,j,seed+1)>.93: c=H2
                if k==0 and h2(x,j,seed+2)>.90: c=-1
                if k==bh-1 and h2(x,j,seed+3)>.86: c=-1
                if h2(x,y+k,seed+4)>.975: c=-1
                a.px(x,y+k,c)
        y+=5; j+=1
    for (hx,hy,hw,hh) in holes:
        for yy in range(hy,hy+hh):
            for xx in range(hx,hx+hw):
                if h2(xx if xx in(hx,hx+hw-1) else 0,yy//2,seed)>.2 or hx<xx<hx+hw-1: a.px(xx,yy,-1)
    return a
def window(seed=0,lit=True):
    """21x30, broken panes with the pale-green glow from the concept."""
    a=Art(21,30,K); a.rect(1,1,19,26,H0); a.rect(3,3,15,22,K)
    for x in range(1,20):
        if h2(x,0,seed)>.35: a.px(x,1,H2)
    for y in range(2,27):
        if h2(0,y,seed)>.66: a.px(1,y,H2)
        if h2(1,y,seed)>.74: a.px(19,y,H2)
    a.rect(10,3,1,22,H0); a.rect(3,13,15,1,H0)
    for y in range(3,25):
        if h2(7,y,seed)>.45: a.px(10,y,H2)
    for x in range(3,18):
        if h2(x,8,seed)>.5: a.px(x,13,H2)
    if lit:
        g=grid(""".....#
.#..##
##.###
#.####
####.#
######
######""",{'#':H2}); a.stamp(g,12,6); a.stamp(g,4,18)
    a.rect(0,27,21,3,H0)
    for x in range(21):
        if h2(x,9,seed)>.4: a.px(x,27,H2)
        if h2(x,10,seed)>.88: a.px(x,29,K)
    return a
def door(open_=False):
    a=Art(24,46,K); a.rect(0,0,24,46,H0); a.rect(3,3,18,43,K)
    for x in range(24):
        if h2(x,3,2)>.5: a.px(x,0,H2)
    if not open_:
        for x0 in(4,9,14,18):
            for y in range(4,46):
                for x in range(x0,min(x0+(4 if x0<14 else 3),20)):
                    if h2(x,y,6)>.06: a.px(x,y,E0 if x>x0 else E1)
        a.rect(4,12,16,2,E1); a.rect(4,34,16,2,E1); a.rect(17,24,2,2,E2)
    return a
def shingles(w,h,seed=0,left=0,right=0):
    """Broken shingle courses, 6 px each: slanted tiles, dark body, lit lower lip, black diagonal joints."""
    n=h//6; W=w+(left+right)*n; a=Art(W,h)
    for j in range(n):
        x0=left*(n-1-j); x1=W-right*(n-1-j); x=x0-int(h2(j,9,seed)*8); i=0
        while x<x1+4:
            bw=8+int(h2(i,j,seed)*5); gone=h2(i,j,seed+5)>.9 and 0<j<n-1
            if not gone:
                for k in range(5):
                    if k==4 and h2(i,j,seed+6)>.55 : rng=range(1,bw-4)
                    else: rng=range(0,bw-1)
                    for q in rng:
                        xx=x+q+k
                        if not x0<=xx<x1+k-2: continue
                        r=h2(xx,j*6+k,seed+2); c=E0
                        if k==3: c=E1 if r>.3 else E0
                        if k==4: c=E2 if r>.66 else E1
                        if q==0 and k<3 and r>.4: c=E1
                        if h2(xx,j*6+k,seed+8)>.94: continue
                        a.px(xx,j*6+k,c)
            x+=bw; i+=1
    return a
def chimney(h=34,seed=3):
    a=Art(17,h)
    for j in range(h//5):
        off=(j%2)*4; x=0
        for bw in((4,7) if j%2 else (8,3)):
            for k in range(4):
                for q in range(bw):
                    r=h2(x+q,j*5+k,seed); a.px(x+q,j*5+k,E2 if (k==0 or q==0) and r>.7 else E1 if (k==0 or q==0 or r>.7) else E0)
            x+=bw+1
        for k in range(4):
            for q in range(3):
                if h2(q,j*5+k,seed+1)>.3: a.px(14+q-(q==0),j*5+k,E0)
    return a
def porch(w=44,seed=2,back='left'):
    """Lean-to porch: rafter, beam, post, railing, deck. Height 62, deck base sits on the ground."""
    a=Art(w,68)
    a.stamp(slope(w,17,5,seed),0,0)
    a.stamp(timber(w-9,4,seed+1),0,17); a.line(1,30,8,22,E1,3)
    px=w-15
    a.stamp(timber(7,3,seed+4),px-1,21); a.stamp(timber(4,36,seed+2),px,24)
    a.stamp(timber(px-1,3,seed+3),0,44)
    for x in range(2,px-1,4):
        for y in range(48,59): a.px(x,y,E1 if h2(x,y,seed)>.35 else E0)
    a.stamp(timber(px+7,4,seed+5),0,60); a.rect(px,65,4,3,E1); a.rect(2,65,4,3,E0)
    return a
def fence(w=48,seed=0,broken=True):
    a=Art(w,18)
    for y in(4,13):
        for x in range(w):
            if broken and (h2(x//9,y,seed)>.86): continue
            a.px(x,y,M0); a.px(x,y+1,M0)
            if h2(x,y,seed)>.8: a.px(x,y-1,M0)
            if h2(x,y,seed+1)>.9: a.px(x,y+1,K)
    for x in range(12,w,26):
        a.rect(x-1,0,5,18,K); a.rect(x,0,3,18,M0)
        for y in range(18):
            if h2(x,y,seed+2)>.85: a.px(x+int(h2(x,y,3)*3),y,K if y%3 else M2)
    return a
# ---------- far silhouettes (single moss colour, as in the concept) ----------
LEAF=[grid(t,{'#':M0}) for t in ("""
...........#..........
..........##..........
.........####..#......
........#.######......
....##...####.##......
...####.#######..##...
....###########.###...
..#.####.#########....
.####.########.###....
..###.###.####..##.#..
.####.########.######.
#####..###.###..####..
.##.#.#####.#....##.#.
......##.##......#....
.....##...............
""","""
.......#..........
......###..#......
.......####.......
..##..#####..##...
.#####.######.....
..####.#####.###..
.#.##########.##..
####.###.####..###
.#####.#######.##.
..##.#.###.##.....
...#....##........
""","""
.....#.......
....###..#...
.##..#####...
####.####.#..
.##########..
..###.####.##
.##.#####.##.
#####.##.....
.##...#......
""","""
...#....
..###.#.
.######.
####.##.
.##.####
..#..#..
""")]
def tree(kind=0,seed=0):
    """Bare forked trunk with ragged leaf clusters. 44x56."""
    a=Art(44,56)
    L=lambda x0,y0,x1,y1: a.line(x0,y0,x1,y1,M0)
    if kind==0:
        a.rect(20,34,2,20,M0); L(22,40,22,48); L(20,36,14,26); L(21,34,24,22); L(22,38,30,27); L(17,30,11,27)
        P=((0,9,0,0),(1,1,13,0),(2,25,15,1),(3,18,17,0),(3,33,22,1))
    elif kind==1:
        a.rect(19,34,2,20,M0); L(21,38,21,46); L(19,36,11,28); L(20,34,22,24); L(21,37,31,28)
        P=((1,14,4,0),(0,2,9,1),(2,27,17,0),(3,12,1,0),(3,24,13,1))
    else:
        a.rect(20,42,1,13,M0); L(20,44,14,36); L(21,44,28,35)
        P=((1,13,20,0),(2,6,28,1),(3,26,29,0))
    for l,x,y,f in P: a.stamp(LEAF[l],x,y,bool(f))
    return a
def silo(w=46,h=92,seed=0):
    a=Art(w,h); cx=w//2-2; cap=max(6,w*3//10)
    for y in range(cap):
        l=round(cx-(y+1)*cx/cap); r=round(cx+1+(y+1)*(w-cx-2)/cap)
        for x in range(l,r+1):
            if x<=cx+(r-cx)*.35 or x>=r-1 or (x+y)%2==0 and x<cx+(r-cx)*.7: a.px(x,y,M0)
    for y in range(cap+2,h):
        for x in range(3,w-3):
            t=(x-3)/(w-7)
            on = (x+y)%2==0 if t<.13 else True if t<.42 else (x+y)%2==0 if t<.58 else (x%3==0 and y%3==0) if t<.76 else (x==w-4 and y%5<3)
            if t<.42 and t>=.13 and y%9==0 and h2(x,y,seed)>.7: on=False
            if on and y>h-10 and h2(x//2,y//2,seed+1)>(h-y)/11: on=False
            if on: a.px(x,y,M0)
    return a
def tower(h=112,w=30):
    a=Art(w,h)
    a.rect(13,0,12,3,M0); a.rect(13,3,2,9,M0); a.rect(19,3,2,9,M0); a.rect(23,3,2,9,M0); a.rect(15,8,4,4,M0); a.rect(0,12,28,3,M0); a.rect(5,9,5,3,M0)
    for y in range(17,h):
        a.px(3,y,M0); a.px(15,y,M0)
        if y<70: a.px(25,y,M0) if y%7<5 else None; a.px(21,y,M0) if y%6==0 else None
    for i,y in enumerate(range(17,h-11,12)):
        (a.line(4,y,14,y+11,M0) if i%2 else a.line(14,y,4,y+11,M0)); a.rect(4,y,11,1,M0)
    return a
def conveyor(w=78,drop=13):
    a=Art(w,drop+8)
    for x in range(w):
        y=x*drop//w; a.px(x,y,M0); a.px(x,y+5,M0)
        k=x%8
        if k<4: a.px(x,y+1+k,M0)
        else: a.px(x,y+8-k,M0)
    return a
def bush(seed=0):
    a=Art(26,14); a.stamp(LEAF[3],0,6); a.stamp(LEAF[2],6,1,seed%2==1); a.stamp(LEAF[3],17,5,True); return a
# ---------- pipes ----------
def pipe_h(w,seed=0,top=False):
    """8 px pipe, joint collars every 24 px. top=True adds the bright walking line."""
    a=Art(w,8)
    for x in range(w):
        for y in range(8):
            r=h2(x,y,seed); c=[R1,R2,R1,R1,R0,R0,R0,E0][y]
            if r>.86 and y>1: c=[R0,R1][y%2]
            if h2(x,y,seed+3)>.965 and y>2: c=K
            a.px(x,y,c)
        if x%24 in(0,1,2): 
            for y in range(8): a.px(x,y,R2 if x%24==0 and y<6 else R1 if x%24==1 and y<7 else K)
        if top: a.px(x,0,R2 if h2(x,0,seed)>.05 else R1)
    return a
def pipe_v(h,seed=0,fade=0):
    a=Art(8,h)
    for y in range(h):
        for x in range(8):
            r=h2(x,y,seed); c=[R1,R2,R1,R1,R0,R0,K,R0][x]
            if x==6 and y%2==0: c=R0
            if r>.86: c=R0
            if h2(x,y,seed+3)>.955 and x: c=K
            if fade and y>h-fade and h2(x,y//2,seed+5)>(h-y)/fade: c=-1
            a.px(x,y,c)
        if y%22 in(8,9):
            for x in range(8): a.px(x,y,(R2 if x<5 else R1) if y%22==8 else R0)
        if y%22 in(7,10):
            for x in range(8): a.px(x,y,K)
    return a
def pipe_thin(l,seed=0,vert=True,fade=0):
    """5 px background pipe, as in the concept."""
    a=Art(5,l)
    for y in range(l):
        for x in range(5):
            r=h2(x,y,seed); c=[R1,R2 if r>.75 else R1,R0,R0,R0][x]
            if x==4 and y%2: c=K
            if r>.88: c=R0
            if h2(x,y,seed+3)>.95 and x: c=K
            if fade and y>l-fade and h2(x,y//2,seed+5)>(l-y)/fade: c=-1
            a.px(x,y,c)
        if y%20==9:
            for x in range(5): a.px(x,y,R2 if x<3 else R1)
        if y%20 in(8,10):
            for x in range(5): a.px(x,y,K)
    if not vert: b=Art(l,5); b.a[:]=a.a.T; return b
    return a
ELBOW_THIN=grid("""
...oooooo
..orroooo
.orooRRRR
.orRRRRRR
oroRRRRRR
oroRR....
""",{'o':R1,'r':R2,'R':R0})
ELBOW=grid("""
...KKKKKKKKK
..Krrooooooo
.Krooooooooo
KroooooorrrR
KrooorrRRRRR
KoooorRRRRRR
KoooRRRRKKKK
KooorRRRK...
KooorRKRK...
KKKKKKKKK...
KooooorrK...
KRRRRRRRK...
""",{'K':K,'o':R1,'r':R2,'R':R0})
# ---------- barn ----------
def planks(w,h,seed=0,top=None,holes=(),dim=False):
    """Vertical boards, 7 px pitch with 1-2 px black gaps, lit left edge. top(x)->y clips under a roof."""
    a=Art(w,h)
    for x in range(w):
        b,k=divmod(x,7)
        if k==6: continue
        y0=int(max(0,top(x)+int(h2(x,1,seed)*3))) if top else 0
        for y in range(y0,h):
            r=h2(x,y,seed); c=R0
            if k==0 and r>.35: c=R1
            if k==1 and r>.92: c=R1
            if k==0 and r>.93: c=R2
            if h2(x,y,seed+4)>.945: c=K
            if k==5 and r>.62: c=K
            if dim and (k not in(0,1) or (y+b)%2): continue
            a.px(x,y,c)
    for (hx,hy,hw,hh) in holes:
        for x in range(hx,hx+hw):
            up=int(h2(x//2,2,seed)*7); dn=int(h2(x//2,3,seed)*7)
            for y in range(hy+up,hy+hh-dn): a.px(x,y,-1)
    return a
def beam_r(w,h=8,seed=0):
    a=Art(w,h)
    for y in range(h):
        for x in range(w):
            r=h2(x,y,seed); c=R1 if r>.55 else R0
            if y==0: c=R2 if r>.12 else R1
            if h2(x,y,seed+4)>.94 and y>1: c=K
            a.px(x,y,c)
    return a
def crate(w=16,h=16,kind='rust'):
    a=Art(w,h); c0,c1,c2=(R0,R1,R2) if kind=='rust' else (E0,E1,E2)
    a.rect(0,0,w,h,c1); a.rect(0,0,w,1,c2); a.rect(0,0,1,h,c2)
    a.rect(2,2,w-4,h-4,K); a.rect(3,3,w-6,h-6,c0)
    n=w-6; m=h-6
    for i in range(n):
        y=3+i*(m-1)//(n-1)
        for q in(0,1):
            a.px(3+i,min(y+q,h-4),c1); a.px(w-4-i,min(y+q,h-4),c1)
    for x,y in((1,h-2),(w-2,h-2),(w-2,1)): a.px(x,y,K)
    a.rect(1,h-1,w-1,1,c0); a.rect(w-1,1,1,h-1,c0)
    return a
def ladder(h,seed=0):
    a=Art(12,h)
    for y in range(h):
        for x in(0,1,10,11): a.px(x,y,E2 if x in(0,10) and h2(x,y,seed)>.25 else E1 if x in(0,10) else E0)
        if y%6==3: a.rect(2,y,8,1,E2)
        if y%6==4: a.rect(2,y,8,1,E0)
    return a
def hay(w=24,h=12,seed=0,dim=False):
    a=Art(w,h)
    for y in range(h):
        for x in range(w):
            r=h2(x//2,y,seed); c=E1 if r>.4 else E0
            if y==0 or (y%4==0 and r>.6): c=E2
            if h2(x,y,seed+2)>.93: c=K
            a.px(x,y,c)
    for x in(w//4,w-w//4-1): a.rect(x,0,1,h,K)
    a.rect(w-1,1,1,h-1,E0)
    for x in range(0,w,3):
        if h2(x,9,seed)>.5: a.px(x,0,E1)
    if dim: a.a[(a.a==E1)]=E0; a.a[(a.a==E2)]=E1; a.a[0,::2]=E0
    return a
def lantern(on=True):
    a=grid("""
..##..
.#..#.
.####.
#oOOo#
#OOOO#
#OOOO#
#oOOo#
.####.
######
""",{'#':E1,'O':E2 if on else K,'o':E1 if on else E0}); return a
def shelf(w=40,seed=0):
    """Pantry shelf with jars and tins in the farmhouse set."""
    a=Art(w,14); a.rect(0,12,w,1,E1); a.rect(0,13,w,1,E0)
    for q in range(0,w,5): a.px(q,12,E0)
    x=1
    while x<w-6:
        k=int(h2(x,1,seed)*4); jw=(4,5,3,6)[k]; jh=(7,5,8,4)[k]; c=(H0,H1,H0,E0)[k]
        if h2(x,2,seed)>.2:
            a.rect(x,12-jh,jw,jh,c); a.rect(x+1,12-jh,max(1,jw-2),1,H2 if k%2==0 else E1); a.px(x,13-jh+1,H2 if k<3 else E1)
        x+=jw+2
    return a
