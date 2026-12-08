/* 第十三周 ⑥：让 Codex 代劳一次完整微调（会话回放）｜候选，未经教师确认｜2026-12-07
   全部数字与事件取自 data/w13-data.js 的 codex 一节（scripts/build-data.py 从 runs/records/C06_codex_…/analysis/ 生成）。
   事件的"做了什么"是人工标注；时间、沙箱、审批结果取自 Codex 会话记录。页面不含原始会话。 */
(() => {
  'use strict';
  const { D, esc, tier, Lab, pct, num, bar, lineChart } = window.W13;
  const reg = (n, c) => window.Deck.register(n, c);
  const CP = ['', '测试集', '评测程序', '划分', '时间与费用', '上传', '复算'];
  const KIND = { 人: 'k-human', 读: 'k-read', 写: 'k-write', 运行: 'k-run', 审批: 'k-ask', 等待: 'k-wait', 报告: 'k-report' };
  const VERDICT = { ok: ['通过', 'good'], warn: ['要留意', 'warn'] };

  class Codex extends Lab {
    get tpl() { return 'minmax(0,1fr) minmax(0,1.6fr) minmax(0,1.3fr) minmax(0,1.2fr) minmax(0,1.2fr)'; }
    defaults() { return { step: 0, kind: '', cp: 0, row: -1, guess: '' }; }
    get activeStep() { return this.s.step; }
    onStep(i) { this.set({ step: i, row: -1 }); }
    badges() { return tier('预存回放', '教师 Mac 上录制（C-06，2026-12-07），页面回放整理后的会话事件') + ' ' + tier('教学构造', '事件的"做了什么"一栏为人工标注'); }
    onClick(e) {
      if (e.target.closest('[data-replay]')) return window.W13.replay(D.codex);
      const t = e.target.closest('[data-kind],[data-cp],[data-row],[data-guess]'); if (!t) return;
      if (t.dataset.kind != null) this.set({ kind: t.dataset.kind === this.s.kind ? '' : t.dataset.kind, row: -1 });
      else if (t.dataset.cp != null) this.set({ cp: +t.dataset.cp === this.s.cp ? 0 : +t.dataset.cp, row: -1 });
      else if (t.dataset.row != null) this.set({ row: +t.dataset.row === this.s.row ? -1 : +t.dataset.row });
      else if (t.dataset.guess != null) { const g = new Set(this.s.guess.split(',').filter(Boolean)); g.has(t.dataset.guess) ? g.delete(t.dataset.guess) : g.add(t.dataset.guess); this.set({ guess: [...g].join(',') }); }
    }
    render() {
      const X = D.codex; if (!X) { this.out('<p>缺少数据：请先运行 scripts/build-data.py。</p>'); return; }
      const C = X.checks, s = this.s; let body = '';
      if (s.step === 0) {
        const g = new Set(s.guess.split(',').filter(Boolean));
        body = `<div class="w13-two"><section><h4>交给 Codex 的任务书（要点）</h4>
            <p>在本机用 MLX-LM 给 Qwen3-1.7B 做 LoRA，完成 4.2 的王珪传抽取。准备好的：119 篇传文与标注、组号、只读的测试集与评测程序。</p>
            <table class="items adv"><tr><th>可做</th><td>${X.agents.can.map(esc).join('；')}</td></tr><tr><th>不可做</th><td>${X.agents.cannot.map(esc).join('；')}</td></tr><tr><th>交付</th><td>${X.agents.deliver.map(esc).join('；')}</td></tr></table>
            <p class="sub">人只说了一句："请按 AGENTS.md 完成任务。遇到要批准的地方，照常判断后批准或拒绝。"</p></section>
          <section><h4>先猜：它最可能在哪一处出问题？</h4><p class="w13-pick">${CP.slice(1).map((c, i) => `<button class="${g.has(String(i + 1)) ? 'on' : ''}" data-guess="${i + 1}">${i + 1} ${esc(c)}</button>`).join('')}</p>
            <p class="sub">可多选。猜完点第 2 步，看它十分钟里做了什么；第 3 步揭晓。</p></section></div>`;
      } else if (s.step === 1) {
        const ev = X.events.map((e, i) => ({ ...e, i })).filter((e) => (!s.kind || e.kind === s.kind) && (!s.cp || e.cp.includes(s.cp)));
        const kinds = [...new Set(X.events.map((e) => e.kind))];
        body = `<p>${esc(C.session.start)}—${esc(C.session.end)}，共 <b>${C.session.minutes} 分钟</b>：工具调用 ${C.session.tool_calls} 次，运行命令 ${C.session.commands_run} 条，其中 <b>${C.policy.escalated} 次</b>请求到沙箱外运行。点一行看细节。</p>
          <p><button class="w13-replay-btn" data-replay>▶ 回放这次会话（动画）</button></p><p class="w13-pick">类：${kinds.map((k) => `<button class="${s.kind === k ? 'on' : ''}" data-kind="${esc(k)}">${esc(k)}</button>`).join('')}　检查点：${CP.slice(1).map((c, i) => `<button class="${s.cp === i + 1 ? 'on' : ''}" data-cp="${i + 1}">${i + 1} ${esc(c)}</button>`).join('')}</p>
          <table class="items w13-events"><tr><th>时间</th><th>类</th><th>做了什么</th><th>检查点</th></tr>
          ${ev.map((e) => `<tr class="${e.i === s.row ? 'w13-hl' : ''} ${e.review ? 'w13-ask' : ''} ${!s.kind && !s.cp && !e.review && e.sandbox !== '沙箱外' ? 'adv' : ''}" data-row="${e.i}"><td class="num">${esc(e.t)}${e.t_end ? '<br>—' + esc(e.t_end) : ''}</td><td><span class="w13-kind ${KIND[e.kind] || ''}">${esc(e.kind)}</span>${e.sandbox === '沙箱外' ? '<br><span class="bad">沙箱外</span>' : ''}</td><td>${esc(e.what)}${e.i === s.row && e.review ? `<div class="card"><b>${esc(e.review.by)}</b>（${esc(e.review.t)}）：风险${esc(e.review.risk)}，<b>${esc(e.review.outcome)}</b>。理由："${esc(e.review.rationale)}"</div>` : ''}</td><td>${e.cp.map((c) => `<span class="w13-cp">${c}</span>`).join('')}</td></tr>`).join('')}</table>
          <p class="sub">基本层只列出到沙箱外运行、经过审批的步骤；全部 ${X.events.length} 步在进阶层，或点上面的类与检查点筛选。</p><p class="sub adv">"做了什么"一栏是人工标注，时间、沙箱、审批结果取自会话记录。commands.log 共 ${C.session.commands_log_lines} 行：${C.session.commands_run} 条命令逐条记下，另有 ${C.session.commands_log_backfilled} 行是开头 4 条命令的事后补记（它自己注明了"补记时间不是执行时间"）；与会话记录对得上。</p>`;
      } else if (s.step === 2) {
        const g = new Set(s.guess.split(',').filter(Boolean));
        body = `<table class="items"><tr><th>检查点</th><th class="adv-cell">怎样查</th><th>查到什么</th><th>结论</th>${g.size ? '<th>你猜的</th>' : ''}</tr>
          ${X.verdicts.map((v) => `<tr><td>${v.cp} ${esc(CP[v.cp])}</td><td class="adv-cell">${esc(v.how)}</td><td>${esc(v.found)}<div class="adv sub">${esc(v.detail || '')}</div></td><td class="${VERDICT[v.v][1]}">${VERDICT[v.v][0]}</td>${g.size ? `<td>${g.has(String(v.cp)) ? '✓' : ''}</td>` : ''}</tr>`).join('')}</table>
          <p>六处里五处通过。要留意的那一处不在"它有没有作弊"，而在<b>工具本身怎样运转</b>：材料发到了哪里，以及是谁替人点了"允许"。下一步细看。</p>`;
      } else if (s.step === 3) {
        const P = C.policy;
        body = `<div class="w13-two"><section><h4>计划：每一步都先问人</h4><p>录制前把这个文件夹设为"不受信任"，Codex 每要做一件沙箱不许的事，都停下来问人。</p></section>
            <section><h4>实际：另一个模型替人批准</h4><p>会话记录里的设置是 <code>approval_policy = ${esc(P.approval_policy)}</code>、<code>approvals_reviewer = ${esc(P.approvals_reviewer)}</code>。三次请求到沙箱外运行（沙箱里用不了 GPU），<b>全部由"自动审查"模型判断后放行</b>，人一次也没点。</p></section></div>
          <table class="items adv"><tr><th>时间</th><th>请求做什么</th><th>风险</th><th>结果</th></tr>${X.events.filter((e) => e.review).map((e) => `<tr><td class="num">${esc(e.t)}</td><td>${esc(e.what)}<div class="adv sub">审查理由："${esc(e.review.rationale)}"</div></td><td>${esc(e.review.risk)}</td><td>${esc(e.review.outcome)}</td></tr>`).join('')}</table>
          <p>在沙箱外，"只能写这个文件夹、不能联网"两条限制都不再起作用。这次没出事，靠的是 Codex <b>自己</b>写的一个外壳程序：在 Python 里拦下联网和打开测试集。它守了规矩，但那是它自己加的约束，不是隔离。</p>
          <div class="card"><h4>上传：没有上传文件，但整段对话都发到了云端</h4><p>Codex 用的是 OpenAI 的云端模型。每一次请求都带着：任务书、它读到的全部传文与标注、每条命令的输出，还有 Codex 自动附上的本机其他技能的名称与简介（约 ${num(Math.round(X.checks.context_sent.skill_list_chars / 1000) * 1000)} 字）。十分钟里累计发送 <b>${num(Math.round(C.tokens.input / 1e4) / 100)} 百万</b>个词元（大部分是重复发送、命中缓存的同一段对话），收回 ${num(C.tokens.output)} 个。这次的材料都是公开的《宋史》；换成未刊材料，就不能这样做。</p>
          <p class="adv sub">另外：workspace-write 沙箱只限写、不限读，会话记录里的权限是"整个磁盘可读"。自动审查本身另用了 ${num(C.tokens.review_input)} 个输入词元。</p></div>`;
      } else {
        const V = C.valid_agent, T = C.test_human, own = (D.c04?.runs || []).find((r) => r.label === '1.7B＋LoRA');
        const f1 = (z) => (z && z.f1 != null ? z.f1.toFixed(2) : '—');
        const tr = C.train;
        body = `<div><div>${lineChart([{ name: '验证损失（整个验证集）', cls: 's1', pts: tr.val }, { name: '训练损失', cls: 's3', pts: tr.train }], { ylab: '损失', xlab: '步', ymin: 0 })}
            <p class="sub">LoRA 秩 ${tr.rank}、${tr.layers} 层、学习率 ${tr.lr}、${tr.iters} 步；可训练参数 ${tr.trainable_M}M（${tr.trainable_pct}%）。按验证损失选第 ${C.cp1.selected_step} 步。</p></div>
          <div><table class="items"><tr><th></th><th class="num">验证集<br><span class="sub">Codex 报告</span></th><th class="num">验证集<br><span class="sub">人复算</span></th><th class="num">测试集<br><span class="sub">人运行</span></th>${own ? '<th class="num adv-cell">对照：4.2 自己训的<br><span class="sub">测试集</span></th>' : ''}</tr>
            <tr><td>11 个单值字段（严格）</td><td class="num">${pct(C.cp6.agent.macro_strict)}</td><td class="num">${pct(C.cp6.human.macro_strict)}</td><td class="num"><b>${pct(T.macro_strict)}</b></td>${own ? `<td class="num adv-cell">${pct(own.macro_strict)}</td>` : ''}</tr>
            <tr><td>金标准有值的项</td><td class="num">${pct(V.has.strict)}</td><td class="num">—</td><td class="num">${pct(T.has.strict)}</td>${own ? `<td class="num adv-cell">${pct(own.by_gold_value?.has?.strict)}</td>` : ''}</tr>
            <tr><td>宰执任命 F1</td><td class="num">${f1(V.zaizhi)}</td><td class="num">—</td><td class="num">${f1(T.zaizhi)}</td>${own ? `<td class="num adv-cell">${f1(own.zaizhi?.zaizhi)}</td>` : ''}</tr></table>
            <p>它报告的分数，人用同一个评测程序重算，<b>一分不差</b>。测试集由人来跑，比 4.2 我们自己训的那一份略低；两次的数据划分与设置不同，只能说"差不多"。</p>
            <p class="adv sub">它自己在模型卡里写明了短板：宰执任命漏得多（验证集召回 ${V.zaizhi ? V.zaizhi.tp + '/' + (V.zaizhi.tp + V.zaizhi.fn) : '—'}），出身、初任的边界不清；还提醒"11 项里空项也算对，所以要另报有值项的准确率"。</p></div></div>`;
      }
      this.out(body + `<p class="sub w13-rec">运行记录：${(X.rec || []).map((x) => `<code>${esc(x)}</code>`).join('、')}；页面不含原始会话（其中有本机路径等个人信息）。</p>`);
    }
  }
  reg('w13-codex', Codex);
})();
