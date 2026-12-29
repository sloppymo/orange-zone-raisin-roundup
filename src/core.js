/* Original Orange Zone arcade adaptation. Core runs in Node or browser. */
(function(root,factory){const api=factory();if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.OrangeCore=api;})(typeof globalThis!=="undefined"?globalThis:this,function(){
"use strict";
const W=256,H=224,HUD=32,PLAY=192,LEVEL=5888,ARENA=LEVEL/W;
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
const DEFENSE={window:6,rearm:24,stagger:32,inv:12,capacity:[3,3,3,4],rechargeGap:24};
const DUEL={near:100,gap:14,guardWind:26,exhausted:40,shed:34,tailWind:26,tailGap:16,tailRecover:32};
const SEGMENTS=[[0,610,GROUND],[630,2210,GROUND],[2230,2810,GROUND],[2830,3890,GROUND],[3910,4490,GROUND],[4510,LEVEL,GROUND]];
const PLATS=[];
const LADDERS=[];
const screen=(n,x)=> (n-1)*256+x;
function platform(n,a,b,y){PLATS.push([screen(n,a),screen(n,b),y]);}
function ladder(n,x,top,bottom=GROUND){LADDERS.push({x:screen(n,x),top,bottom});}
// Heights are chosen for reach and for fairness: 128 is one hop for everybody, 116 is direct for Diego and Philippe and a
// second step for Croc and Clyde, 104 is a ladder or a second step. Nothing stands 24 px above a Heavy or Scalie: from there
// a rifle could reach them and they could never answer.
for(const n of [2,3,5,7,16,18]){platform(n,104,147,128);platform(n,170,220,116);}
platform(4,95,193,128);ladder(4,105,128);
platform(6,88,188,128);
platform(9,26,171,128);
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
const FLOORS=SEGMENTS.concat(PLATS).map(([a,b,y])=>({a,b,y,ground:y===GROUND}));
const STASHES=[{x:screen(4,146),y:116},{x:screen(13,167),y:92},{x:screen(ARENA,178),y:104}];
const CHECKS=[{x:24,at:0,gate:0},{x:screen(8,24),at:screen(8,24),gate:1},{x:screen(16,24),at:screen(16,24),gate:2}];
// Six one-time arrivals per raid, four from scenery and two from the rear screen, not an endless random spawn
// loop. The first crosses the yard, two interrupt the rifle lanes, and the
// last presses the barn crowd. No boss, checkpoint, door or pit spawns.
const AMBUSH={reveal:32,linger:24,grace:26,pursuit:1.3,edgeWarn:18,edgeSpeed:2.4,edgeLinger:110,slots:[
 {at:screen(6,90),kind:"zed"},
 {at:screen(10,124),kind:"hunter"},
 {at:screen(19,100),kind:"zed"},
 {at:screen(21,106),kind:"hunter"},
 {at:screen(12,174),kind:"zed",edge:true},
 {at:screen(20,168),kind:"hunter",edge:true}
]};
const ENEMY_SEEDS=[];
function spawn(n,kind,x,y=GROUND){ENEMY_SEEDS.push([kind,screen(n,x),y]);}
// The yard: one new idea per screen, then the first crowd.
spawn(2,"rotter",112);spawn(2,"rotter",211);           // a slow body on open ground, twice
spawn(3,"zed",206);                                    // the first thrower, past the gap, with room to read the rib
spawn(4,"rotter",172,128);spawn(4,"zed",226);          // raisins upstairs, ribs down the hallway
spawn(5,"rotter",128);spawn(5,"zed",196);              // a body in front of a thrower: hop the rib, mind the landing
spawn(6,"hunter",168);                                 // the first Hunter, alone
spawn(7,"rotter",140);spawn(7,"zed",158);           // a close pair: learn to respond to a rib behind a body
// The silos: every screen has two lanes and a different reason to pick one.
spawn(9,"zed",242);                                    // a pit with ribs coming across; the pipe overhead is the calm way over
spawn(10,"rotter",150);spawn(10,"shriek",186,104);     // the first Shrieker, out of reach above a fight
spawn(11,"heavy",176);                                 // open floor, nothing to snipe from
spawn(13,"hunter",136);spawn(13,"shriek",186,104);     // the Hunter leaps through the pipe walk; the Shrieker sits on the raisins
spawn(14,"rotter",150);spawn(14,"zed",208,128);        // low road is a brawl, high road is a firing line
spawn(15,"hunter",124);spawn(15,"zed",196);            // ribs ask for a hop, the Hunter punishes the same hop twice
// The barn: known pieces, less room.
spawn(16,"rotter",172);for(const x of [190,208])spawn(16,"zed",x);        // the mob at the door, with a clear landing after the pit
spawn(17,"heavy",164);spawn(17,"shriek",184,104);      // silence the loft first, or fight the Heavy weakened
spawn(19,"rotter",150,104);spawn(19,"hunter",168);     // a guarded meal upstairs, a quicker and meaner way below
spawn(20,"shriek",130,116);spawn(20,"hunter",182);spawn(20,"zed",228);   // everything small at once
for(const x of [130,148,166])spawn(21,"rotter",x);     // the harvest: a tight row to cut down after the exam
spawn(ARENA,"scalie",132);
// Endless Raid. A call-up is three foes, one for each part of the farm, and each one turns a known encounter into a new question.
// Rounds 2 to 7 add the first six in order, so the quiet screens fill up one by one. From round 8 the raid draws a different
// hand from all twelve every round, instead of repeating one line-up with more health. The same round is always the same raid.
// Never another gate Heavy or boss; Hunters only on open ground, clear of the pits.
const CALL_UPS=[
 [[6,"zed",232],[12,"zed",186],[18,"rotter",84]],
 [[3,"rotter",158],[14,"shriek",112,128],[17,"rotter",60]],
 [[2,"zed",242],[10,"hunter",84],[21,"shriek",206]],
 [[5,"hunter",236],[15,"rotter",162],[19,"shriek",190,104]],
 [[7,"shriek",190,116],[13,"zed",60,128],[18,"zed",212]],
 [[4,"hunter",128],[8,"hunter",190],[22,"hunter",176]],
 [[3,"shriek",190,116],[11,"shriek",92,104],[16,"shriek",204,116]],
 [[2,"hunter",172],[12,"hunter",136],[21,"hunter",232]],
 [[5,"zed",214],[14,"zed",166,128],[22,"zed",206]],
 [[6,"rotter",116],[8,"rotter",164],[19,"rotter",96]],
 [[4,"zed",146,128],[10,"zed",78,128],[18,"rotter",112]],
 [[7,"rotter",92],[15,"shriek",192,104],[20,"rotter",84]]
].map(trio=>trio.map(([n,k,x,y=GROUND])=>[k,screen(n,x),y]));
const roundNumber=r=>Math.max(1,Math.min(9999,Math.floor(Number(r)||1)));
function callUps(r){
 // Five and twelve share no factor: the hand is new every round for twelve rounds, then comes back tougher.
 const n=r<8?r-1:Math.min(9,6+Math.floor((r-7)/3)),first=r<8?0:(r-7)*5;
 return Array.from({length:n},(_,i)=>CALL_UPS[(first+i)%CALL_UPS.length]).flat();
}
function raidEnemies(opts){
 const r=opts.endless?roundNumber(opts.round):1;
 const e=ENEMY_SEEDS.concat(callUps(r)).map(newEnemy);
 // Durability keeps its slow climb of one step every three rounds. Company, not health, carries the later rounds. All wind-up timings stay.
 const hpBonus=Math.floor((r-1)/3);
 if(hpBonus)for(const x of e){const b=x.kind==="heavy"||x.kind==="scalie"?hpBonus*2:hpBonus;x.hp+=b;x.max+=b;}
 return e;
}
const PICKUPS=[{kind:"fruit",x:screen(4,174),y:116},{kind:"fruit",x:screen(11,114),y:92},{kind:"cig",x:screen(15,50),y:140},{kind:"fruit",x:screen(18,196),y:104},{kind:"mre",x:screen(19,122),y:92},{kind:"fruit",x:screen(22,120),y:140}];
const TYPES={
 rotter:{hp:2,h:24,w:14,speed:.4,range:90,reach:12,wind:20,damage:1},
 zed:{hp:4,h:24,w:10,speed:.5,range:110,reach:16,wind:24,damage:1},
 hunter:{hp:3,h:20,w:12,speed:.65,range:120,reach:20,wind:36,damage:1},
 shriek:{hp:3,h:24,w:10,speed:.22,range:120,reach:22,wind:40,damage:1},
 heavy:{hp:12,h:32,w:18,speed:.3,range:110,reach:20,wind:48,damage:2},
 scalie:{hp:30,h:32,w:32,speed:.4,range:180,reach:24,wind:30,damage:2}
};
// Second attacks. These are deliberately narrow in range and long in warning:
// they add texture to an encounter without removing the original close punish.
const ENEMY_MOVES={
 rotter:{key:"scurry",wind:28,cool:170,min:16,max:40,vert:10,time:24,speed:1.1,height:14,damage:1,recover:32,wait:85},
 zed:{key:"rib",wind:32,cool:230,min:32,max:104,vert:12,speed:1.8,damage:1,recover:32,wait:90},
 hunter:{key:"rush",wind:26,cool:190,min:28,max:56,vert:10,time:18,speed:2.1,height:18,damage:1,recover:30,wait:80},
 heavy:{key:"charge",wind:56,cool:300,min:34,max:72,vert:8,time:36,speed:1.3,height:22,damage:2,recover:44,wait:120},
 shriek:{key:"gouge",wind:30,cool:230,max:34,damage:1,recover:38,wait:120},
 scalie:{key:"backhand",wind:34,cool:210,max:18,vert:18,damage:2,recover:54,wait:100}
};
// Croc: five rounds, then a deterministic 1.8-second reload (1.1 with cigarettes); planted rounds hit harder and come faster.
// Range is set by the stance at the trigger pull: `life` is ticks of flight at 4.6 px, so planted rounds reach 128.8 px and walking rounds 92.
const SCALIE_CHARGE={key:"scalie-charge",wind:36,cool:150,min:38,max:175,vert:28,time:54,speed:3.1,height:15,damage:2,recover:62,wait:36};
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
 mass:{rotter:1.0,shriek:.65,hunter:.78,zed:.76,heavy:.39,scalie:.28},
 armorScale:.50,
 weapon:{bullet:1.35,kick:2.15,unarmed:1.45,punch1:1.60,slash:2.35,pipe:3.20,"pipe-throw":4.10,punch2:4.30,pull:.22,ult:2.70},
 state:{idle:1.0,recover:1.0,wind:.34,hunch:.45,guard:.50,pounce:.55},
 classMax:{rotter:5.0,shriek:3.8,hunter:4.0,zed:4.0,heavy:2.4,scalie:1.8},
 decay:.60,stop:.08,walkHold:.16,windMax:1.05,poiseTicks:60,loadCap:4.5,deathScale:1.12,breakMin:1.5
};
function kbPoiseScale(load,weapon,wasMode,kind){
 if(load<=.01)return 1.0;
 if(weapon==="punch2"&&wasMode!=="wind"&&load<=1.9)return kind==="heavy"||kind==="scalie"?.72:.90;
 // A haymaker always shoves a standing body a little, even deep into an exchange. It never adds stun.
 if(weapon==="punch2"&&wasMode!=="wind")return kind==="heavy"||kind==="scalie"?.45:.50;
 if(load<1.7)return .55;
 if(load<3.1)return .25;
 return kind==="heavy"||kind==="scalie"?.18:0;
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
  const wCap=K.windMax*(e.kind==="heavy"?.46:e.kind==="scalie"?.42:e.kind==="shriek"?.62:1.0);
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
 if(e.kind==="scalie"&&(s.bossLocked||prevX>=screen(ARENA,0))){lo=screen(ARENA,22);hi=LEVEL-26;}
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
function onFloor(x){return SEGMENTS.find(([a,b])=>x>=a&&x<b);}
function newEnemy([kind,x,y],i){return {id:i,kind,x,y,ground:y,vx:0,vy:0,face:-1,hp:TYPES[kind].hp,max:TYPES[kind].hp,armor:kind==="scalie"?12:0,maxArmor:kind==="scalie"?12:0,evade:kind==="hunter"?2:0,home:x,timer:0,mode:"idle",wait:45+i%19,cycle:240,moveCool:50+(i*37)%90,hit:0,stun:0,alive:true,hunchDamage:0,kbv:0,kbLoad:0,kbPoise:0,kbTick:-1,alertUntil:0,answerUntil:0,chargeCool:0,wovenAt:-999,coverAt:0,longRun:false,hitDir:0,hitKind:"",kbStrength:0};}
function enemyMove(kind){return ENEMY_MOVES[kind];}
function activeMove(e){return e.attackKind===SCALIE_CHARGE.key?SCALIE_CHARGE:enemyMove(e.kind);}
const committed=e=>e.mode==="wind"||e.mode==="rush"||e.mode==="pounce";
const alerted=(s,e)=>e.alertUntil>s.frame,answering=(s,e)=>e.answerUntil>s.frame;
function hearGunfire(s,e){
 if(GUNFIRE.alert)for(const q of s.enemies)if(q.alive&&q.ground===e.ground&&Math.abs(q.x-e.x)<=GUNFIRE.near)q.alertUntil=s.frame+GUNFIRE.alert;
}
function closeRisk(s,e){return Math.abs(e.x-s.p.x)<=DUEL.near&&Math.abs(e.y-s.p.y)<=54;}
function allowCommit(s,e){
 // While one foe makes a long run at the shooter, from its first warning tick, nothing else starts an attack.
 if(s.enemies.some(q=>q!==e&&q.alive&&q.longRun&&committed(q)))return false;
 if(!closeRisk(s,e))return true;
 return !(s.commitGapUntil>s.frame)&&!s.enemies.some(q=>q!==e&&q.alive&&closeRisk(s,q)&&committed(q));
}
function openHeavy(s,e){
 const recovery=e.mode==="recover"?Math.max(e.timer||0,DUEL.exhausted):DUEL.exhausted;
 e.exhaustedUntil=s.frame+recovery;
 e.mode="recover";e.timer=recovery;e.wait=Math.max(e.wait,30);e.vx=0;e.guardHits=0;e.attackKind="";e.strike="";delete e.strikeAt;
}
function beginSpecialWind(s,e,key,ticks){
 e.mode="wind";e.attackKind=key;e.timer=ticks;e.vx=0;e.mob=false;e.strikeSpan=0;e.face=Math.sign(s.p.x-e.x)||e.face;
 s.events.push(key==="tail"?"cue-scalie-punch":"cue-"+e.kind,"enemy-move-"+key);
}
function canEnemyMove(s,e,dist,vertical){
 const m=enemyMove(e.kind);
 const answer=answering(s,e);
 if(!m||e.wait!==0||e.moveCool>0&&!answer||!allowCommit(s,e))return false;
 if(answer&&s.enemies.some(q=>q!==e&&q.alive&&committed(q)))return false;
 if(e.kind==="shriek")return s.p.y<e.y-2&&s.p.y>e.y-54&&dist<=m.max;
 if(vertical>m.vert)return false;
 if(e.kind==="scalie")return dist<=m.max;
 return dist>=m.min&&dist<=(answer?GUNFIRE.notice:m.max);
}
function beginEnemyMove(s,e,m){
 e.mode="wind";e.attackKind=m.key;e.strikeSpan=0;e.timer=e.kind==="scalie"&&e.shed?Math.max(24,m.wind-4):m.wind;e.vx=0;e.moveCool=m.cool;e.mob=false;
 e.longRun=answering(s,e);
 s.event=e.kind==="scalie"?"cue-scalie-punch":"cue-"+e.kind;
 s.events.push(s.event,"enemy-move-"+m.key);
}
function finishEnemyMove(s,e,m,dist,vertical){
 const p=s.p;
 e.interrupted=false;e.kbLoad=0;e.kbPoise=0;e.wait=m.wait;
 if(m.key==="rib"){
  e.mode="recover";e.timer=m.recover;e.vx=0;e.strikeAt=s.frame;e.strike="rib-throw";e.strikeSpan=m.recover;
  s.shots.push({x:e.x+e.face*9,y:e.y-15,v:e.face*m.speed,damage:m.damage,kind:"rib",t:58,enemy:true,hit:[]});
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
function newRun(index=0,day=12,opts={}){return {day,mode:"play",...(opts.endless?{endless:true,round:roundNumber(opts.round)}:{}),knockback:opts.knockback!==false,deathRecoil:opts.deathRecoil!==false,roster:ROSTER.map(person),active:index,cursor:index,p:{x:24,y:GROUND,vx:0,vy:0,face:1,on:true,inv:0,anim:0,attack:0,lunge:0,commit:0},checkIndex:0,camera:0,safeX:24,safeY:GROUND,tag:0,deathTimer:0,drag:0,weak:0,bossLocked:false,frame:0,elapsed:0,stashes:STASHES.map(s=>({...s,taken:false})),enemies:raidEnemies(opts),ambushSlots:AMBUSH.slots.map(()=>"new"),ambush:null,shots:[],effects:[],pipe:null,bonus:PICKUPS.map(b=>({...b,taken:false})),score:0,notice:"FIND THREE RAISIN STASHES",noticeT:140,prev:{},gameOver:false,won:false,deathCount:0,event:"",events:[],bossWait:0};}
function create(day=12,opts={}){return {day,mode:"title",...(opts.endless?{endless:true,round:roundNumber(opts.round)}:{}),knockback:opts.knockback!==false,deathRecoil:opts.deathRecoil!==false,cursor:0,frame:0,prev:{},roster:ROSTER.map(person),active:0,event:""};}
function alive(s,i){return !!s.roster[i]&&!s.roster[i].dead&&s.roster[i].hp>0;}
function count(s){return s.stashes.filter(x=>x.taken).length;}
function moveCursor(s,dir){for(let j=1;j<=4;j++){let i=(s.cursor+4+dir*j)%4;if(alive(s,i)){s.cursor=i;break;}}}
function resetInPlace(s,index){const day=s.day||12,opts={knockback:s.knockback!==false,deathRecoil:s.deathRecoil!==false,endless:s.endless,round:s.round};for(const k of Object.keys(s))delete s[k];Object.assign(s,newRun(index,day,opts));}
function bark(s,who,text){s.bark={who,text:String(text).toUpperCase().slice(0,52),age:0};}
function notify(s,msg,t=105){s.notice=msg;s.noticeT=t;s.event=msg;
 const cue=msg.startsWith("RAISINS ")?"raisin":msg.startsWith("TRIAGE TEAM")?"triage":msg==="PIPE RECOVERED"?"pipe-pickup":msg==="RELOADING"?"reload":msg==="TOO QUIET..."||msg==="KNOCK KNOCK"?"checkpoint":msg.includes("+1 PIP")||msg.includes("FULL HEALTH")?"pickup":msg==="GET OVER HERE!"?"pull":"";
 if(cue)s.events?.push(cue);if(msg==="LET GOD SORT EM OUT!")bark(s,1,"LET GOD SORT 'EM OUT!");if(msg.startsWith("LOOK THERE!"))bark(s,2,"LOOK THERE!");if(msg==="TENACIOUS!")bark(s,3,msg);}
function enemyNear(s,e){return e.alive&&Math.abs(e.x-s.p.x)<240;}
function hit(s,e,amount,knock=0,stun=0,weapon="slash",owner=s.active){
 if(!e.alive||amount<=0)return;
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
 if(shotAt&&fromFront&&(e.kind==="heavy"||e.kind==="scalie")&&e.mode!=="recover"&&e.mode!=="hunch"){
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
 // Earned recovery rewards a measured counter regardless of the hero.
 if(e.kind==="heavy"&&e.exhaustedUntil>s.frame&&weapon!=="punch2"&&weapon!=="pipe-throw")amount+=1;
 // An unarmored Scalie protects its front while waiting; open windows are
 // hunch, recovery, rear/flank, and to a lesser degree the visible windup.
 if(e.kind==="scalie"&&e.armor===0&&!e.shed&&fromFront){
   if(e.mode==="idle"){e.guarded=8;e.hitDir=dir;e.hitKind="block";e.kbStrength=0;s.events?.push("block");if(s.noticeT===0)notify(s,"BAIT THE PUNCH THEN STRIKE",45);return;}
   if(e.mode==="wind")amount=Math.min(amount,1);
 }
 const wasMode=e.mode,wasArmored=e.armor>0;
 let brokeHunch=false;
 if(e.mode==="hunch"){e.hunchDamage+=amount;if(e.hunchDamage>=3){e.mode="recover";e.timer=45;e.cycle=240;brokeHunch=true;}}
 const absorbed=Math.min(e.armor,amount);e.armor-=absorbed;amount-=absorbed;
 const shattered=absorbed>0&&e.armor===0;
 e.hp-=amount;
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
   e.shed=true;e.armor=0;e.maxArmor=0;e.mode="recover";e.timer=DUEL.shed;e.wait=18;e.vx=0;e.attackKind="";e.strike="";delete e.strikeAt;e.tailPending=false;e.shedAt=s.frame;
   s.events.push("scalie-shed");s.effects.push({k:"plate-shed",x:e.x,y:e.y-17,t:24});
  }
  if(e.shed){e.maxArmor=0;e.armor=0;}else{e.maxArmor=e.hp<=15?4:e.hp<=22?8:12;e.armor=Math.min(e.armor,e.maxArmor);}
 }
 e.hit=8;
 e.stun=Math.max(e.stun,(e.kind==="heavy"||e.kind==="scalie"||e.mode==="wind"&&e.interrupted)?0:stun);
 if(e.hp<=0){
  e.alive=false;e.hp=0;e.deathAt=s.frame;s.events?.push("enemy-death");s.score+=e.kind==="scalie"?1000:100;
  s.effects.push({x:e.x,y:e.y-12,t:16,k:"dust"});
  if(e.kind==="scalie")notify(s,"SCALIE DOWN. GET TO THE GATE!",150);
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
   const target=frontTargets(s,14)[0];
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
  const target=frontTargets(s,96).find(e=>e.kind!=="scalie"&&e.kind!=="heavy"&&Math.abs(e.x-p.x)>=32);
  if(!target){notify(s,"NO ZED IN REACH",40);return;}
  r.special=240;r.cooldown=12;r.combo=1;r.chain=PUNCH.chain;target.x=clampEnemyX(s,target,p.x+p.face*17,true);target.stun=22;hit(s,target,1,p.face*.4,30,"pull");p.attack=9;notify(s,"GET OVER HERE!",55);
 }
}
function hurt(s,fromX,damage=1,force=false,attacker=null){
 const p=s.p,r=s.roster[s.active];if(p.inv&&!force)return false;
 if(!force&&p.on&&!p.climb&&(fromX-p.x)*p.face>=0){
  if(s.guardActive&&p.parryUntil>=s.frame){
   p.parryUntil=0;p.inv=DEFENSE.inv;p.vx=0;r.guard=15;
   if(attacker){attacker.parryAt=s.frame;attacker.stun=Math.max(attacker.stun||0,DEFENSE.stagger);}
   s.effects.push({k:"parry",x:p.x+p.face*12,y:p.y-14,t:10,face:p.face});
   s.event="parry";s.events.push("parry");return false;
  }
  if(s.guardActive||(s.active===3&&s.brace)){
   const cost=damage>1?2:1;
   if(r.guardStamina>=cost){
    r.guardStamina-=cost;
    if(s.active===3&&s.brace){r.guard=15;p.inv=12;s.events?.push("brace-clyde");p.vx=-p.face*.6;return false;}
    if(damage<=1){r.guard=10;p.inv=DEFENSE.inv;p.vx=-p.face*.7;s.events.push("guard-block");return false;}
    // Other survivors can absorb light blows, but a heavy strike still costs a pip.
    damage--;s.events.push("guard-chip");
   }else{
    r.guardStamina=0;s.brace=false;s.events.push("guard-break");
    notify(s,"GUARD BROKEN! LAND HITS",72);
   }
  }
 }
 p.lunge=0;p.commit=0;p.parryUntil=0;s.guardActive=false;r.hp=Math.max(0,r.hp-damage);if(s.active===3&&r.hp===0&&!r.tenacious){r.hp=1;r.tenacious=true;notify(s,"TENACIOUS!",90);}p.inv=60;p.vx=(fromX>p.x?-1:1)*1.8;p.vy=-2.1;p.on=false;
 s.event="hurt";s.events?.push("hurt");if(r.hp===0)lose(s,false);
 return true;
}
function lose(s,pit){
 s.ambush=null;
 const i=s.active,r=s.roster[i];if(r.dead)return;
 r.hp=0;r.dead=true;r.reload=0;r.cast=0;s.p.lunge=0;s.p.commit=0;s.deathCount++;
 notify(s,ROSTER[i].name+" IS DOWN.",155);bark(s,i,ROSTER[i].name+" IS DOWN.");s.p.x=s.safeX;s.p.y=s.safeY;s.p.vx=0;s.p.vy=0;s.p.inv=0;
 s.deathTimer=60;s.mode="death";s.event="death";s.events?.push("death");
}
function recoverPit(s){
 const p=s.p,r=s.roster[s.active];if(p.early)p.early=0;p.lunge=0;p.commit=0;
 if(r.hp>1)hurt(s,p.x,1,true);else p.inv=60;
 if(s.mode==="play"){s.ambush=null;p.x=s.safeX;p.y=s.safeY;p.vx=0;p.vy=0;p.inv=60;notify(s,"PIT: -1 PIP",90);}
}
function playerPhysics(s,input,pressed){
 const p=s.p,c=ROSTER[s.active],r=s.roster[s.active],wasOn=p.on;
 const ladder=LADDERS.find(l=>Math.abs(p.x-l.x)<6&&p.y>=l.top-1&&p.y<=l.bottom+2);
 const commit=p.commit>0;if(commit)p.commit--;
 s.brace=s.active===3&&input.down&&p.on&&!ladder&&!commit;p.crouch=s.active!==3&&input.down&&p.on&&!ladder;
 const h=(input.right?1:0)-(input.left?1:0);
 if(h&&!s.brace&&!commit)p.face=h;
 const aim=s.brace||p.crouch||s.tag||r.cast||commit?0:h*c.speed*(s.drag?.5:1);
 p.vx+=(aim-p.vx)*(p.on?.35:.18);
 if(Math.abs(p.vx)<.025)p.vx=0;
 // Opt-in only: a jump pressed up to five ticks before landing happens on landing.
 if(input.early&&pressed.jump&&!p.on&&!p.climb)p.early=s.frame+5;
 if((pressed.jump||p.early>=s.frame&&!p.climb)&&p.on&&!s.brace&&!(s.active===1&&r.cast>0&&r.castKind==="ultimate")){if(p.early)p.early=0;p.vy=-c.jump;p.on=false;p.lunge=0;p.commit=0;if(ladder&&(input.up||input.down))p.ladderRelease=ladder.x;s.event="jump";s.events?.push("jump");}
 if(!input.jump&&p.vy<-2.6)p.vy=-2.6;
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
 p.climb=false;if(ladder&&(input.up||input.down)&&!input.attack&&!s.tag&&!r.cast&&!commit&&p.ladderRelease!==ladder.x){p.climb=true;if(p.early)p.early=0;p.lunge=0;p.commit=0;p.x=ladder.x;p.y=clamp(oldY+(input.up?-1.15:1.15),ladder.top,ladder.bottom);p.vy=0;p.on=p.y===ladder.top||p.y===ladder.bottom;}else
 if(p.vy>=0){
  let surface=Infinity;
  for(const f of FLOORS){if(p.x+4>f.a&&p.x-4<f.b&&oldY<=f.y+.04&&p.y>=f.y)surface=Math.min(surface,f.y);}
  if(surface!==Infinity){p.y=surface;p.vy=0;p.on=true;}
 }
 // Guard is only live after support/climb state has been resolved. Down+Z
 // still crouch-attacks; Clyde retains his original committed brace.
 s.guardActive=!!(input.down&&!input.up&&!input.jump&&!input.attack&&!input.special&&p.on&&!ladder&&!p.climb&&!commit&&!p.attack&&!r.cast&&!s.tag);
 if(!s.guardActive)p.parryUntil=0;
 else if(pressed.down&&s.frame>=(p.parryReadyAt||0)){
  p.parryUntil=s.frame+DEFENSE.window-1;p.parryReadyAt=s.frame+DEFENSE.rearm;
 }
 if(!wasOn&&p.on&&!p.climb)s.events?.push("land");if(p.on&&!p.climb&&p.kicked)delete p.kicked;
 p.anim+=Math.abs(p.vx);if(p.attack)p.attack--;if(p.inv)p.inv--;
 if(p.y>PLAY+20){recoverPit(s);return;}
 if(p.on&&groundAt(p.x)){s.safeX=p.x;s.safeY=p.y;}
 if(!s.pantryBarked&&s.active===0&&p.x>=screen(4,35)&&p.x<screen(4,235)){s.pantryBarked=true;bark(s,0,"NOPE. NOPE.");}
 for(let j=s.checkIndex+1;j<CHECKS.length;j++){if(p.x>=CHECKS[j].at&&p.on&&groundAt(p.x)&&count(s)>=CHECKS[j].gate){s.checkIndex=j;for(const hero of s.roster){hero.triageUsed=false;hero.ultUsed=false;if(!hero.dead){hero.guardStamina=DEFENSE.capacity[s.roster.indexOf(hero)];hero.guardRefillAt=0;}}notify(s,j===1?"TOO QUIET...":"KNOCK KNOCK",100);}}
 if(!s.tag&&!s.brace&&!r.cast&&input.attack&&(!input.up||s.active===1&&!p.on&&!p.climb))performAttack(s,input);
 if(!s.brace&&(pressed.special||(pressed.attack&&input.up)))special(s);
 if(s.pipe&&s.pipe.air>0){if(--s.pipe.air===0)s.events.push("pipe-land");}
 else if(s.active===2&&s.pipe){s.pipe.age=(s.pipe.age||0)+1;if(Math.abs(p.x-s.pipe.x)<13&&Math.abs(p.y-s.pipe.y)<20||s.pipe.age>=180&&(s.pipe.x<bounds(s).left||s.pipe.x>bounds(s).right||Math.abs(p.x-s.pipe.x)>W||!groundAt(s.pipe.x)||Math.abs(s.pipe.y-p.y)>24)){r.pipe=true;s.pipe=null;r.special=Math.max(r.special,PIPE.rearm);notify(s,"PIPE RECOVERED",65);}}
 for(const b of s.stashes){if(!b.taken&&(b!==s.stashes[2]||!s.enemies.find(e=>e.kind==="scalie").alive)&&Math.abs(p.x-b.x)<14&&Math.abs(p.y-12-b.y)<20){b.taken=true;s.score+=300;notify(s,"RAISINS "+count(s)+"/3",105);}}
 // Philippe spots optional supplies. Only him can claim them; never a required stash.
 for(const b of s.bonus){if(!b.taken&&Math.abs(p.x-b.x)<12&&Math.abs(p.y-12-b.y)<18){
 if(b.kind==="cig"&&s.active!==1){if(s.noticeT===0)notify(s,"ONLY CROC SMOKES THESE",65);continue;}
 if(b.kind!=="cig"&&r.hp>=c.hp)continue;
 b.taken=true;if(b.kind==="cig"){r.cig=true;if(r.reload>GUN.reloadCig)r.reload=GUN.reloadCig;notify(s,"CROC RELOADS FASTER",90);}else{r.hp=b.kind==="mre"?c.hp:Math.min(c.hp,r.hp+1);notify(s,(s.active===2?"LOOK THERE! ":"")+(b.kind==="mre"?"MRE FULL HEALTH":"FRUIT +1 PIP"),90);}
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
   // Keep the same round health increment as the other ordinary foes.
   const bonus=s.endless?Math.floor((s.round-1)/3):0;e.hp+=bonus;e.max+=bonus;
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
  if(e.x<s.camera||e.x>=s.camera+W){if(e.mode==="wind"||e.mode==="pounce"||e.mode==="rush"){e.mode="idle";e.wait=40;e.vx=0;e.y=e.ground;e.vy=0;e.attackKind="";}e.kbv=0;continue;}
  const t=TYPES[e.kind],dx=p.x-e.x,dist=Math.abs(dx),vertical=Math.abs(p.y-e.y),dir=Math.sign(dx)||1;
  const wasCommitted=committed(e),wasNear=closeRisk(s,e);
  if(e.hit)e.hit--;if(e.guarded)e.guarded--;if(e.moveCool>0)e.moveCool--;if(e.chargeCool>0)e.chargeCool--;
  if(e.kbPoise>0&&--e.kbPoise===0)e.kbLoad=0;
  if(e.stun){e.stun--;e.vx*=.65;}
  if(e.kind==="scalie"&&e.mode!=="hunch"&&e.cycle>0)e.cycle--;
  if(e.mode==="idle"&&(!e.stun||e.interrupted||e.kind==="heavy"||e.kind==="scalie")){e.face=dir;if(e.wait>0)e.wait--;if(e.kind!=="scalie")e.cycle--;
   if(e.kind==="scalie"&&!e.shed&&e.cycle<=0){e.mode="hunch";e.timer=60;e.hunchDamage=0;e.vx=0;s.event="cue-scalie";s.events.push(s.event);}
   else if(e.kind==="heavy"&&e.cycle<=0){e.mode="guard";e.timer=90;e.cycle=240;e.vx=0;e.guardHits=0;}
   else if(e.kind==="scalie"&&s.bossLocked&&e.wait===0&&e.chargeCool===0&&dist>=SCALIE_CHARGE.min&&dist<=SCALIE_CHARGE.max&&vertical<=SCALIE_CHARGE.vert&&allowCommit(s,e)){
    beginSpecialWind(s,e,SCALIE_CHARGE.key,SCALIE_CHARGE.wind);
    e.chargeCool=SCALIE_CHARGE.cool;e.longRun=true;
   }
   else if(vertical<20&&e.wait===0&&dist<=t.reach+3&&allowCommit(s,e)){
    const m=enemyMove(e.kind);
    if(canEnemyMove(s,e,dist,vertical))beginEnemyMove(s,e,m);
    else{e.mode="wind";e.attackKind="";e.strikeSpan=0;e.mob=e.kind==="zed"&&s.enemies.filter(q=>q.alive&&q.kind==="zed"&&Math.abs(q.x-e.x)<=48&&Math.abs(q.y-e.y)<10).length>=3;e.timer=e.mob?30:e.kind==="scalie"&&(e.hp<=15||e.shed)?24:t.wind;e.vx=0;s.event=e.kind==="scalie"?"cue-scalie-punch":"cue-"+e.kind;s.events.push(s.event);}
   }
   else if(e.wait===0&&canEnemyMove(s,e,dist,vertical))beginEnemyMove(s,e,enemyMove(e.kind));
   else if(e.kind==="hunter"&&e.wait===0&&dist<104&&dist>26&&allowCommit(s,e)){e.mode="wind";e.attackKind="";e.strikeSpan=0;e.timer=36;e.vx=0;s.event="cue-hunter";s.events.push(s.event);}
   else if(e.kind==="shriek"&&e.wait===0&&dist<125&&allowCommit(s,e)){e.mode="wind";e.attackKind="";e.strikeSpan=0;e.timer=40;e.vx=0;s.event="cue-shriek";s.events.push(s.event);}
   else if(dist<(e.ambush?Math.max(110,t.range):alerted(s,e)?Math.max(t.range,GUNFIRE.notice):t.range)&&vertical<22){e.vx=dist>t.reach-2?dir*(e.ambush?AMBUSH.pursuit:t.speed):0;}
   else e.vx=0;
  }else if(e.mode==="wind"){
   e.vx=0;
   if(e.kind==="rotter"&&e.attackKind==="scurry"){
    if(e.timer===13)s.events.push("rotter-hitch");
    if(e.timer===5)s.events.push("rotter-release");
   }
   if(e.stun&&e.kind!=="heavy"&&e.kind!=="scalie"&&!e.interrupted){e.interrupted=true;e.mode="recover";e.timer=25;}
   else if(--e.timer<=0){
    if(e.attackKind==="guard-bash"){
     const connected=dx*e.face>=-4&&dist<30&&vertical<18;
     if(connected&&hurt(s,e.x,2,false,e))s.events.push("enemy-hit-guard-bash");
     e.mode="recover";e.timer=42;e.wait=95;e.strikeAt=s.frame;e.strike="attack";e.strikeSpan=42;
     if(!connected){openHeavy(s,e);e.strikeAt=s.frame;e.strike="attack";e.strikeSpan=e.timer;}s.events.push("enemy-guard-bash");
    }else if(e.attackKind==="tail"){
     if(dx*e.face>=-4&&dist<35&&vertical<12&&p.y>=e.y-10&&hurt(s,e.x,1,false,e))s.events.push("enemy-hit-tail");
     e.mode="recover";e.timer=DUEL.tailRecover;e.wait=85;e.strikeAt=s.frame;e.strike="tail";e.strikeSpan=DUEL.tailRecover;
     s.effects.push({k:"tail-sweep",x:e.x,y:e.y-5,t:8,face:e.face});s.events.push("enemy-tail");
    }else if(e.attackKind)finishEnemyMove(s,e,activeMove(e),dist,vertical);
    else if(e.kind==="hunter"&&dist>22){e.mode="pounce";e.timer=39;e.vx=e.face*1.9;e.vy=-2.7;}
    else if(e.kind==="shriek"&&dist>24){if(dist<128){s.weak=240;s.events.push("shriek-ring");s.effects.push({x:e.x,y:e.y-12,t:20,k:"ring"});}e.mode="recover";e.timer=45;e.wait=300;e.kbLoad=0;e.kbPoise=0;e.strikeAt=s.frame;e.strike="attack";}
    else {if(dx*e.face>=-4&&dist<t.reach+(e.mob?16:8)&&vertical<18){if(hurt(s,e.x,t.damage,false,e)&&e.kind==="rotter")s.drag=60;}if(e.mob){e.x=clampEnemyX(s,e,e.x+e.face*10,false);e.mob=false;}e.mode="recover";e.timer=e.kind==="scalie"?50:30;e.wait=e.kind==="scalie"?90:55;e.interrupted=false;e.kbLoad=0;e.kbPoise=0;e.strikeAt=s.frame;e.strike=e.kind==="shriek"?"swipe":"attack";if(e.kind==="scalie"&&e.shed&&e.parryAt!==s.frame){e.tailPending=true;e.timer=DUEL.tailGap;e.strikeSpan=DUEL.tailGap;}}
   }
  }else if(e.mode==="hunch"){
   e.vx=0;if(--e.timer<=0){e.armor=Math.min(e.maxArmor,e.armor+6);e.mode="recover";e.timer=32;e.cycle=360;}
  }else if(e.mode==="guard"){e.vx=0;if(--e.timer<=0){e.mode="idle";e.wait=answering(s,e)?0:30;}}
  else if(e.mode==="pounce"){
   if(dist<14&&vertical<(p.crouch?8:20)&&!e.stun)hurt(s,e.x,1,false,e);
   if(--e.timer<=0||e.vy>=0&&e.y>=e.ground){e.mode="recover";e.timer=30;e.vx=0;e.kbLoad=0;e.kbPoise=0;}
  }else if(e.mode==="rush"){
   const m=activeMove(e),reach=t.w/2+7,height=m.height;
   if(e.stun&&e.kind!=="heavy"&&e.kind!=="scalie"){e.interrupted=true;e.mode="recover";e.timer=25;e.vx=0;}
   else{
   if(!e.moveHit&&dist<reach&&vertical<height&&!e.stun){
    const before=s.events.length;
    if(hurt(s,e.x,m.damage,false,e)){s.events.push("enemy-hit-"+m.key);e.moveHit=true;e.timer=0;e.strikeAt=s.frame;e.strike=m.key;e.strikeSpan=m.recover;}
    else if(s.events.slice(before).some(event=>["brace-clyde","guard-block","parry"].includes(event))){
     e.moveHit=true;e.timer=0;e.strikeAt=s.frame;e.strike=m.key;e.strikeSpan=m.recover;
    }
   }
   if(e.mode==="rush"&&--e.timer<=0){e.mode="recover";e.timer=m.recover;e.wait=m.wait;e.vx=0;e.kbLoad=0;e.kbPoise=0;
    if(e.kind==="heavy"&&!e.moveHit)openHeavy(s,e);
   }
   }
  }else if(e.mode==="recover"){e.vx*=.65;if(--e.timer<=0){
   if(e.shed&&e.tailPending&&dist<=60&&vertical<22&&allowCommit(s,e)){
    e.tailPending=false;beginSpecialWind(s,e,"tail",DUEL.tailWind);
   }else{e.tailPending=false;e.mode="idle";e.wait=answering(s,e)?0:Math.max(e.wait,28);e.attackKind="";}
  }}
  // Resolve after the attack-specific state transition, so even an armored
  // charge cannot overwrite a successful parry with its ordinary recovery.
  if(e.parryAt===s.frame){
   e.mode="recover";e.timer=Math.max(e.timer,DEFENSE.stagger);
   e.wait=Math.max(e.wait,28);e.vx=0;e.moveHit=true;e.interrupted=false;
   e.attackKind="";e.strike="";delete e.strikeAt;e.strikeSpan=0;
   e.kbv=0;e.kbLoad=0;e.kbPoise=0;e.tailPending=false;
   if(e.kind==="heavy")openHeavy(s,e);
  }
  // Starting any attack spends the answer, so the pause after it is the usual one.
  if(committed(e))e.answerUntil=0;else e.longRun=false;
  if(wasCommitted&&wasNear&&!committed(e))s.commitGapUntil=Math.max(s.commitGapUntil||0,s.frame+DUEL.gap);
  let vxMove=e.vx;
  if(e.mode==="idle"&&Math.abs(e.kbv||0)>=COMBAT_PHYSICS.walkHold)vxMove=0;
  if(vxMove){
   const lx=clampEnemyX(s,e,e.x+vxMove,false);
   if(lx===e.x&&e.mode!=="pounce"){e.vx=0;if(e.longRun&&e.mode==="rush")e.timer=1;}else e.x=lx; // a long run ends where the footing does
  }
  if(e.kbv){
   const kx=clampEnemyX(s,e,e.x+e.kbv,true);
   if(Math.abs(kx-e.x)<1e-6)e.kbv=0;else e.x=kx;
   e.kbv*=COMBAT_PHYSICS.decay;if(Math.abs(e.kbv)<COMBAT_PHYSICS.stop)e.kbv=0;
  }
  if(e.y<e.ground||e.vy<0){e.vy=Math.min(5,e.vy+.14);e.y+=e.vy;if(e.y>=e.ground){e.y=e.ground;e.vy=0;}}
  if(s.mode!=="play")break;
 }
}
function updateShots(s){
 for(const q of s.shots){
  if(q.t<=0)continue;q.x+=q.v;q.t--;
  if(q.enemy){
   if(Math.abs(q.x-s.p.x)<10&&Math.abs(q.y-(s.p.y-12))<13){if(hurt(s,q.x,q.damage||1))s.events.push("enemy-hit-"+(q.kind||"shot"));q.t=0;}
  }else{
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
function tick(s,input={}){
 const prev=s.prev||{}, pressed={};for(const k of Object.keys(input))pressed[k]=!!input[k]&&!prev[k];
 s.prev={...input};s.events=[];s.frame=(s.frame||0)+1;
 if(s.mode==="title"){if(pressed.left||pressed.right){if(s.endless){delete s.endless;delete s.round;}else{s.endless=true;s.round=1;}s.events.push("select-move");}if(pressed.start||pressed.attack||pressed.jump){s.mode="mission";s.event="mission";}return s;}
 if(s.mode==="mission"){if(pressed.start||pressed.attack||pressed.jump){s.mode="select";s.cursor=0;s.event="select";}return s;}
 if(s.mode==="select"){
  for(let i=0;i<4;i++)if(pressed["select"+i])s.cursor=i;
  if(pressed.left||pressed.up)moveCursor(s,-1);if(pressed.right||pressed.down)moveCursor(s,1);
  if(pressed.start||pressed.attack||pressed.jump){resetInPlace(s,s.cursor);s.prev={...input};}
  return s;
 }
 if(s.mode==="death"){if(--s.deathTimer<=0){if(!s.roster.some((_,i)=>alive(s,i))){s.mode="gameover";s.gameOver=true;}else{s.mode="pause";s.cursor=[0,1,2,3].find(i=>alive(s,i));s.forced=true;}}return s;}
 if(s.mode==="gameover"||s.mode==="victory"){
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
   if(alive(s,s.cursor)&&s.cursor!==s.active){s.active=s.cursor;s.p.attack=0;s.p.lunge=0;s.p.commit=0;s.p.parryUntil=0;s.guardActive=false;s.brace=false;s.tag=30;if(s.forced){for(const e of s.enemies)if(e.alive&&Math.abs(e.x-s.p.x)<48)e.x=clampEnemyX(s,e,s.p.x+(Math.sign(e.x-s.p.x)||1)*48,true);s.p.inv=0;}s.forced=false;notify(s,ROSTER[s.active].name+" IN",60);bark(s,s.active,["I GOT THIS.","KEEP MOVING.","LOOK THERE!","HERE WE GO."][s.active]);}
   s.mode="play";
  }
  return s;
 }
 if(pressed.start){s.guardActive=false;s.p.parryUntil=0;s.mode="pause";s.cursor=s.active;return s;}
 s.elapsed++;if(s.bark&&++s.bark.age>s.bark.text.length*2+90)s.bark=null;if(s.noticeT>0)s.noticeT--;if(s.tag)s.tag--;if(s.drag)s.drag--;if(s.weak)s.weak--;
 for(const r of s.roster){if(r.cooldown)r.cooldown--;if(r.bullet>0)r.bullet--;if(r.chain&&--r.chain===0)r.combo=0;if(r.reload){if(--r.reload===0){r.readyDelay=1;r.mag=GUN.mag;}}else if(r.readyDelay)r.readyDelay--;if(r.guard)r.guard--;if(r.special)r.special--;}
 const fromX=s.p.x;playerPhysics(s,input,pressed);if(s.mode!=="play"){s.ambush=null;return s;}
 updateAmbush(s,fromX);
 enemies(s);if(s.mode!=="play")return s;
 updateShots(s);if(s.mode!=="play")return s;
 for(const e of s.effects)e.t--;s.effects=s.effects.filter(e=>e.t>0);
 // The camera is deliberately reversible, so dropped gear can be recovered.
 if(!s.bossLocked&&s.p.x>=screen(ARENA,10)&&count(s)>=2){s.bossLocked=true;notify(s,"SCALIE! THE DOOR IS LOCKED",90);s.events.push("boss-door");}s.camera=s.bossLocked?LEVEL-W:clamp(Math.round(s.p.x-105),Math.max(0,CHECKS[s.checkIndex].x-24),LEVEL-W);
 const boss=s.enemies.find(e=>e.kind==="scalie");
 if(s.p.x>LEVEL-25){
  if(count(s)===3&&!boss.alive){s.mode="victory";s.won=true;s.event="victory";s.events.push("victory");}
  else if(s.noticeT===0)notify(s,count(s)<3?"FIND ALL THREE STASHES":"SCALIE GUARDS THE EXIT",95);
 }
 return s;
}
function textState(s){
 const o={mode:s.mode,day:s.day||12,frame:s.frame,cursor:s.cursor,active:ROSTER[s.active]?.name,roster:s.roster.map((r,i)=>({name:ROSTER[i].name,hp:r.hp,dead:r.dead,reload:r.reload,mag:r.mag,cig:r.cig,pipe:r.pipe,triageUsed:r.triageUsed,guardStamina:r.guardStamina,guardCapacity:DEFENSE.capacity[i]})),event:s.event,events:s.events||[],bark:s.bark||null};
 if(s.endless)Object.assign(o,{endless:true,round:s.round});
 if(s.p)Object.assign(o,{coordinateSystem:"world pixels, x right, feet y down, HUD separate",player:{x:+s.p.x.toFixed(2),y:+s.p.y.toFixed(2),vx:+s.p.vx.toFixed(2),vy:+s.p.vy.toFixed(2),on:s.p.on,inv:s.p.inv,guard:!!s.guardActive,parryWindow:Math.max(0,(s.p.parryUntil||0)-s.frame+1)},camera:s.camera,ambush:s.ambush?{...s.ambush}:null,checkpoint:s.checkIndex,raisins:count(s),stashes:s.stashes,enemies:s.enemies.filter(e=>e.alive&&Math.abs(e.x-s.p.x)<160).map(e=>({kind:e.kind,x:+e.x.toFixed(1),hp:e.hp,y:+e.y.toFixed(1),state:e.mode,attack:e.attackKind||""})),shots:s.shots.filter(q=>q.t>0&&Math.abs(q.x-s.p.x)<180).map(q=>({kind:q.kind,x:+q.x.toFixed(1),y:+q.y.toFixed(1),v:+q.v.toFixed(2),enemy:!!q.enemy})),bossAlive:s.enemies.find(e=>e.kind==="scalie").alive,boss:{hp:s.enemies.find(e=>e.kind==="scalie").hp,armor:s.enemies.find(e=>e.kind==="scalie").armor,mode:s.enemies.find(e=>e.kind==="scalie").mode},tag:s.tag,barriers:barriers(s),pipe:s.pipe,notice:s.notice,elapsed:s.elapsed});
 return o;
}
return {W,H,HUD,PLAY,LEVEL,GROUND,ROSTER,FLOORS,SEGMENTS,PLATS,LADDERS,CHECKS,TYPES,ENEMY_MOVES,AMBUSH,DEFENSE,DUEL,COMBAT_PHYSICS,SCALIE_CHARGE,GUN,GUNFIRE,PUNCH,PIPE,create,newRun,tick,textState,groundAt,count,barriers,bounds};
});
