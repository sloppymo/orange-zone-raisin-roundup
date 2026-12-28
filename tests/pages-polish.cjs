const assert=require('node:assert/strict'),{open,MAP,fs}=require('../qa/tools/lib.cjs');
(async()=>{const out=process.argv[2]||'/tmp/oz-pages-polish';fs.mkdirSync(out,{recursive:true});
for(const [width,height] of [[1024,896],[1920,1080],[800,600],[390,844],[240,190]]){
 const g=await open('.',{viewport:{width,height}});await g.page.evaluate(()=>advanceTime(0));
 const measure=()=>g.page.evaluate(()=>{let c=document.querySelector('canvas'),bar=document.querySelector('#release-controls'),r=c.getBoundingClientRect(),b=bar.getBoundingClientRect();return {c:[r.left,r.top,r.right,r.bottom],w:r.width,h:r.height,bar:bar.hidden?null:[b.left,b.top,b.right,b.bottom],mode:JSON.parse(render_game_to_text()).mode}});
 const title=await measure();if(height<360)assert(title.w>200);if(height>=600){assert(title.bar);assert(title.c[3]<=title.bar[1]+.1);assert(title.bar[3]<=height+.1);}assert(title.c[0]>=-.1&&title.c[2]<=width+.1&&title.c[1]>=-.1&&title.c[3]<=height+.1,JSON.stringify(title));
 if(height>=600){await g.page.locator('#enable-sound').click();assert.equal((await g.state()).mode,'title');await g.page.screenshot({path:out+'/title-'+width+'x'+height+'.png'});}
 await g.page.keyboard.down('Enter');await g.page.evaluate(()=>advanceTime(1000/60));await g.page.keyboard.up('Enter');await g.page.evaluate(()=>advanceTime(1000/60));const mission=await measure();assert.equal(mission.mode,'mission');assert.equal(mission.bar,null);assert(mission.c[0]>=-.1&&mission.c[2]<=width+.1&&mission.c[1]>=-.1&&mission.c[3]<=height+.1);
 assert(Math.abs(mission.w/mission.h-256/224)<.02);if(width>=256&&height>=224)assert.equal(mission.w%256,0);
 console.log(width,height,'title',title.w,title.h,'mission',mission.w,mission.h,'no overlap/clipping');
 assert.deepEqual(g.errs,[]);assert.deepEqual(g.reqs,[]);await g.b.close();
}
const g=await open('.');await g.page.evaluate(()=>advanceTime(0));const held={},F=1000/60;
async function step(k,c=1){const w=new Set(k==='-'?[]:k.split('+'));for(const n in MAP){if(w.has(n)&&!held[n]){await g.page.keyboard.down(MAP[n]);held[n]=1;}else if(!w.has(n)&&held[n]){await g.page.keyboard.up(MAP[n]);held[n]=0;}}await g.page.evaluate(ms=>advanceTime(ms),c*F);}
const tape=JSON.parse(fs.readFileSync('qa/replays/win-DIEGO.json'));for(const [k,c] of tape.log)await step(k,c);
assert.equal((await g.state()).mode,'victory');await step('-');await step('attack');await step('-');await step('jump');await step('-');assert.equal((await g.state()).mode,'victory');await step('start+attack');assert.equal((await g.state()).mode,'title');await step('attack');assert.equal((await g.state()).mode,'title');
assert.deepEqual(g.errs,[]);assert.deepEqual(g.reqs,[]);
console.log('Normal clear ignores attack/jump, Start returns to title, held attack cannot skip title.');await g.b.close();
})().catch(e=>{console.error(e);process.exit(1)});
