import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {choose,pageKey,example,threshold,marked,chunks,windowed,cases} from '../src/assets/runtime/opening-core.mjs';
import {decodedPositions} from '../../../modules/history-demo/ocr/candidate-focus.mjs';
const data=file=>readFileSync(new URL('../src/assets/materials/'+file,import.meta.url));
const read=x=>JSON.parse(data(x));
const run=key=>{const file='shide-1926-'+key+'default-record.json.gz';return {...JSON.parse(gunzipSync(data(file))),default_replay:file};};
const n=run('ndl-'),p=run(''),sha=n.image.sha256;
test('D00 public title and two literal queries',()=>{
  assert.equal(createHash('sha256').update(data('shide-1926-p141.png')).digest('hex'),sha);
  assert.equal(n.regions[0].text,'史徳');assert.equal(n.regions[0].text.includes('史德'),false);
});
test('D01 isolate record, image and marks',()=>{
  assert.notEqual(pageKey(n),pageKey(p));assert.equal(choose([p,n],sha,pageKey(p),'ndlocr-lite'),p);
  assert.equal(choose([n],'wrong',pageKey(n),'ndlocr-lite'),undefined);
  assert.notEqual(pageKey(p),pageKey({...p,replayed_at:'now'}));
  assert.deepEqual(marked(marked([],'line-1'),'line-1'),[]);
});
test('D01–03 index distinct scopes including replay, detect-only and trial rows',()=>{
  const o={...p,engine:{...p.engine,params:{experiment:true}}};
  assert.equal(choose([o],sha,pageKey(o),'pp-ocrv6'),undefined);
  assert.notEqual(pageKey(p),pageKey({...p,engine:{...p.engine,params:{detectOnly:true}}}));
});
test('D02 five observations and source-specific locations',()=>{
  assert.equal(cases.length,5);assert.equal(cases[4][1],'其他');
  assert.ok(decodedPositions(example(n,0).recognition_trace).some(t=>t.text==='オ'));
  assert.equal(example(n,1).text,'一百四十一');assert.equal(example(p,2).text,'史');
  assert.equal(example({...n,replayed_at:'today'},0),undefined);
});
test('D02 strict threshold, endpoint and unchanged probability field',()=>{
  assert.equal(threshold([0,.3,.5,1],.3).count,2);
  const d=p.raw.probability;assert.equal(d.data.length,d.width*d.height);
  assert.ok(threshold(d.data,.3).count>threshold(d.data,.7).count);
  assert.equal(threshold(d.data,1).count,0);
});
test('D03 classes from real records, no PP classification',()=>{
  assert.equal(read('ndl-categories.json').categories.length,17);assert.equal(n.regions.length,28);
  assert.ok(n.regions.some(x=>x.class==='block_rubi'&&x.text===null));
  assert.ok(p.regions.every(x=>x.class_norm===''));
});
for(const [id,counts] of Object.entries({'p2510-rot':[63,70,87],p2510:[205,200,161],'tamagaki-rot':[49,30,1]})){
  test('D04 '+id+' baseline, polygon and order use one trace',()=>{
    const t=read('kraken-d04/'+id+'/trace-web.json');
    ['0.1','0.17','0.3'].forEach((v,i)=>{
      const lines=t.thresholds[v].lines;assert.equal(lines.length,counts[i]);
      assert.ok(lines.every(x=>x.baseline.length>1&&x.polygon.length>2));
    });
  });
}
test('concepts retain whole fields including non-BMP characters',()=>{
  const s='字𠮷文'.repeat(40);assert.equal(chunks(s,5).join(''),s);
  assert.equal(windowed([1,2,3],3,2).items[0],3);
});
test('page sequence, anchors, time and first links',()=>{
  const load=x=>JSON.parse(readFileSync(new URL('../../../docs/week06/'+x+'.json',import.meta.url)));
  const pages=load('page-map'),dict=load('glossary').categories.flatMap(c=>c.terms);
  assert.equal(pages.length,25);assert.equal(pages.reduce((n,p)=>n+p.minutes,0),160);
  assert.deepEqual(pages.slice(0,5).map(p=>p.minutes),[2,8,8,6,2]);
  for(const p of pages.slice(0,5))for(const term of p.concepts)assert.equal(dict.find(x=>x.term===term).first_slide,p.id);
});

import {openPanel,closePanel,cutPart} from '../src/assets/runtime/opening-core.mjs';
test('D01–03 det-12 stays inside the original 13 by 721 rectangle',()=>{
  const box=[522,221,13,721];
  let y=221;
  for(let i=0;i<8;i++){
    const {crop,count}=cutPart(box,0,i);
    assert.equal(count,8);assert.equal(crop[0],522);assert.equal(crop[2],13);
    assert.equal(crop[1],y);y+=crop[3];
  }
  assert.equal(y,942);
  assert.deepEqual(cutPart([10,12,13,15],2).crop,[10,12,13,15]);
  assert.deepEqual(cutPart([100,20,120,10],12,1).crop,[160,20,60,10]);
});
for(const [name,field] of Object.entries({catalog:'classPage',guide:'guidePart',origin:'sourcePart',raw:'rawPart',resources:'comparePart'})){
  test('D00–04 top dictionary restores '+name+' and its focus chain',()=>{
    const v={};
    openPanel(v,name,{op:name});v[field]=1;
    openPanel(v,'word','top');v.term='基线';v.wordPart=3;
    const saved=JSON.parse(JSON.stringify(v));
    assert.equal(closePanel(saved),'top');assert.equal(saved.panel,name);assert.equal(saved[field],1);
    assert.deepEqual(closePanel(saved),{op:name});assert.equal(saved.panel,undefined);
    assert.deepEqual(closePanel(v,true),{op:name});assert.equal(v.panel,undefined);
  });
}
test('D04 dictionary keeps Kraken together when paging',()=>{
  assert.deepEqual(chunks('图 4 是 Kraken。',9),['图 4 是 ','Kraken。']);
});
test('D04 split the polygon principle at a clause, no orphan ending',()=>{
  const pageMap=JSON.parse(readFileSync(new URL('../../../docs/week06/page-map.json',import.meta.url)));
  const s=pageMap[4].ui_round2.stages[3].principle,parts=chunks(s,114);
  assert.equal(parts.join(''),s);assert.equal(parts.length,2);
  assert.ok(parts[0].endsWith('；'));assert.ok(parts[1].startsWith('calculate_polygonal_environment'));
});
