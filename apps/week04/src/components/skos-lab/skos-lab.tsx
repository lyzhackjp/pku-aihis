// 候选，未经教师确认。词表、编辑稿与关系图共用一次解析。
import {splitCode,relations,nextRelation} from '../../lib/continuity';
import {parts} from '../../lib/opening';
import {Component,Fragment,h,State,Element,Prop,Watch,Method} from '@stencil/core';
import {downloadBytes} from '../shared/download';
import {VOCABULARY_KEY,loadVocabularies,addVocabulary,VocabularyStore} from '../../lib/skos-datasets';
@Component({tag:'skos-lab',styleUrl:'skos-lab.css',shadow:false})
export class SkosLab {
 @Element() el:HTMLElement;@Prop() active=false;
 @State() mode='ideas';@State() text='';@State() message='正在载入历史词表…';@State() error='';@State() model:any;@State() edge=0;
 @State() vocabularies:VocabularyStore;@State() language='zh';@State() filters={hierarchy:true,associative:true,lexical:false,names:false};
 private tools:any;private graph:any;private template='';private timer:any;private version=0;private initializing=false;
 @Watch('active') activate(){if(this.active){void this.init();requestAnimationFrame(()=>this.mount());}else this.graph?.stop();}
 componentDidLoad(){if(this.active)void this.init();}
 disconnectedCallback(){clearTimeout(this.timer);this.graph?.destroy();}
 private async init(){if(this.tools||this.initializing)return;this.initializing=true;try{const url=new URL('assets/skos/tools.mjs',document.baseURI).href;this.tools=await import(/* webpackIgnore: true */url);this.template=await fetch('assets/skos/history.ttl').then(r=>r.text());this.vocabularies=loadVocabularies(this.template,localStorage.getItem(VOCABULARY_KEY),localStorage.getItem('week04-skos-history'));this.resetView();this.persist();await this.parse();this.mount();}catch(e){this.error=e.message;}finally{this.initializing=false;}}
 private get current(){return this.vocabularies?.entries.find(v=>v.id===this.vocabularies.active);}
 private persist(){localStorage.setItem(VOCABULARY_KEY,JSON.stringify(this.vocabularies));}
 private async selectVocabulary(id:string){clearTimeout(this.timer);this.version++;this.graph?.destroy();this.graph=null;this.vocabularies={...this.vocabularies,active:id};this.resetView();this.model=null;this.edge=0;this.picked='';this.error='';this.message='正在解析…';this.persist();await this.parse();this.mount();}
 private async importVocabulary(file:File){try{if(file.size>2000000)throw Error('词表超过2MB，请拆分');const text=await file.text();await this.tools.parseTurtle(text);this.vocabularies=addVocabulary(this.vocabularies,text,file.name.replace(/\.ttl$/i,''));await this.selectVocabulary(this.vocabularies.active);}catch(e){this.fileError='导入失败，保留原词表。'+parts(e.message,48)[0];}}
 private change=(text:string)=>{this.version++;this.model=null;this.text=text;this.vocabularies={...this.vocabularies,entries:this.vocabularies.entries.map(v=>v.id===this.vocabularies.active?{...v,text}:v)};this.persist();this.error='';this.message='正在解析…';clearTimeout(this.timer);this.timer=setTimeout(()=>void this.parse(),220);};
 private async parse(){const version=++this.version;try{const model=await this.tools.parseTurtle(this.text);if(version!==this.version)return;this.edge=0;this.picked='';this.model=model;this.error='';this.message=`${model.schemes} 个体系 · ${model.concepts} 个概念 · ${model.labels} 个标签 · ${model.triples} 条 RDF 陈述`;if(this.mode==='graph')requestAnimationFrame(()=>this.mountGraph());}catch(e){if(version===this.version){this.model=null;this.error=e.message;this.message='请修正 Turtle 后再预览';}}}
 private switchMode(mode:string){this.mode=mode;this.edge=0;this.picked='';requestAnimationFrame(()=>this.mount());}
 componentDidRender(){if(this.active)this.mount();}
 private mount(){if(!this.tools)return;if(this.mode==='graph'&&this.model&&!this.error){if(!this.graph)this.mountGraph();this.highlight();}else if(this.mode!=='graph'||this.error){this.graph?.destroy();this.graph=null;}}
 @State() picked='';
 private get statements(){return relations(this.model,this.filters,this.language);}
 private chooseNode(id:string){
   const rows=this.statements;
   this.edge=nextRelation(rows,id,this.edge);
   this.picked=id;
 }
 private highlight(){
   if(!this.graph)return;
   const row=this.statements[this.edge];
   for(const n of this.el.querySelectorAll<SVGGElement>('.skos-node')){
     const id=n.dataset.id;
     n.classList.toggle('ct-end',id===row?.from.id||id===row?.to.id);
     n.setAttribute('aria-pressed',String(id===this.picked));
   }
   for(const l of this.el.querySelectorAll<SVGLineElement>('.skos-edge')){
     const i=Number(l.dataset.order),link=this.resourceLinks[i];
     // A single D3 line may stand for reciprocal statements. Follow the selected predicate.
     const chosen=!!row&&link?.predicates.includes(row.predicate)&&
       ((link.source===row.from.id&&link.target===row.to.id)||(link.source===row.to.id&&link.target===row.from.id));
     l.classList.toggle('ct-chosen',chosen);
     const arrow='url(#skos-arrow-'+link.category+')';
     l.setAttribute('marker-start',chosen&&(link.symmetric||link.target===row.from.id)?arrow:'none');
     l.setAttribute('marker-end',chosen&&(link.symmetric||link.source===row.from.id)?arrow:'none');
   }
 }
 private resourceLinks:any[]=[];
 private mountGraph(){
   const host=this.el.querySelector<HTMLElement>('.skos-graph');
   if(!host||!this.model||this.error||!this.model.nodes.length)return;
   this.graph?.destroy();
   // Keep literals in a dedicated reading line so changing language never moves a concept.
   const nodes=this.model.nodes.filter(n=>n.type!=='Literal');
   this.resourceLinks=this.model.links.filter(l=>l.category!=='lexical');
   this.graph=this.tools.createGraph(host,{nodes,links:this.resourceLinks},()=>{});
   this.graph.stop();
   host.querySelector('svg')?.setAttribute('role','group');
   this.graph.filter({...this.filters,names:false});
   host.querySelectorAll<SVGLineElement>('.skos-edge').forEach((line,i)=>line.dataset.order=String(i));
   host.querySelectorAll<SVGGElement>('.skos-node').forEach(n=>{
     // Offset the scheme above its node, leaving the concept names on the lower row.
     const label=n.querySelector('text'),scheme=n.classList.contains('Scheme');
     label.setAttribute('dy',scheme?'-32':'41');
     if(scheme)label.setAttribute('dx','-18');
     const select=()=>this.chooseNode(n.dataset.id);
     n.addEventListener('click',select);
     n.addEventListener('keydown',e=>{
       if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();select();}
     });
   });
   this.highlight();
 }
 @Method() async getModel(){return this.model;}
 @Method() async getGraph(){return this.graph?.snapshot();}
 private toggle(key:string,value:boolean){
   this.filters={...this.filters,[key]:value};
   if(key==='names')return;
   this.graph?.filter({...this.filters,names:false});
   this.seek(key,value);
 }
 private seek(key:string,value:boolean){
   this.picked='';
   const rows=this.statements;
   const i=rows.findIndex(r=>r.category===(value?key:'associative')&&(key!=='lexical'||this.language==='zh'||r.to.language!=='zh'));
   this.edge=Math.max(0,i);
 }
 @State() fileError='';
 @State() subject='';
 @State() label=0;
 @State() note=0;
 @State() pos=0;
 @State() chunk=0;
 @State() rows:string[]=[];
 private resetView(){
   this.fileError='';this.subject='';this.label=this.pos=this.note=this.chunk=0;
   this.text=this.current.text;this.rows=splitCode(this.text);
 }
 private ideas(){
   const nodes=this.model.nodes.filter(n=>n.type==='Concept');
   const node=nodes.find(n=>n.id===this.subject)||nodes.find(n=>n.labels.some(l=>l.property==='altLabel'))||nodes[0];
   if(!node)return <p>没有声明概念，先在编辑页补入 skos:Concept。</p>;
   const tags=node.labels.filter(l=>l.property==='altLabel');
   const j=Math.min(this.label,tags.length-1);
   const note=node.notes.find(n=>n.property==='scopeNote');
   const details=[['范围注',note?.value||'本词表未写范围注，请核用法。'],['概念 URI',node.id],
     ...node.labels.map(l=>[l.property+' · '+(l.language||'未标语言'),l.value]),
     ...node.notes.map(n=>[n.property,n.value])];
   const i=Math.min(this.note,details.length-1);
   const lines=parts(details[i][1],90),k=Math.min(this.chunk,lines.length-1);
   return <div class="id-stack">
     <div class="op-line"><b>检索归到哪里？</b>
       <select aria-label="选择概念" onChange={(e:any)=>{this.subject=e.target.value;this.label=this.note=this.chunk=0;}}>
         {nodes.map(n=><option value={n.id} selected={n.id===node.id}>{n.name}</option>)}</select></div>
     <div class="op-pair" aria-live="polite">
       <div><small>史料用语 · 异称</small>
         {tags.length?<select aria-label="选择异称" onChange={(e:any)=>{this.label=+e.target.value;this.note=this.chunk=0;}}>
           {tags.map((l,t)=><option selected={t===j} value={t}>{l.value}</option>)}</select>:<p>未列异称</p>}
       </div>
       <div><small>同一概念</small><p>{node.name}</p></div>
     </div>
     <small>标识　{node.compact}</small>
     <div class="op-line"><select aria-label="查看属性" onChange={(e:any)=>{this.note=+e.target.value;this.chunk=0;}}>
       {details.map(([key],t)=><option selected={i===t} value={t}>{key}</option>)}</select>
       {lines.length>1&&<button onClick={()=>this.chunk=(k+1)%lines.length}>续读 {k+1}/{lines.length}</button>}</div>
     <p aria-live="polite">{i===0&&j>=0?'“'+tags[j].value+'” → '+node.name+'。':''}{lines[k]}</p>
   </div>;
 }
 private code(){
   const i=this.pos;
   const update=(value:string)=>{this.rows=this.rows.map((r,k)=>k===i?value:r);this.change(this.rows.join(''));};
   const jump=(n:number)=>{this.pos=n;};
   return <div class="id-stack">
     <div class="op-line"><button disabled={!i} onClick={()=>jump(i-1)}>上一段</button>
       <select aria-label="定位 Turtle 段" onChange={(e:any)=>jump(+e.target.value)}>
         {this.rows.map((s,j)=><option selected={i===j} value={j}>{j+1} · {parts(s,35)[0]||'空行'}</option>)}</select>
       <button disabled={i+1===this.rows.length} onClick={()=>jump(i+1)}>下一段</button></div>
     <textarea spellcheck={false} aria-label="Turtle 词表" value={this.rows[i]}
       onInput={(e:any)=>update(e.target.value)}
       onBlur={()=>{const rows=splitCode(this.rows[i]);if(rows.length>1)this.rows=[...this.rows.slice(0,i),...rows,...this.rows.slice(i+1)];}}/>
     <div class="op-line"><small>整份解析 · 本机草稿</small><button onClick={()=>{
       if(confirm('用所选词表原稿替换本机编辑稿？')){this.change(this.current.original);this.resetView();}
     }}>恢复原稿</button></div>
   </div>;
 }
 private drawing(){
   const rows=this.statements,current=rows[this.edge];
   const empty=this.model.nodes.find(n=>n.id===this.picked);
   const change=(i:number)=>{this.edge=i;this.picked='';};
   return <div class="ct-drawing">
     <div class="ct-filters">{[['hierarchy','上下位'],['associative','关联'],['lexical','标签'],['names','关系名']].map(([key,label])=>
       <button aria-pressed={String(this.filters[key])} onClick={()=>this.toggle(key,!this.filters[key])}>{label}</button>)}
       <select aria-label="图中标签语言" onChange={(e:any)=>{this.language=e.target.value;this.filters={...this.filters,lexical:true};this.seek('lexical',true);}}>
         <option value="zh" selected={this.language==='zh'}>中文</option><option value="all" selected={this.language==='all'}>全部语言</option></select>
       <button onClick={()=>this.mountGraph()}>适应画布</button></div>
     <div class="skos-graph">{!this.model.nodes.length&&<p>先声明概念，再检查关系。</p>}</div>
     <div class="ct-triple" aria-live="polite">
       {current?<Fragment>
         <b>{current.from.name}</b>
         <span>{current.predicate==='skos:related'?'↔':'→'} {current.meaning}
           {this.filters.names&&<code>{current.predicate}</code>}</span>
         <b>{current.to.name}</b>
       </Fragment>:<span>{empty?.name} 暂无符合条件的关系</span>}
     </div>
     <div class="op-line">
       <small>点选节点。远近不表示影响大小。</small>
       {rows.length>0&&<button onClick={()=>change((this.edge+1)%rows.length)}>换一条 {this.edge+1}/{rows.length}</button>}
     </div>
   </div>;
 }
 render(){
   const invalid=this.error?'解析失败 · '+parts(this.error,62)[0]:'';
   return <section class="rec-work id-work rd-work ct-skos" aria-label="SKOS 历史词表实验">
     <nav aria-label="观察步骤">{[['ideas','基本思想'],['code','编辑词表'],['graph','关系图'],['file','换词表']].map(([id,label],i)=>
       <button aria-pressed={String(this.mode===id)} onClick={()=>this.switchMode(id)}><small>0{i+1}</small><b>{label}</b></button>)}</nav>
     <section class="op-pane" key={this.mode}>
       {this.vocabularies&&(this.mode==='file'?<div class="id-stack">
         <h2>当前使用哪一份词表？</h2>
         <select aria-label="选择词表" onChange={(e:any)=>void this.selectVocabulary(e.target.value)}>
           {this.vocabularies.entries.map(v=><option value={v.id} selected={v.id===this.vocabularies.active}>{v.name}</option>)}</select>
         <label>另导入本地 .ttl<input type="file" aria-label="导入词表" accept=".ttl,.txt,text/turtle" onChange={(e:any)=>{
           const f=e.target.files?.[0];e.target.value='';if(f)void this.importVocabulary(f);
         }}/></label>
         <button onClick={()=>downloadBytes(new TextEncoder().encode(this.text),this.current.name+'.ttl','text/turtle')}>下载当前稿 .ttl</button>
         {this.fileError&&<small role="alert">{this.fileError}</small>}
       </div>:this.mode==='code'?this.code():this.model?(this.mode==='ideas'?this.ideas():this.drawing()):
         <p>{invalid?'请在编辑页修正当前稿，再看图。':'正在解析…'}</p>)}
       <small role={invalid?'alert':'status'}>{invalid||this.message}</small>
     </section>
   </section>;
 }
}
