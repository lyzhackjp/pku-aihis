/* 第九周页面组件（二）：D17、D18、D22、D23｜候选，未经教师确认｜2026-11-11 */
(() => {
  'use strict';
  const { esc, store, register, download } = window.Deck;
  const rerender = window.W9.render;
  const { L, Mat, Through, Model, badge, gateList, sourceBox, Lab, answerCell, handleCellClick, latestRun } = window.W9;
  const CARDS = window.W9_CARDS, SIM = window.W9_SIM, RES = (window.W9_PUBLIC || {}).resources || {};
  const fmt = (x, d = 3) => (x == null || Number.isNaN(x) ? '—' : (Math.round(x * 10 ** d) / 10 ** d).toString());
  const line = (pts, w, h, ymax = 1, color = '#164ec7') => { if (!pts.length) return ''; const dx = w / Math.max(1, pts.length - 1); return `<polyline fill="none" stroke="${color}" stroke-width="2" points="${pts.map((y, i) => `${(i * dx).toFixed(1)},${(h - (y / ymax) * h).toFixed(1)}`).join(' ')}"/>`; };

  /* ================= D17 《外交》 ================= */
  class DiplomacyLab extends Lab {
    defaults() { return { c: [[3, 3], [5, 1]], d: [1, 1], opp: '制裁者', moves: [], shares: { 守约者: 0.4, 背约者: 0.4, 制裁者: 0.2 } }; }
    render() {
      const nb = L.nashBargain(this.s.c.map((p, i) => ({ id: '合约' + '甲乙'[i], payoff: p })), this.s.d);
      const game = this.playGame();
      const pp = L.populationPayoffs(this.s.shares);
      const curve = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((z) => { const r = 1 - z; return { z, ...L.populationPayoffs({ 守约者: r / 2, 背约者: r / 2, 制裁者: z }) }; });
      const ymax = 5;
      const cols = [
        { title: '合约表', why: '两份合约与谈不成时的收益（教学构造的小表）。', body: `<table class="items"><tr><th></th><th>甲方</th><th>乙方</th></tr>${this.s.c.map((p, i) => `<tr><td>合约${'甲乙'[i]}</td>${p.map((v, j) => `<td><input data-c="${i},${j}" value="${v}" size="3"></td>`).join('')}</tr>`).join('')}<tr><td>谈不成</td>${this.s.d.map((v, j) => `<td><input data-d="${j}" value="${v}" size="3"></td>`).join('')}</tr></table>` },
        { title: '纳什议价', why: '选使"各自比谈不成多得多少"的乘积最大的合约。', body: `<table class="items">${nb.rows.map((r) => `<tr class="${nb.best && r.id === nb.best.id ? 'ok' : ''}"><td>${r.id}</td><td class="mono">(${r.payoff[0]}−${this.s.d[0]})×(${r.payoff[1]}−${this.s.d[1]}) = ${r.product ?? '不可行'}</td></tr>`).join('')}</table><p>选出：<b>${nb.best ? nb.best.id + ' (' + nb.best.payoff.join(',') + ')' : '—'}</b></p><p class="sub">DeepMind 的智能体每回合都在做这件事（讲义 4.4）。</p>` },
        { title: '三回合小游戏', why: '你是甲国；乙国由页面扮演。规则简化，数字为示例。', body: `<p>乙国是：<select data-o="opp">${['守约者', '背约者', '制裁者'].map((t) => `<option ${t === this.s.opp ? 'selected' : ''}>${t}</option>`).join('')}</select></p><p>${this.s.moves.length < 3 ? `第 ${this.s.moves.length + 1} 回合：<button data-mv="k">守约</button> <button data-mv="b">背约</button>` : `<button data-x="again">再来一局</button>`}</p><table class="items"><tr><th>回合</th><th>甲</th><th>乙</th><th>收益</th></tr>${game.log.map((g) => `<tr><td>${g.t}</td><td>${{ k: '守约', b: '背约', s: '制裁' }[g.a]}</td><td>${{ k: '守约', b: '背约', s: '制裁' }[g.b]}</td><td>${g.pay.map((x) => fmt(x, 1)).join(' / ')}</td></tr>`).join('')}</table><p>合计：甲 ${fmt(game.a, 1)}，乙 ${fmt(game.b, 1)}</p><p class="sub">双守 3/3；一方背约 5/0；双背 1/1；制裁者被背约后对其背约，付成本 0.5、使对方受罚 3。</p>` },
        { title: '种群对局', why: '制裁者比例上升，背约者的收益下降，守约者回升。', body: `${['守约者', '背约者', '制裁者'].map((t) => `<label class="w9-kv">${t}<input type="range" min="0" max="1" step="0.05" value="${this.s.shares[t]}" data-sh="${t}"> ${fmt(this.s.shares[t], 2)}</label>`).join('')}<table class="items">${Object.entries(pp).map(([t, v]) => `<tr><td>${t}</td><td>平均每局 ${fmt(v, 2)}</td></tr>`).join('')}</table>
            <svg viewBox="0 0 240 120" class="w9-svg"><rect width="240" height="120" fill="none" stroke="#ccc"/>${line(curve.map((c) => c['守约者']), 240, 120, ymax, '#2c6a3a')}${line(curve.map((c) => c['背约者']), 240, 120, ymax, '#c0392b')}${line(curve.map((c) => c['制裁者']), 240, 120, ymax, '#164ec7')}</svg><p class="sub">横轴：制裁者比例 0—0.6（其余守约、背约各半）。<span style="color:#2c6a3a">守约</span>　<span style="color:#c0392b">背约</span>　<span style="color:#164ec7">制裁</span></p>
            <p class="note-box">规则简化／数字为示例，不是《外交》本身。Kramár 等 2022 的"接近三倍"等结果据原文，不由这个小游戏产生。大模型对局（Duffy 2025、AI_Diplomacy）没有可拖动的比例：那里的规则来自模型训练。</p>` },
      ];
      rerender(this, window.Deck.flowShell(this.page(), cols, { active: this.s.moves.length ? 2 : 1 }));
    }
    playGame() {
      let a = 0, b = 0, bHurt = false; const log = [];
      this.s.moves.forEach((mv, t) => { const bAct = this.s.opp === '背约者' ? 'b' : (this.s.opp === '制裁者' && bHurt ? 's' : 'k'); const pb = bAct === 's' ? 'b' : bAct; let [x, y] = L.PAY[mv + pb]; if (bAct === 's') { y -= 0.5; x -= 3; } a += x; b += y; if (mv === 'b' && pb === 'k') bHurt = true; log.push({ t: t + 1, a: mv, b: bAct, pay: [x, y] }); });
      return { a, b, log };
    }
    onChange(e) {
      const t = e.target;
      if (t.dataset.c) { const [i, j] = t.dataset.c.split(',').map(Number); const c = this.s.c.map((r) => r.slice()); c[i][j] = +t.value; this.set({ c }); }
      if (t.dataset.d) { const d = this.s.d.slice(); d[+t.dataset.d] = +t.value; this.set({ d }); }
      if (t.dataset.o === 'opp') this.set({ opp: t.value, moves: [] });
    }
    onInput(e) { const t = e.target.dataset.sh; if (t) this.set({ shares: { ...this.s.shares, [t]: +e.target.value } }); }
    onClick(e) { const mv = e.target.dataset.mv; if (mv) this.set({ moves: [...this.s.moves, mv] }); if (e.target.dataset.x === 'again') this.set({ moves: [] }); }
  }
  register('diplomacy-lab', DiplomacyLab);

  /* ================= D18 Q 国逐句标注 ================= */
  class QinLab extends Lab {
    defaults() { return { counts: {} }; }
    render() {
      const S = RES.qin || [], T = Through.get().setting_labels, mine = (id) => T.find((x) => x.sentence_id === id && x.annotator === '本机')?.label;
      const LAB = ['史料', '理论', '已知结局'];
      const n = S.filter((s) => mine(s.id) === '已知结局').length, done = S.filter((s) => mine(s.id)).length;
      rerender(this, `<p class="sub">据 WarAgent 官方仓库 <span class="mono">src/history_setting/agent_profile_Warring.py</span>（Apache-2.0，2026-11-08 取得；源码中这一设定块的变量名就是 <span class="mono">Qin</span>）。中译为本课所作。</p>
        <table class="items w9-qin"><tr><th>栏目</th><th>原文</th><th>中译</th><th>来源（本人）</th><th>全班（导入或举手计数）</th></tr>
        ${S.map((s) => `<tr><td>${esc(s.field)}</td><td>${esc(s.sentence)}</td><td>${esc(s.translation)}</td><td class="nowrap">${LAB.map((l) => `<label><input type="radio" name="q-${s.id}" data-q="${s.id}" value="${l}" ${mine(s.id) === l ? 'checked' : ''}> ${l}</label>`).join('<br>')}</td>
          <td class="nowrap">${LAB.map((l) => { const imp = T.filter((x) => x.sentence_id === s.id && x.annotator !== '本机' && x.label === l).length, hand = +(this.s.counts[s.id + '|' + l] || 0); return `${l} <input data-cnt="${s.id}|${l}" value="${hand || ''}" size="2" placeholder="0">${imp ? `＋导入 ${imp}` : ''}`; }).join('<br>')}</td></tr>`).join('')}</table>
        <p class="w9-sum">本人已标 ${done}/${S.length} 句；"已知结局"占 <b>${S.length ? fmt(n / S.length, 2) : '—'}</b>　<span class="w9-badge calc">实际计算</span>　<button class="small" data-x="exp">导出本人标注</button> <button class="small" data-w9-import="settinglabels">导入各组标注</button></p>`);
    }
    onChange(e) {
      const t = e.target;
      if (t.dataset.q) { const s = (RES.qin || []).find((x) => x.id === t.dataset.q); Through.remove('setting_labels', (x) => x.sentence_id === s.id && x.annotator === '本机'); Through.add('setting_labels', { setting: 'WarAgent-Warring-Qin', field: s.field, sentence_id: s.id, sentence: s.sentence, translation: s.translation, label: t.value, annotator: '本机' }); }
      if (t.dataset.cnt) this.set({ counts: { ...this.s.counts, [t.dataset.cnt]: t.value } });
    }
    onClick(e) { if (e.target.dataset.x === 'exp') download('Q国设定标注.csv', 'sentence_id,sentence,label\n' + Through.get().setting_labels.filter((x) => x.annotator === '本机').map((x) => [x.sentence_id, JSON.stringify(x.sentence), x.label].join(',')).join('\n'), 'text/csv'); }
  }
  register('qin-lab', QinLab);

  /* ================= D22 机制卡与 ODD ================= */
  const MF = [['pattern', '要解释的格局', '史料中看到的、想要解释的分布或变化'], ['actors', '行动者', '谁；有哪些属性'], ['environment', '环境与制度', '约束是什么'], ['rules', '规则', '每个行动者怎样决定；写成"如果……就……"或交给大模型'], ['schedule', '时间推进', '一步多久；谁先动'], ['observation', '观测与检验', '记录什么；与哪种史料格局对照；零模型是什么']];
  const ODD = ['1. 目的与格局', '2. 实体、状态变量与尺度', '3. 过程概览与调度', '4. 设计概念', '5. 初始化', '6. 输入数据', '7. 子模型'];
  const ODD_DEFAULT = { '1. 目的与格局': 'pattern', '2. 实体、状态变量与尺度': 'actors', '3. 过程概览与调度': 'schedule', '4. 设计概念': 'rules', '5. 初始化': 'actors', '6. 输入数据': 'environment', '7. 子模型': 'rules' };
  class MechLab extends Lab {
    defaults() { return { id: 'mech-' + Date.now().toString(36), title: '', fields: {}, llm: false, odd: {} }; }
    render() {
      const f = (k) => this.s.fields[k] || { text: '', origin: [] };
      const filled = MF.filter(([k]) => f(k).text.trim()).length;
      const red = MF.filter(([k]) => f(k).origin.includes('已知结局'));
      const oddMap = { ...ODD_DEFAULT, ...this.s.odd }, oddEmpty = ODD.filter((o) => !oddMap[o] || !f(oddMap[o]).text.trim());
      rerender(this, `<div class="w9-toolbar"><label>题目 <input data-o="title" value="${esc(this.s.title)}" size="36" placeholder="如：清末留日学生与报刊论战的传播（预备题）"></label> <button class="small" data-x="save">记入贯穿页</button> <span class="sub">课上先填前四栏，后两栏课后补。</span></div>
        <div class="w9-two"><section class="w9-col"><header><b>机制卡</b>　已填 ${filled}/6</header>${MF.map(([k, lab, hint], i) => `<div class="w9-field ${f(k).origin.includes('已知结局') ? 'late' : ''}"><span>${lab}${i >= 4 ? '（课后）' : ''}</span><textarea data-mf="${k}" rows="2" placeholder="${esc(hint)}">${esc(f(k).text)}</textarea><div>${['史料', '理论', '已知结局'].map((o) => `<label><input type="checkbox" data-mo="${k}|${o}" ${f(k).origin.includes(o) ? 'checked' : ''}> ${o}</label>`).join(' ')}${k === 'rules' ? ` <label><input type="checkbox" data-o="llm" ${this.s.llm ? 'checked' : ''}> 规则交给大模型</label>` : ''}</div></div>`).join('')}</section>
        <section class="w9-col"><header><b>检查</b></header>${red.length ? `<p class="nil">来源标为"已知结局"：${red.map(([, l]) => l).join('、')}——这就是 WarAgent 那种把结局写进输入的风险所在（D18）。</p>` : '<p class="ok">没有栏目标为"已知结局"。</p>'}
          ${MF.filter(([k]) => f(k).text.trim() && !f(k).origin.length).length ? `<p class="nil">未标来源：${MF.filter(([k]) => f(k).text.trim() && !f(k).origin.length).map(([, l]) => l).join('、')}</p>` : ''}
          <h4>进阶：映射到 ODD 七项（Grimm 等 2020）</h4><table class="items">${ODD.map((o) => `<tr class="${oddEmpty.includes(o) ? 'late' : ''}"><td>${o}</td><td><select data-odd="${o}"><option value="">（空）</option>${MF.map(([k, l]) => `<option value="${k}" ${oddMap[o] === k ? 'selected' : ''}>${l}</option>`).join('')}</select></td></tr>`).join('')}</table>
          <p>${oddEmpty.length ? `空着的项：${oddEmpty.join('、')}` : 'ODD 七项都有对应内容。'}</p>${this.s.llm ? '<p class="note-box">第 4 项"设计概念"交给了大模型：规则不可见，须记录型号与温度（条件卡，D12）。</p>' : ''}
          <p class="sub">演示④小框架的 ODD 表见 D13 进阶。<span class="w9-badge calc">实际计算</span></p></section></div>`);
    }
    onInput(e) { const k = e.target.dataset.mf; if (k) { this.s.fields[k] = { ...(this.s.fields[k] || { origin: [] }), text: e.target.value }; store.set(this.key, this.s); clearTimeout(this.tm); this.tm = setTimeout(() => this.render(), 400); } if (e.target.dataset.o === 'title') { this.s.title = e.target.value; store.set(this.key, this.s); } }
    onChange(e) {
      const t = e.target;
      if (t.dataset.mo) { const [k, o] = t.dataset.mo.split('|'); const cur = this.s.fields[k] || { text: '', origin: [] }; this.s.fields[k] = { ...cur, origin: t.checked ? [...cur.origin, o] : cur.origin.filter((x) => x !== o) }; this.set({}); }
      if (t.dataset.o === 'llm') this.set({ llm: t.checked });
      if (t.dataset.odd) this.set({ odd: { ...this.s.odd, [t.dataset.odd]: t.value } });
    }
    onClick(e) { if (e.target.dataset.x === 'save') Through.add('mech_cards', { id: this.s.id, title: this.s.title, fields: this.s.fields, llm_rules: this.s.llm, odd: { ...ODD_DEFAULT, ...this.s.odd } }, 'id'); }
  }
  register('mech-lab', MechLab);

  /* ================= D23 结语与贯穿记录 ================= */
  const STAGES = [['史料包与时点', 'D09', (T) => T.packs.length], ['条件卡', 'D12', (T) => T.cards.length], ['运行记录', 'D01', (T) => T.runs.length], ['逐句标注', 'D08', (T) => T.labels.filter((l) => l.score != null || l.source_ref || l.type || l.circled).length], ['仿真记录', 'D13', (T) => T.sims.length], ['机制卡', 'D22', (T) => T.mech_cards.length], ['有限论断', 'D23', (T) => (T.claim.text ? 1 : 0)]];
  const CHECKLIST = ['论断只说到所用史料能支持的程度', '每条模拟输出都附了条件卡', '至少有一段回答做了逐句检查', '没有把模拟输出当作史料引用', '机制卡的每一栏都标了来源'];
  class Through9 extends Lab {
    get noShell() { return true; }
    defaults() { return { stage: 0, msg: '' }; }
    render() {
      const T = Through.get(), [name, page, cnt] = STAGES[this.s.stage];
      const body = {
        0: () => T.packs.map((p) => `<p><b>${esc(p.title)}</b>（${p.entries.length} 条）</p>`).join('') || '<p class="sub">尚无导入的史料包（在 D09 导入；预置史料包不必记录）。</p>',
        1: () => T.cards.map((c) => `<p><b>${esc(c.label || c.id)}</b>：${esc(c.person)}，${esc(c.timepoint)}；用途：${esc(c.purpose)}</p>`).join('') || '<p class="sub">在 D12 点"记入贯穿页"。</p>',
        2: () => `<table class="items"><tr><th>记录</th><th>性质</th><th>型号</th><th>时间</th><th>错误</th></tr>${T.runs.map((r) => `<tr><td class="mono">${esc(r.run_id)}</td><td>${esc(window.W9.MODE_LABEL[r.mode] || r.mode)}</td><td>${esc(r.model || '')}</td><td>${esc((r.date || '').slice(0, 16))}</td><td class="nil">${esc(r.error || '')}</td></tr>`).join('')}</table>`,
        3: () => { const by = {}; T.labels.forEach((l) => { (by[l.run_id] = by[l.run_id] || []).push(l); }); return Object.entries(by).map(([id, ls]) => { const s = L.timepointScore(ls); return `<p class="mono">${esc(id)}：${ls.length} 句；L = ${fmt(s.L)}；无依据 ${s.noSource}</p>`; }).join('') || '<p class="sub">在 D05、D08 标注。</p>'; },
        4: () => T.sims.map((s) => `<p><b>${esc(s.sim_id)}</b>：${s.steps.length} 步，驱动 ${esc(s.setup.driver.preset)}</p>`).join('') || '<p class="sub">在 D13 运行或载入。</p>',
        5: () => T.mech_cards.map((m) => `<p><b>${esc(m.title || m.id)}</b>：${Object.values(m.fields || {}).filter((f) => f.text).length}/6 栏</p>`).join('') || '<p class="sub">在 D22 点"记入贯穿页"。</p>',
        6: () => `<textarea data-claim rows="4" style="width:100%" placeholder="写一句有限论断：用了哪些模拟、核对了什么、能说到哪一步。">${esc(T.claim.text)}</textarea>${CHECKLIST.map((c) => `<label class="w9-confirm"><input type="checkbox" data-ck="${esc(c)}" ${T.claim.checklist[c] ? 'checked' : ''}> ${esc(c)}</label>`).join('')}`,
      }[this.s.stage]();
      rerender(this, `<div class="through"><div class="through-main"><h3>${this.s.stage + 1} · ${esc(name)}　<a href="#${page}" class="sub">讲解页 ${page}</a></h3><div class="through-pane">${body}</div></div>
        <div class="through-rail"><p><b>问题</b>：让模型替古人说话、替社会推演，得到的是什么？凭什么可以进入历史解释？</p>
          <div class="stage-grid">${STAGES.map(([n, , c], i) => `<button data-stage="${i}" class="${i === this.s.stage ? 'on' : ''} ${c(T) ? 'done' : ''}">${i + 1} ${esc(n)}（${c(T)}）</button>`).join('')}</div>
          <div class="through-actions"><button data-x="json">导出记录 .json（不含 Key）</button><button data-x="md">导出 .md</button><label class="pack-btn small">恢复记录<input type="file" accept=".json" data-imp hidden></label><button data-x="clear">清空本机记录</button></div><p class="${this.s.msg.startsWith('已') ? 'ok' : 'nil'}">${esc(this.s.msg)}</p>
          <p class="sub">记录只存在本浏览器；导出文件由学生保存。</p></div></div>`);
    }
    async onChange(e) {
      const t = e.target;
      if (t.dataset.imp !== undefined && t.files?.[0]) { const r = Through.import(await t.files[0].text()); this.set({ msg: r.ok ? '已恢复记录。' : '未恢复，保留原记录：' + r.error }); }
      if (t.dataset.ck) { const T = Through.get(); T.claim.checklist[t.dataset.ck] = t.checked; Through.save(); }
    }
    onInput(e) { if (e.target.dataset.claim !== undefined) { Through.get().claim.text = e.target.value; clearTimeout(this.tm); this.tm = setTimeout(() => Through.save(), 400); } }
    onClick(e) {
      const st = e.target.dataset.stage; if (st) return this.set({ stage: +st });
      const x = e.target.dataset.x;
      if (x === 'json') download(`第九周贯穿记录_${new Date().toISOString().slice(0, 10)}.json`, Through.export(), 'application/json');
      if (x === 'md') { const T = Through.get(); download('第九周贯穿记录.md', `# 第九周贯穿记录\n\n导出时间：${new Date().toISOString()}\n\n## 有限论断\n\n${T.claim.text}\n\n## 运行记录（${T.runs.length}）\n\n${T.runs.map((r) => `- ${r.run_id}｜${window.W9.MODE_LABEL[r.mode] || r.mode}｜${r.model || ''}｜${(r.date || '').slice(0, 16)}`).join('\n')}\n\n## 机制卡（${T.mech_cards.length}）\n\n${T.mech_cards.map((m) => `### ${m.title || m.id}\n\n${MF.map(([k, l]) => `- ${l}：${m.fields?.[k]?.text || ''}（来源：${(m.fields?.[k]?.origin || []).join('、')}）`).join('\n')}`).join('\n\n')}\n`); }
      if (x === 'clear' && confirm('清空本浏览器中的第九周记录？')) { Through.clear(); this.set({ msg: '已清空。' }); }
    }
  }
  register('w9-through', Through9);
})();
