/* Orange Zone, Level 2: Dead Freight. Level data, hazards and the Conductor on the shared combat core. */
(function(root,factory){
 const C=typeof require!=="undefined"&&typeof module!=="undefined"?require("./core.js"):root.OrangeCore;
 const api=factory(C);
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(C){
"use strict";
const G=152,SCREENS=17,LEVEL=SCREENS*256;
const at=(n,x)=>(n-1)*256+x;

// ---------------------------------------------------------------- ground
// Trenches and coupling gaps. Same rule as the farm: 24 px is the widest anybody has to clear.
const PITS=[[3,150,20],[5,60,22],[5,176,24],[8,196,24],[11,40,22],[12,132,24],[14,70,24],[14,172,24],[15,96,24],[16,40,24]];
// [screen, left, right, top]
const PLATFORMS=[
 [2,96,140,128],[2,152,200,116],            // cargo piles
 [3,20,90,128],                             // loading dock
 [4,150,232,104],                           // crane gantry over the lane (lift only)
 [5,96,148,128],                            // parked flatbed
 [6,128,200,128],[6,152,196,104],           // stash dock
 [8,30,86,128],[8,104,160,116],             // shed racking
 [9,40,76,128],[9,88,124,116],[9,136,256,104],[10,0,92,104], // broken stair to the long catwalk
 [11,70,150,128],[11,170,236,116],
 [12,22,104,104],[12,132,212,104],          // high-risk catwalk, one missing span
 [13,96,132,128],[13,150,222,104],          // sorting tower
 [14,98,126,128],[14,134,170,116],          // crate step, then the boxcar roof
 [15,130,204,128],[15,150,196,104],
 [16,120,188,128],
 [17,34,86,140],[17,150,206,140]            // turntable deck plates: low enough that nothing is out of reach
];
const LADDERS=[[12,34,104],[13,208,104]];
const BELTS=[ // [screen, left, right, surface, push per tick]
 [7,128,222,G,.45],[8,100,196,G,.55],[10,110,244,G,-.5],[11,70,150,128,-.45],[12,44,132,G,.55]
].map(([n,a,b,y,v])=>({a:at(n,a),b:at(n,b),y,v}));
// Cargo that stops anything flying into it from the side, both ways.
const COVERS=[[2,96,140,128],[2,152,200,116],[6,128,200,128],[13,96,132,128]].map(([n,a,b,top])=>({a:at(n,a),b:at(n,b),top}));

// ---------------------------------------------------------------- props
const PENS=[ // [screen, x, how it arrives]
 [4,96,"drop"],[5,232,"door"],[8,150,"door"],[10,80,"drop"],[11,200,"drop"],[15,180,"drop"],[16,234,"door"]
];
const PRESSES=[{x:at(7,84),off:0},{x:at(10,170),off:70},{x:at(13,60),off:35}];
const VENTS=[{x:at(11,120),off:0},{x:at(11,200),off:90},{x:at(15,60),off:40},{x:at(16,160),off:130}];
const HANDCARS=[at(2,70),at(10,40),at(16,120)];
const LIFT={a:at(4,112),b:at(4,146),lo:G,hi:104,rise:64,wait:56};
const PRESS={period:168,tell:48,fall:6,down:20,rise:30};
const VENT={period:190,tell:50,on:34};
const CAR={warn:66,speed:2.6};
function liftY(frame){
 const span=2*(LIFT.rise+LIFT.wait),t=frame%span;
 if(t<LIFT.wait)return LIFT.lo;
 if(t<LIFT.wait+LIFT.rise)return LIFT.lo-(t-LIFT.wait)*(LIFT.lo-LIFT.hi)/LIFT.rise;
 if(t<2*LIFT.wait+LIFT.rise)return LIFT.hi;
 return LIFT.hi+(t-2*LIFT.wait-LIFT.rise)*(LIFT.lo-LIFT.hi)/LIFT.rise;
}
// Where a press plate's underside is, and what it is doing.
function press(frame,off){
 const t=(frame+off)%PRESS.period,a=PRESS.period-PRESS.tell-PRESS.fall-PRESS.down-PRESS.rise,up=96,down=150;
 if(t<a)return {phase:"idle",y:up,t};
 if(t<a+PRESS.tell)return {phase:"tell",y:up,t:t-a};
 if(t<a+PRESS.tell+PRESS.fall)return {phase:"fall",y:up+(down-up)*(t-a-PRESS.tell+1)/PRESS.fall,t:t-a-PRESS.tell};
 if(t<a+PRESS.tell+PRESS.fall+PRESS.down)return {phase:"down",y:down,t:t-a-PRESS.tell-PRESS.fall};
 const k=t-a-PRESS.tell-PRESS.fall-PRESS.down;
 return {phase:"rise",y:down-(down-up)*k/PRESS.rise,t:k};
}
function vent(frame,v){
 if(v.once)return v.age<VENT.tell?{phase:"tell",t:v.age}:v.age<VENT.tell+VENT.on?{phase:"on",t:v.age-VENT.tell}:{phase:"done",t:0};
 const t=(frame+v.off)%VENT.period,a=VENT.period-VENT.tell-VENT.on;
 return t<a?{phase:"idle",t}:t<a+VENT.tell?{phase:"tell",t:t-a}:{phase:"on",t:t-a-VENT.tell};
}
function farm(){
 const props=[];
 for(const [n,x,style] of PENS)props.push({kind:"pen",style,x:at(n,x),y:style==="drop"?G-64:G,target:0,t:0});
 // Supply lockers. The one over the belt and the gap pays best and is the worst place to be.
 for(const [n,x,y,gift] of [[4,214,104,"fruit"],[9,236,104,"fruit"],[12,196,104,"mre"]])props.push({kind:"cache",x:at(n,x),y,target:0,t:0,gift});
 for(const at_ of HANDCARS)props.push({kind:"handcar",x:at_,y:G,target:0,t:0,state:"set",car:0});
 return {props,bridges:[],movers:[{a:LIFT.a,b:LIFT.b,y:G,py:G,lift:true}],act:0,found:0};
}
function seeds(spawn){
 const z="zed",c="rotter",h="heavy"; // Switchman, Crawler, Stevedore
 spawn(1,c,192);
 spawn(2,z,226);spawn(2,c,70);
 spawn(3,c,56,128);spawn(3,z,222);
 spawn(4,c,96);spawn(4,z,236);
 spawn(5,c,124);spawn(5,z,232);
 spawn(6,c,60);spawn(6,z,228);
 spawn(7,z,234);
 spawn(8,c,64);spawn(8,z,150);
 spawn(9,h,196);spawn(9,z,206,104);
 spawn(10,c,80);spawn(10,z,224);
 spawn(11,z,128,128);spawn(11,c,200);
 spawn(12,z,176,104);spawn(12,c,200);
 spawn(13,h,84);spawn(13,z,236);
 spawn(14,c,130);spawn(14,z,232);
 spawn(15,z,62);spawn(15,c,180);spawn(15,z,232);
 spawn(16,c,90);spawn(16,h,194);spawn(16,z,234);
 spawn(17,"conductor",196);
}

// ---------------------------------------------------------------- hazards
const onBelt=(x,y)=>BELTS.find(b=>Math.abs(y-b.y)<1&&x>=b.a&&x<b.b);
// Hazards cannot be parried or guarded: they are reported from behind the survivor.
function crush(s,kit,damage,event){if(kit.hurt(s,s.p.x-s.p.face*2,damage,false,null))s.events.push(event);}
function direct(s,input,kit){
 const f=s.farm,p=s.p,seen=x=>x>s.camera-24&&x<s.camera+kit.W+24;
 if(!f.act)for(const b of f.props)if(b.kind==="pen"){
  const e=s.enemies.find(q=>q.home===b.x&&q.alive&&q.ground===G&&!q.pen);
  if(!e){b.broken=true;continue;}
  e.pen=b;if(b.style==="drop")e.y=G-64;
 }
 const act=p.x<at(7,0)?1:p.x<at(14,0)?2:3;
 if(act>f.act){
  f.act=act;f.title=115;s.events.push(act===3?"whistle":"groan-far");
  kit.notify(s,["","WATCH THE LINE BEHIND YOU","THE BELTS STILL RUN","SOMEONE IS STILL ON DUTY"][act],110);
 }
 if(f.title)f.title--;
 if(f.finish)f.finish--;
 // The pallet lift moves first and carries whoever stands on it.
 for(const m of f.movers){
  const riding=p.on&&!p.climb&&Math.abs(p.y-m.y)<1.2&&p.x+4>m.a&&p.x-4<m.b;
  m.py=m.y;m.y=liftY(s.frame);
  if(riding)p.y=m.y;
  if(seen(m.a)&&m.y!==m.py&&m.py===(m.y<m.py?LIFT.lo:LIFT.hi))s.events.push("chain");
 }
 for(const b of f.props){
  if(b.kind==="pen"&&!b.broken){
   const reach=b.style==="drop"?66:92;
   if(!b.t&&b.x-p.x<reach&&b.x-p.x>-40){b.t=b.style==="drop"?44:52;s.events.push("creak");}
   if(b.t&&--b.t===0){
    kit.breakProp(s,b,false);
    const e=s.enemies.find(q=>q.pen===b);
    if(e&&e.alive){e.wait=Math.max(e.wait,26);e.moveCool=Math.max(e.moveCool,40);e.stun=Math.max(e.stun,b.style==="drop"?46:18);}
   }
  }
  if(b.kind==="cache"&&b.broken&&b.gift){
   const last=s.bonus[s.bonus.length-1];
   if(last&&last.x===b.x){last.kind=b.gift;if(b.gift==="mre")s.score+=500;}
   b.gift="";
  }
  if(b.kind==="handcar")handcar(s,b,kit);
  if(b.kind==="vent"){
   b.age++;
   if(b.age===VENT.tell)s.events.push("steam");
  }
 }
 // Parcel presses: a lamp, a shudder, then the plate. They crush the dead as readily as the living.
 for(const q of PRESSES){
  if(!seen(q.x))continue;
  const v=press(s.frame,q.off);
  if(v.phase==="tell"&&v.t===0)s.events.push("press-warn");
  if(v.phase==="down"&&v.t===0){
   s.events.push("press");s.effects.push({k:"dust",x:q.x,y:G-6,t:16});
   for(const e of s.enemies)if(e.alive&&e.kind!=="conductor"&&Math.abs(e.x-q.x)<18&&Math.abs(e.y-G)<8){
    if(e.kind==="heavy")kit.openHeavy(s,e);
    kit.hit(s,e,3,0,30,"pipe-throw");
   }
  }
  if((v.phase==="fall"||v.phase==="down"&&v.t<10)&&v.y>120&&Math.abs(p.x-q.x)<15&&p.y>v.y-10&&!s.tag)crush(s,kit,2,"press-hit");
 }
 for(const q of VENTS.concat(f.props.filter(b=>b.kind==="vent"))){
  if(!seen(q.x))continue;
  const v=vent(s.frame,q);
  if(!q.once&&v.phase==="on"&&v.t===0)s.events.push("steam");
  if(v.phase==="on"&&v.t>1&&Math.abs(p.x-q.x)<9&&p.y>G-40&&!s.tag)crush(s,kit,1,"steam-hit");
 }
 f.props=f.props.filter(b=>!(b.kind==="vent"&&vent(s.frame,b).phase==="done"));
}
// A loaded handcar comes down the line from behind: a long rumble and a lamp first, then it rolls.
function handcar(s,b,kit){
 const p=s.p;
 if(b.state==="set"&&p.x>b.x&&p.x<b.x+80){b.state="warn";b.t=CAR.warn;s.events.push("handcar");}
 else if(b.state==="warn"){
  if(--b.t===0){b.state="roll";b.car=Math.max(12,s.camera-20);b.t=150;s.events.push("handcar");}
 }else if(b.state==="roll"){
  b.car+=CAR.speed;b.t--;
  if(Math.abs(p.x-b.car)<15&&p.y>G-13&&!s.tag&&!b.struck){b.struck=true;crush(s,kit,1,"handcar-hit");}
  for(const e of s.enemies)if(e.alive&&!e.pen&&e.kind!=="conductor"&&e.kind!=="heavy"&&Math.abs(e.x-b.car)<14&&Math.abs(e.y-G)<6)kit.hit(s,e,2,1,20,"pipe-throw");
  if(b.t<=0||b.car>s.camera+kit.W+30||!C.stage2.groundAt(b.car)&&b.car>s.p.x+120){b.state="gone";s.events.push("smash");s.effects.push({k:"dust",x:Math.min(b.car,s.camera+kit.W-8),y:G-6,t:16});}
 }
}
function afterPhysics(s,kit){
 const p=s.p,f=s.farm;
 if(!f)return;
 if(p.on&&!p.climb){
  const belt=onBelt(p.x,p.y);
  if(belt){const lim=kit.bounds(s);p.x=Math.max(lim.left,Math.min(lim.right,p.x+belt.v));}
 }
 for(const e of s.enemies){
  if(!e.alive||e.pen&&!e.pen.broken||e.kind==="conductor"||e.x<s.camera||e.x>=s.camera+kit.W||e.y!==e.ground)continue;
  const belt=onBelt(e.x,e.y);
  if(belt)e.x=kit.clampEnemyX(s,e,e.x+belt.v*.6,false);
 }
}
const safeSpot=s=>!onBelt(s.p.x,s.p.y)&&!(s.farm&&s.farm.movers.some(m=>Math.abs(s.p.y-m.y)<1&&s.p.x+4>m.a&&s.p.x-4<m.b));
function barriers(s,kit){
 const bs=[],n=kit.count(s);
 if(n<1)bs.push({x:kit.CHECKS[1].at-12,msg:"FIND THE SIDING STASH",kind:"stash"});
 if(n<2)bs.push({x:kit.CHECKS[2].at-12,msg:"FIND THE SHED STASH",kind:"stash"});
 return bs;
}

// ---------------------------------------------------------------- foe moves
function release(s,e,m,dist,kit){
 const p=s.p;
 if(m.key!=="hook"&&m.key!=="lob")return false;
 e.mode="recover";e.timer=m.recover;e.vx=0;e.strikeAt=s.frame;e.strike=m.key;e.strikeSpan=m.recover;
 if(m.key==="hook"){
  s.shots.push({x:e.x+e.face*10,y:e.y-12,v:e.face*m.speed,damage:m.damage,kind:"hook",t:40,enemy:true,hit:[],from:e.x,by:e.id});
  s.events.push("chain");
 }else{
  // The crate is aimed where the survivor stands now; a shadow marks the spot until it lands.
  const flight=Math.max(38,Math.min(72,Math.round(dist/1.5))),g=.1,y=e.y-30,aim=p.x;
  s.shots.push({x:e.x,y,v:(aim-e.x)/flight,vy:(G-8-y-.5*g*flight*flight)/flight,g,damage:m.damage,kind:"crate",t:flight+20,enemy:true,hit:[],aim});
  s.events.push("crate");
 }
 return true;
}
function cue(s,e,key){if(key==="hook")s.events.push("chain");if(key==="lob")s.events.push("crate");}
function smash(s,q,kit){
 q.t=0;s.events.push("smash");s.effects.push({k:"wood",x:q.x,y:G-6,t:22});
 if(Math.abs(s.p.x-q.x)<15&&s.p.y>G-22)crush(s,kit,q.damage,"enemy-hit-crate");
}
function shot(s,q,kit){
 const prev=q.x-q.v;
 for(const c of COVERS)if(q.x>=c.a&&q.x<=c.b&&(prev<c.a||prev>c.b)&&q.y>c.top+1&&q.y<G&&q.kind!=="crate"&&q.kind!=="pipe"){
  q.t=0;s.events.push("block");s.effects.push({k:"parry",t:10,x:q.x,y:q.y,face:Math.sign(-q.v)||1});return true;
 }
 if(!q.enemy)return false;
 if(q.kind==="crate"&&q.y>=G-8){smash(s,q,kit);return true;}
 if(q.kind==="hook"){
  const p=s.p;
  if(Math.abs(q.x-p.x)<10&&Math.abs(q.y-(p.y-12))<13){
   const by=s.enemies[q.by];
   if(kit.hurt(s,q.x-q.v*2,q.damage,false,by&&by.alive?by:null)){
    // The hook drags the survivor toward the man holding it, over whatever lies between.
    p.vx=-Math.sign(q.v)*2.8;p.vy=-1.3;s.events.push("enemy-hit-hook");
   }
   q.t=0;return true;
  }
 }
 return false;
}

// ---------------------------------------------------------------- the Conductor
const BOSS={window:8,wrench:40,steam:36,charge:46,charge2:36,stuck:62,crash:78,skid:40,parried:76,reach:44,half:16};
const ends=kit=>[kit.screen(kit.ARENA,22),kit.LEVEL-26];
function choose(s,e,dist,kit){
 const phase=e.hp<=Math.ceil(e.max/2)?2:1;
 if(dist<=BOSS.reach+4&&Math.abs(s.p.y-e.y)<30&&e.last!=="wrench2"){
  const key="wrench";
  kit.startWind(s,e,key,BOSS.wrench,false);
  // Second half of the fight: every other swing hangs overhead a beat longer.
  if(phase===2&&(e.swings=(e.swings||0)+1)%2===0){e.windHold=16;e.windTotal+=16;e.timer+=16;}
  e.last=e.last==="wrench"?"wrench2":"wrench";s.events.push("wrench-raise");return;
 }
 // Charge and whistle take turns on their own memory: swings in between must not reset it, or a close fighter
 // only ever meets the charge and never the steam.
 const next=e.far==="rail-charge"?"steam":"rail-charge";e.far=next;
 if(next==="rail-charge"){
  kit.startWind(s,e,next,phase===2?BOSS.charge2:BOSS.charge,false);e.longRun=true;e.again=false;e.rebounded=false;s.events.push("whistle");
 }else{
  kit.startWind(s,e,next,BOSS.steam,false);s.events.push("chain");
 }
 e.last=next;
}
function bossIdle(s,e,dist,vertical,dir,kit){
 e.open=false;e.vx=0;
 if(!s.bossLocked)return;
 if(e.again){
  e.again=false;e.face=dir;kit.startWind(s,e,"rail-charge",30,false);e.longRun=true;e.rebounded=true;s.events.push("whistle");return;
 }
 if(e.wait===0&&kit.allowCommit(s,e)){choose(s,e,dist,kit);return;}
 if(dist>32)e.vx=dir*kit.TYPES.conductor.speed;
}
function recover(e,strike,ticks,s){e.mode="recover";e.timer=ticks;e.vx=0;e.strike=strike;e.strikeAt=s.frame;e.strikeSpan=ticks;e.open=true;e.answered=false;e.taken=0;}
function bossStrike(s,e,dist,vertical,kit){
 const p=s.p,phase=e.hp<=Math.ceil(e.max/2)?2:1,dx=p.x-e.x;
 if(e.attackKind==="wrench"){
  recover(e,"wrench",BOSS.stuck,s);e.wait=24;
  s.events.push("wrench");s.effects.push({k:"dust",x:e.x+e.face*30,y:kit.GROUND-6,t:16});
  if(dx*e.face>=-8&&dist<BOSS.reach&&vertical<34&&kit.hurt(s,e.x,2,false,e))s.events.push("enemy-hit-wrench");
 }else if(e.attackKind==="steam"){
  recover(e,"steam",44,s);e.wait=36;
  const [lo,hi]=ends(kit);
  for(const off of phase===2?[-66,-22,22,66]:[-46,0,46]){
   const x=Math.round(Math.max(lo-8,Math.min(hi+8,p.x+off)));
   s.farm.props.push({kind:"vent",once:true,age:0,x,y:kit.GROUND});
  }
  s.events.push("press-warn");
 }else{
  e.mode="rush";e.timer=120;e.vx=e.face*(kit.ENEMY_MOVES.conductor.speed+(phase===2?.3:0));e.moveHit=false;e.open=false;
  s.events.push("handcar");
 }
}
function bossRushEnd(s,e,kit){
 const [lo,hi]=ends(kit),buffer=e.x<=lo+3||e.x>=hi-3,phase=e.hp<=Math.ceil(e.max/2)?2:1;
 if(buffer){
  const twice=phase===2&&!e.rebounded;
  recover(e,"crash",twice?30:BOSS.crash,s);e.again=twice;
  s.events.push("crash");s.effects.push({k:"dust",x:e.x+e.face*10,y:kit.GROUND-8,t:16});
 }else recover(e,"skid",BOSS.skid,s);
 e.wait=20;
}
function bossParried(s,e,kit){recover(e,"parried",Math.max(e.timer,BOSS.parried),s);e.again=false;e.wait=20;}
// Coat and coupling plate turn blows from the front while he is on his feet. Punish what he has just done.
function bossHit(s,e,amount,weapon,dir,fromFront,kit){
 if(e.mode==="recover"){
  if(!e.open){e.guarded=8;e.hitDir=dir;e.hitKind="block";e.kbStrength=0;s.events.push("block");return 0;}
  if(!e.answered){e.answered=true;amount+=1;s.events.push("counter");s.effects.push({k:"counter",x:e.x,y:e.y-46,t:23});}
  amount=Math.min(amount,BOSS.window-(e.taken||0));e.taken=(e.taken||0)+amount;
  // He has had enough: the lantern comes up, the opening shuts and he gets back to work.
  if(e.taken>=BOSS.window){e.open=false;e.timer=Math.min(e.timer,22);s.events.push("chain");}
  return amount;
 }
 if(weapon==="ult"||!fromFront)return amount;
 if(e.mode==="wind")return Math.min(amount,1);
 e.guarded=8;e.hitDir=dir;e.hitKind="block";e.kbStrength=0;s.events.push("block");
 if(e.mode==="idle")e.wait=Math.min(e.wait,10);
 return 0;
}
function bossDown(s,e,kit){
 kit.notify(s,"LAST STOP. GET TO THE ENGINE!",150);
 s.farm.finish=110;s.shots=s.shots.filter(q=>!q.enemy);
 s.farm.props=s.farm.props.filter(b=>b.kind!=="vent");
 s.events.push("crash","whistle");s.effects.push({k:"plate-shed",x:e.x,y:e.y-30,t:24});
}
function standDown(s){
 if(!s.farm)return;
 s.farm.props=s.farm.props.filter(b=>b.kind!=="vent");
 for(const b of s.farm.props)if(b.kind==="handcar"&&b.state==="roll"){b.state="gone";}
 for(const e of s.enemies)if(e.kind==="conductor"){e.again=false;e.open=false;e.last="";e.far="";}
}

const DEPOT={
 id:2,level:LEVEL,boss:"conductor",
 pits:PITS,
 layout(platform,ladder){for(const [n,a,b,y] of PLATFORMS)platform(n,a,b,y);for(const [n,x,top] of LADDERS)ladder(n,x,top);},
 stashes:screen=>[{x:screen(6,174),y:92},{x:screen(13,194),y:92},{x:screen(17,186),y:128}],
 checks:screen=>[{x:24,at:0,gate:0},{x:screen(7,24),at:screen(7,24),gate:1},{x:screen(14,24),at:screen(14,24),gate:2}],
 checkNotes:["","THE SHED DOORS GROAN","END OF THE LINE"],
 ambush:screen=>[{at:screen(3,96),kind:"rotter"},{at:screen(7,120),kind:"zed",edge:true},{at:screen(13,44),kind:"rotter"},{at:screen(16,104),kind:"zed",edge:true}],
 pickups:screen=>[{kind:"fruit",x:screen(3,40),y:116},{kind:"fruit",x:screen(10,48),y:92},{kind:"cig",x:screen(8,40),y:116},{kind:"fruit",x:screen(11,216),y:104},{kind:"fruit",x:screen(15,184),y:92},{kind:"mre",x:screen(14,152),y:104}],
 seeds,farm,direct,afterPhysics,safeSpot,barriers,release,cue,shot,standDown,
 bossIdle,bossStrike,bossRushEnd,bossParried,bossHit,bossDown,
 lockNote:"THE CONDUCTOR   PUNISH HIS MISSES",
 guardNote:"THE CONDUCTOR HOLDS THE LINE",
 types:{rotter:{hp:2,h:14,w:18,speed:.4,range:90,reach:13,wind:24,damage:1},conductor:{hp:32,h:42,w:24,speed:.45,range:300,reach:30,wind:40,damage:2}},
 moves:{
  rotter:{key:"scurry",wind:28,cool:150,min:12,max:48,vert:10,time:24,speed:1.6,height:12,damage:1,recover:44,wait:76},
  zed:{key:"hook",wind:40,cool:210,min:40,max:86,vert:14,speed:2.3,damage:1,recover:48,wait:86},
  heavy:{key:"lob",wind:50,cool:210,min:44,max:128,vert:30,damage:2,recover:52,wait:90},
  conductor:{key:"rail-charge",wind:46,cool:0,min:0,max:300,vert:40,time:120,speed:2.9,height:20,damage:2,recover:40,wait:30}
 },
 mass:{conductor:.2},classMax:{conductor:1.2}
};
const stage=C.register(DEPOT);
return Object.assign(stage,{BELTS,COVERS,PRESSES,VENTS,HANDCARS,LIFT,PRESS,VENT,CAR,BOSSTUNE:BOSS,press,vent,liftY,PLATFORMS});
});
