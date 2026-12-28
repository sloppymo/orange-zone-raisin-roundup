// Shared QA helpers. Game state is only ever advanced with tick(inputs); staging helpers are for isolated measurements.
const path=require('node:path'),fs=require('node:fs');
const KEYS=['left','right','up','down','jump','attack','special','start'];
const load=dir=>{const f=path.resolve(dir,'src/core.js');delete require.cache[f];return require(f);};
class Run{
  constructor(core,early=false){this.c=core;this.s=core.create();this.log=[];this.n=0;this.early=early;}
  step(inp={}){const i={};for(const k of KEYS)if(inp[k])i[k]=true;
    const key=KEYS.filter(k=>i[k]).join('+')||'-',l=this.log[this.log.length-1];
    if(l&&l[0]===key)l[1]++;else this.log.push([key,1]);
    if(this.early)i.early=true;this.c.tick(this.s,i);this.n++;return this.s;}
  tap(k){this.step({[k]:1});this.step({});}
  begin(who){this.step({});this.tap('start');this.tap('start');for(let i=0;i<who;i++)this.tap('right');this.tap('start');
    if(this.s.mode!=='play'||this.s.active!==who)throw Error('menu flow '+this.s.mode+' '+this.s.active);return this;}
  tape(who){return {who,mode:this.s.mode,frames:this.n,log:this.log};}
}
function* playTape(core,tape,early=false){
  const s=core.create();
  for(const [keys,ticks] of tape.log){const i={};for(const k of keys.split('+'))if(k!=='-')i[k]=true;if(early)i.early=true;
    for(let n=0;n<ticks;n++){core.tick(s,i);yield [s,i];}}
}
// One enemy of a kind on flat ground next to the survivor; everything else removed.
function stage(core,who,foe,o={}){
  const s=core.newRun(who),e=s.enemies.find(q=>q.kind===foe),side=o.side??1,x=o.x??1200,y=o.y??core.GROUND;
  for(const q of s.enemies)if(q!==e)q.alive=false;
  Object.assign(s.p,{x,y,face:side,inv:o.inv??0});s.camera=Math.max(0,Math.min(core.LEVEL-core.W,Math.round(x-105)));s.noticeT=0;s.notice='';
  Object.assign(e,{x:x+side*(o.d??16),y,ground:y,face:-side,mode:o.mode??'idle',timer:o.timer??0,wait:o.wait??45,cycle:o.cycle??240,hp:o.hp??e.hp,max:o.hp??e.max,evade:o.evade??e.evade,stun:0,vx:0});
  if(foe==='scalie'&&o.armor!=null)e.armor=o.armor;
  return {s,e};
}
const PW=process.env.HOME+'/.codex/skills/develop-web-game/node_modules/playwright';
const MAP={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown',jump:'KeyX',attack:'KeyZ',start:'Enter'};
async function open(dir,o={}){
  const {chromium}=require(PW);
  const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--mute-audio','--autoplay-policy=no-user-gesture-required']});
  const ctx=await b.newContext({viewport:o.viewport||{width:1024,height:896},offline:true}),page=await ctx.newPage(),errs=[],reqs=[];
  page.on('pageerror',e=>errs.push('pageerror '+e.message));page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.type()+' '+m.text());});
  page.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))reqs.push(r.url());});
  await page.goto('file://'+path.resolve(dir,'index.html')+(o.query||''));
  await page.waitForFunction(()=>!!window.render_game_to_text,null,{timeout:8000});
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  return {b,page,errs,reqs,state,MAP};
}
module.exports={KEYS,load,Run,playTape,stage,open,MAP,fs,path};
