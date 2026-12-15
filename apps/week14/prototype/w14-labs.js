/* 第十四周各页组件｜候选，未经教师确认｜Claude（lesson-agent，lesson-demo），2026-12-15
 * 一个组件 <w14-page pid="Dxx">，按页号分派；页面状态只在内存。所有数字取自 W14_PUBLIC，页面内的计数与检查为实际计算。 */
(() => {
  'use strict';
  const { esc, rerender } = window.Deck;
  const W = window.W14, D = W.D;
  const S = {}; // 各页状态
  const st = (pid, init) => (S[pid] ||= init);
  const link = (u, t) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t || '原页')}</a>` : '';
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);

  const R = {};

  /* D00 十站与三种实现 */
  R.D00 = () => {
    const s = st('D00', { k: -1, impl: 'L0' });
    const who = {
      L0: { S0: '作者', S1: '作者＋一个聊天窗口', S2: '作者', S3: '作者', S4: '作者', S5: '作者', S6: '作者＋聊天窗口', S7: '作者', S8: '作者＋聊天窗口', S9: '作者' },
      L1: { S0: '作者', S1: '作者', S2: '读证员', S3: '读证员', S4: '框架顾问', S5: '作者', S6: '框架顾问', S7: '读证员', S8: '框架顾问＋读证员', S9: '作者' },
      L2: { S0: '作者（框架提替代表述）', S1: '检索职能', S2: '读证职能', S3: '读证职能', S4: '框架职能＋插件', S5: '作者', S6: '框架职能', S7: '读证职能＋citecheck', S8: '审稿人甲、乙', S9: '宿主生成草稿，作者写责任声明' } }[s.impl];
    const cur = s.k >= 0 ? W.ST[s.k] : null;
    const mid = `<h3>十站：从问题到投稿</h3>
      <div class="why">一个论文文件夹、三份记录（流程卡、AI 使用日志、引注表）与十道门；实现方式可以不同，“做什么、留什么”不变。</div>
      <div class="bar">推进到：<input type="range" min="-1" max="9" value="${s.k}" data-k style="width:240px"> <b>${cur || '空文件夹'}</b></div>
      <div class="bar">实现方式：${['L0', 'L1', 'L2'].map((x) => `<label><input type="radio" name="impl" value="${x}" ${s.impl === x ? 'checked' : ''} data-impl> ${x}</label>`).join(' ')}
        <span class="muted">L0 纸笔或本地文档＋一个聊天窗口；L1 两个智能体；L2 指挥＋职能（本演示）</span></div>
      <table><tr><th>站</th><th>名称</th><th>过门前必须回答</th><th>谁来做（${s.impl}）</th></tr>
      ${D.stations.map((x, i) => `<tr class="${i === s.k ? 'hl' : ''}"><td>${x.id}</td><td>${esc(x.name)}</td><td>${esc(x.gate)}</td><td>${esc(who[x.id])}</td></tr>`).join('')}</table>
      <div class="try">动手观察：切换 L0、L1、L2，只有最后一列变化；拖动滑块，左栏文件夹按运行记录逐站长出来。</div>`;
    return W.three(cur, mid);
  };

  /* D01 问题卡三版 */
  R.D01 = () => {
    const s = st('D01', { q: 'B' });
    const qb = D.S1.queries.filter((q) => /^B/.test(q.id));
    const plans = {
      A: { name: 'Q-A 两个时刻', text: '议会怎样说明“皇统”：1946 年皇室典范审议与 2005—2026 年皇位继承论争的比较', rows: [['帝国议会', '第 90—91 回', '宪法改正案、皇室典範案委员会', '（不限）', '皇統、男系、皇位繼承'], ['国会', '第 162—165 回、第 221 回', '内阁委员会、议院运营委员会', '（不限）', '皇位継承、皇室典範']], real: false },
      B: { name: 'Q-B 政府答辩（作者选定）', text: '政府在议会中怎样为皇位继承制度辩护——从金森德次郎到 2026 年法案说明', rows: qb.map((q) => [q.system || 'kokkai', JSON.stringify(q.params).slice(0, 60), '', q.params.speakerPosition || q.params.speakerRole || q.params.speaker || '', q.params.any || '']), real: true },
      C: { name: 'Q-C 用语', text: '“男系”何时成为议会中的争点：会议录中“皇統”“男系”“女系”的用法变化（1946—2026）', rows: [['国会', '1947—2026', '（不限）', '（不限）', '男系'], ['国会', '1947—2026', '（不限）', '（不限）', '女系'], ['帝国议会', '第 90—91 回', '（不限）', '（不限）', '皇統']], real: false } }[s.q];
    const mid = `<h3>S0 问题卡：三种收窄</h3>
      <div class="why">问题的写法决定 S1 要查什么。作者 2026-12-14 选定 Q-B，Q-A 留作之后的进一步做法。</div>
      <div class="bar">${['A', 'B', 'C'].map((x) => `<label><input type="radio" name="q" value="${x}" ${s.q === x ? 'checked' : ''} data-q> Q-${x}</label>`).join(' ')}</div>
      <p><b>${esc(plans.name)}</b>：${esc(plans.text)}</p>
      <h4>由此得出的 S1 检索清单 ${plans.real ? '<span class="tag ok">实际核准并执行</span>' : '<span class="tag warn">教学构造（未执行）</span>'}</h4>
      <table><tr><th>系统</th><th>范围</th><th>会议</th><th>发言者／身份</th><th>关键词</th></tr>
      ${plans.rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>
      <div class="try">动手观察：从 Q-B 切到 Q-C，检索的重心从“谁在说”转到“用什么词”。</div>`;
    return W.three('S0', mid);
  };

  /* D02 写法与命中 */
  R.D02 = () => {
    const s = st('D02', { kw: '皇統', sys: 'all' });
    const hits = D.S4.kwic.filter((h) => h.term === s.kw || (h.left + h.hit + h.right).includes(s.kw));
    const recs = D.S1.records;
    const by = W.count(hits.filter((h) => s.sys === 'all' || (s.sys === 'teikoku' ? (h.date || '') < '1947' : (h.date || '') >= '1947')), (h) => (h.date || '????').slice(0, 3) + '0s');
    const b13 = recs.find((r) => r['查询'] === 'B13'), c02 = recs.find((r) => r['查询'] === 'C02');
    const mid = `<h3>S1 两套会议录：写法与命中</h3>
      <div class="why">同一个问题，换一种写法、换一个系统，命中就不同。下面的计数在已取回的发言上实时计算。</div>
      <div class="bar">关键词：<select data-kw>${['皇統', '男系', '女系', '女帝', '女性天皇'].map((k) => `<option ${k === s.kw ? 'selected' : ''}>${k}</option>`).join('')}</select>
        系统：<select data-sys><option value="all">两套</option><option value="teikoku" ${s.sys === 'teikoku' ? 'selected' : ''}>帝国议会（1946）</option><option value="kokkai" ${s.sys === 'kokkai' ? 'selected' : ''}>国会（1947—）</option></select></div>
      <h4>按年代的命中（关键词上下文 ${hits.length} 处）</h4>${W.bars(by)}
      <h4>新旧字体：国会会议录检索系统的实际命中</h4>
      <table><tr><th>查询</th><th>条件</th><th>命中数</th></tr>
        <tr><td>C02</td><td class="jp">皇位継承（新字体）</td><td>${esc(c02?.['命中数'])}</td></tr>
        <tr><td>B13</td><td class="jp">皇位繼承（旧字体）</td><td>${esc(b13?.['命中数'])}</td></tr></table>
      <p class="muted">两者相同：该系统检索时把新旧字体当作同一个字。帝国议会战前部分是 OCR 文本，零命中不等于没有。</p>
      <h4>示例（前 5 处）</h4>${hits.slice(0, 5).map((h) => `<div class="card jp">${esc(h.left)}<mark>${esc(h.hit)}</mark>${esc(h.right)}　<span class="muted">${esc(h.date)} ${esc(h.speaker || '')}</span> ${link(h.speechURL, '发言')}</div>`).join('')}
      <div class="try">动手观察：从“女帝”换到“女性天皇”，看命中年代的移动。</div>`;
    return W.three('S1', mid, W.cardHTML('S1') + '<h3>本站运行记录</h3>' + W.runsHTML('S1', (r) => /tool:/.test(r.action), 6));
  };

  /* D03 参考人与停止理由 */
  R.D03 = () => {
    const s = st('D03', { kokkai: true, teikoku: true, role: true, names: true });
    const rec = Object.fromEntries(D.S1.records.map((r) => [r['查询'], r]));
    const parts = [];
    if (s.kokkai) parts.push('国会会议录（1947-05-03—2026-12-31）按“皇位継承”“男系”“男系男子”“女性天皇”“女系”“皇室典範”及职务条件');
    if (s.teikoku) parts.push('帝国议会会议录第 90—91 回按“皇位”“皇統”“女帝”及皇室典範案委员会全文');
    const role = s.role ? `参考人项下“皇位継承”命中 ${rec.B09?.['命中数']} 条，公述人项下命中 ${rec.B10?.['命中数']} 条` : '';
    const names = s.names ? `苇津珍彦、里见岸雄按发言者姓名检索均为 ${rec.B11?.['命中数']} 命中，仅表示上述系统和条件下未见其作为发言者的记录` : '';
    const ok = s.kokkai && s.teikoku && s.role && s.names;
    const pos = D.S1.positions.slice(0, 8);
    const mid = `<h3>S1 停止理由：查不到也是结果</h3>
      <div class="why">停止理由要写成一句可以复核的话：在哪些系统、什么范围、以什么条件、截至哪一天、结果如何。</div>
      <div class="bar">${[['kokkai', '国会会议录'], ['teikoku', '帝国议会会议录'], ['role', '参考人、公述人'], ['names', '指定论者姓名']].map(([k, t]) => `<label><input type="checkbox" data-scope="${k}" ${s[k] ? 'checked' : ''}> ${t}</label>`).join(' ')}</div>
      <div class="card ${ok ? 'pass' : 'block'}"><b>停止理由（自动改写）</b><br>截至 2026-12-14，已在${parts.join('；并在') || '（未选系统）'}检索${role ? '；' + role : ''}${names ? '；' + names : ''}；不宣称已经找全。
        ${ok ? '' : '<div class="bad">范围不全：S1 的门不放行。</div>'}</div>
      <h4>零命中的两种性质</h4>
      <table><tr><th>查询</th><th>条件</th><th>命中</th><th>性质</th></tr>
        ${['B03', 'B04', 'B11', 'B12'].map((k) => `<tr><td>${k}</td><td>${esc(rec[k]?.['条件'])}</td><td>${esc(rec[k]?.['命中数'])}</td><td>${esc(rec[k]?.['处理'])}</td></tr>`).join('')}</table>
      <h4>C02（不限发言者）中政府一方的实际职务写法</h4>
      <table><tr><th>职务栏</th><th>发言数</th></tr>${pos.map((p) => `<tr><td class="jp">${esc(Object.values(p)[0])}</td><td>${esc(Object.values(p)[1])}</td></tr>`).join('')}</table>
      <div class="try">动手观察：去掉“参考人、公述人”，停止理由少一句，门不放行。</div>`;
    return W.three('S1', mid);
  };

  /* D04 主张表 */
  R.D04 = () => {
    const s = st('D04', { per: 'P1', th: 'all', changed: {} });
    const cs = D.S2.claims.filter((c) => c.batch.startsWith(s.per) && (s.th === 'all' || c.thinking === s.th));
    const qc = W.count(cs, (c) => c.quote_check), at = W.count(cs, (c) => s.changed[c.claim_id] || c.attribution);
    const all = D.S2.claims, on = all.filter((c) => c.thinking === 'on'), off = all.filter((c) => c.thinking === 'off');
    const long = (a) => a.filter((c) => c.b_quote && c.b_quote.length > 60).length;
    const mid = `<h3>S2 主张表：短引逐字可查</h3>
      <div class="why">读证职能（DeepSeek）拆主张；宿主逐条核对短引是否原样见于原发言；A 端（Kimi，作者授权）复核归属。</div>
      <div class="bar">时段：<select data-per>${['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'].map((p, i) => `<option value="${p}" ${s.per === p ? 'selected' : ''}>${['1946', '1947—2004', '2005—2011', '2012—2016', '2017—2020', '2021—2025', '2026'][i]}</option>`).join('')}</select>
        思考：<select data-th><option value="all">全部</option><option value="on" ${s.th === 'on' ? 'selected' : ''}>开</option><option value="off" ${s.th === 'off' ? 'selected' : ''}>关</option></select></div>
      <div class="kv"><span>本组主张</span><b>${cs.length}</b><span>短引核对</span><span>${Object.entries(qc).map(([k, v]) => `<span class="tag ${k === '逐字一致' ? 'ok' : 'err'}">${esc(k)} ${v}</span>`).join('')}</span>
        <span>归属</span><span>${Object.entries(at).map(([k, v]) => `<span class="tag">${esc(k)} ${v}</span>`).join('')}</span>
        <span>思考开／关</span><span>开 ${on.length} 条，原短引超 60 字 ${long(on)}；关 ${off.length} 条，原短引超 60 字 ${long(off)}（A 端已改短）</span></div>
      <table><tr><th>发言者</th><th>短引</th><th>概括</th><th>归属</th></tr>
      ${cs.slice(0, 12).map((c) => `<tr class="${s.changed[c.claim_id] ? 'hl' : ''}"><td>${esc(c.speaker)}<br><span class="muted">${esc(c.date)}</span></td><td class="jp">${esc(c.quote)} ${link(c.speechURL, '↗')}</td><td>${esc(c.claim)}</td>
        <td><select data-attr="${esc(c.claim_id)}">${['本人主张', '转述他人或既有见解', '说明制度现状', '对质问的条件性回答'].map((a) => `<option ${(s.changed[c.claim_id] || c.attribution) === a ? 'selected' : ''}>${a}</option>`).join('')}</select>
        ${s.changed[c.claim_id] ? '<div class="bad">已改归属：待回原页</div>' : ''}</td></tr>`).join('')}</table>
      <div class="try">动手观察：改一条的归属，计数随之变；切到“关”，看原短引超长的比例。</div>`;
    return W.three('S2', mid, W.cardHTML('S2') + '<h3>本站运行记录</h3>' + W.runsHTML('S2', (r) => r.action === 'call_model', 5));
  };

  /* D05 原页—识读—修订 */
  R.D05 = () => {
    const s = st('D05', { fix: {} });
    const es = D.S3.evidence.filter((e) => e['系统'] === '帝国議会会議録').slice(0, 6);
    const mid = `<h3>S3 原页—识读—修订</h3>
      <div class="why">帝国议会会议录的文本由 OCR 生成，系统文本是“识读”，要回到画像（原页）核对；作者改定的才是“修订”。</div>
      ${es.map((e) => { const f = s.fix[e['证据号']]; return `<div class="card ${f ? 'pass' : ''}"><b>${esc(e['证据号'])}</b> ${esc(e['日期'])} ${esc(e['发言者'])} ${link(e['画像链接'], '画像（原页）')} ${link(e['发言链接'], '系统文本')}
        <div class="jp">识读：${esc(e['短引'])}</div>
        <div>修订：<input data-fix="${esc(e['证据号'])}" value="${esc(f ?? e['短引'])}" style="width:90%" class="jp"></div>
        <span class="tag ${f && f !== e['短引'] ? 'ok' : 'warn'}">所据层次：${f && f !== e['短引'] ? '人工修订（课堂）' : esc(e['所据层次'])}</span> <span class="tag warn">${esc(e['OCR核对'])}</span></div>`; }).join('')}
      <div class="try">动手观察：打开画像，对照后改正一处，所据层次随之改变（课堂操作，不写回工作区）。</div>`;
    return W.three('S3', mid);
  };

  /* D06 证据表与材料包 */
  R.D06 = () => {
    const s = st('D06', { lic: {} });
    const es = D.S3.evidence.slice(0, 14);
    const where = (e) => { const l = s.lic[e['证据号']] || '官方公开文本'; return l === '受限' || l === '未刊' ? '本机包' : '公开包（待 A14-04）'; };
    const c = W.count(D.S3.evidence, (e) => where(e));
    const mid = `<h3>S3 证据表：用途与许可</h3>
      <div class="why">证据表 ${D.S3.evidence.length} 条（A 端代作者选定）：直引 ${D.S3.evidence.filter((e) => e['用途'] === '直引').length}、间接 ${D.S3.evidence.filter((e) => e['用途'] === '间接').length}。一条材料进不进公开包，由许可决定；会议录的再利用范围待 A14-04。</div>
      <div>${Object.entries(c).map(([k, v]) => `<span class="tag">${esc(k)} ${v}</span>`).join('')}</div>
      <table><tr><th>证据号</th><th>日期／发言者</th><th>短引</th><th>用途</th><th>许可</th><th>入包</th></tr>
      ${es.map((e) => `<tr class="${s.lic[e['证据号']] ? 'hl' : ''}"><td>${esc(e['证据号'])}</td><td>${esc(e['日期'])}<br>${esc(e['发言者'])}</td><td class="jp">${esc(e['短引'])}</td><td>${esc(e['用途'])}</td>
        <td><select data-lic="${esc(e['证据号'])}">${['官方公开文本', '受限', '未刊'].map((l) => `<option ${(s.lic[e['证据号']] || '官方公开文本') === l ? 'selected' : ''}>${l}</option>`).join('')}</select></td><td>${esc(where(e))}</td></tr>`).join('')}</table>
      <div class="try">动手观察：把一条改为“受限”，它移到本机包，计数随之改变。</div>`;
    return W.three('S3', mid);
  };

  /* D07 插件启停 */
  R.D07 = () => {
    const s = st('D07', { on: true, kw: '女帝' });
    const hits = D.S4.kwic.filter((h) => h.term === s.kw);
    const by = W.count(hits, (h) => (h.date || '????').slice(0, 3) + '0s');
    const den = D.runs.filter((r) => r.actor?.id === 'course.persona');
    const tog = D.runs.filter((r) => /^plugin:/.test(r.action || ''));
    const mid = `<h3>S4 插件：第八周文本挖掘</h3>
      <div class="why">启用、停用只改 workbench.toml 的一行；启用后 S4 多出两条门问题和插件自己的目录。</div>
      <label><input type="checkbox" data-on ${s.on ? 'checked' : ''}> 启用 course.dh-text</label>
      ${s.on ? `<div class="bar">关键词：<select data-kw7>${['男系', '女系', '皇統', '女帝', '女性天皇'].map((k) => `<option ${k === s.kw ? 'selected' : ''}>${k}</option>`).join('')}</select> ${hits.length} 处</div>${W.bars(by)}
        <p class="muted">格局主要来自检索写法与材料构成（发言表就是用这些词查出来的），兼有用语本身的变化；不能据频次推论立场。</p>` : '<div class="placeholder">插件已停用：S4 只剩原来的门问题；插件此前写下的记录保留。</div>'}
      <h4>人物模拟插件（第九周）写证据表：被宿主拒绝</h4>
      <ul class="runs">${den.map(W.runLine).join('')}</ul>
      <h4>插件启停记录</h4><ul class="runs">${tog.map(W.runLine).join('')}</ul>
      <div class="try">动手观察：取消启用，看右栏 S4 的门问题消失。</div>`;
    return W.three('S4', mid, W.cardHTML('S4', { plugins: s.on ? ['course.dh-text'] : [] }));
  };

  /* D08 论证诊断（本机） */
  R.D08 = () => {
    const s = st('D08', { ret: null });
    const p = W.pack;
    const mid = `<h3>S4 论证诊断</h3>
      <div class="why">框架职能（DeepSeek）诊断作者草稿的论证链，标明类型（跳步、材料不足、结论过宽、概念不清、反例），并给两种收窄结构；作者选了“理由类型法”。</div>
      ${W.packHTML('诊断原文') || `<pre style="white-space:pre-wrap;font-size:13px;max-height:52vh;overflow:auto">${esc(p.diagnosis)}</pre>`}
      <div class="bar">对一条诊断：<button class="small" data-ret="S3">采纳并退回 S3</button><button class="small" data-ret="S1">采纳并退回 S1</button><button class="small" data-ret="">保留并写理由</button></div>
      <div class="try">动手观察：选“退回 S3”，右栏 S3 变为“返工中”。</div>`;
    return W.three('S4', mid, W.cardHTML('S4', s.ret ? { [s.ret]: { status: '返工中', note: '由 S4 诊断退回（课堂操作）' } } : {}));
  };

  /* D09 初稿与〔改〕 */
  R.D09 = () => {
    const s = st('D09', { show: true });
    const a = D.S6.assembly;
    const ratio = a['〔改〕占比'];
    let body = '';
    if (W.pack) {
      const t = W.pack.paper_marked.split('\n').filter((l) => l && !/^\[\^/.test(l)).slice(0, 40).join('\n');
      body = `<div style="max-height:46vh;overflow:auto;font-size:13.5px">${esc(t).replace(/〔改〕([\s\S]*?)〔\/改〕/g, (m, x) => s.show ? `<mark>${x}</mark>` : x).replace(/\n/g, '<br>')}</div>`;
    }
    const mid = `<h3>S5—S6 作者稿与改写</h3>
      <div class="why">本演示的分工照实写出：作者草稿原样为作者稿 v1；S6 由 A 端（Kimi，作者授权）按裁决分节改写。〔改〕标出模型新写或明显改写的文字。</div>
      <div class="kv"><span>正文字数</span><b>${esc(a['正文字数（不含标记与注号）'])}</b><span>〔改〕字数</span><b>${esc(a['〔改〕文字字数'])}</b><span>〔改〕占比</span><b class="bad">${(ratio * 100).toFixed(1)}%</b><span>注</span><span>${esc(a['注数'])}（会议录 ${esc(a['会议录注'])}，草稿原注 ${esc(a['草稿原注'])}）</span></div>
      <label><input type="checkbox" data-show ${s.show ? 'checked' : ''}> 高亮〔改〕</label>
      ${W.packHTML('正文') || body}
      <div class="try">动手观察：读右栏使用说明的这一行，它是从记录里生成的，不是事后补写。</div>`;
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
    const mid = `<h3>S6 修改建议：意思改变须由作者定</h3>
      <div class="why">框架职能（DeepSeek）提出 ${sug.length} 条建议，标明类型与是否改变意思；A 端（Kimi，作者授权）逐条裁决。</div>
      <h4>类型</h4>${W.bars(t)}<h4>裁决</h4>${W.bars(dc)}
      <h4>改变意思的 ${mc.length} 条</h4><table><tr><th>节</th><th>编号</th><th>类型</th><th>裁决</th></tr>${mc.map((x) => `<tr><td>${esc(x.sid)}</td><td>${esc(x.id)}</td><td>${esc(x.type)}</td><td>${esc(dec[x.sid + x.id] || '')}</td></tr>`).join('')}</table>
      <h4>试一试：采纳一条改变意思的建议</h4>
      <div class="bar">理由：<input data-reason value="${esc(s.reason)}" style="width:60%" placeholder="为什么采纳（必填）"><button class="small" data-try>采纳</button></div>
      ${s.tried ? (blocked ? '<div class="card block"><b>门检查未通过</b>：改变意思的修改缺少理由，不进入下一站。</div>' : `<div class="card pass"><b>已记入修改日志</b>：${esc(s.reason)}</div>`) : ''}`;
    return W.three('S6', mid);
  };

  /* D11 核注 */
  R.D11 = () => {
    const s = st('D11', { i: 0, edit: null });
    const J = D.S7.judgments, sp = W.count(J, (j) => j.support);
    const flips = J.filter((j) => j.first_support && j.first_support !== j.support);
    const ev = D.S3.evidence.filter((e) => e['用途'] === '直引');
    const e = ev[s.i % ev.length]; const q = s.edit ?? e['短引'];
    const same = W.norm(q) === W.norm(e['短引']);
    const diff = [...q].map((ch, k) => ch === e['短引'][k] ? esc(ch) : `<mark>${esc(ch)}</mark>`).join('');
    const mid = `<h3>S7 核注：程序做的，也要核</h3>
      <div class="why">citecheck（提交 a493045）配对脚注与原文；读证职能（DeepSeek）判断支持关系；宿主核对依据句。</div>
      <table><tr><th>citecheck</th><th>脚注</th><th>找到原文</th><th>原因</th></tr>
        <tr><td>第一次</td><td>${D.S7.citecheck_run1.n}</td><td class="bad">${D.S7.citecheck_run1.located}</td><td>注文的会议录名没有『』，它按书名号取题名，找不到</td></tr>
        <tr><td>第二次</td><td>${D.S7.citecheck_run2.n}</td><td>${D.S7.citecheck_run2.located}</td><td>体例改为『…議録』；但同一会议多次发言时有 41 条配错文件</td></tr></table>
      <h4>支持判断（重判后）</h4>${W.bars(sp)}
      <p class="muted">换上本注原文重判后，判断改变的有 ${flips.length} 条（例：不支持→支持、支持→部分支持）。</p>
      <h4>引文比对：改一个字试试</h4>
      <div class="bar"><button class="small" data-next>换一条</button> ${esc(e['证据号'])} ${esc(e['日期'])} ${esc(e['发言者'])} ${link(e['发言链接'], '原文')}</div>
      <div class="jp">证据表短引：${esc(e['短引'])}</div>
      <div>正文引文：<input data-edit class="jp" style="width:90%" value="${esc(q)}"></div>
      <div class="card ${same ? 'pass' : 'block'}"><b>${same ? '逐字一致：已核' : '不一致：核验状态改为待核，材料包中该注移入“未入包”'}</b><div class="jp">${diff}</div></div>`;
    return W.three('S7', mid, W.cardHTML('S7') + '<h3>本站运行记录</h3>' + W.runsHTML('S7', (r) => /citecheck|call_model/.test(r.action), 6));
  };

  /* D12 体例规则 */
  R.D12 = () => {
    const s = st('D12', { rx: '^『第\\d+回帝国議会' });
    let re = null, err = '';
    try { re = new RegExp(s.rx); } catch (x) { err = x.message; }
    const rows = D.S7.cite_table;
    const hit = re ? rows.filter((r) => re.test(r['文献著录'])) : [];
    const mid = `<h3>S7 体例：把规范拆成检查规则</h3>
      <div class="why">机械检查交给规则，判断交给作者。示例规则：帝国议会会议录的注。</div>
      <div class="bar">规则（正则）：<input data-rx value="${esc(s.rx)}" style="width:50%" class="jp"> 命中 <b>${hit.length}</b> / ${rows.length}</div>${err ? `<div class="bad">${esc(err)}</div>` : ''}
      <table><tr><th>注号</th><th>注文</th></tr>${hit.slice(0, 12).map((r) => `<tr class="hl"><td>${esc(r['注号'])}</td><td class="jp">${esc(r['文献著录'])}</td></tr>`).join('')}</table>
      <div class="try">动手观察：把规则改为 <code>頁$</code> 或 <code>閲覧</code>，命中随即变化。</div>`;
    return W.three('S7', mid);
  };

  /* D13 模拟评审 */
  R.D13 = () => {
    const s = st('D13', { frame: 'deepseek', ret: null });
    const rs = D.S8.responses, dc = W.count(rs, (r) => r.decision), rt = W.count(rs, (r) => r.return_to), stc = W.count(rs, (r) => r.status);
    const cfgErr = s.frame === 'kimi' ? '审稿职能 wb-review-a 与 wb-frame 用同一模型 kimi-k3.1-pro；须换模型，或写明豁免理由与日期' : '';
    const mid = `<h3>S8 模拟评审</h3>
      <div class="why">审稿人甲只读终稿，乙另读材料包并抽查十条注；两人用 Kimi，与框架、读证所用的 DeepSeek 不同。</div>
      <div class="kv"><span>审稿人甲</span><b>${esc(D.S8.conclusions['审稿人甲'])}</b><span>审稿人乙</span><b>${esc(D.S8.conclusions['审稿人乙'])}</b></div>
      ${W.packHTML('意见单原文') || `<details><summary>审稿人甲意见单</summary><pre style="white-space:pre-wrap;font-size:12.5px">${esc(W.pack.review_a)}</pre></details><details><summary>审稿人乙意见单</summary><pre style="white-space:pre-wrap;font-size:12.5px">${esc(W.pack.review_b)}</pre></details>`}
      <h4>作者回应（A 端代写，作者授权）</h4>${W.bars(dc)}<p class="bad">${rs.length} 条回应中“保留”为 ${dc['保留'] || 0}：代作者回应的模型与审稿人同为 Kimi，存在顺从风险。</p>
      <h4>退回站</h4>${W.bars(rt)}<h4>处理状态</h4>${W.bars(stc)}
      <h4>配置检查</h4><div class="bar">框架职能的模型：<select data-frame><option value="deepseek">deepseek-v4-pro</option><option value="kimi" ${s.frame === 'kimi' ? 'selected' : ''}>kimi-k3.1-pro</option></select></div>
      <div class="card ${cfgErr ? 'block' : 'pass'}"><b>${cfgErr ? '配置检查报错' : '配置检查通过'}</b>${cfgErr ? '：' + esc(cfgErr) : ''}</div>
      <div class="bar">为一条意见选退回站：${['S3', 'S4', 'S6', 'S7'].map((x) => `<button class="small" data-ret13="${x}">${x}</button>`).join('')}</div>`;
    return W.three('S8', mid, W.cardHTML('S8', s.ret ? { [s.ret]: { status: '返工中', note: '由 S8 意见退回（课堂操作）' } } : {}));
  };

  /* D14 投稿包 */
  R.D14 = () => {
    const s = st('D14', { off: {}, lic: {} });
    const log = D.S9.ailog.filter((r) => r['关键环节'] === '是');
    const groups = {};
    for (const r of log) { const k = `${r['站']}｜${r['职能']}｜${r['工具与版本'].split('（')[0]}`; (groups[k] ||= []).push(r); }
    const lines = Object.entries(groups).filter(([k]) => !s.off[k]).map(([k, rs]) => `- ${k}：${rs.length} 次；作者处理：${rs[0]['作者处理']}`);
    const resp = (D.S9.usage.split('## （4）责任声明')[1] || '').trim();
    const pk = D.S9.package.map((p) => ({ ...p, 入包: s.lic[p['注号']] ? '本机包（改为受限）' : p['入包'] }));
    const mid = `<h3>S9 使用说明与材料包</h3>
      <div class="why">使用说明从 AI 使用日志生成，只收作者确认的关键环节；责任声明由作者本人写。</div>
      <h4>关键环节（取消勾选看说明的变化）</h4>
      ${Object.keys(groups).map((k) => `<label style="display:block;font-size:13px"><input type="checkbox" data-grp="${esc(k)}" ${s.off[k] ? '' : 'checked'}> ${esc(k)}（${groups[k].length}）</label>`).join('')}
      <h4>（2）使用环节（页面内生成）</h4><pre style="white-space:pre-wrap;font-size:12.5px">${esc(lines.join('\n'))}</pre>
      <h4>（4）责任声明（作者写定）</h4><div class="card">${esc(resp)}</div>
      <h4>材料包</h4>${W.bars(W.count(pk, (p) => p['入包'].split('（')[0]))}
      <table><tr><th>注号</th><th>文件名</th><th>入包</th><th>改为受限</th></tr>${pk.slice(0, 8).map((p) => `<tr><td>${esc(p['注号'])}</td><td class="jp">${esc(p['文件名'])}</td><td>${esc(p['入包'])}</td><td><input type="checkbox" data-lic14="${esc(p['注号'])}" ${s.lic[p['注号']] ? 'checked' : ''}></td></tr>`).join('')}</table>`;
    return W.three('S9', mid);
  };

  /* D15 《日本文论》（本机） */
  R.D15 = () => {
    const mid = `<h3>对照：《日本文论》2023 的真实流程</h3>
      <div class="why">课程论文 → 2022 年青年论坛入选并外审（审稿人甲：修改后可用；乙：修改后再审）→ 编辑建议转投 → 修改 → 2023 年第 2 辑刊出。</div>
      <div class="placeholder">会议投稿稿、两份外审意见单、修改稿与格式规范限课堂使用，线上不显示；外审意见按讲义图（6.2）的六个问题归类讲解。审稿人称甲、乙，联系方式不展示。</div>
      <table><tr><th>站</th><th>《日本文论》2023（真实）</th><th>贯穿演示（本页各站）</th></tr>
        <tr><td>S1—S3</td><td>帝国议会会议录（第 88—90 回）</td><td>两套会议录 3517 条发言，证据 165 条</td></tr>
        <tr><td>S5</td><td>作者自写</td><td>草稿为 v1；改写〔改〕占 91.4%</td></tr>
        <tr><td>S8</td><td>两份真实外审，作者有采纳有保留</td><td>两份模拟评审，A 端回应无一保留</td></tr>
        <tr><td>S9</td><td>转投与刊出</td><td>课程论文，只作示例，不投稿</td></tr></table>`;
    return W.three(null, mid);
  };

  /* 常驻入口：运行记录与材料包 */
  R.DR = () => {
    const s = st('DR', { st: '', res: '' });
    const rs = D.runs.filter((r) => (!s.st || r.station === s.st) && (!s.res || r.result === s.res));
    return `<div class="w14" style="grid-template-columns:1fr"><section><h3>运行记录（共 ${D.runs.length} 份，只追加，哈希链）</h3>
      <div class="bar">站：<select data-rst><option value="">全部</option>${W.ST.map((x) => `<option ${s.st === x ? 'selected' : ''}>${x}</option>`).join('')}</select>
      结果：<select data-rres><option value="">全部</option>${['ok', 'blocked', 'denied', 'error'].map((x) => `<option ${s.res === x ? 'selected' : ''}>${x}</option>`).join('')}</select> ${rs.length} 份</div>
      <ul class="runs">${rs.slice(-80).reverse().map(W.runLine).join('')}</ul></section></div>`;
  };
  R.DP = () => {
    const s = st('DP', { f: '' });
    const ct = D.S7.cite_table.filter((c) => !s.f || c['核验状态'].startsWith(s.f));
    return `<div class="w14" style="grid-template-columns:1fr"><section><h3>引注表与材料包清单</h3>
      <div class="bar">核验状态：<select data-pf><option value="">全部</option>${[...new Set(D.S7.cite_table.map((c) => c['核验状态'].split('（')[0]))].map((x) => `<option ${s.f === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select> ${ct.length} 条</div>
      <table><tr><th>注号</th><th>注文</th><th>所据层次</th><th>核验</th><th>许可</th></tr>${ct.map((c) => `<tr><td>${esc(c['注号'])}</td><td class="jp">${esc(c['文献著录'])} ${link(c['地址'], '↗')}</td><td>${esc(c['所据层次'])}</td><td>${esc(c['核验状态'])}</td><td>${esc(c['许可'])}</td></tr>`).join('')}</table></section></div>`;
  };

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
      const t = e.target, s = S[this.pid] || {}; let hit = true;
      if (t.matches('[data-k]')) s.k = +t.value;
      else if (t.matches('[data-impl]')) s.impl = t.value;
      else if (t.matches('[data-q]')) s.q = t.value;
      else if (t.matches('[data-kw]')) s.kw = t.value;
      else if (t.matches('[data-sys]')) s.sys = t.value;
      else if (t.matches('[data-scope]')) s[t.dataset.scope] = t.checked;
      else if (t.matches('[data-per]')) s.per = t.value;
      else if (t.matches('[data-th]')) s.th = t.value;
      else if (t.matches('[data-attr]')) { const c = D.S2.claims.find((x) => x.claim_id === t.dataset.attr); if (t.value !== c.attribution) s.changed[t.dataset.attr] = t.value; else delete s.changed[t.dataset.attr]; }
      else if (t.matches('[data-fix]') && e.type === 'change') s.fix[t.dataset.fix] = t.value;
      else if (t.matches('[data-lic]')) s.lic[t.dataset.lic] = t.value === '官方公开文本' ? undefined : t.value;
      else if (t.matches('[data-on]')) s.on = t.checked;
      else if (t.matches('[data-kw7]')) s.kw = t.value;
      else if (t.matches('[data-ret]') && e.type === 'click') s.ret = t.dataset.ret || null;
      else if (t.matches('[data-show]')) s.show = t.checked;
      else if (t.matches('[data-reason]')) { s.reason = t.value; s.tried = false; }
      else if (t.matches('[data-try]') && e.type === 'click') s.tried = true;
      else if (t.matches('[data-next]') && e.type === 'click') { s.i = (s.i || 0) + 1; s.edit = null; }
      else if (t.matches('[data-edit]')) s.edit = t.value;
      else if (t.matches('[data-rx]')) s.rx = t.value;
      else if (t.matches('[data-frame]')) s.frame = t.value;
      else if (t.matches('[data-ret13]') && e.type === 'click') s.ret = t.dataset.ret13;
      else if (t.matches('[data-grp]')) s.off[t.dataset.grp] = !t.checked;
      else if (t.matches('[data-lic14]')) s.lic[t.dataset.lic14] = t.checked;
      else if (t.matches('[data-rst]')) s.st = t.value;
      else if (t.matches('[data-rres]')) s.res = t.value;
      else if (t.matches('[data-pf]')) s.f = t.value;
      else hit = false;
      if (hit && !(e.type === 'input' && t.matches('select,[type=checkbox],[type=radio]'))) this.render();
    }
    render() { rerender(this, (R[this.pid] || (() => '<p>（未实现）</p>'))()); }
  }
  window.Deck.register('w14-page', W14Page);
})();
