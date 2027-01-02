#!/usr/bin/env node
// 第十三周：照第十二周的做法组装原型。依页表登记组件，转换概念讲解表，调用课程技能的 assemble-prototype.mjs
// 生成 index.html 与 data/data.js，再补入本周样式与数据脚本。页面数据另由 scripts/build-data.py 从运行记录生成。
// 用法（仓库根目录）：node apps/week13/scripts/assemble-prototype.mjs <课程技能 scripts 目录> <第十三周目录>
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const proto = path.join(app, 'prototype'); const docs = path.resolve(app, '../../docs/week13');
const [skillDir, weekDir] = process.argv.slice(2);
if (!skillDir || !weekDir) { console.error('用法：node assemble-prototype.mjs <技能 scripts 目录> <第十三周目录>'); process.exit(2); }
const pages = JSON.parse(fs.readFileSync(path.join(docs, 'page-map.json'), 'utf8'));
const cfgPath = path.join(proto, 'deck.config.json');
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
cfg.bodies = Object.fromEntries(pages.filter((p) => p.component).map((p) => [p.id, p.component]));
fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n');
// 概念讲解表 → glossary.json（首次出现页取自页表 concepts）
if (weekDir !== '--pages-only') execFileSync(process.execPath, [path.join(skillDir, 'typ-concepts-to-md.mjs'), path.join(weekDir, '概念讲解表.typ'), path.join(docs, 'page-map.json'), docs], { stdio: 'inherit' });
execFileSync(process.execPath, [path.join(skillDir, 'assemble-prototype.mjs'), proto], { stdio: 'inherit' });
// D07 沿用划分组件，D12 单独比较适配结果。
const f = path.join(proto, 'index.html');
let html = fs.readFileSync(f, 'utf8');
html = html
  .replace('<link rel="stylesheet" href="deck.css">', '<link rel="stylesheet" href="deck.css">\n<link rel="stylesheet" href="week09-base.css">\n<link rel="stylesheet" href="w09.css">\n<link rel="stylesheet" href="w13.css">\n<link rel="stylesheet" href="w13-d12.css">\n<link rel="stylesheet" href="w13-d22.css">\n<link rel="stylesheet" href="w13-d23.css">\n<link rel="stylesheet" href="w13-first.css">\n<link rel="stylesheet" href="w13-study.css">\n<link rel="stylesheet" href="w13-tuning.css">\n<link rel="stylesheet" href="w13-records.css">\n<link rel="stylesheet" href="w13-prep.css">')
  .replace('<script src="data/data.js"></script>', '<script src="data/data.js"></script>\n<script src="data/w13-data.js"></script>\n<script src="data/w13-ndl.js"></script>\n<script src="data/w13-aug.js"></script>')
  .replace(/(<deck-slide slide-id="D07"[^>]*>)<w13-train><\/w13-train>/, '$1<w13-train mode="split"></w13-train>');
// 右上角与备注里显示五档运行性质（页表 tier）；页表 mode 仍按课程技能的检查词表写，只供 check-page-map
const tierOf = Object.fromEntries(pages.filter((p) => p.tier).map((p) => [p.id, p.tier]));
const escA = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
html = html.replace(/(<deck-slide slide-id="(D\d+)"[^>]*? mode=")[^"]*"/g, (m, a, id) => (tierOf[id] ? a + escA(tierOf[id]) + '"' : m));
fs.writeFileSync(f, html);
const dj = path.join(proto, 'data/data.js'); const src = fs.readFileSync(dj, 'utf8'); const mm = src.match(/^([\s\S]*?window\.DECK_DATA = )([\s\S]*?);?\s*$/);
if (mm) { const D = JSON.parse(mm[2]); for (const p of D.pages || []) if (tierOf[p.id]) p.mode = tierOf[p.id]; fs.writeFileSync(dj, mm[1] + JSON.stringify(D) + ';\n'); } else console.error('data.js 格式不认得，备注里的运行性质未换');
console.log('已补入第十三周样式与数据。打开 apps/week13/prototype/index.html 即可（file:// 可用，不联网）。');
