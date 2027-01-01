#!/usr/bin/env node
// 第十二周：生成 deck.config.json 的 bodies（取自页表 component 字段），调用课程技能的 assemble-prototype.mjs
// 生成 index.html 与 data/data.js，再补入本周样式与脚本；最后打包 lib 与数据。
// 用法（仓库根目录）：node apps/week12/scripts/assemble-prototype.mjs <课程技能 assemble-prototype.mjs 的路径>
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const proto = path.join(app, 'prototype');
const skill = process.argv[2];
if (!skill) { console.error('需要课程技能 assemble-prototype.mjs 的路径'); process.exit(2); }
const pages = JSON.parse(fs.readFileSync(path.resolve(app, '../../docs/week12/page-map.json'), 'utf8'));
const cfgPath = path.join(proto, 'deck.config.json');
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
cfg.bodies = Object.fromEntries(pages.map((p) => [p.id, p.component]));
fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n');
execFileSync(process.execPath, [path.join(app, 'scripts/check-first-seen.mjs')], { stdio: 'inherit' });
execFileSync(process.execPath, [path.join(app, 'scripts/bundle-lib.mjs')], { stdio: 'inherit' });
if (!process.argv.includes('--pages-only')) execFileSync(process.execPath, [path.join(app, 'scripts/build-data.mjs')], { stdio: 'inherit' });
execFileSync(process.execPath, [skill, proto], { stdio: 'inherit' });
const f = path.join(proto, 'index.html');
let html = fs.readFileSync(f, 'utf8');
html = html
  .replace('<meta charset="utf-8">', '<script>window.w12Incident=location.hash==="#D23";window.w12Loop=location.hash==="#D26"</script><meta charset="utf-8">')
  .replace('<link rel="stylesheet" href="deck.css">', '<link rel="stylesheet" href="deck.css">\n<link rel="stylesheet" href="week09-base.css">\n<link rel="stylesheet" href="w09.css">\n<link rel="stylesheet" href="w12.css">\n<link rel="stylesheet" href="w12-first.css">\n<link rel="stylesheet" href="w12-dev.css">\n<link rel="stylesheet" href="w12-testing.css">\n<link rel="stylesheet" href="w12-release.css">\n<link rel="stylesheet" href="w12-close.css">\n<link rel="stylesheet" href="w12-extra.css">')
  .replace('<script src="data/data.js"></script>', '<script src="data/data.js"></script>\n<script src="data/w12-data.js"></script>\n<script src="w12-lib.js"></script>');
fs.writeFileSync(f, html);
console.log('已补入第十二周样式、数据与 lib。打开 apps/week12/prototype/index.html 即可（file:// 可用）。');
