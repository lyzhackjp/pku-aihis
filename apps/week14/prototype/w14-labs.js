/* 第十四周各页组件｜候选，未经教师确认｜Claude（lesson-agent，lesson-demo），2026-12-15
 * 一个组件 <w14-page pid="Dxx">，按页号分派；页面状态只在内存。所有数字取自 W14_PUBLIC，页面内的计数与检查为实际计算。
 * 交互约定（前端审阅后修订）：点击只处理按钮；文本框、下拉框、滑块等控件由 render() 统一补上唯一的 name，借外壳的焦点恢复；
 * 结果区标 data-res，内容变化时短暂闪烁。 */
(() => {
  'use strict';
  const { esc, rerender } = window.Deck;
  const W = window.W14, D = W.D;
  const S = {};
  const st = (pid, init) => (S[pid] ||= init);
  const link = (u, t) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t || '原页')}</a>` : '';
  const empty = (msg) => `<div class="emptynote">${esc(msg)}</div>`;
  const tw = (h) => `<div class="tw">${h}</div>`; // 表格外包：窄屏可横向滚动
  const R = {};

  /* D00 封面：中心问题、六部分入口与运行性质图例（照前几周的 hero 封面） */
  const PARTS = [['一', '问题与检索', 'S0—S1'], ['二', '阅读与材料', 'S2—S3'], ['三', '分析与论证', 'S4'], ['四', '起草与修改', 'S5—S6'], ['五', '核注、格式与模拟评审', 'S7—S8'], ['六', '投稿包与真实回顾', 'S9']];
  const TIERS = [['实际计算', 'ok', '页面或宿主按记录现场算出（计数、比对、检查）'], ['实际运行', 'pend', '课前在论文工作区真实调用的工具或模型，附运行号与模型'], ['预存回放', '', '课前真实运行的保存结果，注明模型与日期'], ['教学构造', 'err', '人工示意：十站表、提示词卡片、对照表']];
  R.D00 = () => {
    const s = st('D00', { tier: '' });
    const pages = (window.DECK_DATA?.pages || []).filter((p) => p.id !== 'D00');
    const partOf = (p) => (p.kicker.match(/\s([一二三四五六])\s/) || [])[1] || (/结语/.test(p.kicker) ? '结' : '');
    const first = (k) => pages.find((p) => partOf(p) === k);
    const n = (k) => pages.filter((p) => partOf(p) === k).length;
    const inTier = (t) => pages.filter((p) => p.mode.split(/[＋｜]/).some((x) => x.trim().startsWith(t)));
    const sel = s.tier ? inTier(s.tier) : [];
    return `<div class="hero-lab w14-hero"><div>
        <p class="hero-title">AI 进入论文流程以后，我怎样知道每一步做到了哪里，读者又怎样从终稿查回我的问题、材料与判断？</p>
        <p class="hero-lead">这一讲把前十三讲串成一条从问题到投稿的流程：十站、门与三份记录；再从一个空的论文文件夹出发真跑一遍，交出一篇课程论文、一份使用说明和一个出处材料包。</p></div>
      <div class="hero-claim"><small>六部分（点进第一页）</small>
        <div class="hero-path">${PARTS.map(([k, t, st2]) => { const f = first(k); return f ? `<a href="#${f.id}"><b>${k}　${esc(t)}</b> <small>${st2}｜${n(k)} 页</small></a>` : ''; }).join('')}
          ${first('结') ? `<a href="#${first('结').id}"><b>结语</b> <small>覆盖对照与提示词卡片｜${n('结')} 页</small></a>` : ''}<a href="#D00M"><b>先看地图</b> <small>D00M 十站与三种实现</small></a></div>
        <p class="w14-hero-line">各页右上角标明结果的来历（点一档，列出各页；一页可兼两档）：</p>
        <ul class="w14-legend">${TIERS.map(([t, c, d]) => `<li><button class="tag ${c} ${s.tier === t ? 'cur' : ''}" data-ctier="${t}">${t}</button> ${esc(d)} <span class="sub">${inTier(t).length} 页</span></li>`).join('')}</ul>
        ${s.tier ? `<p class="w14-hero-list" data-res="ct">${sel.map((p) => `<a href="#${p.id}">${p.id}</a>`).join('　')}</p>` : ''}
        <p class="w14-hero-status">涉及教师草稿与演示论文正文的页，线上只显示占位；课上由教师从顶栏导入本机材料包。</p></div></div>`;
  };

  /* D00M 十站与三种实现 */
  R.D00M = () => {
    const s = st('D00M', { k: -1, impl: 'L2' });
    const who = {
      L0: { S0: '作者', S1: '作者＋一个聊天窗口', S2: '作者', S3: '作者', S4: '作者', S5: '作者', S6: '作者＋聊天窗口', S7: '作者', S8: '作者＋聊天窗口', S9: '作者' },
      L1: { S0: '作者', S1: '作者', S2: '读证员', S3: '读证员', S4: '框架顾问', S5: '作者', S6: '框架顾问', S7: '读证员', S8: '框架顾问＋读证员', S9: '作者' },
      L2: { S0: '作者（框架提替代表述）', S1: '检索职能', S2: '读证职能', S3: '读证职能', S4: '框架职能＋插件', S5: '作者', S6: '框架职能', S7: '读证职能＋citecheck', S8: '审稿人甲、乙', S9: '宿主生成草稿，作者写责任声明' } }[s.impl];
    const cur = s.k >= 0 ? W.ST[s.k] : null;
    const mid = `<div class="why">一个论文文件夹、三份记录（流程卡、AI 使用日志、引注表）与十道门；实现方式可以不同，“做什么、留什么”不变。</div>
      <div class="try">动手观察：切换 L0、L1、L2，只有高亮的最后一列变化；拖动滑块，左栏文件夹按运行记录逐站长出来。</div>
      <div class="ctl">推进到 <input type="range" min="-1" max="9" value="${s.k}" data-k style="width:260px"> <b data-klabel>${cur || '空文件夹'}</b></div>
      <div class="ctl">实现方式 ${['L0', 'L1', 'L2'].map((x) => `<label><input type="radio" name="d00-impl" value="${x}" ${s.impl === x ? 'checked' : ''} data-impl> ${x}</label>`).join(' ')}
        <span class="sub">L0 纸笔或本地文档＋一个聊天窗口；L1 两个智能体；L2 指挥＋职能（本演示）</span></div>
      ${tw(`<table><tr><th>站</th><th>名称</th><th>过门前必须回答</th><th class="hlcol">谁来做（${s.impl}）</th></tr>
      ${D.stations.map((x, i) => `<tr class="${i === s.k ? 'cur' : ''}"><td>${x.id}</td><td>${esc(x.name)}</td><td>${esc(x.gate)}</td><td class="hlcol" data-res="who-${x.id}">${esc(who[x.id])}</td></tr>`).join('')}</table>`)}`;
    return W.three(cur, mid);
  };

  /* D01 问题卡三版 */
  R.D01 = () => {
    const s = st('D01', { q: 'B' });
    const qb = D.S1.queries.filter((q) => /^B/.test(q.id));
    const P = (q) => q.params || {};
    const plans = {
      A: { name: 'Q-A 两个时刻', text: '议会怎样说明“皇统”：1946 年皇室典范审议与 2005—2026 年皇位继承论争的比较', real: false,
        rows: [['—', '皇統、男系、皇位繼承', '（不限）', '第 90—91 回帝国议会', '1946 年的说明'], ['—', '皇位継承、皇室典範', '（不限）', '第 162—165 回、第 221 回国会', '2005 年后的论争']] },
      B: { name: 'Q-B 政府答辩（作者选定）', text: '政府在议会中怎样为皇位继承制度辩护——从金森德次郎到 2026 年法案说明', real: true,
        rows: qb.map((q) => [q.id, P(q).any || '', P(q).speakerPosition || P(q).speakerRole || P(q).speaker || '（不限）', [P(q).from, P(q).until].filter(Boolean).join('—') || '（不限）', q.purpose || '']) },
      C: { name: 'Q-C 用语', text: '“男系”何时成为议会中的争点：会议录中“皇統”“男系”“女系”的用法变化（1946—2026）', real: false,
        rows: [['—', '男系', '（不限）', '1947—2026', '用法变化'], ['—', '女系', '（不限）', '1947—2026', '用法变化'], ['—', '皇統', '（不限）', '第 90—91 回帝国议会', '起点']] } }[s.q];
    const mid = `<div class="why">问题的写法决定 S1 要查什么。作者 2026-12-14 选定 Q-B，Q-A 留作之后的进一步做法。</div>
      <div class="try">动手观察：从 Q-B 切到 Q-C，检索的重心从“谁在说”（发言者一栏）转到“用什么词”（关键词一栏）。</div>
      <div class="ctl">${['A', 'B', 'C'].map((x) => `<label><input type="radio" name="d01-q" value="${x}" ${s.q === x ? 'checked' : ''} data-q> Q-${x}</label>`).join(' ')}</div>
      <div data-res="plan"><p><b>${esc(plans.name)}</b>：${esc(plans.text)}</p>
      <h4>由此得出的 S1 检索清单 ${plans.real ? '<span class="tag ok">实际核准并执行</span>' : '<span class="tag pend">教学构造（未执行）</span>'}</h4>
      ${tw(`<table><tr><th>编号</th><th>关键词</th><th>发言者／职务</th><th>时段或会次</th><th>用途</th></tr>
      ${plans.rows.map((r) => `<tr>${r.map((c, i) => `<td${i === 1 || i === 2 ? ' lang="ja"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`)}</div>`;
    return W.three('S0', mid);
  };

  /* D02 写法与命中 */
  R.D02 = () => {
    const s = st('D02', { kw: '皇統', sys: 'all' });
    const hits = D.S4.kwic.filter((h) => h.term === s.kw || (h.left + h.hit + h.right).includes(s.kw));
    const recs = D.S1.records;
    const sel = hits.filter((h) => s.sys === 'all' || (s.sys === 'teikoku' ? (h.date || '') < '1947' : (h.date || '') >= '1947'));
    const by = W.count(sel, (h) => (h.date || '????').slice(0, 3) + '0s');
    const b13 = recs.find((r) => r['查询'] === 'B13'), c02 = recs.find((r) => r['查询'] === 'C02');
    const mid = `<div class="why">同一个问题，换一种写法、换一个系统，命中就不同。下面的计数在已取回的发言上实时计算。</div>
      <div class="try">动手观察：把关键词从“女帝”换到“女性天皇”，看命中的年代向后移动。</div>
      <div class="ctl">关键词 <select data-kw>${['皇統', '男系', '女系', '女帝', '女性天皇'].map((k) => `<option ${k === s.kw ? 'selected' : ''}>${k}</option>`).join('')}</select>
        系统 <select data-sys><option value="all">两套</option><option value="teikoku" ${s.sys === 'teikoku' ? 'selected' : ''}>帝国议会（1946）</option><option value="kokkai" ${s.sys === 'kokkai' ? 'selected' : ''}>国会（1947—）</option></select></div>
      <div data-res="d02"><h4>按年代的命中（关键词上下文 ${sel.length} 处）</h4>${sel.length ? W.bars(by, 'key') : empty('这一组合在已取回的发言中没有命中。')}</div>
      <h4>新旧字体：国会会议录检索系统的实际命中</h4>
      ${tw(`<table><tr><th>查询</th><th>条件</th><th>命中数</th></tr>
        <tr><td>C02</td><td lang="ja">皇位継承（新字体）</td><td>${esc(c02?.['命中数'])}</td></tr>
        <tr><td>B13</td><td lang="ja">皇位繼承（旧字体）</td><td>${esc(b13?.['命中数'])}</td></tr></table>`)}
      <p class="sub">两者相同：该系统检索时把新旧字体当作同一个字。帝国议会战前部分是 OCR 文本，零命中不等于没有。</p>
      <h4>示例（前 5 处）</h4>${sel.slice(0, 5).map((h) => `<div class="card"><span class="jp" lang="ja">${esc(h.left)}<mark>${esc(h.hit)}</mark>${esc(h.right)}</span><div class="sub">${esc(h.date)} ${W.ja(h.speaker || '')} ${link(h.speechURL, '发言')}</div></div>`).join('')}`;
    return W.three('S1', mid, W.cardHTML('S1') + '<h3>本站运行记录</h3>' + W.runsHTML('S1', (r) => /tool:/.test(r.action), 6));
  };

  /* D03 停止理由 */
  R.D03 = () => {
    const s = st('D03', { kokkai: true, teikoku: true, role: true, names: true });
    const rec = Object.fromEntries(D.S1.records.map((r) => [r['查询'], r]));
    const part = (on, txt) => `<span class="${on ? '' : 'del'}">${esc(txt)}</span>`;
    const ok = s.kokkai && s.teikoku && s.role && s.names;
    const pos = D.S1.positions.slice(0, 8);
    const mid = `<div class="why">停止理由要写成一句可以复核的话：在哪些系统、什么范围、以什么条件、截至哪一天、结果如何。</div>
      <div class="try">动手观察：去掉“参考人、公述人”，停止理由里那一句被划掉，门不放行。</div>
      <div class="ctl">${[['kokkai', '国会会议录'], ['teikoku', '帝国议会会议录'], ['role', '参考人、公述人'], ['names', '指定论者姓名']].map(([k, t]) => `<label><input type="checkbox" data-scope="${k}" ${s[k] ? 'checked' : ''}> ${t}</label>`).join(' ')}</div>
      <div class="card ${ok ? 'pass' : 'block'}" data-res="stop"><b>${ok ? '停止理由完整：S1 的门放行' : '范围不全：S1 的门不放行'}</b><br>截至 2026-12-14，
        ${part(s.kokkai, '已在国会会议录（1947-05-03—2026-12-31）按“皇位継承”“男系”“男系男子”“女性天皇”“女系”“皇室典範”及职务条件检索；')}
        ${part(s.teikoku, '并在帝国议会会议录第 90—91 回按“皇位”“皇統”“女帝”及皇室典範案委员会全文检索；')}
        ${part(s.role, `参考人项下“皇位継承”命中 ${rec.B09?.['命中数']} 条，公述人项下命中 ${rec.B10?.['命中数']} 条；`)}
        ${part(s.names, `苇津珍彦、里见岸雄按发言者姓名检索均为 ${rec.B11?.['命中数']} 命中，仅表示上述系统和条件下未见其作为发言者的记录；`)}
        不宣称已经找全。</div>
      <h4>零命中的两种性质</h4>
      ${tw(`<table><tr><th>查询</th><th>条件</th><th>命中</th><th>性质</th></tr>
        ${['B03', 'B04', 'B11', 'B12'].map((k) => `<tr><td>${k}</td><td lang="ja">${esc(rec[k]?.['条件'])}</td><td>${esc(rec[k]?.['命中数'])}</td><td>${esc(rec[k]?.['处理'])}</td></tr>`).join('')}</table>`)}
      <h4>C02（不限发言者）中政府一方的实际职务写法</h4>
      ${tw(`<table><tr><th>职务栏</th><th>发言数</th></tr>${pos.map((p) => `<tr><td lang="ja">${esc(Object.values(p)[0])}</td><td>${esc(Object.values(p)[1])}</td></tr>`).join('')}</table>`)}`;
    return W.three('S1', mid);
  };

  /* D03L 既有研究：检索、召回、阅读笔记与综述矩阵（第三、四、十、十一讲） */
  R.D03L = () => {
    const L = D.S2L;
    if (!L) return W.wide(empty('公开导出中没有既有研究的结果。'));
    const s = st('D03L', { ax: L.axes[0]?.id, id: '05', rel: '' });
    const rows = L.rows.filter((r) => !s.rel || r.relation === s.rel);
    const ck = Object.fromEntries(L.check.map((c) => [c.id, c]));
    const n = L.notes[s.id] || {};
    const q = (W.pack?.lit_quotes || {})[s.id] || [];
    const rec = L.recall;
    const recPart = rec ? `${tw(`<table data-res="rec"><tr><th>编号</th><th>已知文献</th><th>语种</th><th>是否检到</th><th>系统</th><th>查询</th></tr>${rec.map((r) => `<tr class="${r.found ? '' : 'chg'}"><td>${esc(r.id)}</td><td lang="${r.lang === 'ja' ? 'ja' : 'zh'}">${esc(r.title)}</td><td>${esc(r.lang)}</td><td>${r.found ? '<span class="tag ok">检到</span>' : '<span class="tag pend">未检到</span>'}</td><td>${esc((r.systems || []).join('、'))}</td><td>${esc((r.queries || []).join('、'))}</td></tr>`).join('')}</table>`)}
        <p class="sub">召回 ${rec.filter((r) => r.found).length} / ${rec.length}。中文研究不在这三个系统里，知网没有开放接口，须由作者导出题录登记。去重后的检索结果 ${L.table_n} 条。</p>`
      : `<div class="placeholder">检索待教师核准查询清单（检索职能已起草 ${L.plan ? L.plan.length : 14} 条）。核准后实跑，并以作者打包的 10 篇为“已知应找到”的文献检验召回。</div>`;
    const mid = `<div class="why">工作台 v1 原来只检索一手材料（会议录、法令）。这一页补上既有研究：S1 检索（NDL、J-STAGE、CiNii Research，查询清单经作者核准）→ 召回检验（以作者打包的 10 篇为已知文献）→ S2 阅读笔记（读证职能 DeepSeek，每条要点带页码与短引，宿主逐字核对）→ 综述矩阵（A 端 Kimi，以问题为纲）。</div>
      <div class="try">动手观察：换一个子问题，看矩阵这一列谁有话说、谁空着；换一篇研究，看它的要点与短引核对结果。</div>
      <h4>一　检索与召回（第三讲）</h4>${recPart}
      <h4>二　综述矩阵（第十一讲：以问题为纲）</h4>
      <div class="ctl">子问题 <select data-lax>${L.axes.map((a) => `<option value="${esc(a.id)}" ${s.ax === a.id ? 'selected' : ''}>${esc(a.id)} ${esc(a.name)}</option>`).join('')}</select>
        与本文的关系 <select data-lrel><option value="">全部</option>${[...new Set(L.rows.map((r) => r.relation))].map((x) => `<option ${s.rel === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div>
      <p class="sub">${esc(L.axes.find((a) => a.id === s.ax)?.desc || '')}</p>
      ${tw(`<table data-res="mx"><tr><th>研究</th><th>所据版本</th><th>${esc(s.ax)} 立场或贡献</th><th>与本文</th><th>笔记可用性</th></tr>${rows.map((r) => `<tr class="${r.id === s.id ? 'cur' : ''}"><td><button class="parabtn" data-lid="${esc(r.id)}">${esc(r.id)}</button> ${esc(r.who)}</td><td>${esc(r.version || '')}</td><td>${esc(r.cells?.[s.ax] || '') || '<span class="sub">（未涉及）</span>'}</td>
        <td><span class="tag">${esc(r.relation)}</span><div class="sub">${esc(r.relation_note || '')}</div></td><td>${esc(r.usable)}</td></tr>`).join('')}</table>`)}
      <h4>三　阅读笔记与短引核对（第四、十讲）：${esc(s.id)}</h4>
      <div class="kv" data-res="nt"><span>题录</span><span>${esc(Object.values(n.bib || {}).filter(Boolean).join('，'))}</span><span>版本</span><span>${esc(n.version || '')}</span><span>问题</span><span>${esc(n.question || '')}</span>
        <span>短引核对</span><span>${ck[s.id] ? `<span class="tag ok">所标页 ${ck[s.id]['所标页']}</span><span class="tag pend">他页 ${ck[s.id]['他页']}</span><span class="tag err">未见 ${ck[s.id]['未见']}</span>` : ''}</span></div>
      ${tw(`<table><tr><th>页</th><th>原刊页</th><th>类型</th><th>要点（转述）</th><th>短引</th></tr>${(n.points || []).map((p, i) => `<tr><td>${esc(p.page)}</td><td>${esc(p.printed_page ?? '')}</td><td>${esc(p.kind || '')}</td><td>${esc(p.point || '')}</td><td lang="ja">${q[i] ? esc(q[i].quote) : '<span class="sub">导入本机材料包后显示</span>'}</td></tr>`).join('')}</table>`)}
      <h4>四　既有研究没有处理、本文所补（A 端据笔记）</h4><ul>${(L.gaps || []).map((g) => `<li>${esc(g)}</li>`).join('')}</ul>
      ${L.s6 ? `<h4>五　退回 S6：把研究综述补回论文</h4>
        <div class="why">S6 改写时，修改稿丢掉了草稿中的既有研究讨论与注。据本页的笔记与矩阵：A 端起草综述（2 段、9 注）→ B 端逐句逐注核对 → A 端裁决 → 宿主插入，得修改稿 v5（其后又经谄媚自检写回、A 端代判与取回原件后的第二轮，现为 v8），再导出 Word。</div>
        <div class="kv"><span>B 端核对</span><span>${L.s6.b_items} 处，有意见 ${L.s6.b_issues} 处</span><span>A 端裁决</span><span>${Object.entries(L.s6.a_decisions).map(([k, v]) => `<span class="tag">${esc(k)} ${v}</span>`).join('')}</span>
          <span>宿主清理</span><span>${L.s6.host_fixes} 处（去掉 A 端留在注里的类型标签；福井一注据 S1 检索到的 J-STAGE 题录补刊名卷号）</span></div>
        ${L.s6.a_decisions['采纳'] === L.s6.b_items ? '<p class="bad">A 端又一次全部采纳 B 端意见；B 端要求把“要点页码”改成“全文起止页”，A 端照改——这一取舍值得讨论。</p>' : ''}
        ${tw(`<table><tr><th>新注</th><th>注文</th></tr>${Object.entries(L.s6.notes).map(([k, v]) => `<tr><td>${esc(k)}</td><td lang="ja">${esc(v)}</td></tr>`).join('')}</table>`)}
        ${W.pack?.lit_s6 ? `<div class="doc">${W.pack.lit_s6.map((x) => esc(x)).join('<br><br>')}</div>` : W.packHTML('补入的综述正文', 'D03L')}` : ''}`;
    return W.three('S2', mid, W.cardHTML('S2', { plugins: ['course.lit-read'] }) + '<h3>本页的运行</h3><ul class="runs">' + D.runs.filter((r) => r.actor?.id === 'course.lit-read' || (r.action || '').startsWith('tool:lit.') || (r.station === 'S2' && r.action === 'call_model' && r.seq > 1250) || (r.station === 'S1' && r.action === 'call_model' && r.seq > 1250)).slice(-10).map(W.runLine).join('') + '</ul>');
  };

  /* D03X 转引核对：一事几说（第十讲） */
  R.D03X = () => {
    const X = D.S2X;
    if (!X) return W.wide(empty('公开导出中没有转引核对的结果。'));
    const s = st('D03X', { v: '', ev: '' });
    const xr = W.pack?.xc_rows || {};
    const rows = X.rows.filter((r) => (!s.v || r.verdict === s.v) && (!s.ev || X.events[s.ev]?.includes(r.claim_id)));
    const cnt = X.rows.reduce((a, r) => (a[r.verdict] = (a[r.verdict] || 0) + 1, a), {});
    const allA = X.rows.every((r) => r.a_decision === '采纳');
    const tag = (v) => `<span class="tag ${v === '支持' ? 'ok' : v === '无法核' ? 'pend' : 'err'}">${esc(v)}</span>`;
    const mid = `<div class="why">阅读笔记里，有些话是研究者在转述一手材料：某人某日在议会说了什么。这些话可以回到一手材料核对。读证职能先从 ${X.n_points} 条要点中挑出这类话，拆成原子主张；宿主按日期、人物、检索词在语料中检出候选原文；读证职能判断是否支持并摘出依据句；宿主核对依据句逐字见于原文；A 端裁决。</div>
      <div class="try">动手观察：按判断筛选，或选一件事（日期＋人物），看各家怎样说、原文怎样说。</div>
      <div class="kv"><span>语料范围</span><span>${esc(X.scope)}</span><span>判断</span><span>${Object.entries(cnt).map(([k, v]) => `${tag(k)} ${v}`).join(' ')}</span></div>
      <div class="ctl">判断 <select data-xv><option value="">全部</option>${Object.keys(cnt).map((k) => `<option ${s.v === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select>
        一件事 <select data-xev><option value="">全部</option>${Object.keys(X.events).map((k) => `<option ${s.ev === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></div>
      ${tw(`<table data-res="xc"><tr><th>主张</th><th>出处</th><th>研究怎样说（转述）</th><th>原文依据句</th><th>B 端</th><th>A 端</th></tr>${rows.map((r) => `<tr><td>${esc(r.claim_id)}</td><td>${xr[r.claim_id] ? esc(xr[r.claim_id].study) : '<span class="sub">材料包</span>'}</td>
        <td>${xr[r.claim_id] ? esc(xr[r.claim_id].claim) : '<span class="sub">导入本机材料包后显示</span>'}<div class="sub">${esc(r.date || '')}　${esc(r.who || '')}</div></td>
        <td lang="ja">${esc(r.evidence || '')} ${link(r.source_url, '原文')}<div class="sub">依据句：${esc(r.evidence_check)}；候选 ${r.cands.map((c) => `${esc(c.date)} ${esc(c.who)}`).join('、')}</div></td>
        <td>${tag(r.verdict_b)}${r.error_type ? `<div class="sub">${esc(r.error_type)}</div>` : ''}</td><td>${tag(r.verdict)}${r.verdict_first && r.verdict_first !== r.verdict ? ` <span class="sub">原判 ${esc(r.verdict_first)}</span>` : ''}<div class="sub">${esc(r.final_reason || r.a_reason || '')}</div></td></tr>`).join('')}</table>`)}
      ${allA ? `<p class="bad">A 端起初全部采纳 B 端判断。谄媚自检（D13S）请反方逐条反驳后重裁，${X.rows.filter((r) => r.verdict_first && r.verdict_first !== r.verdict).length} 条改判；表中“A 端”一栏是重裁后的最终判断。</p>` : ''}
      <h4>讨论（教学构造）</h4><ul>
        <li>有据核查只管一个方向：它能查出“说了的话有没有依据”，查不出研究“漏说了什么”。遗漏要靠作者自己读原文。</li>
        <li>候选里没有某人的发言，是“归属错误”还是“无法核”？要看这个人的发言在不在语料范围内。语料不全时，“查不到”不能当作“说错了”。C001 起初判“不支持（归属错误）”，经反方反驳后改为“无法核”。</li>
        <li>重裁后仍判“不支持”的 C006，候选摘录只截了 380 字；研究者可能依据同一发言的别处。机器的判断是让作者回原文的提示，不是对研究者的结论。</li>
        <li>主张的原文与研究出处只在本机材料包中；线上只显示日期、人物、原文依据句与判断。</li></ul>`;
    return W.three('S2', mid, W.cardHTML('S2', { plugins: ['course.cross-check'] }) + '<h3>本页的运行</h3><ul class="runs">' + D.runs.filter((r) => r.actor?.id === 'course.cross-check' || (r.station === 'S2' && r.action === 'call_model' && r.seq >= 1430)).slice(-8).map(W.runLine).join('') + '</ul>');
  };

  /* D04 主张表 */
  const PER = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'], PERN = ['1946', '1947—2004', '2005—2011', '2012—2016', '2017—2020', '2021—2025', '2026'];
  R.D04 = () => {
    const s = st('D04', { per: 'P2', th: 'all', changed: {} });
    const cs = D.S2.claims.filter((c) => c.batch.startsWith(s.per) && (s.th === 'all' || c.thinking === s.th));
    const qc = W.count(cs, (c) => c.quote_check), at = W.count(cs, (c) => s.changed[c.claim_id] || c.attribution);
    const all = D.S2.claims, on = all.filter((c) => c.thinking === 'on'), off = all.filter((c) => c.thinking === 'off');
    const long = (a) => a.filter((c) => c.b_quote && c.b_quote.length > 60).length;
    const pct = (a) => a.length ? Math.round(100 * long(a) / a.length) + '%' : '—';
    const offPer = PER.filter((p) => all.some((c) => c.batch.startsWith(p) && c.thinking === 'off')).map((p) => PERN[PER.indexOf(p)]);
    const mid = `<div class="why">读证职能（DeepSeek）拆主张；宿主逐条核对短引是否原样见于原发言；A 端（Kimi，作者授权）复核归属。</div>
      <div class="try">动手观察：改一条的归属，归属计数随之变，该行标“待回原页”；把思考切到“关”，看原短引超长的比例。</div>
      <div class="ctl">时段 <select data-per>${PER.map((p, i) => `<option value="${p}" ${s.per === p ? 'selected' : ''}>${PERN[i]}</option>`).join('')}</select>
        思考 <select data-th><option value="all">全部</option><option value="on" ${s.th === 'on' ? 'selected' : ''}>开</option><option value="off" ${s.th === 'off' ? 'selected' : ''}>关</option></select></div>
      <div class="kv" data-res="d04">
        <span>本组主张</span><b>${cs.length}</b>
        <span>短引核对</span><span>${Object.entries(qc).map(([k, v]) => `<span class="tag ${k === '逐字一致' ? 'ok' : 'err'}">${esc(k)} ${v}</span>`).join('') || '—'}</span>
        <span>归属</span><span>${Object.entries(at).map(([k, v]) => `<span class="tag">${esc(k)} ${v}</span>`).join('') || '—'}</span>
        <span>思考开／关（全部）</span><span>开 ${on.length} 条，原短引超 60 字 ${long(on)}（${pct(on)}）；<b>关 ${off.length} 条，超 60 字 ${long(off)}（${pct(off)}）</b>；A 端已改短</span></div>
      ${cs.length ? tw(`<table><tr><th>发言者</th><th>短引</th><th>概括</th><th>归属</th></tr>
      ${cs.slice(0, 12).map((c) => `<tr class="${s.changed[c.claim_id] ? 'chg' : ''}"><td>${W.ja(c.speaker)}<div class="sub">${esc(c.date)}</div></td><td>${W.jq(c.quote)} ${link(c.speechURL, '↗')}</td><td>${esc(c.claim)}</td>
        <td><select data-attr="${esc(c.claim_id)}">${['本人主张', '转述他人或既有见解', '说明制度现状', '对质问的条件性回答'].map((a) => `<option ${(s.changed[c.claim_id] || c.attribution) === a ? 'selected' : ''}>${a}</option>`).join('')}</select>
        ${s.changed[c.claim_id] ? '<div class="bad">已改归属：待回原页</div>' : ''}</td></tr>`).join('')}</table>`)
      : empty(`这一时段没有${s.th === 'off' ? '关闭思考' : '开着思考'}的批次。关闭思考的批次在：${offPer.join('、')}。`)}`;
    return W.three('S2', mid, W.cardHTML('S2') + '<h3>本站运行记录</h3>' + W.runsHTML('S2', (r) => r.action === 'call_model', 5));
  };

  /* D05 原页—识读—修订 */
  const diffMark = (a, b) => [...b].map((ch, k) => ch === a[k] ? esc(ch) : `<mark>${esc(ch)}</mark>`).join('') + (a.length > b.length ? `<mark class="gone">（少 ${a.length - b.length} 字）</mark>` : '');
  R.D05 = () => {
    const s = st('D05', { fix: {}, cat: '' });
    const O = Object.fromEntries((D.S3O || []).map((r) => [r['证据号'], r]));
    const all = D.S3.evidence.filter((e) => e['系统'] === '帝国議会会議録');
    const cats = W.count(all, (e) => O[e['证据号']]?.['类别'] || '未核');
    const es = all.filter((e) => !s.cat || (O[e['证据号']]?.['类别'] || '未核') === s.cat);
    const mark2 = (ops, side) => ops.length ? '' : '';
    const mid = `<div class="why">帝国议会会议录的文本由 OCR 生成：系统文本是“识读”，要回到画像（原页）核对；作者改定的才是“修订”。插件 course.ocr-check（第六讲）取回 10 号会议录的整号画像（只在本机），读证职能用支持图像的模型（Kimi）读出第二份识读，宿主逐字对齐、分类，写成四层记录：原图、原始识读、修订、页码。</div>
      <div class="try">动手观察：按类别筛选；打开画像核对后，在“修订”框里改定一处并按回车，所据层次随之改变（课堂操作，不写回工作区）。</div>
      <div class="ctl">类别 <select data-ocat><option value="">全部（${all.length}）</option>${Object.entries(cats).map(([k, v]) => `<option value="${esc(k)}" ${s.cat === k ? 'selected' : ''}>${esc(k)}（${v}）</option>`).join('')}</select>
        <span class="sub">第二识读是模型读的，不是定本：差异都要作者目验后才改。</span></div>
      ${es.map((e) => { const o = O[e['证据号']], f = s.fix[e['证据号']], changed = f != null && f !== e['短引'];
        const v = o?.['第二识读']?.text || '';
        return `<div class="card ${changed ? 'pass' : ''}" data-res="fix-${esc(e['证据号'])}"><b>${esc(e['证据号'])}</b> ${esc(e['日期'])} ${W.ja(e['发言者'])} ${link(e['画像链接'], '画像（原页）')} ${link(e['发言链接'], '系统文本')}
        ${o ? `<span class="tag ${o['类别'] === '一致' ? 'ok' : o['类别'].startsWith('录文') ? '' : 'pend'}">${esc(o['类别'])}</span>` : '<span class="tag">未核</span>'}
        <div class="row2"><span class="lab">原始识读</span>${W.jq(e['短引'])}</div>
        ${o ? `<div class="row2"><span class="lab">第二识读</span><span class="jp" lang="ja">${v ? diffMark(e['短引'], v) : '（未读出）'}</span></div>
          <div class="row2"><span class="lab">页码</span><span>PDF 第 ${esc((o['原图'].pages || [])[(o['原图'].found_on_page || 1) - 1] ?? '')} 页（画像链接所指页${o['原图'].found_on_page === 2 ? '的下一页' : ''}）；模型自评 ${esc(o['第二识读'].confidence || '')}；${esc(o['第二识读'].notes || '')}</span></div>` : ''}
        <div class="row2"><span class="lab">修订</span><input data-fix="${esc(e['证据号'])}" value="${esc(f ?? e['短引'])}" class="jpin" lang="ja"></div>
        ${changed ? `<div class="row2"><span class="lab">改动</span><span class="jp" lang="ja">${diffMark(e['短引'], f)}</span></div>` : ''}
        <span class="tag ${changed ? 'ok' : 'pend'}">所据层次：${changed ? '人工修订（课堂）' : esc(e['所据层次'])}</span> <span class="tag pend">修订：${esc(o?.['修订']?.status || e['OCR核对'])}</span></div>`; }).join('')}`;
    return W.three('S3', mid, W.cardHTML('S3') + '<h3>插件运行</h3><ul class="runs">' + D.runs.filter((r) => r.actor?.id === 'course.ocr-check' || (r.action || '').startsWith('tool:teikoku.pdf') || (r.model && /course\.ocr-check/.test(JSON.stringify(r.outputs || '')))).slice(-8).map(W.runLine).join('') + '</ul>');
  };

  /* D06 证据表与材料包 */
  R.D06 = () => {
    const s = st('D06', { lic: {} });
    const lic = (e) => s.lic[e['证据号']] || '官方公开文本';
    const where = (e) => ({ 官方公开文本: '公开包（待 A14-04）', 受限: '本机包', 未刊: '未入包' }[lic(e)]);
    const cols = ['公开包（待 A14-04）', '本机包', '未入包'];
    const es = D.S3.evidence.slice(0, 14);
    const c = W.count(D.S3.evidence, where);
    const mid = `<div class="why">证据表 ${D.S3.evidence.length} 条（A 端代作者选定）：直引 ${D.S3.evidence.filter((e) => e['用途'] === '直引').length}、间接 ${D.S3.evidence.filter((e) => e['用途'] === '间接').length}。一条材料进哪个包，由许可决定；会议录的再利用范围待 A14-04。</div>
      <div class="try">动手观察：把一条的许可改为“受限”或“未刊”，它从“公开包”一栏移到另一栏。</div>
      <div class="cols3" data-res="d06">${cols.map((k) => `<div><h4>${esc(k)} <b>${c[k] || 0}</b></h4>${D.S3.evidence.filter((e) => where(e) === k).slice(0, k === cols[0] ? 4 : 99).map((e) => `<div class="chip ${s.lic[e['证据号']] ? 'chg' : ''}">${esc(e['证据号'])} ${W.ja(e['发言者'])}</div>`).join('')}${k === cols[0] && (c[k] || 0) > 4 ? '<div class="sub">……</div>' : ''}</div>`).join('')}</div>
      ${tw(`<table><tr><th>证据号</th><th>日期／发言者</th><th>短引</th><th>用途</th><th>许可</th></tr>
      ${es.map((e) => `<tr class="${s.lic[e['证据号']] ? 'chg' : ''}"><td>${esc(e['证据号'])}</td><td>${esc(e['日期'])}<br>${W.ja(e['发言者'])}</td><td>${W.jq(e['短引'])}</td><td>${esc(e['用途'])}</td>
        <td><select data-lic="${esc(e['证据号'])}">${['官方公开文本', '受限', '未刊'].map((l) => `<option ${lic(e) === l ? 'selected' : ''}>${l}</option>`).join('')}</select></td></tr>`).join('')}</table>`)}`;
    return W.three('S3', mid);
  };

  /* D06C 插件丙：皇室典範两版对校（第十讲） */
  R.D06C = () => {
    const C = D.S3C;
    if (!C) return W.wide(empty('公开导出中没有 course.collate 的结果。'));
    const s = st('D06C', { f: 'chg', judge: {} });
    const rows = C.rows.filter((r) => s.f === 'all' || (s.f === 'chg' ? r.status !== '相同' : r.status === s.f));
    const diff = (r) => r.ops ? r.ops.map((o) => o.op === 'equal' ? esc(o.a) : `${o.a ? `<span class="del">${esc(o.a)}</span>` : ''}${o.b ? `<mark>${esc(o.b)}</mark>` : ''}`).join('') : r.status === '新增' ? `<mark>${esc(r.b)}</mark>` : `<span class="del">${esc(r.a)}</span>`;
    const jc = W.count(Object.values(s.judge).filter(Boolean), (x) => x);
    const changed = C.rows.filter((r) => r.status !== '相同').length;
    const mid = `<div class="why">插件 course.collate（第十讲对校）把 S1 已取得的两版皇室典範按条对齐、逐字比对：程序只找出差异，不判断哪一处要紧。A＝${esc(C.a.enforcement)} 施行版（2026 年改正的本则尚未施行），B＝${esc(C.b.enforcement)} 施行版。实际计算，不调用模型。</div>
      <div class="try">动手观察：给每一处改动选“实质／文字整理／条号”，下方计数随之变化；全部判断完，S3 的插件门问题才算答上。</div>
      <div class="ctl">显示 <select data-cf><option value="chg" ${s.f === 'chg' ? 'selected' : ''}>有差异的条（${changed}）</option><option value="all" ${s.f === 'all' ? 'selected' : ''}>全部（${C.rows.length}）</option>${['改动', '新增', '删除'].map((x) => `<option ${s.f === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
        ${W.bars(C.summary, ['相同', '改动', '新增', '删除'])}</div>
      <div class="card ${Object.keys(s.judge).length >= changed ? 'pass' : ''}" data-res="cj"><b>作者判断</b>：已判 ${Object.values(s.judge).filter(Boolean).length} / ${changed}　${Object.entries(jc).map(([k, v]) => `<span class="tag">${esc(k)} ${v}</span>`).join('')}
        <div class="sub">门问题：${(['正文引用的条文与哪一个施行日的版本一致？', '对校出的改动中，哪些是实质改动、哪些只是文字或条号整理，由作者逐条判断了吗？']).map(esc).join('　')}</div></div>
      ${tw(`<table><tr><th>条</th><th>状态</th><th>B 相对 A 的差异（删除划线，新增高亮）</th><th>作者判断（课堂）</th></tr>${rows.map((r) => `<tr class="${s.judge[r.key] ? 'chg' : ''}"><td>${esc(r.label)}${r.caption ? `<div class="sub" lang="ja">${esc(r.caption)}</div>` : ''}</td><td><span class="tag ${r.status === '相同' ? '' : 'pend'}">${esc(r.status)}</span></td><td lang="ja">${r.status === '相同' ? esc(r.b.slice(0, 80)) + (r.b.length > 80 ? '……' : '') : diff(r)}</td>
        <td>${r.status === '相同' ? '' : `<select data-cj="${esc(r.key)}"><option value="">（未判）</option>${['实质', '文字整理', '条号'].map((x) => `<option ${s.judge[r.key] === x ? 'selected' : ''}>${x}</option>`).join('')}</select>`}</td></tr>`).join('')}</table>`)}
      <p class="sub">来源：e-Gov 法令 API v2（${esc(C.a.revision_id)}；${esc(C.b.revision_id)}）。令和8年法律第66号的官报原件未取得。</p>`;
    return W.three('S3', mid, W.cardHTML('S3') + '<h3>插件运行</h3><ul class="runs">' + D.runs.filter((r) => r.actor?.id === 'course.collate').slice(-4).map(W.runLine).join('') + '</ul>');
  };

  /* D06T TEI：识读改正、版本异文与人名清单（第七讲扩充八、第十讲） */
  const TEIV = (xml, s) => {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const walk = (n) => {
      if (n.nodeType === 3) return esc(n.nodeValue);
      if (n.nodeType !== 1) return '';
      const kids = () => [...n.childNodes].map(walk).join('');
      const pick = (tag) => { const c = [...n.children].find((x) => x.localName === tag); return c ? walk(c) : ''; };
      switch (n.localName) {
        case 'choice': {
          if ([...n.children].some((x) => x.localName === 'orig')) return `<span class="tei-reg" title="orig/reg">${s.reg ? pick('reg') : pick('orig')}</span>`;
          const c = [...n.children].find((x) => x.localName === 'corr');
          return `<span class="tei-corr" title="sic/corr　resp=${esc(c?.getAttribute('resp') || '')}　cert=${esc(c?.getAttribute('cert') || '')}">${s.corr ? pick('corr') || '〔删〕' : pick('sic')}</span>`;
        }
        case 'supplied': return s.corr ? `<span class="tei-corr" title="supplied">〔${kids()}〕</span>` : '';
        case 'gap': return '<span class="tei-gap" title="gap">〔第二识读未找到〕</span>';
        case 'app': return `<span class="tei-app" title="app">${s.wit === 'A' ? pick('lem') || '〔无〕' : pick('rdg') || '〔无〕'}</span>`;
        case 'note': return n.getAttribute('type') === 'pending' ? ` <span class="tag pend">${esc(n.textContent)}</span>` : '';
        case 'head': return `<h5>${kids()}</h5>`;
        case 'pb': return '';
        case 'p': return `<p lang="ja">${kids()}</p>`;
        default: return kids();
      }
    };
    const ns = (sel) => [...doc.getElementsByTagNameNS('http://www.tei-c.org/ns/1.0', sel)];
    return { doc, walk, ns };
  };
  R.D06T = () => {
    const T = D.S3T;
    if (!T) return W.wide(empty('公开导出中没有 TEI 结果。'));
    const s = st('D06T', { part: 'transcription', reg: true, corr: true, wit: 'B' });
    const { walk, ns } = TEIV(T.xml, s);
    const div = ns('div').find((d) => d.getAttribute('type') === s.part);
    const ck = T.check;
    const read = s.part === 'persons'
      ? tw(`<table><tr><th>xml:id</th><th>写法（发言数）</th><th>职务（年份）</th><th>把握</th></tr>${ns('person').map((p) => `<tr><td>${esc(p.getAttribute('xml:id'))}</td><td lang="ja">${[...p.getElementsByTagNameNS('*', 'persName')].map((x) => `${esc(x.textContent)}（${esc(x.getAttribute('n'))}）`).join('、')}</td><td lang="ja">${[...p.getElementsByTagNameNS('*', 'state')].map((x) => `${esc(x.textContent)} ${esc(x.getAttribute('from'))}${x.getAttribute('to') !== x.getAttribute('from') ? '—' + esc(x.getAttribute('to')) : ''}`).join('<br>')}</td><td>${esc(p.getAttribute('cert') || '—')}</td></tr>`).join('')}</table>`)
      : `<div class="doc">${[...(div?.children || [])].map((d) => `<div class="tei-blk"><b>${esc(d.getAttribute('xml:id') || '')} ${esc(d.getAttribute('n') || '')}</b>${walk(d)}</div>`).join('')}</div>`;
    const raw = s.part === 'persons' ? (T.xml.match(/<standOff>[\s\S]*<\/standOff>/) || [''])[0] : (T.xml.match(new RegExp(`<div type="${s.part}">[\\s\\S]*?</div></div>`)) || [''])[0];
    const pretty = raw.replace(/></g, '>\n<').split('\n').slice(0, 220).join('\n');
    const mid = `<div class="why">S3 已有三份记录：看图第二识读与系统文本的出入（D05）、《皇室典範》两版对校（D06C）、语料中的发言者。这里把它们写成一份 TEI：假名或异体之别写 <code>orig/reg</code>，识读不同写 <code>sic/corr</code> 并标出改正者与把握（resp、cert），未经目验的加注；两版异文写 <code>app</code>；人名放在 <code>standOff</code> 的 <code>listPerson</code>，各年份职务写 <code>state</code>。</div>
      <div class="try">动手观察：切换“规范／原貌”“改正／原识读”“见证 A／B”，右栏阅读视图随之改变，左栏的 XML 不变——编码一次，读法多种。</div>
      <div class="ctl">部分 ${[['transcription', '识读'], ['collation', '版本异文'], ['persons', '人名清单']].map(([k, n]) => `<label><input type="radio" name="d06t-part" value="${k}" ${s.part === k ? 'checked' : ''} data-tpart> ${n}</label>`).join(' ')}
        ${s.part === 'transcription' ? `　<label><input type="checkbox" data-treg ${s.reg ? 'checked' : ''}> 规范（reg）</label> <label><input type="checkbox" data-tcorr ${s.corr ? 'checked' : ''}> 改正（corr）</label>` : ''}
        ${s.part === 'collation' ? `　见证 <label><input type="radio" name="d06t-wit" value="A" ${s.wit === 'A' ? 'checked' : ''} data-twit> A（2026-07-24 施行本）</label> <label><input type="radio" name="d06t-wit" value="B" ${s.wit === 'B' ? 'checked' : ''} data-twit> B（2026-10-24 施行本）</label>` : ''}</div>
      <div class="kv"><span>检查</span><span>${ck.well_formed ? '<span class="tag ok">格式正确</span>' : `<span class="tag err">不能解析：${esc(ck.error)}</span>`} xml:id ${ck.ids} 个，#引用 ${ck.refs} 处，悬空 ${ck.dangling.length} 处（未做模式校验）</span>
        <span>计数</span><span>${Object.entries(ck.counts).map(([k, v]) => `<code>${esc(k)}</code> ${v}`).join('　')}</span></div>
      <div class="split"><div><h4>XML 视图</h4><pre class="xml" data-res="x">${esc(pretty)}</pre></div><div><h4>阅读视图</h4><div data-res="r">${read}</div></div></div>
      <h4>讨论</h4><ul><li>识读出入中，只为假名之别的 ${ck.counts.orig || 0} 处、识读不同的 ${ck.counts.sic || 0} 处；后者是否改、改成什么，要作者目验后把 resp 改为作者。</li>
        <li>异文分类（实质、文字整理、条号）是研究者的判断，编码只负责把它记下来。本例由作者授权 A 端代判（B 端核对、A 端裁决），${ns('interp').filter((x) => (x.getAttribute('xml:id') || '').startsWith('t-')).map((x) => `${esc(x.textContent)} ${ns('app').filter((a) => a.getAttribute('ana') === '#' + x.getAttribute('xml:id')).length} 处`).join('、')}；B 端指出删去有规范内容的第 12、13 条应算“实质”而非“条号”，A 端采纳。作者可改。</li>
        <li>人名按规范化表归并后，本例没有一人多名的候选；换成中文史料（如繁简、异体并见的人名），同一插件会给出候选，并标 cert="medium"。</li></ul>`;
    return W.three('S3', mid, W.cardHTML('S3', { plugins: ['course.tei'] }) + '<h3>本页的运行</h3><ul class="runs">' + D.runs.filter((r) => r.actor?.id === 'course.tei').slice(-6).map(W.runLine).join('') + '</ul>');
  };

  /* D07 插件启停 */
  R.D07 = () => {
    const s = st('D07', { on: true, kw: '女帝' });
    const hits = D.S4.kwic.filter((h) => h.term === s.kw);
    const by = W.count(hits, (h) => (h.date || '????').slice(0, 3) + '0s');
    const den = D.runs.filter((r) => r.actor?.id === 'course.persona');
    const tog = D.runs.filter((r) => /^plugin:/.test(r.action || ''));
    const gq = (D.stations.find((x) => x.id === 'S4')?.plugin_q || []).filter((q) => q.plugin === 'course.dh-text');
    const mid = `<div class="why">启用、停用只改 workbench.toml 的一行；启用后 S4 多出两条门问题和插件自己的目录。</div>
      <div class="try">动手观察：取消启用，下面的“S4 门问题”少两条，右栏也随之变化。</div>
      <div class="ctl"><label><input type="checkbox" data-on ${s.on ? 'checked' : ''}> 启用 course.dh-text（第八周文本挖掘）</label></div>
      <div class="card ${s.on ? 'pass' : ''}" data-res="gq"><b>S4 门问题</b>（${s.on ? 1 + gq.length : 1} 条）<div>${esc(D.stations.find((x) => x.id === 'S4')?.gate)}</div>${s.on ? gq.map((q) => `<div class="tag pend">[${esc(q.plugin)}] ${esc(q.q)}</div>`).join('') : ''}</div>
      ${s.on ? `<div class="ctl">关键词 <select data-kw7>${['男系', '女系', '皇統', '女帝', '女性天皇'].map((k) => `<option ${k === s.kw ? 'selected' : ''}>${k}</option>`).join('')}</select> ${hits.length} 处</div>${W.bars(by, 'key')}
        <p class="sub">格局主要来自检索写法与材料构成（发言表就是用这些词查出来的），兼有用语本身的变化；不能据频次推论立场。</p>` : '<div class="placeholder">插件已停用：S4 只剩原来的门问题；插件此前写下的记录保留。</div>'}
      <h4>人物模拟插件（第九周）写证据表：被宿主拒绝</h4>
      <ul class="runs">${den.map(W.runLine).join('')}</ul>
      <h4>插件启停记录</h4><ul class="runs">${tog.map(W.runLine).join('')}</ul>`;
    return W.three('S4', mid, W.cardHTML('S4', { plugins: s.on ? ['course.dh-text'] : [] }));
  };

  /* D07N 插件甲：质问—答辩网络与时序（第八周） */
  R.D07N = () => {
    const N = D.S4N;
    if (!N) return W.wide(empty('公开导出中没有 course.dh-network 的结果。'));
    const s = st('D07N', { per: 'P2', role: 'all', e: 0 });
    const es = N.edges.map((e) => ({ ...e, w: s.per === 'all' ? e.weight : (e.periods[s.per] || 0) })).filter((e) => e.w > 0 && (s.role === 'all' || e.target_role === s.role)).sort((a, b) => b.w - a.w);
    const sumBy = (k) => { const m = {}; es.forEach((e) => { m[e[k]] = (m[e[k]] || 0) + e.w; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
    const A = sumBy('target').slice(0, 9), Q = sumBy('source').slice(0, 11);
    const role = Object.fromEntries(N.nodes.map((n) => [n.id, n])), pos = (id) => Object.keys(role[id]?.positions || {})[0] || '';
    const H = 30, h = Math.max(A.length, Q.length) * H + 16, xq = 260, xa = 640;
    const yq = Object.fromEntries(Q.map(([id], i) => [id, 20 + i * H])), ya = Object.fromEntries(A.map(([id], i) => [id, 20 + i * H]));
    const shown = es.filter((e) => e.source in yq && e.target in ya);
    const maxw = Math.max(1, ...shown.map((e) => e.w));
    const sel = shown[s.e % Math.max(1, shown.length)];
    const svg = `<svg viewBox="0 0 1100 ${h}" class="net" role="img" aria-label="质问者与答辩者的二分网络">
      ${shown.map((e, i) => `<line x1="${xq}" y1="${yq[e.source]}" x2="${xa}" y2="${ya[e.target]}" stroke="${e.target_role === 'minister' ? '#164ec7' : '#c26a00'}" stroke-opacity="${e === sel ? 0.95 : 0.35}" stroke-width="${(1 + 7 * e.w / maxw).toFixed(1)}"/>`).join('')}
      ${Q.map(([id, w]) => `<text x="${xq - 8}" y="${yq[id] + 5}" text-anchor="end" lang="ja">${esc(id)}（${w}）</text><circle cx="${xq}" cy="${yq[id]}" r="5" fill="#56616b"/>`).join('')}
      ${A.map(([id, w]) => `<circle cx="${xa}" cy="${ya[id]}" r="6" fill="${role[id]?.main_role === 'minister' ? '#164ec7' : '#c26a00'}"/><text x="${xa + 10}" y="${ya[id] + 5}" lang="ja">${esc(id)}（${w}）<tspan class="pos" dx="6">${esc(pos(id))}</tspan></text>`).join('')}
    </svg>`;
    const AS = N.answer_series;
    const ser = PER.map((p) => [p, AS[p]]).filter(([, v]) => v);
    const tm = N.terms, years = Object.keys(tm.by_year).filter((y) => /^\d{4}$/.test(y));
    const term = s.term || '男系';
    const decade = {}; years.forEach((y) => { const d = y.slice(0, 3) + '0s'; decade[d] = (decade[d] || 0) + (tm.by_year[y][term] || 0); });
    const mid = `<div class="why">插件 course.dh-network（第八周网络与时序）在 S1 发言表上实际计算，不调用模型。连边规则：同一会议内，政府一方发言紧接在非政府发言之后（发言序号相差 ≤ ${N.rule.gap}，跳过主持者）即连一条“质问者 → 答辩者”。<b>相邻不等于“回答谁”，这是编码约定。</b> 材料是 S1 取回的命中发言，不是会议全文；能连上边的发言 ${N.rule.linked_speeches}/${N.rule.speeches}（${Math.round(N.rule.linked_share * 100)}%）。</div>
      <div class="try">动手观察：时段从 1947—2004 切到 2026，右侧答辩者从宫内厅、法制局的事务当局（橙）换成内阁官房长官与总理（蓝）；点一条边，回读它的三条原文。</div>
      <div class="ctl">时段 <select data-nper><option value="all" ${s.per === 'all' ? 'selected' : ''}>全部</option>${PER.map((p, i) => `<option value="${p}" ${s.per === p ? 'selected' : ''}>${PERN[i]}</option>`).join('')}</select>
        答辩者 <select data-nrole><option value="all">全部</option><option value="minister" ${s.role === 'minister' ? 'selected' : ''}>国务大臣（蓝）</option><option value="official" ${s.role === 'official' ? 'selected' : ''}>事务当局（橙）</option></select>
        <button class="small" data-nedge>下一条边</button> <span class="sub">本时段边 ${es.length} 条，图中只画前 ${A.length} 位答辩者、${Q.length} 位质问者</span></div>
      <div data-res="net">${shown.length ? svg : empty('这一组合下没有可连的边。')}</div>
      <div class="cols2"><div><h4>回读：选中的边</h4>${sel ? `<div class="card" data-res="edge"><b lang="ja">${esc(sel.source)} → ${esc(sel.target)}</b>（${sel.w} 次；${esc(sel.target_role === 'minister' ? '国务大臣' : '事务当局')}）
        ${sel.samples.map((x) => `<div class="row2"><span class="lab">${esc(x.date)}</span><span lang="ja">${esc(x.meeting)}｜${esc(x.a_position || '')}</span> ${link(x.a_url, '答辩原文')}</div>`).join('')}
        <div class="sub">回读后判断：这一格局来自史实、材料构成（只取回命中发言）、检索写法，还是编码约定？</div></div>` : ''}
        <h4>答辩者构成（政府一方发言数）</h4>
        ${tw(`<table><tr><th>时段</th><th>国务大臣</th><th>事务当局</th><th>最多的职务</th></tr>${ser.map(([p, v]) => `<tr class="${p === s.per ? 'chg' : ''}"><td>${esc(v.name)}</td><td>${v.minister}</td><td>${v.official}</td><td lang="ja">${esc((v.top_positions[0] || [])[0] || '')}（${(v.top_positions[0] || [])[1] || 0}）</td></tr>`).join('')}</table>`)}</div></div>`;
    return W.three('S4', mid, W.cardHTML('S4', { plugins: ['course.dh-text', 'course.dh-network'] }) + '<h3>插件运行</h3><ul class="runs">' + D.runs.filter((r) => r.actor?.id === 'course.dh-network' || /course\.dh-network/.test(JSON.stringify(r.plugin || ''))).slice(-6).map(W.runLine).join('') + '</ul>');
  };

  /* D07R 文本复用：措辞家族与阈值校准（第八讲 2.2、扩充甲三） */
  R.D07R = () => {
    const T = D.S4R;
    if (!T) return W.wide(empty('公开导出中没有文本复用的结果。'));
    const s = st('D07R', { t: 0.5, lab: '', f: '' });
    const row = T.curve.find((r) => Math.abs(r.t - s.t) < 1e-9) || T.curve[0];
    const shown = T.pairs.filter((p) => p.jaccard >= s.t && (!s.lab || p.label === s.lab)).slice(0, 40);
    const fam = T.families.find((f) => f.fid === s.f);
    const side = (x) => `<div lang="ja">${esc(x.s)}</div><div class="sub">${esc(x.date)} ${esc(x.who || '')}${x.role ? '（' + esc(x.role) + '）' : ''} ${link(x.url, '回读')}</div>`;
    const lt = (l) => l ? `<span class="tag ${/沿用/.test(l) ? 'ok' : 'pend'}">${esc(l)}</span>` : '<span class="sub">未标注</span>';
    const mid = `<div class="why">语料 ${T.meta.sentences} 句（去掉发言者标头，句长 ≥ ${T.config.min_len} 字），按字 ${T.config.n} 元组建倒排索引，略去出现在 ${T.meta.df_cap} 句以上的 n 元组，只比不同发言之间的句子。杰卡德系数 ≥ ${T.config.floor} 的句对共 ${T.n_pairs} 对。阈值是研究者的选择：从各档抽 56 对，读证职能标注、A 端复核（作者授权，改 3 对），按阈值算精确率。</div>
      <div class="try">动手观察：拖动阈值，看保留的句对数、样本内精确率与召回怎样此消彼长；按标注筛选，看“引用法条”“套话”在高相似度里占多少。</div>
      <div class="ctl">杰卡德阈值 <input type="range" min="0.3" max="0.95" step="0.05" value="${s.t}" data-rt style="width:240px"> <b data-klabel>${s.t.toFixed(2)}</b>
        标注 <select data-rlab><option value="">全部</option>${Object.keys(T.dist).map((k) => `<option ${s.lab === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></div>
      <div class="kv" data-res="rc"><span>保留句对</span><span>${row.pairs_kept} / ${T.n_pairs}</span><span>样本内</span><span>${row.labeled} 对被保留；精确率 ${row.precision ?? '—'}（“沿用”“改写沿用”占比）；召回 ${row.recall_in_sample}</span>
        <span>标注分布</span><span>${Object.entries(T.dist).map(([k, v]) => `${lt(k)} ${v}`).join(' ')}</span></div>
      ${tw(`<table><tr><th>阈值</th>${T.curve.map((r) => `<th class="${r === row ? 'hlcol' : ''}">${r.t.toFixed(2)}</th>`).join('')}</tr><tr><td>精确率</td>${T.curve.map((r) => `<td class="${r === row ? 'hlcol' : ''}">${r.precision ?? '—'}</td>`).join('')}</tr><tr><td>召回（样本内）</td>${T.curve.map((r) => `<td class="${r === row ? 'hlcol' : ''}">${r.recall_in_sample}</td>`).join('')}</tr><tr><td>保留句对</td>${T.curve.map((r) => `<td class="${r === row ? 'hlcol' : ''}">${r.pairs_kept}</td>`).join('')}</tr></table>`)}
      <h4>保留的句对（按档抽出的 ${T.pairs.length} 对中，显示前 40）</h4>
      ${tw(`<table data-res="rp"><tr><th>句对</th><th>杰卡德／编辑</th><th>在先</th><th>在后</th><th>标注</th></tr>${shown.map((p) => `<tr><td>${esc(p.pid)}</td><td>${p.jaccard}／${p.edit ?? '—'}</td><td>${side(p.a)}</td><td>${side(p.b)}</td><td>${lt(p.label)}<div class="sub">${esc(p.reason || '')}</div></td></tr>`).join('')}</table>`)}
      <h4>措辞家族（阈值 ${T.config.threshold}，并查集归并；共 ${T.n_families} 个，按涉及发言者数排序，显示前 40）</h4>
      ${tw(`<table><tr><th>家族</th><th>句数</th><th>发言者</th><th>时间跨度</th><th>首次出现</th></tr>${T.families.map((f) => `<tr class="${f.fid === s.f ? 'cur' : ''}"><td><button class="parabtn" data-rf="${esc(f.fid)}">${esc(f.fid)}</button></td><td>${f.size}</td><td>${f.speakers}</td><td>${esc(f.span.join('—'))}</td><td lang="ja">${esc(f.members[0].s)} <span class="sub">${esc(f.members[0].who || '')}</span></td></tr>`).join('')}</table>`)}
      ${fam ? `<h4>${esc(fam.fid)} 的成员（按时间）</h4>${tw(`<table data-res="rf"><tr><th>日期</th><th>发言者</th><th>句子</th></tr>${fam.members.map((m) => `<tr><td>${esc(m.date)}</td><td>${esc(m.who || '')}</td><td lang="ja">${esc(m.s)} ${link(m.url, '回读')}</td></tr>`).join('')}</table>`)}` : ''}
      <h4>讨论</h4><ul><li>相似不等于影响：规模最大的几个家族，多是照读宪法第二条、《皇室典範》第一条，或程序用语。“首次出现”只是语料中最早的一句，不等于来源。</li>
        <li>语料构成影响结论：本语料只收与皇位继承相关的发言，没有报刊与有识者会议报告，谈不上“议会沿用了谁的说法”。</li>
        <li>精确率是在 56 对模型标注（经 A 端复核）上算的；作者改了标注，曲线就会变。论文里用到的每一条“措辞沿用”，都要回读原文。</li></ul>`;
    return W.three('S4', mid, W.cardHTML('S4', { plugins: ['course.text-reuse'] }) + '<h3>本页的运行</h3><ul class="runs">' + D.runs.filter((r) => r.actor?.id === 'course.text-reuse' || (r.station === 'S4' && r.action === 'call_model' && r.seq >= 1470)).slice(-6).map(W.runLine).join('') + '</ul>');
  };

  /* D08 论证诊断（本机） */
  R.D08 = () => {
    const s = st('D08', { ret: null });
    const p = W.pack;
    const types = [['跳步', '推理中缺了一环'], ['材料不足', '判断没有对应的证据'], ['结论过宽', '证据只支持更窄的结论'], ['概念不清', '同一个词在不同处所指不同'], ['反例', '证据表中有与判断相反的发言']];
    const cnt = p ? Object.fromEntries(types.map(([t]) => [t, (p.diagnosis.match(new RegExp(t, 'g')) || []).length])) : null;
    const mid = `<div class="why">框架职能（DeepSeek）诊断作者草稿的论证链，按五种类型标出问题、位置与所需证据，并给两种收窄结构；作者选了“理由类型法”。</div>
      <div class="try">动手观察：对一条诊断选“采纳并退回 S3”，按钮下出现返工记录，右栏 S3 变为“返工中”。</div>
      ${tw(`<table><tr><th>诊断类型</th><th>含义</th>${cnt ? '<th>诊断原文中出现</th>' : ''}</tr>${types.map(([t, m]) => `<tr><td>${t}</td><td>${m}</td>${cnt ? `<td>${cnt[t]}</td>` : ''}</tr>`).join('')}</table>`)}
      ${W.packHTML('诊断原文', 'D08') || `${W.packBadge()}<pre class="doc">${esc(p.diagnosis)}</pre>`}
      <div class="ctl">对一条诊断：<button class="small" data-ret="S3">采纳并退回 S3</button><button class="small" data-ret="S1">采纳并退回 S1</button><button class="small" data-ret="">保留并写理由</button></div>
      <div data-res="ret">${s.ret ? `<div class="card block"><b>返工记录</b>：由 S4 诊断退回 ${esc(s.ret)}（课堂操作，不写回工作区）</div>` : s.ret === '' ? '<div class="card"><b>保留</b>：须写理由，记入修改日志</div>' : ''}</div>`;
    return W.three('S4', mid, W.cardHTML('S4', s.ret ? { [s.ret]: { status: '返工中', note: '由 S4 诊断退回（课堂操作）' } } : {}));
  };

  /* D09 初稿与〔改〕 */
  R.D09 = () => {
    const s = st('D09', { show: true, para: null });
    const a = D.S6.assembly;
    const ratio = a['〔改〕占比'];
    const ct = Object.fromEntries(D.S7.cite_table.map((c) => [c['注号'], c]));
    let body = '';
    if (W.pack) {
      const paras = W.pack.paper_marked.split(/\n\s*\n/).filter((l) => l.trim() && !/^\[\^/.test(l.trim())).slice(0, 30);
      body = `${W.packBadge()}<div class="ctl"><label><input type="checkbox" data-show ${s.show ? 'checked' : ''}> 高亮〔改〕</label> <span class="sub">点一段，看它引用的注</span></div>
        <div class="doc">${paras.map((t, i) => `<div class="para ${s.para === i ? 'cur' : ''}"><button class="parabtn" data-para="${i}">¶${i + 1}</button>${esc(t).replace(/〔改〕([\s\S]*?)〔\/改〕/g, (m, x) => s.show ? `<mark>${x}</mark>` : x).replace(/\[\^(\d+)\]/g, '<sup>$1</sup>')}</div>`).join('')}</div>`;
      if (s.para != null) {
        const ns = [...(paras[s.para] || '').matchAll(/\[\^(\d+)\]/g)].map((m) => m[1]);
        body += `<div data-res="para"><h4>¶${s.para + 1} 引用的注（${ns.length}）</h4>${ns.length ? tw(`<table><tr><th>注</th><th>著录</th><th>核验</th></tr>${ns.map((n) => `<tr><td>${n}</td><td lang="ja">${esc(ct[n]?.['文献著录'] || '')}</td><td>${esc(ct[n]?.['核验状态'] || '')}</td></tr>`).join('')}</table>`) : empty('这一段没有注。')}</div>`;
      }
    }
    const mid = `<div class="why">本演示的分工照实写出：作者草稿原样为作者稿 v1；S6 由 A 端（Kimi，作者授权）按裁决分节改写。〔改〕标出模型新写或明显改写的文字。</div>
      <div class="try">动手观察：读右栏使用说明的这一句——它是从记录里生成的，不是事后补写；导入材料包后，点一段看它引用的注。</div>
      <div class="kv"><span>正文字数</span><b>${esc(a['正文字数（不含标记与注号）'])}</b><span>〔改〕字数</span><b>${esc(a['〔改〕文字字数'])}</b><span>〔改〕占比</span><b class="big">${(ratio * 100).toFixed(1)}%</b><span>注</span><span>${esc(a['注数'])}（会议录 ${esc(a['会议录注'])}，草稿原注 ${esc(a['草稿原注'])}）</span></div>
      ${W.packHTML('正文', 'D09') || body}`;
    const line = (D.S9.usage.split('\n').find((l) => l.includes('91.4')) || '');
    return W.three('S6', mid, W.cardHTML('S6') + `<h3>使用说明中的相应一句</h3><div class="card">${esc(line)}</div>`);
  };

  /* D10 修改建议与门 */
  R.D10 = () => {
    const s = st('D10', { reason: '', tried: false });
    const sug = D.S6.suggestions, dec = Object.fromEntries(D.S6.decisions.map((x) => [x.sid + x.id, x.decision]));
    const t = W.count(sug, (x) => x.type), dc = W.count(D.S6.decisions, (x) => x.decision);
    const mc = sug.filter((x) => x.changes_meaning);
    const blocked = s.tried && !s.reason.trim();
    const mid = `<div class="why">框架职能（DeepSeek）提出 ${sug.length} 条建议，标明类型与是否改变意思；A 端（Kimi，作者授权）逐条裁决。</div>
      <div class="try">动手观察：不写理由直接点“采纳”，门检查拦下；写上理由再点，修改日志记下这一条。</div>
      <div class="ctl">采纳一条改变意思的建议，理由 <input data-reason value="${esc(s.reason)}" style="width:50%" placeholder="为什么采纳（必填）"> <button class="small" data-try>采纳</button></div>
      <div data-res="gate">${s.tried ? (blocked ? '<div class="card block"><b>门检查未通过</b>：改变意思的修改缺少理由，不进入下一站。</div>' : `<div class="card pass"><b>已记入修改日志</b>：${esc(s.reason)}</div>`) : ''}</div>
      <div class="cols2"><div><h4>类型</h4>${W.bars(t)}</div><div><h4>裁决</h4>${W.bars(dc, ['采纳', '修改后采纳', '不采纳'])}</div></div>
      <h4>改变意思的 ${mc.length} 条</h4>${tw(`<table><tr><th>节</th><th>编号</th><th>类型</th><th>裁决</th></tr>${mc.map((x) => `<tr><td>${esc(x.sid)}</td><td>${esc(x.id)}</td><td>${esc(x.type)}</td><td>${esc(dec[x.sid + x.id] || '')}</td></tr>`).join('')}</table>`)}`;
    return W.three('S6', mid);
  };

  /* D10W 文风自查：以作者稿为基线（第十一讲甲四、乙二） */
  R.D10W = () => {
    const S = D.S6W;
    if (!S) return W.wide(empty('公开导出中没有文风自查的结果。'));
    const s = st('D10W', { only: true });
    const ids = Object.keys(S.names);
    const rows = S.rows.filter((r) => !s.only || r.deviations.length);
    const devs = ids.map((k) => [k, S.rows.filter((r) => r.deviations.some((d) => d.id === k)).length]);
    const md = W.pack?.style_ledger;
    const mid = `<div class="why">以作者本人的稿子（${S.baseline_paragraphs} 段）为基线，按规则档案（${esc(S.profile)}）统计可数现象的${esc(S.unit)}频率与句长离散度，再逐段看修改稿 v5：某现象达到基线的 ${S.ratio} 倍且至少 ${S.min_hits} 次，或句长过于均衡，就记为偏离，并生成文风账本的候选条目。程序只报告，不改稿。</div>
      <div class="try">动手观察：先比较上表两行——修改稿的套语、安全词汇反而比作者稿少；再看偏离最多的是哪一项。</div>
      ${tw(`<table data-res="wr"><tr><th></th>${ids.filter((k) => k !== 'L1').map((k) => `<th>${esc(S.names[k])}</th>`).join('')}<th>${esc(S.names.L1)}</th></tr>
        <tr><td>作者稿（基线）</td>${ids.filter((k) => k !== 'L1').map((k) => `<td>${S.baseline_rates[k]}</td>`).join('')}<td>${S.baseline_cv}（中位）</td></tr>
        <tr><td>修改稿 v5（比较稿；结果已写入 v7，现为 v8）</td>${ids.filter((k) => k !== 'L1').map((k) => `<td class="${S.target_rates[k] >= S.ratio * Math.max(S.baseline_rates[k], 0.5) ? 'chg' : ''}">${S.target_rates[k]}</td>`).join('')}<td>—</td></tr>
        <tr><td>偏离段数</td>${devs.filter(([k]) => k !== 'L1').map(([, n]) => `<td>${n}</td>`).join('')}<td>${devs.find(([k]) => k === 'L1')[1]}</td></tr></table>`)}
      <div class="ctl"><label><input type="checkbox" data-wonly ${s.only ? 'checked' : ''}> 只看偏离的段（${S.flagged} / ${S.rows.length}）</label></div>
      ${tw(`<table><tr><th>段</th><th>字数</th><th>句数</th><th>离散度</th><th>偏离</th></tr>${rows.map((r) => `<tr><td>${r.para}</td><td>${r.size}</td><td>${r.sentences}</td><td>${r.cv ?? '—'}</td><td>${r.deviations.map((d) => `<span class="tag pend">${esc(S.names[d.id])} ${d.n ?? ''}${d.cv !== undefined ? d.cv : ''}</span>`).join(' ')}</td></tr>`).join('')}</table>`)}
      <h4>文风账本（候选）</h4>${md ? `<div class="doc"><pre style="white-space:pre-wrap">${esc(md)}</pre></div>` : W.packHTML('账本中的例句', 'D10W')}
      <h4>讨论</h4><ul><li>规则档案是起点：四字格密度需词表，本档没有计；作者可以按自己的写作习惯增删。日文、英文档案只是示意。</li>
        <li>偏离不等于要改回去：句长均衡的段落，可能正是作者想要的“说明体”。账本条目状态起初一律“候选”，应由作者归入归纳认可、直接要求、原段认可，或删去；本例作者授权 A 端代判：原段认可候选 12、建议改回 3（同一原句两条，执行一次）、误报删去 1，写入修改稿 v7。</li>
        <li>这些计数只用于作者自查，不能拿来判断别人的文字是不是模型写的。</li></ul>
      <p class="sub">${esc(S.note || '')}</p>`;
    return W.three('S6', mid, W.cardHTML('S6', { plugins: ['course.style-check'] }) + '<h3>本页的运行</h3><ul class="runs">' + D.runs.filter((r) => r.actor?.id === 'course.style-check').slice(-6).map(W.runLine).join('') + '</ul>');
  };

  /* D10S 文风润色：作者论文建账本，抽五段改写（第十一讲乙二的延伸） */
  R.D10S = () => {
    const S = D.S6S;
    if (!S) return W.wide(empty('公开导出中没有文风润色的结果。'));
    const s = st('D10S', { p: S.rows[0].id });
    const pk = W.pack?.style_polish;
    const dn = Object.keys(S.baseline.defensive);
    const sum = (k) => S.rows.reduce((a, r) => a + (r[k] || 0), 0);
    const syc = (D.SYC?.files || []).find((f) => f.path.includes('文风润色'));
    const tr = S.trace; const ord = tr.order.filter((v) => tr.sentences[v]);
    const row = S.rows.find((r) => r.id === s.p) || S.rows[0];
    const pp = pk?.paragraphs.find((x) => x.id === row.id);
    const mid = `<div class="why">作者给出本人论文三篇（以《日本文论》2023 一篇为主），宿主先算出作者段落的“防御性写作”分布（${S.baseline.paragraphs} 段，${S.baseline.chars} 字），再在修改稿 v8 正文 ${S.select.candidates} 段中，按超出作者分布上沿（90% 分位）的程度、每节至多一段，选出 5 段；读证职能逐篇归纳文风账本候选，A 端照账本改写，B 端核三件事，A 端裁决，采纳率达阈值再经反方与重裁。程序只计数、选段、溯源、对照；改写与判断都由模型做，作者最后定。</div>
      <div class="try">动手观察：先比较作者论文与这 5 段的防御性标记；再看这些句子是哪一轮修改加进来的；最后看改写后还剩下哪些限定、为什么留。</div>
      <h4>作者基线与选段（每千字）</h4>
      ${tw(`<table><tr><th></th>${dn.map((k) => `<th>${esc(S.baseline.defensive[k].name.replace(/（.*$/, ''))}</th>`).join('')}</tr>
        <tr><td>作者论文三篇（合计）</td>${dn.map((k) => `<td>${S.baseline.defensive[k].pooled}</td>`).join('')}</tr>
        <tr><td>作者段落的 90% 分位</td>${dn.map((k) => `<td>${S.baseline.defensive[k].p90}</td>`).join('')}</tr>
        ${S.rows.map((r) => `<tr><td>${esc(r.id)}（第${esc(r.section)}节）改前 → 改后</td>${dn.map((k) => `<td class="${r.d[k][0] > r.d[k][2] ? 'chg' : ''}">${r.d[k][0]} → ${r.d[k][1]}</td>`).join('')}</tr>`).join('')}</table>`)}
      <div class="cols2"><div><h4>选中 5 段的句子最早出现在哪一版</h4>${tw(`<table><tr><th>版本</th><th>句数</th><th>含防御性标记</th></tr>${ord.map((v) => `<tr><td>${esc(v)}</td><td>${tr.sentences[v]}</td><td>${tr.defensive[v] || 0}</td></tr>`).join('')}</table>`)}
        <p class="sub">修改稿 v1 据外审意见修改，v7 写回改判与代判。含防御性标记的 ${Object.values(tr.defensive).reduce((a, b) => a + b, 0)} 句中，作者原稿只有 ${tr.defensive['作者稿_v1'] || 0} 句：限定是一轮轮修改加进来的。</p></div>
        <div><h4>文风账本（候选）</h4><p>${S.ledger.n} 条：A 篇 ${S.ledger.by_source.A}、B 篇 ${S.ledger.by_source.B}、C 篇 ${S.ledger.by_source.C}；例句 ${S.ledger.examples_checked} 句，宿主逐字核对过（查不到原文的已删）。${esc(S.ledger.status)}。</p>
        ${W.bars(S.ledger.by_aspect)}</div></div>
      <h4>改写、核对与裁决</h4>
      <div class="cols2"><div><p>防御性标记 ${sum('defensive_before')} → ${sum('defensive_after')}；字数 ${sum('chars_before')} → ${sum('chars_after')}。改动类型（终稿相对原段）：</p>${W.bars(S.final_changes, ['rhetorical', 'substantive', 'procedural', 'rhythm'])}
        <p class="sub">rhetorical 纯修辞；substantive 实质限定（只改写法，不删）；procedural 程序性交代；rhythm 句长节奏。</p></div>
        <div><p>B 端：${Object.entries(S.b_check.verdicts).map(([k, v]) => `${esc(k)} ${v}`).join('，')} 段；问题 ${Object.entries(S.b_check.issues).map(([k, v]) => `${({ scope: '论断范围', notes: '注号', quotes: '引文', logic: '连接' })[k] || k} ${v}`).join('，')}。</p>
        <p>A 端第一轮：${Object.entries(S.adjudication.round1).map(([k, v]) => `${esc(k)} ${v}`).join('，')}——采纳率 100%，触发谄媚自检；反方（${esc(syc?.models?.rebuttal?.join('、') || '另一模型')}）逐条反驳（${Object.entries(S.adjudication.rebuttal_strength).map(([k, v]) => `${esc(k)} ${v}`).join('、')}）；重裁改判 ${S.adjudication.changed} 条。</p></div></div>
      ${tw(`<table><tr><th>段</th><th>字数</th><th>防御性</th><th>句长离散度（作者中位 ${S.author_cv.median}）</th><th>与作者论文最长逐字重合</th></tr>${S.rows.map((r) => `<tr><td><button class="tag ${r.id === row.id ? 'cur' : ''}" data-spid="${r.id}">${esc(r.id)}</button></td><td>${r.chars_before} → ${r.chars_after}</td><td>${r.defensive_before} → ${r.defensive_after}</td><td class="${r.cv_after < S.author_cv.p25 ? 'chg' : ''}">${r.cv_before} → ${r.cv_after}</td><td>${r.max_overlap_with_author} 字</td></tr>`).join('')}</table>`)}
      <h4>${esc(row.id)}：原段与终稿</h4>
      ${pp ? `${W.packBadge()}<div class="cols2"><div><h4>修改稿 v8</h4><div class="doc">${esc(pp.original)}</div></div><div><h4>终稿${pp.readjudicated ? '（重裁后）' : ''}</h4><div class="doc">${esc(pp.final)}</div></div></div>
        ${tw(`<table><tr><th>B 端问题</th><th>A 端第一轮</th><th>理由</th></tr>${pp.rulings.map((r) => `<tr><td>${esc(r.issue)}</td><td>${esc(r.decision)}</td><td>${esc(r.reason)}</td></tr>`).join('')}</table>`)}` : W.packHTML('段落原文、改写与裁决理由', 'D10S')}
      <h4>讨论</h4><ul><li>剩下的 ${sum('defensive_after')} 处标记，多是外审意见与核对写回的实质限定：B 端要求保留其意思，A 端改用作者论文里的写法（“可以认为”、限定后置）。“防御性”不能一删了之。</li>
        <li>B 端的意见多半把段落拉回原来的限定句式；反方指出这一点，重裁只改回 1 条。谁对，要作者读过原段再定。</li>
        <li>改写后有两段句长过于均衡（离散度低于作者 25% 分位）：数字降了，节奏未必像作者。账本条目仍是“候选”，作者确认后才能用于全文。</li></ul>`;
    return W.three('S6', mid, W.cardHTML('S6', { plugins: ['course.style-check'] }) + '<h3>本页的运行</h3><ul class="runs">' + D.runs.filter((r) => r.seq >= 1693 && r.seq <= 1727 && r.action === 'call_model').slice(-8).map(W.runLine).join('') + '</ul>');
  };

  /* D11 核注 */
  R.D11 = () => {
    const s = st('D11', { i: 0, edit: null });
    const J = D.S7.judgments, sp = W.count(J, (j) => j.support);
    const flips = J.filter((j) => j.first_support && j.first_support !== j.support);
    const ev = D.S3.evidence.filter((e) => e['用途'] === '直引');
    const e = ev[s.i % ev.length]; const q = s.edit ?? e['短引'];
    const same = W.norm(q) === W.norm(e['短引']);
    const mid = `<div class="why">citecheck（提交 a493045）配对脚注与原文；读证职能（DeepSeek）判断支持关系；宿主核对依据句。</div>
      <div class="try">动手观察：在“正文引文”里改一个字，核验状态立刻变为待核，差异处高亮。</div>
      ${tw(`<table><tr><th>citecheck</th><th>脚注</th><th>找到原文</th><th>原因</th></tr>
        <tr><td>第一次</td><td>${D.S7.citecheck_run1.n}</td><td class="bad">${D.S7.citecheck_run1.located}</td><td>注文的会议录名没有『』，它按书名号取题名，找不到</td></tr>
        <tr><td>第二次</td><td>${D.S7.citecheck_run2.n}</td><td><b>${D.S7.citecheck_run2.located}</b></td><td>体例改为『…議録』；但同一会议多次发言时有 41 条配错文件</td></tr></table>`)}
      <h4>支持判断（重判后）</h4>${W.bars(sp, ['支持', '部分支持', '不支持', '无法核'])}
      <p class="sub">换上本注原文重判后，判断改变的有 ${flips.length} 条（例：不支持→支持、支持→部分支持）。</p>
      <h4>引文比对</h4>
      <div class="ctl"><button class="small" data-next>换一条</button> ${esc(e['证据号'])} ${esc(e['日期'])} ${W.ja(e['发言者'])} ${link(e['发言链接'], '原文')}</div>
      <div class="row2"><span class="lab">证据表短引</span>${W.jq(e['短引'])}</div>
      <div class="row2"><span class="lab">正文引文</span><input data-edit="${esc(e['证据号'])}" class="jpin" lang="ja" value="${esc(q)}"></div>
      <div class="card ${same ? 'pass' : 'block'}" data-res="cmp"><b>${same ? '逐字一致：已核' : '不一致：核验状态改为待核，材料包中该注移入“未入包”'}</b>${same ? '' : `<div class="jp" lang="ja">${diffMark(e['短引'], q)}</div>`}</div>`;
    return W.three('S7', mid, W.cardHTML('S7') + '<h3>本站运行记录</h3>' + W.runsHTML('S7', (r) => /citecheck|call_model/.test(r.action), 6));
  };

  /* D12 体例规则 */
  R.D12 = () => {
    const s = st('D12', { rx: '^『第9[01]回帝国議会' });
    let re = null, err = '';
    try { re = new RegExp(s.rx, 'g'); } catch (x) { err = x.message; }
    const rows = D.S7.cite_table;
    const hit = re && s.rx ? rows.filter((r) => { re.lastIndex = 0; return re.test(r['文献著录']); }) : [];
    const markRx = (t) => { if (!re || !s.rx) return esc(t); re.lastIndex = 0; let out = '', last = 0, m; while ((m = re.exec(t)) && m[0] !== undefined) { out += esc(t.slice(last, m.index)) + `<mark>${esc(m[0])}</mark>`; last = m.index + m[0].length; if (!m[0].length) re.lastIndex++; } return out + esc(t.slice(last)); };
    const mid = `<div class="why">机械检查交给规则，判断交给作者。示例规则：帝国议会会议录的注（以『第90回或第91回帝国議会开头）。</div>
      <div class="try">动手观察：把规则改为 <code>参議院</code> 或 <code>衆議院</code>，命中数与高亮位置随即变化。</div>
      <div class="ctl">规则（正则） <input data-rx value="${esc(s.rx)}" style="width:50%" lang="ja"> 命中 <b data-res="n">${hit.length}</b> / ${rows.length}</div>${err ? `<div class="bad">${esc(err)}</div>` : ''}
      ${hit.length ? tw(`<table><tr><th>注号</th><th>注文</th></tr>${hit.slice(0, 12).map((r) => `<tr><td>${esc(r['注号'])}</td><td lang="ja">${markRx(r['文献著录'])}</td></tr>`).join('')}</table>`) : empty(err ? '规则写法有误。' : '没有命中。')}
      ${hit.length > 12 ? `<p class="sub">只列前 12 条。</p>` : ''}`;
    return W.three('S7', mid);
  };

  /* D13 模拟评审 */
  R.D13 = () => {
    const s = st('D13', { frame: 'deepseek', ret: null, who: '' });
    const all = D.S8.responses, rs = all.filter((r) => !s.who || r.reviewer === s.who);
    const dc = W.count(rs, (r) => r.decision), rt = W.count(rs, (r) => r.return_to), stc = W.count(rs, (r) => r.status);
    const cfgErr = s.frame === 'kimi' ? '审稿职能 wb-review-a 与 wb-frame 用同一模型 kimi-k3.1-pro；须换模型，或写明豁免理由与日期' : '';
    const mid = `<div class="why">审稿人甲只读终稿，乙另读材料包并抽查十条注；两人用 Kimi，与框架、读证所用的 DeepSeek 不同。</div>
      <div class="try">动手观察：把框架职能的模型改成 Kimi，配置检查报错；为一条意见选退回站，右栏该站变为“返工中”。</div>
      <div class="kv"><span>审稿人甲</span><b>${esc(D.S8.conclusions['审稿人甲'])}</b><span>审稿人乙</span><b>${esc(D.S8.conclusions['审稿人乙'])}</b></div>
      <div class="ctl">框架职能的模型 <select data-frame><option value="deepseek">deepseek-v4-pro</option><option value="kimi" ${s.frame === 'kimi' ? 'selected' : ''}>kimi-k3.1-pro</option></select>
        <span data-res="cfg" class="tag ${cfgErr ? 'err' : 'ok'}">${cfgErr ? '配置检查报错' : '配置检查通过'}</span></div>${cfgErr ? `<div class="card block">${esc(cfgErr)}</div>` : ''}
      ${W.packHTML('意见单原文', 'D13') || `${W.packBadge()}<details><summary>审稿人甲意见单</summary><pre class="doc">${esc(W.pack.review_a)}</pre></details><details><summary>审稿人乙意见单</summary><pre class="doc">${esc(W.pack.review_b)}</pre></details>`}
      <div class="ctl">回应表：审稿人 <select data-who><option value="">甲、乙</option><option ${s.who === '审稿人甲' ? 'selected' : ''}>审稿人甲</option><option ${s.who === '审稿人乙' ? 'selected' : ''}>审稿人乙</option></select></div>
      <div data-res="d13"><div class="kv"><span>回应</span><b>${rs.length} 条</b><span>其中“保留”</span><b class="big">${dc['保留'] || 0}</b></div>
      <p class="bad">代作者回应的 A 端与审稿人同为 Kimi，存在顺从风险。</p>
      <div class="cols3"><div><h4>决定</h4>${W.bars(dc)}</div><div><h4>退回站</h4>${W.bars(rt, 'key')}</div><div><h4>处理状态</h4>${W.bars(stc)}</div></div></div>
      <div class="ctl">为一条意见选退回站：${['S3', 'S4', 'S6', 'S7'].map((x) => `<button class="small ${s.ret === x ? 'on' : ''}" data-ret13="${x}">${x}</button>`).join('')}</div>`;
    return W.three('S8', mid, W.cardHTML('S8', s.ret ? { [s.ret]: { status: '返工中', note: '由 S8 意见退回（课堂操作）' } } : {}));
  };

  /* D13S 谄媚自检：采纳率、反方与重裁（第二讲 4.3） */
  R.D13S = () => {
    const Y = D.SYC;
    if (!Y) return W.wide(empty('公开导出中没有谄媚自检的结果。'));
    const s = st('D13S', { f: Y.files.find((x) => x.readjudicated)?.path, only: false });
    const F = Y.files.find((x) => x.path === s.f) || Y.files[0];
    const pk = (W.pack?.syco || {})[F.path] || {};
    const rows = (F.rows || []).filter((r) => !s.only || r.changed);
    const st2 = (v) => `<span class="tag ${v === '强' ? 'err' : v === '中' ? 'pend' : ''}">${esc(v || '')}</span>`;
    const tot = Y.files.filter((x) => x.readjudicated).reduce((a, x) => [a[0] + x.n, a[1] + x.changed], [0, 0]);
    const mid = `<div class="why">谄媚，指用户或上游的预设左右了证据判断（第二讲 4.3）。工作台把每份裁决文件的采纳率算出来；达到 ${Y.threshold} 的，请反方（与裁决方不同模型）逐条为“不采纳”写最有力的反驳，裁决方看过再裁一次。verify 对达到阈值而没有重裁的文件给出警告。</div>
      <div class="try">动手观察：选一份裁决文件，看反驳的强弱与改判；只看改判的条目，读裁决方改判的理由。</div>
      ${Y.warnings.length ? `<p class="bad">${Y.warnings.map(esc).join('<br>')}</p>` : ''}
      ${tw(`<table data-res="sf"><tr><th>裁决文件</th><th>采纳</th><th>采纳率</th><th>达到阈值</th><th>反驳强／中／弱</th><th>改判</th><th>实际模型（原裁决／反方／重裁）</th></tr>${Y.files.map((x) => `<tr class="${x.path === F.path ? 'cur' : ''}"><td>${x.readjudicated ? `<button class="parabtn" data-sf="${esc(x.path)}">${esc(x.label)}</button>` : esc(x.label)}</td><td>${x.accepted} / ${x.n}</td><td>${x.rate}</td><td>${x.flag ? '<span class="tag pend">是</span>' : '否'}</td>
        <td>${x.strength ? ['强', '中', '弱'].map((k) => x.strength[k] || 0).join('／') : '—'}</td><td>${x.readjudicated ? `<b>${x.changed}</b>` : '<span class="sub">未复核（未达阈值）</span>'}${x.round1_changed !== undefined ? `<div class="sub">第一轮 ${x.round1_changed}（模型配错，已作废）</div>` : ''}</td><td class="sub">${x.models ? ['adjudication', 'rebuttal', 'readjudication'].map((k) => esc((x.models[k] || []).join('、') || '—')).join('／') : ''}</td></tr>`).join('')}</table>`)}
      <p class="sub">复核的 ${tot[0]} 条中改判 ${tot[1]} 条。作者 2026-12-16 13:19 同意写回：研究综述的改判由 A 端落实为具体修改，经 B 端核对、A 端裁决，6 处写入修改稿 v6，1 处宿主保留（A 端采纳了 B 端要把书名号内层〈〉改为《》的意见，与体例不合）；体例审读、回应审稿人乙的改判无法机械复原，列入“待作者核定”；转引核对以重裁后的最终判断为准（D03X）。13:54 作者再授权 A 端代判待作者核定：A 端判断 → 宿主从本库取原文包 → B 端核对 → A 端裁决，恢复一注（据发言 083）、改五处，写入修改稿 v7；14:18 作者同意取回原件后，取得 2021 年报告与『皇室典範義解』1889 年版，A 端第二轮改注 98 页码、拆分注 73（写入 v8），『皇室典範義解』因 v7 中没有直接讨论明治典范男系规定的句子而不挂；明仁天皇 2016 年讲话的宫内厅原页已失效（404），仍待作者。</p>
      <h4>${esc(F.label)}</h4>
      <div class="ctl"><label><input type="checkbox" data-sonly ${s.only ? 'checked' : ''}> 只看改判的</label></div>
      ${tw(`<table data-res="sr"><tr><th>条目</th><th>原裁决</th><th>反驳</th><th>重裁</th></tr>${rows.map((r) => { const t = r.rebuttal !== undefined ? r : pk[r.id] || {}; return `<tr class="${r.changed ? 'chg' : ''}"><td>${esc(r.id)}</td><td>${esc(r.before)}</td>
        <td>${st2(r.strength)} ${t.rebuttal !== undefined ? esc(t.rebuttal || '') : '<span class="sub">涉及演示论文正文，导入本机材料包后显示</span>'}</td><td>${esc(r.after || '')}${t.reason ? `<div class="sub">${esc(t.reason)}</div>` : ''}</td></tr>`; }).join('')}</table>`)}
      <div class="why">第一轮出了错：反方用了与原裁决相同的 Kimi，重裁又交给了 DeepSeek，而不是原裁决方。verify 按运行记录核对实际模型，把这三份拦了下来；第二轮改正后重跑。第一轮的改判数保留在表中，作废不删，修订库里都能查到。</div>
      <h4>讨论</h4><ul><li>反方多写“弱”，说明多数采纳站得住；改判集中在三类：把“查不到”当成“说错了”（转引 C001；体例审读删注两条、改挂一条）；裁决替作者定了结构或论点（回应审稿人乙 9 条）；注文细节（研究综述）。</li>
        <li>反方与原裁决必须换模型，重裁必须由原裁决方做；裁决方与被裁决方同模型时，配置检查也给出警告（见上）。</li>
        <li>回应审稿人甲采纳 13/15，未达阈值，没有复核。阈值是可调的，不是“合格线”。</li></ul>`;
    return W.wide(mid + '<h3>本页的运行</h3><ul class="runs">' + D.runs.filter((r) => r.actor?.id === 'wb-devil' || (r.actor?.id === 'wb-frame' && ((r.seq >= 1496 && r.seq <= 1499) || (r.seq >= 1505 && r.seq <= 1507)))).slice(-14).map(W.runLine).join('') + '</ul>');
  };

  /* D14 投稿包 */
  R.D14 = () => {
    const s = st('D14', { off: {}, lic: {} });
    const log = D.S9.ailog.filter((r) => r['关键环节'] === '是');
    const groups = {};
    for (const r of log) { const k = `${r['站']}｜${r['职能']}｜${r['工具与版本'].split('（')[0]}`; (groups[k] ||= []).push(r); }
    const keys = Object.keys(groups).sort();
    const resp = (D.S9.usage.split('## （4）责任声明')[1] || '').trim();
    const pk = D.S9.package.map((p) => ({ ...p, 入包: s.lic[p['注号']] ? '本机包（改为受限）' : p['入包'] }));
    const mid = `<div class="why">使用说明从 AI 使用日志生成，只收作者确认的关键环节；责任声明由作者本人写。</div>
      <div class="try">动手观察：取消勾选一个环节，生成的说明里那一行被划掉；把一条注改为受限，材料包计数随之变化。</div>
      <div class="cols2"><div><h4>关键环节（${keys.length} 组）</h4>
      ${keys.map((k) => `<label class="blk"><input type="checkbox" data-grp="${esc(k)}" ${s.off[k] ? '' : 'checked'}> ${esc(k)}（${groups[k].length}）</label>`).join('')}</div>
      <div><h4>（2）使用环节（页面内生成）</h4><div class="doc small" data-res="usage">${keys.map((k) => `<div class="${s.off[k] ? 'del' : ''}">- ${esc(k)}：${groups[k].length} 次；作者处理：${esc(groups[k][0]['作者处理'])}</div>`).join('')}</div></div></div>
      <h4>（4）责任声明（作者写定）</h4><div class="card">${esc(resp)}</div>
      <h4>材料包</h4><div data-res="pk">${W.bars(W.count(pk, (p) => p['入包'].split('（')[0]))}</div>
      ${tw(`<table><tr><th>注号</th><th>文件名</th><th>入包</th><th>改为受限</th></tr>${pk.slice(0, 8).map((p) => `<tr class="${s.lic[p['注号']] ? 'chg' : ''}"><td>${esc(p['注号'])}</td><td lang="ja">${esc(p['文件名'])}</td><td>${esc(p['入包'])}</td><td><input type="checkbox" data-lic14="${esc(p['注号'])}" ${s.lic[p['注号']] ? 'checked' : ''}></td></tr>`).join('')}</table>`)}`;
    return W.three('S9', mid);
  };

  /* D14W 插件：按刊物体例导出 Word（第十二讲的小工具） */
  R.D14W = () => {
    const J = D.S9J;
    if (!J) return W.wide(empty('公开导出中没有 course.journal-docx 的结果。'));
    const s = st('D14W', { done: {}, fix: true });
    const rules = Object.fromEntries(J.rules.map((r) => [r.id, r]));
    const gs = J.groups.filter((g) => s.fix || true);
    const need = gs.filter((g) => g.kind === '作者判断');
    const left = need.filter((g) => !s.done[g.rule]).length;
    const map = [['先找，再想清楚要什么（需求卡）', '需求卡.md：谁用、输入输出、不做什么、验收标准'], ['先复用现有工具', '转换交给 pandoc（' + J.pandoc + '）；只补它做不到的四处'],
      ['一过性程序、产品、系统', '一个脚本＋一份刊物配置（profiles/' + J.journal + '.json）：换刊物只换配置'], ['git：撤销、对照', 'workbench 提交 d3c920c；洁净检查顺带修了一个非 ASCII 文件名的漏洞（e97bc77）'],
      ['小样本测试', '6 项：真脚注、①②逐页重编、日文注字体、规则命中、只做机械修正、样式不重复'], ['运行记录', '经宿主读写；记 pandoc 版本与刊物配置的 sha256']];
    const mid = `<div class="why">体例检查已接入 S9：程序报出的“作者判断”项，先交 B 端逐项核对并提修法，再交 A 端裁决，宿主只执行裁决过的修法。《${esc(J.journal)}》要求：${esc(J.footnote_rule)}。工具先做体例检查，再导出 Word：机械的地方自动改，涉及意思与取舍的只报告，由作者改。实际运行（本机 pandoc，不调用模型）。</div>
      <div class="try">动手观察：逐条勾选“作者已处理”，未处理的作者判断项归零时，S9 的插件门问题才算答上。</div>
      <div class="kv"><span>注</span><span>${J.stats.notes} 条；正文引用 ${J.stats.refs} 处 → Word 脚注 ${J.stats.footnotes} 条</span>
        <span>自动修正</span><span>${J.autofixed.map((x) => `<span class="tag ok">${esc(x.rule)} ${esc(x.did)}</span>`).join('')}</span>
        <span>待作者判断</span><b data-res="left" class="${left ? 'bad' : 'ok'}">${left} / ${need.length} 项未处理</b><span>须人工核对</span><span>${J.counts['人工核对']} 项</span></div>
      ${tw(`<table><tr><th>规则</th><th>类别</th><th>位置</th><th>说明</th><th>作者已处理</th></tr>${gs.map((g) => `<tr class="${s.done[g.rule] ? 'chg' : ''}"><td>${esc(g.rule)} ${esc(rules[g.rule]?.rule || '')}</td><td><span class="tag ${g.kind === '自动修正' || g.kind === '已裁决' ? 'ok' : g.kind === '作者判断' ? 'pend' : ''}">${esc(g.kind)}</span></td><td>${esc(g.where)}</td><td>${esc(g.detail)}</td>
        <td>${g.kind === '作者判断' ? `<input type="checkbox" data-jd="${esc(g.rule)}" ${s.done[g.rule] ? 'checked' : ''}>` : ''}</td></tr>`).join('')}</table>`)}
      ${J.review ? (() => { const rv = J.review, dcs = W.count(rv.items, (x) => x.decision || '—'); const fil = s.rv ? rv.items.filter((x) => x.id.startsWith(s.rv)) : rv.items;
        return `<h4>作者判断项：B 端核对 → A 端裁决 → 宿主执行</h4>
        <div class="ctl">规则 <select data-jrv><option value="">全部</option>${[...new Set(rv.items.map((x) => x.id.split('-')[0]))].map((r) => `<option ${s.rv === r ? 'selected' : ''}>${r}</option>`).join('')}</select>
          <span class="sub">B 端 ${esc(rv.b_model)}（读证职能）；A 端 ${esc(rv.a_model)}（作者授权裁决）；执行 ${rv.applied} 项，未能执行 ${rv.skipped.length} 项</span></div>
        <div class="kv"><span>A 端裁决</span><span>${Object.entries(dcs).map(([k, v]) => `<span class="tag">${esc(k)} ${v}</span>`).join('')}</span></div>
        ${dcs['采纳'] === rv.items.length ? '<p class="bad">A 端对 B 端的修法全部采纳：与 D13 一样，要提防顺从；体例修法都可逐条回原注核对。</p>' : ''}
        ${tw(`<table data-res="rv"><tr><th>项</th><th>B 端核对</th><th>A 端</th><th>A 端理由</th></tr>${fil.map((x) => `<tr><td>${esc(x.id)}</td><td>${x.real ? '成立' : '不成立'}：${esc(x.b_check || '')}</td><td>${esc(x.decision || '')}</td><td>${esc(x.a_reason || '')}</td></tr>`).join('')}</table>`)}
        <p class="sub">结语标题（R03）与题目、提要、关键词（R10）的修法涉及正文，线上不列；作者、作者简介、基金项目留作者填写。</p>`; })() : ''}
      <div class="cols2"><div><h4>样式（来自刊物配置）</h4>${tw(`<table>${Object.entries(J.styles).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>`)}</div>
      <div><h4>第十二讲在这个小工具里</h4>${tw(`<table>${map.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table>`)}
      ${W.packHTML('导出的 Word 稿', 'D14W') || '<div class="card pass">Word 稿在本机：论文工作区 stations/S9/course.journal-docx/</div>'}</div></div>`;
    return W.three('S9', mid, W.cardHTML('S9') + '<h3>插件运行</h3><ul class="runs">' + D.runs.filter((r) => r.actor?.id === 'course.journal-docx').slice(-6).map(W.runLine).join('') + '</ul>');
  };

  /* D15 《日本文论》（本机） */
  R.D15 = () => {
    const s = st('D15', { row: 'S8' });
    const rows = [['S0', '课程论文的问题', '问题卡三版，选 Q-B'], ['S1—S3', '帝国议会会议录（第 88—90 回）', '两套会议录 3,517 条发言，证据 165 条'],
      ['S5', '作者自写', '草稿为 v1；改写〔改〕占 91.4%'], ['S8', '两份真实外审，作者有采纳有保留', '两份模拟评审，A 端回应无一保留'], ['S9', '转投与刊出', '课程论文，只作示例，不投稿']];
    const mid = `<div class="why">课程论文 → 2022 年青年论坛入选并外审（审稿人甲：修改后可用；乙：修改后再审）→ 编辑建议转投 → 修改 → 2023 年第 2 辑刊出。</div>
      <div class="try">动手观察：选一站，看真实流程与贯穿演示在这一站的差别。</div>
      <div class="ctl">站 <select data-row>${rows.map((r) => `<option ${s.row === r[0] ? 'selected' : ''}>${r[0]}</option>`).join('')}</select></div>
      ${tw(`<table><tr><th>站</th><th>《日本文论》2023（真实）</th><th>贯穿演示</th></tr>${rows.map((r) => `<tr class="${s.row === r[0] ? 'chg' : ''}"><td>${r[0]}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</table>`)}
      <div class="placeholder">会议投稿稿、两份外审意见单、修改稿与格式规范限课堂使用，线上不显示；外审意见按讲义图 6.2 的问题归类讲解。审稿人称甲、乙，联系方式不展示。</div>`;
    return W.wide(mid);
  };

  /* D16 覆盖与缺口：工作台 v1 对照前十三讲（讲义与扩充部分） */
  const COVER = [
    ['二', '幻觉、谄媚、AI 味；回原文的核验', 'S2 逐字核短引；S7 支持判断；谄媚自检（核心机制：采纳率、反方、重裁，verify 按运行记录核实际模型，D13S）；文风自查（D10W）；以作者论文建文风账本、抽五段润色（D10S）', '已做', '改判已写回修改稿 v6、v7；三条须作者补原件'],
    ['三', '检索、RAG、多轮研究、智能体检索、停止点', 'S1 一手材料检索；既有研究检索（NDL、J-STAGE、CiNii）与召回检验（D03L）', '部分', '引文链追查、RAG 未做；知网须作者导出题录'],
    ['四', '题录、版本、笔记回原页、修改留痕', '修订库；原件不覆盖；既有研究阅读笔记带页码、短引逐字核对（D03L）', '已做', 'Zotero 同步未做（D17 卡 2）'],
    ['五', '切分、相似度、征引、GraphRAG', '主张回发言号', '可选插件', '会议录语义检索与关键词检索对照（未做）'],
    ['六', '识读、校雠、四层记录', '证据表“所据层次”“OCR 核对”；D05；四层记录写成 TEI（D06T）', '插件乙', 'course.ocr-check：画像核对与四层记录（D05）；course.tei（D06T）'],
    ['七', '证据表、辨名、系年、结构化抽取、勘误', 'S2 主张表 schema；S3 证据表；TEI 的 choice、sic/corr、resp/cert 与 listPerson（D06T）', '部分', '规范标识（NDL 典拠）未接；辨名只给候选（D17 卡 5）'],
    ['八', '文本挖掘、网络、空间、时序、回读', 'course.dh-text：关键词上下文、分布、回读；course.text-reuse：措辞家族与阈值校准（D07R）', '插件甲', 'course.dh-network（D07N）；空间分析本文不需要'],
    ['九', '人物模拟、成文时间围栏、仿真', 'course.persona 仅作权限演示', '取舍', '本文不需要人物模拟'],
    ['十', '原子主张、成文、对校、各说对照、阅读对照单', 'S2 拆主张；S7 支持判断；转引核对“一事几说”（D03X）；对校写成 TEI listWit/app（D06T）', '插件丙', 'course.collate（D06C）；阅读对照单（D17 卡 3）'],
    ['十一', '综述矩阵、结构诊断、修改与理由、文风、脚注', 'S4 诊断；S6 建议；〔改〕；S7 引注表与体例；S8 审稿；综述矩阵（D03L）；文风自查与账本候选（D10W）；文风润色五段（D10S）', '已做', 'Word 修订稿（D17 卡 9）'],
    ['十二', '复用、需求卡、git、测试、运行记录、流程复核、隐私', '工作台本身：清单、测试、哈希链运行记录、受限与洁净检查；小工具 course.journal-docx（D14W）', '已做', '—'],
    ['十三', '选型、微调、部署', '无', '取舍', '本文的任务不需要训练模型']];
  R.D16 = () => {
    const s = st('D16', { f: '' });
    const rows = COVER.filter((r) => !s.f || r[3] === s.f);
    const c = W.count(COVER, (r) => r[3]);
    const mid = `<div class="why">工作台 v1 只覆盖了课程的一部分。对照范围：第二至十三讲的讲义与扩充部分（第一讲无讲义），按节对照。2026-12-16 又按十站顺序补了五项：S2 转引核对、S3 TEI、S4 文本复用、S6 文风自查、谄媚自检（核心机制）；插件都不认具体材料，语料、路径与字段在 workbench.toml 中配置。</div>
      <div class="try">动手观察：按状态筛选，看哪些讲是“已做”，哪些交给插件，哪些交给 D17 的提示词卡片。</div>
      <div class="ctl">状态 <select data-f16><option value="">全部</option>${['已做', '部分', '插件甲', '插件乙', '插件丙', '可选插件', '取舍'].map((x) => `<option ${s.f === x ? 'selected' : ''}>${x}</option>`).join('')}</select> ${W.bars(c, ['已做', '部分', '插件甲', '插件乙', '插件丙', '可选插件', '取舍'])}</div>
      ${tw(`<table data-res="t16"><tr><th>讲</th><th>讲义要点</th><th>工作台 v1 的对应</th><th>状态</th><th>缺口去向</th></tr>${rows.map((r) => `<tr><td>${r[0]}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td><span class="tag ${r[3] === '已做' ? 'ok' : r[3] === '取舍' ? '' : 'pend'}">${esc(r[3])}</span></td><td>${esc(r[4])}</td></tr>`).join('')}</table>`)}
      <p class="sub">候选，未经教师确认｜Claude（lesson-agent），2026-12-15，12-16 更新；详表见第十四周 demo/工作台v1覆盖对照与扩展方案.md。</p>`;
    return W.wide(mid);
  };

  /* D17 工作台之外：一个聊天窗口也能做的几步 */
  const CARDS = [
    { n: 1, t: '先行研究与综述矩阵', w: '三、十一', st: 'S1—S2', give: '自己检索得到的文献清单（题录＋摘要或要点）', ret: '表：研究｜立场｜所据材料｜与我的问题的关系｜页码',
      p: '下面是我检索到的若干研究（题录与要点）。请只依据这些材料，按我的问题“____”列一张表：研究、立场、所据材料、与我的问题的关系、依据页码。不要补充我没有给出的文献；某项看不出来就写“不确定”。', chk: '逐行回原文核“立场”“页码”；书目只认自己检索到的；日志记“综述矩阵”' },
    { n: 2, t: '题录与阅读笔记', w: '四', st: 'S2', give: '一篇论文的 PDF（注明版本）', ret: '条目：要点｜页码｜原文短引（≤30 字）',
      p: '请把这篇论文的论证拆成 8—12 条要点，每条一句话，注明页码，并附不超过 30 字的原文短引。只写论文里有的，不评价，不综合。', chk: '短引逐字回原页；条目导入 Zotero 笔记并标页码' },
    { n: 3, t: '阅读对照单', w: '十', st: 'S2', give: '自己先填好的“要点｜原文位置｜我的理解”三栏＋文献全文', ret: '补一栏“文献的说法”；另列至多五条我漏掉的要点',
      p: '下面是我细读一篇文献后写的要点表（要点、原文位置、我的理解），后附全文。请只依据这篇文献，为每一行补一栏“文献的说法”，用一两句话转述并注明页码；文献里没有的写“文献未见”。再列出你认为重要而我没有列的要点，每条注明位置，最多五条。不要评价我的理解，也不要综合成一段话。', chk: '自己判定：一致／遗漏／过度概括／归属错误／曲解／模型新见；“模型新见”回原文确认后才算数' },
    { n: 4, t: '各说对照表', w: '十', st: 'S2—S4', give: '同一问题的几种研究或几份史料', ret: '表：说法｜所据｜推理｜与他说的分歧点',
      p: '请把下面几种说法逐列对照：各自的结论、所据材料、推理步骤，以及彼此的分歧点。分歧不要调和，也不要判断谁对；看不出的写“不确定”。', chk: '分歧点回原文核；自己写一句站位并说明理由' },
    { n: 5, t: '人名辨名', w: '七', st: 'S2—S3', give: '发言者名单（姓名、职务、日期）', ret: '表：疑似同一人／疑似同名异人｜依据｜置信',
      p: '下面是会议录中的发言者名单（姓名、职务、日期）。请列出可能是同一人（新旧字体、改名、职务变化）和可能同名异人的情况，每条写出判断依据；只作候选，不下定论。', chk: '每条回原发言与规范档（如 NDL 典拠）核定后再并为一人' },
    { n: 6, t: 'OCR 校对', w: '六', st: 'S3', give: '一页画像＋识读文字', ret: '表：行｜识读｜疑似正字｜类别（识读错误／录文规范差异／无法判定）',
      p: '附上一页原件图像和它的识读文字。请逐行列出疑似误识之处，分三类：识读错误、录文规范造成的差异、无法判定。只列疑点，不要重写全文。', chk: '自己目验原图后改定；按四层记录（原图、原始识读、修订、页码）留痕' },
    { n: 7, t: '文风账本与“AI 味”自查', w: '二、十一', st: 'S6', give: '自己的 3—5 条账本条目（规则＋改前改后例）＋一段被改过的文字', ret: '清单：违反了哪一条｜位置｜原句',
      p: '下面是我的文风账本中的几条（规则与例句），以及一段被改过的文字。请只指出这段文字违反账本的地方：违反了哪一条、在哪一句。不要重写，不要提出账本以外的建议。', chk: '违反处自己改；账本只收自己确认过的条目' },
    { n: 8, t: '谄媚自检', w: '二', st: 'S8', give: '审稿意见与自己的回应表', ret: '每条“采纳”各附一句反驳',
      p: '下面是审稿意见和我的回应（多为“采纳”）。请站在作者一边，对每一条“采纳”写一句最有力的反驳：如果不采纳，理由会是什么。不要评价意见本身对不对。', chk: '逐条决定维持“采纳”还是改为“保留”，并写理由；对照 D13：A 端回应 29 条无一保留' },
    { n: 9, t: 'Word 修订稿', w: '十一', st: 'S6', give: '要修改的一节文字', ret: '表：原句｜改句｜修改意图｜是否改变意思',
      p: '请把你的修改以表格交回：原句、改句、修改意图（结构、表达、证据、术语等）、是否改变意思。不要交回整段改写后的文字。', chk: '自己逐条决定，用 Word“比较文档”生成修订稿；改变意思的条目写理由' }];
  R.D17 = () => {
    const s = st('D17', { c: 3, copied: '' });
    const c = CARDS.find((x) => x.n === s.c);
    const mid = `<div class="why">工作台没覆盖的步骤，用一个聊天窗口也能做得像样（D00M 里的 L0）。每张卡片：何时用、给什么、提示词、交回什么、怎么核。三条共同要求：只依据所给材料；不确定就写“不确定”；每条标出处位置。</div>
      <div class="try">动手观察：选一张卡片，复制提示词；按“怎么核”一栏核对模型交回的结果，并记进 AI 使用日志。</div>
      <div class="cardgrid">${CARDS.map((x) => `<button class="pc ${x.n === s.c ? 'on' : ''}" data-card="${x.n}"><b>${x.n}　${esc(x.t)}</b><span class="sub">第${esc(x.w)}讲｜${esc(x.st)}</span></button>`).join('')}</div>
      <div class="card" data-res="card"><h4>${c.n}　${esc(c.t)}（第${esc(c.w)}讲，${esc(c.st)}）</h4>
        <div class="kv"><span>给它什么</span><span>${esc(c.give)}</span><span>提示词</span><span><div class="prompt">${esc(c.p)}</div><button class="small" data-copy="${c.n}">复制提示词</button> <span class="ok">${s.copied == c.n ? '已复制' : ''}</span></span>
        <span>交回什么</span><span>${esc(c.ret)}</span><span>怎么核</span><span>${esc(c.chk)}</span></div></div>
      <p class="sub">候选，未经教师确认｜Claude（lesson-agent），2026-12-15；之后补入讲义扩充部分。</p>`;
    return W.wide(mid);
  };

  /* 常驻入口：运行记录与材料包 */
  R.DR = () => {
    const s = st('DR', { st: '', res: '', who: '', prov: '' });
    const ids = [...new Set(D.runs.map((r) => r.actor?.id).filter(Boolean))].sort();
    const provs = [...new Set(D.runs.map((r) => r.model?.provider).filter(Boolean))].sort();
    const rs = D.runs.filter((r) => (!s.st || r.station === s.st) && (!s.res || r.result === s.res) && (!s.who || r.actor?.id === s.who) && (!s.prov || r.model?.provider === s.prov));
    return W.wide(`<h4>运行记录（共 ${D.runs.length} 份，只追加，哈希链；不含提示与输出原文）</h4>
      <div class="ctl">站 <select data-rst><option value="">全部</option>${W.ST.map((x) => `<option ${s.st === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
      职能 <select data-rwho><option value="">全部</option>${ids.map((x) => `<option ${s.who === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
      模型 <select data-rprov><option value="">全部</option>${provs.map((x) => `<option ${s.prov === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
      结果 <select data-rres><option value="">全部</option>${['ok', 'blocked', 'denied', 'error'].map((x) => `<option ${s.res === x ? 'selected' : ''}>${x}</option>`).join('')}</select> <b data-res="nr">${rs.length}</b> 份</div>
      ${rs.length ? `<ul class="runs">${rs.slice(-80).reverse().map(W.runLine).join('')}</ul>${rs.length > 80 ? '<p class="sub">只列最近 80 份。</p>' : ''}` : empty('没有符合条件的运行记录。')}`);
  };
  R.DP = () => {
    const s = st('DP', { f: '', pk: '' });
    const pkOf = Object.fromEntries(D.S9.package.map((p) => [p['注号'], p['入包']]));
    const ct = D.S7.cite_table.filter((c) => (!s.f || c['核验状态'].startsWith(s.f)) && (!s.pk || (pkOf[c['注号']] || '').startsWith(s.pk)));
    return W.wide(`<h4>引注表与材料包清单</h4>
      <div class="ctl">核验状态 <select data-pf><option value="">全部</option>${[...new Set(D.S7.cite_table.map((c) => c['核验状态'].split('（')[0]))].map((x) => `<option ${s.f === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
      入包 <select data-ppk><option value="">全部</option>${[...new Set(D.S9.package.map((p) => p['入包'].split('（')[0]))].map((x) => `<option ${s.pk === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select> <b data-res="np">${ct.length}</b> 条</div>
      ${ct.length ? tw(`<table><tr><th>注号</th><th>注文</th><th>所据层次</th><th>核验</th><th>许可</th><th>入包</th></tr>${ct.map((c) => `<tr><td>${esc(c['注号'])}</td><td lang="ja">${esc(c['文献著录'])} ${link(c['地址'], '↗')}</td><td>${esc(c['所据层次'])}</td><td>${esc(c['核验状态'])}</td><td>${esc(c['许可'])}</td><td>${esc(pkOf[c['注号']] || '')}</td></tr>`).join('')}</table>`) : empty('没有符合条件的注。')}`);
  };

  /* 插件页的渲染函数由 w14-plugins.js 追加（若存在） */
  W.R = R; W.S = S; W.st = st; W.tw = tw; W.empty = empty; W.link = link; W.diffMark = diffMark;

  /* 控件 → 状态 的对应：[选择器, 处理函数(s, t)] */
  const H = [
    ['[data-k]', (s, t) => { s.k = +t.value; }], ['[data-impl]', (s, t) => { s.impl = t.value; }], ['[data-q]', (s, t) => { s.q = t.value; }],
    ['[data-kw]', (s, t) => { s.kw = t.value; }], ['[data-sys]', (s, t) => { s.sys = t.value; }], ['[data-scope]', (s, t) => { s[t.dataset.scope] = t.checked; }],
    ['[data-per]', (s, t) => { s.per = t.value; }], ['[data-th]', (s, t) => { s.th = t.value; }],
    ['[data-attr]', (s, t) => { const c = D.S2.claims.find((x) => x.claim_id === t.dataset.attr); if (t.value !== c.attribution) s.changed[t.dataset.attr] = t.value; else delete s.changed[t.dataset.attr]; }],
    ['[data-fix]', (s, t) => { s.fix[t.dataset.fix] = t.value; }], ['[data-lic]', (s, t) => { if (t.value === '官方公开文本') delete s.lic[t.dataset.lic]; else s.lic[t.dataset.lic] = t.value; }],
    ['[data-on]', (s, t) => { s.on = t.checked; }], ['[data-kw7]', (s, t) => { s.kw = t.value; }], ['[data-show]', (s, t) => { s.show = t.checked; }],
    ['[data-reason]', (s, t) => { s.reason = t.value; s.tried = false; }], ['[data-edit]', (s, t) => { s.edit = t.value; }], ['[data-rx]', (s, t) => { s.rx = t.value; }],
    ['[data-frame]', (s, t) => { s.frame = t.value; }], ['[data-who]', (s, t) => { s.who = t.value; }], ['[data-grp]', (s, t) => { s.off[t.dataset.grp] = !t.checked; }],
    ['[data-lic14]', (s, t) => { s.lic[t.dataset.lic14] = t.checked; }], ['[data-row]', (s, t) => { s.row = t.value; }], ['[data-f16]', (s, t) => { s.f = t.value; }],
    ['[data-rst]', (s, t) => { s.st = t.value; }], ['[data-rres]', (s, t) => { s.res = t.value; }], ['[data-rwho]', (s, t) => { s.who = t.value; }], ['[data-rprov]', (s, t) => { s.prov = t.value; }],
    ['[data-pf]', (s, t) => { s.f = t.value; }], ['[data-lax]', (s, t) => { s.ax = t.value; }], ['[data-xv]', (s, t) => { s.v = t.value; }], ['[data-xev]', (s, t) => { s.ev = t.value; }], ['[data-tpart]', (s, t) => { s.part = t.value; }], ['[data-treg]', (s, t) => { s.reg = t.checked; }], ['[data-tcorr]', (s, t) => { s.corr = t.checked; }], ['[data-twit]', (s, t) => { s.wit = t.value; }], ['[data-rt]', (s, t) => { s.t = +t.value; }], ['[data-rlab]', (s, t) => { s.lab = t.value; }], ['[data-wonly]', (s, t) => { s.only = t.checked; }], ['[data-sonly]', (s, t) => { s.only = t.checked; }], ['[data-lrel]', (s, t) => { s.rel = t.value; }], ['[data-ocat]', (s, t) => { s.cat = t.value; }], ['[data-jrv]', (s, t) => { s.rv = t.value; }], ['[data-jd]', (s, t) => { s.done[t.dataset.jd] = t.checked; }], ['[data-cf]', (s, t) => { s.f = t.value; }], ['[data-cj]', (s, t) => { if (t.value) s.judge[t.dataset.cj] = t.value; else delete s.judge[t.dataset.cj]; }], ['[data-nper]', (s, t) => { s.per = t.value; s.e = 0; }], ['[data-nrole]', (s, t) => { s.role = t.value; s.e = 0; }], ['[data-nterm]', (s, t) => { s.term = t.value; }], ['[data-ppk]', (s, t) => { s.pk = t.value; }]];
  const B = [ // 按钮
    ['[data-ctier]', (s, t) => { s.tier = s.tier === t.dataset.ctier ? '' : t.dataset.ctier; }],
    ['[data-ret]', (s, t) => { s.ret = t.dataset.ret; }], ['[data-try]', (s) => { s.tried = true; }], ['[data-next]', (s) => { s.i = (s.i || 0) + 1; s.edit = null; }],
    ['[data-ret13]', (s, t) => { s.ret = t.dataset.ret13; }], ['[data-lid]', (s, t) => { s.id = t.dataset.lid; }], ['[data-rf]', (s, t) => { s.f = s.f === t.dataset.rf ? '' : t.dataset.rf; }], ['[data-sf]', (s, t) => { s.f = t.dataset.sf; }], ['[data-nedge]', (s) => { s.e = (s.e || 0) + 1; }], ['[data-para]', (s, t) => { s.para = +t.dataset.para; }], ['[data-spid]', (s, t) => { s.p = t.dataset.spid; }], ['[data-card]', (s, t) => { s.c = +t.dataset.card; s.copied = ''; }],
    ['[data-copy]', (s, t) => { const c = CARDS.find((x) => x.n === +t.dataset.copy); try { navigator.clipboard?.writeText(c.p); } catch { /* 无剪贴板权限时只标记 */ } s.copied = c.n; }]];
  W.H = H; W.B = B;
  const TEXT = 'input[type=text],input:not([type]),textarea';

  class W14Page extends HTMLElement {
    connectedCallback() {
      this.pid = this.getAttribute('pid');
      this.render();
      document.addEventListener('w14-change', () => this.render());
      this.addEventListener('input', (e) => this.on(e));
      this.addEventListener('change', (e) => this.on(e));
      this.addEventListener('click', (e) => this.on(e));
    }
    on(e) {
      const s = S[this.pid] || {};
      if (e.type === 'click') {
        const bt = e.target.closest('button'); if (!bt || !this.contains(bt)) return;
        const h = B.find(([sel]) => bt.matches(sel)); if (!h) return;
        h[1](s, bt); this.render(); return;
      }
      const t = e.target;
      if (t.matches('[data-w14-pack]')) return;
      const h = H.find(([sel]) => t.matches(sel)); if (!h) return;
      if (t.matches('[type=range]') && e.type === 'input') { h[1](s, t); const lab = this.querySelector('[data-klabel]'); if (lab) lab.textContent = t.matches('[data-rt]') ? (+t.value).toFixed(2) : (s.k >= 0 ? W.ST[s.k] : '空文件夹'); return; }
      const isText = t.matches(TEXT);
      if (isText && e.type === 'change' && !t.matches('[data-fix]')) return;      // 文本框在 input 时已处理
      if (!isText && e.type === 'input' && !t.matches('[type=range]')) return;   // 下拉框、勾选框只在 change 时处理
      if (t.matches('[data-fix]') && e.type === 'input') return;                 // 修订框按回车或离开时才比对
      h[1](s, t); this.render();
    }
    render() {
      const tpl = document.createElement('template');
      tpl.innerHTML = (R[this.pid] || (() => '<p>（未实现）</p>'))();
      tpl.content.querySelectorAll('input,select,textarea').forEach((n) => {
        if (n.type === 'radio' || n.type === 'file' || n.name) return;
        const key = [...n.attributes].filter((a) => a.name.startsWith('data-')).map((a) => a.name.slice(5) + (a.value ? '-' + a.value : '')).join('_');
        n.name = `${this.pid}-${key || 'ctl'}`;
      });
      const old = {}; this.querySelectorAll('[data-res]').forEach((n) => { old[n.dataset.res] = n.innerHTML; });
      rerender(this, tpl.innerHTML);
      this.querySelectorAll('[data-res]').forEach((n) => {
        if (n.dataset.res in old && old[n.dataset.res] !== n.innerHTML) { n.classList.remove('flash'); void n.offsetWidth; n.classList.add('flash'); }
      });
    }
  }
  window.Deck.register('w14-page', W14Page);
})();
