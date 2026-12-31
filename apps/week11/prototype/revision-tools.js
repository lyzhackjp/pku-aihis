/* 第十一周 · 修改与文风。候选，未经教师确认。 */
((root, factory)=>{
  if(typeof module==='object') module.exports=factory(require('./w11-lib.js'));
  else root.RevisionTools=factory(root.W11Lib);
})(globalThis,L=>{
  'use strict';
  // 按一次改动计权，不重复计算所在段的上下文。
  const fragment=r=>[r.removed??r.before??'',r.added??r.after??''];
  const weight=r=>Math.max(1,...fragment(r).map(t=>[...t].length));
  function stats(rows,by='item'){
    const edits=rows.map(r=>({...r,before:fragment(r)[0],after:fragment(r)[1]}));
    const count=xs=>xs.reduce((v,r)=>v+(by==='chars'?weight(r):1),0);
    const model=edits.filter(r=>r.proposer?.kind==='model');
    return {...L.editStats(edits,{by}),units:count(edits),model:count(model),
      adopted:count(model.filter(r=>r.decision==='accept')),
      changed:count(edits.filter(r=>r.intention==='meaning-changed'))};
  }
  function body(text){
    return text.split(/\r?\n(?:\*\*主要(?:修改|改动)说明：\*\*|〔修改说明〕)/u)[0]
      .replace(/^(?:润色后的文字如下：|〔润色稿〕)\s*/u,'').replace(/\s*---\s*$/u,'')
      .replace(/〔原刊第\d+页〕/g,'').trim();
  }
  function differences(a,b){
    if(!a.trim()||!b.trim()||[...a].length*[...b].length>6000000)return [];
    let left=0,right=0;
    return L.charDiff(a,b).map(op=>{
      const out={...op,left,right};
      left+=op.a.length;right+=op.b.length;return out;
    }).filter(op=>op.tag!=='equal');
  }
  function excess(ex){
    const valid=x=>[x.a,x.b].every(n=>String(n).trim()!==''&&Number.isSafeInteger(+n)&&+n>=0)&&+x.b>0&&+x.a<=+x.b;
    const input=[ex.y3,ex.y2,ex.y];
    return input.every(valid)?L.excessWord(...input.map(({a,b})=>({a:+a,b:+b}))):null;
  }
  const marked=r=>!!(r.intention||r.decision);
  function guard(r){
    if(r.intention==='meaning-changed'&&!(r.reason||'').trim()&&['accept','modify'].includes(r.decision))r.decision=null;
    return r;
  }
  // 甲乙两份文件独立编号。仅保留涉及修订的段落，刷新时按同一组编号重算。
  async function parse(buf,side,name,custom){
    const {edits,comments}=await L.docxRevisions(buf);
    if(!edits.length)throw Error('没有可读的修订');
    let view=[];
    if(side!=='word'){
      view=(await L.revisionView(buf)).filter(p=>p.segs.some(x=>x.edit_id));
      if(!view.length)throw Error('未找到正文修订，脚注请到 D13 查');
    }
    const rows=edits.filter(x=>side==='word'||!x.in_footnote).map(x=>{
      const loc=x.in_footnote?'脚注 ID '+x.note_id:'Word 段 '+x.para_index;
      const word=side==='word';
      const proposer=word?{kind:/deepseek|kimi|gemini|chatgpt|claude|copilot|reviser|模型/i.test(x.author)?'model':'author',name:null,run_id:null}:
        custom?{kind:'other',name:'自选稿，提议者待核',run_id:null}:
        {kind:'model',name:side==='a'?'ChatGPT（Claude 取舍）':'Claude',run_id:side==='a'?'W3a_chatgpt_1':null};
      return {...x,local:x.edit_id,edit_id:(word?'D13:':'D14:'+side+':')+x.edit_id,
        para:String(x.in_footnote?'注'+x.note_id:x.para_index),location:loc,proposer,document:name,
        intention:null,intention_shown:null,decision:null,reason:x.comment||''};
    });
    return {name,rows,view,custom,comments:comments.length};
  }
  function preview(doc,r){
    const p=doc.view.find(x=>x.index===r.para_index);
    if(!p)return null;
    return L.previewSegs(p.segs,Object.fromEntries(doc.rows.map(x=>[x.local,guard({...x}).decision])));
  }
  // 用修订号定位，避免同一段里被改动的词重复出现时落在第一处。
  function focusPreview(doc,r){
    const p=doc.view.find(x=>x.index===r.para_index);
    if(!p)return null;
    const decisions=Object.fromEntries(doc.rows.map(x=>[x.local,guard({...x}).decision]));
    const parts=[];
    let focus=-1;
    for(const seg of p.segs){
      const hit=seg.edit_id===r.local;
      if(hit&&focus<0)focus=parts.length;
      for(const x of L.previewSegs([seg],decisions)){
        for(const char of x.text)parts.push({char,state:x.state,hit});
      }
    }
    if(focus>=0&&!parts.some(x=>x.hit))parts.splice(focus,0,{char:'∅',state:'plain',hit:true});
    return {parts,focus};
  }
  function merge(previous,rows,group){
    const keep=previous.filter(x=>x.from_page!==group);
    return keep.concat(rows.map(r=>({...structuredClone(r),from_page:group})));
  }
  function csv(rows){
    const head=['edit_id','document','location','author','date','removed','added','before','after','proposer','proposer_name','run_id','intention','decision','reason','comment'];
    const quote=v=>'"'+String(v??'').replace(/^[\s]*[=+@-]/,m=>"'"+m).replaceAll('"','""')+'"';
    return '\uFEFF'+[head.join(','),...rows.map(r=>{
      const row={...r,proposer:r.proposer.kind,proposer_name:r.proposer.name,run_id:r.proposer.run_id};
      return head.map(k=>quote(row[k])).join(',');
    })].join('\r\n');
  }
  return {fragment,weight,stats,body,differences,excess,marked,guard,parse,preview,focusPreview,merge,csv};
});
