/* 第十三周讲解页与贯穿页：D02 三条轴、D04 挑选、D05 史料数据、D09 训练层次、D10 有监督微调、D11 奖励、
   D14 演示⑨、D15 云端、D18 模型卡、D20 贯穿｜候选，未经教师确认｜2026-12-08
   数字取自 data/w13-data.js（scripts/build-data.py 从运行记录生成）；讲义里的表格与示例照讲义录入，标"据讲义"；
   页面里的判断规则、示例句为教学构造，逐处标出。贯穿记录存本浏览器（键 through），D02、D04、D05、D09、D11、D15、D18 与 D20 读写同一份记录。 */
(() => {
  'use strict';
  const { D, esc, tier, tabs, Lab, pct, num, bar, lineChart, store, download } = window.W13;
  const reg = (n, c) => window.Deck.register(n, c);
  const recNote = (list) => `<p class="sub w13-rec">依据：${(list || []).map((x) => `<code>${esc(x)}</code>`).join('、')}</p>`;
  const go = (id, label) => `<button class="w13-go" data-goto="${esc(id)}">${esc(label || id)} →</button>`;
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-goto]'); if (b && window.Deck.go) window.Deck.go(b.dataset.goto); else if (b) location.hash = '#' + b.dataset.goto; });

  /* ---------- 贯穿记录：各页共用 ---------- */
  const TKEY = 'through';
  const TDEF = { task: '', input: '', output: '', candidates: '', zeroshot: '', source: '', norm: '', tail: '', noise: '', unit: '', unitWhy: '', layer: '', verifiable: '', tool: '', where: '', unpublished: '', deploy: '', retest: '', claim: '', checks: '' };
  const T = {
    get() { const r = store.get(TKEY, null); return r && typeof r === 'object' ? { ...TDEF, ...Object.fromEntries(Object.entries(r).filter(([k, v]) => k in TDEF && typeof v === 'string')) } : { ...TDEF }; },
    set(patch) { const r = { ...T.get(), ...patch }; store.set(TKEY, r); return r; },
  };
  const field = (k, v, ph, rows = 2) => `<textarea data-tf="${k}" rows="${rows}" placeholder="${esc(ph)}">${esc(v)}</textarea>`;
  const pick = (k, v, opts) => `<span class="w13-pick">${opts.map((o) => `<button class="${v === o ? 'on' : ''}" data-tp="${k}" data-tv="${esc(o)}">${esc(o)}</button>`).join('')}</span>`;
  /* 页内写贯穿记录：data-tf 文本框、data-tp/data-tv 按钮 */
  /* 贯穿记录在别页改过以后，回到本页要重画：翻页（hashchange）时重画所有用到记录的页 */
  const USERS = new Set();
  window.addEventListener('hashchange', () => USERS.forEach((l) => { if (l.isConnected) l.render(); }));
  function bindThrough(lab) {
    if (lab._tb) return; lab._tb = true;
    USERS.add(lab);
    lab.addEventListener('input', (e) => { const t = e.target.closest('[data-tf]'); if (t) { T.set({ [t.dataset.tf]: t.value }); lab.onThrough && lab.onThrough(); } });
    lab.addEventListener('click', (e) => { const t = e.target.closest('[data-tp]'); if (t) { const cur = T.get()[t.dataset.tp]; T.set({ [t.dataset.tp]: cur === t.dataset.tv ? '' : t.dataset.tv }); lab.render(); } });
  }

  /* ================= D02 三条轴 ================= */
  const AXES = [ // 据讲义 1.1 图"用三条轴给本课见过的模型定位"
    ['第三周的嵌入模型', '文本→向量', '只编码器', '开放权重为主'], ['NDLOCR-Lite（第六周）', '图像→框；行图→文字', '检测网络＋识读网络，两步', '开放权重（ONNX 文件）'],
    ['dots.ocr（第六周）', '整页图像→框、类别与文字', '视觉语言模型', '开放权重'], ['SikuRoBERTa', '古文→每字的标签', '只编码器', '开放权重'],
    ['honkoku-ocr', '行图→文字', '编码器—解码器', '开放权重'], ['PaddleOCR-VL-0.9B', '图像→文字、表格等', '视觉语言模型', '开放权重'],
    ['DeepSeek、Kimi（第九周）', '文本→文本', '只解码器', '接口调用；部分有开放权重']];
  const NAME_RULES = [ // 教学构造：常见命名习惯，不是规范
    [/^(Qwen\d*(\.\d+)?|Llama|DeepSeek|Gemma|Phi|PaddleOCR|SIKU|honkoku|dots)/i, '家族'], [/^(VL|BERT|RoBERTa|ViT|OCR)$/i, '结构或任务'],
    [/^\d+(\.\d+)?[BM]$/i, '规模'], [/^A\d+(\.\d+)?B$/i, '每次计算的规模（混合专家）'], [/^(Base|Instruct|Chat|Thinking|it)$/i, '训练阶段'],
    [/^(gguf|mlx|onnx|safetensors)$/i, '文件格式'], [/^(Q\d(_K)?(_[MSL])?|4bit|8bit|int8|bf16|fp16)$/i, '压缩等级'], [/^\d{4}$/, '版本（发布年月）']];
  const NAMES = ['Qwen3-4B-Instruct-2507', 'Qwen2.5-VL-7B-Instruct-Q4_K_M.gguf', 'Qwen3-30B-A3B-Instruct-2507-mlx-4bit', 'SIKU-BERT/sikuroberta', 'PaddleOCR-VL-0.9B'];
  const IO = { // 教学构造：据讲义 1.1 第一条轴整理
    '文本|标签': ['分类、断句、实体识别（第七周）', '只编码器（如 SikuRoBERTa）；只解码器也能做，让它回答类别'],
    '文本|文本': ['生成、翻译、抽取成表格', '只解码器（如 Qwen）；编码器—解码器'],
    '文本|向量': ['嵌入（第三周）', '只编码器'],
    '图像|框': ['版面检测（第六周）', '检测网络；视觉语言模型也能只输出框'],
    '图像|文本': ['识读', '编码器—解码器（如 honkoku-ocr）；视觉语言模型（如 PaddleOCR-VL）'],
    '图像|标签': ['图像分类（一张字图分到几千类中的一类）', '卷积网络；只编码器的图像模型'],
    '表格|标签': ['传统机器学习的分类与预测', '梯度提升树；小表格可试 TabPFN（讲义 1.3 小字注）'],
  };
  class Axes extends Lab {
    get tpl() { return 'minmax(0,1fr) minmax(0,1.35fr) minmax(0,1fr) minmax(0,1fr)'; }
    defaults() { return { step: 0, name: 0, custom: '', axis: '' }; }
    get activeStep() { return this.s.step; }
    onStep(i) { this.set({ step: i }); }
    connectedCallback() { super.connectedCallback(); bindThrough(this); }
    badges() { return tier('静态', '表格据讲义 1.1') + ' ' + tier('教学构造', '名字拆解与任务建议为本课整理的规则'); }
    onClick(e) { const t = e.target.closest('[data-nm],[data-ax]'); if (!t) return; if (t.dataset.nm) this.set({ name: +t.dataset.nm, custom: '' }); if (t.dataset.ax != null) this.set({ axis: this.s.axis === t.dataset.ax ? '' : t.dataset.ax }); }
    onInput(e) { const t = e.target.closest('[data-custom]'); if (t) { this.s.custom = t.value; store.set('page:' + this.pid, this.s); this.querySelector('.w13-namebox').innerHTML = this.parse(t.value); } }
    parse(name) {
      const toks = name.split(/[-_/.\s]+/).filter(Boolean);
      return `<div class="w13-tokens">${toks.map((t) => { const r = NAME_RULES.find(([re]) => re.test(t)); return `<span class="w13-tok ${r ? '' : 'unk'}"><b>${esc(t)}</b><i>${esc(r ? r[1] : '？')}</i></span>`; }).join('')}</div>`;
    }
    render() {
      const s = this.s; const R = T.get(); let body = '';
      if (s.step === 0) {
        const name = s.custom || NAMES[s.name];
        body = `<p>模型网站上的名字里混着好几种信息。点一个名字，或自己贴一个：</p>
          <p class="w13-pick">${NAMES.map((n, i) => `<button class="${!s.custom && i === s.name ? 'on' : ''}" data-nm="${i}">${esc(n)}</button>`).join('')}</p>
          <p><input data-custom value="${esc(s.custom)}" placeholder="贴一个模型名，例如 Qwen3-1.7B-Base" style="width:min(520px,100%)"></p>
          <div class="w13-namebox">${this.parse(name)}</div>
          <p class="sub">拆法是按常见的命名习惯，不是规范；标"？"的部分要去读模型卡。名字只告诉你"它是什么"，三条轴要问的是"它能不能做我的事"。</p>`;
      } else if (s.step === 1) {
        const col = { 任务: 1, 结构: 2, 发布形态: 3 };
        body = `<p>同一个模型，按三条轴各问一次。点一个格子，看同一列里还有谁和它相同。</p>
          <table class="items"><tr><th>本课见过的模型</th>${Object.keys(col).map((k) => `<th>${k}</th>`).join('')}</tr>
          ${AXES.map((r) => `<tr>${r.map((c, j) => `<td class="${j && s.axis === c ? 'w13-on' : ''}"${j ? ` data-ax="${esc(c)}" style="cursor:pointer"` : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>
          <p class="sub">据讲义 1.1 图。同一行的三格互不决定。</p>`;
      } else if (s.step === 2) {
        body = `<div class="w13-two"><section><h4>认一个字：当作分类</h4><p>一张字图 → 几千类里的一类。卷积网络就能做；字表外的字永远认不出。本讲的浏览器演示（⑧）就是这样。</p></section>
          <section><h4>认一个字：当作生成</h4><p>一张行图 → 一串文字。编码器—解码器或视觉语言模型；可以写出字表外的字，也可能写出原文没有的字。</p></section></div>
          <p>只解码器的大语言模型也能做分类（让它回答"是"或"否"），视觉语言模型也能只输出版面框：<b>结构和任务不一一对应</b>。先定任务，再看哪些结构做这个任务又快又稳，最后看对方以什么形态发布、我们能不能拿到参数。</p>
          <div class="adv card"><p>混合专家（MoE）模型的名字里常有两个规模，如 Qwen3-30B-A3B：总量 300 亿，每次约计算 30 亿。估内存看总量，估速度看每次计算的量。</p></div>`;
      } else {
        const k = R.input && R.output ? R.input + '|' + R.output : ''; const hit = IO[k];
        body = `<p>把导入时写下的那件事放到三条轴上。下面写的内容会记进贯穿记录（${go('D20', '贯穿页')}）。</p>
          <p>那件事：${field('task', R.task, '例如：从地方志的人物传里抽出科第与仕履')}</p>
          <p>输入：${pick('input', R.input, ['文本', '图像', '表格'])}　输出：${pick('output', R.output, ['标签', '文本', '向量', '框'])}</p>
          ${hit ? `<div class="card"><b>任务：</b>${esc(hit[0])}<br><b>常见结构：</b>${esc(hit[1])}<p class="sub">建议为本课整理的规则（教学构造）；下一步按六个问题挑具体模型（${go('D04', 'D04')}）。</p></div>` : (k ? '<p class="sub">这个组合讲义没有举例，可以和老师讨论它更接近哪一类。</p>' : '<p class="sub">选好输入、输出后显示建议。</p>')}`;
      }
      this.out(body);
    }
  }
  reg('w13-axes', Axes);

  /* ================= D04 挑选预训练模型 ================= */
  const MEM = [['honkoku-ocr', 1], ['PaddleOCR-VL-0.9B', 9], ['Qwen3-1.7B', 17], ['Qwen3-4B', 40], ['Qwen2.5-VL-7B', 70]];
  const SIX = [['任务对得上吗', '用三条轴先筛一遍。'], ['许可证允许我做什么', '代码与参数可能用不同的许可证；CC BY-SA 的模型，再发布要用同样的许可证。'],
    ['我的电脑跑得动吗', 'M ≈ N × b；训练比运行多出数倍。'], ['模型卡写了什么', '用途、训练数据、评测、已知弱点；一片空白本身就是信号。'],
    ['榜单能信到什么程度', '通用榜单不考くずし字与竖排古籍。'], ['先拿自己的材料试一试', '五十到一百条、写好正确答案，零样本比一比。']];
  class Choose extends Lab {
    get tpl() { return 'minmax(0,.9fr) minmax(0,1.3fr) minmax(0,1.2fr) minmax(0,1fr)'; }
    defaults() { return { step: 0, n: 17, b: 2, mode: 'run' }; }
    get activeStep() { return this.s.step; }
    onStep(i) { this.set({ step: i }); }
    connectedCallback() { super.connectedCallback(); bindThrough(this); }
    badges() { return tier('实际计算', '内存估算在页面里按公式算') + ' ' + tier('预存回放', '零样本成绩取自教师 Mac 上的运行记录（B2、B3）'); }
    onClick(e) { const t = e.target.closest('[data-mm],[data-bb],[data-md]'); if (!t) return; if (t.dataset.mm) this.set({ n: +t.dataset.mm }); if (t.dataset.bb) this.set({ b: +t.dataset.bb }); if (t.dataset.md) this.set({ mode: t.dataset.md }); }
    onInput(e) { const t = e.target.closest('[data-nn]'); if (t) { const v = +t.value; if (v > 0) { this.s.n = v; store.set('page:' + this.pid, this.s); this.querySelector('.w13-memout').innerHTML = this.mem(); } } }
    mem() {
      const s = this.s; const M = s.n * 1e8 * s.b / 1e9; const mult = { run: 1, lora: 1.3, full: 4 }[s.mode];
      const need = M * mult; const lab = { run: '只放下参数', lora: 'LoRA（参数冻结，另加少量可训练参数与中间数据，粗估 ×1.3）', full: '全参数训练（梯度与优化器记录，至少 ×4）' }[s.mode];
      return `<p class="w13-formula">M ≈ N × b = ${num(s.n)} 亿 × ${s.b} 字节 = <b>${M.toFixed(1)} GB</b></p>
        <p>${esc(lab)}：约 <b>${need.toFixed(1)} GB</b></p>
        <table class="items">${[8, 16, 24, 48].map((g) => `<tr><td>${g} GB 内存的电脑</td><td>${bar(Math.min(1, need / g), need > g * 0.75 ? 'bad' : 'good')}</td><td>${need > g * 0.75 ? '<span class="bad">吃紧或放不下</span>' : '<span class="good">放得下</span>'}</td></tr>`).join('')}</table>
        <p class="sub">"×1.3""×4"是粗估（教学构造）；实测：Qwen3-4B 做 LoRA，峰值内存约 15 GB（讲义 4.2）。运行时另需计算中间数据；苹果电脑的统一内存还要分给系统，约按四分之三算可用。</p>`;
    }
    render() {
      const s = this.s; const R = T.get(); let body = '';
      if (s.step === 0) body = `<p>确定了任务和路线，按顺序问六个问题：</p><ol class="w13-six">${SIX.map(([q, a], i) => `<li><b>${esc(q)}</b>　${esc(a)}</li>`).join('')}</ol><p class="sub">据讲义 1.3。第三问下一步算一算，第六问看本讲的实际结果。</p>`;
      else if (s.step === 1) {
        body = `<p class="w13-pick">模型：${MEM.map(([n, v]) => `<button class="${s.n === v ? 'on' : ''}" data-mm="${v}">${esc(n)}</button>`).join('')}　或参数量 <input data-nn type="number" min="0.1" step="0.1" value="${s.n}" style="width:6em"> 亿</p>
          <p class="w13-pick">每个参数：${[[4, '单精度 4 字节'], [2, '半精度 2 字节'], [1, '8 位 1 字节'], [0.5, '4 位约 0.5 字节']].map(([v, l]) => `<button class="${s.b === v ? 'on' : ''}" data-bb="${v}">${l}</button>`).join('')}</p>
          <p class="w13-pick">用来：${[['run', '运行'], ['lora', 'LoRA 训练'], ['full', '全参数训练']].map(([v, l]) => `<button class="${s.mode === v ? 'on' : ''}" data-md="${v}">${l}</button>`).join('')}</p>
          <div class="w13-memout">${this.mem()}</div>
          <div class="adv card"><h4>训练时内存里放着什么（扩充甲一）</h4>
          <p class="w13-formula">M<sub>全参数</sub> ≈ N ×（2 参数 + 2 梯度 + 12 参数副本与两个优化器记录）= 16N ＋ 中间结果</p>
          <p class="w13-formula">M<sub>LoRA</sub> ≈ 2N ＋ 16N<sub>LoRA</sub> ＋ 中间结果</p>
          <table class="items"><tr><th>做法（${num(s.n)} 亿参数）</th><th class="num">每参数</th><th class="num">按公式</th></tr>${[['推理，半精度', 2], ['推理，4 位', 0.5], ['全参数训练，混合精度', 16], ['全参数训练，纯半精度', 8], ['LoRA（原参数冻结，半精度）', 2], ['QLoRA（原参数 4 位）', 0.5]].map(([n, b]) => `<tr><td>${n}</td><td class="num">${b} 字节</td><td class="num">${(s.n * 1e8 * b / 1e9).toFixed(1)} GB ＋</td></tr>`).join('')}</table>
          <p class="sub">"＋"是中间结果：随每批条数、每条长度、层数增长，唯一能靠设置压下去的部分（少放几条、截短、只训部分层、梯度检查点）。70 亿参数时 LlamaFactory 开发者的估计：全参数 120 GB、纯半精度 60 GB、LoRA 16 GB、QLoRA 6 GB。</p></div>`;
      } else if (s.step === 2) {
        const zs = (D.c04?.runs || []).filter((r) => r.label.includes('零样本')); const O = D.ocr; const M = Object.fromEntries(O.models.map((m) => [m.key, m]));
        body = `<p>最可靠的选型证据，是用自己的材料不经训练试一遍。本讲课前就这样试过两件事：</p>
          <div class="w13-two"><section><h4>王珪传抽取（23 段）</h4><table class="items"><tr><th>候选</th><th class="num">11 个单值字段（严格）</th><th class="num">合法 JSON</th></tr>${zs.map((r) => `<tr><td>${esc(r.label)}</td><td class="num">${pct(r.macro_strict)}</td><td class="num">${pct(r.format_valid)}</td></tr>`).join('')}</table></section>
          <section><h4>くずし字识读（1,000 行）</h4><table class="items"><tr><th>候选</th><th class="num">字错误率</th></tr>${['hk_zs', 'p_v1', 'p_16', 'p_18'].map((k) => `<tr><td>${esc(M[k].label)}</td><td class="num">${pct(M[k].cer.fold_voicing)}</td></tr>`).join('')}</table></section></div>
          <p>左边：4B 零样本已有八成，1.7B 只有一半，这决定了"训练谁"。右边：专门的小模型远胜通用的大模型，这决定了"要不要训练"。${go('D03', '演示①')} ${go('D13', '演示⑤')}</p>`;
      } else {
        body = `<p>为自己的那件事写下两三个候选和零样本试法，会记进贯穿记录。</p>
          <p>那件事：<b>${esc(R.task || '（还没写，回 D02 第 4 步）')}</b></p>
          <p>候选模型（名字、许可证、能否在本机跑）：${field('candidates', R.candidates, '例如：Qwen3-4B-Instruct（Apache-2.0，本机 LoRA 约 15 GB）；……', 3)}</p>
          <p>零样本怎样试（多少条、谁写答案、怎样算对）：${field('zeroshot', R.zeroshot, '例如：挑 60 段，自己写好答案，三个候选不训练各跑一遍，逐项比对', 3)}</p>`;
      }
      this.out(body + recNote(['讲义 1.3', ...(D.sources.c04 || []).slice(0, 2)]));
    }
  }
  reg('w13-choose', Choose);

  /* ================= D05 史料数据的四个特点 ================= */
  class Traits extends Lab {
    get tpl() { return 'minmax(0,1fr) minmax(0,1.5fr) minmax(0,.9fr) minmax(0,.9fr)'; }
    defaults() { return { step: 0 }; }
    get activeStep() { return this.s.step; }
    onStep(i) { this.set({ step: i }); }
    connectedCallback() { super.connectedCallback(); bindThrough(this); }
    badges() { return tier('预存回放', '字频由 build-data.py 从 CODH 测试集金标准预先算好') + ' ' + tier('预存回放', '分类错误率取自教师 Mac 上的运行记录'); }
    render() {
      const s = this.s; const L = D.longtail; const R = T.get(); let body = '';
      if (s.step === 0) {
        const hk = D.ocr.models.find((m) => m.key === 'hk_zs');
        body = `<p><b>标签就是录文规范。</b>同一份 honkoku-ocr 的零样本输出、同一份金标准，只换比较的规范，字错误率就不同：</p>
          <table class="items"><tr><th>比较时</th><th class="num">字错误率</th><th></th></tr>
          <tr><td>只去掉注音等结构标记</td><td class="num">${pct(hk.cer.content)}</td><td>${bar(hk.cer.content * 5, 'warn')}</td></tr>
          <tr><td>再不计句读</td><td class="num">${pct(hk.cer.no_punct)}</td><td>${bar(hk.cer.no_punct * 5, 'warn')}</td></tr>
          <tr><td>再不分清浊、踊字统一</td><td class="num">${pct(hk.cer.fold_voicing)}</td><td>${bar(hk.cer.fold_voicing * 5, 'warn')}</td></tr></table>
          <p>训练时也是这样：标签按哪种规范写，模型就学成哪种。honkoku-ocr 的作者提醒，用不带结构标记的录文微调，模型会永久丢掉标出注音、返点的能力。</p>
          <p>你的材料从哪里来、许可是什么：${field('source', R.source, '例如：CODH 公开数据，CC BY-SA 4.0；自己拍的档案，未刊不外传')}</p><p>你的标签按什么规范写：${field('norm', R.norm, '例如：照录原字形，异体字不改；人名地名不加标点')}</p>`;
      } else if (s.step === 1) {
        const pts = L.counts.map((c, i) => [i + 1, Math.log10(c)]);
        body = `<div class="w13-split"><div>${lineChart([{ name: '每个字出现的次数（取对数）', cls: 's1', pts }], { ylab: 'log10 次数', xlab: '字按次数排序', ymin: 0 })}
            <p class="sub">CODH 测试集 ${num(L.n_lines)} 行、${num(L.n_chars)} 字，共 ${num(L.n_types)} 种字。最常见的：${L.top.slice(0, 8).map(([c, n]) => `${esc(c)}（${n}）`).join('、')}。</p></div>
          <div><div class="w13-big"><div><span>出现 ≥ ${L.common_min} 次的字</span><b>${num(L.n_common_types)} 种</b><span>占全部字数的 ${pct(L.chars_in_common / L.n_chars)}</span></div><div><span>只出现 1 次的字</span><b>${num(L.n_single)} 种</b><span>占字种的 ${pct(L.n_single / L.n_types)}</span></div></div>
          <table class="items"><tr><th>模型</th><th class="num">常用字读错</th><th class="num">罕见字读错</th></tr>${L.by_model.map((m) => `<tr><td>${esc(m.label)}</td><td class="num">${pct(m.by_freq?.common)}</td><td class="num">${pct(m.by_freq?.rare)}</td></tr>`).join('')}</table>
          <p>honkoku-ocr 读罕见字的错误率差不多是常用字的两倍，微调以后罕见字反而更差：平均分把这些错误掩盖了，而罕见字往往正是人名、地名。</p>
          <p class="adv sub">"罕见"按这 1,000 行里出现不到 ${L.common_min} 次算（与评分程序 ocr_metrics.py 同一口径）。PaddleOCR-VL 零样本时常用字错得更多，是因为它大段改写、重复，错误不分字的常见与否。</p></div></div>
          <p>你的材料里哪些类别会是长尾：${field('tail', R.tail, '例如：罕见姓氏、地名、官名')}</p>`;
      } else if (s.step === 2) {
        const C = D.split.codh.mean;
        body = `<p><b>成批相关。</b>同一部书的行出自同一位写工或刻工，纸张、墨色、扫描条件都一样。随机分训练与验证，验证集里就是"见过的写法"。</p>
          <div class="w13-big"><div><span>留出一整部书验证</span><b>${pct(C.by_book_mean)}</b></div><div><span>字图随机抽一份验证</span><b>${pct(C.random_mean)}</b></div></div>
          <p>这就是导入那两个分数的来由（${go('D01', 'D01')}），下一节的划分（${go('D07', '演示⑧')}）就从这里出发。</p>`;
      } else {
        body = `<p><b>标注噪声。</b>众包录文难免有错，专家录文也有见仁见智之处。几百行的小数据上，几个错标就可能把模型带偏。</p>
          <div class="card"><p>本讲的王珪传数据：138 篇传记的标签由 agent 起草，程序检查 879 条依据都能在原文逐字找到，再由教师抽查（标签规范 v0.2）。程序能查"依据在不在原文"，查不了"判断对不对"。</p></div>
          <p>你准备怎样抽查标签、记下什么：${field('noise', R.noise, '例如：每 20 条抽 1 条，记下错几条、错在哪类')}</p>`;
      }
      this.out(body + recNote([L.rec, ...(D.sources.ocr || []).slice(0, 2)]));
    }
  }
  reg('w13-traits', Traits);

  /* ================= D09 训练的三个层次 ================= */
  const LAYERS = [ // 据讲义第三节图"训练的三个层次"；数据量取自讲义例子与本讲的训练集
    { k: 'scratch', name: '从零预训练', data: '数十亿至数万亿字的无标注文字', change: '全部参数，从随机数开始', who: '大公司；研究团队可做十亿参数以下的小模型', ex: 'Lüshi-1840：1840 年以前 12,262 部书，约 12.8 亿字，约十亿参数', chars: 1.28e9, params: 1 },
    { k: 'cont', name: '继续预训练', data: '某一领域的大量无标注文字', change: '全部或大部分参数', who: '有算力的研究团队', ex: '"荀子"：约二十亿字古代汉语加二十亿字现代汉语；SikuRoBERTa：《四库全书》全文', chars: 4e9, params: 1 },
    { k: 'sft', name: '后训练：有监督微调', data: '成千上万对"输入＋期望输出"', change: '全部参数，或只改一小部分（LoRA）', who: '个人研究者用 LoRA 即可', ex: '本讲：王珪传 120 段', chars: null, params: null },
    { k: 'pref', name: '后训练：偏好与强化学习', data: '人的排序，或能自动判对错的题目', change: '同上', who: '主要是模型发布方', ex: 'DeepSeek-R1、Tülu 3（下一页）', chars: null, params: null }];
  class Layers extends Lab {
    get tpl() { return 'minmax(0,1.5fr) minmax(0,1.1fr) minmax(0,1fr) minmax(0,.9fr)'; }
    defaults() { return { step: 0, sel: 'sft' }; }
    get activeStep() { return this.s.step; }
    onStep(i) { this.set({ step: i }); }
    connectedCallback() { super.connectedCallback(); bindThrough(this); }
    badges() { return tier('静态', '三层表与例子据讲义第三节') + ' ' + tier('预存回放', '本讲训练的数据量与可训练参数取自运行记录'); }
    onClick(e) { const t = e.target.closest('[data-ly]'); if (t) this.set({ sel: t.dataset.ly }); }
    render() {
      const s = this.s; const R = T.get(); const sftChars = D.sft.user_chars + D.sft.asst_chars;
      const codexPct = D.codex?.checks?.train?.trainable_pct; let body = '';
      if (s.step === 0) {
        body = `<table class="items w13-layers"><tr><th>阶段</th><th>用什么数据</th><th>改动什么</th><th>谁做得起</th></tr>${LAYERS.map((l) => `<tr class="${s.sel === l.k ? 'w13-hl' : ''}" data-ly="${l.k}" style="cursor:pointer"><td><b>${esc(l.name)}</b></td><td>${esc(l.data)}</td><td>${esc(l.change)}</td><td>${esc(l.who)}</td></tr>`).join('')}</table>
          <p class="card">${esc(LAYERS.find((l) => l.k === s.sel).ex)}</p><p>越往下，需要的数据与算力越少，研究者越能自己动手。</p>`;
      } else if (s.step === 1) {
        const rows = [['从零预训练（Lüshi-1840）', 1.28e9], ['继续预训练（"荀子"）', 4e9], ['有监督微调（本讲王珪传，训练集）', sftChars]];
        const mx = Math.log10(4e9);
        body = `<p>同是"训练"，数据量相差上万倍（按字数，取对数画）：</p><table class="items">${rows.map(([n, c]) => `<tr><td>${esc(n)}</td><td class="num">${c >= 1e8 ? (c / 1e8).toFixed(1) + ' 亿字' : num(c) + ' 字'}</td><td>${bar(Math.log10(c) / mx, 'good')}</td></tr>`).join('')}</table>
          <p>改动的参数也一样：从零与继续预训练动全部参数；本讲在 Mac 上做 LoRA，只训练 ${codexPct != null ? codexPct + '%' : '约 0.3%'} 的参数（Codex 那次的日志），其余全部冻住。</p>
          <p class="sub">前两行数字据讲义所引的论文与报道；第三行是本讲训练集 ${D.sft.n} 段的实际字数（提示与回答合计）。</p>
          ${(() => { const A = D.adapt_ref?.codh?.summary; if (!A) return ''; const rows = [['full', '全参数'], ['last', '只训最后一层'], ['lora_fc1_r4', 'LoRA（秩 4）'], ['lora_fc1_r2', 'LoRA（秩 2）']]; return `<div class="adv card"><h4>改得越多，忘得越多（扩充甲七）</h4><p>本讲的小网络在一部新书上用四种做法各训一次（教师 Mac，B7b）：</p><table class="items"><tr><th>做法</th><th class="num">可训练参数</th><th class="num">新书</th><th class="num">旧书掉了</th></tr>${rows.map(([k, l]) => `<tr><td>${l}</td><td class="num">${num(A[k].trainable)}</td><td class="num">${pct(A[k].new_acc)}</td><td class="num bad">${(A[k].forget * 100).toFixed(1)} 点</td></tr>`).join('')}</table><p class="sub">Biderman 等 2024 在 70 亿参数的模型上看到同样的方向："LoRA 学得少，也忘得少"。演示⑧现场再跑一次（${go('D12', 'D12')}）。</p></div>`; })()}`;
      } else if (s.step === 2) {
        body = `<div class="card"><h4>Lüshi-1840 的教训</h4><p>作者想让模型只知道 1840 年以前的事。最初按一种常用办法给书断代，筛出的语料实际止于 1644 年，却仍混进 20 世纪的材料；重建流程以后，用另一套标记审计，仍能找到后世的材料，而他设计的几种探针都没测出这些污染。</p></div>
          <p>"只用某年以前的材料"落到实处就是断代：哪部书成于何时，后人的增补与注疏怎样处理，后世刻本里有没有混入晚出的文字。这正是史学研究者比工程师更擅长判断的地方。</p>`;
      } else {
        body = `<p>你的那件事，打算动哪一层？会记进贯穿记录。</p><p>${pick('layer', R.layer, ['不训练（提示、检索、限定格式）', 'LoRA 有监督微调', '继续预训练', '偏好或强化学习', '从零预训练'])}</p>
          <p class="sub">讲义结语的建议：先不训练；要训练，改得越少越好，大多数时候 LoRA 有监督微调就够了。</p>`;
      }
      this.out(body + recNote(['讲义第三节、3.1', D.sft.src]));
    }
  }
  reg('w13-layers', Layers);

  /* ================= D10 有监督微调 ================= */
  const SFT_QUIZ = [ // 教学构造
    ['按固定格式抽出传记里的字、籍贯、出身', '适合', '这正是"格式与口径"'], ['让模型知道某部未刊日记里写了什么', '不适合', '新知识要靠检索（第五周），几百条问答灌不进去'],
    ['照自己的录文规范录くずし字行图', '适合', '图像进、文字出，也是"输入＋期望输出"'], ['让模型对一段史料的解释"更深刻"', '不适合', '写不出标准答案，也没法判对错']];
  class Sft extends Lab {
    get tpl() { return 'minmax(0,1.5fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)'; }
    defaults() { return { step: 0, mask: true, ans: '' }; }
    get activeStep() { return this.s.step; }
    onStep(i) { this.set({ step: i }); }
    badges() { return tier('静态', '训练集里的一条真实数据（公开《宋史》）') + ' ' + tier('预存回放', '提示与回答的字数由 build-data.py 预先统计'); }
    onClick(e) { const t = e.target.closest('[data-mask],[data-qa]'); if (!t) return; if (t.dataset.mask) this.set({ mask: !this.s.mask }); if (t.dataset.qa) { const a = new Set(this.s.ans.split(',').filter(Boolean)); a.add(t.dataset.qa); this.set({ ans: [...a].join(',') }); } }
    render() {
      const s = this.s; const S = D.sft; const E = S.example; let body = '';
      let pretty = E.assistant; try { pretty = JSON.stringify(JSON.parse(E.assistant), null, 1); } catch { /* 原样显示 */ }
      if (s.step === 0) {
        body = `<p>训练集里最短的一条（${esc(E.meta ? '传文 ' + E.meta.id + ' 第 ' + E.meta.chunk + ' 段' : '')}）。一条数据就是一对：</p>
          <div class="w13-two"><section><h4>输入（user）</h4><pre class="srcbox w13-wrap">${esc(E.user)}</pre></section><section><h4>期望输出（assistant）</h4><pre class="srcbox w13-wrap">${esc(pretty)}</pre></section></div>
          <p class="sub">${esc(S.src)}（sha256 ${esc(S.sha256)}…）；共 ${S.n} 段。</p>
          <div class="adv card"><h4>数据写成什么样（扩充乙三、扩充丙三）</h4><p>MLX-LM 读一个目录：<code>train.jsonl</code>、<code>valid.jsonl</code>、<code>test.jsonl</code>，每行一条对话（<code>messages</code>）。长传要切段，一段对应一次抽取；本讲按自然段切，切点不穿过标注依据，每行另记 <code>meta.id</code> 与 <code>meta.chunk</code>，划分检查与评分都要用。切段的单位也是一项要写进数据卡的决定。</p></div>`;
      } else if (s.step === 1) {
        const tot = S.user_chars + S.asst_chars; const frac = s.mask ? S.asst_chars / tot : 1;
        body = `<p class="w13-controls"><button class="${s.mask ? 'primary' : ''}" data-mask="1">${s.mask ? '只在回答部分算损失（--mask-prompt）' : '提示与回答都算损失'}</button></p>
          <div class="w13-sftbar"><span class="u ${s.mask ? 'off' : ''}" style="flex:${S.user_chars}">提示 ${num(S.user_chars)} 字</span><span class="a" style="flex:${S.asst_chars}">回答 ${num(S.asst_chars)} 字</span></div>
          <p>整个训练集 ${S.n} 段里，模型被"考"的字占 <b>${pct(frac)}</b>。${s.mask ? '提示部分只读不考：模型要学的是怎样回答，不是怎样提问。' : '连提示也考，模型会花力气去背题目本身（传文和抽取说明）。'}</p>
          <p class="sub">字数是在页面数据生成时统计的；实际训练按词元算，比例相近。本讲的 Mac 训练用的是只算回答。</p>`;
      } else if (s.step === 2) {
        const ans = new Set(s.ans.split(',').filter(Boolean));
        body = `<p>有监督微调擅长教会格式与口径，不擅长灌进新知识。下面四件事，哪件适合？</p>
          <table class="items">${SFT_QUIZ.map(([q, a, why], i) => `<tr><td>${esc(q)}</td><td>${ans.has(String(i)) ? `<b class="${a === '适合' ? 'good' : 'bad'}">${a}</b>：${esc(why)}` : `<button data-qa="${i}">看答案</button>`}</td></tr>`).join('')}</table>
          <p class="sub">四个例子为教学构造。</p>`;
      } else {
        body = `<p>本讲 4.2 用这些数据训练以后，测试集上 11 个单值字段严格正确率的变化（${go('D13', '演示⑤')}）：</p>
          <table class="items">${(D.c04?.runs || []).map((r) => `<tr><td>${esc(r.label)}</td><td class="num">${pct(r.macro_strict)}</td><td>${bar(r.macro_strict, r.label.includes('LoRA') ? 'good' : '')}</td></tr>`).join('')}</table>
          <p>一百多对"输入＋期望输出"，教会的是抽取的格式与口径；模型并没有因此多知道宋史的什么事。</p>
          <div class="adv card"><h4>分开看两件事（扩充乙三第 5 步、扩充甲三）</h4><table class="items"><tr><th>模型</th><th class="num">合法 JSON</th><th class="num">金标准有值的项</th><th class="num">金标准为空的项</th></tr>${(D.c04?.runs || []).map((r) => `<tr><td>${esc(r.label)}</td><td class="num">${pct(r.format_valid)}</td><td class="num">${pct(r.by_gold_value?.has?.strict)}</td><td class="num">${pct(r.by_gold_value?.none?.strict)}</td></tr>`).join('')}</table><p class="sub">一半以上的格子金标准是空的（原文未见）；空项答对很容易，只看总分会把"有值的项"答得怎样掩盖掉。基线也不该只是原模型：要和第七周的提示与约束解码做法在同一份测试集上比。</p></div>`;
      }
      this.out(body + recNote([S.src, '讲义 3.2']));
    }
  }
  reg('w13-sft', Sft);

  /* ================= D11 偏好优化与强化学习 ================= */
  const REWARD = [ // 据讲义第三节图"几种后训练方法"
    ['基于人类反馈的强化学习（RLHF）', '人对两个回答排序 → 先训练奖励模型打分 → 大模型去争取高分（通常用 PPO）', '早期的 ChatGPT 一类', 'people'],
    ['直接偏好优化（DPO）', '直接用"人选中的／人拒绝的"回答成对训练，不另训奖励模型', 'Tülu 3', 'people'],
    ['可验证奖励的强化学习（RLVR）', '程序自动判对错：对了 1 分，错了 0 分', 'DeepSeek-R1、Tülu 3', 'program'],
    ['组相对策略优化（GRPO）', '同一道题答一组，以组内平均分为基准；奖励可来自规则或奖励模型', 'DeepSeekMath 提出，DeepSeek-R1 采用', 'algo']];
  const VERIF = [['识读：录文与标准答案逐字比较', '能'], ['日期换算：干支与历表核对', '能'], ['引文核对：引文与原文是否逐字相同', '能'], ['这段解释是否合理', '不能'], ['这个人物的动机是什么', '不能']];
  class Reward extends Lab {
    get tpl() { return 'minmax(0,1.1fr) minmax(0,1.4fr) minmax(0,1.2fr) minmax(0,.8fr)'; }
    defaults() { return { step: 0, line: 0, mode: 'exact', r: '1,0,0,1,0,1,1,0', rho: 1.5, eps: 0.2, A: 1, dw: 0.5, dl: -0.5, beta: 0.1 }; }
    onInput(e) { const t = e.target.closest('[data-rr]'); if (!t) return; this.s[t.dataset.rr] = +t.value; store.set('page:' + this.pid, this.s); const box = this.querySelector('.w13-ppo'); if (box) box.innerHTML = this.ppo(); }
    ppo() {
      const { rho, eps, A, dw, dl, beta } = this.s; const clip = Math.min(Math.max(rho, 1 - eps), 1 + eps);
      const obj = Math.min(rho * A, clip * A); const z = beta * (dw - dl); const loss = -Math.log(1 / (1 + Math.exp(-z)));
      return `<p class="w13-formula">min(ρA, clip(ρ, 1−ε, 1+ε)·A) = min(${(rho * A).toFixed(2)}, ${(clip * A).toFixed(2)}) = <b>${obj.toFixed(2)}</b></p>
        <p class="sub">${rho * A !== obj ? '被裁剪了：这一步不许迈得比 1±ε 更远。' : '没有被裁剪。'}</p>
        <p class="w13-formula">L<sub>DPO</sub> = −log σ(β·(${dw.toFixed(2)} − (${dl.toFixed(2)}))) = <b>${loss.toFixed(3)}</b></p>
        <p class="sub">括号里是"新模型比参照模型更偏向选中回答的程度"减去"更偏向被拒回答的程度"（对数概率之比）；差越大，损失越小。</p>`;
    }
    get activeStep() { return this.s.step; }
    onStep(i) { this.set({ step: i }); }
    connectedCallback() { super.connectedCallback(); bindThrough(this); }
    badges() { return tier('实际计算', '奖励与优势在页面里按公式算') + ' ' + tier('教学构造', '把四个模型的输出当作"一组回答"只为演示公式'); }
    onClick(e) { const t = e.target.closest('[data-rl],[data-rm],[data-ri]'); if (!t) return; if (t.dataset.rl) this.set({ line: +t.dataset.rl }); if (t.dataset.rm) this.set({ mode: t.dataset.rm }); if (t.dataset.ri) { const r = this.s.r.split(',').map(Number); r[+t.dataset.ri] = r[+t.dataset.ri] ? 0 : 1; this.set({ r: r.join(',') }); } }
    lev(a, b) { a = [...a]; b = [...b]; const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; }
    norm(x) { return (x || '').normalize('NFD').replace(/[゙゚]/g, '').normalize('NFC').replace(/[。、・，．〇○◯●「」『』（）\s]/g, '').replace(/[〱〲ゝゞヽヾ]/g, 'ゝ'); }
    adv(r) { const m = r.reduce((a, b) => a + b, 0) / r.length; const sd = Math.sqrt(r.reduce((a, b) => a + (b - m) ** 2, 0) / r.length); return { m, sd, A: r.map((x) => (sd ? (x - m) / sd : 0)) }; }
    render() {
      const s = this.s; const R = T.get(); let body = '';
      if (s.step === 0) {
        body = `<p>写不出标准答案，却比较得出好坏；或者答案不必人写，程序就能判对错。几种方法的分别在于<b>奖励从哪里来</b>：</p>
          <table class="items"><tr><th>方法</th><th>奖励从哪里来</th><th>代表</th></tr>${REWARD.map(([m, r, ex, k]) => `<tr><td><b>${esc(m)}</b></td><td><span class="w13-src-${k}">${esc(r)}</span></td><td>${esc(ex)}</td></tr>`).join('')}</table>
          <p class="sub">据讲义 3.3 图。前三行分在奖励的来源（人／程序），最后一行是拿到奖励以后怎样调整模型的算法。</p>`;
      } else if (s.step === 1) {
        const pg = D.ocr.pages[0]; const ln = pg.lines[s.line] || pg.lines[0]; const M = Object.fromEntries(D.ocr.models.map((m) => [m.key, m]));
        const keys = ['hk_zs', 'hk_ft', 'p_18', 'p_18_lv'];
        const rows = keys.map((k) => { const g = this.norm(ln.gold), p = this.norm(ln.preds[k]); const e = this.lev(g, p); const r = s.mode === 'exact' ? (e === 0 ? 1 : 0) : Math.max(0, 1 - e / Math.max(1, g.length)); return { k, p: ln.preds[k], e, r }; });
        body = `<p class="w13-formula">R(q, o) = 1，若输出 o 与标准答案相符；否则 0</p>
          <p class="w13-pick">一行字（${esc(pg.book)}）：${pg.lines.map((l, i) => `<button class="${i === s.line ? 'on' : ''}" data-rl="${i}">${i + 1}</button>`).join('')}　奖励：<button class="${s.mode === 'exact' ? 'on' : ''}" data-rm="exact">逐字全对得 1</button><button class="${s.mode === 'cer' ? 'on' : ''}" data-rm="cer">1 − 字错误率</button></p>
          <p class="w13-src">${esc(ln.gold)}</p>
          <table class="items"><tr><th>谁的输出</th><th>输出</th><th class="num">编辑距离</th><th class="num">奖励 R</th></tr>${rows.map((x) => `<tr><td>${esc(M[x.k].label)}</td><td>${esc(x.p || '（空）')}</td><td class="num">${x.e}</td><td class="num"><b>${x.r.toFixed(2)}</b></td></tr>`).join('')}</table>
          <p class="sub">输出是教师 Mac 上实跑的识读结果（演示①⑤）；比较前去掉句读、不分清浊（与评分同一口径）。识读的奖励程序写得出来，所以它"可验证"。</p>`;
      } else if (s.step === 2) {
        const r = s.r.split(',').map(Number); const { m, sd, A } = this.adv(r);
        body = `<p class="w13-formula">A<sub>i</sub> = (r<sub>i</sub> − mean) / std</p>
          <p>同一道题让模型答一组 ${r.length} 个回答，各自打分（点一下切换对错）：</p>
          <table class="items"><tr><th>回答</th>${r.map((_, i) => `<th class="num">${i + 1}</th>`).join('')}</tr>
          <tr><td>奖励 r</td>${r.map((x, i) => `<td class="num"><button data-ri="${i}" class="${x ? 'good' : 'bad'}">${x}</button></td>`).join('')}</tr>
          <tr><td>优势 A</td>${A.map((a) => `<td class="num ${a > 0 ? 'good' : a < 0 ? 'bad' : ''}">${a.toFixed(2)}</td>`).join('')}</tr></table>
          <p>组内平均 ${m.toFixed(3)}，标准差 ${sd.toFixed(3)}。高于平均的回答 A 为正，以后多往这个方向走；低于的少走。全对或全错时 A 都是 0：这道题没有可学的差别。</p>
          <p class="adv sub">GRPO 用组内平均作基准，就不必像 PPO 那样另训一个和大模型一样大的价值模型。正文公式为教学简化，省去了裁剪与 KL 约束项。</p>
          <div class="adv card"><h4>裁剪与 DPO（扩充甲六）</h4>
            <label>ρ <input type="range" min="0.2" max="2.5" step="0.05" value="${this.s.rho}" data-rr="rho"><span>${this.s.rho}</span></label>
            <label>ε <input type="range" min="0.05" max="0.5" step="0.05" value="${this.s.eps}" data-rr="eps"><span>${this.s.eps}</span></label>
            <label>A <input type="range" min="-2" max="2" step="0.1" value="${this.s.A}" data-rr="A"><span>${this.s.A}</span></label>
            <label>选中 <input type="range" min="-2" max="2" step="0.1" value="${this.s.dw}" data-rr="dw"><span>${this.s.dw}</span></label>
            <label>被拒 <input type="range" min="-2" max="2" step="0.1" value="${this.s.dl}" data-rr="dl"><span>${this.s.dl}</span></label>
            <label>β <input type="range" min="0.05" max="1" step="0.05" value="${this.s.beta}" data-rr="beta"><span>${this.s.beta}</span></label>
            <div class="w13-ppo">${this.ppo()}</div><p class="sub">ρ 是新旧两版模型给同一个词元的概率之比；拖动后数值即时重算（数值旁的读数在松手后更新）。</p></div>`;
      } else {
        body = `<p>哪些任务能让程序判对错？</p><table class="items">${VERIF.map(([t, v]) => `<tr><td>${esc(t)}</td><td class="${v === '能' ? 'good' : 'bad'}">${v}</td></tr>`).join('')}</table>
          <p class="sub">据讲义 3.3。交给另一个模型打分，又会带进那个模型的偏好。</p>
          <p>你的那件事，结果能不能用程序判对错？${pick('verifiable', R.verifiable, ['能，写得出评分程序', '部分能', '不能'])}</p>`;
      }
      this.out(body + recNote(['讲义 3.3', ...(D.sources.ocr || []).slice(0, 1)]));
    }
  }
  reg('w13-reward', Reward);

  /* ================= D14 演示⑨：网页界面 ================= */
  const GUI_MAP = [ // 界面上的格子 → 保存下来的配置；格子名据实测截图与 runs/C07_gui/README.md
    ['模型', 'Model path', 'model_name_or_path', '模型 id／路径', 'model', '模型 → 本机', null],
    ['不开 thinking', 'Enable thinking（取消勾选）', 'enable_thinking', '模板 qwen3_nothinking', 'template', '—（用模型自带模板）', null],
    ['LoRA 秩', 'LoRA rank', 'lora_rank', 'lora_rank', 'lora_rank', 'Rank', null],
    ['LoRA alpha', 'LoRA alpha', 'lora_alpha', 'lora_alpha', 'lora_alpha', 'Alpha', null],
    ['学习率', 'Learning rate', 'learning_rate', '学习率', 'learning_rate', '学习率', null],
    ['每批条数 × 累积', 'Batch size × Gradient accumulation', 'per_device_train_batch_size', 'batch_size × 梯度累加', 'per_device_train_batch_size', '批大小 × 梯度累积', null],
    ['最长长度', 'Cutoff length', 'cutoff_len', 'max_length', 'max_length', '上下文', null],
    ['步数', 'Extra arguments 的 JSON 里写 max_steps', 'max_steps', '高级参数里的 max_steps', 'max_steps', '最大步数', null],
    ['自己分好的验证集', 'Extra arguments 的 JSON 里写 eval_dataset', 'eval_dataset', '"其他高级参数"的 JSON 里写 val_dataset', 'val_dataset', '"上传评估文件"按钮', null]];
  const GUI_DEF = [ // 实测时看到的默认值（各工具 summary.txt）
    ['LlamaFactory', '验证集只能从训练集按比例随机抽（Val size）；Enable thinking 默认勾选；重启后记住的模型路径会被截断'],
    ['ms-swift', '默认模型 Qwen2.5-7B-Instruct（不改就下载十几 GB）；学习率 1e-4、梯度累积 16、weight_decay 0.1、dropout 0.05；设备下拉只列 cpu'],
    ['Unsloth', 'rank 16、alpha 16、学习率 5e-5、最长 1,024、30 步、预热 5 步；选定模型后自动改为 16 位 LoRA']];
  class Gui extends Lab {
    get tpl() { return 'minmax(0,1.45fr) minmax(0,1.6fr) minmax(0,1fr) minmax(0,1fr) minmax(0,.85fr)'; }
    defaults() { return { step: 0 }; }
    get activeStep() { return this.s.step; }
    onStep(i) { this.set({ step: i }); }
    badges() { return tier('预存回放', '教师 Mac 上实测（C-07，2026-12-07）；配置与日志取自三种工具保存的文件') + ' ' + tier('实际运行', '课上在教师 Mac 上现场点 LlamaFactory'); }
    render() {
      const G = D.gui; const s = this.s; let body = '';
      const sec = (x) => `${Math.floor(x / 60)} 分 ${Math.round(x % 60)} 秒`;
      const last = (a) => (a && a.length ? a[a.length - 1][1] : null);
      if (s.step === 0) {
        body = `<p>同一份数据（王珪传训练 120 段、验证 21 段）、同一个 0.6B 模型、同一组设置，在三种网页界面上各训练 50 步：</p>
          <table class="items"><tr><th></th><th>LlamaFactory ${esc(G.lf.version)}</th><th>ms-swift ${esc(G.swift.version)}</th><th>Unsloth 桌面版</th></tr>
          <tr><td>在这台 Mac 上</td><td>MPS（PyTorch）</td><td>MPS（界面却只列 cpu）</td><td>MLX，16 位</td></tr>
          <tr><td>50 步用时</td><td class="num">${sec(G.lf.seconds)}</td><td class="num">${sec(G.swift.seconds)}</td><td class="num">${sec(G.unsloth.seconds)}</td></tr>
          <tr><td>第 50 步验证损失</td><td class="num">${last(G.lf.eval).toFixed(4)}</td><td class="num">${last(G.swift.eval).toFixed(4)}</td><td class="num">${last(G.unsloth.eval).toFixed(4)}</td></tr>
          <tr><td>指定自己分好的验证集</td><td>写进一个 JSON 文本框</td><td>写进一个 JSON 文本框</td><td>有"上传评估文件"按钮</td></tr></table>
          <p>演示⑨现场点 LlamaFactory（约 6 分钟）；Unsloth 作对照回放。验证损失不宜直接比高低：Unsloth 换了计算库和精度，还有 5 步预热。</p>`;
      } else if (s.step === 1) {
        const v = (o, k) => { const x = o[k]; return x == null ? '—' : Array.isArray(x) ? x.join(', ') : String(x); };
        const short = (x) => x.replace(/~\/\.cache\/huggingface\/hub\/models--Qwen--([^/]+)\/snapshots\/(\w{7})\w*/, '本机缓存 Qwen/$1（$2）');
        body = `<p>界面上每个格子，最后都落成配置文件里的一行。LlamaFactory 每次训练自动存下 <code>training_args.yaml</code>，ms-swift 存 <code>args.json</code>：</p>
          <table class="items w13-guimap"><tr><th>决定</th><th>LlamaFactory<br><span class="sub">界面 → training_args.yaml</span></th><th>ms-swift<br><span class="sub">界面 → args.json</span></th><th class="adv-cell">Unsloth<br><span class="sub">界面</span></th></tr>
          ${GUI_MAP.map(([d, lu, lk, su, sk, uu]) => `<tr><td><b>${esc(d)}</b></td><td>${esc(lu)}<br><code>${esc(lk)}: ${esc(short(v(G.lf.args, lk)))}</code></td><td>${esc(su)}<br><code>${esc(sk)}: ${esc(short(v(G.swift.args, sk)))}</code></td><td class="adv-cell">${esc(uu)}</td></tr>`).join('')}</table><p class="sub">Unsloth 一列在进阶层。</p>
          <p class="sub">LlamaFactory 的 Extra arguments 原文：<code>${esc(G.lf.extra_args || '')}</code>。路径里的用户名已换成 ~。</p>`;
      } else if (s.step === 2) {
        body = `<p>不改就开始，界面替你做了这些决定（实测时看到的默认值）：</p><table class="items">${GUI_DEF.map(([t, d]) => `<tr><td><b>${esc(t)}</b></td><td>${esc(d)}</td></tr>`).join('')}</table>
          <div class="adv card"><h4>三种工具还差在哪里（扩充丙一、扩充丙二）</h4><table class="items"><tr><th></th><th>许可证</th><th>训练方式</th></tr><tr><td>LlamaFactory</td><td>Apache-2.0</td><td>继续预训练、有监督微调、奖励模型、PPO、DPO 等；全参数、冻结、LoRA、QLoRA</td></tr><tr><td>ms-swift</td><td>Apache-2.0</td><td>模型覆盖最广；GRPO 一族；PPO 不能在网页界面中做</td></tr><tr><td>Unsloth</td><td>核心 Apache-2.0，界面 AGPL-3.0</td><td>LoRA、QLoRA、全参数、GRPO、DPO；苹果电脑上用 MLX</td></tr></table><p class="sub">AGPL：只在自己电脑上用不受影响；若改造成服务对外提供，须公开源码。ms-swift 关掉界面不会停止后台训练（nohup）；Unsloth 首次打开要再下载运行环境，并在本机 8888 端口开网页、设密码。</p></div>
          <p>最要紧的是第一行：<b>验证集默认是随机抽的</b>。王珪传要按卷分（${go('D07', '演示⑧')}），就得自己分好、再想办法指定。默认值是开发者替一般情况定的，不一定适合我们的材料。</p>`;
      } else if (s.step === 3) {
        body = `<div class="w13-split"><div>${lineChart([{ name: 'LlamaFactory 训练损失', cls: 's1', pts: G.lf.train }, { name: 'ms-swift 训练损失', cls: 's3', pts: G.swift.train }], { ylab: '训练损失', xlab: '步', ymin: 0 })}</div>
          <div>${lineChart([{ name: 'LlamaFactory', cls: 's1', pts: G.lf.eval }, { name: 'ms-swift', cls: 's3', pts: G.swift.eval }, { name: 'Unsloth', cls: 's2', pts: G.unsloth.eval }], { ylab: '验证损失', xlab: '步', ymin: 0 })}</div></div>
          <p>三条线都在下降。LlamaFactory 与 ms-swift 用同一个计算库（PyTorch），曲线相近，速度差一倍；Unsloth 最快，但精度与预热都不同，不能直接比高低。三者都没在测试集上考过：界面上的几句试聊不能代替测试（${go('D13', '演示⑤')}）。</p>`;
      } else {
        body = `<ol class="w13-six"><li>终端：<code>bash runs/C07_gui/launch.sh lf</code>，浏览器打开本机地址</li><li>Model path 填本机的 Qwen3-0.6B 路径；取消 Enable thinking</li><li>Dataset 选 w13_wanggui_train</li><li>填 LoRA rank 8、alpha 160、学习率 1e-5、批 1 × 累积 4、Cutoff 4096</li><li>Extra arguments 写入 max_steps 50 与 eval_dataset（自己分好的验证集）</li><li>点"预览命令"，对照上一步的表；开始训练，看损失曲线</li><li>训练完打开 <code>training_args.yaml</code>，和界面逐项对</li></ol>
          <p class="sub">按 runs/C07_gui/README.md 的点选清单。现场若卡住，改放本页回放。</p>`;
      }
      this.out(body + recNote(G.rec));
    }
  }
  reg('w13-gui', Gui);

  /* ================= D15 放大到云端 ================= */
  const CQ = [ // 据讲义 4.4 图"挑选训练工具的四个问题"
    ['code', '会不会写代码？', [['不写', '4.3 的 LlamaFactory、ms-swift、Unsloth 网页界面'], ['写', 'Hugging Face 的 Transformers、PEFT、TRL（多数工具的底座）；XTuner 面向大规模训练']]],
    ['hw', '有什么硬件？', [['NVIDIA 显卡', '上面各工具都可以'], ['苹果电脑', 'MLX-LM、MLX-VLM（苹果专用），以及实测能用的 LlamaFactory、ms-swift、Unsloth'], ['都没有', '租用云端算力']]],
    ['task', '做什么任务？', [['文本或视觉语言模型', '上面各工具'], ['历史手稿识读', 'kraken、honkoku-ocr 的微调程序、NDLOCR-Lite 的训练说明、PaddleOCR 官方工具']]],
    ['out', '材料能不能离开本机？', [['不能', '只用本机（苹果电脑或自有显卡）'], ['能', 'Kaggle、Colab 免费额度；优云智算、AutoDL 等租用平台；Hugging Face 付费训练服务；魔搭免费"训练即服务"']]]];
  const PRICE = [ // 扩充丙五（2026-12-04 核查；价格随时变化）
    ['Hugging Face Jobs，T4 小型', 0.40, '美元'], ['Hugging Face Jobs，L4', 0.80, '美元'], ['Hugging Face Jobs，A10G 小型', 1.00, '美元'], ['Hugging Face Jobs，A100 大型', 2.50, '美元'],
    ['优云智算，RTX 4090（24 GB）', 1.92, '元'], ['优云智算，A800（80 GB）', 7.36, '元'], ['优云智算，A100（80 GB）', 10.75, '元']];
  class Cloud extends Lab {
    get tpl() { return 'repeat(4, minmax(0,1fr))'; }
    defaults() { return { step: 0, code: '', hw: '', task: '', out: '', plat: 2, hours: 2, retry: false }; }
    get activeStep() { return this.s.step; }
    onStep(i) { this.set({ step: i }); }
    connectedCallback() { super.connectedCallback(); bindThrough(this); }
    badges() { return tier('静态', '四个问题与工具据讲义 4.4（2026-12-03 核对；苹果电脑一行据 C-07 实测补）') + ' ' + tier('实际计算', '进阶层的费用在页面里算'); }
    onClick(e) { const t = e.target.closest('[data-cq],[data-pl],[data-rt]'); if (!t) return; if (t.dataset.cq) this.set({ [t.dataset.cq]: this.s[t.dataset.cq] === t.dataset.cv ? '' : t.dataset.cv }); if (t.dataset.pl) this.set({ plat: +t.dataset.pl }); if (t.dataset.rt) this.set({ retry: !this.s.retry }); }
    onInput(e) { const t = e.target.closest('[data-hr]'); if (!t) return; const v = +t.value; if (v >= 0) { this.s.hours = v; store.set('page:' + this.pid, this.s); const b = this.querySelector('.w13-cost'); if (b) b.innerHTML = this.cost(); } }
    cost() { const [n, p, u] = PRICE[this.s.plat]; const h = this.s.hours * (this.s.retry ? 2 : 1); return `费用 ≈ ${h} 小时 × ${p} ${u}／小时 = <b>${(h * p).toFixed(2)} ${u}</b>${this.s.retry ? '（失败重来一次，费用照算）' : ''}`; }
    render() {
      const s = this.s; const R = T.get(); const [k, q, opts] = CQ[s.step];
      let h = `<p><b>${esc(q)}</b></p><p class="w13-pick">${opts.map(([o]) => `<button class="${s[k] === o ? 'on' : ''}" data-cq="${k}" data-cv="${esc(o)}">${esc(o)}</button>`).join('')}</p>
        <table class="items">${opts.map(([o, t]) => `<tr class="${s[k] === o ? 'w13-hl' : ''}"><td><b>${esc(o)}</b></td><td>${esc(t)}</td></tr>`).join('')}</table>`;
      if (s.step === 0) h = `<p>同样的六步，放大到更大的模型和更多的数据，就要换硬件、换工具。按四个问题各点一项：</p>` + h;
      if (s.step === 1) h += `<p class="sub">工具决定硬件：PaddleOCR-VL 的官方微调工具只能在 NVIDIA 显卡上运行，本讲在苹果电脑上换了工具才走通。</p>`;
      if (s.step === 3) {
        const warn = s.out === '能' && R.unpublished === '是' ? '<p class="bad">贯穿记录里写着材料含未刊部分：未刊的档案、日记、录文，只能在自己的电脑上训练。</p>' : '';
        h += `${warn}<p>这一问最重要：把材料上传到云端训练，就是把它交给了第三方。演示⑥里，连 Codex 都把读到的每一段传文发给了云端模型（${go('D16', 'D16')}）。</p>
          <p>你的材料含未刊部分吗？${pick('unpublished', R.unpublished, ['是', '否'])}</p><p>打算在哪里训练：${pick('where', R.where, ['本机', '学校或实验室服务器', '云端租用'])}</p>
          <div class="adv card"><h4>上云要花多少（扩充丙五，2026-12-04 核查）</h4><p class="w13-pick">${PRICE.map(([n], i) => `<button class="${i === s.plat ? 'on' : ''}" data-pl="${i}">${esc(n)}</button>`).join('')}</p>
            <p>预计小时数 <input data-hr type="number" min="0" step="0.5" value="${s.hours}" style="width:5em"> <button class="${s.retry ? 'on' : ''}" data-rt="1">失败重来一次</button></p><p class="w13-cost">${this.cost()}</p>
            <p class="sub">Kaggle 免费额度每周 GPU 30 小时（教师账户页，2026-12-05）；Colab 免费层额度不公布、在中国大陆通常无法直接访问；魔搭 Twinkle 免费但材料要上传。先在本机或免费平台用一小部分数据跑通流程，再上付费平台。</p></div>`;
      }
      this.out(h + recNote(['讲义 4.4', '扩充丙五']));
    }
  }
  reg('w13-cloud', Cloud);

  /* ================= D18 模型卡与使用说明 ================= */
  const CARD7 = [['base', '基座模型与版本'], ['data', '训练数据的来源与许可'], ['norm', '标签所依据的录文规范'], ['split', '数据怎样划分'], ['result', '测试集上的成绩（按类别分列）'], ['errors', '已知会出错的情形'], ['logs', '训练配置与日志存在哪里']];
  function exampleCard() { // 据讲义结语示例与 C-04 运行记录（4B＋LoRA）
    const r = (D.c04?.runs || []); const z = r.find((x) => x.label === '4B 零样本'), f = r.find((x) => x.label === '4B＋LoRA');
    return { base: 'Qwen3-4B-Instruct-2507（Hugging Face 提交 cdbee75）；MLX-LM 0.32.2，LoRA 秩 8，最后 16 层', data: '《宋史》卷 310—330 传记 138 篇（维基文库公开本，原文公有领域，页面整理 CC BY-SA 4.0）',
      norm: '本人所定的抽取规范 v0.2（13 个字段，每项附依据原句与判断类型）', split: '按卷划分：训练 102 篇、验证 17 篇、测试 19 篇；同卷传记只进一份',
      result: `测试集 23 段 11 个单值字段严格正确率：零样本 ${pct(z?.macro_strict)} → LoRA ${pct(f?.macro_strict)}；宰執任命 F1（宽松）${z?.zaizhi?.zaizhi_lenient?.f1?.toFixed(2)} → ${f?.zaizhi?.zaizhi_lenient?.f1?.toFixed(2)}`,
      errors: '"初任"常录多或录少；量化到 Q4_K_M 后 23 段里 4 段 JSON 不合法（演示⑦）', logs: 'runs/records/B4_c04_train_20261206-1110/（配置、日志、逐条预测）' };
  }
  function cardFrom(R) {
    return { base: R.candidates, data: R.source || '', norm: R.norm, split: R.unit ? `${R.unit}${R.unitWhy ? '；' + R.unitWhy : ''}` : '', result: R.retest, errors: [R.tail && '长尾类别：' + R.tail, R.deploy && '部署后：' + R.deploy].filter(Boolean).join('；'), logs: R.tool ? `${R.tool}；${R.where || ''}` : '' };
  }
  function cardIssues(c) {
    const out = []; CARD7.forEach(([k, l]) => { if (!(c[k] || '').trim()) out.push(`缺"${l}"`); });
    if (/随机/.test(c.split || '')) out.push('划分写的是随机：同一部书、同一位作者的材料会同时进训练与测试');
    if (c.result && !/[类項项字段罕见]/.test(c.result)) out.push('成绩只有一个总数，没有按类别分列（长尾会被平均掩盖）');
    return out;
  }
  const cardMd = (c, title) => `# ${title}\n\n` + CARD7.map(([k, l]) => `- **${l}**：${c[k] || '（未填）'}`).join('\n') + '\n';
  class Card extends Lab {
    get tpl() { return 'minmax(0,1.1fr) minmax(0,1.1fr) minmax(0,1fr)'; }
    defaults() { return { step: 0 }; }
    get activeStep() { return this.s.step; }
    onStep(i) { this.set({ step: i }); }
    connectedCallback() { super.connectedCallback(); bindThrough(this); }
    onThrough() { const b = this.querySelector('.w13-cardcheck'); if (b) b.innerHTML = this.check(cardFrom(T.get())); }
    badges() { return tier('预存回放', '示例卡的数字取自 C-04 运行记录') + ' ' + tier('教学构造', '检查规则为本课整理'); }
    onClick(e) { const t = e.target.closest('[data-dl]'); if (!t) return; const c = t.dataset.dl === 'ex' ? exampleCard() : cardFrom(T.get()); download(t.dataset.dl === 'ex' ? '模型卡_示例_王珪传.md' : '模型卡_我的模型.md', cardMd(c, t.dataset.dl === 'ex' ? '模型卡（示例）：王珪传抽取' : '模型卡（草稿）'), 'text/markdown'); }
    check(c) { const is = cardIssues(c); return is.length ? `<ul class="bad">${is.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="good">七项都有了。再请一位同学只看这张卡，说说这个模型能不能用在他的材料上。</p>'; }
    render() {
      const s = this.s; const R = T.get(); let body = '';
      if (s.step === 0) {
        const c = exampleCard();
        body = `<p>模型卡最低限度的七项，用本讲的王珪传模型填一遍：</p><table class="items">${CARD7.map(([k, l]) => `<tr><th>${esc(l)}</th><td>${esc(c[k])}</td></tr>`).join('')}</table>
          <p class="w13-controls"><button data-dl="ex">下载示例卡（.md）</button></p>
          <p class="sub">七项据讲义 5.4（Mitchell 等 2019 的精简版）。这七项与第二节一一对应：录文规范是 2.1，划分是 2.3，分类别的成绩是 2.1 的长尾。</p>
          <div class="adv card"><h4>还要一张数据卡（扩充乙七）</h4><p>数据卡记"给模型学的是什么"，模型卡记"学出来的是什么、能用到哪里"。</p><table class="items">${[['来源与版本', '维基文库《宋史》列传，下载日期与页面版本号'], ['许可', '各来源的许可；由此决定模型能否公开'], ['规模', '篇数、条数、平均长度；各时代的分布'], ['标签规范', '抽哪几项；原值还是规范值；"无法判断"怎样记'], ['标注者与抽查', '谁核定的；抽查多少条，发现多少错'], ['分组与划分', '分组单位；比例；随机种子；划分检查结果'], ['去重', '是否查过跨份的近似重复（不同版本、转引）'], ['已知偏差', '如：列传以高官为主；某些时代、地区的人物很少'], ['不应用于', '如：不能据此推断未入传者的情况']].map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</table>
          <p class="sub">模型卡另可加两项：遗忘（若有旧任务测试集，写出遗忘量，甲七）；文件与复现（适配器的格式、哈希值）。研究者训练模型来支持史学结论时，还要写 Kapoor 与 Narayanan 的"模型信息表"，交代结论有没有被泄漏污染（扩充甲四）。</p></div>`;
      } else if (s.step === 1) {
        const c = cardFrom(R);
        body = `<p>你的模型卡草稿，从贯穿记录自动填（${go('D20', '去贯穿页改')}）：</p><table class="items">${CARD7.map(([k, l]) => `<tr><th>${esc(l)}</th><td>${esc(c[k] || '（未填）')}</td></tr>`).join('')}</table>
          <div class="w13-cardcheck">${this.check(c)}</div><p class="w13-controls"><button data-dl="mine">下载我的草稿（.md）</button></p>`;
      } else {
        const ex = exampleCard();
        body = `<p>课程论文的"人工智能使用情况说明"里，用到自己微调的模型时，可以这样写一条（讲义结语示例）：</p>
          <div class="w13-src">工具：在 ${esc(ex.base)} 上做 LoRA 微调，取验证损失最低的检查点；在本人电脑上运行，材料未上传。用途：从《宋史》列传中按固定格式抽取 13 个字段。数据：${esc(ex.split)}；标签依${esc(ex.norm)}。结果：${esc(ex.result)}。核验：全部抽取结果逐条回查原文。附件：数据卡、模型卡、训练日志。</div>
          <p>三句话收住这一讲：先不训练；训练改得越少越好；知道它学会了，靠一份按书（按作者、按卷宗）分出来的测试集和一份写清楚的模型卡。</p>`;
      }
      this.out(body + recNote(['讲义 5.4、结语', ...(D.sources.c04 || []).slice(0, 1)]));
    }
  }
  reg('w13-card', Card);

  /* ================= D20 贯穿：我的模型使用说明 ================= */
  const QUESTION = '什么时候值得为自己的材料训练一个模型，又怎样知道它学会了？';
  const WRONG = '"我从材料里随机抽一成做验证，模型得了 92 分，所以它学会了我的材料。"';
  const STAGES = [
    { id: 'task', name: '任务与候选', page: 'D04', q: '那件事是什么任务？先拿谁零样本试？', keys: ['task', 'input', 'output', 'candidates', 'zeroshot'] },
    { id: 'data', name: '标签与长尾', page: 'D05', q: '材料从哪来、许可是什么？标签按什么规范写？哪些类别是长尾？怎样抽查？', keys: ['source', 'norm', 'tail', 'noise'] },
    { id: 'split', name: '划分', page: 'D07', q: '按什么单位分训练、验证、测试？', keys: ['unit', 'unitWhy'] },
    { id: 'layer', name: '训练哪一层', page: 'D09', q: '要不要训练？动哪一层？结果能不能程序判对错？', keys: ['layer', 'verifiable'] },
    { id: 'tool', name: '工具与地点', page: 'D15', q: '用什么工具，在哪里训练？材料能不能离开本机？', keys: ['tool', 'where', 'unpublished'] },
    { id: 'test', name: '测试与部署', page: 'D17', q: '测试集上怎样考？转换、量化以后再考了吗？', keys: ['retest', 'deploy'] },
    { id: 'claim', name: '有限论断', page: 'D18', q: '你能说它"学会了"什么，到什么程度？', keys: ['claim', 'checks'] }];
  const UNITS = ['按书', '按作者或写工', '按卷宗或卷', '按行或按条随机'];
  const SELF = ['测试集里的书（作者、卷）一份也没进过训练', '成绩按类别分列，单列了长尾', '零样本的成绩也写了', '转换或量化以后又考了一次', '未刊材料没有离开本机', '训练配置与日志存好了'];
  const TLBL = { task: '任务', input: '输入', output: '输出', candidates: '候选模型', zeroshot: '零样本试的结果', source: '材料来源与许可', norm: '标签规范', tail: '长尾类别', noise: '抽查办法', unit: '划分单位', unitWhy: '为什么这样分', layer: '训练哪一层', verifiable: '能否由程序判对错', tool: '工具', where: '在哪里训练', unpublished: '未刊材料怎样处理', deploy: '转换、量化以后', retest: '测试集上怎样考', claim: '有限论断', checks: '自查' };
  function throughMd(R) {
    const L = [`# 我的模型使用说明（第十三周贯穿记录）`, '', `问题：${QUESTION}`, `待检查的回答：${WRONG}`, ''];
    STAGES.forEach((st, i) => { L.push(`## ${i + 1} ${st.name}（${st.page}）`, `${st.q}`, ''); st.keys.forEach((k) => L.push(`- ${TLBL[k] || k}：${R[k] || '（未填）'}`)); L.push(''); });
    L.push(`导出：${((t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`)(new Date())}（本机时间）`, '', '```json', JSON.stringify({ week: 13, through: R }), '```', '');
    return L.join('\n');
  }
  class Through extends Lab {
    defaults() { return { st: 0, msg: '' }; }
    get activeStep() { return this.s.st; }
    onStep(i) { this.set({ st: i, msg: '' }); }
    connectedCallback() { super.connectedCallback(); bindThrough(this); }
    badges() { return tier('静态', '学生自己的记录，存在本浏览器；不调用模型'); }
    onClick(e) {
      const t = e.target.closest('[data-st],[data-next],[data-exp],[data-clear],[data-ck]'); if (!t) return;
      if (t.dataset.st) this.set({ st: +t.dataset.st, msg: '' });
      if (t.dataset.next) this.set({ st: Math.min(STAGES.length - 1, this.s.st + 1), msg: '' });
      if (t.dataset.exp) download('第十三周_我的模型使用说明.md', throughMd(T.get()), 'text/markdown');
      if (t.dataset.clear && confirmClear(this)) { store.set(TKEY, { ...TDEF }); this.set({ st: 0, msg: '已清空。' }); }
      if (t.dataset.ck != null) { const c = new Set(T.get().checks.split('|').filter(Boolean)); c.has(t.dataset.ck) ? c.delete(t.dataset.ck) : c.add(t.dataset.ck); T.set({ checks: [...c].join('|') }); this.render(); }
    }
    async onChange(e) {
      const f = e.target.closest('[data-imp]')?.files?.[0]; if (!f) return;
      try {
        const txt = await f.text(); const m = txt.match(/```json\n([\s\S]*?)\n```/); const o = JSON.parse(m ? m[1] : txt);
        const r = o && o.week === 13 && o.through; if (!r || typeof r !== 'object') throw Error('不是第十三周的贯穿记录');
        const bad = Object.entries(r).find(([k, v]) => !(k in TDEF) || typeof v !== 'string'); if (bad) throw Error('有不认识的字段：' + bad[0]);
        store.set(TKEY, { ...TDEF, ...r }); this.set({ msg: '已导入，替换了原记录。' });
      } catch (err) { this.set({ msg: '导入失败，原记录未动：' + err.message }); }
    }
    stage(i, R) {
      const st = STAGES[i];
      const sum = (k) => esc(R[k] || '（未填）');
      if (st.id === 'task') return `<p>那件事：${field('task', R.task, '例如：从地方志人物传里抽出科第与仕履')}</p><p>输入 ${pick('input', R.input, ['文本', '图像', '表格'])} 输出 ${pick('output', R.output, ['标签', '文本', '向量', '框'])}</p><p>候选模型：${field('candidates', R.candidates, '两三个，写名字、许可证、能否本机跑')}</p><p>零样本怎样试：${field('zeroshot', R.zeroshot, '多少条、谁写答案、怎样算对')}</p>`;
      if (st.id === 'data') return `<p>材料来源与许可：${field('source', R.source, '公开数据集？许可？未刊材料？')}</p><p>录文或标签规范：${field('norm', R.norm, '照录原字形？异体字怎样处理？')}</p><p>长尾类别：${field('tail', R.tail, '罕见姓氏、地名、官名……')}</p><p>抽查办法：${field('noise', R.noise, '抽多少、记什么')}</p>`;
      if (st.id === 'split') return `<p>划分单位：${pick('unit', R.unit, UNITS)}</p>${R.unit === '按行或按条随机' ? `<p class="bad">这正是待检查的回答犯的错：同一部书、同一位写工的材料同时进了训练和验证。本讲导入：按书 ${pct(D.split.codh.mean.by_book_mean)}，随机 ${pct(D.split.codh.mean.random_mean)}（${go('D01', 'D01')}）。</p>` : ''}<p>为什么这样分：${field('unitWhy', R.unitWhy, '例如：将来要用在没见过的方志上，所以按方志分')}</p>`;
      if (st.id === 'layer') return `<p>${pick('layer', R.layer, ['不训练（提示、检索、限定格式）', 'LoRA 有监督微调', '继续预训练', '偏好或强化学习', '从零预训练'])}</p><p>结果能否程序判对错：${pick('verifiable', R.verifiable, ['能，写得出评分程序', '部分能', '不能'])}</p>`;
      if (st.id === 'tool') return `<p>工具：${field('tool', R.tool, '例如：MLX-LM 命令行；或 LlamaFactory 网页界面')}</p><p>材料含未刊部分：${pick('unpublished', R.unpublished, ['是', '否'])}　训练地点：${pick('where', R.where, ['本机', '学校或实验室服务器', '云端租用'])}</p>${R.unpublished === '是' && R.where === '云端租用' ? '<p class="bad">未刊材料不应上传到云端训练（讲义 4.4）。</p>' : ''}`;
      if (st.id === 'test') return `<p>测试集上怎样考、按什么类别分列：${field('retest', R.retest, '例如：19 篇测试传记，11 个单值字段逐项正确率，宰执任命另算，罕见官名单列')}</p><p>转换、量化以后：${field('deploy', R.deploy, '例如：转成 Q4_K_M 后再考一次，记下掉了几项')}</p>`;
      const ck = new Set(R.checks.split('|').filter(Boolean));
      return `<p>写下你的有限论断：它在什么材料上、什么任务上、做到什么程度；哪里还不行。</p>${field('claim', R.claim, '例如：在 19 篇未进训练的宋史列传上，11 个单值字段严格正确率 94%；宰執任命仍漏三成；没在墓志上试过', 4)}
        <p>自查：</p><ul class="w13-checks">${SELF.map((x) => `<li><label><input type="checkbox" data-ck="${esc(x)}" ${ck.has(x) ? 'checked' : ''}> ${esc(x)}</label></li>`).join('')}</ul>
        <p>汇总：任务 ${sum('task')}；划分 ${sum('unit')}；训练 ${sum('layer')}；地点 ${sum('where')}。模型卡草稿见 ${go('D18', 'D18')}。</p>`;
    }
    render() {
      const R = T.get(); const s = this.s; const st = STAGES[s.st];
      const done = (x) => x.keys.some((k) => (R[k] || '').trim());
      this.out(`<div class="w13-through"><aside><p><b>问题</b><br>${esc(QUESTION)}</p><p class="w13-wrong"><b>待检查的回答</b><br>${esc(WRONG)}</p>
          <ol>${STAGES.map((x, i) => `<li><button class="${i === s.st ? 'on' : ''}" data-st="${i}">${i + 1} ${esc(x.name)} ${done(x) ? '<span class="good">✓</span>' : ''}</button></li>`).join('')}</ol>
          <p class="w13-controls"><button data-exp="1">导出记录 .md</button><label class="w13-imp">导入 <input type="file" data-imp accept=".md,.json"></label><button data-clear="1">清空</button></p>${s.msg ? `<p class="sub">${esc(s.msg)}</p>` : ''}</aside>
        <section><h4>${s.st + 1} · ${esc(st.name)}：${esc(st.q)}　${go(st.page, '讲解页 ' + st.page)}</h4>${this.stage(s.st, R)}
          ${s.st < STAGES.length - 1 ? '<p class="w13-controls"><button class="primary" data-next="1">记下这一步，进入下一步 →</button></p>' : ''}</section></div>`);
    }
  }
  function confirmClear(lab) { const k = '_clr'; if (lab[k]) { lab[k] = false; return true; } lab[k] = true; lab.s.msg = '再点一次"清空"确认（不能撤回；可先导出）。'; lab.render(); return false; }
  reg('w13-through', Through);
})();
