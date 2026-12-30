/* Dead Freight presentation: an abandoned freight depot at dusk, drawn on the native grid.
   Reads game state only. Every static screen is painted once into its own 256x192 canvas. */
(function(){
"use strict";
const F=window.OrangeCore&&window.OrangeCore.stage2;if(!F)return;
const W=256,HUD=32,G=F.GROUND,LEVEL=F.LEVEL,A=()=>window.OZ_ART||{};
// Palette entries only: midnight and steel, rust, faded cream, muted teal, a little blood red.
const K={k:"#000000",s:"#797979",l:"#a2a2a2",w:"#ebebeb",br:"#794100",ru:"#a23000",or:"#e35100",tn:"#c37100",bl:"#305182",lb:"#4192c3",tl:"#306141",tg:"#49a269",cr:"#ffdba2",ye:"#ebd320",bd:"#b21030"};
const box=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const dots=(c,x,y,w,h,col,phase=0)=>{c.fillStyle=col;for(let j=0;j<h;j++)for(let i=(j+phase)&1;i<w;i+=2)c.fillRect(x+i,y+j,1,1);};
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const canvas=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c;};
const line=(c,x1,y1,x2,y2,col)=>{x1|=0;y1|=0;x2|=0;y2|=0;const dx=Math.abs(x2-x1),dy=-Math.abs(y2-y1),sx=x1<x2?1:-1,sy=y1<y2?1:-1;let e=dx+dy;c.fillStyle=col;for(;;){c.fillRect(x1,y1,1,1);if(x1===x2&&y1===y2)break;const n=2*e;if(n>=dy){e+=dy;x1+=sx;}if(n<=dx){e+=dx;y1+=sy;}}};
const text=(c,t,x,y,col,font="hud")=>{if(A().text)A().text(c,t,Math.round(x),Math.round(y),col,font);};
const textW=(t,font="hud")=>A().textWidth?A().textWidth(t,font):t.length*6;
const centre=(c,t,y,col,font)=>text(c,t,(W-textW(t,font))/2,y,col,font);
const actOf=n=>n<7?1:n<14?2:3;

// ---------------------------------------------------------------- far: dusk, locomotives, signal towers
let far=null;
const FARW=Math.ceil((LEVEL-W)/4)+W;
function loco(c,x,base,dir,body=K.k){
 const q=(a,y,w,h,col=body)=>box(c,dir>0?x+a:x+58-a-w,base-y,w,h,col);
 q(0,6,58,3);q(2,18,34,12);q(36,26,18,20);q(34,28,22,3);q(7,26,6,8);q(5,28,10,2);q(19,22,7,4);q(28,23,5,5);
 q(0,4,4,4);q(54,12,4,6);
 for(const a of [4,13,22,31,42,49])q(a,3,6,3);
 q(40,22,4,5,K.br);q(47,22,4,5,K.br);q(2,16,2,2,K.tn);
}
function tower(c,x,base,h){
 box(c,x,base-h,1,h,K.k);box(c,x+9,base-h,1,h,K.k);
 for(let y=base-h;y<base-8;y+=10){line(c,x,y,x+9,y+10,K.k);line(c,x+9,y,x,y+10,K.k);box(c,x,y,10,1,K.k);}
 box(c,x-4,base-h-7,18,7,K.k);box(c,x-2,base-h-10,14,3,K.k);box(c,x+1,base-h-5,3,3,K.br);box(c,x+6,base-h-5,3,3,K.bd);
 box(c,x+4,base-h-18,1,8,K.k);
}
function water(c,x,base){
 for(const d of [2,10,18])box(c,x+d,base-38,1,38,K.k);line(c,x+2,base-30,x+18,base-12,K.k);
 box(c,x,base-58,22,20,K.k);box(c,x+2,base-61,18,3,K.k);box(c,x+7,base-64,8,3,K.k);box(c,x,base-50,22,1,K.br);
}
function paintFar(){
 far=canvas(FARW,192);const c=far.getContext("2d"),R=rng(77);
 box(c,0,0,FARW,192,K.k);
 for(let i=0;i<70;i++)box(c,R()*FARW,4+R()*26,1,1,i%5?K.s:K.l);
 // Hard bands with one dithered seam each: night above, the last of the sun behind the yard.
 dots(c,0,32,FARW,4,K.bl);box(c,0,36,FARW,34,K.bl);dots(c,0,70,FARW,4,K.br);box(c,0,72,FARW,8,K.br);dots(c,0,72,FARW,2,K.bl,1);
 box(c,0,80,FARW,3,K.ru);dots(c,0,83,FARW,2,K.ru);
 for(let i=0;i<22;i++){const x=R()*FARW,w=14+R()*40,y=44+R()*22;box(c,x,y,w,1,K.k);box(c,x+6,y+1,w*.5,1,K.k);}
 // Far depot roofs, stacks and wagons.
 for(let x=0;x<FARW;){const w=26+R()*48,h=4+R()*16;box(c,x,86-h,w,h+10,K.k);if(R()<.3)box(c,x+w*.6,62,5,30,K.k);
  if(R()<.5)for(let i=0;i<3;i++)if(R()<.45)box(c,x+4+i*8,89-h,2,2,K.br);x+=w+2;}
 box(c,0,88,FARW,104,K.k);
 for(const [x,h] of [[96,58],[420,66],[705,54],[1010,62],[1180,50]])tower(c,x,90,h);
 loco(c,190,92,1);loco(c,540,92,-1);loco(c,890,92,1);water(c,330,92);water(c,790,92);
 box(c,0,92,FARW,1,K.br);
}

// ---------------------------------------------------------------- dim scenery behind the action
function fence(c,a,b){
 for(let x=a;x<b;x+=4){const y=G-30+((x*7)%11<3?3:0);line(c,x,y+4,x+8,y+12,K.bl);line(c,x+8,y+4,x,y+12,K.bl);line(c,x,y+14,x+8,y+22,K.bl);line(c,x+8,y+14,x,y+22,K.bl);}
 for(let x=a;x<=b;x+=32){box(c,x,G-32,2,32,K.bl);box(c,x-1,G-34,4,2,K.bl);}
 box(c,a,G-27,b-a,1,K.bl);
}
function crateDim(c,x,y,w,h){box(c,x,y-h,w,h,K.br);box(c,x+1,y-h+1,w-2,h-2,K.k);line(c,x+1,y-h+1,x+w-2,y-2,K.br);box(c,x,y-h,w,1,K.br);}
function barrels(c,x){for(const [d,h] of [[0,13],[10,13],[5,25]]){box(c,x+d,G-h,9,12,K.tl);box(c,x+d,G-h+3,9,1,K.k);box(c,x+d,G-h+8,9,1,K.k);box(c,x+d+1,G-h,7,1,K.tg);}}
function wagonBack(c,x,w,body){
 box(c,x,G-44,w,34,body);box(c,x,G-46,w,2,K.s);for(let i=4;i<w-2;i+=7)box(c,x+i,G-43,1,32,K.k);
 box(c,x+w/2-14,G-42,28,30,K.k);box(c,x+w/2-14,G-42,2,30,K.s);box(c,x+w/2+12,G-42,2,30,K.s);
 box(c,x-4,G-10,w+8,3,K.k);for(const d of [8,22,w-30,w-16]){box(c,x+d,G-9,9,9,K.bl);box(c,x+d+3,G-6,3,3,K.k);}
}
function sign(c,x,y,label,tilt){
 const w=textW(label)+8;box(c,x+3,y+11,2,G-y-11,K.br);box(c,x+w-6,y+11,2,G-y-11,K.br);
 for(let i=0;i<w;i++)box(c,x+i,y+(tilt?i*tilt/w:0),1,11,K.cr);
 text(c,label,x+4,y+2,K.br);box(c,x+w-9,y,5,4,K.k);box(c,x+w-6,y+4,2,2,K.k);
}
function lampPost(c,x){box(c,x,G-62,2,62,K.bl);box(c,x,G-64,11,2,K.bl);box(c,x+8,G-62,6,4,K.br);box(c,x+9,G-58,4,1,K.cr);}
function siding(c,n){
 // Act I: open yard. Fence, parked wagons, scattered cargo and broken signs.
 if(n===1){fence(c,0,120);sign(c,128,G-52,"DEPOT 9",4);lampPost(c,214);barrels(c,230);}
 if(n===2){wagonBack(c,24,96,K.ru);fence(c,200,256);crateDim(c,126,G,18,16);crateDim(c,224,G,22,20);}
 if(n===3){
  // The loading dock warehouse with its doors.
  box(c,108,G-84,148,84,K.k);for(let y=G-82;y<G;y+=6)box(c,108,y,148,1,K.br);box(c,104,G-88,156,4,K.s);box(c,104,G-84,156,1,K.br);
  for(const x of [128,188]){box(c,x,G-44,34,44,K.bl);for(let y=G-42;y<G;y+=5)box(c,x+1,y,32,1,K.k);box(c,x-2,G-46,38,2,K.s);}
  text(c,"BAY 3",168,G-72,K.cr);
 }
 if(n===4){fence(c,0,256);lampPost(c,40);
  box(c,60,30,3,G-30,K.bl);box(c,238,30,3,G-30,K.bl);box(c,56,28,190,4,K.s);for(let x=60;x<240;x+=14)line(c,x,32,x+10,44,K.bl);box(c,60,44,182,2,K.bl);}
 if(n===5){fence(c,0,256);wagonBack(c,150,90,K.tl);sign(c,18,G-48,"NO ENTRY",-3);}
 if(n===6){wagonBack(c,6,104,K.br);lampPost(c,112);barrels(c,232);text(c,"SIDING 4",20,G-58,K.cr);}
}
function shed(c,n){
 // Act II: corrugated back wall, high broken windows on the dusk, trusses overhead.
 box(c,0,0,W,G,K.k);
 for(let x=0;x<W;x+=8){box(c,x,26,2,G-26,K.bl);box(c,x+2,26,1,G-26,K.k);}
 box(c,0,26,W,2,K.s);box(c,0,G-22,W,2,K.br);box(c,0,G-20,W,20,K.k);dots(c,0,G-20,W,3,K.bl);
 const R=rng(400+n);
 for(const x of [24,104,184]){
  box(c,x-2,42,48,30,K.s);box(c,x,44,44,26,K.br);box(c,x,44,44,9,K.bl);box(c,x,62,44,8,K.ru);dots(c,x,53,44,3,K.bl);
  for(let i=1;i<4;i++)box(c,x+i*11,44,1,26,K.k);box(c,x,57,44,1,K.k);
  // Broken panes.
  for(let i=0;i<3;i++){const px=x+1+Math.floor(R()*4)*11,py=R()<.5?45:58;box(c,px,py,9,7,K.k);box(c,px+2,py+1,3,2,K.br);}
 }
 // Roof trusses.
 box(c,0,0,W,4,K.k);box(c,0,4,W,3,K.s);box(c,0,22,W,3,K.s);
 for(let x=-16;x<W;x+=32){line(c,x,22,x+16,7,K.s);line(c,x+16,7,x+32,22,K.s);box(c,x+16,7,1,15,K.bl);}
 for(const x of [70,198]){box(c,x,25,1,13,K.s);box(c,x-4,38,9,4,K.tl);box(c,x-2,42,5,2,K.cr);}
 // Stored parcels on the far racks, dim.
 for(let i=0;i<7;i++){const x=Math.floor(R()*230),w=10+Math.floor(R()*14);crateDim(c,x,G-22,w,8+Math.floor(R()*8));}
 if(n===7){box(c,0,26,14,G-26,K.k);box(c,14,26,3,G-26,K.s);text(c,"SORTING SHED",40,82,K.cr);}
 if(n===9){text(c,"KEEP CLEAR",156,80,K.tg);}
 if(n===12){text(c,"DANGER",30,80,K.ru);text(c,"OPEN FLOOR",30,90,K.cr);}
 if(n===13){box(c,240,26,3,G-26,K.s);box(c,243,26,13,G-26,K.k);}
}
function lastYard(c,n){
 // Act III: night on the line. Open boxcars, then the roundhouse and the turntable.
 if(n===14){wagonBack(c,4,110,K.ru);fence(c,200,256);}
 if(n===15){
  // Inside a gutted car: plank walls and a torn roof.
  box(c,8,48,240,G-48,K.br);for(let x=14;x<248;x+=12)box(c,x,48,1,G-48,K.k);for(let y=70;y<G;y+=26)box(c,8,y,240,1,K.k);
  box(c,4,42,248,6,K.ru);box(c,4,48,248,1,K.s);for(const x of [8,244])box(c,x,48,4,G-48,K.ru);
  box(c,92,66,64,G-66,K.k);box(c,90,66,2,G-66,K.s);box(c,156,66,2,G-66,K.s);
  box(c,150,42,30,6,K.k);box(c,156,48,16,4,K.k);text(c,"SR 0417",28,58,K.cr);
 }
 if(n===16){wagonBack(c,140,100,K.tl);fence(c,0,120);sign(c,30,G-50,"END OF LINE",3);}
 if(n===17){
  // Roundhouse arches around the pit.
  box(c,0,38,W,G-38,K.k);box(c,0,36,W,4,K.br);box(c,0,40,W,2,K.s);
  for(let i=0;i<4;i++){const x=6+i*64;
   box(c,x,66,52,G-66,K.br);box(c,x+4,58,44,8,K.br);box(c,x+10,52,32,6,K.br);for(let y=70;y<G;y+=8){box(c,x,y,4,1,K.k);box(c,x+48,y+4,4,1,K.k);}
   box(c,x+4,70,44,G-70,K.k);box(c,x+8,62,36,8,K.k);box(c,x+14,56,24,6,K.k);
   box(c,x+24,56,1,14,K.bl);if(i===1||i===2){box(c,x+14,G-30,24,20,K.k);box(c,x+17,G-24,4,4,K.br);box(c,x+31,G-24,4,4,K.br);box(c,x+12,G-32,28,2,K.br);}
  }
  for(let x=8;x<W;x+=16){box(c,x,44,8,3,K.br);}
  text(c,"ROUNDHOUSE",98,44,K.cr);
  // The turntable rim.
  box(c,0,G-12,W,2,K.s);for(let x=4;x<W;x+=12)box(c,x,G-10,2,10,K.bl);
 }
}

// ---------------------------------------------------------------- ground and collision geometry
const pitAt=x=>F.PITS.some(([a,b])=>x>=a&&x<b);
function ground(c,n){
 const x0=(n-1)*W,act=actOf(n),R=rng(900+n);
 for(let i=0;i<W;i++){
  const wx=x0+i;if(pitAt(wx))continue;
  if(act===2){ // cracked concrete
   box(c,i,G,1,1,K.l);box(c,i,G+1,1,5,K.s);box(c,i,G+6,1,1,K.k);box(c,i,G+7,1,33,K.k);
  }else{ // ballast, sleepers and rail
   box(c,i,G,1,1,K.l);box(c,i,G+1,1,2,K.s);box(c,i,G+3,1,1,K.k);box(c,i,G+4,1,4,wx%12<8?K.br:K.k);box(c,i,G+8,1,32,K.k);
  }
 }
 if(act===2){
  for(let i=0;i<9;i++){const x=Math.floor(R()*246),y=G+1;if(pitAt(x0+x)||pitAt(x0+x+8))continue;line(c,x,y,x+3+R()*5,y+4,K.k);}
  for(let x=6;x<W;x+=40)if(!pitAt(x0+x)&&!pitAt(x0+x+16)){box(c,x,G+9,16,1,K.s);box(c,x,G+12,16,1,K.br);}
  for(let i=0;i<150;i++){const x=Math.floor(R()*W),y=G+8+Math.floor(R()*30);if(!pitAt(x0+x))box(c,x,y,2,1,i%4?K.bl:K.s);}
 }else{
  for(let i=0;i<190;i++){const x=Math.floor(R()*W),y=G+9+Math.floor(R()*30);if(!pitAt(x0+x))box(c,x,y,1+(i%3===0),1,i%3?K.br:K.s);}
  if(n===1)for(let x=8;x<110;x+=24)box(c,x,G+14,12,2,K.tn);
  if(n===17){box(c,0,G+4,W,10,K.bl);for(let x=6;x<W;x+=12)box(c,x,G+8,2,2,K.l);box(c,0,G+14,W,2,K.s);}
 }
 // Lips of every trench: broken ends you can see coming.
 for(const [a,b] of F.PITS){
  for(const [x,d] of [[a-x0-1,-1],[b-x0,1]]){
   if(x<-4||x>W+4)continue;
   box(c,x,G,1,12,K.l);box(c,x+d,G+1,1,7,K.ru);box(c,x+2*d,G+3,1,3,K.br);
  }
  if(a-x0<W&&b-x0>0){box(c,a-x0,G+18,b-a,22,K.k);for(let i=3;i<b-a;i+=7)box(c,a-x0+i,G+36+(i%2),2,4,K.ru);}
 }
}
const STYLE={1:[],2:["crates","crates"],3:["dock"],4:["gantry"],5:["flatbed"],6:["box","walk"],8:["rack","rack"],9:["rack","walk","walk"],10:["walk"],11:["rack","walk"],12:["walk","walk"],13:["rack","walk"],14:["crates","roof"],15:["box","walk"],16:["box"],17:["plate","plate"]};
function platform(c,x,y,w,kind){
 const legs=(col)=>{for(let i=3;i<w-1;i+=Math.max(16,w-8)){box(c,x+i,y+4,2,G-y-4,col);}};
 if(kind==="crates"){
  for(let i=0;i<w;i+=22){const cw=Math.min(22,w-i);for(let row=y;row<G;row+=12){const h=Math.min(12,G-row);box(c,x+i,row,cw,h,K.br);box(c,x+i+1,row+1,cw-2,h-2,K.tn);box(c,x+i+2,row+2,cw-4,h-4,K.br);line(c,x+i+2,row+2,x+i+cw-3,row+h-3,K.tn);}}
  box(c,x,y,w,1,K.cr);
 }else if(kind==="box"){
  // Freight container: ribbed steel, a stencil, corner castings.
  const col=x%512<256?K.ru:K.tl;box(c,x,y,w,G-y,col);for(let i=5;i<w-3;i+=6){box(c,x+i,y+3,2,G-y-6,K.br);}
  box(c,x,y+1,w,2,K.k);box(c,x,G-3,w,3,K.k);for(const d of [0,w-3]){box(c,x+d,y,3,4,K.s);box(c,x+d,G-4,3,4,K.s);}box(c,x,y,w,1,K.cr);
 }else if(kind==="dock"){
  box(c,x,y,w,G-y,K.s);box(c,x,y+4,w,1,K.k);for(let i=0;i<w;i+=10){box(c,x+i,y+5,5,4,K.tn);}for(let i=6;i<w;i+=20)box(c,x+i,y+12,6,G-y-12,K.k);box(c,x,y,w,2,K.l);box(c,x,y,w,1,K.cr);
 }else if(kind==="flatbed"){
  box(c,x,y,w,4,K.ru);box(c,x,y+4,w,3,K.br);for(let i=4;i<w-10;i+=14){box(c,x+i,y+7,11,11,K.k);box(c,x+i+2,y+9,7,7,K.s);box(c,x+i+4,y+11,3,3,K.k);}
  box(c,x+2,y+18,w-4,G-y-18,K.k);box(c,x,y,w,1,K.cr);
 }else if(kind==="roof"){
  box(c,x,y,w,4,K.s);box(c,x+2,y+4,w-4,G-y-10,K.ru);for(let i=6;i<w-3;i+=6)box(c,x+i,y+5,1,G-y-12,K.br);
  box(c,x+w/2-5,y+6,10,G-y-14,K.k);for(const d of [3,w-13]){box(c,x+d,G-8,10,8,K.bl);box(c,x+d+3,G-5,4,3,K.k);}box(c,x,y,w,1,K.cr);
 }else if(kind==="plate"){
  box(c,x,y,w,4,K.s);for(let i=4;i<w;i+=8)box(c,x+i,y+2,1,1,K.cr);box(c,x,y+4,w,2,K.bl);for(const d of [2,w-6]){box(c,x+d,y+6,4,G-y-6,K.s);}box(c,x,y,w,1,K.cr);
 }else{ // catwalk or racking: bright deck, open steel below
  legs(K.s);box(c,x,y,w,2,K.l);box(c,x,y+2,w,1,K.s);box(c,x,y+5,w,1,K.s);for(let i=0;i<w;i+=6){box(c,x+i,y+2,1,3,K.s);}
  if(kind==="rack")for(let i=3;i<w-10;i+=18){line(c,x+i,y+6,x+i+9,Math.min(G-2,y+22),K.bl);line(c,x+i+9,y+6,x+i,Math.min(G-2,y+22),K.bl);}
  box(c,x,y,w,1,K.cr);
 }
}
function ladder(c,x,top,bottom){box(c,x-5,top,2,bottom-top,K.l);box(c,x+4,top,2,bottom-top,K.l);for(let y=top+4;y<bottom;y+=6)box(c,x-4,y,9,1,K.cr);}
const screens=new Map();
function paint(n){
 let cv=screens.get(n);if(cv)return cv;
 cv=canvas(W,192);const c=cv.getContext("2d"),x0=(n-1)*W,act=actOf(n);
 if(act===1)siding(c,n);else if(act===2)shed(c,n);else lastYard(c,n);
 ground(c,n);
 const styles=STYLE[n]||[];F.PLATFORMS.filter(p=>p[0]===n).forEach(([,a,b,y],i)=>platform(c,a,y,b-a,styles[i]||"walk"));
 for(const l of F.LADDERS)if(l.x>=x0&&l.x<x0+W)ladder(c,l.x-x0,l.top,l.bottom);
 // Belt housings, press frames and vent grates are bolted down.
 for(const b of F.BELTS)if(b.a<x0+W&&b.b>x0){box(c,b.a-x0,b.y,b.b-b.a,5,K.k);for(const x of [b.a-x0,b.b-x0-5]){box(c,x,b.y+1,5,4,K.s);box(c,x+2,b.y+2,1,2,K.k);}if(b.y<G){for(let x=b.a-x0+8;x<b.b-x0-6;x+=20)box(c,x,b.y+5,2,G-b.y-5,K.bl);}}
 for(const q of F.PRESSES)if(q.x>=x0&&q.x<x0+W){const x=q.x-x0;box(c,x-20,28,3,G-28,K.s);box(c,x+17,28,3,G-28,K.s);box(c,x-22,26,44,8,K.br);for(let i=-18;i<18;i+=8)box(c,x+i,28,4,4,K.ye);box(c,x-17,G,34,2,K.tn);}
 for(const v of F.VENTS)if(v.x>=x0&&v.x<x0+W){const x=v.x-x0;box(c,x-9,G-1,19,3,K.k);for(let i=-7;i<=7;i+=4)box(c,x+i,G-1,2,2,K.l);}
 screens.set(n,cv);return cv;
}

// ---------------------------------------------------------------- moving parts, behind the actors
const boss=s=>s.enemies.find(e=>e.kind==="conductor");
function level(ctx,s){
 if(!far)paintFar();
 const cam=Math.floor(s.camera||0);
 ctx.drawImage(far,Math.floor(cam/4),0,W,192,0,HUD,W,192);
 for(let n=Math.floor(cam/W)+1;n<=Math.min(F.PLATFORMS.at(-1)[0],Math.floor((cam+W-1)/W)+1);n++)ctx.drawImage(paint(n),(n-1)*W-cam,HUD);
 return true;
}
function steam(ctx,x,base,h,t){
 for(let y=0;y<h;y+=4){const sway=Math.round(Math.sin((t+y*3)/7)*2),w=5+Math.min(8,y/4);
  box(ctx,x-w/2+sway,base-y-4,w,3,y%8?K.l:K.w);dots(ctx,Math.round(x-w/2-2+sway),Math.round(base-y-3),3,2,K.s);dots(ctx,Math.round(x+w/2+sway-1),Math.round(base-y-3),3,2,K.s);}
}
function handcar(ctx,x,y,t){
 const q=(a,b,w,h,col)=>box(ctx,x+a,y+b,w,h,col);
 q(-14,-9,28,4,K.ru);q(-14,-10,28,1,K.cr);q(-1,-18,2,9,K.s);const up=(t>>3)&1;line(ctx,x-9,y-(up?21:15),x+9,y-(up?15:21),K.l);
 for(const d of [-12,5]){q(d,-5,8,5,K.s);q(d+2,-6,4,7,K.s);q(d+3,-3,2,2,K.k);if(t&4)q(d+1,-3,2,1,K.w);else q(d+5,-3,2,1,K.w);}
 q(8,-16,6,7,K.tn);q(9,-15,4,1,K.br);
}
function scene(ctx,s){
 const f=s.farm,cam=Math.floor(s.camera||0),t=s.frame,box_=(x,y,w,h,col)=>box(ctx,x,y,w,h,col),on=x=>x>cam-48&&x<cam+W+48;
 // Conveyors: chevrons that walk the way the belt pushes.
 for(const b of F.BELTS){if(b.b<cam||b.a>cam+W)continue;const d=Math.sign(b.v),off=((Math.floor(t*Math.abs(b.v))*d)%12+12)%12;
  box_(b.a-cam,b.y+HUD,b.b-b.a,2,K.s);for(let x=b.a+off;x<b.b-4;x+=12){const sx=x-cam;box_(sx,b.y+HUD,3,1,K.ye);box_(sx+(d>0?1:-1),b.y+HUD+1,3,1,K.tn);}}
 // The pallet lift and its chains.
 for(const m of f.movers){if(!on(m.a))continue;const x=m.a-cam,w=m.b-m.a,y=Math.round(m.y)+HUD;
  for(const d of [2,w-3])for(let cy=HUD+32;cy<y-1;cy+=4)box_(x+d,cy,1,2,K.l);
  box_(x,y,w,2,K.cr);box_(x,y+2,w,3,K.br);for(let i=2;i<w;i+=8)box_(x+i,y+2,3,3,K.tn);}
 // Parcel presses: the lamp comes on and the plate shudders before it drops.
 for(const q of F.PRESSES){if(!on(q.x))continue;const v=F.press(t,q.off),warn=v.phase==="tell",x=q.x-cam+(warn&&(t>>1)&1?1:0),y=Math.round(v.y)+HUD;
  box_(x-3,HUD+34,6,y-HUD-44,K.s);box_(x-1,HUD+34,1,y-HUD-44,K.l);box_(x-15,y-10,30,10,K.s);box_(x-15,y-10,30,2,K.l);for(let i=-13;i<13;i+=7)box_(x+i,y-4,4,3,K.ye);box_(x-15,y,30,1,K.k);
  box_(q.x-cam-3,HUD+34,6,5,K.k);box_(q.x-cam-2,HUD+35,4,3,warn||v.phase==="fall"?K.or:K.br);
  if(warn){for(let i=-12;i<=12;i+=12){box_(q.x-cam+i-1,G+HUD-5,3,1,K.or);box_(q.x-cam+i,G+HUD-4,1,2,K.or);}}}
 // Steam: two wisps low down, then the column.
 for(const q of F.VENTS.concat(f.props.filter(b=>b.kind==="vent"))){if(!on(q.x))continue;const v=F.vent(t,q),x=q.x-cam,base=G+HUD;
  if(q.once){box_(x-8,base-1,17,2,K.s);for(let i=-6;i<=6;i+=4)box_(x+i,base-1,2,1,K.k);}
  if(v.phase==="tell"){const k=v.t%12;box_(x-5,base-3-(k>>1),2,2,K.l);box_(x+3,base-3-((k+6)%12>>1),2,2,K.w);if(v.t>24){box_(x-1,base-9-(k>>2),3,2,K.l);box_(x-9,base-2,19,1,K.or);}}
  if(v.phase==="on")steam(ctx,x,base,Math.min(40,8+v.t*8),t);}
 // Handcars: parked with a lamp; a warning at the rear edge; then they come through.
 for(const b of f.props)if(b.kind==="handcar"){
  if(b.state==="set"&&on(b.x-60)){box_(b.x-cam-74,G+HUD-14,3,14,K.br);box_(b.x-cam-77,G+HUD-19,9,6,K.k);box_(b.x-cam-75,G+HUD-18,5,4,K.br);}
  if(b.state==="warn"){const y=G+HUD-30,k=(t>>2)&1;box_(1,y,14,15,K.k);box_(3,y+2,10,11,K.tn);text(ctx,"!",6,y+4,K.k);
   for(let i=0;i<4;i++)box_(18+i*9+k*3,G+HUD-2-(i+k)%2,4,1,K.cr);}
  if(b.state==="roll"){const x=Math.round(b.car-cam);if(x>-20&&x<W+20){handcar(ctx,x,G+HUD,t);for(let i=1;i<4;i++)box_(x-16-i*7,G+HUD-3-i%2*3,4,1,K.l);}}
 }
 // Supply lockers.
 for(const b of f.props)if(b.kind==="cache"&&!b.broken&&on(b.x)){const x=b.x-cam,y=b.y+HUD;
  box_(x-8,y-18,16,18,K.tl);box_(x-8,y-18,16,1,K.tg);box_(x,y-17,1,17,K.k);box_(x-6,y-14,4,1,K.k);box_(x+3,y-14,4,1,K.k);box_(x-2,y-9,1,3,K.cr);box_(x+1,y-9,1,3,K.cr);
  if(s.active===2||t%150<26){box_(x+6,y-24,1,7,K.cr);box_(x+4,y-21,5,1,K.cr);}}
 // Crate shadows mark where the load will land.
 for(const q of s.shots)if(q.kind==="crate"){const x=Math.round(q.aim-cam),w=Math.max(5,Math.min(13,13-(G-q.y)/8));box_(x-w,G+HUD-1,2*w,2,K.ru);dots(ctx,Math.round(x-w),G+HUD+1,Math.round(2*w),2,K.ru);box_(x-13,G+HUD-4,2,3,K.or);box_(x+11,G+HUD-4,2,3,K.or);}
 // Charge lane: dashes ahead of the Conductor while he lines it up.
 const b=boss(s);
 if(b&&b.alive&&b.mode==="wind"&&b.attackKind==="rail-charge"){const x=b.x-cam;for(let d=20;d<230;d+=14){const a=x+b.face*d;if(a<0||a>W-4)break;box_(a,G+HUD-4,5,1,K.tn);box_(a+(b.face>0?3:0),G+HUD-5,2,3,K.or);}}
 // The signal over the turntable: red while he is on duty, teal once the line is clear. The arm drops with it.
 if(on(LEVEL-60)){const x=LEVEL-66-cam,done=b&&!b.alive,y=HUD+44;
  box_(x,y,3,G-44,K.s);box_(x-2,y-6,7,6,K.k);box_(x,y-4,3,3,done?K.tg:K.bd);
  if(done){line(ctx,x,y+6,x-16,y+22,K.cr);line(ctx,x,y+7,x-16,y+23,K.cr);box_(x-19,y+20,5,6,K.tg);}else{box_(x-22,y+5,22,4,K.cr);box_(x-22,y+5,5,4,K.ru);}
  // The last engine out, at the end of the line.
  const ex=LEVEL-44-cam,open=done&&F.count(s)===3,q=(a,yy,w,h,col)=>box_(ex+a,G+HUD-yy,w,h,col);
  q(0,56,44,50,K.tl);q(2,60,40,4,K.s);q(0,46,44,2,K.k);q(6,42,12,14,K.k);q(8,40,8,10,open?K.cr:K.br);
  q(24,40,18,32,K.k);if(open){q(26,38,14,30,K.br);q(28,36,10,28,K.cr);q(30,34,2,6,K.br);}else{q(26,38,14,30,K.bl);q(36,24,2,3,K.cr);}
  q(0,6,44,6,K.k);for(const d of [3,17,31]){q(d,8,10,8,K.s);q(d+3,5,4,3,K.k);}
  if(done){for(let i=0;i<3;i++){const k=(Math.floor(t/5)+i*7)%22;box_(ex+8+Math.round(Math.sin(k/4)*3),G+HUD-62-k,4+k/5,3,k<12?K.l:K.s);}}
 }
 // Act banner.
 if(f.title){const w=Math.min(84,(116-f.title)*5,f.title*5);box_(128-w,39,w*2,16,K.k);box_(128-w,54,w*2,1,K.tn);if(w===84)centre(ctx,["","I   THE SIDING","II   THE SORTING SHED","III   THE LAST CAR"][f.act],43,K.cr);}
 for(const q of s.effects)if(q.k==="wood"){const age=22-q.t;for(let i=-4;i<=4;i++)box_(q.x-cam+i*age*.55,q.y+HUD-age*(1.3+(i*i%5)*.4)+age*age*.095,2+Math.abs(i)%3,2,i%2?K.tn:K.cr);}
}
// Where a Switchman or Crawler waits: a roller door at the dock, or a hatch high on a parked van.
function pen(ctx,x,y,b){
 const shake=b.t?Math.round(Math.sin(b.t*.9)):0,q=(a,yy,w,h,col)=>box(ctx,x+a,y+yy,w,h,col);
 if(b.style==="drop"){
  q(-18,-34,36,34,K.ru);q(-18,-36,36,2,K.s);for(let i=-14;i<18;i+=6)q(i,-32,1,30,K.br);q(-9,-26,18,24,K.k);
  q(-8+shake,-25,16,b.t?10:20,K.br);q(-8+shake,-25,16,1,K.cr);if(b.t){q(-5,-8,3,5,K.tg);q(3,-9,3,5,K.tg);q(-2,-13,2,2,K.cr);}
  q(-16,0,32,2,K.k);
 }else{
  q(-17,-40,34,40,K.s);q(-14,-37,28,37,K.k);const up=b.t?Math.max(0,Math.min(20,Math.floor((52-b.t)/2))):0;
  for(let i=-37;i<-up-1;i+=5){q(-13+shake,i,26,4,K.bl);q(-13+shake,i,26,1,K.l);}
  if(up>6){q(-6,-up+6,3,2,K.cr);q(3,-up+6,3,2,K.cr);}
 }
 // The lamp that says somebody is behind it.
 q(-3,-47+(b.style==="drop"?6:0),7,6,K.k);q(-2,-46+(b.style==="drop"?6:0),5,4,b.t?K.or:K.br);
 if(b.t){q(-1,-55,3,5,K.cr);q(-1,-48-(b.style==="drop"?-6:0),3,1,K.cr);}
}
function shot(ctx,s,q){
 const x=Math.round(q.x-s.camera),y=Math.round(q.y)+HUD;
 if(q.kind==="hook"){
  const from=Math.round((q.from??q.x)-s.camera);for(let a=from;Math.sign(x-a)===Math.sign(q.v);a+=Math.sign(q.v)*4)box(ctx,a,y+((a>>2)&1),2,1,K.l);
  const d=Math.sign(q.v);box(ctx,x-2,y-1,5,3,K.l);box(ctx,x+d*3,y-4,2,7,K.w);box(ctx,x+d,y-5,3,2,K.w);box(ctx,x-d,y-3,2,2,K.w);return true;
 }
 if(q.kind==="crate"){
  box(ctx,x-7,y-7,14,14,K.k);box(ctx,x-6,y-6,12,12,K.tn);box(ctx,x-4,y-4,8,8,K.br);
  if((s.frame>>3)&1){line(ctx,x-4,y-4,x+3,y+3,K.cr);line(ctx,x+3,y-4,x-4,y+3,K.cr);}else{box(ctx,x-5,y-1,10,2,K.cr);box(ctx,x-1,y-5,2,10,K.cr);}
  return true;
 }
 return false;
}
function gates(ctx,s){
 for(const b of F.barriers(s)){const x=Math.round(b.x-s.camera);if(x<-20||x>W+12)continue;
  box(ctx,x-7,HUD+28,14,G-28,K.k);for(let y=HUD+32;y<HUD+G;y+=7){box(ctx,x-6,y,12,5,K.br);box(ctx,x-6,y,12,1,K.tn);}
  box(ctx,x-9,HUD+26,18,6,K.s);box(ctx,x-8,HUD+G-40,16,13,K.cr);text(ctx,"X",x-2,HUD+G-37,K.bd);box(ctx,x-9,HUD+28,2,G-28,K.s);box(ctx,x+7,HUD+28,2,G-28,K.s);
 }
 return true;
}

// ---------------------------------------------------------------- screens
function screen(ctx,s){
 if(s.stage!==2)return false;
 if(s.mode!=="mission"&&s.mode!=="victory")return false;
 if(!far)paintFar();
 ctx.drawImage(far,s.mode==="victory"?180:300,0,W,192,0,0,W,192);box(ctx,0,192,W,32,K.k);
 box(ctx,14,10,228,204,K.k);box(ctx,16,12,224,1,K.tn);box(ctx,16,211,224,1,K.tn);for(const x of [16,239])box(ctx,x,12,1,200,K.tn);
 if(s.mode==="mission"){
  window.OZFreight.warm();// paint all 17 screens behind a still card, not on first sight mid-run
  centre(ctx,"LEVEL 2",28,K.tn,"screen");centre(ctx,"DEAD FREIGHT",46,K.cr,"screen");
  centre(ctx,"THE DEPOT AT THE EDGE OF TOWN",70,K.l,"hud");
  loco(ctx,99,122,1,K.bl);box(ctx,40,122,176,1,K.s);for(let x=42;x<214;x+=8)box(ctx,x,123,4,2,K.br);
  centre(ctx,"FIND 3 RAISIN STASHES",138,K.w,"hud");centre(ctx,"STOP THE CONDUCTOR",150,K.w,"hud");centre(ctx,"REACH THE ENGINE",162,K.w,"hud");
  centre(ctx,"PRESS START",196,K.tn,"hud");
 }else{
  centre(ctx,"STAGE CLEAR!",22,K.tn,"screen");centre(ctx,"LAST STOP",44,K.cr,"screen");
  centre(ctx,"THE CONDUCTOR IS OFF DUTY",68,K.l,"hud");
  centre(ctx,"RAISINS 3/3    "+Math.floor(s.elapsed/3600)+"M "+Math.floor(s.elapsed/60%60)+"S",82,K.w,"hud");
  // The engine pulls out with whoever is left.
  box(ctx,30,160,196,2,K.s);for(let x=32;x<224;x+=8)box(ctx,x,162,4,3,K.br);
  loco(ctx,160,160,1,K.bl);box(ctx,52,152,100,6,K.ru);box(ctx,52,152,100,1,K.cr);for(const x of [58,74,118,134])box(ctx,x,156,8,4,K.s);
  ["diego","croc","phil","clyde"].forEach((n,i)=>{if(!s.roster[i].dead)window.OrangeRender?.sprite?.(ctx,n,"idle",66+i*24,152,1,0);});
  centre(ctx,"PRESS START",194,K.tn,"hud");
 }
 return true;
}
window.OZFreight={level,scene,pen,shot,gates,screen,paint,warm(){if(!far)paintFar();for(let n=1;n<=17;n++)paint(n);}};
})();
