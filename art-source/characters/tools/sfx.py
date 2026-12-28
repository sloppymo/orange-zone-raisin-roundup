"""Orange Zone sound effects: an original four-voice cartridge-style synth. Deterministic; numpy only.

Voices: p = pulse (duty), t = 4-bit triangle, n = shift-register noise (long), m = noise (short, metallic).
A layer is (voice, start s, length s, pitch, volume, duty). pitch: number, (from,to) slide, or list = steps.
volume: number, (from,to) or list. Both update at 60 Hz with 16 volume steps, so slides step audibly.
"""
import numpy as np,wave,json,os,sys
SR=44100;F=SR//60
def lfsr(short):
    r=1;out=[]
    for _ in range(93 if short else 32767):
        b=(r^(r>>(6 if short else 1)))&1; r=(r>>1)|(b<<14); out.append(1 if r&1 else -1)
    return np.array(out,float)
NL,NS=lfsr(False),lfsr(True)
def track(v,n):
    if isinstance(v,(int,float)): return np.full(n,float(v))
    if isinstance(v,tuple): return np.linspace(v[0],v[1],n)
    return np.array([v[min(len(v)-1,i*len(v)//n)] for i in range(n)],float)
def layer(voice,start,length,pitch,vol,duty=.5):
    n=max(1,round(length*60)); f=track(pitch,n); v=np.round(track(vol,n)*15)/15
    fr=np.repeat(f,F);vv=np.repeat(v,F); ph=np.cumsum(fr)/SR
    if voice=='p': s=np.where(ph%1<duty,1.,-1.)-(2*duty-1)
    elif voice=='t': q=np.floor((ph%1)*32); s=np.where(q<16,15-q,q-16)/7.5-1
    else: tab=NS if voice=='m' else NL; s=tab[np.floor(ph).astype(int)%len(tab)]
    # soften volume steps a little (1 ms) so they step without clicking
    k=np.ones(44)/44; vv=np.convolve(np.pad(vv,(22,21),mode='edge'),k,'valid'); return round(start*SR),s*vv
N=dict(C2=65.4,Eb2=77.8,G2=98,Ab2=103.8,A2=110,Bb2=116.5,C3=130.8,D3=146.8,Eb3=155.6,E3=164.8,F3=174.6,G3=196,Ab3=207.7,A3=220,Bb3=233.1,C4=261.6,D4=293.7,Eb4=311.1,E4=329.6,F4=349.2,G4=392,A4=440,Bb4=466.2,C5=523.3,D5=587.3,E5=659.3,G5=784)
def wob(f,d,n): return [f+(d if i%4<2 else -d) for i in range(n)]
# name: (seconds, peak, layers)
S={
'attack-diego':(.14,.42,[('n',0,.14,(9000,3000),(.9,0))]),
'attack-croc':(.09,.55,[('n',0,.07,(7000,1500),(1,.0)),('p',0,.08,(180,60),(.8,0),.25)]),
'attack-phil':(.20,.50,[('n',0,.10,(2500,5500),(.3,.8)),('m',.09,.10,(5200,4600),(.8,0))]),
'attack-clyde-1':(.12,.60,[('t',0,.12,(170,70),(1,.1)),('n',0,.04,1800,(.7,0))]),
'attack-clyde-2':(.22,.72,[('t',0,.22,(130,42),(1,.1)),('n',0,.12,(1500,400),(.9,0))]),
'attack-punch':(.09,.38,[('t',0,.09,(220,120),(.9,0)),('n',0,.03,2400,(.4,0))]),
'reload-croc':(.45,.40,[('m',0,.04,6500,(.9,0)),('n',.01,.04,3000,(.5,0)),('m',.33,.05,8800,(1,0)),('n',.35,.05,2200,(.6,0))]),
'pipe-throw':(.55,.42,[('t',0,.55,(1250,330),[1,1,.9,.8,.6,.3,0])]),
'pipe-land':(.24,.52,[('m',0,.22,(7600,7000),(1,0)),('p',0,.12,(410,390),(.5,0),.125)]),
'pipe-pickup':(.18,.42,[('m',0,.07,6000,(.8,0)),('m',.07,.11,9000,(.9,0))]),
'pull-clyde':(.35,.55,[('t',0,.35,(90,480),[.7,.8,.9,1,1,0]),('n',.0,.3,(500,2600),(.1,.4))]),
'brace-clyde':(.14,.55,[('t',0,.13,(190,110),(1,.0)),('n',0,.06,1500,(.8,0))]),
'triage':(.75,.40,[('t',0,.20,N['Eb4'],(1,.4)),('t',.22,.20,N['G4'],(1,.4)),('t',.44,.30,N['Bb4'],(1,0)),('p',.44,.30,N['Bb4']*2,(.25,0),.125)]),
'ult-croc':(.80,.75,[('n',0,.5,(300,900),(.1,.7)),('t',0,.5,(50,75),(.4,1)),('n',.5,.30,(4500,500),(1,0)),('t',.5,.30,(140,40),(1,0))]),
'jump':(.12,.24,[('p',0,.12,(190,420),(.8,.1),.25)]),
'land':(.06,.20,[('n',0,.06,(1300,600),(.9,0))]),
'hurt':(.22,.50,[('p',0,.22,(430,150),(1,.1),.5),('n',0,.05,2500,(.5,0))]),
'death':(1.40,.52,[('p',0,1.05,(392,58),[1,1,.9,.8,.7,.6,.5,.3,.2,0],.5),('t',0,1.05,(196,40),[1,1,.9,.7,.5,.3,0])]),
'hit':(.08,.42,[('n',0,.08,(2600,900),(1,0)),('t',0,.05,(260,140),(.6,0))]),
'block':(.11,.38,[('m',0,.10,(9400,8800),(1,0)),('p',0,.07,(1180,1120),(.6,0),.125)]),
'enemy-death':(.38,.48,[('n',0,.36,[3600,2800,2200,1700,1300,1000,700,450],[1,.5,.9,.4,.7,.3,.4,.1,0])]),
# warnings: each has its own voice, pitch range and rhythm
'cue-rotter':(.33,.45,[('m',0,.09,1500,(.9,.3)),('m',.12,.09,1250,(.9,.3)),('m',.24,.08,1050,(.9,0))]),
'cue-zed':(.40,.52,[('p',0,.40,wob(98,7,24),[.5,.9,1,.9,.6,.2,0],.25)]),
'cue-heavy':(.80,.62,[('p',0,.80,(98,87),[.5,.9,1,1,.9,.6,0],.125),('p',0,.80,(104,88),[.4,.8,.9,.9,.8,.5,0],.25),('t',0,.80,(49,44),[.3,.4,.4,.4,.4,.3,0])]),
'cue-hunter':(.60,.42,[('p',i*.1,.07,(520+i*150,640+i*165),(.9,.2),.25) for i in range(6)]),
'cue-shriek':(.66,.36,[('t',0,.66,wob(1320,170,40),[.2,.4,.6,.8,1,1,.6,0])]),
'cue-scalie':(.60,.44,[('p',i*.05,.05,[N['C4'],N['Eb4'],N['G4'],N['Bb4'],N['G4'],N['Eb4']][i%6]*(1 if i<6 else 2),(.4+.05*i if i<9 else .7-.2*(i-9),.2),.125) for i in range(12)]),
'cue-scalie-punch':(.50,.60,[('p',0,.50,[82,86,91,97,104,112,122,134,148],[.4,.6,.8,1,1,.8,0],.125),('n',0,.50,(500,1600),[.2,.4,.5,.6,.5,0])]),
'shriek-ring':(.60,.40,[('t',0,.60,wob(1050,220,36),[1,1,.8,.6,.4,.2,0]),('n',0,.55,(3200,1500),[.6,.5,.4,.3,.1,0])]),
'scale-break':(.30,.50,[('m',0,.12,(8200,6200),(1,.2)),('m',.12,.16,(5200,3800),(.8,0)),('p',0,.2,(330,110),(.5,0),.25)]),
'raisin':(.50,.42,[('p',0,.09,N['G4'],(.9,.4),.25),('p',.10,.09,493.9,(.9,.4),.25),('p',.20,.09,N['A4'],(.9,.4),.25),('p',.30,.20,N['D5'],(1,0),.25),('t',.30,.2,N['D4'],(.8,0))]),
'pickup':(.20,.38,[('p',0,.07,N['E4'],(.9,.5),.25),('p',.08,.12,N['A4'],(.9,0),.25)]),
'checkpoint':(.70,.40,[('t',0,.30,N['D4'],(1,.4)),('t',.26,.44,N['A4'],(1,0)),('p',.26,.40,N['A4'],(.2,0),.125)]),
'plague-card':(.90,.50,[('t',0,.90,N['C2']*2,[1,1,.9,.8,.6,.4,.2,0]),('p',0,.90,N['C2']*1.007,[.5,.5,.4,.3,.2,.1,0],.25)]),
'door-lock':(.50,.72,[('t',0,.22,(85,36),(1,0)),('n',0,.14,(900,250),(1,0)),('m',.20,.06,2600,(.6,.1)),('m',.29,.05,2300,(.45,.1)),('m',.37,.05,2000,(.3,0))]),
'select-move':(.05,.22,[('p',0,.05,N['E4'],(.8,0),.125)]),
'select-ok':(.16,.34,[('p',0,.06,N['E4'],(.9,.5),.25),('p',.06,.10,N['G4'],(.9,0),.25)]),
'pause':(.18,.32,[('p',0,.08,N['A4'],(.9,.4),.5),('p',.09,.09,N['D4'],(.9,0),.5)]),
'unpause':(.18,.32,[('p',0,.08,N['D4'],(.9,.4),.5),('p',.09,.09,N['A4'],(.9,0),.5)]),
'mission':(.95,.50,[('t',0,.26,N['D3'],(1,.5)),('t',.28,.26,N['Ab2'],(1,.5)),('t',.56,.38,N['Eb2']*2,(1,0)),('p',.56,.36,N['Eb2'],(.45,0),.25)]),
'bark-tick':(.03,.16,[('p',0,.03,310,(.8,0),.25)]),
'victory':(2.20,.42,[('p',0,.24,N['D4'],(.8,.4),.25),('p',.28,.24,N['F4'],(.8,.4),.25),('p',.56,.40,N['E4'],(.8,.3),.25),('p',1.02,.24,N['G4'],(.8,.4),.25),('p',1.30,.88,N['A4'],[.9,.8,.6,.4,.25,.1,0],.25),
   ('t',0,.52,N['D3'],(.9,.5)),('t',.56,.42,N['C3'],(.9,.5)),('t',1.02,.24,N['Bb2'],(.9,.6)),('t',1.30,.88,N['A2'],[1,.9,.7,.5,.2,0])]),
'gameover':(2.20,.48,[('p',0,.34,N['A3'],(.7,.3),.5),('p',.40,.34,N['Ab3'],(.7,.3),.5),('p',.80,.40,N['F3'],(.6,.2),.5),('t',1.20,1.0,(N['D3']/2,N['C2']),[1,1,.9,.7,.5,.3,0])]),
'groan-far':(1.40,.15,[('p',0,1.40,wob(84,3,40)+wob(76,3,44),[.1,.3,.6,.9,1,.8,.5,.2,0],.25)]),
'creak':(.70,.18,[('p',.0,.24,[122,128,135,141,150],[.4,.8,.6,.2],.125),('p',.30,.36,[160,150,142,133,127,122],[.5,.9,.7,.3,0],.125)]),
}
def render(name):
    sec,peak,L=S[name]; x=np.zeros(round(sec*SR)+F)
    for l in L:
        st,s=layer(*l); s=s[:len(x)-st]; x[st:st+len(s)]+=s
    x=x[:round(sec*SR)]
    X=np.fft.rfft(np.pad(x,(0,SR)));f=np.fft.rfftfreq(len(x)+SR,1/SR); x=np.fft.irfft(X*(1-np.exp(-(f/45)**4)),len(x)+SR)[:len(x)]   # drop rumble nobody can hear
    a=np.exp(-2*np.pi*5200/SR); y=np.empty_like(x);z=0.   # one-pole low-pass near 5 kHz takes off the harsh top
    for i,v in enumerate(x): z=(1-a)*v+a*z; y[i]=z
    y-=y.mean(); r=round(.002*SR); y[:r]*=np.linspace(0,1,r); y[-r*3:]*=np.linspace(1,0,r*3)
    return y/np.abs(y).max()*peak
def wind():
    sec=6.;n=round(sec*SR);x=NL[(np.arange(n)*9000//SR)%len(NL)]
    X=np.fft.rfft(x);f=np.fft.rfftfreq(n,1/SR)                      # shaping a whole period keeps the loop seamless
    def band(c,w): return np.fft.irfft(X*np.exp(-((f-c)/w)**2),n)
    t=np.arange(n)/n*2*np.pi
    y=band(210,90)*(1+.5*np.sin(t))+band(420,120)*.6*(1+.8*np.sin(2*t+1))+band(760,90)*.22*(1+np.sin(t+2.5))
    return y/np.abs(y).max()*.18
def main(out):
    os.makedirs(out,exist_ok=True);man={}
    for n in list(S)+['wind-loop']:
        y=wind() if n=='wind-loop' else render(n)
        with wave.open(f'{out}/{n}.wav','wb') as w:
            w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((np.round(y*32767)).astype('<i2').tobytes())
        man[n]=dict(file=n+'.wav',seconds=round(len(y)/SR,3),loop=n=='wind-loop',gain=1)
    json.dump(man,open(out+'/sfx.json','w'),indent=1);return man
if __name__=='__main__': m=main('dist/sfx');print(len(m),'sounds',round(sum(v['seconds'] for v in m.values()),1),'s')
