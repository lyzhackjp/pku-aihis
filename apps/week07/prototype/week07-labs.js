/* 第七周测试原型的页面组件：证据表、历法与 D27、D30 的练习数据。
 * 依赖 deck-core.js（window.Deck）与 week07-core.js（window.W7）。正式开发时逐个移植为 Stencil 组件。 */
(() => {
  'use strict';
  const { esc, store, pageById, pageLink, download, flowShell, rerender, register } = window.Deck;
  const W = window.W7;
  const seg = (k, opts, cur) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-set="${k}:${esc(v)}" class="${String(cur) === String(v) ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>`;
  const f2 = (x) => (Number.isFinite(x) ? x.toFixed(2) : '—');
  /* 需要材料包的组件基类：未导入时显示统一提示，导入后重绘。 */
  class PackLab extends HTMLElement {
    connectedCallback() {
      this.setAttribute('data-needs-pack', '');
      this.packChanged = () => this.render();
      this.s = Object.assign({}, this.defaults?.() || {}, store.get(this.key, {}));
      this.addEventListener('click', (e) => { const b = e.target.closest('[data-set]'); if (!b) return; const i = b.dataset.set.indexOf(':'); this.set(b.dataset.set.slice(0, i), b.dataset.set.slice(i + 1)); });
      this.addEventListener('input', (e) => { const k = e.target.dataset.k; if (k) { this.s[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; this.save(); } });
      this.init?.(); this.render();
    }
    set(k, v) { this.s[k] = v; this.save(); }
    save() { store.set(this.key, this.s); this.render(); }
    get pack() { return W.Pack.get(); }
  }

  /* ================= D01 在 CBDB 查“王珪” ================= */
  const cbdbPerson = (j) => j?.Package?.PersonAuthority?.PersonInfo?.Person || null;
  const arr = (v, k) => (v && typeof v === 'object' ? [].concat(v[k] || []) : []);
  function personCard(p) {
    if (!p) return '<p class="warn">无记录</p>';
    const b = p.BasicInfo, al = arr(p.PersonAliases, 'Alias'), po = arr(p.PersonPostings, 'Posting'), kin = arr(p.PersonKinshipInfo, 'Kinship');
    const v = (x) => (x && x !== '0' ? esc(x) : '<span class="nil">无</span>');
    return `<dl class="kv">
      <dt>编号</dt><dd>${esc(b.PersonId)}</dd><dt>姓名</dt><dd>${esc(b.ChName)}</dd><dt>朝代</dt><dd>${v(b.Dynasty)}</dd><dt>籍贯（指数地址）</dt><dd>${v(b.IndexAddr)}</dd>
      <dt>生年</dt><dd>${v(b.YearBirth)}</dd><dt>卒年</dt><dd>${v(b.YearDeath)}</dd><dt>别名</dt><dd>${al.length ? al.map((a) => `${esc(a.AliasName)}（${esc(a.AliasType)}）`).join('、') : '<span class="nil">无</span>'}</dd>
      <dt>任官</dt><dd>${po.length ? po.length + ' 条' : '<span class="nil">无</span>'}</dd><dt>亲属</dt><dd>${kin.length ? kin.length + ' 条' : '<span class="nil">无</span>'}</dd></dl>`;
  }
  /* ================= D05 证据表 ================= */
  class EvidenceTable extends HTMLElement {
    connectedCallback() {
      this.mat = this.getAttribute('material') || store.get('w7-mat', 'dnsr');
      this.compact = this.hasAttribute('compact');
      this.addEventListener('input', (e) => { const t = e.target; if (t.dataset.r == null) return; const rows = W.Evidence.rows(this.mat); rows[+t.dataset.r][t.dataset.c] = t.value; W.Evidence.save(this.mat, rows); });
      this.addEventListener('change', (e) => { if (e.target.dataset.c === 'kind' || e.target.dataset.c === 'locsrc') this.render(); });
      this.addEventListener('click', (e) => {
        const a = e.target.closest('[data-ev]')?.dataset.ev; if (!a) return;
        const rows = W.Evidence.rows(this.mat);
        if (a === 'add') { rows.push({ text: '', loc: '', orig: '', norm: '', kind: '未见', reason: '', locsrc: '人工标出', who: '' }); W.Evidence.save(this.mat, rows); }
        if (a.startsWith('del:')) { rows.splice(+a.slice(4), 1); W.Evidence.save(this.mat, rows); }
        if (a === 'csv') download(`证据表_${this.mat}.csv`, W.Evidence.csv(rows), 'text/csv');
        if (a === 'json') download(`证据表_${this.mat}.json`, JSON.stringify(rows, null, 1), 'application/json');
        if (a === 'tei') download(`证据表_${this.mat}_TEI片段.xml`, W.Evidence.tei(rows), 'application/xml');
        if (a === 'reset' && confirmReset(this)) W.Evidence.reset(this.mat);
        if (a.startsWith('mat:')) { this.mat = a.slice(4); store.set('w7-mat', this.mat); }
        this.render();
      });
      this.onEv = (e) => { if (e.detail === this.mat && !this.contains(document.activeElement)) this.render(); };
      document.addEventListener('w7-evidence', this.onEv);
      this.render();
    }
    render() {
      const rows = W.Evidence.rows(this.mat), C = W.Evidence.cols;
      const cell = (r, i, [k, , ph]) => {
        if (k === 'kind') return `<select data-r="${i}" data-c="kind">${W.Evidence.kinds.map((x) => `<option ${r.kind === x ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
        if (k === 'locsrc') return `<select data-r="${i}" data-c="locsrc">${W.Evidence.locsrc.map((x) => `<option ${r.locsrc === x ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
        const empty = k === 'norm' && !r.norm && (r.kind === '未见' || r.kind === '不确定');
        return `<textarea data-r="${i}" data-c="${k}" rows="2" placeholder="${esc(empty ? '可以为空（' + r.kind + '）' : ph)}" class="${k === 'text' || k === 'orig' ? 'verbatim' : ''}">${esc(r[k])}</textarea>`;
      };
      rerender(this, `<div class="ev-wrap">
        <div class="ev-bar">${this.compact ? '' : `材料　${['dnsr', 'songshi', 'mine'].map((m) => `<button data-ev="mat:${m}" class="small ${this.mat === m ? 'on' : ''}">${{ dnsr: '『大日本史料』第 1 页', songshi: '《宋史·王珪传》', mine: '我的材料' }[m]}</button>`).join('')}　`}
          <button data-ev="add" class="small">新增一行</button><button data-ev="csv" class="small">导出 CSV</button><button data-ev="json" class="small">导出 JSON</button><button data-ev="tei" class="small">导出 TEI 片段</button><button data-ev="reset" class="small">恢复示例</button></div>
        <div class="ev-scroll"><table class="evtable"><thead><tr><th>#</th>${C.map(([k, l]) => `<th class="c-${k}">${esc(l)}</th>`).join('')}<th></th></tr></thead>
        <tbody>${rows.map((r, i) => `<tr><td>${i + 1}</td>${C.map((c) => `<td class="c-${c[0]}">${cell(r, i, c)}</td>`).join('')}<td><button data-ev="del:${i}" class="small" title="删除此行">×</button></td></tr>`).join('')}</tbody></table></div>
        <p class="ev-legend">判断类型：${W.Evidence.kinds.join('／')}（“未见”“不确定”是合法值，规范值可以为空）。位置来源：${W.Evidence.locsrc.join('／')}。原值、原文片段照录，不改字；清洗只动规范值。</p></div>`);
    }
  }
  function confirmReset(el) { if (el._resetArmed) { el._resetArmed = false; return true; } el._resetArmed = true; setTimeout(() => { el._resetArmed = false; }, 3000); el.querySelector('[data-ev="reset"]').textContent = '再点一次确认'; return false; }


  function postSummary(p) {
    const po = arr(p.PersonPostings, 'Posting');
    return po.map((x) => ({ title: x.OfficeName, a: +x.FirstYear || null, b: +x.LastYear || null, addr: x.AddrName }));
  }
  /* ================= D14 年号换算（含原 D15 EDTF） ================= */
  const D14_PRESETS = [
    { label: '熙寧三年十二月丁卯', country: 'zh', era: '熙寧', y: 3, m: 12, leap: false, gz: '丁卯', fb: { first: 2112244, days: 30 } },
    { label: '永正五年六月八日（甲戌）', country: 'ja', era: '永正', y: 5, m: 6, leap: false, d: 8, fb: { first: 2272034, days: 30 } },
    { label: '永正五年六月十四日（庚辰）', country: 'ja', era: '永正', y: 5, m: 6, leap: false, d: 14, fb: { first: 2272034, days: 30 } },
    { label: '元治元年十二月十五日', country: 'ja', era: '元治', y: 1, m: 12, leap: false, d: 15, fb: { first: 2402235, days: 29 } },
  ];
  function edtf(s) {
    s = String(s).trim(); let m;
    const q = (x) => ({ '~': '近似', '?': '存疑', '%': '近似且存疑' }[x] || '');
    if ((m = s.match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?([~?%])?$/))) {
      const y = +m[1], mo = +(m[2] || 1), day = +(m[3] || 1);
      const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
      if (mo < 1 || mo > 12 || day < 1 || day > [31,leap?29:28,31,30,31,30,31,31,30,31,30,31][mo-1]) return { ok: false };
      return { ok: true, a: +m[1], b: +m[1], text: `${m[1]}${m[2] ? '年' + (+m[2]) + '月' : '年'}${m[3] ? (+m[3]) + '日' : ''}`, qual: q(m[4]) };
    }
    if ((m = s.match(/^(\d{3})X$/))) return { ok: true, a: +m[1] * 10, b: +m[1] * 10 + 9, text: `${m[1]}0—${m[1]}9 年间（未详数位）`, qual: '' };
    if ((m = s.match(/^(\d{4})\/(\d{4})$/))) return +m[1] > +m[2] ? { ok: false } : { ok: true, a: +m[1], b: +m[2], text: `${m[1]} 至 ${m[2]} 年`, qual: '区间' };
    if ((m = s.match(/^(\d{4})\/\.\.$/))) return { ok: true, a: +m[1], b: null, text: `${m[1]} 年以后`, qual: '开放区间' };
    if ((m = s.match(/^\.\.\/(\d{4})$/))) return { ok: true, a: null, b: +m[1], text: `${m[1]} 年以前`, qual: '开放区间' };
    return { ok: false };
  }
  /* ================= D27 五类计数与 F1 ================= */
  const D27_ITEMS = [
    ...['王珪', '永', '太宗', '帝（指太宗）', '蔡確', '司馬光'].map((t) => [t, 'correct']),
    ...['從兄琪', '王倫犯淮南', '神宗謂執政曰', '珪、確相顧失色', '珪憂甚', '珪命取授之', '吏民皆少珪', '字禹玉'].map((t) => [t, 'partial']),
    ...['對曰', '奇警', '騏驥方生', '千里之志', '蘭筋未就', '大校', '嫚不謹', '賊遁去', '舊皆盛服入', '便服', '衣冠在後乘', '使者愧謝', '賦詩有所感'].map((t) => [t, 'spurious']),
  ];
  const D27_MISSED = ['俞充', '皇太后', '延安郡王（哲宗）'];
  const DNSR_SENT = ['八日、甲戌、前將軍足利義尹、和泉堺ヲ發シ、是日、京都ニ入ル、大内義興等、之ニ從フ、', '前參議從四位下源（足利）義尹、四十三、六月八日入洛、', '今日九州大樹入洛、於武衞（構内本光院）在所令一見、', '次及晩大内左京大夫（義興）上洛云々', '今日畠山尾州（尚順）上洛云々、一万人計云々'];
  const DNSR_LINK = [['足利義尹／源義尹／九州大樹', 'NDL 典拠 001247822（足利, 義稙, 1466-1523）', '001247822'], ['大内左京大夫', '大内義興（NDL 典拠编号待查）', ''], ['畠山尾州', '畠山尚順（NDL 典拠编号待查）', ''], ['細川民部少輔', '細川高國（NDL 典拠编号待查）', '']];
  const ERRTYPES = ['遗漏', '多出（编造）', '边界错', '类型错', '写法错', '链接错', '合并或拆分', '时地冲突', '无据'];
  window.W7L = { PackLab, seg, f2, cbdbPerson, arr, personCard, D14_PRESETS, edtf, D27_ITEMS, D27_MISSED, DNSR_SENT, DNSR_LINK, ERRTYPES, postSummary, EvidenceTable };
})();
