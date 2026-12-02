// 去除个人信息的检查：回放、日志、截图说明、会话记录入库前必须通过｜候选，未经教师确认｜2026-12-02，第一步
// 查什么：本机用户名、主目录路径、主机名、邮箱、Key 与令牌。
// 用户名与主机名不写进仓库：运行时自动取本机的 os.userInfo().username 与 os.hostname()，
// 另可用 --deny 或 --deny-file（放在仓库之外）补充，例如教师常用的 GitHub 登录名之外的别名。
// 脚本只报告，不改文件；通过以后仍要人工复查（课前环境方案第五节）。

export const PATTERNS = [
  { kind: '主目录路径', re: /\/(?:Users|home)\/(?!runner\b|<|\{|\$)[A-Za-z0-9._-]+/g },
  { kind: '主目录路径', re: /[A-Za-z]:\\Users\\(?!runneradmin\b|Public\b|<)[A-Za-z0-9._ -]+/g },
  { kind: '主目录路径', re: /\/sessions\/[A-Za-z0-9._-]+/g },
  { kind: 'Key', re: /\bsk-[A-Za-z0-9_-]{12,}/g },
  { kind: '令牌', re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}/g },
  { kind: '令牌', re: /\bgithub_pat_[A-Za-z0-9_]{20,}/g },
  { kind: '令牌', re: /\bBearer\s+[A-Za-z0-9._~+/-]{16,}=*/g },
  { kind: 'Key', re: /\b[A-Z][A-Z0-9_]*(?:API_KEY|_TOKEN|_SECRET)\s*[=:]\s*["']?(?!\$|<|\*{3}|x{3}|\.\.\.|`|[、，。；])[^\s"'`、，。；]{8,}/g },
  { kind: '邮箱', re: /[A-Za-z0-9._%+-]+@(?!users\.noreply\.github\.com\b|example\.(?:com|org)\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g },
  { kind: '主机名', re: /\b[A-Za-z0-9-]+(?:-MacBook|-MBP|-iMac)[A-Za-z0-9-]*(?:\.local)?\b/gi },
];

// 系统通用账户名不算个人信息（CI 虚拟机、容器里的默认用户）
export const GENERIC = new Set(['root', 'runner', 'runneradmin', 'admin', 'user', 'demo', 'ubuntu', 'node', 'localhost', 'claude']);
// 'claude' 是 Claude 远程会话沙箱的主机名；教师 Mac 上自动加入的是 Mac 自己的主机名。
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const mask = (s) => (s.length <= 6 ? s[0] + '***' : s.slice(0, 3) + '***' + s.slice(-2));

/**
 * @param {string} text 文件内容
 * @param {{deny?: string[], allow?: RegExp[]}} opt deny：本机用户名、主机名等必须拦下的字符串（不区分大小写）
 * @returns {{kind:string, line:number, col:number, excerpt:string}[]}
 */
export function scanText(text, { deny = [], allow = [] } = {}) {
  const hits = [];
  const pats = [...PATTERNS];
  // 整词匹配（前后不是字母或数字），免得 "root" 一类短名误中 "root-commit"
  for (const d of deny.filter((x) => x && x.length >= 3 && !GENERIC.has(x.toLowerCase()))) {
    pats.push({ kind: '用户名或主机名', re: new RegExp(`(?<![A-Za-z0-9])${esc(d)}(?![A-Za-z0-9])`, 'gi') });
  }
  const lines = text.split(/\r?\n/);
  lines.forEach((ln, i) => {
    for (const { kind, re } of pats) {
      re.lastIndex = 0; let m;
      while ((m = re.exec(ln))) {
        if (allow.some((a) => a.test(m[0]))) continue;
        hits.push({ kind, line: i + 1, col: m.index + 1, excerpt: mask(m[0]) });
      }
    }
  });
  return hits;
}
