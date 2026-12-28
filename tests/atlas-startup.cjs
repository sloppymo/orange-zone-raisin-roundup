// Run from the game root. Fault injection is limited to a temporary offline copy.
const assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require(process.env.HOME+"/.codex/skills/develop-web-game/node_modules/playwright");
const root=fs.mkdtempSync(path.join(os.tmpdir(),"oz-atlas-"));
const html=fs.readFileSync("index.html","utf8");
const bad='"data:image/png;base64,iVBORw0KGgo="';
async function test(browser,script,damaged=false){
  fs.writeFileSync(path.join(root,"index.html"),html.replace('<script src="src/scenery.js">','<script>'+script+'</script><script src="src/scenery.js">'));
  const page=await browser.newPage({offline:true});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(!/^(file|data|blob):/.test(r.url()))errors.push(r.url());});
  try{
    await page.goto(pathToFileURL(path.join(root,"index.html")).href);
    await page.waitForFunction(()=>typeof window.advanceTime==="function"||
      document.querySelector("canvas").getContext("2d").getImageData(0,80,256,60).data.some((v,i)=>i%4!==3&&v),null,{timeout:3000});
    if(damaged){
      assert.equal(await page.evaluate(()=>typeof window.advanceTime),"undefined");
      assert.equal(await page.evaluate(()=>OrangeRender.ready),false);
      assert.deepEqual(errors,[]);
      return;
    }
    const frames=await page.evaluate(()=>{
      advanceTime(0);
      const c=document.querySelector("canvas"),ctx=c.getContext("2d"),pictures=[c.toDataURL()];
      for(let j=0;j<3;j++){
        dispatchEvent(new KeyboardEvent("keydown",{code:"Enter"}));advanceTime(17);
        dispatchEvent(new KeyboardEvent("keyup",{code:"Enter"}));advanceTime(17);
        pictures.push(c.toDataURL());
      }
      if(JSON.parse(render_game_to_text()).mode!=="play")throw Error("Could not deploy");
      const s=OrangeCore.newRun(1);
      s.enemies[0].x=74;OrangeCore.tick(s,{attack:true});OrangeRender.observe(s);OrangeRender.draw(ctx,s);
      pictures.push(c.toDataURL());
      return pictures;
    });
    assert.deepEqual(errors,[]);
    return frames;
  }finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:"/usr/bin/google-chrome",args:["--mute-audio"]});
  try{
    for(const dir of ["assets","src"])fs.cpSync(dir,path.join(root,dir),{recursive:true});
    const clean=await test(browser,"");
    require("../assets/oz-art.js");require("../assets/oz-scenery.js");
    for(const name of Object.keys(OZ_ART.sheets)){
      const pics=await test(browser,'OZ_ART.sheets.'+name+'='+bad);
      if(OZ_ART.recovery[name])assert.deepEqual(pics,clean,name);
      console.log(name,OZ_ART.recovery[name]?"recovered, five matching pictures":"play reached");
    }
    assert.deepEqual(await test(browser,"Image.prototype.decode=()=>Promise.reject(Error('test'))"),clean);
    assert.deepEqual(await test(browser,"for(const n of Object.keys(OZ_ART.recovery))delete OZ_ART.sheets[n]"),clean);
    for(const expr of ["u.slice(0,22+4*Math.floor((u.length-22)/8))","u.slice(0,100)+'!'+u.slice(101)"]){
      const fault="for(const n of Object.keys(OZ_ART.recovery)){const u=OZ_ART.sheets[n];OZ_ART.sheets[n]="+expr+";}";
      assert.deepEqual(await test(browser,fault),clean);
    }
    await test(browser,"delete OZ_ART.states",true);
    await test(browser,"OZ_ART.sheets.enemies=OZ_ART.recovery.enemies="+bad,true);
    console.log("PASS truncated and same-length corrupt sprites, rejected decodes, six missing primaries and visible double-failure notice");
  }finally{await browser.close();fs.rmSync(root,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
