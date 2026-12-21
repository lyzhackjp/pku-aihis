// 候选，未经教师确认。第四讲 §6.3 至结语。
export const commitments=[
  ['不可变','回读已经提交的一版，按修订号找到当时的文字。'],
  ['追加式','校正后另存一版。即使改回原字，也要留下这次修改。'],
  ['可指认','文档与页序指向页影，修订和文本块指向当时所引的文字。'],
  ['如实记录','识别失败就保留失败状态，不能把旧文字算作这次的成果。']
];
export const duties=[
  ['同步','两台设备今天都能读到更新。','误删也可能传到另一台。','另留修改前的副本。'],
  ['导出','把题录交给另一套工具。','收到书目，未必收到原件。','另核字段、附件和页序。'],
  ['备份','保存一次可独立取用的状态。','原生 ZIP 有 SQLite 和已绑定的 PDF。','要带上独立草稿、卡片和词表，请另存课程完整备份。'],
  ['恢复','在空库读回，再试一次旧引用。','文件能打开，引用仍可能断。','核对记录数、文件和地址所指原段。']
];
export const checks=[
  ['材料边界','这次实际用了哪些页？','记录版本与页序，说明排除了什么。','D19','检查输入'],
  ['原文依据','引文能支持多大的判断？','从原段核对限定词，写明尚缺的证据。','D13','核对地址'],
  ['个人理解','能区分原话和自己的推断吗？','先独立重述，再与摘录和候选对读。','D20','辨认成分'],
  ['关系理由','两条笔记为什么连在一起？','写明在哪一点上互相补充或抵触。','D22','核读两端'],
  ['更新影响','所引文字改过后，判断还成立吗？','回到所依版本，复核后记录维持、收窄或撤回的理由。','D26','查修订'],
  ['迁移恢复','换到一份空库，还能接着读吗？','试回一处引文，另核独立草稿是否一并带走。','D27','试恢复']
];
export function validRange(a:number,b:number,total:number){
  return Number.isInteger(a)&&Number.isInteger(b)&&a>=1&&b>=a&&b<=total;
}
export function blockUri(doc:string,page:number,revision:string,id:string){
  return 'patchouli://texts/'+doc+'/page-'+page+'.md?rev='+revision+'&box='+id;
}
export function maintain(index:number,gap:string,action:string){
  if(!gap.trim()||!action.trim())return '';
  return '## '+checks[index][0]+'\n尚缺项　'+gap.trim()+'\n下一步　'+action.trim();
}
export function splitCode(text:string){
  const out:string[]=[];
  let row='',width=0,lines=0;
  const flush=()=>{out.push(row);row='';width=lines=0;};
  for(const line of text.split(/(?<=\n)/)){
    const size=(c:string)=>c==='\t'?4:c.charCodeAt(0)<128?1:2;
    if(row&&(width+Array.from(line).reduce((n,c)=>n+size(c),0)>108||lines===3))flush();
    for(const c of line){
      if(width+size(c)>108)flush();
      row+=c;width+=size(c);
    }
    lines++;
  }
  if(row||!out.length)out.push(row);
  return out;
}

// A drawn edge can represent two inverse statements. Read each in its RDF direction.
const predicateNames:Record<string,string>={
 'skos:inScheme':'所属体系','skos:topConceptOf':'是该体系的顶层概念','skos:hasTopConcept':'顶层概念',
 'skos:broader':'上位概念','skos:narrower':'下位概念','skos:related':'关联概念',
 'skos:altLabel':'异称','skos:prefLabel':'首选名','skos:hiddenLabel':'隐藏标签'
};
export function relations(model:any,filters:Record<string,boolean>,language:string){
 const nodes=new Map<string,any>(model.nodes.map(n=>[n.id,n]));
 const statements=[];
 for(const edge of model.links){
   const {source,target,category}=edge;
   if(filters[category]===false)continue;
   if(category==='lexical'&&language!=='all'&&nodes.get(target).language!==language)continue;
   for(const p of edge.predicates){
     const reverse=p==='skos:broader'||p==='skos:topConceptOf';
     statements.push({from:nodes.get(reverse?target:source),to:nodes.get(reverse?source:target),
       predicate:p,meaning:predicateNames[p]||p,category});
   }
 }
 return statements;
}
export function nextRelation(rows:any[],id:string,previous:number){
 for(let k=1;k<=rows.length;k++){
   const i=(previous+k)%rows.length;
   if(rows[i].from.id===id||rows[i].to.id===id)return i;
 }
 return -1;
}
