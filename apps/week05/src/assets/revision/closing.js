/* 第五周收束与自查 · 候选，未经教师确认 */
(() => {
  'use strict';
  const D=window.Deck,E=D.esc,M=window.LabMath,F=window.W5Closing,O=window.W5Opening;
  const range=(x,n)=>O.clamp(x,Math.max(0,n-1));
  const fixed=n=>Number.isFinite(n)?n.toFixed(2):'待查';
  const line=(...xs)=>'<div class="op-line">'+xs.join('')+'</div>';
  const spread=(a,b)=>'<div class="end-pair"><section>'+a+'</section><article>'+b+'</article></div>';
  const label=x=>'<small>'+E(x)+'</small>';
  const heading=x=>'<h2>'+E(x)+'</h2>';
  const text=(k,name,v,area=false)=>`<label class="end-field">${E(name)}${area?
    `<textarea rows="3" data-k="${k}">${E(v)}</textarea>`:`<input data-k="${k}" value="${E(v)}">`}</label>`;
  const check=(k,name,val)=>`<label><input data-k="${k}" type="checkbox" ${val?'checked':''}> ${E(name)}</label>`;
  const num=(k,name,v,min,max,step=1)=>`<label class="end-range">${E(name)} <b>${v}</b><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;
  const unique=F.unique;
  const checks=['漏检','误检','回答依据','框架出处','使用成本'];
  const questions=['应当取回哪一段？在哪一步漏掉了？','哪一段虽取回，却答非所问？','哪一句要收窄？标出段号和理由。','作者自己使用过这样的概括吗？','多出的检索和调用补回了什么？'];
  const summary=[
    ['切分','“它”指什么？','M3','把“不愿随意改动”单独切出，就难看出森鴎外在说自己怎样写历史小说。','M1'],
    ['排序','哪种字形排在前面？','S6','试查“慎辨”，再找“愼辨”。转写中的一个异体字，也会改变字面匹配。','S4'],
    ['上下文','取回的段落都读到了吗？','A2','只留下开头的“怀疑”，便读不到后文追问信息来源的步骤。','A2'],
    ['生成','“三人都”有依据吗？','S6','著史者的心术、批判史料的步骤和写小说的取舍，不能合写成一条共同主张。','M3']
  ];
  class Closing {
    constructor(host,tools){
      Object.assign(this,tools);
      this.host=host;this.s=host.s;this.id=host.id;this.msg='';this.cloud=false;
      const s=this.s;
      for(const [k,v] of Object.entries(F.initial[this.id])){
        if(typeof s[k]!==typeof v && !(typeof v==='number'&&Number.isFinite(+s[k])))s[k]=v;
        if(typeof v==='number')s[k]=+s[k];
      }
      delete s.cloud;
      if(this.id==='D24'&&s.mode!=='local')s.mode='sample';
    }
    get S(){return this.host.service;}
    get db(){return this.S.corpus;}
    get sample(){return this.s.mode==='sample';}
    save(op,work=false){
      this.host.persist();
      if(work) this.db.saveWorkspace(this.id,{result:this.result,d24res:this.res,d24answer:this.run,other:this.other}).catch(()=>{
        this.msg='本机记录未写入。请先导出本轮记录。';this.host.render();
      });
      this.host.render(op);
    }
    invalidate(){
      this.cancel();this.cloud=false;this.cache=null;
      if(this.id==='D24'&&!this.sample)this.clear();
      if(this.id==='D22'&&!this.result?.replay)this.result=null;
      this.host.persist();
      if(this.loaded&&['D22','D24'].includes(this.id))this.db.saveWorkspace(this.id,{result:this.result,d24res:this.res,d24answer:this.run,other:this.other});
    }
    clear(retrieval=true){
      if(retrieval){this.res=null;this.cache=null;}
      this.run=null;this.result=null;this.cloud=false;
      const s=this.s;
      delete s.d24answer;s.d24grades={};s.sentence=0;s.rank=0;s.link=0;
    }
    after(){
      const h=this.host;
      const q=h.querySelector('[data-k=termQuery]');
      if(q)q.onkeydown=e=>{
        if(e.key!=='Enter'||e.isComposing||this.composing)return;
        e.preventDefault();this.applyTerms(q.value);this.save();
        h.querySelector('[data-k=termQuery]').focus();
      };
      if(this.busy)h.querySelectorAll('.end :is(button,input,select,textarea)').forEach(el=>{el.disabled=el.dataset.op!=='cancel';});
      for(const el of h.querySelectorAll('.end input[type=file]'))el.onchange=e=>{
        e.stopPropagation();if(el.files[0])this.file(el.files[0],el.dataset.file);
      };
      for(const el of h.querySelectorAll('.end [data-k]')){
        el.oncompositionstart=()=>{this.composing=true;};
        el.onchange=()=>this.edited(el);
        el.oncompositionend=()=>{this.composing=false;this.input(el);};
      }
    }
    input(el){
      if(!el.dataset.k||el.type==='checkbox'||el.type==='range')return;
      if(this.busy)return;
      this.update(el);
      if(this.id==='D24'&&['query','manual','question','d24terms'].includes(el.dataset.k)){
        const start=el.selectionStart,end=el.selectionEnd;
        const focus=()=>this.host.querySelector('[data-k="'+el.dataset.k+'"]');
        const draw=()=>{this.save(null,true);const next=focus();next?.focus({preventScroll:true});next?.setSelectionRange(start,end);};
        if(!this.composing)draw();
      }
    }
    change(el){this.edited(el);}
    update(el){
      const k=el.dataset.k,s=this.s,v=el.type==='range'?+el.value:el.type==='checkbox'?el.checked:el.value;
      if(k==='cloud'){this.cloud=v;return;}
      // 输入中的词不改变当前词条、释文分页和首次讲解位置。
      if(k==='termQuery'){this.termDraft=v;return;}
      if(s[k]===v)return;
      s[k]=v;this.msg='';this.cloud=false;
      const consent=this.host.querySelector('[data-k=cloud]');if(consent)consent.checked=false;
      if(this.id==='D24'){
        if(['unitSize','query','allowTeacher','topN'].includes(k)){
          if(k==='allowTeacher'&&!v)s.scopeKeys=this.scope().map(F.key);
          s.unit=0;this.clear();
        }
        if(['budget','manual','question'].includes(k))this.clear(false);
        if(k==='d24answer'){s.d24grades={};s.sentence=0;}
        if(k==='d24terms')s.link=0;
      }
      this.host.persist();
    }
    edited(el){
      if(!el.dataset.k||!el.isConnected||this.busy)return;
      this.update(el);
      if(el.type==='checkbox'||el.type==='range'){
        const active=document.activeElement===el;
        this.save(null,this.id==='D24');
        if(active)this.host.querySelector('[data-k="'+el.dataset.k+'"]')?.focus({preventScroll:true});
      }
    }
    tabs(key,labels,current){
      return '<nav data-arrows>'+labels.map((x,i)=>this.btn(key+':'+i,E(x),i===+current)).join('')+'</nav>';
    }
    pages(value,k='leaf',limit=88){
      const parts=O.divide(value,limit),i=range(this.s[k],parts.length);
      return '<div class="end-copy">'+E(parts[i]||'—')+'</div>'+(parts.length>1?
        line(this.btn('prev:'+k,'上一段',null,i?'':'disabled'),label((i+1)+' / '+parts.length),this.btn('next:'+k,'下一段',null,i+1<parts.length?'':'disabled')):'');
    }
    more(value,k,title,n=46){
      return this.show(value,n)+([...String(value||'')].length>n?this.btn('more:'+k,'全文'):'');
    }
    render(){
      const s=this.s;
      if(!this.loaded){
        this.loaded=true;
        if(['D22','D24'].includes(this.id)){
          const w=this.db.workspace(this.id)||{};
          this.result=w.result;this.res=w.d24res;this.run=w.d24answer;
          this.other=w.other;
          if(this.id==='D22'&&this.result?.trace?.agent&&!this.result.question){
            this.result.question=this.result.trace.agent[0]?.input.find(x=>x.role==='user')?.content;
            this.result.replay=this.result.trace.fixed?.id===this.contrast?.result.trace.fixed.id;
          }
          if(this.id==='D24')this.migrate(w);
        }
      }
      const html=this[this.id]();if(this.msg)this.lastMsg=this.msg;
      return '<main class="end end-'+this.id+'">'+html+
        '<div class="end-msg" role="status">'+this.show(this.msg,57)+(this.msg.length>57?this.btn('why','详情'):'')+
        (this.busy?this.btn('cancel','取消本轮'):'')+'</div></main>';
    }
    D23(){
      const i=range(this.s.panel,4),[name,ask,id,explain,other]=summary[i];
      const rows=this.S.corpus.sources().filter(m=>!m.private).flatMap(m=>m.paragraphs.map(r=>({m,r})));
      this.quotes=unique([id,other]).map(k=>rows.find(x=>x.r.id===k));
      const a=window.W5Relations.authors.find(x=>x[0]===id);
      return this.tabs('panel',summary.map(x=>x[0]),i)+spread(
        label('回看导入的判断 · 教学构造')+heading('三人都主张叙述必须完全服从史料。')+
        '<div class="end-rule"></div>'+label('下一讲　从电子文本追到原页，字是怎样认出来的？'),
        label(name+' · '+ask)+'<blockquote>'+E(a[2])+'</blockquote><p>'+E(explain)+'</p>'+
        line(...this.quotes.map(({r},j)=>this.btn('ref:'+j,'核读 '+r.id))));
    }
    applyTerms(value=this.termDraft??this.s.termQuery){
      const s=this.s;
      if(s.termQuery!==value)s.selectedTerm='';
      s.termQuery=value;s.panel=s.leaf=0;this.msg='';
      delete this.termDraft;
    }
    glossaryEntry(){
      const terms=F.filter(D.DATA.glossary,this.s);
      return {terms,t:terms.find(t=>t.term===this.s.selectedTerm)||terms[0]};
    }
    D25(){
      const s=this.s,g=D.DATA.glossary,{terms,t}=this.glossaryEntry();
      const filter=line(text('termQuery','检索词名或释义',this.termDraft??s.termQuery),
        this.sel('group','分组',[['','全部四组'],...g.categories.map((c,i)=>[i,c.label])],s.group),
        this.btn('filterTerms','检索'),this.btn('resetTerms','清空筛选'),this.btn('previous','前几周用语'));
      if(!t)return filter+heading('没有匹配词条。换一个词，或清空筛选。');
      const p=range(s.panel,5),f=t.fields;
      const copy=[f.problem,t.paragraphs.filter(x=>!x.startsWith('公式：')).join('\n'),f.classroom,f.confusion,f.history][p];
      return filter+spread(
        line(this.sel('selectedTerm','切换词条',terms.map(t=>[t.term,t.term]),t.term),label(terms.length+' 条'))+
        heading(t.term)+label(t.en)+'<p>'+E(t.definition)+'</p>'+line(this.jump(t.first_slide,'首次讲解 '+t.first_slide),this.btn('alias','别称与位置')),
        this.tabs('panel',['问题','机制','例子','易混处','史学用途'],p)+
        (p===1&&t.formulaHtml?'<div class="end-formula">'+t.formulaHtml+'</div>':'')+
        this.pages(copy,'leaf',76));
    }
    get contrast(){return this.S.preparedAPI.results.find(x=>x.name==='固定与工具检索对照');}
    get tasks(){return this.S.preparedAPI.results.find(x=>x.name==='六项阅读任务');}
    rows(){
      const s=this.s,list=this.db.sources();
      const chosen=s.scopeKey?list.filter(m=>F.key(m)===s.scopeKey):
        list.filter(m=>!m.private&&(s.source==='all'||s.source===m.id));
      const rows=O.material(chosen,{source:'all'}).all;
      return window.W5Relations.records(rows).map((r,i)=>({...r,origin:F.key(rows[i].m),parentId:rows[i].r.id}));
    }
    D22(){
      const s=this.s,p=range(s.panel,5),b=this.btn;
      const nav=this.tabs('panel',['先读','两路对照','判读表','备讲','现场'],p);
      const q=this.contrast?.question||F.question;
      const intro=label('正课 · 20 分钟　设置 3 / 判读 12 / 报告 5')+heading(q)+
        line(b('shide','读《史德》原段'),b('load','载入两路记录'));
      if(p===0)return nav+spread(intro,label('预存回放 · 先独立阅读')+
        text('answer','你怎样回答？请先写下判断。',s.answer,true)+label('载入后比较取回的段落，再核对回答中的引文。'));
      if(p===3)return nav+this.extras();
      if(p===4)return nav+this.live();
      const r=this.result;
      if(!r?.trace?.agent)return nav+spread(intro,heading('先在“先读”写下判断，再载入记录。')+b('panel:0','回到先读'));
      const {requests,routes,budget,limit,stop}=F.trace(r);
      const title=line(label(r.replay?'预存回放 · 《史德》 2026-10-13':'现场记录 · 已冻结'),b('setup','问题与条件'),b('export','导出记录'));
      if(p===2){
        const j=range(s.criterion,checks.length);
        return nav+title+spread(this.tabs('criterion',checks,j)+heading(questions[j])+line(b('report','小组报告'),b('panel:1','核对记录')),
          text('fixed'+j,'固定路径',s['fixed'+j],true)+text('agent'+j,'智能体路径',s['agent'+j],true));
      }
      const step=range(s.step,4),index=range(s.search,requests.length),req=requests[index];
      const cards=routes.map((route,i)=>{
        const active=i?req?.ids||[]:route.ids;
        const ids=step===1?active:unique([...route.ids,...route.cited]);
        const chips=line(...ids.slice(0,6).map(id=>b('cite:'+encodeURIComponent(id),this.show(id,8))),...(ids.length>6?[b('allrefs:'+i,'全部')]:[]));
        const stats=`<div class="end-stat"><b>${i?requests.length:1}</b> 次检索 <b>${route.total}</b> 段次 <b>${route.ids.length}</b> 段</div>`;
        const body=[stats+chips+label('段次含重复，末列按编号去重。'),
          (i&&req?this.sel('search','工具检索轮次',requests.map((x,k)=>[k,'调用 '+x.round+' · 检索 '+(k+1)]),index):label(i?'没有工具查询':'沿用原问题'))+
            '<p>'+this.show(i?req?.query:r.question,40)+'</p>'+chips+b('detail:'+i,'查完整输入'),
          this.pages(route.output||'未得到最终回答','out'+i,51)+line(b('cited:'+i,'回答标引 '+route.cited.length+' 段')),
          stats+label('模型 '+route.calls+' 次 · '+fixed(route.seconds)+' 秒')+
            '<p>消息正文 '+route.chars+' 字输入 / '+route.written+' 字输出</p>'+label(i?'停止原因 '+stop:'单次回答')][step];
        return label(i?'智能体路径':'固定路径')+body;
      });
      return nav+title+this.tabs('step',['取回','查询','回答','成本'],step)+spread(...cards)+
        label('每次检索至多 '+budget+' 段。工具路径最多调用模型 '+limit+' 次。两路累计输入量可以不同。');
    }
    extras(){
      if(!this.tasks)return heading('未找到备讲记录。');
      const s=this.s,ex=this.tasks,rs=ex.result.runs.filter(x=>x.task!=='比较'),r=rs[range(s.extra,5)];
      return spread(label('备讲 · 五项阅读任务')+this.tabs('extra',rs.map(r=>r.task),s.extra||0)+
        heading(r.task)+line(this.btn('readExtra','核读 '+r.sourceIds.join('、')),this.btn('extraQ','原问题与指令')),
        label('预存回放 · 与正课对照分开')+this.pages(r.output));
    }
    live(){
      const s=this.s,b=this.btn,r=this.result,list=this.db.sources(),tasks=['比较','筛选','抽取','释义','概括','验证'];
      const opts=[['','全部公开材料'],...list.map(m=>[F.key(m),(m.private?'本机 · '+m.projectId+' · ':'')+m.title])];
      const key=s.scopeKey??(s.source==='all'?'':F.key(list.find(m=>!m.private&&m.id===s.source)||list[0]));
      const sel=this.sel('scopeKey','本轮材料',opts,key);
      const frozen=r?.session;
      const output=frozen?label('上轮冻结 · '+this.showText(frozen.query)+' · '+frozen.records.length+' 段')+
        line(b('chat','对话与输入'),b('frozen','核读原段'))+text('followup','沿用上轮材料追问',s.followup)+b('follow','发送追问'):
        heading('先在“先读”写下判断。')+label('两路共用当前库和每次检索上限。单项阅读另用所选指令。');
      return spread(sel+text('query','新一轮问题',s.query)+num('budget','每次取回上限',s.budget,1,12)+
        line(this.sel('task','单项阅读',tasks.map(t=>[t,t]),s.task),b('prompt','编辑指令'),b('readLive','单项阅读'))+
        line(b('compare','运行两路对照'),b('export','导出')),
        output+check('cloud','本次允许发送所选本机材料及相关对话到云端',this.cloud));
    }
    showText(x){return [...String(x??'')].slice(0,24).join('');}
    get list(){return this.sample?F.example:this.db.sources().filter(m=>m.private);}
    scope(){return F.selected(this.s,this.list);}
    signature(){return F.stamp(this.s,this.scope(),this.db.revision());}
    units(){
      const tag=this.signature();
      if(this.cache?.tag!==tag)this.cache={tag,rows:F.units(this.scope(),this.s.unitSize,M)};
      return this.cache.rows;
    }
    kept(){return F.kept(this.res,this.signature(),+this.s.budget);}
    migrate(w){
      const s=this.s;
      if(s.legacyLocal)s.mode='local';
      if(this.res?.stamp===this.signature()){
        const current=new Map(this.units().map(x=>[x.id,x]));
        const valid=x=>current.get(x.id)?.origin===x.origin&&current.get(x.id)?.text===x.text;
        if([this.res.bm25,this.res.dense||[],this.res.restoredKept||[]].every(xs=>Array.isArray(xs)&&xs.every(valid)))return;
        this.clear();this.msg='记录与当前原段不符，请重新检索。';return;
      }
      if(!s.legacyLocal){if(this.res||this.run)this.clear();return;}
      // 旧包用原号定位。只接回当前范围内逐字且唯一匹配的单元。
      delete s.legacyLocal;
      const us=this.units(),scope=this.scope();
      const match=x=>us.find(u=>u.id===x.id&&u.source===x.source&&u.text===x.text);
      const oldStamp=JSON.stringify([this.db.revision(),scope.map(m=>m.id),+s.unitSize,s.query,+s.topN]);
      if(w.d24res?.stamp===oldStamp){
        const remap=xs=>xs?.map(x=>({...x,...match(x)}));
        if([w.d24res.bm25,w.d24res.dense||[],w.d24res.restoredKept||[]].every(xs=>xs.every(match))){
          this.res={...w.d24res,bm25:remap(w.d24res.bm25),dense:remap(w.d24res.dense),restoredKept:remap(w.d24res.restoredKept),stamp:this.signature()};return;
        }
      }
      const runs=this.db.runs(),op=[...runs].reverse().find(x=>x.page==='D24'&&x.operation==='d24-read');
      const run=runs.find(x=>x.id===op?.result?.d24run),input=run?.input?.find(x=>x.role==='user')?.content||'';
      const kept=run?.sourceIds?.map(id=>us.find(x=>x.id===id));
      if(!w.d24res&&kept?.length&&kept.every(Boolean)&&kept.length<=s.budget&&
          input.endsWith(kept.map(u=>'['+u.id+'] '+u.author+' '+u.title+' '+u.locator.replace(/ · 字符 /,'；切分字符').replace(/；切分字符\[0, \d+\)$/,'')+'\n'+u.text).join('\n\n'))){
        this.run=run;this.res={stamp:this.signature(),bm25:this.S.sparse(s.query,us),restoredKept:kept,query:s.query};
        this.msg='旧包仅恢复核实过的输入，未补写余弦分数。';return;
      }
      if(w.d24res||this.run){this.clear();this.msg='旧包范围无法逐字核实，请重新检索。';}
    }
    D24(){
      const s=this.s,t=range(s.through,7),b=this.btn;
      if(this.res&&this.res.stamp!==this.signature())this.clear();
      const bar=line(this.sel('through','七阶段',F.stages.map((x,i)=>[i,(i+1)+' · '+x]),t),
        b('mode',this.sample?'手动导入':'教学构造例'),b('summary','判断记录'));
      const badge=label((this.sample?'教学构造 · 渡口通行':'本机材料 · 手动导入')+'　'+this.scope().length+' 份入选 / '+this.kept().length+' 段保留');
      const stage=['identity','cuts','retrieve','graph','compare24','verify','backup'][t];
      const link=['D03','D04','D10','D19','D22','D16'][t];
      return bar+badge+(!this.list.length&&t!==6?this.identity():this[stage]())+
        line(b('through:'+Math.max(0,t-1),'上一步',null,t?'':'disabled'),
          b('through:'+Math.min(6,t+1),'下一步',null,t<6?'':'disabled'),link?this.jump(link,'回看 '+link):'');
    }
    identity(){
      const list=this.list,s=this.s,b=this.btn;
      const controls=this.sample?label('告示、日记和账簿均为虚构。例子只用于本页。'):
        line(b('import','选择项目或第四周备份'),b('importer','通用导入页'));
      if(!list.length)return spread(heading('从本机选择一份材料')+controls,
        label('支持项目 JSON、ZIP 和第四周完整备份。恢复第五周备份请到第七步。')+b('through:6','恢复第五周备份'));
      const matches=list.filter(m=>(s.kind==null||!s.kind||s.kind===m.kind)&&[m.author,m.title,m.edition].join(' ').includes(s.keyword||''));
      const m=matches[range(s.doc,matches.length)],included=this.scope().includes(m);
      this.material=m;
      return spread(heading(this.sample?'初五，谁能过河？':'这次读哪些材料？')+controls+
        (!this.sample?line(b('filter','筛选材料'),check('allowTeacher','允许选入教师研究产物',s.allowTeacher)):'')+
        (m?this.sel('doc','逐份查看',matches.map((x,i)=>[i,(this.scope().includes(x)?'✓ ':'')+(i+1)+' · '+(x.title||x.id)]),matches.indexOf(m)):''),
        m?label((m.kind||'未分类')+' · '+m.paragraphs.length+' 段')+heading(this.showText(m.title))+
          this.pages(m.paragraphs[0]?.text||'此项没有正文。','leaf',53)+
          line(b('original','版本与原段'),b('include',included?'移出范围':'选入范围',included,m.kind==='教师研究产物'&&!s.allowTeacher?'disabled':'')):
          label('没有符合条件的材料，请更换筛选。'));
    }
    chooser(rows,k,name='选择单元'){
      return rows.length?this.sel(k,name,rows.map((x,i)=>[i,(i+1)+' · '+x.id+' '+x.title]),range(this.s[k],rows.length)):'';
    }
    unitCard(rows,k){
      const u=rows[range(this.s[k],rows.length)];
      this.current=u;
      return u?this.chooser(rows,k)+this.pages(u.text,'leaf',51)+line(this.btn('unitRef','原段与位置'),
        label(u.cos!=null?'余弦 '+u.cos.toFixed(3):u.score!=null?'BM25 '+u.score.toFixed(3):[...u.text].length+' 字')):label('没有可核读的单元。');
    }
    cuts(){
      const us=this.units(),n=this.scope().reduce((n,x)=>n+x.paragraphs.length,0);
      return spread(label('按空行、换行、句号、空格依次尝试，再按字切开。')+
        heading(n+' 个原段 → '+us.length+' 个单元')+num('unitSize','每段字数上限',this.s.unitSize,10,480,10),this.unitCard(us,'unit'));
    }
    retrieve(){
      const s=this.s,b=this.btn,r=this.res,rows=(s.sort==='dense'&&r?.dense)||r?.bm25||[];
      return spread(text('query','检索词',s.query)+line(b('bm','BM25 检索'),b('dense','本机重排'),b('modelInfo','模型与计时'))+
        num('topN','重排前 N 段',s.topN,1,120)+num('budget','向后保留',s.budget,1,20)+
        label('重排需 MiniLM，首次约 136 MB。'+(r?.dense?'下游按余弦保留。':'可只用 BM25。')),
        !r?heading('先检索，再选读命中的段落。'):!rows.length?heading('没有命中。换词或重选材料。'):
        line(label('命中 '+r.bm25.length+' 段'),r.dense?this.sel('sort','核对排序',[['bm','BM25'],['dense','余弦']],s.sort):'')+
        this.unitCard(rows,'rank'));
    }
    graph(){
      const s=this.s,kept=this.kept(),terms=window.W5Relations.words(s.d24terms);
      const g=this.S.A.graphFrom(kept,terms),edge=g.edges[range(s.link,g.edges.length)];
      const rows=kept.filter(r=>edge?.sources.includes(r.id));
      return spread(text('d24terms','在保留单元中查找，同一行可用逗号分隔',s.d24terms,true)+
        line(this.btn('refresh','重建共现图'),label(g.nodes.length+' 词 · '+g.edges.length+' 边'))+label('共现仅说明两词出现在同一单元。'),
        edge?this.sel('link','选择共现边',g.edges.map((e,i)=>[i,e.source+' ─ '+e.weight+' 段 ─ '+e.target]),g.edges.indexOf(edge))+this.unitCard(rows,'edgeUnit'):
        heading(kept.length?'未发现同段共现。改词后重建。':'请先到第三步检索。'));
    }
    compare24(){
      const s=this.s,b=this.btn,kept=this.kept(),out=this.run?.output;
      return spread(text('question','研究问题',s.question??(this.sample?'初五，谁能过河？':s.query))+
        text('manual','先独立阅读，写下你的判断',s.manual,true)+line(b('kept','核对保留段'),b('history','第四周记录')),
        (this.sample?b('exampleAnswer','查看教学构造回答'):check('cloud','本次允许所选材料和判断发送到云端',this.cloud)+b('send','生成候选'))+
        (out?label(this.run.mode)+this.pages(out,'leaf',60):heading(kept.length?'哪一句超出了原文？':'请先到第三步检索。'))+
        (out?b('through:5','逐句核读'):''));
    }
    grade(){
      return F.grades(this.s.d24answer??this.run?.output,this.s.d24grades,this.kept(),M);
    }
    verify(){
      const s=this.s,b=this.btn,g=this.grade(),i=range(s.sentence,g.lines.length),row=g.rows[i];
      const kept=this.kept(),unit=kept.find(x=>x.id===row?.cite);
      this.current=unit;
      if(!kept.length)return heading('请先在第三步检索并保留单元。');
      return spread(line(b('editAnswer','编辑待核回答'),label('每行一句'))+
        (row?this.sel('sentence','选择句子',g.lines.map((x,j)=>[j,'第 '+(j+1)+' 句 / '+g.lines.length]),i)+
          this.pages(g.lines[i],'leaf',48):heading('先在第五步比较，或手动输入待核回答。'))+
        label('引文 '+g.cited+' / '+g.sentences+' 句　P𝑤 '+(g.cited?fixed(g.P):'—')+'　R𝑤 '+(g.sentences?fixed(g.R):'—')),
        row?this.sel('citeUnit','本句依据',[['','尚无引文'],...kept.map(u=>[u.id,u.id+' · '+u.title])],row.cite)+
          (unit?this.pages(unit.text,'excerpt',50)+line(b('unitRef','原段与位置'))+this.tabs('weight',['不支持','部分支持','完全支持'],2*row.weight):
          label('从保留段中选一段，核读后再定级。')):label('当前没有可核读的句子。'));
    }
    backup(){
      return spread(heading('留住判断和它的依据')+line(this.btn('export','导出本轮 JSON'),this.btn('summary','补写判断')),
        label('完整备份包括全周导入的原件、正文、运行与页面设置。请仅在本机保管。')+
        line(this.btn('backup','下载完整备份'),this.btn('restore','选择第五周备份'))+label('恢复后将替换本机第五周记录。'));
    }
    edit(title,k,value,fn){
      const box=this.host.dialog(title);
      box.innerHTML=text('draft',title,value,true)+this.btn('apply','保存并返回');
      const field=box.querySelector('textarea');field.rows=6;
      box.querySelector('button').onclick=()=>{
        fn(field.value);
        box.closest('dialog').close();this.save(k,true);
      };
      field.focus();
    }
    open(title,value){
      const pages=this.parts(title,value||'当前无记录。');
      this.host.read(title,pages);
    }
    readRecords(rows){
      if(!rows.length){this.open('取回段落','当前范围没有可读段落。');return;}
      const all=this.db.sources();
      const refs=rows.map(u=>{
        const m=all.find(x=>F.key(x)===u.origin)||(!u.private&&all.find(x=>!x.private&&x.id===u.source));
        const r=m?.paragraphs.find(x=>x.id===(u.parentId||u.id));
        return m&&r?{m,r}:null;
      });
      if(refs.some(x=>!x)){
        this.open('核读冻结输入',rows.map(u=>[u.id,u.title,u.locator,u.text].join('\n')).join('\n\n'));return;
      }
      this.host.source(refs);
    }
    publicRows(ids){
      const rows=this.db.sources().filter(x=>!x.private&&x.id==='shide').flatMap(m=>m.paragraphs.map(r=>({m,r})));
      const hits=ids?ids.map(id=>rows.find(x=>x.r.id===id)).filter(Boolean):rows;
      if(hits.length)this.host.source(hits);else this.open('引文','在本次公开段落中找不到该编号。');
    }
    refs(ids){
      if(this.result.replay)return this.publicRows(ids);
      this.readRecords((this.result.records||[]).filter(x=>ids.includes(x.id)));
    }
    original(m,id){
      const rows=m?.paragraphs.filter(r=>id==null||r.id===id).map(r=>({m,r}))||[];
      if(this.sample)return this.open(m.title+' · 教学构造',rows.map(({r})=>r.locator+'\n'+r.text).join('\n'));
      if(rows.length)return this.host.source(rows);
      this.open('材料身份',[m.author,m.title,m.edition,'没有正文'].join('\n'));
    }
    selectMode(mode){
      const s=this.s;
      if(s.mode===mode)return;
      const saved=this.other;
      this.other=structuredClone({state:s,d24res:this.res,d24answer:this.run});
      this.clear();
      for(const k of ['scopeKeys','d24scope','report','manual','question','allowTeacher','kind','keyword','legacyLocal'])delete s[k];
      Object.assign(s,F.initial.D24,{mode,doc:0,unit:0,leaf:0});
      if(!this.sample)Object.assign(s,{query:'',unitSize:300,d24terms:''});
      if(saved?.state?.mode===mode){
        Object.assign(s,saved.state);this.res=saved.d24res;this.run=saved.d24answer;
        this.migrate(saved);
      }
    }
    pick(action){
      const box=this.host.dialog(action==='restore'?'恢复第五周完整备份':'手动导入本机材料');
      box.innerHTML='<p>'+(action==='restore'?'选择第五周 ZIP。确认后会替换当前记录，请先备份。':'选择通用项目 JSON、ZIP 或第四周完整课程备份。仅在本机读取。')+'</p>'+
        '<input type="file" accept="'+(action==='restore'?'.zip':'.zip,.json')+'" aria-label="选择文件">'+this.btn('accept',action==='restore'?'确认恢复':'确认导入');
      box.querySelector('button').onclick=()=>{
        const file=box.querySelector('input').files[0];if(!file)return;
        box.closest('dialog').close();this.file(file,action);
      };
    }
    async file(file,op){
      try{
        if(op==='restore'){
          await this.db.restore(file);
          const lab=this.host.iq;
          lab.msg='已从第五周备份恢复。';lab.host.render();return;
        }
        const count=await this.db.importFile(file);
        this.selectMode('local');this.s.through=0;
        this.msg='已导入 '+count.sources+' 份，'+count.segments+' 段。';
        this.save(null,true);
      }catch(e){this.msg='文件未能载入，保留当前记录。'+e.message;this.host.render();}
    }
    cancel(){
      if(this.control){this.control.abort();this.control=null;this.busy=false;window.W5CloudBusy=false;this.msg='已取消，后续结果不写入本页。';}
    }
    async execute(action){
      if(this.busy||window.W5CloudBusy){this.msg='已有运行，请先完成或取消。';this.host.render();return;}
      const s=structuredClone(this.s),allow=this.cloud;
      const ctl=this.control=new AbortController(),signal=ctl.signal;
      const revision=this.db.revision(),checkRun=()=>{
        signal.throwIfAborted();
        if(revision!==this.db.revision())throw Error('材料已改变，需重新处理。');
      };
      this.cloud=false;this.busy=window.W5CloudBusy=true;this.msg='正在处理…';this.host.render();
      try{
        if(action==='send'&&this.sample)throw Error('教学构造例只在本机展示。');
        if(action==='dense'){
          const top=this.res?.bm25.slice(0,s.topN);
          if(!top?.length)throw Error('请先在当前范围检索，取得命中段。');
          const start=performance.now();
          const v=await this.S.embedding.encode([s.query,...top.map(u=>u.text)],()=>checkRun());
          checkRun();
          const dense=this.S.rankDense(v[0],top,v.slice(1)).map(x=>({...x,cos:x.score}));
          this.clear(false);
          this.res={...this.res,dense,restoredKept:null,denseSeconds:(performance.now()-start)/1000,
            model:this.S.embedding.model,revision:this.S.embedding.revision,encoded:top.map(x=>x.id)};
          this.s.sort='dense';this.msg='本机编码完成，查询 1 条，材料 '+top.length+' 段。';
        }else{
          const manual=(this.id==='D24'?s.manual:s.answer)?.trim();
          if(!manual)throw Error('请先写下独立判断。');
          const chat=window.W5Chat;
          if(!chat?.ready())throw Error('请先配置模型接入，或改用预存回放。');
          const {model,baseUrl}=chat.settings();
          const records=action==='follow'?this.result?.session?.records:this.id==='D24'?this.kept():this.rows();
          if(!records?.length)throw Error('当前没有可供阅读的段落。');
          this.S.assertCloudPermission(records,allow);
          const ask=async(messages,tools)=>{
            checkRun();
            if(model!==chat.settings().model||baseUrl!==chat.settings().baseUrl)throw Error('模型设置已变，请重新开始。');
            const out=await chat.chat(messages,{maxTokens:2048,signal,tools});
            checkRun();return out;
          };
          if(action==='follow'){
            const r=this.result;
            if(!s.followup?.trim()||!r?.chat||r.session.materialRevision!==revision)throw Error('请写下追问，或重新开始本轮阅读。');
            const messages=[...r.chat,{role:'user',content:s.followup}];
            const out=await ask(messages);
            this.result={...r,chat:[...messages,{role:'assistant',content:out.text}],followups:[...r.followups||[],out]};
            this.s.followup='';
          }else{
            const comparing=action==='compare',reading=action==='readLive';
            const query=this.id==='D24'?s.question??s.query:s.query;
            if(!query.trim())throw Error('请填写问题。');
            const hits=this.id==='D24'?records:this.S.sparse(query,records).slice(0,s.budget);
            if(!hits.length)throw Error('当前问题没有命中，未发送。');
            const prompt=reading?s.prompts?.[s.task]??window.W5Tasks[s.task]:'只依据给定原文回答，每句一行，逐句标[片段ID]。';
            const messages=[{role:'system',content:prompt},{role:'user',content:query+
              (comparing?'':'\n独立判断，仅供对照：'+manual)+'\n\n'+hits.map(x=>'['+x.id+'] '+x.author+' '+x.title+' '+x.locator+'\n'+x.text).join('\n\n')}];
            const out=await ask(messages);
            const fixedRun={id:crypto.randomUUID(),time:new Date().toISOString(),mode:'实际模型运行',model:out.model,sourceIds:hits.map(x=>x.id),
              corpusSHA256:await this.S.sha256(hits),input:messages,output:out.text,seconds:out.seconds,usage:out.usage};
            checkRun();
            if(comparing){
              const tools=[{type:'function',function:{name:'search',description:'在本轮固定材料中用原语词检索',parameters:{type:'object',properties:{query:{type:'string'}},required:['query']}}}];
              const turns=[{role:'system',content:prompt+'用 search 查询，模型调用最多三次。'},{role:'user',content:query}],agent=[];
              for(let i=0;i<3;i++){
                const response=await ask(turns,i<2?tools:undefined);
                agent.push({input:structuredClone(turns),output:response});
                if(!response.toolCalls?.length)break;
                if(i===2)throw Error('已达调用上限，未生成完整回答。');
                turns.push({role:'assistant',content:response.text||null,tool_calls:response.toolCalls});
                for(const call of response.toolCalls){
                  if(call.function.name!=='search')throw Error('未知检索工具。');
                  const q=JSON.parse(call.function.arguments).query,rs=this.S.sparse(q,records).slice(0,s.budget);
                  turns.push({role:'tool',tool_call_id:call.id,content:rs.map(x=>'['+x.id+'] '+x.locator+'\n'+x.text).join('\n\n')||'未命中'});
                }
              }
              const corpusSHA256=await this.S.sha256(records);checkRun();
              this.startTable();
              this.result={records,question:query,manual,trace:{fixed:fixedRun,agent,model,corpusSHA256,limit:3,budget:s.budget}};
            }else if(reading){
              this.result={output:out.text,trace:fixedRun,chat:[...messages,{role:'assistant',content:out.text}],
                session:{query,task:s.task,budget:s.budget,manual,prompt,records:hits,materialRevision:revision}};
            }else{
              this.run=fixedRun;delete this.s.d24answer;this.s.d24grades={};
            }
          }
          this.msg='现场记录已生成。';
        }
        await this.db.saveRun({id:crypto.randomUUID(),page:this.id,time:new Date().toISOString(),operation:action,result:action==='dense'?
          {encoded:this.res.encoded,model:this.res.model,seconds:this.res.denseSeconds}:this.id==='D24'?this.run:this.result});
      }catch(e){if(!signal.aborted)this.msg='本轮未完成。'+e.message;}
      finally{if(this.control===ctl){this.control=null;this.busy=window.W5CloudBusy=false;this.save(null,true);}}
    }
    startTable(){
      for(let j=0;j<checks.length;j++){delete this.s['agent'+j];delete this.s['fixed'+j];}
      Object.assign(this.s,{report:'',step:0,panel:1,search:0,criterion:0,out0:0,out1:0});
    }
    async act(k,a,op,el){
      const s=this.s,v=el.value,b=this.btn,r=this.result;
      if(this.busy&&k!=='cancel')return;
      this.msg='';
      switch(k){
        case 'cancel':this.cancel();break;
        case 'why':return this.open('说明',this.lastMsg);
        case 'panel':case 'criterion':case 'extra':case 'step':case 'through':
          s[k]=+(a??v);s.leaf=s.excerpt=0;this.cloud=false;break;
        case 'prev':case 'next':s[a]=Math.max(0,(+s[a]||0)+(k==='prev'?-1:1));break;
        case 'group':case 'selectedTerm':s[k]=v;s.panel=s.leaf=0;break;
        case 'filterTerms':this.applyTerms();break;
        case 'resetTerms':delete this.termDraft;Object.assign(s,F.initial.D25,{leaf:0});break;
        case 'alias':{
          const {t}=this.glossaryEntry();
          if(!t)break;
          return this.open(t.term,[t.fields.alias,t.fields.where].join('\n'));
        }
        case 'previous':return this.open('前几周用语',D.DATA.glossary.previous.join('\n'));
        case 'ref':return this.host.source([this.quotes[+a]]);
        case 'shide':return this.publicRows();
        case 'load':
          if(!this.contrast){this.msg='未找到对照记录。';break;}
          if(!s.answer.trim()){this.msg='请先写下自己的判断，再读回放。';break;}
          if(!r?.replay||r.manual!==s.answer)this.startTable();else s.panel=1;
          this.result={...structuredClone(this.contrast.result),replay:true,question:this.contrast.question,manual:s.answer};break;
        case 'setup':{
          const t=F.trace(r);
          return this.open('冻结条件',[
            r.question||t.routes[0].models.join('、'),r.replay?'《史德》课堂小范围，2026-10-13 预存回放。':'所选库 '+r.records.length+' 段。',
            '请求 '+r.trace.model+'，返回 '+unique(t.routes.flatMap(x=>x.models)).join('、')+'。',
            '每次上限 '+t.budget+' 段。固定路径一次，智能体可多次查询。按消息正文累计字符，含重复输入，不计工具参数。耗时合计模型响应秒数。标引仍须核读。',
            '独立判断　'+(r.manual||'未保存')
          ].join('\n'));
        }
        case 'detail':{
          const q=F.trace(r).requests[s.search||0];
          return this.open('检索输入',+a?q?.query:r.question);
        }
        case 'search':s.search=+v;break;
        case 'cite':return this.refs([decodeURIComponent(a)]);
        case 'allrefs':case 'cited':return this.refs(F.trace(r).routes[+a][k==='cited'?'cited':'ids']);
        case 'report':return this.edit('报告一处差别、发生的步骤和依据',op,s.report,x=>s.report=x);
        case 'readExtra':case 'extraQ':{
          const run=this.tasks.result.runs.filter(x=>x.task!=='比较')[s.extra||0];
          return k==='readExtra'?this.publicRows(run.sourceIds):this.open('备讲 · '+run.task,this.tasks.question+'\n'+run.input.map(x=>x.content).join('\n'));
        }
        case 'scopeKey':s.scopeKey=v;s.source=v?JSON.parse(v)[1]:'all';this.cloud=false;break;
        case 'task':s.task=v;this.cloud=false;break;
        case 'prompt':return this.edit('单项阅读 · '+s.task,op,s.prompts?.[s.task]??window.W5Tasks[s.task],x=>{
          s.prompts={...s.prompts,[s.task]:x};this.cloud=false;
        });
        case 'chat':return this.open('已发送的输入和回答',r.chat.map(x=>x.role+'\n'+x.content).join('\n'));
        case 'frozen':return this.readRecords(r.session.records);
        case 'mode':this.selectMode(this.sample?'local':'sample');break;
        case 'importer':return this.S.openImporter();
        case 'import':case 'restore':return this.pick(k);
        case 'doc':case 'unit':case 'rank':case 'link':case 'edgeUnit':case 'sentence':
          s[k]=+v;s.leaf=s.excerpt=0;if(k==='link')s.edgeUnit=0;break;
        case 'sort':s.sort=v;s.leaf=s.rank=0;break;
        case 'include':{
          const m=this.material,keys=new Set(this.scope().map(F.key)),key=F.key(m);
          if(m.kind==='教师研究产物'&&!s.allowTeacher)return;
          if(keys.has(key))keys.delete(key);else keys.add(key);
          s.scopeKeys=[...keys];s.unit=0;this.clear();break;
        }
        case 'filter':{
          const box=this.host.dialog('筛选材料');
          box.innerHTML=this.sel('kind','材料种类',[['','全部'],...unique(this.list.map(m=>m.kind).filter(Boolean)).map(x=>[x,x])],s.kind)+
            text('keyword','题名、作者或版本',s.keyword)+b('apply','查看');
          box.querySelector('button').onclick=()=>{
            s.kind=box.querySelector('select').value;s.keyword=box.querySelector('input').value;s.doc=s.leaf=0;
            box.closest('dialog').close();this.save(op);
          };return;
        }
        case 'original':return this.original(this.material);
        case 'unitRef':{
          const u=this.current,m=this.scope().find(x=>F.key(x)===u.origin);
          if(m)return this.original(m,u.parentId);break;
        }
        case 'bm':{
          this.clear();const before=performance.now(),us=this.units(),bm25=this.S.sparse(s.query,us);
          this.res={query:s.query,stamp:this.signature(),total:us.length,bm25,bm25Seconds:(performance.now()-before)/1000};
          s.sort='bm';s.leaf=0;break;
        }
        case 'modelInfo':{
          const x=this.res;
          return this.open('检索与编码',[
            '按单字或英文词做 BM25。检索 '+(x?.total??'—')+' 段，耗时 '+fixed(x?.bm25Seconds)+' 秒。',
            this.S.embedding.model+' · q8 · WASM · 384 维。优先本机缓存，缺少权重时可能下载。文本在浏览器内编码。',
            '编码段号 '+(x?.encoded?.join('、')||'未记录')+'，耗时 '+fixed(x?.denseSeconds)+' 秒。',
            x?.restoredKept?'旧包沿用已核实的发送顺序，向量分数缺失。':''
          ].join('\n'));
        }
        case 'refresh':s.link=s.edgeUnit=s.leaf=0;break;
        case 'kept':return this.sample?this.open('教学构造 · 保留段',this.kept().map(x=>x.id+' '+x.text).join('\n')):this.readRecords(this.kept());
        case 'history':return this.open('第四周记录',this.sample?'本例没有第四周记录。':this.db.projects()
          .flatMap(p=>p.events||[]).filter(x=>x.week04Run).map(x=>[x.time,x.week04Run.task,x.week04Run.itemId].join(' · ')).join('\n'));
        case 'exampleAnswer':
          if(!this.sample||!this.kept().length||!s.manual?.trim()){this.msg='请先取得保留段，并写下独立判断。';break;}
          this.run={mode:'教学构造 · 待核错例，未调用模型',output:'初五，东渡口已有行人乘舟过河。\n当天所有车辆也恢复了通行。',sourceIds:this.kept().map(x=>x.id)};
          delete s.d24answer;s.d24grades={};s.sentence=s.leaf=0;break;
        case 'editAnswer':return this.edit('每行一句 · 人工编辑后重新判读',op,s.d24answer??this.run?.output,x=>{
          s.d24answer=x;s.d24grades={};s.sentence=s.leaf=0;
        });
        case 'weight':case 'citeUnit':{
          const g=this.grade(),j=range(s.sentence,g.lines.length);
          s.d24grades={...s.d24grades,[j]:k==='weight'?{...g.rows[j],weight:+a/2}:{cite:v,weight:0}};
          s.excerpt=0;break;
        }
        case 'summary':{
          const g=this.grade(),ids=this.kept().map(u=>u.id);
          return this.edit('判断与缺口 · 保留 '+ids.length+' 段，已引 '+g.cited+' / '+g.sentences+' 句',op,s.report,x=>s.report=x);
        }
        case 'backup':{
          await this.db.saveWorkspace(this.id,{d24res:this.res,d24answer:this.run,other:this.other});
          const blob=await this.db.backup(),a=document.createElement('a');
          a.href=URL.createObjectURL(blob);a.download='第五周_完整本机备份.zip';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);return;
        }
        case 'export':return D.download(this.id+'-研究记录.json',JSON.stringify({
          schema:'week05-revision/v1',page:this.id,date:new Date().toISOString(),state:s,result:r,
          ...(this.id==='D24'?{mode:this.sample?'教学构造':'本机导入',retrieval:this.res,kept:this.kept(),modelAnswer:this.run,assessment:this.grade()}:{}),
          ...(this.id==='D22'&&r?.trace?.agent?{comparison:F.trace(r),criteria:checks}:{})
        },null,2),'application/json');
        case 'dense':case 'compare':case 'readLive':case 'follow':case 'send':return this.execute(k);
      }
      this.lastMsg=this.msg;
      this.save(op,['D22','D24'].includes(this.id));
      if(k==='prev'||k==='next'){
        const target=this.host.querySelector('[data-op="'+op+'"]');
        if(!target||target.disabled)this.host.querySelector('[data-op="'+(k==='prev'?'next':'prev')+':'+a+'"]')?.focus();
      }
    }
  }
  window.ClosingLab=Closing;
})();
