// Winning input tapes, replayed through the core with inputs only. Browser replays are separate (qa/browser-replays.cjs).
//  - qa/replays/win-*.json           Combat 2 tapes, made by qa/tools/make-tapes.sh. Must win with default controls and with early-jump on.
//  - qa/replays/alpha-1/win-*.json   The sealed Alpha 1 tapes, kept as baseline evidence. Combat 2 changes the rules they were
//                                    recorded under, so they are replayed against the alpha-1 core taken from git, not this one.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
function replay(C,file,early){
 const tap=JSON.parse(fs.readFileSync(file)),s=C.create();let count=0;
 for(const [keys,ticks] of tap.log){const i={};for(const k of keys.split('+'))if(k!=='-')i[k]=true;if(early)i.early=true;for(let n=0;n<ticks;n++){C.tick(s,i);count++;}}
 return {s,count,tap};
}
const C=require('../src/core.js'),NAMES=['DIEGO','CROC','PHIL','CLYDE'];
for(const early of [false,true])for(const name of NAMES){
 const {s,count,tap}=replay(C,path.join(__dirname,'replays','win-'+name+'.json'),early);
 assert.equal(s.mode,'victory',name);assert(s.stashes.every(x=>x.taken),name+' stashes');assert(!s.enemies.find(e=>e.kind==='scalie').alive,name+' boss');
 assert.equal(count,tap.frames);assert.equal(C.ROSTER[tap.who].name,name);
 assert(s.roster.every((r,i)=>i===tap.who||!r.dead&&r.hp===C.ROSTER[i].hp),name+' won alone, nobody else was used');
 console.log(name, early?'early-jump on':'default',count,'ticks, victory, 3/3 stashes');
}
// Baseline evidence: the old tapes still describe Alpha 1 exactly.
let alpha;
try{
 const src=execFileSync('git',['-C',path.join(__dirname,'..'),'show','alpha-1:src/core.js'],{encoding:'utf8',stdio:['ignore','pipe','ignore']});
 const tmp=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'oz-alpha1-')),'core.js');fs.writeFileSync(tmp,src);alpha=require(tmp);fs.rmSync(path.dirname(tmp),{recursive:true,force:true});
}catch{console.log('alpha-1 tag not available here: baseline tapes not replayed');}
if(alpha){
 const sealed={DIEGO:4754,CROC:11360,PHIL:5603,CLYDE:7256};
 for(const name of NAMES){
  const {s,count}=replay(alpha,path.join(__dirname,'replays','alpha-1','win-'+name+'.json'),false);
  assert.equal(s.mode,'victory',name+' baseline');assert.equal(count,sealed[name]);
  const now=replay(C,path.join(__dirname,'replays','alpha-1','win-'+name+'.json'),false).s;
  console.log(name,'alpha-1 tape on alpha-1 rules',count,'ticks, victory | same tape on Combat 2 rules:',now.mode==='victory'?'still wins':'no longer applies (rules changed)');
 }
}
