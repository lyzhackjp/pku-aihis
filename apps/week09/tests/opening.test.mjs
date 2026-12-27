// 候选，未经教师确认。开篇真实模块，合成输入，无外部请求。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../prototype/'+name,import.meta.url),'utf8');
function fixture() {
  const registry={}, handlers=[],saved={};
  const window={addEventListener(){},Deck:{
    store:{get:(k,d)=>saved[k]??d,set:(k,v)=>saved[k]=v},
    esc:String,pageById:()=>({}),register:(tag,c)=>registry[tag]=c,rerender:(el,s)=>el.html=s
  }};
  const context=vm.createContext({window,HTMLElement:class{addEventListener(){} querySelector(){return null;}},location:{search:''},CustomEvent:class{},
    URLSearchParams,setTimeout(){},document:{addEventListener(){},dispatchEvent(){},querySelector(){return null;}}});
  for (const file of ['data/data.js','data/w09-public.js','data/w09-cards.js','w09-lib.js','w09-core.js','w09-labs1.js','w09-labs2.js','w09-labs3.js','opening.js','opening-answers.js','opening-conditions.js','scrutiny.js','simulation.js','mechanisms.js']) {
    if (file==='opening.js') window.Deck.DATA=window.DECK_DATA;
    vm.runInContext(read(file),context,{filename:file});
  }
  return {window,registry,saved,context};
}
const load=(mat,data)=>mat.loadLocalFile({name:'sample.json',text:async()=>JSON.stringify({format:'w09-pack/v1',...data})});
test('28 个页体仍可由原页号找到，每页时长与讲义总数相符',()=>{
  const {window,registry}=fixture();
  const cfg=JSON.parse(read('deck.config.json')),p=window.DECK_DATA.pages;
  for (const page of p) assert.ok(registry[cfg.bodies[page.id]]||cfg.bodies[page.id]==='concept-table',page.id);
  assert.equal(p.length,28);
  assert.equal(p.reduce((a,p)=>a+p.minutes,0),160);
  assert.deepEqual([...p.slice(0,5).map(p=>p.minutes)],[0,10,7,9,6]);
});
test('回答、网页记录、对谈索引分列',async()=>{
  const {window,registry}=fixture();
  assert.equal(await load(window.W9.Mat,{replays:[
    {run_id:'R1',card_id:'card-1a',mode:'web-paste',reply:'示例。'},
    {sim_id:'S1',steps:[]}
  ]}),null);
  const host=new registry['hero-cover9']();
  host.s={tab:2};host.render();
  assert.match(host.html,/回答 1 条/);assert.match(host.html,/网页 1/);assert.match(host.html,/对谈索引另计 1/);
});
test('后半包损坏时不能先覆盖前面的录文',async()=>{
  const {window}=fixture(),m=window.W9.Mat,original=JSON.stringify(m.state());
  const packs=[{id:m.packs()[0].id,entries:[{id:m.entries()[0].id,text:'不应写入'}]}];
  assert.ok(await load(m,{packs,replays:[{run_id:'R1',reply:null}]}));
  assert.equal(JSON.stringify(m.state()),original);
});
test('接口密钥不进入浏览器存储及贯穿导出',()=>{
  const {window,saved}=fixture(),{Model,Through}=window.W9;
  Model.setKey('kimi','test-only-placeholder');
  Through.save();
  assert.doesNotMatch(JSON.stringify(saved)+Through.export(),/test-only-placeholder/);
});
test('回放的提示混入空消息、错误角色或非文本时，拒绝整包并保留原件',async()=>{
  const {window}=fixture(),m=window.W9.Mat,original=JSON.stringify(m.state());
  const packs=[{id:m.packs()[0].id,entries:[{id:m.entries()[0].id,text:'不应写入'}]}];
  for(const messages of [[],[{role:'user',content:''}],[{role:'user',content:'  \n'}],[null],[{role:2,content:'题'}],[{role:'user',content:null}],null,{}]){
    assert.ok(await load(m,{packs,replays:[{run_id:'R1',card_id:'card-1a',reply:'回答。',prompt:{messages}}]}));
    assert.equal(JSON.stringify(m.state()),original);
  }
});

test('手机词条纵读不残留旧段号，滚到末段再改分步仍在末段',()=>{
  const {window,context}=fixture();
  const area={scrollTop:0,scrollHeight:1212,clientHeight:375,focus(){}};
  const dialog={setAttribute(){},showModal(){},querySelector:()=>area,
    set innerHTML(html) {
      this.html=html;
      area.children=[...html.matchAll(/data-section="(\d+)"/g)].map(([,section])=>({
        dataset:{section},offsetTop:[0,272,390,499,621,740,837][section]
      }));
    }};
  context.document.body={append(){}};
  context.document.createElement=()=>dialog;
  context.matchMedia=()=>({matches:true,addEventListener(){},removeEventListener(){}});
  let open,installed=false;
  const tools={setAttribute(){}};
  const top={insertAdjacentHTML(){installed=true;},querySelector:()=>tools,classList:{remove(){}}};
  const shell={classList:{toggle(){},contains:()=>true},cur:0,slides:[{querySelector:()=>true}],
    addEventListener(type,listener){if(type==='click')open=listener;},
    querySelector(sel){return sel==='.deck-top'?top:sel==='.o-tools'?(installed?tools:null):{dataset:{chosen:'模拟者与角色'}};}};
  window.W9Opening.show(shell,'D02');
  const origin={closest:sel=>sel==='button'?origin:true,hasAttribute:()=>false,matches:()=>true,dataset:{}};
  open({target:origin,stopPropagation(){}});
  const click=name=>dialog.onclick({target:{closest:()=>({hasAttribute:k=>k===name})}});
  click('data-post');
  assert.match(dialog.html,/2 \/ 7/);
  click('data-long');
  assert.equal(area.scrollTop,272);
  assert.doesNotMatch(dialog.html,/data-pre|data-post|2 \/ 7/);
  area.scrollTop=area.scrollHeight-area.clientHeight;
  area.onscroll();
  click('data-long');
  assert.match(dialog.html,/7 \/ 7/);
  assert.match(dialog.html,/史学意义/);
  click('data-pre');
  assert.match(dialog.html,/6 \/ 7/);
});
test('D02 现场记录贯穿导出再导入，保留同组标注，仍按回放显示',async()=>{
  const {window,registry,context}=fixture(),{Through,Mat}=window.W9;
  context.matchMedia=()=>({matches:false});
  const sample=i=>({run_id:'r'+i,card_id:'card-1a',preset:'deepseek',mode:'live',sample_index:i,model:'示例',temperature:0.7,reply:'第'+i+'次。',prompt:{messages:[{role:'user',content:'同问'}]}});
  assert.equal(await load(Mat,{replays:[1,2,3].map(sample)}),null);
  Through.add('runs',sample(4),'run_id');
  const h=new registry['roles-lab']();
  h.localName='roles-lab';h.key='page/D02';h.s=h.defaults();h.set({offset:1});
  for(let i=0;i<2;i++)h.onClick({target:{closest:()=>({dataset:{oa:'mark',i:2}})}});
  assert.equal(h.currentMarks['r4|0'],'两者一致');
  assert.ok(Through.import(Through.export()).ok);
  h.render();
  assert.equal(h.group[2].mode,'replay');
  assert.equal(h.currentMarks['r4|0'],'两者一致');
  assert.match(h.html,/两者一致 <b>1/);
});
const replay=(run_id,card_id='card-1a',reply='共同首句。甲句。')=>({
  run_id,card_id,reply,preset:'deepseek',mode:'live',model:'示例',temperature:0.7
});
test('同包同号跨卡、同卡及完全重复均不并入，不改前部史料',async()=>{
  const {window}=fixture(),m=window.W9.Mat;
  const old=JSON.stringify(m.state());
  const packs=[{id:m.packs()[0].id,entries:[{id:m.entries()[0].id,text:'错误替换'}]}];
  for(const card of ['card-1a','card-1b'])for(const value of ['共同首句。乙句。','共同首句。甲句。']){
    const result=await load(m,{packs,replays:[replay('R'),replay('R',card,value)]});
    assert.match(result,/编号/);assert.equal(JSON.stringify(m.state()),old);
  }
});
test('相同包再次载入不重复计数，不同运行可共用对谈编号，跨包冲突整包拒绝',async()=>{
  const m=fixture().window.W9.Mat;
  const data={replays:[{...replay('R'),sim_id:'S'},{...replay('R2'),sim_id:'S'},{sim_id:'S',steps:[]}]};
  assert.equal(await load(m,data),null);assert.equal(await load(m,data),null);
  assert.equal(m.replays().length,3);
  const old=JSON.stringify(m.state());
  for(const r of [replay('R','card-1b'),replay('R','card-1a','另一句。'),{sim_id:'S',steps:[{}]}]){
    assert.match(await load(m,{replays:[replay('可用'),r]}),/编号/);
    assert.equal(JSON.stringify(m.state()),old);
  }
});
test('贯穿记录与材料包任一先导入，拒绝同号跨卡且保留原件',async()=>{
  for(const packFirst of [false,true]){
    const {Mat,Through}=fixture().window.W9;
    const rec=JSON.parse(Through.export());
    rec.runs=[replay('R','card-1b')];
    const restore=()=>Through.import(JSON.stringify(rec));
    const pack=()=>load(Mat,{replays:[replay('R')]});
    if(packFirst)assert.equal(await pack(),null);else assert.ok(restore().ok);
    const before=JSON.stringify([Mat.state(),Through.get()]);
    if(packFirst)assert.equal(restore().ok,false);else assert.match(await pack(),/编号/);
    assert.equal(JSON.stringify([Mat.state(),Through.get()]),before);
    rec.runs.push(replay('R'));assert.equal(restore().ok,false);
  }
});
test('贯穿恢复拒收空项、同句重复及异文，不写存储、不改原归类',()=>{
  const {window,saved}=fixture(),{Through:t}=window.W9;
  t.setLabel('r',0,'甲句。',{circled:true,empathy_part:'视角采择'});
  const original=JSON.parse(t.export()), row=original.labels[0];
  const before=JSON.stringify([t.get(),saved]), prior=t.get();
  for(const labels of [[null],[row,row],[row,{...row,sentence:'另一句。'}],
    ...[{run_id:' '},{sentence_index:-1},{sentence_index:'1'},{sentence:' '},{circled:'否'},{empathy_part:'其他'}]
      .map(x=>[{...row,...x}])]){
    const r=t.import(JSON.stringify({...original,labels}));
    assert.equal(r.ok,false);
    assert.equal(r.record,prior);assert.equal(t.get(),prior);
    assert.equal(JSON.stringify([t.get(),saved]),before);
  }
  assert.ok(t.import(JSON.stringify(original)).ok);
  assert.equal(t.labelsFor('r').length,1);
  assert.equal(t.labelsFor('r')[0].empathy_part,'视角采择');
});
test('恢复按运行原句核标注，允许独立课前圈句和未归类项',async()=>{
  const {window}=fixture(),{Through:t,Mat:m}=window.W9;
  const run=replay('r');
  const row={run_id:'r',sentence_index:1,sentence:'甲句。',circled:true};
  const restore=(runs,patch={})=>t.import(JSON.stringify({...JSON.parse(t.export()),runs,labels:[{...row,...patch}]}));
  assert.ok(restore([run]).ok);
  assert.ok(!restore([run],{sentence:'异文。'}).ok);
  assert.ok(!restore([run],{sentence_index:2}).ok);
  assert.ok(restore([]).ok);
  assert.equal(await load(m,{replays:[run]}),null);
  assert.ok(!restore([],{sentence:'异文。'}).ok);
  assert.ok(restore([],{empathy_part:'语境化'}).ok);
});
test('贯穿恢复先核依赖的数组、史料条目、运行与提示，损坏时仍可再导出',()=>{
  const {window,saved}=fixture(),t=window.W9.Through;
  t.setLabel('r',0,'甲。',{circled:true});
  const prior=JSON.stringify([saved,t.get()]), data=JSON.parse(t.export());
  for(const bad of [{packs:null},{sims:null},{mech_cards:null},{packs:[null]},
    {packs:[{id:'a',entries:[null]}]},{runs:[{...replay('R'),reply:42}]},
    {runs:[{...replay('R'),prompt:{messages:[null]}}]}]){
    assert.equal(t.import(JSON.stringify({...data,...bad})).ok,false);
    assert.equal(JSON.stringify([saved,t.get()]),prior);
    assert.equal(JSON.parse(t.export()).labels[0].sentence,'甲。');
  }
});
