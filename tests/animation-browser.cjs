// From the game root: node tests/animation-browser.cjs
// Real file:// Chrome. Inspect the paired blits and native canvas, without a debug mode in the game.
const assert=require('node:assert/strict');
const {open,fs}=require('../qa/tools/lib.cjs');
const palette=Object.values(JSON.parse(fs.readFileSync('assets/palette.json')));
(async()=>{
  const g=await open('.'),{page}=g;
  try{
    // Exercise the actual page input + observe loop at both integer scales.
    for(const scale of [1,4]){
      await page.setViewportSize({width:256*scale,height:224*scale});
      await page.evaluate(()=>advanceTime(0));
      const tick=()=>page.evaluate(()=>advanceTime(1000/60));
      for(let j=0;j<3;j++){
        await page.keyboard.down('Enter');await tick();await page.keyboard.up('Enter');await tick();
      }
      await page.waitForFunction(scale=>document.querySelector('canvas').clientWidth===256*scale,scale);
      await page.keyboard.down('KeyX');await page.keyboard.down('KeyZ');await tick();
      const s=await g.state();
      assert.equal(s.mode,'play');assert(!s.player.on&&s.events.includes('attack'));
      await page.keyboard.up('KeyX');await page.keyboard.up('KeyZ');
      if(scale===1){await page.reload();await page.waitForFunction(()=>!!window.advanceTime);}
    }
    const result=await page.evaluate(async palette=>{
      const C=OrangeCore,R=OrangeRender,A=OZ_ART;
      const ok=(v,why)=>{if(!v)throw Error(why);};
      const canvas=()=>Object.assign(document.createElement('canvas'),{width:256,height:224});
      const cx=canvas().getContext('2d',{willReadFrequently:true});
      const pal=new Set(palette.map(v=>parseInt(v.slice(1),16))),seen=new Set();
      const rgb=(d,j)=>d[j]*65536+d[j+1]*256+d[j+2];
      const sheet={},keyAt=new Map(),names=['diego','croc','phil','clyde'];
      const checksum=uri=>{
        let h=2166136261;
        for(let i=0;i<uri.length;i++)h=Math.imul(h^uri.charCodeAt(i),16777619);
        return h>>>0;
      };
      for(const [name,checks] of Object.entries(A.sheetChecks)){
        const copies=[];
        for(const [i,data] of [A.sheets,A.recovery].entries()){
          const uri=data[name];ok(checksum(uri)===checks[i],name+' integrity');
          const im=new Image();im.src=uri;await im.decode();
          const cv=canvas();cv.width=im.width;cv.height=im.height;
          const c=cv.getContext('2d',{willReadFrequently:true});c.drawImage(im,0,0);
          copies.push(c.getImageData(0,0,cv.width,cv.height));
        }
        const [a,b]=copies;
        ok(a.width===b.width&&a.height===b.height&&a.data.every((v,j)=>v===b.data[j]),name+' recovery pixels');
        sheet[name]=a;
      }
      const soles=new Map();
      let frames=0;
      for(const [key,def] of Object.entries(A.states)){
        if(!sheet[A.frames[key+'/0']?.sheet])continue;
        let ticks=0;
        for(let i=0;i<def.count;i++){
          const id=key+'/'+i,f=A.frames[id];ticks+=f.t;frames++;
          ok(f.overlay&&f.t>0,id+' missing layer/duration');
          keyAt.set(f.sheet+':'+f.x+':'+f.y,id);
          for(const name of [f.sheet,f.overlay]){
            const {data,width,height}=sheet[name];
            ok(f.x>=0&&f.y>=0&&f.x+f.w<=width&&f.y+f.h<=height,id+' bounds');
            const inks=new Set();let sole=-Infinity,boot='';
            for(let y=0;y<f.h;y++)for(let x=0;x<f.w;x++){
              const j=((f.y+y)*width+f.x+x)*4;
              if(!data[j+3])continue;
              const ink=rgb(data,j);inks.add(ink);
              ok(data[j+3]===255&&pal.has(ink),id+' palette');
              if(id.startsWith('phil/')&&/unarmed|special-air|special-crouch/.test(id))
                ok(ink!==0xa2a2a2,id+' phantom pipe');
              if(ink!==0){sole=Math.max(sole,y-f.anchorY);if(y===f.anchorY-1)boot+=','+(x-f.anchorX);}
            }
            ok(inks.size<=3,id+' excess inks');
            if(f.sheet==='survivors'){
              ok(inks.size>0,id+' empty '+name);
              if(name===f.sheet){
                const actor=key.split('/')[0];
                if(key===actor+'/idle')soles.set(actor,boot);
                if(/crouch|guard|unbrace/.test(id)){
                  ok(sole===-1,id+' floor');
                  ok(boot===soles.get(actor),id+' sliding feet');
                }
              }
            }
          }
        }
        ok(ticks===def.ticks,key+' duration');
      }
      const urls=new Map(Object.keys(sheet).map(k=>[A.sheets[k],k]));
      const blit=cx.drawImage.bind(cx),fill=cx.fillRect.bind(cx);
      let blits,red,draws=0;
      cx.drawImage=(im,...args)=>{
        const name=urls.get(im.src),m=cx.getTransform();
        if(name)blits.push({name,id:keyAt.get(name+':'+args[0]+':'+args[1]),x:m.e,y:m.f,face:m.a});
        return blit(im,...args);
      };
      cx.fillRect=(x,y,w,h)=>{
        if(['#b21030','#db4161'].includes(cx.fillStyle)){
          ok([x,y,w,h].every(Number.isInteger),'fractional blood');
          red.push([x,y,w,h,cx.fillStyle]);
        }
        fill(x,y,w,h);
      };
      function paint(s){
        red=[];blits=[];draws++;R.draw(cx,s);
        const pixels=cx.getImageData(0,0,256,224).data;
        for(let j=0;j<pixels.length;j+=4)seen.add(rgb(pixels,j));
        if(s.mode!=='play')return {};
        const [st,age]=R.pose(s),key=names[s.active]+'/'+st;
        const hero=blits.filter(q=>q.name==='survivors'),kit=blits.filter(q=>q.name==='survivors_kit');
        ok(hero.length===1&&kit.length===1&&hero[0].id.startsWith(key+'/'),key+' actual '+JSON.stringify(hero));
        ok(hero[0].face===s.p.face&&hero[0].x===Math.round(s.p.x-s.camera)&&hero[0].y===Math.round(s.p.y+32),key+' anchor');
        for(const e of s.enemies)if(e.alive&&['wind','hunch'].includes(e.mode)){
          const y=Math.round(e.y+32-C.TYPES[e.kind].h-10),x=Math.round(e.x-s.camera);
          for(let j=0;j<9;j++)for(let i=-2;i<2;i++){
            const gold=(i===-1||i===0)&&(j>=1&&j<=4||j===7);
            ok(rgb(pixels,((j+y)*256+x+i)*4)===(gold?0xffa200:0),'covered warning '+e.kind);
          }
        }
        return {st,age,id:hero[0].id,red,blits};
      }
      function stage(who,dir=1,kind='zed',dist=16,opts={}){
        const s=C.newRun(who),e=s.enemies.find(e=>e.kind===kind);
        Object.assign(s.p,{x:1200,face:dir});s.camera=1095;s.noticeT=0;
        for(const q of s.enemies)q.alive=q===e;
        Object.assign(e,{x:s.p.x+dist*dir,y:152,ground:152,face:-dir,wait:150,...opts});
        return {s,e};
      }
      const step=(s,input={},draw=true)=>{C.tick(s,input);R.observe(s);if(draw)return paint(s);};
      const has=key=>blits.some(b=>b.id===key+'/0');
      for(let i=0;i<4;i++){
        const s=C.newRun(i),ladder=C.LADDERS[0];
        Object.assign(s.p,{x:ladder.x,y:ladder.bottom});
        ok(step(s,{jump:true,attack:true}).st===(i===1?'attack-air-kick':'attack-air'),'ladder launch '+i);
        const grab=step(s,{up:true});
        ok(s.p.attack&&s.p.climb&&!s.p.on&&grab.st==='climb','ladder grab '+grab.id);
      }
      {
        const {s,e}=stage(2,1,'zed',20);
        s.roster[2].pipe=false;
        s.pipe={x:1218,y:s.p.y,age:0,air:0};
        for(let j=0;j<6;j++)step(s,{right:true});
        const hit=step(s,{right:true,jump:true,attack:true});
        ok(e.hitKind==='unarmed'&&s.events.includes('pipe-pickup')&&s.roster[2].pipe,'pickup timing');
        ok(hit.st==='attack-air-unarmed','pickup contact '+hit.id);
        while(s.p.attack>1)ok(step(s).st==='attack-air-unarmed','pickup follow-through');
        ok(step(s).st==='jump','pipe restored after swing');
      }
      const counts={};
      for(const dir of [-1,1])for(const [i,variant,expected] of [
        [0,'slash','attack-air'],[1,'kick','attack-air-kick'],[2,'pipe','attack-air'],
        [2,'unarmed','attack-air-unarmed'],[3,'punch1','attack-air'],[3,'punch2','attack2-air']
      ]){
        for(const falling of [false,true]){
          const {s,e}=stage(i,dir,'zed',16,{hp:10,max:10});
          if(variant==='unarmed')s.roster[2].pipe=false;
          if(variant==='punch2')Object.assign(s.roster[3],{combo:1,chain:50});
          if(falling)Object.assign(s.p,{on:false,y:144,vy:1.2});
          R.observe(s);
          const before=JSON.stringify(s),f=step(s,{jump:!falling,attack:true});
          ok(f.id===names[i]+'/'+expected+'/0'&&f.age===0&&e.hp<10&&e.hitKind===variant,variant+' contact '+f.id);
          ok(s.p.vy*(falling?1:-1)>0&&s.p.x===1200&&!s.p.lunge&&!s.p.commit,'air movement '+variant);
          ok(red.length>0&&red.some(q=>q[4]==='#db4161'),variant+' no flesh');
          counts[variant]=red.length;
          if(i===1)ok(!has('fx/muzzle')&&s.shots.length===0,'air kick must not show muzzle');
          const copy=JSON.parse(before);C.tick(copy,{jump:!falling,attack:true});
          ok(JSON.stringify(copy)===JSON.stringify(s),'renderer mutated state');
          for(let j=0;j<9;j++)step(s,{jump:!falling});
        }
      }
      ok(counts.punch2>2*counts.punch1&&counts.slash>counts.kick,'weight');
      for(const dir of [-1,1])for(const i of [0,1,2,3,4]){
        const hero=i===4?2:i,{s}=stage(hero,dir,'zed',100);
        const bare=i===4?'-unarmed':'',low=i===3?'guard':'crouch'+bare;
        if(bare)s.roster[2].pipe=false;
        R.observe(s);
        for(let j=0;j<15;j++){
          const f=step(s,{down:true});
          ok(f.st===low&&f.id.endsWith(j<2?'/0':'/1'),low+' entry/hold '+f.id);
        }
        const strike=step(s,{down:true,attack:true});
        ok(strike.st===(i===3?'guard':'attack-crouch'+bare),'low strike '+strike.id);
        if(i===3)ok(!s.events.includes('attack'),'brace attacked');
        if(i===1)ok(has('fx/muzzle'),'no low muzzle');
        for(let j=0;j<11;j++)step(s,{down:true});
        ok(step(s).st===(i===3?'unbrace':low),'release');
        step(s);ok(step(s).st!==low,'stuck low');
        step(s,{jump:true});for(let t=0;t<60;t++)step(s,{down:true});
        ok(R.pose(s)[0]===low,'down on landing');
        step(s,{start:true});step(s,{['select'+((hero+1)%4)]:true});step(s,{start:true});
        ok(s.active===(hero+1)%4&&step(s).st==='idle','switch while low '+i+' '+R.pose(s));
        const ladder=C.LADDERS[0];
        Object.assign(s.p,{x:ladder.x,y:ladder.top});s.tag=0;
        ok(step(s,{down:true}).st==='climb','ladder Down');
      }
      for(const dir of [-1,1]){
        const {s}=stage(2,dir,'zed',85);
        const f=step(s,{up:true,jump:true,attack:true});
        ok(f.st==='special-air'&&s.shots.length===1&&has('fx/pipe')&&!s.roster[2].pipe,'release');
        const gun=stage(1,dir,'zed',110).s;
        for(let t=0;t<26;t++){
          const f=step(gun,{attack:true,jump:true});
          if(t===0)ok(f.st==='attack-air-kick','air kick contact');
          ok(!has('fx/muzzle')&&gun.shots.length===0&&gun.roster[1].mag===5,'no airborne gunfire');
        }
        const {s:fly,e}=stage(1,dir,'zed',51);
        step(fly,{attack:true});
        for(let j=0;j<12&&e.hp===4;j++)step(fly,{[dir>0?'left':'right']:true});
        ok(e.hp===2&&fly.p.face===-dir&&red.filter(q=>(q[0]+fly.camera-e.x)*dir>0).length>red.length/2,'bullet direction');
      }
      function cut(kind,opts={},d=18){
        const {s,e}=stage(0,1,kind,d,opts);R.observe(s);
        const hit=step(s,{attack:true});return {s,e,hit};
      }
      const normal=cut('zed').hit.red.length,fatal=cut('zed',{hp:2}).hit.red.length;
      ok(fatal>normal*1.4,'no extra lethal spray');
      ok(cut('zed',{},80).hit.red.length===0,'miss');
      ok(cut('hunter').hit.red.length===0,'evade');
      ok(cut('heavy',{mode:'guard',timer:30}).hit.red.length===0&&has('fx/clank'),'guard');
      ok(cut('scalie',{armor:0}).hit.red.length===0&&has('fx/clank'),'Scalie block');
      ok(cut('scalie',{armor:4}).hit.red.length===0&&has('fx/chip')&&has('fx/clank'),'armor');
      ok(cut('scalie',{armor:2}).hit.red.length===0&&has('fx/shards'),'shatter');
      ok(cut('scalie',{armor:1}).hit.red.length>0&&has('fx/shards'),'overflow');
      const hunter=stage(0,1,'hunter',17,{evade:0,ground:128,y:109,vy:-1,mode:'pounce',timer:20});
      Object.assign(hunter.s.p,{y:110,on:false,vy:-1});R.observe(hunter.s);
      step(hunter.s,{attack:true});
      ok(red.length&&red.every(q=>q[1]<160&&q[1]>109),'Hunter origin');
      const tell=stage(0,1,'heavy',17,{mode:'wind',timer:38});
      for(let j=0;j<25;j++)step(tell.s,{attack:j===0,jump:true});
      // Compare identical simulation ticks across 30/60/120 Hz painting, including a hit on a skipped tick.
      function replay(hz){
        const {s}=stage(0,1,'zed');R.observe(s);
        const samples=[];
        for(let t=0;t<26;t++){
          step(s,{attack:t===0},false);
          if(hz===30&&t%2===0)continue;
          paint(s);
          const key=JSON.stringify(red);
          if(hz===120){R.observe(s);paint(s);ok(JSON.stringify(red)===key,'duplicate emission');}
          if(t%2)samples.push(key);
        }
        ok(samples[0]!=='[]'&&samples.at(-1)==='[]','expiry');
        return JSON.stringify(samples);
      }
      const ref=replay(60);ok(replay(30)===ref&&replay(120)===ref,'paint dependence');
      const {s}=cut('zed'),paused=JSON.stringify(red);
      step(s,{start:true});for(let t=0;t<25;t++)step(s);
      step(s,{start:true});ok(paused===JSON.stringify(red),'pause drift');
      s.roster[0].hp=1;
      Object.assign(s.enemies.find(e=>e.alive),{mode:'wind',timer:1,face:-1,x:1210,stun:0});
      step(s);ok(s.mode==='death'&&!red.length,'death clearing');
      for(let t=0;t<60;t++)step(s,{},false);
      step(s,{start:true});ok(!red.length&&s.mode==='play','forced switch');
      const retry=cut('zed').s;
      for(const hero of retry.roster.slice(1)){hero.hp=0;hero.dead=true;}
      retry.roster[0].hp=1;
      Object.assign(retry.enemies.find(e=>e.alive),{mode:'wind',timer:1,face:-1,x:1210,stun:0});
      step(retry);for(let t=0;t<60;t++)step(retry,{},false);
      ok(retry.mode==='gameover','last death');
      for(let t=0;t<4;t++){step(retry,{start:true});step(retry);}
      ok(retry.mode==='play'&&!red.length,'retry clearing');

      const magazine=stage(1,1,'heavy',18);
      let hits=0;
      for(let t=0;t<55;t++){
        const f=step(magazine.s,{attack:true,down:true});
        if(magazine.s.events.includes('attack')){
          ok(f.id==='croc/attack-crouch/0'&&has('fx/muzzle'),'crouch recoil');
          hits++;
        }
        if(magazine.s.events.includes('hit'))ok(red.length>0,'missing bullet burst');
      }
      ok(hits===5&&magazine.e.alive&&magazine.e.hp===2&&R.pose(magazine.s)[0]==='reload-crouch','five rounds leave Heavy12 at two HP');
      ok(step(magazine.s,{jump:true}).st==='reload-air','jump reload');
      ok([...seen].every(c=>pal.has(c)),'off palette');
      return {frames,pairedSheets:Object.keys(sheet).length,draws,colors:seen.size,contactRects:counts,normal,fatal};
    },palette);
    assert.deepEqual(g.errs,[]);assert.deepEqual(g.reqs,[]);
    console.log('ANIMATION BROWSER PASS',JSON.stringify({...result,errors:g.errs,network:g.reqs}));
  }finally{await g.b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
