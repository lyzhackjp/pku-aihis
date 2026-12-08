// 第十三周发布前检查｜2026-12-09
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const proto = path.resolve(here, '../prototype');
const map = JSON.parse(fs.readFileSync(path.resolve(here, '../../../docs/week13/page-map.json'), 'utf8'));
const html = fs.readFileSync(path.join(proto, 'index.html'), 'utf8');
const cfg = JSON.parse(fs.readFileSync(path.join(proto, 'deck.config.json'), 'utf8'));
const TIERS = ['实际计算', '实际运行', '预存回放', '教学构造', '静态'];

test('24 页：页表、index.html、data.js 三处一致，编号连续 D00—D23', () => {
  const ids = map.map((p) => p.id);
  assert.deepEqual(ids, Array.from({ length: 24 }, (_, i) => 'D' + String(i).padStart(2, '0')));
  assert.deepEqual([...html.matchAll(/<deck-slide\b[^>]*slide-id="([^"]+)"/g)].map((m) => m[1]), ids);
  const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(path.join(proto, 'data/data.js'), 'utf8'), ctx);
  assert.deepEqual(Array.from(ctx.window.DECK_DATA.pages, (p) => p.id), ids);
});

test('每页的运行性质用五档词起头，页面右上角显示的就是它', () => {
  for (const p of map) {
    assert.ok(TIERS.some((t) => p.tier.startsWith(t)), `${p.id}: ${p.tier}`);
    const m = html.match(new RegExp(`<deck-slide\\b[^>]*slide-id="${p.id}"[^>]*\\bmode="([^"]*)"`));
    assert.ok(m && m[1].replaceAll('&quot;', '"').replaceAll('&amp;', '&') === p.tier, p.id);
  }
});

test('每页都有组件，组件都已注册；脚本清单里的文件都在', () => {
  for (const s of cfg.scripts) assert.ok(fs.existsSync(path.join(proto, s)), s);
  const src = cfg.scripts.map((s) => fs.readFileSync(path.join(proto, s), 'utf8')).join('\n');
  for (const p of map) assert.ok(src.includes(`'${p.component}'`), `${p.id}: ${p.component}`);
});

test('页面脚本不向外网取东西（只认本地文件）', () => {
  for (const f of fs.readdirSync(proto).filter((f) => /\.(js|html|css)$/.test(f))) {
    const s = fs.readFileSync(path.join(proto, f), 'utf8').replace(/http:\/\/www\.w3\.org\/2000\/svg/g, '');
    assert.ok(!/(?:src|href)\s*=\s*["']https?:/i.test(s) && !/fetch\(\s*["']https?:/i.test(s) && !/importScripts\(\s*["']https?:/i.test(s), f);
  }
  const cx = fs.readFileSync(path.join(proto, 'cnn-explainer/index.html'), 'utf8');
  assert.ok(!/https?:\/\//.test(cx.replace(/<!--[\s\S]*?-->/g, '')), 'cnn-explainer/index.html 不得引用外网');
  const bundle = fs.readFileSync(path.join(proto, 'cnn-explainer/bundle.js'), 'utf8');
  assert.ok(!bundle.includes('youtube.com/iframe_api') && !bundle.includes('/cnn-explainer/assets'), 'CNN Explainer 的视频与绝对路径已去掉');
});

test('第三方代码带许可：CNN Explainer（MIT）、d3（BSD-3）、Bulma（MIT）、TensorFlow.js 固定版本', () => {
  for (const f of ['cnn-explainer/LICENSE-cnn-explainer.txt', 'cnn-explainer/lib/LICENSE-d3.txt', 'cnn-explainer/lib/LICENSE-bulma.txt', 'cnn-explainer/README.md', 'vendor/tf-4.22.0.min.js']) assert.ok(fs.existsSync(path.join(proto, f)), f);
  assert.match(fs.readFileSync(path.join(proto, 'cnn-explainer/LICENSE-cnn-explainer.txt'), 'utf8'), /MIT License/);
});
