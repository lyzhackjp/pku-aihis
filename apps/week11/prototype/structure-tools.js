/* 第十一周 D05–D09　候选，未经教师确认。段序、裁决与校验。 */
((root, factory) => {
  if (typeof module === 'object') module.exports = factory(require('./w11-lib.js'),require('./writing-tools.js'));
  else root.StructureTools = factory(root.W11Lib,root.WritingTools);
})(globalThis,(L,U)=>{
  'use strict';
  const errors=['E1','E2','E3'];
  function move(list,at,to) {
    const copy=list.slice();
    if(at>=0 && at<list.length && to>=0 && to<list.length) copy.splice(to,0,...copy.splice(at,1));
    return copy;
  }
  function offer(rows,score,sample) {
    const content='〔6〕与〔7〕连续总结，功能重复。',reg_id='D2A_kimi_2-2';
    if(sample?.run_id!=='D2A_kimi_2'||!sample.reply?.includes(content)||rows.some(r=>r.reg_id===reg_id)) return;
    const n=rows.findIndex(r=>r.reg_id==='diag-4'&&r._construct);
    const r=rows[n];
    const empty=r&&!r.decision&&!r.reason&&!score[n+'|acc']&&!score[n+'|key'];
    rows[empty?n:rows.length]={reg_id,kind:'diagnosis',content,target:'P6—P7',decision:null,reason:'',
      proposer:sample.mode==='teaching-construct'||sample.origin_mode==='teaching-construct'
        ?{kind:'author',name:'教学构造 · '+sample.run_id,run_id:null}
        :{kind:'model',name:'Kimi',run_id:sample.run_id}};
  }
  function publish(t,page,items) {
    // 只更新本页已送的行，包括旧版按数组位置生成的编号。
    const keep=t.register.filter(r=>r.from_page!==page||!String(r.reg_id).startsWith(page+'-'));
    if(page==='D06') {
      t.register=keep.concat(items.filter(r=>r.decision).map(({_construct,...r})=>({
        ...r,reg_id:page+'-'+r.reg_id,from_page:page,proposer:{...r.proposer,
          name:_construct?'预期典型意见（教学构造）':r.proposer?.name}
      })));
      return t.register.length-keep.length;
    }
    const fresh=items.map((f,i)=>({...f,finding_id:'D07-'+f.run_id+'-'+i,
      matched:+(errors.includes(f.error_id)&&f.decision==='成立')}));
    t.findings=t.findings.filter(f=>!String(f.finding_id).startsWith('D07-')).concat(fresh);
    t.register=keep.concat(fresh.map(f=>({reg_id:f.finding_id,kind:'finding',from_page:page,target:f.error_id||'',
      proposer:{kind:f.practice?'author':'model',name:f.practice?'教学构造':f.run_id,run_id:f.practice?null:f.run_id},
      content:f.finding_text,decision:f.decision,reason:f.adjudication_note,source_needed:f.source_needed||null})));
    return fresh.length;
  }
  function pool(rows,ids) {
    const runs=[...new Set(ids)];
    const findings=rows.filter(f=>runs.includes(f.run_id)&&errors.includes(f.error_id)&&f.decision==='成立')
      .map(f=>({...f,matched:1}));
    return L.recallPool({implants:errors.map(error_id=>({error_id})),findings,runs});
  }
  function apply(base,items) {
    const spans=[], list=[];
    for(const item of items) {
      const {before,after}=item, start=base.indexOf(before),end=start+before.length;
      const reason=!before.trim()||before===after?'请填写不同的改前和改后文字':
        start<0?'原文中找不到该片段':base.indexOf(before,start+1)>=0?'原文中出现多次，请延长片段':
        spans.some(s=>start<s.end&&s.start<end)?'与另一处植入重叠':'';
      const entry={...item,reason,start,end};
      list.push(entry);
      if(!reason) spans.push(entry);
    }
    let text='',from=0;
    for(const x of spans.sort((a,b)=>a.start-b.start)){
      text+=base.slice(from,x.start);
      x.at=text.length;text+=x.after;x.stop=text.length;from=x.end;
    }
    return {text:text+base.slice(from),list,spans};
  }
  // quoteCheck 的 src 使用去标点后的单位序号。按相同分词还原到原文的 UTF-16 偏移。
  // 页标不参与核引，但须保留在回查的原文里。
  const quoteOptions = {minSeg:1,splitCJK:true};
  function sourceOffsets(source) {
    const positions=[];
    let start=0,page=null;
    function add(stop){
      const text=source.slice(start,stop),units=L.quoteUnits(text,quoteOptions);
      const spans=[];
      if(/[\p{Cc}\p{Cf}]/u.test(text)||text.normalize('NFKC')!==text){
        for(const {index,segment} of new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text)){
          const normalized=segment.normalize('NFKC').replace(/[\p{Cc}\p{Cf}]/gu,'');
          for(let i=0;i<normalized.length;i++)spans.push([index,index+segment.length]);
        }
      }
      for(const u of units)positions.push({page,start:start+(spans[u.start]?.[0]??u.start),end:start+(spans[u.end-1]?.[1]??u.end)});
    }
    for(const marker of source.matchAll(/〔原刊第(\d+)页〕/g)){
      add(marker.index);start=marker.index+marker[0].length;page=marker[1];
    }
    add(source.length);
    return positions;
  }
  function inspect(text,{entries,source='',foot,roster,cites}) {
    const rows=[];
    if(entries) {
      const r=L.speakerRules(text,{roster,cites,entries});
      let from=0;
      const positions=L.pagedSentences(text).map(s=>{
        const i=text.indexOf(s.text,from); if(i>=0) from=i+s.text.length;
        return i;
      });
      for(const f of r.flags) {
        const i=positions[f.sentence], a=i+f.text.indexOf(f.name);
        rows.push({label:f.rule,text:f.text,where:'印 '+f.page+' · '+f.entry,entry:f.entry,
          why:f.name+(f.expected?'，原件为 '+f.expected:'，请核异写'),a,b:a+f.name.length,token:f.name});
      }
      return {rows,need:[...new Set(r.unchecked.map(x=>x.entry))].join('、'),checked:r.checked.length};
    }
    const positions=sourceOffsets(source);
    if(positions.length){
      // 逐条查连续全文。即使只有一字或一词也要核，散字命中不能充当出处。
      for(const {text:quote,span} of L.extractQuotes(text)) {
        const q=L.quoteCheck(quote,source,quoteOptions);
        if(q.status==='empty'){
          rows.push({label:'无可比文字',text:quote,where:'未定位印页',why:'引号内没有可核对的文字，请人工核查。'});
          continue;
        }
        const ok=q.status==='exact',range=ok?q.segments[0].src:null;
        const first=range?positions[range[0]]:null;
        rows.push({label:ok?'引号内相同':'引号内未全同',text:quote,where:first?.page?'原刊起页 '+first.page:'未定位印页',
          srcStart:first?.start,srcEnd:range?positions[range[1]-1]?.end:undefined,
          why:ok?'还要核出处和转引':'所附原文未见完整对应',a:span[0],b:span[1],ok});
      }
      for(const f of U.scan(text,source,12)) rows.push({label:'引号外重合',text:f.text,
        where:f.page?'原刊起页 '+f.page:'未标印页',why:f.len+' 字，核是否需要明引',a:f.begin,b:f.end,
        around:f.before+f.text+f.after});
    }
    if(foot) {
      const r=L.noteRules(foot.footnotes,{numFmt:foot.settings.numFmt});
      for(const issue of r.issues){
        const n=r.notes.find(x=>x.note_id===issue.note_id);
        rows.push({label:'注释体例',text:n.text||issue.why,where:'注 '+n.label,why:issue.why});
      }
    }
    return {rows,need:positions.length?'':'所引原文'};
  }
  function check(base,items,options) {
    const edit=apply(base,items);
    const original=inspect(base,options), result=edit.spans.length?inspect(edit.text,options):original;
    // 对齐到实际位置，不能把另一处同字的提示算在本处。
    for(const r of result.rows) {
      if(r.ok||r.a==null) continue;
      for(const x of edit.spans) {
        if(r.a>=x.stop||r.b<=x.at) continue;
        if(original.rows.some(o=>!o.ok&&o.label===r.label&&o.a<x.end&&o.b>x.start&&
           (r.token?o.token===r.token:o.text===r.text||r.label==='引号内未全同'))) continue;
        r.fresh=true;x.hit=true;
      }
    }
    return {...edit,...result};
  }
  // 备课判读、模型登记、教学构造即使使用同一编号也分开回查。
  function reviewTarget({src,id,index=0},runs,findings) {
    const trial=src==='practice';
    const run=runs.find(r=>r.run_id===id && (r.mode==='teaching-construct'||r.origin_mode==='teaching-construct')===trial &&
      (src!=='reviewed'||r.mode==='replay'));
    const item=src==='reviewed'?undefined:findings.filter(f=>String(f.finding_id).startsWith('D07-')&&
      (f.practice===true)===trial&&f.run_id===id)[index];
    return {run,item};
  }
  return {errors,move,offer,publish,pool,apply,inspect,check,reviewTarget};
});
