/* 第十一周页面组件（五）：D08、D19、D22｜候选，未经教师确认｜2026-11-26（第三批；D12 暂缓） */
(() => {
  'use strict';
  const { esc, register } = window.Deck;
  const W = window.W11, { L, Through, Lab, runsFor } = W;
  const S2 = window.W11_STATIC2, EX = window.W11_EXAMPLES, PUB = window.W11_PUBLIC || {};
  /* ================= D22 案例页 ================= */
  const FIELDS = [['question', '研究问题'], ['material', '材料'], ['methods', '方法'], ['steps', '步骤'], ['findings', '发现'], ['limits', '局限与核验'], ['task', '学生可做'], ['demo', '演示建议'], ['access', '数据与代码'], ['source', '出处（读取深度）']];
  class Cases extends Lab {
    defaults() { return { group: '', open: {} }; }
    render() {
      const s = this.s, cs = PUB.cases || [], groups = [...new Set(cs.map((c) => c.group))];
      const shown = cs.filter((c) => !s.group || c.group === s.group);
      this.out(`<p>${['', ...groups].map((g) => `<label><input type="radio" name="cgrp" value="${esc(g)}" ${s.group === g ? 'checked' : ''}> ${esc(g || '全部')}</label>`).join(' ')}<span class="sub">　${shown.length} 案；取自案例整理.typ（十三栏），读取深度见各卡"出处"。</span></p>
        <div class="w11-cases">${shown.map((c) => { const j = S2.caseJump[c.id]; return `<article class="w11-case"><header><span class="mono">${esc(c.id)}</span> <b>${esc(c.title)}</b><span class="sub">　讲义 ${esc(c.lecture)}｜${esc(c.group)}</span></header>
          <p>${esc(c.findings)}</p>
          <p>${j ? `<button class="small" data-go="${j}">学生可做 → ${j}</button>` : '<span class="w9-badge none">静态卡</span>'} <button class="small" data-open="${esc(c.id)}">${s.open[c.id] ? '收起' : '十栏'}</button></p>
          ${s.open[c.id] ? `<dl>${FIELDS.map(([k, z]) => `<dt>${z}</dt><dd>${esc(c[k] || '')}</dd>`).join('')}</dl>` : ''}</article>`; }).join('')}</div>`);
    }
    onClick(e) {
      const t = e.target;
      if (t.dataset.go) location.hash = '#' + t.dataset.go;
      if (t.dataset.open) { this.s.open[t.dataset.open] = !this.s.open[t.dataset.open]; this.set({}); }
    }
    onChange(e) { if (e.target.name === 'cgrp') this.set({ group: e.target.value }); }
  }
  register('cases-lab', Cases);
})();
