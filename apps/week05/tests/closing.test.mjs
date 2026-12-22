// 候选，未经教师确认。仅公开输入、虚构例及协议替身。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createRequire} from 'node:module';
import * as A from '../../../modules/history-demo/advanced.mjs';
import {webcrypto} from 'node:crypto';
const require=createRequire(import.meta.url);
const M=require('../../../modules/history-demo/math.js');
const O=require('../src/assets/revision/opening-data.js');
const F=require('../src/assets/revision/closing-data.js');
const G=require('../src/assets/revision/relations-data.js');
const sources=require('../src/assets/materials/sources.json');
const pages=require('../../../docs/week05/page-map.json');
const originalTerms=require('../../../docs/week05/glossary.json');
const glossary=F.forLecture(originalTerms);
const preparedAPI=require('../src/assets/revision/api-examples.json');
const read=x=>readFileSync(new URL('../src/assets/revision/'+x,import.meta.url),'utf8');
const service=read('services.mjs');
const sparse=runInNewContext('('+service.slice(service.indexOf('function sparse('),service.indexOf('const prepared =')).trim()+')');
const sample={id:'shide',projectId:'p',title:'同号构造',private:true,kind:'史料',paragraphs:[{id:'S1',text:'检查渡口通行。'}]};
function lab(id,settings={},workspace={}){
  let rev='first';
  const calls=[],all=structuredClone([...sources,sample]);
  const db={sources:()=>all,revision:()=>rev,workspace:()=>structuredClone(workspace),runs:()=>[],saveWorkspace:async(k,v)=>{workspace=structuredClone(v);},saveRun:async()=>{}};
  const window={W5Opening:O,W5Relations:G,W5Closing:F,LabMath:M,Deck:{esc:v=>String(v??''),DATA:{glossary}},W5Tasks:{比较:'核对'},
    W5Chat:{ready:()=>true,settings:()=>({model:'替身',baseUrl:'https://example.invalid'}),chat:async messages=>{
      calls.push(messages);
      return {text:'协议替身 [S4]',model:'替身',seconds:.2,finishReason:'stop'};
    }}};
  const assertCloudPermission=runInNewContext('('+service.slice(service.indexOf('function assertCloudPermission'),service.indexOf('function rankDense')).trim()+')',{window,URL});
  const host={id,s:{...structuredClone(F.initial[id]),...settings},persist(){},render(){},service:{corpus:db,preparedAPI,A,sparse,assertCloudPermission,
    sha256:async()=> 'test',rankDense:(v,rs)=>rs.map(x=>({...x,score:.4})),embedding:{encode:async xs=>xs.map(()=>[1,0]),model:'替身'}},querySelector:()=>null};
  runInNewContext(read('closing.js'),{window,crypto:webcrypto,AbortController,structuredClone,performance});
  const l=new window.ClosingLab(host,{btn:(k,x)=>x,sel:(k,x)=>x,show:(v,n)=>String(v??'').slice(0,n),jump:(i,t)=>t});
  l.render();l.calls=calls;l.all=all;l.work=()=>workspace;l.revise=()=>{rev+='a';l.invalidate();};
  l.click=(k,a,v='')=>l.act(k,a,k,{value:v});return l;
}
test('最后四页顺序、课时、组件',()=>{
  assert.deepEqual(pages.slice(-4).map(x=>x.id),Object.keys(F.initial));
  assert.deepEqual(pages.slice(-4).map(x=>x.minutes),[20,5,0,0]);
  assert.ok(pages.slice(-4).every(x=>x.component==='opening-lab'));
});
const replay=preparedAPI.results.find(x=>x.name==='固定与工具检索对照');
const t=F.trace(replay.result);
test('按 tool_call_id 回接四次真实查询',()=>{
  assert.deepEqual(t.requests.map(x=>x.ids),[['S4','S6','S5'],['S4','S1','S3'],['S6','S1','S5'],['S4','S2','S1']]);
  assert.deepEqual(t.requests.map(x=>x.round),[1,1,2,2]);
});
test('检索次数、重复段次、标引和模型调用分开',()=>{
  assert.deepEqual(t.routes.map(x=>[x.total,x.ids.length,x.calls,x.cited.length]),[[3,3,1,3],[12,6,3,6]]);
  assert.equal(t.stop,'stop');assert.equal(t.budget,3);assert.equal(t.limit,3);
});
test('两路回答取原输出，分别计时',()=>{
  assert.equal(t.routes[0].output,replay.result.trace.fixed.output);
  assert.equal(t.routes[1].output,replay.result.trace.agent.at(-1).output.text);
  assert.equal(t.routes[1].seconds.toFixed(2),'8.22');
});
test('五项备讲用各自当时的问题和输入',()=>{
  const l=lab('D22',{panel:3});
  ['筛选','抽取','释义','概括','验证'].forEach((name,i)=>{l.s.extra=i;assert.match(l.render(),/预存回放/);assert.equal(l.tasks.result.runs.filter(r=>r.task!=='比较')[i].task,name);});
});
test('空白判断不能载入或调用',async()=>{
  const l=lab('D22',{answer:'  '});await l.click('load');assert.ok(!l.result);
  await l.execute('compare');assert.equal(l.calls.length,0);assert.match(l.msg,/独立判断/);
});
test('预存记录和判读表可接续，不按当前预算重算旧例',async()=>{
  const l=lab('D22',{answer:'待核',budget:2});await l.click('load');
  for(let step=0;step<4;step++){l.s.step=step;assert.match(l.render(),/预存回放/);}
  l.s.panel=2;l.s.fixed0='试判';assert.match(l.render(),/试判/);
  const next=lab('D22',l.s,l.work());assert.equal(next.result.trace.budget,3);assert.equal(next.calls.length,0);
});
test('单项阅读冻结输入，追问保留旧问题',async()=>{
  const l=lab('D22',{answer:'已读'});await l.execute('readLive');
  assert.ok(l.result.session.records.length);
  l.s.query='别的问题';l.s.followup='核对';await l.execute('follow');
  assert.match(l.calls[1][1].content,/章學誠/);assert.equal(l.result.chat.at(-2).content,'核对');
});
test('本机材料须一次一准，旧对话不能绕过撤回',async()=>{
  const l=lab('D22',{answer:'已读',scopeKey:F.key(sample),query:'通行'});
  await l.execute('readLive');assert.equal(l.calls.length,0);
  l.cloud=true;await l.execute('readLive');assert.equal(l.calls.length,1);
  assert.equal(l.cloud,false);l.s.scopeKey='';l.s.followup='追问';await l.execute('follow');
  assert.equal(l.calls.length,1);assert.match(l.msg,/本机导入/);
});
test('模型不查工具时如实记录零次检索',async()=>{
  const l=lab('D22',{answer:'独立'});await l.execute('compare');
  assert.equal(F.trace(l.result).requests.length,0);assert.equal(l.calls.length,2);
});
test('四处回看各到公开原段，不混用本机同号材料',()=>{
  const l=lab('D23');
  for(let i=0;i<4;i++){l.s.panel=i;l.render();assert.ok(l.quotes.every(x=>!x.m.private&&x.r.text));}
});
test('构造例独立于当前项目，检索实算',async()=>{
  const l=lab('D24');assert.equal(l.scope().length,3);
  await l.click('bm');assert.deepEqual(Array.from(l.kept(),x=>x.id),['T甲','T乙']);
  assert.equal(l.all.length,4);
});
test('同号来源不混入内置十段',()=>{
  const l=lab('D24',{mode:'local'});assert.equal(l.units().length,1);assert.equal(l.units()[0].text,sample.paragraphs[0].text);
});
test('两个本机项目出现同号时仍可分别选择',()=>{
  const l=lab('D24',{mode:'local'});l.all.push({...sample,projectId:'p2'});
  assert.equal(new Set(l.units().map(x=>x.id)).size,2);
  l.s.scopeKeys=[F.key(sample)];assert.equal(l.units().length,1);assert.equal(l.units()[0].origin,F.key(sample));
});
test('同号重导后不沿用缓存或下游判断',async()=>{
  const l=lab('D24',{mode:'local'});await l.click('bm');assert.equal(l.kept().length,1);
  l.all.at(-1).paragraphs[0].text='修订段';l.revise();assert.equal(l.kept().length,0);assert.equal(l.units()[0].text,'修订段');
});
test('撤去教师稿许可后保留段清空',async()=>{
  const l=lab('D24',{mode:'local',scopeKeys:[F.key(sample)],allowTeacher:true});l.all.at(-1).kind='教师研究产物';
  await l.click('bm');assert.equal(l.kept().length,1);
  l.update({dataset:{k:'allowTeacher'},type:'checkbox',checked:false});
  assert.equal(l.kept().length,0);assert.equal(l.scope().length,0);
});
test('缩短切分上限，段号和原句可复查',()=>{
  const l=lab('D24',{unitSize:10});assert.ok(l.units().length>3);
  for(const u of l.units()){assert.ok([...u.text].length<=10);assert.ok(l.scope().some(m=>m.paragraphs.some(r=>r.id===u.parentId&&r.text.includes(u.text))));}
});
test('七步及备份读回，构造答复不调用接口',async()=>{
  const l=lab('D24',{manual:'只见行人'});await l.click('bm');await l.click('exampleAnswer');
  for(let t=0;t<7;t++){l.s.through=t;assert.match(l.render(),/教学构造/);}
  await l.click('citeUnit',null,'T甲');await l.click('weight','2');
  assert.equal(l.grade().P,1);assert.equal(l.grade().R,.5);assert.equal(l.calls.length,0);
  const next=lab('D24',l.s,l.work());assert.equal(next.grade().R,.5);assert.equal(next.kept().length,2);
});
test('未写判断时无法打开构造回答',async()=>{
  const l=lab('D24');await l.click('bm');await l.click('exampleAnswer');assert.ok(!l.run);
});
test('无命中不得借用上次排序或生成结果',async()=>{
  const l=lab('D24',{manual:'已读'});await l.click('bm');await l.click('exampleAnswer');
  l.s.query='zzzzz';await l.click('bm');assert.equal(l.kept().length,0);assert.ok(!l.run);
  await l.execute('dense');assert.match(l.msg,/命中/);
});
test('改保留预算后沿用检索，清空判读',async()=>{
  const l=lab('D24',{manual:'已读'});await l.click('bm');await l.click('exampleAnswer');
  l.update({dataset:{k:'budget'},type:'range',value:'1'});assert.equal(l.kept().length,1);assert.ok(!l.run);
});
test('改材料后恢复旧包，逐字不符时拒绝旧结果',async()=>{
  const l=lab('D24');await l.click('bm');const w=l.work();w.d24res.bm25[0].text='错误版本';
  assert.equal(lab('D24',l.s,w).kept().length,0);
});
test('改引文重置等级，分母含所有句子',()=>{
  const x=F.grades('甲\n乙',{0:{cite:'不在场',weight:1},1:{cite:'T甲',weight:.5}},[{id:'T甲'}],M);
  assert.deepEqual([x.cited,x.sum,x.P,x.R],[1,.5,.5,.25]);
});
test('本机重排记录模型与编码段，协议替身',async()=>{
  const l=lab('D24',{topN:1});await l.click('bm');await l.execute('dense');
  assert.equal(l.kept().length,1);assert.equal(l.kept()[0].cos,.4);
});
test('取消后丢弃迟到的向量响应',async()=>{
  const l=lab('D24');await l.click('bm');const p=l.execute('dense');l.cancel();await p;
  assert.ok(!l.res.dense);assert.equal(l.busy,false);
});
test('D25 二十词与八式逐一显示，首次讲解有页可回',()=>{
  const l=lab('D25');let n=0;
  for(const t of F.filter(glossary,l.s)){
    l.s.selectedTerm=t.term;l.s.panel=1;assert.ok(l.render().includes(t.term));assert.ok(pages.some(x=>x.id===t.first_slide));
    if(t.formulaHtml){n++;assert.ok(l.render().includes(t.formulaHtml));}
  }
  assert.equal(n,8);assert.equal(F.filter(glossary,l.s).length,20);
});
test('分组和检索同时生效，空集可恢复',async()=>{
  const l=lab('D25',{termQuery:'DICE',group:'0'});assert.match(l.render(),/没有匹配/);
  await l.click('resetTerms');assert.equal(F.filter(glossary,l.s).length,20);
  l.s.termQuery='DICE';assert.ok(F.filter(glossary,l.s).some(t=>t.term==='Dice系数'));
});
test('未提交的检索不改变正文、分页、回链与别称',async()=>{
  const l=lab('D25',{panel:1,leaf:1});let opened;
  l.open=(name,copy)=>{opened={name,copy};};
  const el={dataset:{k:'termQuery'},value:'杰卡德',type:'text',isConnected:true};
  l.input(el);l.edited(el);
  assert.deepEqual([l.s.termQuery,l.s.panel,l.s.leaf],['',1,1]);
  assert.match(l.render(),/首次讲解 D03/);
  await l.click('alias');assert.equal(opened.name,'知识库');
  await l.click('filterTerms');assert.match(l.render(),/首次讲解 D11/);
  await l.click('alias');assert.equal(opened.name,'杰卡德系数');
  assert.equal(l.s.panel,0);assert.equal(l.s.leaf,0);
});
test('无命中草稿与提交后的空集均可安全处理，清空时丢弃草稿',async()=>{
  const l=lab('D25');let count=0;
  l.open=name=>{count++;assert.equal(name,'知识库');};
  l.input({dataset:{k:'termQuery'},value:'zzzz'});
  await l.click('alias');assert.equal(count,1);
  await l.click('filterTerms');assert.match(l.render(),/没有匹配/);
  await l.click('alias');assert.equal(count,1);assert.doesNotMatch(l.render(),/别称与位置/);
  l.input({dataset:{k:'termQuery'},value:'未提交词'});
  await l.click('resetTerms');assert.doesNotMatch(l.render(),/未提交词/);assert.match(l.render(),/20 条/);
});
test('检索回车避开输入法组词，提交后恢复检索框焦点',()=>{
  const l=lab('D25');let focused=false;
  const input={value:'杰卡德',focus(){focused=true;}};
  l.host.querySelector=()=>input;l.host.querySelectorAll=()=>[];
  l.after();
  input.onkeydown({key:'Enter',isComposing:true});assert.equal(l.s.termQuery,'');
  input.onkeydown({key:'Enter',isComposing:false,preventDefault(){}});
  assert.equal(l.s.termQuery,'杰卡德');assert.ok(focused);assert.match(l.render(),/首次讲解 D11/);
});
for(const [term,figure,first] of [['语义切分',3,'D06'],['编辑距离',9,'D12'],['出处追溯',14,'D16']]){
  test(term+'的网页讲义图号、检索、完整词条和首次讲解相符',()=>{
    const page=lab('D25',{termQuery:'讲义图 '+figure,panel:1});
    const entries=F.filter(glossary,page.s);
    assert.equal(entries.length,1);
    assert.equal(entries[0].term,term);
    assert.equal(entries[0].first_slide,first);
    assert.ok(page.render().includes('首次讲解 '+first));
    const shown=[];
    for(let i=0;i<8;i++){page.s.leaf=i;shown.push(page.render());}
    assert.ok(shown.some(s=>s.includes('讲义图 '+figure+'）')));
    assert.deepEqual(entries[0].paragraphs.join('').match(/讲义图 \d+/g),['讲义图 '+figure]);
  });
}
test('讲义图号订正不改写原词表，可重复装配',()=>{
  assert.notEqual(originalTerms,glossary);
  assert.deepEqual(F.forLecture(glossary),glossary);
  const ids=g=>JSON.stringify(g).match(/讲义图 \d+/g);
  assert.deepEqual(ids(glossary),['讲义图 3','讲义图 9','讲义图 14']);
  assert.deepEqual(F.filter(glossary,{termQuery:'讲义图 12',group:''}),[]);
});
