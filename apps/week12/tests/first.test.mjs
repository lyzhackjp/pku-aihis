// 第十二周 D00–D04　候选，未经教师确认。只读公开材料。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const read = name => readFileSync(new URL('../prototype/'+name,import.meta.url),'utf8');
const w = {addEventListener(){}};
const ctx = vm.createContext({window:w,document:{addEventListener(){}},HTMLElement:class{get title(){return "";}querySelector(){return null;}}, URL});
for (const f of ['data/data.js','data/w12-data.js','w12-lib.js']) vm.runInContext(read(f),ctx);
w.W12={D:w.W12_DATA,L:w.W12Lib,Through:{get:()=>({mine:{}})}};
const classes={};
w.Deck={DATA:w.DECK_DATA,esc:String,pageById:id=>w.DECK_DATA.pages.find(x=>x.id===id),store:{get:(_,fallback)=>fallback},register:(k,v)=>{classes[k]=v;}};
vm.runInContext(read('w12-first.js').replace(/\}\)\(\);\s*$/,'window.probe={validateInfo,grid,affected,children,lock,root,counts,hits,replay};})();'),ctx);
const {validateInfo,grid,affected,children,lock,root,counts,hits,replay}=w.probe;
const d=w.W12_DATA;
test('页号、课时与原入口',()=>{
  assert.equal(w.DECK_DATA.pages.length,28);
  assert.equal(w.DECK_DATA.pages.slice(0,5).reduce((n,x)=>x.minutes+n,0),39);
  assert.equal(w.DECK_DATA.pages.reduce((n,x)=>x.minutes+n,0),160);
  assert.equal(w.DECK_DATA.pages[3].aliases[0],'D23');
});
for(const [k,C] of Object.entries(classes))test('各签渲染 '+k,()=>{
  const c=new C();c.s=c.start();c.pid=w.DECK_DATA.pages.find(x=>x.component===k).id;c.render();assert(c.innerHTML.includes("f-stage"));
  for(let i=0;i<(c.labels?.length??5);i++){c.s.tab=i;assert(c.view().length>10);}
});
for(const [W,H,t] of [[5,3,2],[60,1,1],[1,60,1],[60,60,1],[60,60,59],[1,1,60]])test('手算 '+[W,H,t],()=>{
  const c=new classes['w12-tile']();c.s={...c.start(),W,H,t};
  const count=Math.ceil(W/t)*Math.ceil(H/t);
  assert.equal((c.view().match(/aria-label="第/g)||[]).length,count>400?0:count);
  assert.equal(w.W12Lib.tiles(W,H,t).reduce((n,[,,a,b])=>n+a*b,0),W*H);
});
for(const it of d.iiif)test('全缩放级核原图面积与边界 '+it.id,()=>{
  const info=d.iiifInfo[it.id];
  for(const z of info.tiles[0].scaleFactors){
    const g=grid(info,z);let n=0;
    for(let i=0;i<g.cols;i++)for(let j=0;j<g.rows;j++){
      const b=g.at(i,j);n+=b.w*b.ht;
      assert.ok(b.ow>0&&b.oh>0&&b.x+b.w<=g.W&&b.y+b.ht<=g.H);
      assert(b.url.startsWith(info.id||info['@id']));
    }
    assert.equal(n,g.W*g.H);
  }
});
const sample={id:'https://example.org/map',width:9,height:7,tiles:[{width:4,height:3,scaleFactors:[1,2]}]};
test('非正方形与输出尺寸',()=>{
  const t=grid(validateInfo(sample),2).at(1,1);
  assert.equal(t.url,'https://example.org/map/8,6,1,1/1,/0/default.jpg');
});
for(const patch of [{id:'file:///a'},{id:'https://a:b@localhost/'},{tiles:[]},{width:0},{height:1.2},{tiles:[{width:1,scaleFactors:[0]}]}])test('拒绝损坏的本机元数据 '+JSON.stringify(patch),()=>assert.throws(()=>validateInfo({...sample,...patch})));
test('讲义依赖数与锁文件逐层解析',()=>{
  assert.deepEqual([counts.direct,counts.dev,counts.lock_packages],[19,3,386]);
  assert.equal(children(root).length,22);
  for(const p of lock)assert(children(p).every(Boolean));
});
test('关掉 redis 后，主动关闭与连带失效分别算',()=>{
  const down=affected(['redis']);assert.equal(down.size,10);
  assert(down.has('nginx')&&down.has('web')&&!down.has('mail')&&!down.has('db'));
  assert.equal(affected(['mail']).size,1);assert.equal(affected([]).size,0);
});
test('回放据两份原件，分辨率与空目录',()=>{
  assert.equal(replay('R-01.cast').filter(x=>x.includes('pixels,')).length,7);
  assert(replay('R-01_si.cast').includes('total 0'));
});
test('需求取并集、去重、清空',()=>{
  assert.equal(hits(['cross','cli']).filter(Boolean).length,4);
  assert.equal(hits(['server','data']).filter(Boolean).length,2);
  assert.equal(hits([]).filter(Boolean).length,0);
});
test('载入狭长单列图，仍可按行列定位',()=>{
  const c=new classes['w12-tile']();
  c.s={...c.start(),tab:2,y:399};
  c.local=validateInfo({...sample,width:1,height:400,tiles:[{width:1,scaleFactors:[1]}]});
  assert.match(c.view(),/单边超过/);
  assert.match(c.view(),/左上 \(0, 399\)/);
});
test('缺值提示、命令边界与回放末行',()=>{
  const c=new classes['w12-try']();
  const rows=c.rows(0);
  assert.match(rows.slice(0,5).join(' '),/value is required/);
  assert.match(rows.slice(1).find(x=>x.startsWith('% ')),/--max-width/);
  assert.equal(rows.at(-1).trim(),'%');
});
