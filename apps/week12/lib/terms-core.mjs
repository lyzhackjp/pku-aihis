// 第十二周词语层：抽取、整理、检查（纯函数，无依赖）｜候选，未经教师确认｜2026-12-02，第一步
// 讲义小字、扩充部分甲〇、页面浮注的释义来自同一份 terms.json；本模块负责：
//   extractLecture / extractJia0：与 第十二周/demo/extract_terms.py 同一套正则（逐条对照过输出）；
//   buildTerms：把讲义 153 条与甲〇各表整理成词条，加分级、同词异义、演示锚点；
//   checkSync：terms.json 中的释义与当前讲义、甲〇原文逐字比对；
//   checkFirstSeen：A 级词与已用到的义项都必须有看见锚点。

export const SPLIT = /、/;

export function normAtom(s) {
  return s.replace(/`/g, '').replace(/（[^）]*）/g, '').replace(/\([^)]*\)/g, '').trim();
}
export function atomsOf(word) {
  return word.split(SPLIT).map(normAtom).filter(Boolean);
}

export function extractLecture(src) {
  const out = []; let sec = null;
  for (const line of src.split('\n')) {
    const h = line.match(/^(==? |#heading\(level: 1, numbering: none\)\[)(.*)/);
    if (h) sec = h[2].replace(/（\d+分钟）\]?$/, '').replace(/\]$/, '');
    const m = line.match(/^  w\(\[(.*?)\]\)\[(.*)\],?$/);
    if (m) out.push({ word: m[1], gloss_short: m[2], section: sec });
  }
  return out;
}

export function extractJia0(src) {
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
export function buildTerms({ lecture, jia0, manual, pageMap }) {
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

export function anchorsFromPageMap(pageMap) {
  const out = [];
  for (const p of pageMap) for (const a of p.term_anchors ?? []) out.push({ page: p.id, ...a });
  return out;
}

/** terms.json 与当前讲义、甲〇原文逐字比对；返回错误列表（空＝一致）。 */
export function checkSync(terms, lecture, jia0) {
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
export function checkFirstSeen(terms, pageMap) {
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
