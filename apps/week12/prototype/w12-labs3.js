/* 第十二周页面组件（三）：第二、三批页 D06、D24、D27、D28｜候选，未经教师确认｜2026-12-02 */
(() => {
  'use strict';
  const { register } = window.Deck;
  const { L, D, esc, tier, Lab, term, pending, srcBox, recMeta, download, cpCast, recShot, castTabs } = window.W12;
  const imgs = (id) => (recMeta(id).images || []);
  const shot = (src, cap) => `<figure class="w12-shot"><img src="${esc(src)}" alt="${esc(cap)}" loading="lazy"><figcaption class="sub">${esc(cap)}</figcaption></figure>`;

  /* ================= D06 环境 ================= */
  class Env extends Lab {
    defaults() { return { picks: {} }; }
    render() {
      const s = this.s; const P = D.pypi; const done = Object.keys(s.picks).length === P.items.length;
      this.out(`<div class="w12-two"><section><h4>环境的两段回放 ${tier('预存回放')}</h4>${castTabs([
        { label: 'B 线②：uv 建项目', html: cpCast(2, 'uv 建项目') },
        { label: 'A 线：锁文件挡住"偷偷换版本"', html: `<w12-cast rec="R-04" track='[{"line_match":"Cargo\\\\.lock","kind":"term","atom":"锁文件"},{"line_match":"cargo build","kind":"term","atom":"构建"}]'></w12-cast>
        <p class="sub">把 Cargo.toml 里 regex 的版本要求改成 =1.13.0，${term('锁文件')}里记的是 1.13.1；加了 --locked，cargo 拒绝改锁文件，直接报错。实际报错原文见回放。</p>` }])}
        ${srcBox('Cargo.toml（TOML 格式，562e87e）', D.dezoomify.cargoToml)}${srcBox('Cargo.lock 开头', D.dezoomify.cargoLock.split('\n').slice(0, 30).join('\n'))}</section>
        <section><h4>包名核验 ${tier('实际计算', '判定')} ${tier('教学构造', '两个编造的名字')}</h4>
        <p>编程智能体推荐了下面五个${term('库')}。哪两个是它编造的？先猜，再看软件包${term('仓库', '仓库', '软件包仓库')} PyPI 的查询结果。</p>
        <table class="items">${P.items.map((it, i) => { const v = s.picks[i]; return `<tr><td><code>${esc(it.name)}</code></td><td><label><input type="radio" name="p${i}" value="real" ${v === 'real' ? 'checked' : ''}> 真的</label> <label><input type="radio" name="p${i}" value="fake" ${v === 'fake' ? 'checked' : ''}> 编造的</label></td><td>${done ? (it.exists ? `存在：${esc(it.version)}（${esc(it.uploaded)}），${esc(it.license)}` : `<span class="nil">查无此包（404）</span>`) + (((v === 'real') === it.exists) ? ' <span class="ok">猜对</span>' : ' <span class="nil">猜错</span>') : ''}</td></tr>`; }).join('')}</table>
        <p class="sub">${esc(P.source)}。案例 C-12：代码模型编造的包名，有人会抢先注册同名的恶意包。</p></section></div>`);
    }
    onChange(e) { const m = e.target.name?.match(/^p(\d)$/); if (m) this.set({ picks: { ...this.s.picks, [m[1]]: e.target.value } }); }
  }
  register('w12-env', Env);

  /* ================= D24 变异测试 ================= */
  // 存活的 4 个变异体，照 mutmut 3.9.0 的实际输出改写为 JS，学生加测试后页面重算
  const MUT = [['range(0, H, t) → range(0, t)', (W, H, t) => { const o = []; for (let y = 0; y < t; y += 1) for (let x = 0; x < W; x += t) o.push([x, y, Math.min(t, W - x), Math.min(t, H - y)]); return o; }],
    ['append(…) → append(None)', (W, H, t) => { const o = []; for (let y = 0; y < H; y += t) for (let x = 0; x < W; x += t) o.push(null); return o; }],
    ['W - x → W + x', (W, H, t) => { const o = []; for (let y = 0; y < H; y += t) for (let x = 0; x < W; x += t) o.push([x, y, Math.min(t, W + x), Math.min(t, H - y)]); return o; }],
    ['H - y → H + y', (W, H, t) => { const o = []; for (let y = 0; y < H; y += t) for (let x = 0; x < W; x += t) o.push([x, y, Math.min(t, W - x), Math.min(t, H + y)]); return o; }]];
  const ADD = [['面积之和等于 W·H（5, 3, 2）', (f) => { const o = f(5, 3, 2); return o.every(Boolean) && o.reduce((a, [, , w, h]) => a + w * h, 0) === 15; }], ['第三块是 (4, 0, 1, 2)', (f) => JSON.stringify(f(5, 3, 2)[2]) === JSON.stringify([4, 0, 1, 2])], ['块数等于 ⌈W/t⌉·⌈H/t⌉（7, 7, 2）', (f) => f(7, 7, 2).length === 16]];
  class Mut extends Lab {
    defaults() { return { add: [] }; }
    render() {
      const m = D.mutmut; const s = this.s;
      const killed = MUT.map(([, f]) => s.add.some((i) => { try { return !ADD[i][1](f); } catch { return true; } }));
      const g1 = m.groups[0]; const k = g1.killed + killed.filter(Boolean).length;
      this.out(`<div class="w12-two"><section><h4>三组测试的变异得分 ${tier('预存回放', 'mutmut 3.9.0 实际运行，2026-12-02')}</h4>
        <table class="items"><tr><th>测试</th><th>杀死／总数</th><th>变异得分</th></tr>${m.groups.map((g) => `<tr><td>${esc(g.label)}</td><td>${g.killed}／${g.total}</td><td>${(100 * g.killed / g.total).toFixed(1)}%</td></tr>`).join('')}</table>
        <p class="w12-formula">变异得分 ＝ 被杀死的变异体数 ／ 变异体总数；例：22／26 ＝ 84.6%</p>
        <p class="sub">${esc(m.source)}。只有一个固定例子时 4 个变异体存活；补上面积与边缘宽，26 个全部杀死，再加属性测试也是 26 个——这个小函数上，差距在"有没有查面积"，扩充部分乙四已据此改写。</p>
        ${srcBox('被测函数（扩充部分乙二的 tiles.py）', m.function)}${srcBox('第一组测试', m.groups[0].tests)}</section>
        <section><h4>为存活的变异体补一条测试 ${tier('实际计算', '页面把 4 个存活变异体改写成 JS 重算')}</h4>
        <table class="items">${MUT.map(([l], i) => `<tr class="${killed[i] ? 'badrow' : ''}"><td><code>${esc(l)}</code></td><td>${killed[i] ? '<span class="nil">被杀死</span>' : '存活'}</td></tr>`).join('')}</table>
        <p>加哪条测试？<br>${ADD.map(([l], i) => `<label><input type="checkbox" data-add="${i}" ${s.add.includes(i) ? 'checked' : ''}> ${esc(l)}</label>`).join('<br>')}</p>
        <p>第一组加上这些以后：<b>${k}／26</b>（${(100 * k / 26).toFixed(1)}%）</p></section></div>`);
    }
    onChange(e) { const i = e.target.dataset.add; if (i !== undefined) { const a = new Set(this.s.add); e.target.checked ? a.add(+i) : a.delete(+i); this.set({ add: [...a].sort() }); } }
  }
  register('w12-mut', Mut);

  /* ================= D27 案例页 ================= */
  class Cases17 extends Lab {
    defaults() { return { open: 'C-01' }; }
    render() {
      const C = D.cases.cards; const c = C.find((x) => x.id === this.s.open) || C[0];
      this.out(`<div class="w12-thru"><aside>${C.map((x) => `<button class="${x.id === c.id ? 'on' : ''}" data-case="${x.id}">${x.id} ${esc((x.title || '').slice(0, 18))}</button>`).join('')}</aside>
        <section><h4>${esc(c.id)}　${esc(c.title)}</h4>${[['讲义位置', 'lecture'], ['问题', 'question'], ['材料', 'material'], ['发现', 'findings'], ['局限', 'limits'], ['学生可做', 'task'], ['演示建议', 'demo'], ['获取与许可', 'access'], ['来源', 'source']].map(([l, k]) => c[k] ? `<p><b>${l}</b>：${esc(c[k])}</p>` : '').join('')}
        <p class="sub">${esc(D.cases.source)}。${tier('静态')}</p></section></div>`);
    }
    onClick(e) { const b = e.target.closest('[data-case]'); if (b) this.set({ open: b.dataset.case }); }
  }
  register('w12-cases17', Cases17);

  /* ================= D28 工具与资源 ================= */
  class Res extends Lab {
    get noShell() { return true; }
    defaults() { return { st: '全部' }; }
    render() {
      const R = D.resources; const st = this.s.st; const list = R.items.filter((x) => st === '全部' || x.stage === st);
      this.out(`<p>${['全部', '规划', '设计', '开发', '测试', '全讲'].map((x) => `<button class="small ${x === st ? 'on' : ''}" data-st="${x}">${x}</button>`).join(' ')} ${tier('静态')}</p>
        <div class="w12-res">${list.map((x) => `<div class="w12-card2"><img src="${esc(x.qr)}" alt="二维码：${esc(x.url)}" width="84" height="84"><div><b>${esc(x.name)}</b> <span class="sub">${esc(x.license)}</span><br>${esc(x.use)}<br><a href="${esc(x.url)}" target="_blank" rel="noopener" class="sub">${esc(x.url)}</a></div></div>`).join('')}</div>
        <p class="sub">${esc(R.source)}。可练习的仓库：dezoomify-rs（GPL-3.0）、mini-swe-agent（MIT）、B 线示例仓库 tiny-tiles-demo（MIT，列在最后，讲义附录尚未收入）。</p>`);
    }
    onClick(e) { const b = e.target.closest('[data-st]'); if (b) this.set({ st: b.dataset.st }); }
  }
  register('w12-res', Res);
})();
