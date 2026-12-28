from props import *; from hud import hud
S='/tmp/claude-1000/s/316121547556/scratchpad/'
def compose():
    a=Art(256,224,K); G=184
    a.stamp(tree(0,1),38,G-115); a.stamp(tree(1,2),60,G-88); a.stamp(tree(2,3),83,G-82)
    a.stamp(tower(62),101,G-114); a.stamp(conveyor(40,9),126,G-104); a.stamp(silo(28,50,1),113,G-97); a.stamp(silo(25,44,2),141,G-93)
    a.stamp(bush(),134,G-56); a.stamp(bush(1),122,G-46); a.stamp(tree(2,5),158,G-106)
    a.stamp(siding(42,74,1,holes=((22,0,7,14),(9,0,5,5))),-1,G-75)
    for y in range(G-75,G-3):
        for x in range(40,43): a.px(x,y,H0 if h2(x,y,1)>.03 else H2)
    a.rect(39,G-75,1,72,K); a.rect(9,G-54,23,32,K); a.stamp(window(1),10,G-53)
    a.stamp(chimney(28),19,G-122); a.stamp(shingles(20,30,4,0,6),-2,G-108)
    a.stamp(porch(32,2),44,G-64)
    a.stamp(fence(20,3),69,G-17); a.stamp(fence(28,5),146,G-17)
    a.stamp(pipe_thin(58,1,True,12),161,G-58); a.stamp(ELBOW_THIN,161,G-63); a.stamp(pipe_thin(14,2,False),170,G-63)
    a.stamp(pipe_thin(26,4,True,12),146,G-32); a.stamp(ELBOW_THIN,146,G-41); a.stamp(pipe_thin(26,2,False),155,G-41)
    barn_left(a,180,G)
    a.stamp(crate(15,13),176,G-13)
    a.stamp(ground(256,1),0,G)
    a.stamp(foundation([(-6,[10,14,12,8]),(-10,[12,12,12,12]),(-4,[8,12,12,4,12]),(-10,[14,12,10,12,14])],1),0,G+7)
    for x,l in((69,12),(124,12),(149,11),(173,12),(196,13)): a.stamp(root(l,x),x,G+3)
    a.stamp(foundation([(0,[12,12]),(0,[6,12,6]),(0,[12,12,8]),(0,[5,12,12,12])],7),85,G+7)
    a.stamp(WEED[0],58,G+20); a.stamp(WEED[1],75,G+24); a.stamp(WEED[0],131,G+20); a.stamp(WEED[0],206,G+20); a.stamp(PUDDLE,152,G+21); a.stamp(timber(5,24,5),229,G+6)
    a.stamp(foundation([(3,[12,12]),(0,[12,12]),(0,[6,12]),(1,[10,12])],12),235,G+7)
    a.stamp(dirt(162,2),0,G+30); a.stamp(dirt(70,3),186,G+30)
    a.stamp(hud(),0,0)
    return a
def barn_left(a,x,G):
    top=lambda i: 63-i*1.35 if i<26 else 28-(i-26)*.46
    a.stamp(planks(76,118,3,top=top,holes=((26,34,7,18),(40,28,7,22))),x,G-118)
    a.rect(x+16,G-55,60,55,K)
    a.stamp(timber(5,55,1),x+22,G-55); a.stamp(timber(4,48,2),x+36,G-48); a.stamp(beam_r(62,6,2),x+15,G-60); a.stamp(timber(37,4,8),x+40,G-51)
    a.stamp(slope(14,-0 or 0,3,4),x+40,G-46) if 0 else a.line(x+27,G-42,x+36,G-51,E1,3)
    a.line(x+40,G-38,x+50,G-47,E1,3)
    for k in range(4):
        c=[E2,E1,E1,E0][k]; a.line(x-2,G-58+k,x+26,G-95+k,c); a.line(x+26,G-95+k,x+76,G-118+k,c)
    a.rect(x+60,G-96,16,15,K); a.stamp(timber(16,3,3),x+60,G-97); a.stamp(timber(16,3,5),x+60,G-83); a.stamp(timber(2,12,5),x+70,G-94)
if __name__=='__main__':
    c=compose().img(); c.save(S+'mine.png')
    r=Image.open(str(__import__('pathlib').Path(__file__).resolve().parents[3]/'Orange-Zone-Concept.png')).convert('RGB').resize((896,784),1)
    o=Image.new('RGB',(1802,784)); o.paste(r,(0,0)); o.paste(c.convert('RGB').resize((896,784),0) if 0 else c.convert('RGB').resize((1024,896),0).resize((896,784),0),(906,0)); o.save(S+'cmp.png')
