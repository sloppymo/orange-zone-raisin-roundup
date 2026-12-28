"""Independent check of the exported PNGs and manifest; shares no code with the drawing pipeline."""
import json,sys
from PIL import Image
m=json.load(open('dist/manifest.json'));pal={tuple(int(v[i:i+2],16) for i in (1,3,5)) for v in json.load(open('dist/palette.json')).values()}
bad=[];sheets={k:Image.open('dist/'+v) for k,v in m['sheets'].items()}
SIZE=dict(diego=24,croc=24,phil=24,clyde=24,zed=24,hunter=20,shriek=24,heavy=32,scalie=32,rotter=24)
AIR={'hunter/pounce'}
for tag,f in m['frames'].items():
    a,st,i=tag.split('/'); vis=set()
    for sh in [f['sheet']]+([f['overlay']] if 'overlay' in f else []):
        im=sheets[sh]
        if im.mode!='RGBA': bad.append(sh+' not RGBA')
        if f['x']+f['w']>im.width or f['y']+f['h']>im.height: bad.append(tag+' rect outside sheet')
        px=im.load();cols=set()
        for y in range(f['h']):
            for x in range(f['w']):
                p=px[f['x']+x,f['y']+y]
                if p[3] not in (0,255): bad.append(f'{tag} partial alpha at {x},{y}')
                if p[3]:
                    cols.add(p[:3])
                    if p[:3]!=(0,0,0): vis.add((x,y))
        if len(cols)>3: bad.append(f'{tag} {sh} has {len(cols)} colours')
        if cols-pal: bad.append(tag+' colour outside NES table')
    if not vis: bad.append(tag+' empty');continue
    low=max(y for _,y in vis)
    if a not in ('fx','triage') and f'{a}/{st}' not in AIR and low!=f['anchorY']-1: bad.append(f'{tag} lowest pixel row {low} vs anchor {f["anchorY"]}')
    if st=='idle' and i=='0' and a in SIZE and f['anchorY']-min(y for _,y in vis)!=SIZE[a]: bad.append(f'{tag} is {f["anchorY"]-min(y for _,y in vis)}px tall, want {SIZE[a]}')
for k,s in m['states'].items():
    if any(f'{k}/{i}' not in m['frames'] for i in range(s['count'])): bad.append(k+' missing frames')
print(f"{len(m['frames'])} frames checked, {len(bad)} problems");print('\n'.join(bad));sys.exit(bool(bad))
