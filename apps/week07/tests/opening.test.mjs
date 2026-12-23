// 候选，未经教师确认。按现有脚本装入顺序运行，课堂包仅作自选本机验证。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read = file => readFileSync(new URL('../prototype/'+file,import.meta.url),'utf8');
const config=JSON.parse(read('deck.config.json'));
const data=JSON.parse(read('../../../docs/week07/page-map.json'));
const storage=new Map(), ctors={}, events={};
const document={
  addEventListener(){},querySelectorAll(){return []},querySelector(){return null},
  dispatchEvent(){},getElementById(){return {append(){},content:{cloneNode(){}}}}
};
const ctx=vm.createContext({
  document, HTMLElement:class {}, customElements:{define(k,c){ctors[k]=c;}},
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
  const localName=config.bodies['D0'+n];
  const el=new ctors[localName]();
  Object.assign(el,{localName,addEventListener(){},setAttribute(){},classList:{add(){}},querySelectorAll(){return []},querySelector(){return null}});
  el.connectedCallback();Object.assign(el.s,s);el.render();
  return el;
}
const act=(el,op)=>el.act({dataset:{op}});
test('页表、运行数据、模板与脚本顺序',()=>{
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.DECK_DATA.pages)),data);
  const html=read('index.html');
  for(const f of config.scripts)assert.ok(html.includes('src="'+f+'"'));
  assert.equal(Object.keys(config.bodies).length,30);
  for(const p of data)assert.ok(ctors[config.bodies[p.id]],p.id);
});
for(let i=0;i<5;i++)test('D0'+i+' 原号、单一观察和主动查词',()=>{
  const el=view(i);assert.match(el.innerHTML,/op-heading/);
  assert.match(el.innerHTML,/data-op="book"/);
  assert.ok(!/undefined|NaN/.test(el.innerHTML.replace(/data:image[^"]+/g,"")));
  assert.equal((el.innerHTML.match(/data-op="word:/g)||[]).length,2);
});
for(const [i,t] of ['畠山尾州','畠山尚順','六月十四日','本文第 1 页'].entries())
  test('封面条件 '+i,()=>assert.ok(view(0,{step:i}).innerHTML.includes(t)));
for(const q of ['html','json','1845','33013'])test('未导入仅看请求 '+q,()=>{
  const t=view(1,{q,guess:'<em>我的预测</em>'}).innerHTML;
  assert.match(t,/pack-gate/);assert.match(t,/&lt;em&gt;/);
  assert.ok(!t.includes('河南开封')&&!t.includes('570937'));
  assert.ok(t.includes(q==='html'?'name=王珪':q==='json'?'&amp;o=json':'id='+q));
});
test('错误格式和缺件不能替换当前包',async()=>{
  for(const bad of [{},{format:'pku-aihis-week07-pack',cbdb:{},texts:{},runs:{}}]) {
    await assert.rejects(Pack.importFile({text:async()=>JSON.stringify(bad)}));
    assert.equal(Pack.get(),pub);
  }
});
for(const [z,t] of Object.entries({kobun:'前將軍',shiryo:'公卿補任',midashi:'尚順出仕',kakko:'源義尹'}))test('页影切区 '+z,()=>{
  const el=view(2,{z});assert.ok(el.innerHTML.includes(t));
  const a=el.innerHTML.match(/viewBox="([^"]+)"/)[1];
  act(el,'zoom');assert.ok(!el.innerHTML.includes(a));
});
for(const [line,t] of ['足利','高國','細川政賢','構内本光院','政平・兼輔','冬良','義興','尚順'].entries())
  test('八处括注 '+t,()=>assert.ok(view(2,{z:'kakko',line}).innerHTML.includes('（'+t+'）')));
for(const [i,name] of ['足利','高國','細川政賢','構内本光院','政平・兼輔','冬良','義興','尚順'].entries())
  test('点页影、放大再点同处 '+name,()=>{
    const el=view(2,{z:'kobun',line:0,zoom:false});
    const ops=Array.from(el.innerHTML.matchAll(/data-op="(gloss:\d+)"/g),m=>m[1]);
    assert.equal(ops.length,8);
    for(const zoom of [false,true]){
      if(zoom)act(el,'zoom');
      act(el,ops[i]);
      assert.equal(el.s.line,i);assert.equal(el.s.z,'kakko');assert.equal(el.s.zoom,zoom);
      assert.ok(el.innerHTML.includes('（'+name+'）'));
      const selected=el.innerHTML.match(/<rect[^>]+class="selected"[^>]+>/g);
      assert.equal(selected.length,1);assert.ok(selected[0].includes('data-op="gloss:'+i+'"'));
    }
  });
test('凡例独列 PDF 页序 6',()=>assert.match(view(2,{z:'midashi',line:1}).innerHTML,/PDF 页序 6/));
test('空项拦截',()=>{
  const n=Evidence.rows('dnsr').length, el=view(3,{f:{}});
  act(el,'send');assert.match(el.msg,/请补写/);assert.equal(Evidence.rows('dnsr').length,n);
});
for(let i=0;i<5;i++)test('第 '+(i+1)+' 句保留原值、位置、五项及去重',()=>{
  const f=Object.fromEntries(['who','when','where','what','src'].map(k=>[i+':'+k,'拟答'+k]));
  const el=view(3,{i,f,show:true}), n=Evidence.rows('dnsr').length;
  assert.ok(el.innerHTML.includes('教学参照'));
  act(el,'send');assert.match(el.msg,/已送入/);
  const row=Evidence.rows('dnsr').at(-1);
  assert.ok(row.text.includes(row.orig));assert.equal(row.norm,'');
  assert.equal(row.kind,'不确定');assert.equal(row.entry.fields.who,'拟答who');
  assert.ok(row.loc.includes('PDF 页序 29'));assert.ok(!row.loc.includes('拟答'));
  assert.ok(pub.teach.reference['dnsr_9-1_p1_reference'].replace(/（[^）]*）/gu,'').includes(row.text.replace(/（[^）]*）/gu,'')));
  act(el,'send');assert.match(el.msg,/未重复/);assert.equal(Evidence.rows('dnsr').length,n+1);
  assert.ok(Evidence.csv([row]).includes('拟答what'));
  assert.ok(view(3,{i,image:true}).innerHTML.includes('viewBox'));
});
test('换句保留各自输入并转义',()=>{
  const el=view(3,{i:0,f:{'0:who':'<a>','1:who':'乙'}});
  assert.ok(el.innerHTML.includes('&lt;a&gt;'));act(el,'i:1');
  assert.ok(el.innerHTML.includes('value="乙"'));assert.ok(!el.innerHTML.includes('&lt;a&gt;'));
});
test('填入、清空、撤销',()=>{
  const el=view(4);act(el,'example');assert.ok(el.s.uses.every(Boolean));
  act(el,'clear');assert.ok(!el.s.fields.some(Boolean));act(el,'undo');
  assert.ok(el.s.fields.every(Boolean));
});
test('无课堂包拆栏不泄露推定',()=>{
  const el=view(4);act(el,'split');
  assert.match(el.innerHTML,/成都華陽人，後徙舒/);assert.match(el.innerHTML,/未导入/);
  assert.doesNotMatch(el.innerHTML,/東明|东明|编者据李/);
});
test('王珪示例的实际记录随合栏、分栏切换，缺包不补推定',()=>{
  const el=view(4,{view:'compare',split:false,notes:false});
  const table=()=>el.innerHTML.match(/<table [^>]+>[\s\S]*?<\/table>/)[0];
  const one=table();
  assert.equal(one.match(/<td>/g).length,1);assert.match(one,/成都華陽？舒？/);
  act(el,'split');assert.equal(table().match(/<td>/g).length,3);
  for(const t of ['史书所记籍贯','今人推定籍贯','推定理由','成都華陽人，後徙舒','未导入','缺编者注'])assert.ok(table().includes(t));
  act(el,'split');assert.equal(table(),one);
});
test('字段设计英文引句与原有论文页一致',()=>{
  const article=JSON.parse(read('../../../docs/week07/papers.json')).cosovschi;
  assert.ok(view(4,{view:'quote'}).innerHTML.includes(article.en));
});
if(process.env.WEEK07_LOCAL_PACK) test('本机课堂包 · 导入、四查、预存回放、注记、坏包保留、清除',async()=>{
  const bytes=readFileSync(process.env.WEEK07_LOCAL_PACK,'utf8');
  await Pack.importFile({text:async()=>bytes});
  assert.ok(Pack.hasLocal());
  for(const [q,expected] of Object.entries({html:'34 条',json:'570937',1845:'1019',33013:'571'})){
    const el=view(1,{q,part:'record'});assert.ok(el.innerHTML.includes(expected),q);
    act(el,'part:raw');assert.ok(el.innerHTML.includes('下一段'));
  }
  const el=view(1,{q:'json'});act(el,'part:run');
  assert.ok(el.innerHTML.includes('七处核对'));act(el,'log:full');
  assert.ok(el.innerHTML.includes('提问'));
  const f=view(4,{view:'compare',split:true});
  assert.match(f.innerHTML,/<td>[^<]*東明[^<]*<\/td><td>编者据墓志/);act(f,'notes');assert.ok(f.innerHTML.includes('Notes'));
  const before=Pack.get();
  await assert.rejects(Pack.importFile({text:async()=>'{}'}));assert.equal(Pack.get(),before);
  await Pack.clear();assert.ok(!Pack.hasLocal());assert.ok(!view(4,{view:'compare'}).innerHTML.includes('東明'));
});
