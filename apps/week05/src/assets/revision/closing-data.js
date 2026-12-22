/* 第五周 D22–25，候选，未经教师确认。 */
(function(root){
  'use strict';
  const stages=['材料身份','范围与切分','检索','图与关系','机器与人工比较','逐句核读','备份与接续'];
  const question='章學誠的史德對著史者提出了什麼要求？';
  const initial={
    D22:{task:'比较',query:question,source:'shide',budget:3,panel:0,answer:'',step:0},
    D23:{panel:0},D24:{through:0,topN:10,budget:2,unitSize:60,query:'渡口 通行',d24terms:'渡口，通行，木桥，行人',mode:'sample'},
    D25:{termQuery:'',group:'',selectedTerm:'',panel:0}
  };
  // 教学构造。仅存在于本页，绝不加入全周语料。
  const example=[
    ['甲','渡口告示','初三，东渡口因涨水暂停通行。初五水退，准许行人乘小舟过河。货车仍须等候复查，不得从东渡口通行。'],
    ['乙','巡河日记','初五，见东渡口有行人登舟。上游木桥仍在修理，桥面没有开放通行。'],
    ['丙','市集账簿','初五购木料两车，预备修补仓门。']
  ].map(([id,title,text])=>({id,title,author:'虚构记录人',kind:'模拟史料',edition:'教学构造',projectId:'demo',sample:true,
    paragraphs:[{id:'T'+id,text,locator:title+' · 第 1 段（教学构造）'}]}));
  const key=m=>JSON.stringify([m.projectId??null,m.id]);
  const selected=(s,list)=>list.filter(m=>m.kind!=='教师研究产物'||s.allowTeacher).filter(m=>
    Array.isArray(s.scopeKeys)?s.scopeKeys.includes(key(m)):Array.isArray(s.d24scope)?
      s.d24scope.includes(m.id)&&list.filter(x=>x.id===m.id).length===1:m.sample||m.kind==='史料');
  const unique=xs=>[...new Set(xs)];
  function units(ms,size,M){
    const out=[];
    for(const m of ms)for(const r of m.paragraphs){
      const chunks=M.chunks(r.text,'recursive',size,0,['\n\n','\n','。',' ','']);
      chunks.forEach((c,i)=>out.push({...r,id:r.id+(chunks.length===1?'':'~'+(i+1)),parentId:r.id,
        source:m.id,origin:key(m),author:m.author||'待查',title:m.title,private:!!m.private,
        text:c.text,kind:m.kind,locator:(r.locator||'原段 '+r.id)+' · 字符 ['+c.start+', '+c.end+')'}));
    }
    const ids=new Set();
    for(const [i,r] of out.entries()){
      if(ids.has(r.id))r.id+='·'+(i+1);
      while(ids.has(r.id))r.id+='·';
      ids.add(r.id);
    }
    return out;
  }
  const stamp=(s,ms,rev)=>JSON.stringify([s.mode,s.mode==='sample'?'教学构造1':rev,ms.map(key),+s.unitSize,s.query,+s.topN]);
  function kept(r,signature,budget){
    return r?.stamp===signature?(r.restoredKept||r.dense||r.bm25||[]).slice(0,budget):[];
  }
  function grades(text,judgments,records,M){
    const lines=String(text||'').split('\n').map(t=>t.trim()).filter(Boolean);
    const rows=lines.map((_,i)=>{
      const g=judgments?.[i],valid=g&&records.some(r=>r.id===g.cite);
      return {cite:valid?g.cite:'',weight:valid&&[0,.5,1].includes(g.weight)?g.weight:0};
    });
    return {lines,rows,...M.support(rows)};
  }
  function trace(result){
    const t=result.trace,log=t.agent;
    const tools=log.at(-1)?.input.filter(m=>m.role==='tool')||[];
    const requests=log.flatMap((r,i)=>(r.output.toolCalls||[]).map(c=>{
      const msg=tools.find(x=>x.tool_call_id===c.id);
      let query='';
      try{query=JSON.parse(c.function.arguments).query;}catch{query='查询未保存';}
      return {round:i+1,query,ids:msg?.ids||Array.from((msg?.content||'').matchAll(/^\[([^\]\n]+)\]/gm),m=>m[1])};
    }));
    const outputs=[t.fixed.output,log.at(-1)?.output.toolCalls?.length?'':log.at(-1)?.output.text||''];
    const counts=[t.fixed.sourceIds,requests.flatMap(x=>x.ids)];
    const routes=counts.map((ids,i)=>{
      const calls=i?log.map(x=>x.output):[t.fixed],inputs=i?log.map(x=>x.input):[t.fixed.input];
      const seconds=calls.every(x=>Number.isFinite(x.seconds))?calls.reduce((n,r)=>n+r.seconds,0):null;
      const cited=unique(Array.from(outputs[i].matchAll(/\[([^\]\n]+)\]/g),m=>m[1]));
      return {ids:unique(ids),total:ids.length,cited,output:outputs[i],calls:calls.length,seconds,models:unique(calls.map(x=>x.model)),
        chars:inputs.reduce((n,x)=>n+x.reduce((v,m)=>v+[...(m.content||'')].length,0),0),
        written:calls.reduce((n,x)=>n+[...(x.text??x.output??'')].length,0)};
    });
    return {routes,requests,budget:t.budget,limit:t.limit,stop:log.at(-1)?.output.finishReason||'未记录'};
  }
  // 旧概念表与现行讲义分开保留。所有网页入口共用装配后的同一份词条。
  function forLecture(glossary){
    const copy=structuredClone(glossary),terms=copy.categories.flatMap(c=>c.terms);
    // fig-breakpoint、fig-edit、fig-support，依次为讲义第 3、9、14 图。
    for(const [name,from,to] of [['语义切分',2,3],['编辑距离',8,9],['出处追溯',12,14]]){
      const entry=terms.find(t=>t.term===name);
      const old='（讲义图 '+from+'）',current='（讲义图 '+to+'）';
      entry.paragraphs=entry.paragraphs.map(p=>p.replaceAll(old,current));
      if(!entry.paragraphs.some(p=>p.includes(current)))throw Error('请核对讲义图号：'+name);
    }
    return copy;
  }
  function filter(g,s){
    const q=s.termQuery.trim().toLowerCase();
    return g.categories.flatMap((c,i)=>s.group!==''&&String(i)!==s.group?[]:
      c.terms.filter(t=>[t.term,t.en,t.definition,...Object.values(t.fields),...t.paragraphs].join(' ').toLowerCase().includes(q)));
  }
  const api={stages,initial,example,key,selected,units,stamp,kept,grades,trace,forLecture,filter,question,unique};
  if(typeof module!=='undefined')module.exports=api;
  else root.W5Closing=api;
})(globalThis);
