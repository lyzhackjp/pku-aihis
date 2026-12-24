/* 第八周页面组件（二）：D23、D24。依赖 week08-labs.js 导出的 window.W8L。 */
(() => {
  'use strict';
  const { esc, store, pageById, pageLink, download, flowShell, rerender, register } = window.Deck;
  const W = window.W8, { Lab, seg, f2, posFor, egoPos } = window.W8L;

  /* 讲义 @fig-toy 的点位（pt），按比例放大，保持与讲义图一致。 */
  const TOY_POS = { 甲: [30, 20], 乙: [30, 92], 丙: [90, 56], 丁: [150, 56], 戊: [210, 56], 己: [270, 20], 庚: [270, 92] };
  const toyP = (g) => g.nodes.map((n) => { const p = TOY_POS[n.id]; return p ? [40 + p[0] * 1.6, 30 + p[1] * 2.2] : [240, 120]; });

  /* 在材料上叠加使用者加删的边，得到“工作中的”无向图。 */
  function workGraph(m, edits) {
    const base = W.graph(m, { directed: false, allNodes: true }), key = (a, b) => JSON.stringify([a, b].map(String).sort());
    const set = new Map(base.edges.map((e) => [key(e.s, e.t), e]));
    for (const [a, b, op] of edits) { if (!base.index.has(String(a)) || !base.index.has(String(b))) continue; const k = key(a, b); if (op === 'add') set.set(k, { s: a, t: b, w: 1, recs: [{ type: '（本页添加）' }], added: true }); else set.delete(k); }
    return { nodes: base.nodes, index: base.index, directed: false, edges: [...set.values()], records: set.size };
  }

  window.W8L.workGraph = workGraph;
  window.W8L.toyP = toyP;

  /* ================= D23 回读：王珪边表小任务（贯穿页） ================= */
  const STAGES = [
    { k: 'scale', name: '读图', page: 'D01', hint: '比较两张图（全部关系、去掉纪念文字），各写一句“在现存记录中……”。3 分钟。' },
    { k: 'pattern', name: '挑一个格局', page: 'D01', hint: '例如“去掉纪念文字以后，王珪推荐的人多于推荐他的人”，或“为王珪写跋的人都比他晚”。2 分钟。' },
    { k: 'source', name: '回读三条原文', page: 'D14', hint: '从练习材料一、二与边表出处栏中选三条与这个格局有关的原文，记下位置。7 分钟。' },
    { k: 'readback', name: '下判断', page: 'D04', hint: '这个格局来自史实、来源的构成，还是编码的约定？能写进论文的哪一句？还缺什么材料？3 分钟。' },
  ];
  class ReadbackThrough extends Lab {
    get key() { return 'w8/D23'; }
    defaults() { return { mat: 'cbdb-wanggui', stage: 'scale', s1a: '', s1b: '', pattern: '', picks: [], judge: '', sentence: '', need: '', done: {} }; }
    sync() { const d = this.s.done; this.s.done = { scale: !!(this.s.s1a && this.s.s1b), pattern: !!this.s.pattern.trim(), source: this.s.picks.length >= 3, readback: !!(this.s.judge && this.s.sentence.trim()) }; store.set(this.key, this.s); const ch = JSON.stringify(d) !== JSON.stringify(this.s.done); if (ch) document.dispatchEvent(new CustomEvent('w8-through')); return ch; }
    save() { this.sync(); this.render(); }
    /* 打字时不整页重绘（保留输入法与光标），只在完成状态变化时更新侧栏。 */
    onInput() { if (this.sync()) { const r = this.querySelector('.through-rail'); if (r) r.innerHTML = this.rail(); } }
    rail() {
      const s = this.s, st = STAGES.find((x) => x.k === s.stage);
      return `<p><b>王珪边表小任务</b>：两人一组，13 分钟＋两组报告 2 分钟。</p>
        <div class="stage-grid">${STAGES.map((x, i) => `<button data-set="stage:${x.k}" class="${s.stage === x.k ? 'on' : ''} ${s.done[x.k] ? 'done' : ''}">${i + 1} ${x.name}</button>`).join('')}</div>
        <p class="note-box">${esc(st.hint)} 讲解页：${pageLink(st.page)}</p>
        <ul class="conds">${[['选尺度', 'scale'], ['看格局', 'pattern'], ['问来源', 'source'], ['回原文', 'readback']].map(([c, k]) => `<li class="${s.done[k] ? 'on' : ''}">${c}</li>`).join('')}</ul>
        <div class="through-actions"><button data-th="export">导出记录单（Markdown）</button><label class="pack-btn small">导入旧记录<input type="file" accept=".json" data-th-import hidden></label><button data-th="json">另存为 JSON</button><button data-th="clear">清空</button></div><p class="pack-err th-err" hidden></p>`;
    }
    render() {
      const m = this.mat(this.s.mat), s = this.s;
      if (!m) { rerender(this, `<div class="through"><div class="through-main">${W.matSelect('network', s.mat)}${s.mat === 'cbdb-wanggui' ? W.gate('CBDB 1845 号社会关系边表', 'CBDB 王珪记录') : ''}</div><aside class="through-rail disabled">${this.rail()}</aside></div>`); return; }
      let main = '';
      if (s.stage === 'scale' || s.stage === 'pattern') {
        const g1 = W.graph(m), g2 = W.graph(m, { keep: (e) => !W.MEMORIAL.includes(e.type) }), c = '1845';
        const P = (g) => (g.nodes.some((n) => n.id === c) ? egoPos(g, c, 360, 280) : W.layout(g, { w: 360, h: 280 }));
        main = `<div class="split2"><div><p class="sub">图一：全部 ${g1.records} 条</p>${W.drawGraph(g1, P(g1), { w: 360, h: 280, labels: 'none', arrows: false })}<label>在现存记录中……<textarea data-ki="s1a" rows="2">${esc(s.s1a)}</textarea></label></div>
          <div><p class="sub">图二：去掉纪念文字后 ${g2.records} 条</p>${W.drawGraph(g2, P(g2), { w: 360, h: 280, labels: 'all', arrows: true })}<label>在现存记录中……<textarea data-ki="s1b" rows="2">${esc(s.s1b)}</textarea></label></div></div>
          ${s.stage === 'pattern' ? `<label><b>我挑的格局</b><textarea data-ki="pattern" rows="2" placeholder="例如：去掉纪念文字以后，王珪推荐的人多于推荐他的人">${esc(s.pattern)}</textarea></label>
            <p class="sub">提前完成的小组：改用“推荐”与“弹劾”两类关系重做第二至四步。</p>` : ''}`;
      } else if (s.stage === 'source') {
        const p1 = W.Mat.text('practice1'), p2 = W.Mat.text('practice2');
        const cands = [...(p1 ? [['练习材料一', p1.title, p1.text, p1.ref]] : []), ...(p2 ? [['练习材料二', p2.title, p2.text, p2.ref]] : []),
          ...m.edges.filter((e) => e.ref && e.ref !== '[n/a]').map((e) => [`边表第 ${e.row} 行`, `${m.nodes.find((n) => n.id === e.t)?.label || e.t}｜${e.type}`, e.ref, 'CBDB 1845 号社会关系出处栏'])];
        main = `<p class="okbox">已选 ${s.picks.length} 条（至少三条）。</p><ol class="picked">${s.picks.map((p, i) => `<li><b>${esc(p.where)}</b>｜${esc(p.title)}<br><span class="src-line small">${esc(p.text.slice(0, 120))}</span><br><input data-note="${i}" value="${esc(p.note || '')}" placeholder="这条原文说明了什么" size="40"> <button class="small" data-unpick="${i}">移除</button></li>`).join('')}</ol>
          <div class="cands">${cands.map(([w, t, x, r], i) => `<div class="evid-card"><p><b>${esc(w)}</b>｜${esc(t)} <button class="small" data-pickc="${i}">选这条</button></p><p class="src-line small">${esc(x.slice(0, 200))}${x.length > 200 ? '……' : ''}</p><p class="sub">${esc(r)}</p></div>`).join('')}</div>`;
        this._cands = cands;
      } else {
        main = `<p>${seg('judge', [['史实', '来自史实'], ['来源构成', '来自来源的构成'], ['编码约定', '来自编码的约定']], s.judge)}</p>
          <label>能写进论文的一句话<textarea data-ki="sentence" rows="3">${esc(s.sentence)}</textarea></label><label>还缺什么材料<textarea data-ki="need" rows="2">${esc(s.need)}</textarea></label>
          <p class="sub">记录单与讲义附录“回读记录单（模板）”同栏；右侧可导出。</p>`;
      }
      rerender(this, `<div class="through"><div class="through-main">${W.matSelect('network', s.mat)}<div class="through-pane">${main}</div><p class="sub">材料：练习材料一至三；CBDB 1845 号边表（${esc(W.Mat.origin(m.id))}）。</p></div><aside class="through-rail">${this.rail()}</aside></div>`);
    }
    md() {
      const s = this.s; return `# 回读记录单（第八讲第六节）\n\n导出：${new Date().toLocaleString('zh-CN')}｜材料：${s.mat}\n\n| 栏 | 内容 |\n|---|---|\n| 图上看到的格局（图一） | ${s.s1a} |\n| 图上看到的格局（图二） | ${s.s1b} |\n| 挑的格局 | ${s.pattern} |\n${s.picks.map((p, i) => `| 原文${'一二三四五六'[i] || i + 1}（${p.where}） | ${p.text.replace(/\n/g, ' ').slice(0, 200)}；${p.note || ''}（${p.ref}） |`).join('\n')}\n| 判断 | ${s.judge} |\n| 能写进论文的一句话 | ${s.sentence} |\n| 还缺什么材料 | ${s.need} |\n`;
    }
    init() {
      this.addEventListener('click', (e) => {
        const t = e.target;
        if (t.dataset.pickc != null && this._cands) { const [where, title, text, ref] = this._cands[Number(t.dataset.pickc)]; if (!this.s.picks.some((p) => p.where === where && p.text === text)) this.s.picks = [...this.s.picks, { where, title, text, ref }]; this.save(); }
        if (t.dataset.unpick != null) { const p = [...this.s.picks]; p.splice(Number(t.dataset.unpick), 1); this.s.picks = p; this.save(); }
        if (t.dataset.th === 'export') download('回读记录单.md', this.md());
        if (t.dataset.th === 'json') download('回读记录单.json', JSON.stringify({ format: 'w8-readback/v1', ...this.s }, null, 1), 'application/json');
        if (t.dataset.th === 'clear' && confirm('清空本页记录？')) { this.s = this.defaults(); this.save(); }
      });
      this.addEventListener('input', (e) => { const i = e.target.dataset.note; if (i != null) { const p = [...this.s.picks]; p[Number(i)] = { ...p[Number(i)], note: e.target.value }; this.s.picks = p; store.set(this.key, this.s); } });
      this.addEventListener('change', async (e) => {
        if (!e.target.matches('[data-th-import]')) return; const f = e.target.files[0]; e.target.value = ''; const err = this.querySelector('.th-err');
        try { const j = JSON.parse(await f.text()); if (j.format !== 'w8-readback/v1' || !Array.isArray(j.picks)) throw new Error('不是回读记录单 JSON'); delete j.format; this.s = { ...this.defaults(), ...j }; this.save(); }
        catch (x) { if (err) { err.hidden = false; err.textContent = '导入失败，当前记录未改动：' + x.message; } }
      });
    }
  }
  register('readback-through', ReadbackThrough);

  /* ================= D24 结语 ================= */
  class HeroEnd8 extends HTMLElement {
    connectedCallback() {
      this.innerHTML = `<div class="hero-lab"><div><p class="hero-title">远看给出问题与线索，回读给出论据。</p>
        <p class="hero-lead">王珪的星形网络，大半是《華陽集》的目录，其中又有一部分是他的姻亲；从图上走回史料，读出那篇为岳母所作的墓志，格局才变成可以写进论文的判断。</p></div>
        <div class="hero-claim"><small>四个动作</small><div class="hero-path">${[['选尺度', 'D03'], ['看格局', 'D05'], ['问来源', 'D04'], ['回原文', 'D23']].map(([a, p]) => `<a href="#${p}"><b>${a}</b></a>`).join('')}</div>
          <p style="margin-top:12px">下一讲转向历史人物模拟与历史仿真：从模型出发，问一种机制能否产生与史料相符的格局。社会科学中历史建模的做法与批评，见 ${pageLink('D04', 'D04 进阶层')} 与《讲义附录：扩充部分》甲八。</p></div></div>`;
    }
  }
  register('hero-end8', HeroEnd8);
})();
