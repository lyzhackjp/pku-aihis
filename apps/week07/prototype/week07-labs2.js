/* 第七周测试原型第二批页面：D28、D29 与概念表（v5 五块）。
 * 依赖 deck-core.js（window.Deck）、week07-core.js（window.W7）、week07-labs.js（window.W7L）。 */
(() => {
  'use strict';
  const { esc, store, pageById, pageLink, download, flowShell, rerender, register } = window.Deck;
  const W = window.W7, { PackLab, seg, f2, cbdbPerson, arr, ERRTYPES } = window.W7L;
  const P = () => W.Pack.get();
  const gate = (el, needs) => rerender(el, W.packGate(needs));
  /* D22–D26 的逐页组件见 audit.js。保留现场校验入口。 */
  function rules(persons, text) {
    const out = []; const ageM = text.includes('年六十七');
    for (const p of persons || []) {
      const off = p.offices || [];
      if (p.death_year != null) off.forEach((o) => { if (o.year != null && o.year > p.death_year) out.push([p.name, `任官 ${o.title} ${o.year} 晚于卒年 ${p.death_year}`]); });
      if (p.birth_year != null && p.death_year != null && ageM && p.name === '王珪' && p.death_year - p.birth_year + 1 !== 67) out.push([p.name, `生卒 ${p.birth_year}—${p.death_year} 与原文“年六十七”不合（应差 66）`]);
      if (p.birth_year != null) off.forEach((o) => { if (o.year != null && o.year < p.birth_year + 15) out.push([p.name, `任官 ${o.title} ${o.year} 在生年 ${p.birth_year} 后不到 15 年`]); });
      if (p.birth_year === 0 || p.death_year === 0) out.push([p.name, '年份为 0：用不可能的值充当“没有”']);
      const counts = new Map();
      for (const {year} of off) if (year != null) counts.set(year,(counts.get(year)||0)+1);
      for (const [year,n] of counts) if (n>=4) out.push([p.name, n+' 项任官同为 '+year+' 年，疑为填充']);
    }
    return out;
  }
  window.W7L.rules = rules;
  /* ================= D28 对勘实践 ================= */
  class PracticeLab extends PackLab {
    get key() { return 'w7-d28'; }
    defaults() { return { mat: 'songshi', tab: 'ev', t0: 0, marks: {}, conf: {} }; }
    init() {
      this.addEventListener('change', (e) => { const t = e.target; if (t.dataset.m != null) { this.s.marks[this.s.mat + '|' + t.dataset.m] = t.value; this.save(); } if (t.dataset.cf != null) { this.s.conf[this.s.mat + '|' + t.dataset.cf] = t.value; this.save(); } });
      this.timer = setInterval(() => { const n = this.querySelector('.clock'); if (n && this.s.t0) n.textContent = this.clock(); }, 1000);
    }
    disconnectedCallback() { clearInterval(this.timer); }
    clock() { const left = Math.max(0, 15 * 60 - Math.floor((Date.now() - this.s.t0) / 1000)); return `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`; }
    items() {
      const p = P(); if (!p?.teach) return [];
      if (this.s.mat === 'songshi') { const A = p.teach.extract.songshi_wanggui_excerpt__A.parsed.persons, B = p.teach.extract.songshi_wanggui_excerpt__B.recovered.mentions;
        return [...A.flatMap((x) => [`A｜${x.name}｜生 ${x.birth_year}｜卒 ${x.death_year}`, ...x.offices.map((o) => `A｜${x.name}｜${o.title} ${o.year}`)]), ...B.map((m) => `B｜${m.entity_type}｜${m.surface} → ${m.refers_to ?? 'null'}`)]; }
      return p.teach.extract['dnsr_9-1_p1_reference__B'].parsed.mentions.map((m) => `B｜${m.entity_type}｜${m.surface} → ${m.refers_to ?? 'null'}`);
    }
    render() {
      const p = P(), page = pageById('D28'); if (!p?.teach) return gate(this, '王珪传 A／B 抽取记录、『大日本史料』第 1 页 B 型抽取（教学文件夹原件）');
      const its = this.items(), mk = (i) => this.s.marks[this.s.mat + '|' + i] || '';
      const marked = its.map((t, i) => [t, mk(i)]).filter(([, m]) => m);
      const conf = marked.filter(([, m]) => m === '时地冲突' || m === '链接错');
      const report = () => `# 对勘实践记录（${this.s.mat === 'songshi' ? '甲：王珪传' : '乙：大日本史料第 1 页'}）\n\n## 证据表\n\n${W.Evidence.csv(W.Evidence.rows(this.s.mat === 'songshi' ? 'songshi' : 'dnsr')).replace('﻿', '')}\n\n## 错误标记\n\n${marked.map(([t, m]) => `- ${t}：${m}`).join('\n')}\n\n## 真伪\n\n${conf.map(([t]) => `- ${t}：${this.s.conf[this.s.mat + '|' + its.indexOf(t)] || '未判'}`).join('\n')}\n`;
      let pane = '';
      if (this.s.tab === 'ev') pane = `<evidence-table material="${this.s.mat === 'songshi' ? 'songshi' : 'dnsr'}" compact></evidence-table>`;
      if (this.s.tab === 'err') pane = `<div class="runpage"><div class="runsrc"><pre class="srcbox small-src">${esc(this.s.mat === 'songshi' ? p.teach.inputs.songshi_wanggui_excerpt : p.teach.reference['dnsr_9-1_p1_reference'])}</pre></div><div class="runlist"><table class="steps">${its.map((t, i) => `<tr class="${mk(i) ? 'bad' : ''}"><td class="small">${esc(t)}</td><td><select data-m="${i}"><option value="">—</option>${ERRTYPES.map((e) => `<option ${mk(i) === e ? 'selected' : ''}>${e}</option>`).join('')}</select></td></tr>`).join('')}</table></div></div>`;
      if (this.s.tab === 'tf') pane = conf.length ? `<table class="steps"><tr><th>条目</th><th>真伪</th></tr>${conf.map(([t]) => { const i = its.indexOf(t); return `<tr><td>${esc(t)}</td><td><select data-cf="${i}"><option value="">—</option>${['真冲突：回原文', '伪冲突：注明换算或称呼'].map((x) => `<option ${this.s.conf[this.s.mat + '|' + i] === x ? 'selected' : ''}>${x}</option>`).join('')}</select></td></tr>`; }).join('')}</table>` : '<p class="sub">在“标错误”中标为“时地冲突”或“链接错”的条目会列在这里。</p>';
      rerender(this, `<div class="ev-bar">${seg('mat', [['songshi', '甲：王珪传＋A／B 型输出'], ['dnsr', '乙：大日本史料第 1 页＋B 型输出']], this.s.mat)}　<button class="small" data-set="t0:${Date.now()}">${this.s.t0 ? '重新计时' : '开始计时'}</button> <span class="clock big-num">${this.s.t0 ? this.clock() : '15:00'}</span>　<button class="small" data-dl>导出记录</button></div>
        <div class="tabs">${seg('tab', [['ev', '① 填证据表（五条）'], ['err', `② 标错误（已标 ${marked.length}）`], ['tf', `③ 分真伪（${conf.length}）`]], this.s.tab)}</div>
        <div class="practice-grid"><div class="through-pane">${pane}</div><aside class="errref"><b>错误类型</b><ul>${ERRTYPES.map((e) => `<li>${e}</li>`).join('')}</ul><p class="sub">开场例子：网页抓取工具把唐代王珪的字“叔玠”写成“叔珠”，又漏掉王安石的封爵“舒國公”——“让模型读一下网页再告诉我”，本身就是一次抽取。</p></aside></div>`);
      this.querySelector('[data-dl]').onclick = () => download(`对勘实践_${this.s.mat}.md`, report());
    }
  }
  register('practice-lab', PracticeLab);

  /* ================= D29 结语 ================= */
  class HeroEnd7 extends HTMLElement {
    connectedCallback() {
      this.innerHTML = `<div class="hero-lab"><p class="hero-title">表中的一行，凭什么可以代替史料中的那句话？</p>
        <div class="hero-path">${[['拆得开', '断言与证据分开存放', 'D05'], ['认得准', '名字认作一个确定的人', 'D12'], ['对得上', '年号换算、地名带年代、同现与在场分开', 'D18'], ['查得回', '每一格回到原文的某一页', 'D25']].map(([a, b, p]) => `<a href="#${p}"><b>${a}</b><small>${b}</small><small class="sub">反例：${p}</small></a>`).join('')}</div>
        <p class="hero-lead">机器能很快地给出候选、填好格式；这四个条件，没有一个会因为模型更强而自动满足。</p>
        <p class="sub">第八周：同一张人物表，画成社会网络、放上历史地图、排成时间线——那时的错误节点，往往就来自今天的某一格。</p></div>`;
    }
  }
  register('hero-end7', HeroEnd7);

  /* ================= D31 概念表（v5 五块） ================= */
  class ConceptTable7 extends HTMLElement {
    connectedCallback() { this.q = ''; this.sel = null; this.addEventListener('input', (e) => { if (e.target.dataset.q != null) { this.q = e.target.value; this.render(); } }); this.addEventListener('click', (e) => { const b = e.target.closest('[data-term]'); if (b) { this.sel = b.dataset.term; this.render(); this.querySelector('.ccard.on')?.scrollIntoView({ block: 'start' }); } }); this.render(); }
    render() {
      const g = window.Deck.DATA.glossary; const q = this.q.toLowerCase();
      const match = (t) => !q || [t.term, t.en, t.definition, ...Object.values(t.fields), ...t.paragraphs].join(' ').toLowerCase().includes(q);
      const card = (t) => `<article class="ccard ${this.sel === t.term ? 'on' : ''}" id="c-${esc(t.term)}"><header><h3>${esc(t.term)}</h3><span class="sub">${esc(t.fields.alias || t.en)}｜${esc(t.fields.where || '')}</span></header>
        <div class="c5"><div><b>① 定义</b><p class="cdef">${esc(t.definition || '')}</p><p class="sub">它解决什么问题：${esc(t.fields.problem || '')}</p></div>
        <div><b>② 机制${t.formulaHtml ? '与公式' : ''}</b>${t.formulaHtml ? `<div class="formula">${t.formulaHtml}</div>` : ''}<details><summary>讲解</summary>${t.paragraphs.map((x) => `<p>${esc(x)}</p>`).join('')}</details></div>
        <div><b>③ 本讲例子</b><p>${esc(t.fields.classroom || '')}</p>${t.first_slide ? `<p>${pageLink(t.first_slide, '到 ' + t.first_slide + ' 动手看')}</p>` : ''}</div>
        <div><b>④ 易混处</b><p>${esc(t.fields.confusion || '')}</p></div>
        <div><b>⑤ 对历史研究的意义</b><p>${esc(t.fields.history || '')}</p></div></div></article>`;
      rerender(this, `<div class="glossary"><aside><input data-q placeholder="搜索中文、英文、释义" value="${esc(this.q)}">${g.categories.map((c) => `<h4>${esc(c.label)}</h4>${c.terms.filter(match).map((t) => `<button class="${this.sel === t.term ? 'sel' : ''}" data-term="${esc(t.term)}">${esc(t.term)}</button>`).join('')}`).join('')}</aside>
        <div class="glossary-main">${g.intro && !q ? `<p class="note-box">${esc(g.intro)}</p>` : ''}${g.categories.map((c) => { const ts = c.terms.filter(match); return ts.length ? `<h2>${esc(c.label)}</h2>${ts.map(card).join('')}` : ''; }).join('') || '<p class="note-box">没有找到匹配的概念。</p>'}
        ${g.previous?.length && !q ? `<h2>前几周已讲</h2><ul class="previous">${g.previous.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div></div>`);
    }
  }
  register('concept-table7', ConceptTable7);
})();
