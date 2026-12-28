// Films staged encounters in real offline Chrome with the build's own core and renderer.
// node qa/tools/film.cjs BUILD_DIR OUT_DIR [scenario...]   -> OUT_DIR/<scenario>/f0000.png..., <scenario>.gif (4x, every tick at 50 fps = 0.83x speed), <scenario>.mp4 (4x, true 60 fps)
// The same staging and the same input policy are used for every build, so before/after clips differ only by the build.
const {open,fs,path}=require('./lib.cjs');const {execFileSync}=require('node:child_process');
const [,,dir,out,...want]=process.argv;
const SCENES={
  // name: [who, ticks, stage(s,C) , policy(s,C,t) -> inputs]
  'croc-planted':[1,420,`s.stashes[0].taken=s.stashes[1].taken=true;s.checkIndex=2;s.p.x=15*256+52;`,`return {attack:1};`],
  'croc-walking':[1,420,`s.stashes[0].taken=s.stashes[1].taken=true;s.checkIndex=2;s.p.x=15*256+30;`,`return {attack:1,right:t<200};`],
  'croc-heavy':[1,600,`s.stashes[0].taken=s.stashes[1].taken=true;s.checkIndex=2;s.p.x=16*256+40;`,`return {attack:1};`],
  'clyde-group':[3,480,`s.p.x=6*256+70;`,`const e=near(s);if(!e)return {};const d=(e.x-s.p.x)*s.p.face;return d>C.ROSTER[3].reach+C.TYPES[e.kind].w/2-2?{right:1}:{attack:1};`],
  'clyde-heavy':[3,600,`s.stashes[0].taken=s.stashes[1].taken=true;s.checkIndex=2;s.p.x=16*256+70;`,`const e=near(s);if(!e)return {};const d=(e.x-s.p.x)*s.p.face;return d>C.ROSTER[3].reach+C.TYPES[e.kind].w/2-2?{right:1}:{attack:1};`],
  'clyde-single':[3,150,`s.p.x=1*256+60;`,`const e=near(s);if(!e)return {};const d=(e.x-s.p.x)*s.p.face;return d>C.ROSTER[3].reach+C.TYPES[e.kind].w/2-2?{right:1}:{attack:1};`],
  'phil-throw-boss':[2,420,`arena(s);s.p.x=20*256+100;`,`return t<8?{}:{up:1,attack:t%2===0};`],
  'phil-throw-range':[2,300,`s.p.x=1*256+20;`,`return t===5?{up:1,attack:1}:t>40?{right:1,attack:near(s)&&Math.abs(near(s).x-s.p.x)<24}:{};`],
  'croc-boss':[1,900,`arena(s);s.p.x=20*256+30;`,`return {attack:1};`],
  'clyde-boss':[3,900,`arena(s);s.p.x=20*256+60;`,`const e=near(s);if(!e)return {};const d=(e.x-s.p.x)*s.p.face;return d>C.ROSTER[3].reach+14?{right:1}:{attack:1};`],
};
(async()=>{
  const g=await open(dir);fs.mkdirSync(out,{recursive:true});
  for(const name of (want.length?want:Object.keys(SCENES))){
    // tape=FILE:boss films the Scalie fight of a winning tape (from the door locking to two seconds after it falls); tape=FILE:A-B films ticks A..B.
    if(name.startsWith('tape=')){
      const [file,win]=name.slice(5).split(':'),tape=JSON.parse(fs.readFileSync(file)),label=path.basename(file,'.json')+'-'+win,fd=path.join(out,label);fs.rmSync(fd,{recursive:true,force:true});fs.mkdirSync(fd,{recursive:true});
      const r=await g.page.evaluate(([tape,win])=>{
        const C=OrangeCore,s=C.create(),cv=document.createElement('canvas');cv.width=256;cv.height=224;const cx=cv.getContext('2d');cx.imageSmoothingEnabled=false;
        const frames=[];let n=0,end=Infinity,range=win==='boss'?null:win.split('-').map(Number);
        for(const [keys,ticks] of tape.log){const i={};for(const k of keys.split('+'))if(k!=='-')i[k]=true;
          for(let j=0;j<ticks&&n<end;j++){C.tick(s,i);OrangeRender.observe(s);n++;
            const boss=s.enemies&&s.enemies.find(e=>e.kind==='scalie');
            if(win==='boss'&&boss&&!boss.alive&&end===Infinity)end=n+120;
            if(range?n>=range[0]&&n<range[1]:s.bossLocked){OrangeRender.draw(cx,s);frames.push(cv.toDataURL('image/png'));}}}
        return {frames,hp:s.roster[tape.who].hp};
      },[tape,win]);
      r.frames.forEach((u,i)=>fs.writeFileSync(path.join(fd,'f'+String(i).padStart(4,'0')+'.png'),Buffer.from(u.split(',')[1],'base64')));
      const ff=a=>execFileSync('ffmpeg',['-y','-loglevel','error',...a]);
      ff(['-framerate','50','-i',path.join(fd,'f%04d.png'),'-vf','scale=iw*4:ih*4:flags=neighbor,split[a][b];[a]palettegen=max_colors=64:stats_mode=diff[p];[b][p]paletteuse=dither=none',path.join(out,label+'.gif')]);
      ff(['-framerate','60','-i',path.join(fd,'f%04d.png'),'-vf','scale=iw*4:ih*4:flags=neighbor','-c:v','libx264','-crf','12','-pix_fmt','yuv444p',path.join(out,label+'.mp4')]);
      console.log(label,r.frames.length,'ticks, survivor hp',r.hp,'errors',g.errs.length,'net',g.reqs.length);continue;
    }
    const [who,ticks,stage,policy]=SCENES[name],fd=path.join(out,name);fs.rmSync(fd,{recursive:true,force:true});fs.mkdirSync(fd,{recursive:true});
    const r=await g.page.evaluate(([who,ticks,stage,policy])=>{
      const C=OrangeCore,s=C.newRun(who);
      const arena=s=>{s.stashes[0].taken=s.stashes[1].taken=true;s.checkIndex=2;s.bossLocked=true;};
      const near=s=>s.enemies.filter(e=>e.alive&&e.x>=s.camera&&e.x<s.camera+256&&Math.abs(e.y-s.p.y)<22).sort((a,b)=>Math.abs(a.x-s.p.x)-Math.abs(b.x-s.p.x))[0];
      new Function('s','C','arena',stage)(s,C,arena);
      s.camera=s.bossLocked?C.LEVEL-256:Math.max(0,Math.min(C.LEVEL-256,Math.round(s.p.x-105)));s.noticeT=0;s.notice='';s.safeX=s.p.x;
      const act=new Function('s','C','t','near',policy);
      const cv=document.createElement('canvas');cv.width=256;cv.height=224;const cx=cv.getContext('2d');cx.imageSmoothingEnabled=false;
      const frames=[],log=[];
      for(let t=0;t<ticks&&s.mode==='play';t++){C.tick(s,act(s,C,t,near)||{});OrangeRender.observe(s);OrangeRender.draw(cx,s);frames.push(cv.toDataURL('image/png'));
        if(s.events.length)log.push(t+':'+s.events.join(','));}
      return {frames,log,hp:s.roster[who].hp};
    },[who,ticks,stage,policy]);
    r.frames.forEach((u,i)=>fs.writeFileSync(path.join(fd,'f'+String(i).padStart(4,'0')+'.png'),Buffer.from(u.split(',')[1],'base64')));
    fs.writeFileSync(path.join(out,name+'.events.txt'),r.log.join('\n')+'\n');
    const ff=a=>execFileSync('ffmpeg',['-y','-loglevel','error',...a]);
    ff(['-framerate','50','-i',path.join(fd,'f%04d.png'),'-vf','scale=iw*4:ih*4:flags=neighbor,split[a][b];[a]palettegen=max_colors=64:stats_mode=diff[p];[b][p]paletteuse=dither=none',path.join(out,name+'.gif')]);
    ff(['-framerate','60','-i',path.join(fd,'f%04d.png'),'-vf','scale=iw*4:ih*4:flags=neighbor','-c:v','libx264','-crf','12','-pix_fmt','yuv444p',path.join(out,name+'.mp4')]);
    console.log(name,r.frames.length,'ticks, survivor hp',r.hp,'errors',g.errs.length,'net',g.reqs.length);
  }
  await g.b.close();
})().catch(e=>{console.error(e);process.exit(1);});
