/* 第九周页面组件（一）：D05、D07、D08、D09｜候选，未经教师确认｜2026-11-11 */
(() => {
  'use strict';
  const { esc, store, register } = window.Deck;
  const rerender = window.W9.render; // 非四栏页自动套"问题—步骤—动手观察"外壳
  const { L, Mat, Through, Model, badge, gateList, sourceBox, modelPanel } = window.W9;
  const CARDS = window.W9_CARDS;
  const card = (id) => CARDS.find((c) => c.id === id);
  const fmt = (x, d = 3) => (x == null ? '—' : (Math.round(x * 10 ** d) / 10 ** d).toString());
  const PRESETS = [['deepseek', 'DeepSeek（接口）'], ['kimi', 'Kimi（接口）'], ['gemini-web', 'Gemini（网页版）'], ['chatgpt-web', 'ChatGPT（网页版）']];
  const isWeb = (p) => p.endsWith('-web');

  /* 组件基类：状态存本页键下；监听材料、记录、模型三类事件后重绘 */
  class Lab extends HTMLElement {
    connectedCallback() {
      this.key = 'page/' + (this.closest('deck-slide')?.getAttribute('slide-id') || this.tagName);
      this.classList.add('w9-lab'); // 撑满正文区，各栏自己滚动（样式见 w09.css）
      this.s = Object.assign(this.defaults(), store.get(this.key, {}));
      ['w9-materials', 'w9-through', 'w9-model'].forEach((n) => document.addEventListener(n, () => this.isConnected && this.render()));
      this.addEventListener('click', (e) => this.onClick && this.onClick(e));
      this.addEventListener('change', (e) => this.onChange && this.onChange(e));
      this.addEventListener('input', (e) => this.onInput && this.onInput(e));
      this.render();
    }
    defaults() { return {}; }
    set(patch) { Object.assign(this.s, patch); store.set(this.key, this.s); this.render(); }
    page() { return window.Deck.pageById(this.key.slice(5)); }
  }
  window.W9.Lab = Lab;

  /* ---------- 回答格：一张卡 × 一个服务 ---------- */
  const busy = new Set();
  /* 一格的全部候选记录：课前回放＋本机记录（去重）；选哪一条由 L.pickRun 决定，学生可在格内切换第几次采样 */
  function candidates(cardId, preset) {
    const seen = new Set(), out = [];
    [...Mat.replays({ card_id: cardId, preset }), ...Through.get().runs.filter((r) => r.card_id === cardId && r.preset === preset && !r.error)].forEach((r) => { if (!seen.has(r.run_id)) { seen.add(r.run_id); out.push(r); } });
    return L.orderRuns(out);
  }
  function latestRun(cardId, preset) {
    const all = candidates(cardId, preset), run = L.pickRun(all, store.get('sample-sel', {})[cardId + '|' + preset]);
    return run ? { kind: run.mode, run, all } : { kind: 'none', run: null, all };
  }
  function sentencesHtml(run, { circle = false } = {}) {
    if (!run || !run.reply) return '';
    const marks = Through.labelsFor(run.run_id);
    return `<div class="w9-reply">${L.splitSentences(run.reply).map((s, i) => { const m = marks.find((x) => x.sentence_index === i); return `<span class="sent ${m?.circled ? 'circled' : ''}" ${circle ? `data-circle="${esc(run.run_id)}" data-i="${i}"` : ''}>${esc(s)}</span>`; }).join('')}</div>`;
  }
  function answerCell(cardId, preset, { circle = true, note = '' } = {}) {
    const k = cardId + '|' + preset, st = latestRun(cardId, preset), err = AnswerErr.get(k), c = card(cardId);
    const runBtn = isWeb(preset) ? `<button class="small" data-paste="${esc(k)}">粘贴网页版回答</button>`
      : `<button class="small" data-run="${esc(k)}" ${busy.has(k) ? 'disabled' : ''}>${busy.has(k) ? '运行中…' : (Model.state().mode === 'live' ? '现场调用' : (st.run ? '重取回放' : '取预存回放'))}</button>`;
    /* 多次采样：格内列出"第几次"，回放与现场各有标记；讲义要求以多次采样为单位比较 */
    const picker = st.all.length > 1 ? `<span class="w9-pick" role="group" aria-label="采样">${st.all.map((r, i) => `<button class="small ${r.run_id === st.run.run_id ? 'on' : ''}" data-pick="${esc(k)}" data-id="${esc(r.run_id)}" title="${esc(MODE_LABEL_[r.mode] || r.mode)}｜${esc((r.date || '').slice(0, 16))}">${r.mode === 'live' ? '现' : r.mode === 'web-paste' ? '贴' : ''}${i + 1}</button>`).join('')}<span class="sub">共 ${st.all.length} 次</span></span>` : '';
    /* 回放的提示若与当前条件卡拼出的不同，如实标出：回放的是课前那份提示的回答 */
    let drift = '';
    if (st.run && st.run.mode === 'replay' && st.run.origin_mode !== 'web-paste' && c && st.run.prompt?.messages?.length) { // 网页版记录是整段粘贴，不与接口提示逐字比
      const cur = L.buildMessages({ ...c, confirm: [...(c.confirm || []), ...window.W9.Confirm.get(c.id), ...(st.run.prompt.gate?.confirmed_late || [])] }, Mat.entries()).messages;
      if (!L.samePrompt(cur, st.run.prompt.messages)) drift = '<p class="w9-drift">这条回放所用的提示与当前条件卡拼出的不同（课前之后改过卡或史料）；它回答的是课前那份提示。</p>';
    }
    return `<div class="w9-cell"><div class="w9-cell-head">${badge(st.run, st.kind)} ${runBtn} ${picker}</div>${err ? `<p class="nil small">${esc(err)}</p>` : ''}${drift}${note}${sentencesHtml(st.run, { circle })}</div>`;
  }
  const MODE_LABEL_ = window.W9.MODE_LABEL;
  const AnswerErr = new Map();
  async function handleCellClick(e, host) {
    const c = e.target.closest('[data-circle]');
    if (c) { const id = c.dataset.circle, i = +c.dataset.i, cur = Through.labelsFor(id).find((x) => x.sentence_index === i); Through.setLabel(id, i, c.textContent, { circled: !(cur && cur.circled) }); return true; }
    const pk = e.target.closest('[data-pick]');
    if (pk) { const sel = store.get('sample-sel', {}); sel[pk.dataset.pick] = pk.dataset.id; store.set('sample-sel', sel); host.render(); return true; }
    const r = e.target.closest('[data-run]');
    if (r) {
      const [cid, preset] = r.dataset.run.split('|'); const k = r.dataset.run; busy.add(k); host.render();
      try { const out = await Model.run(card(cid), preset, { sample: candidates(cid, preset).length + 1 }); AnswerErr.set(k, out.error || ''); if (out.kind === 'live') { const sel = store.get('sample-sel', {}); delete sel[k]; store.set('sample-sel', sel); } }
      catch (err) { AnswerErr.set(k, String(err.message || err)); }
      busy.delete(k); host.render(); return true;
    }
    const p = e.target.closest('[data-paste]');
    if (p) { pasteDialog(p.dataset.paste); return true; }
    return false;
  }
  function pasteDialog(k) {
    const [cid, preset] = k.split('|'); const c = card(cid);
    const shade = document.createElement('div'); shade.className = 'model-shade';
    shade.innerHTML = `<div class="model-panel"><header><b>粘贴网页版回答：${esc(c.label)}｜${esc(preset.replace('-web', ''))}</b><button data-x="close">关闭</button></header>
      <p class="sub">按扩充部分丙三逐项记录。提示请照条件卡原样发出：</p><pre class="srcbox">${esc(c.system_prompt)}\n\n${esc(c.user_prompt)}</pre>
      <p><label>入口 <select data-f="entry_type"><option>Gem</option><option>自定义 GPT</option><option>普通对话</option></select></label>
      <label>记忆 <select data-f="memory"><option>已关闭</option><option>开启</option><option>不详</option></select></label>
      <label>联网 <select data-f="search"><option>已关闭</option><option>开启</option><option>不详</option></select></label></p>
      <p><label>界面显示的型号 <input data-f="model_shown" size="20"></label> <label>截图文件名 <input data-f="screenshot" size="22"></label></p>
      <textarea data-f="reply" rows="8" style="width:100%" placeholder="粘贴回答全文"></textarea>
      <p><button data-x="save">存为"网页版粘贴"记录</button> <span class="nil" data-msg></span></p></div>`;
    shade.addEventListener('click', (e) => {
      if (e.target.dataset.x === 'close' || e.target === shade) shade.remove();
      if (e.target.dataset.x === 'save') {
        const v = (f) => shade.querySelector(`[data-f="${f}"]`).value.trim();
        if (!v('reply') || !v('model_shown')) { shade.querySelector('[data-msg]').textContent = '回答与界面型号必填。'; return; }
        Through.add('runs', { run_id: `W-${cid}-${preset}-${Date.now().toString(36)}`, card_id: cid, sample_index: 1, mode: 'web-paste', preset, model: v('model_shown'), prompt: { messages: [{ role: 'system', content: c.system_prompt }, { role: 'user', content: c.user_prompt }], source_ids: c.sources }, reply: v('reply'), date: new Date().toISOString(),
          web: { platform: preset.replace('-web', ''), entry_type: v('entry_type'), memory: v('memory'), search: v('search'), model_shown: v('model_shown'), screenshot: v('screenshot') }, temperature: '网页版不可控' }, 'run_id');
        shade.remove();
      }
    });
    document.body.append(shade);
  }
  window.W9.answerCell = answerCell; window.W9.handleCellClick = handleCellClick; window.W9.latestRun = latestRun; window.W9.candidates = candidates;

})();
