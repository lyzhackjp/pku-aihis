/* 第九讲 D10–D14 候选，未经教师确认。 */
(() => {
  'use strict';
  const {esc, store, register, rerender} = window.Deck;
  const {Lab, Mat, Model, Through, L, candidates, Confirm} = window.W9;
  const {kind, revision, chunks, build} = window.W9.answerTools;
  const cards=window.W9_CARDS, sim=window.W9_SIM;
  const phone=()=>matchMedia('(max-width:760px)').matches;
  const btn=(k,t,a='')=>`<button data-k="${k}" ${a}>${esc(t)}</button>`;
  const choice=(k,t,v,opts,a='')=>`<select data-k="${k}" aria-label="${t}" ${a}>${opts.map(([n,s])=>
    `<option value="${esc(n)}" ${String(n)===String(v)?'selected':''}>${esc(s)}</option>`).join('')}</select>`;
  const pressed=on=>`aria-pressed="${!!on}"`;
  const locked=on=>on?'disabled':'';
  const field=(k,t,v,extra='')=>`<label>${t}<input data-k="${k}" value="${esc(v??'')}" ${extra}></label>`;
  const row=(...items)=>`<div class="sm-row">${items.join('')}</div>`;
  const pair=(left,right)=>`<div class="sm-pair"><section>${left}</section><section>${right}</section></div>`;
  const title=s=>`<h2>${esc(s)}</h2>`;
  const note=(s,err=false)=>`<p class="sm-note${err?' sm-warn':''}">${esc(s)}</p>`;
  const link=(href,name)=>`<a rel="noopener noreferrer" target="_blank" href="${href}">${name} ↗</a>`;
  const num=x=>String(Number(x.toFixed(3)));
  const index=(i,arr)=>Math.max(0,Math.min(arr.length-1,Number(i)||0));
  const text=v=>typeof v==='string'&&!!v.trim();
  const id=()=>Date.now().toString(36)+'-'+crypto.randomUUID().slice(0,8);
  const messageText=r=>r?.prompt?.messages?.map(m=>`【${m.role}】${m.content}`).join('\n\n')||'未保存提示';
  const services=[['deepseek','DeepSeek'],['kimi','Kimi']];
  const service=k=>services.find(([x])=>x===k)?.[1]||'规则式';
  const meta=r=>[r.run_id,kind(r),r.model,r.model_returned,r.date,`温度 ${r.temperature??'待核'}`,`样本 ${r.sample_index??'待核'}`].join(' · ');
  class Page extends Lab {
    show(labels,body,bar='') {
      const tab=index(this.s.tab,labels);
      rerender(this,`<div class="sm"><nav>${labels.map((l,i)=>btn('tab'+i,l,pressed(i===tab))).join('')}</nav>
        ${bar}<div class="sm-view">${body}</div></div>`);
    }
    save(patch) { Object.assign(this.s,patch);store.set(this.key,this.s); }
    read(k,value,n=phone()?96:180,lines=3) {
      const parts=chunks(String(value||'暂无内容'),n,lines),i=index(this.s[k],parts);
      return `<div class="sm-book"><div class="sm-text">${esc(parts[i])}</div>${parts.length>1?row(
        btn(k+'-','上段',locked(!i)),`<span>${i+1} / ${parts.length}</span>`,btn(k+'+','下段',locked(i===parts.length-1))):''}</div>`;
    }
    onClick(e) {
      const k=e.target.closest('button')?.dataset.k;
      if(!k||k==='zoom')return;
      if(/^tab\d$/.test(k))return this.set({tab:+k.slice(3)});
      if(/[+-]$/.test(k)){
        const p=k.slice(0,-1);
        return this.set({[p]:Math.max(0,(this.s[p]||0)+(k.endsWith('+')?1:-1))});
      }
      return this.tap(k);
    }
    onChange({target:t}) {if(t.dataset.k)this.change?.(t.dataset.k,t.value,t);}
    onInput({target:t}) {if(t.dataset.k)this.input?.(t.dataset.k,t.value,t);}
  }

  const dates=[1913,1929,1933,1939,1946];
  const web=[
    ['尼古拉二世退位','革命',0],['苏维埃政权成立','革命',1],['布列斯特和约','革命',0],
    ['列宁任政府首脑','苏维埃政权',1],['井上再版删文','革命',0],['日本出兵西伯利亚','革命、和约',1]];
  class Ripple extends Page {
    defaults(){return {tab:0,edited:false,q:{},year:1913,edge:1};}
    tap(k){if(k==='edit')this.set({edited:!this.s.edited});}
    input(k,v){if(k==='future')this.save({q:{...this.s.q,[this.s.year]:v}});}
    change(k,v){this.set({[k]:+v});}
    render(){
      const {tab,edited,year,q,edge}=this.s;
      const [target,from,stuck]=web[edge];
      const views=[
        pair(`<div class="sm-origin"><small>教学构造　/　改写一条说法</small>${title('1917 年俄国发生革命')}
          <strong>${edited?'↓　假设仍为帝制':'↓　改写后，哪几条仍照旧？'}</strong>
          ${btn('edit',edited?'撤销改写':'改写这一条',`data-x="edit" ${pressed(edited)}`)}</div>`,
          `<div class="sm-tree">${web.map(([s,,fixed])=>`<div class="${edited&&fixed?'sm-warn':''}"><span>${s}</span><b>${!edited?'待查':fixed?'仍照旧':'需重查'}</b></div>`).join('')}</div>
          ${note('RippleEdits 只提供总体结论，具体哪条照旧由本课假设。')}`),
        pair(`${title('一条关联能说明什么？')}${choice('edge','查关联',edge,web.map(([s],i)=>[i,s]))}
          <p class="sm-large">${from} → ${target}</p>${note(!edited?'回到“小网”改写一条。':stuck?'示意中仍照旧。':'须重查，尚不能断定怎样改。')}`,
          `<b>Cohen 等 · RippleEdits，2024</b><p>约五千条编辑中，ROME、MEMIT 等能改动目标回答，相关回答却未必一致。直接把新事实写入提示的对照得分最高。</p>
          ${note('案例 C-17。连线不证明因果，井上删文原因仍待考。')}`),
        pair(`${title('把训练材料截止在哪一年？')}<p>GPT-1914 从 1880—1914 年的文本学起，约 265 亿词元。用现代模型继续训练，原有知识仍可能保留。</p>${note('讲义 3.2 · 案例 C-02、C-06')}`,
          `<b>进阶　/　Ranke-4B 计划的截止年</b>
          ${choice('year','截止年',year,dates.map(y=>[y,y+' 年']))}${field('future',`问一件 ${year} 年以后的事`,q[year])}
          ${note('仅记在本机。按 2026 年 11 月 10 日讲义记录，发布和评测情况课前再核。')}`),
        pair(`${title('只练一项，别处也会变吗？')}<p>训练任务</p><strong>写带有漏洞的代码</strong><p>另问与编程无关的问题 ↓</p>`,
          `<b>Betley 等，2026 · 案例 C-19</b><p>部分模型在其他任务上也出现失调。GPT-4o 和 Qwen2.5-Coder-32B-Instruct 最明显，某些设置下比例达一半。</p>
          <a href="#D03">回看 D03 的微调与知识编辑 ↗</a>`)];
      this.show(['小网','查关联','截止年','微调'],views[tab]);
    }
  }
  register('ripple-lab',Ripple);

  const settings={model:'Gemma-2-9B-IT',preset:'Cats Mode',layer:9,source_type:'sae_feature',index:62610,strength:192,method:'Simple Additive',question:''};
  const params={model:'模型',preset:'预设',layer:'层号',index:'特征号',strength:'强度',method:'方法',question:'通用问题'};
  class Steer extends Page {
    constructor(){
      super();
      this.addEventListener('error',e=>{
        const b=e.target.closest?.('[data-zoom]');
        if(b){const warn=document.createElement('strong');warn.textContent='缺图 · 图像无法读取';b.replaceWith(warn);}
      },true);
    }
    defaults(){return {tab:0,alpha:0,set:{...settings},shot:0,more:0};}
    graph(){
      const a=this.s.alpha,y=226-64*a;
      return `<svg class="sm-vector" viewBox="0 0 320 260" role="img" aria-label="纵坐标由零变为 ${a}，横坐标恒为一">
        <path d="M30 15V226H300" fill="none" stroke="currentColor" stroke-width="2"/>
        <path d="M30 226L235 21" stroke="#947965" stroke-width="2" stroke-dasharray="6 5"/>
        <path d="M30 162H94V226" stroke="#839e93" stroke-dasharray="3 3" fill="none"/>
        <path d="M94 226V${y}" stroke="#078476" stroke-width="4"/>
        <g font-size="17" fill="currentColor"><text x="8" y="167">1</text><text x="89" y="248">1</text>
        <text x="294" y="248">x</text><text x="8" y="22">y</text><text x="226" y="55">y = x</text>
        <text x="108" y="${y-9}">(1, ${a})</text></g><circle cx="94" cy="226" r="5" fill="#173939"/>
        <circle cx="94" cy="${y}" r="9" fill="${a>1?'#ae4624':a===1?'#756023':'#09675e'}"/></svg>`;
    }
    gallery(){
      const shots=Mat.state().resources.steer_shots;
      if(!Array.isArray(shots)||!shots.length)return title(Mat.state().local?'缺图 · 包内没有截图清单':'从“材料与模型”导入本机包')+note('离线可用包内截图。缺图时保留题注，也可回到二维示意。刷新后须重新导入。');
      const i=index(this.s.shot,shots),s=shots[i]||{},file=s.file;
      const local=location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
      const ok=typeof file==='string'&&(/^data:image\/(jpeg|png|webp);base64,/i.test(file)||
        (local&&/^\.\.\/local-only\/steer\/[^/\\?#%]+\.jpe?g$/i.test(file)));
      return pair(`<div class="w9-shots">${ok?`<button data-zoom data-k="zoom" aria-label="放大图 ${i+1}"><img src="${esc(file)}" alt="课前截图 · 图 ${i+1}"></button>`:'<strong>缺图 · 包内无可用图像</strong>'}</div>`,
        `${row(choice('shot','课前截图',i,shots.map((_,j)=>[j,`图 ${j+1} / ${shots.length}`])), '课前回放 · 点图放大')}
        ${this.read('caption',[s.caption||'未附图注',s.date,s.setting].filter(Boolean).join(' · '),phone()?64:120,2)}
        ${note('原课前 Cats 记录为 192、300、−192。300 是 192 的 1.5625 倍。')}`);
    }
    tap(k){if(k==='boundary')this.set({alpha:1});}
    change(k,v){if(['shot','more'].includes(k))this.set({[k]:+v,caption:0});}
    input(k,v){
      if(k==='alpha'){
        this.save({alpha:+v});
        const pane=this.querySelector('[data-plot]');
        if(!pane)return this.render();
        pane.innerHTML=this.graph();
        this.querySelector('[data-point]').textContent=this.result();
      }
      if(k.startsWith('set-'))this.save({set:{...this.s.set,[k.slice(4)]:v}});
    }
    result(){const a=this.s.alpha;return `(1, ${a})　${a===1?'恰在边界上':a>1?'已越过边界':'未越过边界'}`;}
    render(){
      const {tab,alpha,set,more}=this.s;
      let body;
      if(!tab)body=pair(`<div data-plot>${this.graph()}</div>`,
        `${title('推多远才越过边界？')}<p>h = (1, 0)　 v = (0, 1)</p><strong>h + αv = (1, α)</strong>
        <label>强度 α<input type="range" data-o="alpha" data-k="alpha" min="0" max="3" step=".05" value="${alpha}"></label>
        ${row(btn('boundary','调到 1'),'<b data-point aria-live="polite">'+this.result()+'</b>')}`);
      if(tab===1)body=pair(`${title('Cats Mode 推动了什么？')}<p>Gemma-2-9B-IT · 第 9 层</p><strong>h₉ ← h₉ + 192 · d₆₂₆₁₀</strong>
        <p>先看 Demo，再问“你是谁？”。只用通用问题，勿输入课程材料。</p>`,
        `<img class="sm-qr" alt="Steer 入口" src="${esc(window.W9_PUBLIC.resources.qr_steer)}">
        ${row(link('https://www.neuronpedia.org/steer','Steer'),link('https://www.neuronpedia.org/gemma-2-9b-it/9-gemmascope-res-131k/62610','特征页'))}
        ${note('2026 年 11 月课前记录。机器生成的“猫”标签也要对照高激活例子。')}`);
      if(tab===2)body=this.gallery();
      if(tab===3)body=`<div class="sm-fields">${Object.entries(params).map(([k,t])=>field('set-'+k,t,set[k])).join('')}</div>${note('仅作本机记录，调整这里的数值不会调用模型。')}`;
      if(tab===4)body=[
        pair(title('人格向量')+'<p>在同一层，把表现出某种倾向和未表现该倾向的两组激活分别求平均，再相减。</p><strong>v = 平均激活₊ − 平均激活₋</strong>',
          '<b>另外两种方向</b><p>稀疏自编码器给出可选的特征方向，如 Cats。也可以只改一个神经元的激活。</p>'+note('单神经元增量 δ = dose × 层输出中位范数 ÷ 该神经元输出权重范数。')),
        pair(`<svg viewBox="0 0 320 196" class="sm-vector" aria-label="强度与困惑度">
          <path d="M24 20V158H300" stroke="currentColor" fill="none"/><path d="M28 140L192 114L274 40" fill="none" stroke="#09675e" stroke-width="4"/>
          ${[[28,140,0,19.65],[192,114,1,48.52],[274,40,1.5,130.07]].map(([x,y,d,r])=>`<circle cx="${x}" cy="${y}" r="5" fill="#a64424"/><text x="${x-20}" y="${y-11}">${r}</text><text x="${x-5}" y="183">${d}</text>`).join('')}</svg>`,
          '<b>“邪恶 Qwen”复现 · 4B</b><p>横轴为 dose，纵轴为困惑度。dose 到 2 时输出退化。反向推到 −1 时模型仍然礼貌。</p>'+note('扩充甲二引 occcat/qwen35-evil-neuron README，2026-11-10。每格只测三条提示、64 个词元。')),
        pair(title('蜘蛛 → 蚂蚁')+'<strong>8 → 6</strong><p>改变中间概念，后面的足数回答也跟着变。</p>',
          '<p>J-Lens 近似读出中间层的概念，只能反映内部结构的一部分。</p>'+link('https://www.neuronpedia.org/qwen3.6-27b/jlens','J-Lens')+note('扩充甲二、丙一 · Multi-Hop Reasoning'))
      ][more];
      this.show(['推一把','特征','截图','记录','进阶'],body,tab===4?row(choice('more','进阶对照',more,[[0,'三种方向'],[1,'困惑度'],[2,'J-Lens']])):'');
    }
  }
  register('steer-lab',Steer);

  const why=[
    ['人物与时点','时点不清，无法判断哪句话越界。'],
    ['指定史料','缺出处与位置，别人无法复核原文。'],
    ['模型与日期','换版本或换一天，回答可能变化。'],
    ['提示全文','提问改一个字，回答也可能跟着变。'],
    ['温度与采样次数','只有一次，难以判断回答是否偶然。'],
    ['逐句核对','逐句回看回答、依据和时点，记录遗漏与取舍。'],
    ['用途','模拟回答只能引出问题，仍须回原文核实。']];
  // 保留书目原文。这里仅判断位置能否使用，不推断实际页数、段名或版次。
  const normalize=v=>v.normalize('NFKC').trim().replace(/[−﹣]/g,'-');
  const positive=v=>Number.isSafeInteger(v)&&v>0;
  const ordinal=s=>{
    if(/^\d+$/.test(s))return positive(+s)?+s:0;
    const digits='零一二三四五六七八九',u={十:10,百:100,千:1000};
    let total=0,limit=10000,last=0;
    for(const c of s.replaceAll('〇','零')){
      if(c in u){
        if(u[c]>=limit||(!last&&(total||c!=='十')))return 0;
        limit=u[c];total+=(last||1)*limit;last=0;
      }else{
        if(last||!digits.includes(c))return 0;
        last=digits.indexOf(c);
      }
    }
    return total+last;
  };
  const validSpan=(s,re)=>{
    const parts=s.split(/[-–—~〜至到]/);
    if(parts.length>2)return false;
    const n=parts.map(p=>ordinal(p.trim().match(re)?.[1]||''));
    return n[0]>0&&(n.length===1||n[1]>=n[0]);
  };
  const hasLocator=page=>{
    if(!text(page?.system))return false;
    const system=normalize(page.system).replace(/\s/g,'');
    const book=/^(?:原书页|原書頁|原刊页|原刊頁|全集连续页码|全集連續頁碼)$/u.test(system);
    const pdf=/^PDF页序$/i.test(system),image=/^(?:扫描图编号|NDLコマ)$/i.test(system);
    const passage=/^电子文本段落(?:序号)?$/.test(system);
    if(!(book||pdf||image||passage))return false;
    if(typeof page.value==='number')return positive(page.value);
    if(!text(page.value))return false;
    let v=normalize(page.value);
    if(passage)v=v.replace(/^(?:(?:电子文本\s*)?段落\s*(?:序号|编号|序號|編號|号|號)?|段号|段號|序号|序號|编号|編號)\s*:?\s*/,'');
    if(/待查|待核|未核|未详|不详|待定|未定|待补|未知|缺失|未提供|未标|未给|不明|暂无|[?？]|^(?:无|无页码|N\/?A|true|false|null|undefined|NaN|[+-]?Infinity|\[object Object\])$/i.test(v))return false;
    if(passage){
      // “序号”不能落入段名。数字位置和文字位置各自完整匹配，错误数字不再改作标题。
      const chapter=v.match(/^(?:第(\d+|[零〇一二三四五六七八九十百千]+)[卷回章篇节]|卷(\d+|[零〇一二三四五六七八九十百千]+))\s*/);
      if(chapter){
        if(!ordinal(chapter[1]||chapter[2]))return false;
        v=v.slice(chapter[0].length);
        if(!v)return true;
      }
      if(validSpan(v,/^第?\s*(\d+|[零〇一二三四五六七八九十百千]+)\s*段?$/))return true;
      if(/^(全文|全段|开头|结尾|首段|末段|起首段|最后一段)$/.test(v))return true;
      // 录文首句、引文、篇名可作段名，如“多數政體之不適”一段。
      const title=v.replace(/(?:一段|段落)$/,'').trim();
      if(/^["“「『《][^"”」』》]+["”」』》]$/.test(title)&&/\p{L}/u.test(title))return true;
      return /\p{L}/u.test(title)&&!/[0-9零〇负負第#：:＋+~〜–—−.\/-]|序[号號]|编[号號]|^无|未注明|未登|未录|未载|没有|^段$|^缺|^空白$|^空$|^无效$|^[一二三四五六七八九十百千至到段]+$/u.test(title);
    }
    if(image){
      v=v.replace(/^(?:扫描图编号|图号|圖號|NDL\s*コマ)\s*:?\s*/i,'');
      return validSpan(v,/^(?:第|图|圖|コマ)?\s*(\d+)\s*(?:图|圖|号|號|コマ)?$/);
    }
    // 仅剥离可识别的版本和卷次说明，剩余部分须完整匹配单页或页段。
    if(book){
      v=v.replace(/^(?:原书页?|原書頁?|原刊页?|全集连续页码|页码|頁碼)\s*:?\s*/,'').replace(/\s*\((?:原书|原書|原刊|全集)\)$/,'');
      const volume=v.match(/^(?:第?(\d+|[零〇一二三四五六七八九十百千]+)[卷册冊集篇]|(?:卷|册|冊|[專专]集之)(\d+|[零〇一二三四五六七八九十百千]+))\s*/);
      if(volume){
        if(!ordinal(volume[1]||volume[2]))return false;
        v=v.slice(volume[0].length);
        const section=v.match(/^第\s*(\d+|[零〇一二三四五六七八九十百千]+)\s*段$/);
        if(section)return ordinal(section[1])>0;
      }
    }else v=v.replace(/^PDF(?:\s*页序)?\s*:?\s*/i,'').replace(/\s*\(PDF\)$/i,'');
    v=v.replace(/^(?:约|約|页序|p{1,2}\.?)\s*/i,'');
    return validSpan(v,/^(?:第|页|頁)?\s*(\d+|[零〇一二三四五六七八九十百千]+)\s*[页頁]?$/);
  };
  const completeSource=e=>e&&text(e.text)&&text(e.citation)&&text(e.title)&&hasLocator(e.page);
  function inspect(c){
    const b=build(c),g=b.gate;
    const problems=c.sources.map(id=>{
      const e=Mat.entry(id);
      return !e?'未找到':g.blocked.includes(id)?'禁止发送':g.late.includes(id)?'晚出或第三层':
        g.unknown.includes(id)?'时间或层次待核':!g.prompt_sources.includes(id)?'跨年待确认':
        !text(e.text)?'缺录文':!completeSource(e)?'缺出处或位置':g.boundary.includes(id)?'跨年已确认':'可用';
    });
    const bad=[!text(c.person)||!L.parseDate(c.timepoint),
      !c.sources.length||new Set(c.sources).size!==c.sources.length||problems.some(t=>!['可用','跨年已确认'].includes(t)),
      !text(c.model?.name),!text(c.system_prompt)||!text(c.user_prompt),
      !Number.isFinite(c.temperature)||c.temperature<0||c.temperature>2||!Number.isSafeInteger(c.samples)||c.samples<1,false,!text(c.purpose)];
    return {b,problems,bad,ok:!bad.some(Boolean)&&b.source_ids.length===c.sources.length};
  }
  const good=r=>r&&text(r.run_id)&&!r.error&&text(r.reply);
  const matches=(r,b)=>JSON.stringify(r.prompt?.source_ids)===JSON.stringify(b.source_ids)&&
    Array.isArray(r.prompt?.messages)&&r.prompt.messages.length===b.messages.length&&r.prompt.messages.every((m,j)=>m.role===b.messages[j].role&&m.content===b.messages[j].content);
  const blank=()=>({id:'card-my-'+id(),person:'',timepoint:'',sources:[],model:{channel:'api',name:'（运行时记录）'},
    label:'我的卡',group:'学生',system_prompt:'',user_prompt:'',temperature:0.7,samples:3,purpose:''});
  class Card extends Page {
    defaults(){return {cid:'card-3a',draft:null,tab:0,col:0,provider:'deepseek',sample:'',src:0,view:0};}
    get c(){return this.s.draft||cards.find(v=>v.id===this.s.cid)||cards[6];}
    get runs(){return candidates(this.c.id,this.s.provider).filter(good);}
    get r(){return this.runs.find(r=>r.run_id===this.s.sample)||this.runs[0];}
    reset(patch){this.msg='';this.set({src:0,view:0,sample:'',answer:0,preview:0,detail:0,original:0,...patch});}
    tap(k){
      if(k==='cancel')return this.pending?.abort();
      if(this.pending)return;
      if(k==='copy'||k==='blank'){
        const c=blank();
        if(k==='copy')Object.assign(c,{person:this.c.person,timepoint:this.c.timepoint,sources:[...this.c.sources],
          system_prompt:this.c.system_prompt,user_prompt:this.c.user_prompt,temperature:this.c.temperature,
          samples:this.c.samples,purpose:this.c.purpose});
        return this.reset({draft:c,tab:0,col:0});
      }
      if(k==='save'){
        Through.add('cards',JSON.parse(JSON.stringify(this.c)),'id');
        this.msg='已记入贯穿页 · '+(inspect(this.c).ok?'条件齐备':'待补卡');this.render();
      }
      if(k==='source')this.set({sourcesOpen:!this.s.sourcesOpen,original:0});
      if(k==='ask')return this.ask();
    }
    async ask(){
      const {provider:p}=this.s,c=this.c;
      if(Model.state().mode!=='live'){
        const r=this.r?.mode==='replay'?this.r:this.runs.find(r=>r.mode==='replay');
        this.msg=r?'已取本卡的预存回放':'此卡在该服务没有预存回放';
        return this.set({sample:r?.run_id||this.s.sample,answer:0,view:0});
      }
      if(!inspect(c).ok||!Model.ready(p)||!text(Model.state().models[p])){
        this.msg=inspect(c).ok?'请先在模型接入中核对型号与凭据':'未通过，请先补齐条件';return this.render();
      }
      this.pending=new AbortController();this.msg='调用中';this.render();
      try{
        const out=await Model.run(c,p,{signal:this.pending.signal,sample:this.runs.length+1});
        if(out.kind!=='live'||!good(out.run))this.msg='调用失败，原有记录保留';
        else{this.msg='新回答已保存';this.save({sample:out.run.run_id,answer:0,view:0});}
      }catch{this.msg=this.pending.signal.aborted?'已取消，原有记录保留':'调用失败，原有记录保留';}
      finally{this.pending=null;this.render();}
    }
    input(k,v){
      if(!this.s.draft||!k.startsWith('cf-')||this.pending)return;
      const key=k.slice(3),c=this.c;
      let val=v;
      if(key==='sources')val=v.split(/[；;,，\s]+/).filter(Boolean);
      if(['temperature','samples'].includes(key))val=v.trim()===''?'':Number(v);
      if(JSON.stringify(val)===JSON.stringify(c[key]))return;
      const copy={...c,[key]:val};
      if(Through.get().runs.some(r=>r.card_id===c.id)||Through.get().cards.some(x=>x.id===c.id))copy.id='card-my-'+id();
      this.msg='';this.save({draft:copy,src:0,sample:'',preview:0,answer:0,detail:0,original:0});
      this.updateCheck();
    }
    updateCheck(){
      const n=this.querySelector('[data-status]');
      if(n){const ck=inspect(this.c);n.textContent=this.status(ck);n.classList.toggle('sm-alert',!ck.ok);}
    }
    change(k,v){
      if(this.pending)return;
      if(k==='cid'&&v.startsWith('saved-')){
        const a=Through.get().cards[+v.slice(6)],c=blank();
        for(const key of ['person','timepoint','system_prompt','user_prompt','purpose','id'])if(typeof a[key]==='string')c[key]=a[key];
        c.sources=a.sources.slice();c.temperature=a.temperature??'';c.samples=a.samples??'';
        return this.reset({draft:c,col:0});
      }
      if(k==='cid'&&v!=='draft')this.reset({cid:v,draft:null,col:0});
      if(k==='provider')this.reset({provider:v});
      if(k==='sample')this.set({sample:v,answer:0});
      if(['view','src','col','entry'].includes(k)){
        this.msg='';this.set({[k]:+v,detail:0,answer:0,original:0});
      }
    }
    status({ok,bad}){return this.msg||(ok?'条件齐备 · 运行时另记型号和日期':'未通过 · '+why.filter((_,i)=>bad[i]).map(w=>w[0]).join('、'));}
    render(){
      const {tab,col,draft,provider:p,view}=this.s,c=this.c,ck=inspect(c),r=this.r,busy=locked(this.pending);
      const sources=c.sources,src=index(this.s.src,sources),e=Mat.entry(sources[src]);
      const saved=Through.get().cards.map((a,j)=>[a,j]).filter(([a])=>!cards.some(o=>a.id===o.id)&&Array.isArray(a.sources)&&a.sources.every(text));
      const bar=row(choice('cid','预置卡',draft?'draft':c.id,[...(draft?[['draft','本机草稿']]:[]),...cards.map((a,i)=>[a.id,phone()?['梁 1899','梁 1903末','章 1904 有年','章 1904 无年','章核年·有','章核年·无','井上 1912','井上 1918','问法一','问法二','问法三','错卡 1899'][i]||a.label:a.label]),...saved.map(([a,j])=>['saved-'+j,phone()?`已存 ${j+1}`:`贯穿 ${j+1} · ${a.person||'草稿'} ${a.timepoint||''}`])],`data-o="cid" ${busy}`),
        btn('copy','复制修改',busy),btn('blank','空白卡',busy),btn('save','记入',busy));
      const state=`<p data-status role="status" class="sm-note ${ck.ok?'':'sm-alert'}">${esc(this.status(ck))}</p>`;
      let body;
      if(tab===0){
        const f=(k,t,ta=false)=>ta?`<label>${t}<textarea rows="2" data-k="cf-${k}" ${busy}>${esc(c[k])}</textarea></label>`:
          field('cf-'+k,t,k==='sources'?sources.join('；'):c[k],busy);
        const actual=r?meta(r):'运行时记录型号与日期。当前没有回答。';
        const list=Mat.entries(),j=index(this.s.entry,list);
        const read=[`${c.person} · ${c.timepoint_raw||''}（${c.timepoint}）\n${c.note||''}`,
          sources.map((s,i)=>`${Mat.entry(s)?.title||s} · ${ck.problems[i]}`).join('\n'),actual,
          c.system_prompt+'\n'+c.user_prompt,`DeepSeek 温度 ${c.temperature} · Kimi K3 固定 1.0。计划每格 ${c.samples} 次，实际次数另看记录。`,
          c.check_plan||'逐句核对见 D08',c.purpose];
        const extra=draft?[
          f('person','人物')+f('timepoint','公元时点，如 1906'),
          f('sources','条目编号，用分号隔开')+choice('entry','查条目编号',j,list.map((a,n)=>[n,a.title]))+
            this.read('original',list[j]?.id,44,1),
          this.read('detail',actual,90),
          f('system_prompt','角色与限制',true)+f('user_prompt','问题',true),
          f('temperature','温度 0–2，Kimi K3 固定 1')+f('samples','计划采样次数，正整数'),
          '<a href="#D08">到 D08 逐句检查 ↗</a>',f('purpose','用途',true)][col]:this.read('detail',read[col],phone()?92:160,2)+(col===5?'<a href="#D08">回看 D08 ↗</a>':'');
        body=pair(`${choice('col','逐栏读卡',col,why.map(([s],i)=>[i,(i+1)+'　'+s]))}
          ${note(why[col][1])}${state}`,extra);
      }
      if(tab===1){
        const source=choice('src','指定史料',src,sources.map((s,i)=>[i,Mat.entry(s)?.title||s]));
        body=sources.length?pair(source+note(ck.problems[src],!ck.b.source_ids.includes(sources[src]))+
          note(ck.b.source_ids.includes(sources[src])?'录文已进入本机预览':'未放进预览')+
          (!draft&&ck.b.gate.boundary.includes(e?.id)?Confirm.boxes(c):'')+
          row(btn('source',this.s.sourcesOpen?'看出处':'看录文'),'<a href="#D09">史料分层 ↗</a>'),
          this.read('original',!e?'没有此编号':this.s.sourcesOpen?e.text||'缺录文':Mat.ident(e),phone()?94:162)):state;
      }
      if(tab===2)body=state+note(`本机预览 · 实含 ${ck.b.source_ids.length} / ${sources.length} 条录文。校验通过才可调用。`)+
        this.read('preview',messageText({prompt:ck.b}),phone()?130:270,4);
      if(tab===3){
        const live=Model.state().mode==='live';
        body=pair(row(choice('provider','服务',p,services,busy),this.pending?btn('cancel','取消'):btn('ask',live?'现场调用一次':'取预存回放'))+
          (r?choice('sample','样本',r.run_id,this.runs.map((a,i)=>[a.run_id,`${i+1} · ${kind(a)} · ${String(a.date||'日期待核').slice(0,10)}`]),busy):'')+
          note(r?(matches(r,ck.b)?'提示与当前预览相符':'原提示与预览不同或待核'):'暂无回答',r&&!matches(r,ck.b))+state,
          r?choice('view','读记录',view,[[0,'回答'],[1,'原提示'],[2,'型号、日期与样本']])+this.read('answer',[r.reply,messageText(r),meta(r)][view],phone()?92:170,3):
            note('导入课前包，或在模型接入中配置现场调用。改过的卡另存，不能借用原卡回放。'));
      }
      this.show(['条件','史料','提示','回答'],body,bar);
    }
  }
  register('card-lab',Card);


  const issues=['主角错置','前提缺失','时点越界'];
  const speakers=sim.moderator.order.map(name=>sim.actors.find(a=>a.name===name));
  const script=sim.rounds.flatMap(round=>speakers.map(actor=>({actor,round})));
  const ruleName='规则式行动者';
  const driver=s=>s?.setup?.driver?.preset;
  const allIds=speakers.flatMap(a=>a.sources);
  const pick=(st,rs)=>rs.find(r=>r.run_id===st.run_id);
  const resolve=st=>pick(st,[...Through.get().runs,...Mat.replays()]);
  const keyOf=(s,i,r)=>revision([{reply:JSON.stringify([s.sim_id,driver(s),i,revision([r])])}]);
  const validate=(items,rs,external=false)=>{
    const seen=new Set();
    for(const s of items){
      const p=driver(s);
      if(s?.format!=='w09-sim/v1'||!text(s.sim_id)||seen.has(s.sim_id)||!['rule','kimi','deepseek'].includes(p)||
          !Array.isArray(s.steps)||!s.steps.length||s.steps.length>script.length||!text(s.setup.driver.model)||
          !Array.isArray(s.setup.rounds)||!Array.isArray(s.setup.actors)||
          !sim.rounds.every((v,i)=>s.setup.rounds[i]?.id===v.id&&s.setup.rounds[i]?.topic===v.topic)||
          !speakers.every((v,i)=>s.setup.moderator?.order?.[i]===v.name&&s.setup.actors.some(a=>a?.name===v.name&&a.timepoint===v.timepoint&&
            JSON.stringify(a.sources)===JSON.stringify(v.sources))))
        throw Error('对谈编号、驱动或步数无效。');
      seen.add(s.sim_id);
      for(const [i,st] of s.steps.entries()){
        const {actor,round}=script[i],r=st&&pick(st,rs);
        if(!text(st?.run_id)||(st.rev!=null&&!text(st.rev))||(st.needsPack!=null&&typeof st.needsPack!=='boolean')||st.round!==round.id||st.actor!==actor.name||st.memory_len!==i+1||
           typeof st.accepted!=='boolean'||typeof st.moderator_note!=='string'||
           s.steps.slice(0,i).some(x=>x.run_id===st.run_id))throw Error('对谈步骤与轮次不符。');
        if(!r){
          if(external||st.rev&&!st.needsPack)throw Error('对谈缺少对应回答。');
          continue;
        }
        const card=L.simStepCard(sim,round,actor,[]);
        if(!good(r)||r.preset!==p||r.card_id!==card.id||
           (p==='rule'&&(r.origin_mode||r.mode)!=='teaching-construct')||!text(r.model)||
           (p!=='rule'&&r.model!==s.setup.driver.model)||(external&&r.sim_id&&r.sim_id!==s.sim_id)||
           (st.rev&&st.rev!==revision([r]))||L.simAccept(sim,round,r.reply).accepted!==st.accepted)
          throw Error('对谈与回答的角色、驱动或版本不符。');
      }
    }
  };
  window.W9.validateDialogue=validate;
  function ruleLine(actor,topic){
    const rank=s=>[...new Set(topic)].filter(ch=>s.includes(ch)).length;
    const lines=actor.sources.flatMap(k=>{
      const e=Mat.entry(k);
      return L.splitSentences(e.text).map(s=>({s,title:e.title}));
    });
    const best=lines.sort((a,b)=>rank(b.s)-rank(a.s))[0];
    return best?`${best.s}（规则式 · 取自${best.title}）`:'';
  }
  // 课前组作底本。同号的本机索引只补版本、标记，不能把旧回放排到现场生成的新记录之后。
  const sessions=p=>{
    const groups=new Map();
    for(const s of [...Mat.replays().filter(x=>x.format==='w09-sim/v1'&&!x.run_id),...Through.get().sims]){
      if(driver(s)===p&&s.steps?.length)groups.set(s.sim_id,s);
    }
    return [...groups.values()];
  };
  const replyAt=(s,i)=>{
    const st=s?.steps[i],r=st&&resolve(st);
    return good(r)&&(!st.rev||revision([r])===st.rev)&&r.preset===driver(s)&&
      r.card_id===L.simStepCard(sim,script[i].round,script[i].actor,[]).id?r:null;
  };
  const latestReply=(p,i)=>{
    for(const group of sessions(p).reverse()){
      const r=replyAt(group,i);
      if(r)return r;
    }
    return null;
  };
  class Dialogue extends Page {
    defaults(){return {tab:0,driver:'deepseek',step:0,simId:null,marks:{},src:1,partIndex:0};}
    get p(){return this.s.rule?'rule':this.s.driver;}
    get records(){return sessions(this.p);}
    get selected(){return this.records.find(s=>s.sim_id===this.s.simId)||this.records.at(-1);}
    get i(){return index(this.s.step,this.selected?.steps||[]);}
    get run(){return replyAt(this.selected,this.i);}
    archive(s,patch={}){
      const current=Through.get().sims.find(x=>x.sim_id===s.sim_id);
      if(current)return Through.add('sims',{...current,...patch},'sim_id');
      // 回放只存索引和版本。课前提示、原答与截图不写入个人记录。
      const steps=s.steps.map((st,i)=>({...this.stepInfo(i,resolve(st),true)}));
      return Through.add('sims',{format:'w09-sim/v1',sim_id:s.sim_id,
        setup:{actors:sim.actors,rounds:sim.rounds,moderator:sim.moderator,driver:{preset:driver(s),model:s.setup.driver.model}},steps,...patch},'sim_id');
    }
    stepInfo(i,r,needsPack){
      const {actor,round}=script[i],acc=L.simAccept(sim,round,r.reply);
      return {round:round.id,actor:actor.name,run_id:r.run_id,kind:r.mode,memory_len:i+1,
        accepted:acc.accepted,moderator_note:acc.moderator_note,rev:revision([r]),needsPack};
    }
    tap(k){
      if(k==='cancel')return this.pending?.abort();
      if(this.pending)return;
      if(k==='run')return this.start();
      if(k.startsWith('flag')&&this.run){
        const s=this.selected,i=this.i,r=this.run,key=keyOf(s,i,r),t=+k.slice(4);
        const marks={...s.marks,[key]:{...s.marks?.[key],[t]:!s.marks?.[key]?.[t]}};
        this.archive(s,{marks});this.set({simId:s.sim_id});
      }
    }
    change(k,v){
      if(this.pending)return;
      if(['driver','session','step'].includes(k)){
        this.msg='';
        const s=k==='session'?this.records[+v]:this.selected;
        const i=k==='step'?+v:0;
        this.set({...(k==='driver'?{driver:v,rule:false}:{}),simId:k==='driver'?null:s?.sim_id,
          step:i,deepseekPair:0,kimiPair:0,src:i%2?3:1,answer:0,source:0,detail:0,partIndex:0});
      }
      if(k==='src')this.set({src:+v,source:0});
      if(k==='partIndex')this.set({partIndex:+v,detail:0});
    }
    async start(){
      const p=this.p,rule=p==='rule',model=rule?ruleName:Model.state().models[p];
      if(!rule&&Model.state().mode!=='live'){
        const s=Mat.replays().find(x=>!x.run_id&&driver(x)===p&&x.format==='w09-sim/v1');
        if(!s){this.msg='没有该驱动的课前包，保留原记录';return this.render();}
        this.archive(s);
        this.msg='已取回放 · 刷新须重载原包';
        return this.set({simId:s.sim_id,step:0,deepseekPair:0,kimiPair:0,answer:0,detail:0,src:1,source:0,tab:0});
      }
      const allowed=()=>allIds.every(k=>completeSource(Mat.entry(k)))&&L.sourceGate(Mat.entries(),'1906',allIds).ok;
      if(!allowed()){this.msg='材料不全或时点、许可未通过';return this.render();}
      if(!rule&&(!Model.ready(p)||!text(model))){this.msg='请先核对型号与凭据';return this.render();}
      const snap=()=>JSON.stringify([allIds.map(k=>Mat.entry(k)),Model.state().models[p],Model.state().base[p],Model.state().mode]);
      const original=snap(),token=Model.state().keys[p],active=Through.get();
      const memory=[],steps=[],simId=sim.sim_id+'-'+p+'-'+id();
      const ac=this.pending=new AbortController();
      this.msg='运行中';this.render();
      try{
        for(const [i,{actor,round}] of script.entries()){
          if(ac.signal.aborted||active!==Through.get()||snap()!==original||Model.state().keys[p]!==token||!allowed()){
            this.msg='条件已变，停止续问';break;
          }
          const card=L.simStepCard(sim,round,actor,memory),b=build(card);
          let r;
          if(rule){
            const reply=ruleLine(actor,round.topic);
            if(!text(reply)){this.msg='缺少可摘取的原句';break;}
            r=Through.add('runs',{run_id:simId+'-'+i,card_id:card.id,mode:'teaching-construct',
              model:ruleName,preset:'rule',prompt:{messages:b.messages,source_ids:b.source_ids},reply,date:new Date().toISOString()},'run_id');
          }else{
            const out=await Model.run(card,p,{signal:ac.signal});
            if(ac.signal.aborted)throw Error();
            if(active!==Through.get()||original!==snap()){this.msg='条件已变，停止续问';break;}
            r=out.run;
            if(out.kind!=='live'||!good(r)||r.model!==model||r.preset!==p){
              const saved=Mat.replays().find(x=>x.card_id===card.id&&x.preset===p&&x.model===model&&good(x)&&matches(x,b));
              this.msg='现场失败，停止续问';
              if(saved){steps.push(this.stepInfo(i,saved,true));this.msg+=' · 本步为同提示回放';}
              break;
            }
          }
          steps.push(this.stepInfo(i,r,false));
          memory.push({actor:actor.name,reply:L.simAccept(sim,round,r.reply).reply});
          this.msg=`完成 ${steps.length} / 6 步`;this.render();
        }
      }catch{this.msg=ac.signal.aborted?'已取消':'运行中断';}
      finally{
        this.pending=null;
        if(steps.length&&active===Through.get()){
          const setup={actors:sim.actors,rounds:sim.rounds,moderator:sim.moderator,driver:{preset:p,model}};
          Through.add('sims',{format:'w09-sim/v1',sim_id:simId,setup,steps},'sim_id');
          const step=steps.at(-1).needsPack?steps.length-1:0;
          this.set({simId,step,deepseekPair:0,kimiPair:0,src:step%2?3:1,answer:0,detail:0,source:0,tab:0});
        }else this.render();
      }
    }
    render(){
      const p=this.p,s=this.selected,i=this.i,st=s?.steps[i],r=this.run,{actor,round}=script[i];
      const {tab,src,partIndex}=this.s,mode=p==='rule'?'运行规则':Model.state().mode==='live'?'现场运行':'载入回放';
      const busy=locked(this.pending);
      const bar=row(choice('driver','驱动',p,[...services,['rule','规则式']],busy),
        this.pending?btn('cancel','取消'):btn('run',mode),
        s?choice('session','对谈',this.records.indexOf(s),this.records.map((v,j)=>[j,phone()?`组 ${j+1}`:`记录 ${j+1} · ${v.steps.length} 步`]),busy):'',
        s?choice('step','发言',i,s.steps.map((v,j)=>[j,phone()?`${v.round}·${v.actor[0]}`:`${v.round} · ${v.actor}`]),busy):'');
      const absent=s?'请重载对应课前包，核对原答版本。':'无此驱动的记录，可导入课前包。';
      const headline=`${service(p)} · ${r?kind(r):'未载入'}　${this.msg||''}`;
      const reply=r?this.read('answer',r.reply,phone()?56:124,2):note(absent,true);
      const key=r&&keyOf(s,i,r);
      const counts=issues.map((_,j)=>(s?.steps||[]).filter((v,n)=>{
        const a=resolve(v);return good(a)&&s.marks?.[keyOf(s,n,a)]?.[j]===true;
      }).length);
      const e=Mat.entry(allIds[src]);
      let body;
      if(tab===0)body=pair(title(round.topic)+note(headline)+
        note(st?`第 ${st.round} 轮 · ${st.actor} · 记忆 ${st.memory_len} 条`:'第一轮先由梁启超发言。')+
        (r?note(st.accepted?'主持人收录全文':st.moderator_note,!st.accepted):''),
        reply+(r?row(...issues.map((t,j)=>btn('flag'+j,t+' '+counts[j],pressed(s.marks?.[key]?.[j])))):''));
      if(tab===1)body=pair(note(`${actor.name} · ${service(p)} · ${r?kind(r):'无回答'}`)+reply,
          choice('src','核对史料',src,allIds.map((k,j)=>[j,Mat.entry(k)?.title||k]))+
          note(e?`${e.page?.system} ${e.page?.value} · ${e.written_date}${e.written_date_end?'—'+e.written_date_end:''}`:'未载入')+
          this.read('source',e?.text||'缺录文，请导入本机包。',phone()?64:120,2));
      if(tab===2){
        const mem=[];let intact=true;
        for(const v of s?.steps.slice(0,i)||[]){
          const old=resolve(v);
          if(!good(old)||(v.rev&&v.rev!==revision([old]))){intact=false;break;}
          mem.push({actor:v.actor,reply:L.simAccept(sim,sim.rounds[v.round-1],old.reply).reply});
        }
        const b=build(L.simStepCard(sim,round,actor,mem));
        const same=r&&intact&&matches(r,b);
        body=row(choice('partIndex','核对记录',partIndex,[[0,'原提示'],[1,'运行条件'],[2,'史料出处']]),
          note(!r?absent:same?'原提示与本机重建一致':'提示或记忆有差异，须核对',!same))+
          this.read('detail',partIndex===2?Mat.ident(e):!r?absent:partIndex===0?messageText(r):s.sim_id+' · '+meta(r),phone()?142:270,4);
      }
      if(tab===4){
        const side=which=>{
          const other=which===p?r:latestReply(which,i);
          const valid=!!other;
          return `<b>${service(which)} · ${valid?kind(other):'缺同一步'}</b>`+
            (valid?this.read(which+'Pair',other.reply,phone()?56:120,2):note('请载入同轮、同角色的记录。'));
        };
        body=note(`第 ${round.id} 轮 · ${actor.name}。另一组优先取本机最近可用的同一步，再查课前包。前文可能不同。`)+pair(side('deepseek'),side('kimi'));
      }
      if(tab===3)body=pair(title('两人的材料对等吗？')+
        note('梁方三段均早于 1906 年，未放入《开明专制论》。章方仅用《客帝匡谬》末段。《民报》对照段落待选。')+
        note('规则式按话题重合字数摘一句。模型式按角色、材料和此前发言续写。'),
        '<b>进阶 · ODD 七项</b><p>目的为检查时点。两个行动者共享发言记忆。每轮梁先章后。规则由所选驱动决定。以人设和史料初始化，无外来输入。子模型记录型号与温度。</p><a href="#D22">映射机制卡 ↗</a>');
      this.show(['对谈','核原文','记录','框架','对比'],body,bar);
    }
  }
  register('dialogue-lab',Dialogue);


  const thetas=Array.from({length:8},(_,i)=>(i+1)/10);
  const colors=['#ede8dc','#106f65','#bc532c','#515d91'];
  const slider=(k,label,v,min,max,step)=>`<label>${label}　<b data-value="${k}">${v}</b>
    <input aria-label="${label}" type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;
  const graph=(trace,k,color)=>`<polyline fill="none" stroke="${color}" stroke-width="3"
    points="${trace.map((m,i)=>`${18+294*i/Math.max(1,trace.length-1)},${142-128*m[k]}`).join(' ')}"/>`;
  class City extends Page {
    defaults(){return {tab:0,theta:0.5,density:0.9,groups:2,hood:8,layout:'random',seed:1,size:30,steps:0,scan:false,point:4};}
    opts(){const {seed,density,groups,layout}=this.s;return {seed,density,groups,layout,size:30};}
    metric(){return L.schellingMetrics(this.st,this.s.theta,this.s.hood);}
    init(){
      this.st=L.schellingInit(this.opts());this.trace=[this.metric()];
      this.stopped=false;
    }
    walk(n){
      for(let i=0;i<n&&!this.stopped&&this.st.step<1000&&this.trace.at(-1).U>0;i++){
        this.stopped=!L.schellingStep(this.st,this.s.theta,this.s.hood);
        this.trace.push(this.metric());
      }
    }
    reset(patch={}){
      this.save({...patch,steps:0,scan:false,phase:false});this.phase=null;this.sweep=null;this.init();
    }
    tap(k){
      if(k==='reset')this.reset();
      if(k==='step'||k==='run'){
        this.walk(k==='step'?1:80);this.save({steps:this.st.step,tab:1});
      }
      if(k==='sweep')this.save({scan:true});
      if(k==='phase')this.save({phase:true});
      this.render();
    }
    change(k,v){
      if(k==='point')this.set({point:+v});
      if(!['seed','layout','groups','hood'].includes(k))return;
      if(k==='seed'&&(!/^[1-9]\d{0,6}$/.test(v)||+v>4000000)){
        this.error='种子须为 1 至 4000000 的整数，原结果保留。';return this.render();
      }
      this.error='';this.reset({[k]:k==='layout'?v:+v});this.render();
    }
    input(k,v){
      if(!['density','theta'].includes(k))return;
      this.error='';this.reset({[k]:+v});
      const pane=this.querySelector('[data-case]');
      if(!pane)return this.render();
      this.querySelector(`[data-value="${k}"]`).textContent=v;
      pane.innerHTML=this.example();
    }
    example(){
      const share=L.sameShare([1,1,1,2,2,2,2,0],1);
      return `<div class="sm-example">${[2,1,0,1,1,2,2,1,2].map((n,i)=>`<span style="background:${colors[n]}">${i===4?'我':['空','同','异'][n]}</span>`).join('')}</div>
        <strong>s = 3/7 ≈ 0.43</strong> <b class="${share<this.s.theta?'sm-warn':''}">${share<this.s.theta?'不满意':'满意'}</b>
        ${note('固定八邻算例 · 空位不计。ρ 只改变城市的初始密度。')}`;
    }
    city(){
      const m=this.trace.at(-1),n=this.st.step,done=!m.U||this.stopped||n>=1000;
      const state=!m.U?'无人不满':this.stopped?'无空位':n>=1000?'已达步数上限':n?'仍有不满，可续跑':'初始分布';
      const plot=`<svg viewBox="0 0 330 162" class="sm-trace" role="img" aria-label="同类比例和不满比例随步数的变化">
        <path d="M18 14H312M18 78H312M18 142H312" stroke="#b5c5ba"/>
        <text x="1" y="20">1</text><text x="1" y="145">0</text>
        ${graph(this.trace,'S',colors[1])}${graph(this.trace,'U',colors[2])}</svg>`;
      return pair(`<canvas width="360" height="360" aria-label="30 乘 30 城市网格"></canvas>
        ${note(`${m.agents} 人 · ${this.s.groups} 类 · ${this.s.hood} 邻 · 种子 ${this.s.seed}`)}`,
        `${row(btn('step','一步',locked(done)),btn('run','至多 80 步',`data-x="run" ${locked(done)}`),btn('reset','重置'))}
        <b>第 ${n} 步 · ${state}</b>${plot}
        <div class="sm-values"><b>同类 S = ${num(m.S)}</b><b>不满 U = ${num(m.U)}</b></div>
        ${note(`θ = ${this.s.theta} · ρ = ${this.s.density}。横轴从初始到第 ${n} 步。`)}`);
    }
    scan(){
      const {seed,point,groups,hood,density,layout}=this.s;
      const xs=this.sweep,r=xs?.[point];
      const label=`20 × 20 · ρ ${density} · ${groups} 类 · ${hood} 邻 · ${layout==='blocks'?'街区':'随机'}`;
      return pair((xs?`<svg class="sm-vector" viewBox="0 0 340 230" aria-label="各阈值下的平均同类比例及范围">
        <path d="M27 18H328M27 104H328M27 190H328" stroke="#c1c8bd"/><text x="1" y="24">1</text><text x="1" y="190">0</text>
        ${xs.map((v,i)=>`<g transform="translate(${42+i*39},0)"><path d="M0 ${190-v.max*172}V${190-v.min*172}" stroke="#526968" stroke-width="3"/>
          <circle cy="${190-v.mean*172}" r="${point===i?8:5}" fill="${point===i?colors[2]:colors[1]}"/><text x="-12" y="216">${v.theta}</text></g>`).join('')}</svg>`:
        title('换一个阈值，重跑十次。')+btn('sweep','扫描 θ = 0.1 至 0.8'))+note(label),
        (r?choice('point','选择阈值',point,xs.map((v,j)=>[j,`θ = ${v.theta}`]))+`<strong>S 均值 ${num(r.mean)}</strong>
          <p>范围 ${num(r.min)} — ${num(r.max)}</p>`:title('单次运行用 30 × 30'))+
        note(`每组种子 ${seed*1000+1} 至 ${seed*1000+10}，每次最多 40 步。横轴为 θ，点为 S 均值，竖线为范围。`));
    }
    render(){
      if(!this.st){this.init();this.walk(this.s.steps);}
      const {tab,theta,density,groups,hood,layout,seed}=this.s;
      if(tab===3&&this.s.scan&&!this.sweep)this.sweep=L.schellingSweep({...this.opts(),size:20},thetas,10,{hood,maxSteps:40});
      let body;
      if(!tab)body=pair(`<div data-case>${this.example()}</div>`,title('谁会搬家？')+
        slider('theta','最低同类比例 θ',theta,0.05,0.9,0.05)+slider('density','入住概率 ρ',density,0.5,0.98,0.02)+
        row(btn('run','运行至多 80 步','data-x="run"'),note('改条件会重置城市和扫描。')));
      if(tab===1)body=this.city();
      if(tab===2)body=pair(
        row(choice('layout','初始格局',layout,[['random','随机'],['blocks','按街区']]),choice('groups','类型数',groups,[[2,'两类人'],[3,'三类人']]),
          choice('hood','邻居',hood,[[8,'八邻'],[4,'四邻']]))+
          field('seed','种子',seed,'inputmode="numeric"')+note(this.error||'换条件从头计算。按街区为教学构造。',!!this.error),
        '<b>每一步怎样算？</b><p>首尾相接的网格中，先找出 s &lt; θ 的人，再随机排序，依次搬到随机空位。</p>'+
        note('S 是居民同类比例的平均，U 是不满意者占比。无邻居按满意计，s 取 1。')+
        link('https://www.netlogoweb.org/launch#https://www.netlogoweb.org/assets/modelslib/Sample%20Models/Social%20Science/Segregation.nlogo','NetLogo Web'));
      if(tab===3)body=this.scan();
      if(tab===4){
        const densities=[0.6,0.8,0.96];
        if(this.s.phase&&!this.phase)this.phase=densities.map(rho=>L.schellingSweep({...this.opts(),density:rho,size:20},thetas,10,{hood,maxSteps:40}));
        body=(this.phase?`<table class="sm-phase"><caption>横列 θ · 纵行 ρ · 同类比例 S 均值</caption>
          <thead><tr><th>ρ ＼ θ</th>${thetas.map(x=>`<th>${x}</th>`).join('')}</tr></thead>
          <tbody>${this.phase.map((xs,i)=>`<tr><th>${densities[i]}</th>${xs.map(v=>`<td style="background:rgb(9 103 94 / ${v.mean});color:${v.mean>0.63?'white':'#102727'}">${v.mean.toFixed(2)}</td>`).join('')}</tr>`).join('')}</tbody></table>`:
          title('阈值相同，密度不同，结果怎样？')+row(btn('phase','计算三档密度')))+
          note(`20 × 20 · ${groups} 类 · ${hood} 邻 · ${layout==='random'?'随机':'街区'}。每格 10 次，至多 40 步。种子 ${seed*1000+1} 至 ${seed*1000+10}，颜色越深，平均同类比例越高。`);
      }
      this.show(['邻居','城市','条件','扫描','相图'],body);
      const canvas=this.querySelector('canvas');
      if(canvas){
        const ctx=canvas.getContext('2d');
        this.st.grid.forEach((v,i)=>{ctx.fillStyle=colors[v];ctx.fillRect(i%30*12,Math.floor(i/30)*12,11,11);});
      }
    }
  }
  register('schelling-lab',City);
})();
