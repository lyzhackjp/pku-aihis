// 第十一周 D15–D19 · 候选，未经教师确认。使用公开练习与测试构造。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),L=require('../prototype/w11-lib.js');
const {footnotes:n}=require('../../../docs/week11/examples/footnotes.jia.example.json');
const {bib:b}=require('../../../docs/week11/examples/bib.jia.example.json');
const run=(index,t)=>L.bibCrossCheck(n,b.map((r,i)=>i===index?{...r,text:t}:r));
for(let split=1;split<=7;split++)test('分页线 '+split,()=>{
  const rows=n.map((r,i)=>({...r,doc_page:i<split?1:2}));
  const z=L.noteRules(rows);
  assert.equal(z.notes[6].ibid_first_on_page,split===6);
  assert.equal(z.notes[split].label,'①');
  assert.equal(L.noteRules(rows,{restart:false}).notes[split].label,L.noteLabel(split+1,'EnclosedCircle'));
});
test('去 B1 留 B2，第一注仍有一项漏列',()=>{
  const r=L.bibCrossCheck(n,b.slice(1));
  assert.deepEqual(r.missing.map(c=>c.key),['1-1','2-1']);
  assert.equal(r.cites[1].link,'B2');assert.equal(r.cites[1].year,'2002');
  assert.equal(r.cites[0].year,'1983');
});
test('注内多引，第二项年份不能取第一项',()=>{
  const r=run(1,b[1].text.replace('2002','1983'));
  assert.deepEqual(r.cites[1].fields,['year']);
});
test('作者改动须人工核定，改配后列出字段',()=>{
  const m=b.map((r,i)=>i? r : {...r,text:r.text.replace('丁文江','丁某')});
  assert.equal(L.bibCrossCheck(n,m).cites[0].link,'');
  assert.deepEqual(L.bibCrossCheck(n,m,{'1-1':'B1'}).cites[0].fields,['author']);
});
test('同上不越过无来源的注，前注多引不任选其一',()=>{
  const foot=(text,j)=>({text,note_id:String(j)});
  const r=L.bibCrossCheck([n[0].text,'同上。',n[5].text,'缺引','同上。'].map(foot),b);
  assert.deepEqual(r.missing.map(c=>c.note_id),['1','3','4']);
});
test('同上承前，仍可回查两条不同页码',()=>{
  const r=L.bibCrossCheck(n,b);
  assert.match(r.cites[7].prior,/33—35/);assert.match(r.cites[7].text,/38/);
});
test('并列候选保留未配，手动排除和手选分开',()=>{
  const twice=b.concat({...b[0],ref_id:'N1'});
  for(const [o,x] of [[{},''],[{'1-1':'N1'},'N1'],[{'1-1':''},'']])assert.equal(L.bibCrossCheck(n,twice,o).cites[0].link,x);
});
test('单字题名与分号分隔',()=>{
  const r=L.bibCrossCheck([{note_id:'1',text:'甲：《山》；乙：《水》'}],[{ref_id:'R1',text:'乙：《水》'}]);
  assert.equal(r.missing.length,1);assert.equal(r.cites[1].link,'R1');
});
for(const [v,text] of [['存疑','存疑'],['有误','有误'],['对','未填全'],['—','未填全']])test('核验表 '+v,()=>{
  const r=L.checkedNotes(n,{1:{page_ok:v,reason:'有误二字只作例子'},2:{quote_ok:''}});
  assert.equal(r.length,1);assert.equal(r[0].decision_raw,text);assert.equal(r[0].decision,({存疑:'存疑',有误:'成立'})[text]??null);
});
test('核验记录重编之后仍有总号',()=>{
  const r=L.checkedNotes([{note_id:'7',doc_page:2,number_on_page:1}],{7:{reason:'回查'}})[0];
  assert.match(r.target,/第 2 页 ① · 总第 7 注/);
});
test('使用说明不替学生承诺已核实，正文省名仍须附过程',()=>{
  const d=L.buildDeclaration({}).text;
  for(const s of ['〔核实后由本人确认〕','问题序列','原始生成内容','代码片段','逐项逐行','法律与学术责任'])assert.ok(d.includes(s));
  assert(!L.buildDeclaration({confirmed:true}).text.includes('核实后'));
  assert(!L.buildDeclaration({unused:true,tool:'测试'}).text.includes('测试'));
});
test('CSV 保留改前改后，引号和换行转义',()=>{
  const csv=L.tableCSV({...L.emptyThrough(),edits:[{removed:'原',added:'改',reason:'=1\n"句"'}]});
  assert.match(csv,/原 → 改/);assert.ok(csv.includes("'=1\n"+'""句""'));
});
for(const [id,x] of [
  ['D15',{breakAfter:8}],['D15',{restart:'false'}],['D16',{bib:[{ref_id:'B1'}]}],
  ['D16',{links:['B4']}],['D16',{bib:[b[1],b[1]]}],['D16',{ownBib:3}],
  ['D17',{positions:null}],['D17',{rows:{1:null}}],['D17',{rows:{1:{page_ok:'是'}}}],
  ['D18',{decl:{attachments:[{}]}}],['D18',{decl:{checks:'xx'}}],['D18',{decl:{confirmed:'false'}}],
  ['D19',{mine:2}],['D19',{open:'5|1'}]
])test('坏记录 '+id+JSON.stringify(x).slice(0,24),()=>{
  const t=L.emptyThrough();t.page_state[id]=x;assert(!L.importThrough(L.exportThrough(t)).ok);
});
for(const source of ['yes','partial','no'])test('页码提示不夺取排序权 '+source,()=>{
  const args={problem:'引文与转述可疑',sources_in_hand:source,note_count:30};
  const r=L.recommendSteps({...args,page_systems:'原刊页、图号'});
  assert.match(r.locator,/原刊页、图号/);assert.deepEqual(r.first,L.recommendSteps(args).first);
  assert.equal(r.first.includes('深度审读'),source!=='no');
  assert.equal(L.recommendSteps({...args,note_count:31}).first[0],'注释核验');
});
test('空壳和破损的整份导出不得清空先前记录',()=>{
  const t=JSON.parse(L.exportThrough(L.emptyThrough()));
  assert(!L.importThrough(JSON.stringify({format:t.format})).ok);
  delete t.register;
  assert(!L.importThrough(JSON.stringify(t)).ok);
  assert(!L.importThrough(JSON.stringify({...t,register:null})).ok);
  assert(L.importThrough(JSON.stringify({format:t.format,page_state:{D17:{rows:{}}}})).ok);
});
const example=L.checkedNotes(n,{1:{quote_ok:'有误',reason:'据原页'}})[0];
const restore=register=>L.importThrough(L.exportThrough({...L.emptyThrough(),register}));
for(const k of ['reg_id','kind','target','content','proposer'])test('登记行缺 '+k+' 拒收整份备份',()=>{
  const r={...example};delete r[k];assert.equal(restore([r]).ok,false);
});
test('空登记行、假类型、重复编号不能覆盖原始记录',()=>{
  for(const bad of [{},{...example,kind:'typo'},{...example,proposer:{}},{...example,reason:12},
    {...example,proposer:{kind:'author',run_id:{}}},{...example,content:[]}]){
    assert.equal(restore([bad]).ok,false);
  }
  assert.equal(restore([example,example]).ok,false);
});
test('核注通用判断与原值并存，旧判断、无错误和不适用往返',()=>{
  const {registerRow}=require('../../../docs/week11/schemas/w11-structures.schema.json').$defs;
  for(const [v,raw,common] of [['有误','有误','成立'],['对','未见错误','不成立'],['存疑','存疑','存疑'],['—','不适用',null]]){
    const r=L.checkedNotes(n,{1:{page_ok:v,quote_ok:v,para_ok:v,transfer:v}})[0];
    assert(registerRow.properties.decision.enum.includes(r.decision));
    assert.equal(r.decision,common);assert.equal(L.registerDecision(r),raw);
    assert.deepEqual(restore([r]).record.register,[r]);
    const old={...r,decision:raw};delete old.decision_raw;
    assert.equal(L.registerDecision(restore([old]).record.register[0]),raw);
    assert(L.tableCSV({...L.emptyThrough(),register:[r]}).includes('"'+raw+'"'));
  }
  const old={...example,decision:'成立',decision_raw:null,target:'1'};
  assert.deepEqual(restore([old]).record.register,[old]);
});
for(const kind of Object.keys(L.DECISIONS))test('按视图核登记判断 '+kind,()=>{
  const row={...example,kind,decision_raw:null,from_page:null};
  for(const decision of [...L.DECISIONS[kind],null])assert(restore([{...row,decision}]).ok);
  for(const decision of [123,'误植值','__proto__','',kind==='note_check'?'采纳':'未见错误'])
    assert(!restore([{...row,decision}]).ok);
});
test('旧值先转码，核注原文与通用判断须相符',()=>{
  const r={...example,kind:'diagnosis',from_page:'D06',decision:'部分采纳',decision_raw:null};
  const row=restore([r]).record.register[0];
  assert.equal(row.decision,'修正');assert.equal(row.decision_raw,'部分采纳');
  for(const decision_raw of ['未填全','未见错误','误植值','存疑'])assert(!restore([{...example,decision_raw}]).ok);
  assert(restore([{...example,decision:'有误'}]).ok);
});
test('同书两注均错年，保留两个位置，书目只计一条',()=>{
  const t=L.bibCrossCheck(['8','16'].map((page,i)=>({note_id:String(i+1),text:'甲：《山海》，2001年，第'+page+'页。'})),[{ref_id:'R1',text:'甲：《山海》，2003年。'}]);
  assert.equal(t.changed.length,1);assert.equal(t.cites.filter(x=>x.fields.length).length,2);
  assert.deepEqual(t.matched.R1,['1','2']);
});
