// 候选，未经教师确认。第三周 D29–D32 的检索、比较与读回。
export const methods = ["原字", "合查异写", "BM25", "向量"];
export const groups = ["章太炎卷册", "井上相关", "全库"];
export const variants = (q: string) =>
  /宗[敎教]/.test(q)
    ? [
        ...new Set([
          q,
          q.replace(/宗[敎教]/g, "宗教"),
          q.replace(/宗[敎教]/g, "宗敎"),
        ]),
      ]
    : [q];
export function ranked(
  items: any[],
  q: number[],
  width: number,
  cosine: Function,
  exclude?: string,
) {
  const valid = (v: any) =>
    Array.isArray(v) &&
    v.length === width &&
    v.every(Number.isFinite) &&
    v.some((x) => x !== 0);
  if (!valid(q)) return [];
  return items
    .filter((x) => x.id !== exclude && valid(x.vector))
    .map((item) => ({ item, score: cosine(q, item.vector) as number }))
    .filter((x) => Number.isFinite(x.score))
    .sort((a, b) => b.score - a.score);
}
export function compare(
  docs: any[],
  queries: any[],
  query: string,
  method: number,
  bm25: Function,
  cosine: Function,
) {
  const q = query.trim(),
    vector = queries.find((x) => x.text === q)?.vector;
  const words = method === 1 ? variants(q) : [q];
  return ["ZT", "JP", ""].map((prefix) => {
    const pool = docs.filter(
      (d) => !prefix || String(d.source_id || "").startsWith(prefix),
    );
    const byId = new Map(pool.map((d) => [d.id, d]));
    const hits: { item: any; score: number }[] = !q
      ? []
      : method === 3
        ? ranked(pool, vector, vector?.length, cosine)
        : method === 2
          ? bm25(pool, q).map((r) => ({ item: byId.get(r.id), score: r.score }))
          : pool
              .filter((d) => words.some((w) => d.text.includes(w)))
              .map((item) => ({ item, score: 1 }));
    return { hits, total: pool.length, words, dimension: vector?.length || 0 };
  });
}
export function excerpt(text: string, words: string[], size = 36) {
  const positions = words
    .filter(Boolean)
    .map((word) => ({ i: text.indexOf(word), word }))
    .filter((x) => x.i >= 0)
    .sort((a, b) => a.i - b.i);
  const match = positions[0],
    chars = Array.from(text);
  const at = match ? Array.from(text.slice(0, match.i)).length : 0,
    len = match ? Array.from(match.word).length : 0;
  const left = Math.max(0, at - Math.min(10, Math.max(0, size - len))),
    end = left + size;
  return [
    (left ? "…" : "") + chars.slice(left, at).join(""),
    chars.slice(at, Math.min(end, at + len)).join(""),
    chars.slice(at + len, end).join("") + (end < chars.length ? "…" : ""),
  ];
}
export const modelIds = ["gemma3:4b", "qwen3-vl:4b-instruct-q4_K_M"];
export const names = ["OCR 转录", "人工描述", "Gemma 3", "Qwen3-VL"];
export function tables(
  items: any[],
  examples: any[],
  query: string,
  tokenize: Function,
) {
  const words = [...new Set<string>(tokenize(query, "word"))];
  return names.map((name, i) => {
    const rows = items.map((item, index) => {
      const sample =
        i < 2
          ? null
          : examples.find(
              (x) =>
                x.demo_id === "D30" &&
                x.image_id === item.id &&
                x.response.model === modelIds[i - 2],
            );
      const text =
        i === 0 ? item.ocr : i === 1 ? item.caption : sample?.response?.text;
      const found = words.filter((w) => text?.includes(w));
      return { item, index, text, sample, found };
    });
    return {
      name,
      words,
      rows,
      available: rows.filter((x) => x.text).length,
      hits: rows
        .filter((x) => x.found.length)
        .sort((a, b) => b.found.length - a.found.length),
    };
  });
}
export type Observation = {
  query: string;
  method: number;
  group: number;
  ids: string[];
  note: string;
};
export function unpack(
  data: any,
  stamp: string,
  resolve: (q: string, m: number) => ReturnType<typeof compare>,
) {
  if (
    data?.format !== "week03/comparison/1" ||
    data.stamp !== stamp ||
    !Array.isArray(data.rounds) ||
    !data.rounds.length ||
    data.rounds.length > 100
  )
    throw Error("笔记格式或材料不符");
  return data.rounds.map(({ query, method, group, ids, note }) => {
    if (
      typeof query !== "string" ||
      !query.trim() ||
      query.length > 64 ||
      typeof note !== "string" ||
      !note.trim() ||
      note.length > 300 ||
      !Number.isInteger(method) ||
      !methods[method] ||
      !Number.isInteger(group) ||
      !groups[group] ||
      !Array.isArray(ids) ||
      ids.length !== (group === 0 ? 2 : 1)
    )
      throw Error("笔记字段有误");
    const sets = resolve(query, method);
    ids.forEach((id, i) => {
      const hits = sets[group ? group - 1 : i].hits;
      if (hits.length ? !hits.some((x) => x.item.id === id) : id !== "")
        throw Error("所记材料与检索不符");
    });
    return { query, method, group, ids, note };
  }) as Observation[];
}

// 换标签不改变对象。仅在换材料时复位依赖该材料的游标。
export function readingPositions(
  pos: Record<string, number>,
  before: Record<string, number>,
  delta: Record<string, number>,
) {
  const out = { ...pos },
    changed = (k: string) => k in delta && delta[k] !== before[k];
  if (changed("photo") || changed("desc")) delete out.desc;
  if (changed("photo") || changed("example")) {
    delete out.answer;
    delete out.question;
  }
  if (changed("block") || changed("rank") || changed("query")) delete out.dim;
  if (changed("block")) out.tiles = Math.floor(delta.block / 12);
  return out;
}
// 会话里只记随课材料的数字位置。自由输入、新回答与笔记由学生自行导出。
export function publicPositions(pos: Record<string, number>) {
  const out: Record<string, number> = {};
  for (const key of [
    "answer",
    "question",
    "input",
    "desc",
    "dim",
    "tiles",
    "ku",
    "clip",
  ]) {
    if (Number.isInteger(pos[key]) && pos[key] >= 0 && pos[key] < 10000)
      out[key] = pos[key];
  }
  return out;
}
