/* 第十二周 D07 · 候选，未经教师确认 */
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


})();
