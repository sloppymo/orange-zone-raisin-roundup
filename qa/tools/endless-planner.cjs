// Winning-route search, inputs only: node qa/tools/planner.cjs WHO [OUT.json] [--build DIR] [--cap SECONDS] [--hpw N] [--h N]
// Same method as the Alpha 1 QA planner that made the sealed tapes: every 12 ticks, try each key hold followed by each
// second hold on copies of the state, score the outcome, and commit the best first hold to the real run. The real run is
// only ever advanced with tick(inputs). A win proves the route exists. It says nothing about fairness or fun.
const {load,Run,fs,path}=require('./lib.cjs');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1];};
const who=+process.argv[2],out=process.argv[3]&&!process.argv[3].startsWith('--')?process.argv[3]:null;
const core=load(arg('build','.')),cap=+arg('cap',240)*1000,HPW=+arg('hpw',400),H=+arg('h',12),G=core.GROUND;
const baseCreate=core.create;core.create=()=>baseCreate(12,{endless:true,round:+arg("round",2)});
const acts=[{},{left:1},{right:1},{left:1,jump:1},{right:1,jump:1},{attack:1},{right:1,attack:1},{left:1,attack:1},{up:1},{down:1},{jump:1},{up:1,attack:1}];
function gateHeavy(s){const b=core.barriers(s)[0];if(!b||b.kind!=='heavy')return null;return s.enemies.find(e=>e.id===b.enemyId&&e.alive);}
function ladderTo(pl,p){return core.LADDERS.filter(l=>l.x>=pl[0]&&l.x<=pl[1]&&l.top<=pl[2]).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];}
function heavyDist(s,e){const p=s.p;let d=Math.abs(p.x-e.x);
  if(e.ground<G-1){const pl=core.PLATS.find(([a,b,y])=>y===e.ground&&e.x>=a-20&&e.x<=b+20),inX=pl&&p.x>=pl[0]-6&&p.x<=pl[1]+6;
    if(pl&&(!inX||p.y>e.ground+2)){const l=ladderTo(pl,p);if(l)d=Math.abs(p.x-l.x)+(inX?Math.max(0,p.y-e.ground):G-e.ground)+Math.abs(l.x-e.x)+(Math.abs(p.x-l.x)<6?0:4);}
    else if(p.y<e.ground-4){const u=core.PLATS.find(([a,b,y])=>y<e.ground&&Math.abs(y-p.y)<14&&p.x>=a-4&&p.x<=b+4);d=u?24+Math.min(...[u[0]-6,u[1]+6].filter(x=>x>=pl[0]-4&&x<=pl[1]+4).map(x=>Math.abs(p.x-x)+Math.abs(x-e.x))):d+24;}}
  return Math.max(0,d-(who===1?70:14));}
function dist(s){const hv=gateHeavy(s);if(hv)return heavyDist(s,hv);const p=s.p,n=core.count(s),boss=s.enemies.find(e=>e.kind==='scalie');let st;
  if(n<2)st=s.stashes[n];else if(boss.alive)return Math.max(0,core.LEVEL-200-p.x);else if(n<3)st=s.stashes[2];else return Math.max(0,core.LEVEL-24-p.x);
  const pl=core.PLATS.filter(([a,b,y])=>st.x>=a&&st.x<=b&&y>=st.y-4&&y-st.y<20)[0];if(!pl||p.y<=pl[2]+1&&p.x>=pl[0]-6&&p.x<=pl[1]+6)return Math.abs(p.x-st.x);
  const l=ladderTo(pl,p);if(!l)return Math.abs(p.x-st.x);const on=Math.abs(p.x-l.x)<6;return Math.abs(p.x-l.x)+Math.max(0,p.y-pl[2])+Math.abs(l.x-st.x)+(on?0:4);}
function stage(s){return core.count(s)+(s.enemies.find(e=>e.kind==='scalie').alive?0:1)+s.enemies.filter(e=>e.kind==='heavy'&&!e.alive).length;}
let bold=1,bestD=Infinity,bestKey='',stuck=0;
function val(s){if(s.mode==='victory')return 1e7;if(s.mode!=='play')return -1e7;let v=s.roster[who].hp*HPW/bold-dist(s)*.9*bold+stage(s)*8000;
  for(const e of s.enemies){if(!e.alive)v+=60+(e.kind==='scalie'?4000:e.kind==='heavy'?600:0);else v+=(e.max-e.hp)*(e.kind==='heavy'?45:14)+(e.kind==='scalie'?(12-e.armor)*8:0);}
  if(who===1)v-=s.roster[1].reload*.05;if(who===2&&!s.roster[2].pipe)v-=60;return v;}
const cp=o=>({...o}),arr=a=>a.map(cp);
const clone=s=>({...s,p:cp(s.p),roster:arr(s.roster),stashes:arr(s.stashes),enemies:arr(s.enemies),shots:s.shots.map(q=>({...q,hit:[...q.hit]})),effects:arr(s.effects),pipe:s.pipe&&cp(s.pipe),bonus:arr(s.bonus),prev:cp(s.prev),events:[...(s.events||[])]});
const roll=(s,a,n)=>{for(let i=0;i<n&&s.mode==='play';i++)core.tick(s,{...a});return s;};
const r=new Run(core).begin(who),t0=Date.now(),marks=[];let hp=r.s.roster[who].hp,rs=0,ck=0,lock=0;
while(r.s.mode==='play'&&r.n<60*60*12&&Date.now()-t0<cap){
  const k=core.count(r.s)+':'+r.s.enemies.filter(e=>!e.alive).length+':'+r.s.enemies.find(e=>e.kind==='scalie').hp,d=dist(r.s);
  if(k!==bestKey){bestKey=k;bestD=d;stuck=0;}else if(d<bestD-8){bestD=d;stuck=0;}else stuck+=H;
  bold=stuck<180?1:stuck<480?2:4;if(stuck>1800){marks.push('STUCK 30s');break;}
  let best=-Infinity,ba=acts[0];
  for(const a of acts){const s1=roll(clone(r.s),a,H);if(s1.mode!=='play'){const v=val(s1)*2;if(v>best){best=v;ba=a;}continue;}
    for(const b of acts){const s2=roll(clone(s1),b,H*2),v=val(s2)+val(s1)*.3;if(v>best){best=v;ba=a;}}}
  for(let i=0;i<H&&r.s.mode==='play';i++){r.step(ba);const s=r.s,t=(r.n/60).toFixed(0)+'s';
    if(s.roster[who].hp!==hp){marks.push(`${t} hp${hp}->${s.roster[who].hp}@scr${Math.floor(s.p.x/256)+1}`);hp=s.roster[who].hp;}
    if(core.count(s)!==rs){rs=core.count(s);marks.push(`${t} raisin${rs}`);}if(s.checkIndex!==ck){ck=s.checkIndex;marks.push(`${t} check${ck+1}`);}
    if(s.bossLocked&&!lock){lock=1;marks.push(`${t} BOSS`);}}
}
const s=r.s;if(out)fs.writeFileSync(out,JSON.stringify(r.tape(who)));
console.log(core.ROSTER[who].name,s.mode,r.n,'ticks',(r.n/60).toFixed(1)+'s','x',Math.round(s.p?.x??0),'hp',s.roster[who].hp+'/'+core.ROSTER[who].hp,'raisins',core.count(s),'kills',s.enemies.filter(e=>!e.alive).length,'wall',((Date.now()-t0)/1000).toFixed(0)+'s',out||'','\n  ',marks.join(' | '));
process.exit(s.mode==='victory'?0:2);
