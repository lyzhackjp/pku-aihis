/* 第十一周页面组件（四）：D03、D07、D09、D11、D14、D16、D20｜候选，未经教师确认｜2026-11-26（第二批） */
(() => {
  'use strict';
  const { esc, register, download } = window.Deck;
  const W = window.W11, { L, Mat, Through, Lab, needPack, answerCell, cardBox, sourceBox, runsFor } = W;
  const S = window.W11_STATIC, S2 = window.W11_STATIC2, EX = window.W11_EXAMPLES, PUB = window.W11_PUBLIC || {};
  const MARK = '〔原刊第(\\d+)页〕';
  const clone = (x) => JSON.parse(JSON.stringify(x));
  const sel = (attr, val, opts, blank = '（未选）') => `<select ${attr}><option value="">${blank}</option>${opts.map(([k, z]) => `<option value="${esc(k)}" ${val === k ? 'selected' : ''}>${esc(z)}</option>`).join('')}</select>`;
  const firstQuote = (t) => (L.extractQuotes(t)[0] || {}).text || '';
  /* ================= D11 文风：润色到哪里为止 ================= */
  // 回放保留完整回答；逐字比对只使用模型标出的润色正文。
  W.styleBody = (text) => text.split(/\n(?:\*\*主要(?:修改|改动)说明：\*\*|〔修改说明〕)/u)[0]
    .replace(/^(?:润色后的文字如下：|〔润色稿〕)\s*/u, '').replace(/\s*---\s*$/u, '')
    .replace(/〔原刊第\d+页〕/g, '').trim();
  class Style extends Lab {
    defaults() { return { src: 'li', run: '', own: '', ownRev: '', paste: '', rules: clone(S2.styleRules), off: {}, marks: {}, nr: { name: '', pattern: '' }, ex: { y3: { a: 30, b: 100000 }, y2: { a: 40, b: 100000 }, y: { a: 1100, b: 100000 } } }; }
    pair() {
      const s = this.s;
      if (s.src === 'own') return { original: s.own, revised: s.ownRev, from: '自己的段落对' };
      if (s.src === 'toy') { const p = EX['style.toy'].pairs[0]; return { original: p.original, revised: p.revised, from: '计数示例（教学构造）' }; }
      const id = s.src === 'li' ? 'li2023-p152-153' : 'jia-p3';
      const original = Mat.text(id).replace(/〔原刊第\d+页〕/g, '');
      const card = s.src === 'jia' ? 'S1J' : 'S1';
      const all = ['deepseek', 'kimi'].flatMap((p) => runsFor(card, p).map((r) => ({ ...r, p })));
      const run = all.find((r) => r.run_id === s.run) || all[0];
      return { original, revised: s.paste || (run ? W.styleBody(run.reply) : ''), from: s.paste ? '粘贴的润色稿（网页版或其他工具）' : run ? `${W.PRESET_LABEL[run.p]}｜${run.run_id}` : '', runs: all, card };
    }
    render() {
      const s = this.s, pr = this.pair(), rules = s.rules.filter((r) => !s.off[r.rule_id]);
      const d = pr.original && pr.revised ? L.styleDiff(pr.original, pr.revised, rules) : null;
      const b = d ? L.boundsCheck(pr.original, pr.revised) : null;
      const ops = d ? L.charDiff(pr.original, pr.revised) : [];
      const left = ops.map((o) => o.tag === 'equal' ? esc(o.a) : o.a ? `<del>${esc(o.a)}</del>` : '').join(''), right = ops.map((o) => o.tag === 'equal' ? esc(o.b) : o.b ? `<ins>${esc(o.b)}</ins>` : '').join('');
      const ch = ops.filter((o) => o.tag !== 'equal');
      const ex = L.excessWord(s.ex.y3, s.ex.y2, s.ex.y);
      const num = (k, f) => `<input type="number" data-ex="${k}|${f}" value="${s.ex[k][f]}" style="width:7em">`;
      this.out(`<p><b>段落</b> ${[['li', '教师 2023 年论文第 152—153 页（文风演示）'], ['jia', '练习材料甲第 3 段（对照）'], ['own', '自己的一段'], ['toy', '计数示例']].map(([k, z]) => `<label><input type="radio" name="stsrc" value="${k}" ${s.src === k ? 'checked' : ''}> ${z}</label>`).join(' ')}</p>
        ${s.src === 'own' ? `<div class="w11-two"><label>原段<textarea data-own rows="4">${esc(s.own)}</textarea></label><label>润色稿<textarea data-ownrev rows="4">${esc(s.ownRev)}</textarea></label></div>` : ''}
        ${s.src === 'li' || s.src === 'jia' ? `<details ${pr.revised ? '' : 'open'}><summary>润色稿来源：${esc(pr.from || '尚无')}</summary>${cardBox(pr.card)}<div class="w9-cols">${['deepseek', 'kimi'].map((p) => `<section class="w9-col">${answerCell(pr.card, p).html}</section>`).join('')}</div>${(pr.runs || []).length > 1 ? `<p>比对哪一次：${sel('data-style-run', s.run, pr.runs.map((r) => [r.run_id, `${W.PRESET_LABEL[r.p]}｜${r.run_id}`]), '（第一条）')}</p>` : ''}
          <p class="sub">${s.src === 'li' ? '对读 S1_kimi_1 的“之嫌”和原段的“之虞”。作者是在说这种做法有风险，还是在评价大谷的论述已有此嫌疑？' : '对读 S1J 两份润色稿，检查引号里的“於”“發”“與”“關”是否保留了原文字形。'}</p>
          <p><label>或粘贴一份润色稿（网页版等；只存本浏览器）<textarea data-paste rows="3">${esc(s.paste)}</textarea></label></p>
          ${s.src === 'li' ? `<details><summary>"只列问题"（S2）</summary>${cardBox('S2')}${['deepseek', 'kimi'].map((p) => answerCell('S2', p).html).join('')}</details>` : ''}</details>` : ''}
        ${!pr.original ? '<p class="nil">缺原段。</p>' : !pr.revised ? `<div class="srcbox">${esc(pr.original)}</div><p class="w11-pending">载入本机材料包或粘贴润色稿后，可逐处比对原句和改句。</p>` : `
        <div class="w11-two"><section><h4>原段</h4><div class="srcbox w11-diff">${left}</div></section><section><h4>润色稿 <span class="sub">${esc(pr.from)}</span></h4><div class="srcbox w11-diff">${right}</div></section></div>
        <div class="w11-two"><section><h4>四条界线 ${W.nat.calc}</h4>
          <table class="items">${S2.bounds.map(([k, what]) => `<tr><td><b>${esc(k)}</b></td><td class="sub">${esc(what)}</td></tr>`).join('')}</table>
          <ul><li>限定语减少：${b.lostHedges.map((h) => `"${esc(h.word)}" ${h.before}→${h.after}`).join('；') || '无'}</li><li>引号词语减少（不碰原文）：${b.lostQuotes.map((q) => `“${esc(q.term)}” ${q.before}→${q.after}`).join('；') || '无'}</li><li>泛化归属新增（泛称＋注意到、认为等）：${b.newGeneric.map((g) => `"${esc(g.word)}" ${g.before}→${g.after}`).join('；') || '无'}</li></ul>
          <p class="sub">规则只能提示；"改了意思"要回原段逐处读。讲义要看的三处：有保留的判断（"有过度强调……之虞""试图"）是否被改强；"国体"与引号是否被改动；"大谷注意到""大谷试图"一类归属是否被泛化。</p></section>
        <section><h4>规则计数（每百字）${W.nat.calc}</h4><table class="items"><tr><th></th><th>现象</th><th>原段</th><th>润色稿</th><th>差</th></tr>
          ${s.rules.map((r) => { const on = !s.off[r.rule_id], o = d.original.counts[r.rule_id], v = d.revised.counts[r.rule_id]; return `<tr><td><input type="checkbox" data-rule="${esc(r.rule_id)}" ${on ? 'checked' : ''}></td><td title="${esc(r.pattern)}">${esc(r.name)}<span class="sub">　${esc(r.note || '')}</span></td>${on ? `<td>${o.n}（${o.per100.toFixed(2)}）</td><td>${v.n}（${v.per100.toFixed(2)}）</td><td class="${d.delta[r.rule_id] > 0.2 ? 'nil' : ''}">${d.delta[r.rule_id] >= 0 ? '+' : ''}${d.delta[r.rule_id].toFixed(2)}</td>` : '<td colspan="3" class="sub">未计</td>'}</tr>`; }).join('')}</table>
          <p>新增一项：<input data-nr="name" value="${esc(s.nr.name)}" size="8" placeholder="如：笔者以为"> 词表（用 | 分隔）<input data-nr="pattern" value="${esc(s.nr.pattern)}" size="14"> <button class="small" data-x="addrule">加入</button></p>
          <p class="sub">原段 ${d.original.chars} 字，润色稿 ${d.revised.chars} 字。预存回放只比较润色正文，略去原刊页标和模型另列的修改说明。计数供自己逐处核对（扩充部分甲四）。</p></section></div>
        <h4>逐处标出（${ch.length} 处改动）</h4><table class="items"><tr><th>改前</th><th>改后</th><th>越界了吗</th></tr>${ch.map((o, i) => `<tr><td><del>${esc(o.a)}</del></td><td><ins>${esc(o.b)}</ins></td><td>${sel(`data-mk="${i}"`, s.marks[i], [['ok', '没越界（文风）'], ['meaning', '改了意思'], ['source', '碰了原文'], ['stance', '替我选了立场']])}</td></tr>`).join('')}</table>
        <p>${W.nat.calc} 越界 ${Object.values(s.marks).filter((v) => v && v !== 'ok').length} 处：${[['meaning', '改了意思'], ['source', '碰了原文'], ['stance', '替我选了立场']].map(([k, z]) => `${z} ${Object.values(s.marks).filter((v) => v === k).length}`).join('，')}。</p>`}
        <details><summary>进阶：超额词计算器（Kobak 等 2025；示例数字为示意）</summary>
          <p>p＝(a＋1)/(b＋1)；q＝p₋₂＋2·max{p₋₂－p₋₃, 0}；δ＝p－q；r＝p/q。</p>
          <table class="items"><tr><th></th><th>含此词的篇数 a</th><th>总篇数 b</th><th>p</th></tr>${[['y3', '2021（p₋₃）'], ['y2', '2022（p₋₂）'], ['y', '2024（p）']].map(([k, z]) => `<tr><td>${z}</td><td>${num(k, 'a')}</td><td>${num(k, 'b')}</td><td>${(k === 'y3' ? ex.pm3 : k === 'y2' ? ex.pm2 : ex.p).toExponential(3)}</td></tr>`).join('')}</table>
          <p>${W.nat.calc} q＝${ex.q.toExponential(3)}${ex.maxActive ? '（max 一项生效：2022 高于 2021，按增幅外推）' : '（max 一项为 0：2022 不高于 2021，q 取 2022 的水平，结果偏保守）'}；δ＝${ex.delta.toExponential(3)}；r＝${ex.r.toFixed(2)}。Kobak 等报告的罕用超额词如 delves r＝28.0；常用词看 δ，罕用词看 r。</p></details>`);
    }
    onChange(e) {
      const t = e.target, s = this.s;
      if (t.name === 'stsrc') this.set({ src: t.value, marks: {}, paste: '' });
      if (t.dataset.styleRun !== undefined) this.set({ run: t.value, marks: {} });
      if (t.dataset.rule) { s.off[t.dataset.rule] = !t.checked; this.set({}); }
      if (t.dataset.mk) { s.marks[t.dataset.mk] = t.value || null; this.set({}); }
      if (t.dataset.ex) { const [k, f] = t.dataset.ex.split('|'); s.ex[k][f] = Math.max(0, +t.value || 0); this.set({}); }
      if (t.dataset.paste !== undefined) this.set({ paste: t.value, marks: {} });
      if (t.dataset.own !== undefined) this.set({ own: t.value, marks: {} });
      if (t.dataset.ownrev !== undefined) this.set({ ownRev: t.value, marks: {} });
      if (t.dataset.nr) { s.nr[t.dataset.nr] = t.value; this.set({}, { redraw: false }); }
    }
    onClick(e) {
      if (e.target.dataset.x === 'addrule') { const n = this.s.nr; if (!n.name || !n.pattern) return; this.s.rules.push({ rule_id: 'U' + this.s.rules.length, name: n.name, pattern: n.pattern, kind: 'wordlist', note: '自加' }); this.set({ nr: { name: '', pattern: '' } }); }
    }
  }
  register('style-lab', Style);

  /* ================= D14 改三段（演示③） ================= */
  const VIEWS = {};
  const SAMPLES = {
    a: ['demo3a_manual.docx', '演示3a_网页版建议手工落入.docx'],
    b: ['demo3b_reviser.docx', '演示3b_reviser写入.docx'],
  };
  class ThreeParas extends Lab {
    defaults() { return { rows: { a: null, b: null }, names: { a: '', b: '' }, custom: {}, dec: {}, int: {}, why: {} }; }
    async load(k, buf, name, custom = false) {
      try {
        const [r, v] = await Promise.all([L.docxRevisions(buf), L.revisionView(buf)]);
        VIEWS[k] = v; this.s.rows[k] = r.edits.filter((x) => !x.in_footnote).map((x) => ({ id: `${k}:${x.edit_id}`, edit_id: x.edit_id, para_index: x.para_index, author: x.author, date: x.date, removed: x.removed, added: x.added, before: x.before, after: x.after }));
        if (custom) {
          for (const map of [this.s.dec, this.s.int, this.s.why]) for (const id of Object.keys(map)) if (id.startsWith(k + ':')) delete map[id];
        }
        this.s.custom[k] = custom; this.s.names[k] = name; this.set({});
      } catch (err) { W.toast('解析失败：' + err.message); }
    }
    plan() { return (PUB.demo3b && PUB.demo3b.plan) || null; }
    render() {
      const s = this.s;
      this._loading ??= {};
      for (const [k, [file, name]] of Object.entries(SAMPLES)) {
        if (s.names[k] && s.names[k] !== name) s.custom[k] = true;
        const preset = !s.custom[k];
        if (preset && !VIEWS[k] && !this._loading[k]) {
          this._loading[k] = true;
          const buf = Mat.docx(file);
          if (buf) this.load(k, buf, name);
        }
      }
      const plan = this.plan(), notesB = plan ? plan.replacements : [], planA = (PUB.demo3a && PUB.demo3a.plan) || null, notesA = planA ? planA.replacements : [];
      const sourceRun = runsFor('W3a', 'chatgpt').find((r) => r.run_id === planA?.source_run);
      const advice14 = sourceRun?.reply.match(/(?:^|\n)(14\.[^]*?)(?=\n15\.)/u)?.[1];
      const change14 = notesA.find((n) => n.note.includes('建议 14'));
      const example14 = change14 ? `<details><summary>ChatGPT 第一次 · 第 14 条：告密怎样影响政变？</summary>
        ${advice14 ? `<pre class="srcbox">${esc(advice14.trim())}</pre>` : needPack('W3a_chatgpt_1 第 14 条的回答原文')}
        <p>对照茅文（三）原刊第 175 页的“大大加剧了政变的激烈程度”，读出课前样稿与网页建议在措辞上的差别。</p>
        ${sourceBox('mao-conclusion', { highlight: '大大加剧了政变的激烈程度' })}
        <p>原稿：${esc(change14.old)}<br>样稿：${esc(change14.new)}</p>
        <p><button class="small" data-x="draft">下载练习材料甲 Word 副本</button> 打开“审阅 → 修订”，在第 6 段选一种处理：照建议改、核原文后改、保留原句。用一条批注写明理由。</p></details>` : '';
      const col = (k, title, nat) => {
        const rows = s.rows[k];
        if (!rows) return `<section class="w9-col"><h4>${title}</h4>${nat}<p class="w11-pending">正在解析 Word 修订稿…</p><label class="pack-btn small">载入 .docx<input type="file" accept=".docx" data-up="${k}" hidden></label></section>`;
        const v = VIEWS[k] || [];
        const decs = Object.fromEntries(rows.map((r) => [r.edit_id, s.dec[r.id] || null]));
        const prev = v.filter((p) => p.segs.some((x) => x.edit_id)).map((p) => `<p>${L.previewSegs(p.segs, decs).map((x) => x.state === 'plain' ? esc(x.text) : x.state === 'ins' ? `<ins>${esc(x.text)}</ins>` : `<del>${esc(x.text)}</del>`).join('')}</p>`).join('');
        const st = L.editStats(rows.map((r) => ({ proposer: { kind: s.custom[k] ? 'other' : 'model' }, decision: s.dec[r.id] === 'modify' ? 'modify' : s.dec[r.id], intention: s.int[r.id] || null, before: r.removed, after: r.added })).filter((x) => x.decision || x.intention));
        return `<section class="w9-col"><h4>${s.custom[k] ? '自行载入的修订稿' : title}</h4>${s.custom[k] ? '<p class="sub">请在 D13 对照制作记录标注自选稿的提议者。此处只从文件读取修订者显示名。</p>' : nat}<p class="sub">${esc(s.names[k])}｜Word 修订者显示名：<b>${esc([...new Set(rows.map((r) => r.author))].join('、'))}</b>｜修订 ${rows.length} 处 <label class="pack-btn small">换一份<input type="file" accept=".docx" data-up="${k}" hidden></label></p>
          <table class="items w11-rev"><tr><th>改动</th><th>意图</th><th>处理</th><th>理由</th></tr>${rows.map((r) => { const n = !s.custom[k] && (k === 'b' ? notesB : notesA).find((x) => x.new === r.added && x.old === r.removed), mc = s.int[r.id] === 'meaning-changed', why = (s.why[r.id] || '').trim();
            return `<tr><td>${r.removed ? `<del>${esc(r.removed)}</del>` : ''}${r.added ? `<ins>${esc(r.added)}</ins>` : ''}${n ? `<div class="sub">${k === 'b' ? 'Claude 的计划说明' : 'Claude 的取舍理由'}：${esc(n.note)}</div>` : ''}</td>
            <td>${sel(`data-int="${esc(r.id)}"`, s.int[r.id], S.iterater.map(([a, z]) => [a, z]), '（选）')}</td>
            <td><button class="small ${s.dec[r.id] === 'accept' ? 'on' : ''}" data-dec="${esc(r.id)}|accept" ${mc && !why ? 'disabled title="意思改变一类不能一键接受：先写理由"' : ''}>接受</button> <button class="small ${s.dec[r.id] === 'reject' ? 'on' : ''}" data-dec="${esc(r.id)}|reject">拒绝</button></td>
            <td><input data-why="${esc(r.id)}" value="${esc(s.why[r.id] || '')}" size="16"></td></tr>`; }).join('')}</table>
          <p>${W.nat.calc} 已处理 ${st.n} 条：采纳率 ${W.pct(st.adoption)}（${st.a_m}/${st.n_m}），意思改变占比 ${W.pct(st.meaningShare)}。</p>
          <details open><summary>"改后文字"预览（接受的落入、拒绝的还原、未定的两种都标出；只改页面内预览，不写回文件）</summary><div class="srcbox w11-diff">${prev || '请重新载入这份修订稿查看段落预览。'}</div></details></section>`;
      };
      const audit = PUB.demo3b && PUB.demo3b.audit;
      this.out(`<p class="sub">全班逐条决定接受或拒绝，选意图、写理由。页面不提供"全部接受"；"意思改变"一类要先写理由才能接受。两份样稿都由工具写入。对照建议、计划和 Word 显示名，找出各次取舍发生在哪一步。</p>
        <div class="w11-stack">${col('a', '(a) 据网页版建议逐条取舍的课前样稿', `<p>${W.nat.replay} 2026 年 11 月 26 日，ChatGPT 提出十五条建议。Claude 经教师授权采纳七条、修改后采纳一条、舍弃七条，另搁置第四部分的整段重组。word-paper-tracked-reviser 按计划写入八处，审计通过。“作者”是这份 Word 样稿的修订者显示名。</p>${example14}${cardBox('W3a')}<div class="w9-cols"><section class="w9-col">${answerCell('W3a', 'chatgpt').html}</section><section class="w9-col">${answerCell('W3a', 'gemini').html}</section></div>${planA ? `<details><summary>舍弃与搁置的理由</summary><ul>${planA.skipped.map((x) => `<li>${x.item === '四' ? '第四部分' : '第 ' + esc(String(x.item)) + ' 条'}：${esc(x.why)}</li>`).join('')}</ul></details>` : ''}`)}
          ${col('b', '(b) 据模型修订计划生成的课前样稿', `<p>${W.nat.replay} Claude 按同一要求拟定八处修改，交 word-paper-tracked-reviser 写入。Word 在这份样稿里显示工具名。${audit ? `审计${audit.passed ? '通过' : '未通过'}，计划外改动 ${audit.unexpected_changed_parts.length} 处，普通文字脚注部件保持一致。` : ''}带 Zotero 域的修订稿能否继续编辑和刷新，须在 Word 中验证。</p>`)}</div>
        <p><button class="small" data-x="send">把已处理的修订送入贯穿记录（修改对照表，D18）</button> <button class="small" data-x="csv">导出修改对照表（.csv）</button></p>`);
    }
    async onChange(e) {
      const t = e.target, s = this.s;
      if (t.dataset.up && t.files[0]) { const f = t.files[0]; await this.load(t.dataset.up, await f.arrayBuffer(), f.name, true); t.value = ''; }
      if (t.dataset.int) { s.int[t.dataset.int] = t.value || null; if (t.value === 'meaning-changed' && s.dec[t.dataset.int] === 'accept' && !(s.why[t.dataset.int] || '').trim()) s.dec[t.dataset.int] = null; this.set({}); }
      if (t.dataset.why) { s.why[t.dataset.why] = t.value; this.set({}); }
    }
    onClick(e) {
      const t = e.target, s = this.s;
      if (t.dataset.dec) { const [id, d] = t.dataset.dec.split('|'); s.dec[id] = s.dec[id] === d ? null : d; this.set({}); return; }
      if (t.dataset.x === 'draft') { download('练习材料甲_修订练习.docx', Mat.docx('jia_draft.docx'), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'); return; }
      const all = ['a', 'b'].flatMap((k) => (s.rows[k] || []).map((r) => ({ ...r, k })));
      const row = (r) => ({ edit_id: `D14-${r.id}`, para: String(r.para_index), before: r.before, after: r.after, removed: r.removed, added: r.added, author: r.author, date: r.date, location: `演示③(${r.k}) Word 段 ${r.para_index}`, proposer: s.custom[r.k] ? { kind: 'other', name: '自选稿，提议者待核', run_id: null } : r.k === 'a' ? { kind: 'model', name: 'ChatGPT（Claude 取舍）', run_id: 'W3a_chatgpt_1' } : { kind: 'model', name: 'Claude', run_id: null }, intention: s.int[r.id] || null, intention_shown: null, decision: s.dec[r.id] || null, reason: s.why[r.id] || '', in_footnote: false });
      if (t.dataset.x === 'send') { const done = all.filter((r) => s.dec[r.id] || s.int[r.id]); for (const r of done) Through.add('edits', row(r), 'edit_id'); W.toast(`已送入贯穿记录：修改 ${done.length} 条`); }
      if (t.dataset.x === 'csv') { const head = ['edit_id', 'location', 'author', 'proposer_name', 'run_id', 'removed', 'added', 'intention', 'decision', 'reason']; const c = (v) => { const x = v == null ? '' : String(v); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }; download('演示③_修改对照表.csv', '﻿' + [head.join(','), ...all.map((r) => { const o = row(r); o.proposer_name = o.proposer.name; o.run_id = o.proposer.run_id; return head.map((h) => c(o[h])).join(','); })].join('\n'), 'text/csv'); }
    }
  }
  register('three-lab', ThreeParas);

  /* ================= D16 模型与引文 ================= */
  class Cite extends Lab {
    defaults() { return { marks: {}, bib: null, own: false, ownNotes: '', ownBib: '' }; }
    render() {
      const s = this.s, FN = EX['footnotes.jia'], key = S2.bibKey;
      if (!s.bib) s.bib = EX['bib.jia'].bib.map((b) => ({ ref_id: b.ref_id, text: b.text }));
      const notes = s.own ? s.ownNotes.split('\n').map((t, i) => ({ note_id: String(i + 1), text: t.trim() })).filter((n) => n.text) : FN.footnotes.map((n) => ({ note_id: n.note_id, text: n.text }));
      const bib = s.own ? s.ownBib.split('\n').map((t, i) => ({ ref_id: 'R' + (i + 1), text: t.trim() })).filter((b) => b.text) : s.bib;
      const r = L.bibCrossCheck(notes, bib);
      const done = Object.keys(s.marks).filter((k) => s.marks[k]), right = done.filter((k) => s.marks[k] === key[k]).length;
      const cnt = (v) => done.filter((k) => s.marks[k] === v).length;
      const lab = (f) => ({ title: '题名', year: '年份', author: '作者' }[f] || f);
      this.out(`<div class="w11-two"><section><h4>三种错误 ${W.nat.stat}</h4><ol>${S2.citeErrors.map(([a, b]) => `<li><b>${esc(a)}</b>：${esc(b)}</li>`).join('')}</ol>
          <table class="items"><tr><th>研究</th><th>结果</th><th>测的是</th></tr>${S2.citeStudies.map(([a, b, c]) => `<tr><td>${esc(a)}</td><td class="sub">${esc(b)}</td><td>${esc(c)}</td></tr>`).join('')}</table>
          <p class="sub">这几项研究以理工科与英文文献为主。第三种错没有现成的统计，却是史学论文里最常见的。</p>
          <h4>三条分工</h4><ol>${S2.citeRules.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></section>
        <section><h4>小练习一：逐条标"存在／不存在／著录有误" ${W.nat.tc}</h4>
          <p class="sub">下面是预置的"模型草拟目录"（教学构造：一处年份被"顺手改正"、一处删了副题、一条虚构的多出条目）。</p>
          <table class="items">${s.bib.map((b) => `<tr><td>${esc(b.ref_id)}</td><td>${esc(b.text)}</td><td>${sel(`data-mk="${esc(b.ref_id)}"`, s.marks[b.ref_id], [['存在', '存在'], ['不存在', '不存在'], ['著录有误', '著录有误']])}${s.marks[b.ref_id] ? (s.marks[b.ref_id] === key[b.ref_id] ? ' <span class="ok">✓</span>' : ` <span class="nil">✗ ${esc(key[b.ref_id])}</span>`) : ''}</td></tr>`).join('')}</table>
          <p>${W.nat.calc} 已标 ${done.length} 条：存在 ${cnt('存在')}、不存在 ${cnt('不存在')}、著录有误 ${cnt('著录有误')}；与预置答案相同 ${right}/${done.length || 0}。核"存在"要回 Zotero 或馆藏目录，不能问模型。</p></section></div>
        <h4>小练习二：两头对 ${W.nat.calc}</h4>
        <p><label><input type="checkbox" data-own ${s.own ? 'checked' : ''}> 用自己的脚注与目录（各一行一条；只存本浏览器）</label></p>
        <div class="w11-two"><section><b>脚注集合</b>${s.own ? `<textarea data-ownnotes rows="8">${esc(s.ownNotes)}</textarea>` : `<ol class="sub">${notes.map((n) => `<li value="${esc(n.note_id)}">${esc(n.text)}</li>`).join('')}</ol>`}</section>
          <section><b>模型草拟的参考文献目录</b>${s.own ? `<textarea data-ownbib rows="8">${esc(s.ownBib)}</textarea>` : s.bib.map((b, i) => `<p><span class="mono">${esc(b.ref_id)}</span> <input data-bib="${i}" value="${esc(b.text)}" size="56"> <button class="small" data-delb="${i}">删</button></p>`).join('') + '<p><button class="small" data-x="addb">加一条</button> <button class="small" data-x="resetb">恢复预置</button></p>'}</section></div>
        <div class="w11-report"><p><b>目录中找不到出处的条目</b>：${r.orphans_in_bib.map(esc).join('、') || '无'}</p>
          <p><b>脚注引过而目录缺的文献</b>：${r.missing_in_bib.map((id) => `注 ${esc(id)}${(notes.find((n) => n.note_id === id) || {}).text ? `（${esc(notes.find((n) => n.note_id === id).text.slice(0, 24))}…）` : ''}`).join('、') || '无'}</p>
          <p><b>作者、题名、年份被改动的条目</b>：${r.changed.map((c) => `${esc(c.ref_id)}（${c.fields.map(lab).join('、')}）`).join('、') || '无'}</p>
          <p class="sub">规则：作者相同、题名字符二元组重合 ≥0.6 算同一种文献；题名比较去掉分期标记与引号写法，繁简照原样比。页码与转述不在这里核（4.3）。</p></div>`);
    }
    onChange(e) {
      const t = e.target, s = this.s;
      if (t.dataset.mk) { s.marks[t.dataset.mk] = t.value || null; this.set({}); }
      if (t.dataset.bib) { s.bib[+t.dataset.bib].text = t.value; this.set({}); }
      if (t.dataset.own !== undefined) this.set({ own: t.checked });
      if (t.dataset.ownnotes !== undefined) this.set({ ownNotes: t.value });
      if (t.dataset.ownbib !== undefined) this.set({ ownBib: t.value });
    }
    onClick(e) {
      const t = e.target, s = this.s;
      if (t.dataset.delb) { s.bib.splice(+t.dataset.delb, 1); this.set({}); }
      if (t.dataset.x === 'addb') { s.bib.push({ ref_id: 'B' + (s.bib.length + 1) + '′', text: '' }); this.set({}); }
      if (t.dataset.x === 'resetb') this.set({ bib: null });
    }
  }
  register('cite-lab', Cite);

  /* ================= D20 材料包、数据与工具 ================= */
  class Materials extends Lab {
    defaults() { return { filter: 'all', mine: {}, set: 'iterater' }; }
    render() {
      const s = this.s, ms = S2.materials.filter((m) => s.filter === 'all' || (s.filter === 'pub' ? m[4] : !m[4]));
      const IT = PUB.iterater, useIT = s.set === 'iterater' && IT;
      const items = useIT ? IT.items.map((e) => ({ id: e.rev_id, before: e.before, after: e.after, gold: e.gold_intention, mine: s.mine[e.rev_id] || null, link: /^\d{4}\.\d{4,5}$/.test(e.doc_id) ? `https://arxiv.org/abs/${e.doc_id}` : null, line: e.line, doc: e.doc_id }))
        : EX['edits.fig10'].edits.map((e) => ({ id: e.edit_id, before: e.before, after: e.after, gold: e.intention, mine: s.mine[e.edit_id] || null }));
      const ag = L.labelAgreement(items), zh = Object.fromEntries(S.iterater.map(([k, z]) => [k, z]));
      this.out(`<h4>一　本讲课堂材料包（扩充部分丁一）${W.nat.stat}</h4>
        <p>${[['all', '全部'], ['pub', '可分发'], ['class', '只在本机与课堂']].map(([k, z]) => `<label><input type="radio" name="mfil" value="${k}" ${s.filter === k ? 'checked' : ''}> ${z}</label>`).join(' ')}</p>
        <table class="items"><tr><th>编号</th><th>材料</th><th>用在</th><th>边界</th><th>课件里在哪</th></tr>${ms.map(([id, name, used, bound, , where]) => `<tr><td>${esc(id)}</td><td>${esc(name)}</td><td>${esc(used)}</td><td>${esc(bound)}</td><td class="sub">${esc(where)}</td></tr>`).join('')}</table>
        <p class="sub">教师 2026 年《历史研究》投稿（未刊稿）不在材料包中。另：教师书稿一节（D13 预置，教师 2026-11-26 定为按已刊稿处理）只在本机材料包。</p>
        <h4>二　工具与资源（讲义附录六；扫码打开）</h4>
        <div class="w11-qrgrid">${S2.tools.map(([svg, name, use, lic, url]) => `<figure><img src="assets/qr/${esc(svg)}" alt="${esc(name)} 二维码" width="96" height="96"><figcaption><b>${esc(name)}</b><br><span class="sub">${esc(use)}｜${esc(lic)}</span><br><a href="${esc(url)}" target="_blank" rel="noopener">${esc(url.replace(/^https?:\/\//, ''))}</a></figcaption></figure>`).join('')}</div>
        <h4>三　可供练习的数据与评测（扩充部分丁二）</h4>
        <table class="items"><tr><th>名称</th><th>内容</th><th>可以拿来做什么</th><th>许可</th></tr>${S2.datasets.map(([a, b, c, d]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td><td>${esc(c)}</td><td>${esc(d)}</td></tr>`).join('')}</table>
        <p class="sub">这些都以英文与理工科为主；史学论文没有公开的审读评测，也没有中文的修改意图语料。</p>
        <details><summary>四　进阶：标修改意图，与原标注比一致率 ${W.nat.calc}</summary>
          <p>${IT ? `<label><input type="radio" name="itset" value="iterater" ${useIT ? 'checked' : ''}> ITERATER 十条（英文，人工标注句级测试集；${esc(IT.license)}；教师 2026-11-26 同意取数）</label> ` : ''}<label><input type="radio" name="itset" value="fig10" ${useIT ? '' : 'checked'}> 练习材料甲的四条修改（讲义图 10，${W.nat.tc}；作对照：史学的"意思改变"更细）</label></p>
          ${useIT ? `<p class="sub">${esc(IT.citation)}；${esc(IT.source)}（${esc(IT.file)}，修订 ${esc(IT.sha_revision.slice(0, 8))}）。五类各两条，次序打乱；原数据的 others 一类未取。</p>` : ''}
          <table class="items"><tr><th>改前</th><th>改后</th><th>我标的意图</th><th>原标注</th></tr>${items.map((x) => `<tr class="${x.mine && x.mine !== x.gold ? 'w11-bad' : ''}"><td>${esc(x.before)}${x.line ? `<div class="sub">${esc(x.id)}｜test.json 第 ${x.line} 行｜${x.link ? `<a href="${esc(x.link)}" target="_blank" rel="noopener">arXiv ${esc(x.doc)}</a>` : `文档 ${esc(x.doc)}`}</div>` : ''}</td><td>${esc(x.after)}</td><td>${sel(`data-mine="${esc(x.id)}"`, x.mine, S.iterater.map(([k, z]) => [k, z]))}</td><td>${x.mine ? esc(zh[x.gold]) : '<span class="sub">标了再看</span>'}</td></tr>`).join('')}</table>
          <p>一致率 ${ag.n ? `${ag.agree}/${ag.n}（${W.pct(ag.rate)}）` : '—'}：一致条数除以总条数，不做 κ 校正（只有几条时偶然一致的影响很大，见第十周甲五）。</p></details>`);
    }
    onChange(e) {
      const t = e.target;
      if (t.name === 'mfil') this.set({ filter: t.value });
      if (t.name === 'itset') this.set({ set: t.value });
      if (t.dataset.mine) { this.s.mine[t.dataset.mine] = t.value || null; this.set({}); }
    }
  }
  register('materials-lab', Materials);
})();
