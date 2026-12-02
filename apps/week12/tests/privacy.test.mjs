// 去除个人信息的检查｜候选，未经教师确认｜2026-12-02，第一步
// 测试用的用户名、Key 一律在运行时拼出，不以完整形式写进仓库。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scanText, GENERIC } from '../lib/privacy-scan.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const script = path.resolve(here, '../scripts/scan-privacy.mjs');
const USER = ['zhang', 'san', 'test'].join('');
const KEY = 'sk-' + 'TEST'.repeat(6);
const kinds = (t, o) => scanText(t, o).map((h) => h.kind);

test('干净的回放通过：临时用户 demo 的提示符、~ 路径、noreply 邮箱、占位的 Key 都不算', () => {
  const t = [
    'demo@w12 ~/tiny-tiles % uv sync',
    'Initialized project `tiny-tiles` at `~/tiny-tiles`',
    'Author: Teacher <12345+someone@users.noreply.github.com>',
    'export DEEPSEEK_API_KEY=$DEEPSEEK_API_KEY',
    'runs-on: windows-latest  C:\\Users\\runneradmin\\work',
  ].join('\n');
  assert.deepEqual(scanText(t), []);
});

test('放入测试用户名与 sk- 字符串：都报出，且给出行号', () => {
  const t = `ok\n${USER}@host % ls\nexport DEEPSEEK_API_KEY=${KEY}\n`;
  const hits = scanText(t, { deny: [USER] });
  assert.ok(hits.some((h) => h.kind === '用户名或主机名' && h.line === 2));
  assert.ok(hits.some((h) => h.kind === 'Key' && h.line === 3));
  assert.ok(hits.every((h) => !h.excerpt.includes(KEY)), '报告里不回显完整 Key');
});

test('主目录路径、邮箱、GitHub 令牌、Bearer、Mac 主机名都报出', () => {
  assert.deepEqual(kinds(`/Users/${USER}/Desktop/x`), ['主目录路径']);
  assert.deepEqual(kinds(`/home/${USER}/x`), ['主目录路径']);
  assert.deepEqual(kinds(`C:\\Users\\${USER}\\x`), ['主目录路径']);
  assert.deepEqual(kinds(`${USER}@pku.edu.cn`), ['邮箱']);
  assert.deepEqual(kinds('ghp_' + 'a'.repeat(36)), ['令牌']);
  assert.deepEqual(kinds('Authorization: Bearer ' + 'b'.repeat(24)), ['令牌']);
  assert.deepEqual(kinds(`${USER}-MacBook-Pro.local`), ['主机名']);
});

test('用户名整词匹配：不误中较长的词；系统通用账户名（root、runner）不算', () => {
  // 前接字母的不算（zhangsantestx）；下划线算分隔（zhangsantest_2 仍报，宁严勿漏）
  assert.deepEqual(scanText(`${USER}x ${USER}_2 ok`, { deny: [USER] }).map((h) => h.col), [USER.length + 3]);
  assert.deepEqual(scanText('[main (root-commit) abc1234]', { deny: ['root'] }), []);
});

test('命令行脚本：有问题的文件退出码为 1，并自动拦下本机用户名', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'w12-scan-'));
  fs.writeFileSync(path.join(dir, 'clean.cast'), 'demo@w12 % ls\n');
  assert.match(execFileSync('node', [script, dir], { encoding: 'utf8' }), /通过/);
  fs.writeFileSync(path.join(dir, 'dirty.cast'), `export X_API_KEY=${KEY}\nprompt ${os.userInfo().username}\n`);
  let code = 0; let err = '';
  try { execFileSync('node', [script, dir], { encoding: 'utf8', stdio: 'pipe' }); } catch (e) { code = e.status; err = e.stderr; }
  assert.equal(code, 1);
  assert.match(err, /Key/);
  const me = os.userInfo().username;
  if (me.length >= 3 && !GENERIC.has(me.toLowerCase())) assert.match(err, /用户名或主机名/);
});
