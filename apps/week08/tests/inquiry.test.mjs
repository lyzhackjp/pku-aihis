// 候选，未经教师确认。公开样本现场计算，私有记录只在本机检查结构。
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const classes={};
const ctx=vm.createContext({setTimeout,performance,document:{addEventListener(){},querySelectorAll(){return[]},dispatchEvent(){}},HTMLElement:class{},CustomEvent:class{},
  window:{addEventListener(){},Deck:{store:{get:(k,d)=>d,set(){}},register:(tag,cls)=>classes[tag]=cls,esc:x=>String(x??'').replaceAll('<','&lt;')}}});
for(const script of ['data/data','data/public/week08-public-pack','week08-core','week08-labs','opening-data','opening','week08-labs2','week08-labs3','inquiry'])
  vm.runInContext(readFileSync(new URL('../prototype/'+script+'.js',import.meta.url),'utf8'),ctx);
const {W8:W,W8L3:L,W8Inquiry:I,W8L:B,DECK_DATA:data}=ctx.window;
await W.Pack.loadPublic();
function make(tag,values={}){
  const x=new classes[tag+'-lab']();x.s={...x.initial,...values};x.save=()=>{};
  return x;
}
for(const [id,tag] of [[5,'kwic'],[7,'topic'],[8,'model'],[9,'gephi'],[10,'metric']]){
  const x=make(tag);
  test(tag+' 页表与按钮同序，词条与原页可查',()=>{
    assert.equal(x.tabs.join('/'),data.pages[id].steps.join('/'));
    for(const word of x.terms)assert.ok(data.glossary.categories.flatMap(c=>c.terms).some(t=>t.term===word&&t.first_slide));
  });
  for(const label of x.tabs)test(tag+' · '+label+' 默认路径',()=>{
    const result=x.view(label);assert.ok(result.length>12);assert.doesNotMatch(result,/undefined|NaN|<script/i);
  });
}
const S=W.Mat.text('songshi_w7').text;
test('788 字符、627 汉字、四处“相”逐处定位',()=>{
  const r=I.count(S,make('kwic').s);
  assert.deepEqual([S.length,r.han,...r.by],[788,627,2,1,1,0,0]);
  assert.equal(r.hits.map(x=>x.i+1).join('/'),'470/502/717/742');
});
test('改判按材料和原位置隔离，排序后仍命中，空查询不匹配',()=>{
  const s=make('kwic').s;s.sense.songshi_w751={469:'qt'};s.sort='l';
  assert.equal(I.count(S,s).by[3],1);s.mat='practice2';assert.equal(I.count(S,s).by[3],0);
  for(const q of ['','根本没有这句话'])assert.equal(I.count(S,{...s,q}).hits.length,0);
  assert.equal(L.suggestSense({p:'',n:''},'相'),'');
});
test('王珪传首处改未判，華陽集全部换卷 51，返回和重载仍保留',()=>{
  const x=make('kwic',{juan:'all'});x.view('归类');x.update('senseAt','');
  x.update('mat','huayangji');x.update('juan','51');x.update('mat','songshi_w7');
  const y=make('kwic',JSON.parse(JSON.stringify(x.s)));
  for(const z of [x,y]){
    assert.deepEqual([...I.count(S,z.s).by],[2,1,0,0,1]);
    z.update('mat','huayangji');z.update('juan','35');z.update('mat','songshi_w7');
    assert.equal(I.count(S,z.s).hits[0].type,'');
  }
});
test('旧判断合并各位置，冲突留作未判，重新归类后优先用新值',()=>{
  const old={songshi_w751:{469:'qt',501:'xg'},songshi_w7all:{469:'hx',716:''}};
  const x=make('kwic',{sense:JSON.parse(JSON.stringify(old))});
  const first=()=>I.count(S,x.s).hits.slice(0,3).map(h=>h.type).join('/');
  assert.equal(first(),'/xg/');x.view('归类');x.update('senseAt','hx');
  assert.equal(first(),'hx/xg/');assert.deepEqual(x.s.sense.songshi_w751,old.songshi_w751);
});
test('華陽集的不同卷及全选分别保存，旧卷内记录不串用',()=>{
  const x=make('kwic',{mat:'huayangji',sense:{huayangji51:{469:'qt'}}});
  const read=()=>I.count(S,x.s).hits[0].type;
  assert.equal(read(),'qt');x.update('juan','all');assert.equal(read(),'hx');
  x.current=469;x.update('senseAt','');x.update('juan','51');assert.equal(read(),'qt');
  x.update('juan','35');assert.equal(read(),'hx');x.update('juan','all');assert.equal(read(),'');
});
test('日文行程记与英文日记按各自字形检索，華陽集全选 173 处',()=>{
  const x=make('kwic');
  for(const [k,q] of [['raisanyo_1797','至'],['pepys_1660','my Lord'],['huayangji','相']]){
    x.update('mat',k);assert.equal(x.s.q,q);assert.ok(I.count(L.textOf(k,'all').text,x.s).hits.length>0);
  }
  assert.equal(I.count(L.textOf('huayangji','all').text,x.s).hits.length,173);
});
test('二字串不跨标点，含增补平面汉字，英文保留单字词',()=>{
  assert.equal(I.frequency('甲乙。丙𠀀',2,false,false).map(x=>x[0]).join('/'),'甲乙/丙𠀀');
  assert.equal(I.frequency('I i go',1,false,true)[0][1],2);
  assert.equal(I.frequency('I i go',1,true,true)[0][0],'go');
});
test('二字串切分不能把已剔除的虚词两侧拼起来',()=>{
  assert.equal(L.ldaPrepare([{text:'甲之丙，丁戊'}],{minDf:1,maxDf:1,mode:'bigram'}).vocab.join(''),'丁戊');
});
test('取消不产出新结果，拒绝异常参数',async()=>{
  const n=make('topic'),opt=I.parameters(n.s);
  assert.equal(I.parameters({...n.s,seed:'-1'}),null);
  const ac=new AbortController();
  assert.equal(await I.fit('pepys',W.Mat.text('pepys_1660').docs,'en',opt,()=>ac.abort(),ac.signal),null);
});
for(const [id,mode,len] of [['huayangji','char',310],['huayangji','bigram',310],['pepys','en',337]]){
  test('LDA 真实语料与词表、对照、三篇回读 '+mode,async()=>{
    const x=make('topic',{corpus:id,iter:'50',mode}),opt=I.parameters(x.s);
    const docs=id==='pepys'?W.Mat.text('pepys_1660').docs:L.huayangPieces();
    assert.equal(docs.length,len);
    const run=await I.fit(id,docs,mode,opt,null,{});
    const alt=await I.fit(id,docs,mode,{...opt,seed:2},null,{});
    assert.ok(Math.abs(run.topics.reduce((n,t)=>n+t.share,0)-1)<1e-8);
    assert.notEqual(run.id,alt.id);
    x.runs[id]=[run,alt];
    for(const t of run.topics){
      x.s.topic=t.k;x.s.name[id+'|'+run.id+'|'+t.k]='试拟';
      for(const [i,[key]] of t.top_docs.entries()){
        assert.ok(docs.find(v=>v.id===key));x.s.doc=i;assert.ok(x.view('回读').includes(key));
      }
      assert.match(x.view('命名'),/平均占比/);
      assert.match(x.view('对照'),/杰卡德/);
      assert.doesNotMatch(x.view('分布'),/undefined|NaN/);
    }
    console.log(id,mode,run.docs,run.vocab,run.topics[0].words.slice(0,4).map(x=>x[0]).join('/'));
  });
}
test('对照两组参数均在下拉框外显示，交换记录时同步更新',()=>{
  const x=make('topic'),runs=[1,2147483647].map(seed=>({
    id:String(seed),label:`二字串 · K12 · 种子 ${seed} · α0.01 β0.001 · 300 轮`,
    topics:[{k:0,words:[['門',1]]}]
  }));
  x.runs.huayangji=runs;
  for(const i of [0,1]){
    x.update('run',runs[i].id);
    const labels=[...x.view('对照').matchAll(/<p class="i-settings">([^<]+)<\/p>/g)].map(m=>m[1]);
    assert.deepEqual(labels,[runs[i].label,runs[1-i].label]);
  }
});
test('不同运行用词对齐，不把主题编号当作同一主题',()=>{
  assert.equal(L.alignRuns([['甲','乙']],[['丙'],['乙','甲']])[0].best,1);
  assert.equal(L.alignRuns([['甲']],[['乙']])[0].best,-1);
  assert.match(I.markWords('甲乙丙',[['甲乙',1],['乙丙',1]],false),/mark>丙/);
});
for(const ex of B.D08_EX)test('构造矩阵与投影 '+ex.id,()=>{
  const dir=I.matrix(ex,true),und=I.matrix(ex,false);
  assert.ok(und.sym);
  if(ex.id==='bip')assert.equal(und.g.edges.length,4);
  if(ex.id==='adj4')assert.equal(dir.sym,false);
  if(ex.id==='multi')assert.deepEqual([dir.A[0][1],dir.A[1][0],und.A[0][1]],[2,1,3]);
});
const m=W.Mat.get('cbdb-wanggui-excerpt');
test('节录缺行、俞充两向、周必大三行及无重复例',()=>{
  const x=make('model');
  assert.match(x.view('改写'),/俞充/);x.s.exercise=3;assert.match(x.view('改写'),/未收此行/);
  const pairs=I.duplicates(m);assert.equal(pairs.length,4);assert.equal(pairs.flat().length,9);
  assert.equal(pairs[0].map(r=>r.type).join('/'),'推薦/被Y推薦');
  assert.equal(pairs.find(a=>a[0].t==='7197').length,3);
  x.s.mat='toy7';assert.match(x.view('查重'),/没有同一对/);
});
test('导出按方向计权，CSV 引号与逗号可读回',()=>{
  const g=W.graph({edges:[{s:'甲',t:'乙',type:'例,"一"'},{s:'乙',t:'甲',type:'例二'}]});
  const out=I.sheets(g);
  assert.equal(W.parseAny(out.edges).rows[0][3],'例,"一"；例二');
  assert.equal(W.parseAny(out.edges).rows[0][4],'2');
  const d=I.sheets(W.graph(m));assert.match(d.edges,/Directed/);assert.equal(d.nodes.split('\n').length,27);
});
test('布局改坐标，度和邻点不变',()=>{
  const g=W.graph(W.Mat.get('padgett')),a=W.layout(g),b=W.layout(g,{seed:13});
  assert.notDeepEqual(a,b);const i=g.index.get('Medici');
  assert.deepEqual([W.stats(g).deg[i],W.betweenness(g)[i]],[6,47.5]);
});
test('添甲己，丁介数 9 → 2，删回原边恢复出处与原值',()=>{
  const m=W.Mat.get('toy7'),s={edits:[]},score=()=>{const g=B.workGraph(m,s.edits);return W.betweenness(g)[g.index.get('丁')];};
  assert.equal(score(),9);I.toggle(m,s,'甲','己');assert.equal(score(),2);
  I.toggle(m,s,'己','甲');assert.equal(score(),9);
  for(let i=0;i<2;i++)I.toggle(m,s,'甲','乙');
  assert.equal(s.edits.length,0);
});
test('不连通与模拟加边、换表清除试算',()=>{
  const x=make('metric');
  x.view('改边');x.update('jiaji');x.update('node','甲');x.s.record=2;
  assert.match(x.view('查边'),/模拟添加/);
  x.s.edits=[['丁','丙','del']];assert.match(x.view('路径'),/不连通/);
  x.update('mat','padgett');assert.match(x.view('排名'),/47.5/);assert.equal(x.s.edits.length,0);
});
if(process.env.WEEK08_LOCAL_PACK)test('仅本机核三组回放、截图索引与全表，原文不输出',()=>{
  const p=JSON.parse(readFileSync(process.env.WEEK08_LOCAL_PACK));W.Pack.local=()=>p;
  assert.equal(p.extra.shots.gephi.length,10);
  assert.equal(I.duplicates(p.materials['cbdb-wanggui']).length>4,true);
  let count=0;
  for(const [id,C] of Object.entries(p.topics)){
    const x=make('topic',{corpus:id});
    for(const r of C.runs){
      x.s.run=r.id;x.view('命名');x.s.name[x.binding]='练习';
      for(const tab of x.tabs)assert.ok(!/NaN|undefined/.test(x.view(tab)),id+' '+tab);
      count++;
    }
  }
  assert.equal(count,15);
});
