// 第十二周 D05–09　候选，未经教师确认。公开留件与课堂构造。
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../prototype/'+name,import.meta.url),'utf8');
const w={addEventListener(){}}, classes={};
const ctx=vm.createContext({window:w,document:{addEventListener(){}},HTMLElement:class {querySelector(){return null;}}});
for(const f of ['data/data.js','data/w12-data.js','w12-lib.js'])vm.runInContext(read(f),ctx);
w.W12={D:w.W12_DATA,L:w.W12Lib,Through:{get:()=>({mine:{}})}};
w.Deck={esc:x=>String(x??''),DATA:w.DECK_DATA,store:{get:(_,d)=>d},pageById:id=>w.DECK_DATA.pages.find(x=>x.id===id),register:(tag,cls)=>{classes[tag]=cls;}};
vm.runInContext(read('w12-first.js'),ctx);
vm.runInContext(read('w12-dev.js').replace(/\}\)\(\);\s*$/,'window.dev={source,transcript,wrap,matches,inputs,result,delta,errors,guide,session,setup,ciNotes,runRule};})();'),ctx);
const {transcript,wrap,matches,inputs,result,delta,errors,guide,session,setup,ciNotes,runRule}=w.dev;
const pages=w.DECK_DATA.pages.slice(5,10);
const readout=(id,q)=>matches(wrap(transcript(id)),q);
test('D05–09 的锚点与总时长',()=>{
  assert.equal(pages.map(x=>x.id).join(','),'D05,D06,D07,D08,D09');
  assert.equal(pages.reduce((n,x)=>n+x.minutes,0),36);
  assert.equal(pages[3].aliases[0],'D26');
  assert.equal(pages[3].missing.join(','),'R-06,R-08');
});
for(const x of pages)test(x.id+' 各签独立渲染和原文定位',()=>{
  const c=new classes[x.component]();c.pid=x.id;c.s=c.start();
  for(let i=0;i<c.labels.length;i++){
    c.s.tab=i;
    const html=c.view();assert(html.length>100);
    assert.doesNotMatch(html,/undefined|NaN/);
    for(const m of html.matchAll(/data-do="show" data-v="([^"]+)"[^>]+data-cue="([^"]*)"/g))
      if(m[2])assert.ok(readout(m[1],m[2]).length,m[1]+' '+m[2]);
    for(const word of c.words())assert.ok(w.W12.frame.words.includes(word)&&w.W12.frame.small[word],word);
  }
});
test('甲稿全文与八问',()=>{
  const cp=transcript('cp1');
  assert.ok(cp[0].text.includes(w.W12_DATA.static.b_line_requirement));
  for(let i=1;i<=8;i++)assert(cp[i+30].text.startsWith(i+'.'));
  assert.match(cp[48].text,/两个默认假设/);
});
for(const [k,v] of guide)test('AGENTS.md '+k,()=>assert(readout('rules',v).length));
for(const [k,v] of setup)test('② '+k,()=>assert(readout('cp2',v).length));
test('跨事件命令与错误原文',()=>{
  assert.equal(readout('R-04','cargo build --locked').length,1);
  assert.equal(readout('R-04','cannot update the lock file').length,1);
  assert.equal(readout('R-04','cargo run').length,0);
  assert.equal(readout('R-04','').length,0);
  assert.equal(readout('lock','name = "regex"').length,1);
});
test('五项答齐揭示与错误判定',()=>{
  assert.equal(result(['real','real','fake','real']),null);
  assert.equal(result(['real','real','fake','real','fake']).filter(Boolean).length,5);
  assert.equal(result(Array(5).fill('real')).filter(Boolean).length,3);
});
for(const [k,,,v] of session)test('R-11 '+k,()=>assert(readout('R-11',v).length));
for(const [k,v] of ciNotes)test('配置 '+k,()=>assert(readout('ci',v).length));
test('修复行与测试行不混',()=>{
  assert.equal(delta.map(x=>x.added).join(','),'11,1');
  assert.equal(delta[0].hunks[0].lines.find(x=>x.text.includes('assert_eq!')).new,336);
  assert.equal(delta[1].hunks[0].lines.find(x=>x.kind==='add').new,200);
});
for(const [id,q] of [['cp3','noqa: BLE001'],['cp4','2 failed, 1 passed'],['cp6','Merged pull request'],['cp6b','**CI'],['R-07','不派。'],['R-07','tool.execute.before'],['R-07','Error: 已拦下'],['cp3','All checks passed!']])
  test(id+' '+q,()=>assert(readout(id,q).length));
test('钩子漏拦、换式、询问与空值',()=>{
  const cmd=inputs('ls\nrm -rf output/\nrm -r -f output/\ngit status');
  const check=(match,pattern,action,expected)=>runRule({},cmd,{match,pattern,action},(r,e)=>assert.equal(r?r.map(x=>x.bypass?'miss':x.decision).join(','):e,expected));
  check('substring','rm -rf','block','allow,block,miss,allow');
  check('regex',w.W12Lib.PRESET_RM_REGEX,'ask','allow,ask,ask,allow');
  check('substring','','ask','请填写匹配规则。');
});
test('两处遗漏，不能把帮助行算进来',()=>{
  assert.equal(errors.join(','),'217,303');
  assert.equal(readout('R-09','error[E0004]').length,2);
});
