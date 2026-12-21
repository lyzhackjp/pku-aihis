// 候选，未经教师确认。仅在本机查词、选择题录和区分本轮依据。
import type {ConceptCategory} from './concept-appendix';

export function searchTerms(categories:ConceptCategory[],category:number,query:string,regex:boolean){
  let re:RegExp;
  if(regex&&query){
    try{re=new RegExp(query,'i');}
    catch{return {matches:[],error:'正则表达式格式错误，请改写或取消正则。'};}
  }
  const matches=categories.flatMap((c,i)=>category!==-1&&category!==i?[]:c.terms.map(term=>({...term,label:c.label})))
    .filter(t=>{
      const value=[t.term,t.en||'',t.definition].join(' ');
      return re?re.test(value):value.toLowerCase().includes(query.toLowerCase());
    });
  return {matches,error:''};
}
export function folios(text:string,limit=152){
  const pages:string[]=[];
  let width=0,current='',lines=0;
  for(const char of text){
    const size=/[ -~]/.test(char)?1:2;
    if(width+size>limit||lines>=3){pages.push(current);current='';width=lines=0;}
    current+=char;width+=size;
    if(char==='\n')lines++;
  }
  return [...pages,current];
}
// Keep punctuation and whitespace so that joining the panels recovers the source.
export function readingPanels(text:string,limit=140){
  const panels:string[]=[];
  let rest=text;
  while(rest){
    const head=folios(rest.slice(0,limit+1),limit)[0];
    if(head.length===rest.length){panels.push(head);break;}
    const split=Math.max(...['。','？','；','，',' '].map(stop=>head.lastIndexOf(stop)))+1;
    const end=split>=head.length*.48?split:head.length;
    panels.push(rest.slice(0,end));rest=rest.slice(end);
  }
  return panels;
}
export const route=[
  ['材料身份','先辨认手里的版本','看题名和原件，分清整期、节选与研究稿。'],
  ['范围与队列','下次从哪里接着读？','写明问题、已读 PDF 页序、缺口和下一步。'],
  ['独立阅读','哪几页足以重述作者的意思？','核读原页后选页，写下自己的理解，再冻结这一轮。'],
  ['人机比较','机器的回答需要怎样收窄？','先核对本轮范围。没有模型时，仍可写人工版和理由。'],
  ['笔记与关系','两条转述有几处独立依据？','写明出处、关系、理由和反例。同源转述不能重复计数。'],
  ['修订与复核','改过识读文字，原判断还成立吗？','对读两版，回到核验笔记的“版本”追加复核。'],
  ['备份与接续','恢复后还能找到这轮判断吗？','先在空库核对旧引文。独立草稿、卡片和词表另存完整备份。']
];
export function materialInfo(item:any){
  const origin=JSON.parse(item.custom_fields_json||'{}')?.['x-pku-material-origin'];
  return {id:item.item_id,title:item.title||'未题名',kind:origin?.kind||'书库题录',note:item.note||''};
}
export function filterMaterials(rows:ReturnType<typeof materialInfo>[],query:string,kind:string){
  return rows.filter(m=>(kind==='全部'||kind===m.kind)&&(m.title+' '+m.note).toLowerCase().includes(query.trim().toLowerCase()));
}
export const recordKey=(kind:'queue'|'question',id:string)=>'course-dejiao-'+kind+'/'+id;
export function scopeStatus(input:{itemId:string}[],id:string){
  if(!input.length)return '未冻结阅读轮次';
  const n=input.filter(p=>p.itemId===id).length;
  return n?'本题录占本轮 '+n+' / '+input.length+' 页':'本轮未含当前题录，请先核对范围';
}
