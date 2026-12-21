// 候选，未经教师确认。第四周 D30、D31。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateConcepts,conceptMarkdown,parseConceptAppendix} from '../src/lib/concept-appendix.ts';
import {searchTerms,folios,readingPanels,route,filterMaterials,scopeStatus,materialInfo,recordKey} from '../src/lib/appendix.ts';
import {isResearchNoteKey} from '../src/lib/browser-notes.ts';
const json=p=>JSON.parse(readFileSync(p,'utf8'));
const source=validateConcepts(json('src/assets/data/glossary.json')).categories;
const data=json('src/assets/data/pages.json'),extra=json('src/assets/data/page-enrichment.json');
const all=source.flatMap(c=>c.terms);
for(const i of [30,31])test('D'+i+' 页号、讲者稿和学生操作',()=>{
  assert.deepEqual(data[i],json('../../docs/week04/page-map.json')[i]);
  assert.equal(extra[i].task,data[i].student_operation);
  assert.equal(extra[i].observe,data[i].observable_output);
  assert.ok(readFileSync('src/index.html','utf8').includes('notes="'+data[i].notes+'"'));
});
test('十类均能逐一选取，原六条空链与一条自指仍可辨认',()=>{
  assert.equal(source.length,10);
  assert.equal(searchTerms(source,-1,'',false).matches.length,187);
  source.forEach((c,i)=>assert.deepEqual(searchTerms(source,i,'',false).matches.map(t=>t.term),c.terms.map(t=>t.term)));
  assert.equal(all.filter(t=>!t.first_slide).length,6);
  assert.deepEqual(all.filter(t=>t.first_slide==='D30').map(t=>t.term),['正则表达式']);
});
test('本机原稿导出和读回，保留外文、原文、首讲页、链接',()=>{
  const fields=t=>[t.term,t.en||'',t.definition,t.first_slide||'',t.wiki?.url||''];
  const next=parseConceptAppendix(conceptMarkdown(source)).categories.flatMap(c=>c.terms);
  assert.deepEqual(next.map(fields),all.map(fields));
  assert.ok(isResearchNoteKey('week04-concept-appendix/v1'));
});
test('区分字面符号、有效正则、错式与空结果',()=>{
  assert.ok(searchTerms(source,-1,'^skos ',true).matches.some(t=>t.term==='SKOS'));
  assert.equal(searchTerms(source,-1,'^skos ',false).matches.length,0);
  assert.ok(searchTerms(source,-1,'[',true).error);
  assert.equal(searchTerms(source,-1,'无此词12345',false).error,'');
});
test('拒绝空稿、空分类、重名、越界回链和错误字段',()=>{
  for(const v of ['','## A','## A\n### 甲\n页面：D99\n说明','## A\n### 甲\n一\n### 甲\n二'])assert.throws(()=>parseConceptAppendix(v));
  for(const v of [{wiki:{url:'file:demo'}},{en:[]},{definition:2},{first_slide:['D03']}])
    assert.throws(()=>validateConcepts({categories:[{label:'例',terms:[{term:'甲',definition:'乙',...v}]}]}));
});
test('长释义与多行原稿逐段接回，不丢末字',()=>{
  for(const value of [...all.map(t=>t.definition),'甲\n'.repeat(20)+'\n乙','1'.repeat(1000)]){
    const pages=folios(value);
    assert.equal(pages.join(''),value);assert.ok(pages.every(p=>p.length<=152));
  }
});
test('七步共用原页、先读、核验、五种笔记、修订和原生恢复',()=>{
  assert.equal(route.length,7);
  const src=readFileSync('src/components/dejiao-workbench/dejiao-workbench.tsx','utf8');
  for(const id of [5,18,19,20,21,22,23,26,27])assert.ok(src.includes("'"+data[id].id+"'"));
});
test('题名和备注检索，公开题录与追加材料分开',()=>{
  const rows=[{item_id:'a',title:'甲'},{item_id:'b',title:'乙',note:'Demo',custom_fields_json:JSON.stringify({'x-pku-material-origin':{kind:'史料'}})}].map(materialInfo);
  assert.equal(filterMaterials(rows,'demo','史料')[0].id,'b');
  assert.equal(filterMaterials(rows,'甲','史料').length,0);
  assert.equal(filterMaterials(rows,'','书库题录')[0].id,'a');
  assert.equal(filterMaterials(rows,'','全部').length,2);
});
test('两项记录按题录沿用旧键',()=>{
  assert.equal(recordKey('queue','a'),'course-dejiao-queue/a');
  assert.equal(recordKey('question','a'),'course-dejiao-question/a');
  assert.notEqual(recordKey('question','a'),recordKey('question','b'));
});
test('换材料不会把既存轮次当作当前题录的证据',()=>{
  const input=[{itemId:'a'},{itemId:'b'}];
  assert.match(scopeStatus(input,'b'),/1 \/ 2/);
  assert.match(scopeStatus(input,'c'),/未含/);assert.match(scopeStatus([],'a'),/未冻结/);
});
test('教师窗尾页取同一页表末项',()=>{
  assert.equal(data.at(-1).id,'D31');
  assert.match(readFileSync('src/components/deck-presenter/deck-presenter.tsx','utf8'),/const last=this.pages.at\(-1\).*id:last.id.*this.update\(last\)/);
});
test('课程释义与长题名按语句分段，可无损读回',()=>{
  for(const term of all)assert.equal(readingPanels(term.definition).join(''),term.definition);
  const title='A Dancing Bear, a Colleague, or a Sharpened Toolbox? The Cautious Adoption of Generative AI Technologies in Digital Humanities Research';
  const segments=readingPanels(title,88);
  assert.ok(segments[0].endsWith(' '));assert.equal(segments.join(''),title);
});
