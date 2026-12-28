"""Orange Zone sprite pipeline. Sprites are hand-placed text grids; nothing is scaled or filtered.

A drawing uses single letters. Each actor maps letters to (layer, NES index). Layer 0 = body, 1 = kit.
Every layer may hold at most three colours plus transparent.
"""
from PIL import Image
import json,hashlib,os

NES={k:tuple(int(v[i:i+2],16) for i in (0,2,4)) for k,v in {
'0F':'000000','00':'797979','10':'a2a2a2','20':'ebebeb','30':'ffffff',
'01':'2000b2','02':'2800ba','03':'6110a2','04':'9a2079','05':'b21030','06':'a23000','07':'794100','08':'495900','09':'386900','0A':'386d00','0B':'306141','0C':'305182',
'11':'4161fb','12':'4141ff','13':'9241f3','14':'db41c3','15':'db4161','16':'e35100','17':'c37100','18':'8a8a00','19':'51a200','1A':'49aa10','1B':'49a269','1C':'4192c3',
'21':'61a2ff','22':'5182ff','23':'a271ff','24':'f361ff','25':'ff61b2','26':'ff7930','27':'ffa200','28':'ebd320','29':'9aeb00','2A':'71f341','2B':'71e392','2C':'61d3e3',
'31':'92d3ff','32':'a2baff','33':'c3b2ff','34':'e3b2ff','35':'ffbaeb','36':'ffcbba','37':'ffdba2','38':'fff392','39':'cbf382','3A':'a2f3a2','3B':'a2ffcb','3C':'a2fff3'}.items()}

def grid(s):
    rows=[r for r in s.strip('\n').split('\n')]
    w=max(map(len,rows)); return [r.ljust(w,'.') for r in rows]

def flip(s): return '\n'.join(r[::-1] for r in grid(s))

def compose(parts):
    """parts: [(text, x, y)] where x=0 is the anchor column and y=0 the ground line (soles sit on y=-1)."""
    px={}
    for t,x,y in parts:
        for j,r in enumerate(grid(t)):
            for i,c in enumerate(r):
                if c=='.' or c==' ': continue
                if c=='_': px.pop((x+i,y+j),None)     # '_' erases what is underneath
                else: px[(x+i,y+j)]=c
    return px

def outline(px,k='k'):
    """One-pixel black edge so sprites read over siding and barn; invisible on the black sky."""
    out=dict(px)
    for (x,y) in px:
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
            q=(x+dx,y+dy)
            if q not in px and q[1]<0: out[q]=k
    return out

class Fail(Exception): pass

class Actor:
    def __init__(s,name,colors,height,outlined=True):
        s.name=name;s.colors=colors;s.height=height;s.outlined=outlined;s.states={}
        for L in (0,1):
            n={c for (l,c) in colors.values() if l==L}
            if len(n)>3: raise Fail(f'{name}: layer {L} has {len(n)} colours')
    def add(s,state,frames,loop=False,cell=(32,32),anchor=(16,31),floor=True,height=None,over=None):
        """frames: [(parts, ticks)]. floor=True insists that something touches the ground row."""
        s.states[state]=dict(frames=frames,loop=loop,cell=cell,anchor=anchor,floor=floor,height=height,over=over)

def render(actor,state,i):
    st=actor.states[state]; parts,t=st['frames'][i]
    px=compose(parts); w,h=st['cell'];ax,ay=st['anchor']; tag=f'{actor.name}/{state}/{i}'
    ys=[y for _,y in px]; top=-min(ys)
    if st['floor'] and max(ys)!=-1: raise Fail(f'{tag}: soles at {max(ys)}, expected -1')
    if st['height'] and top!=st['height']: raise Fail(f'{tag}: {top}px tall, expected {st["height"]}')
    if actor.outlined: px=outline(px)
    ims=[Image.new('RGBA',(w,h)) for _ in (0,1)]
    for (x,y),c in px.items():
        X,Y=x+ax,y+ay
        if not(0<=X<w and 0<=Y<h):
            if c=='k': continue
            raise Fail(f'{tag}: pixel {c} at {X},{Y} outside {w}x{h}')
        if c not in actor.colors: raise Fail(f'{tag}: unknown letter {c!r}')
        L,n=actor.colors[c]; ims[L].putpixel((X,Y),NES[n]+(255,))
    return ims,t

def build(sheet,actors,dist,width=512):
    """Pack actors into <sheet>.png and <sheet>_kit.png with identical coordinates."""
    man={};x=y=rowh=0;put=[]
    for a in actors:
        x=0;y+=rowh;rowh=0
        for st,d in a.states.items():
            fr=[]
            for i in range(len(d['frames'])):
                ims,t=render(a,st,i);w,h=d['cell']
                if x+w>width: x=0;y+=rowh;rowh=0
                put.append((ims,x,y));fr.append(dict(x=x,y=y,w=w,h=h,anchorX=d['anchor'][0],anchorY=d['anchor'][1],t=t))
                x+=w;rowh=max(rowh,h)
            man.setdefault(a.name,{})[st]=dict(loop=d['loop'],frames=fr)
    H=y+rowh; out=[]
    for L,suf in ((0,''),(1,'_kit')):
        im=Image.new('RGBA',(width,H))
        for ims,X,Y in put: im.paste(ims[L],(X,Y))
        if im.getbbox():
            p=f'{dist}/{sheet}{suf}.png'; im.save(p,optimize=True); out.append(f'{sheet}{suf}.png')
    for a in actors: man[a.name]=dict(layers=out,height=a.height,states=man[a.name])
    return man

def contact(actors,path,scale=6,bgs=((0,0,0),),cols=10,pad=2,only=None):
    cells=[]
    for a in actors:
        for st,d in a.states.items():
            if only and st not in only: continue
            for i in range(len(d['frames'])):
                ims,_=render(a,st,i); im=ims[0].copy(); im.alpha_composite(ims[1]); cells.append(im)
    cw=max(c.width for c in cells)+pad;ch=max(c.height for c in cells)+pad
    rows=-(-len(cells)//cols); W=cw*cols;Hh=ch*rows
    o=Image.new('RGB',(W,Hh*len(bgs)))
    for b,bg in enumerate(bgs):
        o.paste(bg,(0,b*Hh,W,(b+1)*Hh))
        for n,c in enumerate(cells): o.paste(c,(n%cols*cw,b*Hh+n//cols*ch+ch-pad-c.height),c)
    o.resize((o.width*scale,o.height*scale),Image.NEAREST).save(path); return o
