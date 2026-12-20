// 候选，未经教师确认。第三周 D10–D14。
import { h, Fragment } from "@stencil/core";
import { state, Doc, saveFile } from "../../lib/store";
import { bm25, metrics, rankVectors, cosine } from "../../lib/math";
import { fulltext, vectorSearch, embed } from "../../lib/engines";
import {
  getModelConfig,
  bridgeEndpoint,
  generate,
  modelLabel,
  openModelSettings,
  citationCheck,
} from "../../lib/model-client";
import { evidenceMessages, loadExamples } from "../../lib/model-tasks";
import {
  pool,
  contribution,
  restoreJudgments,
  scopeStamp,
  updateContext,
  appSource,
  appPassages,
  contrast,
  summary,
  checkRun,
} from "../../lib/evidence-steps";
import { choiceIndex } from "../../lib/first-steps";
import { FirstSteps } from "./first-steps";

const lex = {
  start: 10,
  sections: ["2.3", "3.1", "3.1", "3.2", "3.3"],
  words: [
    [
      "判断池",
      "围绕同一问题已经读过、评过的片段。",
      "前五以外的直接相关片段也能排在理想顺序的前面。没读过的片段保留未判，不能据此推算全库的相关总数。",
    ],
    [
      "折损",
      "让同样的相关性在后排贡献更少。",
      "直接相关计 2 级，增益为 3。排第一贡献 3，排第三只贡献 1.5。比较时保持问题、材料和判断不变。",
    ],
    [
      "字面片段",
      "表达式要求原文中出现的一段固定文字。",
      "宗[教敎] 要求出现“宗”。没有必需的字面片段时，引擎可能扩大扫描范围。本页只报告最终返回。",
    ],
    [
      "跨源隔离",
      "让浏览器能安全启用共享内存的页面条件。",
      "本课 Lucivy 使用多线程。隔离未生效时先刷新，仍然失败就检查本机服务的隔离响应头。",
    ],
    [
      "建图宽度",
      "建图时保留多少个备选近邻。",
      "efConstruction 影响建图成本和连接质量。先固定同一批向量，只改一个设置重建。M 约束高层连接数。",
    ],
    [
      "查询宽度",
      "搜索时保留的候选规模。",
      "efSearch 与最后取几条分开设定。宽度提高后，前五名可能不变。仅看返回结果推不出访问了多少节点。",
    ],
    [
      "上下文",
      "生成器在本轮能读到的指令、问题和材料。",
      "先选片段，再打开请求正文。删去下文后，模型可能只看到一条假设，看不到作者如何检验它。",
    ],
    [
      "缺引",
      "回答没有按要求标出材料编号。",
      "编号检查能发现没有编号或引用了输入以外的编号。编号齐全的回答也可能把假设当作结论，仍需逐句回查。",
    ],
    [
      "工作区",
      "应用为一次问答划定的资料范围和配置。",
      "浏览器追加的语料不会进入 AnythingLLM 的既有工作区。换材料时需在应用中另行导入和建库。",
    ],
    [
      "嵌入器",
      "按一定模型把文本转成向量的工具。",
      "本次回放中，一种模型给片段编码，另一种模型写回答。切换嵌入器时要检查库中向量能否继续与查询比较。",
    ],
  ],
};
const tabs = [
  ["判断", "前五", "算分", "存取"],
  ["查找", "命中", "索引"],
  ["近邻", "建图", "距离", "编码"],
  ["选段", "请求", "回答", "回放", "记录"],
  ["回答", "核句", "分工", "应用", "重跑"],
];
const val = (e: Event) => (e.target as HTMLInputElement).value;
const fmt = (x: number) => (x == null ? "—" : x.toFixed(3));
const lookup = (id: string) => state.docs.find((d) => d.id === id);
const initialQuestion = "哪些段落讨论了宗教的界说？";
const ragQuestion =
  "根据材料，章太炎怎样区分宗教与佛法？这些节录还不能证明什么？";
const fresh = () => Object.create(null);

export class EvidenceSteps extends FirstSteps {
  private n: number;
  private tab = 0;
  private cursor = 0;
  private query = "宗教";
  private question = initialQuestion;
  private hits: any[] = [];
  private grades = fresh();
  private reasons = fresh();
  private hint = "";
  private busy = false;
  private serial = 0;
  private aborter: AbortController;
  private done = false;
  private pattern = false;
  private counts: number[] = [];
  private duration = "";
  private exact: any[] = [];
  private encoded = "";
  private params = { m: 16, efConstruction: 100, efSearch: 50 };
  private selected: string[] = [];
  private messages: any[] = [];
  private logs: any[] = [];
  private reply: any;
  private examples: any[] = [];
  private example = 0;
  private bundle: Doc[] = [];
  private archived = "";
  private current: any;
  private live = false;
  private fileMode = 0;
  private miss = "";
  private angle = 60;
  private demo = false;
  constructor(
    host: HTMLElement,
    id: string,
    private tool: any,
  ) {
    super(host, id, lex);
    this.n = +id.slice(1) - 10;
    if (this.n === 3) this.query = ragQuestion;
    if (this.n === 4) {
      this.current = tool.result;
      this.query = tool.default_query || tool.result.query;
    }
    if (this.n === 0 || this.n === 3) this.retrieve();
    if (this.n >= 3) this.loadSaved();
    try {
      const settings = JSON.parse(sessionStorage.getItem(this.pref) || "{}");
      if (
        this.n === 2 &&
        [settings.m, settings.efConstruction, settings.efSearch].every(
          Number.isInteger,
        ) &&
        settings.m >= 4 &&
        settings.m <= 32 &&
        settings.m % 4 === 0 &&
        settings.efConstruction >= Math.max(20, settings.m) &&
        settings.efConstruction <= 200 &&
        settings.efConstruction % 10 === 0 &&
        settings.efSearch >= 20 &&
        settings.efSearch <= 200 &&
        settings.efSearch % 10 === 0
      )
        this.params = {
          m: settings.m,
          efConstruction: settings.efConstruction,
          efSearch: settings.efSearch,
        };
      if (
        Number.isInteger(settings.tab) &&
        tabs[this.n][settings.tab] &&
        [0, 2, 4].includes(this.n)
      )
        this.tab = settings.tab;
    } catch {}
  }
  private get pref() {
    return "week03:evidence:1:" + this.n;
  }
  private async loadSaved() {
    try {
      const data = await fetch("assets/data/corpus.json").then((r) => r.json());
      this.bundle = data.records;
      if (this.n === 3)
        this.examples = (await loadExamples()).examples.filter(
          (x) => x.demo_id === "D13",
        );
    } catch {
      this.hint = "随课记录未载全，请刷新。";
    }
    this.paint();
  }
  cancel() {
    this.serial++;
    this.aborter?.abort();
    this.busy = false;
  }
  changeModel() {
    if (this.n === 3 || this.n === 4) {
      this.cancel();
      this.discard();
      if (this.n === 4 && this.live) this.current = null;
      this.hint = "配置已变，重新核对本次请求。";
      this.paint();
    }
  }
  resetCorpus() {
    super.resetCorpus();
    this.counts = [];
    this.cancel();
    this.pos = {};
    this.cursor = 0;
    this.hint = "";
    if (this.n === 3 || this.n === 0) {
      this.retrieve();
    } else if (this.n !== 4) this.invalidate();
    if (this.n !== 4) {
      this.tab = 0;
      this.hint =
        this.n === 0
          ? "换库后已重算，请重新判断。"
          : "语料已变，请核对当前范围。";
    }
    this.paint();
  }
  private discard() {
    this.messages = [];
    this.reply = null;
    this.logs = [];
    this.fileMode = 0;
    this.archived = "";
  }
  private invalidate() {
    this.cancel();
    this.done = false;
    this.miss = "";
    this.duration = "";
    this.encoded = "";
    this.hits = [];
    this.exact = [];
    this.cursor = 0;
    this.pos = {};
    this.hint = "";
    this.grades = fresh();
    this.reasons = fresh();
    this.selected = [];
    this.discard();
  }
  private retrieve() {
    this.invalidate();
    if (!this.query.trim() || !this.question.trim()) {
      this.hint = "请填写问题和检索词。";
      return;
    }
    this.hits = bm25(state.docs, this.query);
    this.done = true;
    this.selected = this.hits.slice(0, 3).map((x) => x.id);
    if (this.n === 3) this.logSearch();
  }
  private logSearch() {
    this.logs = [
      {
        event: "retrieved",
        query: this.query,
        ids: this.hits.map((x) => x.id),
      },
      { event: "context_selected", ids: [...this.selected] },
    ];
  }
  private move(tab: number) {
    this.tab = tab;
    if (this.n === 0 || (this.n === 3 && tab === 3)) this.hint = "";
    try {
      sessionStorage.setItem(
        this.pref,
        JSON.stringify({ tab, ...this.params }),
      );
    } catch {}
    this.paint();
  }
  private jump(i: number) {
    this.cursor = i;
    this.pos = {};
    this.paint();
  }
  private menu(
    name: string,
    labels: string[],
    index: number,
    fn: (i: number) => void,
  ) {
    return (
      <select
        aria-label={name}
        ref={(el) => {
          if (el) el.selectedIndex = index;
        }}
        onChange={(e) => {
          fn(+val(e));
          this.paint();
        }}
      >
        {labels.map((l, i) => (
          <option value={String(i)}>{l}</option>
        ))}
      </select>
    );
  }
  private choose(rows: any[], source = true) {
    if (!rows.length) return null;
    const doc = lookup(rows[this.cursor]?.id);
    return (
      <div class="fs-line ev-choice">
        {this.menu(
          "选择片段",
          rows.map(
            (r, i) =>
              i +
              1 +
              " · " +
              r.id +
              (r.grade === undefined ? "" : " · " + r.grade + " 级"),
          ),
          this.cursor,
          (i) => this.jump(i),
        )}
        {source && doc && this.source(doc)}
      </div>
    );
  }
  private field(label: string) {
    if (this.n === 3 || this.n === 4)
      return (
        <textarea
          aria-label={label}
          value={this.query}
          rows={this.n === 4 ? 3 : 2}
          maxLength={160}
          disabled={this.busy}
          onInput={(e) => {
            this.query = val(e);
            if (this.n === 3) this.invalidate();
            else {
              this.current = null;
              this.hint = "";
            }
            this.paint();
          }}
        />
      );
    return (
      <input
        aria-label={label}
        value={this.query}
        maxLength={160}
        disabled={this.busy}
        onInput={(e) => {
          this.query = val(e);
          this.invalidate();
          this.paint();
        }}
      />
    );
  }
  private async run(work: (valid: () => boolean) => Promise<void>) {
    if (this.busy) return;
    const token = ++this.serial,
      valid = () => token === this.serial;
    this.aborter = new AbortController();
    this.hint = "";
    this.busy = true;
    this.paint();
    try {
      await work(valid);
    } catch (e) {
      if (valid())
        this.hint =
          this.n === 1 &&
          this.pattern &&
          this.query === "[" &&
          crossOriginIsolated
            ? "正则未执行成功。左方括号没有配对，请改用宗[教敎]。"
            : summary(e instanceof Error ? e.message : String(e), 72);
    } finally {
      if (valid()) {
        this.busy = false;
        this.paint();
      }
    }
  }
  private file(
    label: string,
    fn: (d: any, valid: () => boolean) => Promise<void>,
  ) {
    return (
      <label>
        {label}{" "}
        <input
          type="file"
          aria-label={label}
          accept=".json"
          disabled={this.busy}
          onChange={(e) => {
            const el = e.target as HTMLInputElement,
              f = el.files?.[0];
            el.value = "";
            if (f)
              this.run(async (valid) => {
                if (f.size > 16 * 1024 * 1024) throw Error("文件超过 16 MB。");
                const data = JSON.parse(await f.text());
                if (valid()) await fn(data, valid);
              });
          }}
        />
      </label>
    );
  }
  private badge(text: string, value: string) {
    return (
      <div>
        <small>{text}</small>
        <strong>{value}</strong>
      </div>
    );
  }
  private grade() {
    const { rows, ideal, found, total, judged, recall } = pool(
      state.docs,
      this.hits,
      this.grades,
    );
    const r = rows[this.cursor],
      m = metrics(
        this.hits.map((x) => x.id),
        this.grades,
        5,
      );
    const results = (
      <div class="ev-stats">
        {this.badge("相关 / 前五", found + " / 5")}
        {this.badge("P@5", m.precision.toFixed(2))}
        {this.badge("nDCG@5", fmt(m.ndcg))}
        {this.badge("召回@5", fmt(recall))}
      </div>
    );
    if (this.tab === 3)
      return (
        <div>
          <h2>问题、材料和判断能一起带走吗？</h2>
          <p>
            已判 {judged} / {rows.length}{" "}
            条。导出含问题、编号、等级与理由。只在本机保存。
          </p>
          <div class="fs-line">
            <button
              disabled={!this.done || this.busy}
              onClick={() =>
                this.run(async (valid) => {
                  const stamp = await scopeStamp(state.docs);
                  if (valid()) {
                    saveFile("qrels-development.json", {
                      format: "week03/qrels/1",
                      stamp,
                      query: this.query,
                      question: this.question,
                      scope: state.docs.map((d) => d.id),
                      qrels: this.grades,
                      reasons: this.reasons,
                      status: "开发判断，非冻结测试集",
                    });
                    this.hint = "已发起下载。";
                  }
                })
              }
            >
              导出判断
            </button>
          </div>
          {this.file("读回判断", async (data, valid) => {
            const stamp = await scopeStamp(state.docs);
            if (!valid()) return;
            const x = restoreJudgments(data, stamp, state.docs);
            this.query = x.query;
            this.question = x.question;
            this.retrieve();
            this.grades = x.qrels;
            this.reasons = x.reasons;
            this.hint = "已按同一批材料恢复。";
            this.paint();
          })}
          <p class="fs-note">
            读回会替换本轮判断。数据范围、顺序或正文有变时保留本轮。刷新前请导出。
          </p>
          {results}
        </div>
      );
    if (this.tab === 0)
      return (
        <div>
          <div class="fs-line ev-input">
            <label>问题</label>
            <input
              aria-label="评价问题"
              value={this.question}
              maxLength={160}
              onInput={(e) => {
                this.question = val(e);
                this.invalidate();
                this.paint();
              }}
            />
          </div>
          <div class="fs-line ev-input">
            <label>检索词</label>
            {this.field("检索词")}{" "}
            {this.button("取回", () => {
              if (!this.done) this.retrieve();
              this.paint();
            })}
          </div>
          {this.done ? (
            <>
              <div class="fs-between">
                <small>
                  BM25 · 取回 {this.hits.length} / {rows.length} 条 ·{" "}
                  {r.rank ? "第 " + r.rank + " 名" : "未取回"}
                </small>
                {this.choose(rows)}
              </div>
              <section>
                {this.read(lookup(r.id).text, "quote", 42)}
                <div class="fs-line ev-grades">
                  {["未判", "0 无关", "1 部分", "2 直接"].map((label, i) =>
                    this.button(
                      label,
                      () => {
                        if (i === 0) delete this.grades[r.id];
                        else this.grades[r.id] = i - 1;
                        this.hint = "";
                        this.paint();
                      },
                      r.grade === (i === 0 ? undefined : i - 1),
                    ),
                  )}
                </div>
                <div class="fs-line ev-input">
                  <label>理由</label>
                  <input
                    key={"reason-" + r.id}
                    aria-label="判断理由"
                    value={this.reasons[r.id] || ""}
                    maxLength={180}
                    onInput={(e) => {
                      this.reasons[r.id] = val(e);
                      this.paint();
                    }}
                  />
                </div>
              </section>
              {results}
              <p class="fs-note">
                已判 {judged} / {rows.length} · 前五未判 {m.unjudged}{" "}
                条，暂计零。横线表示分母未知或为零。
              </p>
            </>
          ) : (
            <p>改动问题或检索词会清空判断。请重新取回。</p>
          )}
        </div>
      );
    if (!this.done) return <p>回到“判断”，填写问题后取回。</p>;
    if (this.tab === 1)
      return (
        <div>
          <h2>前五以外的高分片段，会改变哪一列？</h2>
          <div class="ev-table">
            <small>名次</small>
            <small>实际 · 等级</small>
            <small>理想 · 等级</small>
            {[0, 1, 2, 3, 4].map((i) => (
              <>
                <b>{i + 1}</b>
                {[this.hits[i], ideal[i]].map((x) =>
                  x ? (
                    this.button(
                      summary(x.id, 15) + " · " + (this.grades[x.id] ?? "？"),
                      () => {
                        this.jump(rows.findIndex((y) => y.id === x.id));
                        this.move(0);
                      },
                    )
                  ) : (
                    <span>—</span>
                  ),
                )}
              </>
            ))}
          </div>
          {results}
          <p class="fs-note">
            理想列从全库已判片段取前五。点编号改判。未判记“？”，不足五条仍除以
            5。
          </p>
        </div>
      );
    return (
      <div>
        <h2>同是 2 级，排在第三名能得多少？</h2>
        <div class="ev-table ev-gain">
          <small>名次</small>
          <small>增益 ÷ log₂(名次 + 1)</small>
          <small>贡献</small>
          {this.hits.slice(0, 5).map((x, i) => {
            const g = this.grades[x.id],
              v = contribution(i + 1, g);
            return (
              <>
                <b>{i + 1}</b>
                <div class="ev-bar" style={{ "--w": (v / 3) * 100 + "%" }}>
                  {g === undefined ? "未判" : g + " 级"} · {2 ** (g ?? 0) - 1} ÷{" "}
                  {fmt(Math.log2(i + 2))}
                </div>
                <b>{fmt(v)}</b>
              </>
            );
          })}
        </div>
        <strong>
          nDCG@5 = {fmt(m.dcg)} ÷ {fmt(Number(m.ideal))}{" "}
          {m.ideal ? "= " + fmt(m.ndcg) : "（理想增益为零）"}
        </strong>
        <p class="fs-note">
          增益为 2 的等级次方减 1。等级 1 和 2 都算相关。已判相关 {total} 条，
          {judged < rows.length
            ? "全库尚未判完，召回率待定。"
            : total
              ? "前五找回 " + found + " 条。"
              : "召回率无定义。"}
        </p>
      </div>
    );
  }
  private searchText(regex: boolean) {
    this.invalidate();
    this.pattern = regex;
    this.run(async (valid) => {
      if (!this.query.trim()) throw Error("请输入检索词或表达式。");
      let info = "";
      const rows = await fulltext(this.query, regex, (build, search) => {
        info =
          (build === null ? "复用索引" : "建库 " + build.toFixed(1) + " ms") +
          " · 查询 " +
          search.toFixed(1) +
          " ms";
      });
      if (valid()) {
        if (!regex && this.query === "宗教") this.counts[0] = rows.length;
        if (regex && this.query === "宗[教敎]") this.counts[1] = rows.length;
        this.duration = info;
        this.hits = rows;
        this.done = true;
      }
    });
  }
  private textIndex() {
    const r = this.hits[this.cursor],
      doc = r && lookup(r.id);
    const status = (
      <small>
        Lucivy 4.3.0 · WASM · {state.docs.length} 条 ·{" "}
        {crossOriginIsolated ? "已隔离" : "未隔离"}
      </small>
    );
    const summaryLine = this.done ? (
      <p class="fs-note">
        {this.pattern ? "Rust 正则" : "全文"} · 返回 {this.hits.length} 条（上限
        20） · {this.duration}
      </p>
    ) : null;
    if (this.tab === 2)
      return (
        <div>
          <h2>换一批正文，原来的索引还能用吗？</h2>
          {status}
          <div class="ev-chain">
            <b>追加正文</b>
            <i>→</i>
            <b>重建索引</b>
            <i>→</i>
            <b>逐条回查</b>
          </div>
          {summaryLine}
          <p>
            用顶部“语料库管理”追加 JSON 或
            JSONL，再查同一个词。初次计时包括加载和建库，重复查询可复用。
          </p>
          <p class="fs-note">
            先用固定字面片段缩小范围，再核模式。无固定片段时可能要扩大扫描。这里没有记录引擎内部扫描路径。
          </p>
          <div class="fs-line">
            <a
              href="assets/guides/corpus-import.md"
              target="_blank"
              rel="noreferrer"
            >
              导入说明 ↗
            </a>
            <a href="#D06">D06 正则图解</a>
          </div>
        </div>
      );
    if (this.tab === 1)
      return (
        <div>
          <h2>匹配到的词在原段中是什么意思？</h2>
          {summaryLine}
          {doc ? (
            <>
              <div class="fs-between">
                {this.choose(this.hits)}
                <strong>得分 {fmt(r.score)}</strong>
              </div>
              <section>
                <small>{summary(doc.title, 30)} · 工作转录</small>
                {this.read(doc.text, "hit", 62)}
              </section>
            </>
          ) : (
            <p>
              {this.done ? "未返回片段。" : "尚无查询结果。"}
              回到“查找”，换一个词或检查隔离状态。
            </p>
          )}
        </div>
      );
    return (
      <div>
        <h2>把“教”放宽到“教”和“敎”，能多找到什么？</h2>
        {status}
        <div class="fs-line ev-input">
          {this.field("全文或正则")}
          <button disabled={this.busy} onClick={() => this.searchText(false)}>
            全文命中
          </button>
          <button disabled={this.busy} onClick={() => this.searchText(true)}>
            Rust 正则
          </button>
        </div>
        <div class="fs-line">
          {["宗教", "宗[教敎]", "["].map((s, i) =>
            this.button(
              i === 2
                ? "试错式 ["
                : s +
                    (this.counts[i] == null
                      ? ""
                      : " · " + this.counts[i] + " 条"),
              () => {
                this.query = s;
                this.searchText(i !== 0);
              },
              this.query === s && this.done && this.pattern === (i !== 0),
            ),
          )}
        </div>
        {summaryLine}
        {doc ? (
          <section>
            <div class="fs-between">
              {this.choose(this.hits)}
              {this.button("读命中", () => this.move(1))}
            </div>
            {this.read(doc.text, "found", 42)}
          </section>
        ) : (
          <p class="fs-note">
            {this.done
              ? "零条返回。请换词或核对字形。"
              : "点范例直接运行。隔离未就绪先刷新，正则报错换回“宗教”。"}
          </p>
        )}
      </div>
    );
  }
  private async near() {
    this.invalidate();
    await this.run(async (valid) => {
      const q = state.queries.find((x) => x.text === this.query);
      if (!this.query.trim()) throw Error("查询不能为空。");
      const v = q ? q.vector : await embed(this.query);
      if (!valid()) return;
      this.encoded = q ? "预存查询" : "本次编码";
      this.exact = rankVectors(state.docs, v);
      const t = performance.now(),
        rows = await vectorSearch(v, this.params);
      if (valid()) {
        this.hits = rows;
        this.done = true;
        this.duration = (performance.now() - t).toFixed(1) + " ms";
      }
    });
  }
  private graph() {
    const { m, efConstruction, efSearch } = this.params;
    const a = state.manifest.embedding;
    const fixed = state.queries.findIndex((x) => x.text === this.query);
    const stat = (
      <small>
        EdgeVec 0.9.0 · WASM ·{" "}
        {state.docs.filter((x) => x.vector?.length).length} /{" "}
        {state.docs.length} 条有向量
      </small>
    );
    const button = (
      <button disabled={this.busy} onClick={() => this.near()}>
        运行近邻
      </button>
    );
    const pair = contrast(this.exact, this.hits);
    const sliders = [
      ["m", "高层连接 M", 4, 32, 4],
      [
        "efConstruction",
        "建图宽度",
        Math.max(20, Math.ceil(m / 10) * 10),
        200,
        10,
      ],
      ["efSearch", "查询宽度", 20, 200, 10],
    ] as const;
    if (this.tab === 1)
      return (
        <div>
          <h2>多看一些候选，前五名会改变吗？</h2>
          {stat}
          {sliders.map(([k, title, min, max, step]) => (
            <label class="ev-range">
              <span>{title}</span>
              <input
                aria-label={title}
                type="range"
                value={this.params[k]}
                min={String(min)}
                max={String(max)}
                step={String(step)}
                onInput={(e) => {
                  this.invalidate();
                  this.params[k] = +val(e);
                  this.params.efConstruction = Math.max(
                    this.params.efConstruction,
                    Math.ceil(this.params.m / 10) * 10,
                  );
                  this.move(1);
                }}
              />
              <b>{this.params[k]}</b>
            </label>
          ))}
          <div class="fs-line">
            {button}
            {this.done ? (
              this.button("看对照", () => this.move(0))
            ) : (
              <span>变更后重新运行</span>
            )}
            {this.done && (
              <strong>
                前 {pair.k} 名共有 {pair.common} 条 · {this.duration}
              </strong>
            )}
          </div>
          <p class="fs-note">
            底层连接上限取 {2 * m}
            。首次或参数变化时计入建图。查询宽度与实际访问点数有别。
          </p>
        </div>
      );
    if (this.tab === 3)
      return (
        <div>
          <h2>哪些片段能和查询一起比较？</h2>
          {stat}
          <p>
            从“语料库管理”追加同模型的向量包。只追加正文的片段能查全文，暂不参与近邻排序。
          </p>
          <section>
            <small>
              预存文档 · {a.dimensions} 维 · {a.pooling} / {a.dtype} · 单位向量
            </small>
            <strong>{a.model}</strong>
            <p class="fs-note">修订 {a.revision}</p>
          </section>
          <p class="fs-note">
            已存查询直接比较。自填新词在浏览器编码，优先用本机资源，缺少时可能从
            Hugging Face 下载约 118 MB。取消只舍弃结果。
          </p>
        </div>
      );
    if (this.tab === 2) {
      const r = this.hits[this.cursor],
        x = this.exact.find((y) => y.id === r?.id);
      const c = this.demo ? Math.cos((this.angle * Math.PI) / 180) : x?.score;
      return (
        <div>
          <h2>距离越小，为什么余弦反而越大？</h2>
          <div class="fs-line">
            {this.button(
              "原向量",
              () => {
                this.demo = false;
                this.paint();
              },
              !this.demo,
            )}
            {this.button(
              "角度沙盘",
              () => {
                this.demo = true;
                this.paint();
              },
              this.demo,
            )}
          </div>
          {c == null ? (
            <p>先到“近邻”运行，点编号选择片段。</p>
          ) : (
            <>
              {this.demo ? (
                <label class="ev-range">
                  夹角
                  <input
                    type="range"
                    min="0"
                    max="180"
                    value={this.angle}
                    onInput={(e) => {
                      this.angle = +val(e);
                      this.paint();
                    }}
                  />
                  <b>{this.angle}°</b>
                </label>
              ) : (
                this.choose(this.hits)
              )}
              <div class="ev-geo">
                <svg
                  viewBox="0 0 230 124"
                  role="img"
                  aria-label="两个单位方向与端点距离"
                >
                  <path
                    d="M15 110 A100 100 0 0 1 215 110"
                    stroke="#a6bcb3"
                    fill="none"
                    stroke-dasharray="4 4"
                  />
                  <path d="M115 110H215" stroke="#9a461b" stroke-width="4" />
                  <path
                    d={
                      "M115 110L" +
                      (115 + 100 * c) +
                      " " +
                      (110 - 100 * Math.sqrt(Math.max(0, 1 - c * c)))
                    }
                    stroke="#08615d"
                    stroke-width="4"
                  />
                  <path
                    d={
                      "M215 110L" +
                      (115 + 100 * c) +
                      " " +
                      (110 - 100 * Math.sqrt(Math.max(0, 1 - c * c)))
                    }
                    stroke="#172d32"
                    stroke-width="2"
                    stroke-dasharray="3 2"
                  />
                </svg>
                <div>
                  <small>余弦 {fmt(c)}</small>
                  <p>L₂² ≈ 2 − 2 × {fmt(c)}</p>
                  <strong>
                    {this.demo ? "构造" : "实测"}{" "}
                    {fmt(this.demo ? 2 - 2 * c : r.score)}
                  </strong>
                </div>
              </div>
              <p class="fs-note">
                {this.demo ? "教学构造" : "按实际余弦画出夹角"}
                。两条实线等长，虚线弦长的平方是单位向量的平方距离。图中没有显示建图路径。
              </p>
            </>
          )}
        </div>
      );
    }
    return (
      <div>
        <h2>近邻搜索找全了精确排序的前五名吗？</h2>
        {stat}
        <div class="fs-line ev-input">
          {this.menu(
            "已存查询",
            ["自填", ...state.queries.map((x) => x.text)],
            fixed + 1,
            (i) => {
              this.invalidate();
              this.query = i ? state.queries[i - 1].text : "";
            },
          )}
          {this.field("向量查询")}
          {button}
        </div>
        {this.done ? (
          <>
            <small>
              {this.encoded} · 前 {pair.k} 名共有 {pair.common} 条 ·{" "}
              {this.duration}
            </small>
            <div class="ev-table">
              <small>名次</small>
              <small>精确余弦 ↑</small>
              <small>近邻 L₂² ↓</small>
              {this.exact.slice(0, 5).map((x, i) => (
                <>
                  <b>{i + 1}</b>
                  {[x, this.hits[i]].map((r, j) =>
                    r ? (
                      <button
                        aria-label={
                          (j ? "近邻" : "精确") + (i + 1) + " " + r.id
                        }
                        onClick={() => {
                          const k = this.hits.findIndex((t) => t.id === r.id);
                          if (k !== -1) {
                            this.jump(k);
                            this.demo = false;
                            this.move(2);
                          } else this.showMiss(r.id);
                        }}
                      >
                        {summary(r.id, 15)} <b>{fmt(r.score)}</b>
                      </button>
                    ) : (
                      <span>未返回</span>
                    ),
                  )}
                </>
              ))}
            </div>
            <p class="fs-note">
              {this.miss && this.source(lookup(this.miss), "查漏项")}
              点编号对照距离。M {m} · 建图 {efConstruction} · 查询 {efSearch} ·
              耗时含必要的建图。
            </p>
          </>
        ) : (
          <p class="fs-note">
            先用“宗教”运行。新词可能从 Hugging Face 下载约 118 MB
            编码器，详见“编码”。改参数后需重跑。
          </p>
        )}
      </div>
    );
  }
  private showMiss(id: string) {
    this.hint = summary(id) + " 未进近邻返回。";
    this.miss = id;
    this.paint();
  }

  private send() {
    if (!this.messages.length || !this.selected.length) return;
    this.reply = null;
    this.archived = "";
    this.pos = {};
    const config = getModelConfig();
    this.logs.push({
      event: "request",
      model: modelLabel(),
      at: new Date().toISOString(),
      ids: this.selected.slice(),
    });
    this.run(async (valid) => {
      try {
        const r = await generate(this.messages, {
          signal: this.aborter.signal,
          config,
        });
        if (!valid()) return;
        if (typeof r.text !== "string" || !r.text.trim())
          throw Error("未返回回答正文。");
        this.reply = {
          text: r.text,
          model: r.model,
          provider: r.provider,
          seconds: r.seconds,
          created_at: r.created_at,
          usage: r.usage,
          finish_reason: r.finish_reason,
          check: citationCheck(r.text, this.selected),
        };
        this.logs.push({ event: "generated", ...this.reply });
        this.move(2);
      } catch (e) {
        if (valid())
          this.logs.push({ event: "failed", at: new Date().toISOString() });
        throw e;
      }
    });
  }
  private runData() {
    return {
      format: "week03/run/1",
      query: this.query,
      candidates: this.hits.map((x) => x.id),
      contextIds: this.selected,
      messages: this.messages,
      logs: this.logs,
      answer: this.reply?.text || "",
      model: this.reply?.model || null,
    };
  }
  private answerPanel(text: string, ids: string[], docs: Doc[], key: string) {
    const check = citationCheck(text, ids);
    const all = [...ids, ...check.unknown_ids];
    const i = Math.min(this.pos[key + "ref"] || 0, all.length - 1),
      id = all[i];
    const d = docs.find((x) => x.id === id);
    const badge = check.missing_ids
      ? "缺引 · 回答未标编号"
      : check.unknown_ids.length
        ? "输入外编号 " + check.unknown_ids.length + " 个"
        : "编号均在输入内";
    return (
      <>
        <small>{badge} · 支持与否仍须核读</small>
        <section>{this.read(text, key, 58)}</section>
        {all.length > 0 && (
          <div class="fs-line ev-choice">
            {this.menu(
              "核对编号",
              all.map(
                (k) =>
                  k +
                  (ids.includes(k)
                    ? check.cited_ids.includes(k)
                      ? " · 输入且引用"
                      : " · 输入未引"
                    : " · 输入外"),
              ),
              i,
              (j) => {
                this.pos[key + "ref"] = j;
              },
            )}
            {d && ids.includes(id) ? (
              this.source(d)
            ) : (
              <strong>无输入原段</strong>
            )}
          </div>
        )}
      </>
    );
  }
  private rag() {
    const k = this.tab;
    if (k === 0)
      return (
        <div>
          <h2>取回的片段，哪些准备交给模型？</h2>
          <div class="fs-line ev-input">
            {this.field("检索问题")}
            {this.button("检索", () => {
              this.retrieve();
              this.paint();
            })}
          </div>
          {this.done ? (
            <>
              <div class="ev-chain">
                <b>BM25　{this.hits.length}</b>
                <i>→</i>
                <b>选入　{this.selected.length}</b>
                <i>→</i>
                <b>
                  {this.reply
                    ? "已回答"
                    : this.messages.length
                      ? "已组装"
                      : "待组装"}
                </b>
              </div>
              {this.hits.length ? (
                this.pickEvidence()
              ) : (
                <p>没有命中。请改用材料里的词。</p>
              )}
              <div class="fs-line">
                <button
                  disabled={!this.selected.length || this.busy}
                  onClick={() => {
                    this.messages = evidenceMessages(
                      this.query,
                      this.selected.map(lookup),
                    );
                    this.logs.push({
                      event: "assembled",
                      ids: this.selected.slice(),
                    });
                    this.pos.payload0 = 0;
                    this.pos.payload1 = 0;
                    this.hint = "";
                    this.move(1);
                  }}
                >
                  确认并组装
                </button>
                {this.button("重置本轮", () => {
                  this.query = ragQuestion;
                  this.retrieve();
                  this.paint();
                })}
              </div>
              <p class="fs-note">
                {!this.selected.length
                  ? "至少选一条才能组装。"
                  : "初选前三，按检索名次送入，不另重排。更改选段会清除旧请求和回答。"}
              </p>
            </>
          ) : (
            <p>点“检索”开始。选段与请求只在本页内存中保留。</p>
          )}
        </div>
      );
    if (k === 1)
      return (
        <div>
          <h2>哪几段原文会随问题一同发出？</h2>
          {!this.messages.length ? (
            <p>先在“选段”确认并组装。</p>
          ) : (
            <>
              <div class="fs-line">
                {this.button(
                  "指令",
                  () => {
                    this.fileMode = 0;
                    this.paint();
                  },
                  !this.fileMode,
                )}
                {this.button(
                  "问题与正文",
                  () => {
                    this.fileMode = 1;
                    this.paint();
                  },
                  this.fileMode === 1,
                )}
                <small>
                  共 {this.selected.length} 条 ·{" "}
                  {this.reply ? "已有响应" : "请求预览"}
                </small>
              </div>
              <section>
                {this.read(
                  this.messages[this.fileMode].content,
                  "payload" + this.fileMode,
                  64,
                )}
              </section>
              <div class="fs-line">
                <button disabled={this.busy} onClick={() => this.send()}>
                  {getModelConfig().mode === "api"
                    ? "发往 API"
                    : "调用本机模型"}
                </button>
                {this.button("设置", openModelSettings)}
                <small>{modelLabel()}</small>
              </div>
              <p class="fs-note">
                发送所选原文和问题。先核使用权限。没有模型时可另看“回放”。
              </p>
            </>
          )}
        </div>
      );
    if (k === 2)
      return (
        <div>
          <h2>回答标出的编号在输入里吗？</h2>
          {this.reply ? (
            <>
              <small>本次响应 · {this.reply.model || modelLabel()}</small>
              {this.answerPanel(
                this.reply.text,
                this.selected,
                state.docs,
                "response",
              )}
            </>
          ) : (
            <p>本轮还没有回答。可回到“请求”运行，或切到“回放”检查旧例。</p>
          )}
        </div>
      );
    if (k === 3) {
      const ex = this.examples[this.example];
      if (!ex) return <p>等待随课示例载入。</p>;
      return (
        <div>
          <div class="fs-between">
            <strong>回放 · 与本轮选段分开</strong>
            {this.menu(
              "保存模型",
              this.examples.map((x) => x.response.model),
              this.example,
              (i) => {
                this.example = i;
                this.pos = {};
              },
            )}
          </div>
          <p class="fs-note">
            {ex.question} · {ex.response.created_at.slice(0, 10)}
          </p>
          {this.answerPanel(
            ex.response.text,
            ex.context_ids,
            this.bundle,
            "saved",
          )}
          {this.menu(
            "回放细读",
            ["核查提示", "原请求", "模型与参数"],
            this.pos.info || 0,
            (i) => {
              this.pos.info = i;
              this.pos.note = 0;
            },
          )}
          <div class="ev-raw">
            {this.read(
              [
                ex.review_note,
                JSON.stringify(ex.request),
                JSON.stringify({ ...ex.response, text: undefined }),
              ][this.pos.info || 0],
              "note",
              44,
            )}
          </div>
        </div>
      );
    }
    return (
      <div>
        <h2>从检索到回答，哪一步留下了记录？</h2>
        <div class="fs-line">
          {this.button(
            "本轮",
            () => {
              this.archived = "";
              this.paint();
            },
            !this.archived,
          )}
          <button
            disabled={this.busy || !this.done}
            onClick={() => saveFile("retrieval-run.json", this.runData())}
          >
            导出本轮
          </button>
          <small>
            {this.archived
              ? "读回文件 · 只读"
              : "本轮 · " +
                this.logs.filter((x) => x.event === "request").length +
                " 次请求"}
          </small>
        </div>
        <section class="ev-raw">
          {this.read(
            this.archived || JSON.stringify(this.runData()),
            this.archived ? "archive" : "run",
            100,
          )}
        </section>
        {this.file("读回记录", async (d) => {
          this.archived = checkRun(d);
          this.pos.archive = 0;
        })}
        <p class="fs-note">
          导出含问题、选入原文和运行记录，仅在本机保管。读回供查阅，不替换本轮。
        </p>
      </div>
    );
  }
  private pickEvidence() {
    const r = this.hits[this.cursor],
      on = this.selected.includes(r.id);
    return (
      <section>
        <div class="fs-between">
          {this.choose(this.hits)}
          {this.button(
            on ? "移出" : "选入",
            () => {
              this.cancel();
              this.selected = updateContext(this.hits, this.selected, r.id);
              this.discard();
              this.logSearch();
              this.hint = "";
              this.pos = {};
              this.paint();
            },
            on,
          )}
        </div>
        {this.read(lookup(r.id).text, "choice", 40)}
      </section>
    );
  }
  private rerun() {
    this.current = null;
    this.live = true;
    this.jump(0);
    this.run(async (valid) => {
      if (!this.query.trim()) throw Error("请先输入问题。");
      try {
        const res = await fetch(
          bridgeEndpoint(
            getModelConfig().bridge,
            "/api/tool/" + this.tool.slug,
          ),
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ query: this.query }),
            signal: AbortSignal.any([
              this.aborter.signal,
              AbortSignal.timeout(180000),
            ]),
            credentials: "omit",
            redirect: "error",
          },
        );
        if (!res.ok) throw Error();
        const d = await res.json();
        if (
          d.error ||
          typeof d.answer !== "string" ||
          !d.answer.trim() ||
          !Array.isArray(d.sources)
        )
          throw Error();
        if (valid()) {
          this.current = d;
          this.move(0);
        }
      } catch {
        throw Error("重跑未完成，请检查本机服务，或主动查看保存示例。");
      }
    });
  }
  private replay() {
    this.cancel();
    this.current = this.tool.result;
    this.live = false;
    this.hint = "";
    this.jump(0);
    this.move(0);
  }
  private appText(text: string, key: "reply" | "appQuote") {
    const parts = appPassages(text, key === "reply" ? 60 : 50);
    const part = parts[choiceIndex(this.pos[key], parts.length)];
    return (
      <div class="fs-reading">
        <p class="fs-text">
          {part.replace(/\r/g, "␍").replace(/\n/g, "↵") || "无正文"}
        </p>
        {this.pager(key, parts.length)}
      </div>
    );
  }
  private application() {
    const x = this.current,
      t = this.tool;
    const heading = (
      <small>
        {this.live ? "本次应用返回" : "保存回放 · 原库 27 条"} · AnythingLLM{" "}
        {x?.version || ""} · {x?.run_at?.slice(0, 10) || "时间待查"}
      </small>
    );
    if (this.tab === 4)
      return (
        <div>
          <h2>这次提问查的是哪一个库？</h2>
          <p>
            使用本机应用当前配置。浏览器现有 {state.docs.length}{" "}
            条，追加内容不会自动写入应用库。
          </p>
          <div class="fs-line ev-input">
            {this.field("应用问题")}
            <button disabled={this.busy} onClick={() => this.rerun()}>
              本机重跑
            </button>
          </div>
          <div class="fs-line">
            {this.button("查看保存示例", () => this.replay())}
            {this.button("桥接设置", openModelSettings)}
          </div>
          <p class="fs-note">
            只提交所填问题，先核应用配置和资料权限。若重跑失败，旧回放须主动重开。
          </p>
        </div>
      );
    if (this.tab === 3)
      return (
        <div>
          <div class="fs-between">
            <strong>原存应用画面 · 另开可放大</strong>
            <a
              href={"assets/guides/" + t.slug + ".md"}
              target="_blank"
              rel="noreferrer"
            >
              操作指南 ↗
            </a>
            <a href={t.url} target="_blank" rel="noreferrer">
              代码库 ↗
            </a>
          </div>
          <a
            class="ev-shot"
            href={t.screenshot}
            target="_blank"
            rel="noreferrer"
          >
            <img src={t.screenshot} alt="AnythingLLM 原有工作区画面" />
          </a>
          <p class="fs-note">
            截图中的 &lt;tool_call&gt;
            出自模型重录，不能当作史料。课后另导一组资料，问同一个问题，比较依据。
          </p>
        </div>
      );
    if (this.tab === 2) {
      const j = this.pos.role || 0;
      return (
        <div>
          <h2>找“神道与宗教”的段落，谁来写回答？</h2>
          <div class="ev-chain">
            {["全文检索", "向量近邻", "知识库问答"].map((s, i) =>
              this.button(
                s,
                () => {
                  this.pos.role = i;
                  this.paint();
                },
                j === i,
              ),
            )}
          </div>
          <section>
            <small>
              {["Lucivy · D11", "EdgeVec · D12", "AnythingLLM · D14"][j]}
            </small>
            <strong>
              {
                [
                  "按字词或模式找候选，比较“宗教”和“宗敎”。",
                  "由嵌入器先编码，再找和问题接近的片段。",
                  "工作区先找材料，再把选出的文字和问题交给生成模型。",
                ][j]
              }
            </strong>
          </section>
          <p class="fs-note">
            回放用 {t.result.embedding_model} 编码，{t.result.model}{" "}
            作答。这里比较职责，三者没有接成同一套系统。
          </p>
        </div>
      );
    }
    if (!x)
      return (
        <div>
          <p>没有可供核对的本次回答。</p>
          <div>{this.button("查看保存示例", () => this.replay())}</div>
        </div>
      );
    const rows = x.sources.map(appSource),
      r = rows[this.cursor],
      d = !this.live && r && this.bundle.find((y) => y.id === r.id);
    if (this.tab === 0)
      return (
        <div>
          {heading}
          <h2>
            {this.live
              ? "应用怎样回答这个问题？"
              : "四条来源，够不够写出两点区别？"}
          </h2>
          <div class="ev-raw">
            {this.read(x.query || this.query, "asked", 54)}
          </div>
          <section>
            <small>模型回答 · {rows.length} 条随附来源</small>
            {this.appText(x.answer, "reply")}
          </section>
          <div class="fs-line">
            {this.button("逐条核对", () => this.move(1))}
            {this.button(
              "查看记录",
              () => {
                this.pos.more = this.pos.more ? 0 : 1;
                this.paint();
              },
              !!this.pos.more,
            )}
          </div>
          {this.pos.more ? (
            <div class="ev-raw">
              {this.read(JSON.stringify(x), "rawApp", 50)}
            </div>
          ) : (
            <p class="fs-note">
              来源列表只说明应用返回了哪些片段。回答究竟用了哪几句，还要对读。
            </p>
          )}
        </div>
      );
    return (
      <div>
        {heading}
        {r ? (
          <>
            <div class="fs-line ev-choice">
              {this.menu(
                "应用来源",
                rows.map((z, i) => i + 1 + " · " + (z.id || "编号待核")),
                this.cursor,
                (i) => {
                  this.cursor = i;
                  this.pos.appQuote = 0;
                },
              )}
              {d && this.source(d, "随课原文")}
            </div>
            <div class="fs-pair ev-reading">
              <section>
                <small>模型回答</small>
                {this.appText(x.answer, "reply")}
              </section>
              <section>
                <small>
                  应用所附片段 · {this.cursor + 1} / {rows.length}
                </small>
                {this.appText(r.body, "appQuote")}
              </section>
            </div>
            <p class="fs-note">
              {this.live
                ? "据实际返回的片段核对，不以浏览器同号正文替代。"
                : "说神社崇拜带有宗教性质，能否据此说作者划定了两者的界限？"}
            </p>
          </>
        ) : (
          <p>本次应用没有附上片段。</p>
        )}
      </div>
    );
  }
  view() {
    return (
      <div class="fs ev">
        <div class="fs-line fs-tabs">
          {tabs[this.n].map((label, i) =>
            this.button(label, () => this.move(i), this.tab === i),
          )}
        </div>
        <div class="fs-center" key={"ev-" + this.n + "-" + this.tab}>
          {[
            () => this.grade(),
            () => this.textIndex(),
            () => this.graph(),
            () => this.rag(),
            () => this.application(),
          ][this.n]()}
          {(this.busy || this.hint) && (
            <div class="ev-notice" role="status">
              {this.busy ? (
                <div class="fs-line">
                  正在处理…{" "}
                  {this.button("取消本次", () => {
                    this.cancel();
                    this.hint = "已取消等待，后续返回不写入。";
                    this.paint();
                  })}
                </div>
              ) : (
                this.hint
              )}
            </div>
          )}
        </div>
        {this.glossary()}
        {this.modal()}
      </div>
    );
  }
}
