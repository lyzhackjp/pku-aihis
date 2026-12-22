/* 第五讲 · 从原句到相似度。候选，未经教师确认。 */
(() => {
  'use strict';
  const I=window.W5Inquiry, O=window.W5Opening, E=window.Deck.esc, M=window.LabMath;
  const fmt=v=>Number.isFinite(v)?v.toFixed(3):'—';
  const line=html=>`<div class="op-line">${html}</div>`;
  const note=text=>`<p class="iq-note">${text}</p>`;
  const headline=text=>`<h2>${text}</h2>`;
  const spread=(left,right)=>`<div class="iq-spread"><section>${left}</section><article>${right}</article></div>`;
  const pair=(label,value)=>`<div class="iq-pair"><span>${label}</span><strong>${value}</strong></div>`;
  const names={breakpoint:'断点',single:'单链接',dbscan:'DBSCAN',fixed:'固定句数'};
  const algorithms={bow:'词袋',tfidf:'TF-IDF',bm25:'BM25',dense:'多语句向量'};
  const metadata={author:'作者',title:'题名',edition:'版本',locator:'定位'};
  const limits={theta:[0,1],scope:[3,16],eps:[.1,.9],minPoints:[1,5],lambda:[0,1],k:[1,6],nb:[0,3],size:[40,400]};
  const ix=(k,a)=>O.clamp(k,a.length-1);
  const numbered=g=>g.map(i=>i+1).join('、');
  const flat=x=>String(x??'').replace(/\s+/g,' ');
  class Inquiry {
    constructor(host,tools) {
      this.host=host;this.id=host.id;this.s=host.s;Object.assign(this,tools);
      const s=this.s;
      for(const [k,v] of Object.entries({query:'史德與心術',...I.initial[this.id]})) {
        if(typeof s[k]!==typeof v || Array.isArray(v) && !Array.isArray(s[k])) s[k]=structuredClone(v);
        if(limits[k]) s[k]=Math.max(limits[k][0],Math.min(limits[k][1],s[k]));
      }
      if(this.id==='D11') {
        if(s.passage!==I.lecture) s.example=false;
        if(s.example && !s.sourceKey) {s.source='shide';s.record='S4';s.recordKey='';}
      }
      if(this.id==='D09' && !['pick','report','layout'].includes(s.view)) s.view='pick';
      if(this.id==='D10' && !['rank','lineage'].includes(s.view)) s.view='rank';
      if(['D06','D10'].includes(this.id) && !s.record && !s.recordKey) s.record='__whole';
      if(this.id==='D09' && !Array.isArray(s.picks)) delete s.picks;
      if(this.id==='D06' && !Object.hasOwn(names,s.semantic)) s.semantic='breakpoint';
      if(this.id==='D10' && !Object.hasOwn(algorithms,s.representation)) s.representation='bm25';
      if(this.id==='D08' && !['metadata','neighbors','api','late'].includes(s.context)) s.context='neighbors';
      this.epoch=0;
    }
    get S(){return this.host.service;}
    get mat(){return this.host.mat;}
    set(op,label,on,attr=''){return this.btn(op,label,on,attr);}
    tabs(key,items) {
      return `<nav class="iq-tabs" data-arrows>${Object.entries(items).map(([id,t])=>
        this.set(key+':'+id,E(t),String(this.s[key])===id,`data-set="${key}" data-v="${id}"`)).join('')}</nav>`;
    }
    range(k,label,step=1) {
      const [lo,hi]=limits[k], v=this.s[k];
      return `<label class="iq-range">${label}<input type="range" data-op="${k}" aria-label="${label}" min="${lo}" max="${hi}" step="${step}" value="${v}"><output>${v}</output></label>`;
    }
    query(label='查询') {
      return `<label class="iq-query">${label}<input ${this.busy?'readonly':''} data-k="query" aria-label="${label}" value="${E(this.s.query)}"></label>`;
    }
    field(k,label,text,rows=2) {
      return `<label class="iq-field">${label}<textarea rows="${rows}" data-k="${k}" aria-label="${label}">${E(text)}</textarea></label>`;
    }
    actions(label,doName) {
      return line(this.busy?this.btn('cancel','停止本次计算'):this.btn('run',label,null,`data-do="${doName}" class="iq-run"`))+
        `<p role="status" class="iq-note iq-status">${E(this.msg||'MiniLM · 本机编码，首次加载约 135 MB')}</p>`;
    }
    choose() {
      const {list,group,all,rows}=this.mat, one=this.id==='D08'||this.id==='D09', s=this.s;
      const source=group.length===1?group[0].key:group.length&&!one?'all':'';
      const rec=s.record==='__whole'&&!one?'__whole':rows.length===1?rows[0].uid:'';
      return `<div class="iq-choice">${this.sel('source','材料',[
        ...(!source?[['','请重选材料']]:[]),...(!one?[['all','全部材料']]:[]),
        ...list.map(x=>[x.key,(x.m.private?'本机 '+x.m.projectId+' · ':'')+x.m.author+' · '+x.m.title])],source)}
        ${this.sel('record',this.id==='D09'?'定位证据段':'片段',[
          ...(!rec?[['','请重选片段']]:[]),...(!one?[['__whole','合读 '+all.length+' 段']]:[]),
          ...all.map(x=>[x.uid,x.r.id+' · '+flat(x.r.text).slice(0,24)])],rec)}
        ${this.btn('original','核对原文',null,rows.length?'':'disabled')}${this.btn('import','导入')}</div>`;
    }
    render() {
      const s=this.s;
      if(this.id==='D11' && s.useSource && s.passage!==this.mat.text){s.useSource=false;s.example=false;}
      if(this.id==='D09' && s.record==='__whole' && this.mat.all.length) {
        const focus=this.mat.all.find(x=>x.r.id==='S4')||this.mat.all[0];
        s.record=focus.r.id;s.recordKey=focus.uid;this.host.mat=O.material(this.S.corpus.sources(),s);
      }
      const main=this.mat.rows.length && (!['D08','D09'].includes(this.id)||this.mat.group.length===1 && this.mat.rows.length===1)
        ?this[this.id]() : note('请选择一份有正文的材料和片段。可从本机导入，原记录保留。');
      return `<section class="iq iq-${this.id}">${this.choose()}${main}</section>`;
    }
    after() {
      this.host.querySelectorAll('img').forEach(img=>img.onerror=()=>{img.replaceWith('图像未加载，请查论文。');});
    }
    input(el) {
      if(el.type==='range') {el.nextElementSibling.textContent=el.value;return;}
      const k=el.dataset.k;
      if(!k) return;
      const s=this.s;s[k]=el.value;
      if(k==='query') s.rank=0;
      if(k==='passage') {s.example=false;s.useSource=false;}
      if(k!=='report') this.invalidate();
      this.host.persist();
      const area=this.host.querySelector('.iq-live');
      if(area) area.innerHTML=this.id==='D11'?this.sets():this.id==='D10'?this.ranking():this.scores();
      const tag=this.host.querySelector('.iq-personal');
      if(k==='passage' && tag) tag.textContent='自改试文';
      const status=this.host.querySelector('.iq-status');
      if(status) status.textContent='条件已改，按当前输入计算。';
    }
    change(el) {
      const k=el.dataset.op;
      this.s[k]=+el.value;
      if(['scope','nb'].includes(k)) this.invalidate();
      this.refresh(k);
    }
    invalidate() {
      ++this.epoch;this.busy=false;this.msg='';this.result=null;
      this.live=null;this.replay=null;this.cached=null;
    }
    refresh(op) {this.host.persist();this.host.render(op);}
    read(title,items) {this.host.read(title,items.flatMap(([label,t])=>this.parts(label,t||'—')));}
    act(k,arg,op,el) {
      const s=this.s,m=this.mat,v=el.value;
      switch(k) {
        case 'original':return this.host.source(m.rows);
        case 'source': case 'record': {
          this.invalidate();
          if(k==='source') {
            const o=m.list.find(x=>x.key===v);
            s.sourceKey=o?.key||'';s.source=o?.m.id||'all';s.recordKey='';
            s.record=['D08','D09','D11'].includes(this.id)?'':'__whole';
            if(this.id==='D09') {
              s.notesBySource??={};
              if(m.group.length===1) s.notesBySource[m.group[0].key]={query:s.query,report:s.report,picks:this.picks};
              Object.assign(s,{used:[],picks:[],query:(!o?.m.private && I.presets[s.source])||'',report:''},s.notesBySource[o?.key]);
            }
          } else {
            const x=m.all.find(x=>x.uid===v);
            s.recordKey=x?.uid||'';s.record=x?.r.id||'__whole';
          }
          if(this.id==='D11') {
            s.example=false;s.useSource=true;
            const mat=O.material(this.S.corpus.sources(),s);
            s.passage=mat.text;
            if(s.record!=='__whole') s.recordKey=mat.rows[0]?.uid||'';
          }
          s.pairIndex=0;s.rank=0;break;
        }
        case 'run': return this.run();
        case 'cancel': this.invalidate();this.msg='已停止接收结果，已发请求或单次运算可能仍在完成。';break;
        case 'openLayout': s.view='layout';op='view:layout';break;
        case 'view': case 'semantic': case 'threshold': case 'unit': case 'norm': s[k]=arg;break;
        case 'pairIndex': case 'rank': s[k]=+v;break;
        case 'context': case 'representation': this.invalidate();s[k]=arg;s.rank=0;break;
        case 'meta': this.invalidate();s.metaFields=s.metaFields.includes(arg)?s.metaFields.filter(x=>x!==arg):[...s.metaFields,arg];break;
        case 'pairSource':return this.host.source(this.pairRows);
        case 'details':return this.read('句界与输入',this.sample.sent.map((t,i)=>[
          `句 ${i+1} · ${t.row?.r.id} · [${t.start}, ${t.end})`,t.text+'\n'+(this.vec?'向量前四维 '+this.vec[i].slice(0,4).map(fmt).join('  '):'待编码')]));
        case 'groups':return this.read('分组与原文',this.groups.map((g,i)=>['组 '+(i+1)+' · 句 '+numbered(g),g.map(j=>this.sample.sent[j].text).join(' ')]));
        case 'positions':return this.read('各组起点',this.table.map(x=>[x.name+' · 从零计字符',x.extra+(x.positions?.join('、')||'无分组')]));
        case 'plan':return this.showPlan();
        case 'window':return this.host.source(this.plan.window);
        case 'example':return this.loadExample();
        case 'pick': case 'only': case 'none': {
          const x=m.all[+arg],old=this.picks;
          s.picks=k==='none'?[]:k==='only'?[m.rows[0].uid]:old.includes(x.uid)?old.filter(y=>y!==x.uid):[...old,x.uid];
          s.used=m.all.filter(y=>s.picks.includes(y.uid)).map(y=>y.r.id);
          if(k==='pick'){s.recordKey=x.uid;s.record=x.r.id;}
          break;
        }
        case 'preset':s.query=I.presets[s.source]||'';break;
        case 'where':return this.locations();
        case 'chosen':return this.host.source(this.dis.selected);
        case 'stage':s.tab=+arg;s.sub=0;break;
        case 'detail':s.sub=+arg;break;
        case 'hit':return this.host.source([m.rows[this.hit.index]]);
        case 'contrib':return this.contributions();
        case 'simp':case 'trad':
          s.query=k==='trad'?'史德與心術':I.initial.D11.query;
          break;
        case 'restoreExample': {
          Object.assign(s,structuredClone(I.initial.D11),{source:'shide',sourceKey:'',recordKey:'',useSource:false});
          break;
        }
        case 'elements':return this.showSets();
        case 'text':return this.read('比较文本',this.textPages());
      }
      this.refresh(op);
    }
    D06() {
      const s=this.s, {A,prepared}=this.S;
      const sample=this.sample=I.sentences(A,this.mat.rows,s.scope,prepared),{sent,pre}=sample;
      const vec=this.vec=this.live||pre;
      const g=this.grouping=I.grouping(A,s,sent.length,vec);
      const tab=this.tabs('view',{run:'句界',clusters:'分组',overview:'八种做法',paper:'论文对照'});
      if(s.view==='paper') return tab+this.paper();
      if(!sent.length) return tab+note('没有可分的句子，换一段原文。');
      const mode=vec?(this.live?'本机重算':'课前预计算')+' · MiniLM 384 维':'当前句子缺预存向量';
      if(s.view==='overview') {
        this.table=I.summary(M,sample,g,s.size);
        const grid=rows=>`<table><thead><tr><th>切法</th><th>块数</th><th>均长</th></tr></thead><tbody>${rows.map(x=>
          `<tr><td>${x.name}</td><td>${x.count}</td><td>${x.mean}</td></tr>`).join('')}</tbody></table>`;
        return tab+`<section class="iq-over">${headline('同样的 '+sent.length+' 句，切出几块？')}
          <div>${grid(this.table.slice(0,4))}${grid(this.table.slice(4))}</div>
          ${this.range('size','定长与递归上限',10)}${note('均长按字符计。定长重叠 20 字。分组只计句文，DBSCAN 另有 '+g.noise.length+' 句噪声。')}
          ${line(this.btn('positions','各组起点')+this.jump('D04','切法回顾'))}${note(mode)}</section>`;
      }
      if(s.view==='clusters') {
        const method=s.semantic, groups=this.groups=g.sets[method];
        const pars=(['fixed','single'].includes(method)?this.range('k',method==='single'?'簇数':'每块句数'):'')+
          (['single','dbscan'].includes(method)?this.range('lambda','位置权重 λ',.05):'')+
          (method==='dbscan'?this.range('eps','邻域 ε',.05)+this.range('minPoints','最少点数'):'');
        return tab+spread(headline('哪些句子被分在一起？')+this.tabs('semantic',names)+pars+
          note(method==='breakpoint'?'阈值取自“句界”。':method==='fixed'?'按顺序分组，不用向量。':'距离为位置差占比与语义距离的加权和，组内句子可能不相邻。'),
          pair(names[method],groups?groups.length+' 组':'待编码')+
          `<div class="iq-chips">${groups?.map((x,i)=>`<span>${i+1} 组　${numbered(x)}</span>`).join('')||''}</div>`+
          note('数字为句序。'+(method==='dbscan'?'噪声句 '+(numbered(g.noise)||'无')+'。':'')+mode)+
          line(this.btn('groups','读各组原句',null,groups?.length?'':'disabled')+this.btn('details','逐句查向量')));
      }
      const i=ix(s.pairIndex,g.distances.length?g.distances:sent.slice(1)), a=sent[i], b=sent[i+1], d=g.distances[i];
      this.pairRows=[...new Set([a.row,b?.row].filter(Boolean))];
      const opts=sent.slice(1).map((_,j)=>[j,`句 ${j+1} / ${j+2}`]);
      const before=`<p class="iq-quote">${this.show(a.text,38)}</p>`;
      const after=b?`<p class="iq-quote">${this.show(b.text,38)}</p>`:note('只有一句，换长一些的片段。');
      const gauge=Number.isFinite(d)?`<div class="iq-gauge" style="--d:${100*d/Math.max(1,d,g.theta)}%;--theta:${100*g.theta/Math.max(1,d,g.theta)}%"><i></i></div>
        ${pair('距离 1 − cos',fmt(d)+(d>g.theta?' ＞ ':' ≤ ')+fmt(g.theta))}`:'';
      return tab+spread(line(this.sel('pairIndex','相邻句',opts,i)+this.btn('pairSource','核对这两句')+this.btn('details','句序与向量'))+
        before+`<div class="iq-boundary ${d>g.theta?'break':''}">${b && vec?(d>g.theta?'在这里切开':'保留在同一块'):'—'}</div>`+after+note(mode),
        pair('断点法 · '+sent.length+' 句',vec?g.sets.breakpoint.length+' 块':'待编码')+
        gauge+this.tabs('threshold',{absolute:'手动',percentile:'80% 分位',std:'均值＋σ',iqr:'IQR'})+
        (s.threshold==='absolute'?this.range('theta','阈值 θ',.01):note('由全部相邻距离计算 θ = '+fmt(g.theta)))+
        this.range('scope','最多取句')+this.actions('本机重新编码','encode'));
    }
    paper() {
      const img=(id,label)=>`<a target="_blank" rel="noopener" href="assets/revision/figures/chunking-${id}.png">${label} ↗</a>`;
      return spread(headline('按意思切，一定更好吗？')+
        `<table><caption>文档检索 · F1@5（%）</caption><thead><tr><th>英文材料</th><th>固定</th><th>断点</th><th>聚类</th></tr></thead>
        <tbody><tr><td>Miracl 拼接</td><td>69.45</td><td><b>81.89</b></td><td>67.35</td></tr>
        <tr><td>HotpotQA 原篇</td><td><b>90.59</b></td><td>87.37</td><td>84.79</td></tr></tbody></table>`+
        note('Qu、Tu、Bao（2024），表 1。拼接处话题变化较大。两组结果能否推到《史德》？'),
        `<img class="iq-figure" src="assets/revision/figures/chunking-fig1.png" alt="图 1，定长、断点与聚类的区别">`+
        line(img('fig1','原图 1')+img('table1','原表 1')+'<a target="_blank" rel="noopener" href="https://arxiv.org/abs/2410.13070">论文 ↗</a>'));
    }
    D08() {
      const s=this.s, plan=this.plan=I.contextPlan(this.mat.all,this.mat.rows[0],s,O.position);
      if(!plan) return note('请选一段有出处的原文。');
      const {target,window:win}=plan, r=target.r;
      const tabs=this.tabs('context',{metadata:'加字段',neighbors:'加邻段',api:'模型补写',late:'后期切分法'});
      const keys=s.context==='metadata'?line(Object.entries(metadata).map(([k,t])=>this.btn('meta:'+k,t,s.metaFields.includes(k))).join('')):
        s.context==='api'?line(this.btn('example','回放 S1–S3',null,'data-do="load-context-example"')+
        note('本次范围 '+plan.whole.length+' 段，'+plan.chars+' 字'+(plan.windowed?'，截取邻近段。':'。'))):this.range('nb','前后各取段数');
      const path={metadata:['字段＋片段','编码','整段取平均'],neighbors:['邻段＋片段','编码','整窗取平均'],
        api:['说明＋片段','编码','整段取平均'],late:['合读邻段','整体编码','只取目标段']}[s.context];
      return tabs+spread(note('工作转写 · '+E(r.id)+'　引用回此段')+`<p class="iq-quote">${this.show(flat(r.text),52)}</p>`+
        `<div class="iq-path">${path.map(x=>' <b>'+x+'</b>').join(' → ')}</div>`+keys+
        line(this.btn('plan','核对输入与步骤')+(['neighbors','late'].includes(s.context)?this.btn('window','查邻段'):'')),
        this.query('问题')+`<div class="iq-live">${this.scores()}</div>`+
        (s.context==='api' && target.m.private?note('自带材料仅作本机计算。可看公开回放。'):this.actions(s.context==='api'?'发送补写请求并编码':'本机计算余弦','context')));
    }
    scores() {
      const t=this.result;
      return pair('原片段 · 余弦',fmt(t?.cosPlain))+pair('处理后 · 余弦',fmt(t?.cosCtx))+
        note(this.replay?'预存 '+E(this.replay.model)+' · 输入 S1–S3，未编码。读“核对输入与步骤”。':
          t?.late?`本机短窗 ${t.late.tokenCount} 词元，目标范围 [${t.span.start}, ${t.span.end})。各段范围见“核对输入与步骤”。`:
          t?'本机实算。分数只能说明与问题的相似程度。':'用同一个问题比较两种输入。');
    }
    showPlan() {
      const p=this.plan, s=this.s, items=[['目标段 · 工作转写',p.target.r.text]];
      if(s.context==='api') {
        if(this.replay) items.unshift(['预存模型说明 · S1–S3，未现场编码',this.replay.output]);
        else {
          items.push(['拟发送 · 材料范围',p.whole.map(r=>r.id).join('、')],
            ...p.whole.map(r=>['拟发送 · '+r.id,[r.author,r.title,r.locator,r.text].join('\n')]));
          if(this.cached) items.unshift(['现场补写 · '+this.cached.model,this.cached.output]);
        }
      } else items.push(['实际待编码文字',p.composed]);
      if(this.result) {
        const r=this.result;
        if(r.late) {
          const spans=r.late.ranges.map(({i,start,end})=>
            (i===p.offset?'目标 ':'')+p.window[i].r.id+'　['+start+', '+end+')');
          const pages=[];
          for(let i=0;i<spans.length;i+=3) {
            pages.push(['逐段词元范围 · 从零计，右端不含',spans.slice(i,i+3).join('\n')]);
          }
          items.unshift(...pages,['短窗与目标段','全窗 '+r.late.tokenCount+' 个词元。首尾特殊词元不计入段落。只取目标段的向量平均值与查询比较。']);
        }
        items.push(['向量前四维 · 原片段 / 处理后',r.plain.slice(0,4).map(fmt).join(' ')+'\n'+r.ctx.slice(0,4).map(fmt).join(' ')],
          ['编码耗时',fmt(r.seconds)+' 秒']);
        if(r.run) items.push(['补写记录',r.run.model+' · '+fmt(r.run.seconds)+' 秒，首字 '+fmt(r.first)+' 秒'+(r.cached?' · 复用上次补写':'')],['补写后编码',r.composed]);
      }
      this.read('检索输入与原文',items);
    }
    loadExample() {
      this.invalidate();
      const run=this.S.preparedAPI.results.find(x=>x.name==='上下文补写')?.result;
      if(!run) return this.read('补写回放',[['缺少记录','请保留原选择。']]);
      Object.assign(this.s,{source:'shide',sourceKey:'',record:'S1',recordKey:'',context:'api'});
      this.replay=run;this.msg='回放只供核读，未发送请求。';this.refresh('example');
      this.showPlan();
    }
    D09() {
      const s=this.s,{all,rows}=this.mat;
      const keys=new Set(s.picks||all.filter(x=>s.used.includes(x.r.id)).map(x=>x.uid));
      this.picks=all.filter(x=>keys.has(x.uid)).map(x=>x.uid);
      const x=this.dis=I.distribution(M,all,this.picks,s.size);
      const focus=rows[0], r=focus.r;
      const page=Math.floor(all.indexOf(focus)/10), start=page*10;
      const mode=this.tabs('view',{pick:'选证据',layout:'对照切块',report:'写判断'});
      const picks=`<div class="iq-chips">${all.slice(start,start+10).map((y,j)=>this.btn('pick:'+(start+j),
        this.show(y.r.id,8),keys.has(y.uid),focus===y?'class="iq-focus"':'')).join('')}</div>`;
      const selected=x.selected.length, read=this.btn('chosen','合读所选',null,selected?'':'disabled');
      const block=(t,l)=>`<tr><td>${t}</td><td>${l.chunks.length}</td><td>${l.blocks}</td><td>${l.split}</td></tr>`;
      const chart=`<table><thead><tr><th>切法</th><th>总块数</th><th>涉及块</th><th>跨块段</th></tr></thead><tbody>${block('定长',x.fixed)}${block('按段',x.paragraph)}</tbody></table>`;
      const tag=note('已选 '+selected+' / '+all.length+' 段'+(x.selected.some(y=>!y.m.private && y.r.verification?.includes('补足'))?' · 含电子补段，原页待校':''));
      const excerpt=note('当前段 '+this.show(r.id,14)+(keys.has(focus.uid)?' · 已选':' · 未选'))+
        `<p class="iq-quote">${this.show(flat(r.text),52)}</p>`;
      if(s.view==='layout') return mode+spread(tag+chart+this.range('size','定长字符数',10)+
        note('定长无重叠。按段以换行为界。涉及块只计含所选文字的块。'),
        excerpt+line(read+this.btn('where','逐段查块号',null,selected?'':'disabled'))+
        note(selected?'一块能收齐所选文字吗？还缺哪一句？':'回“选证据”至少选一段。'));
      if(s.view==='report') return mode+spread(this.field('query','问题',s.query)+tag+chart+line(read),
        this.field('report','哪些话能回答问题？还缺什么？',s.report,4)+
        note('标明所据段号和版本。几段同出一篇，能算几份独立证据？'));
      return mode+spread(this.field('query','要查什么？',s.query)+picks+
        line(this.btn('only','只选当前段')+this.btn('none','清空所选')+(!focus.m.private&&I.presets[s.source]?this.btn('preset','预设问题'):''))+
        note('点段号选取或撤销。用上方片段栏只换阅读位置。'),
        tag+excerpt+line(read+this.btn('openLayout','比较切块 →'))+
        note(!focus.m.private&&s.source==='shide'?'读 S4，再查 S3b、S6。刘氏是谁？回 S1 看。':'逐段核读。去掉其中一段，回答会怎样变？'));
    }
    locations() {
      const {fixed,paragraph}=this.dis;
      this.read('所选文字落在哪些块？',fixed.spans.flatMap(({row,hits},i)=>[
        [row.r.id+' · 字符 ['+row.start+', '+row.end+')','定长块 '+hits.join('、')+'\n按段块 '+paragraph.spans[i].hits.join('、')],
        ...[['定长',fixed,hits],['按段',paragraph,paragraph.spans[i].hits]].flatMap(([l,layout,ids])=>ids.map(n=>{
          const c=layout.chunks[n-1];return [l+'第 '+n+' 块 · ['+c.start+', '+c.end+')',c.text];
        }))]));
    }
    D10() {
      const s=this.s, tab=this.tabs('view',{rank:'检索排序',lineage:'表示谱系'});
      if(s.view==='lineage') {
        const a=window.W5_CHAPTERS.D10.stages,t=this.host.stage=a[ix(s.tab,a)],sub=this.host.sub=t.subs[ix(s.sub,t.subs)];
        return tab+spread(this.tabsStage(a)+headline(E(t.short))+
          line(t.subs.map((x,i)=>this.btn('detail:'+i,E(x.name),sub===x)).join('')),
          `<p class="iq-quote">${E(sub.example.replace('右侧选','在“检索排序”选').replace('本页可用全部材料','全部材料').replace('可在右侧','可在检索页'))}</p>`+note(E(sub.name==='BM25'?'词频增加带来的收益逐渐减小。段长也影响得分，本页 k₁ = 1.2，b = 0.75。':sub.explain))+
          line(this.btn('read','讲义与论文')+(sub.links||[]).map(([id,t])=>this.jump(id,id+' '+E(t))).join('')));
      }
      const dense=s.representation==='dense';
      return tab+spread(headline('同一句查询，哪一段排在前面？')+this.query()+this.tabs('representation',algorithms)+
        note('本次取前 '+Math.min(this.mat.rows.length,30)+' 段。'+(dense?'每段只编前两句，与查询算余弦。':'中日文按单字，英文按字母串。查询词去重。'))+
        (dense?this.actions('本机编码并排序','representation'):note(({bow:'把命中词的出现次数相加。',tfidf:'词频乘以稀有程度，再将各项相加。',bm25:'词频、稀有程度和段长共同影响得分。'})[s.representation])),
        `<div class="iq-live">${this.ranking()}</div>`);
    }
    tabsStage(a) {
      return `<nav class="iq-tabs" data-arrows>${a.map((t,i)=>this.btn('stage:'+i,E(t.name),t===this.host.stage)).join('')}</nav>`;
    }
    ranking() {
      const s=this.s,dense=s.representation==='dense';
      const hits=dense?this.result?.rows:I.rank(this.S,this.mat.rows,s);
      if(!s.query.trim()) return headline('先写一句查询。');
      if(!hits) return headline('编码后对照各段余弦。');
      if(!hits.length) return headline('没有正分片段。')+note('核对字形与检索范围，或换一种表示。');
      const i=ix(s.rank,hits),hit=this.hit=hits[i];
      const list=hits.map((x,j)=>[j,`第 ${j+1} / ${hits.length}　${x.id}　${fmt(x.score)}`]);
      return pair(this.show(hit.id,14)+' · '+algorithms[s.representation],fmt(hit.score))+
        `<p class="iq-quote">${this.show(flat(hit.text),50)}</p>`+
        line(this.sel('rank','排序结果',list,i))+
        line(this.btn('hit','这段的出处')+this.btn('contrib',dense?'编码文字':'各词贡献'))+
        note(dense?'MiniLM 实算 · '+fmt(this.result.seconds)+' 秒':'只列正分。不同算法的分值不能直接比较。');
    }
    contributions() {
      const hit=this.hit;
      if(!hit.terms) return this.read('多语 MiniLM',[['实际编码的文字',hit.text],['查询',this.s.query],['余弦',fmt(hit.score)]]);
      this.read('得分从哪里来？',hit.terms.map(t=>[t.term+' · 出现 '+t.count+' 次','本项贡献 '+fmt(t.value)+'\n合计 '+fmt(hit.score)]));
    }
    D11() {
      const s=this.s;
      return spread(line(this.btn('simp','简体查询')+this.btn('trad','繁体查询')+this.btn('restoreExample','恢复讲义原例'))+this.query()+
        this.field('passage','比较文字',s.passage,3)+
        line(`<span class="iq-personal">${s.example?'讲义节句 · S4':s.useSource?'所选原文':'自改试文'}</span>`+this.btn('text','原值与比较值'))+
        line(this.tabs('unit',{char:'单字',bigram:'字二元组'})+this.tabs('norm',{'':'保留原字','1':'双方转简'})),
        `<div class="iq-live">${this.sets()}</div>`);
    }
    sets() {
      const s=this.s;
      this.normalize??=window.OpenCC.Converter({from:'t',to:'cn'});
      const r=this.comparison=I.compare(M,s.query,s.passage,s.unit,this.normalize), x=s.norm?r.converted:r.raw;
      const frac=t=>t.a&&t.b?t.i+'/'+t.u:'—';
      const row=(l,n,d)=>`<tr><td>${l}</td><td>${n} / ${d}</td><td>${fmt(n/d)}</td></tr>`;
      return pair('J · 原字 → 转简',frac(r.raw)+' → '+frac(r.converted))+
        (x.a&&x.b?`<div class="iq-inter">${this.show(x.inter.join('　')||'交集为空',24)}</div>
          ${note((s.norm?'转简':'原字')+` · 查询 ${x.a}，片段 ${x.b}，交集 ${x.i}，并集 ${x.u}`)}
          <table><tbody>${row('杰卡德',x.i,x.u)}${row('Dice',2*x.i,x.a+x.b)}${row('重叠',x.i,Math.min(x.a,x.b))}</tbody></table>`:
          headline('集合为空。')+note('去掉标点和空白后，'+(s.unit==='bigram'?'字二元组要求两边各有至少两个字。':'单字比较要求两边各有至少一个字。')))+
        line(this.btn('elements','逐项查集合'))+note('去标点、空白，拉丁字母转小写。转简只用于比较。');
    }
    textPages() {
      const s=this.s,c=this.comparison;
      return [['查询原值',s.query],['查询转简',c.a],['比较文字原值',s.passage],['比较文字转简',c.b]];
    }
    showSets() {
      const x=this.s.norm?this.comparison.converted:this.comparison.raw;
      this.read('拆成集合',[['查询',x.A],['片段',x.B],['交集',x.inter],['并集',x.union]].map(([k,v])=>[k+' · '+v.length,v.join('　')||'∅']));
    }
    async run() {
      if(this.busy) return;
      const s=this.s,S=this.S,epoch=++this.epoch;
      const current=()=>{if(epoch!==this.epoch) throw Error('中止');};
      const progress=m=>{
        current();
        const p=this.host.querySelector('.iq-status');
        if(p) p.textContent=flat(m).slice(-45);
      };
      const encode=async texts=>{
        current();
        const vectors=await S.embedding.encode(texts,progress);
        current();
        if(vectors.some(v=>v.length!==384||!v.every(Number.isFinite))) throw Error('向量无效，请换短一些的片段。');
        return vectors;
      };
      this.busy=true;this.msg='本机准备编码…';this.result=null;this.replay=null;
      this.host.render('cancel');
      try {
        if(this.id!=='D06'&&!s.query.trim()) throw Error('请先输入问题。');
        if(this.id==='D06') {
          const v=await encode(this.sample.sent.map(t=>t.text));current();this.live=v;
          this.msg='MiniLM · 本机实算 '+v.length+' 句';
        } else if(this.id==='D08') {
          const p=this.plan,{r,m}=p.target;
          let composed=p.composed,run,late,ctx,span,first,cached=false;
          if(s.context==='api') {
            if(m.private) throw Error('本机导入材料仅供本页本机编码，补写可看公开回放。');
            if(!window.W5Chat?.ready()) throw Error('未接入生成模型。可回放 S1，或换用加邻段。');
            const key=JSON.stringify([p.whole,r.id,window.W5Chat.settings().model,window.W5Chat.settings().baseUrl]);
            if(this.cached?.key===key) {run=this.cached.run;first=this.cached.first;cached=true;}
            else {
              const started=performance.now();
              const task='请根据所给段落，用一两句中文说明目标段在文中的位置和承接关系，供检索使用。只写说明。目标段为 '+r.id;
              run=await S.generate(task,p.whole,'请为 '+r.id+' 补写上下文。',{maxTokens:300,onDelta:t=>{
                first??=(performance.now()-started)/1000;
                if(epoch===this.epoch) progress('模型补写 · '+t.slice(-22));
              }});
              current();this.cached={key,run,first,model:run.model,output:run.output};
            }
            composed=run.output.trim()+'\n'+r.text;
          }
          const start=performance.now(),[q,plain]=await encode([s.query,r.text]);
          current();
          if(s.context==='late') {
            late=await S.embedding.late(p.window.map(x=>x.r.text),progress);
            current();span=late.ranges[p.offset];ctx=span.vector;
            if(!ctx.every(Number.isFinite)) throw Error('目标段没有可用词元，请换一段。');
          } else [ctx]=await encode([composed]);
          current();this.result={ctx,plain,composed,run,first,cached,late,span,seconds:(performance.now()-start)/1000,
            cosPlain:S.A.cosine(q,plain),cosCtx:S.A.cosine(q,ctx)};
          this.msg=run?'已补写并编码，详见输入与步骤。':'已用同一模型与问题计算。';
        } else {
          const docs=this.mat.rows.slice(0,30).map((x,index)=>({id:x.r.id,index,
            text:S.A.sentences(x.r.text).slice(0,2).map(t=>t.text).join('')}));
          const start=performance.now(),[q,...vectors]=await encode([s.query,...docs.map(x=>x.text)]);
          current();this.result={rows:S.rankDense(q,docs,vectors),seconds:(performance.now()-start)/1000};
          this.msg='本机实算 '+docs.length+' 段，按余弦排序。';
        }
      } catch(e) {
        if(epoch!==this.epoch) return;
        this.msg=/^(请先输入|未接入|本机导入|合并窗口|第\d+项|当前切点|目标段|向量无效)/.test(e.message)?e.message:
          '计算未完成。请查模型接入，或改用预存向量、字面检索。';
      } finally {
        if(epoch===this.epoch) {
          this.busy=false;this.host.render(this.host.contains(document.activeElement)?'run':null);
        }
      }
    }
  }
  window.InquiryLab=Inquiry;
})();
