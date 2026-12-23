// 候选，未经教师确认。只加载公开课件。可选本机包只用于核数。
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const registry={};
const ctx=vm.createContext({
  document:{addEventListener(){},querySelectorAll(){return[]},dispatchEvent(){}},
  HTMLElement:class{}, CustomEvent:class{},
  window:{addEventListener(){},Deck:{store:{get:(k,d)=>d,set(){}},register:(tag,cls)=>registry[tag]=cls,esc:s=>String(s??''),pageById:id=>ctx.window.DECK_DATA.pages.find(p=>p.id===id)}}
});
for(const script of ['data/data','data/public/week08-public-pack','week08-core','week08-labs','opening-data','opening'])
  vm.runInContext(readFileSync(new URL('../prototype/'+script+'.js',import.meta.url),'utf8'),ctx);
const {W8:W,W8Opening:O,W8OpeningData:D,DECK_DATA:data}=ctx.window;
await W.Pack.loadPublic();
const example=W.Mat.get('cbdb-wanggui-excerpt');
const probe=(m,opts={})=>O.filtered(m,{off:[],...opts});
test('节录按记录与人物分开计数，六条纪念文字',()=>{
  const {g,hub}=probe(example);
  assert.deepEqual([g.records,g.nodes.length-1,hub],[30,25,'1845']);
  const a=probe(example,{memorial:true});
  assert.deepEqual([a.g.records,a.g.nodes.length-1],[24,19]);
  assert.equal(probe(example,{refOnly:true}).shown.length,24);
  assert.equal(probe(example,{off:probe(example).types}).g.nodes.length,0);
  assert.equal(probe(example).rows.filter(x=>/華陽集/.test(x.ref)).length,10);
});
test('鄭戩条不造出处，另查李氏条，标题与电子录文分行',()=>{
  assert.equal(example.edges.find(x=>x.row===12).ref,'[n/a]');
  const h=W.findInHuayangji(example.edges.find(x=>x.row===28).ref)[0];
  assert.equal(h.juan,51);
  const parts=O.passages(h);
  assert.match(parts[0].txt,/丹陽郡夫人李氏墓誌銘/);
  assert.match(parts[1].txt,/〔嘉祐三年〕/);
  assert.match(parts.map(x=>x.txt).join(''),/女二人長適翰林學士起居舍人王珪/);
  assert.equal(parts.slice(1).some(x=>x.txt.includes('〔篇题〕')),false);
});
test('其他材料不删度最高者，反向边、重复行和无效行分开处理',()=>{
  const r=probe(W.Mat.get('padgett'));
  assert.equal(r.hub,undefined);
  assert.equal(r.g.nodes.length,15);
  const toy={nodes:[],edges:[{s:1,t:2},{s:2,t:1},{s:2,t:1},{s:1,t:1},{s:'',t:3}],declare:{directed:true}};
  const {g}=probe(toy);assert.deepEqual([g.records,g.edges.length],[3,2]);
});
test('三种读法、六单位、五则质疑均有课程依据及有效页号',()=>{
  assert.deepEqual([D.D02_STAGES.length,D.D02_UNITS.length,D.D02_CRIT.length],[3,6,5]);
  for(const id of [...D.D02_UNITS,...D.D02_MODELS,...D.D02_CRIT.map(x=>x.try)].map(x=>x.find(y=>/^D\d\d$/.test(y))))assert.ok(data.pages.some(p=>p.id===id));
});
test('四题、十六格、资源组合与空集',()=>{
  const x=new registry['scale-sort']();
  x.s={...x.initial,pick:{},show:true};x.save=()=>{};
  assert.match(x.view('分题'),/尚未作答/);
  x.update('pick','both');
  assert.match(x.view('分题'),/你选了往返/);
  assert.equal(D.D03_Q.map(x=>x.a).join(','),'both,close,both,both');
  assert.equal(D.FIG_METHODS.flat().length,16);
  assert.equal(O.resources({dm:'文本',dobj:'人物'}).length,0);
  assert.ok(O.resources({dm:'网络',dobj:'人物'}).some(x=>x[0]==='CBDB'));
});
test('同一组政体比较前后，未知剔除后差距消失',()=>{
  const x=new registry['source-lab']();
  x.s={...x.initial,miss:'absent'};
  assert.match(x.view('缺失值'),/之前 2\/3，之后 2\/3/);
  x.s.miss='drop';
  assert.match(x.view('缺失值'),/之前 2\/8，之后 6\/8/);
  assert.deepEqual({...O.missing(false)},{n:8,before:2,after:6});
  assert.deepEqual({...O.missing(true)},{n:3,before:2,after:2});
});
for(const tag of ['hero-cover8','wanggui-lab','distant-stages','scale-sort','source-lab']){
  const el=new registry[tag]();
  el.s={...el.initial}; el.save=()=>{};
  for(const tab of el.tabs||['封面'])test(tag+' · '+tab,()=>{
    assert.doesNotMatch(el.view(tab),/undefined|NaN|\[object Object\]/);
  });
}
test('王珪条目、换表、条件清空和返回',()=>{
  const x=new registry['wanggui-lab']();x.s={...x.initial};x.save=()=>{};
  x.view('看图');x.s.judge='甲';x.update('rowKey','24');
  assert.match(x.view('回读'),/另查李氏条/);
  x.update('rowKey','25');assert.match(x.view('回读'),/读卷51原文/);
  x.update('detail','1');assert.match(x.view('回读'),/丹陽郡夫人/);
  x.update('memorial',true);assert.doesNotMatch(x.view('回读'),/丹陽郡夫人/);
  x.update('mat','padgett');assert.equal(x.s.judge,'');assert.equal(x.s.memorial,false);
  x.update('mat','cbdb-wanggui-excerpt');assert.equal(x.s.judge,'甲');
});
test('公开材料的全部对照字段、原值、出处和无记录情况',()=>{
  const x=new registry['source-lab']();x.s={...x.initial};
  for(const m of W.Mat.list('network')){
    x.s.a=m.id;
    for(const k of ['time','refs','unit','missing','nature','license','location','time_precision','edge_meaning']){
      x.s.field=k;assert.doesNotMatch(x.view('对照'),/NaN|undefined/);
    }
  }
});
if(process.env.WEEK08_LOCAL_PACK)test('本机档案另核全表 · 不写出原行',()=>{
  const m=JSON.parse(readFileSync(process.env.WEEK08_LOCAL_PACK)).materials['cbdb-wanggui'];
  const {rows,g}=probe(m), a=probe(m,{memorial:true});
  assert.deepEqual([rows.length,g.nodes.length-1,a.shown.length,a.g.nodes.length-1],[97,84,24,19]);
  assert.equal(rows.filter(x=>/華陽集/.test(x.ref)).length,63);
  assert.equal(probe(m,{refOnly:true}).shown.length,80);
  assert.deepEqual(Array.from(W.LECTURE_GROUPS,([,keys])=>rows.filter(x=>keys.includes(x.type)).length),[54,8,11,8,4,6,4,2]);
});
test('翻段按方向恢复焦点，首尾同值不串键，回边表聚焦原文入口',()=>{
  const x=new registry['wanggui-lab']();x.s={...x.initial};x.save=()=>{};
  x.view('看图');x.update('rowKey','25');
  let active;
  const render=()=>{
    const items=Array.from(x.view('回读').matchAll(/<button [^>]*data-o="([^"]+)" data-v="([^"]*)"(?: data-step="([^"]+)")?[^>]*>([^<]+)<\/button>/g),
      ([,o,v,step,label])=>({dataset:{o,v,step},label,focus(){active=this;}}));
    return {querySelectorAll:()=>items,items};
  };
  const move=(item,label)=>{
    active=null;
    x.update(item.dataset.o,item.dataset.v);
    const root=render();
    O.restore(root,O.focusId(item));
    assert.equal(active?.label,label);
    return root;
  };
  let root=move(render().items.find(b=>b.label==='读卷51原文'),'下一段');
  for(let i=1;i<=9;i++)root=move(active,'下一段');
  assert.equal(+x.s.fragment,8);
  for(let i=1;i<=9;i++)root=move(root.items.find(b=>b.label==='上一段'),'上一段');
  assert.equal(+x.s.fragment,0);
  move(root.items.find(b=>b.label==='返回边表'),'读卷51原文');
  assert.equal(x.s.rowKey,'25');
});
