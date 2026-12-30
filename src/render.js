/* Orange Zone original screen and pixel renderer. All coordinates in native pixels. */
(function(){
"use strict";
const C=window.OrangeCore, {W,H,HUD,LEVEL,FLOORS,LADDERS,CHECKS,TYPES,ENEMY_MOVES,ROSTER}=C;
const PAL={"0F":"#000000","07":"#794100","17":"#c37100","16":"#e35100","06":"#a23000","27":"#ffa200","0B":"#306141","0A":"#386d00","0C":"#305182","22":"#5182ff","32":"#a2baff","37":"#ffdba2","3A":"#a2f3a2","03":"#6110a2","2A":"#71f341","1A":"#49aa10","23":"#a271ff","2C":"#61d3e3","04":"#9a2079","05":"#b21030","15":"#db4161","36":"#ffcbba","28":"#ebd320","30":"#ffffff","08":"#495900","1C":"#4192c3","1B":"#49a269"};
const NAMES=["diego","croc","phil","clyde"], PIPS=["22","2A","03","27"];
const art=()=>window.OZ_ART||{},images={};
// Level 2 keeps the core's foe kinds and dresses them in its own sprites and tables.
const SKIN={zed:"switchman",rotter:"crawler",heavy:"stevedore"};
const skin=(s,k)=>s.stage===2&&SKIN[k]||k,level=s=>s.stage===2&&C.stage2||C;
function img(name){let u=art().sheets?.[name];if(typeof u!=="string")return null;if(!images[name]||images[name].uri!==u){const im=new Image();im.src=u;images[name]={uri:u,im};}const im=images[name].im;return im.complete&&im.naturalWidth?im:null;}
// Wait for each sheet independently. Some browsers can display an image
// even when decode() rejects. Wait for load/error in that case.
async function loadSheet(name){
  if(!art().sheets?.[name])return false;
  img(name);
  const im=images[name]?.im;
  if(!im)return false;
  try{await im.decode();}
  catch{
    if(!im.complete)await new Promise(done=>{im.onload=im.onerror=done;});
  }
  return im.complete&&im.naturalWidth>0;
}
// Chrome can successfully decode just the top of a truncated PNG.
// Check the embedded sprite data before trusting either copy.
function intact(uri,expected){
  if(!uri||typeof uri!=="string")return false;
  if(expected==null)return true;
  let sum=2166136261;
  for(let i=0;i<uri.length;i++)sum=Math.imul(sum^uri.charCodeAt(i),16777619);
  return (sum>>>0)===expected;
}
async function preload(name){
  const {sheets,recovery,sheetChecks}=art(),checks=sheetChecks?.[name];
  if(intact(sheets[name],checks?.[0])&&await loadSheet(name))return true;
  // Scenery and menus already have built-in drawings for absent art.
  if(!checks&&!recovery?.[name])return true;
  if(!intact(recovery?.[name],checks?.[1]))return false;
  sheets[name]=recovery[name];
  return loadSheet(name);
}
const names=new Set([...Object.keys(art().sheets||{}),...Object.keys(art().sheetChecks||{})]);
const ready=Promise.all(Array.from(names,preload)).then(results=>!!art().states?.["diego/idle"]&&results.every(Boolean));
function showArtError(ctx){
  rect(ctx,0,0,W,H,"0F");
  center(ctx,"SPRITE DATA DAMAGED",92,"27",2);
  center(ctx,"REOPEN A CLEAN COPY OF THE GAME",120);
}
function frame(name,state,t){let key=name+"/"+state, a=art();if(!a.states?.[key])key=name+"/idle";let def=a.states?.[key];if(!def)return null;let i=0,rest=def.loop?t%Math.max(1,def.ticks):Math.min(t,def.ticks-1);for(;i<def.count-1;i++){let f=a.frames[key+"/"+i];if(rest<(f?.t||1))break;rest-=f?.t||1;}return a.frames[key+"/"+i];}
function sprite(ctx,name,state,x,y,face=1,t=0){const f=frame(name,state,t);return drawFrame(ctx,f,x,y,face);}
function drawFrame(ctx,f,x,y,face=1){if(!f)return false;let sheet=img(f.sheet);if(!sheet||(f.overlay&&!img(f.overlay)))return false;ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(face<0?-1:1,1);for(let key of [f.sheet,f.overlay]){let im=key&&img(key);if(im)ctx.drawImage(im,f.x,f.y,f.w,f.h,-f.anchorX,-f.anchorY,f.w,f.h);}ctx.restore();return true;}
function rect(ctx,x,y,w,h,color){ctx.fillStyle=PAL[color]||color;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
const FONT={
"A":"010/101/111/101/101","B":"110/101/110/101/110","C":"011/100/100/100/011","D":"110/101/101/101/110","E":"111/100/110/100/111","F":"111/100/110/100/100","G":"011/100/101/101/011","H":"101/101/111/101/101","I":"111/010/010/010/111","J":"001/001/001/101/010","K":"101/101/110/101/101","L":"100/100/100/100/111","M":"101/111/111/101/101","N":"101/111/111/111/101","O":"111/101/101/101/111","P":"110/101/110/100/100","Q":"111/101/101/111/001","R":"110/101/110/101/101","S":"011/100/010/001/110","T":"111/010/010/010/010","U":"101/101/101/101/111","V":"101/101/101/101/010","W":"101/101/111/111/101","X":"101/101/010/101/101","Y":"101/101/010/010/010","Z":"111/001/010/100/111","0":"111/101/101/101/111","1":"010/110/010/010/111","2":"110/001/010/100/111","3":"110/001/010/001/110","4":"101/101/111/001/001","5":"111/100/110/001/110","6":"011/100/111/101/111","7":"111/001/010/010/010","8":"111/101/111/101/111","9":"111/101/111/001/110",".":"000/000/000/000/010","!":"010/010/010/000/010","?":"110/001/010/000/010","/":"001/001/010/100/100","-":"000/000/111/000/000",":":"000/010/000/010/000","+":"000/010/111/010/000","'":"010/010/000/000/000",">":"100/010/001/010/100","<":"001/010/100/010/001"};
function txt(ctx,str,x,y,col="37",sc=1,advance=4){str=String(str).toUpperCase();for(let i=0;i<str.length;i++){let g=FONT[str[i]];if(g)g.split("/").forEach((r,j)=>[...r].forEach((v,k)=>{if(v==="1")rect(ctx,x+(i*advance+k)*sc,y+j*sc,sc,sc,col);}));}}
function center(ctx,str,y,col="37",sc=1){if(sc<3&&window.OZScenery?.center(ctx,str,y,PAL[col],sc>1))return;txt(ctx,str,Math.floor((W-(String(str).length*4-1)*sc)/2),y,col,sc);}
function line(ctx,x1,y1,x2,y2,col){x1=Math.round(x1);x2=Math.round(x2);y1=Math.round(y1);y2=Math.round(y2);let dx=Math.abs(x2-x1),dy=-Math.abs(y2-y1),sx=x1<x2?1:-1,sy=y1<y2?1:-1,err=dx+dy;for(;;){rect(ctx,x1,y1,1,1,col);if(x1===x2&&y1===y2)break;let n=2*err;if(n>=dy){err+=dy;x1+=sx;}if(n<=dx){err+=dx;y1+=sy;}}}
function border(ctx,x,y,w,h,col){rect(ctx,x,y,w,1,col);rect(ctx,x,y+h-1,w,1,col);rect(ctx,x,y,1,h,col);rect(ctx,x+w-1,y,1,h,col);}
function tree(ctx,x,y){rect(ctx,x,y-42,5,42,"0B");rect(ctx,x-19,y-55,41,19,"0B");rect(ctx,x-14,y-65,31,14,"0B");rect(ctx,x-10,y-71,23,8,"0B");rect(ctx,x-27,y-48,12,10,"0B");rect(ctx,x+22,y-51,11,11,"0B");}
function silo(ctx,x,y){rect(ctx,x,y-107,37,107,"0B");rect(ctx,x+4,y-115,29,8,"0B");rect(ctx,x+12,y-120,13,5,"0B");rect(ctx,x+8,y-102,2,102,"1B");rect(ctx,x+28,y-101,3,101,"0F");for(let j=0;j<7;j++)rect(ctx,x,y-17*j,37,1,"0F");}
function house(ctx,x,y,blue=true){let a=blue?"0C":"06",b=blue?"22":"17";rect(ctx,x,y-69,118,69,a);for(let j=0;j<8;j++)rect(ctx,x,y-65+j*8,118,1,b);for(let j=0;j<24;j++){rect(ctx,x-6+j*3,y-70-j,132-j*6,1,blue?"07":"06");}rect(ctx,x+90,y-103,11,18,"07");rect(ctx,x+49,y-38,26,38,"0F");border(ctx,x+47,y-40,30,40,"07");for(let i of [15,90]){rect(ctx,x+i,y-47,17,22,"0F");border(ctx,x+i,y-47,17,22,b);rect(ctx,x+i+3,y-44,11,16,"3A");rect(ctx,x+i+8,y-45,2,19,"07");rect(ctx,x+i+1,y-37,15,2,"07");}}
function barn(ctx,x,y){rect(ctx,x,y-84,155,84,"06");for(let i=0;i<155;i+=12)rect(ctx,x+i,y-84,2,84,"07");for(let j=0;j<26;j++)rect(ctx,x-4+j*2,y-85-j,163-j*4,1,"07");rect(ctx,x+48,y-52,60,52,"0F");border(ctx,x+46,y-54,64,54,"17");rect(ctx,x+74,y-76,15,18,"0F");border(ctx,x+73,y-77,17,20,"17");line(ctx,x+48,y-50,x+74,y-24,"06");line(ctx,x+107,y-50,x+81,y-24,"06");}
function backdrop(ctx,cam){rect(ctx,0,32,W,192,"0F");for(let i=Math.floor(cam/2/91)-1;i<=Math.ceil((cam/2+W)/91);i++){tree(ctx,i*91-cam*.5,184);}let n=Math.floor(cam/256)+1;for(let i=Math.max(1,n-1);i<=Math.min(21,n+2);i++){let x=(i-1)*256-cam;if(i>=9&&i<=15){silo(ctx,x+37,184);silo(ctx,x+124,184);rect(ctx,x+84,69,10,115,"07");for(let r=75;r<182;r+=13)rect(ctx,x+84,r,10,2,"17");}else if(i>=16){barn(ctx,x+45,184);}else if(i===4){house(ctx,x+55,184,true);}else{for(let k=0;k<256;k+=29){rect(ctx,x+k,158,3,26,"07");rect(ctx,x+k,160,28,2,"07");rect(ctx,x+k,173,28,2,"07");}}}}
// Native-pixel foreground. Motion comes from positions, never screen flashes.
function farmSky(ctx,s){
 const f=s.farm,cam=s.camera,t=s.elapsed;
 const box=(...a)=>rect(ctx,...a);
 const moonX=205-Math.floor(cam/58),ink=f.act===3?"16":"17";
 for(let i=-15;i<=15;i++){
  const w=Math.floor(Math.sqrt(225-i*i));
  box(moonX-w,59+i,2*w,1,i<-4?"27":ink);
 }
 for(let i=0;i<5;i++)box(moonX-26+i*4,61+i*3,18+i*3,1,"0F");
 for(let j=0;j<4;j++){
  const x=256-(Math.floor(t/3)+j*13)%290,y=52+j*4+Math.round(Math.sin(t/30+j)*4);
  const tip=(Math.floor(t/10)+j)%2?1:-1;
  box(x,y,3,1,"0C");box(x-2,y+tip,2,1,"0C");box(x+3,y+tip,2,1,"0C");
 }
}
function farmScene(ctx,s){
 const f=s.farm,cam=s.camera,t=s.elapsed;
 const box=(...a)=>rect(ctx,...a);
 if(f.act===3)for(let i=0;i<24;i++){
  const h=(i*31+Math.floor(t/(2+i%3)))%134;
  box((i*79+Math.floor(h/2)-cam)&255,181-h,1+i%2,1,h>78?"06":i%3?"16":"27");
 }
 if(f.act===1&&s.stashes[0].taken&&cam<1200){
  // The farmhouse windows have eyes once the pantry is open.
  for(let j=0;j<3;j++){
   const a=884+j*36-cam;
   box(a,94,22,24,"07");box(a+1,95,20,21,"0F");
   const shift=Math.max(-3,Math.min(3,(s.p.x-a-cam)/12));
   for(const d of [6,12])box(a+d+shift,103+j%2*3,3,2,"16");
   box(a-1,98,24,2,"17");box(a-1,111,24,3,"17");
  }
 }
 if(f.finish){
  const a=96-f.finish;
  for(let i=0;i<24;i++){
   const h=a-(i*7%52);
   if(h<0)continue;
   const x=(i*83)%256,y=70+.082*h*h;
   if(y>182)continue;
   box(x,y,3+i%4,3,"07");box(x,y,2+i%4,1,"27");
  }
 }
 if(f.title){
  const w=Math.min(76,(116-f.title)*5,f.title*5);
  box(128-w,39,w*2,16,"0F");box(128-w,54,w*2,1,"17");
  if(w===76)center(ctx,["","I   THE OUTBREAK","II   HAYWIRE","III   THE HUNT"][f.act],43,"37");
 }
 for(const n of [9,21]){
  const x=(n-1)*256+(n===9?110:36)-cam;
  if(x<-130||x>266)continue;
  const span=f.bridges.find(q=>q.a===x+cam);
  if(span){
   for(let j=0;j<span.b-span.a;j+=6){
    box(x+j,160,5,4,"07");box(x+j,160,5,1,"27");
   }
  }else{
   box(x-7,144,14,12,"0F");border(ctx,x-7,144,14,12,"1C");
   for(let i=0;i<4;i++)box(x-3+i,148+i,7-i*2,1,"2C");
  }
 }
 for(const b of f.props){
  const x=b.x-cam,y=b.y+HUD;
  if(x<-130||x>280)continue;
  // Scalie watches through the slats and tears the lashings on approach.
  if(b.kind==="fall"){
   box(x-16,61,32,23,"07");box(x-14,62,28,21,"0F");
   for(const d of [-1,1]){
    const a=x+14*d;
    box(a,61,2,23,"17");
    if(!b.broken){
     box(x+(d<0?-8:3),69,5,2,b.t?"37":"17");
     box(x+d*5,69,1,3,"0F");
     box(x+(d<0?-10:3),67,7,2,"0C");
     const reach=b.t?Math.min(9,Math.floor((56-b.t)/2),Math.floor(b.t/2)):0;
     for(let i=0;i<3;i++){
      const q=x+d*(6+i*3);
      box(q,78+reach,3,4,"0C");box(q,81+reach,2,3,"22");box(q,84+reach,1,2,"32");
     }
    }else{
     for(let i=0;i<3;i++)box(x+(6+i*3)*d,81,2,5+i,"06");
    }
   }
  }
  if(b.kind==="cache"&&!b.broken){
   box(x-8,y-15,16,15,"07");border(ctx,x-8,y-15,16,15,"17");
   for(let j=0;j<3;j++)box(x-5+j*5,y-13,1,11,"0F");
   box(x-8,y-10,16,4,"17");box(x-2,y-11,4,6,"0F");box(x-1,y-10,2,3,"37");
   if(s.active===2||t%150<26){box(x+5,y-20,1,7,"37");box(x+3,y-17,5,1,"37");}
  }
  if(b.kind==="hoist"&&!b.broken){
   box(x-1,77,2,y-90,"17");box(x,77,b.target-b.x,2,"17");
   for(const a of [x,b.target-cam]){
    box(a-4,74,9,9,"0F");border(ctx,a-4,74,9,9,"1C");box(a-1,77,3,3,"37");
   }
   box(x-7,y-20,14,14,"0F");border(ctx,x-7,y-20,14,14,"1C");
   for(let i=0;i<7;i++){box(x-3+i,y-16+i,1,1,"2C");box(x+3-i,y-16+i,1,1,"2C");}
  }
  if((b.kind==="hoist"||b.kind==="fall")&&(!b.broken||b.t)){
   const a=(b.target||b.x)-cam,fall=b.kind==="fall";
   const h=b.t?Math.max(0,27-b.t):0,Y=88+Math.floor(80*h*h/729);
   if(!h)for(const k of [-10,10])box(a+k,fall?34:77,1,fall?54:11,"07");
   const u=a+(b.t>27?Math.round(Math.sin(t*.26)*2):0);
   box(u-18,Y,36,16,"0F");
   for(let j=0;j<4;j++){box(u-17,Y+1+j*4,34,3,fall?"07":"17");box(u-14+j*4,Y+1+j*4,11,1,fall?"17":"27");}
   for(const k of [-11,9])box(u+k,Y,3,16,fall?"06":"0C");
   if(fall&&b.t){
    box(a-19,181,38,3,"06");box(a-19,181,Math.ceil(38*(56-b.t)/56),2,"27");
    for(let k=-1;k<=1;k++)for(let j=0;j<4;j++)box(a+12*k-3+j,Y+18+j,7-2*j,1,"37");
   }
  }
 }
 for(const q of s.effects)if(q.k==="wood"){
  const age=22-q.t;
  for(let i=-4;i<=4;i++)box(q.x-cam+i*age*.55,q.y+HUD-age*(1.3+(i*i%5)*.4)+age*age*.095,2+Math.abs(i)%3,2,i%2?"17":"37");
 }
}
function pen(ctx,x,y,b){
 const dx=b.t?Math.round(Math.sin(b.t*.55)):0;
 rect(ctx,x-10,y-27,20,27,"0F");
 for(const d of [-10,8])rect(ctx,x+d,y-29,2,29,"07");
 for(let j=0;j<3;j++){
  rect(ctx,x-10+dx,y-26+j*10,20,5,"07");rect(ctx,x-10+dx,y-26+j*10,20,1,"17");
  for(const d of [-8,7])rect(ctx,x+d+dx,y-24+j*10,1,1,"37");
 }
 for(const d of [-4,1])rect(ctx,x+d+dx,y-19,3,2,b.t?"37":"16");
 if(b.t){rect(ctx,x-1,y-39,2,5,"27");rect(ctx,x-1,y-32,2,2,"37");}
}
function duelSigns(ctx,s){
 const b=s.enemies.find(e=>e.kind==="scalie");
 if(!b.alive)return;
 const x=Math.round(b.x-s.camera),y=b.y+HUD;
 const cue=b.vault?"VAULT":b.reboundPending?"RETURN":b.tailPending?"SWEEP":
  b.mode==="wind"?(b.wavePending?"WAVE":b.attackKind==="tail"?"LOW":
  b.attackKind==="scalie-charge"?(b.reboundUsed?"RETURN":"RUSH"):"FIST"):
  b.open&&!b.answered?(b.riposte?"RIPOSTE":"OPEN"):b.mode==="hunch"?"BREAK":"";
 if(cue){
  const w=cue.length*4+6,xx=Math.max(2,Math.min(W-2-w,x-w/2)),yy=Math.round(y-61);
  rect(ctx,xx,yy,w,10,"0F");txt(ctx,cue,xx+3,yy+2,b.open?"2C":"37");
  if(b.open)rect(ctx,xx,yy+9,Math.ceil(w*Math.min(1,b.timer/50)),1,"2C");
 }
 if(b.vault){
  const a=b.vault.to-s.camera;
  rect(ctx,a-13,182,26,2,"16");
  for(let j=0;j<3;j++)rect(ctx,x-b.face*(14+j*6),y-19+j*4,5-j,1,"17");
 }
 if(b.mode==="wind"&&(b.wavePending||b.attackKind==="scalie-charge"||b.attackKind==="tail")){
  const reach=b.wavePending?200:b.attackKind==="tail"?35:166;
  for(let d=16;d<reach;d+=12){
   const a=x+b.face*d;
   rect(ctx,a,180,4,1,"17");rect(ctx,a+b.face*2,179,2,3,"27");
  }
 }
}
function world(ctx,s){const cam=s.camera||0;ctx.save();ctx.beginPath();ctx.rect(0,32,W,192);ctx.clip();const depot=s.stage===2&&window.OZFreight,baked=depot?depot.level(ctx,s):window.OZScenery?.level(ctx,s,s.farm?farmSky:null);if(!baked){backdrop(ctx,cam);
for(const f of FLOORS){let x=f.a-cam,w=f.b-f.a;if(x+w<0||x>W)continue;let y=f.y+HUD;rect(ctx,x,y,w,2,"17");rect(ctx,x,y+2,w,f.ground?40:5,"07");if(f.ground){for(let yy=y+8;yy<H;yy+=8){rect(ctx,x,yy,w,1,"0F");for(let xx=Math.max(f.a,Math.floor(cam/16)*16);xx<f.b&&xx<cam+W;xx+=16){rect(ctx,xx-cam+(yy%16===0?8:0),yy,1,6,"0F");}}for(let q=Math.max(f.a,Math.floor(cam/37)*37);q<f.b&&q<cam+W;q+=37){rect(ctx,q-cam,y-3,1,3,"1A");rect(ctx,q-cam+1,y-5,1,5,"0B");}}else for(let q=Math.max(f.a,Math.floor(cam/24)*24);q<f.b&&q<cam+W;q+=24)rect(ctx,q-cam,y+3,2,4,"17");}
for(const l of LADDERS){let x=l.x-cam;if(x<-10||x>W+10)continue;for(let y=l.top+HUD;y<l.bottom+HUD;y+=6)rect(ctx,x-4,y,9,1,"17");rect(ctx,x-5,l.top+HUD,2,l.bottom-l.top,"07");rect(ctx,x+4,l.top+HUD,2,l.bottom-l.top,"07");}
}
if(!baked&&s.camera>LEVEL-512){const x0=LEVEL-256-cam,exit=LEVEL-39-cam,boss=s.enemies.find(e=>e.kind==="scalie");drawFrame(ctx,art().frames?.["door/arena/"+(s.bossLocked?"0":"1")],x0,184);drawFrame(ctx,art().frames?.["door/exit/"+(!boss?.alive&&C.count(s)===3?"1":"0")],exit,184);}
// Draw behind actors, cues, shots, gates and pickups. The playfield clip protects the HUD.
if(depot)depot.scene(ctx,s);else if(s.farm)farmScene(ctx,s);
blood(ctx,s,cam);
for(let c of level(s).CHECKS){let x=c.x-cam;if(x>=-16&&x<W+16){if(drawFrame(ctx,art().frames?.["ui/lamp-"+(level(s).CHECKS.indexOf(c)<=s.checkIndex?"on":"off")+"/0"],x,184))continue;rect(ctx,x,152,2,32,"17");rect(ctx,x+2,152,13,10,"0B");txt(ctx,"+" ,x+5,154,"37");}}
if(!(depot?depot.gates(ctx,s):window.OZScenery?.gates(ctx,s)))for(let b of C.barriers(s)){let x=b.x-cam;if(x<-12||x>W+12)continue;rect(ctx,x-2,63,6,121,"07");rect(ctx,x,63,2,121,"17");for(let yy=70;yy<184;yy+=13){rect(ctx,x-9,yy,16,4,"06");rect(ctx,x-9,yy,16,1,"17");}rect(ctx,x-9,60,16,3,"27");txt(ctx,"X",x-2,56,"27");}
for(let a of s.stashes||[])if(!a.taken){let x=a.x-cam,y=a.y+HUD;if(sprite(ctx,"raisins","idle",x,y,1,s.frame))continue;rect(ctx,x-6,y-8,13,9,"04");border(ctx,x-6,y-8,13,9,"27");txt(ctx,"R",x-1,y-6,"37");}
for(let a of s.bonus||[])if(!a.taken){let x=a.x-cam,y=a.y+HUD;if(sprite(ctx,a.kind,"idle",x,y,1,s.frame))continue;rect(ctx,x-3,y-5,7,6,a.kind==="fruit"?"06":a.kind==="cig"?"37":"17");rect(ctx,x,y-7,2,2,"1A");}
if(s.pipe&&!s.pipe.air){if(!sprite(ctx,"fx","pipe-ground",s.pipe.x-cam,s.pipe.y+HUD,1,0))rect(ctx,s.pipe.x-cam-7,s.pipe.y+HUD-2,14,2,"32");}
// The ambusher is painted behind the foreground actors, climbing out of
// a dark background recess. Integer-only reveal, no flashes or alpha.
if(s.ambush){
 const a=s.ambush,x=Math.round(a.x-cam),y=C.GROUND+HUD;
 if(a.edge){
  if(a.t===0)sprite(ctx,skin(s,a.kind),"walk",x,y,1,a.walk);
  // Fixed rear-edge cue until the body enters; playfield clip reveals
  // its ordinary native-pixel sprite from left to right.
  rect(ctx,2,y-36,7,12,"0F");
  rect(ctx,4,y-35,3,6,"37");rect(ctx,4,y-27,3,2,"37");
 }else{
 const age=C.AMBUSH.reveal-a.t,visible=Math.max(3,Math.min(24,Math.floor(age*24/C.AMBUSH.reveal)));
 rect(ctx,x-11,y-3,22,4,"0F");rect(ctx,x-9,y-2,18,1,"07");
 ctx.save();ctx.beginPath();ctx.rect(x-14,y-visible,28,visible);ctx.clip();
 sprite(ctx,skin(s,a.kind),"walk",x,y+24-visible,a.face,age);
 ctx.restore();
 // A fixed amber cue is legible against the dark background.
 rect(ctx,x-2,y-36,5,10,"0F");rect(ctx,x-1,y-35,3,5,"37");rect(ctx,x-1,y-28,3,2,"37");
 }
}
let biting=null;
// A short, palette-only streak from the Hunter's actual previous position to its
// actual dodge destination. Never move its painted collision silhouette.
for(const fx of s.effects||[])if(fx.k==="dodge"&&fx.t>0){
  const distance=Math.abs(fx.to-fx.x),dir=Math.sign(fx.to-fx.x)||-fx.face;
  const a=12-fx.t,n=Math.min(3,Math.max(1,distance/8|0));
  for(let j=0;j<n;j++){const along=Math.min(distance,3+j*7+a*1.1),xx=fx.x+dir*along-cam,yy=fx.y+HUD-6-j*4;
    rect(ctx,xx-Math.min(0,dir)*4,yy,Math.max(1,5-(a/3|0)),1,a<5?"1C":"0C");
    if(a<4)rect(ctx,xx,yy-2,2,1,"2C");}
}
const warnings=[];
for(const e of s.enemies||[]){
  const x=e.x-cam,y=e.y+HUD;
  if(x<=-55||x>=W+55||(!e.alive&&!Number.isFinite(e.deathAt)))continue;
  if(e.pen&&!e.pen.broken){if(depot)depot.pen(ctx,x,y,e.pen);else pen(ctx,x,y,e.pen);continue;}
  let [state,t]=monster(s,e);
  if(e.kind==="scalie"&&e.shed&&art().states["scalie/shed-"+state])state="shed-"+state;
  // Keep the skull visible across the ankles during a successful bite.
  if(!biting&&e.kind==="rotter"&&(state==="latch"||state==="attack"&&s.drag&&t<4))
    biting=[skin(s,e.kind),state,x,y,e.face,t];
  else sprite(ctx,skin(s,e.kind),state,x,y,e.face,t);
  if(e.alive&&(e.mode==="wind"||e.mode==="hunch"))warnings.push(e);
}
const p=s.p;
if(p){
  const [state,t]=survivor(s);
  sprite(ctx,NAMES[s.active],state,p.x-cam,p.y+HUD,p.face,t);
  // Aim and kick have different barrel tips. Moving fire uses stride time,
  // so use the attack counter for the two-tick muzzle cue.
  if(s.active===1){
    const volley=state.startsWith("volley");
    if(volley||p.attack>=6&&BARRELS[state])
      sprite(ctx,"fx","muzzle",p.x-cam+p.face*(volley?13:BARRELS[state]),p.y+HUD-(volley&&state!=="volley-crouch"?15:13),p.face);
  }
  if(s.active===0&&s.roster[0].cast&&s.roster[0].cast<30)
    sprite(ctx,"triage","plus",p.x-cam+7*p.face,p.y+HUD-13,1,30-s.roster[0].cast);
  // A ready guard has a small directional glint; no shield icon or extra HUD.
  if(s.guardActive&&p.parryUntil>=s.frame){
    const x=p.x-cam+p.face*11,y=p.y+HUD-13;
    rect(ctx,x,y-3,1,7,"37");rect(ctx,x+(p.face>0?-2:0),y,3,1,"27");
  }
  if(p.inv&&!s.guardActive&&!s.events.includes("parry"))sprite(ctx,"fx","stun",p.x-cam,p.y+HUD-28,1,s.frame);
}
if(biting)sprite(ctx,...biting);
for(let q of s.shots||[]){if(depot&&depot.shot(ctx,s,q))continue;if(q.kind==="wave"){const x=q.x-cam,y=q.y+HUD;rect(ctx,x-5,y-3,10,5,"06");rect(ctx,x-3,y-5,6,3,"27");rect(ctx,x-1,y-6,2,2,"37");continue;}const shotState=q.kind==="pipe"?"pipe":q.kind==="rib"?"bone":"bullet";if(!sprite(ctx,"fx",shotState,q.x-cam,q.y+HUD,Math.sign(q.v),q.kind==="pipe"?39-q.t:s.frame))rect(ctx,q.x-cam-2,q.y+HUD,q.kind==="pipe"?10:4,2,q.kind==="pipe"?"32":"27");}
for(let e of s.effects||[]){let x=e.x-cam,y=e.y+HUD;if(e.k==="ring")sprite(ctx,"fx","ring",x,y,1,20-e.t);if(e.k==="dust")sprite(ctx,"fx","dust",x,y,1,16-e.t);
 if(e.k==="counter"){
  const a=23-e.t;
  for(let d of [-1,1])for(let i=0;i<4;i++)
   rect(ctx,x+d*(5+a*.8+i),y+20+i*2-a,4,2,i%2?"2C":"37");
 }
 if(e.k==="plate-shed"){
  const age=24-e.t;
  for(let j=0;j<6;j++){
    const d=(j%2?1:-1)*(5+age*(.6+j%3*.25)),dy=-age*(1+j%3*.45)+.06*age*age;
    rect(ctx,x+d,y+dy,2+j%2,2,"#a2a2a2");rect(ctx,x+d,y+dy+2,2,1,"#797979");
  }
 }
 if(e.k==="tail-sweep"){
  const a=8-e.t;
  for(let j=0;j<4;j++)rect(ctx,x+e.face*(9+j*5+a),y-1-j%2,Math.max(1,5-a/2|0),1,"27");
 }
 if(e.k==="parry"){
  const age=10-e.t,r=3+age;
  // Pixel star and four outward chips, one brief impact, no screen flash.
  if(age<5){rect(ctx,x-r,y,2*r+1,2,"27");rect(ctx,x,y-r,2,2*r+1,"37");rect(ctx,x-2,y-2,5,5,"30");}
  for(const [dx,dy] of [[1,1],[-1,1],[1,-1],[-1,-1]])rect(ctx,x+dx*r,y+dy*r,age<5?2:1,1,age<4?"37":"27");
 }
}
// A pipe that has struck someone tumbles up and over to where it will lie. It cannot be caught until it is down.
if(s.pipe?.air){
  const q=s.pipe,n=C.PIPE.air,u=1-q.air/n,x=q.fromX+(q.x-q.fromX)*u,y=q.fromY+(q.y-3-q.fromY)*u-22*4*u*(1-u);
  sprite(ctx,"fx","pipe",x-cam,y+HUD,q.dir,(n-q.air)*.75|0);
}
impacts(ctx,s,cam);
if(s.farm&&s.bossLocked&&!depot)duelSigns(ctx,s);
// Keep every live tell above the action, including a jumping survivor.
for(const e of warnings){
  const lift=e.attackKind==="gouge"?20:0;
  const x=e.x-cam,y=Math.max(HUD,e.y+HUD-level(s).TYPES[e.kind].h-10-lift-(e.kind==="conductor"?8:0));
  const held=e.mode==="wind"&&e.windHold>0&&e.timer>15;
  if(e.mode==="wind"&&s.farm){
   rect(ctx,x-8,y-4,16,2,"07");rect(ctx,x-8,y-4,Math.ceil(16*(1-e.timer/e.windTotal)),2,"27");
  }
  const ink=held?"37":"27";
  rect(ctx,x-2,y,4,9,"0F");
  rect(ctx,x-1,y+1,2,4,ink);
  rect(ctx,x-1,y+7,2,1,ink);
  if(e.attackKind==="scalie-charge"){const d=e.face;rect(ctx,x+d*6-2,y+3,5,2,"37");rect(ctx,x+d*10-1,y+1,2,6,ink);}
}
ctx.restore();}
// A play tick and a paint are not interchangeable. Use core counters for
// contacts and warnings. Keep the few visual-only event ages off game objects.
const history=new WeakMap();
function track(actor,s){
  let a=history.get(actor);
  if(!a||s.elapsed<a.tick){a={};history.set(actor,a);}
  a.tick=s.elapsed;
  return a;
}
function phase(a,state){
  if(a.state!==state){a.state=state;a.start=a.tick;}
  return a.tick-a.start;
}
function survivor(s){
  const i=s.active,p=s.p,r=s.roster[i],a=track(p,s);
  const now=s.elapsed,moving=Math.abs(p.vx)>.05;
  if(a.hero!==i){
    // A pause switch inherits the previous actor's crouch flag until physics runs.
    if(a.hero!=null)a.switched=now;
    a.hero=i;a.land=a.pickup=a.volley=a.swing=a.low=a.release=undefined;
  }
  if(s.events.includes("land"))a.land=now;
  if(s.events.includes("pipe-pickup"))a.pickup=now;
  if(i===1&&r.cast===1&&p.on&&!p.climb)a.volley=now+1;
  const age=(i===1&&p.attackKind!=="kick"?7:9)-p.attack;
  // Attack resolves before pickup. Keep that strike bare through its final frame.
  const bare=i===2&&(!r.pipe||(p.attack>0&&a.pickup===now-age)),air=!p.on&&!p.climb;
  // Down at a ladder belongs to climbing. A jump can leave crouch set
  // on its first tick, so always check the actual support first.
  const low=now!==a.switched&&p.on&&!p.climb&&(i===3?s.brace:p.crouch);
  if(low&&a.low==null){a.low=now;a.release=undefined;}
  if(!low&&a.low!=null){a.low=undefined;a.release=now;}
  const releasing=p.on&&!p.climb&&now-a.release<2;
  const special=air?"special-air":low?"special-crouch":"special";
  if(a.heard!==now){
    a.heard=now;
    if(s.events.includes("attack"))a.swing=nextSwing(a,s,i,bare);
    if(s.events.includes("hurt")&&p.vx)mark(s,"sting",p.x-Math.sign(p.vx)*5,p.y-13,Math.sign(p.vx));
    if(s.events.some(e=>["brace-clyde","guard-block","guard-chip","parry"].includes(e)))mark(s,"clank",p.x+p.face*9,p.y-14,p.face);
  }
  const pose=(st,t=0)=>[bare?st+"-unarmed":st,t];
  const gait=(st)=>[st,Math.floor(p.anim*art().states[NAMES[i]+"/"+st].ticks/24)];
  if(s.mode==="death")return pose("death",60-s.deathTimer);

  // Never bury a new attack behind leftover hurt or pickup animation.
  if(i===2&&r.special===30)return [special,0];
  if(i===3&&r.special===240)return [special,0];
  if(i===1&&!air&&!p.attack&&now>=a.volley&&now-a.volley<4)return [low?"volley-crouch":"volley",now-a.volley];
  if(r.cast)return i===1&&air?pose("jump",p.vy<-.65?0:p.vy>.8?2:1):[i===1?special:"special",(i===0?39:29)-r.cast];
  const invBase=C.HURT?.inv||60;
  if(p.inv>invBase-16&&(!p.attack||age>invBase-p.inv))return pose("hurt",invBase-p.inv);
  if(i===3&&low)return ["guard",r.guard?3:Math.min(2,now-a.low)];
  if(i===3&&r.special>228)return [special,240-r.special];
  if(i===2&&r.pipe&&now-a.pickup<8&&(!p.attack||a.pickup>now-age))
    return ["retrieve",now-a.pickup];
  if(i===2&&!r.pipe&&r.special>16)return [special,30-r.special];
  if(p.climb){
    const ticks=art().states[NAMES[i]+"/climb"].ticks;
    return pose("climb",Math.floor((C.GROUND-p.y)/10)%2*ticks/2);
  }
  if(i===1){
    const walking=moving&&p.on;
    if(p.attack){
      if(p.attackKind==="kick")return ["attack-air-kick",age];
      if(air)return pose("jump",p.vy<-.65?0:p.vy>.8?2:1);
      // Five rounds: shoulder, braced, hip, shoulder, braced. Moving fire alternates shoulders.
      const n=a.swing?.shot||0,hip=n%2?"-hip":"";
      if(low)return ["attack-crouch",age];
      if(!walking)return [["attack","attack-brace","attack-hip"][n%3],age];
      return gait(age<2?"attack-walk"+hip:age<4?"kick-walk"+hip:"aim-walk");
    }
    if(r.reload){
      // Keep a single remove / insert / rack cycle for either reload length.
      if(a.reloadEnd!==now+r.reload){a.reloadEnd=now+r.reload;a.duration=r.reload;}
      const t=60-Math.ceil(60*r.reload/a.duration);
      if(air)return ["reload-air",t];
      if(low)return ["reload-crouch",t];
      if(!walking)return ["reload",t];
      return gait(t<20?"reload-walk":t<44?"load-walk":"rack-walk");
    }
    // The rifle stays at the shoulder between rounds and for a moment after the last one.
    if(!low&&!releasing&&a.swing&&now-a.swing.start<26&&p.on&&!p.climb)return walking?gait("aim-walk"):["aim",0];
  }
  if(p.attack){
    if(air)return pose(i===3&&r.combo===0?"attack2-air":"attack-air",age);
    if(a.swing?.air&&p.on&&i===3)return [r.combo===0?"attack2-land":"attack-land",age];
    if(a.swing?.air&&p.on)return pose("attack-crouch",Math.max(3,age));
    if(low||a.swing?.low&&p.on)return pose("attack-crouch",age);
    return [a.swing?.state||(bare?"attack-unarmed":i===3&&r.combo===0?"attack2":"attack"),age];
  }
  if(low)return pose("crouch",Math.min(2,now-a.low));
  if(releasing)return pose(i===3?"unbrace":"crouch");
  // A heavy finish may settle into the cooldown, but only while nothing else is asked of the legs.
  if(a.swing?.state&&!a.swing.air&&!a.swing.low&&p.on&&!moving&&!p.climb&&!p.crouch){
    const since=now-a.swing.start;
    if(since<art().states[NAMES[i]+"/"+a.swing.state].ticks)return [a.swing.state,since];
  }
  if(!p.on)return pose("jump",p.vy<-.65?0:p.vy>.8?2:1);
  if(now-a.land<(i===3?5:4))return pose("land");
  if(moving)return gait(bare?"walk-unarmed":"walk");
  // After the jab the big hand stays cocked for as long as the next punch will be the haymaker.
  if(i===3&&r.combo===1&&r.chain>0&&art().states["clyde/cocked"])return ["cocked",now-(a.swing?.start||now)];
  return pose("idle",now);
}
function stance(s,e,a){
  const k=e.kind,types=level(s).TYPES,moves=level(s).ENEMY_MOVES;
  let state=e.mode;
  if(e.vault)return ["scalie-charge",42-e.vault.t];
  if(!e.alive){
    if(!a.dead){a.dead=true;a.low=k==="rotter"&&s.frame-e.strikeAt<16;}
    return [a.low?"crumple":"death",s.frame-e.deathAt];
  }
  if(state==="idle")state=Math.abs(e.vx)>.02?"walk":"idle";
  // Pounce checks damage before changing to recovery on its last tick.
  // Hold the diving claws on a late impact, then show the compressed landing.
  if(k==="hunter"&&state==="recover"&&e.timer===30&&a.state==="pounce"&&
      Math.abs(s.p.x-e.x)<14&&(s.events.includes("hurt")||s.events.includes("brace-clyde")))
    return ["pounce",38];
  const age=phase(a,state);
  if(k==="scalie"&&e.shedAt!=null&&s.frame-e.shedAt<34)return ["stagger",Math.min(12,s.frame-e.shedAt)];
  if(state==="wind"){
    if(k==="rotter"&&e.attackKind==="scurry"&&e.timer<=13)return ["scurry-hitch",Math.max(0,12-e.timer)];
    if(k==="conductor")return [e.attackKind+"-wind",age];
    const move=e.attackKind&&moves[k]?.key===e.attackKind?moves[k]:null;
    const duration=e.windTotal||(e.attackKind==="guard-bash"?26:e.attackKind==="tail"?26:e.attackKind==="scalie-charge"?C.SCALIE_CHARGE.wind:move?(k==="scalie"&&e.shed?Math.max(24,move.wind-4):move.wind):e.mob?30:k==="scalie"&&(e.hp<=15||e.shed)?24:types[k].wind);
    if(e.attackKind==="guard-bash")return ["guard-bash-wind",Math.max(0,duration-e.timer)];
    if(e.attackKind==="tail")return ["tail-wind",Math.max(0,duration-e.timer)];
    if(e.attackKind==="scalie-charge")return ["scalie-charge-wind",Math.max(0,duration-e.timer)];
    return [move?move.key+"-wind":"wind",Math.max(age,duration-e.timer)];
  }
  if(state==="pounce")return ["pounce",39-e.timer];
  if(state==="rush")return [e.attackKind,age];
  if(state==="hunch")return ["hunch",60-e.timer];
  if(state==="recover"){
    if(!age||e.strikeAt===s.frame){
      a.strike=e.strikeAt!=null&&s.frame-e.strikeAt<16?e.strike:null;
      a.dodge=k==="hunter"&&e.evade<2&&e.timer<=24&&e.stun>=16;
      a.broken=k==="scalie"&&!a.strike&&e.hunchDamage>=3;
      a.latch=k==="rotter"&&a.strike&&s.drag===60;
    }
    // The Conductor holds each recovery pose for as long as it can be punished.
    if(k==="conductor"){const t=(e.strikeSpan||40)-e.timer;return a.strike==="wrench"?t<16?["wrench",t]:["recover",t-16]:a.strike==="steam"?t<26?["steam",t]:["idle",t]:a.strike?[a.strike,t]:["recover",t];}
    if(a.dodge)return ["evade",24-e.timer];
    if(a.broken&&age<18)return ["stagger",age];
    if(a.strike){
      const span=e.strikeSpan||(k==="scalie"?50:k==="shriek"&&a.strike==="attack"?45:30);
      const t=span-e.timer;
      if(a.latch&&t>=4&&t<16&&s.drag)return ["latch",t-4];
      if(t<16)return [a.strike,t];
      return ["recover",t-16];
    }
  }
  return [state,age];
}

// ---- Strikes and injuries. Presentation only: nothing here writes to a game object.
// Each survivor's normal attack works through these in order. The original swing always comes first,
// and damage lands on the first picture of every one. Clyde's core decides which punch is the heavy one.
const SWINGS={
  diego:["attack","attack-low","attack-drive"],
  phil:["attack","attack-back","attack-over"],
  bare:["attack-unarmed","attack-unarmed-b"],
  light:["attack","attack-body"],
  heavy:["attack2","attack2-over"],
};
// Height of the blow relative to the chest, and the mark it leaves.
const BLOWS={
  diego:{attack:[0,"cut-down"],"attack-low":[4,"cut-up"],"attack-drive":[1,"cut-flat"]},
  phil:{attack:[0,"thud"],"attack-back":[3,"thud"],"attack-over":[-1,"thud"],"attack-unarmed":[0,"punch"],"attack-unarmed-b":[2,"punch"]},
  clyde:{attack:[0,"punch"],"attack-body":[3,"punch"],attack2:[-3,"haymaker"],"attack2-over":[-3,"haymaker"]},
};
// Barrel tips for the two-tick muzzle cue.
const BARRELS={attack:15,"attack-walk":15,"attack-air":15,"attack-crouch":16,"attack-brace":16,"attack-hip":14,"attack-walk-hip":14,"attack-air-hip":14};
const CHEST={rotter:-12,zed:-12,hunter:-7,heavy:-15,shriek:-10,scalie:-14,conductor:-24};
// Where the body really is at chest height, front and back. Scalie's hit box reaches well past its picture.
const EDGE={rotter:[3,3],zed:[4,4],hunter:[3,6],heavy:[7,11],shriek:[2,5],scalie:[4,11],conductor:[13,13]};
function nextSwing(a,s,i,bare){
  const start=s.elapsed;
  if(i===1)return {start,shot:Math.max(0,s.roster[1].burstShots-1)};
  const set=i===0?"diego":i===2?(bare?"bare":"phil"):s.roster[3].combo===0?"heavy":"light";
  const turns=a.turns||(a.turns={}),n=turns[set]||0;
  turns[set]=n+1;
  return {start,air:!s.p.on,low:s.p.on&&s.p.crouch,state:SWINGS[set][n%SWINGS[set].length]};
}
// Marks belong to the run, not to a paint. During the death freeze the core clock stops, so borrow its timer.
const marks=new WeakMap();
const clock=s=>s.elapsed+(s.mode==="death"?60-s.deathTimer:0);
function mark(s,k,x,y,dir){
  let list=marks.get(s.p);
  if(!list)marks.set(s.p,list=[]);
  list.push({k,x,y,dir,start:clock(s)});
  if(list.length>12)list.shift();
}
function impacts(ctx,s,cam){
  const list=marks.get(s.p)||[],now=clock(s);
  for(const m of list){
    const age=now-m.start;
    if(age>=0&&age<art().states["fx/"+m.k].ticks)sprite(ctx,"fx",m.k,m.x-cam,m.y+HUD,m.dir,age);
  }
}
// World-space droplets. Emit once from a confirmed loss of HP. Position is
// a function of play age only, so skipping or repeating a paint is harmless.
const sprays=new WeakMap(),SPRAY_LIFE=22,MAX_SPRAYS=16;
// count, bias along the hit, horizontal scatter, lift, vertical scatter
const SPRAY={
  slash:[29,1.76,1.14,1.42,1.28],
  bullet:[15,1.24,.75,.97,.93],
  pipe:[29,.65,1.91,1.19,1.82],
  "pipe-throw":[26,.94,2.02,1.24,1.95],
  punch2:[38,1.47,1.89,1.72,1.79],
  punch1:[14,.76,1.15,.87,1.05],
  fatal:[26,.32,2.41,1.88,1.73]
};
function bleed(s,e,dir,y){
  const weapon=e.hitKind;
  let list=sprays.get(s.p);
  if(!list)sprays.set(s.p,list=[]);
  let seed=(s.elapsed*65537+e.id*977+13)>>>0;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const drops=[];
  function fan([count,bias,width,lift,height]){
    for(let j=0;j<count;j++){
      const vx=bias+width*(rand()*2-1),vy=height*(rand()*2-1)-lift;
      // Start the leading jets clear of the silhouette, with smaller
      // counter-spray on the near side of the wound.
      const side=vx<0||j%6===0?-1:1;
      const edge=EDGE[e.kind][dir*side===e.face?0:1];
      const dx=side*(edge+2+rand()*6)+vx*2.4,dy=(rand()-.5)*10+vy*2.6;
      const size=[3,2,1,2,3][j%5];
      drops.push({dx,dy,vx,vy,size,life:12+Math.floor(rand()*10)});
    }
  }
  fan(SPRAY[weapon]||SPRAY.punch1);
  if(!e.alive)fan(SPRAY.fatal);
  list.push({x:e.x,y,dir,start:s.elapsed,ground:e.ground,blade:weapon==="slash",drops});
  if(list.length>MAX_SPRAYS)list.shift();
}
function blood(ctx,s,cam){
  for(const m of sprays.get(s.p)||[]){
    const t=s.elapsed-m.start;
    if(t<0||t>=SPRAY_LIFE)continue;
    for(const q of m.drops){
      if(t>=q.life)continue;
      const x=Math.round(m.x-cam+m.dir*(q.dx+q.vx*t));
      const y=Math.round(m.y+q.dy+q.vy*t+.157*t*t);
      if(y>=m.ground||x<-6||x>W+6)continue;
      const size=t<6?q.size:t<11?Math.min(2,q.size):1;
      const streak=size===3&&m.blade&&t<5;
      const w=streak?6:size;
      const h=size===3&&!m.blade&&t<4?3:size>1?2:1;
      const left=x-(m.dir>0?w-1:0);
      rect(ctx,left,HUD+y,w,Math.min(h,m.ground-y),"05");
      if(size>1&&t<8)rect(ctx,x-(m.dir>0&&size===3?1:0),HUD+y,size===3?2:1,1,"15");
      if(streak)rect(ctx,left+(m.dir>0?3:0),HUD+y-1,3,1,"05");
    }
  }
}
// Which way the blow travels, how high it lands and what it leaves behind.
function strike(s,e,lost,flesh){
  const p=s.p,away=e.hitDir||Math.sign(e.x-p.x)||p.face,x=e.x-away*EDGE[e.kind][away===e.face?1:0],y=e.y+(s.stage===2&&e.kind==="rotter"?-7:CHEST[e.kind]);
  const melee=s.active!==1&&s.events.includes("attack");
  let [lift,k]=melee&&BLOWS[NAMES[s.active]]?.[history.get(p)?.swing?.state]||
    [0,s.events.includes("pipe-land")?"thud":s.active===3?"punch":"puncture"];
  if(e.hitKind==="pipe-throw")k="thud";if(e.hitKind==="kick")k="punch";
  if(melee&&!p.on){
    // Follow the raised contact, staying below the face even on a high jump.
    lift=Math.max(-4,Math.min(3,p.y-e.y+2));
    if(e.hitKind==="slash")k="cut-down";
  }
  if(flesh&&s.mode==="play")bleed(s,e,away,y+lift);
  // Breaking the hunch bursts the plates that were growing back, whether or not any armour was left to lose.
  if(lost&&e.armor===0||e.brokeAt===s.frame&&s.events.includes("hunch-break"))mark(s,"shards",x,y+lift,away);
  else if(lost){mark(s,"chip",x,y+lift,away);mark(s,"clank",x,y+lift,-away);}
  if(flesh)mark(s,k,x,y+lift,away);
  return away;
}
// Look for new hits once per tick, by result: life lost, a fresh hit counter or a fresh guard counter.
function wound(s,e,a){
  const now=s.elapsed,guarded=e.guarded||0,k=e.kind;
  if(a.seen===now)return;
  // A first sighting gives a baseline unless the core stamped a hit this tick.
  if(a.seen==null&&e.kbTick!==s.frame){
    if(e.hit)a.wound={state:Math.sign(e.x-s.p.x)===e.face?"hurt-rear":"hurt",start:now};
  }else{
    if(e.hp<a.hp||e.armor<a.armor||e.hit>a.hit||e.kbTick===s.frame){
      const lost=(a.armor??e.maxArmor)>e.armor;
      const away=strike(s,e,lost,e.hp<(a.hp??e.max)),n=a.hits=(a.hits||0)+1;
      const state=lost&&e.armor===0?"stagger":lost?"hurt-plate":away===e.face?"hurt-rear":
        n%2===0&&(k==="zed"||k==="heavy")?"hurt-b":"hurt";
      // Trading blows: its own strike is seen first, then the reaction.
      a.wound={state,rear:away===e.face,start:e.alive&&e.strikeAt===s.frame?now+4:now};
    }else if(guarded>a.guarded){
      const side=Math.sign(e.x-s.p.x)||s.p.face;
      mark(s,"clank",e.x-side*(k==="scalie"?11:9),e.y+CHEST[k],-side);
      a.block=now;
    }
    // The core freezes anyone past the edge of the screen, hit counter and all. Hold the reaction until they arrive.
    else if(a.wound&&e.hit&&e.hit===a.hit)a.wound.start++;
  }
  a.seen=now;a.hp=e.hp;a.armor=e.armor;a.hit=e.hit;a.guarded=guarded;
}
function monster(s,e){
  const a=track(e,s),now=s.elapsed,k=e.kind;
  wound(s,e,a);
  // The stance always runs, so its own ages stay right underneath an injury.
  const pose=stance(s,e,a),w=a.wound;
  const show=(st,start)=>{const def=art().states[skin(s,k)+"/"+st],t=now-start;return def&&t>=0&&t<def.ticks?[st,t]:null;};
  if(!e.alive)return pose;
  if(a.block!=null&&(e.mode==="guard"||k==="scalie"&&e.mode==="idle")){
    const held=show(e.mode==="guard"?"guard-hit":"block",a.block);
    if(held)return held;
  }
  if(!w||now<w.start||e.strikeAt===s.frame)return pose;
  let hurt=null;
  if(e.mode==="idle")hurt=(e.hit||e.stun)&&w.state;
  // An evade or a broken hunch is its own reaction to the blow that caused it.
  else if(e.mode==="recover")hurt=!(/^(evade|stagger)$/.test(pose[0])&&w.start<=a.start)&&w.state;
  else if(e.mode==="pounce")hurt=e.stun&&"hurt-air";
  else if(e.mode==="rush")hurt=w.state;
  else if(e.mode==="guard")hurt=w.rear&&"guard-rear";
  else if(e.mode==="hunch")hurt="hunch-hit";
  // Warnings are never covered. The one exception is a bullet that has just stopped the wind-up:
  // the core changes mode on the next tick, but the threat is already over.
  else if(e.mode==="wind")hurt=e.stun&&!e.interrupted&&k!=="heavy"&&k!=="scalie"&&w.state;
  // A bare-headed, dazed Conductor keeps that picture; a standing flinch would put his cap back.
  if(k==="conductor"&&pose[0]==="crash")hurt=null;
  if(!hurt){a.wound=null;return pose;}
  return show(hurt,w.start)||pose;
}

// A slow paint may cover several ticks. Observe intermediate poses so a skipped
// paint cannot erase a landing, pickup, dodge or the start of an enemy tell.
function observe(s){
  if(s.mode!=="play"&&s.mode!=="pause")sprays.delete(s.p);
  if(s.mode!=="play"&&s.mode!=="death")return;
  const list=sprays.get(s.p);
  while(list?.length&&s.elapsed-list[0].start>=SPRAY_LIFE)list.shift();
  // The death freeze runs on its own timer. Finish old marks there so none reappear after the switch.
  if(s.mode==="death"&&s.deathTimer<30)marks.delete(s.p);
  survivor(s);
  for(const e of s.enemies){
    const x=e.x-s.camera;
    if(x>-55&&x<W+55&&(e.alive||Number.isFinite(e.deathAt)))monster(s,e);
  }
}
// Croc's magazine: five brass ticks under his health. Spent rounds go dark and come back one by one through the reload.
function ammo(ctx,s){
  const r=s.roster?.[1],G=C.GUN;if(!r||r.dead||!G)return;
  const h=art().hud,x=h?h.names.croc[0]:60,y=h?h.pips_y+5:28;
  const full=r.reload?Math.floor(G.mag*(1-r.reload/(r.cig?G.reloadCig:G.reload))):r.mag;
  for(let j=0;j<G.mag;j++)rect(ctx,x+j*4,y,3,2,j<full?"28":"07");
}
// Small blue guard ticks below each survivor's health; Croc's sit to
// the right of his existing brass ammo ticks.
function guardMeter(ctx,s){
 const h=art().hud,names=["diego","croc","phil","clyde"];
 for(let i=0;i<4;i++){const r=s.roster[i],x=(h?h.names[names[i]][0]:[16,60,104,148][i])+(i===1?22:0),y=h?h.pips_y+5:28;
  for(let j=0;j<C.DEFENSE.capacity[i];j++)rect(ctx,x+j*4,y,3,2,!r.dead&&j<r.guardStamina?"2C":"07");
 }
}
function hud(ctx,s){if(window.OZScenery?.hud(ctx,s)){ammo(ctx,s);guardMeter(ctx,s);return;}rect(ctx,0,0,256,32,"0F");if(!drawFrame(ctx,art().frames?.["ui/title/0"],8,3))txt(ctx,"ORANGE ZONE",8,3,"16");txt(ctx,s.endless?"ROUND "+s.round:"STAGE 1",200,3);let xs=[16,60,104,148];for(let i=0;i<4;i++){let x=xs[i],r=s.roster[i];txt(ctx,ROSTER[i].name,x,12,r.dead?"07":"37");if(i===s.active&&!drawFrame(ctx,art().frames?.["ui/arrow/0"],x-7,11))txt(ctx,">",x-6,12,"27");for(let j=0;j<ROSTER[i].hp;j++){if(drawFrame(ctx,art().frames?.["ui/pip-"+(r.dead?"dead":j<r.hp?NAMES[i]:"empty")+"/0"],x+j*7,21))continue;border(ctx,x+j*7,21,6,6,"07");if(j<r.hp&&!r.dead)rect(ctx,x+j*7+1,22,4,4,PIPS[i]);else if(r.dead)txt(ctx,"X",x+j*7+1,21,"07");}}rect(ctx,190,10,1,20,"16");let boss=s.enemies?.find(e=>e.kind==="scalie");if(s.bossLocked&&boss?.alive){txt(ctx,"SCALIE",200,12,"27");border(ctx,200,21,48,6,"17");rect(ctx,201,22,Math.floor(46*Math.max(0,Math.min(1,(boss.hp+boss.armor)/(boss.max+boss.maxArmor)))),4,"06");}else txt(ctx,"RAISINS "+(s.stashes?C.count(s):0)+"/3",199,19,"37");rect(ctx,0,31,256,1,"16");ammo(ctx,s);guardMeter(ctx,s);}
function portrait(ctx,i,x,y,barkMode=false){if(!drawFrame(ctx,art().frames?.[(barkMode?"bark":"portrait")+"/"+NAMES[i]+"/0"],x,y)){rect(ctx,x,y,32,32,"0F");border(ctx,x,y,32,32,PIPS[i]);sprite(ctx,NAMES[i],"idle",x+16,y+30,1,0);}}
function menu(ctx,s,pause=false){rect(ctx,0,0,256,224,"0F");center(ctx,pause?(s.forced?"CHOOSE A SURVIVOR":"SWITCH TO:"):"CHOOSE YOUR SURVIVOR",19,"16",2);let roles=["FIELD MEDIC","VETERAN","DIPLOMAT","FARMER"];for(let i=0;i<4;i++){let x=7+i*62, r=s.roster[i];if(i===s.cursor)border(ctx,x,42,56,92,"27");portrait(ctx,i,x+12,52);let name=ROSTER[i].name;txt(ctx,name,x+Math.floor((56-name.length*4)/2),95,r.dead?"07":"37");txt(ctx,roles[i],x+Math.floor((56-roles[i].length*4)/2),106,"17");for(let j=0;j<ROSTER[i].hp;j++){border(ctx,x+8+j*8,117,6,6,"07");if(j<r.hp)rect(ctx,x+9+j*8,118,4,4,PIPS[i]);}if(r.dead){line(ctx,x+10,53,x+44,85,"06");line(ctx,x+44,53,x+10,85,"06");}}center(ctx,pause?"LEFT / RIGHT   ENTER TO RESUME":"LEFT / RIGHT   ENTER TO DEPLOY",157,"37");center(ctx,["TRIAGE / MACHETE","RIFLE / AIR KICK","PIPE / HARDY","PUNCH / BRACE"][s.cursor],142,"27");center(ctx,"X JUMP  Z ATTACK  UP+Z SPECIAL",191,"17");}
function bark(ctx,s){let b=s.bark;if(!b)return;rect(ctx,0,188,256,36,"0F");rect(ctx,0,188,256,1,"16");drawFrame(ctx,art().frames?.["ui/bark-box/0"],0,188);portrait(ctx,b.who,4,190,true);let text=b.text.slice(0,Math.floor(b.age/2));let lines=[];while(text.length){let at=text.length<=26?text.length:text.lastIndexOf(" ",26);if(at<=0)at=26;lines.push(text.slice(0,at));text=text.slice(at).trimStart();}lines.slice(0,2).forEach((l,i)=>{if(art().text)art().text(ctx,l,44,198+i*12,null,"screen");else txt(ctx,l,44,195+i*14,"37",1,8);});}
function screenBackground(ctx,mode){const spec=art().screens?.[mode];const im=spec&&img(spec.bg);if(!im)return false;ctx.drawImage(im,0,0,256,224);return spec;}
function drawScreenLines(ctx,s,spec){for(const l of spec.lines||[]){let t=l.t.replaceAll("{day}",String(s.day||12));if(s.endless){if(s.mode==="mission"&&t==="STAGE 1")t="ROUND "+s.round;if(s.mode==="victory"){if(t==="STAGE CLEAR!")t="ROUND "+s.round+" CLEAR!";if(t==="SCALIE DEFEATED")t="NEXT: ROUND "+Math.min(9999,s.round+1);if(t==="PRESS START")t=s.endRaidConfirm?"START TO END RUN":"START TO CONTINUE";}if(s.mode==="gameover"&&t==="THE HORDE WON")t="ROUNDS CLEARED "+(s.round-1);}if(art().text&&art().textWidth){const w=art().textWidth(t,l.font);art().text(ctx,t,Math.floor((W-w)/2),l.y,art().ink?.[l.ink]||art().ink?.text,l.font);}else center(ctx,t,l.y);}}
function draw(ctx,s){ctx.imageSmoothingEnabled=false;rect(ctx,0,0,256,224,"0F");if(window.OZFreight?.screen(ctx,s))return;if(window.OZScenery?.screen(ctx,s))return;switch(s.mode){case "title":{const spec=screenBackground(ctx,"title");if(spec){drawScreenLines(ctx,s,spec);rect(ctx,45,185,166,23,"0F");center(ctx,s.endless?"ENDLESS RAID":"NORMAL RAID",188,"16");center(ctx,"LEFT / RIGHT TO CHANGE",200,"37");break;}backdrop(ctx,0);rect(ctx,0,0,256,106,"0F");center(ctx,"ORANGE",29,"06",4);center(ctx,"ORANGE",26,"16",4);center(ctx,"ZONE",55,"06",4);center(ctx,"ZONE",52,"16",4);center(ctx,"FARMYARD RAID",101,"37",1);rect(ctx,0,182,256,42,"0F");center(ctx,s.endless?"ENDLESS RAID":"NORMAL RAID",184,"16");center(ctx,"LEFT / RIGHT TO CHANGE",196,"37");center(ctx,"PRESS START",212,"27");break;}
case "mission":{const spec=screenBackground(ctx,"mission");if(spec){drawScreenLines(ctx,s,spec);center(ctx,"PRESS START",205,"27");break;}border(ctx,12,12,232,200,"17");center(ctx,s.endless?"ROUND "+s.round:"STAGE 1",28,"27",2);center(ctx,"FARMYARD RAID",53,"37",2);center(ctx,"COLLECT 3 RAISIN STASHES",105);center(ctx,"DEFEAT THE SCALIE",119);center(ctx,"REACH THE EXIT",145,"17");center(ctx,"PRESS START",201,"27");break;}
case "select":menu(ctx,s);break;case "pause":menu(ctx,s,true);break;
case "gameover":center(ctx,"GAME OVER",48,"16",3);center(ctx,s.endless?"ROUNDS CLEARED "+(s.round-1):"THE HORDE WON",103);center(ctx,"PRESS START TO RETRY",182);break;
case "victory":center(ctx,s.endless?"ROUND "+s.round+" CLEAR!":"STAGE CLEAR!",32,"27",2);center(ctx,"RAISINS 3/3",65,"37",2);center(ctx,s.endless?"NEXT: ROUND "+Math.min(9999,s.round+1):"SCALIE DEFEATED",100);if(s.endless)center(ctx,s.endRaidConfirm?"END RUN? UP TO CANCEL":"DOWN TO END RUN",112,"17");for(let i=0;i<4;i++)if(!s.roster[i].dead)portrait(ctx,i,22+i*60,138);center(ctx,s.endless?(s.endRaidConfirm?"START TO END RUN":"START TO CONTINUE"):"PRESS START",202,"17");break;
default:world(ctx,s);hud(ctx,s);if(s.noticeT&&s.notice&&!s.bark){let n=s.notice;rect(ctx,0,208,256,16,"0F");center(ctx,n,213,"37");}bark(ctx,s);if(s.mode==="death"){rect(ctx,0,77,256,18,"0F");center(ctx,ROSTER[s.active].name+" IS DOWN.",82,"27",2);}}}
// pose() reports the survivor picture chosen for the current tick. Read-only, for QA: it draws nothing and changes no game object.
window.OrangeRender={draw,ready,observe,showArtError,sprite,pose:s=>survivor(s).slice()};
})();
