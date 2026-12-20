// 候选，未经教师确认。
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { rankVectors, rocchio, cosine } from "../src/lib/math.ts";
import {
  walk,
  graphFile,
  passages,
  checkLog,
  inquiryLocation,
  roundSummary,
  recordOpening,
  checkTool,
  sourceId,
  traceCounts,
  filterGroup,
  ids,
  overlap,
  metric,
  movement,
} from "../src/lib/inquiry.ts";
const read = (path) => fs.readFileSync(new URL(path, import.meta.url), "utf8");
const data = (name) => JSON.parse(read("../src/assets/data/" + name + ".json"));
const tools = data("tools"),
  { records: docs, queries } = data("corpus"),
  q = queries[0].vector;
const deep = tools.D23.result,
  graph = data("citations");
test("五页顺序、讲义归节、页题和讲者提示相符", () => {
  const pages = data("pages").slice(15, 20),
    map = JSON.parse(read("../../../docs/week03/page-map.json"));
  assert.deepEqual(
    pages.map((x) => x.id),
    ids,
  );
  for (const p of pages) {
    const m = map.find((x) => x.id === p.id);
    for (const field of [
      "title",
      "section",
      "action",
      "mode",
      "evidence",
      "notes",
    ])
      assert.equal(p[field], m[field]);
    assert.ok(
      read("../src/index.html").includes(
        'slide-id="' +
          p.id +
          '" header-title="' +
          p.title +
          '" kicker="' +
          p.id +
          " / 教案 " +
          p.section +
          '" theme="light" notes="' +
          p.notes +
          '"><' +
          (["D15", "D18"].includes(p.id) ? "tool-family" : "lesson-lab") +
          ' demo-id="' +
          p.id +
          '"',
      ),
    );
  }
});
for (let i = 15; i <= 20; i++)
  test("D" + i + " 核实保存工具、问题、来源及回读", () => {
    const { slug, result: r } = tools["D" + i];
    assert.deepEqual(checkTool(r, slug, "宗教"), r);
    assert.equal(r.records, 27);
    assert.equal(r.results.length, 5);
    for (const row of r.results) {
      const doc = docs.find((x) => x.id === row.id);
      assert.ok(doc);
      if (row.text) assert.equal(row.text, doc.text);
    }
    assert.throws(() => checkTool(r, slug, "新词"));
  });
test("前三同入一条和三条，换问题不能直接比", () => {
  const a = tools.D15.result;
  assert.deepEqual(overlap(a, tools.D16.result), [a.results[0].id]);
  assert.equal(overlap(a, tools.D17.result).length, 3);
  assert.equal(overlap(a, { ...a, query: "他题" }), null);
});
test("同向量余弦和距离对回 15 个返回值", () => {
  for (const id of ["D18", "D19", "D20"]) {
    for (const { id: x, score } of tools[id].result.results) {
      const c = cosine(q, docs.find((d) => d.id === x).vector);
      assert.ok(Math.abs((id === "D18" ? 1 - c : c) - score) < 0.00001);
    }
  }
  assert.match(metric("D20"), /distance.*大者近/);
});
test("混入无向量的文本后，检索与负例均不误计", () => {
  const all = [...docs, { id: "extra", source_id: "JP" }];
  const subset = filterGroup(all, "JP");
  assert.equal(rankVectors(subset, q).length, subset.length - 1);
  assert.ok(filterGroup(all, "ZT").every((x) => x.id.startsWith("ZT")));
  assert.deepEqual(
    rankVectors(docs, q).map((x) => x.id),
    rankVectors(all, rocchio(q, [], [])).map((x) => x.id),
  );
});
test("只标第六名相关，同一查询下进入前五，撤销可复原", () => {
  const a = rankVectors(docs, q),
    d = docs.find((x) => x.id === a[5].id);
  const plus = rankVectors(docs, rocchio(q, [d.vector], []));
  const minus = rankVectors(docs, rocchio(q, [], [d.vector]));
  assert.equal(plus[0].id, d.id);
  assert.ok(minus.findIndex((x) => x.id === d.id) > 5);
  assert.ok(movement(a, plus)[0].entered);
  assert.deepEqual(
    movement(a, a).map((x) => x.entered),
    Array(5).fill(false),
  );
});
test("日志只收同库同格式，拒绝缺失的轮次", () => {
  const r = {
    query: "宗教",
    group: "all",
    note: "札记",
    reason: "继续查找",
    read: [],
    ids: ["one"],
    before: ["one"],
  };
  const log = { format: "week03/rounds/1", stamp: "abc", rounds: [r] };
  assert.deepEqual(checkLog(log, "abc"), [{ ...r, read: null }]);
  assert.throws(() => checkLog(log, "xyz"));
  assert.throws(() => checkLog({ ...log, rounds: [null] }, "abc"));
});
test("沿两条脚注正反查，方向不随起点改变", () => {
  const g = graphFile(graph),
    e = g.edges[0];
  assert.equal(walk(g.edges, e.from, false).length, 1);
  assert.equal(walk(g.edges, e.to, true).length, 2);
  assert.equal(walk(g.edges, e.to, false).length, 0);
  assert.equal(docs.filter((d) => d.source_id === e.to).length, 2);
  assert.deepEqual(graphFile({ edges: [] }).edges, []);
});
test("缺定位、相似关系和冲突节点均拒收", () => {
  const e = { from: "X", to: "Y", source: "注一" };
  assert.equal(graphFile({ edges: [e] }).edges.length, 1);
  for (const v of [
    { ...e, source: " " },
    { ...e, type: "余弦相似" },
    null,
    { ...e, to: 3 },
  ])
    assert.throws(() => graphFile({ edges: [e, v] }));
  assert.throws(() =>
    graphFile({
      edges: [],
      nodes: [
        { id: "A", title: "甲" },
        { id: "A", title: "乙" },
      ],
    }),
  );
});
test("研究记录中 7 次进度只有 3 种查询，另核 12 条学习记录与 9 条访问项", () => {
  assert.deepEqual(traceCounts(deep.trace), {
    events: 7,
    named: 7,
    distinct: 3,
  });
  assert.equal(deep.learnings.length, 12);
  assert.equal(deep.visitedUrls.length, 9);
  for (const u of deep.visitedUrls)
    assert.ok(docs.some((x) => x.id === sourceId(u)));
  assert.equal(sourceId("not a url"), "");
  assert.match(deep.trace[5].currentQuery, /东亚协会.*机制/);
  assert.match(
    docs.find((d) => d.id === "JP01-p0031-01").text,
    /「教界春秋」を印刷所に送る、/,
  );
});
test("空进度可识别，损坏返回不能冒充有效运行", () => {
  const check = (x) => checkTool(x, "deep-research", deep.query);
  assert.deepEqual(check({ ...deep, trace: [] }).trace, []);
  assert.throws(() => check({ ...deep, trace: [null] }));
  assert.throws(() => check({ ...deep, answer: "" }));
  assert.throws(() => check({ error: "failed" }));
});
test("分段保全中英文、换行与补充平面文字", () => {
  for (const s of [
    deep.answer,
    ...deep.learnings,
    ...deep.trace.map((x) => x.currentQuery),
    "𠮷\n文".repeat(60),
  ]) {
    const p = passages(s, 42);
    assert.equal(p.join(""), s);
    assert.ok(p.every((x) => Array.from(x).length <= 42));
  }
});

test("只查原文、只做试判分别记入日志，导出后仍可区分", () => {
  const base = {
    query: "宗教",
    group: "all",
    note: "札记",
    reason: "停止",
    ids: ["one"],
    before: ["one"],
  };
  const a = { ...base, read: ["one"], feedback: [] };
  const b = { ...base, read: [], feedback: [["two", -1]] };
  const data = { format: "week03/rounds/2", stamp: "abc", rounds: [a, b] };
  const rows = checkLog(JSON.parse(JSON.stringify(data)), "abc");
  assert.deepEqual(rows, [a, b]);
  assert.deepEqual(rows.map(roundSummary), [
    "回查 1 条，已判 0 条",
    "回查 0 条，已判 1 条",
  ]);
  for (const row of [
    { ...a, read: ["one", "one"] },
    { ...a, feedback: [["one", 0]] },
    { ...a, read: undefined },
    { ...b, feedback: undefined },
  ])
    assert.throws(() => checkLog({ ...data, rounds: [row] }, "abc"));
});
test("旧日志保留试判，不能把旧版 read 当作回查", () => {
  const r = {
    query: "宗教",
    group: "all",
    note: "",
    reason: "继续查找",
    ids: ["one"],
    before: ["one"],
    read: ["two"],
    feedback: [["two", -1]],
  };
  const old = { format: "week03/rounds/1", stamp: "abc", rounds: [r] };
  const rows = checkLog(old, "abc");
  assert.equal(roundSummary(rows[0]), "旧版未记回查，已判 1 条");
  assert.deepEqual(
    checkLog({ ...old, format: "week03/rounds/2", rounds: rows }, "abc"),
    rows,
  );
});
test("JP13 两条同页原刊和 PDF 序分列，不改变书籍及自带定位", () => {
  const journal = docs.filter((d) => d.source_id === "JP13");
  assert.equal(journal.length, 2);
  for (const d of journal) {
    assert.equal(inquiryLocation(d, "原书 8"), "PDF 序 12 / 原刊第 8 页");
    assert.equal(inquiryLocation({ ...d, locator: "另本" }, "另本"), "另本");
  }
  assert.equal(inquiryLocation(docs[0], "原书 147"), "原书 147");
});

test("试判、权重、前五回查去重，模型页与其他实验独立", () => {
  const opened = new Set();
  for (const tab of [0, 1, 2, 4])
    recordOpening(opened, "D21", tab, "doc-" + tab);
  recordOpening(opened, "D21", 1, "doc-0");
  recordOpening(opened, "D23", 0, "other");
  assert.deepEqual([...opened], ["doc-0", "doc-1", "doc-2"]);
});
