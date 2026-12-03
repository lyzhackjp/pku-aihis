// 依赖树（D03、D06）｜候选，未经教师确认｜第十二周第一批
// 直接读 Cargo.lock 建树，用 Cargo.toml 区分正式依赖与开发依赖；也读 cargo tree、uv tree 的文本输出。
// 只解析本课用到的 TOML 子集（表头、键＝值、内联表），不是通用 TOML 解析器。

function sections(text) {
  const out = []; let cur = { name: '', lines: [] };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+#.*$/, '');
    const h = line.match(/^\s*(\[\[?)([^\]]+)\]\]?\s*$/);
    if (h) { out.push(cur); cur = { name: h[2].trim(), array: h[1] === '[[', lines: [] }; continue; }
    cur.lines.push(line);
  }
  out.push(cur);
  return out;
}
const keysOf = (lines) => {
  const ks = []; let depth = 0;
  for (const l of lines) {
    if (depth === 0) { const m = l.match(/^\s*([A-Za-z0-9_.-]+|"[^"]+")\s*=/); if (m) ks.push(m[1].replace(/"/g, '')); }
    depth += (l.match(/[[{]/g) || []).length - (l.match(/[\]}]/g) || []).length;
  }
  return ks;
};

export function parseCargoToml(text) {
  const s = sections(text);
  const get = (n) => s.filter((x) => x.name === n).flatMap((x) => keysOf(x.lines));
  return { dependencies: get('dependencies'), devDependencies: get('dev-dependencies'), buildDependencies: get('build-dependencies') };
}

export function parseCargoLock(text) {
  const pk = [];
  for (const sec of sections(text).filter((x) => x.name === 'package' && x.array)) {
    const body = sec.lines.join('\n');
    const name = body.match(/^name = "([^"]+)"/m)?.[1];
    const version = body.match(/^version = "([^"]+)"/m)?.[1];
    const dm = body.match(/^dependencies = \[([\s\S]*?)\]/m);
    const dependencies = dm ? [...dm[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]) : [];
    pk.push({ name, version, dependencies });
  }
  return pk;
}

/** 从锁文件建树（每个包只展开一次，重复出现的标 seen）。toml 用来标出根包的 dev 依赖。 */
export function buildTree(lock, rootName, toml = null) {
  const byName = new Map();
  for (const p of lock) { if (!byName.has(p.name)) byName.set(p.name, []); byName.get(p.name).push(p); }
  const resolve = (spec) => {
    const [name, version] = spec.split(' ');
    const cands = byName.get(name) ?? [];
    return (version ? cands.find((c) => c.version === version) : cands[0]) ?? { name, version: version ?? null, dependencies: [] };
  };
  const root = resolve(rootName);
  const dev = new Set(toml?.devDependencies ?? []);
  const nodes = [{ name: root.name, version: root.version, depth: 0, parent: null, kind: 'normal' }];
  const expanded = new Set([`${root.name}@${root.version}`]);
  const walk = (pkg, depth, kindOfBranch) => {
    for (const spec of pkg.dependencies) {
      const d = resolve(spec);
      const kind = depth === 1 ? (dev.has(d.name) ? 'dev' : 'normal') : kindOfBranch;
      const key = `${d.name}@${d.version}`;
      const seen = expanded.has(key);
      nodes.push({ name: d.name, version: d.version, depth, parent: pkg.name, kind, ...(seen ? { seen: true } : {}) });
      if (!seen) { expanded.add(key); walk(d, depth + 1, kind); }
    }
  };
  walk(root, 1, 'normal');
  const d1 = nodes.filter((n) => n.depth === 1);
  return { tool: 'cargo', root: root.name, nodes,
    counts: { direct: d1.filter((n) => n.kind === 'normal').length, dev: d1.filter((n) => n.kind === 'dev').length, lock_packages: lock.length } };
}

/** cargo tree 与 uv tree 的文本都用"├── └── │"画树；按缩进推深度。cargo 的 "[dev-dependencies]" 行切换 kind。 */
function parseTreeText(text, tool) {
  const nodes = []; const stack = []; let kind = 'normal';
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim()) continue;
    const sec = raw.match(/^\s*[│ ]*\[(dev-|build-)?dependencies\]/);
    if (sec) { kind = sec[1] === 'dev-' ? 'dev' : sec[1] === 'build-' ? 'build' : 'normal'; continue; }
    const m = raw.match(/^((?:[│ ] {3}|    )*)(?:[├└]── )?(.+)$/);
    const prefixLen = m[1].length + (raw.includes('── ') ? 4 : 0);
    const depth = prefixLen / 4;
    const [name, ver] = m[2].replace(/ \(\*\)$/, '').split(/\s+/);
    stack.length = depth;
    nodes.push({ name, version: ver ? ver.replace(/^v/, '') : null, depth, parent: depth ? stack[depth - 1] : null, kind: depth ? kind : 'normal', ...(m[2].endsWith('(*)') ? { seen: true } : {}) });
    stack[depth] = name;
    if (depth === 0) kind = 'normal';
  }
  return { tool, root: nodes[0]?.name, nodes };
}
export const parseCargoTree = (t) => parseTreeText(t, 'cargo');
export const parseUvTree = (t) => parseTreeText(t, 'uv');
