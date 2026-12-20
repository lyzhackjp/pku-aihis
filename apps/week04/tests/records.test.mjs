// 候选，未经教师确认。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inspect,sample,tasks,branches,layers,levels,pageAddress,addressProblem,difference,fieldSections} from '../src/lib/records.ts';
import {groups,terms} from '../src/lib/opening.ts';
import {createHash} from 'node:crypto';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const map=read('../../docs/week04/page-map.json');
const pages=read('src/assets/data/pages.json');
const extras=read('src/assets/data/page-enrichment.json');
const html=readFileSync('src/index.html','utf8');
for(let i=5;i<=9;i++)test('D0'+i+' 页表、主屏、讲者及课堂材料对应',()=>{
 const p=map[i],a=extras[i];
 assert.equal(p.id,'D0'+i);
 assert.deepEqual(pages[i],p);
 assert.equal(a.task,p.student_operation);
 assert.equal(a.observe,p.observable_output);
 assert.equal(a.evidence,p.lesson_evidence);
 assert.equal(a.tool,[5,6,8].includes(i));
 const slide=html.split('slide-id="'+p.id+'"')[1].split('</deck-slide>')[0];
 assert.ok(slide.includes('notes="'+p.notes+'"'));
 assert.equal(slide.includes('<patchouli-app>'),a.tool);
 assert.ok(groups[i].length>=2&&groups[i].every(t=>terms[t]));
});
test('字段只影响依赖它的任务',()=>{
 assert.equal(tasks.length,3);
 for(const [i,t] of tasks.entries())for(const k of Object.keys(sample)){
   const trial=inspect(i,{...sample,[k]:''});
   assert.equal(trial!==inspect(i,sample),t.keys.includes(k));
 }
});
test('四种出版先后和无效输入',()=>{
 for(const [d,want] of [['2000','早于'],['2001-08','早于'],['2001','缺月份'],['2001-09','同月'],['2001-10','晚于'],['2002','晚于'],['2001-13','请填'],['0000','请填']])
   assert.ok(inspect(1,{...sample,issued:d}).includes(want));
});
test('页码范围和引文位置分开，倒置、空缺需另核',()=>{
 for(const p of ['15-12','12','0-5',''])assert.match(inspect(2,{...sample,pages:p}),/核对/);
 assert.match(inspect(2,sample),/具体页/);
});
test('四条分支共有一个作品，四层共十三个节点，封面用原四件',()=>{
 assert.equal(branches.length,4);assert.equal(levels.length,4);
 assert.equal(new Set(branches.flatMap((_,i)=>layers(i))).size,13);
 for(const [code] of branches){
   const cover=read('src/assets/covers/manifest.json').find(x=>x.language===code);
   assert.equal(createHash('sha256').update(readFileSync('src/assets/covers/'+code+'.jpg')).digest('hex'),cover.sha256);
 }
});
test('整页和命中地址均须有修订号',()=>{
 const p=pageAddress('doc-a',1,'rev-a');
 assert.equal(addressProblem(p),'');assert.equal(addressProblem(p+'&box=box-a'),'');
 for(const address of [p.replace('page-1','page-0'),p.split('?')[0],p+'&box=',p+'&rev=b',p+'&box=a&box=b','',p+'&hint=1',p.replace('rev-a','')])assert.ok(addressProblem(address));
 assert.equal(pageAddress('doc',1,''),'');
});
test('比较首处变动包括换行、空白、异体字与尾字增补',()=>{
 assert.equal(difference('同行','同行'),null);
 for(const [a,b,x,y] of [['𠀀歷','𠀀历','歷','历'],['甲\n乙','甲 乙','\n',' '],['甲','甲乙','〔末〕','乙']]){
   const diff=difference(a,b);
   assert.deepEqual(diff.map(row=>row[1]),[x,y]);
 }
});
test('长题录分段后逐字复原，单段修订保留相邻段',()=>{
  const source=('前文  𠀀甲\n\n'+ '同文 '.repeat(44)+'\n').repeat(6);
  const rows=fieldSections(source);
  assert.equal(rows.join(''),source);
  assert.deepEqual(fieldSections(''),['']);
  assert.ok(rows.length>6&&rows.every(r=>!/[\ud800-\udbff]$/.test(r)));
  rows[0]='改  𠀀\n\n';
  assert.equal(rows.join(''),source.replace('前文  𠀀甲','改  𠀀'));
});
test('书库的深色操作按钮在悬停和键盘焦点时仍用白字',()=>{
 const css=readFileSync('src/global/records.css','utf8');
 assert.match(css,/button\.op-source:is\(:hover,:focus-visible\)\s*\{\s*color:white;\s*background:#005754;/);
});
