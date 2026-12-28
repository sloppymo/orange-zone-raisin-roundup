"""Survivors in flight and on bent knees. Same sole and facing as the original grids."""
from choreography import (D,C,P,B,d,c,p,b,leg,offset,parts,stock,kick,ready,
                          release,straight,jab,guard,drop,tuck)
from combat import (machete,pipe,LOW_ARM,PUSH_ARM,P_DOWNARMS,P_FOLD,C_LOWHEAD,
                    C_HIP,C_HIPKICK,B_LEAN,B_REAR,B_FOLLOW)
from combat2 import COCK,LEAD

def strip(actor,name,poses,ticks=(3,3,3),air=False):
    assert len(poses)==len(ticks)
    actor.add(name,list(zip(poses,ticks)),cell=(56,40),anchor=(20,39),floor=not air)

# Back heel kicks up, lead knee comes up to the waist. Uncoil on the return.
KICK="""
..........LLLLLLL.
........LLLLkkLLL.
FF.....LLL...kLL..
FFF...LLL....FFF..
F.LLLLLL.....FFFF.
...kLLL...........
"""
FOLD="""
........LLLLLLL.
FF....LLLLkkLLLL
FFF..LLL....kLLL
F.LLLLL.....FFF.
...kLL......FFFF
"""
def leap(actor,n):
    return leg(actor,*((KICK,-10,-3),(FOLD,-10,-4),(drop,-6,0))[n])

# Diego. Lift the trailing hem, then let it fall after the wrist turns over.
TAIL="""
.........OooooO..
.......OoooooooO.
.....OooooookooO.
..OOooooooOkoooO.
OooooooooOkbbbkO.
.OOooooOkkkooO...
...OOO..OoooO....
..OO....OOO......
"""
strip(D,'attack-air',[
    [leap(d,0),(TAIL,-11,-17),(d.HEAD,-1,-24),(PUSH_ARM,2,-15),
     machete((12,-13),(25,-9))],
    [leap(d,1),(TAIL,-10,-16),(d.HEAD,0,-22),(LOW_ARM,3,-14),
     machete((11,-10),(21,-1))],
    [leap(d,2),(d.COAT_RUN,-6,-16),(d.HEAD,-3,-23),(d.ARM_RECOVER,1,-14),
     machete((7,-10),(19,-4))]
],air=True)

# Croc. The trigger stays over the same projectile line. Pull the stock hard
# into the shoulder and kick both knees forward during the two recoil ticks.
for suffix,gun,recoil,gx,gy in (('',stock,kick,-6,-15),('-hip',C_HIP,C_HIPKICK,-5,-16)):
    strip(C,'attack-air'+suffix,[
        [leap(c,0),(c.JACKET,-6,-17),(c.HEAD,-3,-24),(gun,gx,gy)],
        [leg(c,FOLD,-8,-4),(c.JACKET,-9,-18),(c.HEAD,-6,-25),(recoil,gx-3,gy-2)],
        [leg(c,tuck,-5,-3),(c.JACKET,-7,-17),(c.HEAD,-4,-24),(stock,-6,-16)]
    ],(2,2,3),True)
def airborne(actor,name,source,legs):
    frames=actor.states[source]['frames']
    strip(actor,name,[[legs(i)]+pose[1:] for i,(pose,_) in enumerate(frames)],
          [n for _,n in frames],True)
airborne(C,'reload-air','reload',lambda n:leap(c,n))
airborne(C,'special-air','special',lambda n:leap(c,n))
airborne(C,'volley-air','volley',lambda n:leap(c,1))

# Philippe. Swing through a descending diagonal, then hook the socket back up.
EXTEND="""
rrr........
rbrrrr.....
.rrrbrrrss.
...krrrsss.
......kkss.
"""
def dive(n,arm,ax,ay):
    return [leap(p,n),(P_FOLD if n==1 else p.SHIRT,-6,-16),
            (p.HEAD,0 if n==1 else -2,-22 if n==1 else -23),(arm,ax,ay)]
strip(P,'attack-air',[
    dive(0,EXTEND,3,-16)+[pipe((13,-13),-17)],
    dive(1,P_DOWNARMS,3,-14)+[pipe((11,-11),-33,15,3)],
    dive(2,P_DOWNARMS,0,-15)+[pipe((8,-11),7,13,5)]
],air=True)
strip(P,'attack-air-unarmed',[
    dive(0,straight,2,-15),dive(1,p.PUNCH1,3,-14),dive(2,p.FIST_IDLE,1,-16)
],air=True)
# The live projectile is already centred at +12 on tick zero. No second pipe.
strip(P,'special-air',[
    dive(0,release,0,-14),dive(1,P_DOWNARMS,2,-13),dive(2,p.FIST_IDLE,1,-15)
],(4,5,5),True)

# Clyde. Far hand stays loaded on the jab. On the heavy, throw that shoulder
# across the body and let the trailing hand and boots fly back.
BIG="""
.........dddddddddd....
......dddddddkkddddd...
.bb..dddddd....kdddd...
.bbbdddd.......kddd....
bbbbkkk........bbbb....
bb.............bbbbb...
"""
BENT="""
..........ddddddddddd..
bbb.....dddddkkkddddd..
bbbb...ddddd....kddd...
bb.dddddddd.....bbbb...
....kdddd.......bbbbb..
"""
HAMMER="""
...rrrrrrrr..sssss..
.rrrrkrrrrrrsssssss.
rrrkrrrrkrrrsssssss.
rrrrrrrrrrrksssssss.
.krrrkkkkkk.ssssss..
.............kkk....
"""
def flight(n):
    return [(BIG,-12,-9),(BENT,-12,-9),parts(B,'jump',1)[0]][n]
strip(B,'attack-air',[
    [flight(0),(COCK,-14,-21),(b.BODY,-9,-17),(b.HEAD,-3,-24),(jab,3,-16)],
    [flight(1),(COCK,-15,-21),(b.BODY,-10,-17),(b.HEAD,-4,-24),(b.HAUL,3,-16)],
    [flight(2),(COCK,-15,-21),(b.BODY,-11,-17),(b.HEAD,-6,-24),(LEAD,3,-18)]
],(3,2,4),True)
strip(B,'attack2-air',[
    [flight(1),(B_REAR,-13,-15),(B_LEAN,-7,-16),(b.HEAD,-2,-23),(HAMMER,5,-18)],
    [flight(0),(B_REAR,-12,-15),(B_LEAN,-6,-15),(b.HEAD,-1,-21),(B_FOLLOW,6,-15)],
    [flight(2),(b.BODY,-9,-16),(b.HEAD,-4,-23),(b.HAUL,4,-14)]
],(4,3,2),True)
airborne(B,'special-air','special',flight)

# Keep the same two soles in the bend and the hold. The renderer plays the
# bend backwards on release and holds the second drawing until Down is up.
BEND="""
...LLLLLLL..
..LLLkkLLLL.
.LLLk...kLLL
.LLL.....LLL
..LL...LLL..
..FFF..FFF..
..FFFF.FFFF.
"""
LOW="""
..LLLLLLLLL.
.LLLLkkLLLLL
LLLk.....LLL
.LLL...LLL..
..FFF..FFF..
..FFFF.FFFF.
"""
def feet(actor,low=True):
    return leg(actor,LOW if low else BEND,-7 if actor is c else -6)

def medic(low):
    dy=int(low)*2
    return [feet(d,low),(d.COAT,-5,-15+dy),(d.HEAD,-2,-22+dy),
            (ready,0,-14+dy),machete((6,-10+dy),(18,-6+dy))]
strip(D,'crouch',[medic(False),medic(True)],(2,1))
strip(D,'attack-crouch',[
    [feet(d),(d.COAT,-4,-13),(d.HEAD,0,-20),(PUSH_ARM,2,-12),machete((12,-10),(24,-16),-1)],
    [feet(d),(d.COAT,-4,-13),(d.HEAD,0,-20),(LOW_ARM,2,-12),machete((10,-8),(23,-5))],
    medic(True)
])

def aim(low,dx=0,gun=stock,gx=-6):
    return [feet(c,low),(c.JACKET,-6+dx,-15+2*low),(C_LOWHEAD,-3+dx,-22+2*low),(gun,gx,-15)]
strip(C,'crouch',[aim(False),aim(True)],(2,1))
strip(C,'attack-crouch',[aim(True,1,stock,-5),aim(True,-2,kick,-9),aim(True)],(2,2,3))
strip(C,'reload-crouch',[[feet(c)]+[offset(q,0,2) for q in pose[1:]]
      for pose,_ in C.states['reload']['frames']],[n for _,n in C.states['reload']['frames']])

def plaid(low=True):
    return [feet(p,low),(p.SHIRT,-6,-15+low*2),(p.HEAD,-2,-22+low*2)]
def support(low):
    y=-12+low*2
    return plaid(low)+[pipe((3,y),9,12,6),('ss.....ss\nssrrbrrss\n..kkk',0,y)]
def fists(low):
    return plaid(low)+[('...ss\nrrrss\nrbrrk\n.rrr',4,-15+low*2),(p.FIST_IDLE,-3,-14+low*2)]
for suffix,hold in (('',support),('-unarmed',fists)):
    strip(P,'crouch'+suffix,[hold(False),hold(True)],(2,1))
strip(P,'attack-crouch',[
    plaid()+[(EXTEND,2,-13),pipe((12,-10),12)],
    plaid()+[(EXTEND,1,-12),pipe((11,-9),-17)],support(True)
])
strip(P,'attack-crouch-unarmed',[
    plaid()+[(straight,2,-12)],plaid()+[(p.PUNCH1,3,-12)],fists(True)
])
strip(P,'special-crouch',[
    plaid()+[(release,0,-13)],plaid()+[(P_DOWNARMS,1,-12)],fists(True)
],(4,5,5))

# Both hands together, elbows in. Lean back one pixel more when a hit is caught.
BRACE="""
...dddddddddd...
..dddddkkddddd..
.ddddk....kdddd.
dddd........dddd
..bbbb....bbbb..
..bbbbb...bbbbb.
"""
SIT="""
..dddddddddddd..
.dddddkkkkddddd.
ddddk......kdddd
..bbbb....bbbb..
..bbbbb...bbbbb.
"""
def brace(n):
    back=int(n==2)
    return [((BRACE,SIT,SIT)[n],-8,-6 if not n else -5),
            (b.BODY,-10-back,-15+n),(b.HEAD,-5-back,-22+n),(guard,-1-back,-20+n)]
strip(B,'guard',[brace(0),brace(1),brace(2)],(2,1,1))

# Catch the end of a falling blow without changing to a different ground
# swing. The heavy shoulder finishes low and the fist comes back inside.
strip(B,'attack-land',[
    [(BRACE,-8,-6),(b.BODY,-9,-15),(b.HEAD,-4,-22),(b.HAUL,4,-14)],
    parts(B,'land')],(5,4))
strip(B,'attack2-land',[
    [(SIT,-8,-5),(B_REAR,-12,-12),(B_LEAN,-7,-14),(b.HEAD,-2,-21),(B_FOLLOW,6,-13)],
    parts(B,'land')],(6,3))
strip(B,'unbrace',[[(BRACE,-8,-6),(b.BODY,-10,-15),(b.HEAD,-5,-22),
                    (b.HAUL,3,-15),(b.BACKFIST,-8,-13)]],(2,))
strip(C,'special-crouch',[[feet(c)]+[offset(q,0,2) for q in pose[1:]]
      for pose,_ in C.states['special']['frames']],[10,12,8])
strip(C,'volley-crouch',[aim(True,-2,kick,-8)],(4,))

# Johnny's dedicated airborne boot strike: compact rifle tucked downward,
# shoulders trail the hip and the forward boot contacts on the first tick.
# A second drawing bends the knee; the last returns the boot beneath him.
BOOT_STRIKE="""
.....LLLLLLL.............
....LLLLLLLLLLLLLLLLFFFF.
...LLLLLLkkkkLLLLLLLFFFFF
..LLLkkLLL.....LLLLLLFFFF
.LLLL....LL..............
FFFF....LLL..............
FFFF....FFF..............
.FFF....FFFF.............
"""
BOOT_RETRACT="""
.....LLLLLLLLL........
....LLLLLkkLLLLLL.....
...LLLkk......LLLLLFF.
..LLLL..........LLLFFF
FFFF...........FFFF...
FFFF..................
"""
strip(C,'attack-air-kick',[
    [leg(c,BOOT_STRIKE,-9,-6),(c.JACKET,-10,-18),(c.HEAD,-7,-25),(c.HURT_GUN,-10,-19)],
    [leg(c,BOOT_RETRACT,-8,-6),(c.JACKET,-8,-17),(c.HEAD,-5,-24),(c.HURT_GUN,-9,-18)],
    [leg(c,tuck,-6,-3),(c.JACKET,-7,-17),(c.HEAD,-4,-24),(c.HURT_GUN,-8,-18)]
],(3,3,3),True)

# Hunter's existing dodge was visually a single backward hop. Compress into
# a low silhouette, spring back with feet airborne, and snap forward into
# a low recovery. The effect trail follows the real core dodge coordinates.
from choreography import H,h
H.add('evade',[
    (h.pose(h.LEG_LOW,h.ARM_BACK,-13,-14,dy=7,dx=-2),2),
    ([(h.HOP,-11,-17)],4),
    (h.pose(h.LEG_LOW,h.ARM_BACK,-12,-12,dy=6,dx=1),4),
    (h.pose(h.LEG_LOW,h.ARM2,3,-12,h.HEAD_DIM,0,-19,dy=5),14)
],cell=(40,32),anchor=(18,31),floor=False)
