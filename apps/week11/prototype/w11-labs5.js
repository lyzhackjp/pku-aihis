/* 第十一周 D21 概念原表与 D22 案例整理　候选，未经教师确认 */
(() => {
  'use strict';
  const {esc:h,register,store,DATA,DECK,pageById,parseConceptMd,rerender}=window.Deck;
  const W=window.W11,{button:b,select:sel,row,title,note,num,paper}=W.writing;
  const {Appendix,list,switcher}=W.appendix;
  const chunks=window.WritingTools.chunks;
  const text=x=>typeof x==='string'&&!!x.trim();
  const fields=['alias','where','problem','classroom','confusion','history'];
  // 导入表只用于本机查阅，顶栏查课堂词条仍可到达课件原表。
  function check(doc){
    const reject=()=>{throw Error('请核对分组、词条、释文和页号。');};
    if(!Array.isArray(doc?.categories)||!doc.categories.length||
       (doc.intro!=null&&typeof doc.intro!=='string')||
       (doc.previous!=null&&(!Array.isArray(doc.previous)||!doc.previous.every(text))))reject();
    for(const group of doc.categories){
      if(!text(group?.label)||!Array.isArray(group.terms)||!group.terms.length)reject();
      for(const t of group.terms){
        if(!text(t?.term)||typeof t.en!=='string'||!Array.isArray(t.paragraphs)||
           !t.fields||typeof t.fields!=='object'||Array.isArray(t.fields)||
           !Object.entries(t.fields).every(([k,v])=>fields.includes(k)&&typeof v==='string')||
           !t.paragraphs.every(text)||(!t.paragraphs.length&&!Object.values(t.fields).some(text))||
           (t.first_slide!=null&&(!pageById(t.first_slide)||t.first_slide==='D21'))||
           (t.formula!=null&&typeof t.formula!=='boolean'))reject();
      }
    }
    return doc;
  }
  const entries=doc=>doc.categories.flatMap(c=>c.terms.map(t=>({...t,group:c.label})));
  const viewKey=DECK.store+'D21-view';
  const initial=()=>({q:'',pos:0,topic:0,part:0,tab:0,intro:0});
  class Concepts extends HTMLElement {
    connectedCallback(){
      this.classList.add('wr','appendix');
      this.pid='D21';
      const saved=store.get('concepts',null);
      try{if(saved)this.local=check(saved);}catch{this.msg='原有本机表无法读取，当前显示课程原表。';}
      this.s={...initial(),custom:!!this.local};
      try{
        const v=JSON.parse(sessionStorage.getItem(viewKey));
        if(v&&typeof v.q==='string')this.s={...this.s,...v};
      }catch{}
      this.addEventListener('input',e=>{
        if(e.target.dataset.k==='query')this.update({q:e.target.value,pos:0,topic:0,part:0});
      });
      this.addEventListener('change',e=>{
        const k=e.target.dataset.k;
        if(k==='file')this.readFile(e.target.files[0]);
        if(k==='entry')this.update({pos:+e.target.value,topic:0,part:0});
        if(k==='topic')this.update({topic:+e.target.value,part:0});
      });
      this.addEventListener('click',e=>this.act(e.target.closest('button')?.dataset.k));
      this.addEventListener('keydown',e=>{
        if(['ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'].includes(e.key))e.stopPropagation();
      });
      window.addEventListener('keydown',e=>{
        if(e.key==='Escape'&&!e.isComposing&&e.keyCode!==229&&this.closest('.current')&&!document.querySelector('.overview,dialog[open],.model-shade,.wr-open')){
          e.stopPropagation();this.leave();
        }
      },true);
      this.render();
    }
    get doc(){return this.s.custom&&this.local||DATA.glossary;}
    get hits(){
      const q=this.s.q.trim().toLowerCase();
      return entries(this.doc).filter(t=>[t.term,t.en,...Object.values(t.fields),...t.paragraphs].join(' ').toLowerCase().includes(q));
    }
    focus(k){this.querySelector('[data-k="'+CSS.escape(k)+'"]')?.focus({preventScroll:true});}
    update(patch,key){
      Object.assign(this.s,patch);
      try{sessionStorage.setItem(viewKey,JSON.stringify(this.s));}catch{}
      this.render();
      if(key)this.focus(key);
    }
    lookup(from,key,term){
      const pos=entries(DATA.glossary).findIndex(t=>t.term===term);
      this.msg='';this.update({...initial(),pos:Math.max(0,pos),custom:false,from:from.pid,key});
      this.closest('deck-container').go('D21');
      this.focus('return');
    }
    leave(){
      const {from,key}=this.s,deck=this.closest('deck-container');
      this.update({from:null,key:null});
      if(!from||!pageById(from)||from==='D21'){deck.toggleMap(true);deck.querySelector('.overview [data-act=map]')?.focus();return;}
      deck.go(from);
      const src=deck.querySelector('deck-slide.current .wr');
      if(key&&key!=='top')src?.focus(key);
      if(!src?.contains(document.activeElement))deck.querySelector('[data-entry=concepts]').focus();
    }
    async readFile(f){
      if(!f)return;
      const token=this.pending={};
      try{
        const raw=(await f.text()).replace(/^\uFEFF/,'');
        if(token!==this.pending)return;
        const json=/\.json$/i.test(f.name);
        const doc=check(json?JSON.parse(raw):parseConceptMd(raw));
        if(!json&&((raw.match(/^###(?: |$)/gm)||[]).length!==entries(doc).length||
           /^(?:###|##)\s*$/m.test(raw)))throw Error();
        store.set('concepts',doc);
        if(JSON.stringify(store.get('concepts',null))!==JSON.stringify(doc))throw Error();
        this.local=doc;
        this.msg='已导入 '+entries(doc).length+' 条。';
        this.update({...initial(),custom:true},'entry');
      }catch{
        this.msg='导入失败，保留原表。请核对分组、词条、释文和页号。';
        this.render();this.focus('file');
      }
    }
    act(k){
      if(!k)return;
      const [a,j]=k.split(':');
      if(a==='return')this.leave();
      if(a==='tab')this.update({tab:+j},k);
      if(a==='clear')this.update({q:'',pos:0,topic:0,part:0},'query');
      if(a==='part'||a==='intro')this.update({[a]:+j},a+'-text');
      if(a==='reset'||a==='use'){
        this.pending=null;
        if(a==='reset'){store.del('concepts');this.local=null;this.msg='已恢复课程原表。';}
        this.update({...initial(),custom:a==='use'},'entry');
      }
      if(a==='first'){
        const t=this.hits[num(this.s.pos,this.hits.length)];
        if(t?.first_slide)W.writing.RunLab.prototype.jump.call(this,t.first_slide,k);
      }
    }
    passage(str,key){
      const parts=chunks(str,126),i=num(this.s[key],parts.length);
      return '<p class="wr-copy" tabindex="-1" data-k="'+key+'-text">'+h(parts[i])+'</p>'+
        (parts.length<2?'':row(b(key+':'+(i-1),'上段',false,i===0?'disabled':'')+'<small>'+(i+1)+' / '+parts.length+'</small>'+b(key+':'+(i+1),'下段',false,i===parts.length-1?'disabled':'')));
    }
    content(){
      const s=this.s,local=this.doc!==DATA.glossary;
      if(s.tab===2)return title('更换本机查阅表')+
        note('可读 Markdown、纯文本或 JSON。只影响本页，单独保存在此浏览器，不随贯穿记录导出。')+
        row('<label>导入<input type="file" data-k="file" accept=".md,.txt,.json"></label>')+
        row((this.local&&!local?b('use','查看本机表'):'')+b('reset','恢复课程原表'))+
        note('恢复会移除已导入的查阅表，请另存原文件。');
      if(s.tab===1)return title('读表次序与前几周的概念')+
        this.passage([this.doc.intro,...(this.doc.previous||[])].filter(Boolean).join('\n')||'这份表没有附加说明。','intro');
      const hits=this.hits,i=num(s.pos,hits.length),t=hits[i];
      const find=row('<input data-k="query" aria-label="搜索概念" placeholder="中文、英文或释义" value="'+h(s.q)+'">'+b('clear','清空')+
        '<small aria-live="polite">'+hits.length+' 条</small>'+(t?list('entry','词条',i,hits.map(x=>x.term)):''));
      if(!t)return find+title('没有找到匹配的概念。')+note('换一个短词，或清空检索条件。');
      const items=[['释义',t.paragraphs.join('\n')],['解决的问题',t.fields.problem],['课堂例子',t.fields.classroom],
        ['容易混淆',t.fields.confusion],['史学应用',t.fields.history],['英文与别称',[t.en,t.fields.alias].filter(Boolean).join('\n')],
        ['分组与位置',[t.group,t.fields.where].filter(Boolean).join('\n')],['词名',t.term]].filter(x=>text(x[1]));
      const j=num(s.topic,items.length),clip=(v,n)=>Array.from(v).length<=n?v:Array.from(v).slice(0,n).join('')+'…';
      return find+'<div class="ap-word"><small>'+h(clip(t.group,16))+'　·　'+h(clip(t.fields.where||'位置待查',22))+'</small>'+
        title(h(clip(t.term,20)))+'</div>'+
        row(list('topic','查阅内容',j,items.map(x=>x[0]))+
          (t.first_slide?b('first','首见页 '+h(t.first_slide)+' ↗'):'<small>首见页待定</small>'))+
        this.passage(items[j][1],'part')+(t.formula?note('公式为纯文本近似，须对原表。'):'');
    }
    render(){
      const s=this.s,back=s.from?'返回 '+h(s.from):'课程地图';
      rerender(this,'<div class="wr-head"><div><small>第十一周　/　D21　'+(this.doc===DATA.glossary?'课程原表':'本机表')+'</small>'+
        '<h2>概念讲解表</h2>'+'</div><div class="wr-tabs">'+['查词','导读','导入'].map((x,i)=>b('tab:'+i,x,s.tab===i)).join('')+'</div></div>'+
        '<div class="wr-body">'+this.content()+'</div><div class="wr-foot">'+
        '<p role="status">'+h(this.msg||'概念讲解表 · 按讲义首见位置回查。')+'</p>'+b('return',back)+'</div>');
    }
  }
  register('concept-table',Concepts);

  const cases=window.W11_PUBLIC.cases;
  const groups=[...new Set(cases.map(c=>c.group))];
  const topics=[
    [['findings','发现'],['limits','局限与核验'],['question','研究问题']],
    [['material','材料'],['methods','方法'],['steps','步骤']],
    [['source','出处与阅读深度'],['access','数据与代码']],
    [['task','学生可做'],['demo','演示建议']]
  ];
  class Cases extends Appendix {
    defaults(){return {group:'',which:0,field:0,passage:0};}
    onClick(e){
      if(e.target.closest('button')?.dataset.k?.startsWith('tab:')){
        this.s.field=0;this.s.passage=0;
      }
      super.onClick(e);
    }
    content(s,tab){
      const shown=cases.filter(c=>!s.group||s.group===c.group);
      const at=num(s.which,shown.length),c=shown[at],j=num(s.field,topics[tab].length);
      const key=topics[tab][j][0],target=window.W11_STATIC2.caseJump[c.id];
      const value=c.id==='C-12'&&key==='limits'?
        '原卡记三处归属待定。课堂已另作归属登记，速记录页影待核。'+c.limits.slice(c.limits.indexOf('本课推论')):c[key];
      return row(sel('group','案例分组',s.group,[['','全部'],...groups.map(v=>[v,v])])+
          list('which','案例',at,shown.map(x=>x.id+'　'+x.title))+'<small>'+(at+1)+' / '+shown.length+' 案</small>')+
        '<article class="ap-entry"><strong>'+c.id+'　·　'+h(c.group)+'　/　讲义 '+h(c.lecture)+'</strong>'+title(h(c.title))+'</article>'+
        switcher('field',topics[tab].map(([,z],i)=>[i,z]),j)+
        paper(s,'passage',value||'本卡未列',matchMedia('(max-width:760px)').matches?105:180)+
        (tab!==3?'':row(target?b('visit:'+target,'去 '+target+' ↗')+
          (c.id==='C-17'?b('visit:D12','文风账本 D12 ↗'):''):note('静态卡 · 依卡上任务自行练习。')));
    }
    pick(k,v){
      if(k==='group')this.set({group:v,which:0,passage:0});
      if(k==='which'||k==='field')this.set({[k]:+v,passage:0});
    }
  }
  register('cases-lab',Cases);
})();
