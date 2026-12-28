#!/usr/bin/env python3
"""Lay out every frame of chosen states from the freshly built character atlas: poses.py OUT.png ACTOR [state...] (after art-source/rebuild.py)."""
import sys,json,os
from PIL import Image,ImageDraw
D=os.path.join(os.path.dirname(__file__),'../../art-source/characters/dist')
m=json.load(open(D+'/manifest.json'));out,actor,*want=sys.argv[1:]
sh={k:Image.open(D+'/'+v).convert('RGBA') for k,v in m['sheets'].items()}
states=[k.split('/')[1] for k in m['states'] if k.startswith(actor+'/')]
if want: states=[s for s in want if s in states]
S=5;rows=[]
for st in states:
    n=m['states'][actor+'/'+st]['count'];cells=[]
    for i in range(n):
        f=m['frames'][f'{actor}/{st}/{i}'];c=Image.new('RGBA',(72,56),(48,81,130,255))
        ox,oy=28-f['anchorX'],54-f['anchorY']
        for key in (f['sheet'],f.get('overlay')):
            if key:
                t=sh[key].crop((f['x'],f['y'],f['x']+f['w'],f['y']+f['h']));c.alpha_composite(t,(ox,oy))
        d=ImageDraw.Draw(c);d.line([(0,54),(71,54)],fill=(121,65,0,255));d.point((28,55),fill=(255,255,255,255))
        cells.append((c,f['t']))
    rows.append((st,cells))
W=max(len(c) for _,c in rows)*(72*S+4);o=Image.new('RGB',(W,len(rows)*(56*S+14)),(20,20,20));d=ImageDraw.Draw(o)
for r,(st,cells) in enumerate(rows):
    d.text((2,r*(56*S+14)),f'{actor}/{st}  ticks '+','.join(str(t) for _,t in cells),fill=(255,255,0))
    for i,(c,t) in enumerate(cells): o.paste(c.resize((72*S,56*S),Image.NEAREST).convert('RGB'),(i*(72*S+4),r*(56*S+14)+12))
o.save(out);print(out,o.size)
