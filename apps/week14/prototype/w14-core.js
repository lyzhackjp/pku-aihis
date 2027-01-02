/* 第十四周贯穿演示的共用部分｜候选，未经教师确认｜Claude（lesson-agent，lesson-demo），2026-12-15
 * 数据：window.W14_PUBLIC（论文工作区的公开导出：结构、计数、状态、会议录链接与短引）；
 * 本机材料包（format w14-pack/v1）由教师课上导入，只在页面内存，不写入浏览器存储，含 Key 一类字段整份拒绝。 */
(() => {
  'use strict';
  const { esc } = window.Deck;
  const D = window.W14_PUBLIC || { stations: [], runs: [], tree: [] };
  const ST = ['S0', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9'];
  const W = { D, ST, pack: null, packMsg: '', emit: () => document.dispatchEvent(new CustomEvent('w14-change')) };

  /* 每站第一次与最后一次运行的序号：页面按站“推进”时用它截取文件夹与运行记录 */
  W.stationSpan = {};
  for (const r of D.runs) {
    if (!r.station) continue;
    const s = (W.stationSpan[r.station] ||= { first: r.seq, last: r.seq });
    s.first = Math.min(s.first, r.seq); s.last = Math.max(s.last, r.seq);
  }
  W.lastSeqUpTo = (st) => {
    if (!st) return 0;
    const k = ST.indexOf(st);
    return Math.max(0, ...ST.slice(0, k + 1).map((s) => W.stationSpan[s]?.last || 0));
  };

  /* 左栏：由运行记录重建的论文文件夹（到某站为止）；本站新增的文件高亮 */
  /* 文件归哪一站：导出带站号的照用；不带的（宿主文件）按路径归站 */
  const fileStation = (f) => f.station || (/^package\/材料包|^records\/引注表/.test(f.path) ? 'S7'
    : /AI使用日志/.test(f.path) ? 'S9' : /使用说明_补充/.test(f.path) ? 'S9' : 'S0');
  W.fileStation = fileStation;
  W.treeHTML = (st) => {
    const k = st ? ST.indexOf(st) : -1;
    const files = D.tree.filter((f) => ST.indexOf(fileStation(f)) <= k && !f.path.startsWith('.wb/'));
    if (!files.length) return '<p class="muted">（空文件夹）</p>';
    const groups = {};
    for (const f of files) {
      const parts = f.path.split('/');
      const top = parts.length > 2 ? parts.slice(0, 2).join('/') : parts.length === 2 ? parts[0] : '（本机）';
      (groups[top] ||= []).push(f);
    }
    return '<div class="tree">' + Object.entries(groups).sort().map(([g, fs]) => {
      const isNew = (f) => fileStation(f) === st;
      const fresh = fs.filter(isNew).length;
      const show = fs.length > 6 ? fs.filter(isNew).slice(0, 4) : fs;
      return `<div class="dir">${esc(g)}/ <span class="muted">${fs.length} 个${fresh ? `，本站新增 ${fresh}` : ''}</span></div>` +
        show.map((f) => `<div class="${isNew(f) ? 'new' : ''}">　${esc(f.path.split('/').slice(g === '（本机）' ? 0 : g.split('/').length).join('/') || f.path)}</div>`).join('') +
        (fs.length > show.length ? `<div class="muted">　……</div>` : '');
    }).join('') + '</div>';
  };

  /* 右栏：流程卡（到本站为止）与本站门 */
  W.cardHTML = (st, over = {}) => {
    const k = st ? ST.indexOf(st) : -1;
    return D.stations.map((s, i) => {
      const o = over[s.id] || {};
      const status = o.status || (i <= k ? s['状态'] : '未开始');
      const cls = status === '已过门' ? 'pass' : status === '返工中' ? 'block' : '';
      if (i > k + 1 && !o.status) return `<div class="card muted">${esc(s.id)} ${esc(s.name)}：未开始</div>`;
      return `<div class="card ${cls} ${s.id === st ? 'cur' : ''}"><b>${esc(s.id)} ${esc(s.name)}</b>　${esc(status)}
        ${s.id === st ? `<div class="gate">门：${esc(s.gate)}</div>${i <= k && s['作者判断'] ? `<div>判断：${esc(s['作者判断'])}</div><div class="sub">日期：${esc(s['日期'] || '')}</div>` : ''}
        ${(s.plugin_q || []).filter((q) => (over.plugins || W.plugins).includes(q.plugin)).map((q) => `<div class="tag pend">[${esc(q.plugin)}] ${esc(q.q)}</div>`).join('')}` : ''}
        ${o.note ? `<div class="bad">${esc(o.note)}</div>` : ''}</div>`;
    }).join('');
  };
  W.plugins = ['course.dh-text'];

  /* 本站新增的运行记录（摘要） */
  W.runsHTML = (st, filter = () => true, max = 12) => {
    const sp = W.stationSpan[st];
    if (!sp) return '<p class="muted">本站没有运行记录。</p>';
    const rs = D.runs.filter((r) => r.station === st && filter(r));
    const c = {};
    rs.forEach((r) => { const k = `${r.action}｜${r.result}`; c[k] = (c[k] || 0) + 1; });
    return `<p class="sub">本站运行 ${rs.length} 份（运行号 ${sp.first}—${sp.last}）</p>
      <div>${Object.entries(c).map(([k, v]) => `<span class="tag ${/denied|blocked|error/.test(k) ? 'err' : 'ok'}">${esc(k)} × ${v}</span>`).join('')}</div>
      <ul class="runs">${rs.slice(-max).map((r) => W.runLine(r)).join('')}</ul>`;
  };
  W.runLine = (r) => `<li><b>#${r.seq}</b> ${esc(r.station || '')} ${esc(r.actor?.id || '')}${r.actor?.slot && r.actor.slot !== r.actor.id ? '/' + esc(r.actor.slot) : ''}　${esc(r.action)}　<span class="tag ${r.result === 'ok' ? 'ok' : 'err'}">${esc(r.result)}</span>
      ${r.model ? `<span class="muted">${esc(r.model.provider || '')} ${esc(r.model.returned || r.model.requested || '')}${r.params?.thinking ? '（关闭思考）' : ''}</span>` : ''}
      ${r.reasons ? `<div class="bad">${esc(r.reasons.join('；'))}</div>` : ''}</li>`;

  /* 三栏外壳 */
  W.three = (st, mid, right) => {
    mid = mid.replace(/^\s*<h3>[\s\S]*?<\/h3>/, '');
    const tm = mid.match(/<div class="try">[\s\S]*?<\/div>/);
    if (tm) { mid = mid.replace(tm[0], ''); mid = /<div class="why">[\s\S]*?<\/div>/.test(mid) ? mid.replace(/(<div class="why">[\s\S]*?<\/div>)/, '$1' + tm[0]) : tm[0] + mid; }
    return `<div class="w14">
      <section><h3>论文文件夹${st ? `（到 ${esc(st)}）` : ''}</h3>${W.treeHTML(st)}</section>
      <section>${mid}</section>
      <section><h3>流程卡与本站的门</h3>${right ?? W.cardHTML(st)}</section></div>`; };
  W.wide = (mid) => `<div class="w14 wide"><section>${mid}</section></div>`;

  /* 本机材料包：导入（只在内存）；状态信息只显示在发起导入的那一页 */
  W.packHTML = (what, pid) => W.pack ? '' : `<div class="placeholder">${esc(what)}涉及教师草稿或演示论文正文，线上不显示。课上由教师导入本机材料包后显示。
      <div><label class="w14-pack">导入本机材料包…<input type="file" accept=".json" data-w14-pack="${esc(pid || '')}" hidden></label>
      ${W.packMsg && W.packPid === pid ? `<span class="${W.packOK ? 'ok' : 'bad'}">${esc(W.packMsg)}</span>` : ''}</div></div>`;
  W.packBadge = () => W.pack ? '<span class="tag ok">本机材料包已载入（只在本页内存）</span>' : '';
  document.addEventListener('change', async (e) => {
    if (!e.target.matches?.('[data-w14-pack]')) return;
    W.packPid = e.target.dataset.w14Pack;
    try {
      const j = JSON.parse(await e.target.files[0].text());
      if (j.format !== 'w14-pack/v1') throw new Error('不是第十四周本机材料包（format 应为 w14-pack/v1）');
      if (/"(apiKey|api_key|authorization)"\s*:/i.test(JSON.stringify(j))) throw new Error('材料包含 Key 一类的字段，整份拒绝');
      // 整周包会触发所有页面重绘。检查必读文本及第二节的可选记录，再替换旧包。
      const record = v => v && typeof v === 'object' && !Array.isArray(v);
      const a = j.entries;
      if (!record(a) || typeof a.diagnosis !== 'string' || typeof a.paper_marked !== 'string' ||
          ('lit_s6' in a && !(Array.isArray(a.lit_s6) && a.lit_s6.every(t => typeof t === 'string'))) ||
          ('lit_quotes' in a && !(record(a.lit_quotes) && Object.values(a.lit_quotes).every(
            list => Array.isArray(list) && list.every(q => q == null || (record(q) && typeof q.quote === 'string'))))) ||
          ('xc_rows' in a && !(record(a.xc_rows) && Object.values(a.xc_rows).every(
            x => record(x) && typeof x.study === 'string' && typeof x.claim === 'string'))))
        throw new Error('材料包的条目或阅读记录格式不符');
      W.pack = j.entries; W.packMsg = '已导入'; W.packOK = true;
    } catch (err) { W.packMsg = '未导入：' + err.message; W.packOK = false; }
    W.emit();
  });

  W.count = (arr, f) => arr.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m; }, {});
  /* 横条：年代、站号一类按键排序，其余按数值降序；order 可显式给出 */
  W.bars = (obj, order) => {
    let es = Object.entries(obj);
    if (Array.isArray(order)) es = order.filter((k) => k in obj).map((k) => [k, obj[k]]).concat(es.filter(([k]) => !order.includes(k)));
    else if (order === 'key' || (order == null && es.every(([k]) => /^(\d|S\d|\?|P\d)/.test(k)))) es.sort((a, b) => String(a[0]).localeCompare(String(b[0])));
    else es.sort((a, b) => b[1] - a[1]);
    const m = Math.max(1, ...es.map((e) => e[1]));
    return `<div class="hbars">${es.map(([k, v]) => `<div class="hbar"><span class="k">${esc(k)}</span><span class="track"><i style="width:${(100 * v / m).toFixed(1)}%"></i></span><b>${v}</b></div>`).join('')}</div>`;
  };
  W.ja = (x) => `<span lang="ja">${esc(x)}</span>`;
  W.jq = (x) => `<span class="jp" lang="ja">${esc(x)}</span>`;
  W.norm = (s) => String(s || '').replace(/[\s　]+/g, '');
  window.addEventListener('DOMContentLoaded', () => document.getElementById('w14-loading')?.remove());
  window.W14 = W;
})();
