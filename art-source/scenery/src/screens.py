from props import *; import fonts,items,concept_test,busts,hud
W,H=256,224
def logo(word,s=5,seed=0):
    """Title letters at 5x from the concept's lettering, weathered: lit top edge, shaded foot, worn holes, brown drop shadow."""
    a=Art(len(word)*7*s-s+3,8*s+3)
    for i,ch in enumerate(word):
        for j,row in enumerate(fonts.B[ch].split('|')):
            for k,p in enumerate(row):
                if p=='#': a.rect(i*7*s+k*s,j*s,s,s,0x16)
    b=a.a.copy(); on=lambda x,y: 0<=y<b.shape[0] and 0<=x<b.shape[1] and b[y,x]!=-1
    for y in range(a.h):
        for x in range(a.w):
            if not on(x,y): continue
            r=h2(x,y,seed); c=0x16
            if not on(x,y-1) or not on(x-1,y): c=0x26 if r>.12 else 0x16
            elif not on(x,y+1) or not on(x+1,y): c=0x06
            elif not on(x,y+2) or not on(x+2,y): c=0x06 if r>.45 else 0x16
            elif y>4*s and r>.90-(y-4*s)*.006: c=0x06
            if h2(x//2,y//2,seed+5)>.982: c=K
            if not(on(x,y-1) and on(x,y+1) and on(x-1,y) and on(x+1,y)) and h2(x//2,y//2,seed+6)>.955: c=-1
            a.px(x,y,c)
    o=Art(a.w,a.h)
    for y in range(a.h):
        for x in range(a.w):
            if a.get(x,y)!=-1: o.px(x+2,y+2,0x07)
    o.stamp(a,0,0); return o
def skyline():
    """The approved farm as a dark horizon: moss and brown only, one window lit."""
    c=concept_test.compose(); a=Art(W,140); G=184
    dark={E0:0x07,E1:0x07,E2:0x07,R0:0x07,R1:0x07,M0:0x0B,M1:0x0B,M2:0x0B,H0:0x0B,H1:0x0B,H2:0x0B}
    for y in range(140):
        for x in range(W):
            Y=G-124+y; v=int(c.a[Y,x]) if Y<G+7 else K
            if v==K: continue
            a.px(x,y,H2 if v==H2 and 12<x<30 and G-52<Y<G-28 else dark.get(v,-1))
    for y in range(140):
        for x in range(W):
            if a.get(x,y)==0x07 and (x+y)%2 and h2(x,y,4)>.55: a.px(x,y,K)
    return a
def title():
    a=Art(W,H,K); a.stamp(skyline(),0,78)
    o=logo('ORANGE',5,1); z=logo('ZONE',5,2); a.stamp(o,(W-o.w)//2+1,16); a.stamp(z,(W-z.w)//2+1,62); return a
def frame(a,x,y,w,h,c=0x17):
    for i in range(w):
        if i<18 or i>=w-18: a.px(x+i,y,c); a.px(x+i,y+h-1,c)
    for j in range(h):
        if j<18 or j>=h-18: a.px(x,y+j,c); a.px(x+w-1,y+j,c)
def footer(a,y,seed=1):
    a.stamp(ground(W,seed),0,y); a.stamp(foundation([(-6,[10,14,12,8]),(-10,[12,12,12,12])],1),0,y+8); a.stamp(foundation([(0,[12,12]),(4,[6,12,12])],7),190,y+8)
    a.stamp(WEED[0],70,y-11); a.stamp(WEED[1],150,y-7); a.stamp(WEED[2],226,y-4)
def mission():
    a=Art(W,H,K); frame(a,10,14,236,150)
    for i in range(3): a.stamp(items.RAISIN[0],88+i*32,112)
    for x in range(26,230):
        if x%4<3: a.px(x,64,0x17)
    footer(a,196); return a
SLOT=[24,82,140,198]; SY=62
def select():
    a=Art(W,H,K); footer(a,196); return a
def card():
    """Plague card: a skull in the Plague Wind. Original design."""
    a=Art(48,64,K)
    for x in range(48):
        for y in range(64):
            if x in(0,47) or y in(0,63): a.px(x,y,-1 if x in(0,47) and y in(0,63) else 0x37)
            elif (x in(2,45) and 2<=y<=61) or (y in(2,61) and 2<=x<=45): a.px(x,y,0x06)
    for j,(x,y,l) in enumerate(((7,10,16),(26,12,14),(6,37,20),(22,41,19),(9,46,26),(16,51,16))):
        for i in range(l):
            if h2(i,j,3)>.12: a.px(x+i,y+(1 if (i//5)%2 else 0),0x06)
    a.stamp(grid("""
......hhhhhhhh......
....hhhhhhhhhhhh....
...hhhhhhhhhhhhhh...
..hhhhhhhhhhhhhhhh..
..hhhhhhhhhhhhhhhh..
..hhhhhhhhhhhhhhhh..
..hhhKKKhhhhKKKhhh..
..hhKKKKKhhKKKKKhh..
..hhKKrKKhhKKrKKhh..
..hhhKKKhhhhKKKhhh..
...hhhhhhKKhhhhhh...
....hhhhKKKKhhhh....
.....hhhhhhhhhh.....
......hKhhKhhKh.....
......hKhhKhhKh.....
........hhKhh.......
""",{'h':0x37,'r':0x16,'K':K}),14,17)
    return a
def marker(i):
    a=Art(16,24); a.rect(6,0,3,24,E0); a.rect(0,6,15,3,E0)
    for x in range(15):
        if h2(x,i,1)>.5: a.px(x,6,E1)
    for y in range(24):
        if h2(y,i,2)>.55: a.px(6,y,E1)
    return a
def gameover():
    a=Art(W,H,K); a.stamp(card(),104,62); footer(a,196,3)
    for i,x in enumerate((26,58,184,216)): a.stamp(marker(i),x,172)
    return a
def victory():
    a=Art(W,H,K); a.stamp(skyline(),0,86); a.rect(0,210,W,14,K)
    for i in range(3): a.stamp(items.RAISIN[0],92+i*28,68)
    return a
L=lambda t,y,font,ink,**k: dict(t=t,y=y,font=font,ink=ink,**k)
INFO=[['DIEGO','FIELD MEDIC. SURVIVOR.','TRIAGE / MACHETE'],['CROC JOHNNY','VETERAN. ONE CIG LEFT.','FULL AUTO / RELOAD'],['PHILIPPE','DIPLOMAT. HARDY.','PIPE / HARDY'],['CLYDE "MAX" GAINES','FARMER. TENACIOUS. UNLUCKY.','PUNCH / BRACE']]
KEYS=L('X JUMP  Z ATTACK  UP+Z SPECIAL',174,'hud','line')
PICK=dict(bg='screen_select',slots=SLOT,slotY=SY,cursorDX=-2,cursorDY=-2,nameY=SY+46,pipsY=SY+56,infoY=[133,144,153],info=INFO)
LAYOUT={
 'title':dict(bg='screen_title',lines=[L('PRESS START (ENTER)',212,'screen','text',blink=60)]),
 'mission':dict(bg='screen_mission',lines=[L('STAGE 1',34,'screen','line'),L('FARMYARD RAID',48,'screen','title'),L('COLLECT 3 RAISIN STASHES',78,'hud','text'),L('DEFEAT THE SCALIE',92,'hud','text'),L('REACH THE EXIT',136,'hud','text'),L('PRESS START',174,'screen','text',blink=60)]),
 'select':dict(PICK,lines=[L('WHO GOES FIRST?',30,'screen','title'),L('LEFT / RIGHT   ENTER TO DEPLOY',165,'hud','line'),KEYS]),
 'pause':dict(PICK,lines=[L('SWITCH TO:',30,'screen','title'),L('LEFT / RIGHT   ENTER TO RESUME',165,'hud','line'),KEYS]),
 'gameover':dict(bg='screen_gameover',lines=[L('GAME OVER',28,'screen','title'),L('THE HORDE WON',42,'screen','text'),L('PRESS START TO RETRY',146,'screen','text',blink=60)]),
 'victory':dict(bg='screen_victory',cast=dict(y=209,x=[98,118,138,158]),lines=[L('STAGE CLEAR!',16,'screen','title'),L('RAISINS 3/3',32,'screen','text'),L('SCALIE DEFEATED',48,'hud','text'),L('PRESS START',213,'screen','text',blink=60)]),
}
ALL=dict(title=title,mission=mission,select=select,gameover=gameover,victory=victory)
def export(save,extra,pack,chk,split):
    for n,f in ALL.items(): a=f(); chk(a,n,None); save('screen_'+n,a)
    pack('cards',[('card','plague',0,split(card(),(K,0x37),(0x06,0x16)),(0,0),1)],True); extra['screens']=LAYOUT
def mock(n,day=12,sel=0):
    a=ALL.get(n,select)(); ink=dict(title=0x16,text=0x37,line=0x17,dead=0x07); F=dict(hud=fonts.S,screen=fonts.B)
    for l in LAYOUT[n]['lines']: fonts.center(a,l['t'].format(day=day),l['y'],ink[l['ink']],F[l['font']])
    if n in('select','pause'):
        info=INFO
        for i,k in enumerate(busts.B):
            a.stamp(busts.bust(k),SLOT[i],SY); dead=n=='pause' and k=='croc'
            if dead: a.stamp(items.cross(),SLOT[i],SY)
            fonts.center(a,k.upper(),PICK['nameY'],0x07 if dead else 0x37,fonts.S,SLOT[i]+16); m=5 if k=='phil' else 4
            if n=='pause':
                for q in range(m): a.stamp(hud.pip('dead' if dead else k),SLOT[i]+16-(m*6-1)//2+q*6,PICK['pipsY'])
        a.stamp(items.cursor(0),SLOT[sel]-2,SY-2); fonts.center(a,info[sel][0],PICK['infoY'][0],0x37,fonts.B); fonts.center(a,info[sel][1],PICK['infoY'][1],0x17,fonts.S); fonts.center(a,info[sel][2],PICK['infoY'][2],0x37,fonts.S)
    return a
if __name__=='__main__':
    o=Image.new('RGB',(3*516,2*452),(60,60,60))
    for i,n in enumerate(('title','mission','select','pause','gameover','victory')): o.paste(mock(n,sel=3 if n=='pause' else 0).img().convert('RGB').resize((512,448),0),((i%3)*516,(i//3)*452))
    o.save('/tmp/claude-1000/s/316121547556/scratchpad/screens.png')
