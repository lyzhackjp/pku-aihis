// 简化的模糊测试（D13；扩充部分乙三）｜候选，未经教师确认｜第十二周第一批
// 预置解析器是教学构造，带一处故意留下的缺陷：小块宽为 0 时 new Array(Infinity) 抛 RangeError。
// 变异是随机的，不是覆盖率引导（覆盖率引导在进阶层用预存回放）。
import { rng } from './rng.mjs';

export const DEFECT = '小块宽为 0 时没有检查，按宽度建数组时崩溃（教学构造）';

export function parseInfo(text) {
  let j;
  try { j = JSON.parse(text); } catch { return { ok: false, error: 'format', reason: '不是 JSON' }; }
  if (!j || typeof j !== 'object') return { ok: false, error: 'format', reason: '不是对象' };
  const { width, height } = j;
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) return { ok: false, error: 'format', reason: '缺少或不合法的 width／height' };
  const t = Array.isArray(j.tiles) && j.tiles[0];
  if (!t || typeof t.width !== 'number') return { ok: false, error: 'format', reason: '缺少 tiles[0].width' };
  const tileWidth = t.width; const tileHeight = t.height ?? t.width;
  // ↓ 缺陷：没有检查 tileWidth > 0
  const columns = new Array(Math.ceil(width / tileWidth));
  return { ok: true, width, height, tileWidth, tileHeight, columns: columns.length, scaleFactors: t.scaleFactors ?? [1] };
}

const OPS = [
  (s, r) => s.slice(0, r.int(0, s.length - 1)),                                         // 截断
  (s, r) => { const i = r.int(0, s.length - 1); return s.slice(0, i) + s.slice(i + 1); }, // 删一个字符
  (s, r) => { const i = r.int(0, s.length - 1); return s.slice(0, i) + String.fromCharCode(r.int(32, 126)) + s.slice(i + 1); }, // 换一个字符
  (s, r) => { const m = [...s.matchAll(/\d+/g)]; if (!m.length) return s; const x = r.pick(m); return s.slice(0, x.index) + r.pick(['0', '-1', '99999999999', '1.5']) + s.slice(x.index + x[0].length); }, // 换一个数
  (s, r) => { const i = r.int(0, s.length - 1); const k = r.int(1, 20); return s.slice(0, i) + s.slice(i, i + k).repeat(2) + s.slice(i + k); }, // 重复一段
];

export function mutate(text, r) { return r.pick(OPS)(text, r); }

export function run(seedText, { seed = 1, n = 1000 } = {}) {
  const r = rng(seed);
  const counts = { ok: 0, format: 0, crash: 0 }; const crashes = []; const seen = new Set();
  for (let i = 0; i < n; i++) {
    const input = mutate(seedText, r);
    try {
      const out = parseInfo(input);
      counts[out.ok ? 'ok' : 'format']++;
    } catch (e) {
      counts.crash++;
      if (!seen.has(input)) { seen.add(input); crashes.push({ index: i, input, error: { name: e.name, message: e.message } }); }
    }
  }
  return { counts, crashes };
}
