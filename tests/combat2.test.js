// Combat 2: Croc's magazine, Clyde's haymaker step, Philippe's thrown pipe and Scalie's broken hunch.
// Encounters are reached with inputs. Where a fighter is placed by hand it is only to pick the spot; no timer, poise or
// cooldown is ever reset by a test, and an enemy's health is only topped up where a test says so.
const test=require('node:test'),assert=require('node:assert/strict'),C=require('../src/core');
const G=C.GROUND,scr=(n,x)=>(n-1)*256+x;
const step=(s,i={},n=1)=>{for(let k=0;k<n;k++)C.tick(s,i);return s;};
function clean(who,x=300,face=1,y=G){const s=C.newRun(who);for(const e of s.enemies)e.alive=false;s.stashes[0].taken=s.stashes[1].taken=true;
  Object.assign(s.p,{x,y,face});s.safeX=x;s.safeY=y;s.noticeT=0;s.camera=Math.max(0,Math.min(C.LEVEL-C.W,Math.round(x-105)));return s;}
// One living enemy placed beside the survivor. `still` keeps it from ever starting an attack.
function duel(who,kind,o={}){const s=clean(who,o.x??1200,o.face??1,o.y??G),e=s.enemies.find(q=>q.kind===kind),side=o.face??1;
  Object.assign(e,{alive:true,x:s.p.x+side*(o.d??16),y:s.p.y,ground:s.p.y,face:-side,mode:o.mode??'idle',timer:o.timer??0,wait:o.still?1e9:o.wait??0,cycle:o.still?1e9:o.cycle??240,hp:o.hp??e.max,max:o.hp??e.max,evade:0});
  if(o.armor!=null)e.armor=o.armor;if(o.inv)s.p.inv=o.inv;return {s,e};}
function arena(who,x=scr(21,12)){const s=C.newRun(who);for(const e of s.enemies)if(e.kind!=='scalie')e.alive=false;s.stashes[0].taken=s.stashes[1].taken=true;s.checkIndex=2;
  Object.assign(s.p,{x,y:G});s.safeX=x;s.noticeT=0;step(s);assert.equal(s.bossLocked,true);return {s,boss:s.enemies.find(e=>e.kind==='scalie')};}
const shotsFired=s=>s.events.filter(e=>e==='attack').length;

// ---------------------------------------------------------------- CROC
test('Croc: held trigger gives exactly five planted rounds, a reload he cannot fire through, then five more',()=>{
  const s=clean(1),r=s.roster[1],fired=[],reloads=[];
  for(let t=0;t<117*3;t++){
    const before=r.mag;step(s,{attack:1});const n=shotsFired(s);
    assert(n<=1,'never two rounds in one tick');
    if(n){fired.push(t);assert.equal(r.mag,before-1,'one round leaves the magazine per shot');assert.equal(s.p.attack,7,'firing pose starts on the shot tick');
      assert.equal(r.burstShots,5-r.mag,'pose index follows the round number');
      const q=s.shots[s.shots.length-1];assert.equal(q.damage,C.GUN.planted.damage);assert(Math.abs(q.x-(s.p.x+8+4.6))<1e-9,'the round appears at the muzzle on the same tick');}
    else assert.equal(r.mag,before===0&&r.reload===0?5:before,'magazine only changes by firing or by a finished reload');
    if(s.events.includes('reload'))reloads.push(t);
    if(r.reload)assert.equal(r.mag,0,'reloading only ever starts from empty');
  }
  assert.deepEqual(fired,[0,11,22,33,44,117,128,139,150,161,234,245,256,267,278]);
  assert.deepEqual(reloads,[44,161,278],'reload starts on the fifth shot');
});
test('Croc: no round leaves during the reload however the button is worked, and the reload cue plays once',()=>{
  for(const mash of [()=>({attack:1}),t=>({attack:t%2===0}),t=>({attack:t%3===0,right:t%7===0}),t=>({attack:1,jump:t%20===0})]){
    const s=clean(1),r=s.roster[1];step(s,{attack:1},45);assert.equal(r.mag,0);assert.equal(r.reload,C.GUN.reload-0);
    let cues=0,n=0;while(r.reload){step(s,mash(n++));assert.equal(shotsFired(s),0);cues+=s.events.filter(e=>e==='reload').length;}
    assert.equal(n,C.GUN.reload);assert.equal(cues,0);assert.equal(r.mag,5);
  }
});
test('Croc: planted rounds hit twice as hard and come faster than walking rounds; airborne attack is a kick',()=>{
  const gaps=inp=>{const s=clean(1),t=[];const d=[];for(let k=0;k<100&&t.length<5;k++){step(s,inp(k));if(shotsFired(s)){t.push(k);d.push(s.shots[s.shots.length-1].damage);}}return {gap:t[1]-t[0],d};};
  assert.deepEqual(gaps(()=>({attack:1})),{gap:11,d:[2,2,2,2,2]});
  assert.deepEqual(gaps(()=>({attack:1,down:1})),{gap:11,d:[2,2,2,2,2]},'crouched is planted');
  assert.deepEqual(gaps(()=>({attack:1,right:1})),{gap:20,d:[1,1,1,1,1]});
  assert.deepEqual(gaps(()=>({attack:1,left:1})),{gap:20,d:[1,1,1,1,1]});
  const air=clean(1);step(air,{jump:1});step(air,{attack:1});assert.equal(air.p.on,false);assert.equal(air.shots.length,0);assert.equal(air.roster[1].mag,5);assert(air.events.includes("kick-croc"));
  // Planted fire kills a Zed with two rounds; walking fire needs four.
  for(const [inp,need] of [[{attack:1},2],[{attack:1,left:1},4]]){const {s,e}=duel(1,'zed',{d:90,face:-1,still:true});let n=0;for(let t=0;t<200&&e.alive;t++){step(s,inp);n+=shotsFired(s);}assert.equal(e.alive,false);assert(n>=need&&n<=need+1,`rounds used ${n}`);}
});
test('Croc: single pulls spend single rounds, the magazine is kept, and it follows him through a switch',()=>{
  const s=clean(1),r=s.roster[1];
  step(s,{attack:1});step(s,{},30);step(s,{attack:1});assert.equal(r.mag,3);
  step(s,{},600);assert.equal(r.mag,3,'no hidden top-up');assert.equal(r.reload,0);
  step(s,{start:1});step(s,{});assert.equal(s.mode,'pause');step(s,{left:1});step(s,{});step(s,{start:1});step(s,{});assert.equal(s.active,0);
  step(s,{attack:1},40);assert.equal(r.mag,3);
  step(s,{start:1});step(s,{});step(s,{right:1});step(s,{});step(s,{start:1});step(s,{});assert.equal(s.active,1);step(s,{},31);
  let n=0;for(let t=0;t<60;t++){step(s,{attack:1});n+=shotsFired(s);}assert.equal(n,3);assert(r.reload>0);
  // A reload finishes in the background while someone else fights.
  step(s,{start:1});step(s,{});step(s,{left:1});step(s,{});step(s,{start:1});step(s,{},C.GUN.reload+2);assert.equal(r.reload,0);assert.equal(r.mag,5);
});
test('Croc: the cigarette shortens every reload and is kept through the barn checkpoint into the boss fight',()=>{
  const s=clean(1,scr(15,40)),r=s.roster[1];s.checkIndex=1;
  step(s,{right:1},40);assert.equal(r.cig,true);assert.equal(s.notice,'CROC RELOADS FASTER');
  step(s,{});step(s,{attack:1},45);assert.equal(r.reload,C.GUN.reloadCig);
  r.ultUsed=true;while(s.checkIndex<2)step(s,{right:1,jump:s.p.x>scr(16,-12)&&s.p.x<scr(16,-4)});
  assert.equal(s.notice,'KNOCK KNOCK');assert.equal(r.cig,true,'the cigarette survives the checkpoint');assert.equal(r.ultUsed,false,'specials still refresh');
  while(r.reload)step(s);step(s,{attack:1},46);assert.equal(r.reload,C.GUN.reloadCig-1);
  // Picked up half way through a slow reload, it shortens that one too.
  const q=clean(1,scr(15,30)),h=q.roster[1];q.checkIndex=1;step(q,{attack:1},45);assert.equal(h.reload,C.GUN.reload);step(q,{right:1},16);assert.equal(h.cig,true);assert(h.reload<=C.GUN.reloadCig);
  // Nobody else can take it.
  const d=clean(0,scr(15,40));d.checkIndex=1;step(d,{right:1},40);assert.equal(d.bonus.find(b=>b.kind==='cig').taken,false);
});

// ---------------------------------------------------------------- CLYDE
test('Clyde: jab then haymaker; one damage then four; a lone punch is always the jab; the pull sets up the haymaker',()=>{
  const {s,e}=duel(3,'zed',{d:14,hp:99,still:true,inv:1e9}),hits=[];
  for(let t=0;t<90;t++){const hp=e.hp;step(s,{attack:1});if(e.hp<hp)hits.push([t,hp-e.hp,e.hitKind]);}
  assert.deepEqual(hits,[[0,1,'punch1'],[10,4,'punch2'],[40,1,'punch1'],[50,4,'punch2'],[80,1,'punch1']]);
  for(const [rest,kind] of [[20,'punch2'],[54,'punch2'],[55,'punch1'],[200,'punch1']]){
    const d=duel(3,'zed',{d:14,hp:99,still:true,inv:1e9});step(d.s,{attack:1});step(d.s,{},rest-1);step(d.s,{attack:1});assert.equal(d.e.hitKind,kind,`second press after ${rest} ticks`);}
  const p=duel(3,'zed',{d:60,hp:99,still:true,inv:1e9});step(p.s,{up:1,attack:1});assert.equal(p.s.notice,'GET OVER HERE!');step(p.s,{},12);const hp=p.e.hp;step(p.s,{attack:1});
  assert.equal(p.e.hitKind,'punch2');assert.equal(hp-p.e.hp,4);
  // Weakened by a Shrieker he still hits harder with the big hand.
  const w=duel(3,'zed',{d:14,hp:99,still:true,inv:1e9});w.s.weak=240;step(w.s,{attack:1});step(w.s,{},12);step(w.s,{attack:1});assert.equal(w.e.hp,99-1-3);
});
test('Clyde: the haymaker carries him exactly six pixels forward over four ticks, in either direction, whatever is held',()=>{
  for(const face of [1,-1])for(const held of [{},{right:1},{left:1},{down:1}]){
    const s=clean(3,1200,face);s.roster[3].combo=1;const xs=[];
    step(s,{attack:1});xs.push(s.p.x);for(let t=1;t<=14;t++){step(s,held);xs.push(s.p.x);}
    assert.deepEqual(xs.map(x=>(x-1200)*face+0),[0,2,4,5,6,6,6,6,6,6,6,6,6,6,6],`face ${face} holding ${Object.keys(held)}`);
    assert.equal(s.p.face,face,'he cannot turn while committed');assert.equal(s.p.vx,0);
  }
  // Walking into it does not add to it: he stops, steps, and only then walks on.
  const s=clean(3,1200);s.roster[3].combo=1;step(s,{right:1},30);const x0=s.p.x;step(s,{right:1,attack:1});const x1=s.p.x;step(s,{right:1},14);
  assert.equal(+(s.p.x-x1).toFixed(6),6);assert(x1-x0<=C.ROSTER[3].speed+1e-9);
  // The jab does not move him at all.
  const j=clean(3,1200);step(j,{attack:1});step(j,{},20);assert.equal(j.p.x,1200);
});
test('Clyde: no step in the air, so a punch never changes a jump',()=>{
  for(const at of [1,5,12,20,30]){
    const a=clean(3,1200),b=clean(3,1200);a.roster[3].combo=b.roster[3].combo=1;
    for(let t=0;t<70;t++){const i={right:1,jump:t===0};step(a,i);step(b,{...i,attack:t===at});assert.equal(b.p.x,a.p.x,`tick ${t}, punch at ${at}`);assert.equal(b.p.y,a.p.y);}
    assert.equal(b.p.commit,0);
  }
});
test('Clyde: a haymaker thrown beside a pit, ledge, gate or wall never drops him or carries him through it',()=>{
  // Pits. Every standing spot within 16 px of every pit edge, facing the pit, with and without the direction held through the commit.
  const pits=C.SEGMENTS.slice(0,-1).map((q,i)=>[q[1],C.SEGMENTS[i+1][0]]);assert.equal(pits.length,5);
  let stepped=0;
  for(const [a,b] of pits)for(const [face,from,to] of [[1,a-16,a+3],[-1,b-4,b+16]])for(let x=from;x<=to;x++)for(const push of [0,1]){
    const s=clean(3,x,face);s.roster[3].combo=1;step(s);if(!s.p.on)continue;
    const hp=s.roster[3].hp,dir=face>0?'right':'left',x0=s.p.x;
    step(s,{attack:1});
    for(let t=0;t<60;t++){step(s,push&&t<14?{[dir]:1}:{});assert.equal(s.p.y,G,`fell at pit ${a}-${b} from x=${x} face ${face}`);assert.equal(s.p.on,true);}
    assert.equal(s.roster[3].hp,hp);assert.notEqual(s.notice,'PIT: -1 PIP');
    assert(face>0?s.p.x<=a-2+1e-9||s.p.x===x0:s.p.x>=b+2-1e-9||s.p.x===x0,`ended over the pit: ${s.p.x}`);
    if(s.p.x!==x0)stepped++;
  }
  assert(stepped>40,'the step still happens where there is room');
  // Every platform end, standing on it and punching toward the drop.
  for(const [a,b,y] of C.PLATS)for(const [face,from,to] of [[1,b-12,b+3],[-1,a-3,a+12]])for(let x=from;x<=to;x++){
    const s=clean(3,x,face,y);s.roster[3].combo=1;step(s);if(!s.p.on||s.p.y!==y)continue;
    step(s,{attack:1});for(let t=0;t<40;t++){step(s,t<14?{[face>0?'right':'left']:1}:{});assert.equal(s.p.y,y,`fell from platform ${a}-${b}@${y} at x=${x}`);}
  }
  // Walls and gates: the stash gate, a living Heavy's gate, the checkpoint behind him, both ends of the level, the locked arena.
  const walls=[];
  {const s=clean(3,0);s.stashes[0].taken=s.stashes[1].taken=false;walls.push([s,C.bounds(s).right,1]);}
  {const s=clean(3,0);const h=s.enemies.find(e=>e.kind==='heavy');h.alive=true;h.wait=1e9;h.cycle=1e9;s.checkIndex=1;s.p.y=G;walls.push([s,C.bounds(s).right,1]);}
  {const s=clean(3,0);s.checkIndex=1;walls.push([s,C.bounds(s).left,-1]);}
  {const s=clean(3,0);walls.push([s,C.bounds(s).left,-1]);}
  {const s=clean(3,0);s.checkIndex=2;walls.push([s,C.LEVEL-9,1]);}
  {const s=clean(3,0);s.checkIndex=2;s.bossLocked=true;walls.push([s,scr(21,9),-1]);}
  for(const [s0,wall,face] of walls)for(let d=0;d<=8;d++){
    const s=structuredClone(s0);Object.assign(s.p,{x:wall-face*d,face});s.safeX=s.p.x;s.roster[3].combo=1;s.camera=Math.max(0,Math.min(C.LEVEL-C.W,Math.round(s.p.x-105)));
    step(s,{attack:1});step(s,{[face>0?'right':'left']:1},14);
    assert(face>0?s.p.x<=wall:s.p.x>=wall,`through the wall at ${wall}: ${s.p.x}`);assert.equal(s.p.x,wall-face*Math.max(0,d-6));assert.equal(s.mode,'play');
  }
});
test('Clyde: the step closes the gap but never carries him into or through the body he is hitting',()=>{
  for(const kind of ['heavy','scalie','zed','rotter'])for(const face of [1,-1]){
    const gap=C.TYPES[kind].w/2+9,{s,e}=duel(3,kind,{d:C.TYPES[kind].w/2+10,hp:999,still:true,inv:1e9,face,armor:0,x:kind==='scalie'?scr(21,120):1200});
    if(kind==='scalie'){s.checkIndex=2;s.bossLocked=true;s.camera=C.LEVEL-C.W;}
    let moved=0;
    for(let t=0;t<600;t++){const px=s.p.x,lunging=s.p.lunge>0;step(s,{attack:1});
      if(s.p.x!==px){assert(lunging,'he only moves during the step');moved+=Math.abs(s.p.x-px);assert(((e.x-s.p.x)*face)>=gap-1e-9||Math.abs(e.x-s.p.x)>=Math.abs(e.x-px),`${kind}: stepped inside ${gap}px`);assert(Math.sign(s.p.x-px)===face);}
      assert((e.x-s.p.x)*face>0,'never through');}
    // Scalie stands closer than the step will go, so against it the haymaker is thrown from where he is.
    if(kind==='scalie')assert.equal(moved,0);else assert(moved>0,`${kind}: follows the body he knocks back`);
  }
});
test('Clyde: committed means open. No walking, turning or bracing until the haymaker is spent; a jump or a blow ends it',()=>{
  // Brace is refused for the 14 committed ticks, then comes up by itself if Down is still held.
  const s=clean(3,1200);s.roster[3].combo=1;step(s,{attack:1});
  for(let t=1;t<=14;t++){step(s,{down:1});assert.equal(s.brace,false,`tick ${t}`);}
  step(s,{down:1});assert.equal(s.brace,true);
  // An enemy that lands its bite inside that window hurts him even with Down held; the same bite a moment later is braced.
  for(const [lead,hurt] of [[10,true],[40,false]]){
    const {s,e}=duel(3,'zed',{d:15,hp:99,mode:'wind',timer:lead});s.roster[3].combo=1;e.interrupted=true;
    step(s,{attack:1});step(s,{down:1},lead+2);assert.equal(s.roster[3].hp,hurt?3:4,`bite ${lead} ticks after the haymaker`);
  }
  // Jump cancels the rest of the step and the commitment.
  const j=clean(3,1200);j.roster[3].combo=1;step(j,{attack:1});step(j);step(j,{jump:1});assert(j.p.vy<0);assert.equal(j.p.lunge,0);assert.equal(j.p.commit,0);
  // Being hit cancels it too.
  const h=duel(3,'zed',{d:15,hp:99,mode:'wind',timer:2});h.s.roster[3].combo=1;h.e.interrupted=true;step(h.s,{attack:1});step(h.s,{},3);assert.equal(h.s.roster[3].hp,3);assert.equal(h.s.p.lunge,0);assert.equal(h.s.p.commit,0);
});
test('Clyde: heavy punches hit visibly harder than jabs, also deep into an exchange',()=>{
  const blow=(kind,second,o={})=>{const {s,e}=duel(3,kind,{d:C.TYPES[kind].w/2+8,hp:999,still:true,inv:1e9,...o});if(second)s.roster[3].combo=1;const x0=e.x,hp=e.hp;step(s,{attack:1});const kind_=e.hitKind;step(s,{},12);return {push:e.x-x0,dmg:hp-e.hp,kind:kind_};};
  for(const kind of ['rotter','zed','hunter','shriek','heavy']){const j=blow(kind,false),h=blow(kind,true);
    assert.equal(j.dmg,1);assert.equal(h.dmg,4);assert.equal(j.kind,'punch1');assert.equal(h.kind,'punch2');assert(h.push>j.push*2.5,`${kind}: haymaker ${h.push} vs jab ${j.push}`);}
  // Tenth punch of a continuous exchange with a Heavy: the haymaker still shoves, the jab barely registers.
  const {s,e}=duel(3,'heavy',{d:19,hp:999,still:true,inv:1e9});const pushes={punch1:[],punch2:[]};let x0=null,kind=null;
  for(let t=0;t<300;t++){const hp=e.hp,bx=e.x;step(s,{attack:1});if(e.hp<hp){if(kind)pushes[kind].push(bx-x0);x0=bx;kind=e.hitKind;}}
  assert(pushes.punch2.length>=5);for(const v of pushes.punch2.slice(1))assert(v>=1.2,`late haymaker shove ${v}`);for(const v of pushes.punch1.slice(1))assert(v<=.8,`late jab shove ${v}`);
});
test('Clyde: no stunlock. An interrupted wind-up is never interrupted twice running, and Heavy and Scalie warnings are never interrupted',()=>{
  for(const kind of ['rotter','zed','hunter','shriek']){
    const {s,e}=duel(3,kind,{d:14,hp:99,wait:0});let pm=e.mode,last='',strikes=0,stops=0,pips=0,cur=0;
    for(let t=0;t<1200;t++){e.hp=99;const hp=s.roster[3].hp;step(s,{attack:1});
      if(e.mode==='wind')cur++;
      if(pm==='wind'&&e.mode!=='wind'){const stopped=e.mode==='recover'&&e.interrupted&&e.strikeAt!==s.frame;
        if(stopped){assert.notEqual(last,'stopped',`${kind}: two wind-ups in a row were interrupted`);stops++;}else{strikes++;assert(cur>=20,`${kind} warning only ${cur} ticks`);}
        last=stopped?'stopped':'struck';cur=0;}
      if(s.roster[3].hp<hp)pips++;s.roster[3].hp=4;pm=e.mode;}
    assert(strikes>=5,`${kind} completed only ${strikes} attacks in 20 s`);assert(pips>=3,`${kind} landed only ${pips}`);
  }
  for(const kind of ['heavy','scalie']){const {s,e}=duel(3,kind,{d:C.TYPES[kind].w/2+8,hp:99,mode:'wind',timer:30,armor:0});s.roster[3].combo=1;const hp=s.roster[3].hp;
    step(s,{attack:1});assert.equal(e.mode,'wind');assert.equal(e.timer,29);step(s,{},29);assert.equal(e.mode,'recover');assert.equal(s.roster[3].hp,hp-2,'the punch he was warned about still lands');}
});

// ---------------------------------------------------------------- PHILIPPE
test('Philippe: a point-blank throw cannot be picked straight back up; the Alpha 1 loop is gone',()=>{
  // Alpha 1: 20 throws landed in 10 s without moving. Now the pipe tumbles past the target and stays there.
  const {s,e}=duel(2,'zed',{d:16,hp:999,still:true,inv:1e9});let landed=0;
  for(let t=0;t<600;t++){const hp=e.hp;step(s,{up:1,attack:t%2===0});if(e.hp<=hp-5)landed++;
    if(t===0){assert.equal(s.pipe.air,C.PIPE.air);assert(Math.abs(s.pipe.x-s.p.x)>13,'it does not land at his feet');}}
  assert.equal(landed,1);assert.equal(s.roster[2].pipe,false,'standing still never gets it back while it is reachable on foot');assert(s.pipe&&!s.pipe.air);
  // It cannot be caught in the air even if he is standing where it will land.
  const q=duel(2,'zed',{d:16,hp:999,still:true,inv:1e9});step(q.s,{up:1,attack:1});const tx=q.s.pipe.x;let got=-1;
  for(let t=1;t<200&&got<0;t++){step(q.s,Math.abs(q.s.p.x-tx)>2?{right:1}:{});if(q.s.roster[2].pipe)got=t;else if(q.s.pipe.air)assert.equal(q.s.roster[2].pipe,false);}
  assert(got>C.PIPE.air,`caught at tick ${got}`);assert(q.s.events.includes('pipe-pickup'));
  // And once it is back in his hand he cannot throw again at once.
  let again=-1;for(let t=1;t<100&&again<0;t++){step(q.s,{up:1,attack:t%2===0});if(q.s.events.includes('pipe-throw'))again=t;}
  assert(again>=C.PIPE.rearm,`threw again ${again} ticks after the pickup`);
});
test('Philippe: chasing the pipe as fast as the rules allow is never better than swinging it',()=>{
  // Open ground and a corner. The enemy never attacks, so this is the most favourable case for the thrower.
  for(const [name,x,d] of [['open ground',1200,16],['against the level end',C.LEVEL-40,16],['against the arena wall',scr(21,9)+30,-16]]){
    const face=Math.sign(d),{s,e}=duel(2,'heavy',{x,d,face,hp:9999,still:true,inv:1e9});if(x>scr(21,0)){s.checkIndex=2;s.bossLocked=name.includes('arena');s.camera=C.LEVEL-C.W;}
    const hits=[];let dmg=0;
    for(let t=0;t<1200;t++){const hp=e.hp;let i={};
      if(s.roster[2].pipe){const dir=Math.sign(e.x-s.p.x)||1;i=s.p.face!==dir?{[dir>0?'right':'left']:1}:{up:1,attack:t%2===0};}
      else if(s.pipe){const dx=s.pipe.x-s.p.x;i=Math.abs(dx)>3?{[dx>0?'right':'left']:1}:{};i.attack=t%2===0&&Math.abs(e.x-s.p.x)<20&&Math.sign(e.x-s.p.x)===s.p.face;}
      step(s,i);if(e.hp<=hp-5)hits.push(t);dmg+=hp-e.hp;}
    const gaps=hits.slice(1).map((t,k)=>t-hits[k]);
    assert(hits.length>=3,name+': the throw is still usable');assert(Math.min(...gaps)>=55,`${name}: throws ${Math.min(...gaps)} ticks apart`);
    assert(dmg*60/1200<=6.6,`${name}: ${dmg*60/1200} damage a second, the pipe swing does 6`);
  }
});
test('Philippe: a pipe that strikes someone always comes down inside the open stretch, on footing he can walk to',()=>{
  const cases=[];
  for(const [a,b] of C.SEGMENTS.slice(0,-1).map((q,i)=>[q[1],C.SEGMENTS[i+1][0]])){cases.push(['left lip of pit '+a,a-40,a-5,1]);cases.push(['right lip of pit '+a,b+40,b+5,-1]);cases.push(['across pit '+a,a-30,b+12,1]);}
  for(const [a,b,y] of [C.PLATS[0],C.PLATS[1],C.PLATS.find(p=>p[2]===104)]){cases.push([`platform end ${b}@${y}`,b-40,b-4,1,y]);cases.push([`platform start ${a}@${y}`,a+40,a+4,-1,y]);}
  cases.push(['level end',C.LEVEL-60,C.LEVEL-14,1,G,2]);cases.push(['level start',60,14,-1]);
  cases.push(['arena wall',scr(21,60),scr(21,24),-1,G,2,true]);cases.push(['arena exit side',C.LEVEL-70,C.LEVEL-28,1,G,2,true]);
  cases.push(['checkpoint wall',C.CHECKS[1].x+40,C.CHECKS[1].x-4,-1,G,1]);
  for(const [name,px,ex,face,y=G,check=0,lock=false] of cases)for(const close of [false,true]){
    const s=clean(2,close?ex-face*14:px,face,y),e=s.enemies.find(q=>q.kind==='zed');
    Object.assign(e,{alive:true,x:ex,y,ground:y,hp:99,max:99,wait:1e9,cycle:1e9,face:-face});s.checkIndex=check;s.bossLocked=lock;if(lock)s.camera=C.LEVEL-C.W;
    step(s);if(!s.p.on)continue;
    step(s,{up:1,attack:1});let n=0;while(!s.pipe&&n++<60)step(s);
    assert(s.pipe&&s.pipe.air>0,name+': it hit');assert.equal(e.hp,94);
    const lim=C.bounds(s),q=s.pipe;
    assert(q.x>=lim.left&&q.x<=lim.right,`${name}: landed outside the open stretch (${q.x})`);assert(C.groundAt(q.x),`${name}: landed over a pit (${q.x})`);
    assert(q.y===y||q.y===G&&!C.PLATS.some(([a,b,py])=>py===y&&q.x>=a&&q.x<=b),`${name}: wrong height ${q.y}`);
    step(s,{},C.PIPE.air);assert.equal(s.pipe.air,0);assert(s.events.includes('pipe-land'));
    // Walk to it, jumping only where a pit is in the way. He must have it again well inside the three-second guarantee.
    let t=0;for(;t<170&&!s.roster[2].pipe;t++){const dx=s.pipe.x-s.p.x,dir=dx>0?1:-1,ahead=s.p.x+dir*10;
      step(s,Math.abs(dx)<2?{}:{[dir>0?'right':'left']:1,jump:s.p.on&&s.p.y===G&&!C.groundAt(ahead)&&Math.abs(dx)>12,down:false});}
    assert.equal(s.roster[2].pipe,true,`${name}${close?' point-blank':''}: could not walk to the pipe at ${q.x},${q.y} from ${s.p.x},${s.p.y}`);
  }
});
test('Philippe: a hit across a closed gate still returns the pipe to his side; a miss keeps the three-second guarantee',()=>{
  const s=clean(2,0);s.stashes[0].taken=s.stashes[1].taken=false;const gate=C.bounds(s).right,e=s.enemies.find(q=>q.kind==='zed');
  Object.assign(s.p,{x:gate-30});s.camera=Math.round(s.p.x-105);Object.assign(e,{alive:true,x:gate+24,y:G,ground:G,hp:99,max:99,wait:1e9,cycle:1e9});
  step(s,{up:1,attack:1});while(!s.pipe)step(s);assert.equal(e.hp,94);assert(s.pipe.x<=gate&&s.pipe.x>=gate-4);
  step(s,{right:1},80);assert.equal(s.roster[2].pipe,true);
  // A miss that comes down behind a closed gate, the checkpoint wall or the arena door is still returned within three seconds of landing.
  for(const [name,x,face,set] of [['stash gate',C.CHECKS[1].at-12,1,m=>{m.stashes[0].taken=m.stashes[1].taken=false;}],['checkpoint wall',C.CHECKS[1].x,-1,m=>{m.checkIndex=1;}],['arena door',scr(21,25),-1,m=>{m.checkIndex=2;m.bossLocked=true;}]]){
    const m=clean(2,x,face);set(m);step(m,{up:1,attack:1});assert.equal(m.roster[2].pipe,false);step(m,{},39);assert(m.pipe&&!m.pipe.air,name);
    const lim=C.bounds(m);assert(m.pipe.x<lim.left||m.pipe.x>lim.right,name+': the miss really is out of reach');
    step(m,{},181);assert.equal(m.roster[2].pipe,true,name);assert.equal(m.pipe,null);}
});
test('Philippe: the long throw is as strong as before and his bare hands still work while the pipe is out',()=>{
  const {s,e}=duel(2,'heavy',{d:110,hp:99,still:true,inv:1e9});step(s,{up:1,attack:1});assert.equal(s.shots[0].damage,5);
  let t=1;while(e.hp===99&&t++<60)step(s);assert.equal(e.hp,94);assert.equal(e.hitKind,'pipe-throw');assert(t>=22&&t<=26,`flight ${t}`);
  const z=duel(2,'zed',{d:12,hp:99,still:true,inv:1e9});z.s.roster[2].pipe=false;z.s.pipe={x:z.s.p.x-60,y:G,age:0,air:0};
  step(z.s,{attack:1});assert.equal(z.e.hp,98);assert.equal(z.e.hitKind,'unarmed');step(z.s,{},19);step(z.s,{attack:1});assert.equal(z.e.hp,97);
});

// ---------------------------------------------------------------- SCALIE
// The fight is entered through the door and Scalie runs its own clock. Nothing about the boss is set by hand.
function untilHunch(s,boss,inp){let n=0;while(boss.mode!=='hunch'&&n++<900)step(s,inp(s,boss));assert.equal(boss.mode,'hunch');assert(s.events.includes('cue-scalie'));}
test('Scalie: Croc breaks the regeneration with two planted rounds fired on the warning',()=>{
  const {s,boss}=arena(1);untilHunch(s,boss,()=>({}));
  const armor=boss.armor,r=s.roster[1];assert.equal(r.mag,5);let broke=-1,fired=0,x0=boss.x;
  for(let t=0;t<60&&broke<0;t++){step(s,{attack:1});fired+=shotsFired(s);if(s.events.includes('hunch-break'))broke=t;}
  assert(broke>=0&&broke<40,`broken ${broke} ticks into the warning`);assert.equal(fired>=2&&fired<=4,true,`rounds ${fired}`);
  assert.equal(boss.mode,'recover');step(s,{},70);assert(boss.armor<=armor,'no plates grew back');
  // Left alone, the same hunch gives it six plates back.
  const q=arena(1);untilHunch(q.s,q.boss,(s,b)=>({attack:b.armor>4}));const a0=q.boss.armor;assert(a0<=4);
  let n=0;while(q.boss.mode==='hunch'&&n++<70)step(q.s);assert.equal(n,60,'the warning lasts a full second');assert.equal(q.boss.armor,Math.min(q.boss.maxArmor,a0+6));
});
test('Scalie: walking fire is the less efficient way to break the hunch, and one round is never enough',()=>{
  const need=inp=>{const {s,boss}=arena(1,scr(21,60));untilHunch(s,boss,()=>({}));let fired=0;
    for(let t=0;t<60&&boss.mode==='hunch';t++){step(s,inp(t));fired+=shotsFired(s);}return {broke:boss.mode==='recover'&&boss.hunchDamage>=3,fired};};
  const planted=need(()=>({attack:1})),one=need(t=>({attack:t===0})),walk=need(t=>({attack:1,left:1}));
  assert.equal(planted.broke,true);assert.equal(one.broke,false);assert.equal(one.fired,1);
  assert(!walk.broke||walk.fired>=3,'walking fire needs at least three rounds');
});
test('Scalie: a broken hunch throws it back visibly even at the end of a long exchange of blows',()=>{
  // Diego meets it at the door and never stops swinging. By the hunch its poise is fully loaded; Alpha 1 moved it under a pixel here.
  for(const who of [0,2,3,1]){
    const {s,boss}=arena(who,scr(21,who===1?20:70));let brokeAt=-1,x0=0,load=0,pre=[];
    for(let t=0;t<1500&&brokeAt<0;t++){const bx=boss.x,l=boss.kbLoad,hp=s.roster[who].hp;
      const dx=boss.x-s.p.x,face=Math.sign(dx)||1,reach=who===1?90:who===2?30:who===3?24:26;
      step(s,s.p.face!==face?{[face>0?'right':'left']:1}:Math.abs(dx)>reach?{[face>0?'right':'left']:1}:{attack:1});
      s.roster[who].hp=C.ROSTER[who].hp;
      if(s.events.includes('hunch-break')){brokeAt=t;x0=bx;load=l;}}
    assert(brokeAt>=0,C.ROSTER[who].name+' breaks a hunch in a straight fight');
    const dir=Math.sign(boss.x-x0)||boss.hitDir;step(s,{},10);const moved=Math.abs(boss.x-x0);
    assert(moved>=3,`${C.ROSTER[who].name}: break stagger ${moved.toFixed(2)}px with poise load ${load.toFixed(1)}`);
    assert(boss.x>=scr(21,22)&&boss.x<=C.LEVEL-26,'still inside the arena');assert.equal(boss.mode,'recover');
  }
});
test('Scalie: warnings stay fair. The punch is shown for at least 24 ticks and the hunch for 60, on screen, every time',()=>{
  for(let who=0;who<4;who++){const {s,boss}=arena(who,scr(21,80));let pm=boss.mode,cur=0,winds=0;
    for(let t=0;t<3000&&boss.alive;t++){const hp=s.roster[who].hp;step(s,{attack:t%3===0});
      if(boss.mode==='wind'){cur++;assert(boss.x>=s.camera&&boss.x<s.camera+C.W);}
      if(pm==='wind'&&boss.mode!=='wind'){winds++;assert(cur>=24,`punch warning ${cur}`);cur=0;}
      if(s.roster[who].hp<hp)assert.equal(boss.strikeAt,s.frame,'he is only ever hurt on the tick the shown punch lands');
      s.roster[who].hp=C.ROSTER[who].hp;pm=boss.mode;}
    assert(winds>=3);}
});

// ---------------------------------------------------------------- FLOW
test('Flow: a switch or a death clears the step; health is separate; checkpoints refresh specials only',()=>{
  const s=clean(3,1200);s.roster[3].combo=1;step(s,{attack:1});step(s);assert(s.p.lunge>0);
  step(s,{start:1});step(s,{});step(s,{left:1});step(s,{});step(s,{start:1});step(s,{});assert.equal(s.active,2);assert.equal(s.p.lunge,0);assert.equal(s.p.commit,0);
  const x=s.p.x;step(s,{},10);assert.equal(s.p.x,x,'the next survivor does not inherit the step');
  // Croc dies mid-reload; the others are untouched and he stays dead.
  const {s:d,e}=duel(1,'zed',{d:14,hp:99,wait:0});d.roster[1].hp=1;step(d,{attack:1},45);assert(d.roster[1].reload>0);
  let n=0;while(d.mode==='play'&&n++<300)step(d);assert.equal(d.mode,'death');step(d,{},61);assert.equal(d.mode,'pause');assert.equal(d.roster[1].dead,true);
  assert.deepEqual([0,2,3].map(i=>d.roster[i].hp),[4,5,4]);step(d,{start:1});step(d,{});assert.equal(d.mode,'play');assert.notEqual(d.active,1);
  // Checkpoint: Triage and the ultimate come back, health does not.
  const c=clean(0,C.CHECKS[2].at-20);c.checkIndex=1;c.roster[0].hp=2;c.roster[0].triageUsed=true;c.roster[1].ultUsed=true;c.roster[1].mag=2;
  step(c,{right:1},30);assert.equal(c.checkIndex,2);assert.equal(c.roster[0].hp,2);assert.equal(c.roster[0].triageUsed,false);assert.equal(c.roster[1].ultUsed,false);assert.equal(c.roster[1].mag,2,'a checkpoint is not a reload');
});
test('Determinism: the same inputs give the same run, tick for tick, through every new mechanic',()=>{
  const run=()=>{const out=[];for(let who=0;who<4;who++){const {s}=arena(who,scr(21,60));for(let t=0;t<900&&s.mode==='play';t++){step(s,{attack:t%3!==0,up:t%97===5,right:t%40<12,left:t%40>30,jump:t%61===0,down:t%53>45});if(t%30===0)out.push(JSON.stringify(C.textState(s)));}}return out;};
  assert.deepEqual(run(),run());
});
