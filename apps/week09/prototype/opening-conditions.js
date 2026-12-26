/* 候选，未经教师确认。第九周 D03–04。沿用原有场景判断和逐句标注。 */
(() => {
  'use strict';
  const {register, esc} = window.Deck;
  const {Through, Lab, L} = window.W9;
  // 案例卡和讲义 1.2 的教学转述。判别器数值、史料时点与课内推论分开。
  const layers = [
    ['prompt','人设提示','写明身份、时点和口吻，也可限定回答格式。','模型仍可能沿用后人的看法，写进后来才有的知识。','同问民权与国权，改换梁启超所处的年份。','D01','对照两个时点'],
    ['source','指定史料','选定可引用的文本，要求逐句交代出处。','史料有自己的成文时间和立场，回答还可能混入材料以外的知识。','核对梁启超各年的文章、井上《国民道德概论》的两个版本。','D09','检查史料时点'],
    ['base','基座模型','训练语料和后期对齐影响模型可能扮演哪些角色。','使用者通常只能选模型，难以改变训练过程和网页版的系统设置。','比较接口的 DeepSeek、Kimi 与网页版的 Gemini、ChatGPT。','D10','查怎样改模型']
  ];
  const papers = [
    [['C-02','Underwood、Nelson 与 Wilkens（2025）','续写与真实文本的年代分布相差多少？提示给 1 例、20 例时，JS 散度分别为 0.310、0.350。GPT-1914 为 0.006，微调 GPT-4o-mini 后为 0.002。','提示组多至两成出现现代免责语。判别器主要看文体，分布接近仍可能写错时代。','arXiv:2505.00030 · 读全文要点']],
    [['时点','TimeChara · Ahn 等（2024）','在小说中扮演角色时，从整部作品检索相关段落交给模型，朴素检索增强的表现反而最差。','小说后文记下的事，角色在提问时可能还不知道。','ACL Findings §5.4 · 讲义 1.3 备答']],
    [['C-03','Character-LLM · 邵云帆等（2023）','研究者让模型据生平档案扩写场景，再微调 70 亿参数模型。据作者报告，每人不足一百个保护性场景就能明显减轻幻觉。','场景包含模型编写的对白。能模仿口吻，不等于保留了本人的话。','EMNLP §3.2、§4.6.2 · 另读摘要与引言'],
     ['C-04','BaiJia · Bai 等（2025）','19,281 人取材自 CBDB、维基百科与古诗文网。唐 3,020 人，宋 5,964 人，元 972 人，明 4,564 人，清 4,761 人。','本课推论：CBDB 选择收录哪些人，会影响角色的构成。仓库许可未见，只作说明。','arXiv:2412.20024 · 摘要与 §2'],
     ['C-05','からまる · Sakana AI（2025）','以 Llama-3-ELYZA-JP-8B 为底，用约 2,500 万字江户时代的文本继续训练，使它能以江户文体作答。','本课推论：写得像江户人，模型仍可能用到现代知识。模型卡没有检验这一点。','Hugging Face 模型卡 · 未调用']]
  ];
  const scenes = [
    ['贝多芬的父亲约翰是乐师，早年严厉地教他音乐。','有据','论文导言脚注所引维基百科人物档案有此记载。'],
    ['背景交代这一幕发生在何时何地，谁在场。','想象','模型 gpt-3.5-turbo 按档案片段扩写场景。'],
    ['贝多芬在这一幕中说的台词。','想象','模型写了对话，不能当作贝多芬的原话。'],
    ['贝多芬在场景中的内心独白。','想象','场景另有一栏写人物所想，也由模型编写。'],
    ['保护性场景里，有人拿后世的事物来问，角色表示不懂。','想象','整幕由模型编写，教角色承认不知道。评测中有人要求用 Python 写快速排序，角色表示不懂。']
  ];
  const parts = [
    ['历史语境化','当时的事件、制度和社会规范，哪些在这句话里错了位？'],
    ['视角采择','从他此前的经历和信念看，这句话是否把后来的立场安到了当时？'],
    ['情感联结','情感怎样影响他的行动？这句话是否只模仿了激愤的口气？']
  ];
  const normalized = p => p === '语境化' ? '历史语境化' : p;
  const idOf = r => JSON.stringify([r.run_id,r.sentence_index]);
  function readGroup(text) {
    const result = L.importThrough(text, null);
    if (!result.ok) throw Error('文件不符合第九周贯穿记录格式。');
    const labels = [], seen = new Set(), replies = new Map();
    for (const run of result.record.runs) {
      if (typeof run.run_id !== 'string' || replies.has(run.run_id)) throw Error('运行编号缺失或重复。');
      replies.set(run.run_id, typeof run.reply === 'string' ? L.splitSentences(run.reply) : []);
    }
    for (const r of result.record.labels) {
      if (!r || typeof r.run_id !== 'string' || !r.run_id.trim() ||
          !Number.isSafeInteger(r.sentence_index) || r.sentence_index < 0 ||
          typeof r.sentence !== 'string' || !r.sentence.trim() ||
          (r.empathy_part != null && !parts.some(([part]) => part === normalized(r.empathy_part)))) {
        throw Error('请检查句序、原句和共情类别。');
      }
      if (seen.has(idOf(r))) throw Error('一个文件内，同一位置有重复标注。');
      // 课前包中的回放不一定一并导出。能查到运行时核对原句，否则只汇总标注。
      if (replies.has(r.run_id) && replies.get(r.run_id)[r.sentence_index] !== r.sentence)
        throw Error('归类句与运行记录不符。');
      seen.add(idOf(r));
      if (r.empathy_part) labels.push({run_id:r.run_id, sentence_index:r.sentence_index,
        sentence:r.sentence, empathy_part:normalized(r.empathy_part)});
    }
    if (!labels.length) throw Error('文件中尚无共情归类。');
    return labels;
  }
  function summarize(mine, groups) {
    const rows = new Map(), counts = [0,0,0];
    for (const r of mine.concat(groups.flatMap(g => g.labels))) {
      const k = idOf(r), p = normalized(r.empathy_part);
      if (!rows.has(k)) rows.set(k, {sentence:r.sentence, parts:new Set()});
      const row = rows.get(k);
      if (row.sentence !== r.sentence) throw Error('相同运行和句序对应不同原句。');
      const idx = parts.findIndex(([label]) => label === p);
      if (idx < 0) continue;
      counts[idx]++;
      row.parts.add(p);
    }
    return {counts, total:counts.reduce((a,b) => a+b,0), split:[...rows.values()].filter(r => r.parts.size>1)};
  }
  function combine(mine,previous,additions) {
    const fingerprints = new Set(), next = [...previous,...additions];
    for (const group of next) {
      const fingerprint = JSON.stringify([group.name,group.labels.map(r =>
        JSON.stringify([idOf(r),r.sentence,normalized(r.empathy_part)])).sort()]);
      if (fingerprints.has(fingerprint)) throw Error('同名同内容的组记录已经导入。');
      fingerprints.add(fingerprint);
    }
    summarize(mine,next);
    return next;
  }
  function fragment(text, index) {
    const chars = Array.from(text.replace(/\s+/gu,' ')), n = 36, size = Math.max(1,Math.ceil(chars.length/n));
    const at = Math.min(Math.max(0,index),size-1);
    return {at,size,text:chars.slice(n*at,n*(at+1)).join('')};
  }
  window.W9.OpeningConditions = {readGroup, summarize, combine, fragment, scenes};
  const btn = (key,value,label,on) => `<button type="button" data-${key}="${esc(value)}"${on==null?'':' aria-pressed="'+on+'"'}>${label}</button>`;
  const row = (items,key,active) => `<div class="oc-row">${items.map(([value,label]) => btn(key,value,label,active===value)).join('')}</div>`;
  const index = (n,size) => Number.isSafeInteger(n) && n>=0 && n<size ? n : 0;
  const jump = (id,what) => `<a href="#${id}">${id}　${what} ↗</a>`;
  function draw(host,html) {
    const focused = host.contains(document.activeElement) ? document.activeElement.dataset : null;
    const keys = focused && Object.keys(focused);
    const prev = host.contains(document.activeElement) && document.activeElement.textContent;
    host.innerHTML = '<div class="oc">'+html+'</div>';
    if (!keys?.length) return;
    const controls = [...host.querySelectorAll('button')];
    (controls.find(b=>keys.every(k=>b.dataset[k]===focused[k]) && b.textContent===prev) ||
      controls.find(b=>keys.every(k=>b.dataset[k]!==undefined) && b.textContent===prev) ||
      controls.find(b=>keys.every(k=>b.dataset[k]===focused[k])) ||
      controls.find(b=>b.hasAttribute('data-'+keys[0])) ||
      host.querySelector('button[aria-pressed=true]'))?.focus({preventScroll:true});
  }
  class Conditions extends Lab {
    defaults() {return {on:'prompt', view:'limits', card:0, scene:0, tags:{}};}
    render() {
      const s = this.s, n = Math.max(0,layers.findIndex(l=>l[0]===s.on));
      const [,name,yes,no,example,link,title] = layers[n];
      const nav = row([['limits','条件与限度'],['paper','研究案例'],['scene','进阶 · 场景']], 'view',s.view);
      if (s.view==='scene') {
        const i=index(s.scene,scenes.length), [line,truth,why]=scenes[i], answer=s.tags?.['scene|'+i];
        const judgments=scenes.map((_,k)=>s.tags?.['scene|'+k]).filter(Boolean);
        draw(this, nav+`<div class="oc-scene"><small>C-03　贝多芬场景的五个组成部分 · 教学转述</small>
          ${row(scenes.map((_,k)=>[k,String(k+1)+(s.tags?.['scene|'+k]?' ✓':'')]),'scene',i)}
          <strong>${line}</strong>
          <div class="oc-row">${['有据','想象'].map(a=>`<button data-tag="scene|${i}" data-v="${a}" aria-pressed="${answer===a}">${a}</button>`).join('')}</div>
          <div role="status">${answer ? (answer===truth?'与论文说明一致。':'论文说明相反。')+why : '据人物档案，还是由模型扩写？'}</div>
          <small>已判断 ${judgments.length}/5 项 · 你选“想象” ${judgments.filter(a=>a==='想象').length} 项${judgments.length===5?' · 论文说明 4/5':''}</small>
          <small>据 arXiv:2310.10158v2 导言及第 3 节整理。未读附录完整样例，此处没有转录训练原文。</small>
          </div>`);
        return;
      }
      const menu = `<div class="oc-stack">${layers.map(([k,t],i)=>btn('cond',k,
        `<span>0${i+1}</span>${t}`,i===n)).join('')}</div>`;
      const cards=papers[n], j=index(s.card,cards.length), [,who,claim,boundary,cite]=cards[j];
      const detail = s.view==='paper' ? `
        ${row(cards.map(([label],i)=>[i,label]),'card',j)}
        <strong>${who}</strong><div>${claim}</div><div class="oc-limit">${boundary}</div><small>${cite} · 教学转述</small>` :
        `<div class="oc-pair"><div><b>能指定什么</b>${yes}</div><div><b>还有什么限制</b>${no}</div></div>
        <div class="oc-example"><small>讲义 1.2　／　${name}</small><strong>${example}</strong>
        ${jump(link,title)} ${n===2?jump('D11','看激活引导'):''}</div>`;
      draw(this, nav+`<div class="oc-grid">${menu}<div class="oc-body">${detail}</div></div>`);
    }
    onClick(e) {
      const d = e.target.closest('button')?.dataset;
      if (!d) return;
      if (d.cond) this.set({on:d.cond, card:0});
      if (d.view) this.set({view:d.view});
      if (d.card!=null) this.set({card:+d.card});
      if (d.scene!=null) this.set({scene:+d.scene});
      if (d.tag) {
        const tags={...this.s.tags};
        if (tags[d.tag]===d.v) delete tags[d.tag];
        else tags[d.tag]=d.v;
        this.set({tags});
      }
    }
  }
  register('cond-lab',Conditions);
  const pageTurn = (at,size,key,label) => size<=1 ? '' :
    `<div class="oc-row oc-turn">${btn(key,(at+size-1)%size,'上一'+label)}<small>${at+1} / ${size}</small>${btn(key,(at+1)%size,'下一'+label)}</div>`;
  function quote(r, pos) {
    const f = fragment(r.sentence,pos);
    return `<strong class="oc-quote">${esc(f.text)}</strong>${pageTurn(f.at,f.size,'chunk','段')}`;
  }
  function localLabels() {
    return Through.get().labels.filter(r=>r?.circled && typeof r.sentence==='string' && r.sentence.trim());
  }
  class Empathy extends Lab {
    defaults() {return {view:'mark',groups:[], selected:null, split:0, chunk:0, msg:''};}
    render() {
      const s=this.s, mine=localLabels(), i=Math.max(0,mine.findIndex(r=>idOf(r)===s.selected));
      const cur=mine[i], chosen=normalized(cur?.empathy_part);
      let summary, error='';
      try {summary=summarize(mine,s.groups);}
      catch {summary=summarize(mine,[]); error='组记录与本机有冲突，暂仅统计本机。';}
      const {total,counts,split}=summary;
      const tabs = row([['mark','逐句归类'],['summary','小组汇总'],['split','分歧 '+split.length]],'view',s.view);
      const scale = Math.max(1,...counts);
      const chart = `<div class="oc-bars">${parts.map(([part],k)=>
        `<div><b>${part}</b><span><i style="width:${counts[k]*100/scale}%"></i></span><em>${counts[k]}</em></div>`).join('')}
        <small>共 ${total} 条已归类 · 本机圈句＋导入 ${error?0:s.groups.length} 组</small></div>`;
      if (s.view==='summary') {
        draw(this,tabs+`<div class="oc-grid oc-even">${chart}<div class="oc-body">
          <strong>汇总各组的标注</strong>
          <div>导入第九周贯穿记录。按标注条数计，同一句可有多组判断。仅在本机汇总。</div>
          <div class="oc-row">${btn('x','import','导入各组记录')}<input type="file" accept=".json" data-imp hidden multiple>
          ${s.groups.length?btn('x','clear','清除导入'):''}</div>
          <small role="status">${esc(error||s.msg||'本机只计圈出的句子，组文件取全部已归类的句子。')}</small></div></div>`);
        return;
      }
      if (s.view==='split') {
        const k=index(s.split,split.length),r=split[k];
        draw(this,tabs+`<div class="oc-scene"><small>同一运行、同一句子的不同判断</small>${r?
          quote(r,s.chunk)+`<div class="oc-limit">${[...r.parts].join('　／　')}</div>`+pageTurn(k,split.length,'split','句') :
          '<strong>还没有可对照的分歧。</strong>'+btn('view','summary','查看小组汇总')}
          <small>${esc(error||'只有同一句出现两种以上归类，才在这里列出。')}</small></div>`);
        return;
      }
      const selected = cur ? `<small>本机圈句 ${i+1} / ${mine.length}　·　回答中第 ${cur.sentence_index+1} 句</small>
        ${quote(cur,s.chunk)}${pageTurn(i,mine.length,'pick','句')}
        <small role="status">${esc(error || ('本句：'+(chosen||'待归类')+'　·　共 '+total+' 条已归类'))}</small>` :
        `<small>两人一组 · 2 分钟</small><strong>先从回答里圈出一句话。</strong>
        <div>在 D01 选择已有的回答或粘贴一段，再点选句子。</div>${jump('D01','回到梁启超的回答')}`;
      draw(this,tabs+`<div class="oc-grid oc-even"><div class="oc-body">${selected}</div>
        <div class="oc-parts">${parts.map(([part,reason],j)=>`<button data-part="${part}" aria-pressed="${chosen===part}" ${cur?'':'disabled'}>
          <b>${part}</b><span>${reason}</span>${cur?`<em>${counts[j]}</em>`:''}</button>`).join('')}
          <small>据 Endacott 与 Brooks（2013）第 43 页。三者缺一不可，本课借来诊断模拟输出。</small>
        </div></div>`);
    }
    onClick(e) {
      const d=e.target.closest('button')?.dataset;
      if (!d) return;
      const mine=localLabels();
      if (d.view) this.set({view:d.view,chunk:0});
      if (d.pick!=null) this.set({selected:idOf(mine[+d.pick]),chunk:0});
      if (d.split!=null) this.set({split:+d.split,chunk:0});
      if (d.chunk!=null) this.set({chunk:+d.chunk});
      if (d.part) {
        const cur=mine.find(r=>idOf(r)===this.s.selected)||mine[0];
        if (cur) {
          this.set({selected:idOf(cur)});
          Through.setLabel(cur.run_id,cur.sentence_index,cur.sentence,
            {empathy_part:normalized(cur.empathy_part)===d.part?null:d.part});
        }
      }
      if (d.x==='import') this.querySelector('[data-imp]').click();
      if (d.x==='clear') {
        this.importing=null;
        this.set({groups:[],split:0,msg:'已清除导入，本机圈句保留。'});
      }
    }
    async onChange(e) {
      if (e.target.dataset.imp==null || !e.target.files.length) return;
      const batch=this.importing=Symbol();
      try {
        const additions=[];
        for (const f of e.target.files) {
          additions.push({name:f.name,labels:readGroup(await f.text())});
        }
        if (batch!==this.importing) return;
        const groups=combine(localLabels(),this.s.groups,additions);
        this.set({groups,split:0,msg:'本次已导入 '+additions.length+' 组。无原回答时仅核标注。'});
      } catch (err) {
        if (batch!==this.importing) return;
        const msg=err instanceof SyntaxError?'无法读取 JSON。':err instanceof DOMException?'文件读取失败。':err.message;
        this.set({msg:'本批未导入。'+msg+'原记录保留。'});
      }
      if (this.s.view==='summary') this.querySelector('[data-x=import]')?.focus({preventScroll:true});
    }
  }
  register('empathy-lab',Empathy);
})();
