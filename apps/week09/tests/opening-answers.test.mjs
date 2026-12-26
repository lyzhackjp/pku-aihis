// 候选，未经教师确认。教学构造的回答只用于断言，不发布。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {createRequire} from 'node:module';
const L=createRequire(import.meta.url)('../prototype/w09-lib.js');
const load=f=>fs.readFileSync(new URL('../prototype/'+f,import.meta.url),'utf8');
function lab(tag='roles-lab') {
  const saved={},types={}, labels=[],entries=[],calls=[],confirmed=[];
  const rows=['甲。乙。','丙。','丁。'].map((reply,i)=>({run_id:'R'+i,card_id:'card-1a',preset:'deepseek',mode:'replay',
    origin_mode:'teaching-construct',model:'课堂示意',temperature:0.7,date:'2026-12-26',sample_index:i+1,reply,
    prompt:{messages:[{role:'user',content:'共同问题'}]}}));
  const ctx={window:{},matchMedia:()=>({matches:true}),AbortController};
  ctx.window.Deck={esc:s=>String(s),register:(id,t)=>types[id]=t,rerender:(x,s)=>x.html=s,
    store:{get:(k,d)=>saved[k]??d,set:(k,v)=>saved[k]=v}};
  ctx.window.W9={
    Lab:class {
      constructor(){this.localName=tag;this.s=this.defaults();}
      addEventListener(){} querySelector(){return null;}
      set(p){Object.assign(this.s,p);this.render();}
    },L,
    Mat:{entries:()=>entries,entry:id=>entries.find(x=>x.id===id),ident:e=>e.id},
    Through:{labelsFor:id=>labels.filter(l=>l.run_id===id),setLabel:(run_id,sentence_index,sentence,p)=>labels.push({run_id,sentence_index,sentence,...p}),add:(k,r)=>rows.push(r)},
    Confirm:{get:()=>confirmed},MODE_LABEL:{replay:'预存回放'},
    Model:{state:()=>({mode:'live',models:{deepseek:'课堂示意'}}),ready:()=>true,liveAvailable:()=>true,
      run:async(c,p,o)=>{calls.push({c,p,o});return {kind:'none'};}},
    candidates:(cid,p)=>rows.filter(r=>r.card_id===cid && r.preset===p)
  };
  vm.runInNewContext(load('data/w09-cards.js'),ctx);
  vm.runInNewContext(load('data/w09-public.js'),ctx);
  entries.push(...ctx.window.W9_PUBLIC.packs.flatMap(p=>p.entries));
  vm.runInNewContext(load('opening-answers.js'),ctx);
  const host=new types[tag]();
  const click=(oa,i=0)=>host.onClick({target:{closest:()=>({dataset:{oa,i,k:oa+'-'+i}})}});
  host.render();
  return {host,rows,click,labels,calls,confirmed,entries,model:ctx.window.W9.Model};
}
test('D02 同条件三次，点句逐级标注并取消',()=>{
  const {host,click}=lab();
  assert.match(host.html,/教学构造/);
  for(const m of ['三者一致','两者一致','各说各话',undefined]) {
    click('mark');assert.equal(host.currentMarks['R0|0'],m);
    if(m) assert.ok(host.html.includes(m+' <b>1</b>'));
  }
});
for(const key of ['model','temperature','prompt','reasoning_effort','model_returned','origin_mode']) {
  test('D02 不混计条件有异的样本 '+key,()=>{
    const {host,rows,click}=lab();
    rows[1][key]=key==='prompt'?{messages:[{role:'user',content:'另一问题'}]}:key==='temperature'?0.6:'另值';
    host.render();click('mark');
    assert.match(host.html,/采样条件有异/);assert.equal(Object.keys(host.currentMarks).length,0);
  });
}
test('D02 少一份提示须待核，只有两次采样不能标三者一致',()=>{
  const {host,rows,click}=lab();
  delete rows[1].prompt;host.render();assert.match(host.html,/温度待核/);
  rows.pop();host.render();click('mark');assert.match(host.html,/缺少三次采样/);
  assert.equal(Object.keys(host.currentMarks).length,0);
});
test('D01 超长回答逐段阅读，圈句保留原句及下标',()=>{
  const {host,rows,click,labels}=lab('demo1-lab');
  const long='甲'.repeat(131)+'。';
  rows[0].reply=long+'乙。';host.render();
  click('next');click('circle');assert.equal(labels[0].sentence,long);assert.equal(labels[0].sentence_index,0);
  click('next');click('next');click('next');click('circle');assert.equal(labels[1].sentence,'乙。');assert.equal(labels[1].sentence_index,1);
});
test('D01 跨年须确认，有书目无录文不发，明确许可才发',async()=>{
  const {host,calls,confirmed,entries}=lab('demo1-lab');
  for(const cid of ['card-1b','card-2a','card-2b']) await host.sample(cid,'deepseek');
  assert.equal(calls.length,0);
  confirmed.push('liang-xindalu');await host.sample('card-1b','deepseek');assert.equal(calls.length,1);
  assert.ok(calls[0].o.signal instanceof AbortSignal);
  delete entries.find(e=>e.id==='liang-xindalu').sendable;
  await host.sample('card-1b','deepseek');assert.equal(calls.length,1);
});
test('D01 未填密钥无请求，保留失败记录，改读回放',async()=>{
  const {host,rows,model,calls}=lab('demo1-lab');
  model.ready=()=>false;await host.sample('card-1a','deepseek');
  assert.equal(calls.length,0);assert.equal(rows.at(-1).error,'未填密钥');
  assert.equal(host.active(0).run_id,'R0');assert.match(host.html,/改读回放/);
});
test('D01 同一格再次按下会取消正在进行的调用',async()=>{
  const {host,model}=lab('demo1-lab');
  model.run=(_,p,o)=>new Promise((resolve,reject)=>o.signal.addEventListener('abort',()=>reject(new Error('取消'))));
  const running=host.sample('card-1a','deepseek');
  await host.sample('card-1a','deepseek');await running;assert.match(host.html,/已取消/);
});
test('D02 换组三次对照时不带入旧组的判定，回原组恢复',()=>{
  const {host,rows,click}=lab();
  rows.push({...rows[0],run_id:'R3',sample_index:4});
  click('mark',1);
  host.set({offset:1});assert.equal(host.currentMarks['R1|0'],undefined);
  host.set({offset:0});assert.equal(host.currentMarks['R1|0'],'三者一致');
});
test('D02 缺包时不覆盖原选择，重载三条回放后恢复 2–4 组及其判断',()=>{
  const {host,rows,click}=lab();
  rows.push({...rows[0],mode:'live',run_id:'R3',sample_index:4});
  host.set({offset:1});click('mark',1);
  const before=JSON.parse(JSON.stringify(host.s)), pack=rows.splice(0,3);
  host.s=before;host.render();
  assert.equal(host.visibleOffset,0);assert.equal(host.s.offset,1);
  assert.match(host.html,/缺少三次采样/);
  rows.unshift(...pack);host.render();
  assert.equal(host.groupKey,'["R1","R2","R3"]');
  assert.equal(host.currentMarks['R2|0'],'三者一致');
  assert.match(host.html,/value="1" selected>2–4/);
});
for(const name of ['demo1-lab','roles-lab'])test(name+' 旧记录含空消息仍能回看，不作有效提示对比',()=>{
  const {host,rows,click}=lab(name);
  rows[0].prompt.messages=[null];host.render();
  if(name==='roles-lab')assert.match(host.html,/温度待核/);
  click('record');assert.match(host.html,/提示待核/);
});
test('D02 三条同题但异于条件卡，显示回答的实际提问并区分两种一致',()=>{
  const {host,rows,click}=lab();
  rows.forEach(r=>r.prompt.messages=[{role:'user',content:'天气如何？'}]);
  host.render();click('mark');
  assert.match(host.html,/>天气如何？</);
  assert.match(host.html,/三次同提示，与当前卡有别/);
  assert.doesNotMatch(host.html,/民权与国权|同条件，点句轮换标注/);
  rows[1].prompt.messages[0].content='另一问题';host.render();
  assert.match(host.html,/实际提问见各栏记录/);
  assert.match(host.html,/采样条件有异/);
});
test('D01 取回放、失败回退后都标明题目来自卡片，异题提示始终保留',async()=>{
  const {host,rows,model}=lab('demo1-lab');
  rows[0].prompt.messages[0].content='何时？';
  const state=model.state;
  model.state=()=>({mode:'replay'});
  await host.sample('card-1a','deepseek');
  assert.match(host.html,/卡片提问/);
  assert.match(host.html,/已取回放<br>与当前提示有别/);
  model.state=state;model.ready=()=>false;
  await host.sample('card-1a','deepseek');
  assert.match(host.html,/改读回放<br>与当前提示有别/);
});
test('D02 型号、温度空白时不得标注，温度零和明确的固定温度可用',()=>{
  for(const field of ['model','temperature']){
    const {host,rows,click}=lab();
    rows.forEach(r=>r[field]='　 \t');
    host.render();click('mark');
    assert.match(host.html,/温度待核/);
    assert.deepEqual(Object.keys(host.currentMarks),[]);
  }
  for(const t of [0,'固定 1.0']){
    const {host,rows,click}=lab();
    rows.forEach(r=>r.temperature=t);
    host.render();click('mark');
    assert.equal(host.currentMarks['R0|0'],'三者一致');
  }
});
test('D02 同号换句、换比较对象或换共同提问时隔离标注，原组重载可恢复',()=>{
  const {host,rows,click}=lab();
  click('mark');click('mark');
  const saved=JSON.stringify(host.s);
  assert.doesNotMatch(saved,/共同问题|甲。乙。/);
  for(const i of [0,1,2]) {
    const before=rows[i].reply;
    rows[i].reply='另一句。';
    host.s=JSON.parse(saved);host.render();
    assert.match(host.html,/两者一致 <b>0/);
    assert.equal(host.currentMarks['R0|0'],undefined);
    click('mark');
    rows[i].reply=before;host.render();
    assert.equal(host.currentMarks['R0|0'],'两者一致');
  }
  rows.forEach(r=>r.prompt.messages[0].content='新问题');
  host.render();assert.deepEqual(Object.keys(host.currentMarks),[]);
  host.s.groups={[host.groupKey]:{'R0|0':'三者一致'}};
  host.s.marks={'R0|0':'各说各话'};
  host.render();assert.deepEqual(Object.keys(host.currentMarks),[]);
});
test('D02 现场 4–6 组再采样失败仍保留原判断，切组后不再显示旧反馈',async()=>{
  const {host,rows,click,model}=lab();
  rows.push(...rows.map((r,i)=>({...r,run_id:'live'+i,mode:'live',origin_mode:null,sample_index:i+4,reply:'本机'+i+'。'})));
  host.set({offset:3});click('mark');
  const group=host.groupKey;
  model.ready=()=>false;
  await host.sample('card-1a','deepseek');
  assert.equal(host.groupKey,group);
  assert.equal(host.currentMarks['live0|0'],'三者一致');
  assert.match(host.html,/未填密钥，保留当前组/);
  assert.doesNotMatch(host.html,/改读回放/);
  assert.equal(rows.at(-1).error,'未填密钥');
  host.onChange({target:{dataset:{k:'offset'},hasAttribute:()=>false,value:'0'}});
  assert.match(host.html,/甲。/);
  assert.doesNotMatch(host.html,/未填密钥|保留当前组/);
  model.ready=()=>true;
  model.run=async()=>({kind:'replay',run:rows[0],error:'调用失败'});
  host.set({offset:3});
  await host.sample('card-1a','deepseek');
  assert.equal(host.groupKey,group);
  assert.match(host.html,/调用失败，保留当前组/);
  assert.doesNotMatch(host.html,/改读回放/);
});
test('D02 空组再采样失败不声称当前有分组或已切换来历',async()=>{
  const {host,rows,model}=lab();
  rows.length=0;model.ready=()=>false;
  await host.sample('card-1a','deepseek');
  assert.match(host.html,/未填密钥，未新增回答/);
  assert.doesNotMatch(host.html,/保留当前组|改读回放|已存本次采样/);
});
test('D01 同号换文时提前提示，计数与高亮同按句序、原句，保留旧归类',()=>{
  const {host,rows,click,labels}=lab('demo1-lab');
  rows[0].reply='第一句。';host.render();click('circle');
  labels[0].empathy_part='视角采择';
  const before=JSON.stringify(labels);
  rows[0].reply='换文。';host.render();
  assert.match(host.html,/aria-pressed="false"[^>]*>换文。/);
  assert.match(host.html,/圈出 0 句.*同号旧句另存/);
  click('circle');
  assert.match(host.html,/同号句文有异，未改/);
  assert.equal(JSON.stringify(labels),before);
  rows[0].reply='第一句。';host.render();
  assert.match(host.html,/aria-pressed="true"[^>]*>第一句。/);
  assert.match(host.html,/已圈 · 1/);
  assert.doesNotMatch(host.html,/同号旧句另存|同号句文有异/);
});
test('D01 仅统计仍在原位置的圈句，缩短和换序均不误算',()=>{
  const {host,rows,click}=lab('demo1-lab');
  click('circle');click('next');click('circle');
  rows[0].reply='甲。';host.render();
  assert.match(host.html,/已圈 · 1.*同号旧句另存/);
  rows[0].reply='乙。甲。';host.render();
  assert.match(host.html,/圈出 0 句.*同号旧句另存/);
  rows[0].reply='甲。乙。';host.render();assert.match(host.html,/已圈 · 2/);
});
test('D02 三条都标待核、默认或无效温度时不能判为同条件，计数横线',()=>{
  const {host,rows,click}=lab();
  for(const t of ['待核','未知','未设（服务默认）','默认','网页版不可控','固定（未知）','固定 1.0（待核）','0.7？','Infinity','NaN',-1,NaN,{},false]){
    rows.forEach(r=>r.temperature=t);host.render();click('mark',1);
    assert.match(host.html,/温度待核/);
    assert.match(host.html,/三者一致 <b>—/);
    assert.doesNotMatch(host.html,/同条件，点句/);
    assert.deepEqual(Object.keys(host.currentMarks),[]);
  }
});
test('D02 可核的数值、表格数字文本及本讲固定温度说明均能标注',()=>{
  for(const t of [0,'0.0','0.7',0.7,'固定 1.0','固定 1.0（kimi-k3 只有思考模式，官方不允许改温度）']){
    const {host,rows,click}=lab();
    rows.forEach(r=>r.temperature=t);host.render();click('mark',1);
    assert.match(host.html,/三者一致 <b>1/);
  }
});
test('D02 型号写待核、只有系统提示或缺少实际提问时不计数',()=>{
  for(const patch of [{model:'待核'},{model_returned:'未知'},{prompt:{messages:[{role:'system',content:'条件'}]}}]){
    const {host,rows,click}=lab();
    rows.forEach(r=>Object.assign(r,patch));host.render();click('mark');
    assert.match(host.html,/温度待核/);assert.match(host.html,/三者一致 <b>—/);
  }
});
