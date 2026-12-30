/* Draws Claudette B's level, gates, HUD and screens. Every function returns false when its art is not ready, so stand-ins keep working. */
(function(){
"use strict";
const C=window.OrangeCore,NAMES=["diego","croc","phil","clyde"],W=256,cache={};
const G=Number.isFinite(C.GROUND)?C.GROUND:152,B0=15*W+73,B_IN=B0+78,ARENA=C.LEVEL-W;
const A=()=>window.OZ_ART||{},geometry=JSON.stringify([C.SEGMENTS,C.PLATS,C.LADDERS]);
const mod=(v,n)=>((v%n)+n)%n;
const sway=(f,per,ph)=>{const t=mod(Math.floor(f/per)+ph,4);return t===1?1:t===3?-1:0;};
const solid=x=>C.SEGMENTS.some(([s,e])=>s<=x&&x<e);
function weedClear(wx){
 for(const[x0,x1,y]of C.PLATS)if(wx+14>=x0-2&&wx<=x1+2&&y>=G-20)return false;
 for(const l of C.LADDERS)if(wx+14>=l.x-8&&wx<=l.x+8&&l.bottom>=G-20)return false;
 return true;}
function nearStruct(wx,wy){
 for(const[x0,x1,y]of C.PLATS)if(wx>=x0-2&&wx<=x1+2&&wy>=y-2&&wy<=y+10)return true;
 for(const l of C.LADDERS)if(wx>=l.x-8&&wx<=l.x+8&&wy>=l.top-2&&wy<=l.bottom+2)return true;
 return false;}
// Exact palette-only accents (#797979=00, #a2a2a2=10, #794100=07, #c37100=17, #8a8a00=18).
const ASH=[
 {x:18,y:14,dx:3,dy:6,ox:2,oy:0,per:16,ph:0,w:1,c:"#797979"},
 {x:64,y:42,dx:4,dy:7,ox:3,oy:2,per:20,ph:1,w:1,c:"#a2a2a2"},
 {x:112,y:26,dx:5,dy:8,ox:1,oy:4,per:18,ph:2,w:2,c:"#794100"},
 {x:158,y:60,dx:3,dy:5,ox:0,oy:1,per:14,ph:3,w:1,c:"#797979"},
 {x:204,y:18,dx:4,dy:7,ox:2,oy:5,per:22,ph:1,w:1,c:"#8a8a00"},
 {x:238,y:78,dx:5,dy:6,ox:4,oy:3,per:16,ph:2,w:1,c:"#797979"},
 {x:92,y:94,dx:4,dy:9,ox:1,oy:6,per:24,ph:0,w:1,c:"#c37100"},
];
// Opening-view canopy tops in far-sheet coordinates (clear of the tower/silo cluster at x=106..171).
const FAR_TREES=[
 {x:52,y:44,w:3,h:1,per:28,ph:0},
 {x:74,y:72,w:3,h:1,per:32,ph:1},
 {x:180,y:54,w:3,h:1,per:26,ph:2},
 {x:222,y:68,w:3,h:1,per:30,ph:3},
];
// Ground weed world X coordinates from play() that are clear of fences, pits, platforms and ladders.
const WEEDS=[340,420,545,680,742,1180,1440,1530,1690].filter(wx=>solid(wx)&&solid(wx+14)&&weedClear(wx));
const LOFT_C=["#794100","#794100","#c37100","#794100",null,"#794100","#794100","#c37100"];
const BARN_DUST=[
 {x:16,y:12,dy:5,oy:1,per:24,ph:0,c:"#794100"},
 {x:58,y:34,dy:7,oy:3,per:28,ph:1,c:"#c37100"},
 {x:102,y:20,dy:6,oy:5,per:22,ph:2,c:"#794100"},
 {x:148,y:46,dy:8,oy:2,per:30,ph:3,c:"#a2a2a2"},
 {x:194,y:28,dy:6,oy:0,per:26,ph:1,c:"#794100"},
 {x:236,y:52,dy:5,oy:4,per:20,ph:2,c:"#c37100"},
];
function drawMidAmbient(ctx,fImg,ly,cam,farCam,camI,fr){
 const fw=fImg.naturalWidth||fImg.width;
 for(const t of FAR_TREES){
  const sh=sway(fr,t.per,t.ph);if(!sh)continue;
  const dx=t.x-farCam+sh;
  if(dx>=0&&dx+t.w<=W&&t.x>=0&&t.x+t.w<=fw)ctx.drawImage(fImg,t.x,t.y,t.w,t.h,dx,ly+t.y,t.w,t.h);
 }
 if(camI>=B0)return;
 const prev=ctx.fillStyle,scroll=Math.floor(cam*0.65);
 for(const p of ASH){
  const sx=mod(p.x-Math.floor((fr+p.ox)/p.dx)+sway(fr,p.per,p.ph)-scroll,W);
  const wx=camI+sx;if(wx>=B0)continue;
  const sy=ly+8+mod(p.y+Math.floor((fr+p.oy)/p.dy),124);
  const w=wx+p.w>B0?1:p.w;
  if(sx+w<=W){ctx.fillStyle=p.c;ctx.fillRect(sx,sy,w,1);}
 }
 ctx.fillStyle=prev;
}
function drawNearAmbient(ctx,pImg,ly,camI,fr){
 const pw=pImg.naturalWidth||pImg.width;
 if(camI<B0){
  const wy=G-5;
  for(let i=0;i<WEEDS.length;i++){
   const wx=WEEDS[i],sx=wx-camI;if(sx<-6||sx>=W)continue;
   const sh=sway(fr,24+(i%3)*6,i%4);if(!sh)continue;
   const dx=sx+3+sh;
   if(dx>=0&&dx+4<=W&&wx+7<=pw)ctx.drawImage(pImg,wx+3,wy,4,1,dx,ly+wy,4,1);
  }
 }
 if(camI+W<=B0)return;
 const prev=ctx.fillStyle;
 // Barn front hayloft window panes (exact interior bounds: left B0+54..60, right B0+63..69, art y=58..68; mullion B0+61..62 untouched).
 const lc=LOFT_C[mod(Math.floor(fr/18),LOFT_C.length)];
 if(lc){
  const lx=B0+57-camI,rx=B0+65-camI;
  if(lx>=0&&lx<W){ctx.fillStyle=lc;ctx.fillRect(lx,ly+G-87,1,1);if(lc==="#c37100"&&lx-1>=0){ctx.fillStyle="#794100";ctx.fillRect(lx-1,ly+G-87,1,1);}}
  if(rx>=0&&rx<W){ctx.fillStyle="#794100";ctx.fillRect(rx,ly+G-88,1,1);}
 }
 // Sparse warm settling dust inside the dark barn corridor, stopping before the boss arena shutter.
 if(B_IN+12<ARENA-16){
  for(const d of BARN_DUST){
   const sx=mod(d.x+sway(fr,d.per,d.ph)-camI,W),wx=camI+sx;
   if(wx<B_IN+12||wx>=ARENA-16)continue;
   const wy=74+mod(d.y+Math.floor((fr+d.oy)/d.dy),62);
   if(nearStruct(wx,wy))continue;
   ctx.fillStyle=d.c;ctx.fillRect(sx,ly+wy,1,1);
  }
 }
 ctx.fillStyle=prev;
}
function img(n){const u=A().sheets&&A().sheets[n];if(!u)return null;if(!cache[n]||cache[n].u!==u){const i=new Image();i.src=u;cache[n]={u,i};}const i=cache[n].i;return i.complete&&i.naturalWidth?i:null;}
function put(ctx,key,x,y){const f=A().frames&&A().frames[key];if(!f||!img(f.sheet)||(f.overlay&&!img(f.overlay)))return false;for(const s of [f.sheet,f.overlay])if(s)ctx.drawImage(img(s),f.x,f.y,f.w,f.h,Math.round(x)-f.anchorX,Math.round(y)-f.anchorY,f.w,f.h);return true;}
const say=(ctx,t,x,y,ink,font)=>A().text(ctx,t,x,y,A().ink[ink]||ink,font);
const mid=(ctx,t,cx,y,ink,font)=>say(ctx,t,Math.floor(cx-A().textWidth(t,font)/2),y,ink,font);
// Level: only when the art was baked from exactly this collision, so a ledge you see is always a ledge you can stand on.
function level(ctx,s,sky){const L=A().level;if(!L||L.geometry!==geometry)return false;const f=img(L.far.sheet),p=img(L.play.sheet);if(!f||!p)return false;const cam=s.camera||0,camI=Math.floor(cam),farCam=Math.floor(cam*L.far.scroll),fr=Math.floor(s.elapsed??s.frame??0);
 ctx.drawImage(f,farCam,0,W,192,0,L.y,W,192);drawMidAmbient(ctx,f,L.y,cam,farCam,camI,fr);if(sky)sky(ctx,s);ctx.drawImage(p,camI,0,W,192,0,L.y,W,192);drawNearAmbient(ctx,p,L.y,camI,fr);
 if(s.enemies){const boss=s.enemies.find(e=>e.kind==="scalie"),open=C.count(s)===3&&!boss.alive;put(ctx,"door/exit/"+(open?1:0),C.LEVEL-32-cam,184);if(cam>C.LEVEL-2*W)put(ctx,"door/arena/"+(s.bossLocked?1:0),C.LEVEL-W-cam,184);}
 return true;}
function gates(ctx,s){if(!A().frames||!A().frames["gate/stash/0"]||!img("doors")||!img("doors_kit"))return false;for(const b of C.barriers(s)){const x=b.x-(s.camera||0);if(x>-30&&x<W+12)put(ctx,"gate/"+(b.kind==="heavy"?"heavy":"stash")+"/0",x,184);}return true;}
function hud(ctx,s){const h=A().hud;if(!h||!img("ui"))return false;ctx.fillStyle="#000000";ctx.fillRect(0,0,W,32);put(ctx,"ui/title/0",h.title[0],h.title[1]);
 NAMES.forEach((n,i)=>{const r=s.roster[i],[x,y]=h.names[n];say(ctx,C.ROSTER[i].name,x,y,r.dead?"dead":"text","hud");if(i===s.active)put(ctx,"ui/arrow/0",x+h.arrow_dx,h.arrow_y);for(let j=0;j<C.ROSTER[i].hp;j++)put(ctx,"ui/pip-"+(r.dead?"dead":j<r.hp?n:"empty")+"/0",x+j*h.pip_step,h.pips_y);});
 ctx.fillStyle=A().ink.line;ctx.fillRect(h.divider[0],h.divider[1],1,h.divider[2]);say(ctx,s.endless?"ROUND "+s.round:s.stage===2?"LEVEL 2-"+(s.farm?.act||1):"STAGE "+(s.farm?.act||1),h.day[0],h.day[1],"text","hud");
 const depot=s.stage===2,boss=s.enemies&&s.enemies.find(e=>e.kind===(depot?"conductor":"scalie"));
 if(s.bossLocked&&boss&&boss.alive){say(ctx,depot?"CONDUCTOR":"SCALIE",h.raisins[0],h.raisins[1],"title","hud");const n=Math.ceil(48*(boss.hp+boss.armor)/(boss.max+(depot?0:s.farm?12:boss.maxArmor)));ctx.fillStyle=A().ink.dead;ctx.fillRect(200,28,48,3);ctx.fillStyle=A().ink.title;ctx.fillRect(200,28,n,3);
  if(s.farm&&boss.armor){const life=Math.ceil(48*boss.hp/(boss.max+12));ctx.fillStyle="#61d3e3";ctx.fillRect(200+life,28,n-life,3);}
 }
 else say(ctx,"RAISINS "+(s.stashes?C.count(s):0)+"/3",h.raisins[0],h.raisins[1],"text","hud");return true;}
function screen(ctx,s){const D=A().screens&&A().screens[s.mode];if(!D||!img(D.bg))return false;const pick=s.mode==="select"||s.mode==="pause";if(pick&&(!img("portraits")||!img("portraits_kit")||!img("ui")))return false;
 ctx.drawImage(img(D.bg),0,0);
 D.lines.forEach((l,i)=>{let t=l.t.replace("{day}",s.day);if(i===0&&s.mode==="pause"&&s.forced)t="CHOOSE A SURVIVOR";if(s.endless){if(s.mode==="mission"&&i===0)t="ROUND "+s.round;if(s.mode==="victory"){if(i===0)t="ROUND "+s.round+" CLEAR!";if(i===2)t="NEXT: ROUND "+Math.min(9999,s.round+1);if(i===3)t=s.endRaidConfirm?"START TO END RUN":"START TO CONTINUE";}if(s.mode==="gameover"&&i===1)t="ROUNDS CLEARED "+(s.round-1);}mid(ctx,t,W/2,l.y,l.ink,l.font);});
 if(s.farm&&s.mode==="victory")mid(ctx,"SECRETS "+s.farm.found+"/3    "+Math.floor(s.elapsed/3600)+"M "+Math.floor(s.elapsed/60%60)+"S",W/2,58,"line","hud");
 if(s.endless&&s.mode==="victory")mid(ctx,s.endRaidConfirm?"END RUN? UP TO CANCEL":"DOWN TO END RUN",W/2,58,"line","hud");
 if(s.mode==="title"){ctx.fillStyle="#000000";ctx.fillRect(76,108,104,13);mid(ctx,"DIRECTOR'S CUT",128,111,"text","hud");ctx.fillStyle="#000000";ctx.fillRect(45,176,166,32);const two=s.stage===2;mid(ctx,two?"LEVEL 2: DEAD FREIGHT":s.endless?"ENDLESS RAID":"NORMAL RAID",W/2,two?182:179,"title",two?"hud":"screen");mid(ctx,two?"UP / DOWN FOR THE FARM":"LEFT / RIGHT TO CHANGE",W/2,191,"text","hud");if(C.stage2&&!two)mid(ctx,"UP / DOWN: LEVEL 2",W/2,200,"line","hud");}
 if(C.stage2&&s.mode==="victory"&&!s.endless){ctx.fillStyle="#000000";ctx.fillRect(40,88,176,12);mid(ctx,s.onward?"START: LEVEL 2    UP: STAY":"DOWN: NEXT STOP, LEVEL 2",W/2,91,s.onward?"title":"text","hud");}
 if(D.cast)NAMES.forEach((n,i)=>{if(!s.roster[i].dead)put(ctx,n+"/idle/0",D.cast.x[i],D.cast.y);});
 if(pick){NAMES.forEach((n,i)=>{const x=D.slots[i],r=s.roster[i],m=C.ROSTER[i].hp;put(ctx,"portrait/"+n+"/0",x,D.slotY);if(r.dead)put(ctx,"ui/dead-cross/0",x,D.slotY);mid(ctx,C.ROSTER[i].name,x+16,D.nameY,r.dead?"dead":"text","hud");for(let j=0;j<m;j++)put(ctx,"ui/pip-"+(r.dead?"dead":j<r.hp?n:"empty")+"/0",x+16-Math.floor((m*6-1)/2)+j*6,D.pipsY);});
  put(ctx,"ui/cursor/"+(0),D.slots[s.cursor],D.slotY);const t=D.info[s.cursor];mid(ctx,t[0],W/2,D.infoY[0],"text","screen");mid(ctx,t[1],W/2,D.infoY[1],"line","hud");mid(ctx,s.cursor===1?"RIFLE / AIR KICK":t[2],W/2,D.infoY[2],"text","hud");}
 return true;}
function center(ctx,t,y,color,big){if(!A().text)return false;mid(ctx,t,W/2,y,color,big?"screen":"hud");return true;}
window.OZScenery={level,gates,hud,screen,center,img};
for(const n of ["level_far","level_play","doors","doors_kit","ui","portraits","portraits_kit","screen_title","screen_mission","screen_select","screen_gameover","screen_victory"])img(n);
for(const n of NAMES){const f=A().frames&&A().frames[n+"/idle/0"];if(f){img(f.sheet);if(f.overlay)img(f.overlay);}}
})();
