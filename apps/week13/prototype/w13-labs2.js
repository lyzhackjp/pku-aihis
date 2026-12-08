/* 第十三周 ②③：NDL 转换脚本走一遍、PARSeq 数据增强｜候选，未经教师确认｜2026-12-07
   由 demo/02_ndl_converter、demo/03_parseq_augment 的独立页改成组件；数据原样取自 data/w13-ndl.js、w13-aug.js（D23 云端实测）。 */
(() => {
  'use strict';
  const { esc, tier, Lab, pct } = window.W13;
  const reg = (n, c) => window.Deck.register(n, c);

  /* ================= ② NDL 转换脚本 ================= */
  class NdlConv extends Lab {
    defaults() { return { step: 0, run: 0, order: 0 }; }
    get activeStep() { return this.s.step; }
    onStep(i) { this.set({ step: i }); }
    badges() { return tier('预存回放', '命令与输出由 agent 2026-12-07 在云端实际运行后录下（D23）'); }
    onClick(e) { const r = e.target.closest('[data-run],[data-order]'); if (!r) return; if (r.dataset.run) this.set({ run: +r.dataset.run }); if (r.dataset.order) this.set({ order: +r.dataset.order }); }
    render() {
      const D = window.W13_NDLCONV; if (!D) return this.out('<p class="bad">没有载入 data/w13-ndl.js。</p>');
      const s = this.s; let h = '';
      if (s.step === 0) {
        h = `<p>说明书（train/README.md）的做法：把 parseqcode 里的东西复制进 PARSeq 仓库，行图和录文放进 honkoku_rawdata/，执行转换脚本。照做，一共试了三次。</p>
          <p class="w13-pick">${D.steps.map((x, i) => `<button class="${i <= s.run ? 'on' : ''}" data-run="${i}">第 ${i + 1} 次：${esc(x.t)}</button>`).join('')}</p>
          ${D.steps.slice(0, s.run + 1).map((x) => `<div class="card"><b>${esc(x.t)}</b><pre class="srcbox">$ ${esc(x.cmd).replace(/\n/g, '\n$ ')}\n${esc(x.out)}</pre><p>${esc(x.note)}</p></div>`).join('')}
          <div class="adv card"><p>说明书与代码分开维护，代码改了名、挪了位置，说明书没跟上；训练一节还提到仓库里没有的 main_tiny256.yaml。四处出入都不难修，但都要读报错、读代码才找得到。拿别人的训练流程来用，第一步是把它真跑一遍。</p></div>`;
      } else if (s.step === 1) {
        h = `<p>${esc(D.image.rule)}</p><div class="w13-gallery">${D.image.examples.map((e, i) => `<figure class="card${i ? ' adv' : ''}"><div class="w13-split"><img src="${e.img_before}" style="height:200px" alt=""><div><img src="${e.img_after}" style="max-width:100%" alt=""><figcaption class="sub">${e.before.join('×')} → ${e.after.join('×')}</figcaption><p>${esc(e.text)}</p></div></div></figure>`).join('')}</div>${D.image.examples.length > 1 ? `<p class="sub">另 ${D.image.examples.length - 1} 个例子在进阶层。</p>` : ''}
          <div class="adv card"><p>缩小后高只有三四十到五十几像素；训练配置再拉成高 16、宽 384／512／768（分别读 50、75、100 字）。一行竖排文字最后成了一条细长的横带，这正是下一页（③）那组增强参数出问题的原因。</p></div>`;
      } else if (s.step === 2) {
        const c = D.charset;
        h = `<p>NDL 的字表有 <b>${c.size}</b> 个字。这两部书 ${c.lines} 行里，有 <b>${c.bad_lines}</b> 行含字表外的字：<b>${esc(c.bad_chars.split('').join('、'))}</b>。</p>
          <table class="items">${c.examples.map((t) => `<tr><td>${esc(t).replace(new RegExp(`[${c.bad_chars}]`, 'g'), (m) => `<mark class="sub-c">${m}</mark>`)}</td></tr>`).join('')}</table><p>${esc(c.note)}</p>`;
      } else if (s.step === 3) {
        const sp = D.split;
        h = `<p>${esc(sp.rule)}这 48 行里，进验证的只有 2 行。</p>
          <p class="w13-pick">${sp.orders.map((o, i) => `<button class="${i === s.order ? 'on' : ''}" data-order="${i}">${esc(o.name)}</button>`).join('')}</p>
          <div class="card">同一个种子 0，进验证的是：<b>${sp.orders[s.order].val.map(esc).join('</b>、<b>')}</b></div><p>${esc(sp.note)}</p>
          <p class="sub">重复录文：${esc(sp.dup.text)}（${sp.dup.ids.map(esc).join('、')}）</p>
          <div class="adv card"><p>对照本讲导入页（④）：按书留出与随机划分，小网络的分数差了十几个百分点。按行随机划分量出的分数，说的是"见过这部书以后"认得多好。</p></div>`;
      } else {
        const l = D.load;
        h = `<p>转换脚本只把图和标签装进 LMDB 文件；PARSeq 训练时读文件，还要再处理一遍标签。用 PARSeq 自己的 LmdbDataset 读本次生成的训练集（46 行）：</p>
          <table class="items"><tr><th>设置</th><th class="num">留下</th></tr>${l.rows.map((r) => `<tr><td>${esc(r.name)}</td><td class="num ${r.kept ? 'good' : 'bad'}">${r.kept} / ${r.of}</td></tr>`).join('')}</table>
          <div class="card">读进来以后被改动的标签：<br>${esc(l.changed.from).replace('杦', '<mark class="sub-c">杦</mark>')}<br>→ ${esc(l.changed.to)}</div><p>${esc(l.note)}</p>
          <div class="adv card"><p>PARSeq 原为英文街景文字设计，默认把标签"正规化"成 ASCII。NDL 在三份训练配置里都写了 <code>normalize_unicode: false</code>、<code>remove_whitespace: false</code>；直接用默认值，训练集会是空的。</p></div>`;
      }
      this.out(h + `<p class="sub w13-rec">${esc(D.meta.repo)} 提交 ${esc(D.meta.commit.slice(0, 7))}（${esc(D.meta.commit_date)}）｜${esc(D.meta.run)}｜记录：<code>第十三周/runs/records/D23_cloud_20261207/</code></p>`);
    }
  }
  reg('w13-ndl-conv', NdlConv);

  /* ================= ③ PARSeq 数据增强 ================= */
  const ZH = { AutoContrast: '自动对比度', Equalize: '直方图均衡', Invert: '黑白反转', Rotate: '旋转', PosterizeIncreasing: '减少色阶', SolarizeIncreasing: '亮部反转', SolarizeAdd: '加亮后反转', ColorIncreasing: '饱和度', ContrastIncreasing: '对比度', BrightnessIncreasing: '亮度', ShearX: '水平错切', ShearY: '垂直错切', TranslateXRel: '左右平移', TranslateYRel: '上下平移', GaussianBlur: '模糊', PoissonNoise: '噪点' };
  const GEO = ['Rotate', 'ShearX', 'ShearY', 'TranslateXRel', 'TranslateYRel'];
  class Augment extends Lab {
    get tpl() { return 'minmax(0,1.2fr) minmax(0,1fr) minmax(0,1.1fr)'; }
    defaults() { return { step: 0, im: 0, op: 10 }; }
    get activeStep() { return this.s.step; }
    onStep(i) { this.set({ step: i }); }
    badges() { return tier('预存回放', '图像与数字由 agent 用 PARSeq 原样代码算出后存下（D23）'); }
    onClick(e) { const t = e.target.closest('[data-im],[data-op]'); if (!t) return; if (t.dataset.im) this.set({ im: +t.dataset.im }); if (t.dataset.op) this.set({ op: +t.dataset.op }); }
    render() {
      const D = window.W13_AUG; if (!D) return this.out('<p class="bad">没有载入 data/w13-aug.js。</p>');
      const s = this.s; const I = D.images[s.im] || D.images[0]; let h = s.step === 0 ? `<p class="w13-pick">行图：${D.images.map((x, i) => `<button class="${i === s.im ? 'on' : ''}" data-im="${i}">${esc(x.text)}</button>`).join('')}</p>` : `<p class="sub">行图：${esc(I.text)}（在第 1 栏换）</p>`;
      if (s.step === 0) {
        const o = I.single[s.op] || I.single[0]; const a = o.args && o.args.length ? `（参数 ${o.args.join('，')}）` : '';
        const k = GEO.includes(o.op) ? Object.entries(I.ink.single).filter(([n]) => n.startsWith(o.op + '(') && n.endsWith('|A')) : [];
        h += `<p class="w13-pick">${I.single.map((x, i) => `<button class="${i === s.op ? 'on' : ''} ${GEO.includes(x.op) ? 'geo' : ''}" data-op="${i}">${ZH[x.op] || x.op}</button>`).join('')}</p>
          <p class="sub">带棕色边框的改变形状、位置；其余只改颜色、清晰度。PARSeq 的默认设置：${D.meta.ops.length} 种里每次抽 ${D.meta.num_layers} 种，每种以 ${D.meta.prob} 的概率生效，强度 ${D.meta.magnitude}。</p>
          <div class="w13-split"><figure><img class="w13-tall" src="${I.orig}" alt="原图"><figcaption class="sub">原图 ${I.size.join('×')}</figcaption></figure><figure><img class="w13-tall" src="${o.img}" alt=""><figcaption class="sub">${ZH[o.op]}${esc(a)}，${o.out_size.join('×')}</figcaption></figure>
          <div class="card"><b>标签仍是：</b>${esc(I.text)}${k.length ? `<p>字迹还剩：${k.map(([, v]) => `<b class="${v < 0.8 ? 'bad' : ''}">${pct(v)}</b>`).join('、')}<span class="sub">（正、反两个方向）</span></p>` : ''}${o.op === 'ShearX' ? '<p class="bad">这一行几乎整个被推出了画面，标签却还是一整行字。</p>' : ''}</div></div>`;
      } else if (s.step === 1) {
        h += `<p>训练时每取一次图，就随机抽 3 种操作，各以一半的概率生效。同一行图抽 8 次（种子 0—7）；灰色是抽到了没生效。</p>
          <div class="w13-gallery">${I.combo.map((c, i) => `<figure class="card${i > 1 ? ' adv' : ''}"><img class="w13-mid" src="${c.img}" alt=""><figcaption class="sub">${c.steps.map((x) => x.skipped ? `<span style="color:#aaa">${ZH[x.op]}</span>` : `<b>${ZH[x.op]}</b>${x.args && x.args.length ? '（' + x.args.join('，') + '）' : ''}`).join(' → ')}</figcaption></figure>`).join('')}</div>${I.combo.length > 2 ? `<p class="sub">另 ${I.combo.length - 2} 次在进阶层。</p>` : ''}`;
      } else {
        const A = I.ink.A, B = I.ink.B, M = D.minhon;
        h += `<p>只看改变形状、位置的五种操作，按 PARSeq 的抽法各抽 500 次，量字迹还剩多少（把字迹单独做成一张图，用同样的操作变换，比较前后总量）。A：竖排原样；B：先转成横排——NDLOCR-Lite 的做法（②第 2 步）。</p>
          <table class="items"><tr><th>这一行图</th><th class="num">平均保留</th><th class="num">丢掉 20% 以上</th></tr>
          <tr><td>A 竖排原样</td><td class="num">${pct(A.mean_kept)}</td><td class="num bad">${pct(A.share_lost_over_20pct)}</td></tr><tr><td>B 转成横排</td><td class="num">${pct(B.mean_kept)}</td><td class="num bad">${pct(B.share_lost_over_20pct)}</td></tr></table>
          <h4>换成 NDL 真正用的数据</h4><p>${esc(M.src)}：丢掉 20% 以上的比例平均 <b class="bad">${pct(M.lost20)}</b>，行越长越多：</p>
          <table class="items"><tr><th>宽是高的</th><th class="num">行数</th><th class="num">丢掉 20% 以上</th></tr>${M.bins.map((b) => `<tr><td>${b.label}</td><td class="num">${b.n}</td><td class="num">${pct(b.lost20)}</td></tr>`).join('')}</table>
          <p class="sub">15 倍以上只有 1 行，数字不稳。</p>
          <div class="adv card"><h4>为什么</h4><p>PARSeq 的默认输入是高 32、宽 128（宽是高的 4 倍），参数写死在代码里：水平错切 0.9、垂直错切 0.2、上下平移 0.30（强度 5 时减半）。垂直错切 0.1，就是每往右一个像素上下挪 0.1 个像素：4 倍宽的单词图，最右端挪 0.4 个图高；十倍宽的一行古籍，最右端挪出差不多一整个图高，一半的字出了画面。</p>
          <table class="items"><tr><th>操作（强度 5）</th><th class="num">A 竖排</th><th class="num">B 横排</th></tr>${[...new Set(Object.keys(I.ink.single).map((n) => n.split('|')[0]))].map((n) => `<tr><td>${ZH[n.split('(')[0]]} ${n.slice(n.indexOf('('))}</td>${['A', 'B'].map((m) => { const v = I.ink.single[n + '|' + m]; return `<td class="num ${v < 0.8 ? 'bad' : ''}">${pct(v)}</td>`; }).join('')}</tr>`).join('')}</table>
          <p>这组参数在 NDLOCR-Lite 里原样沿用。模型因此学到了什么，没有训练实验不能下结论；能确定的是：在 NDL 那种行图上，平均约每 16 个增强样本就有 1 个图与标签对不上。</p></div>`;
      }
      this.out(h + `<p class="sub w13-rec">PARSeq 提交 ${esc(D.meta.parseq.slice(0, 7))} 的 strhub/data/augment.py｜${esc(D.meta.env)}｜记录：<code>第十三周/runs/records/D23_cloud_20261207/</code></p>`);
    }
  }
  reg('w13-augment', Augment);
})();
