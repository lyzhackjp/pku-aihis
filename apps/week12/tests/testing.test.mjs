// 第十二周 D10–14　候选，未经教师确认。公开留件与课堂构造。
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../prototype/'+name,import.meta.url),'utf8');
const w={addEventListener(){}}, classes={};
const ctx=vm.createContext({window:w,document:{addEventListener(){}},HTMLElement:class {querySelector(){return null;}}});
for(const f of ['data/data.js','data/w12-data.js','w12-lib.js'])vm.runInContext(read(f),ctx);
w.W12={D:w.W12_DATA,L:w.W12Lib,Through:{get:()=>({mine:{}})}};
w.Deck={esc:x=>String(x??''),DATA:w.DECK_DATA,store:{get:(_,d)=>d,set(){}},pageById:id=>w.DECK_DATA.pages.find(x=>x.id===id),register:(tag,cls)=>{classes[tag]=cls;}};
vm.runInContext(read('w12-first.js'),ctx);
vm.runInContext(read("w12-dev.js"),ctx);
vm.runInContext(read('w12-testing.js').replace(/\}\)\(\);\s*$/,'window.test={full,backup,restore,blank,markdown,CASE_EX,sides,verify,runCounts,attempts,kinds,variants,recs,kyoto,validSeed,recordRows,group};})();'),ctx);
const {full,backup,restore,blank,markdown,CASE_EX,sides,verify,runCounts,attempts,kinds,variants,recs,kyoto,validSeed,recordRows,group}=w.test;
const L=w.W12Lib,pm=w.DECK_DATA.pages;
const make=i=>{const C=classes[pm[i].component];const x=new C();x.pid=pm[i].id;x.s=x.start();x.render=()=>{};return x;};
test('页序与课时',()=>{
  assert.equal(pm.length,28);assert.equal(pm.reduce((n,x)=>n+x.minutes,0),160);
  assert.equal(pm.slice(10,15).map(x=>x.minutes).join(','),'5,12,6,12,8');
});
for(let i=10;i<=14;i++)test('D'+i+' 逐签检查简释与输出',()=>{
  const x=make(i);
  for(let j=0;j<x.labels.length;j++){
    x.s.tab=j;const html=x.view();
    assert.ok(html.length>95);assert.doesNotMatch(html,/undefined|NaN/);
    for(const word of x.words())assert(w.W12.frame.words.includes(word)&&w.W12.frame.small[word],word);
  }
});
test('未猜时不显示测量值',()=>{
  const x=make(10);x.change('reveal');assert.doesNotMatch(x.view(),/19%/);
  for(let i=0;i<3;i++){x.change('guess',i);x.change('reveal');assert.match(x.view(),/−24%.*−20%.*\+19%/s);x.change('reset');}
});
for(const set of kinds)test(set.source+' 分类按题计数',()=>{
  const a=set.items.map(x=>x.answer);assert.equal(attempts(set,a),5);
  a[0]='';assert.equal(attempts(set,a),4);
});
test('九组终端汇总与提前返回',()=>{
  assert.equal(runCounts().join(','),'177,1,24,70,0,34,8,0,0');
  for(let i=0;i<5;i++){
    const x=make(11);x.s.record=i;const cue=x.cue();
    assert(w.W12.frame.transcript('R-12').some(y=>y.text.includes(cue)),cue);
  }
  assert.match(w.W12_DATA.dezoomify.files['live_dezoomers.head.rs'],/DEZOOMIFY_LIVE_TESTS.*is_none.*\n\s+return;/);
});
test('尚缺一格、空白与无任务名',()=>{
  const x=restore(backup(CASE_EX[0]));x.task='';assert(full(x));
  x.rows.edge.out=' \n ';assert(!full(x));assert(!full(blank()));
});
for(const x of CASE_EX)test(x.name+' 逐格往返和缺项拒绝',()=>{
  const obj=backup(x),y=restore(JSON.parse(JSON.stringify(obj)));
  assert.equal(markdown(y),markdown(x));assert(full(y));
  delete obj.rows.bad.out;assert.throws(()=>restore(obj));assert(full(x));
});
test('非本页备份或坏字段不替换',()=>{
  for(const obj of [null,{},blank(),{...backup(blank()),task:1},{...backup(blank()),rows:{}}])assert.throws(()=>restore(obj));
});
for(const [idx,v] of variants.entries()){
  test(v+' 分解计算与逐块相加一致',()=>{
    for(let W=1;W<=10;W++)for(let H=1;H<=10;H++)for(let t=1;t<=6;t++){
      const ts=L.tiles(W,H,t,v),vals=sides(v,{W,H,t});
      for(const [i,p] of ['count','area'].entries()){
        const {lhs,rhs}=L.PROPS[p].eval({W,H,t},ts);
        assert.equal(vals[i].join(),[lhs,rhs].join());
      }
    }
  });
  test(v+' 首个反例和缩小路径',()=>{
    const results=verify(idx,1,1000);
    for(const [i,p] of ['count','area'].entries()){
      const a=results[i],old=L.check(v,p,{seed:1,n:12});
      assert.equal(JSON.stringify(a.steps),JSON.stringify(old.steps));
      assert.equal(a.passed,old.failing?old.passed:1000);
    }
  });
}
test('反例步进操作保持唯一标识，连续前进、后退和跳末不越界',()=>{
  const x=make(13);Object.assign(x.s,{tab:1,variant:2,n:0,seed:'89'});
  x.change('run');
  assert.equal(x.compute()[1].steps.length,26);
  for(const [k,i] of [['prevStep',0],['nextStep',1],['nextStep',2],['prevStep',1],['prevStep',0],['lastStep',25],['nextStep',25],['prevStep',24]]){
    x.change(k,0);
    assert.equal(x.s.step,i);
    const html=x.view();
    for(const id of ['prevStep','nextStep','lastStep'])assert.equal(html.split('data-do="'+id+'" data-v="0"').length,2);
    assert.ok(html.includes('第 '+(i+1)+' / 26 步'));
  }
});
test('四种手算口径',()=>assert.equal(variants.map(v=>sides(v,{W:5,H:3,t:2})[1][0]).join(','),'15,18,8,6'));
test('无效种子不能触发检验',()=>{for(const x of ['0','', ' 1','3.4','0x10','1000000000'])assert(!validSeed(x));});
test('变异数与去重、重现和换参',()=>{
  const p=make(13);p.s.tab=2;p.change('mutate');
  const r=p.fuzz();assert.equal(r.counts.crash,4);
  assert.equal(r.counts.ok+r.counts.format+r.counts.crash,1000);
  assert.equal(r.crashes.length,new Set(r.crashes.map(c=>c.input)).size);
  for(const c of r.crashes)assert.throws(()=>L.parseInfo(c.input));
  p.change('fn',0);assert(!p.s.fran);assert.equal(p.fuzz().counts.crash,0);
});
for(const [title,id,cue] of recs)test(title+' 按原行定位',()=>assert(w.W12.frame.transcript(id).some(x=>x.text.includes(cue)),cue));
test('两轮一分钟分列在定向之前和之后',()=>{
  const a=w.W12.frame.transcript('cp5').map(x=>x.text).join('\n');
  assert.match(a,/CRASH after 65.*CRASH after 21927.*106391.*UNEXPECTED.*107431/s);
});
test('Windows 四组、六个卡点及 22 与 21',()=>{
  assert.equal(group.map(x=>x.length).join(','),'4,6,6,6');
  for(let i=0;i<10;i++)assert(recordRows(i)[0].includes('==== '+i));
  assert.match(recordRows(6).join(' '),/Resolved 22.*下载 21/);
  assert(group[2].every(x=>x.stuck&&x.fix));
});
test('四套任务示例填入后均为可折行文本',()=>{
  const p=make(12);
  for(const sample of CASE_EX){
    Object.assign(p.s,sample);
    assert(p.view().includes('data-field="task" placeholder="例如，核对跨页引文">\n'+sample.task+'</textarea>'));
  }
});
test('多行表单重绘保留前导空行，备份还原不改变内容',()=>{
  const p=make(12),u=make(14),a='\n史料甲',b='\n\n史料乙';
  Object.assign(p.s,restore(backup(CASE_EX[0])));
  p.s.task=a;p.s.rows.normal={in:a,out:b};
  const values=page=>Array.from(page.view().matchAll(/<textarea[^>]*>([\s\S]*?)<\/textarea>/g),m=>m[1].replace(/^\n/,''));
  assert.deepEqual(values(p),[a,a,b]);
  const r=restore(JSON.parse(JSON.stringify(backup(p.s))));
  assert.equal(r.task,a);assert.equal(r.rows.normal.out,b);
  p.s.tab=2;assert.deepEqual(values(p),[a,b]);
  u.s.tab=3;u.s.mine=a;u.change('at',2);assert.deepEqual(values(u),[a]);
});
