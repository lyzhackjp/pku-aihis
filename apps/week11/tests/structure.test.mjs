// D05–D09，候选，未经教师确认。只用公开件与构造输入。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import vm from 'node:vm';
const req=createRequire(import.meta.url),X=req('../prototype/structure-tools.js'),L=req('../prototype/w11-lib.js');
const ctx={window:{}};
for(const n of ['data','w11-examples'])vm.runInNewContext(fs.readFileSync(new URL('../prototype/data/'+n+'.js',import.meta.url),'utf8'),ctx);
const ps=JSON.parse(JSON.stringify(ctx.window.W11_EXAMPLES['paragraphs.jia'].paragraphs));
const part=ctx.window.DECK_DATA.pages.slice(5,10);
test('第二节保留五页与时间',()=>{assert.equal(part.reduce((s,p)=>s+p.minutes,0),37);assert(part.every(p=>p.status==='implemented'));});
test('调整副本段序，原件不动',()=>{
  const moved=X.move(ps,6,1);
  assert.equal(moved[1].para_id,'P7');assert.equal(ps[1].para_id,'P2');
  const flag=a=>L.outlineRules(a).flags.some(f=>f.rule==='问题晚出');
  assert(flag(ps));assert(!flag(moved));
});
test('甲稿 P3 和 P6 重合系数按较短集合算',()=>{
  const s=L.outlineRules(ps).similarity.find(x=>x.a==='P3'&&x.b==='P6');assert.equal(s.overlap,14/41);
});
const sample={run_id:'D2A_kimi_2',reply:'〔6〕与〔7〕连续总结，功能重复。'};
for(const [tag,props,score,n] of [['空白',{}, {},4],['已评准确',{}, {'3|acc':'2'},5],['已评切题',{}, {'3|key':'1'},5],['理由',{reason:'待查'},{},5],['决定',{decision:'修正'},{},5]]){
  test('第四条有无填写 · '+tag,()=>{
    const rows=[{},{},{},{reg_id:'diag-4',_construct:true,...props}];
    X.offer(rows,score,sample);X.offer(rows,score,sample);
    assert.equal(rows.length,n);assert.equal(rows.at(-1).reg_id,'D2A_kimi_2-2');
  });
}
test('只认原句',()=>{const rows=[];X.offer(rows,{},{...sample,reply:'意见不同'});assert.equal(rows.length,0);});
test('清空处理重新送出保留其他页',()=>{
  const t=L.emptyThrough();t.register.push({from_page:'D10',reg_id:'x'});
  X.publish(t,'D06',[{reg_id:'a',decision:'采纳'},{reg_id:'b',decision:null}]);assert.equal(t.register.length,2);
  X.publish(t,'D06',[]);assert.deepEqual(t.register.map(r=>r.reg_id),['x']);
});
const f={run_id:'a',finding_text:'教学构造',error_id:'E1',decision:'成立'};
test('改判删行再送，发现与登记同步',()=>{
  const t=L.emptyThrough();t.findings.push({finding_id:'a'});
  X.publish(t,'D07',[f,f]);X.publish(t,'D07',[{...f,decision:'存疑'}]);
  assert.equal(t.findings.length,2);assert.equal(t.findings[1].matched,0);assert.equal(t.register.length,1);
  X.publish(t,'D07',[]);assert.equal(t.register.length,0);assert.equal(t.findings[0].finding_id,'a');
});
for(const [tag,patch,n] of [['归属',{error_id:'Q3'},0],['解释',{error_id:'interp'},0],['改判',{decision:'存疑'},0],['判否',{decision:'不成立'},0],['异组',{run_id:'b'},0],['重复',{},1]]){
  test('计数 · '+tag,()=>assert.equal(X.pool([{...f,...patch},{...f,...patch}],['a']).union.length,n));
}
test('追加 E3 与撤下',()=>{
  const input=[f,{...f,error_id:'E2'}],rows=[...input,{...f,run_id:'b',error_id:'E3'}];
  assert.equal(X.pool(rows,['a','b']).recallUnion,1);assert.equal(X.pool(input,['a','b']).recallUnion,2/3);
});
const im=(before,after)=>({before,after,error_id:'u'});
for(const [tag,text,items,count] of [
 ['空片段','甲',[im('','乙')],0],['重复','甲甲甲',[im('甲甲','乙')],0],['缺字','甲',[im('丙','乙')],0],
 ['无变化','甲',[im('甲','甲')],0],['重叠','甲乙丙',[im('甲乙','丁'),im('乙丙','己')],1],
 ['不可在修改结果上再植入','甲乙丙',[im('乙','丁'),im('丁','己')],1],
 ['按原文定位','甲乙丙',[im('丙','丁'),im('甲','甲甲')],2]]){
  test('有效植入 · '+tag,()=>assert.equal(X.apply(text,items).spans.length,count));
}
test('缺原文不计成功核验',()=>assert(X.check('“甲乙丙丁”',[im('乙','己')],{}).need));
test('替换引号内的一个字产生新提示，另一处同字不算',()=>{
  const r=X.check('先甲。“甲乙丙丁”。',[im('先甲','先戊'),im('甲乙','戊乙')],{source:'甲乙丙丁'});
  assert(!r.list[0].hit);assert(r.list[1].hit);
});
test('未标页时留空',()=>assert.equal(X.inspect('“甲乙丙丁”',{source:'甲乙丙丁'}).rows[0].where,'未定位印页'));
test('构造人名与限定并列',()=>{
  const base='〔原刊第8页〕甲生说少数人。①';
  const r=X.check(base,[im('少数人','人人'),im('甲生','乙生')],{entries:{a:{text:'甲生'}},cites:{8:{'①':'a'}},roster:{甲生:'甲生',乙生:'乙生'}});
  assert.equal(r.spans.length,2);assert(!r.list[0].hit);assert(r.list[1].hit);
});
for(const [id,options] of [['D05',{overlap:-1}],['D05',{paras:[null]}],['D05',{drafts:[{}]}],['D06',{rows:[{}]}],['D06',{score:null}],
  ['D07',{findings:[null]}],['D07',{form:null}],['D08',{grid:{}}],['D08',{src:'unknown'}],['D09',{saved:[{}]}],['D09',{implants:[null]}]]){
  test('拒绝坏记录 '+id+' '+Object.keys(options)[0],()=>assert(!L.importThrough(JSON.stringify({...L.emptyThrough(),page_state:{[id]:options}})).ok));
}
test('原有备份段落可恢复',()=>{
  const t=L.emptyThrough();t.page_state={D05:{paras:ps},D06:{rows:null},D07:{findings:[f]},D08:{grid:null},D09:{form:{cat:'归属'}}};
  assert.deepEqual(L.importThrough(L.exportThrough(t)).record.page_state,t.page_state);
});
test('多处变动保留段尾和未改副本',()=>{
  assert.equal(X.apply('整段保留',[]).text,'整段保留');
  assert.equal(X.apply('甲乙丙丁。①',[im('丙','木'),im('甲','土土')]).text,'土土乙木丁。①');
});
test('构造运行即使编号、原句与示范一样，送出时仍标教学构造',()=>{
  for(const marker of [{mode:'teaching-construct'},{mode:'replay',origin_mode:'teaching-construct'}]){
    const rows=[],t={register:[]};
    X.offer(rows,{},{...sample,...marker});rows[0].decision='修正';X.publish(t,'D06',rows);
    assert.match(t.register[0].proposer.name,/教学构造/);
    assert.equal(t.register[0].proposer.run_id,null);
  }
});
for(const [label,quote,src,page] of [
  ['二字原文','聖明','〔原刊第8页〕聖明。國民の確信。','8'],
  ['单字假名','の','〔原刊第9页〕國民の確信。','9'],
  ['英词','treaty','〔原刊第3页〕The treaty was signed.','3'],
  ['未注页码','聖明','聖明。',null],
  ['跨页','聖明','〔原刊第8页〕聖〔原刊第9页〕明。','8'],
  ['取完整出处','聖明','〔原刊第7页〕聖。〔原刊第8页〕聖明。','8']]){
  test('D09 短引 · '+label,()=>{
    const r=X.inspect('“'+quote+'”',{source:src}).rows[0];
    assert.equal(r.label,'引号内相同');assert.equal(r.where,page?'原刊起页 '+page:'未定位印页');
  });
}
test('D09 长短引同源，只改短引一字后只计一处新增，不能拿单字的页码充当整句出处',()=>{
  const base='“聖明”与“國民の確信”。',opt={source:'〔原刊第8页〕聖明。國民の確信。'};
  const before=X.inspect(base,opt);
  assert.deepEqual(before.rows.map(r=>r.label),['引号内相同','引号内相同']);
  const r=X.check(base,[im('明','名')],opt);
  assert.equal(r.rows[0].label,'引号内未全同');assert.equal(r.rows[0].where,'未定位印页');
  assert(r.spans[0].hit);assert(!r.rows[1].fresh);assert(r.rows[1].ok);
});
test('D09 仅有两个散字不算相同',()=>{
  assert.equal(X.inspect('“聖明”',{source:'聖人英明'}).rows[0].label,'引号内未全同');
});
for (const [tag,lead,match] of [
  ['逗号','〔原刊第27页〕','四月，初刊'],
  ['空白','前一段。'.repeat(45)+'〔原刊第27页〕'+ '叙述。'.repeat(40),'四 月　初刊'],
  ['控制符和兼容字','〔原刊第27页〕\n㍿\t\u200b𠮷','四月\n初刊'],
  ['越页','〔原刊第27页〕','四月〔原刊第28页〕初刊']
]){
  test('D09 首次命中回原字 · '+tag,()=>{
    const source=lead+match+'。'+'附表另列。'.repeat(24)+'〔原刊第29页〕四月初刊，重排。';
    const r=X.inspect('某文称“四月初刊”。',{source}).rows[0];
    assert.equal(r.where,'原刊起页 27');assert.equal(r.srcStart,lead.length);
    assert.equal(source.slice(r.srcStart,r.srcEnd),match);
  });
}
test('首字在无标页的段内，不能借下一页作起页',()=>{
  const q=X.inspect('“聖明”',{source:'聖〔原刊第8页〕明。'}).rows[0];
  assert(q.ok);assert.equal(q.where,'未定位印页');assert.equal(q.srcStart,0);
});
for(const [name,prefix,match,quote] of [
  ['年后无标点','1898年','京师大学堂','京师大学堂'],
  ['年后有逗号','1898年，','京师大学堂','京师大学堂'],
  ['年紧随数字','1898','年京师','年京师'],
  ['全角数字与换行','正文\n１８９８年','京师，大学堂','京师大学堂'],
  ['拉丁字母和假名','論文A','の刊行','の刊行'],
  ['西文整词紧邻汉字','原称','Treaty','treaty'],
  ['兼容字和补充平面','㍿7','𠮷野','𠮷野'],
  ['页标分开年和词','1898年','京师〔原刊第8页〕大学堂','京师大学堂']
]){
  test('D09 中西文边界 · '+name,()=>{
    const lead='〔原刊第7页〕'+prefix;
    const source=lead+match+'成立。〔原刊第9页〕'+quote+'。';
    const q=X.inspect('提到“'+quote+'”。',{source}).rows[0];
    assert(q.ok);assert.equal(q.where,'原刊起页 7');assert.equal(q.srcStart,lead.length);
    assert.equal(source.slice(q.srcStart,q.srcEnd),match);
  });
}
for(const [name,source] of [
  ['单页标','〔原刊第7页〕'],['数页标','〔原刊第7页〕\n〔原刊第8页〕'],
  ['零宽符及空格','\u200b　\t\n'],['标点和页标','……〔原刊第7页〕。 、！'],
  ['仅引号','「」“”']
]){
  test('D09 所引原文无可比文字 · '+name,()=>{
    const r=X.check('提到“京师大学堂”。',[im('京师','京城')],{source});
    assert.equal(r.need,'所引原文');assert.equal(r.rows.length,0);assert(!r.spans[0].hit);
  });
}
test('D09 西文单词不可只核中局部',()=>{
  assert.equal(X.inspect('“treat”',{source:'〔原刊第7页〕treaty成立'}).rows[0].label,'引号内未全同');
});
test('D09 非空原文即使未标页也可核，允许单字',()=>{
  const r=X.inspect('“京”',{source:'〔原刊第7页〕京'});assert(!r.need);assert(r.rows[0].ok);
});
test('D09 年份后改字只计实际变化的引文',()=>{
  const r=X.check('记载提到“京师大学堂”。',[im('京师','京城')],{source:'〔原刊第7页〕1898年京师大学堂成立。'});
  assert(r.spans[0].hit);assert(!r.rows[0].ok);assert.equal(r.rows[0].where,'未定位印页');
});
const code='D2P_kimi_3';
const fixture={run_id:code,mode:'teaching-construct',reply:'自填测试'};
const replay={run_id:code,mode:'replay',reply:'测试回放'};
const mirror=[false,true].map(practice=>({practice,run_id:code,finding_id:'D07-x',finding_text:'同号',error_id:'E3'}));
test('回查课前判读时不得用同号试填充当原答',()=>{
  const r=X.reviewTarget({src:'reviewed',id:code},[fixture],mirror);
  assert.equal(r.run,undefined);assert.equal(r.item,undefined);
});
test('回查同号的模型和构造各自取原记录',()=>{
  for(const [src,n,run] of [['real',0,replay],['practice',1,fixture]]) {
    const r=X.reviewTarget({src,id:code},[fixture,replay],mirror);
    assert.equal(r.item,mirror[n]);assert.equal(r.run,run);
  }
});
test('按运行号回查，缺答不借同平台第一份',()=>{
  assert(!X.reviewTarget({src:'reviewed',id:code},[{...replay,run_id:'D2P_kimi_1'}],[]).run);
});
test('同次有两条发现按选中条目回查，略过非 D07 记录',()=>{
  const row={...mirror[1],finding_text:'乙'};
  const r=X.reviewTarget({src:'practice',id:code,index:1},[],[{...row,finding_id:'D10-y'},...mirror,row]);
  assert.equal(r.item,row);
});

test('D07 回查位置随备份保留，异常下标不接受',()=>{
  const state=L.emptyThrough();
  const trace={src:'reviewed',id:code,index:0};
  state.page_state.D07={tab:3,trace};
  assert.deepEqual(L.importThrough(L.exportThrough(state)).record.page_state.D07.trace,trace);
  trace.index=-1;
  assert(!L.importThrough(L.exportThrough(state)).ok);
});
