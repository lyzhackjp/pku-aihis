/* 候选，未经教师确认。课堂计算、旧跑次与现场请求分别保存。 */
(()=>{
  'use strict';
  const F=window.W5Relations,O=window.W5Opening,M=window.LabMath,E=window.Deck.esc;
  const row=x=>`<div class="op-line">${x}</div>`;
  const label=x=>`<p class="op-kicker">${x}</p>`;
  const note=x=>`<p class="iq-note">${x}</p>`;
  const quote=x=>`<p class="iq-quote">${x}</p>`;
  const title=x=>`<h2>${x}</h2>`;
  const pair=(left,right)=>`<div class="iq-spread"><section>${left}</section><article>${right}</article></div>`;
  const digits=x=>x.toFixed(3);
  const ids=rs=>rs.map(r=>r.id);
  const issues=['形式化','趋新','偏颇'];
  const limits={budget:[1,5],antN:[3,10],antIter:[1,40],ants:[2,16],rhoPaper:[.1,.9]};
  const figs={GraphRAG:'graphrag',LightRAG:'lightrag',LazyGraphRAG:'lazy-official',board:'nii1986',ants:'dorigo1996',modern:'blackboard'};
  const liveKeys=['query','terms','points','aliases','source','sourceKey','budget','strategy','low','high','antN','antIter','ants','rhoPaper'];
  class Relations {
    constructor(host,tools){
      Object.assign(this,tools);
      this.host=host;this.id=host.id;this.s=host.s;this.epoch=0;
      const s=this.s;
      for(const [key,v] of Object.entries(F.initial[this.id])){
        if(typeof s[key]!==typeof v)s[key]=v;
        if(limits[key])s[key]=Math.min(limits[key][1],Math.max(limits[key][0],s[key]));
      }
      if(!F.methods.includes(s.strategy))s.strategy='GraphRAG';
      if(!['exact','edit','alias'].includes(s.entityRule))s.entityRule='exact';
      if(this.id!=='D17'){
        try{F.aliases(s.aliases);}catch{this.oldAliases=s.aliases;s.aliases=F.initial[this.id].aliases;}
      }
      if(this.id==='D21'&&!s.relationsVersion)s.panel=O.clamp(s.tab,2);
      if(this.id!=='D19')s.entityRule='exact';
      delete s.cloud;
      s.relationsVersion=1;
    }
    get S(){return this.host.service;}
    get mat(){return this.host.mat;}
    get publicRows(){return O.material(this.S.corpus.sources().filter(m=>!m.private),{source:'all',record:'__whole'}).all;}
    get current(){return this.history?.[this.s.strategy];}
    get address(){return JSON.stringify([this.S.corpus.revision(),...liveKeys.filter(k=>k!=='strategy').map(k=>this.s[k])]);}
    get isBoard(){return this.id==='D21';}
    refresh(op){this.host.persist();this.host.render(op);}
    save(){
      if(!this.history)return;
      this.S.corpus.saveWorkspace(this.id,{...this.saved,relations:this.history,scope:this.address})
        .catch(()=>{this.msg='浏览器未能保存运行记录。';this.host.render();});
    }
    invalidate(){
      this.epoch++;this.busy=false;this.consent=false;this.result=null;this.history={};this.msg='';
      this.s.step=this.s.node=0;this.s.edge=this.s.groupIndex=-1;
      this.s.track=this.s.runIndex=this.s.antView=0;
    }
    after(){}
    stop(){}
    short(x,n=28){return this.show(String(x??''),n);}
    tell(name,pages){
      const a=pages.filter(x=>x[1]!=null&&x[1]!=='').flatMap(([k,v])=>this.parts(k,String(v)));
      this.host.read(name,a.length?a:[['暂无记录','请先选择材料。']]);
    }
    picks(k,labels){
      const items=Array.isArray(labels)?labels.map((v,i)=>[i,v]):Object.entries(labels);
      return `<nav data-arrows class="iq-tabs">${items.map(([i,t])=>this.btn(k+':'+i,E(t),String(this.s[k])===String(i),
        `data-set="${k}" data-v="${i}" ${k==='panel'?'data-stage="'+i+'"':''}`)).join('')}</nav>`;
    }
    choice(){
      const {group,list}=this.mat;
      const key=this.s.source==='all'&&!this.s.sourceKey?'all':group[0]?.key||'';
      return `<div class="ev-source">${this.sel('source','材料范围',[
        ...(!key?[['','请重选失效材料']]:[]),['all','全部材料'],...list.map(x=>[x.key,(x.m.private?'本机 '+x.m.projectId+' · ':'')+x.m.author+' · '+x.m.title])],key)}
        ${this.btn('original','核对原文',null,this.rs.length?'':'disabled')}${this.btn('import','导入')}</div>`;
    }
    range(k,t,hi){
      const [min,max]=limits[k]||[1,hi],v=this.s[k];
      return `<label class="iq-range">${t}<input type="range" data-op="${k}" data-k="${k}" aria-label="${t}" min="${min}" max="${max}" step="${k==='rhoPaper'?.1:1}" value="${v}"><output>${v}</output></label>`;
    }
    field(k,t,n){
      const attrs=`data-k="${k}" data-op="${k}" aria-label="${t}"`,v=E(this.s[k]||'');
      return n?`<label class="iq-field">${t}<textarea ${attrs} rows="${n}">${v}</textarea></label>`:
        `<label class="iq-query">${t}<input ${attrs} value="${v}"></label>`;
    }
    input(el){
      if(el.type==='range'){el.nextElementSibling.textContent=el.value;return;}
      const k=el.dataset.k;
      if(!k)return;
      this.s[k]=el.value;
      if(k==='answer')for(const key of issues){this.s['pb'+key]='';this.s['pbn'+key]='';}
      if(liveKeys.includes(k)){this.invalidate();this.save();}
      this.host.persist();
      if(!k.startsWith('pbn')){
        const area=this.host.querySelector('.rel-update');
        if(area)area.innerHTML=this.live();
      }
    }
    change(el){
      const k=el.dataset.k;this.s[k]=+el.value;
      if(liveKeys.includes(k)){this.invalidate();this.save();}
      this.refresh(k);
    }
    render(){
      if(this.id==='D17')return `<section class="iq rel rel17">${this.D17()}</section>`;
      if(!this.history){
        this.saved=this.S.corpus.workspace(this.id)||{};
        this.history=this.saved.scope===this.address&&this.saved.relations||{};
        if(!this.saved.relations&&this.saved.result)this.msg='旧工作记录可另读，未与当前材料合算。';
      }
      this.rs=F.records(this.mat.all);
      if(this.s.antView&&this.isBoard&&this.s.panel===1&&!this.result?.ant){
        try{this.result=F.ants(this.rs,this.s,this.S,M);}catch{this.s.antView=0;}
      }
      const top=this.id==='D18'?this.picks('panel',['建图','五步索引','查询','代价','运行记录']):
        this.id==='D19'?this.rules():this.id==='D20'?this.picks('strategy',Object.fromEntries(F.methods.map(x=>[x,x]))):
        this.picks('panel',['黑板','蚁群','三类问题','协作记录']);
      const inner=this[this.id]();
      return `<section class="iq rel rel${this.id}">${this.choice()}${top}${inner}
        ${this.saved.result?this.btn('legacy','查旧版记录'):''}</section>`;
    }
    live(){
      const s=this.s;
      if(this.id==='D20'&&s.panel===0)return this.plan();
      if(this.isBoard&&s.panel===0)return this.blackboard();
      if(this.isBoard&&s.panel===2)return this.judgment();
      if(this.isBoard&&s.panel===1)return this.antResults();
      return this.runs();
    }
    publicSource(list){this.host.source(list.flatMap(id=>this.publicRows.filter(x=>x.r.id===id)));}
    source(list){
      this.host.source(list.map(id=>this.mat.all.find(x=>x.uid===this.rs.find(r=>r.id===id)?.uid)).filter(Boolean));
    }
    D17(){
      const s=this.s;
      const cards=F.authors.map(([id,author,t,subject,why],i)=>{
        const x=this.publicRows.find(x=>x.r.id===id);
        if(!x?.r.text.includes(t))return note('请核实 '+id+' 转写。');
        return `<article>${label(author+'　·　'+id)}${quote(E(t))}
          ${note((i?'教学转述，非已出版译文　':'概括　')+subject)}
          ${row(this.btn('citation:'+id,'查 '+id+' 原段')+(i===2?this.btn('citation:M1','回看 M1 语境'):''))}
          ${s.word?note(why):''}</article>`;
      });
      return `<div class="rel-claim">${label('教学构造　/　待核句')}${title('章學誠、阿克顿与森鴎外'+this.btn('word:0','都认为',!s.word)+'，历史叙述必须'+this.btn('word:1','完全服从',!!s.word)+'史料。')}</div>
        <div class="rel-trio">${cards.join('')}</div>`+row(note(s.word?'三处至多部分支持，哪一句能支持“完全”？':'心术、史料批判、小说创作，三人提出了同一个要求吗？')+this.jump('D16','逐句判读'));
    }
    rules(){return this.picks('entityRule',{exact:'精确',edit:'距离 ≤ 1',alias:'人工异称'});}
    // 节点决定社区和可查的边。刷新时只保留确实连接此节点的原选边。
    selectNode(g,index,preferred=-1){
      const s=this.s;
      s.node=g.nodes[index]?index:0;
      const id=g.nodes[s.node]?.id;
      const linked=e=>!!e&&(e.source===id||e.target===id);
      s.groupIndex=g.communities.findIndex(group=>group.includes(id));
      s.edge=linked(g.edges[preferred])?preferred:g.edges.findIndex(linked);
    }
    graph(){
      const g=F.graph(this.rs,this.s,this.S.A,M,this.id==='D19');
      if(this.id==='D18'||this.id==='D19')this.selectNode(g,this.s.node,this.s.edge);
      return g;
    }
    firstNode(){
      this.s.node=0;this.s.edge=-1;
      this.graph();
    }
    count(g){
      return `<div class="rel-count">${[['节点',g.nodes.length],['边',g.edges.length],['社区',g.communities.length]].map(([k,n])=>`<span><b>${n}</b>${k}</span>`).join('')}</div>`;
    }
    edgeView(g){
      const s=this.s,edge=g.edges[s.edge];
      if(s.edge===-1&&g.edges.length)return this.sel('edge','共现边',[['','该节点无边，另选一条共现边'],...g.edges.map((e,i)=>[i,e.source+' — '+e.target])],'')+row(this.btn('network','放大关系图',null,'data-do="graph-fullscreen"'));
      if(!edge)return note('没有共现边。查词项、材料范围或单独的节点。');
      const node=(t,i)=>this.btn('endpoint:'+i,this.short(t,12),null,`title="${E(t)}"`);
      return this.sel('edge','共现边',g.edges.map((e,i)=>[i,e.source+' — '+e.target]),g.edges.indexOf(edge))+
        `<div class="rel-edge">${node(edge.source,0)}<span>${edge.sources.length} 段</span>${node(edge.target,1)}</div>`+
        row(this.btn('edgeSource','查 '+this.short(edge.sources.join('、'),16))+this.btn('network','放大关系图',null,'data-do="graph-fullscreen"'));
    }
    nodeView(g){
      const s=this.s,n=g.nodes[O.clamp(s.node,g.nodes.length-1)];
      if(!n)return note('当前词表没有命中。请更换材料或补入原文写法。');
      return this.sel('node','查节点',g.nodes.map((x,i)=>[i,x.id]),g.nodes.indexOf(n))+
        note((n.metadata.length?'含题录责任者 · ':'原称 · ')+this.short(n.forms.join('、'),22))+
        row(this.btn('nodeSource','查节点原文')+this.btn('nodeDetail','全部写法'));
    }
    network(){
      const box=this.host.dialog('共现图 · 每页四条边');
      const dialog=box.closest('dialog');
      dialog.querySelector('button').setAttribute('data-close','');
      dialog.addEventListener('close',()=>{
        if(this.host.closest('deck-slide')?.classList.contains('current'))
          this.host.querySelector('[data-op="network"]')?.focus({preventScroll:true});
      },{once:true});
      let offset=0;
      const redraw=op=>{
        const g=this.graph(),edges=g.edges.slice(offset,offset+4);
        box.innerHTML=(this.id==='D19'?this.rules():'')+this.count(g)+
          `<div class="rel-map" role="group" aria-label="同段共现">${edges.map((e,i)=>{
            const node=(t,j)=>this.btn('at:'+i+':'+j,E(t),null,`aria-label="${i+1} · ${E(t)}"`);
            const edge=this.btn('both:'+i,e.sources.length+' 段',null,`aria-label="第 ${i+1} 行"`);
            return `<div class="rel-link">${node(e.source,0)}<span>${edge}</span>${node(e.target,1)}</div>`;
          }).join('')}</div>`+
          note(edges.length?'点名称查节点，点段数查共同出处。':'当前规则下没有共现边。')+
          row(this.btn('prior','上一组',null,offset?'':'disabled')+note('第 '+(1+offset/4)+' / '+Math.max(1,Math.ceil(g.edges.length/4))+' 组')+this.btn('more','下一组',null,offset+4<g.edges.length?'':'disabled'));
        box.querySelectorAll('button').forEach(b=>b.onclick=()=>{
          const [k,v,j]=b.dataset.op.split(':');
          if(k==='both')return this.source(edges[v].sources);
          if(k==='at'){
            this.selectNode(g,g.nodes.findIndex(n=>n.id===edges[v][+j?'target':'source']),offset+(+v));
            this.refresh();return this.source(g.nodes[this.s.node].sources);
          }
          if(k==='entityRule'){this.s.entityRule=v;offset=0;this.firstNode();this.refresh();}
          else offset+=k==='prior'?-4:4;
          redraw(b.dataset.op);
        });
        if(op){
          const enabled=[...box.querySelectorAll('button:enabled')];
          const next=enabled.find(x=>x.dataset.op===op)||enabled.find(x=>['prior','more'].includes(x.dataset.op))||enabled[0];
          (next||dialog.querySelector('[data-close]')).focus({preventScroll:true});
        }
      };
      redraw();
    }
    D18(){
      const s=this.s,g=this.graph(),chapter=window.W5_CHAPTERS.D18.stages;
      const doc=i=>this.btn('chapter:'+i,'讲义与出处');
      if(s.panel===0){
        const group=g.communities[O.clamp(s.groupIndex,g.communities.length-1)];
        return pair(label('同一段里，哪些词一起出现？')+this.count(g)+note('本机按词表查原文，以标签传播分组。生成调用 0 次。')+
          row(this.btn('terms','改词表')+this.btn('graph-local','重建共现图',null,'data-do="graph-local"')+doc(0))+
          (group?this.sel('groupIndex','社区',g.communities.map((a,i)=>[i,'社区 '+(i+1)+' · '+a.join('、')]),g.communities.indexOf(group))+row(this.btn('members','成员与片段')):'')+note(E(this.msg)),
          label('点词查节点，点段号查共同出处')+this.edgeView(g)+this.nodeView(g));
      }
      if(s.panel===1){
        const a=['文本块','抽取关系','知识图谱','社区发现','社区摘要'];
        const steps=['先确认文本块的出处和边界。','模型提出实体和关系。核对关系时须看原文。','归并称呼，保留每条边的片段编号。','按连接分群。这里用标签传播，论文用层级 Leiden。','模型分群写摘要。摘要中的每句话仍须回查。'];
        return pair(title('哪些步骤反复调用模型？')+`<div class="rel-flow" data-arrows>${a.map((t,i)=>this.btn('phase:'+i,(i+1)+' '+t,i===s.phase,[1,4].includes(i)?'class="rel-llm"':'')).join('')}</div>`+
          note('赭色下划线标出模型调用。')+row(doc(1)+this.btn('figure:GraphRAG','论文原图')),
          label('第 '+(s.phase+1)+' 步')+title(a[s.phase])+quote(steps[s.phase])+row(this.jump('D19','查异称')+this.btn('panel:4','看抽取回放')));
      }
      if(s.panel===2)return pair(title('先看问题要查几处')+this.picks('route',['全局','局部','基本'])+row(doc(2)+this.jump('D20','比较成本')),
        label(chapter[2].short)+quote(['这批材料反复讨论什么？','“劉氏子元”与哪些词相连？','哪一处解释了“史德”？'][s.route])+
        note(['在社区摘要上分头作答，再汇总。','从一个节点出发，沿边回查相关原文。','把问题与片段作向量比较，回读最相近的片段。'][s.route])+note('此处比较查询思路。现场按钮只演示全局路线。'));
      if(s.panel===3)return pair(label('Edge 等 · 播客转录数据集')+title('建图用时 281 分钟')+note('约一百万词元，窗口为 600 词元。作者以大模型成对评判回答。')+row(doc(3)),
        label('本页 · 同段共现')+this.count(g)+quote(this.rs.length+' 段，生成调用 0 次')+note('本机只查词和分群。没有生成摘要，不能据此估算论文的建图用时。'));
      return this.runner();
    }
    D19(){
      const s=this.s,g=this.graph(),base=F.graph(this.rs,{...s,entityRule:'exact'},this.S.A,M,true);
      const joined=F.aliases(s.aliases).get('劉氏')==='劉知幾';
      return pair(label('同一批材料 · 含题录责任者')+
        `<table><thead><tr><th>规则</th><th>节点</th><th>共现边</th></tr></thead><tbody>
        <tr><td>精确</td><td>${base.nodes.length}</td><td>${base.edges.length}</td></tr>
        <tr><td>当前</td><td><b>${g.nodes.length}</b></td><td><b>${g.edges.length}</b></td></tr></tbody></table>`+
        note(({exact:'同处先取长称。“劉氏子元”里的“劉氏”不重复计。',edit:'按首次出现顺序，取首个编辑距离不超过 1 的已有节点。',alias:'按异称表直接归并，原称仍保留。'})[s.entityRule])+
        row(this.btn('terms','词表')+this.btn('aliases','编辑异称')+this.btn('liu',joined?'拆出劉氏':'劉氏归入劉知幾',null))+
        row(this.btn('citation:S1','S1 长称')+this.btn('citation:S3b','S3b 电子补段待核'))+note('例取《史德》。单称能否归入同一人，须另核。'),
        label('同段只计一次 · 题录不连边')+this.edgeView(g)+this.nodeView(g));
    }
    D20(){
      const s=this.s,light=s.strategy==='LightRAG';
      const tabs=this.picks('panel',['流程与预算','论文对读','运行记录']);
      if(s.panel===1){
        const q=window.W5GraphReadings[s.strategy];
        return tabs+pair(label('讲义 4.3 · 何时值得用图')+title('答案藏在一段，还是分散在多处？')+
          note('Han 等的英文数据集实验中，单处细节用常规检索表现好。串联多处可试图检索，还要检查建图时漏了谁。')+
          row(this.btn('papers','两句原文与中译')+this.btn('figure:'+s.strategy,'原图')),
          label(s.strategy)+quote(q.lines[0][1])+note('教学转述，非已出版译文。')+note(E(q.cite)));
      }
      if(s.panel===2)return tabs+this.runner();
      return tabs+pair(label('本机预演 · 生成调用 0 次')+this.field('query','问题')+this.range('budget','预算')+
        (light?this.field('low','具体词')+this.field('high','主题词'):note(s.strategy==='GraphRAG'?'预算同时限制社区数和每组片段数。':'按 BM25 顺序，最多逐段核读到预算上限。'))+
        row(this.btn('terms','改词表')+this.btn('candidates','候选与出处')+this.btn('network','共现图')+this.btn('cost','计算口径')),
        `<div class="rel-update">${this.plan()}</div>`);
    }
    plan(){
      const s=this.s,g=this.graph(),p=F.plan(this.rs,g,s,this.S.sparse);
      const ix=F.methods.indexOf(s.strategy),fmt=a=>this.short(ids(a).join('、')||'无',18);
      const part=ix===0?quote('取 '+p.groups.length+' / '+g.communities.length+' 个社区')+
          note(this.short(p.groups.map(a=>a.join('、')).join('　/　')||'无可查社区',38)):
        ix===1?note('具体词　'+fmt(p.low))+note('主题词　'+fmt(p.high))+note('邻接 '+p.adj.length+' 条边　'+fmt(p.nearest)):
          quote('核读 '+Math.min(p.hits.length,s.budget)+' / '+p.hits.length+' 段')+note('预算内　'+fmt(p.hits.slice(0,s.budget)));
      return (!s.query.trim()?note('问题为空，请输入问题。'):part)+
        `<table><thead><tr><th>方法</th><th>建库估算</th><th>查询上限</th></tr></thead>
        <tbody>${F.methods.map((x,i)=>`<tr class="${i===ix?'here':''}"><td>${x}</td><td>${p.cost[i][0]}</td><td>${s.query.trim()?p.cost[i][1]:'—'}</td></tr>`).join('')}</tbody></table>`+
        note('单位为生成调用次数。两列分属原理估算和本页流程，不相加。');
    }
    D21(){
      const s=this.s;
      if(s.panel===3)return this.runner();
      if(s.panel===2){
        const c=window.W5_CHAPTERS.D21.stages[2].subs[s.issue];
        return pair(this.picks('issue',['演进','时间','分类'])+title(c.name)+label('假设情形 · 讲义 5.1 转述')+note(E(c.example))+quote(E(c.explain))+
          row(this.jump('D22','回到对照实践')+this.btn('review','查三项记录')),
          this.field('answer','待查回答 · 改文后重新判断',3)+`<div class="rel-update">${this.judgment()}</div>`);
      }
      const ant=s.panel===1;
      const left=ant?this.range('antN','取回上限')+this.range('antIter','迭代轮数')+this.range('ants','蚂蚁数')+this.range('rhoPaper','保留系数 ρ')+
        row(this.btn('simulate','运行蚁群',null,'data-do="ants"')+this.btn('chapter:1','公式与原文')+this.btn('figure:ants','原图')):
        this.field('points','查缺要点 · 每行一项',4)+row(this.btn('terms','词表')+this.btn('aliases','异称')+this.btn('chapter:0','知识源与控制')+this.btn('figure:board','原图'));
      return pair(label(ant?'字面距离 · BM25 取回':'本机规则 · 三个知识源')+this.field('query','问题')+left,
        `<div class="rel-update">${this.live()}</div>`);
    }
    judgment(){
      const k=issues[this.s.issue],key='pb'+k;
      return label('本项判断 · 手工记录')+this.picks(key,{'未见':'未见','疑似':'疑似','存在':'存在'})+
        this.field('pbn'+k,'哪句值得追问？请写出原文依据。',3);
    }
    blackboard(){
      const s=this.s,a=F.board(this.rs,s,this.S.sparse),i=O.clamp(s.step,a.length-1),b=a[i];
      const cells=[['片段',b.ids],['人物与概念',b.entities.map(x=>x[0])],['待查缺口',b.gaps]];
      this.boardState=b;
      return label('第 '+i+' / '+(a.length-1)+' 步　·　'+this.short(b.why,18))+
        title(b.who)+note(!s.query.trim()?'请先输入问题。':this.short(b.did,38))+
        `<div class="rel-board">${cells.map(([k,v])=>`<div><b>${k}</b><span>${this.short(v.join('、')||'—',18)}</span></div>`).join('')}</div>`+
        row(this.btn('restart','从头')+this.btn('before','上一步',null,i?'':'disabled')+this.btn('advance','下一步',null,i<a.length-1?'':'disabled')+
          this.btn('detail','分层记录')+this.btn('boardSource','查片段',null,b.ids.length?'':'disabled'))+
        note(i===10?'到达十步上限。':i===a.length-1?'已停止。字面命中仍要查语境。':'控制按上一步的变化选择知识源。');
    }
    antResults(){
      const s=this.s,r=this.result;
      if(!s.antView||!r?.ant)return title('哪两段在字面上接近？')+
        quote('d = 1 − 字二元组杰卡德系数')+note('取回至少三段，逐轮比较闭合路线。距离下限 0.001，起始信息素为 1。')+
        note('保留 '+Math.round(s.rhoPaper*100)+'%，挥发 '+Math.round((1-s.rhoPaper)*100)+'%。')+note(E(this.msg));
      const {input,ant,dist}=r,n=input.length;
      const h=ant.history[s.round-1]||ant.history.at(-1);
      const i=O.clamp(s.from,n-1),j=s.to===i?(i+1)%n:O.clamp(s.to,n-1);
      const opts=input.map((x,k)=>[k,x.id]);
      return label('截至第 '+h.iteration+' 轮 · 已走过的最短闭合路线')+quote(this.short(h.best.path.map(k=>input[k].id).join(' → '),60))+
        note('总长 '+digits(h.best.length)+'　·　仅比较字面衔接')+this.range('round','看第几轮',s.antIter)+
        `<div class="rel-pair">${this.sel('from','起点',opts,i)}<span>→</span>${this.sel('to','终点',opts.filter(x=>x[0]!==i),j)}</div>`+
        note('距离 '+digits(dist[i][j])+'　·　信息素 '+digits(h.tau[i][j]))+
        row(this.btn('trail','沉积计算')+this.btn('matrix','信息素表')+this.btn('antSource','查这两段'));
    }
    runner(){
      const s=this.s;
      const controls=this.isBoard?row(this.btn('load-board-example','协作回放',null,'data-do="load-board-example"')+
        this.btn('blackboard','现场协作',null,'data-do="blackboard"')+this.btn('figure:modern','近年原图')):
        this.range('budget','预算')+row(this.btn('load-graph-example','查询回放',null,'data-do="load-graph-example"')+
          this.btn('load-relations-example','抽取回放')+this.btn('prepared','预计算图'))+
        row(this.btn('graph-api','现场抽取')+this.btn('graph-query','现场查询',null,'data-do="graph-query"')+this.btn('terms','词表'));
      return pair(label(this.isBoard?'近年黑板协作 · 最多 8 次生成':s.strategy+' · 课堂适配')+
        this.field('query','现场问题')+controls+note(this.short(this.isBoard?'本页用同一模型分角色。回放另按旧问题和旧范围读取。':
          s.strategy==='LightRAG'?'现场自动提取双层词，另用 MiniLM 编码。回放按旧范围读。':'回放独立于当前问题与预算。现场按钮使用共用模型。',58))+
        (this.rs.some(r=>r.private)?row(this.btn('consent','允许本次所选范围发往云端',!!this.consent)):''),
        `<div class="rel-update">${this.runs()}</div>`);
    }
    runs(){
      const item=this.current;
      if(this.busy)return title('正在处理…')+note('停止后不再发出下一次请求，已发出的请求仍会完成。')+this.btn('cancel','停止后续请求');
      if(!item)return title('从一条请求查到原文')+note(E(this.msg||'先选回放。看看模型当时读到了哪些段落。'));
      const {runs,result,kind,question,replay}=item;
      const i=O.clamp(this.s.runIndex,runs.length-1),r=runs[i];
      const name=replay?'2026-10-13 · 《史德》回放':'现场记录';
      const head=label(name+' · '+this.short(r?.model,22))+
        (kind==='实体关系抽取'?'':note(this.short(question,48)))+
        `<p>${E(kind)}　·　实际生成 <b data-actual-calls="${E(this.s.strategy)}">${runs.length}</b> 次</p>`;
      const edge=result.graph?.edges?.[this.s.track];
      return head+(kind==='实体关系抽取'?
        (runs.length>1?this.sel('runIndex','请求序号',runs.map((x,j)=>[j,(j+1)+' · '+x.input[0].content]),i):'')+note('逐字核验后 '+result.graph.edges.length+' 条候选边')+
        (edge?this.sel('track','候选边',result.graph.edges.map((x,j)=>[j,x.source+' → '+x.target]),this.s.track)+
          note(this.short(edge.quote,36))+row(this.btn('linkQuote','查此边')+this.btn('relation','关系与证据')):''):
        this.sel('runIndex','请求序号',runs.map((x,j)=>[j,(j+1)+' · '+(x.role||x.input?.[0]?.content||'请求')]),i)+
        note('本次所用　'+this.short(r?.sourceIds?.join('、')||'无原文输入',21)))+
        row(this.btn('request','请求与响应')+this.btn('result','读结果')+this.btn('runSource','核原段',null,r?.sourceIds?.length?'':'disabled'))+
        note(E(this.msg||'模型给出的判断仍须核读。'));
    }
    replay(k){
      const s=this.s,kind=k==='load-board-example'?'Blackboard System':k==='load-relations-example'?'实体关系抽取':s.strategy;
      const x=this.S.preparedAPI.results.find(y=>y.name===kind);
      if(!x)throw Error('缺少这组回放，请使用本机计算。');
      const result=structuredClone(x.result),question=x.question.split('\n\n')[0];
      const runs=result.board||result.trace?.runs||[result];
      const data=kind==='实体关系抽取'?{graph:F.extract(result.output,F.records(this.publicRows),this.S.A),output:result.output}:result;
      this.record({question,result:data,runs,kind,replay:true});
    }
    record(item){
      this.history[this.s.strategy]=item;
      this.result=item.result;this.s.runIndex=this.s.track=0;this.save();
    }
    async execute(k){
      const S=this.S,s=structuredClone(this.s),rs=structuredClone(this.rs),allowCloud=!!this.consent;
      this.consent=false;
      if(!rs.length||!s.query.trim()){this.msg='先选材料并填写问题。';this.refresh(k);return;}
      if(!window.W5Chat?.ready()||window.W5CloudBusy){this.msg='请先检查模型接入，或选用回放。';this.refresh(k);return;}
      try{S.assertCloudPermission(rs,allowCloud);}catch{this.msg='所选范围含本机材料，未发送。';this.refresh(k);return;}
      const token=++this.epoch,runs=[],question=s.query,endpoint=window.W5Chat.settings().baseUrl;
      const check=()=>{if(token!==this.epoch||endpoint!==window.W5Chat.settings().baseUrl)throw Error('已中止');};
      const guarded={...S,generate:async(...args)=>{
        check();const run=await S.generate(...args);runs.push(run);check();return run;
      }};
      this.busy=window.W5CloudBusy=true;this.host.render('cancel');
      try{
        let data,kind=s.strategy;
        if(k==='blackboard'){
          kind='Blackboard System';
          const {runBlackboard}=await import('./blackboard.mjs');
          data=await runBlackboard(guarded,rs,question,{allowCloud});
        }else if(k==='graph-api'){
          kind='实体关系抽取';
          const run=await guarded.generate('抽取实体与关系，返回 JSON {nodes:[{id:"名称",sources:["片段ID"]}],edges:[{source:"名称",target:"名称",relation:"关系",sources:["片段ID"],quote:"逐字证据"}]}。只依据所给原文。',rs,'建立可回查的小图',{allowCloud});
          const graph=F.extract(run.output,rs,S.A),summaries=[];
          if(s.strategy==='GraphRAG')for(const group of graph.communities.slice(0,3)){
            const subset=rs.filter(r=>group.some(n=>graph.nodes.find(x=>x.id===n)?.sources.includes(r.id)));
            if(subset.length)summaries.push(await guarded.generate('据所给原文概括该社区主题，每句标片段编号。',subset,group.join('、'),{allowCloud}));
          }
          data={graph,trace:{extraction:run,summaries},output:summaries.map(x=>x.output).join('\n')||run.output};
        }else{
          const queryGraph=s.strategy==='GraphRAG'?F.queryCommunities:(await import('./graph-query.mjs')).queryGraph;
          const active=this.current;
          const graph=active&&!active.replay&&active.kind==='实体关系抽取'?active.result.graph:F.graph(rs,s,S.A,M);
          data=await queryGraph(guarded,{graph,records:rs,question,strategy:s.strategy,budget:s.budget,allowCloud});
        }
        check();
        this.record({result:data,kind,runs,question:k==='graph-api'?'建立可回查的小图':question,replay:false});
      }catch{
        if(token===this.epoch)this.msg='本次未完成，已收到 '+runs.length+' 条响应。可改用回放。';
      }finally{
        window.W5CloudBusy=false;
        if(token===this.epoch){this.busy=false;this.refresh(k);}
      }
    }
    edit(k){
      const name={terms:'原文词表',aliases:'原称与首选名'}[k],box=this.host.dialog(name);
      box.innerHTML=note(k==='terms'?'每行一个词。清空后可查看无命中状态。':'每行写“原称=>首选名”。留空不归并。')+
        `<textarea aria-label="${name}" rows="7">${E(k==='aliases'&&this.oldAliases||this.s[k])}</textarea><p role="status"></p>`+
        row(this.btn('apply','应用')+this.btn('default','填入默认值'));
      const input=box.querySelector('textarea');
      box.querySelector('[data-op=default]').onclick=()=>{input.value=F.initial[this.id][k];input.focus();};
      box.querySelector('[data-op=apply]').onclick=()=>{
        if(k==='aliases')try{F.aliases(input.value);}catch(e){box.querySelector('p[role=status]').textContent=e.message;return;}
        this.s[k]=input.value;if(k==='aliases')this.oldAliases=null;if(k==='aliases'&&this.id==='D19')this.s.entityRule='alias';
        this.invalidate();if(this.id==='D18'||this.id==='D19')this.firstNode();this.save();box.closest('dialog').close();this.refresh(k);
      };
    }
    figure(key){
      const names={GraphRAG:'Edge 等 · 2404.16130v2 · PDF 序 4',LightRAG:'Guo 等 · 2410.05779v3 · PDF 序 3',
        LazyGraphRAG:'Microsoft Research · 2024-11-25',board:'Nii 1986 · 印 39 · PDF 序 2',
        ants:'Dorigo 等 1996 · 作者稿 PDF 序 3',modern:'Salemi 等 · 2510.01285v2 · PDF 序 2'};
      const src='assets/revision/figures/'+figs[key]+'-fig1.png',box=this.host.dialog('原图 1');
      box.innerHTML=`<img class="rel-fig" alt="${names[key]}" src="${src}">`+note(names[key])+
        `<a href="${src}" target="_blank" rel="noopener">单独查看原图 ↗</a>`;
    }
    chapter(i){
      const c=window.W5_CHAPTERS[this.id].stages[i],box=this.host.dialog(c.name);
      box.innerHTML=this.sel('topic','选择阶段',[c,...c.subs].map((x,j)=>[j,x.name]),0)+'<article></article>';
      const choice=box.querySelector('select');
      choice.onchange=()=>{
        const x=[c,...c.subs][choice.value];
        const a=[[x.cite,x.quote],['本讲例子',x.example],['说明',x.explain]];
        if(x.paper)a.push([x.paper.cite,x.paper.en],['教学译述，非已出版译文',x.paper.zh],['补充',x.paper.note]);
        this.host.reader(box.querySelector('article'),a.flatMap(([k,v])=>v?this.parts(k,v):[]));
      };
      choice.onchange();
    }
    trails(k){
      const {ant,input,dist}=this.result,s=this.s,i=s.from,j=s.to;
      const h=ant.history[s.round-1],keys=ids(input);
      if(k==='antSource')return this.source([keys[i],keys[j]]);
      if(k==='matrix'){
        const box=this.host.dialog('第 '+s.round+' 轮 · 信息素矩阵');
        box.innerHTML=note('逐行查两段之间的值，深色表示信息素多。')+
          `<div class="rel-grid" style="--n:${keys.length}">${h.tau.map((r,x)=>r.map((t,y)=>
          this.btn('tau:'+x+':'+y,x===y?'·':'',null,`aria-label="${E(keys[x]+' 到 '+keys[y])}" ${x===y?'disabled':''} style="background:rgba(18,98,89,${x===y?0:t/Math.max(...h.tau.flat())})"`)).join('')).join('')}</div><p role="status"></p>`;
        box.querySelectorAll('button').forEach(b=>{
          const [,x,y]=b.dataset.op.split(':');
          b.onfocus=b.onclick=()=>box.querySelector('[role=status]').textContent=keys[x]+' → '+keys[y]+' · '+digits(h.tau[x][y]);
        });
        box.querySelector('button:enabled').focus();return;
      }
      const old=s.round===1?1:ant.history[s.round-2].tau[i][j],add=h.tau[i][j]-s.rhoPaper*old;
      const walks=h.tours.filter(t=>t.path.some((x,k)=>x===i&&t.path[k+1]===j||x===j&&t.path[k+1]===i));
      return this.tell('第 '+s.round+' 轮',[
        ['信息素 · '+keys[i]+' ↔ '+keys[j],`保留系数 × 上轮值 + 本轮沉积\n${s.rhoPaper} × ${digits(old)} + ${digits(add)} ≈ ${digits(h.tau[i][j])}`],
        ['每只经过的蚂蚁贡献 1 / 路线总长',walks.map(t=>'1 / '+digits(t.length)).join(' + ')||'本轮没有经过。'],
        ['转移概率','仅在未走过的节点间归一化。权重与 τ / d² 成正比。此边距离 '+digits(dist[i][j])+'。'],
        ['本轮截至目前的最短闭合路线',h.best.path.map(x=>keys[x]).join(' → ')]]);
    }
    act(k,arg,op,el){
      const s=this.s,v=el.value;
      if(k==='cancel'){this.epoch++;this.busy=false;this.msg='停止后续请求。已发出的请求仍可能完成。';this.refresh(k);return;}
      if(this.busy){this.host.render();return;}
      this.msg='';
      switch(k){
        case 'word':case 'phase':case 'issue':case 'route':case 'panel':
          s[k]=+arg;this.consent=false;break;
        case 'source':{
          const a=this.mat.list.find(x=>x.key===v);
          s.source=a?.m.id||'all';s.sourceKey=a?.key||'';
          this.invalidate();this.save();break;
        }
        case 'citation':return this.publicSource([arg]);
        case 'original':return this.host.source(this.mat.all);
        case 'figure':return this.figure(arg);
        case 'chapter':return this.chapter(+arg);
        case 'aliases':case 'terms':return this.edit(k);
        case 'edge':case 'node':case 'groupIndex':{
          const g=this.graph(),index=+v;
          if(k==='edge'){
            if(v===''||!g.edges[index])return;
            this.selectNode(g,g.nodes.findIndex(n=>n.id===g.edges[index].source),index);
          }else if(k==='groupIndex'){
            this.selectNode(g,g.nodes.findIndex(n=>g.communities[index]?.includes(n.id)));
          }else this.selectNode(g,index);
          break;
        }
        case 'runIndex':case 'track':case 'from':case 'to':
          s[k]=+v;
          if(k==='from'&&s.to===s.from)s.to=(s.from+1)%this.result.input.length;
          break;
        case 'entityRule':s.entityRule=arg;this.firstNode();break;
        case 'liu':{
          const dict=F.aliases(s.aliases),split=dict.get('劉氏')==='劉知幾';
          if(split)dict.delete('劉氏');else dict.set('劉氏','劉知幾');
          s.aliases=[...dict].map(a=>a.join('=>')).join('\n');
          s.entityRule='alias';
          const g=this.graph();
          this.selectNode(g,g.nodes.findIndex(n=>n.forms.includes('劉氏')));break;
        }
        case 'members':{
          const g=this.graph(),a=g.communities[O.clamp(s.groupIndex,g.communities.length-1)];
          return this.tell('社区中的原文编号',a.map(t=>[t,g.nodes.find(n=>n.id===t).sources.join('、')]));
        }
        case 'network':return this.network();
        case 'endpoint':case 'edgeSource':{
          const g=this.graph(),e=g.edges[s.edge];
          if(!e)return;
          if(k==='edgeSource')return this.source(e.sources);
          this.selectNode(g,g.nodes.findIndex(n=>n.id===e[+arg?'target':'source']),s.edge);
          this.refresh(op);return this.source(g.nodes[s.node].sources);
        }
        case 'nodeSource':case 'nodeDetail':{
          const nodes=this.graph().nodes,n=nodes[O.clamp(s.node,nodes.length-1)];
          if(k==='nodeSource')return this.source(n.sources);
          return this.tell('节点与原称',[['当前名称',n.id],['原称',n.forms.join('、')],['所据片段',n.sources.join('、')],['题录责任者字段',n.metadata.join('、')]]);
        }
        case 'graph-local':this.firstNode();this.msg='按当前词表重新分组。';break;
        case 'strategy':s.strategy=arg;s.runIndex=s.track=0;this.consent=false;this.result=this.current?.result;break;
        case 'papers':{
          const q=window.W5GraphReadings[s.strategy];
          return this.tell(s.strategy,q.lines.flatMap(([en,zh],i)=>[[q.cite+' · '+(i+1),en],['教学译述，非已出版译文',zh]]));
        }
        case 'cost':return this.tell('生成调用次数',[
          ['原理估算 · 逐段抽取','设每段一次，GraphRAG 另加每个社区一次摘要。LightRAG 按段抽取。LazyGraphRAG 无预写摘要。'],
          ['课堂查询上限 · 按本机共现图','每个入选社区现场做一次摘要、一次回答，最后最多汇总一次。如采用现场抽取图，社区会变。'],
          ['双层与延迟检索','LightRAG 最多一次提词和一次回答。LazyGraphRAG 每个候选一次核读，最多再汇总一次。没有通过者就不汇总。'],
          ['比较范围','均不计本机词表、BM25、向量编码和失败重试。实际回放和现场运行均另列。']]);
        case 'candidates':{
          const g=this.graph(),p=F.plan(this.rs,g,s,this.S.sparse);
          let a=s.strategy==='GraphRAG'?p.scope.map(({group,index,rows})=>['社区 '+(index+1)+' · '+group.join('、'),rows]):
            s.strategy==='LightRAG'?[['具体词',p.low],['主题词',p.high],['邻接',p.nearest]]:[['预算内',p.hits.slice(0,s.budget)],['预算外',p.hits.slice(s.budget)]];
          return this.tell('本机候选',a.flatMap(([name,rs])=>rs.length?rs.flatMap(r=>[[name+' · '+r.id,r.locator],[r.id+' · 工作转写',r.text]]):[[name,'无命中']]));
        }
        case 'restart':s.step=0;break;
        case 'advance':case 'before':s.step+=k==='advance'?1:-1;break;
        case 'boardSource':return this.source(this.boardState.ids);
        case 'detail':{
          const b=this.boardState;
          return this.tell(b.who,[['触发条件',b.why],['写入变化',b.did],['取回片段',b.ids.join('、')],
            ...b.entities.map(([n,forms])=>[n,forms.join('、')]),['待查缺口',b.gaps.join('、')]]);
        }
        case 'simulate':
          try{this.result=F.ants(this.rs,s,this.S,M);s.round=s.antIter;s.from=0;s.to=1;s.antView=1;}
          catch(e){this.result=null;s.antView=0;this.msg=e.message;}break;
        case 'trail':case 'matrix':case 'antSource':return this.trails(k);
        case 'pb形式化':case 'pb趋新':case 'pb偏颇':s[k]=arg;break;
        case 'review':return this.tell('本页人工核读',[['待查回答',s.answer||'尚未填写'],...issues.map(x=>[x+' · '+(s['pb'+x]||'未判'),s['pbn'+x]||'尚未写理由'])]);
        case 'consent':this.consent=!this.consent;break;
        case 'graph-api':case 'graph-query':case 'blackboard':return this.execute(k);
        case 'load-graph-example':case 'load-relations-example':case 'load-board-example':
          try{this.replay(k);}catch{this.msg='回放缺失或格式错误，请先用本机步骤。';}break;
        case 'legacy':return this.tell('旧版快照 · 与当前计算分列',[['旧版运行结果',JSON.stringify(this.saved.result)],['旧版计数',JSON.stringify(this.saved.graphRuns)]]);
        case 'prepared':{
          const g=this.S.prepared.graph;
          return this.tell('旧词表预计算',[['原范围 · 三份内置材料','旧算法允许长称与短称重叠命中。比较时须区分词表和规则。'],
            ...g.edges.map(e=>[e.source+' 与 '+e.target,e.sources.join('、')])]);
        }
        case 'request':case 'result':case 'runSource':case 'relation':case 'linkQuote':{
          const x=this.current,r=x.runs[s.runIndex],edge=x.result.graph?.edges?.[s.track];
          if(k==='request')return this.tell('第 '+(s.runIndex+1)+' 次请求',[
            ['请求记录',r.time+' · '+r.model+' · '+r.seconds+' 秒'],['任务',r.input[0].content],['响应',r.output],['完整输入',r.input[1].content]]);
          if(k==='result')return this.tell('保存的结果',[['问题',x.question],['模型输出或流程结论',x.result.output||x.runs.at(-1).output],
            ...(x.result.trace?.phases||[]).map(p=>[p.stage,JSON.stringify(p)]),['运行记录',JSON.stringify(x.runs.map(y=>[y.time,y.sourceIds,y.seconds]))]]);
          if(k==='relation')return this.tell('模型关系候选',[['两端',edge.source+' → '+edge.target],['待判关系',edge.relation],['逐字引文',edge.quote]]);
          const list=k==='linkQuote'?edge.sources:r.sourceIds;
          return x.replay?this.publicSource(list):this.source(list);
        }
      }
      this.refresh(op);
    }
  }
  window.RelationsLab=Relations;
})();
