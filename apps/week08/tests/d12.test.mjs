// 第八周 D12 · 候选，未经教师确认。两份公开边表、八人例和反例。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
const dir=path.resolve(import.meta.dirname,'../prototype');
const ctx={window:{Deck:{register(){},esc:String},addEventListener(){}}, document:{addEventListener(){},querySelectorAll:()=>[]},HTMLElement:class{}};
for(const f of ['week08-core.js','week08-d12.js','data/public/week08-public-pack.js']) vm.runInNewContext(fs.readFileSync(path.join(dir,f),'utf8'),ctx);
const W=ctx.window.W8, I=W.twoNets, materials=ctx.window.W8_PUBLIC_PACK.materials;
const {network,measure,people,attributes,comparison}=I;
const l=network(materials['cbdb-wanggui-excerpt']),r=network(materials['wang2022-shenzong']);
const attrs=attributes(materials['wang2022-reform']);
test('原始行、按方向去重、无向合并、节点和连通分量',()=>{
  assert.deepEqual([r.rows.length,r.ordered,r.g.edges.length,r.g.nodes.length,W.components(r.g).count,r.src.size],[7683,7382,7267,2106,8,85]);
  assert.deepEqual([l.rows.length,l.g.edges.length,l.g.nodes.length,l.center],[30,25,26,'1845']);
  assert.deepEqual(Array.from(people(l,r),s=>s.length),[10,16,2096]);
});
test('换人保留左右分母、官员列与亲属列及回查位置',()=>{
  for(const [id,a,b,k,j] of [['1845',25,11,161,15],['1488',1,6,386,21]]){
    const v=measure(r,id);
    assert.deepEqual([measure(l,id).degree,v.degree,v.rank,v.from,v.to,Number(comparison(v,attrs).degree)],[a,b,k,0,b,j]);
  }
  const e=measure(l,'1488').rows[0];
  assert.deepEqual([e.row,e.type,e.ref],[2,'被Y彈劾','翰林學士王珪等狀 / 司馬文正公集']);
  assert.match(measure(r,'1845').rows[0].ref,/5375317 第 446 行/);
  assert.equal(attrs.filter(a=>a.support_continuous==='').length,74);
  assert.equal(comparison(measure(r,'1036'),attrs),null);
});
test('缺席、度为零、整份未载入三种状态分开',()=>{
  const iso=network({kind:'network',edges:[],nodes:[{id:'1036'}]});
  assert.deepEqual([measure(l,'1036').degree,measure(r,'1036').degree,measure(iso,'1036').degree,measure(null,'1036').state],[1,null,0,'missing']);
  assert.equal(measure(l,'375').state,'absent');assert.equal(measure(r,'375').state,'present');
  assert.equal(people(l,network(materials['twonet-whole']))[0].length,0);
});
test('甲的文集与八人网，甲和丁同一左图，不同右图',()=>{
  const a=network(materials['twonet-ego']),b=network(materials['twonet-whole']);
  assert.deepEqual([people(a,b)[0].length,measure(a,'甲').degree,measure(b,'甲').degree,measure(a,'丁').degree,measure(b,'丁').degree],[8,7,1,1,3]);
});
test('导入重复、反向、自环、同编号换表均不借用旧结果',()=>{
  const head=['source','target','reference'];
  const m=W.buildMaterial({head,rows:[['A','B','1'],['A','B','2'],['B','A','3'],['B','B','4']]},'network',{s:'source',t:'target',ref:'reference'},{},{});
  const b=network(m),v=measure(b,'B');
  assert.deepEqual([v.degree,v.from,v.to,v.rows.length,v.rows[2].ref,v.rows[2].row],[1,1,2,3,'3',4]);
  const after=network({...m,edges:[{s:'A',t:'C'}]});
  assert.equal(measure(after,'B').degree,0); assert.equal(measure(after,'C').degree,1);
});
