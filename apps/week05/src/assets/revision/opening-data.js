/* 第五讲导入与断章 · 候选，未经教师确认 */
(function (root) {
  'use strict';
  const methods = {fixed:'固定长度',sentence:'按句',paragraph:'按段',recursive:'递归'};
  const levels = {'\n\n':'空行','\n':'换行',' ':'空格','字符':'逐字','完整单位':'整段未超长','句':'句末标点','段':'换行'};
  const clamp = (n, hi, lo = 0) => Math.max(lo, Math.min(hi, Math.trunc(Number(n)) || 0));
  // 坐标始终相对本次输入，按码点计。合并时插入的两个换行不归入任何一段。
  function material(sources, s) {
    const list = sources.map((m,i) => ({m, key: JSON.stringify([m.projectId ?? null, m.id]), i}));
    const same = list.filter(o => o.m.id === s.source);
    const group = s.sourceKey ? list.filter(o => o.key === s.sourceKey) :
      s.source === 'all' ? list : same.length === 1 ? same : [];
    const all = group.flatMap(o => o.m.paragraphs.map(r => ({
      ...o, r, uid:JSON.stringify([o.key,r.id])
    })));
    const single = s.recordKey ? all.find(x => x.uid === s.recordKey) :
      s.record ? all.find(x => x.r.id === s.record) : all[0];
    const rows = s.record === '__whole' ? all : single ? [single] : [];
    let start = 0;
    for (const row of rows) {
      row.start = start;
      row.end = start + [...row.r.text].length;
      start = row.end + 2;
    }
    return {list,group,all,rows,text:rows.map(x => x.r.text).join('\n\n')};
  }
  function cut(math, text, s) {
    const size = clamp(s.size,600,30), overlap = clamp(s.overlap,Math.min(size-1,100));
    const method = Object.hasOwn(methods,s.method) ? s.method : 'recursive';
    const sets = Object.fromEntries(Object.keys(methods).map(k => [k,
      text.trim() ? math.chunks(text,k,size,k === 'fixed' ? overlap : 0) : []]));
    const chunks = sets[method].map((x,i,a) => ({...x, length:x.end-x.start,
      label:method === 'fixed' ? '定长' : levels[x.level] || x.level,
      shared:i ? Math.max(0,a[i-1].end-x.start) : 0}));
    const index = clamp(s.chunkFocus,chunks.length-1);
    return {method, size, overlap, sets, chunks, index, current:chunks[index]};
  }
  function spans(rows,c) {
    return c ? rows.filter(x => x.start < c.end && x.end > c.start) : [];
  }
  // A1 的首句在 [40] 之前。仅校正内置节选的定位，不动旧登记与工作转写。
  function position({m,r}) {
    if (!m.private && m.id==='acton' && r.id==='A1') {
      const detail='首句在印刷页 39 末、PDF 序 47。旧登记从印刷页 40、PDF 序 48 起。';
      return {page:'39—40',pdfPage:'47—48',start:47,detail,
        locator:'1911 年重印本印刷页 39—40，PDF 页序 47—48。'+detail};
    }
    return {locator:r.locator || '',start:Number(r.pdfPage)};
  }
  function identity({m,r}) {
    const pos=position({m,r});
    const built = !m.private;
    const range = built && String(r.locator).match(/PDF页序\s*([\d—–-]+)/);
    const print = built && String(r.locator).match(/印刷页\s*([\d—–-]+)/);
    const supplement = built && pos.locator.includes('补足');
    return {type:built && m.id === 'acton' ? 'speech' : 'chapter',
      author:m.author, title:m.title, edition:m.edition, origin:m.first_publication,
      access:supplement ? '维基文库补足，影印本位置待核' : m.provider,
      page:pos.page || print?.[1] || r.printedPage || '', pdfPage:pos.pdfPage || range?.[1] || String(r.pdfPage || ''),
      status:r.verification || '待核', basis:built && m.id === 'shide' ? '商务印书馆旧版本（据版权页）' : '待查',
      note:r.id+' · '+(pos.locator || '定位待查')};
  }
  const valid = b => !!b && !!String(b.title ?? '').trim() && !!String(b.author ?? '').trim();
  function csl(b,i=0) {
    return {id:'w05-'+(i+1),type:b.type || 'chapter',title:b.title,author:[{literal:b.author}],
      'container-title':b.container || undefined, edition:b.edition || undefined,
      'original-date':b.origin ? {literal:b.origin} : undefined, page:b.page || undefined,
      note:[b.basis && '底本：'+b.basis,b.access && '获取：'+b.access,b.pdfPage && 'PDF页序：'+b.pdfPage,
        b.status && '核读：'+b.status,b.note].filter(Boolean).join('；') || undefined};
  }
  function exportList(s) {
    const a = s.bibList?.length ? s.bibList : [s.bib];
    if (!a.every(valid)) throw Error('请补全题名和责任者，未知可写“待查”。');
    return a.map(csl);
  }
  // 长材料按可读长度分屏。每个换行也计入行数预算。
  function divide(value,limit=105) {
    let n=0, page='', out=[];
    for (const c of String(value ?? '')) {
      const cost=c==='\n' ? 18 : c.codePointAt(0)<128 ? .6 : 1;
      if (n+cost>limit && page) {out.push(page);page='';n=0;}
      n+=cost;page+=c;
    }
    if (page) out.push(page);
    return out;
  }
  const api={methods,clamp,material,cut,spans,position,identity,csl,valid,exportList,divide};
  if (typeof module !== 'undefined') module.exports=api;
  else root.W5Opening=api;
})(globalThis);
