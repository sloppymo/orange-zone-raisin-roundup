#!/usr/bin/env python3
"""Tile film frames for inspection: strip.py FRAME_DIR OUT.png START END STEP [X Y W H] [SCALE] [COLS]. Nearest-neighbour only."""
import sys,glob
from PIL import Image,ImageDraw
d,out,a,b,st=sys.argv[1],sys.argv[2],*map(int,sys.argv[3:6])
x,y,w,h=map(int,sys.argv[6:10]) if len(sys.argv)>9 else (0,0,256,224)
sc=int(sys.argv[10]) if len(sys.argv)>10 else 2
cols=int(sys.argv[11]) if len(sys.argv)>11 else 8
fr=sorted(glob.glob(d+'/f*.png'))[a:b:st]
rows=-(-len(fr)//cols)
o=Image.new('RGB',(cols*(w*sc+2),rows*(h*sc+10)),(40,40,40));dr=ImageDraw.Draw(o)
for n,f in enumerate(fr):
    im=Image.open(f).convert('RGB').crop((x,y,x+w,y+h)).resize((w*sc,h*sc),Image.NEAREST)
    px,py=n%cols*(w*sc+2),n//cols*(h*sc+10)
    o.paste(im,(px,py+10));dr.text((px+1,py),str(a+n*st),fill=(255,255,0))
o.save(out);print(out,o.size,len(fr),'frames')
