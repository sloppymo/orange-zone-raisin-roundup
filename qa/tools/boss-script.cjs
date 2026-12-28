// Scalie fights played by a plain reactive script, not a search: node qa/tools/boss-script.cjs [BUILD_DIR] [REACTION_TICKS=12]
// The script sees the boss's state REACTION_TICKS late, like a person would, and follows one obvious plan per survivor:
//   Diego, Philippe: hit while it is open, jump clear when the punch is shown, come back in. Philippe throws at a hunch and fetches the pipe.
//   Clyde: the same, but he braces instead of jumping.   Croc: stands his ground and fires planted while it is armoured, hunched or recovering; jumps the punch.
// Inputs only. It is a second diagnostic beside the planner tapes; neither is a person.
const {load}=require('./lib.cjs');const C=load(process.argv[2]||'.'),LAG=+(process.argv[3]||12),G=C.GROUND,X0=20*256;
for(let who=0;who<4;who++){
  const s=C.newRun(who);for(const e of s.enemies)if(e.kind!=='scalie')e.alive=false;s.stashes[0].taken=s.stashes[1].taken=true;s.checkIndex=2;s.p.x=X0+12;s.safeX=s.p.x;s.noticeT=0;
  const boss=s.enemies.find(e=>e.kind==='scalie'),seen=[];let n=0,hunch=0,broke=0,regen=0,winds=0,pm='idle',lost=0,throws=0,shots=0;
  const toward=d=>d>0?{right:1}:{left:1};
  while(s.mode==='play'&&boss.alive&&n<60*120){
    seen.push({mode:boss.mode,x:boss.x,armor:boss.armor});const v=seen[Math.max(0,seen.length-1-LAG)],p=s.p,dx=v.x-p.x,dist=Math.abs(dx),dir=Math.sign(dx)||1;
    const open=v.armor>0||v.mode==='hunch'||v.mode==='recover';let i={};
    // Everyone but Clyde leaves the ground when the punch is shown and drifts away from it; Clyde braces.
    const dodge=v.mode==='wind'&&dist<60;
    if(dodge&&who===3)i={down:1};
    else if(dodge)i={...toward(p.x-X0<60?1:p.x>C.LEVEL-60?-1:-dir),jump:p.on};
    else if(who===1){
      const r=s.roster[1];
      if(p.face!==dir)i=toward(dir);
      else if(open&&!r.reload)i={attack:1};
    }else{
      const reach=(who===2&&s.roster[2].pipe?28:who===2?13:who===3?18:20)+12;
      if(who===2&&!s.roster[2].pipe&&s.pipe&&!s.pipe.air&&Math.abs(s.pipe.x-p.x)>4)i=toward(s.pipe.x-p.x);
      else if(dist>reach)i=toward(dir);
      else if(p.face!==dir)i=toward(dir);
      else if(open)i=who===2&&s.roster[2].pipe&&v.mode==='hunch'&&!s.roster[2].special?{up:1,attack:1}:{attack:1};
      // Unarmoured and waiting: stand in its reach to draw the punch.
      else if(dist>24)i=toward(dir);
    }
    const hp=s.roster[who].hp;C.tick(s,i);n++;
    if(s.roster[who].hp<hp)lost+=hp-s.roster[who].hp;shots+=who===1?s.events.filter(e=>e==='attack').length:0;if(s.events.includes('pipe-throw'))throws++;
    if(boss.mode!==pm){if(boss.mode==='wind')winds++;if(boss.mode==='hunch')hunch++;if(pm==='hunch'&&boss.mode==='recover'){if(boss.hunchDamage>=3)broke++;else regen++;}}pm=boss.mode;
  }
  console.log(C.ROSTER[who].name.padEnd(6),boss.alive?(s.mode==='play'?'timeout':'DIED'):'won',(n/60).toFixed(1).padStart(5)+'s','pips lost',lost+'/'+C.ROSTER[who].hp,'| punches shown',winds,'| hunches',hunch,'broken',broke,'regenerated',regen,who===1?'| rounds '+shots:who===2?'| throws '+throws:'');
}
