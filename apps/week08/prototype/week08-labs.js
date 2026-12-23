/* 第八周页面组件（一）：D08、D09。依赖 deck-core.js（window.Deck）与 week08-core.js（window.W8）。
 * 每页的数据都从“材料”读入：预置材料只是材料下拉框中的选项，使用者导入的表格走同一条路。 */
(() => {
  'use strict';
  const { esc, store, pageById, pageLink, download, flowShell, rerender, register } = window.Deck;
  const W = window.W8;
  const seg = (k, opts, cur) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-set="${k}:${esc(v)}" class="${String(cur) === String(v) ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
  const f2 = (x, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '—');
  const pct = (a, b) => (b ? Math.round((a / b) * 100) + '%' : '—');

  /* 页面组件基类：状态按页命名存浏览器（w8/Dxx），材料变动时重绘。 */
  class Lab extends HTMLElement {
    connectedCallback() {
      this.setAttribute('data-needs-pack', '');
      this.packChanged = () => this.render();
      this.s = Object.assign({}, this.defaults?.() || {}, store.get(this.key, {}));
      this.addEventListener('click', (e) => { const b = e.target.closest('[data-set]'); if (!b) return; const i = b.dataset.set.indexOf(':'); this.set(b.dataset.set.slice(0, i), b.dataset.set.slice(i + 1)); });
      this.addEventListener('change', (e) => { const k = e.target.dataset.k; if (k) { this.s[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; this.save(); } });
      this.addEventListener('input', (e) => { const k = e.target.dataset.ki; if (k) { this.s[k] = e.target.value; store.set(this.key, this.s); this.onInput?.(k); } });
      this.init?.(); this.render();
    }
    get key() { return 'w8/' + this.closest('deck-slide')?.getAttribute('slide-id'); }
    set(k, v) { this.s[k] = v; this.save(); }
    save() { store.set(this.key, this.s); this.render(); }
    mat(id) { return W.Mat.get(id) || (W.FALLBACK[id] ? W.Mat.get(W.FALLBACK[id]) : null); }
  }
  const layoutCache = new Map();
  function posFor(g, key, opts = {}) { const k = key + '|' + g.nodes.length + '|' + g.edges.length + '|' + JSON.stringify(opts); if (!layoutCache.has(k)) layoutCache.set(k, W.layout(g, opts)); return layoutCache.get(k); }
  /* 王珪居中、其余按类型分组围成一圈的星形布局（自我中心网络）。 */
  function egoPos(g, center, w, h, groupOf) {
    const others = g.nodes.map((n, i) => [n, i]).filter(([n]) => n.id !== center);
    others.sort((a, b) => String(groupOf?.(a[0].id) || '').localeCompare(String(groupOf?.(b[0].id) || '')) || a[0].id.localeCompare(b[0].id));
    const P = g.nodes.map(() => [w / 2, h / 2]); const R = Math.min(w, h) / 2 - 28;
    others.forEach(([, i], k) => { const a = (2 * Math.PI * k) / others.length - Math.PI / 2; P[i] = [w / 2 + R * Math.cos(a), h / 2 + R * Math.sin(a)]; });
    return P;
  }

  /* D06 见 week08-d06.js。 */

  /* ================= D08 网络建模：边表、矩阵、方向、查重 ================= */
  /* D08 由简到繁的教学构造例子（人名均为虚构的甲乙丙……；“讲义”两例即讲义 @fig-adj、@fig-toy） */
  const D08_EX = [
    { id: 'chain3', title: '一：三人一线', note: '最简单的网：三个人、两条边。边表两行，矩阵 3×3。乙在两人之间，是唯一的“中间人”。', nodes: '甲乙丙', edges: [['甲', '乙', '书信'], ['乙', '丙', '书信']], pos: [[60, 100], [190, 100], [320, 100]] },
    { id: 'adj4', title: '二：四人网络（讲义 @fig-adj）', mat: 'adj4', note: '加入第一种有方向的关系“推荐”：切换有向／无向，看矩阵是否对称。', pos: [[60, 40], [60, 160], [200, 100], [330, 100]] },
    { id: 'star5', title: '三：一人为中心（自我中心网络）', note: '只从甲的文集录关系：边表里每一行都有甲，乙丙丁戊彼此有没有关系，材料里根本没有。画出来必然是星形——王珪的 97 条就是这一类（D01）。', nodes: '甲乙丙丁戊', edges: [['甲', '乙', '墓志'], ['甲', '丙', '祭文'], ['甲', '丁', '书信'], ['甲', '戊', '推荐']], pos: [[190, 100], [80, 40], [300, 40], [80, 165], [300, 165]] },
    { id: 'multi', title: '四：同一对人有几条记录', note: '甲为乙写了墓志，又写了祭文，还有书信往来：边表三行，网络里是一条边、权重 3。合并之前要问：这三行是三件事，还是同一件事记了三次（下一个标签“查重查向”）？', nodes: '甲乙丙', edges: [['甲', '乙', '墓志'], ['甲', '乙', '祭文'], ['乙', '甲', '书信'], ['乙', '丙', '同僚']], pos: [[60, 100], [190, 100], [320, 100]], weighted: true },
    { id: 'toy7', title: '五：七人小网（讲义 @fig-toy）', mat: 'toy7', note: '两个小团体由丙—丁—戊一线相连：度最高的不一定是“桥”（D10 介数）。', pos: [[40, 50], [40, 160], [120, 105], [200, 105], [280, 105], [350, 50], [350, 160]] },
    { id: 'bip', title: '六：人与文献（二部网络）', note: '边连的是“人”和“文献”：甲乙同见于文一，乙丙丁同见于文二。把它投影成人与人的网，“同见于一篇”就变成一条边——这就是共现网络（D14）：边的意思从“明载的关系”变成了“在同一篇里出现”。', nodes: '甲乙丙丁', texts: ['文一', '文二'], inc: [['甲', '文一'], ['乙', '文一'], ['乙', '文二'], ['丙', '文二'], ['丁', '文二']], pos: [[60, 50], [60, 120], [60, 190], [60, 260]] },
  ];
  window.W8L = { D08_EX, Lab, seg, f2, pct, posFor, egoPos };
})();
