// 候选，未经教师确认。D10–D14，合成输入，无外部请求。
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
  const context=vm.createContext({window,navigator:{userAgent:"test"},DOMException,AbortController,matchMedia:()=>({matches:true}),crypto,HTMLElement:class{set part(n){this.tokens=String(n);}get part(){return this.tokens;}addEventListener(){} querySelector(){return null;}},location:{search:''},CustomEvent:class{},
    URLSearchParams,setTimeout(){},document:{addEventListener(){},dispatchEvent(){},querySelector(){return null;}}});
  for (const file of ['data/data.js','data/w09-public.js','data/w09-cards.js','data/w09-kinds.js','w09-lib.js','w09-core.js','w09-labs1.js','w09-labs2.js','w09-labs3.js','opening.js','opening-answers.js','opening-conditions.js','scrutiny.js','simulation.js']) {
    if (file==='opening.js') window.Deck.DATA=window.DECK_DATA;
    vm.runInContext(read(file),context,{filename:file});
  }
  return {window,registry,saved,context};
}

function setup(){
  const {window,registry}=fixture(),{Mat,L,Model,Through,Confirm}=window.W9;
  const lab=(tag,patch={})=>{
    const x=new registry[tag+'-lab']();x.key=tag;x.s={...x.defaults(),...patch};x.render();return x;
  };
  const feed=(data)=>Mat.loadLocalFile({name:'test',text:async()=>JSON.stringify({format:'w09-pack/v1',...data})});
  const z=Mat.entry('zhang-kuangmiu-dated');
  const supply=()=>feed({packs:[{id:Mat.packs().find(p=>p.entries.includes(z)).id,entries:[{...z,text:'教学构造。甲问乙答。'}]}]});
  const live=()=>{Model.setMode('live');Model.setKey('deepseek','test');window.W9Live={call:async({model})=>({model,reply:'本机模拟。',ok:true})};};
  const pack=(preset='deepseek')=>{
    const base=window.W9_SIM,sim_id='pair-'+preset,model=Model.state().models[preset];
    const rs=[],steps=[],mem=[];
    for(const round of base.rounds)for(const a of base.actors){
      const card=L.simStepCard(base,round,a,mem),b=L.buildMessages(card,Mat.entries());
      const run_id=sim_id+rs.length,reply='教学构造。'+rs.length;
      rs.push({preset,sim_id,card_id:card.id,run_id,reply,model,mode:'teaching-construct',prompt:{messages:b.messages,source_ids:b.source_ids}});
      mem.push({actor:a.name,reply});
      steps.push({run_id,round:round.id,actor:a.name,kind:'teaching-construct',memory_len:mem.length,accepted:true,moderator_note:''});
    }
    return [...rs,{sim_id,format:'w09-sim/v1',setup:{...base,driver:{preset,model}},steps}];
  };
  return {window,lab,feed,pack,supply,live,Mat,Through,L,Model,Confirm};
}
test('D10 改写与撤销不改各年的问题',()=>{
  const x=setup().lab('ripple');x.tap('edit');assert.equal(x.html.match(/仍照旧/g).length,3);
  x.change('year',1939);x.input('future','问题甲');x.tap('edit');x.set({tab:2});
  assert.match(x.html,/问题甲/);x.change('year',1913);assert.doesNotMatch(x.html,/问题甲/);
});
test('D11 边界、缺图和外站图片拒绝',async()=>{
  const {lab,feed}=setup(),x=lab('steer');x.input('alpha',1);assert.match(x.html,/恰在边界/);
  x.input('alpha',1.05);assert.match(x.html,/已越过/);
  await feed({resources:{steer_shots:[{file:'https://example.invalid/a.jpg',caption:'缺件甲'}]}});
  x.set({tab:2});assert.match(x.html,/缺件甲/);assert.doesNotMatch(x.html,/data-zoom|example.invalid/);
});
test('D12 现卡错置、缺录文、禁送、不合法的年月与空白用途',()=>{
  const {lab}=setup(),x=lab('card');assert.match(x.html,/条件齐备/);
  for(const k of ['card-bad','card-2a','card-1b']){x.change('cid',k);assert.match(x.html,/未通过/);}
  x.change('cid','card-3a');x.tap('copy');
  for(const [k,v] of [['samples','0'],['samples','1.5'],['temperature','-1'],['purpose',' '],['timepoint','1912-13'],['sources','fukuzawa-zenshu-10-238'],['sources','inoue-1912-p82;inoue-1912-p82']]){
    const old=x.c[k];x.input('cf-'+k,v);x.render();assert.match(x.html,/未通过/);x.input('cf-'+k,String(old));
  }
});
test('D12 缺页码或页码体系时即使有全文也不能运行',async()=>{
  const {lab,Mat,live,Through}=setup(),x=lab('card');live();
  for(const page of [{system:'原书页',value:''},{value:'10'},{}]){
    Mat.entry('inoue-1912-p82').page=page;await x.ask();assert.match(x.html,/未通过/);
  }
  assert.equal(Through.get().runs.length,0);
});
test('D12 原卡确认与提示共用，只认已核版本，复制不继承',()=>{
  const {lab,Confirm}=setup(),x=lab('card');x.change('cid','card-1b');
  Confirm.set('card-1b','liang-xindalu',true);x.set({tab:2});assert.match(x.html,/实含 1/);
  x.tap('copy');x.set({tab:2});assert.match(x.html,/实含 0/);
});
test('D12 初显、按键、服务、错题和草稿的运行记录不混用',async()=>{
  const {lab,feed}=setup(),x=lab('card');
  await feed({replays:['deepseek','kimi'].map(preset=>({run_id:preset,card_id:'card-3a',preset,reply:preset+'甲。',mode:'teaching-construct'}))});
  x.set({tab:3});assert.match(x.html,/deepseek甲/);await x.ask();assert.match(x.html,/deepseek甲/);
  x.change('provider','kimi');await x.ask();assert.match(x.html,/kimi甲/);assert.match(x.html,/不同或待核/);
  x.tap('copy');x.set({tab:3});await x.ask();assert.doesNotMatch(x.html,/kimi甲/);
});
test('D12 草稿改题后另存，恢复原记录可查，取消不生成回答',async()=>{
  const {lab,Through,live,window}=setup(),x=lab('card');live();x.tap('copy');x.tap('save');const k=x.c.id;
  await x.ask();x.input('cf-user_prompt','改写');assert.notEqual(x.c.id,k);assert.equal(x.r,undefined);
  const saved=Through.export();Through.clear();assert.ok(Through.import(saved).ok);
  assert.equal(Through.get().cards[0].id,k);assert.equal(Through.get().runs[0].mode,'replay');
  const ask=x.ask();x.tap('cancel');await ask;assert.equal(Through.get().runs.length,1);
});
test('D13 两组回放从同驱动开始，记号随原答和索引恢复，不导出包内文字',async()=>{
  const {lab,Through,feed,pack}=setup();await feed({replays:[...pack(),...pack('kimi')]});
  const x=lab('dialogue');assert.equal(x.run.preset,'deepseek');x.change('step',4);x.tap('flag0');
  const raw=Through.export();assert.ok(!raw.includes('教学构造。4'));Through.clear();assert.ok(Through.import(raw).ok);
  x.render();assert.match(x.html,/主角错置 1/);x.change('driver','kimi');assert.equal(x.run.preset,'kimi');
  await x.start();assert.match(x.html,/主角错置 0/);
});
test('D13 缺步、重复步、错驱动、错角色、错记忆、错模型均拒收',async()=>{
  const {feed,pack,Mat}=setup();
  for(const mutate of [r=>r.shift(),r=>r[0].preset='kimi',r=>r[0].model='其他',
    r=>r.at(-1).steps[2].actor='章太炎',r=>r.at(-1).steps[1].run_id=r[0].run_id,r=>r.at(-1).steps[3].memory_len=0]){
    const rs=pack();mutate(rs);assert.ok(await feed({replays:rs}));assert.equal(Mat.replays().length,0);
  }
});
test('D13 缺原文不编造规则回答；补入后六步核对、旧答改字拒收',async()=>{
  const {lab,supply,Through}=setup(),x=lab('dialogue',{driver:'rule'});await x.start();assert.equal(x.run,null);
  await supply();await x.start();assert.equal(x.selected.steps.length,6);
  const data=Through.export();assert.ok(Through.import(data).ok);
  const bad=JSON.parse(data);bad.runs[0].reply='换文';assert.ok(!Through.import(JSON.stringify(bad)).ok);
  assert.notEqual(Through.get().runs[0].reply,'换文');
});
test('D13 中途失败不跳过缺失步骤，存下已完成的现场发言',async()=>{
  const {lab,supply,live,window,Through}=setup();await supply();live();let i=0;
  window.W9Live.call=async({model})=>++i===2?{ok:false,error:'模拟失败'}:{ok:true,model,reply:'发言'};
  const x=lab('dialogue');await x.start();assert.equal(x.selected.steps.length,1);assert.equal(i,2);
  assert.equal(Through.get().runs.length,2);assert.match(x.html,/现场失败/);
});
test('D13 只有同提示才回放，取消后不继续请求',async()=>{
  const {lab,supply,live,window,feed,pack,Through}=setup();await supply();live();
  await feed({replays:pack()});window.W9Live.call=async()=>({ok:false,error:'教学失败'});
  const x=lab('dialogue');await x.start();assert.equal(x.selected.steps[0].needsPack,true);
  assert.match(x.html,/同提示回放/);
  const n=Through.get().runs.length;const wait=x.start();x.tap('cancel');await wait;
  assert.equal(Through.get().runs.length,n);assert.match(x.html,/已取消/);
});
test('D14 小格判定按八邻，改阈值和种子后清扫描，不沿用上次轨迹',()=>{
  const x=setup().lab('schelling');assert.match(x.html,/不满意/);x.input('theta',0.3);assert.doesNotMatch(x.html,/不满意/);
  x.tap('run');const before=x.st.grid.slice();x.tap('reset');x.tap('run');assert.deepEqual(x.st.grid,before);
  x.change('seed','-1');assert.equal(x.s.seed,1);x.change('seed','27');assert.equal(x.st.step,0);
  x.s.scan=true;x.sweep=[1];x.input('density',0.6);assert.equal(x.sweep,null);assert.equal(x.s.scan,false);
});
test('D14 三类四邻与独立重算同格，刷新恢复到当前步',()=>{
  const {lab,L}=setup(),x=lab('schelling',{hood:4,groups:3,seed:8});x.tap('step');x.tap('step');
  const y=lab('schelling',x.s),ref=L.schellingRun(x.opts(),0.5,{hood:4,maxSteps:2});
  assert.deepEqual(x.st.grid,y.st.grid);assert.deepEqual(y.st.grid,ref.st.grid);assert.deepEqual(y.trace.at(-1),ref.final);
});
test('D12 记入的草稿可重新选取，修改后不覆盖前版',()=>{
  const {lab,Through}=setup(),x=lab('card');
  x.tap('copy');x.input('cf-purpose','甲');x.tap('save');x.change('cid','card-1a');
  x.change('cid','saved-0');assert.equal(x.c.purpose,'甲');x.input('cf-purpose','乙');x.tap('save');
  assert.equal(Through.get().cards.length,2);assert.equal(Through.get().cards[0].purpose,'甲');
});
test('D13 对比页只对同一步，能看见缺失的另一组',async()=>{
  const {lab,feed,pack}=setup();await feed({replays:pack()});const x=lab('dialogue',{tab:4});
  x.change('step','3');assert.match(x.html,/缺同一步/);
  const rs=pack('kimi');rs[3].reply='右侧第三索引';
  await feed({replays:rs});x.render();assert.match(x.html,/教学构造。3/);assert.match(x.html,/右侧第三索引/);
});
test('D14 两维表与同密度的逐点计算一致，换邻域不沿用',()=>{
  const x=setup().lab('schelling',{tab:3,density:0.8});
  x.tap('sweep');x.set({tab:4});x.tap('phase');
  assert.deepEqual(x.phase[1],x.sweep);assert.equal(x.phase.length,3);
  x.change('hood',4);assert.equal(x.phase,null);assert.equal(x.sweep,null);
});
test('D12 七栏分别保留逐句核对与用途。跨年卡可在原处确认',()=>{
  const {lab}=setup(),x=lab('card');x.change('col',5);assert.match(x.html,/href="#D08"/);
  x.tap('copy');x.change('col',6);assert.match(x.html,/cf-purpose/);
  x.change('cid','card-1b');x.set({tab:1});assert.match(x.html,/data-confirm="card-1b\|liang-xindalu"/);
});
test('D13 旧包换话题或错序时拒收，不覆盖原发言',async()=>{
  const {pack,feed,lab}=setup();await feed({replays:pack()});const x=lab('dialogue');
  const clone=JSON.parse(JSON.stringify(pack('kimi')));
  clone.at(-1).setup.rounds[1].topic='另一题';assert.ok(await feed({replays:clone}));
  assert.equal(x.run.preset,'deepseek');
});
test('D13 失败时不把仅空白不同的提示当作原问',async()=>{
  const {feed,lab,pack,live,supply,window}=setup();await supply();live();
  const rs=pack();rs[0].prompt.messages[0].content+=' ';await feed({replays:rs});
  window.W9Live.call=async()=>({ok:false,error:'模拟失败'});
  const x=lab('dialogue');await x.start();assert.match(x.html,/现场失败/);assert.doesNotMatch(x.html,/同提示回放/);
});
test('D12 新条目的对象、数组、布尔页码和待核体系不能送出，允许有位置的数字页和段名',async()=>{
  const {lab,feed,Mat,live,window}=setup(),x=lab('card');live();let asked=0;
  window.W9Live.call=async({model})=>{asked++;return {ok:true,model,reply:'教学构造'};};
  x.tap('copy');
  for(const [i,value] of [false,{},true,['82'],'false','　',0,-2,82,'卷二 第七段'].entries()){
    const entry={...Mat.entry('inoue-1912-p82'),id:'loc-'+i,page:{system:'原书页',value}};
    await feed({packs:[{id:'loc-p-'+i,entries:[entry]}]});
    assert.ok(Mat.entry(entry.id));x.input('cf-sources',entry.id);
    const before=asked;await x.ask();
    assert.equal(asked-before,i>=8?1:0,JSON.stringify(value));
    if(i<8)assert.match(x.html,/未通过/);
  }
  const e=Mat.entry('loc-9');e.page.system='体系待核';await x.ask();assert.equal(asked,2);
});
test('D13 对照去掉同号回放索引，比较同一步优先最新本机记录，残缺记录不能遮住前组',async()=>{
  const {lab,feed,supply,live,pack,Model,window,Through}=setup();await supply();
  await feed({replays:[...pack(),...pack('kimi')]});
  const x=lab('dialogue',{driver:'kimi'});await x.start();assert.equal(x.records.length,1);
  live();Model.setKey('kimi','test');let n=0;
  window.W9Live.call=async({model})=>({ok:true,model,reply:'新组第'+(++n)+'步。'});
  await x.start();assert.equal(n,6);assert.equal(x.records.length,2);
  x.change('driver','deepseek');x.change('step','5');x.set({tab:4});
  assert.match(x.html,/新组第6步/);assert.match(x.html,/教学构造。5/);
  const latest=Through.get().sims.at(-1);
  Through.add('sims',{...latest,sim_id:'incomplete',steps:latest.steps.slice(0,2)},'sim_id');
  x.render();assert.match(x.html,/新组第6步/);
  Through.add('sims',{...latest,sim_id:'missing',steps:latest.steps.map(t=>({...t,run_id:'missing-'+t.run_id}))},'sim_id');
  x.render();assert.match(x.html,/新组第6步/);
});
test('D12 直载与标准史料表共用位置检查，保留图号前导零、合页及段名',async()=>{
  const {window,Mat,live,lab,Through}=setup(),{parseAny,guessMap,buildImported}=window.W9;
  const p=Mat.pack('pack-inoue'),e=Mat.entry('inoue-1912-p82');
  const x=lab('card');x.tap('copy');live();let calls=0;
  window.W9Live.call=async({model})=>{calls++;return {model,ok:true,reply:'教学构造'};};
  for(const [system,value,ok] of [
    ...[-2,0,1.3,'待查','待核实','不详','−2','0.0','？','原书页待核',false,'NaN','0','-0.4','1e-2'].map(v=>['PDF页序',v,false]),
    ...['第-2页','第0页','第1.5页','第83–82页','第83页至第82页','第三卷 第-2頁','第０頁','第−２页'].map(v=>['原书页',v,false]),
    ['原书页','第82页至第83页',true],['原书页','第三卷 第8—9頁',true],['PDF页序',82,true],['扫描图编号','008',true],['原书页','82–83',true],['电子文本段落','第三回 黄克强语',true]
  ]){
    const entry={...e,page:{system,value}},data=parseAny(JSON.stringify({...p,entries:[entry]}),'test.json');
    const imported=buildImported('sourcepack',data,guessMap('sourcepack',data.head),{}).pack.entries[0];
    for(const [j,source] of [entry,imported].entries()){
      const id='case-'+Through.get().packs.length;
      Through.add('packs',{id,entries:[{...source,id}]},'id');x.input('cf-sources',id);
      const before=calls;await x.ask();assert.equal(calls-before,Number(ok),j+' '+system+' '+value);
    }
  }
});
const positions=[
  ...['段落序号：','电子文本段落序号：','电子文本段落：','段落编号:','段号 ','序号：','编号：','段落：',''].flatMap(prefix=>
    ['0','-1','第3段至第2段','第0段','1.5','００','第３段至第２段','未提供','第零段','缺失','①–0','1e-2','第 3 段至第 2 段（原文）']
      .map(s=>['电子文本段落序号',prefix+s,false])
      .concat(['003','第1段至第3段','第三段至第四段'].map(s=>['电子文本段落序号',prefix+s,true]))),
  ...['零','零段','负三段','序号','段落序号：','正文第0段','第3段—第2段，原书','第一章 第0段','第一章 第3段至第2段','第三回 末段至第-2段','段落序号：序号：-1','原书页：第0页','第-1回','段落待查','段落：无','约0','-2（正文）','三至二','未注明','无定位','段落序号：false'].map(s=>['电子文本段落',s,false]),
  ...['末段','全文','第三回 黃克強答李去病一段','第三回 黄克强语','卷二 第七段','"多數政體之不適"一段','引言','序言','《1912年的回忆》一段','第3回 黄克强语','段落：末段','第二章 第3段至第4段'].map(s=>['电子文本段落序号',s,true]),
  ...['页码未提供','原书页：第0页','第83页至第82页（原书）','83—82（再版）','负二页','第三卷','第0卷 82',
    '见附注','待补页码','123abc','第83页 至 第-2页','0页（原刊）','卷二 第零段','原书页','未标页码'].map(v=>['原书页',v,false]),
  ['原书页','原书页：第82页至第83页（原书）',true],['原书页','專集之二 第 8—9 頁',true],['原书页','卷二 第七段',true],
  ['全集连续页码','第三卷 120',true],['原刊页','102',true],['PDF页序','第0页（PDF）',false],
  ['扫描图编号','图号 000',false],['NDL コマ','コマ 0034',true],['电子文本段落','段落未提供',false],
  ['电子文本段落','第0段',false],['电子文本段落','段落：无',false],['电子文本段落','第三段至第二段',false],['电子文本段落','第三回 黃克強答李去病一段',true],
  ['电子文本段落','末段',true],['电子文本段落','全文',true],['未提供体系','82',false],['未知','正文',false]
];
test('D12 按体系核对带说明的位置，两个入口都先核后送',async()=>{
  const {lab,live,window,Mat,Through}=setup(),{parseAny,guessMap,buildImported}=window.W9;
  const x=lab('card');x.tap('copy');live();let calls=0;
  window.W9Live.call=async({model})=>{calls++;return {model,ok:true,reply:'教学构造'};};
  for(const [system,value,ok] of positions){
    const entry={...Mat.entry('inoue-1912-p82'),page:{system,value}};
    const data=parseAny(JSON.stringify({...Mat.pack('pack-inoue'),entries:[entry]}),'test.json');
    const imported=buildImported('sourcepack',data,guessMap('sourcepack',data.head),{}).pack.entries[0];
    for(const [j,source] of [entry,imported].entries()){
      const id='loc-'+Through.get().packs.length;
      Through.add('packs',{id,entries:[{...source,id}]},'id');x.input('cf-sources',id);
      const before=calls;await x.ask();assert.equal(calls-before,Number(ok),j+' '+system+' '+value);
    }
  }
});
test('D13 任一方无效位置在首步前拒绝，合法位置完成六步',async()=>{
  for(const [system,value,ok] of positions){
    const {lab,supply,live,window,Mat}=setup();await supply();live();let calls=0;
    window.W9Live.call=async({model})=>{calls++;return {model,ok:true,reply:'教学构造'};};
    for(const id of ['zhang-kuangmiu-dated','liang-guojia']){
      const source=Mat.entry(id),saved=source.page,before=calls;
      source.page={system,value};
      const x=lab('dialogue');await x.start();
      assert.equal(calls-before,ok?6:0,id+' '+system+' '+value);assert.match(x.html,ok?/完成 6/:/材料不全/);
      source.page=saved;
    }
  }
});
