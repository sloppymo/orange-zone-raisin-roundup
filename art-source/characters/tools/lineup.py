"""Review picture: every character's main poses on black, at 4x. Reads only the exported files."""
import json
from PIL import Image
m=json.load(open('dist/manifest.json'));S={k:Image.open('dist/'+v) for k,v in m['sheets'].items()}
def fr(t):
    f=m['frames'][t];r=(f['x'],f['y'],f['x']+f['w'],f['y']+f['h']);im=S[f['sheet']].crop(r)
    if 'overlay' in f: im.alpha_composite(S[f['overlay']].crop(r))
    return im,f
rows=[['diego/idle/0','diego/walk/0','diego/jump/0','diego/attack/1','diego/special/1','diego/hurt/0','diego/death/2'],
['croc/idle/0','croc/walk/0','croc/jump/0','croc/attack/0','croc/reload/0','croc/special/1','croc/death/2'],
['phil/idle/0','phil/walk/0','phil/jump/0','phil/attack/1','phil/special/1','phil/attack-unarmed/1','phil/death/2'],
['clyde/idle/0','clyde/walk/0','clyde/attack/1','clyde/attack2/1','clyde/guard/0','clyde/special/0','clyde/death/2'],
['rotter/walk/0','rotter/wind/1','rotter/attack/0','zed/walk/0','zed/wind/1','zed/attack/0','zed/death/2'],
['hunter/idle/0','hunter/wind/1','hunter/pounce/0','hunter/attack/1','shriek/idle/0','shriek/wind/1','shriek/attack/0'],
['heavy/idle/0','heavy/wind/1','heavy/attack/0','heavy/guard/1'],['scalie/idle/0','scalie/wind/1','scalie/attack/0','scalie/hunch/1']]
W,H=380,8*40+20;o=Image.new('RGB',(W,H))
y=0
for r in rows:
    big=r[0].split('/')[0] in('heavy','scalie');h=44 if big else 36;y+=h;x=8
    for t in r:
        im,f=fr(t);o.paste(im,(x,y-f['anchorY']),im);x+=88 if big else 52
o=o.crop((0,0,W,y+6));o.resize((o.width*4,o.height*4),Image.NEAREST).save('review/lineup-4x.png');print(o.size)
