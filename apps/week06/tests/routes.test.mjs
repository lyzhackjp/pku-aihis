// 候选，未经教师确认。只用课程公开页影记录和小型教学构造。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {candidates,canCompare,boxSelection,matchPeer,choosePeer,matchByBox,nextMapping,coversReference,lineDifferences,validCrop,geometryKey,follows,severity} from '../src/assets/runtime/routes-core.mjs';
import {regionBBox,iou} from '../../../modules/history-demo/ocr/record.mjs';
import {alignImports} from '../../../modules/history-demo/ocr/imports.mjs';
import {cer} from '../../../modules/history-demo/ocr/cer.mjs';
import {transformImage} from '../../../modules/history-demo/ocr/transform.mjs';
const data=file=>readFileSync(new URL('../src/assets/materials/'+file,import.meta.url));
const saved=key=>JSON.parse(gunzipSync(data('shide-1926-'+key+'default-record.json.gz')));
const pp=saved(''),dots=saved('dots-'),rules=JSON.parse(data('tool-rules.json'));
const match=(x,regions)=>matchByBox(x,regions,regionBBox,iou);
const pages=JSON.parse(readFileSync(new URL('../../../docs/week06/page-map.json',import.meta.url)));
test('D10 four paths with sources',()=>{assert.equal(pages[10].ui_round2.stages.length,4);assert.ok(pages[10].ui_round2.stages.every(s=>s.diagram.length>=3&&s.source&&s.url));});
test('D11 PP two title boxes share one dots heading',()=>{
  for(const id of ['line-10','line-11']){
    const a=match(pp.regions.find(x=>x.id===id),dots.regions);
    assert.equal(a.y.text,'史德');assert.ok(a.score>0&&a.score<1);
  }
});
test('D11 carry the same matched body region when changing the starting record',()=>{
  const {x}=boxSelection(pp,'line-9',regionBBox);
  const z=matchPeer(pp,x,dots,regionBBox,iou);
  assert.equal(z.y.id,'region-1');
  assert.equal(boxSelection(dots,z.y.id,regionBBox).x,z.y);
  assert.equal(matchPeer(dots,z.y,dots,regionBBox,iou).score,1);
});
test('D11 skip dots excludes it even when selected, leaving no phantom anchor',()=>{
  assert.deepEqual([pp,dots].filter(r=>canCompare(r,true)),[pp]);
  assert.deepEqual([dots].filter(r=>canCompare(r,true)),[]);
  assert.equal(canCompare(dots,false),true);
  assert.equal(boxSelection(null,null,regionBBox).x,undefined);
});
test('D11 touching edges do not overlap',()=>assert.equal(match({bbox:[0,0,2,3]},[{bbox:[2,0,2,3]}]),null));
test('D11 missing coordinates stay missing',()=>assert.equal(match({text:'甲'},dots.regions),null));
test('D11 compare largest intersection over union',()=>assert.equal(match({bbox:[0,0,5,5]},[{bbox:[0,0,20,20]},{bbox:[1,1,4,4]}]).score,.64));
test('D11 compare one image only',()=>assert.equal(choosePeer([dots],{image:{sha256:'x'}},'dots.ocr'),undefined));
test('D11 exclude experiments and detection only',()=>{
  const altered=params=>({...dots,engine:{...dots.engine,params}});
  assert.equal(choosePeer([dots,altered({experiment:true}),altered({detectOnly:true})],pp,'dots.ocr'),dots);
});
test('D12 alias and combined minutes',()=>{assert.deepEqual(pages[12].aliases,['D13']);assert.equal(pages[12].minutes,14);});
const sample=xs=>({lines:xs.map((text,i)=>({id:String(i),text}))});
const a=sample(['史徳','書']),b=sample(['書','史德']);
const aligned=alignImports(a,b,nextMapping(alignImports(a,b,{}),0,'1'));
test('D12 swap preserves both rows',()=>assert.deepEqual(aligned.map(x=>x.reference),['史德','書']));
test('D12 align per line, unique edit ids',()=>{
 const delta=(r,h)=>cer(r,h).path.map((x,index)=>({...x,index})).filter(x=>x.op!=='C');
 assert.deepEqual(lineDifferences(aligned,delta).map(x=>[x.key,x.reference,x.hypothesis]),[['0/1','德','徳']]);
 const two=lineDifferences(alignImports(sample(['乙','乙']),sample(['甲','甲'])),delta);
 assert.deepEqual(two.map(x=>x.key),['0/0','1/0']);
});
test('D12 preserve every missing character when a whole line has no reading',()=>{
  const h=sample(['史德']),r=sample(['史德','才學']),raw=alignImports(h,r,{});
  const paired=alignImports(h,r,nextMapping(raw,1,''));
  assert.deepEqual(paired,raw);
  assert.equal(paired.map(x=>x.reference).join('\n'),'史德\n才學');
  const delta=(r,h)=>cer(r,h).path.map((x,index)=>({...x,index})).filter(x=>x.op!=='C');
  assert.deepEqual(lineDifferences(paired,delta).map(x=>[x.line,x.op,x.reference]),[[1,'D','才'],[1,'D','學']]);
});
test('D12 reject an incomplete or duplicate reference mapping',()=>{
  assert.equal(coversReference(alignImports(a,b,{1:''}),b.lines),false);
  assert.equal(coversReference(alignImports(a,b,{1:'0'}),b.lines),false);
  assert.equal(coversReference(aligned,b.lines),true);
});
test('D12 swaps preserve coverage for unequal lengths, blank and unknown choices',()=>{
  for(let m=1;m<=4;m++)for(let n=1;n<=4;n++){
    const h=sample(Array(m).fill('讀')),r=sample(Array(n).fill('參'));
    let rows=alignImports(h,r,{});
    for(let i=0;i<rows.length;i++)for(const id of ['',...r.lines.map(x=>x.id),'unknown']){
      rows=alignImports(h,r,nextMapping(rows,i,id));
      assert.ok(coversReference(rows,r.lines));
      assert.deepEqual(rows.filter(x=>x.hypothesis_id!=null).map(x=>x.hypothesis_id),h.lines.map(x=>x.id));
    }
  }
});
test('D12 blank maps to full page',()=>assert.equal(validCrop('   ',pp.image),null));
test('D12 accept exact boundary',()=>assert.deepEqual(validCrop('[0,0,893,1263]',pp.image),[0,0,893,1263]));
for(const v of ['[1]','[0,0,893,1264]','[-1,0,1,1]','[1.2,0,1,1]','[1,1,0,0]','bad'])test('D12 reject crop '+v,()=>assert.throws(()=>validCrop(v,pp.image)));
const ids=v=>candidates(rules,v).map(t=>t.id);
test('D14 prohibit upload',()=>assert.deepEqual(ids({private:true,hand:true}),['R6']));
test('D14 offline excludes both web paths',()=>assert.deepEqual(ids({offline:true,hand:true,script:'latin'}),['R4']));
test('D14 require coords',()=>assert.deepEqual(ids({coords:true}),['R3']));
test('D14 no match stays empty',()=>assert.deepEqual(ids({script:'other',offline:true}),[]));
test('D14 complex layout adds comparison',()=>assert.deepEqual(ids({complex:true,coords:true,script:'ja'}),['R1','R3','R8']));
test('D14 preserve absent and late entries',()=>{
 const t=JSON.parse(data('cmmhwr-results.json'));assert.ok(t.rows.some(r=>r.late));assert.ok(t.rows.some(r=>r.cer.includes(null)));
 assert.deepEqual(t.rows.find(r=>r.medusa).cer,[8.03,5.01,10.79]);
});
test('D15 severity persists in through draft',()=>{
 const d={interference:[],severity:[]};severity(d,5,3);assert.equal(d.severity[5],3);assert.ok(d.interference[5]);
 severity(d,5,0);assert.equal(d.interference[5],false);assert.throws(()=>severity(d,1,4));
});
const image={sha256:'x'},record={engine:{name:'pp-ocrv6',params:{detectOnly:true}},image:{transform:{rotation_degrees:6,perspective:0,parent_sha256:'x'}}};
test('D15 parent and both parameters required',()=>{
 assert.ok(follows(record,image,6,0));assert.ok(!follows(record,{sha256:'y'},6,0));assert.ok(!follows(record,image,0,0));assert.ok(!follows(record,image,6,.2));
});
test('D15 string and numeric slider values agree',()=>assert.equal(geometryKey(image,'6','.10'),geometryKey(image,6,.1)));
test('D15 derived pixels leave input intact',()=>{
 const a={width:6,height:8,data:new Uint8ClampedArray(192)},b=transformImage(a,{rotation:6,perspective:.1});
 assert.notDeepEqual(a.data,b.data);assert.equal(a.data.reduce((x,y)=>x+y),0);assert.equal(b.transform.rotation_degrees,6);
});
