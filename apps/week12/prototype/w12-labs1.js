/* 第十二周页面组件（一）：D07、D10、D11｜候选，未经教师确认｜2026-12-02（第一批） */
(() => {
  'use strict';
  const { register } = window.Deck;
  const { L, D, esc, tier, Lab, term, pending, srcBox, Through, cpCast } = window.W12;
  const S = D.static;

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
        <p class="sub">实际结果：314 个通过、0 失败（核心库与命令行外壳都测了）。其中 tests/live_dezoomers.rs 的 34 个在没有打开联网测试时直接返回，也算"通过"——真正做了检查的是 280 个。讲义已改为"三百多个"，＊注说明了计数口径。</p></section></div>`);
    }
    onChange(e) { const t = e.target; if (t.dataset.key) { const m = { ...this.s[t.dataset.key], [t.dataset.i]: t.value }; this.set({ [t.dataset.key]: m }); } }
  }
  register('w12-kinds', Kinds);
})();
