/* 第八周 D06 · 候选，未经教师确认。复用原句对库与算法。 */
(() => {
  'use strict';
  const {esc, register, store} = window.Deck, W = window.W8;
  const PAPER = 'chengning-t2', TOPIC = 'topic-only', KEY = 'w8/D06/pilot1';
  const f = v => Number.isFinite(v) ? v.toFixed(2) : '—';
  const opt = (id, label, active) => `<option value="${esc(id)}" ${id === active ? 'selected' : ''}>${esc(label)}</option>`;
  const labels = {model:'论文分数', lcs:'公共子序列比', lev:'编辑相似度', jac:'杰卡德系数', cos:'本机余弦'};
  const lineKey = (model, r) => JSON.stringify([model, r.a, r.b]);
  function number(v) {
    if (!['number','string'].includes(typeof v) || !String(v).trim()) return null;
    const n = Number(v);
    return Number.isFinite(n) && n >= -1 && n <= 1 ? n : null;
  }
  function prepare(r, i, n, cache, key) {
    const a = String(r.a ?? ''), b = String(r.b ?? '');
    const good = a.length <= 256 && b.length <= 256 && W.chars(a).length && W.chars(b).length;
    const calc = good ? W.levenshtein(a,b) : null;
    const seq = good ? W.lcsRatio(a,b) : null;
    const gram = good && Math.min(calc.A.length,calc.B.length) >= n ? W.jaccard(a,b,n) : null;
    const live = cache.get(lineKey(key, {a,b}));
    return {...r, a, b, id:r.id || '行'+(r.row ?? i+1), i, calc, seq, gram, live,
      model:good ? number(r.model) : null, paper_edit:number(r.paper_edit),
      lev:calc?.sim ?? null, lcs:seq?.r ?? null, jac:gram?.j ?? null, cos:live?.value ?? null};
  }
  const keep = (v,t) => Number.isFinite(v) ? v + 1e-12 >= t : null;
  const state = (v,t) => keep(v,t) == null ? '缺分' : keep(v,t) ? '入选' : '未入选';
  function summary(rows, method, t, last) {
    const scored = rows.filter(r=>Number.isFinite(r[method]));
    const kept = scored.filter(r=>keep(r[method], t));
    const diff = last ? rows.map(r=>{
      const old = keep(last.scores[r.i],last.t), now = keep(r[method],t);
      if (old === now) return '';
      return now == null ? '缺分' : old == null ? '有分' : now ? '新增' : '移出';
    }) : [];
    return {total:scored.length, count:kept.length, diff};
  }
  function rates(rows,method,t) {
    const marked = rows.filter(r=>r.answer && Number.isFinite(r[method]));
    const yes = marked.filter(r=>r.answer==='yes');
    const found = marked.filter(r=>keep(r[method],t));
    const hits = yes.filter(r=>keep(r[method],t)).length;
    return [found.length ? hits/found.length : null, yes.length ? hits/yes.length : null];
  }
  // 可只读复算。分母只含有分的行，空值和 0 分分开。
  W.intertext = {number, lineKey, prepare, keep, summary, rates};
  function textLine(str, other) {
    const common = new Set(W.chars(other));
    return [...str].map(c=>common.has(c) ? `<mark>${esc(c)}</mark>` : `<span>${esc(c)}</span>`).join('');
  }
  function dialogHead(title) {
    return `<header><h2 id="sim-heading">${title}</h2><button data-do="back" autofocus>返回句对 ×</button></header>`;
  }
  class SimLab extends HTMLElement {
    connectedCallback() {
      this.setAttribute('data-needs-pack','');
      this.s = {mat:PAPER, row:10, t:.90, method:'model', n:1, ...store.get(KEY,{})};
      this.local = new Map(); this.marked = new Map();
      this.model = window.W8Live?.status().embKey || 'bge-small-zh';
      this.packChanged = () => { this.stop(); this.previous=null; this.render(); };
      this.addEventListener('click', e=>this.clickButton(e));
      this.addEventListener('change', e=>this.changeChoice(e.target));
      this.addEventListener('input', e=>{
        if(e.target.id==='sim-th') this.threshold(+e.target.value);
        if(e.target.id==='sim-angle') this.angle(+e.target.value);
      });
      this.addEventListener('pointerdown',e=>{ if(e.target.id==='sim-th') this.dragStart=this.snapshot(); });
      for (const event of ['pointerup','pointercancel','lostpointercapture']) this.addEventListener(event,()=>{ this.dragStart=null; });
      document.addEventListener('w8-live',()=>{
        const L=window.W8Live;
        if (!L || !this.rows) return;
        const key=L.status().embKey;
        if(key!==this.model) {
          this.model=key;
          this.stop(); this.previous=null; this.message='';
          this.prepareRows(); this.paint();
          if(this.dialog.open && this.panel==='live') this.livePanel();
        }
        const running = this.querySelector('[data-running]');
        if(running && this.job?.started) running.textContent=L.status().msg['emb-'+key] || '正在编码…';
      });
      this.render();
    }
    get dialog(){return this.querySelector('dialog');}
    get current(){return this.rows[this.s.row];}
    get method(){return this.s.method;}
    get name(){return this.methodName(this.method);}
    methodName(m){return m==='model' && !this.paper ? '材料预存分' : labels[m];}
    save(){
      const {mat,row,t,method,n}=this.s;
      store.set(KEY,{mat,row:this.current?.own ? 0 : row,t,method,n});
    }
    prepareRows(){
      const base=this.m?.rows || [];
      const list=this.own ? [...base,this.own] : base;
      this.rows=list.map((r,i)=>prepare(r,i,this.s.n,this.local,this.model));
      if(!this.rows[this.s.row]) this.s.row=0;
      for (const r of this.rows) {
        r.answer=this.marked.get(this.markKey(r)) ?? (this.topic && !r.own ? (/化用/.test(r.label) ? 'yes':'no') : '');
      }
    }
    markKey(r){return JSON.stringify([this.s.mat,r.i,r.a,r.b]);}
    render(){
      const materials=W.Mat.list('pairs');
      const m=materials.find(x=>x.id===this.s.mat);
      if (!m || !m.rows?.length) {
        this.innerHTML=`<p role="status">句对表尚未载入或已移除。请检查随课材料或另选一份表。</p>${W.matSelect('pairs',this.s.mat)}<button data-do="reset">回到随课例句</button>`;
        return;
      }
      this.m=m;
      this.paper=m===window.W8_PUBLIC_PACK?.materials[PAPER];
      this.topic=m===window.W8_PUBLIC_PACK?.materials[TOPIC];
      this.prepareRows();
      this.hasStored=this.rows.some(r=>r.model!=null);
      if(!this.hasStored && this.method==='model') this.s.method='lcs';
      const {s}=this;
      this.innerHTML=`<div class="s-toolbar">
        <label>材料 <select data-k="mat">${materials.map(x=>opt(x.id,x===window.W8_PUBLIC_PACK?.materials[PAPER]?'程宁 · 表 2 与正文另例':x===window.W8_PUBLIC_PACK?.materials[TOPIC]?'教学构造 · 七组对照':x.title,s.mat)).join('')}</select></label>
        <button data-do="own">自填句对</button>
        <span class="s-space"></span>
        <button data-do="literal">字面怎么算</button>
        <button data-do="live">本机余弦 <span data-live></span></button>
        <button data-do="reset">复位</button></div>
        <div class="s-stage">
          <section class="s-text" aria-label="对读原句">
            <div class="s-line"><b data-id></b><button data-do="source">核对出处 ↗</button></div>
            <div class="s-poems" data-poems></div>
            <div class="s-read" data-read></div>
          </section>
          <section class="s-control" aria-label="筛选条件">
            <div class="s-line"><label for="sim-method">筛选依据</label><select id="sim-method">${Object.keys(labels).filter(k=>k!=='model'||this.hasStored).map(k=>opt(k,this.methodName(k),this.method)).join('')}</select></div>
            <div class="s-values" data-values></div>
            <input id="sim-th" type="range" aria-label="筛选阈值" min="0" max="1" step="0.01" value="${s.t}">
            <div class="s-preset"><button data-t=".88">0.88</button><button data-t=".90">0.90</button><button data-t=".92">0.92</button><span>分数 ≥ 阈值</span></div>
            <div class="s-result" role="status" data-result></div>
            <p class="s-rule" data-rule></p>
          </section>
        </div>
        <section aria-label="逐组筛选结果" class="s-overview">
          <div class="s-line"><h2 data-summary></h2><button data-do="list">逐句核查 <span data-changes></span> ↗</button><button data-do="rate">进阶 · 标注与评估</button></div>
          <div class="s-strip" data-strip></div>
        </section>
        <dialog aria-labelledby="sim-heading"></dialog>`;
      const box=this.dialog;
      box.addEventListener('close',()=>{ if (this.panel==='live') this.stop(); this.panel=''; });
      this.paint();
    }
    snapshot(){
      return {t:this.s.t, name:this.name, scores:this.rows.map(r=>r[this.method])};
    }
    threshold(t){
      if(t===this.s.t) return;
      this.previous=this.dragStart || this.snapshot();
      this.s.t=t;
      this.querySelector('#sim-th').value=t;
      this.save(); this.paint(false);
      if(this.dialog?.open && this.panel==='rate') this.curves();
    }
    select(i){
      this.s.row=i; this.save(); this.paint();
      if (matchMedia('(max-width:940px)').matches && this.querySelector('.s-text').getBoundingClientRect().top<0)
        this.querySelector('.s-text').scrollIntoView({block:'start'});
    }
    refs(r){
      if(r.own) return ['自填 · 甲','自填 · 乙'];
      if(this.paper && r.id==='CN03') return ['郭璞 · 《文选》','李白'];
      return [r.ref_a || '甲 · 出处待查',r.ref_b || '乙 · 出处待查'];
    }
    paint(poems=true){
      const r=this.current;
      if (!r || !this.dialog) return;
      const q=k=>this.querySelector('[data-'+k+']'), t=this.s.t, k=this.method, v=r[k];
      this.querySelector('#sim-method').value=k;
      const paper=this.paper && !r.own, extra=paper && r.id==='CN11';
      if(poems) {
        const [a,b]=this.refs(r);
        q('id').textContent=r.id+'　·　'+(r.own?'自填句对':paper ? extra?'正文另例':'表 2　第 '+(r.i+1)+' 组':this.topic?'教学构造':'导入材料');
        q('poems').innerHTML=[[a,r.a,r.b],[b,r.b,r.a]].map(([ref,str,other])=>
          `<div><div class="s-author">${esc(ref)}</div><p class="s-verse" style="--len:${Math.min(14,Math.max(5,...[r.a,r.b].map(x=>[...x].length)))}">${textLine(str,other)}</p></div>`).join('');
        q('read').textContent= !r.calc ? '句子缺字或超出逐字表范围，未计分。' : extra ? '仇兆鳌注杜诗时引了谢朓这句。凭这条注文，能断定杜甫作诗时取法谢朓吗？'
          : paper ? (r.id==='CN03'?'两句只有一个“思”字相同。换成字面算法，再看这组还能否入选。':'两句字面重合多少？只看相似度，能判断谁借用了谁的诗句吗？')
          : r.note || '对读两句，检查标出的同字在原句里是否同义。';
      }
      const status=state(v,t), empty=v==null;
      const report=summary(this.rows,k,t,this.previous);
      const missing=this.rows.length-report.total;
      const detail = !r.calc ? '句子缺字或过长' : k==='cos'?'尚未计算':k==='jac'?'没有二字串':'无预存分';
      q('values').innerHTML=`<div><small>${this.name}</small><strong class="${empty?'s-missing':''}">${empty?detail:display(v,t)}</strong></div>
        <span>${empty?'·':Math.abs(v-t)<1e-12?'=':keep(v,t)?'>':'<'}</span><div><small>当前阈值</small><strong>${f(t)}</strong></div>`;
      q('result').innerHTML=`<b class="${empty?'':keep(v,t)?'s-yes':'s-no'}">${empty?'— 暂不判断':keep(v,t)?'✓ 入选':'× 未入选'}</b>${empty?detail:keep(v,t)?Math.abs(v-t)<1e-12?'恰好达到阈值': '高出阈值 '+gap(v,t):'还差 '+gap(t,v)}`;
      q('rule').textContent=paper && k==='model' ? extra?(keep(v,t)?'程宁取 0.90 时排除了这对。现在入选了，诗句本身有变化吗？':'程宁取 0.90 时排除了这对。试把阈值降到 0.88。'):'程宁在表 2 中列出这对。这里照录 BERT-CCPoem 的分数。'
        : k==='cos' ? (this.job?'正在运行，点上方“本机余弦”查看。':r.live ? r.live.info.repo+' · '+r.live.info.runtime:'先点“本机余弦”运行。缺分的句对不进分母。')
        : r.own && k==='model' ? '自填句对没有预存分。请换用字面算法。'
        : (this.topic?'这份材料没有论文模型分。':'')+(k==='model'?'使用导入表中的分数。':k==='jac'?'按'+(this.s.n===1?'单字':'二字串')+'计算交集与并集之比。':'可在“字面怎么算”中查看算式。');
      q('live').textContent=this.job?'运行中':r.live?'已计算':'未计算';
      q('summary').textContent= report.total ? `保留 ${report.count} ／ ${report.total} 组${missing?'　另有 '+missing+' 组缺分':''}` : k==='cos'?'本机余弦尚未计算':'没有可用分数';
      const diff=report.diff.filter(Boolean);
      q('changes').textContent=diff.length?'· '+diff.length+' 组变化':'';
      const strip=q('strip');
      strip.style.setProperty('--cols',Math.min(this.rows.length,12));
      if(strip.children.length!==this.rows.length) strip.innerHTML=this.rows.map(x=>`<button data-index="${x.i}"></button>`).join('');
      this.rows.forEach((x,i)=>{
        const btn=strip.children[i], score=x[k], yes=keep(score,t), mod=report.diff[i];
        const hint=mod || (yes==null?'缺分':yes?'入选':'未入选');
        const text=`${x.id}　${x.a} ／ ${x.b}　${display(score,t)}　${state(score,t)} ${mod||''}`;
        btn.setAttribute('aria-label',text); btn.title=text; btn.setAttribute('aria-pressed',i===r.i);
        btn.className=yes==null?'':yes?'s-in':'s-out';
        btn.innerHTML=`<span>${esc(x.id)}</span><strong>${display(score,t)}</strong><small>${yes==null?'—':yes?'✓':'×'} ${hint}</small>`;
      });
    }
    panelBody(title,html){
      this.dialog.innerHTML=dialogHead(title)+html;
      if(!this.dialog.open) this.dialog.showModal();
      this.dialog.scrollTop=0;
    }
    source(){
      const r=this.current, [a,b]=this.refs(r);
      const original=this.paper && !r.own;
      const extra=original && r.id==='CN11';
      this.panelBody('核对出处 · '+esc(r.id),`<div class="s-source">
        <p>${esc(a)}<br><strong>${esc(r.a)}</strong></p>
        <p>${esc(b)}<br><strong>${esc(r.b)}</strong></p></div>
        ${original ? `<h3>${extra ? '原刊第 79—80 页 · 正文另例':'原刊第 79 页 · 表 2 第 '+(r.i+1)+' 行（PDF 第 5 页）'}</h3>
          <p>程宁《数字人文视域下〈文选〉与唐诗的互文空间》，《清华大学学报（哲学社会科学版）》2023 年第 6 期，第 75—88、222 页。DOI 10.13613/j.cnki.qhdz.003308</p>
          <p>${extra?'据程宁转述，仇兆鳌注杜诗时引了谢朓这句。注家把两句联系起来，杜甫是否取法谢朓还须另证。此例不在表 2 内，未另校仇注原书。':'两句按表 2 的字形照录。表中只列十例，这里的编号由课程编定。'} 论文所载 BERT-CCPoem 分数为 ${f(r.model)}。${extra?'':'原表“编辑距离”栏为 '+f(r.paper_edit)+'。'}</p>
          <p>讲义 2.2 说“高于 0.9”。本页沿用旧页的含等号规则，方便试验恰好达线的情况。十一例都没有恰为 0.90 的分数。</p>` :
          r.own ? '<p>自行输入，仅供本页比较。出处由输入者核对。</p>' :
          `<p>${esc(this.m.title)} · ${esc(this.m.card?.nature)}　${esc(this.m.card?.version)}　${esc(this.m.card?.location)}</p><p>${esc(r.note || '请按导入材料的原行核查。')} ${r.row?'原表行 '+esc(r.row):''}</p>`}
        <p class="s-muted">这里只显示随课节录或导入原句。关闭后保留原先的句对和筛选条件。</p>`);
    }
    list(){
      const {rows,method:k,previous:p}=this, t=this.s.t;
      const {diff}=summary(rows,k,t,p);
      const ordered=rows.slice().sort((a,b)=>Number(!!diff[b.i])-Number(!!diff[a.i]));
      this.panelBody('逐句核查',`<p>${p ? p.name+' ≥ '+f(p.t)+'　→　':'当前条件　'}${this.name} ≥ ${f(t)}。变化的句对排在前面，点一组回读。</p>
        <div class="s-ledger">${ordered.map(r=>{const i=r.i;return `<button data-pick="${i}" class="${diff[i]?'s-changed':''}">
        <b>${esc(r.id)}</b><span>${esc(r.a)}<br>${esc(r.b)}</span>
        <span>${p?display(p.scores[i],p.t)+' '+state(p.scores[i],p.t)+' → ':''}${display(r[k],t)} ${state(r[k],t)}</span>
        <b>${diff[i] || ''}</b></button>`}).join('')}</div>
        <details><summary>逐行比较各算法</summary>
        <p>按当前切分计算杰卡德系数。带 ≠ 的数与原表“编辑距离”栏保留两位小数后不同。</p>
        <div class="s-scroll"><table class="simtable"><thead><tr><th>甲</th><th>乙</th><th>杰卡德</th><th>编辑相似度</th><th>子序列比</th><th>原表“编辑距离”</th><th>${this.methodName('model')}</th><th>本机余弦</th></tr></thead>
        <tbody>${rows.map(r=>`<tr><td>${esc(r.a)}</td><td>${esc(r.b)}</td><td>${f(r.jac)}</td>${[r.lev,r.lcs].map(v=>r.paper_edit!=null && f(v)!==f(r.paper_edit)?`<td class="diff">≠ ${f(v)}</td>`:`<td>${f(v)}</td>`).join('')}<td>${f(r.paper_edit)}</td><td>${f(r.model)}</td><td>${f(r.cos)}</td></tr>`).join('')}</tbody></table></div></details>`);
    }
    literal(){
      const r=this.current, L=r.calc;
      if(!L) return this.panelBody('字面怎么算','<p>两句都要有可比较的文字，每句限 256 个字符。</p>');
      const n=this.s.n, g=r.gram, l=r.seq;
      const set=(x,y)=>[...W.grams(x,n)].filter(c=>!W.grams(y,n).has(c)).map(esc).join('、') || '无';
      this.panelBody('字面怎么算 · '+esc(r.id),`<p>${esc(r.a)}　／　${esc(r.b)}　·　略去空格及常见标点，保留原字形。</p>
        <div class="s-line"><h3>杰卡德系数　${f(r.jac)}</h3><select aria-label="切分" id="sim-gram">${opt(1,'单字',n)+opt(2,'二字串',n)}</select></div>
        ${g ? `<div class="s-sets"><span>仅甲　${set(r.a,r.b)}</span><b>共有　${g.shared.map(esc).join('、') || '无'}</b><span>仅乙　${set(r.b,r.a)}</span></div>
        <p>交集大小 ÷ 并集大小 ＝ ${g.inter} ÷ ${g.uni} ≈ ${f(g.j)}。同一项重复出现只计一次。</p>` : '<p>至少一句不足两字，没有可比的二字串。</p>'}
        <h3>编辑相似度　${f(L.sim)}</h3>
        <div class="s-ops">${L.ops.map(([op,x,y])=>`<span>${esc(x||'∅')} → ${esc(y||'∅')}　${{'=':'保留','+':'插入','-':'删除','~':'替换'}[op]}</span>`).join('')}</div>
        <p>1 − 编辑距离 ÷ 较长句字数 ＝ 1 − ${L.d} ÷ ${Math.max(L.A.length,L.B.length)} ≈ ${f(L.sim)}</p>
        <details><summary>进阶 · 逐格看编辑距离</summary><p>每一步取最小代价。上格加一表示删除，左格加一表示插入，左上格同字加零、异字加一。末格给出最少改动次数。</p>
        <div class="s-scroll" tabindex="0"><table><tr><th></th><th>∅</th>${L.B.map(c=>' <th>'+esc(c)+'</th>').join('')}</tr>${L.D.map((row,i)=>`<tr><th>${esc(L.A[i-1]||'∅')}</th>${row.map(d=>'<td>'+d+'</td>').join('')}</tr>`).join('')}</table></div></details>
        <h3>最长公共子序列比　${f(r.lcs)}</h3>
        <p>保留相同字的先后次序，允许跳字。两倍的公共子序列最大长度 ÷ 两句总字数 ＝ 2 × ${l.lcs} ÷ ${l.total} ≈ ${f(l.r)}。</p>
        ${this.paper && r.paper_edit!=null?`<p>表 2 的“编辑距离”栏为 ${f(r.paper_edit)}。十例与公共子序列比取两位小数后相合，单凭此表还无法确定作者用的算法。</p>`:''}
        <details><summary>进阶 · 余弦看的是夹角</summary><p>二维示意，不用模型。向量 a 水平向右，向量 b 随角度转动。</p>
        <svg viewBox="0 0 260 126" width="270" aria-label="两个向量的夹角"><path d="M10 106H250 M130 10V118" stroke="#999"/><path d="M130 106H246" stroke="#222" stroke-width="3"/><text x="245" y="97">a</text><g id="sim-ray" stroke="#164ec7" stroke-width="4"><path d="M130 106H216l-9 -5m9 5l-9 5"/></g></svg>
        <label>夹角 <input type="range" min="0" max="180" value="60" id="sim-angle"></label><p id="sim-cos"></p></details>`);
      this.angle(60);
    }
    angle(n){
      this.querySelector('#sim-ray').setAttribute('transform','rotate('+(-n)+' 130 106)');
      this.querySelector('#sim-cos').textContent='(a · b) ÷ (‖a‖ × ‖b‖) ＝ cos '+n+'° ≈ '+f(Math.cos(n*Math.PI/180));
    }
    rate(){
      this.panelBody('标注与评估',`<p>哪些句对值得再查？请先给句对标“是”或“否”。教学构造组预填课程标签，可改。未标或缺分的行均不计。这里衡量筛选与标注相合的程度，不能据此认定文学影响。</p>
        <label>${this.name} · 阈值 <input type="range" min="0" max="1" step=".01" value="${this.s.t}" id="sim-rt"></label>
        <div data-curve></div>
        ${this.rows.map(r=>`<label class="s-answer">${esc(r.id)}　${esc(r.a)} ／ ${esc(r.b)}<select data-answer="${r.i}">${opt('','未标',r.answer)+opt('yes','是',r.answer)+opt('no','否',r.answer)}</select></label>`).join('')}<p class="s-muted">标注只保留到刷新。</p>`);
      this.querySelector('#sim-rt').oninput=e=>this.threshold(+e.target.value);
      this.curves();
    }
    curves(){
      const t=this.s.t, data=Array.from({length:101},(_,i)=>rates(this.rows,this.method,i/100));
      const [p,r]=rates(this.rows,this.method,t);
      const paths=[0,1].map(j=>{let pen=false;return data.map((pair,i)=>{
        const v=pair[j]; if(v==null){pen=false;return '';}
        const start=!pen; pen=true; return (start?'M':'L')+(i*4)+' '+(106-v*100)+(start?'h.1':'');
      }).join(' ');});
      this.querySelector('[data-curve]').innerHTML=`<p>阈值 ${f(t)}　<b style="color:#164ec7">精确率 ${f(p)}</b>（入选中标是的比例）　<b style="color:#94401c">召回率 ${f(r)}</b>（标是中入选的比例）</p>
      <svg width="440" viewBox="-22 -2 436 132" role="img" aria-label="阈值从 0 到 1 的精确率实线与召回率虚线">
      <path d="M0 6V106H400M0 6H400" stroke="#98a8b2" fill="none"/><path d="M${t*400} 1v112" stroke="#333"/>
      <g fill="none" stroke-width="3" stroke-linecap="round"><path stroke="#164ec7" d="${paths[0]}"/><path stroke="#94401c" stroke-dasharray="5 6" d="${paths[1]}"/></g>
      <text x="-15" y="12">1</text><text x="-15" y="107">0</text><text x="0" y="125">0</text><text x="392" y="125">1</text></svg><p class="s-muted">横轴为阈值。没有分母处留空。</p>`;
    }
    ownPanel(){
      this.panelBody('自填句对',`<p>每句限 256 个字符。加入后先比较字面。刷新清除自填句。预存分只属于原材料。</p>
        <form><label>句甲<input name="a" placeholder="句甲" required maxlength="256" value="${esc(this.own?.a)}"></label>
        <label>句乙<input name="b" placeholder="句乙" required maxlength="256" value="${esc(this.own?.b)}"></label>
        <p role="alert"></p><button type="submit">加入并按字面比较</button></form><p>也可从顶栏“导入表格”选择句对表，映射 text_a、text_b 及可选的 model_score、source_a、source_b、label。</p>`);
      this.querySelector('form').onsubmit=e=>{
        e.preventDefault(); const form=e.target, a=form.elements.a.value.trim(), b=form.elements.b.value.trim();
        if (!W.chars(a).length || !W.chars(b).length) {form.querySelector('[role=alert]').textContent='请在两句中都填入文字。';return;}
        this.own={a,b,id:'自填',own:true}; this.s.row=this.m.rows.length; this.s.method='lcs';
        this.previous=null; this.dialog.close(); this.render(); this.save(); this.querySelector('#sim-method').focus();
      };
    }
    livePanel(){
      const L=window.W8Live;
      if(!L?.embeddingSpecs) return this.panelBody('本机余弦','<p>浏览器模块未就绪。请通过本机 HTTP 服务重开，或继续用字面和论文分数。</p>');
      const specs=L.embeddingSpecs, key=this.model;
      const v=this.current.live;
      this.panelBody('本机余弦 · 句向量',`<p>用本机模型重新编码本组材料。首次从 jsDelivr 载入 Transformers.js 3.8.1，从 Hugging Face 取 q8 权重，在浏览器内用 WASM 计算。句子不外发。</p>
        <label>模型 <select id="sim-model" ${this.job?'disabled':''}>${Object.entries(specs).map(([k,s])=>opt(k,s.repo+' · '+s.size,key)).join('')}</select></label>
        <p>${esc(this.current.id)}　${v ? '已算 '+v.value.toFixed(4)+' · '+esc(v.info.pooling)+' 池化 · '+esc(v.time)+' · '+v.seconds+' 秒（编码）':'尚未计算'}。更换模型后单独计分。结果只在本次页面内保留。</p>
        <div class="s-line">${this.job?'<button data-do="cancel">取消计算</button><span role="status" data-running>准备载入…</span>':'<button data-do="run" data-emb="1">计算本组余弦</button><button data-do="use">按本机余弦筛选</button>'}</div>
        <p role="status">${esc(this.message)}</p><p>这些模型和论文的 BERT-CCPoem 不同。可以分别调整阈值，不能把分数接成一列。关闭此窗会停止未完成的计算。</p>`);
      this.dialog.querySelector(this.job?'[data-do=cancel]':'#sim-model').focus();
    }
    stop(){
      const job=this.job;
      if(!job) return;
      this.job=null; clearTimeout(job.timer);
      if(job.started) window.W8Live?.stopPairs();
      this.message='已取消，本次未写入分数。';
      this.paint(false);
    }
    run(){
      if(this.job) return;
      const rows=this.rows.filter(r=>r.calc), key=this.model;
      if(!rows.length){this.message='没有可编码的句对。'; this.livePanel(); return;}
      const job=this.job={started:false};
      this.message='2 秒后开始，可取消。';
      this.paint(false); this.livePanel();
      job.timer=setTimeout(async()=>{
        if(this.job!==job) return;
        job.started=true;
        this.message=''; this.livePanel();
        try {
          const result=await window.W8Live.pairCos(rows.map(r=>[r.a,r.b]),key);
          if(this.job!==job) return;
          if(result.info.key!==key || result.cos.length!==rows.length || !result.cos.every(n=>Number.isFinite(n)&&Math.abs(n)<=1)) throw Error('模型或结果不完整');
          const time=new Date().toLocaleString();
          this.previous=this.snapshot();
          rows.forEach((r,i)=>this.local.set(lineKey(key,r),{info:result.info,time,seconds:result.seconds,value:result.cos[i]}));
          this.prepareRows(); this.s.method='cos'; this.save();
          this.message='已算 '+rows.length+' 对。返回即可按本机余弦核查。';
        } catch(err){
          if(this.job!==job) return;
          const why=/fetch|import|load/i.test(err.message)?'模块或权重未能载入。':String(err.message).slice(0,90);
          this.message='计算失败，'+why+'本次未写入分数。可继续用论文分数或字面算法。';
        }
        if(this.job===job){this.job=null; this.paint(false); this.livePanel();}
      },2000);
    }
    changeChoice(el){
      if(el.dataset.k==='mat'){
        this.stop(); this.previous=null; this.own=null; this.message='';
        this.s.mat=el.value; this.s.row=0; this.s.method='model';
        this.render(); this.save(); this.querySelector('[data-k=mat]')?.focus();
      } else if(el.id==='sim-method'){
        this.previous=this.snapshot(); this.s.method=el.value; this.save(); this.paint(false);
      } else if(el.id==='sim-gram'){
        this.previous=this.snapshot(); this.s.n=+el.value;
        this.prepareRows(); this.save(); this.paint(false); this.literal(); this.querySelector('#sim-gram').focus();
      } else if(el.id==='sim-model') window.W8Live.chooseEmbedding(el.value);
      else if(el.dataset.answer!=null) {
        const r=this.rows[+el.dataset.answer]; r.answer=el.value;
        this.marked.set(this.markKey(r),r.answer); this.curves();
      }
    }
    clickButton(e){
      const btn=e.target.closest('button'); if(!btn) return;
      const {index,t,pick,do:action}=btn.dataset;
      if(index!=null) return this.select(+index);
      if(t!=null) return this.threshold(+t);
      if(pick!=null){
        this.dialog.close(); this.select(+pick);
        this.querySelector('[data-do=source]').focus();return;
      }
      switch(action){
        case 'reset':
          this.stop(); this.previous=null; this.message=''; this.local.clear(); this.marked.clear(); this.own=null;
          this.s={mat:PAPER,row:10,t:.9,method:'model',n:1}; this.render(); this.save();
          this.querySelector('[data-do=reset]')?.focus(); return;
        case 'back': this.stop(); this.dialog.close(); return;
        case 'source': case 'list': case 'literal': case 'rate': this.panel=action; this[action]();return;
        case 'own': this.panel=action; this.ownPanel(); return;
        case 'live': this.panel=action; this.livePanel();return;
        case 'run': this.run(); return;
        case 'cancel': this.stop(); this.livePanel();return;
        case 'use': this.previous=this.snapshot(); this.s.method='cos';
          this.save(); this.paint(false); this.dialog.close();return;
      }
    }
  }
  // 临界值不能因显示位数不足而看似达线。
  function display(v,t){
    if(!Number.isFinite(v))return '—';
    return +f(v)===t && Math.abs(v-t)>1e-12 ? (v<t?'＜':'＞')+f(t) : f(v);
  }
  function gap(a,b){return a-b<.005?'不足 0.01':f(a-b);}
  register('sim-lab',SimLab);
})();
