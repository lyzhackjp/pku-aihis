// 候选，未经教师确认。只用公开数据与教学构造。
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const classes={},memo=new Map();
const ctx=vm.createContext({setTimeout,performance,document:{addEventListener(){},querySelectorAll(){return[]},dispatchEvent(){}},HTMLElement:class{},CustomEvent:class{},
  window:{addEventListener(){},Deck:{get DATA(){return ctx.window.DECK_DATA;},store:{get:(k,d)=>memo.get(k)??d,set:(k,v)=>memo.set(k,v)},register:(tag,cls)=>classes[tag]=cls,esc:x=>String(x??'').replaceAll('<','&lt;')}}});
const src=k=>readFileSync(new URL('../prototype/'+k,import.meta.url),'utf8');
for(const script of ['data/data','data/public/week08-public-pack','week08-core','week08-labs','opening-data','opening','week08-labs2','week08-d18','week08-labs4','evidence','closing'])
  vm.runInContext(src(script+'.js'),ctx);
const {W8:W,W8Closing:C,DECK_DATA:data}=ctx.window;
await W.Pack.loadPublic();
const m=W.Mat.get('cbdb-wanggui-excerpt'), list=C.sources(m),doc=data.glossary;
function make(tag='readback-through'){
  const x=new classes[tag]();
  x.s={...x.initial};x.doc=doc;x.cache=new Map();x.render=()=>{};x.querySelector=()=>null;
  return x;
}
for(const [i,tag] of [[23,'readback-through'],[24,'hero-end8'],[25,'concept-table']]){
  const x=make(tag);
  test(tag+' 课时、标签、背景词',()=>{
    assert.equal(data.pages[i].minutes,[15,5,0][i-23]);
    assert.equal(data.pages[i].steps.join('/'),x.tabs.join('/'));
    for(const word of x.terms)assert.ok(C.flatten(doc).some(t=>word===t.term));
  });
  for(const [j,t] of x.tabs.entries())test(tag+' · '+t,()=>{
    x.s.tab=String(j);
    assert.doesNotMatch(x.view(t),/undefined|NaN|<script/);
  });
}
test('公开节录与 D01 共享算法，按有效行比较，点数包括王珪',()=>{
  const {all,g}=C.pair(m);
  assert.deepEqual([all.records,all.nodes.length,g.records,g.nodes.length],[30,26,24,20]);
  assert.equal(C.pair({edges:[{s:'x',t:'x'},{s:'',t:'a'}]}).all.records,0);
});
test('练习一按原始空行定位，练习二只补纪年',()=>{
  assert.equal(list.length,26);assert.equal(Array.from(list[0].text).length,793);
  assert.equal(list[1].text.replace('嘉祐三年',''),W.Mat.text('practice2').text);
  assert.match(list[1].ref,/06049130 第 105 幅/);
  assert.ok(list.slice(2).every(p=>p.ref.includes('出处栏')&&p.text!=='[n/a]'));
});
test('切换自用边表不借用王珪的引文，换回后还原本表批注',()=>{
  const x=make();x.view('回读');x.update('pick');x.update('pick');
  assert.equal(x.s.picks.length,1);x.s.picks[0].note='录文';
  x.update('mat','toy7');assert.equal(x.s.picks.length,0);assert.match(x.view('回读'),/没有可读/);
  x.update('mat',m.id);assert.equal(x.s.picks[0].note,'录文');
  const alt={id:'sample',edges:[{s:'甲',t:'乙',ref:'构造例'}]};
  assert.equal(C.sources(alt).length,1);assert.doesNotMatch(C.sources(alt)[0].ref,/CBDB/);
});
function fixture(){
  const s={...C.blank(m.id),s1a:'a|b',s1b:'乙',judge:'史实',sentence:'尚未查证',pattern:'为何重复？',picks:list.slice(0,3),source:'1',part:1,stage:'source'};
  return JSON.parse(JSON.stringify(C.snapshot(s,m)));
}
test('Markdown 保留末句、位置和表名，转义表格边界',()=>{
  const raw=C.markdown(C.decode(fixture()),m);
  for(const v of ['a&#124;b','珪薦俞充帥慶','已得聖旨','嘉祐三年','原文三','-excerpt','还缺什么材料'])assert.ok(raw.includes(v));
});
test('重算勾选和回读段落，不依导入的标志',()=>{
  const s=C.decode({...fixture(),done:{readback:true}});
  assert.equal(s.tab,'2');assert.equal(s.part,1);
  assert.equal(s.done.source,true);assert.equal(s.done.readback,false);
  assert.equal(C.progress({...s,s1a:'  '}).scale,false);
});
for(const [k,v] of Object.entries({s1a:1,pattern:[],judge:'任意',mat:'cbdb-wanggui',count:97,stage:'other',part:50,picks:[null],source:'99',title:'假表'}))
  test('恢复前拒绝错误字段 '+k,()=>{
    const x=make();x.s.pattern='原值';
    assert.throws(()=>x.import({...fixture(),[k]:v}));assert.equal(x.s.pattern,'原值');
  });
test('坏引文、重复摘录不能计入三条',()=>{
  const j=fixture();j.picks[0].text+='添字';assert.throws(()=>C.decode(j));
  j.picks[0]=j.picks[1];assert.throws(()=>C.decode(j));
});
test('旧摘录只允许补纪年，保留批注',()=>{
  const j=fixture();j.format='w8-readback/v1';j.picks[1].text=W.Mat.text('practice2').text;
  j.picks[1].note='重读';const p=C.decode(j).picks[1];
  assert.match(p.text,/嘉祐三年/);assert.equal(p.note,'重读');
});
test('读完全部 34 条、三式与首见页，核 Markdown 与 JSON',()=>{
  const terms=C.flatten(C.validate(doc));
  assert.equal(terms.length,34);assert.equal(terms.filter(t=>t.formula).length,3);
  for(const t of terms){
    assert.equal(t.first_slide,data.pages.find(p=>p.concepts.includes(t.term)).id);
    assert.ok(C.sections(t).every(p=>Array.from(p.text).length<=85));
  }
  const core=src('deck-core.js');
  const parse=vm.runInNewContext('(()=>{'+core.slice(core.indexOf('const FIELD_LABEL'),core.indexOf('  const registry'))+';return parseConceptMd})()');
  const md=readFileSync(new URL('../../../docs/week08/concepts.md',import.meta.url),'utf8');
  assert.equal(C.flatten(C.validate(parse(md))).length,34);
});
test('英文、释文、分组、无结果',()=>{
  assert.equal(C.search(doc,{q:'Density'})[0].term,'密度');
  assert.ok(C.search(doc,{q:'最短路径'}).length);
  assert.equal(C.search(doc,{q:'密度',category:doc.categories[0].label}).length,0);
  assert.equal(C.search(doc,{q:'zz-nomatch'}).length,0);
});
test('空表、错链与坏段落均拒绝',()=>{
  assert.throws(()=>C.validate({categories:[]}));
  for(const bad of [{first_slide:'D98'},{paragraphs:[null]},{fields:[]}])
    assert.throws(()=>C.validate({categories:[{label:'组',terms:[{...C.flatten(doc)[0],...bad}]}]}));
});

test('判断的核对出处按钮不跟着进度改名',()=>{
  const x=make(),tab={dataset:{v:'2'}},link={dataset:{v:'2'},textContent:'核对出处'};
  x.querySelectorAll=sel=>sel.includes('[aria-pressed]')?[tab]:[tab,link];
  x.s.done={source:true};x.markSteps();
  assert.equal(tab.textContent,'回读 ✓');assert.equal(link.textContent,'核对出处');
});
test('有查阅来路时 Esc 优先返回，遇到弹窗、输入法和地图不抢键',()=>{
  const core=src('deck-core.js');
  const key=vm.runInContext('({'+core.slice(core.indexOf('    key(e) {'),core.indexOf('    presenter() {'))+'}).key',ctx);
  let returns=0,maps=0,open=false,modal=false;
  ctx.document.querySelector=()=>modal;
  const shell={querySelector:sel=>sel==='.overview'?open:{click:()=>returns++},toggleMap:()=>maps++};
  const ev={key:'Escape',preventDefault(){},composedPath:()=>[]};
  key.call(shell,ev);key.call(shell,{...ev,isComposing:true});
  modal=true;key.call(shell,ev);modal=false;open=true;key.call(shell,ev);
  assert.deepEqual([returns,maps],[1,1]);
});
test('导入稿缺少所查词时不擅自换作另一词',()=>{
  const x=make('concept-table');x.save=()=>{};
  x.doc={categories:[{label:'测试',terms:[C.flatten(doc)[0]]}]};
  x.lookup('时序网络');assert.match(x.results(),/没有匹配/);
});

test('旧备份仅补墓志出处中的篇题，若改动题名、卷次或原文则拒绝',()=>{
  const j=fixture(),p=j.picks[1];
  p.ref=p.ref.replace('《丹陽郡夫人李氏墓誌銘》','');p.note='核对亲属关系';
  const migrated=C.decode(j);
  assert.equal(migrated.picks[1].ref,list[1].ref);
  assert.equal(migrated.picks[1].note,p.note);
  for (const key of ['title','ref','text']){
    const invalid=structuredClone(j);invalid.picks[1][key]+='有改';
    assert.throws(()=>C.decode(invalid));
  }
  assert.equal(C.decode(C.snapshot(migrated,m)).picks[1].ref,list[1].ref);
});

test('直达“度”不能借用“密度”及其首见页，手动检索可以',()=>{
  const x=make('concept-table');x.save=()=>{};
  const density=C.flatten(doc).find(t=>t.term==='密度');
  x.doc={categories:[{label:'网络',terms:[density]}]};
  x.lookup('度');
  assert.match(x.results(),/没有匹配/);assert.doesNotMatch(x.results(),/D11/);
  const result={};x.querySelector=()=>result;
  x.filter({value:'度'});assert.match(result.innerHTML,/密度/);assert.match(result.innerHTML,/D11/);
});
test('从首见页反复进入概念表，逐层恢复分组、词条、查询与段落',()=>{
  const x=make('concept-table');x.save=()=>{};
  x.s={...x.initial,category:'第三组：网络分析',q:'Density',word:'密度',part:1};
  const restoreDensity=x.rememberLookup();
  x.lookup('度分布');x.s.part=3;
  const restoreDistribution=x.rememberLookup();
  x.lookup('度');assert.equal(C.search(doc,x.s).length,1);
  restoreDistribution();assert.equal(x.s.word,'度分布');assert.equal(x.s.part,3);
  restoreDensity();
  assert.deepEqual([x.s.q,x.s.category,x.s.word,x.s.part,x.s.exact],['Density','第三组：网络分析','密度',1,false]);
  assert.match(x.results(),/D11/);assert.match(x.results(),/2 \/ 8/);
  x.doc={categories:[]};x.s={...x.initial};restoreDensity();assert.equal(x.s.word,'');
});
test('清空查询按原表次序，不优先显示英文名空白项',()=>{
  assert.equal(C.search(doc,{q:''})[0].term,doc.categories[0].terms[0].term);
});
