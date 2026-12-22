// 候选，未经教师确认。只用随站示例与构造数据。
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import * as A from '../../../modules/history-demo/advanced.mjs';
import * as CC from 'opencc-js';
const require=createRequire(import.meta.url);
const M=require('../../../modules/history-demo/math.js');
const O=require('../src/assets/revision/opening-data.js');
const I=require('../src/assets/revision/inquiry-data.js');
const sources=require('../src/assets/materials/sources.json');
const prepared=require('../src/assets/revision/precomputed.json');
const map=require('../../../docs/week05/page-map.json');
const corpus=source=>O.material(sources,{source,record:'__whole'});
const sample=(source,n=10)=>I.sentences(A,corpus(source).rows,n,prepared);
const shide=corpus('shide').rows;
const keys=ids=>shide.filter(x=>ids.includes(x.r.id)).map(x=>x.uid);
const norm=CC.Converter({from:'t',to:'cn'});
test('五页 32 分钟，顺序与组件',()=>{
  const pages=map.slice(5,10);
  assert.deepEqual(pages.map(p=>p.id),Object.keys(I.initial));
  assert.equal(pages.reduce((a,b)=>a+b.minutes,0),32);
  assert.ok(pages.every(p=>p.component==='opening-lab'));
});
for(const id of ['shide','ogai','acton']) test(id+' 逐句核新位置、句文、向量及来源',()=>{
  const x=sample(id);
  assert.equal(x.pre.length,10);
  for(const t of x.sent) {
    assert.equal([...x.text].slice(t.start,t.end).join(''),t.text);
    assert.ok(t.start>=t.row.start && t.end<=t.row.end);
    assert.equal(t.row.m.id,id);assert.equal(t.vector.length,384);
  }
});
test('阿克顿第 16 句缺预存，定句数仍可执行',()=>{
  const x=sample('acton',16);
  assert.equal(x.pre,null);
  const g=I.grouping(A,I.initial.D06,16,null);
  assert.equal(g.sets.breakpoint,null);assert.equal(g.sets.fixed.length,6);
});
test('同名同文自带材料不用预存值',()=>{
  const rows=O.material([{...sources[0],private:true,projectId:'toy'}],{source:'shide',record:'__whole'}).rows;
  assert.equal(I.sentences(A,rows,10,prepared).pre,null);
});
test('非 BMP 字符与英文前置空格按码点定位',()=>{
  const x=I.sentences(A,[{start:0,end:8,m:{private:true},r:{text:'𠮷。  Ab.'}}],3,prepared);
  assert.equal(x.sent[1].start,4);assert.equal(x.sent[1].end,7);
});
test('恰等于阈值不切，改变阈值保留距离',()=>{
  const run=theta=>I.grouping(A,{...I.initial.D06,theta},10,sample('shide').pre);
  const x=run(.2),y=run(.6);
  assert.deepEqual(x.distances,y.distances);assert.equal(x.sets.breakpoint.length,9);
  assert.equal(y.sets.breakpoint.length,5);
  assert.deepEqual(run(x.distances[0]).sets.breakpoint[0],[0,1]);
});
for(const threshold of ['absolute','percentile','std','iqr']) test('八种切法 · '+threshold,()=>{
  const x=sample('shide'),g=I.grouping(A,{...I.initial.D06,threshold},10,x.pre);
  const rows=I.summary(M,x,g,160);
  assert.equal(rows.length,8);assert.equal(rows[2].count,2);assert.ok(Number.isFinite(g.theta));
  for(const [name,groups] of Object.entries(g.sets)) assert.deepEqual(
    [...groups.flat(),...(name==='dbscan'?g.noise:[])].sort((a,b)=>a-b),Array.from({length:10},(_,i)=>i));
});
test('邻段仅在同一项目同一来源内',()=>{
  const m=O.material([sources[0],{...sources[0],private:true,projectId:'toy'}],{source:'all',record:'__whole'});
  const p=I.contextPlan(m.rows,m.rows[9],I.initial.D08,O.position);
  assert.deepEqual(p.window.map(x=>x.r.id),['S6','S6b']);assert.equal(p.whole.length,10);
});
test('S4 前后窗口确实对准目标段',()=>{
  const p=I.contextPlan(shide,shide[4],I.initial.D08,O.position);
  assert.equal(p.offset,1);assert.equal(p.window[p.offset].r.id,'S4');
  assert.equal(p.composed,shide.slice(3,6).map(x=>x.r.text).join('\n'));
});
test('A1 前置定位沿用印 39、序 47',()=>{
  const m=corpus('acton');
  const p=I.contextPlan(m.rows,m.rows[0],{...I.initial.D08,context:'metadata'},O.position);
  assert.match(p.composed,/39—40/);assert.match(p.whole[0].locator,/47—48/);
});
test('切分覆盖与段数分别计算',()=>{
  const k=keys(['S3b','S4','S6']), d=I.distribution(M,shide,k,120);
  assert.deepEqual(d.fixed.spans.map(x=>x.hits),[[2,3],[3],[5]]);
  assert.deepEqual(d.paragraph.spans.map(x=>x.hits),[[4],[5],[9]]);
  assert.equal(d.fixed.split,1);assert.equal(d.paragraph.split,0);
  assert.equal(I.distribution(M,shide,k,400).fixed.blocks,2);
  assert.equal(I.distribution(M,shide,[],120).fixed.blocks,0);
});
test('词袋按出现次数重排，空查询不取候选',()=>{
  const service={sparse:()=>[1,3].map(count=>({terms:[{count}]}))};
  assert.deepEqual(I.rank(service,shide,{query:'  '}),[]);
  assert.deepEqual(I.rank(service,shide,{query:'心',representation:'bow'}).map(x=>x.score),[3,1]);
});
for(const [unit,simp,trad] of [['char',[3,18],[4,17]],['bigram',[1,22],[2,21]]]) test(unit+' 查询与归一化分开',()=>{
  assert.ok(shide[4].r.text.includes(I.lecture));
  const frac=x=>[x.i,x.u];
  const a=I.compare(M,'史德与心术',I.lecture,unit,norm);
  assert.deepEqual(frac(a.raw),simp);
  assert.deepEqual(frac(a.converted),trad);
  assert.deepEqual(frac(I.compare(M,'史德與心術',I.lecture,unit,norm).raw),trad);
  assert.equal(a.raw.D,2*a.raw.i/(a.raw.a+a.raw.b));
  assert.equal(I.compare(M,'   ',I.lecture,unit,norm).raw.a,0);
});

import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
function labFor(id,initial) {
  const window={W5Inquiry:I,W5Opening:O,Deck:{esc:String},LabMath:M,OpenCC:CC};
  runInNewContext(readFileSync(new URL('../src/assets/revision/inquiry.js',import.meta.url),'utf8'),{window,structuredClone});
  const host={id,s:{...structuredClone(I.initial[id]),...initial},persist(){},render(){}};
  return new window.InquiryLab(host,{btn:()=>'',show:String});
}
test('D11 切换查询保留试文、单位、转换和材料，单独按恢复才重置',()=>{
  const lab=labFor('D11',{passage:'史德之術',example:false,unit:'bigram',source:'ogai',sourceKey:'local'});
  const s=lab.s;
  for(const norm of ['','1']) {
    s.norm=norm;
    for(const [key,q] of [['trad','史德與心術'],['simp','史德与心术']]) {
      const old=structuredClone(s);
      lab.act(key,'',key,{});
      assert.deepEqual(s,{...old,query:q});
      assert.match(lab.sets(),/1\/6 → 1\/6/);
    }
  }
  lab.act('restoreExample','','restoreExample',{});
  assert.deepEqual([s.source,s.record,s.passage,s.example,s.unit,s.norm],['shide','S4',I.lecture,true,'char','']);
  assert.match(lab.sets(),/3\/18 → 4\/17/);
});
test('D11 空集合提示与当前单位一致',()=>{
  const lab=labFor('D11',{query:'！'});
  assert.match(lab.sets(),/至少一个字/);assert.doesNotMatch(lab.sets(),/二元组/);
  lab.s.unit='bigram';assert.match(lab.sets(),/至少两个字/);
});
test('D08 按当前窗口顺序列出逐段词元范围，撤销计算后不展示旧区间',()=>{
  const lab=labFor('D08',{context:'late',nb:3});
  lab.plan=I.contextPlan(shide,shide[4],lab.s,O.position);
  const ranges=lab.plan.window.map((_,i)=>({i,start:i+1,end:i+2}));
  lab.result={plain:[1],ctx:[1],late:{ranges,tokenCount:ranges.length+2},span:ranges[3]};
  let rows;
  lab.read=(_,items)=>{rows=items.map(x=>x[1]).join('\n')};
  lab.showPlan();
  for(const {i,start,end} of ranges) assert.ok(rows.includes(lab.plan.window[i].r.id+'　['+start+', '+end+')'));
  assert.match(rows,/目标 S4　\[4, 5\)/);
  lab.invalidate();lab.showPlan();assert.doesNotMatch(rows,/目标 S4　\[/);
});
