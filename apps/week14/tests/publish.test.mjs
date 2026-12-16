// 第十四周发布前检查｜2026-12-16
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const proto = path.resolve(here, '../prototype');
const map = JSON.parse(fs.readFileSync(path.resolve(here, '../../../docs/week14/page-map.json'), 'utf8')).pages;
const html = fs.readFileSync(path.join(proto, 'index.html'), 'utf8');
const TIERS = ['实际计算', '实际运行', '预存回放', '教学构造'];

test('30 页：页表、index.html、data.js 三处一致', () => {
  const ids = map.map((p) => p.id);
  assert.equal(ids.length, 30);
  assert.deepEqual([...html.matchAll(/<deck-slide\b[^>]*slide-id="([^"]+)"/g)].map((m) => m[1]), ids);
  const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(proto, 'data/data.js'), 'utf8'), ctx);
  assert.deepEqual(Array.from(ctx.window.DECK_DATA.pages, (p) => p.id), ids);
});

test('每页的运行性质用四档词起头', () => {
  for (const p of map) assert.ok(TIERS.some((t) => p.mode.startsWith(t)), `${p.id}: ${p.mode}`);
});

test('每页在 w14-labs.js 中都有渲染函数', () => {
  const src = fs.readFileSync(path.join(proto, 'w14-labs.js'), 'utf8');
  for (const p of map) assert.ok(src.includes(`R.${p.id} =`), p.id);
});

test('公开数据：新增页所需的字段都在，且不含本机材料包的栏目', () => {
  const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(proto, 'data/w14-public.js'), 'utf8'), ctx);
  const D = ctx.window.W14_PUBLIC;
  assert.equal(D.format, 'w14-public/v1');
  for (const k of ['S2L', 'S2X', 'S3T', 'S4R', 'S6W', 'SYC', 'S9J', 'S3O', 'S3C', 'S4N']) assert.ok(D[k], k);
  assert.ok(!('claim' in D.S2X.rows[0]), 'D03X 主张原文应只在材料包');
  for (const k of ['draft', 'paper_final', 'lit_quotes', 'review_a', 'xc_rows']) assert.ok(!(k in D), k);
});

test('页面脚本不向外网取东西', () => {
  for (const f of ['index.html', 'w14-core.js', 'w14-labs.js', 'w14.css']) {
    const s = fs.readFileSync(path.join(proto, f), 'utf8');
    assert.ok(!/fetch\(\s*['"]https?:|<script[^>]+src="https?:|@import\s+url\(['"]?https?:/.test(s), f);
  }
});
