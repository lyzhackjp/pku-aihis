// 候选，未经教师确认。D15–D19，合成输入，无外部请求。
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
    const tag=['ga','eval','diplomacy','qin','dyn'][i-15];
    const host=new registry[tag+'-lab']();
    host.key='page/D'+i;host.s={...host.defaults(),...saved[host.key],...patch};host.render();return host;
  };
  const row=(i=0,label='理论')=>({sentence_id:S.qin[i].id,sentence:S.qin[i].sentence,label});
  return {lab,Through,S,L,row,parseAny,guessMap,buildImported};
}
test('页表、步骤、三段备注和五页注册相符',()=>{
  const {lab}=setup();
  for(let i=15;i<=19;i++){
    const x=lab(i);assert.equal(x.page().status,'implemented');
    assert.equal(x.page().component,['ga','eval','diplomacy','qin','dyn'][i-15]+'-lab');
    for(const text of Object.values(x.page().notes))assert.ok(text.trim());
    for(const [tab,name] of x.page().steps.entries()){
      x.set({tab});assert.ok(x.html.includes(name));assert.doesNotMatch(x.html,/NaN|undefined|Infinity/);
    }
  }
});
test('D15 三项算例与单谷最低处采用两套数字',()=>{
  const {lab}=setup(),x=lab(15);assert.match(x.html,/0.0225/);
  x.set({tab:1,pick:[.6,.4]});assert.match(x.html,/E = 0</);
  x.adjust('p',.3);x.render();assert.match(x.html,/E = 0.09</);
});
test('D15 错误种子不替换，改种子重算，封顶后可重置',()=>{
  const {lab}=setup(),x=lab(15,{tab:2});x.act('all', {target:{dataset:{}}});
  for(const n of ['0','3.1','-1','4294967296','']){x.change('seed',n);assert.equal(x.s.gen,40);assert.equal(x.s.seed,1);}
  x.change('seed','83');assert.equal(x.s.gen,0);
  x.act('one',{target:{dataset:{}}});assert.equal(lab(15).html,x.html);
});
test('D15 缺失实验从同一简表重估，丢掉母亲记录不改观测结果',()=>{
  const {lab,L}=setup(),x=lab(15,{tab:3});const old=x.html;
  x.adjust('miss',.5);x.render();assert.match(x.html,/缺失 50%/);assert.ok(x.html.includes(L.fitWeights(.5).mother.toFixed(3)));
  x.adjust('miss',0);x.render();assert.equal(x.html,old);
});
test('D16 五项研究均可更换归类，误放可见实际办法',()=>{
  const {lab}=setup(),x=lab(16,{tab:1});
  ['bel','fid','na','other','other'].forEach((k,i)=>{
    x.act('study'+i);x.act('place-'+(k==='bel'?'na':'bel'));assert.match(x.html,/实际是/);
    x.act('place-'+k);assert.match(x.html,/相符/);
  });
});
test('D16 逐人求比，不混为总题数之比',()=>{
  const {lab}=setup(),x=lab(16,{tab:2});assert.match(x.html,/0.7 ÷ 0.8 = 0.875/);
  x.act('person1');x.act('change1');x.set({tab:3});
  assert.ok(x.html.includes(((7/8+5/9+8/9+5/7+7/8)/5).toFixed(3)));
  x.act('omit');assert.match(x.html,/五人平均：不可算/);
  x.act('omit');x.set({tab:2,person:0});assert.match(x.html,/0.875/);
});
test('D16 零分母与缺列分开，恢复原答',()=>{
  const {lab}=setup(),x=lab(16,{tab:2});
  for(let i=2;i<10;i++){x.change('item',i);x.act('change2');}
  assert.match(x.html,/分母为 0/);x.act('omit');assert.match(x.html,/分母未知/);
  x.act('reset');assert.match(x.html,/0.875/);
});
test('D17 两份合约并列、拒收无效数字与两份都不可行',()=>{
  const x=setup().lab(17);assert.match(x.html,/合约甲 \(3,3\)/);
  x.change('gain11','2');assert.match(x.html,/并列/);
  x.change('gain11','');assert.equal(x.s.c[1][1],2);
  x.change('gain20','6');assert.match(x.html,/两份都不可行/);
  x.change('gain20','5');assert.match(x.html,/合约乙 \(5,2\)/);
});
test('D17 三回合制裁成本及罚分与种群一致，另开一局',()=>{
  const x=setup().lab(17,{tab:1});
  for(let i=0;i<4;i++)x.act('moveb');assert.equal(x.s.moves.length,3);
  assert.match(x.html,/合计　1 \/ 1/);x.act('opp0');assert.equal(x.s.moves.length,0);
  x.act('moves');assert.match(x.html,/合计　4.5 \/ -3/);
});
test('D17 全零无结果，分母为权重和，守约者与制裁者胜率重合',()=>{
  const x=setup().lab(17,{tab:2});
  for(const j of [0,1,2])x.adjust('share'+j,0);
  x.render();assert.match(x.html,/全为零/);
  x.adjust('share0',.2);x.adjust('share2',.6);x.set({tab:3});x.act('wins');
  assert.match(x.html,/背约者 25%/);assert.match(x.html,/两线重合/);
});
test('D18 含逗号的原句能按公开包复原，七句按五栏分开',()=>{
  const {row,S}=setup();assert.equal(new Set(S.qin.map(s=>s.field)).size,5);
  const line=row(5);const csv='sentence_id,sentence,label\r\nqin-6,"'+line.sentence+'",理论';
  assert.throws(()=>S.read(JSON.stringify([row(),{sentence:S.qin[1].sentence,label:'史料'}]),'a.json'));
  assert.equal(S.read(csv,'a.csv')[0].sentence_id,'qin-6');
  assert.throws(()=>S.read(csv+',其他','a.csv'));
  assert.throws(()=>S.read(csv.replace('qin-6','qin-4'),'a.csv'));
});
test('D18 两个小组各一票，重复句和错栏整批拒收',()=>{
  const {row,S,Through,lab}=setup(),x=lab(18);
  x.act('mark2');S.add([row()]);S.add([row()]);assert.equal(x.labels.length,3);
  for(const fail of [{sentence:'换文'},{translation:'改译'},{label:'其他'},{field:'字段'},{sentence_id:'qin-2'}]){
    assert.throws(()=>S.add([row(2),{...row(),...fail}]));assert.equal(x.labels.length,3);
  }
  assert.throws(()=>S.add([row(),row()]));assert.equal(x.local.length,1);
  x.act('undo');assert.equal(Through.get().setting_labels.length,2);
});
test('D18 贯穿恢复先验身份、原句、重复和举手数',()=>{
  const {lab,Through}=setup(),x=lab(18);x.act('mark1');x.change('hand1','2');x.change('hand1','-1');
  const txt=Through.export(),old=JSON.parse(txt),r=old.setting_labels[0];
  assert.equal(old.setting_hands['qin-1|理论'],2);
  for(const patch of [{setting_labels:[r,r]},{setting_labels:[{...r,annotator:''}]},{setting_labels:[{...r,sentence_id:'qin-3'}]},{setting_hands:{'qin-1|史料':1.5}}]){
    const before=Through.get();assert.equal(Through.import(JSON.stringify({...old,...patch})).ok,false);assert.equal(before,Through.get());
  }
  const legacy={sentence:r.sentence,label:r.label,score:null,sentence_index:0};
  assert.ok(Through.import(JSON.stringify({...old,setting_labels:[legacy]})).ok);
  assert.equal(x.local.length,0);assert.equal(Through.get().setting_labels.length,1);
  Through.clear();assert.equal(x.local.length,0);assert.ok(Through.import(txt).ok);assert.equal(x.hands['qin-1|理论'],2);
});
test('D18 顶栏表格与页内入口采用相同编号，拒绝同号异文',()=>{
  const {row,parseAny,guessMap,buildImported}=setup();
  const build=r=>{const p=parseAny(JSON.stringify([r]),'sample.json');return buildImported('settinglabels',p,guessMap('settinglabels',p.head),{});};
  assert.equal(build(row()).rows[0].sentence_id,'qin-1');
  assert.throws(()=>build({...row(),sentence_id:'qin-7'}));
});
test('D19 甲四八时点十六个数一致，首步流入不再乘 c',()=>{
  const {lab,L}=setup(),x=lab(19);x.act('next');
  assert.match(x.html,/0.495/);assert.match(x.html,/0.117/);assert.doesNotMatch(x.html,/0.107/);
  const t=[0,1,5,10,20,30,40,60],r=L.diffEq();
  assert.deepEqual(t.map(i=>+r.xs[i].toFixed(3)),[.5,.495,.426,.258,.065,.037,.043,.13]);
  assert.deepEqual(t.map(i=>+r.ys[i].toFixed(3)),[.1,.117,.210,.339,.315,.176,.094,.039]);
});
test('D19 相平面、单变量互斥，换系数后表与曲线同算',()=>{
  const {lab,L}=setup(),x=lab(19,{tab:1});x.act('phase');x.act('logi');assert.equal(x.s.phase,false);
  x.adjust('a',.7);x.adjust('c',.8);x.render();const r=L.diffEq({a:.7,c:.8});
  assert.ok(x.html.includes(String(+r.xs[60].toFixed(3))));
  x.set({tab:3});assert.ok(x.html.includes(String(+r.ys[60].toFixed(3))));
});
test('D19 全部滑块组合的六十步均为非负有限数，极小值不显示为零',()=>{
  const {lab,L}=setup();
  for(let j=2;j<=30;j++)for(let k=2;k<=40;k++){
    const r=L.diffEq({a:j/20,c:k/20});assert.ok([...r.xs,...r.ys].every(x=>Number.isFinite(x)&&x>=0));
  }
  assert.match(lab(19,{tab:1,a:1.5}).html,/e-/);
});
