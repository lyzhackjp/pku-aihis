// 候选，未经教师确认。
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { bm25 } from "../src/lib/math.ts";
import { scopeStamp } from "../src/lib/evidence-steps.ts";
import {
  appResult,
  canFinish,
  validateMove,
  poolCounts,
  searchEvents,
  candidates,
  inScope,
  literalCounts,
  checkNotes,
} from "../src/lib/claim-check.ts";
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8");
const data = (k) => JSON.parse(read("../src/assets/data/" + k + ".json"));
const tools = data("tools"),
  { records: docs } = data("corpus");
const [a, b] = [docs[0].id, "extra.甲/1"];
const cite = (...xs) => xs.map((x) => "[" + x + "]").join("");
test("页表、归节和讲者备注对齐", () => {
  const html = read("../src/index.html"),
    map = JSON.parse(read("../../../docs/week03/page-map.json"));
  for (const [i, p] of data("pages").slice(20, 25).entries()) {
    assert.equal(p.id, "D" + (24 + i));
    for (const key of [
      "id",
      "section",
      "title",
      "notes",
      "evidence",
      "action",
      "mode",
    ])
      assert.equal(map[20 + i][key], p[key]);
    assert.ok(
      html.includes(
        'notes="' + p.notes + '"><lesson-lab demo-id="' + p.id + '"',
      ),
    );
  }
});
for (const [i, [readIds, refs, pass]] of [
  [[a], [a], true],
  [[a], [docs[4].id], false],
  [[b], [b], true],
  [[a], [a, b], false],
  [[a], [a, docs[4].id], false],
  [[], [a], false],
  [[a, b], [a, b], true],
].entries())
  test("D24 结束判断 " + (i + 1), () =>
    assert.equal(!canFinish(cite(...refs), readIds), pass),
  );
test("D24 残缺、空白、嵌套、全角混入均拒绝", () => {
  for (const x of ["", "[]", "[[x]]", "[x][", "[x]【y】", "[x][ ]", "[x]［y］"])
    assert.ok(canFinish(x, ["x"]));
});
test("D24 先检再读，不接受重复或未知动作", () => {
  const s = { tool: "search", query: "信仰" },
    r = { tool: "read", id: b },
    o = [{ action: s, result: [{ id: b }] }];
  assert.ok(validateMove(r, []));
  assert.equal(validateMove(r, o), "");
  assert.ok(validateMove(s, o));
  assert.ok(validateMove({ tool: "bad" }, o));
  o.push({ action: r, result: { id: b } });
  assert.ok(validateMove(r, o));
  assert.equal(validateMove({ tool: "finish", answer: cite(b) }, o), "");
});
test("D24 回放逐步检查真实检索、读取与引用", () => {
  const sample = data("model-examples").examples.find(
      (x) => x.demo_id === "D24",
    ),
    o = [];
  for (const e of sample.trace.filter((x) => x.event === "model_proposal")) {
    assert.equal(validateMove(e.action, o), "");
    const result = sample.trace.find(
      (t) => t.turn === e.turn && t.event === "tool_result",
    )?.result;
    if (e.action.tool === "read")
      assert.equal(result.text, docs.find((d) => d.id === result.id).text);
    o.push({ action: e.action, result });
  }
});
for (const id of ["D25", "D26", "D27"])
  test(id + " 应用校验拒绝错题及错服务", () => {
    const r = tools[id].result;
    assert.equal(appResult(id, r, r.query), r);
    assert.throws(() => appResult(id, r, "无关"));
    assert.throws(() => appResult(id, { ...r, tool: "unknown" }, r.query));
  });
test("D25 按检索日志统计，分支空仍有返回", () => {
  const r = tools.D25.result;
  assert.deepEqual(poolCounts(r), [5, 3, 0]);
  assert.deepEqual(
    searchEvents(r).map((x) => x.ids.length),
    [3, 2],
  );
  for (const x of candidates(r))
    assert.equal(docs.find((d) => d.id === x.arxiv_id).text, x.abstract);
});
test("D26 不把内部标识当作片段号", () => {
  const r = tools.D26.result;
  assert.equal(r.records, 5);
  assert.equal(r.sources.length, 1);
  const id = r.sources[0].title.split(" ")[0];
  assert.equal(
    docs.find((d) => d.id === id).text.replace(/\s/g, ""),
    r.sources[0].text.replace(/\s/g, ""),
  );
  assert.ok(r.answer.includes(id));
  assert.ok(r.answer.includes("pqac-"));
});
test("D27 单题两句与另一次报告打分分列", () => {
  const r = tools.D27.result;
  assert.equal(r.input.response.split("。").filter(Boolean).length, 2);
  assert.deepEqual(r.results_detail.results[0].retrieved2response, [
    ["Entailment"],
    ["Neutral"],
  ]);
  assert.notEqual(r.query, r.benchmark.query);
  assert.equal(r.benchmark.evaluation.overall_score, 0.2);
  assert.throws(() =>
    appResult(
      "D27",
      { ...r, results_detail: { metrics: r.results_detail.metrics } },
      r.query,
    ),
  );
});
const pool = (f) => docs.filter((d) => inScope(d, f));
test("D28 署名、异写与去重", () => {
  const rows = pool([0, 0, 0]);
  assert.equal(rows.length, 12);
  assert.deepEqual(literalCounts(rows), [2, 3, 4]);
  assert.equal(bm25(rows, "宗教 宗敎").length, 4);
  assert.ok(!rows.some((d) => d.id.startsWith("JP17")));
});
test("D28 记录年与文体交集，缺年不填补", () => {
  assert.deepEqual(
    pool([0, 3, 2]).map((d) => d.id),
    ["JP12-p0017-01"],
  );
  assert.equal(pool([0, 4, 1]).length, 1);
  assert.equal(bm25(pool([0, 0, 3]), "宗教").length, 0);
});
test("D28 笔记验证语料与排序，不能挪用另一条或倒换范围", async () => {
  const filters = [0, 3, 2],
    query = "宗敎",
    ids = bm25(pool(filters), query).map((r) => r.id),
    stamp = await scopeStamp(docs);
  const entry = {
    filters,
    query,
    id: ids[0],
    ids,
    verdict: 2,
    note: "只据本段",
  };
  const load = (round, hash = stamp) =>
    checkNotes(
      { format: "week03/notes/1", stamp: hash, rounds: [round] },
      stamp,
      docs,
      bm25,
    );
  assert.deepEqual(load(entry), [entry]);
  assert.throws(() => load(entry, "错库"));
  for (const change of [
    { filters: [0, -1, 1] },
    { verdict: 0 },
    { ids: [] },
    { id: a },
    { note: "" },
  ])
    assert.throws(() => load({ ...entry, ...change }));
});
