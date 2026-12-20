// 第八周 D18 · 候选，未经教师确认。只取公开包与测试用点。
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
const dir=path.resolve(import.meta.dirname,'../prototype');
const ctx={window:{Deck:{register(){},esc:s=>String(s).replaceAll('<','&lt;'),store:{get:(k,v)=>v}},W8L:{Lab:class{}},addEventListener(){},W8_SITE:{public:true}},
 document:{addEventListener(){},querySelectorAll:()=>[]},HTMLElement:class{}};
for(const f of ['week08-core.js','week08-d18.js','week08-labs4.js','data/public/week08-public-pack.js'])vm.runInNewContext(fs.readFileSync(path.join(dir,f),'utf8'),ctx);
const {W8,W8L4:{hav,D16_ITEMS,mapSvg},W8_PUBLIC_PACK:pub}=ctx.window;
const {samples,rows,docs,locate,count,valid,state,position,diagram}=W8.geo18;
const data=pub.runs['geo_qwen3-4b'],src=docs(pub),refs=samples(D16_ITEMS);
const list=rows(data.parsed.places,src,refs,hav),yang=list[2];
test('原始提示与两个公开选段相符，逐字地名与引句归一分计',()=>{
 assert.equal(data.prompt.split('史料：')[1].trim(),src.map(x=>x.text).join('\n\n'));
 assert.equal(list.length,13);
 assert.deepEqual(Array.from(list.filter(p=>!p.loc.nameOk),p=>p.name),['吳郡']);
 assert.deepEqual(Array.from(list.filter(p=>!p.loc.quoteOk),p=>p.name),['慶']);
 assert.equal(list[9].loc.spelling,'吴郡');assert.equal(list[9].loc.d.k,'practice2');
 assert.equal(list[5].loc.span,'慶');assert.equal(list[7].loc.span,'請立延安郡王為太子');
 assert.equal(yang.loc.para,2);assert.equal(yang.loc.span,'通判揚州');
});
test('同经度两点按纬差复算，切换容限与自报半径',()=>{
 const [a,,b]=list;
 for(const [p,d] of [[a,.1],[b,.6]])assert.ok(Math.abs(p.dist-d*6371*Math.PI/180)<1e-9);
 assert.equal(a.r.item.name,'成都');assert.equal(b.r.sys_id,'TEST-B');
 assert.deepEqual([5,10,20,50,65,70,100,500,'self'].map(t=>count(list,t).hits),[0,0,1,1,1,2,2,2,0]);
 assert.equal(count(list,'self').total,2);assert.equal(state(b,b.dist),'计入');
 assert.equal(state(b,b.dist-1e-6),'超出');
});
test('无参照及空字段不作零分，模型半径为空不进入自评分母',()=>{
 const xs=rows(data.parsed.places,src,[],hav);
 assert.equal(count(xs,500).label,'无法计分');assert.equal(count(xs,'self').total,0);
 const y=rows([{...yang,radius_km:null}],src,refs,hav);
 assert.equal(count(y,'self').total,0);assert.equal(count(y,100).hits,1);
});
test('空值、倒置、越界和零点不上图，不丢赤道、零经度上的有效点',()=>{
 assert.equal(list.filter(valid).length,12);
 for(const [lng,lat] of [[0,0],[32,118],[181,5],[null,5],['',6],[' ',2],[true,2],[1,Infinity]]){
   const [p]=rows([{name:'揚州',lat,lng}],src,refs,hav);
   assert.equal(valid(p),false);assert.equal(count([p],500).total,0);
 }
 assert.ok(valid({lng:0,lat:5})&&valid({lng:5,lat:0}));
});
test('改半径不改图上两点，揚州参照在北，D16 不写入教学点',()=>{
 const [x,y]=position(yang,1.29);assert.equal(x,260);assert.ok(y<85&&y>21);
 assert.ok(diagram(yang,50).includes('r="64.5"')&&diagram(yang,100).includes('r="129"'));
 assert.equal(Object.keys(ctx.window.W8L4.gazetteerRef()).length,0);
});
test('引句不能跨选段匹配，异写只用于定位，输出转义',()=>{
 const docs=[{text:'甲乙'},{text:'丙，吴郡<丁>'}];
 assert.equal(locate('乙','乙丙',docs).quoteOk,false);
 const m=locate('吳郡','丙吳郡<丁>',docs);
 assert.equal(m.quoteExact,false);assert.ok(m.quoteOk);assert.equal(m.span,'丙，吴郡<丁>');assert.doesNotMatch(m.mark,/<丁>/);
});
test('底图配置缺省无瓦片；虚拟配置保留署名和审图位置，未发请求',()=>{
 const opts={key:'d18',w:640,h:296,labels:false,coast:false};
 const a=mapSvg([yang],opts);assert.doesNotMatch(a,/<image /);assert.match(a,/公开版不画底图/);
 ctx.window.W8_SITE.tianditu={tk:'DUMMY',gs:'模拟编号',credit:'模拟来源'};
 const b=mapSvg([yang],opts);assert.match(b,/© 天地图.*模拟编号.*模拟来源/);assert.match(b,/class="tdt"/);
});
test('四个查看入口可展开，抽取记录为真实保存耗时，原文保留异常提示',()=>{
 const C=W8.geo18.component({Lab:class{},items:D16_ITEMS,TDT:()=>({}),mapSvg});
 const el=new C();
 Object.assign(el,{list,p:yang,run:data,docs:src,s:{mode:'fixed',tol:50,ref:'example'},
   box:{showModal(){},querySelectorAll:()=>[],querySelector:()=>null}});
 for(const [key,pattern] of [['source',/通判<mark>揚州/],['how',/66.72/],['map',/TEST-B/],['run',/602.3 秒/]]){
   el.open(key);assert.match(el.box.innerHTML,pattern);
 }
 el.p=list[5];el.open('source');assert.match(el.box.innerHTML,/引句未找到/);
 el.live={via:'构造测试',date:'test',seconds:1.25,raw:'test',parsed:{}};el.open('run');
 assert.match(el.box.innerHTML,/1.25 秒/);assert.doesNotMatch(el.box.innerHTML,/602.3 秒/);
});
