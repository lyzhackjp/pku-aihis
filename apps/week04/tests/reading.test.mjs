// 候选，未经教师确认。公开课堂样例和人工边界值。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {routes,topics,facets,addTopic,addPages,cutText,linksIn,outcomes,draftAddress} from '../src/lib/reading.ts';
import {READING_PROMPTS} from '../src/lib/reading-prompts.ts';
import {groups,terms} from '../src/lib/opening.ts';
import {MARKDOWN_TEMPLATES} from '../src/lib/markdown-templates.ts';
import {addressProblem} from '../src/lib/records.ts';
import {snapshotPages,createReadingRun,appendHumanVersion} from '../src/lib/research-records.ts';
const read=f=>JSON.parse(readFileSync(f,'utf8'));
const data=read('src/assets/data/pages.json'),aux=read('src/assets/data/page-enrichment.json');
const glossary=read('src/assets/data/glossary.json').categories.flatMap(c=>c.terms);
for(let i=15;i<20;i++)test('D'+i+' 讲义、演示、查词和讲者备注对应',()=>{
 const p=data[i];
 assert.deepEqual(p,read('../../docs/week04/page-map.json')[i]);
 assert.equal(p.student_operation,aux[i].task);assert.equal(p.observable_output,aux[i].observe);
 assert.equal(p.lesson_evidence,aux[i].evidence);
 assert.ok(readFileSync('src/index.html','utf8').includes('notes="'+p.notes+'"'));
 assert.ok(groups[i].every(t=>terms[t]&&glossary.some(g=>g.term===t&&data.some(d=>d.id===g.first_slide))));
 assert.ok(routes[i-15].length>=3);
});
test('主题聚合三条、两条、一条，原标签不变',()=>{
 const tags=Object.values(read('src/assets/data/classroom-tags.json'));
 assert.deepEqual(['知识组织','研究方法','蒙古'].map(t=>tags.filter(a=>a.includes(t)).length),[3,2,1]);
});
test('主题增加后，所有旧组合的类号不变，新增六个末级类目',()=>{
 const next=addTopic(topics,' 移民 ');
 for(const a of [0,1])for(const b of [0,1,2])for(const c of [0,1]){
  const old=facets(topics,a,b,c),now=facets(next,a,b,c);
  assert.equal(old.code,now.code);assert.equal(now.total-old.total,6);
 }
 assert.equal(next[2],'移民');assert.equal(topics.length,2);
});
test('空主题、重复和超过练习长度的取值拒绝',()=>{
 for(const x of ['  ',' 教育','文'.repeat(13)])assert.throws(()=>addTopic(topics,x));
});
test('六个任务对应六种产物',()=>{
 assert.deepEqual(READING_PROMPTS.map(p=>p.name),['筛选','抽取','释义','概括','比较','验证']);
 assert.equal(new Set(outcomes.map(x=>x[1])).size,6);
});
const uri='patchouli://texts/doc/page-2.md?rev=version&box=block';
test('模板分段接回后地址、换行、标题、长行和非基本平面字符原样保留',()=>{
 for(const id of ['D17','D19']){
  const s=MARKDOWN_TEMPLATES[id].text.replace('{{uri}}',uri)+'𠮷'.repeat(200)+'\n';
  const rows=cutText(s);
  assert.equal(rows.join(''),s);assert.ok(rows.length>4);
  assert.deepEqual(linksIn(s),[uri]);assert.equal(addressProblem(linksIn(s)[0]),'');
 }
});
test('地址去重，缺修订号须提示',()=>{
 const u='patchouli://texts/test/page-2.md';
 assert.deepEqual(linksIn('['+uri+']('+uri+')\n'+u),[uri,u]);
 assert.match(addressProblem(u),/地址|修订/);
});
const input={itemId:'item',documentId:'doc',pageId:'one',uri,text:'工作文字'};
test('同页同修订只收一次，另一修订拒收，跨文档另页可追加',()=>{
 const old=[input],next={...input,documentId:'two',pageId:'other',uri:uri.replace('doc','two')};
 assert.deepEqual(addPages(old,[input,next]),[input,next]);
 assert.throws(()=>addPages(old,[{...input,uri:uri+'2'}]),/两个修订/);
 assert.deepEqual(old,[input]);
});
test('累计范围超限不截断',()=>{
 const a={...input,text:'文'.repeat(60000)};
 assert.equal(addPages([],[a])[0].text.length,60000);
 assert.throws(()=>addPages([a],[{...input,pageId:'two'}]),/6 万/);
});
test('页序越界、空正文、无修订均不可冻结',()=>{
 const db={rows:()=>[{}],pages:()=>[{page_id:1,page_index:0}],pageTree:()=>({}),ordered:()=>[]};
 for(const [a,b] of [[0,1],[2,1],[1,2],[1.5,1.5]])assert.throws(()=>snapshotPages(db,'doc',a,b),/页段/);
 assert.throws(()=>snapshotPages(db,'doc',1,1),/没有已提交正文/);
 db.pageTree=()=>({revision:{tree_revision_id:'current'}});
 assert.throws(()=>snapshotPages(db,'doc',1,1),/正文为空/);
});
test('零模型候选也可保存先读与人工判断，拒绝空理由',()=>{
 assert.throws(()=>createReadingRun([input],'概括',' '),/独立|先阅读/);
 const r=createReadingRun([input],'概括','只据摘要');
 assert.throws(()=>appendHumanVersion(r,'只据此段','收窄','',[]),/理由/);
 const after=appendHumanVersion(r,'只据此段','收窄','原文只覆盖此样本',[]);
 assert.equal(after.candidates.length,0);assert.equal(after.versions.length,1);assert.equal(r.versions.length,0);
});

test('队列首稿取当前附件，核验笔记优先取冻结快照，缺轮次时回退',()=>{
 const page=()=>uri,run={input:[{...input,uri:'frozen'}]};
 assert.equal(draftAddress('D17',undefined,page),uri);
 assert.equal(draftAddress('D17',run,page),uri);
 assert.equal(draftAddress('D19',run,page),'frozen');
 assert.equal(draftAddress('D19',undefined,page),uri);
});

test('发送范围先列 PDF 序，长题名另行读全，切换不改冻结页',async()=>{
 const {scopeView}=await import('../src/lib/reading.ts');
 const title='研究文献的长标题'.repeat(18);
 const input=Object.freeze([{title,pdfPage:16},{title:'第二篇',pdfPage:7}]);
 const view=scopeView(input,0,0);
 assert.equal(view.labels[0],'PDF 序 16　·　第 1 项 / 共 2 项');
 assert.equal(view.parts.join(''),title);
 assert.ok(view.parts.length>1);
 assert.equal(scopeView(input,1,2).parts[0],'第二篇');
 const shorter=scopeView(input.slice(0,1),1,0);
 assert.equal(shorter.index,0);
 assert.match(shorter.labels[0],/^PDF 序 16/);
 assert.equal(input.length,2);
});
test('样文全题同屏，超长英文题名按词边界续读',async()=>{
 const {scopeView}=await import('../src/lib/reading.ts');
 const title='A Dancing Bear, a Colleague, or a Sharpened Toolbox? The Cautious Adoption of Generative AI Technologies in Digital Humanities Research';
 assert.deepEqual(scopeView([{title,pdfPage:17}],0,0).parts,[title]);
 const long=title+' Supplementary Materials';
 const {parts}=scopeView([{title:long,pdfPage:17}],0,0);
 assert.ok(parts[0].endsWith(' '));
 assert.equal(parts.join(''),long);
});
