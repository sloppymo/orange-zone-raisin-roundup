from fonts import *
PIP={'diego':0x22,'croc':0x18,'phil':0x0C,'clyde':0x17}
HUD=dict(title=[9,3],names=dict(diego=[18,15],croc=[62,15],phil=[106,15],clyde=[146,15]),pips_y=23,pip=[5,4],pip_step=6,
 arrow_dx=-8,arrow_y=16,divider=[190,11,18],day=[200,13],raisins=[200,21])
def title(a,x,y,c): text(a,'ORANGE ZONE',x,y,c,B)
ARROW=grid("""
##...
###..
####.
#####
####.
###..
##...
""",{'#':0x17})
def pip(kind):
    a=Art(5,4)
    if kind=='dead':
        for i,j in((0,0),(1,1),(3,1),(4,0),(2,1),(2,2),(1,2),(3,2),(0,3),(4,3)): a.px(i,j,0x07)
    elif kind=='empty':
        a.rect(0,0,5,4,0x07); a.rect(1,1,3,2,K)
    else: a.rect(0,0,5,4,PIP[kind])
    return a
def hud(active='diego',hp=dict(diego=4,croc=4,phil=5,clyde=4),mx=dict(diego=4,croc=4,phil=5,clyde=4),day=12,r=0):
    a=Art(256,32,K); title(a,*HUD['title'],0x16)
    for n,(x,y) in HUD['names'].items():
        dead=hp[n]==0; text(a,n.upper(),x,y,0x07 if dead else 0x37)
        for i in range(mx[n]): a.stamp(pip('dead' if dead else n if i<hp[n] else 'empty'),x+i*6,HUD['pips_y'])
        if n==active: a.stamp(ARROW,x-8,HUD['arrow_y'])
    x,y,h=HUD['divider']; a.rect(x,y,1,h,0x17)
    text(a,f'DAY {day}',*HUD['day'],0x37); text(a,f'RAISINS {r}/3',*HUD['raisins'],0x37)
    return a
if __name__=='__main__':
    a=Art(256,150,K); a.stamp(hud(),0,0); a.stamp(hud('clyde',dict(diego=2,croc=0,phil=5,clyde=1),day=13,r=2),0,36)
    text(a,'ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789',4,76,0x37); text(a,'/:.,!?\'"-+>%()& "TENACIOUS!" +1 PIP',4,86,0x37)
    text(a,'ABCDEFGHIJKLMNOPQRSTUVWXYZ',4,98,0x37,B); text(a,'0123456789 /:.,!?\'"-+>%()&',4,108,0x37,B); text(a,'HIGH AND MIGHTY',4,122,0x16,B); text(a,'FARMYARD RAID',4,132,0x16,B)
    a.img().convert('RGB').resize((1024,600),0).save('/tmp/claude-1000/s/316121547556/scratchpad/fonts.png')
