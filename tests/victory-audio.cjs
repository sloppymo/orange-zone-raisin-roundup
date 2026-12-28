// Offline Chrome, real key input through a recorded full-stage victory.
const assert=require('node:assert/strict'),{open,MAP,fs}=require('../qa/tools/lib.cjs');
(async()=>{
 const F=1000/60,tape=JSON.parse(fs.readFileSync('qa/replays/win-DIEGO.json')),out=process.argv[2]||'/tmp/oz-victory-audio';
 fs.mkdirSync(out,{recursive:true});
 for(const endless of [false,true]){
  const g=await open('.'),held={};
  await g.page.evaluate(()=>{
    const P=HTMLMediaElement.prototype,play=P.play,pause=P.pause;
    window.__victoryPlays=[];window.__victoryPauses=0;
    const src=window.OZ_ART.sfx.victory;
    P.play=function(){const victory=(this.src===src);if(victory)window.__victoryPlays.push({time:this.currentTime});
      const promise=play.call(this);if(victory)promise.then(()=>window.__victoryPlays.at(-1).resolved=true,()=>window.__victoryPlays.at(-1).rejected=true);return promise;};
    P.pause=function(){if(this.src===src)window.__victoryPauses++;return pause.call(this);};
    advanceTime(0);
  });
  async function step(keys,ticks=1){const want=new Set(keys==='-'?[]:keys.split('+'));for(const q of Object.keys(MAP)){if(want.has(q)&&!held[q]){await g.page.keyboard.down(MAP[q]);held[q]=1;}else if(!want.has(q)&&held[q]){await g.page.keyboard.up(MAP[q]);held[q]=0;}}
    await g.page.evaluate(ms=>advanceTime(ms),ticks*F);}
  if(endless){await step('right');await step('-');}
  for(const [keys,count] of tape.log)await step(keys,count);
  assert.equal((await g.state()).mode,'victory');
  await g.page.waitForFunction(()=>window.__victoryPlays.length===1&&window.__victoryPlays[0].resolved);
  await step('-');await g.page.evaluate(()=>advanceTime(1000));assert.equal(await g.page.evaluate(()=>window.__victoryPlays.length),1);
  await g.page.locator('canvas').screenshot({path:out+'/'+(endless?'endless':'normal')+'.png'});
  if(endless){await step('start');await step('-');assert.equal((await g.state()).mode,'mission');assert.equal((await g.state()).round,2);}
  else {await g.page.keyboard.press('KeyM');assert((await g.page.evaluate(()=>window.__victoryPauses))>0);}
  assert((await g.page.evaluate(()=>window.__victoryPauses))>0);assert.deepEqual(g.errs,[]);assert.deepEqual(g.reqs,[]);
  console.log(endless?'Endless':'Normal', 'one real decoded victory playback; paused on',endless?'continue':'mute');
  await g.b.close();
 }
 // Controller-only first action enables the existing sound pathway in the
 // permissive browser test context. Real browser autoplay policy may require click.
 const g=await open('.');
 await g.page.evaluate(()=>{
   const src=window.OZ_ART.sfx.mission,play=HTMLMediaElement.prototype.play;
   window.__missionPlays=0;HTMLMediaElement.prototype.play=function(){if(this.src===src)window.__missionPlays++;return play.call(this);};
   navigator.getGamepads=()=>[{buttons:Array.from({length:17},(_,i)=>({pressed:i===9})),axes:[0,0]}];advanceTime(1000/60);
 });
 assert.equal((await g.state()).mode,'mission');assert.equal(await g.page.evaluate(()=>window.__missionPlays),1);
 assert.deepEqual(g.errs,[]);assert.deepEqual(g.reqs,[]);await g.b.close();
 console.log('Simulated Start-only controller entered mission and triggered audio.');
})().catch(e=>{console.error(e);process.exit(1)});
