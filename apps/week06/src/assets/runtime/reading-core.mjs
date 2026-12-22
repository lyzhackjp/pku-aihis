// 第六周 D05–D09 候选，未经教师确认。保留引擎原号，视图序位单列。
export const clamp=(i,n)=>Math.max(0,Math.min(n-1,Number(i)||0));
export const mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null;
export function permutation(ids,base){
  return Array.isArray(ids)&&ids.length===base.length&&new Set(ids).size===base.length&&ids.every(id=>base.includes(id));
}
export function move(seq,id,to){
  const a=seq.slice(),i=a.indexOf(id);
  if(i>=0&&to>=0&&to<a.length)a.splice(to,0,a.splice(i,1)[0]);
  return a;
}
export function cutLine(c,box){
  const boxes=c.ids.map(box),axis=1-c.axis;
  const low=Math.min(...boxes.map(b=>b[axis])),high=Math.max(...boxes.map(b=>b[axis]+b[axis+2]));
  return c.axis?[low,c.position,high,c.position]:[c.position,low,c.position,high];
}
// 只导出摘要，不把录文、框坐标或原始推理内容装进顺序文件。
// 图、引擎、全体区域和原始结果都参与匹配。重复读入产生的时间戳不属于原记录。
export async function recordDigest(r){
  const identity=[r.record_version,r.image.sha256,r.image.width,r.image.height,r.engine,r.regions,r.raw];
  const bytes=new TextEncoder().encode(JSON.stringify(identity));
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
}
export async function orderData(r,dir,auto,order){
  const {sha256,width,height}=r.image,{name,version,date}=r.engine;
  return {schema:'week06-reading/2',image:{sha256,width,height},engine:{name,version,date},
    record_sha256:await recordDigest(r),ids:r.regions.map(x=>x.id),direction:dir,automatic:auto,order};
}
export async function recoverOrder(file,r,auto,dir){
  if(file?.schema==='week06-reading/1')throw Error('旧文件缺少记录指纹。请从原记录重新导出，原顺序保留。');
  const expected=await orderData(r,dir,auto,[]);
  if(file?.schema!==expected.schema||file.direction!==dir||file.record_sha256!==expected.record_sha256||
    ['sha256','width','height'].some(k=>r.image[k]!==file.image?.[k])||
    ['name','version','date'].some(k=>r.engine[k]!==file.engine?.[k])||
    !permutation(file.ids,expected.ids)||!permutation(file.order,auto)||
    JSON.stringify(file.automatic)!==JSON.stringify(auto))throw Error('读序与当前图、记录或分区不符，原顺序保留。');
  return [...file.order];
}
export function commonLines(rows,det,rec){
  if(!det||!rec)return null;
  const ids=new Set(rec);
  return det.filter(id=>ids.has(id)).map(id=>rows.find(y=>y.region.id===id).region.order);
}
export function tokens(text){
  const s=text.trim();
  return (s.match(/\s/u)?s.split(/\s+/):Array.from(s)).map(x=>x==='-'?'－':x);
}
// “其他”合计了多个类别，不能作为同一字参与路径的合并。
export function lessonPath(table,picks,collapse){
  const a=table.map((col,i)=>col[picks[i]===1?1:0]);
  const out=collapse(a.map(x=>x.text)),prod=xs=>xs.reduce((p,x)=>p*x.prob,1);
  const kept=a.filter((x,i)=>x.text!=='－'&&x.text!==a[i-1]?.text);
  let sum=0,count=0;
  for(let mask=0;mask<2**a.length;mask++){
    const path=table.map((col,i)=>col[(mask>>i)&1]);
    if(collapse(path.map(x=>x.text)).text===out.text){count++;sum+=prod(path);}
  }
  return {...out,prob:prod(a),count,sum,kept,average:mean(kept.map(x=>x.prob))};
}
export const symbols=(charset,q)=>Array.from(q).map(c=>({c,code:'U+'+c.codePointAt(0).toString(16).toUpperCase(),index:Array.from(charset).indexOf(c)}));
export function observation(r){
  const t=r?.target_evidence;
  if(!t?.choice)return null;
  if(r.engine.name==='ndlocr-lite')return t.positions.length===1?t.positions[0]:null;
  return t.kept?.length===1?t.positions.find(p=>p.step===t.kept[0].step):null;
}
export function paired(group,records,engine){
  return (group.comparison||group.verification_pair).map(id=>records.find(r=>r.engine.name===engine&&r.engine.params.condition_id===id));
}
export function oldXML(r){
  if(r?.image.source.material_id!=='shide'||r.engine.name!=='ndlocr-lite'||typeof r.raw!=='string'||!r.engine.version?.includes('V-08'))return false;
  const rows=r.regions.filter(x=>x.kind==='LINE').sort((a,b)=>a.order-b.order);
  return rows.length===16&&rows.every((x,i)=>x.order===i&&x.class==='本文')&&
    rows[3].det_score===.856&&rows[3].text?.includes('謂足姦')&&rows[3].bbox?.join(',')==='689,132,38,1116'&&
    rows[0].text==='巻三'&&rows[0].det_score===.624&&rows[15].text==='六十三'&&rows[15].det_score===.567;
}
export function selection(rows,field,count){
  const ranked=rows.filter(x=>Number.isFinite(x[field])).sort((a,b)=>a[field]-b[field]||a.region.order-b.region.order);
  return ranked.length<count?null:ranked.slice(0,count).map(x=>x.region.id);
}
export const issues=[3,6,7,8,10,12,13];
export function misses(rows,ids,legacy){
  if(!legacy||!ids)return null;
  return rows.filter(x=>issues.includes(x.region.order)&&!ids.includes(x.region.id)).map(x=>x.region.order);
}
