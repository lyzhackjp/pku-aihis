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
const act=(el,op)=>el.act({dataset:{op}});
const keys=(e,values)=>values.forEach(v=>assert.ok(e.innerHTML.includes(v),String(v)));
const set=(e,k,value)=>e.update({tagName:'SELECT',dataset:{k},value});
for(const n of [17,18,19,20,21])test('D'+n+' 原号、查词与收回',()=>{
  const e=view(n);keys(e,['op-foot','D'+n,'查概念']);
  for(const t of ctx.W7Folio.words[n]){
    act(e,'word:'+t);keys(e,['完整词条']);act(e,'word:'+t);keys(e,['查概念']);
  }
  assert.equal(e.key,'w7-d'+n);
});
for(const n of [17,18,19,20,21])test('D'+n+' 新页表与讲者备注同源',()=>{
  const page=data.find(x=>x.id==='D'+n);
  assert.equal(page.status,'implemented');
  assert.equal(JSON.stringify(page),JSON.stringify(ctx.DECK_DATA.pages.find(x=>x.id===page.id)));
  for(const note of Object.values(page.notes))assert.ok(read('index.html').split('slide-id="'+page.id+'"')[1].split('</deck-slide>')[0].includes(note));
});
test('县报两处位置来自全文，解释不补写',()=>{
  const e=view(17);keys(e,['[390, 403)','[2089, 2113)','ADSMOND','Putnam county']);
  act(e,'tab:full');const places=[...e.innerHTML.matchAll(/data-op="offset:(\d+)"[^>]*>定位/g)];
  assert.equal(places.length,2);
  act(e,'offset:'+places[0][1]);keys(e,['<mark>Putnam county</mark>']);
  act(e,'offset:'+places[1][1]);keys(e,['<mark>W. G. ADSMOND. Co. Agent</mark>']);
  act(e,'tab:choose');act(e,'at:FALSE');act(e,'tab:compare');keys(e,['先选完']);
  act(e,'isAt:TRUE');set(e,'why','  ');act(e,'tab:compare');keys(e,['补写判断']);
  set(e,'why','据署名');act(e,'tab:compare');keys(e,['两项解释均为空','PROBABLE','据署名']);
  act(e,'tab:count');keys(e,['152 / 307','49.5%','155 对']);
});
test('现场统计随训练对改变，缺原文时可换材料',()=>{
  const d=pub.hipe.docs[0],q=d.sampled_pairs[0],t=d.text;
  try{d.sampled_pairs.push({...q,at:'FALSE'});keys(view(17,{tab:'count'}),['153 / 308']);
    d.text='';const e=view(17);keys(e,['未找到']);act(e,'ex:tsuneyo');keys(e,['武衞']);
  }finally{d.text=t;d.sampled_pairs.pop();}
});
test('三个判断与理由互不覆盖，原稿可恢复',()=>{
  const e=view(17);
  for(const k of ['tsuneyo','songshi','hipe']){
    act(e,'ex:'+k);act(e,'tab:choose');act(e,'at:TRUE');
    if(k==='hipe')act(e,'isAt:FALSE');
    set(e,'why',k+'<原句>');
  }
  for(const k of ['tsuneyo','songshi','hipe']){
    act(e,'ex:'+k);act(e,'tab:compare');keys(e,[k+'&lt;原句&gt;',k==='hipe'?'标注者':'讲义']);
  }
});
test('换历与时间线、缺包、公开三卷及小注',()=>{
  const e=view(18);keys(e,['1071-01-14','丁卯']);act(e,'cal:greg');keys(e,['1071-01-20']);
  act(e,'tab:record');keys(e,['导入课堂包']);
  for(const [k,t] of [[0,'兼工部'],[1,'兼權工部'],[2,'八月沈介論珪'],[3,'王圭卒']]){
    act(e,'vol:'+k);keys(e,[t]);act(e,'raw');keys(e,['源文节录',k===3?'王圭':k===2?'八月沈介論珪':'王珪']);
  }
  for(const [k,v] of [[0,0],[1,3],[2,2]]){
    act(e,'tab:case');act(e,'point:'+k);keys(e,['1158—1160','王圭卒','2 年']);act(e,'lookup:'+v);assert.equal(+e.s.vol,v);
  }
});
if(process.env.WEEK07_LOCAL_PACK)test('本机 1846 按任官查，清除后无原记录',async()=>{
  await Pack.importFile({text:async()=>readFileSync(process.env.WEEK07_LOCAL_PACK,'utf8')});
  try{
    const e=view(18,{tab:'record'});keys(e,['卒 1156','移除课堂包','资料不足']);
    act(e,'post:1');keys(e,['舒州','1158—1160','晚于卒年 2 年']);
    act(e,'post:2');keys(e,['1158—未详']);
    act(e,'post:3');keys(e,['没有晚于卒年']);act(e,'detail:notes');keys(e,['XNYL']);
    await Pack.clear();e.packChanged();keys(e,['导入课堂包']);assert.ok(!e.innerHTML.includes('XNYL'));
  }finally{await Pack.clear();}
});
for(const [st,refs] of [[0,['MARKUS']],[1,['苏祺','Li et al.']],[2,['Zhang','Zheng','Zaratiana']]])
  test('D19 路线 '+st+' 预测与出处',()=>{
    const e=view(19);act(e,'st:'+st);set(e,'guess','答'+st);act(e,'reveal');keys(e,['教学构造','答'+st]);
    act(e,'tab:source');refs.forEach((r,k)=>{act(e,'paper:'+k);keys(e,[r]);});
    act(e,'st:'+((st+1)%3));act(e,'tab:try');assert.ok(!e.innerHTML.includes('答'+st));
    act(e,'st:'+st);keys(e,['答'+st]);act(e,'tab:study');
    if(st===1){keys(e,['96.15%']);act(e,'paper:1');keys(e,['85.04%','90.28%','84.49%']);}
  });
test('改充，复原并改词表，点结果回原字',()=>{
  const e=view(20);keys(e,['俞充 · 人名 [2, 4)']);act(e,'tag:O');keys(e,['俞 · 人名 [2, 3)']);
  act(e,'tag:I-人');act(e,'tab:match');keys(e,['多出 3 项','漏掉 2 项']);act(e,'add');keys(e,['多出 1 项','漏掉 1 项']);
  act(e,'locate:2');keys(e,['第 3 字']);act(e,'tag:O');keys(e,['第 4 字的 I']);
});
test('位置按码点，类型不符也计错，换文无旧标',()=>{
  const e=view(20);set(e,'text','𠀀甲乙');set(e,'lex','𠀀 人名\n甲 地名');
  act(e,'tag:B-人');act(e,'char:1');act(e,'tag:B-人');act(e,'tab:match');keys(e,['多出 1 项','漏掉 1 项','甲 · 地名 [1, 2)']);
  set(e,'text','新句');act(e,'tab:tag');keys(e,['暂未标出']);set(e,'text','');act(e,'tab:tag');keys(e,['请先输入']);
});
test('跨六字边界，非法词表与原句回查',()=>{
  const e=view(20);set(e,'text','一二三四五六七');act(e,'char:5');act(e,'tag:B-官');act(e,'block:1');act(e,'tag:I-官');
  keys(e,['六七 · 官职 [5, 7)']);set(e,'lex','七');act(e,'tab:match');keys(e,['格式有误']);act(e,'tab:orig');keys(e,['珪薦俞充帥慶','司馬光']);
});
for(const str of ['false','0','null','""','[]'])test('A 型拒绝非对象 '+str,()=>{
  const e=view(21);set(e,'json',str);keys(e,['应为 object']);assert.ok(!e.innerHTML.includes('符合 schema'));
});
test('A 型缺键、文字、放宽类型，B 型枚举与草稿隔离',()=>{
  const e=view(21);keys(e,['death_year 应为 integer']);act(e,'change:absent');keys(e,['缺少必填键 death_year']);
  act(e,'change:null');keys(e,['实为 null']);set(e,'nul',true);keys(e,['符合 schema']);
  act(e,'change:str');keys(e,['实为 string']);act(e,'model:B');keys(e,['符合 schema']);act(e,'change:enum');keys(e,['basis 只能取']);
  act(e,'model:A');keys(e,['实为 string']);act(e,'change:int');keys(e,['符合 schema']);
  act(e,'model:B');keys(e,['basis 只能取']);act(e,'tab:read');act(e,'part:rule');keys(e,['mentions','properties']);
  act(e,'tab:forms');keys(e,['谥号']);act(e,'form:tree');keys(e,['aliases']);act(e,'tab:cite');keys(e,['Buneman']);
});
test('嵌套错误逐项可查，语法失败不覆盖',()=>{
  const e=view(21);set(e,'json','{"persons":[{"name":true}]}');keys(e,['6 处','aliases']);
  act(e,'offset:5');keys(e,['name 应为 string']);
  set(e,'json','<xx>');act(e,'change:null');keys(e,['语法有误','保留输入','&lt;xx&gt;']);
});
