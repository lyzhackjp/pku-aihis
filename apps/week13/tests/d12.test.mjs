// 候选，未经教师确认。执行本页公开数据的实际划分、反例和后备计算。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=name=>fs.readFileSync(new URL('../prototype/'+name,import.meta.url),'utf8');
const w={Deck:{register(name,C){w[name]=C}}};
const ctx=vm.createContext({window:w,atob});
const load=name=>vm.runInContext(read(name),ctx);
load('data/w13-data.js');
w.W13={D:w.W13_DATA,Lab:class{},loadScript:load};
load('w13-labs3.js');
load('w13-d12.js');
const T=w.W13.train;
const A=w['w13-adapt'];
for(const [set,n,g] of [['codh',10,7],['glyph',11,4]]){
  test(set+' 各组、三档张数、三个种子下四组互斥且覆盖全体',async()=>{
    const d=await T.getData(set);
    for(let i=0;i<g;i++) for(const shots of [5,15,30]) for(const seed of [0,1,2]){
      const s=T.splitAdapt(d,i,shots,seed);
      assert.equal(s.oldTest.length,(g-1)*16*n);
      assert.equal(s.oldTrain.length,(g-1)*64*n);
      assert.equal(s.newTest.length,(80-shots)*n);
      assert.equal(s.adapt.length,shots*n);
      assert.equal(new Set(Object.values(s).flat()).size,d.N);
      assert.ok([...s.adapt,...s.newTest].every(x=>d.G[x]===i));
      for(let j=0;j<n;j++) assert.equal(s.adapt.filter(x=>d.Y[x]===j).length,shots);
    }
  });
  test(set+' 从网络张量复算各参数数，旧测试差按未舍入值计算',()=>{
    const c={};vm.runInNewContext('('+T.pureSrc+')(this)',c);
    const C=c.PureCNN,ref=w.W13_DATA.adapt_ref[set].summary;
    for (const [k] of T.METHODS){
      const net=C.makeNet(n,0);
      if(k==='last')net.trainable=new Set(['fc2.w','fc2.b']);
      if(k.includes('lora')){const [,l,r]=k.split('_');C.addLoRA(net,l,+r.slice(1),11);net.trainable=new Set([l+'.A',l+'.B']);}
      assert.equal(ref[k].trainable,k==='none'?0:C.countTrainable(net));
      assert.ok(Math.abs(ref.none.old_acc-ref[k].old_acc-ref[k].forget)<1e-6);
    }
  });
}
test('教师机 CODH 的两条反例及负遗忘',()=>{
  const r=w.W13_DATA.adapt_ref.codh.summary;
  assert.equal((r.last.forget*100).toFixed(2),'6.42');
  assert.equal((r.lora_fc1_r2.forget*100).toFixed(2),'2.22');
  assert.ok(r.last.trainable<r.lora_fc1_r2.trainable);
  assert.equal((r.lora_fc2_r2.forget*100).toFixed(2),'-0.14');
});
test('坏设置归位，换参数清表，中止锁定且不能重复取消',()=>{
  const a=new A();
  assert.deepEqual({...a.clean({group:9,shots:99,seed:-1,engine:'bad',set:'bad'})},{...a.defaults()});
  a.run={phase:'done',methods:[{}]};a.invalidate();assert.equal(a.run,null);assert.ok(a.changed);
  let n=0;a.run={phase:'running',cancel:()=>n++};a.paint=()=>{};a.stop();a.stop();
  assert.ok(a.run.stopped);assert.equal(n,1);
});
test('随课字图与来源索引数量、分组、文件名对应',async()=>{
  load('data/w13-d12-src.js');const d=await T.getData('codh');assert.equal(w.W13_D12_SRC.length,d.N);
  assert.ok(w.W13_D12_SRC.every(s=>/^\d{5}_\d_X\d{4}_Y\d{4}$/.test(s)));
  assert.equal(new Set(w.W13_D12_SRC.map((s,i)=>[d.G[i],d.Y[i],s].join('-'))).size,d.N);
});
test('纯 JS 以实际字图训练一个批次，检查末层变化与冻结',async()=>{
  const d=await T.getData('codh'),c={};vm.runInNewContext('('+T.pureSrc+')(this)',c);
  const C=c.PureCNN,net=C.makeNet(10,0),before=C.cloneNet(net);
  net.trainable=new Set(['fc2.b','fc2.w']);
  const loss=C.trainEpoch(net,C.makeAdam(net,.001),d.X,d.Y,[0,80,160,240],4,C.rng(0));
  assert.ok(Number.isFinite(loss));assert.notDeepEqual(net.P['fc2.b'],before.P['fc2.b']);
  assert.deepEqual(net.P['fc1.w'],before.P['fc1.w']);
});
test('新旧成绩持平时不报告上升，选中另一行更新公式与差值',()=>{
  const a=new A(); a.s=a.defaults(); a.method='lora_fc1_r2';
  const note={},tr={classList:{toggle(){}},querySelector:()=>({setAttribute(){}}),cells:Array.from({length:8},()=>({dataset:{}}))};
  a.querySelector=s=>s==='.reading'?note:tr; a.status=()=>{};
  a.run={base:{new:411/750,old:660/960},methods:[{meth:a.method,new:411/750,old:663/960}]};
  a.paint();assert.match(note.innerHTML,/新书持平，旧书升 0.31/); assert.match(note.innerHTML,/1,152/);
  a.method='last';a.paint();assert.match(note.innerHTML,/650/);assert.match(note.innerHTML,/均值　新书升 10.15/);
});
