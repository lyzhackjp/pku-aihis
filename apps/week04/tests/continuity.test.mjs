// 候选，未经教师确认。第四讲 D25–29。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseTurtle} from '../src/assets/skos/tools.mjs';
import {groups,terms} from '../src/lib/opening.ts';
import {commitments,duties,checks,splitCode,validRange,maintain,blockUri} from '../src/lib/continuity.ts';
import {previewRows} from '../src/lib/notebook.ts';
import {linksIn,cutText} from '../src/lib/reading.ts';
import {addressProblem} from '../src/lib/records.ts';
import {MARKDOWN_TEMPLATES} from '../src/lib/markdown-templates.ts';
import {isResearchNoteKey} from '../src/lib/browser-notes.ts';
const read=f=>readFileSync(f,'utf8');
const rows=JSON.parse(read('src/assets/data/pages.json'));
const words=JSON.parse(read('src/assets/data/glossary.json')).categories.flatMap(c=>c.terms);
const seed=read('src/assets/skos/history.ttl');
for(let i=25;i<30;i++)test('D'+i+' 页表、讲者备注与词条',()=>{
 const page=rows[i],extra=JSON.parse(read('src/assets/data/page-enrichment.json'))[i];
 assert.deepEqual(page,JSON.parse(read('../../docs/week04/page-map.json'))[i]);
 assert.equal(page.id,'D'+i);
 assert.equal(extra.task,page.student_operation);
 assert.equal(extra.observe,page.observable_output);
 assert.ok(read('src/index.html').includes('notes="'+page.notes+'"'));
 assert.ok(groups[i].length>=2&&groups[i].every(t=>terms[t]&&words.some(g=>g.term===t&&rows.some(r=>r.id===g.first_slide))));
});
test('分段后逐字接回 Turtle，包括空行和跨段内容',()=>{
 for(const value of [seed,'','a\n\n\n\n\n\n','𠮷'.repeat(128)+'\t\r\n'])assert.equal(splitCode(value).join(''),value);
});
test('增一异称不改身份，失效稿不能生成关系图',async()=>{
 const a=await parseTurtle(seed),b=await parseTurtle(seed.replace('"粤匪"@zh','"粤匪"@zh, "测试别名"@zh'));
 assert.equal(a.concepts,b.concepts);
 assert.deepEqual(a.nodes.filter(n=>n.type==='Concept').map(n=>n.id),b.nodes.filter(n=>n.type==='Concept').map(n=>n.id));
 assert.equal(b.labels,a.labels+1);
 await assert.rejects(parseTurtle(seed+'\n['));
});
test('读回首选词与原有范围注，检查上下位和关联',async()=>{
 const a=await parseTurtle(seed),n=a.nodes.find(n=>n.name==='太平天国运动'&&n.type==='Concept');
 assert.ok(n.notes.some(t=>t.property==='scopeNote'&&t.value.includes('语境')));
 for(const category of ['associative','hierarchy'])assert.ok(a.links.some(l=>l.category===category&&[l.source,l.target].includes(n.id)));
});
test('处理范围不能越页、倒置或为小数',()=>{
 for(const pair of [[0,1],[2,1],[1,11],[1.5,3],[1,NaN]])assert.equal(validRange(...pair,10),false);
 assert.equal(validRange(1,10,10),true);
});
test('整页地址只需修订，块地址另带非空块号',()=>{
 const id='12345678-1234-1234-1234-123456789012';
 const uri=blockUri(id,1,id,id);
 assert.ok(!addressProblem(uri));
 assert.ok(!addressProblem(uri.split('&')[0]));
 assert.ok(addressProblem(blockUri(id,1,id,'')));
 assert.ok(addressProblem(blockUri(id,1,'',id)));
 assert.equal(new URL(uri).searchParams.get('rev'),id);
});
test('四个承诺与四种职责各自可辨',()=>{
 assert.deepEqual(commitments.map(r=>r[0]),['不可变','追加式','可指认','如实记录']);
 assert.deepEqual(duties.map(r=>r[0]),['同步','导出','备份','恢复']);
 assert.match(duties[2][3],/独立草稿/);
});
test('每个缺口须有实际入口和具体动作',()=>{
 assert.equal(checks.length,6);
 for(const [i,row] of checks.entries()){
   assert.ok(rows.some(r=>r.id===row[3]));
   assert.equal(maintain(i,' ','核对版本'),'');
   assert.equal(maintain(i,'页码有误',''),'');
   assert.ok(maintain(i,'未核','回读').includes(row[0]));
 }
});
test('维护稿进入完整包，翻到测试地址时按行选中该处',()=>{
 const id='12345678-1234-1234-1234-123456789012';
 const text=MARKDOWN_TEMPLATES.D28.text.replace('{{uri}}',blockUri(id,1,id,id));
 const links=linksIn(text);
 assert.equal(links.length,1);
 assert.ok(previewRows(text,links,cutText).some(p=>p.source===0));
 assert.ok(isResearchNoteKey('week04-markdown-D28'));
});

import {relations,nextRelation} from '../src/lib/continuity.ts';
test('体系归属、顶层入口和上下位读回原语句方向',async()=>{
 const m=await parseTurtle(seed),rows=relations(m,{lexical:false},'zh');
 const triple=(a,p,b)=>rows.some(r=>r.from.name===a&&r.predicate==='skos:'+p&&r.to.name===b);
 assert.ok(triple('中国近代史','topConceptOf','近代中国史主题词表'));
 assert.ok(triple('近代中国史主题词表','hasTopConcept','中国近代史'));
 assert.ok(triple('太平天国运动','inScheme','近代中国史主题词表'));
 assert.ok(triple('晚清史','narrower','太平天国运动'));
 assert.ok(triple('太平天国运动','broader','晚清史'));
 assert.equal(triple('太平天国运动','narrower','晚清史'),false);
});
test('中文与全部语言逐条核对，区分首选名、异称，过滤不混入体系边',async()=>{
 const m=await parseTurtle(seed);
 const get=lang=>relations(m,{lexical:true},lang).filter(r=>r.category==='lexical');
 assert.equal(get('all').length,18);assert.equal(get('zh').length,8);
 assert.ok(get('zh').some(r=>r.to.value==='粤匪'&&r.meaning==='异称'));
 assert.ok(get('all').some(r=>r.to.language==='nl'&&r.meaning==='首选名'));
 assert.ok(get('zh').every(r=>r.to.language==='zh'));
});
test('按选中节点找下一条相邻关系，不沿用无关标签',async()=>{
 const m=await parseTurtle(seed),rows=relations(m,{lexical:true},'all');
 const id=m.nodes.find(n=>n.name==='太平天国运动').id;
 const old=rows.findIndex(r=>r.from.type==='Scheme'&&r.category==='lexical');
 const i=nextRelation(rows,id,old);
 assert.ok(i>=0&&i!==old&&(rows[i].from.id===id||rows[i].to.id===id));
 assert.notEqual(nextRelation(rows,id,i),i);
 assert.equal(nextRelation(rows,'missing',i),-1);
});
