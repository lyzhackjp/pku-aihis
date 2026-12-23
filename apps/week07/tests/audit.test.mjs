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
for(const n of [22,23,24,25,26])test('D'+n+' 原号、查词与收回',()=>{
  const e=view(n);keys(e,['op-foot','D'+n,'查概念']);
  for(const t of ctx.W7Folio.words[n]){
    act(e,'word:'+t);keys(e,['完整词条']);act(e,'word:'+t);keys(e,['查概念']);
  }
  assert.equal(e.key,'w7-d'+n);
});
for(const n of [22,23,24,25,26])test('D'+n+' 新页表与讲者备注同源',()=>{
  const page=data.find(x=>x.id==='D'+n);
  assert.equal(page.status,'implemented');
  assert.equal(JSON.stringify(page),JSON.stringify(ctx.DECK_DATA.pages.find(x=>x.id===page.id)));
  for(const note of Object.values(page.notes))assert.ok(read('index.html').split('slide-id="'+page.id+'"')[1].split('</deck-slide>')[0].includes(note));
});

const jump=(e,ops)=>ops.split(' ').forEach(op=>act(e,op));
const tick=(e,k,checked)=>e.update({dataset:{k},type:'checkbox',checked});
test('D22 屏蔽后重算，不把允许当作选中',()=>{
  const e=view(22);keys(e,['62%','50.0%','屏蔽']);
  tick(e,'nul',true);keys(e,['74%','41.9%','16.2%','仍是 1085']);
});
test('D22 逐字符写出 null，撤回许可须重置路径',()=>{
  const e=view(22,{nul:true});jump(e,'tab:path choice:null step:1 step:2 step:3 step:4 step:5');
  keys(e,['null}','保留了未见']);tick(e,'nul',false);
  assert.equal(e.s.step,0);assert.equal(e.s.choice,'1085');
});
test('D22 拒绝不合法的旧选项，出处逐一可读',()=>{
  const e=view(22,{tab:'path',choice:'null'});keys(e,['下一字符为 1']);
  act(e,'tab:cite');for(const [i,v] of ['Willard','Anthropic','OpenAI','GSM8K'].entries()){act(e,'cite:'+i);keys(e,[v]);}
});
test('D23 对照依照实际记录，不能把第一项也计入 1000',()=>{
  const e=view(23);keys(e,['1000','null','1067','1019']);act(e,'v:F');keys(e,['1080']);
  set(e,'field','3');keys(e,['980','976','曾祖永']);
  set(e,'field','6');keys(e,['0 / 0','未列','從兄琪']);
  set(e,'field','2');keys(e,['1053','1069','熙寧三年']);
});
test('D23 读完三份原答与提示，无截断省略',()=>{
  const e=view(23);
  for(const [v,suffix] of [['A','A'],['F','A-free'],['B','B']]){
    const r=pub.teach.extract['songshi_wanggui_excerpt__'+suffix];
    act(e,'v:'+v);
    for(const [tab,value] of [['raw',r.raw_content],['input',pub.teach.inputs.songshi_wanggui_excerpt],['prompt',r.system+'\n\n'+r.user]]){
      act(e,'tab:'+tab);
      let all='';
      for(let i=0;i<Math.ceil([...value].length/(v==='F'&&tab==='raw'?48:90));i++){
        act(e,'offset:'+i);
        all+=e.innerHTML.match(/class="facsimile">([\s\S]*?)<\/div>/)[1];
      }
      assert.equal(all,ctx.Deck.esc(value));
    }
  }
});
test('D23 B 型的原字、改字、类型与截断',()=>{
  const e=view(23);act(e,'v:B');keys(e,['4096','76 条','禹陽','禹玉','证据不在原文']);
  set(e,'pickIndex','16');keys(e,['奇警','才智出众','形容王珪']);set(e,'ty','官职');keys(e,['無名之算']);
  act(e,'tab:raw');keys(e,['非合法 JSON','length']);
});
test('D23 不把几个不同年份的重复合并为一项',()=>{
  const e=view(23);act(e,'v:R');keys(e,['年六十七','9 项任官同为 1000','1053']);
  const check=years=>ctx.W7L.rules([{offices:years.map(year=>({year}))}],'');
  assert.equal(check([3,3,4,4,5,5]).length,0);assert.equal(check([4,4,4,4,5,5]).length,1);
});
test('D23 验算能够回到对应原句，练习与回放分别保存',()=>{
  const e=view(23);jump(e,'v:R goField:2');keys(e,['熙寧三年','1053']);
  act(e,'v:X');tick(e,'null0',true);set(e,'ex','<tag>');jump(e,'v:L');keys(e,['live-extract','d23']);act(e,'v:X');keys(e,['&lt;tag&gt;','checked']);
});
test('D23 缺件不生成替代的保存结果',()=>{
  const e=view(23),t=pub.teach;
  try{delete pub.teach;e.render();keys(e,['没有载入']);act(e,'v:L');keys(e,['live-extract']);}finally{pub.teach=t;}
});
test('D24 六组称呼取对应输入，保留识读的断行',()=>{
  const e=view(24);
  for(const [i,x] of ['细川高国','鹰司政平','一条冬良','畠山尚顺','大内义兴','九州大树'].entries()){
    set(e,'jp',i);keys(e,[x]);assert.doesNotMatch(e.innerHTML,/无此字串/);
  }
  keys(e,['地点','null','未连到义尹']);
});
test('D24 抽取出的人与实际入京者须区分',()=>{
  const e=view(24);act(e,'tab:event');keys(e,['<mark>九州大樹','<mark>細川政賢','足利义尹']);
});
test('D24 两文本独立分段，豐國条两类结果分开',()=>{
  const e=view(24);jump(e,'tab:input ref:1 ocr:2');keys(e,['2 /','3 /']);act(e,'tab:print');
  keys(e,['46','20','一雄齋','4096','截断']);act(e,'kind:events');keys(e,['開始臨本繪畫']);
});
test('D25 同一错字，按字和默认分词的状态不同',()=>{
  const e=view(25);keys(e,['MATCH_LESSER','<mark>叔</mark>玠','[4, 5)']);
  act(e,'tok:regex');keys(e,['无位置']);act(e,'tok:unicode');tick(e,'lesser',false);keys(e,['无位置']);
  e.s.th='0.5';e.render();keys(e,['MATCH_FUZZY','<mark>叔</mark>玠','1／2']);
  act(e,'preset:0');keys(e,['MATCH_EXACT','<mark>叔玠</mark>']);
});
test('D25 逐处查重，超出范围与空值不计算',()=>{
  const e=view(25,{src:'甲丙。甲丙。',ext:'甲丙'});keys(e,['[0, 2)','1 / 2']);act(e,'hit:1');keys(e,['[3, 5)']);
  set(e,'ext','');keys(e,['请在']);set(e,'ext','甲'.repeat(49));keys(e,['超出']);
});
test('D25 切分与位置说明可逐项查看',()=>{
  const e=view(25);jump(e,'preset:2 view:tokens');keys(e,['4 个词元','下一段']);
  jump(e,'view:loc loc:fuzzy');keys(e,['按顺序','README']);act(e,'view:live');keys(e,['MATCH_EXACT']);
});
test('D25 四组留件的全部位置都用本组原文比对',()=>{
  const e=view(25);act(e,'view:run');keys(e,['39','49','89','788']);
  let total=0;
  for(const [j,r] of pub.runs.d25_langextract.runs.entries()){
    act(e,'runIdx:'+j);
    for(const [i,x] of r.extractions.entries()){
      set(e,'ex',i);keys(e,[x.start==null?'无位置，不能':'<mark>'+ctx.Deck.esc(x.source_span)+'</mark>']);total++;
    }
  }
  assert.equal(total,272);keys(e,['227']);jump(e,'material:0');keys(e,['788']);
});
test('D25 不沿用异本文字的偏移量',()=>{
  const e=view(25,{view:'run'}),t=pub.texts.songshi_wanggui_excerpt,orig=t.text;
  try{t.text='错'+orig;e.render();keys(e,['停止高亮']);}finally{t.text=orig;}
});
test('D26 改键扩大组时，窄组决定不外推',()=>{
  const e=view(26);keys(e,['“開封”、“开封”']);act(e,'dec:merge');keys(e,['<mark>開封']);
  act(e,'keyfn:suffix');keys(e,['開封府','本组待判断']);act(e,'dec:keep');keys(e,['保留各行']);
  act(e,'keyfn:ts');keys(e,['<mark>開封']);act(e,'undo');assert.doesNotMatch(e.innerHTML,/<mark>/);
});
test('D26 末尾空格保留，撤销所有组，年份不可由键换算',()=>{
  const e=view(26);jump(e,'keyfn:space dec:merge');keys(e,['禹玉␣','<mark>禹玉']);
  jump(e,'keyfn:suffix group:2');keys(e,['國貞','1840','1850']);jump(e,'dec:keep reset');
  assert.deepEqual(Object.keys(e.s.dec),[]);jump(e,'tab:all block:1');keys(e,['1071','熙寧3年']);act(e,'tab:years');keys(e,['#D14']);
});

// 手输材料按版面行数分页，保存值和对齐偏移均沿用完整原文。
const leafText=e=>e.innerHTML.match(/class="facsimile manuscript">([\s\S]*?)<\/div>/)[1];
const multiline=Array(6).fill('王珪\n叔玠\n禹玉').join('\n');
test('D25 改文字，53 字符的 18 行逐段核读，翻页、查词不丢位置',()=>{
  const e=view(25,{view:'edit',src:multiline,ext:'叔玠'});
  assert.equal(multiline.length,53);
  let all='';
  for(let i=0;i<6;i++){
    keys(e,[(i+1)+' / 6']);all+=leafText(e);
    assert.equal(leafText(e).trimEnd(),'王珪\n叔玠\n禹玉');
    act(e,'offset:'+((i+1)%6));
  }
  assert.equal(all,multiline);
  jump(e,'offset:4 word:源位置对齐');keys(e,['5 / 6','完整词条']);
  act(e,'view:live');keys(e,['1 / 6','[3, 5)']);act(e,'hit:5');keys(e,['[48, 50)']);
});
test('D25 行首空白、换行、长行、增补字与制表符均可回读，换原文复位',()=>{
  const src='\n\n\n\n𠮷\t甲\n'+'字'.repeat(64)+'<符号>\n';
  const e=view(25,{view:'edit',src});
  const count=Number(e.innerHTML.match(/1 \/ (\d+)/)[1]);
  let all='';
  for(let i=0;i<count;i++){act(e,'offset:'+i);all+=leafText(e);}
  assert.equal(all,ctx.Deck.esc(src));
  set(e,'src','甲\n乙');assert.equal(leafText(e),'甲\n乙');assert.equal(e.s.offset,0);
});
test('D25 跨行命中分页不改变 UTF-16 区间',()=>{
  const src='王'+ '\n'.repeat(60)+'珪';
  const e=view(25,{src,ext:'王珪'});
  keys(e,['MATCH_EXACT','[0, 62)','1 / 31']);
  act(e,'portion:30');assert.equal(leafText(e),'珪');keys(e,['[0, 62)']);
});
test('D23 多行练习理由分段，保留完整原稿',()=>{
  const e=view(23,{v:'X',ex:multiline});keys(e,['1 / 6']);
  act(e,'offset:5');assert.equal(leafText(e),'王珪\n叔玠\n禹玉');assert.equal(e.s.ex,multiline);
});
test('D25 六处重复，换处时显示当前词元与区间',()=>{
  const e=view(25,{src:multiline,ext:'叔玠'});
  for(let j=0;j<6;j++){
    act(e,'hit:'+j);
    keys(e,['第 '+(3+6*j)+' 个词元起','['+(3+9*j)+', '+(5+9*j)+')','上一处','下一处']);
  }
});
test('D25 第二处按字从第十二个词元起，首处仍为第五个',()=>{
  const e=view(25,{src:'王珪，字叔玠。王珪，字叔玠。',ext:'叔玠'});
  keys(e,['第 5 个词元起','[4, 6)']);act(e,'hit:1');
  keys(e,['第 12 个词元起','[11, 13)']);assert.ok(!e.innerHTML.includes('第 5 个词元起'));
});
test('D25 长值分段和重复命中分别翻页，换处时从首段开始',()=>{
  const ext='甲乙丙丁戊己庚辛壬癸王珪'.repeat(4),e=view(25,{src:ext+'，'+ext,ext});
  keys(e,['下一段','下一处','第 1 个词元起','[0, 48)']);
  act(e,'portion:1');assert.equal(leafText(e),ext.slice(32));
  act(e,'hit:1');assert.equal(leafText(e),ext.slice(0,32));keys(e,['第 50 个词元起','[49, 97)']);
});
test('D25 同一处在默认分词和按字的词元起点不同，区间不变',()=>{
  const e=view(25,{src:'王珪，叔玠。王珪，叔玠。',ext:'叔玠'});
  jump(e,'tok:regex hit:1');keys(e,['[9, 11)','第 7 个词元起']);
  jump(e,'tok:unicode hit:1');keys(e,['[9, 11)','第 10 个词元起']);
});
test('D25 补充汉字后的 UTF-16 区间与词元序号分别计算',()=>{
  const e=view(25,{src:'𠮷叔玠 𠮷叔玠',ext:'叔玠'});
  keys(e,['[2, 4)','第 2 个词元起']);act(e,'hit:1');keys(e,['[7, 9)','第 5 个词元起']);
});
// 取现场面板原类验证分段与输入事件，不加载任何模型模块或远端服务。
const lxCode=read('live/w7-live.js');
const Panel=vm.runInContext('(()=>{const {esc}=Deck,store={get:()=>({}),set(){}},QWEN={},'+
  'LAST=new Map();'+lxCode.slice(lxCode.indexOf('class LiveExtract'),lxCode.indexOf('LiveExtract.prototype.act ='))+';return LiveExtract})()',ctx);
const lines18=Array(6).fill('王珪\n叔玠\n禹玉').join('\n');
test('D23 现场、练习与 D25 共用分段，十八行全文复原且每段三行',async()=>{
  const parts=ctx.W7Folio.manuscriptParts(lines18);
  assert.equal(parts.length,6);assert.equal(parts.join(''),lines18);
  const panel=samplePanel();
  panel.d23Reader(lines18);
  for(const [i,s] of parts.entries()){
    await panel.act('part:'+i);
    const html=panel.d23Reader(lines18);
    assert.ok(html.includes('manuscript">'+s+'</div>')&&html.includes((i+1)+' / 6'));
    assert.ok(html.includes('data-turn="next" data-lx="part:'+((i+1)%6)+'"'));
  }
});
test('D23 现场连续粘贴、失焦与清空，输入框保留，发送许可撤回并回首段',()=>{
  const panel=new Panel(),ev={},box={};let renders=0;
  Object.assign(panel,{addEventListener(k,f){ev[k]=f;},getAttribute:k=>k==='key'?'d23':null,
    querySelector:k=>k==='.lx-pages'?box:null,render(){renders++;}});
  panel.connectedCallback();panel.part=4;panel.consent='old';
  const target={dataset:{lt:'paste'},value:lines18};
  ev.input({target});ev.change({target});assert.equal(renders,1);assert.equal(panel.part,0);
  assert.equal(panel.s.paste,lines18);assert.equal(panel.consent,'');assert.match(box.innerHTML,/1 \/ 6/);
  target.value='<新段>';ev.input({target});assert.match(box.innerHTML,/&lt;新段&gt;/);assert.doesNotMatch(box.innerHTML,/下一段/);
  target.value='';ev.input({target});assert.match(box.innerHTML,/当前没有正文/);
});
test('D23 现场保留首行空行、制表符、回车换行和补充汉字，长行仍分段',()=>{
  const t='\n\r\n\t王珪\r\n'+'𠮷'.repeat(49);
  const parts=ctx.W7Folio.manuscriptParts(t);
  assert.equal(parts.join(''),t);assert.equal(parts.length,3);
  assert.equal(parts[0],'\n\r\n\t王珪\r\n');assert.equal(parts[1],'𠮷'.repeat(48));assert.equal(parts[2],'𠮷');
});
test('D26 两表有独立字号，窄屏最低 16 像素',()=>{
  const e=view(26,{});assert.match(e.innerHTML,/class="matrix"/);
  act(e,'tab:all');assert.match(e.innerHTML,/class="matrix"/);
  assert.match(read('audit.css'),/\.matrix\s*\{font-size:clamp\(16px,1\.35vw,22px\)/);
});
function samplePanel(s={}){
  return Object.assign(new Panel(),{s,getAttribute:()=> 'd23',save(){},render(){},querySelector(){return null;}});
}
test('D23 回放分别保留原答第 92 段与选段第 2 段，切换运行或验算仍能返回',()=>{
  const e=view(23);
  jump(e,'v:B tab:raw offset:91 tab:input offset:1 tab:raw');keys(e,['92 / 94']);
  jump(e,'tab:input');keys(e,['2 / 9']);
  jump(e,'v:A tab:input offset:3 v:B');keys(e,['2 / 9']);
  jump(e,'v:A');keys(e,['4 / 9']);
  jump(e,'v:B tab:raw v:R v:B');keys(e,['92 / 94']);
  jump(e,'v:X');set(e,'ex',lines18);act(e,'offset:4');tick(e,'null0',true);keys(e,['5 / 6']);
  jump(e,'v:B');keys(e,['92 / 94']);jump(e,'v:X');keys(e,['5 / 6']);
  set(e,'ex','另一稿');assert.equal(e.s.offset,0);
});
test('D23 现场分材料保存页次，重建面板、查做法、换回复不丢原文段号',async()=>{
  let e=samplePanel(),song=pub.teach.inputs.songshi_wanggui_excerpt;
  e.d23Reader(song,'input:songshi');await e.act('part:16');
  await e.act('pane:settings');await e.act('pane:input');
  assert.match(e.d23Reader(song,'input:songshi'),/17 \/ 18/);
  e.d23Reader(lines18);await e.act('part:2');
  e.d23Reader(lines18,'out:raw');await e.act('part:4');
  e=samplePanel(structuredClone(e.s));
  assert.match(e.d23Reader(song,'input:songshi'),/17 \/ 18/);
  assert.match(e.d23Reader(lines18),/3 \/ 6/);
  assert.match(e.d23Reader(lines18,'out:raw'),/5 \/ 6/);
  assert.ok(!JSON.stringify(e.s).includes('王珪'));
});
test('D23 现场同名同长度异文、清空与重填均放弃旧段号',async()=>{
  const e=samplePanel();
  e.d23Reader(lines18);await e.act('part:3');assert.match(e.d23Reader(lines18),/4 \/ 6/);
  assert.match(e.d23Reader(lines18.replace('禹玉','禹陽')),/1 \/ 6/);
  e.resetPastePage();assert.match(e.d23Reader(lines18),/1 \/ 6/);
});
test('D24 豐國条称呼与事件各记所选项',()=>{
  const e=view(24);jump(e,'tab:print');set(e,'item',12);act(e,'kind:events');set(e,'item',2);
  jump(e,'kind:mentions');assert.equal(e.s.item,12);act(e,'kind:events');assert.equal(e.s.item,2);
});
test('D25 原文分段与每份回放各自保留，换正文才复位',()=>{
  const e=view(25);act(e,'view:edit');set(e,'src',lines18);act(e,'offset:4');
  jump(e,'view:live view:run ex:61 material:1 ex:3 material:0');keys(e,['介甫','无位置，不能']);
  jump(e,'material:1');assert.equal(Number(e.s.ex),3);act(e,'view:edit');keys(e,['5 / 6']);
  set(e,'src','甲');assert.equal(e.s.offset,0);
});
test('D26 各键保留组和全列页次，组间决定独立',()=>{
  const e=view(26);jump(e,'keyfn:suffix group:2 dec:keep tab:all block:2 keyfn:space block:1 keyfn:suffix');
  keys(e,['3 / 3']);act(e,'tab:groups');keys(e,['國貞','保留各行']);
  jump(e,'keyfn:space tab:all');keys(e,['2 / 3']);
});
