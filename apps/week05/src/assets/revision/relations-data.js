/* 候选，未经教师确认。第五讲 3.2 至 5.1。 */
(function(root){
  'use strict';
  const common={source:'shide',record:'__whole',query:'史德與心術',budget:3,
    terms:'劉氏子元\n才學識\n劉氏\n史德\n史識\n心術\n史料\n自然\n栗山大膳\n日蓮上人\n山椒大夫\nauthor\ncriticism\nhistory',
    aliases:'森鷗外=>森鴎外\nActon=>Lord Acton\n劉氏子元=>劉知幾',entityRule:'exact',strategy:'GraphRAG',
    node:0,edge:0,groupIndex:0,panel:0,track:0,runIndex:0};
  const initial={
    D17:{word:0,writer:0},
    D18:{...common,phase:0,route:0},
    D19:{...common,source:'all'},
    D20:{...common,low:'劉氏子元 劉氏',high:'心術 史德'},
    D21:{...common,query:'史德是什麼？',points:'史德\n心術\n盡其天\n劉氏',step:0,
      antN:6,ants:8,antIter:10,rhoPaper:.5,round:0,from:0,to:1,answer:'',issue:0,antView:0}
  };
  const authors=[
    ['S6','章學誠','當愼辨於天人之際。盡其天而不益以人也。','怎样修养著史者的心术','所论是“天人之際”。由此能推出叙事只剩照录吗？'],
    ['A2','阿克顿','Next is the question where the writer got his information.','先查文字，再追问信息来源和作者处境','核查叙述者的可信程度，能推出必须接受其说法吗？'],
    ['M3','森鴎外','そしてそれを猥に変更するのが厭になつた。','解释自己写历史小说时的取舍','不愿随意改动，能推出所有叙述者都不能改动吗？']
  ];
  const methods=['GraphRAG','LightRAG','LazyGraphRAG'];
  const unique=a=>[...new Set(a)];
  function aliases(text){
    const dict=new Map();
    for(const line of text.split('\n')){
      if(!line.trim())continue;
      const [form,name,...rest]=line.split('=>').map(x=>x.trim());
      if(!form||name==null||rest.length||dict.has(form))throw Error('每行写一个原称=>首选名，原称请勿重复。');
      dict.set(form,name||form);
    }
    return dict;
  }
  const words=text=>unique(text.split(/[\n,，]/).map(x=>x.trim()).filter(Boolean));
  // 同一起点先取长词，避免把“劉氏子元”里的“劉氏”单独计一次。
  function mentions(text,terms){
    const hits=new Set(),sorted=[...terms].filter(Boolean).sort((a,b)=>b.length-a.length);
    for(let i=0;i<text.length;){
      const found=sorted.find(t=>text.startsWith(t,i));
      if(found)hits.add(found);
      i+=found?.length||1;
    }
    return [...hits];
  }
  function records(rows){
    const seen=new Set(),duplicates=new Set();
    for(const {r} of rows){if(seen.has(r.id))duplicates.add(r.id);seen.add(r.id);}
    let seq=0;
    return rows.map(({m,r,uid})=>{
      let id=r.id;
      if(duplicates.has(id)){do{id='段-'+(++seq);}while(seen.has(id));seen.add(id);}
      return {...r,id,uid,source:m.id,author:m.author||'待查',title:m.title,private:!!m.private,
        locator:(id!==r.id?'原号 '+r.id+' · ':'')+(r.locator||'待查')};
    });
  }
  function graph(rs,s,A,M,byAuthor=false){
    const terms=words(s.terms),mapping=s.entityRule==='alias'?aliases(s.aliases):new Map();
    const nodes=new Map(),edges=new Map(),forms=new Map();
    const canon=form=>{
      if(forms.has(form))return forms.get(form);
      let id=mapping.get(form)||form;
      if(s.entityRule==='edit'){
        id=[...nodes.keys()].find(x=>Math.abs(x.length-form.length)<=1&&M.editTable(x,form).at(-1).at(-1)<=1)||form;
      }
      forms.set(form,id);
      return id;
    };
    function add(form,r,meta=false){
      const id=canon(form);
      if(!nodes.has(id))nodes.set(id,{id,sources:[],forms:[],aliases:[],metadata:[]});
      const n=nodes.get(id);
      if(!n.forms.includes(form))n.forms.push(form);
      if(form!==id&&!n.aliases.includes(form))n.aliases.push(form);
      if(meta)n.metadata.push(r.id);
      if(!n.sources.includes(r.id))n.sources.push(r.id);
      return id;
    }
    for(const r of rs){
      const ids=unique(mentions(r.text,terms).map(t=>add(t,r))).sort();
      for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
        const pair=[ids[i],ids[j]],key=JSON.stringify(pair);
        if(!edges.has(key))edges.set(key,{source:pair[0],target:pair[1],sources:[],relation:'同段共现',weight:0});
        const edge=edges.get(key);
        edge.sources.push(r.id);edge.weight++;
      }
    }
    if(byAuthor)for(const r of rs)if(r.author&&r.author!=='待查')add(r.author,r,true);
    const g={nodes:[...nodes.values()],edges:[...edges.values()],mode:'同段共现'};
    g.communities=A.labelPropagation(g);
    return g;
  }
  function extract(output,rs,A){
    const raw=JSON.parse(output.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g,''));
    if(!Array.isArray(raw?.nodes)||!Array.isArray(raw.edges))throw Error('关系数据格式有误。');
    const ids=(sources,test)=>Array.isArray(sources)?unique(sources.filter(id=>rs.some(r=>r.id===id&&test(r)))):[];
    const map=new Map();
    for(const n of raw.nodes){
      if(typeof n?.id!=='string'||!n.id.trim())continue;
      const sources=ids(n.sources,()=>true);
      if(sources.length)map.set(n.id,{id:n.id,sources:unique([...(map.get(n.id)?.sources||[]),...sources])});
    }
    const edges=[];
    for(const e of raw.edges){
      if(!map.has(e?.source)||!map.has(e.target)||typeof e.quote!=='string'||!e.quote.trim())continue;
      const sources=ids(e.sources,r=>r.text.includes(e.quote));
      if(sources.length)edges.push({...e,sources});
    }
    const g={nodes:[...map.values()],edges,mode:'模型抽取候选'};
    g.communities=A.labelPropagation(g);
    return g;
  }
  // 新版图已经记录节点的出处。同一套范围用于计数、预览、摘要和作答。
  function communityScope(rs,g,budget){
    const byNode=new Map(g.nodes.map(n=>[n.id,n.sources||[]]));
    return g.communities.slice(0,budget).map((group,index)=>{
      const ids=new Set(group.flatMap(t=>byNode.get(t)||[]));
      return {group,index,rows:rs.filter(r=>ids.has(r.id)).slice(0,budget)};
    }).filter(x=>x.rows.length);
  }
  // 旧课前试跑按可重叠的字面命中建图。本批不从词名重新扩检。
  async function queryCommunities(S,{graph,records,question,budget,allowCloud}){
    S.assertCloudPermission(records,allowCloud);
    const groups=communityScope(records,graph,budget);
    if(!groups.length)throw Error('没有可回查的社区。');
    const ids=rows=>rows.map(r=>r.id);
    const trace={strategy:'GraphRAG',mode:'课堂适配 · 以节点出处限定社区',runs:[],phases:[
      {stage:'社区范围',groups:groups.map(x=>({nodes:x.group,sourceIds:ids(x.rows)}))}
    ]};
    async function generate(task,rows,prompt){
      const run=await S.generate(task,rows,prompt,{allowCloud});
      trace.runs.push(run);
      return run.output;
    }
    for(const x of groups){
      x.summary=await generate('据所附原文写社区摘要，逐句列出[片段ID]。同段出现不能证明历史影响。',x.rows,x.group.join('、'));
    }
    const answers=[];
    for(const x of groups){
      const raw=await generate('依据原文和社区摘要回答。返回 JSON {answer:"逐句带[片段ID]",helpfulness:0到100}。依据不足时评分为0。',x.rows,question+'\n社区摘要：'+x.summary);
      const part=JSON.parse(raw.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g,''));
      if(Number(part.helpfulness)>0 && typeof part.answer==='string' && part.answer.trim())
        answers.push({answer:part.answer,helpfulness:Number(part.helpfulness),rows:x.rows});
    }
    answers.sort((a,b)=>b.helpfulness-a.helpfulness);
    trace.phases.push({stage:'社区回答',partials:answers.map(({rows,...p})=>({...p,sourceIds:ids(rows)}))});
    if(!answers.length)return {graph,trace,output:'各社区均未提供可支持的回答。'};
    const rows=[...new Map(answers.flatMap(a=>a.rows).map(r=>[r.id,r])).values()].slice(0,2*budget);
    const available=new Set(ids(rows));
    const joined=answers.filter(a=>a.rows.every(r=>available.has(r.id))).map(a=>a.answer).join('\n');
    trace.phases.push({stage:'汇总',sourceIds:ids(rows)});
    const output=await generate('逐句引用所附原文的[片段ID]汇总答案，保留各作者差异，说明覆盖范围。',rows,question+'\n社区回答：'+joined);
    return {graph,trace,output};
  }
  function plan(rs,g,s,sparse){
    const b=s.budget,hits=sparse(s.query,rs),scope=communityScope(rs,g,b),groups=scope.map(x=>x.group);
    const low=sparse(s.low||'',rs).slice(0,b),high=sparse(s.high||'',rs).slice(0,b);
    const hit=new Set(g.nodes.filter(n=>s.low?.split(/\s+/).some(k=>k&&(n.id.includes(k)||k.includes(n.id)))||
      low.some(r=>n.sources.includes(r.id))).map(n=>n.id));
    const adj=g.edges.filter(e=>hit.has(e.source)||hit.has(e.target));
    const nearest=rs.filter(r=>adj.some(e=>e.sources.includes(r.id))).slice(0,b);
    const n=rs.length,c=g.communities.length,m=groups.length,h=Math.min(b,hits.length);
    return {scope,groups,hits,low,high,adj,nearest,cost:[[n+c,m?2*m+1:0],[n,n?2:0],[0,h?h+1:0]]};
  }
  function board(rs,s,sparse){
    const keys=words(s.points),map=aliases(s.aliases),names=unique([...words(s.terms),...map.keys()]);
    const states=[],segments=[],entities=new Map(),checked=new Set();
    let gaps=[],fresh=[],check=false;
    function save(why,who,did){
      states.push({why,who,did,ids:segments.map(r=>r.id),entities:[...entities].map(([name,forms])=>[name,[...forms]]),gaps:[...gaps]});
    }
    save('黑板只有问题','起点','先检索，再看哪些要点还缺原文。');
    if(!s.query.trim())return states;
    for(let step=1;step<=10;step++){
      if(fresh.length){
        for(const r of fresh)for(const t of mentions(r.text,names)){
          const id=map.get(t)||t;
          if(!entities.has(id))entities.set(id,new Set());
          entities.get(id).add(t+' · '+r.id);
        }
        save('有新片段','KS2 归并',fresh.map(r=>r.id).join('、')+' 的称呼已核对词表');
        fresh=[];check=true;
      }else if(check){
        gaps=keys.filter(p=>!segments.some(r=>r.text.includes(p)));
        check=false;
        save('已检查称呼','KS3 查缺',gaps.length?'缺字面命中 · '+gaps.join('、'):'所有要点均有字面命中，仍须核读。');
      }else{
        const first=step===1,q=first?s.query:gaps.find(k=>!checked.has(k));
        if(!q)break;
        if(!first)checked.add(q);
        fresh=sparse(q,rs).filter(r=>!segments.some(x=>x.id===r.id)).slice(0,first?3:2);
        segments.push(...fresh);
        save(first?'只有问题':'缺“'+q+'”','KS1 '+(first?'检索':'补检'),fresh.length?'写入 '+fresh.map(x=>x.id).join('、'):'没有新片段');
        if(first&&!fresh.length)break;
      }
    }
    return states;
  }
  function ants(rs,s,S,M){
    const input=S.sparse(s.query,rs).slice(0,s.antN);
    if(input.length<3)throw Error('取回不足 3 段。请换问题或材料。');
    const dist=input.map((a,i)=>input.map((b,j)=>i===j?0:Math.max(.001,1-M.similarity(a.text,b.text,2).J)));
    const ant=S.A.antSystem(dist,{iterations:s.antIter,ants:s.ants,rho:1-s.rhoPaper});
    return {input,dist,ant};
  }
  const api={initial,methods,authors,aliases,words,mentions,records,graph,extract,communityScope,queryCommunities,plan,board,ants};
  if(typeof module!=='undefined')module.exports=api;
  else root.W5Relations=api;
})(globalThis);
