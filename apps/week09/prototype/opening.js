// 候选，未经教师确认。第九讲 D00–D27 的顶栏和概念栏。
(() => {
  'use strict';
  const {esc, register, DATA, pageById, rerender} = window.Deck;
  const {Lab, Model, Mat, Through} = window.W9;
  const chapters = [
    ['定条件','角色','D02','哪些话是提示让它说的？'],
    ['查错置','三误','D05','它知道了哪些后来的事？'],
    ['划边界','边界','D09','指定史料当时写成了吗？'],
    ['验格局','仿真与机制','D14','换一套规则，格局还相同吗？'],
  ];
  const kinds = [
    ['实际计算','改动标注，页面当场重算。'],
    ['实际调用','按当前条件向接口提问，核对时间与型号。'],
    ['预存回放','重读课前保存的回答，核对原来的提示。'],
    ['网页版粘贴','从网页贴回文字，另查界面型号与截图。'],
    ['教学构造','人为编写的例子，用来说明步骤。']
  ];
  class Opening extends Lab {
    defaults() { return {tab:0}; }
    onClick(e) {
      const btn=e.target.closest('[data-cover]');
      if(btn) this.set({tab:Number(btn.dataset.cover)});
    }
    render() {
      const m=Mat.state(), t=Through.get(), entries=Mat.entries(), state=Model.state();
      const samples=m.replays.filter(r=>r.run_id && r.reply);
      const counts=[t.cards.length,t.labels.length,t.packs.length,t.mech_cards.length+t.sims.length];
      const tab=[0,1,2].includes(this.s.tab)?this.s.tab:0;
      const status=['deepseek','kimi'].map(k=>{
        const last=state.last[k];
        return `<li><b>${k==='kimi'?'Kimi':'DeepSeek'}</b><span>${!Model.liveAvailable()?'接入模块未载入':state.keys[k]?'已填密钥':'未填密钥'} · ${!last?'未调用':last.ok?'上次成功':'上次失败'}</span></li>`;
      }).join('');
      const views=[
        `<ol class="o-route">${chapters.map(([act,topic,id,ask],i)=>`<li><a href="#${id}"><span>0${i+1}</span><b>${act}</b><p>${ask}</p><small>${topic} ↗ ${id}${counts[i]?' · '+counts[i]+' 条':''}</small></a></li>`).join('')}</ol>`,
        `<ul class="o-kind">${kinds.map(([name,what])=>`<li><b>${name}</b><span>${what}</span></li>`).join('')}</ul>`,
        `<div class="o-inventory"><ul class="o-kind">
          <li><b>史料 ${entries.length} 条</b><span>有录文 ${entries.filter(x=>x.text).length} · 可送但缺文 ${entries.filter(x=>!x.text&&x.sendable).length} · 不可送 ${entries.filter(x=>!x.sendable).length}</span></li>
          <li><b>回答 ${samples.length} 条</b><span>其中网页 ${samples.filter(r=>r.origin_mode==='web-paste').length} · 构造 ${samples.filter(r=>r.origin_mode==='teaching-construct').length} · 对谈索引另计 ${m.replays.filter(r=>r.sim_id&&!r.run_id).length}</span></li>
          <li><b>本机 ${t.runs.length} 条</b><span>${m.local?'已载入本机包，刷新须重选':'课前记录随本机包导入'}</span></li>
          ${status}</ul><p>接口模式　${state.mode==='live'?'现场调用':'预存回放'}　<button data-config>模型接入</button></p></div>`
      ];
      rerender(this,`<div class="o-cover"><section>
        <div class="o-dates"><i>1899</i><span>梁启超</span><i>1903</i></div>
        <h2>模型替古人说话，<br>谁在回答？</h2>
        <p>“了解之同情”何以会流于“穿凿傅会”？</p>
        <small>陈寅恪《冯友兰〈中国哲学史〉上册审查报告》<br>1930 年作 · 《学衡》第 74 期，1931 年</small>
        </section><section><div class="o-tabs">${['全讲路径','结果来历','材料与接入'].map((s,i)=>`<button data-cover="${i}" data-k="cover${i}" aria-pressed="${i===tab}">${s}</button>`).join('')}</div>${views[tab]}</section></div>`);
    }
  }
  register('hero-cover9',Opening);
  const hints = {
    '逆向仿真':'从记录中的格局出发，反过来找能生成相近格局的参数。',
    '等终性':'不同参数或规则也可能生成同一格局。',
    '硅基样本':'以模型按特征生成的回答构成调查样本。',
    '算法保真度':'对照真实调查，检验合成样本能否保留群体差异。',
    '生成式多主体模型':'多个行动者用生成模型决定如何回应彼此。',
    '动力系统':'按同一套规则更新状态，观察它随时间怎样变化。',
    '系统动力学':'用流入、流出和反馈解释存量怎样变化。',
    '机制卡':'分栏写清规则及依据，检查哪些条件已预设了结局。',
    '涌现性失调':'只练一类任务，其他场合也可能出现违背预期的回答。',
    '激活引导':'生成时给某层的激活加一个方向，观察回答倾向怎样改变。',
    '人格向量':'两组相反行为的平均激活之差，表示一种倾向。',
    '稀疏自编码器':'把一层的激活拆成很多特征，每次只有少数特征活跃。',
    '仿真框架':'规定谁发言、先后次序和哪些话写入记忆。',
    '生成式智能体':'模型根据角色、材料和已有记忆生成下一步行动。',
    '多主体模型':'让多个个体各按规则行动，观察群体格局。',
    '涌现':'个人只按邻居比例搬家，整座城却出现了聚居。',
    '生成式解释':'从局部规则生成格局，再追问还有什么规则也能生成它。',
    '时点角色扮演':'指定角色回答时所处的年月，再核查他当时可能知道什么。',
    '细节遗漏':'漏掉一处限定，判断的范围就可能变了。',
    '平均化':'不同年份或不同人的回答变得相似，原有差异消失。',
    '标签化':'用一个熟悉的称呼概括人物，掩去其他面向。',
    '诱导性提问':'问题预先认定一件事，回答可能照着这个前提说下去。',
    '角色扮演':'模型按提示写出某种口吻。角色的自述仍要查证。',
    '模拟者与角色':'模型生成文字，屏幕上的“我”是这一次生成的角色。',
    '人设提示':'给模型写明身份、时点和说话方式。',
    '指定史料':'要求回答依据的文字，还要核对成文时间。',
    '基座模型':'模型在训练中学到的内容也会影响回答。',
    '微调':'用选定的样本继续训练，改变模型的输出倾向。',
    '知识编辑':'有针对性地改动模型对某一事实的回答。',
    '历史共情':'把当时的处境、个人立场和情感联系起来理解。',
    '时代错置':'把较晚出现的事实或观念放到较早的时点。',
    '模拟条件卡':'把人物、时点、材料、提问和所用模型记在一起。'
  };
  const terms=[['角色扮演','历史共情'],['时代错置','模拟条件卡'],['模拟者与角色','角色扮演'],['人设提示','指定史料','基座模型','微调','知识编辑'],['历史共情','时代错置'],
    ['时代错置','时点角色扮演'],['细节遗漏','平均化','标签化'],['诱导性提问','指定史料'],
    ['时代错置','历史共情','指定史料'],['指定史料','时代错置'],
    ['知识编辑','微调','涌现性失调'],['激活引导','人格向量','稀疏自编码器'],
    ['模拟条件卡','指定史料'],['仿真框架','生成式智能体'],['多主体模型','涌现','生成式解释'],
    ['逆向仿真','等终性'],['生成式智能体','硅基样本','算法保真度','生成式多主体模型'],
    ['多主体模型','生成式解释'],['机制卡','指定史料'],['动力系统','系统动力学','仿真框架'],
    ['动力系统','仿真框架'],['等终性','逆向仿真'],['机制卡','多主体模型'],
    ['模拟条件卡','机制卡'],['激活引导','人格向量'],['时点角色扮演','平均化'],['指定史料','时代错置'],['角色扮演','动力系统']];
  const gloss=DATA.glossary.categories.flatMap(c=>c.terms);
  const field=[['alias','原文与别称'],['problem','问题'],['classroom','课堂例子'],['confusion','易混处'],['history','史学意义']];
  function reader(shell, word, origin) {
    const d=document.createElement('dialog');
    d.className='o-dict'; d.setAttribute('aria-label','第九讲概念表');
    const views=new Map();
    const narrow=matchMedia('(max-width: 500px) and (min-height: 700px)');
    const state=()=>views.get(word);
    function render(focus) {
      const t=gloss.find(x=>x.term===word)||gloss[0];
      word=t.term;
      if(!views.has(word)) views.set(word,{i:0,long:false,y:0});
      const v=state(), long=narrow.matches && v.long;
      const rows=[['释义',t.paragraphs.join('\n')],...field.map(([k,label])=>[label,t.fields[k]])].filter(x=>x[1])
        .flatMap(([label,text])=>Array.from(text).reduce((out,ch,i)=>{
          if(i%115===0) out.push([label,'']);out.at(-1)[1]+=ch;return out;
        },[]));
      const block=([k,text],i)=>`<section data-section="${i}"><b>${esc(k)}</b><p>${esc(text)}</p></section>`;
      d.innerHTML=`<header><label>概念表　<select aria-label="切换词条" data-word>${gloss.map(g=>`<option ${g.term===word?'selected':''}>${esc(g.term)}</option>`).join('')}</select></label><button data-close>返回 ↩</button></header>
        <div><h2>${esc(word)}</h2><p>${esc(t.en)} · ${esc(t.fields.where)}</p></div>
        <div class="o-sections">${narrow.matches?`<button data-long aria-pressed="${long}">${long?'改用分步':'试读长文'}</button>`:''}
          ${long?'<span>上下滚动阅读全文</span>':
            `<button data-pre ${v.i===0?'disabled':''}>上一段</button><span>${v.i+1} / ${rows.length}</span><button data-post ${v.i+1===rows.length?'disabled':''}>下一段</button>`}</div>
        <article tabindex="0" class="${long?'o-long':''}">${long?rows.map(block).join(''):block(rows[v.i],v.i)}</article>
        <footer><button data-first>首次出现 · ${esc(t.first_slide)} ↗</button><button data-all>本周全表 D27 ↗</button></footer>`;
      const a=d.querySelector('article');
      if(long) {
        const items=[...a.children];
        a.scrollTop=v.y??items[v.i].offsetTop;
        a.onscroll=()=>{v.y=a.scrollTop;};
      }
      (d.querySelector(focus+':not(:disabled)')||a).focus({preventScroll:true});
    }
    d.onchange=e=>{if(e.target.hasAttribute('data-word')){word=e.target.value;render('[data-word]');}};
    d.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      const v=state();
      if(b.hasAttribute('data-close'))return d.close();
      if(b.hasAttribute('data-first')||b.hasAttribute('data-all')){
        const id=b.hasAttribute('data-all')?'D27':gloss.find(t=>t.term===word).first_slide;
        d.close();
        if(id==='D27'){
          if(shell.ids[shell.cur]!==id){shell.conceptOrigin=origin;shell.toggleEntry('concepts',id);}
          shell.querySelector('concept-table').lookup(word);
        }else if(shell.ids[shell.cur]==='D27')shell.visit(id,origin);
        else shell.go(id);
        return;
      }
      if(b.hasAttribute('data-long')){
        const a=d.querySelector('article');
        if(v.long){
          v.i=[...a.children].filter(s=>s.offsetTop<=a.scrollTop+6).at(-1)?.dataset.section??0;
          v.i=Number(v.i);v.y=a.scrollTop;
        }else v.y=null;
        v.long=!v.long;render('[data-long]');
      } else {
        v.i+=b.hasAttribute('data-post')?1:-1;v.y=null;
        render(b.hasAttribute('data-post')?'[data-post]':'[data-pre]');
      }
    };
    const resize=()=>render('[data-word]');
    narrow.addEventListener('change',resize);
    d.onclose=()=>{narrow.removeEventListener('change',resize);d.remove();if(origin.isConnected && origin.getClientRects().length)origin.focus({preventScroll:true});};
    document.body.append(d);d.showModal();render('[data-word]');
  }
  function install(shell) {
    const top=shell.querySelector('.deck-top');
    top.insertAdjacentHTML('beforeend','<button class="o-tools" aria-expanded="false">材料与模型</button>');
    const tools=top.querySelector('.o-tools');
    function toggle(on){tools.setAttribute('aria-expanded',String(on));top.classList.toggle('o-expanded',on);}
    shell.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b||!shell.classList.contains('o-active'))return;
      if(b===tools){toggle(!top.classList.contains('o-expanded'));return;}
      if(!b.closest('.pack-bar')||b.hasAttribute('data-open-model')) toggle(false);
      if(b.matches('[data-entry="concepts"],[data-read]')){
        if(b.dataset.entry==='concepts' && shell.ids[shell.cur]==='D27')return;
        e.stopPropagation();
        const bar=shell.querySelector('.current .o-terms');
        reader(shell,bar.dataset.chosen||bar.querySelector('button').dataset.hint,b);
      }
      if(b.hasAttribute('data-config'))window.W9.modelDialog();
      if(b.dataset.hint) {
        const bar=b.parentElement.parentElement;
        const w=bar.dataset.chosen===b.dataset.hint?'':b.dataset.hint;
        bar.dataset.chosen=w;
        for(const t of bar.querySelectorAll('[data-hint]'))t.setAttribute('aria-pressed',String(t.dataset.hint===w));
        const msg=bar.querySelector('output');
        msg.innerHTML=w?`${esc(w==='仿真框架'&&shell.slides[shell.cur].getAttribute('slide-id')==='D19'?'安排初始条件、变化规则、推进次序和观测方式。':hints[w])} <button data-read>查词 ↗</button>`:esc(bar.dataset.default);
      }
    },true);
    document.addEventListener('keydown',e=>{
      if(!shell.classList.contains('o-active')||e.isComposing||e.keyCode===229)return;
      if(e.key==='Escape'&&!document.querySelector('dialog[open]')){
        const close=document.querySelector('.w9-modeldlg [data-x="close"]');
        if(close){e.preventDefault();close.click();return;}
        if(top.classList.contains('o-expanded')){e.preventDefault();toggle(false);tools.focus();return;}
      }
      if(e.target.closest('button, a, label, [role=button]')&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key))e.stopPropagation();
    });
  }
  window.W9Opening={show(shell,id) {
    const active=/^D(?:0[0-9]|1[0-9]|2[0-7])$/.test(id);
    shell.classList.toggle('o-active',active);
    shell.querySelector('.deck-top').classList.remove('o-expanded');
    if(!active)return;
    if(!shell.querySelector('.o-tools'))install(shell);
    shell.querySelector('.o-tools').setAttribute('aria-expanded','false');
    const page=pageById(id),slide=shell.slides[shell.cur];
    if(slide.querySelector('.o-terms'))return;
    const header=slide.querySelector('.slide-header');
    header.innerHTML=`<small>${id}　/　${esc(page.section)}</small><h1>${esc(page.title)}</h1><span>${esc(page.mode)}</span>`;
    const foot=slide.querySelector('.slide-footer');
    const msg=id==='D00'?'模型的回答是待查的解释，不能当作当事人的证言。':page.footer;
    foot.innerHTML=`<div class="o-terms" data-default="${esc(msg)}"><div>${terms[+id.slice(1)].map(w=>`<button data-hint="${w}" aria-pressed="false">${w}</button>`).join('')}</div><output aria-live="polite">${esc(msg)}</output></div>`;
  }};
})();
