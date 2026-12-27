// 候选，未经教师确认。第九周附录，公开材料与合成输入。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=n=>readFileSync(new URL('../prototype/'+n,import.meta.url),'utf8');
function fixture(){
  const window={addEventListener(){}}, saved=new Map(), registry={};
  const context=vm.createContext({window,setTimeout(){},HTMLElement:class{querySelector(){return null;}},document:{addEventListener(){},querySelector(){return null;},dispatchEvent(){}},
    URLSearchParams,location:{search:''},CustomEvent:class{},crypto,AbortController,DOMException,
    localStorage:{setItem:(k,v)=>saved.set(k,v),getItem:k=>saved.get(k),removeItem:k=>saved.delete(k)}});
  for(const f of ['data/data.js','data/w09-public.js','data/w09-cards.js','deck-core.js','w09-lib.js','w09-core.js','w09-labs1.js','w09-labs3.js']){
    if(f==='w09-labs3.js'){
      const register=window.Deck.register;
      window.Deck.register=(tag,cls)=>{registry[tag]=cls;register(tag,cls);};
      window.Deck.rerender=(el,html)=>el.html=html;
    }
    vm.runInContext(read(f),context,{filename:f});
  }
  const {DATA,parseConceptMd,store}=window.Deck;
  const make=(tag,patch={})=>{
    const el=new registry[tag]();
    el.key='page/'+tag;
    el.s={...el.defaults?.(),...patch};
    if(tag!=='concept-table')el.render();
    return el;
  };
  return {...window.W9.appendix,make,DATA,parseConceptMd,store,doc:DATA.glossary,src:window.W9.Mat.entries()};
}
const original=()=>JSON.parse(read('../../../docs/week09/glossary.json'));
test('D25 全部二十格有操作，原十四处入口、六处空格',()=>{
  const {make,DATA}=fixture();
  let count=0;
  for(let i=0;i<4;i++)for(let j=0;j<5;j++){
    const el=make('matrix-lab',{open:i+'|'+j});
    assert.equal(el.html.match(/data-cell=/g).length,20);
    const id=el.html.match(/data-goto="(D\d+)"/)?.[1];
    if(id){count++;assert.ok(DATA.pages.some(p=>p.id===id));}
    else assert.match(el.html,/本讲未用这一组合/);
  }
  assert.equal(count,14);
});
test('D25 既有稀疏自填行仍按列显示，不把输入作为标签',()=>{
  const {make}=fixture();
  const el=make('matrix-lab',{mine:[{name:'<例>',cells:[null,null,'<读>']}],open:'1|2',edit:true});
  assert.match(el.html,/&lt;读&gt;/);assert.equal(el.html.match(/已写/g).length,1);
  assert.doesNotMatch(el.html,/<例>/);
});
test('D25 王珪单列为身后材料',()=>assert.match(fixture().make('matrix-lab',{tab:1,point:4}).html,/卷三一二/));
test('D26 所有十九条中有正文八条、可送缺文八条、禁送三条',()=>{
  const {src,sourceView}=fixture();
  const all=src.map(sourceView);
  assert.equal(all.length,19);
  assert.equal(all.filter(x=>x.flag.endsWith('有正文')).length,8);
  assert.equal(all.filter(x=>x.flag.endsWith('缺正文')).length,8);
  assert.equal(all.filter(x=>!x.allowed).length,3);
});
for(const value of [false,undefined,null,'true',1])test('D26 禁止展示未经明确许可的录文 '+value,()=>{
  const {sourceView}=fixture();
  const v=sourceView({title:'测试',sendable:value,text:'不应显示'});
  assert.ok(!v.allowed);assert.doesNotMatch(JSON.stringify(v),/不应显示/);
});
test('D26 跨年、原书页与连续页码不混用，电子本不冒充纸本',()=>{
  const {sourceView,src}=fixture();
  for(const [id,match] of [['liang-xindalu',/1903 年底写作 · 1904 刊行/],['liang-wenye',/原书页/],['zhang-kuangmiu-dated',/全集连续页码/],['datsuaron-punct',/电子文本段落/]]){
    assert.match(sourceView(src.find(x=>x.id===id)).parts[0][1],match);
  }
});
test('D26 三组资源、十三个入口、九个二维码，切类清旧选项',()=>{
  const {resourceList,make}=fixture();
  const all=['文本','仿真框架','模型内部'].flatMap(x=>resourceList(x));
  assert.equal(new Set(all.map(r=>r[0])).size,13);
  let images=0;
  for(const [i,name] of all){
    const {html}=make('res-lab',{tab:1,res:i});
    assert.ok(html.includes('<h2>'+name+'</h2>'));
    const qr=html.match(/src="(assets\/qr\/[^"]+)"/)?.[1];
    if(qr){assert.ok(read(qr).includes('svg'));images++;}
    assert.match(html,/href="https:/);
  }
  assert.equal(images,9);
  assert.doesNotMatch(make('res-lab',{tab:1,kind:'模型内部',res:0}).html,/TimeChara/);
});
test('D27 四组 32 词、六栏与讲解页一一核对，前周提示四条',()=>{
  const {doc,entries,validate,DATA}=fixture();
  const list=entries(validate(doc),-1,'');
  assert.equal(list.length,32);assert.equal(doc.categories.length,4);assert.equal(doc.previous.length,4);
  for(const t of list){
    assert.equal(Object.keys(t.fields).length,6);
    assert.ok(DATA.pages.find(p=>p.id===t.first_slide).concepts.includes(t.term));
  }
});
test('D27 课件原稿 Markdown 与 JSON 同内容',()=>{
  const {parseConceptMd,validate}=fixture();
  const md=validate(parseConceptMd(read('../../../docs/week09/concepts.md')));
  assert.deepEqual(JSON.parse(JSON.stringify(md)),original());
});
test('D27 按组、按正文、按英文检索',()=>{
  const {entries,doc}=fixture();
  assert.equal(entries(doc,3,'DYNAMICAL')[0].first_slide,'D19');
  assert.equal(entries(doc,0,'DYNAMICAL').length,0);
  assert.ok(entries(doc,-1,'傅正').length||entries(doc,-1,'演员').length);
});
test('D27 动力系统按原表显示下标',()=>{
  const {entries,doc,sections,formatFormula}=fixture();
  assert.match(formatFormula(sections(entries(doc,-1,'dynamical')[0])[0][1]),/x<sub>t\+1<\/sub> = x<sub>t<\/sub>/);
});
test('D27 对分段中的扩展汉字按码点计',()=>{
  const {blocks}=fixture();const s='𠮷'.repeat(177);
  assert.equal(blocks(s).join(''),s);assert.equal(Array.from(blocks(s)[0]).length,88);
});
for(const [what,corrupt] of Object.entries({
  '空表':d=>d.categories=[],'空组':d=>d.categories[0].terms=[],
  '重词':d=>d.categories[1].terms.push(d.categories[0].terms[0]),
  '不存在页':(d,t)=>t.first_slide='D92','回链自身':(d,t)=>t.first_slide='D27',
  '正文格式':(d,t)=>t.paragraphs=[0],'错栏':(d,t)=>t.fields={bad:'a'},
  '导读格式':d=>d.intro={},'前周格式':d=>d.previous=[{}]
}))test('D27 '+what+' 保留本机原表',async()=>{
  const {make,store,doc}=fixture(),el=make('concept-table',{tab:2});
  el.doc=el.local=doc;store.set('concepts',doc);
  const bad=original();corrupt(bad,bad.categories[0].terms[0]);
  await el.change({dataset:{k:'file'},files:[{name:'test.json',text:()=>JSON.stringify(bad)}]});
  assert.match(el.msg,/导入失败/);assert.equal(el.doc,doc);assert.equal(JSON.stringify(store.get('concepts')),JSON.stringify(doc));
});
test('D26 公开短题可区分，同题不同版本保留原题、页码与时间性质',()=>{
  const {src,sourceLabel,sourceView}=fixture();
  assert.equal(new Set(src.map((x,i)=>sourceLabel(x,i).split(' · ').slice(1).join(' · '))).size,19);
  for(const x of src){
    assert.doesNotMatch(sourceLabel(x,0),/位置查全题/);
    const text=sourceView(x).parts[0][1];
    assert.ok(text.includes(x.title)&&text.includes(x.date_kind.split("（")[0]));
  }
});
test('D26 正文分段保留空白、换行和扩展汉字',()=>{
  const {blocks,src}=fixture();
  for(const raw of [' 𠮷\n 甲\n\n乙\n丙\n '.repeat(20),...src.map(x=>x.text).filter(Boolean)])
    assert.equal(blocks(raw,88,true).join(''),raw);
});
test('D25 自填中只有一个选中格，另一个选中控件是模式标签',()=>{
  const {make}=fixture();
  const el=make('matrix-lab',{mine:[{name:'自选',cells:[]}],edit:true});
  assert.equal(el.html.match(/aria-pressed="true"/g).length,2);
});
test('D26 章氏署年不作写作区间，同号另题不套用原书日期说明',()=>{
  const {src,sourceView,sourceLabel}=fixture(),x=src.find(x=>x.id==='zhang-kuangmiu-dated');
  const when=sourceView(x).parts[0][1];
  assert.match(when,/署年 1900 · 约 1903 脱稿 · 1904 出版/);
  const other={...x,title:'另一条'};
  assert.doesNotMatch(sourceView(other).parts[0][1],/脱稿/);
  assert.match(sourceLabel(other,0),/另一条/);
});

test('D26 查时点逐条解析包与包内序号，包括同题不同版本',()=>{
  const {locateSource,src}=fixture();
  const groups=new Map();
  for(const x of src){
    const {pack,item}=locateSource(x.id);
    const last=groups.get(pack)??-1;
    assert.equal(item,last+1);
    groups.set(pack,item);
  }
  assert.ok(groups.size>1);
  assert.equal(locateSource('不存在'),null);
  assert.equal(locateSource('liang-kaiming').item,5);
  assert.notEqual(locateSource('fukuzawa-zenshu-10-238').pack,locateSource('liang-qingdai').pack);
});
test('D26 退出临时核对会恢复时点、原选择、段号和既有教师决定',()=>{
  const {locateSource,timeLookup,src,store}=fixture();
  const s={pack:locateSource('liang-qingdai').pack,sel:['liang-qingdai'],item:6,tp:'1899',
    pages:{a:2},permissions:{'liang-qingdai':'保留'}};
  const old=JSON.stringify(s);
  const gate={s,key:'page/D09',classList:{add(){},remove(){}},defaults:()=>({pages:{},tab:0}),render(){}};
  store.set(gate.key,s);
  for(const x of src){
    const where=locateSource(x.id),close=timeLookup(gate,x.id,where);
    assert.equal(gate.s.pack,where.pack);
    assert.equal(gate.s.item,where.item);
    assert.equal(gate.s.tp,'1899');
    assert.equal(gate.s.sel.join(),x.id);
    assert.equal(!!gate.s.permissions['liang-qingdai'],where.pack===s.pack);
    gate.s.tp='1910';gate.s.pages.a=4;gate.s.permissions['liang-qingdai']=null;
    gate.s.sel.push('试填');store.set(gate.key,gate.s);close();
    assert.equal(gate.key,'page/D09');
    assert.equal(gate.s,s);
    assert.equal(JSON.stringify(s),old);
    assert.equal(JSON.stringify(store.get(gate.key)),old);
    assert.equal(store.get('page/D26/lookup'),undefined);
  }
});

test('D26 三个版本在同屏标明位置、许可和有无正文，正文随选中版本改变',()=>{
  const {src,parallelText,make}=fixture();
  assert.equal(parallelText(src,src[0]),'');
  for(let i=0;i<3;i++){
    const x=src[14+i],html=parallelText(src,x);
    assert.equal(html.match(/aria-pressed="true"/g).length,1);
    assert.ok(html.includes(`data-k="edition${i}" aria-pressed="true"`));
    assert.equal(html.match(/电子全文/g).length,2);
    assert.equal(html.match(/可送 · 有正文/g).length,2);
    assert.match(html,/岩波全集.*原书页 238.*禁送 · 仅书目/);
    assert.ok(make('res-lab',{src:x.id,panel:1}).html.includes(html));
  }
});
test('D26 不沿用被替换的正文状态、页码和许可，不暴露禁送内容',()=>{
  const {src,parallelText}=fixture();
  const es=src.map(x=>({...x}));
  es[14].text='';
  es[15].sendable=false;
  es[16].text='不应出现的文字';
  es[16].page={system:'原书页',value:'267'};
  const html=parallelText(es,es[14]);
  assert.match(html,/原报翻刻.*可送 · 缺正文/);
  assert.match(html,/句读本.*禁送 · 仅书目/);
  assert.match(html,/原书页 267/);
  assert.doesNotMatch(html,/238|不应出现的文字/);
  es[16].title='另一题';
  assert.doesNotMatch(parallelText(es,es[14]),/岩波全集/);
});
