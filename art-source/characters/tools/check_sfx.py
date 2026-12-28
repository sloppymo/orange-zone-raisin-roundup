"""Independent check of the exported WAV files, and a measured comparison of the warning cues."""
import wave,json,numpy as np,sys,hashlib
m=json.load(open('dist/sfx/sfx.json'));bad=[];feat={}
for n,s in m.items():
    w=wave.open('dist/sfx/'+s['file']);assert (w.getnchannels(),w.getsampwidth(),w.getframerate())==(1,2,44100)
    y=np.frombuffer(w.readframes(w.getnframes()),'<i2')/32767; pk=abs(y).max()
    if abs(len(y)/44100-s['seconds'])>.002: bad.append(n+' length')
    if not .1<pk<.8: bad.append(f'{n} peak {pk:.2f}')
    if not s['loop'] and (abs(y[0])>.02 or abs(y[-1])>.02): bad.append(n+' click at an end')
    if s['loop'] and abs(y[0]-y[-1])>.05: bad.append(n+' loop seam')
    if abs(y.mean())>.02: bad.append(n+' DC offset')
    P=abs(np.fft.rfft(y))**2;f=np.fft.rfftfreq(len(y),1/44100); hi=P[f>6000].sum()/P.sum(); cen=(P*f).sum()/P.sum()
    if hi>.15: bad.append(f'{n} harsh: {hi:.0%} above 6 kHz')
    small=P[f>180].sum()/P.sum()
    if n.startswith('cue') and small<.35: bad.append(f'{n} would vanish on laptop speakers: {small:.0%} above 180 Hz')
    if P[f<30].sum()/P.sum()>.05: bad.append(n+' carries rumble below 30 Hz')
    e=np.array([np.sqrt((y[i:i+735]**2).mean()) for i in range(0,len(y)-735,735)]); feat[n]=(cen,f[P.argmax()],int(((e[1:]<e.max()*.25)&(e[:-1]>=e.max()*.25)).sum()),pk,len(y)/44100)
print(len(m),'sounds,',len(bad),'problems');print('\n'.join(bad))
for n,v in feat.items():
    if n.startswith('cue') or '-v' in sys.argv: print('%-18s centre %5.0f Hz  strongest %5.0f Hz  bursts %d  peak %.2f  %.2fs'%(n,*v))
sys.exit(bool(bad))
