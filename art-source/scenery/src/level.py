import subprocess,json,hashlib
from props import *
from pathlib import Path
CORE=str(Path(__file__).resolve().parents[3]/'src/core.js')
def layout():
    """Read-only: geometry comes from Dot's core so art always sits on the collision."""
    js="const c=require(process.argv[1]);const r=c.newRun(0);console.log(JSON.stringify({W:c.LEVEL,G:c.GROUND,seg:c.SEGMENTS,plats:c.PLATS,lad:c.LADDERS,checks:c.CHECKS,stash:r.stashes}))"
    return json.loads(subprocess.check_output(['node','-e',js,CORE]))
G=GROUND
def dimpost(h,seed=0,w=5):
    a=Art(w,h)
    for y in range(h):
        for x in range(w):
            r=h2(x,y,seed); a.px(x,y,E1 if x==0 and r>.45 else E0 if r>.16 else K)
    return a
def dimbeam(w,h=4,seed=0):
    b=dimpost(w,seed,h); a=Art(w,h); a.a[:]=b.a.T; return a
def brace(a,x0,y0,x1,y1,seed=0):
    n=max(abs(x1-x0),1)
    for i in range(n+1):
        x=x0+(1 if x1>x0 else -1)*i; y=y0+(y1-y0)*i//n
        for k in range(3): a.px(x,y+k,E1 if k==0 and h2(x,k,seed)>.4 else E0)
# ---------- walkable things ----------
def plank_top(a,x,y,w,seed=0,over=1):
    t=timber(w+2*over,4,seed); 
    for i in range(t.w): t.px(i,0,E2 if h2(i,0,seed)>.05 else E1); t.px(i,3,E0)
    a.stamp(t,x-over,y)
def firm(x,w,solid):
    while solid and not solid(x-1) and w>12: x+=1; w-=1
    while solid and not solid(x+w) and w>12: w-=1
    return x,w
def deck(a,x,y,w,seed,solid=None):
    X,W=x,w; x,w=firm(x,w,solid); h=G-y
    for px in(x+2,x+w-6): a.stamp(dimpost(h-4,seed+px,4),px,y+4)
    if h>30: a.stamp(dimbeam(w-8,3,seed),x+4,y+h//2)
    for i in range(x+8,x+w-8,5):             # dark slats: you can see there is a way under
        for k in range(y+6,G-2):
            if h2(i,k,seed)>.5 and (k//4)%2: a.px(i,k,E0)
    plank_top(a,X,y,W,seed)
def trestle(a,x,y,w,seed,solid=None):
    X,W=x,w; x,w=firm(x,w,solid); h=G-y-4; m=w//2
    for s in(0,1):
        x0=x+3+s*m; x1=x0+m-7
        brace(a,x0,y+4,x1,G-4,seed); brace(a,x1,y+4,x0,G-4,seed+1)
    for px in(x+1,x+m-2,x+w-5): a.stamp(dimpost(h,seed+px,4),px,y+4)
    plank_top(a,X,y,W,seed)
def mute(a,by=E1):
    """Bright edges mean 'you can stand here'; take them off anything you can't."""
    a.a[a.a==E2]=by; return a
def crates(a,x,y,w,seed,solid=None):
    h=G-y; n=round(h/12); k=max(1,round(w/15))
    for r in range(n):
        y0=y+r*h//n; y1=y+(r+1)*h//n
        for i in range(k):
            x0=x+i*w//k; x1=x+(i+1)*w//k
            a.stamp(mute(crate(x1-x0,y1-y0,'rust' if (i+r+seed)%3 else 'wood')),x0,y0)
    for i in range(x,x+w): a.px(i,y,E2)
def wagon(a,x,y,w,seed,solid=None):
    r=9; 
    a.stamp(dimbeam(w-4,4,seed),x+2,y+10)
    for i in range(x+3,x+w-3,8): a.stamp(dimpost(9,seed+i,2),i,y+3)
    for cx in(x+11,x+w-12):
        cy=G-r-1; 
        if y+14<cy-r: a.stamp(dimpost(cy-y-13,seed,3),cx-1,y+13)
        for j in range(-r,r+1):
            for i in range(-r,r+1):
                d=i*i+j*j
                if (r-1.6)**2<=d<=(r+.3)**2: a.px(cx+i,cy+j,E1 if i<0 and j<2 else E0)
                elif d<=4: a.px(cx+i,cy+j,E1)
                elif d<(r-1.6)**2 and (i==0 or j==0 or abs(i)==abs(j)): a.px(cx+i,cy+j,E0)
    plank_top(a,x,y,w,seed)
def haystack(a,x,y,w,seed,solid=None):
    h=G-y; n=round(h/12)
    for r in range(n):
        y0=y+r*h//n; y1=y+(r+1)*h//n; off=(r%2)*(w//4); cuts=[x]+[c for c in range(x+w//2-off,x+w-6,w//2)]+[x+w]
        for c0,c1 in zip(cuts,cuts[1:]): a.stamp(hay(c1-c0-1,y1-y0,seed+r*3+c0),c0,y0)
    if solid and not (solid(x) and solid(x+w-1)):   # over a pit: bales stop short of the lip, only the top board carries on
        for i in range(x,x+w):
            if not all(solid(i+d) for d in range(-6,7)): a.rect(i,y+5,1,h-5,-1)
        a.stamp(mute(timber(w,5,seed)),x,y)
    for i in range(x,x+w): a.px(i,y,E2)
def pipewalk(a,x,y,w,seed,solid=None):
    for px in range(x+22,x+w-8,56):
        if solid(px+4): 
            p=pipe_v(G-y-8,seed+px)
            for j in range(p.h):
                for i in range(p.w):
                    if p.get(i,j)==R2: p.px(i,j,R1)
            a.stamp(p,px,y+8)
    a.stamp(pipe_h(w,seed,True),x,y); a.rect(x-2,y-1,4,10,R0); a.rect(x+w-2,y-1,4,10,R0); a.rect(x-2,y,4,1,R2); a.rect(x+w-2,y,4,1,R2)
def catwalk(a,x,y,w,seed,solid=None):
    for i in range(w):
        a.px(x+i,y,R2); a.px(x+i,y+1,R1 if h2(i,1,seed)>.15 else R0); a.px(x+i,y+2,R0 if i%4!=3 else K); a.px(x+i,y+9,R0)
        k=i%12; a.px(x+i,y+3+(k if k<6 else 11-k),R0)
    for i in(0,w-3): a.rect(x+i,y,3,10,R0); a.rect(x+i,y,3,1,R2)
def loft(a,x,y,w,seed,solid=None):
    for px in range(x+30,x+w-10,44): a.stamp(dimpost(G-y-5,seed+px,5),px,y+5)
    for i in range(w):
        if h2(i//2,3,seed)>.45:
            for k in range(1+int(h2(i,4,seed)*6)): a.px(x+i,y+5+k,E0 if k else E1)
    t=timber(w+2,5,seed)
    for i in range(w+2): t.px(i,0,E2 if h2(i,0,seed)>.05 else E1)
    a.stamp(t,x-1,y)
# ---------- under the ground line ----------
def underground(a,x0,x1,seed,barn=False):
    H=192; top=G+8
    x=x0; i=0
    pat=['brick','weeds','roots','brick','puddle','weeds','roots','brick','weeds']
    while x<x1-6:
        k=pat[(i+seed)%len(pat)]; r=h2(i,5,seed)
        if barn and k in('weeds','puddle'): k='brick' if r>.35 else 'post'
        if k=='brick':
            n=3+int(r*3); rows=[(int(h2(j,i,seed)*7),[ [12,12,10,12,8][(j+q+i)%5] for q in range(n-(j<2 and r>.5)*1)]) for j in range(4)]
            f=foundation(rows,seed*31+i); a.stamp(f.crop(0,0,min(f.w,x1-x),f.h),x,top); x+=min(f.w,x1-x)+4
        elif k=='weeds':
            for w,dx in((WEED[0],0),(WEED[1],19)):
                if x+dx+w.w<x1: a.stamp(w,x+dx,G+31-w.h,r>.5)
            x+=34
        elif k=='roots':
            for q in range(2):
                xx=x+6+q*18
                if xx<x1-6: a.stamp(root(9+int(h2(i,q,seed)*7),xx),xx,G+3)
            if x+30<x1: a.stamp(WEED[2],x+15,G+24)
            x+=40
        elif k=='post': 
            a.stamp(dimpost(24,x),x+2,G+6); x+=14
        else:
            if x+42<x1: a.stamp(PUDDLE,x,G+21)
            x+=44
        i+=1
    a.stamp(dirt(x1-x0,seed+7),x0,G+30)
def pit(a,x0,x1,seed):
    """Reads as a hole: broken earth walls, nothing but black below (blue is only ever a harmless puddle),
    and a snapped fence stake on each lip so the gap still shows when the speech box covers the ground."""
    a.rect(x0-1,G,x1-x0+2,40,K)
    for y in range(G,G+36):
        for s,x in((1,x0),(-1,x1-1)):
            d=1+int(h2(y//3,s+2,seed)*3)
            for q in range(d): a.px(x+s*q,y,E1 if h2(q,y,seed)>.7 else E0 if h2(q,y,seed+1)>.25 else K)
    for s,x in((1,x0-4),(-1,x1+3)):              # s points into the gap; stakes lean over it
        for y in range(11):
            lean=(y+1)//4
            for q in range(3):
                if y==10 and q!=1 or y==9 and q==0: continue
                a.px(x+s*(q+lean-1),G-1-y,E1 if q==2 else E0)
        for q in range(5): a.px(x+s*(q+2),G-6+(q+1)//3,E1 if q<4 else E0)   # broken rail stub
# ---------- buildings ----------
def shed(a,x):
    """Porch end of the farmhouse, framed like the left side of the concept."""
    a.stamp(siding(44,74,1,holes=((22,0,7,14),(9,0,5,5))),x-1,G-75)
    for y in range(G-75,G-3):
        for q in range(3): a.px(x+41+q,y,H0 if h2(q,y,1)>.04 else H2)
    a.rect(x+10,G-54,23,32,K); a.stamp(window(1),x+11,G-53); a.stamp(chimney(28),x+19,G-120)
    a.stamp(shingles(22,30,4,0,6),x-2,G-107); a.stamp(porch(32,2),x+45,G-64)
    a.stamp(foundation([(0,[10]),(0,[8,8])],3),x+30,G-11)
    a.stamp(WEED[1],x+1,G-7)
def farmhouse(a,x0,x1,p):
    """Cut-away pantry: blue walls each end, dark room between, shelves behind, loft shelf is Dot's platform."""
    w=x1-x0; top=G-92
    a.rect(x0,top,w,92,K)
    a.stamp(siding(50,92,11,holes=((30,0,6,9),)),x0,top); a.stamp(siding(26,92,17),x1-26,top)
    a.rect(x0+12,top+22,23,32,K); a.stamp(window(5),x0+13,top+23)
    # open doorways: the survivor walks straight through
    for dx in(x0+50,x1-30):
        for y in range(G-46,G):
            for q in range(4): a.px(dx+q,y,H0 if h2(q,y,7)>.1 else K)
    a.rect(x0+40,G-46,10,46,K); a.rect(x1-26,G-46,26,46,K)
    a.stamp(dimbeam(28,3,3),x0+34,G-49); a.stamp(dimbeam(34,3,4),x1-34,G-49)
    # pantry back wall: sparse boards, shelves of jars
    for y in range(top+8,G-2,10):
        for x in range(x0+56,x1-32):
            if h2(x//7,y,9)>.35 and h2(x,y,10)>.35: a.px(x,y,H0)
    for sx,sy,sw in((x0+60,top+30,44),(x0+122,top+24,40),(p[0]+44,p[2]-30,46)): a.stamp(shelf(sw,sx),sx,sy-13)
    a.stamp(shelf(52,77),p[0]+30,G-15)
    # roof over everything, chimney, sagging right eave
    a.stamp(chimney(30,8),x0+w-70,top-52); 
    for j in range(30):
        k=j//6; a.rect(x0-7+5*(4-k)+2,top-29+j,w+9-11*(4-k)-6,1,K)
    a.stamp(shingles(w-46,30,14,5,6),x0-7,top-29)
    deck(a,p[0],p[2],p[1]-p[0],21)
def silobase(a,x):
    """Foot of a big silo: curved concrete ring and steel staves fading up into the dark."""
    w=112
    for y in range(8,G-12):
        for i in range(w):
            t=i/w; on=(i+y)%2==0 if t<.1 else (i%8!=0) if t<.34 else (i+y)%2==0 if t<.5 else (i%4==0 and y%4==0) if t<.72 else (i==w-1 and y%6<4)
            if y%16==0 and t<.5: on=False
            if on and h2(i//3,y//3,5)<y/40: a.px(x+i,y,M0)
    for i in range(-4,w+4):
        for y in range(G-12,G):
            r=h2(i,y,6); t=(i+4)/(w+8); c=(M0 if (i+y)%3 else K) if y==G-12 else (M0 if r>.35 and (t<.5 or (i+y)%2==0 and t<.8 or (i%5==0 and y%3==0)) else K)
            a.px(x+i,y,c)
def pipes_bg(a,x,seed):
    """Thin background plumbing behind the climb. Six runs, so no two neighbouring screens match."""
    def V(px,y,h,fade=0): a.stamp(pipe_thin(h,seed+px,True,fade),x+px,y)
    def Hz(px,y,w): a.stamp(pipe_thin(w,seed+y,False),x+px,y)
    def elb(px,y,f=False): a.stamp(ELBOW_THIN,x+px-(4 if f else 0),y,f)
    def valve(px,y):
        a.rect(x+px-2,y,9,5,R0); a.rect(x+px-1,y+1,7,1,R1); a.rect(x+px+2,y-4,1,4,E1); a.rect(x+px-1,y-5,7,1,E1)
    k=seed%6
    if k==3: elb(60,14); V(60,20,60,16); Hz(69,14,90); elb(159,14,True); V(159,20,46,14)
    elif k==4: V(236,0,150); Hz(150,40,86); elb(146,40); V(146,46,40,14); valve(190,38)
    elif k==5: V(30,0,52,18); V(44,0,70,20); valve(30,24)
    elif k==0: elb(196,26); V(196,32,60,18); Hz(205,26,60); V(240,31,119)
    elif k==1: V(8,0,150); Hz(13,22,110); elb(123,22,True); V(123,28,36,12); valve(60,20)
    else: elb(100,8); V(100,14,40,16); Hz(109,8,70); elb(179,8,True); V(179,14,66,20); V(20,60,90,0)
def barn_front(a,x):
    top=lambda i: 63-i*1.35 if i<26 else 28-(i-26)*.46
    a.stamp(planks(76,118,3,top=top,holes=((26,34,7,18),(40,28,7,22))),x,G-118)
    a.rect(x+16,G-55,62,55,K)
    a.stamp(timber(5,55,1),x+22,G-55); a.stamp(timber(4,48,2),x+36,G-48); a.stamp(mute(beam_r(62,6,2),R1),x+15,G-60); a.stamp(timber(37,4,8),x+40,G-51)
    a.line(x+27,G-42,x+36,G-51,E1,3); a.line(x+40,G-38,x+50,G-47,E1,3)
    a.rect(x+54,G-96,16,15,K); a.stamp(timber(18,3,3),x+53,G-97); a.stamp(timber(18,3,5),x+53,G-83); a.stamp(timber(2,12,5),x+61,G-94)
    for k in range(4):
        c=[E1,E1,E0,E0][k]; a.line(x-2,G-58+k,x+26,G-95+k,c); a.line(x+26,G-95+k,x+78,G-119+k,c)
def barn_inside(a,x0,x1):
    a.rect(x0,0,x1-x0,G,K)
    holes=[(i-x0,int(4+h2(i,1,3)*8),6+int(h2(i,2,3)*7),16+int(h2(i,3,3)*10)) for i in range(x0+40,x1-30,97)]
    a.stamp(planks(x1-x0,34,9,top=lambda i:0,holes=holes),x0,30)
    a.stamp(dimbeam(x1-x0,4,2),x0,26); a.stamp(beam_r(x1-x0,6,5),x0,64)
    for y in(64,):                                  # keep the bright line for walkable surfaces only
        for x in range(x0,x1):
            if a.get(x,y)==R2: a.px(x,y,R1)
    for i,x in enumerate(range(x0+24,x1-20,72)):
        a.stamp(dimpost(G-70,i+3),x,70); brace(a,x+5,86,x+20,71,i); brace(a,x-1,86,x-16,71,i)
        k=int(h2(i,8,1)*5)
        if k==0: a.stamp(lantern(h2(i,9,1)>.5),x+32,73); a.rect(x+36,70,1,3,E0)
        elif k==1:                                   # pitchfork on the wall
            a.rect(x+38,G-40,1,30,E0); [a.rect(x+q,G-48,1,7,E1) for q in(35,38,41)]; a.rect(x+35,G-41,7,1,E1)
        elif k==2:                                   # stall gate, low and dark
            for q in(0,8,16): a.stamp(dimbeam(34,2,q),x+22,G-22+q)
            brace(a,x+24,G-5,x+52,G-22,i)
        elif k==3:
            for j in range(10):
                for q in range(28-2*j):
                    if h2(q,j,i)>.35: a.px(x+24+j+q,G-1-j,E0 if h2(q,j,i+1)>.25 else E1)
        else:                                        # hanging chain and hook
            for y in range(70,96,3): a.rect(x+40,y,1,2,E0)
            a.rect(x+38,96,1,3,E1); a.rect(x+38,99,4,1,E1); a.rect(x+41,96,1,3,E1)
def exitdoor(open_):
    a=Art(30,52,K); a.stamp(timber(4,52,1),0,0); a.stamp(timber(4,52,2),26,0); a.stamp(timber(30,4,3),0,0)
    if not open_:
        a.stamp(planks(22,48,8),4,4); a.stamp(beam_r(22,3,1),4,14); a.stamp(beam_r(22,3,2),4,38); a.line(5,37,24,17,R1,2); a.rect(21,28,3,3,E2)
    else:
        for x in range(4,26):
            for y in range(4,52):
                if y>40 and h2(x,y,3)>.6: a.px(x,y,E0)
        for x,y in((9,10),(20,16),(14,22),(7,30),(22,33)): a.px(x,y,E1)
    return a
def arenadoor(f):
    """0 open (raised), 1 shut: solid cross-braced shutter that drops behind the survivor. No rungs: it must not look like a ladder."""
    a=Art(10,82)
    full=Art(10,82,K)
    for y in range(82):
        for x in range(1,9): full.px(x,y,R0 if h2(x,y,5)>.08 else K)
        full.px(0,y,E1 if h2(0,y,3)>.3 else E0); full.px(9,y,E0)
    for y0 in(0,27,54):                          # one tall X per panel, thin dark seam between panels
        full.rect(1,y0,8,1,K)
        for j in range(1,27):
            for x in(1+(j-1)*8//26,8-(j-1)*8//26): full.px(x,y0+j,R1)
    full.rect(0,79,10,3,E0); full.rect(0,79,10,1,E1)
    h=10 if f==0 else 82
    a.stamp(full.crop(0,82-h,10,h),0,0)
    return a
SIGN={'stash':'''
.kkkkk..
.kk..kk.
.kk..kk.
.kkkkk..
.kk.kk..
.kk..kk.
''','heavy':'''
.kkkkkk.
kkkkkkkk
k..kk..k
k..kk..k
kkkkkkkk
.k.kk.k.
'''}
def gate(kind):
    """Barrier that stops the survivor: timber for a missing raisin stash, chained sheet metal for a Heavy. 16x120, opaque."""
    a=Art(16,120,K); heavy=kind=='heavy'
    for y in range(3,120):
        for x in range(3,13):
            if heavy: a.px(x,y,R1 if x in(3,8) and h2(x,y,2)>.15 else R0 if h2(x,y,5)>.10 else K)
            elif (x-3)%5!=4: a.px(x,y,E1 if (x-3)%5==0 and h2(x,y//3,1)>.35 else E0 if h2(x,y//2,4)>.12 else K)
    for x0 in(0,13): a.stamp(timber(3,120,x0+3),x0,0)
    for y in range(8,118,22):
        a.rect(1,y,14,4,E0); a.rect(1,y,14,1,E1); a.px(2,y+2,K); a.px(13,y+2,K)
    if heavy:
        for y in range(66,96):
            for d in(0,1):
                x=(3+(y-66)*10//30) if d==0 else (12-(y-66)*10//30)
                a.px(x,y,E2 if y%3 else K)
        a.rect(6,79,4,5,E2); a.px(7,81,K); a.px(8,81,K)
    a.rect(1,36,14,14,K); a.rect(2,37,12,12,E1); a.rect(2,37,12,1,E2)
    a.stamp(grid(SIGN[kind].strip(chr(10)),{'k':K}),4,40)
    return a
# ---------- assembly ----------
def far(W):
    a=Art((W-256)//2+256,192)
    def trees(x0,x1,seed):
        x=x0;i=0
        while x<x1:
            k=int(h2(i,1,seed)*3); a.stamp(tree(k,i+seed),x,G-[84,66,62][k]-int(h2(i,2,seed)*14)); x+=34+int(h2(i,3,seed)*26); i+=1
            if i%3==0: a.stamp(bush(i),x-20,G-34-int(h2(i,4,seed)*14))
    def group(x,big):
        if big: a.stamp(tower(112),x,G-150); a.stamp(conveyor(90,14),x+24,G-141); a.stamp(silo(46,92,x),x+26,G-124); a.stamp(silo(40,82,x+1),x+76,G-116)
        else: a.stamp(tower(62),x,G-114); a.stamp(conveyor(40,9),x+25,G-104); a.stamp(silo(28,50,1),x+12,G-97); a.stamp(silo(25,44,2),x+40,G-93)
    # opening view repeats the concept: trees, tower and twin silos between house and yard
    a.stamp(tree(0,1),44,G-115); a.stamp(tree(1,2),66,G-88); a.stamp(tree(2,3),88,G-82); group(106,False); a.stamp(bush(),140,G-56); a.stamp(bush(1),126,G-46); a.stamp(tree(2,5),172,G-106); a.stamp(tree(1,6),214,G-90)
    trees(262,560,3); group(566,False); trees(640,980,4)
    for x in(1010,1250,1470,1710): group(x,True)
    trees(1140,1240,5); trees(1385,1460,6); trees(1600,1700,7); trees(1840,1990,8); trees(2000,2130,9)
    return a
STYLE1=[deck,wagon,trestle,crates,crates,trestle,wagon,deck,trestle,crates]
def play(L):
    W=L['W']; a=Art(W,192); segs=L['seg']; solid=lambda x: any(s<=x<e for s,e,_ in segs); scr=lambda n:(n-1)*256
    B0=scr(16)+73
    # section 1 dressing
    shed(a,0); a.stamp(fence(74,3),84,G-17); a.stamp(fence(52,5),190,G-17)
    for x,w,s in((262,74,7),(560,40,9),(1036,80,4),(1260,100,6),(1540,90,8),(1770,30,2)): a.stamp(fence(w,s),x,G-17)
    for i,x in enumerate((92,232,340,420,545,680,742,1090,1180,1290,1440,1530,1610,1690,1778)):
        if solid(x) and solid(x+14): a.stamp(WEED[i%3],x,G-WEED[i%3].h)
    silobase(a,scr(8)+70)
    for n in range(9,16): pipes_bg(a,scr(n),n)
    barn_front(a,B0); barn_inside(a,B0+78,W)
    # platforms, matched by position
    i1=0
    for x0,x1,y in L['plats']:
        n=x0//256+1; w=x1-x0
        if n==4: farmhouse(a,scr(4)+8,scr(4)+250,(x0,x1,y))
        elif n<9: STYLE1[i1%10](a,x0,y,w,n*7,solid); i1+=1
        elif n<16: (pipewalk if y>110 else catwalk)(a,x0,y,w,n*5,solid)
        elif w>150: loft(a,x0,y,w,n)
        elif n==21: crates(a,x0,y,w,3)
        else: (haystack if (x0//10+n)%2 else deck)(a,x0,y,w,n*3,solid)
    a.stamp(hay(26,9,4,True),scr(19)+92,95); a.stamp(hay(20,8,6,True),scr(19)+168,96)
    for l in L['lad']: a.stamp(ladder(l['bottom']-l['top'],l['x']),l['x']-6,l['top'])
    a.stamp(timber(8,82,4),scr(21)+1,70)
    # ground, foundations and pits
    for i,(s,e,y) in enumerate(segs):
        a.stamp(ground(e-s,i+1,s>0,e<W),s,y); m=min(max(s,B0+16),e)
        if s<m: underground(a,s,m,i)
        if m<e: underground(a,m,e,i,True)
    for (s0,e0,_),(s1,e1,_) in zip(segs,segs[1:]): pit(a,e0,s1,e0)
    return a
def export(save,extra,pack,chk,split):
    L=layout(); f=far(L['W']); p=play(L); chk(f,'far',None); chk(p,'play',None)
    allowed={K,E0,E1,E2,R0,R1,M0,M1,M2,H0,H1,H2}; assert set(np.unique(p.a))-{-1}<=allowed and set(np.unique(f.a))-{-1}<=allowed
    save('level_far',f); save('level_play',p)
    extra['level']=dict(far=dict(sheet='level_far',scroll=.5),play=dict(sheet='level_play',scroll=1),y=32,geometry=json.dumps([L['seg'],L['plats'],L['lad']],separators=(',',':')))
    RUST,EARTH=(K,R0,R1),(E0,E1,E2)
    pack('doors',[('door','exit',i,split(exitdoor(i),RUST,EARTH),(0,52),1) for i in(0,1)]+[('door','arena',i,split(arenadoor(i),RUST,EARTH),(0,82),1) for i in(0,1)]
        +[('gate',k,0,split(gate(k),RUST,EARTH),(-7,120),1) for k in('stash','heavy')],True)
if __name__=='__main__':
    L=layout(); f=far(L['W']); p=play(L); S='/tmp/claude-1000/s/316121547556/scratchpad/'
    def view(c):
        a=Art(256,192,K); a.stamp(f.crop(c//2,0,256,192),0,0); a.stamp(p.crop(c,0,256,192),0,0); return a
    for name,cams in(('l1',range(0,2048,256)),('l2',range(2048,3840,256)),('l3',range(3840,5376,256))):
        cams=list(cams); o=Image.new('RGB',(2*(512+8),((len(cams)+1)//2)*(384+8)),(60,60,60))
        for i,c in enumerate(cams): o.paste(view(c).img().convert('RGB').resize((512,384),0),((i%2)*520,(i//2)*392))
        o.save(S+name+'.png')
