/* 第十一周页面组件（五）：D08、D19、D22｜候选，未经教师确认｜2026-11-26（第三批；D12 暂缓） */
(() => {
  'use strict';
  const { esc, register } = window.Deck;
  const W = window.W11, { L, Through, Lab, runsFor } = W;
  const S2 = window.W11_STATIC2, EX = window.W11_EXAMPLES, PUB = window.W11_PUBLIC || {};
  /* ================= D19 多方法与多材料 ================= */
  class Methods extends Lab {
    defaults() { return { open: null, mine: { sources_in_hand: '', note_count: '', page_systems: '', problem: '' } }; }
    render() {
      const s = this.s, M = S2.m19, m = s.mine;
      const filled = m.sources_in_hand && m.problem;
      const rec = filled ? L.recommendSteps({ sources_in_hand: m.sources_in_hand, note_count: +m.note_count || 0, problem: m.problem }) : null;
      const cell = (si, mi) => { const k = `${si}|${mi}`, t = M.steps[si][2][mi]; return `<td class="w11-m19 ${s.open === k ? 'on' : ''}" data-cell19="${k}">${s.open === k ? `<b>${esc(t)}</b><div class="sub">${esc(M.steps[si][1])}</div>` : esc(t.length > 14 ? t.slice(0, 14) + '…' : t)}</td>`; };
      this.out(`<h4>材料 × 步骤（扩充部分乙〇，本课归纳）${W.nat.stat}</h4><p class="sub">点格子展开要点与对应的讲义、扩充部分小节和页面。</p>
        <table class="items w11-m19t"><tr><th>步骤</th>${M.materials.map(([, n, d]) => `<th>${esc(n)}${d ? `<div class="sub">${esc(d)}</div>` : ''}</th>`).join('')}</tr>
        ${M.steps.map((st, si) => `<tr><td><b>${esc(st[0])}</b></td>${M.materials.map((_, mi) => cell(si, mi)).join('')}</tr>`).join('')}</table>
        <ul class="sub">${M.notes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <h4>进阶：为自己的课程论文填一列 ${W.nat.calc}</h4>
        <p><label>原文是否在手 <select data-m="sources_in_hand"><option value="">（选）</option>${[['yes', '是'], ['partial', '部分'], ['no', '否']].map(([k, z]) => `<option value="${k}" ${m.sources_in_hand === k ? 'selected' : ''}>${z}</option>`).join('')}</select></label>
          <label>脚注条数 <input type="number" min="0" data-m="note_count" value="${esc(m.note_count)}" style="width:5em"></label>
          <label>注释用几套页码体系 <input data-m="page_systems" value="${esc(m.page_systems)}" size="10" placeholder="如：原刊页、发言番号"></label>
          <label>文字的主要毛病 <select data-m="problem"><option value="">（选）</option>${Object.keys(L.PROBLEM_STEP).map((k) => `<option ${m.problem === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label></p>
        ${rec ? `<p>推荐先做：<b>${rec.first.map(esc).join(' → ')}</b></p><ul>${rec.why.map((x) => `<li>${esc(x)}</li>`).join('')}${rec.excluded.map((x) => `<li class="nil">${esc(x)}</li>`).join('')}</ul>` : '<p class="sub">填"原文是否在手"与"主要毛病"后给出推荐。</p>'}
        <p class="sub">规则写在页上：原文不在手的不推荐深度审读；脚注多于 30 条的先做注释核验（扩充部分乙〇）；其余按"主要毛病"对应一步，再补逆向大纲（本课约定）。这只是起点，不替你决定。</p>`);
    }
    onClick(e) { const c = e.target.closest('[data-cell19]'); if (c) this.set({ open: this.s.open === c.dataset.cell19 ? null : c.dataset.cell19 }); }
    onChange(e) { const t = e.target; if (t.dataset.m) { this.s.mine[t.dataset.m] = t.value; this.set({}); } }
  }
  register('methods-lab', Methods);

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
