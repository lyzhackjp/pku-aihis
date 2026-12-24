/* 候选，未经教师确认。第八周第六节、结语、概念表。 */
(() => {
  'use strict';
  const W=window.W8;
  const {Opening,btn,group,select,line,box,jump,split,focusId,restore}=window.W8Opening;
  const {store,DATA,esc:e,download,register,parseConceptMd}=window.Deck;
  const row=(...a)=>`<div class="o-row">${a.join('')}</div>`;
  const head=t=>`<h3>${t}</h3>`;
  const cap=t=>`<div class="o-caption">${t}</div>`;
  const valid=x=>typeof x==='string'&&x.trim()!=='';
  const check=(ok,reason)=>{if(!ok)throw Error(reason);};
  const FULL='cbdb-wanggui', EX=FULL+'-excerpt', isWang=m=>[FULL,EX].includes(m.id);
  const name=m=>m.id===EX?'王珪 · 公开节录':m.id===FULL?'王珪 · 课堂全表':m.title||m.id;
  const stages=['scale','pattern','source','readback','record'];
  const judgments=['史实','来源构成','编码约定'];
  const blank=mat=>({mat,stage:'scale',tab:'0',s1a:'',s1b:'',pattern:'',picks:[],judge:'',sentence:'',need:'',source:'0',part:0});
  function progress(s){
    return {scale:valid(s.s1a)&&valid(s.s1b),pattern:valid(s.pattern),source:s.picks.length>=3,
      readback:judgments.includes(s.judge)&&valid(s.sentence)&&valid(s.need)};
  }
  const image='https://commons.wikimedia.org/w/index.php?title=File:CADAL06049130_華陽集·卷四十八~卷五十二.djvu&page=105';
  const plate=`<a href="${e(image)}" target="_blank" rel="noopener noreferrer">影印第 105 幅 ↗</a>`;
  function sources(m){
    const items=[], labels=new Map((m.nodes||[]).map(n=>[String(n.id),n.label]));
    if(isWang(m)){
      const a=W.Mat.text('practice1'), b=W.Mat.text('practice2');
      if(a)items.push({where:'练习材料一',title:a.title,text:a.text,ref:a.ref});
      if(b)items.push({where:'练习材料二',title:b.title,text:window.W8Evidence.epitaph(),
        ref:'王珪《華陽集》卷五十一《丹陽郡夫人李氏墓誌銘》，四庫全書本，维基文库录文，本课标点。纪年据 CADAL 06049130 第 105 幅正文首行补。'});
    }
    for(const [i,r] of m.edges.entries()){
      if(!valid(r.ref)||r.ref.trim()==='[n/a]')continue;
      const who=id=>labels.get(String(id))||String(id);
      items.push({where:`边表第 ${r.row??i+1} 行`,title:`${who(r.s)} → ${who(r.t)}｜${r.type||'未标类型'}`,
        text:r.ref,ref:`${name(m)} · ${isWang(m)?'CBDB 1845 号 · ':''}出处栏（据表转录，待查原书）`});
    }
    return items;
  }
  const same=(x,y)=>x.where===y.where&&x.text===y.text;
  function pair(m){
    const {all,g,rows,shown}=window.W8Opening.filtered(m,{off:[],memorial:true});
    return {all,g,rows,shown};
  }
  // 一表一份记录。v1 的全表标识有时实际取自公开节录，沿用原标识，另请核对。
  const fmt='w8-readback/v2';
  // 初稿的出处只写到卷次。仅在原文、篇题、位置均相同时补齐这一条的出处。
  function completeRef(p){
    const early='王珪《華陽集》卷五十一，四庫全書本，维基文库录文，本课标点。纪年据 CADAL 06049130 第 105 幅正文首行补。';
    if(p.where!=='练习材料二'||p.ref!==early||p.title!==W.Mat.text('practice2')?.title||
      p.text!==window.W8Evidence.epitaph())return p;
    return {...p,ref:early.replace('卷五十一，','卷五十一《丹陽郡夫人李氏墓誌銘》，')};
  }
  function decode(j){
    check(j&&[fmt,'w8-readback/v1'].includes(j.format),'记录版本不符');
    const m=W.Mat.get(j.mat);
    check(valid(j.mat)&&m?.kind==='network'&&m.id===j.mat,'请先载入对应边表');
    const s=blank(j.mat), old=j.format!==fmt;
    for(const k of ['stage','s1a','s1b','pattern','judge','sentence','need']){
      check(typeof j[k]==='string','记录字段有误');s[k]=j[k];
    }
    check(stages.includes(s.stage)&&(!s.judge||judgments.includes(s.judge)),'阶段或判断无效');
    check(Array.isArray(j.picks),'缺少出处列表');
    const list=sources(m);
    if(!old){
      check(j.count===m.edges.length&&j.title===name(m),'表名或行数不同');
      check(typeof j.source==='string'&&/^(0|[1-9]\d*)$/.test(j.source)&&+j.source<Math.max(1,list.length),'出处序号有误');
      check(Number.isSafeInteger(j.part)&&j.part>=0&&j.part<Math.max(1,split(list[j.source]?.text||'',52).length),'段号有误');
      s.source=j.source;s.part=j.part;
    }
    s.tab=String(stages.indexOf(s.stage));
    for(const p of j.picks){
      check(p&&['where','title','text','ref'].every(k=>typeof p[k]==='string')&&
        (p.note===undefined||typeof p.note==='string'),'摘录格式错误');
      const match=list.find(x=>same(x,p)||(old&&x.where==='练习材料二'&&p.where===x.where&&p.text===W.Mat.text('practice2').text));
      check(match&&(old||(match.ref===completeRef(p).ref&&match.title===p.title)),'摘录与材料不符');
      check(!s.picks.some(x=>same(x,match)),'摘录重复');
      s.picks.push({...match,note:p.note||''});
    }
    s.done=progress(s);return s;
  }
  function snapshot(s,m){
    const j={format:fmt,count:m.edges.length,title:name(m)};
    for(const k of Object.keys(blank()))j[k]=s[k];
    return j;
  }
  function markdown(s,m){
    const safe=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('|','&#124;').replace(/\r?\n/g,'<br>');
    const {all,g}=pair(m);
    const rows=[['图一 · 全部有效行 '+all.records,s.s1a],['图二 · 去掉纪念文字后 '+g.records,s.s1b],['挑的格局',s.pattern],
      ...s.picks.map((p,i)=>['原文'+('一二三四五六'[i]||i+1)+'（'+p.where+'）',p.title+'\n'+p.text+'\n'+p.ref+'\n我的批注：'+(p.note||'')]),
      ['判断',s.judge],['能写进论文的一句话',s.sentence],['还缺什么材料',s.need]];
    return `# 回读记录单（第八讲第六节）\n\n${safe(name(m))} · ${safe(m.id)} · 原表 ${m.edges.length} 行\n\n| 栏 | 内容 |\n|---|---|\n`+
      rows.map(([a,b])=>`| ${safe(a)} | ${safe(b)} |`).join('\n')+'\n';
  }
  function diagram(g,all){
    const detail=`${g.records} 行 · ${g.nodes.length} 点`;
    if(all.nodes.length>150)return `<div class="r-bars">${head(detail)}${window.W8Opening.band(g.records,all.records)}${line('大表按行数比例对照')}</div>`;
    const center=all.nodes.find(n=>all.edges.every(r=>[r.s,r.t].includes(n.id)))?.id;
    const pos=window.W8L.egoPos(all,center,320,220);
    const at=id=>pos[all.index.get(id)];
    const link=({s,t})=>`<line x1="${at(s)[0]}" y1="${at(s)[1]}" x2="${at(t)[0]}" y2="${at(t)[1]}"/>`;
    return `<svg viewBox="48 12 224 196" role="img" aria-label="${detail}">${g.edges.map(link).join('')}${g.nodes.map(n=>`<circle cx="${at(n.id)[0]}" cy="${at(n.id)[1]}" r="${n.id===center?8:all.nodes.length>45?2:4}"/>`).join('')}</svg>${head(detail)}`;
  }
  const field=(s,k,t,ph='')=>`<label class="r-write">${t}<textarea rows="2" data-field="${k}" placeholder="${e(ph)}">${e(s[k])}</textarea></label>`;
  const file=(what,types)=>`<label class="r-file">${what}<input aria-label="${what}" type="file" accept="${types}" data-load></label>`;
  const status=t=>`<p class="o-note" role="status">${e(t||'')}</p>`;
  function pager(k,i,n){
    return n<2?'':row(btn(k,(i+n-1)%n,'上一段',null,'','prev'),`${i+1} / ${n}`,btn(k,(i+1)%n,'下一段',null,'','next'));
  }
  class Finish extends Opening {
    setup(){
      this.classList.add('r-end');
      this.addEventListener('change',async ev=>{
        const input=ev.target,f=input.files?.[0];
        if(!f||!input.hasAttribute('data-load'))return;
        input.value='';
        try{
          const raw=await f.text();
          this.import(/\.json$/i.test(f.name)?JSON.parse(raw):parseConceptMd(raw));
        }catch(err){this.msg=(this.doc?'导入失败，保留原表。':'导入失败，保留原记录。')+(err instanceof SyntaxError?'请检查 JSON。':err.message);}
        this.render();
      });
    }
  }

  class Exercise extends Finish {
    terms=['边','自我中心网络'];
    initial=blank(EX);
    tabs=['读图','格局','回读','判断','记录'];
    setup(){
      super.setup();
      this.cache=new Map();
      this.addEventListener('input',ev=>{
        const t=ev.target;
        if(t.dataset.note!==undefined)this.s.picks[+t.dataset.note].note=t.value;
        else if(t.matches('textarea[data-field]'))this.s[t.dataset.field]=t.value;
        else return;
        this.sync();
        this.markSteps();
      });
      this.addEventListener('change',ev=>{
        if(ev.target.matches('textarea[data-field]'))ev.stopImmediatePropagation();
      },true);
      const original=this.packChanged;
      this.packChanged=()=>{this.cache.clear();this.hydrated=false;original();};
    }
    markSteps(){
      for(const b of this.querySelectorAll('[data-o=tab][aria-pressed]'))b.textContent=this.label(+b.dataset.v);
    }
    label(i){return this.tabs[i]+(this.s.done?.[stages[i]]?' ✓':'');}
    sync(){
      const s=this.s,prior=store.get(this.key,{})?.done;
      s.version=2;
      s.done=progress(s);
      store.set(this.key,s);
      if(this.mat()){
        const copy=snapshot(s,this.mat());
        this.cache.set(s.mat,copy);
        store.set(this.key+'/'+s.mat,copy);
      }
      if(JSON.stringify(prior)!==JSON.stringify(s.done))document.dispatchEvent(new CustomEvent('w8-through'));
    }
    mat(){const m=W.Mat.get(this.s.mat);return m?.kind==='network'?m:null;}
    save(){this.sync();this.render();}
    set(k,v){if(k==='stage')this.update('tab',String(stages.indexOf(v)));}
    import(j){
      const next=decode(j);
      this.s=next;
      this.cache.delete(next.mat);
      this.msg=j.format===fmt?'已恢复本机记录。':'已读旧版。请核对实际选表，墓志按 D14 补纪年。';
      this.sync();
    }
    update(k,v){
      const s=this.s,m=this.mat();
      this.msg='';
      if(k==='mat'){
        if(m)this.cache.set(s.mat,snapshot(s,m));
        const j=this.cache.get(v)||store.get(this.key+'/'+v,null);
        try{this.s=j?decode(j):blank(v);}catch{this.msg='旧记录与当前表不同，未恢复。';this.s=blank(v);}
        this.s.tab=s.tab;this.s.stage=s.stage;
      }else if(k==='tab'){s.stage=stages[v];s.tab=v;}
      else if(k==='pick'){
        const x=this.list[+s.source];
        if(x&&!s.picks.some(p=>same(p,x)))s.picks.push({...x,note:''});
      }else if(k==='remove')s.picks.splice(+v,1);
      else if(k==='source'){s.source=v;s.part=0;}
      else if(k==='part')s.part=+v;
      else if(k==='md')return download('回读记录单.md',markdown(s,m));
      else if(k==='backup')return download('回读记录单.json',JSON.stringify(snapshot(s,m),null,2),'application/json');
      else if(k==='clear'){
        if(!confirm('只清空本表的回读记录？'))return;
        this.s=blank(s.mat);
      }else s[k]=v;
      this.save();
      if(k==='pick')this.querySelector('[data-note]')?.focus({preventScroll:true});
      if(k==='remove')this.querySelector('[data-o=pick]')?.focus({preventScroll:true});
    }
    render(){
      if(!this.s)return;
      const m=this.mat();
      if(m&&!this.hydrated){
        const s=this.s;
        if(!s.done||!s.version){
          try{
            const j=store.get(this.key,null);
            if(j&&!j.version){
              this.s=decode({...j,format:'w8-readback/v1'});
              this.msg='旧版记录请核对实际选表。墓志纪年同 D14。';
            }
          }catch{this.msg='旧版格式或摘录有误，未载入。';this.s=blank(m.id);}
        }
        if(isWang(m))this.s.picks=this.s.picks.map(completeRef);
        this.s.version=2;
        this.s.done=progress(this.s);
        this.hydrated=true;
      }
      this.s.tab=String(Math.max(0,stages.indexOf(this.s.stage)));
      super.render();
      this.markSteps();
    }
    view(t){
      const s=this.s,m=this.mat();
      const options=W.Mat.list('network').map(n=>[n.id,name(n)]);
      if(!m)options.unshift([s.mat,'当前表未载入']);
      const selector=select('mat','边表',options,s.mat);
      if(!m)return selector+line('请从顶栏载入对应材料，或改选公开节录。原表记录仍留在本机。')+file('恢复记录','.json')+status(this.msg);
      const {all,g,rows,shown}=pair(m);
      const top=`<div class="r-top">${selector}${jump(['D01','D01','D14','D04','D00'][+s.tab],'讲解页')}</div>`;
      let main='';
      if(t==='读图'){
        const fig=(g,title,k)=>`<div>${cap(title)}${diagram(g,all)}${field(s,k,'在现存记录中……','写一句观察')}</div>`;
        main=`<div class="r-figs">${fig(all,'全部有效行','s1a')}${fig(g,'去掉纪念文字','s1b')}</div>`+
          line((m.id===EX?'节录只取 6 条纪念文字。全表共 97 条，须另导入。':'剔除 '+(rows.length-shown.length)+' 条纪念文字。')+'同端点的线可重叠，按行计。');
      }
      if(t==='格局'){
        const count=(re,rs)=>rs.filter(r=>re.test(r.type)).length;
        const a=count(/推薦|推荐/,shown),b=count(/彈劾|弹劾/,shown);
        const bar=(label,n)=>`<div class="r-count">${label}<b>${n} 行</b>${window.W8Opening.band(n,Math.max(1,all.records))}</div>`;
        main=box(cap('比较记录数 · 原表 '+m.edges.length+' 行')+bar('有效行',all.records)+bar('去掉纪念文字',g.records)+
          line('去掉后，类型含“推荐”的有 '+a+' 行，含“弹劾”的有 '+b+' 行，含正反两向。'),
          head('哪一处变化值得查证？')+field(s,'pattern','我挑的格局','留意表里的一行代表什么。')+line('可另选推荐和弹劾两类关系重做。'));
      }
      if(t==='回读'){
        this.list=sources(m);
        const x=this.list[s.source]||this.list[0];
        if(!x)return top+head('本表没有可读的出处。')+line('请补入出处列再导入。王珪的练习材料只随王珪边表显示。');
        const caption=p=>p.where==='练习材料一'?'练习一 · 《宋史》王珪传':
          p.where==='练习材料二'?'练习二 · 李氏墓志':p.where+' · '+p.title;
        const options=this.list.map((p,i)=>[i,(s.picks.some(q=>same(p,q))?'✓ ':'')+caption(p)]);
        const i=s.picks.findIndex(p=>same(p,x)), pieces=split(x.text,52),part=Math.min(s.part,pieces.length-1);
        const pos=`第 ${part*52+1}–${part*52+Array.from(pieces[part]).length} 字符（含标点、换行）`;
        const read=select('source','出处',options,s.source)+cap(pos)+`<blockquote>${e(pieces[part])}</blockquote>`+pager('part',part,pieces.length);
        const note=i<0?btn('pick','','选入这条'):`<div class="r-annotation"><label class="r-write">我的批注<textarea rows="2" data-note="${i}">${e(s.picks[i].note)}</textarea></label>`+btn('remove',i,'移除这条')+'</div>';
        main=box(read,line(e(x.ref))+(x.where==='练习材料二'?plate:'')+cap('已选 '+s.picks.length+' 条 · 目标 3 条')+note);
      }
      if(t==='判断'){
        main=box(head('这个格局从何而来？')+group('judge',judgments.map(x=>[x,x]),s.judge)+
          line(`已选 ${s.picks.length} 条。摘录有据，不代表判断已经成立。`)+btn('tab','2','核对出处'),
          field(s,'sentence','能写进论文的一句话','写清材料范围和限制')+field(s,'need','还缺什么材料'));
      }
      if(t==='记录'){
        main=box(head('回读记录单')+cap(e(name(m))+' · '+m.edges.length+' 行')+
          line('已记录 '+Object.values(progress(s)).filter(Boolean).length+' / 4 步。摘录按整条保存。')+
          row(btn('md','','导出 Markdown'),btn('backup','','备份 JSON')),
          head('接着上次的练习')+file('恢复记录','.json')+line('恢复会替换对应表的记录。请先备份，含自用材料的文件留在本机。')+btn('clear','','清空本表'));
      }
      return top+main+(this.msg?status(this.msg):'');
    }
  }

  const cases=[
    ['先问图上有谁','以王珪为中心收集的记录，能说明他在整个北宋政坛的位置吗？','一张自我中心网络','D03','尺度练习'],
    ['一行是不是一次交往？','王珪的社会关系全表有 97 行，连到 84 人。同一个人可以出现多次。','97 行　／　84 人','D05','回看词的上下文'],
    ['谁留下了这些记录？','全表有 73 行纪念文字。拿走这些文字，星形图就少了大半的线索。','73 行　／　97 行','D04','对照材料'],
    ['王珪为谁作志？','李氏的长女嫁给王珪。表中一条“作墓志”的关系，也让我们看见一门姻亲。','女二人：長適翰林學士、起居舍人王珪','D23','回读练习'],
    ['从模型回望史料','第九讲讨论历史人物模拟与历史仿真。设定一种机制，能否产生史料所见的格局？','史料 → 格局 → 回读','D04','建模与批评']
  ];
  class Conclusion extends Finish {
    terms=['远读','细读'];
    tabs=['选尺度','看格局','问来源','回原文','下一讲'];
    view(){
      const i=+this.s.tab||0,[q,body,key,id,link]=cases[i];
      const trail=['一人','84 人','73 行','一篇','第九讲'][i];
      return box(`<div class="r-seal"><small>0${i+1}　/　${this.tabs[i]}</small>${trail}</div>`,
        cap('第八讲 · 远看给出问题，回读给出论据')+`<h2>${q}</h2>`+
        `<blockquote>${key}</blockquote>`+(i===3?line('王珪《華陽集》卷五十一，李氏墓志节录'):i===4?line('仿真 · 机制 → 格局 → 与史料比较'):'')+
        `<p>${body}</p>`+row(jump(id,link),i===3?jump('D14','核墓志'):i===4?line('扩充部分甲八'):''));
    }
  }

  const fields={problem:'解决什么问题',classroom:'课堂例子',confusion:'容易混淆',history:'史学用途',alias:'原文与别称',where:'讲义位置'};
  function sections(t){
    const {problem,...rest}=t.fields;
    return [[fields.problem,problem],...t.paragraphs.map(p=>[p.startsWith('公式：')?'公式 · 纯文本近似，详见原表':'讲解',p]),
      ...Object.entries(rest).map(([k,v])=>[fields[k]||k,v])].flatMap(([kind,v])=>valid(v)?split(v,85).map(text=>({kind,text})):[]);
  }
  const flatten=doc=>doc.categories.flatMap(c=>c.terms.map(t=>({...t,group:c.label})));
  function validate(doc){
    check(Array.isArray(doc?.categories)&&(!('intro' in doc)||typeof doc.intro==='string')&&
      (!('previous' in doc)||(Array.isArray(doc.previous)&&doc.previous.every(valid))),'缺少分组或说明格式错误');
    const seen=new Set();
    for(const c of doc.categories){
      check(valid(c?.label)&&Array.isArray(c.terms),'分组格式有误');
      for(const t of c.terms){
        check(valid(t?.term)&&!seen.has(t.term)&&typeof t.en==='string'&&Array.isArray(t.paragraphs)&&t.paragraphs.every(valid)&&
          t.fields&&typeof t.fields==='object'&&!Array.isArray(t.fields)&&Object.values(t.fields).every(x=>typeof x==='string')&&
          (!('formula' in t)||typeof t.formula==='boolean')&&sections(t).length,'词条重复、空白或字段有误');
        check(DATA.pages.some(p=>p.id===t.first_slide&&p.id!=='D25'),'首见页缺失或无效');
        seen.add(t.term);
      }
    }
    check(seen.size,'未读到词条');
    return doc;
  }
  function search(doc,s){
    const q=(s.q||'').trim().toLowerCase();
    if(s.exact)return flatten(doc).filter(t=>t.term===s.q&&(!s.category||s.category===t.group));
    return flatten(doc).filter(t=>(!s.category||t.group===s.category)&&
      [t.term,t.en,...Object.values(t.fields),...t.paragraphs].some(x=>x.toLowerCase().includes(q)))
      .sort((a,b)=>priority(a)-priority(b));
    function priority(t){
      if(!q)return 0;
      const names=[t.term.toLowerCase(),t.en.toLowerCase()];
      return names.includes(q)?0:names.some(k=>k.includes(q))?1:2;
    }
  }
  class Glossary extends Finish {
    tabs=['查词','读法','导入'];
    terms=[];
    initial={tab:'0',q:'',exact:false,category:'',word:'',part:0,intro:0};
    setup(){
      super.setup();
      try{this.doc=validate(store.get('concepts',DATA.glossary));}
      catch{this.doc=DATA.glossary;this.s={...this.initial};this.msg='旧稿不完整，显示课程表。';}
      this.addEventListener('input',ev=>{
        if(ev.target.dataset.field==='query'&&!ev.isComposing)this.filter(ev.target);
      });
      this.addEventListener('compositionend',ev=>{if(ev.target.dataset.field==='query')this.filter(ev.target);});
      this.addEventListener('change',ev=>{if(ev.target.dataset.field==='query')ev.stopImmediatePropagation();},true);
    }
    filter(input){
      this.s.exact=false;this.s.q=input.value;this.s.part=0;this.s.word='';
      this.querySelector('.r-results').innerHTML=this.results();
      store.set(this.key,this.s);
    }
    rememberLookup(){
      const doc=this.doc,state={...this.s};
      // 学生另导入或恢复词表时，不能用先前的返回位置覆盖新表。
      return ()=>{
        if(this.doc!==doc)return;
        this.s={...state};
        this.save();
      };
    }
    lookup(word){
      this.s={...this.initial,word,q:word,exact:true};
      this.save();
    }
    import(doc){
      this.doc=validate(doc);store.set('concepts',doc);
      this.s={...this.initial,tab:'2'};this.msg='已导入 '+flatten(doc).length+' 条。';this.save();
    }
    update(k,v){
      if(k==='reset'){
        store.del('concepts');this.doc=DATA.glossary;this.s={...this.initial,tab:'2'};this.msg='已恢复课程原表。';
      }else if(k==='again')this.s={...this.initial};
      else{
        if(k==='category'||k==='word')this.s.part=0;
        if(k==='category')this.s.word='';
        this.s[k]=v;
      }
      this.save();
      if(k==='again')this.querySelector('[data-field=query]')?.focus();
    }
    render(){
      super.render();
      this.querySelector('.o-terms').innerHTML=line((this.doc===DATA.glossary?'课程原表':'本机导入稿')+' · '+flatten(this.doc).length+' 条。首见按页表登记。');
    }
    results(){
      const s=this.s, hits=search(this.doc,s);
      if(!hits.length)return head('没有匹配的概念。')+line(s.exact?
        '当前范围内没有“'+e(s.q)+'”的同名词条。修改关键词可搜索近似词与释文。':'试换关键词、分组，或清除查询。');
      const t=hits.find(x=>x.term===s.word)||hits[0], parts=sections(t);
      const i=Math.min(+s.part||0,parts.length-1), section=parts[i];
      s.word=t.term;
      return box(select('word',hits.length+' 条',hits.map(x=>[x.term,x.term+' · '+x.en]),t.term)+
        cap(e(t.group))+head(e(t.term))+line(e(t.en))+jump(t.first_slide,'首见页'),
        cap(e(section.kind))+`<p class="r-meaning">${e(section.text)}</p>`+pager('part',i,parts.length));
    }
    view(t){
      const s=this.s,doc=this.doc;
      if(t==='导入')return box(head('换用本机修订稿')+line('可用分组 Markdown 或 JSON。每条需要首见页。导入只在本页生效。')+
        file('导入概念表','.md,.txt,.json'),head('课程原表')+line('五组共 34 条。恢复后清除本页导入稿。')+
        btn('reset','','恢复课程原表')+status(this.msg));
      if(t==='读法'){
        const parts=[doc.intro,...(doc.previous||[])].flatMap(v=>split(v||'',95));
        const i=Math.min(+s.intro||0,parts.length-1);
        return head('怎样读这张表？')+`<p class="r-meaning">${e(parts[i]||'先选一组，或直接检索中英文和释文。')}</p>`+pager('intro',i,parts.length);
      }
      const groups=doc.categories.filter(c=>c.terms.length).map(c=>[c.label,c.label]);
      return `<div class="r-search"><input type="search" aria-label="搜索概念" placeholder="中文、英文或释文" data-field="query" value="${e(s.q)}">
        ${select('category','分组',[['','全部'],...groups],s.category)}${btn('again','','清除')}</div>
        <div class="r-results" aria-live="polite">${this.results()}</div>`;
    }
  }
  window.W8Closing={blank,progress,decode,sources,markdown,pair,snapshot,validate,search,sections,flatten};
  register('readback-through',Exercise);
  register('hero-end8',Conclusion);
  register('concept-table',Glossary);
})();
