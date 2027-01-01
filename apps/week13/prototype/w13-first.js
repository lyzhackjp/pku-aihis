/* 第十三周 D00–D04　候选，未经教师确认。数据随课件保存。 */
(() => {
  'use strict';
  const { DATA, pageById, register, store, esc: h } = window.Deck;
  const { D, through: T, num, pct, diffMark } = window.W13;
  const AXES = [ // 据讲义 1.1 图"用三条轴给本课见过的模型定位"
    ['第三周的嵌入模型', '文本→向量', '只编码器', '开放权重为主'], ['NDLOCR-Lite（第六周）', '图像→框；行图→文字', '检测网络＋识读网络，两步', '开放权重（ONNX 文件）'],
    ['dots.ocr（第六周）', '整页图像→框、类别与文字', '视觉语言模型', '开放权重'], ['SikuRoBERTa', '古文→每字的标签', '只编码器', '开放权重'],
    ['honkoku-ocr', '行图→文字', '编码器—解码器', '开放权重'], ['PaddleOCR-VL-0.9B', '图像→文字、表格等', '视觉语言模型', '开放权重'],
    ['DeepSeek、Kimi（第九周）', '文本→文本', '只解码器', '接口调用；部分有开放权重']];
  const NAME_RULES = [ // 教学构造：常见命名习惯，不是规范
    [/^(Qwen\d*(\.\d+)?|Llama|DeepSeek|Gemma|Phi|PaddleOCR|SIKU|honkoku|dots|sikuroberta)$/i, '家族'], [/^(VL|BERT|RoBERTa|ViT|OCR)$/i, '结构或任务'],
    [/^\d+(\.\d+)?[BM]$/i, '规模'], [/^A\d+(\.\d+)?B$/i, '每次计算的规模（混合专家）'], [/^(Base|Instruct|Chat|Thinking|it)$/i, '训练阶段'],
    [/^(gguf|mlx|onnx|safetensors)$/i, '文件格式'], [/^(Q\d(_K)?(_[MSL])?|4bit|8bit|int8)$/i, '压缩等级'], [/^(bf16|fp16)$/i, '数值精度'], [/^\d{4}$/, '可能是年月']];
  const NAMES = ['Qwen3-4B-Instruct-2507', 'Qwen2.5-VL-7B-Instruct-Q4_K_M.gguf', 'Qwen3-30B-A3B-Instruct-2507-mlx-4bit', 'SIKU-BERT/sikuroberta', 'PaddleOCR-VL-0.9B'];
  const IO = { // 教学构造：据讲义 1.1 第一条轴整理
    '文本|标签': ['分类、断句、实体识别（第七周）', '只编码器（如 SikuRoBERTa）；只解码器也能做，让它回答类别'],
    '文本|文本': ['生成、翻译、抽取成表格', '只解码器（如 Qwen）；编码器—解码器'],
    '文本|向量': ['嵌入（第三周）', '只编码器'],
    '图像|框': ['版面检测（第六周）', '检测网络；视觉语言模型也能只输出框'],
    '图像|文本': ['识读', '编码器—解码器（如 honkoku-ocr）；视觉语言模型（如 PaddleOCR-VL）'],
    '图像|标签': ['图像分类（一张字图分到几千类中的一类）', '卷积网络；只编码器的图像模型'],
    '表格|标签': ['传统机器学习的分类与预测', '梯度提升树；小表格可试 TabPFN（讲义 1.3 小字注）'],
  };
  const MEM = [['honkoku-ocr', 1], ['PaddleOCR-VL-0.9B', 9], ['Qwen3-1.7B', 17], ['Qwen3-4B', 40], ['Qwen2.5-VL-7B', 70]];
  const SIX = [['任务对得上吗', '用三条轴先筛一遍。'], ['许可证允许我做什么', '分别看代码、权重和训练数据的使用条件。'],
    ['我的电脑跑得动吗', 'M ≈ N × b；训练还要计入中间结果等开销。'], ['模型卡写了什么', '用途、训练数据、评测、已知弱点；一片空白本身就是信号。'],
    ['榜单能信到什么程度', '查看榜单是否考了日本草书与竖排古籍。'], ['先拿自己的材料试一试', '五十到一百条、写好正确答案，零样本比一比。']];
  const PARTS = [['导入', 'D01', '同一部书，两个分数'], ['一　选型', 'D02', '模型的种类与挑选'], ['二　数据', 'D05', '特点、预处理、划分、增强'],
    ['三　训练的阶段', 'D09', '预训练、微调、偏好与强化学习'], ['四　动手微调', 'D12', '浏览器、Mac、网页界面、Codex'], ['五　权重与部署', 'D17', '格式、部署、模型卡'], ['贯穿', 'D20', '我的模型使用说明']];

  const btn = (k,v,t,on,disabled=false) =>
    `<button type="button" data-do="${k}" data-v="${h(v)}"${on==null?'':` aria-pressed="${!!on}"`}${disabled?' disabled':''}>${h(t)}</button>`;
  const row = body => `<div class="f-row">${body}</div>`;
  const note = str => `<p class="f-caption">${h(str)}</p>`;
  const group = (k,a,n) => row(a.map((t,i)=>btn(k,i,t,i===n)).join(''));
  const select = (k,label,list,i) => `<label>${label} <select aria-label="${label}" data-field="${k}">${list.map((x,j)=>`<option value="${j}" ${j===i?'selected':''}>${h(x)}</option>`).join('')}</select></label>`;
  const stepper = (k,i,n) => row(btn(k,i-1,'上一段',null,i===0)+`<b>${i+1} / ${n}</b>`+btn(k,i+1,'下一段',null,i>=n-1));
  const pair = (a,b) => `<div class="f-pair"><article>${a}</article><article>${b}</article></div>`;
  const metric = (label,value,text) => `<b>${label}</b><strong>${value}</strong>${note(text)}`;
  const table = (heads,rows) => `<table><thead><tr>${heads.map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const field = (k,label,txt) => `<label>${label}<textarea rows="2" data-record="${k}">${h(txt).replace(/^\n/,'\n\n')}</textarea></label>`;
  const deck = () => document.querySelector('deck-container');
  const concept = DATA.glossary.categories.flatMap(c=>c.terms);
  const brief = {
    训练集:'用来调整模型参数的那部分样本。', 验证集:'训练中留出的一部分，用于比较设置或挑选轮次。',
    测试集:'留到选定做法后再评分的材料。', 数据泄漏:'评估时本应隔开的信息提前参与了训练或选法。',
    只编码器:'把输入变成一组表示，可据此分类。',只解码器:'按已有内容接着生成下一个片段。',
    '编码器—解码器':'先把输入转成表示，再据此逐步生成输出。',视觉语言模型:'既能处理图像，又能处理语言的模型。',
    开放权重:'发布者提供参数文件，使用条件还要另查。',基座模型:'经过预训练、尚未针对指令调校的模型。',指令模型:'进一步训练过，能按指令作答的模型。',
    流水线:'把任务分成若干步，前一步的结果交给下一步。',零样本:'这里指直接用现成模型，未用本课样本微调。',
    预训练模型:'已用一批材料训练过、可作为新任务起点的模型。',模型卡:'交代模型用途、训练材料、评测与局限的说明。',
    LoRA:'冻结原权重，另训练少量参数来适应新材料。',微调:'用新材料继续调整已有模型的部分或全部参数。',
  };
  function dictionary(owner){
    const dlg=document.createElement('dialog'), prior=document.activeElement;
    let idx=Math.max(0,concept.findIndex(c=>c.term===(owner.s.word||owner.words()[0]))), part=0;
    dlg.className='f-sheet';
    dlg.setAttribute('aria-label','概念查阅');
    function paint(){
      const c=concept[idx], keys={alias:'别称',where:'讲义',problem:'问题',classroom:'举例',confusion:'辨析',history:'应用'};
      const lines=[...c.paragraphs,...Object.entries(c.fields).map(([k,v])=>`${keys[k]||k} · ${v}`)];
      const blocks=lines.flatMap(x=>x.match(/[\s\S]{1,108}/gu)||[]);
      const prev=dlg.querySelector(':focus')?.dataset;
      dlg.innerHTML=row(`<h2>概念查阅</h2>${btn('close',0,'返回')}`)
        +row(select('lookup','词条',concept.map(c=>c.term),idx)+(c.first_slide?btn('first',c.first_slide,'首见 '+c.first_slide):''))
        +`<article><h3>${h(c.term)}　${h(c.en)}</h3><p>${h(blocks[part])}</p></article>`
        +stepper('part',part,blocks.length)+note('第十三周概念表 · 原条分段。按 Esc 返回。');
      if(prev) dlg.querySelector(prev.field?'select':`[data-do="${prev.do}"]:enabled`)?.focus();
    }
    dlg.onchange=e=>{idx=+e.target.value;part=0;paint();};
    dlg.onclick=e=>{
      const b=e.target.closest('button'); if(!b)return;
      const {do:k,v}=b.dataset;
      if(k==='part'){
        const forward=+v>part;
        part=+v;paint();
        const bs=dlg.querySelectorAll('[data-do="part"]');
        (bs[+forward].disabled?bs[+!forward]:bs[+forward]).focus();
      } else {
        dlg.close();
        if(k==='first') deck().go(v);
      }
    };
    dlg.onclose=()=>{dlg.remove();if(owner.closest('.current'))prior?.focus({preventScroll:true});};
    document.body.append(dlg);paint();dlg.showModal();
  }

  function remember(k,v){
    T.set({[k]:v});
    // 翻页用 replaceState，不一定触发旧页的 hashchange。写入后标记贯穿页待重读。
    const target=document.querySelector('w13-through');
    if(k==='source'){
      const card=document.querySelector('w13-card');
      if(card&&!card.onShow){card.setAttribute('data-onshow','');card.onShow=()=>card.render();}
    }
    if(target&&!target.onShow){
      target.setAttribute('data-onshow','');
      target.onShow=()=>target.render();
    }
  }
  class First extends HTMLElement {
    connectedCallback(){
      this.className='f-lab';
      this.pid=this.closest('deck-slide').getAttribute('slide-id');
      this.setAttribute('data-onshow','');
      this.key='page:'+this.pid;
      const saved=store.get(this.key,{})||{};
      this.s={step:0,word:'',...this.start()};
      for(const [k,v] of Object.entries(this.s)){
        const x=saved[k];
        if(typeof v===typeof x && (typeof v!=='number'||Number.isInteger(x)&&x>=0))this.s[k]=x;
      }
      if(this.s.step>=this.labels.length)this.s.step=0;
      this.clean?.();
      this.addEventListener('click',e=>{
        const b=e.target.closest('[data-do]'); if(!b)return;
        const {do:k,v}=b.dataset;
        if(k==='word')return this.set({word:this.s.word===v?'':v});
        if(k==='dict')return dictionary(this);
        if(k==='entry')return deck().toggleEntry(v,DATA.deck.entries[v].page);
        if(k==='go')return deck().go(v);
        if(k==='step')return this.set({step:+v,word:''});
        this.act(k,v);
      });
      this.addEventListener('change',e=>{if(e.target.dataset.field)this.act(e.target.dataset.field,e.target.value);});
      this.addEventListener('input',e=>{
        const t=e.target;
        if(t.dataset.record)remember(t.dataset.record,t.value);
        else if(t.tagName==='INPUT')this.edit?.(t);
      });
      this.addEventListener('keydown',e=>{
        if(e.target.closest('button')&&/^(Arrow|Home|End)/.test(e.key))e.stopPropagation();
      });
      this.render();
    }
    onShow(){this.render();}
    set(p,draw=true){Object.assign(this.s,p);store.set(this.key,this.s);if(draw)this.render();}
    render(){
      if(!this.pid)return;
      const old=this.querySelector(':focus'), s=this.s, w=this.words();
      const direction=old?.dataset.do==='part'?[...this.querySelectorAll('[data-do="part"]')].indexOf(old):-1;
      if(!w.includes(s.word))s.word='';
      const page=pageById(this.pid);
      this.innerHTML=`<header><div><small>${this.pid}　/　${this.from()}</small><h1>${this.title||h(page.title)}</h1></div>
        ${group('step',this.labels,s.step)}</header>
        <div class="f-stage">${this.view()}</div>
        <footer>${row(w.map(t=>btn('word',t,t,t===s.word)).join('')+btn('dict',0,'详查 ↗'))}
        <span role="status">${brief[s.word]||'点词看简释，再点收起。'}</span></footer>`;
      if(old){
        const a=old.dataset;
        const nodes=[...this.querySelectorAll('button:enabled,select')];
        const arrow=this.querySelectorAll('[data-do="part"]')[direction];
        const target=(arrow&&!arrow.disabled?arrow:null)||nodes.find(b=>a.field?b.dataset.field===a.field:b.dataset.do===a.do&&a.v===b.dataset.v)
          ||nodes.find(b=>a.do&&a.do===b.dataset.do);
        target?.focus({preventScroll:true});
      }
    }
  }

  const S=D.split, O=D.ocr;
  class Cover extends First {
    labels=['课程路线','运行图例'];
    title='第十三讲';
    start(){return {};}
    from(){return '模型微调　·　导入与结语';}
    words(){return ['预训练模型','微调','模型卡'];}
    view(){
      const p=store.get('prep',null);
      const status=p?.summary?`上次记录　${p.at}　${p.summary}`:'本机还没有准备记录。';
      if(this.s.step)return `<h2>屏幕上的结果从哪里来？</h2>`+table(['性质','以本讲为例'],[
        ['实际计算','改参数量，重新估算内存。'],['实际运行','在本机训练，观察每轮结果。'],
        ['预存回放','读课前保存的识读输出。'],['教学构造','按课堂整理的规则拆解模型名。'],['静态','查讲义的模型分类表。']])
        +note(status+'　刷新后须重新载入并预热。')+row(btn('entry','prep','课前准备')+btn('entry','pipe','动手全流程'));
      return `<div class="f-hero"><div><h2>定制属于你自己的<br>机器学习模型</h2>
        <p>什么时候值得为自己的材料训练一个模型，又怎样知道它学会了？</p>
        <div class="f-folio" aria-hidden="true">${O.pages[0].lines.map(l=>`<img alt="" src="${h(l.img)}">`).join('')}</div>
        ${note('CODH · '+O.pages[0].page+' 选行　CC BY-SA 4.0')}</div>
        <div class="f-route">${PARTS.map(([a,p,t])=>btn(p==='D20'?'entry':'go',p==='D20'?'through':p,`${a}　${t}`)).join('')}</div></div>`
        +row(btn('entry','prep','课前准备')+btn('entry','pipe','动手全流程')+note(status+'　刷新后须重新预热。'));
    }
  }
  register('w13-cover',Cover);


  function folds(c){
    const avg=a=>a.length===3?a.reduce((sum,x)=>sum+x.val_acc,0)/3:null;
    return c.books.map((book,i)=>[book,avg(c.by_book.filter(x=>x.val_book===book)),avg(c.random.filter(x=>x.fold===i))]);
  }
  const rate=x=>pct(x,2);
  class Scores extends First {
    labels=['两种分法','七部书','换字体','微调后'];
    from(){return '预存回放　·　'+['B7','B7','B9','B6b'][this.s.step]+'　/　导入、2.3';}
    start(){return {reason:false};}
    words(){return this.s.step===3?['验证集','测试集','微调']:['训练集','验证集','数据泄漏'];}
    act(){this.set({reason:!this.s.reason});}
    view(){
      const s=this.s,c=S.codh,m=c.mean;
      if(!s.step)return `<h2>拿到一部新书，哪一个分数更有用？</h2>`
        +note(`CODH 七部书 · 同一批字图「${c.chars}」 · 同一种小网络，${num(c.params)} 个参数，训练 25 轮。`)
        +pair(...['留出一整部书','从七部书中随机抽图'].map((t,i)=>
          metric(t,rate(i?m.random_mean:m.by_book_mean),'平均验证准确率 ↑')
          +`<div class="f-books" aria-label="${i?'各书分别抽图':'示意留出最后一部书'}">${c.books.map((_,j)=>`<i class="${i?'mixed':j===6?'out':''}">${j+1}</i>`).join('')}</div>`))
        +row(btn('reason',0,'进阶 · 看划分',s.reason)+note('示意图中每格代表一部书，青色用于训练，橙色用于验证。'))
        +`<p>${s.reason?'按书留出时，验证用书没有一张字图参加训练。随机抽图时，同书的写法可以同时出现在两边。':'要估计读新书的表现，先看按书留出的成绩。'}</p>`;
      if(s.step<=2){
        const font=s.step===2, d=font?S.glyph:c, rows=folds(d);
        const wins=rows.filter(([,a,b])=>a!=null&&b!=null&&b>a).length;
        return `<h2>${rows.length} 次比较中，随机划分有 ${wins} 次更高</h2>`
          +note(font?`四种字体合成「${d.chars}」字图。平均准确率　留字体 ${rate(d.mean.by_book_mean)}，随机 ${rate(d.mean.random_mean)}。`:
            `验证准确率 · 书号对应整部留出。随机折按序并列，每折从多部书抽图。`)
          +table([font?'留出字体':'留出书号','留组 ↑','随机折','随机 ↑'],rows.map(([name,a,b],i)=>[h(name),rate(a),i+1,rate(b)]))
          +note(font?'合成字图，实际训练。每格为三个种子的均值，随机折混合多种字体。':
            `三种子均值 · 单次范围　按书 ${rate(m.by_book_min)}–${rate(m.by_book_max)}，随机 ${rate(m.random_min)}–${rate(m.random_max)}。PyTorch ${c.torch} / ${c.device}，每轮约 ${c.sec_per_epoch.toFixed(2)} 秒。`);
      }
      const b=S.c01b;
      return `<h2>换成 honkoku-ocr 微调，随机留出还占优势吗？</h2>`
        +table(['验证划分','最低验证损失 ↓','测试字错误率 ↓'],[['按书',b.book,b.cer_book],['按行随机',b.row,b.cer_row]].map(([name,a,r])=>[name,Math.min(...a.map(x=>x.val)).toFixed(4),rate(r)]))
        +`<p>验证损失接近。在同一份 CODH 测试集上，按行随机留出的字错误率略高。这两个指标都越低越好。</p>`
        +row(btn('reason',0,'进阶 · 能解释原因吗',s.reason))
        +note(s.reason?'模型已在约 117 万行上训练过，按书留出的验证集又只有两部。这两种可能的影响，单凭本次试验分不开。':'前面比的是字图分类的验证准确率。这里读的是整行。');
    }
  }
  register('w13-two-scores',Scores);

  function parse(name){
    return name.slice(0,72).match(/Q\d(?:_K)?(?:_[MSL])?(?=$|[\s./_-])|(?:[^\s./_-]|\.(?<=\d\.)(?=\d))+/giu)?.map(t=>[t,NAME_RULES.find(([re])=>re.test(t))?.[1]||'待查'])||[];
  }
  const inputs=['文本','图像','表格'], outputs=['标签','文本','向量','框'];
  class Axes extends First {
    labels=['拆名字','三条轴','两种任务','我的任务'];
    title='怎样给模型定位？';
    from(){return '讲义 1.1　·　'+(this.s.step===1?'静态对照':'教学构造');}
    start(){return {name:0,custom:'',model:0,axisIndex:2,part:0,moe:false};}
    clean(){
      const s=this.s;
      if(!AXES[s.model])s.model=0;
      if(!NAMES[s.name])s.name=0;
      if(![1,2,3].includes(s.axisIndex))s.axisIndex=2;
      s.custom=s.custom.slice(0,72);
      if(s.part>=Math.ceil(parse(s.custom||NAMES[s.name]).length/6))s.part=0;
    }
    words(){return [['基座模型','指令模型','模型卡'],['开放权重','视觉语言模型'],['只编码器','只解码器','编码器—解码器'],['视觉语言模型','开放权重']][this.s.step];}
    act(k,v){
      if(k==='name'&&+v===NAMES.length){
        this.querySelector('select').value=this.s.custom?String(NAMES.length):String(this.s.name);
        this.querySelector('input').focus();
        return;
      }
      if(k==='name')return this.set({name:+v,custom:'',part:0});
      if(k==='moe')return this.set({moe:!this.s.moe});
      if(k==='input'||k==='output'){
        remember(k,T.get()[k]===v?'':v);return this.render();
      }
      this.set({[k]:+v});
    }
    edit(t){
      this.set({custom:t.value,part:0},false);
      this.querySelector('.f-result').innerHTML=this.parsed();
      this.querySelector('select').value=t.value?String(NAMES.length):String(this.s.name);
    }
    parsed(){
      const s=this.s, tokens=parse(s.custom||NAMES[s.name]), total=Math.ceil(tokens.length/6);
      if(!tokens.length)return '<p>没有可辨认的片段，请核对名称。</p>';
      return `<div class="f-pieces">${tokens.slice(s.part*6,s.part*6+6).map(([t,l])=>`<div><b>${h(t)}</b><p>${l}</p></div>`).join('')}</div>`
        +(total>1?stepper('part',s.part,total):'')+note('命名习惯各异。待查片段、模型结构和许可都要回模型卡核对。');
    }
    view(){
      const s=this.s;
      if(!s.step)return `<h2>哪些信息能从名字里读出来？</h2>`
        +select('name','示例',[...NAMES,'自行输入'],s.custom?NAMES.length:s.name)
        +`<input aria-label="自填模型名" placeholder="试贴一个名字，留空看示例" maxlength="72" value="${h(s.custom)}"><div class="f-result" role="status">${this.parsed()}</div>`;
      if(s.step===1){
        const model=AXES[s.model], a=s.axisIndex;
        const same=AXES.filter(r=>r!==model&&r[a]===model[a]);
        return `<h2>换一条轴，再看谁和它相同</h2>`+select('model','模型',AXES.map(r=>r[0]),s.model)
          +`<div class="f-axes">${['任务','结构','发布形态'].map((name,i)=>btn('axisIndex',i+1,name+'　'+model[i+1],i+1===a)).join('')}</div>`
          +`<p>这栏写法相同的其他模型　<b>${h(same.map(r=>r[0]).join('、')||'这七例中没有其他一例')}</b></p>`+note('据讲义三轴图逐格比较。同样的结构可以做不同任务，权重能否取用还要另查。');
      }
      if(s.step===2)return `<h2>读字，可以把任务怎样交给模型？</h2>`
        +pair('<h3>分类</h3>一张字图 → 选一个字<p>卷积网络从固定类别中选。字表里没有的字，无法选中。</p>',
          '<h3>生成</h3>一张行图 → 写一串字<p>编码器—解码器或视觉语言模型逐步输出。要核对它有没有添字。</p>')
        +`<p>只解码器也能回答类别，视觉语言模型也能输出版面框。</p>`
        +row(btn('moe',0,'进阶 · 混合专家',s.moe))+note(s.moe?'Qwen3-30B-A3B 总量约 300 亿，每次激活约 30 亿。估权重占用看总量。':'任务、结构和发布形态要分开问。');
      const r=T.get(), hit=IO[r.input+'|'+r.output];
      const choose=(k,list)=>row((k==='input'?'输入':'输出')+list.map(x=>btn(k,x,x,r[k]===x)).join(''));
      return field('task','我想做的事',r.task)+choose('input',inputs)+choose('output',outputs)
        +`<div class="f-answer">${hit?`<b>${h(hit[0])}</b><p>${h(hit[1])}</p>`:r.input&&r.output?'本课没有列这个组合。请另查相近任务。':'选好输入、输出后看常用做法。'}</div>`
        +row(btn('entry','through','查贯穿记录')+btn('go','D04','去选模型'))+note('按教学规则匹配。文字与选择保存在本机，供 D04、D20 接着用。');
    }
  }
  register('w13-axes',Axes);


  const keys=['hk_zs','p_v1','p_16','p_18'];
  const models=keys.map(k=>O.models.find(m=>m.key===k));
  const label=m=>m.label.replace('（零样本）','');
  const errors=ops=>ops.insertions+ops.deletions+ops.substitutions;
  const plots=(m,max)=>`<span class="f-scale"><i style="width:${100*m.cer.fold_voicing/max}%"></i><b style="left:${100/max}%"></b></span>`;
  const partSize=28;
  function marks(line,key){
    const text=line.preds[key];
    if(!text)return ['（空）'];
    // 对齐完整一行后才分段，避免在段首重新计算插入与省略。
    const tagged=diffMark(line.gold,text);
    const units=tagged.match(/<mark\b[^>]*>[^<]*<\/mark>|&[^;]+;|./gsu)||[];
    const a=[];
    for(let i=0;i<units.length;i+=partSize)a.push(units.slice(i,i+partSize).join(''));
    return a;
  }
  class Read extends First {
    labels=['看行图','逐行比','五部书','两条路'];
    title='同一页，四个模型怎样读？';
    start(){return {page:0,line:0,show:'hk_zs,p_18',part:0,gold:false,detail:0,who:3,book:0,extra:false};}
    from(){return '讲义 1.2　·　预存回放 '+(this.s.step===3?'B3、B5':'B3');}
    words(){return ['流水线','零样本','测试集'];}
    clean(){
      const s=this.s;
      if(!O.pages[s.page])s.page=0;
      if(!O.pages[s.page].lines[s.line])s.line=0;
      if(!models[s.who])s.who=3;
      if(s.book>=Object.keys(models[0].by_book).length)s.book=0;
      if(s.detail>4)s.detail=0;
      s.show=keys.filter(k=>s.show.split(',').includes(k)).join(',');
      if(s.part>=this.segments().length)s.part=0;
    }
    act(k,v){
      const s=this.s;
      if(k==='page')return this.set({page:+v,line:0,part:0,gold:false});
      if(k==='line')return this.set({line:+v,part:0});
      if(k==='gold'||k==='extra')return this.set({[k]:!s[k]});
      if(k==='mdl'){
        const active=new Set(s.show.split(','));
        if(active.has(v))active.delete(v);else active.add(v);
        return this.set({show:keys.filter(x=>active.has(x)).join(','),part:0});
      }
      this.set({[k]:+v});
    }
    segments(){
      const s=this.s,l=O.pages[s.page].lines[s.line];
      const rows=models.filter(m=>s.show.split(',').includes(m.key)).map(m=>[label(m),marks(l,m.key)]);
      const length=Math.max(1,...rows.map(r=>r[1].length));
      return Array.from({length},(_,i)=>rows.map(([t,parts])=>[t,parts[i]||'（已读完）']));
    }
    compare(p,l){
      const s=this.s, segments=this.segments(), rows=segments[s.part];
      return '<div class="f-choices">'+row(select('page','页',O.pages.map(p=>p.page),s.page)+select('line','行',p.lines.map((l,i)=>`${i+1} / ${p.lines.length}`),s.line))
        +row(models.map((m,i)=>btn('mdl',m.key,['honkoku-ocr','VL v1','VL 1.6','VL 1.8'][i],s.show.split(',').includes(m.key))).join(''))
        +`</div><div class="f-read"><img src="${h(l.img)}" alt="选中行图"><div>
          <div><b>标准录文　${h(l.id.split('_').slice(-2).join('_'))}</b><p lang="ja">${h(l.gold)}</p></div>
          ${rows.length?rows.map(([name,txt])=>`<div><b>${h(name)}</b><p lang="ja">${txt}</p></div>`).join(''):'请至少选择一个模型。'}
        </div></div>`
        +(segments.length>1?stepper('part',s.part,segments.length):'')
        +`<p class="f-caption"><mark class="sub-c">写错</mark>　<mark class="ins-c">多写</mark>　<mark class="del-c">· 漏写</mark>　按显示文字对齐。honkoku 已去注音标记，计分另去标点、合并清浊。</p>`;
    }
    scores(){
      const s=this.s,m=models[s.who],o=m.ops,n=errors(o),books=Object.keys(models[0].by_book);
      const pick=select('who','复算',models.map(label),s.who);
      const menu=group('detail',['合计','分书','口径','整行','速度'],s.detail);
      let body;
      if(!s.detail){
        const max=Math.max(1.1,...models.map(r=>r.cer.fold_voicing))*1.04;
        body=`<div class="f-chart">${models.map(r=>`<div><span>${label(r)}</span>${plots(r,max)}<b>${rate(r.cer.fold_voicing)}</b></div>`).join('')}</div>`
          +row(pick+note('字错误率 ↓　竖线为 100%'))
          +`<div class="f-answer"><p>多写 ${num(o.insertions)} ＋ 漏写 ${num(o.deletions)} ＋ 写错 ${num(o.substitutions)}</p>
            <h3>${num(n)} 次 ÷ ${num(o.chars)} 字 ≈ ${rate(n/o.chars)}</h3>
            <p>${n>o.chars?'三项合计超过标准字数，多写一项仍小于标准字数。':'三项合计低于标准字数。'}</p></div>`;
      }else if(s.detail===1){
        body=select('book','书号',books,s.book)+table(['模型','本书错误率 ↓','五书合计 ↓'],models.map(r=>[label(r),rate(r.by_book[books[s.book]]),rate(r.cer.fold_voicing)]))+note('共五部书，各取 200 行。合计按标准字数计算。');
      }else if(s.detail===2){
        body=table(['模型','全计','去标点','再合清浊'],models.map(r=>[label(r),...[r.cer.content,r.cer.no_punct,r.cer.fold_voicing].map(rate)]))
          +note('同一组输出用三种规则算字错误率。末列与合计页一致。');
      }else if(s.detail===3){
        body=table(['模型','插入','删除','替换','整行对 ↑'],models.map(r=>[label(r),num(r.ops.insertions),num(r.ops.deletions),num(r.ops.substitutions),rate(r.exact)]))
          +note('编辑次数按字统计。整行全对另以行为单位，分母为 1,000 行。');
      }else{
        body=table(['模型','路线','秒 / 行'],models.map(r=>[label(r),r.family,r.sec_per_line??'未记']))+note('教师机上这次运行的记录。未记耗时的模型不作速度比较。');
      }
      return menu+body+note('CODH · 1,000 行 · 合计去标点、合并清浊。其余四项供进阶查阅。');
    }
    view(){
      const s=this.s,p=O.pages[s.page],l=p.lines[s.line];
      if(s.step===1)return this.compare(p,l);
      if(s.step===2)return this.scores();
      if(s.step===3)return `<h2>都给一行图，哪条路读得更准？</h2>`
        +pair(metric('honkoku-ocr',rate(models[0].cer.fold_voicing),'流水线先切行，再逐行认字。模型用过约 117 万行日本草书材料训练。'),
          metric('PaddleOCR-VL 1.8',rate(models[3].cer.fold_voicing),'视觉语言模型可以处理整页。此处也只给它切好的行图，让它按提示输出。'))
        +`<p>这是五部书上的字错误率。换了材料，还要拿几页先试。</p>`
        +row(btn('extra',0,'进阶 · 换一批书',s.extra))
        +note(s.extra?`B5 · 另取「みんなで翻刻」五部书，honkoku-ocr 错误率为 ${rate(O.minhon_zs.hk)}。字形、录文规范也变了，不能据此断定见过同源材料就能得高分。`:'零样本指没有用本课材料微调，各模型此前的训练经历不同。');
      return row(select('page','选页',O.pages.map(p=>p.page),s.page)+btn('gold',0,'看录文',s.gold))
        +`<div class="f-strips" dir="rtl">${p.lines.map((x,i)=>`<button data-do="line" data-v="${i}" aria-pressed="${i===s.line}" aria-label="选第 ${i+1} 行"><img alt="" src="${h(x.img)}"><span>${i+1}</span></button>`).join('')}</div>`
        +`<div><b>${h(l.id)}</b><p lang="ja">${s.gold?h(l.gold):'从右向左选一行。哪些字有把握，哪些字拿不准？'}</p></div>`
        +note('CODH 日本古典籍字形数据集 · CC BY-SA 4.0 · 选行编号按图源保留。');
    }
  }
  register('w13-zeroshot',Read);


  const sizes=[4,2,1,0.5], multipliers={run:1,lora:1.3,full:4};
  function capacity(value,b,mode){
    if(!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(value.trim()))return null;
    const n=Number(value);
    if(n<0.1||n>100000||!sizes.includes(b)||!Object.hasOwn(multipliers,mode))return null;
    const base=n*b/10;
    return {base,need:base*multipliers[mode]};
  }
  const gb=x=>Number(x.toFixed(4))+' GB';
  class Choose extends First {
    labels=['六问','估内存','零样本','记候选'];
    from(){return ['讲义 1.3　·　静态','实际计算　·　课堂估算','预存回放　·　B2、B3','本机草稿　·　D20'][this.s.step];}
    words(){return this.s.step===1?['LoRA','开放权重','预训练模型']:['预训练模型','模型卡','零样本'];}
    start(){return {value:'17',b:2,mode:'run',task:0,advanced:false};}
    clean(){
      const s=this.s,old=store.get(this.key,{})||{};
      if(!('value' in Object(old))&&typeof old.n==='number')s.value=String(old.n);
      // 页码和行号只能取整数，每参数字节数另按精度选项恢复。
      s.b=sizes.includes(old.b)?old.b:2;
      if(!Object.hasOwn(multipliers,s.mode))s.mode='run';
      if(s.task>1)s.task=0;
    }
    act(k,v){
      if(k==='model'){
        if(MEM[+v])return this.set({value:String(MEM[+v][1])});
        this.set({value:''});this.querySelector('input').focus();return;
      }
      if(k==='mode')return this.set({mode:Object.keys(multipliers)[+v]});
      if(k==='precision')return this.set({b:sizes[+v]});
      if(k==='advanced')return this.set({advanced:!this.s.advanced});
      this.set({task:+v});
    }
    edit(t){
      this.set({value:t.value},false);
      this.querySelector('[data-field=model]').selectedIndex=this.model();
      this.querySelector('.f-result').innerHTML=this.memory();
    }
    model(){
      const s=this.s, i=MEM.findIndex(([,v])=>v===Number(s.value));
      return i<0||!capacity(s.value,s.b,s.mode)?MEM.length:i;
    }
    memory(){
      const s=this.s,n=Number(s.value), r=capacity(s.value,s.b,s.mode);
      if(!r)return '<p class="f-warn">请填 0.1 到 100000 之间的参数量，单位为亿。只用数字和小数点。</p>';
      if(s.advanced)return table(['进阶 · 按原参数量估','字节 / 参数','小计'],['半精度推理','4 位推理','全参混合精度','全参纯半精度','LoRA 冻结部分','QLoRA 冻结部分'].map((t,i)=>{
        const b=[2,0.5,16,8,2,0.5][i];return [t,b,gb(n*b/10)];
      }))+note('扩充甲一 · 混合精度 16N 计参数 2、梯度 2、副本 4 和两项优化器记录各 4 字节。LoRA 约 2N＋16 × 新增参数量。上表还要另加中间结果和适配器。')
        +note('70 亿参数时，LlamaFactory 开发者估计这四种训练依次需 120、60、16、6 GB。每批条数、长度和训练层数也会影响占用。');
      return `<div class="f-answer"><h3>权重　${n} 亿 × ${s.b} 字节 ≈ ${gb(r.base)}</h3>
        <p>${ {run:'只放权重',lora:'LoRA 粗估',full:'全参粗估'}[s.mode]}　${gb(r.base)} × ${multipliers[s.mode]} ≈ <b>${gb(r.need)}</b></p></div>`
        +`<div class="f-chart">${[8,16,24,48].map(g=>`<div><span>${g} GB</span><span class="f-scale"><i style="width:${Math.min(100,100*r.need/g)}%" class="${r.need>g*.75?'over':''}"></i><b style="left:75%"></b></span><b>${r.need>g*.75?'吃紧':'未超预算'}</b></div>`).join('')}</div>`
        +note('竖线按总量的 75% 划预算。倍数为教学假设，低位宽全参训练尤其不能据此判断可行。实测 4B 做 LoRA 峰值约 15 GB。');
    }
    view(){
      const s=this.s;
      if(!s.step)return `<div class="f-questions">${SIX.map(([q,a],i)=>`<section><small>0${i+1}</small><h3>${q}？</h3><p>${a}</p></section>`).join('')}</div>`;
      if(s.step===1)return row(select('model','模型',[...MEM.map(r=>r[0]),'自填'],this.model())
        +`<label>参数量 <input aria-label="参数量" inputmode="decimal" maxlength="12" value="${h(s.value)}"> 亿</label>`
        +btn('advanced',0,'进阶分项',s.advanced))
        +(!s.advanced?row(select('precision','每参数',['4 字节','2 字节','1 字节','约 0.5 字节'],sizes.indexOf(s.b))
          +select('mode','用途',['运行','LoRA 训练','全参数训练'],Object.keys(multipliers).indexOf(s.mode))):'')
        +`<div class="f-result" role="status">${this.memory()}</div>`;
      if(s.step===2)return group('task',['列传抽取','草书识读'],s.task)+(s.task
        ?`<h2>CODH 日本草书 · 1,000 行</h2>`+table(['候选','字错误率 ↓'],models.map(m=>[label(m),rate(m.cer.fold_voicing)]))
          +note('B3 · 去标点、合并清浊。先试专门的识读模型，逐行查看错误。')+row(btn('go','D03','回看行图'))
        :`<h2>《宋史》列传抽取 · 测试 23 段</h2>`+table(['Qwen3','严格正确率 ↑','合法 JSON ↑'],D.c04.runs.filter(r=>r.label.includes('零样本')).map(r=>[h(r.label),rate(r.macro_strict),rate(r.format_valid)]))
          +note('B2 · 11 个单值字段取平均。格式合法，字段仍可能填错。王珪传是示例，测试还包括其他列传。')+row(btn('go','D13','看微调前后')));
      const r=T.get();
      return field('task','我的任务 · 与 D02 共用',r.task)
        +field('candidates','候选模型 · 名称、许可与本机条件',r.candidates)
        +field('zeroshot','零样本试法 · 抽多少条，谁核答案，怎样算对',r.zeroshot)
        +row(btn('entry','through','查贯穿记录')+btn('go','D02','回看三条轴'))+note('在本浏览器保存。转到贯穿页可以导出记录。');
    }
  }
  register('w13-choose',Choose);
  window.W13.study={First, btn,row,note,group,select,pair,metric,table,field,brief,remember,folds};
})();
