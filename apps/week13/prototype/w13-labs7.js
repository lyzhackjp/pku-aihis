/* 第十三周 D22：动手全流程｜候选，未经教师确认｜2026-12-08
   教师 2026-12-08 定：新加一页；教师在投影用的本机上演示固定流程，学生可以跟做；用中文形近字（公开字体合成），
   采集、标注、划分照固定方案一步步点，不做现场采集。八站：定任务 → 看数据 → 划分 → 训练 → 评估 → 适配 → 导出再考 → 模型卡。
   计算一律用纯 JavaScript 后台线程（与 D07、D12 的后备引擎同一份经梯度检验的代码）：种子固定，用 Chrome 的电脑之间结果相同，学生跟做时可以对数。
   全部在本浏览器里完成，不联网、不上传。 */
(() => {
  'use strict';
  const { esc, tier, Lab, pct, num, bar, lineChart, download } = window.W13;
  const reg = (n, c) => window.Deck.register(n, c);
  const TR = () => window.W13.train;

  /* ---------- 固定方案 ---------- */
  const SET = 'glyph';
  const FONT = { song: 0, hei: 1, kai: 2, fang: 3 }; // 与数据里的组号一致：思源宋体、思源黑体、霞鹜文楷、朱雀仿宋
  const PLAN = { trainPer: 64, shots: 15, epochs: 12, lr: 0.001, bs: 64, seed: 13, adaptEpochs: 30, adaptBs: 32 };
  const METHODS = [['last', '只训最后一层'], ['lora', 'LoRA（fc1，秩 4）'], ['full', '全参数微调']];
  const GROUPS = ['己已巳', '戊戌戍戎', '未末', '日曰'];
  const MIN = [4, 6, 5, 9, 10, 9, 8, 6]; // 每站建议用时（分钟），合计约 57 分钟

  /* ---------- 后台线程：模型都留在线程里，主线程只收数字 ---------- */
  function pipeMain() {
    const C = self.PureCNN; const M = {}; let X, Y, nc;
    const LAYERS = ['c1', 'c2', 'c3', 'fc1', 'fc2'];
    const norm = (a) => { let s = 0; for (const v of a) s += v * v; return Math.sqrt(s); };
    const dnorm = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; s += d * d; } return Math.sqrt(s); };
    const softmax = (z) => { const m = Math.max(...z); const e = Array.from(z, (v) => Math.exp(v - m)); const t = e.reduce((a, b) => a + b, 0); return e.map((v) => v / t); };
    /* LoRA 的有效改动：B·A，形状同 fc1.w（64×512） */
    const loraDelta = (n, layer) => { const r = n.lora[layer]; if (!r) return null; const [o, i] = layer === 'fc1' ? [64, 512] : [n.nc, 64]; const A = n.P[layer + '.A'], B = n.P[layer + '.B']; const D = new Float32Array(o * i);
      for (let k = 0; k < o; k++) for (let j = 0; j < i; j++) { let t = 0; for (let q = 0; q < r; q++) t += B[k * r + q] * A[q * i + j]; D[k * i + j] = t; } return D; };
    const layerChange = (n, ref) => LAYERS.map((L) => { const w = L + '.w'; const ld = loraDelta(n, L); const d = ld ? norm(ld) : dnorm(n.P[w], ref.P[w]); return d / (norm(ref.P[w]) || 1); });
    const setTrain = (net, m) => {
      if (m === 'full') net.trainable = new Set(Object.keys(net.P));
      else if (m === 'last') net.trainable = new Set(['fc2.w', 'fc2.b']);
      else if (m === 'lora') { C.addLoRA(net, 'fc1', 4, 11); net.trainable = new Set(['fc1.A', 'fc1.B']); }
    };
    const img = (i) => X.subarray(i * 1024, i * 1024 + 1024);
    const predict = (net, idx) => { const out = new Int8Array(idx.length); idx.forEach((i, j) => { const z = C.forward(net, img(i), false); let b = 0; for (let k = 1; k < z.length; k++) if (z[k] > z[b]) b = k; out[j] = b; }); return out; };
    const probs = (net, idx) => idx.map((i) => softmax(C.forward(net, img(i), false)));
    self.onmessage = (ev) => {
      const m = ev.data; const reply = (o) => self.postMessage({ rid: m.rid, ...o });
      try {
        if (m.cmd === 'load') { X = m.X; Y = m.Y; nc = m.nc; reply({ ok: 1 }); }
        else if (m.cmd === 'init') { M.init = C.makeNet(nc, m.seed); reply({ probes: probs(M.init, m.probes), c1: M.init.P['c1.w'].slice() }); }
        else if (m.cmd === 'base') {
          const net = C.makeNet(nc, m.seed); M.init = C.cloneNet(net); const opt = C.makeAdam(net, m.lr); const r = C.rng(m.seed + 1); let best = -1, bn = null, be = 0;
          for (let e = 0; e < m.epochs; e++) {
            const prev = C.cloneNet(net);
            const t0 = performance.now(); const loss = C.trainEpoch(net, opt, X, Y, m.train, m.bs, r); const sec = (performance.now() - t0) / 1000;
            const val = C.accuracy(net, X, Y, m.val); const tr = C.accuracy(net, X, Y, m.trainSub);
            if (val > best) { best = val; bn = C.cloneNet(net); be = e + 1; }
            const fd = new Float32Array(net.P['fc2.w'].length); for (let k = 0; k < fd.length; k++) fd[k] = net.P['fc2.w'][k] - M.init.P['fc2.w'][k];
            self.postMessage({ rid: m.rid, progress: { e: e + 1, loss, val, tr, sec, rel: layerChange(net, prev), cum: layerChange(net, M.init), c1: net.P['c1.w'].slice(), fc2d: fd, probes: probs(net, m.probes) } });
          }
          M.base = bn; reply({ bestEpoch: be, best });
        } else if (m.cmd === 'predict') reply({ pred: predict(M[m.id], m.idx) });
        else if (m.cmd === 'adapt') {
          const net = C.cloneNet(M[m.from]); setTrain(net, m.meth); const nt = C.countTrainable(net); const opt = C.makeAdam(net, m.lr); const r = C.rng(m.seed);
          const t0 = performance.now();
          for (let e = 0; e < m.epochs; e++) { C.trainEpoch(net, opt, X, Y, m.idx, m.bs, r); if ((e + 1) % 5 === 0) self.postMessage({ rid: m.rid, progress: { e: e + 1 } }); }
          M[m.id] = net; reply({ trainable: nt, sec: (performance.now() - t0) / 1000, change: layerChange(net, M[m.from]), frozen: LAYERS.map((L) => !(net.trainable.has(L + '.w') || net.trainable.has(L + '.A'))) });
        } else if (m.cmd === 'explain') {
          /* 一张图走一遍：前向各层的激活、11 个概率、损失；再反向一次，得到每个参数的梯度（不更新） */
          const net = M[m.id]; const tmp = { ...net, trainable: new Set(Object.keys(net.P)) }; const c = C.forward(net, img(m.i), true);
          const G = {}; for (const k of tmp.trainable) G[k] = new Float32Array(net.P[k].length); const y = Y[m.i];
          const p = softmax(c.f2.y); const loss = C.backward(tmp, c, y, G); const gn = {}; for (const k in G) gn[k] = norm(G[k]);
          reply({ y, p, loss, z: Array.from(c.f2.y), a1: c.a1, a2: c.a2, a3: c.a3, x3: c.p3.y, h: c.h, gn, gfc2: G['fc2.w'], gfc2b: G['fc2.b'], P: { 'c1.w': net.P['c1.w'], 'c1.b': net.P['c1.b'], 'fc2.w': net.P['fc2.w'], 'fc2.b': net.P['fc2.b'] } });
        } else if (m.cmd === 'get') { const n = M[m.id]; const P = {}; for (const k in n.P) P[k] = n.P[k].slice(); reply({ nc: n.nc, P, lora: { ...n.lora } }); }
        else if (m.cmd === 'put') { M[m.id] = { nc: m.nc, P: m.P, lora: {}, trainable: new Set(Object.keys(m.P)) }; reply({ ok: 1 }); }
      } catch (err) { reply({ err: err.message }); }
    };
  }

  /* ---------- 小工具 ---------- */
  const imgCache = new Map();
  function glyph(d, i) {
    if (imgCache.has(i)) return imgCache.get(i);
    const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const im = g.createImageData(32, 32);
    for (let p = 0; p < 1024; p++) { const v = Math.round(255 * (1 - d.X[i * 1024 + p])); im.data[p * 4] = im.data[p * 4 + 1] = im.data[p * 4 + 2] = v; im.data[p * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); const u = c.toDataURL(); imgCache.set(i, u); return u;
  }
  const gimg = (d, i, cap = '') => `<figure class="w13-gl"><img src="${glyph(d, i)}" alt=""><figcaption>${cap}</figcaption></figure>`;
  const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const shuffle = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const accOf = (pred, idx, d) => { let ok = 0; idx.forEach((i, j) => { ok += pred[j] === d.Y[i]; }); return idx.length ? ok / idx.length : 0; };
  const kb = (n) => (n / 1024).toFixed(0) + ' KB';
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const now = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`; };

  /* ---------- 可视化小工具 ---------- */
  const LNAME = [['c1', '卷积 1'], ['c2', '卷积 2'], ['c3', '卷积 3'], ['fc1', '全连接 1'], ['fc2', '全连接 2（输出）']];
  const div = (v, m) => { const t = Math.max(-1, Math.min(1, v / (m || 1))); return t >= 0 ? `rgb(${255 - Math.round(t * 200)},${255 - Math.round(t * 120)},255)` : `rgb(255,${255 + Math.round(t * 170)},${255 + Math.round(t * 190)})`; };
  /* 数组画成一张小图：pos＝只有非负值（激活），用白→深蓝；否则红蓝两色 */
  function mapImg(a, off, w, h, scale, { pos = true, max = null } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); const im = g.createImageData(w, h);
    let m = max; if (m == null) { m = 1e-9; for (let i = 0; i < w * h; i++) m = Math.max(m, Math.abs(a[off + i])); }
    for (let i = 0; i < w * h; i++) { const v = a[off + i] / m; let r, gg, b; if (pos) { const t = Math.max(0, Math.min(1, v)); r = 255 - t * 225; gg = 255 - t * 180; b = 255 - t * 90; } else { const t = Math.max(-1, Math.min(1, v)); if (t >= 0) { r = 255 - t * 200; gg = 255 - t * 120; b = 255; } else { r = 255; gg = 255 + t * 170; b = 255 + t * 190; } }
      im.data[i * 4] = r; im.data[i * 4 + 1] = gg; im.data[i * 4 + 2] = b; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); return `<img class="w13-map" src="${c.toDataURL()}" style="width:${w * (scale[0] || scale)}px;height:${h * (scale[1] || scale)}px" alt="">`;
  }
  /* 第一层 8 个 3×3 卷积核（纯 JS 的排法：o*9 + ky*3 + kx） */
  function filters(w, m) { return `<div class="w13-filt">${[...Array(8).keys()].map((o) => `<span>${[...Array(9).keys()].map((k) => `<i style="background:${div(w[o * 9 + k], m)}"></i>`).join('')}</span>`).join('')}</div>`; }
  const maxAbs = (a) => { let m = 1e-9; for (const v of a) m = Math.max(m, Math.abs(v)); return m; };
  function probeBars(p, y, chars) { const mx = Math.max(...p); return `<div class="w13-pb">${p.map((v, k) => `<span class="${k === y ? 'y' : ''} ${v === mx ? 'top' : ''}" title="${chars[k]} ${(v * 100).toFixed(1)}%"><i style="height:${Math.max(1, v * 100)}%"></i><b>${chars[k]}</b></span>`).join('')}</div>`; }
  const spark = (vals, w = 120, h = 26) => vals.length < 2 ? '' : `<svg class="w13-spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><polyline points="${vals.map((v, i) => `${(i / (vals.length - 1)) * (w - 2) + 1},${h - 1 - v * (h - 2)}`).join(' ')}"/></svg>`;
  const f3 = (v) => (Math.abs(v) < 0.0005 && v !== 0 ? v.toExponential(1) : v.toFixed(3));

  /* 固定划分：宋、黑每字每字体 64 张训练、16 张作旧字体测试；仿宋整种作验证；文楷每字 15 张适配、其余作新字体测试 */
  function makeSplit(d) {
    const r = rng(PLAN.seed); const S = { train: [], oldTest: [], val: [], adapt: [], newTest: [] };
    for (let c = 0; c < d.nc; c++) {
      for (const g of [FONT.song, FONT.hei]) { const ix = shuffle([...Array(d.N).keys()].filter((i) => d.G[i] === g && d.Y[i] === c), r); S.train.push(...ix.slice(0, PLAN.trainPer)); S.oldTest.push(...ix.slice(PLAN.trainPer)); }
      S.val.push(...[...Array(d.N).keys()].filter((i) => d.G[i] === FONT.fang && d.Y[i] === c));
      const ix = shuffle([...Array(d.N).keys()].filter((i) => d.G[i] === FONT.kai && d.Y[i] === c), r); S.adapt.push(...ix.slice(0, PLAN.shots)); S.newTest.push(...ix.slice(PLAN.shots));
    }
    S.trainSub = shuffle(S.train, rng(PLAN.seed + 5)).slice(0, 300);
    S.probes = ['戌', '戍', '末', '曰'].map((ch) => S.newTest.find((i) => d.chars[d.Y[i]] === ch));
    return S;
  }
  /* 合并 LoRA：fc1.w[o,i] += Σ_r B[o,r]·A[r,i]，得到不带适配器的独立模型 */
  function merge(m) {
    const P = { ...m.P }; const r = m.lora.fc1;
    if (r) { const W = P['fc1.w'].slice(), A = P['fc1.A'], B = P['fc1.B']; for (let o = 0; o < 64; o++) for (let i = 0; i < 512; i++) { let s = 0; for (let k = 0; k < r; k++) s += B[o * r + k] * A[k * 512 + i]; W[o * 512 + i] += s; } P['fc1.w'] = W; delete P['fc1.A']; delete P['fc1.B']; }
    return P;
  }
  function toFile(P, d, kind, meta) {
    const T = {};
    for (const k of Object.keys(P).sort()) {
      if (kind === 'int8' && k.endsWith('.w')) { const a = P[k]; let mx = 0; for (const v of a) mx = Math.max(mx, Math.abs(v)); const sc = mx / 127 || 1; const q = new Int8Array(a.length); for (let i = 0; i < a.length; i++) q[i] = Math.round(a[i] / sc); T[k] = { dtype: 'int8', scale: sc, n: a.length, b64: b64(new Uint8Array(q.buffer)) }; }
      else T[k] = { dtype: 'float32', n: P[k].length, b64: b64(new Uint8Array(P[k].buffer.slice(P[k].byteOffset, P[k].byteOffset + P[k].byteLength))) };
    }
    return JSON.stringify({ format: 'w13-glyph-cnn', version: 1, kind, classes: d.chars, input: '32×32 灰度，黑字白底，0—1', ...meta, tensors: T });
  }
  function fromFile(text) {
    const o = JSON.parse(text); if (o.format !== 'w13-glyph-cnn') throw new Error('不是本页导出的模型文件'); const P = {};
    for (const [k, t] of Object.entries(o.tensors)) { const u = unb64(t.b64); if (t.dtype === 'int8') { const q = new Int8Array(u.buffer); P[k] = Float32Array.from(q, (v) => v * t.scale); } else P[k] = new Float32Array(u.buffer); }
    return { P, nc: o.classes.length, kind: o.kind };
  }

  /* ---------- 组件 ---------- */
  class Pipe extends Lab {
    get noFlow() { return true; }
    defaults() { return { step: 0 }; }
    get activeStep() { return this.s.step; }
    onStep(i) { this.set({ step: i }); }
    badges() { return tier('实际计算', '在这台电脑的浏览器里当场训练、评估、适配、导出；纯 JavaScript 后台线程，种子固定，用 Chrome 的电脑之间结果相同') + ' <span class="sub">不联网、不上传</span>'; }
    connectedCallback() { this.R = { log: [] }; this.rid = 0; this.cbs = {}; super.connectedCallback(); }
    disconnectedCallback() { if (this.w) this.w.terminate(); }
    worker() {
      if (this.w) return this.w;
      const src = `(${TR().pureSrc})(self);\n(${pipeMain.toString()})();`; const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
      const w = this.w = new Worker(url); URL.revokeObjectURL(url);
      w.onmessage = (ev) => { const m = ev.data; const cb = this.cbs[m.rid]; if (!cb) return; if (m.progress) { cb.p && cb.p(m.progress); return; } delete this.cbs[m.rid]; if (m.err) cb.bad(new Error(m.err)); else cb.ok(m); };
      w.onerror = (e) => { Object.values(this.cbs).forEach((cb) => cb.bad(new Error(e.message || '后台线程出错'))); this.cbs = {}; };
      return w;
    }
    call(cmd, o = {}, p) { return new Promise((ok, bad) => { const rid = ++this.rid; this.cbs[rid] = { ok, bad, p }; this.worker().postMessage({ cmd, rid, ...o }); }); }
    async act(name, fn) { if (this.busy) return; this.busy = name; this.R.err = ''; this.render(); try { await fn(); } catch (err) { this.R.err = err.message; } this.busy = ''; this.render(); }
    note(t) { this.R.log.push(`${now()}　${t}`); }
    onClick(e) {
      const b = e.target.closest('[data-p]'); if (!b || b.disabled) return; const k = b.dataset.p;
      if (k === 'next') return this.set({ step: Math.min(7, this.s.step + 1) });
      if (k === 'playcalc') { const i = this.R.S.probes[this.pi || 0]; const ex = this.R.ex?.[this.mid + ':' + i]; if (!ex) return; return window.W13.calcPlay({ X: this.R.d.X, i, ex, chars: [...this.R.d.chars], lr: PLAN.lr, model: this.mid === 'base' ? `训练好的基础模型，第 ${this.R.T.best} 轮` : '随机初始的网络，还没训练' }); }
      if (k === 'pick') { this.R.pick = b.dataset.m; return this.render(); }
      if (k === 'v4' || k === 'probe' || k === 'lay') {
        if (k === 'v4') this.v4 = b.dataset.v; if (k === 'probe') this.pi = +b.dataset.i; if (k === 'lay') this.lay = +b.dataset.l;
        if (['arch', 'calc'].includes(this.v4 || 'curve') && !this.busy && this.R.S) return this.act('ex', () => this.explain(this.mid, this.R.S.probes[this.pi || 0]));
        return this.render();
      }
      const f = this['do_' + k]; if (f) this.act(k, () => f.call(this, b));
    }
    onInput(e) {
      if (e.target.dataset.temp == null) return; const T = +e.target.value; const i = this.R.S.probes[this.pi || 0]; const ex = this.R.ex?.[this.mid + ':' + i]; if (!ex) return;
      const m = Math.max(...ex.z.map((v) => v / T)); const ee = ex.z.map((v) => Math.exp(v / T - m)); const t = ee.reduce((a, b) => a + b, 0); const p = ee.map((v) => v / t); const ch = [...this.R.d.chars];
      this.querySelector('[data-tempv]').textContent = T.toFixed(1); this.querySelector('[data-tempout]').innerHTML = this.tempOut(p, ex.y, ch);
    }
    tempOut(p, y, ch) { const top = p.indexOf(Math.max(...p)); return probeBars(p, y, ch) + `<p class="sub">最高："${ch[top]}" ${(p[top] * 100).toFixed(1)}%；正确答案"${ch[y]}" ${(p[y] * 100).toFixed(1)}%。</p>`; }
    async qtest(bits) {
      this.R.QB = this.R.QB || {}; if (this.R.QB[bits]) return; const X = this.R.X, S = this.R.S, d = this.R.d; const f = fromFile(X.text); const P = {}; let nw = 0, nb = 0, nt = 0;
      const L = 2 ** (bits - 1) - 1;
      for (const [k, a] of Object.entries(f.P)) {
        if (k.endsWith('.w')) { let mx = 0; for (const v of a) mx = Math.max(mx, Math.abs(v)); const sc = mx / L || 1; P[k] = Float32Array.from(a, (v) => Math.max(-L, Math.min(L, Math.round(v / sc))) * sc); nw += a.length; nt++; }
        else { P[k] = a; nb += a.length; }
      }
      await this.call('put', { id: 'qb', nc: f.nc, P }); const ref = this.R.A.rows.find((x) => x.m === X.id).E; const out = { bits, size: Math.ceil(nw * bits / 8) + 4 * nb + 4 * nt, diff: 0 };
      for (const k of ['oldTest', 'newTest']) { const r = await this.call('predict', { id: 'qb', idx: S[k] }); out[k] = accOf(r.pred, S[k], d); out.diff += r.pred.reduce((a, v, j) => a + (v !== ref[k].pred[j]), 0); }
      out.f32 = 4 * (nw + nb); this.R.QB[bits] = out; this.note(`位数实验：${bits} 位，新字体 ${pct(out.newTest)}、旧字体 ${pct(out.oldTest)}，与训练后不同 ${out.diff} 张`);
    }
    onChange(e) {
      if (e.target.dataset.qbits != null) { const b = +e.target.value; this.qb = b; return this.act('qb', () => this.qtest(b)); }
      const t = e.target.closest('[data-pfile]'); if (t && t.files[0]) { const fr = new FileReader(); fr.onload = () => this.act('reload', () => this.reloadText(fr.result, '从你选的文件载入')); fr.readAsText(t.files[0]); } }

    /* ---- 各站动作 ---- */
    async do_load() {
      const t0 = performance.now(); const d = this.R.d = await TR().getData(SET); await this.call('load', { X: d.X, Y: d.Y, nc: d.nc });
      this.R.loadSec = (performance.now() - t0) / 1000; this.note(`载入 ${d.N} 张字图（校验 ${d.meta.sha256}）`);
    }
    async do_peek() { const d = this.R.d; this.R.peek = shuffle([...Array(d.N).keys()], rng(PLAN.seed + 2)).slice(0, 24); this.note('抽查 24 张标签'); }
    async do_split() { const S = this.R.S = makeSplit(this.R.d); const ir = await this.call('init', { seed: PLAN.seed, probes: S.probes }); this.R.initC1 = ir.c1; this.R.initProbes = ir.probes; this.R.ex = {}; this.note(`划分：训练 ${S.train.length}、旧字体测试 ${S.oldTest.length}、验证 ${S.val.length}、适配 ${S.adapt.length}、新字体测试 ${S.newTest.length}`); }
    async do_train() {
      const S = this.R.S; const T = this.R.T = { curve: [], t0: performance.now() };
      const res = await this.call('base', { train: S.train, val: S.val, trainSub: S.trainSub, probes: S.probes, epochs: PLAN.epochs, lr: PLAN.lr, bs: PLAN.bs, seed: PLAN.seed }, (pg) => { T.curve.push(pg); this.render(); });
      T.best = res.bestEpoch; T.bestVal = res.best; T.sec = (performance.now() - T.t0) / 1000;
      this.R.E = null; this.R.A = null; this.R.X = null; this.R.ex = {};
      this.note(`训练 ${PLAN.epochs} 轮，用时 ${T.sec.toFixed(0)} 秒；第 ${T.best} 轮验证最好（${pct(T.bestVal)}），存下这一轮`);
    }
    async evalModel(id) {
      const S = this.R.S, d = this.R.d; const out = {};
      for (const k of ['oldTest', 'val', 'newTest']) { const r = await this.call('predict', { id, idx: S[k] }); out[k] = { pred: r.pred, acc: accOf(r.pred, S[k], d) }; }
      return out;
    }
    async do_eval() { const E = this.R.E = await this.evalModel('base'); this.note(`评估基础模型：旧字体 ${pct(E.oldTest.acc)}、验证字体 ${pct(E.val.acc)}、新字体 ${pct(E.newTest.acc)}`); }
    async do_adapt() {
      const S = this.R.S; const A = this.R.A = { rows: [] };
      for (const [m, lab] of METHODS) {
        A.cur = lab; this.render();
        const r = await this.call('adapt', { from: 'base', id: m, meth: m, idx: S.adapt, epochs: PLAN.adaptEpochs, lr: PLAN.lr, bs: PLAN.adaptBs, seed: PLAN.seed + 3 }, () => {});
        const E = await this.evalModel(m); A.rows.push({ m, lab, trainable: r.trainable, sec: r.sec, old: E.oldTest.acc, nw: E.newTest.acc, E, change: r.change, frozen: r.frozen }); this.render();
      }
      A.cur = null; const b0 = this.R.E;
      const best = A.rows.slice().sort((a, b) => (b.nw - a.nw) || (b.old - a.old))[0]; this.R.pick = best.m;
      this.note(`适配（每字 ${PLAN.shots} 张，${PLAN.adaptEpochs} 轮）：${A.rows.map((x) => `${x.lab} 新 ${pct(x.nw)}、旧 ${pct(x.old)}`).join('；')}；基础模型 新 ${pct(b0.newTest.acc)}、旧 ${pct(b0.oldTest.acc)}`);
    }
    async do_export() {
      const id = this.R.pick; const row = this.R.A.rows.find((x) => x.m === id); const g = await this.call('get', { id }); const d = this.R.d;
      const P = merge(g); const text = toFile(P, d, 'float32', { method: row.lab, merged: !!g.lora.fc1, made: now() });
      const X = this.R.X = { id, lab: row.lab, text, size: new Blob([text]).size, rows: [{ name: `训练后（${row.lab}，还在内存里）`, size: null, nw: row.nw, old: row.old, diff: null }] };
      download(`我的字形模型_${id}.json`, text, 'application/json');
      await this.reloadText(text, '导出的文件重新载入');
      this.note(`导出 ${X.lab}（${g.lora.fc1 ? '已把 LoRA 合并进 fc1' : '不需要合并'}），${kb(X.size)}；重新载入再考`);
    }
    async reloadText(text, name) {
      const X = this.R.X; const f = fromFile(text); await this.call('put', { id: 'file', nc: f.nc, P: f.P }); const E = await this.evalModel('file');
      const ref = this.R.A.rows.find((x) => x.m === X.id).E; const diff = ['oldTest', 'newTest'].reduce((a, k) => a + E[k].pred.reduce((s, v, j) => s + (v !== ref[k].pred[j]), 0), 0);
      X.rows.push({ name: `${name}（${f.kind === 'int8' ? '8 位' : '32 位'}）`, size: new Blob([text]).size, nw: E.newTest.acc, old: E.oldTest.acc, diff, E });
    }
    async do_quant() {
      const X = this.R.X; const f = fromFile(X.text); const text = toFile(f.P, this.R.d, 'int8', { method: X.lab, made: now() }); X.q = text;
      await this.reloadText(text, '量化后重新载入'); const last = X.rows[X.rows.length - 1];
      this.note(`量化到 8 位：${kb(last.size)}，新字体 ${pct(last.nw)}、旧字体 ${pct(last.old)}，与导出前预测不同 ${last.diff} 张`);
    }
    async do_dlq() { download(`我的字形模型_${this.R.X.id}_int8.json`, this.R.X.q, 'application/json'); }
    async do_card() { download('模型卡_我的字形模型.md', this.cardMd(), 'text/markdown'); }
    async do_log() { download('运行记录_动手全流程.json', JSON.stringify({ plan: PLAN, data: { set: SET, sha256: this.R.d?.meta.sha256 }, train: this.R.T?.curve, log: this.R.log }, null, 1), 'application/json'); }

    get mid() { return this.R.T?.sec ? 'base' : 'init'; }
    async explain(id, i) { const key = id + ':' + i; this.R.ex = this.R.ex || {}; if (!this.R.ex[key]) this.R.ex[key] = await this.call('explain', { id, i }); return this.R.ex[key]; }
    async do_lora() { const g = await this.call('get', { id: 'lora' }); const ex = await this.call('explain', { id: 'lora', i: this.R.S.probes[this.pi || 0] }); this.R.loraEx = { P: g.P, r: g.lora.fc1, ex }; }

    /* ---- 第 4 站的四个视图 ---- */
    tabs4() { const v = this.v4 || 'curve'; return `<p class="w13-vtabs">${[['curve', '曲线'], ['param', '参数在变'], ['arch', '结构与激活'], ['calc', '一步怎么算']].map(([k, t]) => `<button data-p="v4" data-v="${k}" class="${v === k ? 'on' : ''}">${t}</button>`).join('')}</p>`; }
    probePick() { const d = this.R.d, S = this.R.S; return `<p class="w13-probes">看哪一张：${S.probes.map((i, q) => `<button data-p="probe" data-i="${q}" class="${(this.pi || 0) === q ? 'on' : ''}"><img src="${glyph(d, i)}" alt="">${d.chars[d.Y[i]]}</button>`).join('')}<span class="sub">（霞鹜文楷，模型没见过的字体）</span></p>`; }
    viewParam() {
      const R = this.R, d = R.d, cv = R.T?.curve || []; const L = cv[cv.length - 1]; const ch = [...d.chars];
      if (!R.initC1) return '<div class="card"><p>先做第 3 站"划分"。</p></div>';
      const mx = Math.max(1e-9, ...cv.flatMap((x) => x.rel));
      const heat = `<table class="w13-lheat"><tr><th>这一轮改了多少</th>${cv.map((x) => `<th>${x.e}</th>`).join('')}<th>累计</th></tr>${LNAME.map(([, n], li) => `<tr><th>${n}</th>${cv.map((x) => `<td style="background:${div(x.rel[li], mx)}" title="第 ${x.e} 轮：${(x.rel[li] * 100).toFixed(1)}%">${(x.rel[li] * 100).toFixed(0)}</td>`).join('')}<td class="num">${L ? (L.cum[li] * 100).toFixed(0) + '%' : '—'}</td></tr>`).join('')}</table>
        <p class="sub">每格＝这一层的权重这一轮变了多少（变化量的大小 ÷ 权重本身的大小，百分数）。颜色越深改得越多；"累计"是和训练前比。</p>`;
      const fm = maxAbs([...R.initC1, ...(L ? L.c1 : [])]);
      const filt = `<div class="w13-two"><section><h4>第一层的 8 个卷积核（每个 3×3）</h4><p class="sub">训练前（随机）</p>${filters(R.initC1, fm)}<p class="sub">${L ? `第 ${L.e} 轮` : '训练开始后逐轮更新'}</p>${L ? filters(L.c1, fm) : ''}<p class="sub">蓝＝正、红＝负。训练让它们从随机噪点变成找横、竖、撇的小模板。</p></section>
        <section><h4>输出层权重：和训练前比变了哪些</h4>${L ? `<div class="w13-fc2"><div>${ch.map((c) => `<b>${c}</b>`).join('')}</div>${mapImg(L.fc2d, 0, 64, 11, [5, 14], { pos: false })}</div><p class="sub">11 行＝11 个字，64 列＝上一层的 64 个特征。蓝格＝这个特征越来越支持这个字，红格＝越来越反对。</p>` : '<p class="sub">训练开始后出现。</p>'}</section></div>`;
      const pr = R.S.probes.map((i, q) => { const y = d.Y[i]; const hist = [R.initProbes[q][y], ...cv.map((x) => x.probes[q][y])]; const p = L ? L.probes[q] : R.initProbes[q];
        return `<div class="w13-probe"><img src="${glyph(d, i)}" alt=""><div>${probeBars(p, y, ch)}<p class="sub">认对的把握：${hist.map((v) => (v * 100).toFixed(0)).join(' → ')}%</p>${spark(hist)}</div></div>`; }).join('');
      return heat + filt + `<h4>4 张没见过的字（霞鹜文楷）：模型给 11 个字各打多少分</h4><div class="w13-probes4">${pr}</div><p class="sub">绿柱是正确答案；${L ? `现在是第 ${L.e} 轮` : '现在是训练前：分数差不多平均，等于乱猜'}。</p>`;
    }
    viewArch() {
      const R = this.R, d = R.d; const ex = R.ex?.[this.mid + ':' + R.S.probes[this.pi || 0]]; const l = this.lay ?? 1; const ch = [...d.chars];
      const B = [['输入', '32×32×1', 0, '一张字图'], ['卷积 1', '8 个 3×3 核', 80, '32×32×8 → 池化 16×16×8'], ['卷积 2', '16 个 3×3 核', 1168, '16×16×16 → 池化 8×8×16'], ['卷积 3', '32 个 3×3 核', 4640, '8×8×32 → 池化 4×4×32＝512'], ['全连接 1', '512 → 64', 32832, '64 个特征（ReLU）'], ['全连接 2', '64 → 11', 715, '11 个分数 → 概率']];
      const diag = `<div class="w13-arch">${B.map(([n, k, pn, o], i) => `<button data-p="lay" data-l="${i}" class="${l === i ? 'on' : ''}"><b>${n}</b><span>${k}</span><span class="sub">${o}</span><span class="w13-pn">${pn ? num(pn) + ' 个参数' : ''}</span></button>${i < B.length - 1 ? '<i>→</i>' : ''}`).join('')}</div><p class="sub">合计 39,435 个参数。点一层，看下面这张字图走到这一层时的样子。彩色图片、更大网络的卷积细节，见补充页 <a href="#D23">D23 CNN Explainer</a>。</p>`;
      if (!ex) return diag + this.probePick() + `<div class="card"><p>${this.busy ? '训练进行中，结束后再看；' : ''}点上面一张字图载入。</p></div>`;
      const i = R.S.probes[this.pi || 0]; let body = '';
      if (l === 0) body = `<img class="w13-map" src="${glyph(d, i)}" style="width:128px;height:128px" alt=""><p class="sub">1,024 个 0—1 之间的数（黑＝1）。标签：${d.chars[ex.y]}。</p>`;
      else if (l === 1) body = `<div class="w13-maps">${[...Array(8).keys()].map((o) => mapImg(ex.a1, o * 1024, 32, 32, 2)).join('')}</div><p class="sub">8 个核各扫一遍整张图，得到 8 张"响应图"：哪里有它要找的笔画，哪里就深。</p>`;
      else if (l === 2) body = `<div class="w13-maps">${[...Array(16).keys()].map((o) => mapImg(ex.a2, o * 256, 16, 16, 3)).join('')}</div><p class="sub">16 张，每张 16×16：在上一层的基础上找笔画的组合。</p>`;
      else if (l === 3) body = `<div class="w13-maps">${[...Array(32).keys()].map((o) => mapImg(ex.a3, o * 64, 8, 8, 4)).join('')}</div><p class="sub">32 张，每张 8×8；池化后摊平成 512 个数，交给全连接层。</p>`;
      else if (l === 4) body = `${mapImg(ex.h, 0, 16, 4, 14)}<p class="sub">64 个特征（16×4 排开）。每个特征＝512 个数的加权和，再去掉负数。</p>`;
      else body = `${probeBars(ex.p, ex.y, ch)}<p>正确答案"${ch[ex.y]}"的概率 <b>${pct(ex.p[ex.y])}</b>；损失 −ln p ＝ <b>${ex.loss.toFixed(3)}</b>。</p>`;
      return diag + this.probePick() + `<p class="sub">现在用的是：${this.mid === 'base' ? `训练好的基础模型（第 ${R.T.best} 轮）` : '随机初始的网络（还没训练）'}。</p>` + body;
    }
    viewCalc() {
      const R = this.R, d = R.d; const i = R.S.probes[this.pi || 0]; const ex = R.ex?.[this.mid + ':' + i]; const ch = [...d.chars];
      if (!ex) return this.probePick() + `<div class="card"><p>${this.busy ? '训练进行中，结束后再看；' : ''}点上面一张字图载入。</p></div>`;
      let bo = 0, bp = 0, bv = -1; for (let o = 0; o < 8; o++) for (let q = 0; q < 1024; q++) if (ex.a1[o * 1024 + q] > bv) { bv = ex.a1[o * 1024 + q]; bo = o; bp = q; }
      const yy = Math.floor(bp / 32), xx = bp % 32; const W = ex.P['c1.w'], bb = ex.P['c1.b'][bo]; let sum = bb; const cells = [];
      for (let ky = 0; ky < 3; ky++) for (let kx = 0; kx < 3; kx++) { const iy = yy + ky - 1, ix = xx + kx - 1; const xv = iy < 0 || iy > 31 || ix < 0 || ix > 31 ? 0 : d.X[i * 1024 + iy * 32 + ix]; const wv = W[bo * 9 + ky * 3 + kx]; sum += xv * wv; cells.push([xv, wv]); }
      const y = ex.y; const dz = ex.p.map((v, k) => v - (k === y ? 1 : 0));
      const row = [...Array(64).keys()].map((j) => [j, ex.gfc2[y * 64 + j]]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3);
      const lr = PLAN.lr; const gnL = LNAME.map(([k, n]) => [n, ex.gn[k + '.w']]); const gmx = Math.max(...gnL.map((x) => x[1]));
      return this.probePick() + `<p><button data-p="playcalc" class="primary">▶ 动画播放这一步</button> <span class="sub">在大面板里一步步走：卷积窗口滑过字图、池化、两层卷积、全连接、概率、损失、反向、更新。</span></p><p class="sub">现在用的是：${this.mid === 'base' ? `训练好的基础模型（第 ${R.T.best} 轮）` : '随机初始的网络（还没训练）'}；下面每个数都是当场算的。</p>
        <ol class="w13-calc">
        <li><b>输入</b>：这张"${ch[y]}"是 32×32＝1,024 个数。</li>
        <li><b>卷积</b>：第 ${bo + 1} 个核在第 ${yy + 1} 行、第 ${xx + 1} 列响应最强。3×3 的一小块，逐格相乘再相加：
          <table class="w13-conv"><tr><th>像素</th>${cells.map((c) => `<td>${c[0].toFixed(2)}</td>`).join('')}</tr><tr><th>核</th>${cells.map((c) => `<td>${c[1].toFixed(2)}</td>`).join('')}</tr><tr><th>相乘</th>${cells.map((c) => `<td>${(c[0] * c[1]).toFixed(2)}</td>`).join('')}</tr></table>
          合计 ${(sum - bb).toFixed(3)}，加偏置 ${bb.toFixed(3)} ＝ <b>${sum.toFixed(3)}</b>；ReLU 把负数变 0 → ${Math.max(0, sum).toFixed(3)}。整层 8 个核 × 1,024 个位置，这样算 8,192 次。</li>
        <li><b>池化、再卷积两层</b>：16×16×8 → 8×8×16 → 4×4×32，摊平成 512 个数；全连接 1 → 64 个数。</li>
        <li><b>输出</b>：64 个数各乘权重再相加，得到 11 个分数，softmax 变成概率：
          <table class="w13-conv"><tr><th></th>${ch.map((c, k) => `<th class="${k === y ? 'good' : ''}">${c}</th>`).join('')}</tr><tr><th>分数</th>${ex.z.map((v) => `<td>${v.toFixed(2)}</td>`).join('')}</tr><tr><th>概率</th>${ex.p.map((v, k) => `<td class="${k === y ? 'good' : ''}">${(v * 100).toFixed(0)}%</td>`).join('')}</tr></table>
          <div class="w13-temp"><p>拖一拖<b>温度</b> T：概率＝softmax(分数 ÷ T)。<input type="range" data-temp min="0.2" max="3" step="0.1" value="1"> T＝<b data-tempv>1.0</b></p><div data-tempout>${this.tempOut(ex.p, y, ch)}</div><p class="sub">T 小，最高的那个更突出；T 大，分布变平。排名不变，变的只是看上去的"把握"——所以概率高不等于一定对。</p></div></li>
        <li><b>损失</b>：−ln（正确答案的概率）＝ −ln ${ex.p[y].toFixed(3)} ＝ <b>${ex.loss.toFixed(3)}</b>。猜得越准，损失越接近 0。</li>
        <li><b>反向传播</b>：损失对 11 个分数的导数＝概率 − 正确答案（正确的那个减 1）：
          <table class="w13-conv"><tr>${ch.map((c, k) => `<th class="${k === y ? 'good' : ''}">${c}</th>`).join('')}</tr><tr>${dz.map((v) => `<td class="${v < 0 ? 'good' : ''}">${v.toFixed(2)}</td>`).join('')}</tr></table>
          再一层层往回乘，得到每个参数的梯度。各层梯度的大小：${gnL.map(([n, g]) => `<span class="w13-gn">${n} <i style="width:${Math.max(2, g / gmx * 60)}px"></i> ${f3(g)}</span>`).join('')}</li>
        <li><b>更新</b>：Adam 第一步，每个参数朝梯度的反方向挪大约学习率 ${lr} 那么多。输出层"${ch[y]}"那一行梯度最大的三个：
          <table class="w13-conv"><tr><th>权重</th><th>现在</th><th>梯度</th><th>更新后</th></tr>${row.map(([j, g]) => { const w = ex.P['fc2.w'][y * 64 + j]; const nw = w - lr * g / (Math.abs(g) + 1e-8); return `<tr><td>${ch[y]}←特征 ${j + 1}</td><td>${w.toFixed(4)}</td><td>${f3(g)}</td><td>${nw.toFixed(4)}</td></tr>`; }).join('')}</table>
          <span class="sub">真正训练时，一批 64 张的梯度先平均再更新；一轮 ${num(R.S.train.length)} 张就是 ${Math.ceil(R.S.train.length / PLAN.bs)} 次更新。</span></li></ol>`;
    }
    /* ---- 第 6 站：哪些参数动了；LoRA 怎么算 ---- */
    viewChange() {
      const A = this.R.A; if (!A?.rows.length) return ''; const mx = Math.max(1e-9, ...A.rows.flatMap((x) => x.change));
      return `<h4>哪些参数动了（和基础模型比）</h4><table class="w13-lheat"><tr><th></th>${LNAME.map(([, n]) => `<th>${n}</th>`).join('')}</tr>${A.rows.map((x) => `<tr><th>${esc(x.lab)}</th>${x.change.map((v, li) => x.frozen[li] ? '<td class="frozen">冻住</td>' : `<td style="background:${div(v, mx)}">${(v * 100).toFixed(1)}%${x.m === 'lora' && li === 3 ? '<br><span class="sub">B·A</span>' : ''}</td>`).join('')}</tr>`).join('')}</table>
        <p class="sub">灰格的参数一个也没动。LoRA 那一格是 B·A 加到 fc1 上的改动，原来的 fc1 本身没动。</p>`;
    }
    viewLora() {
      const L = this.R.loraEx; if (!L) return `<p>${this.btn('lora', '看 LoRA 怎么算（取第 1 张探针图）', { need: !!this.R.A?.rows.find((x) => x.m === 'lora') })}</p>`;
      const P = L.P, r = L.r, x = L.ex.x3; const Wn = Math.sqrt(P['fc1.w'].reduce((a, v) => a + v * v, 0));
      const rows = [...Array(6).keys()].map((k) => { let wx = 0; for (let j = 0; j < 512; j++) wx += P['fc1.w'][k * 512 + j] * x[j]; let bax = 0; for (let q = 0; q < r; q++) { let ax = 0; for (let j = 0; j < 512; j++) ax += P['fc1.A'][q * 512 + j] * x[j]; bax += P['fc1.B'][k * r + q] * ax; } return [k, wx, bax]; });
      return `<div class="card"><h4>LoRA 怎么算</h4><p>全连接 1 原来是 W（64×512，<b>冻住</b>）。LoRA 在旁边加两个小矩阵：A（${r}×512）和 B（64×${r}），只训它们：${num(r * 512 + 64 * r)} 个参数，是 W 的 ${(100 * (r * 512 + 64 * r) / 32768).toFixed(1)}%。</p>
        <p class="w13-eq">输出 ＝ W·x ＋ B·(A·x)</p><p class="sub">x 是 512 个数；先压到 ${r} 个（A·x），再放回 64 个（B·…）。导出时把 B·A 直接加进 W，文件里就只剩一个 W（第 7 站）。</p>
        <table class="w13-conv"><tr><th>第几个输出</th><th>W·x</th><th>B·A·x</th><th>合计</th></tr>${rows.map(([k, a, b]) => `<tr><td>${k + 1}</td><td>${a.toFixed(3)}</td><td>${b >= 0 ? '+' : ''}${b.toFixed(3)}</td><td>${(a + b).toFixed(3)}</td></tr>`).join('')}</table>
        ${rows.some((x) => x[2] === 0) ? '<p class="sub">B·A·x 正好是 0 的几行：这个特征在适配用的图上总是负数，被 ReLU 截成 0，梯度传不回来，B 的这一行就一直停在初始的 0。</p>' : ''}<p class="sub">前 6 个（共 64 个），输入是探针图"${this.R.d.chars[L.ex.y]}"。‖W‖＝${Wn.toFixed(2)}。</p></div>`;
    }

    quantBlock() {
      const X = this.R.X; if (!X) return ''; const QB = this.R.QB || {}; const b = this.qb || 8; const rows = Object.values(QB).sort((a, c) => c.bits - a.bits); const r0 = X.rows[0];
      return `<div class="card w13-qb"><h4>位数实验：每个权重存成几位？</h4><p><input type="range" data-qbits min="2" max="8" step="1" value="${b}" ${this.busy ? 'disabled' : ''}> <b>${b} 位</b>${this.busy === 'qb' ? '　重新量化、重考中……' : '　松手即当场量化、重考'}</p>
        <table class="items"><tr><th class="num">位数</th><th class="num">数据大小</th><th class="num">新字体</th><th class="num">旧字体</th><th class="num">与训练后不同</th></tr>
        <tr><td class="num">32（原样）</td><td class="num">${rows[0] ? kb(rows[0].f32) : '—'}</td><td class="num">${pct(r0.nw)}</td><td class="num">${pct(r0.old)}</td><td class="num">—</td></tr>
        ${rows.map((x) => `<tr class="${x.bits === b ? 'w13-hl' : ''}"><td class="num">${x.bits}</td><td class="num">${kb(x.size)}</td><td class="num">${pct(x.newTest)}</td><td class="num">${pct(x.oldTest)}</td><td class="num ${x.diff > 20 ? 'bad' : x.diff ? 'warn' : ''}">${x.diff} 张</td></tr>`).join('')}</table>
        ${rows.length > 1 ? lineChart([{ name: '新字体（文楷）', cls: 's1', pts: rows.map((x) => [x.bits, x.newTest]).sort((a, c) => a[0] - c[0]) }, { name: '旧字体', cls: 's3', pts: rows.map((x) => [x.bits, x.oldTest]).sort((a, c) => a[0] - c[0]) }], { h: 150, xlab: '位数', ylab: '正确率', ymin: 0, ymax: 1 }) : ''}
        <p class="sub">每层的权重按最大绝对值等分成 2^(位数−1)−1 级再取整；偏置不动。"数据大小"按位数折算，不含文件格式的开销。试 8、4、3、2 位，看从哪一档开始认错一大片。</p></div>`;
    }

    /* ---- 模型卡 ---- */
    cardMd() {
      const R = this.R, d = R.d, S = R.S, T = R.T, E = R.E, A = R.A, X = R.X; const row = A?.rows.find((x) => x.m === (X?.id || R.pick));
      const worst = row ? this.perChar(row.E.newTest.pred).sort((a, b) => a.acc - b.acc).slice(0, 3).map((x) => `${x.ch} ${pct(x.acc, 0)}`).join('、') : '';
      const L = ['# 模型卡：中文形近字识别（第十三周动手全流程）', '', `生成：${now()}，本浏览器（纯 JavaScript，种子 ${PLAN.seed}）。候选，数字照本次运行填写。`, '',
        `- **基座模型与版本**：从零训练的小卷积网络（3 层卷积＋2 层全连接，39,435 个参数，输入 32×32 灰度）；再用"${row?.lab || '—'}"适配到霞鹜文楷。`,
        `- **训练数据的来源与许可**：四种开源字体（思源宋体、思源黑体、霞鹜文楷、朱雀仿宋，均 SIL OFL 1.1）印出的 11 个形近字（${d?.chars || ''}），每字每字体 80 张，加小变形；共 ${d?.N || '—'} 张，校验 ${d?.meta.sha256 || '—'}。合成数据，不代表写本、刻本。`,
        '- **标签所依据的规范**：标签就是字本身，11 类；字体只记作组，不进标签；每张图一个字。',
        `- **数据怎样划分**：训练＝思源宋体、思源黑体每字 ${PLAN.trainPer} 张（${S?.train.length || '—'}）；验证＝朱雀仿宋整种（${S?.val.length || '—'}），只用来选轮次；新字体＝霞鹜文楷，每字 ${PLAN.shots} 张适配（${S?.adapt.length || '—'}），其余 ${S?.newTest.length || '—'} 张测试；旧字体测试＝宋、黑余下的 ${S?.oldTest.length || '—'} 张。`,
        `- **成绩（按字体分列）**：基础模型 旧字体 ${pct(E?.oldTest.acc)}、仿宋（验证）${pct(E?.val.acc)}、文楷 ${pct(E?.newTest.acc)}；适配后 文楷 ${pct(row?.nw)}、旧字体 ${pct(row?.old)}。${X ? `导出（${kb(X.size)}）与 8 位量化后都重新考过，见运行记录。` : ''}`,
        `- **已知会出错的情形**：文楷里最差的字：${worst || '—'}；适配后旧字体成绩下降（遗忘）；没见过的字体、手写、写本刻本都未测。`,
        `- **训练配置与日志**：学习率 ${PLAN.lr}，批 ${PLAN.bs}，${PLAN.epochs} 轮取验证最好的第 ${T?.best || '—'} 轮；适配 ${PLAN.adaptEpochs} 轮，批 ${PLAN.adaptBs}。运行记录：本页"下载运行记录"。`, '',
        '## 有限论断', '', row ? `在合成的霞鹜文楷字图上（每字 65 张测试），这个模型认 11 个形近字的正确率是 ${pct(row.nw)}；它没有在任何真实文献上测过。` : '（还没跑完）', ''];
      return L.join('\n');
    }
    perChar(pred) { const d = this.R.d, S = this.R.S; return [...d.chars].map((ch, c) => { const ix = S.newTest.map((i, j) => [i, j]).filter(([i]) => d.Y[i] === c); return { ch, acc: ix.length ? ix.filter(([, j]) => pred[j] === c).length / ix.length : 0 }; }); }

    /* ---- 画面 ---- */
    btn(k, label, { need = true, primary = false } = {}) { const dis = !need || !!this.busy; return `<button data-p="${k}" class="${primary ? 'primary' : ''}" ${dis ? 'disabled' : ''}>${this.busy === k ? '进行中……' : esc(label)}</button>`; }
    next(ok) { return this.s.step < 7 ? `<p class="w13-pnext">${ok ? `<button data-p="next">下一站 →</button>` : '<span class="sub">做完这一站再往下。</span>'}</p>` : ''; }
    confusion(pred) {
      const d = this.R.d, S = this.R.S; const n = d.nc; const M = Array.from({ length: n }, () => new Array(n).fill(0));
      S.newTest.forEach((i, j) => { M[d.Y[i]][pred[j]]++; }); const ch = [...d.chars];
      return `<table class="w13-cm"><tr><th>标＼认</th>${ch.map((c) => `<th>${c}</th>`).join('')}</tr>${M.map((row, a) => { const tot = row.reduce((x, y) => x + y, 0) || 1; return `<tr><th>${ch[a]}</th>${row.map((v, b) => `<td class="${a === b ? 'ok' : v ? 'err' : ''}" style="--v:${(v / tot).toFixed(2)}">${v || ''}</td>`).join('')}</tr>`; }).join('')}</table>`;
    }
    render() {
      const R = this.R, s = this.s, d = R.d; const st = s.step; let L = '', Rt = '', ok = false;
      const need = (x, t) => (x ? '' : `<p class="sub">先完成"${t}"。</p>`);
      if (st === 0) {
        L = `<p><b>任务</b>：给一张 32×32 的字图，说出它是下面 11 个字里的哪一个。四组形近字：${GROUPS.map((g) => `<b class="w13-big1">${g}</b>`).join('　')}</p>
          <p><b>评分</b>：正确率，按字体分列；最要紧的是<b>一种没见过的字体</b>上的成绩。</p>
          <p class="sub">通用 OCR 当然认得这些印刷字。这一页借它把训练的每一步走一遍：换成你自己的材料，步骤相同。</p>
          <p>${this.btn('load', '载入数据（本地，约 4.8 MB）', { need: !d, primary: true })}</p>${d ? `<p class="good">已载入 ${num(d.N)} 张，用时 ${R.loadSec.toFixed(1)} 秒。</p>` : ''}`;
        Rt = `<table class="items"><tr><th>数据</th><td>中文合成字形：四种开源字体印出的 11 个形近字，每字每字体 80 张，渲染后加小变形（缩放、平移、±4° 旋转、笔画粗细、模糊、噪点）</td></tr>
          <tr><th>字体与许可</th><td>思源宋体、思源黑体、霞鹜文楷、朱雀仿宋，均 SIL OFL 1.1</td></tr><tr><th>张数</th><td>4 种字体 × 11 字 × 80 张 ＝ 3,520 张</td></tr>
          <tr><th>网络</th><td>3 层卷积＋2 层全连接，约 3.9 万个参数，与 D07、D12 同一个</td></tr><tr><th>在哪里算</th><td>本浏览器的后台线程（纯 JavaScript）。种子固定，<b>用 Chrome 的电脑算出的数一样</b>，跟做时可以对数（Safari、Firefox 可能差几张）</td></tr></table>
          <p class="sub adv">数据由 runs/_lib/render_glyphs.py 生成（data/glyphs/README.md）；合成数据不代表写本、刻本的真实变化。</p>`;
        ok = !!d;
      } else if (st === 1) {
        L = need(d, '定任务') + (d ? `<p><b>标签规范</b>（固定，照着检查）：</p><ol><li>标签就是字本身，11 类，按 ${esc(d.chars)} 的顺序编号 0—10。</li><li>每张图只有一个字，32×32，黑字白底。</li><li>字体只记作"组"，不进标签：模型不该知道字体。</li><li>合成时已加小变形，不再另做增强。</li></ol>
          <p>${this.btn('peek', '抽查 24 张（固定的随机种子）')}</p><p class="sub">抽查：看图、看标签，一张一张对。合成数据标签不会错；自己的材料，这一步最费时也最要紧。</p>` : '');
        if (d) {
          const first = (g, c) => { for (let i = 0; i < d.N; i++) if (d.G[i] === g && d.Y[i] === c) return i; return -1; };
          Rt = `<table class="w13-gtab"><tr><th></th>${d.groups.map((g) => `<th>${esc(g)}</th>`).join('')}<th class="num">张数</th></tr>${[...d.chars].map((ch, c) => `<tr><th>${ch}</th>${d.groups.map((g, gi) => `<td>${gimg(d, first(gi, c))}</td>`).join('')}<td class="num">${num([...Array(d.N).keys()].filter((i) => d.Y[i] === c).length)}</td></tr>`).join('')}</table>
            <p class="sub">每格是该字体该字的第一张；每字 4 × 80 ＝ 320 张，类别均衡。</p>
            ${R.peek ? `<h4>抽查的 24 张</h4><div class="w13-glrow">${R.peek.map((i) => gimg(d, i, `${d.chars[d.Y[i]]}<br><span class="sub">${esc(d.groups[d.G[i]].replace('思源', ''))}</span>`)).join('')}</div>` : ''}`;
        }
        ok = !!R.peek;
      } else if (st === 2) {
        L = need(d, '定任务') + `<p><b>固定方案</b>：模型将来要认的是<b>没见过的字体</b>，所以按字体分，不按张随机分。</p>
          <table class="items"><tr><th>一份</th><th>用哪些</th><th>拿来做什么</th></tr>
          <tr><td>训练</td><td>思源宋体、思源黑体，每字每字体 ${PLAN.trainPer} 张</td><td>调参数</td></tr>
          <tr><td>验证</td><td>朱雀仿宋，整种</td><td>选练到第几轮</td></tr>
          <tr><td>旧字体测试</td><td>宋、黑余下的每字每字体 16 张</td><td>看适配后忘了多少</td></tr>
          <tr><td>新字体：适配</td><td>霞鹜文楷，每字 ${PLAN.shots} 张</td><td>第 6 站微调</td></tr>
          <tr><td>新字体：测试</td><td>霞鹜文楷，每字其余 65 张</td><td>最后的成绩</td></tr></table>
          <p>${this.btn('split', '按方案划分并检查', { need: !!d })}</p>
          <p class="sub adv">旧字体测试与训练同字体，是按张随机抽的，所以偏乐观（D07 讲过）；它只用来量"遗忘"，不当成绩。</p>`;
        if (R.S) {
          const S = R.S; const parts = [['train', '训练'], ['val', '验证'], ['oldTest', '旧字体测试'], ['adapt', '适配'], ['newTest', '新字体测试']];
          const cnt = (k, g) => S[k].filter((i) => d.G[i] === g).length; const all = parts.flatMap(([k]) => S[k]); const uniq = new Set(all).size === all.length;
          const fontIn = (k) => new Set(S[k].map((i) => d.G[i]));
          const noLeak = [...fontIn('val')].every((g) => !fontIn('train').has(g)) && [...fontIn('newTest')].every((g) => !fontIn('train').has(g) && !fontIn('val').has(g));
          Rt = `<table class="items"><tr><th></th>${d.groups.map((g) => `<th class="num">${esc(g)}</th>`).join('')}<th class="num">合计</th></tr>${parts.map(([k, n]) => `<tr><td>${n}</td>${d.groups.map((g, gi) => `<td class="num">${cnt(k, gi) || ''}</td>`).join('')}<td class="num"><b>${num(S[k].length)}</b></td></tr>`).join('')}</table>
            <table class="items"><tr><th>检查</th><th>结果</th></tr><tr><td>每张图只在一份里</td><td class="${uniq ? 'good' : 'bad'}">${uniq ? '通过' : '不通过'}（${num(all.length)} 张，无重复）</td></tr>
            <tr><td>验证、新字体测试的字体没进训练</td><td class="${noLeak ? 'good' : 'bad'}">${noLeak ? '通过' : '不通过'}</td></tr>
            <tr><td>每个字在各份里都有</td><td class="good">${parts.every(([k]) => new Set(S[k].map((i) => d.Y[i])).size === d.nc) ? '通过' : '不通过'}</td></tr></table>`;
        }
        ok = !!R.S;
      } else if (st === 3) {
        const T = R.T; const cv = T?.curve || [];
        L = need(R.S, '划分') + `<table class="items"><tr><th>网络</th><td>39,435 个参数，从随机数开始</td></tr><tr><th>训练集</th><td>${R.S ? num(R.S.train.length) : '—'} 张</td></tr><tr><th>学习率／批</th><td>${PLAN.lr}／${PLAN.bs}</td></tr><tr><th>轮数</th><td>${PLAN.epochs} 轮，每轮在验证集上考一次，<b>存下验证最好的一轮</b></td></tr></table>
          <p>${this.btn('train', '开始训练', { need: !!R.S && !T?.sec, primary: true })}</p>
          ${cv.length && !T.sec ? `<p>第 ${cv.length}／${PLAN.epochs} 轮……上一轮 ${cv[cv.length - 1].sec.toFixed(1)} 秒。</p>` : ''}
          ${T?.sec ? `<p class="good">${PLAN.epochs} 轮用时 ${T.sec.toFixed(0)} 秒。第 <b>${T.best}</b> 轮验证最好（${pct(T.bestVal)}），存下这一轮当"基础模型"。</p>` : ''}
          <p class="sub">右边可以切换四个视图：<b>曲线</b>、<b>参数在变</b>（训练中逐轮刷新）、<b>结构与激活</b>、<b>一步怎么算</b>。</p><p class="sub">${T?.sec ? (T.best < PLAN.epochs ? `第 ${T.best} 轮以后验证集不再上升，训练集还在涨：再练下去就是在背训练集。` : `验证集到最后一轮还在涨，再多练几轮也许更好；本页固定 ${PLAN.epochs} 轮，为的是课上等得起。两条线之间的差距，就是没见过的字体带来的落差。`) : '边训边看：训练集上越来越准；验证集是一种没见过的字体，它涨得慢、会停，甚至回落。'}</p>`;
        const v4 = this.v4 || 'curve';
        Rt = v4 === 'param' ? this.viewParam() : v4 === 'arch' ? this.viewArch() : v4 === 'calc' ? this.viewCalc() : cv.length ? lineChart([{ name: '训练集（抽 300 张）正确率', cls: 's3', pts: cv.map((x) => [x.e, x.tr]) }, { name: '验证集（朱雀仿宋）正确率', cls: 's1', pts: cv.map((x) => [x.e, x.val]) }], { ylab: '正确率', xlab: '轮', ymin: 0, ymax: 1, marks: T?.best ? [{ x: T.best, label: '存这一轮' }] : [] })
          + lineChart([{ name: '训练损失', cls: 's2', pts: cv.map((x) => [x.e, x.loss]) }], { h: 130, ylab: '损失', xlab: '轮', ymin: 0 }) : '<div class="card"><p>点左边"开始训练"，这里逐轮画出两条正确率曲线和损失曲线。</p></div>';
        Rt = (R.S ? this.tabs4() : '') + Rt;
        ok = !!T?.sec;
      } else if (st === 4) {
        const E = R.E;
        L = need(R.T?.sec, '训练') + `<p>拿存下的那一轮，在三份数据上各考一次：</p>
          <p>${this.btn('eval', '评估基础模型', { need: !!R.T?.sec, primary: true })}</p>
          <p class="sub">验证集已经用来挑轮次，它的分数偏高一点，不能当最后的成绩。旧字体测试与训练同字体，也偏乐观。</p>
          ${E ? `<p>新字体（霞鹜文楷）只有 <b>${pct(E.newTest.acc)}</b>：模型没见过这种字体。下一站拿每字 ${PLAN.shots} 张文楷去适配。</p>` : ''}`;
        if (E) {
          const pc = this.perChar(E.newTest.pred); const errs = R.S.newTest.map((i, j) => [i, E.newTest.pred[j]]).filter(([i, p]) => p !== d.Y[i]).slice(0, 14);
          Rt = `<div class="w13-big"><div><span>旧字体测试（宋、黑）</span><b>${pct(E.oldTest.acc)}</b></div><div><span>验证（仿宋）</span><b>${pct(E.val.acc)}</b></div><div><span>新字体测试（文楷）</span><b>${pct(E.newTest.acc)}</b></div></div>
            <div class="w13-two"><section><h4>新字体：按字分列</h4><table class="items">${pc.map((x) => `<tr><td>${x.ch}</td><td class="num">${pct(x.acc, 0)}</td><td>${bar(x.acc, x.acc < 0.5 ? 'bad' : '')}</td></tr>`).join('')}</table></section>
            <section><h4>新字体：标的是谁、认成了谁</h4>${this.confusion(E.newTest.pred)}<p class="sub">对角线是认对的；错多半落在同一组形近字里。</p></section></div>
            <h4>认错的几张（标→认）</h4><div class="w13-glrow">${errs.map(([i, p]) => gimg(d, i, `${d.chars[d.Y[i]]}→<b class="bad">${d.chars[p]}</b>`)).join('')}</div>`;
        }
        ok = !!E;
      } else if (st === 5) {
        const A = R.A, E = R.E;
        L = need(E, '评估') + `<p>只有每字 ${PLAN.shots} 张文楷（共 ${R.S ? R.S.adapt.length : 165} 张），从基础模型出发，三种做法各练 ${PLAN.adaptEpochs} 轮：</p>
          <ul><li><b>只训最后一层</b>：其余参数冻住</li><li><b>LoRA</b>：fc1 旁边加两个小矩阵（秩 4），只训它们</li><li><b>全参数微调</b>：所有参数都动</li></ul>
          <p>${this.btn('adapt', '开始适配（三种依次）', { need: !!E && !A?.rows.length, primary: true })}</p>${A?.cur ? `<p>正在：${esc(A.cur)}……</p>` : ''}
          <p class="sub">看两个数：新字体学会了多少，旧字体忘了多少。点表里一行，可以换成交出那一个；默认交出新字体最高的。</p>`;
        if (A?.rows.length) {
          Rt = `<table class="items w13-pick-rows"><tr><th>做法</th><th class="num">可训练参数</th><th class="num">新字体（文楷）</th><th></th><th class="num">旧字体</th><th class="num">旧字体变化</th><th class="num adv-cell">用时</th></tr>
            <tr><td>基础模型（不适配）</td><td class="num">0</td><td class="num">${pct(E.newTest.acc)}</td><td>${bar(E.newTest.acc)}</td><td class="num">${pct(E.oldTest.acc)}</td><td class="num">—</td><td class="num adv-cell"></td></tr>
            ${A.rows.map((x) => `<tr class="${R.pick === x.m ? 'w13-hl' : ''}" data-p="pick" data-m="${x.m}" style="cursor:pointer"><td>${R.pick === x.m ? '▶ ' : ''}${esc(x.lab)}</td><td class="num">${num(x.trainable)}</td><td class="num"><b>${pct(x.nw)}</b></td><td>${bar(x.nw, 'good')}</td><td class="num">${pct(x.old)}</td><td class="num ${x.old < E.oldTest.acc - 0.02 ? 'bad' : ''}">${((x.old - E.oldTest.acc) * 100).toFixed(1)} 个百分点</td><td class="num adv-cell">${x.sec.toFixed(1)} 秒</td></tr>`).join('')}</table>
            <p>${A.rows.length === METHODS.length ? `每种做法都让新字体大有长进，代价是旧字体掉分：这就是"遗忘"（D12、讲义 3.4）。要交出哪一个，取决于以后主要读什么。` : ''}</p>`;
          if (A.rows.length === METHODS.length) Rt += this.viewChange() + this.viewLora();
        } else Rt = '<div class="card"><p>点左边"开始适配"，这里逐行出结果。</p></div>';
        ok = !!(A && A.rows.length === METHODS.length);
      } else if (st === 6) {
        const X = R.X; const row = R.A?.rows.find((x) => x.m === R.pick);
        L = need(R.A?.rows.length === METHODS.length, '适配') + (row ? `<p>交出"<b>${esc(row.lab)}</b>"。每变一次形态，都拿同样的测试集重新考：</p>` : '') + `
          <ol><li>${this.btn('export', '导出：合并后存成 .json 并下载', { need: !!row && !X, primary: true })}<br><span class="sub">${row?.m === 'lora' ? 'LoRA 先合并进 fc1，文件才能独立使用；' : '选 LoRA 时要先合并进 fc1；'}导出后马上从文件重新载入再考。</span></li>
          <li>${this.btn('quant', '量化到 8 位，重新载入再考', { need: !!X && !X.q })}${X?.q ? ' ' + this.btn('dlq', '下载 8 位文件') : ''}</li>
          <li class="adv">或者选一个模型文件载入再考：<input type="file" accept=".json" data-pfile ${X ? '' : 'disabled'}></li></ol>`;
        Rt = X ? `<table class="items"><tr><th>形态</th><th class="num">大小</th><th class="num">新字体</th><th class="num">旧字体</th><th class="num">与训练后预测不同</th></tr>${X.rows.map((x) => `<tr><td>${esc(x.name)}</td><td class="num">${x.size ? kb(x.size) : '—'}</td><td class="num">${pct(x.nw)}</td><td class="num">${pct(x.old)}</td><td class="num ${x.diff ? 'warn' : ''}">${x.diff == null ? '—' : x.diff + ' 张'}</td></tr>`).join('')}</table>
          <p>${X.rows.length > 2 ? `8 位文件小了约四分之三；${X.rows[2].diff ? `有 ${X.rows[2].diff} 张认得和原来不一样` : '这次每一张都认得一样'}。D17 的王珪传模型量化后格式坏了，这里是分数变化——<b>每一步之后都要再考一次</b>。` : '合并、存盘、再载入，预测应当一张不差；差了就说明导出出了问题。'}</p>
          <p class="sub">文件里存的是每一层的数字（base64）和 11 个类别；不含训练数据。</p>${this.quantBlock()}` : '<div class="card"><p>导出、量化各一步，这里逐行比较大小与成绩。</p></div>';
        ok = !!X?.q;
      } else {
        L = need(R.X, '导出再考') + `<p>前七站的结果，自动填进一张模型卡（讲义结语的七项）。最后一句"有限论断"要自己写准：在什么材料上、做到什么程度、哪里没测过。</p>
          <p>${this.btn('card', '下载模型卡（.md）', { need: !!R.A })} ${this.btn('log', '下载运行记录（.json）', { need: !!R.T })}</p>
          <p class="sub">换成你自己的材料：第 1 站写你的任务，第 2 站换成你的标注，第 3 站按书、按作者或按卷宗分；其余几站照做。</p>`;
        Rt = R.A ? `<pre class="srcbox w13-wrap w13-cardpre">${esc(this.cardMd())}</pre>` : '<div class="card"><p>做完前面几站，这里出模型卡。</p></div>';
        ok = true;
      }
      const chips = [['数据', d ? `${num(d.N)} 张` : ''], ['抽查', R.peek ? '24 张' : ''], ['划分', R.S ? '5 份' : ''], ['基础模型', R.T?.sec ? `第 ${R.T.best} 轮` : ''], ['评估', R.E ? `文楷 ${pct(R.E.newTest.acc, 0)}` : ''], ['适配', R.A?.rows.length === 3 ? `交出 ${R.A.rows.find((x) => x.m === R.pick)?.lab}` : ''], ['导出', R.X?.q ? '32 位＋8 位' : R.X ? '32 位' : ''], ['模型卡', R.A ? '可下载' : '']];
      this.out(`<div class="w13-pipe"><section class="w13-pipe-l"><h3>${String(st + 1).padStart(2, '0')} ${esc(this.page().steps[st])} <span class="sub">约 ${MIN[st]} 分钟</span></h3>${L}${R.err ? `<p class="bad">出错：${esc(R.err)}</p>` : ''}${this.next(ok)}</section><section class="w13-pipe-r">${Rt}</section></div>
        <p class="w13-chips">${chips.map(([k, v], i) => `<span class="${v ? 'on' : ''} ${i === st ? 'cur' : ''}" data-step="${i}" role="button">${String(i + 1).padStart(2, '0')} ${k}${v ? '：' + esc(v) : ''}</span>`).join('')}</p>`);
    }
  }
  reg('w13-pipe', Pipe);

  /* ---------- D23 补充页：CNN Explainer 本地副本（MIT，Polo Club of Data Science） ---------- */
  class Cnnx extends Lab {
    badges() { return tier('实际计算', '在本浏览器里用 CNN Explainer 自带的已训练小网络当场做前向计算；网络与示例图由原作者提供') + ' <span class="sub">本地副本，不联网</span>'; }
    render() {
      const http = /^https?:$/.test(location.protocol);
      const L = `<p><b>CNN Explainer</b> 是佐治亚理工学院 Polo Club 做的卷积网络讲解工具（Wang 等，IEEE TVCG 2020）。它用一个已训练好的小网络（TinyVGG：4 层卷积、2 层池化，认 10 类彩色照片），把每一层的激活图、每一次卷积的乘加都画出来。</p>
        <p><b>怎么用</b>：上方换一张图；点任一层的小方块，看这一格是怎么从上一层算出来的；"Show detail" 显示每层的形状。</p>
        <table class="items"><tr><th></th><th>D22 我们的网络</th><th>CNN Explainer</th></tr><tr><td>输入</td><td>32×32 灰度，1 个通道</td><td>64×64 彩色，3 个通道</td></tr><tr><td>卷积</td><td>3 层，8、16、32 个核</td><td>4 层，各 10 个核</td></tr><tr><td>类别</td><td>11 个形近字</td><td>10 类物体</td></tr><tr><td>训练</td><td>页面里当场训练</td><td>原作者事先训练好，这里只看前向</td></tr></table>
        <p class="sub">本地副本：原页从网上加载的统计、视频、字体、公式等全部去掉，d3 5.16.0、Bulma 0.8.0 放在本地，TensorFlow.js 用课件自带的 4.22.0。MIT 许可，© 2020 Polo Club of Data Science；改动见 <code>cnn-explainer/README.md</code>。</p>`;
      const R = http ? `<p><a class="w13-go" href="cnn-explainer/index.html" target="_blank" rel="noopener">在新标签页打开（更大） ↗</a></p><iframe class="w13-cnnx" src="cnn-explainer/index.html" loading="lazy" title="CNN Explainer"></iframe>`
        : `<div class="card"><p><b>这一页要用本机服务打开。</b>它要读模型文件、取图片像素，浏览器不许 file:// 页面这样做。</p><p>在课件文件夹 <code>apps/week13/prototype/</code> 里运行：</p><pre class="srcbox">python3 -m http.server 8013</pre><p>再打开 <code>http://127.0.0.1:8013/#D23</code>。</p></div>`;
      this.out(`<div class="w13-pipe"><section class="w13-pipe-l">${L}</section><section class="w13-pipe-r">${R}</section></div>`);
    }
  }
  reg('w13-cnnx', Cnnx);
})();
