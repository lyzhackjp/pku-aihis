/* 第十一周 D00–D04　候选，未经教师确认。纯函数仅供本组页面。 */
(function (api) {
  if (typeof module === 'object') module.exports = api;
  else window.WritingTools = api;
})((() => {
  'use strict';
  const relations = ['出发点', '补证', '需要收窄', '反证', '背景', '需要读', '需要处理'];
  const chars = text => Array.from(String(text));
  function chunks(text, limit) {
    const a = chars(text), out = [];
    for (let i = 0; i < a.length;) {
      let n = Math.min(limit, a.length - i);
      if (i + n < a.length) {
        for (let j = n; j > limit * .55; --j) if (/[。；，！？、\n]/u.test(a[i+j-1])) { n = j; break; }
      }
      out.push(a.slice(i, i+n).join(''));
      i += n;
    }
    return out;
  }
  // 学生选择以原稿的 UTF-16 位置标识，k 和结果长度按 Unicode 码点计。
  function clauses(text) {
    const parts = [];
    for (const m of text.matchAll(/[^，。；：、！？]*[，。；：、！？]|[^，。；：、！？]+$/gu)) {
      let at = m.index;
      for (const t of chunks(m[0], 45)) {
        parts.push({ text:t, start:at, end:at+t.length });
        at += t.length;
      }
    }
    return parts;
  }
  function scan(draft, source, k) {
    if (!Number.isInteger(k) || k < 1) throw Error('连续字数须为正整数');
    const clean = /[\s\p{Cc}“”"「」]/u;
    const src = [], pages = [], index = new Map();
    let pid = null;
    for (const m of source.matchAll(/〔原刊第(\d+)页〕|./gsu)) {
      if (m[1]) pid = m[1];
      else if (!clean.test(m[0])) { src.push(m[0]); pages.push(pid); }
    }
    for (let i = 0; i+k <= src.length; i++) {
      const word = src.slice(i,i+k).join('');
      if (!index.has(word)) index.set(word, []);
      index.get(word).push(i);
    }
    const hits = [];
    function one(str, offset) {
      const a = [], positions = [];
      for (const m of str.matchAll(/./gsu)) if (!clean.test(m[0])) {
        a.push(m[0]); positions.push(offset + m.index);
      }
      for (let i = 0; i+k <= a.length;) {
        const first = index.get(a.slice(i,i+k).join(''));
        if (!first) { i++; continue; }
        let n = k, start = first[0];
        for (const pos of first) {
          let len = k;
          while (i+len < a.length && a[i+len] === src[pos+len]) len++;
          if (len > n) { start = pos; n = len; }
          if (i+n === a.length) break;
        }
        const text = a.slice(i,i+n).join('');
        const lead = chars(text).findIndex(c => !/[\p{P}\p{S}]/u.test(c));
        const end = positions[i+n-1] + a[i+n-1].length;
        const before = src.slice(Math.max(0,start-14),start).join('');
        const after = src.slice(start+n,start+n+14).join('');
        hits.push({text, len:n, raw:pages[start], page:pages[start+Math.max(0,lead)],
          last:pages[start+n-1], begin:positions[i], end, before, after});
        i += n;
      }
    }
    // 不跨直接引文拼接两个短串。
    let from = 0;
    for (const m of draft.matchAll(/“[^”]*”|"[^"]*"|「[^」]*」/gu)) {
      one(draft.slice(from,m.index),from);
      from = m.index + m[0].length;
    }
    one(draft.slice(from),from);
    return hits;
  }
  function rows(data, picks, own, sort) {
    const copy = data.map((r,i) => {
      const key = own ? String(i) : r.row_id;
      const rel = Object.hasOwn(picks,key) ? picks[key] : own ? r.relation_to_my_question : '';
      return { ...r, key, rel:rel || '', i };
    });
    const order = r => !r.rel ? 99 : relations.includes(r.rel) ? relations.indexOf(r.rel) : 90;
    if (sort) copy.sort((a,b) => order(a) - order(b));
    return copy;
  }
  function send(matrix, originals, picks, own) {
    const result = matrix.map(r => ({...r}));
    let count = 0;
    originals.forEach((r,i) => {
      const key = own ? String(i) : r.row_id;
      if (!Object.hasOwn(picks,key) || (!own && !picks[key])) return;
      const val = picks[key], patch = {relation_to_my_question:val || null, filled_by:val ? 'author' : null};
      if (own) Object.assign(result[i],patch);
      else {
        // 预置行与同号导入行分开，重复送入只更新本示范。
        const target = result.findIndex(x => x.w11_example === r.row_id);
        const row = {...r, ...patch, w11_example:r.row_id};
        if (target >= 0) result[target] = {...row,row_id:result[target].row_id};
        else {
          while (result.some(x => x.row_id === row.row_id)) row.row_id = 'w11-' + row.row_id;
          result.push(row);
        }
      }
      count++;
    });
    return {result,count};
  }
  function rules(sentences, ruleset) {
    const lead = sentences.map(x => /^[“"（(]?(丁文江|赵丰田|吴相湘|黄彰健|郭卫东|茅海建|刘路生|刘凤翰|萧一山|房德邻).{0,26}?(认为|指出|主张|提出|强调|考订)/u.test(x));
    let streak = 0, longest = 0;
    lead.forEach(x => { streak = x ? streak + 1 : 0; longest = Math.max(streak,longest); });
    const list = lead.map((x,i)=>!!(x && (lead[i-1] || lead[i+1])));
    const flags = sentences.map(t => [ruleset.harmonize,ruleset.fakeConsensus].map(group=>group.filter(w=>t.includes(w))));
    return {list, longest:longest>1 ? longest : 0, flags};
  }
  function compare(input,lib) {
    const sets = {模型:[],独写:[]};
    let invalid = 0;
    for (const line of input.trim().split(/\r?\n/)) {
      if (!line.trim()) continue;
      const m = line.trim().match(/^(模型|独写)\s*[｜|](.+)$/);
      const a = chars((m?.[2] || '').replace(/[\s\p{P}]/gu,''));
      if (a.length < 2) { invalid++; continue; }
      sets[m[1]].push(a.slice(1).map((x,i)=>a[i]+x));
    }
    const scores = Object.entries(sets).map(([label,v]) => {
      const {mean,pairs} = lib.pairwiseJaccard(v);
      return {label,n:v.length,pairs:pairs.length,mean};
    });
    return {scores,invalid};
  }
  return {relations, chunks, clauses, scan, rows, send, rules, compare};
})());
