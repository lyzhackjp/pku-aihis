// "人工智能使用情况说明"中代码部分的草稿（D20；讲义结语）｜候选，未经教师确认｜第十二周第一批
// 句式照讲义结语的示例；附件默认为空，学生勾选才列入。输入含 Key 一类字段时整份拒绝。

const FORBIDDEN = /^(apiKey|api_key|key|token|authorization|password|secret)$/i;
const ATT = { prompts: '附件一', commits: '附件二', tests: '附件三' };

function guard(input) {
  const walk = (o) => {
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) { if (FORBIDDEN.test(k)) throw new Error(`输入含有"${k}"字段，已拒绝：说明草稿与导出中不得出现 Key`); walk(v); }
  };
  walk(input);
}

export function draft(input, { include = { tests: true } } = {}) {
  guard(input);
  const att = new Set(input.attachments ?? []);
  const ref = (k, what) => (att.has(k) ? `（${what}见${ATT[k]}）` : '');
  const hints = [];
  const parts = [];
  parts.push(`${input.purpose ?? '本文所用的材料'}，由本人借助 ${input.tool}（模型：${input.model}${input.tool_version ? `，版本：${input.tool_version}` : ''}，${input.dates}）编写的程序取得。`);
  parts.push(`本人向编程智能体说明需求${ref('prompts', '提示')}，由其生成代码；本人逐次审阅改动并提交${ref('commits', '提交历史')}`);
  if (include.tests && input.tests?.passed) {
    parts[parts.length - 1] += `，${input.tests.description ?? '以若干已知结果的输入'}做测试，全部通过后方才使用${ref('tests', '测试与运行日志')}。`;
  } else {
    parts[parts.length - 1] += '。';
    hints.push(include.tests ? '测试未全部通过：不能写"全部通过后方才使用"。' : '没有测试，这句话就不能写："以……做测试，全部通过后方才使用"。');
  }
  if (input.terms_checked) parts.push('下载前已核对收藏机构的使用条款。');
  parts.push('本人对文中全部相关材料的来源与使用负责。');
  return { text: parts.join(''), hints, attachments: [...att].map((k) => ATT[k]) };
}

export function exportDraft(input, opt) {
  const d = draft(input, opt);
  const { tool, tool_version, model, dates, purpose, commits = [], tests = null, attachments = [] } = input;
  return { kind: 'w12-declaration/v1', input: { tool, tool_version, model, dates, purpose, commits, tests, attachments }, text: d.text, hints: d.hints };
}
