/* 第九周页面组件（三）：D25、D26｜候选，未经教师确认｜2026-11-11 */
(() => {
  'use strict';
  const { esc, store, register, download } = window.Deck;
  const rerender = window.W9.render;
  const { L, Mat, Through, Model, badge, Lab, latestRun } = window.W9;
  const CARDS = window.W9_CARDS;
  const card = (id) => CARDS.find((c) => c.id === id);
  const fmt = (x, d = 3) => (x == null || Number.isNaN(x) ? '—' : (Math.round(x * 10 ** d) / 10 ** d).toString());
  const B = { calc: '<span class="w9-badge calc">实际计算</span>', tc: '<span class="w9-badge teaching-construct">教学构造</span>', st: '<span class="w9-badge static">静态内容</span>', rp: '<span class="w9-badge replay">预存回放</span>', none: '<span class="w9-badge none">待课前运行</span>' };
  const SIMPLE = '<p class="sub">规则简化／数字为示例。</p>';
  /* 拖动滑块时保留同一个 input 节点，否则重绘会打断拖动 */
  const paint = (host, html) => {
    const a = document.activeElement, k = a && a.type === 'range' && host.contains(a) ? a.dataset.k : null;
    rerender(host, html);
    if (k) { const n = host.querySelector(`input[type=range][data-k="${k}"]`); if (n && n !== a) n.replaceWith(a); }
  };
  const flow = (host, cols, active = 0) => paint(host, window.Deck.flowShell(host.page(), cols, { active }));
  const poly = (pts, W, H, ymin, ymax, color, xmax) => { const n = xmax ?? pts.length - 1; return `<polyline fill="none" stroke="${color}" stroke-width="2" points="${pts.map((y, i) => `${((i / Math.max(1, n)) * W).toFixed(1)},${(H - ((y - ymin) / (ymax - ymin)) * H).toFixed(1)}`).join(' ')}"/>`; };
  /* ================= D25 人物 × 做法 ================= */
  const MTH = ['单人模拟（时点）', '时点检查题', '诱导对照', '双人对谈', '材料分层'];
  const GRID = [
    ['梁启超', [['演示①：1899 与 1903 年同问（立场变化）', 'D01'], ['甲一梁列', 'D05'], null, ['演示④：1906 年对章', 'D13'], ['《清代学术概论》是第三层', 'D09']]],
    ['章太炎', [['演示①末问；文体为试金石', 'D01'], ['甲一章列；重订本署年', 'D05'], null, ['演示④', 'D13'], ['署年 1900、成书 1903、出版 1904', 'D09']]],
    ['井上哲次郎', [['演示②：1912 与 1918 年', 'D05'], ['甲一井上列；以 1917 年为界', 'D05'], null, null, ['逐版修书，每版都是一层', 'D09']]],
    ['福沢諭吉', [null, ['甲一福沢列', 'D05'], ['演示③：《脱亜論》三种问法', 'D07'], null, ['无署名社说与石河幹明的选编', 'D09']]],
  ];
  class MatrixLab extends Lab {
    defaults() { return { open: null, mine: [] }; }
    render() {
      const td = (cell, r, c) => cell ? `<td><button class="small ${this.s.open === r + '|' + c ? 'on' : ''}" data-cell="${r}|${c}">${esc(cell[0])}</button></td>` : '<td class="sub">—</td>';
      const open = this.s.open && (() => { const [r, c] = this.s.open.split('|').map(Number); const [person, cells] = GRID[r]; return { person, m: MTH[c], cell: cells[c] }; })();
      paint(this, `<table class="items w9-checktable"><tr><th>人物</th>${MTH.map((m) => `<th>${m}</th>`).join('')}</tr>${GRID.map(([p, cells], r) => `<tr><th>${p}</th>${cells.map((c, j) => td(c, r, j)).join('')}</tr>`).join('')}
        ${this.s.mine.map((row, i) => `<tr><th><input data-k="mine-${i}-name" value="${esc(row.name)}" size="8" placeholder="我的人物"></th>${MTH.map((_, j) => `<td><input data-k="mine-${i}-${j}" value="${esc(row.cells[j] || '')}" size="12" placeholder="这一格的难点"></td>`).join('')}</tr>`).join('')}
        <tr class="sub"><th>王珪（第七、八周）</th><td colspan="5">只作第三层材料的反例：《宋史》本传成书于身后（见 D26 史料包说明）。</td></tr></table>
        <p><button data-x="add">新增自己的一行</button>　${B.st} 表据扩充部分乙〇；"—"表示这一组合本讲没有用，可以试。</p>
        ${open ? `<div class="w9-formula"><b>${esc(open.person)} × ${esc(open.m)}</b><p>${esc(open.cell[0])}</p><p>对应页：<a href="#${open.cell[1]}" data-goto="${open.cell[1]}">${open.cell[1]}</a>（格内引用的回答在该页显示，标预存回放或待课前运行）</p></div>` : ''}
        <details class="w9-check"><summary>换人物、换做法时什么会变</summary><ol><li>时点的清晰程度：井上两版以俄国革命为界，非此即彼；梁启超逐年漂移。</li><li>文本上的年份可不可靠：章的署年与实际删改不一；福沢的社说不署名。</li><li>模型对这个人熟不熟：梁、福沢容易被"平均化"，井上的中文语料少，模型容易"编"。</li><li>语言与文体：章的古奥文体、明治文体都要懂行的人判断。</li></ol></details>`);
    }
    onClick(e) {
      const c = e.target.dataset.cell; if (c) return this.set({ open: this.s.open === c ? null : c });
      if (e.target.dataset.x === 'add') this.set({ mine: [...this.s.mine, { name: '', cells: [] }] });
      const g = e.target.dataset.goto; if (g) { e.preventDefault(); location.hash = g; }
    }
    onInput(e) { const m = (e.target.dataset.k || '').match(/^mine-(\d+)-(name|\d)$/); if (m) { const row = this.s.mine[+m[1]]; if (m[2] === 'name') row.name = e.target.value; else row.cells[+m[2]] = e.target.value; store.set(this.key, this.s); } }
  }
  register('matrix-lab', MatrixLab);

  /* ================= D26 史料包与资源 ================= */
  const RES = [
    ['TimeChara', 'https://github.com/ahnjaewoo/timechara', 'TimeChara.svg', 'MIT', '时点角色扮演的 10,895 条测试与评测脚本；英文，小说人物', '借用四类题型；看自动评分怎样做（甲一）', '', '文本'],
    ['Character-LLM', 'https://github.com/choosewhatulike/trainable-agents', 'CharacterLLM.svg', 'Apache-2.0', '以人物档案生成场景、微调角色模型的代码', '看"场景"怎样由模型生成；需 GPU', '', '文本'],
    ['BaiJia', 'https://github.com/BAI-LAB/BaiJia', '', '未见', '19,281 位唐至清历史人物的轻量语料、评测问题与履历', '查自己的人物是否在内、记了什么', '人物资料来自 CBDB、维基百科与古诗文网，CBDB 的著录偏向会原样进入', '文本'],
    ['WarAgent', 'https://github.com/agiresearch/WarAgent', 'WarAgent.svg', 'Apache-2.0', '一战、二战、战国三个情景的国家设定与模拟代码', '读设定文件，逐句标注来源（讲义 4.5）', '', '仿真框架'],
    ['Generative Agents', 'https://github.com/joonspk-research/generative_agents', 'GenerativeAgents.svg', 'Apache-2.0', '斯坦福"小镇"的代码', '看"记忆流—反思—计划"的结构', '', '仿真框架'],
    ['DeepMind Diplomacy', 'https://github.com/google-deepmind/diplomacy', 'DMDiplomacy.svg', 'Apache-2.0', 'Anthony 等 2020 年无谈判版智能体的网络与参数、测试轨迹；需自备裁判程序', '看一个学习式行动者的输入输出格式（甲八）', '只含无谈判版智能体，Kramár 等的谈判部分不在其中', '仿真框架'],
    ['AI Diplomacy', 'https://github.com/EveryInc/AI_Diplomacy', '', '非商业许可', '大模型对局的代码、撒谎检测与对局分析脚本', '读撒谎检测的做法；对照甲八', '', '仿真框架'],
    ['Gemma Scope ／ Neuronpedia', 'https://www.neuronpedia.org/gemma-2-9b-it/steer', 'NeuronpediaSteer.svg', '见各项', 'Gemma 2 的稀疏自编码器与特征说明；在线引导与读出', '演示⑤；读特征页（丙一）', '只输入通用问题，不输入本课史料', '模型内部'],
    ['qwen35-evil-neuron', 'https://github.com/occcat/qwen35-evil-neuron', '', 'MIT', '"邪恶 Qwen"配方在 Qwen3.5-4B 上的复现与扫描', '读 README 的复现表（甲二）；不建议课堂运行', 'README 收有敌意与威胁性的输出原文；只读复现表', '模型内部'],
    ['Mesa ／ Mesa-LLM', 'https://github.com/projectmesa/mesa', 'Mesa.svg', 'Apache-2.0 ／ 见文档', 'Python 多主体建模框架及其大模型扩展', '谢林模型批量扫描（丙二）', 'Mesa-LLM 仍在快速变动', '仿真框架'],
    ['Concordia', 'https://github.com/google-deepmind/concordia', 'Concordia.svg', 'Apache-2.0', '带主持人的生成式多主体仿真库', '看主持人怎样判定行动后果（乙二）', '', '仿真框架'],
    ['History LLMs', 'https://github.com/DGoettlich/history-llms', '', '未见', '时代锁定模型 Ranke-4B 的项目说明', '趋势；权重截至 2026-11-10 未见发布', '', '模型内部'],
    ['NetLogo Web', 'https://www.netlogoweb.org/', 'NetLogoWeb.svg', '网站服务', '浏览器中运行的多主体模型，模型库有隔离模型', '谢林模型（D14）', '', '仿真框架'],
  ];
  class ResLab extends Lab {
    defaults() { return { src: null, res: null, kind: '' }; }
    render() {
      const es = Mat.entries(), se = this.s.src && es.find((x) => x.id === this.s.src), rr = this.s.res != null && RES[this.s.res];
      const kinds = [...new Set(RES.map((r) => r[7]))];
      paint(this, `<div class="w9-two"><section class="w9-col"><header><b>史料包</b>（与 D09 读同一份数据）</header>
          <table class="items"><tr><th>材料</th><th>层</th><th>成文</th><th>送模型</th></tr>${es.map((x) => `<tr class="${x.sendable === false ? 'sub' : ''}"><td><button class="small" data-src="${esc(x.id)}">${esc(x.person || '')}·${esc(x.title)}</button></td><td>${x.layer}</td><td>${esc(x.written_date || '—')}</td><td>${x.sendable === false ? '否' : '可'}</td></tr>`).join('')}</table>
          ${se ? `<div class="w9-formula"><b>${esc(se.title)}</b><p class="sub">${esc(se.citation || '')}${se.page ? '｜' + esc(se.page.value || '') : ''}</p>${se.sendable === false ? `<p class="nil">不可送模型：只显示页码。${esc(se.sendable_basis || '')}</p>` : se.text ? `<p>${esc(se.text.slice(0, 220))}${se.text.length > 220 ? '…' : ''}</p>` : '<p class="sub">公共材料包只含书目；原文片段在本机材料包中。</p>'}</div>` : ''}</section>
        <section class="w9-col"><header><b>可供练习的资源</b>（读取日期 2026-11-10）</header><p>${['', ...kinds].map((k) => `<button class="small ${this.s.kind === k ? 'on' : ''}" data-kind="${k}">${k || '全部'}</button>`).join(' ')}</p>
          <table class="items"><tr><th>名称</th><th>许可</th><th>适合做什么</th></tr>${RES.map((r, i) => (!this.s.kind || r[7] === this.s.kind) ? `<tr><td><button class="small" data-res="${i}">${esc(r[0])}</button></td><td>${esc(r[3])}</td><td>${esc(r[5])}</td></tr>` : '').join('')}</table>
          ${rr ? `<div class="w9-formula"><b>${esc(rr[0])}</b><p>${esc(rr[4])}</p><p><a href="${esc(rr[1])}" target="_blank" rel="noopener">${esc(rr[1])}</a>（外链，新窗口）</p>${rr[2] ? `<img class="w9-qr" src="assets/qr/${esc(rr[2])}" alt="${esc(rr[0])} 二维码">` : ''}${rr[6] ? `<p class="nil small">注意：${esc(rr[6])}</p>` : ''}<p class="sub">许可与最近更新日期以仓库页面为准。</p></div>` : ''}</section></div>
        <p>${B.st} 表据扩充部分丁一、丁二与讲义附录"工具与资源"。三类资源分别检验人物模拟（文本）、模型条件（模型内部）与仿真框架。</p>`);
    }
    onClick(e) { const t = e.target.dataset; if (t.src) this.set({ src: t.src }); if (t.res) this.set({ res: +t.res }); if (t.kind !== undefined) this.set({ kind: t.kind }); }
  }
  register('res-lab', ResLab);
})();
