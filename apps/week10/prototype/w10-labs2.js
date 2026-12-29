/* 第十周页面组件（二）：D10｜候选，未经教师确认｜2026-11-16（第一批） */
(() => {
  'use strict';
  const { esc, register } = window.Deck;
  const W = window.W10, { L, Mat, Through, Lab, cardBox, answerCell, sourceBox, needPack, toSheet, sendBtn } = W;
  const S = window.W10_STATIC;
  const fmt = (x, d = 3) => (x == null || Number.isNaN(x) ? '—' : String(Math.round(x * 10 ** d) / 10 ** d));
  const PRESETS4 = ['deepseek', 'kimi', 'gemini', 'chatgpt'];
  const presetSel = (v, key = 'preset') => `<select data-o="${key}">${PRESETS4.map((p) => `<option value="${p}" ${p === v ? 'selected' : ''}>${esc(W.PRESET_LABEL[p])}</option>`).join('')}</select>`;

  /* ================= D10 埃姆斯电报两本 ================= */
  class Ems extends Lab {
    defaults() { return { normalize: [], unit: 'word', cond: 'C02A', preset: 'deepseek', effects: [] }; }
    render() {
      const s = this.s, A = Mat.text('ems-a'), B = Mat.text('ems-b');
      const res = L.align(A, B, { unit: s.unit, normalize: s.normalize, algorithm: 'difflib' });
      const pre = window.W10_EMS_TABLE || [];
      const same = s.unit === 'word' && !s.normalize.length && res.variants.length === pre.length && res.variants.every((v, i) => v.op === pre[i].op && v.a_text === pre[i].a && v.b_text === pre[i].b);
      const key = new Map(S.emsKey);
      const { run } = W.pickedRun(s.cond, s.preset);
      let modelBlock = '<p class="w10-pending">待课前运行。</p>';
      if (run) {
        const t = L.parseMdTable(run.reply), rows = L.variantRowsFromTable(t);
        if (!t) modelBlock = `<p class="nil">回答里没有解析出表格，需人工对应。</p><div class="w9-reply">${esc(run.reply)}</div>`;
        else if (s.cond === 'C02A') {
          modelBlock = `<table class="items"><tr><th>编号</th><th>模型的类别</th><th>理由</th></tr>${rows.map((r) => `<tr><td>${esc(r.id)}</td><td>${esc(r.category)}</td><td>${esc(r.reason)}</td></tr>`).join('')}</table><p class="sub">解析出 ${rows.length} 行（程序 20 处）。看它把哪几处归为"改变事实陈述"，你同意吗？分类的一致率与 κ 在 D09（第二批）。</p>`;
        } else {
          const cv = L.coverVariants(res, rows);
          modelBlock = `<p class="w10-sum"><b>模型列了 ${rows.length} 行；程序 ${res.variants.length} 处中被列到 ${cv.covered.length} 处</b>（${fmt(cv.recall)}）　<b>漏列</b> ${cv.missed.map(esc).join('、') || '无'}　<b>多报</b> ${cv.over} 行　<b>定位不回原文</b> ${cv.unlocated} 行
            <br><span class="sub">比法：模型常按句列异文，一行覆盖程序的几处，所以不一对一配对；把模型每行的甲、乙文字逐词定位回两本（至少连续 2 词），程序的一处只要落在模型某行定位到的范围里就算列到；定位到的全是两本相同的文字，算多报；定位不回的行（改写了原文、或单词一行）由教师看原文判断。</span></p>
            <table class="items"><tr><th>模型行</th><th>甲</th><th>乙</th><th>模型的类型</th><th>覆盖程序的</th></tr>${rows.map((r, i) => `<tr><td>${esc(r.id || i + 1)}</td><td>${esc(r.a)}</td><td>${esc(r.b)}</td><td>${esc(r.type)}</td><td>${cv.rows[i].located ? (cv.rows[i].variants.join('、') || '<b class="nil">多报？</b>') : '<span class="nil">定位不回</span>'}</td></tr>`).join('')}</table>`;
        }
      }
      this.out(`<div class="w9-two"><section class="w9-col"><header><b>甲　阿贝肯原电</b></header><p class="w10-de">${esc(A)}</p><p class="w10-zh">${esc(S.emsZh.a)}</p></section><section class="w9-col"><header><b>乙　俾斯麦新闻稿</b></header><p class="w10-de">${esc(B)}</p><p class="w10-zh">${esc(S.emsZh.b)}</p></section></div>
        <p class="sub">德文据 GHDI（底本 Friedrichsruher Ausgabe 第 6b 卷第 1612 号）；${esc(S.emsZh.source)}。</p>
        <div class="w10-sum"><b>程序对齐（页面现场计算）</b>：甲 ${res.stats.a}、乙 ${res.stats.b}、相同 ${res.stats.equal}、<b>异文 ${res.stats.variants} 处</b>。${s.unit === 'word' && !s.normalize.length ? (same ? '<span class="ok">与课前 ems_align.py 的对齐表逐条一致。</span>' : '<b class="nil">与课前对齐表不一致！</b>') : '<span class="sub">（改了单位或归一，与课前对齐表不再可比）</span>'}
          　单位 <label><input type="radio" name="d10u" data-o="unit" value="word" ${s.unit === 'word' ? 'checked' : ''}>词与标点</label> <label><input type="radio" name="d10u" data-o="unit" value="char" ${s.unit === 'char' ? 'checked' : ''}>字母</label>　归一 <label><input type="checkbox" data-norm="case" ${s.normalize.includes('case') ? 'checked' : ''}>大小写</label> <label><input type="checkbox" data-norm="de_orth" ${s.normalize.includes('de_orth') ? 'checked' : ''}>daß／dass</label> <label><input type="checkbox" data-norm="punct" ${s.normalize.includes('punct') ? 'checked' : ''}>不计标点</label></div>
        <table class="items w10-vtab"><tr><th>#</th><th>类型</th><th>甲（原电）</th><th>乙（新闻稿）</th><th>这一处改动，使读新闻稿的人以为……</th></tr>${res.variants.map((v) => { const ef = s.effects.find((x) => x.variant_id === v.variant_id); return `<tr class="${key.has(v.variant_id) ? 'w10-key' : ''}"><td>${esc(v.variant_id)}</td><td>${esc(v.op)}</td><td>${esc(v.a_text) || '—'}${key.has(v.variant_id) ? `<br><span class="sub">讲义所说要紧删节：${esc(key.get(v.variant_id))}</span>` : ''}</td><td>${esc(v.b_text) || '—'}</td><td><input data-ef="${esc(v.variant_id)}" value="${esc(ef?.text || '')}" size="28" placeholder="两人一组任选三处"> ${ef?.text ? sendBtn(v.variant_id) : ''}</td></tr>`; }).join('')}</table>
        <div class="w9-toolbar"><b>两份课前记录</b>　<label><input type="radio" name="d10c" data-o="cond" value="C02A" ${s.cond === 'C02A' ? 'checked' : ''}>C02A 给对齐表、分四类</label> <label><input type="radio" name="d10c" data-o="cond" value="C02B" ${s.cond === 'C02B' ? 'checked' : ''}>C02B 不给对齐表、直接列异文</label>　模型 ${presetSel(s.preset)}</div>
        ${cardBox(s.cond)}${answerCell(s.cond, s.preset, { body: () => modelBlock }).html}
        <details><summary>进阶：TEI 导出</summary><p><button class="small" data-x="tei">导出当前对齐为 TEI（平行分段，含四类定义）</button> <span class="sub">扩充部分甲四；可交给 Rdgai。</span></p></details>`);
      this._res = res;
    }
    sheetRow(vid) { const v = this._res.variants.find((x) => x.variant_id === vid), ef = this.s.effects.find((x) => x.variant_id === vid); return { from_page: 'D10', point: `${vid}（${v.op}）甲：${v.a_text || '—'}／乙：${v.b_text || '—'}`, my_reading: ef.text, model_says: null, verdict: null }; }
    onChange(e) {
      const t = e.target;
      if (t.dataset.norm) { const n = new Set(this.s.normalize); t.checked ? n.add(t.dataset.norm) : n.delete(t.dataset.norm); return this.set({ normalize: [...n] }); }
      if (t.dataset.o) return this.set({ [t.dataset.o]: t.value });
      if (t.dataset.ef) { const ef = this.s.effects.filter((x) => x.variant_id !== t.dataset.ef); if (t.value.trim()) ef.push({ variant_id: t.dataset.ef, text: t.value.trim() }); this.set({ effects: ef }); Through.get().effects = ef; Through.save(); }
    }
    onClick(e) { if (e.target.dataset.x === 'tei') window.Deck.download('w10-ems.tei.xml', L.toTEI(this._res, Mat.text('ems-a'), [{ id: 'A', label: '阿贝肯原电，埃姆斯，1870-07-13（GHDI 德文页）' }, { id: 'B', label: '俾斯麦改定的新闻稿，1870-07-13（同上）' }], { categories: S.emsCategories.map(([id, label]) => ({ id, label })) }), 'application/xml'); }
  }
  register('ems-lab', Ems);
})();
