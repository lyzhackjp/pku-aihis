// 候选，未经教师确认。第六周 5.3 至附录。
import {state,put} from './storage.js';
import * as S from './services.js';
import {ingest,provenance,proofOp,proofHydrate} from './collation.js';
import {profiles} from './round2-pages.js';
import {chunks,windowed,cutPart} from './opening-core.mjs';
import {regionBBox} from '../modules/ocr/record.mjs';
import {parseReading,REFERENCE_TIERS,mayEvaluate} from '../modules/ocr/imports.mjs';
import {candidateEdits} from '../modules/ocr/candidate-edits.mjs';
import {STAGES,commitStage,emptyThrough,fourLayers} from '../modules/ocr/through.mjs';
import {collationMarks,readingCopy,sameReference,shareRecords,lines,matched,samePage,sheet,exampleFor,proposals,corrections,labels,sampleFor,pack,unpack,checkedGlossary,lookup} from './closing-core.mjs';
const {esc:E,DATA,pageById,download,store,parseConceptMd}=window.Deck;
const pub=DATA.sources.find(s=>s.id==='shide_public');
const save=()=>put('classroom',state);
const stages=()=>state.through.stages, draft=()=>state.through.draft;
const im=()=>state.material?.image;
const recs=()=>S.currentRecords().filter(r=>!r.engine.params?.experiment);
const val=i=>stages()[i]?.value;
const first=r=>exampleFor(r,pub.sha256)?'line-7':lines(r)[0]?.id;
const head=s=>'<h3>'+E(s)+'</h3>';
const off=x=>x?'disabled':'';
const file=(k,text,ext='.json')=>'<label class="rt-file">'+text+' <input type="file" accept="'+ext+'" data-op="'+k+'"></label>';
const write=(k,label,value='',multi=false)=>{
  const attr=' data-cl="'+k+'" maxlength="'+(multi?6000:110)+'" placeholder="'+label+'" aria-label="'+label+'"';
  return multi?'<textarea rows="2"'+attr+'>'+E(value)+'</textarea>':'<input type="text"'+attr+' value="'+E(value)+'">';
};
const short=(x,n=17)=>Array.from(x||'').slice(0,n).join('');
const date=()=>new Date().toISOString();
const json=(name,x)=>download('week06-'+name+'.json',JSON.stringify(x),'application/json');
const change=x=>'<div class="cl-change"><strong>'+E(x.reference||'∅')+'</strong> → <strong>'+E(x.hypothesis||'∅')+'</strong></div>';
const tab=(k,a,t)=>row(list(a.map(x=>[x,x]),k,t));
let row,btn,sel,list,spread,pageImage,note,showCrop,ranges,mode,readParts,terms,pick;
export function endTools(ui){({row,btn,sel,list,spread,pageImage,note,showCrop,ranges,mode,readParts,terms,pick}=ui);}
export const endWords={D21:['OCR 后处理','过度纠正'],D22:['参照转录','录文规范'],D23:['阅读顺序','字符集'],D24:['参照转录','字符错误率'],D25:[]};
export const isEnd=l=>!!endWords[l.p.id];
export function endRecord(l,selected){
  if(l.p.id==='D23'||l.p.id==='D25')return null;
  const lock=val(2)?.record,shared=state.imports?.reading?.record;
  if(l.p.id==='D24'&&(stages().length>=3||+l.v.step===2)&&samePage(val(1)?.record,im()))return val(1).record;
  if(l.p.id==='D21'&&samePage(lock,im()))return lock;
  if(l.p.id==='D22'&&samePage(lock,im())&&!l.v.useChosen&&!samePage(shared,im()))return lock;
  if(samePage(shared,im())&&!l.v.useChosen)return shared;
  return selected;
}
function lineAt(v,r){
  const ls=lines(r);
  return ls.find(x=>x.id===(v.lineId??first(r)))||ls[0];
}
function chooseLine(v,r,x){
  return sel('lineId',lines(r).map((y,i)=>[y.id,(i+1)+' · '+short(y.text,19)]),x?.id,'选取识读行');
}
function plate(l,r,x,idx){
  const v=l.v,box=x&&regionBBox(x);
  if(!box||v.whole)return pageImage(l,r,x,lines(r));
  const a=cutPart(box,Array.from(x.text).length,idx==null?v.slice:Math.floor(idx/6));
  const crop=showCrop(state.material.dataUrl,im(),a.crop);
  return '<div class="cl-cut">'+crop+'</div>'+row(btn('whole','','看整页')+
    (idx==null&&a.count>1?ranges('slice',a.i,a.count,'段'):'')+note('原框 '+short(x.id)+' · '+(a.count>1?'按字数估切':'原大小比例')));
}
function source(r){
  return note((r===val(2)?.record?'已锁定':r===state.imports?.reading?.record?'共享识读':mode(r))+' · '+r.engine.name+' · '+r.engine.date.slice(0,10));
}
const refFor=r=>matched(r,state.imports?.reference);
const currentC=(r,kind)=>{
  if(!r)return;
  const a=draft().proposals?.[kind];
  if(a?.identity===sheet(r))return a;
  const c=draft().candidates?.[kind];
  if(c?.original&&sheet(c.original)===sheet(r))return proposals(r,c.changes,kind==='text'?'纯文字答复':'带图答复');
};
const kinds=[['text','纯文字'],['image','带图']];
function comparison(l,r){
  const v=l.v,t=v.postTab||'裁定',kind=v.kind||'text';
  const nav=tab('postTab',['裁定','拟改','模型','研究'],t);
  const bar=row(list(kinds,'kind',kind)+(v.whole?btn('whole','','看裁切'):''));
  if(t==='研究'){
    const idx=+v.paper||0,p=l.p.ui.evidence[idx];
    return spread(head('只给识读文本，效果如何？')+'<blockquote>'+E(p.quote)+'</blockquote>'+note(p.source),
      nav+row(list([[0,'HIPE'],[1,'Boros'],[2,'Levchenko']],'paper',idx))+head(idx?'结论适用于哪些样本？':'2.26% → 0.50%')+note(p.text)+
      (idx?'':note('字符匹配错误率 · 不修改与第一名比较。不能据此推断《史德》上的效果。'))+
      (p.url?'<a target="_blank" rel="noopener" href="'+E(p.url)+'">核读论文 ↗</a>':'<a target="_blank" rel="noopener" href="https://aclanthology.org/2024.latechclfl-1.14/">核读论文 ↗</a>'));
  }
  const x=lineAt(v,r);
  if(!x)return spread(pageImage(l,r,null,[]),nav+head('还没有文字行')+note('请先在“材料与记录”载入同图识读。')+btn('resources','','载入识读'));
  const c=currentC(r,kind);
  if(t==='模型'){
    const ps=profiles();
    return spread(head('这次允许发送什么？')+source(r)+note('发出所有文字行和三条规范。带图还会发出整张页影。仅在材料许可且核实服务后操作。')+
      row(btn('clDeep','','接入 DeepSeek V4.1 Flash')+'<button data-act="model">模型设置</button>'),
      nav+bar+(ps.length?sel('apiProfile',ps.map(p=>[p.id,p.model||p.preset]),v.apiProfile||ps[0].id,'后处理模型'):'')+
      write('postPrompt','提示词',v.postPrompt??l.p.ui_round2.prompt,true)+
      '<label><input type="checkbox" data-permit> 同意本次发送'+(kind==='image'?'文字和整图':'文字')+'</label>'+
      row(btn('clSend','','发出本次请求')+btn('clRuns','','导出调用记录'))+note('未连接时，请改用拟改练习。调用记录含请求内容，仅供本机核对。'));
  }
  if(t==='拟改')return spread(plate(l,r,x)+readParts(v,'linePart',chunks(x.text,40)),
    nav+bar+chooseLine(v,r,x)+write('newText','输入改后整行',v.newText??x.text,true)+write('reason','改动依据',v.reason)+
    row(btn('clPropose','','加入本行建议')+btn('clDemo','','用书名例'))+file('clCandidate','整份候选 · 依原行序替换本路建议','.txt,.json'));
  if(!c)return spread(plate(l,r,x)+readParts(v,'linePart',chunks(x.text,42)),
    nav+bar+source(r)+head('哪一个字有改动依据？')+note('同一份原识读，分别查看纯文字与带图的建议。还没有本路候选。')+
    row((exampleFor(r,pub.sha256)?btn('clDemo','','试改两字'):'')+btn('postTab','拟改','自己拟改')));
  const {at,pages,items:[e]}=windowed(c.edits,v.editPage,1);v.editPage=at;
  if(!e)return spread(head('没有改字')+source(r),nav+bar+note(c.kind+' · 本次没有提出文字改动。'));
  const a=lines(r).find(y=>y.id===e.id),alt=currentC(r,kind==='image'?'text':'image');
  const beside=alt?.changes.find(y=>y.id===e.id)?.text;
  const around=s=>Array.from(s).slice(Math.max(0,e.i-6),e.i+8).join('');
  const detail=['原读　'+around(a.text),'本路　'+around(c.changes.find(y=>y.id===e.id).text),'另路　'+(alt?around(beside??a.text):'未提供')];
  return spread(plate(l,r,a,e.i)+'<div class="cl-strips">'+detail.map(s=>'<div>'+E(s)+'</div>').join('')+'</div>',
    nav+bar+source(r)+note(c.kind+' · 本处前后节录 · ∅ 表示空位')+change(e)+readParts(v,'reasonPart',chunks(e.reason||'未说明依据',42))+
    row(list([['accept','采纳'],['reject','驳回']],'clJudge',e.decision)+btn('clSaveEdits','','存修订稿'))+
    ranges('editPage',at,pages,'一处')+note('已判 '+c.edits.filter(y=>y.decision).length+' / '+pages+' 处 · 改字后不沿用原分数'));
}
function entries(r){
  const ref=refFor(r),book=draft().marks;
  return ref&&book?.identity===sheet(r)&&sameReference(JSON.parse(book.reference),ref)?book.pairs:[];
}
function chosen(v,r,x){
  const ref=refFor(r),old=entries(r).find(p=>p.id===x.id);
  const b=ref?.lines.find(y=>y.id===(v.refId??old?.ref))||ref?.lines[0];
  return {b,old:b&&old?.ref===b.id?old:null,diffs:b?candidateEdits(x.text,b.text):[]};
}
const sample=r=>sampleFor(r,refFor(r),entries(r),draft().conventions);
function score(r){
  try{const a=sample(r).cer;return '按行合计 · '+(a.S+a.D+a.I)+' / '+a.N+' = '+(100*a.cer).toFixed(2)+'%';}
  catch(e){return e.message;}
}
const pageLabels=r=>[r.image.source.identity,...Object.entries(r.image.source.page_systems||{}).map(([k,v])=>k+' · '+v),'图像 · '+r.image.name,'SHA-256 · '+r.image.sha256];
function practice(l,r){
  const v=l.v,t=v.proofTab||'对校',nav=tab('proofTab',t==='录入'?['对校','录入','四层']:['对校','录入','出处核对','四层'],t);
  if(t==='录入'){
    if(!recs()[v.sessionIdx])v.sessionIdx=Math.max(0,recs().length-1);
    return ingest(l,r,nav);
  }
  if(t==='出处核对')return provenance(l,r,nav);
  const x=lineAt(v,r),ref=refFor(r);
  if(!x)return spread(head('缺少识读文字'),nav+btn('proofTab','录入','录入识读'));
  const {b,old,diffs}=chosen(v,r,x);
  const {at,pages,items:[e]}=windowed(diffs,v.diffPage,1);v.diffPage=at;
  const mark=old?.marks?.[at];
  if(t==='四层'){
    const i=+v.layer||0,a=entries(r);
    const parts=[['原图',r.image.source.identity,r.image.sha256],['原始识读',r.engine.name+' · '+r.engine.date,r.engine.version,x.text],
      ['修订',...a.map(p=>p.id+' · '+p.note+' · '+p.who+' · '+p.date.slice(0,10)),a.length?'参照和分类另存，原读不变。':'尚未记录。'],['页码',...pageLabels(r)]][i];
    return spread(plate(l,r,x)+source(r),nav+tab('layerLabel',['原图','原始识读','修订','页码'],parts[0])+
      readParts(v,'layerPart',parts.slice(1).flatMap(a=>chunks(a,52)),parts[0])+note(score(r))+
      row(btn('clLayers','','导出四层记录')+(v.whole?btn('whole','','看裁切'):'')));
  }
  if(!ref)return spread(plate(l,r,x)+readParts(v,'linePart',chunks(x.text,46)),nav+source(r)+chooseLine(v,r,x)+
    head('先据原图录一行')+note('两人分读原图和识读。先定字形、标点与缺字写法，再把参照逐行录入。')+
    row(btn('clRef','','录入参照')+btn('clTier','','查看六类来源')+(v.whole?btn('whole','','看裁切'):'')));
  const where=sel('refId',ref.lines.map((y,j)=>[y.id,(j+1)+' · '+short(y.text)]),b?.id,'对应参照行');
  const details=e?change(e)+row(list(labels.map(a=>[a,a]),'clMark',mark?.label)+btn('clMeaning','','影响文义',mark?.meaning))+
    (pages>1?ranges('diffPage',at,pages,'一处'):''):note('两行按 NFC 规范化后相同。');
  return spread(plate(l,r,x,e?.i)+chooseLine(v,r,x)+where+
    readParts(v,'pairPart',chunks('原读　'+x.text+'\n参照　'+(b?.text||'∅'),54)),
    nav+row((v.whole?btn('whole','','看裁切'):'')+btn('clTier','','来源说明')+btn('clPair','',old?'移出抽样':'确认对应行'))+
    (old?details+write('review','校记 · 据什么判定',v.review??old.note)+row(write('who','修订人',v.who??old.who)+btn('clNote','','保存校记')):
    note('确认同页、同一行后，再逐处分类。一行只配一条参照。'))+note('已抽 '+entries(r).length+' 行 · '+score(r)));
}
function tiers(l){
  const v=l.v,a=REFERENCE_TIERS,t=a.find(y=>y.id===v.tier)||a[0];
  return spread(head(t.label)+note(t.definition)+note('例 · '+t.example),
    head('能否作为评测参照？')+sel('tier',a.map(y=>[y.id,y.label]),t.id,'查看来源层级')+note(t.consequence)+btn('clTier','','回对校'));
}
function finish(l){
  const v=l.v,i=+v.test||0;
  const cases=[
    ['看得见','裁掉书口','少了左侧的书名和页码，哪一版的哪一页还找得到吗？','把正文、书口与页码分区，保存坐标。','D03'],
    ['读得准','只留改稿','「發」原来就印在纸上，还是识读时才出现？','保存原始输出，抽样核字，逐处写下修改依据。','D21'],
    ['排得对','打乱行序','横着扫描这几列，能读出「才學識三者」吗？','说明从哪一栏开始，先读正文还是夹注。','D17'],
    ['留得住','只报第 161 页','翻到印刷页 161，为什么找不到这段话？','本版印 141，PDF 序 161。抽取刘氏等人名时也要保留这个位置。','D22']
  ];
  const [name,act,q,a,id]=cases[i];
  return spread('<div class="cl-leaf '+(v.reveal?'omit'+i:'')+'"><img alt="《史德》公开页影" src="assets/materials/'+pub.file+'"></div>'+
      note('章學誠《文史通義》 · 商務印書館 1926 年本 · '+(v.reveal?'模拟缺项':'完整页影')),
    '<div class="folio-eyebrow">一行电子文本，凭什么可以引用？</div>'+head(name)+row(list(cases.map((x,j)=>[j,x[0]]),'test',i))+
    row(btn('clReveal','',v.reveal?'还原材料':act,v.reveal))+
    '<p class="folio-text">'+E(v.reveal?q:a)+'</p>'+row('<a href="#'+id+'">回 '+id+' 核查</a><a href="#D24">看贯穿记录</a>')+note('下一讲 · 从识读文本抽取人名、地名、时间与事件。'));
}
const links=['D01','D03','D11','D15','D19','D21','D22'];
function order(v,r){
  const ids=lines(r).map(x=>x.id),a=v.sequence;
  return a?.length===ids.length&&a.every(x=>ids.includes(x))&&new Set(a).size===ids.length?a:ids;
}
function through(l,r){
  const v=l.v,n=stages().length,i=+(v.step??Math.min(n,6)),a=val(i),diff=n&&val(0).image.sha256!==im()?.sha256;
  const top=row(sel('step',STAGES.map((x,j)=>[j,(j+1)+' · '+x+(j<n?' ✓':'')]),i,'贯穿阶段')+'<a href="#'+links[i]+'">去 '+links[i]+'</a>');
  const headBar=row(btn('clArchive','',v.archive?'回到步骤':'保存与恢复')+note('已存 '+n+' / 7 步'));
  if(v.archive)return spread(head('贯穿记录 · 仅存本机')+note('JSON 可恢复七个阶段。含页影、原始输出与已存草稿。Markdown 供阅读。')+
    row(btn('clExport','','导出 JSON')+btn('clMD','','导出 Markdown')),
    headBar+file('clRestore','核验并恢复 JSON')+note('成功读回将替换当前贯穿、原页与相应的抽样。其他识读记录保留。')+
    row(btn('clNew','',v.confirmNew?'确认新建':'新建空白记录')+(v.confirmNew?btn('clKeep','','保留当前') :'')));
  let left=im()?pageImage(l,r,null,[]):head('等待载入原图'),right='';
  if(diff)return spread(head('所选材料与贯穿原页不同')+note(val(0).image.source.identity),top+headBar+btn('clReturn','','回到已存原页'));
  if(i>n)return spread(left,top+headBar+head('请先完成第 '+(n+1)+' 步')+btn('step',n,'回未完成处'));
  if(i===0)right=readParts(v,'pagePart',pageLabels({image:im()}).flatMap(x=>chunks(x,64)),'哪一版，哪一页？')+note('锁定后改用另一份原图，请先导出再新建。');
  if(i===1){
    const ids=n>=3?val(1).order:order(v,r),j=Math.min(v.orderAt||0,ids.length-1),x=lines(r).find(y=>y.id===ids[j]);
    if(x){
      left=pageImage(l,r,x,lines(r));
      right=source(r)+head('第 '+(j+1)+' 行 · '+short(x.id))+readParts(v,'orderPart',chunks(x.text,45))+
        ranges('orderAt',j,ids.length,'一行')+(n<3?row(btn('clMove',-1,'向前移',false,off(!j))+btn('clMove',1,'向后移',false,off(j===ids.length-1))):note('沿用已锁定的顺序。'));
    }else right=note('没有文字行，在材料与记录中载入同图识读。');
  }
  if(i===2)right=source(val(1).record)+head(lines(r).length+' 行文字')+note(a?'已锁定 · '+a.lock:'锁定第二步所用的完整识读，另存修订。')+note('后续调整读序或更换原读，须另建记录。');
  if(i===3){
    const cats=pageById('D15').ui_round2.categories,j=+v.category||0;
    right=sel('category',cats.map((c,z)=>[z,c.name]),j,'八类干扰')+note(cats[j].definition)+
      row(list([[0,'无'],[1,'轻'],[2,'中'],[3,'重']],'rtSeverity',draft().severity[j]))+note('沿用 D15 自查 · 八项评分 '+draft().severity.join(' / '));
  }
  if(i===4){
    const j=+v.rule||0;
    right=row(list([0,1,2].map(k=>[k,'规范 '+(k+1)]),'rule',j))+readParts(v,'rulePart',chunks(draft().conventions[j],48))+
      note('本次抽样 '+entries(r).length+' 行 · '+score(r))+'<a href="#D22">到 D22 配对原读和参照</a>';
  }
  if(i===5){
    const c=currentC(r,v.kind||'text');
    right=row(list(kinds,'kind',v.kind||'text'))+head(c?c.kind:'待 D21 提交建议')+
      note(c?'共 '+c.edits.length+' 处，已裁定 '+c.edits.filter(x=>x.decision).length+' 处。':'在锁定的原始识读上核对每一处。')+
      (a?note('已存的修订 · '+a.decisions.length+' 处，原始输出保留。'):'');
  }
  if(i===6)right=tab('reviewLayer',['原图','原始识读','修订','页码'],v.reviewLayer||'原图')+
    readParts(v,'inspectPart',inspect(v.reviewLayer||'原图'))+(a?btn('clExport','','导出 JSON'):'');
  const locked=i===0&&n||i===1&&n>=3||i===2&&a;
  if(a&&i===6)return spread(left,top+headBar+right);
  const button=locked?btn('step',i+1,'下一步'):
    btn('clCommit',i,a&&i<n-1?'重存并撤回后续步骤':i===2?'锁定原始识读':'保存这一步');
  return spread(left,top+headBar+right+row(button+(a&&i<6&&!locked?btn('step',i+1,'下一步'):'')));
}
function inspect(tab){
  const r=val(2).record,y=val(5);
  const parts={'原图':[r.image.source.identity,r.image.sha256],'原始识读':[r.engine.name,r.engine.version,r.engine.date,...lines(r).map(x=>x.id+' · '+x.text)],
    '修订':[y.record.derivation.reason,...y.decisions.map(x=>x.id+' · '+(x.reference||'∅')+' → '+(x.hypothesis||'∅')+' · '+(x.decision==='accept'?'采纳':'驳回')+' · '+x.reason)],
    '页码':pageLabels(r)};
  return parts[tab].flatMap(x=>chunks(x,65));
}
function glossary(l){
  const v=l.v,local=store.get('concepts',null);
  const d=local||{...DATA.glossary,categories:DATA.glossary.categories.map(c=>({...c,terms:c.terms.map(t=>terms.find(y=>y.term===t.term))}))};
  const t=v.glossTab||'查词',nav=tab('glossTab',['查词','前几周','导读','导入'],t),all=lookup(d);
  const title=head((local?'本机词表':'课程词表')+' · '+all.length+' 条');
  if(t!=='查词'){
    const items=t==='导读'?[d.intro||'未附导读']:d.previous?.length?d.previous:['未附前几周条目'];
    return spread(title+nav,t==='导入'?file('clDictionary','本机概念表 · JSON 或 Markdown','.md,.json')+
      note('导入仅用于 D25，其他页的查词保留课程原表。')+btn('clReset','','恢复课程原表'):
      readParts(v,'infoPart',items.flatMap(x=>chunks(x,86)),t));
  }
  const rows=lookup(d,v.query||'',v.group||''),i=Math.min(+v.termIndex||0,Math.max(0,rows.length-1)),x=rows[i];
  const left=title+nav+row(write('search','查中文、英文或释义',v.search??v.query)+btn('clFind','','检索')+btn('clClear','','清除'))+
    sel('group',[['','全部分组'],...d.categories.map((c,i)=>[i,c.label])],v.group??'','概念分组')+
    (x?sel('termIndex',rows.map((y,i)=>[i,y.term]),i,'选词')+ranges('termIndex',i,rows.length,'一词'):'');
  if(!x)return spread(left,head('没有符合条件的词')+note('请换一个检索词，或清除分组与检索条件。'));
  const f=x.fields,parts=[f.problem,f.where,f.alias,f.classroom,f.confusion,f.history,...x.paragraphs].filter(Boolean);
  const anchor=x.first_slide?'<a href="#'+E(x.first_slide)+'">首见 · '+E(x.first_slide)+'</a>':'';
  return spread(left,head(x.term)+note(x.en)+readParts(v,'glossPart',(parts.length?parts:['未附说明']).flatMap(x=>chunks(x,78)))+
    row(anchor+btn('clBack','','返回原页')));
}
export function endBody(l,r){
  if(l.p.id==='D25')return glossary(l);
  if(l.p.id==='D23')return finish(l);
  if(!im()&&!(l.p.id==='D24'&&l.v.archive))return spread(head('等待原图'),row(btn('resources','','材料与记录')+btn('retry','','重试')+(l.p.id==='D24'?btn('clArchive','','恢复记录'):'')));
  if(l.p.id==='D22')return l.v.tiers?tiers(l):practice(l,r);
  if(l.p.id==='D24')return through(l,r);
  return comparison(l,r);
}
async function commit(l,r,i){
  const s=state.through,v=l.v,original=val(2)?.record;
  if(i>0&&val(0)?.image.sha256!==im()?.sha256)throw Error('请返回贯穿原页。');
  if(i===0&&stages().length)throw Error('请先导出并新建。');
  if(i===0&&!im().local_only&&!['shide_public','folger_la2'].includes(im().source.material_id))throw Error('贯穿请选择公开《史德》或 Folger 原图，其他页请在 D22 练习。');
  if((i===1||i===2)&&!lines(r).length)throw Error('请先选一份有文字的识读。');
  const input=[
    ()=>state.material,()=>({record:r,order:order(v,r)}),()=>({record:val(1).record}),
    ()=>({items:draft().interference,severity:draft().severity}),
    ()=>{
      const result=sample(original);
      for(const x of result.sample)x.marks=collationMarks(x.hypothesis,x.reference,x.marks);
      return result;
    },
    ()=>({...corrections(original,currentC(original,v.kind||'text')),original_lock:val(2).lock}),
    ()=>({layers:fourLayers(s),original_lock:val(2).lock,page_systems:im().source.page_systems||{},image_name:im().name})
  ][i]();
  const next=shareRecords(await commitStage(s,i,input));
  if(i===1)v.sequence=input.order;
  if(i===2)next.stages[1].value.record=next.stages[2].value.record;
  await put('classroom',{...state,through:next});
  state.through=next;v.step=Math.min(6,i+1);l.status='已保存第 '+(i+1)+' 步。';
}
async function restore(l,file){
  const s=shareRecords(await unpack(await file.text())),image=s.stages[0]?.value,r=s.stages[2]?.value.record;
  const next={...state,through:s,material:image||state.material};
  if(r&&!state.records.some(x=>sheet(x)===sheet(r)))next.records=[...state.records,r];
  const saved=s.stages[4]?.value;
  if(s.draft.marks&&r&&s.draft.marks.identity===sheet(r)){
    const ref=JSON.parse(s.draft.marks.reference);
    if(!matched(r,ref)||!Array.isArray(ref.lines)||!ref.source)throw Error('参照与贯穿记录不符。');
    next.imports={reading:parseReading(JSON.stringify(r),'贯穿原读.json',r),reference:ref,mapping:{}};
  }else if(saved)delete next.imports;
  await put('classroom',next);
  state.imports=next.imports;Object.assign(state,next);
  if(r)pick(l.v,r);
  if(s.stages[1])l.v.sequence=s.stages[1].value.order;
  if(image)l.v['chosenMaterial_'+S.materialMode()]=image.image.source.material_id;
  l.v.step=Math.min(6,s.stages.length);l.v.archive=false;l.status='已恢复 '+s.stages.length+' 步。';
}
async function remember(l,r,kind,c){
  (draft().proposals||={})[kind]=c;
  l.v.editPage=l.v.reasonPart=0;l.v.postTab='裁定';l.v.whole=false;
  await save();
}
async function edit(l,r,k,value,f){
  const v=l.v,kind=v.kind||'text',x=lineAt(v,r),c=currentC(r,kind);
  if(k==='clDemo'){
    const a=exampleFor(r,pub.sha256);
    if(!a)throw Error('请选公开《史德》的 PP 课前回放。');
    await remember(l,r,kind,a);
  }else if(k==='clPropose'){
    if(!v.reason?.trim()||v.newText===undefined||v.newText===x.text)throw Error('请改动一行并写明依据。');
    const rows=c?.kind==='手拟' ? c.changes.filter(y=>y.id!==x.id):[];
    await remember(l,r,kind,proposals(r,[...rows,{id:x.id,text:v.newText,reason:v.reason}],'手拟'));
    delete v.newText;delete v.reason;
  }else if(k==='clCandidate'){
    const s=await f.text(),a=parseReading(s,f.name,{image:r.image,engine:{...r.engine,name:'manual'}}),old=lines(r);
    if(!samePage(a.record,r.image)||a.lines.length!==old.length)throw Error('图像或行数不符，保留现有候选。');
    const changes=a.lines.map((y,i)=>({id:old[i].id,text:y.text,reason:'外部候选 · 按原行序对照'}));
    await remember(l,r,kind,proposals(r,changes,'文件导入'));
  }else if(k==='clJudge'){
    const a=structuredClone(c);
    Object.assign(a.edits[+v.editPage||0],{decision:value,date:date()});
    (draft().proposals||={})[kind]=a;await save();
  }else if(k==='clSaveEdits')json('revision',{candidate:true,...corrections(r,c)});
  else if(k==='clDeep'){v.apiProfile=window.W6Chat.ensurePreset('deepseek');window.W6Chat.open();}
  else if(k==='clRuns')json('runs',state.runs);
  else if(k==='clSend'){
    const profile=v.apiProfile||profiles()[0]?.id;
    const permitted=l.pendingPermit;l.pendingPermit=false;
    if(!permitted)throw Error('请先核对并同意本次发送范围。');
    if(!profile||!profiles().some(x=>x.id===profile))throw Error('请先配置模型。');
    if(kind==='image'&&!window.W6Chat.visionReady(profile))throw Error('先通过看图测试。');
    const result=await S.postprocess(kind,true,{original:r,profileId:profile,prompt:v.postPrompt??l.p.ui_round2.prompt});
    await remember(l,r,kind,proposals(r,result.changes,kind==='text'?'纯文字答复':'带图答复'));
  }
}
async function annotate(l,r,k,value){
  const v=l.v,x=lineAt(v,r),ref=refFor(r),pairs=structuredClone(entries(r));
  if(k==='clLayers'){
    for(const p of pairs){
      const original=lines(r).find(x=>x.id===p.id),target=ref?.lines.find(x=>x.id===p.ref);
      if(original&&target)p.marks=collationMarks(original.text,target.text,p.marks);
    }
    const allowed=!!ref&&mayEvaluate(ref)&&pairs.length>0&&Number.isFinite(tryRate(r));
    json('four-layers',{candidate:true,date:date(),layers:[{name:'原图',image:im()},{name:'原始识读',record:r},
      {name:'修订',pairs,reference:ref,proposal:['text','image'].map(t=>currentC(r,t)).filter(Boolean)},
      {name:'页码',page_systems:im().source.page_systems||{},image_name:im().name,conventions:draft().conventions,source:ref?.source,
        source_definition:REFERENCE_TIERS.find(t=>t.id===ref?.source.tier),evaluation_allowed:allowed,cer:allowed?sample(r).cer:null}]});
    return;
  }
  const {b,old,diffs}=chosen(v,r,x);
  if(!b)throw Error('请先载入同图参照。');
  const a=pairs.find(y=>y.id===x.id);
  if(k==='clPair'){
    if(!old&&pairs.some(y=>y.ref===b.id))throw Error('该参照行已配对，请先移出原配对。');
    if(a)pairs.splice(pairs.indexOf(a),1);
    if(!old)pairs.push({id:x.id,ref:b.id,marks:diffs,date:date(),note:'',who:''});
    v.diffPage=0;delete v.review;
  }else if(k==='clNote'){
    if(!(v.review??a.note)?.trim()||!(v.who??a.who)?.trim())throw Error('请填写校记与修订人。');
    Object.assign(a,{note:v.review??a.note,who:v.who??a.who,date:date()});l.status='已保存这一行的校记。';
  }else{
    const j=+v.diffPage||0;
    a.marks=collationMarks(x.text,b.text,a.marks);
    const mark=a.marks[j];
    if(k==='clMeaning')mark.meaning=!mark.meaning;
    else mark.label=value;
  }
  draft().marks={identity:sheet(r),reference:JSON.stringify(ref),pairs};await save();
}
function tryRate(r){try{return sample(r).cer.cer;}catch{return null;}}
function resetTerms(v){v.query=v.search=v.group='';v.termIndex=v.glossPart=v.infoPart=0;}
async function run(l,r,k,val,f){
  const v=l.v;
  if(['clDeep','clDemo','clPropose','clSend','clJudge','clCandidate','clRuns','clSaveEdits'].includes(k))return edit(l,r,k,val,f);
  if(['clLayers','clMark','clMeaning','clNote','clPair'].includes(k))return annotate(l,r,k,val);
  switch(k){
    case 'clCommit':return commit(l,r,+val);
    case 'clRestore':return restore(l,f);
    case 'clExport':json('through',await pack(state.through));break;
    case 'clMD':download('week06-through.md',readingCopy(state.through,pageById('D15').ui_round2.categories));break;
    case 'clNew':{
      if(!v.confirmNew){v.confirmNew=true;break;}
      const next=emptyThrough();
      await put('classroom',{...state,through:next});state.through=next;
      delete v.sequence;v.step=v.orderAt=0;v.archive=v.confirmNew=false;break;
    }
    case 'clReturn':state.material=structuredClone(stages()[0].value);v['chosenMaterial_'+S.materialMode()]=im().source.material_id;await save();break;
    case 'clDictionary':{
      const text=await f.text();
      const doc=checkedGlossary(f.name.toLowerCase().endsWith('.json')?JSON.parse(text):parseConceptMd(text),pageById);
      store.set('concepts',doc);
      if(JSON.stringify(store.get('concepts'))!==JSON.stringify(doc))throw Error('本机空间不足，保留原表。');
      resetTerms(v);v.glossTab='查词';l.status='已载入本机词表。';break;
    }
  }
}
export async function endOp(l,r,st,k,value,f){
  const v=l.v;
  if(k==='clSend')l.pendingPermit=!!l.querySelector('[data-permit]')?.checked;
  if(['clCommit','clNew','clReturn','clExport','clRestore','clMD','clDictionary','clMark','clMeaning','clNote','clPair','clLayers','clDemo','clPropose','clJudge','clCandidate','clSaveEdits','clSend','clRuns'].includes(k)){
    await l.guarded(async()=>{l.status='';await run(l,r,k,value,f);});return true;
  }
  if(['rtPaste','rtFile','rtSession','coVerified','coMeta','metaTier','rtSeverity'].includes(k)){
    if(k.startsWith('rt')&&k!=='rtSeverity'){if(k==='rtSession'||value==='reading'||k==='rtFile'&&v.inputKind!=='参照')delete v.useChosen;delete v.lineId;delete v.refId;delete v.review;v.diffPage=v.pairPart=0;}
    await l.guarded(async()=>{l.status='';await proofOp(l,r,st,k,value,f);
      if(k==='coMeta'&&entries(r).length){
        draft().marks.reference=JSON.stringify(refFor(r));await save();
      }});return true;
  }
  switch(k){
    case 'clDeep':await edit(l,r,k,value,f);break;
    case 'clReveal':v.reveal=!v.reveal;break;
    case 'test':v.reveal=false;return false;
    case 'clRef':v.proofTab='录入';v.inputKind='参照';break;
    case 'clTier':v.tiers=!v.tiers;break;
    case 'clArchive':v.archive=!v.archive;v.confirmNew=false;break;
    case 'clKeep':v.confirmNew=false;break;
    case 'clMove':{
      const ids=order(v,r).slice(),j=+v.orderAt||0,h=j+Number(value);
      [ids[j],ids[h]]=[ids[h],ids[j]];v.sequence=ids;v.orderAt=h;v.orderPart=0;break;
    }
    case 'orderAt':v.orderAt=+value;v.orderPart=0;break;
    case 'step':v.step=+value;v.inspectPart=0;break;
    case 'reviewLayer':v.inspectPart=0;return false;
    case 'rule':v.rulePart=0;return false;
    case 'whole':v.whole=!v.whole;break;
    case 'kind':v.editPage=v.reasonPart=0;delete v.newText;delete v.reason;return false;
    case 'editPage':v.reasonPart=0;return false;
    case 'slice':v.slice=+value;break;
    case 'pick':
      if(l.p.id==='D24'){const j=order(v,r).indexOf(value);if(j>=0)v.orderAt=j;break;}
      v.whole=false;if(l.p.id==='D21')v.postTab='拟改';
      // 切到另一行时不带入旧行拟稿。
    case 'lineId':v.lineId=value;v.slice=v.linePart=0;delete v.newText;delete v.reason;delete v.refId;delete v.review;v.diffPage=v.pairPart=0;break;
    case 'record':case 'load':
      if(k==='record'&&!value){delete v.useChosen;return true;}
      v.useChosen=true;v.slice=v.editPage=v.pairPart=v.diffPage=0;
      for(const x of ['lineId','refId','review','newText','reason','sessionIdx','sequence','pendingSource'])delete v[x];
      return false;
    case 'refId':v.pairPart=v.diffPage=0;delete v.review;return false;
    case 'layerLabel':v.layer=['原图','原始识读','修订','页码'].indexOf(value);v.layerPart=0;break;
    case 'clReset':store.del('concepts');v.glossTab='查词';resetTerms(v);break;
    case 'clClear':resetTerms(v);break;
    case 'clFind':v.query=v.search||'';v.glossPart=v.termIndex=0;break;
    case 'group':v.group=value;v.termIndex=v.glossPart=0;break;
    case 'termIndex':v.glossPart=0;return false;
    case 'glossTab':v.infoPart=0;return false;
    case 'clBack':l.closest('deck-container').toggleEntry('concepts','D25');break;
    default:return false;
  }
  return true;
}
export function endHydrate(l){
  proofHydrate(l);
  for(const a of l.querySelectorAll('[data-cl]')){
    a.oninput=()=>{l.v[a.dataset.cl]=a.value;l.persist();};
    if(a.dataset.cl==='search')a.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing){e.preventDefault();l.querySelector('[data-op=clFind]').click();}
    };
  }
}
