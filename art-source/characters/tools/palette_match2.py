import sys; sys.argv=['x']
import io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    exec(open('tools/palette_match.py').read())
raw=load(__import__('os').path.expanduser('~/aseprite/data/extensions/hardware-palettes/nes.gpl'))
b=raw[2:]  # 00,10 greys then hue C..1, dark to light
G={0x0F:(0,0,0),0x00:b[0],0x10:b[1]}
b=b[2:]
i=0
for h in range(12,0,-1):
    for row in (0,0x10,0x20,0x30):
        G[row+h]=b[i]; i+=1
print('left over',b[i:], len(G))
G[0x20]=(235,235,235);G[0x30]=(255,255,255)
tot=0
for n,c in S.items():
    r=sorted(G,key=lambda k:dist(hx(c),G[k]))[:4]; tot+=dist(hx(c),G[r[0]])
    print(f'{n:10} #{c} | '+'  '.join('%02X #%02x%02x%02x d%.0f'%(k,*G[k],dist(hx(c),G[k])) for k in r))
print('mean dE %.1f'%(tot/len(S)))
print({'%02X'%k:'#%02x%02x%02x'%v for k,v in sorted(G.items())})
