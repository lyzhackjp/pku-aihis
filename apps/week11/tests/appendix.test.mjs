// 第十一周 D20–D22，候选，未经教师确认。只读公开件。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const load=k=>readFileSync(new URL('../prototype/'+k+'.js',import.meta.url),'utf8');
const env={document:{addEventListener(){}},window:{addEventListener(){}},HTMLElement:class{}};
for(const f of ['data','w11-public','w11-static','w11-static2','w11-examples'])runInNewContext(load('data/'+f),env);
runInNewContext(load('deck-core'),env);
const L=createRequire(import.meta.url)('../prototype/w11-lib.js');
const {W11_STATIC2:v,W11_PUBLIC:p,Deck:{DATA,parseConceptMd},W11_EXAMPLES:e}=env.window;
const plain=x=>JSON.parse(JSON.stringify(x));
test('原表与 Markdown 七个词条逐字段相同，前周索引齐',()=>{
  const md=readFileSync(new URL('../../../docs/week11/concepts.md',import.meta.url),'utf8');
  const doc=plain(parseConceptMd(md));
  assert.deepEqual(doc,plain(DATA.glossary));
  assert.equal(doc.previous.length,6);
  assert.deepEqual(doc.categories.flatMap(c=>c.terms.map(t=>t.first_slide)),['D02','D05','D07','D07','D10','D11','D15']);
});
test('八种材料，收录形式与教师用分开',()=>{
  assert.equal(v.materials.length,8);
  assert.deepEqual(plain(v.materials.filter(x=>x[4]).map(x=>x[0])),['M-1','M-5']);
  assert.match(v.materials[7][3],/不发学生/);
  assert.equal(v.datasets.length,7);
  assert.equal(v.tools.length,11);
});
for(const [file,name,,,url] of v.tools)test('二维码与外链 '+name,()=>{
  assert.match(readFileSync(new URL('../prototype/assets/qr/'+file,import.meta.url),'utf8'),/<svg/);
  assert.equal(new URL(url).protocol,'https:');
});
const restore=page_state=>L.importThrough(JSON.stringify({...L.emptyThrough(),page_state}));
const ids=p.iterater.items.map(x=>x.rev_id).concat(e['edits.fig10'].edits.map(x=>x.edit_id));
test('两组标注互不覆盖，图 10 以理由区分原列',()=>{
  assert.equal(new Set(ids).size,14);
  assert.deepEqual(plain(e['edits.fig10'].edits.map(x=>x.intention===x.intention_shown)),[true,false,false,true]);
  assert.ok(restore({D20:{set:'fig10',mine:Object.fromEntries(ids.map(x=>[x,'other']))},D22:{group:'',open:{'C-12':true}}}).ok);
});
for(const x of p.iterater.items)test('逐字回读 '+x.rev_id,()=>{
  const diff=L.sampleDiff(x.before,x.after);
  assert.equal(diff.map(d=>d.a).join(''),x.before);
  assert.equal(diff.map(d=>d.b).join(''),x.after);
  assert.equal(x.line,Number(x.rev_id.slice(3)));
  assert.ok(restore({D20:{mine:{[x.rev_id]:x.gold_intention}}}).ok);
});
test('只把已标项目计入分母',()=>{
  const a=[{mine:'style',gold:'style'},{mine:'other',gold:'style'},{mine:null,gold:'clarity'}];
  assert.deepEqual(L.labelAgreement(a),{n:2,agree:1,rate:0.5});
  assert.equal(L.labelAgreement(a.slice(2)).rate,null);
});
for(const [n,x] of [{D20:null},{D20:{mine:[]}},{D20:{mine:{'IT-200':'error'}}},{D20:{mine:{'1':[]}}},{D20:{filter:'yes'}},{D20:{set:'bad'}},{D20:{it:10}},{D22:{group:'bad'}},{D22:{which:23}},{D22:{passage:-1}},{D22:{open:{x:1}}}].entries())test('拒收损坏的页内状态 '+n,()=>assert.equal(restore(x).ok,false));
test('四组与四张静态卡',()=>{
  assert.equal(new Set(p.cases.map(c=>c.group)).size,4);
  assert.deepEqual(plain(p.cases.filter(c=>!v.caseJump[c.id]).map(c=>c.id)),['C-11','C-18','C-21','C-23']);
  assert.equal(v.caseJump['C-10'],'D08');
  assert.equal(v.caseJump['C-17'],'D11');
});
for(const [i,c] of p.cases.entries())test('卡片定位与十栏 '+c.id,()=>{
  assert.equal(c.id,DATA.pages[22].cases[i]);
  assert.ok(!v.caseJump[c.id]||DATA.pages.some(x=>x.id===v.caseJump[c.id]));
  for(const k of ['title','lecture','group','question','material','methods','steps','findings','limits','task','demo','access','source']) assert.ok(c[k].trim(),k);
});
