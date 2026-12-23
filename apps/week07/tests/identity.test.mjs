// 候选，未经教师确认。按现有脚本装入顺序运行，课堂包仅作自选本机验证。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read = file => readFileSync(new URL('../prototype/'+file,import.meta.url),'utf8');
const config=JSON.parse(read('deck.config.json'));
const data=JSON.parse(read('../../../docs/week07/page-map.json'));
// 沿用真实脚本，视口与操作另用浏览器验收。
class DOMParser {parseFromString(){return {querySelector(){return null}}}}
const storage=new Map(), ctors={}, events={};
const document={
  addEventListener(){},querySelectorAll(){return []},querySelector(){return null},
  dispatchEvent(){},getElementById(){return {append(){},content:{cloneNode(){}}}}
};
const ctx=vm.createContext({
  document, DOMParser, HTMLElement:class {}, customElements:{define(k,c){ctors[k]=c;}},
  CustomEvent:class {},structuredClone,URLSearchParams,location:{hash:'',search:''},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  addEventListener(k,f){(events[k]??=[]).push(f);}
});
ctx.window=ctx;
for(const filename of ['data/data.js','data/public/week07-public-pack.js',...config.scripts])
  vm.runInContext(read(filename),ctx,{filename});
events.DOMContentLoaded[0]();
const {Pack,Evidence}=ctx.W7;
await Pack.loadPublic();
const pub=Pack.get();
function view(n,s={}) {
  storage.clear();
  const localName=config.bodies['D'+n];
  const el=new ctors[localName]();
  Object.assign(el,{localName,addEventListener(){},setAttribute(){},classList:{add(){}},querySelectorAll(){return []},querySelector(){return null}});
  el.connectedCallback();Object.assign(el.s,s);el.render();
  return el;
}
const act=(el,op)=>el.act({dataset:{op}});
const keys=(e,values)=>values.forEach(v=>assert.ok(e.innerHTML.includes(v),String(v)));
const set=(e,k,value)=>e.update({tagName:'SELECT',dataset:{k},value});
for(const n of [10,11,12,14,16])test('D'+n+' 原号、查词与收回',()=>{
  const e=view(n);keys(e,['op-foot','D'+n,'查概念']);
  for(const t of ctx.W7Folio.words[n]){
    act(e,'word:'+t);keys(e,['完整词条']);act(e,'word:'+t);keys(e,['查概念']);
  }
  assert.equal(e.key,'w7-d'+n);
});
for(const [t,num] of [['一陽斎',4],['国貞',2],['香蝶楼',2],['五渡亭',1],['一雄斎',1],['梅蝶楼',1]])
  test('D10 按记录计 '+t,()=>{
    const e=view(10);act(e,'pick:'+t);keys(e,['出现在 '+num+' 条记录']);
    assert.equal((e.innerHTML.match(/<path /g)||[]).length,num);
    assert.equal(e.innerHTML.includes('1777'),false);
  });
test('D10 同一人翻读 23 条异称与三种代数',()=>{
  const e=view(10);act(e,'record:2');keys(e,['23 条','00272461']);act(e,'offset:5');keys(e,['歌川, 丰国']);
  act(e,'tab:count');for(const [k,v] of [['self','二代'],['ichiyo','一世'],['ndl','三世']]){
    act(e,'count:'+k);keys(e,['00272461','<mark>'+v+'</mark>']);
  }
});
for(const [mat,n,missing] of [['ruiko',10,'割注缺 1／4'],['dnsr',11,'括注缺 7／8']]){
  test('D11 '+mat+' 逐处核回转录与识读',()=>{
    const e=view(11,{mat,tab:'diff'});
    for(let i=0;i<n;i++){
      set(e,'spot',i);keys(e,[missing]);
      assert.ok(!/未见该字串|请逐段核对|undefined|NaN/.test(e.innerHTML),mat+i);
    }
  });
  test('D11 '+mat+' 分段拼回全本',()=>{
    const e=view(11,{mat,tab:'full'});
    for(const [which,key] of [['ref','reference'],['ocr','ndlocr']]){
      const id=(mat==='ruiko'?'ukiyo_toyokuni3':'dnsr_9-1_p1')+'_'+key;
      const str=pub.teach.reference[id]||pub.teach.inputs[id];
      act(e,'which:'+which);
      let readback='';
      const total=Number(e.innerHTML.match(/<b>1 \/ (\d+)<\/b>/)?.[1]||1);
      for(let j=0;j<total;j++){
        act(e,'offset:'+j);
        const piece=e.innerHTML.match(/<p class="op-source">([\s\S]*?)<\/p>/)[1];
        assert.ok(piece.replace(/\n$/,'').split('\n').length<=5);
        assert.ok([...piece].length<=105);
        readback+=piece;
      }
      assert.equal(readback,ctx.Deck.esc(str));
    }
  });
}
test('D11 误读、正文重出和错位分开',()=>{
  const e=view(11);keys(e,['印刷页 85','初名國貞俗稱']);
  act(e,'spot:1');keys(e,['印刷页 86','页序 53','たるに']);act(e,'tab:diff');keys(e,['不在']);
  act(e,'mat:dnsr');keys(e,['正文另见 1 次','未检出额外一次']);set(e,'spot',2);keys(e,['右馬助','字串有余']);
});
test('D12 无包能读传文，查 NIL，不能送表',()=>{
  const e=view(12);keys(e,['禹玉','參知政事','导入课堂包']);
  act(e,'tab:nil');act(e,'guess:wait');keys(e,['NIL_','null','已经作出判断']);
  act(e,'guess:nil');keys(e,['与标注相符']);act(e,'tab:decide');assert.ok(!e.innerHTML.includes('data-op="send"'));
  const rows=Evidence.rows('songshi');act(e,'send');assert.deepEqual(rows,Evidence.rows('songshi'));
});
if(process.env.WEEK07_LOCAL_PACK)test('本机课堂包 · 逐号、版本、送表、换人、NIL、移除',async()=>{
  await Pack.importFile({text:async()=>readFileSync(process.env.WEEK07_LOCAL_PACK,'utf8')});
  try{
    const e=view(12,{tab:'match'});keys(e,['同名 34 条','有详档 4 条','未取 30 条','选 1845']);
    for(let i=0;i<34;i++){
      set(e,'row',i);keys(e,i<4?['查看字段原值']:['未取此人详档']);
    }
    act(e,'tab:ver');keys(e,['20131220','2025']);assert.ok(!e.innerHTML.includes('未检出'));
    act(e,'pick:1845');keys(e,['Q16904070','person.php']);
    const count=()=>Evidence.rows('songshi').length,n=count();
    act(e,'send');assert.equal(count(),n);
    set(e,'reason','  ');act(e,'send');assert.equal(count(),n);
    set(e,'reason','宋、參知政事、禹玉，仅查四人');act(e,'send');act(e,'send');assert.equal(count(),n+1);
    assert.ok(Evidence.rows('songshi').at(-1).norm.includes('1845'));
    act(e,'pick:NIL');assert.equal(e.s.reason,'');act(e,'send');assert.equal(count(),n+1);
    set(e,'reason','教学反例');act(e,'send');assert.equal(count(),n+2);
    act(e,'pick:1845');assert.equal(e.s.reason,'宋、參知政事、禹玉，仅查四人');
    act(e,'pick:NIL');assert.equal(e.s.reason,'教学反例');
    await Pack.clear();e.packChanged();keys(e,['导入课堂包']);assert.ok(!e.innerHTML.includes('教学反例'));
  }finally{await Pack.clear();}
});
for(const [i,a,b,gz] of [[0,'1071-01-14','1071-01-20','丁卯'],[1,'1508-07-05','1508-07-15','甲戌'],[2,'1508-07-11','1508-07-21','庚辰'],[3,'1864-12-31','1865-01-12','']]){
  test('D14 双历与证据表 '+i,()=>{
    const e=view(14);act(e,'preset:'+i);keys(e,[a,b,gz,'DDBC']);
    act(e,'cal:greg');act(e,'tab:row');keys(e,[b+'（格里历）','推定']);
    act(e,'tab:why');keys(e,['mod 60',gz]);if(i===0)keys(e,['1070-11-15','1071-01-14']);
  });
}
for(const [k,v,t] of [['leap',true,'找不到'],['y','3.5','正整数'],['m','0','正整数'],['m','13','找不到'],['d','1','不合'],['d','31','超出'],['d','1.1','超出'],['gz','丙丑','不在六十'],['gz','丁酉','没有这一'],['gz','','填日序']]){
  test('D14 拒收 '+k+' '+v,()=>{
    const e=view(14,{tab:'input',[k]:v});keys(e,[t]);assert.ok(!e.innerHTML.includes('1071-01-14'));
  });
}
test('D14 同名年号、改元前后与短段',()=>{
  const e=view(14,{tab:'input',era:'天保',y:15,d:1,gz:''});keys(e,['年号重名']);
  act(e,'country:ja');keys(e,['1845-01-08','初二改元']);
  set(e,'d',2);keys(e,['超出']);set(e,'era','弘化');set(e,'y',1);set(e,'eraId','1192');keys(e,['1845-01-09（格里历）']);
  set(e,'d',1);keys(e,['超出']);
});
for(const [era,eraId,m,first,gz,last,endGz] of [
  ['治安',939,2,'1021-03-23','丁未','1021-04-20','乙亥'],
  ['明和',1180,6,'1764-06-30','壬午','1764-07-28','庚戌']
])test('D14 '+era+'元年续段初二至三十',()=>{
  const e=view(14,{tab:'input',cal:'greg',country:'ja',era,eraId,y:1,m,d:1,gz:''});
  keys(e,['超出','第 2 至 30 日','本段始']);
  set(e,'d',2);set(e,'gz',gz);keys(e,[first+'（格里历）','2日 '+gz]);
  set(e,'d','');keys(e,[first+'（格里历）','2日 '+gz]);
  set(e,'d',3);keys(e,['不合']);
  set(e,'d',30);set(e,'gz',endGz);keys(e,[last+'（格里历）','30日 '+endGz]);
  act(e,'tab:why');keys(e,['本段第 29 天',endGz]);
  set(e,'d',31);keys(e,['超出']);
});
test('D14 寛仁最后一日、治安次月与未核短段',()=>{
  const e=view(14,{tab:'input',cal:'greg',country:'ja',era:'寛仁',y:5,m:2,d:1,gz:'丙午'});
  keys(e,['1021-03-22（格里历）','1日 丙午']);set(e,'d',2);keys(e,['超出']);
  Object.assign(e.s,{era:'治安',y:1,m:3,d:1,gz:''});e.render();keys(e,['1021-04-21（格里历）','朔日']);
  Object.assign(e.s,{y:4,m:7});e.render();keys(e,['请查原历']);
});
test('D14 中日历表中跨号的 29 天段逐例核验',()=>{
  const {eras,months}=pub.calendar;
  let total=0;
  for(const [id,[era],country] of eras){
    const rows=months[id];if(!rows)continue;
    for(const after of [true,false]){
      const row=rows.at(after?0:-1);
      if(row?.[5]!==29)continue;
      const [y,m,,leap,j]=row;
      const one=eras.some(([k,,c])=>{
        const x=months[k]?.at(after?-1:0);
        return c===country&&x?.[5]===1&&x[1]===m&&x[3]===leap&&x[4]===j+(after?-1:29);
      });
      if(!one)continue;
      const e=view(14,{country,era,eraId:id,y,m,leap:!!leap,tab:'input',gz:'',d:after?1:30});
      keys(e,['超出','分段']);set(e,'d',after?2:29);
      keys(e,[after?'本段始':'朔日',ctx.W7.ymd(ctx.W7.gregFromJdn(j+(after?0:28)))]);
      total++;
    }
  }
  assert.equal(total,24);
});
for(const [sig,out] of [['0638~','近似'],['107X','1070—1079'],['2000-02-29','29日'],['1071?','存疑'],['1158/..','开放区间'],['../1156','开放区间'],['1071%','近似且存疑'],['1071/1075','区间'],['1071','未加限定'],['1900-02-29','无效'],['1071-00','无效'],['1071/1070','无效'],['1071-01-32','无效']])
  test('D14 日期写法 '+sig,()=>keys(view(14,{tab:'edtf',edtf:sig}),[out]));
for(const [y,z] of [[1367,0],[1368,1],[1454,1],[1455,2],[1733,2],[1734,3],[1911,3],[1912,0]]){
  test('D16 含首尾年 '+y,()=>{
    const e=view(16);act(e,'y:'+y);act(e,'tab:test');
    const lines=e.innerHTML.split('<p class="op-source">').slice(1).map(x=>x.split('</p>')[0]);
    assert.equal(lines.findIndex(x=>x.includes('<mark>是'))+1,z);assert.equal(lines.filter(x=>x.includes('<mark>是')).length,z?1:0);
  });
}
test('D16 拒绝空值，分开华阳与和泉堺',()=>{
  const e=view(16);set(e,'y','');keys(e,['请输入']);act(e,'tab:orig');act(e,'method:then');keys(e,['华阳县']);
  act(e,'place:ja');keys(e,['和泉堺','先选一种']);act(e,'method:then');keys(e,['令制国']);
});
test('D14 页表、页面数据和讲者备注写明分段边界',()=>{
  const note=data.find(p=>p.id==='D14').notes.mechanism;
  assert.match(note,/1 天与 29 天.*月序与闰标.*相接.*其余短段须查原历/);
  assert.equal(ctx.DECK_DATA.pages.find(p=>p.id==='D14').notes.mechanism,note);
  assert.ok(read('index.html').split('slide-id="D14"')[1].split('</deck-slide>')[0].includes(note));
});
