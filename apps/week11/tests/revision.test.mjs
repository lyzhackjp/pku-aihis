// 第十一周 D10–D14 · 候选，未经教师确认。只读已公开的构造材料与课前样稿。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const require=createRequire(import.meta.url),L=require('../prototype/w11-lib.js'),X=require('../prototype/revision-tools.js');
const window={};
for(const f of ['examples','public','static2'])runInNewContext(readFileSync(new URL('../prototype/data/w11-'+f+'.js',import.meta.url),'utf8'),{window});
const P=window.W11_PUBLIC,fig=structuredClone(window.W11_EXAMPLES['edits.fig10'].edits);
const buf=name=>Buffer.from(P.docx[name+'.docx'],'base64');
const load=async(name,key,custom=false)=>X.parse(buf(name),key,name,custom);
const a=await load('demo3a_manual','a'),b=await load('demo3b_reviser','b'),word=await load('jia_revisions','word');
const pack=(page_state,more={})=>L.importThrough(JSON.stringify({format:'w11-through/v1',page_state,...more}));
test('图 10 直接采纳与意思改变的分母',()=>{
  const s=X.stats(fig);assert.equal(s.adoption,1/3);assert.equal(s.meaningShare,3/4);
  const copy=structuredClone(fig);copy[1].decision='accept';assert.equal(X.stats(copy).adoption,2/3);
  copy[1].decision='modify';assert.equal(X.stats(copy).adoption,1/3);
  copy[1].intention='clarity';assert.equal(X.stats(copy).meaningShare,.5);
});
test('加权改前改后取较长一边',()=>{
  const s=X.stats(fig,'chars');assert.deepEqual([s.adopted,s.model,s.changed,s.units],[17,47,46,63]);
  assert.equal(s.adoption,17/47);assert.equal(s.meaningShare,46/63);
});
test('重复修订不重复给全段计权；保留空串和补充平面字',()=>{
  assert.equal(X.weight({before:'甲乙丙',removed:'',added:'𠮷'}),1);
  assert.equal(X.weight(word.rows[3]),3);assert.equal(X.stats([]).adoption,null);
});
test('保留正文、另列说明',()=>{
  assert.equal(X.body('〔润色稿〕甲\r\n〔修改说明〕乙'),'甲');
  assert.equal(X.body('润色后的文字如下：\n甲\n**主要改动说明：**乙'),'甲');
  assert.equal(X.body('〔原刊第1页〕乙'),'乙');
});
for(const [x,y] of [['甲乙','甲'],['原文','原文添一字'],['𠮷字','𠮷文'],['古今古','古文古'],['同','同']]){
  test('差异回指 '+x+' / '+y,()=>{
    const ops=X.differences(x,y);assert.equal(!!ops.length,x!==y);
    for(const o of ops){assert.equal(x.slice(o.left,o.left+o.a.length),o.a);assert.equal(y.slice(o.right,o.right+o.b.length),o.b);}
  });
}
for(const [a,b] of [['','2'],[3,2],[1.5,2],[-1,2],[0,0]]){
  test('拒绝无效篇数 '+a+' / '+b,()=>assert.equal(X.excess({y3:{a,b},y2:{a:0,b:1},y:{a:1,b:1}}),null));
}
test('超额词增长和持平两种估计',()=>{
  const y3={a:'30',b:'100000'},y2={a:'40',b:'100000'},y={a:1100,b:100000};
  assert.equal(X.excess({y3,y2,y}).r.toFixed(2),'18.05');
  assert.equal(X.excess({y3:y2,y2:y3,y}).maxActive,false);
});
test('19 条课程样板和两个构造例，课前 S3 编号固定',()=>{
  assert.equal(P.ledger.entries.length,19);assert.equal(window.W11_EXAMPLES['ledger.jia2'].entries.filter(r=>r.status!=='候选').length,2);
  assert.equal(P.ledger.s3.join(','),'L-019,L-007,L-005');
});
test('个人账本状态不能推广',()=>{
  const r={preference:'仅本课',before:'甲',after:'乙'};
  for(const status of ['候选','原段认可','归纳认可','直接要求']){
    const t=L.ledgerSnippet([{...r,status}]);assert.equal(t.includes('甲'),status!=='候选');assert.equal(t.includes('仅本课'),L.ledgerSelectable({status}));
  }
});
test('D13 区分正文、批注与脚注修订',()=>{
  assert.equal(word.comments,1);assert.equal(word.rows.length,4);assert.match(word.rows[0].comment,/流畅/);
  assert.equal(word.rows[3].location,'脚注 ID 3');assert.equal(word.rows[3].removed,'201');
});
test('不以修订者名断定提议者',()=>{
  assert.equal(a.rows[0].author,'作者');assert.equal(a.rows[0].proposer.kind,'model');
  assert.equal(a.rows[0].proposer.run_id,P.demo3a.plan.source_run);assert.equal(b.rows[0].proposer.name,'Claude');
});
for(const [k,d] of [['a',a],['b',b]]){
  test('核八条修订计划 '+k,()=>{
    assert.equal(d.rows.length,8);
    for(const r of d.rows)assert(P['demo3'+k].plan.replacements.some(x=>x.old===r.removed&&x.new===r.added));
  });
  test('逐段预览，拒绝全还原，接受全改用 '+k,()=>{
    for(const decision of ['accept','reject']){
      const doc=structuredClone(d);for(const r of doc.rows)r.decision=decision;
      for(const r of doc.rows)assert.equal(X.preview(doc,r).map(x=>x.text).join(''),r[decision==='accept'?'after':'before']);
    }
  });
}
test('建议 14 同处两稿异文',()=>{
  assert.equal(a.rows[6].removed,b.rows[6].removed);
  assert.match(a.rows[6].added,/大大加剧/);assert.equal(a.rows[6].added.replace('大大',''),b.rows[6].added);
});
test('同名自选稿不标课前提议者',async()=>{
  const d=await load('demo3a_manual','a',true);assert.equal(d.rows[0].proposer.kind,'other');
});
test('坏 Word、无修订稿不充有效输入',async()=>{
  await assert.rejects(load('jia_draft','word'));await assert.rejects(X.parse(Buffer.from('bad'),'word','bad'));
});
test('先接受后改意图或删理由都须撤回',()=>{
  for(const reason of ['','  ','　','\n'])assert.equal(X.guard({reason,decision:'accept',intention:'meaning-changed'}).decision,null);
  assert.equal(X.guard({reason:'有据',decision:'accept',intention:'meaning-changed'}).decision,'accept');
});
test('D13 与两侧同号不覆盖，重送不累积',()=>{
  const one=X.merge([],word.rows,'D13'),two=X.merge(one,[a.rows[0],b.rows[0]],'D14');
  assert.equal(new Set(two.map(r=>r.edit_id)).size,6);assert.equal(X.merge(two,[],'D14').length,4);
  assert.equal(X.merge(two,word.rows,'D13').length,6);
});
test('CSV 换行、引号、公式起始',()=>{
  const text=X.csv([{...word.rows[0],reason:'=1,"甲"\n乙'}]);
  assert(text.includes("'=1,"+'""甲""\n乙'));assert(text.startsWith('\uFEFF'));
});
test('整包回读，重算段落预览',()=>{
  const result=pack({D13:{docs:{word}},D14:{docs:{a,b}},D11:{rules:window.W11_STATIC2.styleRules}});
  assert(result.ok,result.error);assert.deepEqual(X.preview(result.record.page_state.D14.docs.a,a.rows[0]),X.preview(a,a.rows[0]));
});
for(const [i,bad] of [{D10:{example:[null]}},{D11:{rules:[{}]}},{D11:{ex:[]}},{D12:{form:[]}},{D13:{docs:{word:{}}}},{D14:{side:'z'}},{D14:{docs:{a:{...a,view:[{}]}}}},{D14:{docs:{b:{...b,rows:[{...b.rows[0],intention:'meaning-changed',decision:'accept'}]}}}}].entries()){
  test('无效备份 '+i,()=>assert.equal(pack(bad).ok,false));
}
for(const doc of [a,b]){
  test('同一段的最后一处能按编号定位 '+doc.name,()=>{
    const r=doc.rows[2],view=X.focusPreview(doc,r);
    assert(view.focus>90);
    assert.equal(view.parts.filter(x=>x.hit).map(x=>x.char).join(''),r.removed+r.added);
    for(const decision of ['accept','reject']){
      const copy=structuredClone(doc);copy.rows[2].decision=decision;
      const v=X.focusPreview(copy,r);assert.equal(v.parts.filter(x=>x.hit).map(x=>x.char).join(''),decision==='accept'?r.added:r.removed);
    }
  });
}
test('全删接受后仍标出原位置',async()=>{
  const d=await load('jia_revisions','a',true);d.rows[1].decision='accept';
  assert.equal(X.focusPreview(d,d.rows[1]).parts.filter(x=>x.hit).map(x=>x.char).join(''),'∅');
});
