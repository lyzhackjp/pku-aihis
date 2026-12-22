// 讲义第三节至 4.1。候选，未经教师确认。
export function candidates(rules,v){
  const facts={script:v.script||'zh'};
  for(const k of ['hand','vertical','complex','coords','private','offline'])facts[k]=!!v[k];
  return rules.filter(r=>Object.entries(r.when).every(([k,values])=>values.includes(facts[k])));
}
export function canCompare(r,skipDots){
  return !skipDots||r.engine.name!=='dots.ocr';
}
export function boxSelection(r,id,box){
  const regs=r?.regions.filter(y=>box(y))||[];
  return {regs,x:regs.find(y=>y.id===id)||regs.find(y=>y.text&&Array.from(y.text).length===1)||regs[0]};
}
export function matchPeer(base,x,rec,box,iou){
  return rec===base&&x?{y:x,score:1}:matchByBox(x,rec?.regions||[],box,iou);
}
export function choosePeer(records,base,name){
  return records.filter(r=>r.image.sha256===base?.image.sha256&&r.engine.name===name&&
    !r.engine.params?.experiment&&!r.engine.params?.detectOnly).at(-1);
}
export function matchByBox(x,regions,box,iou){
  if(!x||!box(x))return null;
  const a=box(x);
  let best=null;
  for(const y of regions){
    const score=iou(a,box(y));
    if(score>0&&(!best||score>best.score))best={y,score};
  }
  return best;
}
export function nextMapping(rows,at,id){
  const prior=rows[at].reference_id;
  // 对应表只能置换。没有识读的参照行仍须逐字核漏，禁止删除或复制。
  const other=id?rows.findIndex(r=>r.reference_id===id):-1;
  const change=other>=0&&rows[at].hypothesis_id!=null;
  return Object.fromEntries(rows.map((r,i)=>[i,change&&i===at?id:change&&i===other?prior??'':r.reference_id??'']));
}
export function coversReference(rows,lines){
  const ids=rows.map(r=>r.reference_id).filter(id=>id!=null),used=new Set(ids);
  return ids.length===lines.length&&used.size===ids.length&&lines.every(r=>used.has(r.id));
}
export function lineDifferences(rows,delta){
  return rows.flatMap((r,line)=>delta(r.reference,r.hypothesis).map(x=>({...x,line,key:line+'/'+x.index})));
}
export function validCrop(str,image){
  if(!str?.trim())return null;
  let b;
  try{b=JSON.parse(str);}catch{}
  if(!Array.isArray(b)||b.length!==4||!b.every(Number.isInteger)||b[0]<0||b[1]<0||
    b[2]<=0||b[3]<=0||b[0]+b[2]>image.width||b[1]+b[3]>image.height)
    throw Error('请填写原图范围内的整数 [x,y,宽,高]。');
  return b;
}
export function geometryKey(image,angle,perspective){
  return JSON.stringify([image.sha256,Number(angle||0),Number(perspective||0)]);
}
export function follows(r,image,angle,perspective){
  const t=r?.image?.transform;
  return !!t&&r.engine.name==='pp-ocrv6'&&r.engine.params?.detectOnly===true&&
    t.parent_sha256===image.sha256&&t.rotation_degrees===Number(angle||0)&&t.perspective===Number(perspective||0);
}
export function severity(draft,i,value){
  if(!Number.isInteger(i)||i<0||i>7||!Number.isInteger(value)||value<0||value>3)throw Error('检查项目或程度超出范围');
  draft.interference[i]=value>0;
  draft.severity[i]=value;
}
