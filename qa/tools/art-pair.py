#!/usr/bin/env python3
"""Checks a character bundle as one unit before it may replace assets/oz-art.js, then optionally installs it.
   art-pair.py [BUNDLE.js] [--install]   (default bundle: art-source/characters/dist/oz-art-with-sounds.js, made by art-source/rebuild.py)
   Primary sheets, recovery sheets and their check values must agree with each other; the sound block must be Alpha 1's, byte for byte."""
import sys,json,base64,io,hashlib,subprocess,pathlib,shutil
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parents[2]
args=[a for a in sys.argv[1:] if not a.startswith('--')]
src=pathlib.Path(args[0]) if args else ROOT/'art-source/characters/dist/oz-art-with-sounds.js'
def payload(text):
    a=text.index(',p=')+3;b=text.index(';for(var k in p)');return json.loads(text[a:b])
def fnv(u):
    r=2166136261
    for c in u.encode('ascii'): r=((r^c)*16777619)&0xffffffff
    return r
img=lambda u:Image.open(io.BytesIO(base64.b64decode(u.split(',',1)[1]))).convert('RGBA')
text=src.read_text();p=payload(text);bad=[]
names=set(p['sheets'])
if set(p['recovery'])!=names or set(p['sheetChecks'])!=names: bad.append('sheet, recovery and check names differ')
sizes={}
for n in sorted(names):
    a,b=p['sheets'][n],p['recovery'][n];sizes[n]=img(a).size
    if [fnv(a),fnv(b)]!=p['sheetChecks'][n]: bad.append(n+': check values do not match the embedded data')
    A,B=img(a),img(b)
    if A.size!=B.size or A.tobytes()!=B.tobytes(): bad.append(n+': recovery sheet is not pixel-identical to the primary')
    print(f'{n:14} {A.size[0]}x{A.size[1]}  primary {len(a):7} chars  recovery {len(b):7} chars  checks {p["sheetChecks"][n]}  pixels identical')
for k,f in p['frames'].items():
    for s in [f['sheet']]+([f['overlay']] if 'overlay' in f else []):
        if s not in names: bad.append(k+' refers to a missing sheet '+s);continue
        w,h=sizes[s]
        if f['x']<0 or f['y']<0 or f['x']+f['w']>w or f['y']+f['h']>h: bad.append(k+' lies outside sheet '+s)
for k,s in p['states'].items():
    if any(f'{k}/{i}' not in p['frames'] for i in range(s['count'])): bad.append(k+' missing frames')
    if s['ticks']!=sum(p['frames'][f'{k}/{i}']['t'] for i in range(s['count'])): bad.append(k+' tick total wrong')
alpha=payload(subprocess.run(['git','-C',str(ROOT),'show','alpha-1:assets/oz-art.js'],capture_output=True,text=True,check=True).stdout)
same=json.dumps(p['sfx'],sort_keys=True)==json.dumps(alpha['sfx'],sort_keys=True) and p['sfxInfo']==alpha['sfxInfo']
if not same: bad.append('sound block differs from Alpha 1')
print('sound block identical to alpha-1:',same,'|',len(p['sfx']),'clips')
new=sorted(set(p['states'])-set(alpha['states']));chg=sorted(k for k in p['states'] if k in alpha['states'] and (p['states'][k]!=alpha['states'][k]))
print('states',len(p['states']),'frames',len(p['frames']),'| new since alpha-1:',new,'| re-timed since alpha-1:',chg)
print('bundle sha256',hashlib.sha256(src.read_bytes()).hexdigest())
if bad: print('\n'.join('PROBLEM '+b for b in bad));sys.exit(1)
print('PAIRED: primaries, recovery copies and check values agree')
if '--install' in sys.argv:
    shutil.copyfile(src,ROOT/'assets/oz-art.js');print('installed to assets/oz-art.js')
