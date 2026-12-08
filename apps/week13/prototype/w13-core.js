/* 第十三周页面公用部分：组件基类、运行性质标签、页面外壳、小工具｜候选，未经教师确认｜2026-12-07
   照第十二周 w12-core.js 的做法（外壳、标签页、页内状态），去掉第十二周专用的词语层与录屏回放。 */
(() => {
  'use strict';
  const { esc, store, download, pageById } = window.Deck;
  const D = window.W13_DATA || {};

  /* ---------- 运行性质（五档，与第十二周相同） ---------- */
  const TIER_CLS = { 实际计算: 'calc', 实际运行: 'live', 预存回放: 'replay', 教学构造: 'teaching-construct', 静态: 'none' };
  const tier = (t, what) => `<span class="w9-badge ${TIER_CLS[t] || 'none'}" title="${esc(what || '')}">${esc(t)}</span>`;

  /* ---------- 标签页：同一栏里切换，不必往下滑 ---------- */
  let ctabN = 0;
  function tabs(items, active = 0) {
    const list = items.filter(Boolean); const id = 'ct' + (++ctabN);
    return `<div class="w12-ctabs" data-ct="${id}"><div class="w12-tabs" role="tablist">${list.map((x, i) => `<button class="${i === active ? 'on' : ''}" role="tab" data-ctab="${i}">${esc(x.label)}</button>`).join('')}</div>${list.map((x, i) => `<div class="w12-cpane" data-cpane="${i}"${i === active ? '' : ' hidden'}>${x.html}</div>`).join('')}</div>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ctab]'); if (!b) return;
    const box = b.closest('.w12-ctabs'); const i = b.dataset.ctab;
    box.querySelectorAll(':scope > .w12-tabs [data-ctab]').forEach((x) => x.classList.toggle('on', x === b));
    box.querySelectorAll(':scope > .w12-cpane').forEach((x) => { x.hidden = x.dataset.cpane !== i; });
  });

  /* ---------- 页面外壳：本页问题＋步骤条（上）、正文、动手观察（下） ---------- */
  function shell(page, html, { active } = {}) {
    const steps = page.steps || [];
    const rail = steps.map((t, i) => `<span data-step="${i}" class="${active === i ? 'active' : ''}" role="button" tabindex="0">${String(i + 1).padStart(2, '0')} · ${esc(t)}</span>${i < steps.length - 1 ? '<b aria-hidden="true">→</b>' : ''}`).join('');
    return `<div class="flow-shell w9-shell"><div class="flow-head"><p class="flow-question">${esc(page.question || '')}</p>${rail ? `<div class="flow-rail" aria-label="教学步骤">${rail}</div>` : ''}</div><div class="w9-shell-body">${html}</div>${page.student_operation ? `<p class="flow-try">动手观察：${esc(page.student_operation)}</p>` : ''}</div>`;
  }

  /* ---------- 基本／进阶两层：全局开关，记在本浏览器 ---------- */
  const layer = { get: () => store.get('layer', 'basic'), set(v) { store.set('layer', v); document.body.classList.toggle('w13-advanced', v === 'adv'); document.querySelectorAll('[data-layer]').forEach((b) => b.classList.toggle('on', b.dataset.layer === v)); } };
  const layerSwitch = () => `<span class="w13-layer" role="group" aria-label="讲解层次"><button data-layer="basic" class="${layer.get() === 'basic' ? 'on' : ''}">基本</button><button data-layer="adv" class="${layer.get() === 'adv' ? 'on' : ''}">进阶</button></span>`;
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-layer]'); if (b) layer.set(b.dataset.layer); });
  document.addEventListener('DOMContentLoaded', () => layer.set(layer.get()));

  /* 本页有没有进阶内容：有 .adv 或 .adv-inline／.adv-cell 才显示"基本／进阶"开关 */
  const hasAdv = (h) => /class="[^"]*\badv(-inline|-cell)?\b/.test(h || '');
  /* 分栏外壳：本页问题＋步骤条（点步骤高亮对应一栏）、并排的栏、运行记录、动手观察 */
  function flowCols(page, cols, { active, tpl, top = '', foot = '' } = {}) {
    const rail = cols.map((c, i) => `<span data-step="${i}" class="${active === i ? 'active' : ''}" role="button" tabindex="0">${String(i + 1).padStart(2, '0')} · ${esc(c.title)}</span>${i < cols.length - 1 ? '<b aria-hidden="true">→</b>' : ''}`).join('');
    return `<div class="flow-shell w9-shell w13-flow"><div class="flow-head"><p class="flow-question">${esc(page.question || '')}</p><div class="flow-rail" aria-label="教学步骤">${rail}</div></div>${top}
      <div class="flow-grid" style="grid-template-columns:${tpl || `repeat(${cols.length}, minmax(0, 1fr))`}">${cols.map((c, i) => `<section class="flow-col${active === i ? ' on' : ''}" data-col="${i}"><header><b>${String(i + 1).padStart(2, '0')}</b>${esc(c.title)}</header>${c.why ? `<p class="flow-why">${esc(c.why)}</p>` : ''}${c.body}</section>`).join('')}</div>
      ${foot}${page.student_operation ? `<p class="flow-try">动手观察：${esc(page.student_operation)}</p>` : ''}</div>`;
  }

  /* ---------- 组件基类：页内状态存在本浏览器（键：页号）；坏数据回到默认 ---------- */
  class Lab extends HTMLElement {
    connectedCallback() {
      if (this._init) return; this._init = true;
      this.pid = this.closest('deck-slide')?.getAttribute('slide-id') || this.tagName;
      this.classList.add('w9-lab', 'w12-lab', 'w13-lab');
      this.addEventListener('click', (e) => { const st = e.target.closest('[data-step]'); if (st && this.onStep) return this.onStep(+st.dataset.step); this.onClick && this.onClick(e); });
      this.addEventListener('keydown', (e) => { const st = e.target.closest('[data-step]'); if (st && e.key === 'Enter' && this.onStep) this.onStep(+st.dataset.step); });
      this.addEventListener('change', (e) => this.onChange && this.onChange(e));
      this.addEventListener('input', (e) => this.onInput && this.onInput(e));
      /* 分栏：页表有 steps、组件按 s.step 分段写的，各段并排成栏（照第三、九周的四栏流程版式） */
      const p = this.page();
      if (!this.noFlow && p && (p.steps || []).length > 1 && 'step' in this.defaults()) { const r0 = this.render.bind(this); this.render = () => this.flowRender(r0); }
      this.render();
    }
    get s() {
      if (!this._s) { const saved = store.get('page:' + this.pid, {}); const d = JSON.parse(JSON.stringify(this.defaults())); this._s = { ...d, ...(saved && typeof saved === 'object' ? this.clean(saved, d) : {}) }; }
      return this._s;
    }
    /* 只接受与默认值同类型的键，免得旧版本存下的坏状态把页面弄坏 */
    clean(saved, d) { const o = {}; for (const k of Object.keys(d)) if (k in saved && typeof saved[k] === typeof d[k]) o[k] = saved[k]; return o; }
    defaults() { return {}; }
    set(patch, { redraw = true, persist = true } = {}) { Object.assign(this.s, patch); if (persist) store.set('page:' + this.pid, this.s); if (redraw) this.render(); }
    page() { return pageById(this.pid); }
    out(html) {
      if (this._cap) { this._html = html; this._badge = this.badges ? this.badges() : ''; return; }
      const open = [...this.querySelectorAll('details')].map((d) => d.open);
      const p = this.page(); const adv = hasAdv(html);
      window.Deck.rerender(this, p ? shell(p, `<div class="w13-top">${adv ? layerSwitch() : ''}${this.badges ? this.badges() : ''}</div>` + html, { active: this.activeStep }) : html);
      const now = this.querySelectorAll('details'); if (now.length === open.length) now.forEach((d, i) => { if (open[i]) d.open = true; });
    }
    /* 不按 s.step 分段的组件（如浏览器训练）直接交出各栏内容 */
    outCols(bodies, { foot = '' } = {}) {
      const p = this.page(); const adv = bodies.some(hasAdv);
      window.Deck.rerender(this, flowCols(p, bodies.map((b, i) => ({ title: (p.steps || [])[i] || '', body: b })), { active: this.activeStep, tpl: this.tpl, top: `<div class="w13-top">${adv ? layerSwitch() : ''}${this.badges ? this.badges() : ''}</div>`, foot }));
    }
    /* 逐段渲染，收集每段的 HTML，排成并排的栏；运行记录说明只留一份，放在栏下 */
    flowRender(r0) {
      const p = this.page(); const steps = p.steps; const st = this.s; const keep = st.step; const caps = [];
      this._cap = true;
      try { for (let k = 0; k < steps.length; k++) { st.step = k; this._html = ''; this._badge = ''; try { r0(); } catch (err) { this._html = `<p class="bad">这一栏出错：${esc(err.message)}</p>`; } caps.push({ h: this._html, b: this._badge }); } }
      finally { st.step = keep; this._cap = false; }
      const recs = new Set(); let recHead = ''; const RE = /<p class="sub w13-rec">([^<：]*：)?([\s\S]*?)<\/p>/g;
      const full = new Set();
      const bodies = caps.map((c) => c.h.replace(RE, (m, h, body) => {
        const rest = body.replace(/<code>[\s\S]*?<\/code>/g, '').replace(/记录|依据|[、，；｜：:\s]/g, '');
        if (rest) full.add((h || '') + body); else { recHead = recHead || h || ''; (body.match(/<code>[\s\S]*?<\/code>/g) || [body]).forEach((x) => recs.add(x)); }
        return ''; }));
      const badges = [...new Set(caps.flatMap((c) => (c.b || '').split(/(?=<span class="w9-badge)/)).filter(Boolean))].join(' ');
      const adv = bodies.some(hasAdv);
      const open = [...this.querySelectorAll('details')].map((d) => d.open);
      window.Deck.rerender(this, flowCols(p, bodies.map((b, i) => ({ title: steps[i], why: (this.whys || [])[i], body: b })), { active: keep, tpl: this.tpl, top: `<div class="w13-top">${adv ? layerSwitch() : ''}${badges}</div>`, foot: [...full].map((x) => `<p class="sub w13-rec">${x}</p>`).join('') + (recs.size ? `<p class="sub w13-rec">${recHead || '依据：'}${[...recs].join('、')}</p>` : '') }));
      const now = this.querySelectorAll('details'); if (now.length === open.length) now.forEach((d, i) => { if (open[i]) d.open = true; });
    }
  }

  /* ---------- 小工具 ---------- */
  const pct = (x, d = 1) => (x == null || Number.isNaN(x) ? '—' : (x * 100).toFixed(d) + '%');
  const num = (x) => (x == null ? '—' : Number(x).toLocaleString('zh-CN'));
  const gb = (bytes) => (bytes / 1e9).toFixed(1) + ' GB';
  /* 字级对齐：标出与金标准不同的字（编辑距离回溯）；只在页面里显示，不另算分数 */
  function diffMark(gold, pred) {
    const a = [...(gold || '')], b = [...(pred || '')]; const n = a.length, m = b.length;
    if (n * m > 40000) return esc(pred);
    const D = Array.from({ length: n + 1 }, (_, i) => { const r = new Uint16Array(m + 1); r[0] = i; return r; }); for (let j = 0; j <= m; j++) D[0][j] = j;
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    const out = []; let i = n, j = m;
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) { out.push(a[i - 1] === b[j - 1] ? esc(b[j - 1]) : `<mark class="sub-c" title="应为 ${esc(a[i - 1])}">${esc(b[j - 1])}</mark>`); i--; j--; }
      else if (j > 0 && D[i][j] === D[i][j - 1] + 1) { out.push(`<mark class="ins-c" title="多出">${esc(b[j - 1])}</mark>`); j--; }
      else { out.push(`<mark class="del-c" title="漏了 ${esc(a[i - 1])}">·</mark>`); i--; }
    }
    return out.reverse().join('');
  }
  /* 简单的条形：values 为 0—1 */
  const bar = (v, cls = '') => `<span class="w13-bar ${cls}"><i style="width:${Math.max(0, Math.min(1, v || 0)) * 100}%"></i></span>`;
  /* 折线图（SVG），series=[{name, pts:[[x,y]], cls}] */
  function lineChart(series, { w = 520, h = 200, ylab = '', xlab = '', ymin = null, ymax = null, marks = [] } = {}) {
    const all = series.flatMap((s) => s.pts); if (!all.length) return '';
    const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = ymin ?? Math.min(...ys), y1 = ymax ?? Math.max(...ys);
    const L = 44, R = 10, T = 10, B = 28; const sx = (x) => L + (x - x0) / ((x1 - x0) || 1) * (w - L - R); const sy = (y) => T + (1 - (y - y0) / ((y1 - y0) || 1)) * (h - T - B);
    const ticks = [y0, (y0 + y1) / 2, y1];
    return `<svg class="w13-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(ylab)}">${ticks.map((t) => `<line x1="${L}" x2="${w - R}" y1="${sy(t)}" y2="${sy(t)}" class="grid"/><text x="${L - 4}" y="${sy(t) + 4}" text-anchor="end">${+t.toFixed(3)}</text>`).join('')}
      ${marks.map((m) => `<line x1="${sx(m.x)}" x2="${sx(m.x)}" y1="${T}" y2="${h - B}" class="mark"/><text x="${sx(m.x) + 3}" y="${T + 10}" class="mark">${esc(m.label)}</text>`).join('')}
      ${series.map((s) => `<polyline class="${esc(s.cls || '')}" points="${s.pts.map((p) => sx(p[0]) + ',' + sy(p[1])).join(' ')}"/>${s.pts.length < 30 ? s.pts.map((p) => `<circle class="${esc(s.cls || '')}" cx="${sx(p[0])}" cy="${sy(p[1])}" r="2.5"/>`).join('') : ''}`).join('')}
      ${[x0, Math.round((x0 + x1) / 2), x1].filter((v, i, a) => a.indexOf(v) === i).map((t) => `<text x="${sx(t)}" y="${h - 16}" text-anchor="middle">${t}</text>`).join('')}
      <text x="${(L + w - R) / 2}" y="${h - 3}" text-anchor="middle">${esc(xlab)}</text></svg>
      <p class="w13-legend">${series.map((s) => `<span class="${esc(s.cls || '')}">— ${esc(s.name)}</span>`).join(' ')}</p>`;
  }
  /* 载入一个本地数据脚本（file:// 下可用）；同一文件只载一次 */
  const loaded = new Map();
  function loadScript(src) {
    if (!loaded.has(src)) loaded.set(src, new Promise((ok, bad) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => bad(new Error('载入失败：' + src)); document.head.append(s); }));
    return loaded.get(src);
  }

  window.W13 = { D, esc, tier, tabs, shell, Lab, pct, num, gb, diffMark, bar, lineChart, loadScript, download, store, layer };
})();
