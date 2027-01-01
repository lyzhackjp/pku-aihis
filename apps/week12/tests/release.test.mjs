// 第十二周 D15–19　候选，未经教师确认。公开留件与课堂构造。
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../prototype/'+name,import.meta.url),'utf8');
const w={addEventListener(){}}, classes={};
const ctx=vm.createContext({URL,window:w,document:{addEventListener(){}},HTMLElement:class {querySelector(){return null;}}});
for(const f of ['data/data.js','data/w12-data.js','w12-lib.js'])vm.runInContext(read(f),ctx);
w.W12={D:w.W12_DATA,L:w.W12Lib,Through:{get:()=>({mine:{}})}};
w.Deck={esc:x=>String(x??''),DATA:w.DECK_DATA,store:{get:(_,d)=>d,set(){}},pageById:id=>w.DECK_DATA.pages.find(x=>x.id===id),register:(tag,cls)=>{classes[tag]=cls;}};
vm.runInContext(read('w12-first.js'),ctx);
vm.runInContext(read("w12-dev.js"),ctx);
vm.runInContext(read("w12-testing.js"),ctx);
vm.runInContext(read('w12-release.js').replace(/\}\)\(\);\s*$/,'window.test={logs,levels,byLevel,evidence,area,trace,matrix,deliver,citation,file,parts,moveExcerpt};})();'),ctx);
const {logs,levels,byLevel,evidence,area,trace,matrix,deliver,citation,file,parts,moveExcerpt}=w.test;
const L=w.W12Lib,pm=w.DECK_DATA.pages;
const make=i=>{const C=classes[pm[i].component];const x=new C();x.pid=pm[i].id;x.s=x.start();x.render=()=>{};return x;};
test('页序与课时',()=>{
  assert.equal(pm.length,28);assert.equal(pm.reduce((n,x)=>n+x.minutes,0),160);
  assert.equal(pm.slice(15,20).map(x=>x.minutes).join(','),'8,4,5,11,9');
});
for(let i=15;i<=19;i++)test('D'+i+' 逐签检查简释与输出',()=>{
  const x=make(i);
  for(let j=0;j<x.labels.length;j++){
    x.s.tab=j;const html=x.view();
    assert.ok(html.length>95);assert.doesNotMatch(html,/undefined|NaN/);
    for(const word of x.words())assert(w.W12.frame.words.includes(word)&&w.W12.frame.small[word],word);
  }
});
for(const [i,n] of [2,547,56,665].entries()){
  test('R-14 行数和级别组合 '+i,()=>{
    assert.equal(logs[i].length,n);
    for(let mask=0;mask<16;mask++){
      const lv=Object.fromEntries(levels.map((s,j)=>[s,!!(mask&(1<<j))]));
      const list=byLevel({file:i,lv});
      assert.equal(list.length,logs[i].filter(r=>lv[r.level]).length);
      assert(list.every((x,j)=>lv[x.level]&&(!j||list[j-1].n<x.n)));
    }
  });
}
for(const [i,line,status,n] of [[1,75,200,96],[3,63,400,108]])test('R-14 图像信息与同名请求 '+i,()=>{
  assert.match(evidence(i,0).text,/info\.json: status=200/);
  assert.equal(evidence(i,1).n,line);
  assert(evidence(i,1).text.includes('status='+status));
  assert.equal(logs[i].filter(x=>x.text.includes('default.png: status='+status)).length,n);
  const x=make(15);x.change('cmp',1);x.change('original',i);
  assert(x.view().includes('原行 '+line));x.change('last');assert(x.view().includes('原行 '+logs[i].length));
  levels.forEach((_,j)=>x.change('lv',j));assert.match(x.view(),/没有符合条件/);
});
for(const bug of [true,false])test('分片断点与面积 '+bug,()=>{
  const a=trace(bug);assert.equal(a.length,16);
  assert.equal(a.filter(r=>r.line===6).length,6);
  assert.equal(area(a.at(-1).out),bug?18:15);
  assert.equal(a.at(-1).out.at(-1).join(),bug?'4,2,2,1':'4,2,1,1');
  const x=make(15);x.change('bug',bug?0:1);
  for(let i=0;i<3;i++)x.change('continue');
  const y=a[x.s.i];assert.equal(y.x,4);assert.equal(y.w,bug?2:1);
  x.change('bug',bug?1:0);assert.equal(x.s.i,a.indexOf(y));x.change('reset');assert.equal(x.s.i,0);
});
test('十次构造及成因分别记录',()=>{
  const m=matrix();assert.equal(m.map(row=>row.filter(Boolean).length).join(),'0,0,4,2,0,0');
  assert.equal(m[3].flatMap((v,i)=>v?[i+1]:[]).join(),'4,8');
  const x=make(16);x.change('cause',1);x.change('which',3);x.change('cause',2);x.change('why');
  assert.match(x.view(),/第 4、8 次失败/);x.change('which',2);assert.equal(x.s.cause[2],1);
});
for(const [name,at,pattern] of [
  ['live-compat.yml',6,/cron/],[null,7,/pull_request/],[null,26,/continue-on-error/],[null,29,/LIVE/],
  ['optimized-builds.yml',14,/ubuntu/],['',16,/windows/i],['',18,/macos/i],['',20,/linux|ubuntu/i],
  ['',40,/refs\/tags/],['',56,/exe/],['',57,/linux.*tgz/],['',58,/macos.*tgz/]
])test('构建或联网配置原行 '+at,()=>assert.match(file(name===null?'live-compat.yml':name||'optimized-builds.yml')[at-1],pattern));
for(const [i,field,tab,n] of [[17,'phase',0,4],[17,'opinion',1,3],[18,'stage',1,4]])for(let j=0;j<n;j++)test(field+' 原录定位 '+j,()=>{
  const x=make(i);x.s.tab=tab;x.change(field,j);
  const rec=tab&&i===17||j===3?'cp6b':'cp6';
  assert(w.W12.frame.transcript(rec).some(row=>row.text.includes(x.cue())),x.cue());
  assert(x.view().includes(rec));
});
for(let run=0;run<3;run++)for(let aud=0;aud<3;aud++)test('交付组合 '+run+' / '+aud,()=>{
  for(let mask=0;mask<=7;mask++){
    const p=[0,1,2].filter(j=>(1<<j)&mask),d=deliver(run,aud,p);
    assert.equal(d.length,4);assert(d.every(Boolean));
    assert.equal(d[2]==='0 个平台',!mask);
    if(mask&&aud===0&&run!==2)assert(d[2].includes(p.length+' 份'));
  }
});
const s={title:'中文: #1',author:'甲"乙',date:'2024-02-29',version:'0.10',url:''};
test('保留引号、版本和空网址',()=>{
  const c=citation(s);assert.equal(c.issue,'');assert.equal(c.cff.length,7);
  assert.equal(JSON.parse(c.cff[6].slice(10)),s.author);assert(c.ref[0].includes('2024'));
  assert(c.cff[3].includes('"0.10"'));
});
for(const [k,v] of [['date','2026-02-29'],['url','https://test@localhost'],['url','javascript:void(0)'],['author',' '],['version',''],['title','']])test('引文提示 '+k+' '+v.length,()=>assert(citation({...s,[k]:v}).issue));
test('长行不截字',()=>{const t='a文😀'.repeat(80);assert.equal(parts(t,32).join(''),t);});
test('旧版选择可读',()=>{
  const prior=w.Deck.store.get;
  try{
    w.Deck.store.get=()=>({file:'debug.log',pick:4,run:'byte',aud:'B',plats:[],author:'甲'});
    assert.equal(make(15).s.file,1);assert.equal(make(16).s.which,4);assert.equal(make(18).s.plats.length,0);
    assert.equal(make(18).s.run,2);assert.equal(make(19).s.author,'甲');
  }finally{w.Deck.store.get=prior;}
});
for(const [i,os,ext] of [[0,'windows','rs.exe'],[1,'macos','macos.tgz'],[2,'ubuntu','linux.tgz']])test('按系统查配置和发布文件 '+os,()=>{
  const x=make(18);x.s.tab=2;x.change('target',i);
  assert(x.view().includes(os)&&x.view().includes(ext));
  assert(file('optimized-builds.yml')[x.position()].endsWith(ext));
  x.change('event',0);assert.match(x.view(),/未进入发布页/);
});
for(const count of [1,6,7,8,13,14,15,58,665])test('折读首尾及逐段回退 '+count,()=>{
  const lines=Array.from({length:count},(_,i)=>i);
  for(let pos=0;pos<count;pos++){
    const back=moveExcerpt(pos,count,'prev'),next=moveExcerpt(pos,count,'next');
    assert.equal(back,Math.max(pos-7,0));
    assert(lines.slice(back,back+7).length>0);
    assert(next>=pos&&next<count);
    assert.equal(moveExcerpt(pos,count,'home'),0);
    assert.equal(moveExcerpt(pos,count,'end'),Math.max(0,count-7));
    if(next!==pos)assert.equal(moveExcerpt(next,count,'prev'),pos);
  }
});
