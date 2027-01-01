// 候选，未经教师确认。第十三周 D16–D20。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const classes={},saved={},w={addEventListener(){}};
const ctx=vm.createContext({window:w,document:{addEventListener(){},querySelector(){}},HTMLElement:class{},atob,performance});
const load=f=>vm.runInContext(fs.readFileSync(new URL('../prototype/'+f,import.meta.url),'utf8'),ctx);
for(const f of ['data','w13-data','w13-ndl','w13-aug'])load('data/'+f+'.js');
const pages=w.DECK_DATA.pages;
w.Deck={DATA:w.DECK_DATA,register:(k,c)=>classes[k]=c,pageById:id=>pages.find(p=>p.id===id),
  esc:x=>String(x??'').replaceAll('<','&lt;'),store:{get:(k,d)=>saved[k]??d,set:(k,v)=>saved[k]=v,del:k=>delete saved[k]}};
load('w13-core.js');w.W13.loadScript=load;
for(const f of ['w13-labs3','w13-labs5','w13-first','w13-labs2','w13-tuning'])load(f+'.js');
const {D,train:T}=w.W13;
function page(id,patch={}){
  const x=new classes[pages[id].component]();
  x.pid=pages[id].id;x.s={step:0,...x.start(),...patch};x.clean?.();
  x.querySelector=()=>null;x.render=()=>x.view();return x;
}
for(const f of ['w13-labs4','w13-labs1','w13-records'])load(f+'.js');
const {records:R,through}=w.W13;
for(const id of [16,17,18,19,20]){
  for(const [step,name] of pages[id].steps.entries())test('D'+id+' '+name,()=>{
    const x=page(id,{step});
    assert.ok(x.view().length>25);
    assert.doesNotMatch(x.view(),/undefined|NaN|\[object Object\]/);
    assert.ok(x.words().every(t=>w.W13.study.brief[t]&&w.DECK_DATA.glossary.categories.some(c=>c.terms.some(y=>y.term===t))));
  });
}
test('会话检查点与人核计数',()=>{
  const {events,verdicts,checks:c}=D.codex;
  assert.equal(events.length,24);assert.equal(events.filter(x=>x.review).length,3);
  assert.equal(verdicts.filter(x=>x.v==='warn').map(x=>x.cp).join(), '5');
  assert.equal(c.cp6.agent.macro_strict,c.cp6.human.macro_strict);
  assert.equal(Math.round(c.cp6.agent.macro_strict*264),232);
  assert.match(page(16,{step:4,score:1}).view(),/226\/253/);
  assert.match(page(16,{step:4,score:2}).view(),/0.029/);
});
test('按类和检查点筛选，空组不回落',()=>{
  const x=page(16,{step:1,list:1,kind:3,cpFilter:6});assert.equal(x.events().length,0);
  x.s.cpFilter=1;assert.equal(x.events().length,2);
  x.s.kind=x.s.cpFilter=0;assert.equal(x.events().length,24);
});
test('转档命中与诊断分列',()=>{
  assert.equal(D.deploy.stages.map(r=>Math.round(253*r.score)).join(),'239,239,238,215');
  assert.match(page(17,{step:2,diag:2}).view(),/236\/253/);
});
test('七个矩阵与秩、层数',()=>{
  const x=page(17,{step:4});assert.match(x.view().replaceAll(',',''),/7340032/);
  x.act('rank','3');x.act('layers','7');assert.match(x.view().replaceAll(',',''),/1835008/);
  assert.equal(x.view().includes('NaN'),false);
});
test('四幅图只取既有裁段',()=>{
  for(let i=0;i<4;i++)assert.ok(page(17,{step:3,shot:i}).view().includes(D.deploy.netron[i].src));
});
test('按书且理由否定随机，仍按书处理',()=>{
  through.set({unit:'按书',unitWhy:'不作随机划分'});
  assert.doesNotMatch(page(18,{step:1}).view(),/随机抽取可能/);
  through.set({unit:R.UNITS[3]});assert.match(page(18,{step:1}).view(),/随机抽取可能/);
});
test('原表七组、54 词均有回链',()=>{
  const g=w.DECK_DATA.glossary;
  assert.equal(g.categories.length,7);
  assert.equal(g.categories.flatMap(x=>x.terms).filter(t=>w.Deck.pageById(t.first_slide)).length,54);
});
test('本机概念错链或空组不替换',async()=>{
  const x=page(19);
  for(const terms of [[],[{term:'甲',en:'',paragraphs:['乙'],fields:{},first_slide:'D95'}]]){
    await x.importFile({name:'test.json',text:async()=>JSON.stringify({categories:[{label:'组',terms}]})});
    assert.equal(x.doc,w.DECK_DATA.glossary);assert.match(x.msg,/失败/);
  }
});
const demo={...R.TDEF,task:'测试\n```json\n{}\n```\n文本',checks:R.SELF.join('|'),where:'本机'};
test('贯穿二十项，七步各字段不重不漏，Markdown 与 JSON 都能恢复',()=>{
  assert.equal(R.STAGES.flatMap(x=>x.keys).sort().join(),Object.keys(demo).sort().join());
  assert.equal(Object.keys(demo).length,20);
  for(const text of [R.throughMd(demo),JSON.stringify({week:13,through:demo})])assert.deepEqual({...R.readRecord(text)},demo);
});
for(const [i,throughData] of [null,[],{},R.TDEF,{task:'缺字段'},{...demo,unit:2},{...demo,where:'别处'},{...demo,extra:'x'},{...demo,checks:'不存在'}].entries()){
  test('拒收无效备份 '+i,async()=>{
    through.set(demo);const x=page(20);
    await x.importFile({text:async()=>JSON.stringify({week:13,through:throughData})});
    assert.match(x.msg,/导入失败/);assert.deepEqual({...through.get()},demo);
  });
}
test('错周和无效正文不恢复',()=>{
  for(const s of [JSON.stringify({week:12,through:demo}),'# 测试','{'])assert.throws(()=>R.readRecord(s));
});
test('存储不可写不能声称导入成功，草稿保存在内存',async()=>{
  const x=page(20),f=w.Deck.store.set;
  try{
    w.Deck.store.set=()=>{};
    const t={...demo,task:'新内容'};
    await x.importFile({text:async()=>R.throughMd(t)});
    assert.match(x.msg,/导入失败/);assert.equal(through.get().task,demo.task);
    through.set(t);assert.equal(through.get().task,t.task);assert.match(x.status(),/暂存/);
  }finally{w.Deck.store.set=f;through.set(demo);}
});
test('结构图默认全宽，放大后最后一段可达底部',()=>{
  for(let shot=0;shot<4;shot++){
    const x=page(17,{step:3,shot});
    assert.ok(Number(x.view().match(/<image .*?width="([^"]+)"/)[1])<=300);
    x.act('zoom',1);x.act('block',31);
    assert.match(x.view(),/y="-6200"/);
  }
});

test('D17 放大后按实际图宽保留末格，拒绝越界和非整数',()=>{
  const end=page(17,{step:3,shot:3,zoom:1,across:8,block:31});
  assert.equal(end.s.across,8);assert.equal(end.s.block,31);
  for(const [zoom,across] of [[1,9],[1,-1],[1,4.2],[0,8]])
    assert.equal(page(17,{step:3,shot:3,zoom,across}).s.across,0);
  for(const shot of [0,1,2,3]){
    const last=Math.ceil(D.deploy.netron[shot].shown[0]*2/300)-1;
    assert.equal(page(17,{shot,zoom:1,across:last}).s.across,last);
    assert.equal(page(17,{shot,zoom:1,across:last+1}).s.across,0);
  }
});

test('D19 顶栏、正文和检索框按 Esc 都能返回，先关地图，不干扰输入法或详查',()=>{
  let boot,Deck,dialog=false,map=false;
  const host={append(){},content:{cloneNode(){}}};
  const env={window:{addEventListener:(k,f)=>{if(k==='DOMContentLoaded')boot=f;}},
    document:{addEventListener(){},getElementById:()=>host,querySelector:()=>dialog},
    customElements:{define:(k,c)=>{if(k==='deck-container')Deck=c;}},
    location:{search:''},URLSearchParams,HTMLElement:class{}};
  vm.runInNewContext(fs.readFileSync(new URL('../prototype/deck-core.js',import.meta.url),'utf8'),env);
  boot();
  const x=new Deck(),ops=[];
  Object.assign(x,{ids:['D19','D20'],cur:0,querySelector:()=>map,toggleMap:()=>ops.push('map'),
    toggleEntry:(k,t)=>ops.push([k,t].join('/'))});
  const esc=(input=false,props={})=>x.key({key:'Escape',composedPath:()=>[{matches:()=>input}],preventDefault(){},...props});
  esc();esc(true);esc(false,{composedPath:()=>[]});
  assert.deepEqual(ops,['concepts/D19','concepts/D19','concepts/D19']);
  ops.length=0;dialog=true;esc();dialog=false;
  esc(true,{isComposing:true});esc(false,{keyCode:229});esc(false,{defaultPrevented:true});
  assert.deepEqual(ops,[]);
  map=true;esc(true);map=false;x.cur=1;esc();esc(true);
  assert.deepEqual(ops,['map','map']);
  let focused=false;
  const d=new Deck();
  Object.assign(d,{ids:['D16','D19'],cur:1,returnTo:{concepts:'D16'},
    go(id){assert.equal(id,'D16');this.cur=0;},
    querySelector(q){assert.equal(q,'.deck-top [data-entry="concepts"]');return {focus(){focused=true;}};}});
  d.toggleEntry('concepts','D19');
  assert.equal(focused,true);

});

test('D16 无结果时可直接重置，回到完整记录第一条并恢复焦点',()=>{
  const x=page(16,{step:1,list:1,kind:3,cpFilter:6});
  let target;
  x.stop=()=>{};x.querySelector=q=>({focus(){target=q;}});
  assert.match(x.view(),/data-do="resetFilters"/);
  x.act('resetFilters','0');
  assert.equal(x.events().length,24);
  assert.equal(x.s.event,0);assert.equal(x.s.list,1);
  assert.equal(target,'[data-field="list"]');
  assert.doesNotMatch(x.view(),/没有同时/);
});
