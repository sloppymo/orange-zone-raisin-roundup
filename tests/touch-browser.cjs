const assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const {chromium}=require(process.env.HOME+'/.codex/skills/develop-web-game/node_modules/playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--mute-audio','--autoplay-policy=no-user-gesture-required']});
 const out=process.argv[2]||'/tmp/oz-touch';fs.mkdirSync(out,{recursive:true});
 const F=1000/60,url='file://'+path.resolve('index.html');
 async function mobile(w,h){
  const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:3,isMobile:true,hasTouch:true,offline:true});const p=await c.newPage(),errs=[],outside=[];
  p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))outside.push(r.url());});
  await p.goto(url);await p.waitForFunction(()=>!!window.advanceTime);
  await p.evaluate(()=>advanceTime(0));
  const client=await c.newCDPSession(p),state=()=>p.evaluate(()=>JSON.parse(render_game_to_text()));
  assert(await p.locator('#shell').evaluate(el=>el.classList.contains('touch')));
  const boxes=await p.evaluate(()=>{const f=n=>{let r=document.querySelector(n).getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,bottom:r.bottom};};return {canvas:f('#game'),left:f('#dpad'),right:f('#actions'),viewport:{w:innerWidth,h:innerHeight}};});
  const overlap=(a,b)=>a.x<b.right-.5&&a.right>b.x+.5&&a.y<b.bottom-.5&&a.bottom>b.y+.5;
  for(const box of [boxes.canvas,boxes.left,boxes.right])assert(box.x>=-.5&&box.y>=-.5&&box.right<=w+.5&&box.bottom<=h+.5,JSON.stringify(boxes));
  assert(!overlap(boxes.canvas,boxes.left)&&!overlap(boxes.canvas,boxes.right)&&!overlap(boxes.left,boxes.right),JSON.stringify(boxes));
  assert(Math.abs(boxes.canvas.w/boxes.canvas.h-256/224)<.02);
  await p.screenshot({path:out+'/title-'+w+'x'+h+'.png'});
  return {c,p,client,state,errs,outside,boxes};
 }
 async function loc(p,selector){const r=await p.locator(selector).boundingBox();assert(r);return {x:r.x+r.width/2,y:r.y+r.height/2};}
 async function padPoints(p,keys){let pts=[];const dx=(keys.has('right')?1:0)-(keys.has('left')?1:0),dy=(keys.has('down')?1:0)-(keys.has('up')?1:0);
  if(dx||dy){const d=await p.locator('#dpad').boundingBox();pts.push({id:1,x:d.x+d.width*(.5+.33*dx),y:d.y+d.height*(.5+.33*dy),radiusX:5,radiusY:5});}
  for(const [i,key] of ['attack','jump','special','start'].entries())if(keys.has(key))pts.push({id:i+2,...await loc(p,'[data-action="'+key+'"]'),radiusX:5,radiusY:5});return pts;
 }
 // Keep exact touch IDs across changes; release only removed fingers, add only new ones.
 function controller(g){let active=[];return {async set(keys){const next=await padPoints(g.p,new Set(keys)),common=active.filter(v=>next.some(n=>n.id===v.id));
  if(common.length<active.length){const removed=active.filter(v=>!next.some(n=>n.id===v.id));await g.client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:common.length?removed:[]});active=common;}
  if(common.length<next.length){await g.client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:next});active=next;}
  else if(active.length&&next.some((v,i)=>v.x!==active[i]?.x||v.y!==active[i]?.y)){await g.client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:next});await g.p.waitForTimeout(40);active=next;}
 },async tick(n=1){await g.p.evaluate(ms=>advanceTime(ms),F*n);},async step(keys,t=1){await this.set(keys);await this.tick(t);},async tap(key){await this.step([key]);await this.step([]);},async cancel(){await g.client.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});active=[];}};}
 try{
  for(const [w,h] of [[390,844],[844,390],[375,667],[667,375],[320,568]]){
    const g=await mobile(w,h),t=controller(g);
    await t.tap('start');await t.tap('start');await t.tap('start');assert.equal((await g.state()).mode,'play');
    const x=(await g.state()).player.x;
    await t.step(['right'],40);assert((await g.state()).player.x>x+30);
    const a=await g.state();
    await t.step(['right','jump','attack'],1);const s=await g.state();assert(!s.player.on&&s.events.includes('attack'),JSON.stringify(s));
    await t.step(['right','jump'],8);assert((await g.state()).player.x>s.player.x);
    await t.cancel();await t.tick(30);assert(Math.abs((await g.state()).player.vx)<.03);
    await t.tap('start');assert.equal((await g.state()).mode,'pause');await t.tap('start');assert.equal((await g.state()).mode,'play');
    await g.p.screenshot({path:out+'/play-'+w+'x'+h+'.png'});
    assert.deepEqual(g.errs,[]);assert.deepEqual(g.outside,[]);await g.c.close();console.log(w,h,'no overlap; title/start, hold movement, three simultaneous fingers jump+attack+right, cancel, pause/resume pass');
  }
  // Replay a full proven Normal route exclusively through real touch pointers.
  const g=await mobile(844,390),t=controller(g),tape=JSON.parse(fs.readFileSync('qa/replays/win-DIEGO.json'));
  const core=require('../src/core'),expected=core.create();let n=0;
  await g.p.evaluate(()=>{window.__ptr=[];for(const event of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])document.addEventListener(event,e=>window.__ptr.push([event,e.pointerId,e.target.id||e.target.dataset?.action||e.target.dataset?.dir,e.clientX,e.clientY]),true);});
  for(const [keys,count] of tape.log){
    const wanted=keys==='-'?[]:keys.split('+');await t.step(wanted,count);for(let j=0;j<count;j++)core.tick(expected,Object.fromEntries(wanted.map(k=>[k,true])));n+=count;
    const got=await g.state(),want=core.textState(expected);
    if(got.mode!==want.mode||got.player&&want.player&&(Math.abs(got.player.x-want.player.x)>.05||Math.abs(got.player.y-want.player.y)>.05)){
      console.log('DIVERGE',n,keys,count,'got',got.mode,got.player,'want',want.mode,want.player,'DOM',await g.p.evaluate(()=>({pressed:[...document.querySelectorAll('.pressed')].map(el=>el.dataset.dir||el.dataset.action),ptr:__ptr.splice(0)})));
      throw Error('touch replay divergence');
    }
    await g.p.evaluate(()=>__ptr=[]);
  }
  const s=await g.state();assert.equal(s.mode,'victory',JSON.stringify(s));assert.equal(s.raisins,3);assert.deepEqual(g.errs,[]);assert.deepEqual(g.outside,[]);await g.p.screenshot({path:out+'/touch-victory.png'});await g.c.close();
  console.log('Full recorded Diego Normal victory using real CDP multi-touch only, all three raisins; no errors or network.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
