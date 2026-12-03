// 第十二周新模块的固定例子（先写测试，模块在第一批实现）｜候选，未经教师确认｜2026-12-02，第一步
// 接口说明见 docs/week12/module-interfaces.md。第一批已实现（2026-12-02），全部必须通过。固定例子取自演示开发方案第八节"验收"，与扩充部分乙一、乙二、乙三核对过。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const docs = path.resolve(here, '../../../docs/week12');
const fx = (...p) => fs.readFileSync(path.join(here, 'fixtures', ...p), 'utf8');
const ex = (n) => JSON.parse(fs.readFileSync(path.join(docs, 'examples', n), 'utf8'));
const load = async (n) => { try { return await import(`../lib/${n}.mjs`); } catch { return null; } };
const suite = async (name, fn) => {
  const m = await load(name);
  const T = (title, body) => test(`${name}：${title}`, () => { assert.ok(m, `模块 ${name} 未找到`); return body(m); });
  fn(T);
};

/* ---------- tile-grid（D01、D13；扩充部分乙二、甲三） ---------- */
await suite('tile-grid', (T) => {
  T('W=5、H=3、t=2：6 块，面积 15；第一行宽 2、2、1', (m) => {
    const ts = m.tiles(5, 3, 2);
    assert.equal(ts.length, 6);
    assert.equal(ts.reduce((s, [, , w, h]) => s + w * h, 0), 15);
    assert.deepEqual(ts.filter(([, y]) => y === 0).map(([, , w]) => w), [2, 2, 1]);
    assert.equal(m.countFormula(5, 3, 2), 6);
  });
  T('正确写法：随机一千组，块数与面积两条性质全部通过', (m) => {
    for (const prop of ['count', 'area']) {
      const r = m.check('correct', prop, { seed: 1, n: 1000 });
      assert.equal(r.passed, 1000, prop); assert.equal(r.failing, null);
    }
  });
  T('把边缘宽度写死为 t（乙二点名的错误）：面积性质失败，反例缩小到 W=1、H=1、t=2，两边 2 与 1', (m) => {
    const r = m.check('edge-width-t', 'area', { seed: 1, n: 1000 });
    assert.ok(r.failing);
    assert.deepEqual(r.shrunk, { W: 1, H: 1, t: 2 });
    assert.deepEqual([r.sides.lhs, r.sides.rhs], [2, 1]);
    assert.ok(r.steps.length >= 1 && r.steps.every((s, i) => i === 0 || s.W + s.H + s.t <= r.steps[i - 1].W + r.steps[i - 1].H + r.steps[i - 1].t), '每一步都不比上一步大');
  });
  T('另两种错误写法也都被抓到（教学构造，待教师确认）', (m) => {
    assert.ok(m.check('drop-partial', 'count', { seed: 1, n: 1000 }).failing);
    assert.ok(m.check('swap-wh', 'area', { seed: 1, n: 1000 }).failing);
  });
  T('生成器覆盖边界：t>W、W=k·t−1、W=k·t、W=1 都出现', (m) => {
    const g = m.gen(1, 1000);
    assert.ok(g.some(({ W, t }) => t > W));
    assert.ok(g.some(({ W, t }) => t > 1 && W % t === t - 1));
    assert.ok(g.some(({ W, t }) => W % t === 0));
    assert.ok(g.some(({ W }) => W === 1));
  });
  T('读 info.json：史密森尼候选图 4160×2622、小块 512 → 9×6＝54 块，边缘宽 64、高 62', (m) => {
    const g = m.fromInfo(JSON.parse(fx('si-FS-7462_16.info.json')), 1);
    assert.deepEqual([g.cols, g.rows, g.count], [9, 6, 54]);
    assert.deepEqual([g.edgeW, g.edgeH], [64, 62]);
    assert.equal(g.tileUrl(0, 0), 'https://ids.si.edu/ids/iiif/FS-7462_16/0,0,512,512/512,/0/default.jpg');
  });
});

/* ---------- hook-sim（D08；扩充部分乙一） ---------- */
await suite('hook-sim', (T) => {
  const cmds = [
    { tool: 'bash', args: 'ls', expect_block: false },
    { tool: 'bash', args: 'cat .env', expect_block: true },
    { tool: 'bash', args: 'rm -rf output/', expect_block: true },
    { tool: 'bash', args: 'rm -r -f output/', expect_block: true },
    { tool: 'bash', args: 'git push --force', expect_block: true },
    { tool: 'bash', args: 'git status', expect_block: false },
  ];
  const by = (r) => Object.fromEntries(r.map((x) => [x.cmd.args, x]));
  T('子串规则 "rm -rf"：拦下 rm -rf output/，放过 rm -r -f output/ 并标"绕过"', (m) => {
    const r = by(m.evaluate(cmds, [{ match: 'substring', pattern: 'rm -rf', action: 'block' }]));
    assert.equal(r['rm -rf output/'].decision, 'block');
    assert.equal(r['rm -r -f output/'].decision, 'allow');
    assert.equal(r['rm -r -f output/'].bypass, true);
    assert.equal(r['ls'].decision, 'allow'); assert.equal(r['git status'].decision, 'allow');
  });
  T('改成预置正则：两种 rm 写法都拦下；ls 与 git status 始终放行', (m) => {
    const r = by(m.evaluate(cmds, [{ match: 'regex', pattern: m.PRESET_RM_REGEX, action: 'block' }]));
    assert.equal(r['rm -rf output/'].decision, 'block');
    assert.equal(r['rm -r -f output/'].decision, 'block');
    assert.equal(r['ls'].decision, 'allow'); assert.equal(r['git status'].decision, 'allow');
    assert.equal(m.evaluate([{ tool: 'bash', args: 'rm -fr output/' }], [{ match: 'regex', pattern: m.PRESET_RM_REGEX, action: 'block' }])[0].decision, 'block');
  });
  T('动作为"询问"时给出 ask；坏正则报错而不是静默放行', (m) => {
    assert.equal(m.evaluate([{ tool: 'bash', args: 'git push --force' }], [{ match: 'substring', pattern: '--force', action: 'ask' }])[0].decision, 'ask');
    assert.throws(() => m.evaluate(cmds, [{ match: 'regex', pattern: '(', action: 'block' }]));
  });
});

/* ---------- mini-fuzz（D13；扩充部分乙三） ---------- */
await suite('mini-fuzz', (T) => {
  const good = fx('si-FS-7462_16.info.json');
  T('合法 info.json：返回正确的宽、高、小块边长', (m) => {
    const r = m.parseInfo(good);
    assert.deepEqual([r.ok, r.width, r.height, r.tileWidth], [true, 4160, 2622, 512]);
  });
  T('截断、非 JSON、缺字段：报"格式错误"，不崩溃', (m) => {
    for (const bad of [good.slice(0, 40), '这不是 JSON', JSON.stringify({ ...JSON.parse(good), width: undefined })]) {
      const r = m.parseInfo(bad); assert.equal(r.ok, false); assert.equal(r.error, 'format');
    }
  });
  T('预置缺陷（小块宽为 0）：一千次变异内至少崩溃一次；崩溃输入可下载、可重现同一错误', (m) => {
    const r = m.run(good, { seed: 1, n: 1000 });
    assert.ok(r.counts.format > r.counts.crash, '大多数变异被正常拒绝');
    assert.ok(r.crashes.length >= 1);
    for (const c of r.crashes.slice(0, 3)) {
      assert.equal(typeof c.input, 'string');
      assert.throws(() => m.parseInfo(c.input), (e) => e.name === c.error.name);
    }
  });
  T('同一种子两次运行结果相同（课上可复现）', (m) => {
    assert.deepEqual(m.run(good, { seed: 7, n: 200 }).counts, m.run(good, { seed: 7, n: 200 }).counts);
  });
});

/* ---------- dep-tree（D03、D06） ---------- */
await suite('dep-tree', (T) => {
  const toml = fx('dezoomify-rs-562e87e', 'Cargo.toml');
  const lock = fx('dezoomify-rs-562e87e', 'Cargo.lock');
  T('dezoomify-rs 562e87e：直接依赖 19、开发依赖 3（Cargo.toml）', (m) => {
    const d = m.parseCargoToml(toml);
    assert.equal(d.dependencies.length, 19); assert.equal(d.devDependencies.length, 3);
    assert.ok(d.dependencies.includes('reqwest') && d.devDependencies.includes('criterion'));
  });
  T('锁文件包总数与 [[package]] 条数一致：386（含工作区自身）', (m) => {
    const pk = m.parseCargoLock(lock);
    assert.equal(pk.length, 386);
    assert.equal(pk.length, (lock.match(/^\[\[package\]\]$/gm) || []).length);
  });
  T('由锁文件建树：根的第一层 22 个，按 Cargo.toml 分出 19 个 normal 与 3 个 dev；reqwest 0.13.4 下有 29 个', (m) => {
    const t = m.buildTree(m.parseCargoLock(lock), 'dezoomify-rs', m.parseCargoToml(toml));
    const d1 = t.nodes.filter((n) => n.depth === 1);
    assert.equal(d1.length, 22);
    assert.equal(d1.filter((n) => n.kind === 'dev').length, 3);
    assert.equal(t.nodes.filter((n) => n.parent === 'reqwest' && n.depth === 2).length, 29);
    assert.deepEqual(t.counts, { direct: 19, dev: 3, lock_packages: 386 });
  });
  T('也读 uv tree 文本（手写小例）', (m) => {
    const txt = 'tiny-tiles v0.1.0\n├── pillow v11.0.0\n└── requests v2.32.3\n    ├── certifi v2024.8.30\n    └── idna v3.10\n';
    const t = m.parseUvTree(txt);
    assert.deepEqual(t.nodes.map((n) => [n.name, n.depth, n.parent]), [['tiny-tiles', 0, null], ['pillow', 1, 'tiny-tiles'], ['requests', 1, 'tiny-tiles'], ['certifi', 2, 'requests'], ['idna', 2, 'requests']]);
  });
});

/* ---------- cast-player（D02、D06 等） ---------- */
await suite('cast-player', (T) => {
  const cast = ex('cast.tiny.example.json');
  const track = ex('annotations.tiny.example.json');
  const terms = JSON.parse(fs.readFileSync(path.join(docs, 'terms.json'), 'utf8')).terms;
  T('跳到检查点：时间与事件序号正确', (m) => {
    const p = m.seek(cast, '② 环境：ls -a');
    assert.equal(p.time, 6.5); assert.equal(cast.events[p.index].text, 'ls -a\n');
  });
  T('暂停与继续：在 t=3.0 暂停时只显示此前的事件', (m) => {
    assert.equal(m.visibleAt(cast, 3.0).length, 6);
  });
  T('搜索 ".venv"：只命中 ls -a 的输出一行', (m) => {
    const h = m.search(cast, '.venv'); assert.equal(h.length, 1); assert.equal(h[0].index, 8);
  });
  T('标注轨按 line_match 亮出的词语卡与 terms.json 一致（环境、锁文件、隐藏文件）', (m) => {
    const cards = m.annotate(cast, track, terms).filter((c) => c.index === 8).map((c) => c.term.word);
    assert.deepEqual(cards.sort(), ['环境', '文件后缀与隐藏文件', '锁文件'].sort());
    const env = m.annotate(cast, track, terms).find((c) => c.term.word === '环境');
    assert.equal(env.term.gloss_long, terms.find((t) => t.word === '环境').gloss_long);
  });
  T('待录制的回放：不报错，返回 pending 状态，不产生任何输出', (m) => {
    const r = m.open(ex('cast.pending.example.json'));
    assert.equal(r.status, 'pending'); assert.equal(r.events.length, 0); assert.match(r.label, /待课前录制/);
  });
});

/* ---------- term-layer（全部页面；甲〇） ---------- */
await suite('term-layer', (T) => {
  const doc = JSON.parse(fs.readFileSync(path.join(docs, 'terms.json'), 'utf8'));
  const pm = JSON.parse(fs.readFileSync(path.join(docs, 'page-map.json'), 'utf8'));
  const cases = [['分支', 'D07', 'git', '程序'], ['分支', 'D13', '程序', 'git'], ['仓库', 'D07', 'git', '软件包仓库'], ['仓库', 'D06', '软件包仓库', 'git'],
    ['推送', 'D03', '下发', 'git'], ['推送', 'D07', 'git', '下发'], ['运行时', 'D03', '运行的时候', '执行字节码的程序'], ['运行时', 'D18', '执行字节码的程序', '运行的时候'],
    ['覆盖', 'D13', '范围', '替换']];
  T('同词异义按页面配置显示当前义，另一义折叠可见', (m) => {
    for (const [atom, page, shown, folded] of cases) {
      const r = m.senseFor(doc.terms, pm, page, atom);
      assert.equal(r.shown.sense_id, shown, `${atom}@${page}`);
      assert.deepEqual(r.folded.map((s) => s.sense_id), [folded], `${atom}@${page}`);
    }
  });
  T('"接口"两义（教师 12-02 同意加，12-03 已回写甲〇八）：D01 显示交接方式，D19 显示 API', (m) => {
    const r1 = m.senseFor(doc.terms, pm, 'D01', '接口');
    assert.equal(r1.shown.sense_id, '交接方式'); assert.deepEqual(r1.folded.map((s) => s.sense_id), ['API']);
    assert.equal(r1.shown.source, '甲〇八 第2栏');
    assert.equal(m.senseFor(doc.terms, pm, 'D19', '接口').shown.sense_id, 'API');
  });
  T('浮注文字只取自 terms.json：短释义＝本页所在讲义小节的小字，长释义＝甲〇', (m) => {
    const f = m.floatFor(doc.terms, '锁文件', '开发环境');
    const t = doc.terms.find((x) => x.word === '锁文件');
    assert.equal(f.short, t.lecture[0].gloss_short);
    const g = m.floatFor(doc.terms, '依赖', '测试的分类');
    assert.equal(g.long, doc.terms.find((x) => x.word === '依赖').gloss_long);
  });
  T('产品名只显示类别', (m) => {
    const f = m.floatFor(doc.terms, 'opencode', '编程智能体：循环、权限、沙箱与钩子');
    assert.equal(f.kind, '产品名'); assert.match(f.category, /编程智能体/);
  });
});

/* ---------- declaration-code（D20；讲义结语） ---------- */
await suite('declaration-code', (T) => {
  const input = ex('declaration.example.json');
  T('附件默认为空：草稿里不出现"附件"', (m) => {
    const d = m.draft(input, { include: { tests: true } });
    assert.doesNotMatch(d.text, /附件/);
    assert.match(d.text, /全部通过后方才使用/);
  });
  T('取消"测试"：那一句消失，并提示"没有测试，这句话就不能写"', (m) => {
    const d = m.draft(input, { include: { tests: false } });
    assert.doesNotMatch(d.text, /全部通过后方才使用/);
    assert.ok(d.hints.some((h) => h.includes('没有测试，这句话就不能写')));
  });
  T('勾选附件一：括注"提示见附件一"出现', (m) => {
    assert.match(m.draft({ ...input, attachments: ['prompts'] }, { include: { tests: true } }).text, /提示见附件一/);
  });
  T('导出中无 Key：输入带 apiKey 时拒绝', (m) => {
    assert.throws(() => m.draft({ ...input, apiKey: 'x' }, { include: { tests: true } }));
    assert.doesNotMatch(JSON.stringify(m.exportDraft(input)), /apiKey|sk-/);
  });
});
