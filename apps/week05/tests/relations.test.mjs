// 候选，未经教师确认。仅用公开节录、保存的公开记录和显式测试替身。
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as A from '../../../modules/history-demo/advanced.mjs';
import {queryGraph} from '../src/assets/revision/graph-query.mjs';
import {runBlackboard} from '../src/assets/revision/blackboard.mjs';
const require=createRequire(import.meta.url);
const M=require('../../../modules/history-demo/math.js');
const O=require('../src/assets/revision/opening-data.js');
const F=require('../src/assets/revision/relations-data.js');
const sources=require('../src/assets/materials/sources.json');
const records=key=>F.records(O.material(sources,{source:key,record:'__whole'}).all);
const all=records('all'),rs=records('shide'),s=F.initial.D21;
const saved=require('../src/assets/revision/api-examples.json').results;
const read=f=>readFileSync(new URL('../src/assets/revision/'+f,import.meta.url),'utf8');
const core=read('services.mjs');
const sparse=runInNewContext('('+core.slice(core.indexOf('function sparse('),core.indexOf('const prepared =')).trim()+')');
const g=F.graph(rs,s,A,M);
test('D17–D21 保留页号与 33 分钟',()=>{
  const items=require('../../../docs/week05/page-map.json').slice(15,20);
  assert.deepEqual(items.map(x=>x.id),Object.keys(F.initial));
  assert.equal(items.reduce((n,x)=>n+x.minutes,0),33);
  assert.ok(items.every(x=>x.component==='opening-lab'));
});
for(const [id,,quote] of F.authors)test('D17 逐字回到 '+id,()=>assert.ok(all.find(x=>x.id===id).text.includes(quote)));
test('短称与长称的实际出处分开',()=>{
  assert.deepEqual(g.nodes.find(x=>x.id==='劉氏').sources,['S3b']);
  assert.deepEqual(g.nodes.find(x=>x.id==='劉氏子元').sources,['S1']);
  assert.equal(g.edges.some(e=>[e.source,e.target].every(n=>n.includes('劉氏'))),false);
});
test('只给短称仍可匹配，异称表不增加原文命中',()=>{
  assert.deepEqual(F.mentions('劉氏子元',['劉氏']),['劉氏']);
  assert.deepEqual(F.graph(rs,{...s,terms:''},A,M).nodes,[]);
});
test('两个项目同号可查回各自原段',()=>{
  const x=F.records(O.material([...sources,{id:'shide',projectId:'p',private:true,paragraphs:[{id:'S1',text:'甲'}]}],{source:'all'}).all);
  assert.equal(new Set(x.map(r=>r.id)).size,x.length);
  assert.notEqual(x.at(-1).uid,x[0].uid);assert.ok(x.at(-1).private);
});
test('空值保持原称，拒绝有歧义的输入',()=>{
  assert.equal(F.aliases('名=>').get('名'),'名');
  for(const x of ['=>','名','甲=>乙\n甲=>丙'])assert.throws(()=>F.aliases(x));
});
test('人工归并保留两段与两种写法',()=>{
  const a=F.graph(rs,{...s,entityRule:'alias',aliases:s.aliases+'\n劉氏=>劉知幾'},A,M);
  assert.deepEqual(a.nodes.find(x=>x.id==='劉知幾').forms,['劉氏子元','劉氏']);
  assert.equal(g.nodes.length-a.nodes.length,1);
  assert.ok(a.edges.some(e=>e.sources.includes('S1')&&[e.target,e.source].includes('劉知幾')));
});
test('异称合并后无自环，重复边按片段去重',()=>{
  const a=F.graph([{id:'甲',text:'森鷗外、森鴎外、史德'}],{...s,terms:'森鷗外,森鴎外,史德',entityRule:'edit'},A,M);
  assert.equal(a.edges.length,1);assert.equal(a.edges[0].weight,1);
});
test('边逐条核实引文，不保留混入的其他段号',()=>{
  const data={nodes:['天','人'].map(id=>({id,sources:['S6']})),edges:[{source:'天',target:'人',quote:'盡其天',sources:['S1','S6','S9']},{source:'天',target:'人',quote:'無此句',sources:['S6']}]};
  const a=F.extract(JSON.stringify(data),rs,A);assert.equal(a.edges.length,1);assert.deepEqual(a.edges[0].sources,['S6']);
});
test('抽取回放每个保留的段号都能核引文',()=>{
  const a=F.extract(saved.find(x=>x.name==='实体关系抽取').result.output,rs,A);
  assert.ok(a.edges.length);assert.ok(a.edges.every(e=>e.sources.every(id=>rs.find(r=>r.id===id).text.includes(e.quote))));
});
for(const [k,n] of [['GraphRAG',5],['LightRAG',2],['LazyGraphRAG',4],['Blackboard System',8]])test(k+' 逐次核已存调用',()=>{
  const x=saved.find(e=>e.name===k).result,runs=x.board||x.trace.runs;
  assert.equal(runs.length,n);assert.ok(runs.every(r=>r.sourceIds.every(id=>rs.some(t=>t.id===id))&&r.output&&r.input.length===2));
});
test('无匹配的延迟核读预算为 0',()=>{
  const p=F.plan(rs,g,{...s,query:'xyzq'},sparse);assert.equal(p.cost[2][1],0);
});
test('预算内社区数与预计查询上限联动',()=>{
  const p=F.plan(rs,g,{...s,budget:1},sparse);
  assert.equal(p.groups.length,1);assert.equal(p.cost[0][1],3);
});
test('黑板无命中只做一次检索',()=>assert.equal(F.board(rs,{...s,query:'xyzq'},sparse).length,2));
test('三知识源按前提依序运行，补查不重复',()=>{
  const b=F.board(rs,{...s,points:'xyzq'},sparse);
  assert.deepEqual(b.slice(1).map(x=>x.who),['KS1 检索','KS2 归并','KS3 查缺','KS1 补检']);
  assert.deepEqual(b.at(-1).gaps,['xyzq']);
});
test('两段不足以启动蚁群',()=>assert.throws(()=>F.ants(rs.slice(0,2),s,{sparse,A},M),/不足/));
test('闭合路程、保留系数与沉积可重算',()=>{
  const {ant,dist}=F.ants(rs,{...s,rhoPaper:.7},{sparse,A},M);
  const h=ant.history[0],path=ant.best.path;
  assert.equal(path[0],path.at(-1));
  assert.equal(ant.best.length,path.slice(1).reduce((n,j,i)=>n+dist[path[i]][j],0));
  const delta=h.tours.filter(t=>t.path.some((x,k)=>x===0&&t.path[k+1]===1||x===1&&t.path[k+1]===0)).reduce((a,t)=>a+1/t.length,0);
  assert.ok(Math.abs(h.tau[0][1]-.7-delta)<1e-8);
});
for(const strategy of F.methods)test(strategy+' 明示协议替身，计数不超过上限',async()=>{
  let count=0;
  const S={A,sparse,assertCloudPermission(){},embedding:{encode:async a=>a},rankDense:(_,rows)=>rows,generate:async t=>{
    count++;return {output:t.includes('双层检索关键词')?'{"low":["劉氏"],"high":["史德"]}':t.includes('helpfulness')?'{"answer":"测试","helpfulness":1}':t.includes('相关性核读')?'{"relevant":false}':'测试替身'};
  }};
  const run=strategy==='GraphRAG'?F.queryCommunities:queryGraph;
  const x=await run(S,{graph:g,records:rs,question:s.query,strategy,budget:1});
  assert.equal(count,x.trace.runs.length);assert.equal(count,strategy==='GraphRAG'?3:strategy==='LightRAG'?2:1);
});
test('协作协议替身全部拒答共 5 次',async()=>{
  const r=await runBlackboard({generate:async()=>({output:'{"volunteer":false}'})},rs,'测试');
  assert.equal(r.board.length,5);
});
function lab(id){
  const window={Deck:{esc:String},LabMath:M,W5Opening:O,W5Relations:F};
  runInNewContext(read('chapters.js'),{window});
  runInNewContext(read('relations.js'),{window,structuredClone});
  const host={id,s:{...F.initial[id]},service:{sparse,A,preparedAPI:{results:saved},corpus:{sources:()=>sources,revision:()=>1,workspace:()=>null,saveWorkspace:async()=>{}}},persist(){},render(){},mat:O.material(sources,F.initial[id])};
  return new window.RelationsLab(host,{btn:(_,l)=>l,sel:(_,l)=>l,show:String,jump:(_,t)=>t});
}
for(const id of Object.keys(F.initial))test(id+' 首次显示不依赖模型',()=>assert.ok(lab(id).render().length>60));
test('D20 回放保留当前自填问题，切换后不串方法',()=>{
  const x=lab('D20');x.render();x.s.query='自己输入';x.replay('load-graph-example');assert.equal(x.current.runs.length,5);
  x.s.strategy='LightRAG';assert.equal(x.current,undefined);assert.equal(x.s.query,'自己输入');
});
test('D21 回放与手动核查分开',()=>{
  const x=lab('D21');x.render();x.s.answer='合成测试';x.replay('load-board-example');
  assert.equal(x.current.runs.length,8);assert.equal(x.s.answer,'合成测试');
});
test('D18 换边后同步节点、社区，孤立节点不借别人的边',()=>{
  const x=lab('D18');x.render();
  x.act('edge',null,'edge',{value:'2'});
  const g=x.graph();
  assert.equal(g.nodes[x.s.node].id,g.edges[2].source);
  assert.ok(g.communities[x.s.groupIndex].includes(g.edges[2].source));
  x.act('node',null,'node',{value:String(g.nodes.findIndex(n=>n.id==='劉氏'))});
  assert.equal(x.s.edge,-1);
});
test('D21 同一历史协作不会充当本机路线',()=>{
  const x=lab('D21');x.render();x.s.panel=1;
  x.act('simulate',null,'simulate',{});
  x.s.panel=3;x.replay('load-board-example');x.s.panel=1;
  assert.ok(x.render().includes('最短闭合路线'));
});
test('D20 预算五段，单称的候选、摘要与回答只取 S3b',async()=>{
  const x=lab('D20');x.s.budget=5;x.render();
  x.tell=(_,pages)=>pages;
  const pages=x.act('candidates',null,'candidates',{});
  assert.deepEqual([...pages].map(p=>p[0]).filter(k=>k.startsWith('社区 2 · ')),['社区 2 · 劉氏 · S3b']);
  const calls=[];
  const S={assertCloudPermission(){},generate:async(task,rows,q)=>{
    calls.push([q,rows.map(r=>r.id)]);
    return {output:task.includes('helpfulness')?'{"answer":"示例","helpfulness":5}':'示例'};
  }};
  const y=await F.queryCommunities(S,{graph:g,records:rs,budget:5,question:'测试'});
  assert.equal(calls.length,7);
  assert.deepEqual(calls[1],['劉氏',['S3b']]);
  assert.deepEqual(calls[4][1],['S3b']);
  assert.deepEqual(y.trace.phases[0].groups[1].sourceIds,['S3b']);
});
test('D20 缺失短称出处时，即便长称段仍在也不扩大候选',async()=>{
  const records=rs.filter(r=>r.id==='S1'), graph={...g,communities:[['劉氏']]};
  assert.equal(F.plan(records,graph,{...s,budget:5},sparse).cost[0][1],0);
  await assert.rejects(F.queryCommunities({assertCloudPermission(){},generate:assert.fail},{graph,records,budget:5}),/没有可回查/);
});
test('社区查询先验发送范围，拒绝后不发摘要',async()=>{
  let calls=0;
  const S={assertCloudPermission(rows,allowed){assert.equal(rows,rs);if(!allowed)throw Error('未同意');},generate(){calls++;}};
  await assert.rejects(F.queryCommunities(S,{graph:g,records:rs,budget:5,allowCloud:false}),/未同意/);
  assert.equal(calls,0);
});
test('D19 第二组保留完整英文，翻组焦点落回可用按钮',()=>{
  const x=lab('D19');x.render();const dialog={querySelector:()=>({setAttribute(){}}),addEventListener(){}};
  let active,buttons;
  x.host.dialog=()=>({closest:()=>dialog,set innerHTML(html){
    this.html=html;
    buttons=['prior','more'].map(op=>({dataset:{op},disabled:html.includes(op+'-disabled'),focus(){active=op;}}));
    x.box=this;
  },querySelectorAll:q=>buttons.filter(b=>q==='button'||!b.disabled)});
  x.btn=(op,name,_,extra)=>op+'-'+extra+' '+name;
  x.network();buttons[1].onclick();
  assert.ok(x.box.html.includes('criticism')&&x.box.html.includes('history')&&!x.box.html.includes('…'));
  assert.equal(active,'prior');buttons[0].onclick();assert.equal(active,'more');
});
for(const id of ['D18','D19'])test(id+' 重建、改规则与重新载入均不得替孤立首节点借边',()=>{
  const x=lab(id);
  Object.assign(x.s,{terms:'劉氏子元\n史德\n心術',node:0,groupIndex:1,edge:0});
  for(const op of (id==='D18'?['render','graph-local']:['render','alias','edit','exact'])){
    if(op==='graph-local')x.act(op,null,op,{});
    else if(op!=='render')x.act('entityRule',op,'entityRule:'+op,{});
    const page=x.render();
    assert.equal(x.s.edge,-1);assert.equal(x.s.groupIndex,0);
    assert.ok(!page.includes('查 S4、S6b'));
    const g=x.graph();assert.deepEqual(g.nodes[x.s.node].sources,['S1']);
    x.act('edge',null,'edge',{value:'0'});
    assert.equal(x.s.edge,0);assert.equal(x.s.groupIndex,1);
    assert.ok(x.render().includes('查 S4、S6b'));
    x.act('node',null,'node',{value:'0'});
    assert.equal(x.s.edge,-1);assert.equal(x.s.groupIndex,0);
    x.act('edge',null,'edge',{value:''});assert.equal(x.s.edge,-1);
    x.s.edge=0;x.s.groupIndex=1;
  }
});
test('D18 空图恢复、换社区、改选边、恢复原端点',()=>{
  const x=lab('D18');x.s.terms='';x.render();
  assert.equal(x.s.edge,-1);assert.equal(x.s.groupIndex,-1);
  x.s.terms=F.initial.D18.terms;x.render();
  x.act('groupIndex',null,'groupIndex',{value:'1'});
  assert.equal(x.s.edge,-1);
  x.act('edge',null,'edge',{value:'2'});
  const g=x.graph();x.selectNode(g,g.nodes.findIndex(n=>n.id===g.edges[2].target),2);
  const id=g.nodes[x.s.node].id;
  x.render();assert.equal(x.s.edge,2);assert.equal(g.nodes[x.s.node].id,id);
  x.act('graph-local',null,'graph-local',{});assert.equal(x.s.edge,0);
});
