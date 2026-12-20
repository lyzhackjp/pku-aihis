// 候选，未经教师确认。合并号、次序和返回入口的独立期望值。
import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,home,attach,compile} from './catalog.mjs';
import {matches,changeQuery} from './search.mjs';
import {read} from '../release-catalog.mjs';
import vm from 'node:vm';
const data=await catalog(), pages=data.weeks.flatMap(x=>x.list), html=await home(data);
const lookup=q=>pages.filter(p=>matches(p,q)).map(p=>p.w+'/'+p.id);
const old={'03/D16':'03/D15','03/D17':'03/D15','03/D19':'03/D18','03/D20':'03/D18','05/D05':'05/D04','05/D07':'05/D06','06/D13':'06/D12','07/D13':'07/D12','07/D15':'07/D14','12/D23':'12/D03','12/D26':'12/D08'};
test('放映次序、页题及任务覆盖',async()=>{
  assert.equal(pages.length,323);
  for(const {w,list} of data.weeks){
    const raw=JSON.parse(await read('docs/week'+w+'/page-map.json'));
    assert.deepEqual(list.map(p=>[p.id,p.title]),(raw.pages||raw).map(p=>[p.id,p.title]));
    for(const p of list){
      assert(data.tasks[p.task]);
      assert.deepEqual(lookup(w+'/'+p.id),[w+'/'+p.id]);
    }
  }
  assert.deepEqual(data.tasks.map((_,i)=>pages.filter(p=>p.task===i).length),[46,114,66,37,60]);
});
test('十一旧号不另计或串周',()=>{
  assert.equal(pages.flatMap(p=>p.old).length,11);
  for(const [a,b] of Object.entries(old))assert.deepEqual(lookup(a),[b]);
});
test('直接访问旧链接，周内逻辑运行前消解',()=>{
  for(const [a,b] of Object.entries(old)){
    const [w,id]=a.split('/'), location={hash:'#'+id};
    const js=attach('<meta charset="utf-8">',data.weeks.find(x=>x.w===w)).split('data-course-directory>')[1].split('</script>')[0];
    vm.runInNewContext(js,{location,window:{addEventListener(){}},history:{replaceState(s,t,k){location.hash=k;}},
      MutationObserver:class{observe(){}},document:{}});
    assert.equal(w+'/'+location.hash.slice(1),b);
  }
});
test('周内存在同名时只查对应周',()=>{
  assert.equal(lookup('D12').length,12);
  assert.deepEqual(lookup('第８周 Ｄ１２'),['08/D12']);
  assert.deepEqual(lookup('week13/#d12'),['13/D12']);
});
test('异序和字母页',()=>{
  assert.deepEqual(pages.filter(p=>p.w==='12').slice(20,23).map(p=>p.id),['D20','D29','D21']);
  for(const id of ['D00M','D10S','DR','DP'])assert.deepEqual(lookup('14/'+id),['14/'+id]);
  assert.deepEqual(lookup('14/D10'),['14/D10']);
});
test('无此页和未开放周不得回落',()=>{
  for(const q of ['08/D99','01/D00','02/D01','15/D00','</script>'])assert.deepEqual(lookup(q),[]);
});
test('中文题名跨周查找',()=>{
  assert.deepEqual(lookup('王珪'),['07/D01','07/D08','07/D09','07/D18','08/D01','08/D23','13/D13']);
});
test('原页和旧号冲突须拒绝',()=>{
  const list=structuredClone(data.weeks[0].list);
  list[0].aliases=['D15'];
  assert.throws(()=>compile('week03',list),/旧号冲突/);
});
test('重复页面与重复装配须拒绝',()=>{
  const week=data.weeks[0];
  assert.throws(()=>compile('week03',week.list.concat(week.list[0])),/重号/);
  assert.throws(()=>attach(attach('<meta charset="utf-8">',week),week),/已组装/);
});
test('目录无外部脚本、课件资源、模型和后台请求',()=>{
  assert.doesNotMatch(html,/<(?:img|iframe|script)\b[^>]*src=|fetch\(|XMLHttpRequest|<link rel="(?:preload|prefetch)"|https?:\/\/(?!github.com)/i);
  assert(html.length<70000);
  new vm.Script(html.split('<script>')[1].split('</script>')[0]);
});
const edit=(s,q)=>({...s,...changeQuery(s,q)});
test('零命中后取消，保留三档的任务、周次和当前组',()=>{
  for(const start of [8,12]){
    const s={tab:'tasks',group:'2',w:'08',start,q:'',source:'',beforeSearch:null};
    const miss=edit(s,'13/D99');
    assert.equal(miss.w,'');
    assert.deepEqual(edit(miss,''),s);
  }
});
test('检索改词和筛选后，跨刷新或会话返回仍能清空再查',()=>{
  const s={tab:'tasks',group:'2',w:'08',start:8,q:'',source:'',beforeSearch:null};
  const hit={...edit(s,'D12'),w:'13',source:'13/D12'};
  const saved=JSON.parse(JSON.stringify(edit(hit,'12/D26')));
  assert.deepEqual(edit(saved,''),s);
  const elsewhere={...s,w:'14',start:4};
  assert.deepEqual(edit(edit(elsewhere,'王珪'),''),elsewhere);
});
test('直接删词、空格及来源页起搜均按原位置退回',()=>{
  for(const source of ['','13/D12']){
    const s={tab:'weeks',group:'13',w:'',start:12,q:'',source,beforeSearch:null};
    const blank=edit(edit(s,'12/D26'),' ');
    assert.equal(blank.start,12);
    assert.deepEqual(edit(blank,''),s);
  }
});
test('课堂目录先读左列再读右列，窄屏用原顺序',()=>{
  assert.deepEqual(data.weeks.map(x=>x.w),Array.from({length:12},(_,i)=>String(i+3).padStart(2,'0')));
  assert.match(html,/@media\(min-width:881px\)\{\.weeks\{grid-auto-flow:column\}\}/);
  assert.match(html,/@media\(max-width:880px\)\{[^@]*\.weeks\{grid-template-columns:minmax\(0,1fr\)\}/);
  assert.doesNotMatch(html,/tabindex="[1-9]/);
});
