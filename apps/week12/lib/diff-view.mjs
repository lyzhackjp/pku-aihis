// 统一格式 diff 的解析（D07）｜候选，未经教师确认｜第十二周第一批
export function parseUnifiedDiff(text) {
  const files = []; let f = null; let h = null; let oldNo = 0; let newNo = 0;
  for (const line of text.split('\n')) {
    if (line.startsWith('diff --git ')) { f = { header: line, from: null, to: null, hunks: [], added: 0, removed: 0 }; files.push(f); h = null; continue; }
    if (!f) continue;
    if (line.startsWith('--- ')) { f.from = line.slice(4).replace(/^a\//, ''); continue; }
    if (line.startsWith('+++ ')) { f.to = line.slice(4).replace(/^b\//, ''); continue; }
    const m = line.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@(.*)$/);
    if (m) { oldNo = +m[1]; newNo = +m[2]; h = { header: line, context: m[3].trim(), lines: [] }; f.hunks.push(h); continue; }
    if (!h) continue;
    if (line.startsWith('+')) { h.lines.push({ kind: 'add', text: line.slice(1), new: newNo++ }); f.added++; }
    else if (line.startsWith('-')) { h.lines.push({ kind: 'del', text: line.slice(1), old: oldNo++ }); f.removed++; }
    else if (line.startsWith(' ') || line === '') { h.lines.push({ kind: 'ctx', text: line.slice(1), old: oldNo++, new: newNo++ }); }
  }
  return files;
}
