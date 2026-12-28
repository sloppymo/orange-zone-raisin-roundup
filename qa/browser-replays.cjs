// The four winning tapes in the real page: offline Chrome, file://, real keydown/keyup events, the page's own tick and draw
// (stepped with advanceTime), with default controls and with ?early-jump. Run from the game root: node qa/browser-replays.cjs
// Also samples the canvas through each run and checks that every colour drawn is in assets/palette.json.
const assert=require('node:assert/strict'),{open,MAP,fs,path}=require('./tools/lib.cjs');
const palette=new Set(Object.values(JSON.parse(fs.readFileSync('assets/palette.json','utf8')))),F=1000/60,out=process.argv[2]||'/tmp/oz-combat2-replays';
(async()=>{
  fs.mkdirSync(out,{recursive:true});let colours=new Set();
  for(const query of ['','?early-jump'])for(const name of ['DIEGO','CROC','PHIL','CLYDE']){
    const tape=JSON.parse(fs.readFileSync(path.join('qa/replays','win-'+name+'.json'))),g=await open('.',{query});
    await g.page.evaluate(()=>advanceTime(0));const held={};let n=0,chunk=0;
    for(const [k,c] of tape.log){const want=new Set(k==='-'?[]:k.split('+'));
      for(const q in MAP){if(want.has(q)&&!held[q]){await g.page.keyboard.down(MAP[q]);held[q]=1;}else if(!want.has(q)&&held[q]){await g.page.keyboard.up(MAP[q]);held[q]=0;}}
      let left=c;while(left>0){const m=Math.min(left,30);await g.page.evaluate(ms=>advanceTime(ms),m*F);left-=m;n+=m;
        if(chunk++%40===0)for(const col of await g.page.evaluate(()=>{const c=window.__probe||(window.__probe=Object.assign(document.createElement('canvas'),{width:256,height:224})),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(document.querySelector('canvas'),0,0);const d=x.getImageData(0,0,256,224).data,a=new Set();for(let i=0;i<d.length;i+=4)a.add('#'+[d[i],d[i+1],d[i+2]].map(x=>x.toString(16).padStart(2,'0')).join(''));return [...a];}))colours.add(col);}}
    const t=await g.state();await g.page.locator('canvas').screenshot({path:path.join(out,name+(query?'-early':'')+'-end.png')});
    console.log(name.padEnd(6),query?'early-jump':'default   ',n,'ticks | page says',t.mode,'raisins',t.raisins,'hp',t.roster.map(r=>r.hp).join('/'),'errors',g.errs.length,'network',g.reqs.length);
    assert.equal(n,tape.frames);assert.equal(t.mode,'victory');assert.equal(t.raisins,3);assert.equal(t.bossAlive,false);assert.deepEqual(g.errs,[]);assert.deepEqual(g.reqs,[]);
    await g.b.close();
  }
  const off=[...colours].filter(c=>!palette.has(c));console.log('colours seen',colours.size,'outside the NES table',off.length);assert.deepEqual(off,[]);
  console.log('BROWSER REPLAYS PASS: 8/8 victories, real key events, offline, no console errors, no network');
})().catch(e=>{console.error(e);process.exit(1);});
