#!/usr/bin/env node
// 由讲义、扩充部分甲〇、terms-manual.json、页表生成 docs/week12/terms.json，并做三处一致与首次看见检查。
// 候选，未经教师确认｜2026-12-02，第一步
// 用法（在仓库根目录）：
//   node apps/week12/scripts/build-terms.mjs --lecture <讲义.typ> --ext <讲义附录_扩充部分.typ> [--write]
//   不加 --write：只比对，terms.json 与现稿不同、或任一检查失败时退出码为 1。
// 讲义与扩充部分在课程材料文件夹，不进本仓库；路径由参数给出，不写死。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractLecture, extractJia0, buildTerms, checkSync, checkFirstSeen } from '../lib/terms-core.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const docs = path.resolve(here, '../../../docs/week12');
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const lecturePath = arg('--lecture'); const extPath = arg('--ext');
if (!lecturePath || !extPath) { console.error('需要 --lecture 与 --ext'); process.exit(2); }

const lecture = extractLecture(fs.readFileSync(lecturePath, 'utf8'));
const jia0 = extractJia0(fs.readFileSync(extPath, 'utf8'));
const manual = JSON.parse(fs.readFileSync(path.join(docs, 'terms-manual.json'), 'utf8'));
const pageMap = JSON.parse(fs.readFileSync(path.join(docs, 'page-map.json'), 'utf8'));
const terms = buildTerms({ lecture, jia0, manual, pageMap });
const doc = {
  _note: '候选，未经教师确认。由 apps/week12/scripts/build-terms.mjs 生成，勿手改；释义改动先改讲义或甲〇（教师定），再重新生成。',
  sources: { lecture: path.basename(lecturePath), lecture_words: lecture.length, ext: path.basename(extPath), jia0_rows: jia0.length },
  counts: Object.fromEntries(['A', 'B', '产品名'].map((l) => [l, terms.filter((t) => t.level === l).length])),
  terms,
};
const out = JSON.stringify(doc, null, 1) + '\n';
const target = path.join(docs, 'terms.json');
let failed = false;
const sync = checkSync(terms, lecture, jia0);
const fs1 = checkFirstSeen(terms, pageMap);
if (sync.length) { failed = true; console.error('三处一致检查：\n  ' + sync.join('\n  ')); }
if (fs1.errors.length) { failed = true; console.error('首次看见检查：\n  ' + fs1.errors.join('\n  ')); }
if (process.argv.includes('--write')) {
  fs.writeFileSync(target, out);
  console.log(`已写 ${path.relative(process.cwd(), target)}：讲义小字 ${lecture.length} 条、甲〇 ${jia0.length} 行 → 词条 ${terms.length}（${JSON.stringify(doc.counts)}）`);
} else if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== out) {
  failed = true; console.error('terms.json 与由讲义、甲〇重新生成的结果不同：请加 --write 重新生成，或查明是谁改了哪一边。');
}
console.log(`A 级原子 ${manual.a_atoms.length} 个；只有待录制锚点的 ${fs1.pendingOnly} 个。`);
process.exit(failed ? 1 : 0);
