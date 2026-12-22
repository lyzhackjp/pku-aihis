// 候选，未经教师确认。第六周 4.2–5.2，公开数据与教学构造。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {commitRule,seriesKey,lastSeries,treatment,modelAngle,rectangle,point,readingOrder,missing,leaders,teachingPair,savedExcerpt,pairedRows,evaluate} from '../src/assets/runtime/collation-core.mjs';
import {compareLines,cer} from '../../../modules/history-demo/ocr/cer.mjs';
import {mayEvaluate,parseReference,alignImports} from '../../../modules/history-demo/ocr/imports.mjs';
import {EFFECTS} from '../../../modules/history-demo/ocr/effects.mjs';
import {validCrop,nextMapping} from '../src/assets/runtime/routes-core.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const pages=read('../../../docs/week06/page-map.json');
const ref=read('../../../docs/week06/fixed-values.json').checks.find(x=>x.id==='F09').reference;
const pair=teachingPair(ref);
const calc=(a,b,v={})=>evaluate(pairedRows(a,b),null,v,compareLines,cer);
const coords=[585,225,50,825];
test('D16–20 五页顺序与课时',()=>{const group=pages.slice(15,20);assert.deepEqual(group.map(x=>x.id),['D16','D17','D18','D19','D20']);assert.equal(group.reduce((a,x)=>a+x.minutes,0),40);});
test('D16 十二种处理名称与实现一一对应',()=>assert.deepEqual(pages[15].ui_round2.effects.map(a=>a[0]),EFFECTS));
test('D16 大津阈值不接受手动强度',()=>assert.equal(treatment({effect:'otsu',effectAmount:0.7}).amount,0));
test('D16 手动阈值为零有效',()=>assert.equal(treatment({effect:'threshold',effectAmount:0}).amount,0));
test('D16 分屏不影响处理结果，强度会改变比较组',()=>{
 const k=v=>seriesKey('D16','A',coords,v);assert.equal(k({split:.4}),k({split:.7}));assert.notEqual(k({}),k({effectAmount:.3}));
});
test('D16 标记不能落在图像外',()=>assert.deepEqual(point(-1,5,8,5),[0,4]));
test('D17 反向拖框覆盖两端像素',()=>assert.deepEqual(rectangle([9,5],[4,3]),[4,3,6,3]));
test('D17 手动方向须分引擎',()=>{assert.equal(modelAngle('ndlocr-lite'),90);assert.equal(modelAngle('pp-ocrv6'),-90);});
const regs=['甲','乙','左','右'].map((id,i)=>({class:i<2?'正文':'小注',id,bbox:[i*10,0,2,5],after:i<2?null:'甲'}));
for(const [mode,text] of [['body','甲乙'],['inline','甲右左乙'],['separate','甲乙右左']])test('D17 '+mode+' 依正文位置和注序核读',()=>{
  assert.equal(readingOrder(regs,mode).map(x=>x.id).join(''),text);assert.equal(regs[2].id,'左');
});
test('D17 只有小注也不吞字',()=>assert.equal(readingOrder(regs.slice(2),'inline').length,2));
test('D18 Folger 不用假想高清图',()=>{assert.equal(read('../src/assets/materials/sources.json').find(x=>x.id==='folger_la2').file,undefined);});
test('D18 字表按码点去重',()=>assert.deepEqual(missing('𠮷吉吉\n𠮷','吉'),['𠮷']));
test('D18 只比较已勾项，第二名并列须提示',()=>assert.deepEqual(leaders({severity:[2,3,2,3],interference:[true,false,true,true]}),{top:[{i:3,n:3},{i:0,n:2}],tie:true}));
test('D18 不同图、框、引擎或任务不串用',()=>{
  const keys=[['D18','a',coords,{}],['D18','b',coords,{}],['D18','a',[0,0,1,2],{}],['D17','a',coords,{}],['D17','a',coords,{directionEngine:'ndlocr-lite'}]];
  assert.equal(new Set(keys.map(x=>seriesKey(...x))).size,5);
});
const run=(batch,step,seriesKey='a')=>({engine:{params:{batch,step,seriesKey}}});
test('D18 保留历史，取最近同条件两项',()=>{
 const a=[run(1,0),run(1,1),run(2,0),run(2,1),run(3,0,'b')];
 assert.deepEqual(lastSeries(a,'a',2),a.slice(2,4));assert.equal(a.length,5);
});
test('D18 不完整组不得混用前组',()=>assert.deepEqual(lastSeries([run(1,0),run(1,1),run(2,0)],'a',2),[]));
test('D18 越界行框拒收',()=>assert.throws(()=>validCrop('[0,0,10,8]',{width:9,height:8})));
const examples=read('../src/assets/materials/transcription-examples.json');
test('D19 有两种转录的四组与没有参照的敦煌分开',()=>{assert.equal(examples.filter(x=>x.versions.every(y=>!!y.text)).length,4);assert.ok(examples[4].versions.every(y=>!y.text));});
test('D19 英文缩写只变两处标记',()=>{const [a,b]=examples[0].versions;assert.equal(cer(a.text,b.text).D,2);});
test('D20 构造输入与逐字映射只改变两处',()=>{
 const a=calc(ref,pair.hypothesis).page,b=calc(ref,pair.hypothesis,{fold:true}).page;
 assert.equal(a.cer,3/115);assert.equal(b.cer,1/115);assert.equal(a.D+a.I+b.D+b.I,0);
 assert.deepEqual(b.path.filter(x=>x.op!=='C').map(x=>x.reference+x.hypothesis),['盡姦']);
});
test('D20 旧 XML 缺行不能补串',()=>{
 const r={image:{source:{material_id:'shide'}},engine:{name:'ndlocr-lite'},raw:'<OCRDATASET/>',regions:[3,4,5].map((order,i)=>({order,text:[ref.slice(0,42),ref.slice(42,79),ref.slice(79)+'尾'][i]}))};
 assert.equal(savedExcerpt(r),ref);r.regions.pop();assert.equal(savedExcerpt(r),undefined);
});
test('D20 不能因为同题就称旧 XML',()=>assert.equal(savedExcerpt({image:{source:{material_id:'shide_public'}}}),undefined));
test('D20 倒序改变整页，不改变同号行',()=>{const a=calc('甲\n乙','甲\n乙',{reverse:true});assert.equal(a.page.cer,1);assert.equal(a.weighted,0);});
test('D20 交换配对仍按原页算整页',()=>{
 const h={lines:[{id:'x',text:'乙'},{id:'y',text:'甲'}]},r=parseReference('甲\n乙','r.txt');
 const rows=alignImports(h,r,nextMapping(alignImports(h,r),0,'ref-1'));
 const x=evaluate(rows,r.lines,{},compareLines,cer);assert.equal(x.page.cer,1);assert.equal(x.weighted,0);
});
test('D20 分母变换可使超过百分之百的结果回落',()=>{assert.equal(calc('甲','甲乙丙').page.cer,2);assert.equal(calc('甲','甲乙丙',{denominator:'S+D+I+C'}).page.cer,2/3);});
test('D20 缺行不能消失',()=>{const a=calc('甲\n乙','甲');assert.equal(a.weighted,.5);assert.equal(a.rows[1].D,1);});
test('D20 参照空行保留增字，分母为零不算平均',()=>{const a=calc('甲','甲\n乙');assert.equal(a.weighted,1);assert.equal(a.mean,0);assert.equal(a.rows[1].cer,null);});
test('D20 非法映射保留原字',()=>assert.throws(()=>calc('甲','乙',{fold:true,customMap:'{"甲乙":"乙"}'})));
test('D20 未核机器稿不能靠填写出处通过',()=>assert.equal(mayEvaluate(parseReference('甲','a.txt',{citation:'一',conventions:'原样',tier:'machine-unchecked',verified:true})),false));
test('D20 允许来源明确、规范完整的公开转录',()=>assert.ok(mayEvaluate(parseReference('乙','a.txt',{citation:'二',conventions:'原样',tier:'published'}))));
test('D20 仅做 NFC 不折叠德徳',()=>{assert.equal(calc('e\u0301德','é徳').page.S,1);});

import {emptyClassroom,repairClassroom} from '../../../modules/history-demo/ocr/classroom.mjs';
test('D19 改写第二条后重新读入课堂记录，保留其余两条',async()=>{
 const s=emptyClassroom(),before=s.through.draft.conventions.slice();
 let stored;
 await commitRule(s.through.draft,1,'缩写照录',async()=>{stored=structuredClone(s)},()=>repairClassroom(stored));
 const after=await repairClassroom(stored);
 assert.deepEqual(after.through.draft.conventions,[before[0],'缩写照录',before[2]]);
});
test('D19 读回旧值不能宣称保存成功',async()=>{
 const s=emptyClassroom(),old=structuredClone(s);
 await assert.rejects(commitRule(s.through.draft,0,'保留原行',async()=>{},async()=>old),/未读回/);
 assert.deepEqual(s,old);
});
test('D19 空白不替换已存的规范',async()=>{
 const s=emptyClassroom();
 await assert.rejects(commitRule(s.through.draft,1,'  '),/请先写下/);
 assert.deepEqual(s,emptyClassroom());
});
