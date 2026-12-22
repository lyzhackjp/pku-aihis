/* 候选，未经教师确认。第五讲 2.2 至 3.2。 */
(()=>{
  'use strict';
  const F=window.W5Evidence,O=window.W5Opening,M=window.LabMath,E=window.Deck.esc;
  const line=x=>`<div class="op-line">${x}</div>`;
  const note=x=>`<p class="iq-note">${x}</p>`;
  const label=x=>`<p class="op-kicker">${x}</p>`;
  const quote=x=>`<p class="iq-quote">${x}</p>`;
  const split=(a,b)=>`<div class="iq-spread"><section>${a}</section><article>${b}</article></div>`;
  const num=v=>Number.isFinite(v)?v.toFixed(3):'—';
  const letter=v=>E(v===' '?'␣':v||'∅');
  const view=(a,n)=>n>=0&&n<a.length?a[n]:a[0];
  const limits={take:[1,40],keep:[1,20],budget:[1,8],permutations:[16,256],dupThreshold:[.5,1]};
  const options=rows=>rows.map(x=>[x.uid,`${x.r.id} · ${x.m.private?x.m.projectId+' / ':''}${x.m.title} · ${x.r.text.slice(0,20)}`]);
  const uidOf=(rows,k)=>rows.find(x=>x.uid===k) || (rows.filter(x=>x.r.id===k).length===1?rows.find(x=>x.r.id===k):null);
  class Evidence {
    constructor(host,tools){
      Object.assign(this,tools);
      this.host=host;this.id=host.id;this.s=host.s;this.epoch=0;this.windows={};
      const s=this.s;
      for(const [k,v] of Object.entries(F.initial[this.id])){
        if(typeof s[k]!==typeof v||s[k]===null||Array.isArray(v)!==Array.isArray(s[k])) s[k]=structuredClone(v);
        if(limits[k]) s[k]=Math.min(limits[k][1],Math.max(limits[k][0],s[k]));
      }
      if(this.id==='D14'&&!Object.hasOwn(F.pairs,s.pair)) s.pair='custom';
      if(this.id==='D13'&&!s.hyps.every(h=>typeof h?.text==='string')) s.hyps=[];
      if(!Number.isInteger(s.panel)) s.panel=0;
      if(this.id==='D13'&&s.panel===1){
        s.panel=0;this.msg='已恢复查询和线索。请重新计算排名。';
      }
    }
    get S(){return this.host.service;}
    get mat(){return this.host.mat;}
    get rows(){return this.mat.all;}
    refresh(op){this.host.persist();this.host.render(op);}
    read(title,items){this.host.read(title,items.flatMap(([k,v])=>this.parts(k,v||'—')));}
    tabs(key,values){
      return `<nav class="iq-tabs" data-arrows>${Object.entries(values).map(([k,v])=>
        this.btn(key+':'+k,E(v),String(this.s[key])===k,`data-set="${key}" data-v="${k}"`)).join('')}</nav>`;
    }
    range(k,t,step=1,hi){
      const v=this.s[k], [min,max]=limits[k]||[0,hi];
      return `<label class="iq-range">${t}<input data-op="${k}" data-k="${k}" type="range" min="${min}" max="${max}" step="${step}" value="${v}" aria-label="${t}"><output>${v}</output></label>`;
    }
    field(k,t,rows=0){
      const a=`aria-label="${t}" data-k="${k}" ${this.busy?'readonly':''}`,v=E(this.s[k]);
      return rows?`<label class="iq-field">${t}<textarea rows="${rows}" ${a}>${v}</textarea></label>`:
        `<label class="iq-query">${t}<input ${a} value="${v}"></label>`;
    }
    choice(){
      const {list,group}=this.mat;
      const v=this.s.sourceKey||this.s.source!=='all'?group[0]?.key||'':'all';
      return `<div class="ev-source">${this.sel('source','材料范围',[
        ...(!v?[['','材料失效，请重选']]:[]),['all','全部材料'],...list.map(x=>[x.key,(x.m.private?'本机 '+x.m.projectId+' · ':'')+x.m.author+' · '+x.m.title])],v)}
        ${this.btn('original','核对原文',null,this.rows.length?'':'disabled')}${this.btn('import','导入')}</div>`;
    }
    excerpt(text,key,limit=42){
      const a=O.divide(text,limit),i=O.clamp(this.s[key],a.length-1);
      return quote(E(a[i]||'—'))+(a.length>1?line(this.btn('page:'+key+':-','上一段',null,i?'':'disabled')+
        `<span>${i+1} / ${a.length}</span>`+this.btn('page:'+key+':+','下一段',null,i<a.length-1?'':'disabled')):'');
    }
    render(){
      const choose=['D13','D15','D16'].includes(this.id)||this.s.pair==='custom'&&this.id==='D14';
      return `<section class="iq ev ev-${this.id}">${choose?this.choice():''}${this[this.id]()}</section>`;
    }
    after(){}
    stop(){clearInterval(this.timer);this.timer=null;}
    invalidate(){this.stop();this.epoch++;this.busy=false;this.result=null;this.msg='';}
    input(el){
      if(el.type==='range'){el.nextElementSibling.textContent=el.value;return;}
      const k=el.dataset.k;
      if(!k)return;
      this.s[k]=el.value;
      this.invalidate();
      if(k==='a'||k==='b') this.s.edit=0;
      if(k==='query') {
        this.s.passPage=0;this.s.used=[];this.s.hyps=[];this.s.origin='';this.s.hypIndex=-1;
        if(this.id==='D13'&&this.s.hypothesis)this.s.origin='问题已改 · 请另核线索';
      }
      if(k==='hypothesis'){this.s.hypIndex=-1;this.s.origin='';}
      if(k==='answer'&&this.id==='D16') {this.s.grades={};this.s.sentence=0;this.s.claimPage=this.s.citePage=0;}
      this.host.persist();
      // 留下原输入节点，避免打断中文输入法的组字过程。
      if(k==='report'||k==='answer'&&this.id==='D15')return;
      const live=this.host.querySelector('.ev-live');
      if(live) live.innerHTML=this[this.id+'Live']();
      const status=this.host.querySelector('[role=status]');
      if(this.id==='D13'&&status)status.textContent='输入已改。请重新检索。';
      if(this.id==='D15')this.host.persist();
    }
    change(el){
      const s=this.s,k=el.dataset.op;s[k]=+el.value;
      if(k==='edit')this.stop();
      if(k==='budget')s.place=0;
      if(k==='permutations')s.trial=0;

      this.host.render(k);this.host.persist();
    }
    act(k,arg,op,el){
      const s=this.s,v=el.value;
      this.stop();
      if(k==='candidate'&&(v===''||!s.hyps[v])){this.host.render(op);return;}
      switch(k){
        case 'page':s[arg]=Math.max(0,(+s[arg]||0)+(op.endsWith('+')?1:-1));break;
        case 'source':{
          const item=this.mat.list.find(x=>x.key===v);
          this.invalidate();
          Object.assign(s,{source:item?.m.id||'all',sourceKey:item?.key||'',record:'__whole',recordKey:'',
            used:[],target:'',passPage:0,place:0});
          if(this.id==='D14')this.resetPair();
          break;
        }
        case 'original':return this.host.source(this.rows);
        case 'panel':s.panel=+arg;break;
        case 'preset': [s.a,s.b]=F.presets[+arg];s.edit=0;break;
        case 'editMode':s.editMode=arg;s.edit=0;break;
        case 'rewind':s.edit=0;break;
        case 'next':s.edit=Math.min(this.f.total,this.f.n+1);break;
        case 'finish':s.edit=this.f.total;break;
        case 'play':return this.play();
        case 'pause':op='play';break;
        case 'rule':return this.read('编辑距离 · 讲义 2.2',[
          ['行是原串，列是目标串','d(i,0) = i，d(0,j) = j。每次删、插、换各算一步，保持不计。␣ 表示空格。'],
          ['当前格取三项最小值','d(i,j) = min { d(i−1,j)+1，d(i,j−1)+1，d(i−1,j−1)+[aᵢ ≠ bⱼ] }。'],
          ['核对称呼','讲义 2.2 与 4.2 的异写、称号和字与名。字形差距不能决定是否为同一人。']]);
        case 'replay':return this.replay();
        case 'generate':case 'encode':return this.run(k);
        case 'cancel':this.invalidate();this.msg='已停止接收结果。已启动的任务可能仍会完成。';s.panel=0;op='encode';break;
        case 'candidate':s.hypIndex=+v;s.hypothesis=s.hyps[+v].text;s.origin=s.runType;this.invalidate();break;
        case 'place':s.place=+v;break;
        case 'rank':return this.host.source([this.rows[this.result.sorted[+arg][s.place].index]]);
        case 'inputs':return this.read('输入与记录',this.inputs());
        case 'pair':if(s.pair!==arg){s.pair=arg;this.resetPair();}break;
        case 'docA':case 'docB':s[k]=v;this.resetPair(false);break;
        case 'left':case 'right':return this.openVersion(k);
        case 'trial':case 'diff':case 'sentence':s[k]=+v;s.claimPage=s.citePage=0;break;
        case 'decision':s.decision=arg;break;
        case 'retry':this.loadPair(s.pair);break;
        case 'signature':return this.signatures();
        case 'target':s.target=v;s.passPage=0;break;
        case 'use':s.used=s.used.includes(s.target)?s.used.filter(u=>u!==s.target):[...s.used,s.target];break;
        case 'passage':return this.host.source([this.target]);
        case 'cite':{
          if(v && v===this.current?.row?.uid)break;
          const row=this.rows.find(x=>x.uid===v);
          if(v&&!row)break;
          s.grades[s.sentence]=row?{uid:row.uid,cite:row.r.id,weight:null}:{};
          s.citePage=0;break;
        }
        case 'grade':if(this.current?.row)s.grades[s.sentence].weight=+arg;break;
        case 'cited':return this.host.source([this.current.row]);
        case 'example':Object.assign(s,{answer:arg==='lecture'?F.lecture:F.wrong,
          source:'all',sourceKey:'',grades:arg==='lecture'?structuredClone(F.grades):{},sentence:0,panel:0,citePage:0,claimPage:0});break;
        case 'list':return this.read('逐句得分',this.review.items.map((t,i)=>[`第 ${i+1} 句 · ${t.cite||'无引文'} · ${t.row?t.weight??'待判':0}`,t.text]));
        case 'full':return this.read('核读输入',[[el.textContent,s[arg]]]);
      }
      this.host.render(op);this.host.persist();
    }
    D12(){
      const s=this.s;
      return line(F.presets.map(([a,b],i)=>this.btn('preset:'+i,E(a+' → '+b),s.a===a&&s.b===b,'data-do="preset-edit"')).join(''))+
        `<div class="ev-strings">${this.field('a','原串')}${this.field('b','目标串')}</div>
        <div class="ev-live">${this.D12Live()}</div>`;
    }
    D12Live(){
      const s=this.s, x=this.f=F.frame(this.S.A,s.a,s.b,s.editMode,s.edit);
      if(!x)return note('逐格演算每边最多 48 个字符，请缩短输入。原串保留。');
      s.edit=x.n;
      const c=x.current,i=c?.i||0,j=c?.j||0;
      const span=(n,last,max)=>Array.from({length:Math.min(last+1,max)},(_,k)=>k+Math.max(0,Math.min(last-max+1,n-max+2)));
      const rows=span(i,x.A.length,4),cols=span(j,x.B.length,7);
      const coord=(u,v)=>`${u},${v}`;
      const path=new Set(x.prefix.map(p=>coord(p.i,p.j)));
      const role=(u,v)=>u===i&&v===j?'now':x.pathMode?path.has(coord(u,v))?'path':'':!c?'':
        u===i-1&&v===j?'del':u===i&&v===j-1?'ins':u===i-1&&v===j-1?'sub':'';
      const cell=(u,v)=>`<td class="${role(u,v)}">${!x.pathMode&&u&&v&&(u-1)*x.B.length+v>x.n?'·':x.d[u][v]}</td>`;
      const matrix=`<table class="ev-matrix"><thead><tr><th>↘</th>${cols.map(v=>`<th>${letter(x.B[v-1])}</th>`).join('')}</tr></thead>
        <tbody>${rows.map(u=>`<tr><th>${letter(x.A[u-1])}</th>${cols.map(v=>cell(u,v)).join('')}</tr>`).join('')}</tbody></table>`;
      const tabs=this.tabs('editMode',{fill:'动态填表',path:'最短路径'});
      const play=this.timer?this.btn('pause','暂停'):this.btn('play',x.n===x.total?'重播':'播放',null,x.total?'':'disabled');
      const tools=line(this.btn('rewind','回起点')+this.btn('next','下一步',null,'data-do="edit-next" '+(x.n===x.total?'disabled':''))+
        play+this.btn('finish','到终点')+this.btn('rule','公式与出处'));
      const explanation=x.pathMode?
        label(`已执行 ${x.edits} 次编辑 · ${c?c.operation+' '+letter(c.from)+' → '+letter(c.to):'从原串开始'}`)+
        `<h2 class="edit-effect">${E(x.text||'∅')}</h2>`:
        c?label(`比较 ${letter(c.a)} 和 ${letter(c.b)}`)+
        `<div class="ev-cost">${['上 · 删','左 · 插',c.a===c.b?'左上 · 留':'左上 · 换'].map((t,k)=>{
          const cost=k!==2||c.a!==c.b?1:0;
          return `<span class="${['del','ins','sub'][k]}">${t}<br>${c.options[k]-cost} + ${cost}</span>`;
        }).join('')}</div><h2>d(${i},${j}) = min(${c.options.join(', ')}) = ${c.value}</h2>`:
        quote('首列逐字删除，首行逐字插入。')+note('d(i,0) = i　　d(0,j) = j　　␣ 为空格');
      return split(label(`行 ${rows[0]}–${rows.at(-1)} · 列 ${cols[0]}–${cols.at(-1)} · 距离 ${x.distance}`)+matrix,
        tabs+explanation+this.range('edit','进度 / '+x.total,1,x.total)+tools);
    }
    play(){
      const s=this.s;if(this.f.n===this.f.total)s.edit=0;
      this.timer=setInterval(()=>{
        if(!this.host.closest('deck-slide').classList.contains('current')||document.querySelector('dialog[open]')){this.stop();this.host.render();return;}
        s.edit++;
        if(s.edit>=this.f.total)this.stop();
        const focus=document.activeElement?.dataset.op;
        this.refresh(focus==='pause'&&!this.timer?'play':this.host.contains(document.activeElement)?focus:null);
      },950);
      this.refresh('pause');
    }
    D13(){
      const s=this.s;
      const tabs=this.tabs('panel',{0:'问题与线索',1:'两列排名'});
      const controls=this.busy?this.btn('cancel','停止本次任务'):
        this.btn('encode','用同一模型检索',null,'data-do="hyde-retrieve" class="iq-run"');
      const status=`<p role="status" class="iq-note">${E(this.msg||'MiniLM · 本机编码，首次加载约 135 MB（Hugging Face 或本机缓存）')}</p>`;
      if(s.panel===1)return tabs+split(
        label('两次检索的范围相同')+this.range('budget','各取前几段')+
        note('最多 30 段，每段取前两句。只列库内片段，得分为余弦相似度。')+
        line(controls+this.btn('inputs','输入与记录'))+status,this.ranks());
      return tabs+split(this.field('query','原问题',2)+
        line(this.btn('replay','载入三语回放',null,'data-do="load-hyde-example" '+(this.busy?'disabled':''))+
          this.btn('generate','将问题发给模型',null,'data-do="hyde-generate" '+(this.busy?'disabled':'')))+
        note('现场生成只发问题，四种文体各两条。请勿填写私有内容。')+line(controls+this.btn('inputs','输入与记录'))+status,
        this.field('hypothesis','假想答案 · 只作检索线索，可自写',3)+`<div class="ev-live">${this.D13Live()}</div>`);
    }
    D13Live(){
      const s=this.s;
      return (s.hyps.length?this.sel('candidate','候选文体',[
        ...(s.hypIndex<0?[['','自改文字']]:[]),...s.hyps.map((h,i)=>[i,(i+1)+' · '+h.language+' '+(h.angle||'')])],s.hypIndex):'')+
        label(E(s.origin||'自行输入'))+note('检索之后，哪个原文片段能支持你的判断？');
    }
    ranks(){
      const s=this.s,r=this.result;
      if(!r)return quote('请先输入问题与假想答案，再检索。');
      const [a,b]=r.sorted.map(list=>list.slice(0,s.budget));
      s.place=O.clamp(s.place,a.length-1);
      const cell=(rows,other,k)=>{
        const x=rows[s.place];
        return `<section>${label(k?'假想答案':'原问题')}<h2>${this.show(x.id,10)}</h2><strong>${num(x.score)}</strong>
          ${note(other.some(y=>y.uid===x.uid)?'两侧都有':'仅此侧入选')}${this.btn('rank:'+k,'核对出处')}</section>`;
      };
      return this.sel('place','比较名次',a.map((x,i)=>[i,`第 ${i+1} 名　${x.id} / ${b[i].id}`]),s.place)+
        `<div class="ev-columns">${cell(a,b,0)}${cell(b,a,1)}</div>`;
    }
    inputs(){
      const s=this.s,r=this.result;
      return [['原问题',s.query],['假想答案 · '+(s.origin||'自行输入'),s.hypothesis],
        ...(s.origin&&s.hypIndex>=0?[['生成记录',s.runInfo]]:[]),
        ...(r?[[`MiniLM · ${r.docs.length} 段 · ${r.seconds} 秒`,'原查询与假想文档分开编码。以下为文段送入编码器的文字。'],
          ...r.docs.map(x=>[x.id+' · '+this.rows[x.index].m.title,x.text])]:[])];
    }
    replay(){
      const e=this.S.preparedAPI.results.find(x=>x.name==='HyDE三语候选');
      if(!e){this.msg='回放缺失，请自行填写。';this.host.render('replay');return;}
      this.invalidate();
      const hyps=JSON.parse(e.result.output).documents;
      Object.assign(this.s,{query:e.question.split('\n\n')[0],hyps,hypIndex:0,hypothesis:hyps[0].text,
        source:'shide',sourceKey:'',origin:'真实 API 记录 · '+e.result.model,runType:'真实 API 记录 · '+e.result.model,
        runInfo:`${e.time} · ${e.result.model} · 三语各一条。仅回放生成，排名另算。`});
      this.refresh('replay');
    }
    async run(k){
      const s=this.s,S=this.S,gen=k==='generate';
      if(this.busy)return;
      if(!s.query.trim()||!gen&&(!s.hypothesis.trim()||!this.rows.length)){
        this.msg=!s.query.trim()?'请填写问题。':!s.hypothesis.trim()?'请先载入回放或填写假想答案。':'请重新选择材料。';
        this.host.render(k);return;
      }
      if(gen&&(!window.W5Chat?.ready()||window.W5CloudBusy)){
        this.msg='生成未完成。请检查模型接入，或使用三语回放。';this.host.render(k);return;
      }
      const token=++this.epoch,begin=performance.now();
      this.busy=true;this.msg=gen?'正在生成候选…':'正在本机编码…';this.result=null;
      if(gen)window.W5CloudBusy=true;
      this.host.render('cancel');
      try{
        if(gen){
          const run=await S.generate('执行 HyDE。只根据问题写假想文档，不能冒充原文或添加引文。只返回 JSON {"documents":[{"language":"文言","angle":"视角","text":"假想文档"}]}。文言、现代汉语、English、日本語四种文体各两段，每段约 100 字，视角不同。',[],s.query,{maxTokens:3000});
          if(token!==this.epoch)return;
          const hyps=F.hypotheses(run.output),origin='现场生成 · '+run.model;
          Object.assign(s,{hyps,hypIndex:0,hypothesis:hyps[0].text,origin,runType:origin,
            runInfo:`${run.time} · ${run.model} · ${run.seconds} 秒，未发送库内原文。`});
          this.msg='已生成八条候选。';
        }else{
          const docs=F.inputs(S.A,this.rows);
          const v=await S.embedding.encode([s.query,s.hypothesis,...docs.map(x=>x.text)],()=>{
            if(token!==this.epoch)throw Error('已取消');
          });
          if(token!==this.epoch)return;
          this.result={sorted:F.compare(S,docs,v),docs,seconds:((performance.now()-begin)/1000).toFixed(2)};
          s.panel=1;s.place=0;this.msg=`MiniLM · ${docs.length} 段 · 本机实算 ${this.result.seconds} 秒`;
        }
      }catch(e){
        if(token===this.epoch)this.msg=gen?(e.message.startsWith('未完成。')?e.message:
          '生成未完成'+(e.message.includes('401')?'（401）':'')+'，可用三语回放。'):'编码未完成。请检查模型接入，或回到 D10 做字面检索。';
      }finally{
        if(gen)window.W5CloudBusy=false;
        if(token===this.epoch){this.busy=false;this.refresh(this.host.contains(document.activeElement)?k:null);}
      }
    }
    resetPair(clear=true){
      Object.assign(this.s,{decision:'',report:'',trial:0,diff:0,leftPage:0,rightPage:0});
      if(clear)Object.assign(this.s,{docA:'',docB:''});
      this.cache=null;
    }
    async loadPair(pair){
      this.windows[pair]='loading';
      try{
        const res=await fetch(new URL('assets/materials/'+pair+'.txt',document.baseURI));
        if(!res.ok)throw Error();
        const raw=await res.text();
        const a=this.built(pair);
        this.windows[pair]=F.align(this.S.A,M,a.r.text,raw)||'error';
      }catch{this.windows[pair]='error';}
      if(this.s.pair===pair)this.host.render(this.host.contains(document.activeElement)?document.activeElement.dataset.op:null);
    }
    built(pair){
      return O.material(this.S.corpus.sources().filter(m=>!m.private),{source:pair}).all.find(x=>x.r.id===F.pairs[pair][0]);
    }
    edition(row){
      const {m}=row;
      const provenance=F.provenance(row);
      if(provenance)return E(provenance);
      const names={shide:'上海書店 1988 年影印本 · 局部转写',acton:'阿克顿讲演 · Macmillan，1911 年重印本',ogai:'森鴎外 · 筑摩書房，1964 年本'};
      if(!m.private&&Object.hasOwn(names,m.id))return names[m.id];
      return E([...m.edition].length>30?'本机材料 · 点下方按钮核对完整版本':m.edition);
    }
    openVersion(k){
      if(k==='left'||this.s.pair==='custom')return this.host.source([k==='left'?this.left:this.right]);
      this.read('乙 · 公开电子文本',[[this.version,this.locator],['自动对齐的连续句',this.rightText]]);
    }
    signatures(){
      const {x,h}=this.calc;
      this.read('字二元组与最小哈希',[
        ['比较单位','去标点、空白，转小写，取相邻两个字符。两边使用同一随机排列，各取最靠前的二元组。固定种子便于复算。'],
        ['同一排列下首项相同的概率','Pr[min h(A) = min h(B)] = J(A,B)。有限次的命中比例是估计值。'],
        ['交集 · '+x.i,x.inter.join('　')],['并集 · '+x.u,x.union.join('　')],
        ['命中次数',`${h.hits} / ${h.count} = ${num(h.estimate)}`]]);
    }
    D14(){
      const s=this.s,custom=s.pair==='custom';
      const head=this.tabs('pair',{shide:'《史德》',acton:'阿克顿',ogai:'森鴎外',custom:'自选两段'});
      let pick='';
      if(custom){
        const rows=this.rows;
        if(!rows.length)return head+note('没有可比片段，请重选材料。');
        this.left=s.docA?uidOf(rows,s.docA):rows[0];this.right=s.docB?uidOf(rows,s.docB):rows[1]||rows[0];
        pick=`<div class="ev-strings">${['docA','docB'].map((k,i)=>{
          const t=i?this.right:this.left;
          return this.sel(k,i?'乙段':'甲段',[...(!t?[['','重选片段']]:[]),...options(rows)],t?.uid||'');
        }).join('')}</div>`;
        if(!this.left||!this.right)return head+pick+note('旧片段不在所选范围。');
        this.rightText=this.right.r.text;this.version=this.right.m.edition;this.locator=O.position(this.right).locator;
      }else{
        this.left=this.built(s.pair);
        if(!this.left)return head+note('缺少甲段，改用自选两段。');
        if(!this.windows[s.pair])this.loadPair(s.pair);
        const w=this.windows[s.pair];
        if(typeof w==='string')return head+(w==='loading'?note('正在对齐电子文本…'):line(this.btn('retry','重新读取电子文本')));
        this.rightText=w.text;this.version=F.pairs[s.pair][1];this.locator=`电子文本第 ${w.from}–${w.to} 句（自动对齐）`;
      }
      const a=this.left.r.text,b=this.rightText;
      if(this.cache?.a!==a||this.cache.b!==b||this.cache.n!==s.permutations){
        this.calc=F.versions(this.S.A,M,a,b,s.permutations);this.cache={a,b,n:s.permutations};
      }
      const tabs=this.tabs('panel',{0:'版本对读',1:'排列估计',2:'逐字差异',3:'去重判断'});
      const top=head+pick+tabs;
      const refs=line(this.btn('left','甲 · 出处')+this.btn('right','乙 · 出处'));
      if(!this.calc)return top+note('两边都要有至少两个可比较的字符。')+refs;
      const {x,h,changes}=this.calc;
      const exact=`J = ${x.i} / ${x.u} = ${num(x.J)}`;
      if(s.panel===1){
        s.trial=O.clamp(s.trial,h.count-1);
        const p=h.pairs[s.trial];
        return top+split(label('字二元组 · '+exact)+this.range('permutations','排列次数',16)+
          quote(`最小哈希估计　${h.hits} / ${h.count} = ${num(h.estimate)}`)+line(this.btn('signature','集合与公式')),
          this.sel('trial','查看第几次排列',h.pairs.map((p,i)=>[i,`第 ${i+1} 次 · ${p.hit?'相同':'不同'}`]),s.trial)+
          `<div class="ev-columns"><section>甲的首项<h2>${E(p.a)}</h2></section><section>乙的首项<h2>${E(p.b)}</h2></section></div>`+
          note('同一随机次序，分别读出两边最先出现的二元组。'));
      }
      if(s.panel===2){
        s.diff=O.clamp(s.diff,changes.length-1);
        const c=changes[s.diff];
        return top+split(label(`逐字对齐 · ${changes.length} 步编辑`)+quote('各取清理后前 220 字')+
          note('去掉标点、空白和数字，保留字形和大小写。只判断本次范围。')+refs,
          c?this.sel('diff','查看差异',changes.map((t,i)=>[i,`第 ${i+1} 处 · ${t.operation}`]),s.diff)+
            quote(`${letter(c.from)} → ${letter(c.to)}`)+note(`编辑路径到达格 (${c.i}, ${c.j})。∅ 为空位。`):
            quote('所比范围相同。')+note('仍需回看版本和标点。'));
      }
      if(s.panel===3)return top+split(label('以精确 J 判断 · '+exact)+this.range('dupThreshold','阈值',.01)+
        quote(x.J>=s.dupThreshold?'J ≥ 阈值，标记近似重复。':'J < 阈值，未达标。')+refs,
        this.tabs('decision',{keep:'都保留',merge:'合并登记',drop:'舍副本'})+
        this.field('report','决定的理由 · 仅记录，不删除材料',2)+line(this.btn('full:report','读理由'))+
        note('本页做去重判断。重排另见 D24 检索。'));
      return top+split(label('甲 · '+this.show(this.left.r.id,18)+' · '+exact)+
        note(this.edition(this.left))+this.excerpt(a,'leftPage',36)+line(this.btn('left','核对甲本')),
        label('乙 · '+(custom?this.show(this.right.r.id,18):E(this.version)))+note(custom?this.edition(this.right):E(this.locator))+
        this.excerpt(b,'rightPage',36)+line(this.btn('right','核对乙本')));
    }
    D15(){
      const s=this.s;
      return this.tabs('panel',{0:'追踪片段',1:'记录使用'})+split(
        this.field('query','检索词')+(s.panel===1?
          this.field('answer','人工拟答 · 请核对所用段号',3)+line(this.btn('full:answer','通读拟答')):
          this.range('take','取回上限')+this.range('keep','保留上限')+this.range('budget','上下文段数'))+
          note('按 BM25 正分降序截取。进入指拟放入输入，使用由人标记。此页不调用生成模型。'),
        `<div class="ev-live">${this.D15Live()}</div>`);
    }
    D15Live(){
      const s=this.s;
      const docs=this.rows.map(x=>({id:x.r.id,uid:x.uid,text:x.r.text,row:x}));
      const hits=this.S.sparse(s.query,docs);
      // 旧版只存短号，重号不迁移。移出预算即撤回使用标记。
      s.used=s.used.map(k=>uidOf(this.rows,k)?.uid).filter(Boolean);
      const f=F.funnel(hits,s);
      s.used=f.used.map(x=>x.uid);
      const tally=`<div class="ev-count" aria-live="polite">${['取回','保留','进入','使用'].map((t,i)=>`<span>${t}<b>${f.counts[i]}</b></span>`).join('')}</div>`;
      if(!hits.length)return tally+quote(!docs.length?'所选材料没有片段。':s.query.trim()?'没有命中。请核对字形或改换范围。':'请先填写检索词。');
      const byId=new Map(hits.map((x,i)=>[x.uid,i]));
      const ordered=[...hits,...docs.filter(x=>!byId.has(x.uid))];
      this.target=ordered.find(x=>x.uid===s.target)?.row||ordered.find(x=>!x.row.m.private&&x.id==='S6')?.row||ordered[0].row;
      const t=this.target;s.target=t.uid;
      const i=byId.get(t.uid),inside=f.inside.some(x=>x.uid===t.uid);
      return tally+this.sel('target','追踪片段',ordered.map((x,p)=>[x.uid,`${x.id} · ${x.score?'第 '+(p+1)+' 名 / '+num(x.score):'未命中'} · ${x.row.m.title}`]),t.uid)+
        label(this.show(t.r.id,15)+' · '+(i==null?'未命中':f.status(t.uid)))+
        this.excerpt(t.r.text,'passPage',40)+line(this.btn('passage','回到原段')+
          this.btn('use',s.used.includes(t.uid)?'撤销使用':'标记使用',s.used.includes(t.uid),inside?'':'disabled'))+
        (s.panel===1?note('已标使用　'+this.show(f.used.map(x=>x.id).join('、')||'无',40)):'');
    }
    D16(){
      const s=this.s;
      return line(this.btn('example:lecture','讲义示例')+this.btn('example:wrong','导入错例')+
        this.tabs('panel',{0:'逐句核读',1:'编辑回答'}))+
        (s.panel===1?split(this.field('answer','每行一句 · 改写后重新标引定级',5)+
            line(this.btn('full:answer','通读回答'))+note('写 80–120 字，逐句标出依据，再交换核读。'),
            `<div class="ev-live">${this.D16Live()}</div>`):this.D16Live());
    }
    D16Live(){
      // 筛选只限制新选的引文，已有引文和判级按整个材料库核验。
      const {list,group}=this.mat;
      const library=group.length===list.length?this.rows:O.material(list.map(x=>x.m),{source:'all'}).all;
      const s=this.s,r=this.review=F.assess(M,s.answer,s.grades,library);
      s.grades=r.valid;
      s.sentence=O.clamp(s.sentence,r.items.length-1);
      const t=this.current=r.items[s.sentence];
      const score=(title,total,value)=>`<div><b>${title}</b><strong>${value==null?(total?'待判':'无定义'):value.toFixed(2)}</strong>
        <span>${r.pending?'待判':r.sum} ÷ ${total}</span></div>`;
      const summary=`<div class="ev-summary" aria-live="polite">${score('P<sub>w</sub> · 有引文',r.cited,r.P)}${score('R<sub>w</sub> · 全部',r.sentences,r.R)}</div>`;
      if(!t)return summary+note('回答为空，请在“编辑回答”中填写。');
      const reference=t.row;
      const candidates=options(this.rows);
      if(reference&&!this.rows.some(x=>x.uid===reference.uid)){
        const [uid,title]=options([reference])[0];
        candidates.unshift([uid,'已引 · 范围外 · '+title]);
      }
      const info=label((s.answer===F.lecture?'教学构造 · 初始等级据讲义':s.answer===F.wrong?'教学构造 · 导入错例':'自拟回答')+' · 筛选只限新引文');
      const choices=this.sel('sentence','核读哪一句',r.items.map((x,i)=>[i,`第 ${i+1} 句 · ${x.cite||'无引文'} · ${x.row?x.weight??'待判':0} 分`]),s.sentence);
      const grades=`<div data-arrows class="op-line">${[[1,'完全支持'],[.5,'部分支持'],[0,'不支持']].map(([w,l])=>
        this.btn('grade:'+w,l,t.weight===w,reference?'':'disabled')).join('')}</div>`;
      if(s.panel===1)return info+summary+note('无引文句记 0。分母为零时无定义。有新引文时，先逐句判完再计分。');
      return split(info+choices+this.excerpt(t.text,'claimPage',42)+summary+
        line(this.btn('list','看各句得分'))+note('同一总分，分别除以带引文句数和全部句数。'),
        this.sel('cite','引文片段',[['','无引文 · 记 0 分'],...candidates],reference?.uid||'')+
        (reference?label(this.show(reference.r.id,14)+' · '+this.show(F.provenance(reference)||O.position(reference).locator||'位置待查',34))+
          this.excerpt(reference.r.text,'citePage',42)+line(this.btn('cited','版本、原文与译述')):
          quote('哪一段原文能支持这句话？')+note('选定引文后，再由你判断支持程度。'))+grades);
    }
  }
  window.EvidenceLab=Evidence;
})();
