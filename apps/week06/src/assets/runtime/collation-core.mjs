// 第六周 4.2–5.2，候选，未经教师确认。保留输入，另算比较结果。
export const variants={'説':'說','断':'斷'};
export const modelAngle=engine=>engine==='pp-ocrv6'?-90:90;
export function treatment(v){
  const kind=v.effect||'stamp';
  return {kind,amount:kind==='otsu'?0:Number(v.effectAmount??0.7)};
}
export function seriesKey(page,sha,box,v){
  const condition=page==='D16'?treatment(v):page==='D17'?v.directionEngine||'pp-ocrv6':'pair';
  return JSON.stringify([page,sha,box,condition]);
}
export function lastSeries(records,key,count){
  const latest=records.findLast(r=>r.engine.params?.seriesKey===key);
  if(!latest)return [];
  const rows=records.filter(r=>r.engine.params?.seriesKey===key&&r.engine.params.batch===latest.engine.params.batch)
    .sort((a,b)=>a.engine.params.step-b.engine.params.step);
  return rows.length===count&&rows.every((r,i)=>r.engine.params.step===i)?rows:[];
}
export function point(x,y,width,height){
  return [Math.max(0,Math.min(width-1,Math.floor(x))),Math.max(0,Math.min(height-1,Math.floor(y)))];
}
export function rectangle(a,b){
  return [Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(a[0]-b[0])+1,Math.abs(a[1]-b[1])+1];
}
export function readingOrder(regs,mode){
  const body=regs.filter(x=>x.class==='正文'),notes=regs.filter(x=>x.class!=='正文').sort((a,b)=>b.bbox[0]-a.bbox[0]);
  if(mode==='body')return body;
  if(mode==='separate')return [...body,...notes];
  const anchor=x=>body.some(y=>y.id===x.after)?x.after:body.at(-1)?.id;
  return body.length?body.flatMap(x=>[x,...notes.filter(y=>anchor(y)===x.id)]):notes;
}
export function missing(text,chars){
  const set=new Set(chars);
  return [...new Set([...text].filter(c=>!/[\r\n]/.test(c)&&!set.has(c)))];
}
export function leaders(draft){
  const a=draft.severity.map((n,i)=>({n:Number(n),i})).filter(x=>x.n>0&&draft.interference[x.i]).sort((a,b)=>b.n-a.n);
  return {top:a.slice(0,2),tie:a.length>2&&a[1].n===a[2].n};
}
export function teachingPair(reference){
  return {reference,hypothesis:reference.replace('盡','姦').replace('說','説').replace('斷','断')};
}
export function savedExcerpt(record){
  if(!record||record.image.source.material_id!=='shide'||record.engine.name!=='ndlocr-lite'||
      typeof record.raw!=='string'||!record.raw.includes('<OCRDATASET')||record.engine.params?.experiment)return;
  const parts=[3,4,5].map(n=>record.regions.filter(x=>x.order===n));
  if(parts.some(xs=>xs.length!==1||typeof xs[0].text!=='string'))return;
  const text=parts.map(xs=>xs[0].text).join(''),end=text.indexOf('近也');
  if(end>=0&&[...text.slice(0,end+2)].length===115)return text.slice(0,end+2);
}
export function pairedRows(ref,hyp){
  const a=ref.replace(/\r\n?/g,'\n').split('\n'),b=hyp.replace(/\r\n?/g,'\n').split('\n');
  return Array.from({length:Math.max(a.length,b.length)},(_,i)=>({reference:a[i]??'',hypothesis:b[i]??''}));
}
// 行统计按配对关系求值。整页另取参照原序，不能因人工配对而消除倒序。
export function evaluate(rows,original,v,compareLines,cer){
  const opts={denominator:v.denominator||'N',mapping:v.fold?JSON.parse(v.customMap??JSON.stringify(variants)):{}};
  const a=rows.map((x,i)=>({id:String(i),text:x.reference}));
  const b=rows.map((x,i)=>({id:String(i),text:x.hypothesis}));
  if(v.reverse)b.reverse();
  const stats=compareLines(a,b,opts);
  if(original)stats.page=cer(original.map(x=>x.text).join(''),b.map(x=>x.text).join(''),opts);
  return stats;
}

// 写入贯穿草稿，再从课堂记录核对。中途失败须保留编辑框中的草稿。
export async function commitRule(draft,index,text,save,read) {
  if(!Number.isInteger(index)||index<0||index>2||typeof text!=='string'||!text.trim())
    throw Error('请先写下这一条录文规范。');
  const old=draft.conventions;
  const next=old.slice();
  next[index]=text;
  draft.conventions=next;
  try{
    await save();
    const saved=await read();
    if(!next.every((s,i)=>saved?.through?.draft?.conventions?.[i]===s))
      throw Error('未读回相同的三条规范，编辑稿仍在。请重新核对。');
  }catch(e){
    if(draft.conventions===next)draft.conventions=old;
    throw e;
  }
}
