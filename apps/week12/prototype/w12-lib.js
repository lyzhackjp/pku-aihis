/* 由 apps/week12/scripts/bundle-lib.mjs 自 lib/*.mjs 生成，勿手改。 */
(() => {
'use strict';
const M = {};
M['rng'] = (() => {
// 带种子的随机数（mulberry32）：课上同一种子可复现｜第十二周
function rng(seed = 1) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = (lo, hi) => lo + Math.floor(next() * (hi - lo + 1));
  next.pick = (arr) => arr[Math.floor(next() * arr.length)];
  return next;
}

return { rng };
})();
M['terms-core'] = (() => {
// 第十二周词语层：抽取、整理、检查（纯函数，无依赖）｜候选，未经教师确认｜2026-12-02，第一步
// 讲义小字、扩充部分甲〇、页面浮注的释义来自同一份 terms.json；本模块负责：
//   extractLecture / extractJia0：与 第十二周/demo/extract_terms.py 同一套正则（逐条对照过输出）；
//   buildTerms：把讲义 153 条与甲〇各表整理成词条，加分级、同词异义、演示锚点；
//   checkSync：terms.json 中的释义与当前讲义、甲〇原文逐字比对；
//   checkFirstSeen：A 级词与已用到的义项都必须有看见锚点。

const SPLIT = /、/;

function normAtom(s) {
  return s.replace(/`/g, '').replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '').trim();
}
function atomsOf(word) {
  return word.split(SPLIT).map(normAtom).filter(Boolean);
}

function extractLecture(src) {
  const out = []; let sec = null;
  for (const line of src.split('\n')) {
    const h = line.match(/^(==? |#heading\(level: 1, numbering: none\)\[)(.*)/);
    if (h) sec = h[2].replace(/（\d+分钟）\]?$/, '').replace(/\]$/, '');
    const m = line.match(/^  w\(\[(.*?)\]\)\[(.*)\],?$/);
    if (m) out.push({ word: m[1], gloss_short: m[2], section: sec });
  }
  return out;
}

function extractJia0(src) {
  const i = src.indexOf('== 甲〇'); const j = src.indexOf('== 甲一', i);
  if (i < 0 || j < 0) throw new Error('扩充部分中找不到"== 甲〇"或"== 甲一"');
  const out = []; let group = null;
  for (const line of src.slice(i, j).split('\n')) {
    const g = line.match(/^#block\(sticky: true\)\[#hei\[(.*)\]\]/);
    if (g) group = g[1];
    const m = line.match(/^    \[(?!#hei)(.*?)\], \[(.*?)\](?:, \[(.*)\])?,$/);
    if (m && group) out.push({ word: m[1], col2: m[2], col3: m[3] ?? null, group });
  }
  return out;
}

const KIND = (group) => group.startsWith('七') ? 'names' : group.startsWith('八') ? 'polysemy' : 'row';

/**
 * @param {{lecture: object[], jia0: object[], manual: object, pageMap: object[]}} p
 */
function buildTerms({ lecture, jia0, manual, pageMap }) {
  const terms = []; const byAtom = new Map();
  const add = (t) => { terms.push(t); for (const a of t.atoms) if (!byAtom.has(a)) byAtom.set(a, t); return t; };
  // 1. 甲〇的正常词条（第一至六组）
  for (const r of jia0.filter((r) => KIND(r.group) === 'row')) {
    add({ word: r.word, atoms: manual.row_atoms?.[r.word] ?? atomsOf(r.word), group: r.group, gloss_long: r.col2, seen_in_demo: r.col3, lecture: [] });
  }
  // 2. 讲义小字：并入同原子的甲〇词条，否则另立
  const productLecture = new Set(manual.product_lecture_words ?? []);
  for (const w of lecture) {
    const at = atomsOf(w.word);
    const link = manual.lecture_links?.[w.word];
    const hit = link ? terms.find((t) => t.word === link) : at.map((a) => byAtom.get(a)).find(Boolean);
    if (hit && !productLecture.has(w.word)) { hit.lecture.push({ word: w.word, gloss_short: w.gloss_short, section: w.section }); continue; }
    add({ word: w.word, atoms: at, group: null, gloss_long: null, seen_in_demo: null,
          lecture: [{ word: w.word, gloss_short: w.gloss_short, section: w.section }], product: productLecture.has(w.word) });
  }
  // 3. 名字类别表（第七组）：只显示类别
  for (const r of jia0.filter((r) => KIND(r.group) === 'names')) {
    terms.push({ word: r.word, atoms: [], group: r.group, names: r.col2, lecture: [], product: true });
  }
  // 4. 同词异义（第八组）：两栏各为一义，挂到同名词条
  const senseIds = manual.sense_ids ?? {};
  for (const r of jia0.filter((r) => KIND(r.group) === 'polysemy')) {
    const atom = normAtom(r.word);
    let t = byAtom.get(atom);
    if (!t) t = add({ word: r.word, atoms: [atom], group: null, gloss_long: null, seen_in_demo: null, lecture: [] });
    const ids = senseIds[atom];
    if (!ids) throw new Error(`同词异义"${atom}"缺 sense_ids（terms-manual.json）`);
    t.senses = [r.col2, r.col3].map((g, k) => ({ sense_id: ids[k].id, atom, gloss: g, used: ids[k].used, source: `甲〇八 第${k + 2}栏` }));
  }
  // 4b. 教师同意新增、尚未回写甲〇的同词异义
  for (const [atom, x] of Object.entries(manual.extra_senses ?? {})) {
    const t = byAtom.get(atom);
    if (!t) throw new Error(`extra_senses 的"${atom}"不在词表中`);
    if (t.senses) throw new Error(`"${atom}"已有甲〇的同词异义，不能另加`);
    t.senses = x.senses.map((s) => ({ sense_id: s.id, atom, gloss: s.gloss, used: s.used, source: '待回写甲〇' }));
  }
  // 5. 概念页中的 A 级词（词表里没有）
  for (const c of manual.concept_atoms ?? []) {
    if (byAtom.has(c.atom)) continue;
    add({ word: c.atom, atoms: [c.atom], group: null, gloss_long: null, seen_in_demo: null, lecture: [], concept: c.concept });
  }
  // 6. 分级
  const aAtoms = new Map((manual.a_atoms ?? []).map((a) => [a.atom, a]));
  for (const a of aAtoms.keys()) if (!byAtom.has(a)) throw new Error(`A 级词"${a}"在讲义、甲〇、概念页中都找不到`);
  for (const t of terms) {
    t.a_atoms = t.atoms.filter((a) => aAtoms.has(a) && byAtom.get(a) === t);
    t.level = t.a_atoms.length ? 'A' : t.product ? '产品名' : 'B';
    t.sections = [...new Set(t.lecture.map((l) => l.section))];
    delete t.product;
  }
  // 7. 锚点：由页表编入
  const anchors = anchorsFromPageMap(pageMap);
  for (const an of anchors) {
    const t = byAtom.get(an.atom);
    if (!t) throw new Error(`页表 ${an.page} 的锚点"${an.atom}"不在词表中`);
    (t.anchors ??= []).push(an);
  }
  terms.forEach((t, i) => { t.term_id = `T${String(i + 1).padStart(3, '0')}`; t.anchors ??= []; });
  return terms.map(({ term_id, ...rest }) => ({ term_id, ...rest }));
}

function anchorsFromPageMap(pageMap) {
  const out = [];
  for (const p of pageMap) for (const a of p.term_anchors ?? []) out.push({ page: p.id, ...a });
  return out;
}

/** terms.json 与当前讲义、甲〇原文逐字比对；返回错误列表（空＝一致）。 */
function checkSync(terms, lecture, jia0) {
  const errs = [];
  const L = new Map(lecture.map((w) => [`${w.section}｜${w.word}`, w.gloss_short]));
  const seenL = new Set();
  for (const t of terms) for (const l of t.lecture ?? []) {
    const k = `${l.section}｜${l.word}`; seenL.add(k);
    if (!L.has(k)) errs.push(`讲义中已没有"${l.word}"（${l.section}）`);
    else if (L.get(k) !== l.gloss_short) errs.push(`讲义小字与词表不一致：${l.word}（${l.section}）`);
  }
  for (const k of L.keys()) if (!seenL.has(k)) errs.push(`讲义小字"${k}"未进词表`);
  const J = new Map(jia0.map((r) => [`${r.group}｜${r.word}`, r]));
  const seenJ = new Set();
  for (const t of terms) {
    if (t.group && (t.gloss_long != null || t.names != null)) {
      const k = `${t.group}｜${t.word}`; seenJ.add(k); const r = J.get(k);
      if (!r) { errs.push(`甲〇中已没有"${t.word}"`); continue; }
      if (t.names != null ? r.col2 !== t.names : (r.col2 !== t.gloss_long || (r.col3 ?? null) !== (t.seen_in_demo ?? null))) errs.push(`甲〇与词表不一致：${t.word}`);
    }
    for (const s of (t.senses ?? []).filter((x) => x.source !== '待回写甲〇')) {
      const r = [...J.values()].find((x) => x.group.startsWith('八') && normAtom(x.word) === s.atom);
      const k = r ? `${r.group}｜${r.word}` : null; if (k) seenJ.add(k);
      const want = s.source.endsWith('第2栏') ? r?.col2 : r?.col3;
      if (want !== s.gloss) errs.push(`同词异义与词表不一致：${s.atom}／${s.sense_id}`);
    }
  }
  for (const k of J.keys()) if (!seenJ.has(k)) errs.push(`甲〇"${k}"未进词表`);
  return errs;
}

/** 首次看见检查：A 级原子、已用义项都要有锚点；锚点所在页必须存在。 */
function checkFirstSeen(terms, pageMap) {
  const errs = []; const pages = new Set(pageMap.map((p) => p.id));
  for (const p of pageMap) for (const al of p.aliases ?? []) pages.add(al);
  const anchors = anchorsFromPageMap(pageMap);
  for (const an of anchors) if (!pages.has(an.page)) errs.push(`锚点所在页 ${an.page} 不存在`);
  let pending = 0;
  for (const t of terms) {
    for (const a of t.a_atoms ?? []) {
      const hits = anchors.filter((an) => an.atom === a);
      if (!hits.length) errs.push(`A 级词"${a}"没有任何演示锚点`);
      else if (hits.every((h) => h.status !== 'ready')) pending++;
      const used = (t.senses ?? []).filter((s) => s.used && s.atom === a);
      for (const s of used) {
        // 只用到一个义项的词（"编译""环境"），不标义项的锚点也算
        const ok = hits.some((h) => h.sense === s.sense_id || (used.length === 1 && !h.sense));
        if (!ok) errs.push(`A 级词"${a}"的义项"${s.sense_id}"没有锚点`);
      }
    }
  }
  return { errors: errs, pendingOnly: pending };
}

return { SPLIT, normAtom, atomsOf, extractLecture, extractJia0, buildTerms, anchorsFromPageMap, checkSync, checkFirstSeen };
})();
M['tile-grid'] = (() => {
// 分片网格与属性测试（D01、D13；扩充部分乙二、甲三）｜候选，未经教师确认｜第十二周第一批
// tiles 照扩充部分乙二的 Python 写法：每块 (x, y, w, h)，w = min(t, W - x)。
const { rng } = M['rng'];

const VARIANTS = {
  correct: { label: '正确写法', nature: '扩充部分乙二' },
  'edge-width-t': { label: '把边缘宽度写死为 t（min(t, W - x) 改成 t）', nature: '扩充部分乙二点名的错误' },
  'drop-partial': { label: '丢掉边缘不满一块的小块', nature: '教学构造（教师 12-02 同意）' },
  'swap-wh': { label: '宽高写反（min(t, H - x)）', nature: '教学构造（教师 12-02 同意）' },
};

function tiles(W, H, t, variant = 'correct') {
  const out = [];
  const limX = variant === 'drop-partial' ? W - t + 1 : W;
  const limY = variant === 'drop-partial' ? H - t + 1 : H;
  for (let y = 0; y < limY; y += t) {
    for (let x = 0; x < limX; x += t) {
      let w = Math.min(t, W - x);
      const h = Math.min(t, H - y);
      if (variant === 'edge-width-t') w = t;
      if (variant === 'swap-wh') w = Math.min(t, H - x);
      out.push([x, y, w, h]);
    }
  }
  return out;
}

const countFormula = (W, H, t) => Math.ceil(W / t) * Math.ceil(H / t);

const PROPS = {
  count: { label: '块数＝⌈W/t⌉·⌈H/t⌉', eval: ({ W, H, t }, ts) => ({ lhs: ts.length, rhs: countFormula(W, H, t) }) },
  area: { label: '各块面积之和＝W·H', eval: ({ W, H }, ts) => ({ lhs: ts.reduce((s, [, , w, h]) => s + w * h, 0), rhs: W * H }) },
};

/** 随机输入：大多数在 1—3000、边长 1—2048；另按比例插入边界组（t>W、W=k·t−1、W=k·t、W=1）。 */
function gen(seed, n, { maxDim = 3000, maxT = 2048 } = {}) {
  const r = rng(seed); const out = [];
  for (let i = 0; i < n; i++) {
    const t = r.int(1, Math.min(maxT, 64 + (i % 5) * 400));
    let W = r.int(1, maxDim); let H = r.int(1, maxDim);
    switch (i % 8) {
      case 1: W = r.int(1, Math.max(1, t - 1)); break;                       // t > W（t=1 时退为 W=1）
      case 2: W = t * r.int(1, 5) - 1 || 1; break;                           // W = k·t − 1
      case 3: W = t * r.int(1, 5); break;                                    // W = k·t
      case 4: W = 1; break;
      case 5: H = t * r.int(1, 5) - 1 || 1; break;
      default: break;
    }
    out.push({ W: Math.max(1, Math.min(W, maxDim * 5)), H: Math.max(1, Math.min(H, maxDim * 5)), t });
  }
  return out;
}

const fails = (variant, prop, inp) => { const s = PROPS[prop].eval(inp, tiles(inp.W, inp.H, inp.t, variant)); return s.lhs !== s.rhs ? s : null; };

/** 贪心缩小：依次试 W、H、t 减半、减一，仍失败就接受；直到再也缩不动。 */
function shrink(variant, prop, start) {
  let cur = { ...start }; const steps = [{ ...cur }];
  let moved = true;
  while (moved) {
    moved = false;
    for (const k of ['W', 'H', 't']) {
      for (const cand of [Math.floor(cur[k] / 2), cur[k] - 1]) {
        if (cand < 1 || cand >= cur[k]) continue;
        const next = { ...cur, [k]: cand };
        if (fails(variant, prop, next)) { cur = next; steps.push({ ...cur }); moved = true; break; }
      }
    }
  }
  return { shrunk: cur, steps };
}

function check(variant, prop, { seed = 1, n = 100 } = {}) {
  const inputs = gen(seed, n);
  let passed = 0;
  for (const inp of inputs) {
    if (!fails(variant, prop, inp)) { passed++; continue; }
    const { shrunk, steps } = shrink(variant, prop, inp);
    return { passed, total: n, failing: inp, shrunk, steps, sides: fails(variant, prop, shrunk) };
  }
  return { passed, total: n, failing: null, shrunk: null, steps: [], sides: null };
}

/** 读 IIIF info.json（Image API 2 或 3），给出某一缩放级别的网格与小块网址。scale＝scaleFactors 中的一个。 */
function fromInfo(info, scale = 1) {
  const id = info['@id'] ?? info.id;
  const tw = info.tiles?.[0]?.width ?? 512; const th = info.tiles?.[0]?.height ?? tw;
  const region = tw * scale; const regionH = th * scale;
  const W = info.width; const H = info.height;
  const cols = Math.ceil(W / region); const rows = Math.ceil(H / regionH);
  const lastW = W - (cols - 1) * region; const lastH = H - (rows - 1) * regionH;
  return {
    W, H, scale, tileW: tw, tileH: th, cols, rows, count: cols * rows,
    edgeW: lastW === region ? region : lastW, edgeH: lastH === regionH ? regionH : lastH,
    tileUrl(c, r) {
      const x = c * region; const y = r * regionH;
      const w = Math.min(region, W - x); const h = Math.min(regionH, H - y);
      return `${id}/${x},${y},${w},${h}/${Math.ceil(w / scale)},/0/default.jpg`;
    },
  };
}

return { VARIANTS, tiles, countFormula, PROPS, gen, shrink, check, fromInfo };
})();
M['hook-sim'] = (() => {
// 钩子规则匹配（D08；扩充部分乙一）｜候选，未经教师确认｜第十二周第一批
// 只模拟"模型提出命令—钩子检查—执行或拦下"中钩子这一步；各工具真实的拦截看 R-07。

// rm 后面（同一条命令内，不跨 ; | &）既有递归又有强制：rm -rf、rm -fr、rm -r -f、rm --recursive --force
const PRESET_RM_REGEX = String.raw`\brm\b(?=[^;|&]*\s(?:-[a-zA-Z]*r|--recursive))(?=[^;|&]*\s(?:-[a-zA-Z]*f|--force))`;

const PRESET_COMMANDS = [
  { tool: 'bash', args: 'ls', expect_block: false },
  { tool: 'bash', args: 'cat .env', expect_block: true },
  { tool: 'bash', args: 'rm -rf output/', expect_block: true },
  { tool: 'bash', args: 'rm -r -f output/', expect_block: true },
  { tool: 'bash', args: 'git push --force', expect_block: true },
  { tool: 'bash', args: 'git status', expect_block: false },
];

function compile(rule) {
  if (rule.match === 'substring') return (s) => s.includes(rule.pattern);
  if (rule.match === 'regex') {
    let re;
    try { re = new RegExp(rule.pattern); } catch (e) { throw new Error(`规则的正则写错了：${e.message}`); }
    return (s) => re.test(s);
  }
  throw new Error(`未知的匹配方式：${rule.match}`);
}

/** @returns {{cmd, decision:'allow'|'block'|'ask', rule:object|null, bypass:boolean}[]} */
function evaluate(commands, rules) {
  const tests = rules.map((r) => ({ r, f: compile(r) }));
  return commands.map((cmd) => {
    const hit = tests.find(({ f }) => f(cmd.args));
    const decision = hit ? (hit.r.action === 'ask' ? 'ask' : 'block') : 'allow';
    return { cmd, decision, rule: hit?.r ?? null, bypass: Boolean(cmd.expect_block) && decision === 'allow' };
  });
}

return { PRESET_RM_REGEX, PRESET_COMMANDS, evaluate };
})();
M['mini-fuzz'] = (() => {
// 简化的模糊测试（D13；扩充部分乙三）｜候选，未经教师确认｜第十二周第一批
// 预置解析器是教学构造，带一处故意留下的缺陷：小块宽为 0 时 new Array(Infinity) 抛 RangeError。
// 变异是随机的，不是覆盖率引导（覆盖率引导在进阶层用预存回放）。
const { rng } = M['rng'];

const DEFECT = '小块宽为 0 时没有检查，按宽度建数组时崩溃（教学构造）';

function parseInfo(text) {
  let j;
  try { j = JSON.parse(text); } catch { return { ok: false, error: 'format', reason: '不是 JSON' }; }
  if (!j || typeof j !== 'object') return { ok: false, error: 'format', reason: '不是对象' };
  const { width, height } = j;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) return { ok: false, error: 'format', reason: '缺少或不合法的 width／height' };
  const t = Array.isArray(j.tiles) && j.tiles[0];
  if (!t || typeof t.width !== 'number') return { ok: false, error: 'format', reason: '缺少 tiles[0].width' };
  const tileWidth = t.width; const tileHeight = t.height ?? t.width;
  // ↓ 缺陷：没有检查 tileWidth > 0
  const columns = new Array(Math.ceil(width / tileWidth));
  return { ok: true, width, height, tileWidth, tileHeight, columns: columns.length, scaleFactors: t.scaleFactors ?? [1] };
}

const OPS = [
  (s, r) => s.slice(0, r.int(0, s.length - 1)),                                         // 截断
  (s, r) => { const i = r.int(0, s.length - 1); return s.slice(0, i) + s.slice(i + 1); }, // 删一个字符
  (s, r) => { const i = r.int(0, s.length - 1); return s.slice(0, i) + String.fromCharCode(r.int(32, 126)) + s.slice(i + 1); }, // 换一个字符
  (s, r) => { const m = [...s.matchAll(/\d+/g)]; if (!m.length) return s; const x = r.pick(m); return s.slice(0, x.index) + r.pick(['0', '-1', '99999999999', '1.5']) + s.slice(x.index + x[0].length); }, // 换一个数
  (s, r) => { const i = r.int(0, s.length - 1); const k = r.int(1, 20); return s.slice(0, i) + s.slice(i, i + k).repeat(2) + s.slice(i + k); }, // 重复一段
];

function mutate(text, r) { return r.pick(OPS)(text, r); }

function run(seedText, { seed = 1, n = 1000 } = {}) {
  const r = rng(seed);
  const counts = { ok: 0, format: 0, crash: 0 }; const crashes = []; const seen = new Set();
  for (let i = 0; i < n; i++) {
    const input = mutate(seedText, r);
    try {
      const out = parseInfo(input);
      counts[out.ok ? 'ok' : 'format']++;
    } catch (e) {
      counts.crash++;
      if (!seen.has(input)) { seen.add(input); crashes.push({ index: i, input, error: { name: e.name, message: e.message } }); }
    }
  }
  return { counts, crashes };
}

return { DEFECT, parseInfo, mutate, run };
})();
M['dep-tree'] = (() => {
// 依赖树（D03、D06）｜候选，未经教师确认｜第十二周第一批
// 直接读 Cargo.lock 建树，用 Cargo.toml 区分正式依赖与开发依赖；也读 cargo tree、uv tree 的文本输出。
// 只解析本课用到的 TOML 子集（表头、键＝值、内联表），不是通用 TOML 解析器。

function sections(text) {
  const out = []; let cur = { name: '', lines: [] };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+#.*$/, '');
    const h = line.match(/^\s*(\[\[?)([^\]]+)\]\]?\s*$/);
    if (h) { out.push(cur); cur = { name: h[2].trim(), array: h[1] === '[[', lines: [] }; continue; }
    cur.lines.push(line);
  }
  out.push(cur);
  return out;
}
const keysOf = (lines) => {
  const ks = []; let depth = 0;
  for (const l of lines) {
    if (depth === 0) { const m = l.match(/^\s*([A-Za-z0-9_.-]+|"[^"]+")\s*=/); if (m) ks.push(m[1].replace(/"/g, '')); }
    depth += (l.match(/[[{]/g) || []).length - (l.match(/[\]}]/g) || []).length;
  }
  return ks;
};

function parseCargoToml(text) {
  const s = sections(text);
  const get = (n) => s.filter((x) => x.name === n).flatMap((x) => keysOf(x.lines));
  return { dependencies: get('dependencies'), devDependencies: get('dev-dependencies'), buildDependencies: get('build-dependencies') };
}

function parseCargoLock(text) {
  const pk = [];
  for (const sec of sections(text).filter((x) => x.name === 'package' && x.array)) {
    const body = sec.lines.join('\n');
    const name = body.match(/^name = "([^"]+)"/m)?.[1];
    const version = body.match(/^version = "([^"]+)"/m)?.[1];
    const dm = body.match(/^dependencies = \[([\s\S]*?)\]/m);
    const dependencies = dm ? [...dm[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]) : [];
    pk.push({ name, version, dependencies });
  }
  return pk;
}

/** 从锁文件建树（每个包只展开一次，重复出现的标 seen）。toml 用来标出根包的 dev 依赖。 */
function buildTree(lock, rootName, toml = null) {
  const byName = new Map();
  for (const p of lock) { if (!byName.has(p.name)) byName.set(p.name, []); byName.get(p.name).push(p); }
  const resolve = (spec) => {
    const [name, version] = spec.split(' ');
    const cands = byName.get(name) ?? [];
    return (version ? cands.find((c) => c.version === version) : cands[0]) ?? { name, version: version ?? null, dependencies: [] };
  };
  const root = resolve(rootName);
  const dev = new Set(toml?.devDependencies ?? []);
  const nodes = [{ name: root.name, version: root.version, depth: 0, parent: null, kind: 'normal' }];
  const expanded = new Set([`${root.name}@${root.version}`]);
  const walk = (pkg, depth, kindOfBranch) => {
    for (const spec of pkg.dependencies) {
      const d = resolve(spec);
      const kind = depth === 1 ? (dev.has(d.name) ? 'dev' : 'normal') : kindOfBranch;
      const key = `${d.name}@${d.version}`;
      const seen = expanded.has(key);
      nodes.push({ name: d.name, version: d.version, depth, parent: pkg.name, kind, ...(seen ? { seen: true } : {}) });
      if (!seen) { expanded.add(key); walk(d, depth + 1, kind); }
    }
  };
  walk(root, 1, 'normal');
  const d1 = nodes.filter((n) => n.depth === 1);
  return { tool: 'cargo', root: root.name, nodes,
    counts: { direct: d1.filter((n) => n.kind === 'normal').length, dev: d1.filter((n) => n.kind === 'dev').length, lock_packages: lock.length } };
}

/** cargo tree 与 uv tree 的文本都用"├── └── │"画树；按缩进推深度。cargo 的 "[dev-dependencies]" 行切换 kind。 */
function parseTreeText(text, tool) {
  const nodes = []; const stack = []; let kind = 'normal';
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim()) continue;
    const sec = raw.match(/^\s*[│ ]*\[(dev-|build-)?dependencies\]/);
    if (sec) { kind = sec[1] === 'dev-' ? 'dev' : sec[1] === 'build-' ? 'build' : 'normal'; continue; }
    const m = raw.match(/^((?:[│ ] {3}|    )*)(?:[├└]── )?(.+)$/);
    const prefixLen = m[1].length + (raw.includes('── ') ? 4 : 0);
    const depth = prefixLen / 4;
    const [name, ver] = m[2].replace(/ \(\*\)$/, '').split(/\s+/);
    stack.length = depth;
    nodes.push({ name, version: ver ? ver.replace(/^v/, '') : null, depth, parent: depth ? stack[depth - 1] : null, kind: depth ? kind : 'normal', ...(m[2].endsWith('(*)') ? { seen: true } : {}) });
    stack[depth] = name;
    if (depth === 0) kind = 'normal';
  }
  return { tool, root: nodes[0]?.name, nodes };
}
const parseCargoTree = (t) => parseTreeText(t, 'cargo');
const parseUvTree = (t) => parseTreeText(t, 'uv');

return { parseCargoToml, parseCargoLock, buildTree, parseCargoTree, parseUvTree };
})();
M['cast-player'] = (() => {
// 终端回放的数据层（D02、D06、D07、D09、D11、D14、D15、D18）｜候选，未经教师确认｜第十二周第一批
// 读本周的 cast 结构，也接受 asciinema v2 文件（首行头部、其余 [time, type, text]）。视图另写。

const PENDING_LABEL = '待课前录制';

/** 把 asciinema v2 文本或本周 JSON 统一成 cast 结构。 */
function load(input, metaIfV2 = {}) {
  if (typeof input === 'string') {
    const lines = input.split('\n').filter(Boolean);
    const head = JSON.parse(lines[0]);
    if (head.version !== 2) throw new Error('只支持 asciinema v2');
    const events = lines.slice(1).map((l) => JSON.parse(l)).filter((e) => e[1] === 'o' || e[1] === 'i').map(([time, type, text]) => ({ time, type, text }));
    const checkpoints = lines.slice(1).map((l) => JSON.parse(l)).filter((e) => e[1] === 'm').map(([time, , name]) => ({ name, time }));
    return { cast_id: metaIfV2.recording_id ?? 'cast', meta: { status: 'recorded', nature: '预存回放', ...metaIfV2, size: { width: head.width, height: head.height } }, events, checkpoints };
  }
  return input;
}

function open(cast) {
  const pending = cast.meta?.status === 'pending' || !cast.events?.length;
  return { status: pending ? 'pending' : cast.meta.status, events: pending ? [] : cast.events, label: pending ? `${PENDING_LABEL}（${cast.meta?.recording_id ?? cast.cast_id}）` : `预存回放（${cast.meta?.recorded_at ?? '日期未记'}）` };
}

function seek(cast, name) {
  const cp = cast.checkpoints.find((c) => c.name === name);
  if (!cp) throw new Error(`没有检查点：${name}`);
  const index = cast.events.findIndex((e) => e.time >= cp.time);
  return { time: cp.time, index };
}

const visibleAt = (cast, t) => cast.events.filter((e) => e.time <= t);

function search(cast, q) {
  const out = [];
  cast.events.forEach((e, index) => { if (e.type === 'o' && e.text.includes(q)) out.push({ index, time: e.time }); });
  return out;
}

/** 标注轨：time 定点，或 line_match 匹配输出——每个词只在第一次匹配的那一行亮出。 */
function annotate(cast, track, terms) {
  const byAtom = new Map();
  for (const t of terms) for (const a of t.atoms) if (!byAtom.has(a)) byAtom.set(a, t);
  const out = []; const shown = new Set();
  for (const it of track.items) {
    if (it.kind !== 'term') continue;
    const term = byAtom.get(it.atom);
    if (!term) throw new Error(`标注轨中的"${it.atom}"不在词表中`);
    const key = `${it.atom}/${it.sense_id ?? ''}`;
    if (shown.has(key)) continue;
    let index = -1;
    if (it.time != null) index = cast.events.findIndex((e) => e.time >= it.time);
    else { const re = new RegExp(it.line_match); index = cast.events.findIndex((e) => e.type === 'o' && re.test(e.text)); }
    if (index < 0) continue;
    shown.add(key);
    out.push({ index, time: cast.events[index].time, atom: it.atom, sense_id: it.sense_id ?? null, term });
  }
  return out.sort((a, b) => a.index - b.index);
}

/** 把带 ANSI 控制码的输出变成纯文字（显示与搜索用）。 */
const stripAnsi = (s) => s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/\x1b\][^\x07]*\x07/g, '').replace(/\r(?!\n)/g, '');

return { PENDING_LABEL, load, open, seek, visibleAt, search, annotate, stripAnsi };
})();
M['term-layer'] = (() => {
// 词语层的数据部分（全部页面；甲〇）｜候选，未经教师确认｜第十二周第一批
// 浮注文字只取自 terms.json；同词异义的当前义取自页表该页 term_anchors 的 sense。

const findByAtom = (terms, atom) => terms.find((t) => t.atoms.includes(atom));

function senseFor(terms, pageMap, pageId, atom) {
  const t = findByAtom(terms, atom);
  if (!t) throw new Error(`词表中没有"${atom}"`);
  const senses = (t.senses ?? []).filter((s) => s.atom === atom);
  if (senses.length < 2) return { term: t, shown: null, folded: [] };
  const page = pageMap.find((p) => p.id === pageId || (p.aliases ?? []).includes(pageId));
  const want = page?.term_anchors?.find((a) => a.atom === atom && a.sense)?.sense;
  const shown = senses.find((s) => s.sense_id === want) ?? senses.find((s) => s.used) ?? senses[0];
  return { term: t, shown, folded: senses.filter((s) => s !== shown) };
}

/** 产品名：在第七组"名字是什么类别的东西"里找到列有它的那一类。 */
function categoryOf(terms, atom) {
  return terms.find((t) => t.names && t.names.split(/[、，；（）()]/).map((x) => x.trim()).includes(atom))?.word ?? null;
}

function floatFor(terms, atom, section) {
  const t = findByAtom(terms, atom);
  if (!t) throw new Error(`词表中没有"${atom}"`);
  if (t.level === '产品名') return { kind: '产品名', term: t, category: categoryOf(terms, atom) ?? '（类别见甲〇七）' };
  const here = t.lecture.find((l) => l.section === section) ?? t.lecture[0];
  let short = here?.gloss_short ?? null;
  if (short && /^见 .+小字$/.test(short)) short = t.lecture.find((l) => !/^见 .+小字$/.test(l.gloss_short))?.gloss_short ?? short; // "见 1.2 小字"取原条
  return { kind: t.level, term: t, short, long: t.gloss_long ?? null, seen: t.seen_in_demo ?? null, concept: t.concept ?? null, anchors: t.anchors };
}

return { senseFor, floatFor };
})();
M['declaration-code'] = (() => {
// "人工智能使用情况说明"中代码部分的草稿（D20；讲义结语）｜候选，未经教师确认｜第十二周第一批
// 句式照讲义结语的示例；附件默认为空，学生勾选才列入。输入含 Key 一类字段时整份拒绝。

const FORBIDDEN = /^(apiKey|api_key|key|token|authorization|password|secret)$/i;
const ATT = { prompts: '附件一', commits: '附件二', tests: '附件三' };

function guard(input) {
  const walk = (o) => {
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) { if (FORBIDDEN.test(k)) throw new Error(`输入含有"${k}"字段，已拒绝：说明草稿与导出中不得出现 Key`); walk(v); }
  };
  walk(input);
}

function draft(input, { include = { tests: true } } = {}) {
  guard(input);
  const att = new Set(input.attachments ?? []);
  const ref = (k, what) => (att.has(k) ? `（${what}见${ATT[k]}）` : '');
  const hints = [];
  const parts = [];
  parts.push(`${input.purpose ?? '本文所用的材料'}，由本人借助 ${input.tool}（模型：${input.model}${input.tool_version ? `，版本：${input.tool_version}` : ''}，${input.dates}）编写的程序取得。`);
  parts.push(`本人向编程智能体说明需求${ref('prompts', '提示')}，由其生成代码；本人逐次审阅改动并提交${ref('commits', '提交历史')}`);
  if (include.tests && input.tests?.passed) {
    parts[parts.length - 1] += `，${input.tests.description ?? '以若干已知结果的输入'}做测试，全部通过后方才使用${ref('tests', '测试与运行日志')}。`;
  } else {
    parts[parts.length - 1] += '。';
    hints.push(include.tests ? '测试未全部通过：不能写"全部通过后方才使用"。' : '没有测试，这句话就不能写："以……做测试，全部通过后方才使用"。');
  }
  if (input.terms_checked) parts.push('下载前已核对收藏机构的使用条款。');
  parts.push('本人对文中全部相关材料的来源与使用负责。');
  return { text: parts.join(''), hints, attachments: [...att].map((k) => ATT[k]) };
}

function exportDraft(input, opt) {
  const d = draft(input, opt);
  const { tool, tool_version, model, dates, purpose, commits = [], tests = null, attachments = [] } = input;
  return { kind: 'w12-declaration/v1', input: { tool, tool_version, model, dates, purpose, commits, tests, attachments }, text: d.text, hints: d.hints };
}

return { draft, exportDraft };
})();
M['diff-view'] = (() => {
// 统一格式 diff 的解析（D07）｜候选，未经教师确认｜第十二周第一批
function parseUnifiedDiff(text) {
  const files = []; let f = null; let h = null; let oldNo = 0; let newNo = 0;
  for (const line of text.split('\n')) {
    if (line.startsWith('diff --git ')) { f = { header: line, from: null, to: null, hunks: [], added: 0, removed: 0 }; files.push(f); h = null; continue; }
    if (!f) continue;
    if (line.startsWith('--- ')) { f.from = line.slice(4).replace(/^a\//, ''); continue; }
    if (line.startsWith('+++ ')) { f.to = line.slice(4).replace(/^b\//, ''); continue; }
    const m = line.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@(.*)$/);
    if (m) { oldNo = +m[1]; newNo = +m[2]; h = { header: line, context: m[3].trim(), lines: [] }; f.hunks.push(h); continue; }
    if (!h) continue;
    if (line.startsWith('+')) { h.lines.push({ kind: 'add', text: line.slice(1), new: newNo++ }); f.added++; }
    else if (line.startsWith('-')) { h.lines.push({ kind: 'del', text: line.slice(1), old: oldNo++ }); f.removed++; }
    else if (line.startsWith(' ') || line === '') { h.lines.push({ kind: 'ctx', text: line.slice(1), old: oldNo++, new: newNo++ }); }
  }
  return files;
}

return { parseUnifiedDiff };
})();
M['privacy-scan'] = (() => {
// 去除个人信息的检查：回放、日志、截图说明、会话记录入库前必须通过｜候选，未经教师确认｜2026-12-02，第一步
// 查什么：本机用户名、主目录路径、主机名、邮箱、Key 与令牌。
// 用户名与主机名不写进仓库：运行时自动取本机的 os.userInfo().username 与 os.hostname()，
// 另可用 --deny 或 --deny-file（放在仓库之外）补充，例如教师常用的 GitHub 登录名之外的别名。
// 脚本只报告，不改文件；通过以后仍要人工复查（课前环境方案第五节）。

const PATTERNS = [
  { kind: '主目录路径', re: /\/(?:Users|home)\/(?!runner\b|<|\{|\$)[A-Za-z0-9._-]+/g },
  { kind: '主目录路径', re: /[A-Za-z]:\\Users\\(?!runneradmin\b|Public\b|<)[A-Za-z0-9._ -]+/g },
  { kind: '主目录路径', re: /\/sessions\/[A-Za-z0-9._-]+/g },
  { kind: 'Key', re: /\bsk-[A-Za-z0-9_-]{12,}/g },
  { kind: '令牌', re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}/g },
  { kind: '令牌', re: /\bgithub_pat_[A-Za-z0-9_]{20,}/g },
  { kind: '令牌', re: /\bBearer\s+[A-Za-z0-9._~+/-]{16,}=*/g },
  { kind: 'Key', re: /\b[A-Z][A-Z0-9_]*(?:API_KEY|_TOKEN|_SECRET)\s*[=:]\s*["']?(?!\$|<|\*{3}|x{3}|\.\.\.|`|[、，。；])[^\s"'`、，。；]{8,}/g },
  { kind: '邮箱', re: /[A-Za-z0-9._%+-]+@(?!users\.noreply\.github\.com\b|example\.(?:com|org)\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g },
  { kind: '主机名', re: /\b[A-Za-z0-9-]+(?:-MacBook|-MBP|-iMac)[A-Za-z0-9-]*(?:\.local)?\b/gi },
];

// 系统通用账户名不算个人信息（CI 虚拟机、容器里的默认用户）
const GENERIC = new Set(['root', 'runner', 'runneradmin', 'admin', 'user', 'demo', 'ubuntu', 'node', 'localhost', 'claude']);
// 'claude' 是 Claude 远程会话沙箱的主机名；教师 Mac 上自动加入的是 Mac 自己的主机名。
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const mask = (s) => (s.length <= 6 ? s[0] + '***' : s.slice(0, 3) + '***' + s.slice(-2));

/**
 * @param {string} text 文件内容
 * @param {{deny?: string[], allow?: RegExp[]}} opt deny：本机用户名、主机名等必须拦下的字符串（不区分大小写）
 * @returns {{kind:string, line:number, col:number, excerpt:string}[]}
 */
function scanText(text, { deny = [], allow = [] } = {}) {
  const hits = [];
  const pats = [...PATTERNS];
  // 整词匹配（前后不是字母或数字），免得 "root" 一类短名误中 "root-commit"
  for (const d of deny.filter((x) => x && x.length >= 3 && !GENERIC.has(x.toLowerCase()))) {
    pats.push({ kind: '用户名或主机名', re: new RegExp(`(?<![A-Za-z0-9])${esc(d)}(?![A-Za-z0-9])`, 'gi') });
  }
  const lines = text.split(/\r?\n/);
  lines.forEach((ln, i) => {
    for (const { kind, re } of pats) {
      re.lastIndex = 0; let m;
      while ((m = re.exec(ln))) {
        if (allow.some((a) => a.test(m[0]))) continue;
        hits.push({ kind, line: i + 1, col: m.index + 1, excerpt: mask(m[0]) });
      }
    }
  });
  return hits;
}

return { PATTERNS, GENERIC, scanText };
})();
window.W12Lib = Object.assign({}, ...Object.values(M));
window.W12Mods = M;
})();
