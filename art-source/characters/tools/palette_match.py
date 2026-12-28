"""Compare NES palette tables against colours sampled from Morgan's approved concept."""
import re,sys
def load(p):
    return [tuple(map(int,m.groups())) for l in open(p) if (m:=re.match(r'\s*(\d+)\s+(\d+)\s+(\d+)',l))]
raw=load(__import__('os').path.expanduser('~/aseprite/data/extensions/hardware-palettes/nes-ntsc.gpl'))
print('ntsc entries',len(raw))
body=raw[4:]              # after 4 greys: groups of four, light to dark (3x,2x,1x,0x), hue 1..C
T={0x30:raw[0],0x20:raw[1],0x10:raw[2],0x00:raw[3],0x0F:(0,0,0)}
for h in range(12):
    for j,row in enumerate((0x30,0x20,0x10,0x00)):
        if h*4+j<len(body): T[row+h+1]=body[h*4+j]
doc={0x0F:'000000',0x08:'503000',0x18:'AC7C00',0x27:'FCA044',0x07:'881400',0x06:'A81000',0x17:'E45C10',0x0B:'005800',0x0A:'006800',0x1A:'00A800',0x02:'0000BC',0x22:'6888FC',0x3A:'B8F8B8',0x37:'FCE0A8',0x32:'B8B8F8',0x36:'F0D0B0',0x0C:'004058',0x2C:'00E8D8',0x05:'A80020',0x03:'4428BC',0x23:'9878F8',0x1C:'008888',0x28:'F8B800'}
hx=lambda s:tuple(int(s[i:i+2],16) for i in (0,2,4)); D={k:hx(v) for k,v in doc.items()}
def lab(c):
    r=[(v/255/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4) for v in c]
    X=(.4124*r[0]+.3576*r[1]+.1805*r[2])/.95047;Y=.2126*r[0]+.7152*r[1]+.0722*r[2];Z=(.0193*r[0]+.1192*r[1]+.9505*r[2])/1.08883
    f=lambda t:t**(1/3) if t>.008856 else 7.787*t+16/116
    return 116*f(Y)-16,500*(f(X)-f(Y)),200*(f(Y)-f(Z))
dist=lambda a,b:sum((x-y)**2 for x,y in zip(lab(a),lab(b)))**.5
S=dict(siding='515e88',siding_dk='2e3446',window='8dce96',trees='315233',trees_dk='273621',barn='b84212',barn_hi='c76825',barn_dk='8a3510',beam='b66d2a',beam_hi='e7ab58',beam_dk='753c18',brick='7b381f',title='c64812',hud='e8d5b3',pipD='7787df',pipC='96aa64',pipP='546091',pipCl='c08539',coat='7a7245',bone='edce9e',greenZ='92ab5b',greenZ_dk='415025')
tot=[0,0]
for n,c in S.items():
    r=[]
    for i,t in enumerate((D,T)):
        b=sorted(t,key=lambda k:dist(hx(c),t[k]))[:3]; tot[i]+=dist(hx(c),t[b[0]]); r.append(' '.join('%02X #%02x%02x%02x d%.0f'%(k,*t[k],dist(hx(c),t[k])) for k in b))
    print(f'{n:10} #{c} | doc {r[0]} | ntsc {r[1]}')
print('mean dE doc %.1f  ntsc %.1f'%(tot[0]/len(S),tot[1]/len(S)))
print({'%02X'%k:'#%02x%02x%02x'%v for k,v in sorted(T.items())})
