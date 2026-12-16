// 第十四周公开版：把 prototype/ 复制到 www/pku-aihis/week14/。
// 公开数据 data/w14-public.js 由论文工作区的公开导出生成（受限内容检查通过）；教师草稿、演示论文正文、阅读笔记短引、
// 评审与回应原文都在本机材料包（w14-pack.json）里，不进仓库，也不进站点。构建后逐文件检查。
import assert from 'node:assert/strict';
import { cp, readFile, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';

const app = path.resolve(import.meta.dirname, '..');
const source = path.join(app, 'prototype');
const output = path.join(app, 'www/pku-aihis/week14');
const map = JSON.parse(await readFile(path.join(app, '../../docs/week14/page-map.json'), 'utf8'));
const ids = map.pages.map((p) => p.id);
assert.equal(ids.length, 31);
const html = await readFile(path.join(source, 'index.html'), 'utf8');
assert.deepEqual(Array.from(html.matchAll(/<deck-slide\b[^>]*slide-id="([^"]+)"/g), (m) => m[1]), ids);
const ctx = { window: {} };
vm.runInNewContext(await readFile(path.join(source, 'data/data.js'), 'utf8'), ctx);
assert.deepEqual(Array.from(ctx.window.DECK_DATA.pages, (p) => p.id), ids);
await rm(output, { recursive: true, force: true });
await cp(source, output, { recursive: true, filter: (s) => !s.endsWith('.map') && !/\.DS_Store$/.test(s) });
const deny = [/\/Users\//, /\/sessions\//, /liyuanzhen/i, /id_ed25519/, /sk-[A-Za-z0-9]{20,}/, /API_KEY=\S/];
// 本机材料包的栏目名不得出现在公开数据里
const packKeys = ['"paper_marked"', '"paper_final"', '"lit_quotes"', '"lit_s6"', '"xc_rows"', '"style_ledger"', '"review_a"', '"review_b"', '"evidence_private"', '"s7_fixes"', '"syco"', '"style_polish"'];
let n = 0;
async function walk(d) {
  for (const e of await readdir(d, { withFileTypes: true })) {
    const f = path.join(d, e.name); const rel = path.relative(output, f).replaceAll('\\', '/');
    if (e.isDirectory()) { await walk(f); continue; }
    n++;
    assert.ok(!/local-only|private|keys\.env|w14-pack|\.(typ|pdf|py|env|zip|docx|jpe?g|png|mov|mp4|onnx|safetensors|gguf|sqlite|db)$/i.test(rel), 'Non-public file ' + rel);
    if (/\.(html|js|css|json|svg|txt|md)$/i.test(rel)) {
      const s = await readFile(f, 'utf8');
      for (const r of deny) assert.ok(!r.test(s), `${rel}: ${r}`);
      if (rel === 'data/w14-public.js') for (const k of packKeys) assert.ok(!s.includes(k), `${rel}: 材料包栏目 ${k}`);
    }
  }
}
await walk(output);
console.log('Assembled week14:', ids.length, 'slides,', n, 'files; public export only, no material pack, local paths or keys');
