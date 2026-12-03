#!/usr/bin/env node
// 用法：node apps/week12/scripts/scan-privacy.mjs <文件或文件夹>... [--deny 名字,别名] [--deny-file ~/私人/deny.txt]
// 自动加入本机用户名与主机名；发现任何一处即列出并以退出码 1 结束。不改动被扫描的文件。
// 候选，未经教师确认｜2026-12-02，第一步
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { scanText } from '../lib/privacy-scan.mjs';

const args = process.argv.slice(2);
const deny = [];
const files = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--deny') deny.push(...args[++i].split(','));
  else if (args[i] === '--deny-file') deny.push(...fs.readFileSync(args[++i], 'utf8').split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith('#')));
  else files.push(args[i]);
}
try { deny.push(os.userInfo().username); } catch { /* 取不到时只靠 --deny */ }
deny.push(os.hostname().replace(/\.local$/, ''));
if (!files.length) { console.error('用法：scan-privacy.mjs <文件或文件夹>... [--deny a,b] [--deny-file f]'); process.exit(2); }

const SKIP = new Set(['.git', 'node_modules', '.venv', 'target', 'dist', 'www']);
const TEXT = /\.(json|jsonl|cast|txt|log|md|ya?ml|toml|py|mjs|js|ts|html|css|csv|tsv|cfg|ini|sh|command|lock|svg|xml)$|^[^.]+$/i;
const walk = (p) => {
  const st = fs.statSync(p);
  if (st.isDirectory()) return fs.readdirSync(p).filter((n) => !SKIP.has(n)).flatMap((n) => walk(path.join(p, n)));
  return TEXT.test(path.basename(p)) ? [p] : [];
};
let n = 0; let total = 0;
for (const f of files.flatMap(walk)) {
  n++;
  const hits = scanText(fs.readFileSync(f, 'utf8'), { deny });
  for (const h of hits) console.error(`${f}:${h.line}:${h.col}\t${h.kind}\t${h.excerpt}`);
  total += hits.length;
}
if (total) { console.error(`去除个人信息检查失败：${n} 个文件中发现 ${total} 处。处理后重跑，再人工复查。`); process.exit(1); }
console.log(`去除个人信息检查通过：${n} 个文件（另须人工复查截图与图像，本脚本不读图片）。`);
