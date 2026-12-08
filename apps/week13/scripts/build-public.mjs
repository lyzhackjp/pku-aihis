// 第十三周公开版：把 prototype/ 复制到 www/pku-aihis/week13/。
// 全部材料都是公开数据（CODH 字图、四种 OFL 字体合成字形、维基文库本《宋史》传的统计与一段例子、本课运行记录的数字）；
// 不含任何教师未刊材料。构建后逐文件检查：不得有讲义源文件、脚本、压缩包、模型权重（CNN Explainer 自带的小网络除外）与本机痕迹。
import assert from 'node:assert/strict';
import { cp, readFile, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';

const app = path.resolve(import.meta.dirname, '..');
const source = path.join(app, 'prototype');
const output = path.join(app, 'www/pku-aihis/week13');
const map = JSON.parse(await readFile(path.join(app, '../../docs/week13/page-map.json'), 'utf8'));
const ids = map.map((p) => p.id);
assert.equal(ids.length, 24);
const html = await readFile(path.join(source, 'index.html'), 'utf8');
assert.deepEqual(Array.from(html.matchAll(/<deck-slide\b[^>]*slide-id="([^"]+)"/g), (m) => m[1]), ids);
const ctx = { window: {} };
vm.runInNewContext(await readFile(path.join(source, 'data/data.js'), 'utf8'), ctx);
assert.deepEqual(Array.from(ctx.window.DECK_DATA.pages, (p) => p.id), ids);
await rm(output, { recursive: true, force: true });
await cp(source, output, { recursive: true, filter: (s) => !s.endsWith('.map') && !/\.DS_Store$/.test(s) });
const deny = [/\/Users\//, /liyuanzhen/i, /LYZs-MacBook-Pro/i, /nakajima/i, /中島/, /中岛/, /日新文库/, /id_ed25519/, /sk-[A-Za-z0-9]{20,}/, /API_KEY=\S/];
const allowBin = new Set(['cnn-explainer/assets/data/group1-shard1of1.bin']);
let n = 0;
async function walk(d) {
  for (const e of await readdir(d, { withFileTypes: true })) {
    const f = path.join(d, e.name); const rel = path.relative(output, f).replaceAll('\\', '/');
    if (e.isDirectory()) { await walk(f); continue; }
    n++;
    assert.ok(!/local-only|private|keys\.env|\.(typ|pdf|py|env|zip|tgz|npz|mov|mp4|onnx|safetensors|gguf|pt|pth|ckpt|sqlite|db)$/i.test(rel), 'Non-public file ' + rel);
    assert.ok(!rel.endsWith('.bin') || allowBin.has(rel), 'Unexpected weights ' + rel);
    if (/\.(html|js|css|json|svg|txt|md)$/i.test(rel)) { const s = await readFile(f, 'utf8'); for (const r of deny) assert.ok(!r.test(s), `${rel}: ${r}`); }
  }
}
await walk(output);
console.log('Assembled week13:', ids.length, 'slides,', n, 'files; public data only, no local paths or keys');
