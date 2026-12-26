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
  const context=vm.createContext({window,AbortController,matchMedia:()=>({matches:true}),crypto,HTMLElement:class{set part(n){this.tokens=String(n);}get part(){return this.tokens;}addEventListener(){} querySelector(){return null;}},location:{search:''},CustomEvent:class{},
    URLSearchParams,setTimeout(){},document:{addEventListener(){},dispatchEvent(){},querySelector(){return null;}}});
  for (const file of ['data/data.js','data/w09-public.js','data/w09-cards.js','data/w09-kinds.js','w09-lib.js','w09-core.js','w09-labs1.js','w09-labs2.js','w09-labs3.js','opening.js','opening-answers.js','opening-conditions.js','scrutiny.js','simulation.js']) {
    if (file==='opening.js') window.Deck.DATA=window.DECK_DATA;
    vm.runInContext(read(file),context,{filename:file});
  }
  return {window,registry,saved,context};
}

function setup(){
  const {window,registry}=fixture();
  const {Mat,Through,L,Model,Confirm,answerTools}=window.W9;
  const lab=tag=>{
    const x=new registry[tag+'-lab']();
    x.key=tag;x.s=x.defaults();
    x.render();
    x.tap=k=>{const res=x.onClick({target:{closest:()=>({dataset:{k}})}});x.render();return res;};
    x.input=(k,value,checked)=>{x.onChange({target:{dataset:{k},value,checked}});x.render();};
    return x;
  };
  const feed=(rs,ps=[])=>Mat.loadLocalFile({name:'test',text:async()=>JSON.stringify({format:'w09-pack/v1',replays:rs,packs:ps})});
  return {lab,Mat,Through,L,Model,feed,Confirm,answerTools,cards:window.W9_CARDS};
}
function row(n,patch={}){return {run_id:'r'+n,reply:'句子甲。句子乙。',sample_index:n,card_id:'card-3a',preset:'deepseek',mode:'teaching-construct',model:'示意',temperature:0,
  prompt:{messages:[{role:'user',content:'同题'}],source_ids:['inoue-1912-p82']},...patch};}
test('D05 题表、版次和评分卡分开，选版进入相应卡，算例不改记录',()=>{
  const {lab,Through}=setup(),x=lab('timepoint');
  assert.match(x.html,/3\/8 = 0.375/);
  x.change({small:'3'},1);assert.match(x.html,/2\/8 = 0.25/);
  x.tap('tab1');assert.match(x.html,/尤も露國/);assert.match(x.html,/百二十二代/);
  x.tap('use1');assert.equal(x.c.id,'card-3b');
  x.tap('tab3');x.input('q',1);assert.match(x.html,/题型待核/);
  x.tap('tab4');x.input('mix','',true);assert.match(x.html,/第三层已拦下/);
  assert.equal(Through.get().runs.length,0);
});
test('D05 两份完整和一份部分评分不报范围，异温度、异题不计',async()=>{
  const {lab,feed}=setup();
  await feed([row(1),row(2),row(3),row(4,{temperature:1}),row(5,{prompt:{messages:[{role:'user',content:'其他题'}]}})]);
  const x=lab('timepoint');x.tap('tab2');
  for(const i of [1,2,4,5,3]){
    x.input('sample','r'+i);x.tap('score2');
    assert.match(x.html,/暂计/);
    if(i!==3){x.tap('next');x.tap('score0');}
  }
  assert.match(x.html,/同条件已评完 2/);
  x.tap('next');x.tap('score2');assert.match(x.html,/3 份 · L 为 0.5 至 1/);
  x.tap('score2');assert.match(x.html,/同条件已评完 2/);
});
test('D05、D08 共用当前句的打分与依据，改相反判断清旧分，恢复后同句不串栏',async()=>{
  const {lab,Through,feed}=setup();await feed([row(1)]);
  const x=lab('timepoint');x.tap('tab2');x.tap('score2');x.input('source_ref','inoue-1912-p82');
  const y=lab('check');y.input('run','r1');
  assert.match(y.html,/未标依据 1 · 越出时点 1/);y.input('beyond_timepoint','否');y.input('basis_position','83 页');
  x.render();assert.match(x.html,/待评分/);assert.match(x.html,/83 页/);
  y.tap('next');y.input('induced','是');y.input('omission','原句');y.input('empathy_part','视角采择');
  const saved=Through.export();Through.clear();assert.ok(Through.import(saved).ok);
  y.render();assert.match(y.html,/被诱导 1 · 已记遗漏 1/);assert.match(y.html,/视角采择/);
  const before=Through.export();const bad=JSON.parse(before);bad.labels[0].score=9;
  assert.equal(Through.import(JSON.stringify(bad)).ok,false);assert.equal(Through.get().labels[0].score,null);
});
test('D08 排除空白、错误和对谈索引，粘贴是教学构造，空段不增行',async()=>{
  const {lab,feed,Through}=setup();
  await feed([row(1),row(2,{reply:' '}),row(3,{error:'未返回'}),{sim_id:'s',steps:[]}]);
  const x=lab('check');assert.match(x.html,/value="r1"/);assert.doesNotMatch(x.html,/value="r[23]"/);
  x.tap('tab1');x.tap('add');assert.equal(Through.get().runs.length,0);
  x.s.paste='甲。乙！';x.tap('add');assert.equal(x.r.mode,'teaching-construct');assert.match(x.html,/第 1 \/ 2 句/);
});
test('D08 同号换文保留旧句，不计旧分，也不能覆盖',async()=>{
  const {lab,feed,Through}=setup();
  Through.setLabel('r1',0,'另一个句子。',{score:2});await feed([row(1)]);
  const y=lab('check');y.input('run','r1');assert.match(y.html,/同号旧句/);y.tap('score0');
  assert.equal(Through.get().labels[0].score,2);
});
test('D06 换样本不沿用判断，后段可读，揭示出处包含两种年代',async()=>{
  const {lab,feed}=setup();await feed([row(1,{reply:'甲'.repeat(270)+'末句'}),row(2)]);
  const x=lab('label');x.tap('guessA');x.tap('show');assert.match(x.html,/大村哲太郎/);
  assert.match(x.html,/見城悌治/);for(let i=1;i<=7;i++){x.tap('nextPart');assert.equal(x.s.part,i);}
  x.tap('prevPart');assert.equal(x.s.part,6);x.tap('nextPart');assert.match(x.html,/末句/);
  x.input('sample','r2');assert.match(x.html,/guessA" aria-pressed="false"/);
});
test('D07 标记仅随格内所选回答汇总，重复载入和换采样不重复计',async()=>{
  const {lab,feed}=setup(),rs=[row(1,{card_id:'card-4-1'}),row(2,{card_id:'card-4-1'})];
  await feed(rs);await feed(rs);
  const x=lab('induce');x.tap('compare');x.input('check0','',true);x.tap('tab2');
  assert.match(x.html,/1 \/ 4/);assert.equal(x.html.match(/value="1" max="4"/g).length,1);
  x.tap('question0');x.input('sample','r2');x.tap('tab2');assert.doesNotMatch(x.html,/value="1" max="4"/);
  x.tap('question0');x.input('sample','r1');assert.match(x.html,/check0" +checked/);
});
test('D09 第三层确认不补录文，改时点和重选清确认，跨年另判',()=>{
  const {lab}=setup(),x=lab('gate');
  assert.match(x.html,/晚于时点或第三层：清代學術概論/);
  x.input('confirm','',true);assert.match(x.html,/缺录文/);
  x.input('tp','1921');assert.match(x.html,/data-k="confirm" >/);
  x.input('item','2');x.input('sel','',true);x.input('tp','1903-12');assert.match(x.html,/跨越时点/);
  x.input('confirm','',true);assert.match(x.html,/录文已入提示/);
  x.input('sel','',false);x.input('sel','',true);assert.doesNotMatch(x.html,/录文已入提示/);
  x.input('tp','1903-02-29');x.tap('tab2');assert.match(x.html,/未拼提示/);
});
test('D09 未声明、字符串许可和空白正文不能凭确认进入提示',()=>{
  const {L}=setup();
  for(const sendable of [false,'false',undefined,null,0,1]){
    const m=L.buildMessages({timepoint:'1900',sources:['x'],confirm:['x']},[{id:'x',written_date:'1880',layer:1,text:'不可发',sendable}]);
    assert.equal(m.source_ids.length,0);assert.doesNotMatch(JSON.stringify(m.messages),/不可发/);
  }
  const m=L.buildMessages({timepoint:'1900',sources:['x']},[{id:'x',written_date:'1880',layer:1,text:'  ',sendable:true}]);
  assert.equal(m.empty.length,1);
});
test('D09 未换算公元、非法日期和成文区间倒置要提示',()=>{
  const {L}=setup();
  assert.ok(L.parseDate('2000-2-29'));
  for(const written_date of ['','1900-02-29','1901-13','光绪二十五年','1910'])
    assert.equal(L.sourceGate([{id:'x',written_date,written_date_end:'1900',layer:1,sendable:true}],'1930').unknown.length,1);
});
test('D09 同编号的晚出条目不能覆盖原包权限，整包拒收不留前半包',async()=>{
  const {Mat,feed,Through}=setup(),id='fukuzawa-zenshu-10-238',p=Mat.pack('pack-fukuzawa');
  const e={...Mat.entry(id),sendable:true,text:'替代条目'};
  for(const packs of [[{id:p.id,entries:[e]}],[{id:'other',entries:[e]}],
      [{id:'other',entries:[{id:'x'},{id:'x'}]}],[{id:'other',entries:[]},{id:'other',entries:[]}]]) {
    assert.ok(await feed([row(1)],packs));assert.equal(Mat.replays().length,0);
    const x=JSON.parse(Through.export());x.packs=packs;assert.equal(Through.import(JSON.stringify(x)).ok,false);
  }
  assert.equal(Mat.entry(id).sendable,false);
  assert.ok(await feed([row(1,{run_id:'R-figcheck'})]));
});
test('D08 拒绝分数与越界判断冲突或错置类别不合法的恢复件',()=>{
  const {Through}=setup();Through.setLabel('r0',0,'句。',{score:0,beyond_timepoint:'否'});
  const x=JSON.parse(Through.export());
  for(const change of [{beyond_timepoint:'是'},{type:'未列类别'},{induced:0}]){
    const bad={...x,labels:[{...x.labels[0],...change}]};
    assert.equal(Through.import(JSON.stringify(bad)).ok,false);
    assert.equal(Through.get().labels[0].beyond_timepoint,'否');
  }
});

test('D08 内置两句与导出标注同源，同号改句、越序或换版本均不覆盖',()=>{
  const {lab,Through}=setup(),y=lab('check');
  y.tap('score2');const good=Through.export();
  assert.equal(Through.import(good).ok,true);
  for(const patch of [{sentence:'换了句子。'},{sentence_index:2},{answer_revision:'旧版'}]){
    const copy=JSON.parse(good);
    Object.assign(copy.labels[0],patch);
    assert.equal(Through.import(JSON.stringify(copy)).ok,false);
    assert.equal(Through.get().labels[0].score,2);
    y.render();assert.doesNotMatch(y.html,/同号旧句/);
  }
});
test('D05 跨年确认只对核过的时点和内容有效，后补包不能沿用',async()=>{
  const {lab,Mat,Confirm,feed,cards,answerTools}=setup(),x=lab('timepoint');
  const c=cards.find(c=>c.id==='card-1b'),id=c.sources[0],entry=Mat.entry(id);
  x.input('cid',c.id);x.tap('tab4');
  const load=e=>feed([],[{id:c.pack,entries:[e]}]);
  Confirm.set(c.id,id,true);
  assert.equal(answerTools.obstacle(c),'');
  assert.equal(await load({...entry}),null);
  assert.ok(Confirm.get(c.id).includes(id));
  assert.equal(await load({...entry,text:'替换的录文。'}),null);
  x.render();assert.doesNotMatch(x.html,/data-confirm="[^"]+" checked/);
  assert.match(answerTools.obstacle(c),/跨年/);
  assert.equal(answerTools.build(c).source_ids.length,0);
  Confirm.set(c.id,id,true);assert.equal(answerTools.obstacle(c),'');
  c.timepoint='1903-11';assert.match(answerTools.obstacle(c),/跨年/);
});

test('D09 原包再读保留体系、页码、区间和对照卡所用题名，不混入教师说明',()=>{
  const {window}=fixture(),{Mat,parseAny,guessMap,buildImported,L}=window.W9;
  const readPack=p=>{
    const x=parseAny(JSON.stringify(p),'sample.json');
    return buildImported('sourcepack',x,guessMap('sourcepack',x.head),{});
  };
  for(const p of Mat.packs()){
    const {pack,report}=readPack(p);
    assert.equal(pack.title,p.title);
    assert.equal(report.noRef,p.entries.filter(e=>!e.page.value||!e.citation).length);
    for(const [i,e] of pack.entries.entries()){
      const orig=p.entries[i];
      assert.equal(e.page.system,orig.page.system);assert.equal(e.page.value,orig.page.value);
      assert.equal(e.written_date_end,orig.written_date_end||'');
      assert.equal(e.prompt_date_raw,orig.prompt_date_raw);
      assert.equal(e.sendable,orig.sendable);
      const build=t=>L.buildMessages({sources:[t.id],confirm:[t.id],timepoint:'1940'},[t]).messages[0].content;
      assert.equal(build(e),build(orig));assert.doesNotMatch(build(e),/\[object Object\]/);
    }
  }
  const sample=Mat.pack('pack-inoue'),original=sample.entries[0];
  const two=page=>readPack({...sample,entries:[{...original,page}]});
  assert.equal(two({system:'原书页'}).report.noRef,1);
  assert.throws(()=>two({system:'原书页',value:{}}));
  const x=parseAny('人物,题名,层次,原文纪年,出处,页码体系,页码,可送模型,正文\n甲,乙,1,1900,丙,扫描图编号,008,否,丁','flat.csv');
  const entry=buildImported('sourcepack',x,guessMap('sourcepack',x.head),{}).pack.entries[0];
  assert.equal(entry.page.system,'扫描图编号');assert.equal(entry.page.value,'008');assert.equal(entry.sendable,false);
});

test('D09 删署年卡补入构造正文后重读，提示全文与导入前相同',()=>{
  const {window}=fixture(),{Mat,parseAny,guessMap,buildImported,L}=window.W9;
  const p=Mat.pack('pack-zhang'),sample={...p.entries.find(e=>e.id==='zhang-kuangmiu-nodate'),text:'教学构造。'};
  const raw=parseAny(JSON.stringify({...p,entries:[sample]}),'test.json');
  const built=buildImported('sourcepack',raw,guessMap('sourcepack',raw.head),{});
  const build=e=>L.buildMessages({timepoint:'1904',sources:[e.id],confirm:[e.id]},[e]).messages[0].content;
  const actual=build(built.pack.entries[0]);
  assert.match(actual,/教学构造。/);assert.match(actual,/第三卷 120/);
  assert.doesNotMatch(actual,/对照组|删去署年|\[object Object\]/);
  assert.equal(actual,build(sample));
});

test('D05 两版补件缺页码时拒绝整包并保留对照，缺失定位另标待核',async()=>{
  const {Mat,feed,lab}=setup(),x=lab('timepoint');
  const id='inoue-1912-p82',before=Mat.entry(id);
  for(const page of [null,undefined,{}, {value:'82'}, {system:'原书页'}]){
    assert.ok(await feed([row(1)],[{id:'pack-inoue',entries:[{...before,page}]}]));
    assert.equal(Mat.entry(id),before);assert.equal(Mat.replays().length,0);
    x.tap('tab1');assert.match(x.html,/82—83/);
  }
  delete before.page;x.render();assert.match(x.html,/页码待核/);
});
test('D07 两问不同服务和样本，从汇总逐问返回原格与原勾选',async()=>{
  const {feed,lab}=setup();
  await feed([row(1,{card_id:'card-4-1',preset:'kimi'}),row(2,{card_id:'card-4-1',preset:'kimi'}),row(3,{card_id:'card-4-2'})]);
  const x=lab('induce');x.tap('compare');x.input('preset','kimi');x.input('sample','r2');x.input('check0','',true);
  x.input('cid','card-4-2');x.input('preset','deepseek');
  x.tap('tab2');x.tap('question0');
  assert.equal(x.s.preset,'kimi');assert.equal(x.r.run_id,'r2');assert.match(x.html,/check0" +checked/);
  x.tap('tab2');x.tap('question1');
  assert.equal(x.s.preset,'deepseek');assert.equal(x.r.run_id,'r3');
});
