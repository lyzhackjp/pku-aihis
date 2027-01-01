// 第十二周 D12P6 候选，未经教师确认。测试只用公开留件和构造输入。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../prototype/'+n,import.meta.url),'utf8');
const cache=new Map(),classes={},w={addEventListener(){}};
const ctx=vm.createContext({window:w,HTMLElement:class{},CustomEvent:class{},URL,setTimeout(){},
  document:{querySelector:()=>null,addEventListener(){},dispatchEvent(){}}});
for(const f of ['data/data.js','data/w12-data.js','w12-lib.js'])vm.runInContext(read(f),ctx);
const pages=w.DECK_DATA.pages;
w.Deck={DATA:w.DECK_DATA,esc:x=>String(x??''),register:(k,v)=>{classes[k]=v;},pageById:id=>pages.find(t=>t.id===id),
  store:{get:(k,v)=>cache.get(k)??v,set:(k,v)=>cache.set(k,v),del:k=>cache.delete(k)}};

for(const f of ['core','first','dev','testing','release','close','labs3','labs4']){
  let s=read('w12-'+f+'.js');
  if(f==='labs3')s=s.replace(/\}\)\(\);\s*$/,'window.cases={cards,caseParts,resources,stages};})();');
  if(f==='labs4')s=s.replace(/\}\)\(\);\s*$/,'window.lab={DEMO,normalize,compute,reference,route,skeleton,courseSet};})();');
  vm.runInContext(s,ctx);
}
const {DEMO,normalize,compute,reference,route,skeleton,courseSet}=w.lab;
const {cards,caseParts,resources,stages}=w.cases;
const demo=()=>structuredClone(DEMO);
const field={name:'year',type:'int',label:'年份',min:1019,max:1085};
function fixture(){
  const ids=Array.from({length:17},(_,i)=>'o'+String(i+1).padStart(2,'0')).concat('b01','d01');
  return {retry:false,fields:[{name:'holder',type:'str',label:'人',required:true},field],attempt_labels:['约束解码','不加约束'],
    records:ids.map(id=>({id,excerpt:'构造 '+id,attempts:[{holder:'甲',year:1030},{holder:'乙',year:1067}],
      gold:{year:id==='b01'?1019:id==='o11'?1067:null}}))};
}
test('虚构样例三条路径与逐字段统计',()=>{
  const r=compute(normalize(demo()).extraction);
  assert.deepEqual(Array.from(r.rows,x=>x.at),[0,1,1,-1,0]);
  assert.deepEqual(Array.from(r.fs,(_,i)=>r.rows.filter(x=>x.values[i].hit).length),[4,3,4]);
  assert.equal(compute(DEMO.extraction,{1:{max:1913}}).good,5);
  assert.equal(compute(DEMO.extraction,{2:{min:30}}).good,1);
  assert.equal(compute(DEMO.extraction,{},true).rows[1].at,1);
});
test('在双份独立输出中按序取值，推定、缺年与明记分开，不能改原参照',()=>{
  const e=fixture(),a=e.records[17];
  a.attempts=[{holder:'丙',year:1000},{holder:'丙',year:null}];
  e.records[1].gold.year=1030;
  e.records[3].attempts[0]={};
  const raw=JSON.stringify(e),r=compute(e),v=compute(e,{},true);
  assert.equal(r.rows[3].at,1);assert.equal(r.rows[17].at,1);
  assert.equal(r.rows[17].values[1].kind,'推定');assert.equal(r.rows[17].values[1].hit,false);
  assert.equal(r.rows[1].values[1].kind,'明记或承上纪年');
  assert.equal(v.rows[10].values[1].written,1067);
  for(const result of [r,v]){
    assert.equal(result.rows[10].values[1].kind,'缺参照');assert.equal(result.rows[10].values[1].hit,false);
    assert.match(result.rows[10].values[1].reason,/1067/);
  }
  assert.equal(JSON.stringify(e),raw);
  e.attempt_labels=['甲','乙'];assert.equal(courseSet(e),false);assert.equal(compute(e,{},true).rows[10].values[1].hit,true);
});
test('空值不能与空参照相合，数字与字符串不混同',()=>{
  const e=fixture();e.records[0].attempts=[{holder:'甲',year:null}];e.records[1].attempts=[{holder:' ',year:'1050'}];
  const r=compute(e);assert.equal(r.rows[0].values[1].hit,false);assert.equal(r.rows[1].at,-1);
  assert.equal(r.rows[1].path[0].errors.filter(Boolean).length,2);
});
for(const [i,change] of [
 j=>j.mech_cards=[{}],j=>j.mech_cards=[],j=>j.mech_cards[0].fields={},
 j=>j.extraction.records[0].attempts=[],j=>j.extraction.records[1].attempts=[null],
 j=>j.extraction.records[1].id='r1',j=>j.extraction.fields[1].min=2000,
 j=>j.extraction.fields[0].pattern='[',j=>j.extraction.fields[0].name='year',
 j=>j.format='other',j=>j.mech_cards[0].fields.observation.origin='已知结局'
].entries())test('拒绝不完整或矛盾的包 '+i,()=>{const j=demo();change(j);assert.throws(()=>normalize(j));});
test('按练习替换并在刷新时恢复。换卡不动抽取，换抽取不留旧范围',()=>{
  const a=new classes['w12-d25']();a.s=a.start();a.set=p=>Object.assign(a.s,p);
  a.s.rules={1:{min:1888}};
  a.replace(normalize({format:'w09-through/v1',mech_cards:demo().mech_cards}));
  assert.equal(a.result.fs[1].min,1888);
  a.act('dest',3);a.replace(normalize({format:DEMO.format,extraction:fixture()}));
  assert.equal(a.result.fs[1].min,1019);assert.equal(a.s.maps[0][0],3);
  const z=new classes['w12-d25']();z.s=z.start();assert.equal(z.result.rows.length,19);
  a.replace(null);assert.equal(a.result.fs[1].min,1868);assert.equal(a.s.maps[0],undefined);
});
test('已知结局的来源约束优先，骨架含性质和对照',()=>{
  const c=DEMO.mech_cards[0];for(const d of [1,2,3,4])assert.match(route(c,5,d),/不能/);
  assert.match(route(c,5,5),/事后/);assert.match(skeleton(c,{5:5},'数量不减'),/数量不减[\s\S]+已知结局/);
});
for(const c of cards)test(c.id+' 五组对读与原字段无损回查',()=>{
  const fields=[['question','material'],[],['findings','limits'],['task','demo'],['source','access']];
  fields.forEach((keys,i)=>{
    const {pair}=caseParts(c,i);
    pair.forEach(({parts},j)=>{
      assert(parts.every(s=>Array.from(s).length<=72));if(keys.length)assert.equal(parts.join(''),c[keys[j]]);
    });
  });
});
test('阶段筛选覆盖全部资源，逐个保留原站图与网址',()=>{
  const all=resources('全部');assert.equal(all.length,19);
  assert.equal(new Set(stages.slice(1).flatMap(resources)).size,19);
  for(const x of all){assert.match(x.url,/^https:\/\//);assert.match(read(x.qr),/<svg/);}
});
