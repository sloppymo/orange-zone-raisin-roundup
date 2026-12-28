// 20 s of holding attack against each enemy that keeps 99 hp: warnings seen, pips lost, shortest warning before a hit. node qa/tools/mash.cjs [BUILD_DIR]
const {load,stage}=require('./lib.cjs');const C=load(process.argv[2]||'.');
const BASE={'0:rotter':[12,6],'0:zed':[12,5],'0:hunter':[10,4],'0:heavy':[9,9],'0:shriek':[12,5],'0:scalie':[10,6],'1:rotter':[12,9],'1:zed':[12,9],'1:hunter':[9,9],'1:heavy':[9,9],'1:shriek':[12,6],'1:scalie':[9,6],'2:rotter':[12,6],'2:zed':[12,6],'2:hunter':[10,8],'2:heavy':[9,9],'2:shriek':[12,5],'2:scalie':[10,6],'3:rotter':[0,0],'3:zed':[4,2],'3:hunter':[9,4],'3:heavy':[9,9],'3:shriek':[6,3],'3:scalie':[10,6]};
let bad=0;
for(let w=0;w<4;w++){const row=[];for(const f of ['rotter','zed','hunter','heavy','shriek','scalie']){
  const {s,e}=stage(C,w,f,{x:300,wait:0,cycle:240,evade:f==='hunter'?2:0,inv:0,hp:99});if(f==='scalie')e.armor=12;
  let warn=0,hurt=0,pm=e.mode,cur=0,min=999,x0=s.p.x;
  for(let t=0;t<1200;t++){e.hp=99;const hp=s.roster[w].hp;C.tick(s,{attack:t%2===0});
    if(['wind','hunch'].includes(e.mode)&&e.mode!==pm){warn++;cur=e.mode==='wind'?1:0;}else if(e.mode==='wind')cur++;
    if(s.roster[w].hp<hp){hurt++;if(cur>0)min=Math.min(min,cur);}pm=e.mode;s.roster[w].hp=4;}
  const exact=BASE[w+':'+f],[bw,bh]=w===1&&C.GUN?[9,6]:exact,ok=warn>=bw&&hurt>=bh&&(min===999||min>=20);if(!ok)bad++;
  row.push(`${f} ${warn}w/${hurt}h${min<999?' min'+min:''}${ok?'':' <FLOOR '+bw+'/'+bh}${w===3?' moved '+(s.p.x-x0).toFixed(0):''}`);}
 console.log(C.ROSTER[w].name.padEnd(6),row.join(' | '));}
console.log(bad?bad+' cells below the floor':'all cells at or above the floor (d66c0b16 per cell; on Combat 2 rules Croc is held to his Alpha 1 row minimum, 9 warnings and 6 pips, as in tests/combat-knockback.test.js)');
