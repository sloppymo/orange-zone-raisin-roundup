/* Original Orange Zone arcade adaptation. Core runs in Node or browser. */
(function(root,factory){const api=factory();if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.OrangeCore=api;})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
// One simulation and one set of combat rules. build() with no argument is Level 1 exactly as authored.
// build(stage) swaps in another level's ground, roster and hooks: see src/freight-core.js.
const stages={},own=s=>s&&stages[s.stage]||base;
function build(stage){
const W=256,H=224,HUD=32,PLAY=192,LEVEL=stage?stage.level:5888,ARENA=LEVEL/W;
const BOSS=stage?stage.boss:"scalie",BIG=k=>k==="heavy"||k==="scalie"||k==="conductor";
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ROSTER=[
 {name:"DIEGO",full:"DIEGO",role:"FIELD MEDIC",hp:4,speed:1.50,jump:3.70,reach:20,damage:2,cool:15,color:"#5c94fc"},
 {name:"CROC",full:"CROC JOHNNY",role:"VETERAN",hp:4,speed:.75,jump:3.04,reach:0,damage:1,cool:0,color:"#5e8e3e"},
 {name:"PHIL",full:"PHILIPPE",role:"DIPLOMAT",hp:5,speed:1.10,jump:3.40,reach:28,damage:2,cool:20,color:"#b46cde"},
 {name:"CLYDE",full:"CLYDE MAX GAINES",role:"FARMER",hp:4,speed:.9,jump:3.22,reach:18,damage:2,cool:20,color:"#d89038"}
];
const GROUND=152;
// Grounded Down uses the existing D-pad. A fresh press grants six simulation
// ticks to parry; releasing, jumping, attacking or climbing ends the window.
// Holding guard passively drains 1 cell after 48 ticks, then 1 per 40 ticks.
const DEFENSE={window:6,rearm:24,stagger:32,inv:12,capacity:[3,3,3,4],rechargeGap:45,drainAfter:48,drainEvery:40};
const HURT={lock:16,vx:2.0,vy:-1.8,inv:42};
const HOLDS={rotter:[0,12,0,16],zed:[0,14,0,12],hunter:[0,16,8],heavy:[0,18],shriek:[0,10],scalie:[0,14,20],...(stage&&stage.holds)};
const PURSUIT_SPEED={rotter:1.0,zed:1.15,hunter:1.3,shriek:1.0,...(stage&&stage.pursuit)};
const DUEL={near:100,gap:14,guardWind:26,exhausted:40,shed:34,tailWind:26,tailGap:16,tailRecover:32,followGap:14,followRecover:16,reboundGap:16,reboundWind:26,reboundRecover:80,waveCool:180,waveSpeed:2.6};
const screen=(n,x)=> (n-1)*256+x;
// Holes in the ground: [screen, first px, width]. 24 px is the widest anybody has to clear: it leaves Croc, the shortest jumper,
// six pixels of take-off from a standstill and eight at a run. The first one is narrow and teaches; two pairs leave a landing 34 px wide.
const PITS=(stage?stage.pits:[[3,98,20],[5,62,22],[6,222,24],[9,118,24],[9,176,24],[11,248,24],[15,14,22],[16,50,24],[18,138,24],[19,94,24],[21,60,24],[21,118,24]])
 .map(([n,x,w])=>[screen(n,x),screen(n,x)+w]);
const SEGMENTS=[0,...PITS.map(p=>p[1])].map((a,i)=>[a,i<PITS.length?PITS[i][0]:LEVEL,GROUND]);
const PLATS=[];
const LADDERS=[];
function platform(n,a,b,y){PLATS.push([screen(n,a),screen(n,b),y]);}
function ladder(n,x,top,bottom=GROUND){LADDERS.push({x:screen(n,x),top,bottom});}
// Heights are chosen for reach and for fairness: 128 is one hop for everybody, 116 is direct for Diego and Philippe and a
// second step for Croc and Clyde, 104 is a ladder or a second step. Nothing stands 24 px above a Heavy or Scalie: from there
// a rifle could reach them and they could never answer.
if(stage)stage.layout(platform,ladder,ARENA);else{
for(const n of [2,3,5,7,16,18]){platform(n,104,147,128);platform(n,170,220,116);}
platform(4,95,193,128);ladder(4,105,128);
platform(6,88,188,128);
platform(9,26,134,128);
platform(10,26,118,128);platform(10,128,227,104);ladder(10,214,104);
platform(11,36,132,104);ladder(11,50,104);
platform(12,60,200,128);
platform(13,26,227,128);platform(13,79,205,104);ladder(13,100,104);ladder(13,202,104);
platform(14,26,227,128);
platform(15,66,126,128);platform(15,140,227,104);ladder(15,152,104);
platform(17,90,210,104);ladder(17,104,104);
platform(19,20,236,104);ladder(19,44,104);ladder(19,213,104);
platform(20,40,90,128);platform(20,104,154,116);
// The last stash stands on a two-step podium: the low step is inside Scalie's reach, the top is out of it both ways.
platform(ARENA,138,214,140);platform(ARENA,156,200,116);
}
const FLOORS=SEGMENTS.concat(PLATS).map(([a,b,y])=>({a,b,y,ground:y===GROUND}));
const STASHES=stage?stage.stashes(screen,ARENA):[{x:screen(4,146),y:116},{x:screen(13,167),y:92},{x:screen(ARENA,178),y:104}];
const CHECKS=stage?stage.checks(screen):[{x:24,at:0,gate:0},{x:screen(8,24),at:screen(8,24),gate:1},{x:screen(16,24),at:screen(16,24),gate:2}];
// Eight one-time arrivals per raid, four from scenery and four from the rear screen, not an endless random spawn
// loop. They are set where standing still or backing up is the comfortable thing to do: behind a lip, behind a fight, behind
// the last jump. No boss, checkpoint, door or pit spawns.
const AMBUSH={reveal:32,linger:24,grace:26,pursuit:1.3,edgeWarn:18,edgeSpeed:2.4,edgeLinger:110,slots:stage?stage.ambush(screen):[
 {at:screen(6,90),kind:"zed"},
 {at:screen(10,124),kind:"hunter"},
 {at:screen(19,184),kind:"zed"},
 {at:screen(21,206),kind:"hunter"},
 {at:screen(12,174),kind:"zed",edge:true},
 {at:screen(20,168),kind:"hunter",edge:true},
 {at:screen(9,36),kind:"zed",edge:true},
 {at:screen(14,112),kind:"hunter",edge:true}
]};
const ENEMY_SEEDS=[];
function spawn(n,kind,x,y=GROUND){ENEMY_SEEDS.push([kind,screen(n,x),y]);}
if(stage)stage.seeds(spawn,ARENA);else{
// The yard: one new idea per screen, then the first crowd.
spawn(2,"rotter",112);spawn(2,"rotter",211);           // a slow body on open ground, twice
spawn(3,"zed",192);                                    // the first thrower: his ribs cross the gap, so read one, then jump
spawn(4,"rotter",172,128);spawn(4,"zed",226);          // raisins upstairs, ribs down the hallway
spawn(5,"rotter",124);spawn(5,"zed",196);              // a body on the far lip and a thrower behind him: clear the landing first
spawn(6,"hunter",152);                                 // the first Hunter, with a hole at his back: being hit here has a price
spawn(7,"rotter",128);spawn(7,"zed",148);spawn(7,"zed",196,116);   // a close pair under the first thrower on a roof
// The silos: every screen has two lanes and a different reason to pick one.
spawn(9,"zed",240);                                    // two holes, a narrow island and ribs coming across it
spawn(10,"zed",84,128);spawn(10,"rotter",150);spawn(10,"shriek",186,104);   // a thrower on the pipe, then the first Shrieker above a fight
spawn(11,"heavy",176);                                 // open floor, nothing to snipe from
spawn(13,"hunter",136);spawn(13,"shriek",186,104);     // the Hunter leaps through the pipe walk; the Shrieker sits on the raisins
spawn(14,"rotter",150);spawn(14,"zed",208,128);        // low road is a brawl, high road is a firing line
spawn(15,"hunter",132);spawn(15,"zed",196);            // a hole at the door, and a Hunter who watches people jump it
// The barn: known pieces, less room.
spawn(16,"rotter",166);for(const x of [184,202])spawn(16,"zed",x);        // the mob at the door throws at the landing
spawn(17,"heavy",164);spawn(17,"shriek",184,104);      // silence the loft first, or fight the Heavy weakened
spawn(18,"zed",206,116);                               // the high fruit has an owner, and he can reach both sides of the hole
spawn(19,"rotter",150,104);spawn(19,"hunter",176);     // a guarded meal upstairs; below, a hole with a Hunter on the far side
spawn(20,"shriek",130,116);spawn(20,"hunter",182);spawn(20,"zed",228);   // everything small at once
for(const x of [172,190])spawn(21,"rotter",x);spawn(21,"zed",214);        // broken floor: two holes and an island in range of a thrower
spawn(ARENA,"scalie",132);
// Encounter50: preserve every prior foe and its ID, both gate fights, Scalie and the eight one-time ambush slots.
// Fill the long walk-ins and post-fight travel with 13 authored bodies; no enemy starts on a landing or checkpoint.
spawn(1,"rotter",160); spawn(3,"rotter",52); spawn(4,"zed",52);
spawn(6,"rotter",44); spawn(8,"zed",216); spawn(9,"rotter",80);
spawn(12,"rotter",116); spawn(12,"zed",232); spawn(14,"rotter",40);
spawn(18,"rotter",64); spawn(19,"rotter",44); spawn(20,"zed",32); spawn(22,"hunter",156);
}
// Endless Raid. A call-up is three foes, one for each part of the farm, and each one turns a known encounter into a new question.
// Rounds 2 to 7 add the first six in order, so the quiet screens fill up one by one. From round 8 the raid draws a different
// hand from all twelve every round, instead of repeating one line-up with more health. The same round is always the same raid.
// Never another gate Heavy or boss; Hunters only on open ground, clear of the pits.
const CALL_UPS=stage?[]:[
 [[6,"zed",196],[12,"zed",186],[18,"rotter",84]],
 [[3,"rotter",158],[14,"shriek",112,128],[17,"rotter",60]],
 [[2,"zed",242],[10,"hunter",84],[21,"shriek",156]],
 [[5,"hunter",228],[15,"rotter",162],[19,"shriek",190,104]],
 [[7,"shriek",177,116],[13,"zed",60,128],[18,"zed",212]],
 [[4,"hunter",128],[8,"hunter",190],[22,"hunter",176]],
 [[3,"shriek",190,116],[11,"shriek",92,104],[16,"shriek",204,116]],
 [[2,"hunter",172],[12,"hunter",136],[21,"hunter",234]],
 [[5,"zed",214],[14,"zed",166,128],[22,"zed",206]],
 [[6,"rotter",116],[8,"rotter",164],[19,"rotter",66]],
 [[4,"zed",146,128],[10,"zed",56,128],[18,"rotter",112]],
 [[7,"rotter",92],[15,"shriek",192,104],[20,"rotter",84]]
].map(trio=>trio.map(([n,k,x,y=GROUND])=>[k,screen(n,x),y]));
const roundNumber=r=>Math.max(1,Math.min(9999,Math.floor(Number(r)||1)));
function callUps(r){
 if(!CALL_UPS.length)return [];
 // Five and twelve share no factor: the hand is new every round for twelve rounds, then comes back tougher.
 const n=r<8?r-1:Math.min(9,6+Math.floor((r-7)/3)),first=r<8?0:(r-7)*5;
 return Array.from({length:n},(_,i)=>CALL_UPS[(first+i)%CALL_UPS.length]).flat();
}
function endlessHpBonus(r){return r<5?0:r<10?1:2;}
function endlessTempo(s){
 const r=s.endless?roundNumber(s.round):1;
 return {
  waitScale:r<=1?1:Math.max(0.5,1-(r-1)*0.05),
  windTrim:r<=1?0:Math.min(8,Math.floor((r-1)/2)),
  extraChain:r>=3?1:0,
  coolScale:r<=1?1:Math.max(0.55,1-(r-1)*0.04)
 };
}
function raidEnemies(opts){
 const r=opts.endless?roundNumber(opts.round):1;
 const e=ENEMY_SEEDS.concat(callUps(r)).map(newEnemy);
 // HP escalation is capped (+1 at round 5, +2 at round 10+); tempo, chains and curated company carry late Endless rounds.
 const hpBonus=endlessHpBonus(r);
 if(hpBonus)for(const x of e){const b=x.kind==="heavy"||x.kind==="scalie"?hpBonus*2:hpBonus;x.hp+=b;x.max+=b;}
 return e;
}
const PICKUPS=stage?stage.pickups(screen):[{kind:"fruit",x:screen(4,174),y:116},{kind:"fruit",x:screen(11,114),y:92},{kind:"cig",x:screen(15,50),y:140},{kind:"fruit",x:screen(18,196),y:104},{kind:"mre",x:screen(19,122),y:92}];
const TYPES={
 rotter:{hp:2,h:24,w:14,speed:.4,range:90,reach:12,wind:20,damage:1},
 zed:{hp:4,h:24,w:10,speed:.5,range:110,reach:16,wind:24,damage:1},
 hunter:{hp:3,h:20,w:12,speed:.65,range:120,reach:20,wind:36,damage:1},
 shriek:{hp:3,h:24,w:10,speed:.22,range:120,reach:22,wind:40,damage:1},
 heavy:{hp:12,h:32,w:18,speed:.3,range:110,reach:20,wind:48,damage:2},
 scalie:{hp:30,h:32,w:32,speed:.4,range:180,reach:24,wind:30,damage:2},
 ...(stage&&stage.types)
};
// Second attacks. These are deliberately narrow in range and long in warning:
// they add texture to an encounter without removing the original close punish.
const ENEMY_MOVES={
 rotter:{key:"scurry",wind:28,cool:170,min:16,max:40,vert:10,time:24,speed:1.1,height:14,damage:1,recover:32,wait:80},
 zed:{key:"rib",wind:32,cool:170,min:32,max:104,vert:12,speed:1.8,damage:1,recover:32,wait:80},
 hunter:{key:"rush",wind:26,cool:170,min:28,max:56,vert:10,time:18,speed:2.1,height:18,damage:1,recover:30,wait:80},
 heavy:{key:"charge",wind:56,cool:210,min:34,max:72,vert:8,time:36,speed:1.3,height:22,damage:2,recover:44,wait:82},
 shriek:{key:"gouge",wind:30,cool:230,max:34,damage:1,recover:38,wait:120},
 scalie:{key:"backhand",wind:34,cool:210,max:18,vert:18,damage:2,recover:54,wait:100},
 ...(stage&&stage.moves)
};
// Croc: five rounds, then a deterministic 1.8-second reload (1.1 with cigarettes); planted rounds hit harder and come faster.
// Range is set by the stance at the trigger pull: `life` is ticks of flight at 4.6 px, so planted rounds reach 128.8 px and walking rounds 92.
const SCALIE_CHARGE={key:"scalie-charge",wind:36,cool:115,min:38,max:175,vert:28,time:54,speed:3.1,height:15,damage:2,recover:62,wait:30};
const GUN={mag:5,planted:{gap:11,damage:2,life:28},moving:{gap:20,damage:1,life:20},reload:108,reloadCig:66};
// Croc's planted range is longer than any foe's eyesight, so gunfire is what they answer. Only his rounds do this, and every
// answer is an attack or stance they already had, with its full warning. alert: ticks a shot foe and its neighbours within
// `near` keep coming from up to `notice` px. weave: a Hunter's second dodge may follow the first this closely. guard: how long
// a Heavy sniped from beyond his own eyesight covers up before he charges.
const GUNFIRE={alert:180,near:64,notice:160,weave:24,guard:22};
// Clyde: a quick jab sets up a committed haymaker that carries him a few pixels forward. A lone punch is always the jab.
const PUNCH={jab:{damage:1,cool:10,reach:18,stun:10},hay:{damage:4,cool:30,reach:22,stun:16,step:[2,2,1,1],commit:14},chain:55};
// Philippe: a pipe that strikes someone tumbles on past them and cannot be caught until it lands.
const PIPE={bounce:26,air:36,rearm:24};
const COMBAT_PHYSICS={
 mass:{rotter:1.0,shriek:.65,hunter:.78,zed:.76,heavy:.39,scalie:.28,...(stage&&stage.mass)},
 armorScale:.50,
 weapon:{bullet:1.35,kick:2.15,unarmed:1.45,punch1:1.60,slash:2.35,pipe:3.20,"pipe-throw":4.10,punch2:4.30,pull:.22,ult:2.70},
 state:{idle:1.0,recover:1.0,wind:.34,hunch:.45,guard:.50,pounce:.55},
 classMax:{rotter:5.0,shriek:3.8,hunter:4.0,zed:4.0,heavy:2.4,scalie:1.8,...(stage&&stage.classMax)},
 decay:.60,stop:.08,walkHold:.16,windMax:1.05,poiseTicks:60,loadCap:4.5,deathScale:1.12,breakMin:1.5
};
function kbPoiseScale(load,weapon,wasMode,kind){
 if(load<=.01)return 1.0;
 if(weapon==="punch2"&&wasMode!=="wind"&&load<=1.9)return BIG(kind)?.72:.90;
 // A haymaker always shoves a standing body a little, even deep into an exchange. It never adds stun.
 if(weapon==="punch2"&&wasMode!=="wind")return BIG(kind)?.45:.50;
 if(load<1.7)return .55;
 if(load<3.1)return .25;
 return BIG(kind)?.18:0;
}
function applyKnockback(s,e,dir,weapon,wasArmored,wasMode,brokeHunch,isDeath,broke){
 if(!dir||s.knockback===false)return;
 const K=COMBAT_PHYSICS;
 const mass=e.kind==="scalie"?(wasArmored?K.mass.scalie*K.armorScale:K.mass.scalie):(K.mass[e.kind]||.75);
 const base=K.weapon[weapon]||1.8;
 const stMul=isDeath?K.deathScale:(brokeHunch?1.0:(K.state[wasMode]??1.0));
 const load=isDeath?0:(e.kbLoad||0);
 const poiseScale=isDeath||broke?1.0:kbPoiseScale(load,weapon,wasMode,e.kind);
 let v=base*mass*stMul*poiseScale;
 // A broken hunch or a shattered last plate staggers Scalie the same visible distance however many blows came first.
 if(broke&&!isDeath)v=Math.max(v,K.breakMin);
 if(!isDeath&&!broke&&wasMode==="wind"){
  const wCap=K.windMax*(e.kind==="heavy"?.46:e.kind==="scalie"?.42:e.kind==="conductor"?.3:e.kind==="shriek"?.62:1.0);
  v=Math.min(v,wCap);
 }
 const vmax=(K.classMax[e.kind]||4.5)*(isDeath?1.15:1.0);
 v=Math.min(v,vmax);
 e.hitDir=dir;e.hitKind=weapon;e.kbStrength=+v.toFixed(3);
 if(v>=K.stop){
  if(Math.sign(e.kbv||0)===dir)e.kbv=dir*Math.min(vmax,Math.max(Math.abs(e.kbv||0),v));
  else e.kbv=dir*v;
 }
 e.kbTick=s.frame;
 if(!isDeath&&weapon!=="pull"){
  const add=weapon==="punch2"?K.loadCap:base;
  e.kbLoad=Math.min(K.loadCap,load+add);
  e.kbPoise=K.poiseTicks;
 }
}
function clampEnemyX(s,e,nx,isKb){
 const t=TYPES[e.kind],prevX=e.x;
 for(const b of barriers(s)){
  const margin=e.kind==="heavy"?18:Math.max(10,Math.ceil(t.w/2)+4);
  if(prevX<=b.x)nx=Math.min(nx,Math.max(prevX,b.x-margin));
  else nx=Math.max(nx,Math.min(prevX,b.x+margin));
 }
 let lo=12,hi=LEVEL-12;
 if((e.kind==="scalie"||e.kind==="conductor")&&(s.bossLocked||prevX>=screen(ARENA,0))){lo=screen(ARENA,22);hi=LEVEL-26;}
 const cpLo=CHECKS[s.checkIndex].x-6;
 if(prevX>=cpLo)lo=Math.max(lo,cpLo);
 nx=clamp(nx,lo,hi);
 if(e.ground===GROUND){
  const seg=SEGMENTS.find(([a,b])=>prevX>=a&&prevX<b);
  if(seg){
   const pad=isKb?2:0;
   if(isKb||e.mode!=="pounce")nx=clamp(nx,Math.min(prevX,seg[0]+pad),Math.max(prevX,seg[1]-1-pad));
  }else if(isKb||e.mode!=="pounce"){
   if(!groundAt(nx))return prevX;
  }
 }else{
  const pl=PLATS.find(([a,b,y])=>y===e.ground&&prevX>=a&&prevX<=b);
  if(pl){
   const pad=isKb?2:0;
   if(isKb||e.mode!=="pounce")nx=clamp(nx,Math.min(prevX,pl[0]+pad),Math.max(prevX,pl[1]-pad));
  }else if(isKb||e.mode!=="pounce"){
   if(!PLATS.some(([a,b,y])=>y===e.ground&&nx>=a&&nx<=b))return prevX;
  }
 }
 return nx;
}
function barriers(s){
 if(stage)return stage.barriers(s,kit);
 const bs=[];
 if(count(s)<1)bs.push({x:CHECKS[1].at-12,msg:"FIND THE FARMHOUSE STASH",kind:"stash"});
 if(count(s)<2)bs.push({x:CHECKS[2].at-12,msg:"FIND THE SILO STASH",kind:"stash"});
 for(const n of [11,17]){const e=s.enemies.find(q=>q.kind==="heavy"&&Math.floor(q.home/256)+1===n);if(e?.alive)bs.push({x:screen(n,232),msg:"DEFEAT THE HEAVY",kind:"heavy",enemyId:e.id});}
 return bs.sort((a,b)=>a.x-b.x);
}
function bounds(s){
 const left=Math.max(9,CHECKS[s.checkIndex].x-10,s.bossLocked?screen(ARENA,9):0);
 const gate=barriers(s).find(b=>b.x>=left);
 return {left,right:gate?gate.x:LEVEL-9,gate};
}
function groundAt(x){return SEGMENTS.some(([a,b])=>x>=a&&x<b);}
const footing=(x,y)=>FLOORS.some(f=>f.y===y&&x>=f.a&&x<=f.b);
function onFloor(x){return SEGMENTS.find(([a,b])=>x>=a&&x<b);}
function newEnemy([kind,x,y],i){return {id:i,kind,x,y,ground:y,vx:0,vy:0,face:-1,hp:TYPES[kind].hp,max:TYPES[kind].hp,armor:kind==="scalie"?12:0,maxArmor:kind==="scalie"?12:0,evade:kind==="hunter"?2:0,home:x,timer:0,mode:"idle",wait:45+i%19,cycle:240,moveCool:50+(i*37)%90,hit:0,stun:0,alive:true,hunchDamage:0,kbv:0,kbLoad:0,kbPoise:0,kbTick:-1,alertUntil:0,answerUntil:0,chargeCool:0,wovenAt:-999,coverAt:0,longRun:false,hitDir:0,hitKind:"",kbStrength:0,commitNo:0,windTotal:0,windHold:0,chainStep:0,followPending:false,passed:false,passedTriggered:false,interceptCool:0,backoffAt:-999,rousedUntil:0,pounceTo:null,reboundPending:false,reboundUsed:false,wavePending:false,waveCool:0};}
function enemyMove(kind){return ENEMY_MOVES[kind];}
function activeMove(e){return e.attackKind===SCALIE_CHARGE.key?SCALIE_CHARGE:enemyMove(e.kind);}
const committed=e=>e.mode==="wind"||e.mode==="rush"||e.mode==="pounce";
const alerted=(s,e)=>e.alertUntil>s.frame,answering=(s,e)=>e.answerUntil>s.frame;
const isLightMelee=e=>(e.kind==="rotter"||e.kind==="zed"||e.kind==="hunter")&&e.attackKind!=="rib";
function hearGunfire(s,e){
 if(GUNFIRE.alert)for(const q of s.enemies)if(q.alive&&q.ground===e.ground&&Math.abs(q.x-e.x)<=GUNFIRE.near)q.alertUntil=s.frame+GUNFIRE.alert;
}
function closeRisk(s,e){return Math.abs(e.x-s.p.x)<=DUEL.near&&Math.abs(e.y-s.p.y)<=54;}
function allowCommit(s,e,key=""){
 // While one foe makes a long run at the shooter, from its first warning tick, nothing else starts an attack.
 if(s.enemies.some(q=>q!==e&&q.alive&&q.longRun&&committed(q)))return false;
 if(!closeRisk(s,e))return true;
 if(s.commitGapUntil>s.frame){
  // Rib plus light ground melee can overlap even during the post-commit beat.
  if(key!=="rib"&&!(e.kind==="rotter"||e.kind==="zed"||e.kind==="hunter"))return false;
 }
 const blockers=s.enemies.filter(q=>q!==e&&q.alive&&closeRisk(s,q)&&committed(q));
 if(!blockers.length)return true;
 // Allow a Zed rib lob to overlap with one light ground melee attack (and vice versa), never heavy/scalie or two ribs.
 if(key==="rib")return blockers.every(q=>isLightMelee(q));
 const selfLight=(e.kind==="rotter"||e.kind==="zed"||e.kind==="hunter")&&key!=="rib";
 return selfLight&&blockers.every(q=>q.attackKind==="rib");
}
function holdFor(e){
 const pat=HOLDS[e.kind];if(!pat||!pat.length)return 0;
 return pat[(e.commitNo-1)%pat.length]||0;
}
function startWind(s,e,key,baseTicks,useHold=true){
 const tempo=endlessTempo(s),floor=e.kind==="rotter"&&!key?20:24;
 e.commitNo=(e.commitNo||0)+1;
 const hold=useHold?holdFor(e):0;
 const trimmed=Math.max(floor,baseTicks-tempo.windTrim);
 e.mode="wind";e.attackKind=key;e.windHold=hold;e.windTotal=trimmed+hold;e.timer=e.windTotal;e.vx=0;e.mob=false;e.strikeSpan=0;
}
// A leap is 38 ticks from floor to floor. Aim it at `to`, but always at footing: a Hunter never chooses to jump into a hole.
const LEAP=38;
function leapSpeed(e,to){
 if(!footing(to,e.ground)){
  const lips=FLOORS.filter(f=>f.y===e.ground).flatMap(f=>[f.a+8,f.b-8]).sort((a,b)=>Math.abs(a-to)-Math.abs(b-to));to=lips[0]??e.x;
 }
 return (to-e.x)/LEAP;
}
function fallAway(s,e){ // struck out of the air over a hole: it goes down it
 e.alive=false;e.hp=0;e.vx=0;e.kbv=0;e.mode="recover";e.deathAt=s.frame;s.score+=100;s.events.push("enemy-death");
}
function openHeavy(s,e){
 const recovery=e.mode==="recover"?Math.max(e.timer||0,DUEL.exhausted):DUEL.exhausted;
 e.exhaustedUntil=s.frame+recovery;
 e.mode="recover";e.timer=recovery;e.wait=Math.max(e.wait,30);e.vx=0;e.guardHits=0;e.attackKind="";e.strike="";delete e.strikeAt;
}
function beginSpecialWind(s,e,key,ticks,useHold=true){
 startWind(s,e,key,ticks,useHold);e.face=Math.sign(s.p.x-e.x)||e.face;
 s.events.push(key==="tail"?"cue-scalie-punch":"cue-"+e.kind,"enemy-move-"+key);
}
function canEnemyMove(s,e,dist,vertical){
 const m=enemyMove(e.kind);
 const answer=answering(s,e);
 if(!m||e.wait!==0||e.moveCool>0&&!answer||!allowCommit(s,e,m.key))return false;
 if(answer&&s.enemies.some(q=>q!==e&&q.alive&&committed(q)))return false;
 if(e.kind==="shriek")return s.p.y<e.y-2&&s.p.y>e.y-54&&dist<=m.max;
 // Raised Zeds can lob arcing ribs down at the lane below.
 if(m.key==="rib"&&e.ground<GROUND-1&&s.p.y>e.y+8&&dist>=28&&dist<=145)return true;
 if(vertical>m.vert)return false;
 if(e.kind==="scalie")return dist<=m.max;
 return dist>=m.min&&dist<=(answer?GUNFIRE.notice:m.max);
}
function beginEnemyMove(s,e,m){
 const tempo=endlessTempo(s);
 const base=e.kind==="scalie"&&e.shed?Math.max(24,m.wind-4):m.wind;
 startWind(s,e,m.key,base,m.key!=="scurry");
 e.moveCool=Math.round(m.cool*tempo.coolScale);
 e.longRun=answering(s,e);
 s.event=e.kind==="scalie"?"cue-scalie-punch":"cue-"+e.kind;
 s.events.push(s.event,"enemy-move-"+m.key);
 if(stage&&stage.cue)stage.cue(s,e,m.key);
}
function finishEnemyMove(s,e,m,dist,vertical){
 const p=s.p,tempo=endlessTempo(s);
 e.interrupted=false;e.kbLoad=0;e.kbPoise=0;e.wait=Math.round(m.wait*tempo.waitScale);
 if(stage&&stage.release&&stage.release(s,e,m,dist,kit))return;
 if(m.key==="rib"){
  e.mode="recover";e.timer=m.recover;e.vx=0;e.strikeAt=s.frame;e.strike="rib-throw";e.strikeSpan=m.recover;
  const startY=e.y-15,raised=e.ground<GROUND-1&&p.y>e.y+8;
  const q={x:e.x+e.face*9,y:startY,v:e.face*m.speed,damage:m.damage,kind:"rib",t:raised?74:58,enemy:true,hit:[]};
  if(raised){
   const flight=clamp(dist/m.speed,24,68),g=0.07;
   q.vy=(p.y-12-startY-0.5*g*flight*flight)/flight;q.g=g;
  }
  s.shots.push(q);
  s.events.push("enemy-rib");return;
 }
 if(m.key==="gouge"||m.key==="backhand"){
  const connects=m.key==="gouge"?dist<25&&p.y<e.y-4&&p.y>e.y-54:dist<29&&vertical<20;
  if(connects&&hurt(s,e.x,m.damage,false,e))s.events.push("enemy-hit-"+m.key);
  e.mode="recover";e.timer=m.recover;e.vx=0;e.strikeAt=s.frame;e.strike=m.key;e.strikeSpan=m.recover;
  if(m.key==="backhand"&&e.shed&&e.parryAt!==s.frame){e.tailPending=true;e.timer=DUEL.tailGap;e.strikeSpan=DUEL.tailGap;}
  s.events.push("enemy-"+m.key);return;
 }
 e.mode="rush";e.timer=e.attackKind===SCALIE_CHARGE.key?m.time:e.longRun?Math.max(m.time,Math.ceil((dist-8)/m.speed)):m.time;e.vx=e.face*m.speed;e.moveHit=false;
 s.events.push("enemy-"+m.key);
}
function person(c){return {hp:c.hp,dead:false,mag:GUN.mag,burstShots:0,reload:0,bullet:0,chain:0,pipe:true,cooldown:0,triageUsed:false,guard:0,guardStamina:DEFENSE.capacity[ROSTER.indexOf(c)],guardRefillAt:0,combo:0,special:0,ultUsed:false,cig:false,tenacious:false,cast:0,castKind:""};}
// Normal raid only. Every pen holds a member of the original roster.
// A first strike breaks the boards outward. Waiting lets the inmate rush.
function farm(){
 const props=[];
 const add=(kind,n,x,y=GROUND,target=0)=>props.push({kind,x:screen(n,x),y,target:target&&screen(n,target),t:0});
 for(const [n,x] of [[1,160],[2,211],[4,52],[5,124],[7,148],[7,128],[12,116],[16,166],[16,202],[20,228],[21,190],[22,156]])add("pen",n,x);
 // Same penned Rotter, moved onto the Haywire pulley loft. Nothing new is spawned.
 add("pen",11,69,104);props.at(-1).from=screen(10,150);
 // Rush past the first board and the second starts rattling; breaking the first
 // from outside still gives the full warning on the forward Zed.
 props.find(b=>b.kind==="pen"&&b.x===screen(7,148)).after=screen(7,128);
 for(const [n,x,y] of [[2,201,116],[14,198,128],[20,142,116]])add("cache",n,x,y);
 for(const [n,x,y,to] of [[7,111,128,160],[10,65,128,168],[11,86,104,168],[17,124,104,166]])add("hoist",n,x,y,to);
 for(const [n,x] of [[18,80],[19,62],[20,180],[21,182],[22,76]])add("fall",n,x);
 props.find(b=>b.kind==="fall"&&b.x===screen(20,180)).pincer=screen(20,182);
 return {props,bridges:[],act:0,found:0};
}
const boarding=(s,e)=>e.pen&&!e.pen.broken;
function splinters(s,b){
 s.effects.push({k:"wood",x:b.x,y:b.y-10,t:22});
 s.events.push("timber");
}
function breakProp(s,b,early){
 b.broken=true;splinters(s,b);
 if(b.kind==="cache"){
  s.farm.found++;s.score+=500;s.bonus.push({kind:"fruit",x:b.x,y:b.y-12,taken:false});
  notify(s,"SECRET "+s.farm.found+"/3   +500",80);s.events.push("pickup");
 }else if(b.kind==="hoist"){
  b.t=27;s.events.push("creak");
 }else if(b.kind==="pen"){
  const e=s.enemies.find(q=>q.pen===b);
  if(!e||!e.alive)return;
  e.wait=early?36:0;e.moveCool=0;
  if(early){e.stun=32;e.mode="recover";e.timer=32;e.evade=0;}
  else s.events.push("groan-far");
 }
}
function strikeProp(s,x,y,dir,len){
 if(!s.farm)return;
 for(const b of s.farm.props){
  if(b.broken||b.kind==="fall"||Math.abs(y-(b.y-12))>12)continue;
  const d=(b.x-x)*dir;
  if(d>=-8&&d<=len+8)breakProp(s,b,true);
 }
}
function dropLoad(s,b){
 const x=b.target||b.x;
 splinters(s,{x,y:GROUND});s.events.push("land");
 for(const e of s.enemies){
  if(!e.alive||e.x<s.camera||e.x>=s.camera+W||e.kind==="scalie"||Math.abs(e.x-x)>34||e.y<96)continue;
  if(boarding(s,e))breakProp(s,e.pen,true);
  if(e.kind==="heavy")openHeavy(s,e);
  e.evade=0;hit(s,e,b.kind==="fall"?2:3,0,30,"pipe-throw");
 }
 // Loose rafters strike only the floor. A hop, guard or retreat works.
 if(b.kind==="fall"&&Math.abs(s.p.x-x)<19&&s.p.y>138&&!s.tag){
  if(s.p.attack||s.guardActive){s.events.push("block");s.score+=50;}
  else if(!s.p.hurtLock)hurt(s,s.p.x+s.p.face,1);
 }
}
function direct(s,input){
 const f=s.farm,p=s.p;
 if(!f.act){
  for(const b of f.props)if(b.kind==="pen"){
   const x=b.from||b.x;
   const e=s.enemies.find(q=>q.x===x&&q.alive&&q.home===x&&q.ground===GROUND);
   if(e){if(b.from){e.x=e.home=b.x;e.y=e.ground=b.y;}e.pen=b;}else b.broken=true;
  }
 }
 const act=p.x<screen(8,0)?1:p.x<screen(18,0)?2:3;
 if(act>f.act){
  f.act=act;f.title=115;s.events.push(act===3?"cue-scalie":"groan-far");
  notify(s,["","BREAK THE BOARDS FIRST","HIT THE LOFT PULLEYS","JUMP THE FALLING BEAMS"][act],110);
 }
 if(f.title)f.title--;
 if(f.finish){
  const left=--f.finish;
  if([80,62,42,20].includes(left)){
   const boss=s.enemies.find(e=>e.kind==="scalie");
   const x=boss.x+(LEVEL-38-boss.x)*(96-left)/76;
   splinters(s,{x,y:GROUND});s.effects.push({k:"dust",t:16,x,y:GROUND-8});
   if(left===20)s.events.push("scale-break");
  }
 }
 for(const b of f.props){
  if(b.kind==="pen"&&!b.broken){
   const rear=b.after&&f.props.find(q=>q.kind==="pen"&&q.x===b.after);
   const staged=!rear||rear.broken||p.x>=rear.x+8;
   const loft=!b.from||Math.abs(p.y-b.y)<18;
   if(!b.t&&staged&&loft&&Math.abs(p.x-b.x)<(b.from?44:b.x===160?88:108)){
    b.t=b.from?48:b.x===160?72:38+(b.x%19);s.events.push("creak");
   }
   if(b.t&&--b.t===0)breakProp(s,b,false);
  }
  if(b.kind==="fall"&&!b.broken&&!b.t&&b.x-p.x<(b.pincer?96:72)&&b.x-p.x>=24){
   b.t=56;s.events.push("beam");
   // The rafter creaks first. If the nearby Hunter has not promised an
   // attack yet, give the beam a 21-tick lead. Never cancel a live tell or
   // add a hit: the same beam can catch him instead of the player.
   if(b.pincer){const e=s.enemies.find(q=>q.kind==="hunter"&&q.home===b.pincer&&q.alive&&q.mode==="idle"&&Math.abs(q.x-b.x)<=48);if(e){e.wait=Math.max(e.wait,21);e.backoffAt=Math.max(e.backoffAt??-999,s.frame-70);}}
  }
  if((b.kind==="fall"||b.kind==="hoist")&&b.t&&--b.t===0){
   b.broken=true;dropLoad(s,b);
  }
 }
 // Two shortcut spans unroll from their elevated winches.
 for(const [n,a,end,y] of [[9,110,222,128],[21,36,151,128]]){
  const x=screen(n,a);
  if(input.down&&Math.abs(x-p.x)<15&&p.y<=130&&!f.bridges.some(q=>q.a===x)){
   f.bridges.push({a:x,b:screen(n,end),y});s.events.push("door-lock");notify(s,"CATWALK DOWN",60);
  }
 }
}
function newRun(index=0,day=12,opts={}){return {day,mode:"play",...(stage?{stage:stage.id}:{}),...(opts.endless?{endless:true,round:roundNumber(opts.round)}:{}),knockback:opts.knockback!==false,deathRecoil:opts.deathRecoil!==false,roster:ROSTER.map(person),active:index,cursor:index,p:{x:24,y:GROUND,vx:0,vy:0,face:1,on:true,inv:0,anim:0,attack:0,lunge:0,commit:0},checkIndex:0,camera:0,safeX:24,safeY:GROUND,tag:0,deathTimer:0,drag:0,weak:0,bossLocked:false,frame:0,elapsed:0,stashes:STASHES.map(s=>({...s,taken:false})),farm:opts.endless?null:stage?stage.farm(screen):farm(),enemies:raidEnemies(opts),ambushSlots:AMBUSH.slots.map(()=>"new"),ambush:null,shots:[],effects:[],pipe:null,bonus:PICKUPS.map(b=>({...b,taken:false})),score:0,notice:"FIND THREE RAISIN STASHES",noticeT:140,prev:{},gameOver:false,won:false,deathCount:0,event:"",events:[],bossWait:0};}
function create(day=12,opts={}){return {day,mode:"title",...(stage?{stage:stage.id}:{}),...(opts.endless?{endless:true,round:roundNumber(opts.round)}:{}),knockback:opts.knockback!==false,deathRecoil:opts.deathRecoil!==false,cursor:0,frame:0,prev:{},roster:ROSTER.map(person),active:0,event:""};}
function alive(s,i){return !!s.roster[i]&&!s.roster[i].dead&&s.roster[i].hp>0;}
function count(s){return s.stashes.filter(x=>x.taken).length;}
function moveCursor(s,dir){for(let j=1;j<=4;j++){let i=(s.cursor+4+dir*j)%4;if(alive(s,i)){s.cursor=i;break;}}}
function resetInPlace(s,index){const day=s.day||12,opts={knockback:s.knockback!==false,deathRecoil:s.deathRecoil!==false,endless:s.endless,round:s.round};for(const k of Object.keys(s))delete s[k];Object.assign(s,newRun(index,day,opts));}
function bark(s,who,text){s.bark={who,text:String(text).toUpperCase().slice(0,52),age:0};}
function notify(s,msg,t=105){s.notice=msg;s.noticeT=t;s.event=msg;
 const cue=msg.startsWith("RAISINS ")?"raisin":msg.startsWith("TRIAGE TEAM")?"triage":msg==="PIPE RECOVERED"?"pipe-pickup":msg==="RELOADING"?"reload":msg==="TOO QUIET..."||msg==="KNOCK KNOCK"||stage&&stage.checkNotes.includes(msg)?"checkpoint":msg.includes("+1 PIP")||msg.includes("FULL HEALTH")?"pickup":msg==="GET OVER HERE!"?"pull":"";
 if(cue)s.events?.push(cue);if(msg==="LET GOD SORT EM OUT!")bark(s,1,"LET GOD SORT 'EM OUT!");if(msg.startsWith("LOOK THERE!"))bark(s,2,"LOOK THERE!");if(msg==="TENACIOUS!")bark(s,3,msg);}
function enemyNear(s,e){return e.alive&&Math.abs(e.x-s.p.x)<240;}
function hit(s,e,amount,knock=0,stun=0,weapon="slash",owner=s.active){
 if(!e.alive||amount<=0||e.vault)return;
 if(boarding(s,e))breakProp(s,e.pen,true);
 const dir=Math.sign(knock)||Math.sign(e.x-s.p.x)||s.p.face||1;
 const shotAt=weapon==="bullet",weaving=shotAt&&s.frame-e.wovenAt<GUNFIRE.weave;if(shotAt)hearGunfire(s,e);
 if(e.kind==="hunter"&&e.evade>0&&(e.mode!=="recover"||weaving)){
  e.evade--;const from=e.x;e.x=clampEnemyX(s,e,e.x-e.face*24,true);
  // Slipping a round never carries it out of sight, and it comes back with its low rush.
  if(shotAt&&GUNFIRE.weave){e.x=clamp(e.x,Math.min(from,s.camera+14),Math.max(from,s.camera+W-14));e.wovenAt=s.frame;e.answerUntil=s.frame+GUNFIRE.alert;}
  s.effects.push({k:"dodge",x:from,to:e.x,y:e.y,t:12,face:e.face});s.events.push("hunter-dodge");e.mode="recover";e.timer=24;e.stun=18;return;
 }
 const isProj=weapon==="bullet"||weapon==="pipe-throw";
 const fromFront=isProj?(-dir*e.face>0):((s.p.x-e.x)*e.face>0);
 if(s.farm&&weapon==="pipe-throw"&&e.kind==="heavy"&&e.mode==="recover"){
  // Let Philippe retrieve a committed throw during the opening he earned.
  e.timer=Math.max(e.timer,64);
 }
 if(e.kind==="heavy"&&e.mode==="guard"&&fromFront){
  if(weapon==="punch2"||weapon==="pipe-throw"){
   openHeavy(s,e);s.events.push("heavy-guard-break");
  }else{
   e.guarded=8;e.hitDir=dir;e.hitKind="block";e.kbStrength=0;s.events?.push("block");
   e.guardHits=(e.guardHits||0)+1;
   if(e.guardHits>=2&&Math.abs(s.p.x-e.x)<46&&Math.abs(s.p.y-e.y)<22&&allowCommit(s,e)){
    e.guardHits=0;beginSpecialWind(s,e,"guard-bash",DUEL.guardWind);
   }
   return;
  }
 }
 // Big silhouettes are not rifle targets from the front until they expose a
 // recovery window. A rear shot and the jump kick remain normal counters.
 if(shotAt&&fromFront&&BIG(e.kind)&&e.mode!=="recover"&&e.mode!=="hunch"){
  e.guarded=8;e.hitDir=dir;e.hitKind="block";e.kbStrength=0;s.events.push("block");
  if(e.mode==="idle"){
   const pending=answering(s,e);
   if(!pending)e.answerUntil=s.frame+GUNFIRE.alert;
   // A shot on the tick guard expires must not renew the guard instead of
   // letting the already promised counterattack happen.
   if(e.kind==="heavy"&&!pending){e.mode="guard";e.timer=GUNFIRE.guard;e.cycle=240;e.vx=0;e.guardHits=0;e.coverAt=s.frame+ENEMY_MOVES.heavy.cool;}
   else if(e.kind==="scalie")e.wait=Math.min(e.wait,12);
  }
  return;
 }
 if(e.kind==="conductor"){amount=stage.bossHit(s,e,amount,weapon,dir,fromFront,kit);if(!amount)return;}
 // Earned recovery rewards a measured counter regardless of the hero.
 if(e.kind==="heavy"&&e.exhaustedUntil>s.frame&&weapon!=="punch2"&&weapon!=="pipe-throw")amount+=1;
 // An unarmored Scalie protects its front while waiting; open windows are
 // hunch, recovery, rear/flank, and to a lesser degree the visible windup.
 if(e.kind==="scalie"&&e.armor===0&&!e.shed&&fromFront){
   if(e.mode==="idle"){e.guarded=8;e.hitDir=dir;e.hitKind="block";e.kbStrength=0;s.events?.push("block");if(s.noticeT===0)notify(s,"BAIT THE PUNCH THEN STRIKE",45);return;}
   if(e.mode==="wind")amount=Math.min(amount,1);
 }
 // The exposed chest rewards the first answer, never a whole magazine.
 if(e.kind==="scalie"&&s.farm&&s.bossLocked){
  if(e.open&&e.mode==="recover"&&!e.answered){
   e.answered=true;amount+=e.riposte?2:1;
   s.events.push("counter");s.effects.push({k:"counter",x:e.x,y:e.y-38,t:23});
  }else if(e.shed&&fromFront&&(e.mode==="idle"||e.mode==="rush"||e.tailPending||e.reboundPending)){
   e.guarded=8;e.hitKind="block";e.hitDir=dir;e.wait=Math.min(e.wait,8);s.events.push("block");return;
  }
 }
 const wasMode=e.mode,wasArmored=e.armor>0;
 let brokeHunch=false;
 if(e.mode==="hunch"){e.hunchDamage+=amount;if(e.hunchDamage>=3){e.mode="recover";e.timer=45;e.cycle=240;brokeHunch=true;}}
 const absorbed=Math.min(e.armor,amount);e.armor-=absorbed;amount-=absorbed;
 const shattered=absorbed>0&&e.armor===0;
 e.hp-=amount;
 if(s.farm&&s.bossLocked&&e.kind==="scalie"&&e.hp<=12&&e.hp+amount>12&&e.hp>0){
  // Break away once for the last stand. No contact on the leap.
  e.vault={from:e.x,to:s.p.x<LEVEL-128?LEVEL-32:LEVEL-224,t:42};
  e.mode="recover";e.timer=42;e.vx=e.vy=e.kbv=0;e.open=false;
  e.tailPending=e.reboundPending=e.wavePending=e.reboundUsed=false;
  s.events.push("cue-scalie");notify(s,"LAST STAND   JUMP THE WAVE",90);
 }
 // Only a hit which actually damages health or armor restores one cell.
 // Rate-limit multi-hit swings and rifle fire; credit the firing survivor,
 // not whoever happens to be active when a shot lands.
 const guardOwner=s.roster[owner];
 if((absorbed>0||amount>0)&&guardOwner&&!guardOwner.dead&&guardOwner.guardStamina<DEFENSE.capacity[owner]&&s.frame>=guardOwner.guardRefillAt){
  guardOwner.guardStamina++;guardOwner.guardRefillAt=s.frame+DEFENSE.rechargeGap;
 }
 if(shattered)s.events?.push("scale-break");else s.events?.push("hit");
 if(brokeHunch){s.events?.push("hunch-break");e.brokeAt=s.frame;}
 s.effects.push({x:e.x-dir*5,y:e.y-14,t:9,k:"hit",dir,kind:weapon,armored:wasArmored});
 if(e.kind==="scalie"){
  if(shattered&&e.hp>0&&!e.shed){
   e.shed=true;e.armor=0;e.maxArmor=0;e.mode="recover";e.timer=DUEL.shed;e.wait=18;e.vx=0;e.attackKind="";e.strike="";delete e.strikeAt;e.tailPending=false;e.reboundPending=false;e.reboundUsed=false;e.wavePending=false;e.shedAt=s.frame;
   s.events.push("scalie-shed");s.effects.push({k:"plate-shed",x:e.x,y:e.y-17,t:24});
  }
  if(e.shed){e.maxArmor=0;e.armor=0;}else{e.maxArmor=e.hp<=15?4:e.hp<=22?8:12;e.armor=Math.min(e.armor,e.maxArmor);}
 }
 e.hit=8;
 e.stun=Math.max(e.stun,(BIG(e.kind)||e.mode==="wind"&&e.interrupted)?0:stun);
 if(e.hp<=0){
  e.alive=false;e.hp=0;e.deathAt=s.frame;s.events?.push("enemy-death");s.score+=e.kind==="scalie"||e.kind==="conductor"?1000:100;
  s.effects.push({x:e.x,y:e.y-12,t:16,k:"dust"});
  if(s.farm&&(e.kind==="heavy"||!stage&&(e.home===screen(22,156)||e.kind==="hunter"&&s.active===2&&e.home===screen(20,182))))s.bonus.push({kind:"fruit",x:e.x,y:GROUND-12,taken:false});
  if(e.kind==="conductor")stage.bossDown(s,e,kit);
  if(e.kind==="scalie"){
   notify(s,"SCALIE DOWN. GET TO THE GATE!",150);
   if(s.farm){
    s.farm.finish=96;s.shots=s.shots.filter(q=>!q.enemy);
    s.events.push("collapse");s.effects.push({k:"plate-shed",x:e.x,y:e.y-20,t:24});
   }
  }
  if(s.deathRecoil!==false&&s.knockback!==false)applyKnockback(s,e,dir,weapon,wasArmored,"idle",false,true);
 }else if(s.knockback!==false){
  applyKnockback(s,e,dir,weapon,wasArmored,wasMode,brokeHunch,false,brokeHunch||shattered);
 }else if(e.mode!=="wind"&&e.kind!=="scalie"){
  e.vx=knock;
 }

}
function frontTargets(s,reach){const p=s.p;return s.enemies.filter(e=>e.alive&&Math.abs(e.y-p.y)<22&&(e.x-p.x)*p.face>=-3&&(e.x-p.x)*p.face<reach+TYPES[e.kind].w/2).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x));}
function shot(s,v,damage,kind="bullet",life=68){s.shots.push({x:s.p.x+s.p.face*8,y:s.p.y-12,v:s.p.face*v,damage,kind,t:life,enemy:false,owner:s.active,hit:[]});}
function restY(x,y){let r=GROUND;for(const f of FLOORS)if(x>=f.a&&x<=f.b&&f.y>=y-4&&f.y<r)r=f.y;return r;}
function dropPipe(s,x,y,dir=0){
 // After a hit the pipe stays where Philippe can walk to it: inside the open stretch, on the surface under the blow.
 const lim=bounds(s);if(dir)x=clamp(x,lim.left+2,lim.right-2);
 const hitX=x,hitY=y;
 let a=onFloor(x);
 if(!a){x=clamp(s.p.x,5,LEVEL-5);a=onFloor(x);}
 if(!a){x=CHECKS[s.checkIndex].x;}
 x=clamp(x,6,LEVEL-6);
 // A pipe never lands below the playfield or disappears behind the screen.
 const y0=restY(x,y);
 if(dir){
  // It glances off and tumbles past, as far as unbroken footing at the same height allows. It cannot be caught in the air.
  let far=0;
  if(x===hitX)for(let d=2;d<=PIPE.bounce;d+=2){const q=x+dir*d;if(q<lim.left+2||q>lim.right-2||!onFloor(q)||restY(q,y)!==y0)break;far=d;}
  s.pipe={x:x+dir*far,y:y0,age:0,air:PIPE.air,fromX:hitX,fromY:hitY,dir};
  return;
 }
 s.pipe={x,y:y0,age:0,air:0};s.events.push("pipe-land");
}
function performAttack(s,input){
 if(s.drag)s.drag=0;
 const i=s.active,r=s.roster[i],c=ROSTER[i],p=s.p;
 if(i===1){
  // Johnny cannot fire in flight. One short kick per airborne sequence,
  // even with an empty magazine; no refill, projectile or recoil movement.
  if(!p.on||p.climb){
   if(p.climb||p.kicked||r.cooldown>0)return;
   p.kicked=true;p.attackKind="kick";p.attack=9;r.cooldown=14;
   strikeProp(s,p.x,p.y-12,p.face,14);const target=frontTargets(s,14)[0];
   if(target)hit(s,target,1,p.face*1.1,10,"kick");
   s.event="kick-croc";s.events.push("kick-croc");return;
  }
  if(r.cooldown>0)return;
  // One round per pull while the button is held. Feet set and no direction held is planted fire.
  if(r.reload||r.readyDelay||r.bullet>0||r.mag<=0)return;
  const g=p.on&&!p.climb&&(!input.left===!input.right||p.crouch&&p.vx===0)?GUN.planted:GUN.moving;
  delete p.attackKind;r.mag--;r.burstShots=GUN.mag-r.mag;r.bullet=g.gap;p.attack=7;shot(s,4.6,g.damage,"bullet",g.life);s.event="attack";s.events?.push("attack");
  if(r.mag===0){r.reload=r.cig?GUN.reloadCig:GUN.reload;notify(s,"RELOADING",r.reload);}
  return;
 }
 if(r.cooldown>0)return;
 let dmg=c.damage,reach=c.reach,cool=c.cool,stun=9;if(i===2&&!r.pipe){dmg=1;reach=13;}
 if(i===3){
  r.combo=(r.combo+1)%2;r.chain=PUNCH.chain;
  const k=r.combo===0?PUNCH.hay:PUNCH.jab;dmg=k.damage;reach=k.reach;cool=k.cool;stun=k.stun;
  // The haymaker is thrown from planted feet: he stops, steps through the target and cannot walk, turn or brace until it is spent.
  if(r.combo===0&&p.on&&!p.climb){p.lunge=k.step.length;p.commit=k.commit;p.vx=0;}
 }
 if(s.weak)dmg=Math.max(1,dmg-1);
 r.cooldown=cool;p.attack=9;
 strikeProp(s,p.x,p.y-12,p.face,reach);
 const foes=frontTargets(s,reach);
 const weapon=i===0?"slash":i===2?(r.pipe?"pipe":"unarmed"):(r.combo===0?"punch2":"punch1");
 for(const e of (i===0?foes:foes.slice(0,1)))hit(s,e,dmg,p.face*(i===3&&r.combo===0?2.2:.7),stun,weapon);
 s.effects.push({x:p.x+p.face*12,y:p.y-12,t:7,k:"slash",face:p.face});s.event="attack";s.events?.push("attack");
}
function special(s){
 const i=s.active,r=s.roster[i],p=s.p;if(r.special>0||r.cast>0||s.tag)return;
 if(i===0){
  if(r.triageUsed){notify(s,"TRIAGE USED",50);return;}
  const injured=s.roster.some((h,j)=>j!==0&&alive(s,j)&&h.hp<ROSTER[j].hp);
  if(!injured){notify(s,"TEAM AT FULL HEALTH",50);return;}
  r.triageUsed=true;r.cast=40;r.castKind="triage";notify(s,"TRIAGE",45);
 }else if(i===1){
  if(!p.on||p.climb)return;if(r.ultUsed||r.reload){notify(s,"NOT READY",50);return;}r.ultUsed=true;r.cast=30;r.castKind="ultimate";s.events.push("ult-croc");notify(s,"LET GOD SORT EM OUT!",70);
 }else if(i===2){
  if(!r.pipe){notify(s,"RECOVER YOUR PIPE",60);return;}
  if(r.cooldown>0)return;
  r.pipe=false;r.special=30;r.cooldown=25;p.attack=10;shot(s,4.1,5,"pipe",39);s.events.push("pipe-throw");notify(s,"DESPERATE THROW",70);
 }else{
  const target=frontTargets(s,96).find(e=>!BIG(e.kind)&&Math.abs(e.x-p.x)>=32);
  if(!target){notify(s,"NO ZED IN REACH",40);return;}
  r.special=240;r.cooldown=12;r.combo=1;r.chain=PUNCH.chain;target.x=clampEnemyX(s,target,p.x+p.face*17,true);target.stun=22;hit(s,target,1,p.face*.4,30,"pull");p.attack=9;notify(s,"GET OVER HERE!",55);
 }
}
function hurt(s,fromX,damage=1,force=false,attacker=null){
 const p=s.p,r=s.roster[s.active];if(p.inv&&!force)return false;
 if(!force&&p.on&&!p.climb&&(fromX-p.x)*p.face>=0){
  if(s.guardActive&&p.parryUntil>=s.frame){
   p.parryUntil=0;p.guardHeld=0;p.inv=DEFENSE.inv;p.vx=0;r.guard=15;
   if(attacker){attacker.parryAt=s.frame;attacker.stun=Math.max(attacker.stun||0,DEFENSE.stagger);}
   s.effects.push({k:"parry",x:p.x+p.face*12,y:p.y-14,t:10,face:p.face});
   s.event="parry";s.events.push("parry");return false;
  }
  if(s.guardActive||(s.active===3&&s.brace)){
   const cost=damage>1?2:1;
   if(r.guardStamina>=cost){
    r.guardStamina-=cost;p.guardHeld=0;
    if(s.active===3&&s.brace){r.guard=15;p.inv=12;s.events?.push("brace-clyde");p.vx=-p.face*.6;return false;}
    if(damage<=1){r.guard=10;p.inv=DEFENSE.inv;p.vx=-p.face*.7;s.events.push("guard-block");return false;}
    // Other survivors can absorb light blows, but a heavy strike still costs a pip.
    damage--;s.events.push("guard-chip");
   }else{
    r.guardStamina=0;p.guardHeld=0;s.brace=false;s.events.push("guard-break");
    notify(s,"GUARD BROKEN! LAND HITS",72);
   }
  }
 }
 p.lunge=0;p.commit=0;p.parryUntil=0;p.guardHeld=0;s.guardActive=false;r.hp=Math.max(0,r.hp-damage);if(s.active===3&&r.hp===0&&!r.tenacious){r.hp=1;r.tenacious=true;notify(s,"TENACIOUS!",90);}p.inv=HURT.inv;p.hurtLock=HURT.lock;p.vx=(fromX>p.x?-1:1)*HURT.vx;p.vy=HURT.vy;p.on=false;
 s.event="hurt";s.events?.push("hurt");if(r.hp===0)lose(s,false);
 return true;
}
function lose(s,pit){
 s.ambush=null;
 const i=s.active,r=s.roster[i];if(r.dead)return;
 r.hp=0;r.dead=true;r.reload=0;r.cast=0;s.p.lunge=0;s.p.commit=0;s.p.hurtLock=0;s.p.guardHeld=0;s.deathCount++;
 notify(s,ROSTER[i].name+" IS DOWN.",155);bark(s,i,ROSTER[i].name+" IS DOWN.");s.p.x=s.safeX;s.p.y=s.safeY;s.p.vx=0;s.p.vy=0;s.p.inv=0;
 s.deathTimer=60;s.mode="death";s.event="death";s.events?.push("death");
}
function recoverPit(s){
 const p=s.p,r=s.roster[s.active];if(p.early)p.early=0;p.lunge=0;p.commit=0;p.hurtLock=0;p.guardHeld=0;
 if(r.hp>1)hurt(s,p.x,1,true);else p.inv=60;
 if(s.mode==="play"){s.ambush=null;p.x=s.safeX;p.y=s.safeY;p.vx=0;p.vy=0;p.hurtLock=0;p.inv=60;notify(s,"PIT: -1 PIP",90);}
}
function playerPhysics(s,input,pressed){
 const p=s.p,c=ROSTER[s.active],r=s.roster[s.active],wasOn=p.on;
 const ladder=LADDERS.find(l=>Math.abs(p.x-l.x)<6&&p.y>=l.top-1&&p.y<=l.bottom+2);
 const locked=p.hurtLock>0;if(locked)p.hurtLock--;
 const commit=p.commit>0;if(commit)p.commit--;
 s.brace=s.active===3&&input.down&&p.on&&!ladder&&!commit&&!locked;p.crouch=s.active!==3&&input.down&&p.on&&!ladder&&!locked;
 const h=(input.right?1:0)-(input.left?1:0);
 if(h&&!s.brace&&!commit&&!locked)p.face=h;
 const aim=s.brace||p.crouch||s.tag||r.cast||commit?0:h*c.speed*(s.drag?.5:1);
 if(locked)p.vx*=0.96;else p.vx+=(aim-p.vx)*(p.on?.35:.18);
 if(Math.abs(p.vx)<.025)p.vx=0;
 // Opt-in only: a jump pressed up to five ticks before landing happens on landing.
 if(input.early&&pressed.jump&&!p.on&&!p.climb&&!locked)p.early=s.frame+5;
 if((pressed.jump||p.early>=s.frame&&!p.climb)&&p.on&&!s.brace&&!locked&&!(s.active===1&&r.cast>0&&r.castKind==="ultimate")){if(p.early)p.early=0;p.vy=-c.jump;p.on=false;p.lunge=0;p.commit=0;if(ladder&&(input.up||input.down))p.ladderRelease=ladder.x;s.event="jump";s.events?.push("jump");}
 if(!input.jump&&!locked&&p.vy<-2.6)p.vy=-2.6;
 const limits=bounds(s);const rawX=p.x+p.vx;p.x=clamp(rawX,limits.left,limits.right);if(rawX>limits.right&&limits.gate&&s.noticeT===0)notify(s,limits.gate.msg,70);const oldY=p.y;
 // Clyde's haymaker step: a few real pixels on the floor he is standing on. It stops at walls, gates, edges and the body he hit.
 if(p.lunge>0){
  const step=PUNCH.hay.step,d=step[step.length-p.lunge];p.lunge--;
  let nx=clamp(p.x+p.face*d,limits.left,limits.right);
  for(const e of s.enemies)if(e.alive&&Math.abs(e.y-p.y)<22&&(e.x-p.x)*p.face>0){const gap=TYPES[e.kind].w/2+9;nx=p.face>0?Math.min(nx,Math.max(p.x,e.x-gap)):Math.max(nx,Math.min(p.x,e.x+gap));}
  if(wasOn&&p.vy>=0&&FLOORS.some(f=>f.y===oldY&&nx>=f.a+2&&nx<=f.b-2&&p.x>=f.a&&p.x<=f.b))p.x=nx;else p.lunge=0;
 }
 p.vy=Math.min(7,p.vy+.14);p.y+=p.vy;p.on=false;
 if(p.ladderRelease!==undefined&&(p.vy>=0||!ladder||ladder.x!==p.ladderRelease))delete p.ladderRelease;
 p.climb=false;if(ladder&&(input.up||input.down)&&!input.attack&&!s.tag&&!r.cast&&!commit&&!locked&&p.ladderRelease!==ladder.x){p.climb=true;if(p.early)p.early=0;p.lunge=0;p.commit=0;p.x=ladder.x;p.y=clamp(oldY+(input.up?-1.15:1.15),ladder.top,ladder.bottom);p.vy=0;p.on=p.y===ladder.top||p.y===ladder.bottom;}else
 if(p.vy>=0){
  let surface=Infinity;
  for(const f of s.farm?.movers?.length?FLOORS.concat(s.farm.movers):s.farm?.bridges.length?FLOORS.concat(s.farm.bridges):FLOORS){if(p.x+4>f.a&&p.x-4<f.b&&oldY<=f.y+.04&&p.y>=f.y)surface=Math.min(surface,f.y);}
  if(surface!==Infinity){p.y=surface;p.vy=0;p.on=true;}
 }
 // Guard is only live after support/climb state has been resolved. Down+Z
 // still crouch-attacks; Clyde retains his original committed brace.
 s.guardActive=!!(input.down&&!input.up&&!input.jump&&!input.attack&&!input.special&&p.on&&!ladder&&!p.climb&&!commit&&!locked&&!p.attack&&!r.cast&&!s.tag);
 if(!s.guardActive){p.parryUntil=0;p.guardHeld=0;}
 else{
  if(pressed.down&&s.frame>=(p.parryReadyAt||0)){
   p.parryUntil=s.frame+DEFENSE.window-1;p.parryReadyAt=s.frame+DEFENSE.rearm;
  }
  p.guardHeld=(p.guardHeld||0)+1;
  if(p.guardHeld>=DEFENSE.drainAfter&&(p.guardHeld-DEFENSE.drainAfter)%DEFENSE.drainEvery===0&&r.guardStamina>0){
   r.guardStamina--;s.events.push("guard-drain");
  }
 }
 if(!wasOn&&p.on&&!p.climb)s.events?.push("land");if(p.on&&!p.climb&&p.kicked)delete p.kicked;
 p.anim+=Math.abs(p.vx);if(p.attack)p.attack--;if(p.inv)p.inv--;
 if(p.y>PLAY+20){recoverPit(s);return;}
 if(p.on&&groundAt(p.x)&&(!stage||stage.safeSpot(s))){s.safeX=p.x;s.safeY=p.y;}
 if(!stage&&!s.pantryBarked&&s.active===0&&p.x>=screen(4,35)&&p.x<screen(4,235)){s.pantryBarked=true;bark(s,0,"NOPE. NOPE.");}
 for(let j=s.checkIndex+1;j<CHECKS.length;j++){if(p.x>=CHECKS[j].at&&p.on&&groundAt(p.x)&&count(s)>=CHECKS[j].gate){s.checkIndex=j;for(const hero of s.roster){hero.triageUsed=false;hero.ultUsed=false;if(!hero.dead){hero.guardStamina=DEFENSE.capacity[s.roster.indexOf(hero)];hero.guardRefillAt=0;}}notify(s,stage?stage.checkNotes[j]:j===1?"TOO QUIET...":"KNOCK KNOCK",100);}}
 if(!s.tag&&!s.brace&&!r.cast&&!locked&&input.attack&&(!input.up||s.active===1&&!p.on&&!p.climb))performAttack(s,input);
 if(!s.brace&&!locked&&(pressed.special||(pressed.attack&&input.up)))special(s);
 if(s.pipe&&s.pipe.air>0){if(--s.pipe.air===0)s.events.push("pipe-land");}
 else if(s.active===2&&s.pipe){s.pipe.age=(s.pipe.age||0)+1;if(Math.abs(p.x-s.pipe.x)<13&&Math.abs(p.y-s.pipe.y)<20||s.pipe.age>=180&&(s.pipe.x<bounds(s).left||s.pipe.x>bounds(s).right||Math.abs(p.x-s.pipe.x)>W||!groundAt(s.pipe.x)||Math.abs(s.pipe.y-p.y)>24)){r.pipe=true;s.pipe=null;r.special=Math.max(r.special,PIPE.rearm);notify(s,"PIPE RECOVERED",65);}}
 for(const b of s.stashes){if(!b.taken&&(b!==s.stashes[2]||!s.enemies.find(e=>e.kind===BOSS).alive)&&Math.abs(p.x-b.x)<14&&Math.abs(p.y-12-b.y)<20){b.taken=true;s.score+=300;notify(s,"RAISINS "+count(s)+"/3",105);}}
 // Philippe spots optional supplies. Only him can claim them; never a required stash.
 for(const b of s.bonus){if(!b.taken&&Math.abs(p.x-b.x)<12&&Math.abs(p.y-12-b.y)<18){
 if(b.kind==="cig"&&s.active!==1){if(s.noticeT===0)notify(s,"ONLY CROC SMOKES THESE",65);continue;}
 if(b.kind!=="cig"&&r.hp>=c.hp)continue;
 b.taken=true;if(b.kind==="cig"){r.cig=true;if(r.reload>GUN.reloadCig)r.reload=GUN.reloadCig;notify(s,"CROC RELOADS FASTER",90);}else{r.hp=Math.min(c.hp,r.hp+(b.kind==="mre"?2:1));notify(s,(s.active===2?"LOOK THERE! ":"")+(b.kind==="mre"?"MRE +2 PIPS":"FRUIT +1 PIP"),90);}
 }}
 if(r.cast>0&&!(s.active===1&&r.castKind==="ultimate"&&r.cast===1&&!p.on)&&--r.cast===0){if(r.castKind==="triage"){for(let j=1;j<4;j++)if(alive(s,j))s.roster[j].hp=Math.min(ROSTER[j].hp,s.roster[j].hp+1);notify(s,"TRIAGE TEAM +1",90);}else for(const e of s.enemies)if(e.alive&&e.x>=s.camera&&e.x<s.camera+W)hit(s,e,3,(Math.sign(e.x-s.p.x)||s.p.face)*.7,10,"ult");r.castKind="";}
}
function ambushFloorClear(s,x){
 const p=s.p,b=bounds(s),floor=onFloor(x);
 return !s.bossLocked&&!!floor&&onFloor(p.x)===floor&&x>=floor[0]+12&&x<floor[1]-12&&x>=b.left+12&&x<=b.right-12&&!CHECKS.some(c=>Math.abs(x-c.x)<54);
}
function ambushValid(s,x,initial=false){
 const p=s.p;
 if(!ambushFloorClear(s,x)||x<s.camera+10||x>s.camera+W-10)return false;
 if(s.enemies.some(e=>e.alive&&Math.abs(e.y-GROUND)<20&&Math.abs(e.x-x)<24))return false;
 return !initial||Math.abs(p.x-x)>=34;
}
function updateAmbush(s,fromX){
 const p=s.p;
 if(s.bossLocked){s.ambush=null;return;}
 // Only a real crossing arms the site. Jumping through may defer the
 // warning until landing within the short zone, but never teleport it.
 for(let i=0;i<AMBUSH.slots.length;i++){
  const a=AMBUSH.slots[i];
  if(s.ambushSlots[i]==="new"&&fromX<a.at&&p.x>=a.at&&p.x-fromX<6)s.ambushSlots[i]="armed";
  if(s.ambushSlots[i]==="armed"&&(p.x>a.at+78||p.x<a.at-32))s.ambushSlots[i]="spent";
 }
 if(s.ambush){
  const a=s.ambush;
  if(a.t>0)a.t--;
  if(a.t>0)return;
  if(a.edge){
   // An actual world-space approach from the preceding screen, rather
   // than a teleport to the camera edge. Clip the sprite during entry.
   // No attacks or collision before the whole body has entered.
   if(!ambushFloorClear(s,a.x)){s.ambush=null;return;}
   const nx=a.x+AMBUSH.edgeSpeed;
   if(nx<=p.x-18&&ambushFloorClear(s,nx))a.x=nx;
   a.walk++;
  }
  // A player can retreat or leave the screen. Never release directly on
  // top of them or on top of a different foe; bounded wait then cancel.
  if(Math.abs(a.x-p.x)>=18&&ambushValid(s,a.x)){
   const e=newEnemy([a.kind,a.x,GROUND],s.enemies.length);
   e.ambush=true;e.edgeAmbush=!!a.edge;e.face=Math.sign(p.x-a.x)||-p.face;e.wait=AMBUSH.grace;e.moveCool=AMBUSH.grace;
   // Keep the same capped round HP bonus as the other ordinary foes.
   const bonus=s.endless?endlessHpBonus(s.round):0;e.hp+=bonus;e.max+=bonus;
   s.enemies.push(e);s.events.push("ambush-emerged");s.ambush=null;
  }else if(--a.linger<=0)s.ambush=null;
  return;
 }
 if(!p.on||p.climb||Math.abs(p.y-GROUND)>1||s.enemies.some(e=>e.ambush&&e.alive&&Math.abs(e.x-p.x)<180))return;
 const slot=s.ambushSlots.indexOf("armed");
 if(slot<0)return;
 const spec=AMBUSH.slots[slot];
 const edge=!!spec.edge;
 const x=edge?(p.face===1&&ambushFloorClear(s,s.camera-14)?s.camera-14:undefined):
  [44,52,36,60].map(d=>Math.round(p.x-p.face*d)).find(x=>ambushValid(s,x,true));
 if(x===undefined)return;
 s.ambushSlots[slot]="spent";
 s.ambush={slot,kind:spec.kind,x,face:Math.sign(p.x-x)||p.face,t:edge?AMBUSH.edgeWarn:AMBUSH.reveal,linger:edge?AMBUSH.edgeLinger:AMBUSH.linger,edge,walk:0};
 s.events.push("ambush-warning");
}
function enemies(s){
 const p=s.p;
 for(const e of s.enemies){
  if(!e.alive){
   if(e.kbv){const nx=clampEnemyX(s,e,e.x+e.kbv,true);if(Math.abs(nx-e.x)<1e-6)e.kbv=0;else{e.x=nx;e.kbv*=COMBAT_PHYSICS.decay;if(Math.abs(e.kbv)<COMBAT_PHYSICS.stop)e.kbv=0;}}
   continue;
  }
  if(boarding(s,e))continue;
  if(e.x<s.camera||e.x>=s.camera+W){if(e.mode==="wind"||e.mode==="pounce"||e.mode==="rush"){e.mode="idle";e.wait=40;e.vx=0;e.y=e.ground;e.vy=0;e.attackKind="";}e.kbv=0;continue;}
  const t=TYPES[e.kind],dx=p.x-e.x,dist=Math.abs(dx),vertical=Math.abs(p.y-e.y),dir=Math.sign(dx)||1;
  const wasCommitted=committed(e),wasNear=closeRisk(s,e);
  const duel=s.farm&&e.kind==="scalie"&&s.bossLocked;
  const before=e.mode;
  if(e.vault){
   const v=e.vault,u=1-(--v.t)/42;
   e.x=v.from+(v.to-v.from)*u;e.y=GROUND-240*u*(1-u);e.face=Math.sign(p.x-e.x)||1;
   e.hit=e.stun=e.kbv=0;
   if(!v.t){
    delete e.vault;beginSpecialWind(s,e,"tail",42,false);
    e.wavePending=true;e.waveCool=DUEL.waveCool;e.chargeCool=0;
    s.events.push("collapse");s.effects.push({k:"dust",x:e.x,y:GROUND-4,t:16});
   }
   continue;
  }
  if(e.hit)e.hit--;if(e.guarded)e.guarded--;if(e.moveCool>0)e.moveCool--;if(e.chargeCool>0)e.chargeCool--;if(e.interceptCool>0)e.interceptCool--;if(e.waveCool>0)e.waveCool--;
  if(e.kbPoise>0&&--e.kbPoise===0)e.kbLoad=0;
  if(e.stun){e.stun--;e.vx*=.65;}
  // Passed foes pursue relentlessly and act at once (heavy/scalie stay behind their gates; ambushers keep their spawn grace).
  if(!e.passed&&!e.ambush&&!BIG(e.kind)&&p.x>e.x+28&&p.vx>0.2&&p.face>0&&e.x>=s.camera+6&&e.ground===GROUND&&Math.abs(p.y-e.y)<64){
   e.passed=true;
   if(!e.passedTriggered){e.passedTriggered=true;e.wait=0;e.moveCool=0;}
  }
  // Retreating away from an on-screen foe resets its move cooldown so backing off draws pressure.
  if(e.mode==="idle"&&!e.ambush&&e.moveCool>0&&p.on&&p.vx*dir>0.3&&dist>50&&dist<150&&vertical<28&&s.frame-(e.backoffAt??-999)>90){
   e.moveCool=0;e.wait=Math.min(e.wait,12);e.backoffAt=s.frame;
  }
  if(e.kind==="scalie"&&e.mode!=="hunch"&&e.cycle>0)e.cycle--;
  if(e.mode==="idle"&&(!e.stun||e.interrupted||BIG(e.kind))){e.face=dir;if(e.wait>0)e.wait--;if(e.kind!=="scalie")e.cycle--;
   if(e.kind==="conductor")stage.bossIdle(s,e,dist,vertical,dir,kit);
   else if(e.kind==="scalie"&&!e.shed&&e.cycle<=0){e.mode="hunch";e.timer=60;e.hunchDamage=0;e.vx=0;s.event="cue-scalie";s.events.push(s.event);}
   else if(e.kind==="heavy"&&e.cycle<=0){e.mode="guard";e.timer=90;e.cycle=240;e.vx=0;e.guardHits=0;}
   else if(e.kind==="scalie"&&s.bossLocked&&e.wait===0&&e.hp<=12&&e.waveCool===0&&dist>=64&&dist<=185&&vertical<=32&&allowCommit(s,e)){
    // Phase 3: tail-slam ground wave at range (jumpable or guardable).
    beginSpecialWind(s,e,"tail",30,false);
    e.wavePending=true;e.waveCool=DUEL.waveCool;
   }
   else if(e.kind==="scalie"&&s.bossLocked&&e.wait===0&&e.chargeCool===0&&dist>=SCALIE_CHARGE.min&&dist<=SCALIE_CHARGE.max&&vertical<=SCALIE_CHARGE.vert&&allowCommit(s,e,SCALIE_CHARGE.key)){
    // Phase 3 feint-hold charge adds an extra pale-'!' beat before committing.
    const feint=e.hp<=12?18:0;
    beginSpecialWind(s,e,SCALIE_CHARGE.key,SCALIE_CHARGE.wind+feint,e.hp>12);
    if(feint){e.windHold=feint;}
    e.chargeCool=SCALIE_CHARGE.cool;e.longRun=true;e.reboundUsed=false;
   }
   // Hunter reads a player jump within 40-120 px and pounces toward the predicted landing.
   else if(e.kind==="hunter"&&e.ground===GROUND&&!answering(s,e)&&!p.on&&!p.climb&&e.wait===0&&e.interceptCool===0&&dist>=40&&dist<=120&&Math.abs(p.y-e.y)<60&&allowCommit(s,e)){
    const b=0.14,c0=p.y-e.ground,disc=p.vy*p.vy-2*b*c0;
    const airT=clamp(disc>0?(-p.vy+Math.sqrt(disc))/b:18,8,60);
    const lim=bounds(s);e.pounceTo=clamp(p.x+p.vx*airT,lim.left+8,lim.right-8);
    startWind(s,e,"",24,false);e.interceptCool=90;
    s.event="cue-hunter";s.events.push(s.event,"hunter-intercept");
   }
   else if(vertical<20&&e.wait===0&&dist<=t.reach+3&&allowCommit(s,e)){
    const m=enemyMove(e.kind);
    if(canEnemyMove(s,e,dist,vertical))beginEnemyMove(s,e,m);
    else{
     const mob=e.kind==="zed"&&s.enemies.filter(q=>q.alive&&q.kind==="zed"&&Math.abs(q.x-e.x)<=48&&Math.abs(q.y-e.y)<10).length>=3;
     const base=mob?30:e.kind==="scalie"&&(e.hp<=15||e.shed)?24:t.wind;
     startWind(s,e,"",base,true);e.mob=mob;
     s.event=e.kind==="scalie"?"cue-scalie-punch":"cue-"+e.kind;s.events.push(s.event);
    }
   }
   else if(e.wait===0&&canEnemyMove(s,e,dist,vertical))beginEnemyMove(s,e,enemyMove(e.kind));
   else if(e.kind==="hunter"&&e.wait===0&&dist<104&&dist>26&&allowCommit(s,e)){startWind(s,e,"",36,true);s.event="cue-hunter";s.events.push(s.event);}
   else if(e.kind==="shriek"&&e.wait===0&&dist<125&&allowCommit(s,e)){startWind(s,e,"",40,true);s.event="cue-shriek";s.events.push(s.event);}
   else if(dist<(e.passed?240:e.ambush?Math.max(110,t.range):alerted(s,e)?Math.max(t.range,GUNFIRE.notice):t.range)&&vertical<(e.passed?48:22)){
    const spd=e.passed?(PURSUIT_SPEED[e.kind]||1.1):e.ambush?AMBUSH.pursuit:e.rousedUntil>s.frame?Math.max(t.speed*1.25,0.8):t.speed;
    e.vx=dist>t.reach-2?dir*spd:0;
   }
   else e.vx=0;
  }else if(e.mode==="wind"){
   e.vx=0;
   if(e.kind==="rotter"&&e.attackKind==="scurry"){
    if(e.timer===13)s.events.push("rotter-hitch");
    if(e.timer===5)s.events.push("rotter-release");
   }
   if(e.stun&&!BIG(e.kind)&&!e.interrupted){e.interrupted=true;e.followPending=false;e.chainStep=0;e.mode="recover";e.timer=25;}
   else if(--e.timer<=0){
    if(e.kind==="conductor")stage.bossStrike(s,e,dist,vertical,kit);
    else if(e.attackKind==="guard-bash"){
     const connected=dx*e.face>=-4&&dist<30&&vertical<18;
     if(connected&&hurt(s,e.x,2,false,e))s.events.push("enemy-hit-guard-bash");
     e.mode="recover";e.timer=42;e.wait=95;e.strikeAt=s.frame;e.strike="attack";e.strikeSpan=42;
     if(!connected){openHeavy(s,e);e.strikeAt=s.frame;e.strike="attack";e.strikeSpan=e.timer;}s.events.push("enemy-guard-bash");
    }else if(e.attackKind==="tail"){
     if(e.wavePending){
      e.wavePending=false;
      s.shots.push({x:e.x+e.face*14,y:e.y-4,v:e.face*DUEL.waveSpeed,damage:1,kind:"wave",t:78,enemy:true,hit:[]});
      s.effects.push({k:"tail-sweep",x:e.x,y:e.y-5,t:10,face:e.face});s.events.push("enemy-tail","scalie-wave");
     }else{
      if(dx*e.face>=-4&&dist<35&&vertical<12&&p.y>=e.y-10&&hurt(s,e.x,1,false,e))s.events.push("enemy-hit-tail");
      s.effects.push({k:"tail-sweep",x:e.x,y:e.y-5,t:8,face:e.face});s.events.push("enemy-tail");
     }
     e.mode="recover";e.timer=DUEL.tailRecover;e.wait=e.shed?45:65;e.strikeAt=s.frame;e.strike="tail";e.strikeSpan=DUEL.tailRecover;
    }else if(e.attackKind){
     const wasRush=e.attackKind==="rush";
     finishEnemyMove(s,e,activeMove(e),dist,vertical);
     if(wasRush)e.followArmed=true;
    }else if(e.kind==="hunter"&&dist>22){
     const target=e.pounceTo!=null?e.pounceTo:e.x+e.face*1.9*LEAP;e.pounceTo=null;
     e.mode="pounce";e.timer=39;e.vy=-2.7;e.vx=leapSpeed(e,target);
    }else if(e.kind==="shriek"&&dist>24){
     if(dist<128){
      s.weak=240;s.events.push("shriek-ring");s.effects.push({x:e.x,y:e.y-12,t:20,k:"ring"});
      // Shrieker's ring rouses every other living foe on screen.
      for(const q of s.enemies)if(q.alive&&q!==e&&q.x>=s.camera&&q.x<s.camera+W){q.wait=0;q.moveCool=0;q.alertUntil=Math.max(q.alertUntil||0,s.frame+300);q.rousedUntil=s.frame+300;}
     }
     e.mode="recover";e.timer=45;e.wait=300;e.kbLoad=0;e.kbPoise=0;e.strikeAt=s.frame;e.strike="attack";
    }else {
     const inHit=dx*e.face>=-4&&dist<t.reach+(e.mob?16:8)&&vertical<18;
     const landed=inHit&&hurt(s,e.x,t.damage,false,e);
     if(landed&&e.kind==="rotter")s.drag=60;
     const parried=e.parryAt===s.frame;
     const tempo=endlessTempo(s);
     const wasChain=e.chainStep>0;
     const canChain=!parried&&!landed&&e.chainStep<1+tempo.extraChain&&e.kind!=="shriek"&&e.kind!=="scalie"&&dist<52&&vertical<22;
     if(e.mob){e.x=clampEnemyX(s,e,e.x+e.face*10,false);e.mob=false;}
     e.mode="recover";
     e.timer=(e.kind==="scalie"?50:30)+(wasChain?DUEL.followRecover:0);
     e.wait=Math.round((e.kind==="scalie"?(e.shed?45:58):42)*tempo.waitScale);
     e.interrupted=false;e.kbLoad=0;e.kbPoise=0;e.strikeAt=s.frame;e.strike=e.kind==="shriek"?"swipe":"attack";
     if(canChain){e.followPending=true;e.timer=DUEL.followGap;e.strikeSpan=DUEL.followGap;}
     else e.chainStep=0;
     if(e.kind==="scalie"&&e.shed&&!parried){e.tailPending=true;e.timer=DUEL.tailGap;e.strikeSpan=DUEL.tailGap;}
    }
   }
  }else if(e.mode==="hunch"){
   e.vx=0;if(--e.timer<=0){e.armor=Math.min(e.maxArmor,e.armor+6);e.mode="recover";e.timer=32;e.cycle=360;}
  }else if(e.mode==="guard"){e.vx=0;if(--e.timer<=0){e.mode="idle";e.wait=answering(s,e)?0:30;}}
  else if(e.mode==="pounce"){
   if(dist<14&&vertical<(p.crouch?8:20)&&!e.stun)hurt(s,e.x,1,false,e);
   --e.timer;
   if(e.vy>=0&&e.y>=e.ground){
    if(footing(e.x,e.ground)){e.mode="recover";e.timer=30;e.vx=0;e.kbLoad=0;e.kbPoise=0;}
    else if(e.y>PLAY+24)fallAway(s,e);
   }
  }else if(e.mode==="rush"){
   const m=activeMove(e),reach=t.w/2+7,height=m.height;
   if(e.stun&&!BIG(e.kind)){e.interrupted=true;e.followArmed=false;e.followPending=false;e.chainStep=0;e.mode="recover";e.timer=25;e.vx=0;}
   else{
   if(!e.moveHit&&dist<reach&&vertical<height&&!e.stun){
    const before=s.events.length;
    if(hurt(s,e.x,m.damage,false,e)){s.events.push("enemy-hit-"+m.key);e.moveHit=true;e.timer=0;e.strikeAt=s.frame;e.strike=m.key;e.strikeSpan=m.recover;e.followArmed=false;}
    else if(s.events.slice(before).some(event=>["brace-clyde","guard-block","parry"].includes(event))){
     e.moveHit=true;e.timer=0;e.strikeAt=s.frame;e.strike=m.key;e.strikeSpan=m.recover;
     if(s.events.slice(before).includes("parry"))e.followArmed=false;
    }
   }
   if(e.mode==="rush"&&--e.timer<=0){e.mode="recover";e.timer=m.recover;e.wait=m.wait;e.vx=0;e.kbLoad=0;e.kbPoise=0;
    if(e.kind==="conductor")stage.bossRushEnd(s,e,kit);
    else if(e.kind==="heavy"&&!e.moveHit)openHeavy(s,e);
    else if(e.kind==="scalie"&&e.attackKind===SCALIE_CHARGE.key&&e.shed&&e.parryAt!==s.frame){
     if(!e.reboundUsed){e.reboundPending=true;e.timer=DUEL.reboundGap;e.strikeSpan=DUEL.reboundGap;}
     else{e.reboundUsed=false;e.timer=DUEL.reboundRecover;e.wait=60;s.events.push("scalie-exhausted");}
    }
    else if(e.followArmed&&e.parryAt!==s.frame&&dist<48&&vertical<22){e.followPending=true;e.timer=DUEL.followGap;e.strikeSpan=DUEL.followGap;}
    e.followArmed=false;
   }
   }
  }else if(e.mode==="recover"){e.vx*=.65;if(--e.timer<=0){
   if(e.shed&&e.reboundPending&&allowCommit(s,e,SCALIE_CHARGE.key)){
    e.reboundPending=false;e.reboundUsed=true;
    beginSpecialWind(s,e,SCALIE_CHARGE.key,DUEL.reboundWind,false);
    e.longRun=true;s.events.push("scalie-rebound");
   }else if(e.shed&&e.tailPending&&dist<=60&&vertical<22&&allowCommit(s,e)){
    e.tailPending=false;beginSpecialWind(s,e,"tail",DUEL.tailWind,false);
   }else if(e.followPending&&dist<56&&vertical<22&&allowCommit(s,e)){
    e.followPending=false;e.chainStep=(e.chainStep||0)+1;
    const base=e.kind==="heavy"?24:22;
    startWind(s,e,"",base,false);e.face=dir;
    s.event="cue-"+e.kind;s.events.push(s.event,"enemy-followup");
   }else{e.tailPending=false;e.reboundPending=false;e.followPending=false;e.mode="idle";e.wait=answering(s,e)?0:Math.max(e.wait,28);e.attackKind="";}
  }}
  // Resolve after the attack-specific state transition, so even an armored
  // charge cannot overwrite a successful parry with its ordinary recovery.
  if(e.parryAt===s.frame){
   e.mode="recover";e.timer=Math.max(e.timer,DEFENSE.stagger);
   e.wait=Math.max(e.wait,28);e.vx=0;e.moveHit=true;e.interrupted=false;
   e.attackKind="";e.strike="";delete e.strikeAt;e.strikeSpan=0;
   e.kbv=0;e.kbLoad=0;e.kbPoise=0;e.tailPending=false;e.reboundPending=false;e.reboundUsed=false;e.wavePending=false;e.followPending=false;e.followArmed=false;e.chainStep=0;
   if(e.kind==="heavy")openHeavy(s,e);
   if(e.kind==="conductor")stage.bossParried(s,e,kit);
  }
  if(duel){
   // Tell the player which breaks in the rhythm are safe. A parry
   // cuts off a second attack, while a plain block leaves it armed.
   const safe=e.mode==="recover"&&!e.tailPending&&!e.reboundPending;
   if(!safe)e.open=false;
   if(safe&&!e.open){
    e.open=true;e.answered=false;e.riposte=e.parryAt===s.frame;
    if(e.riposte)e.timer=Math.max(58,e.timer);
    if(e.shed)e.wait=Math.min(e.wait,26);
   }
   if(before!=="wind"&&e.mode==="wind"){
    if(e.reboundUsed||e.attackKind==="tail")s.events.push("returning");
    // The low sweep has a distinct release beat. Fix the facing
    // when it starts so vaulting past him is a real escape.
    if(e.attackKind==="tail")e.face=dir;
   }
   if(e.mode==="wind"&&e.timer===12)s.events.push("pipe-pickup");
  }
  // Starting any attack spends the answer, so the pause after it is the usual one.
  if(committed(e))e.answerUntil=0;else e.longRun=false;
  if(wasCommitted&&wasNear&&!committed(e))s.commitGapUntil=Math.max(s.commitGapUntil||0,s.frame+DUEL.gap);
  let vxMove=e.vx;
  if(e.mode==="idle"&&Math.abs(e.kbv||0)>=COMBAT_PHYSICS.walkHold)vxMove=0;
  // Contact damage (1 pip): walking or running straight through an active, unstaggered foe hurts.
  // Excludes stunned/recovering/hit foes, ambushers still in grace, and the entry lock.
  if(s.mode==="play"&&e.kind!=="conductor"&&!e.stun&&!e.hit&&e.mode!=="recover"&&e.mode!=="pounce"&&e.mode!=="rush"&&!(e.ambush&&e.wait>0)&&!s.tag){
   const cw=Math.max(6,Math.min(13,t.w*0.42)),ch=Math.max(12,t.h-10);
   if(Math.abs(p.x-e.x)<cw&&Math.abs(p.y-e.y)<ch&&hurt(s,e.x,1,false,null))s.events.push("enemy-contact");
  }
  if(vxMove){
   const lx=clampEnemyX(s,e,e.x+vxMove,false);
   if(lx===e.x&&e.mode!=="pounce"){e.vx=0;if(e.longRun&&e.mode==="rush")e.timer=1;}else e.x=lx; // a long run ends where the footing does
  }
  if(e.kbv){
   const kx=clampEnemyX(s,e,e.x+e.kbv,true);
   if(Math.abs(kx-e.x)<1e-6)e.kbv=0;else e.x=kx;
   e.kbv*=COMBAT_PHYSICS.decay;if(Math.abs(e.kbv)<COMBAT_PHYSICS.stop)e.kbv=0;
  }
  if(e.y<e.ground||e.vy<0||e.mode==="pounce"&&!footing(e.x,e.ground)){e.vy=Math.min(5,e.vy+.14);e.y+=e.vy;if(e.y>=e.ground&&(e.mode!=="pounce"||footing(e.x,e.ground)&&e.y<e.ground+8)){e.y=e.ground;e.vy=0;}}
  if(s.mode!=="play")break;
 }
}
function updateShots(s){
 for(const q of s.shots){
  if(q.t<=0)continue;q.x+=q.v;if(q.vy!=null){q.y+=q.vy;q.vy+=q.g||0;if(q.y>PLAY+8){q.t=0;continue;}}q.t--;
  if(stage&&stage.shot&&stage.shot(s,q,kit))continue;
  if(q.enemy){
   // Cross fire can smash ribs. Diego sweeps a short arc, Philippe
   // reaches farther, and Clyde needs the second beat of his combo.
   if(s.farm&&(q.kind==="rib"||q.kind==="hook"||q.kind==="crate")){
    const p=s.p,d=(q.x-p.x)*p.face;
    const swat=p.attack>=4&&d>=0&&d<=[21,0,s.roster[2].pipe?29:0,s.roster[3].combo?0:22][s.active]&&Math.abs(q.y-p.y+12)<13;
    const round=s.shots.find(a=>!a.enemy&&a.t>0&&Math.abs(a.x-q.x)<6&&Math.abs(a.y-q.y)<9);
    if(swat||round){
     q.t=0;if(round?.kind==="bullet")round.t=0;
     s.events.push("block");s.effects.push({k:"parry",t:10,x:q.x,y:q.y,face:p.face});continue;
    }
   }
   if(Math.abs(q.x-s.p.x)<10&&Math.abs(q.y-(s.p.y-12))<13){if(hurt(s,q.x,q.damage||1))s.events.push("enemy-hit-"+(q.kind||"shot"));q.t=0;}
  }else{
   strikeProp(s,q.x,q.y,Math.sign(q.v),0);
   for(const e of s.enemies){
    const t=TYPES[e.kind];
    // Foes wholly off the screen are frozen, so Croc's rounds do not strike them either. The round still flies its full range.
    if(q.kind==="bullet"&&(e.x+t.w/2+3<=s.camera||e.x-t.w/2-3>=s.camera+W))continue;
    if(e.alive&&!q.hit.includes(e.id)&&Math.abs(q.x-e.x)<t.w/2+3&&q.y+8>e.y-t.h&&q.y-8<e.y){
     // Rounds come faster than they used to, so each one holds a body for less time: the share of time stunned is unchanged.
     q.hit.push(e.id);hit(s,e,q.damage,Math.sign(q.v)*.8,q.kind==="pipe"?7:5,q.kind==="pipe"?"pipe-throw":"bullet",q.owner??s.active);
     q.t=0;break;
    }
   }
  }
  if(q.x<6||q.x>LEVEL-6)q.t=0;
  if(q.t===0&&q.kind==="pipe")dropPipe(s,q.x,q.y,q.hit.length?Math.sign(q.v):0);
 }
 s.shots=s.shots.filter(q=>q.t>0);
}
// The next survivor arrives rooted for `tag` ticks, so nothing that was aimed at the last one may land on them: bones in the air
// go, swings and rushes lose their footing, and the entry itself cannot be hit. Everything after that is theirs to deal with.
const ENTRY={tag:30,inv:40};
function standDown(s){
 s.shots=s.shots.filter(q=>!q.enemy);
 for(const e of s.enemies)if(e.alive&&e.x>=s.camera&&e.x<s.camera+W){
  if(!boarding(s,e)&&Math.abs(e.x-s.p.x)<48&&e.mode!=="pounce")e.x=clampEnemyX(s,e,s.p.x+(Math.sign(e.x-s.p.x)||1)*48,true);
  if(e.mode==="wind"||e.mode==="rush"){e.mode="recover";e.timer=ENTRY.tag;e.vx=0;e.attackKind="";e.strike="";e.tailPending=false;e.reboundPending=false;e.reboundUsed=false;e.wavePending=false;}
  e.wait=Math.max(e.wait,ENTRY.tag);
 }
 s.p.inv=ENTRY.inv;
 if(stage&&stage.standDown)stage.standDown(s,kit);
}
function step(s,input={}){
 const prev=s.prev||{}, pressed={};for(const k of Object.keys(input))pressed[k]=!!input[k]&&!prev[k];
 s.prev={...input};s.events=[];s.frame=(s.frame||0)+1;
 if(s.mode==="title"){
  // Up/Down picks Dead Freight. Left/Right keeps choosing Normal or Endless Farmyard Raid.
  if(stages[2]&&(pressed.up||pressed.down)){if(s.stage)delete s.stage;else{s.stage=2;delete s.endless;delete s.round;}s.events.push("select-move");return s;}
  if(pressed.left||pressed.right){if(s.stage)delete s.stage;else if(s.endless){delete s.endless;delete s.round;}else{s.endless=true;s.round=1;}s.events.push("select-move");}if(pressed.start||pressed.attack||pressed.jump){s.mode="mission";s.event="mission";}return s;}
 if(s.mode==="mission"){if(pressed.start||pressed.attack||pressed.jump){s.mode="select";s.cursor=0;s.event="select";}return s;}
 if(s.mode==="select"){
  for(let i=0;i<4;i++)if(pressed["select"+i])s.cursor=i;
  if(pressed.left||pressed.up)moveCursor(s,-1);if(pressed.right||pressed.down)moveCursor(s,1);
  if(pressed.start||pressed.attack||pressed.jump){resetInPlace(s,s.cursor);s.prev={...input};}
  return s;
 }
 if(s.mode==="death"){if(--s.deathTimer<=0){if(!s.roster.some((_,i)=>alive(s,i))){s.mode="gameover";s.gameOver=true;}else{s.mode="pause";s.cursor=[0,1,2,3].find(i=>alive(s,i));s.forced=true;}}return s;}
 if(s.mode==="gameover"||s.mode==="victory"){
  // Optional way on from a Normal clear: Down, then Start. Plain Start still returns to the title as before.
  if(!stage&&!s.endless&&s.mode==="victory"&&stages[2]){
   if(pressed.down){s.onward=true;s.events.push("select-move");return s;}
   if(pressed.up||pressed.left||pressed.right){delete s.onward;return s;}
   if(s.onward&&pressed.start){const n=create(s.day,{knockback:s.knockback!==false,deathRecoil:s.deathRecoil!==false});n.stage=2;n.mode="mission";Object.keys(s).forEach(k=>delete s[k]);Object.assign(s,n);s.prev={...input};return s;}
  }
  if(s.endless&&s.mode==="victory"){
   // Movement never leaves a cleared raid. Finishing requires Down, then a separate Start press.
   if(pressed.up||pressed.left||pressed.right){delete s.endRaidConfirm;return s;}
   if(pressed.down){s.endRaidConfirm=true;s.events.push("select-move");return s;}
   if(!pressed.start)return s;
   if(s.endRaidConfirm){const n=create(s.day,{knockback:s.knockback!==false,deathRecoil:s.deathRecoil!==false,endless:true,round:1});Object.keys(s).forEach(k=>delete s[k]);Object.assign(s,n);s.prev={...input};return s;}
  }
  if(pressed.start||pressed.attack||pressed.jump){const nextRaid=s.endless&&s.mode==="victory";const n=create(s.day+(s.mode==="gameover"?1:0),{knockback:s.knockback!==false,deathRecoil:s.deathRecoil!==false,endless:s.endless,round:nextRaid?roundNumber(s.round+1):1});if(nextRaid)n.mode="mission";Object.keys(s).forEach(k=>delete s[k]);Object.assign(s,n);s.prev={...input};}return s;
 }
 if(s.mode==="pause"){
  if(pressed.left||pressed.up)moveCursor(s,-1);if(pressed.right||pressed.down)moveCursor(s,1);
  for(let i=0;i<4;i++)if(pressed["select"+i]&&alive(s,i))s.cursor=i;
  if(pressed.start||pressed.attack||pressed.jump){
   if(alive(s,s.cursor)&&s.cursor!==s.active){s.active=s.cursor;s.p.attack=0;s.p.lunge=0;s.p.commit=0;s.p.hurtLock=0;s.p.guardHeld=0;s.p.parryUntil=0;s.guardActive=false;s.brace=false;s.tag=ENTRY.tag;if(s.forced)standDown(s);s.forced=false;notify(s,ROSTER[s.active].name+" IN",60);bark(s,s.active,["I GOT THIS.","KEEP MOVING.","LOOK THERE!","HERE WE GO."][s.active]);}
   s.mode="play";
  }
  return s;
 }
 if(pressed.start){s.guardActive=false;s.p.parryUntil=0;s.mode="pause";s.cursor=s.active;return s;}
 s.elapsed++;if(s.bark&&++s.bark.age>s.bark.text.length*2+90)s.bark=null;if(s.noticeT>0)s.noticeT--;if(s.tag)s.tag--;if(s.drag)s.drag--;if(s.weak)s.weak--;
 for(const r of s.roster){if(r.cooldown)r.cooldown--;if(r.bullet>0)r.bullet--;if(r.chain&&--r.chain===0)r.combo=0;if(r.reload){if(--r.reload===0){r.readyDelay=1;r.mag=GUN.mag;}}else if(r.readyDelay)r.readyDelay--;if(r.guard)r.guard--;if(r.special)r.special--;}
 if(s.farm){if(stage)stage.direct(s,input,kit);else direct(s,input);}
 if(s.mode!=="play")return s;
 const fromX=s.p.x;playerPhysics(s,input,pressed);if(s.mode!=="play"){s.ambush=null;return s;}
 if(stage){stage.afterPhysics(s,kit);if(s.mode!=="play"){s.ambush=null;return s;}}
 updateAmbush(s,fromX);
 enemies(s);if(s.mode!=="play")return s;
 updateShots(s);if(s.mode!=="play")return s;
 for(const e of s.effects)e.t--;s.effects=s.effects.filter(e=>e.t>0);
 // The camera is deliberately reversible, so dropped gear can be recovered.
 if(!s.bossLocked&&s.p.x>=screen(ARENA,10)&&count(s)>=2){s.bossLocked=true;notify(s,stage?stage.lockNote:s.farm?"SCALIE   STRIKE ON OPEN":"SCALIE! THE DOOR IS LOCKED",100);s.events.push("boss-door");}s.camera=s.bossLocked?LEVEL-W:clamp(Math.round(s.p.x-105),Math.max(0,CHECKS[s.checkIndex].x-24),LEVEL-W);
 const boss=s.enemies.find(e=>e.kind===BOSS);
 if(s.p.x>LEVEL-25){
  if(count(s)===3&&!boss.alive){s.mode="victory";s.won=true;s.event="victory";s.events.push("victory");}
  else if(s.noticeT===0)notify(s,count(s)<3?"FIND ALL THREE STASHES":stage?stage.guardNote:"SCALIE GUARDS THE EXIT",95);
 }
 return s;
}
function textState(s){
 const o={mode:s.mode,day:s.day||12,frame:s.frame,cursor:s.cursor,active:ROSTER[s.active]?.name,roster:s.roster.map((r,i)=>({name:ROSTER[i].name,hp:r.hp,dead:r.dead,reload:r.reload,mag:r.mag,cig:r.cig,pipe:r.pipe,triageUsed:r.triageUsed,guardStamina:r.guardStamina,guardCapacity:DEFENSE.capacity[i]})),event:s.event,events:s.events||[],bark:s.bark||null};
 if(s.endless)Object.assign(o,{endless:true,round:s.round});
 if(s.farm)o.farm={...s.farm,props:s.farm.props.filter(b=>Math.abs(b.x-s.p.x)<200)};
 if(stage)o.stage=stage.id;
 if(s.p)Object.assign(o,{coordinateSystem:"world pixels, x right, feet y down, HUD separate",player:{x:+s.p.x.toFixed(2),y:+s.p.y.toFixed(2),vx:+s.p.vx.toFixed(2),vy:+s.p.vy.toFixed(2),on:s.p.on,inv:s.p.inv,guard:!!s.guardActive,parryWindow:Math.max(0,(s.p.parryUntil||0)-s.frame+1)},camera:s.camera,ambush:s.ambush?{...s.ambush}:null,checkpoint:s.checkIndex,raisins:count(s),stashes:s.stashes,enemies:s.enemies.filter(e=>e.alive&&Math.abs(e.x-s.p.x)<160).map(e=>({kind:e.kind,x:+e.x.toFixed(1),hp:e.hp,y:+e.y.toFixed(1),state:boarding(s,e)?"boarded":e.mode,ticks:e.timer,attack:e.attackKind||""})),shots:s.shots.filter(q=>q.t>0&&Math.abs(q.x-s.p.x)<180).map(q=>({kind:q.kind,x:+q.x.toFixed(1),y:+q.y.toFixed(1),v:+q.v.toFixed(2),enemy:!!q.enemy})),bossAlive:s.enemies.find(e=>e.kind===BOSS).alive,boss:{hp:s.enemies.find(e=>e.kind===BOSS).hp,armor:s.enemies.find(e=>e.kind===BOSS).armor,mode:s.enemies.find(e=>e.kind===BOSS).mode},tag:s.tag,barriers:barriers(s),pipe:s.pipe,notice:s.notice,elapsed:s.elapsed});
 if(!stage&&s.farm&&s.bossLocked){
  const e=s.enemies.find(q=>q.kind==="scalie");
  Object.assign(o.boss,{opening:!!e.open&&!e.answered&&e.alive,returning:!!e.reboundPending,sweep:!!e.tailPending,vault:e.vault?.t||0});
 }
 return o;
}
// What a stage module is allowed to reach for.
const kit={screen,ARENA,LEVEL,GROUND,W,HUD,TYPES,ENEMY_MOVES,DUEL,DEFENSE,ROSTER,SEGMENTS,CHECKS,hurt,hit,notify,bark,startWind,beginSpecialWind,clampEnemyX,openHeavy,breakProp,splinters,allowCommit,committed,count,bounds,onFloor};
return {W,H,HUD,PLAY,LEVEL,GROUND,ROSTER,FLOORS,SEGMENTS,PITS,PLATS,LADDERS,CHECKS,TYPES,ENEMY_MOVES,AMBUSH,DEFENSE,HURT,HOLDS,PURSUIT_SPEED,DUEL,COMBAT_PHYSICS,SCALIE_CHARGE,ENTRY,LEAP,GUN,GUNFIRE,PUNCH,PIPE,create,newRun,step,textState,groundAt,count,barriers,bounds,endlessHpBonus,endlessTempo,BOSS,id:stage?stage.id:1};
}
// Exported calls that take a game state follow that state's stage, so one menu flow can cross levels.
function face(api){
 const view={...api};
 view.tick=(s,input)=>own(s).step(s,input);
 for(const k of ["textState","barriers","bounds"])view[k]=s=>own(s)["_"+k](s);
 view["_textState"]=api.textState;view["_barriers"]=api.barriers;view["_bounds"]=api.bounds;view.step=api.step;
 return view;
}
const base=face(build());
base.register=stage=>{const view=face(build(stage));stages[stage.id]=view;if(stage.id===2)base.stage2=view;return view;};
base.stageOf=own;
return base;
});
