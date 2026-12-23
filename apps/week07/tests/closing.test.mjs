// 候选，未经教师确认。按现有脚本装入顺序运行，课堂包仅作自选本机验证。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read = file => readFileSync(new URL('../prototype/'+file,import.meta.url),'utf8');
const config=JSON.parse(read('deck.config.json'));
const data=JSON.parse(read('../../../docs/week07/page-map.json'));
// 沿用真实脚本，视口与操作另用浏览器验收。
class DOMParser {parseFromString(){return {querySelector(){return null}}}}
const storage=new Map(), ctors={}, events={};
const document={
  addEventListener(){},querySelectorAll(){return []},querySelector(){return null},
  dispatchEvent(){},getElementById(){return {append(){},content:{cloneNode(){}}}}
};
const ctx=vm.createContext({
  document, DOMParser, HTMLElement:class {}, customElements:{define(k,c){ctors[k]=c;}},
  CustomEvent:class {},structuredClone,URLSearchParams,location:{hash:'',search:''},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  addEventListener(k,f){(events[k]??=[]).push(f);}
});
ctx.window=ctx;
for(const filename of ['data/data.js','data/public/week07-public-pack.js',...config.scripts])
  vm.runInContext(read(filename),ctx,{filename});
events.DOMContentLoaded[0]();
const {Pack,Evidence}=ctx.W7;
await Pack.loadPublic();
const pub=Pack.get();
function view(n,s={}) {
  storage.clear();
  const localName=config.bodies['D'+n];
  const el=new ctors[localName]();
  Object.assign(el,{localName,addEventListener(){},setAttribute(){},classList:{add(){}},querySelectorAll(){return []},querySelector(){return null}});
  el.connectedCallback();Object.assign(el.s,s);el.render();
  return el;
}
const C=ctx.W7Closing;
const has=(el,...xs)=>xs.forEach(x=>assert.ok(el.innerHTML.includes(x),x));
for(let n=27;n<=31;n++){
  test('D'+n+' 页表、讲者备注与演示一致',()=>{
    const page=data.find(x=>x.id==='D'+n);
    assert.equal(page.status,'implemented');
    assert.equal(JSON.stringify(page),JSON.stringify(ctx.DECK_DATA.pages.find(x=>x.id===page.id)));
    for(const t of Object.values(page.notes))assert.ok(read('index.html').split('slide-id="'+page.id+'"')[1].split('</deck-slide>')[0].includes(t));
    assert.equal(view(n).key,'w7-d'+n);
  });
  if(n!==31)test('D'+n+' 简释可换词和收回',()=>{
    const e=view(n);
    for(const t of ctx.W7Folio.words[n]){e.act('word:'+t);has(e,'完整词条');}
    e.act('word:'+e.s.word);has(e,'查概念');
  });
}
test('D27 对照 27 条保存输出，严格与宽松并列',()=>{
  const e=view(27);has(e,'27 条一致','6 / 27 = 0.22','14 / 27 = 0.52');
  e.act('try:19');e.change('verdict','correct');has(e,'7 / 27','15 / 27');
  e.act('tab:math');e.act('mode:lenient');has(e,'15 / 18','0.67');e.act('reset');has(e,'14 / 17','0.64');
  e.act('tab:study');has(e,'109','525');
});
test('D27 等数量替换一个人名不能称逐条相符',()=>{
  const m=pub.teach.extract.songshi_wanggui_excerpt__B.recovered.mentions.find(m=>m.entity_type==='人物');
  const old=m.surface;try{m.surface='异文';has(view(27),'缺失或有异');}finally{m.surface=old;}
});
test('D27 无命中且只有遗漏，F1 为 0',()=>{
  const a=C.score(Array(27).fill('spurious'));assert.equal(a.gold,3);assert.equal(a.methods[1].f,0);
});
for(const [u,v] of [[15,49],[41,54]])test('D28 乙组同文相反判断 '+u+'、'+v,()=>{
  const e=view(28);e.change('mat','dnsr');e.act('tab:err');
  const list=C.outputs(pub,'dnsr');assert.equal(list.length,54);assert.equal(list[u-1].title,list[v-1].title);
  for(const k of [u,v]){e.change('output',String(k-1));e.change('error','时地冲突');e.change('fix','处理'+k);}
  e.act('tab:tf');
  for(const k of [u,v]){
    e.change('conflict',String(k-1));e.change('answer',k===u?'真冲突：回原文':'伪冲突：注明换算或称呼');e.change('why','据'+k);
  }
  const state=ctx.Deck.store.get(e.key);
  for(const fmt of ['csv','md']){
    const t=C.report(state,list,[],fmt);
    assert.ok(t.includes('"处理'+u+'","真冲突：回原文","据'+u+'"'));
    assert.ok(t.includes('"处理'+v+'","伪冲突：注明换算或称呼","据'+v+'"'));
  }
  e.act('tab:err');e.change('error','');e.change('error','链接错');
  assert.equal(C.marked(e.s,list)[1].answer,'未判');
  e.change('mat','songshi');assert.equal(C.outputs(pub,'songshi').length,94);has(e,'标错误 0');
});
test('D28 豐國条分列，九类各带处理办法',()=>{
  const e=view(28);e.change('mat','dnsr');e.act('toy');has(e,'NDLOCR','目验');
  e.act('tab:err');for(const type of ctx.W7L.ERRTYPES){e.change('error',type);has(e,'处理办法');}
  e.act('tab:save');has(e,'勘误 CSV','完整报告');
});
test('D28 D30 共用 D05 八列，隔离两种材料',()=>{
  const e=view(28);e.act('table');e.act('new');e.change('value','<原句>');
  has(e,'&lt;原句&gt;');assert.equal(Evidence.rows('songshi')[1].text,'<原句>');assert.equal(Evidence.rows('dnsr').length,1);
});
test('D29 四个回链',()=>{
  const e=view(29);['D05','D12','D18','D25'].forEach((id,i)=>{e.act('step:'+i);has(e,'jump:'+id);});
});
test('D30 一句一行、写入规范值、标错和六阶段自查互不冒充',()=>{
  const e=view(30);e.act('add');e.act('add');assert.equal(Evidence.rows('dnsr').length,2);
  e.change('stage','name');e.change('orig','足利義尹');e.act('done');
  e.change('stage','link');e.change('link','NDL 典拠 001247822');
  e.change('stage','date');e.change('calendar','0');has(e,'1071-01-14');
  e.change('stage','extract');has(e,'227 字符');e.act('live');has(e,'lock-input','dnsr_ref');e.act('live');
  e.change('stage','check');e.change('mark','链接错');e.change('mark','');assert.ok(!e.s.done['dnsr:check']);
  for(const k of ['link','date','extract','check']){e.change('stage',k);e.act('done');}
  has(e,'✓拆得开','✓认得准','✓对得上','✓查得回');
  e.change('mat','songshi');has(e,'○拆得开');e.change('stage','extract');has(e,'788 字符');
});
test('D30 自带原文要求出处，竖线和换行不得截断',()=>{
  const e=view(30);e.change('mat','mine');e.change('paste','甲|乙。\n丙。');e.act('use');has(e,'同时填写');
  e.change('loc','教学用例');e.act('use');e.act('add');assert.equal(Evidence.rows('mine')[0].text,'甲|乙。');
  e.change('stage','extract');has(e,'没有预存');e.act('live');has(e,'d30-mine');
});
function sample(){
  const e=view(30);e.act('add');e.change('stage','check');e.change('mark','无据');e.act('done');e.change('q','依据？');
  return [e,C.snapshot(e.s)];
}
test('D30 问题、行、错误、阶段回读与撤销替换',async()=>{
  const [e,b]=sample(),file={text:async()=>JSON.stringify(b)};
  e.change('q','新问题');e.change('mark','');e.act('tab:save');
  await e.load(file);has(e,'确认替换');e.act('cancel');assert.equal(e.s.q,'新问题');
  await e.load(file);e.act('apply');assert.equal(JSON.stringify(C.snapshot(e.s)),JSON.stringify(b));
});
for(const [key,v] of Object.entries({version:9,material:'mine',stage:'abc',done:['other'],tab:'unknown',row:500,calendar:-1,rows:[{text:5}],question:null,source:{}})){
  test('D30 拒绝异常字段 '+key,async()=>{
    const [e,b]=sample();e.act('tab:save');const old=JSON.stringify(C.snapshot(e.s));
    await e.load({text:async()=>JSON.stringify({...b,[key]:v})});
    assert.ok(!e.pending);has(e,'原表保留');assert.equal(JSON.stringify(C.snapshot(e.s)),old);
  });
}
test('D30 异步读回时换材料阻止旧表写入',async()=>{
  const [e,b]=sample();e.act('tab:save');const t=e.load({text:async()=>JSON.stringify(b)});
  e.change('mat','songshi');await t;assert.ok(!e.pending);
});
test('D31 五组 30 词的逐段内容与首见',()=>{
  const e=view(31);
  for(const t of ctx.DECK_DATA.glossary.categories.flatMap(c=>c.terms)){
    e.change('term',t.term);has(e,t.term,'jump:'+t.first_slide);
    const key='dict'+t.term;for(let i=0;i<e.totals[key];i++)e.act('next:'+key);
    assert.equal(e.s.pos[key],0);
  }
});
test('D31 英文检索、F1 公式、空检索与往周索引',()=>{
  const e=view(31);e.change('q','F1 score');has(e,'首见 D27');e.act('next:dictF1');e.act('next:dictF1');e.act('next:dictF1');has(e,'2 · P · R');
  e.change('q','xxyyzz');has(e,'没有匹配');e.act('clear');e.change('group','earlier');has(e,'前讲索引');
});

test('四个查词栏在收词后显示实际出处',()=>{
  for(const [n,t] of [[27,'卷三一二'],[28,'保存输出'],[29,'讲义结语'],[30,'阶段勾选']]){
    const e=view(n);has(e,t);assert.ok(!e.innerHTML.includes('[object Object]'));
  }
});

test('D28 装配移位后倒计时仍逐秒更新，反复切页只有一个计时器',()=>{
  const timers=new Map(),node={};let id=0;
  ctx.setInterval=(fn,ms)=>{assert.equal(ms,1000);timers.set(++id,fn);return id;};
  ctx.clearInterval=k=>timers.delete(k);
  try{
    const e=view(28);
    e.querySelector=sel=>sel==='.clock'?node:null;
    e.act('clock');e.disconnectedCallback();
    assert.equal(timers.size,0);
    e.connectedCallback();e.onShow();e.onShow();
    assert.equal(timers.size,1);
    e.s.t0=Date.now()-7000;
    timers.values().next().value();
    assert.equal(node.textContent,'14:53');
    e.disconnectedCallback();assert.equal(timers.size,0);
  }finally{delete ctx.setInterval;delete ctx.clearInterval;}
});

test('D27 部分改错误只降分子，改成多出才从推算分母减一',()=>{
  const e=view(27);e.change('item','9');e.change('verdict','wrong');
  e.act('tab:math');e.act('mode:lenient');
  has(e,'13 / 17','0.59','只有改入或改出“多出”时');
  e.act('tab:judge');e.change('verdict','spurious');e.act('tab:math');
  has(e,'13 / 16');
});

test('D31 查 D28 再查 D05，逐层回到原词段落和触发按钮',()=>{
  const dic=view(31),lab=view(28),nav=[],focus=[];
  const mock={mat:'songshi',s:{},save(){}};
  const d={ids:['D31','D28','D05'],cur:0,go(id){this.cur=this.ids.indexOf(id);},
    querySelector(k){return k==='.deck-nav'?{append(b){nav.push(b);}}:k==='.cl-return'?nav[0]:{};}};
  const get=document.querySelector;
  document.querySelector=k=>k==='deck-container'?d:mock;
  document.createElement=()=>({style:{},focus(){},remove(){nav.splice(nav.indexOf(this),1);}});
  ctx.MutationObserver=class {observe(){} disconnect(){}};
  try{
    dic.change('term','判断等级');dic.act('next:dict判断等级');has(dic,'首见 D28');
    for(const [e,op] of [[dic,'jump:D28'],[lab,'jump:D05']]){
      e.querySelectorAll=()=>[{dataset:{op},focus(){focus.push(op);}}];
      e.act(op);
    }
    assert.equal(nav.length,1);assert.equal(nav[0].textContent,'回 D28');
    nav[0].onclick();assert.equal(d.cur,1);assert.equal(nav[0]?.textContent,'回 D31');
    nav[0].onclick();assert.equal(d.cur,0);assert.equal(nav.length,0);
    assert.deepEqual(focus,['jump:D05','jump:D28']);
    assert.equal(dic.s.term,'判断等级');assert.equal(dic.s.pos['dict判断等级'],1);
  }finally{document.querySelector=get;delete document.createElement;delete ctx.MutationObserver;}
});
