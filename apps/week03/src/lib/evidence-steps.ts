// 候选，未经教师确认。第三周 D10–D14。
type Row = { id: string };
type Grades = Record<string, number>;
export function pool(docs: Row[], hits: Row[], grades: Grades) {
  const order = new Map(hits.map(({ id }, i) => [id, i + 1]));
  const rows = docs
    .map(({ id }) => ({ id, rank: order.get(id), grade: grades[id] }))
    .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity));
  const judged = rows.filter((x) => x.grade !== undefined);
  const ideal = judged
    .slice()
    .sort((a, b) => b.grade - a.grade)
    .slice(0, 5);
  const relevant = judged.filter((x) => x.grade > 0);
  const found = relevant.filter((x) => x.rank <= 5).length;
  return {
    rows,
    ideal,
    found,
    judged: judged.length,
    total: relevant.length,
    recall:
      judged.length === docs.length && relevant.length
        ? found / relevant.length
        : null,
  };
}
export function contribution(rank: number, grade?: number) {
  return (2 ** (grade ?? 0) - 1) / Math.log2(rank + 1);
}
export async function scopeStamp(docs: any[]) {
  const bytes = new TextEncoder().encode(
    JSON.stringify(docs.map(({ vector, ...d }) => d)),
  );
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}
export function restoreJudgments(data: any, stamp: string, docs: Row[]) {
  const ids = new Set(docs.map((d) => d.id));
  const record = (o: any) => o && typeof o === "object" && !Array.isArray(o);
  if (
    data?.format !== "week03/qrels/1" ||
    data.stamp !== stamp ||
    typeof data.query !== "string" ||
    !data.query.trim() ||
    data.query.length > 160 ||
    typeof data.question !== "string" ||
    !data.question.trim() ||
    data.question.length > 160 ||
    !record(data.qrels) ||
    !record(data.reasons) ||
    !Object.entries(data.qrels).every(
      ([id, v]) => ids.has(id) && [0, 1, 2].includes(v as number),
    ) ||
    !Object.entries(data.reasons).every(
      ([id, v]) => ids.has(id) && typeof v === "string" && v.length <= 180,
    )
  )
    throw Error("判断文件或材料范围不符，保留原判断。");
  return {
    qrels: Object.assign(Object.create(null), data.qrels),
    reasons: Object.assign(Object.create(null), data.reasons),
    query: data.query,
    question: data.question,
  };
}
export function updateContext(hits: Row[], ids: string[], key: string) {
  const next = new Set(ids);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  return hits.map((r) => r.id).filter((id) => next.has(id));
}
// D14 的回答和来源按标点分段。段界只用于展示，不删改原记录。
export function appPassages(text: string, limit: 50 | 60 = 60) {
  const chars = Array.from(text);
  const parts: string[] = [];
  for (let start = 0; start < chars.length; ) {
    let end = Math.min(chars.length, start + limit);
    if (end < chars.length) {
      for (let j = end; j > start; j--) {
        if (/[。！？；，、\n]/u.test(chars[j - 1])) {
          end = j;
          break;
        }
      }
    }
    parts.push(chars.slice(start, end).join(""));
    start = end;
  }
  return parts.length ? parts : [""];
}
export function appSource(r: any) {
  const text = typeof r?.text === "string" ? r.text : "";
  const id = text.match(/片段编号[:：]\s*([^\s]+)/)?.[1] || r?.id || "";
  const body = text
    .split(/标题[:：][^\n]*\n+/)
    .slice(1)
    .join("\n")
    .trim();
  return { id: String(id), body: body || text };
}
export function contrast(exact: Row[], near: Row[]) {
  const a = exact.slice(0, 5),
    b = near.slice(0, 5);
  return {
    common: a.filter((x) => b.some((y) => y.id === x.id)).length,
    k: a.length,
  };
}
export function summary(s: string, n = 22) {
  const a = Array.from(s);
  return a.length > n ? a.slice(0, n - 1).join("") + "…" : s;
}
export function checkRun(d: any) {
  if (
    d?.format !== "week03/run/1" ||
    typeof d.query !== "string" ||
    !Array.isArray(d.contextIds) ||
    !Array.isArray(d.logs) ||
    !Array.isArray(d.candidates) ||
    typeof d.answer !== "string" ||
    !d.contextIds.every(
      (id: any) => typeof id === "string" && d.candidates.includes(id),
    )
  )
    throw Error("运行记录格式不符。");
  return JSON.stringify(d);
}
