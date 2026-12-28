"""Combat pass P1a (Claudette). Extra strikes and injuries, layered on top of choreography.py.

Rules for everything in this file
 - Damage lands on tick 0, so frame 0 of every strike IS the contact. The variants must differ in that first silhouette.
 - Existing swing, walk and idle cells are never edited. The accepted swing stays variant 0.
 - Recoil is drawn inside the cell. The renderer never moves a sprite, so real knockback can be added underneath.
 - Coordinates are offsets from the sole, right-facing; three inks per layer, as everywhere else.
"""
import math
from PIL import Image, ImageDraw
from pix import flip
from legs import *
from choreography import (D,C,P,B,Z,R,H,V,S,A,d,c,p,b,z,r,h,v,s,a,fx,wide,change,parts,offset,leg,
    stride,passage,drive,lift,tuck,drop,plant,plaid,boxer,rifle)

def ink(shape,cell=(64,48),origin=(24,47)):
    """Rasterise whole native pixels from drawing calls: shape(draw,P) uses values 1.. as letters."""
    im=Image.new('L',cell,0); dr=ImageDraw.Draw(im)
    shape(dr,lambda x,y:(x+origin[0],y+origin[1])); return im
def text(im,letters,origin=(24,47)):
    w,hh=im.size
    return '\n'.join(''.join(('.'+letters)[im.getpixel((x,y))] for x in range(w)) for y in range(hh)),-origin[0],-origin[1]

# ------------------------------------------------------------------ DIEGO
def machete(hand,tip,belly=1):
    """The accepted blade: 14 px of steel from guard to clipped point, one side fuller than the other."""
    (hx,hy),(tx,ty)=hand,tip; L=math.hypot(tx-hx,ty-hy); ux,uy=(tx-hx)/L,(ty-hy)/L; nx,ny=-uy*belly,ux*belly
    q=lambda f,w:(round(hx+ux*L*f+nx*w),round(hy+uy*L*f+ny*w))
    def shape(dr,P):
        dr.polygon([P(*q(*k)) for k in ((0,0),(.8,-.5),(1,-.3),(.88,1.3),(.6,1.6),(0,1.1))],fill=1)
        dr.point([P(*q(-.03,1.6)),P(*q(-.03,-1))],fill=2)
    return text(ink(shape),'wk')
LEAN='''
.....OoooooO..
...OooooooooO.
..OooooooOkooO
.OooooooOkoooO
.OoooooOkbbkO.
OoooOOkkkooO..
OooO..OooO....
OOoO..........
OO............
'''
TWIST='''
..OooooO....
.OooooooO...
OooooooooO..
OoooookoooO.
.OooookoookO
.OookkbbbkO.
.OooOkkoooO.
..OoooOkooO.
..OOoo.kooO.
....OO..OO..
'''
DEEP='''
...LLLLLLLL......
..LLLkkLLLLLLL...
.LLLk....kLLLLL..
LLLk........kLL..
FFk.........kLL..
FF..........FFFF.
F...........FFFF.
'''
LOW_ARM='''
OooO......
OoooO.....
.OoooO....
..OoooOss.
....OOOss.
'''
PUSH_ARM='''
OOooOO.....
OoooooOOss.
.OooooooOss
...OOOO.kk.
'''
RISE_ARM='''
......ss.
....OOss.
...OooO..
.OoooO...
OoooO....
OooO.....
'''
BACK_ARM='''
OooO....
.OooO...
..OooO..
...Oss..
...kss..
'''
# Second swing: rises out of the low finish of the first. Shin height at contact, then up past the shoulder.
low_cut=[
 [(d.L(DEEP),-8,-7),(LEAN,-7,-14),(d.HEAD,1,-21),(LOW_ARM,4,-11),machete((11,-7),(24,-4))],
 [(d.L(d.CUT_LEGS),-7,-8),(d.COAT_RUN,-5,-16),(d.HEAD,0,-23),(LOW_ARM,4,-14),machete((12,-10),(24,-16),-1)],
 [(d.L(W3),-5,-8),(d.COAT_RUN,-6,-17),(d.HEAD,-3,-24),(RISE_ARM,2,-20),machete((9,-20),(12,-33),-1)],
]
# Third swing: a short, driving cut with the whole shoulder behind it. The arm finishes tight to the ribs.
drive_cut=[
 [(d.L(DEEP),-8,-7),(LEAN,-5,-15),(d.HEAD,2,-22),(PUSH_ARM,3,-15),machete((13,-14),(25,-13))],
 [(d.L(DEEP),-8,-7),(TWIST,-5,-16),(d.HEAD,0,-22),(LOW_ARM,2,-13),machete((9,-9),(20,-2))],
 [(d.L(W3),-5,-8),(TWIST,-6,-17),(d.HEAD,-3,-23),(BACK_ARM,0,-14),machete((4,-9),(-9,-6),-1)],
]
for st,poses in (('attack-low',low_cut),('attack-drive',drive_cut)):
    D.add(st,[(q,3) for q in poses],cell=(56,40),anchor=(20,39))

# ------------------------------------------------------------------ ZED
Z_BACK='''
..zzzz.......
.zzzyzzz.....
.zzykzzkz....
.yzykyyyyk...
..zzkzzzzz...
..yzkkyyyyk..
...yzzkzzz...
....yzzkkz...
....yyzzzz...
.....yyyzz...
'''
Z_UP='''
...zzzz.
..zzkzzf
.zzzkkzk
yzzzzzzz
yyzzkkkz
.yyzkkz.
..yzzz..
'''
Z_FLING='''
.........f.f
........zzz.
......zzzk.f
....zzzk....
zzzzzz......
yzzzy.......
.yy.........
'''
Z_TRAIL='''
yyy........
.yyyyy..z..
....yyyzzz.
......yk..z
'''
Z_KICK='''
...zzyyy.....
...zzzyyyy...
..zzk..yyyy..
..zz.....yyy.
..zz......yyy
.zzk.......yy
.zz..........
.zzz.........
'''
Z_FOLD='''
.......zzzz...
....zzzyzzzz..
..zzykzzkzzz..
.zzykyyykyyz..
.zykzzzkzzk...
yzzkyykyyk....
yyzzzkk.......
.yyzzz........
'''
Z_TURN=flip(z.HEAD)
change(Z,'hurt',[
 [(Z_TRAIL,-3,-15),(Z_KICK,-6,-8),(Z_BACK,-9,-18),(Z_UP,-10,-24),(Z_FLING,-3,-20)],
 [(z.L2,-5,-8),(Z_FOLD,-9,-15),(z.BITE,1,-18),(z.ARMS_LIMP,0,-10)],
 z.pose(z.L4,z.ARMS_LIMP,2,-15,hx=3,hy=-21,lx=-5,dy=1)],[6,5,5],cell=(48,40),anchor=(22,39))
Z.add('hurt-b',[
 ([(z.L3,-6,-8),(z.TORSO,-8,-17),(Z_TURN,-6,-24),(flip(z.ARMS_LIMP),-10,-15),(Z_FLING,0,-17)],6),
 ([(z.L4,-5,-8),(z.TORSO,-7,-16),(Z_TURN,-3,-22),(flip(z.ARMS2),-13,-14)],5),
 (z.pose(z.L4,z.ARMS_LIMP,2,-15,hx=3,hy=-21,lx=-5,dy=1),5)],cell=(48,40),anchor=(22,39))

# Struck from behind: thrown forward over his own feet, arms late.
Z.add('hurt-rear',[
 ([(z.L3,-6,-8),(z.TORSO,-2,-17),(z.BITE,6,-22),(flip(Z_TRAIL),-12,-15),(z.ARMS_LIMP,6,-13)],5),
 ([(z.L2,-5,-8),(Z_FOLD,-5,-14),(z.HEAD,5,-16),(z.ARMS_LIMP,4,-9)],7)],cell=(48,40),anchor=(22,39))

# ------------------------------------------------------------------ PHILIPPE
def pipe(hand,angle,ahead=16,behind=2):
    """One rigid length of steel for every new pose: 18 px long, an even two thick, a square socket on the business end.
    Stepped along its longer axis like the hand-drawn swing, so it never thins or bends at an angle."""
    ux,uy=math.cos(math.radians(angle)),-math.sin(math.radians(angle)); hx,hy=hand
    flat=abs(ux)>=abs(uy); steep=min(abs(ux),abs(uy))>.5*max(abs(ux),abs(uy)); px={}
    n=math.ceil((ahead+behind)*max(abs(ux),abs(uy)))
    for i in range(n+1):
        f=-behind+(ahead+behind)*i/n; x,y=round(hx+ux*f),round(hy+uy*f)
        for w in ((-1,0,1,2) if i>=n-1 and not steep else (0,1)):
            px[(x,y+w) if flat else (x+w,y)]=1
        if steep: px[(x+1,y) if flat else (x,y+1)]=1
        if steep and i>=n-1:
            for q in range(9): px[(x-1+q%3,y-1+q//3)]=1
    return '\n'.join(''.join('g' if (x,y) in px else '.' for x in range(-40,40)) for y in range(-55,9)),-40,-55
P_FOLD="""
......rrbrr...
bb..rrrbrrrr..
bbbbbbkbbkbbr.
bbbbrrrbrrrbrr
.bbbrrrbrrrbrr
..bbbbkbbkbb..
...rrrbrrr....
...bbkbkb.....
"""
P_BACK="""
..rrbrr.bb..
.rrrbrrbbbb.
.bbkbbkbbbb.
rrrbrrrbbbbb
rrrbrrrbbbbb
.bbkbbkbbbb.
.rrbrrrbbb..
.rrbrrr.....
.bbkbbk.....
..rbrrr.....
"""
P_UPARMS="""
.......ss
......sss
.....rrs.
....rbr..
...rrr...
..rbr....
.rrr.....
"""
P_DOWNARMS="""
rrr.......
rbrr......
.rrbrr....
...rrbss..
....rrsss.
......ss..
"""
P_LIFTARMS="""
.......ss.
.....rrsss
...rrbrss.
.rrbrr....
rbrr......
rr........
"""
P_OVER="""
...ss.
..sss.
..rrs.
.rbr..
.rrr..
rbr...
"""
STOMP="""
...LLLLLLLLL......
..LLLLkkLLLLLL....
.LLLk.....LLLLL...
LLLk.......kLLLk..
FFk..........LL...
FFF..........FFFF.
"""
HEEL="""
....LLLLLL....
...LLLLkLLL...
..LLLk..LLLL..
..LLk....kLLL.
.LLL.......LLL
.LLk.......kLL
.FF........LLL
..F........FFFF
"""
# Rising backhand: turned away, pack toward the enemy, pipe climbing out of the finish of the first sweep.
P.add('attack-back',[
 ([(p.L(STOMP),-9,-6),(P_BACK,-6,-15),(p.HEAD,-3,-22),(P_DOWNARMS,2,-13),pipe((11,-9),12)],3),
 ([(p.L(HEEL),-8,-8),(P_BACK,-6,-17),(p.HEAD,-4,-24),(P_LIFTARMS,3,-18),pipe((12,-16),76)],3),
 ([pipe((3,-18),128),(p.L(STAND),-5,-8),(p.SHIRT,-7,-17),(p.HEAD,-4,-24),(P_OVER,0,-19)],5)],
 cell=(64,48),anchor=(24,47))
# Overhead: up on the toes at contact, then the whole man follows the steel into the dirt and stays there a beat.
P.add('attack-over',[
 ([(p.L(HEEL),-6,-8),(p.SHIRT,-2,-18),(p.HEAD,1,-25),(P_UPARMS,5,-23),pipe((13,-21),-30,17)],3),
 ([(p.L(STOMP),-9,-6),(P_FOLD,-6,-14),(p.HEAD,2,-20),(P_DOWNARMS,4,-13),pipe((13,-10),-30,15,3)],3),
 ([(p.L(STOMP),-9,-6),(P_FOLD,-6,-13),(p.HEAD,2,-18),(P_DOWNARMS,3,-11),pipe((12,-8),-20,15,3)],8)],
 cell=(64,48),anchor=(24,47))
# Bare hands: the second blow is a low shove off the back foot.
P.add('attack-unarmed-b',[
 ([(p.L(STOMP),-9,-6),(P_FOLD,-6,-14),(p.HEAD,1,-20),('rr........\nrbrrr.....\n.rrrbrrss.\n...rrrrsss\n......kss.',4,-12)],3),
 ([(p.L(stride),-7,-8),(p.SHIRT,-6,-16),(p.HEAD,-2,-23),(p.PUNCH1,1,-14)],3),
 (parts(P,'idle-unarmed'),3)],cell=(48,32))
P_FLAIL="""
.rr.......
rbrr......
.rrbrr..s.
...rrbsss.
.....rrss.
"""
P_KICKED="""
...LLLLLL.....
..LLLkLLLL....
.LLLk..LLLLL..
.LLL.....LLLFF
.LL........FFF
.LLL..........
.FFF..........
.FFFF.........
"""
P_HURT_HEAD="""
bb.bbbb..
bbbbbbbb.
bbbbsbs..
bbssssss.
.bskskss.
.bssssss.
.bbbkkb..
..bbbb...
"""
P_LEANBACK="""
bb.rrbrr....
bbbrrbrrr...
bbbbbkbkbb..
.bbrrrbrrr..
.bbrrrbrrrr.
..bbbbkbkbb.
....rrrbrrr.
....rrrbrrr.
.....bbkbkb.
.....rrbrr..
"""
# Struck: heels skid, the pack swings him round and the pipe is flung out as a counterweight.
def phil_hurt(armed):
    gear=lambda hand,ang:[pipe(hand,ang)] if armed else []
    return [([(p.L(P_KICKED),-7,-8),(P_LEANBACK,-10,-17),(P_HURT_HEAD,-10,-24),(P_FLAIL,-3,-17)]+gear((6,-14),38),5),
            ([(p.L(drop),-6,-8),(p.SHIRT,-7,-16),(p.HURT_HEAD,-6,-23),(P_DOWNARMS,-1,-15)]+gear((8,-12),-30),6),
            ([(p.L(plant),-7,-6),(p.SHIRT,-6,-15),(p.HEAD,-3,-22),(P_DOWNARMS,0,-13)]+gear((9,-9),-18),9)]
for st,armed in (('hurt',True),('hurt-unarmed',False)):
    P.add(st,phil_hurt(armed),cell=(64,48),anchor=(24,47))

# ------------------------------------------------------------------ CLYDE
# Light punches stay small and quick, heavy ones throw all of him. Which is heavier is the core's business.
B_BODYSHOT="""
rrr............
rkrrrr.........
rrrrrkrrrssss..
.krrrrrrrsssss.
...rrkrrrsssss.
.....kkk.ssss..
"""
B_OVERHAND="""
.....rrrr.......
...rrrkrrrr.....
..rrrrrrrkrrs...
.rrkrrk.krrssss.
.rrrrk...ksssss.
rrkrr.....sssssk
rrrrr......sss..
.rrr............
"""
B_REAR="""
.....rrr
...rrrkr
..rrkrr.
.rrrr...
ssrk....
sss.....
sss.....
"""
B_FOLLOW="""
rrrr........
rkrrrr......
.rrrrkrr....
..krrrrrr...
....rrkrrs..
.....krssss.
......sssss.
......kssss.
.......sss..
"""
B_LEAN="""
......rrrdrrrr....
....rrkrdrrrrdkrr.
...rrrrrdrrrrdrrrr
..rkrrrddddddddkrr
..rrrrkddttttddrrr
...rrkkddttttddkr.
....kdddddddddd...
...bbbbbttbbbb....
...dddddddddd.....
"""
B_LUNGE="""
...dddddddddddd...
..dddddkkkddddddd.
.dddddk....kddddd.
dddddk.......dddd.
bbbdk........kddd.
bb...........bbbb.
b............bbbbb
"""
low=lambda arm,x,y,lean,bob,rear:[(squat_,-8,-5),(B_LEAN,-9+lean,-15+bob),(B_REAR,*rear),(b.HEAD,-3+lean,-22+bob),(arm,x,y)]
from choreography import squat as squat_, wideLeg as wide_
B.add('attack-body',[
 (low(B_BODYSHOT,5,-11,1,1,(-13,-12)),3),
 (low(b.HAUL,5,-11,0,1,(-13,-12)),2),
 (boxer(wide_,b.ARM_WALK2,3,-14,0,2),4)],cell=(56,40),anchor=(20,39))
B.add('attack2-over',[
 ([(B_LUNGE,-9,-7),(B_LEAN,-7,-15),(B_REAR,-12,-13),(b.HEAD,-5,-22),(B_OVERHAND,4,-21)],4),
 ([(B_LUNGE,-9,-7),(B_LEAN,-6,-14),(B_REAR,-11,-14),(b.HEAD,0,-19),(B_FOLLOW,5,-13)],3),
 ([(squat_,-8,-5),(B_LEAN,-7,-14),(B_REAR,-12,-12),(b.HEAD,-1,-20),(B_FOLLOW,2,-11)],6)],cell=(56,40),anchor=(20,39))
B_GUT="""
....rrrdrrrrdr....
..rrkrdrrrrdrkrr..
.rrrrrdrrrrdrrrrr.
.rkrrddddddddrkrr.
.rrrkddttttdkrrr..
..rkdddttttdk.....
..dddddddddk......
..bbbbbttbbk......
...ddddddddddd....
....ddddkddddd....
"""
B_OUT="""
.....sss
rr..ssss
rkrrrsss
rrrrrks.
.krrr...
"""
B_CAP="""
..tttttt....
.tttttttttt.
.ttttttttttt
............
..bbssssss..
..bkskkssb..
..bbssssss..
..bbbkkkbbb.
..bbbkkkbbbb
...bbbbbbbb.
....bbbbbb..
"""
# Struck: it goes into the belly and he folds round it. The cap jumps, the boots stay where they are.
change(B,'hurt',[
 [(wide_,-9,-7),(B_GUT,-12,-17),(flip(B_OUT),-14,-18),(B_CAP,-9,-26),(B_OUT,2,-18)],
 [(squat_,-8,-5),(b.BODY,-10,-14),(b.BACKFIST,-9,-11),(b.HURT_HEAD,-3,-21),(b.HAUL,1,-12)],
 boxer(wide_,b.ARM_IDLE,3,-13,-1,2)],[6,6,8],cell=(56,40),anchor=(20,39))

# ------------------------------------------------------------------ CROC
# The bullet always leaves on the same line, so every barrel sits there on the firing tick. The rest of him pays for it.
from choreography import stock,kick
C_LOWHEAD="""
....oooo....
...oOoooo...
...kkkkkk...
OOoooooooOOO
.kggksskks.s
..ggssssss..
..gggsgggg..
"""
C_HIP="""
..ooo...............
.oOoo...............
.oooo....gg.........
b.kooookkg..........
bbbbkssggggssgggggg.
.bbbbkkbbkgssg.....g
......bb..gg........
...........gg.......
"""
C_HIPKICK="""
..ooo...............
.oOoo............ggg
.oooo....gg..ssgg...
b.kooookkg..ssgg....
bbbbkssggggggg......
.bbbbkkbbkgg........
......bb..gg........
...........gg.......
"""
C_JACK="""
....ooOooo...
..oooOooooo..
.oooooOooosoo
.ooOooooookso
oooooOoookkoo
ooOooooookoo.
.ooooobbbbb..
..oOoook.....
"""
BRACED="""
...LLLLLLLL.....
..LLLkkLLLLLL...
.LLLk....kLLLL..
LLLk.......LLLk.
FFk.........LL..
FF..........FFFF
"""
TOE="""
...LLLLLL......
..LLLLkLLLL....
..LLLk..LLLLk..
.LLLk....kLLLFF
.LLL........FFF
.LLL........F..
.FFF...........
.FFFF..........
"""
def crouched(gun,gx,gy,dx,dy,legs=BRACED):
    return [(c.L(legs),-8,-6),(C_JACK,-8+dx,-14+dy),(C_LOWHEAD,-3+dx,-21+dy),(gun,gx,gy)]
def upright(gun,gx,gy,dx,dy,legs,lx=-7,ly=-8):
    return [(c.L(legs),lx,ly),(c.JACKET,-7+dx,-17+dy),(c.HEAD,-4+dx,-24+dy),(gun,gx,gy)]
C.add('attack-brace',[
 (crouched(stock,-5,-15,1,1),2),(crouched(kick,-9,-15,-2,1),2),(crouched(stock,-6,-14,0,1),3)],**wide)
C.add('attack-hip',[
 (upright(C_HIP,-5,-16,1,0,stride),2),(upright(C_HIPKICK,-9,-16,-3,0,TOE),2),(upright(C_HIP,-7,-15,-1,1,stride),3)],**wide)
for st,gun,gx,gy,dx in (('attack-walk-hip',C_HIP,-5,-16,1),('kick-walk-hip',C_HIPKICK,-8,-16,-2)):
    C.add(st,[(upright(gun,gx,gy,dx,i%2,g,x,-len(g.strip().splitlines())),9) for i,(g,x) in enumerate(__import__('choreography').gait)],loop=True,**wide)
C.add('attack-air-hip',[([leg(c,tuck,-6,-3)]+q[1:],n) for q,n in C.states['attack-hip']['frames']],floor=False,**wide)
C_HATLESS="""
...oooo.....
..oOoooo....
..kkkkkk....
OOooooooOOO.
............
..ggggggs...
.ggkskkss...
.ggssssss...
.ggggkksg...
..gggkkg....
...gggg.....
"""
C_CLUTCH="""
.......gg...
.......g....
......gg....
.....gg.....
..oosggs....
.oOooggs....
oooo.gbk....
.oo.bbk.....
....bbb.....
....bb......
"""
# Struck: an old man's jolt. The hat leaves his head, the rifle is hugged to the chest, then he bends over it.
change(C,'hurt',[
 [(c.L(TOE),-7,-8),(c.JACKET,-9,-17),(C_HATLESS,-8,-27),(C_CLUTCH,-2,-20)],
 [(c.L(drop),-6,-8),(C_JACK,-7,-15),(C_LOWHEAD,-1,-20),(C_CLUTCH,2,-15)],
 [(c.L(plant),-7,-6),(c.JACKET,-6,-15),(c.HEAD,-3,-22),(c.HURT_GUN,-6,-14)]],[5,6,9],**wide)

# ------------------------------------------------------------------ DIEGO, struck
D_REEL="""
..OoooO.....
.OoooooOO...
OoooooooooO.
OoooookoooO.
.OoooookoooO
.OookkbbkooO
..OooOkkoooO
..OooO..ooOO
...OO....OoO
..........OO
"""
D_THROWN="""
O......
OoO....
.OooO..
..OooO.
...OooO
"""
# Spun off the line of the blow: hood back, blade thrown high behind him, free hand open in front.
change(D,'hurt',[
 [(d.L(P_KICKED),-7,-8),(D_THROWN,-13,-20),(D_REEL,-9,-17),(d.HURT_HEAD,-9,-24),('OooO...s\n.OoooOss\n..OOooss',-1,-17),machete((-13,-20),(-22,-31),-1)],
 [(d.L(drop),-6,-8),(d.COAT_H,-6,-16),(d.HURT_HEAD,-5,-22),('OooO.\n.OooO\n.ssOO\n.ss..',-3,-13),machete((-5,-10),(-18,-5),-1)],
 parts(D,'hurt',1)],[5,6,9],cell=(56,40),anchor=(28,39))

# ------------------------------------------------------------------ ROTTER: dry bones. Rattles loose, then folds up.
R_SPLAY="""
w.w........
.www.......
..wwwrr....
....Rrrr...
......Rrr..
"""
R_SHAKE="""
......rrrr...
...rrrrrRrr..
..rRrkrrkrrr.
.rrrk.kRrk.r.
.rRkrrRrrk.rr
.rr.RrkRrrr..
..rkrrkrr.R..
.rr.Rrr.Rr...
.R.rr.rRr.r..
r..r.r.rr....
..r....R.r...
"""
change(R,'hurt',[
 [(r.L3,-6,-8),(R_SHAKE,-9,-17),(R_SPLAY,-15,-19),(r.SK_OPEN,-6,-27),(r.ARMS_OPEN,-1,-20)],
 [(r.L3,-6,-8),(R_SHAKE,-7,-16),(flip(r.ARMS_LIMP),-10,-14),(r.SK,-1,-23),(r.ARMS2,2,-13)],
 [(r.CROUCH,-7,-6),(r.TORSO,-10,-13),(r.SK_OPEN,-1,-17),(r.ARMS_LIMP,1,-9)],
 r.pose(r.L4,r.ARMS_LIMP,1,-15,lx=-5,hx=1,dy=2)],[4,3,5,4],cell=(48,40),anchor=(22,39))
R.add('hurt-rear',[(r.pose(r.L3,r.ARMS_LIMP,6,-13,r.SK_OPEN,6,-24,tx=-3,ty=-17),5),([(r.CROUCH,-7,-6),(r.TORSO,-5,-13),(r.SK,6,-16),(r.ARMS_LIMP,5,-8)],7)],cell=(48,40),anchor=(22,39))

# ------------------------------------------------------------------ HUNTER: all spring. The spine whips the wrong way.
H_ARCH="""
.mmmd......
mddddd.....
mdddkddd...
.dddddkdd..
..dddkdddd.
...ddddkdd.
....dddddd.
.....ddddd.
"""
H_THROWN="""
....c.c.
..dckdd.
.ddddkdd
dddddkkd
.dddddd.
..dddd..
"""
H_CLAWS="""
.......c.c
......mcc.
....mmd.c.
..mmdd....
dddd......
ddd.......
"""
H_TUMBLE="""
...dddd..............
..ddkcdd.............
.cdkddddd....c.......
..cddddddd..cmc......
....dddddddmmm.......
.....mddddddd..ddd...
....mddkdddddddddddd.
..mmd..kddddddkkkdddd
.cmc....kddddd....ddc
..c.......kk.......cc
"""
change(H,'hurt',[
 [(h.LEG_B,-7,-8),(H_ARCH,-11,-15),(H_THROWN,-14,-21),(H_CLAWS,-3,-17)],
 h.pose(h.LEG_LOW,h.ARM2,-2,-11,h.HEAD_DIM,-4,-17,tx=-11,lx=-10,dy=3)+[(flip(h.ARM2),-13,-8)],
 parts(H,'recover',1)],[6,5,5],cell=(48,40),anchor=(22,39))
H.add('hurt-air',[([(H_TUMBLE,-11,-15)],16)],floor=False,cell=(48,40),anchor=(22,39))
H.add('hurt-rear',[(h.pose(h.LEG_B,h.ARM_BACK,-9,-15,h.HEAD_DIM,4,-18,tx=-5,lx=-8),5),(h.pose(h.LEG_LOW,h.ARM2,5,-11,h.HEAD_DIM,3,-15,tx=-6,lx=-8,dy=2),7)],cell=(48,40),anchor=(22,39))

# ------------------------------------------------------------------ HEAVY: nothing leaves the ground. The belly takes it, then gives it back.
V_DENT="""
...........ddddd......
..........ddddddd.....
..........dkkdkkdd....
....dddd..ddkdddkd....
..ddddddddddddddddd...
.dddhdddddddkkkkkkd...
dddhddddddddkhkhkhk...
dddddddddddkkkkkkkk...
dddddddkdddkhkhkhkd...
ddddddddkkkdddddddd...
.dddddddddkkkkkkkdd...
.dkddddddddddhkkdd....
..kdddddddhkddkkd.....
..kddddddddkhddk......
..kdddddddhkddkdk.....
..kddddddddkhddkdd....
..kddddddhkddddkkddd..
..kdddddddkkhdddkkdddd
...kddddddddddddddkddd
...kddddddddddkddddddd
....kdddddddddddddddd.
....kkddddddddddddddd.
......kdddddddddddk...
"""
def hulk(torso,legs,dx,dy,ax,ay,rear=(-14,-24),lx=-9,extra=()):
    return [(legs,lx,-9),(v.ARM,rear[0]+dx,rear[1]+dy),(torso,-11+dx,-32+dy)]+[(g,x+dx,y+dy) for g,x,y in extra]+[(v.ARM,ax+dx,ay+dy)]
change(V,'hurt',[
 hulk(V_DENT,v.L1,-4,1,8,-23,(-13,-26)),
 hulk(v.TORSO,v.L1,1,4,2,-20,(-14,-22),extra=[(v.MOUTH,-1,-28)]),
 hulk(v.TORSO,v.L3,0,2,1,-22)],[5,6,5],cell=(64,48),anchor=(26,47))
# Second reaction: a shoulder gives instead of the gut.
V.add('hurt-b',[
 (hulk(v.TORSO,v.L3,-3,3,-4,-25,(-14,-23),extra=[(v.MOUTH,-1,-28)]),5),
 (hulk(V_DENT,v.L3,-2,5,6,-20,(-13,-24)),6),
 (hulk(v.TORSO,v.L3,0,2,1,-22),5)],cell=(64,48),anchor=(26,47))
V.add('hurt-rear',[(hulk(v.TORSO,v.L1,4,3,5,-19,(-15,-23),extra=[(v.MOUTH,-1,-28)]),6),(hulk(v.TORSO,v.L3,1,2,2,-21),6)],cell=(64,48),anchor=(26,47))
# Blocked: the crossed arms are driven into the chest and he skids a heel, still covered.
V.add('guard-hit',[(v.pose(v.L1,v.BRACE,-2,-22,dx=-3,dy=4,extra=[(v.BRACE2,-5,-27)]),4),(v.pose(v.L3,v.BRACE,0,-22,dx=-1,dy=3,extra=[(v.BRACE2,-3,-27)]),4)],cell=(64,48),anchor=(26,47))
V.add('guard-rear',[(v.pose(v.L1,v.BRACE,3,-20,dx=4,dy=4,extra=[(v.BRACE2,-1,-26)]),8)],cell=(64,48),anchor=(26,47))

# ------------------------------------------------------------------ SHRIEKER: all torso. Mouth shut, so it can never be mistaken for the scream.
S_WINCE="""
..pppp..
.pppppp.
ppkkpkkp
pppppppp
.pppkkkp
..pkpkp.
..ppppp.
"""
S_CAVE="""
.....pppp..
...ppprppp.
..pprppkpp.
.ppprpkk...
.pkppk.....
pkpprk.....
.ppkrrk....
.rrrrrrr...
.rrkrrrrr..
..rrrkrrr..
"""
S_WRAP="""
.....pp...
...pppp...
.pppkppp..
ppkkkkppp.
pppppppppk
.kkkpppkk.
"""
S_TWIST="""
...pppp....
..pprppp...
.ppkprpkp..
.pkpprkpp..
..ppkrrkp..
...pkrkp...
...rrrrr...
..rrrkrrr..
..rkrrrrr..
"""
change(S,'hurt',[
 [(s.L1,-6,-7),(S_CAVE,-10,-17),(S_WINCE,0,-22),(S_WRAP,-6,-13)],
 [(s.L3,-6,-7),(S_CAVE,-9,-14),(S_WINCE,1,-18),(S_WRAP,-5,-11)],
 [(s.L2,-5,-7),(S_TWIST,-6,-16),(S_WINCE,-3,-22),(s.CLUTCH,-2,-14)]],[5,5,6],cell=(48,40),anchor=(22,39))
S.add('hurt-rear',[([(s.L3,-6,-7),(s.TORSO,-3,-16),(S_WINCE,2,-22),(s.ARM_BACK,-6,-16),(flip(s.ARM_BACK),4,-16)],6),([(s.L3,-6,-7),(S_TWIST,-4,-14),(S_WINCE,1,-20),(s.CLUTCH,0,-12)],6)],cell=(48,40),anchor=(22,39))

# ------------------------------------------------------------------ SCALIE: you hear the plates before you see him move.
from choreography import plate
ridge="""
.aa.
aBBk
aBBk
kBk.
"""
box=dict(cell=(80,56),anchor=(34,55))
# Armoured: a wave runs up the scales from the blow. The body barely shifts.
A.add('hurt-plate',[
 (a.pose2(dx=-1,ay=-19)+[(plate,-3,-26),(ridge,1,-31)],4),
 (a.pose2(dx=-2,ay=-20,dy=1)+[(plate,-11,-29),(ridge,-6,-33),(ridge,-15,-26)],4),
 (a.pose2(dx=-1,ay=-19)+[(ridge,-19,-28),(ridge,-14,-31)],4)],**box)
# Flesh: knocked off his stance, scales standing up all along the back.
change(A,'hurt',[
 a.pose2(a.STEP1,-16,dx=-2,arm=a.ARM,ax=-7,ay=-24,dy=1,b=(4,-14))+[(ridge,-19,-28),(ridge,-14,-32),(ridge,-8,-34),(ridge,-2,-34)],
 a.pose2(a.STEP1,-16,dx=-2,dy=4,ax=1,ay=-23,b=None)+[(ridge,-20,-24),(ridge,-14,-28)],
 a.pose2(dx=-1,dy=2,ax=-3,ay=-21)],[5,6,5],**box)
A.add('hurt-rear',[(a.pose2(a.STEP1,-14,dx=5,dy=3,ax=3,ay=-22,b=None)+[(ridge,-15,-27),(ridge,-9,-31)],6),(a.pose2(dx=2,dy=2,ax=-1,ay=-21),6)],**box)
# Bare hide but covered: the forearm comes across and the blow slides off it.
A.add('block',[(a.pose2(dx=-2,dy=2,arm=a.ARM,ax=5,ay=-27,b=None)+[(plate,4,-22)],4),(a.pose2(dx=-1,dy=1,arm=a.ARM,ax=4,ay=-26,b=None),4)],**box)
A.add('hunch-hit',[(a.H+[(plate,-15,-22),(plate,-6,-24),(plate,3,-22)],3),(a.H+[(plate,-11,-21),(plate,-1,-22)],3)],**box)

# ------------------------------------------------------------------ IMPACT MARKS
# A few pixels at the point of contact, pointing the way the blow travels (drawn pushing right).
def burst(name,*frames):
    fx.fx.add(name,[([(g,-ax,-ay)],t) for g,t,ax,ay in frames],floor=False,cell=(24,24),anchor=(12,12))
down1="""
s.......
.sW.....
..WWs...
...sWW..
.....Wsy
.......y
"""
down2="""
y........
.........
...y.....
.....s..y
.......y.
.....y...
........r
"""
rows=lambda g:[q for q in g.strip('\n').split('\n')]
up=lambda g:'\n'.join(reversed(rows(g)))
burst('cut-down',(down1,3,3,3),(down2,4,3,3))
burst('cut-up',(up(down1),3,3,3),(up(down2),4,3,3))
burst('cut-flat',("""
......y..
ssWWWWWsy
......y..
""",3,3,1),("""
........y
y..s.....
......s.y
.....y...
........r
""",4,3,2))
# Pipe: blunt and heavy, a crushed star. Fists: a tight knuckle pop, twice the size for the heavy hand. Bullet: a thin puncture.
burst('thud',("""
.s...s..
..sWs...
ssWWWsy.
..sWs...
.s...s..
""",3,3,2),("""
y.....s...
...ss...y.
........s.
...ss...y.
y.....s...
""",4,3,2),("""
.........r
r.........
..........
r........r
""",3,3,2))
burst('punch',("""
.s.s.
.WWWs
sWWs.
.WWWs
.s.s.
""",3,2,2),("""
s....y
...s..
......
...s..
s....y
""",3,2,2))
burst('haymaker',("""
s...s....
.s.ss.s..
..sWWss..
ssWWWWssy
..sWWss..
.s.ss.s..
s...s....
""",4,3,3),("""
y....s....
.....y...y
s.........
.......s.y
s.........
.....y...y
y....s....
""",4,3,3),("""
r.......r.
..........
.........r
..........
r.......r.
""",3,3,2))
burst('puncture',("""
.s...
sWWsy
.s...
""",2,2,1),("""
.....y.
s...s..
......y
.....r.
""",4,1,2))
# Steel on a guard throws light back at the striker. Scales chip; when the last plate goes, it goes everywhere.
burst('clank',("""
....g
.gWW.
gWWWg
.gWW.
....g
""",3,2,2),("""
g....W.
...g...
.......
...g...
g....W.
""",4,1,2))
burst('shards',("""
...g....
.gWWk.g.
gWWWgk..
.gWWgkg.
...kk...
""",4,3,2),("""
..gg.....gk
..gWk......
g......gWk.
.....k.ggk.
..gk.......
.......g...
""",6,4,3),("""
g........g..
.........gk.
...gk.......
...........g
............
g.....gk....
""",8,4,3))
burst('sting',("""
.r.r.
rysr.
.ssyr
rysr.
.r.r.
""",3,2,2),("""
r....r.
...y...
......r
...y...
r....r.
""",4,2,2))
