/* 候选，未经教师确认。第七周 D27–D31，共用 D05 证据表与原有存储键。 */
(() => {
  'use strict';
  const {store,esc,DATA,download,register,rerender}=window.Deck;
  const W=window.W7,{Evidence:E,Pack}=W;
  const {D14_PRESETS,ERRTYPES:errors,D27_ITEMS:items,D27_MISSED:miss,DNSR_SENT:sent,DNSR_LINK:links}=window.W7L;
  const {btn,tabs,foot,words,glossary,at,deck,manuscriptParts}=window.W7Folio;
  const line=x=>`<div class="op-line">${x}</div>`;
  const pair=(x,y)=>`<div class="op-duo"><section>${x}</section><section>${y}</section></div>`;
  const cap=x=>`<div class="op-label">${esc(x)}</div>`;
  const note=x=>`<p class="op-hint">${esc(x)}</p>`;
  const big=x=>`<p class="op-quote">${esc(x)}</p>`;
  const jump=(id,t)=>btn('jump:'+id,t||'回查 '+id);
  const options=a=>a.map(x=>[x,x]);
  function select(k,name,a,val){
    return `<label class="pick">${name}<select data-k="${k}">${a.map(([id,t])=>`<option value="${esc(id)}" ${String(id)===String(val)?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  }
  const field=(k,l,x)=>`<label>${l}<textarea data-k="${k}" rows="2">\n${esc(x)}</textarea></label>`;
  function turn(k,i,n,unit='条'){
    if(n<2)return '';
    return line(btn('prev:'+k,'上一'+unit)+`<b>${i+1} / ${n}</b>`+btn('next:'+k,'下一'+unit));
  }
  // 每个材料、原序及字段各记段号，翻段时不改动原件。
  function read(el,text,id,rows=3){
    const a=manuscriptParts(String(text||'（空）'),rows),k='read-'+id;
    const i=at(el.s.pos[k],a.length);
    el.totals[k]=a.length;
    return `<div class="cl-text">${esc(a[i])}</div>`+turn(k,i,a.length,'段');
  }
  const classes={correct:'正确',partial:'部分',wrong:'错误',spurious:'多出'};
  function score(cats){
    const amounts=Object.keys(classes).map(k=>cats.filter(x=>x===k).length);
    const [ok,partial,wrong]=amounts,gold=ok+partial+wrong+miss.length;
    return {counts:[...amounts,miss.length],gold,methods:[ok,ok+partial].map(n=>({
      n,p:n/cats.length,r:n/gold,f:2*n/(cats.length+gold)
    }))};
  }
  function scorePage(el,p){
    const s=el.s,i=at(s.item,items.length),[word,base]=items[i];
    const ms=p?.teach?.extract?.songshi_wanggui_excerpt__B?.recovered?.mentions?.filter(x=>x.entity_type==='人物')||[];
    const raw=t=>t==='帝（指太宗）'?'帝':t;
    const same=ms.length===items.length&&items.every(([t])=>ms.filter(m=>m.surface===raw(t)).length===1);
    const {counts,gold,methods}=score(s.cats),current=methods[+(s.mode==='lenient')];
    const top=tabs('tab',[['rate','两种口径'],['judge','逐条改判'],['math','召回与 F1'],['study','研究例子']],s.tab);
    const compare=()=>methods.map(({n,p},j)=>`<div class="cl-rate">
      <strong>${j?'宽松':'严格'}</strong><span>P = ${n} / 27 = ${p.toFixed(2)}</span>
      <div><i style="width:${p*100}%"></i></div></div>`).join('');
    const changed=items.some((x,j)=>s.cats[j]!==x[1]);
    const bar=cap(changed?'当前改判 · 输出仍为 27 条':'讲义初判 · 人物输出 27 条')+compare()+
      note('严格只计正确，宽松另计边界部分重叠。')+line(btn('reset','恢复初判',null,changed?'':'disabled'));
    if(s.tab==='judge'){
      const j=ms.findIndex(x=>x.surface===raw(word)),m=ms[j],src=p?.teach.inputs.songshi_wanggui_excerpt||'';
      const index=src.indexOf(raw(word)),ev=m?.evidence||'';
      return top+pair(select('item','讲义序',items.map(([t],v)=>[v,(v+1)+'　'+t]),i)+
        cap('初判为'+classes[base]+(same?' · B 型人物第 '+(j+1)+' 条':' · 回放待核'))+
        read(el,ev&&src.includes(ev)?ev:index<0?'原文未定位':src.slice(Math.max(0,index-14),index+raw(word).length+18),'excerpt'+i)+
        select('verdict','我的判断',Object.entries(classes),s.cats[i])+note('边界重叠选“部分”，同处类型或所指不合选“错误”。'),bar);
    }
    if(s.tab==='math'){
      const {n,p:pr,r,f}=current;
      return top+pair(tabs('mode',[['strict','严格'],['lenient','宽松']],s.mode)+big('P = '+n+' / 27 ≈ '+pr.toFixed(2))+big('R = '+n+' / '+gold+' ≈ '+r.toFixed(2))+
        note('召回分母＝正确＋部分＋错误＋遗漏。只有改入或改出“多出”时，分母才变。'),
        cap('调和平均 · 按未舍入值计算')+big('F₁ = 2PR / (P + R)')+
        big('= 2 × '+n+' / (27 + '+gold+') ≈ '+f.toFixed(2))+note('零命中时记 0。这里的 R 与 F₁ 只供试算，未对全传另做金标准。'));
    }
    if(s.tab==='study')return top+pair(cap('Féral、Chazalon、Puren · 2025')+big('两条身份，被合成一条')+
      note('法国参议院索引中，一人兼任部长。五页共 109 条人工参照，少一行可能混淆两种身份下的发言。'),
      cap('Stewart 与 Sinha · 2025')+big('人名里混入头衔和单位')+note('美国农业部植物引种名录，人工标注 525 条。')+
      note('“LLMs are not a magic bullet for data extraction”')+note('教学转述：大模型不是数据抽取的灵丹妙药。'));
    return top+pair(bar,cap(same?'与 B 型回放逐条核对 · 27 条一致':'回放缺失或有异 · 仅用讲义计数')+
      `<div class="cl-counts">${[...Object.values(classes),'遗漏'].map((x,j)=>`<span>${x}<b>${counts[j]}</b></span>`).join('')}</div>`+
      note('截断遗漏另计，未列入 27 条输出。')+note(miss.join('、'))+line(btn('try:19','试判“大校”')+btn('try:13','试判“字禹玉”')));
  }

  const remedy=['补抽并查提示或结构','删去并查必填约束','按凡例改界','改类型','改回原字，保留原值','重辨同名，写明理由','拆分或合并条目','核对换历与原文','补依据或记未见'];
  const conflict=t=>t==='时地冲突'||t==='链接错';
  const verdicts=['真冲突：回原文','伪冲突：注明换算或称呼','不确定'];
  function outputs(p,mat){
    const ex=p?.teach?.extract;
    if(!ex)return [];
    const mention=m=>({title:'B · '+m.entity_type+'　'+m.surface+' → '+(m.refers_to??'null'),cue:m.evidence,word:m.surface});
    if(mat==='dnsr')return ex['dnsr_9-1_p1_reference__B'].parsed.mentions.map(mention);
    return [...ex.songshi_wanggui_excerpt__A.parsed.persons.flatMap(x=>[
      {title:'A · '+x.name+'　生 '+x.birth_year+'　卒 '+x.death_year,word:x.name},
      ...x.offices.map(o=>({title:'A · '+x.name+'　'+o.title+' '+o.year,word:o.title}))]),
      ...ex.songshi_wanggui_excerpt__B.recovered.mentions.map(mention)];
  }
  function marked(s,list){
    return list.flatMap((x,i)=>{
      const key=s.mat+'|'+i,type=s.marks[key];
      return type?[{...x,key,i,type,fix:s.fix[key]??remedy[errors.indexOf(type)],answer:conflict(type)?s.conf[key]||'未判':'',why:s.why[key]||''}]:[];
    });
  }
  function csv(rows){
    return '\uFEFF'+rows.map(row=>row.map(x=>'"'+String(x??'').replaceAll('"','""')+'"').join(',')).join('\r\n');
  }
  function report(s,list,rows,format){
    const log=marked(s,list),title=s.mat==='songshi'?'甲 · 《宋史》卷三一二 · 王珪传选段 A 与 B':'乙 · 『大日本史料』9-1 本文第 1 页 B';
    const head=['原序','模型输出','模型所引','类型','处理','真伪','依据'];
    const detail=log.map(x=>[x.i+1,x.title,x.cue||'',x.type,x.fix,x.answer,x.why]);
    if(format==='csv')return csv([['材料',...head],...detail.map(row=>[title,...row])]);
    return '# '+title+'\n\n## 证据表（CSV）\n\n'+E.csv(rows).slice(1)+'\n\n## 勘误（CSV）\n\n'+csv([head,...detail]).slice(1)+'\n';
  }
  const source=(p,mat)=>mat==='dnsr'?p?.teach?.reference['dnsr_9-1_p1_reference']:mat==='songshi'?p?.texts?.songshi_wanggui_excerpt?.text:store.get('w7-mine',null)?.text;
  const locationOf=mat=>mat==='dnsr'?'『大日本史料』9-1 本文第 1 页，PDF 页序 29':mat==='songshi'?'《宋史》卷三一二《王珪传》维基文库录文':store.get('w7-mine',null)?.loc||'';
  function clock(s){
    const t=s.t0?Math.max(0,900-Math.floor((Date.now()-s.t0)/1000)):900;
    return [Math.floor(t/60),t%60].map(x=>String(x).padStart(2,'0')).join(':');
  }
  function practice(el,p){
    const s=el.s,m=s.mat,jp=m==='dnsr',list=outputs(p,m),log=marked(s,list),cases=log.filter(x=>conflict(x.type));
    const rows=E.rows(m),i=at(s.pick[m],list.length),v=list[i],key=m+'|'+i;
    const head=line(select('mat','材料',[['songshi','甲 · 王珪传'],['dnsr','乙 · 日文']],m)+btn('clock',s.t0?'重新计时':'开始计时')+`<b class="clock">${clock(s)}</b>`)+
      tabs('tab',[['ev','填表'],['err','标错误 '+log.length],['tf','分真伪 '+cases.length],['save','交卷']],s.tab);
    if(s.tab==='ev')return head+pair(cap('两人一组 · 15 分钟练习，3 分钟报告')+big('先选出五条断言')+
      note('每条写明规范编号或 NIL、判断和理由。示例行也须复查。')+line(btn('table','填写证据表 · 共 '+rows.length+' 行')+jump('D05','D05 全表')),
      jp?cap('乙组 · 两本材料分开核对')+note('『大日本史料』第 1 页的 B 型输出在“标错误”。豐國条用于比较转录和识读，不拿它对齐另一书的输出。')+
        line(btn('toy','豐國条对读')+jump('D11')+jump('D24')):
      cap('甲组 · 《宋史》卷三一二')+note('先看两张人物卡与十六项任官，再查截断前恢复的七十六条称呼。')+
        note('转述曾将“叔玠”写成“叔珠”，又漏掉“舒國公”。回到原始记录才能分辨。'));
    if(s.tab==='table')return head+table(el,rows);
    if(s.tab==='toy'&&jp){
      const t=p.teach.inputs;
      return head+pair(cap('豐國条 · 目验参照')+read(el,t.ukiyo_toyokuni3_reference,'toy1',5),cap('NDLOCR-Lite 识读')+read(el,t.ukiyo_toyokuni3_ndlocr,'toy2',5));
    }
    if(s.tab==='save')return head+pair(cap('当前材料 · 含示例与未填写行')+big(rows.length+' 行证据　'+log.length+' 处标记')+
      note('逐一检查五条断言和至少五处错误。选出最难判断的一处报告。'),cap('链接与时地 · '+cases.filter(x=>!x.answer||x.answer==='未判'||!x.why.trim()).length+' 处待补判断或依据')+
      line(btn('md','完整报告 MD')+btn('errcsv','勘误 CSV')+btn('csv','证据 CSV'))+note('保留原序和依据。同文两处分别判定。'));
    if(s.tab==='tf'){
      if(!cases.length)return head+big('先标出“链接错”或“时地冲突”。');
      const c=cases.find(x=>x.i===s.case[m])||cases[0];
      el.caseKey=c.key;
      return head+pair(select('conflict','原序',cases.map(x=>[x.i,(x.i+1)+' · '+x.type]),c.i)+note(c.title)+
        read(el,c.cue||c.fix,'cf'+c.key),select('answer','判断',[['','未判'],...options(verdicts)],s.conf[c.key]||'')+
        field('why','判断依据',c.why)+read(el,c.why,'why'+c.key,2));
    }
    if(!v)return head+note('缺少保存输出，请检查公开包。');
    const text=source(p,m),cue=v.cue&&text.includes(v.cue)?v.cue:v.word;
    const found=text.indexOf(cue),sel=select('output','原序',list.map((x,j)=>[j,(j+1)+' / '+list.length+'　'+x.title]),i);
    const excerpt=found<0?'未逐字定位。请翻读原文。':text.slice(Math.max(0,found-10),found+cue.length+12);
    return head+pair(sel+note(v.title)+select('error','错误类型',[['','未标'],...options(errors)],s.marks[key]||'')+
      (s.marks[key]?field('fix','处理办法',s.fix[key]??remedy[errors.indexOf(s.marks[key])])+read(el,s.fix[key]??remedy[errors.indexOf(s.marks[key])],'fix'+key,2):note('至少标出五处，逐处写处理办法。')),
      tabs('proof',[['context','原文首处'],['cue','模型所引'],['all','通读']],s.proof)+
      cap(jp?'『大日本史料』9-1 本文第 1 页 · 目验参照':'王珪传选段 · 维基文库录文')+
      read(el,s.proof==='cue'?v.cue||'本项未列引文。':s.proof==='all'?text:excerpt,s.proof+(s.proof==='all'?m:key),4)+note('首处按引文或表层文字查找，须另辨所指。'));
  }

  const conclusions=[
    ['拆得开','说谁，做了什么？','畠山尾州上洛','将称呼和行动拆开，另存日记原句与位置。','D05'],
    ['认得准','同一写法，就是同一个人？','王珪','同名只能列出候选。查生卒和任官，再给编号或保留未定。','D12'],
    ['对得上','纪年不同，就有冲突？','熙寧三年十二月丁卯','同一次任命，换成儒略历已是 1071 年。还须分清同现和在场。','D18'],
    ['查得回','能找到字，就找到了人？','叔珠　／　叔玠','回看命中了几个字。证据表须注明位置来源、判断人和把握程度。','D25']
  ];
  function conclusion(el){
    const i=at(el.s.step,4),c=conclusions[i];
    return `<div class="op-cover"><h1>表中的一行，<br>凭什么代替史料中的那句话？</h1>
      <div class="op-path">${conclusions.map(([t],j)=>btn('step:'+j,'<small>0'+(j+1)+'</small>'+t,i===j)).join('')}</div>
      ${pair(cap(c[1])+big(c[2]),note(c[3])+line(jump(c[4],'回看反例 · '+c[4])))}
      ${note('第八周 · 同一张表画成网络、地图或时间线，一个错点可能就来自今天这一格。')}</div>`;
  }

  const stages=[['entry','立目','D05'],['name','辨名','D08'],['link','链接','D12'],['date','系年','D14'],['extract','抽取','D25'],['check','勘误','D28']];
  const mats=[['dnsr','大日本史料'],['songshi','王珪传'],['mine','我的材料']];
  const blank=(text='',loc='')=>({text,loc,orig:'',norm:'',kind:'未见',reason:'',who:'',locsrc:'人工标出'});
  const rowIndex=(s,rows)=>Math.min(s.row[s.mat]||0,Math.max(rows.length-1,0));
  const chooseRow=(s,rows)=>select('row','证据行',rows.map((x,i)=>[i,'第 '+(i+1)+' 行']),rowIndex(s,rows));
  function table(el,rows){
    const s=el.s,i=rowIndex(s,rows),r=rows[i],key=s.column;
    const col=E.cols.find(([k])=>k===key);
    const head=line((r?chooseRow(s,rows):'')+btn('new','加一行')+jump('D05','到 D05'));
    if(!r)return head+note('表中尚无记录。可以加行，或在贯穿页选句。');
    return pair(head+select('column','编辑栏',E.cols,key)+
      (key==='kind'||key==='locsrc'?select('value',col[1],options(key==='kind'?E.kinds:E.locsrc),r[key]):field('value',col[1],r[key]))+
      note('随改随存。原值照录，推定或不确定须写理由与处理人。'),
      cap('逐段核读 · '+col[1])+read(el,r[key],'cell'+s.mat+i+key)+
      cap(key==='text'?'原值':'原文片段')+read(el,key==='text'?r.orig:r.text,'ref'+s.mat+i+key));
  }
  const mine=()=>store.get('w7-mine',null);
  function sentences(p,m){
    return m==='dnsr'?sent:(source(p,m)||'').split(/(?<=[。！？!?；\n])/u).map(x=>x.trim()).filter(Boolean);
  }
  function mineForm(el){
    const segs=window.W7Live?.segments()||[],i=at(el.s.segment,segs.length);
    return pair(field('paste','粘贴原文',el.paste||'')+field('loc','出处、版本与位置',el.loc||'')+line(btn('use','使用这段文字')+(mine()?btn('cancelMine','保留原段'):'')),
      line(btn('importer','打开材料导入页'))+(segs.length?select('segment','正文',segs.map((x,j)=>[j,'片段 '+(j+1)]),i)+
        read(el,segs[i].loc+'\n'+segs[i].text,'seg'+i)+line(btn('useSeg','选用片段')):note('也可从导入器选正文。'))+
      note('更换原文会保留原表及各行出处，重置当前材料的阶段自查。'));
  }
  function snapshot(s){
    const m=s.mat;
    return {version:2,material:m,question:s.q,stage:s.stage,tab:s.tab,row:rowIndex(s,E.rows(m)),
      column:s.column,sentence:s.sentence[m]||0,calendar:s.calendar||0,run:s.run[m]||0,
      done:stages.filter(([k])=>s.done[m+':'+k]).map(([k])=>k),
      rows:E.rows(m).map((r,i)=>({...r,error:s.err[m+i]||''})),source:m==='mine'?mine():null};
  }
  function parseBackup(raw,mat){
    const b=JSON.parse(raw),ok=(value,list)=>list.some(([k])=>k===value);
    const fail=()=>{throw Error('材料或格式不符，原表保留。');};
    if(!b||b.material!==mat||!ok(mat,mats)||typeof b.question!=='string'||!Array.isArray(b.rows))fail();
    if(!Object.hasOwn(b,'version')){
      if(mat==='mine')fail();
      Object.assign(b,{version:2,done:[],row:0,stage:'entry',tab:'table',column:'text',sentence:0,run:0,calendar:0,source:null});
    }
    const bounded=(v,n)=>Number.isSafeInteger(v)&&v>=0&&v<Math.max(n,1);
    if(b.version!==2||!ok(b.stage,stages)||!ok(b.column,E.cols)||!['work','orig','table','save'].includes(b.tab)||
       !Array.isArray(b.done)||!b.done.every(k=>ok(k,stages))||!bounded(b.row,b.rows.length)||
       !bounded(b.calendar,4)||![b.sentence,b.run].every(n=>bounded(n,Number.MAX_SAFE_INTEGER)))fail();
    if(mat==='mine'&&b.source!==null){
      if(!b.source||typeof b.source.text!=='string'||!b.source.text.trim()||typeof b.source.loc!=='string'||!b.source.loc.trim())fail();
      b.source={text:b.source.text,loc:b.source.loc};
    }else if(b.source!==null)fail();
    for(const r of b.rows)if(!r||!E.cols.every(([k])=>typeof r[k]==='string')||
      !E.kinds.includes(r.kind)||!E.locsrc.includes(r.locsrc)||!['',...errors].includes(r.error))fail();
    return b;
  }
  function restore(el,b){
    const s=el.s,m=s.mat,old=E.rows(m),prior=mine(),original=structuredClone(s);
    const rows=b.rows.map(({error,...row})=>row);
    for(const key of Object.keys(s.err))if(key.startsWith(m))delete s.err[key];
    b.rows.forEach((r,i)=>{if(r.error)s.err[m+i]=r.error;});
    for(const [k] of stages)s.done[m+':'+k]=b.done.includes(k);
    Object.assign(s,{q:b.question,stage:b.stage,tab:b.tab,column:b.column,calendar:b.calendar,live:false,pos:{}});
    s.row[m]=b.row;s.sentence[m]=b.sentence;s.run[m]=b.run;
    const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    try{
      E.save(m,rows);
      if(!same(E.rows(m),rows))throw Error();
      if(m==='mine'){
        if(b.source)store.set('w7-mine',b.source);else store.del('w7-mine');
        if(!same(mine(),b.source))throw Error();
      }
      store.set(el.key,s);
      if(!same(store.get(el.key,null),s))throw Error();
      el.editMine=false;
    }catch{
      el.s=original; E.save(m,old);
      if(m==='mine'){if(prior)store.set('w7-mine',prior);else store.del('w7-mine');}
      store.set(el.key,original);
      throw Error('存储不足，请核对原表。');
    }
  }
  function archive(el,rows){
    const b=el.pending;
    return pair(cap('本材料 · '+rows.length+' 行')+line(btn('json','本轮 JSON')+btn('csv','证据 CSV')+btn('tei','人名 TEI'))+
      note('JSON 保留问题、阶段自查、证据行和勘误。自带原文也会写入。模型运行、对勘报告另存。')+
      note('CSV 仅八列。TEI 仅用于全表原值都是人名时的片段示范。'),
      cap('只读回与当前材料相同的贯穿记录')+
      '<input type="file" hidden data-file accept=".json,application/json">'+line(btn('load','选择 JSON'))+
      (b?note('将替换本材料的 '+rows.length+' 行和自查记录。新表 '+b.rows.length+' 行。')+line(btn('apply','确认替换')+btn('cancel','取消')):
        note('先核对内容再替换。旧版自带材料备份缺少原文，请在原表保留。')));
  }
  function calendar(index){
    const p=D14_PRESETS[index];
    const j=p.fb.first+(p.d?p.d-1:Array.from({length:p.fb.days},(_,n)=>n).find(n=>W.GZ[W.gzIndex(p.fb.first+n)]===p.gz));
    return [p.label,W.ymd(W.julFromJdn(j)),W.ymd(W.gregFromJdn(j))];
  }
  function through(el,p){
    const s=el.s,m=s.mat,rows=E.rows(m),i=rowIndex(s,rows),r=rows[i],stage=s.stage;
    const done=k=>!!s.done[m+':'+k];
    const status=[['entry'],['name','link'],['date'],['extract','check']].map((a,j)=>(a.every(done)?'✓':'○')+conclusions[j][0]).join('　');
    const nav=line(select('mat','材料',mats,m)+select('stage','阶段',stages.map(([k,t],u)=>[k,(u+1)+' '+t+(done(k)?' ✓':'')]),stage))+
      tabs('tab',[['work','练习'],['orig','原文'],['table','证据表'],['save','备份']],s.tab);
    if(s.tab==='save')return nav+archive(el,rows);
    if(s.tab==='table')return nav+table(el,rows);
    if(m==='mine'&&(!mine()||el.editMine))return nav+mineForm(el);
    if(s.tab==='orig')return nav+pair(cap(locationOf(m))+read(el,source(p,m),'src'+m,5),
      m==='dnsr'?`<img class="cl-plate" alt="第九編之一本文第 1 页" src="${esc(p.images.dnsr_p1.dataUrl)}">`+line(jump('D02','放大查页影')):m==='mine'?line(btn('change','换一段')):note('本页选段 788 字符。现场输入另有末尾换行。'));
    const tools=line(jump(stages.find(x=>x[0]===stage)[2])+btn('done',done(stage)?'撤销自查':'本步已查',done(stage),!rows.length?'disabled':''));
    const bottom=`<div class="cl-check">${tools}${note('自查　'+status)}</div>`;
    if(stage==='entry'){
      const a=sentences(p,m),j=at(s.sentence[m],a.length),k=rows.findIndex(x=>x.text===a[j]&&(m!=='mine'||x.loc===locationOf(m)));
      return nav+pair(select('sentence','原句',a.map((_,j)=>[j,(j+1)+' / '+a.length]),j)+
        read(el,a[j],'sent'+m+j)+line(btn('add',k<0?'加入证据表':'查看第 '+(k+1)+' 行',null,a.length?'':'disabled')),
        field('q','研究问题',s.q)+read(el,s.q,'question',2)+note(m==='dnsr'?'第 1 页 · 目验转录。括注是编者所加。':'原文照录，字段与判断分栏。'))+bottom;
    }
    if(stage==='extract'&&s.live){
      const input={mine:'mine',dnsr:'dnsr_ref',songshi:'songshi'}[m];
      return nav+line(btn('live','返回练习')+note('现场抽取 · 输入限本材料'))+
        `<live-extract key="d30-${m}" input="${input}" lock-input ev-mat="${m}">须经本机 HTTP 载入。</live-extract>`;
    }
    if(stage==='extract'){
      const run=p.runs.d25_langextract.runs.find(x=>x.input===(m==='dnsr'?'dnsr_9-1_p1':'songshi_wanggui')&&x.tokenizer.startsWith('Unicode'));
      const a=m==='mine'?[]:run?.extractions||[],j=at(s.run[m],a.length),x=a[j];
      return nav+pair(x?cap('按字回放 · '+(m==='dnsr'?'227 字符节录':'788 字符选段'))+
        select('run','回放序',a.map((_,j)=>[j,(j+1)+' / '+a.length]),j)+big(x.text)+
        note((x.status||'无位置')+' · '+(x.source_span||'未命中')+'。偏移仅限原输入。'):note('自带文字没有预存回放。'),
        (r?chooseRow(s,rows)+cap('当前行原值 · '+r.locsrc)+read(el,r.orig,'orig'+m+i,2):note('先选句，再对照证据。'))+
        line(btn('live','现场抽取')+btn('edit:locsrc','记位置来源')))+bottom;
    }
    if(!r)return nav+big('先到“立目”选一句，或在证据表中加行。')+bottom;
    let right;
    if(stage==='name')right=field('orig','照录原值',r.orig)+read(el,r.orig,'name'+m+i,2)+line(btn('edit:reason','在理由栏记称呼类型'));
    if(stage==='link'){
      const opts=m==='dnsr'?links.map(([a,t])=>[t,a]):m==='songshi'?options(['CBDB 1845','CBDB 33013','CBDB 1846','CBDB 570937']):[];
      right=select('link','候选',[['','选择后写入规范值'],...opts,['NIL（库中无对应）','NIL（库中无对应）']],'')+
        read(el,r.norm,'norm'+m+i,2)+note('编号待查与库中无对应分开记录。')+line(btn('edit:reason','填写依据')+(m==='songshi'?jump('D09','比对字段'):''));
    }
    if(stage==='date'){
      const [,jul,greg]=calendar(s.calendar);
      right=select('calendar','示例',D14_PRESETS.map((v,j)=>[j,v.label]),s.calendar)+
        big(jul+'　儒略历')+note(greg+'　格里历 · 据 D14 预设')+line(btn('edit:norm','填换算值')+btn('edit:reason','记在场与冲突依据'));
    }
    if(stage==='check')right=select('mark','本行勘误',[['','未标'],...options(errors)],s.err[m+i]||'')+note(remedy[errors.indexOf(s.err[m+i])]||'逐行核对，未标不代表无错。')+line(btn('edit:reason','补处理理由')+jump('D27','五类计数'));
    return nav+pair(chooseRow(s,rows)+cap('原文片段')+read(el,r.text,'row'+m+i),right)+bottom;
  }

  const g=DATA.glossary;
  const terms=g.categories.flatMap(c=>c.terms);
  function dictionary(el){
    const s=el.s,q=s.q.trim().toLowerCase(),groups=g.categories;
    const nav=line(`<input type="search" data-k="q" aria-label="搜索概念" placeholder="查词或释义" value="${esc(s.q)}">`+
      select('group','分组',[['all','全部 30 条'],...groups.map((c,i)=>[String(i),c.label.split('：')[1]]),['earlier','前几周']],s.group)+btn('clear','重置'));
    let list=s.group==='earlier'?g.previous.map((x,i)=>({term:'前讲索引 '+(i+1),definition:x,fields:{},paragraphs:[]})):
      groups.flatMap((c,i)=>s.group==='all'||s.group===String(i)?c.terms:[]);
    list=list.filter(t=>[t.term,t.en,t.definition,...t.paragraphs,...Object.values(t.fields)].join(' ').toLowerCase().includes(q));
    if(!list.length)return nav+big('本组没有匹配的词条。')+line(btn('clear','查全部词条'));
    const t=list.find(t=>t.term===s.term)||list[0],f=t.fields;
    el.current=t.term;
    const sections=[['释义',t.definition],['别名',f.alias||t.en],['要解决的问题',f.problem],...t.paragraphs.map(x=>['详解',x]),
      ['课堂例子',f.classroom],['易混之处',f.confusion],['史学用途',f.history]];
    const a=sections.filter(([,v])=>v).flatMap(([k,v])=>manuscriptParts(v,5).map(x=>[k,x]));
    const k='dict'+t.term,i=at(s.pos[k],a.length); el.totals[k]=a.length;
    return nav+pair(select('term',list.length+' 条',list.map(x=>[x.term,x.term]),t.term)+big(t.term)+note(f.where||'前几周已讲')+
      (t.first_slide?line(jump(t.first_slide,'首见 '+t.first_slide)+btn('full','完整词条')):''),
      cap(a[i][0])+(a[i][1].startsWith('公式')&&t.formulaHtml?`<div class="formula">${t.formulaHtml}</div>`:`<div class="cl-text">${esc(a[i][1])}</div>`)+turn(k,i,a.length,'段'));
  }
  const defs=[
    ['score-lab','同一批人物，怎样才算抽对了？',['金标准','部分匹配','F1'],scorePage,{tab:'rate',mode:'strict',item:19},'《宋史》卷三一二 · 维基文库录文，B 型回复截断后读出。讲义 5.2 初判。'],
    ['practice-lab','两处写法一样，判断也一样吗？',['判断等级','证据表'],practice,{mat:'songshi',tab:'ev',t0:0,marks:{},conf:{},why:{},fix:{},pick:{},case:{},proof:'context'},'2026-10-24 保存输出 · 逐处标错，分别记录处理办法。'],
    ['hero-end7','查得回',['条目重构','源位置对齐'],conclusion,{step:0},'讲义结语 · 『大日本史料』的正文、括注与凡例须分读。'],
    ['through-workbench','从一句史料到一行记录',['证据表','判断等级'],through,{mat:'dnsr',tab:'work',stage:'entry',done:{},err:{},q:'表中的一行，凭什么可以代替史料中的那句话？',sentence:{},calendar:1,run:{}},'阶段勾选只记个人自查。八列证据与 D05、D28 共用。'],
    ['concept-table7','第七周概念表',['金标准'],dictionary,{q:'',group:'all',term:''},'第七周概念讲解表 · 按段阅读或回到首次讲解页。']
  ];
  function initial(n,saved){
    const s={column:'text',pos:{},row:{},...structuredClone(defs[n-27][4]),...saved};
    if(n===27&&(!Array.isArray(s.cats)||s.cats.length!==items.length||s.cats.some(k=>!Object.hasOwn(classes,k))))s.cats=items.map(r=>r[1]);
    if(n===28&&s.mat!=='dnsr')s.mat='songshi';
    if(n===30&&!mats.some(([k])=>s.mat===k))s.mat='dnsr';
    return s;
  }
  // 同页外查使用单独的返回键，不占用顶栏贯穿与概念的来处。
  function visit(el,id,target){
    const d=deck(),from='D'+el.n;
    if(id==='D05'&&el.s.mat){
      const table=document.querySelector('[slide-id="D05"] evidence-table');
      table.mat=el.s.mat;store.set('w7-mat',table.mat);
      table.s.row=rowIndex(el.s,E.rows(table.mat));table.s.view='pair';table.save();
    }
    if(!routes.has(d))routes.set(d,makeRoute(d));
    routes.get(d)({from,id,el,target});
  }
  // 每个课件只显示一个返回键。逐层记住来处及触发按钮，回到上一层后仍能继续返回。
  const routes=new WeakMap();
  function makeRoute(d){
    const trail=[],back=document.createElement('button');
    back.className='cl-return';
    const observer=new MutationObserver(sync);
    function sync(){
      const current=d.ids[d.cur],last=trail.at(-1);
      if(!last){
        observer.disconnect();back.remove();routes.delete(d);return;
      }
      back.textContent='回 '+last.from;
      back.style.display=current===last.id?'':'none';
    }
    back.onclick=()=>{
      const last=trail.at(-1);
      if(!last||d.ids[d.cur]!==last.id)return;
      trail.pop();d.go(last.from);sync();
      const trigger=[...last.el.querySelectorAll('[data-op]')].find(b=>b.dataset.op===last.target);
      (trigger||last.el.querySelector('button'))?.focus({preventScroll:true});
    };
    d.querySelector('.deck-nav').append(back);
    observer.observe(d.querySelector('.nav-pos'),{childList:true});
    return step=>{
      // 直接用地图或方向键换到别页后发起新回查，不把无关的旧路径串进来。
      while(trail.length&&trail.at(-1).id!==step.from)trail.pop();
      trail.push(step);d.go(step.id);sync();back.focus({preventScroll:true});
    };
  }
  class Closing extends HTMLElement{
    connectedCallback(){
      if(this.n)return;
      this.n=27+defs.findIndex(d=>d[0]===this.localName);this.key='w7-d'+this.n;
      this.s=initial(this.n,store.get(this.key,{}));
      this.classList.add('folio','audit','closing');
      this.setAttribute('data-onshow','');this.setAttribute('data-needs-pack','');
      this.addEventListener('click',e=>{
        const b=e.target.closest('[data-op]');
        if(b)this.act(b.dataset.op,b);
      });
      this.addEventListener('keydown',e=>{
        const group=e.target.closest('.choices');
        if(!group||e.isComposing||e.keyCode===229||!['ArrowLeft','ArrowRight'].includes(e.key))return;
        e.preventDefault();e.stopPropagation();
        const a=[...group.querySelectorAll('button')];
        a[(a.indexOf(e.target)+a.length+(e.key==='ArrowRight'?1:-1))%a.length].click();
      });
      this.addEventListener('input',e=>{
        if(!e.target.matches('select')&&e.target.dataset.k)this.change(e.target.dataset.k,e.target.value);
      });
      this.addEventListener('change',e=>{
        if(e.target.matches('select[data-k]'))this.change(e.target.dataset.k,e.target.value);
        if(e.target.matches('[data-file]'))this.load(e.target.files?.[0]);
      });
      if(this.n===30)for(const event of ['w7-live-ready','w7-materials'])document.addEventListener(event,()=>{if(this.s.mat==='mine')this.render();});
      this.render();
    }
    disconnectedCallback(){if(this.timer!=null)clearInterval(this.timer);this.timer=null;}
    packChanged(){this.render();}
    onShow(){this.render();}
    save(){
      store.set(this.key,this.s);
      if(JSON.stringify(store.get(this.key,null))!==JSON.stringify(this.s))this.msg='状态未保存，请检查本机存储。';
      this.render();
    }
    write(rows){
      const m=this.s.mat;
      E.save(m,rows);
      if(JSON.stringify(E.rows(m))!==JSON.stringify(rows)){this.msg='证据表未保存，请检查本机存储。';return false;}
      return true;
    }
    async load(file){
      if(!file)return;
      const m=this.s.mat,token=++this.version;
      this.pending=null;
      try{
        const value=parseBackup(await file.text(),m);
        if(token!==this.version||m!==this.s.mat||this.s.tab!=='save')return;
        this.pending=value;this.msg='已核对格式，尚未替换。';
      }catch{if(token===this.version)this.msg='文件或材料不符，原表保留。';}
      this.render();
    }
    version=0;
    change(k,v){
      if(this.querySelector('live-extract')?.busy){
        const field=this.querySelector('[data-k="'+k+'"]');
        if(field)field.value=this.s[k];
        return;
      }
      const s=this.s,m=s.mat,i=s.pick?.[m]||0,key=m+'|'+i;
      this.msg='';
      if(k==='mat'){
        this.pending=null;this.version++;this.editMine=false;s.mat=v;s.live=false;
        if(s.tab==='toy')s.tab='ev';
        if(this.n===30)s.calendar=v==='songshi'?0:1;
      }else if(k==='item'||k==='calendar'||k==='segment')s[k]=+v;
      else if(k==='verdict')s.cats[s.item]=v;
      else if(k==='output')s.pick[m]=+v;
      else if(k==='conflict')s.case[m]=+v;
      else if(k==='error'){
        if(s.marks[key]!==v){delete s.conf[key];delete s.why[key];delete s.fix[key];}
        s.marks[key]=v;
      }else if(k==='answer'||k==='why')s[k==='answer'?'conf':'why'][this.caseKey]=v;
      else if(k==='fix')s.fix[key]=v;
      else if(k==='paste'||k==='loc'){this[k]=v;return;}
      else if(k==='row'||k==='sentence'||k==='run')s[k][m]=+v;
      else if(k==='stage'){s[k]=v;s.tab='work';s.live=false;this.pending=null;this.editMine=false;this.version++;}
      else if(['orig','value','mark','link'].includes(k)){
        const rows=E.rows(m),j=rowIndex(s,rows);
        if(!rows[j])return;
        if(k==='mark')s.err[m+j]=v;
        else if(k!=='link'||v){
          rows[j][k==='link'?'norm':k==='value'?s.column:'orig']=v;
          this.write(rows);
        }
      }else s[k]=v;
      this.save();
    }
    act(op,b){
      const [k,...rest]=op.split(':'),v=rest.join(':'),s=this.s,m=s.mat;
      if(this.querySelector('live-extract')?.busy)return;
      if(k==='book'||k==='full')return glossary(k==='full'?this.current:s.word||words[this.n][0],b);
      if(k==='jump')return visit(this,v,op);
      if(k==='load')return this.querySelector('[data-file]').click();
      const rows=m?E.rows(m):[];
      this.msg='';
      if(k==='word')s.word=s.word===v?'':v;
      else if(k==='prev'||k==='next'){
        const n=this.totals[v];s.pos[v]=(at(s.pos[v],n)+n+(k==='prev'?-1:1))%n;
      }else if(k==='try'){s.item=+v;s.tab='judge';}
      else if(k==='reset')s.cats=items.map(r=>r[1]);
      else if(k==='step')s.step=+v;
      else if(k==='clock')s.t0=Date.now();
      else if(k==='md'||k==='errcsv')download('对勘_'+m+(k==='md'?'.md':'.csv'),report(s,outputs(Pack.get(),m),rows,k),k==='md'?'text/markdown':'text/csv');
      else if(k==='csv')download('证据表_'+m+'.csv',E.csv(rows),'text/csv');
      else if(k==='tei')download('贯穿_'+m+'.xml',E.tei(rows),'application/xml');
      else if(k==='json')download('贯穿_'+m+'.json',JSON.stringify(snapshot(s),null,2),'application/json');
      else if(k==='tab'){s.tab=v;this.pending=null;this.version++;this.editMine=false;s.live=false;}
      else if(k==='table'||k==='toy')s.tab=k;
      else if(k==='edit'){s.column=v;s.tab='table';}
      else if(k==='new'||k==='add'){
        const a=k==='add'?sentences(Pack.get(),m):[];
        const text=a[at(s.sentence?.[m],a.length)]||'';
        const loc=k==='add'?locationOf(m):'';
        const j=k==='add'?rows.findIndex(x=>x.text===text&&(m!=='mine'||x.loc===loc)):-1;
        if(j>=0){s.row[m]=j;s.tab='table';}
        else if(text||k==='new'){
          rows.push(blank(text,loc));
          if(this.write(rows)){
            s.row[m]=rows.length-1;s.column='text';this.msg='已加入第 '+rows.length+' 行。';
            if(k==='add')s.done[m+':entry']=true;
          }
        }
      }else if(k==='done')s.done[m+':'+s.stage]=!s.done[m+':'+s.stage];
      else if(k==='live')s.live=!s.live;
      else if(k==='change'||k==='cancelMine')this.editMine=k==='change';
      else if(k==='importer')window.W7Live?.openImporter();
      else if(k==='use'||k==='useSeg'){
        const a=window.W7Live?.segments()||[],seg=a[at(s.segment,a.length)];
        const src=k==='use'?{text:this.paste||'',loc:this.loc||''}:{text:seg?.text,loc:seg?.loc,segId:seg?.id};
        if(!src.text?.trim()||!src.loc?.trim())this.msg='请同时填写原文和出处。';
        else{
          store.set('w7-mine',src);
          if(JSON.stringify(mine())!==JSON.stringify(src))this.msg='材料未保存，检查本机存储。';
          else{
            this.editMine=false;this.paste=this.loc='';s.tab='work';s.stage='entry';s.sentence.mine=0;s.pos={};
            for(const [key] of stages)s.done['mine:'+key]=false;
          }
        }
      }else if(k==='apply'&&this.pending){
        try{restore(this,parseBackup(JSON.stringify(this.pending),m));this.msg='已恢复当前材料。';}
        catch{this.msg='无法恢复，请检查原表与存储空间。';}
        this.pending=null;
      }else if(k==='cancel'){this.pending=null;this.version++;this.msg='已取消，原表保留。';}
      else if(k==='clear'){s.term=s.q='';s.group='all';s.pos={};}
      else s[k]=v;
      this.save();
      const buttons=[...this.querySelectorAll('[data-op]')];
      (buttons.find(x=>x.dataset.op===op)||buttons.find(x=>x.getAttribute('aria-pressed')==='true')||buttons[0])?.focus({preventScroll:true});
    }
    render(){
      const n=this.n,s=this.s,p=Pack.get(),[,,,body,,cite]=defs[n-27];
      // 装配时组件移位，再次接入会由 Deck.register 直接调用 render。
      if(n===28&&s.t0&&this.timer==null&&clock(s)!=='00:00'&&this.isConnected!==false&&typeof setInterval==='function'){
        this.timer=setInterval(()=>{
          const node=this.querySelector('.clock'),remaining=clock(s);
          if(node)node.textContent=remaining;
          if(remaining==='00:00'){clearInterval(this.timer);this.timer=null;}
        },1000);
      }
      if(this.querySelector('live-extract')?.busy)return;
      this.totals={};
      const content=([28,30].includes(n)&&!p?.teach)?note('尚未载入公开材料，请检查课件。'):body(this,p);
      const credit=n===28&&s.mat==='dnsr'?'乙 · NDL 3450611 与 994737，目验参照与识读分列。':cite;
      const end=n===31?'':foot(n,s,credit);
      const header=n===29?'':`<header class="op-heading">${cap('第七周　/　D'+n)}<h1>${defs[n-27][1]}</h1></header>`;
      rerender(this,header+'<article class="op-work">'+content+(this.msg?'<div class="op-msg" role="status">'+esc(this.msg)+'</div>':'')+'</article>'+end);
    }
  }
  window.W7Closing={score,outputs,marked,report,initial,calendar,parseBackup,snapshot,restore};
  defs.forEach(([tag,,names],i)=>{words[i+27]=names;register(tag,class extends Closing{});});
})();
