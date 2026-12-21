// 候选，未经教师确认。只操作当前书库，示意操作不更改原件。
import {h} from '@stencil/core';
import {cases,tools,stages,probe,evidence,editUri,deriveNote,noteSections,memberships} from '../../lib/identity';
import {parts} from '../../lib/opening';
import {patchouliSession} from '../../lib/patchouli-session';
import {addressProblem} from '../../lib/records';
import {selectItem} from '../../lib/research-context';
import {CSL_STYLES,loadCslStyle} from '../../lib/styles';
import {displayCreator} from '../../lib/creator-name';
import {resolveUri} from '../shared/uri';
import {downloadBytes} from '../shared/download';
import type {Library} from '../../lib/library';

const noteKey='week04-markdown-D11';
export const startLab=()=>({
  example:0,tool:0,term:'subaltern',before:null as ReturnType<typeof probe>,after:null as ReturnType<typeof probe>,
  detail:0,part:0,preview:0,notice:'',failed:false,busy:false,old:false,
  draft:null as string[],draftPage:0,link:0,style:'mla',locale:'en-US',output:'',renderKey:'',prior:'',last:'',
  field:'title',chapter:1,block:0,sample:'',input:'',answer:null as ReturnType<typeof resolveUri>,tried:false,
  collection:'',tag:'',name:'',member:0,progress:'',progressId:''
});
type Lab=ReturnType<typeof startLab>;
type View={
  lib:Library,item:any,doc:any,lesson:string,step:number,s:Lab,
  set:(delta:Partial<Lab>)=>void,go:(step:number)=>void,chooser:any,
  open:(doc:any,page:number,rev?:string,uri?:string)=>void
};
const tabs=(names:string[],i:number,pick:(i:number)=>void,label:string)=>
  <div class="op-choices" role="group" aria-label={label}>{names.map((n,k)=>
    <button aria-pressed={String(k===i)} onClick={()=>pick(k)}>{n}</button>)}</div>;
function pair(a:string,b:string,x:string,y:string){
  return <div class="op-pair"><div><small>{a}</small><p>{x}</p></div><div><small>{b}</small><p>{y}</p></div></div>;
}
function pageText(text:string,index:number,change:(i:number)=>void,max=124){
  const rows=parts(text,max),j=Math.min(index,rows.length-1);
  return <div class="id-read"><p>{rows[j]}</p>{rows.length>1&&
    <button onClick={()=>change((j+1)%rows.length)}>续读 {j+1}/{rows.length}</button>}</div>;
}
function openAddress(v:View,uri:string){
  const r=resolveUri(v.lib,uri);
  if(r.error||r.kind!=='texts')return v.set({failed:true,notice:'地址与当前库不符，请核对文档、页和修订。'});
  const doc=v.lib.rows('select * from document_instances where document_instance_id=?',[new URL(uri).pathname.split('/')[1]])[0];
  if(!v.lib.files[doc?.file_asset_id])return v.set({failed:true,notice:'地址有效，原件未绑定。'});
  v.open(doc,r.pageIndex,r.revisionId,uri);
}
function original(v:View){
  return <button class="op-source" disabled={!v.lib.files[v.doc?.file_asset_id]} onClick={()=>v.open(v.doc,1)}>核对首页</button>;
}
function identity(v:View){
  const {s,set,step,lib}=v;
  const c=cases[s.example],t=tools[s.tool];
  if(!step)return <div class="id-stack">
    <h2>换了文件，哪一层要另记？</h2>
    {tabs(cases.map(v=>v[0]),s.example,example=>set({example}),'选择变化')}
    <div class="id-layers">{['题录','文档实例','PDF 字节','正文修订'].map((name,j)=>
      <div class={{different:['另建','不同','新增'].includes(c[j+1])}}><small>{name}</small><strong>{c[j+1]}</strong></div>)}</div>
    <p>{c[5]}</p><small>教学假设 · 文件指纹用来核对字节，版本与真伪须另查。</small>
  </div>;
  if(step===1)return <div class="id-stack">{v.chooser}
    {tabs(tools.map(v=>v[0]),s.tool,tool=>set({tool}),'工具视角')}
    <h2>{t[1]}</h2><p>{t[2]}</p>{original(v)}
    <small>同一篇文献的四种组织示意。首页取自当前附件。</small>
  </div>;
  const check=async(rebuild:boolean)=>{
    set({busy:true,failed:false,notice:'',before:null,after:null,old:false,part:0});
    let changed=false;
    try{
      const before=probe(lib,s.term);
      if(!rebuild){set({before});return;}
      const ids=lib.rows('select document_instance_id from document_instances');
      await lib.mutate(()=>{for(const doc of ids)lib.reindex(doc.document_instance_id);});
      changed=true;
      set({before,after:probe(lib,s.term,before.row?.unit_id)});
    }catch{set({failed:true,notice:changed?'索引已重建，对账未完成。请重新读表。':'未完成操作，请检查当前库的全文索引。'});}
    finally{set({busy:false});}
  };
  const a=s.before,b=s.after;
  if(step===2)return <div class="id-stack">
    <div class="op-line"><label>词项</label><select aria-label="探查词项" disabled={s.busy} onChange={(e:any)=>set({term:e.target.value,before:null,after:null,old:false,notice:''})}>
      {['subaltern','history','women','genai','zzzznone999'].map(w=><option selected={s.term===w}>{w}</option>)}</select>
      <button disabled={s.busy} onClick={()=>void check(false)}>读表</button></div>
    {a?<div class="id-stats">{[['当前单元',a.total,b?.total],['命中行',a.hits,b?.hits],['FTS 行号',a.row?.rowid,b?.row?.rowid]].map(([k,x,y])=>
      <div><small>{k}</small><strong>{x??'无'}</strong><span>→</span><strong>{b?y??'无':'待重建'}</strong></div>)}</div>:
      <p>先读当前索引，再从已提交的正文重建。比较同一命中块的行号。</p>}
    <div class="op-line"><button class="op-source" disabled={s.busy||!a} onClick={()=>void check(true)}>{s.busy?'处理中…':'重建派生层（reindex）'}</button>
      {a&&<button disabled={s.busy} onClick={()=>v.go(3)}>查看映射</button>}</div>
    <small>{b?(a.records===b.records&&a.revisions===b.revisions?'前后题名、标签、条目笔记和已提交修订 ID 相同。':'记录有差异，须查明原因。'):'全库操作 · 从当前修订重建检索单元和行映射。'}</small>
  </div>;
  const row=(s.old||!b?a:b)?.row;
  if(!row)return <div class="id-stack"><p>{a?'本次未查到对应单元，可换词再读。':'先到索引对账读取一个词项。'}</p><button onClick={()=>v.go(2)}>回到对账</button></div>;
  const pos=row.resolved_text.toLowerCase().indexOf(row.term);
  return <div class="id-stack">
    {b&&tabs(['重建前','重建后'],s.old?0:1,i=>set({old:!i}),'索引快照')}
    <div class="id-join"><div><small>倒排 · doc</small><b>{row.doc}</b></div><span>＝</span><div><small>内容 · rowid</small><b>{row.rowid}</b></div><span>＝</span><div><small>fts_row_id</small><b>{row.fts_row_id}</b></div></div>
    <p><mark>{row.term}</mark> · {row.col} · 第 {row.offset+1} 个词项</p>
    <p class="rec-value">{pos<0?row.resolved_text.slice(0,60):<span>{row.resolved_text.slice(Math.max(0,pos-24),pos)}<mark>{row.term}</mark>{row.resolved_text.slice(pos+row.term.length,pos+35)}</span>}</p>
    <small>映射到单元 · {row.unit_id}</small>
    <button onClick={()=>openAddress(v,evidence(row))}>核对原页 · PDF {row.page}</button>
  </div>;
}
function addressAt(lib:Library,doc:any,page:number){
  if(!doc)return [];
  const p=lib.pages(doc.document_instance_id).find(p=>p.page_index+1===page);
  if(!p)return [];
  const tree=lib.pageTree(p.page_id);
  if(!tree.revision)return [];
  const root='patchouli://texts/'+doc.document_instance_id+'/page-'+page+'.md?rev='+tree.revision.tree_revision_id;
  return [root,...lib.ordered(tree.boxes).filter(b=>!b.suppressed&&lib.boxText(b).trim()).map(b=>root+'&box='+b.box_id)];
}
function source(v:View){
  const {item,doc,step,s,set,lib}=v;
  if(!step){
    const authors=lib.csl().find(r=>r.id===item.item_id)?.author||[];
    return <div class="id-stack">{v.chooser}
      {pair('刊名或书名','出版社或机构',item.publication_title||'未著录',item.publisher||'未著录')}
      <small>题录作者 · {authors.length} 位</small>
      {pageText(authors.map(displayCreator).join('、')||'作者待核',s.part,part=>set({part}),86)}
      {original(v)}</div>;
  }
  if(step===1)return <div class="id-stack">{v.chooser}
    <small>当前附件 · {lib.files[doc?.file_asset_id]?'本机已绑定':'未绑定'}</small>
    {pageText(doc?.file_name||doc?.title||'没有附件',s.part,part=>set({part}),90)}
    <p>从哪里取得这份 PDF？</p>
    {pageText(lib.csl().find(r=>r.id===item.item_id)?.URL||item.url||'未著录网址。文件名和书目记录都不足以证明下载渠道。',s.preview,preview=>set({preview}),92)}
    <small>题录网址只作线索。取得渠道与加工过程要分开记录。</small>{original(v)}</div>;
  const saved=localStorage.getItem(noteKey);
  const uri=addressAt(lib,doc,1)[0]||'';
  const draft=s.draft??noteSections(saved??deriveNote(item.title,uri));
  const full=draft.join(''),j=Math.min(s.draftPage,draft.length-1);
  const pick=(i:number)=>set({draftPage:i,notice:''});
  const links=[...full.matchAll(/patchouli:\/\/texts\/[^\s)\]<>]+/g)].map(r=>r[0]);
  const link=links[Math.min(links.length-1,s.link)];
  return <div class="id-stack">
    <div class="op-line"><button disabled={!j} onClick={()=>pick(j-1)}>上段</button><b>衍生说明 {j+1} / {draft.length}</b>
      <button disabled={j>=draft.length-1} onClick={()=>pick(j+1)}>下段</button></div>
    {step===2?<textarea aria-label="编辑衍生说明" value={draft[j]} onInput={(e:any)=>{
      const next=draft.slice();next[j]=e.target.value;
      try{localStorage.setItem(noteKey,next.join(''));set({draft:next,link:0,failed:false,notice:'草稿已存本机。'});}
      catch{set({draft:next,failed:true,notice:'未能保存，请先下载草稿。'});}
    }}/>:<p class="id-note">{draft[j]||'本段为空'}</p>}
    {step===2?<small>全页共用一份 Markdown 草稿。换题录不改写草稿。请记资源、底本、加工和判据。</small>:
      <div class="op-line">
        {link&&<button onClick={()=>openAddress(v,link)}>查原页 {Math.min(s.link+1,links.length)}/{links.length}</button>}
        {links.length>1&&<button onClick={()=>set({link:(s.link+1)%links.length})}>换地址</button>}
        <button onClick={()=>downloadBytes(new TextEncoder().encode(full),'D11.md','text/markdown')}>下载 Markdown</button></div>}
    {step===2&&<button onClick={()=>{set({draft:noteSections(full),draftPage:0,notice:''});v.go(3);}}>分段核读与下载</button>}
  </div>;
}
function citation(v:View){
  const {lib,item,s,set,step}=v;
  const record=lib.csl().find(r=>r.id===item.item_id);
  if(!record)return <p>此题录没有可读的 CSL 数据。</p>;
  const keys=Object.keys(record).filter(k=>record[k]!==undefined);
  const key=keys.includes(s.field)?s.field:'title';
  if(!step)return <div class="id-stack">{v.chooser}
    {tabs(['题名','责任者','年份'],s.detail,detail=>set({detail,part:0}),'看哪一栏')}
    {pair('ISBD · 怎样描述','MARC21 · 怎样编码',['正题名与副题名','斜线引出责任说明','描述中的出版时间'][s.detail],
      ['245 $a 与 $b','245 $c 责任说明','264 的 $c 可记出版日期'][s.detail])}
    <small>CSL 数据 · {['title','author','issued'][s.detail]}</small>
    {pageText([record.title,record.author?.map(displayCreator).join('、'),JSON.stringify(record.issued)][s.detail]||'待核',s.part,part=>set({part}),92)}
    <small>按讲义对照字段职责。责任说明和规范姓名可能不同，论文年份也要核对。</small></div>;
  if(step===2)return <div class="id-stack">{v.chooser}
    <div class="op-line"><b>CSL JSON</b><select aria-label="结构字段" onChange={(e:any)=>set({field:e.target.value,part:0})}>
      {keys.map(k=><option selected={k===key}>{k}</option>)}</select></div>
    {pageText(JSON.stringify(record[key]),s.part,part=>set({part}),152)}
    <small>id 只在当前库标识题录。page 原样取自著录，引用某一页还要另记位置。</small>
    <div class="op-line">{original(v)}<button onClick={()=>downloadBytes(new TextEncoder().encode(JSON.stringify([record],null,2)),'record.json','application/json')}>下载 CSL JSON</button></div>
  </div>;
  const data=JSON.stringify([record]);
  const render=async(style=s.style,locale=s.locale)=>{
    if(s.busy)return;
    set({busy:true,style,locale,failed:false,notice:'',part:0,preview:0});
    try{
      const xml=await loadCslStyle(style);
      const output=await window.DotNet.invokeMethodAsync('CoreProbe','RenderCsl',xml,data,locale);
      if(!output?.trim())throw Error('empty');
      set({output,renderKey:data,prior:s.renderKey===data?s.output:'',last:s.style+' · '+s.locale});
    }catch{set({output:'',renderKey:'',prior:'',failed:true,notice:'未能渲染，请核查题录和样式文件后重试。'});}
    finally{set({busy:false});}
  };
  const choice=CSL_STYLES.find(r=>r.id===s.style);
  return <div class="id-stack id-citation">
    {v.chooser}
    <div class="op-line">
      <select aria-label="选择样式" disabled={s.busy} onChange={(e:any)=>void render(e.target.value,s.locale)}>
        {CSL_STYLES.map(r=><option value={r.id} selected={r.id===s.style}>{r.id==='chicago'?'Chicago 18':r.label}</option>)}</select>
      <select aria-label="语言环境" disabled={s.busy} onChange={(e:any)=>void render(s.style,e.target.value)}>
        {['en-US','zh-CN'].map(l=><option selected={s.locale===l}>{l}</option>)}</select>
      <button class="op-source" disabled={s.busy} onClick={()=>void render()}>渲染</button></div>
    <div class="id-cites" aria-live="polite">{s.busy?'本机渲染中…':s.renderKey!==data?'选择样式或点击渲染。再改一个条件，对照两次输出。':
      [s.prior,s.output].map((line,i)=>line?<div><small>{i?'本次 · '+s.style+' · '+s.locale:'上次 · '+s.last}</small>
        {pageText(line,i?s.part:s.preview,k=>set(i?{part:k}:{preview:k}),108)}</div>:null)}</div>
    <div class="op-line"><small>{s.style==='chicago'?'Chicago 第18版 · 注释与书目':'语言规则由样式决定，显示可能相同。'}</small>
      <a href={'assets/csl/'+choice.id+'.csl'} download>下载样式</a></div>
  </div>;
}
function addresses(v:View){
  const {lib,doc,s,set,step}=v;
  const uris=addressAt(lib,doc,s.chapter),selected=uris[Math.min(s.block,uris.length-1)]||'';
  const clear={sample:'',answer:null,tried:false,notice:'',failed:false};
  const parse=(input:string)=>{
    const value=input.trim();
    const issue=addressProblem(value);
    const answer=issue?null:resolveUri(lib,value);
    set({input,answer,tried:true,failed:!!issue,notice:issue,sample:answer&&!answer.error?value:s.sample});
  };
  const r=s.answer;
  if(!step){
    const length=doc?lib.pages(doc.document_instance_id).length:0;
    return <div class="id-stack">{v.chooser}
      <div class="op-line"><label>PDF 序 <input type="number" min={1} max={length||1} disabled={!length} aria-label="选择页序" value={s.chapter}
        onChange={(e:any)=>{const chapter=Math.min(length,Math.max(1,Math.trunc(+e.target.value)||1));set({chapter,block:0,...clear,input:''});e.target.value=chapter;}}/></label>
        <select aria-label="选文本块" disabled={!uris.length} onChange={(e:any)=>set({block:+e.target.value,...clear,input:''})}>
          {uris.map((u,i)=><option selected={u===selected} value={i}>{i?'第 '+i+' 块':'整页'}</option>)}</select></div>
      <code class="op-uri">{selected||'此页没有可用的正文修订，可换页或粘贴其他地址。'}</code>
      <button class="op-source" disabled={!selected} onClick={()=>{set({input:selected,...clear,sample:selected});v.go(1);}}>带入地址</button>
      <small>texts 是当前库的正文入口。调整收藏位置时，文档 ID 无须随之改变。</small></div>;
  }
  if(step===1)return <div class="id-stack">
    <div class="op-line"><b>正文地址</b><button disabled={!s.sample&&!selected} onClick={()=>set({input:s.sample||selected,...clear,sample:s.sample||selected})}>恢复所选地址</button></div>
    <textarea aria-label="输入证据地址" value={s.input} onInput={(e:any)=>set({input:e.target.value,...clear,sample:s.sample})}/>
    <div class="op-choices">{['doc','rev','box'].map(k=><button disabled={!s.sample&&!selected} onClick={()=>parse(editUri(s.sample||selected,k))}>试错 {k}</button>)}</div>
    <div class="op-line"><button class="op-source" onClick={()=>parse(s.input)}>解析</button>
      <button disabled={!r||!!r.error} onClick={()=>v.go(2)}>查看定位</button></div>
    {r?<div class="id-trace" role={r.error?'alert':'status'}>{r.steps.map(t=><span>{t.level}{t.ok?' ✓':' 失配'}</span>)}</div>:
      !s.tried&&<small>可粘贴检索命中的地址。试错按钮只改所选样本的一个字段。</small>}
    {r?.error&&<small>此处停止。请核对{r.steps.at(-1).level}是否属于前一级，再恢复地址解析。</small>}</div>;
  if(!r||r.error)return <div class="id-stack"><p>尚无有效地址。请先逐级解析。</p><button onClick={()=>v.go(1)}>回到输入</button></div>;
  const id=new URL(r.uri).pathname.split('/')[1];
  return <div class="id-stack">
    <dl class="rec-path">{[['文档',id],['PDF 序',r.pageIndex],['修订',r.revisionId],['文本块',r.boxId||'整页']].map(([k,x])=><div><dt>{k}</dt><dd>{x}</dd></div>)}</dl>
    <div class="op-line"><button class="op-source" onClick={()=>openAddress(v,r.uri)}>核对原页 · PDF {r.pageIndex}</button>
      <button onClick={async()=>{try{await navigator.clipboard.writeText(r.uri);set({failed:false,notice:'已复制完整地址。'});}
        catch{set({failed:true,notice:'请回到逐级解析，选中地址手工复制。'});}}}>复制地址</button></div>
    <small>可定位到工作文字。印刷页码和引文含义要回原页核实。</small></div>;
}
function organize(v:View){
  const {item,lib,s,set,step}=v;
  const collections=lib.collections().map(c=>[c.collection_id,c.name]);
  const tags=lib.rows('select distinct t.tag from item_tag_memberships t join items i using(item_id) where t.is_active=1 and i.deleted_at is null and i.merged_into_item_id is null order by t.tag').map(t=>[t.tag,t.tag]);
  const col=collections.some(r=>r[0]===s.collection)?s.collection:'';
  const tag=tags.some(r=>r[0]===s.tag)?s.tag:'';
  const choose=(isTag:boolean)=><select aria-label={isTag?'选择标签':'选择集合'} disabled={s.busy} onChange={(e:any)=>set({[isTag?'tag':'collection']:e.target.value,member:0,notice:''})}>
    <option value="" selected={!(isTag?tag:col)}>{isTag?'全部标签':'全部集合'}</option>
    {(isTag?tags:collections).map(([id,name])=><option value={id} selected={id===(isTag?tag:col)}>{name}</option>)}</select>;
  const matches=memberships(lib,step===1?'':col,step===0?'':tag);
  const included=matches.some(r=>r.item_id===item.item_id);
  const run=async(fn:()=>Promise<Partial<Lab>>)=>{
    if(s.busy)return;
    set({busy:true,notice:'',failed:false});
    try{set({...await fn(),name:'',member:0,part:0});}
    catch{set({failed:true,notice:'未能完成保存，请检查输入与本机库。'});}
    finally{set({busy:false});}
  };
  const addTag=async(name:string)=>{
    const old=JSON.parse(item.tags_json||'[]');
    if(old.includes(name))return {tag:name,notice:'已有此标签，未重复写入。'};
    const names:string[]=await window.DotNet.invokeMethodAsync('CoreProbe','NormalizeTags',[...old,name]);
    const added=names.find(n=>!old.includes(n));
    if(!added)return {notice:'没有新增标签。请核对写法。'};
    await lib.mutate(()=>lib.run('update items set tags_json=?,updated_at=? where item_id=? and tags_json=?',
      [JSON.stringify(names),new Date().toISOString(),item.item_id,item.tags_json]));
    if(!memberships(lib,'',added).some(r=>r.item_id===item.item_id))throw Error('projection');
    return {tag:added,notice:'已写入题录并核对标签筛选结果。'};
  };
  if(step===3){
    const progress=s.progressId===item.item_id?s.progress:item.status||'';
    return <div class="id-stack">{v.chooser}
      <small>已存进度 · 本次阅读走到了哪里？</small>
      {pageText(item.status||'尚未填写',s.part,part=>set({part}),74)}
      <div class="op-line"><input aria-label="工作进度" disabled={s.busy} value={progress} placeholder="例如，已读摘要" onInput={(e:any)=>set({progress:e.target.value,progressId:item.item_id,notice:''})}/>
        <button disabled={s.busy||patchouliSession(lib.db).drafts.has(item.item_id)||!progress.trim()||progress===item.status} onClick={()=>void run(async()=>{
          await lib.patchItem(item.item_id,{status:progress.trim()});return {progressId:'',notice:'进度已保存。'};})}>保存进度</button></div>
      <small>{patchouliSession(lib.db).drafts.has(item.item_id)?'这条题录有草稿，请先在 D05 保存或撤销。':'进度写入 status，集合与主题标签保持原样。'}</small>{original(v)}</div>;
  }
  const j=Math.min(s.member,matches.length-1),hit=matches[j];
  const isTag=step===1;
  return <div class="id-stack">{v.chooser}
    {step===2?<div class="op-line">{choose(false)}<span>∩</span>{choose(true)}</div>:
      <div class="op-line">{choose(isTag)}
        <button disabled={s.busy||included||!(isTag?tag:col)} onClick={()=>void run(async()=>{
          if(isTag)return addTag(tag);
          await lib.setCollection(item.item_id,col,true);return {notice:'已加入所选集合。'};
        })}>{isTag?'标在此条':'加入集合'}</button></div>}
    {step<2&&<div class="op-line"><input value={s.name} aria-label={isTag?'新标签':'新集合'} disabled={s.busy}
      placeholder={isTag?'输入主题词':'输入集合名'} onInput={(e:any)=>set({name:e.target.value,notice:''})}/>
      <button class="op-source" disabled={!s.name.trim()||s.busy} onClick={()=>void run(async()=>{
        if(isTag)return addTag(s.name.trim());
        const same=collections.find(c=>c[1]===s.name.trim());
        if(same)return {collection:same[0],notice:'已有同名集合，已选中。'};
        return {collection:await lib.createCollection(s.name.trim()),notice:'已建空集合。点击加入集合放入当前题录。'};
      })}>{isTag?'添加标签':'新建集合'}</button></div>}
    <div class="op-line"><b>符合 {matches.length} 条</b><small>{included?'含当前题录':'不含当前题录'}</small>
      {matches.length>1&&<button onClick={()=>set({member:(j+1)%matches.length,part:0})}>换读 {j+1}/{matches.length}</button>}</div>
    {hit?<div class="rec-value">{pageText(hit.title,s.part,part=>set({part}),76)}
      {hit.item_id!==item.item_id&&<button disabled={s.busy} onClick={()=>selectItem(hit.item_id)}>选为当前题录</button>}</div>:
      <p>没有符合条件的题录。请核对归属或放宽条件。</p>}
    <small>{step===0?'按研究任务收在一起，一条题录可以进入多个集合。':isTag?'按标签投影表筛选。换主题，观察哪些题录仍在。':'同时满足两项才会留下。选“全部”可撤掉一个条件。'}</small></div>;
}
export function identityLesson(v:View){
  const {lesson,step,s,set,go,item}=v;
  const i=Number(lesson.slice(1))-10;
  return <div class="rec-work id-work">
    <nav aria-label="观察步骤">{stages[i].map((name,k)=><button aria-pressed={String(k===step)} disabled={s.busy}
      onClick={()=>{set({part:0,preview:0,notice:'',name:''});go(k);}}><small>0{k+1}</small><b>{name}</b></button>)}</nav>
    <section class="op-pane" key={lesson+step} aria-busy={String(s.busy)}>
      {item?[identity,source,citation,addresses,organize][i](v):<p>书库中没有题录，请先导入材料。</p>}
      {s.notice&&<small role={s.failed?'alert':'status'}>{s.notice}</small>}
    </section>
  </div>;
}
