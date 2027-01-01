/* 第十二周 D20、D29、D21、D22、D24。候选，未经教师确认。 */
(() => {
  'use strict';
  const {esc:h,DATA,register,store,download,pageById,parseConceptMd}=window.Deck;
  const {frame,D,L,Through,unknown}=window.W12;
  const {First,button:b,tabs,pick,line,link,reader,sheet,zoom,small,words}=frame;
  const row=(...x)=>`<div class="f-row">${x.join('')}</div>`;
  const pair=(...x)=>`<div class="f-life close-pair">${x.join('')}</div>`;
  const box=(label,content)=>`<article><small>${h(label)}</small>${content}</article>`;
  const p=text=>`<p>${h(text)}</p>`;
  const check=(k,v,label,on)=>`<label><input type="checkbox" data-field="${k}${v}" ${on?'checked':''}> ${h(label)}</label>`;
  const step=(key,i,n)=>row(b(key+'Prev',0,'上一段',null,i?'':'disabled'),`<small>${i+1} / ${n}</small>`,b(key+'Next',0,'下一段',null,i+1<n?'':'disabled'));
  const old=id=>store.get('page:'+id,{})||{};
  const flip=(a,v)=>a.includes(v)?a.filter(x=>x!==v):[...a,v].sort();
  const bound=(v,n)=>Math.max(0,Math.min(n-1,Number.isInteger(v)?v:0));
  const fileButton=(text,types)=>b('choose',0,text)+`<input type="file" hidden data-field="file" accept="${types}" aria-label="${text}">`;
  const notice=msg=>`<p class="f-warn" role="status">${h(msg)}</p>`;
  const defs={生命周期:'一个软件从规划、设计、开发、测试到部署和维护的全过程。',变异体:'把原程序改动一处得到的版本。',变异得分:'被测试检出的变异体数占变异体总数的比例。',覆盖率:'这里指执行过的代码行占可执行行数的比例。'};
  Object.assign(small,defs);
  for(const w of Object.keys(defs))if(!words.includes(w))words.push(w);
  class EndPage extends First{
    render(){
      super.render();
      this.classList.add('endpage');
      for(const t of this.querySelectorAll('textarea[data-field]'))t.value=this.textValue(t.dataset.field);
    }
    act(k,v,t){
      if(k==='choose')return this.querySelector('[type=file]').click();
      if(k==='file'){
        const f=t.files[0];t.value='';
        if(f)return this.loadFile(f);
        return;
      }
      if(k==='read')return reader(this,v);
      if(k==='jump'){
        const deck=document.querySelector('deck-container');
        const kind=Object.keys(DATA.deck.entries).find(x=>DATA.deck.entries[x].page===this.pid);
        const target=alias(v);
        if(!target||target===this.pid)return;
        if(kind)deck.returnTo[kind]=target;
        if(target===v)deck.go(v);
        else location.hash=v;
        return;
      }
      this.change(k,v);
    }
  }

  // 讲义结语是条件示例。实录只为工具、材料和本次运行提供依据。
  const refs=['prompts','commits','tests'];
  function declaration(s){
    const input={...D.declaration,terms_checked:false,attachments:refs.filter(x=>s.att.includes(x)&&(x!=='tests'||s.tests)),
      tests:s.tests?{description:'以已知尺寸和随机生成的尺寸对分片结果',passed:true}:null};
    const obj=L.exportDraft(input,{include:{tests:s.tests}});
    return {...obj,example:'讲义结语的教学构造。审阅和测试次序为假设，不能据此证明实录中的先后或授权。',includeTests:s.tests};
  }
  class Declaration extends EndPage{
    labels=['拟稿','随附记录','核实录'];
    start(){const a=old('D20');return {tab:0,tests:a.tests??true,att:a.att||[]};}
    heading(){return '哪句话要有测试记录？';}
    from(){return '结语 · '+['教学构造，按选择生成','课程论文使用说明','R-10 留件'][this.s.tab];}
    words(){return ['编程智能体','提交','属性测试'];}
    change(k,v){
      if(k==='test0')this.set({tests:!this.s.tests});
      if(k.startsWith('att'))this.set({att:flip(this.s.att,refs[+k.slice(3)])});
      if(k==='save')download('使用说明_代码部分.json',JSON.stringify(declaration(this.s),null,2),'application/json');
    }
    view(){
      const s=this.s,d=declaration(s);
      if(s.tab===1)return pair(
        box('正文里的附件编号 · 按需勾选',refs.map((v,i)=>check('att',i,['附件一　关键提示','附件二　提交历史','附件三　测试与运行日志'][i],s.att.includes(v))).join('')+
          line('第三处引用随测试句出现。更改勾选后回“拟稿”看正文。')),
        box('用 AI 写代码时须随附',p('关键提示词、问题序列、原始生成内容、作者后续修改的过程记录，以及相关代码片段。')+
          line('正文可以不列附件编号。导出的示例只含草稿和输入，仍须另交这些记录。')))+
          p('讲义结语 · 代码部分只是完整使用说明的一段。');
      if(s.tab===2)return pair(
        box('先查本机输出',p('③ 已拼图。④ 分片函数改错后两条失败，改回后三条通过。这次推送未查到三平台运行。')+row(b('read','cp3','③ 拼图'),b('read','cp4','④ 分片'))),
        box('再查运行次序',p('⑥ 打包分支通过三平台检查。⑤ 随后才补测解析，留有本机六条通过的记录。')+row(b('read','cp6','⑥ 打包'),b('read','cp5','⑤ 解析'))))+
        line(D.declaration.commits.join(' · '))+p('实录不能证明“全部通过后方才使用”。材料使用条款也须另核。');
      return row(check('test',0,'假设测试全部通过后才使用',s.tests),b('save',0,'导出草稿'))+
        `<div class="draft">${h(d.text)}</div>`+
        notice(s.tests?'':'没有测试，就不能写“全部通过后方才使用”。')+
        line('教学示例，先后次序为假设。编号可选，生成记录与相关代码须随附。');
    }
  }
  register('w12-decl',Declaration);

  const cps=D.static.checkpoints;
  const commit=['','ca7dd98','a2d4511','1aeca8c','a0b9bb9','c0ebc0c'];
  const outcomes=[
    '先问八个问题。答复后，七步计划改为五步，另列两个默认假设。这一步没有提交。',
    '用 uv 建项目，装入 requests 和 Pillow。锁文件记录解析结果，.env 只写变量名并列入忽略清单。',
    '下载 96 块，拼成 6144 × 4096 的图。静态检查报一处异常捕获范围过宽，加了忽略标记才通过，原问题仍在。',
    '本机 3 条通过。故意改错边缘宽后 2 条失败，改回后 3 条通过。这次推送未查到持续集成运行，原因未明。三平台首次运行见⑥。',
    'atheris 安装失败。Hypothesis 随机输入发现两处崩溃。修复后 60 秒内 106391 次未崩溃。定向试畸形网址才找到第三处。修复后 6 条通过，再跑 60 秒，107431 次未崩溃。',
    '打出 macOS 单文件。三平台检查通过后合并。评审命令第一次报错，合并后另开会话补录。⑤ 随后录制，提交留在 package 分支。'
  ];
  const cpKey=i=>'cp'+i;
  const count=(mine,pre,n)=>Array.from({length:n},(_,i)=>mine[pre+i]?.trim()).filter(Boolean).length;
  function markdown({mine,todo}){
    return '# 一个小工具的六个检查点\n\n'+cps.map((c,i)=>`## ${c.id} ${c.name}\n\n${mine[cpKey(i)]||'（未填）'}`).join('\n\n')+
      '\n\n## 五个阶段（D00 我的工具）\n\n'+D.static.lifecycle.stages.map((st,i)=>`- ${st}：${mine['stage'+i]||''}`).join('\n')+(todo?'\n\n'+todo:'')+'\n';
  }
  class Checkpoints extends EndPage{
    labels=['实录','我的记录','导出与恢复'];
    start(){return {tab:0,at:bound(old('D29').at,6)};}
    heading(){return '一个小工具的六个检查点';}
    from(){return '贯穿 · 扩充乙〇、乙七';}
    words(){return [['提交','持续集成','分支'],['生命周期','测试用例'],['JSON','密钥']][this.s.tab];}
    textValue(){return Through.get().mine[cpKey(this.s.at)]||'';}
    showPage(){this.render();}
    edit(t){
      if(t.dataset.field!=='note')return;
      const r=Through.get();r.mine[cpKey(this.s.at)]=t.value;
      Through.save(r);
      this.querySelector('[data-count]').textContent=this.counter();
      this.querySelector('[data-do=at][aria-pressed=true]').textContent=this.number(this.s.at);
      this.querySelector('[data-feedback]').textContent=this.textValue()===t.value?'':'本机未能保存，请另存文字。';
      this.msg='';
    }
    counter(){const r=Through.get().mine;return `已填 ${count(r,'cp',6)} / 6　·　D00 已填 ${count(r,'stage',5)} / 5`;}
    number(i){return cps[i].id+(Through.get().mine[cpKey(i)]?.trim()?' ✓':'');}
    async loadFile(f){
      const n=this.seq=(this.seq||0)+1;
      try{
        if(f.size>4000000)throw Error();
        const data=await f.text();
        if(this.seq!==n)return;
        const r=Through.parse(data);
        this.pending=r;
        this.msg=`待恢复 ${count(r.mine,'cp',6)} 个检查点、${count(r.mine,'stage',5)} 个阶段。确认后替换全部记录。`;
      }catch{
        this.pending=null;this.msg='格式不符，未恢复，原记录保留。';
      }
      this.render();
    }
    change(k,v){
      if(k==='at')this.set({at:+v});
      if(k==='md')download('贯穿记录.md',markdown(Through.get()));
      if(k==='json')download('w12-贯穿记录.json',Through.exportJson(),'application/json');
      if(k==='restore'||k==='cancel'){
        if(k==='restore'&&this.pending){
          Through.save(this.pending);
          this.msg=JSON.stringify(this.pending)===JSON.stringify(Through.get())?'已恢复。可回 D00 和 D05 核读。':'本机保存失败，请检查存储空间。';
        }else this.msg='已取消，保留原记录。';
        this.pending=null;this.render();
      }
      if(k==='requirement')sheet(this,'两句需求',()=>p(D.static.b_line_requirement)+line('扩充乙七 · 需求原文'));
    }
    view(){
      const i=this.s.at,cp=cps[i];
      const top=`<div class="cp-list">${cps.map((c,j)=>b('at',j,this.number(j),i===j,`aria-label="检查点${c.id} ${c.name}"`)).join('')}</div>`+
        row(`<h2>${cp.id} ${h(cp.name)}</h2>`,`<small data-count>${this.counter()}</small>`);
      if(this.s.tab===2)return `<h2>${this.counter()}</h2>`+pair(
        box('导出本机全部记录',row(b('md',0,'Markdown'),b('json',0,'JSON'))+line('Markdown 供阅读，JSON 可恢复。请勿填写私人材料或密钥。')),
        box('从 JSON 恢复',this.pending?row(b('restore',0,'确认替换'),b('cancel',0,'取消')):fileButton('选择贯穿记录','.json')))+notice(this.msg);
      if(this.s.tab===1)return top+`<label for="checkpoint">这一步做什么，用什么工具，怎样知道做对了？</label><textarea data-field="note" id="checkpoint" rows="4"></textarea><p role="status" data-feedback></p>`+
        line('本机保存。① 与 D05 共用，D00 的五个阶段另记。请勿写入密钥。');
      const repo=D.recordings['R-10'].repo;
      return top+`<div class="draft">${h(outcomes[i])}</div>`+
        row(b('read','cp'+(i+1),'回放 '+cp.id),i===5?b('read','cp6b','评审补录'):'',commit[i]?link(repo+'/commit/'+commit[i],commit[i]):b('requirement',0,'需求原文'))+
        row('讲解页',...cp.pages.map(id=>b('jump',id,id)))+
        line(i===4?'⑤ 在⑥之后录制，未并入主线。原摘要合写三处，此处按逐行记录拆开。':'tiny-tiles-demo · R-10 预存回放，按教学次序排列。');
    }
  }
  register('w12-thru',Checkpoints);

  // 检索只更换当前卡片，不让输入框在中文组词期间失去焦点。
  const clean=s=>s.trim().toLowerCase();
  const short=(s,n=26)=>Array.from(s).length>n?Array.from(s).slice(0,n).join('')+'…':s;
  function parts(s,limit=204){
    const out=[];let t='',width=0;
    for(const ch of s){
      const w=ch.codePointAt(0)>127?2:1;
      if(width+w>limit){out.push(t);width=0;t='';}
      t+=ch;width+=w;
    }
    if(t)out.push(t);
    return out;
  }
  function sections(rows){
    return rows.filter(([,v])=>v?.trim()).flatMap(([key,v])=>parts(v).map(x=>[key,x]));
  }
  const query=(s,label)=>`<input data-field="q" type="search" aria-label="${label}" placeholder="${label}" value="${h(s.q)}">`;
  function listNav(list,i){
    if(!list.length)return row('没有找到。',b('clear',0,'清空筛选'));
    return (Array.from(list[i]).length>10?line(short(list[i],48)):'')+row(pick('item','条目',list.map((x,j)=>(j+1)+'　'+short(x)),i),`<small>共 ${list.length} 条</small>`);
  }
  function paragraph(rows,index,key='part'){
    const i=bound(index,rows.length),[label,body]=rows[i];
    return `<div class="draft reading"><small>${h(label)}</small>${p(body)}</div>`+step(key,i,rows.length);
  }
  class Lookup extends EndPage{
    connectedCallback(){
      super.connectedCallback();
      this.addEventListener('compositionend',e=>this.edit(e.target));
    }
    edit(t){
      if(t.dataset.field!=='q'||t.matches(':disabled'))return;
      this.set({q:t.value,item:0,part:0,anchor:0},false);
      const next=document.createElement('div');
      next.innerHTML=this.view();
      this.querySelector('.hits').replaceWith(next.querySelector('.hits'));
    }
    change(k,v){
      if(k==='q')return;
      if(k==='clear')return this.set({filter:0,q:'',part:0,item:0,anchor:0});
      if(k==='item'||k==='filter')return this.set({[k]:+v,item:k==='item'?+v:0,part:0,anchor:0});
      if(k==='anchor')return this.set({anchor:+v});
      if(k==='partNext'||k==='partPrev')return this.set({part:this.s.part+(k==='partNext'?1:-1)});
      this.command(k,v);
    }
  }
  const course=DATA.glossary;
  const flat=doc=>doc.categories.flatMap(c=>c.terms.map(t=>({...t,group:c.label})));
  function wordParts(t){
    const c=flat(course).find(x=>x.term===(t.concept||t.atoms[0]));
    return sections([
      ...t.lecture.map(x=>['讲义 · '+x.section,x.gloss_short]),
      ['甲〇 · '+(t.group||'背景词'),t.gloss_long],['名称',t.names],['演示中看哪里',t.seen_in_demo],
      ...(t.senses||[]).map(x=>[x.atom+' · '+x.sense_id+(x.used?'':'（本讲不用）'),x.gloss]),
      ['概念原表',c?.paragraphs[0]]
    ]);
  }
  function evidence(a){
    if(!a||a.status!=='ready')return {};
    const src=a.source,atom=a.atom;
    if(src.includes('截图')||src==='R-03'||src==='R-13'){
      const file=src.startsWith('R-10')?'R-10_pr1.png':src==='R-03'?'dezoomify-web.png':src==='R-13'?'R-13_step3-6.png':
        atom==='发布'?'R-01_releases.png':'R-01_github-home.png';
      return {image:D.recordings[src.slice(0,4)].images.find(s=>s.endsWith('/'+file)),file};
    }
    const rec={'R-01':'R-01','现场；兜底 R-11':'R-11','R-10 ②':'cp2','R-10 ③':'cp3','R-10 ⑥':'cp6','R-04':'R-04','R-09':'R-09','R-12':'R-12',
      'dezoomify-rs AGENTS.md':'rules','dezoomify-rs CI.yml':'ci','dezoomify-rs Cargo.toml':'config','页面读 Cargo.lock':'lock'}[src];
    const cue=({R11:{git:'git init',仓库:'ls -a',提交:'git log',隐藏文件:'ls -a',文件后缀:'ls -a'},cp2:{依赖:'uv add requests',环境:'.venv',隐藏文件:'ls -la',锁文件:'uv.lock'},cp3:{JSON:'@context',推送:'--push'},cp6:{分支:'git switch',合并:'gh pr merge',可执行文件:'ls -lh dist/'},
      R04:{构建:'cargo build --locked'},R09:{编译:'Checking',类型:'error['},R12:{编译:'Compiling',构建:'cargo test'},lock:{库:'reqwest',依赖:'dependencies'},ci:{持续集成:'matrix'}})[rec?.replace('-','')]?.[atom];
    return {rec,cue};
  }
  const matchWord=(t,filter,q)=>[true,t.level==='A',!!t.senses?.length,t.level==='产品名'][filter]&&
    (!q||[t.word,...t.atoms,t.names,t.gloss_long,t.seen_in_demo,...t.lecture.flatMap(x=>[x.section,x.gloss_short]),...(t.senses||[]).map(x=>x.gloss)].join(' ').toLowerCase().includes(q));
  function meanings(t){
    return pair(...t.senses.map(x=>box(x.atom+' · '+x.sense_id,p(x.gloss)+
      (x.source==='待回写甲〇'?line('待回写甲〇'):'')+(x.used?'':line('本讲不用此义')))));
  }
  class Words extends Lookup{
    labels=['查词','看出处','自测','生词簿'];
    start(){
      const prev=old('D21');
      return {tab:0,q:prev.q||'',filter:Math.max(0,['all','A','poly','prod'].indexOf(prev.only)),item:0,part:0,anchor:0,quiz:0,reveal:false,reply:'',qpart:0,mpart:0,mine:0,note:''};
    }
    heading(){return '同一个词，在这里指什么？';}
    from(){return '词语页 · 讲义小字与扩充甲〇';}
    words(){return ['接口','依赖','仓库'];}
    showPage(){this.msg='';this.render();}
    textValue(){return this.s.reply;}
    edit(t){
      const k=t.dataset.field;
      if(k==='note'||k==='reply')this.set({[k]:t.value},false);
      else super.edit(t);
    }
    list(){const {filter,q}=this.s;return D.terms.filter(t=>matchWord(t,filter,clean(q)));}
    command(k,v){
      const s=this.s, a=this.list()[s.item]?.anchors[s.anchor];
      if(k==='locate'){const {rec,cue}=evidence(a);return reader(this,rec,cue);}
      if(k==='zoom')return zoom(this,evidence(a).image);
      if(k==='nextWord')this.set({quiz:(s.quiz+1+Math.floor(Math.random()*(D.terms.length-1)))%D.terms.length,reveal:false,reply:'',qpart:0});
      if(k==='reveal')this.set({reveal:!s.reveal});
      if(k==='mine')this.set({mine:+v,mpart:0});
      if(k==='add'){
        const w=s.note.trim();
        if(!w){this.msg='请先填一个词。';return this.render();}
        const before=unknown.get().length;unknown.add(w,this.pid);
        const i=unknown.get().findIndex(x=>x.word===w);
        this.msg=i<0?'本机未能保存。':i<before?'已经登记过。':'已登记。';
        this.set({mine:Math.max(i,0),note:i<0?s.note:'',mpart:0});
      }
      if(k==='save')download('我不懂的词.md','# 我不懂的词\n\n'+unknown.get().map(m=>`- ${m.word}（${m.page}，${m.at}）`).join('\n')+'\n');
    }
    change(k,v){
      if(k==='minePartNext'||k==='minePartPrev')return this.set({mpart:this.s.mpart+(k==='minePartNext'?1:-1)});
      if(k==='quizNext'||k==='quizPrev')return this.set({qpart:this.s.qpart+(k==='quizNext'?1:-1)});
      super.change(k,v);
    }
    view(){
      const s=this.s;
      if(s.tab===3){
        const mine=unknown.get(),i=bound(s.mine,mine.length),m=mine[i];
        return row(`<input data-field="note" placeholder="补一个词" aria-label="补一个词" value="${h(s.note)}" maxlength="60">`,b('add',0,'登记'))+
          (m?pick('mine','已登记 '+mine.length+' 条',mine.map(x=>short(x.word)),i)+
            paragraph(sections([[m.page+' · '+m.at,m.word]]),s.mpart,'minePart'):'从详查页登记的词也会出现在这里。')+
          row(b('save',0,'导出 Markdown'),notice(this.msg));
      }
      if(s.tab===2){
        const t=D.terms[s.quiz],r=wordParts(t),i=bound(s.qpart,r.length);
        return row(`<h2>${h(t.word)}</h2>`,b('nextWord',0,'换一个词'))+
          `<textarea rows="2" aria-label="我的理解" placeholder="先写下自己的理解" data-field="reply"></textarea>`+
          row(b('reveal',0,s.reveal?'收起释义':'翻开释义'))+(s.reveal?paragraph(r,i,'quiz'):line('按甲〇自测，翻卡后比对自己的写法。'));
      }
      const list=this.list(),i=bound(s.item,list.length),t=list[i];
      let body=listNav(list.map(x=>x.word),i);
      if(t&&s.tab===0){
        body+=s.filter===2?meanings(t):paragraph(wordParts(t),s.part);
      }else if(t){
        const a=t.anchors[s.anchor],ev=evidence(a);
        if(a){
          body+=row(pick('anchor','定位',t.anchors.map(x=>x.page+' · '+x.atom+(x.sense?'（'+x.sense+'）':'')),s.anchor),
            b('jump',a.page,'到 '+a.page),ev.rec?b('locate',0,'读留件'):'')+
            p(a.source+' · '+a.where+(a.status==='planned'?'（待课前录制）':''))+
            (ev.image?`<figure><img alt="${h(ev.file)}" src="${h(ev.image)}"><figcaption>${h(ev.file)} ${b('zoom',0,'分区放大')}</figcaption></figure>`:'');
        }else body+=p('没有单列演示定位。')+line(wordParts(t)[0][0]);
      }
      return row(query(s,'词或释义'),pick('filter','范围',['全部','A 级','同词异义','产品名'],s.filter))+`<div class="hits">${body}</div>`;
    }
  }
  register('w12-words',Words);

  const alias=id=>DATA.pages.find(p=>p.id===id||p.aliases?.includes(id))?.id;
  const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
  const strings=v=>Array.isArray(v)&&v.every(x=>typeof x==='string');
  function valid(doc){
    if(!obj(doc)||!Array.isArray(doc.categories)||!doc.categories.length||
      !strings(doc.previous??[])||typeof (doc.intro??'')!=='string')return false;
    return doc.categories.every(c=>obj(c)&&typeof c.label==='string'&&c.label.trim()&&
      Array.isArray(c.terms)&&c.terms.length&&c.terms.every(t=>obj(t)&&typeof t.term==='string'&&t.term.trim()&&
        typeof t.en==='string'&&strings(t.paragraphs)&&obj(t.fields)&&strings(Object.values(t.fields))&&
        [...t.paragraphs,...Object.values(t.fields)].some(s=>s.trim())&&
        (t.formula===undefined||typeof t.formula==='boolean')&&
        Object.keys(t.fields).every(k=>['alias','where','problem','classroom','confusion','history'].includes(k))&&
        (t.first_slide==null||!!alias(t.first_slide))));
  }
  function conceptParts(t){
    const f=t.fields;
    return sections([...(t.paragraphs.map(v=>['释义',v])),['英文',t.en],['别称',f.alias],['讲义位置',f.where],['要解决的问题',f.problem],
      ['课堂例子',f.classroom],['容易混淆',f.confusion],['历史研究中的用法',f.history],['分组',t.group],['词名',t.term]]);
  }
  class Concepts extends Lookup{
    labels=['查概念','表前说明','本机导入'];
    start(){
      const saved=store.get('concepts',null);
      this.doc=valid(saved)?saved:course;
      return {tab:0,q:'',filter:0,item:0,part:0,info:0};
    }
    heading(){return this.doc===course?'概念讲解表':'本机概念表';}
    from(){return '附录 · '+this.doc.categories.length+' 组，'+flat(this.doc).length+' 条';}
    words(){return ['提交','分支','依赖'];}
    async loadFile(f){
      const seq=this.seq=(this.seq||0)+1;
      try{
        if(f.size>3000000)throw Error();
        const raw=await f.text();
        if(seq!==this.seq)return;
        const doc=/\.json$/i.test(f.name)?JSON.parse(raw):parseConceptMd(raw);
        if(!valid(doc))throw Error();
        store.set('concepts',doc);
        if(JSON.stringify(store.get('concepts',null))!==JSON.stringify(doc))throw Error();
        this.doc=doc;this.msg=`已导入 ${flat(doc).length} 条。到“查概念”阅读。`;
        this.set({...this.start(),tab:2});
      }catch{
        this.msg='导入失败，保留原表。请检查分组、内容和页面编号。';this.render();
      }
    }
    command(k){
      if(k==='reset'){
        this.seq=(this.seq||0)+1;
        store.del('concepts');this.msg=store.get('concepts',null)?'未能恢复，请检查本机存储。':'已恢复课程原表。';
        this.set({...this.start(),tab:2});
      }
      if(k==='infoPrev'||k==='infoNext')this.set({info:this.s.info+(k==='infoPrev'?-1:1)});
    }
    view(){
      const s=this.s,d=this.doc;
      if(s.tab===2)return pair(
        box('替换本机概念页',p('选 Markdown 或 JSON 文件。载入成功后，本机概念页改用这份表。')+fileButton('选择概念表','.md,.txt,.json')),
        box('课程原表 · 6 组 40 条',p('其他页的简释和详查仍用课程原表。恢复时会清除本机导入的副本。')+b('reset',0,'恢复课程原表')))+notice(this.msg);
      if(s.tab===1){
        const rows=sections([['表前说明',d.intro],...(d.previous||[]).map(x=>['前几周已讲',x])]);
        return rows.length?paragraph(rows,s.info,'info'):p('本表没有表前说明。');
      }
      const q=clean(s.q),list=flat(d).filter(t=>(!s.filter||t.group===d.categories[s.filter-1]?.label)&&
        [t.term,t.en,...Object.values(t.fields),...t.paragraphs].join(' ').toLowerCase().includes(q));
      const i=bound(s.item,list.length),t=list[i],id=alias(t?.first_slide);
      let body=listNav(list.map(x=>x.term),i);
      if(t)body+=paragraph(conceptParts(t),s.part)+
        row(id?b('jump',t.first_slide,'首见 '+t.first_slide+(id!==t.first_slide?' → '+id:'')):line('首次出现页待定'),
          t.formula?line('公式为纯文本近似，请对照原表。'):line(short(t.group)));
      return row(query(s,'术语、英文或释义'),pick('filter','分组',['全部',...d.categories.map(x=>short(x.label,14))],s.filter))+
        `<div class="hits">${body}</div>`;
    }
  }
  register('w12-concepts',Concepts);

  // 只重算 g1 存活的四个改写，原始检出数和改动行由留件提供。
  const m=D.mutmut;
  const diffs=m.survived_g1.trim().split('== ').slice(1).map(x=>x.trimEnd().split('\n'));
  const changes=['range(0, H, t) → range(0, t)','append(…) → append(None)','W − x → W + x','H − y → H + y'];
  const checks=['面积和 · 5 × 3','第三块 · 5 × 3','块数 · 7 × 7'];
  function mutant(index,W,H,t){
    const out=[];
    for(let y=0;y<(index===0?t:H);y+=index===0?1:t){
      for(let x=0;x<W;x+=t)out.push(index===1?null:[x,y,Math.min(t,index===2?W+x:W-x),Math.min(t,index===3?H+y:H-y)]);
    }
    return out;
  }
  function compare(index){
    const arr=mutant(index,5,3,2);
    return [arr.every(Boolean)?arr.reduce((n,[,,w,h])=>n+w*h,0):'无法求和',arr[2]?.join(', ')||'空值',mutant(index,7,7,2).length];
  }
  const expected=[15,'4, 0, 1, 2',16];
  function calculate(add){
    const killed=changes.map((_,i)=>add.some(j=>compare(i)[j]!==expected[j]));
    return {killed,k:m.groups[0].killed+killed.filter(Boolean).length};
  }
  const percent=(a,n)=>(100*a/n).toFixed(1)+'%';
  function listing(owner,label,text){
    const lines=text.split('\n').flatMap((t,i)=>parts((i+1)+'  '+t,32));
    let at=0;
    sheet(owner,label,k=>{
      if(k==='backward')at-=7;
      if(k==='forward')at+=7;
      return `<code class="f-code">${h(lines.slice(at,at+7).join('\n'))}</code>`+
        row(b('backward',0,'上段',null,at?'':'disabled'),b('forward',0,'下段',null,at+7<lines.length?'':'disabled'))+
        line('行号从 1 开始，长行折读。');
    });
  }
  class Mutation extends EndPage{
    labels=['三组结果','补测试','查改动','算得分'];
    start(){return {tab:0,add:old('D24').add||[],focus:0,number:6};}
    heading(){return '哪条测试能发现改动？';}
    from(){return '扩充乙四 · '+['mutmut 3.9.0 留件','四个改写，浏览器重算','第一组的四处漏检','教学算例'][this.s.tab];}
    words(){return ['变异体','变异得分','覆盖率'];}
    change(k,v){
      if(k.startsWith('add'))this.set({add:flip(this.s.add,+k.slice(3))});
      if(k==='focus')this.set({focus:+v});
      if(k==='code')listing(this,'乙二 · tiles.py',m.function);
      if(k==='tests')listing(this,'第 '+(+v+1)+' 组 · 测试留件',m.groups[+v].tests);
      if(k==='survive')listing(this,'第一组 · 存活的改写',m.survived_g1);
      if(k==='less'||k==='more')this.set({number:bound(this.s.number+(k==='less'?-1:1),11)});
    }
    view(){
      const s=this.s,{killed,k}=calculate(s.add),total=m.groups[0].total;
      if(s.tab===0)return `<div class="scores">${m.groups.map((g,i)=>box('第 '+(i+1)+' 组',p(g.label)+
        `<strong>${g.killed} / ${g.total}</strong><div class="bar" style="--n:${percent(g.killed,g.total)}"></div>`+
        row(percent(g.killed,g.total),b('tests',i,'读测试')))).join('')}</div>`+
        row(b('code',0,'读函数'),b('survive',0,'四处漏检'))+
        line('2026-12-02 · 教学构造的三组测试，得分取自实跑。执行到这一行，不等于检查了结果。留件未列覆盖率数值。');
      if(s.tab===1)return row(`<strong role="status">${k} / ${total}　${percent(k,total)}</strong>`,line('原检出 22 个，新增 '+(k-22)+' 个'))+
        pair(box('在第一组上加测 · 块边长 2',checks.map((label,j)=>check('add',j,label,s.add.includes(j))).join('')),
          box('原来存活的四处改写',changes.map((c,i)=>`<div class="mut-row ${killed[i]?'found':''}"><code>${h(c)}</code><b>${killed[i]?'检出':'存活'}</b></div>`).join('')))+
        line('四处改写分别用 JavaScript 模拟。两条测试检出同一处，只计一次。到“查改动”核对。');
      if(s.tab===2){
        const i=s.focus,diff=diffs[i],actual=compare(i);
        return row(pick('focus','改写',changes,i),`<b>${killed[i]?'已检出':'仍存活'}</b>`)+
          `<div class="mut-code">${diff.map(t=>h(t.trim().replace(/^([+-])\s+/,'$1 '))).join('\n')}</div>`+
          `<div class="compare">${['检查项','期望','改后'].map(h).map(x=>'<b>'+x+'</b>').join('')}${checks.map((x,j)=>
            `<span>${s.add.includes(j)?'✓ ':''}${['面积和','第三块','块数'][j]}</span><span>${expected[j]}</span><b class="${actual[j]===expected[j]?'':'found'}">${actual[j]}</b>`).join('')}</div>`+
          line('✓ 计入重算。前两项用 5 × 3，块数用 7 × 7。第三块依次为横坐标、纵坐标、宽、高。');
      }
      return p('变异得分 ＝ 检出的变异体数 ÷ 变异体总数')+
        `<div class="ten">${Array.from({length:10},(_,i)=>`<span class="${i<s.number?'hit':''}">${i+1}</span>`).join('')}</div>`+
        row(b('less',0,'少一个',null,s.number?'':'disabled'),`<strong>${s.number} / 10 ＝ ${s.number*10}%</strong>`,b('more',0,'多一个',null,s.number===10?'disabled':''))+
        line('深色为检出。第一组实跑中，26 个变异体有 4 个存活，得分为 22 / 26，约 84.6%。');
    }
  }
  register('w12-mut',Mutation);
})();
