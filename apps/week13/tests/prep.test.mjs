// D21 课前准备 · 候选，未经教师确认。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src=f=>fs.readFileSync(new URL('../prototype/'+f,import.meta.url),'utf8');
const classes={},saved={},w={},c={window:w,atob,crypto,performance,HTMLElement:class{},
  document:{addEventListener(){},createElement:()=>({getContext:()=>null}),querySelector:()=>null},
  navigator:{userAgent:'test'},MutationObserver:class{observe(){}disconnect(){}}};
const run=f=>vm.runInNewContext(src(f),c);
for(const f of ['data/data.js','data/w13-data.js','data/w13-codh10.js','data/w13-glyph11.js'])run(f);
w.Deck={DATA:w.DECK_DATA,store:{get:(k,d)=>saved[k]??d,set:(k,v)=>saved[k]=v},
  register:(t,x)=>classes[t]=x,esc:x=>String(x??'').replaceAll('<','&lt;')};
run('w13-core.js');
w.W13.loadScript=async()=>{};
run('w13-labs3.js');
run('w13-first.js');
vm.runInNewContext(src('w13-labs6.js').replace(/\}\)\(\);\s*$/,'window.inspect={estimate,rounds,summary,checked,load};})();'),c);
const {estimate,rounds,summary,checked,load}=w.inspect;
const T=w.W13.train;
const fixture={n:4800,sec:2,old:3840,adapt:150,methods:5,loss:1.1,val:0.3,update:{key:'fc2.b',i:1,before:0,after:0.01}};
function page(step=0){
  const p=new classes['w13-prep']();
  p.s={step,word:''};
  p.closest=()=>({});
  p.render=()=>p.view();
  return p;
}
test('旧号与课前零课时，组件在共用外壳之后载入',()=>{
  const p=w.DECK_DATA.pages[21];
  assert.equal(p.id,'D21');assert.equal(p.minutes,0);
  assert.ok(p.mode.startsWith('实际运行'));
  const a=JSON.parse(src('deck.config.json')).scripts;
  assert.ok(a.indexOf('w13-first.js')<a.indexOf('w13-labs6.js'));
});
for(const [k,counts] of [['codh','5600,10,7'],['glyph','3520,11,4']])
  test('核随站字图 '+k,async()=>{
    const d=await load(k);
    assert.equal([d.n,d.nc,d.g].join(),counts);
    assert.ok(d.verified);
  });
test('改动任一字图字节须报错',async()=>{
  const d=await T.getData('glyph'), raw=d.meta.b64;
  try{d.meta.b64=(raw[0]==='A'?'B':'A')+raw.slice(1);await assert.rejects(load('glyph'),/data/);}
  finally{d.meta.b64=raw;}
});
test('默认 D07 验证与 D12 五次更新，不重复计未训对照',async()=>{
  const d=await T.getData('codh'), a=T.splitByGroup(d,1,0), b=T.splitAdapt(d,6,15,0);
  assert.deepEqual([a.book.tr.length,a.book.va.length,a.random.tr.length,b.oldTrain.length,b.adapt.length,T.METHODS.filter(([k])=>k!=='none').length],[4800,800,4800,3840,150,5]);
  assert.equal(estimate(fixture,T.EP.webgl).join(),'60,59');
});
for(const [k,full,half,sec] of [['webgl','15,25,60','8,13,30','32,30'],['pure','5,8,30','3,4,15','12,11']])
  test(k+' 减半按轮取整，再次减半幂等，摘要不变，恢复原值',()=>{
    const now=summary(fixture,k).summary;
    try{
      rounds(true);rounds(true);
      assert.equal(Object.values(T.EP[k]).join(),half);
      assert.equal(estimate(fixture,T.EP[k]).join(),sec);
      assert.equal(summary(fixture,k).summary,now);
    }finally{rounds(false);}
    assert.equal(Object.values(T.EP[k]).join(),full);
  });
for(const [field,bad] of Object.entries({sec:0,val:1.1,loss:NaN,update:{...fixture.update,after:0}}))
  test('无效测速不可采用 '+field,()=>{assert.ok(checked(fixture));assert.ok(!checked({...fixture,[field]:bad}));});
test('纯 JS 成功、重查、后台失败、恢复，历史只在成功时写入',async()=>{
  const p=page(), worker=T.makeWorker;
  p.mode=1;
  try{
    T.makeWorker=()=>({postMessage(){this.onmessage({data:{type:'epoch',tag:'book',e:0,...fixture}});},terminate(){}});
    await p.run(4);
    assert.equal(p.info.states.join(),'完成,完成,免预热,完成');
    const last=saved.prep;
    assert.ok(last.summary.includes('纯 JS'));
    p.act('half');assert.equal(last,saved.prep);
    await p.run(1);assert.equal(p.info.bench,null);
    assert.equal(last,saved.prep);
    T.makeWorker=()=>({postMessage(){this.onerror();},terminate(){}});
    await p.run(0);assert.equal(p.info.states[3],'失败');
    assert.equal(last,saved.prep);assert.equal(p.info.bench,null);
    p.act('half');assert.equal(T.EP.pure.base,8);
  }finally{T.makeWorker=worker;rounds(false);}
});
test('取消后台训练会终止线程，不沿用结果',async()=>{
  let killed=false;
  const p=page(),worker=T.makeWorker,last=saved.prep;
  p.mode=1;
  try{
    T.makeWorker=()=>({postMessage(){p.stop();},terminate(){killed=true;}});
    await p.run(0);
    assert.ok(killed);assert.equal(p.info.states[3],'已取消');
    assert.equal(p.info.bench,null);assert.equal(saved.prep,last);
  }finally{T.makeWorker=worker;}
});
test('重新打开只显示上次摘要，五个标签均有初始操作',()=>{
  const p=page();p.s.step=4;p.clean();assert.equal(p.s.step,0);
  assert.ok(!p.half&&!p.info.bench);
  assert.match(p.view(),/上次记录/);
  for(let i=0;i<5;i++){p.s.step=i;assert.match(p.view(),/data-do="run"/);}
});
