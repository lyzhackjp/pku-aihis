/* 第十周页面组件（一）：共用组件基类，导入部分见 reading.js｜候选，未经教师确认｜2026-11-16（第一批） */
(() => {
  'use strict';
  const { esc, store, register } = window.Deck;
  const W = window.W10, { L, Mat, Through, card, answerCell, cellClick, cardBox, sourceBox, needPack, toSheet } = W;
  const S = window.W10_STATIC;
  const fmt = (x, d = 3) => (x == null || Number.isNaN(x) ? '—' : String(Math.round(x * 10 ** d) / 10 ** d));
  const pct = (x) => (x == null ? '—' : Math.round(x * 100) + '%');

  /* 组件基类：页内状态存在贯穿记录的 page_state 里（随记录导出、恢复）；监听材料、记录、模型三类事件后重绘 */
  class Lab extends HTMLElement {
    connectedCallback() {
      this.pid = this.closest('deck-slide')?.getAttribute('slide-id') || this.tagName;
      this.classList.add('w9-lab');
      ['w10-materials', 'w10-through', 'w10-model'].forEach((n) => document.addEventListener(n, () => this.isConnected && !this._busy && this.render()));
      this.addEventListener('click', async (e) => { if (await cellClick(e, this)) return; const sh = e.target.closest('[data-sheet]'); if (sh && this.sheetRow) { toSheet(this.sheetRow(sh.dataset.sheet)); return; } this.onClick && this.onClick(e); });
      this.addEventListener('change', (e) => this.onChange && this.onChange(e));
      this.addEventListener('input', (e) => this.onInput && this.onInput(e));
      this.render();
    }
    get s() { const ps = Through.pageState(this.pid); for (const [k, v] of Object.entries(this.defaults())) if (!(k in ps)) ps[k] = v; return ps; }
    defaults() { return {}; }
    set(patch, { redraw = true } = {}) { Object.assign(this.s, patch); this._busy = !redraw; Through.save(); this._busy = false; if (redraw) this.render(); }
    page() { return window.Deck.pageById(this.pid); }
    out(html) { W.render(this, html); }
  }
  W.Lab = Lab;
  const sendBtn = (k, label = '送入对照单') => `<button class="small" data-sheet="${esc(k)}">${label}</button>`;
  W.sendBtn = sendBtn;
  /* 高亮：把若干词标出（只作显示） */
  function marked(text, groups) {
    let h = esc(text);
    for (const [cls, words] of groups) for (const w of words) if (w) h = h.split(esc(w)).join(`<mark class="${cls}">${esc(w)}</mark>`);
    return h;
  }
  W.marked = marked;


})();
