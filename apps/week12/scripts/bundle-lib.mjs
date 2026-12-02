#!/usr/bin/env node
// 把 lib/*.mjs（测试所用的同一份算法）合成一个普通脚本 prototype/w12-lib.js，暴露 window.W12Lib。
// 页面因此可以从 file:// 直接打开（浏览器不允许 file:// 加载 ES 模块），页面与测试用的是同一份代码。
// 只处理本周 lib 的写法：`import { a, b } from './x.mjs'`、`export function`、`export const`。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ORDER = ['rng', 'terms-core', 'tile-grid', 'hook-sim', 'mini-fuzz', 'dep-tree', 'cast-player', 'term-layer', 'declaration-code', 'diff-view', 'privacy-scan'];
let out = '/* 由 apps/week12/scripts/bundle-lib.mjs 自 lib/*.mjs 生成，勿手改。 */\n(() => {\n\'use strict\';\nconst M = {};\n';
for (const name of ORDER) {
  let src = fs.readFileSync(path.join(app, 'lib', name + '.mjs'), 'utf8');
  const names = [];
  src = src.replace(/^import \{([^}]+)\} from '\.\/([\w-]+)\.mjs';$/gm, (_, ids, mod) => `const {${ids}} = M['${mod}'];`);
  src = src.replace(/^export (async function|function|const|class) ([A-Za-z_$][\w$]*)/gm, (_, kw, id) => { names.push(id); return `${kw} ${id}`; });
  if (/^\s*(import|export)\b/m.test(src)) throw new Error(`${name}.mjs 中有本脚本不处理的 import／export 写法`);
  out += `M['${name}'] = (() => {\n${src}\nreturn { ${names.join(', ')} };\n})();\n`;
}
out += 'window.W12Lib = Object.assign({}, ...Object.values(M));\nwindow.W12Mods = M;\n})();\n';
fs.writeFileSync(path.join(app, 'prototype', 'w12-lib.js'), out);
console.log(`已生成 prototype/w12-lib.js（${ORDER.length} 个模块）`);
