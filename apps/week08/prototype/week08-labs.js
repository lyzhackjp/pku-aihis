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
  class ModelLab extends Lab {
    defaults() { return { tab: 'adj', ex: 'chain3', mat: 'cbdb-wanggui', dir: true, sent: {} }; }
    exMat(ex) {
      if (ex.mat) return this.mat(ex.mat);
      return { id: 'd08-' + ex.id, nodes: [...ex.nodes].map((n) => ({ id: n, label: n })), edges: (ex.edges || []).map(([s, t, type]) => ({ s, t, type })) };
    }
    render() {
      const t = this.s.tab; const ex = D08_EX.find((x) => x.id === this.s.ex) || D08_EX[0];
      let body = '';
      const exNav = `<div class="exnav">${D08_EX.map((x) => `<button data-set="ex:${x.id}" class="${x.id === ex.id ? 'on' : ''}">${esc(x.title)}</button>`).join('')}</div>`;
      if (t === 'adj' && ex.id === 'bip') {
        const P = [...ex.nodes], T = ex.texts, has = (p, d) => ex.inc.some(([a, b]) => a === p && b === d);
        const proj = P.map((a) => P.map((b) => (a === b ? '—' : T.filter((d) => has(a, d) && has(b, d)).length)));
        const pm = { id: 'd08-bipproj', nodes: P.map((n) => ({ id: n, label: n })), edges: [] };
        P.forEach((a, i) => P.forEach((b, j) => { if (j > i && proj[i][j]) pm.edges.push({ s: a, t: b, type: '同见' }); }));
        const g = W.graph(pm);
        body = `${exNav}<p class="note-box small">${esc(ex.note)}</p><div class="split2"><div><p class="sub">人×文献（关联矩阵，教学构造）</p><table class="dp"><tr><th></th>${T.map((d) => `<th>${d}</th>`).join('')}</tr>${P.map((p) => `<tr><th>${p}</th>${T.map((d) => `<td class="${has(p, d) ? 'one' : ''}">${has(p, d) ? 1 : 0}</td>`).join('')}</tr>`).join('')}</table>
          <p class="sub">投影成人×人（数字为同见于几篇）</p><table class="dp"><tr><th></th>${P.map((p) => `<th>${p}</th>`).join('')}</tr>${proj.map((r, i) => `<tr><th>${P[i]}</th>${r.map((v) => `<td class="${v && v !== '—' ? 'one' : ''}">${v}</td>`).join('')}</tr>`).join('')}</table></div>
          <div>${W.drawGraph(g, [[60, 110], [170, 110], [310, 45], [310, 175]], { w: 380, h: 220, labels: 'all', arrows: false, key: 'D08|bip' })}<p class="okbox">投影后 ${g.edges.length} 条边：甲乙因同见于文一相连；乙丙丁三人两两相连，只因为同见于文二。乙成了两群之间的“桥”，这也只是投影的结果。</p></div></div>`;
      } else if (t === 'adj') {
        const toy = this.exMat(ex);
        if (!toy) body = exNav + '<p class="sub">公开材料载入中……</p>';
        else {
          const dir = this.s.dir === true || this.s.dir === 'true'; const g = W.graph(toy, { directed: dir }), ids = toy.nodes.map((n) => n.id), A = ids.map(() => ids.map(() => 0));
          g.edges.forEach((e) => { const w = ex.weighted ? e.w : 1; A[ids.indexOf(e.s)][ids.indexOf(e.t)] = w; if (!dir) A[ids.indexOf(e.t)][ids.indexOf(e.s)] = w; });
          const sym = A.every((r, i) => r.every((v, j) => v === A[j][i]));
          const st = W.stats(g);
          body = `${exNav}<p class="note-box small">${esc(ex.note)}</p><div class="split2"><div><p class="sub">边表（${toy.edges.length} 行，教学构造）</p><table class="steps small"><tr><th>起点</th><th>终点</th><th>类型</th></tr>${toy.edges.map((e) => `<tr><td>${esc(e.s)}</td><td>${esc(e.t)}</td><td>${esc(e.type || '—')}</td></tr>`).join('')}</table>
            <p>${seg('dir', [['true', '有向'], ['false', '无向']], String(dir))}</p></div>
            <div><p class="sub">邻接矩阵（行为起点、列为终点${ex.weighted ? '；数字为记录条数，即权重' : ''}）</p><table class="dp"><tr><th></th>${ids.map((i) => `<th>${esc(i)}</th>`).join('')}</tr>${A.map((r, i) => `<tr><th>${esc(ids[i])}</th>${r.map((v) => `<td class="${v ? 'one' : ''}">${v}</td>`).join('')}</tr>`).join('')}</table>
            <p class="okbox">${sym ? '矩阵沿对角线对称：无向网络中，甲连乙即乙连甲。' : '矩阵不对称：有向网络中，“甲推荐丙”不等于“丙推荐甲”。'} 节点 ${st.n}、边 ${st.m}${ex.weighted ? `（记录 ${toy.edges.length} 行）` : ''}。</p></div></div>
            ${W.drawGraph(g, ex.pos, { w: 380, h: 210, labels: 'all', arrows: dir, key: 'D08|' + ex.id + dir })}`;
        }
      } else {
        const m = this.mat(this.s.mat);
        if (!m) body = this.s.mat === 'cbdb-wanggui' ? W.gate('CBDB 1845 号社会关系边表', 'CBDB 王珪记录') : '<p class="nil">材料缺</p>';
        else if (t === 'rows') {
          const nm = new Map(m.nodes.map((n) => [n.id, n.label]));
          const pick = m.id === 'cbdb-wanggui' ? ['1488', '1036', '2082', '449', '8127', '7197'].map((id) => m.edges.find((e) => e.t === id)).filter(Boolean) : m.edges.slice(0, 6);
          body = `<p class="sub">把每一行改写成“谁—做了什么—对谁”。讲义的问题：第三行“俞充”，CBDB 记的是王珪推荐俞充，还是俞充推荐王珪？</p>
            <table class="steps"><tr><th>起点</th><th>终点</th><th>关系类型</th><th>年份原值</th><th>出处</th><th>改写成句子</th></tr>${pick.map((e, i) => `<tr><td>${esc(nm.get(e.s))} ${esc(e.s)}</td><td>${esc(nm.get(e.t))} ${esc(e.t)}</td><td>${esc(e.type)}</td><td class="mono">${esc(e.time_raw)}</td><td class="small">${esc(e.ref)}</td><td><input data-sent="${i}" value="${esc(this.s.sent[i] || '')}" placeholder="王珪……"></td></tr>`).join('')}</table>
            <p class="sub">CBDB 关系类型中的 Y 指对方：“推薦”是王珪推荐对方，“被Y推薦”是王珪被对方推荐……但俞充一案见下一个标签。</p>`;
        } else if (t === 'dup') {
          const nm = new Map(m.nodes.map((n) => [n.id, n.label])), byPair = new Map();
          m.edges.forEach((e) => { const k = [e.s, e.t].sort().join('|'); if (!byPair.has(k)) byPair.set(k, []); byPair.get(k).push(e); });
          const dups = [...byPair.values()].filter((v) => v.length > 1);
          body = `<p class="okbox">同一对人之间有多条记录的：<b>${dups.length}</b> 对（共 ${dups.reduce((a, v) => a + v.length, 0)} 条）。页面只列出，不自动合并，由你决定哪些是同一件事。</p>
            <table class="steps"><tr><th>一对人</th><th>各条记录（类型｜年份原值｜出处）</th></tr>${dups.map((v) => `<tr><td>${esc(nm.get(v[0].s))} — ${esc(nm.get(v[0].t))}</td><td>${v.map((e) => `<p class="small">${esc(e.type)}｜<span class="mono">${esc(e.time_raw)}</span>｜${esc(e.ref)}</p>`).join('')}</td></tr>`).join('')}</table>
            <p class="sub">王珪例：俞充“推薦”与“被Y推薦”指同一件事（《宋史》“珪薦俞充帥慶”）；李受“為Y作臨別贈言”与“臨別得到Y所作贈言”指同一篇诗序；周必大三条“書跋”是三篇不同的跋；鄭戩一条的附注是“對方之妻子”，与“李氏(鄭戩妻)”一条指同一篇墓志（3.5）。</p>`;
        }
      }
      rerender(this, `${t === 'adj' ? '' : W.matSelect('network', this.s.mat)}${seg('tab', [['adj', '边表与邻接矩阵'], ['rows', '改写成句子'], ['dup', '查重查向']], t)}<div class="tabpane">${body}</div>
        <p class="sub">自我中心网络：王珪的记录只告诉我们王珪与 84 人之间的关系，不告诉这 84 人彼此之间有没有关系，画出来必然是星形（${pageLink('D01')}）。</p>`);
    }
    init() { this.addEventListener('input', (e) => { const i = e.target.dataset.sent; if (i != null) { this.s.sent = { ...this.s.sent, [i]: e.target.value }; store.set(this.key, this.s); } }); }
  }
  register('model-lab', ModelLab);

  /* ================= D09 交给 Gephi ================= */
  class GephiLab extends Lab {
    defaults() { return { mat: 'padgett', seed: '7', rep: '1', grav: '0.05', iter: '300' }; }
    render() {
      const m = this.mat(this.s.mat);
      if (!m) { rerender(this, `${W.matSelect('network', this.s.mat)}${this.s.mat === 'cbdb-wanggui' ? W.gate('CBDB 边表', 'CBDB 王珪记录') : '<p class="nil">材料缺</p>'}`); return; }
      const g = W.graph(m), st = W.stats(g);
      const P = W.layout(g, { seed: Number(this.s.seed), repulse: Number(this.s.rep), gravity: Number(this.s.grav), iter: Number(this.s.iter), w: 560, h: 420 });
      const nm = new Map(m.nodes.map((n) => [String(n.id), n.label]));
      const head = (m.edges[0] ? Object.keys(m.edges[0]) : []);
      const conv = `<table class="steps"><tr><th>本材料字段</th><th>Gephi 表头</th></tr><tr><td>s（起点编号）</td><td>Source</td></tr><tr><td>t（终点编号）</td><td>Target</td></tr><tr><td>${g.directed ? '有向' : '无向'}</td><td>Type＝${g.directed ? 'Directed' : 'Undirected'}</td></tr><tr><td>type（关系类型）</td><td>Label</td></tr><tr><td>同一对人的记录条数</td><td>Weight</td></tr><tr><td>节点编号／名称</td><td>节点表 Id／Label</td></tr></table>
        <p class="sub">本材料原有字段：${head.map(esc).join('、')}。</p>`;
      const exp = `<p><button class="small" data-exp="edges">下载边表 CSV（Gephi 表头）</button> <button class="small" data-exp="nodes">下载节点表 CSV</button> <button class="small" data-exp="svg">下载当前图 SVG</button></p>
        <p class="sub">Gephi 桌面版：文件 › 导入电子表格，先导节点表、再导边表，选“添加到现有工作区”；Gephi Lite：Import › Spreadsheet（扩充部分丙一）。</p><details ${this.s.shot ? 'open' : ''}><summary>Gephi 实际操作截图（王珪 97 条）</summary>${W.shotGallery('gephi', this.s.shot)}</details>`;
      const ctl = `<label>随机种子 <input type="number" data-k="seed" value="${esc(this.s.seed)}" style="width:5em"></label>
        <label>斥力 <input type="range" min="0.3" max="3" step="0.1" data-k="rep" value="${esc(this.s.rep)}"> ${esc(this.s.rep)}</label>
        <label>向心力 <input type="range" min="0" max="0.5" step="0.01" data-k="grav" value="${esc(this.s.grav)}"> ${esc(this.s.grav)}</label>
        <label>迭代次数 <input type="range" min="10" max="600" step="10" data-k="iter" value="${esc(this.s.iter)}"> ${esc(this.s.iter)}</label>
        <p class="okbox">无论怎样调，节点 ${st.n}、边 ${st.m}、各人的度都不变：布局只是为了好读，位置远近不是数据。</p>`;
      rerender(this, `${W.matSelect('network', this.s.mat)}${flowShell(pageById('D09'), [{ title: '选边表', body: W.card(m, { compact: true }) }, { title: '转表头', body: conv + exp }, { title: '调布局', body: `<div class="gsvg">${W.drawGraph(g, P, { key: 'D09|' + m.id + '|' + this.s.seed + this.s.rep + this.s.grav + this.s.iter, w: 560, h: 420 })}</div>` }, { title: '导出', body: ctl }])}`);
      this._csv = () => ({ edges: 'Source,Target,Type,Label,Weight\n' + g.edges.map((e) => [e.s, e.t, g.directed ? 'Directed' : 'Undirected', [...new Set(e.recs.map((r) => r.type || ''))].join('；'), e.w].map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n'),
        nodes: 'Id,Label\n' + g.nodes.map((n) => [n.id, nm.get(n.id) ?? n.label].map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n') });
    }
    init() { this.addEventListener('click', (e) => { const x = e.target.dataset.exp; if (!x) return; if (x === 'svg') download(`${this.s.mat}.svg`, this.querySelector('svg.netsvg').outerHTML, 'image/svg+xml'); else download(`${this.s.mat}_${x}.csv`, '﻿' + this._csv()[x], 'text/csv'); }); }
  }
  register('gephi-lab', GephiLab);

  window.W8L = { Lab, seg, f2, pct, posFor, egoPos };
})();
