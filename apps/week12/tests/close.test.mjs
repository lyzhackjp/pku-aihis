// 第十二周 D12P5 候选，未经教师确认。测试只用公开留件和构造输入。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../prototype/'+n,import.meta.url),'utf8');
const cache=new Map(),classes={},w={addEventListener(){}};
const ctx=vm.createContext({window:w,HTMLElement:class{},CustomEvent:class{},URL,setTimeout(){},
  document:{querySelector:()=>null,addEventListener(){},dispatchEvent(){}}});
for(const f of ['data/data.js','data/w12-data.js','w12-lib.js'])vm.runInContext(read(f),ctx);
const pages=w.DECK_DATA.pages;
w.Deck={DATA:w.DECK_DATA,esc:x=>String(x??''),register:(k,v)=>{classes[k]=v;},pageById:id=>pages.find(t=>t.id===id),
  store:{get:(k,v)=>cache.get(k)??v,set:(k,v)=>cache.set(k,v),del:k=>cache.delete(k)}};
for(const f of ['core','first','dev','testing','release','close']){
  let s=read('w12-'+f+'.js');
  if(f==='close')s=s.replace(/\}\)\(\);\s*$/,'window.probe={declaration,markdown,wordParts,evidence,matchWord,valid,flat,conceptParts,alias,calculate,compare,parts,outcomes,commit};})();');
  vm.runInContext(s,ctx);
}
const {declaration,markdown,wordParts,evidence,matchWord,valid,flat,conceptParts,alias,calculate,compare,parts,outcomes,commit}=w.probe;
const {Through,D,frame}=w.W12;
const make=id=>{
  const p=pages.find(x=>x.id===id),x=new classes[p.component]();
  x.pid=id;x.s=x.start();x.render=()=>{};return x;
};
test('保留课时、次序、入口',()=>{
  assert.equal(pages.map(x=>x.id).slice(20,25).join(),'D20,D29,D21,D22,D24');
  assert.equal(pages.reduce((n,p)=>n+p.minutes,0),160);
  assert.equal(pages.length,28);assert.equal(pages[20].minutes,5);
});
for(const p of pages.slice(20,25))test(p.id+' 各签与简释',()=>{
  const x=make(p.id);
  for(let i=0;i<x.labels.length;i++){
    x.s.tab=i;assert.doesNotMatch(x.view(),/undefined|NaN/);
    for(const w of x.words())assert(frame.small[w]&&frame.words.includes(w),w);
  }
});
for(let mask=0;mask<16;mask++)test('D20 引用和假设 '+mask,()=>{
  const tests=!!(mask&8),att=['prompts','commits','tests'].filter((_,i)=>mask&(1<<i));
  const d=declaration({tests,att});
  assert.equal(d.text.includes('全部通过后方才使用'),tests);
  assert.ok(!d.text.includes('三种操作系统')&&!d.text.includes('核对收藏机构'));
  for(const [i,c] of [...'一二三'].entries())assert.equal(d.text.includes('附件'+c),!!(mask&(1<<i))&&(i!==2||tests));
  assert.equal(d.includeTests,tests);assert.equal(d.input.tests?.passed??null,tests?true:null);
  assert.equal(d.input.attachments.includes('tests'),!!(tests&&(mask&4)));
  if(!tests)assert.equal(d.input.tests,null);
  assert.equal(d.input.commits.length,5);assert.match(d.example,/教学构造/);
});
const sample={kind:'w12-through/v1',mine:{stage1:'甲',cp0:'乙',cp5:'丙'},todo:'丁'};
test('D29 JSON 与 Markdown，十一栏和旧备注',()=>{
  Through.save(sample);
  assert.deepEqual(JSON.parse(JSON.stringify(Through.parse(Through.exportJson()))),sample);
  assert.match(markdown(sample),/乙[^]*丙[^]*甲[^]*丁/);
});
for(const [i,bad] of [null,[],{...sample,kind:'other'},...[[1],{},null,{cp6:'a'},{stage5:'b'},{cp2:false},{token:'x'}].filter(x=>x===null||Object.keys(x).length).map(mine=>({...sample,mine})),{...sample,todo:[]},{...sample,extra:'x'}].entries())
  test('D29 坏包不覆盖 '+i,()=>{
    Through.save(sample);assert.throws(()=>Through.importJson(JSON.stringify(bad)));assert.equal(Through.get(),sample);
  });
test('七段回放、合并先后和随机试验边界',()=>{
  const text=id=>frame.transcript(id).map(x=>x.text).join('\n');
  const all=['cp1','cp2','cp3','cp4','cp5','cp6','cp6b'].map(text);
  assert.ok(all.every(x=>x.length>100));
  for(const key of commit.slice(1))assert.ok(all.join('').includes(key));
  assert.match(all[4],/106391[^]*6 passed[^]*107431/);
  assert.match(outcomes[4],/随机[^]*两处[^]*106391[^]*定向[^]*第三处[^]*107431/);
  assert.match(outcomes[3],/未查到/);assert.match(outcomes[5],/合并后/);
});
for(let j=0;j<6;j++)test('D29 检查点 '+j,()=>{
  const x=make('D29');x.s.at=j;assert.match(x.view(),new RegExp(commit[j]||'没有提交'));
  assert.ok(D.static.checkpoints[j].pages.every(alias));
});
test('词条与异义数量，产品名包含大小写检索',()=>{
  assert.equal(D.terms.length,168);
  assert.deepEqual([0,1,2,3].map(i=>D.terms.filter(t=>matchWord(t,i,'')).length),[168,33,9,24]);
  assert(D.terms.some(t=>matchWord(t,3,'pytest')));
});
for(let i=0;i<168;i+=12)test('D21 词条完整 '+i,()=>{
  for(const t of D.terms.slice(i,i+12)){
    assert(wordParts(t).length>0,t.word);
    for(const a of t.anchors){
      assert(alias(a.page));
      const ev=evidence(a);
      if(ev.file)assert(ev.image,ev.file);
      if(ev.rec){
        const lines=frame.transcript(ev.rec);
        assert(lines.length>0);
        if(ev.cue)assert(lines.some(r=>r.text.toLowerCase().includes(ev.cue.toLowerCase())),ev.rec+' '+ev.cue);
      }
    }
  }
});
const course=w.DECK_DATA.glossary;
test('D22 原表与并入页',()=>{
  assert(valid(course));assert.equal(flat(course).length,40);
  assert.equal(alias('D23'),'D03');assert.equal(alias('D26'),'D08');
  for(const t of flat(course)){assert(alias(t.first_slide));assert.ok(conceptParts(t).length>2);}
});
for(const [i,t] of [{term:''},{fields:[]},{en:0},{formula:'否'},{fields:{other:'不显示'}},{paragraphs:[{}]},{first_slide:'D30'},{first_slide:['D01']},{paragraphs:[],fields:{}}].entries())
  test('D22 不完整词条 '+i,()=>assert(!valid({categories:[{label:'甲',terms:[{...flat(course)[0],...t}]}]})));
test('分段不损失长词、组合文字和换行',()=>{
  const s='漢𠮷あ👋 \n'.repeat(430);assert.equal(parts(s).join(''),s);
});
for(let mask=0;mask<8;mask++)test('D24 加测组合 '+mask,()=>{
  const add=[0,1,2].filter(i=>mask&(1<<i)),result=calculate(add);
  assert.equal(result.k,[22,26,24,26,23,26,25,26][mask]);
  assert.equal(result.killed.filter(Boolean).length,result.k-22);
});
test('D24 四个存活变异体实际结果',()=>{
  assert.deepEqual([0,1,2,3].map(i=>Array.from(compare(i))),[[20,'4, 0, 1, 2',8],['无法求和','空值',16],[18,'4, 0, 2, 2',16],[20,'4, 0, 1, 2',16]]);
});
