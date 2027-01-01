/* 第十二周 D08 与录制页 · 候选，未经教师确认 */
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
