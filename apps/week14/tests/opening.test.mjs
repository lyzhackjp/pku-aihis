// 候选，未经教师确认。用公开留件对照五页的渲染结果。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const read = name=>readFileSync(new URL('../prototype/'+name,import.meta.url),'utf8');
const context = {window:{Deck:{esc:x=>String(x),register:(tag,cls)=>{context.pageClass=cls;}},addEventListener(){}},document:{addEventListener(){}},HTMLElement:class {}};
const html=read('index.html');
for(const script of ['data/data.js','data/w14-public.js','w14-core.js','opening.js','w14-labs.js']){
  assert.ok(html.includes('src="'+script+'"'));
  vm.runInNewContext(read(script),context);
}
const {D,opening:{initial,screen}}=context.window.W14;
const render=(id,settings={})=>screen({...initial(id),...settings});
const pageMap=JSON.parse(read('../../../docs/week14/page-map.json'));
const rows=D.S1.records;
test('整周顺序、标题、备注、操作同源',()=>{
  assert.deepEqual(JSON.parse(JSON.stringify(context.window.DECK_DATA.pages)),pageMap.pages);
  for(const p of pageMap.pages){
    assert.ok(p.notes.guide&&p.notes.purpose&&p.notes.mechanism&&p.student_operation&&p.observable_output);
    assert.ok(html.includes('slide-id="'+p.id+'"')&&html.includes(p.title));
  }
  assert.ok(html.includes('opening.css'));
  assert.doesNotMatch(read('opening.js'),/fetch\(|localStorage|sessionStorage|XMLHttpRequest|innerText/);
});
test('章节页数和地图',()=>{
  const out=render('D00');
  assert.deepEqual([...out.matchAll(/(\d+) 页/g)].map(x=>+x[1]),[3,7,4,4,5,2,2]);
  assert.match(out,/#D00M/);
});
for(const tier of ['实际计算','实际运行','预存回放','教学构造'])test(tier,()=>{
  const out=render('D00',{view:'types',tier});
  for(const p of pageMap.pages.slice(1))assert.equal(out.includes('href="#'+p.id+'"'),p.id==='D00M'||p.mode.split(/[＋｜]/).some(x=>x.trim().startsWith(tier)));
});
test('空夹与末站',()=>{
  assert.match(render('D00M'),/累计 <b>0</);
  assert.match(render('D00M',{k:9}),/累计 <b>1165</);
  assert.equal(D.tree.filter(x=>!x.station).length,108);
});
for(const [k,d] of D.stations.entries()){
  for(const impl of ['L0','L1','L2'])test(d.id+' '+impl,()=>{
    const out=render('D00M',{k,impl});
    const current=D.tree.filter(f=>+(f.station?.[1]??(/^package\/材料包|^records\/引注表/.test(f.path)?7:/AI使用日志|使用说明_补充/.test(f.path)?9:0))<=k);
    assert.ok(out.includes('累计 <b>'+current.length+'</b>')&&out.includes(d.gate));
    assert.doesNotMatch(out,/undefined/);
  });
  test(d.id+' 的原判、文件和概念',()=>{
    assert.ok(render('D00M',{k,view:'card',aux:{}}).includes(d.作者判断));
    assert.ok(render('D00M',{k,view:'folder',aux:{}}).includes('目录件数'));
    assert.ok(render('D00M',{k,view:'glossary',aux:{}}).includes('研究流程卡'));
  });
}
for(const [row,r] of rows.filter(r=>/^B/.test(r.查询)).entries())test('按保存的条件核 '+r.查询,()=>{
  const out=render('D01',{row});
  assert.ok(out.includes(r.查询)&&out.includes(r.命中数+' 条命中')&&out.includes(' / 13'));
  for(const v of Object.values(JSON.parse(r.条件)))assert.ok(out.includes(v),v);
});
for(const q of ['A','C'])test(q+' 组只作构造',()=>{
  const out=render('D01',{q});
  assert.ok(out.includes('未执行')&&out.includes(q==='A'?' / 2':' / 3'));
});
for(const kw of ['男系','皇統','女系','女帝','女性天皇'])for(const sys of ['all','teikoku','kokkai']) {
  const list=D.S4.kwic.filter(x=>(sys==='all'||x.speechURL.startsWith('https://'+sys))&&[x.left,x.hit,x.right].join('').includes(kw));
  test(kw+' '+sys+' 含词、目标、发言分列',()=>{
    const out=render('D02',{kw,sys});
    assert.ok(out.includes('<strong>'+list.length+'</strong>'));
    assert.ok(out.includes('>'+list.filter(x=>x.hit===kw).length+' 条<'));
    assert.ok(out.includes('>'+new Set(list.map(x=>x.speechURL)).size+' 个<'));
  });
  test(kw+' '+sys+' 选词标黄、原发言链接',()=>{
    for(const [example,r] of list.slice(0,5).entries()){
      const out=render('D02',{kw,sys,view:'example',example});
      assert.ok(out.includes('<mark>'+kw+'</mark>')&&out.includes(r.speechURL)&&out.includes(r.speechID));
    }
  });
}
test('两种字形的日期条件',()=>{
  const out=render('D02',{view:'forms'});
  assert.equal(out.match(/1086/g).length,2);
  assert.match(out,/1947-05-03/); assert.match(out,/未设日期上下限/);
});
test('空结果与保存的末六次运行',()=>{
  const a=D.S4.kwic;
  try { D.S4.kwic=[];assert.match(render('D02',{view:'example'}),/没有保存/); }
  finally {D.S4.kwic=a;}
  assert.match(render('D02',{view:'runs',run:5}),/#1388/);
});
for(let bits=0;bits<16;bits++)test('勾选 '+bits,()=>{
  const scope=[1,2,4,8].map(bit=>Boolean(bits&bit));
  const out=render('D03',{scope});
  assert.equal(out.includes('S1 放行'),bits===15);
  assert.equal(out.match(/class="cut"/g)?.length||0,scope.filter(x=>!x).length);
  assert.ok(render('D03',{scope,view:'card',aux:{}}).includes(D.stations[1].作者判断));
});
test('姓名命中独立取数与职务分组',()=>{
  const b=rows.find(r=>r.查询==='B12');
  const original=b.命中数;
  try {b.命中数='17';assert.match(render('D03'),/B11 .*?0 条，B12 .*?17 条/);}
  finally{b.命中数=original;}
  assert.match(render('D03',{view:'zeros'}),/1999-12-31/);
  assert.match(render('D03',{view:'positions',pos:1}),/宮内庁長官/);
});

test('外壳将五页移入放映区，重复连接沿用原状态',()=>{
  for(const p of pageMap.pages.slice(0,5)){
    const el=new context.pageClass();
    el.getAttribute=()=>p.id;
    el.addEventListener=()=>{};
    el.connectedCallback();
    const saved=el.openingState;
    el.render();
    assert.equal(saved,el.openingState);
    assert.ok(el.innerHTML.includes('opening'));
  }
});
test('年代条形图为多位数字保留单行',()=>{
  assert.match(read('opening.css'),/\.bars b\s*\{[^}]*white-space:nowrap/);
});
for(const [term,id,where] of [[0,'D00M','导入、附录四'],[1,'D03','第一节 1.3'],[2,'D01','第一节 1.3']]){
  test('概念表区分讲义与演示简释首见页 '+id,()=>{
    const out=render('D02',{view:'glossary',aux:{},term});
    assert.ok(out.includes('讲义'+where));
    assert.ok(out.includes(`data-do="first" data-v="${id}"`));
    const target=render(id,{origin:'D02',brief:term});
    assert.ok(target.includes(`data-do="brief" data-v="${term}"`));
    assert.ok(target.includes('返回 D02 词条'));
  });
}
