/* 第十二周页面公用部分：组件基类、运行性质标签、词语层、终端回放、贯穿记录｜候选，未经教师确认｜2026-12-02（第一批） */
(() => {
  'use strict';
  const { esc, store, download, pageById } = window.Deck;
  const L = window.W12Lib; const D = window.W12_DATA;
  const TERMS = D.terms;

  /* ---------- 运行性质（五档，教师 2026-12-02） ---------- */
  const TIER_CLS = { 实际计算: 'calc', 实际运行: 'live', 预存回放: 'replay', 教学构造: 'teaching-construct', 静态: 'none' };
  const tier = (t, what) => `<span class="w9-badge ${TIER_CLS[t] || 'none'}" title="${esc(what || '')}">${esc(t)}</span>`;

  /* ---------- 同一栏里的多段回放：用标签切换，不必往下滑 ---------- */
  let ctabN = 0;
  function castTabs(items) {
    const list = items.filter(Boolean); if (list.length < 2) return list.map((x) => x.html).join('');
    const id = 'ct' + (++ctabN);
    return `<div class="w12-ctabs" data-ct="${id}"><div class="w12-tabs" role="tablist">${list.map((x, i) => `<button class="${i ? '' : 'on'}" role="tab" data-ctab="${i}">${esc(x.label)}</button>`).join('')}</div>${list.map((x, i) => `<div class="w12-cpane" data-cpane="${i}"${i ? ' hidden' : ''}>${x.html}</div>`).join('')}</div>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ctab]'); if (!b) return;
    const box = b.closest('.w12-ctabs'); const i = b.dataset.ctab;
    box.querySelectorAll(':scope > .w12-tabs [data-ctab]').forEach((x) => x.classList.toggle('on', x === b));
    box.querySelectorAll(':scope > .w12-cpane').forEach((x) => { x.hidden = x.dataset.cpane !== i; });
  });

  /* ---------- 页面外壳：本页问题＋步骤条（上）、正文（中间滚动）、动手观察（下）；照第十一周 W11.shell ---------- */
  function shell(page, html, { active } = {}) {
    const steps = page.steps || [];
    const rail = steps.map((t, i) => `<span data-step="${i}" class="${active === i ? 'active' : ''}">${String(i + 1).padStart(2, '0')} · ${esc(t)}</span>${i < steps.length - 1 ? '<b aria-hidden="true">→</b>' : ''}`).join('');
    return `<div class="flow-shell w9-shell"><div class="flow-head"><p class="flow-question">${esc(page.question || '')}</p>${rail ? `<div class="flow-rail" aria-label="教学步骤">${rail}</div>` : ''}</div><div class="w9-shell-body">${html}</div>${page.student_operation ? `<p class="flow-try">动手观察：${esc(page.student_operation)}</p>` : ''}</div>`;
  }

  /* ---------- 组件基类：页内状态存在本浏览器（键：页号）；坏数据回到默认 ---------- */
  class Lab extends HTMLElement {
    connectedCallback() {
      this.pid = this.closest('deck-slide')?.getAttribute('slide-id') || this.tagName;
      this.classList.add('w9-lab', 'w12-lab');
      this.addEventListener('click', (e) => { const st = e.target.closest('[data-step]'); if (st && this.onStep) return this.onStep(+st.dataset.step); this.onClick && this.onClick(e); });
      this.addEventListener('change', (e) => this.onChange && this.onChange(e));
      this.addEventListener('input', (e) => this.onInput && this.onInput(e));
      this.render();
    }
    get s() {
      if (!this._s) { const saved = store.get('page:' + this.pid, {}); this._s = { ...JSON.parse(JSON.stringify(this.defaults())), ...(saved && typeof saved === 'object' ? saved : {}) }; }
      return this._s;
    }
    defaults() { return {}; }
    set(patch, { redraw = true, persist = true } = {}) { Object.assign(this.s, patch); if (persist) store.set('page:' + this.pid, this.s); if (redraw) this.render(); }
    page() { return pageById(this.pid); }
    get noShell() { return false; }
    out(html) {
      const open = [...this.querySelectorAll('details')].map((d) => d.open);
      const p = this.page();
      window.Deck.rerender(this, p && !this.noShell ? shell(p, html, { active: this.activeStep }) : html);
      const now = this.querySelectorAll('details'); if (now.length === open.length) now.forEach((d, i) => { if (open[i]) d.open = true; });
      decorate(this);
    }
  }

  /* ---------- 词语层 ---------- */
  const byAtom = new Map(); for (const t of TERMS) for (const a of t.atoms) if (!byAtom.has(a)) byAtom.set(a, t);
  /** 在页面文字里标出一个词：term('环境') 或 term('分支', '分支', 'git')。不做全文自动匹配。 */
  const term = (atom, text = atom, sense = null) => byAtom.has(atom) ? `<span class="w12-term" tabindex="0" data-atom="${esc(atom)}"${sense ? ` data-sense="${esc(sense)}"` : ''}>${esc(text)}</span>` : esc(text);
  const sectionOf = (pid) => { const p = pageById(pid); const a = (p?.anchor || '').split('；')[0].replace(/（\d+分钟）/, ''); return a; };
  const unknown = { get: () => store.get('unknown-words', []), add(w, pid) { const l = this.get(); if (!l.some((x) => x.word === w)) { l.push({ word: w, page: pid, at: new Date().toISOString().slice(0, 16) }); store.set('unknown-words', l); } } };
  let pop = null;
  // 关键概念（讲义 40 个）：浮窗里直接显示概念表的解释，不必跳到概念页
  const CONCEPTS = new Map(((window.DECK_DATA || {}).glossary?.categories || []).flatMap((c) => c.terms || []).map((t) => [t.term, t]));
  function conceptBox(name) {
    const c = CONCEPTS.get(name); if (!c) return '';
    const fx = c.fields || {};
    return `<div class="w12-concept"><p><span class="sub">概念：</span><b>${esc(c.term)}</b>${c.en ? ` <span class="sub">${esc(c.en)}</span>` : ''}</p>${(c.paragraphs || []).map((x) => `<p>${esc(x)}</p>`).join('')}${fx.problem ? `<p><span class="sub">要解决的问题：</span>${esc(fx.problem)}</p>` : ''}${fx.confusion ? `<p><span class="sub">容易混淆：</span>${esc(fx.confusion)}</p>` : ''}<p class="sub"><a href="#D22">概念表</a></p></div>`;
  }
  function showTerm(el) {
    const atom = el.dataset.atom; const pid = el.closest('deck-slide')?.getAttribute('slide-id');
    const f = L.floatFor(TERMS, atom, sectionOf(pid));
    let sense = null;
    try { sense = L.senseFor(TERMS, D_PAGES(), pid, atom); } catch { /* 无义项 */ }
    if (el.dataset.sense && sense?.folded?.length) { const want = sense.term.senses.find((s) => s.sense_id === el.dataset.sense && s.atom === atom); if (want) sense = { ...sense, shown: want, folded: sense.term.senses.filter((s) => s.atom === atom && s !== want) }; }
    pop = pop || Object.assign(document.createElement('div'), { className: 'w12-pop', role: 'dialog' });
    const anchors = (f.term.anchors || []).filter((a) => a.atom === atom);
    pop.innerHTML = f.kind === '产品名'
      ? `<b>${esc(atom)}</b> <span class="sub">产品名</span><p>类别：${esc(f.category)}</p>`
      : `<b>${esc(atom)}</b> <span class="sub">${esc(f.kind)} 级${f.term.word !== atom ? ` · 词条"${esc(f.term.word)}"` : ''}</span>
        ${sense?.shown ? `<p class="w12-sense"><span class="sub">这里取：</span>${esc(sense.shown.gloss)}${sense.shown.source === '待回写甲〇' ? ' <span class="sub">（待回写甲〇）</span>' : ''}</p>${sense.folded.map((s) => `<details><summary>另一义</summary><p>${esc(s.gloss)}${s.used ? '' : '（本讲不用这个意思）'}</p></details>`).join('')}` : ''}
        ${f.short ? `<p><span class="sub">讲义小字：</span>${esc(f.short)}</p>` : ''}
        ${f.long ? `<details><summary>甲〇的解释</summary><p>${esc(f.long)}</p>${f.seen ? `<p class="sub">演示时在哪里看到：${esc(f.seen)}</p>` : ''}</details>` : ''}
        ${conceptBox(f.concept || atom)}
        ${anchors.length ? `<p class="sub">在演示中看见：${anchors.map((a) => `<a href="#${esc(a.page)}">${esc(a.page)}</a>${a.status === 'planned' ? '（待录）' : ''}`).join(' ')}</p>` : ''}
        <p><button class="small" data-unknown="${esc(atom)}">我还是不懂这个词</button> <a href="#D21" class="small">词语页</a></p>`;
    document.body.append(pop);
    const r = el.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(innerWidth - 360, r.left)) + 'px';
    pop.style.top = (r.bottom + 6 + scrollY) + 'px';
    pop.hidden = false;
  }
  const D_PAGES = () => window.DECK_DATA.pages;
  document.addEventListener('click', (e) => {
    const t = e.target.closest?.('.w12-term'); if (t && !document.body.classList.contains('w12-terms-off')) { showTerm(t); e.stopPropagation(); return; }
    const u = e.target.closest?.('[data-unknown]'); if (u) { unknown.add(u.dataset.unknown, u.closest('.w12-pop') ? location.hash.slice(1) : ''); u.textContent = '已登记（词语页可导出）'; return; }
    if (pop && !e.target.closest('.w12-pop')) pop.hidden = true;
  }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && pop) pop.hidden = true; if ((e.key === 'Enter') && e.target.classList?.contains('w12-term')) showTerm(e.target); });
  document.addEventListener('mouseover', (e) => { const t = e.target.closest?.('.w12-term'); if (t && !document.body.classList.contains('w12-terms-off') && matchMedia('(hover: hover)').matches) { clearTimeout(t._h); t._h = setTimeout(() => t.matches(':hover') && showTerm(t), 350); } });

  /* 每页"本页用词"：取页表该页的 term_anchors（显式标记，不做全文匹配） */
  function decorate(lab) {
    const slide = lab.closest('deck-slide'); if (!slide || slide.querySelector('.w12-words')) return;
    const p = pageById(lab.pid); const an = p?.term_anchors || []; if (!an.length) return;
    const box = document.createElement('details'); box.className = 'w12-words';
    const atoms = [...new Map(an.map((a) => [a.atom + (a.sense || ''), a])).values()];
    box.innerHTML = `<summary>本页用词（${atoms.length}）</summary><p>${atoms.map((a) => `${term(a.atom, a.atom + (a.sense ? `（${a.sense}）` : ''), a.sense)}<span class="sub"> ${esc(a.where)}${a.status === 'planned' ? '｜待课前录制' : ''}</span>`).join('<br>')}</p>`;
    lab.append(box);
  }

  /* ---------- 终端回放 ---------- */
  const REC = D.recordings;
  const recMeta = (id) => REC[id] || { recording_id: id, status: 'pending', files: {} };
  function pending(id, what = '') {
    return `<p class="w12-pending" title="录制前这里不显示任何输出；录制步骤见课前环境方案">${esc(id)} 待课前录制${what ? '：' + esc(what) : ''}</p>`;
  }
  function recLine(m) {
    const more = `${esc(m.machine || '')}${m.commit ? `，提交 ${esc(String(m.commit).slice(0, 7))}` : ''}${m.tool_versions ? '；' + esc(Object.entries(m.tool_versions).map(([k, v]) => `${k} ${v}`).join('、')) : ''}`;
    return `<div class="sub w12-recmeta">${tier(m.nature || '预存回放')} ${esc(m.recording_id)}｜${esc(m.title || '')}｜录制 ${esc(String(m.recorded_at || '').slice(0, 10))} <details style="display:inline"><summary>录制环境</summary>${more}</details></div>`;
  }
  class Cast extends HTMLElement {
    connectedCallback() {
      if (this._b) return; this._b = true;
      const id = this.getAttribute('rec'); const m = recMeta(id);
      const file = this.getAttribute('file') || Object.keys(m.files || {}).find((f) => f.endsWith('.cast'));
      if (m.status === 'pending' || !file || !m.files?.[file]) { this.innerHTML = pending(id, this.getAttribute('what') || ''); return; }
      this.cast = L.load(m.files[file], { recording_id: id, recorded_at: m.recorded_at });
      this.lines = this.cast.events.filter((e) => e.type === 'o');
      this.track = JSON.parse(this.getAttribute('track') || '[]');
      this.cards = this.track.length ? L.annotate({ ...this.cast, events: this.lines }, { items: this.track }, TERMS) : [];
      this.i = 0; this.dur = this.lines.at(-1)?.time || 0;
      this.innerHTML = `${recLine(m)}<div class="w12-term-pane"><pre class="w12-tty" aria-live="off"></pre><aside class="w12-cards"></aside></div>
        <div class="w12-castbar"><button class="small" data-c="play">▶ 播放</button><button class="small" data-c="step" title="跳到下一条命令">下一段</button><button class="small" data-c="end">到结尾</button><button class="small" data-c="reset">从头</button>
        <input type="range" min="0" max="${this.lines.length}" value="0" data-c="seek" aria-label="回放进度"><input type="search" placeholder="搜索输出" data-c="q" size="10"><span class="sub" data-c="pos"></span></div>`;
      this.addEventListener('click', (e) => { const c = e.target.dataset?.c; if (c === 'play') this.toggle(); if (c === 'step') this.go(this.nextCmd()); if (c === 'end') this.go(this.lines.length); if (c === 'reset') this.go(0); });
      this.addEventListener('input', (e) => { if (e.target.dataset.c === 'seek') this.go(+e.target.value); });
      this.addEventListener('change', (e) => { if (e.target.dataset.c === 'q' && e.target.value) { const h = L.search({ events: this.lines.map((x) => ({ ...x, text: L.stripAnsi(x.text) })) }, e.target.value); this.go(h.length ? h.find((x) => x.index >= this.i)?.index + 1 || h[0].index + 1 : this.i); this.querySelector('[data-c=pos]').textContent = h.length ? `找到 ${h.length} 处` : '没有找到'; } });
      // 默认显示第一条命令及其输出（停在第二个提示符之前）
      const first = this.nextCmd(-1); const second = first < this.lines.length ? this.nextCmd(first) : this.lines.length;
      this.go(+(this.getAttribute('start') || 0) || Math.max(1, second - 1));
    }
    disconnectedCallback() { clearInterval(this.t); }
    nextCmd(from = this.i) { for (let k = from + 1; k < this.lines.length; k++) if (/demo@w12 .* %/.test(L.stripAnsi(this.lines[k].text))) return k + 1; return this.lines.length; }
    toggle() { if (this.t) { clearInterval(this.t); this.t = null; this.querySelector('[data-c=play]').textContent = '▶ 播放'; return; } this.querySelector('[data-c=play]').textContent = '⏸ 暂停'; this.t = setInterval(() => { if (this.i >= this.lines.length) return this.toggle(); this.go(this.i + 1); }, 60); }
    go(n) {
      this.i = Math.max(0, Math.min(this.lines.length, n));
      // 终端里的回车（\r）表示回到行首覆盖：进度条只留最后一次的样子
      const raw = this.lines.slice(0, this.i).map((e) => e.text).join('').replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/\x1b\][^\x07]*\x07/g, '').replace(/[\x0e\x0f]/g, '');
      const txt = raw.split('\n').map((l) => { const parts = l.split('\r').filter((x) => x !== ''); return parts.length ? parts[parts.length - 1] : ''; }).join('\n');
      const pre = this.querySelector('.w12-tty'); pre.textContent = txt.split('\n').slice(-400).join('\n'); pre.scrollTop = pre.scrollHeight;
      this.querySelector('[data-c=seek]').value = this.i;
      this.querySelector('[data-c=pos]').textContent = `${this.i}/${this.lines.length}｜${(this.lines[this.i - 1]?.time || 0).toFixed(1)} 秒`;
      const shown = this.cards.filter((c) => c.index < this.i);
      this.querySelector('.w12-cards').innerHTML = shown.map((c) => { const full = c.term.lecture[0]?.gloss_short || c.term.gloss_long || ''; const cut = full.length > 60; return `<div class="w12-card${cut ? ' cut' : ''}" tabindex="0" title="${esc(full)}">${term(c.atom, c.atom, c.sense_id)}<span class="sub short">${esc(cut ? full.slice(0, 60) + '…' : full)}</span>${cut ? `<span class="sub full">${esc(full)}</span>` : ''}</div>`; }).join('');
    }
  }
  window.Deck.register('w12-cast', Cast);

  /* ---------- 贯穿记录（D29 与 D00 共用）：导出前去掉 Key 一类字段；导入先验证，坏文件保留旧记录 ---------- */
  const TK = 'through';
  const Through = {
    get() { const r = store.get(TK, null); return r && r.kind === 'w12-through/v1' ? r : { kind: 'w12-through/v1', mine: {}, todo: '' }; },
    save(r) { store.set(TK, r); document.dispatchEvent(new CustomEvent('w12-through')); },
    exportJson() { const r = this.get(); return JSON.stringify({ ...r, exported: new Date().toISOString() }, (k, v) => (/^(apiKey|key|token|authorization)$/i.test(k) ? undefined : v), 1); },
    parse(text) {
      const j=JSON.parse(text);
      if (j?.kind!=='w12-through/v1'||!j.mine||typeof j.mine!=='object'||Array.isArray(j.mine)||
          Object.keys(j).some(k=>!['kind','mine','todo','exported'].includes(k))||
          (j.todo!==undefined && typeof j.todo!=='string')||
          (j.exported!==undefined && typeof j.exported!=='string')||
          Object.entries(j.mine).some(([k,v])=>! /^(cp[0-5]|stage[0-4])$/.test(k)||typeof v!=='string'))
        throw Error('记录内容格式不对');
      return {kind:j.kind,mine:j.mine,todo:j.todo||''};
    },
    importJson(text) { this.save(this.parse(text)); },
  };

  /* ---------- 顶栏：词语层开关、不懂的词 ---------- */
  function topBar() {
    const top = document.querySelector('.deck-top'); if (!top) return false; if (top.querySelector('.w12-bar')) return true;
    const span = document.createElement('span'); span.className = 'w12-bar';
    const draw = () => { const off = document.body.classList.contains('w12-terms-off'); span.innerHTML = `<button class="small ${off ? '' : 'on'}" data-w12-terms title="背景词的悬停释义">词语层：${off ? '关' : '开'}</button>`; };
    if (store.get('terms-off', false)) document.body.classList.add('w12-terms-off');
    draw();
    span.addEventListener('click', (e) => { if (e.target.closest('[data-w12-terms]')) { document.body.classList.toggle('w12-terms-off'); store.set('terms-off', document.body.classList.contains('w12-terms-off')); draw(); } });
    top.insertBefore(span, top.querySelector('[data-act="presenter"]') || null);
    return true;
  }
  (function waitTop(n) { if (!topBar() && n > 0) setTimeout(() => waitTop(n - 1), 100); })(50);

  const srcBox = (title, text, { open = false, lang = '' } = {}) => `<details ${open ? 'open' : ''}><summary>${esc(title)}</summary><pre class="srcbox ${esc(lang)}">${esc(text)}</pre></details>`;
  // B 线检查点回放：n 为 1—6；未录时显示待录
  function cpCast(n, what = '') {
    const m = recMeta('R-10'); const f = `R-10_cp${n}.cast`;
    if (m.status === 'pending' || !m.files || !m.files[f]) return pending('R-10 ' + '①②③④⑤⑥'[n - 1], what);
    const c = (m.checkpoints || {})[f] || {};
    const one = (ff, cc) => `<w12-cast rec="R-10" file="${ff}"></w12-cast><p class="sub">${tier('预存回放')} B 线检查点${esc(cc.name || '')}：${esc(cc.observed || '')}</p>`;
    const body = n === 6 && m.files['R-10_cp6b.cast'] ? castTabs([{ label: '⑥ 打包、拉取请求与合并', html: one(f, c) }, { label: '⑥ 评审（补录）', html: one('R-10_cp6b.cast', (m.checkpoints || {})['R-10_cp6b.cast'] || {}) }]) : one(f, c);
    return body + `<p class="sub">仓库：<a href="${esc(m.repo)}" target="_blank" rel="noopener">${esc(m.repo)}</a></p>`;
  }
  function recShot(id, f, cap) {
    const src = (recMeta(id).images || []).find((x) => x.endsWith('/' + f));
    return src ? `<figure class="w12-shot"><img src="${esc(src)}" alt="${esc(cap)}" loading="lazy"><figcaption class="sub">${esc(cap)}</figcaption></figure>` : '';
  }
  window.W12 = { L, D, TERMS, esc, tier, Lab, term, pending, recMeta, recLine, Through, unknown, srcBox, download, cpCast, recShot, castTabs };
})();
