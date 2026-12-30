(function(){
"use strict";
const C=window.OrangeCore,canvas=document.querySelector("#game"),ctx=canvas.getContext("2d",{alpha:false});
let s=C.create(), keys={}, manual=false,muted=false,acc=0,last=0,step=1000/60, audio=null;const clips={};const playing=new Set();let victoryMusic=null,padWasActive=false,audioBlocked=false,legacyPadIndex=null;
// ?stage=2 opens the title with Dead Freight already chosen; Up or Down still returns to the farm.
if(C.stage2&&/[?#&]stage=2(?![0-9])/.test(location.href))s.stage=2;
const bindings={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"up",ArrowDown:"down",KeyX:"jump",Space:"jump",KeyZ:"attack",Enter:"start",Escape:"start",Digit1:"select0",Digit2:"select1",Digit3:"select2",Digit4:"select3"};
const controls=document.querySelector("#release-controls"),soundButton=document.querySelector("#enable-sound"),fullButton=document.querySelector("#fullscreen");
const shell=document.querySelector("#shell"),gameFrame=document.querySelector("#game-frame"),touchLeft=document.querySelector("#touch-left"),touchRight=document.querySelector("#touch-right"),dpad=document.querySelector("#dpad"),touchSound=document.querySelector("#touch-sound");
const touchMode=!/[?#&]touch=0(?:&|$)/.test(location.href)&&(/[?#&]touch(?:=1)?(?:&|$)/.test(location.href)||/(iPhone|iPad|iPod|Android.*Mobile)/i.test(navigator.userAgent)||(navigator.maxTouchPoints>0&&(matchMedia("(pointer:coarse)").matches||matchMedia("(hover:none)").matches)));
const touchHeld=new Map(),touchPulse=new Map();
if(touchMode){shell?.classList.add("touch");if(touchLeft)touchLeft.hidden=false;if(touchRight)touchRight.hidden=false;}
function resize(){const room=touchMode?Math.max(1,gameFrame?.clientHeight||innerHeight):Math.max(1,innerHeight-(controls?.offsetHeight||0));const width=touchMode?Math.max(1,gameFrame?.clientWidth||innerWidth):innerWidth;const fit=Math.min(width/256,room/224),scale=touchMode?fit:fit>=1?Math.floor(fit):fit;canvas.style.width=256*scale+"px";canvas.style.height=224*scale+"px";ctx.imageSmoothingEnabled=false;}
addEventListener("resize",resize);document.addEventListener("fullscreenchange",resize);if(touchMode)window.visualViewport?.addEventListener("resize",resize);resize();
function touchKeys(){const held=new Set();for(const value of touchHeld.values())for(const k of value)held.add(k);return held;}
function touchPaint(){if(!touchMode)return;const held=touchKeys();for(const el of shell.querySelectorAll("[data-dir], [data-action]")){const ks=(el.dataset.dir||el.dataset.action).split(" ");el.classList.toggle("pressed",ks.every(k=>held.has(k)));}}
function touchClear(){touchHeld.clear();touchPulse.clear();touchPaint();}
function touchRelease(e,cancel=false){if(!touchHeld.has(e.pointerId))return;touchHeld.delete(e.pointerId);if(cancel)touchPulse.delete(e.pointerId);touchPaint();}
function touchStart(e,el,ks){e.preventDefault();if(!audio||audioBlocked){unlock();oneShot("select-ok");}try{el.setPointerCapture(e.pointerId);}catch(_){}touchHeld.set(e.pointerId,ks);touchPulse.set(e.pointerId,ks);touchPaint();}
function direction(e){const r=dpad.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2);if(Math.abs(x)>1.4||Math.abs(y)>1.4)return [];const a=[];if(x<-.29)a.push("left");if(x>.29)a.push("right");if(y<-.29)a.push("up");if(y>.29)a.push("down");return a;}
if(touchMode&&dpad){
 // iOS Safari can still interpret a rapid second tap as document zoom even
 // when touch-action:none is set. Game controls are pointer-driven, so
 // cancel native touch gestures here without removing pointer events.
 // Leave click-driven utilities and the rest of the page zoomable.
 const noTouchGesture=e=>{if(e.cancelable)e.preventDefault();};
 for(const el of [canvas,dpad,...shell.querySelectorAll("[data-action]")]){
  el.addEventListener("touchstart",noTouchGesture,{passive:false});
  el.addEventListener("touchend",noTouchGesture,{passive:false});
  el.addEventListener("dblclick",noTouchGesture);
 }
 dpad.addEventListener("pointerdown",e=>touchStart(e,dpad,direction(e)));
 dpad.addEventListener("pointermove",e=>{if(touchHeld.has(e.pointerId)){const ks=direction(e);touchHeld.set(e.pointerId,ks);if(touchPulse.has(e.pointerId))touchPulse.set(e.pointerId,ks);touchPaint();}});
 for(const el of shell.querySelectorAll("[data-action]"))el.addEventListener("pointerdown",e=>touchStart(e,el,[el.dataset.action]));
 for(const el of [dpad,...shell.querySelectorAll("[data-action]")]){
  el.addEventListener("pointerup",e=>touchRelease(e));
  el.addEventListener("pointercancel",e=>touchRelease(e,true));
  el.addEventListener("lostpointercapture",e=>touchRelease(e,true));
  el.addEventListener("contextmenu",e=>e.preventDefault());
 }
 // Release all fingers on page navigation, orientation change or loss of focus.
 addEventListener("orientationchange",touchClear);addEventListener("pagehide",touchClear);
 touchSound?.addEventListener("click",()=>{muted=!muted;s.muted=muted;touchSound.textContent=muted?"SOUND OFF":"SOUND ON";if(muted)silence();else{unlock();oneShot("select-ok");}});
}
const mobileFull=document.querySelector("#touch-fullscreen"),fullscreenHelp=document.querySelector("#fullscreen-help"),fullscreenHelpText=document.querySelector("#fullscreen-help-text");
function fullActive(){return !!(document.fullscreenElement||document.webkitFullscreenElement);}
function fullAvailable(){return !!((document.fullscreenEnabled&&document.documentElement.requestFullscreen)||(document.webkitFullscreenEnabled&&document.documentElement.webkitRequestFullscreen));}
function standalone(){return !!(navigator.standalone||matchMedia("(display-mode: standalone)").matches);}
function fullscreen(){if(fullActive()){const f=document.exitFullscreen||document.webkitExitFullscreen;return f?.call(document);}const el=document.documentElement,f=el.requestFullscreen||el.webkitRequestFullscreen;return f?.call(el);}
function updateMobileFull(){if(!mobileFull)return;mobileFull.textContent=fullActive()?"EXIT FULL":"FULL SCREEN";mobileFull.setAttribute("aria-label",fullActive()?"Exit fullscreen":"Enter fullscreen");resize();}
function showFullHelp(){
 if(!fullscreenHelp)return;
 touchClear();if(s.mode==="play"){tick({});tick({start:true});tick({});draw();}
 fullscreenHelpText.textContent=standalone()?"You’re already playing in a standalone app window.":/iPhone|iPad|iPod/i.test(navigator.userAgent)?"In Safari, tap Share, then Add to Home Screen. Open Orange Zone from your Home Screen to play without Safari’s address bar.":"This browser does not offer page fullscreen. Try opening the game directly in your browser instead of an in-app browser.";
 fullscreenHelp.hidden=false;document.querySelector("#fullscreen-help-close")?.focus({preventScroll:true});
}
if(mobileFull){mobileFull.addEventListener("click",()=>{touchClear();if(!fullAvailable()&&!fullActive()){showFullHelp();return;}try{Promise.resolve(fullscreen()).catch(showFullHelp);}catch(_){showFullHelp();}});document.querySelector("#fullscreen-help-close")?.addEventListener("click",()=>{fullscreenHelp.hidden=true;mobileFull.focus({preventScroll:true});});document.addEventListener("fullscreenchange",updateMobileFull);document.addEventListener("webkitfullscreenchange",updateMobileFull);updateMobileFull();}
if(fullButton){fullButton.hidden=!document.fullscreenEnabled;fullButton.addEventListener("click",()=>{Promise.resolve(fullscreen()).catch(()=>{}).finally(()=>canvas.focus({preventScroll:true}));});document.addEventListener("fullscreenchange",()=>{fullButton.textContent=document.fullscreenElement?"Exit fullscreen":"Fullscreen";});}
if(soundButton)soundButton.addEventListener("click",()=>{muted=false;s.muted=false;unlock();oneShot("select-ok");canvas.focus({preventScroll:true});});
function unlock(){audioBlocked=false;try{if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});}catch(_){}}
addEventListener("keydown",e=>{if(e.target instanceof HTMLButtonElement)return;if(e.code==="KeyM"&&!e.repeat){muted=!muted;s.muted=muted;if(muted)silence();return;}if(e.code==="KeyF"&&!e.repeat){e.preventDefault();if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});else document.documentElement.requestFullscreen?.().catch(()=>{});return;}if(bindings[e.code]){e.preventDefault();if(e.repeat&&bindings[e.code]==="start")return;keys[bindings[e.code]]=true;if(!e.repeat)unlock();}});
addEventListener("keyup",e=>{if(bindings[e.code]){if(!(e.target instanceof HTMLButtonElement))e.preventDefault();keys[bindings[e.code]]=false;}});
function silence(){for(const el of playing)el.pause();playing.clear();victoryMusic=null;}
addEventListener("blur",()=>{keys={};touchClear();});document.addEventListener("visibilitychange",()=>{if(document.hidden){keys={};touchClear();last=0;acc=0;silence();}});
const early=/[?#&]early-jump\b/.test(location.href);
function input(){let i={...keys};if(touchMode){for(const k of touchKeys())i[k]=true;for(const value of touchPulse.values())for(const k of value)i[k]=true;touchPulse.clear();}if(early)i.early=true;let pads=[];try{pads=Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected!==false);}catch(_){}
 const activePad=p=>p.buttons?.some(q=>q?.pressed)||(p.axes||[]).slice(0,2).some(x=>Math.abs(x)>.45);
 const standard=pads.filter(p=>p.mapping==="standard");let pad=null;
 if(standard.length){legacyPadIndex=null;pad=standard.find(activePad)||standard[0];}
 else{pad=pads.find(p=>p.index===legacyPadIndex)||pads.find(p=>p.buttons?.some(q=>q?.pressed));legacyPadIndex=pad?.index??null;}if(pad){let b=k=>!!pad.buttons?.[k]?.pressed;const active=!!pad.buttons?.some(q=>q?.pressed);if(active&&!padWasActive&&(!audio||audio.state!=="running"||audioBlocked))unlock();padWasActive=active;i.left ||=b(14)||pad.axes?.[0]<-.45;i.right ||=b(15)||pad.axes?.[0]>.45;i.up ||=b(12)||pad.axes?.[1]<-.45;i.down ||=b(13)||pad.axes?.[1]>.45;i.jump ||=b(0);i.attack ||=b(2)||b(3);i.start ||=b(9);}else padWasActive=false;return i;}
function cueName(e){
 if(e==="ambush-warning")return "creak";if(e==="rotter-release")return "land";if(e==="heavy-guard-break")return "block";if(e==="scalie-shed")return "scale-break";if(e==="parry")return "block";if(e==="guard-block"||e==="guard-chip")return "brace-clyde";if(e==="kick-croc")return "attack-punch";if(e==="hunter-dodge")return "land";
 if(e==="attack")return ["attack-diego","attack-croc",s.roster[2].pipe?"attack-phil":"attack-punch",s.roster[3].combo===0?"attack-clyde-2":"attack-clyde-1"][s.active];
 return ({reload:"reload-croc",pull:"pull-clyde","boss-door":"door-lock","hunch-break":"scale-break"})[e]||e;
}
function clip(key){const source=window.OZ_ART?.sfx?.[key];if(!source)return null;const src=typeof source==="string"?source:source.src;if(typeof src!=="string")return null;
 if(!clips[key]){const el=new Audio(src);el.preload="auto";el.volume=Math.min(1,.6*(typeof source.gain==="number"?source.gain:1));clips[key]=el;}return clips[key];}
function onAudioError(e){if(e?.name==="NotAllowedError")audioBlocked=true;}
function oneShot(key){if(audioBlocked||muted||document.hidden)return;const sample={timber:"pipe-land",beam:"creak",counter:"attack-clyde-2",collapse:"door-lock",returning:"cue-scalie"}[key]||key;
 const original=clip(sample);if(!original||(playing.size>=18&&key!=="victory"))return;const el=original.cloneNode();el.volume=original.volume;
 const rate={timber:.73,beam:.64,counter:1.23,collapse:.55,returning:1.38,hit:.94+(s.elapsed%4)*.04}[key];
 if(rate){el.preservesPitch=false;el.playbackRate=rate;}
 playing.add(el);if(key==="victory"){if(victoryMusic){victoryMusic.pause();playing.delete(victoryMusic);}victoryMusic=el;}let done=()=>{playing.delete(el);if(victoryMusic===el)victoryMusic=null;};el.addEventListener("ended",done,{once:true});el.addEventListener("error",done,{once:true});el.play().catch(e=>{onAudioError(e);done();});}
function sound(events){
 if(!audio||audioBlocked||muted||document.hidden)return;
 for(const e of new Set(events.map(cueName)))oneShot(e);
 // No perpetual wind loop: leave the quiet sections quiet.
 // Combat, UI, warning and victory cues remain one-shot.
}
function tick(i=input()){const oldMode=s.mode,oldCursor=s.cursor,normalClear=oldMode==="victory"&&!s.endless;C.tick(s,normalClear?{...i,attack:false,jump:false}:i);if(normalClear){s.prev.attack=!!i.attack;s.prev.jump=!!i.jump;}if(oldMode==="victory"&&s.mode!=="victory"&&victoryMusic){victoryMusic.pause();playing.delete(victoryMusic);victoryMusic=null;}window.OrangeRender.observe(s);const e=[...(s.events||[])];if(oldMode!==s.mode)e.push(({mission:"mission",pause:"pause",play:oldMode==="pause"?"unpause":"select-ok",gameover:"gameover",victory:"victory"})[s.mode]||"");if((s.mode==="select"||s.mode==="pause")&&oldCursor!==s.cursor)e.push("select-move");
 if(s.bark&&s.bark.age>0&&s.bark.age<=s.bark.text.length*2&&s.bark.age%6===0&&!e.some(k=>k.startsWith("cue-")))e.push("bark-tick");
 sound([...new Set(e.filter(Boolean))]);}
function draw(){if(controls&&controls.hidden===(s.mode==="title")){controls.hidden=s.mode!=="title";resize();}window.OrangeRender.draw(ctx,s);}
window.OrangeRender.ready.then(loaded=>{
if(!loaded)return window.OrangeRender.showArtError(ctx);
window.render_game_to_text=()=>JSON.stringify(C.textState(s));
window.advanceTime=ms=>{manual=true;let count=Math.max(0,Math.round(Number(ms)/step));for(let j=0;j<count;j++)tick();draw();};
function loop(now){if(!manual){if(!last)last=now;acc+=Math.min(100,now-last);last=now;while(acc>=step){tick();acc-=step;}}draw();requestAnimationFrame(loop);}
canvas.addEventListener("pointerdown",e=>{canvas.focus();unlock();let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*256/r.width,y=(e.clientY-r.top)*224/r.height;if((s.mode==="select"||s.mode==="pause")&&y>=42&&y<=134){let k=Math.max(0,Math.min(3,Math.floor((x-7)/62)));tick({["select"+k]:true});tick({});}else if(s.mode!=="play"&&s.mode!=="death"){tick({start:true});tick({});}draw();});
draw();requestAnimationFrame(loop);
},()=>window.OrangeRender.showArtError(ctx));
})();
