// 候选，未经教师确认。第十三周 D05–D09。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const classes={},saved={},w={addEventListener(){}};
const ctx=vm.createContext({window:w,document:{addEventListener(){},querySelector(){}},HTMLElement:class{},atob,performance});
const load=f=>vm.runInContext(fs.readFileSync(new URL('../prototype/'+f,import.meta.url),'utf8'),ctx);
for(const f of ['data','w13-data','w13-ndl','w13-aug'])load('data/'+f+'.js');
const pages=w.DECK_DATA.pages;
w.Deck={DATA:w.DECK_DATA,register:(k,c)=>classes[k]=c,pageById:id=>pages.find(p=>p.id===id),
  esc:x=>String(x??'').replaceAll('<','&lt;'),store:{get:(k,d)=>saved[k]??d,set:(k,v)=>saved[k]=v,del:k=>delete saved[k]}};
load('w13-core.js');w.W13.loadScript=load;
for(const f of ['w13-labs3','w13-labs5','w13-first','w13-labs2'])load(f+'.js');
const {D,train:T}=w.W13;
function page(id,patch={}){
  const x=new classes[pages[id].component]();
  x.pid=pages[id].id;x.s={step:0,...x.start(),...patch};x.clean?.();
  x.querySelector=()=>null;x.render=()=>x.view();return x;
}
test('五页合计四十分钟',()=>assert.equal(pages.slice(5,10).map(p=>p.minutes).join(),'7,8,9,6,10'));
for(let id=5;id<=9;id++)test('D0'+id+' 步骤、词条与简释齐全',()=>{
  const x=page(id);
  for(let i=0;i<x.labels.length;i++){
    x.s.step=i;assert.doesNotMatch(x.view().replace(/src="data:image[^"]+"/g,''),/undefined|NaN|Infinity/);
    for(const t of x.words()){
      assert(w.W13.study.brief[t]);
      assert(w.DECK_DATA.glossary.categories.some(c=>c.terms.some(k=>k.term===t)));
    }
  }
});
test('D05 不把字种与字次混作同一分母',()=>{
  const l=D.longtail;
  assert.equal(l.counts.length,1322);
  assert.equal(l.counts.filter(n=>n===1).length,546);
  assert.equal(l.counts.filter(n=>n>=20).length,97);
  assert.equal(l.counts.filter(n=>n>=20).reduce((a,b)=>a+b),15847);
  assert.equal(l.counts.reduce((a,b)=>a+b),19602);
  for(const m of l.by_model)assert.equal(m.chars.common+m.chars.rare,l.n_chars);
});
test('D05 同口径，同输出',()=>{
  for(const norm of [0,1,2])assert.match(page(5,{norm}).view(),/12.34%.*6.10%.*5.90%/s);
  assert.match(page(5,{step:2}).view(),/6.90%.*7.83%/s);
  assert.match(page(5,{step:2,model:1}).view(),/104.41%/);
});
test('D05 贯穿记录逐项转义',()=>{
  w.W13.through.set({norm:'</textarea>正文',source:'来源',tail:'地名',noise:'抽查'});
  const x=page(5,{step:5});assert.match(x.view(),/来源.*&lt;\/textarea>正文/s);
  x.act('task','1');assert.match(x.view(),/地名.*抽查/s);
});
test('D06 分列两书总数、抽样与 PARSeq 实际读入结果',()=>{
  const x=page(6,{step:2});assert.match(x.view(),/354.*48/s);
  assert.equal((x.view().match(/<mark>/g)||[]).length,3);
  const n=w.W13_NDLCONV;
  assert.equal(n.steps.map(r=>r.ok).join(),'false,false,true');
  for(const [i,p] of n.image.examples.entries()){
    const v=page(6,{step:1,pic:i}).view();assert(v.includes(p.img_before)&&v.includes(p.img_after));
  }
  const ids=n.split.orders.flatMap(r=>r.val);assert.equal(new Set(ids).size,6);
  n.split.orders.forEach((o,order)=>assert(o.val.every(v=>page(6,{step:3,order}).view().includes(v))));
  assert.equal(n.load.changed.from.replace('杦',''),n.load.changed.to);
  for(const load of [0,1])assert(page(6,{step:4,load}).view().includes((load?'46':'0')+' / 46'));
});
for(const [set,n] of [['glyph',880],['codh',800]]){
  for(const group of D.split[set].books.keys())test('D07 '+set+' 第 '+(group+1)+' 组三个种子，独立验证、同量抽图',async()=>{
    const d=await T.getData(set);
    assert.equal(d.groups[group],D.split[set].books[group]);
    for(const seed of [0,1,2]){
      const sp=T.splitByGroup(d,group,seed);
      assert(sp.book.va.every(i=>d.G[i]===group));
      assert(sp.book.tr.every(i=>d.G[i]!==group));
      assert(sp.random.tr.some(i=>d.G[i]===group));
      for(const r of Object.values(sp)){
        assert.equal(r.va.length,n);assert.equal(r.tr.length,d.N-n);
        assert.equal(new Set([...r.tr,...r.va]).size,d.N);
      }
    }
    assert.doesNotMatch(page(7,{step:2,set,group}).view(),/教师机<\/td><td>—/);
  });
}
const memo='D07:split:v1';
function old(){
  const point={e:1,sec:1,val:.2,loss:1,update:{i:0,before:.2,after:.3}};
  return {phase:'done',revision:'4109c0977314a30f',tr:2640,va:880,inTrain:650,sec:3,
    plan:{set:'glyph',group:1,seed:0,engine:'pure',brief:1,webgl:1,pure:1},
    epochs:1,kind:'pure',curves:{book:[point],random:[{...point,val:.3}]}};
}
for(const [k,v] of [['group','2'],['seed','1'],['set','0'],['brief','0'],['engine','1']])test('D07 恢复后改 '+k+'，旧曲线和本机分数一同撤下',()=>{
  const r=saved[memo]=old(),x=page(7,{...r.plan,step:2});
  assert.match(x.view(),/上次本机.*20.00%.*30.00%/s);
  x.act(k,v);assert(!x.run&&!saved[memo]);assert.match(x.view(),/还未训练/);
});
test('D07 跨页减半与旧记录损坏',()=>{
  const r=saved[memo]=old();
  r.curves.book=[];assert(!page(7,r.plan).run);
  r.curves.book=r.curves.random;r.curves.book[0].update.after=.2;assert(!page(7,r.plan).run);
  const x=page(7);x.run=old();x.onShow();assert(!x.run&&!saved[memo]);
});
test('D07 加载中取消，迟到的数据不能启动训练',async()=>{
  const x=page(7),prev=T.pickEngine;
  let count=0;T.pickEngine=()=>{count++;};
  try{const p=x.go();x.stop();await p;assert.equal(count,0);assert.equal(x.run.phase,'stopped');assert(!saved[memo]);}
  finally{T.pickEngine=prev;}
});
test('D07 失败后不留分数',async()=>{
  const prev=T.getData;T.getData=async()=>{throw Error('模拟缺件');};
  try{const x=page(7);await x.go();assert.equal(x.run.phase,'error');assert.match(x.view(),/训练失败/);assert(!saved[memo]);}
  finally{T.getData=prev;}
});
for(const [im,i] of w.W13_AUG.images.entries())test('D08 第 '+(im+1)+' 行十六种单项、八次组合及几何量',()=>{
  assert.equal(i.single.length,16);assert.equal(i.combo.length,8);
  i.single.forEach((o,op)=>{assert.equal(o.op,w.W13_AUG.meta.ops[op]);assert(page(8,{im,op}).view().includes(o.img));});
  i.combo.forEach((o,combo)=>{assert.equal(o.steps.length,3);assert(page(8,{im,combo,step:1}).view().includes(o.img));});
  for(let geo=0;geo<5;geo++)assert.equal(page(8,{im,geo,step:4}).view().match(/<td>/g).length,6);
});
test('D08 分组行数与加权比例',()=>{
  const m=w.W13_AUG.minhon;assert.equal(m.bins.reduce((n,b)=>n+b.n,0),48);
  assert(Math.abs(m.bins.reduce((n,b)=>n+b.n*b.lost20,0)/48-m.lost20)<.0001);
});
test('D09 三层、两种后训练，字数按提示与回答合计',()=>{
  assert.match(page(9,{step:1}).view(),/212,583.*0.289%/s);
  for(const which of [0,1,2,3])assert(page(9,{which}).view().includes(['12,262','荀子','120','Tülu'][which]));
});
test('D09 08b 看反例，旧书分差为百分点',()=>{
  const a=D.adapt_ref.codh.summary;assert(a.last.trainable<a.lora_fc1_r2.trainable&&a.last.forget>a.lora_fc1_r2.forget);
  assert.match(page(9,{step:3}).view(),/650.*6.42.*1,152.*2.22/s);
});
test('D09 选项写回、取消不动来源',()=>{
  const x=page(9,{step:4});x.act('pick',1);assert.equal(w.W13.through.get().layer,'LoRA 有监督微调');
  x.act('pick',1);assert.equal(w.W13.through.get().layer,'');assert.equal(w.W13.through.get().source,'来源');
});
test('D07 进入训练和第一轮回调均能画两条图例，刷新后保留曲线',()=>{
  const r=saved[memo]=old(),x=page(7,{...r.plan,step:1});
  assert.match(x.view(),/留组 1\/1.*随机 1\/1/s);
  x.run.phase='running';x.run.curves={book:[],random:[]};assert.match(x.view(),/停止训练/);
  x.run.curves.book.push(r.curves.book[0]);assert.match(x.view(),/留组 1\/1.*20.00%.*随机 0\/1/s);
  delete saved[memo];
});

test('D07 禁止动态执行字符串时仍可初始化随站的 TF.js',async()=>{
  const host=vm.createContext({TextEncoder,TextDecoder,performance,setTimeout,clearTimeout},
    {codeGeneration:{strings:false,wasm:false}});
  const ready=vm.runInContext('({'+T.TF.ready.toString()+'}).ready',host);
  host.loadScript=name=>{
    assert.equal(name,'vendor/tf-4.22.0.min.js');
    vm.runInContext(fs.readFileSync(new URL('../prototype/'+name,import.meta.url),'utf8'),host);
    assert.equal(host.tf.version.tfjs,'4.22.0');
    assert.equal(typeof host.regeneratorRuntime,'object');
    // 只核初始化。图形后端的计算和参数更新由实测另验。
    host.tf={version:host.tf.version,setBackend:async()=>true,ready:async()=>{},getBackend:()=>'webgl'};
  };
  assert.equal(await ready(),'TF.js 4.22.0 · WebGL');
});
