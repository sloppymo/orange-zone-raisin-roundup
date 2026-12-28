// How often does an attack hit air with a target close in front? node qa/tools/whiffs.cjs BUILD_DIR TAPE...
// "Near miss" = a swing or round that damaged nobody while a living, on-screen enemy stood within 40 px ahead at the same height (150 px for Croc).
const {load,playTape,fs}=require('./lib.cjs');const C=load(process.argv[2]);
for(const file of process.argv.slice(3)){const tape=JSON.parse(fs.readFileSync(file)),who=tape.who,st={};let prev=null,pend=[];
  for(const [s] of playTape(C,tape)){if(!s.enemies||s.mode!=='play'){prev=null;continue;}
    const life=s.enemies.map(e=>e.hp+e.armor),dmg=prev?s.enemies.some((e,i)=>life[i]<prev[i]||e.guarded===8||e.kind==='hunter'&&e.stun===18&&e.timer===24):false;
    if(s.events.includes('attack')){const r=s.roster[who],kind=who===3?(r.combo===0?'haymaker':'jab'):who===1?'round':who===2?(r.pipe?'pipe':'fist'):'slash';
      const p=s.p,near=s.enemies.some(e=>e.alive&&e.x>=s.camera&&e.x<s.camera+256&&Math.abs(e.y-p.y)<22&&(e.x-p.x)*p.face>0&&(e.x-p.x)*p.face<(who===1?150:40));
      const q=st[kind]=st[kind]||{n:0,hit:0,miss:0,air:0};q.n++;
      if(who===1)pend.push({t:40,near,q});else if(dmg)q.hit++;else if(near)q.miss++;else q.air++;}
    if(who===1){if(dmg&&pend.length){pend.shift().q.hit++;}for(const x of pend)x.t--;while(pend.length&&pend[0].t<=0){const x=pend.shift();if(x.near)x.q.miss++;else x.q.air++;}}
    prev=life;}
  console.log(C.ROSTER[who].name.padEnd(6),Object.entries(st).map(([k,q])=>`${k}: ${q.n} thrown, ${q.hit} connected, ${q.miss} near misses, ${q.air} at nothing`).join(' | '));}
