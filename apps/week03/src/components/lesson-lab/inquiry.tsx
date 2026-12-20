// 候选，未经教师确认。第三周工具比较与多轮研究。
import { h, Fragment } from "@stencil/core";
import { FirstSteps } from "./first-steps";
import { state, Doc, saveFile } from "../../lib/store";
import { rankVectors, rocchio, cosine, bm25 } from "../../lib/math";
import { embed } from "../../lib/engines";
import { choiceIndex } from "../../lib/first-steps";
import { scopeStamp } from "../../lib/evidence-steps";
import {
  loadExamples,
  loadTasks,
  evidenceMessages,
} from "../../lib/model-tasks";
import {
  generate,
  citationCheck,
  modelLabel,
  bridgeEndpoint,
  getModelConfig,
  openModelSettings,
} from "../../lib/model-client";
import {
  ids,
  passages,
  overlap,
  metric,
  checkTool,
  walk,
  graphFile,
  movement,
  filterGroup,
  sourceId,
  traceCounts,
  checkLog,
  inquiryLocation,
  roundSummary,
  recordOpening,
} from "../../lib/inquiry";

const lex = {
  start: 15,
  pages: ids,
  sections: ["3.3", "3.3", "4.1", "4.2", "4.2"],
  words: [
    [
      "分析器",
      "把正文或查询切成可检索的词项。",
      "本例中 Elasticsearch 用 CJK 分析器，Tantivy 取连续双字。即使前三条相同，两边怎样切词、怎样计分仍要分别查。",
    ],
    [
      "稀疏权重",
      "只给词表中的一部分词项保留权重。",
      "本例用 OpenSearch 将查询与文档在共同词项上的权重相乘后相加。模型可以给字面没有出现的词项赋权。",
    ],
    [
      "距离",
      "本例用 1 减去余弦相似度。",
      "本次 Chroma 的距离越小越近。Milvus Lite 虽用 distance 作字段名，本例实际返回余弦相似度。核对配置再排大小。",
    ],
    [
      "同一模型",
      "查询与片段需用相容的编码方式。",
      "即使维数相同，模型、版本、汇聚方式不同也可能让坐标无法直接比较。这里对照随课同一批预存向量。",
    ],
    [
      "正反馈",
      "把查询向判为相关的片段均值拉近。",
      "先读片段，按同一问题作判断。未判的片段不参与正负均值。一次调整始终从原查询出发。",
    ],
    [
      "归一化",
      "按向量长度等比缩放到单位长度。",
      "本例先合成查询和两组均值，再除以合成向量的长度。零向量没有方向，无法这样处理。",
    ],
    [
      "参考文献",
      "从所读论文出发，沿箭头找它引用的文献。",
      "先查脚注或文末书目，再查被引版本与页码。引用只表明文献使用，赞同或反驳要读上下文。",
    ],
    [
      "被引",
      "选定一篇文献，反查哪些论文引用过它。",
      "检索方向变了，箭头仍从引用者指向被引者。查到多少受数据库收录范围和版本匹配影响。",
    ],
    [
      "广度",
      "一层中计划展开的查询方向数。",
      "本次运行的起始广度是 2。进度回调可能重复，同一个查询出现两次不代表新增两份材料。",
    ],
    [
      "深度",
      "一条检索分支可向下追问的层数。",
      "本例允许两层。模型可据读到的文字提出追问，程序限制展开层数。是否已经取得证据，还要逐项查原文。",
    ],
  ],
};
const routes = [
  ["前三", "读数", "重跑", "进阶"],
  ["前三", "读数", "重跑", "进阶"],
  ["试判", "权重", "前五", "日志", "模型"],
  ["追引", "脚注", "原段", "导入"],
  ["追问", "轨迹", "核读", "运行", "模型"],
];
const value = (e: Event) => (e.target as HTMLInputElement).value;
const fmt = (v: number) => v.toFixed(4);
const groupNames = ["全部", "井上相关", "章太炎卷册"];
const groups = ["all", "JP", "ZT"];
const methods = [
  "关键词",
  "稀疏点积",
  "双字检索",
  "余弦距离",
  "余弦相似度",
  "余弦相似度",
];
const external = (url: string, name: string) => (
  <a href={url} target="_blank" rel="noreferrer">
    {name} ↗
  </a>
);
let corpus: Promise<any>;
export class Inquiry extends FirstSteps {
  private n: number;
  private tab = 0;
  private savedSet: Doc[] = [];
  private topics: string[] = [];
  private notice = "";
  private busy = false;
  private serial = 0;
  private controller: AbortController;
  private toolId: string;
  private family: string[] = [];
  private rank = 0;
  private side = 1;
  private live: any = null;
  private draftQuery = "宗教";

  private pickApp = (e: CustomEvent) => {
    if (this.family.includes(e.detail)) {
      this.chooseTool(e.detail);
      this.move(0);
    }
  };
  constructor(
    private el: HTMLElement,
    private code: string,
    private tools: any,
    private baseline: any,
  ) {
    super(el, code, lex);
    this.n = ids.indexOf(code);
    if (this.n < 2) {
      this.family = this.n ? ["D18", "D19", "D20"] : ["D15", "D16", "D17"];
      const holder = el.closest("tool-family") || el;
      let initial = holder.getAttribute("data-tool");
      try {
        initial ||= sessionStorage.getItem("week03:tool:" + code);
      } catch {}
      this.toolId = this.family.includes(initial) ? initial : this.family[1];
      holder.addEventListener("week03-tool", this.pickApp);
    }
    if (this.n === 2) this.searchPreset(0);
    if (this.n === 3) this.setGraph(baseline);
    if (this.n === 4) {
      this.toolId = code;
      this.draftQuery = this.tools[code].result.query;
    }
    this.load();
  }
  private async load() {
    try {
      const data = await (corpus ??= fetch("assets/data/corpus.json").then(
        (r) => r.json(),
      ));
      this.savedSet = data.records;
      this.topics = data.queries.map((q) => q.text);
      if (this.n === 2 || this.n === 4) {
        this.task = (await loadTasks())[this.code];
        this.prompt = this.task.question;
        this.sample = (await loadExamples()).examples.find(
          (x) => x.demo_id === this.code,
        );
      }
    } catch {
      this.notice = "随课资料未载全，请刷新。";
    }
    this.paint();
  }
  private get tabs() {
    return routes[this.n];
  }
  private move(i: number) {
    if (this.n < 2 && !i && this.rank >= 3) this.rank = 0;
    if (this.tab !== i && this.busy) {
      this.cancel();
      this.notice = "切换页面已取消等待。";
      this.tab = i;
      this.paint();
      return;
    }
    this.tab = i;
    this.notice = "";
    this.paint();
  }
  cancel() {
    this.controller?.abort();
    this.serial++;
    this.busy = false;
  }
  changeModel() {
    this.cancel();
    this.modelResult = null;
    this.live = null;
    this.notice = "连接已变，请核对设置。";
    this.paint();
  }
  resetCorpus() {
    super.resetCorpus();
    this.cancel();
    this.pos = {};
    this.modelResult = null;
    if (this.n === 2) {
      this.notes = [];
      this.note = "";
      this.searchPreset(0);
      this.tab = 0;
      this.notice = "已换库，按现有向量重算。";
    }
    if (this.n === 3) this.pos.para = 0;
    this.paint();
  }
  private async execute(
    fn: (signal: AbortSignal) => Promise<() => void>,
    error: string,
  ) {
    this.cancel();
    const k = this.serial;
    this.controller = new AbortController();
    this.busy = true;
    this.notice = "";
    this.paint();
    try {
      const apply = await fn(this.controller.signal);
      if (k === this.serial) apply();
    } catch {
      if (k === this.serial) this.notice = error;
    } finally {
      if (k === this.serial) {
        this.busy = false;
        this.paint();
      }
    }
  }
  private select(
    label: string,
    opts: string[],
    index: number,
    fn: (n: number) => void,
  ) {
    return (
      <select
        aria-label={label}
        disabled={this.busy}
        ref={(el) => {
          if (el) el.value = String(index);
        }}
        onChange={(e) => {
          fn(+value(e));
          this.paint();
        }}
      >
        {opts.map((s, i) => (
          <option value={String(i)}>{s}</option>
        ))}
      </select>
    );
  }
  private excerpt(text: string, key: string, limit = 54) {
    const p = passages(text, limit);
    return (
      <div class="fs-reading">
        <p class="fs-text">
          {p[choiceIndex(this.pos[key], p.length)] || "空记录"}
        </p>
        {this.pager(key, p.length)}
      </div>
    );
  }
  private raw(x: any, key: string) {
    return <div class="iq-raw">{this.excerpt(JSON.stringify(x), key, 90)}</div>;
  }
  private chooseTool(id: string) {
    this.cancel();
    this.toolId = id;
    this.live = null;
    this.notice = "";
    this.pos = {};
    this.side = 1;
    if (
      !this.topics.includes(this.draftQuery) &&
      (id === "D16" || this.n === 1)
    )
      this.draftQuery = "宗教";
    try {
      sessionStorage.setItem("week03:tool:" + this.code, id);
    } catch {}
  }
  private launch() {
    const t = this.tools[this.toolId],
      q = this.draftQuery.trim();
    this.live = null;
    this.pos = {};
    if (!q) {
      this.notice = "请先填入查询。";
      this.paint();
      return;
    }
    this.execute(async (signal) => {
      const response = await fetch(
        bridgeEndpoint(getModelConfig().bridge, "/api/tool/" + t.slug),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: q }),
          signal: AbortSignal.any([
            signal,
            AbortSignal.timeout(this.n === 4 ? 610000 : 180000),
          ]),
        },
      );
      if (!response.ok) throw Error();
      const result = checkTool(await response.json(), t.slug, q);
      return () => {
        this.live = result;

        if (this.n === 4) {
          this.tab = 1;
          this.traceMode = 0;
          this.readMode = 0;
        }
      };
    }, "本次未取得有效返回。请检查课堂服务或另选保存例。");
  }
  private runPanel() {
    const t = this.tools[this.toolId],
      deep = this.n === 4;
    const update = (v: string) => {
      this.live = null;
      this.notice = "";
      this.draftQuery = v;
      this.pos = {};
      this.paint();
    };
    return (
      <div>
        <small>{t.name} · 本机课堂服务 · 只发送查询</small>
        {deep ? (
          <textarea
            aria-label="研究问题"
            value={this.draftQuery}
            rows={4}
            disabled={this.busy}
            onInput={(e) => update(value(e))}
          />
        ) : this.n === 1 || this.toolId === "D16" ? (
          this.select(
            "已编码查询",
            this.topics,
            this.topics.indexOf(this.draftQuery),
            (i) => update(this.topics[i]),
          )
        ) : (
          <input
            aria-label="本机查询"
            value={this.draftQuery}
            disabled={this.busy}
            onInput={(e) => update(value(e))}
          />
        )}
        <div class="fs-line">
          <button disabled={this.busy} onClick={() => this.launch()}>
            本机重跑
          </button>
          {this.button("连接设置", () => openModelSettings())}
          {this.button("看保存例", () => {
            this.cancel();
            this.live = null;
            this.pos = {};
            this.move(0);
          })}
        </div>
        <p class="fs-note">
          {deep
            ? "起始广度 2、深度 2。课堂版用本地 BM25 检索，模型拟查询、写摘要。"
            : "追加的浏览器语料不会进入应用。保存例另取原有 27 条。"}
        </p>
      </div>
    );
  }
  private compare() {
    const fixed = this.tools[this.family[0]],
      current = this.tools[this.toolId],
      a = fixed.result,
      b = current.result;
    const both = overlap(a, b);
    const left = this.side === 0,
      selected = left ? fixed : current;
    const row = selected.result.results[this.rank],
      doc = this.savedSet.find((d) => d.id === row.id);
    const vector = this.n === 1;
    const control = (
      <div class="fs-line">
        <small>右栏工具</small>
        {this.select(
          "右栏工具",
          this.family.map((k) => this.tools[k].name),
          this.family.indexOf(this.toolId),
          (i) => this.chooseTool(this.family[i]),
        )}
      </div>
    );
    if (this.tab === 2) {
      const list = this.live?.results || [],
        r = list[choiceIndex(this.pos.hit, list.length)];
      const orig = r && this.savedSet.find((d) => d.id === r.id);
      return (
        <div>
          {control}
          {this.runPanel()}
          {this.live && (
            <section>
              <small>
                本次返回 · {list.length} 条 · {this.live.seconds} 秒
              </small>
              {r && (
                <>
                  <div class="fs-line">
                    <b>
                      {r.id} · {fmt(r.score)}
                    </b>
                    {orig &&
                      (!r.text || orig.text === r.text) &&
                      this.source(orig, "同号随课原文")}
                  </div>
                  {r.text && this.excerpt(r.text, "live" + r.id, 40)}
                  {this.pager("hit", list.length, "条")}
                </>
              )}
            </section>
          )}
        </div>
      );
    }
    if (this.tab === 3)
      return (
        <div>
          {control}
          <div class="fs-pair">
            <section>
              <small>
                {current.name} · 保存例 {b.version}
              </small>
              <p>
                {b.run_at} · {b.seconds} 秒
              </p>
              {this.raw(b, "toolRaw")}
              <small>{"保存例原记录"}</small>
            </section>
            <section>
              <small>课后试验</small>
              <p>
                {vector
                  ? "固定编码器，换一种材料。相同维数的向量能否直接混用？"
                  : "换一类材料，记下有用的一条，再找一条漏检。检查索引怎样切词。"}
              </p>
              <div class="fs-line">
                {external("assets/guides/" + current.slug + ".md", "操作指南")}
                {external(current.url, "代码库")}
              </div>
            </section>
          </div>
        </div>
      );
    if (this.tab === 1) {
      const i = this.rank;

      const match = b.results.find((x) => x.id === a.results[i].id);
      return (
        <div>
          <div class="fs-between">
            {control}
            {this.select(
              "左栏名次",
              a.results.map((x, i) => "第 " + (i + 1) + " 名"),
              i,
              (k) => {
                this.rank = k;
                this.side = 0;
              },
            )}
          </div>
          <h2>{a.results[i].id} 在两边排第几？</h2>
          <div class="iq-pair">
            {[a, b].map((r, j) => {
              const x = j ? match : a.results[i];
              return (
                <section>
                  <small>{j ? current.name : fixed.name}</small>
                  <strong>
                    {x
                      ? "第 " + (r.results.indexOf(x) + 1) + " 名"
                      : "未进前五"}
                  </strong>
                  <b>{x ? fmt(x.score) : "—"}</b>
                  <p class="fs-note">
                    {metric(j ? this.toolId : this.family[0])}
                  </p>
                </section>
              );
            })}
          </div>
          <p class="fs-note">
            {vector
              ? this.toolId === "D18"
                ? "换到另一工具，对照同一片段。"
                : "1 − " +
                  fmt(a.results[i].score) +
                  " ≈ " +
                  fmt(match.score) +
                  "。越近的片段，左边越小，右边越大。"
              : "只比较名次与入选。引擎的分值尺度各异。"}
          </p>
          <div class="fs-line">
            {this.savedSet.find((d) => d.id === a.results[i].id) &&
              this.source(this.savedSet.find((d) => d.id === a.results[i].id))}
          </div>
        </div>
      );
    }

    return (
      <div>
        <div class="fs-between">
          <small>
            保存例 · {a.records} 条查“{a.query}”
          </small>
          {control}
        </div>
        <h2>
          {vector
            ? "三条相同，怎样判断哪条更近？"
            : "换一种检索方法，哪些片段还在前三？"}
        </h2>
        <div class="iq-pair">
          {[fixed, current].map((t, j) => (
            <section>
              <small>
                {t.name} ·{" "}
                {
                  methods[
                    Number((j ? this.toolId : this.family[0]).slice(1)) - 15
                  ]
                }
              </small>
              {t.result.results.slice(0, 3).map((x, i) => (
                <button
                  aria-pressed={String(this.rank === i && this.side === j)}
                  class={{ "iq-same": both?.includes(x.id) }}
                  onClick={() => {
                    this.rank = i;
                    this.side = j;
                    this.paint();
                  }}
                >
                  {i + 1}　{x.id}
                </button>
              ))}
            </section>
          ))}
        </div>
        <div class="fs-line">
          <b>同入前三 {both?.length ?? "—"} 条</b>
          <span>{fmt(row.score)}</span>
          {doc && this.source(doc)}
        </div>
        <p class="fs-note">
          {metric(left ? this.family[0] : this.toolId)} ·{" "}
          {vector
            ? "点“读数”核对度量。"
            : "色线标出两边共有的片段。分数只在本栏内看。"}
        </p>
      </div>
    );
  }
  private query = "宗教";
  private qvec: number[] = [];
  private group = "all";
  private before: any[] = [];
  private after: any[] = [];
  private marked = new Map<string, number>();
  private weights = [1, 0.75, 0.15];
  private angle = 0;
  private cursor = 0;
  private note = "";
  private reason = "继续查找";
  private notes: any[] = [];
  private opened = new Set<string>();

  protected location(d: Doc) {
    return inquiryLocation(d, super.location(d));
  }
  protected open(d?: Doc) {
    super.open(d);
    if (d) recordOpening(this.opened, this.code, this.tab, d.id);
  }

  private get docs() {
    return filterGroup(state.docs, this.group);
  }
  private searchPreset(i: number) {
    this.query = state.queries[i].text;
    this.score(state.queries[i].vector);
  }
  private score(v: number[]) {
    this.qvec = v;
    this.marked.clear();
    this.opened.clear();
    this.cursor = 0;
    this.pos = {};
    this.notice = "";
    this.angle = 0;
    this.note = "";
    this.before = v.length ? rankVectors(this.docs, v) : [];
    this.after = this.before;
  }
  private adjust() {
    const bySign = (s: number) =>
      this.docs.filter((d) => this.marked.get(d.id) === s).map((d) => d.vector);
    const [a, b, g] = this.weights;
    try {
      const v = rocchio(this.qvec, bySign(1), bySign(-1), a, b, g);
      this.after = rankVectors(this.docs, v);
      this.angle =
        (Math.acos(Math.max(-1, Math.min(1, cosine(this.qvec, v)))) * 180) /
        Math.PI;
      this.notice = "";
    } catch {
      this.after = [];
      this.notice = "合成向量无方向，请调整权重。";
    }
    this.paint();
  }
  private async stamp() {
    return scopeStamp(
      state.docs.map((d) => ({ item: d, embedding: state.manifest.embedding })),
    );
  }
  private saveRound() {
    if (!this.after.length) return;
    const ids = this.after.slice(0, 5).map((x) => x.id);
    const previous = this.notes.at(-1)?.ids || [];
    this.notes.push({
      query: this.query,
      group: this.group,
      weights: [...this.weights],
      read: [...this.opened],
      feedback: [...this.marked],
      before: this.before.slice(0, 5).map((x) => x.id),
      ids,
      added: ids.filter((id) => !previous.includes(id)),
      angle: this.angle,
      reason: this.reason,
      note: this.note,
    });
    this.note = "";
    this.opened.clear();
    this.pos.log = this.notes.length - 1;

    this.notice = "已记本轮。换库或刷新前请导出。";
    this.paint();
  }
  private file(
    label: string,
    fn: (x: any) => Promise<() => void>,
    error: string,
  ) {
    return (
      <input
        type="file"
        aria-label={label}
        accept=".json"
        disabled={this.busy}
        onChange={(e) => {
          const target = e.target as HTMLInputElement,
            f = target.files?.[0];
          target.value = "";
          if (f)
            this.execute(async () => fn(JSON.parse(await f.text())), error);
        }}
      />
    );
  }
  private journal() {
    const r = this.notes[choiceIndex(this.pos.log, this.notes.length)];
    return (
      <div>
        <div class="fs-line">
          <b>本轮</b>
          {this.select(
            "继续或停止",
            ["继续查找", "暂停补证", "停止"],
            ["继续查找", "暂停补证", "停止"].indexOf(this.reason),
            (i) => (this.reason = ["继续查找", "暂停补证", "停止"][i]),
          )}
          <button
            disabled={!this.after.length || this.busy}
            onClick={() => this.saveRound()}
          >
            记下本轮
          </button>
        </div>
        <input
          aria-label="本轮依据"
          value={this.note}
          onInput={(e) => {
            this.note = value(e);
            this.paint();
          }}
          placeholder="新增依据、偏题处或停止理由"
        />
        {r ? (
          <section>
            <div class="fs-between">
              <small>
                已记 {this.notes.length} 轮 · {r.reason}
              </small>
              {this.pager("log", this.notes.length, "轮")}
            </div>
            {this.excerpt(
              r.query +
                " · " +
                groupNames[groups.indexOf(r.group)] +
                " · " +
                roundSummary(r) +
                "。" +
                (this.pos.log
                  ? "比上一轮新入前五 " +
                    r.ids.filter(
                      (id) => !this.notes[this.pos.log - 1].ids.includes(id),
                    ).length +
                    " 条。"
                  : "首轮。") +
                r.note,
              "logText" + this.pos.log,
              42,
            )}
            {this.raw(r, "detailLog" + this.pos.log)}
          </section>
        ) : (
          <p>尚无记录。在试判、权重或前五打开原文即记回查，判断另记。</p>
        )}
        <div class="fs-line">
          <button
            disabled={!r || this.busy}
            onClick={() =>
              this.execute(async () => {
                const stamp = await this.stamp();
                return () =>
                  saveFile("research-notes.json", {
                    format: "week03/rounds/2",
                    stamp,
                    rounds: this.notes,
                  });
              }, "导出未完成。")
            }
          >
            导出
          </button>
          {this.file(
            "读回检索日志",
            async (x) => {
              const rows = checkLog(x, await this.stamp());
              return () => {
                this.notes = rows;
                this.pos = {};
                this.notice = "已读回日志。当前检索保持原状。";
              };
            },
            "格式或材料不符，保留原日志。",
          )}
        </div>
        <p class="fs-note">
          回查按本轮打开的原文去重，不含模型页。读回限同库。
        </p>
      </div>
    );
  }
  private feedbackPage() {
    if (this.tab === 3) return this.journal();
    const hit = this.before[this.cursor],
      d = hit && this.docs.find((x) => x.id === hit.id);
    const flags = Array.from(this.marked.values()),
      pos = flags.filter((x) => x === 1).length;
    const stats = (
      <small>
        相关 {pos} · 无关 {flags.length - pos} · 未判{" "}
        {this.before.length - flags.length} · 夹角 {this.angle.toFixed(1)}°
      </small>
    );
    if (this.tab === 1)
      return (
        <div>
          <h2>同一批判断，哪个权重改变了名次？</h2>
          <p class="iq-formula">
            q′ = 单位化（α q ＋ β 相关均值 − γ 无关均值）
          </p>
          {this.weights.map((x, i) => (
            <label class="iq-weight">
              <b>
                {["α 原查询", "β 相关", "γ 无关"][i]}　{x.toFixed(2)}
              </b>
              <input
                type="range"
                aria-label={["α 原查询", "β 相关", "γ 无关"][i]}
                min={i ? 0 : 0.1}
                max="2"
                step="0.05"
                value={x}
                onInput={(e) => {
                  this.weights[i] = +value(e);
                  this.adjust();
                }}
              />
            </label>
          ))}
          {d ? (
            <div class="fs-line">
              <b>{d.id}</b>
              <span>
                第 {this.cursor + 1} →{" "}
                {this.after.findIndex((r) => r.id === d.id) + 1 || "—"} 名
              </span>
              {this.source(d)}
            </div>
          ) : (
            <p>先在试判页检索。</p>
          )}
          {stats}
          <p class="fs-note">
            每次从原查询重算，空组按零计。未判片段不参与均值。
          </p>
        </div>
      );
    if (this.tab === 2) {
      const top = movement(this.before, this.after);
      return (
        <div>
          <h2>同一片段的余弦和名次如何变化？</h2>
          {stats}
          {top.length ? (
            <div class="iq-table">
              <small>片段 · 点按查原文</small>
              <small>原名次 / 余弦</small>
              <small>现名次 / 余弦</small>
              {top.map((r) => (
                <Fragment>
                  {this.source(
                    this.docs.find((x) => x.id === r.id),
                    r.id,
                  )}
                  <span>
                    {r.was}　{fmt(r.old)}
                  </span>
                  <b class={{ "iq-new": r.entered }}>
                    {r.now}　{fmt(r.score)}
                  </b>
                </Fragment>
              ))}
            </div>
          ) : (
            <p>还没有有效排序。</p>
          )}
          <p class="fs-note">
            新入前五 {top.filter((r) => r.entered).length}{" "}
            条。逐条查证，再把新增依据或疑问写进日志。
          </p>
        </div>
      );
    }
    const i = state.queries.findIndex((x) => x.text === this.query);
    const next = this.after.findIndex((x) => x.id === hit?.id);
    return (
      <div>
        <div class="fs-line">
          {this.select(
            "预存问题",
            ["选预存查询", ...state.queries.map((x) => x.text)],
            i + 1,
            (k) => {
              if (k) this.searchPreset(k - 1);
            },
          )}
          {this.select(
            "语料范围",
            groupNames,
            groups.indexOf(this.group),
            (k) => {
              this.group = groups[k];
              this.score(this.qvec);
            },
          )}
        </div>
        <div class="fs-line">
          <input
            aria-label="自填查询"
            disabled={this.busy}
            value={this.query}
            onInput={(e) => {
              this.query = value(e);
              this.score([]);
              this.paint();
            }}
          />
          <button
            disabled={this.busy}
            onClick={() => {
              const q = this.query.trim();
              const i = state.queries.findIndex((x) => x.text === q);
              this.score([]);
              if (!q) {
                this.notice = "查询不能为空。";
                this.paint();
              } else if (i >= 0) {
                this.searchPreset(i);
                this.paint();
              } else
                this.execute(async () => {
                  const v = await embed(q);
                  return () => {
                    this.query = q;
                    this.score(v);
                  };
                }, "编码未完成。请选预存查询。");
            }}
          >
            检索
          </button>
        </div>
        <p class="fs-note">
          范围内有向量 {this.docs.filter((x) => x.vector?.length).length}/
          {this.docs.length} · 自填新词首次可能下载 118 MB
        </p>
        {d ? (
          <section>
            <div class="fs-between">
              {this.select(
                "按原排名选片段",
                this.before.map((x, i) => i + 1 + " · " + x.id),
                this.cursor,
                (k) => {
                  this.cursor = k;
                  this.pos.quote = 0;
                },
              )}
              {this.source(d)}
            </div>
            {this.excerpt(d.text, "quote", 42)}
            <div class="fs-line">
              {["未判", "相关", "无关"].map((label, i) => {
                const v = [0, 1, -1][i];
                return this.button(
                  label,
                  () => {
                    if (v) this.marked.set(d.id, v);
                    else this.marked.delete(d.id);
                    this.adjust();
                  },
                  (this.marked.get(d.id) || 0) === v,
                );
              })}
              <strong>
                第 {this.cursor + 1} → {next + 1 || "—"} 名
              </strong>
            </div>
            <p>
              余弦 {fmt(hit.score)} →{" "}
              {next < 0 ? "—" : fmt(this.after[next].score)}
            </p>
          </section>
        ) : (
          <p>没有可比较的向量。换范围或检索已编码的问题。</p>
        )}
        {stats}
      </div>
    );
  }
  private graph: any;
  private seed = "";
  private reversed = false;
  private imported = false;
  private setGraph(x: any) {
    this.graph = graphFile(x);
    this.seed = x.edges[0]?.from || x.nodes?.[0]?.id || "";
    this.reversed = false;
    this.imported = x !== this.baseline;
    this.pos = {};
    this.notice = "";
  }
  private bibliography() {
    const { nodes = [], edges } = this.graph;
    const list = walk(edges, this.seed, this.reversed);
    const edge = list[choiceIndex(this.pos.edge, list.length)];
    const options = Array.from(
      new Set<string>([
        ...edges.flatMap((x) => [x.from, x.to]),
        ...nodes.map((n) => n.id),
      ]),
    );
    const title = (id: string) => nodes.find((n) => n.id === id)?.title || id;
    const tag = (
      <small>
        {this.imported ? "本机导入 · 关系待核" : "随课两条脚注 · JP21 版本待核"}{" "}
        · 共 {edges.length} 条
      </small>
    );
    if (this.tab === 3)
      return (
        <div>
          {tag}
          <h2>只有出处明确，才能沿引文继续找。</h2>
          <p>
            选 JSON 文件。edges 数组每条含 from、to 和
            source，分别填引用者、被引者和脚注定位。可附 nodes 数组，每项含 id
            和 title。
          </p>
          {this.file(
            "导入引文关系",
            async (x) => {
              graphFile(x);
              return () => {
                this.setGraph(x);
                this.notice = "已读入，请核对方向与出处。";
              };
            },
            "关系或节点有误，已保留原图。",
          )}
          <div class="fs-line">
            {this.button("恢复随课图", () => {
              this.setGraph(this.baseline);
              this.paint();
            })}
            {external(
              "https://api.semanticscholar.org/api-docs/graph",
              "数据接口说明",
            )}
          </div>
          <p class="fs-note">
            格式校验不能证实引文。只读本机文件，刷新恢复随课图。
          </p>
        </div>
      );
    const dir = (
      <div class="fs-line">
        {this.select("起点", options, options.indexOf(this.seed), (i) => {
          this.seed = options[i];
          this.pos = {};
        })}
        {["查参考", "查被引"].map((s, i) =>
          this.button(
            s,
            () => {
              this.reversed = !!i;
              this.pos = {};
              this.paint();
            },
            this.reversed === !!i,
          ),
        )}
      </div>
    );
    if (!edge)
      return (
        <div>
          {tag}
          {dir}
          <h2>{edges.length ? "这个方向未收录引文" : "当前没有引文"}</h2>
          <p>空缺不能证明无人引用。换方向、换起点或导入另一份记录。</p>
        </div>
      );
    const arrow = (
      <div class="iq-arrow">
        <b>{edge.from}</b>
        <span>引用 →</span>
        <b>{edge.to}</b>
      </div>
    );
    if (this.tab === 1)
      return (
        <div>
          {tag}
          {arrow}
          <section>
            <small>核对引注位置</small>
            {this.excerpt(
              [
                edge.source,
                edge.cited_pages && "被引页 " + edge.cited_pages,
                edge.locator,
                edge.evidence,
                edge.note,
              ]
                .filter(Boolean)
                .join(" · "),
              "ref",
              60,
            )}
          </section>
          <p class="fs-note">
            先查引用者的注号，再按被引版本查页码。正文的态度仍要另读。
          </p>
          <div class="fs-line">
            {this.button("回关系", () => this.move(0))}
            {this.button("查被引片段", () => this.move(2))}
          </div>
        </div>
      );
    if (this.tab === 2) {
      const rows = state.docs.filter((x) => x.source_id === edge.to),
        d = rows[choiceIndex(this.pos.para, rows.length)];
      return (
        <div>
          {arrow}
          {d ? (
            <section>
              <div class="fs-between">
                <b>{d.id}</b>
                {this.source(d)}
              </div>
              {this.excerpt(d.text, "text" + d.id, 54)}
              {this.pager("para", rows.length, "条")}
            </section>
          ) : (
            <h2>当前语料未收这份正文</h2>
          )}
          <p class="fs-note">
            按被引编号找同源节录，仍须核版本与页码。不能据此断定脚注引用了这一句。
          </p>
          <div class="fs-line">
            {this.button("回脚注", () => this.move(1))}
            {this.button("回关系", () => this.move(0))}
          </div>
        </div>
      );
    }
    return (
      <div>
        {tag}
        {dir}
        <h2>
          {this.reversed ? "哪些论文引过它？" : "这篇论文引用了谁？"}　
          {list.length} 条
        </h2>
        {arrow}
        <div class="iq-pair">
          {[edge.from, edge.to].map((x, i) => (
            <section>
              <small>{i ? "被引文献" : "引用者"}</small>
              {this.excerpt(title(x), "node" + i, 32)}
            </section>
          ))}
        </div>
        <div class="fs-between">
          {this.button(this.reversed ? "查它的参考" : "反查被引", () => {
            this.seed = this.reversed ? edge.from : edge.to;
            this.reversed = !this.reversed;
            this.pos = {};
            this.paint();
          })}
          {this.button("核脚注", () => this.move(1))}
          {list.length > 1 && (
            <div class="fs-turn">
              <span>
                {(this.pos.edge || 0) + 1}/{list.length}
              </span>
              {this.button("下一条", () => {
                const next = ((this.pos.edge || 0) + 1) % list.length;
                this.pos = { edge: next };
                this.paint();
              })}
            </div>
          )}
        </div>
        <p class="fs-note">改变查找方向，箭头仍从引用者指向被引文献。</p>
      </div>
    );
  }
  private decision = 0;
  private traceMode = 0;
  private readMode = 0;
  private deepPage() {
    const tool = this.tools.D23,
      r = this.live || tool.result;
    const tag = (
      <small>
        {this.live ? "本次返回" : "保存例"} · 本机课堂检索 · {r.seconds} 秒
      </small>
    );
    if (this.tab === 0) {
      const trace = tool.result.trace;
      const diary = this.savedSet.find((d) => d.id === "JP01-p0031-01");
      const q = trace[5]?.currentQuery || "";
      return (
        <div>
          <small>保存例 · 原问关心井上怎样界定宗教、神道与国民道德</small>
          <div class="fs-pair">
            <section>
              <small>模型追问节选 · 进度 6 / {trace.length}</small>
              <p class="fs-text">
                {q.match(/东亚协会.*?机制/u)?.[0] || "本条追问缺失，请核原记录"}
                ？
              </p>
            </section>
            <section>
              <div class="fs-between">
                <small>《巽軒日記》· PDF 序 31</small>
                {diary && this.source(diary)}
              </div>
              <p class="fs-text">
                {diary?.text.match(/「教界春秋」を印刷所に送る、/u)?.[0] ||
                  "待核"}
              </p>
              <p class="fs-note">
                教学转述，非已出版译文。把《教界春秋》送往印刷所。
              </p>
            </section>
          </div>
          <div class="fs-line">
            <b>你会</b>
            {["继续追查", "暂停补证"].map((t, i) =>
              this.button(
                t,
                () => {
                  this.decision = i + 1;
                  this.paint();
                },
                this.decision === i + 1,
              ),
            )}
          </div>
          <p>
            {
              [
                "日记能说明谁决定出版、怎样分配利益吗？",
                "先说明出版分工怎样帮助回答原问，再查书信、会议记录。",
                "送印这件事可查。仅据这一句还无法判断协会的决策权。",
              ][this.decision]
            }
          </p>
        </div>
      );
    }
    if (this.tab === 1) {
      const t = traceCounts(r.trace),
        i = choiceIndex(this.pos.event, r.trace.length),
        x = r.trace[i];
      return (
        <div>
          {tag}
          <div class="fs-line">
            {["进度", "原问", "原记录"].map((s, k) =>
              this.button(
                s,
                () => {
                  this.traceMode = k;
                  this.paint();
                },
                this.traceMode === k,
              ),
            )}
          </div>
          {this.traceMode === 2 ? (
            this.raw(r, "traceRaw")
          ) : this.traceMode === 1 ? (
            this.excerpt(r.query, "original", 80)
          ) : (
            <>
              <div class="iq-arrow">
                <b>{t.events} 条进度</b>
                <span>去重 →</span>
                <b>{t.distinct} 种查询</b>
              </div>
              {x ? (
                <section>
                  <div class="fs-between">
                    <small>
                      进度 {i + 1} · 深度字段 {x.currentDepth}/{x.totalDepth} ·
                      广度 {x.currentBreadth}/{x.totalBreadth}
                    </small>
                    {this.pager("event", t.events, "条")}
                  </div>
                  {this.excerpt(
                    x.currentQuery || "未记查询原文",
                    "event" + i,
                    68,
                  )}
                </section>
              ) : (
                <p>没有进度记录，不能倒推执行步骤。</p>
              )}
              <p class="fs-note">
                按查询原文去重。进度回调可能重复，无法据此推算实际调用数。
              </p>
            </>
          )}
        </div>
      );
    }
    if (this.tab === 2) {
      const items =
        this.readMode === 0
          ? r.visitedUrls
          : this.readMode === 1
            ? r.learnings
            : [r.answer];
      const key = "item" + this.readMode;
      const i = choiceIndex(this.pos[key], items.length),
        text = items[i];
      const doc =
        this.readMode === 0 &&
        text &&
        this.savedSet.find((d) => d.id === sourceId(text));
      return (
        <div>
          {tag}
          <div class="fs-line">
            {[
              "访问 " + r.visitedUrls.length,
              "摘要 " + r.learnings.length,
              "简答",
            ].map((s, i) =>
              this.button(
                s,
                () => {
                  this.readMode = i;
                  this.paint();
                },
                this.readMode === i,
              ),
            )}
          </div>
          {text ? (
            <section>
              <div class="fs-between">
                <small>
                  {
                    [
                      "访问项 · 按编号查随课原文",
                      "模型学习记录 · 未核",
                      "模型简答 · 待核",
                    ][this.readMode]
                  }
                </small>
                {this.pager(key, items.length, "条")}
              </div>
              {doc ? (
                <>
                  <div class="fs-line">
                    <b>{doc.id}</b>
                    {this.source(doc)}
                  </div>
                  {this.excerpt(doc.text, "doc" + i, 60)}
                </>
              ) : (
                this.excerpt(text, "itemText" + key + i, 72)
              )}
            </section>
          ) : (
            <p>未保存这一组材料。</p>
          )}
          <p class="fs-note">
            访问清单没有逐句对应到模型摘要。先核日记的人名、组织和送印记录，再判断能说到哪一步。
          </p>
        </div>
      );
    }
    return (
      <div>
        <small>本机重跑 · 只用课堂检索服务</small>
        {this.runPanel()}
        <p class="fs-note">
          {this.live ? "本次" : "保存例"} · {String(r.model)} ·{" "}
          {String(r.run_at)}
        </p>
        <div class="fs-line">
          {external("assets/guides/deep-research.md", "运行指南")}
          {external(tool.url, "原项目")}
        </div>
      </div>
    );
  }
  private sample: any;
  private prompt = "";
  private task: any;
  private modelResult: any = null;
  private mode = 0;
  private planDocs() {
    return state.local
      ? bm25(state.docs, this.prompt)
          .slice(0, 4)
          .map((x) => state.docs.find((d) => d.id === x.id))
      : this.task.ids
          .map((id) => state.docs.find((d) => d.id === id))
          .filter(Boolean);
  }
  private model() {
    if (!this.sample || !this.task) return <p>单轮示例尚未载入。</p>;
    const ex = this.sample;
    const docs = this.planDocs();
    const shown = this.mode === 0 ? ex : this.modelResult;
    const x = shown?.response;
    const current = shown?.context_ids || docs.map((d) => d.id);
    const d = (this.mode === 0 ? this.savedSet : docs).find(
      (d) => d.id === current[choiceIndex(this.pos.plan, current.length)],
    );
    return (
      <div>
        <div class="fs-line">
          {["单轮回放", "准备", "新回答"].map((s, i) =>
            this.button(
              s,
              () => {
                this.mode = i;
                this.pos.plan = 0;
                this.paint();
              },
              this.mode === i,
            ),
          )}
        </div>
        <small>拟下一步计划 · 独立实验 · 不执行检索循环</small>
        {this.mode === 1 ? (
          <>
            <textarea
              rows={3}
              aria-label="计划问题"
              disabled={this.busy}
              value={this.prompt}
              onInput={(e) => {
                this.prompt = value(e);
                this.modelResult = null;
                this.pos.plan = 0;
                this.paint();
              }}
            />
            <p class="fs-note">
              {modelLabel()} · 将发问题及 {docs.length} 段。仅发送获准材料。
            </p>
            <div class="fs-line">
              <button
                disabled={!docs.length || !this.prompt.trim() || this.busy}
                onClick={() => {
                  this.modelResult = null;
                  const messages = evidenceMessages(this.prompt, docs);
                  this.execute(async (signal) => {
                    const response = await generate(messages, { signal });
                    return () => {
                      this.modelResult = {
                        response,
                        question: this.prompt,
                        context_ids: current,
                        request: { messages },
                        citation_check: citationCheck(response.text, current),
                      };
                      this.mode = 2;
                      this.pos.reply2 = 0;
                    };
                  }, "单轮实验未完成。检查连接或选择单轮回放。");
                }}
              >
                确认发送
              </button>
              {this.button("连接设置", () => openModelSettings())}
            </div>
          </>
        ) : x ? (
          <section>
            <small>
              {this.mode === 0 ? "保存的单轮回答" : "本次回答"} · {x.model} ·{" "}
              {x.seconds} 秒
            </small>
            {this.excerpt(shown.question, "planQ" + this.mode, 56)}
            {this.excerpt(x.text, "reply" + this.mode, 60)}
            <div class="fs-line">
              <span class="fs-note">
                {shown.citation_check?.missing_ids
                  ? "未见编号"
                  : shown.citation_check?.unknown_ids?.length
                    ? "有范围外编号"
                    : "编号仍需核义"}
              </span>
              {this.button("导出记录", () =>
                saveFile(this.code + "-plan.json", shown),
              )}
            </div>
          </section>
        ) : (
          <p>暂无本次回答。先核对准备页。</p>
        )}
        {(shown || this.mode === 1) && d && (
          <div class="fs-between">
            <b>{d.id}</b>
            {this.source(d)}
            {this.pager("plan", current.length, "条")}
          </div>
        )}
      </div>
    );
  }
  view() {
    return (
      <div class="fs iq">
        <div class="fs-line fs-tabs">
          {this.tabs.map((name, i) =>
            this.button(name, () => this.move(i), this.tab === i),
          )}
        </div>
        <div class="fs-center" key={this.code + "-" + this.tab}>
          {this.tab === 4
            ? this.model()
            : this.n < 2
              ? this.compare()
              : this.n === 2
                ? this.feedbackPage()
                : this.n === 3
                  ? this.bibliography()
                  : this.deepPage()}
          {this.busy ? (
            <div class="iq-info" role="status">
              处理中…{" "}
              {this.button("取消等待", () => {
                this.cancel();
                this.notice = "已取消等待，后续返回不写入。";
                this.paint();
              })}
            </div>
          ) : (
            this.notice && (
              <p class="iq-info" role="status">
                {this.notice}
              </p>
            )
          )}
        </div>
        {this.glossary()}
        {this.modal()}
      </div>
    );
  }
}
