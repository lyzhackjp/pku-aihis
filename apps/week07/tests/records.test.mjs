// 候选，未经教师确认。按现有脚本装入顺序运行，课堂包仅作自选本机验证。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read = file => readFileSync(new URL('../prototype/'+file,import.meta.url),'utf8');
const config=JSON.parse(read('deck.config.json'));
const data=JSON.parse(read('../../../docs/week07/page-map.json'));
// 这里只检查视图分支，真正的 XML 格式检查在浏览器验收。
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
  const localName=config.bodies['D0'+n];
  const el=new ctors[localName]();
  Object.assign(el,{localName,addEventListener(){},setAttribute(){},classList:{add(){}},querySelectorAll(){return []},querySelector(){return null}});
  el.connectedCallback();Object.assign(el.s,s);el.render();
  return el;
}
const act=(el,op)=>el.act({dataset:{op}});
const keys=(e,values)=>values.forEach(v=>assert.ok(e.innerHTML.includes(v),String(v)));
const set=(e,k,value)=>e.update({tagName:'SELECT',dataset:{k},value});
for(let i=5;i<=9;i++)test('D0'+i+' 固定查词区与原页号',()=>{
  const e=view(i);
  keys(e,['op-heading','op-foot','查概念','D0'+i]);
  act(e,'word:'+ctx.W7Folio.words[i][0]);keys(e,['完整词条']);
});
for(const mat of ['songshi','dnsr','mine'])test('D05 '+mat+' 新增、未见可空、原值不动、撤销删除、确认删除',async()=>{
  const e=view(5);act(e,'mat:'+mat);
  const rows=()=>Evidence.rows(mat),n=rows().length;
  act(e,'new');assert.equal(rows().length,n+1);
  e.update({dataset:{c:'orig'},value:'原字'});act(e,'view:pair');
  for(const kind of Evidence.kinds){set(e,'kind',kind);assert.equal(rows().at(-1).kind,kind);}
  keys(e,['可以为空','原字']);
  act(e,'view:by');
  for(const src of Evidence.locsrc){set(e,'locsrc',src);assert.equal(rows().at(-1).locsrc,src);}
  act(e,'read');set(e,'column','orig');keys(e,['原字']);act(e,'view:io');
  const orig=JSON.stringify(rows());
  for(const text of ['{}','[{','[{"text":"错"}]']){
    await e.load({text:async()=>text});assert.equal(JSON.stringify(rows()),orig);assert.ok(!e.pending);
  }
  await e.load({text:async()=>orig});assert.equal(JSON.stringify(rows()),orig);act(e,'append');assert.equal(rows().length,(n+1)*2);
  act(e,'delete');act(e,'cancel');assert.equal(rows().length,(n+1)*2);
  act(e,'delete');act(e,'confirm');assert.equal(rows().length,(n+1)*2-1);
  act(e,'reset');act(e,'confirm');assert.equal(rows().length,n);
});
test('D05 逐栏读全区分留空和照录的“无”，不改原值',()=>{
  const e=view(5);act(e,'mat:mine');act(e,'new');set(e,'kind','不确定');
  act(e,'view:pair');act(e,'read');set(e,'column','norm');
  keys(e,['此栏留空，未填写内容。']);assert.equal(Evidence.rows('mine').at(-1).norm,'');
  act(e,'back');e.update({dataset:{c:'norm'},value:'无'});act(e,'read');set(e,'column','norm');
  keys(e,['class="rec-text">无</div>']);assert.ok(!e.innerHTML.includes('此栏留空'));
  assert.equal(Evidence.rows('mine').at(-1).norm,'无');
});
test('D05 D03 送表保留拟答、位置和原句',()=>{
  const q=view(3,{i:0,f:Object.fromEntries(['who','when','where','what','src'].map(k=>['0:'+k,k]))});
  act(q,'send');
  const rows=Evidence.rows('dnsr');
  assert.equal(rows.at(-1).entry.page,'D03');assert.equal(rows.at(-1).entry.fields.who,'who');
  assert.ok(rows.at(-1).loc.includes('十四日'));
});
test('D05 删行同时移动贯穿标记',()=>{
  const e=view(5);act(e,'new');act(e,'new');
  ctx.Deck.store.set('w7-d30',{err:{dnsr1:'甲',dnsr2:'乙',mine1:'丙'}});
  set(e,'row','1');act(e,'view:io');act(e,'delete');act(e,'confirm');
  assert.equal(JSON.stringify(ctx.Deck.store.get('w7-d30').err),JSON.stringify({dnsr1:'乙',mine1:'丙'}));
});
test('D06 可点 cert、ref 与 resp，逐段落到八列',()=>{
  const e=view(6);keys(e,['data-pick="cert"','data-pick="ref"','data-pick="resp"']);
  for(const [k,t] of [['cert','判断类型'],['ref','规范值'],['resp','处理人与日期']]){act(e,'pick:'+k);keys(e,['class="on">'+t]);}
  act(e,'block:0');keys(e,['when-custom','1508-07-21']);
});
test('D06 跨段不沿用不可选项，人物清单前的注释不映射字段',()=>{
  const e=view(6);act(e,'pick:cert');act(e,'block:0');
  keys(e,['证据表 · pb','class="on">位置']);assert.ok(!e.innerHTML.includes('cert 写'));
  act(e,'pick:when');keys(e,['证据表 · when','class="on">规范值']);
  act(e,'block:1');keys(e,['证据表 · persName','class="on">原值']);
  assert.ok(!e.innerHTML.includes('when 写'));
  act(e,'block:2');keys(e,['本段没有对应的标签或属性']);
  assert.doesNotMatch(e.innerHTML,/class="on"|data-pick=/);
  act(e,'block:0');keys(e,['证据表 · when','class="on">规范值']);
});
test('D06 刷新和改代码后按本段重选，空片段不添“无”',()=>{
  const e=view(6,{block:0,pick:'cert'});keys(e,['证据表 · pb']);
  e.s.code='<note>理由</note>';e.render();keys(e,['证据表 · note','class="on">理由']);
  e.s.code='';e.render();keys(e,['本段没有对应的标签或属性','class="rec-code"></div>']);
  assert.doesNotMatch(e.innerHTML,/class="on"|data-pick=/);
});
test('D06 删掉结束标签、恢复，切换 DocuXML 不动 TEI',()=>{
  const e=view(6),before=e.s.code;act(e,'tab:edit');act(e,'break');
  assert.equal(e.s.code,before.replace('</persName>',''));act(e,'restore');assert.equal(e.s.code,before);
  act(e,'tab:docu');keys(e,['胡氏','RefId']);act(e,'pick:Term');keys(e,['class="on">规范值']);assert.equal(e.s.code,before);
});
for(const i of [0,1,2])test('D06 读实际回放 '+i,()=>{
  const e=view(6,{tab:'rec',check:i});keys(e,['2026-10-27','successful-report '+(i===2?1:0)]);
});
test('D07 两条君美读音分别可选，外部对应保留',()=>{
  const e=view(7);keys(e,['アライ, キンミ','アライ, キミヨシ']);
  e.act({dataset:{op:'alias:9'},firstChild:{textContent:'对应'}});keys(e,['viaf.org','isni.org','ci.nii.ac.jp','id.loc.gov']);
  act(e,'who:1845');keys(e,['三旨相公','未载入别名表','取聖旨']);
  act(e,'who:1762');keys(e,['导入课堂包']);assert.ok(!e.innerHTML.includes('取聖旨'));
});
for(const [mat,w,t] of [['songshi','珪',15],['songshi','王珪',1],['songshi','三旨相公',1],['dnsr','源義尹',0],['dnsr','九州大樹',2],['dnsr','足利義尹',1]])test('D08 逐处回查 '+w,()=>{
  const e=view(8,{mat,add:w});act(e,'add');keys(e,[t+' 处']);
  e.s.add=w;act(e,'add');assert.equal(e.s.marks[mat].length,1);
  set(e,'type','字');act(e,'mode:check');keys(e,['你的标注　字']);
  if(w==='源義尹'){act(e,'omit:1');keys(e,['1 处','源（足利）義尹']);}
  if(w==='九州大樹')keys(e,['尚无定说']);
  act(e,'mode:mark');act(e,'unmark');assert.equal(e.s.marks[mat].length,0);
});
test('D08 多标与漏标可回查且输入转义',()=>{
  const e=view(8,{add:'<i>甲'});act(e,'add');act(e,'mode:check');act(e,'extra');keys(e,['参照外，另核','&lt;i&gt;甲']);
  act(e,'miss');keys(e,['漏标']);assert.ok(!e.innerHTML.includes('<i>甲'));
});
test('D09 构造示例筛选不写入实际证据',()=>{
  const e=view(9);keys(e,['教学构造','保留 4 条']);act(e,'demo');keys(e,['保留 1 条','乙']);
  act(e,'panel:reason');assert.ok(!e.innerHTML.includes('data-op="send"'));
  act(e,'panel:filter');act(e,'clear');e.s.exercise.alive='年份';e.render();keys(e,['须填']);
  e.s.exercise.alive='1060';e.render();keys(e,['生卒缺项']);assert.equal(e.s.alive,'');
});
if(process.env.WEEK07_LOCAL_PACK)test('本机课堂包 · 别名、四人、逐项排除、送表防重及清除',async()=>{
  const bytes=readFileSync(process.env.WEEK07_LOCAL_PACK,'utf8');
  await Pack.importFile({text:async()=>bytes});
  const a=view(7,{who:'1845'});keys(a,['禹玉','文恭','岐國公','三旨相公','CC BY-NC-SA']);
  const e=view(9,{dyn:'宋'});keys(e,['保留 2 条','34 条']);
  act(e,'demo');keys(e,['保留 1 条','1845']);act(e,'panel:cards');act(e,'person:2');keys(e,['卒后任官']);
  act(e,'person:3');keys(e,['亲属 2 项']);
  act(e,'panel:reason');keys(e,['送入证据表']);const n=Evidence.rows('songshi').length;
  act(e,'send');act(e,'send');assert.equal(Evidence.rows('songshi').length,n+1);
  await Pack.clear();e.packChanged();keys(e,['教学构造']);assert.ok(!e.innerHTML.includes('data-op="send"'));
});

test('D06 起始标签、属性、原值、结束标签同段，全部分段仍拼回原稿',()=>{
  const e=view(6,{tab:'edit'});const raw=e.innerHTML.split('spellcheck="false">')[1].split('</textarea>')[0].slice(1);
  assert.ok(raw.startsWith('&lt;persName'));assert.ok(raw.includes('畠山尾州&lt;/persName&gt;'));
  assert.equal(ctx.Deck.esc(e.before)+raw+ctx.Deck.esc(e.after),ctx.Deck.esc(e.s.code));
});
test('D09 过长的筛选项给可见反馈',()=>{
  const e=view(9);e.s.exercise.office='长'.repeat(17);e.render();keys(e,['请收窄任官']);
});
