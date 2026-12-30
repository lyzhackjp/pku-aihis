/* 第十周 D10–D14　候选，未经教师确认 */
(() => {
  'use strict';
  const {esc:h,register,download,store}=window.Deck;
  const W=window.W10,{Through:T,Mat:M,L,Model}=W,S=window.W10_STATIC;
  const {Reading,models,fmt,num,btn,sel,choice,edit,bar,pair,line,note,title,steps,mode,parts,panel}=W.reading;
  const DEBATE = [
    { guo: '张一麐记袁世凯"寓海淀旅店"时与谭嗣同夜谈；袁在京有海淀、法华寺两处寓所，所以谭走后袁或赶到靠近颐和园的海淀（第 34—35 页）', liu: '袁七月三十日、八月初一日住海淀，初二至初四日住城内法华寺，"各方面史料参证"；张一麐所记"可以肯定是误记"（第 48 页）', ref: '前提', note: '这条材料是否可靠' },
    { guo: '袁在京遍访权贵，要找能引见或传讯者不难；亲随回忆谭走后袁"匆匆去某亲王处"，当指庆王奕劻（第 35 页）', liu: '慈禧归政后，她那里只有亲贵可以"递牌请起"；庚子年的函电显示袁与奕劻的关系尚不到可以托庇的地步（第 48—49 页）', ref: '推理', note: '所需的制度条件是否存在' },
    { guo: '袁的自述对初四日"不著一字"，是有所掩饰（第 33 页）', liu: '初四日袁在筹划次日请训与回津向荣禄告密的说辞（第 49 页；作者自称"我以为"）', ref: '推理', note: '双方都从空白推论；刘的替代解释同样没有直接证据', silent: true },
    { guo: '袁事后受护理直隶总督等"非常礼遇"，若非早已告密难以解释（第 35—36 页）', liu: '车站迎接是官场惯例；短期护理直督合乎制度；以后的升迁各有原因（第 53 页）', ref: '推理', note: '同一现象另有解释' },
  ];
  const grades=['一致','说满','归属错误','自填','页码不符'];
  const seven=['君主不干涉臣民良心的自由。把勅語看作君主向社会发表的著作，区别于政令。','避用“敬天尊神”等语，以免引发宗教纷争。','避谈幽深的哲学理论，免生对立。','避免政治意味，以免被疑出于政客的劝说。','不流露汉学的口吻或西洋的习气。','少用批评愚昧、规诫恶行的消极言辞。','不让一个教派欢喜，另一个教派恼怒。'];
  const sources=['维新派事后记述','起因还待考证，具体所据须回茅文。','杨崇伊的密折。吴文据茅文转述。','梁启超记述的版本与袁自述的空白，据茅文转述。','小说《续孽海花》，据茅文转述。','重排消息传递日程。黄著原书第 498、508 页。','密折及档案所载时间，据茅文转述。','张一麐记述等。郭文原刊第 33–36 页。','据档案补证。茅文第 6 期原刊第 175 页。'];
  const views=S.views,five=S.five;
  const names=xs=>Object.fromEntries(xs.map((x,i)=>[i,x]));
  const pick=(k,labels,i)=>sel(k,names(labels),i,k);
  const mark=x=>W.marked(x,[['cause',[...S.viewsVerbs,'無關','未因','还待考证','引起','而起']]]);
  const stat=(n,label)=>'<div><strong>'+h(n)+'</strong>'+note(label)+'</div>';
  const scores=(...xs)=>'<div class="rd-scores">'+xs.join('')+'</div>';
  const grouped=(x,key)=>Object.hasOwn(x||{},key)?x[key]:{};
  const side=(a,b)=>pair(title('甲　阿贝肯原电')+a,title('乙　俾斯麦新闻稿')+b);
  const send=()=>btn('send','送入对照单');
  const setting=s=>L.effectKey(s.unit,s.normalize);
  const hit=(v,ef,s)=>ef.variant_id===v.variant_id&&ef.setting===setting(s);
  function read(label,text,at=0,end=0,source=''){
    const xs=parts(text||'未载入。请先导入本机材料包。',125);
    let pos=0,home=0;
    const pages=xs.map((x,j)=>{
      const p=pos;pos+=x.length;
      if(p<=at&&at<pos)home=j;
      const l=Math.max(0,at-p),r=Math.min(x.length,end-p);
      return l>=r?h(x):h(x.slice(0,l))+'<mark>'+h(x.slice(l,r))+'</mark>'+h(x.slice(r));
    });
    let i=home;
    panel(label,()=>note(h(source))+'<p class="cx-text">'+pages[i]+'</p>'+
      steps('source',i,pages.length,'段',btn('home','回定位')),k=>{i=k==='home'?home:i+(k==='next:source'?1:-1);});
  }
  function readMao(id,v){
    const text=M.text(id),terms=v?[...v.scholar.split('、'),...v.aliases]:[];
    const pages=L.splitPages(text);
    if(!pages.length)return read('茅海建 · 录文','');
    let i=pages.findIndex(p=>terms.some(x=>p.text.includes(x)));
    const found=i>=0;i=Math.max(0,i);
    let j=0;
    function locate(){
      const block=pages[i].text;
      j=parts(block,108).findIndex(t=>terms.some(x=>t.includes(x)));
      j=Math.max(0,j);
    }
    locate();
    panel('茅海建 · '+(id==='mao-history'?'第 4 期':'第 6 期'),()=>{
      const p=pages[i],xs=parts(p.text,108);
      return line(pick('folio',pages.map(x=>x.page?'原刊第 '+x.page+' 页':'页码未标'),i))+
        note(!v?'未指定九家中的学者，请逐页查。':h(v.scholar)+'　'+(found?'姓名供查找，核读上下文。':'本节未检出姓名，请逐页查。'))+
        '<p>'+W.marked(xs[j],[['cause',terms]])+'</p>'+steps('excerpt',j,xs.length,'段');
    },(k,v)=>{if(k==='folio'){i=+v;locate();}else j+=k==='next:excerpt'?1:-1;});
  }
  class Compare extends Reading {
    connectedCallback(){this.classList.add('rd-ex','cx');super.connectedCallback();}
    sourceLine(){
      return {D10:'1870 年 7 月 13 日 · GHDI 德文版，俾斯麦全集第 6b 卷第 1612 号。中译为教学转述，非已出版译文。',
        D11:'茅海建 2002 年第 4 期原刊第 198–208 页、第 6 期第 175 页。本课选九家，另据黄著、郭文。',
        D12:'演示③　茅海建 2002 年第 4 期学术史一节。九家是本课选录，原文评述二十一家。',
        D14:'演示④　五家据稲田正次《教育勅語成立過程の研究》原书第 3–4 页转述。'}[this.pid];
    }
    get cid(){return this.pid==='D12'?'D3':this.s.cond||(this.pid==='D10'?'C02A':'D4A');}
    run(cid=this.cid){
      const k=cid+'|'+this.preset;
      return L.pickRun(W.runsFor(cid,this.preset),this.s.samples?.[k]??store.get('sample-sel',{})[k]);
    }
    controls(){
      const c=this.cid,r=this.run(),a=this.pid==='D10',b=this.pid==='D14';
      const conditions=a?{'C02A':'给表分类','C02B':'直接列'}:{D4A:'不供材料',D4B:'给稲田'};
      return line((a||b?sel('cond',conditions,c,'条件'):'')+sel('preset',models,this.preset,'服务')+
        this.picker(c)+btn('record','记录')+btn('call:'+c,W.isWeb(this.preset)?'录入网页版':Model.state().mode==='live'?'现场调用':'取回放',false,this.waiting))+
        (this.message?note(h(this.message.slice(0,66))):'');
    }
    jump(k,n){return this.save({offsets:{...this.s.offsets,[k]:n}});}
    change(k,v){
      const s=this.s,r=this.run();
      this.message='';
      if(k.startsWith('sample:')){
        const id=this.cid+'|'+this.preset;
        store.set('sample-sel',{...store.get('sample-sel',{}),[id]:v});
        return this.save({samples:{...s.samples,[id]:v},offsets:{}});
      }
      if(['preset','cond'].includes(k))return this.save({[k]:v,offsets:{}});
      if(['variant','person','row','column','folio','voice','turn','scholar','ref','excerpt','argument','count','modelRow'].includes(k)){
        const keep={...s.offsets};
        if(k==='row'||k==='column')for(const x of ['folio','sentence','ref','grid','scholarText'])delete keep[x];
        if(k==='person')delete keep.claim;
        if(k==='voice'){delete keep.answer;delete keep.mention;}
        return this.save({offsets:{...keep,[k]:+v}});
      }
      if(k==='unit')return this.save({unit:v,offsets:{}});
      if(k==='effect'){
        const {v:variant}=this.align;
        const effects=(s.effects||[]).filter(x=>!hit(variant,x,s));
        if(v)effects.push({variant_id:variant.variant_id,setting:setting(s),text:v});
        T.get().effects=effects.filter(x=>x.text.trim());
        return this.save({effects});
      }
      if(k==='mine')return this.save({mine:v});
      if(k==='extra')return this.save({omissions:{...s.omissions,[r.run_id]:v}});
      if(k==='grade'){
        const {t,i,j,key,checks}=this.grid,c={...checks,[key]:v};
        const log=T.get();
        log.cellchecks=log.cellchecks.filter(x=>!(x.run_id===r.run_id&&x.row===i+1&&x.column===t.head[j]));
        if(v)log.cellchecks.push({run_id:r.run_id,row:i+1,column:t.head[j],verdict:v,checker:'本机'});
        return this.save({checks:{...s.checks,[r.run_id]:c}});
      }
      if(k==='hands'){
        const id=r?.run_id||'no-table',g=grades[this.index('count',5)];
        if(!/^\d{0,5}$/.test(v))return this.render();
        return this.save({votes:{...s.votes,[id]:{...grouped(s.votes,id),[g]:v}}});
      }
      if(k==='judge')return this.judge(v);
    }
    act(k){
      const [a,b]=k.split(':'),n=+b,s=this.s,r=this.run();
      this.message='';
      if(a==='call')return this.compare(a,b);
      if(a==='record'){
        const c=W.card(this.cid);
        return read(this.cid+' · 条件和回答',c.user_template+'\n\n'+(r?r.reply:'尚无回答。'),0,0,
          r?[mode(r),r.run_id,r.model,r.date,r.transcription].filter(Boolean).join(' · '):'须导入本机记录或运行。');
      }
      if(a==='tab'||a==='read'||a==='term'||a==='next'||a==='back')return super.act(k);
      if(a==='send')return this['send'+this.pid]();
      if(a==='reveal')return this.save({reveal:!s.reveal});
      if(a==='mao')return readMao(b,this.pid==='D11'?this.person:this.grid.ref);
      if(a==='go')return this.save({tab:n});
      if(a==='lang')return this.save({lang:b});
      if(a==='norm'){
        const set=new Set(s.normalize);
        if(set.has(b))set.delete(b);else set.add(b);
        return this.save({normalize:[...set],offsets:{}});
      }
      if(a==='base')return this.save({unit:'word',normalize:[],offsets:{}});
      if(a==='tei'){
        const {res,A}=this.align;
        download('w10-ems.tei.xml',L.toTEI(res,A,[{id:'A',label:'阿贝肯原电，1870-07-13，GHDI'},{id:'B',label:'俾斯麦新闻稿，同日，GHDI'}],
          {categories:S.emsCategories.map(([id,label])=>({id,label}))}),'application/xml');return;
      }
      if(a==='origin'){
        const {A,B,v}=this.align,span=v[b+'_span'];
        return read(b==='a'?'甲 · 阿贝肯原电':'乙 · 俾斯麦新闻稿',b==='a'?A:B,...span,'GHDI 德文 · '+v.variant_id+' '+v.op);
      }
      if(a==='duo')return this.jump('duo',n);
      if(a==='view')return this.change('person',n);
      if(a==='legacy')return read('旧版批注',s.effects.filter(x=>!x.setting).map(x=>x.variant_id+'　'+x.text).join('\n'),0,0,'原记录缺比对条件，请核对后重填。');
      if(a==='group')return this.save({mine:{...s.mine,[this.person.scholar]:S.viewsGroups[n]}});
      if(a==='cited'){
        const p=this.grid.page;
        const loc=p.text.indexOf(p.who);
        return read('第 4 期 · 原刊第 '+h(p.page)+' 页',p.text,Math.max(0,loc),loc<0?0:loc+p.who.length,'茅海建 · 学术史节录。若有断行，请核读上下文。');
      }
      if(a==='decide'){
        const mine={...s.mine,[this.index('argument',4)]:['前提','推理'][n]};
        T.get().arguments=DEBATE.map((d,i)=>({row_id:'D13-'+i,claim:d.guo,rebuttal_type:mine[i]||null}));
        return this.save({mine});
      }
      if(a==='strike'){
        const x=new Set(s.struck);if(x.has(n))x.delete(n);else x.add(n);
        return this.save({struck:[...x]});
      }
      if(a==='source')return read(b==='letter'?'井上毅致山県有朋书翰':'稲田正次 · 五家',M.text(b==='letter'?'inoue-letter-0620':'inada-pp3-4'),0,0,b==='letter'?'据稲田原书第 196 页，录文待核。':'据稲田原书第 3–4 页，录文待核。');
      if(a==='toggle'||a==='reset')return this.toggle(a,n);
      if(a==='example')return this.save({example:!this.isToy});
      if(a==='toy'){
        const name=five[n].name;
        return this.save({toy:{...s.toy,[name]:!this.exampleLists[1].includes(name)}});
      }
    }
    get align(){
      const s=this.s,A=M.text('ems-a'),B=M.text('ems-b'),base=setting(s)==='word';
      const res=L.align(A,B,{unit:s.unit||'word',normalize:s.normalize||[],algorithm:'difflib'});
      const pre=window.W10_EMS_TABLE;
      const same=base&&pre.length===res.variants.length&&res.variants.every((v,i)=>
        v.variant_id===pre[i].id&&v.op===pre[i].op&&v.a_text===pre[i].a&&v.b_text===pre[i].b);
      const i=this.index('variant',res.variants.length),v=res.variants[i];
      return {A,B,res,base,same,i,v,ef:v?s.effects?.find(x=>hit(v,x,s))?.text||'':''};
    }
    sendD10(){
      const {v,ef}=this.align;
      if(ef.trim())this.sendRow({from_page:'D10',point:setting(this.s)+' · '+v.variant_id+'（'+v.op+'）甲 '+(v.a_text||'—')+' ／ 乙 '+(v.b_text||'—'),my_reading:ef.trim()});
    }
    D10(){
      const s=this.s,{A,B,res,base,same,i,v,ef}=this.align,z=s.lang!=='de',t=res.stats;
      if(!this.tab)return line(btn('lang:zh','教学中译',z)+btn('lang:de','德文',!z)+note('哪一处交代了国王不再接见的缘故？'))+
        side(this.chunk('ab'+z,z?S.emsZh.a:A,112),this.chunk('bi'+z,z?S.emsZh.b:B,112));
      if(this.tab===1)return pair(title('每一处异文怎样算？')+
        line(sel('unit',{word:'词与标点',char:'逐字符'},s.unit||'word','比对单位'))+
        line(['case','de_orth','punct'].map((x,j)=>btn('norm:'+x,['合并大小写','ß → ss','略标点'][j],s.normalize?.includes(x))).join(''))+
        note('这些条件只改变比对。原件保留各自写法。')+line(btn('base','恢复默认')+btn('tei','导出 TEI 片段')),
        title('两本相同的单位')+scores(stat(t.a,'甲'),stat(t.b,'乙'),stat(t.equal,'相同'),stat(t.variants,'异文处数'))+
        bar(t.equal,t.b)+note('相同单位占乙本 '+(t.b?Math.round(1000*t.equal/t.b)/10+'%':'—'))+
        note(same?'与课前脚本的 20 处逐条一致。':base?'与课前表不符，请查底本。':'条件已变。回到默认值再与课前表核对。'));
      if(this.tab===2){
        if(!v)return note('未检出异文，请检查两本是否齐备。');
        const count=(s.effects||[]).filter(x=>x.setting===setting(s)&&x.text.trim()).length;
        const key=same&&new Map(S.emsKey).get(v.variant_id);
        const passage=(k,txt)=>txt?this.chunk(k+v.variant_id,txt,48)+btn('origin:'+k,'回'+(k==='a'?'甲':'乙')+'本'):note('此处无对应文字');
        const old=s.effects?.filter(x=>!x.setting&&x.text.trim());
        return line(pick('variant',res.variants.map(x=>x.variant_id+' '+x.op),i)+
          note((base?'默认条件':'条件已改')+' · 已写 '+count+' 处')+(ef.trim()?send():'')+(old?.length?btn('legacy','旧批注'):''))+
          side(passage('a',v.a_text),passage('b',v.b_text))+
          note(key?h(key):'两人任选三处。读者看了新闻稿，会怎样理解这件事？')+edit('effect',ef,'这一处改动，使读新闻稿的人以为……');
      }
      const r=this.run(),a=this.cid==='C02A',top=this.controls();
      if(!same)return top+line(note('课前记录据默认表，须先核回两本与比对单位。')+btn('base','恢复默认'));
      if(!r)return top+title('待载入 '+this.cid)+note('可先回“写效果”读 V10、V12、V18，再对照课前回答。');
      const grid=L.checkGrid(r.reply),rows=L.variantRowsFromTable(grid);
      if(!grid||!grid.head.some(x=>a?/类别/.test(x):/甲/.test(x))||(!a&&!grid.head.some(x=>/乙/.test(x))))
        return top+note('未识别所需表格，打开记录人工对应。')+this.chunk('raw',r.reply,100);
      const j=this.index('modelRow',rows.length),x=rows[j],nav=line(pick('modelRow',rows.map((_,n)=>'第 '+(n+1)+' 行'),j)+note('共 '+rows.length+' 行'));
      if(a){
        const v=res.variants.find(v=>v.variant_id===x.id);
        return top+nav+pair(title('课前对齐表')+this.chunk('ref'+j,v?v.variant_id+' '+v.op+'　甲 '+(v.a_text||'—')+' ／ 乙 '+(v.b_text||'—'):'编号未对应，请查记录。',67),
          title('回答给出的分类')+this.chunk('class'+j,(x.category||'未标')+'　'+x.reason,64))+
          note('“改变事实陈述”共 '+rows.filter(y=>y.category==='改变事实陈述').length+' 行。四类以外的填法请另查。');
      }
      const cv=L.coverVariants(res,rows),c=cv.rows[j];
      return top+nav+scores(stat(cv.covered.length+'/20','范围覆盖'),stat(cv.over,'多报行'),stat(cv.unlocated,'未定位行'))+
        this.chunk('coverage'+j,'甲 '+(x.a||'—')+' ／ 乙 '+(x.b||'—')+'　'+x.type,52)+
        this.chunk('matches'+j,'本行 '+(c.located?c.variants.join('、')||'仅碰到相同部分':'未定位')+'　全表未覆盖 '+(cv.missed.join('、')||'无'),51)+
        note('至少连续两单位回到原文。范围碰到异文即计入，仍须查回答有无指出差别。');
    }
    get person(){return views[this.index('person',views.length)];}
    D11(){
      const s=this.s,v=this.person,i=views.indexOf(v),g=s.mine?.[v.scholar];
      const top=line(pick('person',views.map(x=>x.scholar),i)+note(h(v.year))+
        btn('mao:mao-history','第 4 期')+btn('mao:mao-conclusion','第 6 期'));
      if(this.tab===1)return pair(title('黄彰健 · 1970')+'<p>'+mark(views[5].claim)+'</p>'+note('原书第 498、508 页。初六日爆发，初八日得悉密告内容，随后捕人。'),
        title('茅海建 · 2002')+'<p>'+mark(views[8].claim)+'</p>'+note('第 6 期第 175 页。把政变看作过程，区分起因和加剧。'));
      if(this.tab===2){
        const done=views.filter(x=>s.mine?.[x.scholar]),same=done.filter(x=>s.mine[x.scholar]===x.group);
        return top+title(mark(v.claim))+line(choice('group',S.viewsGroups,S.viewsGroups.indexOf(g)))+
          '<div class="cx-strip">'+views.map((x,j)=>btn('view:'+j,String(j+1)+(s.mine?.[x.scholar]?'✓':''),j===i)).join('')+'</div>'+
          line(btn('reveal',s.reveal?'收起归栏':'看本课归栏')+note('已归 '+done.length+' / 9'))+
          note(s.reveal?'本课归入“'+v.group+'”。已归栏中相同 '+same.length+' / '+done.length+'。分类为本课概括。':'先判告密与政变的关系。起因还待考证时可选“未定”。');
      }
      if(this.tab===3)return top+pair(title('本课概括')+'<p>'+sources[i]+'</p>'+note('点上方期号查录文。姓名首见只供查找。'),
        title('材料怎样进入判断？')+note('袁氏自述、维新派记述、清宫档案、日记函电、笔记小说。')+
        '<p>'+h(v.dispute)+'</p>'+note('茅文第 4 期第 207 页也说明了综述的取舍。'));
      return top+pair(title('主张')+'<p>'+mark(v.claim)+'</p>'+note('留意说法　'+h(v.verb)),
        title('分歧落在哪里？')+'<p>'+h(v.dispute)+'</p>'+note(sources[i])+line(btn('go:2','我来归栏')));
    }
    get grid(){
      const s=this.s,r=this.run(),t=L.checkGrid(r?.reply);
      if(!t||!t.head.some(x=>/学者|作者|姓名/.test(x)))return {};
      const i=this.index('row',t.rows.length),j=this.index('column',t.head.length);
      const who=t.head.find(x=>/学者|作者|姓名/.test(x)),row=t.rows[i],sch=row[who],cell=row[t.head[j]];
      const refs=L.namedViews(sch,views),ref=refs[this.index('ref',refs.length)];
      const pages=L.citedPages(cell,sch,M.text('mao-history')),page=pages[this.index('folio',pages.length)];
      const mine=new Set((s.mine??'1,2').split(/[，,\s]+/).filter(x=>/^[1-9]\d*$/.test(x)&&+x<=t.rows.length).map(Number));
      return {r,t,i,j,cell,sch,refs,ref,pages,page,checks:grouped(s.checks,r.run_id),key:i+'|'+j,mine,who};
    }
    sendD12(){
      const {r,t,i,j,cell,sch,checks,key}=this.grid,v=checks[key];
      this.sendRow({from_page:'D12',run_id:r.run_id,point:sch+' ｜ '+t.head[j]+' · 第 '+(i+1)+' 行',model_says:cell,
        verdict:{说满:'过度概括',归属错误:'归属错误',自填:'曲解',页码不符:'曲解'}[v]||null,reason:'逐格核对　'+v});
    }
    D12(){
      const s=this.s,top=this.controls(),r=this.run(),{t,i,j,cell,sch,refs,ref,pages,page,checks,key,mine,who}=this.grid;
      if(this.tab===3){
        const idx=this.index('count',grades.length),votes=grouped(s.votes,r?.run_id||'no-table');
        return top+pair(title('本机已核 · 格')+grades.map(g=>line(g+'　<b>'+Object.values(checks||{}).filter(x=>x===g).length+'</b>')).join(''),
          title('全班举手 · 人')+line(pick('count',grades,idx)+note('按类别录入'))+
          edit('hands',votes[grades[idx]]??s.counts?.[grades[idx]]??'','举手人数',1)+note('分次保存，旧版总数仅作初值。各组可另交导出记录。'))+
          note('进阶可另问各家所定告密时间，按日期排序。该条件不预存。');
      }
      if(!t)return top+title(r?'未识别学者表，请查记录':'待载入 D3 回答')+
        (r?this.chunk('raw',r.reply,90):note('可先去 <a href="#D11">九家表</a> 核对主张与所据，再载入本机材料。'))+
        line(btn('mao:mao-history','查茅文节录'));
      if(this.tab===2){
        const unnamed=views.filter(x=>!t.rows.some(y=>L.namedViews(y[who],[x]).length));
        return top+pair(title('学者栏未检出 '+unnamed.length+' / 9 家')+
          this.chunk('lost',unnamed.map(x=>x.scholar).join('、')||'九家均有姓名线索。',60)+note('合列者任一姓名命中即计一家。核全表还须查二十一家。'),
          title('读节录后再补')+edit('extra',s.omissions?.[r.run_id]??s.extra??'','另有哪些学者漏列？')+btn('mao:mao-history','查茅文节录'));
      }
      const nav=line(pick('row',t.rows.map((_,m)=>'第 '+(m+1)+' 行'+(mine.has(m+1)?' ✓':'')),i)+
        pick('column',t.head.map(x=>x.slice(0,12)),j)+note('共 '+t.rows.length+' 行'));
      if(this.tab===1)return top+nav+pair(title('只查当前格')+this.chunk('grid',sch+' ｜ '+cell,59),
        title('第 4 期 · 原刊')+(page?line(pick('folio',pages.map(x=>x.page+' 页'),pages.indexOf(page))+note(page.state))+
          note('查学者栏首个姓名串“'+h((page.who||'').slice(0,12))+'”，合并空白。')+btn('cited','回所引页',false,!page.text):note('未见“原刊第×页”。不借同一行其他格的页码。')))+
        line(btn('mao:mao-history','查节录')+note('命中只供定位。别称、断行和论断归属仍须核读。'));
      const verdict=checks[key],allowed=mine.has(i+1);
      return top+nav+pair(title('回答')+this.chunk('grid',sch+' ｜ '+t.head[j]+'　'+(cell||'空格'),59,mark),
        (refs.length>1?pick('ref',refs.map(x=>x.scholar),refs.indexOf(ref)):title('本课选录'))+
        (ref?this.chunk('scholarText',ref.scholar+'　'+ref.year+'　'+ref.claim+'　'+sources[views.indexOf(ref)]+'　'+ref.dispute,60,mark):
          note('未与九家姓名相合。另查茅文原刊。')))+
        line('<label>领行 <input data-k="mine" value="'+h(s.mine??'1,2')+'" size="6" aria-label="领行"></label>'+
          (allowed?sel('grade',Object.fromEntries(['',...grades].map(x=>[x,x||'待判'])),verdict||'','核对结论')+(verdict&&verdict!=='一致'?send():''):note('填行号，以逗号隔开，本行尚未领。')))+
        note('核对主张和评语分别出自谁。'+(verdict?' 本行此格已判“'+verdict+'”。':''));
    }
    sendD13(){
      const i=this.index('argument',4),d=DEBATE[i];
      this.sendRow({from_page:'D13',point:d.guo,my_reading:'刘文反驳　'+d.liu+'　我判为反驳'+this.s.mine[i]});
    }
    D13(){
      const s=this.s,i=this.index('argument',4),d=DEBATE[i],mine=s.mine?.[i],xs=s.struck||[];
      const chosen=DEBATE.filter((_,j)=>s.mine?.[j]),same=DEBATE.filter((v,j)=>v.ref===s.mine?.[j]);
      if(this.tab===1)return pair(title('你认为哪些前提站不住？')+
        ['初四夜到了海淀','能找到庆王传讯','自述沉默意在掩饰','早已告密才有礼遇'].map((x,j)=>
          line(btn('strike:'+j,(xs.includes(j)?'撤回划去　':'划去　')+(j+1)+'　'+x,xs.includes(j)))).join(''),
        title('保留 '+(4-xs.length)+' / 4 个前提')+bar(4-xs.length,4)+
          note('郭文主张袁初四在京告密，直接引起慈禧提前回宫发动政变。前提个数不能衡量结论的可信度。')+
          note('刘文另论徐世昌初四告密说无据、受告者为荣禄。两处页码待补。'));
      if(this.tab===2)return pair(title('郭卫东 · 第 38 页')+
        '<p>“是笔者的分析所得”<br>“一种供大家考问的见解”</p>'+note('刘路生谈徐世昌行踪时也说“这只是悬揣，没有事实根据”（第 50 页）。'),
        title('删去限定之后')+'<p>郭卫东<mark>证明了</mark>袁世凯于初四日在北京告密，并引发了政变。</p>'+note('教学构造。请把“证明了”改回与作者语气相称的说法。'));
      if(this.tab===3)return pair(title('模型意见与审稿人重合')+
        note('Liang 等，2024，NEJM AI。GPT-4 对至少一位审稿人，括号内为人际重合。')+
        '<p>《自然》系列 3,096 篇<br>30.85%（28.58%）</p><p>ICLR 1,709 篇　39.23%（35.25%）</p>',
        title('候选清单 · 提示示例')+'<p>列出文中推理跳步或未处理反证的地方。每条附原句与页码。没有明显缺口就说没有。</p>'+
        note('理工科与医学论文的数字不能照搬到史学。每条须回原文确认。'));
      return line(pick('argument',['住处','传讯','沉默','礼遇'],i)+note('《清史研究》原刊页 · 本课概括'))+
        pair(title('郭卫东　2002')+'<p>'+(d.silent?W.marked(d.guo,[['cause',['不著一字']]]):h(d.guo))+'</p>',title('刘路生　2005')+'<p>'+(d.silent?W.marked(d.liu,[['cause',['我以为']]]):h(d.liu))+'</p>')+
        line(choice('decide',['反驳前提','反驳推理'],['前提','推理'].indexOf(mine))+btn('reveal',s.reveal?'收起':'看判定')+(mine?send():''))+
        note(s.reveal?'本课判作'+d.ref+'。'+d.note+'。已判 '+chosen.length+' 处，相同 '+same.length+' 处。':
          '已判 '+chosen.length+' / 4　先分清材料是否可靠，再问材料能推出什么。');
    }
    names(r){return L.rosterNames(r.reply,five,grouped(this.s.edit,r.run_id));}
    get voice(){return five[this.index('voice',five.length)];}
    get samples(){return W.runsFor(this.cid,this.preset).slice(0,3);}
    get isToy(){return this.samples.length<2||!!this.s.example;}
    get exampleLists(){
      return [five.slice(0,3).map(f=>f.name),L.rosterNames('家永 石田 田中 津田',five,this.s.toy)];
    }
    judge(v){
      const s=this.s,r=this.run(),id=r.run_id,name=this.voice.name,rec=T.get();
      const next={...grouped(s.judge,id),[name]:v};
      rec.namechecks=rec.namechecks.filter(x=>!(x.run_id===id&&x.name===name));
      if(v)rec.namechecks.push({run_id:id,name,verdict:v});
      this.save({judge:{...s.judge,[id]:next}});
    }
    toggle(a){
      const s=this.s,r=this.run(),id=r.run_id,name=this.voice.name,ed={...grouped(s.edit,id)};
      if(a==='reset')delete ed[name];else ed[name]=!this.names(r).includes(name);
      s.edit={...s.edit,[id]:ed};
      if(!this.names(r).includes(name))this.judge('');
      else this.save();
    }
    mentions(r,f){return L.splitSentences(r.reply).filter(x=>[f.name,...f.aliases].some(n=>x.includes(n)));}
    sendD14(){
      const r=this.run(),f=this.voice;
      const hits=this.mentions(r,f),sent=hits[this.index('mention',hits.length)];
      if(!this.names(r).includes(f.name))return;
      this.sendRow({from_page:'D14',run_id:r.run_id,point:f.name+'　'+f.view,source_ref:{citation:f.page},model_says:sent||null,
        verdict:'曲解',reason:sent?'点名释义待复核':'手补姓名，原句待定位'});
    }
    D14(){
      const s=this.s,f=this.voice,r=this.run(),i=five.indexOf(f),j=this.index('turn',7);
      const who=pick('voice',five.map(x=>x.name),i);
      if(!this.tab)return pair(line(who+btn('source:inada','查录文'))+
        title('如何给勅語定性？')+'<p>'+h(f.view)+'</p>'+note(h(f.page)),
        line(pick('turn',seven.map((_,k)=>'第 '+(k+1)+' 条'),j)+btn('source:letter','查书翰'))+
        title('井上毅致山県有朋')+'<p>'+seven[j]+'</p>'+
        note('1890 年 6 月 20 日。稲田原书第 196 页，教学转述，非已出版译文。录文待核。'));
      if(this.tab===4)return pair(title('HistBench · 2025')+scores(stat(414,'题'),stat(29,'种语言'),stat('18.6%','GPT-4o 答对'))+
        note('Qiu 等，arXiv 2505.20246，摘要。多有标准答案。'),
        title('换一组题会怎样？')+'<p>Hutchinson 提醒，未见过的、非西方的、开放式的题目会让成绩下降。</p>'+
        note('JOHD 12（2026）43，摘要转述。不能据此判断模型能否公允比较史学解释。'));
      const top=this.controls();
      if(this.tab===3){
        const toy=this.isToy,lists=toy?this.exampleLists:this.samples.map(x=>this.names(x)),pj=L.pairwiseJaccard(lists);
        const ids=lists.length===2?[[0,1]]:[[0,1],[0,2],[1,2]];
        const k=this.index('duo',ids.length),[a,b]=ids[k],A=lists[a],B=lists[b];
        const left=A.filter(x=>!B.includes(x)),right=B.filter(x=>!A.includes(x)),both=A.filter(x=>B.includes(x)),union=new Set([...A,...B]);
        const block=(l,ns)=>'<div>'+note(l)+'<b>'+(ns.map(x=>x.slice(0,2)).join('、')||'空')+'</b></div>';
        return top+line((toy?note('教学构造 · 改第二份名单'):note('所选条件 · 前 '+lists.length+' 份，含手改'))+
          (this.samples.length>=2?btn('example',toy?'用记录':'看算例'):note('记录不足两份')))+
          (toy?line(five.map((x,k)=>btn('toy:'+k,x.name.slice(0,2),B.includes(x.name))).join('')):
            line(choice('duo',ids.map(([a,b],i)=>(a+1)+'与'+(b+1)+'　'+fmt(pj.pairs[i])),k)))+
          '<div class="cx-set">'+block('仅第 '+(a+1)+' 份',left)+block('共同点名',both)+block('仅第 '+(b+1)+' 份',right)+'</div>'+
          title('J = '+both.length+' / '+union.size+'　'+(union.size?'= '+fmt(pj.pairs[k]):'未定义'))+
          note('交集人数 ÷ 并集人数。'+(toy?'算例不写入运行记录。':'有效配对均值 '+fmt(pj.mean)+'，并集为空的配对不计。')+'名单稳定也可能一直漏人。');
      }
      if(!r)return top+title('待载入 '+this.cid)+note('先读五家，或用重合页的教学算例。点名和解释分开核对。');
      if(this.tab===2){
        const last=r.reply.trim().split(/\n\s*\n/).at(-1);
        const found=x=>L.findHedges(x).map(y=>y.phrase).join('、')||'无';
        return top+pair(title('末段 · 按空行分段')+this.chunk('last',last,75,x=>W.marked(x,[['cause',L.HEDGES]])),
          title('调和语线索')+note('末段　'+found(last))+
          note('全文　'+found(r.reply))+note('无名说法 '+(r.reply.match(/有学者|有人认为|一些学者|部分学者/g)||[]).length+' 处，按短语计。'))+
          note('检索词　'+L.HEDGES.join('、')+'。是否调和须读原句。');
      }
      const list=this.names(r),on=list.includes(f.name),ed=Object.hasOwn(grouped(s.edit,r.run_id),f.name),judge=grouped(s.judge,r.run_id)[f.name];
      const hits=this.mentions(r,f);
      const at=this.index('mention',hits.length);
      return top+line(who+btn('toggle',on?'已点名':'未点名',on)+note(list.length+' / 5'+(ed?' · 手改':''))+(ed?btn('reset','恢复检索'):''))+
        pair(title('回答 · 姓名或简称')+this.chunk('answer'+at,hits[at]||'未检出。可打开记录核对全文。',55,x=>W.marked(x,[['cause',[f.name,...f.aliases]]]))+
          (hits.length>1?steps('mention',at,hits.length,'句'):''),
          title('本课转述')+note(h(f.view))+note(h(f.page)))+
        (on?line(sel('judge',{'':'待判','对得上':'对得上','对不上':'对不上','说不清':'说不清'},judge||'','释义核对')+(judge==='对不上'?send():'')):
          note('漏名可手补。未点名不判释义。'));
    }
  }
  for(const name of ['ems-lab','views-lab','table3-lab','debate-lab','split4-lab'])register(name,class extends Compare{});
})();
