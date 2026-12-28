// Combat 2 presentation checks in real offline Chrome, from file://. Run from the game root: node tests/combat2-browser.cjs
// The page's own core and renderer are used on a separate canvas, one draw per tick, exactly as main.js pairs them.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require(process.env.HOME+'/.codex/skills/develop-web-game/node_modules/playwright');
(async()=>{
  const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,args:['--mute-audio']});
  const ctx=await browser.newContext({viewport:{width:1024,height:896},offline:true}),page=await ctx.newPage(),errors=[],net=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(m.text());});
  page.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))net.push(r.url());});
  await page.goto('file://'+path.resolve('index.html'));await page.waitForFunction(()=>!!window.render_game_to_text&&!!window.advanceTime);
  const palette=Object.values(JSON.parse(fs.readFileSync('assets/palette.json','utf8')));
  const out=await page.evaluate(palette=>{
    const C=OrangeCore,R=OrangeRender,A=OZ_ART,G=C.GROUND,res={},pal=new Set(palette),colours=new Set();
    const cv=document.createElement('canvas');cv.width=256;cv.height=224;const cx=cv.getContext('2d',{willReadFrequently:true});cx.imageSmoothingEnabled=false;
    // Every sprite blit, with the frame it came from and where it was put.
    const blits=[],rects={};for(const [k,f] of Object.entries(A.frames))(rects[f.sheet+':'+f.x+':'+f.y]=rects[f.sheet+':'+f.x+':'+f.y]||[]).push(k);
    const sheetOf=new Map();for(const n of Object.keys(A.sheets))sheetOf.set(A.sheets[n],n);
    const DI=CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage=function(im,sx,sy,sw,sh,...rest){if(this===cx&&rest.length){const m=this.getTransform(),n=sheetOf.get(im.src);blits.push({keys:rects[n+':'+sx+':'+sy]||[],x:m.e,y:m.f,flip:m.a<0});}return DI.call(this,im,sx,sy,sw,sh,...rest);};
    const frame=s=>{R.observe(s);blits.length=0;R.draw(cx,s);const d=cx.getImageData(0,0,256,224).data;for(let i=0;i<d.length;i+=4)colours.add('#'+[d[i],d[i+1],d[i+2]].map(v=>v.toString(16).padStart(2,'0')).join(''));return blits.slice();};
    const clean=(who,x)=>{const s=C.newRun(who);for(const e of s.enemies)e.alive=false;s.stashes[0].taken=s.stashes[1].taken=true;s.p.x=x;s.safeX=x;s.noticeT=0;s.camera=Math.max(0,Math.min(C.LEVEL-256,Math.round(x-105)));return s;};
    const hero=(b,name)=>b.filter(q=>q.keys.some(k=>k.startsWith(name+'/')));
    const px=(x,y)=>{const d=cx.getImageData(x,y,1,1).data;return '#'+[d[0],d[1],d[2]].map(v=>v.toString(16).padStart(2,'0')).join('');};

    // --- Croc: pose, muzzle and brass ticks on every tick of three magazines, standing and walking.
    for(const walking of [false,true]){
      const s=clean(1,1200),r=s.roster[1],log={shots:0,bad:[],reloadStates:new Set(),fireStates:new Set()};let prog=-1;
      for(let t=0;t<117*3;t++){C.tick(s,{attack:1,right:walking});const b=frame(s),[st,age]=R.pose(s),fired=s.events.includes('attack');
        const h=hero(b,'croc');if(h.length!==1||h.some(q=>q.x!==Math.round(s.p.x-s.camera)||q.y!==s.p.y+32))log.bad.push(t+' croc drawn '+JSON.stringify(h.map(q=>[q.x,q.y])));
        const muzzle=b.some(q=>q.keys.includes('fx/muzzle/0'));
        if(fired){log.shots++;log.fireStates.add(st);if(!/^attack/.test(st)||(!walking&&age!==0))log.bad.push(t+' shot shown as '+st+'@'+age);if(!muzzle)log.bad.push(t+' no muzzle cue on the shot');}
        else if(muzzle&&s.p.attack<6)log.bad.push(t+' muzzle cue without a shot');
        if(r.reload){if(s.p.attack===0){log.reloadStates.add(st);if(!/^(reload|load|rack)/.test(st))log.bad.push(t+' reloading shown as '+st);}
          if(!walking&&s.p.attack===0){if(age<prog)log.bad.push(t+' reload picture ran backwards');prog=age;}}
        else{prog=-1;if(/^(reload|load|rack)/.test(st))log.bad.push(t+' reload picture with a full gun');}
        // HUD: lit brass ticks equal the rounds in the gun; during the reload they only ever come back.
        const lit=[0,1,2,3,4].filter(j=>px(A.hud.names.croc[0]+j*4+1,A.hud.pips_y+5)==='#ebd320').length;
        if(!r.reload&&lit!==r.mag)log.bad.push(t+' HUD shows '+lit+' rounds, gun has '+r.mag);
        if(r.reload&&(lit<0||lit>4))log.bad.push(t+' HUD shows '+lit+' during the reload');
      }
      res['croc'+(walking?'Walking':'Planted')]={shots:log.shots,bad:log.bad,fire:[...log.fireStates].sort(),reload:[...log.reloadStates].sort()};
    }
    // --- Clyde: the step is real and drawn once. Contact picture, impact mark and hit share a tick.
    {const s=clean(3,1200),e=s.enemies.find(q=>q.kind==='zed'),bad=[],seq=[];Object.assign(e,{alive:true,x:1216,y:G,ground:G,hp:99,max:99,wait:1e9,cycle:1e9,face:-1});
      for(let t=0;t<130;t++){const hp=e.hp,x0=s.p.x;C.tick(s,{attack:t>2});const b=frame(s),[st,age]=R.pose(s),h=hero(b,'clyde');
        if(h.length!==1||h.some(q=>q.x!==Math.round(s.p.x-s.camera)||q.y!==s.p.y+32))bad.push(t+' clyde drawn '+JSON.stringify(h)+' for x '+s.p.x);
        if(e.hp<hp){const heavy=hp-e.hp===4,mark=b.some(q=>q.keys.includes(heavy?'fx/haymaker/0':'fx/punch/0'));seq.push((heavy?'H':'j')+':'+st);
          if(age!==0)bad.push(t+' contact picture is frame age '+age);if(!mark)bad.push(t+' no '+(heavy?'haymaker':'punch')+' mark on the hit tick');
          if(heavy!==/^attack2/.test(st))bad.push(t+' damage '+(hp-e.hp)+' shown as '+st);if(!s.events.includes('attack')||!s.events.includes('hit'))bad.push(t+' sound cues missing');}
        if(s.roster[3].combo===1&&s.roster[3].chain>0&&!s.p.attack&&st!=='cocked')bad.push(t+' loaded haymaker not shown: '+st);
        if(s.p.x!==x0&&!/^attack2/.test(st))bad.push(t+' moving during '+st);}
      res.clyde={bad,seq};}
    // --- Philippe: the thrown pipe is drawn once, in the air or on the ground, never both, and never while he holds it.
    {const s=clean(2,1200),e=s.enemies.find(q=>q.kind==='zed'),bad=[];let air=0,ground=0,ys=[];Object.assign(e,{alive:true,x:1216,y:G,ground:G,hp:99,max:99,wait:1e9,cycle:1e9,face:-1});
      for(let t=0;t<200;t++){C.tick(s,t===2?{up:1,attack:1}:t>60?{right:1}:{});const b=frame(s),fly=b.filter(q=>q.keys.some(k=>k.startsWith('fx/pipe/'))),lie=b.filter(q=>q.keys.includes('fx/pipe-ground/0'));
        if(s.pipe&&s.pipe.air){air++;ys.push(fly[0]?.y);if(fly.length!==1||lie.length)bad.push(t+' airborne pipe drawn '+fly.length+'/'+lie.length);}
        else if(s.pipe){ground++;if(lie.length!==1||fly.length)bad.push(t+' fallen pipe drawn '+fly.length+'/'+lie.length);}
        else if(s.shots.length===0&&(fly.length||lie.length))bad.push(t+' pipe drawn while held');}
      if(!s.roster[2].pipe)bad.push('never picked up');if(Math.min(...ys)>=ys[0]-12)bad.push('no visible arc: '+ys.join(','));
      res.phil={bad,air,ground,rise:ys[0]-Math.min(...ys)};}
    // --- Scalie: a broken hunch shows the stagger picture and the burst of plates on the same tick.
    {const s=C.newRun(1);for(const e of s.enemies)if(e.kind!=='scalie')e.alive=false;s.stashes[0].taken=s.stashes[1].taken=true;s.checkIndex=2;s.p.x=20*256+12;s.noticeT=0;const boss=s.enemies.find(e=>e.kind==='scalie'),bad=[];let seen=0;
      for(let t=0;t<900&&seen<14;t++){C.tick(s,{attack:boss.mode==='hunch'});const b=frame(s);
        if(s.events.includes('hunch-break')){seen=1;if(!b.some(q=>q.keys.includes('fx/shards/0')))bad.push('no burst of plates on the break tick');}
        if(seen){const st=b.filter(q=>q.keys.some(k=>k.startsWith('scalie/'))).flatMap(q=>q.keys);if(seen<12&&!st.some(k=>k.startsWith('scalie/stagger/')))bad.push('tick +'+(seen-1)+' shows '+st[0]);seen++;}}
      if(!seen)bad.push('no hunch was broken');res.scalie={bad};}
    res.offPalette=[...colours].filter(c=>!pal.has(c));res.colours=colours.size;
    return res;
  },palette);
  const say=(k,v)=>console.log(k.padEnd(13),JSON.stringify({...v,bad:v.bad.length>4?v.bad.slice(0,4).concat('... '+v.bad.length+' in all'):v.bad}));
  for(const k of ['crocPlanted','crocWalking','clyde','phil','scalie'])say(k,out[k]);
  for(const k of ['crocPlanted','crocWalking','clyde','phil','scalie'])assert.equal(out[k].bad.length,0,k+': '+out[k].bad.slice(0,3).join(' | '));
  assert.equal(out.crocPlanted.shots,15);assert.deepEqual(out.crocPlanted.fire,['attack','attack-brace','attack-hip']);assert.deepEqual(out.crocPlanted.reload,['reload']);
  assert(out.crocWalking.shots>=10);assert(out.clyde.seq.length>=6&&out.clyde.seq.filter(q=>q[0]==='H').length>=3);
  assert.deepEqual(out.offPalette,[],'every colour drawn is in the NES table');
  // Real-time pacing with the page's own loop: a fresh page, real keys, Croc firing and reloading on the move.
  const p2=await ctx.newPage();p2.on('pageerror',e=>errors.push(e.message));await p2.goto('file://'+path.resolve('index.html'));await p2.waitForFunction(()=>!!window.render_game_to_text);
  const tap=async k=>{await p2.keyboard.down(k);await p2.waitForTimeout(70);await p2.keyboard.up(k);await p2.waitForTimeout(90);};
  await tap('Enter');await tap('Enter');await tap('ArrowRight');await tap('Enter');
  const st=()=>p2.evaluate(()=>JSON.parse(render_game_to_text()));let a=await st();assert.equal(a.mode,'play');assert.equal(a.active,'CROC');
  await p2.evaluate(()=>{window.__d=[];let l=performance.now();(function f(n){__d.push(n-l);l=n;requestAnimationFrame(f);})(l);});
  const t0=Date.now();await p2.keyboard.down('KeyZ');for(let i=0;i<10;i++){await p2.keyboard.down('ArrowRight');await p2.waitForTimeout(500);await p2.keyboard.up('ArrowRight');await p2.waitForTimeout(500);}await p2.keyboard.up('KeyZ');
  const b=await st(),wall=(Date.now()-t0)/1000,d=(await p2.evaluate(()=>__d)).slice(5).sort((x,y)=>x-y),q=f=>d[Math.floor(d.length*f)];
  const rate=(b.elapsed-a.elapsed)/wall,slow=d.filter(x=>x>25).length;
  console.log('pacing       ',JSON.stringify({seconds:+wall.toFixed(1),ticksPerSecond:+rate.toFixed(1),framesPerSecond:+(d.length/wall).toFixed(1),frameMs:{p50:+q(.5).toFixed(1),p95:+q(.95).toFixed(1),max:+d[d.length-1].toFixed(1)},over25ms:slow+'/'+d.length}));
  assert(rate>58&&rate<62,'60 Hz simulation in real time');assert(slow<=d.length*.02,'no sustained slow frames');
  assert.deepEqual(errors,[]);assert.deepEqual(net,[]);
  console.log('COMBAT 2 BROWSER PASS',JSON.stringify({colours:out.colours,offPalette:out.offPalette.length,errors:errors.length,network:net.length}));
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1);});
