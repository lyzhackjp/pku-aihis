/* 第十三周 ⑦：部署链｜候选，未经教师确认｜2026-12-07
   全部数字取自 data/w13-data.js（由 scripts/build-data.py 从教师 Mac 上的运行记录生成）。 */
(() => {
  'use strict';
  const { D, esc, tier, tabs, Lab, pct, num, gb, diffMark, bar, lineChart } = window.W13;
  const reg = (n, c) => window.Deck.register(n, c);
  const recNote = (list) => `<p class="sub w13-rec">运行记录：${(list || []).map((x) => `<code>${esc(x)}</code>`).join('、')}</p>`;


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
