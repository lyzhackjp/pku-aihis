/* 第八周页面组件（三）：D05、D07。依赖 deck-core.js（window.Deck）、week08-core.js（window.W8）与 week08-labs.js（window.W8L）。 */
(() => {
  'use strict';
  const { esc, store, pageById, pageLink, flowShell, rerender, register } = window.Deck;
  const W = window.W8;
  const { Lab, seg, f2 } = window.W8L;

  /* ================= 文本工具：取文本、切分、KWIC ================= */
  const HAN = /[㐀-鿿豈-﫿\u{20000}-\u{2ffff}]/u;
  const STOP1 = new Set([...'之乎者也而以其於于為为所即則则亦與与及等曰云矣焉哉耳此彼是不有無无']);
  /* 《華陽集》按篇切开：带〔篇题〕的行，或 60 字以内且下一行长出一倍以上的行，为篇题；其下为正文。四库本无句读，篇题只能这样粗分。 */
  function huayangPieces(juans = null) {
    const h = W.Mat.text('huayangji'); if (!h) return [];
    const out = [];
    for (const [j, v] of Object.entries(h.juan)) {
      if (juans && !juans.includes(Number(j))) continue;
      const L = v.lines.filter((x) => x && !/^欽定四庫全書/.test(x) && !/^華陽集[巻卷]/.test(x));
      let cur = null;
      for (let i = 0; i < L.length; i++) {
        const l = L[i], t = l.replace(/^〔篇题〕/, ''), nx = L[i + 1] || '';
        if (l.startsWith('〔篇题〕') || (t.length <= 60 && nx.length > 2 * t.length)) { cur = { id: `${j}-${out.length + 1}`, juan: Number(j), title: t, text: '' }; out.push(cur); }
        else if (cur) cur.text += t;
        else { cur = { id: `${j}-${out.length + 1}`, juan: Number(j), title: '（卷首）', text: t }; out.push(cur); }
      }
    }
    return out.filter((p) => p.text.length >= 20);
  }
  const GENRE = (j) => (j <= 44 ? '制詞（卷三十五至四十四）' : j <= 48 ? '卷四十五至四十八（另列）' : '碑志祭文等（卷四十九至六十）');
  function textOf(id, juan) {
    if (id === 'huayangji') { const ps = huayangPieces(juan === 'all' ? null : [Number(juan)]); return { title: `《華陽集》${juan === 'all' ? '卷三十五至六十' : '卷' + juan}（四庫全書本）`, text: ps.map((p) => p.title + '\n' + p.text).join('\n'), ref: '维基文库四庫全書本' }; }
    const t = W.Mat.text(id); if (t) return { title: t.title, text: t.text, ref: t.ref };
    const m = W.Mat.get(id); if (m?.kind === 'text') return { title: m.title, text: (m.rows || m.docs || []).map((r) => r.text).join('\n'), ref: m.card?.version || '' };
    return null;
  }
  function kwic(text, q, win) {
    const out = []; if (!q) return out;
    for (let i = text.indexOf(q); i >= 0; i = text.indexOf(q, i + 1)) out.push({ i, l: text.slice(Math.max(0, i - win), i).replace(/\n/g, '｜'), r: text.slice(i + q.length, i + q.length + win).replace(/\n/g, '｜'), p: text[i - 1] || '', n: text[i + q.length] || '' });
    return out;
  }
  const SENSES = [['zx', '宰相（官位）'], ['xg', '相公（称谓）'], ['hx', '互相、相继（副词）'], ['qt', '其他（人名、相貌等）'], ['', '未判']];
  function suggestSense(h, q) { // 只看前后一字的粗规则，页面明示为“建议”
    if (q !== '相') return '';
    if (h.n === '公') return 'xg';
    if ((h.p && '丞宰拜罷首次真入'.includes(h.p)) || (h.n && '位府業國臣'.includes(h.n))) return 'zx';
    if (h.p === '互' || (h.n && '繼继顧视視與率望'.includes(h.n))) return 'hx';
    return '';
  }
  function ngrams(text, n, stop) {
    const c = new Map();
    for (const seg of text.split(/[^㐀-鿿豈-﫿\u{20000}-\u{2ffff}]+/u)) {
      const s = [...seg]; for (let i = 0; i + n <= s.length; i++) { const g = s.slice(i, i + n).join(''); if (stop && [...g].some((x) => STOP1.has(x))) continue; c.set(g, (c.get(g) || 0) + 1); }
    }
    return [...c.entries()].sort((a, b) => b[1] - a[1]);
  }

  /* ================= D05 词频与上下文 ================= */
  /* ================= LDA：浏览器内的折叠吉布斯采样（小语料） ================= */
  function ldaPrepare(docs, { minDf = 3, maxDf = 0.5, mode = 'char' } = {}) {
    const toks = docs.map((d) => { if (mode === 'en') return (d.text.toLowerCase().match(/[a-z][a-z']+/g) || []).map((w) => w.replace(/'s$/, '')).filter((w) => w.length > 2 && !EN_STOP.has(w)); const c = [...d.text], keep = x => HAN.test(x) && !STOP1.has(x);
      return mode === 'bigram' ? c.flatMap((x, i) => keep(x) && keep(c[i+1]) ? [x + c[i+1]] : []) : c.filter(keep); });
    const df = new Map(); toks.forEach((t) => new Set(t).forEach((w) => df.set(w, (df.get(w) || 0) + 1)));
    const vocab = [...df.entries()].filter(([, n]) => n >= minDf && n <= maxDf * docs.length).map(([w]) => w).sort();
    const id = new Map(vocab.map((w, i) => [w, i]));
    return { vocab, docs: toks.map((t) => t.map((w) => id.get(w)).filter((x) => x != null)) };
  }
  const EN_STOP = new Set('the and that with for was had his him her she they them their there this then than but not all any have has from which what when where who whom will would should could did does done were been being are one two our out into upon very much more most some such only own same other also about after again against before between both each few further here how its just over under until while why you your yours mine my me we us of to in it is as at be by he on or so an no do up if am did said says say came come went go going got get made make see saw seen took take told tell know knew thence home day night morning afternoon dined dinner supper bed lord mr mrs sir'.split(' '));
  /* 折叠吉布斯采样（Griffiths & Steyvers 2004 的通行写法）；分段运行，每段后回调进度，不阻塞页面。 */
  function ldaGibbs(P, { K = 6, alpha = 0.1, beta = 0.01, iter = 200, seed = 1 }, onProgress, signal) {
    return new Promise((resolve) => {
      const r = W.rng(seed), V = P.vocab.length, D = P.docs.length;
      const z = P.docs.map((d) => Int16Array.from(d, () => Math.floor(r() * K)));
      const ndk = P.docs.map(() => new Int32Array(K)), nkw = Array.from({ length: K }, () => new Int32Array(V)), nk = new Int32Array(K);
      P.docs.forEach((d, i) => d.forEach((w, j) => { const k = z[i][j]; ndk[i][k]++; nkw[k][w]++; nk[k]++; }));
      const p = new Float64Array(K); let it = 0; const t0 = performance.now();
      const step = () => {
        if (signal?.aborted) return resolve(null);
        const end = Math.min(iter, it + 3);
        for (; it < end; it++) for (let i = 0; i < D; i++) { const d = P.docs[i], zi = z[i], nd = ndk[i]; for (let j = 0; j < d.length; j++) {
          const w = d[j]; let k = zi[j]; nd[k]--; nkw[k][w]--; nk[k]--;
          let s = 0; for (let t = 0; t < K; t++) { s += (nd[t] + alpha) * (nkw[t][w] + beta) / (nk[t] + V * beta); p[t] = s; }
          const u = r() * s; k = 0; while (p[k] < u) k++; zi[j] = k; nd[k]++; nkw[k][w]++; nk[k]++; } }
        onProgress?.(it / iter);
        if (it < iter) setTimeout(step, 0);
        else {
          const phi = nkw.map((row, k) => Array.from(row, (c) => (c + beta) / (nk[k] + V * beta)));
          const theta = ndk.map((row, i) => Array.from(row, (c) => (c + alpha) / (P.docs[i].length + K * alpha)));
          resolve({ phi, theta, secs: (performance.now() - t0) / 1000 });
        }
      };
      step();
    });
  }
  const topWords = (phi, vocab, n = 12) => phi.map((row) => row.map((v, i) => [vocab[i], v]).sort((a, b) => b[1] - a[1]).slice(0, n));
  const wset = (t, n = 15) => new Set(t.slice(0, n).map((x) => (Array.isArray(x) ? x[0] : x)));
  const jac = (A, B) => { const i = [...A].filter((x) => B.has(x)).length; return i / (A.size + B.size - i || 1); };
  /* 把甲次运行的每个主题对到乙次运行中前 15 词重合最多的主题。 */
  function alignRuns(A, B) { return A.map((t) => { const a = wset(t); let best = -1, bj = 0; B.forEach((u, j) => { const v = jac(a, wset(u)); if (v > bj) { bj = v; best = j; } }); return { best, j: bj }; }); }
  function lineChart(series, { w = 360, h = 120, label = '' } = {}) {
    const xs = series.map(([x]) => Number(x)), ys = series.map(([, y]) => y); if (!xs.length) return '';
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y1 = Math.max(...ys, 1e-9);
    const X = (x) => 30 + ((x - x0) / (x1 - x0 || 1)) * (w - 40), Y = (y) => h - 18 - (y / y1) * (h - 30);
    return `<svg class="linechart" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}"><polyline fill="none" stroke="#164ec7" stroke-width="1.6" points="${series.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' ')}"/>
      <line x1="30" y1="${h - 18}" x2="${w - 10}" y2="${h - 18}" stroke="#9fb3c2"/><text x="30" y="${h - 4}" font-size="10">${x0}</text><text x="${w - 10}" y="${h - 4}" font-size="10" text-anchor="end">${x1}</text><text x="32" y="12" font-size="10">${f2(y1, 3)}</text></svg>`;
  }

  /* ================= D07 主题与分类 ================= */
  /* 原研究者的命名（只录原文给出的；词表只录已见原文的）。 */
  const STUDIES = {
    ballard: { who: 'Blevins 2010（MALLET，30 个主题、每个 20 词；博客原文）', match: 'words', labels: [
      ['MIDWIFERY', 'birth deld safe morn receivd calld left cleverly pm labour fine reward arivd infant expected recd shee born patient'],
      ['CHURCH', 'meeting attended afternoon reverend worship foren mr famely performd vers attend public supper st service lecture discoarst administred supt'],
      ['DEATH', 'day yesterday informd morn years death ye hear expired expird weak dead las past heard days drowned departed evinn'],
      ['GARDENING', 'gardin sett worked clear beens corn warm planted matters cucumbers gatherd potatoes plants ou sowd door squash wed seeds'],
      ['SHOPPING', 'lb made brot bot tea butter sugar carried oz chees pork candles wheat store pr beef spirit churnd flower'],
      ['ILLNESS', 'unwell mr sick gave dr rainy easier care head neighbor feet relief made throat poorly takeing medisin ts stomach'],
      ['HOUSEWORK 1', 'house work clear knit wk home wool removd washing kinds pickt helping banking chips taxes picking cleaning pikt pails'],
      ['HOUSEWORK 2', 'home clear washt baked cloaths helped washing wash girls pies cleand things room bak kitchen ironed apple seller scolt'],
      ['EMOTION', 'feel husband unwel warm feeble felt god great fatagud fatagued thro life time year dear rose famely bu good'],
      ['COLD WEATHER', 'cold windy chilly snowy air'],
    ], note: '词表据 Blevins 博客原文（教师提供的网页存档，2026-11-03）；原文 PDF 中“fine”“flower”因连字显示为“Tne”“;ower”，已复原。COLD WEATHER 原文只举了 5 个词。他自报 30 个主题，文中给出其中 10 个。' },
    qingshilu: { who: 'Miller 2013（Poetics 41.6；MALLET，K＝50，按字，条目须超过 20 字；《清实录》1723—1911）', match: 'words', labels: [
      ['Crime', '拟 罪 案 刑 部 审 例 照 斩 死 议 绞 伤 定 命 勾 监 律 殴 杀 改 理 毙 秋 氏'],
      ['Unrest', '获 拏 匪 严 犯 地 捕 缉 盗 饬 案 徒 县 劫 首 官 惩 抢 逃 民 经 滋 督 贼 弁'],
      ['Sedition', '获 拏 讯 供 案 教 解 严 审 究 经 逆 李 现 省 县 王 张 刘 家 密 首 确 往 访'],
      ['Border Rebellion', '兵 番 贼 路 川 土 军 阿 藏 尔 地 攻 桂 金 往 剿 官 机 力 司 营 带 现 众 驻'],
      ['Rebellion', '贼 兵 匪 剿 逆 城 攻 军 力 复 窜 勇 官 经 带 击 路 获 胜 克 督 保 首 数 杀'],
      ['Major Rebellion', '兵 剿 军 贼 匪 防 窜 带 力 饬 现 路 北 州 逆 勇 南 省 东 城 派 严 胜 讯 督'],
    ], note: '六个主题与各 25 个高频字据原文附录（Appendix. Top frequency words by topic）。原文附录只给拼音与英文释义，这里的汉字是课件据拼音与释义推定的简体字（如 na“capture”作“拏”，zhe“behead”作“斩”存疑），未必与 Miller 所用字形一致。Miller 的语料是《清实录》1723—1911 年全书，本页是台湾相关条目的选辑（1644—1895），比的是分类方式，不是同一批文献。他另有 Personnel、Infrastructure、两个 Han Names 等主题，未列词表。可对照的一点：Miller 的 Sedition 主题在 1787 年有尖峰，对应台湾林爽文起事后对会党的搜捕（原文第 3.3 节）；本页选辑在 1786—1788 年也有条目激增，可在“此主题各年的平均比例”里看。' },
    meishi: { who: '山田太造、野村朋弘、井上聡 2014（『じんもんこん2014論文集』；『上井覚兼日記』，只用人名做 LDA）', match: 'labels', labels: [
      ['V1', '家老・肥後'], ['V2', '大隅・肝付'], ['V3', '龍造寺・肥前筑前'], ['V4', '一門衆・宮崎衆'], ['V5、V8—V10', '老中・島津一門'],
    ], note: '『上井覚兼日記』没有公开的全文，本页改用 JBDB『梅颸日記』的事件注记，只复现他们的做法（每条一篇、只用其中的人名作词），不能与他们的命名逐一对照：他们的主题对应的是“哪一群人常一起出现”。' },
  };
  const D07_CORPORA = [['huayangji', '《華陽集》各篇（中文，公开，浏览器内运行）'], ['pepys', 'Samuel Pepys 日记 1660 年（英文，公开，浏览器内运行）'], ['ballard', 'Martha Ballard 日记（英文，本机）'], ['qingshilu', '《清实录》台湾资料选辑（中文，本机）'], ['meishi', 'JBDB『梅颸日記』事件注记（日文，本机）']];
  window.W8L3 = { D07_CORPORA, STUDIES, topWords, lineChart, GENRE, SENSES, HAN, textOf, huayangPieces, ldaPrepare, ldaGibbs, kwic, ngrams, alignRuns, suggestSense };
})();
