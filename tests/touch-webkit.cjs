const assert=require('node:assert/strict'),path=require('path'),fs=require('fs'),http=require('http');
const {webkit,devices}=require(process.env.HOME+'/.codex/skills/develop-web-game/node_modules/playwright');
(async()=>{const server=http.createServer((req,res)=>{const f=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';if(!/^(index\.html|(?:src|assets)\/[A-Za-z0-9.-]+)$/.test(f)){res.writeHead(404);res.end();return;}try{res.writeHead(200,{'Content-Type':f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':'application/json'});res.end(fs.readFileSync(f));}catch(_){res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;const b=await webkit.launch({headless:true});try{
  const d=devices['iPhone 13'];const c=await b.newContext({...d}),p=await c.newPage(),errors=[],requests=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(origin+'/')&&!/^(data|blob):/.test(r.url()))requests.push(r.url())});
  await p.goto(origin+'/');await p.waitForFunction(()=>typeof advanceTime==='function');await p.evaluate(()=>advanceTime(0));
  console.log(await p.evaluate(()=>({ua:navigator.userAgent,touches:navigator.maxTouchPoints,coarse:matchMedia('(pointer:coarse)').matches,hoverNone:matchMedia('(hover:none)').matches,ontouch:'ontouchstart' in window})));assert(await p.locator('#shell').evaluate(e=>e.classList.contains('touch')));
  const state=()=>p.evaluate(()=>JSON.parse(render_game_to_text()));
  const tap=async sel=>{const r=await p.locator(sel).boundingBox();await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);await p.evaluate(()=>advanceTime(1000/60));await p.evaluate(()=>advanceTime(1000/60));};
  await tap('[data-action=start]');assert.equal((await state()).mode,'mission');await tap('[data-action=start]');assert.equal((await state()).mode,'select');
  await tap('[data-dir=right]');assert.equal((await state()).cursor,1);
  await tap('[data-action=start]');assert.equal((await state()).mode,'play');assert.equal((await state()).active,'CROC');
  await tap('[data-action=jump]');assert(!(await state()).player.on);await tap('[data-action=attack]');assert.equal((await state()).roster[1].mag,5);await p.evaluate(()=>advanceTime(1000));await tap('[data-action=special]');assert.equal((await state()).notice,'LET GOD SORT EM OUT!');await p.evaluate(()=>advanceTime(1000));await tap('[data-action=start]');assert.equal((await state()).mode,'pause');await tap('[data-action=start]');assert.equal((await state()).mode,'play');
  await p.screenshot({path:(process.argv[2]||'/tmp')+'/webkit-iphone.png'});assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await c.close();
  console.log('WebKit iPhone 13 emulation: touch start/select, Croc jump and kick, short taps, no errors/network.');
}finally{await b.close();server.close();}})().catch(e=>{console.error(e);process.exit(1)});
