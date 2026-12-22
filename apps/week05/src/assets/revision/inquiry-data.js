/* 第五讲 · 断点、证据分布与集合。候选，未经教师确认。 */
(function(root) {
  'use strict';
  const presets={
    shide:'章學誠對著史者提出了什麼要求？這一要求針對的是什麼？',
    acton:'阿克顿认为批评者遇到一条有意思的陈述，要做哪几步检查？',
    ogai:'森鴎外不愿随意改动史料，这一表态针对的是什么？'
  };
  const lecture='能具史識者。必知史德。德者何。謂著書者之心術也。';
  const initial={
    D06:{record:'__whole',theta:.4,k:3,lambda:.2,eps:.4,minPoints:2,threshold:'absolute',
      semantic:'breakpoint',scope:10,view:'run',pairIndex:0,size:160},
    D08:{record:'S4',context:'neighbors',nb:1,metaFields:['author','title','edition','locator']},
    D09:{view:'pick',record:'S4',size:120,query:presets.shide,used:['S3b','S4','S6'],report:''},
    D10:{view:'rank',record:'__whole',representation:'bm25'},
    D11:{record:'S4',unit:'char',norm:'',query:'史德与心术',passage:lecture,example:true}
  };
  const len=t=>[...t].length;
  function sentences(A,rows,scope,prepared) {
    const text=rows.map(x=>x.r.text).join('\n\n');
    const sent=A.sentences(text).slice(0,scope).map(t=>{
      const raw=[...text].slice(t.start,t.end).join('');
      const start=t.start+len(raw)-len(raw.trimStart());
      const row=rows.find(x=>x.start<=start && start<x.end);
      const set=!row?.m.private && prepared.results.find(x=>x.source===row?.m.id);
      const index=set && set.sentences.findIndex(x=>x.text===t.text);
      return {text:t.text,start,end:start+len(t.text),row,vector:set && index>=0?set.vectors[index]:null};
    });
    return {sent,text:[...text].slice(0,sent.at(-1)?.end||0).join(''),
      pre:sent.length && sent.every(t=>t.vector?.length===384)?sent.map(t=>t.vector):null};
  }
  function grouping(A,s,n,vec) {
    const distances=vec?A.boundaries(vec,0).map(x=>x.distance):[];
    const ds=[...distances].sort((a,b)=>a-b);
    const q=p=>ds[Math.floor(p*ds.length)]||0;
    const mean=ds.reduce((a,b)=>a+b,0)/(ds.length||1);
    const theta=({percentile:q(.8),std:mean+Math.sqrt(ds.reduce((a,b)=>a+(b-mean)**2,0)/(ds.length||1)),
      iqr:q(.75)+1.5*(q(.75)-q(.25))})[s.threshold]??s.theta;
    const fixed=[], breakpoint=n?[[0]]:[];
    for (let i=0;i<n;i++) (fixed[Math.floor(i/s.k)]??=[]).push(i);
    distances.forEach((d,i)=>{if(d>theta) breakpoint.push([]);breakpoint.at(-1).push(i+1);});
    const db=vec?A.dbscan(vec,s.eps,s.minPoints,s.lambda):null;
    return {theta,distances,noise:db?.noise||[],sets:{fixed,breakpoint:vec?breakpoint:null,
      single:vec?A.clusters(vec,s.k,s.lambda):null,dbscan:db?.groups||null}};
  }
  function summary(M,{text,sent},g,size) {
    const stats=(name,items,positions,extra='')=>({name,count:items?.length??'待算',
      mean:items?.length?Math.round(items.reduce((a,b)=>a+b,0)/items.length):'—',positions,extra});
    const rows=Object.entries({fixed:'定长',sentence:'按句',paragraph:'按段',recursive:'递归'}).map(([id,label])=>{
      const chunks=M.chunks(text,id,size,id==='fixed'?20:0);
      return stats(label,chunks.map(c=>len(c.text)),chunks.map(c=>c.start));
    });
    for (const [id,label] of Object.entries({breakpoint:'断点',single:'单链接',dbscan:'DBSCAN',fixed:'固定句数'})) {
      const groups=g.sets[id];
      const gap=groups?.some(x=>x.length!==x.at(-1)-x[0]+1);
      rows.push(stats(label,groups?.map(group=>group.reduce((n,i)=>n+len(sent[i].text),0)),
        groups?.map(x=>sent[x[0]].start),(gap?'含不相邻句。':'')+(id==='dbscan'?'噪声句另列。':'')));
    }
    return rows;
  }
  // 每条来源以项目和书目共同定位。空行分隔的坐标从零起，末端不含在内。
  function distribution(M,rows,keys,size) {
    let pos=0;
    const all=rows.map(x=>{
      const start=pos,end=start+len(x.r.text);pos=end+2;
      return {...x,start,end};
    });
    const selected=all.filter(x=>keys.includes(x.uid));
    const text=all.map(x=>x.r.text).join('\n\n');
    function layout(method) {
      const chunks=M.chunks(text,method,size,0);
      const spans=selected.map(x=>({row:x,hits:chunks.flatMap((c,i)=>
        c.start<x.end && c.end>x.start && [...text].slice(Math.max(c.start,x.start),Math.min(c.end,x.end)).join('').trim()
        ?[i+1]:[])}));
      return {chunks,spans,blocks:new Set(spans.flatMap(x=>x.hits)).size,split:spans.filter(x=>x.hits.length>1).length};
    }
    return {all,selected,fixed:layout('fixed'),paragraph:layout('paragraph')};
  }
  function contextPlan(rows,target,s,position) {
    if(!target) return null;
    const group=rows.filter(x=>x.key===target.key),i=group.findIndex(x=>x.uid===target.uid);
    if(i<0) return null;
    const {m,r}=target,meta={author:m.author,title:m.title,edition:m.edition,locator:position(target).locator};
    const before=group.slice(Math.max(0,i-s.nb),i),after=group.slice(i+1,i+1+s.nb);
    const window=[...before,target,...after];
    const head=s.metaFields.map(k=>meta[k]).filter(Boolean).join('；');
    const composed=s.context==='metadata'?[head,r.text].filter(Boolean).join('\n'):window.map(x=>x.r.text).join('\n');
    let lo=i,hi=i,chars=len(r.text);
    while(chars<6000 && (lo>0 || hi<group.length-1)) {
      if(hi<group.length-1) chars+=len(group[++hi].r.text);
      if(lo>0 && chars<6000) chars+=len(group[--lo].r.text);
    }
    const whole=group.slice(lo,hi+1).map(x=>({...x.r,author:m.author,title:m.title,private:!!m.private,
      locator:position(x).locator||'位置待核'}));
    return {target,window,offset:before.length,composed,whole,chars,windowed:whole.length<group.length};
  }
  function rank(service,rows,s) {
    const docs=rows.slice(0,30).map((x,index)=>({id:x.r.id,index,text:x.r.text}));
    if(!s.query.trim()) return [];
    const hits=service.sparse(s.query,docs,{tfidf:s.representation==='tfidf'});
    if(s.representation!=='bow') return hits;
    return hits.map(h=>({...h,terms:h.terms.map(t=>({...t,value:t.count})),
      score:h.terms.reduce((a,t)=>a+t.count,0)})).sort((a,b)=>b.score-a.score||a.index-b.index);
  }
  function compare(M,q,text,unit,normalize) {
    const calc=(a,b)=>M.similarity(a,b,unit==='bigram'?2:1);
    const a=normalize(q),b=normalize(text);
    return {a,b,raw:calc(q,text),converted:calc(a,b)};
  }
  const api={initial,presets,lecture,sentences,grouping,summary,distribution,contextPlan,rank,compare};
  if(typeof module!=='undefined') module.exports=api;
  else root.W5Inquiry=api;
})(globalThis);
