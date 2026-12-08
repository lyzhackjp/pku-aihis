/* 第十三周 ⑧：浏览器里训练小卷积网络——两种划分（D07）、四种适配（D12）｜候选，未经教师确认｜2026-12-07
   教师 2026-12-07 定：主用 TF.js WebGL（4.22.0，vendor/ 内，不联网）；没有 WebGL 时改用纯 JavaScript，放在后台线程里算。
   网络与 runs/_lib/codh_small_cnn.py 相同（39,370 个参数）；划分、轮数、学习率照 B7、B7b、B9 的做法。B10 实测：Mac Chrome 上 WebGL 每轮 1.84 秒、纯 JS 7.2 秒。 */
(() => {
  'use strict';
  const { D, esc, tier, Lab, pct, num, bar, lineChart, loadScript } = window.W13;
  const reg = (n, c) => window.Deck.register(n, c);

  /* ---------- 纯 JS 网络（经梯度检验，见 runs/records/B10_cloud_precheck_20261207）；源码同时送进后台线程 ---------- */
  function pureFactory(root) {
  'use strict';
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function uni(n, bound, r) { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = (r() * 2 - 1) * bound; return a; }

  function makeNet(nc, seed) {
    const r = rng(seed);
    const P = {};
    const conv = (name, ci, co) => { const b = 1 / Math.sqrt(ci * 9); P[name + '.w'] = uni(co * ci * 9, b, r); P[name + '.b'] = uni(co, b, r); };
    const lin = (name, i, o) => { const b = 1 / Math.sqrt(i); P[name + '.w'] = uni(o * i, b, r); P[name + '.b'] = uni(o, b, r); };
    conv('c1', 1, 8); conv('c2', 8, 16); conv('c3', 16, 32); lin('fc1', 512, 64); lin('fc2', 64, nc);
    return { nc, P, lora: {}, trainable: new Set(Object.keys(P)) };
  }
  function addLoRA(net, layer, rank, seed) {
    const r = rng(seed); const [o, i] = layer === 'fc1' ? [64, 512] : [net.nc, 64];
    net.P[layer + '.A'] = uni(rank * i, 0.01 * Math.sqrt(3), r); net.P[layer + '.B'] = new Float32Array(o * rank);
    net.lora[layer] = rank;
  }
  function cloneNet(net) { const n = { nc: net.nc, P: {}, lora: { ...net.lora }, trainable: new Set(net.trainable) }; for (const k in net.P) n.P[k] = net.P[k].slice(); return n; }
  function countTrainable(net) { let s = 0; for (const k of net.trainable) s += net.P[k].length; return s; }

  // ---- 层 ----
  function convF(x, ci, H, W, w, b, co) { // pad 1, 3×3
    const y = new Float32Array(co * H * W);
    for (let o = 0; o < co; o++) { const bo = b[o];
      for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
        let s = bo;
        for (let c = 0; c < ci; c++) { const wb = (o * ci + c) * 9, xb = c * H * W;
          for (let ky = 0; ky < 3; ky++) { const iy = yy + ky - 1; if (iy < 0 || iy >= H) continue;
            for (let kx = 0; kx < 3; kx++) { const ix = xx + kx - 1; if (ix < 0 || ix >= W) continue; s += w[wb + ky * 3 + kx] * x[xb + iy * W + ix]; } } }
        y[(o * H + yy) * W + xx] = s > 0 ? s : 0; // ReLU 合并
      } }
    return y;
  }
  function convB(x, ci, H, W, w, co, y, dy, gw, gb, needDx) { // dy 为 ReLU 之后的梯度
    const dx = needDx ? new Float32Array(ci * H * W) : null;
    for (let o = 0; o < co; o++) for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
      const idx = (o * H + yy) * W + xx; if (y[idx] <= 0) continue; const g = dy[idx]; if (g === 0) continue;
      gb[o] += g;
      for (let c = 0; c < ci; c++) { const wb = (o * ci + c) * 9, xb = c * H * W;
        for (let ky = 0; ky < 3; ky++) { const iy = yy + ky - 1; if (iy < 0 || iy >= H) continue;
          for (let kx = 0; kx < 3; kx++) { const ix = xx + kx - 1; if (ix < 0 || ix >= W) continue;
            gw[wb + ky * 3 + kx] += g * x[xb + iy * W + ix]; if (dx) dx[xb + iy * W + ix] += g * w[wb + ky * 3 + kx]; } } }
    }
    return dx;
  }
  function poolF(x, c, H, W) { const h = H >> 1, w = W >> 1, y = new Float32Array(c * h * w), arg = new Int32Array(c * h * w);
    for (let k = 0; k < c; k++) for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) { let best = -Infinity, bi = 0;
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const id = (k * H + 2 * i + a) * W + 2 * j + b; if (x[id] > best) { best = x[id]; bi = id; } }
      const o = (k * h + i) * w + j; y[o] = best; arg[o] = bi; }
    return { y, arg }; }
  function poolB(dy, arg, n) { const dx = new Float32Array(n); for (let i = 0; i < dy.length; i++) dx[arg[i]] += dy[i]; return dx; }
  function linF(x, P, name, i, o, rank) { const w = P[name + '.w'], b = P[name + '.b'], y = new Float32Array(o);
    for (let k = 0; k < o; k++) { let s = b[k]; const wb = k * i; for (let j = 0; j < i; j++) s += w[wb + j] * x[j]; y[k] = s; }
    let ax = null;
    if (rank) { const A = P[name + '.A'], B = P[name + '.B']; ax = new Float32Array(rank);
      for (let r = 0; r < rank; r++) { let s = 0; for (let j = 0; j < i; j++) s += A[r * i + j] * x[j]; ax[r] = s; }
      for (let k = 0; k < o; k++) { let s = 0; for (let r = 0; r < rank; r++) s += B[k * rank + r] * ax[r]; y[k] += s; } }
    return { y, ax }; }
  function linB(x, dy, P, G, name, i, o, rank, ax, needDx, tr) {
    const w = P[name + '.w']; const dx = needDx ? new Float32Array(i) : null;
    const gW = tr.has(name + '.w') ? G[name + '.w'] : null, gB = tr.has(name + '.b') ? G[name + '.b'] : null;
    for (let k = 0; k < o; k++) { const g = dy[k]; if (g === 0) continue; if (gB) gB[k] += g; const wb = k * i;
      if (gW) for (let j = 0; j < i; j++) gW[wb + j] += g * x[j];
      if (dx) for (let j = 0; j < i; j++) dx[j] += g * w[wb + j]; }
    if (rank) { const A = P[name + '.A'], B = P[name + '.B'], gA = G[name + '.A'], gBm = G[name + '.B']; const dax = new Float32Array(rank);
      for (let k = 0; k < o; k++) { const g = dy[k]; if (g === 0) continue; for (let r = 0; r < rank; r++) { gBm[k * rank + r] += g * ax[r]; dax[r] += g * B[k * rank + r]; } }
      for (let r = 0; r < rank; r++) { const g = dax[r]; if (g === 0) continue; for (let j = 0; j < i; j++) { gA[r * i + j] += g * x[j]; if (dx) dx[j] += g * A[r * i + j]; } } }
    return dx; }

  function forward(net, img, keep) { const P = net.P;
    const a1 = convF(img, 1, 32, 32, P['c1.w'], P['c1.b'], 8); const p1 = poolF(a1, 8, 32, 32);
    const a2 = convF(p1.y, 8, 16, 16, P['c2.w'], P['c2.b'], 16); const p2 = poolF(a2, 16, 16, 16);
    const a3 = convF(p2.y, 16, 8, 8, P['c3.w'], P['c3.b'], 32); const p3 = poolF(a3, 32, 8, 8);
    const f1 = linF(p3.y, P, 'fc1', 512, 64, net.lora.fc1); const h = f1.y.map((v) => (v > 0 ? v : 0));
    const f2 = linF(h, P, 'fc2', 64, net.nc, net.lora.fc2);
    return keep ? { img, a1, p1, a2, p2, a3, p3, f1, h, f2 } : f2.y; }

  function backward(net, c, label, G) { const P = net.P, tr = net.trainable, nc = net.nc, z = c.f2.y;
    let m = -Infinity; for (const v of z) m = Math.max(m, v); let s = 0; const p = new Float32Array(nc); for (let k = 0; k < nc; k++) { p[k] = Math.exp(z[k] - m); s += p[k]; }
    for (let k = 0; k < nc; k++) p[k] /= s; const loss = -Math.log(p[label] + 1e-12); p[label] -= 1;
    const needConv = tr.has('c1.w') || tr.has('c2.w') || tr.has('c3.w');
    const needFc1 = needConv || tr.has('fc1.w') || !!net.lora.fc1;
    let dh = linB(c.h, p, P, G, 'fc2', 64, nc, net.lora.fc2, c.f2.ax, needFc1, tr);
    if (!needFc1) return loss;
    for (let k = 0; k < 64; k++) if (c.f1.y[k] <= 0) dh[k] = 0;
    const dp3 = linB(c.p3.y, dh, P, G, 'fc1', 512, 64, net.lora.fc1, c.f1.ax, needConv, tr);
    if (!needConv) return loss;
    const da3 = poolB(dp3, c.p3.arg, 32 * 64); const dp2 = convB(c.p2.y, 16, 8, 8, P['c3.w'], 32, c.a3, da3, G['c3.w'], G['c3.b'], true);
    const da2 = poolB(dp2, c.p2.arg, 16 * 256); const dp1 = convB(c.p1.y, 8, 16, 16, P['c2.w'], 16, c.a2, da2, G['c2.w'], G['c2.b'], true);
    const da1 = poolB(dp1, c.p1.arg, 8 * 1024); convB(c.img, 1, 32, 32, P['c1.w'], 8, c.a1, da1, G['c1.w'], G['c1.b'], false);
    return loss; }

  function makeAdam(net, lr) { const m = {}, v = {}; for (const k of net.trainable) { m[k] = new Float32Array(net.P[k].length); v[k] = new Float32Array(net.P[k].length); } return { lr, m, v, t: 0 }; }
  function adamStep(net, opt, G, bs) { opt.t++; const b1 = 0.9, b2 = 0.999, eps = 1e-8, c1 = 1 - b1 ** opt.t, c2 = 1 - b2 ** opt.t;
    for (const k of net.trainable) { const p = net.P[k], g = G[k], m = opt.m[k], v = opt.v[k];
      for (let i = 0; i < p.length; i++) { const gi = g[i] / bs; m[i] = b1 * m[i] + (1 - b1) * gi; v[i] = b2 * v[i] + (1 - b2) * gi * gi; p[i] -= opt.lr * (m[i] / c1) / (Math.sqrt(v[i] / c2) + eps); g[i] = 0; } } }

  /* 训练一轮：idx 为样本下标数组；X 为 Float32Array(n*1024)，Y 为标签。返回平均损失。 */
  function trainEpoch(net, opt, X, Y, idx, bs, r) {
    const order = idx.slice(); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const G = {}; for (const k of net.trainable) G[k] = new Float32Array(net.P[k].length);
    let tot = 0;
    for (let s = 0; s < order.length; s += bs) { const b = order.slice(s, s + bs);
      for (const i of b) { const c = forward(net, X.subarray(i * 1024, i * 1024 + 1024), true); tot += backward(net, c, Y[i], G); }
      adamStep(net, opt, G, b.length); }
    return tot / order.length; }
  function accuracy(net, X, Y, idx) { let ok = 0; for (const i of idx) { const z = forward(net, X.subarray(i * 1024, i * 1024 + 1024), false); let bi = 0; for (let k = 1; k < z.length; k++) if (z[k] > z[bi]) bi = k; ok += bi === Y[i]; } return idx.length ? ok / idx.length : 0; }

  root.PureCNN = { rng, makeNet, addLoRA, cloneNet, countTrainable, makeAdam, trainEpoch, accuracy, forward, backward };
}

  /* ---------- 数据 ---------- */
  const SETS = { codh: { file: 'data/w13-codh10.js', v: 'W13_CODH10', label: 'CODH 字图（7 部书 × 10 字）', unit: '书', whole: '一整部书', unseen: '读一部没见过的书', newDefault: 6 },
                 glyph: { file: 'data/w13-glyph11.js', v: 'W13_GLYPH11', label: '中文合成字形（4 种字体 × 11 字）', unit: '字体', whole: '一种字体', unseen: '认一种没见过的字体', newDefault: 2, names: ['思源宋体', '思源黑体', '霞鹜文楷', '朱雀仿宋'] } };
  const cache = {};
  async function getData(key) {
    if (cache[key]) return cache[key];
    const S = SETS[key]; await loadScript(S.file); const M = window[S.v];
    const raw = Uint8Array.from(atob(M.b64), (c) => c.charCodeAt(0)); const N = M.n;
    const X = new Float32Array(N * 1024); for (let i = 0; i < N * 1024; i++) X[i] = 1 - raw[i] / 255;
    cache[key] = { X, Y: raw.slice(N * 1024, N * 1025), G: raw.slice(N * 1025, N * 1026), N, nc: M.chars.length, chars: M.chars, groups: S.names || M.groups, meta: M };
    return cache[key];
  }
  const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const shuffle = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* 划分：与 PyTorch 脚本同一做法（种子不同，结果数值不会逐位相同） */
  function splitByGroup(d, g, seed) {
    const va = [], tr = []; for (let i = 0; i < d.N; i++) (d.G[i] === g ? va : tr).push(i);
    const p = shuffle([...Array(d.N).keys()], rng(1000 * seed + g)); const k = va.length;
    return { book: { tr, va }, random: { tr: p.slice(k), va: p.slice(0, k) } };
  }
  function splitAdapt(d, nb, shots, seed) {
    const r = rng(seed + 7); const old = shuffle([...Array(d.N).keys()].filter((i) => d.G[i] !== nb), r); const k = Math.floor(0.2 * old.length);
    const adapt = [], test = [];
    for (let c = 0; c < d.nc; c++) { const ic = shuffle([...Array(d.N).keys()].filter((i) => d.G[i] === nb && d.Y[i] === c), r); adapt.push(...ic.slice(0, shots)); test.push(...ic.slice(shots)); }
    return { oldTest: old.slice(0, k), oldTrain: old.slice(k), adapt, newTest: test };
  }
  const METHODS = [['none', '不训练'], ['full', '全参数微调'], ['last', '只训最后一层'], ['lora_fc1_r2', 'LoRA（fc1，秩 2）'], ['lora_fc1_r4', 'LoRA（fc1，秩 4）'], ['lora_fc2_r2', 'LoRA（fc2，秩 2）']];

  /* ---------- 引擎一：TF.js WebGL（核心运算写出网络，LoRA 才能只训 A、B） ---------- */
  const TF = {
    async ready() { await loadScript('vendor/tf-4.22.0.min.js'); const ok = await tf.setBackend('webgl').catch(() => false); await tf.ready(); if (!ok || tf.getBackend() !== 'webgl') throw new Error('这台电脑的浏览器没有可用的 WebGL'); return 'TF.js ' + tf.version.tfjs + ' · WebGL'; },
    init(nc, seed) {
      const u = (shape, fanIn, s) => tf.variable(tf.randomUniform(shape, -1 / Math.sqrt(fanIn), 1 / Math.sqrt(fanIn), 'float32', s));
      const P = { 'c1.w': u([3, 3, 1, 8], 9, seed + 1), 'c1.b': u([8], 9, seed + 2), 'c2.w': u([3, 3, 8, 16], 72, seed + 3), 'c2.b': u([16], 72, seed + 4), 'c3.w': u([3, 3, 16, 32], 144, seed + 5), 'c3.b': u([32], 144, seed + 6),
                  'fc1.w': u([512, 64], 512, seed + 7), 'fc1.b': u([64], 512, seed + 8), 'fc2.w': u([64, nc], 64, seed + 9), 'fc2.b': u([nc], 64, seed + 10) };
      return { P, lora: {}, train: Object.keys(P) };
    },
    clone(net) { const P = {}; for (const k in net.P) P[k] = tf.variable(net.P[k].clone()); return { P, lora: { ...net.lora }, train: net.train.slice() }; },
    addLoRA(net, layer, r, seed) { const [i, o] = layer === 'fc1' ? [512, 64] : [64, net.P['fc2.w'].shape[1]]; net.P[layer + '.A'] = tf.variable(tf.randomNormal([i, r], 0, 0.01, 'float32', seed)); net.P[layer + '.B'] = tf.variable(tf.zeros([r, o])); net.lora[layer] = r; },
    dispose(net) { for (const k in net.P) net.P[k].dispose(); },
    count(net) { return net.train.reduce((a, k) => a + net.P[k].size, 0); },
    logits(net, x) {
      const P = net.P; const cv = (x, n) => tf.maxPool(tf.relu(tf.add(tf.conv2d(x, P[n + '.w'], 1, 'same'), P[n + '.b'])), 2, 2, 'valid');
      const lin = (x, n) => { let y = tf.add(tf.matMul(x, P[n + '.w']), P[n + '.b']); if (net.lora[n]) y = tf.add(y, tf.matMul(tf.matMul(x, P[n + '.A']), P[n + '.B'])); return y; };
      const h = tf.reshape(cv(cv(cv(x, 'c1'), 'c2'), 'c3'), [-1, 512]); return lin(tf.relu(lin(h, 'fc1')), 'fc2');
    },
    tensors(d) { if (!d._t) d._t = { X: tf.tensor4d(d.X, [d.N, 32, 32, 1]), Y: tf.oneHot(tf.tensor1d(d.Y, 'int32'), d.nc) }; return d._t; },
    async train(net, d, idx, { epochs, lr, bs, seed, onEpoch, stop }) {
      const T = this.tensors(d); const opt = tf.train.adam(lr); const vars = net.train.map((k) => net.P[k]); const r = rng(seed);
      for (let e = 0; e < epochs; e++) {
        if (stop()) break; const t0 = performance.now(); const order = shuffle(idx, r); let tot = 0;
        for (let s = 0; s < order.length; s += bs) {
          const ix = tf.tensor1d(order.slice(s, s + bs), 'int32');
          const l = opt.minimize(() => tf.losses.softmaxCrossEntropy(tf.gather(T.Y, ix), this.logits(net, tf.gather(T.X, ix))), true, vars);
          tot += (await l.data())[0] * Math.min(bs, order.length - s); l.dispose(); ix.dispose();
        }
        await onEpoch(e, tot / order.length, (performance.now() - t0) / 1000); await tf.nextFrame();
      }
      opt.dispose();
    },
    async acc(net, d, idx) {
      const T = this.tensors(d); let ok = 0;
      for (let s = 0; s < idx.length; s += 1024) { const ix = tf.tensor1d(idx.slice(s, s + 1024), 'int32'); const p = tf.tidy(() => this.logits(net, tf.gather(T.X, ix)).argMax(1)); const v = await p.data(); const y = d.Y; v.forEach((c, j) => { ok += c === y[idx[s + j]]; }); p.dispose(); ix.dispose(); }
      return idx.length ? ok / idx.length : 0;
    },
  };

  /* ---------- 引擎二：纯 JS，后台线程（Blob 线程，file:// 下也能开） ---------- */
  function workerMain() {
    const C = self.PureCNN; let stop = false;
    const setTrain = (net, m) => { if (m === 'full') return; if (m === 'last') { net.trainable = new Set(['fc2.w', 'fc2.b']); return; } if (m.startsWith('lora')) { const [, layer, r] = m.split('_'); C.addLoRA(net, layer, +r.slice(1), 11); net.trainable = new Set([layer + '.A', layer + '.B']); } };
    async function train(net, X, Y, idx, epochs, lr, bs, seed, tag) {
      const opt = C.makeAdam(net, lr); const r = C.rng(seed);
      for (let e = 0; e < epochs && !stop; e++) { const t0 = performance.now(); const l = C.trainEpoch(net, opt, X, Y, idx, bs, r); self.postMessage({ type: 'epoch', tag, e, loss: l, sec: (performance.now() - t0) / 1000, val: null }); }
    }
    self.onmessage = async (ev) => {
      const m = ev.data; if (m.cmd === 'stop') { stop = true; return; }
      const { X, Y, nc } = m;
      if (m.cmd === 'split') {
        for (const tag of ['book', 'random']) {
          const net = C.makeNet(nc, m.seed); const opt = C.makeAdam(net, m.lr); const r = C.rng(m.seed + 99); const sp = m.split[tag];
          for (let e = 0; e < m.epochs && !stop; e++) { const t0 = performance.now(); const l = C.trainEpoch(net, opt, X, Y, sp.tr, m.bs, r); const sec = (performance.now() - t0) / 1000; self.postMessage({ type: 'epoch', tag, e, loss: l, sec, val: C.accuracy(net, X, Y, sp.va) }); }
        }
      } else if (m.cmd === 'adapt') {
        const sp = m.split; const base = C.makeNet(nc, m.seed); await train(base, X, Y, sp.oldTrain, m.baseEpochs, m.lr, m.bs, m.seed + 1, 'base');
        const bo = C.accuracy(base, X, Y, sp.oldTest), bn = C.accuracy(base, X, Y, sp.newTest); self.postMessage({ type: 'base', old: bo, new: bn });
        for (const [meth] of m.methods) { if (stop) break; const net = C.cloneNet(base); setTrain(net, meth); const nt = meth === 'none' ? 0 : C.countTrainable(net);
          if (meth !== 'none') await train(net, X, Y, sp.adapt, m.adaptEpochs, m.lr, 32, m.seed + 2, meth);
          self.postMessage({ type: 'method', meth, trainable: nt, old: C.accuracy(net, X, Y, sp.oldTest), new: C.accuracy(net, X, Y, sp.newTest) }); }
      }
      self.postMessage({ type: 'done', stopped: stop });
    };
  }
  function makeWorker() { const src = `(${pureFactory.toString()})(self);\n(${workerMain.toString()})();`; const url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })); const w = new Worker(url); URL.revokeObjectURL(url); return w; }

  /* ---------- 共用：选引擎 ---------- */
  async function pickEngine(want) {
    if (want !== 'pure') { try { return { kind: 'webgl', label: await TF.ready() }; } catch (e) { if (want === 'webgl') throw e; return { kind: 'pure', label: '纯 JavaScript（后台线程）', why: e.message }; } }
    return { kind: 'pure', label: '纯 JavaScript（后台线程）' };
  }
  const EP = { webgl: { split: 15, base: 25, adapt: 60 }, pure: { split: 5, base: 8, adapt: 30 } };

  class Train extends Lab {
    get mode() { return this.getAttribute('mode') || 'split'; }
    get tpl() { return this.mode === 'split' ? 'minmax(0,1fr) minmax(0,1.5fr) minmax(0,1fr)' : 'minmax(0,1fr) minmax(0,1.7fr) minmax(0,1fr)'; }
    defaults() { return { set: 'codh', group: this.mode === 'split' ? 1 : SETS.codh.newDefault, engine: 'auto', seed: 0, shots: 15 }; }
    get activeStep() { return this.run?.phase === 'done' ? 2 : this.run ? 1 : 0; }
    onStep() {}
    badges() { return tier('实际计算', '在这台电脑的浏览器里当场训练、当场评分') + (this.run?.engine ? ` <span class="sub">${esc(this.run.engine.label)}</span>` : ''); }
    onChange(e) { const k = e.target.dataset.k; if (!k || this.run?.phase === 'running') return; const v = e.target.value; this.set({ [k]: ['group', 'seed', 'shots'].includes(k) ? +v : v, ...(k === 'set' ? { group: this.mode === 'split' ? 1 : SETS[v].newDefault } : {}) }); }
    onClick(e) { const b = e.target.closest('[data-train]'); if (!b) return; e.stopPropagation(); if (b.dataset.train === 'go') this.go(); if (b.dataset.train === 'stop') this.stop(); }
    connectedCallback() { super.connectedCallback(); if (!this._hc) { this._hc = () => { if (location.hash === '#' + this.pid && this.run?.phase !== 'running') this.render(); }; window.addEventListener('hashchange', this._hc); } }
    disconnectedCallback() { this.stop(); }
    stop() { const r = this.run; if (r && !r.stopped && (r.phase === 'running' || r.phase === 'loading')) { r.stopped = true; if (r.worker) { r.worker.terminate(); r.resolve?.(); } } }
    async go() {
      const s = this.s; const run = this.run = { phase: 'loading', curves: { book: [], random: [] }, methods: [], stopped: false, t0: performance.now() }; this.render();
      try {
        const d = await getData(s.set); run.d = d; run.engine = await pickEngine(s.engine); run.ep = EP[run.engine.kind]; run.phase = 'running'; this.render();
        if (this.mode === 'split') await this.goSplit(run, d, s); else await this.goAdapt(run, d, s);
        run.phase = run.stopped ? 'stopped' : 'done';
      } catch (err) { run.phase = 'error'; run.err = err.message; }
      run.total = (performance.now() - run.t0) / 1000; this.render();
    }
    async goSplit(run, d, s) {
      const sp = splitByGroup(d, s.group, s.seed); run.sizes = { tr: sp.book.tr.length, va: sp.book.va.length };
      if (run.engine.kind === 'webgl') {
        for (const tag of ['book', 'random']) { if (run.stopped) break; const net = TF.init(d.nc, 100 + s.seed); run.params = TF.count(net);
          await TF.train(net, d, sp[tag].tr, { epochs: run.ep.split, lr: 1e-3, bs: 64, seed: s.seed + 99, stop: () => run.stopped, onEpoch: async (e, loss, sec) => { run.curves[tag].push({ e: e + 1, loss, sec, val: await TF.acc(net, d, sp[tag].va) }); this.render(); } });
          TF.dispose(net); }
      } else {
        await new Promise((ok) => { run.resolve = ok; const w = run.worker = makeWorker(); w.onmessage = (ev) => { const m = ev.data; if (m.type === 'epoch') { run.curves[m.tag].push({ e: m.e + 1, loss: m.loss, sec: m.sec, val: m.val }); this.render(); } if (m.type === 'done') { w.terminate(); ok(); } };
          w.postMessage({ cmd: 'split', X: d.X, Y: d.Y, nc: d.nc, split: sp, epochs: run.ep.split, lr: 1e-3, bs: 64, seed: s.seed }); });
      }
    }
    async goAdapt(run, d, s) {
      const sp = splitAdapt(d, s.group, s.shots, s.seed); run.sizes = { oldTrain: sp.oldTrain.length, oldTest: sp.oldTest.length, adapt: sp.adapt.length, newTest: sp.newTest.length }; run.base = null;
      if (run.engine.kind === 'webgl') {
        const base = TF.init(d.nc, 100 + s.seed); run.curves.base = [];
        await TF.train(base, d, sp.oldTrain, { epochs: run.ep.base, lr: 1e-3, bs: 64, seed: s.seed + 1, stop: () => run.stopped, onEpoch: async (e, loss, sec) => { run.curves.base.push({ e: e + 1, loss, sec }); this.render(); } });
        run.base = { old: await TF.acc(base, d, sp.oldTest), new: await TF.acc(base, d, sp.newTest) }; this.render();
        for (const [meth] of METHODS) { if (run.stopped) break; const net = TF.clone(base); net.train = [];
          if (meth === 'full') net.train = Object.keys(base.P); else if (meth === 'last') net.train = ['fc2.w', 'fc2.b']; else if (meth.startsWith('lora')) { const [, layer, r] = meth.split('_'); TF.addLoRA(net, layer, +r.slice(1), 11); net.train = [layer + '.A', layer + '.B']; }
          const nt = TF.count(net); run.cur = meth; this.render();
          if (meth !== 'none') await TF.train(net, d, sp.adapt, { epochs: run.ep.adapt, lr: 1e-3, bs: 32, seed: s.seed + 2, stop: () => run.stopped, onEpoch: async () => {} });
          run.methods.push({ meth, trainable: nt, old: await TF.acc(net, d, sp.oldTest), new: await TF.acc(net, d, sp.newTest) }); TF.dispose(net); this.render(); }
        TF.dispose(base); run.cur = null;
      } else {
        run.curves.base = [];
        await new Promise((ok) => { run.resolve = ok; const w = run.worker = makeWorker(); w.onmessage = (ev) => { const m = ev.data;
          if (m.type === 'epoch' && m.tag === 'base') run.curves.base.push({ e: m.e + 1, loss: m.loss, sec: m.sec });
          if (m.type === 'epoch' && m.tag !== 'base') run.cur = m.tag;
          if (m.type === 'base') run.base = { old: m.old, new: m.new };
          if (m.type === 'method') run.methods.push(m);
          if (m.type === 'done') { run.cur = null; w.terminate(); ok(); } this.render(); };
          w.postMessage({ cmd: 'adapt', X: d.X, Y: d.Y, nc: d.nc, split: sp, methods: METHODS, baseEpochs: run.ep.base, adaptEpochs: run.ep.adapt, lr: 1e-3, bs: 64, seed: s.seed }); });
      }
    }
    controls() {
      const s = this.s; const busy = this.run?.phase === 'running' || this.run?.phase === 'loading'; const S = SETS[s.set];
      const groups = S.names || (s.set === 'codh' ? D.split.codh.books : D.split.glyph.books);
      return `<div class="w13-controls"><label>数据 <select data-k="set" ${busy ? 'disabled' : ''}>${Object.entries(SETS).map(([k, v]) => `<option value="${k}" ${k === s.set ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}</select></label>
        <label>${this.mode === 'split' ? '留出的' : '"新"'}${S.unit} <select data-k="group" ${busy ? 'disabled' : ''}>${groups.map((g, i) => `<option value="${i}" ${i === s.group ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></label>
        ${this.mode === 'adapt' ? `<label>每字给几张 <select data-k="shots" ${busy ? 'disabled' : ''}>${[5, 15, 30].map((n) => `<option ${n === s.shots ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : ''}
        <label class="adv-inline">计算方式 <select data-k="engine" ${busy ? 'disabled' : ''}><option value="auto" ${s.engine === 'auto' ? 'selected' : ''}>自动（有 WebGL 用 WebGL）</option><option value="webgl" ${s.engine === 'webgl' ? 'selected' : ''}>TF.js WebGL</option><option value="pure" ${s.engine === 'pure' ? 'selected' : ''}>纯 JavaScript</option></select></label>
        <label class="adv-inline">种子 <select data-k="seed" ${busy ? 'disabled' : ''}>${[0, 1, 2].map((n) => `<option ${n === s.seed ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        ${busy ? '<button data-train="stop">停止</button>' : `<button class="primary" data-train="go">${this.run ? '再训练一次' : '开始训练'}</button>`}</div>`;
    }
    status() {
      const r = this.run; if (!r) return `<p class="sub">数据约 ${this.s.set === 'codh' ? '7.7' : '4.8'} MB，点"开始训练"时才载入；不联网。</p>`;
      if (r.phase === 'loading') return '<p>正在载入数据和计算库……</p>';
      if (r.phase === 'error') return `<p class="bad">没能训练：${esc(r.err)}。可在"进阶"里把计算方式改成纯 JavaScript 再试。</p>`;
      const t = r.total ? `，共 ${r.total.toFixed(0)} 秒` : ''; const why = r.engine?.why ? `（${esc(r.engine.why)}，改用纯 JavaScript）` : '';
      return `<p class="sub">${esc(r.engine?.label || '')}${why}｜${r.phase === 'running' ? '训练中' : r.phase === 'stopped' ? '已停止' : '完成'}${t}</p>`;
    }
    render() { return this.mode === 'split' ? this.renderSplit() : this.renderAdapt(); }
    renderSplit() {
      const r = this.run; const s = this.s; const ref = (s.set === 'codh' ? D.split.codh : D.split.glyph);
      const refBook = ref.by_book.filter((x) => x.val_book === ref.books[s.group]).map((x) => x.val_acc); const refRand = ref.random.filter((x) => x.fold === s.group).map((x) => x.val_acc); const avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
      const c1 = `<p>同一个小网络，同一份数据，两种划分各训练一次：<b>留出${SETS[s.set].whole}</b>做验证，或者<b>随机抽同样多</b>的图做验证。</p>${this.controls()}${this.status()}`;
      let h = '';
      if (!(r && r.curves)) h = `<div class="card"><p>点左栏"开始训练"。这里会逐轮画出两条验证准确率曲线：一条留出${SETS[s.set].whole}，一条随机划分。</p><p class="sub">默认 ${EP.webgl.split} 轮（WebGL）或 ${EP.pure.split} 轮（纯 JavaScript），教师 Mac 的 Chrome 上约 70 秒。</p></div>`;
      if (r && r.curves) {
        const last = (a) => a.length ? a[a.length - 1].val : null; const ep = r.ep?.split || 0;
        h += `<div class="w13-big"><div><span>留出${SETS[s.set].whole}（${r.curves.book.length}/${ep} 轮）</span><b>${pct(last(r.curves.book))}</b></div><div><span>随机划分（${r.curves.random.length}/${ep} 轮）</span><b>${pct(last(r.curves.random))}</b></div></div>
          ${lineChart([{ name: '留出' + SETS[s.set].whole, pts: r.curves.book.map((x) => [x.e, x.val]), cls: 's1' }, { name: '随机划分', pts: r.curves.random.map((x) => [x.e, x.val]), cls: 's2' }].filter((x) => x.pts.length), { ylab: '验证准确率', xlab: '轮', ymin: 0, ymax: 1 })}`;
        if (r.sizes) h += `<p class="sub">训练 ${num(r.sizes.tr)} 张，验证 ${num(r.sizes.va)} 张；每轮约 ${(avg([...r.curves.book, ...r.curves.random].slice(1).map((x) => x.sec)) || 0).toFixed(2)} 秒。</p>`;
      }
      const lastv = (a) => (a && a.length ? a[a.length - 1].val : null); const bb = lastv(r?.curves?.book), rr = lastv(r?.curves?.random);
      let c3 = `<table class="items"><tr><th></th><th class="num">留出${SETS[s.set].whole}</th><th class="num">随机</th><th class="num">差</th></tr>
        <tr><td>这台电脑，刚才</td><td class="num">${pct(bb)}</td><td class="num">${pct(rr)}</td><td class="num">${bb != null && rr != null ? ((rr - bb) * 100).toFixed(1) + ' 点' : '—'}</td></tr>
        <tr><td>教师 Mac，PyTorch 25 轮（3 个种子平均）</td><td class="num">${pct(avg(refBook))}</td><td class="num">${pct(avg(refRand))}</td><td class="num">${((avg(refRand) - avg(refBook)) * 100).toFixed(1)} 点</td></tr></table>
        <p>哪一个才是这个模型的真实水平？要看拿它做什么：拿去<b>${SETS[s.set].unseen}</b>，该信留出的那个。</p><p class="sub">留出"${esc((SETS[s.set].names || ref.books)[s.group])}"；对照记录 ${esc(D.sources.split[s.set === 'codh' ? 0 : 1])}。</p>`;
      c3 += `<div class="adv card"><p>浏览器里默认训练 ${EP.webgl.split} 轮（WebGL）或 ${EP.pure.split} 轮（纯 JavaScript），比 Mac 上的 25 轮少，所以分数会低一些；两种划分的差别照样看得出来。B10 实测（Mac Chrome）：WebGL 每轮 ${D.browser_ref.filter((x) => x.impl === 'tfjs-webgl').at(-1)?.steady_mean.toFixed(2)} 秒，纯 JS ${D.browser_ref.filter((x) => x.impl === 'pure').at(-1)?.steady_mean.toFixed(1)} 秒，Mac 上 PyTorch ${ref.sec_per_epoch.toFixed(2)} 秒。</p></div>`;
      this.outCols([c1, h, c3]);
    }
    renderAdapt() {
      const r = this.run; const s = this.s; const ref = D.adapt_ref[s.set]; const S = SETS[s.set];
      const c1 = `<p>先用其余${S.unit}训练一个"基础模型"，再拿"新"${S.unit}每个字 ${s.shots} 张图去适配，比较四种做法：<b>不训练、全参数微调、只训最后一层、加 LoRA</b>。看两个数：新${S.unit}认得多好，旧${S.unit}还认得多少（忘了多少）。</p>${this.controls()}${this.status()}`;
      let h = r ? '' : `<div class="card"><p>点左栏"开始训练"。先训练基础模型，再依次用四种做法适配；每做完一种，表里添一行。</p><p class="sub">默认基础 ${EP.webgl.base} 轮、适配 ${EP.webgl.adapt} 轮（WebGL），教师 Mac 的 Chrome 上约 70 秒。</p></div>`;
      if (r) {
        if (r.curves?.base?.length && !r.base) h += `<p>基础模型训练中：第 ${r.curves.base.length}/${r.ep?.base} 轮，损失 ${r.curves.base.at(-1).loss.toFixed(3)}</p>`;
        if (r.base) {
          const rows = METHODS.map(([k, lab]) => ({ k, lab, m: r.methods.find((x) => x.meth === k) }));
          const names = S.names || (s.set === 'codh' ? D.split.codh.books : D.split.glyph.books); const refName = S.names ? S.names[D.split.glyph.books.indexOf(ref.new_book)] || ref.new_book : ref.new_book; const same = names[s.group] === refName;
          h += `<p>基础模型：旧${S.unit} ${pct(r.base.old)}，新${S.unit} ${pct(r.base.new)}。${r.cur ? `正在适配：${esc(METHODS.find((x) => x[0] === r.cur)?.[1])}……` : ''}</p>
            <table class="items"><tr><th>做法</th><th class="num">可训练参数</th><th class="num">新${S.unit}</th><th></th><th class="num">旧${S.unit}</th><th class="num">忘了</th><th class="num adv-cell">Mac 上 PyTorch：新／旧／忘</th></tr>
            ${rows.map(({ k, lab, m }) => { const p = ref.summary[k]; return `<tr><td>${esc(lab)}</td><td class="num">${m ? num(m.trainable) : '…'}</td><td class="num">${m ? pct(m.new) : '…'}</td><td>${m ? bar(m.new, 'good') : ''}</td><td class="num">${m ? pct(m.old) : '…'}</td><td class="num ${m && r.base.old - m.old > 0.05 ? 'bad' : ''}">${m ? ((r.base.old - m.old) * 100).toFixed(1) + ' 点' : '…'}</td><td class="num adv-cell">${p && same ? `${pct(p.new_acc)}／${pct(p.old_acc)}／${(p.forget * 100).toFixed(1)}` : '—'}</td></tr>`; }).join('')}</table>${same ? '' : `<p class="sub adv">Mac 上 PyTorch 那次的"新"${S.unit}是 ${esc(refName)}；选它才能并列对照。</p>`}
            <p class="sub">适配 ${r.ep?.adapt} 轮，学习率都是 0.001（与 B7b 相同，否则比的是学习率而不是方法）。用 ${num(r.sizes.adapt)} 张适配，新${S.unit}另 ${num(r.sizes.newTest)} 张、旧${S.unit} ${num(r.sizes.oldTest)} 张评分。</p>`;
        }
      }
      let c3 = '';
      const ms = r?.methods || []; const get = (k) => ms.find((x) => x.meth === k);
      if (r?.base && ms.length) {
        const fg = (m) => ((r.base.old - m.old) * 100);
        const best = [...ms].sort((a, b) => b.new - a.new)[0]; const least = [...ms].filter((m) => m.meth !== 'none').sort((a, b) => fg(a) - fg(b))[0];
        c3 += `<p>新${S.unit}学得最好：<b>${esc(METHODS.find((x) => x[0] === best.meth)?.[1])}</b>（${pct(best.new)}）</p>${least ? `<p>旧${S.unit}忘得最少：<b>${esc(METHODS.find((x) => x[0] === least.meth)?.[1])}</b>（${fg(least).toFixed(1)} 点）</p>` : ''}
          ${get('full') ? `<p>全参数改了 ${num(get('full').trainable)} 个参数，忘了 ${fg(get('full')).toFixed(1)} 点${ms.filter((m) => m.meth.startsWith('lora')).length ? `；LoRA 只改 ${ms.filter((m) => m.meth.startsWith('lora')).map((m) => num(m.trainable)).join('、')} 个` : ''}。</p>` : ''}`;
      } else c3 += '<p class="sub">训练完以后，这里比出"新的学得最好"与"旧的忘得最少"各是哪一种。</p>';
      const P = ref.summary; c3 += `<p>教师 Mac 上 PyTorch（${esc(ref.new_book)}，每字 ${ref.shots} 张）：全参数忘 ${(P.full.forget * 100).toFixed(1)} 点，只训最后一层 ${(P.last.forget * 100).toFixed(1)} 点，LoRA ${(Math.min(P.lora_fc1_r2.forget, P.lora_fc1_r4.forget) * 100).toFixed(1)}—${(Math.max(P.lora_fc1_r2.forget, P.lora_fc1_r4.forget) * 100).toFixed(1)} 点。改的参数越多，新的学得越快，旧的也忘得越多。</p>`;
      c3 += `<div class="adv card"><p>Mac 上 PyTorch 的结果是 3 个种子的平均（${esc(D.sources.adapt[s.set === 'codh' ? 0 : 1])}，新${S.unit}＝${esc(ref.new_book)}，每字 ${ref.shots} 张）。浏览器里只跑一个种子，基础模型轮数也可能更少，数字不会逐位相同；要看的是排序：改的参数越多，新的学得越快，旧的也忘得越多；LoRA 只改两个小矩阵，忘得少。</p></div>`;
      this.outCols([c1, h, c3]);
    }
  }
  reg('w13-train', Train);
  window.W13.train = { getData, splitByGroup, splitAdapt, TF, makeWorker, EP, pickEngine, SETS, pureSrc: pureFactory.toString() };  // EP 供测试时把轮数调小
})();
