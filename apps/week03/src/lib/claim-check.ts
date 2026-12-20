// 候选，未经教师确认。只检查本轮取得的材料，不判断论证是否成立。
export function canFinish(answer: string, read: string[]) {
  if (!read.length) return "尚未读取材料";
  const ids = [...answer.matchAll(/\[([^\[\]]*)\]/gu)].map((m) => m[1]);
  if (!ids.length) return "缺少方括号引用";
  if (
    /[\[\]［］【】]/u.test(answer.replace(/\[[^\[\]]*\]/gu, "")) ||
    ids.some((id) => !id.trim() || /[\r\n]/u.test(id))
  )
    return "括号或编号格式有误";
  if (ids.some((id) => !read.includes(id))) return "包含未读编号";
  return "";
}
export function validateMove(action: any, observations: any[]) {
  if (action.tool === "finish")
    return canFinish(
      action.answer,
      observations
        .filter((o) => o.action.tool === "read")
        .map((o) => o.result.id),
    );
  if (action.tool === "read") {
    if (
      !observations.some(
        (o) =>
          o.action.tool === "search" &&
          o.result.some((r: any) => r.id === action.id),
      )
    )
      return "该编号尚未检出";
    if (
      observations.some(
        (o) => o.action.tool === "read" && o.result.id === action.id,
      )
    )
      return "重复读取同一段";
  } else if (action.tool === "search") {
    if (
      observations.some(
        (o) =>
          o.action.tool === "search" &&
          o.action.query.trim() === action.query.trim(),
      )
    )
      return "重复查询";
  } else return "未知动作";
  return "";
}
export function searchEvents(r: any) {
  return r.trace.filter((t: any) => t.action === "local_corpus_search");
}
export function candidates(r: any) {
  return Object.values(r.tree.child).flat() as any[];
}
export function poolCounts(r: any) {
  const ids = searchEvents(r).flatMap((e: any) => e.ids),
    rows = candidates(r);
  return [
    ids.length,
    new Set(ids).size,
    rows.filter((x) => x.select_score === 1).length,
  ];
}
export function appResult(code: string, r: any, q: string) {
  if (
    !r ||
    r.query !== q ||
    typeof r.model !== "string" ||
    !Number.isFinite(r.seconds) ||
    typeof r.run_at !== "string" ||
    !r.version
  )
    throw Error();
  if (
    code === "D25" &&
    r.tool === "pasa" &&
    Array.isArray(r.trace) &&
    r.tree?.child &&
    Object.values(r.tree.child).every(Array.isArray) &&
    searchEvents(r).every(
      (e) =>
        typeof e.query === "string" &&
        Array.isArray(e.ids) &&
        e.ids.every((x) => typeof x === "string"),
    ) &&
    candidates(r).every(
      (e) =>
        typeof e?.arxiv_id === "string" &&
        typeof e.abstract === "string" &&
        [0, 1].includes(e.select_score),
    )
  )
    return r;
  if (
    code === "D26" &&
    r.tool === "paperqa" &&
    Number.isInteger(r.records) &&
    r.records > 0 &&
    typeof r.answer === "string" &&
    Array.isArray(r.sources) &&
    r.sources.every((x) =>
      ["title", "text", "summary"].every((k) => typeof x?.[k] === "string"),
    )
  )
    return r;
  if (
    code === "D27" &&
    r.tool === "ragchecker" &&
    r.input?.query === q &&
    r.input?.response?.split("。").filter(Boolean).length === 2 &&
    Array.isArray(r.results_detail?.results?.[0]?.response_claims) &&
    r.results_detail.results[0].response_claims.every(
      (c, i) =>
        Array.isArray(c) &&
        Array.isArray(r.results_detail.results[0].retrieved2response?.[i]),
    ) &&
    typeof r.benchmark?.query === "string" &&
    typeof r.input.response === "string" &&
    typeof r.input.gt_answer === "string" &&
    typeof r.input.retrieved_context?.[0]?.text === "string" &&
    r.benchmark?.tool === "deepresearchbench" &&
    typeof r.benchmark.reference_answer === "string" &&
    typeof r.benchmark.test_answer === "string" &&
    Number.isFinite(r.benchmark.evaluation?.overall_score) &&
    Number.isFinite(
      r.results_detail?.metrics?.retriever_metrics?.claim_recall,
    ) &&
    Number.isFinite(r.results_detail?.metrics?.generator_metrics?.faithfulness)
  )
    return r;
  throw Error();
}
export const groups = ["井上署名", "全部材料", "章太炎相关"];
export const periods = [
  "所有年份",
  "1912 年前",
  "1912–1926",
  "1927 年起",
  "年份待核",
];
export const kinds = ["所有文体", "日记", "论说", "教科书", "其他待核"];
export function kindOf(d: any) {
  if (/日記|日记/.test(String(d.text_role || "") + d.title)) return 1;
  if (/教科書|教科书/.test(d.title)) return 3;
  if (["JP12", "JP13", "JP16"].includes(d.source_id) && d.text_role === "正文")
    return 2;
  return 4;
}
export function inScope(d: any, filters: number[]) {
  const [group, year, kind] = filters;
  const period = !Number.isInteger(d.year)
    ? 4
    : d.year < 1912
      ? 1
      : d.year <= 1926
        ? 2
        : 3;
  return (
    (group === 1 ||
      (group === 0
        ? String(d.author || "").includes("井上哲次郎")
        : d.id.startsWith("ZT"))) &&
    (!year || year === period) &&
    (!kind || kind === kindOf(d))
  );
}
export function literalCounts(docs: any[]) {
  const plain = docs.filter((d) => d.text.includes("宗教")),
    old = docs.filter((d) => d.text.includes("宗敎"));
  return [plain.length, old.length, new Set([...plain, ...old]).size];
}
export const decisions = ["未判", "支持", "限制", "反对", "不足"];
export type Entry = {
  id: string;
  query: string;
  filters: number[];
  verdict: number;
  note: string;
  ids: string[];
};
export function checkNotes(
  data: any,
  stamp: string,
  docs: any[],
  rank: (rows: any[], query: string) => any[],
): Entry[] {
  if (
    data?.format !== "week03/notes/1" ||
    data.stamp !== stamp ||
    !Array.isArray(data.rounds) ||
    !data.rounds.length
  )
    throw Error();
  const ok = (i: number, n: number) => Number.isInteger(i) && i >= 0 && i < n;
  return data.rounds.map((x: any) => {
    if (
      typeof x?.note !== "string" ||
      !x.note.trim() ||
      typeof x.query !== "string" ||
      !x.query.trim() ||
      !ok(x.verdict, decisions.length) ||
      !x.verdict ||
      !Array.isArray(x.filters) ||
      x.filters.length !== 3 ||
      !x.filters.every((v, i) => ok(v, [groups, periods, kinds][i].length))
    )
      throw Error();
    const ids = rank(
      docs.filter((d) => inScope(d, x.filters)),
      x.query,
    ).map((d) => d.id);
    if (
      !ids.includes(x.id) ||
      JSON.stringify(x.ids) !== JSON.stringify(ids.slice(0, 5))
    )
      throw Error();
    return {
      id: x.id,
      query: x.query,
      filters: x.filters,
      ids: x.ids,
      note: x.note,
      verdict: x.verdict,
    };
  });
}
