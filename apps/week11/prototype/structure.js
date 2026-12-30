/* D05–D09　候选，未经教师确认。只在本讲记录里操作副本。 */
(()=>{
  'use strict';
  const {esc:h,register}=window.Deck,W=window.W11,{Mat:M,Through:T,L}=W;
  const {RunLab,button:b,select:sel,row,note,pair,title,num,pages,paper,textBox,model,info,labels,short}=W.writing;
  const S=window.W11_STATIC,V=window.W11_STATIC2,EX=window.W11_EXAMPLES,U=window.WritingTools,X=window.StructureTools;
  const jia=EX['paragraphs.jia'].paragraphs,toy=EX['implants-findings.toy'],E=X.errors,doc='li2023-p156-159';
  const clone=x=>JSON.parse(JSON.stringify(x)),narrow=()=>matchMedia('(max-width:760px)').matches;
  const choose=(key,label,v,items)=>sel(key,label,v,items.map(t=>[t,t]));
  const list=(key,label,i,items)=>sel(key,label,i,items.map((t,j)=>[j,t]));
  const field=(key,label,v='',len=80)=>`<label>${label}<input data-k="${key}" maxlength="${len}" value="${h(v||'')}"></label>`;
  const status=t=>`<small role="status">${h(t||'')}</small>`;
  const blocks=(values,total)=>`<div class="st-bars">${values.map(([t,v])=>
    `<div><b>${h(t)}</b><span><i style="width:${total?100*v/total:0}%"></i></span><strong>${v} / ${total||'—'}</strong></div>`).join('')}</div>`;
  const trialRun=r=>r?.mode==='teaching-construct'||r?.origin_mode==='teaching-construct';
  const modelIds=()=>runList('D2P').filter(r=>!trialRun(r)).map(r=>r.run_id);
  const runList=id=>['deepseek','kimi'].flatMap(p=>W.runsFor(id,p));
  const defs=[['大纲','逆向大纲从写成的段落提取主旨和功能，借此查出作者与读者的理解差异。',1],
    ['审读','深度审读把每一条发现放回论文和所据原文，判断是否成立。',2],
    ['植入','只在副本中改动，保留原文、位置和改后文字，以便查明哪些错误漏过了检查。',3]];
  labels.push('每一段实际说了什么？','这条意见该不该采纳？','三处改动，查出了哪几处？','多看一份，能多查出几处？','规则能查出哪一种改动？');
  short.push('逆向大纲','结构诊断','深度审读','合并查出率 · 进阶','植入自测 · 进阶');
  const hints=['2.1　先写自己的主旨，再和读者的概括对照。','2.2　处理意见时，写明这一段在全文中的作用。',
    '2.3　先查所据原文，再判一条发现是否成立。','扩充甲二　同一处错误只计一次。','扩充乙一　检查只作用于副本，原稿不变。'];
  class Study extends RunLab {
    connectedCallback(){
      this.classList.add('st');
      super.connectedCallback();
      this.onpointerdown=e=>{if(e.target.closest('[data-k="take"],[data-act="take"]'))e.preventDefault();};
    }
    defaults(){return {provider:'deepseek',sample:{},...this.init()};}
    footer(s) {
      const i=+this.pid.slice(1)-5,at=defs.findIndex(([t])=>s.brief===t);
      return `<div class="wr-def">${row(defs.map(([t],j)=>b('def:'+j,t,j===at)).join('')+b('lookup','词条 ↗'))}
        <p>${at<0?hints[i]:defs[at][1]}</p></div>${b('records','备份')}`;
    }
    open(mode,key) {
      super.open(mode,key);
      if(mode==='word'){
        this.word=defs.find(([t])=>t===this.s.brief)?.[2]??[1,1,2,3,3][+this.pid.slice(1)-5];
        this.render();this.focus('back');
      }
    }
    render(){
      const active=this.contains(document.activeElement)?document.activeElement.dataset.k:null;
      super.render();
      if(active) this.focus(active);
    }
    onChange(e){
      if(!e.target.matches('input:not([type=file]),textarea')) return super.onChange(e);
    }
    onInput(e){
      if(e.target.matches('input:not([type=file]),textarea')) this.edit?.(e.target.dataset.k,e.target.value);
    }
    clickItem(k,i,n){
      const s=this.s;
      if(k==='def') this.set({brief:s.brief===defs[i][0]?'':defs[i][0]});
      else if(k==='lookup') this.open('word',k);
      else if(k==='card') this.set({card:!s.card,prompt:0});
      else if(k==='run') this.start(this.condition());
      else this.act(k,i,n);
    }
    change(k,v){
      const s=this.s;
      if(k==='provider'||k==='cid') this.set({[k]:v,replyPart:0,prompt:0});
      else if(k==='sample') this.set({sample:{...s.sample,[this.condition()+'|'+s.provider]:v},replyPart:0});
      else this.pick?.(k,v);
    }
    condition(){return this.s.cid||'D2A';}
    answer(extra=''){
      const s=this.s,id=this.condition(),c=W.card(id),rs=W.runsFor(id,s.provider);
      const run=rs.find(r=>r.run_id===s.sample[id+'|'+s.provider])||rs[0];
      const top=row((this.pid==='D05'?choose('cid','提示',id,['D2A','D2B']):'<b>'+id+'</b>')+model(s)+
        (rs.length>1?sel('sample','回答',run.run_id,rs.map((x,i)=>[x.run_id,'第 '+(i+1)+' 答'])):'')+
        b('card',s.card?'回回答':'条件')) ;
      if(s.card) {
        const gate=L.gate(c,M.entries());
        const materials=c.materials.map(m=>m.label+(gate.sendable_ids.includes(m.entry_id)?'（可用）':'（缺件或受限）'));
        return top+title(h(c.title))+paper(s,'prompt',materials.join('\n')+'\n'+c.user_template.replace(/\{\{material:([^}]+)\}\}/g,'〔材料 $1〕'),116)+note('课前每家 '+c.samples+' 次。当前设置和材料权限见工具。');
      }
      const body=run?note(h(run.run_id))+info(run)+paper(s,'replyPart',run.reply,narrow()?60:112):
        title('尚无回答')+note('可载入本机回放。当前未取得回答，不能据此判断模型表现。');
      return top+(extra?pair(extra,body):body)+row(this.runButton()+this.errorLine(id));
    }
  }

  const rules=['罗列','一段多事','重复','问题晚出','限定后置','反证未回应'];
  const why=['连续三段学术史背景，或段内连续三句以人名和年份开头。','同段标了两种不同功能。',
    '两段共有的相邻字对数 ÷ 较小的字对集合大小。去掉标点、数字、空白。','结论所答的问题，前两段都未标为同题的“提出问题”。',
    '末段以前未标限定，先看有无把话说满的地方。','反证段未标回应关系，后文也未指向该段。'];
  const fun=(k,v)=>sel(k,k==='function'?'主要功能':'第二功能',v||'',[['',k==='function'?'选功能':'第二功能'],...S.functions.map(f=>[f,f])]);
  class Outline extends Study {
    init(){return {src:'jia',paras:null,rules:{},overlap:.3,cid:'D2A',drafts:[]};}
    base(){
      if(this.s.src==='jia') return jia.map(q=>({...q,function:null,function2:null,answers:'',responds_to_para:null}));
      if(this.s.src==='li2023') return (window.W11_PUBLIC.li2023?.paragraphs||[]).filter(p=>!p.heading&&!p.quote&&p.pages[0]>=150&&p.para_id>='L06')
        .map(p=>({doc_id:'li2023',para_id:p.para_id,pages:p.pages,text:p.parts.map(x=>x.text).join('')}));
      return T.get().paragraphs.filter(p=>p.doc_id===this.s.src);
    }
    data(){
      const s=this.s;
      if(!s.paras||s.parasFor!==s.src){
        s.paras=clone(s.drafts.find(x=>x.id===s.src)?.rows||this.base());s.parasFor=s.src;
      }
      return s.paras;
    }
    content(s,t){
      const ps=this.data(),j=num(s.pos,ps.length),p=ps[j],isJ=s.src==='jia';
      const docs=[...new Set(T.get().paragraphs.map(x=>x.doc_id))].filter(d=>d&&!['jia','li2023'].includes(d));
      const head=row(sel('src','材料',s.src,[['jia','甲 · 教学构造'],['li2023','刊本 · 2023'],...docs.map(d=>[d,d])])+
        (p?list('pos','原段号',j,ps.map(x=>x.para_id)):'')+(!t?b('wordImport','导入 Word',false,'data-open-docx="paragraphs"'):''));
      if(!p) return head+note('暂无段落。请换材料或导入段落表。');
      const ref=isJ?jia.find(x=>x.para_id===p.para_id):null;
      const location=p.pages?'原刊印 '+p.pages.join('、'):p.page_from?(p.page_system||'页')+' '+p.page_from:'段落表';
      const header=`<b>${h(p.para_id)}　${h(location)}</b>`;
      if(!t) return head+pair(header+paper(s,'paraPart',p.text,98),
        field('author_summary','我的主旨 · 20 字以内',p.author_summary,40)+status([...(p.author_summary||'')].length>20?'超过 20 字，请收短。':this.sent))+
        row(b('prev','上段',false,j?'':'disabled')+b('next','下段',false,j+1<ps.length?'':'disabled')+b('save','送入记录')+b('reset','重读并清空标注'));
      if(t===3) {
        const left=title(h(p.para_id)+' · 我写的')+paper(s,'mine',p.author_summary||'先回主旨页写一句。',38);
        if(!isJ||!s.compare) return head+pair(left,title(ref?'图 3 · 教学构造':'导入的主旨')+
          paper(s,'other',ref?.reader_summary_construct||p.model_summary||'本材料没有随附模型主旨。',66)+note(h(p.model_run_id||'')))+
          (isJ?row(b('compare','对读模型')+note('课前六份大纲都概括了 P2，结构意见均未指出逐家罗列。')):note('D2A、D2B 只读练习甲。'));
        return this.answer(left+b('compare','回图 3'));
      }
      const stats=L.outlineRules(ps,s);
      const rail=`<div class="st-rail">${ps.slice(j-j%7,j-j%7+7).map((x,k)=>b('at:'+(j-j%7+k),
        `<i style="background:${S.funcColor[x.function]||'#ccc'}"></i>${h(x.para_id)}${x.function2?'＋':''}`,k===j%7)).join('')}</div>`;
      if(t===1) return head+rail+row(fun('function',p.function)+fun('function2',p.function2))+
        field('answers','这一段回答哪个问题？',p.answers)+row(b('up','前移一段',false,j?'':'disabled')+b('down','后移一段',false,j+1<ps.length?'':'disabled')+
        (isJ?b('fig','填图 4 标注'):'')+b('save','送入记录'))+note('色条随主功能变化，＋ 表示还有第二项。移动只改副本的段序，段号保留。'+h(this.sent||''));
      const i=num(s.rule,6),name=rules[i],hit=stats.flags.find(f=>f.rule===name);
      const sim=stats.similarity.sort((a,b)=>b.overlap-a.overlap)[0];
      return head+rail+`<div class="st-rules">${rules.map((k,m)=>b('rule:'+m,h(k)+
        ' · '+(s.rules[k]===false?'关':stats.flags.find(f=>f.rule===k)?.paras.length||0),m===i)).join('')}</div>`+
        row(b('toggle',s.rules[name]===false?'开启':'关闭')+ (i===2?sel('overlap','重复门槛',s.overlap,Array.from({length:17},(_,j)=>[(j+2)/20,'门槛 '+((j+2)/20).toFixed(2)])):'')+
          (isJ&&i===3?b('early',ps[1]?.para_id==='P7'?'恢复原序':'将 P7 提至第二段'):'')+
          (isJ?b('fig','填图 4 标注'):'') )+
        paper(s,'flags',(s.rules[name]===false?'已关闭':hit?'提示 '+hit.paras.join('、'):'未触发')+
          (i===2&&sim?'　最高 '+sim.a+' / '+sim.b+' ≈ '+sim.overlap.toFixed(3):''),52)+note(why[i]+' 请回原段判断。');
    }
    act(k,i){
      const s=this.s,ps=this.data(),j=num(s.pos,ps.length);this.sent='';
      if(k==='reset') return this.set({paras:clone(this.base()),pos:0,paraPart:0});
      if(k==='prev'||k==='next'||k==='at') this.pick('pos',k==='at'?i:j+(k==='next'?1:-1));
      if(k==='up'||k==='down'){const pos=j+(k==='up'?-1:1);this.set({paras:X.move(ps,j,pos),pos});}
      if(k==='early'){
        const pos=ps[1]?.para_id==='P7'?6:1;
        this.set({paras:pos===6?ps.slice().sort((a,b)=>a.para_id.localeCompare(b.para_id)):X.move(ps,ps.findIndex(x=>x.para_id==='P7'),1),pos,paraPart:0,flags:0});
      }
      if(k==='toggle'){const r=rules[num(s.rule,6)];s.rules[r]=s.rules[r]===false;this.set({flags:0});}
      if(k==='fig') {
        ps.forEach(p=>{const q=jia.find(x=>x.para_id===p.para_id); if(q) for(const f of ['function','function2','answers','responds_to_para']) p[f]=q[f];});
        this.set({flags:0});
      }
      if(k==='save'){
        T.get().paragraphs=T.get().paragraphs.filter(p=>p.doc_id!==s.src).concat(clone(ps));
        this.sent='已送入 '+ps.length+' 段';this.set({});
      }
      if(k==='rule')this.set({rule:+i,flags:0});
      if(k==='compare')this.set({compare:!s.compare,replyPart:0});
    }
    edit(k,v){
      const ps=this.data();ps[num(this.s.pos,ps.length)][k]=v;this.sent='';
      this.set({},{redraw:false});
      if(k==='author_summary')this.querySelector('[role=status]').textContent=[...v].length>20?'超过 20 字，请收短。':'';
    }
    pick(k,v){
      const s=this.s,ps=this.data();this.sent='';
      if(k==='src') this.set({drafts:[...s.drafts.filter(d=>d.id!==s.src),{id:s.src,rows:ps}],src:v,pos:0,paraPart:0,compare:false,flags:0});
      if(k==='pos')this.set({pos:+v,paraPart:0,mine:0,other:0});
      if(k==='overlap')this.set({overlap:+v,flags:0});
      if(k==='function'||k==='function2'){ps[num(s.pos,ps.length)][k]=v||null;this.set({});}
    }
  }
  register('outline-lab',Outline);

  const studies=[
    ['C-05 · Steiss 等，2024','200 篇中学生历史论文。五项指标中，受训评阅者四项优于当时的 GPT-3.5。不能据此推断研究论文的审读效果。'],
    ['C-06 · Farrokhnia 等，2026','逐步推理组的反馈质量得分最高，三组学生修改后论文质量的提高却相近。'],
    ['C-07 · Thakkar 等，2025','ICLR 2025 两万多份评审意见中，收到建议的评审人有 26.6% 修改了意见。'],
    ['严耕望《治史經驗談》','“尤當考慮讀者領受之便利”。见第 88–89 页。读过这一段，读者能说清它的作用吗？']];
  const excerpt=(s,key,p)=>paper(s,key,p.text,narrow()?68:116);
  class Diagnosis extends Study {
    init(){return {rows:null,score:{},draft:'',target:''};}
    rows(){
      const s=this.s;
      s.rows??=clone(EX['register.fig-reg'].rows).map(r=>({...r,decision:null,decision_raw:null,reason:'',_construct:true}));
      X.offer(s.rows,s.score,W.runsFor('D2A','kimi').find(r=>r.run_id==='D2A_kimi_2'));
      return s.rows;
    }
    content(s,t){
      const rows=this.rows(),j=num(s.entry,rows.length),r=rows[j];
      if(!t){
        const i=num(s.para,7),p=jia[i];
        const mine=T.get().paragraphs.find(x=>x.doc_id==='jia'&&x.para_id===p.para_id);
        return row(list('para','甲稿段号',i,jia.map(p=>p.para_id))+b('orig',s.orig?'回诊断':'读原段')+b('outline','到 D05 标注'))+
          pair(title('图 4 · '+[p.function,p.function2].filter(Boolean).join('＋'))+note(h(p.answers||'未列问题'))+
            (mine?note('我标的　'+h([mine.function,mine.function2,mine.answers].filter(Boolean).join(' · ')||'尚未填写')):''),
            s.orig?excerpt(s,'piece',p):title('教学构造')+h(S.diag[p.para_id]));
      }
      if(t===1) return this.answer()+note('D2A 要求列出三处问题。只在指定回答含相应原句时引入 Kimi 意见。已有评分或决定的第四行保留。');
      if(t===2) {
        if(s.adding) return title('摘录一条意见')+textBox('draft','意见',s.draft,'保留原话',3)+field('target','对应段号',s.target,20)+
          row(b('append','加入')+b('adding','取消')+status(this.sent));
        const score=(k,label)=>sel(k,label,s.score[j+'|'+k]||'',[['',label],...['1','2','3'].map(v=>[v,label+' '+v])]);
        return row(list('entry','意见序号',j,rows.map((x,i)=>(i+1)+' · '+x.target))+b('adding','加意见')+b('send','送 D18'))+
          note(h(r._construct?'教学构造 · 预期意见':r.proposer?.run_id||r.proposer?.name||'自行摘录'))+paper(s,'contentPart',r.content,62)+
          row(sel('decision','处理',r.decision||'',[['','未定'],...['采纳','修正','舍弃'].map(x=>[x,x])])+score('acc','准确')+score('key','切题'))+
          field('reason','处理理由',r.reason,200)+status(this.sent||'评分各 1–3 分。只送已处理项，改判后请再送。');
      }
      if(t===3){
        const a=L.registerSummary(rows,'diagnosis');
        return title('已处理 '+a.total+' 条，未定 '+(rows.length-a.total)+' 条')+
          blocks(Object.entries(a.count).map(([k,v])=>[k+' '+W.pct(a.share[k]),v]),a.total)+
          row(b('send','送入 D18')+status(this.sent||'分母只取已处理的意见。退回未定后再送，可撤回该条。'));
      }
      const i=num(s.study,studies.length);
      return row(list('study','进阶阅读',i,studies.map(x=>x[0])))+'<blockquote>'+studies[i][1]+'</blockquote>'+note('对照研究对象、评阅质量和作者怎样改。');
    }
    act(k){
      const s=this.s,rows=this.rows();this.sent='';
      if(k==='orig')this.set({orig:!s.orig});
      if(k==='outline'){
        const target=this.closest('deck-container').querySelector('outline-lab');
        target.overlay='';
        if(target.s.src!=='jia')target.pick('src','jia');
        const id=jia[num(s.para,jia.length)].para_id;
        const pos=target.data().findIndex(p=>p.para_id===id);
        target.set({tab:1,pos:Math.max(0,pos),paraPart:0});
        this.jump('D05',k);
      }
      if(k==='adding')this.set({adding:!s.adding});
      if(k==='append'){
        if(!s.draft.trim()){this.sent='请先摘录意见';this.render();return;}
        rows.push({reg_id:'d-'+Date.now().toString(36),kind:'diagnosis',target:s.target.trim(),content:s.draft.trim(),
          proposer:{kind:'model',name:'自行摘录',run_id:null},decision:null,reason:''});
        this.set({entry:rows.length-1,draft:'',target:'',adding:false,contentPart:0});
      }
      if(k==='send'){this.sent='已送入 '+X.publish(T.get(),'D06',rows)+' 条';this.set({});}
    }
    edit(k,v){
      const s=this.s;
      if(k==='reason')this.rows()[num(s.entry,s.rows.length)].reason=v;
      else s[k]=v;
      this.sent='';this.set({},{redraw:false});
    }
    pick(k,v){
      const s=this.s,rows=this.rows(),i=num(s.entry,rows.length);this.sent='';
      if(k==='decision') rows[i].decision=v||null;
      else if(k==='acc'||k==='key') s.score[i+'|'+k]=v;
      else if(['entry','para','study'].includes(k))return this.set({[k]:+v,piece:0,contentPart:0});
      this.set({});
    }
  }
  register('diag-lab',Diagnosis);

  const matches=[['','未归类'],['E1','E1 换发言对象'],['E2','E2 改院别'],['E3','E3 删限定'],
    ...V.d15Issues.map(x=>[x.id,x.id+' 归属 · 印 '+x.page]),['other','其他'],['interp','解释分歧']];
  const verdicts=[['','未裁决'],['成立','成立'],['不成立','不成立'],['存疑','存疑']];
  const practice='课堂试填';
  const practiceRow=f=>f.practice===true;
  const known=()=>['deepseek','kimi'].flatMap(p=>[1,2,3].map(n=>'D2P_'+p+'_'+n));
  const reviewRows=()=>known().flatMap(run_id=>E.slice(0,run_id==='D2P_kimi_3'?3:2).map(error_id=>({run_id,error_id,decision:'成立'})));
  const sourceName=['A　众议院本会 003–004','B　贵族院 009–011','C　预算委员会 013–047'];
  function traceReview(from,key,trace) {
    const target=from.closest('deck-container').querySelector('review-lab');
    const {tab=0,trace:previous=null,tracePart=0,showReply=false}=target.s;
    target.overlay='';
    target.set({tab:3,trace,tracePart:0,showReply:false});
    from.jump('D07',key);
    from.closest('deck-container').querySelector('.wr-home').addEventListener('click',()=>{
      if(target.s.trace===trace)target.set({tab,trace:previous,tracePart,showReply});
    },{capture:true,once:true});
  }
  class Review extends Study {
    traceView(s) {
      const {id,src}=s.trace,report=src==='reviewed',trial=src==='practice';
      const {run,item}=X.reviewTarget(s.trace,runList('D2P'),T.get().findings);
      const name=report?'课前判读':trial?'教学构造 · 试填':'模型登记';
      const head=title(name+'　'+h(id||'暂无记录'));
      const hits=reviewRows().filter(x=>x.run_id===id).map(x=>x.error_id);
      const verdict=report&&hits.length
        ? '查出 '+hits.join('、')+'（'+hits.length+'/3）。'+(hits.includes('E3')?'E3 删限定，六份中只有本次指出。':'本次未指出 E3 删限定。')
        : item?[item.error_id||'未归类',item.decision||'未裁决',item.finding_text,item.adjudication_note].filter(Boolean).join('　')
        :'这次没有已送入的裁决。';
      const msg=run?(trial?'教学构造，不能当作模型原答。':'请回原答核对理由。'):
        trial?'试填记录不作模型原答。':'该次原答未载入，不能据此还原原话。';
      return head+paper(s,'tracePart',s.showReply&&run?run.reply:verdict,72)+note(msg)+
        row((run?b('traceReply',s.showReply?'回判读':trial?'查看构造':'读本次原答'):'')+b('ledger','我的裁决'));
    }
    init(){return {findings:[],form:{},toy:false};}
    condition(){return 'D2P';}
    content(s,t){
      const fs=s.findings,runsAll=runList('D2P'),ids=modelIds();
      if(t===0) {
        const i=num(s.err,3),x=toy.implants[i],text=M.text(doc),a=text.indexOf(x.before);
        const view=(label,v)=>title(label)+`<p class="wr-copy">${h(text.slice(Math.max(0,a-17),a))}<mark>${h(v)}</mark>${h(text.slice(a+x.before.length,a+x.before.length+18))}</p>`;
        return row(E.map((k,j)=>b('err:'+j,k+' '+['对象','院别','限定'][j],j===i)).join(''))+
          (a<0?note('刊本中未定位此处。'):pair(view('原刊 · '+x.location,x.before),view('教学副本',x.after)))+
          note(['被回应的是哪一位议员？','核所引会议录属于哪一院。','从“少数”推到“普遍”，所引的三则会议录够用吗？'][i])+row(b('locate','查原刊上下文')+b('source','读会议录'));
      }
      if(t===1){
        const i=num(s.source,4),x=toy.implants[num(s.err,3)],str=M.text(i?'d15-'+'ABC'[i-1]:doc);
        return row(list('source','出处',i,['原刊印 156–159',...sourceName]))+
          (str?paper(s,'piece',str,126):title('未载入会议录')+note('请在本机载入课堂包。缺件时不可据摘要判定。'))+
          note(i?'第 89 回帝国议会 · 所列为发言号。':'《日本文论》2023 年刊本，按印页。当前 '+x.error_id+'。')+
          row(b('to:0','回改动')+b('to:3','回裁决'));
      }
      if(t===2) return this.answer()+note('先看 DeepSeek 第一份，再看 Kimi 第三份。两份各用什么证据判断“普遍”？');
      if(t===3) {
        if(s.trace)return this.traceView(s);
        const j=num(s.focusRow,fs.length),f=fs[j],form=s.form;
        if(s.adding||!f) return title('摘录一条发现')+row(sel('runId','发现来自',form.run||practice,[[practice,'教学构造 · 试填'],...runsAll.map(r=>[r.run_id,(trialRun(r)?'教学构造 · ':'')+r.run_id])]))+
          textBox('finding','发现',form.text||'','根据原文填写',2)+row(sel('match','对应位置',form.err||'',matches)+b('append','加入')+
          (fs.length?b('cancel','取消'):b('send','更新记录')))+status(this.sent||'试填与模型分开统计。归属和解释分歧另记。');
        return row(list('entry','选择发现',j,fs.map((x,i)=>(i+1)+' · '+x.run_id))+b('adding','新增')+b('del','删行'))+
          paper(s,'findingPart',f.finding_text,42)+row(sel('match','对应位置',f.error_id||'',matches)+sel('decision','裁决',f.decision||'',verdicts))+
          field('reason','理由',f.adjudication_note,180)+field('needed','要回的原件',f.source_needed)+
          row(b('send','送 D08、D18')+status(this.sent||'改判或删除后重新送入。'));
      }
      const mode=s.countMode||'report',trial=mode==='practice';
      const top=row(sel('countMode','计数材料',mode,[['report','课前判读'],['mine','我的模型裁决'],['practice','教学构造 · 试填'],['toy','教学构造 · 六次'],['issues','归属与解释']])+b('pool','到 D08'));
      if(mode==='issues'){
        const i=num(s.issue,3),q=V.d15Issues[i];
        return top+row(list('issue','归属',i,V.d15Issues.map(x=>x.id+' · 印 '+x.page)))+
          paper(s,'issuePart',['印 157　引号里的话出自质询还是答辩？请分读两位发言人。','印 159　发言人是在陈述自己的理由，还是先复述反对意见？','印 159　内阁立场与实际答辩人如何区分？按发言先后复查。'][i],76)+note('第十周 D15 · 请另核说话人、转述与语境。')+
          title('此项记 '+fs.filter(f=>f.error_id===q.id).length+' 条，解释分歧 '+fs.filter(f=>f.error_id==='interp').length+' 条')+note('均不计入三处植入。');
      }
      const data=fs.filter(f=>practiceRow(f)===trial);
      const pool=mode==='toy'?L.recallPool(toy):mode==='report'?X.pool(reviewRows(),known()):X.pool(data,[...data.map(f=>f.run_id),...(trial?[]:ids)]);
      const runs=Object.keys(pool.perRun),i=num(s.hitRun,runs.length);
      return top+(!runs.length?title('暂无这类记录')+note('可在裁决页试填，或载入两家回答后逐条判断。'):
        blocks(E.map(k=>[k,runs.filter(id=>pool.perRun[id].hits.includes(k)).length]),runs.length)+
        row(list('hitRun','单次',i,runs)+`单次 ${pool.perRun[runs[i]].hits.length}/3　合并 ${pool.union.length}/3`)+
        note(mode==='report'?'11 月 26 日备课判读。只有 Kimi 第三份查出 E3。条形表示查出的运行数。':'只计判为成立的植入。同一份回答多次指出同一处，只算一次。'));
    }
    act(k,i){
      const s=this.s,fs=s.findings;this.sent='';
      if(k==='traceReply')this.set({showReply:!s.showReply,tracePart:0});
      if(k==='ledger')this.set({trace:null,showReply:false});
      if(k==='err')this.set({err:+i});
      if(k==='locate'||k==='source'){
        const x=toy.implants[num(s.err,3)],parts=U.chunks(M.text(doc),126);
        const at=M.text(doc).indexOf(x.before);let n=0;
        this.set({tab:1,source:k==='locate'?0:num(s.err,3)+1,piece:k==='locate'?Math.max(0,parts.findIndex(q=>(n+=q.length)>at)):0});
      }
      if(k==='adding'||k==='cancel')this.set({adding:k==='adding'});
      if(k==='del'){fs.splice(num(s.focusRow,fs.length),1);this.sent='已删，重送后更新';this.set({focusRow:0,findingPart:0});}
      if(k==='append'){
        const f=s.form,run=f.run||practice;
        if(!f.text?.trim()||run!==practice&&!runList('D2P').some(r=>r.run_id===run)){this.sent='请核运行和摘录';this.render();return;}
        const rec=runList('D2P').find(r=>r.run_id===run),trial=run===practice||trialRun(rec);
        fs.push({run_id:run,practice:trial,system:trial?'教学构造':rec.preset,finding_text:f.text.trim(),
          unit_id:null,error_id:f.err||null,decision:null,adjudication_note:'',source_needed:''});
        this.set({adding:false,focusRow:fs.length-1,form:{},findingPart:0,countMode:trial?'practice':'mine',hitRun:0});
      }
      if(k==='send'){this.sent='已更新 '+X.publish(T.get(),'D07',fs)+' 条';this.set({});}
      if(k==='pool'){
        const target=this.closest('deck-container').querySelector('pool-lab');
        const src=({practice:'practice',mine:'real',toy:'toy'})[s.countMode]||'reviewed';
        const id=this.querySelector('[data-k="hitRun"]')?.selectedOptions[0]?.textContent;
        target.overlay='';
        target.s.src=src;
        const line=Object.keys(target.data().perRun).indexOf(id);
        target.set({tab:line<0?0:1,line:Math.max(0,line),reasonIndex:0,reasonPart:0,group:0,step:0});
        this.jump('D08',k);
      }
    }
    edit(k,v){
      const s=this.s,f=s.findings[num(s.focusRow,s.findings.length)];this.sent='';
      if(k==='finding')s.form.text=v;
      else f[k==='reason'?'adjudication_note':'source_needed']=v;
      this.set({},{redraw:false});
    }
    pick(k,v){
      const s=this.s,f=s.findings[num(s.focusRow,s.findings.length)];this.sent='';
      if(k==='runId')s.form.run=v;
      if(k==='match') {if(!f||s.adding)s.form.err=v;else f.error_id=v||null;}
      if(k==='decision')f.decision=v||null;
      if(k==='source')return this.set({source:+v,piece:0});
      if(k==='entry')return this.set({focusRow:+v,findingPart:0});
      if(k==='countMode')return this.set({countMode:v,hitRun:0});
      if(k==='issue'||k==='hitRun') return this.set({[k]:+v,issuePart:0});
      this.set({});
    }
  }
  register('review-lab',Review);

  class Pool extends Study {
    init(){return {src:'reviewed',show:'union',truth:'implant',grid:null};}
    data(){
      const s=this.s;
      if(s.src==='toy'){
        s.grid??=Object.fromEntries(toy.runs.map(id=>[id,toy.findings.filter(f=>f.run_id===id).map(f=>f.error_id)]));
        return X.pool(L.gridToFindings(s.grid).map(f=>({...f,decision:'成立'})),Object.keys(s.grid));
      }
      if(s.src==='reviewed')return X.pool(reviewRows(),known());
      const trial=s.src==='practice';
      const data=T.get().findings.filter(f=>practiceRow(f)===trial&&String(f.finding_id).startsWith('D07-'));
      return X.pool(data,[...data.map(f=>f.run_id),...(trial?[]:modelIds())]);
    }
    content(s,t){
      if(t===3){
        const m=V.pool,rows=s.truth==='real'?m.spot:m.litvak;
        return row(sel('truth','研究对象',s.truth,[['implant','Litvak · 植入'],['real','SPOT · 真错']])+b('precision',s.precision?'看研究':'精确率'))+
          (s.precision?title('71 ÷ 512 能当精确率吗？')+paper(s,'precisionPart',m.precision,106):
            pair(title('Litvak 2026')+'最好单项 71/100，合并 93/100。',title('SPOT 2025')+'召回率 21.1%，精确率 6.1%。')+
            note(h(m.truth[s.truth]))+row(list('metric','研究报告值',num(s.metric,rows.length),rows.map(x=>x[0]))+
             '<b>'+h(rows[num(s.metric,rows.length)][1])+'</b>'))+note('研究样本不同，不作排名。未载入许可待核的逐条数据。');
      }
      const r=this.data(),ids=Object.keys(r.perRun),editable=s.src==='toy';
      const head=row(sel('src','数据来源',s.src,[['reviewed','六份备课判读'],['toy','教学构造 · 试算'],['real','D07 模型登记'],['practice','D07 试填']])+
        (editable?b('reset','重置试算')+b('e3','A-3 加 E3'):b('review','回 D07')));
      if(!ids.length)return head+title('暂无记录')+note('在 D07 逐条裁决后送入记录。教学试填另列。');
      const index=num(s.step,ids.length),id=ids[num(s.line,ids.length)];
      const summary=title('合并 '+r.union.length+'/3　'+(E.filter(k=>r.union.includes(k)).join('、')||'无'));
      if(t===2){
        const curve=r.greedy,point=curve[index],dx=288/ids.length;
        const points=curve.map((p,i)=>[18+dx*(i+1),114-96*p.recall]);
        return head+`<svg viewBox="0 0 324 136" class="st-curve" role="img" aria-label="逐步合并的召回率">
          <path d="M18 18H306M18 50H306M18 82H306M18 114H306" fill="none" stroke="#b7c9c4"/>
          <polyline points="18,114 ${points.map(x=>x.join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="2.4"/>
          ${[0,1,2,3].map(j=>`<text x="2" y="${118-j*32}">${j}</text>`).join('')}
          ${points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i===index?5:3}" fill="${i===index?'#b95524':'currentColor'}"/>${ids.length<=12?'<text x="'+x+'" y="131" text-anchor="middle">'+(i+1)+'</text>':''}`).join('')}</svg>`+
          row(list('step','合并步数',index,curve.map((p,i)=>(i+1)+' · '+p.run))+
            '<b>新增 '+(point.added.join('、')||'0')+'　累计 '+Math.round(3*point.recall)+'/3</b>')+
          note('纵轴为累计查出数。每步加入能多查出最多新错误的那份。曲线变平，表示没有新增。');
      }
      if(t===1) {
        const rows=T.get().findings.filter(f=>practiceRow(f)===(s.src==='practice')&&f.run_id===id&&String(f.finding_id).startsWith('D07-'));
        const q=rows[num(s.reasonIndex,rows.length)];
        return head+summary+row(list('line','选一次运行',ids.indexOf(id),ids))+
          pair(title('本次 '+r.perRun[id].hits.length+'/3')+(r.perRun[id].hits.join('、')||'无'),
            title('其余各次合并')+(E.filter(k=>ids.some(x=>x!==id&&r.perRun[x].hits.includes(k))).join('、')||'无'))+
          (s.src==='reviewed'||editable?note('取并集，分母仍是三处植入。两份查出相同集合，再加一份没有增益。'):
            q?row(list('reasonIndex','逐条看',num(s.reasonIndex,rows.length),rows.map((f,i)=>(i+1)+' · '+(f.error_id||'未归类'))))+
              paper(s,'reasonPart',q.finding_text+'　'+(q.decision||'未定')+'　'+(q.adjudication_note||'未填理由'),52):note('这次没有登记。'));
      }
      const single=s.show==='single',start=Math.floor(num(s.group,Math.ceil(ids.length/6)))*6;
      return head+`<div class="st-grid"><b>运行</b><b>E1</b><b>E2</b><b>E3</b><b>${single?'查出率':'查出数'}</b>`+
        ids.slice(start,start+6).map(id=>{
          const hits=r.perRun[id].hits;
          return '<span>'+h(id.replace(/^D2P_/,'').replace('_',' '))+'</span>'+E.map((k,i)=>
            editable?b('cell:'+id+':'+i,hits.includes(k)?'✓':'·',hits.includes(k),`aria-label="${h(id)} ${k}" aria-pressed="${hits.includes(k)}"`):
            '<span class="'+(hits.includes(k)?'yes':'')+'">'+(hits.includes(k)?'●':'—')+'</span>').join('')+
            '<b>'+hits.length+(single?'/3':'')+'</b>';
        }).join('')+'</div>'+pages('group',start/6,Math.ceil(ids.length/6))+
        row(b('display',single?'看合并':'看单次')+summary)+note('E1 发言对象　E2 院别　E3 限定。'+(editable?'点一格重新计算。':s.src==='reviewed'?'据课前六份判读，原答须另载。':'仅计登记为成立的植入。'));
    }
    pick(k,v){this.set({[k]:['truth','src'].includes(k)?v:+v,...(k==='src'?{step:0,group:0,line:0}:{}),...(k==='truth'?{metric:0}:{}),...(k==='line'?{reasonIndex:0}:{}),reasonPart:0});}
    act(k,i,n){
      const s=this.s;
      if(k==='review'){
        const data=this.data(),ids=Object.keys(data.perRun);
        const id=s.tab===2?data.greedy[num(s.step,ids.length)]?.run:ids[num(s.line,ids.length)];
        const index=s.tab===1?num(s.reasonIndex,T.get().findings.filter(f=>practiceRow(f)===(s.src==='practice')&&
          f.run_id===id&&String(f.finding_id).startsWith('D07-')).length):0;
        traceReview(this,k,{id:id||'',src:s.src,index});
      }
      if(k==='display')this.set({show:s.show==='union'?'single':'union'});
      if(k==='precision')this.set({precision:!s.precision});
      if(k==='reset')this.set({grid:null});
      if(k==='cell'||k==='e3'){
        const id=i||'A-3',err=E[n??2],hits=s.grid[id];
        s.grid[id]=hits.includes(err)?(k==='cell'?hits.filter(x=>x!==err):hits):hits.concat(err);
        this.set({});
      }
    }
  }
  register('pool-lab',Pool);

  function readSource(s,q,passage) {
    if(q.srcStart==null)return paper(s,'sourcePart',passage,106);
    const parts=U.chunks(passage,106),i=num(s.sourcePart,parts.length);
    const offset=parts.slice(0,i).join('').length,part=parts[i];
    const a=Math.max(0,q.srcStart-offset),b=Math.min(part.length,q.srcEnd-offset);
    const body=a<b?h(part.slice(0,a))+'<mark>'+h(part.slice(a,b))+'</mark>'+h(part.slice(b)):h(part);
    return '<p class="wr-copy">'+body+'</p>'+pages('sourcePart',i,parts.length);
  }
  class Pipeline extends Study {
    init(){return {src:'jia',implants:[],ran:false,own:'',ownSrc:'',form:{cat:'归属'},saved:[]};}
    connectedCallback(){
      super.connectedCallback();
      this.onpointerdown=e=>{if(e.target.closest('[data-k="take"],[data-act="take"]'))e.preventDefault();};
      L.parseDocx(M.docx('jia_draft.docx')).then(d=>{this.docx=d;this.render();})
        .catch(()=>{this.invalid=true;this.render();});
    }
    base(){
      const s=this.s;
      if(s.src==='jia')return this.docx?.paragraphs.slice(1).map(p=>p.text).join('\n')||'';
      return s.src==='li'?M.text(doc):s.own;
    }
    options(){
      const s=this.s;
      if(s.src==='li')return {roster:V.roster,cites:V.liCites,entries:Object.fromEntries(['d15-A','d15-B','d15-C']
        .map(id=>[id,{text:M.text(id),house:V.houses[id]}]))};
      const mao=[M.text('mao-history'),M.text('mao-conclusion')];
      return s.src==='jia'?{source:mao.every(x=>x.trim())?mao.join('\n'):'',foot:this.docx}:{source:s.ownSrc};
    }
    content(s,t){
      const base=this.base(),li=s.src==='li',own=s.src==='own',f=s.form;
      const head=row(sel('src','核对材料',s.src,[['jia','甲稿 · 教学构造'],['li','刊本 · 印 156–159'],['own','自填一段']])+
        b('check','运行规则')+(s.implants.length?b('clear','撤销植入'):''));
      if(!t) return head+(own?pair(textBox('own','论文段落',s.own,'引文用双引号',3),textBox('ownSrc','所引原文',s.ownSrc,'可标〔原刊第8页〕',3)):
        paper(s,'body',base||(this.invalid?'甲稿解析失败，可换自填。':'未取得正文。'),116))+
        note(li?'论文用中译，只核会议录 A、B、C 的人名与院别。人名按异写表对应。':'引内忽略空白和标点，单字也核。引外查连续重合至少十二字。'+(own?'请同时给出原文。':'另查 Word 脚注。'));
      if(t===4)return head+pair(title('本页 · 规则')+'换发言对象可能触发人名提示。删掉“少数”，人名和院别都没变。',title('D07 · 六份课前回答')+'三处固定改动中，只有一份指出限定被删。自选改动没有这组回放。')+
        row(b('demoReview','看 D07 裁决')+note('本机已载 D2P 回答 '+runList('D2P').length+' 份。'));
      if(!base.trim())return head+note('请先到材料页填入论文段落。');
      if(t===2) return head+paper(s,'piece',base,62)+row(b('take','取选中文字')+
          sel('cat','改动类型',f.cat||'归属',V.implantTypes.map(([k])=>[k,k])))+
        field('before','原文片段',f.before,160)+field('after','改为',f.after,160)+row(b('append','植入副本')+
          (own?'':b('demo:1','示范一')+b('demo:2','示范一＋二')))+status(this.sent||'须唯一定位。示范会替换当前植入。');
      const edit=X.apply(base,s.implants);
      if(!s.ran)return head+note('请运行规则。');
      const r=X.check(base,s.implants,this.options());
      const missing=r.need?note('缺少'+h(r.need)+'，无法核。'+(s.src==='jia'?'脚注仍可检查。':'')):'';
      if(t===3){
        if(!edit.list.length)return head+title('尚无植入')+row(b('to:2','到副本植入'));
        const i=num(s.test,r.list.length),x=r.list[i],hits=r.spans.filter(x=>x.hit).length;
        return head+row(list('test','植入编号',i,r.list.map(x=>x.error_id+' · '+x.category))+
          '<b>规则查出率 '+(r.need||!r.spans.length?'—':hits+'/'+r.spans.length)+'</b>')+
          pair(title('原文')+paper(s,'beforePart',x.before,46),title('改后')+paper(s,'afterPart',x.after||'〔删去〕',46))+
          title(x.reason?h(x.reason)+'，不计入':r.need?'无法核':x.hit?'此处新增提示':'此处没有新增提示')+missing+
          note('只计成功植入的位置。新增提示还需回原句核对。')+row(b('to:1','核提示')+b('to:2','再植入'));
      }
      if(!r.rows.length)return head+missing+title(r.need?'原文不足，不能判为无误':'未见规则提示')+
        note(li?'比对 '+r.checked+' 个句子与注释来源的组合。规则无法确定某人是否赞同自己转述的意见。':'规则不能判断转述是否说满。');
      const i=num(s.result,r.rows.length),q=r.rows[i],source=q.entry?M.text(q.entry):this.options().source;
      const count=label=>r.rows.filter(x=>x.label===label).length;
      const sums=li?'已核 '+r.checked+' 组人名、院别与引用位置':
        (r.need?'':'引内相同 '+count('引号内相同')+' · 未全同 '+count('引号内未全同')+' · 引外 '+count('引号外重合')+' · ')+
        '注释提示 '+count('注释体例');
      const passage=q.label==='注释体例'?q.text:q.around||source||q.text;
      return head+missing+note(sums)+row(list('result','逐条核对',i,r.rows.map((x,i)=>(i+1)+' · '+x.label))+
        b('read',s.read?'回提示':'查原文'))+
        (s.read?readSource(s,q,passage):
          pair(title(h(q.where))+paper(s,'matchPart',q.text,58),title(q.fresh?'植入后新增':'检查结果')+h(q.why)))+
        note(li?'原文按会议录发言号查。人名出现，不表示此人说过这句话。':'重合提示不直接判为暗袭。未全同也可能是节录不够。');
    }
    act(k,i){
      const s=this.s,f=s.form;this.sent='';
      const reset={ran:true,read:false,sourcePart:0,result:0,matchPart:0,beforePart:0,afterPart:0};
      if(k==='check')this.set({...reset,tab:1});
      if(k==='take'){
        const sel=window.getSelection(),p=this.querySelector('.wr-copy');
        if(sel?.toString()&&p.contains(sel.anchorNode)&&p.contains(sel.focusNode))f.before=sel.toString();
        else this.sent='请在上方正文中选择文字，也可直接填写。';
        this.set({});
      }
      if(k==='demo')this.set({...reset,implants:clone(V.implantDemos[s.src==='li'?'li':'jia'].slice(0,+i)),test:+i-1,tab:3});
      if(k==='append'){
        if(!f.before?.trim()||(!f.after&&f.cat!=='遗漏')){this.sent='请填原文片段和改后文字。';this.render();return;}
        const entry={error_id:'U'+(s.implants.length+1),before:f.before,after:f.after||'',category:f.cat||'归属'};
        const candidate=X.apply(this.base(),s.implants.concat(entry)).list.at(-1);
        if(candidate.reason){this.sent=candidate.reason+'，未植入';this.render();return;}
        this.set({...reset,tab:3,test:s.implants.length,implants:s.implants.concat(entry),form:{cat:f.cat}});
      }
      if(k==='clear')this.set({...reset,implants:[],test:0});
      if(k==='read'){
        const r=X.check(this.base(),s.implants,this.options()),q=r.rows[num(s.result,r.rows.length)];
        const src=q.entry?M.text(q.entry):this.options().source;
        const at=q.srcStart??0;let n=0;
        const part=at>0&&!q.around?U.chunks(src,106).findIndex(z=>(n+=z.length)>at):0;
        this.set({read:!s.read,sourcePart:Math.max(0,part)});
      }
      if(k==='demoReview')traceReview(this,k,{id:'D2P_kimi_3',src:'reviewed',index:0});
    }
    edit(k,v){
      const s=this.s;
      if(k==='own'||k==='ownSrc'){s[k]=v;s.ran=false;}else s.form[k]=v;
      this.set({},{redraw:false});
    }
    pick(k,v){
      const s=this.s;
      if(k==='src'){
        const saved=s.saved.filter(x=>x.src!==s.src).concat({src:s.src,implants:s.implants,form:s.form,ran:s.ran});
        const data=saved.find(x=>x.src===v)||{src:v,implants:[],form:{cat:'归属'},ran:false};
        this.set({...data,saved,body:0,piece:0,result:0,read:false,test:0,matchPart:0,beforePart:0,afterPart:0});
      }
      if(k==='cat'){s.form.cat=v;this.set({});}
      if(k==='test'||k==='result')this.set({[k]:+v,matchPart:0,read:false,beforePart:0,afterPart:0});
    }
  }
  register('pipeline-lab',Pipeline);
})();
