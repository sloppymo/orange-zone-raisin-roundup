/* Draws Claudette B's level, gates, HUD and screens. Every function returns false when its art is not ready, so stand-ins keep working. */
(function(){
"use strict";
const C=window.OrangeCore,NAMES=["diego","croc","phil","clyde"],W=256,cache={};
const A=()=>window.OZ_ART||{},geometry=JSON.stringify([C.SEGMENTS,C.PLATS,C.LADDERS]);
function img(n){const u=A().sheets&&A().sheets[n];if(!u)return null;if(!cache[n]||cache[n].u!==u){const i=new Image();i.src=u;cache[n]={u,i};}const i=cache[n].i;return i.complete&&i.naturalWidth?i:null;}
function put(ctx,key,x,y){const f=A().frames&&A().frames[key];if(!f||!img(f.sheet)||(f.overlay&&!img(f.overlay)))return false;for(const s of [f.sheet,f.overlay])if(s)ctx.drawImage(img(s),f.x,f.y,f.w,f.h,Math.round(x)-f.anchorX,Math.round(y)-f.anchorY,f.w,f.h);return true;}
const say=(ctx,t,x,y,ink,font)=>A().text(ctx,t,x,y,A().ink[ink]||ink,font);
const mid=(ctx,t,cx,y,ink,font)=>say(ctx,t,Math.floor(cx-A().textWidth(t,font)/2),y,ink,font);
// Level: only when the art was baked from exactly this collision, so a ledge you see is always a ledge you can stand on.
function level(ctx,s){const L=A().level;if(!L||L.geometry!==geometry)return false;const f=img(L.far.sheet),p=img(L.play.sheet);if(!f||!p)return false;const cam=s.camera||0;
 ctx.drawImage(f,Math.floor(cam*L.far.scroll),0,W,192,0,L.y,W,192);ctx.drawImage(p,Math.floor(cam),0,W,192,0,L.y,W,192);
 if(s.enemies){const boss=s.enemies.find(e=>e.kind==="scalie"),open=C.count(s)===3&&!boss.alive;put(ctx,"door/exit/"+(open?1:0),C.LEVEL-32-cam,184);if(cam>C.LEVEL-2*W)put(ctx,"door/arena/"+(s.bossLocked?1:0),C.LEVEL-W-cam,184);}
 return true;}
function gates(ctx,s){if(!A().frames||!A().frames["gate/stash/0"]||!img("doors")||!img("doors_kit"))return false;for(const b of C.barriers(s)){const x=b.x-(s.camera||0);if(x>-30&&x<W+12)put(ctx,"gate/"+(b.kind==="heavy"?"heavy":"stash")+"/0",x,184);}return true;}
function hud(ctx,s){const h=A().hud;if(!h||!img("ui"))return false;ctx.fillStyle="#000000";ctx.fillRect(0,0,W,32);put(ctx,"ui/title/0",h.title[0],h.title[1]);
 NAMES.forEach((n,i)=>{const r=s.roster[i],[x,y]=h.names[n];say(ctx,C.ROSTER[i].name,x,y,r.dead?"dead":"text","hud");if(i===s.active)put(ctx,"ui/arrow/0",x+h.arrow_dx,h.arrow_y);for(let j=0;j<C.ROSTER[i].hp;j++)put(ctx,"ui/pip-"+(r.dead?"dead":j<r.hp?n:"empty")+"/0",x+j*h.pip_step,h.pips_y);});
 ctx.fillStyle=A().ink.line;ctx.fillRect(h.divider[0],h.divider[1],1,h.divider[2]);say(ctx,"DAY "+s.day,h.day[0],h.day[1],"text","hud");
 const boss=s.enemies&&s.enemies.find(e=>e.kind==="scalie");
 if(s.bossLocked&&boss&&boss.alive){say(ctx,"SCALIE",h.raisins[0],h.raisins[1],"title","hud");const n=Math.ceil(48*(boss.hp+boss.armor)/(boss.max+boss.maxArmor));ctx.fillStyle=A().ink.dead;ctx.fillRect(200,28,48,3);ctx.fillStyle=A().ink.title;ctx.fillRect(200,28,n,3);}
 else say(ctx,"RAISINS "+(s.stashes?C.count(s):0)+"/3",h.raisins[0],h.raisins[1],"text","hud");return true;}
function screen(ctx,s){const D=A().screens&&A().screens[s.mode];if(!D||!img(D.bg))return false;const pick=s.mode==="select"||s.mode==="pause";if(pick&&(!img("portraits")||!img("portraits_kit")||!img("ui")))return false;
 ctx.drawImage(img(D.bg),0,0);
 D.lines.forEach((l,i)=>{let t=l.t.replace("{day}",s.day);if(i===0&&s.mode==="pause"&&s.forced)t="CHOOSE A SURVIVOR";mid(ctx,t,W/2,l.y,l.ink,l.font);});
 if(D.cast)NAMES.forEach((n,i)=>{if(!s.roster[i].dead)put(ctx,n+"/idle/0",D.cast.x[i],D.cast.y);});
 if(pick){NAMES.forEach((n,i)=>{const x=D.slots[i],r=s.roster[i],m=C.ROSTER[i].hp;put(ctx,"portrait/"+n+"/0",x,D.slotY);if(r.dead)put(ctx,"ui/dead-cross/0",x,D.slotY);mid(ctx,C.ROSTER[i].name,x+16,D.nameY,r.dead?"dead":"text","hud");for(let j=0;j<m;j++)put(ctx,"ui/pip-"+(r.dead?"dead":j<r.hp?n:"empty")+"/0",x+16-Math.floor((m*6-1)/2)+j*6,D.pipsY);});
  put(ctx,"ui/cursor/"+(0),D.slots[s.cursor],D.slotY);const t=D.info[s.cursor];mid(ctx,t[0],W/2,D.infoY[0],"text","screen");mid(ctx,t[1],W/2,D.infoY[1],"line","hud");mid(ctx,t[2],W/2,D.infoY[2],"text","hud");}
 return true;}
function center(ctx,t,y,color,big){if(!A().text)return false;mid(ctx,t,W/2,y,color,big?"screen":"hud");return true;}
window.OZScenery={level,gates,hud,screen,center,img};
for(const n of ["level_far","level_play","doors","doors_kit","ui","portraits","portraits_kit","screen_title","screen_mission","screen_select","screen_gameover","screen_victory"])img(n);
for(const n of NAMES){const f=A().frames&&A().frames[n+"/idle/0"];if(f){img(f.sheet);if(f.overlay)img(f.overlay);}}
})();
