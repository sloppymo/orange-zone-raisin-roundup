// Heavy and Scalie encounter statistics from winning tapes: node qa/tools/encounters.cjs BUILD_DIR TAPE...
// Tapes are automated routes: they show what is possible, not how a person will find the fight.
const {load,playTape,fs}=require('./lib.cjs');const C=load(process.argv[2]);
for(const file of process.argv.slice(3)){
  const tape=JSON.parse(fs.readFileSync(file)),who=tape.who,name=C.ROSTER[who].name,st={},pm={};let hp=null,n=0,last,lost=[],shots=0,reloads=0,rl=0,throws=0,hay=0;
  for(const [s] of playTape(C,tape)){n++;last=s;if(!s.enemies||s.mode!=='play')continue;
    const h=s.roster[who].hp;if(hp!=null&&h<hp)lost.push(`scr${Math.floor(s.p.x/256)+1}@${(n/60).toFixed(0)}s`);hp=h;
    if(who===1){shots+=s.events.filter(e=>e==='attack').length;const r=s.roster[1].reload;if(r&&!rl)reloads++;rl=r;}
    if(s.events.includes('pipe-throw'))throws++;
    for(const e of s.enemies)if(e.kind==='heavy'||e.kind==='scalie'){
      const k=e.kind==='heavy'?'heavy'+(Math.floor(e.home/256)+1):'scalie';
      const q=st[k]=st[k]||{ticks:0,winds:0,hunch:0,broken:0,regen:0,guard:0,blocks:0,pips:0,start:0,armor:e.armor};
      const on=e.kind==='scalie'?s.bossLocked:Math.abs(e.x-s.p.x)<150&&Math.abs(e.y-s.p.y)<40;
      if(e.alive&&on){if(!q.ticks)q.start=n;q.ticks++;}
      if(on&&e.mode!==pm[e.id]){if(e.mode==='wind')q.winds++;if(e.mode==='hunch')q.hunch++;if(e.mode==='guard')q.guard++;
        if(pm[e.id]==='hunch'&&e.mode==='recover'){if(e.hunchDamage>=3)q.broken++;else q.regen++;}}
      if(on&&e.guarded===8)q.blocks++;
      pm[e.id]=e.mode;q.armor=e.armor;
    }
    for(const k in st){const q=st[k];if(q.hpPrev!=null&&h<q.hpPrev&&q.live)q.pips+=q.hpPrev-h;q.hpPrev=h;const e=s.enemies.find(e=>(e.kind==='heavy'?'heavy'+(Math.floor(e.home/256)+1):e.kind)===k);q.live=e.alive&&(e.kind==='scalie'?s.bossLocked:Math.abs(e.x-s.p.x)<150);}
  }
  console.log(`${name.padEnd(6)} ${last.mode} ${n} ticks (${(n/60).toFixed(1)}s) hp ${last.roster[who].hp}/${C.ROSTER[who].hp} kills ${last.enemies.filter(e=>!e.alive).length}/${last.enemies.length} pips lost [${lost.join(' ')}]`+(who===1?` shots ${shots} reloads ${reloads}`:'')+(who===2?` throws ${throws}`:''));
  for(const [k,q] of Object.entries(st))console.log(`   ${k.padEnd(8)} ${(q.ticks/60).toFixed(1).padStart(5)}s  enemy wind-ups ${q.winds}  `+(k==='scalie'?`hunches ${q.hunch} (broken ${q.broken}, regenerated ${q.regen})  front blocks ${q.blocks}`:`guards ${q.guard} blocks ${q.blocks}`)+`  pips lost ${q.pips}`);
}
