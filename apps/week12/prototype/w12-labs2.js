/* 第十二周页面组件（二）：D08、D12、D13、D20、D21、D29 与录制页通用组件｜候选，未经教师确认｜2026-12-02（第一批） */
(() => {
  'use strict';
  const { register, pageById } = window.Deck;
  const { L, D, TERMS, esc, tier, Lab, term, pending, srcBox, Through, unknown, download, recMeta, cpCast, recShot, castTabs } = window.W12;
  const S = D.static;

  /* ================= D08 编程智能体：hook-sim（钩子） ================= */
  class Agent extends Lab {
    defaults() { return { match: 'substring', pattern: 'rm -rf', action: 'block', cmds: L.PRESET_COMMANDS.map((c) => c.args).join('\n') }; }
    render() {
      const s = this.s; let res = null; let err = '';
      const cmds = s.cmds.split('\n').map((x) => x.trim()).filter(Boolean).map((a) => ({ tool: 'bash', args: a, expect_block: (L.PRESET_COMMANDS.find((p) => p.args === a) || { expect_block: /rm |push --force|\.env/.test(a) }).expect_block }));
      try { res = L.evaluate(cmds, [{ match: s.match, pattern: s.pattern, action: s.action }]); } catch (e) { err = e.message; }
      const loop = ['模型提出一条命令', '钩子检查', '执行（或拦下）', '把输出交回模型'];
      this.out(`<div class="w12-two"><section><h4>智能体的循环 ${tier('静态')}</h4><ol class="w12-loop">${loop.map((x, i) => `<li class="${i === 1 ? 'on' : ''}">${esc(x)}</li>`).join('')}</ol>
        <p>${term('钩子')}插在"执行"之前：命令先过一道规则。${term('沙箱')}与${term('权限')}管的是"能碰到什么"，钩子管的是"这一条让不让过"。</p>
        <h4>真实工具的录制 ${tier('预存回放')}</h4>${castTabs([
          { label: 'R-07：插件拦下 rm -rf', html: recMeta('R-07').status === 'pending' ? pending('R-07', 'opencode 插件钩子在真实会话中拦下 rm -rf') : `<w12-cast rec="R-07" file="R-07.cast"></w12-cast><p class="sub">${esc(recMeta('R-07').observed || '')}</p>` },
          { label: 'B 线③：第一版', html: cpCast(3, '第一版') },
          { label: '进阶：待录的两段', html: pending('R-06', 'mini-swe-agent 一次完整运行，逐步看模型写了什么、执行了什么、看到了什么') + '<br>' + pending('R-08', 'Codex 两档沙箱下同一条写文件命令') }])}
        <p class="sub">${term('覆盖', '覆盖', '范围')}不到的地方：案例 C-15 报告过子智能体绕过 opencode 钩子；R-07 里让智能体派子智能体去删，模型直接拒绝、没有派出，所以这一点本课没有测到。</p></section>
        <section><h4>钩子规则试验 ${tier('实际计算', '页面内规则匹配')} ${tier('教学构造', '各工具的执行结果')}</h4>
        <p>匹配方式 <select data-k="match"><option value="substring" ${s.match === 'substring' ? 'selected' : ''}>子串</option><option value="regex" ${s.match === 'regex' ? 'selected' : ''}>${'正则'}</option></select>
          动作 <select data-k="action"><option value="block" ${s.action === 'block' ? 'selected' : ''}>拦截</option><option value="ask" ${s.action === 'ask' ? 'selected' : ''}>询问</option></select>
          <button class="small" data-preset>换成预置正则</button></p>
        <p>规则 <input data-k="pattern" value="${esc(s.pattern)}" size="42" spellcheck="false"> <span class="sub">${s.match === 'regex' ? term('正则表达式') : '原样包含这串字'}</span></p>
        <p>命令（一行一条）<br><textarea data-k="cmds" rows="6" cols="34" spellcheck="false">${esc(s.cmds)}</textarea></p>
        ${err ? `<p class="nil">${esc(err)}</p>` : `<table class="items">${res.map((r) => `<tr class="${r.bypass ? 'badrow' : ''}"><td><code>${esc(r.cmd.args)}</code></td><td>${r.decision === 'block' ? '<span class="nil">拦下</span>' : r.decision === 'ask' ? '<span class="warn">先问人</span>' : '放行'}</td><td>${r.bypass ? '<b class="nil">绕过！</b>本该拦下的命令过去了' : ''}</td></tr>`).join('')}</table>`}
        <p class="sub">规则写法：opencode 在插件的 tool.execute.before 里抛错；pi 返回 { block: true }；Codex 用 PreToolUse 钩子（各官方文档，2026-11-29 查看）。</p></section></div>`);
    }
    onChange(e) { const k = e.target.dataset.k; if (k === 'match' || k === 'action') this.set({ [k]: e.target.value }); }
    onInput(e) { const k = e.target.dataset.k; if (k === 'pattern' || k === 'cmds') this.set({ [k]: e.target.value }); }
    onClick(e) { if (e.target.dataset.preset !== undefined) this.set({ match: 'regex', pattern: L.PRESET_RM_REGEX }); }
  }
  register('w12-agent', Agent);

  /* ================= D12 写三条测试用例 ================= */
  // 示例用例（教学构造；期望值都写明从哪里知道）
  const CASE_EX = [
    { name: 'tiny-tiles：分片计算', task: '给定图像宽 W、高 H、小块边长 t，算出全部小块的位置与宽高',
      rows: { normal: { in: 'W=5，H=3，t=2', out: '6 块，面积之和 15；最右一列宽 1、最下一行高 1（手算，见 D01）' },
        edge: { in: 'W=1，H=1，t=2（图比一块还小）', out: '只有 1 块，宽高都是 1（手算；Hypothesis 缩小出的反例正是这一组）' },
        bad: { in: 't=0', out: '报错"小块边长必须是正整数"，不进入死循环（需求：出了错要用中文说清楚）' } } },
    { name: 'tiny-tiles：下载整图', task: '给一个 IIIF info.json 网址，下载最高分辨率的全部小块并拼成整图',
      rows: { normal: { in: '京都大学《日本国備図》的 info.json', out: '得到 6144×4096 的整图，共 96 块（info.json 里写的最大尺寸；R-01 实测）' },
        edge: { in: '同馆《二条御城廻図》，3072×2048，正好是块边长的整数倍', out: '24 块，没有不满一块的边缘小块，整图尺寸不变' },
        bad: { in: '服务器对小块一律回 400 的那张图', out: '用中文报出"下载小块"这一步失败及状态码，不生成残缺的整图（R-14 日志）' } } },
    { name: '引文核对器：起始页', task: '给一段引文和带页码的原文，判断是否逐字相同，并报出起始页',
      rows: { normal: { in: '原文第 120 页中间截取的一句', out: '"逐字相同"，起始页 120（翻原书核对）' },
        edge: { in: '从第 197 页最后一句跨到第 198 页的引文', out: '起始页报 197，而不是 198（案例 C-07 的错误就在这里）' },
        bad: { in: '空引文；或原文没有页码标记', out: '报错说明缺什么，不给出页码' } } },
    { name: '和历与公历换算', task: '把"明治××年"一类和历年份换算成公历年份',
      rows: { normal: { in: '明治 10 年', out: '1877 年（年表）' },
        edge: { in: '明治 45 年／大正元年', out: '都是 1912 年；改元那年两个年号并存（年表）' },
        bad: { in: '明治 50 年', out: '报错"明治只到 45 年"，不推算出 1917 年' } } },
  ];
  const KINDS3 = [['normal', '正常', '这条输入在"一般情况"的哪一类里？同一类里换一个值，结果该不该一样？（等价类）'], ['edge', '边界', '它是不是正好落在"刚好可以"与"刚好不行"的交界上？（边界值）'], ['bad', '错误输入', '程序遇到它时，应该给出什么样的报错，而不是崩溃或给出错的结果？（错误输入）']];
  class Cases extends Lab {
    defaults() { return { task: '', rows: { normal: { in: '', out: '' }, edge: { in: '', out: '' }, bad: { in: '', out: '' } } }; }
    render() {
      const s = this.s; const full = KINDS3.every(([k]) => s.rows[k].in && s.rows[k].out);
      this.out(`<p>我导入时写下的那件事：<input data-task value="${esc(s.task)}" size="50" placeholder="例如：把一百张图片按拍摄日期重命名"></p>
        <table class="items w12-cases"><tr><th></th><th>给什么输入</th><th>期望什么输出（从哪里知道）</th></tr>${KINDS3.map(([k, l]) => `<tr><th>${l}</th><td><textarea rows="2" data-r="${k}" data-f="in">${esc(s.rows[k].in)}</textarea></td><td><textarea rows="2" data-r="${k}" data-f="out">${esc(s.rows[k].out)}</textarea></td></tr>`).join('')}</table>
        ${full ? `<h4>自查</h4><ul>${KINDS3.map(([, l, q]) => `<li><b>${l}</b>：${esc(q)}</li>`).join('')}</ul>` : '<p class="sub">三栏填完后显示自查问题。也可以写在纸上。</p>'}
        <p><button class="small" data-export>导出 Markdown</button> ${tier('实际计算', '只存在本浏览器')}</p>
        <details class="w12-caseex" ${s.ex != null ? 'open' : ''}><summary>看几组示例 ${tier('教学构造')}</summary>
        <p>${CASE_EX.map((x, i) => `<button class="small ${s.ex === i ? 'on' : ''}" data-ex="${i}">${esc(x.name)}</button>`).join(' ')}</p>
        ${s.ex != null ? (() => { const x = CASE_EX[s.ex]; return `<p class="sub">要做的事：${esc(x.task)}</p><table class="items"><tr><th></th><th>给什么输入</th><th>期望什么输出（从哪里知道）</th></tr>${KINDS3.map(([k, l]) => `<tr><th>${l}</th><td>${esc(x.rows[k].in)}</td><td>${esc(x.rows[k].out)}</td></tr>`).join('')}</table><p><button class="small" data-fill="${s.ex}">照这一组填进上面的表</button> <span class="sub">${full ? '（会覆盖已填的内容）' : ''}</span></p>`; })() : '<p class="sub">点一组看看：每条都写明期望值从哪里来，而不是让程序自己算。</p>'}</details>`);
    }
    onInput(e) { const t = e.target; if (t.dataset.task !== undefined) this.set({ task: t.value }, { redraw: false }); if (t.dataset.r) { const rows = this.s.rows; rows[t.dataset.r][t.dataset.f] = t.value; this.set({ rows }, { redraw: false }); } }
    onChange() { this.render(); }
    onClick(e) {
      if (e.target.dataset.ex !== undefined) return this.set({ ex: +e.target.dataset.ex });
      if (e.target.dataset.fill !== undefined) { const x = CASE_EX[+e.target.dataset.fill]; return this.set({ task: x.task, rows: JSON.parse(JSON.stringify(x.rows)) }); }
      if (e.target.dataset.export !== undefined) { const s = this.s; download('三条测试用例.md', `# 三条测试用例\n\n要做的事：${s.task}\n\n${KINDS3.map(([k, l]) => `## ${l}\n- 输入：${s.rows[k].in}\n- 期望输出：${s.rows[k].out}`).join('\n\n')}\n`); } }
  }
  register('w12-cases', Cases);

  /* ================= D13 属性测试与模糊测试 ================= */
  class Props extends Lab {
    get tabKeys() { return [['prop', '属性测试（tile-grid）'], ['fuzz', '模糊测试（mini-fuzz）'], ['rec', 'B 线检查点④⑤']].map((x) => x[0]); }
    get activeStep() { return Math.max(0, this.tabKeys.indexOf(this.s.tab)); }
    onStep(i) { this.set({ tab: this.tabKeys[i] }); }
    defaults() { return { tab: 'prop', variant: 'correct', n: 100, seed: 1, ran: false, fseed: 1, fn: 1000 }; }
    render() {
      const s = this.s; const tabs = [['prop', '属性测试（tile-grid）'], ['fuzz', '模糊测试（mini-fuzz）'], ['rec', 'B 线检查点④⑤']];
      let body = '';
      if (s.tab === 'prop') {
        const r = s.ran ? { count: L.check(s.variant, 'count', { seed: s.seed, n: s.n }), area: L.check(s.variant, 'area', { seed: s.seed, n: s.n }) } : null;
        const ex = L.tiles(5, 3, 2, s.variant);
        body = `<div class="w12-two"><section><h4>先手算：W=5、H=3、t=2 ${tier('实际计算')}</h4>
          <table class="items"><tr><th>块</th><th>x</th><th>y</th><th>宽 w</th><th>高 h</th><th>w·h</th></tr>${ex.map(([x, y, w, h], i) => `<tr><td>${i + 1}</td><td>${x}</td><td>${y}</td><td>${w}</td><td>${h}</td><td>${w * h}</td></tr>`).join('')}<tr><th colspan="5">合计</th><th>${ex.reduce((a, [, , w, h]) => a + w * h, 0)}（应为 15）</th></tr></table>
          <p class="w12-formula">两条性质：块数 ＝ ⌈W/t⌉·⌈H/t⌉；面积之和 ＝ W·H。对一切输入都该成立。</p>
          <p>被测${term('函数')}的写法 <select data-k="variant">${Object.entries({ correct: '正确写法（扩充部分乙二）', 'edge-width-t': '错误一：边缘宽度写死为 t', 'drop-partial': '错误二：丢掉边缘不满一块的小块', 'swap-wh': '错误三：宽高写反' }).map(([k, l]) => `<option value="${k}" ${s.variant === k ? 'selected' : ''}>${l}</option>`).join('')}</select> ${s.variant === 'correct' || s.variant === 'edge-width-t' ? '' : tier('教学构造')}</p>
          <p>随机生成 <select data-k="n"><option ${s.n === 100 ? 'selected' : ''}>100</option><option ${s.n === 1000 ? 'selected' : ''}>1000</option></select> 组　种子 <input type="number" value="${s.seed}" data-k="seed" size="4"> <button data-run>生成并检验</button></p></section>
          <section><h4>结果</h4>${!r ? '<p class="sub">点"生成并检验"。</p>' : ['count', 'area'].map((p) => { const x = r[p]; return `<div class="w12-card2"><b>${esc(L.PROPS[p].label)}</b>：${x.failing ? `<span class="nil">在第 ${x.passed + 1} 组失败</span>` : `<span class="ok">${x.passed}/${x.total} 组全部通过</span>`}
            ${x.failing ? `<p>最初的反例 W=${x.failing.W}、H=${x.failing.H}、t=${x.failing.t}，一步步缩小：</p><ol class="w12-shrink">${x.steps.map((st) => `<li>W=${st.W}，H=${st.H}，t=${st.t}</li>`).join('')}</ol><p>最简反例 <b>W=${x.shrunk.W}、H=${x.shrunk.H}、t=${x.shrunk.t}</b>：左边 ${x.sides.lhs}，右边 ${x.sides.rhs}。把它抄到左边的手算表里核一遍。</p>` : ''}</div>`; }).join('') + `
            <p class="sub">页面的缩小用贪心法（依次试着减半、减一）。用扩充部分乙二的 Python 代码实际跑 Hypothesis（2026-12-02），"边缘宽写死为 t"同样缩到 W=1、H=1、t=2；原样运行时大输入会超时，见回改清单。</p>`}</section></div>`;
      } else if (s.tab === 'fuzz') {
        const seedText = JSON.stringify(D.iiifInfo['jp-kyoto-RB00000128'], null, 1);
        const r = this._fz;
        body = `<div class="w12-two"><section><h4>被测的${term('JSON')}解析器 ${tier('教学构造', '预置解析器与它的缺陷')}</h4>
          ${srcBox('解析器的写法（页面内实际运行的就是这一段）', L.parseInfo.toString(), { open: false })}
          <p>这个解析器有两种走法（程序里的${term('分支', '分支', '程序')}）：格式不对就报"格式错误"；格式对就算出每行有几块。缺陷：${esc(L.DEFECT)}。</p>
          <p>初始输入：京都大学《日本国備図》的 info.json。变异 <select data-k="fn"><option ${s.fn === 200 ? 'selected' : ''}>200</option><option ${s.fn === 1000 ? 'selected' : ''}>1000</option></select> 次　种子 <input type="number" value="${s.fseed}" data-k="fseed" size="4"> <button data-fuzz>开始</button></p>
          ${srcBox('初始输入', seedText)}</section>
          <section><h4>结果 ${tier('实际计算')}</h4>${!r ? '<p class="sub">点"开始"。</p>' : `<p>格式错误（期望的报错）<b>${r.counts.format}</b>　解析成功 <b>${r.counts.ok}</b>　<span class="nil">崩溃 <b>${r.counts.crash}</b></span></p>
            ${r.crashes.slice(0, 6).map((c, i) => `<div class="w12-card2"><b>崩溃 ${i + 1}</b>（第 ${c.index + 1} 次变异）：${esc(c.error.name)}：${esc(c.error.message)} <button class="small" data-dl="${i}">下载这个输入</button> <button class="small" data-re="${i}">重现</button><pre class="srcbox">${esc(c.input.slice(0, 400))}</pre></div>`).join('')}
            <p class="sub">大多数变异被"格式错误"正常拒绝；少数让程序崩溃，被保存下来。下载的输入交给同一个解析器即可重现——它就是下一条回归测试。真正的模糊测试工具（atheris、libFuzzer）靠覆盖率引导，这里只是随机变异。</p>`}
            <div data-reout></div></section></div>`;
      } else {
        body = `${castTabs([{ label: 'B 线④：属性测试', html: cpCast(4, '属性测试') }, { label: 'B 线⑤：模糊测试', html: cpCast(5, '模糊测试') }])}<p class="sub">进阶：变异测试见 D24；正则耗时见 D03 进阶。</p>`;
      }
      this.out(`${body}`);
    }
    onChange(e) { const k = e.target.dataset.k; if (k === 'variant') this.set({ variant: e.target.value, ran: false }); if (k === 'n' || k === 'fn') this.set({ [k]: +e.target.value, ran: false }); if (k === 'seed' || k === 'fseed') this.set({ [k]: Math.max(1, +e.target.value || 1), ran: false }); }
    onClick(e) {
      const t = e.target;
      if (t.dataset.tab) this.set({ tab: t.dataset.tab });
      if (t.dataset.run !== undefined) this.set({ ran: true });
      if (t.dataset.fuzz !== undefined) { this._fz = L.run(JSON.stringify(D.iiifInfo['jp-kyoto-RB00000128'], null, 1), { seed: this.s.fseed, n: this.s.fn }); this.render(); }
      if (t.dataset.dl !== undefined) download(`crash-${t.dataset.dl}.json`, this._fz.crashes[+t.dataset.dl].input, 'application/json');
      if (t.dataset.re !== undefined) { const c = this._fz.crashes[+t.dataset.re]; let msg; try { L.parseInfo(c.input); msg = '没有崩溃（与记录不符）'; } catch (er) { msg = `重现：${er.name}：${er.message}`; } this.querySelector('[data-reout]').innerHTML = `<p class="nil">${esc(msg)}</p>`; }
    }
  }
  register('w12-props', Props);

  /* ================= D20 使用说明中的代码部分 ================= */
  class Decl extends Lab {
    defaults() { return { tests: true, att: [] }; }
    render() {
      const s = this.s; const input = { ...D.declaration, attachments: s.att };
      const d = L.draft(input, { include: { tests: s.tests } });
      this.out(`<div class="w12-two"><section><h4>勾选 ${tier('实际计算')}</h4>
        <p><label><input type="checkbox" data-t ${s.tests ? 'checked' : ''}> 我写了测试，而且全部通过</label></p>
        <p>随附材料（默认都不附）：<br>${[['prompts', '附件一：关键提示'], ['commits', '附件二：提交历史'], ['tests', '附件三：测试与运行日志']].map(([k, l]) => `<label><input type="checkbox" data-att="${k}" ${s.att.includes(k) ? 'checked' : ''}> ${l}</label>`).join('<br>')}</p>
        <p class="sub">输入取自 tiny-tiles-demo 的真实记录（R-10）：工具与模型版本、五次提交（${esc((D.declaration.commits || []).join('；'))}）、测试结果。${tier('预存回放')}</p></section>
        <section><h4>草稿</h4><blockquote class="w12-decl">${esc(d.text)}</blockquote>${d.hints.map((h) => `<p class="warn">${esc(h)}</p>`).join('')}
        <p><button class="small" data-exp>导出（不含 Key）</button></p></section></div>`);
    }
    onChange(e) { const t = e.target; if (t.dataset.t !== undefined) this.set({ tests: t.checked }); if (t.dataset.att) { const a = new Set(this.s.att); t.checked ? a.add(t.dataset.att) : a.delete(t.dataset.att); this.set({ att: ['prompts', 'commits', 'tests'].filter((k) => a.has(k)) }); } }
    onClick(e) { if (e.target.dataset.exp !== undefined) download('使用说明_代码部分.json', JSON.stringify(L.exportDraft({ ...D.declaration, attachments: this.s.att }, { include: { tests: this.s.tests } }), null, 1), 'application/json'); }
  }
  register('w12-decl', Decl);

  /* ================= D21 词语页 ================= */
  class Words extends Lab {
    get noShell() { return true; }
    defaults() { return { q: '', only: 'all' }; }
    render() {
      const s = this.s; const q = s.q.trim();
      const list = TERMS.filter((t) => (s.only === 'all' || (s.only === 'A' && t.level === 'A') || (s.only === 'poly' && t.senses?.length) || (s.only === 'prod' && t.level === '产品名')) && (!q || JSON.stringify([t.word, t.lecture, t.gloss_long, t.names]).includes(q)));
      const card = (t) => `<div class="w12-word" id="w-${esc(t.term_id)}"><h4>${esc(t.word)} <span class="sub">${esc(t.level)}${t.group ? '｜甲〇' + esc(t.group.split('、')[0]) : ''}</span></h4>
        ${t.names ? `<p>${esc(t.names)}</p>` : ''}
        ${t.lecture.map((l) => `<p><span class="sub">讲义 ${esc(l.section)}：</span>${esc(l.gloss_short)}</p>`).join('')}
        ${t.gloss_long ? `<p><span class="sub">甲〇：</span>${esc(t.gloss_long)}</p>` : ''}${t.seen_in_demo ? `<p class="sub">演示时在哪里看到：${esc(t.seen_in_demo)}</p>` : ''}
        ${t.senses ? `<p class="w12-poly">${t.senses.map((x) => `<span><b>${esc(x.sense_id)}</b>：${esc(x.gloss)}${x.used ? '' : '（本讲不用）'}${x.source === '待回写甲〇' ? '（待回写甲〇）' : ''}</span>`).join('<br>')}</p>` : ''}
        ${t.concept ? `<p class="sub">见概念页"${esc(t.concept)}"。</p>` : ''}
        ${t.anchors.length ? `<p class="sub">看见锚点：${t.anchors.map((a) => `<a href="#${esc(a.page)}">${esc(a.page)}</a> ${esc(a.atom)}${a.sense ? '（' + esc(a.sense) + '）' : ''}：${esc(a.where)}${a.status === 'planned' ? '【待课前录制】' : ''}`).join('；')}</p>` : ''}</div>`;
      const mine = unknown.get();
      this.out(`<p><input type="search" data-q value="${esc(s.q)}" placeholder="搜索词或释义" size="24"> ${[['all', '全部'], ['A', 'A 级'], ['poly', '同词异义'], ['prod', '产品名']].map(([k, l]) => `<label><input type="radio" name="only" value="${k}" ${s.only === k ? 'checked' : ''}> ${l}</label>`).join(' ')} <span class="sub">${list.length} 条｜释义取自讲义"本节用词"与扩充部分甲〇（同一份 terms.json）</span> ${tier('静态')}</p>
        <div class="w12-words-grid">${list.map(card).join('')}</div>
        <h4>我不懂的词（${mine.length}）</h4><p>${mine.map((m) => esc(m.word)).join('、') || '<span class="sub">在任何一页的浮注里点"我还是不懂这个词"，会记在这里。</span>'}</p>
        <p><input data-add placeholder="补一个词" size="12"> <button class="small" data-addb>登记</button> <button class="small" data-exp>导出给教师</button></p>`);
    }
    onInput(e) { if (e.target.dataset.q !== undefined) { this.s.q = e.target.value; clearTimeout(this._t); this._t = setTimeout(() => this.set({ q: e.target.value }), 250); } }
    onChange(e) { if (e.target.name === 'only') this.set({ only: e.target.value }); }
    onClick(e) {
      if (e.target.dataset.addb !== undefined) { const v = this.querySelector('[data-add]').value.trim(); if (v) { unknown.add(v, 'D21'); this.render(); } }
      if (e.target.dataset.exp !== undefined) download('我不懂的词.md', '# 我不懂的词\n\n' + unknown.get().map((m) => `- ${m.word}（${m.page || ''}，${m.at}）`).join('\n') + '\n');
    }
  }
  register('w12-words', Words);

  /* ================= D29 贯穿：一个小工具的六个检查点 ================= */
  class Thru extends Lab {
    get noShell() { return true; }
    defaults() { return { at: 0 }; }
    render() {
      const s = this.s; const cps = S.checkpoints; const r = Through.get(); const cp = cps[s.at];
      const recId = 'R-10'; const m = recMeta(recId);
      this.out(`<p class="flow-question">${esc(this.page().question || '')}</p><div class="w12-thru"><aside>
        ${cps.map((c, i) => `<button class="${i === s.at ? 'on' : ''}" data-at="${i}">${esc(c.id)} ${esc(c.name)}${r.mine['cp' + i] ? ' ✓' : ''}</button>`).join('')}
        <p class="w12-thru-tools"><button class="small" data-exp>导出 Markdown</button> <button class="small" data-expj>导出 JSON</button> <label class="small pack-btn">恢复<input type="file" accept=".json" data-imp hidden></label></p><details><summary class="sub">需求原文（B 线，教师 12-02 定稿）</summary><blockquote>${esc(S.b_line_requirement)}</blockquote></details><p class="sub" data-msg></p></aside>
        <section><h4>${esc(cp.id)} ${esc(cp.name)}：${esc(cp.what)}</h4>
        <p class="sub">讲解页：${cp.pages.map((p) => `<a href="#${p}">${p} ${esc(pageById(p)?.title || '')}</a>`).join('　')}</p>
        <h4>tiny-tiles-demo 在这一步</h4>${cpCast(s.at + 1, cp.name)}
        <h4>换成我的那件事 ${tier('实际计算', '存在本浏览器')}</h4><textarea rows="5" data-cp="${s.at}" placeholder="这一步你要做什么？用什么工具？怎样知道做对了？">${esc(r.mine['cp' + s.at] || '')}</textarea>
        <p class="sub">之后若另做引文核对器，作为第二条线放在这里；也可以按这六步自己做一个小程序，或复现一个小工具。</p></section></div>`);
    }
    onClick(e) {
      const t = e.target;
      if (t.dataset.at !== undefined) this.set({ at: +t.dataset.at });
      if (t.dataset.exp !== undefined) { const r = Through.get(); download('贯穿记录.md', `# 一个小工具的六个检查点\n\n${S.checkpoints.map((c, i) => `## ${c.id} ${c.name}\n\n${r.mine['cp' + i] || '（未填）'}`).join('\n\n')}\n\n## 五个阶段（D00 第四列）\n\n${S.lifecycle.stages.map((st, i) => `- ${st}：${r.mine['stage' + i] || ''}`).join('\n')}\n`); }
      if (t.dataset.expj !== undefined) download('w12-贯穿记录.json', Through.exportJson(), 'application/json');
    }
    onInput(e) { if (e.target.dataset.cp !== undefined) { const r = Through.get(); r.mine['cp' + e.target.dataset.cp] = e.target.value; Through.save(r); } }
    async onChange(e) {
      if (e.target.dataset.imp !== undefined && e.target.files[0]) {
        const msg = this.querySelector('[data-msg]');
        try { Through.importJson(await e.target.files[0].text()); this.render(); } catch (er) { msg.textContent = '未恢复，原记录保留：' + er.message; }
        e.target.value = '';
      }
    }
  }
  register('w12-thru', Thru);

  /* ================= 依赖录制的页：页表内容＋已有的静态材料＋录制槽 ================= */
  const EXTRA = {
    D05: () => srcBox('dezoomify-rs 的 AGENTS.md（562e87e，英文原文）', D.dezoomify.files['AGENTS.md'], { open: true }) + `<p class="sub">给智能体的两句需求（教师 12-02 定稿）：${esc(S.b_line_requirement)}</p>`,
    D06: () => `<w12-cast rec="R-04" track='[{"line_match":"Cargo.lock","kind":"term","atom":"锁文件"},{"line_match":"cargo build","kind":"term","atom":"构建"}]'></w12-cast>` + srcBox('dezoomify-rs 的 Cargo.toml（562e87e）', D.dezoomify.cargoToml) + srcBox('Cargo.lock 开头', D.dezoomify.cargoLock.split('\n').slice(0, 40).join('\n')),
    D09: () => `<w12-cast rec="R-09" track='[{"line_match":"E0004","kind":"term","atom":"类型"},{"line_match":"Checking","kind":"term","atom":"编译","sense_id":"译成可执行文件"}]'></w12-cast><p class="sub">方案写的是 src/errors.rs 的错误枚举；那里的 ZoomError 由宏生成、没有穷尽匹配，改在 download_state.rs 的 WorkError 上；讲义 3.4 已据此改写。</p>`,
    D16: () => srcBox('dezoomify-rs 的 live-compat.yml（562e87e）', D.dezoomify.files['live-compat.yml'], { open: true }) + `<p class="sub">看三处：每周一定时运行（cron）；失败不阻止合并（continue-on-error）；用${term('环境变量')} DEZOOMIFY_LIVE_TESTS 打开联网测试。</p>`,
    D17: () => `${recShot('R-10', 'R-10_pr1.png', '拉取请求 #1：已合并、三项检查通过，下面是补录的评审意见（2026-12-03 截图）')}${recShot('R-10', 'R-10_actions.png', 'Actions 页：三次运行全部通过')}`,
    D18: () => srcBox('dezoomify-rs 的 optimized-builds.yml（562e87e）', D.dezoomify.files['optimized-builds.yml'], { open: true }),
  };
  class Page extends Lab {
    render() {
      const p = this.page(); const CP = '①②③④⑤⑥';
      const extraHas = (r) => EXTRA[p.id] && EXTRA[p.id].toString().includes(`"${r}"`);
      const items = [...new Set(p.recordings || [])].map((r) => { const id = r.split(/[ （]/)[0]; const c = r.match(/[①-⑥]/); return { id, n: c ? CP.indexOf(c[0]) + 1 : 0 }; })
        .filter((x) => /^R-\d\d$/.test(x.id) && !extraHas(x.id));
      const isDone = (r) => { const id = r.split(/[ （]/)[0]; const c = r.match(/[①-⑥]/); const n = c ? CP.indexOf(c[0]) + 1 : 0; const m = recMeta(id); return m.status !== 'pending' && (!n || (m.files && m.files[`R-10_cp${n}.cast`])); };
      this.out(`<div class="w12-two"><section>
        <p>${(p.nature || []).map((n) => tier(n.tier, n.what) + ' ' + esc(n.what)).join('　')}</p>
        <p class="sub">依据：${esc(p.lesson_evidence)}</p>${EXTRA[p.id] ? EXTRA[p.id]() : ''}</section>
        <section>${items.length ? items.map((x) => x.id === 'R-10' && x.n ? cpCast(x.n) : recMeta(x.id).status === 'pending' ? pending(x.id) : `<w12-cast rec="${x.id}"></w12-cast>`).join('') : (EXTRA[p.id] ? '' : '<p class="sub">本页不需要录制。</p>')}
        ${(p.missing || []).filter((r) => !isDone(r)).length ? `<p class="sub">缺：${esc(p.missing.filter((r) => !isDone(r)).join('；'))}</p>` : ''}</section></div>`);
    }
  }
  register('w12-page', Page);
})();
