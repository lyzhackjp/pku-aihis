// 候选，未经教师确认。第三周 D05–D09。
import { h, Fragment } from "@stencil/core";
import { state, Doc } from "../../lib/store";
import { tokenize, bm25, rankVectors, rrf, cosine } from "../../lib/math";
import { choiceIndex } from "../../lib/first-steps";
import {
  editSegments,
  contextWindow,
  sparseScore,
  booleanHits,
  geometry,
  agreement,
  restoreSettings,
} from "../../lib/search-steps";
import { embed, vectorSearch } from "../../lib/engines";
import { regexPresets } from "../../lib/explanations";
import { FirstSteps } from "./first-steps";

const lexicon = {
  start: 5,
  sections: ["1.3", "2.1", "2.2", "2.2", "2.2"],
  words: [
    [
      "负采样",
      "训练时另抽一些词，作为负例。",
      "模型要区分观察到的搭配与抽来的搭配。抽到某个词，并不意味着它在史料里不会出现，也不能当成反义词。",
    ],
    [
      "剪枝",
      "只留下权重大于阈值的词项。",
      "本页以本条最大权重乘比例。若删去的词都不在查询中，保留数会变，点积仍可能不变。",
    ],
    [
      "捕获组",
      "用圆括号记下一部分匹配。",
      "整段匹配可以比第一组更长。替换串里的 $1 取回第一组，$& 取回整个匹配。试着只保留年号，看年数去了哪里。",
    ],
    [
      "字符类",
      "方括号列出一个位置的备选字符。",
      "宗[教敎] 可以找到两种字形。它仍然要求“宗”在前，也不会自动识别另一个近义词。",
    ],
    [
      "饱和",
      "再多出现一次，增加的分数逐渐变小。",
      "固定片段长度，比较词频从 1 到 2、从 10 到 11 的两次加分。k₁ 改变曲线接近平顶的速度。",
    ],
    [
      "长度校正",
      "用片段长度和全库平均长度相比。",
      "本页按切出的词项计长。把 b 调到 0，同词频的两条便不再因长短而分出高低。并列时按编号排序。",
    ],
    [
      "归一化",
      "各坐标除以向量长度，使长度为 1。",
      "方向不变。两个单位向量的点积等于余弦，端点距离的平方等于 2 减 2 倍余弦。零向量没有方向。",
    ],
    [
      "HNSW",
      "沿多层邻接图找近邻，可能漏掉近点。",
      "上层先大致接近目标，底层再细找。M 影响邻接数，建图与查询各有探索参数。查询保留的候选数不能当成访问点数。",
    ],
    [
      "名次融合",
      "把同一片段在各路的名次换成贡献再相加。",
      "名次从 1 起算。c 越大，前几名之间的贡献差越小。只进入一路的片段也能排在前面。两路都漏掉的片段无从参加融合。",
    ],
    [
      "重排",
      "对取回的少量候选重新打分排序。",
      "例如，交叉编码器把问题和一条候选放在一起读，逐对算分。这里只按已有的两组名次融合，未运行交叉编码器。",
    ],
  ],
};
const tabs = [
  ["预测", "稠密", "剪枝图", "点积", "模型"],
  ["布尔", "正则", "对读", "结构图"],
  ["名次", "逐词", "曲线", "公式"],
  ["近邻", "几何", "沙盘", "编码"],
  ["名次", "贡献", "两路", "编码"],
];
const value = (e: Event) => (e.target as HTMLInputElement).value;
const num = (n: number, k = 3) => n.toFixed(k);
const defaults = {
  tab: 0,
  doc: 0,
  center: 2,
  cut: 0.1,
  query: 0,
  regex: 0,
  logic: 0,
  k1: 1.2,
  b: 0.75,
  mode: 0,
  angle: 35,
  length: 1,
  c: 60,
  depth: 0,
};
const modes = ["bigram", "char", "word"];
const depth = [Infinity, 3, 5, 10];
const limit = (s: string, n = 18) =>
  Array.from(s).length > n
    ? Array.from(s)
        .slice(0, n - 1)
        .join("") + "…"
    : s;
const modelInfo = () => state.manifest.embedding;

export class SearchSteps extends FirstSteps {
  private n: number;
  private s = { ...defaults };
  private storage: string;
  private target = "";
  private regexText: string | null = null;
  private pattern: string;
  private repl: string;
  private expr = ["宗教", "信仰"];
  private matches: any;
  private jobId = 0;
  private worker: Worker;
  private timer: number;
  private pending = "";
  private error = "";
  private request = "宗教";
  private vector: number[] = [];
  private approx: any[] = [];
  private exact: any[] = [];
  private lexical: any[] = [];
  private standard: any[] = [];
  private kind = "";
  private segments: string[] | null = null;

  constructor(
    host: HTMLElement,
    id: string,
    private sparse: any,
  ) {
    super(host, id, lexicon);
    this.n = Number(id.slice(1)) - 5;
    this.storage = "week03:search:1:" + id;
    let entry = "";
    try {
      entry = sessionStorage.getItem(this.storage) || "";
    } catch {}
    this.s = {
      ...defaults,
      ...restoreSettings(
        defaults,
        {
          tab: [0, tabs[this.n].length - 1],
          doc: [0, state.docs.length - 1],
          center: [0, 99999],
          cut: [0, 0.9, 0.05],
          query: [
            0,
            (this.n === 0
              ? sparse?.queries?.length || 1
              : state.queries.length) - 1,
          ],
          regex: [0, regexPresets.length - 1],
          logic: [0, 2],
          k1: [0.1, 3, 0.1],
          b: [0, 1, 0.05],
          mode: [0, 2],
          angle: [0, 180],
          length: [0, 2, 0.1],
          c: [1, 100],
          depth: [0, 3],
        },
        entry,
      ),
    };
    this.restore();
  }
  private get current() {
    return state.docs[this.s.doc] || state.docs[0];
  }
  private restore() {
    this.pattern = regexPresets[this.s.regex].pattern;
    this.repl = regexPresets[this.s.regex].replacement;
    this.regexText = null;
    this.segments = null;
    this.target = "";
    this.request = state.queries[this.s.query]?.text || "宗教";
    if (this.n === 2) this.rank();
    if (this.n >= 3) this.runVector(false);
  }
  private change(delta: Partial<typeof defaults> = {}, reset = false) {
    Object.assign(this.s, delta);
    if (reset) this.pos = {};
    try {
      const safe = { ...this.s };
      if (state.version) Object.assign(safe, { doc: 0, center: 2, query: 0 });
      sessionStorage.setItem(this.storage, JSON.stringify(safe));
    } catch {}
    this.paint();
  }
  cancel() {
    this.jobId++;
    this.worker?.terminate();
    clearTimeout(this.timer);
    this.pending = "";
    this.error = "";
  }
  resetCorpus() {
    super.resetCorpus();
    this.clear();
    this.change({ doc: 0, query: 0, center: 2 }, true);
    this.restore();
  }
  private clear() {
    this.cancel();
    this.matches = null;
    this.exact = [];
    this.approx = [];
    this.standard = [];
    this.lexical = [];

    this.vector = [];
    this.kind = "";
    this.target = "";
    this.pos = {};
  }
  private select(
    title: string,
    options: string[],
    index: number,
    fn: (i: number) => void,
  ) {
    return (
      <select
        aria-label={title}
        ref={(el) => {
          if (el) el.value = String(index);
        }}
        onChange={(e) => fn(+value(e))}
      >
        {options.map((t, i) => (
          <option value={String(i)}>{t}</option>
        ))}
      </select>
    );
  }
  private slider(
    title: string,
    key: keyof typeof defaults,
    min: number,
    max: number,
    step: number,
    fn = () => {},
  ) {
    return (
      <label class="ss-range">
        <span>
          {title} <b>{this.s[key]}</b>
        </span>
        <input
          type="range"
          aria-label={title}
          min={String(min)}
          max={String(max)}
          step={String(step)}
          value={this.s[key]}
          onInput={(e) => {
            this.change({ [key]: +value(e) });
            fn();
          }}
        />
      </label>
    );
  }
  private group<T>(
    a: T[],
    key: string,
    count: number,
    render: (r: T, i: number) => any,
  ) {
    const pages = Math.ceil(a.length / count),
      start = choiceIndex(this.pos[key], pages) * count;
    return (
      <div class="ss-group">
        {a.slice(start, start + count).map((r, i) => render(r, start + i))}
        {this.pager(key, pages, "组")}
      </div>
    );
  }
  private chooseDoc() {
    return (
      <div class="fs-line fs-doc">
        {this.select(
          "选择片段",
          state.docs.map((d) => d.id + "　" + d.title),
          this.s.doc,
          (i) => {
            const coord = this.pos.coord;
            this.clear();
            this.pos.coord = coord;
            this.regexText = null;
            this.segments = null;
            this.change({ doc: i, center: 2 });
          },
        )}
        {this.source(this.current)}
      </div>
    );
  }
  private encodeInfo() {
    return (
      <div class="fs-pair">
        <section>
          <small>稠密表示 · {modelInfo().dimensions} 维</small>
          <strong>{modelInfo().model}</strong>
          <p class="fs-note">修订 {modelInfo().revision}</p>
          <p>平均池化 · q8 · 最多 {modelInfo().max_tokens} 词元 · L2 归一化</p>
        </section>
        {this.n === 0 ? (
          <section>
            <small>神经稀疏表示 · SPLADE 式聚合</small>
            {this.sparse ? (
              <>
                <a target="_blank" rel="noreferrer" href={this.sparse.source}>
                  {this.sparse.model} ↗
                </a>
                <p class="fs-note">修订 {this.sparse.revision}</p>
                <p>
                  {this.sparse.vocabulary_size} 维词表 · CPU 预计算
                  <br />
                  log(1 + ReLU(各位置最大输出))
                </p>
              </>
            ) : (
              <p>稀疏权重未载入。</p>
            )}
          </section>
        ) : (
          <section>
            <small>本次查询 · {this.kind || "未完成"}</small>
            <p>
              随课查询和片段有预存向量。追加向量按文件声明核对配置。自由查询在本机编码。
            </p>
            <p class="fs-note">
              本机无模型时，需从 Hugging Face 下载约 118
              MB。可直接选用已存查询。
            </p>
            {this.n === 3 && <p>EdgeVec · M 16 · 建图 100 · 查询 50</p>}
          </section>
        )}
      </div>
    );
  }
  private representation() {
    const d = this.current,
      { tab, cut } = this.s;
    if (!tab) {
      const words = tokenize(d.text, "word") as string[];
      if (!words.length) return <p>本条没有词项，请换片段。</p>;
      const center = Math.min(words.length - 1, this.s.center),
        around = contextWindow(words, center);
      const start = Math.max(0, Math.min(center - 2, words.length - 5));
      const move = (i: number) => this.change({ center: i });
      return (
        <div>
          <h2>换一个中心词，谁来预测谁？</h2>
          <div class="ss-window">
            <button
              aria-label="前一词"
              disabled={!center}
              onClick={() => move(center - 1)}
            >
              ←
            </button>
            {words.slice(start, start + 5).map((w, i) => (
              <button
                key={"word-" + (start + i)}
                aria-pressed={String(start + i === center)}
                onClick={() => move(start + i)}
              >
                {limit(w, 6)}
              </button>
            ))}
            <button
              aria-label="后一词"
              disabled={center === words.length - 1}
              onClick={() => move(center + 1)}
            >
              →
            </button>
          </div>
          <section>
            <small>
              教学构造 · 第 {center + 1} / {words.length} 词 · 左右各取至多两词
            </small>
            {around.length ? (
              <>
                {["CBOW", "Skip-gram"].map((label, i) => (
                  <div class="ss-flow">
                    <b>{label}</b>
                    <span>
                      {i
                        ? limit(words[center], 10)
                        : around.map((w) => limit(w, 6)).join(" · ")}
                    </span>
                    <strong>→</strong>
                    <span>
                      {!i
                        ? limit(words[center], 10)
                        : around.map((w) => limit(w, 6)).join(" · ")}
                    </span>
                  </div>
                ))}
              </>
            ) : (
              <p>只有一个词，缺少上下文。</p>
            )}
          </section>
          <p class="fs-note">
            按词切分。Skip-gram 分别预测邻词。这里没有训练模型。
          </p>
        </div>
      );
    }
    if (tab === 4) return this.encodeInfo();
    if (tab === 1) {
      const v = d.vector;
      if (!v?.length)
        return <p>这条片段没有配套向量。请换一条或追加相同配置的向量包。</p>;
      const m = Math.max(...v.map(Math.abs)),
        j = choiceIndex(this.pos.coord, v.length);
      return (
        <div>
          <h2>换一条片段，哪个坐标变了？</h2>
          <section>
            <small>
              MiniLM ·{" "}
              {state.local ? "含导入记录，配置据文件声明" : "离线预计算"} · 全部{" "}
              {v.length} 维
            </small>
            <svg
              viewBox="0 0 768 144"
              class="ss-spectrum"
              role="img"
              aria-label="各维坐标，向上为正，向下为负"
            >
              <path d="M0 72H768" stroke="#6a8884" />
              {v.map((x, i) => (
                <line
                  x1={i * 2 + 1}
                  x2={i * 2 + 1}
                  y1="72"
                  y2={72 - (68 * x) / m}
                  stroke={x < 0 ? "#a05224" : "#08615d"}
                  stroke-width="1.5"
                />
              ))}
              <rect x={j * 2} y="0" width="2" height="144" fill="#182430" />
            </svg>
            <input
              type="range"
              aria-label="维度序号"
              min="1"
              max={String(v.length)}
              value={j + 1}
              onInput={(e) => {
                this.pos.coord = +value(e) - 1;
                this.paint();
              }}
            />
            <b>
              第 {j + 1} 维　{num(v[j], 6)}　
              <span class="fs-note">纵轴 ±{num(m)}</span>
            </b>
          </section>
          <p class="fs-note">
            向上为正，向下为负。单个坐标没有固定的历史含义。
          </p>
        </div>
      );
    }
    const rec = this.sparse?.records.find(
      (r) => r.id === d.id && r.input_text === d.text,
    );
    if (!rec)
      return <p>没有与本条编号、正文相符的预存稀疏权重。请换回随课片段。</p>;
    const q = this.sparse.queries[this.s.query];
    const result = sparseScore(rec.weights, q.weights, cut);
    return (
      <div>
        <div class="ss-controls">
          {this.slider("剪枝比例", "cut", 0, 0.9, 0.05)}
          {this.select(
            "稀疏查询",
            this.sparse.queries.map((x) => x.text),
            this.s.query,
            (i) => this.change({ query: i }, true),
          )}
        </div>
        <div class="fs-between">
          <b>
            保留 {result.kept.length} / {rec.weights.length} 项
          </b>
          <strong>点积 {num(result.score, 4)}</strong>
        </div>
        {tab === 2 ? (
          <section>
            <small>
              预存权重 &gt; {num(result.max)} × {cut} ≈ {num(result.threshold)}
              　·　按未舍入值筛选
            </small>
            {this.group<any>(rec.weights, "weight", 5, (w) => (
              <div
                class={
                  "ss-weight" + (w.weight <= result.threshold ? " ss-out" : "")
                }
              >
                <span>{w.token}</span>
                <span>{w.in_input ? "输入" : "扩展"}</span>
                <span class="ss-bar">
                  <i style={{ width: (100 * w.weight) / result.max + "%" }} />
                  <em style={{ left: cut * 100 + "%" }} />
                </span>
                <b>{num(w.weight)}</b>
              </div>
            ))}
            <p class="fs-note">竖线为阈值。划去的项不再参加点积。</p>
          </section>
        ) : (
          <section>
            <small>配套查询 IDF × 保留的文档权重</small>
            {this.group(result.parts, "product", 5, (w) => (
              <div class="fs-between">
                <b>{w.token}</b>
                <span>
                  {num(w.weight)} × {num(w.doc)} ≈ {num(w.doc * w.weight, 4)}
                </span>
              </div>
            ))}
            <p class="fs-note">
              同一词项按词表编号配对。各项先相乘求和，再取近似值。
            </p>
          </section>
        )}
      </div>
    );
  }

  private logic() {
    const groups = booleanHits(state.docs, ...(this.expr as [string, string])),
      labels = ["两词都有", "至少一词", "有甲无乙"];
    const rows = groups[this.s.logic] || [];
    return (
      <div>
        <h2>同一对词，哪几条被排除了？</h2>
        <div class="ss-controls">
          {this.expr.map((w, i) => (
            <label>
              {i ? "乙" : "甲"}{" "}
              <input
                aria-label={i ? "乙词" : "甲词"}
                value={w}
                onInput={(e) => {
                  this.expr[i] = value(e);
                  this.change({}, true);
                }}
              />
            </label>
          ))}
        </div>
        <div class="fs-line">
          {labels.map((t, i) =>
            this.button(
              t + " " + (groups[i]?.length ?? "—"),
              () => this.change({ logic: i }, true),
              i === this.s.logic,
            ),
          )}
        </div>
        <section>
          <small>
            {state.docs.length} 条原文 · 按字面匹配 · 选择编号带入正则
          </small>
          {rows.length ? (
            this.group(rows, "logic", 3, ({ d, left, right }) => (
              <div class="fs-between">
                {this.button(limit(d.id), () => {
                  this.clear();
                  this.regexText = null;
                  this.segments = null;
                  this.change({ doc: state.docs.indexOf(d), tab: 1 });
                })}
                <span>
                  {left ? "甲 ✓" : "甲 —"}　{right ? "乙 ✓" : "乙 —"}
                </span>
                {this.source(d)}
              </div>
            ))
          ) : (
            <p>{groups.length ? "没有符合条件的片段。" : "请填入两个词。"}</p>
          )}
        </section>
      </div>
    );
  }
  private runRegex() {
    const edit = this.pos.edit;
    this.clear();
    this.pos.edit = edit;
    if (!this.pattern) {
      this.error = "请填入匹配式。";
      this.paint();
      return;
    }
    const job = this.jobId;
    const finish = (error: string, data?: any) => {
      if (job !== this.jobId) return;
      this.cancel();
      this.matches = data;
      this.error = error;
      this.change({ tab: 2 });
    };
    try {
      const worker = (this.worker = new Worker(
        new URL("assets/regex-worker.js", document.baseURI),
      ));
      this.pending = "匹配中";
      this.timer = window.setTimeout(
        () => finish("匹配超过 1 秒，已中止。请简化规则。"),
        1000,
      );
      worker.onmessage = ({ data }) =>
        data.error
          ? finish("匹配式无效，请检查括号、字符类和转义。")
          : finish("", data);
      worker.onerror = () => finish("未能启动匹配。请检查本地资源。");
      worker.postMessage({
        text: (this.regexText ?? this.current.text).slice(0, 20000),
        pattern: this.pattern,
        replacement: this.repl,
      });
      this.paint();
    } catch {
      finish("匹配程序不可用，请检查本地资源。");
    }
  }
  private regular() {
    if (!this.s.tab) return this.logic();
    const text = this.regexText ?? this.current.text,
      m = this.matches;
    this.segments ??= editSegments(text);
    const segment = choiceIndex(this.pos.edit, this.segments.length);
    const setPattern = (i: number) => {
      this.clear();
      this.pattern = regexPresets[i].pattern;
      this.repl = regexPresets[i].replacement;
      this.change({ regex: i });
    };
    const edit = (k: "pattern" | "repl" | "regexText", v: string) => {
      this.clear();
      if (k === "regexText") this.segments = null;
      else this.pos.edit = segment;
      this[k] = v;
      this.paint();
    };
    const sample = regexPresets[this.s.regex];
    if (this.s.tab === 1)
      return (
        <div>
          <div class="ss-controls">
            {this.select(
              "规则范例",
              regexPresets.map((x) => x.name),
              this.s.regex,
              setPattern,
            )}
            {this.button("还原规则", () => setPattern(this.s.regex))}
            {this.button("运行匹配", () => this.runRegex())}
          </div>
          <div class="ss-controls ss-pattern">
            <label>
              匹配{" "}
              <input
                aria-label="匹配式"
                value={this.pattern}
                onInput={(e) => edit("pattern", value(e))}
              />
            </label>
            <label>
              替换{" "}
              <input
                aria-label="替换串"
                value={this.repl}
                onInput={(e) => edit("repl", value(e))}
              />
            </label>
          </div>
          <p class="fs-note">
            {sample.pattern === this.pattern && sample.replacement === this.repl
              ? sample.why
              : "自定义规则 · /gu"}
          </p>
          <div class="fs-between">
            <b>
              {this.regexText === null ? "片段" : "试改稿"} · {text.length} 单位
            </b>
            {this.pager("edit", this.segments.length, "段")}
            {this.button("恢复原文", () => edit("regexText", null))}
          </div>
          <textarea
            aria-label="试改文本"
            rows={3}
            value={this.segments[segment]}
            onInput={(e) => {
              const input = e.target as HTMLTextAreaElement;
              const chunks = editSegments(input.value);
              this.segments.splice(segment, 1, ...chunks);
              this.regexText = this.segments.join("");
              this.clear();
              this.pos.edit = segment;
              if (chunks.length > 1) input.value = chunks[0];
              this.paint();
            }}
          />
          <p class="fs-note">
            {this.error || "各段连起来匹配，限前 20000 个 UTF-16 单位。"}
          </p>
        </div>
      );
    if (this.s.tab === 3)
      return (
        <div>
          <small>Regulex · 图示与浏览器匹配分开</small>
          <iframe
            class="ss-frame"
            title="正则结构图"
            src="assets/regex-diagram.html"
            onLoad={(e) =>
              (e.target as HTMLIFrameElement).contentWindow.postMessage(
                { type: "regex-diagram", pattern: this.pattern, flags: "gu" },
                location.origin,
              )
            }
          />
          <p class="fs-note">图示不支持的语法仍可在“正则”运行。</p>
        </div>
      );
    const out = m?.replacement_spans?.filter((r) => r.changed) || [];
    const i = choiceIndex(this.pos.hit, m?.matches.length || 0),
      hit = m?.matches[i];
    return (
      <div>
        <div class="fs-between">
          <b>浏览器 /gu · {this.regexText === null ? "片段" : "试改稿"}</b>
          {this.button("运行匹配", () => this.runRegex())}
        </div>
        {m ? (
          <>
            <div class="fs-between">
              <b>
                命中 {m.matches.length}
                {m.truncated ? "（列至第 300 处）" : " 处"}
              </b>
              {this.pager("hit", m.matches.length, "处")}
            </div>
            {hit ? (
              <>
                <section>
                  <small>
                    UTF-16 区间 [{hit.index}, {hit.index + hit.text.length})　
                    {text.length > 20000 ? "只查前 20000 单位" : ""}
                  </small>
                  <div class="ss-match">
                    <span>匹配</span>
                    {this.read(hit.text || "∅", "m" + i, 24, (v) => (
                      <mark>{v}</mark>
                    ))}
                  </div>
                  <div class="ss-match">
                    <span>副本</span>
                    {this.read(out[i]?.text || "∅", "r" + i, 24, (v) => (
                      <mark>{v}</mark>
                    ))}
                  </div>
                  {this.read(
                    hit.captures.length
                      ? hit.captures
                          .map(
                            (c, k) => "$" + (k + 1) + " = " + (c ?? "未参与"),
                          )
                          .join("　")
                      : "没有捕获组",
                    "c" + i,
                    32,
                  )}
                </section>
                <p class="fs-note">
                  只列对应命中与替换，其他文字原样保留。∅ 表示空串。
                </p>
              </>
            ) : (
              <p>
                副本未改变。
                {text.length > 20000 ? "仅查前 20000 个 UTF-16 单位。" : ""}
              </p>
            )}
          </>
        ) : (
          <p role="status">
            {this.error ||
              this.pending ||
              "请先运行匹配，再逐处对照原文与替换。"}
          </p>
        )}
      </div>
    );
  }
  private rank() {
    const query = this.request.trim();
    const { k1, b, mode } = this.s;
    this.standard = query ? bm25(state.docs, query, { mode: modes[mode] }) : [];
    this.lexical = query
      ? bm25(state.docs, query, { mode: modes[mode], k1, b })
      : [];
    if (!this.lexical.some((d) => d.id === this.target))
      this.target = this.lexical[0]?.id || "";
  }
  private resultDoc(id: string) {
    return state.docs.find((d) => d.id === id);
  }
  private actual(rows: any[]) {
    return rows.find((d) => d.id === this.target) || rows[0];
  }
  private selector(rows: any[]) {
    const r = this.actual(rows);
    return (
      <div class="fs-line fs-doc">
        {this.select(
          "选中候选",
          rows.map((x, i) => "#" + (i + 1) + "　" + x.id),
          rows.indexOf(r),
          (i) => {
            this.target = rows[i].id;
            this.change({}, true);
          },
        )}
        {this.source(this.resultDoc(r.id))}
      </div>
    );
  }
  private scoring() {
    const { k1, b, tab, mode } = this.s,
      rows = this.lexical,
      r = this.actual(rows);
    const reset = () => {
      this.request = "宗教";
      this.clear();
      this.change({ k1: 1.2, b: 0.75, mode: 0 });
      this.rank();
    };
    const run = () => {
      this.pos = {};
      this.rank();
    };
    const params = (
      <div class="ss-controls">
        {this.slider("k₁", "k1", 0.1, 3, 0.1, run)}
        {this.slider("b", "b", 0, 1, 0.05, run)}
      </div>
    );
    const part = r?.parts[choiceIndex(this.pos.term, r.parts.length)];
    if (!tab || !r)
      return (
        <div>
          <div class="ss-controls">
            <input
              aria-label="BM25 查询"
              value={this.request}
              placeholder="输入检索词"
              onInput={(e) => {
                this.request = value(e);
                run();
                this.paint();
              }}
            />
            {this.select("切分", ["连续双字", "单字", "按词"], mode, (i) => {
              this.change({ mode: i });
              run();
            })}
            {this.button("复位", reset)}
          </div>
          {params}
          {r ? (
            <section>
              <div class="fs-between">
                <small>
                  命中 {rows.length} / {state.docs.length} 条
                </small>
                <span class="fs-note">原名次 → 现在　　得分</span>
              </div>
              {this.group(rows, "rank", 5, (x, i) => {
                const old = this.standard.findIndex((y) => x.id === y.id);
                return (
                  <div class="ss-rank">
                    <button
                      aria-label={"逐词查看 " + x.id}
                      onClick={() => {
                        this.target = x.id;
                        this.pos.term = 0;
                        this.change({ tab: 1 });
                      }}
                    >
                      {limit(x.id, 16)}
                    </button>
                    <b class={old !== i ? "ss-shift" : ""}>
                      {old + 1} → {i + 1}
                    </b>
                    <span>{num(x.score)}</span>
                  </div>
                );
              })}
            </section>
          ) : (
            <p role="status">
              {this.request.trim()
                ? "没有命中。换切分方法或改检索词。"
                : "查询为空。请输入检索词。"}
            </p>
          )}
          <p class="fs-note">
            原名次按同一查询与切分，k₁ = 1.2、b = 0.75。点编号查逐词得分。
          </p>
        </div>
      );
    const len = r.length / r.avg,
      penalty = k1 * (1 - b + b * len),
      score = (tf: number) => (part.idf * tf * (k1 + 1)) / (tf + penalty);
    const term = (
      <div class="fs-between">
        <b>
          “{limit(part.term, 10)}” · 词频 {part.tf}
        </b>
        {this.pager("term", r.parts.length, "词")}
      </div>
    );
    if (tab === 1)
      return (
        <div>
          {term}
          <div class="fs-pair">
            <section>
              <small>全部 {state.docs.length} 条 · 按词项数计长</small>
              <p>
                文档频率 {part.df}　IDF {num(part.idf)}
              </p>
              <p>
                片段长 {r.length}　均长 {num(r.avg, 1)}
              </p>
              <p>
                k₁ = {k1}　b = {b}
              </p>
            </section>
            <section class="fs-decision">
              <small>本词贡献 / 全部查询词合计</small>
              <h2>
                {num(part.value)} / {num(r.score)}
              </h2>
              <p>同一查询词只计一次。</p>
            </section>
          </div>
          <div class="fs-note">
            查询 “{limit(this.request, 25)}” ·{" "}
            {["连续双字", "单字", "按词"][mode]} · 得分按未舍入值排序。
          </div>
        </div>
      );
    if (tab === 2) {
      const pts = Array.from(
        { length: 121 },
        (_, i) =>
          i * 4 + "," + (138 - (126 * score(i / 10)) / (part.idf * (k1 + 1))),
      ).join(" ");
      return (
        <div>
          {term}
          {params}
          <section>
            <small>固定当前长度，假设本词出现 0–12 次</small>
            <svg
              viewBox="0 0 500 155"
              class="ss-curve"
              role="img"
              aria-label="横轴词频，纵轴为本词得分"
            >
              <path d="M1 3V138H485" fill="none" stroke="#607f79" />
              <path d="M1 12H480" stroke="#94461a" stroke-dasharray="5 4" />
              <polyline
                points={pts}
                stroke="#08615d"
                stroke-width="4"
                fill="none"
              />
              {[1, 2, 10, 11].map((n) => (
                <text x={40 * n} y={154}>
                  {n}
                </text>
              ))}
            </svg>
            <p>
              1 → 2　+{num(score(2) - score(1))}　　 10 → 11　+
              {num(score(11) - score(10))}
            </p>
            <p class="fs-note">
              横轴为词频，纵轴为本词得分。虚线是上限 {num(part.idf * (k1 + 1))}
              。
            </p>
          </section>
        </div>
      );
    }
    return (
      <div>
        {term}
        <section>
          <small>教学 BM25 · 采用 Lucene 的 IDF 约定</small>
          <p>IDF = ln(1 + (N − df + 0.5) / (df + 0.5))</p>
          <p>K = k₁ × (1 − b + b × 片段长 / 均长)</p>
          <p>本词贡献 = IDF × tf × (k₁ + 1) / (tf + K)</p>
          <strong>
            ≈ {num(part.idf)} × {part.tf} × {num(k1 + 1, 1)} / ({part.tf} +{" "}
            {num(penalty)}) ≈ {num(part.value)}
          </strong>
        </section>
        <p class="fs-note">
          N 为总条数，df 为文档频率，tf 为词频。这里保留 k₁ + 1 因子，分值有别于
          Lucene。
        </p>
      </div>
    );
  }

  private async runVector(near: boolean) {
    this.clear();
    const id = this.jobId,
      q = this.request.trim(),
      known = state.queries.find((x) => x.text === q);
    if (!q) {
      this.error = "查询为空。请先选词或输入查询。";
      this.paint();
      return;
    }
    if (this.n === 4) this.lexical = bm25(state.docs, q);
    try {
      if (!state.docs.some((d) => d.vector?.length))
        throw Error("没有兼容向量");
      this.pending = "编码中";
      this.paint();
      const v = known?.vector || (await embed(q));
      if (id !== this.jobId) return;
      this.kind = known ? "预存查询" : "本机编码";
      this.vector = v;
      this.exact = rankVectors(state.docs, v);
      this.target = this.exact[0]?.id;
      if (this.n === 4) this.target = this.fused()[0]?.id;
      if (near) {
        this.pending = "正在运行 EdgeVec";
        this.paint();
        const result = await vectorSearch(v);
        if (id !== this.jobId) return;
        this.approx = result;
      }
    } catch {
      if (id !== this.jobId) return;
      this.error = this.exact.length
        ? "近似检索失败，保留精确排序。"
        : state.docs.some((d) => d.vector?.length)
          ? "编码失败。请换已存查询。"
          : "库中没有配套向量。";
    } finally {
      if (id === this.jobId) {
        this.pending = "";
        this.paint();
      }
    }
  }
  private queryControls() {
    const known = state.queries.findIndex(
      (x) => x.text === this.request.trim(),
    );
    const action = this.n === 3 ? "运行近邻" : "运行融合";
    return (
      <>
        <div class="ss-controls">
          {this.select(
            "选查询",
            ["自填查询", ...state.queries.map((q) => q.text)],
            known + 1,
            (i) => {
              this.clear();
              this.request = i ? state.queries[i - 1].text : "";
              this.change({ query: Math.max(0, i - 1) });
              if (i) this.runVector(false);
            },
          )}
          <input
            aria-label="查询文字"
            value={this.request}
            onInput={(e) => {
              this.clear();
              this.request = value(e);
              this.paint();
            }}
          />
          {this.pending
            ? this.button("取消", () => {
                this.clear();
                this.error = "已取消，忽略迟到结果。";
                this.paint();
              })
            : this.button(action, () => this.runVector(this.n === 3))}
        </div>
        {known < 0 && !this.kind && !this.error && !this.pending && (
          <p class="fs-note">
            自由查询在本机编码。缺模型时将从 Hugging Face 下载约 118 MB。
          </p>
        )}
        {(this.error || this.pending) && (
          <p role="status" class="ss-alert">
            {this.error || this.pending}
          </p>
        )}
      </>
    );
  }
  private coverage() {
    return (
      <small>
        全库 {state.docs.length} 条 · 有向量{" "}
        {state.docs.filter((d) => d.vector?.length).length} 条 ·{" "}
        {this.kind || "待查询"}
      </small>
    );
  }
  private neighbors() {
    const { tab, length, angle } = this.s;
    if (tab === 3) return this.encodeInfo();
    const x = this.actual(this.exact),
      q = this.vector,
      d = x && this.resultDoc(x.id);
    const count = agreement(this.exact, this.approx);
    if (tab === 0 || (!x && tab === 1))
      return (
        <div>
          {this.queryControls()}
          {this.coverage()}
          {x ? (
            <section>
              <div class="ss-pairs">
                <b>余弦 大→小</b>
                <b>EdgeVec L2² 小→大</b>
              </div>
              {this.exact.slice(0, 5).map((r, i) => (
                <div class="ss-pairs">
                  {[r, this.approx[i]].map((a, j) =>
                    a ? (
                      <button
                        class={
                          count.missed.includes(a.id) && this.approx.length
                            ? "ss-shift"
                            : ""
                        }
                        onClick={() => {
                          this.target = a.id;
                          this.change({ tab: 1 });
                        }}
                      >
                        <span>{limit(a.id, 15)}</span>{" "}
                        <strong>{num(a.score)}</strong>
                      </button>
                    ) : (
                      <span>{i === 0 ? "点“运行近邻”" : "—"}</span>
                    ),
                  )}
                </div>
              ))}
              {this.approx.length > 0 ? (
                <strong>
                  前 {count.total} 条重合 {count.overlap} 条　漏掉{" "}
                  {count.missed.length} 条
                </strong>
              ) : null}
            </section>
          ) : (
            !this.pending && !this.error && <p>运行近邻后查看结果。</p>
          )}
          <p class="fs-note">
            余弦从大到小，距离平方从小到大。点片段看几何关系。
          </p>
        </div>
      );
    const sandbox = tab === 2;
    const a = sandbox ? 1 : Math.hypot(...q),
      b = sandbox ? length : Math.hypot(...d.vector);
    const g = geometry(
      sandbox ? Math.cos((angle * Math.PI) / 180) : cosine(q, d.vector),
      a,
      b,
    );
    const k = 104 / Math.max(a, b);
    const px = 146 + (g?.c || 0) * k * b,
      py = 139 - Math.sqrt(Math.max(0, 1 - (g?.c || 0) ** 2)) * k * b;
    return (
      <div>
        {sandbox ? (
          <div class="ss-controls">
            {this.slider("夹角 °", "angle", 0, 180, 1)}
            {this.slider("文档长度", "length", 0, 2, 0.1)}
          </div>
        ) : (
          <p>
            <b>
              {limit(this.request, 24)}　×　{limit(d.id, 22)}
            </b>{" "}
            · {q.length} 维
          </p>
        )}
        {g ? (
          <div class="fs-pair">
            <section>
              <small>
                {sandbox ? "二维教学构造" : "用完整向量的夹角与长度作图"} ·{" "}
                {num(g.angle, 1)}°
              </small>
              <svg
                class="ss-geo"
                viewBox="0 0 284 162"
                role="img"
                aria-label="青线为查询，橙线为文档，虚线为端点距离"
              >
                <path
                  d={"M146 139H" + (146 + a * k)}
                  stroke="#08615d"
                  stroke-width="5"
                />
                <path
                  d={"M146 139L" + px + " " + py}
                  stroke="#ad4a11"
                  stroke-width="3"
                />
                <path
                  d={"M" + px + " " + py + "L" + (146 + a * k) + " 139"}
                  stroke="#414746"
                  stroke-width="2"
                  stroke-dasharray="4 4"
                />
                <circle cx="146" cy="139" r="4" fill="#2c3a39" />
                <circle cx={px} cy={py} r="5" fill="#ad4a11" />
              </svg>
              <p class="fs-note">青线为查询，橙线为文档，虚线为距离。</p>
            </section>
            <section>
              <b>
                点积 {num(g.dot)}　L2² {num(g.dist2)}
              </b>
              <p>余弦 = 点积 / 两长度之积</p>
              <strong>
                ≈ {num(g.dot)} / ({num(a)} × {num(b)}) ≈ {num(g.c)}
              </strong>
              <p class="fs-note">
                都归一化后，L2² = 2 − 2 × 余弦 ≈ {num(2 - 2 * g.c)}
              </p>
            </section>
          </div>
        ) : (
          <p role="alert">文档向量长度为零，无法求余弦。请增大长度。</p>
        )}
        <p class="fs-note">
          HNSW 利用多层邻接图找近邻。图中只画两条向量，未记录索引搜索路径。
        </p>
      </div>
    );
  }
  private fused() {
    const n = depth[this.s.depth];
    return rrf(
      [this.lexical.slice(0, n), this.exact.slice(0, n)],
      this.s.c,
    ) as any[];
  }
  private fusion() {
    const { tab, c } = this.s;
    if (tab === 3) return this.encodeInfo();
    const rows = this.fused(),
      r = this.actual(rows);
    if (!tab || !r)
      return (
        <div>
          {this.queryControls()}
          {this.coverage()}
          {r ? (
            <>
              <div class="ss-controls">
                {this.slider("RRF c", "c", 1, 100, 1, () => {
                  this.pos.rank = 0;
                })}
                {this.select(
                  "各路取回数",
                  ["各路全部", "各取前 3", "各取前 5", "各取前 10"],
                  this.s.depth,
                  (i) => this.change({ depth: i }, true),
                )}
              </div>
              <section>
                <div class="ss-fusion">
                  <b>融合次序</b>
                  <span>词</span>
                  <span>向量</span>
                  <span>总分</span>
                </div>
                {this.group(
                  rows,
                  "rank",
                  this.error || this.pending ? 3 : 4,
                  (x, i) => (
                    <div class="ss-fusion">
                      <button
                        onClick={() => {
                          this.target = x.id;
                          this.change({ tab: 1 });
                        }}
                      >
                        {i + 1}　{limit(x.id, 14)}
                      </button>
                      <b>{x.ranks[0] || "—"}</b>
                      <b>{x.ranks[1] || "—"}</b>
                      <span>{num(x.score, 5)}</span>
                    </div>
                  ),
                )}
              </section>
              <p class="fs-note">
                {this.exact.length
                  ? "两列为各路名次，缺席记 0 分。"
                  : "仅列关键词一路。"}
                点编号看贡献。未运行模型重排。
              </p>
            </>
          ) : (
            !this.pending && !this.error && <p>先运行融合。</p>
          )}
        </div>
      );
    const n = depth[this.s.depth];
    return (
      <div>
        <h2>
          “{limit(this.request, 16)}”　
          {tab === 1 ? "各路贡献多少？" : "两路各自怎样排序？"}
        </h2>
        {tab === 1 ? (
          <>
            <section>
              {[0, 1].map((j) => {
                const rank = r.ranks[j],
                  score = r.parts[j] || 0;
                return (
                  <div class="ss-contribution">
                    <b>{j ? "向量" : "关键词"}</b>
                    <span class="ss-bar">
                      <i style={{ width: 100 * score * (c + 1) + "%" }} />
                    </span>
                    <span>
                      {rank ? "1 / (" + c + " + " + rank + ")" : "缺席"} ≈{" "}
                      {num(score, 5)}
                    </span>
                  </div>
                );
              })}
              <p>
                合计 <strong>{num(r.score, 6)}</strong> · 各路
                {isFinite(n) ? "至多取 " + n + " 条" : "取全部"} ·
                按未舍入值排序
              </p>
            </section>
            <p class="fs-note">
              每条色带全长代表 1 / ({c} +
              1)。交叉编码器还要逐对读问题和候选，这里未运行。
            </p>
          </>
        ) : (
          <>
            <div class="fs-pair">
              {[this.lexical, this.exact].map((a, j) => {
                const i = a.findIndex((x) => x.id === r.id);
                return (
                  <section>
                    <small>
                      {j ? "精确余弦" : "教学 BM25 · 连续双字"} · {a.length} 条
                    </small>
                    {i < 0 ? (
                      <strong>本路无此候选</strong>
                    ) : (
                      <>
                        <strong>
                          原第 {i + 1} 名 · {i >= n ? "未取入" : "取入"}
                        </strong>
                        <p>原分 {a[i].score}</p>
                      </>
                    )}
                  </section>
                );
              })}
            </div>
            <p class="fs-note">
              RRF 只读入选名次。两路都漏掉的原文不会出现在这里。
            </p>
          </>
        )}
      </div>
    );
  }
  view() {
    const { tab } = this.s,
      n = this.n;
    let tools: any = null;
    if (n === 0 || (n === 1 && tab)) tools = this.chooseDoc();
    if (n === 2 && tab && this.lexical.length)
      tools = this.selector(this.lexical);
    if (n === 3 && tab === 1 && this.exact.length)
      tools = this.selector(this.exact);
    if (n === 4 && (tab === 1 || tab === 2) && this.fused().length)
      tools = this.selector(this.fused());
    return (
      <div class="fs ss">
        <div class="fs-between fs-tools">
          <div class="fs-line fs-tabs">
            {tabs[n].map((t, i) =>
              this.button(t, () => this.change({ tab: i }), i === tab),
            )}
          </div>
          {tools}
        </div>
        <div class="fs-center" key={"s" + n + "-" + tab}>
          {[
            () => this.representation(),
            () => this.regular(),
            () => this.scoring(),
            () => this.neighbors(),
            () => this.fusion(),
          ][n]()}
        </div>
        {this.glossary()}
        {this.modal()}
      </div>
    );
  }
}
