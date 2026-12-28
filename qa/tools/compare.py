#!/usr/bin/env python3
"""Side-by-side before/after clip from two frame folders made by film.cjs (same scene, same inputs).
   compare.py LEFT_DIR RIGHT_DIR OUT_BASENAME [--ticks N] [--crop X Y W H] [--scale S] [--slow K] [--labels L R]
   Writes OUT.gif (every tick, 20 ms a frame, so 0.83x speed; --slow K holds each tick K times longer) and OUT.mp4 (true 60 fps).
   Integer nearest-neighbour scaling only."""
import sys,glob,os,subprocess,tempfile,shutil
from PIL import Image,ImageDraw
a=sys.argv[1:];L,R,out=a[:3]
def opt(k,n,d):
    if k in a:
        i=a.index(k);return a[i+1:i+1+n]
    return d
ticks=int(opt('--ticks',1,[10**9])[0]);x,y,w,h=map(int,opt('--crop',4,[0,0,256,224]));S=int(opt('--scale',1,[2])[0]);slow=int(opt('--slow',1,[1])[0])
la,lb=opt('--labels',2,['ALPHA 1','COMBAT 2'])
fl=sorted(glob.glob(L+'/f*.png'));fr=sorted(glob.glob(R+'/f*.png')) if R!='-' else None
n=min(ticks,max(len(fl),len(fr) if fr else 0));tmp=tempfile.mkdtemp()
W=w*S*(2 if fr else 1)+(4 if fr else 0);H=h*S+12
for i in range(n):
    o=Image.new('RGB',(W+W%2,H+H%2),(0,0,0));d=ImageDraw.Draw(o)
    for k,(fs,lab) in enumerate(((fl,la),(fr,lb)) if fr else ((fl,la),)):
        im=Image.open(fs[min(i,len(fs)-1)]).convert('RGB').crop((x,y,x+w,y+h)).resize((w*S,h*S),Image.NEAREST)
        o.paste(im,(k*(w*S+4),12));d.text((k*(w*S+4)+2,0),f'{lab}   tick {min(i,len(fs)-1)}'+('  (ended)' if i>=len(fs) else ''),fill=(255,219,162))
    o.save(f'{tmp}/c{i:04d}.png')
ff=lambda *q:subprocess.run(['ffmpeg','-y','-loglevel','error',*q],check=True)
ff('-framerate',str(50/slow),'-i',tmp+'/c%04d.png','-vf','split[a][b];[a]palettegen=max_colors=64:stats_mode=diff[p];[b][p]paletteuse=dither=none',out+'.gif')
ff('-framerate',str(60/slow),'-i',tmp+'/c%04d.png','-c:v','libx264','-crf','12','-pix_fmt','yuv444p','-r','60',out+'.mp4')
shutil.rmtree(tmp);print(out+'.gif',os.path.getsize(out+'.gif')//1024,'KB',n,'ticks',f'{W}x{H}')
