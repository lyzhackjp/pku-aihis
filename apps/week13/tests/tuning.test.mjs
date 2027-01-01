// 候选，未经教师确认。第十三周 D10、D11、D13–D15。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const classes={},saved={},w={addEventListener(){}};
const ctx=vm.createContext({window:w,document:{addEventListener(){},querySelector(){}},HTMLElement:class{},atob,performance});
const load=f=>vm.runInContext(fs.readFileSync(new URL('../prototype/'+f,import.meta.url),'utf8'),ctx);
for(const f of ['data','w13-data','w13-ndl','w13-aug'])load('data/'+f+'.js');
const pages=w.DECK_DATA.pages;
w.Deck={DATA:w.DECK_DATA,register:(k,c)=>classes[k]=c,pageById:id=>pages.find(p=>p.id===id),
  esc:x=>String(x??'').replaceAll('<','&lt;'),store:{get:(k,d)=>saved[k]??d,set:(k,v)=>saved[k]=v,del:k=>delete saved[k]}};
load('w13-core.js');w.W13.loadScript=load;
for(const f of ['w13-labs3','w13-labs5','w13-first','w13-labs2','w13-tuning'])load(f+'.js');
const {D,train:T}=w.W13;
function page(id,patch={}){
  const x=new classes[pages[id].component]();
  x.pid=pages[id].id;x.s={step:0,...x.start(),...patch};x.clean?.();
  x.querySelector=()=>null;x.render=()=>x.view();return x;
}

const ids=[10,11,13,14,15];
test('五页共 38 分钟，试点未移位',()=>{
  assert.equal(ids.map(i=>pages[i].minutes).join(),'7,9,9,8,5');
  assert.equal(pages[12].id,'D12');
});
for(const id of ids)test('D'+id+' 分段与简释完整，异常索引回退',()=>{
  const x=page(id,{line:19,setting:51,field:28,plat:77,part:58,algo:5});
  for(const i of x.labels.keys()){
    x.s.step=i;
    assert.doesNotMatch(x.view().replace(/src="data:image[^"]+"/g,''),/undefined|NaN|Infinity/);
    for(const t of x.words()){
      assert(w.W13.study.brief[t]);
      assert(w.DECK_DATA.glossary.categories.some(c=>c.terms.some(k=>k.term===t)));
    }
  }
});
test('安燾传指令、原文和回答分列',()=>{
  const x=page(10,{sample:1});
  let text='';
  for(let i=0;i<3;i++){x.s.part=i;text+=x.view().split('class="t-text">')[1].split('</div>')[0];}
  assert.equal(text,D.sft.example.user);
  x.s.sample=2;assert.match(x.view(),/年七十五/);
  x.s.step=1;assert.match(x.view(),/77,703 ÷ 212,583 ≈ 36.6%/);
  x.act('mask','0');assert.match(x.view(),/100.0%/);
});
test('四问可独立展开与收回',()=>{
  const x=page(10,{step:2});for(let i=0;i<4;i++)x.act('reveal',String(i));
  assert.match(x.view(),/先检索/);x.act('reveal','1');assert.doesNotMatch(x.view(),/先检索/);
});
test('分列标注有值和空值，总数相同',()=>{
  for(const r of D.c04.runs){
    const {has,none}=r.by_gold_value;
    assert.equal(has.n,124);assert.equal(none.n,129);
    assert(Math.abs((has.n*has.strict+none.n*none.strict)/253-r.macro_strict)<1e-9);
  }
});
for(let i=0;i<7;i++)test('换行与换奖励 '+(i+1),()=>{
  const x=page(11,{step:1,line:i});const a=x.view();
  assert(a.includes(D.ocr.pages[0].lines[i].gold));x.act('mode','1');
  assert.match(x.view(),/较大者/);
  const values=[...x.view().matchAll(/<td>(\d\.\d\d)<\/td>/g)].map(m=>+m[1]);
  assert.equal(values.length,4);assert(values.every(r=>r>=0&&r<=1));
});
test('八答独立，均值与总体标准差，零方差约定',()=>{
  const x=page(11,{step:2});assert.match(x.view(),/平均 0.500　总体标准差 0.500/);
  for(const v of ['0','3','5','6'])x.act('flip',v);
  assert.match(x.view(),/优势全取 0/);
  x.s.r='1,1,1,1,1,1,1,1';assert.match(x.view(),/优势全取 0/);
  x.act('flip','3');assert.match(x.view(),/-2.65/);
});
test('PPO 正负优势选不同项，DPO 拉大差距损失下降',()=>{
  const x=page(11,{step:3});assert.match(x.view(),/取裁剪项/);
  x.s.A=-1;assert.match(x.view(),/= -1.50/);
  x.s.algo=1;assert.match(x.view(),/0.644/);x.s.dw=2;assert.match(x.view(),/0.576/);
});
test('小数参数和旧版数值时长能恢复',()=>{
  saved['page:D11']={rho:1.35,A:-.3,beta:.2,eps:10};
  const x=page(11,{step:3});assert.equal(x.s.A,-.3);assert.equal(x.s.rho,1.35);assert.equal(x.s.eps,.2);
  saved['page:D15']={hours:1.5};assert.equal(page(15).s.hours,'1.5');delete saved['page:D15'];
});
test('同传首段与第二段并列，未取不等于未见',()=>{
  const x=page(13,{step:2});
  assert.match(x.view(),/韓琦傳.*封儀國公.*封魏國公.*空.*儀國公 · 错.*儀國公 · 错/s);
  assert.doesNotMatch(x.view(),/原文未见/);
  assert(D.c04.example.passage.includes('遷昭文館大學士、監修國史，封儀國公。'));
  x.s.field=4;assert.match(x.view(),/舉進士，名在第二.*舉進士 · 仅宽松对/s);
});
for(const [field,f] of Object.keys(D.c04.example.zs).entries())test('严格复核字段 '+f,()=>{
  for(const step of [0,1]){
    const x=page(13,{step,field,by:1});const text=x.view();
    for(const r of D.c04.runs.slice(0,step?5:3))assert(text.includes((100*r.field_acc[f].strict).toFixed(2)+'%'));
  }
  assert(page(13,{field,step:2}).view().includes(D.c04.example.zs[f].gold??'空'));
});
test('识读两种口径、无效设置和并列最低点',()=>{
  const x=page(13,{step:3});assert.match(x.view(),/104.41%.*25.58%/s);
  x.s.ocr=2;assert.match(x.view(),/6.90%.*7.83%/s);
  x.s.ocr=3;assert.equal(x.view().split('45.92%').length,3);
  const m=D.c04.train['4B'].best;
  assert.equal(m.val_loss[200],m.val_loss[240]);assert.equal(m.best_iter,200);
  x.s.step=4;x.s.cost=1;assert.match(x.view(),/200 和 240/);
});
test('十项配置与预分验证集、七步清单',()=>{
  const x=page(14,{step:1});assert.match(x.view(),/eval_dataset.*w13_wanggui_valid.*val_dataset.*valid.jsonl/s);
  for(let i=0;i<10;i++){x.s.setting=i;assert.doesNotMatch(x.view(),/undefined|null/);}
  x.s.setting=6;assert.match(x.view(),/gradient_accumulation_steps = 4/);
  x.s.step=4;x.s.op=4;assert(x.view().includes(D.gui.lf.extra_args));
});
test('历史价目与重试按同一币种计算，不能沿用无效输入前的报价',()=>{
  const x=page(15,{step:4,hours:'2.5'});
  for(const [i,p] of [.4,.8,1,2.5,1.92,7.36,10.75].entries()){
    x.s.plat=i;for(const r of [false,true]){x.s.retry=r;assert(x.cost().includes((p*(r?5:2.5)).toFixed(2)+(i<4?' 美元':' 元')));}
  }
  for(const h of ['-1','','1e50','NaN','Infinity','二','</input>']){x.s.hours=h;assert.match(x.cost(),/请输入/);}
});
test('贯穿项同读、冲突可撤回',()=>{
  const x=page(15,{step:3});x.act('pick','1');x.act('unpublished','是');assert.match(x.view(),/条件冲突/);
  x.act('pick','0');x.act('where','云端租用');assert.match(x.view(),/地点冲突/);
  x.act('where','本机');assert.doesNotMatch(x.view(),/冲突/);
  const y=page(11,{step:4});y.act('verifiable','部分能');assert.equal(w.W13.through.get().verifiable,'部分能');
  assert.equal(w.W13.through.get().where,'本机');
});

test('原段分屏连缀无缺，能定位完整封爵句',()=>{
  const x=page(13,{step:2});x.act('locate',0);
  assert.match(x.view(),/監修國史，封儀國公。/);
  const n=Number(x.view().match(/分屏 \d+ \/ (\d+)/)[1]);
  const text=Array.from({length:n},(_,part)=>{
    x.s.part=part;return x.view().split('class="t-text">')[1].split('</div>')[0];
  }).join('');
  assert.equal(text,D.c04.example.passage);
});

function mountReward(record){
  saved['page:D11']=record;
  const el=new classes[pages[11].component]();
  el.closest=()=>({getAttribute:()=>'D11'});
  el.setAttribute=el.addEventListener=()=>{};
  el.render=()=>el.view();
  el.connectedCallback();
  return el;
}
const legacy={step:3,line:2,mode:'cer',r:'1,0,0,1,0,1,1,0',rho:1.45,eps:.2,A:-.4,dw:.5,dl:-.5,beta:.1};
test('D11 旧版验证栏恢复到验证，既有奖励与参数保留，读取不写回',()=>{
  const old={...legacy},el=mountReward(old);
  assert.equal(el.s.step,4);assert.match(el.view(),/交给程序判对错/);
  for(const k of ['line','mode','r','rho','A'])assert.equal(el.s[k],legacy[k]);
  assert.deepEqual(saved['page:D11'],legacy);
});
test('D11 原来的前三栏不移位，新版进阶和验证重新打开时各回原位',()=>{
  for(const step of [0,1,2])assert.equal(mountReward({...legacy,step}).s.step,step);
  const el=mountReward({...legacy});el.set({step:3});
  const again=mountReward(saved['page:D11']);
  assert.equal(again.s.step,3);assert.match(again.view(),/裁剪后该取哪一项/);
  again.set({step:4});
  assert.equal(mountReward(saved['page:D11']).s.step,4);
  delete saved['page:D11'];
});
