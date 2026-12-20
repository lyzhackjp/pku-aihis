// 候选，未经教师确认。先检查实际产物，再按清单做逐周核查。
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readdir, readFile} from 'node:fs/promises';
import path from 'node:path';
import {read, releases, root, weekTitles, syncReadme} from './release-catalog.mjs';

import {catalog, home as directoryHome, bridge, attach} from './directory/catalog.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const importer = 'material-importer';
const localOnly = /(^|\/)(?:local-only|private|inputs)(?:\/|$)/i;
export function allowCopy(source, file) {
  const rel = path.relative(source, file).split(path.sep).join('/');
  return !localOnly.test(rel) && !/\.map$/i.test(rel);
}

export async function checkPlan() {
  await syncReadme();
  // 两份工作流均已安装导入器的锁定依赖。解析作业本身，注释和其他 job 不计入。
  const yaml = createRequire(path.join(root, 'apps/material-importer/package.json'))('js-yaml');
  const commands = [];
  for (const app of [...releases.weeks, importer]) {
    const {scripts} = JSON.parse(await read(`apps/${app}/package.json`));
    assert(scripts.test && scripts.build, `${app} 缺少测试或构建入口`);
    const steps = ['pnpm test', 'pnpm build'];
    if (scripts.check) steps.splice(['week03', 'week04', 'week05', importer].includes(app) ? 1 : 2, 0, 'pnpm run check');
    commands.push([`apps/${app}`, steps.join(' && ')]);
  }
  for (const [file, job] of [['check', 'build-week03'], ['pages', 'build']]) {
    const {steps} = yaml.load(await read(`.github/workflows/${file}.yml`)).jobs[job];
    const index = steps.findIndex(s => s.run === 'node scripts/build-site.mjs && node scripts/check-public.mjs');
    const builds = steps.filter(s => s['working-directory'] && /\bpnpm (?:run )?build\b/.test(s.run));
    assert.deepEqual(builds.map(s => [s['working-directory'], s.run]), commands, `${file} 构建步骤与发布目录不符`);
    for (const step of [...builds, steps[index]]) {
      assert(step && !step.if && !step['continue-on-error'] && steps.indexOf(step) <= index,
        `${file} 必须依次完成各周构建、组站和公开检查`);
    }
    if (file === 'pages') {
      const upload = steps.findIndex(s => s.uses?.startsWith('actions/upload-pages-artifact@'));
      assert(upload > index && steps[upload].with.path === 'site', '只可上传已经检查的 site');
    }
  }
}

export async function checkInventory(site, manifest) {
  assert.deepEqual(manifest.weeks, releases.weeks, '清单周次不符');
  assert.deepEqual(manifest.tools, releases.tools, '清单工具不符');
  const names = new Set([...releases.weeks, ...releases.tools]);
  const pending = new Map(manifest.files.map(f => [f.path, f]));
  assert.equal(pending.size, manifest.files.length, '清单路径重复');
  async function walk(dir) {
    for (const entry of await readdir(dir, {withFileTypes: true})) {
      const file = path.join(dir, entry.name);
      const rel = path.relative(site, file).split(path.sep).join('/');
      assert(entry.isFile() || entry.isDirectory(), '非普通产物或符号链接 ' + rel);
      if (rel === 'release-manifest.json') continue;
      assert((rel === 'index.html' || names.has(rel.split('/')[0])) && allowCopy(site, file), '非公开路径 ' + rel);
      if (entry.isDirectory()) { await walk(file); continue; }
      const row = pending.get(rel);
      assert(row, '未登记的文件 ' + rel);
      const bytes = await readFile(file);
      assert(row.bytes === bytes.length && row.sha256 === sha(bytes), '大小或散列不符 ' + rel);
      pending.delete(rel);
    }
  }
  await walk(site);
  assert(!pending.size, '清单文件未落地 ' + pending.keys().next().value);
  const home = await readFile(path.join(site, 'index.html'), 'utf8');
  const directory = await catalog();
  assert(home === await directoryHome(directory), '首页目录、题名或顺序不符');
  for (const week of directory.weeks) {
    const html = await readFile(path.join(site, 'week' + week.w, 'index.html'), 'utf8');
    assert(html.includes(bridge(week)), '周次返回入口或旧页号不同 ' + week.w);
  }
  const fallback = home.split('<noscript>')[1].split('</noscript>')[0];
  const links = [...fallback.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>([^<]*)<\/a>/g)]
    .filter(m => !m[1].startsWith('https://')).map(m => [m[1], m[2]]);
  assert.deepEqual(links, [...names].map(id => [id + '/', (weekTitles[id] ?? '通用材料导入页') + ' →']), '首页目录、题名或顺序不符');
}

// 生成文件是单条 JSON 赋值。核验时不执行待发布的 JS，也不把包正文写进报错。
function assignment(text, key) {
  const prefix = 'window.' + key + ' = ';
  const body = text.replace(/^\s*(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*)\s*/, '').trim();
  assert(body.startsWith(prefix) && body.endsWith(';'), 'week11 赋值格式错误 ' + key);
  try { return JSON.parse(body.slice(prefix.length, -1)); }
  catch { throw Error('week11 非法 JSON ' + key); }
}

export function checkPack(text) {
  const pack = assignment(text, 'W11_PUBLIC');
  assert(Array.isArray(pack.replays) && !pack.replays.length, 'week11 公开包不能有回放');
  assert(!('teacher' in pack || 'page_images' in pack), 'week11 教师字段或原页');
  const docs = ['demo3a_manual.docx', 'demo3b_reviser.docx', 'jia_draft.docx', 'jia_revisions.docx'];
  assert.deepEqual(Object.keys(pack.docx).sort(), docs, 'week11 修订样稿名单不符');
  assert(pack.packs.length === 1 && pack.packs[0].id === 'w11-materials', 'week11 材料组不符');
  for (const item of pack.packs[0].entries) {
    if (item.visibility !== '公开') assert(item.visibility === '本机材料包' &&
      item.text_kind === '仅元数据' && item.text === '', 'week11 本机条目出现正文');
  }
  // 与已发布的公开包逐字节核对，包括四份嵌入的 Word 样稿和元数据。
  // 更换公开材料时，须复核新内容后更新此值，不能由构建过程自行重算白名单。
  assert(sha(text) === '3fcabf8791d1a91f5a32bde6b3fb94c584d87b32511cef2f454f316955213c5a',
    'week11 公开材料与审核基线不符');
}

function urls(html) {
  return [...html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"/g)].map(m => m[1]);
}
export async function checkWeek11(site, files) {
  const get = name => readFile(path.join(site, 'week11', name), 'utf8');
  const html = await get('index.html');
  const ids = JSON.parse(await read('docs/week11/page-map.json')).map(p => p.id);
  const data = assignment(await get('data/data.js'), 'DECK_DATA');
  assert.equal(ids.length, 23);
  assert.deepEqual([...html.matchAll(/<deck-slide\b[^>]*slide-id="([^"]+)"/g)].map(m => m[1]), ids, 'week11 主屏页序不符');
  assert.deepEqual(data.pages.map(p => p.id), ids, 'week11 页面数据次序不符');
  checkPack(await get('data/w11-public.js'));
  const embedded = await get('importer/index.html');
  const assets = urls(embedded);
  assert(assets.some(s => s.endsWith('.js')) && assets.some(s => s.endsWith('.css')) &&
    assets.every(s => /^\.\/assets\/[\w.-]+$/.test(s)), 'week11 导入器须用相对资源地址');
  const tree = prefix => new Map(files.filter(f => f.path.startsWith(prefix)).map(f => [f.path.slice(prefix.length), f.sha256]));
  const imports = tree('week11/importer/');
  for (const url of assets) assert(imports.has(url.slice(2)), 'week11 导入器缺入口资源');
  // 第十、十一周在同一工作流内用相同的相对基址构建同一套导入器。
  assert.deepEqual(imports, tree('week10/importer/'), 'week11 内嵌导入器缺件或混入额外文件');
  const source = 'apps/week11/prototype/';
  const entry = urls(await read(source + 'index.html'));
  assert.deepEqual(urls(html), entry, 'week11 入口资源与源码不同');
  const expected = new Set(['index.html', ...entry, 'live/vendor/api.mjs',
    ...['AIPeerReviewBenchmark', 'CNE', 'ClaudeForWord', 'ExcessVocab', 'ITERATER', 'RefChecker',
      'Refine', 'ReverseOutline', 'SPOT', 'Zotero', 'coarse'].map(name => 'assets/qr/' + name + '.svg'),
    'assets/word/step_5b_continuous_mac_word365.png', 'assets/word/step_5b_perpage_mac_word365.png']);
  const actual = tree('week11/');
  for (const file of actual.keys()) if (!file.startsWith('importer/'))
    assert(expected.has(file), 'week11 额外文件 ' + file);
  for (const file of expected) {
    assert(/^(?:(?:data|live)\/)?[\w.-]+\.(css|js)$/.test(file) || file === 'index.html' ||
      file === 'live/vendor/api.mjs' || /^assets\/(qr|word)\/[\w.-]+\.(svg|png)$/.test(file), 'week11 入口越界');
    const bytes = await readFile(path.join(root, source, file));
    const expectedBytes = file === 'index.html'
      ? attach(bytes.toString('utf8'), (await catalog()).weeks.find(x => x.w === '11')) : bytes;
    assert(actual.get(file) === sha(expectedBytes), 'week11 缺件或内容不符 ' + file);
  }
  console.log(`Week11: ${ids.length} pages, ${expected.size} public files, ${imports.size} importer files, no classroom replays`);
}
