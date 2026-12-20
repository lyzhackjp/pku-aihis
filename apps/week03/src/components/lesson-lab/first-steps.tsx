// 候选，未经教师确认。第三周导入及第一节前四页。
import { h, Fragment, forceUpdate } from "@stencil/core";
import { Doc, state } from "../../lib/store";
import {
  sourceLocation,
  sourceWebURL,
  localOriginalURL,
} from "../../lib/provenance";
import {
  tokenize,
  chunks,
  parseStopwords,
  filterStopwords,
  tfidfForTerm,
} from "../../lib/math";
import {
  bag,
  choiceIndex,
  difference,
  evidence,
  slices,
} from "../../lib/first-steps";

const words = [
  [
    "候选",
    "检索先圈出可能有关的片段。",
    "命中“宗教”只说明查到了这个词。还要看它出现在谁的话里，前后是否有条件或反问。",
  ],
  [
    "上下文",
    "本次交给模型阅读的文字。",
    "一次检索可以命中多条。只把其中一段的前半句送入模型，模型就读不到同段后面的限制。",
  ],
  [
    "OCR",
    "把页影中的字识别成可检索的文字。",
    "识别时可能漏字或串行。回看字形、版面和标点，分别保存初读与校订记录。",
  ],
  [
    "页序",
    "从文件的第一页开始数，封面也占一页。",
    "PDF 页序用于找图，原书页码用于核对版本与引文。核过这一页，也不能把差数套到整卷。",
  ],
  [
    "码点",
    "Unicode 为字符分配的编号。",
    "屏幕上的一个字形可以由多个码点组成。比较字符位置时要说明计数单位。本组从 0 起数，右端不计入。",
  ],
  [
    "OpenCC",
    "按所选字词规则转写繁简体。",
    "本页用 cn 与 tw 两套规则生成检索副本。转换可能依赖上下文，不能据转换结果倒推原刊字形，也不能据此统一日文旧字。",
  ],
  [
    "停用词",
    "本次计数时选择略去的词项。",
    "词项须与表内项目完整相等才删去。删去“不”可能掩盖否定，换成双字切分后也未必还能单独命中它。",
  ],
  [
    "重叠",
    "相邻两块共同保留的原文长度。",
    "块长 60，重叠 20，第二块从 40 起。重复部分可以补回被切断的句子，也会使同一段话多次参与检索。",
  ],
  [
    "词袋",
    "按词表逐项计数，舍去词序。",
    "同一词表下，两段话即使前后次序颠倒，计数也可能相同。独热向量只标出所选词的位置，不记录它出现的次数。",
  ],
  [
    "文档频率",
    "全库中含这个词的记录数，记作 df。",
    "这里一条片段算一篇文档。同一条中出现六次，词频为六，文档频率只增加一。用全部记录数 N 和 df 计算逆文档频率。",
  ],
];
const sections = ["导入", "1.1", "1.2", "1.2", "1.3"];
const tabs = [
  ["截句与下文", "全讲路线"],
  ["页影与转录", "出处表单", "JSON"],
  ["对照", "改输入"],
  ["分词", "区间图", "块文", "改输入"],
  ["词表", "计数", "全库权重", "原始数据"],
];
const example = "ＡＢＣ　cafe\u0301　①　學問与學術";
const rules = ["NFC", "NFKC", "繁转简", "简转繁"];
const label = [
  "规范等价形式可合成，保留全角字母。",
  "兼容形式也折叠，注意全角字母和圈号。",
  "OpenCC · tw → cn，另存简体副本。",
  "OpenCC · cn → tw，另存繁体副本。",
];
const display = (v: unknown) => (v == null || v === "" ? "待核" : String(v));
const visible = (s: string) => s.replace(/\r/g, "␍").replace(/\n/g, "↵");
const pick = (e: Event) => (e.target as HTMLInputElement).value;

export class FirstSteps {
  private page: number;
  protected pos: Record<string, number> = {};
  private brief = -1;
  private term = 0;
  private inspect: Doc;
  private dialog: HTMLDialogElement;
  private draft: string | null = null;
  private stops = "不、的、の、は";
  private converted = "";
  private job = 0;
  private status = "";
  private failImage = "";
  private version = -1;
  private bags: Record<string, number>[] = [];
  private saved = {
    tab: 0,
    doc: 0,
    expanded: 0,
    rule: 0,
    sample: 0,
    mode: 0,
    drop: 0,
    size: 60,
    overlap: 20,
    word: 0,
  };
  constructor(
    private host: HTMLElement,
    private id: string,
    private lexicon: {words:string[][];sections:string[];start:number;pages?:string[]} = { words, sections, start: 0 },
  ) {
    this.page = lexicon.pages ? lexicon.pages.indexOf(id) : Number(id.slice(1)) - this.lexicon.start;
    this.term = this.page * 2;
    if (this.lexicon.start) return;
    try {
      const v = JSON.parse(sessionStorage.getItem(this.key) || "{}");
      const bounds = {
        tab: tabs[this.page].length,
        doc: state.docs.length,
        expanded: 2,
        rule: 4,
        sample: 2,
        mode: 3,
        drop: 2,
        size: 301,
        overlap: 51,
        word: 14,
      };
      for (const k of Object.keys(bounds))
        if (k in v) this.saved[k] = choiceIndex(v[k], bounds[k]);
      if (this.saved.size < 60 || this.saved.size % 20) this.saved.size = 60;
      if (this.saved.overlap % 10) this.saved.overlap = 20;
    } catch {}
    if (this.page === 2) this.convert();
  }
  private get key() {
    return "week03:reading:1:" + this.id;
  }
  private get doc() {
    return state.docs[this.saved.doc] || state.docs[0];
  }
  private get input() {
    return (
      this.draft ??
      (this.page === 2 && !this.saved.sample ? example : this.doc.text)
    );
  }
  protected paint = () => forceUpdate(this.host);
  private update(changes: Partial<typeof this.saved> = {}, reset = true) {
    Object.assign(this.saved, changes);
    if (reset) this.pos = {};
    // Never persist imported material, free input or a pointer into a modified corpus.
    const v = { ...this.saved };
    if (state.version) {
      v.doc = 0;
      v.word = 0;
    }
    if (this.draft !== null || this.customStops) v.drop = 0;
    try {
      sessionStorage.setItem(this.key, JSON.stringify(v));
    } catch {}
    this.paint();
  }
  resetCorpus() {
    this.dialog?.close();
    this.inspect = null;
    this.draft = null;
    this.edits = null;
    this.failImage = "";
    if (this.lexicon.start) return;
    this.update({ doc: 0, word: 0 });
    if (this.page === 2) this.convert();
  }
  protected button(name: string, fn: () => void, pressed?: boolean) {
    return (
      <button
        type="button"
        aria-pressed={pressed === undefined ? undefined : String(pressed)}
        onClick={fn}
      >
        {name}
      </button>
    );
  }
  protected remember?(): void;
  protected pager(key: string, n: number, unit = "段") {
    if (n <= 1) return null;
    const i = choiceIndex(this.pos[key], n);
    const go = (step: number) => {
      this.pos[key] = (i + step + n) % n;
      this.remember?.();
      this.paint();
    };
    return (
      <div class="fs-turn">
        <button aria-label={"上一" + unit} onClick={() => go(-1)}>
          ←
        </button>
        <span>
          {i + 1} / {n} {unit}
        </span>
        <button aria-label={"下一" + unit} onClick={() => go(1)}>
          →
        </button>
      </div>
    );
  }
  protected read(
    text: string,
    key: string,
    limit = 54,
    render?: (s: string, i: number) => any,
  ) {
    const parts = slices(visible(text), limit),
      i = choiceIndex(this.pos[key], parts.length);
    return (
      <div class="fs-reading">
        <p class="fs-text">
          {render ? render(parts[i], i * limit) : parts[i] || "无正文"}
        </p>
        {this.pager(key, parts.length)}
      </div>
    );
  }
  protected location(d: Doc) {
    return sourceLocation(d);
  }
  protected open(d?: Doc) {
    this.inspect = d;
    if (!d) this.term = this.brief < 0 ? 2 * this.page : this.brief;
    this.pos.source = 0;
    this.pos.detail = 0;
    this.paint();
    this.dialog.showModal();
  }
  protected source(d = this.doc, name = "查原文") {
    return this.button(name, () => this.open(d));
  }
  private picture(d: Doc) {
    if (
      !/^assets\/images\/[\w-]+\.(png|jpg|jpeg)$/i.test(d.image || "") ||
      this.failImage === d.image
    )
      return (
        <div class="fs-empty">
          {d.image ? "页影无法载入" : "本条未附页影"}
          <p>按出处查原件，字形留待核对。</p>
        </div>
      );
    return (
      <a class="fs-image" href={d.image} target="_blank" rel="noreferrer">
        <img
          key={d.image}
          src={d.image}
          alt={d.title + "页影"}
          onError={() => {
            this.failImage = d.image;
            this.paint();
          }}
        />
        <span>放大页影 ↗</span>
      </a>
    );
  }
  private link(d: Doc) {
    const remote = sourceWebURL(d),
      local = localOriginalURL(d, location.hostname);
    return (
      <div class="fs-line">
        {remote && (
          <a href={remote} target="_blank" rel="noreferrer">
            来源网页 ↗
          </a>
        )}
        {local && (
          <a href={local} target="_blank" rel="noreferrer">
            本机原件 ↗
          </a>
        )}
      </div>
    );
  }
  private chooser() {
    const sample = this.page === 2 && !this.saved.sample;
    return (
      <div class="fs-line fs-doc">
        <select
          aria-label="选择片段"
          ref={(el) => {
            if (el) el.value = sample ? "-1" : String(this.saved.doc);
          }}
          onChange={(e) => {
            const i = Number(pick(e));
            this.draft = null;
            this.edits = null;
            this.failImage = "";
            this.update({ doc: Math.max(i, 0), sample: +(i >= 0), word: 0 });
            if (this.page === 2) this.convert();
          }}
        >
          {this.page === 2 && (
            <option value="-1">教学构造 · 全角与组合字符</option>
          )}
          {state.docs.map((d, i) => (
            <option value={String(i)}>
              {d.id}　{d.title}
            </option>
          ))}
        </select>
        {!sample && this.source()}
        {this.draft !== null && <strong>试改稿</strong>}
      </div>
    );
  }
  protected glossary() {
    const {words} = this.lexicon;
    const k = 2 * this.page,
      w = words[this.brief];
    return (
      <aside class="fs-lex">
        <div class="fs-line">
          {[k, k + 1].map((i) =>
            this.button(
              words[i][0],
              () => {
                this.brief = this.brief === i ? -1 : i;
                this.paint();
              },
              this.brief === i,
            ),
          )}
          {this.button("概念表", () => {
            this.open();
          })}
        </div>
        <div class="fs-help" aria-live="polite">
          <span>{w ? w[1] : "点词看简释，再点收起"}</span>
          {w && this.button("读词条", () => this.open())}
        </div>
      </aside>
    );
  }
  protected modal() {
    const {words,sections,start} = this.lexicon;
    const d = this.inspect,
      slot = Math.floor(this.term / 2),
      n = this.lexicon.pages ? Number(this.lexicon.pages[slot].slice(1)) : start + slot,
      word = words[this.term];
    const detail = d
      ? [
          d.author || "作者待核",
          d.title,
          d.id,
          this.location(d),
          d.status,
        ].join(" · ")
      : "";
    return (
      <dialog
        class="fs-dialog"
        ref={(el) => (this.dialog = el)}
        aria-label={d ? "原文回查" : "概念表"}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            this.dialog.close();
          }
        }}
      >
        <div class="fs-between">
          <strong>
            {d ? "原文回查 · 工作转录" : start === 29 ? "概念表 · 第三周 D29–D32" : start === 24 ? "概念表 · 第三周 D24–D28" : this.lexicon.pages ? "概念表 · 第三周 D15–D23" : start === 10 ? "概念表 · 第三周 D10–D14" : start ? "概念表 · 第三周 D05–D09" : "概念表 · 第三周 D00–D04"}
          </strong>
          <button autoFocus onClick={() => this.dialog.close()}>
            返回 Esc
          </button>
        </div>
        {d ? (
          <div key="source">
            {this.read(detail, "detail", 56)}
            <div class="fs-pair">
              {this.picture(d)}
              {this.read(d.text, "source", 64)}
            </div>
            {this.link(d)}
          </div>
        ) : (
          <div key="terms" class="fs-entry">
            <select
              aria-label="切换词条"
              ref={(el) => {
                if (el) el.value = String(this.term);
              }}
              onChange={(e) => {
                this.term = +pick(e);
                this.paint();
              }}
            >
              {words.map((v, i) => (
                <option value={String(i)}>{v[0]}</option>
              ))}
            </select>
            <h2>{word[0]}</h2>
            <strong>{word[1]}</strong>
            <p>{word[2]}</p>
            <a href={"#D" + String(n).padStart(2, "0")} onClick={() => this.dialog.close()}>
              本组初见 D{String(n).padStart(2, "0")} · 教案 {sections[slot]} →
            </a>
          </div>
        )}
      </dialog>
    );
  }
  private intro() {
    const d = state.docs.find(
      (x) => x.id === "ZT14-p0165-01" && x.source_id === "ZT14",
    );
    const full = !!this.saved.expanded,
      quote = d && evidence(d.text, full);
    if (this.saved.tab)
      return (
        <div class="fs-route">
          {[
            "整理原页与转录",
            "给片段排序",
            "选入上下文",
            "追查工具记录",
            "回到史料判断",
          ].map((v, i) => (
            <a href={"#" + ["D01", "D07", "D13", "D24", "D28"][i]}>
              <span>{["D01", "D07", "D13", "D24", "D28"][i]}</span>
              {v} ↗
            </a>
          ))}
        </div>
      );
    if (!quote)
      return (
        <div class="fs-empty">
          本例所需的《佛學演講》首段已不在当前库。刷新可恢复课堂库，追加材料请先自行留存。
        </div>
      );
    return (
      <div class="fs-quote">
        <div class="fs-between">
          <h2>章太炎赞成把有信仰都算作宗教吗？</h2>
          <div class="fs-line">
            {this.button(
              "只读前半句",
              () => this.update({ expanded: 0 }),
              !full,
            )}
            {this.button("读到句末", () => this.update({ expanded: 1 }), full)}
          </div>
        </div>
        <div class="fs-pair">
          <section>
            <small>01　候选 · 《佛學演講》</small>
            <div class="fs-line">
              {d.id}　{this.source(d)}
            </div>
            <small>02　选入的上下文</small>
            <p class="fs-text">
              {quote.lead}
              {full ? <mark>{quote.rest}</mark> : "…"}
            </p>
          </section>
          <section class="fs-decision">
            <small>03　回答 · 教学构造</small>
            <h2>
              {full
                ? "他在追问这个界说会把什么也算进去。"
                : "只见“假如”，还看不到后果。"}
            </h2>
            <p>
              {full
                ? "照此推下去，几乎各种学问都得算作宗教。这个假设不能当作他认可的定义。"
                : "先保留判断。把条件句截在这里，会不会把假设读成作者的主张？"}
            </p>
          </section>
        </div>
      </div>
    );
  }
  private record() {
    const d = this.doc;
    if (!this.saved.tab)
      return (
        <div class="fs-pair fs-original">
          {this.picture(d)}
          <section>
            <small>工作转录 · {d.author || "作者待核"}</small>
            {this.read(d.text, "record", 52)}
            <p class="fs-note">
              {sourceLocation(d)} · {d.status}
            </p>
          </section>
        </div>
      );
    const raw: Record<string, any> = {
      ...d,
      vector: d.vector ? d.vector.length + " 维" : undefined,
    };
    const labels = {
      id: "片段编号",
      source_id: "来源编号",
      title: "题名",
      author: "作者",
      pdf_page: "PDF 页序",
      printed_page: "原书页码",
      locator: "定位",
      year: "记录年份",
      date_note: "版本与日期",
      status: "核对状态",
      text_role: "文字身份",
      ocr_engine: "识别方式",
      source_file: "原件",
      image: "页影",
      image_note: "图注",
      selection: "节录范围",
      authors: "作者表",
      editors: "编者",
      utterance_date: "言说时间",
      publication_date: "刊载时间",
      edition_date: "版本时间",
      vector: "向量维数",
      text: "工作转录",
    };
    const keys = [
      ...new Set([
        "pdf_page",
        "printed_page",
        "utterance_date",
        "publication_date",
        ...Object.keys(raw),
      ]),
    ].filter((k) => k !== "vector" || raw[k]);
    const i = choiceIndex(this.pos.field, keys.length),
      k = keys[i];
    const value = raw[k],
      text =
        this.saved.tab === 2
          ? value === undefined
            ? "本记录未提供此字段"
            : JSON.stringify({ [k]: value })
          : display(value);
    return (
      <div class="fs-fields">
        <div class="fs-line">
          <select
            aria-label="选择字段"
            ref={(el) => {
              if (el) el.value = String(i);
            }}
            onChange={(e) => {
              this.pos.field = +pick(e);
              this.pos.value = 0;
              this.paint();
            }}
          >
            {keys.map((key, j) => (
              <option value={String(j)}>
                {labels[key] || key} · {key}
              </option>
            ))}
          </select>
        </div>
        <div class="fs-pair">
          <section>
            <small>
              {this.saved.tab === 2 ? "JSON · 单字段节选" : "表单 · 只读"}
              {k === "vector" ? " · 仅示维数" : ""}
            </small>
            {this.read(text, "value", 68)}
          </section>
          <section class="fs-facts">
            {keys.slice(0, 4).map((key) => (
              <div>
                <span>{labels[key]}</span>
                <b>{display(d[key])}</b>
              </div>
            ))}
          </section>
        </div>
        {this.link(d)}
      </div>
    );
  }
  private async convert() {
    const serial = ++this.job,
      rule = this.saved.rule,
      input = this.input;
    this.converted = "";
    this.pos.diff = 0;
    this.status = input.trim()
      ? "正在生成副本…"
      : "输入为空。请在“改输入”中填写文字或恢复。";
    this.paint();
    if (!input.trim()) return;
    try {
      if (rule < 2)
        this.converted = input.normalize(rules[rule] as "NFC" | "NFKC");
      else {
        const mod = await import(
          new URL("assets/vendor/opencc-js/dist/esm/full.js", document.baseURI)
            .href
        );
        if (serial !== this.job) return;
        this.converted = mod.Converter(
          rule === 2 ? { from: "tw", to: "cn" } : { from: "cn", to: "tw" },
        )(input);
      }
      this.status = "";
    } catch {
      if (serial === this.job) this.status = "转换失败。可重试或切换为 NFC。";
    }
    this.paint();
  }
  private edits: string[] | null = null;
  private edit() {
    const norm = this.page === 2;
    this.edits ??= slices(this.input, 60);
    const i = choiceIndex(this.pos.edit, this.edits.length);
    return (
      <div class="fs-edit">
        <div class="fs-between">
          <h2>试改这份副本</h2>
          {this.button("恢复输入", () => {
            this.draft = null;
            this.edits = null;
            this.update();
            if (norm) this.convert();
          })}
        </div>
        <div class="fs-line">
          {this.pager("edit", this.edits.length, "段")}
          {this.button("清空全部", () => {
            this.draft = "";
            this.edits = null;
            this.update();
            if (norm) this.convert();
          })}
        </div>
        <textarea
          aria-label={norm ? "待规范化原文" : "待切分原文"}
          rows={4}
          value={this.edits[i]}
          onInput={(e) => {
            this.edits[i] = pick(e);
            this.draft = this.edits.join("");
            this.pos = { edit: i };
            this.update({}, false);
            if (norm) this.convert();
          }}
        />
        <p>
          {this.input.trim()
            ? Array.from(this.input).length + " 个码点"
            : "输入为空，请填写或恢复"}{" "}
          · 按段试改，刷新后恢复。长文可在{norm ? "对照" : "分词"}页分段读。
        </p>
        {this.button(norm ? "查看对照" : "查看分词", () =>
          this.update({ tab: 0 }, false),
        )}
      </div>
    );
  }
  private normalize() {
    if (this.saved.tab) return this.edit();
    const s = this.saved.rule;
    const { left, right, start, x, y, changed } = difference(
      this.input,
      this.converted,
    );
    const limit = 34,
      pages = Math.ceil(Math.max(left.length, right.length) / limit);
    const i = choiceIndex(this.pos.diff, pages),
      lo = i * limit;
    const side = (a: string[], end: number, name: string) => (
      <section>
        <small>
          {name} · {a.length} 码点
        </small>
        <p class="fs-text">
          {lo >= a.length
            ? "本段已结束"
            : a
                .slice(lo, lo + limit)
                .map((c, j) =>
                  (
                    left.length === right.length
                      ? left[lo + j] !== right[lo + j]
                      : j + lo >= start && j + lo < end
                  ) ? (
                    <mark>{visible(c)}</mark>
                  ) : (
                    visible(c)
                  ),
                )}
        </p>
        <p class="fs-note">
          {changed ? "变化范围 [" + start + ", " + end + ")" : "前后相同"}
        </p>
      </section>
    );
    return (
      <div class="fs-norm">
        <div class="fs-line">
          {rules.map((v, i) =>
            this.button(
              v,
              () => {
                this.update({ rule: i });
                this.convert();
              },
              i === s,
            ),
          )}
        </div>
        {this.status ? (
          <p role="alert">{this.status}</p>
        ) : (
          <>
            <div class="fs-pair">
              {side(left, x, "输入")}
              {side(right, y, "副本 · " + rules[s])}
            </div>
            <div class="fs-between">
              <p class="fs-note">
                {label[s]}
                {changed
                  ? left.length === right.length
                    ? " 高亮不同位置，区间右端不含。"
                    : " 标出首尾差异之间的整段，右端不含。"
                  : ""}
              </p>
              {this.pager("diff", pages)}
            </div>
          </>
        )}
      </div>
    );
  }
  private customStops = false;
  private segment() {
    const s = this.saved,
      a = Array.from(this.input);
    if (s.tab === 3) return this.edit();
    if (!this.input.trim())
      return <p role="alert">没有可切分的文字。请在“改输入”中恢复。</p>;
    if (s.tab === 0) {
      const list = parseStopwords(this.stops),
        raw = tokenize(this.input, ["char", "bigram", "word"][s.mode]);
      const f = filterStopwords(raw, list, !!s.drop);
      const total = Math.ceil(raw.length / 6),
        i = choiceIndex(this.pos.tokens, total);
      return (
        <div class="fs-segment">
          <div class="fs-line">
            {["单字", "连续双字", "按词切分"].map((v, j) =>
              this.button(v, () => this.update({ mode: j }), s.mode === j),
            )}
          </div>
          <div class="fs-pair">
            <section>
              <small>
                {this.draft === null ? "工作转录" : "试改稿"} · {a.length} 码点
              </small>
              {this.read(this.input, "input", 36)}
            </section>
            <section>
              <div class="fs-between">
                <b>
                  原 {raw.length} → 留 {f.kept.length} · 删 {f.removed.length}
                </b>
                {this.pager("tokens", total, "组")}
              </div>
              <div class="fs-tokens">
                {raw
                  .slice(i * 6, i * 6 + 6)
                  .map((t) =>
                    s.drop && list.has(t) ? <del>{t}</del> : <span>{t}</span>,
                  )}
                {!raw.length && "没有可用词项"}
              </div>
            </section>
          </div>
          <div class="fs-line fs-stop">
            <label>
              停用词表{" "}
              <input
                aria-label="停用词表"
                value={this.stops}
                onInput={(e) => {
                  this.stops = pick(e);
                  this.customStops = true;
                  this.update({}, false);
                }}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={!!s.drop}
                onChange={() => this.update({ drop: +!s.drop }, false)}
              />{" "}
              移除表内词
            </label>
          </div>
          <p class="fs-note">整项匹配，空格或顿号分隔。分块不删词。</p>
        </div>
      );
    }
    const pieces = chunks(this.input, s.size, s.overlap),
      j = choiceIndex(this.pos.block, pieces.length);
    const chunk = pieces[j],
      from = Math.max(0, Math.min(j - 1, pieces.length - 3));
    const range = (
      key: "size" | "overlap",
      name: string,
      min: number,
      max: number,
      step: number,
    ) => (
      <label>
        {name} {s[key]}{" "}
        <input
          aria-label={name}
          type="range"
          min={min}
          max={max}
          step={step}
          value={s[key]}
          onInput={(e) => this.update({ [key]: +pick(e) })}
        />
      </label>
    );
    return (
      <div class="fs-blocks">
        <div class="fs-line">
          {range("size", "块长", 60, 300, 20)}
          {range("overlap", "重叠", 0, 50, 10)}
        </div>
        <div class="fs-between">
          <b>
            步长 {s.size} − {s.overlap} = {s.size - s.overlap}
          </b>
          {this.pager("block", pieces.length, "块")}
        </div>
        {s.tab === 1 ? (
          <div class="fs-chart">
            {pieces.slice(from, from + 3).map((p, i) => (
              <button
                aria-pressed={from + i === j ? "true" : "false"}
                onClick={() => {
                  this.pos.block = from + i;
                  this.update({ tab: 2 }, false);
                }}
              >
                <span>
                  [{p.start}, {p.end})
                </span>
                <span class="fs-track">
                  <i
                    style={{
                      left: (100 * p.start) / a.length + "%",
                      width: (100 * (p.end - p.start)) / a.length + "%",
                    }}
                  >
                    <em
                      style={{
                        width:
                          (p.start
                            ? (100 * s.overlap) / (p.end - p.start)
                            : 0) + "%",
                      }}
                    />
                  </i>
                </span>
              </button>
            ))}
            <p class="fs-note">
              全文 {a.length} 码点 · 从 0 数，右端不含 ·
              橙色与上一块重复。选一条看块文。
            </p>
          </div>
        ) : (
          <section>
            <small>
              第 {j + 1} 块　[{chunk.start}, {chunk.end}) ·{" "}
              {this.draft === null
                ? sourceLocation(this.doc)
                : "试改稿，不能沿用原页偏移"}
            </small>
            {this.read(chunk.text, "chunk" + j, 58, (text, offset) =>
              Array.from(text).map((c, i) =>
                j && offset + i < s.overlap ? <mark>{c}</mark> : c,
              ),
            )}
          </section>
        )}
      </div>
    );
  }
  private weight() {
    if (this.version !== state.version) {
      this.bags = state.docs.map((d) => bag(tokenize(d.text, "word")));
      this.version = state.version;
    }
    const s = this.saved,
      terms = Array.from(
        new Set<string>(tokenize(this.doc.text, "word")),
      ).slice(0, 14);
    const index = choiceIndex(s.word, terms.length),
      term = terms[index];
    if (!terms.length) return <p role="alert">本条没有词项，请换片段。</p>;
    const docs = [
      this.doc,
      ...state.docs.filter((x) => x !== this.doc).slice(0, 2),
    ];
    const { df, n, idf, rows } = tfidfForTerm(state.docs, this.bags, term);
    const choose = (word: number) => this.update({ word });
    const counts = docs.map((d) => this.bags[state.docs.indexOf(d)][term] || 0);
    const i = choiceIndex(this.pos.hits, Math.ceil(rows.length / 3));
    return (
      <div class="fs-weight">
        <div class="fs-line">
          <select
            aria-label="选词"
            ref={(el) => {
              if (el) el.value = String(index);
            }}
            onChange={(e) => choose(+pick(e))}
          >
            {terms.map((t, j) => (
              <option value={String(j)}>
                {j + 1}　{t}
              </option>
            ))}
          </select>
          <span>
            {
              [
                "独热向量",
                "词袋 · 原始次数",
                "按词切分 · 未按篇幅归一",
                "计算记录 · JSON",
              ][s.tab]
            }
          </span>
        </div>
        {s.tab === 3 ? (
          <section>
            <div class="fs-between">
              <strong>选词与向量</strong>
              {this.pager("raw", rows.length, "条")}
            </div>
            {this.read(
              JSON.stringify({
                word: term,
                terms,
                one_hot: terms.map((_, j) => +(j === index)),
                documents: docs.map((d) => d.id),
                counts,
                n,
                df,
                idf,
              }),
              "vector",
              110,
            )}
            <small>命中记录 · 按得分排列</small>
            {this.read(
              JSON.stringify(rows[choiceIndex(this.pos.raw, rows.length)]),
              "hit" + (this.pos.raw || 0),
              90,
            )}
          </section>
        ) : s.tab === 0 ? (
          <div>
            <div class="fs-hot">
              {terms.map((t, j) => (
                <button
                  aria-pressed={j === index ? "true" : "false"}
                  onClick={() => choose(j)}
                >
                  <span>{t}</span>
                  <b>{+(j === index)}</b>
                </button>
              ))}
            </div>
            <p class="fs-note">
              取本条前 {terms.length} 个不同词项作词表。第 {index + 1} 格标
              1，换词看亮格移动。
            </p>
          </div>
        ) : s.tab === 1 ? (
          <div>
            {docs.map((d, j) => (
              <div class="fs-row">
                <button onClick={() => this.open(d)}>{d.id} ↗</button>
                <span class="fs-track">
                  <i
                    style={{
                      width: (100 * counts[j]) / Math.max(...counts, 1) + "%",
                    }}
                  />
                </span>
                <b>{counts[j]} 次</b>
              </div>
            ))}
            <p class="fs-note">
              点编号查原文。条宽按这 {docs.length} 条中的最大次数绘制。
            </p>
          </div>
        ) : (
          <div class="fs-score">
            <div class="fs-between">
              <strong>
                N = {n}　df = {df}
              </strong>
              {this.pager("hits", Math.ceil(rows.length / 3), "组")}
            </div>
            <p>
              IDF = ln((1 + {n}) / (1 + {df})) + 1 ≈ {idf.toFixed(3)}
            </p>
            {rows.slice(i * 3, i * 3 + 3).map((r) => (
              <div class="fs-row">
                <button
                  onClick={() =>
                    this.open(state.docs.find((d) => d.id === r.id))
                  }
                >
                  {r.id} ↗
                </button>
                <span>{r.tf} × IDF</span>
                <b>{r.value.toFixed(3)}</b>
              </div>
            ))}
            <p class="fs-note">
              每条得分 = 词频 × IDF。仅列命中，其余 {n - df} 条得 0 分。
            </p>
          </div>
        )}
      </div>
    );
  }
  view() {
    const p = this.page,
      t = this.saved.tab;
    return (
      <div class="fs">
        <div class="fs-between fs-tools">
          <div class="fs-line fs-tabs">
            {tabs[p].map((name, i) =>
              this.button(name, () => this.update({ tab: i }, false), i === t),
            )}
          </div>
          {p > 0 ? this.chooser() : <small>第三周　/　检索与证据</small>}
        </div>
        <div class="fs-center" key={this.id + "-" + t}>
          {[
            () => this.intro(),
            () => this.record(),
            () => this.normalize(),
            () => this.segment(),
            () => this.weight(),
          ][p]()}
        </div>
        {this.glossary()}
        {this.modal()}
      </div>
    );
  }
}
