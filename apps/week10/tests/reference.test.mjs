// 候选，未经教师确认。仅检查公开条目和构造输入。
import L from '../prototype/w10-lib.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';
const read=file=>fs.readFileSync(new URL(file,import.meta.url),'utf8');
const g=JSON.parse(read('../../../docs/week10/glossary.json'));
const row={draft_id:'试甲',system:'井上',order_kaigo:'2',order_inada:'1',date_basis:'inferred'};
const glossary=t=>({categories:[{label:'对读',terms:[t]}]});
const term=g.categories[0].terms[0];
test('四组、六栏、二十一词、八条前周指引',()=>{
  assert.ok(L.validGlossary(g));assert.equal(g.categories.length,4);assert.equal(g.previous.length,8);
  const ts=g.categories.flatMap(c=>c.terms);
  assert.equal(ts.length,21);assert.ok(ts.every(t=>Object.keys(t.fields).length===6&&t.first_slide));
  assert.match(ts.at(-1).fields.classroom,/图 7.*图 1/);
});
for(const [why,patch] of Object.entries({空词名:{term:' '},错回链:{first_slide:'D23'},自回链:{first_slide:'D22'},段落非串:{paragraphs:[1]},栏非串:{fields:{alias:3}},缺正文:{paragraphs:[],fields:{}}}))
  test('概念表拒绝'+why,()=>assert.equal(L.validGlossary(glossary({...term,...patch})),false));
for(const [why,patch] of Object.entries({无号:{draft_id:''},无系:{system:'某某'},日期依据不明:{date_basis:'确定'},混排:{order_asao:'3甲'},零位:{order_inada:'0'},小数:{order_kaigo:1.1},坏出处:{source_ref:[]}}))
  test('草案表拒绝'+why,()=>assert.ok(!L.validDrafts([{...row,...patch}])));
const page=(id,values)=>({...L.emptyThrough(),format:'w10-through/v1',page_state:{[id]:values}});
for(const [id,wrong] of [['D20',{claim:'toString'}],['D20',{order:'paper'}],['D20',{tab:4}],['D21',{field:'source'}],['D21',{phase:4}],['D22',{column:'other'}],['D22',{query:[]}],['D22',[]]]){
  test(id+' 拒绝错记录 '+JSON.stringify(wrong),()=>assert.equal(L.importThrough(JSON.stringify(page(id,wrong))).ok,false));
}
test('本机包内草案与外部表共用格式检查',()=>{
  const pack={format:'w10-pack/v1',drafts:{rows:[row]}};
  L.validateReading(pack);pack.drafts.rows=[null];assert.throws(()=>L.validateReading(pack));
});
test('位次和工具声明在整讲记录中保留',()=>{
  const t=page('D20',{order:'order_inada',selected:'t0',dedupe:false});
  t.drafts=[row];t.page_state.D21={field:'reply',reply:'构造回答',verified:'否'};
  const r=L.importThrough(JSON.stringify(t));assert.ok(r.ok);assert.deepEqual(r.record.drafts,t.drafts);assert.deepEqual(r.record.page_state,t.page_state);
});
const context={window:{W10:{L,reading:{Reading:class{}}},Deck:{register(){}}}};
vm.runInNewContext(read('../prototype/w10-labs5.js').replace("register('drafts-lab',Drafts);","window.groups=groups;"),context);
const group=(order,d,h)=>context.window.groups([row,{...row,draft_id:'试乙',order_inada:2},{...row,draft_id:'试丙',order_kaigo:null,order_inada:null}],order,d,h);
test('同位合并不丢稿，未排另显',()=>{
  const a=group('order_kaigo',true,false);assert.equal(a.length,2);assert.equal(a[0].rows.length,2);assert.equal(a[1].n,null);
});
test('切换研究者后重新按位次分组',()=>{
  assert.equal(group('order_inada',true,true).length,2);assert.equal(group('order_kaigo',true,true).length,1);
  assert.equal(group('order_kaigo',false,true).length,2);
});
test('D14 的书翰、五家录文与 D21 清单相符',()=>{
  const tools=read('../prototype/w10-labs4.js'),compare=read('../prototype/compare.js');
  for(const id of ['inoue-letter-0620','inada-pp3-4']){
    assert.ok(tools.includes("'"+id+"':'D14'"));assert.ok(compare.includes(id));
  }
});
test('拒绝数组伪装的位次和不明联网条件',()=>{
  assert.equal(L.validDrafts([{...row,order_asao:[2]}]),false);
  assert.equal(L.importThrough(JSON.stringify(page('D21',{web:'一律'}))).ok,false);
});
test('麻尾一览的份数与录文待查分列',()=>{
  const t=read('../prototype/w10-labs5.js');
  assert.match(t,/井上系 68 份，含同文抄本和参考草案/);assert.match(t,/待查（B-07）/);
  assert.doesNotMatch(t,/未逐一点数/);
});
test('隐去未排稿后换序，去掉旧导入消息并保留选择',()=>{
  const root={window:{W10:{L,reading:{Reading:class{}}},Deck:{register(k,c){root.component=c;}}}};
  vm.runInNewContext(read('../prototype/w10-labs5.js'),root);
  const host=new root.component();
  host.message='已加入 2 份。';host.s={selected:'t0',hideUnranked:true};host.save=x=>Object.assign(host.s,x);
  host.change('order','order_inada');assert.equal(host.message,'');assert.equal(host.s.selected,'t0');
  assert.equal(host.s.order,'order_inada');
});
