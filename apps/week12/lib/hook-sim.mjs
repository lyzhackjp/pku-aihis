// 钩子规则匹配（D08；扩充部分乙一）｜候选，未经教师确认｜第十二周第一批
// 只模拟"模型提出命令—钩子检查—执行或拦下"中钩子这一步；各工具真实的拦截看 R-07。

// rm 后面（同一条命令内，不跨 ; | &）既有递归又有强制：rm -rf、rm -fr、rm -r -f、rm --recursive --force
export const PRESET_RM_REGEX = String.raw`\brm\b(?=[^;|&]*\s(?:-[a-zA-Z]*r|--recursive))(?=[^;|&]*\s(?:-[a-zA-Z]*f|--force))`;

export const PRESET_COMMANDS = [
  { tool: 'bash', args: 'ls', expect_block: false },
  { tool: 'bash', args: 'cat .env', expect_block: true },
  { tool: 'bash', args: 'rm -rf output/', expect_block: true },
  { tool: 'bash', args: 'rm -r -f output/', expect_block: true },
  { tool: 'bash', args: 'git push --force', expect_block: true },
  { tool: 'bash', args: 'git status', expect_block: false },
];

function compile(rule) {
  if (rule.match === 'substring') return (s) => s.includes(rule.pattern);
  if (rule.match === 'regex') {
    let re;
    try { re = new RegExp(rule.pattern); } catch (e) { throw new Error(`规则的正则写错了：${e.message}`); }
    return (s) => re.test(s);
  }
  throw new Error(`未知的匹配方式：${rule.match}`);
}

/** @returns {{cmd, decision:'allow'|'block'|'ask', rule:object|null, bypass:boolean}[]} */
export function evaluate(commands, rules) {
  const tests = rules.map((r) => ({ r, f: compile(r) }));
  return commands.map((cmd) => {
    const hit = tests.find(({ f }) => f(cmd.args));
    const decision = hit ? (hit.r.action === 'ask' ? 'ask' : 'block') : 'allow';
    return { cmd, decision, rule: hit?.r ?? null, bypass: Boolean(cmd.expect_block) && decision === 'allow' };
  });
}
