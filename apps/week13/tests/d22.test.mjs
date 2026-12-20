// 候选，未经教师确认。真实划分与文件编解码，异步分支用小型预测表隔离验证。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const read=n=>fs.readFileSync(new URL('../prototype/'+n,import.meta.url),'utf8');
const w={Deck:{register(n,c){w[n]=c}}};
const ctx=vm.createContext({window:w,atob,btoa,Blob,performance});
const load=n=>vm.runInContext(read(n),ctx);
w.W13={Lab:class{},loadScript:load,download:()=>{},pct:n=>n*100+'%',esc:String};
load('w13-labs3.js');load('w13-labs7.js');
const d=await w.W13.train.getData('glyph');
const pipe=()=>{const a=new w['w13-pipe']();a.R={d,log:[]};a.call=async()=>({});return a;};
const t=pipe();await t.do_split();
const S=t.R.S;
test('固定五组按字体和字类复算，互斥并覆盖所有图号',()=>{
  const seen=new Set();
  for(const [k,counts] of Object.entries({train:[64,64,0,0],val:[0,0,0,80],oldTest:[16,16,0,0],newTest:[0,0,65,0],adapt:[0,0,15,0]})){
    for(const i of S[k]){assert(!seen.has(i));seen.add(i);}
    for(let g=0;g<4;g++) for(let c=0;c<11;c++)assert.equal(S[k].filter(i=>d.G[i]===g && d.Y[i]===c).length,counts[g]);
  }
  assert.equal(seen.size,3520);
  assert.ok(S.oldTest.includes(370) && S.newTest.includes(2174));
  assert.equal(d.chars[d.Y[370]]+d.chars[d.Y[2174]],'戌戍');
});
test('异常字体组不能产出可训练的划分',async()=>{
  const a=pipe();a.R.d={...d,G:d.G.slice()};a.R.d.G[0]=9;
  await assert.rejects(a.do_split(),/分组/);assert(!a.R.S);
});
const small=async()=>{
  const a=pipe();
  const scores=()=>Object.fromEntries(['oldTest','newTest','val'].map(k=>[k,{pred:Uint8Array.from(S[k],i=>d.Y[i]),acc:1}]));
  const E=scores();
  Object.assign(a.R,{T:{best:1},S,pick:'full',E,A:{rows:['full','last','lora'].map(m=>({m,lab:m,E,nw:1,old:1}))}});
  a.call=async cmd=>cmd==='get'?{P:{'c1.w':new Float32Array([1,.7,-.31]),'c1.b':new Float32Array([.5])},lora:{}}:{};
  a.evalModel=async()=>scores();
  await a.do_export();
  return a;
};
test('提前跳站只能写内存结果，不能声称已手选或量化',async()=>{
  const a=await small();assert.match(a.cardMd(),/32 位手选　未复测/);assert.match(a.cardMd(),/8 位内存　未复测/);
  assert.match(a.cardMd(),/未做独立复测/);assert.equal(a.report().rows.length,2);
});
test('手选原件后才量化，按版本取改读表，不能把手选那一行当成量化',async()=>{
  const a=await small(),X=a.R.X;
  await a.readSaved(X.text);assert(X.disk32);
  const e=await a.evalModel();e.oldTest.pred[S.oldTest.indexOf(370)]=d.Y[2174];a.evalModel=async()=>e;
  await a.do_quant();assert.equal(X.eight.diff,1);assert.equal(X.rows[2].diff,0);
  assert.equal(a.changed()[0].result,'由对变错');assert.match(a.cardMd(),/图 370/);
  await a.readSaved(X.q);assert.equal(X.disk8.diff,1);
  assert.equal(JSON.parse(X.q).tensors['c1.b'].dtype,'float32');
});
test('同格式但不同版本、空文件、损坏内容均被拒绝，保留上次读数',async()=>{
  const a=await small(),X=a.R.X;await a.do_quant();
  for(const b of ['',X.text.replace('full','last'),X.text.slice(0,-1),X.q+' ']) await assert.rejects(a.readSaved(b),/不符/);
  assert(!X.disk8 && !X.disk32);assert.equal(X.rows.length,3);assert.equal(a.changed().length,0);
});
test('复测未完成前和中途失败后都不记成功',async()=>{
  const a=await small();
  a.evalModel=async()=>{assert(!a.R.X.q);throw Error('测试中断');};
  await assert.rejects(a.do_quant(),/测试中断/);assert(!a.R.X.eight && !a.R.X.q);
  await assert.rejects(a.readSaved(a.R.X.text));assert(!a.R.X.disk32);
  assert.equal(a.report().rows.length,2);
});
test('切换方法，清空两版及试算与手填判断，保留同一基础模型',async()=>{
  const a=await small();a.R.claim='甲';a.R.QB={8:{}};a.choose('last');
  assert(!a.R.X && !a.R.QB[8] && !a.R.claim && a.R.E);assert.match(a.cardMd(),/未生成/);
});
test('停止工作线程，未完成调用退出且不能重复停止',()=>{
  const a=pipe();let n=0;a.w={terminate:()=>n++};a.busy='train';
  a.cbs={1:{bad:e=>assert.match(e.message,/停止/)}};
  a.stop();a.stop();assert.equal(n,1);assert.equal(Object.keys(a.cbs).length,0);
});
test('第八站量化前后实时核对填写、删空与空格，不重建输入框',async()=>{
  const a=await small(),label={textContent:'08'},preview={};
  a.querySelector=s=>s==='pre'?preview:s==='nav [data-p="go"][data-i="7"] small'?label:null;
  a.render=()=>assert.fail('输入不应重绘');
  const input=(value,complete,isComposing=false)=>{
    const target={value,matches:s=>s==='[data-claim]'};
    a.onInput({target,isComposing});
    assert.equal(label.textContent,complete?'✓ 08':'08');
    assert.equal(a.R.claim,value);assert.equal(target.value,value);
    assert.equal(preview.textContent,a.cardMd());
    assert.equal(preview.textContent.includes('（待本人填写）'),!value.trim());
  };
  input('量化前',false);
  input('',false);await a.do_quant();
  input('图 370',true);input('',false);input('　 \t\n',false);
  input('戌',true,true);input('　戌改读为戍　',true);input('　 ',false);
});
