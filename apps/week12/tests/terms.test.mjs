// 词表与首次看见检查｜候选，未经教师确认｜2026-12-02，第一步
// 运行：cd apps/week12 && node --test tests/
// 三处一致的逐字比对需要课程材料文件夹里的讲义与扩充部分：设环境变量 W12_LECTURE、W12_EXT 指向两份 typ；未设时跳过并说明。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkFirstSeen, checkSync, extractLecture, extractJia0, buildTerms } from '../lib/terms-core.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const docs = path.resolve(here, '../../../docs/week12');
const load = (n) => JSON.parse(fs.readFileSync(path.join(docs, n), 'utf8'));
const terms = load('terms.json').terms;
const pageMap = load('page-map.json');
const clone = (x) => JSON.parse(JSON.stringify(x));

test('首次看见：现行词表与页表通过；A 级原子 44 个全部有锚点', () => {
  const r = checkFirstSeen(terms, pageMap);
  assert.deepEqual(r.errors, []);
  assert.equal(terms.reduce((n, t) => n + t.a_atoms.length, 0), 44);
});

test('首次看见：故意删去"钩子"唯一的锚点，检查报错并点名', () => {
  const pm = clone(pageMap);
  const d08 = pm.find((p) => p.id === 'D08');
  d08.term_anchors = d08.term_anchors.filter((a) => a.atom !== '钩子');
  const r = checkFirstSeen(terms, pm);
  assert.ok(r.errors.some((e) => e.includes('"钩子"没有任何演示锚点')), r.errors.join('\n'));
});

test('首次看见：删去"分支"程序义的锚点（D13），报"义项没有锚点"', () => {
  const pm = clone(pageMap);
  const d13 = pm.find((p) => p.id === 'D13');
  d13.term_anchors = d13.term_anchors.filter((a) => !(a.atom === '分支' && a.sense === '程序'));
  const r = checkFirstSeen(terms, pm);
  assert.ok(r.errors.some((e) => e.includes('"分支"的义项"程序"没有锚点')), r.errors.join('\n'));
});

test('页表：并入页保留旧编号（D23→D03、D26→D08），导航与锚点可沿用', () => {
  assert.ok(pageMap.find((p) => p.id === 'D03').aliases.includes('D23'));
  assert.ok(pageMap.find((p) => p.id === 'D08').aliases.includes('D26'));
  assert.equal(pageMap.length, 28);
  assert.equal(pageMap.find((p) => p.layout === 'through')?.id, 'D29');
});

test('同词异义：八组都挂上两义；"编译""环境"的第二义标为本讲不用', () => {
  const S = Object.fromEntries(terms.filter((t) => t.senses).flatMap((t) => t.senses.map((s) => [`${s.atom}/${s.sense_id}`, s.used])));
  for (const a of ['仓库', '分支', '推送', '运行时', '依赖', '覆盖', '编译', '环境']) assert.equal(Object.keys(S).filter((k) => k.startsWith(a + '/')).length, 2, a);
  assert.equal(S['编译/编辑汇集'], false); assert.equal(S['环境/日常'], false);
});

const L = process.env.W12_LECTURE; const E = process.env.W12_EXT;
test('三处一致：terms.json 的讲义小字与甲〇释义，与当前讲义、扩充部分逐字相同', { skip: !(L && E) && '未设 W12_LECTURE／W12_EXT（讲义与扩充部分在课程材料文件夹）' }, () => {
  const lecture = extractLecture(fs.readFileSync(L, 'utf8'));
  const jia0 = extractJia0(fs.readFileSync(E, 'utf8'));
  assert.equal(lecture.length, 153); assert.equal(jia0.length, 65);   // 12-03 甲〇八加"接口"
  assert.deepEqual(checkSync(terms, lecture, jia0), []);
  // 改动讲义中一条小字，比对就要报出来
  const changed = lecture.map((w) => (w.word === '锁文件' ? { ...w, gloss_short: w.gloss_short + '（改）' } : w));
  assert.ok(checkSync(terms, changed, jia0).some((e) => e.includes('锁文件')));
  // 重新生成与现存 terms.json 完全一致
  const rebuilt = buildTerms({ lecture, jia0, manual: load('terms-manual.json'), pageMap });
  assert.deepEqual(rebuilt, terms);
});
