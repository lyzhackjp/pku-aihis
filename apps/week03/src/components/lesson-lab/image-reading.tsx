// 候选，未经教师确认。D29–D32 仅用随课图像、预存特征和本机语料。
import { h, Fragment } from "@stencil/core";
import { FirstSteps } from "./first-steps";
import { state, Doc, saveFile } from "../../lib/store";
import { cosine, bm25, tokenize } from "../../lib/math";
import { choiceIndex } from "../../lib/first-steps";
import { scopeStamp } from "../../lib/evidence-steps";
import { inquiryLocation } from "../../lib/inquiry";
import {
  evidenceMessages,
  loadTasks,
  loadExamples,
} from "../../lib/model-tasks";
import {
  getModelConfig,
  openModelSettings,
  generate,
  citationCheck,
} from "../../lib/model-client";
import {
  readingPositions,
  publicPositions,
  methods,
  groups,
  compare,
  excerpt,
  tables,
  ranked,
  Observation,
  unpack,
} from "../../lib/image-reading";
const tabs = [
  ["对读", "检索范围", "笔记", "模型"],
  ["命中", "核图", "分词", "模型"],
  ["排名", "换查询", "怎么算", "出处"],
  ["猜字", "选图", "怎么算", "出处"],
];
const lex = {
  start: 29,
  sections: ["6.3", "7.1", "7.2", "7.2"],
  words: [
    [
      "概念等值",
      "同一用语在两处能否表达同一意思。",
      "章太炎用反问检验宗教的界说。井上谈引发宗教感情的条件。先对照各自要解释的问题，再判断能否互译。",
    ],
    [
      "传播证据",
      "能追查某种说法如何传到另一方的材料。",
      "可查版本、译介、阅读记录或征引。先排清日期，再核是否读到同一段。相似的论证也可能各自形成。",
    ],
    [
      "OCR",
      "从图像识别文字。",
      "这里搜的是页内工作转录，保留了部分字句。即使识字无误，也可能没有记录字底的黄色标记。",
    ],
    [
      "漏描",
      "图上可见，描述没有写出。",
      "先核对原图。特征若只在图上，文字检索用它找不到这一页。还要检查描述有没有凭空添上书名或页眉。",
    ],
    [
      "共同空间",
      "配套的图文编码器让两种输入能直接比较。",
      "本例用同一版 CLIP，查询和每幅图各得一个向量。维数一样的两套独立模型未必能这样比较。",
    ],
    [
      "余弦",
      "两个向量的夹角余弦。",
      "把各自的向量除以自身长度，对应坐标相乘再求和。本页数值只用于比较接近程度，不能换算成释读正确率。",
    ],
    [
      "视觉特征",
      "模型从图块提取的数值表示。",
      "这里使用 Shikiji 分类头之前的 768 维表示。笔画、连写和图像质量都可能影响排名。还要查同一字的其他写法。",
    ],
    [
      "近邻",
      "在这批候选里最接近查询的样本。",
      "先排除查询图块，再按特征的余弦值排序。标签只用来核对，不参与排序。换一批样本，第一位也可能改变。",
    ],
  ],
};
let media: Promise<any>, original: Promise<any>;
const val = (e: Event) => (e.target as HTMLInputElement).value;
const fix = (v: number) => v.toFixed(4);
const initial = () => ({
  tab: 0,
  method: 0,
  group: 0,
  idx: 0,
  other: 0,
  photo: 1,
  desc: 3,
  query: 0,
  rank: 0,
  block: 0,
  open: 0,
  off: 0,
  example: 0,
});
export class ImageReading extends FirstSteps {
  private n: number;
  private v = initial();
  private bundle: any;
  private docs: Doc[] = [];
  private samples: any[] = [];
  private task: any;
  private prompt = "";
  private msg = "";
  private flash = "";
  private failed = new Set<string>();
  private query: string;
  private typed: string;
  private results: ReturnType<typeof compare>;
  private draftNote = "";
  private notes: Observation[] = [];
  private io = false;
  private modelTab = 0;
  private reply: any;
  private jobController: AbortController;
  private cursor = 0;
  constructor(
    private element: HTMLElement,
    private code: string,
  ) {
    super(element, code, lex);
    this.n = +code.slice(1) - 29;
    this.query = this.typed = this.n === 1 ? "黄色" : "宗教";
    try {
      const obj = JSON.parse(sessionStorage.getItem(this.keyName) || "{}");
      this.pos = publicPositions(obj.positions || {});
      const limits = {
        tab: 4,
        method: 4,
        group: 4,
        idx: state.docs.length,
        other: state.docs.length,
        photo: 7,
        desc: 4,
        query: 4,
        rank: this.n === 3 ? 47 : 7,
        block: 48,
        open: 2,
        off: 2,
        example: 2,
      };
      for (const key in limits)
        if (key in obj) this.v[key] = choiceIndex(obj[key], limits[key]);
    } catch {}
    this.pos.dim = choiceIndex(this.pos.dim, this.n === 3 ? 768 : 512);
    this.pos.tiles = choiceIndex(this.pos.tiles, 4);
    this.pos.input = choiceIndex(this.pos.input, 3);
    if (!this.n) {
      this.search();
      this.v.idx = choiceIndex(
        this.v.idx,
        this.results[this.v.group === 3 ? 2 : 0].hits.length,
      );
      this.v.other = choiceIndex(this.v.other, this.results[1].hits.length);
    }
    this.init();
  }
  private get keyName() {
    return "week03:image-reading:1:" + this.code;
  }
  private async init() {
    try {
      if (this.n)
        this.bundle = await (media ??= fetch(
          "assets/data/multimodal.json",
        ).then((r) => r.json()));
      if (this.n < 3)
        this.docs = (
          await (original ??= fetch("assets/data/corpus.json").then((r) =>
            r.json(),
          ))
        ).records;
      if (this.n < 2) {
        this.samples = (await loadExamples()).examples.filter(
          (x) => x.demo_id === this.code,
        );
        this.task = (await loadTasks())[this.code];
        this.prompt = this.task.question;
      }
    } catch {
      this.flash = "随课材料未载全，请检查课件后刷新。";
    }
    this.paint();
  }
  private set(delta: Partial<typeof this.v> = {}) {
    this.pos = readingPositions(this.pos, this.v, delta);
    Object.assign(this.v, delta);
    this.msg = "";
    this.remember();
    this.paint();
  }
  protected remember() {
    const current = { ...this.v, positions: publicPositions(this.pos) };
    if (!this.n && (state.version || this.query !== "宗教"))
      Object.assign(current, { idx: 0, other: 0, method: 0, group: 0 });
    try {
      sessionStorage.setItem(this.keyName, JSON.stringify(current));
    } catch {}
  }
  protected location(d: Doc) {
    return inquiryLocation(
      d,
      !d.locator && d.pdf_page != null && d.printed_page != null
        ? "PDF 序 " + d.pdf_page + " / 印刷页 " + d.printed_page
        : super.location(d),
    );
  }
  cancel() {
    this.jobController?.abort();
    this.jobController = null;
    this.cursor++;
  }
  changeModel() {
    this.cancel();
    this.reply = null;
    this.modelTab = 0;
    this.msg = "";
    this.paint();
  }
  resetCorpus() {
    super.resetCorpus();
    if (!this.n) {
      for (const key in this.pos)
        if (key === "book" || key.startsWith("note")) delete this.pos[key];
      this.notes = [];
      this.draftNote = "";
      this.query = this.typed = "宗教";
      this.search();
      this.set({ idx: 0, other: 0, method: 0, group: 0 });
      this.msg = "语料已变，请重新选段。";
    }
  }
  private select(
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
        onChange={(e) => fn(+val(e))}
      >
        {opts.map((s, i) => (
          <option value={String(i)}>{s}</option>
        ))}
      </select>
    );
  }
  private mark(text: string, words: string[], limit = 34) {
    const [before, word, after] = excerpt(
      text.replace(/\s+/g, " "),
      words,
      limit,
    );
    return (
      <span>
        {before}
        {word && <mark>{word}</mark>}
        {after}
      </span>
    );
  }
  private apply(q: string, m = this.v.method) {
    if (q.trim() !== this.query) delete this.pos.terms;
    this.query = this.typed = q.trim();
    this.search(m);
    this.set({ method: m, idx: 0, other: 0, photo: this.v.photo });
  }
  private queryBar() {
    return (
      <div class="fs-line">
        <input
          aria-label="检索词"
          maxLength={64}
          value={this.typed}
          onInput={(e) => {
            this.typed = val(e);
            this.paint();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.isComposing) {
              e.preventDefault();
              e.stopPropagation();
              this.apply(this.typed);
            }
          }}
        />
        {this.button("检索", () => this.apply(this.typed))}
        {this.n === 1
          ? this.button("黄色", () => this.apply("黄色"))
          : this.select(
              "预存查询",
              ["选词", "宗敎", ...state.queries.map((x) => x.text)],
              0,
              (i) => {
                if (i) this.apply(i === 1 ? "宗敎" : state.queries[i - 2].text);
              },
            )}
      </div>
    );
  }
  private resolve = (q: string, m: number) =>
    compare(state.docs, state.queries, q, m, bm25, cosine);
  private search(m = this.v.method) {
    if (!this.n) this.results = this.resolve(this.query, m);
  }
  private get shown() {
    return this.v.group ? [this.v.group - 1] : [0, 1];
  }
  private row(i: number) {
    return this.results[i].hits[i === 1 ? this.v.other : this.v.idx];
  }
  private get obs(): Observation {
    return {
      query: this.query,
      method: this.v.method,
      group: this.v.group,
      ids: this.shown.map((i) => this.row(i)?.item.id || ""),
      note: this.draftNote.trim(),
    };
  }
  private byline(d: Doc) {
    const label = [
      d.author || "作者待核",
      d.year || "年待核",
      this.location(d)
        .replace("PDF 序 ", "PDF序")
        .replace(" / 印刷页 ", " · 印刷页")
        .replace(" / 原刊第 ", " · 原刊")
        .replace(" 页", "页"),
    ].join(" · ");
    return Array.from(label).length > 31 ? "作者与定位见“查原文”" : label;
  }
  private pageLabel(item: any) {
    const doc = this.docs.find((d) => d.id === item.id);
    return doc ? this.location(doc) : item.source;
  }
  private pair(i: number) {
    const group = this.results[i],
      { hits, total } = group,
      cur = this.row(i),
      d = cur?.item;
    const index = i === 1 ? this.v.other : this.v.idx;
    return (
      <section key={i}>
        <div class="fs-between">
          <small>
            {groups[i]} · {hits.length} / {total} 段
          </small>
          {d && this.source(d)}
        </div>
        {d ? (
          <>
            <div class="fs-line">
              {this.select(
                groups[i] + "片段",
                hits.map(
                  ({ item }, j) => j + 1 + " · " + item.title + " / " + item.id,
                ),
                index,
                (j) => this.set(i === 1 ? { other: j } : { idx: j }),
              )}
              {this.v.method >= 2 && <b>{fix(cur.score)}</b>}
            </div>
            <p class="fs-text">
              {this.mark(d.text, group.words, this.v.group ? 56 : 31)}
            </p>
            <small>{this.byline(d)}</small>
          </>
        ) : (
          <p>
            {this.v.method === 3 && !group.dimension
              ? "未存这条查询向量。"
              : total
                ? "未检出，换字形或查近邻。"
                : "本组没有材料。"}
          </p>
        )}
      </section>
    );
  }
  private compareView() {
    const { method, tab, group } = this.v;
    if (tab === 2) return this.notebook();
    return (
      <div>
        {this.queryBar()}
        <div class="fs-line">
          {methods.map((s, i) =>
            this.button(s, () => this.apply(this.typed, i), i === method),
          )}
        </div>
        {!this.query ? (
          <p role="alert">检索词为空，请输入要比较的用语。</p>
        ) : (
          <>
            <small>
              {this.typed.trim() !== this.query ? "输入未检索 · " : ""}当前查「
              {this.mark(this.query, [], 16)}」 ·{" "}
              {
                [
                  "逐字匹配",
                  this.results[0].words.length > 1
                    ? "宗教、宗敎合计，按段去重"
                    : "只合查宗教与宗敎",
                  "各组分别按双字词项计分",
                  this.results[0].dimension
                    ? this.results[0].dimension + " 维预存向量 · 余弦"
                    : "无查询向量",
                ][method]
              }
            </small>
            {tab === 0 ? (
              <>
                <div class={group ? "" : "fs-pair"}>
                  {this.shown.map((i) => this.pair(i))}
                </div>
                <p>
                  {group ? "这段在解释什么？" : "两段各在解释什么？"}
                  {method === 2
                    ? "组间分数不直接比较。"
                    : "传播关系还须查征引或译介。"}
                </p>
              </>
            ) : (
              <section>
                <h2>两组涵盖了全库吗？</h2>
                {this.select("语料范围", ["两组并读", ...groups], group, (i) =>
                  this.set({ group: i, idx: 0, other: 0 }),
                )}
                {this.results.map((g, i) => (
                  <div class="ir-bar">
                    <b>{groups[i]}</b>
                    <div>
                      <i
                        style={{
                          width: (100 * g.hits.length) / (g.total || 1) + "%",
                        }}
                      />
                    </div>
                    <span>
                      {g.hits.length} / {g.total} 段
                    </span>
                  </div>
                ))}
                <p>
                  按来源号 ZT、JP 分组。合著、同刊材料也在组内。请查作者和原段。
                </p>
                {this.button("回到对读", () => this.set({ tab: 0 }))}
              </section>
            )}
          </>
        )}
      </div>
    );
  }
  private restore(o: Observation) {
    this.v.group = o.group;
    this.apply(o.query, o.method);
    const idx = this.shown.map((i, k) =>
      Math.max(
        0,
        this.results[i].hits.findIndex((x) => x.item.id === o.ids[k]),
      ),
    );
    this.set({
      tab: 0,
      idx: this.v.group === 2 ? 0 : idx[0],
      other: this.v.group === 2 ? idx[0] : idx[1] || 0,
    });
  }
  private async transfer(file?: File) {
    if (this.io) return;
    this.io = true;
    const version = state.version;
    try {
      const stamp = await scopeStamp(state.docs);
      if (file) {
        if (file.size > 1024 * 1024) throw Error();
        const data = JSON.parse(await file.text());
        if (version !== state.version) throw Error();
        const rows = unpack(data, stamp, this.resolve);
        if (this.notes.length + rows.length > 100) throw Error();
        this.pos.book = this.notes.length;
        this.notes.push(...rows);
        this.msg = "已追加 " + rows.length + " 条，可按记录回读。";
      } else if (version === state.version)
        saveFile("D29-notes.json", {
          format: "week03/comparison/1",
          stamp,
          rounds: this.notes,
        });
    } catch {
      this.msg = "材料、笔记或容量不符，保留原记录。";
    } finally {
      this.io = false;
      this.paint();
    }
  }
  private notebook() {
    const obs = this.obs,
      notes = this.notes,
      i = choiceIndex(this.pos.book, notes.length),
      o = notes[i];
    return (
      <div>
        <small>
          记录当前条件 · {methods[obs.method]} ·{" "}
          {this.mark(obs.query || "空查询", [], 16)}
        </small>
        <p>
          {obs.ids.map((id, i) => (
            <span>
              {i ? " / " : ""}
              {this.mark(id || "空组", [], 20)}
            </span>
          ))}
        </p>
        <textarea
          aria-label="比较笔记"
          rows={2}
          placeholder="哪些意思可以对读？哪些还不能互译？"
          maxLength={300}
          value={this.draftNote}
          onInput={(e) => {
            this.draftNote = val(e);
            this.paint();
          }}
        />
        <div class="fs-line">
          <button
            disabled={!obs.query || !obs.note || notes.length >= 100}
            onClick={() => {
              this.pos.book = notes.length;
              notes.push(obs);
              this.draftNote = "";
              this.msg = "";
              this.paint();
            }}
          >
            保存本轮
          </button>
          <button disabled={!notes.length} onClick={() => this.transfer()}>
            导出
          </button>
          <input
            hidden
            type="file"
            accept=".json"
            aria-label="读回笔记"
            onChange={(e) => {
              const el = e.target as HTMLInputElement;
              if (el.files?.length) this.transfer(el.files[0]);
              el.value = "";
            }}
          />
          {this.button("读回", () =>
            this.element
              .querySelector<HTMLInputElement>("input[type=file]")
              .click(),
          )}
        </div>
        {o ? (
          <section>
            <div class="fs-between">
              {this.button("按记录回读", () => this.restore(o))}
              {this.pager("book", notes.length, "条")}
            </div>
            {this.read(o.note, "note" + i, 44)}
          </section>
        ) : (
          <p>可记录空组。换库或刷新前先导出，读回时核对当前语料和片段。</p>
        )}
      </div>
    );
  }
  private photo(x: any, alt: string) {
    if (this.failed.has(x.image))
      return <span role="alert">图像未载入 · {x.id}</span>;
    return (
      <a
        href={x.image}
        target="_blank"
        rel="noreferrer"
        aria-label={"放大 " + alt}
      >
        <img
          src={x.image}
          key={x.image}
          alt={alt}
          onError={() => {
            this.failed.add(x.image);
            this.paint();
          }}
        />
      </a>
    );
  }
  private lookup(x: any) {
    const d = this.docs.find((d) => d.id === x.id);
    return d ? this.source(d, "出处与转录") : <span>定位待查</span>;
  }
  private pageSelect() {
    return this.select(
      "页影",
      this.bundle.pages.items.map((x) => x.title),
      this.v.photo,
      (i) => {
        if (this.n === 2) {
          const m = this.bundle;
          const rows = ranked(
            m.pages.items,
            m.text_queries[this.v.query].vector,
            512,
            cosine,
          );
          this.set({
            photo: i,
            rank: Math.max(
              0,
              rows.findIndex((r) => r.item === m.pages.items[i]),
            ),
          });
        } else {
          if (this.v.photo !== i) this.changeModel();
          this.set({ photo: i });
        }
      },
    );
  }
  private captions() {
    const { tab, photo, desc } = this.v,
      items = this.bundle.pages.items,
      x = items[photo];
    const data = tables(items, this.samples, this.query, tokenize),
      t = data[desc],
      row = t.rows[photo];
    if (tab === 1)
      return (
        <div>
          <div class="fs-line">
            {this.pageSelect()}
            {this.select(
              "文字来源",
              data.map((x) => x.name),
              desc,
              (i) => this.set({ desc: i }),
            )}
          </div>
          <div class="ir-split">
            <div class="ir-print">
              {this.photo(x, x.title)}
              <small>{this.pageLabel(x)} · 点图放大</small>
            </div>
            <section>
              <small>
                {row.sample
                  ? row.sample.response.model + " · 保存例"
                  : desc === 0
                    ? "OCR 工作转录"
                    : desc === 1
                      ? "人工描述"
                      : "缺少描述"}
              </small>
              {this.read(row.text || "没有这份文字。", "desc", 64)}
              <div class="fs-between">
                {this.lookup(x)}
                {row.sample &&
                  this.button("导出原记录", () =>
                    saveFile("D30-sample.json", row.sample),
                  )}
              </div>
            </section>
          </div>
          <p>核对文字方向、题名和颜色。哪一处写漏了，哪一处写错了？</p>
        </div>
      );
    return (
      <div>
        {this.queryBar()}
        {!t.words.length ? (
          <p role="alert">没有可检索的词。输入“黄色”试试。</p>
        ) : (
          <>
            <small>
              {this.typed.trim() !== this.query ? "待检索 · " : ""}当前查「
              {this.mark(this.query, [], 18)}」 · 任一词命中即计一页
            </small>
            {tab === 0 ? (
              <div class="ir-split">
                <div class="ir-print">
                  {this.photo(x, x.title)}
                  {this.pageSelect()}
                </div>
                <div class="ir-list">
                  <div class="fs-between">
                    <b>同页的四种文字</b>
                    <small>命中页 / 有文字</small>
                  </div>
                  {data.map((d, i) => {
                    const r = d.rows[photo];
                    return (
                      <button
                        aria-pressed={String(i === desc)}
                        onClick={() => this.set({ desc: i })}
                      >
                        <b>{d.name}</b>
                        <span>
                          {r.text
                            ? r.found.length
                              ? "本页命中"
                              : "本页未中"
                            : "缺记录"}
                        </span>
                        <span>
                          {d.hits.length} / {d.available}
                        </span>
                      </button>
                    );
                  })}
                  <div class="fs-between">
                    <small>模型用保存例</small>
                    {this.button("核对所选文字", () => this.set({ tab: 1 }))}
                  </div>
                </div>
              </div>
            ) : (
              <section>
                {this.select(
                  "派生文字",
                  data.map((x) => x.name),
                  desc,
                  (i) => this.set({ desc: i }),
                )}
                <small>查询分词去重 · 按命中的不同词数降序</small>
                {this.read(t.words.join(" / "), "terms", 36)}
                {t.hits.length ? (
                  <>
                    {this.select(
                      "命中页",
                      [
                        "查看命中页",
                        ...t.hits.map(
                          (h) => h.item.title + " · " + h.found.length + " 词",
                        ),
                      ],
                      1 + t.hits.findIndex((h) => h.index === photo),
                      (i) => {
                        if (i) {
                          this.changeModel();
                          this.set({ photo: t.hits[i - 1].index });
                        }
                      },
                    )}
                    {row.found.length ? (
                      <>
                        <p>{this.mark(row.text, row.found, 46)}</p>
                        {this.button("核图", () => this.set({ tab: 1 }))}
                      </>
                    ) : (
                      <p>当前页未中。选一条结果看命中处。</p>
                    )}
                  </>
                ) : (
                  <p>此路没有命中。回到页影，检查特征是否写进文字。</p>
                )}
              </section>
            )}
          </>
        )}
      </div>
    );
  }
  private neighbors() {
    const ku = this.n === 3,
      { open, tab, off, block, query, rank } = this.v;
    const set = ku ? this.bundle.kuzushi : this.bundle.pages;
    const ask = ku ? set.items[block] : this.bundle.text_queries[query],
      width = ku ? 768 : 512;
    const rows = ranked(
        set.items,
        off ? null : ask.vector,
        width,
        cosine,
        ku ? ask.id : undefined,
      ),
      curr = rows[rank],
      b = curr?.item;
    const picker = ku
      ? this.select(
          "查询图块",
          set.items.map((x) => "训练行 " + x.row_index),
          block,
          (i) => this.set({ block: i, rank: 0, open: 0 }),
        )
      : this.select(
          "文字查询",
          this.bundle.text_queries.map((x) => x.text),
          query,
          (i) => this.set({ query: i, rank: 0 }),
        );
    const order = this.select(
      "近邻名次",
      rows.map((x, i) => "第 " + (i + 1) + " 名 · " + fix(x.score)),
      rank,
      (i) => this.set({ rank: i, open: 0 }),
    );
    const status = (
      <small>
        预存特征 · {ku ? "Shikiji" : "CLIP"} {width} 维 · 现排 {rows.length}{" "}
        {ku ? "块，已排除自身" : "幅"}
      </small>
    );
    if (tab === 1 && ku) {
      const page = choiceIndex(
        this.pos.tiles,
        Math.ceil(set.items.length / 12),
      );
      return (
        <div>
          <div class="fs-between">
            <b>选一块作查询</b>
            {this.pager("tiles", Math.ceil(set.items.length / 12), "组")}
          </div>
          <div class="ir-tiles">
            {set.items.slice(page * 12, page * 12 + 12).map((tile, i) => (
              <button
                aria-pressed={String(tile === ask)}
                onClick={() =>
                  this.set({ block: page * 12 + i, tab: 0, open: 0, rank: 0 })
                }
              >
                <img src={tile.image} alt="训练集图块" />
                {tile.row_index}
              </button>
            ))}
          </div>
          <p>数字是训练集行号。观察笔画的转折和连写。</p>
        </div>
      );
    }
    if (tab === 2)
      return (
        <div>
          <div class="fs-between">
            {status}
            {this.button(
              off ? "恢复向量" : "模拟缺向量",
              () => this.set({ off: +!off }),
              !!off,
            )}
          </div>
          {curr ? (
            <section>
              <div class="fs-line">
                {picker}
                {order}
              </div>
              <div class="ir-math">
                <b>
                  {ku ? "图块" : "英文"} · {width} 维
                </b>
                <span>×</span>
                <b>
                  {ku ? "近邻" : "页影"} · {width} 维
                </b>
              </div>
              <p>两向量各除以自己的长度，再将对应坐标相乘、求和。</p>
              <div class="fs-between">
                <strong>cos θ = {fix(curr.score)}</strong>
                {this.pager("dim", width, "维")}
              </div>
              <p>
                本维原值　{fix(ask.vector[this.pos.dim || 0])} ×{" "}
                {fix(b.vector[this.pos.dim || 0])}
              </p>
            </section>
          ) : (
            <section>
              <h2>缺向量，停止排名</h2>
              <p>缺失的向量没有余弦值。恢复后再算。</p>
            </section>
          )}
          <small>
            {ku
              ? "取分类头之前的特征。标签不参与计算。"
              : "配套编码器分别处理图文。每幅图只用一个向量。"}
          </small>
        </div>
      );
    if (!curr)
      return (
        <div>
          <p>没有可比较的向量，未生成名次。</p>
          {this.button("检查向量", () => this.set({ tab: 2 }))}
        </div>
      );
    if (tab === 3)
      return (
        <div>
          <div class="fs-line">
            {picker}
            {order}
          </div>
          {ku ? (
            <section>
              <b>東京大学史料編纂所くずし字データ</b>
              <a href={ask.source_url} rel="noreferrer" target="_blank">
                {set.dataset} ↗
              </a>
              <p>
                train · 查询行 {ask.row_index}（{ask.label}）与第 {rank + 1}{" "}
                名行 {b.row_index}（{b.label}）
              </p>
              <small>{ask.license} · 8 处各取 6 块</small>
              {this.read(
                "数据版 " +
                  set.dataset_revision +
                  " / " +
                  set.model +
                  " / 模型版 " +
                  set.revision +
                  " / " +
                  set.preprocess +
                  " / " +
                  set.runtime,
                "ku",
                58,
              )}
              <a href={set.upstream_demo} target="_blank" rel="noreferrer">
                原演示项目 ↗
              </a>
            </section>
          ) : (
            <section>
              <div class="fs-between">
                <b>{b.title}</b>
                {this.lookup(b)}
              </div>
              <p>{ask.prompt}</p>
              <small>{set.model}</small>
              {this.read(
                "模型版 " +
                  set.revision +
                  " / " +
                  set.preprocessing +
                  " / " +
                  set.computed_at,
                "clip",
                68,
              )}
              <p>页面检索用整页向量。若要定位小字，需另查页内区域。</p>
            </section>
          )}
        </div>
      );
    if (ku)
      return (
        <div>
          <div class="fs-line">
            {picker}
            {order}
          </div>
          <div class="fs-between">
            {status}
            {this.button(
              open ? "盖住标签" : "揭开标签",
              () => this.set({ open: +!open }),
              !!open,
            )}
          </div>
          <div class="ir-twins">
            {[ask, b].map((t, j) => (
              <section>
                <small>{j ? "第 " + (rank + 1) + " 名" : "查询图块"}</small>
                {this.photo(t, "训练行 " + t.row_index)}
                <b>
                  {open ? t.label + " · " + t.unicode : "行 " + t.row_index}
                </b>
              </section>
            ))}
          </div>
          <h2>
            {!open
              ? "看笔画，像同一个字吗？"
              : ask.label === b.label
                ? "标签相同。再换一名试试。"
                : "标签不同。哪些笔画让它们看起来相似？"}
          </h2>
        </div>
      );
    if (tab === 1) {
      const pinned = this.bundle.pages.items[this.v.photo];
      return (
        <div>
          <div class="fs-line">
            {this.pageSelect()}
            {this.lookup(pinned)}
          </div>
          <div class="ir-split">
            <div class="ir-print">
              {this.photo(pinned, pinned.title)}
              <small>固定一幅图，比较四次名次</small>
            </div>
            <div class="ir-list">
              {this.bundle.text_queries.map((q, i) => {
                const list = ranked(set.items, q.vector, 512, cosine),
                  j = list.findIndex((r) => r.item === pinned);
                return (
                  <button
                    onClick={() => this.set({ query: i, rank: Math.max(j, 0) })}
                    aria-pressed={String(i === query)}
                  >
                    <span>{q.text}</span>
                    <b>{j < 0 ? "缺向量" : "第 " + (j + 1) + " 名"}</b>
                  </button>
                );
              })}
              {this.button("看所选排名", () =>
                this.set({
                  tab: 0,
                  rank: Math.max(
                    0,
                    rows.findIndex((r) => r.item === pinned),
                  ),
                }),
              )}
            </div>
          </div>
        </div>
      );
    }
    return (
      <div>
        <div class="fs-line">
          {picker}
          {order}
        </div>
        <small>实际编码 · {ask.prompt}</small>
        <div class="ir-split">
          <div class="ir-print">
            {this.photo(b, b.title)}
            <small>{this.pageLabel(b)} · 点图放大</small>
          </div>
          <section>
            {status}
            <h2>{b.title}</h2>
            <div class="ir-order">
              {rows.map((r, i) => (
                <button
                  aria-label={"第 " + (i + 1) + " 名 " + r.item.title}
                  aria-pressed={String(rank === i)}
                  onClick={() => this.set({ rank: i })}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <div class="fs-between">
              <b>余弦 {fix(curr.score)}</b>
              {this.lookup(b)}
            </div>
            <p>图上能找到查询所说的特征吗？</p>
          </section>
        </div>
      </div>
    );
  }
  private async runModel() {
    const config = getModelConfig(),
      question = this.prompt.trim(),
      ids = this.task.ids;
    const chosen = this.n === 1 ? this.bundle.pages.items[this.v.photo] : null;
    const docs = ids.map((id) => this.docs.find((d) => d.id === id));
    if (config.mode !== "local" || !question || docs.some((x) => !x)) {
      this.msg = "须选本机模型，备齐问题和随课材料。";
      this.paint();
      return;
    }
    this.cancel();
    const turn = this.cursor;
    const controller = (this.jobController = new AbortController()),
      signal = controller.signal;
    this.reply = null;
    this.msg = "";
    this.paint();
    try {
      let messages;
      if (chosen) {
        const res = await fetch(chosen.image, { signal });
        if (!res.ok) throw Error();
        const blob = await res.blob();
        const url = await new Promise<string>((ok, no) => {
          const r = new FileReader();
          r.onload = () => ok(String(r.result));
          r.onerror = no;
          r.readAsDataURL(blob);
        });
        if (turn !== this.cursor) return;
        messages = [
          {
            role: "user",
            content: [
              { type: "text", text: question },
              { type: "image_url", image_url: { url } },
            ],
          },
        ];
      } else messages = evidenceMessages(question, docs);
      const r = await generate(messages, { config, signal });
      if (turn !== this.cursor) return;
      if (typeof r.text !== "string" || !r.text.trim()) throw Error();
      this.reply = {
        question,
        image_id: chosen?.id,
        image: chosen?.image,
        context_ids: ids,
        model: config.localModel,
        at: new Date().toISOString(),
        response: {
          text: r.text,
          model: r.model || config.localModel,
          seconds: r.seconds,
        },
        citation_check: chosen ? undefined : citationCheck(r.text, ids),
      };
      this.modelTab = 2;
      delete this.pos.freshQ;
      delete this.pos.freshA;
    } catch {
      if (turn === this.cursor)
        this.msg = "本机未返回可用结果。请查连接或读保存例。";
    } finally {
      if (turn === this.cursor) {
        this.jobController = null;
        this.paint();
      }
    }
  }
  private model() {
    if (!this.task) return <p>模型任务未载入。可回到材料。</p>;
    const { photo, example } = this.v,
      chosen = this.n ? this.bundle.pages.items[photo] : null;
    const list = this.samples.filter(
      (x) => !chosen || x.image_id === chosen.id,
    );
    const shown = this.modelTab === 0 ? list[example] : this.reply;
    const ids = this.task.ids;
    const d = this.docs.find(
      (d) => d.id === (chosen ? chosen.id : ids[this.pos.input || 0]),
    );
    const missing = shown?.citation_check?.unknown_ids || [];
    return (
      <div>
        <div class="fs-line">
          {["保存例", "本机重跑", "本次返回"].map((s, i) =>
            this.button(
              s,
              () => {
                this.modelTab = i;
                this.set();
              },
              i === this.modelTab,
            ),
          )}
        </div>
        {chosen ? (
          <div class="fs-line">
            {this.pageSelect()}
            {this.lookup(chosen)}
          </div>
        ) : (
          d && (
            <div class="fs-between">
              {this.source(d, d.id)}
              {this.pager("input", ids.length, "条")}
            </div>
          )
        )}
        {this.modelTab === 1 ? (
          <section>
            <small>
              仅本机 · 发送问题及
              {chosen ? "所选一幅随课页影" : "固定三条随课节录"}
              ，不发送笔记与追加材料。
            </small>
            <textarea
              rows={5}
              disabled={!!this.jobController}
              aria-label="重跑问题"
              value={this.prompt}
              onInput={(e) => {
                this.prompt = val(e);
                this.paint();
              }}
            />
            <div class="fs-line">
              {this.button("模型设置", openModelSettings)}
              <button
                disabled={!!this.jobController || !this.prompt.trim()}
                onClick={() => this.runModel()}
              >
                本机运行
              </button>
            </div>
          </section>
        ) : shown ? (
          <section>
            {this.modelTab === 0 ? (
              this.select(
                "保存回答",
                list.map((x) => x.response.model),
                example,
                (i) => this.set({ example: i }),
              )
            ) : (
              <b>本次 · {shown.response.model}</b>
            )}
            {this.read(
              shown.question,
              this.modelTab === 0 ? "question" : "freshQ",
              38,
            )}
            {this.read(
              shown.response.text,
              this.modelTab === 0 ? "answer" : "freshA",
              54,
            )}
            <div class="fs-between">
              <small>
                {missing.length
                  ? "输入外编号 " + missing.join("、")
                  : chosen
                    ? "描述须核图"
                    : "逐一核对所引片段"}
              </small>
              {this.button("导出记录", () =>
                saveFile(this.code + "-answer.json", shown),
              )}
            </div>
          </section>
        ) : (
          <p>本次尚无回答。保存例与新答分开。</p>
        )}
        {this.jobController &&
          this.button("取消等待", () => {
            this.cancel();
            this.msg = "已取消等待。";
            this.paint();
          })}
      </div>
    );
  }
  view() {
    const { tab } = this.v;
    return (
      <div class="fs ir">
        <div class="fs-line fs-tabs">
          {tabs[this.n].map((s, i) =>
            this.button(
              s,
              () => {
                if (i === 1 && this.n === 2 && !this.v.off) {
                  const m = this.bundle,
                    rows =
                      m &&
                      ranked(
                        m.pages.items,
                        m.text_queries[this.v.query].vector,
                        512,
                        cosine,
                      );
                  if (rows?.[this.v.rank])
                    this.v.photo = m.pages.items.indexOf(
                      rows[this.v.rank].item,
                    );
                }
                this.set({ tab: i });
              },
              i === tab,
            ),
          )}
        </div>
        <div key={this.code + tab} class="fs-center">
          {this.n && !this.bundle ? (
            <p>等待随课图像与特征。</p>
          ) : tab === 3 && this.n < 2 ? (
            this.model()
          ) : !this.n ? (
            this.compareView()
          ) : this.n === 1 ? (
            this.captions()
          ) : (
            this.neighbors()
          )}
          {(this.msg || this.flash) && (
            <p class="ir-alert" role="status">
              {this.msg || this.flash}
            </p>
          )}
        </div>
        {this.glossary()}
        {this.modal()}
      </div>
    );
  }
}
