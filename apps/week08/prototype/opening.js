/* 候选，未经教师确认。第八周导入与第一节。公开例由现有材料库读取。 */
(() => {
  'use strict';
  const W = window.W8;
  const { store, DATA, esc: e, pageById, register } = window.Deck;
  const { D02_STAGES, D02_UNITS, D02_MODELS, D02_CRIT, D03_Q, SCALE, METHODS, OBJECTS, FIG_METHODS, DATASETS, SESHAT } = window.W8OpeningData;
  const CB = 'cbdb-wanggui', EX = CB + '-excerpt', KIN = 'wang2022-shenzong';
  const words = {
    远读: '换个单位，才看得见整批材料的格局。', 细读: '细看字句，同时追问版本与语境。',
    边: '连线代表表中所记的关系，一条线可合并多条记录。', 自我中心网络: '从一个人出发收集与他有关的关系。',
    可伸缩阅读: '从格局回查细节，再据细节调整比较。', 语料代表性: '材料覆盖了想要讨论的哪些人或文本？',
    零模型: '保留选定条件，随机改变其他部分，作为比较基准。'
  };
  const btn = (k, v, t, on, cls = '', step = '') => `<button class="${cls}" data-o="${k}" data-v="${e(v)}"${step?` data-step="${step}"`:''}${on == null ? '' : ` aria-pressed="${on}"`}>${t}</button>`;
  const group = (k, pairs, val) => `<div class="o-row" role="group">${pairs.map(([v,t]) => btn(k,v,e(t),String(val)===String(v))).join('')}</div>`;
  const select = (k, label, pairs, val) => `<label class="o-select"><span>${e(label)}</span><select aria-label="${e(label)}" data-field="${k}">${pairs.map(([v,t])=>`<option value="${e(v)}" ${String(v)===String(val)?'selected':''}>${e(t)}</option>`).join('')}</select></label>`;
  const numbered = a => a.map((v,i)=>[i,v]);
  const jump = (id, text) => btn('visit',id,`${id} · ${e(text)} ↗`,null,'o-link');
  const line = t => `<p class="o-note">${t}</p>`;
  const box = (a,b) => `<div class="o-pair"><div>${a}</div><div>${b}</div></div>`;
  const band = (v, n) => `<div class="o-track"><i style="width:${n?100*v/n:0}%"></i></div>`;
  const intro = (title, copy) => `<div class="o-caption">${title}</div><h2>${copy}</h2>`;
  const meter = (v, n, caption) => `<div class="o-meter"><span>${caption}</span><b>${v} <small>/ ${n}</small></b>${band(v,n)}</div>`;
  // 用翻段方向辨认按钮。目标段号会变化，首尾两个按钮还可能指向同一段。
  function focusId(el) {
    const d=el?.dataset;
    if(d?.field)return 'field:'+d.field;
    if(!d?.o)return '';
    return d.o+':'+(d.step||d.v);
  }
  function restore(root,id) {
    if(!id)return;
    const controls=[...root.querySelectorAll('[data-o],[data-field]')];
    const find=key=>controls.find(x=>focusId(x)===key);
    let target=find(id);
    if(!target && id==='detail:1')target=find('fragment:next')||find('detail:');
    if(!target && id==='detail:')target=find('detail:1');
    if(!target && id.startsWith('rowKey:'))target=find('field:rowKey');
    if(!target && id==='clear:')target=find('field:mat');
    target?.focus({preventScroll:true});
  }

  // 页内回查用独立的来路栈，翻页、地图和讲者导航仍由外壳负责。
  const trail = [];
  let moving = false;
  function travel(host,id,origin,stage) {
    const deck = host.closest('deck-container');
    const from = deck.ids[deck.cur];
    if (!deck.ids.includes(id) || id===from) return;
    // 从概念表出发时，每一层分别记住分组、查询、所读词条与段号。
    const resume=from==='D25'?host.rememberLookup?.():null;
    trail.push({from,id,origin,host,control:focusId(origin),resume});
    if (stage) deck.querySelector('readback-through').set('stage',stage);
    moving = true;
    deck.go(id);
    moving = false;
    deck.querySelector('.o-return')?.focus({preventScroll:true});
  }
  document.addEventListener('deck-position', ev=>{
    const deck=ev.target, id=ev.detail;
    deck.querySelector('.o-return')?.remove();
    if (!moving && trail.at(-1)?.id!==id) trail.length=0;
    if (!trail.length) return;
    const t=trail.at(-1), back=document.createElement('button');
    back.className='o-return';
    if(['D23','D24','D25'].some(page=>page===t.from||page===id)){
      back.dataset.escape='true';
      const hint=deck.querySelector('.nav-hint');
      if(hint)hint.textContent=hint.textContent.replace('Esc 地图','Esc 返回');
    }
    back.textContent='返回 '+t.from;
    back.onclick=()=>{
      trail.pop();
      t.resume?.();
      moving=true; deck.go(t.from); moving=false;
      if (t.origin?.isConnected) t.origin.focus({preventScroll:true});
      else restore(t.host,t.control);
    };
    deck.querySelector('.nav-pos').before(back);
  });
  const split = (str,len=82) => Array.from(String(str)).reduce((a,ch,i)=>{
    if (i%len===0) a.push(''); a[a.length-1]+=ch; return a;
  },[]);
  function dictionary(host, origin, word) {
    const terms=DATA.glossary.categories.flatMap(c=>c.terms);
    const d=document.createElement('dialog');
    d.className='o-book'; d.setAttribute('aria-label','本周概念表');
    let t=terms.find(x=>x.term===word)||terms[0], i=0, total=1;
    function paint(focus) {
      const sections=[['释义',t.fields.problem], ...t.paragraphs.map(p=>['正文',p]), ['课上举例',t.fields.classroom],['辨析',t.fields.confusion],['史学用途',t.fields.history],['异名',t.fields.alias]]
        .flatMap(([k,s])=>s?split(s,102).map(v=>[k,v]):[]);
      total=sections.length;
      d.innerHTML=`<div class="o-row"><b>第八周 · 概念表</b>${btn('close','', '返回 Esc')}</div>
        ${select('term','词条',terms.map(x=>[x.term,x.term]),t.term)}
        <div class="o-caption">${e(t.en)} · ${e(t.fields.where)}</div>
        <h2>${e(t.term)} · ${sections[i][0]}</h2><p>${e(sections[i][1])}</p>
        <div class="o-row">${btn('prev','','上一段')} ${i+1} / ${sections.length} ${btn('next','','下一段')}</div>
        <div class="o-row">${jump(t.first_slide,'首见页') }${jump('D25','检索与导入')}</div>`;
      restore(d,focus);
    }
    d.onchange=ev=>{t=terms.find(x=>x.term===ev.target.value);i=0;paint('field:term');};
    d.onclick=ev=>{
      const b=ev.target.closest('button'); if(!b)return;
      const k=b.dataset.o;
      if(k==='prev'||k==='next') {
        i=(i+total+(k==='next'?1:-1))%total; paint(focusId(b)); return;
      }
      const target=b.dataset.v;
      d.close(); d.remove(); origin.focus({preventScroll:true});
      if(k==='visit') {
        if(target==='D25')host.closest('deck-container').querySelector('concept-table')?.lookup(t.term);
        travel(host,target,origin);
      }
    };
    d.oncancel=ev=>{ev.preventDefault();d.close();d.remove();origin.focus({preventScroll:true});};
    document.body.append(d); paint(); d.showModal();
  }
  document.addEventListener('click',ev=>{
    // 从讲解页或词条跨页时，顶部、底部共用同一条返回路径。
    const deck=ev.target.closest?.('button.entry.active[data-entry]')?.closest('deck-container');
    const back=deck?.querySelector('deck-slide.current .r-end') && deck.querySelector('.o-return');
    if(back){ev.stopPropagation();back.click();return;}
    const b=ev.target.closest?.('[data-entry="concepts"]'), h=b?.closest('deck-container')?.querySelector('deck-slide.current .w8-intro');
    if(h && h.id8!=='D25'){ev.stopPropagation();dictionary(h,b,h.s.term||h.terms[0]);}
  },true);

  class Opening extends HTMLElement {
    connectedCallback() {
      this.classList.add('w8-intro');
      this.id8=this.closest('deck-slide').getAttribute('slide-id');
      this.key='w8/'+this.id8;
      this.s={...this.initial,...store.get(this.key,{})};
      if(this.id8==='D01'&&!this.s.bound)this.s.bound=this.s.mat;
      if(this.id8==='D03' && this.s.mq)for(const k of ['u','n','b'])this.s[k]??=this.s.mq[k]||'';
      this.setAttribute('data-needs-pack','');
      this.packChanged=()=>{this.dirty=true;if(this.closest('.current'))this.render();};
      this.setAttribute('data-onshow','');
      this.onShow=()=>{if(this.dirty)this.render();};
      this.addEventListener('click',ev=>{
        const l=ev.target.closest('[data-edge]');
        if(l){this.edge?.(+l.dataset.edge);return;}
        const b=ev.target.closest('[data-o]'); if(!b)return;
        const {o:k,v}=b.dataset;
        if(k==='book')return dictionary(this,b,this.s.term);
        if(k==='visit'||k==='through')return travel(this,k==='visit'?v:'D23',b,k==='through'?v:null);
        if(k==='term'){this.s.term=this.s.term===v?'':v;this.save();return;}
        this.update(k,v);
      });
      this.addEventListener('change',ev=>{
        const t=ev.target;
        if(t.dataset.field && !t.matches('[data-write]'))this.update(t.dataset.field,t.type==='checkbox'?t.checked:t.value);
      });
      this.addEventListener('input',ev=>{
        const t=ev.target;
        if(t.matches('[data-write]')){this.s[t.dataset.field]=t.value;store.set(this.key,this.s);}
      });
      this.addEventListener('keydown',ev=>{
        if(ev.isComposing||ev.keyCode===229)return;
        const b=ev.target.closest('button[data-o]');
        if(b && ['ArrowLeft','ArrowRight'].includes(ev.key)){
          ev.stopPropagation();ev.preventDefault();
          const all=[...b.parentElement.querySelectorAll('button[data-o]')];
          all[(all.indexOf(b)+(ev.key==='ArrowLeft'?all.length-1:1))%all.length]?.focus();
        }
      });
      this.setup?.();this.render();
    }
    update(k,v){this.s[k]=v;this.save();}
    save(){store.set(this.key,this.s);this.render();}
    render(){
      this.dirty=false;
      const focus=this.contains(document.activeElement)?focusId(document.activeElement):'';
      const s=this.s, name=this.tabs?.[+s.tab||0], w=this.terms.includes(s.term)?s.term:'';
      const main=this.view(name);
      this.innerHTML=`${this.tabs?group('tab',numbered(this.tabs),s.tab||0):''}
        <div class="o-main">${main}</div>
        <div class="o-terms"><div class="o-row">${this.terms.map(t=>btn('term',t,t,w===t)).join('')}${w?btn('book','','完整词条 ↗'):''}</div>
        <div aria-live="polite">${w?e(words[w]):e(pageById(this.id8).footer)}</div></div>`;
      restore(this,focus);
    }
  }

  const path=[
    ['选尺度','scale','读图','D03','先选研究单位','一篇墓志，还是一批关系？研究单位一换，能回答的问题也变了。'],
    ['看格局','pattern','挑格局','D05','再看记录的分布','王珪的 97 条社会关系连到 84 个人。谁跟谁相连，取决于从谁的条目出发。'],
    ['问来源','source','回读三条','D04','谁留下了记录？','全表 97 条中，有 73 条属于纪念文字。先把它们拿掉，再看图上还剩下谁。'],
    ['回原文','readback','下判断','D23','回到一篇墓志','《華陽集》卷五十一的志主是李氏。表里一条“作墓志”的关系，能说明怎样的往来？']
  ];
  class Cover extends Opening {
    terms=['远读','细读'];
    setup(){document.addEventListener('w8-through',()=>this.render());}
    view(){
      const i=+this.s.route||0, [,stage,label,id,title,copy]=path[i];
      const done=store.get('w8/D23',{}).done||{};
      // 全表的构成示意，金色为纪念文字，空心为其他记录。
      const points=Array.from({length:97},(_,j)=>{
        const a=j*Math.PI*2/97, x=150+124*Math.sin(a), y=150-124*Math.cos(a);
        return `<circle cx="${x}" cy="${y}" r="2.9" fill="${j<73?'#efbd72':'none'}" stroke="${j<73?'#efbd72':'#a5dbd5'}"/>`;
      }).join('');
      return `<div class="o-cover"><div><div class="o-caption">北京大学历史学系　/　数字人文方法与人工智能</div>
        <h2>机器读出了规律，<br>怎样回到史料？</h2>
        <div class="o-row">${path.map(([t,key],j)=>btn('route',j,`<i class="dot ${done[key]?'on':''}"></i>${t}`,j===i)).join('')}</div>
        <h3>${title}</h3><p>${copy}</p><div class="o-row">${jump(id,i===3?'贯穿练习':'进入课页') }${btn('through',stage,`练习 · ${label} ${done[stage]?'已记':'未记'}`)}</div></div>
        <figure><svg viewBox="0 0 300 300" role="img" aria-label="全表 97 条中 73 条纪念文字">${points}<text x="150" y="153">73</text><text x="150" y="184">纪念文字 / 共 97 条</text></svg><figcaption>王珪社会关系 · 讲义全表</figcaption></figure></div>`;
    }
  }

  const named = m => m.id===EX?'王珪 · 公开节录':m.id===CB?'王珪 · 本机全表':m.id===KIN?'神宗朝亲属网':m.title;
  const network = key => W.Mat.get(key) || (key===CB?W.Mat.get(EX):null);
  const choose = (key,m,l) => select(key,l,W.Mat.list('network').map(n=>[n.id,named(n)]),m?.id);
  const hasRef = r => !!String(r.ref??'').trim() && r.ref!=='[n/a]';
  const memorial = r => W.MEMORIAL.includes(r.type);
  const kind = r=>r.type||'未标类型';
  const tally = (a,f) => a.filter(f).length;
  const valid = r => r && [r.s,r.t].every(v=>v!=null && String(v).trim()) && String(r.s)!==String(r.t);
  function filtered(m,s) {
    const rows=m.edges.filter(valid);
    const types=[...new Set(rows.map(kind))].sort((a,b)=>tally(rows,r=>kind(r)===b)-tally(rows,r=>kind(r)===a));
    const keep=r=>valid(r)&&!s.off.includes(kind(r))&&(!s.memorial||!memorial(r))&&(!s.refOnly||hasRef(r));
    const g=W.graph(m,{keep}), all=W.graph(m,{keep:valid});
    const first=all.edges[0];
    const hub=first&&[first.s,first.t].find(id=>all.edges.every(x=>x.s===id||x.t===id));
    return {g,all,hub,rows,types,shown:rows.filter(keep)};
  }
  function resetRows(s){
    Object.assign(s,{rowKey:'',fragment:0,hit:0,node:'',rank:0,detail:'',recordPage:0});
  }
  const clear = s=>{resetRows(s);Object.assign(s,{off:[],memorial:false,refOnly:false,type:''});};
  const check=(k,v,t)=>`<label class="o-check"><input type="checkbox" data-field="${k}" ${v?'checked':''}>${t}</label>`;
  const pages=(k,n,i)=>n>1?`<div class="o-row">${btn(k,Math.max(0,i-1),'上一段',null,'','prev')} ${i+1} / ${n} ${btn(k,Math.min(n-1,i+1),'下一段',null,'','next')}</div>`:'';
  const chunks=(k,str,i,len=88)=>{
    const pieces=split(str,len);i=Math.min(+i||0,pieces.length-1);
    return `<p>${e(pieces[i])}</p>${pages(k,pieces.length,i)}`;
  };
  function passages(h){
    const v=W.hyJuan(h.juan);
    if(!v||!v.lines[h.line])return [];
    const parts=[];
    for(let j=h.line;j<v.lines.length;j++){
      const line=v.lines[j].slice(j===h.line?(h.pos||0):0);
      if(j!==h.line && line.startsWith('〔篇题〕'))break;
      split(line,96).forEach((txt,n)=>parts.push({txt,j,offset:n*96+(j===h.line?(h.pos||0):0)}));
    }
    return parts;
  }
  const groupNames=['墓誌銘','神道碑','其他纪念文字','推薦／被推薦','書跋','贈言与書信','彈劾等','同僚与詩社'];
  const totals=[54,8,11,8,4,6,4,2];
  class Relations extends Opening {
    terms=['边','自我中心网络'];
    tabs=['看图','筛选','核数','回读','指标'];
    initial={mat:CB,off:[],judge:'',notes:{},tab:'0'};
    setup(){
      this.addEventListener('node-choice',ev=>{
        this.s.node=ev.detail||'';store.set(this.key,this.s);
        const panel=this.querySelector('.o-inspect');
        if(panel)panel.innerHTML=this.inspector();
      });
    }
    changeTable(m){
      const s=this.s;
      if(s.bound && s.bound!==m.id && !(s.bound===CB && m.id===EX && !this.s.seen)){
        s.notes[s.bound]=s.judge; s.judge=s.notes[m.id]||'';clear(s);
      }
      s.bound=m.id; s.seen=true;
    }
    update(k,v){
      const s=this.s;
      if(k==='mat'){this.changeTable(network(v));s.groupPage=0;}
      if(k==='clear'){clear(s);return this.save();}
      if(k==='toggle'){
        const t=this.type;
        s.off=s.off.includes(t)?s.off.filter(x=>x!==t):[...s.off,t];
        resetRows(s);return this.save();
      }
      if(['memorial','refOnly'].includes(k))resetRows(s);
      if(['rowKey','hit'].includes(k)){s.fragment=0;s.detail='';s.recordPage=0;if(k==='rowKey')s.hit=0;}
      if(k==='sort')s.node='';
      if(k==='detail')s.fragment=0;
      if(k==='node')W.NET.sel.set(this.netKey,v);
      super.update(k,v);
    }
    edge(i){
      const r=this.g.edges[i]?.recs[0];
      if(r){this.s.tab='3';this.update('rowKey',String(this.m.edges.indexOf(r)));}
    }
    inspector(){
      const g=this.g,s=this.s,i=g.index.get(s.node);
      if(i==null)return `<p>${this.hub?'每条线都经过同一个人。能从图上看出其余人彼此的关系吗？':'点一个节点看它与多少个节点相连。'}</p>`;
      const {deg,recs,out:od,in:ind}=W.netMetrics(this.netKey);
      return `<p><b>${e(g.nodes[i].label)}</b>　度 ${deg[i]} · ${recs[i]} 条记录${g.directed?` · 出／入 ${od[i]}／${ind[i]}`:''}</p>${btn('tab',4,'查看指标')}`;
    }
    diagram(){
      const {g,hub,s}=this, w=448,h=380;
      if(!g.nodes.length)return this.empty();
      const P=hub?window.W8L.egoPos(g,hub,w,h,id=>memorial(this.rows.find(r=>[String(r.s),String(r.t)].includes(id)))?'0':'1'):
        g.nodes.length>160?g.nodes.map((_,i)=>[w/2+164*Math.sin(i*2*Math.PI/g.nodes.length),h/2+164*Math.cos(i*2*Math.PI/g.nodes.length)]):W.layout(g,{w,h});
      if(g.index.has(s.node))W.NET.sel.set(this.netKey,s.node);else W.NET.sel.delete(this.netKey);
      const graph=W.drawGraph(g,P,{w,h,key:this.netKey,labels:'none',arrows:false,
        color:i=>g.nodes[i].id===hub?'#c65b31':'#fcf8ed',
        edgeColor:x=>x.recs.some(memorial)?'#b54821':'#16716d'});
      const controls=graph.replace(/<button[^>]*data-net="table"[\s\S]*?<\/span>/,'');
      return `<div class="o-graph">${controls}<div>
        <div class="o-caption">${this.rows.some(memorial)?'朱线含纪念文字 · 青线为其余记录':'同一对节点可有多条记录'}</div>
        <div class="o-inspect">${this.inspector()}</div>
        <label>先写一句判断<input data-write data-field="judge" placeholder="这张图能说明……" value="${e(s.judge)}"></label>
        <div class="o-row">${this.rows.some(memorial)?check('memorial',s.memorial,'去掉纪念文字'):''}${btn('tab',3,'选记录回读')}</div>
        ${line('点线看出处，拖点调位置。指标按原表方向计算，图中省略箭头。')}</div></div>`;
    }
    empty(){return `<div role="status">没有可画的关系。${btn('clear','','恢复全部记录')}</div>`;}
    filters(){
      const {s,rows,types,type:t,shown}=this;
      return box(`${intro('保留条件取交集','哪些记录还在图上？')}
        ${rows.some(memorial)?check('memorial',s.memorial,'去掉纪念文字（含他人为中心人物所作）'):''}
        ${check('refOnly',s.refOnly,'只看有出处的记录')}
        <div class="o-row">${btn('clear','','恢复全部记录')}${btn('tab',0,'回图')}</div>`,
        `${select('type','关系类型',types.map(x=>[x,(s.off.includes(x)?'已关 · ':'')+x]),t)}
        ${meter(tally(shown,x=>kind(x)===t),tally(rows,x=>kind(x)===t),'本类保留 / 原有')}
        ${btn('toggle','',s.off.includes(t)?'恢复此类':'排除此类')}
        ${line(`已手动排除 ${s.off.length} 类。独立开关仍生效。`)}`);
    }
    counts(){
      const {s,m,rows,shown}=this;
      const cb=[CB,EX].includes(m.id);
      const counts=cb?W.LECTURE_GROUPS.map(([,keys],i)=>[groupNames[i],r=>keys.includes(r.type)]):this.types.map(t=>[t,r=>kind(r)===t]);
      const pg=Math.min(+s.groupPage||0,Math.floor((counts.length-1)/8));
      return `<div class="o-counts"><div><h3>${cb?'讲义八组 · 各列分开计算':'按原表关系类型计数'}</h3>
        <table><thead><tr><th>类别</th><th>当前</th><th>原表</th>${cb?'<th>讲义</th>':''}</tr></thead><tbody>${counts.slice(8*pg,8*pg+8).map(([label,pred],i)=>`<tr><td>${e(label)}</td><td>${tally(shown,pred)}</td><td>${tally(rows,pred)}</td>${cb?`<td>${totals[i]}</td>`:''}</tr>`).join('')}</tbody></table>
        ${pages('groupPage',Math.ceil(counts.length/8),pg)}</div><div>
        ${meter(tally(shown,memorial),shown.length,'纪念文字')}
        ${meter(tally(shown,x=>/華陽集/.test(x.ref)),shown.length,'出处含《華陽集》')}
        ${meter(tally(shown,r=>!hasRef(r)),shown.length,'未列出处')}
        ${line(cb?'讲义全表 97 条。节录只选其中 6 条纪念文字，另收其余各类全部 24 条。':'计数以当前材料为限。')}</div></div>`;
    }
    reading(){
      const {m,g,shown,s}=this;
      if(!shown.length)return this.empty();
      const label=id=>g.nodes[g.index.get(String(id))]?.label||id;
      const index=new Map(m.edges.map((r,i)=>[r,String(i)]));
      const r=shown.find(x=>index.get(x)===s.rowKey)||shown[0];
      const hits=hasRef(r)?W.findInHuayangji(String(r.ref)):[];
      const hit=hits[s.hit]||hits[0];
      const parts=hit?.juan?passages(hit):[], j=Math.min(+s.fragment||0,parts.length-1);
      const title=`${e(label(r.s))} → ${e(label(r.t))}`;
      if(s.detail && parts.length){
        const part=parts[j];
        return `<div class="o-reader">${line(`《華陽集》四庫全書本 · 维基文库电子录文 · 卷${hit.juan} · 卷内第 ${part.j+1} 行，第 ${part.offset+1} 字起`)}
          <h3>${e(r.ref)} · ${hit.mapped?'篇题对照存疑':'检索候选'}</h3>
          <blockquote>${e(part.txt)}</blockquote>${pages('fragment',parts.length,j)}
          ${btn('detail','','返回边表')} </div>`;
      }
      const isZ=[EX,CB].includes(m.id)&&String(r.t)==='411'&&memorial(r);
      const li=shown.find(x=>String(x.t)==='5028'&&memorial(x));
      const ref=`${r.ref||'未列出处'}${r.note?' · '+r.note:''}`;
      return `<div class="o-read">${select('rowKey','选记录',shown.map(x=>[index.get(x),`${x.row??(+index.get(x)+1)} · ${label(x.s)} → ${label(x.t)} · ${kind(x)}`]),index.get(r))}
        ${box(`${intro(`${r.row!=null?'原边表行':'表内序号'} ${e(r.row??(+index.get(r)+1))} · 年份原值 ${e(r.time_raw??'未设')}`,title)}
          <b>${e(kind(r))}</b>${chunks('recordPage',ref,s.recordPage,64)}`,
        hits.length?`${hits.length>1?select('hit','检索结果',numbered(hits.map(x=>'卷'+x.juan+' · 行'+(x.line+1))),s.hit||0):''}
          ${hit.mapped?'篇题对照存疑 · A-45':'篇题字面命中，须核上下文'}
          ${line(e(hit.evidence||'按题名检索'))}
          ${parts.length?btn('detail','1',`读卷${hit.juan}原文`):line('未取得可回读的录文。')}`:
        `<h3>${hasRef(r)?'未定位到本集原文':'本条未列出处'}</h3>${line(isZ?'讲义 3.5 提示另查李氏条。第 12 行本身没有给出墓志的题名。':hasRef(r)?'请核对出处与版本。当前电子录文未能据此定位。':'不能由此断定原文不存在。')}
          ${isZ&&li?btn('rowKey',index.get(li),'另查李氏条'):''}`)}</div>`;
    }
    metrics(){
      const {s,g}=this;
      if(!g.nodes.length)return this.empty();
      const m=W.netMetrics(this.netKey),sort=s.sort||'deg';
      const order=g.nodes.map((_,i)=>i).sort((a,b)=>m[sort]?.[b]-m[sort]?.[a]);
      const i=g.index.get(s.node)??order[0], p=order.indexOf(i);
      const name=j=>`${j+1} · ${g.nodes[order[j]].label} (${g.nodes[order[j]].id})`;
      return box(`${select('sort','降序',[['deg','度'],['recs','记录数'],['cc','聚类系数'],...(m.b?[['b','介数']]:[])],sort)}
        ${select('node','节点',order.map((v,j)=>[g.nodes[v].id,name(j)]),s.node||g.nodes[i].id)}
        <div class="o-row">${btn('node',g.nodes[order[(p+1)%order.length]].id,'下一位',null,'','next') }${btn('tab',0,'回图')}</div>`,
        `${intro('节点指标 · 本次筛选',e(g.nodes[i].label))}
        <p>度 ${m.deg[i]}　记录 ${m.recs[i]} 条</p>
        ${g.directed?`<p>出度 / 入度　${m.out[i]} / ${m.in[i]}</p>`:''}
        <p>介数 ${m.b?m.b[i].toFixed(2):'未算'}　聚类系数 ${m.cc[i].toFixed(2)}</p>
        ${line('介数未标准化。度只数不同邻居，记录数保留重复。')}`);
    }
    view(tab){
      const s=this.s,m=network(s.mat);
      if(!m||!Array.isArray(m.edges)||!Array.isArray(m.nodes))return `${choose('mat',null,'切换边表')}<p>材料尚未载入或格式不全。请换一份边表。</p>`;
      this.changeTable(m);this.m=m;
      Object.assign(this,filtered(m,s));
      const {rows,shown,hub,g,all,types}=this;
      this.type=types.includes(s.type)?s.type:types[0];
      this.netKey='opening-'+encodeURIComponent(JSON.stringify([m.id,s.off,!!s.memorial,!!s.refOnly]));
      const key=this.netKey;
      if(W.NET.reg.get(key)?.g!==g)W.NET.metrics.delete(key);
      W.NET.reg.set(key,{g,w:448,h:380,lab:false});
      if(!rows.length)return choose('mat',m,'边表')+'无有效两端点，请核对原表。';
      const context=`<div class="o-summary">${choose('mat',m,'边表')}
        <b>${shown.length} / ${rows.length} 条 · ${g.nodes.length-(hub&&shown.length?1:0)} ${hub?'位关系人':'个节点'}</b>
        <span>${rows.length!==m.edges.length?`略去空端点及自环 ${m.edges.length-rows.length} 条`:hub?'不含中心人物':'按编号去重'}</span></div>`;
      return context+({看图:()=>this.diagram(),筛选:()=>this.filters(),核数:()=>this.counts(),回读:()=>this.reading(),指标:()=>this.metrics()}[tab]());
    }
  }

  class Distance extends Opening {
    tabs=['读法','单位','图示','进阶'];
    terms=['细读','远读','可伸缩阅读'];
    initial={st:'1'};
    view(tab){
      const s=this.s;
      if(tab==='读法'){
        const x=D02_STAGES[s.st];
        return box(`${intro('先判断 · 讲义 1.1','远读首先改变了什么？')}
          ${group('ans',[['speed','读的速度'],['unit','研究的单位']],s.ans)}
          ${s.ans?line(s.ans==='speed'?'加快检索，仍可以只读一篇。年表不靠电脑，也能把一批事件按年排列。':'讲义强调先决定看什么单位。把一篇篇墓志改作一条条关系，就能比较各类关系的分布。'):line('从一篇墓志到一张关系表，试换一种读法。')}`,
        `${group('st',numbered(['读一篇','看一批','两端往返']),s.st)}
          <h3>${e(x.name)} · ${e(x.unit)}</h3>
          ${x.quote?`<blockquote lang="en">“${e(x.quote[0])}”</blockquote><p>${e(x.quote[1])}</p>${line('教学转述，非已出版译文 · '+e(x.quote[2]))}`:`<p>${e(x.lesson)}</p>${line(e(x.tag)+' · '+e(x.src))}`}`);
      }
      if(tab==='单位'){
        const u=D02_UNITS.find(t=>t[0]===s.unit)||D02_UNITS[0];
        return box(`${intro('莫莱蒂 · 讲义 1.1','比一篇文字更小，或更大')}
          <p>把手法、主题或文类当作研究单位，能比较的东西变多了，也会失去细节。</p>
          ${line('史学中的年表、世系表、职官表也把许多条记录压缩在一起。')}`,
          `${group('unit',D02_UNITS.map(([u])=>[u,u]),u[0])}
          ${intro(`以“${u[0]}”为单位`,u[1])}${jump(u[2],'换到这一页')}`);
      }
      if(tab==='图示'){
        const i=+s.model||0, [t,example,id]=D02_MODELS[i];
        const drawings=['M15 110L78 72L146 82L220 20M15 15V120H229','M16 30L80 12L158 33L225 19V100L158 117L80 100L16 116ZM80 12V100M158 33V117M42 64L122 52L184 80','M120 10V45M50 86V45H190V86M22 118V86H80V118M160 118V86H218V118'];
        return box(`${intro('Moretti · 2005','三种抽象模型') }
          ${group('model',numbered(['曲线图','地图','树形图']),i)}
          <p>${e(t)}　${e(example)}</p>${jump(id,'课内对照')}`,
          `<svg class="o-sketch" viewBox="0 0 240 132" role="img" aria-label="${t}"><path d="${drawings[i]}"/></svg>${line('教学示意 · 《图表、地图、树》')}`);
      }
      const x=D02_CRIT[s.crit||0];
      return box(`${select('crit','讨论',numbered(D02_CRIT.map(t=>t.who)),s.crit||0)}
          ${intro('进阶 · 扩充甲一 · '+e(x.what),e(x.who))}
          ${x.q?`<p>“${e(x.q[0])}”</p><p>${e(x.q[1])}</p>${line('教学转述，非已出版译文 · '+e(x.q[2]))}`:''}`,
          `<h3>据讲义概括</h3><p>${e(x.body)}</p>${jump(x.try[0],x.try[1])}`);
    }
  }
  const scaleName=k=>SCALE.find(x=>x[0]===k)?.[1]||'未选';
  const resources=s=>DATASETS.filter(x=>(!s.dm||x[3].includes(s.dm))&&(!s.dobj||x[2]===s.dobj));
  class Problems extends Opening {
    terms=['可伸缩阅读','细读'];
    tabs=['分题','自评','方法表','进阶'];
    initial={pick:{},mine:'',mq:{},row:'',col:''};
    update(k,v){
      const s=this.s;
      if(k==='cell'){
        const [i,j]=v.split(',');s.row=METHODS[i];s.col=OBJECTS[j];return this.save();
      }
      if(k==='pick'){s.pick[s.problem||0]=v;return this.save();}
      if(k==='show'){s.show=!s.show;return this.save();}
      if(k==='resetList'){s.dm=s.dobj=s.sel='';return this.save();}
      if(['dm','dobj'].includes(k))s.sel='';
      super.update(k,v);
    }
    view(tab){
      const s=this.s;
      if(tab==='分题'){
        const i=+s.problem||0,q=D03_Q[i];
        return box(`${group('problem',numbered(['一','二','三','四']),i)}
          <h2>${q.q}</h2>${group('pick',SCALE,s.pick[i])}`,
          `<div class="o-bins">${SCALE.map(([v,t])=>`<div>${t}<b>${D03_Q.map((_,j)=>s.pick[j]===v?'一二三四'[j]:'').join('')||'—'}</b></div>`).join('')}</div>
          ${btn('show','',s.show?'收起讲义判断':'看讲义判断')}
          ${s.show?`<h3>第${'一二三四'[i]}题 · ${scaleName(q.a)}　<small>${s.pick[i]?'你选了'+scaleName(s.pick[i]):'尚未作答'}</small></h3><p>${q.why}</p>${line('判断据讲义 1.2，理由为课件补写。')}`:line(`已分 ${Object.keys(s.pick).length} / 4。点题号可改选，再对照讲义。`)}`);
      }
      if(tab==='自评'){
        const input=(k,t)=>`<label>${t}<input data-field="${k}" data-write value="${e(s[k]??s.mq[k]??'')}"></label>`;
        return box(`${intro('用自己的研究问题试一次','哪一步要回到原文？')}
          ${input('mine','我的问题') }${group('mineScale',SCALE,s.mineScale)}`,
          input('u','用什么单位比较？')+input('n','有多少条？能逐条读完吗？')+input('b','回到哪种原文核对？')+line('答案保存在本浏览器。'));
      }
      if(tab==='方法表'){
        const row=Math.max(0,METHODS.indexOf(s.row)),col=Math.max(0,OBJECTS.indexOf(s.col));
        const [sample,id]=FIG_METHODS[row][col];
        return box(`${intro('讲义方法与对象表','换个对象，同一种方法能做什么？')}
          ${select('row','方法',METHODS.map(t=>[t,t]),METHODS[row])}
          ${select('col','对象',OBJECTS.map(t=>[t,t]),OBJECTS[col])}`,
          `<div class="o-matrix">${FIG_METHODS.map((r,i)=>r.map((_,j)=>btn('cell',i+','+j,`<span>${METHODS[i].slice(0,2)} · ${['文献','人物','地点','事件'][j]}</span>`,i===row&&j===col)).join('')).join('')}</div>
          <h3>${sample}</h3>${id?jump(id,'课内对照'):line('讲义示例，未另设演示。')}`);
      }
      const ds=resources(s),d=ds.find(x=>x[0]===s.sel)||ds[0];
      return box(`${intro('进阶 · 扩充丁一',`${ds.length} 项练习资源`)}
        ${select('dm','方法',[['','全部'],...['文本','网络','地理','时序'].map(x=>[x,x])],s.dm)}
        ${select('dobj','对象',[['','全部'],...['人物','地点','文本','事件'].map(x=>[x,x])],s.dobj)}
        ${btn('resetList','','清除筛选')}`,d?`${select('sel','资源',ds.map(x=>[x[0],x[0]]),d[0])}
        <h3>${e(d[0])}</h3><p>${e(d[1])} · ${e(d[4])}</p>${line(e(d[5]))}
        ${d[7]?`<a href="${e(d[7])}" target="_blank" rel="noopener noreferrer">项目入口 ↗</a>`:d[6]?jump('D01','读王珪边表'):''}`:'<p role="status">没有符合条件的资源。可换一个对象或清除筛选。</p>');
    }
  }

  const checkpoints=[
    ['史实','回到一条记录，查原文到底写了谁。',[['D23','回读'],['D14','核验']]],
    ['材料构成','一部文集贡献了多少记录？去掉纪念文字，再看图上的格局。',[['D01','筛选']]],
    ['编码约定','年份栏的 0 和 −1 指什么？同一件事是否记了两个方向？',[['D20','年份'],['D08','查重']]],
    ['模型假设','固定条件后随机连线，眼前的格局还会出现吗？',[['D11','零模型']]]
  ];
  const audit=[
    ['参数从哪里来？','石文指出，汉代中间阶层比例、收入等级取自罗马的参数。'],
    ['各单位独立吗？','十九个行省共用随机参数，埃及一省与帝国的基尼系数相关系数达 0.992。'],
    ['指标怎样算？','攫取率的分母依赖预设人均收入。换掉假设，指标也会随之变化。'],
    ['两边分组一致吗？','罗马单列士兵为中间阶层，汉代没有对应类别。'],
    ['证据能改变结果吗？','筛选前后的基尼系数分布几乎不变，外部证据能施加多大约束？'],
    ['该在哪个尺度比较？','两个帝国相差 0.02，各自内部的行省差距却更大。']
  ];
  function missing(drop){
    const used=SESHAT.rows.filter(x=>!drop||x[2]!=='unknown');
    return {n:used.length,before:tally(used,x=>x[2]==='present'),after:tally(used,x=>x[1]==='present')};
  }
  const fields=[['missing','缺在哪里'],['unit','统计单位'],['edge_meaning','一行的含义'],['time_precision','时间精度'],['nature','材料性质'],['author','编者'],['version','版本'],['license','许可'],['location','位置']];
  function lead(rows,fn,n){
    const map=new Map();
    for(const r of rows){const v=fn(r);map.set(v,(map.get(v)||0)+1);}
    return [...map].sort((a,b)=>b[1]-a[1]).slice(0,n);
  }
  class Sources extends Opening {
    tabs=['对照','四问','缺失值','六问'];
    terms=['语料代表性','零模型'];
    initial={a:CB,b:KIN,q:'material',checked:{},miss:'absent'};
    update(k,v){
      if(k==='done'){this.s.checked[this.s.audit||0]=v;return this.save();}
      if(['a','b','field'].includes(k))this.s.part=0;
      super.update(k,v);
    }
    view(tab){
      const s=this.s;
      if(tab==='缺失值'){
        const drop=s.miss==='drop', {n,before,after}=missing(drop), other=missing(!drop);
        const sym=v=>v==='present'?'有':v==='absent'?'无':'？';
        return box(`${intro('进阶 · 教学构造 · 不使用 Seshat 原数据','“未知”能算作“无”吗？')}
          <table class="o-toy"><tbody>${[['政体',0],['之前',2],['之后',1]].map(([t,j])=>`<tr><th>${t}</th>${SESHAT.rows.map(r=>`<td class="${r[2]==='unknown'?'uncertain':''}">${j?sym(r[j]):r[j][0]}</td>`).join('')}</tr>`).join('')}</tbody></table>
          ${line('社会复杂化前后是否有道德神？问号代表未知。着色的五列随处理方式改变。')}`,
        `${group('miss',[['absent','未知按无'],['drop','整列剔除']],s.miss)}
          ${meter(before,n,'复杂化之前有') }${meter(after,n,'复杂化之后有')}
          <p>${drop?'余下三个政体的前后比例相同，无法判断谁先出现。':'把未知当无，才会看到“之后更多”。'}</p>
          ${line(`${drop?'若将未知按无计':'若剔除含未知的整列'}，之前 ${other.before}/${other.n}，之后 ${other.after}/${other.n}。`)}
          ${line('案例 C-25 · Whitehouse 等 2019 年论文于 2021 年撤回。')}`);
      }
      if(tab==='六问'){
        const i=+s.audit||0;
        return box(`${intro('进阶 · 据扩充甲八、案例 C-24 概括','罗马与汉，能直接比较吗？')}
          ${group('audit',numbered(audit.map((_,j)=>s.checked[j]?'✓'+(j+1):String(j+1))),i)}
          ${line('石晨叶《浅论量化大历史与古代史研究》，《世界历史评论》2026 年第 2 期，第 132—143 页。')}`,
          `<h2>${audit[i][0]}</h2><p>${audit[i][1]}</p>${check('done',s.checked[i],'已核这一问')}`);
      }
      const a=network(s.a), b=network(s.b);
      const picker=`<div class="o-choices">${choose('a',a,'甲') }${choose('b',b,'乙')}</div>`;
      if(!a||!b||![a,b].every(m=>Array.isArray(m.edges)))return picker+'缺少材料，请换表或导入。';
      if(tab==='四问'){
        const keys=['fact','material','coding','model'], i=Math.max(0,keys.indexOf(s.q)), [title,question,links]=checkpoints[i];
        return box(`${group('q',checkpoints.map((x,j)=>[keys[j],x[0]]),keys[i])}
          <h2>${title}</h2><p>${question}</p><div class="o-row">${links.map(x=>jump(...x)).join('')}</div>`,
          `${meter(tally(a.edges,r=>/華陽集/.test(r.ref)),a.edges.length,e(named(a)))}
            ${meter(tally(b.edges,r=>/華陽集/.test(r.ref)),b.edges.length,e(named(b)))}
            ${line('分子为出处栏含《華陽集》的记录数。原表按行计，不合并重复。未注明不代表没有关系。')}`);
      }
      const key=s.field||'missing';
      const choices=select('field','对照项',[...fields,['refs','出处前五项'],['time','年份原值前四项']],key);
      const panel=(m,j)=>{
        const r=m.edges;
        const top=key==='refs'?lead(r,x=>!hasRef(x)?'未列出处':/華陽集/.test(x.ref)?'《華陽集》':String(x.ref).split(/\s*\/\s*/)[1]||String(x.ref).replace(/第\s*\d+\s*行/,'').trim(),5):key==='time'?lead(r,x=>String(x.time_raw??'未设时间栏'),4):null;
        return `<h3>${j} · ${e(named(m))}　${r.length} 行</h3>${top?top.map(([t,n])=>`<div class="o-stat"><span>${e(t)}</span><b>${n}</b></div>`).join(''):`<p>${e(m.card?.[key]||'原表未说明')}</p>`}`;
      };
      return `<div class="o-compare">${picker}${choices}${box(panel(a,'甲'),panel(b,'乙'))}
        ${line(a.id===b.id?'两栏是同一份表。请换一栏再比较。':'按原表行数比较。材料说明据各自数据卡，行数不等于人数。')}</div>`;
    }
  }
  window.W8Opening={Opening,words,btn,group,select,numbered,line,box,band,intro,jump,split,filtered,resources,missing,passages,focusId,restore};
  register('hero-cover8',Cover);
  register('wanggui-lab',Relations);
  register('distant-stages',Distance);
  register('scale-sort',Problems);
  register('source-lab',Sources);
})();
