import {notebookSteps,ledger,voices,relations,tally,incoming,conditions,editions,sameVolume,plan,previewRows,previewSource} from '../../lib/notebook';
import {CARD_SOURCES,SEED_CARDS} from '../../lib/card-box';
import {cardMarkdownView} from '../shared/card-markdown';
// 候选，未经教师确认。第四周读书练习。分类示例不写库。
import {h} from '@stencil/core';
import {parts,hitPart} from '../../lib/opening';
import {tools,memberships} from '../../lib/identity';
import {routes,periods,genres,topics,addTopic,facets,extensions,addPages,linksIn,cutText,draftAddress} from '../../lib/reading';
import {activeRun,readRuns,setActiveRun,createReadingRun,snapshotPages,saveRun,appendHumanVersion,currentBasis,requiresReview,ReadingInput,ReadingRun} from '../../lib/research-records';
import {MARKDOWN_TEMPLATES} from '../../lib/markdown-templates';
import {READING_PROMPTS} from '../../lib/reading-prompts';
import {addressProblem} from '../../lib/records';
import {resolveUri} from '../shared/uri';
import {downloadBytes} from '../shared/download';
import {commitments,checks,duties,validRange,blockUri,maintain} from '../../lib/continuity';
import {pdfWorkflow} from '../../lib/pdf-workflow';
import {isOcrReady,preloadOcr} from '../../lib/ocr';
import {setBoxText} from '../../lib/box-tree';
import {Library} from '../../lib/library';
export const readingStart=()=>({
  correction:'',basedOn:'',block:0,rev:'',confirmed:false,actions:{} as Record<number,string[]>,unit:0,second:1,verdict:2,basis:'',position:0,kind:0,member:0,filter:'',status:0,period:0,genre:0,topic:0,topics:[...topics],newTopic:'',extra:0,
  tool:0,queue:0,edit:0,segments:null as string[],preview:false,address:0,notice:'',failure:false,busy:false,
  first:1,last:1,task:3,proposed:[] as ReadingInput[],page:0,part:0,showUri:false,independent:'',
  query:'GenAI',hits:null as any[],index:0,read:0,version:0,choice:0,decision:'待查',reason:'',human:'',
  sources:[] as string[],runId:'',field:0,view:0,section:0
});
type State=ReturnType<typeof readingStart>;
type View={lib:Library,lesson:string,item:any,doc:any,chooser:any,step:number,s:State,
  go:(i:number)=>void,set:(d:Partial<State>)=>void,open:(doc:any,n:number,rev?:string,uri?:string)=>void};
const options=(names:string[],selected:number,change:(i:number)=>void,label:string)=>
  <div class="op-choices" role="group" aria-label={label}>{names.map((n,i)=>
    <button aria-pressed={String(i===selected)} onClick={()=>change(i)}>{n}</button>)}</div>;
const select=(names:string[],selected:number,change:(i:number)=>void,label:string)=>
  <select aria-label={label} onChange={(e:any)=>change(+e.target.value)}>{names.map((n,i)=>
    <option value={i} selected={i===selected}>{n}</option>)}</select>;
const pair=(a:string,b:string,x:any,y:any)=><div class="op-pair" aria-live="polite">
  <div><small>{a}</small><p>{x}</p></div><div><small>{b}</small><p>{y}</p></div></div>;
const move=(i:number,n:number,change:(i:number)=>void,unit='段')=>
  <div class="op-line"><button disabled={!i} onClick={()=>change(i-1)}>上一{unit}</button>
  <b>{i+1} / {n}</b><button disabled={i+1>=n} onClick={()=>change(i+1)}>下一{unit}</button></div>;
function excerpt(text:string,i:number,change:(i:number)=>void,max=122){
  const rows=parts(text,max),j=Math.max(0,Math.min(i,rows.length-1));
  return <div class="rd-excerpt"><p>{rows[j]||'尚无记录'}</p>
    {rows.length>1&&move(j,rows.length,change)}</div>;
}
const fail=(v:View,msg:string)=>v.set({notice:msg,failure:true});
function open(v:View,uri:string){
  try{
    const problem=addressProblem(uri);
    if(problem)return fail(v,problem);
    const r=resolveUri(v.lib,uri);
    if(r.error||r.kind!=='texts')return fail(v,'地址与书库不符。请核对文档、页序、修订和文本块。');
    const doc=v.lib.rows('select * from document_instances where document_instance_id=?',[new URL(uri).pathname.split('/')[1]])[0];
    if(!v.lib.files[doc?.file_asset_id])return fail(v,'未绑定这份原件。');
    v.open(doc,r.pageIndex,r.revisionId,uri);
  }catch{return fail(v,'请检查地址与当前书库。');}
}
function roles(v:View){
  const {s,set,lib,step,item}=v;
  if(!step){
    const record=[lib.rows('select c.name from collections c join item_collections m using(collection_id) where m.item_id=?',[item.item_id]).map(r=>r.name).join('、')||'尚未加入集合',
      JSON.parse(item.tags_json||'[]').join('、')||'未标主题',item.status||'尚未记录进度'];
    return <div class="id-stack">{v.chooser}
      <h2>换一个入口，题录变了吗？</h2>
      {options(['集合','主题标签','工作状态'],s.position,position=>set({position,part:0}),'记录职责')}
      <div class="rec-value"><small>{['为哪个问题收集？','谈论什么？','下一步做什么？'][s.position]}</small>
        {excerpt(record[s.position],s.part,part=>set({part}))}</div>
      <div class="op-line"><small>同一条目 · ID 前八位 {item.item_id.slice(0,8)}</small>
        <button disabled={!lib.files[v.doc?.file_asset_id]} onClick={()=>v.open(v.doc,1)}>核对首页</button></div></div>;
  }
  if(step===1){
    const criteria=[lib.collections().map(c=>[c.collection_id,c.name]),
      lib.rows('select distinct tag from item_tag_memberships where is_active=1 order by tag').map(r=>[r.tag,r.tag]),
      [...new Set(lib.items().map(i=>i.status||''))].map(r=>['='+r,r||'进度空白'])][s.kind];
    const k=criteria.findIndex(c=>c[0]===s.filter&&s.filter!=='');
    const rows=s.kind===2?lib.items().filter(i=>!s.filter||'='+(i.status||'')===s.filter):
      memberships(lib,s.kind?'':s.filter,s.kind?s.filter:'');
    const i=Math.min(s.member,Math.max(0,rows.length-1));
    return <div class="id-stack"><h2>谁还在这份清单里？</h2>
      {options(['集合','主题标签','工作状态'],s.kind,kind=>set({kind,filter:'',member:0,part:0}),'选筛选条件')}
      {select(['全部',...criteria.map(c=>c[1])],k+1,j=>set({filter:j?criteria[j-1][0]:'',member:0,part:0}),'筛选值')}
      <div class="op-line"><b>符合 {rows.length} / {lib.items().length} 条</b>
        <button onClick={()=>set({filter:'',member:0,part:0})}>清除筛选</button></div>
      <div class="rec-value">{excerpt(rows[i]?.title||'此项没有题录，试试清除筛选。',s.part,part=>set({part}),90)}</div>
      {rows.length>1&&move(i,rows.length,member=>set({member,part:0}),'条')}</div>;
  }
  return <div class="id-stack"><h2>核完方法，检索“蒙古”还找得到吗？</h2>
    {options(['核对前','核对后'],s.status,status=>set({status}),'模拟工作进度')}
    {pair('用一个标签，核完就替换','主题与进度分记',s.status?'已核方法':'蒙古',['蒙古 · 待核方法','蒙古 · 已核方法'][s.status])}
    <div class="rd-verdict"><b>查“蒙古”</b><strong>{s.status?'漏掉这条':'找到这条'}</strong><strong>找到这条</strong></div>
    <small>教学构造 · 据讲义 §2.2 的简约原则。实际进度在 D14 单独保存。</small></div>;
}
function evolution(v:View){
  const {s,set,step}=v,f=facets(s.topics,s.period,s.genre,s.topic);
  const code=<div class="rd-code">{f.name.map((n,i)=><div><small>{['时代','体裁','主题'][i]}</small><b>{n}</b></div>)}</div>;
  if(!step)return <div class="id-stack"><h2>一条材料可以怎样归类？</h2>
    <div class="op-line">{select(periods,s.period,period=>set({period}),'时代')}
      {select(genres,s.genre,genre=>set({genre}),'体裁')}{select(s.topics,s.topic,topic=>set({topic}),'主题')}</div>
    {code}<div class="rd-number">{f.code}</div><small>教学类号 · 三项各取一个值，当前可组合 {f.total} 种。换一项，观察哪一段改变。</small></div>;
  if(step===1)return <div class="id-stack"><h2>再添一个主题，要改几处？</h2>
    <form class="op-line" onSubmit={e=>{e.preventDefault();try{const list=addTopic(s.topics,s.newTopic);
      set({topics:list,topic:list.length-1,newTopic:'',notice:'已选新主题。旧值的编号不变。',failure:false});}catch(err){fail(v,err.message);}}}>
      <input aria-label="新增主题" value={s.newTopic} placeholder="如 移民" onInput={(e:any)=>set({newTopic:e.target.value,notice:''})}/><button class="op-source">加入主题</button></form>
    {pair('分面表 · 追加主题值','枚举树 · 预列所有组合','每次加 1 项','每次加 '+f.branches+' 枝')}
    <p>枚举树按 {periods.length} 个时代和 {genres.length} 种体裁逐层展开。现有 {s.topics.length} 个主题，共 {f.total} 个末级类目。</p>
    <div class="rec-value">{f.name[2]}　{f.code}</div></div>;
  const a=extensions[s.extra];
  return <div class="id-stack"><h2>换个问题，原件要再存一遍吗？</h2>
    {options(['著录','追问','比较'],s.extra,extra=>set({extra}),'扩展示意')}
    <div class="rec-value"><small>{a[0]}</small><h2>{a[1]}</h2><p>{a[2]}</p></div>
    {pair('沿用','新增','题录和原件地址',a[3])}<small>据讲义 §2.3 · 研究者的分类和作者的主张分开记。</small></div>;
}
function markdown(v:View,previewOnly=false){
  const {s,set,lesson,doc,lib}=v,key='week04-markdown-'+lesson;
  const previous=localStorage.getItem(key);
  const run=lesson==='D19'?activeRun(lib):undefined;
  const start=()=>{
    const uri=draftAddress(lesson,run,()=>{
      if(doc)try{return snapshotPages(lib,doc.document_instance_id,1,1)[0].uri;}catch{}
      return '';
    });
    const text=MARKDOWN_TEMPLATES[lesson].text.replaceAll('{{uri}}',uri||'原页待核').replaceAll('{{title}}',()=>v.item?.title||'待补');
    try{localStorage.setItem(key,text);set({segments:cutText(text),notice:'已在此浏览器保存。',failure:false});}
    catch{fail(v,'本机存储不可用，未能起草。');}
  };
  if(previous===null&&!s.segments)return <div class="id-stack">
    <h2>{MARKDOWN_TEMPLATES[lesson].title}</h2>{v.chooser}
    <p>{run?'沿用当前冻结范围的第一处地址。':'以当前附件首页起草，若无正文须手动补地址。'}</p>
    <button class="op-source" onClick={start}>从模板起草</button>
    <small>每页一份独立草稿，换题录不会重写。请另存 Markdown。</small></div>;
  const rows=s.segments??cutText(previous||''),full=rows.join('');
  const i=Math.min(s.edit,rows.length-1),links=linksIn(full);
  const change=(value:string)=>{
    const segments=[...rows];segments[i]=value;
    try{
      localStorage.setItem(key,segments.join(''));
      window.dispatchEvent(new CustomEvent('week04-markdown-change',{detail:{key,text:segments.join('')}}));
      set({segments,notice:'草稿已存在此浏览器，未写入书库。',failure:false});
    }catch{set({segments,notice:'保存失败，请下载草稿。',failure:true});}
  };
  const preview=previewOnly||s.preview;
  const notebookDraft=!!notebookSteps[lesson];
  const panels=notebookDraft?previewRows(full,links,cutText):null;
  const display=preview?(panels?panels.map(row=>row.body):cutText(full)):rows;
  const j=Math.min(s.edit,display.length-1);
  const automatic=panels&&preview?panels[j].source:-1;
  const a=panels?previewSource(automatic,s.address,links.length):Math.min(s.address,links.length-1);
  const labels=links.map((u,k)=>'出处 '+(k+1)+' · PDF 序 '+(u.match(/page-(\d+)/)?.[1]||'待核'));
  if(a<0)labels.unshift('另选草稿出处');
  const toggle=()=>{
    if(!panels)return set({preview:!preview,notice:''});
    const offset=preview?panels[j].offset:rows.slice(0,i).join('').length;
    let pos=0;
    const index=preview?rows.findIndex(r=>(pos+=r.length)>offset):
      panels.findIndex((r,k)=>!panels[k+1]||panels[k+1].offset>offset);
    set({preview:!preview,edit:index<0?0:index,address:-1,notice:''});
  };
  const titles=[...full.matchAll(/^## (.+)$/gm)].map(m=>{
    let offset=0;
    const n=rows.findIndex(r=>(offset+=r.length)>m.index);
    return [m[1],n] as const;
  });
  return <div class="id-stack">
    <div class="op-line">{!previewOnly&&<button aria-pressed={String(preview)} onClick={toggle}>{preview?'继续写':'预览'}</button>}
      <b>{preview?'核读原稿':'分段编辑'}</b><button onClick={()=>downloadBytes(new TextEncoder().encode(full),lesson+'.md','text/markdown')}>下载 .md</button></div>
    {!preview&&<div class="op-line">
      <select aria-label="按小标题定位" onChange={(e:any)=>set({edit:+e.target.value,notice:''})}>
        <option value="0">回到开头</option>{titles.map(([title,k])=><option value={k}>{title}</option>)}</select>
      <button onClick={()=>set({segments:[...rows,''],edit:rows.length,notice:''})}>另起一段</button></div>}
    {preview?<div class="rd-sheet">{notebookSteps[lesson]?cardMarkdownView(display[j]||'空白段',()=>{}):display[j]||'空白段'}</div>:
      <textarea aria-label="Markdown 草稿" value={rows[i]} onInput={(e:any)=>change(e.target.value)}
        onBlur={()=>{const split=cutText(rows[i]);if(split.length>1)set({segments:[...rows.slice(0,i),...split,...rows.slice(i+1)]});}}/>}
    {move(j,display.length,edit=>set({edit,notice:'',...(panels?{address:-1}:{})}))}
    {preview&&links.length>0?<div class="op-line">
      {select(labels,a<0?0:a,k=>set({address:a<0?k-1:k,notice:''}),'草稿出处')}
      <button disabled={a<0} onClick={()=>open(v,links[a])}>回原页</button></div>:
      <small>{preview?'未找到正文地址，请核对草稿。':'本机独立草稿 · 只保存文字，分段在下载时接回。'}</small>}
  </div>;
}
function queue(v:View){
  const {step,s,set,lib,doc}=v;
  if(step>=2)return markdown(v,step===3);
  if(!step){
    const t=tools[s.tool];
    return <div class="id-stack"><h2>要找的是文件，还是其中一句话？</h2>
      {options(tools.map(t=>t[0]),s.tool,tool=>set({tool}),'管理工具')}
      <div class="rec-value"><small>怎样回去</small><h2>{t[1]}</h2><p>{t[2]}</p></div>
      {pair('直接管理',['再查附件','再查文件','再查选区','再查修订'][s.tool],
        ['条目与附件','结构化题录','材料件与照片','题录与正文树'][s.tool],
        ['选对所用版本','核对文件链接','核对页序与裁切','按页和文本块回查'][s.tool])}</div>;
  }
  const count=lib.rows('select count(*) as n from pages')[0].n;
  const data=[['只有线索','缺全文','先找版本与馆藏'],['读了摘要','缺样本范围','回到方法一节核对'],['核过原句','缺比较依据','记下另一篇的对应段']];
  const a=data[s.queue];
  return <div class="id-stack">{v.chooser}
    <h2>下次从哪里接着读？</h2>
    {options(data.map(a=>a[0]),s.queue,queue=>set({queue}),'假设的阅读进度')}
    {pair('假设的缺口','下一步',a[1],a[2])}
    <div class="op-line"><small>实际书库 · {lib.items().length} 条题录，{count} 个 PDF 页</small>
      <button disabled={!lib.files[doc?.file_asset_id]} onClick={()=>v.open(doc,1)}>看首页</button></div>
    <small>页数只说明入库范围。去“写说明”记下进度、纳入与排除条件。</small></div>;
}
function search(v:View){
  const {lib,s,set}=v,hit=s.hits?.[s.index];
  const rows=parts(hit?.resolved_text,92);
  return <div class="id-stack">
    <form class="op-line" onSubmit={e=>{e.preventDefault();try{
      const hits=lib.search(s.query,'fts');set({hits,index:0,part:hitPart(parts(hits[0]?.resolved_text,92),s.query),notice:''});
    }catch{fail(v,'检索失败，请核对书库和检索词。');}}}>
      <input value={s.query} aria-label="检索词" onInput={(e:any)=>set({query:e.target.value,hits:null,notice:''})}/>
      <button class="op-source" disabled={!s.query.trim()}>查全文</button></form>
    {hit?<div class="id-stack"><div class="op-line"><b>PDF 序 {hit.page_index+1}</b>
      <button onClick={()=>open(v,hit.uri)}>核对原页</button></div>
      <div class="rec-value">{excerpt(rows.join(''),s.part,part=>set({part}),92)}</div>
      {move(s.index,s.hits.length,index=>set({index,part:hitPart(parts(s.hits[index].resolved_text,92),s.query)}),'处')}
      <small>FTS5 · 最多列 100 个块。只查当前书库，未加入冻结输入。</small></div>:
      <p>{s.hits?'没有命中。请换用较短的词项。':'先找相关段落，再决定要给模型哪几页。'}</p>}
  </div>;
}
function scope(v:View){
  const {s,set,doc,lib}=v,p=s.proposed[s.page];
  const add=()=>{
    try{
      const proposed=addPages(s.proposed,snapshotPages(lib,doc.document_instance_id,s.first,s.last));
      set({proposed,page:proposed.length-1,part:0,showUri:false,notice:proposed.length===s.proposed.length?'已在待选范围内。':'',failure:false});
    }catch(e){fail(v,e.message);}
  };
  const number=(key:'first'|'last')=><input type="number" min="1" aria-label={key==='first'?'起始页':'结束页'} value={s[key]||''} onInput={(e:any)=>set({[key]:+e.target.value,notice:''})}/>;
  return <div class="id-stack">{v.chooser}
    <div class="op-line"><b>PDF 序</b>{number('first')} 至 {number('last')}
      <button disabled={!doc} class="op-source" onClick={add}>加入待选</button></div>
    {!p?<div class="rec-value"><h2>这次要读哪几页？</h2>
      <p>加入后先核对正文和原页，再到“先读”写下理解。可换题录继续添加。</p>
      <small>待选页只在本页暂存。已冻结的范围另存书库。</small></div>:
      <div class="rd-scope">
        <div class="op-line">{select(s.proposed.map((a,k)=>(k+1)+' · '+parts(a.title,18)[0]+' · PDF '+a.pdfPage),s.page,
          page=>set({page,part:0,notice:''}),'待选正文')}
          <button onClick={()=>open(v,p.uri)}>核对原页</button></div>
        {s.showUri?<code>{p.uri}</code>:excerpt(p.text,s.part,part=>set({part}),88)}
        <div class="op-line"><button onClick={()=>set({showUri:!s.showUri})}>{s.showUri?'读正文':'看地址'}</button>
          <b>待选 {s.proposed.length} 页</b><button onClick={()=>set({proposed:s.proposed.filter(a=>a!==p),page:0,part:0,notice:''})}>移除此页</button></div>
      </div>}
  </div>;
}
function draftKey(v:View,id:string){return 'course-reading-draft/'+v.lib.libraryId+'/'+(id||'new')+'/'+v.lesson;}
function draft(v:View,id:string,change:Partial<State>){
  const {human,decision,reason,sources,independent}={...v.s,...change};
  try{
    localStorage.setItem(draftKey(v,id),JSON.stringify({human,decision,reason,candidates:sources,independent}));
    v.set({...change,notice:''});
  }catch{v.set({...change,notice:'本机草稿未保存，请另行记录。',failure:true});}
}
export function recover(v:{lib:Library,lesson:string},run?:ReadingRun){
  let d:any={};
  try{d=JSON.parse(localStorage.getItem('course-reading-draft/'+v.lib.libraryId+'/'+(run?.id||'new')+'/'+v.lesson)||'{}')||{};}catch{}
  return {runId:run?.id||'',human:d.human??run?.versions.at(-1)?.text??'',decision:d.decision||'待查',reason:d.reason||'',
    sources:d.candidates||[],independent:d.independent||'',version:0,choice:0,view:0,read:0,field:0,section:0,part:0};
}
async function save(v:View,action:()=>ReadingRun,begin=false){
  if(v.s.busy)return;
  v.set({busy:true,notice:''});
  try{
    const run=action();
    await saveRun(v.lib,run);
    v.set({busy:false,...(begin?{...recover(v,run),proposed:[],page:0}:{}),notice:begin?'已保存到书库。在“核验”查看本轮。':'已追加记录，旧版保留。',failure:false});
  }catch(e){v.set({busy:false,notice:e.message,failure:true});}
}
function independent(v:View,run:ReadingRun){
  const {s,set}=v,pages=s.proposed.length;
  const lines=cutText(s.independent),j=Math.min(s.section,lines.length-1);
  return <div class="id-stack"><h2>作者怎样从依据走到结论？</h2>
    <div class="op-line"><b>待选 {pages} 页</b>
      {select(READING_PROMPTS.map(p=>p.name),s.task,task=>set({task,notice:''}),'冻结任务')}</div>
    <textarea aria-label="独立阅读" value={lines[j]} placeholder="先用自己的话重述，再写一句还不懂的地方。" onInput={(e:any)=>draft(v,run?.id,{independent:lines.map((l,i)=>i===j?e.target.value:l).join('')})}/>
    {lines.length>1&&move(j,lines.length,section=>set({section}))}
    <div class="op-line"><button onClick={()=>v.go(v.lesson==='D19'?0:v.lesson==='D23'?3:2)}>检查范围</button>
      <button class="op-source" disabled={s.busy} onClick={()=>void save(v,()=>{
        if(!pages)throw Error('请先到“选页”加入正文。');
        return createReadingRun(s.proposed,READING_PROMPTS[s.task].name,s.independent);
      },true)}>冻结新一轮</button></div>
    <small>保存本轮任务、所选各页的文字、地址与自主重述。未发送给模型。</small></div>;
}
function verify(v:View,run:ReadingRun){
  const {lib,s,set}=v,runs=readRuns(lib);
  if(!run&&!runs.length)return <div class="id-stack"><h2>先给判断留一份依据</h2>
    <p>尚未冻结输入。选一页正文，核对原件，写下独立阅读。</p>
    <button onClick={()=>v.go(v.lesson==='D19'?0:v.lesson==='D23'?3:2)}>选择页段</button></div>;
  const exportAll=()=>downloadBytes(new TextEncoder().encode(JSON.stringify({schema:'pku-reading-records/v1',libraryId:lib.libraryId,runs},null,2)),'reading-records.json');
  const switcher=<div class="op-line">
    {select(['选择轮次',...runs.map((r,i)=>(runs.length-i)+' · '+r.task+' · '+r.input.length+' 页 · '+r.created.slice(5,16))],
      runs.findIndex(r=>r.id===run?.id)+1,i=>{
        if(i){const target=runs[i-1];setActiveRun(lib,target.id);set({...recover(v,target),notice:''});}
      },'阅读轮次')}
    <button onClick={exportAll}>导出记录</button></div>;
  if(!run)return switcher;
  const p=run.input[Math.min(s.read,run.input.length-1)],candidate=run.candidates[s.choice];
  const ready=!requiresReview(lib,run);
  const tabs=options(['原页','重述','候选','写回'],s.view,view=>set({view,part:0,field:0,section:0,notice:'',showUri:false}),'核验步骤');
  const chosen=candidate&&s.sources.includes(candidate.id);
  const fields=[s.human,s.reason],draftRows=cutText(fields[s.field]),j=Math.min(s.section,draftRows.length-1);
  const submit=()=>void save(v,()=>appendHumanVersion(run,s.human,s.decision,s.reason,s.sources));
  return <div class="id-stack">{switcher}{tabs}
    {s.view===0?<div class="rd-scope">
      <div class="op-line">{select(run.input.map((t,k)=>(k+1)+' · '+parts(t.title,22)[0]+' · PDF '+t.pdfPage),s.read,
        read=>set({read,part:0}),'冻结正文')}<button onClick={()=>open(v,p.uri)}>核对原页</button></div>
      {s.showUri?<code>{p.uri}</code>:excerpt(p.text,s.part,part=>set({part}),90)}
      <div class="op-line"><button onClick={()=>set({showUri:!s.showUri})}>{s.showUri?'正文':'地址'}</button>
        <small>{ready?'与冻结或上次复核的修订一致':'依据有变，请回读并复核'}</small></div></div>:
    s.view===1?<div class="id-stack"><small>人工先读 · {run.task} · {run.input.length} 页</small>
      <div class="rec-value">{excerpt(run.independent,s.part,part=>set({part}))}</div>
      <p>遮住候选，能凭原文说明推理过程吗？</p></div>:
    s.view===2?candidate?<div class="rd-scope">
      <div class="op-line">{select(run.candidates.map((c,i)=>'候选 '+(i+1)+' · '+c.state),s.choice,
        choice=>set({choice,part:0}),'模型候选')}<button onClick={()=>set({showUri:!s.showUri,part:0})}>{s.showUri?'读回答':'实际请求'}</button></div>
      {excerpt(s.showUri?JSON.stringify(candidate.request):candidate.text,s.part,part=>set({part}),94)}
      <button aria-pressed={String(chosen)} onClick={()=>draft(v,run.id,{sources:chosen?s.sources.filter(id=>id!==candidate.id):[...s.sources,candidate.id]})}>{chosen?'撤销来源选择':'标作修订来源'}</button></div>:
      <div class="rec-value"><h2>本轮尚无模型候选</h2><p>可只据原页写回人工判断，或到 D18 查看本轮提示与输入。</p></div>:
      <div class="rd-scope">
        <div class="op-line">
          {options(['修订','理由'],s.field,field=>set({field,section:0,notice:''}),'人工填写')}
          {select(['采用','收窄','待查'],['采用','收窄','待查'].indexOf(s.decision),i=>draft(v,run.id,{decision:['采用','收窄','待查'][i]}),'判断决定')}</div>
        <textarea aria-label={s.field?'判断理由':'人工修订'} value={draftRows[j]} placeholder={s.field?'哪一句支持或限制判断？还需核对什么？':'用自己的话写下判断和适用范围。'}
          onInput={(e:any)=>draft(v,run.id,{[s.field?'reason':'human']:draftRows.map((row,i)=>j===i?e.target.value:row).join('')})}/>
        {draftRows.length>1&&move(j,draftRows.length,section=>set({section}))}
        <div class="op-line">
          {v.lesson!=='D18'&&<button disabled={!localStorage.getItem('week04-markdown-'+v.lesson)} onClick={()=>{
            const text=localStorage.getItem('week04-markdown-'+v.lesson);
            draft(v,run.id,{human:s.human+(s.human?'\n':'')+text,field:0,section:0});
          }}>{notebookSteps[v.lesson]?'追加整份草稿':'追加笔记'}</button>}
          <button class="op-source" disabled={s.busy} onClick={submit}>{notebookSteps[v.lesson]&&cutText(s.human).length>1?'保存全文 '+cutText(s.human).length+' 段':'另存人工版'}</button>
        </div>
      </div>}
    {v.lesson!=='D19'&&<button onClick={()=>v.go(5)}>版本与复核 ↗</button>}
  </div>;
}
function versions(v:View,run:ReadingRun){
  const {s,set,lib}=v;
  if(!run)return <p>请先在“核验”选择一轮，或在“先读”冻结新一轮。</p>;
  const list=run.versions.slice().reverse(),reviews=run.reviews.slice().reverse(),i=Math.min(s.version,list.length-1);
  const record=list[i],r=reviews[Math.min(s.version,reviews.length-1)];
  const reason=cutText(s.reason),j=Math.min(reason.length-1,s.section);
  const review=()=>void save(v,()=>{
    if(!s.reason.trim())throw Error('请写下本次回读的依据。');
    return {...run,reviews:[...run.reviews,{id:crypto.randomUUID(),created:new Date().toISOString(),basis:currentBasis(lib,run),decision:s.decision,reason:s.reason.trim()}]};
  });
  return <div class="id-stack">
    {options(['人工版','复核','复核史'],s.extra,extra=>set({extra,part:0,version:0,notice:''}),'版本选择')}
    <small>{run.task} · {run.input.length} 页 · {list.length} 个人工版 · {reviews.length} 次复核</small>
    {!s.extra?record?<div class="rd-scope">
      {select(list.map((r,k)=>'第 '+(list.length-k)+' 版 · '+r.decision+' · '+r.candidateIds.length+' 项候选来源'),i,version=>set({version,part:0}),'人工版本')}
      {excerpt(record.text+' ｜ 理由　'+record.reason,s.part,part=>set({part}),134)}</div>:<p>尚无人工版。到“核验”填写修订和理由。</p>:
      s.extra===1?<div class="rd-scope">
        <p>{requiresReview(lib,run)?'修订有变，请回读当前原页。':'修订与上次依据一致。'}</p>
        <div class="op-line">{select(['采用','收窄','待查'],['采用','收窄','待查'].indexOf(s.decision),k=>draft(v,run.id,{decision:['采用','收窄','待查'][k]}),'复核决定')}
        <button disabled={s.busy} onClick={review}>追加复核</button></div>
        <textarea aria-label="复核理由" value={reason[j]} placeholder="与写回共用理由栏。回读后填写本次理由。" onInput={(e:any)=>draft(v,run.id,{reason:reason.map((r,k)=>k===j?e.target.value:r).join('')})}/>
        {reason.length>1&&move(j,reason.length,section=>set({section}))}
        <small>沿用“写回”的决定和理由栏。保存时记录各页当前修订。</small></div>:
        r?<div class="rd-scope">{select(reviews.map((a,k)=>'第 '+(reviews.length-k)+' 次 · '+a.decision),s.version,version=>set({version,part:0}),'查看复核')}
          {excerpt(r.reason,s.part,part=>set({part}))}</div>:<p>尚无复核记录。</p>}
    {v.lesson!=='D19'&&<button onClick={()=>v.go(4)}>回到核验</button>}
  </div>;
}
export function readingLesson(v:View){
  const {s,step,lesson,lib}=v,index=Number(lesson.slice(1))-15;
  const run=ledger(lesson)?activeRun(lib):null;
  const steps=notebookSteps[lesson]||routes[index];
  const panel=()=>{
    if(lesson==='D26')return trace(v,run);
    if(lesson==='D27')return restoreLab(v);
    if(lesson==='D28')return audit(v);
    if(notebookSteps[lesson])return notebook(v,run);
    if(index===0)return roles(v);
    if(index===1)return evolution(v);
    if(index===2)return queue(v);
    if(index===3&&step===0)return <reading-agent/>;
    if(index===3&&step===1)return search(v);
    const k=index===3?step-2:step;
    if(k===0)return scope(v);
    if(k===1)return independent(v,run);
    if(k===2)return verify(v,run);
    if(k===3)return versions(v,run);
    return markdown(v);
  };
  return <div class={'rec-work id-work rd-work'+(notebookSteps[lesson]?' nb-work':'')}>
    <nav aria-label="观察步骤">{steps.map((name,k)=><button aria-pressed={String(k===step||(step===5&&k===4||step===6&&k===3))}
      disabled={s.busy} onClick={()=>v.go(k)}><small>0{k+1}</small><b>{name}</b></button>)}</nav>
    <section class="op-pane" key={lesson+step}>
      {v.item||index===1||lesson==='D27'||lesson==='D28'?panel():<p>请先向书库导入题录。</p>}
      {s.notice&&<small role={s.failure?'alert':'status'}>{s.notice}</small>}
    </section></div>;
}

// §4–6. Source notes and the problem index also use the existing reading ledger.
function notebook(v:View,run:ReadingRun){
  const {s,step,lesson,set,go}=v;
  if(ledger(lesson)){
    if(step===5)return versions(v,run);
    if(step===4)return verify(v,run);
    if(step===6||step===3&&lesson==='D20')return independent(v,run);
    if(step===(lesson==='D20'?2:3))return <div class="rd-scope">{scope(v)}
      {lesson==='D23'&&<button onClick={()=>go(6)}>先读 · 冻结新一轮</button>}</div>;
  }
  const source=(i:number,label:string)=><button onClick={()=>{set({notice:''});open(v,CARD_SOURCES[i].uri);}}>{label}</button>;
  const next=(k:number,label:string)=><button class="op-source" onClick={()=>go(k)}>{label} →</button>;
  const choose=(index:number)=>set({position:index,notice:''});
  if(lesson==='D20'&&!step){
    const voice=voices[s.position];
    const uri=CARD_SOURCES[4].uri;
    let sentence='';
    try{sentence=v.lib.fetch(uri).text.match(/76 responses[\s\S]{0,100}?15 semi-structured interviews/i)?.[0]||'';}catch{}
    if(!sentence)return <div class="id-stack"><h2>示例段落未匹配</h2><p>核对当前书库、原页修订与文本块。也可以选自己的文献。</p>{next(1,'写来源笔记')}</div>;
    return <div class="id-stack">
      <h2>哪一句能署在作者名下？</h2>
      <div class="nb-quote"><small>Ma 等 · 摘要 · 工作文字节录</small><p lang="en">{sentence}</p></div>
      {options(voices.map(x=>x[0]),s.position,choose,'笔记成分')}
      {pair(voice[0], '写进笔记前',voice[1],voice[2])}
      <div class="op-line">{source(4,'核对 PDF 序 1')}{next(1,'写来源笔记')}</div></div>;
  }
  if(lesson==='D22'&&step<2){
    const k=s.kind;
    return <div class="id-stack">
      <h2>{step?'两张卡可以怎样联系？':'从能回页到能说明关系，还缺什么？'}</h2>
      {step?options(relations.map(r=>r[0]),k,kind=>set({kind,notice:''}),'试选关系'):
        options(['导航','引用','论证关系'],s.position,choose,'链接层次')}
      <div class="nb-chain">{source(2,'地方经验 · 151')}<b>{step?relations[k][0]:['回页','引文','对比'][s.position]}</b>{source(3,'环境条件 · 122')}</div>
      <small>同一部 Milk Is Gold 的两条教学笔记 · 点击两端核对 PDF 页序</small>
      <div class="rec-value"><b>{step?relations[k][1]:['链接落在哪里？','哪段话支持笔记？','为什么对读这两段？'][s.position]}</b>
      <p>{step?relations[k][2]:['两端各自钉住文档、页序、修订和文本块。','151 页谈地方经验与兽医技术，122 页谈改良牲畜的环境需求。','从人的经验与牲畜所需资源两面，追问技术适用的条件。'][s.position]}</p></div>
      <div class="op-line"><small>页序从 1 起 · 中文为教学转述</small>{step?append(v,2,'关系示例','## 两张教学卡的对读\n'+[2,3].map(i=>'['+SEED_CARDS[i].title+']('+CARD_SOURCES[i].uri+')').join('\n')+'\n试拟关系　'+relations[k].join(' · ')+'\n适用范围与重检条件　待填写'):next(1,'试换关系')}</div></div>;
  }
  if(lesson==='D23'&&step<2){
    if(!step){
      const records=[{from:'问题卡 04',to:'03',mention:'03'},{from:'摘记甲',to:s.position?'03':'',mention:'03'}];
      const rows=incoming(records,'03');
      return <div class="id-stack"><h2>从材料回看，谁链接了它？</h2>
        <div class="nb-quote"><small>问题卡 03 · 教学演示</small><p>{SEED_CARDS[2].title}</p></div>
        {options(['摘记甲只提及','也加上链接'],s.position,choose,'改变摘记甲')}
        {pair('反向链接 · '+rows.linked.length,'未链接提及 · '+rows.mentioned.length,rows.linked.join('、'),rows.mentioned.join('、')||'无')}
        <div class="op-line">{source(2,'回原页')}{next(1,'看两条依据')}</div>
        <small>只比较本例列出的两条记录。问题卡 04 引向 03，摘记甲为模拟。</small></div>;
    }
    const second=s.kind?3:2,count=tally([CARD_SOURCES[2].uri,CARD_SOURCES[second].uri]);
    return <div class="id-stack"><h2>两条摘记，几处依据？</h2>
      {options(['同段转述','另引一段'],s.kind,kind=>set({kind,notice:''}),'第二条摘记')}
      <div class="nb-chain">{source(2,'甲 · 序 151')}<b>{count.locations} 处</b>{source(second,s.kind?'乙 · 序 122':'乙 · 序 151')}</div>
      {pair('问题 · 采用技术的条件','仍须追问','甲谈地方经验，乙谈'+(s.kind?'资源与环境。':'知识的结合。'),s.kind?'同书不同段。两段依据是否独立？':'两个说法回到同一段，不能重复计证。')}
      <div class="op-line"><small>只数不同的段落地址</small>
        {append(v,2,'两条摘记','## 技术采用的条件（教学转述）\n| 摘记 | 原页 | 待核 |\n|---|---|---|\n'+[2,second].map((n,k)=>'| '+['甲','乙'][k]+' · '+(n===3?'环境条件':k?'知识结合':'地方经验')+' | ['+CARD_SOURCES[n].label+']('+CARD_SOURCES[n].uri+') | 依据是否独立？ |').join('\n'))}</div></div>;
  }
  if(lesson==='D24'&&step<3)return cleanup(v);
  return markdown(v);
}
function append(v:View,step:number,label:string,addition:string){
  return <button class="op-source" onClick={()=>savePlan(v,addition,step)}>追加{label}</button>;
}
function savePlan(v:View,addition:string,step=3){
    try{
      const key='week04-markdown-'+v.lesson;
      const before=localStorage.getItem(key)||'';
      if(v.s.segments&&before!==v.s.segments.join(''))return fail(v,'草稿有另一版，请下载后核对。');
      const text=before+(before?'\n\n':'')+addition;
      localStorage.setItem(key,text);
      const segments=cutText(text);
      v.go(step);
      v.set({segments,edit:v.lesson==='D28'?segments.length-1:cutText(before).length-1,preview:false,address:0,notice:'已追加到本机草稿，书库未改。',failure:false});
    }catch{fail(v,'本机未保存，请检查存储空间。');}
}
function cleanup(v:View){
  const {s,set,lib,item,step}=v;
  if(!step){
    const units=['题录','文档','PDF 页'],counts=[lib.items().length,...['document_instances','pages'].map(t=>lib.rows('select count(*) n from '+t)[0].n)];
    return <div class="id-stack"><h2>这张表里，一行代表什么？</h2>
      {options(units,s.unit,unit=>set({unit}),'记录单位')}
      <div class="nb-count"><strong>{counts[s.unit]}</strong><span>行　/　{units[s.unit]}表</span></div>
      {pair('一行指向','不可据此断定',['一条书目记录','一个文档实例','文档中的一页'][s.unit],['只有一份文件','就是一种版本','这一页已经读过'][s.unit])}
      <small>当前书库逐表计数 · 题录取可见项，文档和页取全表。按篇另编文本集时仍须留原页映射。</small></div>;
  }
  if(step===1){
    const values=conditions(item,lib.documents(item.item_id).filter(d=>lib.files[d.file_asset_id]).length);
    return <div class="id-stack">{v.chooser}<h2>哪一栏还要回到原件核对？</h2>
      <div class="rd-code">{['作者记录','可用附件','版次或版本'].map((n,i)=><div><small>{n}</small><b>{i===2&&values[i].length>8?'见下方':values[i]}</b></div>)}</div>
      {values[2].length>8&&excerpt(values[2],s.part,part=>set({part}),70)}
      <p>空值只说明这里没有填。请核对署名、版次页和附件。</p>
      <div class="op-line"><button disabled={!lib.files[v.doc?.file_asset_id]} onClick={()=>v.open(v.doc,1)}>核对首页</button>
        <small>条目 ID 前八位　{item.item_id.slice(0,8)}</small></div></div>;
  }
  const a=editions[0],b=editions[s.second],check=sameVolume(a,b),choices=['同版','分版','待核'];
  return <div class="id-stack"><div class="op-line"><b>教学构造 · 按版本整理</b>
    {select(['甲与乙','甲与丙'],s.second-1,i=>set({second:i+1,verdict:2,basis:'',notice:''}),'比较对象')}</div>
    {pair('甲 · '+a[3],(s.second===1?'乙':'丙')+' · '+b[3],a[0]+'\n'+a[2],b[0]+'\n'+b[2])}
    <p>均署编写组甲。去空格后题名{check.title?'相同':'不同'}，版次{check.edition?'相同，馆藏号不同':'不同'}。</p>
    {options(choices,s.verdict,verdict=>set({verdict,notice:''}),'我的判定')}
    <div class="op-line"><input aria-label="判断依据" placeholder="依据或待核项" value={s.basis} onInput={(e:any)=>set({basis:e.target.value,notice:''})}/>
      <button class="op-source" onClick={()=>{
        try{const text=plan(s.second,choices[s.verdict],s.basis);savePlan(v,text);}
        catch(e){fail(v,e.message);}
      }}>追加到计划</button></div>
    <small>只记录判断，不改原值。切换对象前请先追加。</small></div>;
}

// §7.1–7.2. A draft correction belongs to one committed block only.
function trace(v:View,run:ReadingRun){
  const {s,set,step,doc,lib}=v;
  if(step===4&&!run&&!readRuns(lib).length)return <div class="id-stack">
    <h2>尚未冻结阅读记录</h2><p>先选定页段，核对原件，写下自己的理解。冻结后回此页复查。</p>
    {jump(v,'D19','D19 选择页段')}</div>;
  if(step===4)return verify(v,run);
  if(step===5)return versions(v,run);
  const id=doc?.document_instance_id, pages=id?lib.pages(id):[];
  const valid=validRange(s.first,s.first,pages.length);
  const available=!!lib.files[doc?.file_asset_id];
  const page=valid?pages[s.first-1]:null;
  const revs=page?lib.rows("select * from document_tree_revisions where page_id=? and status='committed' order by is_current desc, committed_at desc",[page.page_id]):[];
  const current=revs[0],chosen=(step===3&&revs.find(r=>r.tree_revision_id===s.rev))||current;
  const rev=chosen?.tree_revision_id;
  const tree=rev?lib.pageTree(page.page_id,rev):null;
  const blocks=tree?lib.ordered(tree.boxes).filter(b=>b.box_type!=='logical_page'&&!b.suppressed):[];
  const i=Math.min(s.block,blocks.length-1),box=blocks[i];
  const uri=box?blockUri(id,s.first,rev,box.box_id):'';
  const pageInput=<div class="op-line">
    <b>PDF 序</b><input aria-label="起始页序" type="number" min="1" max={pages.length} value={s.first||''} disabled={s.busy}
      onInput={(e:any)=>{const first=Number(e.target.value);set({first,last:first,rev:'',part:0,block:0,confirmed:false,notice:''});}}/>
    {step===1&&<span>至</span>}
    {step===1&&<input aria-label="结束页序" type="number" min="1" max={pages.length} value={s.last||''} disabled={s.busy}
      onInput={(e:any)=>set({last:+e.target.value,confirmed:false,notice:''})}/>}
    <span>共 {pages.length} 页</span>
    {step===0&&<button disabled={!valid||!available} class="op-source" onClick={()=>v.open(doc,s.first)}>对读页影</button>}
  </div>;
  const missing=!pages.length?'附件没有已登记的页，请换题录。':!available?'未绑定 PDF，可查已存修订。':!valid?'页序超出范围，请重新输入。':'';
  if(!step)return <div class="id-stack">
    {v.chooser}{pageInput}{missing&&<small role="alert">{missing}</small>}
    {options(commitments.map(x=>x[0]),s.kind,kind=>set({kind}),'追溯承诺')}
    <div class="rec-value"><small>{rev?'当前修订 '+rev.slice(0,8)+' · 共 '+revs.length+' 版':'此页无可用修订'}</small>
      <p aria-live="polite">{commitments[s.kind][1]}</p></div>
    <small>核对来源、检索副本与笔记。改一处后，另两处还要复查。</small>
  </div>;
  if(step===1){
    const range=available&&validRange(s.first,s.last,pages.length);
    const ocr=s.tool===1;
    const start=async()=>{
      if(!range)return fail(v,'请核对起止页序和附件。');
      if(ocr&&!isOcrReady()){
        set({busy:true,notice:'从本站加载 RapidOCR…',failure:false});
        try{await preloadOcr();set({notice:'模型已就绪，尚未运行。'});}
        catch{fail(v,'未能加载模型。可改用文字层或回读旧版。');}
        finally{set({busy:false});}
        return;
      }
      if(!s.confirmed)return set({confirmed:true,notice:'将逐页追加新修订，已提交页保留。',failure:false});
      set({busy:true,confirmed:false,notice:'开始处理…',failure:false});
      try{
        await pdfWorkflow.process(id,{from:s.first,to:s.last,mode:ocr?'ocr':'text',replace:true,
          onProgress:p=>set({notice:p.busy?'PDF 序 '+p.page+' · 新提交 '+p.completed+' 页':p.detail})});
        set({block:0,rev:'',part:0,notice:pdfWorkflow.state.detail});
      }catch{fail(v,pdfWorkflow.state.phase==='cancelled'?'已取消，已完成页保留。':'处理未成功，请核读原页与已提交的修订。');}
      finally{set({busy:false});}
    };
    return <div class="id-stack">{v.chooser}{pageInput}
      {!s.busy&&options(['提取文字层','重新 OCR'],s.tool,tool=>set({tool,confirmed:false,notice:''}),'文字来源')}
      <p>{!range?'请核对附件和起止页序。':ocr?'本站 RapidOCR 3.9.2 · 约 16.2 MB · 浏览器 WASM 识读。':'用 PDF.js 读取已有文字层，图像页可能没有结果。'}</p>
      <div class="op-line">
        <button class="op-source" disabled={!range||s.busy} onClick={()=>void start()}>
          {ocr&&!isOcrReady()?'加载模型':s.confirmed?'确认追加 '+(s.last-s.first+1)+' 页':'准备处理'}</button>
        {s.busy?<button disabled={!pdfWorkflow.state.busy} onClick={()=>pdfWorkflow.cancel()}>取消处理</button>:
          s.confirmed?<button onClick={()=>set({confirmed:false,notice:''})}>取消</button>:<button onClick={()=>v.go(3)}>回读版本</button>}
      </div></div>;
  }
  if(!box)return <div class="id-stack"><p>{missing||'这页暂无可读文字块。'}</p>
    {step===3&&revs.length>1&&<button onClick={()=>set({rev:revs[(revs.indexOf(chosen)+1)%revs.length].tree_revision_id})}>换一版</button>}
    <button onClick={()=>v.go(0)}>重选原件</button></div>;
  const read=<button disabled={!available} onClick={()=>open(v,uri)}>核对原页</button>;
  const blocksNav=move(i,blocks.length,block=>set({block,part:0,notice:'',showUri:false}),'块');
  const text=lib.boxText(box);
  if(step===2){
    const value=s.basedOn===uri?s.correction:text;
    const chunks=cutText(value,96),j=Math.min(s.part,chunks.length-1);
    const submit=async()=>{
      if(s.basedOn!==uri||!value.trim()||value===text)return fail(v,'请先核准改字，未变更的文字不提交。');
      if(lib.pageTree(page.page_id).revision?.tree_revision_id!==rev)return fail(v,'此页已有新修订，请重新核对。');
      set({busy:true,notice:'正在提交…',failure:false});
      try{
        const boxes=lib.ordered(tree.boxes).map(b=>b===box||b.box_id===box.box_id?setBoxText(lib.candidate(b) as any,value):lib.candidate(b));
        await lib.commitPages(id,[{pageId:page.page_id,boxes}],'manual_edit','逐框核读后校正');
        set({rev,basedOn:'',correction:'',part:0,notice:'已另存新修订。查历史可回读原版。'});
      }catch{fail(v,'未能确认提交，请先核对历史。');}
      finally{set({busy:false});}
    };
    return <div class="id-stack">
      <div class="op-line"><b>PDF 序 {s.first} · {rev.slice(0,6)}</b>{read}</div>
      {blocksNav}
      <textarea aria-label="当前块校对稿" disabled={s.busy} value={chunks[j]} onInput={(e:any)=>{
        chunks[j]=e.target.value;set({basedOn:uri,correction:chunks.join(''),notice:''});
      }}/>
      {chunks.length>1&&move(j,chunks.length,part=>set({part}))}
      <div class="op-line"><small>看准再改，换块前请保存</small>
        <button disabled={!available||s.busy} onClick={()=>void submit()}>另存修订</button></div>
    </div>;
  }
  return <div class="id-stack">
    <div class="op-line"><b>PDF 序 {s.first}</b>
      {select(revs.map(r=>(r.is_current?'当前':'历史')+' · '+r.tree_revision_id.slice(0,8)),revs.indexOf(chosen),
        k=>set({rev:revs[k].tree_revision_id,block:0,part:0,notice:''}),'选择已提交修订')}</div>
    <small>来源 {chosen.source}　上一版 {chosen.parent_tree_revision_id?.slice(0,8)||'无'}　共 {revs.length} 版</small>
    {blocksNav}
    {s.showUri?<code class="op-uri">{uri}</code>:excerpt(text,s.part,part=>set({part}),84)}
    <div class="op-line">{read}<button onClick={()=>set({showUri:!s.showUri})}>{s.showUri?'读文字':'引文地址'}</button>
      <button onClick={()=>v.go(4)}>复核判断</button></div>
  </div>;
}

function jump(v:View,page:string,label:string){
  return <a href={'#'+page} onClick={e=>{
    if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey)window.dispatchEvent(new CustomEvent('opening-jump',{detail:{from:v.lesson,to:page,trigger:e.currentTarget}}));
  }}>{label} ↗</a>;
}
function restoreLab(v:View){
  const {s,set,lib,step}=v;
  const hit=s.hits?.[s.index];
  if(!step){
    const d=duties[s.kind];
    return <div class="id-stack"><h2>能打开文件，就能接着研究吗？</h2>
      {options(duties.map(row=>row[0]),s.kind,kind=>set({kind}),'保存职责')}
      <p>{d[1]}</p>{pair('已有的结果','还要做什么',d[2],d[3])}
      <button onClick={()=>window.dispatchEvent(new CustomEvent('week04-open-material-package'))}>材料包与课程完整备份 ↗</button>
    </div>;
  }
  if(step===1){
    const find=()=>{
      const hits=lib.search(s.query.trim(),'substring');
      set({hits,index:0,part:0,showUri:false,notice:''});
    };
    return <div class="id-stack">
      <form class="op-line" onSubmit={e=>{e.preventDefault();find();}}>
        <input aria-label="查找词" value={s.query} onInput={(e:any)=>set({query:e.target.value,hits:null,notice:''})}/>
        <button>找候选</button></form>
      {hit?<div class="id-stack">
        {move(s.index,s.hits.length,index=>set({index,part:0,notice:''}),'条')}
        <div class="op-line"><b>PDF 序 {hit.page_index+1}</b><button onClick={()=>open(v,hit.uri)}>取回原页</button>
          <button onClick={()=>set({showUri:!s.showUri})}>{s.showUri?'读文字':'引用地址'}</button></div>
        {s.showUri?<code class="op-uri">{hit.uri}</code>:excerpt(lib.fetch(hit.uri).text,s.part,part=>set({part}),92)}
        <button onClick={()=>v.go(2)}>带这条地址试恢复 →</button>
      </div>:<p role="status">{s.hits?'没有匹配的文本块。请换词或检查文字层。':'输入关键词，按子串找候选，最多列 100 块。'}</p>}
    </div>;
  }
  const roundtrip=async(damaged:boolean)=>{
    set({busy:true,notice:'正在建立独立空库…',failure:false});
    const copy=new Library();
    let restoring=false;
    try{
      const bytes=lib.backup(),count=lib.items().length,files=Object.keys(lib.files);
      const before=hit?lib.fetch(hit.uri).text:null;
      copy.sqlite=lib.sqlite;copy.persist=async()=>{};copy.db=copy.openDatabase();
      const start=performance.now();
      restoring=true;
      await copy.restore(damaged?bytes.slice(0,12):bytes,true);
      if(damaged)return fail(v,'截断包意外读入，请检查。');
      copy.checkIntegrity();
      if(copy.items().length!==count||Object.keys(copy.files).length!==files.length||files.some(k=>copy.files[k]?.hash!==lib.files[k].hash))
        return fail(v,'恢复内容与原库不符。');
      if(hit&&copy.fetch(hit.uri).text!==before)return fail(v,'地址对应的正文有差异。');
      set({notice:'读回 '+count+' 条题录、'+files.length+' 份 PDF · '+((performance.now()-start)/1000).toFixed(2)+' 秒。哈希、完整性与外键通过。'+(hit?'所选原段相同。':'未选原段。'),failure:false});
    }catch{fail(v,damaged&&restoring?'截断包未能恢复，当前库保留。':'恢复或回读失败，请检查副本和引用。当前库保留。');}
    finally{copy.db?.close();set({busy:false});}
  };
  return <div class="id-stack">
    <h2>一份原生 ZIP，能带走什么？</h2>
    {pair('当前书库','独立空库',lib.items().length+' 条题录 · '+Object.keys(lib.files).length+' 份 PDF',
      hit?'另核 PDF 序 '+(hit.page_index+1)+' 的所选原段':'尚未选择引文')}
    <div class="op-line"><button disabled={s.busy} class="op-source" onClick={()=>void roundtrip(false)}>试恢复原生包</button>
      <button disabled={s.busy} onClick={()=>void roundtrip(true)}>试截断包</button></div>
    <div class="op-line"><small>不含独立草稿、卡片和词表</small>
      <button disabled={s.busy} onClick={()=>downloadBytes(lib.backup(),'week04-backup.zip','application/zip')}>下载原生包</button></div>
  </div>;
}

function audit(v:View){
  const {s,set,step}=v;
  const row=checks[s.kind];
  const [gap,action]=s.actions[s.kind]||['',''];
  if(!step)return <div class="id-stack">
    <h2>哪里会中断下一次阅读？</h2>
    {options(checks.map(t=>t[0]),s.kind,kind=>set({kind}),'验收问题')}
    <div class="rec-value"><b>{row[1]}</b><p>{row[2]}</p></div>
    <div class="op-line">{jump(v,row[3],row[3]+' '+row[4])}
      <button onClick={()=>v.go(1)}>记一件事 →</button></div>
  </div>;
  if(step===1)return <div class="id-stack">
    <h2>{row[0]} · 下周要做什么？</h2>
    {v.chooser}
    <label>尚缺项<input aria-label="尚缺项" placeholder="例：尚未核读调查方法" value={gap} onInput={(e:any)=>set({actions:{...s.actions,[s.kind]:[e.target.value,action]},notice:''})}/></label>
    <label>下一步<input aria-label="下一步" placeholder="例：查样本范围，收窄结论" value={action} onInput={(e:any)=>set({actions:{...s.actions,[s.kind]:[gap,e.target.value]},notice:''})}/></label>
    <button class="op-source" onClick={()=>{
      const addition=maintain(s.kind,gap,action);
      if(!addition)return fail(v,'请把缺口和具体动作都写下来。');
      const key='week04-markdown-D28';
      let text=addition;
      if(localStorage.getItem(key)===null){
        let uri='';
        try{uri=snapshotPages(v.lib,v.doc.document_instance_id,1,1)[0].uri;}catch{}
        text=MARKDOWN_TEMPLATES.D28.text.replaceAll('{{uri}}',uri||'原页待核')+'\n'+addition;
      }
      savePlan(v,text,2);
    }}>追加到维护稿</button>
    <small>首次起草以当前附件首页作测试地址，按实际引文改写。</small>
  </div>;
  return markdown(v);
}
