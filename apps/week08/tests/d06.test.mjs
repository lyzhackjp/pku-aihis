// C02，候选，未经教师确认。公开行重算与伪向量结果的隔离测试。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const dir=path.resolve(import.meta.dirname,'../prototype');
const ctx={window:{Deck:{register(){},esc:String},addEventListener(){}}, document:{addEventListener(){},querySelectorAll:()=>[]},HTMLElement:class{}};
for(const f of ['week08-core.js','week08-d06.js','data/public/week08-public-pack.js']) vm.runInNewContext(fs.readFileSync(path.join(dir,f),'utf8'),ctx);
const W=ctx.window.W8, I=W.intertext, materials=ctx.window.W8_PUBLIC_PACK.materials;
const calc=(row,i,n=1,cache=new Map(),model='bge-small-zh')=>I.prepare(row,i,n,cache,model);
const rows=materials['chengning-t2'].rows.map((r,i)=>calc(r,i));
const snapshot=t=>({scores:rows.map(r=>r.model),t});
test('CN11 只在正文，边界含等号，升降可逆',()=>{
  assert.equal(rows.length,11);
  assert.equal(rows[10].paper_edit,null);
  assert.deepEqual([.87,.88,.89,.90,.91,.92,.93].map(t=>I.summary(rows,'model',t).count),[11,11,10,10,10,1,0]);
  assert.deepEqual([...I.summary(rows,'model',.88,snapshot(.90)).diff.filter(Boolean)],['新增']);
  assert.equal(I.summary(rows,'model',.9,snapshot(.88)).diff[10],'移出');
  assert.equal(I.summary(rows,'model',.92,snapshot(.90)).diff.filter(Boolean).length,9);
  assert.equal(I.keep(1-.8,.2),true);
});
test('按原表两位小数核回四处算法差异和单字、二字串',()=>{
  assert.equal(rows.filter(r=>r.paper_edit!=null && r.lev.toFixed(2)!==r.paper_edit.toFixed(2)).map(r=>r.id).join(),'CN02,CN06,CN07,CN08');
  assert.equal(rows[10].jac,.25);assert.equal(rows[10].lev,.4);assert.equal(rows[2].jac,1/9);
  assert.equal(calc(rows[2],2,2).jac,0);
  assert.equal(calc({a:'甲',b:'甲'},0,2).jac,null);
  const topic=materials['topic-only'].rows.map((r,i)=>calc(r,i));
  assert.equal(topic[2].jac,1);assert.equal(topic[2].lev,0);
  assert.ok(topic.slice(-3).every(r=>r.jac===0));
});
test('本机余弦按两句全文及模型隔离，缺值不当零，不读旧缓存',()=>{
  const row={a:'a|b',b:'c'}, other={a:'a',b:'b|c'};
  const store=new Map([[I.lineKey('bge-small-zh',row),{value:0}]]);
  assert.equal(calc(row,0,1,store).cos,0);
  assert.equal(calc(other,0,1,store).cos,null);
  assert.equal(calc(row,0,1,store,'minilm-multi').cos,null);
  assert.equal(I.summary(rows,'cos',0).total,0);
  assert.equal(I.keep(null,0),null);
  assert.equal(I.keep(-.1,0),false);
});
test('导入行保留出处和 0，未知、空串、错分与缺文排除',()=>{
  const head=['text_a','text_b','model_score','source_a','source_b'];
  const m=W.buildMaterial({head,rows:[['甲','乙','0','书甲','书乙'],['甲',' ','0.9'],['甲','乙',''],['甲','乙','x']]},'pairs',W.guessMap('pairs',head),{},{});
  const group=m.rows.map((r,i)=>calc(r,i));
  assert.equal(group[0].ref_a,'书甲'); assert.equal(group[0].ref_b,'书乙');
  assert.equal(I.summary(group,'model',0).total,1);
  assert.equal(I.summary(group,'model',0).count,1);
  assert.equal(I.number(1.5),null);
});
test('自标样本空分母与实分母',()=>{
  const g=[{answer:'yes',lev:.9},{answer:'no',lev:.5},{answer:'yes',lev:null},{answer:'',lev:.9}];
  assert.deepEqual([...I.rates(g,'lev',.5)],[.5,1]);
  assert.deepEqual([...I.rates(g,'lev',1)],[null,0]);
  assert.deepEqual([...I.rates(g,'cos',0)],[null,null]);
});
