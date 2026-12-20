// 候选，未经教师确认。以下为教学构造。
import test from "node:test";
import assert from "node:assert/strict";
import {
  emptyProject,
  sha256,
  editSegment,
  validateProject,
} from "../../../packages/course-project/project.mjs";
import {
  peerWeek,
  isReply,
  plan,
  outbound,
  thirdWeek,
  prepareRestore,
  checkMissing,
} from "../src/exchange.mjs";
const origin = "https://course.example",
  parent = origin + "/pku-aihis/week07/";
const url =
    parent + "importer/index.html?receiver=" + encodeURIComponent(origin),
  name = "week07-material-importer";
function sample() {
  const p = emptyProject();
  p.question = "私人问题";
  p.sources = [
    { id: "s", title: "甲", attachments: [{ id: "a", name: "a.txt" }] },
    { id: "b", title: "乙", attachments: [] },
  ];
  p.segments = [
    {
      id: "x",
      sourceId: "s",
      attachmentId: "a",
      text: "初读",
      pdfPage: 3,
      printedPage: "一",
      locator: "甲",
      verification: "已核",
    },
    { id: "y", sourceId: "b", text: " " },
    { id: "z", sourceId: "s", text: "旧版", supersededBy: "x" },
    { id: "d", sourceId: "b", derived: true, text: "派生" },
  ];
  editSegment(p, "x", "校订");
  return p;
}
test("同一周相对地址和课程子路径", () => {
  for (let n = 5; n <= 11; n++) {
    const tag = "week" + String(n).padStart(2, "0");
    const root = origin + "/site/" + tag + "/";
    assert.equal(
      peerWeek(
        root + (n < 7 ? "assets/" : "") + "importer/?receiver=" + origin,
        root + "index.html#D03",
        tag + "-material-importer",
      ),
      n,
    );
  }
  assert.equal(peerWeek(url, parent, name), 7);
});
test("不同来源、同源错周、窗口错名或重复来源均拒绝", () => {
  for (const [u, p, n] of [
    [url, parent.replace("07", "08"), name],
    [url, parent, name + "2"],
    [url + "&receiver=" + origin, parent, name],
    [url, parent.replace("course", "other"), name],
    [url.replace(encodeURIComponent(origin), origin + "/path"), parent, name],
    [
      url.replace(encodeURIComponent(origin), "https://other.example"),
      parent,
      name,
    ],
    [url, parent + "other.html", name],
  ])
    assert.equal(peerWeek(u, p, n), 0);
});
test("拒绝非打开窗口、来源不符、关闭窗口和提前回执", () => {
  const peer = { closed: false },
    event = { source: peer, origin, data: { type: "PKU_IMPORT_ACCEPTED" } };
  assert.equal(isReply(event, peer, origin, false), false);
  assert.equal(isReply(event, peer, origin, true), true);
  assert.equal(isReply(event, {}, origin, true), false);
  assert.equal(isReply(event, peer, origin + "x", true), false);
  event.data.type = "PKU_IMPORT_REJECTED";
  assert.equal(isReply(event, peer, origin, true), true);
  event.data.type = "PKU_IMPORT_HELLO";
  assert.equal(isReply(event, peer, origin, true), false);
  assert.equal(isReply(event, peer, origin, false), true);
  peer.closed = true;
  assert.equal(isReply(event, peer, origin, false), false);
});
test("第七至十一周只收有效正文、必要出处和核验状态", () => {
  const p = sample();
  for (let n = 7; n <= 11; n++) {
    const r = validateProject(outbound(p, n));
    assert.equal(r.segments.length, 1);
    assert.equal(r.sources.length, 1);
    assert.equal(r.segments[0].text, "校订");
    assert.equal(r.segments[0].verification, "待核");
    assert.equal(r.segments[0].pdfPage, 3);
    assert.equal(r.segments[0].printedPage, "一");
    assert.equal(plan(p, n).files.size, 0);
    assert.doesNotMatch(JSON.stringify(r), /初读|私人|派生|旧版|a\.txt/);
  }
  assert.equal(p.segments[0].history[0].text, "初读");
});
test("第五六周保留 v1 整包及扩展", () => {
  const p = sample();
  p.week06_materials = { version: "week06-material-pack/v1" };
  for (const n of [5, 6]) {
    assert.deepEqual(outbound(p, n), p);
    assert.equal(plan(p, n).files.size, 1);
  }
});
test("受限和排除材料不会送出", () => {
  for (const field of [
    { kind: "教师研究草稿" },
    { included: false },
    { kind: "教师研究产物" },
  ]) {
    const p = sample();
    Object.assign(p.sources[0], field);
    for (const n of [3, 5, 6, 7, 8, 9, 10, 11])
      assert.throws(() => outbound(p, n));
  }
});
test("第三周只另存有效正文，第四周和无接收器周不发送", () => {
  const p = sample();
  assert.equal(thirdWeek(p).length, 1);
  assert.equal(thirdWeek(p)[0].file_page, 3);
  for (const n of [4, 12, 13, 14]) assert.throws(() => outbound(p, n));
});
test("字段含凭据、版本错误或断开片段引用的包不进入预览", async () => {
  for (const change of [
    { schema: "bad" },
    { sources: [] },
    { meta: { api_key: "禁止导入" } },
    { comparisons: {} },
  ])
    await assert.rejects(() =>
      prepareRestore({ ...sample(), ...change }, [], () => null),
    );
});
test("本机同号异件不能覆盖，只有指纹一致时才复用本机原件", async () => {
  const x = new Blob(["一"]),
    y = new Blob(["二"]),
    p = sample();
  p.sources[0].attachments[0].sha256 = await sha256(x);
  await assert.rejects(
    () => prepareRestore(p, [{ id: "a", blob: x }], () => y),
    /同编号/,
  );
  await assert.rejects(
    () => prepareRestore(p, [{ id: "a", blob: y }], () => x),
    /校验失败/,
  );
  assert.equal((await prepareRestore(p, [], () => x)).missing, 0);
  assert.equal((await prepareRestore(p, [], () => null)).missing, 1);
});
test("拒绝附件缺失未声明、声明不一致及内容冲突", async () => {
  assert.throws(() => checkMissing(["a"], null));
  assert.throws(() => checkMissing(["a"], { missingAttachments: [] }));
  checkMissing(["a"], { missingAttachments: ["a"] });
  await assert.rejects(() =>
    prepareRestore(
      sample(),
      [
        { id: "a", blob: new Blob(["一"]) },
        { id: "a", blob: new Blob(["二"]) },
      ],
      () => null,
    ),
  );
});

import { readFileSync } from "node:fs";
import { convertWeek04Backup } from "../../../packages/course-project/week04-backup.mjs";
const dbBytes = readFileSync(
  new URL("../../week05/tests/fixtures/week04-mini.sqlite", import.meta.url),
);
const bytes = (s) => new TextEncoder().encode(s);
const sidecar = (s) => ({
  "patchouli.zip": bytes("test"),
  "reading-records.json": bytes(s),
});
const emptyLog = JSON.stringify({
  schema: "pku-reading-records/v1",
  libraryId: "lib-test",
  runs: [],
});
function mini() {
  // Change the synthetic note's bibliographic role without changing SQLite byte offsets.
  const copy = Buffer.from(dbBytes);
  const at = copy.indexOf('"教师研究产物"');
  assert(at >= 0);
  copy.write('"二手文献"      ', at);
  return {
    "library.sqlite": copy,
    "files/asset-a.pdf": bytes("%PDF-1.4 fixture"),
  };
}
test("第四周二手题录的工作稿保留在本机，新旧记录都不能作为正文", async () => {
  const r = await convertWeek04Backup(sidecar(emptyLog), mini);
  const { project: p } = await prepareRestore(
    r.project,
    r.files.map((f) => ({ id: f.id, blob: new Blob([f.bytes]) })),
    () => null,
  );
  const n = p.segments.find((x) => x.method === "第四周题录附注");
  assert.equal(p.sources.find((s) => s.id === n.sourceId).kind, "二手文献");
  assert(n.derived && n.localOnly);
  for (const legacy of [false, true]) {
    if (legacy) {
      delete n.derived;
      delete n.localOnly;
    }
    for (const k of [3, 7, 8, 9, 10, 11]) {
      const q = outbound(p, k);
      assert.equal(q.segments.length, 2);
      assert(q.segments.every((x) => x.id !== n.id));
      assert(!JSON.stringify(q).includes(n.text));
    }
    assert(!JSON.stringify(thirdWeek(p)).includes(n.text));
    for (const k of [5, 6]) assert.throws(() => outbound(p, k), /附注/);
  }
});
test("第四周阅读记录损坏、结构错误或书库不符时拒绝恢复", async () => {
  for (const raw of [
    "{",
    "null",
    "{}",
    emptyLog.replace("[]", "[{}]"),
    emptyLog.replace("lib-test", "other"),
  ])
    await assert.rejects(convertWeek04Backup(sidecar(raw), mini), /阅读记录/);
});
test("独立草稿损坏、原件缺失须报错，非空草稿不整包发送", async () => {
  for (const draft of ["{", "null", '{"values":[]}'])
    await assert.rejects(
      convertWeek04Backup(
        { ...sidecar(emptyLog), "browser-drafts.json": bytes(draft) },
        mini,
      ),
      /独立草稿/,
    );
  await assert.rejects(
    convertWeek04Backup(sidecar(emptyLog), () => ({
      "library.sqlite": dbBytes,
    })),
    /原件/,
  );
  const p = sample();
  p.week04Drafts = { values: { sample: "测试" } };
  assert.throws(() => outbound(p, 5), /工作稿/);
  assert(!JSON.stringify(outbound(p, 7)).includes("测试"));
});

test("第四周文档须有完整页表，正文必须回到原文档的页记录", async () => {
  const { project } = await convertWeek04Backup(sidecar(emptyLog), mini);
  const second = project.segments.find((x) => x.pdfPage === 2);
  assert.match(second.uri, /page-2\.md/);
  assert.equal(second.printedPage, "11");
  // Keep the fixture and its record lengths intact. Change only an in-memory copy.
  for (const [key, replacement] of [
    ["u2doc-ap1", "u2doc-ap9"],
    ["u2doc-ap1", "u2doc-bp1"],
    ["p1doc-a", "p1doc-b"],
    ["asset-alib-testxa.pdf\x08\x02", "asset-alib-testxa.pdf\x08\x01"],
  ]) {
    const bundle = mini();
    const copy = bundle["library.sqlite"];
    const at = copy.indexOf(key);
    assert(at >= 0 && copy.lastIndexOf(key) === at);
    assert.equal(copy.write(replacement, at), key.length);
    await assert.rejects(
      convertWeek04Backup(sidecar(emptyLog), () => bundle),
      /页/,
    );
  }
  second.pdfPage = 1;
  await assert.rejects(
    prepareRestore(project, [], () => null),
    /出处/,
  );
  assert.throws(() => outbound(project, 7), /出处/);
});

test("恢复、正文 JSON 和跨窗发送都核对 PDF 页序及已知页数", async () => {
  for (const n of [0, -1, 1.5, "2", 3, Number.MAX_SAFE_INTEGER + 1]) {
    const p = sample();
    p.sources[0].attachments[0].pages = 2;
    p.segments[0].pdfPage = n;
    await assert.rejects(
      prepareRestore(p, [], () => null),
      /页序/,
    );
    for (const week of [3, 5, 6, 7, 11])
      assert.throws(() => outbound(p, week), /页序/);
  }
  const p = sample();
  p.sources[0].pdfPages = 2;
  await assert.rejects(
    prepareRestore(p, [], () => null),
    /页序/,
  );
  p.segments[0].pdfPage = 2;
  assert.equal(thirdWeek(p)[0].file_page, 2);
  p.sources[0].attachments[0].pages = 3;
  await assert.rejects(
    prepareRestore(p, [], () => null),
    /页数/,
  );
});

test("有 PDF 原件时按实测页数校核，缺页数时补记，保留印刷页码", async () => {
  const p = sample(),
    a = p.sources[0].attachments[0];
  a.name = "test.pdf";
  const blob = new Blob(["synthetic"]);
  const restore = () =>
    prepareRestore(
      p,
      [{ id: a.id, blob }],
      () => null,
      async () => 2,
    );
  await assert.rejects(restore(), /页序/);
  a.pages = 3;
  await assert.rejects(restore(), /页数/);
  delete a.pages;
  p.segments[0].pdfPage = 2;
  const { project } = await restore();
  assert.equal(project.sources[0].attachments[0].pages, 2);
  assert.equal(outbound(project, 7).segments[0].printedPage, "一");
  assert.equal(a.pages, undefined);
});

import { matchingOriginals, setPrintedPage } from "../src/exchange.mjs";

test("缺件恢复后补入 PDF，声明不符或片段超界均不写入", async () => {
  const p = sample();
  const blob = new Blob(["synthetic"], { type: "application/pdf" });
  const hash = await sha256(blob);
  Object.assign(p.sources[0].attachments[0], {
    name: "original.pdf",
    sha256: hash,
    pages: 3,
  });
  const check = async (value, files = []) =>
    prepareRestore(
      value,
      files,
      () => null,
      async () => 2,
    );
  const { project, missing } = await check(p);
  assert.equal(missing, 1);
  assert.throws(() => thirdWeek(project), /补交/);
  assert.throws(() => outbound(project, 7), /补交/);
  const files = [...matchingOriginals(project, hash).keys()].map((id) => ({
    id,
    blob,
  }));
  await assert.rejects(check(project, files), /页数/);
  delete project.sources[0].attachments[0].pages;
  await assert.rejects(check(project, files), /页序/);
  project.segments[0].pdfPage = 2;
  const restored = await check(project, files);
  assert.equal(restored.missing, 0);
  assert.equal(outbound(restored.project, 7).segments[0].pdfPage, 2);
  assert.equal(thirdWeek(restored.project)[0].file_page, 2);
  assert.throws(() => outbound(project, 7), /补交/);
});

test("同指纹多编号须全部对照，错误登记不得被首项遮蔽", async () => {
  const p = sample(),
    blob = new Blob(["pdf"], { type: "application/pdf" }),
    hash = await sha256(blob);
  p.segments[0].pdfPage = 2;
  p.sources[0].attachments = [
    { id: "a", name: "first.pdf", pages: 2, sha256: hash },
  ];
  p.sources[1].attachments = [
    { id: "a2", name: "second.pdf", pages: 9, sha256: hash },
  ];
  const files = [...matchingOriginals(p, hash).keys()].map((id) => ({
    id,
    blob,
  }));
  assert.deepEqual(
    files.map((f) => f.id),
    ["a", "a2"],
  );
  await assert.rejects(
    prepareRestore(
      p,
      files,
      () => null,
      async () => 2,
    ),
    /页数/,
  );
});

test("第四周改印刷页、清空和恢复旧定位均保留物理页与文本块号", async () => {
  const { project: p } = await convertWeek04Backup(sidecar(emptyLog), mini);
  const x = p.segments.find((s) => s.pdfPage === 2);
  const uri = x.uri,
    block = x.week04.ordinal + 1;
  for (const page of ["甲十二", "", "11"]) {
    setPrintedPage(x, page);
    const expected =
      "PDF页序2" + (page ? "；印刷页" + page : "") + "；第四周文本块" + block;
    assert.equal(x.locator, expected);
    assert.equal(x.uri, uri);
    x.locator = "PDF页序2；印刷页甲十一；第四周文本块" + block;
    const third = thirdWeek(p).find((s) => s.id === x.id);
    assert.equal(third.locator, expected);
    assert.equal(third.printed_page, page);
    assert.equal(third.file_page, 2);
    for (const n of [7, 8, 9, 10, 11]) {
      const seg = outbound(p, n).segments.find((s) => s.id === x.id);
      assert.equal(seg.printedPage, page);
      assert.equal(seg.locator, expected);
    }
    const fixed = await prepareRestore(p, [], () => null);
    assert.equal(
      fixed.project.segments.find((s) => s.id === x.id).locator,
      expected,
    );
  }
});

test("恢复前逐条检查材料角色与人工核验菜单，不接受数字、数组、对象和布尔值", async () => {
  for (const bad of [1, 0, [], {}, false, true, ["伪造选项"]]) {
    const p = sample();
    p.sources[1].kind = bad;
    await assert.rejects(
      prepareRestore(p, [], () => null),
      /材料角色/,
    );
    delete p.sources[1].kind;
    p.segments[1].verification = bad;
    await assert.rejects(
      prepareRestore(p, [], () => null),
      /核验状态/,
    );
  }
});
test("旧版自定义核验用语完整保留，题录年份可由数值转文字", async () => {
  const p = sample();
  p.sources[0].date = 1936;
  p.sources[0].kind = "课上自定义角色";
  const label = "第四周当前修订；识读文本未全篇校勘";
  p.segments[0].verification = label;
  const { project } = await prepareRestore(p, [], () => null);
  assert.equal(project.sources[0].date, "1936");
  assert.equal(project.sources[0].kind, p.sources[0].kind);
  assert.equal(outbound(project, 7).segments[0].verification, label);
});
test("损坏的编辑、定位、权限与比较记录在写入前拒绝", async () => {
  for (const change of [
    (p) => (p.question = {}),
    (p) => (p.sources[0].included = "false"),
    (p) => (p.sources[0].attachments[0].type = []),
    (p) => (p.segments[0].printedPage = 2),
    (p) => (p.segments[0].locator = {}),
    (p) => (p.segments[0].history = [{ text: null }]),
    (p) => (p.segments[0].inputSnapshot = {}),
    (p) => (p.comparisons = [null]),
    (p) => (p.week04Drafts = { values: [1] }),
    (p) => (p.events[0].action = {}),
  ]) {
    const p = sample();
    change(p);
    await assert.rejects(prepareRestore(p, [], () => null));
  }
});

import { week04Origin } from "../../../packages/course-project/week04-backup.mjs";
import { originalParagraph, textParagraphs } from "../src/exchange.mjs";
test("第四周区分旧库缺省、损坏元数据和教师研究标记", () => {
  const parse = (origin) =>
    week04Origin({
      custom_fields_json: JSON.stringify({ "x-pku-material-origin": origin }),
    });
  for (const old of [
    {},
    { custom_fields_json: null },
    { custom_fields_json: "{}" },
  ])
    assert.equal(week04Origin(old).kind, "课程材料");
  for (const bad of [
    "{",
    "null",
    "[]",
    '{"x-pku-material-origin":{"kind":"教师研究产物"}',
  ])
    assert.throws(() => week04Origin({ custom_fields_json: bad }), /元数据/);
  for (const origin of [
    null,
    [],
    {},
    true,
    { kind: 1 },
    { kind: "" },
    { kind: ["史料"] },
    { kind: "不明" },
  ])
    assert.throws(() => parse(origin), /角色/);
  assert.equal(parse({ kind: "史料" }).kind, "史料");
  assert.equal(parse({ kind: " 教师研究草稿 " }).kind, "教师研究草稿");
  assert.equal(
    week04Origin({ tags_json: '["教师研究产物"]' }).kind,
    "教师研究产物",
  );
});
test("第四周原有教师标记不能通过改变显示角色解除", () => {
  const p = sample();
  Object.assign(p.sources[0], {
    kind: "史料",
    included: true,
    week04: { kind: "教师研究产物" },
  });
  for (const w of [3, 5, 6, 7, 8, 9, 10, 11])
    assert.throws(() => outbound(p, w));
});
test("纯文本恢复及补件须核段号、定位、初读和校订历史", async () => {
  const p = sample(),
    file = new Blob(["初读\n\n次段"]),
    files = [{ id: "a", blob: file }];
  const x = p.segments[0];
  delete x.pdfPage;
  Object.assign(x, {
    paragraph: 1,
    method: "本机纯文本",
    locator: "文本段落 1",
    originalText: "初读",
  });
  p.sources[0].attachments[0].sha256 = await sha256(file);
  const parts = textParagraphs(await file.text());
  assert.equal(originalParagraph(x, parts), "初读");
  const { project } = await prepareRestore(p, files, () => null);
  assert.equal(thirdWeek(project)[0].text, "校订");
  const pending = await prepareRestore(p, [], () => null);
  assert.throws(() => outbound(pending.project, 7), /补交/);
  for (const bad of [
    { paragraph: -1 },
    { paragraph: 2 },
    { paragraph: 2, locator: "文本段落 2" },
    { paragraph: 4, locator: "文本段落 4" },
    { locator: "文本段落 9" },
    { originalText: "次段" },
    { history: [{ text: "次段" }] },
  ]) {
    const alt = structuredClone(p);
    Object.assign(alt.segments[0], bad);
    await assert.rejects(
      prepareRestore(alt, files, () => null),
      /段落/,
    );
    await assert.rejects(
      prepareRestore(alt, [], () => file),
      /段落/,
    );
  }
});
test("Word 正文和脚注须对应原定位", async () => {
  const p = sample(),
    x = p.segments[0];
  delete x.pdfPage;
  p.sources[0].attachments[0].name = "text.docx";
  const files = [{ id: "a", blob: new Blob(["fixture"]) }];
  const read = async () => ({
    segments: [
      { locator: "正文段落 1", text: "初读" },
      { locator: "脚注 2", text: "初读" },
    ],
  });
  for (const fields of [
    { method: "Mammoth + DOCX 段落结构", paragraph: 1, locator: "正文段落 1" },
    { method: "DOCX 脚注结构", footnoteId: 2, locator: "脚注 2" },
  ]) {
    Object.assign(x, fields);
    const { project } = await prepareRestore(p, files, () => null, null, read);
    assert.equal(outbound(project, 7).segments[0].text, "校订");
    x.locator = "脚注 8";
    await assert.rejects(
      prepareRestore(p, files, () => null, null, read),
      /段落/,
    );
  }
});

import { visualPage } from "../src/exchange.mjs";
test("关联 PDF 的正文缺少页序或为 null，恢复、送出和页影都不猜页", async () => {
  const file = new Blob(["pdf"], { type: "application/pdf" });
  for (const mode of ["missing", "null"])
    for (const implicit of [false, true]) {
      const p = sample(),
        a = p.sources[0].attachments[0],
        x = p.segments[0];
      Object.assign(a, {
        name: "test.PDF",
        pages: 2,
        sha256: await sha256(file),
      });
      if (implicit) delete x.attachmentId;
      if (mode === "missing") delete x.pdfPage;
      else x.pdfPage = null;
      assert.equal(visualPage(a, x), null);
      for (const old of [null, file])
        await assert.rejects(
          prepareRestore(
            p,
            [],
            () => old,
            async () => 2,
          ),
          /缺少页序/,
        );
      await assert.rejects(
        prepareRestore(
          p,
          [{ id: "a", blob: file }],
          () => null,
          async () => 2,
        ),
        /缺少页序/,
      );
      a.needsPageCheck = true;
      assert.throws(() => thirdWeek(p), /页序/);
      for (const w of [5, 6, 7, 8, 9, 10, 11])
        assert.throws(() => outbound(p, w), /页序/);
      delete a.needsPageCheck;
      x.pdfPage = 2;
      assert.equal(visualPage(a, x), 2);
      assert.equal(thirdWeek(p)[0].file_page, 2);
    }
});
test("有 PDF 的多附件材料不可猜文件，识别 MIME 和原件类型", async () => {
  const p = sample(),
    x = p.segments[0],
    a = p.sources[0].attachments[0];
  delete x.pdfPage;
  a.name = "未加后缀";
  const file = new Blob(["pdf"], { type: "application/pdf" });
  await assert.rejects(
    prepareRestore(
      p,
      [{ id: "a", blob: file }],
      () => null,
      async () => 2,
    ),
    /缺少页序/,
  );
  a.type = "application/pdf";
  assert.equal(visualPage(a, x), null);
  await assert.rejects(
    prepareRestore(p, [], () => null),
    /缺少页序/,
  );
  delete x.attachmentId;
  p.sources[0].attachments.unshift({ id: "image", name: "photo.png" });
  await assert.rejects(
    prepareRestore(p, [], () => null),
    /附件编号/,
  );
  x.attachmentId = "image";
  assert.equal(visualPage(p.sources[0].attachments[0], x), 1);
  assert.equal(thirdWeek(p)[0].text, "校订");
});
test("没有 PDF 关联的图像、题录正文和旧项目保留无页序记录", async () => {
  const p = sample(),
    x = p.segments[0],
    a = p.sources[0].attachments[0];
  delete x.pdfPage;
  for (const name of ["test.png", "test.txt"]) {
    a.name = name;
    const { project } = await prepareRestore(p, [], () => null);
    assert.equal(outbound(project, 7).segments[0].text, "校订");
  }
  delete x.attachmentId;
  p.sources[0].attachments = [];
  const { project } = await prepareRestore(p, [], () => null);
  assert.equal(thirdWeek(project)[0].text, "校订");
});
