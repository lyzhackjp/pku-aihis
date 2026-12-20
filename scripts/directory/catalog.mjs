// 候选，未经教师确认。发布名单、题名和材料沿用周表。只列索引字段，正文留在各讲。
import assert from 'node:assert/strict';
import {read, releases, rows} from '../release-catalog.mjs';
import {directory} from './home.mjs';
import {returnLink} from './return.mjs';
import {matches,changeQuery} from './search.mjs';

const tasks = [
  ['找材料','怎样从一个问题找到可回查的原页？'],
  ['辨材料','录文、字段和引句与原件相符吗？'],
  ['解释','同一批材料，换一种读法会怎样？'],
  ['写作','怎样从证据写到论点，逐条核注？'],
  ['做工具','怎样试跑、测试和调整自己的工具？']
];
// 每周的主任务、跨任务页号。按现号定位，同一页只建一条记录。
const topics = {
  '03':[0,{1:'01 02 03 10 27',2:'28 29'}],
  '04':[1,{0:'02 06 14 23',2:'18 20 21 22 29 31',4:'27'}],
  '05':[0,{1:'01 02 09 15 16 17 19 23 24',2:'20 22'}],
  '06':[1,{4:'10 11 12 14'}],
  '07':[1,{0:'01 02',2:'17 18',4:'21 22'}],
  '08':[2,{0:'05',1:'06 14 16 18 23',4:'09 17'}],
  '09':[2,{1:'05 08 09 10 12 26',4:'22'}],
  '10':[2,{1:'01 04 05 06 08 09 10 17 18 20',3:'13 15'}],
  '11':[3,{1:'01 16 17'}],
  '12':[4,{0:'02'}],
  '13':[4,{1:'05 06 13'}],
  '14':[3,{0:'02 03 03L',1:'03X 05 06 06C 06T 11 P',2:'04 07 07N 07R',4:'16 17'}]
};
// B02 另核的五个未写入页表的旧入口。
const extras = {'03':{D15:['D16','D17'],D18:['D19','D20']},'05':{D06:['D07']}};
export function compile(week, pages) {
  const w=week.slice(4), [title,needs,supplied,local]=rows[week];
  const [main,exceptions]=topics[w];
  const ids=new Set(pages.map(p=>p.id)), used=new Set(ids), labels=new Map();
  assert(ids.size===pages.length && ids.size>0,week+' 缺页或重号');
  for(const [task,names] of Object.entries(exceptions)) for(const name of names.split(' ')){
    const id='D'+name;
    assert(ids.has(id) && !labels.has(id) && tasks[task],week+' 任务指向无效 '+id);
    labels.set(id,Number(task));
  }
  for(const id of Object.keys(extras[w]||{})) assert(ids.has(id),week+' 合并页不存在 '+id);
  const list=pages.map(({id,title,aliases=[],section,station})=>{
    const old=[...new Set([...aliases,...(extras[w]?.[id]||[])])];
    for(const key of old){
      assert(/^D[A-Z0-9]+$/.test(key) && !used.has(key),week+' 旧号冲突 '+key);
      used.add(key);
    }
    assert(/^D[A-Z0-9]+$/.test(id) && typeof title==='string' && title.trim(),week+' 无效页表');
    return {w,id,title,old,task:labels.get(id)??main,section:String(section||station||'')};
  });
  return {w,title,needs,supplied,local,list};
}
export async function catalog(){
  const weeks=[];
  for(const week of releases.weeks){
    const m=JSON.parse(await read('docs/'+week+'/page-map.json'));
    weeks.push(compile(week,Array.isArray(m)?m:m.pages));
  }
  return {weeks,tasks};
}
const inline=x=>JSON.stringify(x).replaceAll('<','\\u003c');
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
export async function home(data){
  const fallback=data.weeks.map(({w,title})=>'<a href="week'+w+'/">'+escape(title)+' →</a>').join('\n');
  const template=await read('scripts/directory/home.html');
  return template.replace('/*CSS*/',()=>readCss).replace('<!--weeks-->',()=>fallback)
    .replace('/*APP*/',()=>'('+directory+')('+inline(data)+','+matches+','+changeQuery+');');
}
const readCss=await read('scripts/directory/home.css');
export function bridge(week){
  const aliases=Object.fromEntries(week.list.flatMap(p=>p.old.map(id=>[id,p.id])));
  const route={w:week.w,ids:week.list.map(p=>p.id),aliases};
  return '<script data-course-directory>('+returnLink+')('+inline(route)+');</script>';
}
export function attach(html,week){
  // 原页的脚本执行前先消解旧号，包括第十二周的 D23、D26。
  const meta=/<meta charset="utf-8"\s*\/?>/i;
  assert(meta.test(html) && !html.includes('data-course-directory'),week.w+' 入口缺失或已组装');
  return html.replace(meta,h=>h+bridge(week));
}
