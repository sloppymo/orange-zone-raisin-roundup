from props import *; from hud import ARROW,pip,PIP
P=dict(s=0x17,r=0x04,h=0x37)
RAISIN=[grid(t,P) for t in ("""
......rr.r......
....rrrrrrrr....
...rrrhrrrhrr...
..hhhhhhhhhhhh..
...ssssssssss...
....ssssssss....
...ssssssssss...
..sss....sssss..
.ssss.sss.sssss.
.ssss.sss.sssss.
.ssss....ssssss.
.ssss.ss.ssssrr.
.ssss.sss.srrhrr
..sssssssssrrrr.
""","""
......rr.r......
....rrrhrrrr....
...rrrrrhrrrr...
..hhhhhhhhhhhh..
...ssssssssss...
....ssssssss....
...ssssssssss...
..sss....sssss..
.ssss.sss.sssss.
.ssss.sss.sssss.
.ssss....ssssss.
.ssss.ss.ssssrr.
.ssss.sss.srrrhr
..sssssssssrrrr.
""")]
FRUIT=[grid("""
......g...
.....g.gg.
.rrr.gggg.
rrrrrgrrr.
rhrrrrrrrr
rhhrrrrrrr
rhrrrrrrrr
rrrrrrrrrr
.rrrrrrrr.
.rrrrrrrr.
..rrr.rr..
""",dict(r=0x05,g=0x1A,h=0x37))]
MRE=[grid("""
.oooooooooooo.
o.o.o.o.o.o.oo
oooooooooooooo
odddddddddddoo
odhhhhhhhhhdoo
odh.hh.hh.hdoo
odhhhhhhhhhdoo
odddddddddddoo
odhhhhhdddddoo
oddddddddddooo
oooooooooooooo
.oooooooooooo.
""",dict(o=0x18,d=0x08,h=0x37))]
CIG=[grid(t,dict(w=0x37,f=0x17,e=0x16)) for t in ("""
..w.........
...w........
..w.........
.w..........
............
efwwwwwwffff
eewwwwwwffff
""","""
.w..........
..w.........
...w........
..w.........
............
eewwwwwwffff
efwwwwwwffff
""")]
def cursor(f=0):
    a=Art(36,44); c=0x27 if f==0 else 0x17
    for x0,y0,dx,dy in((0,0,1,1),(35,0,-1,1),(0,43,1,-1),(35,43,-1,-1)):
        for i in range(9): a.px(x0+dx*i,y0,c); a.px(x0,y0+dy*i,c)
        for i in range(1,8): a.px(x0+dx*i,y0+dy,c); a.px(x0+dx,y0+dy*i,c)
    return a
def cross():
    a=Art(32,40)
    for i in range(40):
        x=i*31//39
        for q in(-2,-1,0,1,2): a.px(x+q,i,K if abs(q)==2 else 0x06); 
    for i in range(40):
        x=31-i*31//39
        for q in(-2,-1,0,1,2):
            if a.get(x+q,i)!=0x06: a.px(x+q,i,K if abs(q)==2 else 0x06)
    return a
def barkbox():
    a=Art(256,36,K)
    for x in range(256): a.px(x,0,0x17); a.px(x,35,0x17)
    for y in range(36): a.px(0,y,0x17); a.px(255,y,0x17)
    return a
def lamp(on):
    a=Art(12,40); a.rect(5,9,2,31,E0)
    for y in range(9,40): a.px(5,y,E1 if h2(5,y,1)>.3 else E0)
    a.rect(3,38,6,2,E0); a.stamp(lantern(on),3,0); return a
ITEMS={'raisins/idle':(RAISIN,30),'fruit/idle':(FRUIT,1),'mre/idle':(MRE,1),'cig/idle':(CIG,20)}
