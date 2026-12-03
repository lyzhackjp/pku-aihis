/* 第十二周页面组件（四）：D14 人工测试（R-13）；D25 从机制卡到程序；带校验与重试的固定抽取流程｜候选，未经教师确认｜2026-12-03
 * 公开构建只含教学构造的样例；第七周、第九周的材料由教师在课堂现场"导入本机材料包"（存于本浏览器，不进公开站点）。 */
(() => {
  'use strict';
  const { register, store } = window.Deck;
  const { esc, tier, Lab, term, castTabs, download, recMeta, recLine, recShot, pending } = window.W12;

  /* ---------- 教学构造样例（虚构，便于不导入材料包时也能操作） ---------- */
  const DEMO = {
    format: 'w12-d25-pack/v1', title: '教学构造样例（虚构）', note: '人物、年份与机制卡都是为讲解编的，不出自任何史料。',
    mech_cards: [{ id: 'demo-school', title: '某省新式学堂开办先后（教学构造）', source: '本页虚构',
      fields: {
        pattern: { text: '各县新式学堂的开办，先在通商口岸附近的县出现，再向内地扩散', origin: ['史料'] },
        actors: { text: '县（属性：离口岸的距离、士绅人数、有无书院可改）', origin: ['史料'] },
        environment: { text: '省里的学务章程；经费只能从本县筹措', origin: ['史料'] },
        rules: { text: '如果邻县已办学、且本县士绅人数超过某个门槛，就在下一年开办', origin: ['理论'] },
        schedule: { text: '一步一年；各县同时决定', origin: ['理论'] },
        observation: { text: '记录各县开办年份，与方志所载开办年份对照；零模型：各县开办年份随机', origin: ['已知结局'] },
      } }],
    extraction: {
      title: '人物记录抽取（教学构造）', note: '五条虚构的原文片段；"模型输出"是为展示三种路径而编的，不是实际运行结果。',
      fields: [{ name: 'name', label: '姓名', type: 'str', required: true }, { name: 'year', label: '生年（公历）', type: 'int', min: 1868, max: 1912 }, { name: 'page', label: '页码', type: 'int', min: 1, max: 9999 }],
      records: [
        { id: 'r1', excerpt: '甲某，明治二十年生于某县。', page: 12, attempts: [{ name: '甲某', year: 1887, page: 12 }], gold: { name: '甲某', year: 1887, page: 12 } },
        { id: 'r2', excerpt: '乙某，明治四十五年七月生。', page: 15, attempts: [{ name: '乙某', year: 1945, page: 15 }, { name: '乙某', year: 1912, page: 15 }], gold: { name: '乙某', year: 1912, page: 15 } },
        { id: 'r3', excerpt: '丙某，明治三年生。', page: 21, attempts: [{ name: '丙某', year: '明治三年', page: 21 }, { name: '丙某', year: 1870, page: 21 }], gold: { name: '丙某', year: 1870, page: 21 } },
        { id: 'r4', excerpt: '丁某，大正二年生。', page: 30, attempts: [{ name: '丁某', year: 1913, page: 30 }, { name: '丁某', year: 1913, page: 30 }, { name: '丁某', year: 1913, page: 30 }], gold: { name: '丁某', year: 1913, page: 30 } },
        { id: 'r5', excerpt: '戊某，明治十四年生。', page: 33, attempts: [{ name: '戊某', year: 1880, page: 33 }], gold: { name: '戊某', year: 1881, page: 33 } },
      ] },
  };

  /* ---------- 本机材料包 ---------- */
  const KEY = 'd25-pack';
  function normalize(j) {
    if (!j || typeof j !== 'object') throw new Error('不是 JSON 对象');
    if (j.format === 'w09-through/v1') {   // 第九周贯穿记录导出：只取机制卡
      const cards = (j.mech_cards || []).map((c, i) => ({ id: c.id || 'w9-' + i, title: c.title || `第九周机制卡 ${i + 1}`, fields: c.fields || {}, source: '第九周贯穿记录' }));
      if (!cards.length) throw new Error('这份第九周贯穿记录里没有机制卡');
      return { format: 'w12-d25-pack/v1', title: '第九周贯穿记录中的机制卡', mech_cards: cards };
    }
    if (j.format !== 'w12-d25-pack/v1') throw new Error('format 应为 w12-d25-pack/v1，或第九周贯穿记录 w09-through/v1');
    for (const r of j.extraction?.records || []) if (!Array.isArray(r.attempts)) throw new Error(`记录 ${r.id || ''} 缺 attempts`);
    return j;
  }
  const loaded = () => { try { const j = store.get(KEY, null); return j ? normalize(j) : null; } catch { return null; } };

  /* ---------- 乙五：机制卡的每一栏，在程序里变成什么 ---------- */
  const MF = [['pattern', '要解释的格局'], ['actors', '行动者'], ['environment', '环境与制度'], ['rules', '规则'], ['schedule', '时间推进'], ['observation', '观测与检验']];
  const DEST = [['', '（未选）'], ['struct', '数据结构与更新函数'], ['config', '配置参数（附出处）'], ['e2e', '端到端测试'], ['prop', '属性测试'], ['after', '只作事后对照（不进测试）']];
  const FITS = { pattern: ['e2e'], actors: ['struct'], environment: ['config'], rules: ['struct', 'prop'], schedule: ['struct'], observation: ['e2e'] };
  const isKnown = (f) => (f?.origin || []).includes('已知结局');
  function judge(k, f, d) {
    if (!d) return '';
    if (isKnown(f) && (d === 'e2e' || d === 'prop')) return { bad: true, msg: '这一栏标了"已知结局"：写成测试，就等于先定了结论再调参数（扩充部分乙五）。改放"只作事后对照"。' };
    if (isKnown(f) && d === 'after') return { ok: true, msg: '对：已知结局只用于事后对照。' };
    if ((FITS[k] || []).includes(d)) return { ok: true, msg: '对' };
    return { warn: true, msg: `通常放在"${DEST.find(([v]) => v === FITS[k][0])[1]}"` };
  }
  function skeleton(card, map) {
    const at = (d) => MF.filter(([k]) => map[k] === d).map(([k, l]) => `${l}：${card.fields[k]?.text || '（空）'}`);
    const block = (h, xs) => `${h}\n${xs.length ? xs.map((x) => '  # ' + x).join('\n') : '  # （还没放进来）'}`;
    return [block('# model.py：数据结构与更新函数', at('struct')), block('# config.toml：参数与出处（与代码分开存放）', at('config')), block('# tests/test_e2e.py：给定初始条件，应能（或不能）产生的格局', at('e2e')), block('# tests/test_props.py：规则的含义写成性质', at('prop')), block('# notes/对照.md：已知结局，只在事后对照', at('after'))].join('\n\n');
  }

  /* ---------- 乙六：校验与重试 ---------- */
  function check(v, fd) {
    if (v == null || v === '') return fd.required ? '缺少' : null;
    if (fd.type === 'int') { if (!Number.isInteger(v)) return `应为整数，得到 ${JSON.stringify(v)}`; if (fd.min != null && v < fd.min) return `小于下限 ${fd.min}`; if (fd.max != null && v > fd.max) return `大于上限 ${fd.max}`; }
    if (fd.type === 'str' && typeof v !== 'string') return `应为文字，得到 ${JSON.stringify(v)}`;
    if (fd.pattern && typeof v === 'string' && !new RegExp(fd.pattern).test(v)) return `不合格式 ${fd.pattern}`;
    return null;
  }
  function runRecord(rec, fields) {
    const path = [];
    for (let i = 0; i < rec.attempts.length; i++) {
      const errs = fields.map((fd) => [fd, check(rec.attempts[i][fd.name], fd)]).filter(([, e]) => e);
      path.push({ i, value: rec.attempts[i], errs });
      if (!errs.length) return { ok: true, at: i, path, value: rec.attempts[i] };
    }
    return { ok: false, path };
  }

  class D25 extends Lab {
    defaults() { return { tab: 'mech', card: 0, map: {}, rules: {}, open: null }; }
    get activeStep() { return this.s.tab === 'mech' ? 0 : 1; }
    onStep(i) { this.set({ tab: i ? 'extract' : 'mech' }); }
    pack() { return loaded(); }
    render() {
      const P = this.pack(); const s = this.s;
      const head = `<div class="w12-packbar">${P ? `<span class="pack-ok">已载入本机材料包：${esc(P.title || '')}</span> <button class="small" data-clear>移除本机材料包</button>` : `<span class="sub">未载入本机材料包，下面用的是${tier('教学构造')}的虚构样例。第七周、第九周的材料不在公开课件中，课堂现场由教师导入。</span>`}
        <label class="pack-btn small">导入本机材料包<input type="file" accept=".json,application/json" data-pack hidden></label> <button class="small" data-tpl>下载材料包模板</button><span class="sub" data-msg></span></div>`;
      const cards = (P?.mech_cards?.length ? P.mech_cards : DEMO.mech_cards); const ex = P?.extraction || DEMO.extraction; const fromPack = { cards: !!P?.mech_cards?.length, ex: !!P?.extraction };
      let body;
      if (s.tab === 'mech') {
        const card = cards[Math.min(s.card, cards.length - 1)]; const map = s.map[card.id] || {};
        const done = MF.filter(([k]) => map[k]).length; const bad = MF.some(([k]) => judge(k, card.fields[k], map[k])?.bad);
        body = `<div class="w12-two"><section><h4>一　机制卡 ${fromPack.cards ? tier('静态', '本机材料包') : tier('教学构造')}</h4>
          ${cards.length > 1 ? `<p><select data-card>${cards.map((c, i) => `<option value="${i}" ${i === s.card ? 'selected' : ''}>${esc(c.title)}</option>`).join('')}</select></p>` : `<p><b>${esc(card.title)}</b></p>`}
          <table class="items w12-mech">${MF.map(([k, l]) => { const f = card.fields[k] || { text: '', origin: [] }; const j = judge(k, f, map[k]); return `<tr class="${j?.bad ? 'badrow' : j?.ok ? 'okrow' : ''}"><th>${l}</th><td>${esc(f.text || '（空）')}<br><span class="sub">来源：${esc((f.origin || []).join('、') || '未标')}</span></td><td><select data-dest="${k}">${DEST.map(([v, t]) => `<option value="${v}" ${map[k] === v ? 'selected' : ''}>${t}</option>`).join('')}</select>${j ? `<br><span class="${j.bad ? 'nil' : j.ok ? 'ok' : 'warn'}">${esc(j.msg)}</span>` : ''}</td></tr>`; }).join('')}</table>
          <p class="sub">已放 ${done}／6。${bad ? '<b class="nil">有一栏"已知结局"被写进了测试。</b>' : ''}机制卡的六栏照第九周 D22；来源分史料、理论、已知结局三类。</p></section>
          <section><h4>二　程序骨架 ${tier('实际计算', '按左边的选择生成')}</h4><pre class="srcbox">${esc(skeleton(card, map))}</pre>
          <p class="sub">属性测试写规则的含义（例如"没有新规则时，已开办的县数只增不减"）；${term('测试', '端到端测试')}给定史料所载的初始条件，看能否产生要解释的格局。已知结局只在事后对照，不作测试的期望值（扩充部分乙五）。</p></section></div>`;
      } else {
        const fields = ex.fields.map((fd) => ({ ...fd, ...(s.rules[fd.name] || {}) }));
        const res = ex.records.map((r) => ({ r, out: runRecord(r, fields) }));
        const RT = ex.retry !== false; const AL = (i) => `第 ${i + 1} ${RT ? '次' : '份'}输出${ex.attempt_labels?.[i] ? `（${esc(ex.attempt_labels[i])}）` : ''}`;
        const okN = res.filter((x) => x.out.ok).length; const retried = res.filter((x) => x.out.ok && x.out.at > 0).length;
        const acc = fields.map((fd) => { const n = res.filter((x) => x.r.gold && fd.name in x.r.gold).length; const c = res.filter((x) => x.out.ok && x.r.gold && JSON.stringify(x.out.value[fd.name]) === JSON.stringify(x.r.gold[fd.name])).length; return { fd, n, c }; });
        const op = s.open != null ? res[s.open] : null;
        body = `<div class="w12-two"><section><h4>一　校验规则 ${tier('实际计算')}</h4>
          <table class="items">${fields.filter((fd) => fd.type === 'int').map((fd) => `<tr><th>${esc(fd.label)}</th><td>整数，从 <input type="number" data-rule="${fd.name}|min" value="${fd.min ?? ''}" style="width:6em"> 到 <input type="number" data-rule="${fd.name}|max" value="${fd.max ?? ''}" style="width:6em"></td></tr>`).join('')}</table>
          <p class="sub">改上下限，右边立刻重算。规则写在程序里，不靠模型自觉遵守（讲义 2.2"能确定的部分就做成确定的"）。</p>
          <h4>二　每条记录走了哪条路 ${fromPack.ex ? tier('预存回放', '本机材料包里的模型输出') : tier('教学构造', '虚构的模型输出')}</h4>${ex.retry === false ? `<p class="sub">这批输出不是一次调用的重试，而是${esc((ex.attempt_labels || []).join('、') || '几次独立运行')}的预存结果；页面依次校验，第一份合格的写入结果。</p>` : ''}
          <table class="items">${res.map((x, i) => `<tr class="${x.out.ok ? (x.out.at ? '' : 'okrow') : 'badrow'}" data-open="${i}" style="cursor:pointer"><td>${esc(x.r.id)}</td><td>${esc(String(x.r.excerpt).slice(0, 24))}${String(x.r.excerpt).length > 24 ? '…' : ''}</td><td>${x.out.ok ? (x.out.at ? (RT ? `重试后合格（第 ${x.out.at + 1} 次）` : `第 ${x.out.at + 1} 份才合格`) : (RT ? '一次合格' : '第 1 份合格')) : `<span class="nil">失败（${x.r.attempts.length} ${RT ? '次' : '份'}都不合格）</span>`}</td></tr>`).join('')}</table>
          <p>合格 ${okN}／${res.length}（其中${RT ? '重试后' : '换用后一份输出才'}合格 ${retried}）；失败 ${res.length - okN}。</p></section>
          <section><h4>三　点一条看经过</h4>${op ? `<p><b>${esc(op.r.id)}</b>　原文：${esc(op.r.excerpt)}${op.r.page ? `（第 ${esc(op.r.page)} 页）` : ''}</p>
            <ol>${op.out.path.map((p) => `<li>${AL(p.i)}：<code>${esc(JSON.stringify(p.value))}</code>${p.errs.length ? `<br><span class="nil">不合格：${p.errs.map(([fd, e]) => `${esc(fd.label)}${esc(e)}`).join('；')}</span>${p.i < op.r.attempts.length - 1 ? (RT ? '<br><span class="sub">带着这条错误信息重试</span>' : '<br><span class="sub">改用下一份预存输出</span>') : (RT ? '<br><b class="nil">重试用完，明确报失败，不写入结果</b>' : '<br><b class="nil">几份都不合格，明确报失败，不写入结果</b>')}` : '<br><span class="ok">合格，写入结果</span>'}</li>`).join('')}</ol>
            ${op.r.gold ? `<p class="sub">人工核定：<code>${esc(JSON.stringify(op.r.gold))}</code>${op.r.note ? `<br>${esc(op.r.note)}` : ''}${op.out.ok && JSON.stringify(op.out.value) !== JSON.stringify(op.r.gold) ? ' <b class="warn">通过了校验，却和人工核定不一致：校验只管格式与范围，管不了对错。</b>' : ''}</p>` : ''}` : '<p class="sub">点左边表格里的一行。</p>'}
          <h4>四　按字段的正确率 ${tier('实际计算')}</h4><table class="items">${acc.map((a) => `<tr><td>${esc(a.fd.label)}</td><td>${a.c}／${a.n}</td><td>${a.n ? (100 * a.c / a.n).toFixed(0) + '%' : '—'}</td></tr>`).join('')}</table>
          <p class="sub">正确率 ＝ 该字段写入结果且与人工核定一致的条数 ／ 样本条数；失败的记录不算正确。${esc(ex.note || '')}</p></section></div>`;
      }
      this.out(head + body);
    }
    onChange(e) {
      const t = e.target;
      if (t.dataset.card !== undefined) return this.set({ card: +t.value });
      if (t.dataset.dest) { const P = this.pack(); const cards = P?.mech_cards?.length ? P.mech_cards : DEMO.mech_cards; const card = cards[Math.min(this.s.card, cards.length - 1)]; const m = { ...this.s.map }; m[card.id] = { ...(m[card.id] || {}), [t.dataset.dest]: t.value }; return this.set({ map: m }); }
      if (t.dataset.rule) { const [f, k] = t.dataset.rule.split('|'); const r = { ...this.s.rules }; r[f] = { ...(r[f] || {}), [k]: t.value === '' ? null : +t.value }; return this.set({ rules: r }); }
      if (t.dataset.pack !== undefined && t.files[0]) {
        const msg = this.querySelector('[data-msg]');
        t.files[0].text().then((x) => { try { const j = normalize(JSON.parse(x)); store.set(KEY, j); this.set({ card: 0, open: null }); } catch (er) { msg.textContent = '　未载入（原有内容未改动）：' + er.message; } });
      }
    }
    onClick(e) {
      const t = e.target;
      const row = t.closest('[data-open]'); if (row) return this.set({ open: +row.dataset.open }, { persist: false });
      if (t.dataset.clear !== undefined) { store.del(KEY); return this.set({ card: 0, open: null }); }
      if (t.dataset.tpl !== undefined) download('w12-d25-pack.模板.json', JSON.stringify(DEMO, null, 1), 'application/json');
    }
  }
  register('w12-d25', D25);

  /* ---------- D14 人工测试：换一台电脑（R-13） ---------- */
  const PHASE = [[0, 1, 2, 3], [4, 5, 6, 7, 8, 9], null, null];
  class D14 extends Lab {
    defaults() { return { step: 0, mine: '' }; }
    get activeStep() { return this.s.step; }
    onStep(i) { this.set({ step: i }); }
    render() {
      const m = recMeta('R-13');
      if (m.status === 'pending') return this.out(pending('R-13', '在第二台电脑上从下载到运行'));
      const st = m.steps || []; const k = this.s.step;
      const show = k < 2 ? st.filter((x) => PHASE[k].includes(x.n)) : st.filter((x) => x.stuck);
      const rows = show.map((x) => `<tr class="${x.stuck ? 'badrow' : 'okrow'}"><td>${x.n}</td><td>${esc(x.what)}</td><td>${esc(x.result)}</td>${k < 3 ? `<td>${x.stuck ? `<b class="nil">${esc(x.stuck)}</b>` : '—'}</td>` : `<td>${esc(x.stuck)}</td><td>${esc(x.fix)}</td>`}</tr>`).join('');
      const head = k < 3 ? '<tr><th>步</th><th>做了什么</th><th>实际结果</th><th>卡住之处</th></tr>' : '<tr><th>步</th><th>做了什么</th><th>实际结果</th><th>卡住之处</th><th>改进；能写成的回归测试</th></tr>';
      const shots = castTabs(Object.entries(m.screenshots || {}).map(([f, cap]) => ({ label: f.replace(/^R-13_|\.png$/g, '').replace('step', '第 ').replace('-sync', ' 步 uv sync') + (f.includes('sync') ? '' : ' 步'), html: recShot('R-13', f, cap) })));
      const tx = Object.entries(m.files || {}).find(([f]) => f.endsWith('.txt'));
      this.out(`${recLine(m)}
        <div class="w12-two"><section><table class="items">${head}${rows}</table>
          ${k === 3 ? `<p class="sub">“卡住之处”由 Claude 据记录整理，待教师复核；教师录制时没有另写卡住之处的文件。</p>
          <p><label>你想到的、开发者自己没试过的一个问题：<br><textarea data-mine rows="2" style="width:100%" placeholder="如：图像网址里有中文；网络中途断开；输出文件已存在">${esc(this.s.mine)}</textarea></label></p>` : ''}
          <p class="sub">${esc(m.observed || '')}</p>
          <details><summary>局限：这次录制能说明什么、不能说明什么</summary><p class="sub">${esc(m.machine || '')}。${esc(m.limit || '')}</p></details></section>
        <section>${shots}${tx ? `<details><summary>文字记录（已清理）</summary><pre class="srcbox">${esc(tx[1])}</pre></details>` : ''}</section></div>
        <p class="sub">本页的${term('环境')}问题：同一份代码，在开发者的电脑上能跑，换一台电脑先卡在“该装什么、怎么装”。</p>`);
    }
    onInput(e) { if (e.target.dataset.mine !== undefined) this.set({ mine: e.target.value }, { redraw: false }); }
  }
  register('w12-d14', D14);

})();
