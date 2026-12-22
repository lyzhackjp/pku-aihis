/* 第五讲 · 从一句回答回到材料。候选，未经教师确认。 */
(() => {
  'use strict';
  const D = window.Deck, E = D.esc, O = window.W5Opening;
  const terms = D.DATA.glossary.categories.flatMap(c => c.terms);
  const prompts = {
    D00:['知识库','出处追溯'], D01:['知识库','查询重写'], D02:['知识库','出处追溯'],
    D06:['语义切分','断句'], D08:['上下文化检索','后期切分'], D09:['按语义单元切分','出处追溯'],
    D10:['知识库','查询重写'], D11:['杰卡德系数','Dice系数','重叠系数'],
    D12:['编辑距离','实体消解'], D13:['查询重写','知识库'], D14:['最小哈希','近似重复','杰卡德系数'],
    D15:['知识库','出处追溯'], D16:['出处追溯','知识库'],
    D17:['出处追溯','知识库'], D18:['知识图谱','社区摘要'], D19:['实体消解','编辑距离'],
    D20:['社区摘要','知识图谱'], D21:['黑板架构','蚁群算法'],
    D22:['查询重写','出处追溯'], D23:['知识库','出处追溯'],
    D24:['递归切分','出处追溯'], D25:['语义切分','知识图谱'],
    D03:['知识库','出处追溯'], D04:['断句','递归切分','按语义单元切分']
  };
  const names = {
    alias:'别称',where:'讲义位置',problem:'要解决的问题',classroom:'课堂用例',
    confusion:'容易混淆之处',history:'史料处理'
  };
  const fields = [
    [['type','条目类型'],['author','责任者'],['title','题名'],['container','所载书名或丛书']],
    [['edition','所用版本'],['basis','底本'],['origin','初刊或首次发表'],['access','获取方式']],
    [['page','印刷页'],['pdfPage','PDF 页序'],['status','核读状态'],['note','备注']]
  ];
  const types = [['chapter','图书章节或篇'],['book','图书'],['article-journal','期刊文章'],['speech','演讲'],['webpage','网页或电子文本']];
  const btn = (action,label,active,extra='') => `<button type="button" data-op="${E(action)}" ${active == null ? '' : `aria-pressed="${active}"`} ${extra}>${label}</button>`;
  const opts = (items,key) => items.map(([v,t]) => `<option value="${E(v)}" ${String(v)===String(key)?'selected':''}>${E(t)}</option>`).join('');
  const sel = (op,label,items,key) => `<select data-op="${op}" aria-label="${label}">${opts(items,key)}</select>`;
  const jump = (id,label) => btn('jump:'+id,label+' ↗');
  const show = (text,n) => [...String(text || '')].length > n ? E([...text].slice(0,n).join(''))+'…' : E(text);
  const plain = str => E(str).replaceAll('\n','↵');
  const parts = (heading,data) => O.divide(data).map((v,i,a) => [heading+(a.length>1 ? ` · ${i+1}/${a.length}` : ''),v]);
  const fit = (v, list) => O.clamp(v,list.length-1);
  const pager = (key,i,n) => `<div class="op-pager">${btn(key+':prev','上一段',null,i?'':'disabled')}<b>${i+1} / ${n}</b>${btn(key+':next','下一段',null,i<n-1?'':'disabled')}</div>`;

  class Opening extends HTMLElement {
    connectedCallback() {
      if (this.started) return;
      this.started=true;
      this.id=this.getAttribute('page-id');
      this.key='rev2/'+this.id;
      this.load();
      this.addEventListener('click',e => {
        const b=e.target.closest('button[data-op]');
        if(b) this.act(b.dataset.op,b);
      });
      this.addEventListener('input',e => {
        const el=e.target;
        if (this.iq) return this.iq.input(el);
        if (el.dataset.bib) {
          this.s.bib[el.dataset.bib]=el.value;
          this.persist();
          this.querySelector('.op-notice').textContent='当前草稿已改动，题录表保持原样。';
        }
        if (el.type==='range') {
          this.s[el.dataset.op]=+el.value;
          this.s.slice=0;
          this.refreshCut();
        }
      });
      this.addEventListener('change',e=>{
        const el=e.target;
        if(this.iq && el.type==='range') return this.iq.change(el);
        if(el.matches('select[data-op]')) this.act(el.dataset.op,el);
        if(el.type==='file' && el.files[0]) this.importFile(el.files[0]);
      });
      this.addEventListener('keydown',e=>{
        if (e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
        const row=e.target.closest('[data-arrows]');
        if (!row || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
        e.stopPropagation(); e.preventDefault();
        const buttons=[...row.querySelectorAll('button[aria-pressed]:not(:disabled)')];
        if (!buttons.includes(e.target)) return;
        const next=buttons[(buttons.indexOf(e.target)+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length];
        next?.focus(); next?.click();
      });
      window.addEventListener('week05-corpus-change',e=>{
        if(e.detail?.restored&&this.id>='D22'){this.iq?.cancel();this.load();}
        else {this.iq?.invalidate();if(e.detail?.restored)this.load();}
        this.render();
      });
      if (this.id < 'D03') this.render();
      else window.W5ServicesReady.then(s=>{this.service=s;this.render();}).catch(()=>{
        this.innerHTML='<p>本机材料库未能打开。请检查浏览器存储权限，再刷新。</p>';
      });
    }
    load() {
      const evidence=window.W5Evidence?.initial[this.id];
      const relations=window.W5Relations?.initial[this.id];
      const closing=window.W5Closing?.initial[this.id];
      const defaults=closing || relations || evidence || window.W5Inquiry?.initial[this.id];
      this.s={tab:0,sub:0,source:'shide',record:this.id==='D04'?'__whole':'S1',
        method:'recursive',size:120,overlap:20,chunkFocus:0,slice:0,bibTab:0,bib:{},bibList:[],
        ...(defaults?{query:'史德與心術',...structuredClone(defaults)}:{}),...D.store.get(this.key,{})};
      const s=this.s;
      if(closing){
        const old=D.store.get(this.key,null);
        if(this.id==='D24'&&old&&!old.mode)this.s.legacyLocal=true;
        this.iq=new window.ClosingLab(this,{btn,sel,parts,show,jump});
      }else if(relations) this.iq=new window.RelationsLab(this,{btn,sel,parts,show,jump});
      else if(evidence) this.iq=new window.EvidenceLab(this,{btn,sel,parts,show,jump});
      else if(defaults) this.iq=new window.InquiryLab(this,{btn,sel,parts,show,jump});
      if (!s.bib || typeof s.bib!=='object') s.bib={};
      if (!Array.isArray(s.bibList)) s.bibList=[];
      if (s.passage && s.edited==null) s.edited=true;
      this.msg='';
    }
    persist() {
      D.store.set(this.key,this.s);
    }
    render(focus) {
      if (this.id>='D03' && !this.service) return;
      const s=this.s;
      const term=terms.find(t=>t.term===s.term);
      const foot=`<section class="op-words"><div data-arrows>${prompts[this.id].map(x=>btn('term:'+x,x,s.term===x)).join('')}</div>
        <div class="op-brief" aria-live="polite">${term?E(term.definition):'点词看简释，再查完整词条。'}</div>
        ${btn('glossary',term?'完整词条':'概念查阅')}</section>`;
      if (this.service) this.mat=O.material(this.service.corpus.sources(),s);
      const main=this.iq ? this.iq.render() : this.id==='D00' ? this.cover() : this.id<'D03' ? this.chapter() :
        this.choose()+(this.id==='D03'?this.catalog():this.experiment());
      this.innerHTML=`<div class="op-page">${main}${this.id==='D25'?'':foot}</div>`;
      if(this.iq) this.iq.after();
      const el=focus && [...this.querySelectorAll('[data-op]')].find(x=>x.dataset.op===focus);
      if(el && !el.disabled) el.focus({preventScroll:true});
    }
    cover() {
      const f=+this.s.word||0;
      return `<div class="op-cover"><div><p class="op-kicker">第五讲　 /　 论有所据</p>
        <h1>知识库检索<br>与有依据的生成</h1><p>史料怎样约束叙述者？</p></div>
        <article><p class="op-kicker">待检验的回答　·　教学构造</p>
        <h2>章學誠、阿克顿与森鴎外${btn('word:0','都认为',!f)}，历史叙述必须${btn('word:1','完全服从',!!f)}史料。</h2>
        <p aria-live="polite">${f?'原文说的是尊重史料，还是连叙述的余地也排除了？':'如果只找到了两位作者的原文，能把第三位也算进去吗？'}</p>
        <div class="op-line">${jump('D02','逐项检查')}${jump('D24','贯穿练习入口')}</div></article></div>`;
    }
    chapter() {
      const s=this.s, first=this.id==='D01', a=window.W5_CHAPTERS[this.id].stages;
      const i=fit(s.tab,a), st=a[i], j=fit(s.sub,st.subs), sub=st.subs[j];
      this.stage=st; this.sub=sub;
      const labels=first ? ['朴素 RAG','高级 RAG','模块化 RAG','智能体的基础设施'] : a.map(x=>x.name.slice(2));
      const phases=first ? [['索引','检索','生成'],['改写','检索','重排','生成'],['索引模块','检索模块','生成模块'],['提出问题','选择工具','核查结果']] :
        [['所收版本','所收范围'],['片段','相邻语境'],['取回','进入','使用'],['原文','逐句判断','整体概括']];
      const highlights=first?[[0,1,2],[0,2],[1,0],[1,2]]:[[0,1],[0,1],[1,2],[1,2]];
      return `<div class="op-steps" data-arrows>${labels.map((x,k)=>btn('tab:'+k,`<small>0${k+1}</small>${x}`,i===k,`data-stage="${k}"`)).join('')}</div>
        <div class="op-study">
        <section><p class="op-kicker">${first?(i===3?'第四阶段 · 助教概括':'前三阶段 · 据 Gao 等综述'):'教学构造 · 核查“都认为”“完全服从”'}</p>
        <h2>${E(st.short)}${first?'':'？'}</h2>
        <div class="op-diagram">${phases[i].map((x,k)=>`<span class="${highlights[i][j]===k?'lit':''}">${x}</span>`).join('<b>→</b>')}</div>
        <div class="op-line" data-arrows>${st.subs.map((x,k)=>btn('sub:'+k,E(x.name),j===k)).join('')}</div></section>
        <article><p class="op-kicker">${E(sub.name)}　 /　 本讲例子</p><p class="op-example">${E(sub.example)}</p>
        <p>${E(sub.explain)}</p><div class="op-line">${btn('read',first?'讲义与论文':'讲义原句')}${sub.links.map(([id,t])=>jump(id,id+' '+E(t))).join('')}</div></article></div>`;
    }
    choose() {
      const {list,all,group,rows}=this.mat;
      const src=group.length===1?group[0].key : !this.s.sourceKey && this.s.source==='all'?'all':'';
      const rec=this.s.record==='__whole'?'__whole':rows[0]?.uid || '';
      return `<div class="op-choice">${sel('source','材料',[
        ...(!src?[['','材料已失效，重选']]:[]),['all','全部材料'],
        ...list.map(o=>[o.key,`${o.m.private?'本机 '+o.m.projectId+' · ':''}${o.m.author||'待查'} · ${o.m.title}`])],src)}
        ${sel('record','片段',[...(!rec?[['','请重选片段']]:[]),['__whole',`合读 ${all.length} 段`],...all.map(x=>[x.uid,x.r.id+' · '+(O.position(x).locator||x.m.title)])],rec)}
        ${btn('original','核对原文',null,rows.length?'':'disabled')}${btn('import','导入本机材料')}</div>`;
    }
    catalog() {
      const {rows}=this.mat, s=this.s, r=rows[0], b=s.bib;
      const i=fit(s.bibTab,fields), single=rows.length===1, a=single?O.identity(r):null;
      const basis=single && !r.m.private ? {shide:'维基文库',ogai:'青空文库',acton:'Project Gutenberg'}[r.m.id] : '';
      return `<div class="op-study op-bib"><section>
        <p class="op-kicker">${basis?'讲义用'+basis+'　 /　 以下按演示材料定位':'所选材料　 /　 版本与位置'}</p>
        ${single?`<h2>${E(r.r.id)}　${show(a.title,40)}</h2><p>${show(a.edition,58)}</p>
        <div class="op-pages"><span>印刷页 <strong>${show(a.page||'待查',10)}</strong></span><span>PDF 页序 <strong>${show(a.pdfPage||'待查',10)}</strong></span></div>
        <p>${show(O.position(r).detail || a.status,54)}</p>`:'<h2>请选一个片段</h2><p>合读范围可能跨版本、跨页。请从上方选出要登记的那一段。</p>'}
        ${btn('fill','从所选材料带入已知字段',null,single?'':'disabled')}</section>
        <article><div class="op-line" data-arrows>${['是谁','在哪','读到哪'].map((x,k)=>btn('bibTab:'+k,x,i===k)).join('')}${btn('clear','清空草稿')}</div>
        <div class="op-fields">${fields[i].map(([k,l])=>`<label>${l}${k==='type'?`<select data-bib="type">${opts(types,b.type)}</select>`:`<input data-bib="${k}" value="${E(b[k])}" placeholder="未知可写待查">`}</label>`).join('')}</div>
        <div class="op-line">${btn('save','记入本页题录表')}${btn('list','题录表 '+s.bibList.length)}${btn('preview','草稿预览')}${btn('export','下载 CSL JSON')}</div>
        <p class="op-notice" role="status">${E(this.msg || (s.bibList.length?'下载已存题录，未记入的改动只在草稿中。':'空表时下载草稿。保存题录不会改写正文。'))}</p></article></div>`;
    }
    snapshot() {
      const s=this.s;
      this.text=s.edited ? String(s.passage ?? '') : this.mat.text;
      this.cut=O.cut(window.LabMath,this.text,s);
      s.overlap=this.cut.overlap;
    }
    experiment() {
      this.snapshot();
      const {size,overlap,method}=this.cut;
      return `<div class="op-parameters"><label>块上限 <output>${size}</output> 字符<input type="range" data-op="size" min="30" max="600" step="10" value="${size}" ${['sentence','paragraph'].includes(method)?'disabled':''}></label>
        <label>重叠 <output>${overlap}</output> 字符<input type="range" data-op="overlap" min="0" max="${Math.min(100,size-1)}" value="${overlap}" ${method!=='fixed'?'disabled':''}></label>
        ${btn('edit',this.s.edited?'修改试文':'试改文字')}</div><div class="op-results">${this.results()}</div>`;
    }
    refreshCut() {
      this.snapshot();
      for(const k of ['size','overlap']) {
        const el=this.querySelector('[data-op="'+k+'"]');
        if(k==='overlap') el.max=Math.min(100,this.cut.size-1);
        el.value=this.cut[k];
        el.parentElement.querySelector('output').textContent=el.value;
      }
      this.querySelector('.op-results').innerHTML=this.results();
      this.persist();
    }
    results() {
      const {method,sets,chunks,index:i,current:c}=this.cut, s=this.s;
      const tabs=`<div class="op-steps op-methods" data-arrows>${Object.entries(O.methods).map(([k,t])=>btn('method:'+k,`${t} <b>${sets[k].length}</b> 块`,method===k)).join('')}</div>`;
      if(!c) return tabs+'<p class="op-empty" role="status">没有可切的正文。请选择其他片段，或在“修改试文”中恢复原文。</p>';
      const start=Math.floor(i/3)*3;
      const focus=O.spans(this.mat.rows,c);
      const atStart=focus.some(x=>O.position(x).detail);
      const chars=[...this.text], left=chars.slice(Math.max(0,c.start-10),c.start), right=chars.slice(c.start,Math.min(c.end,c.start+15));
      const slices=O.divide(c.text,52), j=fit(s.slice,slices);
      const labels={sentence:'按转写标点断句，句读取决于整理方式。',paragraph:'按换行分段。合读时段间插入两个换行。',recursive:'超长时依次试空行、换行、空格、逐字。',fixed:'重叠区同时归入前后两块。上限须大于重叠。'};
      return tabs+`<div class="op-study op-cut"><section>
        <p class="op-kicker">第 ${i+1} 块起点　 /　 ${s.edited?'自改试文，无原页对应':focus.length?(focus.length>4 ? E('跨 '+focus.length+' 段，见出处') : show(focus.map(x=>x.r.id).join('、'),23))+(focus.some(x=>x.r.verification?.includes('待逐字')||x.r.locator?.includes('补足'))?' · 补段待核':''):'段间分隔符'}${!s.edited && atStart?' · A1 首句印 39 末／序 47，旧登记 40／48':''}</p>
        <h2>${E(c.start?`从第 ${c.start+1} 个字符起`:'从首字符起')}，重叠 ${c.shared} 字符</h2>
        <p class="op-window">${plain(left.join(''))}<em>${plain(right.slice(0,c.shared).join(''))}</em><mark>${plain(right.slice(c.shared).join(''))}</mark></p>
        <p>${labels[method]}</p>
        <div class="op-line">${btn('locate','查看出处',null,s.edited||!focus.length?'disabled':'')}${btn('full','通读本块')}</div>
        </section><article class="chunk-table">
        <table><caption>字符位置从 0 起，左含右不含</caption>
        <thead><tr><th>块</th><th>切分依据</th><th>范围</th><th>字符</th><th>重叠</th></tr></thead>
        <tbody>${chunks.slice(start,start+3).map((x,k)=>`<tr class="${start+k===i?'chosen':''}"><td>${btn('chunkFocus:'+(start+k),start+k+1,start+k===i)}</td><td>${x.label}</td><td>[${x.start}, ${x.end})</td><td>${x.length}</td><td>${x.shared}</td></tr>`).join('')}</tbody></table>
        <p class="op-snippet">${plain(slices[j])}</p>
        <div class="op-line">${btn('prev','上一块',null,i?'':'disabled')}${sel('block','定位块',chunks.map((_,k)=>[k,`${k+1} / ${chunks.length}`]),i)}${btn('next','下一块',null,i<chunks.length-1?'':'disabled')}${slices.length>1?btn('slice','续读 '+(j+1)+'/'+slices.length):''}</div>
        </article></div>`;
    }
    async importFile(file) {
      try {
        const counts=await this.service.corpus.importFile(file);
        this.read('本机材料', [['已导入',`${counts.sources} 项材料，${counts.segments} 条片段。可从材料栏切换。`]]);
      } catch {
        this.read('材料未导入',[['检查文件','请核对项目格式及片段编号，原有选择保留。']]);
      }
    }
    act(op,el) {
      const [key,arg]=op.split(':'), v=el.value, s=this.s;
      this.msg='';
      if(this.iq && !['term','glossary','jump','read',...(this.id==='D24'?[]:['import'])].includes(key)) return this.iq.act(key,arg,op,el);
      switch (key) {
        case 'jump': return this.jump(arg,el);
        case 'term': s.term=s.term===arg?'':arg; break;
        case 'glossary': return this.words();
        case 'word': case 'sub': case 'bibTab': s[key]=+arg;break;
        case 'tab': s.tab=+arg;s.sub=0;break;
        case 'read': {
          const pages=[];
          for(const o of [this.stage,this.sub]) {
            pages.push(...parts(o.name+' · '+o.cite,o.quote));
            if(o.paper) for(const [k,l] of [['en','原文'],['zh','教学译述'],['note','说明']])
              pages.push(...parts(o.paper.cite+' · '+l,o.paper[k]));
          }
          return this.read(this.sub.name,pages);
        }
        case 'source': case 'record': {
          if (key==='source') {
            const o=this.mat.list.find(x=>x.key===v);
            s.sourceKey=o?.key||''; s.source=o?.m.id||'all';
            s.record=this.id==='D04'?'__whole':'';s.recordKey='';
          } else {
            const x=this.mat.all.find(x=>x.uid===v);
            s.recordKey=x?.uid||'';s.record=x?.r.id||'__whole';
          }
          s.edited=false;s.passage='';s.chunkFocus=s.slice=0;
          this.msg='选材已变，草稿未变。点“带入”可换用新片段。';
          break;
        }
        case 'original': return this.source(this.mat.rows);
        case 'locate': return this.source(O.spans(this.mat.rows,this.cut.current));
        case 'import': return this.importer();
        case 'fill': s.bib=O.identity(this.mat.rows[0]);s.bibTab=2;this.msg='已带入草稿。版本与底本见“在哪”。';break;
        case 'clear': s.bib={};s.bibTab=0;this.msg='已清空草稿，已存题录保留。';break;
        case 'save':
          if (!O.valid(s.bib)) this.msg='请在“是谁”补全题名和责任者，未知可写“待查”。';
          else {s.bibList.push({...s.bib});this.msg=`已记入第 ${s.bibList.length} 条。下载仅含已存题录。`;}
          break;
        case 'preview': return this.read('草稿 · CSL JSON',parts('当前表单，不含题录表其余条目',JSON.stringify(O.csl(s.bib),null,2)));
        case 'list': return this.list();
        case 'export':
          try {
            const result=O.exportList(s);
            D.download('第五周题录.json',JSON.stringify(result,null,2),'application/json');
            this.msg=`已请求下载${s.bibList.length?'题录表':'当前草稿'}，共 ${result.length} 条。`;
          } catch (error) {this.msg=error.message;}
          break;
        case 'method': s.method=arg;s.chunkFocus=this.cut.index;s.slice=0;break;
        case 'chunkFocus': case 'prev': case 'next': case 'block':
          s.chunkFocus=key==='block'?+v:key==='chunkFocus'?+arg:this.cut.index+(key==='next'?1:-1);
          s.slice=0;break;
        case 'slice': s.slice=((s.slice||0)+1)%O.divide(this.cut.current.text,52).length;break;
        case 'edit': return this.edit();
        case 'full': return this.read('第 '+(this.cut.index+1)+' 块',parts(s.edited?'自改试文':'工作转写',this.cut.current.text));
      }
      this.persist(); this.render(op);
    }
    jump(id,el) {
      if(id===this.id) return el?.focus();
      const deck=this.closest('deck-container');
      const bar=document.createElement('button');
      bar.type='button';bar.className='op-back';bar.textContent='返回 '+this.id;
      const home=()=>{
        deck.go(this.id);bar.remove();
        el?.focus({preventScroll:true});
      };
      bar.onclick=home;
      const back=e=>{
        if(!e.isComposing && e.key==='Escape' && !document.querySelector('dialog[open],.model-overlay,.overview') && bar.isConnected) {
          e.stopImmediatePropagation();e.preventDefault();home();
        }
      };
      const watcher=new MutationObserver(()=>{
        if(!bar.isConnected) {watcher.disconnect();window.removeEventListener('keydown',back,true);}
      });
      deck.querySelector('.op-back')?.remove();
      deck.querySelector('.deck-nav').prepend(bar);
      watcher.observe(deck.querySelector('.deck-nav'),{childList:true});
      window.addEventListener('keydown',back,true);
      deck.go(id);
      bar.focus({preventScroll:true});
    }
    dialog(title) {
      const d=document.createElement('dialog');
      d.className='op-dialog'; d.setAttribute('aria-label',title);
      d.innerHTML=`<header><h2>${E(title)}</h2>${btn('close','返回')}</header><section></section>`;
      const prev=document.activeElement;
      d.querySelector('button').onclick=()=>d.close();
      d.addEventListener('close',()=>{
        d.remove();
        if(this.closest('deck-slide').classList.contains('current')) prev?.focus({preventScroll:true});
      });
      document.body.append(d);
      d.showModal();
      return d.querySelector('section');
    }
    read(title,pages) {
      const box=this.dialog(title);
      this.reader(box,pages);
    }
    reader(box,pages) {
      let i=0;
      function draw(action) {
        box.innerHTML=`<h3>${E(pages[i][0])}</h3><div class="op-prose">${E(pages[i][1])}</div>${pager('turn',i,pages.length)}`;
        box.querySelectorAll('button').forEach(b=>b.onclick=()=>{
          i+=b.dataset.op==='turn:next'?1:-1; draw(b.dataset.op);
        });
        if (action) (box.querySelector('[data-op="'+action+'"]:enabled')||box.querySelector('button:enabled'))?.focus();
      }
      draw();
    }
    words() {
      const focus=document.activeElement, box=this.dialog('概念表 · 第五讲');
      box.innerHTML=sel('lookup','选择词条',terms.map(t=>[t.term,t.term]),this.s.term||prompts[this.id][0])+'<article></article><footer></footer>';
      const choice=box.querySelector('select');
      choice.onchange=()=>{
        const t=terms.find(x=>x.term===choice.value);
        const pages=[...parts(t.en || t.term,t.definition),...t.paragraphs.flatMap(p=>parts('讲解',p)),
          ...Object.entries(t.fields).flatMap(([k,v])=>parts(names[k] || k,v))];
        this.reader(box.querySelector('article'),pages);
        const f=box.querySelector('footer');
        f.innerHTML=btn('first','首次讲解 '+E(t.first_slide))+' '+E(t.fields.where);
        f.querySelector('button').onclick=()=>{box.closest('dialog').close();this.jump(t.first_slide,focus);};
      };
      choice.onchange();
    }
    importer() {
      const box=this.dialog('导入本机材料');
      box.innerHTML=`<p>选择项目 JSON、项目 ZIP 或第四周完整备份。只在本机读入。</p><input type="file" accept=".json,.zip" aria-label="选择项目文件">${btn('tool','通用导入页 ↗')}`;
      box.querySelector('input').onchange=e=>{
        if(e.target.files[0]) {box.closest('dialog').close();this.importFile(e.target.files[0]);}
      };
      box.querySelector('button').onclick=()=>this.service.openImporter();
    }
    list() {
      const {bibList:list}=this.s;
      if(!list.length) return this.read('本页题录表',[['尚无条目','先带入材料字段，核对后记入题录表。空表时下载当前草稿。']]);
      const box=this.dialog('本页题录表');
      box.innerHTML=sel('saved','已存题录',list.map((b,i)=>[i,(i+1)+' · '+b.title]),list.length-1)+'<article></article>'+btn('load','载入草稿');
      const choice=box.querySelector('select');
      choice.onchange=()=>this.reader(box.querySelector('article'),parts('已存条目 · CSL JSON',JSON.stringify(O.csl(list[choice.value],+choice.value),null,2)));
      choice.onchange();
      box.lastElementChild.onclick=()=>{
        this.s.bib={...list[choice.value]};this.s.bibTab=0;this.msg='已载入草稿，原表条目保留。';
        this.persist();box.closest('dialog').close();this.render('list');
      };
    }
    edit() {
      const box=this.dialog('试改文字');
      box.innerHTML=`<p>试文只用于本页切分。换材料或恢复原文会清除试文。</p><textarea rows="7" aria-label="试文">${E(this.text)}</textarea>
        <div class="op-line">${btn('use','用试文切分')}${btn('reset','恢复原文')}</div>`;
      box.querySelectorAll('button').forEach(b=>b.onclick=()=>{
        const s=this.s;
        s.edited=b.dataset.op==='use';
        s.passage=s.edited?box.querySelector('textarea').value:'';
        s.chunkFocus=s.slice=0;
        this.persist();box.closest('dialog').close();this.render('edit');
      });
    }
    source(rows) {
      if(!rows.length) return;
      const box=this.dialog('核对原文与版本');
      box.innerHTML=sel('row','出处段',rows.map((x,i)=>[i,x.r.id+' · '+x.m.title]),0)+
        '<article></article><footer role="status"></footer>';
      const choice=box.querySelector('select'), foot=box.querySelector('footer');
      let token=0,url='';
      const release=()=>{if(url) URL.revokeObjectURL(url);url='';};
      box.closest('dialog').addEventListener('close',()=>{token++;release();});
      choice.onchange=async()=>{
        const n=++token;
        release();
        const row=rows[choice.value], {m,r}=row, b=O.identity(row), pos=O.position(row);
        const edition=[m.author, m.title].join(' · ')+'\n'+m.edition;
        const locationText=pos.locator || '印刷页 '+(b.page||'待查')+' · PDF 页序 '+(b.pdfPage||'待查');
        const origin=['D13','D14','D15','D16','D17','D18','D19','D20','D21','D22','D23'].includes(this.id) ? window.W5Evidence.provenance(row) : '';
        const pages=[...(origin?parts(r.id+' · 本段来源',origin+'\n'+r.method+'\n'+locationText):[]),
          ...(pos.detail ? [...parts('首句与旧登记',locationText),...parts('版本',edition)]
          : parts('版本与位置',edition+'\n'+locationText)),
          ...parts('来源与核读',[b.access,r.method,b.status].filter(Boolean).join('\n')),
          ...parts(r.id+' · 工作转写',r.text),...parts('教学译述，非已出版译文',r.translation)];
        this.reader(box.querySelector('article'),pages);
        foot.textContent='正在核对原件…';
        let pdf='';
        try {
          const id=r.attachmentId || m.attachments?.[0]?.id;
          if(m.private && id) {
            const file=await this.service.corpus.file(id);
            if(n!==token) return;
            if(file?.type==='application/pdf') pdf=url=URL.createObjectURL(file);
          } else if(!m.private && m.local_pdf && ['127.0.0.1','localhost','[::1]'].includes(location.hostname)) {
            const resp=await fetch(m.local_pdf,{method:'HEAD'});
            if(resp.ok && /application\/pdf/.test(resp.headers.get('content-type')||'')) pdf=m.local_pdf;
          }
        } catch { /* 没有原件时仍可核读工作转写。 */ }
        if(n!==token) return;
        const page=pos.start;
        foot.innerHTML=(pdf ? `<a href="${E(pdf)}${page>0?'#page='+page:''}" target="_blank" rel="noopener">打开所用 PDF ↗</a>` :
          '未找到所用 PDF。可核读工作转写。')+
          (!m.private && /^https?:\/\//.test(m.url) ? ` <a href="${E(m.url)}" target="_blank" rel="noopener">公开参照 ↗</a>（版本须另核）` : '');
      };
      choice.onchange();
    }
  }
  D.register('opening-lab',Opening);
})();
