// 候选，未经教师确认。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {eras,needs,principles,groups,terms,laws,parts,hitPart} from '../src/lib/opening.ts';
import {buildFtsQuery} from '../src/lib/search-text.ts';
import {patchouliSession} from '../src/lib/patchouli-session.ts';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const pages=read('src/assets/data/pages.json');
test('导言五页、讲者、原页号与课堂讲法一致',()=>{
 const map=read('../../docs/week04/page-map.json');
 const aux=read('src/assets/data/page-enrichment.json');
 const html=readFileSync('src/index.html','utf8');
 for(const [i,p] of pages.slice(0,5).entries()){
  assert.equal(p.id,'D0'+i);
  assert.equal(p.student_operation,map[i].student_operation);
  assert.equal(p.student_operation,aux[i].task);
  assert.equal(p.observable_output,aux[i].observe);
  assert.ok(html.includes('notes="'+p.notes+'"'));
 }
 assert.match(html,/slide-id="D04"[^>]+><metadata-split navigation="layers"/);
});
test('三重需求都有相应记录和缺记录时的追问',()=>{
 assert.equal(needs.length,3);
 for(const row of needs){assert.equal(row.length,7);assert.match(row[6],/？$/);}
});
test('同一历史节点能独立对读三项需求',()=>{
 assert.equal(eras.length,8);
 for(const row of eras)assert.equal(new Set(row.slice(4)).size,3);
 assert.match(eras[1][5],/异文/);
});
test('原则实例保留八个原目标，五定律与讲义记录一致',()=>{
 const targets=principles.map(p=>p[3]);
 assert.deepEqual(targets,['D28','D09','D22','D25','D12','D07','D16','D26']);
 assert.ok(targets.every(id=>pages.some(page=>page.id===id)));
 const quotes=read('src/assets/data/page-enrichment.json')[3].quotations;
 assert.equal(laws.length,5);
 laws.forEach(([en,zh],i)=>assert.equal(quotes[i].trim(),en+'（'+zh+'）'));
});
test('词条来自第四讲附录，首讲页都存在',()=>{
 const all=read('src/assets/data/glossary.json').categories.flatMap(c=>c.terms);
 assert.deepEqual(new Set(groups.flat()),new Set(Object.keys(terms)));
 for(const t of groups.flat()){
   const entry=all.find(v=>v.term===t);
   assert.ok(entry?.definition&&pages.some(p=>p.id===entry.first_slide),t);
 }
});
test('中西文工作文本分段不漏字、保留增补平面字符',()=>{
 const text='原文𠮷 Ma 等 '.repeat(61).trim();
 const rows=parts(text,37);
 assert.equal(rows.join(''),text);
 assert.ok(rows.every(row=>row.isWellFormed()&&row.length<=37));
 assert.deepEqual(parts('  '),[]);
});
test('命中在长段末尾、跨段和零结果',()=>{
 assert.equal(hitPart(['before','GenAI'],'genai'),1);
 assert.equal(hitPart(['before','Ge','nAI'],'GenAI'),1);
 assert.equal(hitPart([],''),0);
 assert.equal(buildFtsQuery(' GenAI '),'"genai"');
 assert.equal(buildFtsQuery('   '),'');
});
test('检索与题录筛选共用原会话，替换库不沿用旧结果',()=>{
 const a={},b={};
 patchouliSession(a).search.query='GenAI';
 patchouliSession(a).library.filter='Dancing';
 assert.equal(patchouliSession(a).search.query,'GenAI');
 assert.equal(patchouliSession(a).library.filter,'Dancing');
 assert.equal(patchouliSession(b).search.query,'');
});
test('在西文词间分段，接缝两端可复原',()=>{
 const rows=parts('This includes GenAI research.',16);
 assert.equal(rows[0],'This includes ');
 assert.ok(rows[1].startsWith('GenAI'));
 assert.equal(rows.join(''),'This includes GenAI research.');
});
test('D04 原页放大和词条分别选择自己的对话框',()=>{
 const intro=readFileSync('src/components/deck-slide/opening.tsx','utf8');
 const reader=readFileSync('src/components/pdf-reader/pdf-reader.tsx','utf8');
 assert.doesNotMatch(intro,/querySelector[^\n]*\('dialog'\)/);
 assert.equal(intro.split("('dialog.op-dict')").length-1,3);
 assert.match(reader,/querySelector<HTMLDialogElement>\('\.op-lens'\)/);
});
import {readingPosition} from '../src/lib/opening.ts';
test('离开 D04 再读，分别保留整页、命中块和地址开关',()=>{
  const db={};
  const open=()=>readingPosition(db,'paper','22','rev','uri3');
  Object.assign(open(),{fullText:true,pageIndex:2,hitIndex:4,showUri:true});
  assert.deepEqual(open(),{fullText:true,pageIndex:2,hitIndex:4,showUri:true});
  open().fullText=false;
  assert.equal(open().hitIndex,4);
  assert.equal(open().pageIndex,2);
});
test('不同库、原件、页、修订、命中和无命中各自保存段次',()=>{
  const db={},args=['book','22','version','hit'];
  readingPosition(db,...args).pageIndex=12;
  for(const [index,newValue] of ['other','23','otherVersion','otherHit',''].entries()){
    const key=[...args];key[Math.min(index,3)]=newValue;
    assert.equal(readingPosition(db,...key).pageIndex,0);
  }
  assert.equal(readingPosition({},...args).pageIndex,0);
  assert.equal(readingPosition(db,...args).pageIndex,12);
});
test('查词首讲页返回使用实际入口，换词不改入口',()=>{
  const src=readFileSync('src/components/deck-slide/opening.tsx','utf8');
  assert.match(src,/opener=s.opener/);
  assert.match(src,/closest\('dialog'\)\?s.opener:e.currentTarget/);
  assert.doesNotMatch(src,/op-words button:last-child/);
});
