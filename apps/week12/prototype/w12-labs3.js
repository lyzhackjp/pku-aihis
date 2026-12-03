/* 第十二周页面组件（三）：第二、三批页 D02、D04、D06、D15、D16、D18、D19、D24、D27、D28｜候选，未经教师确认｜2026-12-02 */
(() => {
  'use strict';
  const { register } = window.Deck;
  const { L, D, esc, tier, Lab, term, pending, srcBox, recMeta, download, cpCast, recShot, castTabs } = window.W12;
  const imgs = (id) => (recMeta(id).images || []);
  const shot = (src, cap) => `<figure class="w12-shot"><img src="${esc(src)}" alt="${esc(cap)}" loading="lazy"><figcaption class="sub">${esc(cap)}</figcaption></figure>`;

  /* ================= D02 先搜索，再试跑 ================= */
  class Try extends Lab {
    render() {
      const m = recMeta('R-01');
      this.out(`<div class="w12-two"><section><h4>两次试跑 ${tier('预存回放')}</h4>${castTabs([
        { label: '① 第一次运行：京都的图', html: `<w12-cast rec="R-01" file="R-01.cast" track='[{"line_match":"dezoomify-rs 2\\\\.20","kind":"term","atom":"可执行文件"},{"line_match":"a value is required","kind":"term","atom":"命令行"}]'></w12-cast>${m.status !== 'pending' ? `<p class="sub">${esc(m.observed || '')}</p>` : ''}` },
        { label: '② 换一张图再试', html: `<w12-cast rec="R-01" file="R-01_si.cast"></w12-cast><p class="sub">${esc(m.observed_si || '')} 这就是"先试跑"的意思：说明写着支持 IIIF，换到另一家服务器上，可能一块也下不下来。两次的日志对照见 D15。</p>` }])}</section>
        <section><h4>搜索与仓库首页 ${tier('静态', '2026-12-03 截图，未登录')}</h4>${castTabs([
        { label: '搜索', html: recShot('R-01', 'R-01_search.png', 'GitHub 站内搜索 IIIF downloader，按星标排序') },
        { label: '仓库首页', html: recShot('R-01', 'R-01_github-home.png', '仓库首页：顶部写着 2026-11-02 起已归档、只读') + '<p class="sub">首页顶部的黄条说明这个仓库已经归档：作者不再维护，也不再接受问题报告。原地址 lovasoa/dezoomify-rs 已转到 dezoomify 组织名下。</p>' },
        { label: '发布页', html: recShot('R-01', 'R-01_releases.png', 'v2.20.0 发布页：三个平台的文件') }])}${pending('R-01 附', 'macOS 首次运行被系统拦下')}
        <p class="sub">GitHub 首页上看四样东西：${term('仓库', 'README', 'git')}写了什么、最近一次${term('提交')}是哪天（是否还在维护）、问题报告多不多、${term('许可证')}是什么。然后到 ${term('发布')}页下载对应系统的${term('可执行文件')}。</p>
        <p class="sub">${term('终端')}里输入${term('命令行', '命令')}：程序名后面跟参数；少写一个参数，程序会报错并给出用法提示。</p></section></div>`);
    }
  }
  register('w12-try', Try);

  /* ================= D04 受众与技术栈 ================= */
  const AUD = [['C 端（个人消费者）', '双击就能装的安装包；图形界面与使用引导', '新版 dezoomify 的网页与桌面应用'], ['D 端（开发者与专业人员）', '源码、发布到软件包仓库的库；他们自己配环境', 'dezoomify-rs：命令行，从发布页或 Homebrew 安装'], ['B 端（企业与组织）', '采购、合规、安全等产品以外的因素影响很大（本讲不展开）', 'eScriptorium：机构部署的平台']];
  const STACK = [['数据分析、机器学习', 'Python 生态几乎足以胜任', ['data']], ['服务器端', '高并发、轻量服务多用 Go；大型企业系统多用 Java；想前后端统一，可选 TypeScript（Node.js）', ['server']], ['游戏与工业软件', '多用 .NET 平台（以 C# 为主）；大型游戏与重度引擎依赖 C++', []], ['高性能模块、库、嵌入式', 'C、C++ 或 Rust，以便精确控制内存与硬件', ['cli', 'cross']], ['图形界面（桌面）', 'TypeScript＋HTML／CSS 的 Electron（成熟）或 Tauri（轻量）；兼顾美观与性能可考虑 Qt＋QML、Avalonia、Flutter', ['gui', 'cross']], ['移动端', '跨平台首选 Flutter 或 React Native；深度依赖系统特性时用原生', ['cross']], ['极致轻量', '不讲究美观时，直接调用系统原生接口（例如 Windows API 加 GDI 自绘界面），或做成命令行、终端界面', ['cli']]];
  const NEEDS = [['cli', '命令行工具'], ['gui', '要有图形界面'], ['cross', '要跨平台分发'], ['data', '要处理数据'], ['server', '要放在服务器上给多人用']];
  class Stack extends Lab {
    defaults() { return { aud: 1, need: ['cli', 'cross'] }; }
    render() {
      const s = this.s; const R3 = imgs('R-03');
      this.out(`<div class="w12-two"><section><h4>受众 ${tier('静态', '据讲义 2.1')}</h4>
        <div class="w12-tabs">${AUD.map((a, i) => `<button class="${i === s.aud ? 'on' : ''}" data-aud="${i}">${esc(a[0])}</button>`).join('')}</div>
        <p><b>交付什么</b>：${esc(AUD[s.aud][1])}<br><b>例子</b>：${esc(AUD[s.aud][2])}</p>
        ${s.aud === 0 && R3[0] ? shot(R3[0], '新版 dezoomify 首页（https://dezoomify.ophir.dev，2026-12-02 截图，未登录的浏览器）') : ''}
        ${s.aud === 2 && R3[1] ? shot(R3[1], 'eScriptorium 的 GitLab 首页（提交 04e77e5，2026-12-02 截图）；平台界面需登录实例，未截') : ''}
        ${s.aud === 1 ? '<p class="sub">dezoomify-rs 的运行见 D02（R-01）。</p>' : ''}</section>
        <section><h4>${term('技术栈')}筛选 ${tier('实际计算', '按勾选高亮；表格照讲义图 3')}</h4>
        <p>${NEEDS.map(([k, l]) => `<label><input type="checkbox" data-need="${k}" ${s.need.includes(k) ? 'checked' : ''}> ${l}</label>`).join('　')}</p>
        <table class="items">${STACK.map(([u, c, tags]) => { const hit = s.need.length && s.need.some((n) => tags.includes(n)); return `<tr class="${hit ? 'okrow' : ''}"><td>${esc(u)}</td><td>${esc(c)}</td></tr>`; }).join('')}</table>
        <p class="sub">讲义图 3（常见用途与技术栈）。勾选与各行的对应是本页的教学概括。产品名（Electron、Flutter……）悬停只显示类别；${term('框架')}、${term('生态')}的意思见词语层。</p></section></div>`);
    }
    onClick(e) { const b = e.target.closest('[data-aud]'); if (b) this.set({ aud: +b.dataset.aud }); }
    onChange(e) { const k = e.target.dataset.need; if (k) { const n = new Set(this.s.need); e.target.checked ? n.add(k) : n.delete(k); this.set({ need: [...n] }); } }
  }
  register('w12-stack', Stack);

  /* ================= D06 环境 ================= */
  class Env extends Lab {
    defaults() { return { picks: {} }; }
    render() {
      const s = this.s; const P = D.pypi; const done = Object.keys(s.picks).length === P.items.length;
      this.out(`<div class="w12-two"><section><h4>环境的两段回放 ${tier('预存回放')}</h4>${castTabs([
        { label: 'B 线②：uv 建项目', html: cpCast(2, 'uv 建项目') },
        { label: 'A 线：锁文件挡住"偷偷换版本"', html: `<w12-cast rec="R-04" track='[{"line_match":"Cargo\\\\.lock","kind":"term","atom":"锁文件"},{"line_match":"cargo build","kind":"term","atom":"构建"}]'></w12-cast>
        <p class="sub">把 Cargo.toml 里 regex 的版本要求改成 =1.13.0，${term('锁文件')}里记的是 1.13.1；加了 --locked，cargo 拒绝改锁文件，直接报错。实际报错原文见回放。</p>` }])}
        ${srcBox('Cargo.toml（TOML 格式，562e87e）', D.dezoomify.cargoToml)}${srcBox('Cargo.lock 开头', D.dezoomify.cargoLock.split('\n').slice(0, 30).join('\n'))}</section>
        <section><h4>包名核验 ${tier('实际计算', '判定')} ${tier('教学构造', '两个编造的名字')}</h4>
        <p>编程智能体推荐了下面五个${term('库')}。哪两个是它编造的？先猜，再看软件包${term('仓库', '仓库', '软件包仓库')} PyPI 的查询结果。</p>
        <table class="items">${P.items.map((it, i) => { const v = s.picks[i]; return `<tr><td><code>${esc(it.name)}</code></td><td><label><input type="radio" name="p${i}" value="real" ${v === 'real' ? 'checked' : ''}> 真的</label> <label><input type="radio" name="p${i}" value="fake" ${v === 'fake' ? 'checked' : ''}> 编造的</label></td><td>${done ? (it.exists ? `存在：${esc(it.version)}（${esc(it.uploaded)}），${esc(it.license)}` : `<span class="nil">查无此包（404）</span>`) + (((v === 'real') === it.exists) ? ' <span class="ok">猜对</span>' : ' <span class="nil">猜错</span>') : ''}</td></tr>`; }).join('')}</table>
        <p class="sub">${esc(P.source)}。案例 C-12：代码模型编造的包名，有人会抢先注册同名的恶意包。</p></section></div>`);
    }
    onChange(e) { const m = e.target.name?.match(/^p(\d)$/); if (m) this.set({ picks: { ...this.s.picks, [m[1]]: e.target.value } }); }
  }
  register('w12-env', Env);

  /* ================= D15 日志与调试器 ================= */
  const LV = ['ERROR', 'WARN', 'INFO', 'DEBUG'];
  function traceTiles(W, H, t, bug) {   // pdb-sim：逐行变量快照（页面实际计算，模拟 pdb）
    const st = []; const out = []; const push = (line, v) => st.push({ line, vars: JSON.parse(JSON.stringify(v)) });
    push(3, { W, H, t, out: [] });
    for (let y = 0; y < H; y += t) { push(4, { W, H, t, y, out: out.slice() });
      for (let x = 0; x < W; x += t) { push(5, { W, H, t, y, x, out: out.slice() }); const w = bug ? t : Math.min(t, W - x); out.push([x, y, w, Math.min(t, H - y)]); push(6, { W, H, t, y, x, 'w': w, out: out.slice() }); } }
    push(7, { W, H, t, out: out.slice() }); return st;
  }
  const SRC = ['def tiles(W, H, t):', '    """返回 (x, y, w, h) 的列表"""', '    out = []', '    for y in range(0, H, t):', '        for x in range(0, W, t):', '            out.append((x, y, min(t, W - x), min(t, H - y)))', '    return out'];
  class Logs extends Lab {
    defaults() { return { file: 'si-info.log', lv: { ERROR: true, WARN: true, INFO: true, DEBUG: false }, bug: true, i: 0, bp: 6 }; }
    render() {
      const s = this.s; const m = recMeta('R-14');
      let body;
      if (m.status === 'pending') body = pending('R-14');
      else {
        const lines = (m.files[s.file] || '').split('\n').filter(Boolean);
        const lvOf = (l) => (l.match(/\b(ERROR|WARN|INFO|DEBUG)\b/) || [])[1] || 'INFO';
        const shown = lines.filter((l) => s.lv[lvOf(l)]);
        body = `<p><select data-file>${[['info.log', '京都：info'], ['debug.log', '京都：debug'], ['si-info.log', '史密森尼：info'], ['si-debug.log', '史密森尼：debug']].map(([f, l]) => `<option value="${f}" ${f === s.file ? 'selected' : ''}>${l}</option>`).join('')}</select>　${LV.map((l) => `<label><input type="checkbox" data-lv="${l}" ${s.lv[l] ? 'checked' : ''}> ${l}</label>`).join(' ')}　<span class="sub">显示 ${shown.length}／${lines.length} 行</span></p>
          <pre class="w12-tty" style="height:16rem">${esc(shown.slice(0, 400).join('\n'))}</pre>
          <p class="sub">${esc(m.observed || '')} 读日志：每一行写了做什么（下载小块）、对谁（哪个网址）、结果（200 还是 400）。两家服务器收到的是同一种写法的请求（…/512,512/0/default.png），京都的接受，史密森尼的拒绝——错不在网络，而在两边对 IIIF 的实现不同。</p>`;
      }
      const tr = traceTiles(5, 3, 2, s.bug); const i = Math.min(s.i, tr.length - 1); const cur = tr[i];
      this.out(`<div class="w12-two"><section><h4>同一次下载的${term('日志')}，按级别过滤 ${tier('预存回放', 'R-14')} ${tier('实际计算', '过滤')}</h4>${body}</section>
        <section><h4>进阶：调试器（模拟 pdb） ${tier('实际计算', '页面逐行执行同一个函数并记下变量')}</h4>
        <p><label><input type="checkbox" data-bug ${s.bug ? 'checked' : ''}> 用带错的写法（边缘宽写死为 t）</label>　调用 tiles(5, 3, 2)</p>
        <pre class="w12-pdb">${SRC.map((l, k) => `${k + 1 === cur.line ? '→' : ' '}${k + 1 === s.bp ? '●' : ' '} ${k + 1}  ${esc(s.bug && k === 5 ? '            out.append((x, y, t, min(t, H - y)))' : l)}`).join('\n')}</pre>
        <p>(Pdb) <button class="small" data-pdb="n">n 下一行</button> <button class="small" data-pdb="c">c 继续到断点</button> <button class="small" data-pdb="r">重新开始</button>　<span class="sub">断点在第 ${s.bp} 行</span></p>
        <table class="items">${Object.entries(cur.vars).map(([k, v]) => `<tr><td>p ${esc(k)}</td><td><code>${esc(JSON.stringify(v))}</code></td></tr>`).join('')}</table>
        <p class="sub">${cur.line === 7 ? `返回 ${cur.vars.out.length} 块，面积之和 ${cur.vars.out.reduce((a, [, , w, h]) => a + w * h, 0)}（应为 15）。` : '在第 6 行停下，看 x 与 w：x=4 时 W−x=1，正确写法 w=1；带错写法 w=2，错就在这一块。'}</p></section></div>`);
    }
    onChange(e) { const t = e.target; if (t.dataset.file !== undefined) this.set({ file: t.value }); if (t.dataset.lv) this.set({ lv: { ...this.s.lv, [t.dataset.lv]: t.checked } }); if (t.dataset.bug !== undefined) this.set({ bug: t.checked, i: 0 }); }
    onClick(e) {
      const c = e.target.dataset.pdb; if (!c) return; const tr = traceTiles(5, 3, 2, this.s.bug);
      if (c === 'r') return this.set({ i: 0 });
      if (c === 'n') return this.set({ i: Math.min(this.s.i + 1, tr.length - 1) });
      if (c === 'c') { let k = this.s.i + 1; while (k < tr.length - 1 && tr[k].line !== this.s.bp) k++; this.set({ i: k }); }
    }
  }
  register('w12-logs', Logs);

  /* ================= D16 偶发失败 ================= */
  const CAUSES = ['依赖网络或外部服务', '共享资源', '依赖执行顺序', '时间与随机数', '并发与等待'];
  const TESTS = ['test_parse_info', 'test_tile_grid', 'test_download_live', 'test_write_tmpfile', 'test_resume_after_crash', 'test_filename_from_title'];
  function matrix() { const r = L.rng(12); return TESTS.map((t) => Array.from({ length: 10 }, (_, k) => t === 'test_download_live' ? (r() < 0.3 ? 'fail' : 'pass') : t === 'test_write_tmpfile' ? (k === 3 || k === 7 ? 'fail' : 'pass') : 'pass')); }
  class Flaky extends Lab {
    defaults() { return { pick: null, cause: {} }; }
    render() {
      const s = this.s; const M = matrix();
      this.out(`<div class="w12-two"><section><h4>同一提交的十次运行 ${tier('教学构造', '结果矩阵为构造；dezoomify-rs 的实际记录若课前取得再换')} ${tier('实际计算', '失败率')}</h4>
        <table class="items w12-flaky"><tr><th>测试</th>${Array.from({ length: 10 }, (_, k) => `<th>${k + 1}</th>`).join('')}<th>失败率</th></tr>
        ${TESTS.map((t, i) => { const f = M[i].filter((x) => x === 'fail').length; return `<tr class="${f && f < 10 ? 'flaky' : ''} ${s.pick === i ? 'on' : ''}" data-row="${i}"><td><code>${t}</code></td>${M[i].map((x) => `<td class="${x}">${x === 'pass' ? '✓' : '✗'}</td>`).join('')}<td>${f}/10</td></tr>`; }).join('')}</table>
        ${s.pick != null ? `<p>你认为 <code>${TESTS[s.pick]}</code> 时过时不过的原因是：<select data-cause>${['', ...CAUSES].map((c) => `<option ${s.cause[s.pick] === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></p>` : '<p class="sub">点一行时红时绿的测试，选一个最可能的成因。</p>'}
        <p class="sub">成因表据扩充部分甲五。</p></section>
        <section><h4>dezoomify-rs 的做法：联网测试单独隔离 ${tier('静态', '562e87e 原文件')}</h4>${srcBox('live-compat.yml', D.dezoomify.files['live-compat.yml'], { open: true })}
        <p class="sub">三处：每周一定时运行（cron）；失败不阻止合并（continue-on-error）；用${term('环境变量')}打开联网测试。${term('持续集成')}平时只跑不联网的测试。</p></section></div>`);
    }
    onClick(e) { const r = e.target.closest('[data-row]'); if (r) this.set({ pick: +r.dataset.row }); }
    onChange(e) { if (e.target.dataset.cause !== undefined) this.set({ cause: { ...this.s.cause, [this.s.pick]: e.target.value } }); }
  }
  register('w12-flaky', Flaky);

  /* ================= D18 打包与发布 ================= */
  function packCards(run, aud, plats) {
    const n = plats.length || 1; const c = [];
    if (aud === 'B') return [['机构部署', '服务器上用 Docker 等一起启动全部服务（如 eScriptorium）；本讲不展开']];
    if (run === 'interp') {
      if (aud === 'D') c.push(['交源码＋锁文件', '用户用 uv sync 复现环境再运行；或发布到 PyPI，让人 pip/uv 安装']);
      else c.push(['把解释器与依赖一起打包', `PyInstaller 打成一个文件（每个平台各打一次，共 ${n} 次）；或用 Nuitka 编译后交付`], ['做安装包', 'Windows 用 Inno Setup；macOS 要签名，否则首次运行会被系统拦下']);
    } else if (run === 'native') {
      c.push(['每个平台编译一份', `持续集成开 ${n} 台虚拟机各编译一份，附到 GitHub Releases（dezoomify-rs 的做法）`]);
      if (aud === 'D') c.push(['包管理器', 'Homebrew、cargo install 等']); else c.push(['签名与安装包', 'macOS 签名与公证；Windows 安装包']);
    } else {
      c.push(['运行时＋程序包', '用户先装运行时（Java 虚拟机、.NET 运行时），再运行程序包'], ['把运行时一并打包', '省去用户安装运行时，体积变大']);
    }
    return c;
  }
  class Pack extends Lab {
    defaults() { return { run: 'interp', aud: 'C', plats: ['Windows', 'macOS'] }; }
    render() {
      const s = this.s; const cards = packCards(s.run, s.aud, s.plats);
      this.out(`<div class="w12-two"><section><h4>交付方式怎么选 ${tier('实际计算', '规则据讲义 5.1 @fig-pack 与 2.1 受众，教学概括')}</h4>
        <p>语言怎样运行 <select data-k="run"><option value="interp" ${s.run === 'interp' ? 'selected' : ''}>解释执行（Python）</option><option value="native" ${s.run === 'native' ? 'selected' : ''}>编译为机器码（Rust、Go）</option><option value="byte" ${s.run === 'byte' ? 'selected' : ''}>编译为字节码（Java、C#）</option></select></p>
        <p>给谁 <select data-k="aud"><option value="C" ${s.aud === 'C' ? 'selected' : ''}>C 端：不会配环境的人</option><option value="D" ${s.aud === 'D' ? 'selected' : ''}>D 端：会用命令行的人</option><option value="B" ${s.aud === 'B' ? 'selected' : ''}>B 端：机构</option></select></p>
        <p>平台 ${['Windows', 'macOS', 'Linux'].map((p) => `<label><input type="checkbox" data-plat="${p}" ${s.plats.includes(p) ? 'checked' : ''}> ${p}</label>`).join(' ')}</p>
        ${cards.map(([h, b]) => `<div class="w12-card2"><b>${esc(h)}</b><br>${esc(b)}</div>`).join('')}
        <p class="sub">${s.run === 'byte' ? `这里的${term('运行时', '运行时', '执行字节码的程序')}指执行字节码的那个程序。` : ''}${term('打包')}、${term('分发')}、${term('可执行文件')}的意思见词语层。</p>
        <h4>B 线检查点⑥：PyInstaller ${tier('预存回放')}</h4>${cpCast(6, 'PyInstaller 打包')}<p class="sub">这次打出的是 macOS（arm64）版，14 MB；Windows、Linux 要各打一次。</p></section>
        <section><h4>dezoomify-rs 的${term('发布')}流程 ${tier('静态', '562e87e 原文件')}</h4>${srcBox('optimized-builds.yml', D.dezoomify.files['optimized-builds.yml'], { open: true })}
        <p class="sub">读法：打标签或手动触发 → 三台虚拟机各编译一份 → 产物上传 → 附到 Releases 页。${recShot('R-01', 'R-01_releases.png', 'v2.20.0 发布页：linux.tgz、macos.tgz、.exe')}${pending('R-01 附', 'macOS 首次运行被拦下的截图')}</p></section></div>`);
    }
    onChange(e) { const t = e.target; if (t.dataset.k) this.set({ [t.dataset.k]: t.value }); if (t.dataset.plat) { const p = new Set(this.s.plats); t.checked ? p.add(t.dataset.plat) : p.delete(t.dataset.plat); this.set({ plats: ['Windows', 'macOS', 'Linux'].filter((x) => p.has(x)) }); } }
  }
  register('w12-pack', Pack);

  /* ================= D19 许可证、数据去向与项目记录 ================= */
  const LIC = [['MIT', '可以', '可以', '保留版权与许可声明', 'mini-swe-agent、opencode、eScriptorium'], ['GPL-3.0', '不可以：分发修改版时须以 GPL 公开源码', '可以', '保留声明；修改版同样用 GPL', 'dezoomify-rs'], ['Apache-2.0', '可以', '可以', '保留声明与 NOTICE；附专利授权', 'Codex、atheris']];
  class Lic extends Lab {
    defaults() { return { title: 'tiny-tiles-demo', author: '', version: '0.1.0', date: '2026-12-03', url: '' }; }
    render() {
      const s = this.s;
      const cff = `cff-version: 1.2.0\nmessage: "If you use this software, please cite it as below."\ntitle: "${s.title}"\nversion: ${s.version}\ndate-released: ${s.date}\nauthors:\n  - name: "${s.author || '（作者）'}"\n${s.url ? `repository-code: "${s.url}"\n` : ''}`;
      const apa = `${s.author || '（作者）'}. (${s.date.slice(0, 4)}). ${s.title} (Version ${s.version}) [Computer software]. ${s.url}`;
      this.out(`<div class="w12-two"><section><h4>三种${term('许可证')} ${tier('静态', '据各许可证原文的要点；讲义 5.3')}</h4>
        <table class="items"><tr><th></th><th>能否闭源再发布</th><th>能否商用</th><th>要做什么</th><th>本讲的例子</th></tr>${LIC.map((r) => `<tr>${r.map((c, i) => i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table>
        <p class="sub">数据去向：网页版对话与开放平台（${term('接口', 'API', 'API')}）的用户协议不同，把材料交给模型之前先看清楚（讲义 5.3）。</p></section>
        <section><h4>CITATION.cff ${tier('实际计算')}</h4>
        ${[['title', '名称'], ['author', '作者'], ['version', '版本号'], ['date', '发布日期'], ['url', '仓库网址']].map(([k, l]) => `<p>${l} <input data-k="${k}" value="${esc(s[k])}" size="28"></p>`).join('')}
        <pre class="srcbox">${esc(cff)}</pre><p class="sub">GitHub 会据此在仓库页显示"Cite this repository"，大致是：</p><blockquote class="w12-decl">${esc(apa)}</blockquote></section></div>`);
    }
    onInput(e) { const k = e.target.dataset.k; if (k) { this.s[k] = e.target.value; clearTimeout(this._t); this._t = setTimeout(() => this.set({ [k]: e.target.value }), 300); } }
  }
  register('w12-lic', Lic);

  /* ================= D24 变异测试 ================= */
  // 存活的 4 个变异体，照 mutmut 3.9.0 的实际输出改写为 JS，学生加测试后页面重算
  const MUT = [['range(0, H, t) → range(0, t)', (W, H, t) => { const o = []; for (let y = 0; y < t; y += 1) for (let x = 0; x < W; x += t) o.push([x, y, Math.min(t, W - x), Math.min(t, H - y)]); return o; }],
    ['append(…) → append(None)', (W, H, t) => { const o = []; for (let y = 0; y < H; y += t) for (let x = 0; x < W; x += t) o.push(null); return o; }],
    ['W - x → W + x', (W, H, t) => { const o = []; for (let y = 0; y < H; y += t) for (let x = 0; x < W; x += t) o.push([x, y, Math.min(t, W + x), Math.min(t, H - y)]); return o; }],
    ['H - y → H + y', (W, H, t) => { const o = []; for (let y = 0; y < H; y += t) for (let x = 0; x < W; x += t) o.push([x, y, Math.min(t, W - x), Math.min(t, H + y)]); return o; }]];
  const ADD = [['面积之和等于 W·H（5, 3, 2）', (f) => { const o = f(5, 3, 2); return o.every(Boolean) && o.reduce((a, [, , w, h]) => a + w * h, 0) === 15; }], ['第三块是 (4, 0, 1, 2)', (f) => JSON.stringify(f(5, 3, 2)[2]) === JSON.stringify([4, 0, 1, 2])], ['块数等于 ⌈W/t⌉·⌈H/t⌉（7, 7, 2）', (f) => f(7, 7, 2).length === 16]];
  class Mut extends Lab {
    defaults() { return { add: [] }; }
    render() {
      const m = D.mutmut; const s = this.s;
      const killed = MUT.map(([, f]) => s.add.some((i) => { try { return !ADD[i][1](f); } catch { return true; } }));
      const g1 = m.groups[0]; const k = g1.killed + killed.filter(Boolean).length;
      this.out(`<div class="w12-two"><section><h4>三组测试的变异得分 ${tier('预存回放', 'mutmut 3.9.0 实际运行，2026-12-02')}</h4>
        <table class="items"><tr><th>测试</th><th>杀死／总数</th><th>变异得分</th></tr>${m.groups.map((g) => `<tr><td>${esc(g.label)}</td><td>${g.killed}／${g.total}</td><td>${(100 * g.killed / g.total).toFixed(1)}%</td></tr>`).join('')}</table>
        <p class="w12-formula">变异得分 ＝ 被杀死的变异体数 ／ 变异体总数；例：22／26 ＝ 84.6%</p>
        <p class="sub">${esc(m.source)}。只有一个固定例子时 4 个变异体存活；补上面积与边缘宽，26 个全部杀死，再加属性测试也是 26 个——这个小函数上，差距在"有没有查面积"，扩充部分乙四已据此改写。</p>
        ${srcBox('被测函数（扩充部分乙二的 tiles.py）', m.function)}${srcBox('第一组测试', m.groups[0].tests)}</section>
        <section><h4>为存活的变异体补一条测试 ${tier('实际计算', '页面把 4 个存活变异体改写成 JS 重算')}</h4>
        <table class="items">${MUT.map(([l], i) => `<tr class="${killed[i] ? 'badrow' : ''}"><td><code>${esc(l)}</code></td><td>${killed[i] ? '<span class="nil">被杀死</span>' : '存活'}</td></tr>`).join('')}</table>
        <p>加哪条测试？<br>${ADD.map(([l], i) => `<label><input type="checkbox" data-add="${i}" ${s.add.includes(i) ? 'checked' : ''}> ${esc(l)}</label>`).join('<br>')}</p>
        <p>第一组加上这些以后：<b>${k}／26</b>（${(100 * k / 26).toFixed(1)}%）</p></section></div>`);
    }
    onChange(e) { const i = e.target.dataset.add; if (i !== undefined) { const a = new Set(this.s.add); e.target.checked ? a.add(+i) : a.delete(+i); this.set({ add: [...a].sort() }); } }
  }
  register('w12-mut', Mut);

  /* ================= D27 案例页 ================= */
  class Cases17 extends Lab {
    defaults() { return { open: 'C-01' }; }
    render() {
      const C = D.cases.cards; const c = C.find((x) => x.id === this.s.open) || C[0];
      this.out(`<div class="w12-thru"><aside>${C.map((x) => `<button class="${x.id === c.id ? 'on' : ''}" data-case="${x.id}">${x.id} ${esc((x.title || '').slice(0, 18))}</button>`).join('')}</aside>
        <section><h4>${esc(c.id)}　${esc(c.title)}</h4>${[['讲义位置', 'lecture'], ['问题', 'question'], ['材料', 'material'], ['发现', 'findings'], ['局限', 'limits'], ['学生可做', 'task'], ['演示建议', 'demo'], ['获取与许可', 'access'], ['来源', 'source']].map(([l, k]) => c[k] ? `<p><b>${l}</b>：${esc(c[k])}</p>` : '').join('')}
        <p class="sub">${esc(D.cases.source)}。${tier('静态')}</p></section></div>`);
    }
    onClick(e) { const b = e.target.closest('[data-case]'); if (b) this.set({ open: b.dataset.case }); }
  }
  register('w12-cases17', Cases17);

  /* ================= D28 工具与资源 ================= */
  class Res extends Lab {
    get noShell() { return true; }
    defaults() { return { st: '全部' }; }
    render() {
      const R = D.resources; const st = this.s.st; const list = R.items.filter((x) => st === '全部' || x.stage === st);
      this.out(`<p>${['全部', '规划', '设计', '开发', '测试', '全讲'].map((x) => `<button class="small ${x === st ? 'on' : ''}" data-st="${x}">${x}</button>`).join(' ')} ${tier('静态')}</p>
        <div class="w12-res">${list.map((x) => `<div class="w12-card2"><img src="${esc(x.qr)}" alt="二维码：${esc(x.url)}" width="84" height="84"><div><b>${esc(x.name)}</b> <span class="sub">${esc(x.license)}</span><br>${esc(x.use)}<br><a href="${esc(x.url)}" target="_blank" rel="noopener" class="sub">${esc(x.url)}</a></div></div>`).join('')}</div>
        <p class="sub">${esc(R.source)}。可练习的仓库：dezoomify-rs（GPL-3.0）、mini-swe-agent（MIT）、B 线示例仓库 tiny-tiles-demo（MIT，列在最后，讲义附录尚未收入）。</p>`);
    }
    onClick(e) { const b = e.target.closest('[data-st]'); if (b) this.set({ st: b.dataset.st }); }
  }
  register('w12-res', Res);
})();
