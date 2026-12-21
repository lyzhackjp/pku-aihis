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
import type {Library} from '../../lib/library';
export const readingStart=()=>({
  position:0,kind:0,member:0,filter:'',status:0,period:0,genre:0,topic:0,topics:[...topics],newTopic:'',extra:0,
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
    const text=MARKDOWN_TEMPLATES[lesson].text.replaceAll('{{uri}}',uri||'原页待核');
    try{localStorage.setItem(key,text);set({segments:cutText(text),notice:'已在此浏览器保存。',failure:false});}
    catch{fail(v,'本机存储不可用，未能起草。');}
  };
  if(previous===null&&!s.segments)return <div class="id-stack">
    <h2>{MARKDOWN_TEMPLATES[lesson].title}</h2>{v.chooser}
    <p>{run?'沿用当前冻结范围的第一处地址。':'以当前附件首页起草，若无正文须手动补地址。'}</p>
    <button class="op-source" onClick={start}>从模板起草</button>
    <small>每页一份独立草稿，换题录不会重写。请另存 Markdown。</small></div>;
  const rows=s.segments??cutText(previous||''),full=rows.join('');
  const i=Math.min(s.edit,rows.length-1),links=linksIn(full),a=Math.min(s.address,links.length-1);
  const change=(value:string)=>{
    const segments=[...rows];segments[i]=value;
    try{
      localStorage.setItem(key,segments.join(''));
      window.dispatchEvent(new CustomEvent('week04-markdown-change',{detail:{key,text:segments.join('')}}));
      set({segments,notice:'草稿已存在此浏览器，未写入书库。',failure:false});
    }catch{set({segments,notice:'保存失败，请下载草稿。',failure:true});}
  };
  const preview=previewOnly||s.preview;
  const display=preview?cutText(full):rows;
  const j=Math.min(s.edit,display.length-1);
  const titles=[...full.matchAll(/^## (.+)$/gm)].map(m=>{
    let offset=0;
    const n=rows.findIndex(r=>(offset+=r.length)>m.index);
    return [m[1],n] as const;
  });
  return <div class="id-stack">
    <div class="op-line">{!previewOnly&&<button aria-pressed={String(preview)} onClick={()=>set({preview:!preview,notice:''})}>{preview?'继续写':'预览'}</button>}
      <b>{preview?'核读原稿':'分段编辑'}</b><button onClick={()=>downloadBytes(new TextEncoder().encode(full),lesson+'.md','text/markdown')}>下载 .md</button></div>
    {!preview&&<div class="op-line">
      <select aria-label="按小标题定位" onChange={(e:any)=>set({edit:+e.target.value,notice:''})}>
        <option value="0">回到开头</option>{titles.map(([title,k])=><option value={k}>{title}</option>)}</select>
      <button onClick={()=>set({segments:[...rows,''],edit:rows.length,notice:''})}>另起一段</button></div>}
    {preview?<div class="rd-sheet">{display[j]||'空白段'}</div>:
      <textarea aria-label="Markdown 草稿" value={rows[i]} onInput={(e:any)=>change(e.target.value)}
        onBlur={()=>{const split=cutText(rows[i]);if(split.length>1)set({segments:[...rows.slice(0,i),...split,...rows.slice(i+1)]});}}/>}
    {move(j,display.length,edit=>set({edit,notice:''}))}
    {preview&&links.length>0?<div class="op-line">
      {select(links.map((u,k)=>'出处 '+(k+1)+' · PDF 序 '+(u.match(/page-(\d+)/)?.[1]||'待核')),a,address=>set({address,notice:''}),'草稿出处')}
      <button onClick={()=>open(v,links[a])}>回原页</button></div>:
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
    <div class="op-line"><button onClick={()=>v.go(v.lesson==='D19'?0:2)}>检查范围</button>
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
    <button onClick={()=>v.go(v.lesson==='D19'?0:2)}>选择页段</button></div>;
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
          {v.lesson==='D19'&&<button disabled={!localStorage.getItem('week04-markdown-D19')} onClick={()=>{
            const text=localStorage.getItem('week04-markdown-D19');
            draft(v,run.id,{human:s.human+(s.human?'\n':'')+text,field:0,section:0});
          }}>追加笔记</button>}
          <button class="op-source" disabled={s.busy} onClick={submit}>另存人工版</button>
        </div>
      </div>}
    {v.lesson==='D18'&&<button onClick={()=>v.go(5)}>版本与复核 ↗</button>}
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
    {v.lesson==='D18'&&<button onClick={()=>v.go(4)}>回到核验</button>}
  </div>;
}
export function readingLesson(v:View){
  const {s,step,lesson,lib}=v,index=Number(lesson.slice(1))-15;
  const run=index>=3?activeRun(lib):null;
  const panel=()=>{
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
  return <div class="rec-work id-work rd-work">
    <nav aria-label="观察步骤">{routes[index].map((name,k)=><button aria-pressed={String(k===step||(index===3&&step===5&&k===4))}
      disabled={s.busy} onClick={()=>v.go(k)}><small>0{k+1}</small><b>{name}</b></button>)}</nav>
    <section class="op-pane" key={lesson+step}>
      {v.item||index===1?panel():<p>请先向书库导入题录。</p>}
      {s.notice&&<small role={s.failure?'alert':'status'}>{s.notice}</small>}
    </section></div>;
}
