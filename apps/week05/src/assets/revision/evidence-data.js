/* 第五讲 · 从字形到引文。候选，未经教师确认。 */
(function(root){
  'use strict';
  const presets=[['森鴎外','森鷗外'],['心术','心術'],['Acton','Lord Acton'],['劉氏子元','劉知幾']];
  const pairs={
    shide:['S1','维基文库《史德》'],
    acton:['A2','Gutenberg #25720 · 1911 年重印本录入'],
    ogai:['M1','青空文库 · 据《ザ・鴎外》1985 年初版，1992 年第二刷']
  };
  const lecture='章學誠要求著史者“盡其天而不益以人”。\n阿克顿认为史料批判是史学的全部工作。\n三人都主张叙述必须服从史料。';
  const wrong='章學誠、阿克顿與森鴎外都認為歷史敘述必須完全服從史料。';
  // 讲义示例始终引用随站版本，不借用导入项目的同号片段。
  const example=(id,cite,weight)=>({uid:JSON.stringify([JSON.stringify([null,id]),cite]),cite,weight});
  const grades={0:example('shide','S6',1),1:example('acton','A2',.5)};
  const initial={
    D12:{a:'森鴎外',b:'森鷗外',edit:0,editMode:'fill'},
    D13:{query:'章學誠怎样看待史家的立场？',hypothesis:'',hyps:[],hypIndex:0,budget:3,place:0},
    D14:{pair:'shide',dupThreshold:.9,permutations:128,decision:'',report:'',trial:0,diff:0},
    D15:{query:'史德與心術',take:20,keep:6,budget:3,used:[],answer:''},
    D16:{answer:lecture,grades,source:'all',sentence:0}
  };
  function frame(A,a,b,mode,step){
    if(Math.max([...a].length,[...b].length)>48) return null;
    const x=A.editSteps(a,b), path=mode==='path', seq=path?x.path:x.steps;
    const n=Math.max(0,Math.min(seq.length,Math.trunc(step)||0)),current=seq[n-1];
    const prefix=path?seq.slice(0,n):[];
    return {...x,current,n,total:seq.length,pathMode:path,prefix,
      edits:prefix.filter(p=>p.operation!=='保持').length,
      text:A.applyEdits(a,prefix).text,distance:x.d.at(-1).at(-1)};
  }
  function hypotheses(raw){
    let a;
    try {a=JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,'')).documents;} catch{}
    if(!Array.isArray(a)||a.length!==8||a.some(h=>!h||!['text','angle'].every(k=>typeof h[k]==='string'&&h[k].trim()))||
       ['文言','现代汉语','English','日本語'].some(l=>a.filter(h=>h.language===l).length!==2))
      throw Error('未完成。需四种文体各两条，原候选保留。');
    return a.map(({language,angle,text})=>({language,angle,text}));
  }
  function inputs(A,rows){
    return rows.slice(0,30).map(({r,uid},index)=>({id:r.id,uid,index,
      text:A.sentences(r.text).slice(0,2).map(t=>t.text).join('')}));
  }
  function compare(S,docs,v){
    if(v.length!==docs.length+2||v.some(x=>x.length!==384||!x.every(Number.isFinite))) throw Error('编码未完成');
    return [0,1].map(i=>S.rankDense(v[i],docs,v.slice(2)));
  }
  function align(A,M,text,raw){
    const etext=raw.split('\n').filter(l=>l.trim()&&!(l.length<40&&/[页段]/.test(l))).join('\n');
    const ss=A.sentences(etext),sep=/[A-Za-z]/.test(etext)?' ':'';
    let best=null;
    for(let i=0;i<ss.length;i++){
      let t='';
      for(let j=i;j<Math.min(i+40,ss.length);j++){
        t+=(j===i?'':sep)+ss[j].text;
        const J=M.similarity(text,t,2).J;
        if(!best||J>best.J) best={text:t,from:i+1,to:j+1,J};
      }
    }
    return best;
  }
  function versions(A,M,a,b,n){
    const x=M.similarity(a,b,2);
    if(!x.a||!x.b) return null;
    const strip=t=>[...t.replace(/[\p{P}\p{Z}\s0-9]/gu,'')].slice(0,220).join('');
    const left=strip(a),right=strip(b);
    return {x,h:M.minhash(a,b,n),left,right,
      changes:A.editSteps(left,right).path.filter(p=>p.operation!=='保持')};
  }
  function funnel(hits,s){
    const got=hits.slice(0,s.take),kept=got.slice(0,s.keep),inside=kept.slice(0,s.budget);
    const used=inside.filter(x=>s.used.includes(x.uid));
    const counts=[got,kept,inside,used].map(a=>a.length);
    const status=uid=>!got.some(x=>x.uid===uid)?'未取回':!kept.some(x=>x.uid===uid)?'取回，未保留':
      !inside.some(x=>x.uid===uid)?'保留，未进入':!used.some(x=>x.uid===uid)?'进入，未标使用':'已标使用';
    return {got,kept,inside,used,counts,status};
  }
  function lines(text){return text.split('\n').map(x=>x.trim()).filter(Boolean);}
  function assess(M,answer,grades,rows){
    const statements=lines(answer),valid={};
    const items=statements.map((text,i)=>{
      const g=grades?.[i];
      // 旧记录只有短号。遇到重号必须重选，避免串用项目或版本。
      const matches=g?.cite?rows.filter(x=>g.uid?x.uid===g.uid:x.r.id===g.cite):[];
      const row=matches.length===1?matches[0]:null;
      const weight=row&&[0,.5,1].includes(g.weight)?g.weight:null;
      if(row) valid[i]={cite:row.r.id,uid:row.uid,weight};
      return {text,row,cite:row?.r.id||'',weight};
    });
    const x=M.support(items),pending=items.some(t=>t.row&&t.weight===null);
    return {items,valid,...x,pending,P:pending||!x.cited?null:x.P,R:pending||!x.sentences?null:x.R};
  }
  function provenance({m,r}){
    if(m.private)return '';
    if(m.id==='shide'&&r.method?.includes('电子文本补足'))
      return '维基文库补足 · 影印本位置待核';
    if(m.id==='ogai'&&r.method?.includes('未校'))
      return '筑摩書房 1964 年本 · 右页 OCR 未校';
    return '';
  }
  const api={provenance,initial,presets,pairs,lecture,wrong,grades,frame,hypotheses,inputs,compare,align,versions,funnel,lines,assess};
  if(typeof module!=='undefined') module.exports=api;
  else root.W5Evidence=api;
})(globalThis);
