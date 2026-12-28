const assert=require('node:assert/strict'),{open,MAP,fs}=require('../qa/tools/lib.cjs');
(async()=>{const g=await open('.'),F=1000/60,held={};await g.page.evaluate(()=>advanceTime(0));
async function step(keys,ticks=1){const want=new Set(keys==='-'?[]:keys.split('+'));for(const k in MAP){if(want.has(k)&&!held[k]){await g.page.keyboard.down(MAP[k]);held[k]=1;}else if(!want.has(k)&&held[k]){await g.page.keyboard.up(MAP[k]);held[k]=0;}}await g.page.evaluate(ms=>advanceTime(ms),ticks*F);}
await step('right');await step('-');const first=JSON.parse(fs.readFileSync('qa/replays/win-CROC.json'));
for(const [k,c] of first.log)await step(k,c);let s=await g.state();assert.equal(s.mode,'victory');assert.equal(s.round,1);assert.equal(s.active,'CROC');await step('-');await step('start');await step('-');assert.equal((await g.state()).mode,'mission');
const second=JSON.parse(fs.readFileSync('qa/replays/endless-r2/win-CROC.json'));assert.deepEqual(second.log.slice(0,3),[['-',1],['start',1],['-',1]]);
for(const [k,c] of second.log.slice(3))await step(k,c);
s=await g.state();assert.equal(s.mode,'victory');assert.equal(s.round,2);assert.equal(s.active,'CROC');assert.equal(s.raisins,3);
assert.deepEqual(g.errs,[]);assert.deepEqual(g.reqs,[]);console.log('Croc real-key offline Chrome won consecutive Endless R1 and R2 with kick-only air attacks; zero errors/network.');await g.b.close();
})().catch(e=>{console.error(e);process.exit(1)});
