// 候选，未经教师确认。公开样本现场计算，私有记录只在本机检查结构。
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const classes={};
const ctx=vm.createContext({setTimeout,performance,document:{addEventListener(){},querySelectorAll(){return[]},dispatchEvent(){}},HTMLElement:class{},CustomEvent:class{},
  window:{addEventListener(){},Deck:{store:{get:(k,d)=>d,set(){}},register:(tag,cls)=>classes[tag]=cls,esc:x=>String(x??'').replaceAll('<','&lt;')}}});
for(const script of ['data/data','data/public/week08-public-pack','week08-core','week08-labs','opening-data','opening','week08-labs2','week08-d18','week08-labs4','evidence','atlas'])
  vm.runInContext(readFileSync(new URL('../prototype/'+script+'.js',import.meta.url),'utf8'),ctx);
const {W8:W,W8Atlas:A,W8L4:G,DECK_DATA:data}=ctx.window;
await W.Pack.loadPublic();
function make(tag,values={}){
  const x=new classes[tag+'-lab']();x.s={...x.initial,...values};x.save=()=>{};
  return x;
}
for(const [i,tag] of [[17,'qgis'],[19,'webmap'],[20,'years'],[21,'diff'],[22,'chrono']]){
  const x=make(tag);
  test(tag+' 页号、标签和查词',()=>{
    assert.equal(x.tabs.join('/'),data.pages[i].steps.join('/'));
    for(const word of x.terms)assert.ok(data.glossary.categories.flatMap(c=>c.terms).some(t=>t.term===word&&t.first_slide));
  });
  for(const t of x.tabs)test(tag+' '+t,()=>{
    const html=x.view(t);assert.ok(html.length>20);assert.doesNotMatch(html.replace(/data:image[^"]+/g,''),/undefined|NaN|<script/);
  });
}
const mat=id=>W.Mat.get(id);
test('构造点不冒充对账记录，着色与偏移可以离线操作',()=>{
  const x=make('qgis',{mode:'demo',crs:'gcj'});
  assert.equal(A.places().length,0);
  for(const tab of x.tabs)assert.doesNotMatch(x.view(tab),/NaN|undefined/);
  assert.ok(A.demo.every(p=>A.displacement(p).d>200));
  assert.equal(A.csv(A.demo).split('\r\n').length,4);
  assert.match(A.csv([{...A.demo[0],name:'=1,2'}]),/"'=1,2"/);
});
test('出图保留检查计数，后台查询不阻止构造点的 CSV 和 SVG 导出',()=>{
  const x=make('qgis',{mode:'demo',tick0:true,tick5:true});
  for(const busy of [false,true]){
    x.loading=busy;
    assert.match(x.view('出图'),/已查 2 \/ 6 项[\s\S]*下载示意 SVG/);
    assert.match(x.view('点表'),/导出 3 点 CSV/);
  }
  x.s.mode='real';
  assert.doesNotMatch(x.view('出图'),/下载示意 SVG/);
});
test('王裕华与 Pleiades 互换经纬度的不同结果',()=>{
  const m=mat('wang2022-shenzong'), {good,groups}=A.pointData(m,false);
  assert.equal(good.length,2106);assert.equal(groups.length,261);assert.equal(groups[0].length,338);
  assert.equal(A.pointData(m,true).good.length,0);
  assert.equal(A.pointData(mat('pleiades-peoples'),true).good.length,219);
});
test('零经度、零纬度有效，空白和越界另列',()=>{
  const z=A.pointData({rows:[{lng:0,lat:45},{lng:'',lat:1},{lng:95,lat:0},{lng:null,lat:null},{lng:-181,lat:0}]},false);
  assert.equal(z.good.length,2);assert.equal(z.bad.length,3);
  assert.equal((G.mapSvg(z.good,{key:'d19'}).match(/data-pt=/g)||[]).length,2);
});
test('带占位配置时的两种导出均不带底图访问参数，空点集不计算范围',()=>{
  G.SITE.tianditu={tk:'CLASSROOM_DUMMY_ONLY'};
  try{
    assert.match(G.mapSvg(A.demo,{key:'d17'}),/CLASSROOM_DUMMY_ONLY/);
    const html=A.leaflet({title:'练习'},[{lat:2,lng:1,label:'</script><b>',ref:'甲'}],1,[]);
    assert.doesNotMatch(html+A.scatter(A.demo),/CLASSROOM_DUMMY_ONLY|tianditu.gov|<\/script><b>/);
    assert.match(html,/textContent=t/);
    const empty=A.leaflet({title:'空'},[],10,[]);
    assert.match(empty,/无可绘点/);
    vm.runInNewContext(empty.split('<script>')[1].split('</script>')[0],{});
  }finally{delete G.SITE.tianditu;}
});
test('节录不借用全表分母，1011 与 1085 可查原行',()=>{
  const m=mat('cbdb-wanggui-excerpt'),z=A.years(m,{});
  assert.equal(z.all.length,30);assert.equal(z.dated.length,8);assert.equal(z.dated.filter(x=>x.flag).length,5);
  assert.equal(z.dated.filter(x=>x.y<1019).length,1);
  assert.equal(A.years(m,{miss:''}).dated.length,30);
  assert.equal(A.years(m,{miss:'0，-1,1085'}).dated.length,3);
});
test('空窗、极值、负年与零年不造成超长循环',()=>{
  const m={edges:['','-1','0','0x10','900000000','1055'].map(time_raw=>({time_raw}))};
  assert.equal(A.years(m,{width:0}).slices.length,3);
  assert.equal(A.years(m,{miss:'-1 0 1055'}).slices.length,0);
});
test('时序路径严格递增',()=>{
  const es=mat('toy-temporal').edges;
  assert.equal(A.route(es,'甲','丁'),undefined);assert.equal(A.route(es,'甲','丙')[1].time,1070);
  assert.equal(A.route(es.map(e=>({...e,time:1})),'甲','丙'),undefined);
});
test('差读可以分开异体、标点和换字',()=>{
  const d=A.compare('吳郡歲末，記其事。','呉郡歲末記此事。',true,true);
  assert.equal(d.vs,1);assert.equal(d.other,1);assert.equal(A.compare('甲','',true,true).error.length>0,true);
  assert.equal(A.compare('𠮷乙','𠮷乙',false,false).d.length,2);
});
test('年号换算不补年数，拒绝零年和明显越界',()=>{
  assert.equal(A.era('寛政九年').ad,1797);assert.equal(A.era('熙寧三年').ad,1070);
  for(const t of ['元豐官制行','元豐0年','熙寧九十九年','嘉永十十年'])assert.equal(A.era(t),null);
});
test('第 17 行承传文，末行缺年数，引文不存在时不得核准年份',()=>{
  const rows=W.Pack.pub().runs['chrono_qwen3-4b'].parsed.rows,T=W.Mat.text('songshi_w7').text;
  const a=A.chronology(rows,T);
  assert.equal(a.length,18);assert.ok(a.every(x=>x.pos>=0));assert.equal(a[15].same,true);assert.equal(a[16].prior,true);assert.equal(a[16].c.ad,1076);
  assert.equal(a[17].model,1078);assert.equal(a[17].same,null);
  assert.equal(A.chronology([rows[16]],T)[0].c.ad,1076);
  assert.equal(A.chronology([{...rows[15],quote:'熙寧三年，构造。'}],T)[0].same,null);
});
test('D17 从揚州看原句，沿用 D16 的候选选择，不写入构造点',()=>{
  const x=make('qgis'),tab=make('gazetteer',{tab:2,sel:'開封',pick:{揚州:'hvd_33345'},option:4});
  x.locate(tab,'揚州');
  assert.equal(tab.s.tab,0);assert.equal(tab.s.sel,'揚州');assert.equal(tab.s.option,0);
  assert.equal(tab.s.pick.揚州,'hvd_33345');
  x.s.mode='demo';x.locate(tab,'甲');assert.equal(tab.s.sel,'揚州');
  assert.doesNotMatch(x.view('点表'),/原文与候选/);
});
test('D19 同一行互换经纬度仍可查其原始记录',()=>{
  const x=make('webmap',{mat:'pleiades-peoples',i:'6',g:6,h:0});
  for(const swap of ['true','false']){
    x.update('swap',swap);
    assert.match(x.view('原行'),/Aequi[\s\S]*422822/);
    assert.equal(x.s.i,'6');assert.equal(x.s.g,6);
  }
  x.update('mat','wang2022-shenzong');x.update('i','7');
  x.update('swap','true');assert.match(x.view('原行'),/Fan Bailu[\s\S]*超出经纬范围/);
  x.update('swap','false');assert.match(x.view('原行'),/Fan Bailu/);
});
test('D21 缺下一次改元且无年限时只认元年',()=>{
  assert.equal(A.era('明治元年').ad,1868);
  assert.equal(A.era('祥興元年').ad,1278);
  for(const v of ['明治999年','明治二年','祥興99年','嘉永999年'])assert.equal(A.era(v),null);
});
