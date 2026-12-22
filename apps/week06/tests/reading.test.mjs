// 候选，未经教师确认。只读公开课前记录。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {move,cutLine,orderData,recoverOrder,commonLines,tokens,lessonPath,symbols,observation,paired,oldXML,selection,misses,mean} from '../src/assets/runtime/reading-core.mjs';
import {xycut} from '../../../modules/history-demo/ocr/xycut.mjs';
import {collapseCTC} from '../../../modules/history-demo/ocr/ctc.mjs';
import {ctcPlayback} from '../../../modules/history-demo/ocr/ctc-playback.mjs';
import {confidenceRows,halfCount} from '../../../modules/history-demo/ocr/confidence-view.mjs';
import {regionBBox} from '../../../modules/history-demo/ocr/record.mjs';
const file=p=>readFileSync(new URL(p,import.meta.url));
const load=k=>JSON.parse(gunzipSync(file('../src/assets/materials/'+k+'.json.gz')));
const n=load('shide-1926-ndl-default-record'),p=load('shide-1926-default-record');
const groups=load('d08-round4-controlled'),pages=JSON.parse(file('../../../docs/week06/page-map.json'));
const table=JSON.parse(file('../../../docs/week06/fixed-values.json')).checks.find(x=>x.id==='F18').probabilities;
const regs=n.regions.filter(x=>x.kind!=='TEXTBLOCK'),v=xycut(regs),h=xycut(regs,'horizontal-tb');
test('D05 whole page and reading directions',()=>{
 assert.deepEqual([regs.length,v.cuts.length,v.order[0],h.order.at(-1)],[26,10,'line-0','line-0']);
 assert.equal(xycut(regs.filter(x=>typeof x.text==='string')).order.length,12);
});
test('D05 cut segments stay inside their own group',()=>{
 const box=id=>regionBBox(regs.find(x=>x.id===id));
 for(const c of v.cuts.concat(h.cuts)){
   const line=cutLine(c,box),j=1-c.axis;
   assert.equal(line[c.axis],c.position);
   assert.equal(line[j],Math.min(...c.ids.map(k=>box(k)[j])));
   assert.equal(line[j+2],Math.max(...c.ids.map(k=>box(k)[j]+box(k)[j+2])));
 }
});
const a=v.order,b=move(a,a[0],5),dir='vertical-rtl',saved=await orderData(n,dir,a,b);
test('D06 move across groups without mutating auto',()=>{assert.equal(b[5],a[0]);assert.deepEqual(move(b,b[5],0),a);assert.deepEqual(move(a,a[0],-1),a);});
test('D06 export and reload',async()=>assert.deepEqual(await recoverOrder(JSON.parse(JSON.stringify(saved)),n,a,dir),b));
for(const [field,value] of Object.entries({image:p.image&&{sha256:'other'},engine:p.engine,order:[a[0],...a.slice(0,-1)],automatic:h.order,ids:[]})){
 test('D06 reject changed '+field,()=>assert.rejects(recoverOrder({...saved,[field]:value},n,a,dir)));
}
test('D06 reject a moved box even with unchanged image, region IDs and XY order',async()=>{
 const copy=structuredClone(n),box=copy.regions.find(x=>x.id==='line-0').bbox;
 assert.equal(box[1],235);box[1]=245;
 const same=xycut(copy.regions.filter(x=>x.kind!=='TEXTBLOCK'),dir).order;
 assert.deepEqual(same,a);assert.equal(b[5],'line-0');
 await assert.rejects(recoverOrder(saved,copy,same,dir),/不符/);
});
test('D06 reject a changed transcription with identical geometry',async()=>{
 const copy=structuredClone(n);copy.regions.find(x=>x.id==='line-0').text='史德';
 await assert.rejects(recoverOrder(saved,copy,a,dir),/不符/);
});
test('D06 refuse unsigned old format, absent digest and different reading direction',async()=>{
 await assert.rejects(recoverOrder({...saved,schema:'week06-reading/1'},n,a,dir),/旧文件/);
 await assert.rejects(recoverOrder({...saved,record_sha256:null},n,a,dir));
 await assert.rejects(recoverOrder(saved,n,a,'horizontal-tb'));
});
test('D07 blank separates repetitions',()=>{
 for(const [s,out] of [['盡盡','盡'],['盡 - 盡','盡盡'],['－',''],['a － a b －','aab'],['','']])assert.equal(collapseCTC(tokens(s)).text,out);
});
test('D07 best and alternative probability differ but collapse agrees',()=>{
 const x=lessonPath(table,[],collapseCTC),y=lessonPath(table,[0,0,1],collapseCTC);
 assert.deepEqual([x.text,y.text,x.prob.toFixed(3),y.prob.toFixed(3),x.average.toFixed(2)],['盡其理','盡其理','0.049','0.014','0.67']);
 assert.equal(x.sum,y.sum);assert.ok(y.sum>=x.prob+y.prob);assert.equal(lessonPath(table,[1,1],collapseCTC).text,'姦其理');
});
test('D07 every PP line greedy path and score',()=>{
 for(const x of p.regions){
  const {positions,blank_id}=x.recognition_trace,f=ctcPlayback(positions,blank_id).at(-1);
  assert.equal(f.text,x.text);assert.ok(Math.abs(mean(f.kept.map(t=>t.prob))-x.rec_score)<1e-6);
 }
});
test('D08 literal codepoints retained',()=>assert.deepEqual(symbols('德徳','徳德𠮷').map(x=>x.index),[1,0,-1]));
for(const g of pages[8].controlled_experiments)for(const engine of ['ndlocr-lite','pp-ocrv6']){
 test('D08 '+g.id+' / '+engine,()=>{
  const records=groups[g.id].records,pair=paired(g,records,engine),[x,y]=pair.map(observation);
  assert.equal(pair[0].image.sha256,n.image.sha256);
  assert.ok(x);assert.ok(x.probes.德>=0);
  if(g.id==='mask')assert.equal(y,null);
  else {assert.equal(x.text,y.text);assert.notEqual(x.probes.德,y.probes.德);}
 });
}
test('D08 baseline 得 has no single 德 output',()=>assert.equal(observation(groups.body.records[0]),null));
const rows=confidenceRows(p),count=halfCount(rows);
test('D09 compare halves on P141 and suppress old annotations',()=>{
 const det=selection(rows,'det',count),rec=selection(rows,'rec',count);
 assert.equal(count,7);assert.equal(new Set(det).size,7);assert.notDeepEqual(det,rec);
 assert.equal(misses(rows,det,oldXML(p)),null);assert.equal(oldXML(n),false);assert.equal(oldXML(p),false);
});
test('D09 do not fill a missing score with zero',()=>{
 assert.equal(selection(confidenceRows(n,null,true),'rec',6),null);
 assert.equal(mean([]),null);
});
test('D09 order identifiers, not object key order',()=>{
 const fake=Array.from({length:16},(_,order)=>({region:{id:'a'+order,order}}));
 assert.deepEqual(misses(fake,fake.slice(0,8).map(x=>x.region.id),true),[8,10,12,13]);
 assert.deepEqual(misses(fake,fake.slice(8).map(x=>x.region.id),true),[3,6,7]);
});
test('D08 failed experiment retains both dimensions and real numeric outputs',()=>{
 const old=load('d08-round3-attempts').filter(r=>r.engine.name==='ndlocr-lite');
 const measured=old.map(r=>{const png=Buffer.from(r.raw.input_png.split(',')[1],'base64');
  return [png.readUInt32BE(16),png.readUInt32BE(20),r.regions[0].recognition_trace.input.rotated,r.regions[0].text];});
 assert.deepEqual(measured.slice(0,2),[[50,90,true,'0,,,0'],[100,90,true,'1,,,0']]);
 assert.equal(measured.length,3);
});
test('D09 common lines include matches across display groups',()=>{
 const d=selection(rows,'det',count),r=selection(rows,'rec',count);
 assert.deepEqual(commonLines(rows,d,r),[7,12,1,9]);
 assert.deepEqual(commonLines(rows,d,[]),[]);
 assert.equal(commonLines(rows,null,r),null);
});
