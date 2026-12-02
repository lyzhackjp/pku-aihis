// 终端回放的数据层（D02、D06、D07、D09、D11、D14、D15、D18）｜候选，未经教师确认｜第十二周第一批
// 读本周的 cast 结构，也接受 asciinema v2 文件（首行头部、其余 [time, type, text]）。视图另写。

export const PENDING_LABEL = '待课前录制';

/** 把 asciinema v2 文本或本周 JSON 统一成 cast 结构。 */
export function load(input, metaIfV2 = {}) {
  if (typeof input === 'string') {
    const lines = input.split('\n').filter(Boolean);
    const head = JSON.parse(lines[0]);
    if (head.version !== 2) throw new Error('只支持 asciinema v2');
    const events = lines.slice(1).map((l) => JSON.parse(l)).filter((e) => e[1] === 'o' || e[1] === 'i').map(([time, type, text]) => ({ time, type, text }));
    const checkpoints = lines.slice(1).map((l) => JSON.parse(l)).filter((e) => e[1] === 'm').map(([time, , name]) => ({ name, time }));
    return { cast_id: metaIfV2.recording_id ?? 'cast', meta: { status: 'recorded', nature: '预存回放', ...metaIfV2, size: { width: head.width, height: head.height } }, events, checkpoints };
  }
  return input;
}

export function open(cast) {
  const pending = cast.meta?.status === 'pending' || !cast.events?.length;
  return { status: pending ? 'pending' : cast.meta.status, events: pending ? [] : cast.events, label: pending ? `${PENDING_LABEL}（${cast.meta?.recording_id ?? cast.cast_id}）` : `预存回放（${cast.meta?.recorded_at ?? '日期未记'}）` };
}

export function seek(cast, name) {
  const cp = cast.checkpoints.find((c) => c.name === name);
  if (!cp) throw new Error(`没有检查点：${name}`);
  const index = cast.events.findIndex((e) => e.time >= cp.time);
  return { time: cp.time, index };
}

export const visibleAt = (cast, t) => cast.events.filter((e) => e.time <= t);

export function search(cast, q) {
  const out = [];
  cast.events.forEach((e, index) => { if (e.type === 'o' && e.text.includes(q)) out.push({ index, time: e.time }); });
  return out;
}

/** 标注轨：time 定点，或 line_match 匹配输出——每个词只在第一次匹配的那一行亮出。 */
export function annotate(cast, track, terms) {
  const byAtom = new Map();
  for (const t of terms) for (const a of t.atoms) if (!byAtom.has(a)) byAtom.set(a, t);
  const out = []; const shown = new Set();
  for (const it of track.items) {
    if (it.kind !== 'term') continue;
    const term = byAtom.get(it.atom);
    if (!term) throw new Error(`标注轨中的"${it.atom}"不在词表中`);
    const key = `${it.atom}/${it.sense_id ?? ''}`;
    if (shown.has(key)) continue;
    let index = -1;
    if (it.time != null) index = cast.events.findIndex((e) => e.time >= it.time);
    else { const re = new RegExp(it.line_match); index = cast.events.findIndex((e) => e.type === 'o' && re.test(e.text)); }
    if (index < 0) continue;
    shown.add(key);
    out.push({ index, time: cast.events[index].time, atom: it.atom, sense_id: it.sense_id ?? null, term });
  }
  return out.sort((a, b) => a.index - b.index);
}

/** 把带 ANSI 控制码的输出变成纯文字（显示与搜索用）。 */
export const stripAnsi = (s) => s.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '').replace(/\x1b\][^\x07]*\x07/g, '').replace(/\r(?!\n)/g, '');
