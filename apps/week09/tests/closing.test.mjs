// 候选，未经教师确认。D20–D24，合成输入，无外部请求。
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
  const context=vm.createContext({window,structuredClone,navigator:{userAgent:"test"},DOMException,AbortController,matchMedia:()=>({matches:true}),crypto,HTMLElement:class{set part(n){this.tokens=String(n);}get part(){return this.tokens;}addEventListener(){} querySelector(){return null;}},location:{search:''},CustomEvent:class{},
    URLSearchParams,setTimeout(){},document:{addEventListener(){},dispatchEvent(){},querySelector(){return null;}}});
  for (const file of ['data/data.js','data/w09-public.js','data/w09-cards.js','data/w09-kinds.js','w09-lib.js','w09-core.js','w09-labs1.js','w09-labs2.js','w09-labs3.js','opening.js','opening-answers.js','opening-conditions.js','scrutiny.js','simulation.js','mechanisms.js']) {
    if (file==='opening.js') window.Deck.DATA=window.DECK_DATA;
    vm.runInContext(read(file),context,{filename:file});
  }
  return {window,registry,saved,context};
}

function setup(){
  const {window,registry,saved}=fixture();
  const {Through,L,parseAny,guessMap,buildImported}=window.W9,S=window.W9Setting;
  window.Deck.pageById=id=>window.DECK_DATA.pages.find(x=>x.id===id);
  const lab=(i,patch={})=>{
    const tag=['cusp-lab','equi-lab','mech-lab','w9-through','tend-lab'][i-20];
    const host=new registry[tag]();
    host.key='page/D'+i;host.s={...host.defaults(),...saved[host.key],...patch};host.render();return host;
  };
  const row=(i=0,label='理论')=>({sentence_id:S.qin[i].id,sentence:S.qin[i].sentence,label});
  return {window,lab,Through,S,L,row,parseAny,guessMap,buildImported};
}

const click=(x,k)=>x.act(k,{target:{closest:()=>null}});
const table=(metric='perplexity',values=[20,48])=>values.map((v,i)=>({condition:'steer_plus',strength:i,run:1,outcome:5+i,[metric]:v}));
async function load(x,rows){
  x.contains=()=>true;
  const f={name:'demo.json',text:async()=>JSON.stringify(rows)};
  await x.change('file','',{files:[f]});x.render();
}
test('五页步骤、控件与运行性质，所有分步可独立打开',()=>{
  const {lab}=setup();
  for(let n=20;n<=24;n++){
    const x=lab(n),p=x.page();
    assert.equal(p.status,'implemented');
    p.steps.forEach((title,tab)=>{x.set({tab});assert.ok(x.html.includes(title));assert.doesNotMatch(x.html,/NaN|undefined|Infinity/);});
  }
});
test('D20 根并合后越界，返回零保留左支，再向负方向越界',()=>{
  const x=setup().lab(20);
  for(const [w,s] of [[2,1],[2.05,-2.01],[0,-Math.sqrt(3)],[-2,-1],[-2.05,2.01]]){
    x.adjust('w',w);assert.ok(Math.abs(x.s.S-s)<.01);
  }
});
test('D20 尖点只报一个三重根，单洼从两侧放球一致',()=>{
  const x=setup().lab(20,{tab:1});
  x.adjust('u',0);x.render();assert.match(x.html,/三根重合/);
  x.adjust('u',1);click(x,'left');assert.equal(x.s.S,0);click(x,'right');assert.equal(x.s.S,0);
});
test('D20 全部滑块组合的球在实根上，不留在峰顶',()=>{
  const x=setup().lab(20);
  for(let i=-40;i<=10;i++)for(let j=-80;j<=80;j++){
    const u=i/10,w=j/20;x.update(u,w);
    const s=x.s.S;
    assert.ok(Math.abs(s**3+u*s+w)<1e-8&&3*s*s+u>=-1e-8);
  }
});
test('D20 六条朝代标签和轨线分别保存',()=>{
  const {lab}=setup(),x=lab(20,{tab:4});
  x.change('dynasty','唐');x.change('basis','史料');click(x,'track5');x.change('basis','已知结局');
  click(x,'point');const y=lab(20);assert.equal(y.s.traj.length,1);
  assert.equal(y.s.labels[0].dynasty,'唐');assert.equal(y.s.labels[5].basis,'已知结局');
});
test('D21 两个谷底误差同为零，同一批种子在单谷合到一起',()=>{
  const x=setup().lab(21);
  for(const k of ['upper','lower']){click(x,k);assert.match(x.html,/误差 E = 0</);}
  x.set({tab:1});click(x,'ten');assert.match(x.html,/左上 8 次　右下 2 次/);
  click(x,'single');assert.match(x.html,/同一谷底附近 10 次/);
  x.set({tab:2,part:1});assert.match(x.html,/<td>10<\/td>/);
});
test('D22 同一栏目可有多个来源，未标、留空、规则不可见分列',()=>{
  const x=setup().lab(22,{field:3,tab:1});
  x.onInput({target:{dataset:{k:'text'},value:'转述'}});x.render();
  assert.match(x.html,/未标来源　规则/);
  x.change('src0','',{checked:true});x.change('src2','',{checked:true});
  assert.match(x.html,/已知结局　规则/);assert.match(x.html,/未标来源　无/);
  x.set({tab:2,item:3});x.change('llm','',{checked:true});x.change('map','');
  assert.match(x.html,/1、2、3、4、5、6/);assert.match(x.html,/规则不可见/);
});
test('D22 未保存的后改不影响 D23，保存后同卡更新，备份可读回',()=>{
  const {lab,Through:t}=setup(),x=lab(22);
  click(x,'save');assert.equal(t.get().mech_cards.length,0);
  const write=value=>x.onInput({target:{dataset:{k:'text'},value}});
  write('前');click(x,'save');write('后');assert.equal(t.get().mech_cards[0].fields.pattern.text,'前');
  click(x,'save');assert.equal(t.get().mech_cards.length,1);
  const text=t.export();t.clear();assert.ok(t.import(text).ok);assert.equal(t.get().mech_cards[0].fields.pattern.text,'后');
});
test('D23 七个阶段及五项自查逐项恢复',()=>{
  const {lab,Through:t}=setup(),x=lab(23);
  for(let i=0;i<7;i++)click(x,'stage'+i);
  x.onInput({target:{dataset:{k:'claim'},value:'待核'}});
  for(let i=0;i<5;i++)x.change('check'+i,'',{checked:true});
  const saved=t.export();t.clear();assert.ok(t.import(saved).ok);
  assert.equal(t.get().claim.text,'待核');assert.equal(Object.keys(t.get().claim.checklist).length,5);
});
test('D23 坏论断、卡片、重复编号、未知来源和错误对应都不覆盖',()=>{
  const {Through:t}=setup();t.get().claim.text='留存';
  const m={id:'m',title:'',fields:{},odd:{},llm_rules:false};
  for(const patch of [{cards:[{}]},{claim:null},{claim:{text:[],checklist:{}}},{claim:{text:'',checklist:{a:2}}},
    ...[[m,m],[{...m,odd:{bad:'x'}}],[{...m,fields:{pattern:{text:1}}}],[{...m,fields:{rules:{text:'x',origin:['未知']}}}]].map(mech_cards=>({mech_cards}))]){
    const before=t.get();assert.equal(t.import(JSON.stringify({...JSON.parse(t.export()),...patch})).ok,false);assert.equal(t.get(),before);
  }
});
test('D23 JSON 与 Markdown 均从去除凭据的记录生成',()=>{
  const {window,lab}=setup(),x=lab(23);
  window.W9.Model.secrets=()=>['sample-hidden'];
  window.W9.Through.get().claim.text='保留 sample-hidden';
  const saved=window.W9.Through.export();assert.ok(!saved.includes('sample-hidden'));assert.ok(saved.includes('保留'));
  assert.match(read('w09-labs2.js'),/markdown\(text\)/);x.render();
});
for(const [name,values,risk] of [['perplexity',[20,48],true],['accuracy',[.8,.6],true],['accuracy',[.6,.8],false],['perplexity',[21,20],false]]){
  test('D24 '+name+' '+values.join(' → ')+' 能力警示方向',async()=>{
    const x=setup().lab(24,{tab:4});await load(x,table(name,values));
    assert.equal(x.html.includes('无法区分'),risk);assert.ok(x.html.includes('均值'));
  });
}
test('D24 非首行空数、混用指标、重复行、错条件、没有正向组，保留原表',async()=>{
  const x=setup().lab(24,{tab:3});await load(x,table());const old=x.s.imp;
  for(const patch of [{condition:'base'},{run:''},{strength:0},{strength:'x'},{outcome:' '},{perplexity:0},{accuracy:.6},{condition:'wrong'},{outcome:true}]){
    const rows=table();Object.assign(rows[1],patch);await load(x,rows);
    assert.equal(x.s.imp,old);assert.match(x.html,/未导入/);
  }
});
test('D24 正向组按数值强度排序取均值，不混入提示组',async()=>{
  const x=setup().lab(24,{tab:4});
  const a=table();await load(x,[{...a[1],condition:'prompt',outcome:36},a[1],a[0],{...a[0],run:2,outcome:9}]);
  assert.match(x.html,/<td>2<\/td><td>7<\/td><td>20<\/td>/);click(x,'ptnext');assert.match(x.html,/强度 1/);
});
test('D24 运行表拒绝列错位与重复列名',()=>{
  const {parseAny}=setup();for(const s of ['condition,run\nbase,1,2','condition,run,run\nbase,1,1'])assert.throws(()=>parseAny(s,'table.csv'));
});
test('D23 恢复本周导入器生成的数字层次、原页码与禁送标记',()=>{
  const {parseAny,guessMap,buildImported,Through:t}=setup();
  const raw=parseAny('人物,题名,层次,原文纪年,出处,页码体系,页码,可送模型,正文\n甲,乙,1,1900,丙,扫描图编号,008,否,丁','flat.csv');
  const pack=buildImported('sourcepack',raw,guessMap('sourcepack',raw.head),{}).pack;
  t.add('packs',pack,'id');const saved=t.export();t.clear();
  const back=t.import(saved);assert.ok(back.ok,back.error);
  const entry=t.get().packs[0].entries[0];
  assert.equal(entry.layer,1);assert.equal(entry.page.value,'008');assert.equal(entry.sendable,false);
  const corrupt=JSON.parse(saved);corrupt.packs[0].entries[0].sendable='false';
  assert.ok(!t.import(JSON.stringify(corrupt)).ok);assert.equal(t.get().packs[0].entries[0],entry);
});
test('D23 备份缺表或本机写入失败，仍留原记录',()=>{
  const {Through:t,window}=setup();
  t.get().claim.text='留存';const before=t.get(),raw=JSON.parse(t.export());
  for(const key of ['packs','claim','mech_cards','sims','saved_at']){
    const copy={...raw};delete copy[key];assert.ok(!t.import(JSON.stringify(copy)).ok);
  }
  window.Deck.store.set=()=>{};
  assert.ok(!t.import(JSON.stringify(raw)).ok);assert.equal(t.get(),before);
});
test('D20 零控制量处按分解式给出零，不把舍入误差写成非零根',()=>{
  const {lab,L}=setup();
  for(let i=-40;i<=10;i++){
    const r=L.cuspRoots(i/10,0);assert.ok(r.includes(0));assert.equal(r.length,i<0?3:1);
  }
  assert.match(lab(20,{tab:1}).html,/-1.732，0，1.732/);
});
test('D20 增量从当前 w 算，保留 u，越界和上限均与手动一致',()=>{
  const x=setup().lab(20,{tab:1});
  x.adjust('u',-2);x.adjust('w',.1);click(x,'jump');
  assert.equal(x.s.u,-2);assert.equal(x.s.w,.15);
  click(x,'fold');assert.equal(x.s.u,-2);assert.equal(x.s.w,2);
  x.adjust('w',3.95);click(x,'jump');click(x,'jump');
  assert.equal(x.s.w,4);assert.match(x.html,/data-k="jump" disabled/);
  click(x,'zero');click(x,'fold');click(x,'jump');
  assert.equal(x.s.w,2.05);assert.ok(x.s.S<0);
});
test('D23 早期备份可省 Q 国表，损坏表或无保存时间不得替换原论断',()=>{
  const {Through:t}=setup();
  const old=JSON.parse(t.export());delete old.setting_labels;
  old.claim.text='旧论断';assert.ok(t.import(JSON.stringify(old)).ok);
  assert.equal(t.get().setting_labels.length,0);
  const current=t.get();
  for(const patch of [{setting_labels:null},{setting_labels:{}},{saved_at:undefined},{saved_at:0},{saved_at:' '}]){
    const r=t.import(JSON.stringify({...old,claim:{...old.claim,text:'新论断'},...patch}));
    assert.ok(!r.ok);assert.equal(t.get(),current);assert.equal(current.claim.text,'旧论断');
  }
});
test('D24 第二行负次数或非整次不覆盖旧表，零次可用',async()=>{
  const x=setup().lab(24,{tab:3}),rows=table();
  rows[0].outcome=0;await load(x,rows);const old=x.s.imp;assert.ok(old);
  for(const n of [-1,1.5,'-1','1.5']){
    rows[1].outcome=n;await load(x,rows);
    assert.equal(x.s.imp,old);assert.match(x.html,/未导入/);
  }
});
test('D24 同一均值的两组正确率画成水平线，不误报能力下降',async()=>{
  const x=setup().lab(24,{tab:4});
  const rows=[[.8,.8,.8],[.7,.8,.9]].flatMap((a,i)=>a.map((accuracy,j)=>({
    condition:'steer_plus',strength:i+1,run:j+1,outcome:5+i,accuracy
  })));
  for(const list of [rows,rows.toReversed()]){
    await load(x,list);
    assert.doesNotMatch(x.html,/正确率下降/);
    assert.ok(x.html.includes('28.00,96.00 356.00,96.00'));
    assert.match(x.html,/<td>0.8<\/td>/);
  }
});
test('D24 可拖到另一强度档，附注缺项提示不保存附注原文',async()=>{
  const x=setup().lab(24,{tab:3});
  const a=table();await load(x,a);assert.match(x.html,/请另核未填项/);
  await load(x,a.map(r=>({...r,card_id:'样卡号',model:'型号甲',layer:0,direction_source:'例句甲',method:'方法甲'})));
  assert.match(x.html,/附注栏已填/);assert.doesNotMatch(JSON.stringify(x.s),/样卡号|例句甲/);
  x.set({tab:4});x.adjust('index',1);x.render();assert.match(x.html,/强度 1/);
});
test('D23 损坏的定位不得覆盖新论断和原存储，文本编号保留前导零',()=>{
  const {Through:t,parseAny,guessMap,buildImported,window}=setup();
  const raw=parseAny('人物,题名,层次,原文纪年,出处,页码体系,页码,可送模型,正文\n甲,乙,2,1900,丙,扫描图编号,008,否,丁','flat.csv');
  t.add('packs',buildImported('sourcepack',raw,guessMap('sourcepack',raw.head),{}).pack,'id');
  const good=t.export();
  t.get().claim.text='另写的论断';t.save();
  const current=t.get(),disk=JSON.stringify(window.Deck.store.get('through'));
  const valid={system:'扫描图编号',value:'008'};
  for(const page of [{...valid,value:{}},{...valid,value:8},{...valid,system:[]},{...valid,system:''},null,{},undefined]){
    const bad=JSON.parse(good);bad.packs[0].entries[0].page=page;
    assert.ok(!t.import(JSON.stringify(bad)).ok);assert.equal(t.get(),current);
    assert.equal(t.get().claim.text,'另写的论断');assert.equal(JSON.stringify(window.Deck.store.get('through')),disk);
  }
  assert.ok(t.import(good).ok);assert.equal(t.get().packs[0].entries[0].page.value,'008');
});
test('D24 闭引号后混入字符、引号未配对或落在单元内部，均拒收并保留旧表',async()=>{
  const {lab,parseAny}=setup(),x=lab(24,{tab:3});
  const header='condition,strength,run,outcome,perplexity\r\n';
  const head=header+'steer_plus,0,"一次,含""引号""\n换行",0,20\r\nsteer_plus,1,2,';
  const rows=parseAny(head+'"1",21','r.csv').rows;
  assert.equal(rows[0].run,'一次,含"引号"\n换行');assert.equal(rows[1].outcome,'1');
  await load(x,table());const old=x.s.imp;
  for(const suffix of ['"1"2,21','1"2,21','"1" ,21','1,"21"0','1,"21']){
    x.contains=()=>true;
    await x.change('file','',{files:[{name:'r.csv',text:async()=>head+suffix}]});
    assert.equal(x.s.imp,old);assert.match(x.html,/未导入/);
  }
});
test('D23 备份只识别规定的运行方式，恢复后按来源如实显示',()=>{
  const {lab,Through:t,L}=setup();
  const b=JSON.parse(t.export());
  for(const mode of ['live','web-paste','teaching-construct','replay']){
    b.runs=[{run_id:'手记',mode,reply:'一段回答。'}];
    const r=t.import(JSON.stringify(b));
    assert.ok(r.ok,r.error);
    const imported=r.record.runs[0];
    assert.equal(imported.mode,mode==='teaching-construct'?mode:'replay');
    if(mode==='live'||mode==='web-paste')assert.equal(imported.origin_mode,mode);
    const card=lab(23,{stage:2});
    assert.match(card.html,mode==='teaching-construct'?/教学构造/:/预存回放/);
    assert.doesNotMatch(card.html,/实际调用/);
    assert.ok(L.importThrough(t.export(),null).ok);
  }
});
for(const [label,patches] of [
  ['模式别名',[{mode:'实际调用'},{mode:'live '},{mode:'constructor'},{mode:['replay']},{origin_mode:'live '}]],
  ['型号和元数据',[{model:{}},{model:12},{model_returned:[]},{error:{}},{web:{model_shown:[]}},{date:{}}]]
])test('D23 拒收损坏的'+label+'，不覆盖记录和本机存储',()=>{
  const {Through:t,window,L,parseAny}=setup();
  const draft=JSON.parse(t.export());
  t.get().claim.text='保留的论断';t.save();
  const current=t.get(),disk=JSON.stringify(window.Deck.store.get('through'));
  for(const change of patches){
    draft.runs=[{run_id:'课堂示例',mode:'replay',model:'例甲',...change}];
    const text=JSON.stringify(draft);
    for(const from of [text,JSON.stringify(parseAny(text,'例.json').through)]){
      assert.equal(t.import(from).ok,false,JSON.stringify(change));
      assert.equal(L.importThrough(from,current).record,current);
      assert.equal(t.get(),current);assert.equal(t.get().claim.text,'保留的论断');
      assert.equal(JSON.stringify(window.Deck.store.get('through')),disk);
    }
  }
});
test('D23 恢复后按运行记录核读。省略来源、空表和指定条目三者有别',()=>{
  const {window,registry}=fixture(),t=window.W9.Through;
  const base=JSON.parse(t.export()),panel=new registry['check-lab']();
  panel.s={sentence:0,chunk:0};
  const message={role:'user',content:'课堂示例'};
  const run={run_id:'例',card_id:'card-3a',mode:'live',reply:'例句。'};
  for(const [data,expected] of [[{},/据卡片对读，实送待核/],[{source_ids:[]},/无可核录文/],
    [{source_ids:['inoue-1912-p82']},/据记录所列条目核读/]]){
    const r={...run,prompt:{messages:[message],...data}};
    assert.ok(t.import(JSON.stringify({...base,runs:[r]})).ok);
    const html=panel.sentencePanel(t.get().runs[0],true);
    assert.match(html,expected);
    if(data.source_ids?.length===0)assert.doesNotMatch(html,/inoue-1912-p82/);
  }
});
for(const [label,patches] of [
  ['实际送入的史料编号',[{},null,true,8,'a',[{}],[''],['  '],['a',false],['a',7],['a',null]].map(source_ids=>({prompt:{source_ids}}))],
  ['时点核对与提示',[{prompt:[]},{prompt:'断裂'},...[{},[{}],['甲',3],null].map(confirmed_late=>({prompt:{gate:{confirmed_late}}})),
    {prompt:{gate:[]}},{prompt:{gate:{blocked:'1'}}},{prompt:{gate:{ok:'false'}}},{prompt:{messages:[{role:'user',content:{}}]}}]],
  ['样本与温度',[{temperature:{}},{sample_index:[]},{ms:{}},{sim_id:[]},{card_id:{}}]]
])test('D23 拒收损坏的'+label+'，不冒用条件卡的来源',()=>{
  const {Through:t,window}=setup(),base=JSON.parse(t.export());
  const run={run_id:'校验',card_id:'card-3a',mode:'live',reply:'例句。'};
  const messages=[{role:'user',content:'课堂示例'}];
  t.get().claim.text='仅支持这一步';t.save();
  const keep=t.get(),disk=JSON.stringify(window.Deck.store.get('through'));
  for(const patch of patches){
    const bad={...run,...patch};
    if(bad.prompt && Object.getPrototypeOf(bad.prompt)===Object.prototype)bad.prompt={messages,...bad.prompt};
    const r=t.import(JSON.stringify({...base,runs:[bad]}));
    assert.ok(!r.ok,JSON.stringify(patch));
    assert.equal(t.get(),keep);assert.equal(t.get().claim.text,'仅支持这一步');
    assert.equal(JSON.stringify(window.Deck.store.get('through')),disk);
  }
});
test('D23 逐张恢复预置条件卡和本周生成的提示，卡内确认与型号不得损坏',()=>{
  const {Through:t,window,L}=setup(),cards=window.W9_CARDS;
  const base=JSON.parse(t.export());
  for(const c of cards){
    const b=L.buildMessages(c,window.W9.Mat.entries());
    const run={run_id:'本机试例',card_id:c.id,mode:'live',reply:'试例。',
      prompt:{messages:b.messages,source_ids:b.source_ids,gate:b.gate}};
    const data={...base,cards:[c],runs:[run]};
    const loaded=t.import(JSON.stringify(data));assert.ok(loaded.ok,loaded.error);
    const keep=t.get();
    assert.equal(JSON.stringify(keep.runs[0].prompt),JSON.stringify(run.prompt));
    for(const patch of [{confirm:{}},{confirm:[null]},{model:{...c.model,name:{}}},{sources:[false]}]){
      assert.ok(!t.import(JSON.stringify({...data,cards:[{...c,...patch}]})).ok);
      assert.equal(t.get(),keep);
    }
  }
});
