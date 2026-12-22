// 候选，未经教师确认。抽样、裁定、出处和锁定的原始记录分开保存。
import {candidateEdits,applyCandidateEdits} from '../modules/ocr/candidate-edits.mjs';
import {deriveRecord} from '../modules/ocr/record.mjs';
import {mayEvaluate,REFERENCE_TIERS} from '../modules/ocr/imports.mjs';
import {cer} from '../modules/ocr/cer.mjs';
import {STAGES,fingerprint,validateThrough,fourLayers} from '../modules/ocr/through.mjs';

const need=(ok,msg)=>{if(!ok)throw Error(msg);};
export const lines=r=>(r?.regions||[]).filter(x=>typeof x.text==='string').sort((a,b)=>(a.order??0)-(b.order??0));
export const samePage=(r,im)=>!!im&&r?.image.sha256===im.sha256;
export const sheet=r=>JSON.stringify([r.image.sha256,r.engine.name,r.engine.date,lines(r).map(x=>[x.id,x.text])]);
export const matched=(r,ref)=>r&&ref?.image_sha256===r.image.sha256?ref:null;
// 补登核对人或日期不改变行对应。换图、换行号、改字后须重校。
export function sameReference(old,ref){
  return !!ref&&old?.image_sha256===ref.image_sha256&&JSON.stringify(old.lines)===JSON.stringify(ref.lines);
}
export const labels=['识读错误','规范差异','无法判定'];
// 差异按原读 → 参照重建。旧稿允许留空、跳过首项，分类不得向前挪。
export function collationMarks(before,after,marks){
  return candidateEdits(before,after).map((edit,i)=>{
    const saved=marks?.[i];
    if(!saved)return edit;
    if(labels.includes(saved.label))edit.label=saved.label;
    if(typeof saved.meaning==='boolean')edit.meaning=saved.meaning;
    return edit;
  });
}
export function proposals(r,changes,kind){
  const seen=new Set(),edits=[];
  need(Array.isArray(changes),'需要逐行的改字建议。');
  for(const x of changes){
    const b=lines(r).find(y=>y.id===x?.id);
    need(b&&!seen.has(x.id)&&typeof x.text==='string'&&typeof x.reason==='string','行号无效、重复或缺少修改依据。');
    seen.add(x.id);
    for(const e of candidateEdits(b.text,x.text))edits.push({...e,id:x.id,reason:x.reason});
  }
  return {identity:sheet(r),kind,changes:structuredClone(changes),edits};
}
export function exampleFor(r,sha){
  const x=lines(r).find(y=>y.id==='line-7'&&y.text==='文史通發史德');
  if(x&&r.image.sha256===sha&&r.default_replay==='shide-1926-default-record.json.gz')
    return proposals(r,[{id:x.id,text:'文史通義史徳',reason:'教学构造 · 一处按书名补字，另一处替换字形。两处都要核对页影。'}],'教学构造');
}
export function corrections(r,c){
  need(c?.identity===sheet(r),'请先在 D21 核对这份识读的候选。');
  const check=proposals(r,c.changes,c.kind);
  need(JSON.stringify(check.edits)===JSON.stringify(c.edits.map(({decision,date,...e})=>e)),'拟改和对齐记录不符。');
  const decisions=c.edits.map(x=>{
    need(['accept','reject'].includes(x.decision)&&Number.isFinite(Date.parse(x.date)),'请先在 D21 逐处采纳或驳回。');
    return {...x,reason:x.reason||'逐处核对'};
  });
  const regions=r.regions.map(x=>{
    const change=c.changes.find(y=>y.id===x.id);
    if(!change)return x;
    const choice=Object.fromEntries(decisions.filter(y=>y.id===x.id).map(y=>[y.index,y.decision]));
    const text=applyCandidateEdits(x.text,change.text,choice);
    if(text===x.text.normalize('NFC'))return x;
    const revised={...x,text,chars:[],rec_score:null,rec_score_source:'人工修订，原分数仅见原始识读'};
    delete revised.recognition_trace;
    return revised;
  });
  return {record:deriveRecord(r,{regions},c.kind+' · 按逐处裁定另存'),decisions,proposal:c};
}
export function sampleFor(r,ref,pairs,conventions){
  need(matched(r,ref)&&mayEvaluate(ref),'请在 D22 补齐同页参照的来源与核对信息。');
  need(pairs.length,'请在 D22 明确所抽的对应行。');
  const seen=new Set(),used=new Set();
  const sample=pairs.map(p=>{
    const a=lines(r).find(x=>x.id===p.id),b=ref.lines.find(x=>x.id===p.ref);
    need(a&&b&&!seen.has(a.id)&&!used.has(b.id),'抽样行缺失或重复。');
    seen.add(a.id);used.add(b.id);
    return {...p,hypothesis:a.text,reference:b.text};
  });
  const stats=sample.reduce((s,x)=>{
    const a=cer(x.reference,x.hypothesis);
    for(const k of Object.keys(s))s[k]+=a[k];
    return s;
  },{S:0,D:0,I:0,N:0});
  need(stats.N>0,'所选参照没有文字，不能作分母。');
  return {conventions,sample,source_tier:ref.source.tier,source:ref.source,
    source_definition:REFERENCE_TIERS.find(t=>t.id===ref.source.tier),
    cer:{...stats,cer:(stats.S+stats.D+stats.I)/stats.N},image_sha256:ref.image_sha256};
}
export async function pack(s){
  await validateBook(s);
  return {...s,stages_sha256:await fingerprint(s.stages)};
}
export async function validateBook(s){
  await validateThrough(s);
  const v=s.stages.map(x=>x.value);
  const marks=s.draft.marks;
  if(marks){
    const ref=JSON.parse(marks.reference);
    need(Array.isArray(marks.pairs)&&marks.pairs.every(x=>typeof x?.id==='string'&&typeof x.ref==='string'&&Array.isArray(x.marks))&&
      ref?.source&&Array.isArray(ref.lines)&&ref.lines.every(x=>typeof x.id==='string'&&typeof x.text==='string'),'抽样草稿格式错误。');
  }
  for(const c of Object.values(s.draft.proposals||{})){
    need(typeof c?.identity==='string'&&Array.isArray(c.changes)&&Array.isArray(c.edits),'候选草稿格式错误。');
    if(v[2]&&c.identity===sheet(v[2].record)){
      const expected=proposals(v[2].record,c.changes,c.kind);
      need(JSON.stringify(expected.edits)===JSON.stringify(c.edits.map(({decision,date,...e})=>e)),'候选与原始记录不符。');
    }
  }
  if(v[0])need(v[0].dataUrl,'缺少原图，旧记录保留。');
  if(v[1])need(v[1].order.length>0,'没有可核对的读序。');
  if(v[2])need(await fingerprint(v[1].record)===v[2].lock,'读序和锁定识读并非同一份记录。');
  if(v[4]?.image_sha256){
    const x=v[4],ref={image_sha256:x.image_sha256,source:x.source,lines:x.sample.map(t=>({id:t.ref,text:t.reference}))};
    const check=sampleFor(v[2].record,ref,x.sample,x.conventions);
    for(const k of ['sample','cer','source_tier'])need(JSON.stringify(check[k])===JSON.stringify(x[k]),'抽样或计数不符。');
  }
  if(v[5]?.proposal){
    const y=corrections(v[2].record,v[5].proposal);
    for(const k of ['decisions','regions']){
      const a=k==='regions'?y.record:y,b=k==='regions'?v[5].record:v[5];
      need(await fingerprint(a[k])===await fingerprint(b[k]),'裁定和修订结果不符。');
    }
  }
  return s;
}
// 仅在核对内容后复用同一个对象供 IndexedDB 结构化克隆。原始 JSON 仍独立可读。
export function shareRecords(s){
  const v=s.stages.map(x=>x.value);
  if(v[2]&&v[4]?.image_sha256)v[1].record=v[2].record;
  if(v[5])v[5].record.raw=v[2].record.raw;
  if(v[6])v[6].layers=fourLayers(s);
  return s;
}
export async function unpack(text){
  const s=JSON.parse(text);
  if(s.stages_sha256!==undefined)need(await fingerprint(s.stages)===s.stages_sha256,'阶段内容已改变，旧记录保留。');
  delete s.stages_sha256;
  return validateBook(s);
}
export function checkedGlossary(d,exists){
  need(Array.isArray(d?.categories)&&d.categories.length,'缺少分组。');
  for(const c of d.categories){
    need(typeof c.label==='string'&&Array.isArray(c.terms)&&c.terms.length,'分组无效。');
    for(const t of c.terms){
      need(typeof t.term==='string'&&t.term.trim()&&typeof t.en==='string'&&t.fields&&typeof t.fields==='object'&&
        Array.isArray(t.paragraphs)&&[...Object.values(t.fields),...t.paragraphs].every(x=>typeof x==='string'),'词条无效。');
      need(!t.first_slide||/^D\d\d$/.test(t.first_slide)&&exists(t.first_slide),'首见页不存在。');
    }
  }
  need((d.previous===undefined||Array.isArray(d.previous)&&d.previous.every(x=>typeof x==='string'))&&(!d.intro||typeof d.intro==='string'),'附录无效。');
  return d;
}
export function lookup(d,q='',group=''){
  const query=q.trim().toLowerCase();
  return d.categories.flatMap((c,i)=>group!==''&&i!==+group?[]:
    c.terms.filter(x=>[x.term,x.en,...Object.values(x.fields),...x.paragraphs].join(' ').toLowerCase().includes(query)));
}

// 阅读稿按已保存阶段输出。图像与逐像素数据只随可恢复的 JSON 保存。
export function readingCopy(s,categories=[]){
  const out=['# 第六周四层记录','候选，未经教师确认','本稿供阅读。请另存 JSON，以便恢复页影、识读框、完整输出和草稿。'];
  // 缩进引用录文，避免把导入内容解释成 Markdown 标记。
  const write=(...parts)=>out.push(parts.join('　').split(/\r\n?|\n/).map(x=>'    '+x).join('\n'));
  const v=s.stages.map(x=>x.value);
  for(const {index:i,date,value:a} of s.stages){
    out.push('## '+(i+1)+' '+STAGES[i]);write(date);
    if(i===0){
      const {image:b}=a;
      write(b.source.identity,b.name,b.width+' × '+b.height);
      for(const [key,value] of Object.entries(b.source.page_systems||{}))write(key,value);
      write('SHA-256',b.sha256);
    }
    if(i===1)write('读序',a.order.join(' → '));
    if(i===2||i===5){
      const r=a.record,rr=new Map(lines(r).map(x=>[x.id,x.text]));
      write(r.engine.name,r.engine.date,'原读指纹',a.lock||a.original_lock);
      if(i===5){
        write('拟改来源',a.proposal?.kind||'未标明');
        for(const c of a.decisions)write(c.id,c.reference||'∅','→',c.hypothesis||'∅',c.decision==='accept'?'采纳':'驳回',c.reason,c.date);
      }
      for(const id of v[1].order)write(id,rr.get(id));
    }
    if(i===3)a.items.forEach((on,j)=>write(categories[j]?.name||'第 '+(j+1)+' 项',on?'勾选':'未选',a.severity?.[j]??''));
    if(i===4){
      const b=a.source||{},c=a.cer;
      write(a.source_definition?.label||a.source_tier,b.citation,b.reviewer,b.reviewed_at,b.conventions);
      a.conventions.forEach(x=>write(x));
      for(const x of a.sample){
        write(x.id,'原读',x.hypothesis);write(x.ref,'参照',x.reference);
        for(const m of collationMarks(x.hypothesis,x.reference,x.marks))write(m.reference||'∅','→',m.hypothesis||'∅',m.label||'未分类',m.meaning?'影响文义':'');
        if(x.note)write('校记',x.note,x.who,x.date);
      }
      write('本次抽样','CER = ('+[c.S,c.D,c.I].join(' + ')+') / '+c.N+' = '+(100*c.cer).toFixed(2)+'%');
    }
    if(i===6)write(a.layers.map(x=>x.name).join('、'),'见以上各步。',a.image_name);
  }
  return out.join('\n\n')+'\n';
}
