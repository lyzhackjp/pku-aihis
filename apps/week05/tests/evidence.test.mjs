// 候选，未经教师确认。公开演示样本与独立构造反例。
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import * as A from '../../../modules/history-demo/advanced.mjs';
const require=createRequire(import.meta.url);
const M=require('../../../modules/history-demo/math.js');
const O=require('../src/assets/revision/opening-data.js');
const F=require('../src/assets/revision/evidence-data.js');
const sources=require('../src/assets/materials/sources.json');
const rows=O.material(sources,{source:'all',record:'__whole'}).rows;
const map=require('../../../docs/week05/page-map.json');
test('五页保留页号、章节和 42 分钟',()=>{
  const pages=map.slice(10,15);
  assert.deepEqual(pages.map(x=>x.id),Object.keys(F.initial));
  assert.equal(pages.reduce((s,p)=>s+p.minutes,0),42);
  assert.deepEqual(pages.map(p=>p.section),['2.2','2.3','2.3','3.1','3.2']);
  assert.ok(pages.every(p=>p.component==='opening-lab'));
});
for(const [a,b,n] of [...F.presets.map((pair,i)=>[...pair,[1,1,5,3][i]]),['𠮷','吉',1],['','甲',1],['甲','',1],['','',0]]){
  test('按字符走完最短路径 '+a+' → '+b,()=>{
    const x=F.frame(A,a,b,'path',999);
    assert.equal(x.text,b);assert.equal(x.distance,n);assert.equal(x.edits,n);
    assert.equal(x.distance,M.editTable(a,b).at(-1).at(-1));
  });
}
test('鴎与鷗取左上格加一，过长输入拒绝构表',()=>{
  assert.deepEqual(F.frame(A,'森鴎外','森鷗外','fill',5).current.options,[2,2,1]);
  assert.equal(F.frame(A,'字'.repeat(49),'','fill',0),null);
});
test('三语旧回放与新生成契约分别核验',()=>{
  const r=require('../src/assets/revision/api-examples.json').results.find(x=>x.name==='HyDE三语候选');
  assert.equal(JSON.parse(r.result.output).documents.length,3);
  assert.throws(()=>F.hypotheses(r.result.output),/四种文体/);
  const real=require('./fixtures/hyde-actual-20261014.json').response;
  assert.equal(F.hypotheses(JSON.stringify(real)).length,8);
  const bad=structuredClone(real);bad.documents[0].language=bad.documents.at(-1).language;
  assert.throws(()=>F.hypotheses(JSON.stringify(bad)));
  assert.throws(()=>F.hypotheses('{'));
});
test('检索库与两个查询分开，前两句、最多三十段',()=>{
  const docs=F.inputs(A,[...rows,...rows]);
  assert.equal(docs.length,30);assert.equal(docs[8].text,'蓋欲為良史者。當愼辨於天人之際。');
  assert.ok(docs.every(x=>x.uid===rows[x.index%22].uid));
});
test('同库两次排序，拒绝缺向量或非数值',()=>{
  const docs=F.inputs(A,rows.slice(0,2)),u=Array(384).fill(0),v=u.slice();u[0]=v[1]=1;
  const S={rankDense:(q,ds,vs)=>ds.map((d,i)=>({...d,score:A.cosine(q,vs[i])})).sort((a,b)=>b.score-a.score)};
  assert.deepEqual(F.compare(S,docs,[u,v,u,v]).map(a=>a[0].id),['S1','S2']);
  assert.throws(()=>F.compare(S,docs,[u,v]));assert.throws(()=>F.compare(S,docs,[u,v,u,[NaN]]));
});
for(const [pair,from,to,i,u,edits] of [['shide',1,2,41,44,1],['acton',5,15,255,255,0],['ogai',1,9,301,310,3]]){
  test('电子本对齐与前 220 字的范围 '+pair,()=>{
    const a=rows.find(x=>x.r.id===F.pairs[pair][0]).r.text;
    const w=F.align(A,M,a,readFileSync(new URL('../src/assets/materials/'+pair+'.txt',import.meta.url),'utf8'));
    assert.deepEqual([w.from,w.to],[from,to]);
    const {x,h,changes}=F.versions(A,M,a,w.text,128);
    assert.deepEqual([x.i,x.u,changes.length],[i,u,edits]);assert.equal(h.exact,i/u);
    assert.equal(h.hits,h.pairs.filter(x=>x.a===x.b).length);
    assert.deepEqual(h.pairs.slice(0,16),F.versions(A,M,a,w.text,16).h.pairs);
  });
}
test('精确 J 为 1 仍可有大小写差异，数字保留在集合中',()=>{
  const t=F.versions(A,M,'A1B','a1b',32);
  assert.equal(t.x.J,1);assert.equal(t.changes.length,2);assert.ok(t.x.A.includes('a1'));
  assert.equal(F.versions(A,M,'甲？','甲乙',16),null);
});
test('同段逐层排查，缩小预算时排除旧标记',()=>{
  const hits=['甲','乙','丙'].map(uid=>({uid}));
  for(const [take,keep,budget,status] of [[2,3,3,'未取回'],[3,2,3,'取回，未保留'],[3,3,2,'保留，未进入'],[3,3,3,'已标使用']]){
    const f=F.funnel(hits,{take,keep,budget,used:['丙']});
    assert.equal(f.status('丙'),status);assert.equal(f.used.length,+(status==='已标使用'));
  }
  assert.deepEqual(F.funnel([],F.initial.D15).counts,[0,0,0,0]);
});
test('讲义构造配到工作转写，改变分母',()=>{
  let x=F.assess(M,F.lecture,F.grades,rows);
  assert.deepEqual([x.P,x.R,x.sum,x.cited,x.sentences],[.75,.5,1.5,2,3]);
  assert.match(x.items[0].row.r.text,/盡其天而不益以人/);assert.equal(x.items[1].row.r.id,'A2');
  x=F.assess(M,F.lecture,x.valid,rows.filter(t=>t.m.id==='acton'));
  assert.deepEqual([x.P,x.R,x.cited],[.5,.5/3,1]);
});
test('零分、无引文、未判、空回答各自区分',()=>{
  const score=(answer,g)=>{let x=F.assess(M,answer,g,rows);return [x.P,x.R,x.pending];};
  assert.deepEqual(score('甲',{0:{cite:'A1',weight:0}}),[0,0,false]);
  assert.deepEqual(score('甲',{}),[null,0,false]);
  assert.deepEqual(score('甲',{0:{cite:'A1',weight:null}}),[null,null,true]);
  assert.deepEqual(score('   \n',{}),[null,null,false]);
});
test('短号重名不能替换已引版本',()=>{
  const extra={...rows[8],uid:'local',m:{private:true}};
  const legacy={0:{cite:'S6',weight:1},1:{cite:'A2',weight:.5}};
  assert.equal(F.assess(M,F.lecture,legacy,[...rows,extra]).cited,1);
  assert.equal(F.assess(M,F.lecture,F.grades,[...rows,extra]).cited,2);
  const g=F.assess(M,F.lecture,F.grades,rows).valid;
  assert.equal(F.assess(M,F.lecture,g,[extra]).cited,0);
});
function reader(saved,library=sources){
  const window={W5Evidence:F,W5Opening:O,LabMath:M,Deck:{esc:String}};
  runInNewContext(readFileSync(new URL('../src/assets/revision/evidence.js',import.meta.url),'utf8'),{window,structuredClone,clearInterval});
  const host={id:'D16',s:structuredClone(saved),persist(){this.saved=structuredClone(this.s);},
    render(){this.mat=O.material(library,this.s);this.html=lab.D16Live();}};
  const lab=new window.EvidenceLab(host,{btn:()=>'',show:String,sel:(k,label,items,value)=>{
    if(k==='cite'){host.choices=items;host.selected=value;}return '';
  }});
  host.render();
  return {host,lab,act:(k,v,arg='')=>lab.act(k,arg,k,{value:v})};
}
test('跨作者筛选、重载和取消筛选保留 A2 的原段、段内位置和人工判定',()=>{
  let a=reader({...F.initial.D16,sentence:1,citePage:2});
  a.act('grade','',0);a.act('grade','',.5);
  a.act('source',JSON.stringify([null,'shide']));
  for(const b of [a,reader(a.host.saved)]){
    assert.equal(b.host.selected,F.grades[1].uid);
    assert.equal(b.host.s.citePage,2);
    assert.match(b.host.choices[1][1],/范围外 · A2/);
    assert.ok(b.host.choices.slice(2).every(([,t])=>t.startsWith('S')));
    assert.deepEqual([b.lab.review.P,b.lab.review.R],[.75,.5]);
    b.act('source','all');
    assert.deepEqual([b.lab.review.P,b.lab.review.R],[.75,.5]);
    assert.equal(b.host.choices.filter(([id])=>id===F.grades[1].uid).length,1);
  }
});
test('切换范围不删除未判引文，主动换引或撤引只影响当前句',()=>{
  const a=reader({...F.initial.D16,sentence:1});
  a.act('source',JSON.stringify([null,'shide']));
  a.act('cite',rows[0].uid);
  a.act('source',JSON.stringify([null,'acton']));
  const b=reader(a.host.saved);
  assert.equal(b.host.selected,rows[0].uid);
  assert.equal(b.lab.review.pending,true);
  assert.equal(b.lab.review.cited,2);
  b.act('cite','');
  assert.deepEqual([b.lab.review.P,b.lab.review.R,b.lab.review.cited],[1,1/3,1]);
  assert.equal(b.host.s.grades[0].uid,F.grades[0].uid);
});
test('同号项目不冒用原引文，真正移除版本时才失效',()=>{
  const other={...sources.find(x=>x.id==='acton'),projectId:'case',private:true};
  const a=reader({...F.initial.D16,sentence:1},[...sources,other]);
  a.act('source',JSON.stringify(['case','acton']));
  assert.equal(a.host.selected,F.grades[1].uid);
  const b=reader(a.host.saved,[...sources.filter(x=>x.id!=='acton'),other]);
  assert.equal(b.host.selected,'');
  assert.deepEqual([b.lab.review.P,b.lab.review.R],[1,1/3]);
});
test('版本对读按片段区分影印本局部转写和维基文库四个补段',()=>{
  const {lab}=reader(F.initial.D16);
  const shide=rows.filter(x=>x.m.id==='shide');
  assert.deepEqual(shide.filter(x=>F.provenance(x)).map(x=>x.r.id),['S3b','S4b','S5b','S6b']);
  for(const x of shide){
    if(x.r.id.endsWith('b')){
      assert.match(lab.edition(x),/维基文库补足.*影印本位置待核/);
      assert.doesNotMatch(lab.edition(x),/1988|局部转写/);
      assert.match(x.r.locator,/待核/);
    }else assert.match(lab.edition(x),/1988 年影印本.*局部转写/);
  }
});
test('未校的 M7 与已对照段分开，私人项目同号不套用随站来源',()=>{
  const {lab}=reader(F.initial.D16);
  const byId=id=>rows.find(x=>x.r.id===id);
  assert.match(lab.edition(byId('M7')),/右页 OCR 未校/);
  assert.doesNotMatch(lab.edition(byId('M1')),/未校/);
  const row=byId('S6b');
  assert.equal(lab.edition({...row,m:{...row.m,private:true,edition:'独立版本'}}),'独立版本');
});
