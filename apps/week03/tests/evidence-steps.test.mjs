// 候选，未经教师确认。
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  pool,
  contribution,
  restoreJudgments,
  scopeStamp,
  updateContext,
  appSource,
  appPassages,
  contrast,
  checkRun,
} from "../src/lib/evidence-steps.ts";
import { bm25, metrics, rankVectors, mergeCorpus } from "../src/lib/math.ts";
import { citationCheck } from "../src/lib/model-client.ts";
const read = (key) =>
  JSON.parse(
    fs.readFileSync(
      new URL("../src/assets/data/" + key + ".json", import.meta.url),
    ),
  );
const corpus = read("corpus"),
  docs = corpus.records;
const hit = bm25(docs, "宗教"),
  ids = hit.map((x) => x.id),
  grades = { [ids[0]]: 1, [ids[5]]: 2 };
test("理想前五包括实际第六名，1 与 2 级都计相关", () => {
  const p = pool(docs, hit, grades);
  assert.equal(hit.length, 7);
  assert.equal(p.found, 1);
  assert.equal(p.total, 2);
  assert.equal(p.ideal[0].id, ids[5]);
  assert.equal(p.recall, null);
  const m = metrics(ids, grades, 5);
  assert.equal(m.precision, 0.2);
  assert.equal(m.unjudged, 4);
  assert.equal(m.ndcg, 1 / (3 + 1 / Math.log2(3)));
});
test("未判与无关、全零与全判", () => {
  const all = Object.fromEntries(docs.map((d) => [d.id, 0]));
  assert.equal(pool(docs, hit, all).recall, null);
  assert.equal(metrics(ids, all, 5).ndcg, null);
  assert.equal(metrics(ids, all, 5).unjudged, 0);
  Object.assign(all, grades);
  assert.equal(pool(docs, hit, all).recall, 0.5);
  delete all[ids[0]];
  assert.equal(pool(docs, hit, all).recall, null);
});
test("零命中和不足五条仍固定分母", () => {
  assert.equal(metrics(ids.slice(0, 1), grades, 5).precision, 0.2);
  assert.equal(metrics([], grades, 5).ndcg, 0);
  assert.equal(pool(docs, [], grades).rows.length, docs.length);
  assert.equal(contribution(1, 2), 3);
  assert.equal(contribution(3, 2), 1.5);
  assert.equal(contribution(3), 0);
});
test("读回核对次序、正文、判断和理由", async () => {
  const stamp = await scopeStamp(docs);
  const f = {
    format: "week03/qrels/1",
    stamp,
    query: "宗教",
    question: "怎样界定宗教？",
    qrels: grades,
    reasons: { [ids[0]]: "出现界说" },
  };
  const x = restoreJudgments(JSON.parse(JSON.stringify(f)), stamp, docs);
  assert.deepEqual({ ...x.qrels }, grades);
  assert.equal(x.reasons[ids[0]], "出现界说");
  assert.notEqual(stamp, await scopeStamp(docs.slice().reverse()));
  assert.notEqual(
    stamp,
    await scopeStamp([{ ...docs[0], text: "changed" }, ...docs.slice(1)]),
  );
  for (const patch of [
    { stamp: "wrong" },
    { qrels: { new: 2 } },
    { qrels: { [ids[1]]: 3 } },
    { query: " " },
    { reasons: { [ids[2]]: false } },
  ])
    assert.throws(() => restoreJudgments({ ...f, ...patch }, stamp, docs));
});
test("同名属性可作材料编号", () => {
  const data = {
    format: "week03/qrels/1",
    stamp: "a",
    query: "宗教",
    question: "词",
    qrels: { constructor: 2 },
    reasons: {},
  };
  const x = restoreJudgments(data, "a", [{ id: "constructor" }]);
  assert.equal(x.qrels.constructor, 2);
  assert.equal(x.qrels.toString, undefined);
});
test("前五重合按编号，不按同一位置计数", () => {
  assert.deepEqual(contrast(hit, hit.slice(0, 5).reverse()), {
    common: 5,
    k: 5,
  });
  assert.deepEqual(contrast(hit, hit.slice(1)), { common: 4, k: 5 });
  assert.deepEqual(contrast(hit.slice(0, 2), []), { common: 0, k: 2 });
});
test("无向量正文只改变字词一路，拒绝空向量", () => {
  const incoming = { id: "LAB", title: "课堂构造", text: "宗教 宗教" };
  const extra = mergeCorpus(corpus, { records: [incoming] });
  assert.equal(bm25(extra.records, "宗教").length, 8);
  assert.equal(rankVectors(extra.records, corpus.queries[0].vector).length, 27);
  for (const vector of [[], Array(384).fill(0)])
    assert.throws(() =>
      mergeCorpus(corpus, {
        manifest: corpus.manifest,
        records: [{ ...incoming, vector }],
      }),
    );
});
test("删去又选入时保留检索顺序，拒绝未命中编号", () => {
  const init = ids.slice(0, 3);
  const next = updateContext(hit, init, ids[0]);
  assert.deepEqual(next, init.slice(1));
  assert.deepEqual(updateContext(hit, next, ids[0]), init);
  assert.deepEqual(updateContext(hit, next, "unknown"), next);
  assert.deepEqual(updateContext(hit, [ids[0]], ids[0]), []);
});
test("三份 D13 旧回答有一份缺引，来源与请求对应", () => {
  const ex = read("model-examples").examples.filter((x) => x.demo_id === "D13");
  assert.equal(ex.length, 3);
  for (const x of ex)
    for (const id of x.context_ids) {
      assert.ok(x.request.messages.some((m) => m.content.includes(id)));
      assert.ok(docs.find((d) => d.id === id));
    }
  assert.deepEqual(
    ex.map((x) => citationCheck(x.response.text, x.context_ids).missing_ids),
    [false, true, false],
  );
});
test("读回记录与本次请求分离", () => {
  const d = {
    format: "week03/run/1",
    query: "宗教",
    candidates: ids,
    contextIds: ids.slice(1),
    logs: [],
    answer: "",
  };
  assert.deepEqual(JSON.parse(checkRun(d)), d);
  assert.throws(() => checkRun({ ...d, contextIds: ["lost"] }));
  assert.throws(() => checkRun({}));
});
test("D14 第二段同读编号、主语、判断和首条来源，回答与四条正文无损", () => {
  const x = read("tools").D14.result;
  const answer = appPassages(x.answer);
  assert.equal(answer.join(""), x.answer);
  assert.match(answer[1], /JP12-p0017-01.*“神社神道”具有“宗敎的性質”/);
  const sources = x.sources.map(appSource);
  assert.match(appPassages(sources[0].body, 50)[0], /神社崇拜.*宗敎的性質が伴ふてゐる。/);
  for (const { body } of sources) {
    const parts = appPassages(body, 50);
    assert.equal(parts.join(""), body);
    assert.ok(parts.every((s) => Array.from(s).length <= 50));
  }
});
test("D14 长句无标点也能翻段，补充平面字、换行和标点原样保留", () => {
  const text = "漢".repeat(59) + "𠮷" + "字。\n" + "史".repeat(120);
  const parts = appPassages(text);
  assert.equal(parts.join(""), text);
  assert.ok(parts[0].endsWith("𠮷"));
  assert.ok(parts.every((s) => Array.from(s).length <= 60 && s.length > 0));
  assert.deepEqual(appPassages(""), [""]);
});
test("按应用来源原文解析，保留异文", () => {
  const rows = read("tools").D14.result.sources.map(appSource);
  assert.equal(rows.length, 4);
  assert.equal(rows[0].id, "JP12-p0017-01");
  assert.ok(rows[0].body.includes("宗敎的性質"));
  for (const r of rows) assert.ok(docs.find((d) => d.id === r.id));
  assert.equal(appSource({ id: rows[0].id, text: "另一段" }).body, "另一段");
});
test("五页的讲义定位、主屏和讲者备注相同", () => {
  const html = fs.readFileSync(
    new URL("../src/index.html", import.meta.url),
    "utf8",
  );
  const map = JSON.parse(
    fs.readFileSync(
      new URL("../../../docs/week03/page-map.json", import.meta.url),
    ),
  );
  const rows = read("pages").slice(10, 15);
  assert.deepEqual(rows, map.slice(10, 15));
  assert.deepEqual(
    rows.map((r) => r.section),
    ["2.3", "3.1", "3.1", "3.2", "3.3"],
  );
  for (const x of rows)
    assert.ok(
      html.includes(
        'notes="' +
          x.notes +
          '"><' +
          (x.id === "D14" ? "tool-family" : "lesson-lab") +
          ' demo-id="' +
          x.id +
          '"',
      ),
    );
});
