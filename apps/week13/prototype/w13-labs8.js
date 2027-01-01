/* 第十三周 动态演示：D22 "一步怎么算"自动播放｜候选，未经教师确认｜2026-12-09
   设计借鉴第二周助教样例（slides-src：real-agent-harness 的流光连线、text2vec-pipeline 的分阶段揭示），代码为本周重写。
   动画开在一层覆盖在本页上的面板里，不随页面重画；关闭或翻页即停。 */
(() => {
  'use strict';
  const { esc } = window.W13;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- 公用：覆盖面板 ---------- */
  function overlay(title) {
    const ov = document.createElement('div'); ov.className = 'w13-ov';
    ov.innerHTML = `<div class="w13-ov-box"><div class="w13-ov-top"><b>${esc(title)}</b><span class="w13-ov-ctl"></span><button data-ov="close">关闭 ✕</button></div><div class="w13-ov-body"></div></div>`;
    document.body.appendChild(ov);
    const st = { stop: false, pause: false, speed: 1 };
    const close = () => { st.stop = true; ov.remove(); window.removeEventListener('hashchange', close); document.removeEventListener('keydown', esc_, true); };
    const esc_ = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('[data-ov="close"]')) close(); });
    window.addEventListener('hashchange', close); document.addEventListener('keydown', esc_, true);
    /* 等待：尊重暂停与速度；关掉以后抛出，让动画链停下 */
    st.wait = async (ms) => { let t = 0; while (t < ms / st.speed) { if (st.stop) throw new Error('stopped'); if (!st.pause) t += 40; await sleep(40); } if (st.stop) throw new Error('stopped'); };
    return { ov, body: ov.querySelector('.w13-ov-body'), ctl: ov.querySelector('.w13-ov-ctl'), st, close };
  }
  const speedSel = () => `速度 <select data-ov="speed"><option value="0.5">慢</option><option value="1" selected>中</option><option value="2">快</option></select>`;

  /* ---------- D22："一步怎么算"自动播放 ---------- */
  function cv(w, h, scale, cls = '') { const c = document.createElement('canvas'); c.width = w * scale; c.height = h * scale; c.className = 'w13-cv ' + cls; return c; }
  function paint(c, arr, off, w, h, scale, max, upto = w * h, gray = false) {
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    for (let q = 0; q < Math.min(upto, w * h); q++) { const v = Math.max(0, Math.min(1, arr[off + q] / max)); g.fillStyle = gray ? `rgb(${255 - v * 255},${255 - v * 255},${255 - v * 255})` : `rgb(${255 - v * 225},${255 - v * 180},${255 - v * 90})`; g.fillRect((q % w) * scale, Math.floor(q / w) * scale, scale, scale); }
  }
  function calcPlay(o) {
    const { X, i, ex, chars, lr, model } = o; const y = ex.y; const P = overlay(`动画：一张"${chars[y]}"走一遍网络（${model}）`); const { body, ctl, st } = P;
    ctl.innerHTML = `<button data-cp="play">▶ 播放</button><button data-cp="pause">❚❚ 暂停</button>${speedSel()}`;
    let bo = 0, bv = -1; for (let f = 0; f < 8; f++) for (let q = 0; q < 1024; q++) if (ex.a1[f * 1024 + q] > bv) { bv = ex.a1[f * 1024 + q]; bo = f; }
    const img = X.subarray(i * 1024, i * 1024 + 1024); const W = ex.P['c1.w'], bb = ex.P['c1.b'][bo];
    body.innerHTML = `<div class="cp-row"><figure><figcaption>输入 32×32</figcaption><div class="cp-in"></div></figure>
        <figure><figcaption>第 ${bo + 1} 个卷积核（3×3）滑过整张图</figcaption><div class="cp-fm"></div></figure>
        <div class="cp-calc"><h4>这一格怎么算</h4><div class="cp-calc-b"><p class="sub">点"播放"。</p></div></div></div>
      <div class="cp-pipe"><section data-s="pool"><h5>池化 → 16×16×8</h5><div></div></section><section data-s="c2"><h5>卷积 2 → 16 张</h5><div></div></section><section data-s="c3"><h5>卷积 3 → 32 张</h5><div></div></section>
        <section data-s="fc1"><h5>全连接 1 → 64</h5><div></div></section><section data-s="out"><h5>输出 → 11 个概率</h5><div></div></section><section data-s="loss"><h5>损失</h5><div></div></section></div>
      <div class="cp-back"><h5>← 反向传播：各层梯度大小（从输出往回）</h5><div></div></div><div class="cp-upd"></div>`;
    const cin = cv(32, 32, 6), cfm = cv(32, 32, 6); body.querySelector('.cp-in').appendChild(cin); body.querySelector('.cp-fm').appendChild(cfm);
    const box = document.createElement('div'); box.className = 'cp-box'; body.querySelector('.cp-in').appendChild(box);
    paint(cin, img, 0, 32, 32, 6, 1, 1024, true); paint(cfm, ex.a1, bo * 1024, 32, 32, 6, bv, 0);
    const calcB = body.querySelector('.cp-calc-b'); const sec = (k) => body.querySelector(`[data-s="${k}"] div`);
    const cell = (yy, xx) => { const cs = []; let s = bb; for (let ky = 0; ky < 3; ky++) for (let kx = 0; kx < 3; kx++) { const iy = yy + ky - 1, ix = xx + kx - 1; const xv = iy < 0 || iy > 31 || ix < 0 || ix > 31 ? 0 : img[iy * 32 + ix]; const wv = W[bo * 9 + ky * 3 + kx]; s += xv * wv; cs.push([xv, wv]); } return [cs, s]; };
    const showCell = (yy, xx) => { const [cs, s] = cell(yy, xx); box.style.left = `${(xx - 1) * 6}px`; box.style.top = `${(yy - 1) * 6}px`;
      calcB.innerHTML = `<p>第 ${yy + 1} 行、第 ${xx + 1} 列</p><table class="w13-conv"><tr><th>像素</th>${cs.map((c) => `<td>${c[0].toFixed(2)}</td>`).join('')}</tr><tr><th>核</th>${cs.map((c) => `<td>${c[1].toFixed(2)}</td>`).join('')}</tr><tr><th>相乘</th>${cs.map((c) => `<td>${(c[0] * c[1]).toFixed(2)}</td>`).join('')}</tr></table>
        <p>相加 ＋ 偏置 ${bb.toFixed(2)} ＝ <b>${s.toFixed(3)}</b> → ReLU → <b>${Math.max(0, s).toFixed(3)}</b></p>`; };
    let running = false;
    async function run() {
      if (running) { st.pause = false; return; } running = true; st.pause = false;
      try {
        body.querySelectorAll('.cp-pipe section, .cp-back').forEach((s) => s.classList.remove('on')); body.querySelectorAll('.cp-pipe div, .cp-back div, .cp-upd').forEach((d) => { d.innerHTML = ''; });
        /* 1 卷积：先慢走几格，再快 */
        const slow = [[0, 0], [0, 1], [0, 2], [6, 10], [12, 14], [15, 15]];
        for (const [yy, xx] of slow) { showCell(yy, xx); paint(cfm, ex.a1, bo * 1024, 32, 32, 6, bv, yy * 32 + xx + 1); await st.wait(900); }
        for (let q = 0; q <= 1024; q += 16) { const yy = Math.min(31, Math.floor(q / 32)), xx = q % 32; showCell(yy, xx); paint(cfm, ex.a1, bo * 1024, 32, 32, 6, bv, q); await st.wait(45); }
        box.style.display = 'none'; calcB.insertAdjacentHTML('beforeend', `<p class="sub">8 个核 × 1,024 个位置：这样的乘加做 8,192 次。</p>`);
        /* 2 池化 */
        body.querySelector('[data-s="pool"]').classList.add('on'); const pool = new Float32Array(256); let pm = 1e-9; for (let r = 0; r < 16; r++) for (let c = 0; c < 16; c++) { let m = 0; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) m = Math.max(m, ex.a1[bo * 1024 + (2 * r + a) * 32 + 2 * c + b]); pool[r * 16 + c] = m; pm = Math.max(pm, m); }
        const cp = cv(16, 16, 6); sec('pool').appendChild(cp); for (let q = 0; q <= 256; q += 16) { paint(cp, pool, 0, 16, 16, 6, pm, q); await st.wait(60); }
        sec('pool').insertAdjacentHTML('beforeend', '<p class="sub">每 2×2 取最大</p>'); await st.wait(500);
        /* 3、4 卷积 2、3 */
        for (const [k, arr, n, wd] of [['c2', ex.a2, 16, 16], ['c3', ex.a3, 32, 8]]) {
          body.querySelector(`[data-s="${k}"]`).classList.add('on'); let m = 1e-9; for (const v of arr) m = Math.max(m, v);
          for (let f = 0; f < n; f++) { const c = cv(wd, wd, wd === 16 ? 2 : 3); paint(c, arr, f * wd * wd, wd, wd, wd === 16 ? 2 : 3, m); sec(k).appendChild(c); await st.wait(60); }
          await st.wait(400);
        }
        /* 5 全连接 1 */
        body.querySelector('[data-s="fc1"]').classList.add('on'); const hm = Math.max(1e-9, ...ex.h); const ch = cv(8, 8, 10); sec('fc1').appendChild(ch); for (let q = 0; q <= 64; q += 4) { paint(ch, ex.h, 0, 8, 8, 10, hm, q); await st.wait(60); }
        sec('fc1').insertAdjacentHTML('beforeend', '<p class="sub">512 个数各乘权重再相加，64 次</p>'); await st.wait(400);
        /* 6 输出 */
        body.querySelector('[data-s="out"]').classList.add('on'); sec('out').innerHTML = `<div class="w13-pb cp-pb">${ex.p.map((v, k) => `<span class="${k === y ? 'y' : ''}"><i style="height:0%"></i><b>${chars[k]}</b></span>`).join('')}</div>`;
        await st.wait(100); sec('out').querySelectorAll('i').forEach((el, k) => { el.style.height = Math.max(1, ex.p[k] * 100) + '%'; }); await st.wait(1100);
        sec('out').insertAdjacentHTML('beforeend', `<p class="sub">"${chars[y]}"：${(ex.p[y] * 100).toFixed(1)}%</p>`);
        body.querySelector('[data-s="loss"]').classList.add('on'); sec('loss').innerHTML = `<p class="cp-big">−ln ${ex.p[y].toFixed(3)}<br>＝ <b>${ex.loss.toFixed(3)}</b></p>`; await st.wait(1000);
        /* 7 反向 */
        const L = [['fc2', '全连接 2'], ['fc1', '全连接 1'], ['c3', '卷积 3'], ['c2', '卷积 2'], ['c1', '卷积 1']]; const gm = Math.max(...L.map(([k]) => ex.gn[k + '.w'])); body.querySelector('.cp-back').classList.add('on');
        for (const [k, n] of L) { body.querySelector('.cp-back div').insertAdjacentHTML('beforeend', `<span class="w13-gn">${n} <i style="width:${Math.max(2, ex.gn[k + '.w'] / gm * 90)}px"></i> ${ex.gn[k + '.w'].toFixed(4)}</span>`); await st.wait(450); }
        /* 8 更新 */
        const row = [...Array(64).keys()].map((j) => [j, ex.gfc2[y * 64 + j]]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3);
        body.querySelector('.cp-upd').innerHTML = `<h5>更新（Adam 第一步：每个参数朝梯度反方向挪约 ${lr}）</h5><table class="w13-conv"><tr><th>权重</th><th>现在</th><th>梯度</th><th>更新后</th></tr>${row.map(([j, g]) => { const w = ex.P['fc2.w'][y * 64 + j]; return `<tr><td>${chars[y]}←特征 ${j + 1}</td><td>${w.toFixed(4)}</td><td>${g.toFixed(4)}</td><td><b>${(w - lr * g / (Math.abs(g) + 1e-8)).toFixed(4)}</b></td></tr>`; }).join('')}</table><p class="sub">一张图的一步。真正训练时一批 64 张平均后再更新；本页一轮 22 次更新，12 轮共 264 次。</p>`;
      } catch (err) { /* 关闭 */ }
      running = false;
    }
    ctl.addEventListener('click', (e) => { const b = e.target.closest('[data-cp]'); if (!b) return; if (b.dataset.cp === 'play') run(); else st.pause = true; });
    ctl.addEventListener('change', (e) => { if (e.target.dataset.ov === 'speed') st.speed = +e.target.value; });
    showCell(0, 0); calcB.innerHTML = '<p class="sub">点"播放"。先慢走几格，看清 9 个数怎么乘、怎么加；再快速扫完整张图。</p>';
  }

  window.W13.calcPlay = calcPlay;
})();
