#!/usr/bin/env python3
"""Original Orange Zone clear-screen fanfare, deterministic NES-inspired pulse/triangle/noise WAV.
Run: python3 art-source/victory-jingle.py [--embed] [--wav output.wav]
Only --embed edits the victory entry of the existing audio bank.
"""
import argparse, base64, io, json, re, wave
from pathlib import Path
import numpy as np
RATE=44100
BEAT=60/146
DURATION=9.6*BEAT
track=np.zeros(round(DURATION*RATE),np.float64)
def tone(start,beats,midi,amp,kind='pulse',duty=.25,gate=.87):
    samples=int(beats*BEAT*RATE*gate)
    t=np.arange(samples)/RATE
    f=440*2**((midi-69)/12)
    # Band-limited pulse for a dry retro timbre, without harsh digital aliasing.
    if kind=='triangle':
        y=sum(((-1)**((h-1)//2))*np.sin(2*np.pi*f*h*t)/(h*h) for h in range(1,8,2))*8/np.pi**2
    else:
        y=sum(2*np.sin(np.pi*h*duty)/(np.pi*h)*np.cos(2*np.pi*f*h*t-np.pi*h*duty) for h in range(1,min(18,int(6500/f))+1))
    a=np.minimum(1,t/.006)*np.minimum(1,(samples-np.arange(samples))/(RATE*.035))
    if beats>=1.5:a*=.88+.12*np.exp(-3*t)
    i=round(start*BEAT*RATE)
    track[i:i+samples]+=amp*y*a

# Two pulse voices: a rising D-minor rally, a syncopated answer, then the
# major-third victory resolution. Independent triangle root/fifth movement.
for st,ln,n in [(0,.5,74),(.5,.5,77),(1,.75,79),(1.75,.25,82),(2,1,81),(3,.5,77),(3.5,.5,76),(4,.75,84),(4.75,.25,79),(5,.5,81),(5.5,.5,83),(6,.5,78),(6.5,.5,81),(7,2.3,86)]:
    tone(st,ln,n,.34,duty=.25,gate=.95 if ln>2 else .86)
for st,ln,n in [(0,1,62),(1,1,65),(2,.75,65),(3,1,62),(4,1,67),(5,1,64),(6,1,69),(7,2.3,78)]:
    tone(st,ln,n,.20,duty=.5,gate=.90)
for st,ln,n in [(0,1,38),(1,1,45),(2,1,34),(3,1,41),(4,1,36),(5,1,43),(6,1,45),(7,2.3,38)]:
    tone(st,ln,n,.26,kind='triangle',gate=.94)
rng=np.random.default_rng(14627)
for b,amp in [(0,.045),(1,.032),(2,.04),(3,.025),(4,.04),(5,.035),(6,.04),(7,.065)]:
    t=np.arange(round(.065*RATE))/RATE
    # Short filtered noise from a local deterministic generator.
    n=rng.choice([-1.,1.],size=len(t));n=np.convolve(n,np.ones(6)/6,mode='same')
    y=n*np.exp(-t*55)*np.minimum(1,t/.003)
    i=round(b*BEAT*RATE);track[i:i+len(y)]+=amp*y
track*=.76/max(.76,np.max(np.abs(track)))
out=io.BytesIO()
with wave.open(out,'wb') as w:
    w.setnchannels(1);w.setsampwidth(2);w.setframerate(RATE)
    w.writeframes(np.round(track*32767).astype('<i2').tobytes())
data=out.getvalue()
parser=argparse.ArgumentParser();parser.add_argument('--embed',action='store_true');parser.add_argument('--wav',type=Path);args=parser.parse_args()
if args.wav:args.wav.write_bytes(data)
if args.embed:
    p=Path(__file__).resolve().parents[1]/'assets/oz-art.js'
    src=p.read_text();replacement='"victory":'+json.dumps('data:audio/wav;base64,'+base64.b64encode(data).decode())
    src,count=re.subn(r'"victory":"data:audio/wav;base64,[A-Za-z0-9+/=]+"',lambda m:replacement,src)
    assert count==1,count
    p.write_text(src)
print(f'{len(track)/RATE:.3f}s, peak {np.max(np.abs(track)):.3f}, RMS {np.sqrt(np.mean(track**2)):.3f}, {len(data)} bytes')
