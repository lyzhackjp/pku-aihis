/* 第十三周 D18–20。候选，未经教师确认。本机草稿和课堂原表分开保存。 */
(() => {
  'use strict';
  const {register,esc:h,DATA,store,parseConceptMd,pageById,download}=window.Deck;
  const {through:T,D,study,records,pct}=window.W13;
  const {First,btn,row,note,group,select,pair,field}=study;
  const {CARD7,exampleCard,cardFrom,cardMd,QUESTION,WRONG,STAGES,UNITS,SELF,TLBL,picks,throughMd,readRecord,TDEF}=records;
  const box=t=>`<div class="f-answer">${t}</div>`;
  const parts=(x,width=80)=>String(x).replace(/\s+/gu,' ').match(new RegExp('.{1,'+width+'}','gu'))||['（未填）'];
  const short=(x,n=19)=>Array.from(x).length<=n?x:Array.from(x).slice(0,n).join('')+'…';
  const pager=(i,n)=>n<2?'':row(btn('part',i-1,'上一段',null,i<=0)+`<b>${i+1} / ${n}</b>`+btn('part',i+1,'下一段',null,i>=n-1));
  const save=(name,txt)=>download(name+'.md',txt,'text/markdown');
  const advanced=[
    ['来源与版本','记录维基文库《宋史》列传的下载日期与页面版本号。'],['许可','逐一核对来源，查清能否公开。'],
    ['规模','篇数、条数、平均长度与时代分布。'],['标签规范','列抽取项，写明原值与规范值的取舍及无法判断时的记法。'],
    ['标注者与抽查','谁核定，查多少条，发现多少错。'],['分组与划分','注明单位、比例、随机种子和检查结果。'],
    ['去重','查跨份的近似重复，包括不同版本和转引。'],['已知偏差','如列传以高官为主，某些时代、地区的人物少。'],
    ['使用范围','不能据此推断未入传者的情况。'],['遗忘与复现','记录旧任务的成绩变化、文件格式、哈希值。'],
    ['模型信息表','据模型作史学判断前，核对数据泄漏可能怎样影响结论。见扩充甲四 Kapoor 与 Narayanan。']
  ];
  class Card extends First{
    title='模型卡写清了吗？';
    labels=['逐项对照','草稿','使用说明','进阶'];
    start(){return {item:0,part:0,extra:0,usage:0};}
    clean(){for(const [k,n] of Object.entries({item:7,extra:advanced.length,usage:4}))if(this.s[k]>=n)this.s[k]=0;}
    from(){return ['C-04 与 B8　·　预存回放','D20　·　填写提示','结语　·　示例写法','扩充乙七　·　数据卡'][this.s.step];}
    words(){return ['模型卡','分组划分','长尾'];}
    act(k,v){
      if(k==='save')return save(+v?'模型卡_我的模型':'模型卡_示例_王珪传',cardMd(+v?cardFrom(T.get()):exampleCard(),+v?'模型卡（草稿）':'模型卡（示例）：王珪传抽取'));
      if(k==='edit'){
        const deck=document.querySelector('deck-container');
        deck.toggleEntry('through','D20');
        return document.querySelector('w13-through').set({step:[0,1,1,2,5,5,4][this.s.item],pane:0,word:''});
      }
      this.set({part:0,[k]:+v});
    }
    view(){
      const s=this.s,r=T.get(),ex=exampleCard(),draft=cardFrom(r),[key]=CARD7[s.item];
      if(s.step===2)return group('usage',['工具','数据','结果','核验'],s.usage)
        +box(h([`用 ${ex.base}。按验证损失选第 200 步，在本人电脑上微调，材料未上传。`,
          `从《宋史》列传抽取 13 个字段。${ex.split}。标签依本人抽取规范 v0.2。`,ex.result+'。“初任”仍常录多或录少。',
          '逐条回查抽取结果，照实填写改动处数，附数据卡、模型卡和训练日志。'][s.usage]))
        +note('按自己的实际操作写。先试零样本、提示和检索。需要微调时，另留整书或整卷作测试。');
      if(s.step===3)return row(select('extra','查核项目',advanced.map(x=>x[0]),s.extra))
        +pair('数据卡写清给模型学的材料。<p>模型卡写清学到什么、能用到哪里。</p>',`<h3>${advanced[s.extra][0]}</h3>${advanced[s.extra][1]}`);
      const gaps=CARD7.filter(([k])=>!draft[k].trim()).map(([,l])=>l);
      const flags=[];
      if(r.unit===UNITS[3])flags.push('随机抽取可能让同书同时进训练与测试。');
      if(r.retest.trim()&&!/类别|字段|罕见|长尾|分项|类[别型]/.test(r.retest))flags.push('未识别到分类说明，请核对分项成绩。');
      const head=row(select('item','模型卡',CARD7.map(([,l],j)=>`${j+1}　${l}`),s.item));
      const actions=row(btn('save',0,'下载示例')+btn('save',1,'下载草稿')+btn('edit',0,'去 D20 修改'));
      const a=parts(draft[key],64),i=Math.min(s.part,a.length-1);
      if(!s.step)return head+pair(`<h3>王珪传抽取　·　4B</h3>${h(ex[key])}`,`<h3>我的草稿</h3>${h(a[i])}`)+pager(i,a.length)+actions
        +note('讲义 5.4 据 Mitchell 等（2019）简化。候选、工具等取自记录，须另核版本、日志位置和实际失误。');
      return head+box(h(a[i]))+pager(i,a.length)+`<p>${gaps.length?'待补　'+gaps.join('、'):'七项都有文字，请逐项核实。'}</p>`
        +note(flags.join('')||'仅按填写情况提示，不判断内容是否充分。')+actions;
    }
  }
  register('w13-card',Card);

  const labels={alias:'别称',where:'讲义',problem:'问题',classroom:'举例',confusion:'辨析',history:'应用'};
  const wordsOf=t=>[...t.paragraphs,...Object.entries(t.fields).map(([k,v])=>`${Object.hasOwn(labels,k)?labels[k]:k} · ${v}`)];
  function validate(doc){
    const str=v=>typeof v==='string'&&v.trim();
    if(!Array.isArray(doc?.categories)||!doc.categories.length)throw Error('没有分组');
    for(const c of doc.categories){
      if(!str(c?.label)||!Array.isArray(c.terms)||!c.terms.length)throw Error('分组无效');
      for(const t of c.terms){
        if(!str(t?.term)||typeof t.en!=='string'||!Array.isArray(t.paragraphs)
          ||!t.fields||typeof t.fields!=='object'||Array.isArray(t.fields)
          ||[...t.paragraphs,...Object.values(t.fields)].some(v=>typeof v!=='string')
          ||![...t.paragraphs,...Object.values(t.fields)].some(str))throw Error('词条缺正文');
        if(t.first_slide!=null&&t.first_slide!==''&&!pageById(t.first_slide))throw Error('首见页不存在');
      }
    }
    return doc;
  }
  const course=DATA.glossary;
  class Glossary extends First{
    title='概念表';
    labels=['查词','原表','导入'];
    start(){return {cat:0,pick:0,part:0,q:''};}
    set(patch,draw=true){if(patch.step!=null)patch.part=0;super.set(patch,draw);}
    clean(){
      try{this.doc=validate(store.get('concepts',course));}catch{this.doc=course;this.msg='上次存稿无法读取，现用课程原表。';}
    }
    from(){return this.doc===course?'课程原表　·　54 词':'本机读入　·　课程原表另存';}
    words(){return ['训练集','验证集','测试集'];}
    connectedCallback(){
      super.connectedCallback();
      this.addEventListener('change',e=>{if(e.target.matches('[data-import]'))this.importFile(e.target.files[0]);});

    }
    edit(t){
      if(!t.matches('[data-search]'))return;
      this.set({q:t.value,pick:0,part:0},false);
      this.querySelector('.results').innerHTML=this.results();
    }
    replace(doc,msg){
      const original=doc===course;
      if(original)store.del('concepts');else store.set('concepts',doc);
      const got=store.get('concepts',null);
      if((original&&got!==null)||(!original&&JSON.stringify(got)!==JSON.stringify(doc))){
        this.msg='未能写入，当前表不变。请检查本机存储。';return this.render();
      }
      this.doc=doc;this.msg=msg;
      this.set({cat:0,q:'',pick:0,part:0});
    }
    async importFile(file){
      if(!file)return;
      const token=this.reading={};
      try{
        const txt=await file.text();
        if(token!==this.reading)return;
        const doc=validate(/\.json$/i.test(file.name)?JSON.parse(txt):parseConceptMd(txt));
        this.replace(doc,`已导入 ${doc.categories.flatMap(c=>c.terms).length} 条。选“查词”阅读。`);
      }catch{this.msg='导入失败，保留原表。请核对格式、释义和首见页。';this.render();}
    }
    act(k,v){
      if(k==='reset'){this.reading=null;return this.replace(course,'已恢复课程原表。');}
      if(k==='clear')return this.set({q:'',cat:0,pick:0,part:0});
      if(k==='cat')return this.set({cat:+v,pick:0,part:0});
      this.set({part:0,[k]:+v});
    }
    results(){
      const s=this.s,doc=this.doc,cs=doc.categories;
      if(s.cat>cs.length)s.cat=0;
      const all=(s.cat?[cs[s.cat-1]]:cs).flatMap(c=>c.terms);
      const q=s.q.trim().toLowerCase();
      const hits=all.filter(t=>[t.term,t.en,...wordsOf(t)].join(' ').toLowerCase().includes(q));
      if(!hits.length)return box('没有匹配的词。可换组或清除检索。');
      const i=Math.min(s.pick,hits.length-1),x=hits[i];
      const chunks=[...(x.term.length+x.en.length>38?[x.term+'　'+x.en]:[]),...wordsOf(x)].flatMap(line=>parts(line,85));
      const j=Math.min(s.part,chunks.length-1);
      return row(select('pick',`${hits.length} 词`,hits.map(t=>short(t.term,30)),i)
        +(x.first_slide?btn('go',x.first_slide,'首见 '+x.first_slide):'首见页待定'))
        +box(`<h3>${h(short(x.term+'　'+x.en,38))}</h3>${h(chunks[j])}`)
        +pager(j,chunks.length)+note(x.formula?'公式为纯文本近似，须对照原表。':'按 Esc 或点顶栏返回原页。');
    }
    view(){
      const s=this.s,cs=this.doc.categories;
      if(s.step===2)return '<h2>在本机换读一份概念表</h2>'
        +box('<label>Markdown 或 JSON<input type="file" data-import accept=".md,.txt,.json"></label>')
        +row(btn('reset',0,'恢复课程原表'))+`<p role="status">${h(this.msg||'换表只影响这一页。各页简释和详查仍用课程原表。')}</p>`;
      if(s.step===1){
        const a=parts(course.intro,110),j=Math.min(s.part,a.length-1);
        return '<h2>课程原表 · 读法</h2>'+box(h(a[j]))+pager(j,a.length)+note('原据《概念讲解表》。用“查词”按组、英文名或释义查阅。');
      }
      return row(select('cat','分组',['全部',...cs.map(c=>short(c.label,25))],s.cat)+btn('clear',0,'清除检索'))
        +`<input aria-label="搜索概念" type="search" data-search value="${h(s.q)}" placeholder="搜术语、英文名或释义"><section class="results">${this.results()}</section>`;
    }
  }
  register('concept-table',Glossary);

  const help={task:'要从哪些材料中抽取什么？',candidates:'模型名、版本、许可与本机条件',zeroshot:'试了多少条，怎样算对？',source:'版本、来源、用途限制',
    norm:'保留原字形吗？哪些情况留空？',tail:'罕见的姓氏、官名或地名',noise:'由谁抽查，抽多少条？',unitWhy:'将来用于哪些未见材料？',
    tool:'工具、配置与日志路径',retest:'分母、分项成绩与零样本对照',deploy:'转换后有没有错？再考结果如何？',claim:'限于什么材料、任务和条件？哪里还不行？'};
  class Through extends First{
    title='我的模型使用说明';
    labels=['任务','标签','划分','训练','地点','测试','论断'];
    start(){const old=store.get('page:D20',{});return {step:Number.isInteger(old?.st)&&old.st>=0&&old.st<7?old.st:0,pane:0};}
    clean(){if(this.s.pane>2)this.s.pane=0;}
    from(){return '贯穿记录　·　本机填写';}
    words(){return ['分组划分','测试集','模型卡'];}
    connectedCallback(){
      super.connectedCallback();
      this.addEventListener('input',()=>{
        this.msg='';this.reading=null;this.confirming=false;
        this.querySelector('.status').textContent=this.status();
      });
      this.addEventListener('change',e=>{if(e.target.matches('[data-imp]'))this.importFile(e.target.files[0]);});
    }
    set(patch,draw=true){
      if(patch.step!=null&&patch.pane==null)patch.pane=0;
      if(patch.pane!=null||patch.step!=null){this.confirming=false;this.msg='';this.reading=null;}
      super.set(patch,draw);
    }
    onShow(){this.confirming=false;this.reading=null;this.msg='';this.render();}
    async importFile(file){
      if(!file)return;
      const token=this.reading={};
      try{
        const r=readRecord(await file.text());
        if(this.reading!==token)return;
        if(!T.save(r))throw Error('无法存储');
        this.msg='已导入，原记录已替换。';
      }catch{
        if(this.reading!==token)return;
        this.msg='导入失败，原记录未动。请查周次、字段、空值或本机存储。';
      }
      this.render();
    }
    act(k,v){
      const r=T.get(),confirmed=this.confirming;
      this.confirming=false;this.msg='';this.reading=null;
      if(k==='next')return this.set({step:+v,word:''});
      if(k==='export'){save('第十三周_我的模型使用说明',throughMd(r));return this.render();}
      if(k==='clear'){
        if(confirmed)this.msg=T.save(TDEF)?'已清空。':'未能清空，记录仍在。';
        else{this.confirming=true;this.msg='再点一次确认清空。不可撤回，请先导出。';}
      }else if(k==='check'){
        const a=new Set(r.checks.split('|').filter(Boolean)),x=SELF[+v];
        a.has(x)?a.delete(x):a.add(x);T.set({checks:[...a].join('|')});
      }else if(k==='pane')return this.set({pane:+v});
      else if(Object.hasOwn(picks,k))T.set({[k]:r[k]===v?'':v});
      this.render();
    }
    status(){
      const r=T.get(),st=STAGES[this.s.step];
      if(T.temporary)return (this.msg||'')+'无法写入本机，仅在当前页签暂存。请先导出。';
      return this.msg||`本步填写 ${st.keys.filter(k=>r[k].trim()).length}/${st.keys.length} 项　·　只计填写，仍须自查`;
    }
    view(){
      const s=this.s,r=T.get(),st=STAGES[s.step];
      const head=row(`<b>${s.step+1} / 7　${st.name}</b>`+btn('go',st.page,'讲解 '+st.page)+btn('pane',s.pane===1?0:1,s.pane===1?'返回填写':'导出与恢复'));
      const text=k=>field(k,TLBL[k]+' · '+help[k],r[k]);
      const pick=k=>row(`<b>${TLBL[k]}</b>`+picks[k].map(x=>btn(k,x,x,r[k]===x)).join(''));
      const sub=(a,b)=>row(btn('pane',0,a,s.pane===0)+btn('pane',2,b,s.pane===2));
      let body='';
      if(s.pane===1){
        const done=STAGES.map(x=>x.keys.filter(k=>r[k].trim()).length+'/'+x.keys.length);
        body=`<p>${QUESTION}</p><div class="ticks">${this.labels.map((x,i)=>`<div>${x}<b>${done[i]}</b></div>`).join('')}</div>`
          +row(btn('export',0,'导出记录 .md',null,!Object.values(r).some(x=>x.trim()))+btn('clear',0,this.confirming?'确认清空':'清空'))
          +box('<label>用备份替换当前记录<input type="file" data-imp accept=".md,.json"></label>')
          +note('请先导出。恢复读取文件末尾的 JSON，须含本周二十项，不能全空。只改正文不会改动备份数据。');
      }else{
        if(!s.step)body=sub('任务与输入','候选与试用')+(s.pane?text('candidates')+text('zeroshot'):text('task')+pick('input')+pick('output'));
        if(s.step===1)body=sub('来源与规范','长尾与抽查')+(s.pane?text('tail')+text('noise'):text('source')+text('norm'));
        if(s.step===2)body=box('待检查的回答　'+h(WRONG))+pick('unit')
          +(r.unit===UNITS[3]?row(`<b class="f-warn">同书可能跨份。按书 ${pct(D.split.codh.mean.by_book_mean)}，随机 ${pct(D.split.codh.mean.random_mean)}。</b>`+btn('go','D01','回 D01')):'')+text('unitWhy');
        if(s.step===3)body=`<h2>${st.q}</h2>`+pick('layer')+pick('verifiable');
        if(s.step===4)body=text('tool')+pick('unpublished')+pick('where')+(r.unpublished==='是'&&r.where&&r.where!=='本机'?'<b class="f-warn">未刊材料须留在本机，请重选地点。</b>':'');
        if(s.step===5)body=text('retest')+text('deploy');
        if(s.step===6)body=sub('论断与汇总','六项自查')+(s.pane?`<div class="checks">${SELF.map((x,i)=>btn('check',i,x,r.checks.split('|').includes(x))).join('')}</div>`
          :text('claim')+note(['task','unit','layer','where'].map(k=>TLBL[k]+'　'+short(r[k]||'未填',14)).join('　'))+row(btn('go','D18','看模型卡')));
        if(s.step<6)body+=row(btn('next',s.step+1,'下一步 →'));
      }
      return head+body+`<p class="f-caption status" role="status">${h(this.status())}</p>`;
    }
  }
  register('w13-through',Through);
})();
