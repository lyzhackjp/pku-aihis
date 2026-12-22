// 候选，未经教师确认。按随站数据核对首五页。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const O=require('../src/assets/revision/opening-data.js');
const M=require('../../../modules/history-demo/math.js');
const sources=require('../src/assets/materials/sources.json');
const map=require('../../../docs/week05/page-map.json');
const term=require('../../../docs/week05/glossary.json');
const get=(source,record='__whole')=>O.material(sources,{source,record});
test('五页、原顺序及别名',()=>{
  assert.deepEqual(map.slice(0,5).filter(p=>p.component==='opening-lab').map(p=>p.id),['D00','D01','D02','D03','D04']);
  assert.deepEqual(map[4].aliases,['D05']);
  assert.equal(map.slice(0,5).reduce((a,b)=>a+b.minutes,0),28);
});
test('切到工作转写的第二块并回查命中段',()=>{
  const m=get('shide'), result=O.cut(M,m.text,{method:'fixed',chunkFocus:1,size:120,overlap:20});
  assert.equal(result.current.start,100);
  assert.equal(result.current.end,220);
  assert.equal(result.current.shared,20);
  assert.deepEqual(O.spans(m.rows,result.current).map(x=>x.r.id),['S2','S3','S3b']);
});
for (const source of sources) test(source.id+' 切分后逐块抽回 Unicode 字符',()=>{
  const mat=get(source.id);
  for(const r of mat.rows) assert.equal([...mat.text].slice(r.start,r.end).join(''),r.r.text);
  for(const method of Object.keys(O.methods)){
    const {chunks}=O.cut(M,mat.text,{size:120,overlap:20,method});
    for(const c of chunks){
      assert.equal([...mat.text].slice(c.start,c.end).join(''),c.text);
      if(method!=='fixed') assert.equal(c.shared,0);
      if(['recursive','fixed'].includes(method)) assert.ok(c.length<=120);
    }
  }
});
test('按句按段不受上限影响，固定长度有变化',()=>{
  const text=get('ogai').text;
  for(const method of ['sentence','paragraph','fixed']){
    const count=size=>O.cut(M,text,{method,size,overlap:20}).chunks.length;
    assert.equal(count(30)===count(300),method!=='fixed');
  }
});
test('空白或只有句末符号时不得假造切分结果',()=>{
  for(const method of Object.keys(O.methods)) assert.equal(O.cut(M,' \n ',{method}).chunks.length,0);
  assert.equal(O.cut(M,'。！',{method:'sentence'}).current,undefined);
});
test('重叠上限、越界行及增补汉字',()=>{
  const c=O.cut(M,'𠮷'.repeat(34),{size:30,overlap:100,method:'fixed',chunkFocus:50});
  assert.equal(c.index,4);assert.equal(c.current.shared,29);assert.equal(c.current.length,30);
});
test('同来源编号分属不同项目时不得静默混合',()=>{
  const list=[sources[0],{...sources[0],projectId:'x',private:true,paragraphs:[{id:'S1',text:'教学构造'}]}];
  assert.equal(O.material(list,{source:'shide',record:'S1'}).rows.length,0);
  assert.equal(O.material(list,{sourceKey:JSON.stringify(['x','shide']),record:'S1'}).text,'教学构造');
});
test('失效的段落不回退到第一段',()=>assert.equal(get('shide','A2').text,''));
test('跨页范围与回读起始页分开',()=>{
  const b=O.identity(get('acton','A2').rows[0]);
  assert.equal(b.page,'40—42');assert.equal(b.pdfPage,'48—50');
  assert.equal(O.identity(get('shide','S6').rows[0]).pdfPage,'78—79');
});
test('电子补段状态沿用原登记',()=>{
  const supplements=get('shide').rows.map(O.identity).filter(b=>b.access.includes('补足'));
  assert.equal(supplements.length,4);
  for(const b of supplements) assert.match(O.csl(b).note,/待核/);
});
test('只在空表时导出草稿，已存表独立编号',()=>{
  const bib=O.identity(get('shide','S1').rows[0]), b=O.identity(get('acton','A2').rows[0]);
  assert.equal(O.exportList({bib})[0].page,'63');
  const rows=O.exportList({bib,bibList:[b,b]});
  assert.equal(rows.length,2);assert.notEqual(rows[0].id,rows[1].id);assert.match(rows[1].note,/48—50/);
  assert.throws(()=>O.exportList({bib:{}}),/责任者/);
});
test('正文与概念表分段不漏字',()=>{
  for(const t of term.categories.flatMap(g=>g.terms)){
    assert.ok(map.some(p=>p.id===t.first_slide));
    for(const p of t.paragraphs) assert.equal(O.divide(p).join(''),p);
  }
  for (const x of get('all').rows) assert.equal(O.divide(x.r.text,52).join(''),x.r.text);
});
test('各工序与四项核对均有例子及有效的参考页',()=>{
  const ch={};
  Function('window',readFileSync(new URL('../src/assets/revision/chapters.js',import.meta.url),'utf8'))(ch);
  for(const k of ['D01','D02']){
    const {stages}=ch.W5_CHAPTERS[k];assert.equal(stages.length,4);
    for(const st of stages)for(const x of st.subs){
      assert.ok(x.quote && x.example && x.explain);
      assert.ok(x.links.every(([id])=>map.some(p=>p.id===id)));
      if(k==='D01')assert.ok(x.paper.en && x.paper.zh && x.paper.cite);
    }
  }
});
test('题录方向键仅切换标签，三个内置题名都能完整显示',()=>{
  const js=readFileSync(new URL('../src/assets/revision/opening.js',import.meta.url),'utf8');
  assert.match(js,/button\[aria-pressed\]:not\(:disabled\)/);
  assert.match(js,/if \(!buttons.includes\(e.target\)\) return/);
  const max=Number(js.match(/show\(a.title,(\d+)\)/)[1]);
  for (const m of sources) assert.ok([...m.title].length<=max);
});
test('阿克顿 A1 首句在换页前，从印 39、序 47 起，A2 仍从印 40、序 48 起',()=>{
  const row=get('acton','A1').rows[0], a2=get('acton','A2').rows[0];
  const saved=JSON.stringify(row.r);
  assert.match(row.r.text,/^These matters do not now concern us\.\[40\]/);
  assert.equal(O.position(row).start,47);
  assert.equal(O.position(a2).start,48);
  const bibList=[row,a2].map(O.identity);
  assert.deepEqual(bibList.map(x=>[x.page,x.pdfPage]),[['39—40','47—48'],['40—42','48—50']]);
  const [x,y]=O.exportList({bibList});
  assert.equal(x.page,'39—40');
  assert.match(x.note,/47—48.*首句.*39 末.*旧登记.*40.*48/);
  assert.doesNotMatch(y.note,/旧登记/);
  assert.equal(JSON.stringify(row.r),saved);
});
test('同名自带材料的 A1 定位不随课堂节选改动',()=>{
  const row={m:{id:'acton',private:true,projectId:'test'},r:{id:'A1',locator:'自设定位',printedPage:'23',pdfPage:'7'}};
  assert.equal(O.position(row).start,7);
  assert.equal(O.identity(row).page,'23');
  assert.equal(O.identity(row).pdfPage,'7');
  assert.equal(O.identity(row).note,'A1 · 自设定位');
});
