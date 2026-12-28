"""Native grid overlays. Coordinates are offsets from the sole, right-facing."""
from pix import flip
from legs import *
import diego as d, croc as c, phil as p, clyde as b
D,C,P,B=d.diego,c.croc,p.phil,b.clyde
wide=dict(cell=(48,32))
def change(a,st,poses,times=None,**options):
    old=a.states[st]
    if times is None: times=[t for _,t in old['frames']]
    assert len(poses)==len(times)
    old.update(frames=list(zip(poses,times)),**options)
def parts(a,state,n=0):
    return a.states[state]['frames'][n][0]
def offset(part,dx,dy):
    t,x,y=part
    return t,x+dx,y+dy

# Flat contact, toe pushing back, knee passing under the hip and floating stride.
stride="""
....LLLLLLL....
...LLLkLLLLL...
..LLLk..kLLL...
.LLL......LLL..
.LL.......kLL..
FF.........LL..
FF.........FFFF
F..........FFFF
"""
passage="""
..LLLLLL...
..LLkLLL...
.LLLk.LL...
FLL...LL...
FF....LL...
.F...kLL...
.....FFF...
.....FFFF..
"""
drive="""
....LLLLLL....
...LLLkLLLL...
..LLL...kLLL..
.LLL......LLL.
FLL........LL.
FF........kLL.
.F........FFF.
..........FFFF
"""
lift="""
...LLLLLLL...
...LLkLLLLL..
..LLL...LLL..
..LL....FF...
..LL....FFF..
..LL.........
.FFF.........
.FFFF........
"""
tuck="""
...LLLLLL....
..LLkkLLLLL..
.LLL..kkLLL..
LLL.....LL...
FF.....FFF...
FF.....FFFF..
"""
drop="""
...LLLLLLL...
..LLkkLLLL...
.LLL....LL...
FLL.....LL...
FF......LL...
.F......LL...
........FFF..
........FFFF.
"""
plant="""
...LLLLLLLL...
..LLLkkLLLLL..
.LLL.....LLL..
.LL......kLL..
FFF.......FFF.
FFFF......FFFF
"""
def leg(actor,grid,x,dy=0):
    return (actor.L(grid),x,dy-len(grid.strip().splitlines()))
gait=[(stride,-7),(passage,-5),(drive,-7),(lift,-5)]
# A curved, clipped point, broad belly and a black finger guard. No change to Dot's three attack poses.
steel="""
..........w
.........ww
.......www.
......wwww.
.....wwww..
....wwww...
...wwww....
k.wwww.....
.kwww......
..kw.......
"""
ready="""
OooO....
.OooO...
..OooO..
...Ooss.
....ss..
"""
def medic(legs,x,bob=0,lean=0,hand=0,dy=0,run=False):
    parts=[leg(d,legs,x,dy),(d.COAT_RUN if run else d.COAT,-6+lean,-17+bob),(d.HEAD,-4+lean,-24+bob)]
    return parts+[(ready,lean,-15+bob+hand),(steel,4+lean,-19+bob+hand)]
# Low reverse guard. Carry the flat across the coat, away from the bite tell.
resting=""".............k
..........wwk.k
......wwwwww.k
..wwwwwwwwww
wwwwwwwww
.wwww"""
change(D,'idle',[medic(STAND,-5,i)[:-1]+[(resting,-8,-12+i)] for i in range(2)],**wide)
# Match the accepted idle's low reverse carry throughout the gait;
# blade follows the hand bob, with the original feet, torso and off-hand intact.
change(D,'walk',[medic(g,x,i%2,1,[-1,0,1,0][i],run=True)[:-1]+[(resting,-8,-12+i%2+[-1,0,1,0][i]),(('OooO\nOooO\nOooO\n.Oss' if i==0 else 'OooO\n.OooO\n..Oss'),-8 if i==0 else -6,-15+i%2)] for i,(g,x) in enumerate(gait)],**wide)
change(D,'jump',[medic(JUMP,-6,0,1,-2,run=True),medic(tuck,-6,0,1,-1,-3,True),medic(drop,-6,0,0,2,0,True)],[1]*3,**wide)
D.add('land',[(medic(plant,-7,3,2,0),4)],**wide)
satchel='''kwwwwwk
wwOOOww
wOOOOOw
wwOOOww
kwwwwwk'''
kneel=[leg(d,KNEEL,-5),(d.COAT,-6,-14),(satchel,4,-6)]
change(D,'special',[kneel+[(d.HEAD,-4,-21),(d.ARMS_KNEEL,0,-12)],kneel+[(d.HEAD,-2,-20),('OooO\n.OooO\n..OooO\n...Ooss\n....ss',0,-10)],kneel+[(d.HEAD,-3,-21),(d.ARMS_KNEEL,0,-14)]])
# Sling when climbing, keep visible through hit reaction.
for pose,_ in D.states['climb']['frames']:pose.append(('.......w\n......ww\n.....ww\n....ww\n...ww\n..ww\n.ww\nww',-5,-17))
reel=[leg(d,drop,-6),(d.COAT_H,-7,-17),(d.HURT_HEAD,-7,-24),('...OooO\n..OooO\n.OooO\n.ssO\nss',-7,-15),(flip(steel),-15,-20)]
lowguard=[leg(d,plant,-7),(d.COAT,-6,-15),(d.HEAD,-5,-22),(ready,0,-14),('kww\n.kwww\n...wwww\n.....wwww\n.......www\n.........ww',4,-10)]
change(D,'hurt',[reel,lowguard],[8,12],**wide)

# Croc's cheek sits on the stock. The barrel points down while the mag is out.
stock="""
...ooo...............
b..oOoo...gg.........
bbkkoooo..g.........g
bbbbbssgggggssggggggg
.bbkkkbbkggbss.......
......bb.gg..........
..........gg.........
"""
kick="""
...ooo...............
b..oOoo...gg.......gg
bbkkoooo..g..ssgggggg
bbbbbssggggggss......
.bbkkkbbkgg..........
......bb.gg..........
..........gg.........
"""
openGun="""
...ooo.............
b..oOoo............
bbkkoooo.gg........
bbbbbssgggg........
.bbkkkbbkgbgg......
......bb..ooggg....
......ooO...kggg...
......ss.......gg..
......ss........ggg
.....gg..........gg
.....gg............
"""
loadGun="""
...ooo..............
b..oOoo...gg........
bbkkoooo..g.........
bbbbbssggggggggggg..
.bbkkkbbkgbook..kggg
......bb..oook......
.........ggss.......
.........ggss.......
..........gg........
"""
rack="""
...ooo...ss....ggggg
b..oOoo..ssgggg.....
bbkkooooggggooo.....
bbbbbssgggkkoO......
.bbkkkbbkgg.........
......bb.gg.........
..........gg........
"""
def rifle(foot,stage,moving=False):
    gun,gx,gy,dx,bob=[(stock,-6,-15,1,1),(kick,-8,-16,-1,1),(stock,-6,-16,1,1),(openGun,-7,-15,1,2),(loadGun,-6,-15,2,2),(rack,-6,-16,0,1)][stage]
    if moving:dx+=1
    return [foot,(c.JACKET,-7+dx,-17+bob),(c.HEAD,-4+dx,-24+bob),(gun,gx,gy)]
stand=leg(c,stride,-7)
change(C,'attack',[rifle(stand,j) for j in [0,1,2]],[2,2,3],loop=False)
C.add('aim',[(rifle(stand,2),1)],**wide)
# Lower body phase and shot age are independent. Each strip spans one entire stride.
for st,j in [('attack-walk',0),('kick-walk',1),('aim-walk',2),('reload-walk',3),('load-walk',4),('rack-walk',5)]:
    C.add(st,[(rifle(leg(c,g,x),j,True),9) for g,x in gait],loop=True,**wide)
change(C,'reload',[rifle(stand,j) for j in (3,4,5)])
change(C,'walk',[[leg(c,g,x)]+c.pose(g,c.GUN_HIP,bob=i%2)[1:] for i,(g,x) in enumerate(gait)])
change(C,'special',[parts(C,'special',0),parts(C,'special',1),rifle(stand,2)],[10,12,8])
C.add('volley',[(rifle(stand,1),4)],**wide)
for pose,_ in C.states['climb']['frames']:pose.append(('.........gg\n........gg\n......ggg\n....gggg\n..ggggg\n.bbbgg\nbbb\nbb',-6,-19))
for a in (C,P):
    jump=parts(a,'jump')[1:]
    change(a,'jump',[parts(a,'jump'),[leg(c if a==C else p,tuck,-6,-3)]+[offset(q,0,-1) for q in jump],[leg(c if a==C else p,drop,-6)]+jump],[1]*3)
    a.add('land',[([leg(c if a==C else p,plant,-7)]+[offset(q,1,2) for q in parts(a,'idle')[1:]],4)])
for a in (C,P,D):a.states['jump']['floor']=False

# Philippe. A 17-pixel pipe with a socket at the business end.
swing="""
rrr.....................gg
rbrrrrrrssgggggggggggggggg
.rrrbrrrssgggggggggggggggg
...kkk..kk..............gg
"""
sweep="""
rrr
rbrrrr
.rrrbrrssggg
...kkrrssgggggg
............gggggg
...............gggggg
..................gggggg
.....................ggg
......................gg
"""
check="""
rr
rbrr
.rrrss
..krssgg
......gggg
........gggg
..........gggg
............gggg
..............gggg
................gggg
..................gg
"""
release="""
rrr......s.s
rbrrrrrrsss
.rrrbrrrssss
....kkk...s
"""
straight="""
rrr......sss
rbrrrrrrssss
.rrrbrrrssss
....kkk..ss
"""
def plaid(arm,ax,ay,bob=0,dx=0,foot=stride):
    return [leg(p,foot,-7),(p.SHIRT,-7+dx,-17+bob),(p.HEAD,-4+dx,-24+bob),(arm,ax,ay)]
change(P,'attack',[plaid(swing,3,-15,1,2),plaid(sweep,3,-14,2,3),plaid(check,1,-13,2,1)],[3,3,3])
change(P,'attack-unarmed',[plaid(straight,2,-16,1,2),plaid(p.PUNCH1,1,-16,2,1),parts(P,'idle-unarmed')],[3,3,3])
change(P,'special',[plaid(release,1,-14,1,2),plaid('rrr\nrbr\n.rrr\n..rrr\n...rss\n....ss',2,-13,3,3,plant),plaid(p.FIST_IDLE,1,-14,1,0),parts(P,'idle-unarmed',1)],[4,5,5,16])
scoop='''rr
rbr
.rrr
..rrr
...rr
...ss
gggssgggggggggggg
ggggggggggggggggg'''
P.add('retrieve',[(plaid(scoop,0,-9,4,3,plant),4),(plaid(check,1,-13,2,1),4)],**wide)
P.add('land-unarmed',[([leg(p,plant,-7)]+[offset(q,1,2) for q in parts(P,'idle-unarmed')[1:]],4)])
carry="""gg
ggg
..ggg
....ggg
......ggg
........ggg
..........ggg
............ggg
..............gg"""
def port(g,x,bob,tilt):
    return [leg(p,g,x),(carry,-11,-22+bob+tilt),(p.SHIRT,-7,-17+bob),(p.HEAD,-4,-24+bob),('rr..gg\nrbrggg\n.rrss\n..kss',0,-16+bob+tilt)]
change(P,'idle',[port(STAND,-5,i,0) for i in (0,1)])
change(P,'walk',[port(g,x,i%2,[0,0,1,-1][i]) for i,(g,x) in enumerate(gait)])
change(P,'walk-unarmed',[[leg(p,g,x)]+parts(P,'walk-unarmed',i)[1:] for i,(g,x) in enumerate(gait)])
P.add('climb-unarmed',P.states['climb']['frames'].copy(),loop=True)
for i,(pose,t) in enumerate(P.states['climb']['frames']):
    P.states['climb']['frames'][i]=(pose+[('........gg\n.......gg\n......gg\n.....gg\n....gg\n...gg\n..gg\n.gg\ngg\ng',-5,-18)],t)
for armed in (True,False):
    st='jump' if armed else 'jump-unarmed'
    poses=[port(g,x,0,j-1) if armed else [leg(p,g,x),(p.SHIRT,-7,-17),(p.HEAD,-4,-24),(p.FIST_IDLE,1,-16)] for j,(g,x) in enumerate([(JUMP,-6),(tuck,-6),(drop,-6)])]
    poses[1][0]=offset(poses[1][0],0,-3)
    change(P,st,poses,[1]*3,floor=False)
change(P,'land',[[leg(p,plant,-7)]+[offset(q,1,2) for q in parts(P,'idle')[1:]]])
change(P,'hurt',[plaid(check,-1,-15,0,-2)],**wide)

# Clyde drops his right shoulder on the second punch and drives UP from the boots.
jab="""
...........ssss
rrrrrrrrrrsssss
rrkrrrrkrrsssss
.rrrrrrrrrksss.
....kkk........
"""
cross="""
............ssss
...........ssssss
.........rrssssss
.......rrrksssss
...rrrrrrrkkss.
.rrrrrrrrk.....
rrrrkrrrk......
rrrrrrkk.......
.krrrk.........
"""
guard="""
.......sss
...ssssssss
..sssssksss
..ssssskrrr
...rrrkrrrr
..rrrrkrrrk
.rrrrkrrrk.
rrrrrrrrk..
krrrrrrk...
.kkkkkk....
"""
hook="""
..........sssss.s
rrrrrrrrrsss..ss.
rrkrrrrrkssss....
.rrrrrrrrrssss...
....kkkkkk...ss..
"""
wideLeg="""
....dddddddddd...
...ddddkkdddddd..
..ddddk...kdddd..
.dddd......kddd..
kddd.......kddd..
bbbb.......bbbb..
bb.........bbbbbb
"""
squat="""
..dddddddddddd..
.dddddkkkdddddd.
ddddk.....kdddd.
bbbb.......bbbb.
bbbbb......bbbbb
"""
def boxer(legs,arm,x,y,lean,bob,rear=(-8,-14),lx=-8):
    a=[(legs,lx,-len(legs.strip().splitlines()))]
    if rear:a.append((b.BACKFIST,*rear))
    return a+[(b.BODY,-10+lean,-17+bob),(b.HEAD,-5+lean,-24+bob),(arm,x,y)]
change(B,'attack',[boxer(wideLeg,jab,3,-16,2,1),boxer(wideLeg,b.HAUL,3,-16,1,1),b.pose(b.LG_STAND,b.ARM_WALK2,ay=-16)],[3,2,4])
change(B,'attack2',[boxer(squat,cross,2,-19,3,3,(-7,-12)),boxer(wideLeg,cross,0,-22,2,0,(-8,-13)),boxer(wideLeg,b.HAUL,0,-17,-1,2)],[4,2,3])
change(B,'guard',[boxer(squat,guard,-1,-20,0,3,None),boxer(squat,guard,-2,-19,-1,4,None)],[1,1])
change(B,'special',[boxer(wideLeg,hook,2,-15,2,2),boxer(squat,b.HAUL,0,-15,-2,3),boxer(wideLeg,b.HAUL,-3,-18,-3,1,(-10,-15))],[4,4,4])
change(B,'walk',[boxer(b.LG1,b.ARM_IDLE,4,-16,1,0,(-8,-12)),boxer(b.LG2,b.ARM_WALK2,3,-13,0,2,(-8,-14),-7),boxer(b.LG3,b.ARM_WALK2,1,-13,-1,1,(-10,-15),-7),boxer(b.LG4,b.HAUL,1,-15,0,2,(-9,-12),-7)])
knee="""..ddddddddd...
.ddddkkdddddd.
dddd....kdddd.
bbbb....bbbb..
bbb.....bbbbb."""
peak=boxer(knee,b.ARM_WALK2,4,-19,1,0,(-10,-17))
peak[0]=offset(peak[0],0,-3)
change(B,'jump',[parts(B,'jump'),peak,boxer(wideLeg,b.ARM_IDLE,4,-13,1,1)],[1]*3,floor=False)
B.add('land',[(boxer(squat,b.ARM_IDLE,3,-12,1,4,(-9,-11)),5)])
# Keep the distinctive original downed silhouettes, add a buckle before the fall.
for a in (D,C,P,B):
    poses=[parts(a,'hurt'),parts(a,'land'),parts(a,'death',1),parts(a,'death',2)]
    change(a,'death',poses,[8,5,14,33],**wide)
P.add('death-unarmed',[(parts(P,'hurt-unarmed'),8),(parts(P,'land-unarmed'),5)]+P.states['death']['frames'][2:],**wide)

import zed as z, rotter as r, hunter as h, heavy as v, shriek as s, scalie as a, fx
Z,R,H,V,S,A=z.zed,r.rotter,h.hunter,v.heavy,s.shriek,a.scalie
# Unequal gait; the skull leads and the rear foot snags. Same standing rag colours.
change(R,'walk',[r.pose(r.L1,dx=1),r.pose(r.L2,r.ARMS2,lx=-5,dy=2),r.pose(r.L3,r.ARMS,ay=-18,dx=-1),r.pose(r.L4,r.ARMS2,lx=-5,hy=-23,dy=1,dx=1)],[19,8,18,11])
change(R,'attack',[r.low(hx=9,hy=-13,ax=11),r.low(r.SK,7,-11,ax=10),r.low(r.SK,6,-12,ax=9,dx=-1)],[4,6,6])
grip='''......w.w
.....wwww
rr..www.w
rrrwww
.Rrr'''
change(R,'latch',[[ (r.LOW,-14,-7),(r.SK,7+j,-12+j),(grip,10+j,-6)] for j in (1,0)],[6,6])
change(R,'recover',[r.pose(r.CROUCH,r.ARMS_LIMP,2,-15,dy=5),r.pose(r.L4,r.ARMS_LIMP,2,-15,lx=-5,dy=2)],[8,22])
change(R,'death',[parts(R,'death'),r.pose(r.CROUCH,r.ARMS_LIMP,1,-15,r.SK_OPEN,1,-24,dy=5),parts(R,'death',1),parts(R,'death',2)],[5,5,10,24])
R.add('crumple',[(r.low(r.SK,5,-10,ax=8),6),(parts(R,'death',2),38)],**r.W)

# Zed. Pale stitched fingers and eye, one arm high, the other hooking in.
Z.colors.update(f=(1,'3A'))
eye=z.HEAD.replace('zzkz','zzkf',1)
change(Z,'walk',[z.pose(z.L1,head=eye,ay=-18),z.pose(z.L2,z.ARMS2,ay=-15,lx=-5,dy=1,head=eye),z.pose(z.L3,head=eye,ax=2,ay=-15,hy=-23),z.pose(z.L4,z.ARMS2,lx=-5,ay=-18,hx=1,head=eye)])
far='''.......f..f
.......zzzz
.......yzz
......yzz
.....yzz
....yzz
...yzz
..yzz
.yzz
yzz
zz'''
change(Z,'wind',[[ (far,1,-25-j) ]+[part for idx,part in enumerate(z.raised(-1-j//3,j)) if idx!=2]+[(z.ARMS_HIGH.replace('z','f',3),-5,-28-j)] for j in (0,3)])
snatch="""zzz............f.f
yzzzzz........zzzz
.yzzzzzzzzzzzzzzf.
...yyyyyyyyyzz..f
............z..f"""
change(Z,'attack',[z.pose(z.L1,snatch,1,-15,z.BITE,6,-21,dx=2)+[('zzzzzz\nyyyzz',5,-16)],z.pose(z.L1,z.ARMS_BITE,2,-16,z.BITE,4,-22,dx=2),z.pose(z.L1,z.ARMS_LIMP,3,-15,z.HEAD,4,-21,dx=1)],[4,5,7])
change(Z,'recover',[z.pose(z.L4,z.ARMS_LIMP,1,-16,dy=3,lx=-5),parts(Z,'recover')],[7,13],loop=False)

# Hunter. Two silhouettes in the ballistic arc, wrists down through the landing.
H.colors.update(m=(1,'1C'))
claws="""mmm
.mmmmm.....mmmmc..c
..kddmmmmmmdmmmmccc
....kdddddddddddcc.
.......kkkkk....c.c
..................c"""
flight="""..............mmmm
............mmddddm
...mmm.....mmdkcckc
.mmmddmmmmmmddddddd...c..c
mmddkmmddkdddkckckmmmmmmcc
cc..mmdddkddddddddddddddcc
...mddkdddkddddkmmmm..c..c
..mdd...kkddddddk..mc
.mdd...........mdc.c
cc..............c"""
dive="""......mmmmm
m....mmdddm.mm
mm.mmmddddmmddmmmm
.mdmmddkdddmmmddddm
..mdddkkddddddkcckc
.mmddk.dddddmdddddd
mmd....kdddmdkckck
cc....mddd..mmdd....c.c
.....mdd.....mmmmmmmmccc
....ccc........ddddddcc
....................c.c"""
change(H,'walk',[h.pose(h.LEG_A,lx=-8,ax=3),h.pose(h.LEG_C,h.ARM2,lx=-8,dy=2),h.pose(h.LEG_B,h.ARM_BACK,-10,-12,lx=-8,dx=1),h.pose(h.LEG_C,h.ARM2,1,-14,lx=-8,dy=1,dx=-1)])
change(H,'wind',[parts(H,'wind'),h.pose(h.LEG_LOW,h.ARM_BACK,-11,-13,dy=5,dx=-1),h.pose(h.LEG_LOW,h.ARM_BACK,-12,-14,dy=7,dx=-2)+[('mm\nmmd\n.mmmcc',2,-4)]],[10,14,12])
change(H,'attack',[h.pose(h.LEG_A,claws,1,-14,dx=2),h.pose(h.LEG_A,h.SWIPE2,3,-12,dy=2),h.pose(h.LEG_LOW,h.ARM2,2,-12,dy=4)],[5,5,6])
change(H,'pounce',[[(h.POUNCE,-10,-15)],[(flight,-10,-15)],[(dive,-10,-13)]],[6,16,17])
change(H,'evade',[[ (h.HOP,-9,-14) ],h.pose(h.LEG_LOW,h.ARM_BACK,-11,-12,dy=5),parts(H,'recover')],[7,7,10])
change(H,'recover',[h.pose(h.LEG_LOW,h.ARM2,2,-14,h.HEAD_DIM,0,-20,dy=7),parts(H,'recover',1),h.pose(h.LEG_A,h.ARM2,3,-12,h.HEAD_DIM,0,-20,dy=2)],[7,11,12],loop=False)

# Heavy. Lock elbows over the bib, then throw shoulder and fist downhill.
maul="""..dddddd
.ddddddddd
dddddddddddd
kddddddddddddd.hh
.kkkdddddddddddkkh
....kkdddddddddddh
......kkdddddddkkh
........kkdddddddh
...........kkh.hh"""
change(V,'walk',[v.pose(v.L1,ax=3,ay=-24,dx=1),v.pose(v.L2,ax=1,dy=2),v.pose(v.L3,ax=-3,ay=-21,dx=-1),v.pose(v.L2,ax=-1,ay=-24,dy=1)])
change(V,'wind',[v.pose(v.L3,v.BRACE,1,-24,dy=2),parts(V,'wind'),v.pose(v.L3,v.ARM_UP,-3,-35,dx=-2,extra=[(v.MOUTH,-1,-28)])],[10,17,21])
change(V,'guard',[v.pose(v.L3,v.BRACE,1,-22,dy=2,extra=[(v.BRACE2,-2,-27)]),v.pose(v.L3,v.BRACE,1,-22,dy=3,extra=[(v.BRACE2,-2,-26)])])
change(V,'attack',[v.pose(v.L1,maul,3,-23,dx=3,dy=2,extra=[(v.MOUTH,-1,-28)]),v.pose(v.L1,v.ARM_FWD,4,-19,dx=2,dy=3),v.pose(v.L1,v.ARM,3,-21,dx=2,dy=3)],[6,5,5])
change(V,'recover',[v.pose(v.L1,v.ARM,2,-21,dy=4),parts(V,'recover')],[8,16],loop=False)

# Shrieker. Contract, inhale, throat opens, fingers rake and drop.
rake="""pp
ppppp...........p.p
.kpppppp.....ppppppp
....kppppppppppppp.p
.......kkkkk...p.p
...............p"""
change(S,'walk',[s.pose(s.L1,ay=-16),s.pose(s.L2,lx=-5,dy=1),s.pose(s.L3,s.ARM_BACK,-9,-15,hx=-4),s.pose(s.L2,lx=-5,dy=2)])
change(S,'wind',[s.pose(s.L2,s.CLUTCH,-1,-15,s.INHALE,-3,-23,lx=-5,dy=2),parts(S,'wind'),parts(S,'wind',1)],[8,13,19])
change(S,'attack',[s.pose(s.L1,s.ARMS_WIDE,1,-15,s.SCREAM,2,-23,s.TORSO_BIG,dx=1),s.pose(s.L1,s.ARMS_WIDE,0,-13,s.SCREAM,0,-24),s.pose(s.L1,s.CLUTCH,-1,-14,s.SCREAM,-2,-23)],[6,6,4])
change(S,'swipe',[s.pose(s.L1,rake,0,-17,hx=0,dx=3,dy=1),s.pose(s.L1,s.SW,2,-12,dx=2,dy=1),s.pose(s.L1,s.ARM_BACK,-8,-14,dy=2)],[5,6,5],cell=(48,32))
change(S,'recover',[s.pose(s.L3,s.CLUTCH,-1,-15,dy=3,dx=-2),s.pose(s.L2,s.ARM_BACK,-9,-14,lx=-5,dx=-1,dy=1),parts(S,'idle',1)],[8,8,8],loop=False)
change(fx.fx,'ring',[[(fx.ring(radius,j,'s'),-radius,-radius)] for radius,j in [(6,0),(12,1),(17,2),(21,0)]])

# Dull armor. Curl plates forward in rows instead of sparkling during the hunch.
plate="""..aa..aa
.aBBkaBBk
aBBBkBBBk
kBBkkBBk
.kk..kk"""
change(A,'walk',[a.pose2(a.STEP1,-16,ax=-2,dx=1),a.pose2(a.STEP2,-14,dy=2,ay=-21),a.pose2(a.LEGS,ax=-7,dx=-1),a.pose2(a.STEP2,-14,dy=1,ax=-5,ay=-21)])
change(A,'wind',[a.pose2(arm=a.RAISE,ax=-7,ay=-30,dx=-1,dy=2),parts(A,'wind',1),a.pose2(arm=a.RAISE,ax=-14,ay=-36,dx=-3,dy=1, b=(3,-15))],[9,10,11])
change(A,'attack',[a.pose2(a.STEP1,-15,a.PUNCH,3,-20,dy=1,dx=3,b=None),a.pose2(a.STEP1,-15,a.PUNCH,1,-18,dy=2,dx=3,b=None),a.pose2(a.STEP1,-15,a.ARM,1,-22,dy=3,dx=2,b=None)],[6,5,5])
change(A,'hunch',[a.H+[(plate,x,y),(plate,3-x//3,y+5)] for x,y in [(-9,-19),(-6,-21),(-3,-22),(-6,-20)]],[15]*4)
change(A,'recover',[a.pose2(dy=4,ax=1,ay=-23,dx=2,b=None),a.pose2(dy=2,ax=-2,ay=-21)],[12,14],loop=False)
A.add('stagger',[(a.pose2(dx=-4,arm=a.ARM,ax=-8,ay=-23,dy=1),8),(a.pose2(dy=4,ax=0,ay=-23,b=None),10)],**a.D)
change(A,'death',[parts(A,'stagger'),parts(A,'recover'),parts(A,'death',1)+[(plate,-12,-17)],parts(A,'death',1),parts(A,'death',2)],[9,11,9,15,56])
for st in ('idle','walk','wind','attack','recover','evade','hurt','death'):
    for pose,_ in H.states[st]['frames']:
        shoulder=next(((x,y) for t,x,y in pose if t==h.TORSO),None)
        if shoulder:
            x,y=shoulder
            pose.append(('.....mmm\n...mm\n..m\n.m',x,y))
# Reload can overlap a jump. Tuck boots instead of standing in air.
for st in ('attack','reload'):
    C.add(st+'-air',[([leg(c,tuck,-6,-3)]+upper[1:],ticks) for upper,ticks in C.states[st]['frames']],floor=False,**wide)
# End the throwing gesture before an unarmed attack can begin.
P.states['special']['frames']=P.states['special']['frames'][:3]
# Set equipment down during the fall rather than hoisting it back over the shoulder.
for actor,gear,mid in [(D,('...wwwwwwwww\nwwwwwwwwww.',-14,-2),lowguard),(P,('ggggggggggggggggg\nggggggggggggggggg',-5,-2),plaid(check,0,-12,2,1,plant)),(C,('bb....gg.....g\nbbbbgggggggggg\n.bb...gg',-5,-3),rifle(leg(c,plant,-7),3))]:
    death=actor.states['death']['frames']
    death[1]=(mid,5)
    for idx in (2,3):
        drawing,t=death[idx]
        death[idx]=([gear]+drawing,t)

# A warm core with a tiny ochre fork. Anchored just past the front sight.
change(fx.fx,'muzzle',[[('.r..\nsssr\n.ys.\n..r.',0,-1)]])
