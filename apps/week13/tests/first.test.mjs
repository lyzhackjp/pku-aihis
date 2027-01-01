// 第十三周导入与选型　候选，未经教师确认。
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src=name=>fs.readFileSync(new URL('../prototype/'+name,import.meta.url),'utf8');
const classes={},ctx={window:{},document:{addEventListener(){}},HTMLElement:class {}};
for(const f of ['data/data.js','data/w13-data.js'])vm.runInNewContext(src(f),ctx);
const saved={};
ctx.window.Deck={
  DATA:ctx.window.DECK_DATA,store:{get:(k,d)=>saved[k]??d,set:(k,v)=>saved[k]=v},
  register:(tag,c)=>classes[tag]=c,esc:x=>String(x??'').replaceAll('<','&lt;')
};
vm.runInNewContext(src('w13-core.js'),ctx);
ctx.window.W13.through={get:()=>saved.record||{}};
vm.runInNewContext(src('w13-first.js').replace(/\}\)\(\);\s*$/,'window.methods={capacity,folds,parse,marks,errors};})();'),ctx);
const {capacity,folds,parse,marks,errors}=ctx.window.methods;
const {ocr,split}=ctx.window.W13_DATA;
const pages=ctx.window.DECK_DATA.pages.slice(0,5);
const page=(i,patch={})=>{
  const x=new classes[pages[i].component]();
  x.s={step:0,...x.start(),...patch};x.clean?.();return x;
};
test('五页原号与时长',()=>{
  assert.equal(pages.map(p=>p.minutes).join(),'0,5,10,7,8');
  assert.equal(pages.map(p=>p.id).join(),'D00,D01,D02,D03,D04');
});
for(const [i,p] of pages.entries())test(p.id+' 全部步骤',()=>{
  const x=page(i);
  for(let step=0;step<x.labels.length;step++){
    x.s.step=step;
    assert.doesNotMatch(x.view(),/NaN|undefined|Infinity/);
  }
});
test('上次准备不表示本次已预热',()=>{
  saved.prep={summary:'测试摘要',at:'9:24'};
  assert.match(page(0).view(),/9:24.*测试摘要.*预热/);
});
for(const c of [split.codh,split.glyph])test('逐组核三种子均值与随机折 '+c.books.length,()=>{
  const rows=folds(c);
  assert.equal(rows.length,c.books.length);
  assert(rows.every(([,a,b])=>a>0&&b>a));
  for(const [i,r] of [[1,'by_book_mean'],[2,'random_mean']])
    assert(Math.abs(rows.reduce((t,row)=>t+row[i],0)/rows.length-c.mean[r])<1e-9);
  assert.equal(folds({...c,random:[]})[0][2],null);
});
test('微调另看同一测试集的错误率',()=>{
  assert.match(page(1,{step:3}).view(),/5\.28%.*5\.43%/);
});
for(const [s,label] of [['Qwen3-1.7B','规模'],['Qwen2.5-VL-7B-Q4_K_M.gguf','文件格式'],['未知-abc','待查'],['QwenXYZ','待查'],['xx-8bit','压缩等级'],['PaddleOCR-VL-0.9B','规模']]){
  test('拆读 '+s,()=>assert.equal(parse(s).at(-1)[1],label));
}
test('压缩等级与小数保留',()=>assert.equal(parse('Qwen2.5-VL-7B-Q4_K_M.gguf').map(x=>x[0]).join(),'Qwen2.5,VL,7B,Q4_K_M,gguf'));
test('自填名称只作文字',()=>assert.doesNotMatch(page(2,{custom:'<b>试读'}).view(),/<b>试读/));
test('未列举的任务不套用上个结果',()=>{
  saved.record={input:'图像',output:'文本'};
  assert.match(page(2,{step:3}).view(),/识读/);
  saved.record.output='向量';
  assert.match(page(2,{step:3}).view(),/没有列/);
});
for(const [i,total] of [1157,34681,18891,20467].entries())test('逐模型核编辑次数 '+i,()=>{
  const m=ocr.models[i],o=m.ops;
  assert.equal(errors(o),total);
  assert.equal(total/o.chars,m.cer.fold_voicing);
  assert(o.insertions<o.chars);
  const body=page(3,{step:2,who:i}).view();
  assert(body.includes(total.toLocaleString('zh-CN')));
  assert.equal(body.includes('三项合计超过'),total>o.chars);
});
for(const p of ocr.pages)for(const l of p.lines)test('整行对齐后分段无丢字 '+l.id,()=>{
  for(const {key} of ocr.models.slice(0,4))assert.equal(marks(l,key).join(''),ctx.window.W13.diffMark(l.gold,l.preds[key]));
});
test('旧状态的行号、模型和分段越界',()=>{
  const x=page(3,{step:1,page:4,line:40,show:'bad,p_v1',part:500});
  assert.equal(x.s.show,'p_v1');assert.equal(x.s.part,0);assert.match(x.view(),/PaddleOCR/);
});
for(const [b,mode,n,need] of [[2,'run','40',8],[2,'full','40',32],[2,'lora','40',10.4],[0.5,'run','70',3.5],[0.5,'run','1',0.05],[1,'full','2.5',1],[4,'run','17',6.8]]){
  test([n,b,mode].join(' · '),()=>assert.equal(capacity(n,b,mode).need,need));
}
for(const value of ['','0','-2','1.','1e200','abc','Infinity','0.01','24.5亿','100001'])test('拒绝无效参数量 '+value,()=>{
  assert.equal(capacity(value,2,'run'),null);
  for(const advanced of [false,true])assert.doesNotMatch(page(4,{step:1,value,advanced}).memory(),/GB|NaN|Infinity/);
});
test('进阶分项随输入变化',()=>{
  for(const value of ['17','40','70'])assert(page(4,{value,advanced:true}).memory().includes(String(+value*16/10)+' GB'));
});
for(const i of [2,4])test('D0'+i+' 下拉产生 input 后接 change，不能写进自填框',()=>{
  const x=page(i),events={};
  x.closest=()=>({getAttribute:()=>pages[i].id});
  x.setAttribute=()=>{};
  x.addEventListener=(k,f)=>events[k]=f;
  x.render=()=>{};
  x.connectedCallback();
  const target={tagName:'SELECT',value:'3',dataset:{field:i===2?'name':'model'}};
  x.edit=()=>assert.fail('选择被误作手填');
  events.input({target});events.change({target});
  if(i===2)assert.equal(x.s.name,3);
  else{
    assert.equal(x.s.value,'40');
    target.dataset.field='mode';target.value='1';
    events.input({target});events.change({target});
    assert.match(x.memory(),/10\.4 GB/);
  }
});

for(const [b,expected] of [[4,4],[2,2],[1,1],[0.5,0.5],[0.25,2],[-1,2],['0.5',2],[null,2]])test('D04 刷新后按精度选项恢复 '+JSON.stringify(b),()=>{
  const k='page:D04',prev=saved[k];
  try{
    saved[k]={step:1,value:'63',mode:'run',b,task:0.5};
    const x=page(4);
    x.closest=()=>({getAttribute:()=>pages[4].id});
    x.setAttribute=()=>{};
    x.addEventListener=()=>{};
    x.render=()=>{};
    x.connectedCallback();
    assert.equal(x.s.b,expected);
    assert.equal(x.s.task,0);
    assert(x.memory().includes(63*expected/10+' GB'));
  }finally{saved[k]=prev;}
});
