// 候选，未经教师确认。第三周多轮检索与证据核对。
export const ids = ["D15", "D18", "D21", "D22", "D23"];
export function overlap(a: any, b: any, n = 3) {
  if (a.query !== b.query || a.records !== b.records) return null;
  const ref = new Set(a.results.slice(0, n).map((x) => x.id));
  return b.results
    .slice(0, n)
    .filter((x) => ref.has(x.id))
    .map((x) => x.id);
}
export function metric(id: string) {
  return {
    D15: "CJK 分析 · BM25",
    D16: "神经稀疏 · 点积",
    D17: "连续双字 · BM25",
    D18: "余弦距离 ↓ 小者近",
    D19: "余弦相似度 ↑ 大者近",
    D20: "distance 存相似度 ↑ 大者近",
  }[id];
}
export function checkTool(x: any, slug: string, q: string) {
  if (
    !x ||
    x.query !== q ||
    x.tool !== (slug === "deep-research" ? "deepresearch" : slug) ||
    x.error
  )
    throw Error("工具或查询不符");
  if (slug === "deep-research") {
    if (
      typeof x.answer !== "string" ||
      !x.answer.trim() ||
      !Array.isArray(x.trace) ||
      !x.trace.every(
        (t) =>
          t &&
          typeof t === "object" &&
          (!t.currentQuery || typeof t.currentQuery === "string"),
      ) ||
      ![x.learnings, x.visitedUrls].every(
        (a) => Array.isArray(a) && a.every((s) => typeof s === "string"),
      )
    )
      throw Error("研究记录不全");
  } else if (
    !Array.isArray(x.results) ||
    x.results.some(
      (r) =>
        typeof r?.id !== "string" ||
        !Number.isFinite(r.score) ||
        (r.text != null && typeof r.text !== "string"),
    )
  )
    throw Error("检索记录不全");
  return x;
}
const text = (x: any) => typeof x === "string" && !!x.trim();
export function graphFile(x: any) {
  if (
    !Array.isArray(x?.edges) ||
    x.edges.some(
      (e) =>
        ![e?.from, e?.to, e?.source].every(text) ||
        [e.type, e.cited_pages, e.locator, e.note, e.evidence].some(
          (v) => v != null && typeof v !== "string",
        ) ||
        /相似|共现|similar/i.test(e.type || ""),
    )
  )
    throw Error("每条引文须有起点、终点和出处。相似或共现关系请另存。");
  if (
    x.nodes !== undefined &&
    (!Array.isArray(x.nodes) ||
      x.nodes.some(
        (n) =>
          !text(n?.id) ||
          !text(n?.title) ||
          (n.role != null && typeof n.role !== "string"),
      ) ||
      new Set(x.nodes.map((n) => n.id)).size !== x.nodes.length)
  )
    throw Error("请检查节点编号和题名。");
  return x;
}
export function walk(edges: any[], seed: string, reverse: boolean) {
  return edges.filter((e) => e[reverse ? "to" : "from"] === seed);
}
export function traceCounts(trace: any[]) {
  const names = trace.map((t) => t.currentQuery).filter(text);
  return {
    events: trace.length,
    named: names.length,
    distinct: new Set(names).size,
  };
}
export function sourceId(url: string) {
  try {
    return new URL(url).searchParams.get("source") || "";
  } catch {
    return "";
  }
}
export function passages(text: string, limit = 54) {
  const a = Array.from(text || ""),
    parts: string[] = [];
  for (let start = 0; start < a.length; ) {
    let end = Math.min(start + limit, a.length);
    if (end < a.length) {
      for (let j = end; j > start + limit / 2; j--) {
        if (/[。！？，、；\s,.]/u.test(a[j - 1])) {
          end = j;
          break;
        }
      }
    }
    parts.push(a.slice(start, end).join(""));
    start = end;
  }
  return parts.length ? parts : [""];
}
export function movement(before: any[], after: any[]) {
  return after.slice(0, 5).map(({ id, score }, i) => {
    const was = before.findIndex((r) => r.id === id);
    return {
      id,
      score,
      now: i + 1,
      was: was + 1,
      old: before[was]?.score,
      entered: was >= 5,
    };
  });
}
export function filterGroup(docs: any[], group: string) {
  return docs.filter((d) => group === "all" || d.source_id?.startsWith(group));
}
export function inquiryLocation(d: any, fallback: string) {
  if (
    d.source_id === "JP13" &&
    /^JP13-p0012-0[12]$/.test(d.id) &&
    d.printed_page != null &&
    d.pdf_page != null &&
    !d.locator
  )
    return `PDF 序 ${d.pdf_page} / 原刊第 ${d.printed_page} 页`;
  return fallback;
}
export function recordOpening(
  opened: Set<string>,
  page: string,
  tab: number,
  id: string,
) {
  // Only the trial, weights and top-five tabs belong to the feedback experiment.
  if (page === "D21" && [0, 1, 2].includes(tab)) opened.add(id);
}
export function roundSummary(r: any) {
  const opened =
    r.read === null ? "旧版未记回查" : "回查 " + r.read.length + " 条";
  return (
    opened +
    "，已判 " +
    (r.feedback?.length ?? "未记") +
    (r.feedback ? " 条" : "")
  );
}
export function checkLog(data: any, stamp: string) {
  const legacy = data?.format === "week03/rounds/1";
  if (
    (!legacy && data?.format !== "week03/rounds/2") ||
    data.stamp !== stamp ||
    !Array.isArray(data.rounds) ||
    data.rounds.some(
      (r: any) =>
        !text(r?.query) ||
        !["all", "JP", "ZT"].includes(r.group) ||
        typeof r.note !== "string" ||
        !Array.isArray(r.ids) ||
        !r.ids.every(text) ||
        !Array.isArray(r.before) ||
        !r.before.every(text) ||
        typeof r.reason !== "string" ||
        !(
          (!legacy && r.read === null) ||
          (Array.isArray(r.read) &&
            r.read.every(text) &&
            new Set(r.read).size === r.read.length)
        ) ||
        (!(legacy || r.read === null) && r.feedback === undefined) ||
        (r.feedback !== undefined &&
          (!Array.isArray(r.feedback) ||
            !r.feedback.every(
              (v: any) =>
                Array.isArray(v) &&
                v.length === 2 &&
                text(v[0]) &&
                [1, -1].includes(v[1]),
            ))),
    )
  )
    throw Error("记录格式或材料不符");
  // In v1 read contained marked IDs. Opening history cannot be inferred from those.
  return legacy
    ? data.rounds.map((r: any) => ({ ...r, read: null }))
    : data.rounds;
}
