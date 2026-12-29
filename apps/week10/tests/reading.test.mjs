// 候选，未经教师确认。只用教学构造文字。
import test from 'node:test';
import assert from 'node:assert/strict';
import L from '../prototype/w10-lib.js';
const record=()=>({ ...L.emptyThrough(),runs:[{run_id:'a',mode:'teaching-construct',card_id:'D1B',preset:'kimi',reply:'甲。乙。'}] });
const read=t=>L.importThrough(JSON.stringify(t));
test('课堂包先验证，后一条损坏不得先合并前一条',()=>{
  assert.throws(()=>L.validateReading({format:'w10-pack/v1',packs:[{id:'a',entries:[]},{id:'b',entries:[null]}]}));
});
test('相同编号不能串起两栏',()=>{
  const t=record();t.runs.push({...t.runs[0],card_id:'D1A'});assert.equal(read(t).ok,false);
});
test('旧记录缺新字段可恢复，原模式保留',()=>{
  const t=read(record());assert.ok(t.ok);assert.equal(t.record.runs[0].origin_mode,'teaching-construct');
});
for(const [key,value] of Object.entries({D01:{circles:{x:[-1]}},D02:{pick:'none'},D03:{labels:[]},D04:{books:{x:{claims:[{}]}}},info:null})){
  test(key+' 损坏的页内记录被拒',()=>{const t=record();t.page_state[key]=value;assert.equal(read(t).ok,false);});
}
test('期页标记和空白不计，四个拉丁字母粗估一个词元',()=>{
  assert.deepEqual(L.readingSize('〔原刊第102页〕甲乙 abcd\n'),{n:6,tokens:3});
});
for(const [pos,exp] of Object.entries({head:'乙甲丙',middle:'甲乙丙',tail:'甲丙乙'})){
  test(pos+' 调序不增加正文',()=>assert.equal(L.positionPassage('甲\n乙\n丙','乙',pos).replace(/\s/g,''),exp));
}
for(const part of ['甲','','丁'])test('拒绝缺失或重复的原段 '+part,()=>{
  assert.throws(()=>L.positionPassage('甲\n乙\n甲\n丙',part,'middle'));
});
test('调序不能让禁送材料获得许可',()=>{
  const c={materials:[{entry_id:'a'}],user_template:'{{material:a}}'};
  assert.throws(()=>L.fillTemplate(c,[{id:'a',sendable:false,text:L.positionPassage('甲\n乙\n丙','乙','tail')}]));
});
test('同一引文改门槛后，覆盖数和未命中片段不变',()=>{
  const checks=[.8,.95].map(threshold=>L.quoteCheck('甲乙丙丁戊己庚辛壬辰','甲乙丙丁戊己庚辛壬癸',{threshold}));
  assert.deepEqual(checks.map(x=>[x.status,x.m]),[['near',9],['not_found',9]]);
  assert.deepEqual(checks[0].missed,checks[1].missed);
});
test('从摘要查主张、从原文查要点，分母不同',()=>{
  assert.equal(L.factScore([{verdict:'有据'},{verdict:null}]).score,1);
  assert.equal(L.pointRecall([{in_summary:'yes'},{in_summary:'partial'}]).recall,.5);
});
for(const [desc,ps] of Object.entries({
  '空分表':{D04:{books:{'book:':{}}}},
  '负抽样数':{D02:{pair:2,flips:-100}},
  '超过总数':{D02:{pair:2,hits:1,flips:0}},
  '非文本自填':{info:{own:{read:42}}},
  '错误参考类型':{D03:{ref:{a:{1:'有据'}}}},
  '分期越界':{D03:{places:{a:{0:{page:'6 期 199 页'}}}}},
  '非对象分类':{D03:{labels:{bad:'x'}}},
  '错误页签':{D00:{tab:2}}
}))test(desc+' 不替换原记录',()=>assert.equal(read({...record(),page_state:ps}).ok,false));
test('本机回放与备份的编号不能混用',()=>{
  const t=record();assert.equal(L.importThrough(JSON.stringify(t),[{...t.runs[0],card_id:'D1A'}]).ok,false);
});
test('备份时保留另一份样本、人工结论与门槛',()=>{
  const t=record();
  const book={src:'ems-a',claims:[{text:'甲',quote:'乙',verdict:'说宽'}],points:[{text:'丙',in:'no'}],threshold:.95};
  t.page_state={D04:{books:{'book:a':book,'book:b':{...book,threshold:.8}}}};
  assert.deepEqual(read(t).record.page_state,t.page_state);
});
