#!/usr/bin/env node
// 首次看见检查：词表中每个 A 级词（及其用到的每个义项）必须在页表中至少有一个演示锚点；缺一条即失败。
// 候选，未经教师确认｜2026-12-02，第一步
// 用法：node apps/week12/scripts/check-first-seen.mjs [--terms docs/week12/terms.json] [--page-map docs/week12/page-map.json]
// 构建（第一批起）先跑本脚本，失败则不构建。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkFirstSeen } from '../lib/terms-core.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const docs = path.resolve(here, '../../../docs/week12');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const terms = JSON.parse(fs.readFileSync(arg('--terms', path.join(docs, 'terms.json')), 'utf8')).terms;
const pageMap = JSON.parse(fs.readFileSync(arg('--page-map', path.join(docs, 'page-map.json')), 'utf8'));
const r = checkFirstSeen(terms, pageMap);
if (r.errors.length) {
  console.error(`首次看见检查失败（${r.errors.length} 处）：\n  ` + r.errors.join('\n  '));
  process.exit(1);
}
const nA = terms.reduce((n, t) => n + (t.a_atoms?.length ?? 0), 0);
console.log(`首次看见检查通过：A 级词 ${nA} 个都有锚点；其中 ${r.pendingOnly} 个目前只有待课前录制的锚点（页面显示"待课前录制"）。`);
