// 候选，未经教师确认。第四讲 §4–6。教学对照与书库分开。
export const notebookSteps={
  D20:['辨成分','写笔记','选页','先读','核验'],
  D22:['三层链接','辨关系','写理由'],
  D23:['找入口','比出处','列矩阵','选页','核验'],
  D26:['看原件','提取识别','校对','查历史','核验'],
  D27:['分职责','找原段','试恢复'],
  D28:['查缺口','定行动','维护稿'],
  D24:['定单位','查缺项','比版本','写计划']
};
export const ledger=(lesson:string)=>['D18','D19','D20','D23','D26'].includes(lesson);
export const voices=[
  ['原话','按原有措辞节录，标明出处。','核对数字、名词和上下文。'],
  ['释义','作者用了问卷与访谈两种材料。','教学转述。仍要注明出处。'],
  ['推断','要判断学习效果，还应找直接测量的依据。','读者提出的要求，不能署给作者。'],
  ['机器候选','示例未调用模型。','有实际返回时，另记任务、范围与核验决定。']
];
export const relations=[
  ['对比','两张卡各自追问技术采用的哪一项条件？','前者看地方经验，后者看饲料、水和庇护。'],
  ['补充','第二张在什么地方补充了第一张？','本地杂交可作进一步追查的线索，须核对具体实践。'],
  ['反驳','两者对同一对象作出互斥判断了吗？','尚未见到。指出环境限制，仍可承认地方经验在起作用。']
];
export function tally(uris:string[]){
  const known=uris.filter(Boolean);
  return {notes:uris.length,locations:new Set(known).size,missing:uris.length-known.length};
}
export function incoming(records:{from:string,to:string,mention:string}[],id:string){
  return {linked:records.filter(r=>r.to===id).map(r=>r.from),mentioned:records.filter(r=>r.to!==id&&r.mention===id).map(r=>r.from)};
}
export const editions=[
  ['地方 史料选编','编写组甲','初版','馆藏 01'],
  ['地方史料选编','编写组甲','初版','馆藏 02'],
  ['地方史料选编','编写组甲','增订版','馆藏 03']
];
export function sameVolume(a:string[],b:string[]){
  const title=a[0].replace(/\s+/gu,'')===b[0].replace(/\s+/gu,'');
  return {title,edition:title&&!!a[1]&&a[1]===b[1]&&!!a[2]&&a[2]===b[2],copy:!!a[3]&&a[3]===b[3]};
}
export function plan(pair:number,decision:string,reason:string){
  if(!reason.trim())throw Error('先说明依据或还缺哪一项证据。');
  const describe=(r:string[])=>r.join(' · ');
  return ['## 版本核对练习（教学构造）','A　'+describe(editions[0]),'B　'+describe(editions[pair]),
    '比较单位　出版版本。题名只试去空格，原值保留。','决定　'+decision,'依据　'+reason.trim()].join('\n');
}
export function conditions(item:any,attachments:number){
  let authors=[];
  try{authors=JSON.parse(item.creators_json||'[]');}catch{}
  const names=Array.isArray(authors)?authors.filter(a=>a&&(a.literal||a.family||a.given)):[];
  return [names.length+' 人',attachments+' 份',item.edition||item.version||'未填'];
}
// Keep local links together in the rendered preview. The download always uses the original.
function draftLinks(text:string){
  return [...new Set(text.match(/patchouli:\/\/texts\/[a-zA-Z0-9_.?&=%/\-]+/g)||[])];
}
export function previewText(text:string,links=draftLinks(text)){
  return text.replace(/patchouli:\/\/texts\/[a-zA-Z0-9_.?&=%/\-]+/g,u=>'出处 '+(links.indexOf(u)+1))
    .replace(/\[([^\]]+)\]\((出处 \d+)\)/g,'$1〔$2〕')
    .replace(/^\|[ |:-]+\|[ \t]*$/gm,'');
}

// Fold references before splitting a card. The link selector keeps the full addresses.
export function cardText(body:string){
  return body.replace(/\[([^\]]+)\]\((patchouli:\/\/(?:notes|texts)\/[^\s)]+)\)/g,
    (_,label)=>'《'+label+'》');
}

// Use the original line for address resolution. A label typed in prose is not a citation.
// Split only the on-screen copy. In particular, never page through raw VFS characters.
export function previewRows(text:string,links:string[],cut:(s:string,limit:number,lines:number)=>string[]){
  const panels:{body:string,source:number,offset:number}[]=[];
  let offset=0;
  for(const raw of text.split('\n')){
    const line=raw.trim(), start=offset;
    offset+=raw.length+1;
    if(!line||/^\|[ |:-]*\|$/.test(line))continue;
    const refs=draftLinks(line);
    const source=refs.length===1?links.indexOf(refs[0]):-1;
    const formatted=previewText(line,links);
    const table=formatted.startsWith('|')&&formatted.endsWith('|');
    const content=table?formatted.slice(1,-1).trim():formatted;
    const chunks=cut(content,(table||refs.length>1)?92:74,3);
    for(const chunk of chunks){
      if(!chunk.trim()||table&&/^[ |]+$/.test(chunk))continue;
      panels.push({body:chunk,source,offset:start});
    }
  }
  return panels.length?panels:[{body:'空白段',source:-1,offset:0}];
}
export function previewSource(source:number,manual:number,count:number){
  if(manual>=0&&manual<count)return manual;
  return source>=0&&source<count?source:-1;
}
