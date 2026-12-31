/* 第十一周演示的计算模块｜候选，未经教师确认｜Claude（lesson-agent，lesson-demo），2026-11-25｜第一批
 * 纯函数，不碰 DOM：浏览器里挂在 window.W11Lib，Node 测试用 require 取用（tests/*.test.mjs）。
 * 接口说明与固定例子见 docs/week11/algorithms.md。讲解页与贯穿页共用同一份算法。
 * 一至三、五、六、八节与十节的 orderRuns／pickRun／planPreclass 由第十周 apps/week10/prototype/w10-lib.js 以函数为单位原样移入
 * （第十周测试移入 tests/w10-moved.test.mjs）；十一节起为第十一周新模块。
 */
(function (root) {
  'use strict';
  /* =====================================================================
   * 一、切分与归一
   * ===================================================================== */

  const CJK_RE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}々〆〻ゝゞヽヾー]/u;
  const hasCJK = (s) => CJK_RE.test(s);

  // 旧字形对照（本课所列，只用于比较，原文照录不改）。教师可在页面上增删。
  const KYUJITAI = {
    '德': '徳', '敎': '教', '國': '国', '體': '体', '實': '実', '學': '学', '廣': '広', '濟': '済', '爲': '為',
    '舊': '旧', '傳': '伝', '變': '変', '儉': '倹', '獨': '独', '顯': '顕', '彰': '彰', '壤': '壌', '發': '発',
    '圖': '図', '與': '与', '來': '来', '氣': '気', '歸': '帰', '團': '団', '條': '条', '區': '区', '號': '号',
    '僞': '偽', '繼': '継', '惡': '悪', '眞': '真', '從': '従', '譯': '訳', '俱': '倶', '卽': '即', '郷': '郷',
  };
  const ODORIJI = new Set(['々', '〻', 'ゝ', 'ゞ', 'ヽ', 'ヾ', '〃']);

  // 选项：unit 'char'|'word'；normalize 数组，取下列若干：
  //   case 大小写；width 全半角（NFKC）；kyujitai 旧字形；odoriji 踊字展开；dakuten 去浊点；de_orth 德文 ß→ss；punct 不计标点
  const DEFAULT_ALIGN = { unit: 'word', normalize: [], algorithm: 'difflib' };

  // Python 的 re.findall(r"\w+|[^\w\s]") 在 Unicode 下的等价写法（\w = 字母、数字、下划线）
  const PY_WORD = /[\p{L}\p{N}\p{Mn}\p{Mc}_]+|[^\p{L}\p{N}\p{Mn}\p{Mc}_\s]/gu;

  let _seg = null;
  function segmenter() {
    if (_seg === null) {
      try { _seg = new Intl.Segmenter('ja', { granularity: 'word' }); } catch (e) { _seg = false; }
    }
    return _seg;
  }

  // 切分：返回 [{raw, start, end}]，start/end 为原文中的下标（UTF-16）
  function tokenize(text, unit) {
    const s = String(text ?? '');
    const out = [];
    if (unit === 'char') {
      for (const m of s.matchAll(/\S/gu)) out.push({ raw: m[0], start: m.index, end: m.index + m[0].length });
      return out;
    }
    // word：西文用 Python 兼容的正则（复现 ems_align.py）；含中日文时用 Intl.Segmenter 切中日文部分
    if (!hasCJK(s)) {
      for (const m of s.matchAll(PY_WORD)) out.push({ raw: m[0], start: m.index, end: m.index + m[0].length });
      return out;
    }
    const sg = segmenter();
    if (!sg) return tokenize(s, 'char');
    for (const part of sg.segment(s)) {
      if (/^\s+$/u.test(part.segment)) continue;
      if (part.isWordLike || hasCJK(part.segment)) out.push({ raw: part.segment, start: part.index, end: part.index + part.segment.length });
      else for (const m of part.segment.matchAll(/\S/gu)) out.push({ raw: m[0], start: part.index + m.index, end: part.index + m.index + m[0].length });
    }
    return out;
  }

  const isPunct = (t) => /^[\p{P}\p{S}]+$/u.test(t);

  // 归一：返回每个单位的比较值 norm；raw 不变。踊字在字单位下展开为前一字。
  function normalizeUnits(tokens, normalize, unit) {
    const N = new Set(normalize || []);
    const out = [];
    for (const t of tokens) {
      let v = t.raw;
      if (N.has('width')) v = v.normalize('NFKC');
      if (N.has('case')) v = v.toLowerCase();
      if (N.has('de_orth')) v = v.replace(/ß/g, 'ss').replace(/ẞ/g, 'SS');
      if (N.has('dakuten')) v = v.normalize('NFD').replace(/[゙゚゛゜]/g, '').normalize('NFC');
      if (N.has('kyujitai')) v = [...v].map((c) => KYUJITAI[c] || c).join('');
      if (N.has('odoriji')) {
        if (unit === 'char' && ODORIJI.has(v) && out.length) v = out[out.length - 1].norm;
        else v = [...v].map((c, i, arr) => (ODORIJI.has(c) && i > 0 ? arr[i - 1] : c)).join('');
      }
      if (N.has('punct') && isPunct(v)) continue;
      out.push({ ...t, norm: v });
    }
    return out;
  }

  function units(text, opts) {
    const o = { ...DEFAULT_ALIGN, ...(opts || {}) };
    return normalizeUnits(tokenize(text, o.unit), o.normalize, o.unit);
  }

  /* =====================================================================
   * 二、seq-align
   * ===================================================================== */

  // Python difflib.SequenceMatcher 的移植（isjunk=None, autojunk=False）。
  // 只移植本课用到的部分：find_longest_match、get_matching_blocks、get_opcodes。
  class SequenceMatcher {
    constructor(a, b) {
      this.a = a; this.b = b;
      this.b2j = new Map();
      b.forEach((elt, j) => { if (!this.b2j.has(elt)) this.b2j.set(elt, []); this.b2j.get(elt).push(j); });
      this._blocks = null; this._ops = null;
    }
    findLongestMatch(alo, ahi, blo, bhi) {
      const { a, b, b2j } = this;
      let besti = alo, bestj = blo, bestsize = 0;
      let j2len = new Map();
      for (let i = alo; i < ahi; i++) {
        const newj2len = new Map();
        for (const j of b2j.get(a[i]) || []) {
          if (j < blo) continue;
          if (j >= bhi) break;
          const k = (j2len.get(j - 1) || 0) + 1;
          newj2len.set(j, k);
          if (k > bestsize) { besti = i - k + 1; bestj = j - k + 1; bestsize = k; }
        }
        j2len = newj2len;
      }
      // 无 junk 时 difflib 的两段延伸照样执行（结果不变，保留以便与原实现逐行对照）
      while (besti > alo && bestj > blo && a[besti - 1] === b[bestj - 1]) { besti--; bestj--; bestsize++; }
      while (besti + bestsize < ahi && bestj + bestsize < bhi && a[besti + bestsize] === b[bestj + bestsize]) bestsize++;
      return [besti, bestj, bestsize];
    }
    getMatchingBlocks() {
      if (this._blocks) return this._blocks;
      const la = this.a.length, lb = this.b.length;
      const queue = [[0, la, 0, lb]], blocks = [];
      while (queue.length) {
        const [alo, ahi, blo, bhi] = queue.pop();
        const [i, j, k] = this.findLongestMatch(alo, ahi, blo, bhi);
        if (k) {
          blocks.push([i, j, k]);
          if (alo < i && blo < j) queue.push([alo, i, blo, j]);
          if (i + k < ahi && j + k < bhi) queue.push([i + k, ahi, j + k, bhi]);
        }
      }
      blocks.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]);
      const nonAdj = [];
      let i1 = 0, j1 = 0, k1 = 0;
      for (const [i2, j2, k2] of blocks) {
        if (i1 + k1 === i2 && j1 + k1 === j2) k1 += k2;
        else { if (k1) nonAdj.push([i1, j1, k1]); i1 = i2; j1 = j2; k1 = k2; }
      }
      if (k1) nonAdj.push([i1, j1, k1]);
      nonAdj.push([la, lb, 0]);
      return (this._blocks = nonAdj);
    }
    getOpcodes() {
      if (this._ops) return this._ops;
      let i = 0, j = 0;
      const ops = [];
      for (const [ai, bj, size] of this.getMatchingBlocks()) {
        let tag = '';
        if (i < ai && j < bj) tag = 'replace';
        else if (i < ai) tag = 'delete';
        else if (j < bj) tag = 'insert';
        if (tag) ops.push([tag, i, ai, j, bj]);
        i = ai + size; j = bj + size;
        if (size) ops.push(['equal', ai, i, bj, j]);
      }
      return (this._ops = ops);
    }
  }

  // LCS 表：L[i][j] = a 前 i 个与 b 前 j 个的最长公共子序列长度（扩充部分甲三的递推式）
  function lcsTable(a, b) {
    const n = a.length, m = b.length;
    const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++)
      L[i][j] = a[i - 1] === b[j - 1] ? L[i - 1][j - 1] + 1 : Math.max(L[i - 1][j], L[i][j - 1]);
    return L;
  }
  // 从右下角回溯；相等走对角线；不等时取较大的一边，平局先退 a（上），这是本课的约定，写在页上
  function lcsBacktrack(a, b, L) {
    L = L || lcsTable(a, b);
    let i = a.length, j = b.length;
    const path = [], pairs = [];
    while (i > 0 && j > 0) {
      path.push([i, j]);
      if (a[i - 1] === b[j - 1]) { pairs.push([i - 1, j - 1]); i--; j--; }
      else if (L[i - 1][j] >= L[i][j - 1]) i--;
      else j--;
    }
    pairs.reverse();
    return { length: L[a.length][b.length], pairs, path };
  }
  function lcsOpcodes(a, b) {
    const { pairs } = lcsBacktrack(a, b);
    const ops = [];
    let i = 0, j = 0, k = 0;
    while (k <= pairs.length) {
      const [pi, pj] = k < pairs.length ? pairs[k] : [a.length, b.length];
      if (i < pi || j < pj) ops.push([i < pi && j < pj ? 'replace' : i < pi ? 'delete' : 'insert', i, pi, j, pj]);
      if (k === pairs.length) break;
      let len = 0;
      while (k + len < pairs.length && pairs[k + len][0] === pi + len && pairs[k + len][1] === pj + len) len++;
      ops.push(['equal', pi, pi + len, pj, pj + len]);
      i = pi + len; j = pj + len; k += len;
    }
    return ops;
  }

  const OP_ZH = { replace: '改', delete: '删', insert: '增' };

  // 两本对齐。返回对齐表与统计；variants 的文字用原文（raw）拼接，西文以空格、中日文直接相连（与 ems_align.py 一致）
  function align(textA, textB, opts) {
    const o = { ...DEFAULT_ALIGN, ...(opts || {}) };
    const ua = units(textA, o), ub = units(textB, o);
    const a = ua.map((t) => t.norm), b = ub.map((t) => t.norm);
    const ops = o.algorithm === 'lcs' ? lcsOpcodes(a, b) : new SequenceMatcher(a, b).getOpcodes();
    const sep = o.unit === 'char' ? '' : ' ';
    const join = (arr, lo, hi) => arr.slice(lo, hi).map((t) => t.raw).join(sep);
    const span = (arr, lo, hi) => (hi > lo ? [arr[lo].start, arr[hi - 1].end] : null);
    let equal = 0, n = 0;
    const variants = [];
    for (const [op, i1, i2, j1, j2] of ops) {
      if (op === 'equal') { equal += i2 - i1; continue; }
      n++;
      variants.push({ variant_id: 'V' + String(n).padStart(2, '0'), op: OP_ZH[op], a_text: join(ua, i1, i2), b_text: join(ub, j1, j2),
        a_units: [i1, i2], b_units: [j1, j2], a_span: span(ua, i1, i2), b_span: span(ub, j1, j2) });
    }
    return { settings: { unit: o.unit, normalize: [...(o.normalize || [])], algorithm: o.algorithm },
      stats: { a: a.length, b: b.length, equal, variants: variants.length }, variants, opcodes: ops, unitsA: ua, unitsB: ub };
  }

  // 对齐表导出为 TEI 平行分段（甲四）。witnesses: [{id, label}]，lemma: null 或 'A'/'B'
  function toTEI(result, textA, witnesses, { lemma = null, categories = null, labels = {} } = {}) {
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const [WA, WB] = witnesses;
    const sep = result.settings.unit === 'char' ? '' : ' ';
    const parts = [];
    let vi = 0;
    for (const [op, i1, i2, j1, j2] of result.opcodes) {
      if (op === 'equal') { parts.push(esc(result.unitsA.slice(i1, i2).map((t) => t.raw).join(sep))); continue; }
      const v = result.variants[vi++];
      const rd = (w, t) => (t ? `<rdg wit="#${w.id}">${esc(t)}</rdg>` : `<rdg wit="#${w.id}"/>`);
      const ana = labels[v.variant_id] ? ` ana="#${labels[v.variant_id]}"` : '';
      const la = lemma === WA.id ? (v.a_text ? `<lem wit="#${WA.id}">${esc(v.a_text)}</lem>` : `<lem wit="#${WA.id}"/>`) : rd(WA, v.a_text);
      const lb = lemma === WB.id ? (v.b_text ? `<lem wit="#${WB.id}">${esc(v.b_text)}</lem>` : `<lem wit="#${WB.id}"/>`) : rd(WB, v.b_text);
      parts.push(`<app n="${v.variant_id}"${ana}>${lemma === WB.id ? lb + la : la + lb}</app>`);
    }
    const wits = witnesses.map((w) => `  <witness xml:id="${w.id}">${esc(w.label)}</witness>`).join('\n');
    const cats = categories ? `<interpGrp type="transcriptional">\n${categories.map((c) => `  <interp xml:id="${esc(c.id)}">${esc(c.label)}</interp>`).join('\n')}\n</interpGrp>\n` : '';
    return `<listWit>\n${wits}\n</listWit>\n${cats}<p>${parts.join(sep)}</p>`;
  }

  /* =====================================================================
   * 三、quote-check：引文在不在原文里
   * ===================================================================== */

  const PAGE_MARK = /〔原刊第(\d+)页〕/g;

  // 按页码标记切开原文：[{page, text}]；标记之前的部分 page=null
  function splitPages(text, marker) {
    const re = new RegExp((marker || PAGE_MARK).source, 'g');
    const out = [];
    let last = 0, page = null, m;
    while ((m = re.exec(text))) { out.push({ page, text: text.slice(last, m.index) }); page = m[1]; last = re.lastIndex; }
    out.push({ page, text: text.slice(last) });
    return out.filter((p) => p.text.length);
  }

  // 引文核对用的单位：先 NFKC、去控制字符与空白、（默认）去标点；中日文一字一单位，西文一词一单位，西文小写
  // D09 的逐字核引。词内也检查中日文字边界，避免把“1898年京师”读成一个词。
  const mixedQuotePattern = new RegExp(CJK_RE.source + '|(?:(?!' + CJK_RE.source +
    ')[\\p{L}\\p{N}\\p{M}])+|[^\\s]', 'gu');
  function quoteUnits(text, { punct = true, splitCJK = false } = {}) {
    const s = String(text ?? '').normalize('NFKC').replace(/[\p{Cc}\p{Cf}]/gu, '');
    const pattern = splitCJK ? mixedQuotePattern : /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}々〆ー]|[\p{L}\p{N}\p{M}]+|[^\s]/gu;
    const out = [];
    for (const m of s.matchAll(pattern)) {
      if (punct && isPunct(m[0])) continue;
      out.push({ raw: m[0], norm: m[0].toLowerCase(), start: m.index, end: m.index + m[0].length });
    }
    return out;
  }

  // quote：学生贴的引文；source：原文全文（可含〔原刊第×页〕）。
  // opts.minSeg：计入的连续片段最短单位数（默认中日文 3、西文 2）；opts.threshold：门槛（默认 0.8，中日文与西文夹杂 0.65）
  function quoteCheck(quote, source, opts = {}) {
    const q = quoteUnits(quote, opts);
    const src = [];
    for (const p of splitPages(String(source ?? ''), opts.marker)) for (const u of quoteUnits(p.text, opts)) src.push({ ...u, page: p.page });
    const cjkQ = q.filter((u) => hasCJK(u.raw)).length, mixed = cjkQ > 0 && cjkQ < q.length;
    const minSeg = opts.minSeg ?? (cjkQ >= q.length / 2 ? 3 : 2);
    const threshold = opts.threshold ?? (mixed ? 0.65 : 0.8);
    const n = q.length;
    if (!n) return { n: 0, m: 0, coverage: null, status: 'empty', segments: [], missed: [], threshold, minSeg, pages: [] };
    const sm = new SequenceMatcher(q.map((u) => u.norm), src.map((u) => u.norm));
    const segs = [], stack = [[0, n]];
    while (stack.length) {
      const [lo, hi] = stack.pop();
      if (hi - lo < minSeg) continue;
      const [i, j, k] = sm.findLongestMatch(lo, hi, 0, src.length);
      if (k < minSeg) continue;
      segs.push({ q: [i, i + k], src: [j, j + k], text: q.slice(i, i + k).map((u) => u.raw).join(''), pages: [...new Set(src.slice(j, j + k).map((u) => u.page).filter(Boolean))] });
      stack.push([lo, i], [i + k, hi]);
    }
    segs.sort((x, y) => x.q[0] - y.q[0]);
    const covered = new Array(n).fill(false);
    for (const s of segs) for (let t = s.q[0]; t < s.q[1]; t++) covered[t] = true;
    const m = covered.filter(Boolean).length, coverage = m / n;
    const missed = [];
    for (let t = 0; t < n; t++) if (!covered[t]) {
      const last = missed[missed.length - 1];
      if (last && last.q[1] === t) { last.q[1] = t + 1; last.text += q[t].raw; } else missed.push({ q: [t, t + 1], text: q[t].raw });
    }
    // 拼接：片段在原文中不相连（或顺序颠倒）
    let contiguous = segs.length === 1;
    const status = coverage === 1 ? (contiguous ? 'exact' : 'spliced') : coverage >= threshold ? 'near' : 'not_found';
    const pages = [...new Set(segs.flatMap((s) => s.pages))];
    return { n, m, coverage, status, segments: segs, missed, threshold, minSeg, pages, quoteUnits: q.map((u) => u.raw) };
  }
  const QUOTE_STATUS_ZH = { exact: '核实（连续）', spliced: '核实（拼接）', near: '近似（过门槛，有未核上的字）', not_found: '未核实', empty: '无引文' };

  /* =====================================================================
   * 五、set-overlap
   * ===================================================================== */

  function jaccard(a, b) {
    const A = a instanceof Set ? a : new Set(a), B = b instanceof Set ? b : new Set(b);
    const union = new Set([...A, ...B]);
    if (!union.size) return null;
    let inter = 0; for (const x of A) if (B.has(x)) inter++;
    return inter / union.size;
  }
  function pairwiseJaccard(lists) {
    const sets = lists.map((l) => new Set(l));
    const matrix = sets.map((a) => sets.map((b) => jaccard(a, b)));
    const pairs = [];
    for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) pairs.push(matrix[i][j]);
    const valid = pairs.filter((x) => x != null);
    return { matrix, mean: valid.length ? valid.reduce((s, x) => s + x, 0) / valid.length : null, pairs };
  }
  // roster: [{name, aliases:[]}]；返回回答中出现的标准名（按首次出现顺序）
  function findNames(text, roster) {
    const s = String(text ?? '');
    const hits = [];
    for (const r of roster) {
      const pos = [r.name, ...(r.aliases || [])].map((n) => s.indexOf(n)).filter((i) => i >= 0);
      if (pos.length) hits.push({ name: r.name, at: Math.min(...pos) });
    }
    return hits.sort((x, y) => x.at - y.at).map((h) => h.name);
  }
  // 调和语（规则写在页上，可改）
  const HEDGES = ['综合来看', '综合而言', '总体而言', '总体来看', '总的来说', '总之', '综上', '兼而有之', '折中', '既是', '一方面', '辩证'];
  function findHedges(text, list = HEDGES) {
    const s = String(text ?? '');
    return list.filter((h) => s.includes(h)).map((h) => ({ phrase: h, at: s.indexOf(h) }));
  }

  /* =====================================================================
   * 六、label-agree：一致率、κ、混淆矩阵
   * ===================================================================== */

  // pairs: [{item_id, label_a, label_b}]；任一方为空的项不计入
  function agreement(pairs, labelSet) {
    const P = pairs.filter((p) => p.label_a != null && p.label_a !== '' && p.label_b != null && p.label_b !== '');
    const N = P.length;
    const labels = labelSet || [...new Set(P.flatMap((p) => [p.label_a, p.label_b]))];
    const idx = new Map(labels.map((l, i) => [l, i]));
    const matrix = labels.map(() => labels.map(() => 0));
    let same = 0;
    for (const p of P) { if (p.label_a === p.label_b) same++; if (idx.has(p.label_a) && idx.has(p.label_b)) matrix[idx.get(p.label_a)][idx.get(p.label_b)]++; }
    if (!N) return { N, po: null, pe: null, kappa: null, labels, matrix, disagreements: [] };
    const po = same / N;
    let pe = 0;
    for (const l of labels) { const pa = P.filter((p) => p.label_a === l).length / N, pb = P.filter((p) => p.label_b === l).length / N; pe += pa * pb; }
    const kappa = pe === 1 ? null : (po - pe) / (1 - pe);
    return { N, po, pe, kappa, labels, matrix, disagreements: P.filter((p) => p.label_a !== p.label_b).map((p) => p.item_id) };
  }

  /* =====================================================================
   * 八、发出前校验与提示组装
   * ===================================================================== */

  // card.materials: [{entry_id, label}]；entries: 已载入的史料条目（公开包＋本机包）。
  // sendable 不是 true 的一律拦截；条目在、但没有正文（公开版缺本机包）报 missing。
  function gate10(card, entries) {
    const byId = new Map((entries || []).map((e) => [e.id, e]));
    const blocked = [], missing = [], ok = [];
    for (const m of card.materials || []) {
      const e = byId.get(m.entry_id);
      if (!e) { missing.push({ entry_id: m.entry_id, why: '未载入（需导入本机材料包）' }); continue; }
      if (e.sendable !== true) { blocked.push({ entry_id: m.entry_id, why: e.sendable_basis || 'sendable 不是 true' }); continue; }
      if (!e.text) { missing.push({ entry_id: m.entry_id, why: '只有元数据，没有正文' }); continue; }
      ok.push(m.entry_id);
    }
    return { ok: !blocked.length && !missing.length, blocked, missing, sendable_ids: ok };
  }
  // 模板中的 {{material:ID}} 换成条目正文；校验不过时抛错，绝不发出半份提示
  function fillTemplate(card, entries) {
    const g = gate(card, entries);
    if (!g.ok) { const err = new Error('发出前校验未通过：' + [...g.blocked, ...g.missing].map((x) => `${x.entry_id}（${x.why}）`).join('；')); err.gate = g; throw err; }
    const byId = new Map(entries.map((e) => [e.id, e]));
    const content = String(card.user_template).replace(/\{\{material:([^}]+)\}\}/g, (_, id) => {
      if (!g.sendable_ids.includes(id)) throw new Error('模板引用了未列入 materials 的条目：' + id);
      return byId.get(id).text;
    });
    return { messages: [{ role: 'user', content }], gate: g };
  }
  // 递归去掉 Key 一类的键；字符串里出现已知 Key 值的整段替换
  const SECRET_KEYS = ['apiKey', 'api_key', 'key', 'authorization', 'Authorization'];
  function stripSecrets(obj, secrets = []) {
    if (Array.isArray(obj)) return obj.map((x) => stripSecrets(x, secrets));
    if (obj && typeof obj === 'object') {
      const o = {};
      for (const [k, v] of Object.entries(obj)) if (!SECRET_KEYS.includes(k)) o[k] = stripSecrets(v, secrets);
      return o;
    }
    if (typeof obj === 'string') return secrets.filter(Boolean).reduce((s, k) => s.split(k).join('[已去除]'), obj);
    return obj;
  }

  /* 第十周 十、运行记录（只移入三个函数） */
  function orderRuns(rs) { const w = { replay: 0, 'web-paste': 1, live: 2 }; return rs.slice().sort((a, b) => (w[a.mode] ?? 3) - (w[b.mode] ?? 3) || (a.sample_index || 0) - (b.sample_index || 0) || String(a.date).localeCompare(String(b.date))); }
  function pickRun(rs, selId) { return rs.find((r) => r.run_id === selId) || rs[0] || null; }
  /* 课前运行：按条件卡排队列；已有成功记录的跳过（续跑） */
  function planPreclass10(cards, presets, samples, done = []) {
    const ok = new Set(done.filter((r) => r.reply && !r.error).map((r) => r.run_id));
    const jobs = [];
    for (const c of cards) for (const p of presets) for (let s = 1; s <= samples; s++) {
      const run_id = `${c.card_id}_${p}_${s}`;
      jobs.push({ run_id, card_id: c.card_id, preset: p, sample_index: s, state: ok.has(run_id) ? '完成' : '待运行', error: null, attempts: 0 });
    }
    return { format: 'w10-preclass/v1', jobs };
  }


  /* =====================================================================
   * 第十一周：发出前校验（第十周 gate 外加卡上每份材料的 sendable）与课前运行
   * ===================================================================== */
  function gate(card, entries) {
    const g = gate10(card, entries);
    for (const m of card.materials || []) if (m.sendable === false && !g.blocked.some((b) => b.entry_id === m.entry_id)) {
      g.blocked.push({ entry_id: m.entry_id, why: m.sendable_basis || '条件卡上标 sendable=false' });
      g.sendable_ids = g.sendable_ids.filter((x) => x !== m.entry_id); g.missing = g.missing.filter((x) => x.entry_id !== m.entry_id);
    }
    g.ok = !g.blocked.length && !g.missing.length;
    return g;
  }
  function planPreclass(cards, presets, samples, done = []) { return { ...planPreclass10(cards, presets, samples, done), format: 'w11-preclass/v1', records: done.slice() }; }
  const PRESET_NAME = { deepseek: 'DeepSeek', kimi: 'Kimi' };
  function checkKeys(keys, presets) {
    const miss = (presets || []).filter((p) => !String((keys || {})[p] || '').trim());
    return miss.length ? { ok: false, missing: miss, message: `未填 Key：${miss.map((p) => PRESET_NAME[p] || p).join('、')}。请在"模型接入"中填写；Key 只存在本页内存，不进记录与导出。` } : { ok: true, missing: [], message: '' };
  }
  // caller(job) → Promise<{reply, model, reasoning?, usage?, finish_reason?, prompt?}>；失败抛错。已"完成"的跳过（续跑）。
  async function runQueue(queue, caller, { onProgress } = {}) {
    const q = { ...queue, jobs: queue.jobs.map((j) => ({ ...j })), records: (queue.records || []).slice() };
    for (const job of q.jobs) {
      if (job.state === '完成') continue;
      job.attempts = (job.attempts || 0) + 1; job.state = '运行中'; onProgress && onProgress(job, q);
      const t0 = Date.now();
      try {
        const res = await caller(job);
        const rec = { run_id: job.run_id, card_id: job.card_id, sample_index: job.sample_index, mode: 'live', origin_mode: null, preset: job.preset,
          model: res.model ?? null, temperature: res.temperature ?? null, reasoning_effort: res.reasoning_effort ?? null, prompt: res.prompt || {},
          reply: res.reply ?? null, reasoning: res.reasoning ?? null, finish_reason: res.finish_reason ?? null, usage: res.usage ?? null,
          ms: Date.now() - t0, attempts: job.attempts, date: new Date().toISOString(), error: null };
        q.records = q.records.filter((r) => r.run_id !== job.run_id).concat([stripSecrets(rec)]);
        job.state = '完成'; job.error = null;
      } catch (e) { job.state = '失败'; job.error = String(e && e.message || e); }
      onProgress && onProgress(job, q);
    }
    return q;
  }

  /* =====================================================================
   * 十一、borrow-scan：引号外的照抄片段（扩充部分乙一第二步）
   * ===================================================================== */
  const QUOTE_RE = /“([^”]*)”|"([^"]*)"|「([^」]*)」/g;
  function extractQuotes(text) {
    const out = [], s = String(text ?? '');
    for (const m of s.matchAll(QUOTE_RE)) { const q = m[1] ?? m[2] ?? m[3]; if (q) out.push({ text: q, span: [m.index, m.index + m[0].length] }); }
    return out;
  }
  const normBorrow = (t) => String(t ?? '').replace(/[\s\p{Cc}“”"「」]/gu, '');
  const isP = (c) => /[\p{P}\p{S}]/u.test(c);
  function pagedFull(source, marker) {
    let full = ''; const offs = [];
    for (const p of splitPages(String(source ?? ''), marker)) { offs.push([full.length, p.page]); full += normBorrow(p.text); }
    const pageAt = (i) => { let pg = null; for (const [o, p] of offs) { if (o <= i) pg = p; else break; } return pg; };
    return { full, pageAt };
  }
  function borrowScan(draft, source, { k = 12, marker } = {}) {
    const { full, pageAt } = pagedFull(source, marker);
    const nb = normBorrow(String(draft ?? '').replace(QUOTE_RE, ''));
    const fragments = [];
    let i = 0;
    while (i < nb.length - k) {
      if (full.includes(nb.slice(i, i + k))) {
        let e = i + k;
        while (e < nb.length && full.includes(nb.slice(i, e + 1))) e++;
        const text = nb.slice(i, e), s = full.indexOf(text);
        const chars = [...text]; let lead = 0; while (lead < chars.length && isP(chars[lead])) lead++;
        let tail = 0; while (tail < chars.length - lead && isP(chars[chars.length - 1 - tail])) tail++;
        fragments.push({ text, len: chars.length, len_trimmed: chars.length - lead - tail, page_raw: pageAt(s), page: pageAt(s + chars.slice(0, lead).join('').length), draft_span: [i, e], src_span: [s, s + text.length] });
        i = e;
      } else i++;
    }
    return { k, fragments };
  }
  function quoteCheckAll(draft, source, opts = {}) {
    return extractQuotes(draft).map((q) => { const r = quoteCheck(q.text, source, opts); return { quote: q.text, span: q.span, status: r.status, pages: r.pages, coverage: r.coverage, missed: r.missed }; });
  }

  /* =====================================================================
   * 十二、docx：浏览器内解析（只读，不上传）
   * ===================================================================== */
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
  const decodeXml = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] ?? m));
  const attrs = (tag) => { const o = {}; for (const m of tag.matchAll(/([\w:]+)="([^"]*)"/g)) o[m[1]] = decodeXml(m[2]); return o; };
  async function inflateRaw(u8) {
    const ds = new DecompressionStream('deflate-raw');
    return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(ds)).arrayBuffer());
  }
  // 最小的 zip 读取：中央目录 → 条目；stored 与 deflate 两种
  async function unzip(buf, want) {
    const u8 = new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    let e = u8.length - 22; while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('不是 .docx（找不到 zip 目录）');
    const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = {};
    const td = new TextDecoder('utf-8');
    for (let i = 0; i < n; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('zip 目录损坏');
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), lo = dv.getUint32(p + 42, true);
      const name = td.decode(u8.slice(p + 46, p + 46 + nl));
      if (!want || want.includes(name)) {
        const ds = lo + 30 + dv.getUint16(lo + 26, true) + dv.getUint16(lo + 28, true);
        const raw = u8.slice(ds, ds + csize);
        out[name] = td.decode(method === 8 ? await inflateRaw(raw) : raw);
      }
      p += 46 + nl + xl + cl;
    }
    return out;
  }
  // 逐个标签走一遍：段落 → 片段（文字、修订、批注范围、脚注引用、分页）
  function walkParas(xml) {
    const paras = []; let p = null, rev = null, inText = null, foot = null, footType = null; const open = new Set();
    for (const m of String(xml || '').matchAll(/<[^>]+>|[^<]+/g)) {
      const t = m[0];
      if (t[0] !== '<') { if (p && inText) p.segs.push({ text: decodeXml(t), rev, kind: inText, comments: [...open] }); continue; }
      if (t.startsWith('<?') || t.startsWith('<!')) continue;
      const close = t[1] === '/', self = t.endsWith('/>'), name = (t.match(/^<\/?([\w:]+)/) || [])[1];
      switch (name) {
        case 'w:footnote': if (close) { foot = null; footType = null; } else { const a = attrs(t); foot = a['w:id']; footType = a['w:type'] || null; } break;
        case 'w:p': if (close) { if (p) paras.push(p); p = null; } else { p = { segs: [], breakBefore: false, foot, footType }; if (self) { paras.push(p); p = null; } } break;
        case 'w:pageBreakBefore': if (p) { const v = attrs(t)['w:val']; if (v !== '0' && v !== 'false') p.breakBefore = true; } break;
        case 'w:br': if (p && attrs(t)['w:type'] === 'page') p.segs.push({ pagebreak: true }); break;
        case 'w:ins': case 'w:del':
          if (close) rev = null; else if (!self) { const a = attrs(t); rev = { type: name === 'w:ins' ? 'ins' : 'del', author: a['w:author'] || '', date: a['w:date'] || '', id: a['w:id'] }; }
          break;
        case 'w:t': inText = !close && !self ? 't' : null; break;
        case 'w:delText': inText = !close && !self ? 'del' : null; break;
        case 'w:footnoteReference': if (p) p.segs.push({ ref: attrs(t)['w:id'] }); break;
        case 'w:commentRangeStart': open.add(attrs(t)['w:id']); break;
        case 'w:commentRangeEnd': open.delete(attrs(t)['w:id']); break;
        default: break;
      }
    }
    return paras;
  }
  const viewBefore = (segs) => segs.filter((s) => s.text != null && !(s.rev && s.rev.type === 'ins')).map((s) => s.text).join('');
  const viewAfter = (segs) => segs.filter((s) => s.text != null && s.kind === 't' && !(s.rev && s.rev.type === 'del')).map((s) => s.text).join('');
  function footnotePr(doc, settings) {
    const pick = (x) => { const m = String(x || '').match(/<w:footnotePr>([\s\S]*?)<\/w:footnotePr>/); return m ? m[1] : ''; };
    const s = pick((String(doc).match(/<w:sectPr[\s\S]*?<\/w:sectPr>/) || [''])[0]) || pick(settings);
    const v = (tag) => { const m = s.match(new RegExp(`<w:${tag} w:val="([^"]+)"`)); return m ? m[1] : null; };
    return { numFmt: v('numFmt') || 'decimal', numRestart: v('numRestart') || 'continuous' };
  }
  async function parseDocx(buf) {
    const z = await unzip(buf, ['word/document.xml', 'word/footnotes.xml', 'word/settings.xml']);
    if (!z['word/document.xml']) throw new Error('文件里没有 word/document.xml');
    const settings = footnotePr(z['word/document.xml'], z['word/settings.xml']);
    const body = walkParas(z['word/document.xml']);
    const paragraphs = [], refs = [];
    let page = 1;
    body.forEach((p, index) => {
      if (p.breakBefore && index > 0) page++;
      const start = page;
      for (const s of p.segs) { if (s.pagebreak) page++; if (s.ref) refs.push({ id: s.ref, page, para: index }); }
      paragraphs.push({ index, text: viewAfter(p.segs), page: start });
    });
    const ftext = {};
    for (const p of walkParas(z['word/footnotes.xml'] || '')) {
      if (p.foot == null || p.footType || +p.foot <= 0) continue;
      ftext[p.foot] = (ftext[p.foot] || '') + viewAfter(p.segs);
    }
    const footnotes = []; let pg = null, k = 0;
    refs.forEach((r, i) => {
      if (settings.numRestart === 'eachPage') { if (r.page !== pg) { pg = r.page; k = 0; } k++; } else k = i + 1;
      footnotes.push({ note_id: r.id, doc_page: r.page, number_on_page: k, text: (ftext[r.id] || '').trim(), anchor_para: r.para });
    });
    return { paragraphs, footnotes, settings };
  }
  function groupEdits(segs) {
    const groups = []; let g = null;
    for (const s of segs) {
      if (s.text == null) continue;
      if (!s.rev) { g = null; continue; }
      // 同一修订者相邻的修订算一处；但先删后增之后又出现删除，是下一处替换（Word 里是两条修订）
      if (!g || g.author !== s.rev.author || (s.rev.type === 'del' && g.kinds.includes('ins'))) { g = { author: s.rev.author, date: s.rev.date, kinds: [], removed: '', added: '', comments: new Set() }; groups.push(g); }
      if (!g.kinds.includes(s.rev.type)) g.kinds.push(s.rev.type);
      if (s.rev.type === 'del') g.removed += s.text; else g.added += s.text;
      s.comments.forEach((c) => g.comments.add(c));
    }
    return groups;
  }
  async function docxRevisions(buf) {
    const z = await unzip(buf, ['word/document.xml', 'word/footnotes.xml', 'word/comments.xml']);
    const cm = {};
    for (const m of String(z['word/comments.xml'] || '').matchAll(/<w:comment\b([^>]*)>([\s\S]*?)<\/w:comment>/g)) {
      const a = attrs(m[1]); cm[a['w:id']] = { id: a['w:id'], author: a['w:author'] || '', date: a['w:date'] || '', text: [...m[2].matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map((x) => decodeXml(x[1])).join(''), range_text: '', range_text_before: '' };
    }
    const edits = []; let n = 0;
    const take = (p, where) => {
      for (const id of Object.keys(cm)) {
        const segs = p.segs.filter((s) => s.text != null && s.comments.includes(id));
        if (segs.length) { cm[id].range_text += viewAfter(segs); cm[id].range_text_before += viewBefore(segs); }
      }
      for (const g of groupEdits(p.segs)) {
        const c = [...g.comments][0];
        edits.push({ edit_id: `r${++n}`, ...where, author: g.author, date: g.date, kinds: g.kinds, removed: g.removed, added: g.added,
          before: viewBefore(p.segs), after: viewAfter(p.segs), comment: c != null && cm[c] ? cm[c].text : null });
      }
    };
    walkParas(z['word/document.xml']).forEach((p, i) => take(p, { para_index: i, in_footnote: false }));
    const fp = walkParas(z['word/footnotes.xml'] || '').filter((p) => p.foot != null && !p.footType && +p.foot > 0);
    for (const p of fp) {
      // 脚注的改前改后取整条注文
      const all = fp.filter((q) => q.foot === p.foot).flatMap((q) => q.segs);
      for (const g of groupEdits(p.segs)) {
        const c = [...g.comments][0];
        edits.push({ edit_id: `r${++n}`, note_id: p.foot, in_footnote: true, author: g.author, date: g.date, kinds: g.kinds, removed: g.removed, added: g.added,
          before: viewBefore(all).trim(), after: viewAfter(all).trim(), comment: c != null && cm[c] ? cm[c].text : null });
      }
    }
    return { edits, comments: Object.values(cm) };
  }

  /* =====================================================================
   * 十三、note-rules：注释体例（乙一、丙二）
   * ===================================================================== */
  function noteLabel(n, numFmt) {
    if (/EnclosedCircle/.test(String(numFmt)) && n >= 1 && n <= 20) return String.fromCodePoint(0x2460 + n - 1);
    return /EnclosedCircle/.test(String(numFmt)) ? `(${n})` : String(n);
  }
  function parseCitations(text) {
    return String(text).split(/；?转引自/).map((seg) => {
      const am = seg.match(/^\s*([^：:，,《]+?)(?:主?编|著)?[：:]/);
      const tm = seg.match(/《([^》]+)》/);
      const after = tm ? seg.slice(tm.index + tm[0].length) : '';
      return { author: am ? am[1].trim() : null, title: tm ? tm[1] : null, venue: /《[^》]+》/.test(after) || /出版社|\d{4}\s*年第|第\s*\d+\s*卷/.test(seg) };
    });
  }
  function noteRules(footnotes, { restart = true, numFmt = 'decimalEnclosedCircleChinese', ibid = /^同上/, page = /第\s*[\d—\-–、，,～~]+\s*[页頁]/ } = {}) {
    const notes = [], issues = [], seen = new Map();
    const pageCount = {}; let prev = null;
    footnotes.forEach((f, i) => {
      pageCount[f.doc_page] = (pageCount[f.doc_page] || 0) + 1;
      const num = restart ? pageCount[f.doc_page] : i + 1;
      const isIbid = ibid.test(String(f.text).trim());
      const firstOnPage = pageCount[f.doc_page] === 1;
      const r = { note_id: f.note_id, label: noteLabel(num, numFmt), ibid: isIbid, ibid_first_on_page: isIbid && firstOnPage, refers_to: isIbid && prev ? prev.note_id : null,
        no_page: !isIbid && !page.test(f.text), has_transfer: /转引/.test(f.text), short_form: false, repeat_of: null };
      if (!isIbid) {
        parseCitations(f.text).forEach((c, k) => {
          if (!c.title) return;
          const key = `${c.author}｜${c.title}`;
          if (seen.has(key)) { if (k === 0) { r.repeat_of = seen.get(key); r.short_form = !c.venue; } }
          else seen.set(key, f.note_id);
        });
      }
      if (r.ibid_first_on_page) issues.push({ note_id: f.note_id, rule: 'ibid_first_on_page', why: '"同上"是新一页的第一条注，读者看不到它指的上一页注' });
      if (r.no_page) issues.push({ note_id: f.note_id, rule: 'no_page', why: '没有页码' });
      notes.push(r); prev = f;
    });
    return { notes, issues };
  }

  /* =====================================================================
   * 十四、outline-rules：段落功能序列与六类提示（甲一）
   * ===================================================================== */
  function splitSentences(text) { return (String(text ?? '').match(/[^。！？]+[。！？]*[”」’』]*/g) || []).map((s) => s.trim()).filter(Boolean); }
  const bigramSet = (s) => { const t = [...String(s ?? '').replace(/[^\p{L}\p{N}_]|\p{Nd}/gu, '')]; const o = new Set(); for (let i = 0; i < t.length - 1; i++) o.add(t[i] + t[i + 1]); return o; };
  const OVERCLAIM = ['普遍接受', '基本形成共识', '形成共识', '学界一般认为', '普遍认为', '已成定论', '毫无疑问'];
  const LIST_RE = /^[\p{Script=Han}]{2,4}\s*\d{4}\s*年/u;
  const has = (p, f) => p.function === f || p.function2 === f;
  function outlineRules(paras, { rules = {}, overlap = 0.30, listMin = 3, overclaim = OVERCLAIM } = {}) {
    const on = (k) => rules[k] !== false;
    const flags = [], add = (rule, ps, why) => { if (ps.length) flags.push({ rule, paras: [...new Set(ps)], why }); };
    const ids = paras.map((p) => p.para_id);
    if (on('罗列')) {
      const ps = [];
      let run = [];
      paras.forEach((p) => { if (p.function === '学术史·背景') run.push(p.para_id); else { if (run.length >= listMin) ps.push(...run); run = []; } });
      if (run.length >= listMin) ps.push(...run);
      for (const p of paras) { let c = 0, best = 0; for (const s of splitSentences(p.text)) { c = LIST_RE.test(s) ? c + 1 : 0; best = Math.max(best, c); } if (best >= listMin) ps.push(p.para_id); }
      add('罗列', ids.filter((x) => ps.includes(x)), `段间连续 ${listMin} 段以上"学术史·背景"，或段内连续 ${listMin} 句以上以"人名＋年份"起头`);
    }
    if (on('一段多事')) add('一段多事', paras.filter((p) => p.function && p.function2 && p.function2 !== p.function).map((p) => p.para_id), '一段标了两种主要功能');
    const similarity = [];
    for (let i = 0; i < paras.length; i++) for (let j = i + 1; j < paras.length; j++) {
      const A = bigramSet(paras[i].text), B = bigramSet(paras[j].text); let inter = 0; for (const x of A) if (B.has(x)) inter++;
      similarity.push({ a: paras[i].para_id, b: paras[j].para_id, overlap: Math.min(A.size, B.size) ? inter / Math.min(A.size, B.size) : 0 });
    }
    if (on('重复')) add('重复', ids.filter((x) => similarity.some((s) => s.overlap >= overlap && (s.a === x || s.b === x))), `两段字符二元组重合系数 ≥ ${overlap}`);
    if (on('问题晚出') && paras.length) {
      const last = [...paras].reverse().find((p) => has(p, '结论')) || paras[paras.length - 1];
      const Q = last.answers;
      if (Q) { const k = paras.findIndex((p) => has(p, '提出问题') && p.answers === Q); if (k === -1 || k >= 2) add('问题晚出', [k === -1 ? last.para_id : paras[k].para_id], '本文的问题到第 3 段以后才出现'); }
    }
    if (on('限定后置')) {
      if (!paras.slice(0, -1).some((p) => has(p, '限定'))) {
        const ps = paras.filter((p) => overclaim.some((w) => String(p.text).includes(w))).map((p) => p.para_id);
        add('限定后置', ps.length ? ps : paras.length ? [paras[paras.length - 1].para_id] : [], '末段以前没有限定；含说满的用语');
      }
    }
    if (on('反证未回应')) add('反证未回应', paras.filter((p, i) => has(p, '学术史·反证') && !p.responds_to_para && !paras.slice(i + 1).some((q) => q.responds_to_para === p.para_id)).map((p) => p.para_id), '有反证而后文没有回应它的段落');
    return { sequence: paras.map((p) => [p.function, p.function2].filter(Boolean)), flags, similarity };
  }

  /* =====================================================================
   * 十五、recall-pool、edit-stats、style-count
   * ===================================================================== */
  function recallPool({ implants, findings, runs }) {
    const N = implants.length;
    const R = runs && runs.length ? runs : [...new Set(findings.map((f) => f.run_id))];
    const perRun = {};
    for (const r of R) { const hits = [...new Set(findings.filter((f) => f.run_id === r && f.matched === 1 && f.error_id).map((f) => f.error_id))]; perRun[r] = { hits, recall: N ? hits.length / N : null }; }
    const union = [...new Set(R.flatMap((r) => perRun[r].hits))];
    const greedy = [], got = new Set(), left = R.slice();
    while (left.length) {
      let bi = 0, bn = -1; left.forEach((r, i) => { const n = perRun[r].hits.filter((h) => !got.has(h)).length; if (n > bn) { bn = n; bi = i; } });
      const r = left.splice(bi, 1)[0]; const added = perRun[r].hits.filter((h) => !got.has(h)); added.forEach((h) => got.add(h));
      greedy.push({ run: r, added, recall: N ? got.size / N : null });
    }
    return { N, perRun, union, recallUnion: N ? union.length / N : null, greedy };
  }
  function editStats(edits, { by = 'item', threshold = 0.5 } = {}) {
    const w = (e) => (by === 'chars' ? Math.max([...String(e.before || '')].length, [...String(e.after || '')].length, 1) : 1);
    const sum = (xs) => xs.reduce((s, e) => s + w(e), 0);
    const M = edits.filter((e) => e.proposer && e.proposer.kind === 'model'), A = M.filter((e) => e.decision === 'accept'), MC = edits.filter((e) => e.intention === 'meaning-changed');
    const share = edits.length ? sum(MC) / sum(edits) : null;
    return { by, n: edits.length, n_m: M.length, a_m: A.length, adoption: M.length ? sum(A) / sum(M) : null, n_mc: MC.length, meaningShare: share,
      suggestLabel: share == null ? null : share >= threshold ? '段落改写' : '语言润色', threshold };
  }
  const countChars = (t) => (String(t ?? '').match(/[\p{L}\p{Nd}]/gu) || []).length;
  function styleCount(text, rules) {
    const s = String(text ?? ''), chars = countChars(s), counts = {};
    for (const r of rules) {
      const spans = [];
      if ((r.kind || 'wordlist') === 'regex') {
        const re = new RegExp(r.pattern, 'u'); let off = 0;
        for (const sent of s.split(/(?<=[。！？；])/)) { if (re.test(sent)) spans.push([off, off + sent.length]); off += sent.length; }
      } else {
        for (const w of String(r.pattern).split('|').filter(Boolean)) { let i = s.indexOf(w); while (i >= 0) { spans.push([i, i + w.length]); i = s.indexOf(w, i + w.length); } }
        spans.sort((a, b) => a[0] - b[0]);
      }
      counts[r.rule_id] = { n: spans.length, per100: chars ? (spans.length / chars) * 100 : null, spans };
    }
    return { chars, counts };
  }
  function styleDiff(original, revised, rules) {
    const o = styleCount(original, rules), r = styleCount(revised, rules), delta = {};
    for (const x of rules) delta[x.rule_id] = (r.counts[x.rule_id].per100 ?? 0) - (o.counts[x.rule_id].per100 ?? 0);
    return { original: o, revised: r, delta };
  }
  function excessWord(y3, y2, y) {
    const p = (o) => (o.a + 1) / (o.b + 1);
    const pm3 = p(y3), pm2 = p(y2), py = p(y), q = pm2 + 2 * Math.max(pm2 - pm3, 0);
    return { pm3, pm2, p: py, q, delta: py - q, r: py / q, maxActive: pm2 - pm3 > 0 };
  }

  /* =====================================================================
   * 十六、register、ledger、declaration、页面文案
   * ===================================================================== */
  const DECISIONS = { diagnosis: ['采纳', '修正', '舍弃'], edit: ['采纳', '修正', '舍弃'], finding: ['成立', '不成立', '存疑'], note_check: ['成立', '不成立', '存疑'] };
  const DECISION_ALIAS = { 部分采纳: '修正', 接受: '采纳', 拒绝: '舍弃', 修改后采纳: '修正' };
  function normalizeDecision(raw, kind) {
    const vocab = DECISIONS[kind]; if (!vocab) throw new Error('未知视图：' + kind);
    if (vocab.includes(raw)) return { decision: raw, decision_raw: null };
    const a = DECISION_ALIAS[raw]; if (a && vocab.includes(a)) return { decision: a, decision_raw: raw };
    throw new Error(`"${raw}"不是${kind}视图的处理取值（${vocab.join('／')}）`);
  }
  function registerSummary(rows, kind) {
    const vocab = DECISIONS[kind], count = Object.fromEntries(vocab.map((v) => [v, 0]));
    for (const r of rows.filter((x) => x.kind === kind)) { if (!r.decision) continue; const d = vocab.includes(r.decision) ? r.decision : normalizeDecision(r.decision, kind).decision; count[d]++; }
    const total = Object.values(count).reduce((s, x) => s + x, 0);
    return { count, total, share: Object.fromEntries(vocab.map((v) => [v, total ? count[v] / total : null])) };
  }
  const LEDGER_OK = ['归纳认可', '直接要求'];
  const ledgerSelectable = (e) => LEDGER_OK.includes(e.status);
  function ledgerSnippet(entries) {
    return entries.map((e) => {
      if (ledgerSelectable(e)) return [`偏好：${e.preference}`, e.before && `例（改前）：${e.before}`, e.after && `例（改后）：${e.after}`, e.scope && `适用范围：${e.scope}`].filter(Boolean).join('\n');
      if (e.status === '原段认可') return [e.before && `例（改前）：${e.before}`, e.after && `例（改后）：${e.after}`].filter(Boolean).join('\n');
      return '';
    }).filter(Boolean).join('\n\n');
  }
  const v = (x, d = '（未填）') => (x == null || x === '' ? d : x);
  // 核注的通用判断针对“发现问题”是否成立。缺项或全不适用不作二值判断。
  const noteDecision=raw=>raw==='有误'?'成立':raw==='未见错误'?'不成立':raw==='存疑'?'存疑':null;
  function registerDecision(r){
    return r.kind==='note_check'?(r.decision_raw||r.decision):r.decision;
  }
  function checkedNotes(notes,rows){
    const cols=[['page_ok','页码'],['quote_ok','原话'],['para_ok','转述'],['transfer','转引与体例']];
    return notes.flatMap(n=>{
      const r=rows[n.note_id]||{},values=cols.map(([k])=>r[k]||'');
      if(!values.some(Boolean)&&!r.reason?.trim())return [];
      const raw=values.includes('有误')?'有误':values.includes('存疑')?'存疑':values.includes('')?'未填全':values.every(v=>v==='—')?'不适用':'未见错误';
      return [{reg_id:'D17-'+n.note_id,kind:'note_check',from_page:'D17',
        target:'第 '+n.doc_page+' 页 '+noteLabel(n.number_on_page,'decimalEnclosedCircleChinese')+' · 总第 '+n.note_id+' 注',
        content:cols.map(([,l],i)=>l+' '+(values[i]||'未填')).join('，'),
        decision:noteDecision(raw),decision_raw:raw,
        proposer:{kind:'author'},reason:r.reason||null}];
    });
  }
  const COPY = {
    D18:'使用说明随课程论文提交。使用 AI 生成内容，须附关键提示词、问题序列、原始生成内容和本人后续修改的过程记录。涉及代码生成，另附相关代码片段。正文可省附件名或编号。课堂五表供写作时自用、被问到时出示，按需选用，附件数量不计分。'
  };
  const copyText = id => COPY[id]??'';
  function buildDeclaration(d) {
    if(d.unused)return {text:'本人在本论文的研究与写作过程中未使用人工智能工具，并对论文全部内容负责。',attachments:[]};
    const attachments=(d.attachments||[]).map(a=>a.label);
    const mode=[v(d.mode),d.web_search==null?'联网情况待填':d.web_search?'联网':'未联网','推理模式 '+v(d.reasoning),'温度 '+v(d.temperature)].join('，');
    const lines=[
      '（1）工具信息　'+v(d.tool)+'，开发者 '+v(d.developer)+'，版本 '+v(d.version)+'。使用日期 '+v(d.dates)+'。使用方式与参数　'+mode+'。',
      '（2）使用环节　在'+v(d.stage)+'中，用于'+v(d.purpose)+'。产出为'+v(d.products)+'。本人处理与理由　'+v(d.handling)+'。',
      '（3）输入与输出记录　关键提示与问题摘要　'+v(d.prompts_summary)+'。使用 AI 生成内容须附关键提示词、问题序列、原始生成内容及本人后续修改的过程记录。涉及代码生成，另附相关代码片段。',
      d.attachmentName?'附件信息　'+d.attachmentName:'',
      attachments.length?'另列课堂表格　'+attachments.join('、'):'',
      '核验项目　'+((d.checks||[]).join('、')||'（待填）')+'。原页、核验结果及目录整理方式　'+v(d.verification)+'。',
      '（4）责任归属　'+(d.confirmed?'':'〔核实后由本人确认〕')+'本文的核心论点和结论由本人提出。本人已对 AI 生成的全部内容（包括数据、逻辑、代码、表述等）进行了逐项逐行的严格审查与验证，确认其准确性与合理性，并承诺对论文最终版本的全部内容（包括 AI 辅助部分）承担完全的法律与学术责任。'
    ];
    return {text:lines.filter(Boolean).join('\n'),attachments};
  }
  function tableCSV(t){
    const clean=value=>{
      let text=String(value??'');
      if(/^\s*[=+\-@]/.test(text))text="'"+text;
      return '"'+text.replace(/"/g,'""')+'"';
    };
    const rows=[['表','对象','内容','处理','理由'],
      ...t.register.map(r=>[r.kind,r.target,r.content,registerDecision(r),r.reason]),
      ...t.edits.map(r=>['edit',r.location||r.para,(r.removed??r.before)+' → '+(r.added??r.after),r.decision,r.reason]),
      ...t.matrix.map(r=>['matrix',r.scholar,r.claim,r.relation_to_my_question,''])];
    return '\ufeff'+rows.map(row=>row.map(clean).join(',')).join('\r\n');
  }

  /* =====================================================================
   * 十七、D16 两头对：脚注集合 × 参考文献目录
   * ===================================================================== */
  const stripPart = (t) => String(t || '').replace(/[（(][一二三四五六七八九十]+[）)]$/, '').replace(/[“”"‘’'「」『』\s]/g, ''); // 去分期标记；引号写法不同不算改动
  // 以注内文献为单位。年份只取各自书名号之后的著录，简式缺年不反推。
  function bibCrossCheck(footnotes, bib, overrides={}) {
    function read(text) {
      const c=parseCitations(text)[0];
      const after=c.title?text.slice(text.indexOf('》')+1):'';
      return {...c,text,year:after.match(/(\d{4})\s*年/)?.[1]||null};
    }
    const cites=[],refs=bib.map(r=>({...read(r.text),ref_id:r.ref_id}));
    let previous=null;
    for (const f of footnotes) {
      const pieces=f.text.trim().split(/(?:[；;]\s*(?:转引自)?|转引自)/).map(x=>x.trim()).filter(Boolean);
      const group=pieces.map((text,i)=>{
        const again=/^同上/.test(text);
        const source=again&&previous?{...previous,text,prior:previous.prior||previous.text}:read(text);
        return {...source,note_id:f.note_id,key:f.note_id+'-'+(i+1),part:i+1};
      });
      cites.push(...group);
      previous=group.length===1&&group[0].title?group[0]:null;
    }
    const similarity=(x,y)=>{
      if(!x||!y)return 0;
      if(x===y)return 1;
      const a=bigramSet(x),b=bigramSet(y);
      return [...a].filter(p=>b.has(p)).length/(Math.min(a.size,b.size)||Infinity);
    };
    const matched=Object.fromEntries(refs.map(r=>[r.ref_id,[]])),changes=new Map();
    const author=c=>(c.author||'').replace(/[编著]$/,'').replace(/\s/g,'');
    for(const c of cites){
      const best=refs.map(r=>{
        const same=author(c)&&author(c)===author(r);
        const score=similarity(stripPart(c.title),stripPart(r.title));
        return {r,rank:same&&score>=.6?score+1:0};
      }).filter(x=>x.rank).sort((a,b)=>b.rank-a.rank);
      c.ambiguous=best.length>1&&best[0].rank===best[1].rank;
      c.auto=c.ambiguous?'':best[0]?.r.ref_id||'';
      const id=Object.hasOwn(overrides,c.key)?overrides[c.key]:c.auto;
      const r=refs.find(x=>x.ref_id===id);
      c.link=r?.ref_id||'';
      c.fields=[];
      if(!r)continue;
      if(!matched[id].includes(c.note_id))matched[id].push(c.note_id);
      if(author(c)!==author(r))c.fields.push('author');
      if(stripPart(c.title)!==stripPart(r.title))c.fields.push('title');
      if(c.year&&c.year!==r.year)c.fields.push('year');
      if(c.fields.length)changes.set(id,new Set([...(changes.get(id)||[]),...c.fields]));
    }
    const missing=cites.filter(c=>!c.link);
    return {cites,refs,matched,missing,missing_in_bib:[...new Set(missing.map(c=>c.note_id))],
      orphans_in_bib:refs.filter(r=>!matched[r.ref_id].length).map(r=>r.ref_id),
      changed:refs.filter(r=>changes.has(r.ref_id)).map(r=>({ref_id:r.ref_id,fields:[...changes.get(r.ref_id)]}))};
  }

  /* =====================================================================
   * 十七之二（第二批）：植入副本、会议录发言人规则、重现性、修订预览、文风界线
   * ===================================================================== */
  // 植入：每处 before 须在原文中恰好出现一次；返回副本与各处位置
  function applyImplants(text, implants) {
    let out = String(text ?? ''); const applied = [];
    for (const im of implants) {
      const n = out.split(im.before).length - 1;
      if (n !== 1) { applied.push({ error_id: im.error_id, ok: false, reason: n ? `“${im.before}”出现 ${n} 次，须写得更长以唯一定位` : `原文中找不到“${im.before}”` }); continue; }
      const at = out.indexOf(im.before); out = out.slice(0, at) + im.after + out.slice(at + im.before.length);
      applied.push({ error_id: im.error_id, ok: true, at, len: im.after.length });
    }
    return { text: out, applied };
  }
  // 按句切分并记页码与句末圈码（〔原刊第N页〕为页标；句号后紧跟的圈码归上一句）
  const CIRC = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳';
  function pagedSentences(text, marker = '〔原刊第(\\d+)页〕') {
    const s = String(text ?? ''), re = new RegExp(marker, 'g'), parts = [];
    let last = 0, m;
    while ((m = re.exec(s))) { parts.push([s.slice(last, m.index), null]); parts.push(['', +m[1]]); last = m.index + m[0].length; }
    parts.push([s.slice(last), null]);
    let curPage = null, cur = null; const sents = [];
    for (const [chunk, pg] of parts) {
      if (pg != null) { curPage = pg; continue; }
      for (const ch of chunk) {
        if (!cur) cur = { text: '', page: curPage, marks: [] };
        if (CIRC.includes(ch) && !cur.text.trim() && sents.length) { const p0 = sents[sents.length - 1]; p0.marks.push({ mark: ch, page: curPage }); p0.text += ch; continue; }
        cur.text += ch;
        if (CIRC.includes(ch)) cur.marks.push({ mark: ch, page: curPage });
        if (/[。！？\n]/.test(ch)) { if (cur.text.trim()) sents.push(cur); cur = null; }
      }
    }
    if (cur && cur.text.trim()) sents.push(cur);
    return sents.map((x, i) => ({ ...x, i, text: x.text.replace(/\n/g, '') }));
  }
  // 会议录发言人与院别规则（乙一第二步，史料为日文会议录时）：
  // roster：{中文写法: 原文写法}；cites：{页: {圈码: entry_id}}；entries：{entry_id: {text, house}}（entries 缺某条＝原文不在手）
  function speakerRules(text, { roster, cites, entries }) {
    const names = Object.keys(roster).sort((a, b) => b.length - a.length);
    const flags = [], unchecked = [], checked = [];
    for (const s of pagedSentences(text)) {
      const ids = [...new Set(s.marks.map((m) => (cites[m.page] || {})[m.mark]).filter(Boolean))];
      if (!ids.length) continue;
      let rest = s.text; const found = [];
      for (const n of names) if (rest.includes(n)) { found.push(n); rest = rest.split(n).join('　'); }
      for (const id of ids) {
        const e = entries[id];
        if (!e || !e.text) { unchecked.push({ sentence: s.i, page: s.page, entry: id, reason: '原文不在手：无法核' }); continue; }
        checked.push({ sentence: s.i, page: s.page, entry: id, names: found });
        for (const n of found) if (!e.text.includes(roster[n])) flags.push({ rule: '发言人不在所注原文', sentence: s.i, page: s.page, entry: id, name: n, text: s.text });
        for (const m of s.text.matchAll(/(贵族院|众议院)议员/g)) {
          const house = m[1] === '贵族院' ? '貴族院' : '衆議院';
          if (e.house && e.house !== house) flags.push({ rule: '院别与所注原文不符', sentence: s.i, page: s.page, entry: id, name: m[1], text: s.text, expected: e.house });
        }
      }
    }
    return { flags, unchecked, checked };
  }
  // 重现性（C-02）：两次输出的值与引文是否相同；值相同由人判，引文相同可机械判（去空白与引号后相等）
  const normQ = (q) => String(q ?? '').replace(/[\s“”"「」『』‘’'，,。.]/g, '');
  function consistency(cells) {
    const val = cells.filter((c) => c.value_same != null), qs = cells.filter((c) => c.q1 != null && c.q2 != null && (c.q1 || c.q2));
    const qsame = qs.filter((c) => c.quote_same != null ? c.quote_same : normQ(c.q1) === normQ(c.q2));
    return { n: cells.length, value: val.length ? val.filter((c) => c.value_same).length / val.length : null, n_value: val.length,
      quote: qs.length ? qsame.length / qs.length : null, n_quote: qs.length };
  }
  // 修订预览：正文各段的片段，带 docxRevisions 同一编号（r1, r2…，正文在前）
  async function revisionView(buf) {
    const z = await unzip(buf, ['word/document.xml']);
    let n = 0; const paras = [];
    walkParas(z['word/document.xml']).forEach((p, index) => {
      const segs = []; let g = null;
      for (const s of p.segs) {
        if (s.text == null) continue;
        if (!s.rev) { g = null; segs.push({ text: s.text, edit_id: null, type: null }); continue; }
        if (!g || g.author !== s.rev.author || (s.rev.type === 'del' && g.hasIns)) g = { id: `r${++n}`, author: s.rev.author, hasIns: false };
        if (s.rev.type === 'ins') g.hasIns = true;
        segs.push({ text: s.text, edit_id: g.id, type: s.rev.type });
      }
      paras.push({ index, segs });
    });
    return paras;
  }
  // decisions：{edit_id: 'accept'|'reject'|'modify'|null}；未定的两种文字都保留并标出
  function previewSegs(segs, decisions) {
    return segs.map((s) => {
      if (!s.edit_id) return { text: s.text, state: 'plain' };
      const d = decisions[s.edit_id];
      if (d === 'accept' || d === 'modify') return s.type === 'ins' ? { text: s.text, state: 'plain' } : null;
      if (d === 'reject') return s.type === 'del' ? { text: s.text, state: 'plain' } : null;
      return { text: s.text, state: s.type, edit_id: s.edit_id };
    }).filter(Boolean);
  }
  // 文风界线（讲义 3.2 @fig-bounds）：原段有、改后没有的限定语与引号词语；改后新出的泛化归属
  const BOUND_HEDGES = ['之虞', '试图', '较为', '部分', '一定程度', '或许', '可能', '似乎', '不过', '注意到'];
  function boundsCheck(original, revised, { hedges = BOUND_HEDGES, generic = ['学界', '学者们', '研究者', '人们普遍'] } = {}) {
    const o = String(original ?? ''), r = String(revised ?? '');
    const cnt = (s, w) => s.split(w).length - 1;
    const lostHedges = hedges.filter((h) => cnt(o, h) > cnt(r, h)).map((h) => ({ word: h, before: cnt(o, h), after: cnt(r, h) }));
    const qo = extractQuotes(o).map((q) => q.text), qr = extractQuotes(r).map((q) => q.text);
    const lostQuotes = [...new Set(qo)].filter((q) => qo.filter((x) => x === q).length > qr.filter((x) => x === q).length).map((q) => ({ term: q, before: qo.filter((x) => x === q).length, after: qr.filter((x) => x === q).length }));
    // 泛化归属：泛称后面紧跟归属动词（学界注意到、学者们认为……），原段没有而改后新出
    const ATTR = '(?:注意到|认为|指出|试图|主张|普遍)';
    const cntA = (s, g) => (s.match(new RegExp(g + ATTR, 'g')) || []).length;
    const newGeneric = generic.filter((g) => cntA(r, g) > cntA(o, g)).map((g) => ({ word: g, before: cntA(o, g), after: cntA(r, g) }));
    return { lostHedges, lostQuotes, newGeneric };
  }
  // 字级差异（两栏高亮用）
  function charDiff(a, b) {
    const A = [...String(a ?? '')], B = [...String(b ?? '')];
    return lcsOpcodes(A, B).map(([tag, i1, i2, j1, j2]) => ({ tag, a: A.slice(i1, i2).join(''), b: B.slice(j1, j2).join('') }));
  }
  // D20 逐词对齐英文，连同原空白保留。中文仍用逐字对读。
  function sampleDiff(a,b) {
    const split=s=>s.match(/\S+\s*|\s+/gu)||[];
    const left=split(a),right=split(b);
    return lcsOpcodes(left,right).map(([tag,i,j,k,l])=>({
      tag,a:left.slice(i,j).join(''),b:right.slice(k,l).join('')
    }));
  }
  // 两人（或人与原标注）标签一致率，不做 κ 校正
  function labelAgreement(items) {
    const done = items.filter((x) => x.mine);
    return { n: done.length, agree: done.filter((x) => x.mine === x.gold).length, rate: done.length ? done.filter((x) => x.mine === x.gold).length / done.length : null };
  }

  // D19 推荐先做哪两步（扩充部分乙〇的两条规则＋本课约定的"主要毛病"对应）
  const STEPS = ['综述矩阵', '逆向大纲', '深度审读', '文风与修改', '注释核验'];
  const PROBLEM_STEP = { 学术史罗列: '综述矩阵', 结构不清: '逆向大纲', 引文与转述可疑: '深度审读', 文字毛病: '文风与修改', 注释体例乱: '注释核验' };
  function recommendSteps({ sources_in_hand = 'yes', note_count = 0, problem = null, page_systems = '' } = {}) {
    const why = [], order = [];
    const push = (st, r) => { if (!order.includes(st) && !(st === '深度审读' && sources_in_hand === 'no')) { order.push(st); why.push(`${st}：${r}`); } };
    if (+note_count > 30) push('注释核验', `脚注 ${note_count} 条，多于 30 条，先逐条核`);
    if (problem && PROBLEM_STEP[problem]) {
      const st = PROBLEM_STEP[problem];
      if (st === '深度审读' && sources_in_hand === 'no') push('注释核验', '引文可疑但原文不在手，先把注释能核的核了');
      else push(st, `主要毛病是"${problem}"`);
    }
    push('逆向大纲', '自己的草稿最看不清自己的结构（讲义 2.1）');
    if (sources_in_hand !== 'no') push('深度审读', sources_in_hand === 'partial' ? '原文部分在手，只审在手的单元' : '原文在手，可以逐条对照');
    push('注释核验', '逐条回原页');
    const excluded = sources_in_hand === 'no' ? ['深度审读：原文不在手，不推荐（扩充部分乙〇）'] : [];
    const locator=page_systems.trim()?'核对定位 · '+page_systems.trim()+'。分别注明单位，逐项确认对应关系。':'页码体系未填。先区分原书原刊页与 PDF 页序。';
    return { first: order.slice(0, 2), why: why.slice(0, 2), excluded, locator };
  }
  // D08 合并召回率：把勾选表（run → 查出的错误）变成 recallPool 的输入
  function gridToFindings(grid) {
    return Object.entries(grid).flatMap(([run, errs]) => errs.map((e) => ({ run_id: run, error_id: e, matched: 1 })));
  }

  /* =====================================================================
   * 十八、贯穿记录（w11-through/v1）
   * ===================================================================== */
  const THROUGH_KEYS = ['matrix', 'paragraphs', 'register', 'edits', 'findings', 'implants', 'ledger', 'footnotes', 'bib', 'runs', 'packs'];
  function emptyThrough() { const t = { format: 'w11-through/v1' }; for (const k of THROUGH_KEYS) t[k] = []; t.declaration = null; t.page_state = {}; return t; }
  function exportThrough(T, secrets = [], { restricted = false } = {}) {
    const o = stripSecrets({ ...T, format: 'w11-through/v1', exported_at: new Date().toISOString(), contains_restricted_text: !!restricted }, secrets);
    const s = JSON.stringify(o, null, 1);
    for (const k of secrets.filter(Boolean)) if (s.includes(k)) throw new Error('导出中出现了 Key，已中止');
    return s;
  }
  function importThrough(text) {
    let j;
    try { j = JSON.parse(text); } catch (e) { return { ok: false, error: '不是 JSON：' + e.message }; }
    if (!j || j.format !== 'w11-through/v1') return { ok: false, error: '不是第十一周贯穿记录（format 应为 w11-through/v1）' };
    if (/"(apiKey|api_key|authorization)"\s*:/i.test(text)) return { ok: false, error: '文件含 Key 一类的字段，整份拒绝' };
    if (!('page_state' in j) && !THROUGH_KEYS.some(k=>k in j) && !j.declaration) return {ok:false,error:'文件只有格式标记，缺少记录'};
    if ('exported_at' in j && (!('page_state' in j)||THROUGH_KEYS.some(k=>!(k in j)))) return {ok:false,error:'导出的记录缺表或页内数据'};
    for (const k of THROUGH_KEYS) if (k in j && !Array.isArray(j[k])) return { ok: false, error: `字段 ${k} 应为数组` };
    const obj = v => v && typeof v === 'object' && !Array.isArray(v);
    const fail = error => ({ok:false,error});
    if (j.page_state !== undefined && !obj(j.page_state)) return fail('页内记录格式不符');
    const state = j.page_state || {};
    // 附录作答与案例筛选随贯穿记录恢复，独立概念表另存。
    for(const id of ['D20','D22']){
      if(!(id in state))continue;
      const p=state[id];
      if(!obj(p))return fail(id+' 页内记录格式不符');
      const bounds=id==='D20'?{tab:5,mat:8,dataset:7,tool:11,it:10,fig:4}:{tab:4,which:23,field:3,passage:4};
      if(Object.entries(bounds).some(([k,n])=>k in p&&(!Number.isInteger(p[k])||p[k]<0||p[k]>=n)))return fail(id+' 位置无效');
      if(p.brief!=null&&!(id==='D20'?[0,1,2]:[3,1,4]).includes(p.brief))return fail(id+' 简释无效');
      if(id==='D20'){
        if(('set' in p&&!['iterater','fig10'].includes(p.set))||('filter' in p&&!['all','pub','class'].includes(p.filter)))return fail('材料选择无效');
        if('mine' in p&&(!obj(p.mine)||Object.entries(p.mine).some(([k,v])=>
          !/^(?:IT-(?:200|054|093|123|105|362|191|306|297|346)|[1-4])$/.test(k)||
          (v!==null&&!['fluency','coherence','clarity','style','meaning-changed','other'].includes(v)))))return fail('样本标注无效');
      }else if(('group' in p&&!['','综述与结构','深度审读','修改与文风','引文与规范'].includes(p.group))||
        ('open' in p&&(!obj(p.open)||Object.values(p.open).some(v=>typeof v!=='boolean'))))return fail('案例分组或展开状态无效');
    }
    for (const id of ['D00','D01','D02','D03','D04','D05','D06','D07','D08','D09']) {
      const p = state[id];
      if (p === undefined) continue;
      if (!obj(p)) return fail(id+' 页内记录格式不符');
      for (const key of ['bins','rel','draftRel','same','sample','isay']) {
        if (key in p && !obj(p[key])) return fail(id+' 选项格式不符');
      }
      for (const key of ['own','ownSrc','q','conv','provider','cid','src','qsrc']) {
        if (key in p && typeof p[key] !== 'string') return fail(id+' 文字格式不符');
      }
      if ('picked' in p && (!Array.isArray(p.picked) || !p.picked.every(i=>Number.isInteger(i)&&i>=0))) return fail('选区格式不符');
      if (id==='D01' && 'k' in p && (!Number.isInteger(p.k)||p.k<4||p.k>20)) return fail('连续字数超出范围');
      if (id==='D04' && 'cid' in p && !['D1A','D1B'].includes(p.cid)) return fail('未知条件');
      if ('provider' in p && !['deepseek','kimi'].includes(p.provider)) return fail('未知服务');
    }
    if (THROUGH_KEYS.some(k=>(j[k]||[]).some(x=>!obj(x)))) return fail('记录行格式不符');
    if ((j.matrix||[]).some(r=>typeof r.scholar!=='string')) return fail('矩阵学者缺失');
    if ((j.packs||[]).some(r=>!Array.isArray(r.entries)||r.entries.some(x=>!obj(x)))) return fail('材料条目不完整');
    if ((j.runs||[]).some(r=>typeof r.run_id!=='string'||(r.reply!=null&&typeof r.reply!=='string'))) return fail('运行记录格式不符');
    // 先核本批的嵌套行，再替换本机记录。兼容旧版的空表和未填项。
    const rows=(v,valid)=>Array.isArray(v)&&v.every(r=>obj(r)&&valid(r));
    const hasText=(r,...keys)=>keys.every(k=>typeof r[k]==='string');
    // 先整包验证再替换。核对 registerRow 和 proposer，旧核注保留原判断。
    const optionalText=(o,...keys)=>keys.every(k=>o[k]==null||typeof o[k]==='string');
    if(!rows(j.register||[],r=>hasText(r,'reg_id','target','content')&&r.reg_id.trim()&&
      ['diagnosis','finding','edit','note_check'].includes(r.kind)&&obj(r.proposer)&&
      ['model','author','other'].includes(r.proposer.kind)&&optionalText(r.proposer,'name','run_id')&&
      optionalText(r,'decision','decision_raw','reason','source_needed','from_page','date')))
      return fail('登记行不完整或类型错误');
    if(new Set((j.register||[]).map(r=>r.reg_id)).size!==(j.register||[]).length)return fail('登记行编号重复');
    for(const r of j.register||[]){
      if(r.kind==='note_check'&&['有误','未见错误','不适用','未填全'].includes(r.decision)){
        r.decision_raw=r.decision;
        r.decision=noteDecision(r.decision_raw);
      }
      if(r.decision!=null&&!DECISIONS[r.kind].includes(r.decision)){
        // 仅接受旧登记表约定的异名，未知判断不得替换原记录。
        try{
          const canonical=normalizeDecision(r.decision,r.kind);
          r.decision_raw??=canonical.decision_raw;
          r.decision=canonical.decision;
        }catch{return fail('登记判断不在允许范围内');}
      }
      if(r.kind==='note_check'&&r.from_page==='D17'&&r.decision_raw){
        const raw=r.decision_raw;
        const valid=['有误','未见错误','不适用','未填全','存疑','成立','不成立'];
        if(!valid.includes(raw)||(DECISIONS.note_check.includes(raw)?raw:noteDecision(raw))!==(r.decision??null))
          return fail('核注原判断与通用判断不符');
      }
    }
    const para=r=>hasText(r,'para_id','text')&&['function','function2','answers','author_summary'].every(k=>r[k]==null||typeof r[k]==='string');
    const err=r=>hasText(r,'before','after','error_id');
    const form=v=>obj(v)&&Object.values(v).every(x=>typeof x==='string');
    const a=state.D05||{},b=state.D06||{},c=state.D07||{},d=state.D08||{},e=state.D09||{};
    if(!rows(j.paragraphs||[],para)||(a.paras!=null&&!rows(a.paras,para))||
      ('drafts' in a&&!rows(a.drafts,r=>hasText(r,'id')&&rows(r.rows,para)))||
      ('rules' in a&&!obj(a.rules))||('cid' in a&&!['D2A','D2B'].includes(a.cid))||
      ('overlap' in a&&(!Number.isFinite(a.overlap)||a.overlap<=0||a.overlap>1)))return fail('段落或规则格式不符');
    if((b.rows!=null&&(!rows(b.rows,r=>hasText(r,'reg_id','content')&&(!r.decision||['采纳','修正','舍弃'].includes(r.decision)))||!b.rows.length))||
      ('score' in b&&!obj(b.score))||('draft' in b&&typeof b.draft!=='string')||('target' in b&&typeof b.target!=='string'))return fail('诊断记录格式不符');
    if(('form' in c&&!form(c.form))||('findings' in c&&!rows(c.findings,r=>hasText(r,'run_id','finding_text')&&(!r.decision||['成立','不成立','存疑'].includes(r.decision)))))return fail('发现记录格式不符');
    if(c.trace!=null&&(!obj(c.trace)||!hasText(c.trace,'id')||!['real','reviewed','practice'].includes(c.trace.src)||
       !Number.isSafeInteger(c.trace.index)||c.trace.index<0))return fail('回查对象格式不符');
    const ids=['A-1','A-2','A-3','B-1','B-2','B-3'];
    if((d.grid!=null&&(!obj(d.grid)||Object.keys(d.grid).length!==6||!ids.every(k=>Array.isArray(d.grid[k])&&d.grid[k].every(x=>['E1','E2','E3'].includes(x)))))||
      ('src' in d&&!['real','reviewed','toy','practice'].includes(d.src))||('truth' in d&&!['real','implant'].includes(d.truth)))return fail('试算表格式不符');
    const material=r=>(!('form' in r)||form(r.form))&&(!('implants' in r)||rows(r.implants,err))&&(!('src' in r)||['jia','li','own'].includes(r.src));
    if(!material(e)||('saved' in e&&!rows(e.saved,r=>material(r)&&hasText(r,'src')&&form(r.form)&&rows(r.implants,err))))return fail('植入副本格式不符');
    // 第三节先核嵌套行和预览段，整包通过才允许替换。
    for(const id of ['D10','D11','D12','D13','D14']){
      if(id in state&&!obj(state[id]))return fail(id+' 页内记录格式不符');
      const page=state[id]||{};
      if(('sample' in page&&!obj(page.sample))||('provider' in page&&!['deepseek','kimi'].includes(page.provider)))return fail('回答选项不符');
    }
    const intent=state.D10||{},style=state.D11||{},ledger=state.D12||{},word=state.D13||{},three=state.D14||{};
    const edit=r=>hasText(r,'before','after')&&['string','number'].includes(typeof r.edit_id)&&
      ['removed','added','reason'].every(k=>r[k]==null||typeof r[k]==='string')&&
      (r.decision==null||['accept','reject','modify',''].includes(r.decision));
    const required=r=>edit(r)&&obj(r.proposer)&&typeof r.proposer.kind==='string';
    if(!rows(j.edits||[],edit)||(intent.example!=null&&(!rows(intent.example,required)||!intent.example.length))||
      (intent.edits!=null&&!rows(intent.edits,edit))||('trial' in intent&&(!obj(intent.trial)||Object.values(intent.trial).some(x=>!obj(x)||!obj(x.row)||!edit(x.row)))))return fail('修改记录格式不符');
    const statuses=['候选','归纳认可','直接要求','原段认可'];
    if(!rows(j.ledger||[],r=>hasText(r,'entry_id','preference')&&statuses.includes(r.status))||
      ('pick' in ledger&&!obj(ledger.pick))||(ledger.form!=null&&(!form(ledger.form)||!hasText(ledger.form,'preference')||!statuses.includes(ledger.form.status)))||
      ('cid' in ledger&&!['S1','S3'].includes(ledger.cid)))return fail('账本格式不符');
    if(['own','ownRev','paste','run'].some(k=>k in style&&typeof style[k]!=='string')||
      ['marks','nr','off'].some(k=>k in style&&!obj(style[k]))||
      ('cid' in style&&!['S1','S2','S1J'].includes(style.cid))||
      ('rules' in style&&(!rows(style.rules,r=>hasText(r,'name','rule_id','pattern')&&
        (r.kind==='wordlist'||r.kind==='regex'&&r.rule_id==='R3'&&r.pattern==='[^。！？；]*的[^。！？；]*的[^。！？；]*的[^。！？；]*'))||!style.rules.length))||
      ('ex' in style&&(!obj(style.ex)||!['y3','y2','y'].every(k=>obj(style.ex[k])&&['a','b'].every(f=>['number','string'].includes(typeof style.ex[k][f]))))))return fail('文风计数格式不符');
    if((word.rows!=null&&!rows(word.rows,required))||('side' in three&&!['a','b'].includes(three.side))||
      (three.rows!=null&&(!obj(three.rows)||['a','b'].some(k=>three.rows[k]!=null&&!rows(three.rows[k],edit)))))return fail('旧修订格式不符');
    for(const page of [word,three]){
      if(('positions' in page&&!obj(page.positions))||('docs' in page&&!obj(page.docs)))return fail('修订索引格式不符');
      for(const [key,doc] of Object.entries(page.docs||{})){
        const dual=page===three;
        if(!(dual?['a','b']:['word']).includes(key)||!obj(doc)||typeof doc.name!=='string'||
           !rows(doc.rows,r=>required(r)&&(!dual||hasText(r,'local','reason')&&
           !(r.intention==='meaning-changed'&&['accept','modify'].includes(r.decision)&&!r.reason.trim())))||!doc.rows.length||
           !rows(doc.view,p=>Number.isInteger(p.index)&&rows(p.segs,x=>hasText(x,'text')&&[null,'ins','del'].includes(x.type))))return fail('修订、预览或理由不完整');
      }
    }
    // D15–D19 旧记录容许未填字段。恢复前检查每个会参与读表、计算或显示的嵌套对象。
    for(const id of ['D15','D16','D17','D18','D19']){
      if(id in state&&!obj(state[id]))return fail(id+' 页内记录格式不符');
      if(state[id]&&'tab' in state[id]&&(!Number.isInteger(state[id].tab)||state[id].tab<0))return fail('页签序号无效');
    }
    const ft=state.D15||{},cit=state.D16||{},check=state.D17||{},end=state.D18||{},methods=state.D19||{};
    const bool=(o,...ks)=>ks.every(k=>!(k in o)||typeof o[k]==='boolean');
    if(('breakAfter' in ft&&(!Number.isInteger(ft.breakAfter)||ft.breakAfter<1||ft.breakAfter>7))||
       ('style' in ft&&!['ibid','short'].includes(ft.style))||!bool(ft,'restart','inspect'))return fail('分页设置错误');
    if(('marks' in cit&&(!obj(cit.marks)||Object.values(cit.marks).some(x=>x!=null&&!['','存在','不存在','著录有误'].includes(x))))||
      !bool(cit,'own')||['ownBib','ownNotes'].some(k=>k in cit&&typeof cit[k]!=='string')||
      ('links' in cit&&!form(cit.links))||(cit.bib!=null&&(!rows(cit.bib,r=>hasText(r,'ref_id','text')&&/^[BN]\d+′?$/.test(r.ref_id))||
       new Set(cit.bib.map(r=>r.ref_id)).size!==cit.bib.length)))return fail('目录行或对应关系不符');
    if(('rows' in check&&(!obj(check.rows)||Object.entries(check.rows).some(([id,r])=>
      !/^[1-8]$/.test(id)||!form(r)||Object.entries(r).some(([k,v])=>k!=='reason'&&
      (!['page_ok','quote_ok','para_ok','transfer'].includes(k)||!['','对','有误','存疑','—'].includes(v))))))||
      ('positions' in check&&!form(check.positions))||('src' in check&&!['mao-history','mao-conclusion','guo-2002','liu-2005','huang'].includes(check.src))||
      ('page' in check&&!/^\d*$/.test(String(check.page)))||(check.t0!=null&&!Number.isSafeInteger(check.t0)))return fail('核注行或原页不符');
    const declaration=x=>obj(x)&&bool(x,'unused','confirmed')&&(x.web_search==null||typeof x.web_search==='boolean')&&
      (!('attachments' in x)||rows(x.attachments,r=>hasText(r,'label')))&&
      (!('checks' in x)||Array.isArray(x.checks)&&x.checks.every(s=>typeof s==='string'))&&
      ['tool','developer','version','mode','reasoning','dates','stage','purpose','prompts_summary','products','handling','verification','attachmentName'].every(k=>x[k]==null||typeof x[k]==='string')&&
      (x.temperature==null||['string','number'].includes(typeof x.temperature));
    if(('decl' in end&&!declaration(end.decl))||(j.declaration!=null&&!declaration(j.declaration)))return fail('声明记录不符');
    if((methods.open!=null&&(typeof methods.open!=='string'||!/^[0-4]\|[0-3]$/.test(methods.open)))||
      ('mine' in methods&&(!form(methods.mine)||!hasText(methods.mine,'sources_in_hand','note_count','page_systems','problem')||
      !['','yes','no','partial'].includes(methods.mine.sources_in_hand)||
      (methods.mine.problem&&!Object.hasOwn(PROBLEM_STEP,methods.mine.problem)))))return fail('材料条件错误');
    const rec = emptyThrough();
    for (const k of THROUGH_KEYS) rec[k] = j[k] || [];
    rec.declaration = j.declaration || null; rec.page_state = j.page_state || {};
    rec.runs = rec.runs.map((r) => (r.mode === 'replay' || r.mode === 'pending' ? r : { ...r, origin_mode: r.origin_mode || r.mode, mode: 'replay' }));
    return { ok: true, record: rec };
  }

  const api = {
    // 第十周移入
    hasCJK, KYUJITAI, tokenize, normalizeUnits, units, SequenceMatcher, lcsTable, lcsBacktrack, lcsOpcodes, align, toTEI,
    splitPages, quoteUnits, quoteCheck, QUOTE_STATUS_ZH, jaccard, pairwiseJaccard, findNames, findHedges, HEDGES, agreement,
    gate, fillTemplate, stripSecrets, orderRuns, pickRun, planPreclass,
    // 第十一周
    extractQuotes, borrowScan, quoteCheckAll, unzip, parseDocx, docxRevisions, noteRules, noteLabel, parseCitations,
    splitSentences, outlineRules, OVERCLAIM, recallPool, editStats, styleCount, styleDiff, excessWord,
    normalizeDecision, registerSummary, DECISIONS, ledgerSelectable, ledgerSnippet, checkedNotes, registerDecision, tableCSV, buildDeclaration, copyText, bibCrossCheck,
    emptyThrough, exportThrough, importThrough, THROUGH_KEYS, checkKeys, runQueue,
    // 第十一周第二批
    applyImplants, pagedSentences, speakerRules, consistency, revisionView, previewSegs, boundsCheck, BOUND_HEDGES, charDiff, sampleDiff, labelAgreement,
    STEPS, PROBLEM_STEP, recommendSteps, gridToFindings,
    IMPLEMENTED: true,
  };
  root.W11Lib = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
