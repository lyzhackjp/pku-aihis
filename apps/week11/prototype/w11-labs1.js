/* 第十一周页面组件（一）：基类与共用工具｜候选，未经教师确认｜2026-11-26（第一批） */
(() => {
  'use strict';
  const { esc, register } = window.Deck;
  const W = window.W11, { L, Mat, Through, answerCell, cellClick, cardBox, needPack, toRegister } = W;
  const S = window.W11_STATIC, EX = window.W11_EXAMPLES;
  const pct = (x) => (x == null || Number.isNaN(x) ? '—' : Math.round(x * 100) + '%');
  const frac = (a, b) => (b ? `${a}/${b}` : '—');
  W.pct = pct; W.frac = frac;

  /* 组件基类：页内状态存在贯穿记录的 page_state 里（随记录导出、恢复）；材料、记录、模型三类事件后重绘 */
  class Lab extends HTMLElement {
    connectedCallback() {
      this.pid = this.closest('deck-slide')?.getAttribute('slide-id') || this.tagName;
      this.classList.add('w9-lab');
      ['w11-materials', 'w11-through', 'w11-model'].forEach((n) => document.addEventListener(n, () => this.isConnected && !this._busy && this.render()));
      this.addEventListener('click', async (e) => { if (await cellClick(e, this)) return; this.onClick && this.onClick(e); });
      this.addEventListener('change', (e) => this.onChange && this.onChange(e));
      this.addEventListener('input', (e) => this.onInput && this.onInput(e));
      this.render();
    }
    get s() { const ps = Through.pageState(this.pid); for (const [k, v] of Object.entries(this.defaults())) if (!(k in ps)) ps[k] = JSON.parse(JSON.stringify(v)); return ps; }
    defaults() { return {}; }
    set(patch, { redraw = true } = {}) { Object.assign(this.s, patch); this._busy = !redraw; Through.save(); this._busy = false; if (redraw) this.render(); }
    page() { return window.Deck.pageById(this.pid); }
    out(html) { W.render(this, html); }
  }
  W.Lab = Lab;
  const badge = (cls, t) => `<span class="w9-badge ${cls}">${esc(t)}</span>`;
  W.nat = { calc: badge('calc', '实际计算'), tc: badge('teaching-construct', '教学构造'), replay: badge('replay', '预存回放'), stat: badge('none', '静态') };
  function marked(text, groups) {
    let h = esc(text);
    for (const [cls, words] of groups) for (const w of words) if (w) h = h.split(esc(w)).join(`<mark class="${cls}">${esc(w)}</mark>`);
    return h;
  }
  W.marked = marked;
  /* 片段标出：spans 为 [start,end) 下标（原文），cls 为类名 */
  function spanMark(text, spans) {
    const s = String(text); const pts = []; spans.forEach(([a, b, cls, title], i) => { pts.push([a, 1, i]); pts.push([b, 0, i]); });
    pts.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    let out = '', last = 0;
    for (const [pos, open, i] of pts) { out += esc(s.slice(last, pos)); last = pos; const sp = spans[i]; out += open ? `<mark class="${esc(sp[2] || '')}" title="${esc(sp[3] || '')}">` : '</mark>'; }
    return out + esc(s.slice(last));
  }
  W.spanMark = spanMark;
})();
