/* 第十二周页面组件（一）：D00、D01、D03、D07、D10、D11｜候选，未经教师确认｜2026-12-02（第一批） */
(() => {
  'use strict';
  const { register } = window.Deck;
  const { L, D, esc, tier, Lab, term, pending, srcBox, Through, cpCast } = window.W12;
  const S = D.static;

  /* ================= D00 五个阶段的地图 ================= */
  class Map0 extends Lab {
    get noShell() { return true; }
    defaults() { return { stage: 0 }; }
    render() {
      const lc = S.lifecycle; const st = this.s.stage; const mine = Through.get().mine;
      this.out(`<div class="w12-hero"><h2>第十二讲　从研究痛点到工具</h2>
        <p class="w12-lede">本讲把做一个工具的过程分成五个阶段，用三个规模不同的例子对照。点一个阶段，三列同时展开；第四列写你自己导入时想做的那件事。</p>
        <div class="w12-stages">${lc.stages.map((s, i) => `<button class="${i === st ? 'on' : ''}" data-stage="${i}">${String(i + 1).padStart(2, '0')} ${esc(s)}</button>`).join('')}</div>
        <table class="items w12-life"><tr><th></th>${lc.cols.map((c) => `<th>${esc(c.name)} ${tier(c.nature)}</th>`).join('')}<th>我的小工具 ${tier('实际计算', '存在本浏览器，可在 D29 导出')}</th></tr>
        ${lc.stages.map((s, i) => `<tr class="${i === st ? 'on' : 'dim'}"><th>${esc(s)}</th>${lc.cols.map((c) => `<td>${esc(c.cells[i])}</td>`).join('')}<td><textarea rows="2" data-mine="${i}" placeholder="${i === st ? '这一阶段你要做什么？' : ''}">${esc(mine['stage' + i] || '')}</textarea></td></tr>`).join('')}</table>
        <p class="sub">出处：${esc(lc.source)}。第四列与 D29 贯穿页共用一份记录。</p>
        <div class="w12-legend"><b>运行性质</b> ${tier('实际计算', '页面里现场算出')} ${tier('实际运行', '课上在教师电脑上现场运行')} ${tier('预存回放', '课前真实运行的记录，注明日期与版本')} ${tier('教学构造', '为讲解而构造')} ${tier('静态', '照原文或原文件展示')}
        <span class="sub">　顶栏"词语层"打开时，${term('环境')}、${term('依赖')}、${term('仓库', '仓库', 'git')}一类背景词可悬停查看释义；每页底部有"本页用词"。</span></div></div>`);
    }
    onClick(e) { const b = e.target.closest('[data-stage]'); if (b) this.set({ stage: +b.dataset.stage }); }
    onInput(e) { const t = e.target; if (t.dataset.mine !== undefined) { const r = Through.get(); r.mine['stage' + t.dataset.mine] = t.value; Through.save(r); } }
  }
  register('w12-map', Map0);

  /* ================= D01 分片图像是什么 ================= */
  class Tile extends Lab {
    defaults() { return { src: 'jp-kyoto-RB00000128', scale: 1, W: 5, H: 3, t: 2, manual: true, pick: null }; }
    render() {
      const s = this.s;
      let g; let label;
      if (s.manual) { const ts = L.tiles(s.W, s.H, s.t); g = { cols: Math.ceil(s.W / s.t), rows: Math.ceil(s.H / s.t), count: ts.length, W: s.W, H: s.H, region: s.t, ts }; label = '手算小例'; }
      else { const info = D.iiifInfo[s.src]; const f = L.fromInfo(info, s.scale); g = { ...f, region: f.tileW * s.scale, ts: null }; label = D.iiif.find((c) => c.id === s.src).object; }
      const maxCells = 400; const cols = Math.min(g.cols, 40); const rows = Math.min(g.rows, 40);
      const cw = 360 / Math.max(cols, rows);
      const cells = [];
      if (g.cols * g.rows <= maxCells) for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) {
        const w = Math.min(g.region, g.W - c * g.region) / g.region; const h = Math.min(g.region, g.H - r * g.region) / g.region;
        const edge = w < 1 || h < 1; const on = s.pick && s.pick[0] === c && s.pick[1] === r;
        cells.push(`<rect x="${c * cw + 1}" y="${r * cw + 1}" width="${w * cw - 2}" height="${h * cw - 2}" class="${edge ? 'edge' : ''} ${on ? 'on' : ''}" data-cell="${c},${r}"><title>第 ${c + 1} 列第 ${r + 1} 行</title></rect>`);
      }
      const picked = s.pick ? (s.manual ? (() => { const [c, r] = s.pick; const t = g.ts.find(([x, y]) => x === c * s.t && y === r * s.t); return t ? `左上角 (${t[0]}, ${t[1]})，宽 ${t[2]}，高 ${t[3]}` : ''; })() : L.fromInfo(D.iiifInfo[s.src], s.scale).tileUrl(...s.pick)) : '';
      const cand = D.iiif.find((c) => c.id === s.src);
      const preview = !s.manual && cand.preview ? `<figure class="w12-prev"><img src="${esc(cand.preview)}" alt="${esc(cand.object)}（缩小预览）" onerror="this.closest('figure').innerHTML='<p class=sub>缩小预览未载入（离线或未随课件提供）；右边的网格仍按 info.json 计算。</p>'"><figcaption class="sub">『${esc(cand.object)}』（${esc(cand.credit || cand.institution)}）；${esc(cand.license)}。缩小预览，原图见 <a href="${esc(cand.record_url || cand.info_json)}" target="_blank" rel="noopener">藏品页</a>。${cand.dezoomify_rs && cand.dezoomify_rs !== '成功' ? ' dezoomify-rs 2.20.0 下载此图' + esc(cand.dezoomify_rs) + '。' : ''}</figcaption></figure>` : '';
      this.out(`<div class="w12-two"><section>
        <h4>输入 ${tier(s.manual ? '实际计算' : '静态', s.manual ? '' : 'info.json 为 2026-12-02 读取的技术元数据')}</h4>
        <p><label><input type="radio" name="tm" value="m" ${s.manual ? 'checked' : ''}> 手算小例</label>　<label><input type="radio" name="tm" value="i" ${s.manual ? '' : 'checked'}> 真实图像的 ${term('JSON', 'info.json')}</label></p>
        ${s.manual ? `<p>宽 W <input type="number" min="1" max="60" value="${s.W}" data-k="W" size="4">　高 H <input type="number" min="1" max="60" value="${s.H}" data-k="H" size="4">　小块边长 t <input type="number" min="1" max="60" value="${s.t}" data-k="t" size="4"></p>
          <p class="w12-formula">N ＝ ⌈W/t⌉ · ⌈H/t⌉ ＝ ⌈${s.W}/${s.t}⌉ · ⌈${s.H}/${s.t}⌉ ＝ ${Math.ceil(s.W / s.t)} × ${Math.ceil(s.H / s.t)} ＝ <b>${L.countFormula(s.W, s.H, s.t)}</b> 块；面积之和 ＝ ${g.ts.reduce((a, [, , w, h]) => a + w * h, 0)} ＝ ${s.W} × ${s.H}</p>`
        : `<p><select data-k="src">${D.iiif.map((c) => `<option value="${esc(c.id)}" ${c.id === s.src ? 'selected' : ''}>${esc(c.field)}：${esc(c.object)}</option>`).join('')}</select>
           缩放 <select data-k="scale">${(D.iiifInfo[s.src].tiles[0].scaleFactors || [1]).map((f) => `<option value="${f}" ${f === s.scale ? 'selected' : ''}>${f === 1 ? '原大' : '缩小 ' + f + ' 倍'}</option>`).join('')}</select></p>
           <p class="w12-formula">原图 ${g.W} × ${g.H}，小块 ${g.tileW}（缩小 ${s.scale} 倍时每块覆盖 ${g.region} 像素）→ ${g.cols} × ${g.rows} ＝ <b>${g.count}</b> 块；最右一列宽 ${g.edgeW}，最下一行高 ${g.edgeH}</p>
           <p class="sub">${esc(cand.institution)}｜${esc(cand.license)}｜${esc(cand.info_json)}（${esc(cand.viewed)} 读取）</p>`}
        ${preview}</section>
        <section><h4>${esc(label)}：网格 ${tier('实际计算')}</h4>
        ${cells.length ? `<svg class="w12-grid" viewBox="0 0 ${cols * cw + 2} ${rows * cw + 2}" role="img" aria-label="分片网格">${cells.join('')}</svg>` : `<p class="sub">这一级有 ${g.count} 块，太多画不下；换一个缩放级别看网格。</p>`}
        <p>${picked ? `点中的小块：<code class="w12-url">${esc(picked)}</code>${s.manual ? '' : `<br><span class="sub">这就是一次${term('服务器')}请求要的"一块"；联网时可在浏览器里单独打开这个网址（${term('接口', 'IIIF 接口', '交接方式')}规定了网址怎样拼）。</span>`}` : '<span class="sub">点网格里的一块，看它的位置或网址。橙色是边缘不满一块的小块。</span>'}</p>
        </section></div>`);
    }
    onChange(e) {
      const t = e.target;
      if (t.name === 'tm') this.set({ manual: t.value === 'm', pick: null });
      if (t.dataset.k === 'src') this.set({ src: t.value, scale: 1, pick: null });
      if (t.dataset.k === 'scale') this.set({ scale: +t.value, pick: null });
    }
    onInput(e) { const k = e.target.dataset.k; if (['W', 'H', 't'].includes(k)) { const v = Math.max(1, Math.min(60, +e.target.value || 1)); this.set({ [k]: v, pick: null }); } }
    onClick(e) { const c = e.target.closest('[data-cell]'); if (c) this.set({ pick: c.dataset.cell.split(',').map(Number) }); }
  }
  register('w12-tile', Tile);

  /* ================= D03 依赖、层次与复杂度 ================= */
  class Deps extends Lab {
    get tabKeys() { return [['tree', '依赖树'], ['levels', '三个层次'], ['services', '关掉一个服务'], ['incidents', '四次事故'], ['regex', '进阶：正则耗时']].map((x) => x[0]); }
    get activeStep() { return Math.max(0, this.tabKeys.indexOf(this.s.tab)); }
    onStep(i) { this.set({ tab: this.tabKeys[i] }); }
    defaults() { return { tab: 'tree', open: ['dezoomify-rs'], all: false, off: [], stage: null, n: 16 }; }
    tree() { if (!this._t) { const dz = D.dezoomify; this._t = L.buildTree(L.parseCargoLock(dz.cargoLock), 'dezoomify-rs', L.parseCargoToml(dz.cargoToml)); } return this._t; }
    render() {
      const s = this.s;
      const tabs = [['tree', '依赖树'], ['levels', '三个层次'], ['services', '关掉一个服务'], ['incidents', '四次事故'], ['regex', '进阶：正则耗时']];
      let body = '';
      if (s.tab === 'tree') {
        const t = this.tree();
        // 同一个包在锁文件里只展开一次；树上任何位置点开它，都显示第一次展开时的那些子节点
        if (!this._kids) { this._kids = new Map(); const first = new Map(); for (const n of t.nodes) { const k = n.name + '@' + n.version; if (!n.seen && !first.has(k)) first.set(k, n); } for (const [k, n] of first) this._kids.set(k, t.nodes.filter((c) => c.parent === n.name && c.depth === n.depth + 1)); }
        const kids = (n) => this._kids.get(n.name + '@' + n.version) || [];
        const row = (n, path) => { const ch = kids(n); const key = path + '/' + n.name; const open = (s.all && path.split('/').length < 4) || s.open.includes(key);
          return `<li><span class="${n.kind === 'dev' ? 'dev' : ''}">${ch.length ? `<button class="tiny" data-node="${esc(key)}">${open ? '−' : '+'}</button>` : '<span class="tiny-sp"></span>'}${esc(n.name)} <span class="sub">${esc(n.version || '')}${n.kind === 'dev' ? '（开发依赖）' : ''}${ch.length ? `，下有 ${ch.length}` : ''}</span></span>${open && ch.length ? `<ul>${ch.map((c) => row(c, key)).join('')}</ul>` : ''}</li>`; };
        const root = t.nodes[0];
        body = `<p>dezoomify-rs 的 ${term('依赖', '直接依赖', '库')} <b>${t.counts.direct}</b> 个，另有开发时才用的 ${t.counts.dev} 个；${term('锁文件', 'Cargo.lock')} 里一共记了 <b>${t.counts.lock_packages}</b> 个${term('库', '包')}（含它自己）。点 + 展开，看一个依赖自己又依赖了什么。${tier('实际计算', '页面读 Cargo.lock 建树，未运行 cargo')}</p>
          <p><label><input type="checkbox" data-all ${s.all ? 'checked' : ''}> 展开三层</label> <span class="sub">｜对照：R-02 的 cargo tree 输出</span></p>
          <ul class="w12-tree"><li>${esc(root.name)} ${esc(root.version)}<ul>${kids(root).map((c) => row(c, '')).join('')}</ul></li></ul>
          ${srcBox('R-02：cargo tree --depth 1 的原样输出（预存回放）', D.recordings['R-02']?.files?.['cargo-tree-depth1.txt'] || '待课前录制')}
          <p class="sub">数据：lovasoa/dezoomify-rs 提交 562e87e 的 Cargo.toml、Cargo.lock（GPL-3.0）。</p>`;
      } else if (s.tab === 'levels') {
        body = `<div class="w12-three"><section><h4>一过性程序</h4><p>第十一周的 <code>quote_check.py</code>：一个 39 行的${term('脚本')}，只用标准库，自己用、用完就放。</p></section>
          <section><h4>产品</h4><p>dezoomify-rs：约 2.3 万行 Rust，${term('库')}与命令行外壳分开，${term('测试', '三百多个测试')}，三平台${term('发布')}。</p><pre class="srcbox">dezoomify-rs/\n├── AGENTS.md\n├── Cargo.toml   Cargo.lock\n├── dezoomify-core/   （核心库）\n├── src/              （命令行外壳）\n├── tests/   benches/   testdata/\n└── .github/workflows/  CI.yml  live-compat.yml  optimized-builds.yml</pre></section>
          <section><h4>系统</h4><p>eScriptorium：网页平台，${D.services.services.length} 个${term('服务')}一起${term('部署')}（Docker ${term('容器')}）。见"关掉一个服务"。</p></section></div>${tier('静态')}`;
      } else if (s.tab === 'services') {
        const sv = D.services.services; const off = new Set(s.off);
        const down = new Set(off); let grew = true;
        while (grew) { grew = false; for (const x of sv) if (!down.has(x.name) && x.depends_on.some((d) => down.has(d.service))) { down.add(x.name); grew = true; } }
        body = `<p>点一个${term('服务')}把它"关掉"，看哪些服务跟着失效、哪些功能不能用。${tier('实际计算')} ${tier('静态', '服务清单据配置文件')}</p>
          <div class="w12-svc">${sv.map((x) => `<button class="${off.has(x.name) ? 'off' : down.has(x.name) ? 'down' : ''}" data-svc="${esc(x.name)}"><b>${esc(x.name)}</b><span class="sub">${esc(x.category || '')}</span></button>`).join('')}</div>
          <p>${off.size ? `关掉 <b>${[...off].map(esc).join('、')}</b> 以后失效：${[...down].filter((n) => !off.has(n)).map((n) => `<b>${esc(n)}</b>（${esc(sv.find((x) => x.name === n).provides.join('、'))}）`).join('；') || '没有别的服务受影响'}` : '<span class="sub">还没有关掉任何服务。</span>'}</p>
          <details><summary>每条依赖据什么</summary><table class="items">${sv.flatMap((x) => x.depends_on.map((d) => `<tr><td>${esc(x.name)} → ${esc(d.service)}</td><td>${esc(d.basis)}</td><td>${esc(d.basis_status)}</td></tr>`)).join('')}</table></details>
          <p class="sub">${esc(D.services._note)}</p>`;
      } else if (s.tab === 'incidents') {
        const inc = S.incidents;
        body = `<p>点一个环节，四次事故在这一环节上的情形并排高亮。最后一行是缺的那道防线。${tier('静态')}</p>
          <table class="items w12-inc"><tr><th>环节</th>${inc.cols.map((c) => `<th>${esc(c.name)}（${esc(c.id)}）</th>`).join('')}</tr>
          ${inc.stages.map((st, i) => `<tr class="${s.stage === i ? 'on' : ''}"><th><button class="small" data-inc="${i}">${esc(st)}</button></th>${inc.cols.map((c) => `<td>${esc(c.cells[i]).replace('推送全球', `${term('推送', '推送', '下发')}全球`)}</td>`).join('')}</tr>`).join('')}</table>
          <p class="sub">出处：${esc(inc.source)}。各事故的原报告见案例 C-03—C-06。</p>`;
      } else {
        body = `<p>Cloudflare 2019 年那条规则的毛病在于"灾难性回溯"：某些${term('正则表达式')}遇到特定输入，要试的走法随长度成倍增加。下面用一个简化的正则 <code>(a+)+$</code> 去匹配 n 个 a 后面跟一个 b 的字符串（不是原规则）。${tier('实际计算')} ${tier('教学构造', '简化的正则')}</p>
          <p>长度 n <input type="range" min="10" max="25" value="${s.n}" data-n> <b>${s.n}</b>　<button class="small" data-run>计时</button></p><div data-out>${this._rx || '<span class="sub">点"计时"。n 每加 1，耗时大约翻一倍；25 以上会让浏览器卡住，这里不让拖过 25。</span>'}</div>`;
      }
      this.out(`${body}`);
    }
    onClick(e) {
      const t = e.target;
      if (t.dataset.tab) this.set({ tab: t.dataset.tab });
      if (t.dataset.node) { const o = new Set(this.s.open); o.has(t.dataset.node) ? o.delete(t.dataset.node) : o.add(t.dataset.node); this.set({ open: [...o] }); }
      const sv = t.closest('[data-svc]'); if (sv) { const o = new Set(this.s.off); o.has(sv.dataset.svc) ? o.delete(sv.dataset.svc) : o.add(sv.dataset.svc); this.set({ off: [...o] }); }
      if (t.dataset.inc !== undefined) this.set({ stage: +t.dataset.inc === this.s.stage ? null : +t.dataset.inc });
      if (t.dataset.run !== undefined) {
        const rows = []; const re = /(a+)+$/;
        for (let n = 10; n <= this.s.n; n++) { const str = 'a'.repeat(n) + 'b'; const t0 = performance.now(); re.test(str); rows.push([n, performance.now() - t0]); }
        const max = Math.max(...rows.map((r) => r[1]), 1);
        this._rx = `<table class="items">${rows.map(([n, ms]) => `<tr><td>n=${n}</td><td><span class="w12-rbar" style="width:${Math.max(1, 300 * ms / max)}px"></span> ${ms.toFixed(1)} 毫秒</td></tr>`).join('')}</table><p class="sub">本机浏览器实测，${new Date().toLocaleString('zh-CN')}；不同电脑数字不同，增长的形状相同。</p>`;
        this.render();
      }
    }
    onChange(e) { if (e.target.dataset.all !== undefined) this.set({ all: e.target.checked }); }
    onInput(e) { if (e.target.dataset.n !== undefined) { this._rx = null; this.set({ n: +e.target.value }); } }
  }
  register('w12-deps', Deps);

  /* ================= D07 git ================= */
  class Git extends Lab {
    get tabKeys() { return [['live', '现场：从空文件夹到第一次提交'], ['diff', '读一段 diff'], ['ci', 'PR 与持续集成']].map((x) => x[0]); }
    get activeStep() { return Math.max(0, this.tabKeys.indexOf(this.s.tab)); }
    onStep(i) { this.set({ tab: this.tabKeys[i] }); }
    defaults() { return { tab: 'live' }; }
    render() {
      const s = this.s; const tabs = [['live', '现场：从空文件夹到第一次提交'], ['diff', '读一段 diff'], ['ci', 'PR 与持续集成']];
      let body = '';
      if (s.tab === 'live') {
        const cmds = [['pwd', '我现在在哪个文件夹（' + term('路径') + '）'], ['ls -a', '列出全部文件，包括' + term('隐藏文件')], ['git init -b main', '把这个文件夹变成 git ' + term('仓库', '仓库', 'git') + '：出现隐藏的 .git'], ['git status', '看哪些文件改了、还没提交'], ['printf "# 我的小工具\\n" > README.md', '新建一个文件'], ['git add README.md', '把它放进下一次提交'], ['git commit -m "第一次提交"', term('提交') + '：留下一个版本'], ['git log --oneline', '第一列就是提交号']];
        body = `<div class="w12-two"><section><h4>教师现场输入 ${tier('实际运行', '课上在教师电脑的空文件夹里做')}</h4><ol class="w12-cmds">${cmds.map(([c, w]) => `<li><code>${esc(c)}</code><br><span class="sub">${w}</span></li>`).join('')}</ol>
          <p class="sub">${term('终端')}里一行一个${term('命令行', '命令')}。现场失败（没有 git、权限问题），切到右边的回放。空文件夹提前建好，路径里不要有用户名。</p></section>
          <section><h4>兜底回放</h4><w12-cast rec="R-11" track='[{"line_match":"Initialized empty Git","kind":"term","atom":"git"},{"line_match":"\\\\.git","kind":"term","atom":"仓库","sense_id":"git"},{"line_match":"root-commit","kind":"term","atom":"提交"}]'></w12-cast></section></div>`;
      } else if (s.tab === 'diff') {
        const m = D.recordings['R-05']; const diff = m?.files?.['4006acc.diff'];
        const files = diff ? L.parseUnifiedDiff('diff --git ' + diff.split('diff --git ').slice(1).join('diff --git ')) : [];
        body = diff ? `<p>dezoomify-rs 的一次真实提交：<b>${esc(m.title.split('：')[1] || m.title)}</b>（${esc(m.commit.slice(0, 7))}，${esc(m.date)}）。读这段 diff：改了哪两个文件？哪一行是修复，哪几行是新加的测试？ ${tier('静态', 'git 历史原样')}</p>
          ${files.map((f) => `<div class="w12-diff"><div class="w12-diff-h">${esc(f.to)} <span class="sub">＋${f.added} －${f.removed}</span></div>${f.hunks.map((h) => `<div class="sub">${esc(h.header)}</div><table>${h.lines.map((l) => `<tr class="${l.kind}"><td class="ln">${l.old ?? ''}</td><td class="ln">${l.new ?? ''}</td><td><code>${l.kind === 'add' ? '+' : l.kind === 'del' ? '−' : ' '}${esc(l.text)}</code></td></tr>`).join('')}</table>`).join('')}</div>`).join('')}
          <details><summary>答案</summary><p><code>network.rs</code> 一行：把用户设置的连接超时真正交给网络库（修复）；<code>arguments.rs</code> 十一行：新增一条测试，确认 <code>--connect-timeout 123ms</code> 被读成 123 毫秒——以后谁改坏了，这条${term('测试')}会报出来（回归测试）。</p></details>
          <p class="sub">另两个候选（未选）：${esc((m.alternatives || []).join('；'))}。B 线第一版的 diff 录制后补在这里。</p>` : pending('R-05');
      } else {
        const ci = D.dezoomify.files['CI.yml'];
        const notes = { 'runs-on: ${{ matrix.os }}': '每台虚拟机各跑一遍', 'os: [macos-latest, windows-latest, ubuntu-latest]': '三种系统：三台虚拟机', '- run: cargo build --locked': '先确认能编译（冒烟）；--locked：锁文件不符就失败', '- run: cargo test': '跑全部测试', '- run: cargo clippy --tests -- -D warnings': '代码检查器：有警告就算失败' };
        body = `<div class="w12-two"><section><h4>dezoomify-rs 的${term('持续集成')}配置（${term('YAML')}）${tier('静态', '562e87e 原文件')}</h4><pre class="srcbox w12-yml">${ci.split('\n').map((l) => { const k = Object.keys(notes).find((x) => l.trim() === x); return k ? `<mark title="${esc(notes[k])}">${esc(l)}</mark>  <span class="sub"># ${esc(notes[k])}</span>` : esc(l); }).join('\n')}</pre></section>
          <section><h4>B 线示例仓库：推送、${term('拉取请求')}、红灯与绿灯</h4>${cpCast(6, '推分支、开拉取请求、三平台检查、合并')}<p class="sub">Actions 只录到绿灯（三平台全部通过）；没有录红灯。建仓库与第一次推送见 D08 的检查点③。</p>
          <p class="sub">${term('推送', '推送', 'git')}：把本机的提交上传到 GitHub；${term('分支', '分支', 'git')}与${term('合并')}在 PR 页上看。进阶：教师课上在线演示 Learn Git Branching 中文关卡（learngitbranching.js.org/?locale=zh_CN）。</p></section></div>`;
      }
      this.out(`${body}`);
    }
    onClick(e) { if (e.target.dataset.tab) this.set({ tab: e.target.dataset.tab }); }
  }
  register('w12-git', Git);

  /* ================= D10 自觉快不等于实际快 ================= */
  class Studies extends Lab {
    defaults() { return { guess: null, shown: false }; }
    render() {
      const st = S.studies; const metr = st.items[0]; const s = this.s;
      const bar = (b) => `<div class="w12-hbar"><span class="lab">${esc(b.label)}</span><span class="axis"><i class="${b.value < 0 ? 'neg' : 'pos'}" style="${b.value < 0 ? `right:50%;width:${Math.abs(b.value) * 1.6}%` : `left:50%;width:${b.value * 1.6}%`}"></i></span><b>${esc(b.text)}</b></div>`;
      this.out(`<div class="w12-two"><section><h4>${esc(metr.name)} ${tier('静态', '论文所报数字，不复算')}</h4>
        ${s.shown ? metr.bars.map(bar).join('') : `<p>先猜：有经验的开发者在自己熟悉的大项目上允许用 AI 以后，完成任务的耗时会怎样？</p><p>${[['faster', '变快'], ['same', '差不多'], ['slower', '变慢']].map(([k, l]) => `<label><input type="radio" name="g" value="${k}" ${s.guess === k ? 'checked' : ''}> ${l}</label>`).join('　')}</p><button class="small" data-show ${s.guess ? '' : 'disabled'}>翻开实测</button>`}
        ${s.shown ? `<p>${esc(metr.findings)}</p><p class="sub">实验条件：${esc(metr.conditions)}</p>` : ''}</section>
        <section>${st.items.slice(1).map((x) => `<div class="w12-card2"><h4>${esc(x.name)}（${esc(x.id)}）</h4><p>${esc(x.findings)}</p><p class="sub">${esc(x.conditions)}</p></div>`).join('')}<p class="sub">出处：${esc(st.source)}。</p></section></div>`);
    }
    onChange(e) { if (e.target.name === 'g') this.set({ guess: e.target.value }); }
    onClick(e) { if (e.target.dataset.show !== undefined) this.set({ shown: true }); }
  }
  register('w12-studies', Studies);

  /* ================= D11 测试的分类与金字塔 ================= */
  class Kinds extends Lab {
    defaults() { return { grain: {}, goal: {} }; }
    render() {
      const s = this.s;
      const tbl = (key, fig) => `<table class="items">${fig.items.map((it, i) => { const v = s[key][i]; const ok = v && v === it.answer; return `<tr class="${v ? (ok ? 'okrow' : 'badrow') : ''}"><td>${esc(it.name)}</td><td><select data-key="${key}" data-i="${i}"><option value="">放到哪一类？</option>${fig.bins.map((b) => `<option ${v === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></td><td>${v ? (ok ? '<span class="ok">对</span>' : `<span class="nil">再想想</span>`) : ''}</td></tr>`; }).join('')}</table><p class="sub">${esc(fig.source)}</p>`;
      const done = (key, fig) => fig.items.filter((it, i) => s[key][i] === it.answer).length;
      const live = D.dezoomify.files['live_dezoomers.head.rs'];
      this.out(`<div class="w12-two"><section><h4>按颗粒度（讲义图 4）${tier('实际计算', '判定')} <span class="sub">${done('grain', S.test_grain)}/${S.test_grain.items.length}</span></h4>${tbl('grain', S.test_grain)}
        <h4>按目标（讲义图 5）<span class="sub">${done('goal', S.test_goal)}/${S.test_goal.items.length}</span></h4>${tbl('goal', S.test_goal)}
        ${srcBox('一个测试长什么样：tests/live_dezoomers.rs 开头（562e87e）', live)}
        <p class="sub">${term('测试')}就是一小段程序；上面这个联网测试在没有设${term('环境变量')} DEZOOMIFY_LIVE_TESTS 时直接返回（${term('依赖', '外部依赖', '外部依赖')}：网络）。</p></section>
        <section><h4>cargo test 的回放（R-12）</h4><w12-cast rec="R-12" track='[{"line_match":"Compiling","kind":"term","atom":"编译","sense_id":"译成可执行文件"},{"line_match":"Finished","kind":"term","atom":"构建"},{"line_match":"test result: ok","kind":"term","atom":"测试"}]'></w12-cast>
        <p class="sub">实际结果：314 个通过、0 失败（核心库与命令行外壳都测了）。其中 tests/live_dezoomers.rs 的 34 个在没有打开联网测试时直接返回，也算"通过"——真正做了检查的是 280 个。讲义写"两百七十多个"是按源码中的 #[test] 计数，已列入回改清单。</p></section></div>`);
    }
    onChange(e) { const t = e.target; if (t.dataset.key) { const m = { ...this.s[t.dataset.key], [t.dataset.i]: t.value }; this.set({ [t.dataset.key]: m }); } }
  }
  register('w12-kinds', Kinds);
})();
