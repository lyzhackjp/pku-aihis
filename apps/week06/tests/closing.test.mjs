// 候选，未经教师确认。用组装前的同一套 OCR 模块核对公开样本。
import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {emptyThrough,commitStage,fourLayers} from '../../../modules/history-demo/ocr/through.mjs';
const hook=registerHooks({resolve(s,c,next){
  if(s.startsWith('../modules/ocr/'))return next(new URL('../../../modules/history-demo/ocr/'+s.split('/').at(-1),import.meta.url).href,c);
  return next(s,c);
}});
const {collationMarks,readingCopy,sameReference,shareRecords,lines,matched,exampleFor,proposals,corrections,sampleFor,checkedGlossary,lookup,pack,unpack}=await import('../src/assets/runtime/closing-core.mjs');
hook.deregister();
const bytes=p=>readFileSync(new URL(p,import.meta.url)),json=p=>JSON.parse(bytes(p));
const name='shide-1926-default-record.json.gz';
const rec=JSON.parse(gunzipSync(bytes('../src/assets/materials/'+name)));
rec.default_replay=name;
const im=rec.image,sha=im.sha256,ex=()=>exampleFor(rec,sha);
const demo=()=>{const a=ex();a.edits.forEach((x,i)=>Object.assign(x,{date:new Date().toISOString(),decision:i?'reject':'accept'}));return a;};
const source={tier:'independent',reviewer:'练习组',reviewed_at:'2026-12-23',verified:true,conventions:'不记字间空白',citation:'《文史通義》1926 印 141 书名'};
const ref={image_sha256:sha,lines:[{id:'b',text:'文史通義史德'}],source};
const pairs=[{id:'line-7',ref:'b'}],rules=emptyThrough().draft.conventions;
const pages=json('../../../docs/week06/page-map.json'),g=json('../../../docs/week06/glossary.json');
test('D21–25 五页、两张工具页和课时',()=>{
 assert.deepEqual(pages.slice(-5).map(x=>[x.id,x.minutes]),[['D21',9],['D22',10],['D23',5],['D24',0],['D25',0]]);
 assert.equal(pages.reduce((a,x)=>a+x.minutes,0),160);
});
test('D21 书名与篇名两处改动',()=>assert.deepEqual(ex().edits.map(x=>x.reference+x.hypothesis),['發義','德徳']));
test('D21 不能借同题异版',()=>assert.equal(exampleFor(rec,'other'),undefined));
test('D21 不重复修改同一行',()=>assert.throws(()=>proposals(rec,[...ex().changes,...ex().changes],'手拟')));
test('D21 缺一处裁定就不生成修订稿',()=>assert.throws(()=>corrections(rec,ex())));
test('D21 修订保留原行与原始输出，撤掉改字的分数',()=>{
 const a=corrections(rec,demo()),b=lines(a.record).find(y=>y.id==='line-7');
 assert.equal(b.text,ref.lines[0].text);assert.equal(b.rec_score,null);assert.ok(!b.recognition_trace);
 assert.equal(lines(rec).find(y=>y.id==='line-7').text,'文史通發史德');assert.deepEqual(a.record.raw,rec.raw);
});
test('D21 改过候选不借旧裁定',()=>{const a=demo();a.changes[0].text='甲';assert.throws(()=>corrections(rec,a));});
test('D22 只有同图参照能参加评测',()=>assert.equal(matched(rec,{...ref,image_sha256:'z'}),null));
test('D22 抽一行只计算六字',()=>assert.equal(sampleFor(rec,ref,pairs,rules).cer.cer,1/6));
for(const p of [{tier:'pending'},{tier:'machine-unchecked'},{verified:false},{reviewer:''},{conventions:''},{reviewed_at:''},{citation:''}]){
 test('D22 拒绝缺项 '+JSON.stringify(p),()=>assert.throws(()=>sampleFor(rec,{...ref,source:{...source,...p}},pairs,rules)));
}
test('D22 同一参照不可重复使用',()=>assert.throws(()=>sampleFor(rec,ref,[...pairs,{id:'line-6',ref:'b'}],rules)));
test('D22 参照全空无分母',()=>assert.throws(()=>sampleFor(rec,{...ref,lines:[{id:'b',text:''}]},pairs,rules)));
test('D23 四问回到结语',()=>assert.equal(pages.at(-3).section,'结语'));
test('D24 全七步导出和恢复，调换顺序不改变原读，篡改阶段拒绝',async()=>{
 let s=emptyThrough();
 const r={...rec,regions:rec.regions.filter(x=>x.id==='line-7'),raw:'仅测试校验'},material={image:im,dataUrl:'data:image/png;base64,'+bytes('../src/assets/materials/'+im.name).toString('base64')};
 const c=exampleFor(r,sha);c.edits=demo().edits;
 for(const x of [material,{record:r,order:['line-7']},{record:r},{items:Array(8).fill(false)},sampleFor(r,ref,pairs,rules)])s=await commitStage(s,s.stages.length,x);
 const original_lock=s.stages[2].value.lock;
 s=await commitStage(s,5,{...corrections(r,c),original_lock});s=await commitStage(s,6,{layers:fourLayers(s),original_lock});
 const saved=await pack(shareRecords(s)),a=await unpack(JSON.stringify(saved));assert.equal(a.stages.length,7);
 const md=readingCopy(a);assert.ok(md.length<10000&&!md.includes('base64')&&!md.includes('仅测试校验'));
 for(const key of ['文史通發史德','文史通義史德','采纳','驳回','16.67%','141','161','处理说明'])assert.ok(md.includes(key),key);
 await assert.rejects(commitStage(a,2,{record:r}));
 saved.stages[4].value.cer.N=60;await assert.rejects(unpack(JSON.stringify(saved)));
 delete saved.stages_sha256;saved.stages.length=5;await assert.rejects(unpack(JSON.stringify(saved)));
});
test('D24 恢复拒绝错误版本',async()=>assert.rejects(unpack('{"version":"wrong"}')));
test('D25 首见页全查',()=>assert.equal(lookup(checkedGlossary(g,id=>pages.some(x=>x.id===id))).length,34));
test('D25 OCR 中英文检索',()=>assert.ok(lookup(g,'ground truth').some(x=>x.term==='参照转录')));
test('D25 空结果不扩到其他组',()=>assert.equal(lookup(g,'过度纠正','0').length,0));
test('D25 六组与回查段落',()=>{assert.equal(g.categories.length,6);assert.equal(g.previous.length,4);});
test('D25 讲义图序分别核对',()=>{assert.match(g.intro,/图 17/);assert.match(JSON.stringify(lookup(g,'基线')),/图 4/);assert.match(JSON.stringify(lookup(g,'XY切分')),/图 7/);});
test('D25 错链保留旧表',()=>assert.throws(()=>checkedGlossary(g,()=>false)));
test('D25 空分组拒绝',()=>assert.throws(()=>checkedGlossary({categories:[{label:'x',terms:[]}]},()=>true)));

test('D22 补核对信息保留原行抽样',()=>assert.ok(sameReference(ref,{...ref,source:{...source,verified:false}})));
test('D22 同号行文字变化需重新核对',()=>assert.ok(!sameReference(ref,{...ref,lines:[{id:'b',text:'文史通發史德'}]})));
test('D22 同字异页不可复用校记',()=>assert.ok(!sameReference(ref,{...ref,image_sha256:'other'})));
test('D24 拒绝坏的抽样草稿',async()=>{const s=emptyThrough();s.draft.marks={reference:'{}',pairs:null};await assert.rejects(unpack(JSON.stringify(s)));});
test('D24 阅读稿不把导入的文字当作外部图片',()=>{
 const md=readingCopy({stages:[{index:1,value:{order:['首行\n![x](example.png)']}}]});
 assert.match(md,/\n    !\[x\]/);
});
test('D25 分组与检索同时生效，清空能还原',()=>{
 assert.equal(lookup(g,'','0').length,6);
 assert.equal(lookup(g,'CER','5').length,1);
 assert.equal(lookup(g,'CER','0').length,0);
 assert.equal(lookup(g,'','').length,34);
});
test('D22 后一处先标记，前一处保持未分类，不能移位',()=>{
 const a=collationMarks('文史通發史德','文史通義史徳',[null,{label:'规范差异',meaning:false}]);
 assert.deepEqual(a.map(x=>[x.reference,x.hypothesis,x.label]),[['發','義',undefined],['德','徳','规范差异']]);
 assert.equal(a[1].meaning,false);
});
test('D24 旧稿只分类第二处，直接阅读与 JSON 读回都保留两处',async()=>{
 let s=emptyThrough();
 const material={image:im,dataUrl:'data:image/png;base64,'+bytes('../src/assets/materials/'+im.name).toString('base64')};
 const r={...rec,regions:rec.regions.filter(x=>x.id==='line-7'),raw:'旧备份测试'};
 const ref2={...ref,lines:[{id:'b',text:'文史通義史徳'}]};
 const marks=[];
 marks[1]={...demo().edits[1],label:'规范差异'};
 const fifth=sampleFor(r,ref2,[{...pairs[0],marks}],rules);
 for(const x of [material,{record:r,order:['line-7']},{record:r},{items:Array(8).fill(false)},fifth])s=await commitStage(s,s.stages.length,x);
 const restored=await unpack(JSON.stringify(await pack(s)));
 for(const x of [s,restored]){
   assert.match(readingCopy(x),/發　→　義　未分类[\s\S]*德　→　徳　规范差异/);
   assert.equal(x.stages[4].value.cer.cer,2/6);
 }
 assert.equal(readingCopy(s),readingCopy(restored));
});
