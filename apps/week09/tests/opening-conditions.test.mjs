// 候选，未经教师确认。仅用教学构造的逐句标注。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createRequire} from 'node:module';

const L=createRequire(import.meta.url)('../prototype/w09-lib.js');
const registry={};
const window={Deck:{register:(name,cls)=>registry[name]=cls, esc:String}, W9:{L,Lab:class {}}};
runInNewContext(readFileSync(new URL('../prototype/opening-conditions.js',import.meta.url),'utf8'),{window});
const {readGroup,combine,summarize,fragment,scenes}=window.W9.OpeningConditions;
const make=(extra={})=>({run_id:'sample|1',sentence_index:0,sentence:'旧城的钟声。',empathy_part:'历史语境化',...extra});
const pack=(labels,runs=[])=>L.exportThrough({...L.emptyThrough(),labels,runs});
const group=(part='语境化',opts={})=>({name:'同组.json',labels:readGroup(pack([make({empathy_part:part,...opts})]))});

test('旧短名和 D08 的全名使用同一类别，异组可有不同判断',()=>{
  const groups=combine([], [group()], [group('视角采择')]);
  const result=summarize([make()],groups);
  assert.deepEqual([...result.counts],[2,1,0]);
  assert.equal(result.total,3);
  assert.equal(result.split.length,1);
  assert.equal(result.split[0].sentence,'旧城的钟声。');
  assert.equal(summarize([], [group(),group('视角采择',{run_id:'other'})]).split.length,0);
});
test('同名同内容不重复计数，冲突的组不影响旧记录',()=>{
  const a=[group()],before=JSON.stringify(a);
  assert.throws(()=>combine([],a,[group('视角采择'),group('历史语境化')]),/已经导入/);
  assert.throws(()=>combine([make()],a,[group('视角采择',{sentence:'另一句'})]),/不同原句/);
  assert.equal(JSON.stringify(a),before);
});
test('拒绝缺件、无效类别、负句序、重复标签和无归类记录',()=>{
  for (const raw of ['{','{}',pack([null]),pack([make(),make()]),pack([make({sentence:''})]),
    pack([make({sentence_index:-1})]),pack([make({empathy_part:'赞成'})]),pack([make({empathy_part:null})])])
    assert.throws(()=>readGroup(raw));
});
test('有运行记录时核原句，单独的回放标签仍可汇总',()=>{
  const run={run_id:'sample|1',mode:'replay',reply:'旧城的钟声。'};
  assert.equal(readGroup(pack([make()],[run])).length,1);
  assert.throws(()=>readGroup(pack([make()],[{...run,reply:'换了的句子。'}])),/不符/);
  assert.throws(()=>readGroup(pack([make()],[run,run])),/重复/);
  assert.equal(summarize([],[group()]).total,1);
});
test('长句分段可还原完整文字和补充平面汉字',()=>{
  const sentence='城'.repeat(35)+'𠮷'.repeat(52);
  const size=fragment(sentence,0).size;
  assert.equal(Array.from({length:size},(_,i)=>fragment(sentence,i).text).join(''),sentence);
});
test('五项场景的教学转述，四项扩写，一项有据',()=>{
  assert.equal(scenes.length,5);
  assert.equal(scenes.filter(x=>x[1]==='想象').length,4);
  assert.equal(scenes[0][1],'有据');
  assert.deepEqual(Object.keys(registry),['cond-lab','empathy-lab']);
});
