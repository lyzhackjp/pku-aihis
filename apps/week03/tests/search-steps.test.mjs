// 候选，未经教师确认。
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  contextWindow,
  sparseScore,
  booleanHits,
  geometry,
  agreement,
  restoreSettings,
} from "../src/lib/search-steps.ts";
import { bm25, rankVectors, rrf, cosine } from "../src/lib/math.ts";
const load = (name) =>
  JSON.parse(
    fs.readFileSync(
      new URL("../src/assets/data/" + name + ".json", import.meta.url),
    ),
  );
const { records, queries } = load("corpus");
const sparse = load("neural-sparse");
const exact = rankVectors(records, queries[0].vector),
  lexical = bm25(records, "宗教");
test("中心按位置选择，边缘不补词", () => {
  assert.deepEqual(contextWindow(["甲", "乙", "甲", "丙"], 0), ["乙", "甲"]);
  assert.deepEqual(contextWindow(["甲"], 0), []);
});
test("剪枝用严格大于，点积按词号而非字面相乘", () => {
  const w = [
      { token_id: 1, token: "x", weight: 1 },
      { token_id: 2, token: "x", weight: 0.5 },
    ],
    q = [{ token_id: 2, token: "x", weight: 2 }];
  assert.equal(sparseScore(w, q, 0.5).score, 0);
  assert.equal(sparseScore(w, q, 0.45).score, 1);
});
test("真实稀疏权重，剪枝后逐词复算", () => {
  const w = sparse.records[0].weights,
    q = sparse.queries[0].weights;
  for (const cut of [0.1, 0.55, 0.9]) {
    const r = sparseScore(w, q, cut);
    assert.equal(
      r.kept.length,
      w.filter((t) => t.weight > w[0].weight * cut).length,
    );
    assert.ok(
      Math.abs(
        r.score -
          r.kept.reduce(
            (a, t) =>
              a +
              t.weight *
                (q.find((x) => x.token_id === t.token_id)?.weight || 0),
            0,
          ),
      ) < 1e-10,
    );
  }
});
test("字面布尔交、并、差与空词", () => {
  const d = ["宗教信仰", "宗教", "信仰", "宗敎"].map((text) => ({ text }));
  assert.deepEqual(
    booleanHits(d, "宗教", "信仰").map((a) => a.length),
    [1, 3, 1],
  );
  assert.deepEqual(booleanHits(d, "", "信仰"), []);
});
test("宗教七条，去掉长度因素后同词频并列，编号打破平局", () => {
  const rows = bm25(records, "宗教", { b: 0 });
  assert.equal(lexical.length, 7);
  assert.equal(lexical[3].id, rows[4].id);
  assert.equal(rows[3].id, lexical[4].id);
  assert.equal(rows[3].score, rows[4].score);
  assert.equal(bm25(records, "").length, 0);
});
test("几何沙盘保持余弦，零向量拒算", () => {
  assert.equal(geometry(0.5, 1, 2).c, 0.5);
  assert.equal(geometry(0.5, 1, 2).dist2, 3);
  assert.equal(geometry(0.5, 1, 0), null);
});
test("全部实向量，按各维差的平方和验算 L2²", () => {
  const q = queries[0].vector;
  for (const { vector: d } of records) {
    const g = geometry(cosine(q, d), Math.hypot(...q), Math.hypot(...d));
    assert.ok(
      Math.abs(g.dist2 - q.reduce((s, x, i) => s + (x - d[i]) ** 2, 0)) < 1e-10,
    );
  }
});
test("重合只计前五，不能用第六位补，少于五条按实计", () => {
  const r = agreement(exact, exact.slice(1).concat(exact[0]));
  assert.equal(r.overlap, 4);
  assert.deepEqual(r.missed, [exact[0].id]);
  assert.equal(agreement(exact.slice(0, 2), exact).total, 2);
});
test("追加纯文字可进入关键词一路，缺席向量贡献为零", () => {
  const docs = records.concat({ id: "T", text: "宗教 宗教" });
  const result = rrf([
    bm25(docs, "宗教"),
    rankVectors(docs, queries[0].vector),
  ]).find((x) => x.id === "T");
  assert.equal(result.score, 1 / (60 + result.ranks[0]));
  assert.equal(result.ranks[1], undefined);
});
test("融合深度和 c 独立，任何一路都未取入时不增补", () => {
  const a = rrf([lexical, exact], 1),
    b = rrf([lexical, exact], 60);
  assert.notDeepEqual(
    a.slice(0, 5).map((x) => x.id),
    b.slice(0, 5).map((x) => x.id),
  );
  assert.equal(
    rrf([lexical.slice(0, 3), exact.slice(0, 3)]).length,
    new Set([...lexical.slice(0, 3), ...exact.slice(0, 3)].map((x) => x.id))
      .size,
  );
});
test("恢复仅接受范围内的数字设置，忽略自由文本", () => {
  const defaults = { b: 0.75, doc: 0 },
    rules = { b: [0, 1, 0.05], doc: [0, 26] };
  assert.deepEqual(
    restoreSettings(defaults, rules, '{"b":0.3,"doc":27,"text":"x"}'),
    { b: 0.3, doc: 0 },
  );
  assert.deepEqual(
    restoreSettings(defaults, rules, '{"b":0.333,"doc":-1}'),
    defaults,
  );
  assert.deepEqual(restoreSettings(defaults, rules, "bad"), defaults);
});
test("五页备注与页表一致，原顺序与教案定位齐备", () => {
  const html = fs.readFileSync(
    new URL("../src/index.html", import.meta.url),
    "utf8",
  );
  const rows = load("pages").slice(5, 10);
  assert.deepEqual(
    rows.map((x) => x.section),
    ["1.3", "2.1", "2.2", "2.2", "2.2"],
  );
  rows.forEach((x, i) => {
    assert.equal(x.id, "D0" + (5 + i));
    assert.ok(html.includes(x.notes));
    assert.ok(x.notes.includes(x.action) && x.notes.includes(x.evidence));
  });
});
import { editSegments } from "../src/lib/search-steps.ts";
test("分段编辑保持空串、换行、代理对和跨段命中", () => {
  for (const t of [
    "",
    "𠮷".repeat(35) + "宗教",
    "宗\r\n教",
    ...records.map((x) => x.text),
  ]) {
    const parts = editSegments(t);
    assert.equal(parts.join(""), t);
    assert.ok(parts.every((s) => Array.from(s).length <= 36));
    assert.deepEqual(parts.join("").match(/宗[教敎]/gu), t.match(/宗[教敎]/gu));
  }
});
