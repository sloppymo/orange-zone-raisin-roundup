"""Every bright (0x27) horizontal line in the play layer must be a surface the core lets you stand on, and every surface must have one."""
import sys,os; R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path[:0]=[R+'/src',R+'/tools']
import level,numpy as np
L=level.layout(); a=level.play(L).a; bad=[]; miss=[]
for x0,x1,y in L['plats']+L['seg']:
    row=(a[y:y+2,x0:x1]==0x27).any(0).mean(); 
    if row<.6: miss.append((x0//256+1,x0,x1,y,round(float(row),2)))
for y in range(a.shape[0]):
    x=0; r=a[y]==0x27
    while x<len(r):
        if not r[x]: x+=1; continue
        e=x
        while e<len(r) and r[e]: e+=1
        if e-x>=9 and not any(l['x']-6<=x and e<=l['x']+6 and l['top']<=y<=l['bottom'] for l in L['lad']) and not any(p0-4<=x and e<=p1+4 and abs(y-py)<=2 for p0,p1,py in L['plats']+L['seg']): bad.append((x//256+1,x,e,y))
        x=e
assert not bad and not miss,(miss,bad)
print('surfaces',len(L['plats']+L['seg']),'missing bright edge:',miss,'| false ledges:',bad)
