// 候选，未经教师确认。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {cases,tools,stages,probe,evidence,editUri,deriveNote,noteSections,memberships} from '../src/lib/identity.ts';
import {groups,terms} from '../src/lib/opening.ts';
import {addressProblem} from '../src/lib/records.ts';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const map=read('../../docs/week04/page-map.json'),pages=read('src/assets/data/pages.json'),extra=read('src/assets/data/page-enrichment.json');
const html=readFileSync('src/index.html','utf8');
for(let i=10;i<=14;i++)test('D'+i+' 题名、讲者、三段说明、操作与概念回链',()=>{
  const p=pages[i],a=extra[i];
  assert.deepEqual(p,map[i]);assert.equal(p.id,'D'+i);
  assert.equal(a.task,p.student_operation);assert.equal(a.observe,p.observable_output);
  assert.equal(a.evidence,p.lesson_evidence);assert.ok(p.workspace&&a.tool);
  const slide=html.split('slide-id="'+p.id+'"')[1].split('</deck-slide>')[0];
  assert.ok(slide.includes('notes="'+p.notes+'"')&&slide.includes('<patchouli-app>'));
  assert.ok(stages[i-10].length>=3&&groups[i].every(t=>terms[t]));
});
test('复制、重扫、换版、校对分开，校对只新增正文修订',()=>{
  assert.deepEqual(cases.map(row=>row.slice(1,4).filter(k=>k==='另建').length),[0,1,2,0]);
  assert.equal(cases[3][4],'新增');assert.equal(new Set(tools.map(t=>t[0])).size,4);
});
const uri='patchouli://texts/doc1/page-81.md?rev=r1&box=b1';
test('地址反例只改一处，不改变所选样本',()=>{
  assert.equal(editUri(uri,'doc'),uri.replace('doc1','missing-document'));
  assert.equal(editUri(uri,'rev'),uri.replace('r1','missing-rev'));
  assert.equal(editUri(uri,'box'),uri.replace('b1','missing-box'));
  assert.equal(addressProblem(uri),'');
  for(const x of ['','https://example.org',uri+'&rev=2',uri.replace('81','0'),uri+'#abc'])assert.ok(addressProblem(x));
});
test('衍生说明按段显示，保留长地址、空白、补充平面字和空行',()=>{
  const md=deriveNote('题  名𠮷',uri)+'\n\n\n'+'甲a𠮷'.repeat(80);
  assert.ok(md.includes(uri));assert.ok(noteSections(md).length>3);
  assert.equal(noteSections(md).join(''),md);assert.deepEqual(noteSections(''),['']);
});
const db=new DatabaseSync('src/assets/seed/native-library.sqlite',{readOnly:true});
const lib={rows:(q,p=[])=>db.prepare(q).all(...p),run:q=>db.exec(q)};
test('真实样库三表按 doc、rowid、fts_row_id 联接并取回同一文档、页与框',()=>{
  const a=probe(lib,'subaltern');assert.ok(a.hits>0);
  assert.equal(a.row.rowid,a.row.doc);
  assert.equal(a.row.doc,a.row.fts_row_id);
  const b=probe(lib,'subaltern',a.row.unit_id);
  assert.equal(evidence(a.row),evidence(b.row));
  assert.equal(addressProblem(evidence(b.row)),'');
  assert.ok(a.row.resolved_text.includes('subaltern'));
  assert.equal(probe(lib,'subaltern','absent').row,undefined);
});
test('无此词项不复用前一条证据',()=>{
  const r=probe(lib,'zzzznone999');assert.equal(r.hits,0);assert.equal(r.row,undefined);
});
test('按当前标签投影与集合求交，重复及失效成员不计',()=>{
  const d=new DatabaseSync(':memory:');
  d.exec(`create table items(item_id,title,deleted_at,merged_into_item_id);
    insert into items values ('a','甲',null,null),('b','乙',null,null),('c','丙','x',null),('d','丁',null,'a');
    create table item_collections(collection_id,item_id);
    insert into item_collections values('c','a'),('c','b'),('c','d');
    create table item_tag_memberships(item_id,tag,is_active);
    insert into item_tag_memberships values('a','t',1),('a','t',1),('b','t',0),('d','t',1);`);
  const m=(c,t)=>memberships({rows:(q,p)=>d.prepare(q).all(...p)},c,t);
  assert.equal(m('','').length,2);assert.equal(m('c','').length,2);
  assert.deepEqual(m('c','t').map(v=>v.item_id),['a']);
  assert.equal(m('c','无').length,0);
});
