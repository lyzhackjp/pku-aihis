// 候选，未经教师确认。讲义 §2.2–3.5。本页练习与书库记录分开。
import type {ReadingInput} from './research-records';
export const routes=[
  ['同一题录','筛选书库','改进度'],
  ['合成类号','加主题','留入口'],
  ['四种工具','排队','写说明','核读'],
  ['任务','检索','选页','先读','核验'],
  ['选页','先读','核验','版本','笔记']
];
export const periods=['1900年代','1910年代'],genres=['期刊论说','书信','日记'];
export const topics=['教育','贸易'];
export function addTopic(list:string[],value:string){
  const name=value.trim();
  if(!name)throw Error('请先填写新主题。');
  if(list.some(t=>t.normalize('NFKC')===name.normalize('NFKC')))throw Error('主题已在表内，原有类号不变。');
  if(Array.from(name).length>12)throw Error('本练习的主题限 12 个字。');
  return [...list,name];
}
export function facets(list:string[],a:number,b:number,c:number){
  return {code:'A'+(a+1)+' · B'+(b+1)+' · C'+(c+1),name:[periods[a],genres[b],list[c]],
    branches:periods.length*genres.length,total:periods.length*genres.length*list.length};
}
export const extensions=[
 ['著录文献','题录 → 原件','留下所读版本和页序。','按原地址找回原件。'],
 ['出现新问题','原件 → 来源笔记','记下一处引文和自己的疑问。','新笔记指回原页，无须另存一份原件。'],
 ['换个角度比较','笔记 → 问题索引','两则笔记为何相关？','先记比较理由，因果关系仍要另找证据。']
];
export const outcomes=[
 ['题录、摘要','补读顺序与理由'],['具体段落','数据、原话和位置'],['原句及上下文','语境中的词义'],
 ['界定的页段','本段的论证步骤'],['有共同问题的两份材料','可比处与差异'],['待核说法与原文','支持范围与理由']
];
export function addPages(prior:ReadingInput[],next:ReadingInput[]){
  const byPage=new Map(prior.map(p=>[p.pageId,p]));
  for(const p of next){
    if(byPage.has(p.pageId)&&byPage.get(p.pageId).uri!==p.uri)throw Error('同一页有两个修订，请先移除旧页。');
    byPage.set(p.pageId,p);
  }
  const all=Array.from(byPage.values());
  if(all.reduce((n,p)=>n+p.text.length,0)>60000)throw Error('合计超过 6 万字符，请缩小页段。');
  return all;
}
export function linksIn(text:string){
  return [...new Set(text.match(/patchouli:\/\/texts\/[a-zA-Z0-9_.?&=%/\-]+/g)||[])];
}
export function draftAddress(lesson:string,run:{input:ReadingInput[]}|undefined,first:()=>string){
  return (lesson==='D19'?run?.input?.[0]?.uri:'')||first();
}
export function cutText(text:string,limit=104,lines=3){
  const pages:string[]=[];
  let row='',width=0,n=0;
  for(const char of text){
    const w=/[ -~]/.test(char)?1:2;
    if(width+w>limit||n===lines){pages.push(row);row='';width=n=0;}
    row+=char;width+=w;if(char==='\n')n++;
  }
  return [...pages,row];
}

// The menu inspects each frozen page. It never changes the set sent to the model.
export function scopeView(input:Pick<ReadingInput,'title'|'pdfPage'>[],loc:number,segment:number){
  const index=Math.max(0,Math.min(loc,input.length-1));
  const labels=input.map((p,j)=>'PDF 序 '+p.pdfPage+'　·　第 '+(j+1)+' 项 / 共 '+input.length+' 项');
  const title=input[index]?.title?.trim()||'未题名';
  const parts:string[]=[];
  let rest=title;
  while(rest){
    const part=cutText(rest.slice(0,150),150,2)[0];
    const split=part.lastIndexOf(' ')+1;
    const end=part.length<rest.length && split>part.length*.7 ? split : part.length;
    parts.push(rest.slice(0,end));
    rest=rest.slice(end);
  }
  const part=Math.max(0,Math.min(segment,parts.length-1));
  return {index,labels,parts,part};
}
