// 候选，未经教师确认。第三周 D24–D28。
import { h, Fragment } from "@stencil/core";
import { FirstSteps } from "./first-steps";
import { state, Doc, saveFile, sourceLabel } from "../../lib/store";
import { bm25 } from "../../lib/math";
import {
  loadTasks,
  loadExamples,
  evidenceMessages,
} from "../../lib/model-tasks";
import {
  bridgeEndpoint,
  getModelConfig,
  modelLabel,
  openModelSettings,
  agentMessages,
  parseAction,
  generate,
  citationCheck,
} from "../../lib/model-client";
import { choiceIndex } from "../../lib/first-steps";
import { passages, inquiryLocation } from "../../lib/inquiry";
import { scopeStamp } from "../../lib/evidence-steps";
import {
  canFinish,
  validateMove,
  searchEvents,
  candidates,
  poolCounts,
  appResult,
  groups,
  periods,
  kinds,
  kindOf,
  inScope,
  literalCounts,
  decisions,
  Entry,
  checkNotes,
} from "../../lib/claim-check";

const routes = [
  ["动作", "试引", "实跑", "记录"],
  ["搜寻", "筛选", "轨迹", "重跑", "模型"],
  ["摘录", "引文", "回答", "重跑", "模型"],
  ["试判", "指标", "报告", "重跑", "模型"],
  ["检索", "语境", "论断", "笔记", "模型"],
];
const lex = {
  start: 24,
  sections: ["5.1", "5.2", "5.2", "5.2", "6.1–6.2"],
  words: [
    [
      "观察",
      "工具执行后传回的结果。",
      "在 ReAct 循环中，模型先提出动作。检索返回一列编号，读取才返回正文。下一轮把这些结果作为输入。",
    ],
    [
      "轮数上限",
      "限制模型最多提出几次动作。",
      "本例每轮只允许一次动作，结束也占一轮。用完四轮仍未完成，就保留过程和缺口。",
    ],
    [
      "候选",
      "检索返回的待选材料。",
      "同一编号可以出现在两次查询里。先按编号去重，再查选择器有没有保留它。",
    ],
    [
      "选择器",
      "依问题筛选候选的程序。",
      "课堂适配把模型答复里的 True 或 False 记为 1 或 0。这个值只记录取舍，不能用来估算可靠程度。",
    ],
    [
      "证据摘要",
      "从所取片段中概述有关内容。",
      "对照“信仰”前后的原句，核对摘要有没有保留主语和条件。摘要和最后的回答各查一次。",
    ],
    [
      "引文定位",
      "从回答追到支持它的原段。",
      "保存例的片段号能指到课堂节录。运行中的内部标识还要查映射表，不能当作原刊页码。",
    ],
    [
      "主张",
      "回答中可分别核查的判断。",
      "把同一段回答拆成两句。一句有据，不能推定下一句提到的事件也发生过。",
    ],
    [
      "忠实度",
      "回答中获上下文支持的主张占比。",
      "本例按模型抽取和判断的主张计数。先看它怎么拆句，再对照人工判断。这个比例不能代替史料批判。",
    ],
    [
      "异写",
      "同一检索词的不同写法。",
      "保留工作转录的字形，分别检索宗教和宗敎。合看时同一片段只计一次，再由页影核对字形。",
    ],
    [
      "反例",
      "能使原先概括失效的材料。",
      "先说清判断涉及谁、何时、何种文体，再找与它相抵触的原句。某类材料未提及这个问题，本身不能构成反例。",
    ],
  ],
};
let bundled: Promise<any>;
const val = (e: Event) => (e.target as HTMLInputElement).value;
const link = (url: string, label: string) => (
  <a target="_blank" rel="noreferrer" href={url}>
    {label} ↗
  </a>
);
export class ClaimCheck extends FirstSteps {
  private n: number;
  private tab = 0;
  private savedDocs: Doc[] = [];
  private example: any;
  private task: any;
  private msg = "";
  private busy = false;
  private controller: AbortController;
  private seq = 0;
  private fresh: any;
  private appQuery = "";
  private prompt = "";
  private reply: any;
  private mode = 0;
  private picks = new Map<string, number>();
  private claim = 0;
  private votes = [0, 0];
  private hidden = false;
  private part = 0;
  private showCriteria = false;
  private sel = 0;
  private testId = "";
  private reads: string[] = [];
  private answer = "";
  private loop: any;
  private filters = [0, 0, 0];
  private query = "宗教";
  private hits: any[] = [];
  private notes: Entry[] = [];
  private ccDraft = "";
  private verdict = 0;
  private draftKey = "";
  constructor(
    host: HTMLElement,
    private code: string,
    private app: any,
  ) {
    super(host, code, lex);
    this.n = Number(code.slice(1)) - 24;
    this.appQuery = app?.result.query || "";
    this.testId = state.docs[0]?.id;
    if (this.n === 4) this.find();
    this.load();
  }
  private async load() {
    try {
      const [original, tasks, samples] = await Promise.all([
        (bundled ??= fetch("assets/data/corpus.json").then((r) => r.json())),
        loadTasks(),
        loadExamples(),
      ]);
      this.savedDocs = original.records;
      this.task = tasks[this.code];
      this.prompt = this.task.question;
      this.example = samples.examples.find((x) => x.demo_id === this.code);
    } catch {
      this.msg = "随课示例未载全，请刷新。";
    }
    this.paint();
  }
  protected location(d: Doc) {
    if (
      !d.locator &&
      d.pdf_page != null &&
      d.printed_page != null &&
      d.source_id !== "JP13"
    )
      return "PDF 序 " + d.pdf_page + " / 印刷页 " + d.printed_page;
    return inquiryLocation(d, super.location(d));
  }
  cancel() {
    this.controller?.abort();
    this.seq++;
    this.busy = false;
  }
  changeModel() {
    this.cancel();
    this.reply = this.loop = this.fresh = null;
    this.mode = 0;
    this.resetApp();
    this.msg = "连接已变，已退出本次运行。";
    this.paint();
  }
  resetCorpus() {
    super.resetCorpus();
    this.cancel();
    this.reply = this.loop = null;
    this.mode = 0;
    this.pos = {};
    this.testId = state.docs[0]?.id;
    this.reads = [];
    this.answer = "";
    this.notes = [];
    this.ccDraft = "";
    this.verdict = 0;
    if (this.n === 4) this.find();
    this.msg = this.app
      ? "网页库已变，应用记录仍用原库。"
      : "库已更新，本页旧操作已清空。";
    this.paint();
  }
  private async ccJob(
    fn: (signal: AbortSignal) => Promise<() => void>,
    fail: string,
  ) {
    this.cancel();
    const seq = this.seq;
    this.controller = new AbortController();
    this.busy = true;
    this.msg = "";
    this.paint();
    try {
      const apply = await fn(this.controller.signal);
      if (seq === this.seq) apply();
    } catch {
      if (seq === this.seq) this.msg = fail;
    } finally {
      if (seq === this.seq) {
        this.busy = false;
        this.paint();
      }
    }
  }
  private move(i: number) {
    if (this.busy) {
      this.cancel();
      this.msg = "已取消等待。";
    } else this.msg = "";
    this.tab = i;
    this.paint();
  }
  private options(names: string[], i: number, fn: (i: number) => void) {
    return (
      <div class="fs-line">
        {names.map((s, k) =>
          this.button(
            s,
            () => {
              fn(k);
              this.paint();
            },
            k === i,
          ),
        )}
      </div>
    );
  }
  private list(
    name: string,
    opts: string[],
    index: number,
    fn: (i: number) => void,
  ) {
    return (
      <select
        aria-label={name}
        ref={(el) => {
          if (el) el.value = String(index);
        }}
        onChange={(e) => {
          fn(+val(e));
          this.paint();
        }}
      >
        {opts.map((x, i) => (
          <option value={String(i)}>{x}</option>
        ))}
      </select>
    );
  }
  private piece(s: string, key: string, limit = 50) {
    const parts = passages(String(s || "").replace(/\s+/g, " "), limit);
    return (
      <div class="fs-reading">
        <p class="fs-text">
          {parts[choiceIndex(this.pos[key], parts.length)] || "无内容"}
        </p>
        {this.pager(key, parts.length)}
      </div>
    );
  }
  private textDoc(id: string) {
    return this.savedDocs.find((d) => d.id === id);
  }
  private locate(id: string, text?: string) {
    const d = this.textDoc(id);
    return d &&
      (!text || d.text.replace(/\s/g, "") === text.replace(/\s/g, "")) ? (
      this.source(d)
    ) : (
      <span>无同文节录，待核</span>
    );
  }
  private get r() {
    return this.fresh || this.app.result;
  }
  private label() {
    return (
      <small>
        {this.fresh ? "本次返回" : "应用保存例"} · {this.app.name} ·{" "}
        {this.r.seconds} 秒
      </small>
    );
  }
  private resetApp() {
    this.pos = {};
    this.picks.clear();
    this.sel = 0;
    this.claim = 0;
    this.showCriteria = false;
    this.votes = [0, 0];
    this.hidden = false;
    this.part = 0;
  }
  private appPanel() {
    const a = this.app;
    return (
      <div>
        <small>仅连接本机课堂应用 · 网页追加材料不进入应用</small>
        {this.n === 3 ? (
          <p>固定两项单题，分别评回答和研究报告。</p>
        ) : (
          <textarea
            rows={2}
            aria-label="应用问题"
            disabled={this.busy}
            value={this.appQuery}
            onInput={(e) => {
              this.appQuery = val(e);
              this.msg = "";
              this.paint();
            }}
          />
        )}
        <div class="fs-line">
          <button
            disabled={this.busy || !this.appQuery.trim()}
            onClick={() => {
              const q = this.appQuery.trim();
              this.ccJob(async (signal) => {
                const response = await fetch(
                  bridgeEndpoint(
                    getModelConfig().bridge,
                    "/api/tool/" + a.slug,
                  ),
                  {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ query: q }),
                    signal: AbortSignal.any([
                      signal,
                      AbortSignal.timeout(660000),
                    ]),
                  },
                );
                if (!response.ok) throw Error();
                const data = appResult(this.code, await response.json(), q);
                return () => {
                  this.fresh = data;
                  this.resetApp();
                  this.tab = 0;
                };
              }, "本次未取得有效结果，原记录保留。");
            }}
          >
            本机重跑
          </button>
          {this.button("看保存例", () => {
            if (this.fresh) this.resetApp();
            this.fresh = null;
            this.appQuery = a.result.query;
            this.move(0);
          })}
          {this.button("导出所示", () =>
            saveFile(this.code + "-app.json", {
              mode: this.fresh ? "live" : "saved",
              result: this.r,
            }),
          )}
        </div>
        <section>
          {this.label()}
          {this.piece(
            this.r.query +
              " · " +
              this.r.model +
              " · " +
              this.r.run_at +
              " · " +
              this.r.version,
            "version",
            60,
          )}
        </section>
        <div class="fs-line">
          {link("assets/guides/" + a.slug + ".md", "运行指南")}
          {link(a.url, "原项目")}
          {this.n === 3 &&
            link(
              "https://github.com/Ayanami0730/deep_research_bench",
              "评测库",
            )}
        </div>
      </div>
    );
  }
  private runLoop(practice = false) {
    const query = practice ? "教学构造 · 连搜四次不读取" : this.prompt.trim(),
      docs = state.docs;
    this.loop = null;
    this.ccJob(async (signal) => {
      const log: any = {
        query,
        turns: [],
        practice,
        stop: "四轮用尽，未完成",
        answer: "",
        corpus: await scopeStamp(docs),
      };
      const observations: any[] = [];
      for (let i = 0; i < 4; i++) {
        const request = agentMessages({
          query,
          observations,
          allowed_tools: ["search", "read", "finish"],
        });
        const turn: any = practice ? {} : { request };
        log.turns.push(turn);
        try {
          signal.throwIfAborted();
          turn.response = practice
            ? {
                model: "规则演练",
                text: JSON.stringify({
                  action: "search",
                  query: ["宗教", "宗敎", "信仰", "神道"][i],
                }),
              }
            : await generate(request, { json: true, signal });
          signal.throwIfAborted();
          const a = (turn.action = parseAction(turn.response.text));
          const reason = validateMove(a, observations);
          if (reason) {
            log.stop = reason;
            break;
          }
          if (a.tool === "finish") {
            log.answer = a.answer;
            log.stop = "结束，编号相符，内容待核";
            break;
          }
          if (a.tool === "search") {
            turn.result = bm25(docs, a.query)
              .slice(0, 5)
              .map((x) => ({
                id: x.id,
                score: x.score,
                title: docs.find((d) => d.id === x.id)?.title,
              }));
          } else {
            const d = docs.find((x) => x.id === a.id);
            if (!d?.text.trim()) {
              log.stop = "找不到正文";
              break;
            }
            turn.result = { id: d.id, text: d.text, source: sourceLabel(d) };
          }
          observations.push({ action: a, result: turn.result });
        } catch {
          log.stop = turn.response
            ? "工具参数或执行有误"
            : "未收到有效模型返回";
          break;
        }
      }
      return () => {
        this.loop = log;
        this.pos.turn = log.turns.length - 1;
        for (let i = 0; i < 4; i++) this.pos["log" + i] = 0;
        this.tab = 3;
      };
    }, "运行未完成，请检查本机连接。");
  }
  private agentPage() {
    if (this.tab === 1) {
      const d = state.docs.find((x) => x.id === this.testId);
      const reason = canFinish(this.answer, this.reads);
      return (
        <div>
          <small>手动模拟 · 用当前库 {state.docs.length} 条测试结束条件</small>
          <div class="fs-line">
            {this.list(
              "试引材料",
              state.docs.map((x) => x.id),
              state.docs.indexOf(d),
              (i) => {
                this.testId = state.docs[i].id;
                this.pos.test = 0;
              },
            )}
            {this.source(d)}
          </div>
          <section>
            {this.piece(d.text, "test", 38)}
            <div class="fs-line">
              {this.button(
                this.reads.includes(d.id) ? "撤去已读" : "模拟已读",
                () => {
                  this.reads = this.reads.includes(d.id)
                    ? this.reads.filter((x) => x !== d.id)
                    : [...this.reads, d.id];
                  this.paint();
                },
                this.reads.includes(d.id),
              )}
              {this.button("插入编号", () => {
                this.answer += "[" + d.id + "]";
                this.paint();
              })}
              {this.button("清空", () => {
                this.reads = [];
                this.answer = "";
                this.paint();
              })}
            </div>
          </section>
          <textarea
            rows={2}
            aria-label="试引回答"
            placeholder="输入回答，引用用 [编号]"
            value={this.answer}
            onInput={(e) => {
              this.answer = val(e);
              this.paint();
            }}
          />
          <b role="status">
            已读 {this.reads.length} 条 ·{" "}
            {reason ? "拒绝结束 · " + reason : "编号通过，仍须核对原意"}
          </b>
        </div>
      );
    }
    if (this.tab === 2)
      return (
        <div>
          <h2>下一步交给模型选择</h2>
          <textarea
            rows={3}
            aria-label="研究问题"
            disabled={this.busy}
            value={this.prompt}
            onInput={(e) => {
              this.prompt = val(e);
              this.loop = null;
              this.paint();
            }}
          />
          <p>{modelLabel()} · 最多四轮</p>
          <p class="fs-note">
            将发送问题、检索所得题名和随后读取的正文。仅用获准材料。重复查询或重复读取即停。
          </p>
          <div class="fs-line">
            <button
              disabled={this.busy || !this.prompt.trim()}
              onClick={() => this.runLoop()}
            >
              确认运行
            </button>
            {this.button("连接设置", openModelSettings)}
          </div>
        </div>
      );
    if (this.tab === 3) {
      const log = this.loop;
      if (!log)
        return (
          <div>
            <p>暂无本次记录。可先演练只搜索、不读取的情形。</p>
            {this.button("演练四轮上限", () => this.runLoop(true))}
            <small>固定四个检索词，在当前库计算，不调用模型。</small>
          </div>
        );
      const i = choiceIndex(this.pos.turn, log.turns.length),
        t = log.turns[i];
      const id = t.action?.tool === "read" ? t.result?.id : null;
      return (
        <div>
          <small>
            {log.practice ? "教学构造 · 浏览器检索" : "本次模型运行"} ·{" "}
            {log.stop}
          </small>
          <div class="fs-between">
            <b>
              {t.action?.tool || "请求"} · {t.response?.model || "未返回"}
            </b>
            {this.pager("turn", log.turns.length, "轮")}
          </div>
          <section>
            {this.piece(
              JSON.stringify({
                action: t.action,
                returned: t.result,
                seconds: t.response?.seconds,
              }),
              "log" + i,
              85,
            )}
          </section>
          <div class="fs-line">
            {this.button("导出过程", () => saveFile("D24-run.json", log))}
            {id && this.source(state.docs.find((d) => d.id === id))}
            {this.button("看保存例", () => this.move(0))}
            {this.button("四轮演练", () => this.runLoop(true))}
          </div>
        </div>
      );
    }
    const ex = this.example;
    if (!ex) return <p>正在读取动作记录…</p>;
    const a = ex.trace.filter((x) => x.event === "model_proposal")[this.part]
      .action;
    const results = ex.trace.find((x) => x.tool === "search").result;
    const read = ex.trace.find((x) => x.tool === "read").result;
    const rec = results[choiceIndex(this.pos.res, results.length)];
    return (
      <div>
        <small>保存例 · {ex.response.model} · 三轮动作</small>
        {this.options(
          ["1 搜索", "2 读取", "3 结束"],
          this.part,
          (i) => (this.part = i),
        )}
        <div class="fs-pair">
          <section>
            <small>模型提出 · {a.tool}</small>
            {this.piece(a.query || a.id || a.answer, "action" + this.part, 48)}
          </section>
          <section class="fs-decision">
            <small>
              执行器 · {["检索返回", "读取返回", "接受结束"][this.part]}
            </small>
            {this.part === 0 ? (
              <>
                <b>
                  {rec.id} · {rec.score.toFixed(3)}
                </b>
                <div class="fs-between">
                  {this.locate(rec.id)}
                  {this.pager("res", results.length, "条")}
                </div>
              </>
            ) : (
              <>
                {this.part === 1 ? (
                  this.piece(read.text, "observed", 46)
                ) : (
                  <p>引用指向已读片段。原句“三性不爲宗教說也”怎样限制回答？</p>
                )}
                <div class="fs-line">
                  {read.id}
                  {this.locate(read.id, read.text)}
                </div>
              </>
            )}
          </section>
        </div>
        <div class="fs-between">
          <span class="fs-note">检索只给候选，读取才见正文。</span>
          {this.button("导出保存例", () => saveFile("D24-example.json", ex))}
        </div>
      </div>
    );
  }
  private pasa() {
    const r = this.r,
      search = searchEvents(r),
      rows = candidates(r);
    if (!this.tab) {
      const i = choiceIndex(this.pos.search, search.length),
        e = search[i],
        counts = poolCounts(r);
      return (
        <div>
          {this.label()}
          {this.piece(r.query, "pasaQ")}
          <div class="cc-count">
            {["返回条次", "不同编号", "程序保留"].map((s, k) => (
              <div>
                <b>{counts[k]}</b>
                {s}
              </div>
            ))}
          </div>
          {e ? (
            <section>
              <div class="fs-between">
                <small>检索日志 · 第 {i + 1} 次</small>
                {this.pager("search", search.length, "次")}
              </div>
              {this.piece(e.query, "searchQ" + i, 40)}
              <div class="fs-line cc-ids">
                {e.ids.map((id: string) =>
                  this.button(id, () => {
                    this.sel = rows.findIndex((x) => x.arxiv_id === id);
                    if (this.sel < 0) {
                      this.sel = 0;
                      this.msg = "记录中无对应候选。";
                      this.paint();
                    } else this.move(1);
                  }),
                )}
              </div>
            </section>
          ) : (
            <p>没有检索返回记录。</p>
          )}
          <p class="fs-note">
            点编号看筛选。检索日志按次记录，结果树里同一编号可以只出现一次。
          </p>
        </div>
      );
    }
    if (this.tab === 1) {
      const row = rows[this.sel];
      if (!row) return <p>结果树没有候选，回到搜寻查日志。</p>;
      const id = row.arxiv_id,
        judgment = this.picks.get(id) || 0;
      return (
        <div>
          <div class="fs-between">
            <small>课堂节录 · {id}</small>
            {this.locate(id, row.abstract)}
          </div>
          {this.list(
            "候选编号",
            rows.map((x) => x.title),
            this.sel,
            (i) => (this.sel = i),
          )}
          <div class="fs-pair">
            <section>
              <small>
                候选原段 · 检出{" "}
                {search.filter((t) => t.ids.includes(id)).length} 次
              </small>
              {this.piece(row.abstract, "candidate" + this.sel, 50)}
            </section>
            <section class="fs-decision">
              <small>能用来回答原问吗？</small>
              {this.options(["未判", "保留", "舍去"], judgment, (i) =>
                this.picks.set(id, i),
              )}
              <b>
                {judgment
                  ? "程序" +
                    (row.select_score ? "保留" : "舍去") +
                    " · 与你" +
                    (judgment === (row.select_score ? 1 : 2) ? "相同" : "不同")
                  : "先判断，再看程序取舍"}
              </b>
            </section>
          </div>
          <p class="fs-note">
            课堂用 4B 模型作二选一。尚无核实的引用关系，未增收引文。
          </p>
        </div>
      );
    }
    const t = choiceIndex(this.pos.trace, r.trace.length);
    return (
      <div>
        {this.label()}
        <div class="fs-between">
          <b>PaperAgent · 输入与返回</b>
          {this.pager("trace", r.trace.length, "项")}
        </div>
        <section>
          {this.piece(
            JSON.stringify(r.trace[t] || "缺记录"),
            "traceText" + t,
            88,
          )}
        </section>
        <p class="fs-note">
          调度沿用原项目，检索限本机史料。未用 PaSa
          专用权重或在线论文库。记录中的论文编号栏装的是节录号。
        </p>
      </div>
    );
  }
  private paper() {
    const r = this.r,
      i = choiceIndex(this.pos.src, r.sources.length),
      s = r.sources[i];
    const id = s?.title.split(" ")[0],
      d = this.textDoc(id);
    const head = (
      <div class="fs-between">
        <small>
          Docs · 入库 {r.records} 段 → 取证 {r.sources.length} 段
        </small>
        {this.pager("src", r.sources.length, "条")}
      </div>
    );
    if (this.tab === 2)
      return (
        <div>
          {this.label()}
          {this.piece(r.query, "paperQ")}
          <section>
            <small>模型回答 · 待核</small>
            {this.piece(r.answer, "paperAnswer", 76)}
          </section>
          {head}
          {s && (
            <div class="fs-line">
              {id}
              {this.locate(id, s.text)}
              {this.button("回读摘要", () => this.move(0))}
            </div>
          )}
        </div>
      );
    if (!s)
      return (
        <div>
          {head}
          <p>未返回证据段。请检查材料接入和问题，暂缓引用。</p>
        </div>
      );
    if (!this.tab)
      return (
        <div>
          {head}
          {this.piece(r.query, "docQ")}
          <div class="fs-pair">
            <section>
              <small>工作转录 · {id}</small>
              {this.piece(s.text, "sourceText" + i, 52)}
            </section>
            <section class="fs-decision">
              <small>模型摘要 · 待核</small>
              {this.piece(s.summary, "summary" + i, 52)}
            </section>
          </div>
          <div class="fs-between">
            {this.locate(id, s.text)}
            {this.button("核对回答中的引文", () => this.move(1))}
          </div>
        </div>
      );
    const hasText =
      !!d && d.text.replace(/\s/g, "") === s.text.replace(/\s/g, "");
    const cited = r.answer.includes(id);
    return (
      <div>
        {this.label()}
        <h2>回答里的编号能回到哪一页？</h2>
        {head}
        {this.options(
          ["有节录", "模拟缺件"],
          +this.hidden,
          (k) => (this.hidden = !!k),
        )}
        <section>
          <small>
            {id} · {cited ? "回答中出现" : "回答中未见此号"}
          </small>
          {this.hidden || !hasText ? (
            <p>缺少匹配正文。保留编号，先补件再核引文。</p>
          ) : (
            <>
              <b>{d.title}</b>
              <div class="fs-between">
                {this.location(d)}
                {this.source(d)}
              </div>
            </>
          )}
        </section>
        <p class="fs-note">
          本次仅查入库节录，未扩查外部书目。pqac 标识须另核映射，不能用作页码。
        </p>
      </div>
    );
  }
  private evaluation() {
    const r = this.r,
      b = r.benchmark,
      ctx = r.input.retrieved_context[0],
      claims = r.input.response.split("。").filter(Boolean),
      j = this.claim;
    if (this.tab === 2)
      return (
        <div>
          <small>DeepResearch Bench · RACE 课堂单题 · 另一个问题</small>
          {this.piece(b.query, "raceQ")}
          <div class="fs-pair">
            <section>
              <small>构造的待评报告</small>
              {this.piece(b.test_answer, "test", 42)}
            </section>
            <section class="fs-decision">
              <small>参照回答</small>
              {this.piece(b.reference_answer, "ref", 42)}
            </section>
          </div>
          <div class="fs-between">
            <b>综合分 {b.evaluation.overall_score.toFixed(3)}</b>
            {this.button(
              "查评分依据",
              () => {
                this.showCriteria = !this.showCriteria;
                this.paint();
              },
              !!this.showCriteria,
            )}
          </div>
          {this.showCriteria ? (
            this.piece(JSON.stringify(b.criteria), "criteria", 55)
          ) : (
            <p class="fs-note">只比较这一对报告。未跑全榜及联网核验。</p>
          )}
        </div>
      );
    const result = r.results_detail.results[0],
      m = r.results_detail.metrics;
    if (!this.tab)
      return (
        <div>
          <small>课堂构造的待评回答 · 先对照原段</small>
          {this.options(
            claims.map((_, i) => "主张 " + (i + 1)),
            j,
            (i) => (this.claim = i),
          )}
          <div class="fs-pair">
            <section>
              <small>工作转录 · {ctx.doc_id}</small>
              {this.piece(ctx.text, "claimSource", 50)}
            </section>
            <section class="fs-decision">
              <small>待评句 · 可能含错</small>
              <p class="fs-text">{claims[j]}。</p>
            </section>
          </div>
          {this.options(decisions, this.votes[j], (v) => (this.votes[j] = v))}
          <div class="fs-between">
            {this.locate(ctx.doc_id, ctx.text)}
            {this.button("看模型评判", () => this.move(1))}
          </div>
        </div>
      );
    const values = [
      m.retriever_metrics.claim_recall,
      m.generator_metrics.faithfulness,
    ];
    return (
      <div>
        {this.label()}
        <div class="cc-count">
          {["检索覆盖参照主张", "回答忠实度"].map((s, i) => (
            <div>
              <b>{values[i]}%</b>
              {s}
            </div>
          ))}
        </div>
        {this.options(
          ["拆句", "参照", "题目"],
          this.part,
          (k) => (this.part = k),
        )}
        <section>
          {!this.part ? (
            <>
              <small>
                人工按原句标注 ·{" "}
                {this.votes
                  .map((v, i) => "句" + (i + 1) + " " + decisions[v])
                  .join(" / ")}
              </small>
              {this.piece(
                result.response_claims
                  .map(
                    (x, i) =>
                      x.join(" · ") +
                      " → " +
                      result.retrieved2response[i].join(" / "),
                  )
                  .join("。"),
                "modelClaims",
                60,
              )}
            </>
          ) : (
            this.piece(
              this.part === 1 ? r.input.gt_answer : r.input.query,
              "metrics" + this.part,
            )
          )}
        </section>
        <p class="fs-note">
          模型另行拆句。Neutral
          表示未判出支持或矛盾。此题用于练习，调试后需换独立题检验。
        </p>
        <div class="fs-line">
          {this.button("导出判断", () =>
            saveFile("D27-claims.json", {
              input: r.input,
              mode: this.fresh ? "live" : "saved",
              human: claims.map((text, i) => ({
                text,
                judgment: decisions[this.votes[i]],
              })),
              model: result,
            }),
          )}
        </div>
      </div>
    );
  }
  private get poolDocs() {
    return state.docs.filter((d) => inScope(d, this.filters));
  }
  private find() {
    this.hits = this.query.trim() ? bm25(this.poolDocs, this.query.trim()) : [];
    this.pos.hit = 0;
    this.msg = "";
    this.paint();
  }
  private get selectedDoc() {
    return state.docs.find(
      (d) =>
        d.id === this.hits[choiceIndex(this.pos.hit, this.hits.length)]?.id,
    );
  }
  private ccRecord(e: Entry) {
    this.notes.push(e);
    this.pos.entry = this.notes.length - 1;
    this.ccDraft = "";
    this.verdict = 0;
    this.move(3);
  }
  private notebook() {
    const i = choiceIndex(this.pos.entry, this.notes.length),
      entry = this.notes[i],
      d = entry && state.docs.find((x) => x.id === entry.id);
    return (
      <div>
        <div class="fs-between">
          <small>共 {this.notes.length} 条 · 换库或刷新前请导出</small>
          {this.pager("entry", this.notes.length, "条")}
        </div>
        {entry ? (
          <section>
            <div class="fs-between">
              <b>
                {entry.id} · {decisions[entry.verdict]}
              </b>
              {this.source(d)}
            </div>
            {this.piece(
              [
                entry.query,
                groups[entry.filters[0]],
                periods[entry.filters[1]],
                kinds[entry.filters[2]],
              ].join(" · "),
              "filters" + i,
              40,
            )}
            {this.piece(entry.note, "note" + i, 45)}
            {this.button("回到这次检索", () => {
              this.query = entry.query;
              this.filters = [...entry.filters];
              this.find();
              this.pos.hit = this.hits.findIndex((x) => x.id === entry.id);
              this.move(0);
            })}
          </section>
        ) : (
          <p>从“论断”记下支持或限制判断的段落。</p>
        )}
        <div class="fs-line">
          <button
            disabled={!entry || this.busy}
            onClick={() =>
              this.ccJob(async () => {
                const stamp = await scopeStamp(state.docs);
                return () =>
                  saveFile("D28-notes.json", {
                    format: "week03/notes/1",
                    stamp,
                    rounds: this.notes,
                  });
              }, "导出未完成。")
            }
          >
            导出笔记
          </button>
          <button disabled={this.busy} onClick={() => this.file?.click()}>
            读回笔记
          </button>
          <input
            hidden
            ref={(el) => (this.file = el)}
            type="file"
            accept=".json"
            aria-label="选择笔记文件"
            onChange={(e) => {
              const el = e.target as HTMLInputElement,
                f = el.files?.[0];
              el.value = "";
              if (f)
                this.ccJob(async () => {
                  if (f.size > 5000000) throw Error();
                  const notes = checkNotes(
                    JSON.parse(await f.text()),
                    await scopeStamp(state.docs),
                    state.docs,
                    bm25,
                  );
                  return () => {
                    this.notes = notes;
                    this.pos = {};
                    this.msg = "已核对本库，读回 " + notes.length + " 条。";
                  };
                }, "文件或语料不符，保留原笔记。");
            }}
          />
        </div>
        <p class="fs-note">读回会替换当前笔记，仅限原库。文件只留本机。</p>
      </div>
    );
  }
  private file: HTMLInputElement;
  private historyPage() {
    if (this.tab === 3) return this.notebook();
    const k = choiceIndex(this.pos.hit, this.hits.length),
      hit = this.hits[k],
      d = this.selectedDoc;
    const selected = d && (
      <div class="fs-between">
        <b>{d.id}</b>
        {this.pager("hit", this.hits.length, "条")}
        {this.source(d)}
      </div>
    );
    if (!this.tab) {
      const counts = literalCounts(this.poolDocs);
      return (
        <div>
          <small>哪些段落谈到宗教？ · 署名含合著，按记录年筛选</small>
          <div class="fs-line">
            {[groups, periods, kinds].map((opts, i) =>
              this.list(
                ["来源范围", "年份", "文体"][i],
                opts,
                this.filters[i],
                (k) => {
                  this.filters[i] = k;
                  this.find();
                },
              ),
            )}
          </div>
          <div class="cc-count">
            {["宗教", "宗敎", "两式去重"].map((s, i) => (
              <button
                aria-pressed={String(
                  this.query === ["宗教", "宗敎", "宗教 宗敎"][i],
                )}
                onClick={() => {
                  this.query = ["宗教", "宗敎", "宗教 宗敎"][i];
                  this.find();
                }}
              >
                <b>{counts[i]}</b>
                {s}
              </button>
            ))}
          </div>
          <div class="fs-line">
            <input
              aria-label="检索词"
              value={this.query}
              onInput={(e) => {
                this.query = val(e);
                this.find();
              }}
            />
            <span>
              命中 {this.hits.length} / {this.poolDocs.length} 段
            </span>
          </div>
          {d ? (
            <section>
              {selected}
              <small>
                BM25 · {hit.score.toFixed(3)} · {d.year || "年待核"} ·{" "}
                {kinds[kindOf(d)]}
              </small>
              {this.piece(d.title + " · " + d.text, "result" + d.id, 42)}
            </section>
          ) : (
            <p>
              {this.query.trim()
                ? "本范围未命中。换字形或放宽条件再查。"
                : "请输入检索词。"}
            </p>
          )}
          <p class="fs-note">
            上方按字面数段。下方按双字词项排序，可试“神道”或“國家”。
          </p>
        </div>
      );
    }
    if (!d)
      return (
        <p>没有可回查的命中。{this.button("回到检索", () => this.move(0))}</p>
      );
    if (this.tab === 1) {
      const variants = state.docs.filter(
        (x) => x.id !== d.id && x.source_id && x.source_id === d.source_id,
      );
      const other =
        variants[choiceIndex(this.pos["other" + d.id], variants.length)];
      return (
        <div>
          {selected}
          {this.piece(
            [d.author || "作者待核", d.title, this.location(d)].join(" · "),
            "title" + d.id,
            52,
          )}
          {this.options(
            ["同源对读", "年代与身份"],
            this.part,
            (i) => (this.part = i),
          )}
          <div class="fs-pair">
            <section>
              <small>工作转录 · 留意否定和条件</small>
              {this.piece(d.text, "context" + d.id, 48)}
            </section>
            <section class="fs-decision">
              {this.part ? (
                this.piece(
                  [
                    d.text_role || "身份待核",
                    "记录年 " + (d.year || "待核"),
                    "言说 " + (d.utterance_date || "待核"),
                    "刊行 " + (d.publication_date || "待核"),
                    d.date_note,
                  ]
                    .filter(Boolean)
                    .join(" · "),
                  "dates" + d.id,
                  58,
                )
              ) : other ? (
                <>
                  <div class="fs-between">
                    <small>同来源 · {other.id}</small>
                    {this.source(other, "查对照")}
                  </div>
                  {this.piece(other.text, "parallel" + other.id, 38)}
                  {this.pager("other" + d.id, variants.length, "项")}
                </>
              ) : (
                <p>无同来源的另一段。请按定位补查上下文。</p>
              )}
            </section>
          </div>
          <p class="fs-note">同来源未必相邻。未附独立校本的地方需回看页影。</p>
        </div>
      );
    }
    const key = JSON.stringify([d.id, this.query, this.filters]);
    if (this.draftKey !== key) {
      this.draftKey = key;
      this.verdict = 0;
      this.ccDraft = "";
    }
    return (
      <div>
        {selected}
        <small>从这段话，能把个人信仰与国家秩序联系到哪一步？</small>
        <section>{this.piece(d.text, "context" + d.id, 52)}</section>
        {this.options(decisions, this.verdict, (i) => (this.verdict = i))}
        <textarea
          rows={2}
          aria-label="判断理由"
          placeholder="写出能支持的范围，或需要补查的反例"
          value={this.ccDraft}
          onInput={(e) => {
            this.ccDraft = val(e);
            this.paint();
          }}
        />
        <div class="fs-line">
          <button
            disabled={!this.verdict || !this.ccDraft.trim()}
            onClick={() =>
              this.ccRecord({
                id: d.id,
                query: this.query.trim(),
                filters: [...this.filters],
                ids: this.hits.slice(0, 5).map((x) => x.id),
                note: this.ccDraft,
                verdict: this.verdict,
              })
            }
          >
            记下本轮
          </button>
          {this.button("查看笔记", () => this.move(3))}
        </div>
      </div>
    );
  }
  private model() {
    if (!this.example || !this.task) return <p>单轮实验尚未载入。</p>;
    const docs: Doc[] = state.version
      ? bm25(state.docs, this.prompt)
          .slice(0, 4)
          .map((x) => state.docs.find((d) => d.id === x.id))
      : this.task.ids
          .map((id) => state.docs.find((d) => d.id === id))
          .filter(Boolean);
    const shown = this.mode === 0 ? this.example : this.reply;
    const list =
      this.mode === 1 ? docs.map((d) => d.id) : shown?.context_ids || [];
    const id = list[choiceIndex(this.pos.model, list.length)];
    const d = (this.mode === 0 ? this.savedDocs : docs).find(
      (x) => x.id === id,
    );
    return (
      <div>
        {this.options(["单轮回放", "准备", "新回答"], this.mode, (k) => {
          this.cancel();
          this.mode = k;
          this.pos.model = 0;
          this.msg = "";
        })}
        <small>独立模型实验 · {this.task.title}</small>
        {this.mode === 1 ? (
          <>
            <textarea
              rows={3}
              aria-label="单轮问题"
              disabled={this.busy}
              value={this.prompt}
              onInput={(e) => {
                this.prompt = val(e);
                this.reply = null;
                this.pos.model = 0;
                this.paint();
              }}
            />
            <p class="fs-note">
              {modelLabel()} · 将发送问题及 {docs.length} 段。仅用获准材料。
            </p>
            <div class="fs-line">
              <button
                disabled={this.busy || !this.prompt.trim() || !docs.length}
                onClick={() => {
                  const messages = evidenceMessages(this.prompt, docs);
                  this.reply = null;
                  this.ccJob(async (signal) => {
                    const response = await generate(messages, { signal });
                    return () => {
                      this.reply = {
                        response,
                        request: { messages },
                        context_ids: list,
                        question: this.prompt,
                        citation_check: citationCheck(response.text, list),
                      };
                      this.mode = 2;
                      this.pos.newAnswer = 0;
                    };
                  }, "本次单轮回答未完成，请查连接。");
                }}
              >
                确认发送
              </button>
              {this.button("连接设置", openModelSettings)}
            </div>
          </>
        ) : shown ? (
          <section>
            {this.piece(shown.question, "modelQ" + this.mode, 48)}
            {this.piece(
              shown.response.text,
              this.mode ? "newAnswer" : "savedAnswer",
              54,
            )}
            <div class="fs-between">
              <small>
                {shown.response.model} · {shown.response.seconds} 秒 ·{" "}
                {shown.citation_check?.missing_ids
                  ? "缺编号"
                  : shown.citation_check?.unknown_ids?.length
                    ? "有范围外编号"
                    : "仍须核义"}
              </small>
              {this.button("导出记录", () =>
                saveFile(this.code + "-reply.json", shown),
              )}
            </div>
          </section>
        ) : (
          <p>本次暂无回答。先检查准备页。</p>
        )}
        {d && (
          <div class="fs-between">
            <b>{id}</b>
            {this.source(d)}
            {this.pager("model", list.length, "条")}
          </div>
        )}
      </div>
    );
  }
  view() {
    return (
      <div class="fs cc">
        <div class="fs-line fs-tabs">
          {routes[this.n].map((s, i) =>
            this.button(s, () => this.move(i), i === this.tab),
          )}
        </div>
        <div class="fs-center" key={this.code + this.tab}>
          {this.tab === 4
            ? this.model()
            : this.app && this.tab === 3
              ? this.appPanel()
              : this.n === 0
                ? this.agentPage()
                : this.n === 1
                  ? this.pasa()
                  : this.n === 2
                    ? this.paper()
                    : this.n === 3
                      ? this.evaluation()
                      : this.historyPage()}
          {this.busy ? (
            <div class="fs-line" role="status">
              正在处理…
              {this.button("取消等待", () => {
                this.cancel();
                this.msg = "已取消等待，忽略后到的返回。";
                this.paint();
              })}
            </div>
          ) : (
            this.msg && (
              <p class="cc-notice" role="status">
                {this.msg}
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
