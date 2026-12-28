"""Orange Zone scenery kit. Every pixel is an NES index; -1 is transparent.
Palette table: Aseprite's bundled nes.gpl, the table agreed in the Orange Zone thread."""
import numpy as np
from PIL import Image
NES={0x0F:'000000',0x00:'797979',0x10:'A2A2A2',0x20:'EBEBEB',0x30:'FFFFFF',
0x0C:'305182',0x1C:'4192C3',0x2C:'61D3E3',0x3C:'A2FFF3',0x0B:'306141',0x1B:'49A269',0x2B:'71E392',0x3B:'A2FFCB',
0x0A:'386D00',0x1A:'49AA10',0x2A:'71F341',0x3A:'A2F3A2',0x09:'386900',0x19:'51A200',0x29:'9AEB00',0x39:'CBF382',
0x08:'495900',0x18:'8A8A00',0x28:'EBD320',0x38:'FFF392',0x07:'794100',0x17:'C37100',0x27:'FFA200',0x37:'FFDBA2',
0x06:'A23000',0x16:'E35100',0x26:'FF7930',0x36:'FFCBBA',0x05:'B21030',0x15:'DB4161',0x25:'FF61B2',0x35:'FFBAEB',
0x04:'9A2079',0x14:'DB41C3',0x24:'F361FF',0x34:'E3B2FF',0x03:'6110A2',0x13:'9241F3',0x23:'A271FF',0x33:'C3B2FF',
0x02:'2800BA',0x12:'4141FF',0x22:'5182FF',0x32:'A2BAFF',0x01:'2000B2',0x11:'4161FB',0x21:'61A2FF',0x31:'92D3FF'}
RGB={k:tuple(int(v[i:i+2],16) for i in (0,2,4)) for k,v in NES.items()}
K=0x0F
class Art:
    def __init__(s,w,h,fill=-1): s.a=np.full((h,w),fill,int)
    @property
    def w(s): return s.a.shape[1]
    @property
    def h(s): return s.a.shape[0]
    def px(s,x,y,c):
        if 0<=x<s.w and 0<=y<s.h: s.a[y,x]=c
    def get(s,x,y): return s.a[y,x] if 0<=x<s.w and 0<=y<s.h else -1
    def rect(s,x,y,w,h,c):
        s.a[max(0,y):max(0,y+h),max(0,x):max(0,x+w)]=c
    def line(s,x0,y0,x1,y1,c,t=1):
        n=max(abs(x1-x0),abs(y1-y0),1)
        for i in range(n+1):
            x=round(x0+(x1-x0)*i/n);y=round(y0+(y1-y0)*i/n)
            for k in range(t): s.px(x,y+k,c)
    def stamp(s,o,x,y,flip=False):
        b=o.a[:,::-1] if flip else o.a
        for j in range(o.h):
            for i in range(o.w):
                if b[j,i]!=-1: s.px(x+i,y+j,b[j,i])
    def crop(s,x,y,w,h):
        r=Art(w,h); r.a[:]=s.a[y:y+h,x:x+w]; return r
    def flip(s):
        r=Art(s.w,s.h); r.a[:]=s.a[:,::-1]; return r
    def img(s,bg=None):
        o=np.zeros((s.h,s.w,4),np.uint8)
        for c in np.unique(s.a):
            if c==-1: continue
            o[s.a==c]=(*RGB[int(c)],255)
        im=Image.fromarray(o,'RGBA')
        if bg is not None:
            b=Image.new('RGBA',im.size,(*RGB[bg],255)); b.alpha_composite(im); return b.convert('RGB')
        return im
def grid(text,m):
    rows=[r for r in text.strip('\n').split('\n')]
    w=max(len(r) for r in rows); a=Art(w,len(rows))
    for y,r in enumerate(rows):
        for x,ch in enumerate(r):
            if ch in ' .': continue
            a.px(x,y,m[ch])
    return a
def h2(x,y,seed=0):
    """Fixed integer hash. Used only to pick from hand-set speckle rules, so every build is identical."""
    n=(x*374761393+y*668265263+seed*2147483647)&0xffffffff
    n=((n^(n>>13))*1274126177)&0xffffffff
    return ((n^(n>>16))&0xffff)/65536
