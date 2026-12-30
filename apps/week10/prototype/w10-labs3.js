/* 第十周页面组件（三）：D15（贯穿页）、D16｜候选，未经教师确认｜2026-11-16（第一批） */
(() => {
  'use strict';
  const { esc, register, download } = window.Deck;
  const W = window.W10, { L, Mat, Through, Lab, cardBox, answerCell, sourceBox, needPack, toSheet, sendBtn, marked } = W;
  const S = window.W10_STATIC;
  const fmt = (x, d = 3) => (x == null || Number.isNaN(x) ? '—' : String(Math.round(x * 10 ** d) / 10 ** d));
  const PRESETS4 = ['deepseek', 'kimi', 'gemini', 'chatgpt'];
  const presetSel = (v) => `<select data-o="preset">${PRESETS4.map((p) => `<option value="${p}" ${p === v ? 'selected' : ''}>${esc(W.PRESET_LABEL[p])}</option>`).join('')}</select>`;
  const MAO = () => [Mat.text('mao-history'), Mat.text('mao-conclusion')].filter(Boolean).join('\n');



  /* ================= D15 阅读对照单（贯穿页） ================= */
  const V6 = L.SHEET_VERDICTS;
  class Sheet extends Lab {
    defaults() { return { fPage: '', fVerdict: '' }; }
    render() {
      const rows = Through.get().sheet, s = this.s, sum = L.sheetSummary(rows);
      const pages = [...new Set(rows.map((r) => r.from_page).filter(Boolean))];
      const shown = rows.filter((r) => (!s.fPage || r.from_page === s.fPage) && (!s.fVerdict || r.verdict === s.fVerdict));
      const src = Mat.entries().filter((e) => e.text);
      const qc = (r) => { const q = r.source_ref?.quote; if (!q) return '<span class="sub">（贴原文后核对）</span>'; const sid = r.source_ref?.entry_id; const sent = r.from_page==='D04' && Array.isArray(r.source_ref?.entry_ids);
        const text = sent ? r.source_ref.entry_ids.map(Mat.text).filter(Boolean).join('\n') : sid ? Mat.text(sid) : src.map((e) => e.text).join('\n'); if (!text) return '<span class="nil">原文未载入</span>'; const c = L.quoteCheck(q, text, sent ? {threshold:r.source_ref.quote_check?.threshold} : {}); return `<span class="w10-qc ${c.status}">${esc(L.QUOTE_STATUS_ZH[c.status])}</span> ${fmt(c.coverage, 2)}${c.pages.length ? ' 第' + c.pages.join('、') + '页' : ''}${c.missed.length ? `<br><span class="sub">未核上：${c.missed.map((m) => esc(m.text)).join('、')}</span>` : ''}`; };
      const ta = (r, f, n = 2) => `<textarea data-r="${esc(r.row_id)}" data-f="${f}" rows="${n}">${esc(r[f] || '')}</textarea>`;
      this.out(`<div class="w9-toolbar"><b>阅读对照单</b>　<button class="small" data-w10-import="sheet">导入表格</button> <button class="small" data-x="add">加一行</button>　筛选：来源页 <select data-o="fPage"><option value="">全部</option>${pages.map((p) => `<option ${p === s.fPage ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select> 判定 <select data-o="fVerdict"><option value="">全部</option>${V6.map((v) => `<option ${v === s.fVerdict ? 'selected' : ''}>${v}</option>`).join('')}</select>　导出 <button class="small" data-x="json">JSON（可恢复）</button> <button class="small" data-x="csv">CSV</button> <button class="small" data-x="md">使用情况说明附表</button></div>
        <div class="w10-sum"><b>汇总（实际计算）</b>：${V6.map((v) => `${v} ${sum.count[v]}（${sum.share[v] == null ? '—' : Math.round(sum.share[v] * 100) + '%'}）`).join('；')}；共 ${sum.total} 行计入。${sum.pending_new ? `<b>另有"模型新见"${sum.pending_new} 行未回原文确认，不计入。</b>` : ''}　<span class="sub">本页不预置示例行（教师 2026-11-16）：教师课上导入自己的例子；学生把前面各页的核对结果送进来，或导入自己的文献与笔记。从各页送来的判定是预填，可改。</span></div>
        ${rows.length ? `<table class="items w10-sheet"><tr><th>来源</th><th>要点（本人细读）</th><th>原文位置／所贴原文</th><th>原文核对（程序）</th><th>我的理解</th><th>模型的说法</th><th>判定</th><th>处理与理由</th><th></th></tr>
        ${shown.map((r) => `<tr><td class="sub">${r.from_page && r.from_page !== 'import' ? `<a href="#${esc(r.from_page)}">${esc(r.from_page)}</a>` : esc(r.from_page || '手填')}${r.run_id ? `<br>${esc(r.run_id)}` : ''}${r.tool_record?.tool ? `<br>工具：${esc(r.tool_record.tool)}` : ''}</td><td>${ta(r, 'point')}</td><td><input data-r="${esc(r.row_id)}" data-f="src_citation" value="${esc(r.source_ref?.citation || r.source_ref?.page || '')}" size="10" placeholder="书名、页码"><br><textarea data-r="${esc(r.row_id)}" data-f="src_quote" rows="2" placeholder="贴原文">${esc(r.source_ref?.quote || '')}</textarea></td><td class="w10-qcell">${qc(r)}</td><td>${ta(r, 'my_reading')}</td><td>${ta(r, 'model_says')}</td>
          <td><select data-r="${esc(r.row_id)}" data-f="verdict"><option value=""></option>${V6.map((v) => `<option ${r.verdict === v ? 'selected' : ''}>${v}</option>`).join('')}</select>${r.verdict_prefilled ? '<br><span class="sub">预填</span>' : ''}${r.verdict === '模型新见' ? `<br><label><input type="checkbox" data-r="${esc(r.row_id)}" data-f="confirmed" ${r.confirmed ? 'checked' : ''}> 已回原文确认</label>` : ''}</td>
          <td><select data-r="${esc(r.row_id)}" data-f="action"><option value=""></option>${['采纳', '修正', '舍弃'].map((v) => `<option ${r.action === v ? 'selected' : ''}>${v}</option>`).join('')}</select>${ta(r, 'reason', 1)}</td><td><button class="small" data-del="${esc(r.row_id)}">删</button></td></tr>`).join('')}</table>` : '<p class="w10-pending">对照单是空的。用"导入表格"导入一张对照单或"导入本机材料包"载入教师的例子，或在 D01、D03、D04、D06、D07、D10、D12、D14 点"送入对照单"。</p>'}
        <details><summary>怎样用于自己的文献（扩充部分乙五）</summary><p>先读原文、写下五到十个要点，再请模型摘要，然后对照；不要先看模型的摘要再读原文，否则"我列的要点"会被模型的摘要带着走，遗漏就查不出来了。用"只依据上传文件作答"的工具时，导入时在声明栏填工具、日期、模型、文件与文字层、是否联网（扩充部分丙二）。</p></details>`);
    }
    upd(id, f, v) {
      const r = Through.get().sheet.find((x) => x.row_id === id); if (!r) return;
      if (f === 'src_citation') r.source_ref = { ...(r.source_ref || {}), citation: v };
      else if (f === 'src_quote') r.source_ref = { ...(r.source_ref || {}), quote: v };
      else if (f === 'confirmed') r.confirmed = v;
      else { r[f] = v || null; if (f === 'verdict') r.verdict_prefilled = false; }
      Through.save();
    }
    onChange(e) { const t = e.target; if (t.dataset.o) return this.set({ [t.dataset.o]: t.value }); if (t.dataset.r) this.upd(t.dataset.r, t.dataset.f, t.type === 'checkbox' ? t.checked : t.value); }
    onClick(e) {
      const x = e.target.dataset.x, rows = Through.get().sheet;
      if (x === 'add') toSheet({ from_page: '手填' });
      if (e.target.dataset.del) Through.remove('sheet', (r) => r.row_id === e.target.dataset.del);
      if (x === 'json') download('w10-sheet.json', JSON.stringify(L.stripSecrets({ format: 'w10-sheet/v1', rows }, W.Model.secrets()), null, 1), 'application/json');
      if (x === 'csv') { const cols = ['row_id', 'from_page', 'run_id', 'point', 'source_ref', 'my_reading', 'model_says', 'verdict', 'confirmed', 'action', 'reason']; const q = (v) => `"${String(v == null ? '' : typeof v === 'object' ? [v.citation, v.page, v.quote].filter(Boolean).join('｜') : v).replace(/"/g, '""')}"`; download('w10-sheet.csv', '﻿' + [cols.join(','), ...rows.map((r) => cols.map((c) => q(r[c])).join(','))].join('\n'), 'text/csv'); }
      if (x === 'md') download('人工智能使用情况说明_附表.md', `# 人工智能使用情况说明（附表）\n\n由第十周阅读对照单导出，${new Date().toISOString().slice(0, 10)}。\n\n| 用了什么材料 | 模型说了什么 | 我怎样核对 | 判定 | 采纳／修正／舍弃 | 理由 |\n|---|---|---|---|---|---|\n` + rows.map((r) => `| ${[[r.source_ref?.citation, r.source_ref?.page].filter(Boolean).join(' ') || r.point || '', r.model_says || '', [r.my_reading, r.source_ref?.quote ? '原文：' + r.source_ref.quote : ''].filter(Boolean).join('；'), r.verdict === '模型新见' && !r.confirmed ? '模型新见（未回原文确认）' : r.verdict || '', r.action || '', r.reason || ''].map((c) => String(c).replace(/\|/g, '｜').replace(/\n/g, ' ')).join(' | ')} |`).join('\n') + '\n\n运行记录（模型、日期、提示）见贯穿记录导出。\n');
    }
  }
  register('sheet-lab', Sheet);

  /* ================= D16 结语与贯穿记录 ================= */
  class Closing extends Lab {
    defaults() { return { msg: '' }; }
    render() {
      const T = Through.get(), n = (k) => (T[k] || []).length;
      this.out(`<div class="w10-four">${S.fourActions.map(([a, p, t], i) => `<a class="w10-act" href="#${p}"><b>${i + 1}　${esc(a)}</b><span>${esc(t)}</span><span class="sub">${p}</span></a>`).join('')}</div>
        <p class="w10-hushi">"有几分证据，说几分话"，本来是说给写作的人听的；有了替我们读书的模型，它也要说给读的人听。</p>
        <div class="w10-sum"><b>全讲记录（本浏览器）</b>：运行记录 ${n('runs')}；原子主张 ${n('claims')}；时间线 ${n('timeline')}；异文效果句 ${n('effects')}；逐格核对 ${n('cellchecks')}；点名核对 ${n('namechecks')}；对照单 ${n('sheet')} 行；导入的材料 ${n('packs')} 份。
          <br><button data-x="export">导出贯穿记录（JSON）</button> <label class="pack-btn">恢复贯穿记录<input type="file" accept=".json" data-x="import" hidden></label> <button data-x="clear">清空</button> <span class="nil">${esc(this.s.msg)}</span>
          <br><span class="sub">导出不含 Key。${Mat.restrictedLoaded() ? '<b>当前载入了本机材料包；运行记录的提示里带有受限文字（茅文、稲田录文），分发前请留意。</b>' : ''}导入先验证，坏文件保留原记录。</span></div>`);
    }
    onClick(e) {
      const x = e.target.dataset.x;
      if (x === 'export') { try { download(`w10-through-${new Date().toISOString().slice(0, 10)}.json`, Through.export(), 'application/json'); this.set({ msg: '已导出。' }); } catch (err) { this.set({ msg: err.message }); } }
      if (x === 'clear' && confirm('清空本浏览器中的第十周贯穿记录？（导出的文件不受影响）')) { Through.clear(); }
    }
    async onChange(e) { if (e.target.dataset.x === 'import' && e.target.files[0]) { const r = Through.import(await e.target.files[0].text()); e.target.value = ''; Through.pageState(this.pid).msg = r.ok ? '已恢复。' : '未恢复，原记录保留：' + r.error; Through.save(); } }
  }
  register('closing-lab', Closing);
})();
