// 候选，未经教师确认。发布路由仍由 published-weeks.json 决定，页数取各周页表。
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {realpathSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

export const root = path.resolve(import.meta.dirname, '..');
export const read = name => readFile(path.join(root, name), 'utf8');
const base = 'https://lyzhackjp.github.io/pku-aihis/';
const repo = 'https://github.com/lyzhackjp/pku-aihis/';
export const rows = {
  // 首页题名、运行条件、公开材料、本机另备、版本依据（引入或修订该周的主线提交）
  week03: ['第三周 · 检索与证据', '自由查询需编码器', '27 条节录与预计算结果', '追加语料、重跑服务', '2580682'],
  week04: ['第四周 · 文献整理、学术阅读与个人知识系统', '书库与识读用 WASM', '四份 PDF、书库子集、OCR 模型', 'D31 德教包', '580abc3'],
  week05: ['第五周 · 知识库检索与有依据的生成', '现场生成需模型', '三种节录与图示', '德教全文、教师原件', '77879cb'],
  week06: ['第六周 · 文从何来', '识读前先做环境检查', '《史德》页影与识读回放', '另选页影与课堂包', 'c9d599c'],
  week07: ['第七周 · 条目重构、实体识别与结构化输出', '现场抽取需模型', '录文、历表与抽取示例', 'CBDB 查询记录', '0979c15'],
  week08: ['第八周 · 数字人文方法与人工智能', '在线底图另需配置', '亲属网、句对与文本', '王珪记录、日记与 JBDB 材料', '944e542'],
  week09: ['第九周 · 历史人物模拟、历史共情与历史仿真', '现场对话需模型', '公开录文与书目', '课堂录文、回放与截图', '35bc878'],
  week10: ['第十周 · 人工智能辅助文献阅读', '现场分析需模型', '电报两本、《教育勅語》成文', '研究节录、草案与回放', 'c98b7b4'],
  week11: ['第十一周 · 人工智能辅助论文写作', '文献导入需允许弹窗', '练习草稿、修订样稿、刊本节选', '课堂回放、答案与原页', '2bebb33'],
  week12: ['第十二周 · 从研究痛点到工具', '浏览器可看回放', '开发记录与 D25 构造示例', 'D25 可选跨周记录', '221bb8e'],
  week13: ['第十三周 · 定制属于你自己的机器学习模型', 'D23 用 HTTP 或 HTTPS', '字图、训练统计、CNN 示例', '无需教师包', 'a870d67'],
  week14: ['第十四周 · 从研究到写作：一篇历史论文的人机协同流程', '浏览器可看统计', '公开导出与裁决统计', '草稿、笔记、评审与回应', '9a32247'],
};
export const weekTitles = Object.fromEntries(Object.entries(rows).map(([id, [title]]) => [id, title]));
export const releases = JSON.parse(await read('published-weeks.json'));
assert.deepEqual(releases.weeks, Object.keys(rows), '发布周次、次序与目录不符');
assert.deepEqual(releases.tools, ['material-importer'], '独立导入页须保留');

const start = '<!-- published-weeks:start -->', end = '<!-- published-weeks:end -->';
export async function syncReadme(write = false) {
  const lines = [];
  let total = 0;
  for (const week of releases.weeks) {
    const [title, needs, supplied, local, commit] = rows[week];
    const file = `docs/${week}/page-map.json`;
    const map = JSON.parse(await read(file));
    const pages = Array.isArray(map) ? map : map.pages;
    const ids = pages.map(p => p.id);
    assert(ids.length && ids.every(id => typeof id === 'string' && id.length) &&
      new Set(ids).size === ids.length, `${week} 页表缺号或重号`);
    total += ids.length;
    lines.push(`| [${title}](${base}${week}/) | [${ids.length}](${file}) | ${needs} | ${supplied} | ${local} | [${commit}](${repo}commit/${commit}) |`);
  }
  const block = [start, '', `共 **${lines.length} 周、${total} 页**，另有[通用材料导入页](${base}material-importer/)。`, '',
    '| 周次与课堂入口 | 页数与页表 | 运行条件 | 随站材料 | 本机另备 | 主线版本依据 |',
    '|---|---:|---|---|---|---|', ...lines, '', end].join('\n');
  const doc = await read('README.md');
  assert(doc.split(start).length === 2 && doc.split(end).length === 2 &&
    doc.indexOf(start) < doc.indexOf(end), 'README 周表标记缺失或重复');
  const current = doc.slice(doc.indexOf(start), doc.indexOf(end) + end.length);
  if (write) await writeFile(path.join(root, 'README.md'), doc.replace(current, () => block));
  else assert(current === block, 'README 周表过期，请运行 node scripts/release-catalog.mjs --write');
  console.log(`Catalog: ${lines.length} weeks, ${total} slides and material-importer`);
}
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url))
  await syncReadme(process.argv[2] === '--write');
