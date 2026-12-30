// 候选，未经教师确认。对照单、回溯、校勘与成对计分。仅用教学构造。
import L from '../prototype/w10-lib.js';
import test from 'node:test';
import assert from 'node:assert/strict';
const sheet=rows=>L.sheetFile(JSON.stringify({format:'w10-sheet/v1',rows}));
const r={row_id:'a',point:'题一',source_ref:{quote:'昨日风雨',entry_id:'doc'},verdict:'模型新见',confirmed:false};
test('对照单还原保留原文、编号和状态',()=>assert.deepEqual(sheet([r]),[r]));
test('早期无号手填稿按原序补号，未知格式拒绝',()=>{
  assert.deepEqual(sheet([{point:'甲'},{point:'乙'}]).map(x=>x.row_id),['note-1','note-2']);
  assert.throws(()=>L.sheetFile('{"rows":[]}'));
});
for(const [name,rows] of Object.entries({重号:[r,r],缺号:[r,{point:'甲'}],伪确认:[{...r,confirmed:'否'}],误判:[{...r,verdict:'同意'}],坏定位:[{...r,source_ref:{entry_ids:[]}}],错格式:[{...r,point:[]}],含凭据字段:[{...r,authorization:'示例'}]}))
  test('拒绝'+name,()=>assert.throws(()=>sheet(rows)));
const entries=[{id:'other',text:'昨日风雨'},{id:'doc',text:'〔原刊第3页〕晴空无云'}];
test('不借别本补引句，材料组缺一项须提示',()=>{
  assert.equal(L.sheetEvidence(r.source_ref,entries).q.coverage,0);
  assert(L.sheetEvidence({entry_ids:['other','missing']},entries).missing);
  assert.equal(L.sheetEvidence({...r.source_ref,entry_id:'other'},entries).q.coverage,1);
});
test('判定与处理分开，未确认不进分母',()=>{
  const a=L.sheetSummary([r,{...r,verdict:'一致',action:'修正'}]);
  assert.equal(a.total,1);assert.equal(a.pending_new,1);assert.equal(a.share['一致'],1);
});
for(const [a,b,w,expected] of [['國ノ光ヲ爲セル','厥ノ美ヲ濟セル',false,'ノヲセル'],['國ノ光ヲ爲セル','國ノ美ヲ濟セル',false,'國ノヲセル'],['同 名','名 同',true,'同'],['','乙',false,''],['𠀀甲','𠀀乙',false,'𠀀']])
  test('回溯保序 '+a+' / '+b,()=>assert.equal(L.alignmentTrial(a,b,w).common,expected));
test('短表上限先于分配数表',()=>assert.equal(L.alignmentTrial('甲'.repeat(257),'乙'),null));
test('类别与本子标识不可冲突',()=>{for(const k of ['A','B','S','K','1','a b',''])assert(!L.validCat(k));assert(L.validCat('Tone-1'));});
const pairs=[1,2,3].map(i=>({pair_id:'P'+i,claim_true:'甲'+i,claim_false:'乙'+i}));
const score=a=>L.trialScore(pairs,7,a);
const ans=Object.fromEntries(score({}).list.map((x,i)=>[i+1,x.truth?'真':'假']));
test('六句全对与只判一句',()=>{
  assert.equal(score(ans).correct,3);assert.equal(score({1:ans[1]}).groups,0);assert.equal(score({1:ans[1]}).hits,1);
});
test('六句全答真只有三句，无一对',()=>{
  const q=score(Object.fromEntries(Object.keys(ans).map(n=>[n,'真'])));
  assert.deepEqual([q.hits,q.total,q.correct,q.groups],[3,6,0,3]);
});
test('一对写成两句相同的话不能开题',()=>assert(!L.trialScore(pairs.map(p=>({...p,claim_false:p.claim_true})),7,ans).ready));
test('独立猜测及三句变式',()=>{
  assert.equal(L.guessTrial(3,true,100).hits,100);assert.equal(L.guessTrial(3,true,100).full,0);
  assert.equal(L.guessTrial(2,false,4,()=>0.1).full,4);
});
for(const [name,patch] of Object.entries({坏页签:{D15:{tab:5}},空记录:{D16:null},错误分词:{D17:{unit:'bad'}},错底本:{D18:{preset:'inoue',lemma:'A'}},坏类别:{D18:{cats:[{id:'A',label:'甲'}]}},空题:{D19:{pairs:[]}},伪判断:{D19:{verdicts:{1:true}}},错句数:{D19:{k:5}},错模拟:{D19:{demo:['a']}}}))
  test('贯穿记录拒绝'+name,()=>assert(!L.importThrough(JSON.stringify({...L.emptyThrough(),page_state:patch})).ok));
test('有格式名的空壳不可清空记录',()=>assert(!L.importThrough('{"format":"w10-through/v1"}',[],true).ok));
test('合法旧页与新页共存',()=>{
  const t=L.emptyThrough();t.page_state={D17:{a:'甲',unit:'char'},D18:{preset:'ems',labels:{ems:{V16:'Tone'}}},D19:{k:2,verdicts:{1:'假'}}};t.sheet=[r];
  assert.deepEqual(L.importThrough(L.exportThrough(t)).record,t);
});
