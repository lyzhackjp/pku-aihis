// 第十二周公开版：把 prototype/ 中入口引用的文件与 assets/ 复制到 www/pku-aihis/week12/。
// 不含 local-only/（D25 的第七、九周本机材料包）与任何 .map；构建后逐文件检查本机痕迹。
import assert from 'node:assert/strict';
import { cp, mkdir, readFile, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';

const app = path.resolve(import.meta.dirname, '..');
const source = path.join(app, 'prototype');
const output = path.join(app, 'www/pku-aihis/week12');
const html = await readFile(path.join(source, 'index.html'), 'utf8');
const map = JSON.parse(await readFile(path.join(app, '../../docs/week12/page-map.json'), 'utf8'));
const ids = map.map((p) => p.id);
assert.equal(ids.length, 28);
const ctx = { window: {} };
vm.runInNewContext(await readFile(path.join(source, 'data/data.js'), 'utf8'), ctx);
assert.deepEqual(Array.from(ctx.window.DECK_DATA.pages, (p) => p.id), ids);
assert.deepEqual(Array.from(html.matchAll(/<deck-slide\b[^>]*slide-id="([^"]+)"/g), (m) => m[1]), ids);
const entry = Array.from(html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"/g), (m) => m[1]);
assert.ok(entry.every((n) => /^(?:data\/)?[\w.-]+\.(?:css|js)$/.test(n)), 'Unexpected entry asset');
await rm(output, { recursive: true, force: true });
for (const name of ['index.html', ...entry]) {
  const t = path.join(output, name); await mkdir(path.dirname(t), { recursive: true }); await cp(path.join(source, name), t);
}
await cp(path.join(source, 'assets'), path.join(output, 'assets'), { recursive: true, filter: (s) => !s.endsWith('.map') && !/\.DS_Store$/.test(s) });
const deny = [/\/Users\//, /liyuanzhen/i, /LYZs-MBP/, /lyzha\b/, /LIYUANZHEN/, /Hermes Agent/, /sk-[A-Za-z0-9]{20,}/, /DEEPSEEK_API_KEY=\S/, /w12-d25-pack\/v1"[^}]*王珪/];
let n = 0;
async function walk(d) {
  for (const e of await readdir(d, { withFileTypes: true })) {
    const f = path.join(d, e.name);
    if (e.isDirectory()) { await walk(f); continue; }
    n++;
    assert.ok(!/local-only|keys\.env|\.(typ|pdf|py|env|zip|mov|mp4)$/i.test(f), 'Non-public file ' + f);
    if (/\.(html|js|css|json|svg|cast|txt|md)$/i.test(f)) { const s = await readFile(f, 'utf8'); for (const r of deny) assert.ok(!r.test(s), `${path.relative(output, f)}: ${r}`); }
  }
}
await walk(output);
console.log('Assembled week12:', ids.length, 'slides,', n, 'files; no local-only material pack, no local paths or keys');
