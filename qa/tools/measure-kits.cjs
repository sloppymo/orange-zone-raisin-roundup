// Kit numbers for any build: node qa/tools/measure-kits.cjs [BUILD_DIR]. Works on Alpha 1 and Combat 2 rules alike.
const {load,stage}=require('./lib.cjs');const dir=process.argv[2]||'.',C=load(dir);
const f=(x,n=1)=>(+x).toFixed(n);
// Holds an input against one foe that walks in but never attacks; reports each blow as tick:damage:push.
function drill(who,inp,foe,o={}){
  const {s,e}=stage(C,who,foe,{hp:999,wait:1e9,cycle:1e9,evade:0,inv:1e9,...o});
  if(o.setup)o.setup(s,e);
  const hits=[],x0=s.p.x;let shots=0,reloads=[],rl=0,pinned=o.pin?e.x-s.p.x:null;
  for(let t=0;t<(o.ticks||600);t++){
    const hp=e.hp+e.armor,ex=e.x;e.wait=1e9;e.cycle=1e9;
    C.tick(s,typeof inp==='function'?inp(t,s,e):inp);
    shots+=s.events.filter(v=>v==='attack').length;
    const r=s.roster[who];if(r.reload&&!rl)reloads.push({at:t,len:r.reload});rl=r.reload;
    if(e.hp+e.armor<hp)hits.push({t,d:hp-e.hp-e.armor,ex});
    if(pinned!=null){e.x=s.p.x+pinned;e.kbv=0;e.kbLoad=0;e.kbPoise=0;}
  }
  const total=hits.reduce((a,h)=>a+h.d,0),span=o.ticks||600;
  return {hits,total,dps:total*60/span,shots,reloads,moved:s.p.x-x0,s,e};
}
function push(who,inp,foe,o={}){
  const {s,e}=stage(C,who,foe,{hp:999,wait:1e9,cycle:1e9,evade:0,inv:1e9,...o});if(o.setup)o.setup(s,e);
  let x0=null,peak=0,px0=s.p.x;
  for(let t=0;t<40;t++){const hp=e.hp+e.armor,bx=e.x;e.wait=1e9;C.tick(s,t===0?inp:{});if(x0==null&&e.hp+e.armor<hp)x0=bx;if(x0!=null)peak=Math.max(peak,e.x-x0);}
  return {push:x0==null?null:peak,step:s.p.x-px0};
}
const gaps=h=>h.slice(1,9).map((q,i)=>q.t-h[i].t).join(',');
console.log('BUILD',dir,'| roster',C.ROSTER.map(r=>`${r.name} hp${r.hp} spd${r.speed} reach${r.reach} dmg${r.damage} cool${r.cool}`).join(' | '));
for(const [label,who,inp,o] of [
  ['DIEGO machete, natural zed',0,{attack:1},{}],
  ['PHIL pipe swing, natural zed',2,{attack:1},{}],
  ['PHIL bare hands, natural zed',2,{attack:1},{setup:s=>{s.roster[2].pipe=false;}}],
  ['CLYDE punches, natural zed',3,{attack:1},{}],
  ['CLYDE punches, natural heavy',3,{attack:1},{d:20}],
  ['CROC planted, zed at 80px',1,{attack:1},{d:80,pin:true}],
  ['CROC walking fire, zed ahead',1,{attack:1,right:1},{d:150,pin:true}],
]){
  const foe=label.includes('heavy')?'heavy':'zed',r=drill(who,inp,foe,o);
  console.log(label.padEnd(30),`dmg/10s ${String(r.total).padStart(3)}  dps ${f(r.dps,2)}  blows ${r.hits.length}  first gaps [${gaps(r.hits)}]  dmg seq [${r.hits.slice(0,8).map(h=>h.d).join(',')}]`+(who===1?`  trigger pulls ${r.shots}  reloads ${r.reloads.length} len ${r.reloads[0]?.len} first@${r.reloads[0]?.at}`:'')+(who===3?`  survivor moved ${f(r.moved)}px`:''));
}
console.log('--- single blow: enemy push px (rotter / zed / heavy / scalie recover no armor), survivor step px');
for(const [label,who,inp,o] of [
  ['DIEGO slash',0,{attack:1},{}],['CROC bullet',1,{attack:1},{}],['PHIL pipe',2,{attack:1},{}],['PHIL throw',2,{up:1,attack:1},{d:40}],
  ['CLYDE punch A (1st press)',3,{attack:1},{}],['CLYDE punch B (2nd press)',3,{attack:1},{setup:s=>{s.roster[3].combo=1;}}]]){
  const r=['rotter','zed','heavy','scalie'].map(k=>push(who,inp,k,{...o,...(k==='scalie'?{mode:'recover',timer:60,armor:0,d:(o.d||16)+8}:{})}));
  console.log(label.padEnd(30),r.map(q=>q.push==null?'miss':f(q.push)).join(' / '),' step',f(r[1].step));
}
// Pipe throw at point-blank, repeated as fast as the rules allow.
{const r=drill(2,(t)=>({up:1,attack:t%2===0}),'scalie',{d:22,mode:'hunch',timer:1e9,armor:0,ticks:600,setup:(s,e)=>{e.hunchDamage=-1e9;}});
 console.log('PHIL point-blank throw loop on a held-open Scalie, never moving:',`throws landed ${r.hits.length} in 10s, gaps [${gaps(r.hits)}], dmg ${r.total}, dps ${f(r.dps,2)}`);}
