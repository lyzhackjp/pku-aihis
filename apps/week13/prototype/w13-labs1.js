/* 第十三周 ①④⑤⑦：零样本对照、两个分数、微调前后、部署链｜候选，未经教师确认｜2026-12-07
   全部数字取自 data/w13-data.js（由 scripts/build-data.py 从教师 Mac 上的运行记录生成）。 */
(() => {
  'use strict';
  const { D, esc, tier, tabs, Lab, pct, num, gb, diffMark, bar, lineChart } = window.W13;
  const reg = (n, c) => window.Deck.register(n, c);
  const recNote = (list) => `<p class="sub w13-rec">运行记录：${(list || []).map((x) => `<code>${esc(x)}</code>`).join('、')}</p>`;

  /* ================= ① 同一页，零样本识读 ================= */
  const ZS = ['hk_zs', 'p_v1', 'p_16', 'p_18'];
  class ZeroShot extends Lab {
    get tpl() { return 'minmax(0,1fr) minmax(0,1.25fr) minmax(0,1.25fr) minmax(0,.9fr)'; }
    defaults() { return { step: 0, page: 0, line: 0, show: 'hk_zs,p_18' }; }
    get activeStep() { return this.s.step; }
    onStep(i) { this.set({ step: i }); }
    badges() { return tier('预存回放', '教师 Mac 上实跑（B3，2026-12-06），页面回放保存的输出'); }
    onClick(e) {
      const t = e.target.closest('[data-pg],[data-ln],[data-mdl]'); if (!t) return;
      if (t.dataset.pg) this.set({ page: +t.dataset.pg, line: 0 });
      if (t.dataset.ln) this.set({ line: +t.dataset.ln });
      if (t.dataset.mdl) { const on = new Set(this.s.show.split(',').filter(Boolean)); on.has(t.dataset.mdl) ? on.delete(t.dataset.mdl) : on.add(t.dataset.mdl); this.set({ show: [...on].join(',') }); }
    }
    render() {
      const O = D.ocr; const s = this.s; const P = O.pages[s.page] || O.pages[0]; const M = Object.fromEntries(O.models.map((m) => [m.key, m]));
      const pagePick = `<p class="w13-pick">这一页：${O.pages.map((p, i) => `<button class="${i === s.page ? 'on' : ''}" data-pg="${i}">${esc(p.page)}</button>`).join('')}</p>`;
      const strip = (sel) => `<div class="w13-strip" dir="rtl">${P.lines.map((l, i) => `<button class="w13-lineimg ${sel && i === s.line ? 'on' : ''}" data-ln="${i}" title="${esc(l.id)}"><img src="${l.img}" alt="第 ${i + 1} 行"></button>`).join('')}</div>`;
      let body = '';
      if (s.step === 0) {
        body = `${pagePick}<p>CODH 测试集里的一页，切成 ${P.lines.length} 行（从右往左读）。先自己读一读：哪几行容易，哪几行难？</p>${strip(false)}
          <details><summary>这一页的金标准录文</summary><ol>${P.lines.map((l) => `<li>${esc(l.gold)}</li>`).join('')}</ol></details>
          <p class="sub">${esc(O.test)}</p>`;
      } else if (s.step === 1) {
        const on = s.show.split(',').filter(Boolean); const l = P.lines[s.line];
        body = `<p class="w13-pick">比较：${ZS.map((k) => `<button class="${on.includes(k) ? 'on' : ''}" data-mdl="${k}">${esc(M[k].label)}</button>`).join('')}</p>
          <div class="w13-split"><div>${strip(true)}</div><div>
          <table class="items w13-ocr"><tr><th>金标准</th><td class="w13-gold">${esc(l.gold)}</td></tr>
          ${on.map((k) => `<tr><th>${esc(M[k].label)}<br><span class="sub">${esc(M[k].family)}</span></th><td>${l.preds[k] ? diffMark(l.gold, l.preds[k]) : '<span class="sub">（空）</span>'}</td></tr>`).join('')}</table>
          <p class="sub"><mark class="sub-c">字</mark> 认错　<mark class="ins-c">字</mark> 多出　<mark class="del-c">·</mark> 漏掉。点左边的行图换一行。页面上去掉了 honkoku-ocr 输出里的注音标记；评分另外不计标点与浊点，所以这里标出的个别差别不算错。</p></div></div>`;
      } else if (s.step === 2) {
        const rows = ZS.map((k) => M[k]);
        const books = Object.keys(rows[0].by_book || {});
        body = `<p>同样四个模型，在 5 部书、${num(rows[0].n)} 行上的<b>字错误率</b>（错的字数 ÷ 应有字数；浊点不计）。超过 100%，说明多写出来的字比原文还多。</p>
          <table class="items"><tr><th>模型</th><th>类型</th><th class="num">字错误率</th><th></th>${D.ocr.models[1].sec_per_line != null ? '<th class="num">每行秒数</th>' : ''}</tr>
          ${rows.map((m) => `<tr><td>${esc(m.label)}</td><td>${esc(m.family)}</td><td class="num"><b>${pct(m.cer.fold_voicing)}</b></td><td>${bar(Math.min(1, m.cer.fold_voicing), m.cer.fold_voicing > 0.5 ? 'bad' : 'good')}</td><td class="num">${m.sec_per_line ?? '—'}</td></tr>`).join('')}</table>
          <div class="adv"><h4>错在哪里：多写、漏写、写错</h4><table class="items"><tr><th>模型</th><th class="num">多写</th><th class="num">漏写</th><th class="num">写错</th><th class="num">原文字数</th><th class="num">整行全对</th></tr>
          ${rows.map((m) => `<tr><td>${esc(m.label)}</td><td class="num">${num(m.ops.insertions)}</td><td class="num">${num(m.ops.deletions)}</td><td class="num">${num(m.ops.substitutions)}</td><td class="num">${num(m.ops.chars)}</td><td class="num">${pct(m.exact)}</td></tr>`).join('')}</table>
          <h4>分书看</h4><table class="items"><tr><th>模型</th>${books.map((b) => `<th class="num">${esc(b)}</th>`).join('')}</tr>${rows.map((m) => `<tr><td>${esc(m.label)}</td>${books.map((b) => `<td class="num">${pct(m.by_book[b])}</td>`).join('')}</tr>`).join('')}</table>
          <h4>三种算法</h4><table class="items"><tr><th>模型</th><th class="num">全部内容</th><th class="num">不计标点</th><th class="num">不计标点与浊点</th></tr>${rows.map((m) => `<tr><td>${esc(m.label)}</td><td class="num">${pct(m.cer.content)}</td><td class="num">${pct(m.cer.no_punct)}</td><td class="num">${pct(m.cer.fold_voicing)}</td></tr>`).join('')}</table>
          <p class="sub">CODH 的录文加了浊点、不标标点，所以默认看最后一栏。</p></div>`;
      } else {
        const hz = M.hk_zs, p = M.p_18, mh = D.ocr.minhon_zs || {};
        body = `<div class="w13-two"><section><h4>honkoku-ocr：${pct(hz.cer.fold_voicing)}</h4><p>${esc(hz.family)}：版面先切成行，它只管认一行字。专门拿みんなで翻刻约 117 万行训练，见过的就是这种字。</p></section>
          <section><h4>PaddleOCR-VL 1.8：${pct(p.cer.fold_voicing)}</h4><p>${esc(p.family)}：看整张图、照提示写出文字，什么文档都想读。训练材料以今天的印刷与手写文档为主，没有专门学过くずし字。</p></section></div>
          <p>同一页、同一种任务，"更大更新"的模型并不更会读。挑模型先看材料：先拿自己的几页零样本试一试，再决定要不要训练、训练谁。</p>
          <div class="adv card"><h4>这个分数可信吗：见过和没见过</h4><p>honkoku-ocr 的训练数据就是みんなで翻刻。拿みんなで翻刻里的书来考它，分数可能偏高（见过）。本周另取 5 部みんなで翻刻的书做对照：它在那里的字错误率是 <b>${pct(mh.hk)}</b>，反而比 CODH 上（${pct(hz.cer.fold_voicing)}）高——这几部书的字体与录文规范与 CODH 不同，所以这次没能拿它当"见过就偏高"的例子。</p></div>`;
      }
      this.out(body + recNote(D.sources.ocr.slice(0, 3)));
    }
  }
  reg('w13-zeroshot', ZeroShot);

  /* ================= ④ 两个分数 ================= */
  const meanBy = (arr, key) => { const g = {}; for (const r of arr) (g[r[key]] ||= []).push(r.val_acc); return Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length])); };
  class TwoScores extends Lab {
    get tpl() { return 'minmax(0,1fr) minmax(0,1.2fr) minmax(0,1.2fr) minmax(0,1fr)'; }
    defaults() { return { step: 0 }; }
    get activeStep() { return this.s.step; }
    onStep(i) { this.set({ step: i }); }
    badges() { return tier('预存回放', '教师 Mac 上实跑（B7、B9、B6b），页面回放保存的结果'); }
    folds(C) {
      const bb = meanBy(C.by_book, 'val_book'); const rr = {}; C.random.forEach((r) => { (rr[r.fold] ||= []).push(r.val_acc); });
      return C.books.map((b, i) => ({ name: b, book: bb[b], random: rr[i].reduce((a, x) => a + x, 0) / rr[i].length }));
    }
    foldTable(C, label) {
      const f = this.folds(C); const wins = f.filter((x) => x.random > x.book).length;
      return `<table class="items"><tr><th>留出的${label}</th><th class="num">按${label}划分</th><th></th><th class="num">随机划分</th><th></th></tr>
        ${f.map((x) => `<tr><td>${esc(x.name)}</td><td class="num">${pct(x.book)}</td><td>${bar(x.book, 'warn')}</td><td class="num">${pct(x.random)}</td><td>${bar(x.random, 'good')}</td></tr>`).join('')}</table>
        <p>${f.length} 次里，随机划分的分数 <b>${wins} 次</b>更高。每格是 3 个随机种子的平均。</p>`;
    }
    render() {
      const S = D.split; const C = S.codh, G = S.glyph; let body = '';
      if (this.s.step === 0) {
        body = `<p>同一个小网络（${num(C.params)} 个参数），同一批 CODH 字图（${C.books.length} 部书 × ${esc(C.chars.length)} 个字：${esc(C.chars)}），同样训练 25 轮。只有一处不同：拿哪些图来<b>验证</b>。</p>
          <div class="w13-big"><div><span>留出一整部书验证</span><b>${pct(C.mean.by_book_mean)}</b></div><div><span>字图随机抽一份验证</span><b>${pct(C.mean.random_mean)}</b></div></div>
          <p>哪个才是这个模型的真实水平？要看你打算拿它做什么：拿去读一部<b>没见过的书</b>，该信左边。</p>
          <div class="adv card"><p>随机划分时，同一部书、同一位写手的字同时出现在训练集和验证集里，模型在验证时"见过"这种写法。按书划分，验证集里的书一张也没进过训练集，才像真的拿到一部新书。</p></div>`;
      } else if (this.s.step === 1) {
        body = `<p>七部书轮流留出，各做一次。</p>${this.foldTable(C, '书')}<p class="sub">每轮约 ${C.sec_per_epoch.toFixed(2)} 秒（PyTorch ${esc(C.torch)}，${esc(C.device)}）。范围：按书 ${pct(C.mean.by_book_min)}—${pct(C.mean.by_book_max)}，随机 ${pct(C.mean.random_min)}—${pct(C.mean.random_max)}。</p>`;
      } else if (this.s.step === 2) {
        body = `<p>换一份数据：换一组：11 个容易混的中文字（${esc(G.chars)}），用四种字体印出来。"留出一种字体"相当于"留出一部书"。</p>
          <div class="w13-big"><div><span>留出一种字体</span><b>${pct(G.mean.by_book_mean)}</b></div><div><span>随机划分</span><b>${pct(G.mean.random_mean)}</b></div></div>
          ${this.foldTable({ ...G, books: S.glyph_fonts }, '字体')}<p class="sub">字形是程序合成的（教学构造的数据）；训练与评分是实际运行。</p>`;
      } else {
        const b = S.c01b; const last = (a) => Math.min(...a.map((x) => x.val));
        body = `<p>同样的对比放到 honkoku-ocr 的微调上：一次按书留出验证，一次按行随机留出。</p>
          <table class="items"><tr><th></th><th class="num">最好的验证损失</th><th class="num">CODH 测试字错误率</th></tr>
          <tr><td>按书留出</td><td class="num">${last(b.book).toFixed(4)}</td><td class="num">${pct(b.cer_book, 2)}</td></tr>
          <tr><td>按行随机</td><td class="num">${last(b.row).toFixed(4)}</td><td class="num">${pct(b.cer_row, 2)}</td></tr></table>
          <p>这一次<b>没有出现</b>"随机划分分数更好看"的差别：两种划分的验证损失几乎一样。</p>
          <div class="adv card"><p>可能的原因（未经实验区分）：模型已在约 117 万行上训练过，再加几千行，验证集里认不认得这部书影响不大；按书留出的验证集只有 2 部书，波动大。结论照实写：分组划分的差别在小模型、少数据上很明显，在已经见过大量同类材料的模型上不一定看得出来。</p></div>`;
      }
      this.out(body + recNote(D.sources.split));
    }
  }
  reg('w13-two-scores', TwoScores);

  /* ================= ⑤ 微调前后 ================= */
  const FIELDS = ['字', '初名', '籍貫', '徙居', '出身', '初任', '封爵', '卒年', '享年', '贈官', '諡號'];
  class Finetune extends Lab {
    get tpl() { return 'minmax(0,1fr) minmax(0,1.15fr) minmax(0,1.2fr) minmax(0,1fr) minmax(0,.9fr)'; }
    defaults() { return { step: 0, ocrLine: 0 }; }
    get activeStep() { return this.s.step; }
    onStep(i) { this.set({ step: i }); }
    badges() { return tier('预存回放', '教师 Mac 上实跑（B2、B4、B3、B6），页面回放保存的结果'); }
    onClick(e) { const t = e.target.closest('[data-ol]'); if (t) this.set({ ocrLine: +t.dataset.ol }); }
    render() {
      const C = D.c04; const R = C.runs; let body = '';
      const zz = (r) => r.zaizhi?.zaizhi_lenient?.f1;
      if (this.s.step === 0 || this.s.step === 1) {
        const rows = this.s.step === 0 ? R.filter((r) => r.label.includes('零样本')) : R;
        body = `${this.s.step === 0 ? `<p>任务：从《宋史》列传里按规范 v0.2 抽 13 个字段（字、籍贯、出身、宰执任命……），每项写出原文依据；评分看其中 12 项：11 个单值字段逐项严格比对，宰执任命另算 F1。${esc(C.data)}。</p>` : ''}
          ${this.s.step === 0 ? `<p>先不训练，直接让模型做：${rows.map((r) => `${esc(r.label.replace('零样本', '').trim())} <b>${pct(r.macro_strict)}</b>`).join('、')}（11 个单值字段，严格）。逐项数字见右栏。</p>` : `<table class="items"><tr><th>模型</th><th class="num adv-cell">输出是合法 JSON</th><th class="num">11 个单值字段（严格）</th><th class="num">宰执任命 F1（宽松）</th></tr>
          ${rows.map((r) => `<tr class="${r.label.includes('LoRA') ? 'w13-hl' : ''}"><td>${esc(r.label)}</td><td class="num adv-cell">${pct(r.format_valid)}</td><td class="num"><b>${pct(r.macro_strict)}</b></td><td class="num">${zz(r) != null ? zz(r).toFixed(2) : '—'}</td></tr>`).join('')}</table>`}
          ${this.s.step === 0 ? '<p>不训练，模型越大越好：0.6B 连格式都常出错。</p>' : `<p>只用 120 段训练 LoRA，1.7B 就超过了不训练的 4B；4B 的宰执任命（一段里可能有好几次）从 ${zz(R[2]).toFixed(2)} 升到 ${zz(R[4]).toFixed(2)}。</p>`}
          <details class="adv"><summary>逐个字段</summary><table class="items"><tr><th>字段</th>${rows.map((r) => `<th class="num">${esc(r.label)}</th>`).join('')}</tr>${FIELDS.map((f) => `<tr><td>${f}</td>${rows.map((r) => `<td class="num">${pct(r.field_acc?.[f]?.strict, 0)}</td>`).join('')}</tr>`).join('')}</table><p class="sub">"严格"要求与标注一字不差；"宽松"允许多写或少写修饰语。</p></details>`;
      } else if (this.s.step === 2) {
        const E = C.example;
        const cell = (f, side) => { const x = E[side][f]; if (!x) return '—'; const v = x.pred == null ? '<span class="sub">（空）</span>' : esc(x.pred); return `<span class="${x.strict ? 'good' : x.lenient ? 'warn' : 'bad'}">${v}</span>`; };
        body = `<p>${esc(E.id)} 第 ${E.chunk} 段，逐项对照：</p><details><summary>原文（节录）</summary><blockquote class="w13-src">${esc(E.passage.slice(0, 260))}……</blockquote></details>
          <table class="items"><tr><th>字段</th><th>标注</th><th>4B 零样本</th><th>4B＋LoRA</th></tr>
          ${FIELDS.map((f) => `<tr><td>${f}</td><td>${E.zs[f]?.gold == null ? '<span class="sub">（原文未见）</span>' : esc(E.zs[f].gold)}</td><td>${cell(f, 'zs')}</td><td>${cell(f, 'ft')}</td></tr>`).join('')}</table>
          <p class="sub"><span class="good">绿</span>：严格对　<span class="warn">黄</span>：宽松对　<span class="bad">红</span>：错</p>
          <p>零样本漏了"出身"，微调后抽出了"舉進士"（标注是"舉進士，名在第二"，宽松算对）。</p>
          <p>"封爵"两个模型都写了"儀國公"，算错，可这一段原文里确实有"封儀國公"。标签规范（v0.2）定的口径是"原文所见<b>最后一个</b>封爵"：韓琦后来封魏國公，记在第 2 段，这一段就不记。120 段训练没能教会这条口径。错的不是认字，是<b>口径</b>：微调能教口径，但要有足够的例子。</p>`;
      } else if (this.s.step === 3) {
        const M = Object.fromEntries(D.ocr.models.map((m) => [m.key, m])); const pairs = [['hk_zs', 'hk_ft'], ['p_18', 'p_18_lang', 'p_18_lv']];
        const P = D.ocr.pages[0]; const l = P.lines[this.s.ocrLine] || P.lines[0];
        body = `<p>同一个 CODH 测试集（${num(M.hk_zs.n)} 行），微调前后的字错误率：</p>
          <table class="items"><tr><th>路线</th><th class="num">零样本</th><th class="num">微调后</th><th class="adv-cell">做法</th></tr>
          <tr><td>honkoku-ocr（流水线）</td><td class="num">${pct(M.hk_zs.cer.fold_voicing)}</td><td class="num"><b>${pct(M.hk_ft.cer.fold_voicing)}</b></td><td class="adv-cell">全参数，みんなで翻刻约 4,000 行（按书留出 2 部验证），3 轮</td></tr>
          <tr><td>PaddleOCR-VL 1.8（视觉语言模型）</td><td class="num">${pct(M.p_18.cer.fold_voicing)}</td><td class="num"><span class="adv-inline">${pct(M.p_18_lang.cer.fold_voicing)} → </span><b>${pct(M.p_18_lv.cer.fold_voicing)}</b></td><td class="adv-cell">LoRA：只调语言部分 → 语言＋视觉</td></tr></table>
          <p>已经很好的模型，微调只提高一点；原本不会的模型，微调提高很多，但仍远不如专门的模型。</p>
          <p class="w13-pick">看一行：${P.lines.map((x, i) => `<button class="${i === this.s.ocrLine ? 'on' : ''}" data-ol="${i}">${i + 1}</button>`).join('')}</p>
          <div><img class="w13-oneline" src="${l.img}" alt=""><table class="items w13-ocr"><tr><th>金标准</th><td class="w13-gold">${esc(l.gold)}</td></tr>
          ${['hk_zs', 'hk_ft', 'p_18', 'p_18_lv'].map((k) => `<tr class="${k.endsWith('_zs') || k === 'p_18' ? 'adv' : ''}"><th>${esc(M[k].label)}</th><td>${l.preds[k] ? diffMark(l.gold, l.preds[k]) : '<span class="sub">（空）</span>'}</td></tr>`).join('')}</table></div>
          <div class="adv card"><h4>两处要照实说</h4><ul>
          <li>honkoku-ocr 微调后，常见字更准，<b>罕见字反而变差</b>${M.hk_zs.by_freq && M.hk_ft.by_freq ? `（${pct(M.hk_zs.by_freq.rare)} → ${pct(M.hk_ft.by_freq.rare)}）` : ''}：几千行新数据里罕见字太少，模型往常见字上靠。</li>
          <li>第一次"连视觉一起调"其实没生效：训练工具的固定名单里没有视觉模块，结果与只调语言<b>一字不差</b>（${pct(M.p_18_vis0.cer.fold_voicing)}）。改为逐个指定模块重训，才降到 ${pct(M.p_18_lv.cer.fold_voicing)}。分数完全相同，往往说明设置没起作用。</li></ul></div>`;
      } else {
        const T = C.train; const c17 = T['1.7B'].curve, c4 = T['4B'].curve; const O = D.ocr.train;
        body = `<p>王珪传抽取的 LoRA 训练（MLX，教师 Mac）：</p>
          <table class="items"><tr><th>模型</th><th class="num">训练用时</th><th class="num">内存峰值</th><th class="num adv-cell">最好的一步</th></tr>
          ${['1.7B', '4B'].map((k) => `<tr><td>Qwen3-${k}</td><td class="num">${Math.round(T[k].seconds / 60)} 分 ${T[k].seconds % 60} 秒</td><td class="num">${gb(T[k].peak_bytes)}</td><td class="num adv-cell">${T[k].best.best_iter} / ${T[k].best.last_iter}</td></tr>`).join('')}</table>
          ${lineChart([{ name: '4B 训练损失', pts: c4.train, cls: 's1' }, { name: '4B 验证损失', pts: c4.val, cls: 's2' }, { name: '1.7B 验证损失', pts: c17.val, cls: 's3' }], { ylab: '损失', xlab: '步数', marks: [{ x: T['4B'].best.best_iter, label: '4B 最好' }] })}
          <p>验证损失在第 ${T['4B'].best.best_iter} 步后不再下降，训练损失还在降：再练下去只是在背训练集。工具每隔 40 步存一次，我们取验证损失最低的那一份。</p>
          <div class="adv"><h4>识读模型的训练</h4><table class="items"><tr><th>训练</th><th class="num">用时</th><th>备注</th></tr>
          <tr><td>honkoku-ocr 全参数 3 轮</td><td class="num">${(O.hk_ft.seconds / 3600).toFixed(1)} 小时</td><td>第 2 轮验证损失最低（${Math.min(...O.hk_ft.epochs.map((x) => x.val))}）</td></tr>
          <tr><td>PaddleOCR-VL 1.8，LoRA 只调语言</td><td class="num">${Math.round(O.p_18_lang.seconds / 60)} 分钟</td><td></td></tr>
          <tr><td>PaddleOCR-VL 1.8，LoRA 语言＋视觉</td><td class="num">约 ${Math.floor(O.p_18_lv.seconds / 60)} 分钟</td><td>到 75 分钟上限截停（约 1.9 轮），验证损失仍在降</td></tr></table></div>`;
      }
      this.out(body + recNote(this.s.step === 3 ? D.sources.ocr : D.sources.c04));
    }
  }
  reg('w13-finetune', Finetune);

  /* ================= ⑦ 部署链 ================= */
  /* Qwen3-4B 每层的矩阵形状（据 Netron 截图与模型配置）；用于当场算适配器的参数数 */
  const MATS = [['q_proj', 2560, 4096], ['k_proj', 2560, 1024], ['v_proj', 2560, 1024], ['o_proj', 4096, 2560], ['gate_proj', 2560, 9728], ['up_proj', 2560, 9728], ['down_proj', 9728, 2560]];
  class Deploy extends Lab {
    get tpl() { return 'minmax(0,.9fr) minmax(0,1.35fr) minmax(0,1fr) minmax(0,1fr)'; }
    defaults() { return { step: 0, r: 8, layers: 16, shot: 0 }; }
    get activeStep() { return this.s.step; }
    onStep(i) { this.set({ step: i }); }
    badges() { return tier('预存回放', '教师 Mac 上实跑（B8、Netron 截图）') + (this.s.step === 3 ? tier('实际计算', '参数数由页面按公式计算') : ''); }
    onClick(e) { const t = e.target.closest('[data-shot]'); if (t) this.set({ shot: +t.dataset.shot }); }
    onInput(e) { const k = e.target.dataset.k; if (k) this.set({ [k]: Math.max(1, Math.min(64, +e.target.value || 1)) }); }
    render() {
      const P = D.deploy; const S = P.stages; let body = '';
      if (this.s.step === 0) {
        body = `<p>王珪传抽取的 4B 模型，从训练出来到能在本机随手调用，经过四种文件：</p>
          <div class="w13-chain">${S.map((x, i) => `<div class="w13-node"><b>${esc(x.label)}</b><span>${esc(x.fmt)}</span><span class="w13-size">${x.bytes > 1e9 ? gb(x.bytes) : (x.bytes / 1e6).toFixed(1) + ' MB'}</span><span class="sub">${esc(x.tool)}</span></div>${i < S.length - 1 ? '<i>→</i>' : ''}`).join('')}</div>
          <p>适配器只有几十 MB，但离不开原来的基座模型；合并以后是一个完整的模型（8 GB）；转成 GGUF 才能交给 Ollama；再量化到 4 位，只剩 2.5 GB。</p>
          <p class="sub">转换 ${P.convert_seconds} 秒，量化 ${P.quantize_seconds} 秒。llama.cpp：${esc(P.llamacpp)}</p>`;
      } else if (this.s.step === 1) {
        body = `<p>每走一步，都拿同样的 ${P.segments} 段测试重新考一次：</p>
          <table class="items"><tr><th>文件</th><th class="num">大小</th><th class="num">合法 JSON</th><th class="num">11 个单值字段（严格）</th><th class="adv-cell"></th><th class="num">考完用时</th></tr>
          ${S.map((x) => `<tr><td>${esc(x.label)}</td><td class="num">${x.bytes > 1e9 ? gb(x.bytes) : (x.bytes / 1e6).toFixed(1) + ' MB'}</td><td class="num ${x.format_valid < 1 ? 'bad' : ''}">${pct(x.format_valid)}</td><td class="num"><b>${pct(x.score)}</b></td><td class="adv-cell">${bar(x.score, x.score < 0.9 ? 'bad' : 'good')}</td><td class="num">${x.seconds ? x.seconds + ' 秒' : '—'}</td></tr>`).join('')}</table>
          <p>合并后分数不变，转 f16 只差 ${((S[1].score - S[2].score) * 100).toFixed(1)} 个百分点；量化到 4 位，快了一倍、小了三分之二，可是<b>格式坏了</b>：${P.segments} 段里有 ${Math.round((1 - S[3].format_valid) * P.segments)} 段不是合法 JSON。</p>`;
      } else if (this.s.step === 2) {
        const b = P.q4bad; const sn = esc(b.snippet).replace('&quot;&quot;, ', '<mark class="ins-c">&quot;&quot;, </mark>');
        body = `<p>${esc(b.id)} 第 ${b.chunk} 段，量化后的输出（节录）：</p><pre class="srcbox">${sn}</pre>
          <p>"卒年"一项多出一个 <code>"",</code>，整段 JSON 就读不进去了。出错的几段都是这个位置、这个样子——不是偶然，是量化后模型的一个系统性小毛病。</p>
          <div class="adv card"><p>只为诊断：把这一处删掉再评分，合法率 ${pct(P.repaired_diag.format_valid)}、单值字段 ${pct(P.repaired_diag.macro_strict)}，与量化前相近。课上不这样"修"：实际使用时要么不量化到这么低，要么在程序里检查格式、出错重试。</p></div>`;
      } else {
        const N = P.netron; const x = N[this.s.shot] || N[0]; const r = this.s.r, L = this.s.layers;
        const per = MATS.map(([n, d, k]) => ({ n, d, k, p: r * (d + k) })); const tot = per.reduce((a, b) => a + b.p, 0) * L;
        body = `<p class="w13-pick">用 Netron 打开：${N.map((n, i) => `<button class="${i === this.s.shot ? 'on' : ''}" data-shot="${i}">${esc(n.cap)}</button>`).join('')}</p>
          <div><div class="w13-netron"><img src="${esc(x.src)}" alt="${esc(x.cap)}" loading="lazy"><p class="sub">原图顶部 ${x.shown[1]} 像素（全长 ${num(x.full[1])}）；完整原图：<code>${esc(x.orig)}</code></p></div>
          <div><ul><li><b>safetensors</b> 只存数字表：一块块矩阵，彼此没有连线。</li><li><b>GGUF</b> 还记着架构，Netron 能画出结构图；维度顺序与 safetensors 相反（2560×151936 对 151936×2560）。</li><li><b>ONNX</b> 存整张计算图；int8 版本能看到量化算子 DynamicQuantizeLinear、ConvInteger。</li></ul>
          <div class="card"><h4>当场算：适配器有多少个数</h4><p>秩 r <input type="number" data-k="r" value="${r}" min="1" max="64" style="width:4em">，层数 <input type="number" data-k="layers" value="${L}" min="1" max="64" style="width:4em"></p>
          <table class="items">${per.map((m) => `<tr><td>${m.n}</td><td class="num">${r}×(${m.d}+${m.k})</td><td class="num">${num(m.p)}</td></tr>`).join('')}</table>
          <p>每层 ${num(tot / L)} × ${L} 层 = <b>${num(tot)}</b> 个数，每个 4 字节 ≈ <b>${(tot * 4 / 1e6).toFixed(1)} MB</b>。${r === 8 && L === 16 ? `与训练日志的"可训练参数 7.340M"、文件大小 ${(S[0].bytes / 1e6).toFixed(1)} MB 对得上。` : '改回秩 8、16 层，看能否对上训练日志。'}</p></div></div></div>`;
      }
      this.out(body + recNote(D.sources.deploy));
    }
  }
  reg('w13-deploy', Deploy);
})();
