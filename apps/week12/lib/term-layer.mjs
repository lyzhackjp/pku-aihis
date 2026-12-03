// 词语层的数据部分（全部页面；甲〇）｜候选，未经教师确认｜第十二周第一批
// 浮注文字只取自 terms.json；同词异义的当前义取自页表该页 term_anchors 的 sense。

const findByAtom = (terms, atom) => terms.find((t) => t.atoms.includes(atom));

export function senseFor(terms, pageMap, pageId, atom) {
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

export function floatFor(terms, atom, section) {
  const t = findByAtom(terms, atom);
  if (!t) throw new Error(`词表中没有"${atom}"`);
  if (t.level === '产品名') return { kind: '产品名', term: t, category: categoryOf(terms, atom) ?? '（类别见甲〇七）' };
  const here = t.lecture.find((l) => l.section === section) ?? t.lecture[0];
  let short = here?.gloss_short ?? null;
  if (short && /^见 .+小字$/.test(short)) short = t.lecture.find((l) => !/^见 .+小字$/.test(l.gloss_short))?.gloss_short ?? short; // "见 1.2 小字"取原条
  return { kind: t.level, term: t, short, long: t.gloss_long ?? null, seen: t.seen_in_demo ?? null, concept: t.concept ?? null, anchors: t.anchors };
}
