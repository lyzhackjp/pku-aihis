/* 第七周测试原型第二批页面：D17—D24、D26、D28、D29 与概念表（v5 五块）。
 * 依赖 deck-core.js（window.Deck）、week07-core.js（window.W7）、week07-labs.js（window.W7L）。 */
(() => {
  'use strict';
  const { esc, store, pageById, pageLink, download, flowShell, rerender, register } = window.Deck;
  const W = window.W7, { PackLab, seg, f2, cbdbPerson, arr, ERRTYPES } = window.W7L;
  const P = () => W.Pack.get();
  const gate = (el, needs) => rerender(el, W.packGate(needs));
  const pct = (n) => (n * 100).toFixed(2) + '%';
  const strip = (s) => String(s || '').replace(/[\s　]/g, '');
  const hl = (text, words, cls = 'mk') => { let h = esc(text); for (const w of [...new Set(words)].filter(Boolean).sort((a, b) => b.length - a.length)) h = h.split(esc(w)).join(`<mark class="${cls}">${esc(w)}</mark>`); return h; };

  /* ================= D22 约束解码 ================= */
  const CANDS = [['1085', 0.31], ['1067', 0.22], ['"不詳"', 0.18], ['null', 0.12], ['1000', 0.09], ['"未見"', 0.08]];
  class ConstrainLab extends PackLab {
    get key() { return 'w7-d22'; }
    defaults() { return { nul: false, step: 0 }; }
    render() {
      const page = pageById('D22'); const nul = this.s.nul === true || this.s.nul === 'true';
      const ok = (c) => /^\d+$/.test(c) || (nul && c === 'null');
      const kept = CANDS.filter(([c]) => ok(c)), z = kept.reduce((s, [, p]) => s + p, 0);
      const best = kept.sort((a, b) => b[1] - a[1])[0];
      rerender(this, flowShell(page, [
        { title: '已生成的前缀', why: '模型逐个词元生成。', body: `<pre class="code">{"name": "王珪", …, "death_year": <span class="caret">▌</span></pre><p class="sub">原文若没有卒年，此处该写什么？</p>` },
        { title: 'schema 此处的要求', why: '把 schema 编成状态机。', body: `<label><input type="checkbox" data-k="nul" ${nul ? 'checked' : ''}> 允许 null</label>
          <svg viewBox="0 0 300 150" class="fsm"><g class="st"><circle cx="30" cy="40" r="18"/><text x="30" y="44">起</text></g><g class="st"><circle cx="150" cy="40" r="22"/><text x="150" y="44">数字</text></g><g class="st"><circle cx="270" cy="40" r="18"/><text x="270" y="44">终</text></g><line x1="48" y1="40" x2="128" y2="40"/><line x1="172" y1="40" x2="252" y2="40"/><text x="88" y="32" class="sm">0—9</text>
          ${nul ? '<g class="st on"><rect x="105" y="100" width="90" height="30"/><text x="150" y="120">n→u→l→l</text></g><line x1="44" y1="54" x2="105" y2="110"/><line x1="195" y1="110" x2="258" y2="54"/>' : '<text x="150" y="118" class="sm">（不允许 null：这条路径不存在）</text>'}</svg>` },
        { title: '候选词元：保留与屏蔽', why: '不合法的词元概率置零，其余重新归一。', body: `<table class="steps"><tr><th>候选</th><th>原概率</th><th>处理</th></tr>${CANDS.map(([c, p]) => `<tr class="${ok(c) ? '' : 'bad'}"><td class="mono">${esc(c)}</td><td>${p.toFixed(2)}</td><td>${ok(c) ? '保留 → ' + (p / z).toFixed(2) : '屏蔽'}</td></tr>`).join('')}</table><p class="sub">候选与概率为教学构造（示意），不是模型的真实分布；真实运行结果见 ${pageLink('D23')}。</p>` },
        { title: '能写出的值', why: '保证格式，不保证内容。', body: `<p class="big-num mono">${esc(best[0])}</p><p>${nul ? '“原文未见”有了合法写法 null。' : '<b>不允许 null 时，“原文未见”没有合法写法</b>，只能写一个整数。'}</p>
          <p class="lab-quote">“Structured outputs guarantee schema-compliant responses through constrained decoding”<br><span class="sub">结构化输出通过约束解码保证回复符合 schema。——Anthropic, “Structured outputs”（同页列出拒答、达到长度上限等例外）</span></p>
          <p class="lab-quote">“For example, the model may still make mistakes within the values of the JSON object (e.g., getting a step wrong in a mathematical equation).”<br><span class="sub">例如，模型仍可能在 JSON 对象的值上出错（比如数学算式里有一步算错）。——OpenAI, 2024-08-06, Limitations and restrictions（2026-10-28 原页核对）</span></p>
          <details><summary>争议：格式约束与推理</summary><p class="lab-quote">“Surprisingly, we observe a significant decline in LLMs reasoning abilities under format restrictions.”<br><span class="sub">出乎意料的是，我们观察到格式限制下大模型的推理能力显著下降。——Tam et al., arXiv:2408.02442v3（讲义所引 EMNLP 版作 “LLMs'”，待核）</span></p><p>.txt 撰文反驳，按其做法重跑后结构化输出略好（GSM8K 0.78 对 0.77）。做法：需要推理的判断先用自然语言写理由，再填表。</p></details>` },
      ], { active: 3 }));
    }
  }
  register('constrain-lab', ConstrainLab);

  /* ================= D23 A／B 实跑回放 ================= */
  const A_TRUTH = { birth_year: '原文未见（据“年六十七”可推为 1019）', death_year: '“八年……五月，卒於位”，元丰八年（1085）', '參知政事': '“熙寧三年，拜參知政事”（1070／1071）', '尚書左僕射兼門下侍郎': '元丰五年（1082）', '右補闕': '曾祖永的官，非王珪', '學士承旨': '神宗即位（1067）' };
  function rules(persons, text) {
    const out = []; const ageM = text.match(/年(六十七|[一二三四五六七八九十]+)/);
    for (const p of persons || []) {
      const off = p.offices || [];
      if (p.death_year != null) off.forEach((o) => { if (o.year != null && o.year > p.death_year) out.push([p.name, `任官 ${o.title} ${o.year} 晚于卒年 ${p.death_year}`]); });
      if (p.birth_year != null && p.death_year != null && ageM && p.name === '王珪' && p.death_year - p.birth_year + 1 !== 67) out.push([p.name, `生卒 ${p.birth_year}—${p.death_year} 与原文“年六十七”不合（应差 66）`]);
      if (p.birth_year != null) off.forEach((o) => { if (o.year != null && o.year < p.birth_year + 15) out.push([p.name, `任官 ${o.title} ${o.year} 在生年 ${p.birth_year} 后不到 15 年`]); });
      if (p.birth_year === 0 || p.death_year === 0) out.push([p.name, '年份为 0：用不可能的值充当“没有”']);
      const ys = off.map((o) => o.year).filter((y) => y != null); const same = ys.filter((y, i) => ys.indexOf(y) !== i);
      if (same.length >= 3) out.push([p.name, `${same.length + 1} 项任官同为 ${same[0]} 年：年份疑为填充`]);
    }
    return out;
  }
  window.W7L.rules = rules;
  class ReplayLab extends PackLab {
    get key() { return 'w7-d23'; }
    defaults() { return { v: 'A', pick: '', ty: 'all' }; }
    render() {
      const p = P(), page = pageById('D23');
      const tabs = seg('v', [['A', 'A 型（人物卡片，全部必填）'], ['F', '不加约束对照'], ['B', 'B 型（证据表式）'], ['R', '史学规则校验'], ['L', '现场运行：接入模型']], this.s.v);
      if (this.s.v === 'L') return rerender(this, `<div class="ev-bar">${tabs}</div><p class="sub">左侧四个标签是讲义 4.2 的实跑回放；本标签在课堂现场重新抽取：可接云端 API、本机 Ollama／LM Studio，或在浏览器内运行 Qwen3、GLiNER 与 LangExtract。输入可选材料包中的同一段原文，也可选同学用“材料导入”带来的材料。</p>
        <live-extract key="d23" input="songshi"><p class="warn">现场运行需要经本机服务打开课件（双击“启动第七周演示.command”）；直接打开 HTML 文件时，浏览器不允许载入模型模块。</p></live-extract>`);
      if (!p?.teach) return rerender(this, `<div class="ev-bar">${tabs}</div><p class="note-box">前四个标签是讲义 4.2 实跑记录的回放，需要本机材料包；第五个标签“现场运行”不需要，可以直接用。</p>` + W.packGate('讲义 4.2 的 A／B 抽取记录（教学文件夹原件）与王珪传选段'));
      const E = p.teach.extract, text = p.teach.inputs.songshi_wanggui_excerpt;
      const key = { A: 'songshi_wanggui_excerpt__A', F: 'songshi_wanggui_excerpt__A-free', B: 'songshi_wanggui_excerpt__B', R: 'songshi_wanggui_excerpt__A' }[this.s.v]; const R = E[key];
      const meta = `<p class="sub">${esc(R.model_file)} · llama-cpp-python ${esc(R.llama_cpp_python)} · 温度 ${R.temperature} · ${R.constrained_decoding ? 'JSON Schema 约束解码' : '不加约束'} · ${esc(R.run_at)} · ${R.seconds} 秒 · ${R.usage.completion_tokens} 词元 · finish_reason=${esc(R.finish_reason)}${R.parse_error ? ' · <span class="warn">原始回复非合法 JSON</span>' : ''}</p>`;
      let right = '';
      if (this.s.v === 'A' || this.s.v === 'F') {
        right = (R.parsed.persons || []).map((per) => `<table class="steps"><tr><th colspan="3">${esc(per.name)}</th></tr>
          <tr><td>aliases</td><td>${esc((per.aliases || []).join('、') || '—')}</td><td class="sub">原文：字禹玉；封岐國公；諡文恭；时称“三旨相公”</td></tr>
          ${['native_place', 'birth_year', 'death_year'].map((k) => `<tr class="${per.name === '王珪' && A_TRUTH[k] ? 'bad' : ''}"><td>${k}</td><td class="mono">${esc(String(per[k]))}</td><td class="sub">${per.name === '王珪' ? esc(A_TRUTH[k] || '') : ''}</td></tr>`).join('')}
          ${(per.offices || []).map((o) => `<tr class="${A_TRUTH[o.title] ? 'bad' : ''}"><td>${esc(o.title)}</td><td class="mono">${esc(String(o.year))}</td><td class="sub">${esc(A_TRUTH[o.title] || '')}</td></tr>`).join('')}</table>`).join('');
      } else if (this.s.v === 'B') {
        const ms = R.recovered.mentions; const types = [...new Set(ms.map((m) => m.entity_type))];
        const sel = ms.filter((m) => this.s.ty === 'all' || m.entity_type === this.s.ty);
        const flags = (m) => [!text.includes(m.evidence) ? '证据不在原文' : '', /或/.test(m.refers_to || '') && m.basis === '原文直接记载' ? '推测却标直接记载' : '', /^今/.test(m.refers_to || '') ? '以今地名作规范值' : '', m.surface.length >= 4 && m.entity_type === '人物' ? '边界或类型可疑' : ''].filter(Boolean);
        right = `<p>${esc(R.recovered_note)}：容错读出 ${ms.length} 条 mention，events ${R.recovered.events.length} 条；basis 分布：${esc(JSON.stringify(ms.reduce((a, m) => (a[m.basis] = (a[m.basis] || 0) + 1, a), {})))}</p>${seg('ty', [['all', '全部'], ...types.map((t) => [t, t])], this.s.ty)}
          <table class="steps"><tr><th>surface</th><th>类型</th><th>refers_to</th><th>自动检查</th></tr>${sel.map((m) => { const f = flags(m); return `<tr class="${f.length ? 'bad' : ''}" data-set="pick:${esc(m.evidence)}"><td>${esc(m.surface)}</td><td>${esc(m.entity_type)}</td><td>${esc(m.refers_to ?? 'null')}</td><td class="sub">${esc(f.join('；'))}</td></tr>`; }).join('')}</table>`;
      } else {
        const vs = rules(E.songshi_wanggui_excerpt__A.parsed.persons, text), vf = rules(E['songshi_wanggui_excerpt__A-free'].parsed.persons, text);
        right = `<p>三条史学规则，在页面上对两份输出实时检查：任官年不晚于卒年；生卒与“年六十七”相合；任官不早于生年后 15 年；另查年份为 0、大量同年。</p>
          <h4>A 型（约束解码）：${vs.length} 处违规</h4><ul class="warn">${vs.map(([n, m]) => `<li>${esc(n)}：${esc(m)}</li>`).join('')}</ul>
          <h4>不加约束对照：${vf.length} 处违规</h4><ul class="warn">${vf.map(([n, m]) => `<li>${esc(n)}：${esc(m)}</li>`).join('')}</ul>
          <p class="sub">规则能拦住一部分错误（如生年 1000、王琪 0／0）；参知政事 1053 这类“合乎规则的错年份”拦不住，仍要回原文。重试可能让模型“改到能通过为止”。页内规则为自写，不调用 Instructor。</p>`;
      }
      const lhl = this.s.v === 'B' && this.s.pick ? hl(text, [this.s.pick]) : hl(text, ['熙寧三年，拜參知政事', '年六十七', '八年', '曾祖永，事太宗為右補闕', '五年，正三省官名，拜尚書左僕射兼門下侍郎']);
      rerender(this, `<div class="ev-bar">${tabs}</div>${meta}
        <div class="runpage"><div class="runsrc"><p class="sub">输入：王珪传选段（${text.length} 字，维基文库录文）</p><pre class="srcbox small-src">${lhl}</pre>
          <details><summary>运行设置与提示</summary><pre class="code small-src">${esc(R.system)}\n\n${esc(R.user.slice(0, 400))}……</pre></details>
          <p class="note-box small">A 型生年“1000”在不加约束时成了 null——是 schema 逼出来的；可任官年份不加约束照样是编的。B 型给了“推定”“原文未见”与 null，模型却 76 条全标“原文直接记载”，并在 4096 词元处截断。</p>
          <label class="field">练习（2 分钟）：A 型 schema 哪几个字段应当允许 null，哪几个应当再加一栏“依据”？<textarea data-k="ex" rows="2">${esc(this.s.ex || '')}</textarea></label></div>
        <div class="runlist">${right}</div></div>`);
    }
  }
  register('replay-lab', ReplayLab);

  /* ================= D24 两种日文输入 ================= */
  const D24_ROWS = ['細川民部少輔', '鷹司前關白', '一條', '畠山尾州', '大内左京大夫', '九州大樹'];
  class JaInputsLab extends PackLab {
    get key() { return 'w7-d24'; }
    defaults() { return { ukiyo: false }; }
    render() {
      const p = P(), page = pageById('D24'); if (!p?.teach) return gate(this, '『大日本史料』第 1 页两种输入的 B 型抽取记录（教学文件夹原件）');
      const E = p.teach.extract, ref = E['dnsr_9-1_p1_reference__B'], ocr = E['dnsr_9-1_p1_ndlocr__B'];
      const find = (R, w) => (R.parsed.mentions || []).filter((m) => (m.surface || '').includes(w) || (w === '一條' && /^一條/.test(m.surface || '')) || (w === '九州大樹' && m.surface === '大樹'));
      const cell = (R, w) => { const ms = find(R, w); if (!ms.length) return '<td class="dim">（未抽出）</td>'; return `<td>${ms.slice(0, 2).map((m) => `${esc(m.surface)} → <b>${esc(m.refers_to ?? 'null')}</b> <span class="sub">${esc(m.entity_type)}</span>`).join('<br>')}</td>`; };
      const ev = (R) => (R.parsed.events || []).filter((e) => /九州大樹|入洛/.test((e.evidence || '') + (e.what || ''))).slice(0, 3);
      const U = E.ukiyo_toyokuni3_reference__B;
      rerender(this, flowShell(page, [
        { title: '两种输入', why: '同一模型、同一 B 型 schema。', body: `<p><b>参照转录</b>（保留编者括注）：${ref.seconds} 秒，${ref.finish_reason}</p><p><b>NDLOCR-Lite 识读</b>（括注缺失）：${ocr.seconds} 秒，${ocr.finish_reason}</p><details><summary>两份输入原文</summary><pre class="srcbox small-src">${esc(p.teach.inputs['dnsr_9-1_p1_reference'])}</pre><pre class="srcbox small-src">${esc(p.teach.inputs['dnsr_9-1_p1_ndlocr'])}</pre></details>` },
        { title: '抽取出的称呼与所指', why: '按原文称呼逐行对照两份输出（surface → refers_to）。', body: `<table class="steps"><tr><th>原文称呼</th><th>参照转录</th><th>OCR</th></tr>${D24_ROWS.map((w) => `<tr><td>${esc(w)}</td>${cell(ref, w)}${cell(ocr, w)}</tr>`).join('')}</table>` },
        { title: '对照编者括注', why: '链接对了的，原文旁都有编者括注。', body: `<table class="steps"><tr><th>称呼</th><th>编者括注</th></tr>${[['細川民部少輔', '高國'], ['鷹司前關白父子', '政平・兼輔'], ['一條', '冬良'], ['畠山尾州', '尚順'], ['大内左京大夫', '義興'], ['九州大樹', '（无）']].map(([a, b]) => `<tr class="${b === '（无）' ? 'bad' : ''}"><td>${a}</td><td>${b}</td></tr>`).join('')}</table>
          <p><b>“入洛”一事</b></p><p class="sub">参照转录：${ev(ref).map((e) => esc(e.who + '：' + e.what)).join('；') || '—'}</p><p class="sub">OCR：${ev(ocr).map((e) => esc(e.who + '：' + e.what)).join('；') || '—'}</p>` },
        { title: '结论', why: '抽取的质量取决于输入里保留了多少前人的判断。', body: `<p class="note-box">模型在这里主要是在<b>抄写</b>编者九十多年前的判断：有括注的链对，无括注的“九州大樹”认不出（“九州”含义两说，未决问题 U-01）。识读丢掉括注，判断就跟着消失；错位的一行还会把事记到别人名下。</p>
          <button class="small" data-set="ukiyo:${this.s.ukiyo ? '' : '1'}">${this.s.ukiyo ? '收起' : '展开'}『浮世絵類考』豐國条的 B 型结果</button>
          ${this.s.ukiyo ? `<p class="sub">${U.seconds} 秒，${esc(U.finish_reason)}（截断）；容错读出 mention ${U.recovered.mentions.length} 条、event ${U.recovered.events.length} 条。</p><table class="steps">${U.recovered.mentions.filter((m) => m.entity_type === '人物').slice(0, 14).map((m) => `<tr><td>${esc(m.surface)}</td><td>${esc(m.refers_to ?? 'null')}</td></tr>`).join('')}</table>` : ''}` },
      ], { active: 3 }));
    }
  }
  register('ja-inputs-lab', JaInputsLab);

  /* ================= D26 清洗 ================= */
  const D26_VALUES = ['開封', '开封', '開封府', '禹玉', '禹玉 ', '1071', '熙寧三年', '熙寧3年', '國貞（1840）', '國貞（1850）', '成都華陽', '成都华阳'];
  const T2S = { 開: '开', 華: '华', 陽: '阳', 寧: '宁', 國: '国', 貞: '贞' };
  class CleanLab extends PackLab {
    get key() { return 'w7-d26'; }
    defaults() { return { keyfn: 'ts', dec: {} }; }
    render() {
      const page = pageById('D26');
      const K = { space: (v) => v.trim(), ts: (v) => [...v.trim()].map((c) => T2S[c] || c).join(''), suffix: (v) => [...v.trim()].map((c) => T2S[c] || c).join('').replace(/[府州县]$/, '').replace(/（.*）/, '') }[this.s.keyfn];
      const groups = {}; D26_VALUES.forEach((v) => (groups[K(v)] = groups[K(v)] || []).push(v));
      const G = Object.entries(groups).filter(([, v]) => v.length > 1);
      const norm = (v) => { const g = G.find(([, vs]) => vs.includes(v)); if (!g) return v.trim(); const d = this.s.dec[g[0]]; return d === 'merge' ? g[1][0].trim() : v.trim(); };
      rerender(this, flowShell(page, [
        { title: '原值列', why: '一个字也不动。', body: `<table class="steps">${D26_VALUES.map((v) => `<tr><td class="mono">“${esc(v)}”</td></tr>`).join('')}</table>` },
        { title: '按写法聚类', why: '聚类键决定什么算“看起来相同”。', body: seg('keyfn', [['space', '去空格'], ['ts', '＋繁简'], ['suffix', '＋去府州县与括注']], this.s.keyfn) + G.map(([k, vs]) => `<div class="pcard"><b class="mono">${esc(k)}</b>：${vs.map((v) => `“${esc(v)}”`).join('、')}</div>`).join('') + '<p class="sub">繁简为页内小表（教学用）。“1071／熙寧三年”这类不同写法聚类找不出，要靠换算（D14）。</p>' },
        { title: '人工确认', why: '按下“全部合并”之前，先问是不是同一个对象。', body: G.map(([k, vs]) => `<div class="pcard"><b class="mono">${esc(k)}</b> ${seg('dec_' + k, [['merge', '合并'], ['keep', '不合并']], this.s.dec[k] || '')}${/國貞|国贞/.test(k) ? '<p class="warn small">“國貞”在 1844 年前后指不同的人（三世豊国、四世豊国）。</p>' : ''}${/開封|开封/.test(k) && this.s.keyfn === 'suffix' ? '<p class="warn small">“開封”与“開封府”可能是县与府两级。</p>' : ''}</div>`).join('') },
        { title: '规范值列', why: '清洗只在规范值一栏进行，出错还能从原值恢复。', body: `<table class="steps"><tr><th>原值</th><th>规范值</th></tr>${D26_VALUES.map((v) => `<tr class="${norm(v) !== v ? 'on' : ''}"><td class="mono">“${esc(v)}”</td><td class="mono">“${esc(norm(v))}”</td></tr>`).join('')}</table><button class="small" data-set="dec:{}">撤销全部决定</button>` },
      ], { active: 2 }));
    }
    set(k, v) { if (k.startsWith('dec_')) { this.s.dec[k.slice(4)] = v; this.save(); return; } if (k === 'dec') { this.s.dec = {}; this.save(); return; } super.set(k, v); }
  }
  register('clean-lab', CleanLab);

  /* ================= D28 对勘实践 ================= */
  class PracticeLab extends PackLab {
    get key() { return 'w7-d28'; }
    defaults() { return { mat: 'songshi', tab: 'ev', t0: 0, marks: {}, conf: {} }; }
    init() {
      this.addEventListener('change', (e) => { const t = e.target; if (t.dataset.m != null) { this.s.marks[this.s.mat + '|' + t.dataset.m] = t.value; this.save(); } if (t.dataset.cf != null) { this.s.conf[this.s.mat + '|' + t.dataset.cf] = t.value; this.save(); } });
      this.timer = setInterval(() => { const n = this.querySelector('.clock'); if (n && this.s.t0) n.textContent = this.clock(); }, 1000);
    }
    disconnectedCallback() { clearInterval(this.timer); }
    clock() { const left = Math.max(0, 15 * 60 - Math.floor((Date.now() - this.s.t0) / 1000)); return `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`; }
    items() {
      const p = P(); if (!p?.teach) return [];
      if (this.s.mat === 'songshi') { const A = p.teach.extract.songshi_wanggui_excerpt__A.parsed.persons, B = p.teach.extract.songshi_wanggui_excerpt__B.recovered.mentions;
        return [...A.flatMap((x) => [`A｜${x.name}｜生 ${x.birth_year}｜卒 ${x.death_year}`, ...x.offices.map((o) => `A｜${x.name}｜${o.title} ${o.year}`)]), ...B.map((m) => `B｜${m.entity_type}｜${m.surface} → ${m.refers_to ?? 'null'}`)]; }
      return p.teach.extract['dnsr_9-1_p1_reference__B'].parsed.mentions.map((m) => `B｜${m.entity_type}｜${m.surface} → ${m.refers_to ?? 'null'}`);
    }
    render() {
      const p = P(), page = pageById('D28'); if (!p?.teach) return gate(this, '王珪传 A／B 抽取记录、『大日本史料』第 1 页 B 型抽取（教学文件夹原件）');
      const its = this.items(), mk = (i) => this.s.marks[this.s.mat + '|' + i] || '';
      const marked = its.map((t, i) => [t, mk(i)]).filter(([, m]) => m);
      const conf = marked.filter(([, m]) => m === '时地冲突' || m === '链接错');
      const report = () => `# 对勘实践记录（${this.s.mat === 'songshi' ? '甲：王珪传' : '乙：大日本史料第 1 页'}）\n\n## 证据表\n\n${W.Evidence.csv(W.Evidence.rows(this.s.mat === 'songshi' ? 'songshi' : 'dnsr')).replace('﻿', '')}\n\n## 错误标记\n\n${marked.map(([t, m]) => `- ${t}：${m}`).join('\n')}\n\n## 真伪\n\n${conf.map(([t]) => `- ${t}：${this.s.conf[this.s.mat + '|' + its.indexOf(t)] || '未判'}`).join('\n')}\n`;
      let pane = '';
      if (this.s.tab === 'ev') pane = `<evidence-table material="${this.s.mat === 'songshi' ? 'songshi' : 'dnsr'}" compact></evidence-table>`;
      if (this.s.tab === 'err') pane = `<div class="runpage"><div class="runsrc"><pre class="srcbox small-src">${esc(this.s.mat === 'songshi' ? p.teach.inputs.songshi_wanggui_excerpt : p.teach.reference['dnsr_9-1_p1_reference'])}</pre></div><div class="runlist"><table class="steps">${its.map((t, i) => `<tr class="${mk(i) ? 'bad' : ''}"><td class="small">${esc(t)}</td><td><select data-m="${i}"><option value="">—</option>${ERRTYPES.map((e) => `<option ${mk(i) === e ? 'selected' : ''}>${e}</option>`).join('')}</select></td></tr>`).join('')}</table></div></div>`;
      if (this.s.tab === 'tf') pane = conf.length ? `<table class="steps"><tr><th>条目</th><th>真伪</th></tr>${conf.map(([t]) => { const i = its.indexOf(t); return `<tr><td>${esc(t)}</td><td><select data-cf="${i}"><option value="">—</option>${['真冲突：回原文', '伪冲突：注明换算或称呼'].map((x) => `<option ${this.s.conf[this.s.mat + '|' + i] === x ? 'selected' : ''}>${x}</option>`).join('')}</select></td></tr>`; }).join('')}</table>` : '<p class="sub">在“标错误”中标为“时地冲突”或“链接错”的条目会列在这里。</p>';
      rerender(this, `<div class="ev-bar">${seg('mat', [['songshi', '甲：王珪传＋A／B 型输出'], ['dnsr', '乙：大日本史料第 1 页＋B 型输出']], this.s.mat)}　<button class="small" data-set="t0:${Date.now()}">${this.s.t0 ? '重新计时' : '开始计时'}</button> <span class="clock big-num">${this.s.t0 ? this.clock() : '15:00'}</span>　<button class="small" data-dl>导出记录</button></div>
        <div class="tabs">${seg('tab', [['ev', '① 填证据表（五条）'], ['err', `② 标错误（已标 ${marked.length}）`], ['tf', `③ 分真伪（${conf.length}）`]], this.s.tab)}</div>
        <div class="practice-grid"><div class="through-pane">${pane}</div><aside class="errref"><b>错误类型</b><ul>${ERRTYPES.map((e) => `<li>${e}</li>`).join('')}</ul><p class="sub">开场例子：网页抓取工具把唐代王珪的字“叔玠”写成“叔珠”，又漏掉王安石的封爵“舒國公”——“让模型读一下网页再告诉我”，本身就是一次抽取。</p></aside></div>`);
      this.querySelector('[data-dl]').onclick = () => download(`对勘实践_${this.s.mat}.md`, report());
    }
  }
  register('practice-lab', PracticeLab);

  /* ================= D29 结语 ================= */
  class HeroEnd7 extends HTMLElement {
    connectedCallback() {
      this.innerHTML = `<div class="hero-lab"><p class="hero-title">表中的一行，凭什么可以代替史料中的那句话？</p>
        <div class="hero-path">${[['拆得开', '断言与证据分开存放', 'D05'], ['认得准', '名字认作一个确定的人', 'D12'], ['对得上', '年号换算、地名带年代、同现与在场分开', 'D18'], ['查得回', '每一格回到原文的某一页', 'D25']].map(([a, b, p]) => `<a href="#${p}"><b>${a}</b><small>${b}</small><small class="sub">反例：${p}</small></a>`).join('')}</div>
        <p class="hero-lead">机器能很快地给出候选、填好格式；这四个条件，没有一个会因为模型更强而自动满足。</p>
        <p class="sub">第八周：同一张人物表，画成社会网络、放上历史地图、排成时间线——那时的错误节点，往往就来自今天的某一格。</p></div>`;
    }
  }
  register('hero-end7', HeroEnd7);

  /* ================= D31 概念表（v5 五块） ================= */
  class ConceptTable7 extends HTMLElement {
    connectedCallback() { this.q = ''; this.sel = null; this.addEventListener('input', (e) => { if (e.target.dataset.q != null) { this.q = e.target.value; this.render(); } }); this.addEventListener('click', (e) => { const b = e.target.closest('[data-term]'); if (b) { this.sel = b.dataset.term; this.render(); this.querySelector('.ccard.on')?.scrollIntoView({ block: 'start' }); } }); this.render(); }
    render() {
      const g = window.Deck.DATA.glossary; const q = this.q.toLowerCase();
      const match = (t) => !q || [t.term, t.en, t.definition, ...Object.values(t.fields), ...t.paragraphs].join(' ').toLowerCase().includes(q);
      const card = (t) => `<article class="ccard ${this.sel === t.term ? 'on' : ''}" id="c-${esc(t.term)}"><header><h3>${esc(t.term)}</h3><span class="sub">${esc(t.fields.alias || t.en)}｜${esc(t.fields.where || '')}</span></header>
        <div class="c5"><div><b>① 定义</b><p class="cdef">${esc(t.definition || '')}</p><p class="sub">它解决什么问题：${esc(t.fields.problem || '')}</p></div>
        <div><b>② 机制${t.formulaHtml ? '与公式' : ''}</b>${t.formulaHtml ? `<div class="formula">${t.formulaHtml}</div>` : ''}<details><summary>讲解</summary>${t.paragraphs.map((x) => `<p>${esc(x)}</p>`).join('')}</details></div>
        <div><b>③ 本讲例子</b><p>${esc(t.fields.classroom || '')}</p>${t.first_slide ? `<p>${pageLink(t.first_slide, '到 ' + t.first_slide + ' 动手看')}</p>` : ''}</div>
        <div><b>④ 易混处</b><p>${esc(t.fields.confusion || '')}</p></div>
        <div><b>⑤ 对历史研究的意义</b><p>${esc(t.fields.history || '')}</p></div></div></article>`;
      rerender(this, `<div class="glossary"><aside><input data-q placeholder="搜索中文、英文、释义" value="${esc(this.q)}">${g.categories.map((c) => `<h4>${esc(c.label)}</h4>${c.terms.filter(match).map((t) => `<button class="${this.sel === t.term ? 'sel' : ''}" data-term="${esc(t.term)}">${esc(t.term)}</button>`).join('')}`).join('')}</aside>
        <div class="glossary-main">${g.intro && !q ? `<p class="note-box">${esc(g.intro)}</p>` : ''}${g.categories.map((c) => { const ts = c.terms.filter(match); return ts.length ? `<h2>${esc(c.label)}</h2>${ts.map(card).join('')}` : ''; }).join('') || '<p class="note-box">没有找到匹配的概念。</p>'}
        ${g.previous?.length && !q ? `<h2>前几周已讲</h2><ul class="previous">${g.previous.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div></div>`);
    }
  }
  register('concept-table7', ConceptTable7);
})();
