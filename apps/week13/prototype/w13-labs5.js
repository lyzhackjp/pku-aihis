/* 第十三周讲解页与贯穿页：D18 模型卡、D20 贯穿｜候选，未经教师确认｜2026-12-08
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

  window.W13.through = T;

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
