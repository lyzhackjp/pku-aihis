/* 第十一周页面组件（二）：D05、D06、D10、D13｜候选，未经教师确认｜2026-11-26（第一批；第二批补 D05 教师论文对照、D13 书稿预置） */
(() => {
  'use strict';
  const { esc, register, download } = window.Deck;
  const W = window.W11, { L, Mat, Through, answerCell, cardBox, Lab } = W;
  const S = window.W11_STATIC, EX = window.W11_EXAMPLES;
  const clone = (x) => JSON.parse(JSON.stringify(x));
  /* ================= D10 修改的几种意图 ================= */
  const INT = Object.fromEntries(S.iterater.map(([k, zh]) => [k, zh]));
  class Intent extends Lab {
    defaults() { return { edits: null, by: 'item', src: 'fig10' }; }
    edits() { if (!this.s.edits || this.s.editsFor !== this.s.src) { this.s.edits = clone(this.s.src === 'fig10' ? EX['edits.fig10'].edits : Through.get().edits); this.s.editsFor = this.s.src; } return this.s.edits; }
    render() {
      const es = this.edits(), st = L.editStats(es, { by: this.s.by });
      this.out(`<details><summary>ITERATER 表 4 的六类定义（Du 等 2022；英文照录，中译为本课所作）</summary><table class="items">${S.iterater.map(([k, zh, en, t]) => `<tr><td>${esc(zh)}</td><td class="sub">${esc(en)}</td><td>${esc(t)}</td></tr>`).join('')}</table><p class="sub">"意思改变"的定义只说更新或增加信息；删去限定、把"加剧"改成"导致"，在史学里都要归入这一类。</p></details>
        <p><b>材料</b> <label><input type="radio" name="isrc" value="fig10" ${this.s.src === 'fig10' ? 'checked' : ''}> 讲义图 10 四条 ${W.nat.tc}</label> <label><input type="radio" name="isrc" value="own" ${this.s.src === 'own' ? 'checked' : ''}> 我的修改记录（${Through.get().edits.length} 条，来自 D13 或导入）</label>
          　<b>计数</b> <label><input type="radio" name="iby" value="item" ${this.s.by === 'item' ? 'checked' : ''}> 按条</label> <label><input type="radio" name="iby" value="chars" ${this.s.by === 'chars' ? 'checked' : ''}> 按字数</label></p>
        <table class="items"><tr><th>号</th><th>改前</th><th>改后</th><th>提议</th><th>表上原标</th><th>我判断的意图</th><th>处理</th><th>理由</th></tr>
        ${es.map((e, i) => `<tr class="${e.intention === 'meaning-changed' && e.intention_shown && e.intention_shown !== 'meaning-changed' ? 'w11-hl' : ''}"><td>${esc(e.edit_id)}</td><td>${esc(e.before)}</td><td>${esc(e.after)}</td><td>${e.proposer?.kind === 'model' ? '模型' : e.proposer?.kind === 'author' ? '作者' : '他人'}</td><td class="sub">${esc(INT[e.intention_shown] || '—')}</td>
          <td><select data-int="${i}"><option value="">（未标）</option>${S.iterater.map(([k, zh]) => `<option value="${k}" ${e.intention === k ? 'selected' : ''}>${zh}</option>`).join('')}</select></td>
          <td><select data-dec="${i}"><option value="">—</option>${[['accept', '采纳'], ['reject', '拒绝'], ['modify', '修改后采纳']].map(([k, z]) => `<option value="${k}" ${e.decision === k ? 'selected' : ''}>${z}</option>`).join('')}</select></td><td class="sub">${esc(e.reason || '')}</td></tr>`).join('')}</table>
        <div class="w11-formula">${W.nat.calc} <b>模型意见采纳率</b> = a<sub>m</sub>/n<sub>m</sub> = ${st.a_m}/${st.n_m}${this.s.by === 'chars' ? '（按字数加权）' : ''} = <b>${W.pct(st.adoption)}</b>　　<b>意思改变占比</b> = n<sub>mc</sub>/n = ${st.n_mc}/${st.n} = <b>${W.pct(st.meaningShare)}</b>
          <p>${st.suggestLabel ? `使用说明里宜写：<b>${st.suggestLabel}</b>（意思改变占比 ≥ ${st.threshold} 时写"段落改写"；门槛为本课约定）。` : ''}</p>
          <p class="sub">高亮行：表上原标是"清晰""文体"，你判断为"意思改变"——模型常把一处意思改变当作清晰来做。试把第 2 条的处理从"拒绝"改为"采纳"，采纳率从 1/3 变成 2/3。</p></div>`);
    }
    onChange(e) {
      const t = e.target, es = this.edits();
      if (t.name === 'isrc') this.set({ src: t.value, edits: null });
      if (t.name === 'iby') this.set({ by: t.value });
      if (t.dataset.int) { es[+t.dataset.int].intention = t.value || null; this.set({}); }
      if (t.dataset.dec) { es[+t.dataset.dec].decision = t.value || null; this.set({}); }
    }
  }
  register('intent-lab', Intent);

  /* ================= D13 修订与理由 ================= */
  class Revisions extends Lab {
    defaults() { return { src: 'fixture', rows: null, name: '', msg: '' }; }
    async load(buf, name) {
      try {
        const r = await L.docxRevisions(buf);
        const rows = r.edits.map((x) => ({ edit_id: `${name.replace(/\.docx$/i, '')}-${x.edit_id}`, para: x.in_footnote ? `注${x.note_id}` : String(x.para_index), before: x.before, after: x.after, removed: x.removed, added: x.added,
          author: x.author, date: x.date, location: x.in_footnote ? `脚注 ${x.note_id}` : `Word 段 ${x.para_index}`, comment: x.comment,
          proposer: { kind: /deepseek|kimi|gemini|chatgpt|claude|copilot|reviser|模型/i.test(x.author) ? 'model' : 'author', name: x.author, run_id: null }, intention: null, intention_shown: null, decision: null, reason: x.comment || '', in_footnote: x.in_footnote }));
        this.set({ rows, name, msg: `${W.nat.calc} 已在浏览器内解析 ${name}：修订 ${rows.length} 条、批注 ${r.comments.length} 条；文件未上传、未保存。` });
      } catch (err) { this.set({ msg: '解析失败，原有记录保留：' + err.message }); }
    }
    render() {
      const s = this.s;
      if (!s.rows && s.src === 'fixture' && !this._loading) { this._loading = true; const b = Mat.docx('jia_revisions.docx'); if (b) this.load(b, 'jia_revisions.docx'); }
      if (!s.rows && s.src === 'book' && !this._loading) { this._loading = true; const b = Mat.docx('book_preset.docx'); if (b) this.load(b, '教师书稿_明治中期一节.docx'); else { this._loading = false; s.src = 'fixture'; } }
      const hasBook = !!Mat.docx('book_preset.docx');
      const rows = s.rows || [], st = L.editStats(rows.filter((r) => r.intention || r.decision));
      const ctx = (r) => { const a = r.before.indexOf(r.removed || r.added) ; return a; };
      this.out(`<p><b>修订稿</b> <label><input type="radio" name="rvsrc" value="fixture" ${s.src === 'fixture' ? 'checked' : ''}> 练习材料甲修订夹具（程序构造：三处修订、一条批注、一处脚注修订；未在 Word 中打开核对）</label>
        <label><input type="radio" name="rvsrc" value="book" ${s.src === 'book' ? 'checked' : ''} ${hasBook ? '' : 'disabled'}> 教师书稿一节的真实修订（本机预置：第一章第一节之二，修订 11 处、删除 14 处；修订者名已改为"作者"）${hasBook ? '' : '<span class="sub">（需本机材料包）</span>'}</label>
        <label class="pack-btn small">上传我的 .docx<input type="file" accept=".docx" data-up hidden></label> <span class="sub">D14 两份样稿的审计均通过，其中 (b) 的普通文字脚注部件保持一致。</span></p>
        <p class="sub">${s.msg || ''}</p>
        <table class="items w11-rev"><tr><th>位置</th><th>修订者</th><th>改动</th><th>改前 → 改后（所在段）</th><th>提议</th><th>意图</th><th>处理</th><th>理由（批注）</th></tr>
        ${rows.map((r, i) => `<tr><td>${esc(r.location)}</td><td>${esc(r.author)}<span class="sub">${esc((r.date || '').slice(0, 16))}</span></td><td>${r.removed ? `<del>${esc(r.removed)}</del>` : ''}${r.added ? `<ins>${esc(r.added)}</ins>` : ''}</td>
          <td><details><summary>前后文</summary><p class="sub">改前：${esc(r.before)}</p><p class="sub">改后：${esc(r.after)}</p></details></td>
          <td><select data-prop="${i}">${[['author', '作者'], ['model', '模型'], ['other', '他人']].map(([k, z]) => `<option value="${k}" ${r.proposer.kind === k ? 'selected' : ''}>${z}</option>`).join('')}</select></td>
          <td><select data-int="${i}"><option value="">（未标）</option>${S.iterater.map(([k, zh]) => `<option value="${k}" ${r.intention === k ? 'selected' : ''}>${zh}</option>`).join('')}</select></td>
          <td><select data-dec="${i}"><option value="">—</option>${[['accept', '采纳'], ['reject', '拒绝'], ['modify', '修改后采纳']].map(([k, z]) => `<option value="${k}" ${r.decision === k ? 'selected' : ''}>${z}</option>`).join('')}</select></td>
          <td><input data-reason="${i}" value="${esc(r.reason || '')}" size="22"></td></tr>`).join('')}</table>
        <p>${W.nat.calc} 已标注 ${st.n} 条：模型意见采纳率 ${W.pct(st.adoption)}（${st.a_m}/${st.n_m}），意思改变占比 ${W.pct(st.meaningShare)}（与 D10 同一公式）。“修订者”照录 Word 的显示名。“提议”栏按名称预填，须据建议和写入日志核对。D14 样稿 (a) 的显示名是“作者”，建议来自 ChatGPT。</p>
        <p><button class="small" data-x="csv">导出修改对照表（.csv）</button> <button class="small" data-x="send">送入贯穿记录（D10、D18 可用）</button></p>`);
    }
    async onChange(e) {
      const t = e.target, rows = this.s.rows || [];
      if (t.name === 'rvsrc') { this.s.rows = null; this._loading = false; this.set({ src: t.value === 'book' ? 'book' : 'fixture' }); }
      if (t.dataset.up !== undefined && t.files[0]) { const f = t.files[0]; this.s.src = 'own'; await this.load(await f.arrayBuffer(), f.name); t.value = ''; }
      if (t.dataset.prop) { rows[+t.dataset.prop].proposer.kind = t.value; this.set({}); }
      if (t.dataset.int) { rows[+t.dataset.int].intention = t.value || null; this.set({}); }
      if (t.dataset.dec) { rows[+t.dataset.dec].decision = t.value || null; this.set({}); }
      if (t.dataset.reason) { rows[+t.dataset.reason].reason = t.value; this.set({}, { redraw: false }); }
    }
    onClick(e) {
      const x = e.target.dataset.x, rows = this.s.rows || [];
      if (x === 'csv') { const head = ['edit_id', 'location', 'author', 'date', 'removed', 'added', 'before', 'after', 'proposer', 'intention', 'decision', 'reason']; const c = (v) => { const s = v == null ? '' : typeof v === 'object' ? v.kind : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }; download(`修改对照表_${this.s.name.replace(/\.docx$/i, '')}.csv`, '﻿' + [head.join(','), ...rows.map((r) => head.map((h) => c(r[h])).join(','))].join('\n'), 'text/csv'); }
      if (x === 'send') { for (const r of rows) Through.add('edits', r, 'edit_id'); W.toast(`已送入贯穿记录：修改 ${rows.length} 条`); }
    }
  }
  register('revisions-lab', Revisions);
})();
