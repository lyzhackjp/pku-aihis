// 候选，未经教师确认
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  bag,
  choiceIndex,
  difference,
  evidence,
  slices,
} from "../src/lib/first-steps.ts";
import {
  tokenize,
  parseStopwords,
  filterStopwords,
  chunks,
  tfidfForTerm,
} from "../src/lib/math.ts";
const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8");
const docs = JSON.parse(read("../src/assets/data/corpus.json")).records;

test("两种上下文都来自同一句，缺页不拼接", () => {
  const { text } = docs[0],
    a = evidence(text, false),
    b = evidence(text, true);
  assert.equal(a.lead, b.lead);
  assert.equal(a.rest, "");
  assert.ok(text.includes(b.lead + b.rest));
  assert.match(b.rest, /沒有一項不是宗教/);
  assert.equal(evidence(docs[1].text, true), null);
});
test("页序与书页分开，核来源与转录", () => {
  assert.equal(docs[0].pdf_page, 165);
  assert.equal(docs[0].printed_page, "147");
  assert.equal(docs.filter((d) => d.image).length, 7);
  for (const d of docs) assert.equal(slices(d.text).join(""), d.text);
});
test("组合音标不拖动相同后缀，码点位置不按 UTF-16 计", () => {
  const a = "𠮷e\u0301史料",
    d = difference(a, a.normalize("NFC"));
  assert.deepEqual([d.start, d.x, d.y], [1, 3, 2]);
  assert.equal(difference("甲", "甲").changed, false);
  assert.equal(slices("甲𠮷乙", 2)[0], "甲𠮷");
});
test("兼容转换与繁简规则分别执行", async () => {
  const { Converter } = await import("opencc-js");
  assert.equal("Ａ①".normalize("NFC"), "Ａ①");
  assert.equal("Ａ①".normalize("NFKC"), "A1");
  assert.equal(Converter({ from: "tw", to: "cn" })("學問"), "学问");
  assert.equal(Converter({ from: "cn", to: "tw" })("学问"), "學問");
});
test("按整项去词，分块可无损回接", () => {
  const text = docs[0].text,
    stops = parseStopwords("不、的"),
    raw = tokenize(text, "char");
  assert.ok(filterStopwords(raw, stops).removed.length > 0);
  assert.equal(
    filterStopwords(tokenize("不信", "bigram"), stops).removed.length,
    0,
  );
  for (const overlap of [0, 20, 50]) {
    const a = chunks(text, 60, overlap);
    assert.equal(
      a
        .map((v, i) =>
          Array.from(v.text)
            .slice(i ? overlap : 0)
            .join(""),
        )
        .join(""),
      text,
    );
    assert.equal(a.at(-1).end, 113);
  }
  assert.equal(chunks("", 60, 0).length, 0);
});
test("实际载入库决定 df，重算时含新增和零命中记录", () => {
  const all = [
    ...docs,
    { id: "append", text: "宗教 宗教" },
    { id: "empty", text: "…" },
  ];
  for (const a of [docs, all, all.slice(1), all.slice(-1)]) {
    const bags = a.map((r) => bag(tokenize(r.text, "word")));
    const r = tfidfForTerm(a, bags, "宗教"),
      df = a.filter((x) => tokenize(x.text, "word").includes("宗教")).length;
    assert.equal(df, r.df);
    assert.equal(a.length, r.n);
    assert.equal(r.rows.length, df);
    for (const v of r.rows)
      assert.equal(v.value, v.tf * (1 + Math.log((a.length + 1) / (df + 1))));
  }
  assert.equal(bag(["constructor", "constructor"]).constructor, 2);
});
test("索引回退和页号、讲者备注一致", () => {
  for (const x of [null, undefined, -1, 2.5, 3, 100])
    assert.equal(choiceIndex(x, 3), 0);
  const map = JSON.parse(read("../../../docs/week03/page-map.json"));
  const pages = JSON.parse(read("../src/assets/data/pages.json")),
    html = read("../src/index.html");
  pages.slice(0, 5).forEach(({ notes, ...p }, i) => {
    assert.deepEqual(p, map[i]);
    assert.ok(html.includes('notes="' + notes + '"'));
  });
});
