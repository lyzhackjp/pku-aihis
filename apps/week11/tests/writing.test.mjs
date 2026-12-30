// D00–D04 候选，未经教师确认。只用公开件和构造输入。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import vm from 'node:vm';
const require=createRequire(import.meta.url);
const U=require('../prototype/writing-tools.js');
const L=require('../prototype/w11-lib.js');
const ctx={window:{}};
for(const name of ['data','w11-static','w11-examples','w11-public']) {
  vm.runInNewContext(fs.readFileSync(new URL('../prototype/data/'+name+'.js',import.meta.url),'utf8'),ctx);
}
const {DECK_DATA:deck,W11_EXAMPLES:ex,W11_PUBLIC:publicData,W11_STATIC:S}=ctx.window;
const first=deck.pages.slice(0,5);
test('五页各有分步入口，合计四十分钟',()=>{
  assert.equal(first.reduce((n,p)=>n+p.minutes,0),40);
  assert(first.every(p=>p.status==='implemented'&&p.steps.length>=2));
});
test('四关对应页存在',()=>assert(S.gates.every(([,id])=>deck.pages.some(x=>x.id===id))));
test('公开包没有课堂回放',()=>assert.equal(publicData.replays.length,0));
test('初填黄著未改，D04 只给课前四列',()=>{
  assert.equal(ex['matrix.wuxu'].rows[2].responds_to,null);
  const input=publicData.packs.flatMap(p=>p.entries).find(e=>e.id==='matrix-fig1-4col');
  assert(input.text.includes('黄彰健')&&!input.text.includes('与我的问题的关系'));
});
for (const [name,draft,src,want] of [
  ['整段恰为 k','甲乙丙丁','甲乙丙丁',1],['末个窗口','前甲乙丙丁','甲乙丙丁',1],
  ['差一字','乙丙丁','甲乙丙丁',0],['引号内','“甲乙丙丁”','甲乙丙丁',0],
  ['不跨引文','甲乙「原话」丙丁','甲乙丙丁',0],['换行与控制符','甲 乙\n丙丁','甲乙\u0082丙丁',1],
  ['非 BMP 汉字不拆开','𠮷乙丙','𠮷乙丙',0],['无来源','甲乙丙丁','',0],
  ['分段命中','甲乙丙丁、戊己庚辛','甲乙丙丁戊己庚辛',2]
]) test('选句 '+name,()=>assert.equal(U.scan(draft,src,4).length,want));
test('标点起头定位首字页',()=>{
  const [f]=U.scan('，甲乙丙','〔原刊第8页〕，〔原刊第9页〕甲乙丙',4);
  assert.equal(f.raw,'8');assert.equal(f.page,'9');
});
test('多处匹配取最长',()=>assert.equal(U.scan('甲乙丙丁戊','甲乙丙丁甲乙丙丁戊',4)[0].len,5));
test('长句分页不丢字',()=>{const text='长句。'.repeat(100);assert.equal(U.chunks(text,48).join(''),text);});
test('练习段内短句可回读原位',()=>{
  const p=ex['paragraphs.jia'].paragraphs[1].text;
  const a=U.clauses(p);assert.equal(a.map(x=>x.text).join(''),p);
  assert(a.every(x=>p.slice(x.start,x.end)===x.text));
});
const rows=ex['matrix.wuxu'].rows;
test('关系排序，留空不带入示范',()=>assert.equal(U.rows(rows,{m3:'出发点'},false,true)[0].row_id,'m3'));
test('只送非空项',()=>assert.equal(U.send([],rows,{m3:'',m1:'背景'},false).count,1));
test('重复送入不增行，与同号自填行分开',()=>{
  const a=U.send([{row_id:'m1',scholar:'甲'}],rows,{m1:'背景'},false);
  const b=U.send(a.result,rows,{m1:'反证'},false);
  assert.equal(b.result.length,2);assert.equal(b.result[0].scholar,'甲');assert.equal(b.result[1].relation_to_my_question,'反证');
});
test('清空导入判断，未改行保留原填写人',()=>{
  const a=U.send(rows,rows,{0:''},true);assert.equal(a.result[0].filled_by,null);assert.equal(a.result[1].filled_by,rows[1].filled_by);
});
test('同号的两条导入行独立',()=>{
  const data=[rows[0],rows[0]]; const a=U.send(data,data,{1:'反证'},true);
  assert.equal(a.result[0].filled_by,rows[0].filled_by);assert.equal(a.result[1].filled_by,'author');
});
test('主张与短引的分母分开',()=>{
  const c=L.consistency([{q1:'',q2:'',value_same:true},{q1:'甲。',q2:'甲',value_same:null},{q1:'甲',q2:'',value_same:true}]);
  assert.equal(c.n_value,2);assert.equal(c.n_quote,2);assert.equal(c.quote,.5);
});
test('单句不列举，连续两句算列举',()=>{
  const r=U.rules(['丁文江认为。','再看。','郭卫东指出。','茅海建认为。'],S.demo1Rules);
  assert.deepEqual(r.list,[false,false,true,true]);
});
test('识别折衷异写与共识用语',()=>{
  const r=U.rules(['折衷。','学界一般认为。'],S.demo1Rules);
  assert(r.flags[0][0].length&&r.flags[1][1].length);
});
test('比较组内二元组，跳过缺标记与空集',()=>{
  const r=U.compare('独写｜甲乙\n模型｜甲乙\n模型｜甲，乙\n独写｜丙丁\n独写｜甲\n甲乙',L);
  assert.equal(r.invalid,2);assert.deepEqual(r.scores.map(x=>x.mean),[1,0]);
});
test('单段无配对',()=>assert.equal(U.compare('独写｜甲乙',L).scores[1].mean,null));
for(const [label,patch] of [
  ['页内格式',{page_state:[]}],['选区',{page_state:{D01:{picked:[-1]}}}],['阈值',{page_state:{D01:{k:0}}}],
  ['关系',{page_state:{D02:{rel:null}}}],['缺行',{matrix:[null]}],['条件',{page_state:{D04:{cid:'D2A'}}}]
]) test('拒收坏记录 '+label,()=>assert(!L.importThrough(JSON.stringify({...L.emptyThrough(),...patch})).ok));
test('贯穿记录恢复选区、分工与圈句',()=>{
  const t=L.emptyThrough();t.page_state={D01:{picked:[1]},D03:{bins:{主张:'quote'}},D04:{isay:{a:0}}};
  assert.deepEqual(L.importThrough(L.exportThrough(t)).record.page_state,t.page_state);
});
test('原课前矩阵保持初填标记',()=>{
  const entry=publicData.packs.flatMap(p=>p.entries).find(e=>e.id==='matrix-fig1-4col');
  assert(entry.text.split('\n').find(t=>t.includes('黄彰健')).includes('需回原文'));
});
test('恢复前检查回答的数据类型',()=>{
  assert(!L.importThrough(JSON.stringify({...L.emptyThrough(),runs:[{run_id:'a',reply:7}]})).ok);
});
