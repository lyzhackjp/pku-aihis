/* 第十三周：封面（D00）与课前准备（D21）｜候选，未经教师确认｜2026-12-08
   课前准备只在本机浏览器里做：检查 WebGL、载入演示⑧的两份训练数据、预热、测速；不联网、不下载。
   预热与载入的结果只在这个网页打开期间有效；"上次准备"的摘要存在本浏览器。 */
(() => {
  'use strict';
  const { esc, tier, Lab, pct, num, store } = window.W13;
  const reg = (n, c) => window.Deck.register(n, c);
  const TR = () => window.W13.train;
  const PKEY = 'prep';

  /* ================= D00 封面 ================= */
  const PARTS = [['导入', 'D01', '同一部书，两个分数'], ['一　选型', 'D02', '模型的种类与挑选'], ['二　数据', 'D05', '特点、预处理、划分、增强'],
    ['三　训练的阶段', 'D09', '预训练、微调、偏好与强化学习'], ['四　动手微调', 'D12', '浏览器、Mac、网页界面、Codex'], ['五　权重与部署', 'D17', '格式、部署、模型卡'], ['贯穿', 'D20', '我的模型使用说明']];
  class Cover extends Lab {
    defaults() { return {}; }
    connectedCallback() { super.connectedCallback(); if (!this._hc) { this._hc = () => { if (location.hash === '#D00') this.render(); }; window.addEventListener('hashchange', this._hc); } }
    render() {
      const P = store.get(PKEY, null);
      const prep = P && P.summary ? `<span class="good">上次准备：${esc(P.summary)}（${esc(P.at)}）</span>` : '<span>还没有在这台电脑上准备过</span>';
      window.Deck.rerender(this, `<div class="hero-lab w13-hero"><div>
          <p class="w13-hero-k">第十三讲</p><p class="hero-title">定制属于你自己的机器学习模型</p>
          <p class="hero-lead">这一讲回答一个问题：什么时候值得为自己的材料训练一个模型，又怎样知道它学会了。我们挑一个现成的模型，按书分好数据，在浏览器、Mac 和网页界面上各训练一次，再把它部署出去、写成模型卡。</p></div>
        <div class="hero-claim"><small>五节，一条贯穿（点进对应页）</small>
          <div class="hero-path">${PARTS.map(([a, p, t]) => `<a href="#${p}"><b>${esc(a)}</b> <small>${p}｜${esc(t)}</small></a>`).join('')}</div>
          <p class="w13-hero-line">页面上每一处结果都标明来历：${['实际计算', '实际运行', '预存回放', '教学构造', '静态'].map((t) => tier(t, '')).join(' ')}</p>
          <p class="w13-hero-line">浏览器里训练的两页（演示⑧）要先准备：<a href="#D21" class="w13-hero-prep">课前准备 →</a> ${prep}</p>
          <p class="w13-hero-line">从数据到模型卡，在浏览器里动手走一遍：<a href="#D22" class="w13-hero-prep">动手全流程 →</a></p></div></div>`);
    }
  }
  reg('w13-cover', Cover);

  /* ================= D21 课前准备 ================= */
  const ST = { idle: '未开始', run: '进行中', ok: '完成', bad: '没成功', skip: '不需要' };
  class Prep extends Lab {
    defaults() { return { half: false }; }
    get tpl() { return 'repeat(5, minmax(0, 1fr))'; }
    get activeStep() { return this.cur ?? 0; }
    badges() { return tier('实际计算', '在这台电脑的浏览器里当场检查、载入、预热和测速；不联网'); }
    connectedCallback() { this.r = { check: 'idle', data: 'idle', warm: 'idle', bench: 'idle' }; this.info = {}; super.connectedCallback(); }
    onClick(e) {
      const b = e.target.closest('[data-prep]'); if (!b || this.busy) return; const k = b.dataset.prep;
      if (k === 'all') this.all(); else if (k === 'half') this.halve(); else this.step(k);
    }
    async all() { for (const k of ['check', 'data', 'warm', 'bench']) { if (!(await this.step(k))) break; } }
    halve() {
      const EP = TR().EP; if (!Prep.orig) Prep.orig = JSON.parse(JSON.stringify(EP)); const on = !this.s.half;
      for (const eng of Object.keys(Prep.orig)) for (const k of Object.keys(Prep.orig[eng])) EP[eng][k] = on ? Math.max(1, Math.round(Prep.orig[eng][k] / 2)) : Prep.orig[eng][k];
      this.s.half = on; this.estimate(); this.set({ half: on }, { persist: false });
    }
    async step(k) {
      this.busy = true; this.cur = ['check', 'data', 'warm', 'bench'].indexOf(k); this.r[k] = 'run'; this.render();
      try { await this['do_' + k](); if (this.r[k] === 'run') this.r[k] = 'ok'; }
      catch (err) { this.r[k] = 'bad'; this.info[k + 'Err'] = err.message; }
      this.busy = false; this.save(); this.render(); return this.r[k] !== 'bad';
    }
    async do_check() {
      const c = document.createElement('canvas'); const gl = c.getContext('webgl2') || c.getContext('webgl');
      const ua = navigator.userAgent; const br = (ua.match(/(Edg|Chrome|Firefox|Version)\/(\d+)/) || [])[0] || '未识别';
      this.info.env = { gl: gl ? (c.getContext('webgl2') ? 'WebGL 2' : 'WebGL 1') : '没有', cores: navigator.hardwareConcurrency || '—', mem: navigator.deviceMemory ? navigator.deviceMemory + ' GB（浏览器报告的约数）' : '浏览器不报告', br: br.replace('Version', 'Safari').replace('/', ' ') };
      this.info.engine = await TR().pickEngine('auto');
      if (this.info.engine.kind === 'webgl' && this.info.env.gl === '没有') this.info.env.gl = '可用（由 TF.js 检出）';
      if (this.info.engine.kind === 'pure' && this.info.env.gl !== '没有') this.info.env.gl += '（TF.js 用不上）';
    }
    async do_data() {
      this.info.sets = [];
      for (const key of Object.keys(TR().SETS)) { const t0 = performance.now(); const d = await TR().getData(key); this.info.sets.push({ label: TR().SETS[key].label, n: d.N, nc: d.nc, groups: d.groups.length, sha: d.meta.sha256, src: d.meta.src, sec: (performance.now() - t0) / 1000 }); }
    }
    async do_warm() {
      if (!this.info.engine) await this.do_check(); if (!this.info.sets) await this.do_data();
      if (this.info.engine.kind !== 'webgl') { this.r.warm = 'skip'; return; }
      const { TF, getData, splitByGroup } = TR(); const d = await getData('codh'); const sp = splitByGroup(d, 1, 0); const idx = sp.book.tr.slice(0, 512); const secs = [];
      const net = TF.init(d.nc, 7); await TF.train(net, d, idx, { epochs: 2, lr: 1e-3, bs: 64, seed: 1, stop: () => false, onEpoch: async (e, l, sec) => { secs.push(sec); } }); TF.dispose(net);
      this.info.warm = secs;
    }
    async do_bench() {
      if (!this.info.engine) await this.do_check(); if (!this.info.sets) await this.do_data();
      const { TF, getData, splitByGroup, makeWorker } = TR(); const d = await getData('codh'); const sp = splitByGroup(d, 1, 0); const n = sp.book.tr.length;
      let sec;
      if (this.info.engine.kind === 'webgl') { const net = TF.init(d.nc, 9); await TF.train(net, d, sp.book.tr, { epochs: 1, lr: 1e-3, bs: 64, seed: 2, stop: () => false, onEpoch: async (e, l, s) => { sec = s; } }); TF.dispose(net); }
      else sec = await new Promise((ok, bad) => { const w = makeWorker(); w.onerror = (e) => { w.terminate(); bad(new Error(e.message)); }; w.onmessage = (ev) => { if (ev.data.type === 'epoch') { w.terminate(); ok(ev.data.sec); } }; w.postMessage({ cmd: 'split', X: d.X, Y: d.Y, nc: d.nc, split: sp, epochs: 1, lr: 1e-3, bs: 64, seed: 0 }); });
      this.info.bench = { sec, n, perImg: sec / n, d }; this.estimate();
    }
    estimate() {
      const B = this.info.bench; if (!B) return; const { EP, splitAdapt } = TR(); const e = EP[this.info.engine.kind]; const d = B.d;
      const sp = splitAdapt(d, 6, 15, 0); const g = (f) => Math.round(f * B.perImg);
      this.info.est = { d07: g(2 * e.split * B.n), d12: g(e.base * sp.oldTrain.length + 5 * e.adapt * sp.adapt.length), ep: { ...e } };
      this.save();
    }
    save() {
      const I = this.info; if (!I.engine) return; const E = I.est;
      const summary = `${I.engine.kind === 'webgl' ? 'WebGL' : '纯 JavaScript'}${E ? `，演示⑧两页约 ${E.d07} 秒、${E.d12} 秒` : ''}${this.r.data === 'ok' ? '，数据已载入' : ''}`;
      store.set(PKEY, { summary, at: ((t) => `${t.getMonth() + 1}月${t.getDate()}日 ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`)(new Date()) });
    }
    badge(k) { const v = this.r[k]; return `<span class="w13-st ${v}">${ST[v]}</span>`; }
    render() {
      const I = this.info, r = this.r; const E = I.est; const P = store.get(PKEY, null);
      const c1 = `<p>先看这台电脑的浏览器能不能用 GPU 计算（WebGL）。能，演示⑧就用 TF.js；不能，改用纯 JavaScript，慢几倍但结果相同。</p>
        <p><button data-prep="check">检查</button> ${this.badge('check')}</p>
        ${I.env ? `<table class="items"><tr><th>WebGL</th><td>${esc(I.env.gl)}</td></tr><tr><th>浏览器</th><td>${esc(I.env.br)}</td></tr><tr><th>处理器核数</th><td>${esc(String(I.env.cores))}</td></tr><tr><th>内存</th><td>${esc(I.env.mem)}</td></tr><tr><th>演示⑧将用</th><td><b>${esc(I.engine?.label || '')}</b>${I.engine?.why ? `<br><span class="sub">${esc(I.engine.why)}</span>` : ''}</td></tr></table>` : ''}
        ${I.checkErr ? `<p class="bad">${esc(I.checkErr)}</p>` : ''}`;
      const c2 = `<p>演示⑧用的两份字图，随页面放在本地（不联网）。载入内存后，D07、D12 点"开始训练"不用再等。</p>
        <p><button data-prep="data">载入</button> ${this.badge('data')}</p>
        ${I.sets ? `<table class="items"><tr><th>数据</th><th class="num">张数</th><th class="num">用时</th></tr>${I.sets.map((x) => `<tr><td>${esc(x.label)}<br><span class="sub">${x.nc} 类，${x.groups} 组；校验 ${esc(x.sha)}</span></td><td class="num">${num(x.n)}</td><td class="num">${x.sec < 0.05 ? '已在内存' : x.sec.toFixed(1) + ' 秒'}</td></tr>`).join('')}</table>` : ''}
        ${I.dataErr ? `<p class="bad">${esc(I.dataErr)}</p>` : ''}`;
      const c3 = `<p>WebGL 第一次计算要先准备 GPU 程序，所以第一轮特别慢（教师 Mac 实测：第一轮 10.5 秒，之后每轮 1.8 秒）。先用一小份数据训练两轮，把这段时间花在课前。</p>
        <p><button data-prep="warm">预热</button> ${this.badge('warm')}</p>
        ${I.warm ? `<p>第一轮 <b>${I.warm[0].toFixed(1)} 秒</b>，第二轮 <b>${I.warm[1].toFixed(1)} 秒</b>（512 张）。${I.warm[0] < 1 ? '第一轮已经很快，说明这次打开后 GPU 程序已经备好。' : ''}预热只在这个网页打开期间有效，刷新后要再做一次。</p>` : r.warm === 'skip' ? '<p class="sub">纯 JavaScript 不需要预热。</p>' : ''}
        ${I.warmErr ? `<p class="bad">${esc(I.warmErr)}</p>` : ''}`;
      const c4 = `<p>按 D07 的设置完整训练一轮，量每轮用时，估算演示⑧两页按默认轮数各要多久。</p>
        <p><button data-prep="bench">测速</button> ${this.badge('bench')}</p>
        ${I.bench ? `<p>一轮 ${num(I.bench.n)} 张，用时 <b>${I.bench.sec.toFixed(1)} 秒</b>。</p>` : ''}
        ${E ? `<table class="items"><tr><th>页</th><th class="num">轮数</th><th class="num">约需</th></tr><tr><td>D07 两种划分</td><td class="num">${E.ep.split} × 2</td><td class="num"><b>${E.d07} 秒</b></td></tr><tr><td>D12 四种适配</td><td class="num">基础 ${E.ep.base}、适配 ${E.ep.adapt}</td><td class="num"><b>${E.d12} 秒</b></td></tr></table>
          <p class="sub">按每张图的用时粗估，不含评分与画图，实际会稍长；教师 Mac 的 Chrome 估 65、64 秒，实测 68、73 秒（B11）。</p>
          <p><button data-prep="half" class="${this.s.half ? 'on' : ''}">${this.s.half ? '已把轮数减半（再点恢复）' : '这台电脑较慢：本次把轮数减半'}</button></p><p class="sub">减半后分数会低一些，两种划分、四种适配的差别照样看得出来；只对这个网页打开期间有效。</p>` : ''}
        ${I.benchErr ? `<p class="bad">${esc(I.benchErr)}</p>` : ''}`;
      const done = ['check', 'data', 'warm', 'bench'].every((k) => ['ok', 'skip'].includes(r[k]));
      const c5 = `<p><button class="primary" data-prep="all" ${this.busy ? 'disabled' : ''}>${this.busy ? '准备中……' : '一键准备'}</button></p>
        ${done ? `<div class="card"><p class="good"><b>已就绪</b></p><p>${esc(store.get(PKEY, {}).summary || '')}</p>${E && Math.max(E.d07, E.d12) > 180 ? `<p class="bad">两页各要 ${Math.round(Math.max(E.d07, E.d12) / 60)} 分钟左右，课上等不起：建议在第 4 栏把轮数减半，或者这两页改看教师机演示。</p>` : ''}${this.s.half ? '<p class="sub">本次已把轮数减半（刷新后恢复默认）。</p>' : ''}<p class="sub">可以截图发给助教。上课时不要刷新本页，否则要重新预热。</p></div>` : P?.summary ? `<p class="sub">上次准备：${esc(P.summary)}（${esc(P.at)}）。预热不跨刷新保留，课前再点一次。</p>` : '<p class="sub">依次做左边四步，约半分钟到一分钟。</p>'}
        <p>准备好以后：${['D07', 'D12'].map((p) => `<a href="#${p}" class="w13-go">${p} →</a>`).join(' ')}</p>
        <p class="sub">本页不联网、不下载；用到的 TF.js 4.22.0 与两份数据都随页面放在本地。其余各页是回放与页面内计算，不需要准备。</p>`;
      this.outCols([c1, c2, c3, c4, c5]);
    }
  }
  reg('w13-prep', Prep);
})();
