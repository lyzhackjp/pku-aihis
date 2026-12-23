// 候选，未经教师确认。公开样本现场计算，私有记录只在本机检查结构。
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const classes={};
const ctx=vm.createContext({setTimeout,performance,document:{addEventListener(){},querySelectorAll(){return[]},dispatchEvent(){}},HTMLElement:class{},CustomEvent:class{},
  window:{addEventListener(){},Deck:{store:{get:(k,d)=>d,set(){}},register:(tag,cls)=>classes[tag]=cls,esc:x=>String(x??'').replaceAll('<','&lt;')}}});
for(const script of ['data/data','data/public/week08-public-pack','week08-core','week08-labs','opening-data','opening','week08-labs2','week08-d18','week08-labs4','evidence'])
  vm.runInContext(readFileSync(new URL('../prototype/'+script+'.js',import.meta.url),'utf8'),ctx);
const {W8:W,W8Evidence:E,W8L4:G,DECK_DATA:data}=ctx.window;
await W.Pack.loadPublic();
function make(tag,values={}){
  const x=new classes[tag+'-lab']();x.s={...x.initial,...values};x.save=()=>{};
  return x;
}
for(const [id,tag] of [[11,'compare'],[13,'diary'],[14,'verify'],[15,'agent'],[16,'gazetteer']]){
  const x=make(tag);
  test(tag+' 页表与按钮同序，词条与原页可查',()=>{
    assert.equal(x.tabs.join('/'),data.pages[id].steps.join('/'));
    for(const word of x.terms)assert.ok(data.glossary.categories.flatMap(c=>c.terms).some(t=>t.term===word&&t.first_slide));
  });
  for(const label of x.tabs)test(tag+' · '+label+' 默认路径',()=>{
    const result=x.view(label);assert.ok(result.length>12);assert.doesNotMatch(result.replace(/data:image[^"]+/g,""),/undefined|NaN|<script/);
  });
}
const graph=id=>W.graph(W.Mat.get(id),{directed:false,allNodes:true});
test('重连一百次，种子可复现，保度且没有重边和自环',()=>{
  const g=graph('toy7'),s=make('compare').s,a=E.simulate(g,s);
  assert.equal(a.vals.length,100);assert.deepEqual(a,E.simulate(g,s));assert.ok(a.swaps>0);
  for(let i=0;i<100;i++){
    const r=W.rewire(g,+s.seed+i);
    assert.deepEqual(W.stats(r).deg,W.stats(g).deg);
    assert.equal(new Set(r.edges.map(x=>[x.s,x.t].sort().join('/'))).size,g.edges.length);
    assert.ok(r.edges.every(x=>x.s!==x.t));
  }
});
test('未标属性不默认判作相同',()=>{
  const g=graph('toy7'),s={metric:'same',attr:'none'};
  assert.equal(E.measure(g,s),null);
  const nodes=g.nodes.map((x,i)=>({...x,attrs:{none:i<2?'A':''}}));
  assert.equal(E.measure({...g,nodes},s),1);
});
test('空号与未标分开，两种分母',()=>{
  for(const n of ['83 / 2,497 = 3.32%','169 / 1,565 = 10.80%','83 / 2,155 = 3.85%','169 / 1,235 = 13.68%','31 行空号','1,566','未标 330'])assert.ok(E.counts(1).includes(n),n);
  assert.match(E.counts(0),/未标 342/);
});
test('日记按材料和条目存证，重名同关系不重复，回文定位、删除',()=>{
  const d=make('diary');assert.equal(E.passage(d.s).p.id,'RS08');
  d.s.pick='不存在的字串';d.update('add');assert.match(d.error,/照录/);
  d.update('who','姫井子');d.update('rel','拜访');d.update('add');
  const c=E.passage(d.s);assert.match(E.diaryCSV(c),/姫井子","拜访","不明","\d+/);
  d.update('locate','0');assert.equal(d.s.pick,'姫井子');d.update('add');assert.match(d.error,/已登记/);
  d.update('mat','pepys-1660-01');assert.equal(E.passage(d.s).rows.length,0);
  d.update('mat',c.m.id);d.update('pid',c.p.id);assert.equal(E.passage(d.s).rows.length,1);
  d.update('del','0');assert.equal(E.passage(d.s).rows.length,0);
});
test('九人三十六对，九对有据，影印订年保留旧文本',()=>{
  const old=W.Mat.text('practice2').text;assert.match(old,/李氏，以七月/);
  assert.equal(E.epitaph().replace('嘉祐三年',''),old);
  assert.equal(new Set(E.pairs.map(p=>[p.a,p.b].sort().join('/'))).size,36);
  assert.equal(E.pairs.filter(p=>p.rel&&p.quote).length,9);
});
test('零删边、固定种子与并列名次',()=>{
  const g=graph('wang2022-shenzong'),s=make('verify').s;
  assert.equal(E.removal(g,{...s,p:'0'}).rate,1);
  assert.deepEqual(E.removal(g,s),E.removal(g,s));
  assert.equal(E.correlation([1,1,2],[3,3,2]),-1);
  assert.equal(E.correlation([1,1,1],[1,2,3]),null);
});
test('修改提法属于练习，回放保持不动',()=>{
  const d=make('agent'),P=W.Pack.pub(),before=JSON.stringify(P.runs);
  for(let i=0;i<5;i++)d.update('append',i);
  assert.equal(E.flags(d.s.mine).filter(Boolean).length,5);
  d.update('run','agent_good_padgett');assert.match(d.view('复算'),/原表不见 3 对/);
  assert.equal(before,JSON.stringify(P.runs));
  const a=E.medici(P.materials.padgett,P.runs.agent_good_padgett.final);
  assert.equal(a.next.length,6);assert.equal(a.sizes.length,3);assert.equal(a.sizes[0],11);
});
test('查询缺页不能当作无对应，十五处出处都能回读',()=>{
  assert.equal(E.bins('1050').未查全.length,15);
  for(const it of G.D16_ITEMS){
    const t=it.src==='宋史'?W.Mat.text('songshi_w7').text:E.epitaph();
    assert.ok(t.replace(/[\s，。、：；「」“”！？]/g,'').includes(it.quote),it.name);
  }
});
test('不同年代分别记选择，排除封号两边通用',()=>{
  const s=make('gazetteer',{sel:'延安'}).s;
  E.annotate(s,'choose','x');E.annotate(s,'yr','');assert.equal(s.pick.延安,undefined);
  E.annotate(s,'skip');E.annotate(s,'yr','1050');assert.equal(s.pick.延安,'x');assert.ok(s.notPlace.延安);
});
test('十五个家族的标注留在图框内，重连与原图使用同一组点位',()=>{
  const x=make('compare',{mat:'padgett',sampled:true});
  const labels=html=>[...html.matchAll(/<text x="([.\d]+)" y="([.\d]+)" class="">(\w+)<\/text>/g)].map(([,a,b,t])=>[+a,+b,t]);
  const items=labels(x.view('结构'));assert.equal(items.length,15);
  for(const [a,b,t] of items){
    assert.ok(a+t.length*11<=510 && b>18 && b<274,t);
    assert.ok(!items.some(([u,v])=>u>a&&u-a<11*t.length+20&&Math.abs(v-b)<21),t);
  }
  assert.deepEqual(labels(x.view('对照')),items.concat(items));
});
test('两次回放都能就地逐行核原网，按两列筛出六条，返回仍在所选回放',()=>{
  for(const run of ['agent_good_padgett','agent_bad_padgett']){
    const a=make('agent',{run,tab:4});const before=a.view('复算');a.update('inspect','');
    assert.match(a.view('复算'),/原表 20 条婚姻边/);
    const count=pages=>Array.from({length:pages},(_,i)=>{a.update('listPage',i);return a.view('复算').split('<tbody>')[1].split('</tbody>')[0].split('<tr>').length-1;}).reduce((a,b)=>a+b,0);
    assert.equal(count(4),20);a.update('only','');assert.equal(count(2),6);a.update('inspect','');
    assert.equal(a.view('复算'),before);
  }
});
test('十五处地名逐一回原标点段，游离后回标记处、再返回且保留筛选',()=>{
  const a=make('gazetteer',{yr:'',notPlace:{延安:true}});
  for(const it of G.D16_ITEMS){
    a.update('sel',it.name);const before=a.view('原句');a.update('inspect','');
    const needle=a.view('原句').match(/<mark>(.+?)<\/mark>/)[1];
    assert.equal(needle.replace(/[\s，。、：；「」“”！？]/g,''),it.quote);
    if(it.name==='常州')assert.match(a.view('原句'),/嘉祐三年/);
    a.update('leaf','1');a.update('inspect','');assert.equal(a.view('原句'),before);
  }
});
test('判断各项的依据就地展开，切换目录不继承其他课页的材料',()=>{
  const a=make('verify',{judge:'保留',p:'20'});
  for(const [k,pattern] of [['back',/又有姻好之舊/],['sens',/余 24 行/],['indep',/珪以文學進/]]){
    a.update('dir',k);const orig=a.view('判断');a.update('inspect','');
    assert.match(a.view('判断'),pattern);a.update('inspect','');assert.equal(a.view('判断'),orig);
  }
});
test('原签刷新等到后台返回后自动重绘，部分失败不报零，换年分开，重试可恢复',async()=>{
  const x=make('gazetteer',{tab:'3',sel:'延安',notPlace:{延安:true}});
  const rendered=[];
  let attached=true;
  ctx.document.querySelectorAll=tag=>attached&&tag==='gazetteer-lab'?[x]:[];
  ctx.AbortSignal=AbortSignal;
  ctx.window.W8_SITE={public:true};
  ctx.window.Deck.store.get=(k,d)=>k==='w8/D16'?x.s:d;
  x.classList={add(){}};x.closest=()=>true;x.render=()=>rendered.push(x.view('上图'));
  const point={'xy coordinates':'103,30',sys_id:'p1',name:'成都','object type':'POINT','feature type':'县'};
  const ok=places=>({ok:true,json:async()=>({placenames:places})});
  ctx.fetch=async u=>{
    const a=new URL(u).searchParams,n=a.get('n');
    if(n==='常州'&&a.get('yr'))throw Error('断网');
    if(n==='成都'||n==='延安')return ok([point]);
    return ok([]);
  };
  x.setup();
  assert.match(rendered[0],/正在查询地名/);
  assert.doesNotMatch(rendered[0],/0 个地名上图/);
  attached=false;attached=true; // 同一课页装配时先移出再接回，初始化只执行一次。
  await G.ensureTG('1050');
  assert.ok(rendered.some(t=>t.includes('暂有 1 个地名上图')&&t.includes('后台查询中')));
  assert.match(rendered.at(-1),/查询失败 1 次/);
  assert.match(rendered.at(-1),/延安 · 已排除/);
  assert.equal(G.tgStatus('').failed,0);
  ctx.fetch=async()=>ok([]);await x.query(G.D16_ITEMS.filter(x=>x.name==='常州'));
  assert.equal(G.tgStatus('1050').failed,0);
  assert.match(rendered.at(-1),/1 个地名上图/);
  assert.doesNotMatch(rendered.at(-1),/未查全|暂有/);
  attached=false;assert.deepEqual(ctx.document.querySelectorAll('gazetteer-lab'),[]);
});
