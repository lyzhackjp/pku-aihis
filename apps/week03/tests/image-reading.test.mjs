// 候选，未经教师确认。固定课堂数据复算与反例。
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { bm25, tokenize, cosine } from "../src/lib/math.ts";
import { scopeStamp } from "../src/lib/evidence-steps.ts";
import { citationCheck } from "../src/lib/model-client.ts";
import {
  readingPositions,
  publicPositions,
  compare,
  ranked,
  unpack,
  excerpt,
  tables,
} from "../src/lib/image-reading.ts";
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8");
const data = (k) => JSON.parse(read("../src/assets/data/" + k + ".json"));
const { records, queries } = data("corpus"),
  { examples } = data("model-examples"),
  { pages, text_queries, kuzushi } = data("multimodal");
const lookup = (q, m) => compare(records, queries, q, m, bm25, cosine);
const notes = {
  format: "week03/comparison/1",
  stamp: await scopeStamp(records),
  rounds: [
    {
      query: "宗教",
      method: 1,
      ids: [records[0].id, records[4].id],
      group: 0,
      note: "仅凭两段还不能推定传播。",
    },
  ],
};
const get = (q, samples = examples) =>
  tables(pages.items, samples, q, tokenize);
const list = (i) => ranked(pages.items, text_queries[i].vector, 512, cosine);
test("四页旧号、课堂备注和两份页表一致", () => {
  const html = read("../src/index.html"),
    map = JSON.parse(read("../../../docs/week03/page-map.json"));
  for (const [i, row] of data("pages").slice(25).entries()) {
    assert.equal(row.id, "D" + (i + 29));
    for (const k of [
      "id",
      "section",
      "title",
      "action",
      "evidence",
      "notes",
      "mode",
    ])
      assert.equal(map[25 + i][k], row[k]);
    assert.ok(
      html.includes(
        'notes="' + row.notes + '"><lesson-lab demo-id="' + row.id + '"',
      ),
    );
  }
});
test("D29 按来源分组，保留同刊其他作者", () => {
  const g = lookup("宗教", 0);
  assert.deepEqual(
    g.map((x) => [x.hits.length, x.total]),
    [
      [5, 14],
      [2, 13],
      [7, 27],
    ],
  );
  assert.ok(
    lookup("小林", 0)[1].hits.some((x) => x.item.author === "小林丑三郎"),
  );
});
test("D29 异写同段不重复，工作转录保持原字", () => {
  const a = lookup("宗教", 1),
    b = lookup("宗敎", 1);
  assert.deepEqual(
    a.map((x) => x.hits.length),
    [5, 4, 9],
  );
  assert.deepEqual(a[1].hits, b[1].hits);
  assert.equal(excerpt(a[1].hits[0].item.text, a[1].words)[1], "宗敎");
});
test("D29 两组 BM25 分开重算", () => {
  for (const [i, prefix] of ["ZT", "JP"].entries())
    assert.deepEqual(
      lookup("信仰", 2)[i].hits.map((x) => x.score),
      bm25(
        records.filter((d) => d.source_id.startsWith(prefix)),
        "信仰",
      ).map((x) => x.score),
    );
});
test("D29 无预存向量和空条件不沿用上次排名", () => {
  assert.equal(lookup("宗教", 3)[0].dimension, 384);
  for (const x of lookup("宗敎", 3)) assert.equal(x.hits.length, 0);
  assert.ok(lookup("", 0).every((x) => !x.hits.length));
});
test("D29 全库包含组外记录，追加无向量只进文字一路", () => {
  const extra = { id: "extra", text: "宗教", source_id: "Z" };
  const r = (m) =>
    compare([...records, extra], queries, "宗教", m, bm25, cosine);
  assert.deepEqual(
    r(0).map((x) => x.hits.length),
    [5, 2, 8],
  );
  assert.deepEqual(
    r(3).map((x) => x.hits.length),
    [14, 13, 27],
  );
});
test("D29 读回同时复查语料、条件、所选段及顺序", () => {
  assert.deepEqual(unpack(notes, notes.stamp, lookup), notes.rounds);
  assert.throws(() => unpack(notes, "changed", lookup));
  for (const patch of [
    { ids: [] },
    { ids: notes.rounds[0].ids.slice().reverse() },
    { method: 0 },
    { query: "" },
    { group: 8 },
    { note: " " },
  ])
    assert.throws(() =>
      unpack(
        {
          ...notes,
          rounds: [...notes.rounds, { ...notes.rounds[0], ...patch }],
        },
        notes.stamp,
        lookup,
      ),
    );
});
test("D29 零命中也能记下并读回", () => {
  let rows = [{ ...notes.rounds[0], ids: ["", ""], query: "虚构字串" }];
  assert.deepEqual(
    unpack({ ...notes, rounds: rows }, notes.stamp, lookup),
    rows,
  );
});
test("D29 两种保存回答，后者保留输入外编号", () => {
  assert.deepEqual(
    examples
      .filter((x) => x.demo_id === "D29")
      .map((x) => citationCheck(x.response.text, x.context_ids).unknown_ids),
    [[], ["ZT16-p0012-01"]],
  );
});
test("D30 黄色仅在一份描述中命中", () => {
  const a = get("黄色");
  assert.deepEqual(
    a.map((t) => t.hits.length),
    [0, 0, 0, 1],
  );
  assert.equal(a[3].hits[0].item.title, "建立宗教論");
});
test("D30 缺材料单列，空查询不命中", () => {
  assert.deepEqual(
    get("黄色", []).map((x) => x.available),
    [7, 7, 0, 0],
  );
  assert.ok(get("  ").every((x) => !x.hits.length));
});
test("D30 分词去重，各页次序按命中词数", () => {
  for (const t of get("黄色 黄色 标题")) {
    assert.equal(t.words.filter((x) => x === "黄色").length, 1);
    for (let i = 1; i < t.hits.length; i++)
      assert.ok(t.hits[i].found.length <= t.hits[i - 1].found.length);
  }
});
test("D30 两组保存描述与七项页影一一对应", () => {
  for (const t of get("宗教").slice(2)) {
    assert.equal(t.available, 7);
    assert.equal(new Set(t.rows.map((x) => x.sample.image_id)).size, 7);
  }
  for (const x of pages.items) {
    assert.equal(records.find((y) => y.id === x.id).image, x.image);
    assert.ok(read("../src/" + x.image).length > 100);
  }
});
test("D31 同一批图换四条英文查询", () => {
  assert.equal(text_queries.length, 4);
  assert.deepEqual(
    text_queries.map((q, i) => {
      assert.equal(q.language, "en");
      assert.equal(list(i).length, 7);
      return list(i)[0].item.id.split("-")[0];
    }),
    ["ZT8", "JP16", "JP13", "JP12"],
  );
});
test("D31 两幅页影余弦复算", () => {
  assert.deepEqual(
    list(0)
      .slice(0, 2)
      .map((x) => x.score.toFixed(4)),
    ["0.2852", "0.2737"],
  );
});
test("缺、零、非有限和异维向量均不排名", () => {
  for (const q of [
    null,
    [],
    Array(512).fill(0),
    [Infinity],
    [NaN],
    kuzushi.items[0].vector,
  ])
    assert.deepEqual(ranked(pages.items, q, 512, cosine), []);
  assert.equal(
    ranked([{ id: "x", vector: [0, 0] }], [1, 0], 2, cosine).length,
    0,
  );
});
test("D32 四十八组各返回其余四十七块，异字首邻保留", () => {
  const pairs = kuzushi.items.map((a) => {
    const rows = ranked(kuzushi.items, a.vector, 768, cosine, a.id);
    assert.equal(new Set(rows.map((x) => x.item.id)).size, 47);
    assert.ok(rows.every((x) => x.item.id !== a.id));
    assert.ok(read("../src/" + a.image).length > 100);
    return [a, rows[0].item];
  });
  assert.equal(pairs.filter(([a, b]) => a.label !== b.label).length, 5);
  assert.deepEqual(
    pairs[4].map((a) => a.label),
    ["々", "候"],
  );
});
test("D32 样本标签不参与排名", () => {
  const a = kuzushi.items[0],
    ids = (items) =>
      ranked(items, a.vector, 768, cosine, a.id).map((x) => x.item.id);
  assert.deepEqual(
    ids(kuzushi.items),
    ids(kuzushi.items.map((x) => ({ ...x, label: "？" }))),
  );
});
test("D29 模型往返保留输入、回答段次和笔记位置", () => {
  const marks = { input: 1, question: 1, answer: 2, book: 3, note3: 1 },
    current = { tab: 3, example: 1 };
  assert.deepEqual(readingPositions(marks, current, { tab: 0 }), marks);
  assert.deepEqual(readingPositions(marks, current, { example: 0 }), {
    input: 1,
    book: 3,
    note3: 1,
  });
});
test("D30 核图往返保留第二段，仅换图或来源重置相关项", () => {
  const pos = { desc: 1, answer: 2 },
    current = { tab: 1, desc: 3, photo: 1 };
  assert.deepEqual(readingPositions(pos, current, { tab: 0 }), pos);
  assert.deepEqual(readingPositions(pos, current, { desc: 2 }), { answer: 2 });
  assert.deepEqual(readingPositions(pos, current, { photo: 0 }), {});
});
test("D31 与 D32 模拟缺向量或切换出处保留维次，换对象后另读", () => {
  const pos = { dim: 1, tiles: 1 },
    current = { tab: 2, query: 1, rank: 5, block: 15 };
  for (const delta of [
    { off: 1 },
    { off: 0 },
    { tab: 0 },
    { tab: 3 },
    { open: 1 },
    { rank: 5 },
  ])
    assert.deepEqual(readingPositions(pos, current, delta), pos);
  for (const delta of [{ rank: 3 }, { query: 2 }])
    assert.deepEqual(readingPositions(pos, current, delta), { tiles: 1 });
  assert.deepEqual(readingPositions(pos, current, { block: 37 }), { tiles: 3 });
});
test("会话只收随课阅读位置，不存自填词、笔记、远端答复和异常值", () => {
  assert.deepEqual(
    publicPositions({
      dim: 511,
      input: 1,
      desc: -1,
      question: "bad",
      freshA: 4,
      terms: 1,
      book: 2,
      note0: 4,
      tiles: Infinity,
      ku: 1.5,
    }),
    { dim: 511, input: 1 },
  );
});
