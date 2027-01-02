/* 候选，未经教师确认。第二节的读证操作仅存于当前放映页。 */
(() => {
  'use strict';
  const W=window.W14, D=W.D, {esc}=window.Deck;
  const {controls,menu,note,pair,rule,group,pager,ja,folder,card}=W.opening.ui;
  const L=D.S2L, X=D.S2X, claims=D.S2.claims, evidence=D.S3.evidence;
  const tabs={
    D03L:{home:'召回',matrix:'矩阵',point:'笔记',book:'版本',gap:'缺口',s6:'返工'},
    D03X:{home:'转引',source:'候选发言',debate:'判断边界'},
    D04:{home:'分组',detail:'核归属',length:'超长比例'},
    D05:{home:'两次识读',locate:'回原页',edit:'课堂修订'},
    D06:{home:'试分栏',trail:'查证据',list:'看各栏'}
  };
  const docs=[
    ['召回率','已知应找的文献中，这次找到了多少？','D03L','2.1 · 回看第三讲','先定分母，再看命中。本次以十篇已知文献检验三库查询。','一篇在两个库都检到，也只算一篇。已知清单不能代表所有相关研究。'],
    ['原子主张','把一句话拆成能分别核对的最小判断。','D03X','2.1 · 回看第十讲','把发言者、时间、所说的话和限定条件分开查。','引号内的字相同，还要核对说话的人。缺少一段发言时，先说明材料缺口。'],
    ['证据链','从正文主张沿处理记录、版本和位置查回原页。','D05','2.4','记录每一步用的是哪一版，哪些字由谁改过，在哪里可以复查。','保留系统文本和第二识读，再写人工修订。能够找到出处，还要问原话能支持多宽的判断。'],
    ['材料用途','写清这份材料在论证里承担什么任务。','D06','2.2','线索可以引导查书，背景帮助理解语境，间接证据与直接引文各有核查要求。','只读过转述就要交代转引关系。改作直引前，先找原书，核原话、版本和页码。']
  ];
  const termOf={D03L:0,D03X:1,D04:1,D05:2,D06:3};
  const initial=id=>({id,k:['D05','D06'].includes(id)?3:2,view:'home',dir:0,file:0,run:0,term:termOf[id],brief:-1,
    rec:'07',ax:'A1',rel:'',book:'05',line:0,gap:0,foot:0,part:0,
    outcome:'',event:'',case:'C001',period:'P2',think:'all',claim:'',edits:{},
    cat:'',ocr:'E001',draft:{},use:{},lic:{},eid:'E001',bin:0,idx:0});
  const title=t=>`<h2>${t}</h2>`;
  const label=t=>`<div class="eyebrow">${t}</div>`;
  const small=t=>`<p class="fine">${t}</p>`;
  const chips=(s,key,values)=>group(controls(key,values,s[key]));
  const pick=(s,key,arr,name)=>`<label>${name} ${menu(key,arr,s[key],name)}</label>`;
  const opt=values=>values.map(v=>[v,v]);
  const tool=(...content)=>`<div class="tools">${content.join('')}</div>`;
  const btn=(key,v,label)=>`<button data-do="${key}" data-v="${esc(v)}">${esc(label)}</button>`;
  const url=(u,t)=>u?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t} ↗</a>`:'';
  const bar=(name,x,n)=>`<div class="rbar"><span>${esc(name)}</span><i><b style="width:${n?100*x/n:0}%"></b></i><strong>${x}</strong></div>`;
  const bars=(a,f)=>Object.entries(W.count(a,f)).map(([k,v])=>bar(k,v,a.length)).join('');
  const pageText=(s,text,limit=105)=>{
    const chars=Array.from(text||''), parts=[];
    while(chars.length>limit){
      let end=limit;
      while(end>limit/2&&!/[。，、？！；,; ]/.test(chars[end-1]))end--;
      parts.push(chars.splice(0,end>limit/2?end:limit).join(''));
    }
    parts.push(chars.join(''));
    const count=parts.length;
    const i=Math.min(s.part,Math.max(0,count-1));
    return `<p class="excerpt">${esc(parts[i])}</p>`+
      (count>1?pager({part:i},'part',count,'段'):'');
  };
  function loadBox(){
    return `<label class="load">整周课堂包 <input type="file" aria-label="导入课堂包" accept=".json" data-w14-pack="D03L"></label>`+
      note((W.pack?'已载入，仅存内存。':'未载入，短引和综述正文限本机。')+
        (W.packPid==='D03L'&&!W.packOK&&W.packMsg?'导入失败，请核整周包格式。原记录保留。':''));
  }
  const studies=s=>L.rows.filter(r=>!s.rel||s.rel===r.relation);
  function books(s){
    if(!L)return title('缺少既有研究记录');
    if(s.view==='home'){
      const rec=L.recall;
      if(!rec?.length)return title('没有召回记录，先核查询清单');
      const n=rec.filter(r=>r.found).length, r=rec.find(x=>x.id===s.rec)??rec[0];
      const system={jstage:'J-STAGE',cinii:'CiNii Research',ndl:'NDL'};
      const grid=rec.map(row=>`<button class="${row.found?'hit':''}" data-do="rec" data-v="${row.id}" aria-pressed="${row===r}">${row.id}${row.found?' ✓':''}</button>`).join('');
      return pair(label('S1　已知文献 · 选编号查查询记录')+title(`<strong>${n}</strong> / ${rec.length} 篇检到`)+
        `<div class="rgrid">${grid}</div>`+note(`NDL、J-STAGE、CiNii Research 共去重得 ${L.table_n} 条，随页附表 ${L.table.length} 条。`),
        label(`${r.id}　${esc(r.lang)}　${r.found?'检到':'本次未检到'}`)+`<h3>${esc(r.title)}</h3>`+
        (r.found?r.queries.map(q=>rule(esc(q),esc(r.systems.map(x=>system[x]||x).join('、')))+note(esc(L.plan.find(x=>x.id===q)?.keywords))).join(''):
          '<p>回查题录及检索条件。本次三库未检到的中文文献，另由作者登记。</p>')+
        note('十组笔记另计，未收 02，06 有日、英两版。'));
    }
    if(s.view==='gap')return pair(title('笔记里还缺哪一环？')+note('A 端根据这十组笔记提出的追问，仍要扩大检索、回读原文。')+
      pager(s,'gap',L.gaps.length,'项'),pageText(s,L.gaps[s.gap],130)+note('课堂选做 · 参照讲义 2.1 的戊戌各说，选两行写明接受哪一点，还要追问哪一步。'));
    if(s.view==='s6'){
      const a=L.s6;
      if(!a)return title('未附 S6 返工记录');
      const notes=Object.entries(a.notes), prose=W.pack?.lit_s6||[];
      const items=notes.concat(prose.map((v,i)=>['正文 '+(i+1),v]));
      const i=Math.min(items.length-1,s.foot), [n,t]=items[i];
      return pair(label('S6　补回丢失的研究综述')+title('两段综述，九条新注')+
        note(`B 端核 ${a.b_items} 处，${a.b_issues} 处有意见。A 端采纳 ${a.a_decisions.采纳} 处，宿主清理 ${a.host_fixes} 处，写入 v5。后续修订至 v8。`)+
        note('要点所在页和全文起止页，各自回答什么问题？福井一注据检索题录补刊名卷号。'),
        label(i<notes.length?'v5 · 新注 '+n:esc(n))+pageText(s,t,120)+pager({foot:i},'foot',items.length,'项')+loadBox());
    }
    const a=L.axes.find(x=>s.ax===x.id), rows=studies(s), r=rows.find(x=>x.id===s.book)??rows[0];
    if(!r)return title('无对应笔记，请重选关系')+btn('rel','','全部关系');
    const n=L.notes[r.id], c=L.check.find(x=>x.id===r.id);
    const rowNav=pick(s,'book',rows.map(x=>[x.id,x.id]),'笔记')+label(esc(r.who));
    if(s.view==='matrix'){
      const total=rows.filter(x=>x.cells[s.ax]).length;
      return pair(tool(pick(s,'ax',L.axes.map(x=>[x.id,x.id]),'问题'),pick(s,'rel',[['','全部'],...opt([...new Set(L.rows.map(x=>x.relation))])],'关系'))+
        `<h3>${esc(a.name)}</h3>`+small(esc(a.desc))+
        `<div class="rgrid">${rows.map(x=>`<button data-do="book" data-v="${x.id}" aria-pressed="${r===x}">${x.id}${x.cells[s.ax]?' ●':''}</button>`).join('')}</div>`+
        note(`● 有记录 ${total} / ${rows.length} 组。空格只表示本格未填。`),
        label(esc(r.id+'　'+r.who))+pageText(s,r.cells[s.ax]||'这组笔记在本问题下没有记录。')+
        note(esc(r.relation+' · '+r.relation_note)));
    }
    if(s.view==='book')return pair(rowNav+pageText(s,Object.values(n.bib).filter(Boolean).join('，')+'。'+n.version,112),
      label('矩阵所据版本')+`<p>${esc(r.version)}</p>`+note(esc(r.usable)));
    const p=n.points[s.line], q=W.pack?.lit_quotes?.[r.id]?.[s.line]?.quote;
    const totals=c?['所标页','他页','未见'].map(k=>bar(k,c[k],c.points)).join(''):'缺核对表';
    // 有逐条短引时，整组结果收为一行，留下对读和续读的位置。
    const summary=q&&c?note(`整组 · 所标页 ${c.所标页}，他页 ${c.他页}，未见 ${c.未见}`):
      totals+note('上列统计整组短引。题录与版本另见“版本”。');
    return pair(rowNav+note(esc(n.question))+summary,
      label(`笔记页序 ${p.page}　印页 ${esc(p.printed_page||'未标')} · ${esc(p.kind)}`)+
      `<p>${esc(p.point)}</p>`+pager(s,'line',n.points.length,'条')+
      (q?pageText(s,'短引 · '+q,48):note(W.pack?'本条未附短引。':'原文短引仅限本机，可在“返工”导入课堂包。')));
  }

  const cases=s=>X.rows.filter(r=>(!s.outcome||r.verdict===s.outcome)&&(!s.event||X.events[s.event]?.includes(r.claim_id)));
  function cross(s){
    if(!X)return title('缺少转引核对记录');
    const rows=cases(s), r=rows.find(x=>x.claim_id===s.case)??rows[0];
    const choices=tool(pick(s,'outcome',[['','全部'],...opt([...new Set(X.rows.map(x=>x.verdict))])],'终判'),
      pick(s,'event',[['','全部'],...opt(Object.keys(X.events))],'事件'));
    if(!r)return pair(choices+title('两项条件没有交集'),'<p>本表中没有同时符合的主张。</p>'+btn('clear','','撤销筛选'));
    const original=r.verdict_first||r.verdict, text=W.pack?.xc_rows?.[r.claim_id];
    const source=r.cands.find(x=>x.url===r.source_url);
    const heading=label(esc([r.claim_id,r.date,r.who||'人名待查'].join('　')))+
      `<h3>${esc(original)}　→　<span class="accent">${esc(r.verdict)}</span></h3>`;
    const selection=choices+chips(s,'case',rows.map(x=>[x.claim_id,x.claim_id]));
    if(s.view==='source')return selection+pair(heading+
      (text?pageText(s,text.study+' · '+text.claim,60):note('研究出处与转述限课堂包，见前页“返工”。'))+
      note(`B 端判为${esc(r.verdict_b)} ${esc(r.error_type)}。${esc(r.a_reason)}`),
      label('候选 · 核对日期与发言者')+r.cands.map(c=>rule(c.date+' '+esc(c.who),url(c.url,c===source?'依据句':'原发言'))).join('')+
      note('候选范围见“判断边界”。'));
    if(s.view==='debate')return pair(title('原句找到了，还缺什么？')+bars(X.rows,x=>x.verdict)+
      note(`从 ${X.n_points} 个要点抽出 ${X.rows.length} 条。图为全部终判。`)+note(esc(X.scope)),
      `<h3>A 端初次采纳 ${X.rows.filter(x=>x.a_decision==='采纳').length} 条，重裁改判 ${X.rows.filter(x=>x.verdict_first!==x.verdict).length} 条</h3>
      <p>C001 缺本人的发言，不能据此认定归属错误。C006 的候选只截取 380 字，须回看整段。</p>`+
      note('讨论 · 查依据能检查已经写出的话。要发现漏掉的限定，还得通读原文。复核过程见 D13S。'));
    return selection+pair(heading+`<p>${esc(r.final_reason||r.a_reason)}</p>`+note(`筛得 ${rows.length} / ${X.rows.length} 条。箭头左为 A 端原判，右为重裁。`),
      label(`依据句 · ${esc(r.evidence_check)}`)+`<blockquote>${ja(r.evidence)}</blockquote>`+
      note(esc(source?source.date+' '+source.who:'发言者待核')+'　'+url(r.source_url,'原发言')));
  }
  const periods=['1946','1947—2004','2005—2011','2012—2016','2017—2020','2021—2025','2026'];
  const subset=s=>claims.filter(c=>c.batch.startsWith(s.period)&&(s.think==='all'||c.thinking===s.think));
  const attribution=(s,c)=>s.edits[c.claim_id]||c.attribution;
  function speech(s){
    const rows=subset(s), r=rows.find(x=>x.claim_id===s.claim)??rows[0];
    const filters=tool(pick(s,'period',periods.map((v,i)=>['P'+(i+1),v]),'时段'),
      pick(s,'think',[['all','全部'],['on','开'],['off','关']],'思考'));
    if(s.view==='length'){
      const ratio=(v,name)=>{
        const list=claims.filter(c=>c.thinking===v);
        const long=list.filter(c=>Array.from(c.b_quote??c.quote).length>60).length;
        return label('思考'+name+' · 全时段')+title(`<strong>${list.length?(100*long/list.length).toFixed(1)+'%':'—'}</strong>`)+
          bar('超过 60 字',long,list.length)+note(`${long} / ${list.length} 条原短引`);
      };
      return pair(ratio('on','开'),ratio('off','关'))+
        note('读证职能拆出主张，A 端复核并改短。分母为各组全部原短引。时段构成不一，不能由此断定开关的因果作用。');
    }
    if(!r)return pair(filters+title('本组没有主张'),'<p>关闭思考的批次见 1947—2004、2005—2011 和 2026 年。</p>'+btn('think','all','看本时段全部'));
    if(s.view==='home')return filters+pair(
      title(`本组 <strong>${rows.length}</strong> 条`)+bars(rows,c=>c.quote_check)+
      note(`全表逐字一致 ${claims.filter(c=>c.quote_check==='逐字一致').length} / ${claims.length} 条。短引相合还要核归属。`),
      label('本组归属 · 含课堂试改')+bars(rows,c=>attribution(s,c))+
      btn('view','detail','去核归属 →'));
    const name=attribution(s,r);
    return filters+pair(pick({...s,claim:r.claim_id},'claim',rows.map(c=>[c.claim_id,c.claim_id]),'主张')+
      label(esc(r.date+'　'+r.speaker))+
      `<blockquote>${ja(r.quote)}</blockquote>`+note(esc(r.meeting)+'　'+(url(r.speechURL,'原发言')||'无发言链接')+'　'+esc(r.quote_check)),
      label('主张概括 · '+esc(r.a_verdict))+`<p>${esc(r.claim)}</p>`+
      pick({attr:name},'attr',opt([...new Set(claims.map(x=>x.attribution))]),'归属')+
      rule('本组此类',rows.filter(c=>attribution(s,c)===name).length+' / '+rows.length)+
      note((s.edits[r.claim_id]?'待回原页 · 原归属为'+esc(r.attribution):'尚未试改')+(r.usable?'':' · 原记录不采'))+
      (s.edits[r.claim_id]?btn('undo','','还原归属'):''));
  }
  // 最长公共子序列对齐。对原句中删除的字和新加入的字分别着色。
  function align(before,after){
    const a=Array.from(before), b=Array.from(after);
    const grid=Array.from({length:a.length+1},()=>new Uint16Array(b.length+1));
    for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)
      grid[i][j]=a[i]===b[j]?1+grid[i+1][j+1]:Math.max(grid[i+1][j],grid[i][j+1]);
    let i=0,j=0,old='',now='';
    while(i<a.length||j<b.length){
      if(a[i]===b[j]){old+=esc(a[i++]);now+=esc(b[j++]);}
      else if(i<a.length&&(j===b.length||grid[i+1][j]>=grid[i][j+1]))old+='<mark>'+esc(a[i++])+'</mark>';
      else now+='<mark>'+esc(b[j++])+'</mark>';
    }
    return {old,now};
  }

  const imperial=evidence.filter(e=>e.系统==='帝国議会会議録');
  const readings=new Map((D.S3O||[]).map(x=>[x.证据号,x]));
  const category=e=>readings.get(e.证据号)?.类别||'未核';
  const matching=s=>imperial.filter(e=>!s.cat||category(e)===s.cat);
  function scan(s){
    const rows=matching(s), e=rows.find(x=>x.证据号===s.ocr)??rows[0];
    if(!e)return title('没有对应的识读记录')+btn('cat','','重选');
    const o=readings.get(e.证据号), img=o?.原图, other=o?.第二识读;
    const page=img?.pages?.[img.found_on_page-1];
    const edit=s.view==='edit';
    const place=label(esc(e.日期+'　'+e.发言者)+(edit?' · 系统识读':''))+note('整号 PDF 页序 '+(page??'待核')+'　'+url(e.画像链接,'画像入口')+'　'+url(e.发言链接,'系统文本'));
    const top=tool(pick(s,'cat',[['','全部 '+imperial.length],...Object.entries(W.count(imperial,category)).map(([k,v])=>[k,k.split('（')[0]+' '+v])],'类别'),
      pick(s,'ocr',opt(rows.map(e=>e.证据号)),'证据'));
    if(s.view==='locate')return top+pair(place+`<h3>${ja(e.会议)}</h3>`+
      note(`画像链接末段 ${esc(e.画像链接?.split('/').pop())}。核读范围为整号 PDF 页序 ${img?.pages.join('、')||'待核'}，定位在其中第 ${img?.found_on_page??'？'} 页。勿作原刊页码。`),
      label('Kimi 第二识读 · 自评'+esc(other?.confidence||'待核'))+
      `<p>${ja(other?.notes||'未附说明')}</p>`+note('识读记录来自课前插件运行。原页留在本机，引用前由作者逐字核图。'));
    const raw=s.draft[s.ocr]??e.短引, empty=!raw.trim();
    const changed=edit&&!empty&&raw!==e.短引;
    const target=edit?(empty?'':raw):(other?.text||'');
    const diff=align(e.短引,target||e.短引);
    return top+pair(place+(edit?'':label('原始识读 · '+esc(e.所据层次)))+
      `<blockquote lang="ja">${diff.old}</blockquote>`+note(esc(category(e).replace('（待作者目验）',''))+' · '+esc(o?.修订.status||e.OCR核对)),
      (edit?`<label>试改一处，按回车或移焦比较<input aria-label="课堂修订" lang="ja" maxlength="120" data-edit value="${esc(raw)}"></label>`:
        label('第二识读 · Kimi'))+
      `<blockquote lang="ja">${target?diff.now:edit?'空白不作修订':'未读出'}</blockquote>`+
      (edit?tool(note(changed?'人工修订（课堂）':'沿用系统识读'),btn('reset','','还原短引')):
        note('标黄处为两份识读中不同的字。先回原页，再决定是否修订。')));
  }
  const licenses=['官方公开文本','受限','未刊'], bins=['公开包','本机包','未入包'];
  const kind=(s,e)=>s.use[e.证据号]||e.用途;
  const where=(s,e)=>licenses.indexOf(s.lic[e.证据号]||e.许可.split('（')[0]);
  function ledger(s){
    const e=evidence.find(x=>x.证据号===s.eid), dest=where(s,e);
    const groups=bins.map((_,i)=>evidence.filter(x=>where(s,x)===i));
    const n=evidence.filter(x=>kind(s,x)==='直引').length;
    const nav=pick(s,'eid',opt(evidence.map(x=>x.证据号)),'证据');
    const item=x=>label(esc(x.日期+'　'+x.发言者))+`<blockquote>${ja(x.短引)}</blockquote>`+
      note(esc(x.会议)+'　'+url(x.发言链接,'发言')+' '+url(x.画像链接,'画像'));
    if(s.view==='list'){
      const list=groups[s.bin];
      return pair(title('试分栏 · '+evidence.length+' 条')+chips(s,'bin',bins.map((k,i)=>[i,k+' '+groups[i].length]))+
        note('选一栏逐条核对。公开包仍待 A14-04，试算不改材料包原表。'),
        list.length?label(esc(list[s.idx].证据号+'　'+kind(s,list[s.idx])))+item(list[s.idx])+pager(s,'idx',list.length):title('本栏暂时为空'));
    }
    if(s.view==='trail')return pair(nav+item(e),label('原表 · A 端代选')+
      rule('主张号',esc(e.主张号))+rule('所据层次',esc(e.所据层次))+rule('用途',esc(e.用途))+rule('核对',esc(e.OCR核对))+note(esc(e.许可)));
    return pair(tool(nav,pick({use:kind(s,e)},'use',opt(['直引','间接']),'用途'))+
      label(esc(e.日期+'　'+e.发言者))+`<blockquote>${ja(e.短引)}</blockquote>`+
      note(kind(s,e)==='直引'?'直引须回原页逐字核对，注明所据版本及位置。':'间接使用须核原意、归属与限定，交代转述关系。')+
      note(`试算 · 直引 ${n}，间接 ${evidence.length-n}。原用途为${e.用途}。`),
      tool(pick({lic:licenses[dest]},'lic',opt(licenses),'许可'),btn('revert','','还原本条'))+
      `<div class="rbins">${bins.map((name,i)=>`<div class="${i===dest?'active':''}">${name}<strong>${groups[i].length}</strong><b>${i===dest?s.eid:'　'}</b></div>`).join('')}</div>`+
      note('会议录再利用范围待 A14-04。课堂分栏不授予转载权，也不改材料包原表。'));
  }
  function record(s){
    const tests={
      D03L:r=>r.actor?.id==='course.lit-read'||r.action?.startsWith('tool:lit.')||(['S1','S2'].includes(r.station)&&r.action==='call_model'&&r.seq>1250),
      D03X:r=>r.actor?.id==='course.cross-check'||(r.station==='S2'&&r.action==='call_model'&&r.seq>=1430),
      D04:r=>r.station==='S2'&&r.action==='call_model',
      D05:r=>r.actor?.id==='course.ocr-check'||r.action?.startsWith('tool:teikoku.pdf')||r.model&&/course\.ocr-check/.test(JSON.stringify(r.outputs||'')),
      D06:r=>r.station==='S3'
    };
    const rows=D.runs.filter(tests[s.id]).reverse(), r=rows[s.run];
    if(!r)return title('未附运行记录');
    return pair(label('按站与动作选录 · 由近及远')+title('运行 #'+r.seq)+
      rule('站号',esc(r.station))+rule('动作',esc(r.action))+rule('结果',esc(r.result)),
      label(esc([r.actor?.id,r.actor?.slot].filter(Boolean).join(' / ')))+
      `<p>${esc(r.model?.returned||r.model?.requested||'未列模型')}</p>`+
      note(esc(r.reasons?.join('，')))+pager(s,'run',rows.length));
  }

  function glossary(s){
    const [name,brief,first,where,full,example]=docs[s.term];
    return chips(s,'term',docs.map(([t],i)=>[i,t]))+
      pair(label('讲义 '+where)+title(name)+`<p>${brief}</p>`+note(full),
        label('回到这次操作')+`<p>${example}</p>`+btn('first',first,'演示首见页 · '+first+' →'));
  }
  const content={D03L:books,D03X:cross,D04:speech,D05:scan,D06:ledger};
  const refs={folder,card,record,glossary};
  function screen(s){
    if(s.aux)return group(btn('back','','← 返回')+label(s.aux.name))+
      `<div class="study">${refs[s.view](s)}</div>`;
    const term=termOf[s.id];
    return chips(s,'view',Object.entries(tabs[s.id]))+
      `<div class="study">${content[s.id](s)}</div>
      <div class="foot"><div class="brief" role="status">${s.brief<0?'':docs[s.brief][1]}</div>
      <div class="switch">${controls('brief',[[term,docs[term][0]+' ？']],s.brief)}
      ${s.origin?btn('resume','','← 返回 '+s.origin+' 词条'):
        controls('aux',[['glossary','概念表'],['folder','文件夹'],['card','流程卡'],['record','运行']],'')}</div></div>`;
  }
  function update(s,k,v){
    if(['view','ax','rel','book','line','gap','foot','case','event','outcome','clear'].includes(k))s.part=0;
    if(k==='brief'){s.brief=s.brief===v?-1:v;return;}
    if(k==='clear'){s.event=s.outcome='';s.case=X.rows[0].claim_id;return;}
    if(k==='attr'||k==='undo'){
      const rows=subset(s), r=rows.find(c=>c.claim_id===s.claim)??rows[0];
      if(k==='undo'||v===r.attribution)delete s.edits[r.claim_id];
      else s.edits[r.claim_id]=v;
      return;
    }
    if(k==='reset'){delete s.draft[s.ocr];return;}
    if(k==='revert'){delete s.use[s.eid];delete s.lic[s.eid];s.idx=0;return;}
    if(k==='lic'||k==='use'){s[k][s.eid]=v;s.idx=0;return;}
    s[k]=v;
    if(k==='bin')s.idx=0;
    if(k==='rel'||k==='book'){
      const rows=studies(s);
      if(!rows.some(x=>x.id===s.book))s.book=rows[0]?.id;
      s.line=0;
    }
    if(k==='outcome'||k==='event'){
      const rows=cases(s);
      if(!rows.some(x=>x.claim_id===s.case))s.case=rows[0]?.claim_id||'';
    }
    if(k==='period'||k==='think'){
      const rows=subset(s);
      if(!rows.some(c=>c.claim_id===s.claim))s.claim=rows[0]?.claim_id||'';
    }
    if(k==='cat'&&!matching(s).some(e=>e.证据号===s.ocr))s.ocr=matching(s)[0]?.证据号;
    if(k==='dir')s.file=0;
  }
  function mount(el,id){
    if(el.readingState)return;
    let s=el.readingState=initial(id), leave;
    const deck=()=>el.closest('deck-container');
    const paint=sel=>{
      el.innerHTML=`<div class="opening reading">${screen(s)}</div>`;
      if(sel)(el.querySelector(sel)||el.querySelector('[aria-pressed=true]'))?.focus({preventScroll:true});
    };
    el.readVisit=(origin,term)=>{
      const saved=s, slide=el.closest('deck-slide');
      s={...initial(id),origin,brief:term};
      deck().go(id);
      paint('[data-do=resume]');
      const observer=new MutationObserver(()=>{if(!slide.classList.contains('current'))leave?.(false);});
      observer.observe(slide,{attributes:true,attributeFilter:['class']});
      leave=resume=>{
        observer.disconnect();leave=null;s=saved;paint();
        if(resume){
          deck().go(origin);
          deck().querySelector('deck-slide.current [data-do=first]')?.focus({preventScroll:true});
        }
      };
    };
    function change(t){
      const k=t.dataset.do||t.dataset.field, raw=t.dataset.v??t.value;
      let sel=t.dataset.do?`[data-do="${k}"]`+(t.closest('.pager')?
        `:nth-child(${t.previousElementSibling?3:1})`:`[data-v="${raw}"]`):`[data-field="${k}"]`;
      if(k==='first')return deck().querySelector(`w14-page[pid="${raw}"]`).readVisit(id,s.term);
      if(k==='resume')return leave(true);
      if(k==='aux'){
        s.aux={view:s.view,name:t.textContent,sel};s.view=raw;
        if(raw==='glossary')s.term=termOf[id];
        sel='[data-do=back]';
      }else if(k==='back'){
        s.view=s.aux.view;sel=s.aux.sel;s.aux=null;
      }else{
        update(s,k,typeof s[k]==='number'?Number(raw):raw);
        if(k==='reset')sel='[data-edit]';
        if(k==='clear')sel='[data-field=outcome]';
        if(k==='undo')sel='[data-field=attr]';
      }
      paint(sel);
    }
    el.addEventListener('click',e=>{
      const t=e.target.closest('button[data-do]');if(t)change(t);
    });
    el.addEventListener('change',e=>{if(e.target.dataset.field)change(e.target);});
    // 只换对照文字，避免输入法组合时重挂输入框或移焦时吞掉下一次点击。
    function edit(t){
      if(!t.matches('[data-edit]'))return;
      s.draft[s.ocr]=t.value;
      const node=document.createElement('template');node.innerHTML=screen(s);
      for(const q of ['blockquote','section:last-child .tools p']){
        const next=node.content.querySelectorAll(q);
        el.querySelectorAll(q).forEach((n,i)=>n.innerHTML=next[i].innerHTML);
      }
    }
    el.addEventListener('input',e=>{if(!e.isComposing)edit(e.target);});
    el.addEventListener('compositionend',e=>edit(e.target));
    el.addEventListener('keydown',e=>{
      if(e.isComposing||e.keyCode===229)return;
      if(e.key==='Enter')edit(e.target);
      if(['ArrowRight','ArrowLeft','Home','End','PageDown','PageUp'].includes(e.key))e.stopPropagation();
    });
    window.addEventListener('keydown',e=>{
      if(e.key!=='Escape'||e.isComposing||!el.closest('deck-slide.current')||document.querySelector('.overview,dialog[open]'))return;
      if(!leave&&!s.aux&&s.brief<0)return;
      e.preventDefault();e.stopImmediatePropagation();
      if(s.aux)change(el.querySelector('[data-do=back]'));
      else if(leave)leave(true);
      else change(el.querySelector('[data-do=brief]'));
    },true);
    if(id==='D03L'||id==='D03X')document.addEventListener('w14-change',()=>{
      if(W.packOK){s.part=0;s.foot=0;}paint(id==='D03L'&&s.view==='s6'?'[data-w14-pack]':null);
    });
    paint();
  }
  W.reading={mount,initial,screen,update,align,tabs};
})();
