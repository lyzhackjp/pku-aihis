/* 第十一周　明引与立场　D00–D04　候选，未经教师确认 */
(() => {
  'use strict';
  const {esc:h,register,DATA,download} = window.Deck;
  const W = window.W11, {Mat:M,Through:T,L} = W;
  const U = window.WritingTools, S = window.W11_STATIC, S2 = window.W11_STATIC2;
  const EX = window.W11_EXAMPLES;
  const button = (k,label,on=false,extra='') => `<button type="button" data-k="${h(k)}" class="${on?'lit':''}" ${extra}>${label}</button>`;
  const select = (k,label,val,options) => `<select data-k="${h(k)}" aria-label="${h(label)}">${options.map(([v,t])=>`<option value="${h(v)}" ${String(v)===String(val)?'selected':''}>${h(t)}</option>`).join('')}</select>`;
  const row = html => `<div class="wr-row">${html}</div>`;
  const note = text => `<p class="wr-note">${text}</p>`;
  const pair = (one,two) => `<div class="wr-pair"><section>${one}</section><section>${two}</section></div>`;
  const title = text => `<h3>${text}</h3>`;
  const num = (v,n) => Number.isInteger(v) ? Math.min(Math.max(0,v),Math.max(0,n-1)) : 0;
  const pages = (key,pos,n) => n<2 ? '' : row(button('move:'+key+':'+(pos-1),'上段',false,pos===0?'disabled':'')+`<small>${pos+1} / ${n}</small>`+button('move:'+key+':'+(pos+1),'下段',false,pos===n-1?'disabled':''));
  const paper = (s,key,text,limit=104) => {
    const parts=U.chunks(text||'暂无文字',limit),i=num(s[key],parts.length);
    return `<p class="wr-copy">${h(parts[i])}</p>`+pages(key,i,parts.length);
  };
  const textBox = (key,label,value,hint,lines=3)=>`<label>${label}<textarea data-k="${key}" rows="${lines}" placeholder="${h(hint)}">${h(value)}</textarea></label>`;
  const glossary=DATA.glossary.categories.flatMap(c=>c.terms);
  const cur=()=>document.querySelector('deck-slide.current .wr');
  const labels=['人工智能辅助论文写作','怎样才算明引？','按谁的次序写综述？','哪些格子能交给模型？','综述里，哪一句是我的判断？'];
  const short=['明引与立场','陈澧《引書法》','综述矩阵','矩阵的分工','从列到段'];
  const terms=[['矩阵','行是文献，列是比较项目。横读一家，纵看各家对同一问题的看法。'],
    ['回应','辨认一家学说所针对的说法。须区分作者明说的对象和读者的推断。'],
    ['立场','我从哪一家出发，怎样处理反证，还要追问什么？这取决于我的研究问题。']];
  class Writing extends W.Lab {
    get noShell() { return true; }
    connectedCallback() {
      this.classList.add('wr');
      this.addEventListener('keydown',e=>{
        if (e.isComposing) return;
        if (e.key==='Escape' && this.overlay) { e.stopPropagation(); this.close(); }
        if (['ArrowLeft','ArrowRight','Home','End','PageUp','PageDown'].includes(e.key)) e.stopPropagation();
      });
      super.connectedCallback();
    }
    // 本页输入保留光标。其他页的变更仍经贯穿记录事件通知。
    set(patch,{redraw=true}={}) {
      Object.assign(this.s,patch);
      this._busy=true;
      try { T.save(); } finally { this._busy=false; }
      if (redraw) this.render();
    }
    focus(key) { this.querySelector(`[data-k="${CSS.escape(key)}"]`)?.focus({preventScroll:true}); }
    open(mode,key) {
      this.origin=key; this.overlay=mode; this.word=0; this.part=0; this.msg='';
      this.render(); this.focus('back');
    }
    close() { this.overlay=''; this.render(); if(this.origin==='top') document.querySelector('.deck-top [data-entry=concepts]')?.focus(); else this.focus(this.origin); }
    render() {
      const i=+this.pid.slice(1),p=this.page(),s=this.s;
      const tab=num(s.tab,p.steps.length);
      const tabs=p.steps.map((x,j)=>button('tab:'+j,h(x),tab===j,`aria-pressed="${tab===j}"`)).join('');
      const heading=this.overlay ? (this.overlay==='word'?'概念表':'本机记录') : labels[i];
      const header=`<div class="wr-head"><div><small>第十一周　/　${this.pid}　${short[i]}</small><h2>${heading}</h2></div>
        <div class="wr-tabs">${this.overlay ? button('back','返回原页') : tabs}</div></div>`;
      this.out(header+`<div class="wr-body">${this.overlay ? this.detail() : this.content(s,tab)}</div>`+
        `<div class="wr-foot">${this.overlay ? note('Esc 返回，保留先前的选择。') : this.footer(s)}</div>`);
    }
    footer(s) {
      const at=terms.findIndex(([name])=>name===s.brief);
      return `<div class="wr-def">${row(terms.map(([name],j)=>button('brief:'+j,name,j===at)).join('')+button('words','词条 ↗'))}
        <p>${at<0?h(this.page().anchor.replace('@fig-matrix','图 1').replace('@fig-cols','图 2')):terms[at][1]}</p></div>${button('records','备份')}`;
    }
    detail() {
      if (this.overlay==='files') return title('保存这一讲的选择和填写')+
        note('备份含自己输入的文字和运行记录。请留在本机。恢复成功后替换当前记录，课堂材料包需单独载入。')+
        row(button('export','导出 JSON')+`<label>恢复记录 <input type="file" data-k="restore" accept=".json"></label>`)+
        `<p role="status">${h(this.msg)}</p>`;
      const t=glossary[this.word];
      const body=[t.fields.problem,...t.paragraphs,t.fields.alias,t.fields.classroom,t.fields.confusion,t.fields.history].filter(Boolean).join('\n');
      const parts=U.chunks(body,175);
      return row(select('word','概念词条',this.word,glossary.map((t,i)=>[i,t.term]))+`<small>${h(t.fields.where)}</small>`)+
        title(h(t.term)+'　'+h(t.en))+`<p class="wr-copy">${h(parts[this.part])}</p>`+pages('part',this.part,parts.length)+
        row(button('first','首见页 '+h(t.first_slide))+button('original','查阅原表 D21'));
    }
    onClick(e) {
      const k=e.target.closest('[data-k]')?.dataset.k;
      if (!k) return;
      const [action,index,n]=k.split(':');
      if (action==='tab'||action==='to') {
        if (this.pid==='D02' && index==='3' && this.s.tab!==3) this.s.earlier=this.s.tab||0;
        if (this.pid==='D02' && this.s.tab===3 && this.s.restoreLeft!==undefined) {
          this.s.left=this.s.restoreLeft; delete this.s.restoreLeft;
        }
        this.set({tab:+index}); this.querySelector('.wr-tabs .lit')?.focus(); }
      else if (action==='brief') this.set({brief:this.s.brief===terms[index][0]?'':terms[index][0]});
      else if (action==='words'||action==='records') this.open(action==='words'?'word':'files',k);
      else if (action==='back') this.close();
      else if (action==='original') document.querySelector('concept-table').lookup(this,k,glossary[this.word].term);
      else if (action==='first') {
        const page=glossary[this.word].first_slide;
        if (page===this.pid) this.close();
        else this.jump(page,k);
      }
      else if (action==='export') download('week11.json',T.export(),'application/json');
      else if (action==='move') {
        if (index==='part') { this.part=+n; this.render(); }
        else this.set({[index]:+n,...(index==='hit'?{matched:0,slice:0}:index==='group'?{left:this.data().rows[+n*6].i,claim:0}:{})});
        const choices=[...this.querySelectorAll(`[data-k^="move:${index}:"]:not(:disabled)`)];
        choices.at(+n===0?0:-1)?.focus();
      }
      else this.clickItem?.(action,index,n);
    }
    jump(id,key) {
      const deck=this.closest('deck-container');
      const back=document.createElement('button');
      back.className='wr-home'; back.textContent='返回 '+this.pid;
      back.onclick=()=>{back.remove();deck.go(this.pid);this.focus(key);};
      deck.querySelector('.wr-home')?.remove();
      deck.querySelector('.deck-nav').append(back);
      deck.go(id);back.focus();
      const seen=new MutationObserver(()=>{ if(this.closest('deck-slide').classList.contains('current')){back.remove();seen.disconnect();} });
      seen.observe(this.closest('deck-slide'),{attributes:true,attributeFilter:['class']});
    }
    onInput(e) {
      if (e.target.matches('textarea')) this.edit?.(e.target.dataset.k,e.target.value);
    }
    async onChange(e) {
      const k=e.target.dataset.k,v=e.target.value;
      if (k==='word') {this.word=+v;this.part=0;this.render();}
      else if (k==='restore' && e.target.files[0]) {
        try {
          const res=T.import(await e.target.files[0].text());
          if (res.ok) for (const lab of document.querySelectorAll('.wr')) { lab.error=null; lab.sent=''; }
          this.msg=res.ok?'已恢复贯穿记录。':'未恢复，原记录保留。'+res.error;
        } catch { this.msg='读取失败，请检查文件。'; }
        this.render();
      }
      else if (!e.target.matches('textarea')) this.change?.(k,v);
    }
  }
  document.addEventListener('click',e=>{
    if (e.target.closest('[data-entry=concepts]') && cur()) {
      e.stopPropagation();
      const a=cur();
      if (a.pid==='D21') a.leave();
      else if (a.overlay==='word') a.close(); else a.open('word','top');
    }
  },true);
  window.addEventListener('DOMContentLoaded',()=>{
    const bar=document.querySelector('.deck-top');
    if (!bar) return;
    const menu=document.createElement('button');
    menu.className='wr-menu';menu.textContent='工具';
    menu.setAttribute('aria-expanded','false');
    const toggle=on=>{bar.classList.toggle('wr-open',on);menu.setAttribute('aria-expanded',String(on));};
    menu.onclick=()=>toggle(!bar.classList.contains('wr-open'));bar.append(menu);
    document.addEventListener('click',e=>{if (!bar.contains(e.target)||e.target.closest('.pack-bar button'))toggle(false);});
    document.addEventListener('keydown',e=>{if(e.key==='Escape' && bar.classList.contains('wr-open')){toggle(false);menu.focus();e.stopPropagation();}});
  });
  class Cover extends Writing {
    content(s,tab) {
      const r=T.get(), counts=[r.matrix.length,r.paragraphs.length,r.edits.length,r.register.filter(x=>x.kind==='note_check').length];
      if (!tab) return `<p class="wr-lead">这一页文字里，<br><em>哪些是我的判断，</em><br>读者能不能一条一条查回去？</p>
        <div class="wr-gates">${S.gates.map(([label,id,text],i)=>button('gate:'+id,
          `<small>${id}　已记 ${counts[i]}</small><b>${label} ↗</b>${h(text)}`)).join('')}</div>`;
      const types=['实际计算','实际调用','预存回放','教学构造','静态'],i=num(s.kind,types.length);
      const hits=DATA.pages.filter(x=>x.nature.some(n=>n.tier===types[i]));
      return row(types.map((x,j)=>button('kind:'+j,x,i===j)).join(''))+
        title(['由浏览器按输入算出','当场请求模型，须核调用记录','调出先前保存的回答','为课堂编写的例子','读既有文字与数据'][i])+
        `<div class="wr-links">${hits.map(x=>button('gate:'+x.id,x.id)).join('')}</div>`+
        note('据页表列出具备此功能的页。网页版粘贴来自手工录入。未载入时没有可读的回答。');
    }
    clickItem(k,id) { if(k==='gate') this.jump(id,'gate:'+id); else if(k==='kind') this.set({kind:+id}); }
  }
  register('hero-cover11',Cover);
  class Borrow extends Writing {
    defaults() {return {picked:[],k:12,own:'',ownSrc:'',useOwn:false};}
    content(s,tab) {
      if (tab===0) {
        const first=M.text('chenli-yinshufa').split('\n').find(t=>t.includes('明引'));
        return title('陈澧《引書法》第一条')+
          `<blockquote>${first?W.marked(first,[['key',['當明引不當暗襲','心術之篤實','見聞之淵博']]]):'录文未载入。'}</blockquote>`+
          note('黄國聲主编《陳澧集》第六册，上海古籍出版社，2008 年，原书第 232–233 页。录文待逐字复核。')+
          row(button('to:1','去练习甲选句 →')+'“两善”指心术的笃实与见闻的渊博。');
      }
      if (tab===3) return title('换用自己的两段文字')+pair(textBox('own','草稿',s.own,'先写草稿'),textBox('ownSrc','原文',s.ownSrc,'可附〔原刊第12页〕一类标记'))+
        row(button('ownMode','用自填段落选句')+button('preset','回练习甲'))+note('文字只存于本浏览器，随本讲记录导出。换稿后需重新选句。');
      const draft=s.useOwn?s.own:EX['paragraphs.jia'].paragraphs.find(p=>p.para_id==='P2').text;
      const src=s.useOwn?s.ownSrc:['mao-history','mao-conclusion'].map(id=>M.text(id)).filter(Boolean).join('\n');
      const cl=U.clauses(draft);
      const picked=cl.filter((_,i)=>s.picked.includes(i));
      const name=s.useOwn?'自填段落':'练习甲第 2 段 · 教学构造';
      if (tab===1) {
        const group=[],per=matchMedia('(max-width:760px)').matches?85:165;
        let buf=[],len=0;
        cl.forEach(({text},i)=>{
          if (len+text.length>per && buf.length) {group.push(buf);buf=[];len=0;}
          buf.push(button('pick:'+i,h(text),s.picked.includes(i),`aria-pressed="${s.picked.includes(i)}"`));len+=text.length;
        });
        if (buf.length) group.push(buf);
        const j=num(s.block,group.length);
        return row(`<b>${name}</b> 已选 ${picked.length} 句`+button('to:2','核对 →'))+
          note('哪些是前人的话？点选短句，再点取消。')+
          `<div class="wr-lines">${group[j]?.join('')||'草稿为空，请在“自填”补入。'}</div>`+pages('block',j,group.length);
      }
      const dial=row(`<label>连续 <input type="range" min="4" max="20" value="${s.k}" data-k="k"> <b>${s.k} 字</b></label>`+button('to:1','回选区'));
      if (!draft.trim()||!src.trim()) return dial+title(s.useOwn?'请补齐草稿和原文。':'茅文节录未载入')+
        note(s.useOwn?'两段齐备才能比对。':'课前节录仅限本机。可从工具栏导入课堂包，或换用自己的两段文字。')+row(button('to:3','自填两段'));
      const all=U.scan(draft,src,s.k),i=num(s.hit,all.length),f=all[i];
      const match=x=>picked.filter(c=>c.start<x.end && c.end>x.begin);
      const summary=row(`<b>命中 ${all.length} 处</b> 与选区重叠 ${all.filter(x=>match(x).length).length} 处`);
      const caution=note('去空白、控制符和引号，保留标点。只比引号外连续相同的文字，是否暗袭还须人读。');
      if (!f) return dial+summary+title('没有达到这个长度的片段。')+caution;
      const p=f.page?`原刊第 ${f.page}${f.last!==f.page?'–'+f.last:''} 页`:'页码未标';
      const parts=U.chunks(f.text,56),j=num(s.slice,parts.length);
      const mine=match(f).map(x=>x.text).join(' … ');
      return dial+summary+pair(title('我选的短句')+paper(s,'matched',mine||'此处未选',70),
        title(`${s.useOwn?'原文':'茅文'} · ${p} · ${f.len} 字`)+`<p>${!j?h(f.before):''}<mark>${h(parts[j])}</mark>${j===parts.length-1?h(f.after):''}</p>`+pages('slice',j,parts.length))+
        pages('hit',i,all.length)+caution;
    }
    edit(k,v) {this.set({[k]:v,...(this.s.useOwn?{picked:[],block:0,hit:0}:{})},{redraw:false});}
    change(k,v) { if(k==='k') this.set({k:+v,hit:0,matched:0,slice:0}); }
    clickItem(k,i) {
      if(k==='pick') {
        const picks=new Set(this.s.picked);
        if(picks.has(+i)) picks.delete(+i); else picks.add(+i);
        this.set({picked:[...picks],matched:0});
      }
      if(k==='ownMode'||k==='preset') this.set({useOwn:k==='ownMode',picked:[],hit:0,block:0,matched:0,slice:0,tab:1});
    }
  }
  register('borrow-lab',Borrow);

  const example=EX['matrix.wuxu'].rows.map(r=>r.row_id==='m3'?
    {...r,responds_to:'告密致变说',responds_basis:'原文',evidence:'黄彰健《戊戌變法史研究》原书第 496、498–499 页（回应对象）'} : r);
  const field=r=>select('rel:'+r.i,'与我的问题的关系 · '+r.scholar,r.rel,
    [['','尚未表态'],...U.relations.map(x=>[x,x]),...(r.rel&&!U.relations.includes(r.rel)?[[r.rel,r.rel]]:[])]);
  const scholar=r=>h(r.scholar)+(r.year?'　'+h(r.year):'');
  const cite=(r,own)=>{
    if(own) return [r.page?(r.page_system||'所填页码')+' '+r.page:'页码未填',r.evidence].filter(Boolean).join(' · ');
    return ['茅海建（一）原刊第 198–199 页转引','茅文（一）原刊第 199 页，回应另据郭文第 31–32 页',
      '黄著原书第 496、498–499 页','郭文原刊第 31–33 页','茅文（三）原刊第 175 页','刘路生 2005 年，原刊第 47–54 页，论点位置待核'][r.i];
  };
  class Matrix extends Writing {
    defaults(){return {src:'wuxu',rel:{},draftRel:{},sortRel:false};}
    data(){
      const s=this.s,own=s.src==='own',base=own?T.get().matrix:example,picks=own?s.draftRel:s.rel;
      return {own,base,picks,rows:U.rows(base,picks,own,s.sortRel)};
    }
    content(s,tab){
      const {own,rows}=this.data();
      const top=row(select('src','矩阵',s.src,[['wuxu','戊戌告密六家'],['own','我的矩阵 · '+T.get().matrix.length]])+
        button('sort',s.sortRel?'恢复原序':'按关系排',s.sortRel)+button('import','导入表格'));
      if(!rows.length) return top+title('还没有自己的矩阵。')+note('可导入含“学者”和“回应对象”等列的表格，或先在六家中填写关系，送入贯穿记录。');
      const options=rows.map(r=>[r.i,(own?(r.i+1)+' · ':'')+r.scholar+(r.year?' · '+r.year:'')]);
      const a=rows.find(x=>x.i===s.left)||rows[0];
      const b=rows.find(x=>x.i===s.right)||rows.find(x=>x!==a)||a;
      const pick=(k,r)=>select(k,'选择学者 '+(k==='left'?'甲':'乙'),r.i,options);
      const question=note(own?'与我的研究问题有什么关系？':'袁世凯告密的消息，在政变的哪个环节起了作用？');
      const response=r=>`<p><strong class="${r.responds_basis==='推断'?'deduced':''}">${h(r.responds_basis||'未标')}</strong>　${h(r.responds_to||'回应对象待查')}</p>`;
      if(tab===0) {
        const i=num(s.group,Math.ceil(rows.length/6));
        return top+question+`<div class="wr-names">${rows.slice(i*6,i*6+6).map(r=>button('choose:'+r.i,
          `<b>${h(r.scholar)}</b><small>${h(r.year||'年份待查')} · ${h(r.rel||'尚未表态')}</small>`,a===r)).join('')}</div>`+pages('group',i,Math.ceil(rows.length/6))+
          pair(title(scholar(a))+paper(s,'claim',a.claim||'主张未填',68),
            response(a)+row(field(a)+button('to:3','查依据'))+note(h(cite(a,own))));
      }
      if(tab===1) {
        const column=(k,r)=>pick(k,r)+paper(s,'claim'+k,r.claim||'主张未填', 50)+
          response(r)+row(field(r)+(k==='right'&&a===b?'':button('source:'+r.i,'依据')));
        return top+question+pair(column('left',a),a===b?pick('right',b)+note('请选择另一家。'):column('right',b));
      }
      if(tab===2) {
        const open=rows.filter(r=>!r.rel).length;
        const line=rows.filter(r=>r.rel).map(r=>`${r.rel}　${r.scholar}`).join('\n');
        return top+row(`<b>尚未表态 ${open} / ${rows.length}</b>`+button('send','送入 D18'))+
          pair(title('我的提纲')+paper(s,'plan',line||'先选一家，说明它与问题的关系。',92),
            title('这一段还要追问什么？')+note(own?'只更新动过的格。清空关系会一并清空填写人。':'只送出自己选过的非空格。已送出的行可在“我的矩阵”清空。')+
            `<p role="status">${h(this.sent||'')}</p>`);
      }
      const huang=(!own && a.row_id==='m3') || (own && a.w11_example==='m3');
      const srcId=['mao-history','guo-2002','','guo-2002','mao-conclusion','liu-2005'][a.i];
      const origin=own?'':M.text(srcId);
      const wanted=[['198','199'],['31','32'],[],['31','32','33'],['175'],[]][a.i]||[];
      const pagesText=L.splitPages(origin).filter(p=>!wanted.length || wanted.includes(p.page)).map(x=>(x.page?'〔原刊第'+x.page+'页〕':'')+x.text).join('\n');
      return row(pick('left',a)+button('to:'+num(s.earlier,3),'回矩阵'))+response(a)+note(h(cite(a,own)))+
        (origin?note(h(M.entry(srcId).citation)):'')+
        (huang ? pair(title('黄鸿寿与李剑农')+
          '黄鸿寿说荣禄乘专车抵京，请太后训政。李剑农据黄说。黄彰健认为这是推测，依据不足。'+note('《戊戌變法史研究》原书第 496、498–499 页。教学概括。'),
          title('丁文江存疑')+'黄著第 499 页引作“現在還不能確定”。茅海建（一）第 198–199 页转引丁、赵作“还待考证”。'+note('两路转引各从其本，异文成因待核。课前矩阵仍作“需回原文”。')):
          paper(s,'source',pagesText||[a.claim_quote?'“'+a.claim_quote+'”':'',own?'据导入表核原件。':'未载入原文节录，请据所列出处回查。'].join(' '),140));
    }
    clickItem(k,id) {
      const {own,base,picks,rows}=this.data();
      this.sent='';
      if(k==='sort') this.set({sortRel:!this.s.sortRel,group:0,plan:0,left:null,right:null,claim:0,claimleft:0,claimright:0});
      if(k==='choose') this.set({left:+id,claim:0,source:0,claimleft:0});
      if(k==='source') this.set({left:+id,earlier:1,tab:3,source:0,restoreLeft:this.s.left??null});
      if(k==='import') W.Importer.open('matrix');
      if(k==='send'){
        const {result,count}=U.send(T.get().matrix,base,picks,own);
        T.get().matrix=result;
        this.sent=count?'已送入 '+count+' 行。':'没有可送入的判断。';
        this.set(own?{draftRel:{}}:{});
      }
    }
    change(key,value){
      const {picks,rows}=this.data();
      this.sent='';
      const [k,i]=key.split(':');
      if(k==='src') this.set({src:value,left:null,right:null,group:0,plan:0,source:0,claim:0,claimleft:0,claimright:0});
      if(k==='left'||k==='right') this.set({[k]:+value,source:0,claim:0,['claim'+k]:0});
      if(k==='rel'){
        picks[rows.find(x=>x.i===+i).key]=value;
        const [a,b]=rows;
        const left=this.s.left??a.i,right=this.s.right??(left===a.i?b?.i:a.i);
        this.set({plan:0,left,right});
      }
    }
  }
  register('matrix-lab',Matrix);
  const services=['deepseek','kimi'];
  const names=['DeepSeek','Kimi'];
  const model=s=>select('provider','服务',s.provider||'deepseek',services.map((x,i)=>[x,names[i]]));
  const sourceTag=r=>r.origin_mode==='teaching-construct'||r.mode==='teaching-construct'?'教学构造':r.mode==='live'?'实际调用':'预存回放';
  const info=r=>note(h([sourceTag(r),r.model||r.preset,(r.date||'').slice(0,10),'温度 '+(r.temperature??'未录')].filter(Boolean).join(' · ')));
  function condition(s,id) {
    const c=W.card(id),gate=L.gate(c,M.entries());
    const input=c.materials.map(m=>m.label+(gate.sendable_ids.includes(m.entry_id)?'（可用）':'（缺件或受限）')).join('、');
    return title(h(id)+' · '+h(c.title))+note(h(input))+paper(s,'prompt',c.user_template,120)+
      note('课前每家 '+c.samples+' 次。DeepSeek 非思考，温度 0.7。Kimi 思考档位 low。正文按权限填入。');
  }
  class RunLab extends Writing {
    runButton() {return button('run',this.busy?'运行中…':W.Model.state().mode==='live'?'现场调用':'取预存回放',false,this.busy?'disabled':'');}
    async start(id) {
      if(this.busy) return;
      const p=this.s.provider,key=id+'|'+p;
      this.busy=true;
      this.render();
      try {
        const out=await W.Model.run(id,p);
        this.error={key,msg:out.error};
        if(out.run) this.s.sample[key]=out.run.run_id;
      } finally {
        this.busy=false;
        this.set({sent:0,fragment:0});
      }
    }
    errorLine(id){
      const msg=this.error?.key===id+'|'+this.s.provider?this.error.msg:'';
      return msg?paper(this.s,'errorPart',msg,72):'';
    }
  }
  class Cells extends RunLab {
    defaults(){return {bins:{},q:'',qsrc:'mao-conclusion',same:{},provider:'deepseek',sample:{}};}
    content(s,tab){
      const {bins,cols,studies13}=S2;
      const placed=cols.filter(c=>s.bins[c.col]).length,right=cols.filter(c=>s.bins[c.col]===c.bin).length;
      const status=row(`<b>已放 ${placed} / 8</b> 与图 2 相同 ${right} 列`);
      if(!tab){
        const c=cols[num(s.column,cols.length)],v=s.bins[c.col];
        return status+`<div class="wr-fields">${cols.map((x,i)=>button('col:'+i,(s.bins[x.col]?'✓ ':'')+h(x.col),x===c)).join('')}</div>`+
          row(`<b>${h(c.col)}</b>`+select('bin','交给谁填',v||'',[['','请选择'],...bins]))+
          (v?pair(title(v===c.bin?'与图 2 相同':'图 2 的分工')+h(Object.fromEntries(bins)[c.bin]),
            title(h(c.nature))+h(c.check==='—'?'这取决于自己的研究问题。':c.check)):note('选中一列，再决定模型可以做哪一步。'))+
          (placed===8?row(button('to:1','对读两项研究 →')):'');
      }
      if(tab===1){
        if(placed<8) return status+title('还差 '+(8-placed)+' 列。')+row(button('to:0','回去分工'));
        const j=num(s.study,2),st=studies13[j];
        return row(studies13.map((o,i)=>button('study:'+i,h(o.id),i===j)).join(''))+
          (s.references?paper(s,'reference',st.what+'\n'+st.cite):
            `<div class="wr-table">${st.nums.map(([k,v])=>`<div><span>${h(k)}</span><b>${h(v)}</b></div>`).join('')}</div>`)+
          row(button('refs',s.references?'回数字':'对象与出处')+'<small>论文报告值，研究对象均非史学论著。</small>');
      }
      if(tab===2){
        const src=M.text(s.qsrc),result=src&&s.q.trim()?L.quoteCheck(s.q,src):null;
        return row(select('qsrc','所据原文',s.qsrc,[['mao-conclusion','茅海建（三）结论'],['mao-history','茅海建（一）学术史']]))+
          textBox('q','给主张附一条短引',s.q,'粘贴原刊短引',2)+row(button('quote','核对短引'))+
          (!src?note('茅文节录未载入，须在本机导入。'):s.checked&&result?
            title(h(L.QUOTE_STATUS_ZH[result.status])+(result.pages.length?' · 原刊第 '+h(result.pages.join('、'))+' 页':''))+
            paper(s,'miss',result.missed.length?'未核上　'+result.missed.map(m=>m.text).join('、'):'短引在原文中，概括的范围还要自己核。',88):
            note('请填写短引再核对。'));
      }
      const p=s.provider,rs=W.runsFor('R1',p);
      const cells=services.map(provider=>{
        const both=W.runsFor('R1',provider).slice(0,2);
        if(both.length<2) return null;
        const key=JSON.stringify([provider,...both.map(x=>x.run_id)]);
        const [q1,q2]=both.map(r=>L.extractQuotes(r.reply)[0]?.text||'');
        return {key,q1,q2,value_same:s.same[key]?s.same[key]==='y':null};
      }).filter(Boolean);
      const cs=L.consistency(cells),cell=cells.find(c=>JSON.parse(c.key)[0]===p);
      const top=row(model(s)+this.runButton()+button('card',s.card?'回比较':'条件 R1'));
      if(s.card) return top+condition(s,'R1');
      const messages=rs.length>=2?'':this.errorLine('R1');
      if(!rs.length) return top+title('同一格问两次')+note('茅海建一行。本服务尚无回答，载入两次记录后比较主张和第一处短引。')+messages;
      const view=i=>rs[i]?info(rs[i])+paper(s,'ans'+i,s.quotes?L.extractQuotes(rs[i].reply)[0]?.text||'无短引':rs[i].reply,matchMedia('(max-width:760px)').matches?42:92):note('缺第二份回答。');
      const rate=(v,n)=>n?Math.round(v*n)+'/'+n:'—';
      return top+pair(view(0),view(1))+messages+row(button('quotes',s.quotes?'看回答':'看短引')+(cell?
        select('same','两次主张是否相同',s.same[cell.key]||'',[['','主张未判'],['y','主张相同'],['n','主张不同']]):''))+
        note(`两家各取前两答。主张一致 ${rate(cs.value,cs.n_value)}，短引一致 ${rate(cs.quote,cs.n_quote)}。未判主张、两次均无短引各自不计。引文忽略空白、引号与中英文逗号、句号。`);
    }
    edit(k,v){if(k==='q') this.set({q:v,checked:false},{redraw:this.s.checked===true});}
    change(k,v){
      const s=this.s;
      if(k==='bin'){
        const col=S2.cols[num(s.column,S2.cols.length)].col;
        this.set({bins:{...s.bins,[col]:v}});
      }
      if(k==='qsrc') this.set({qsrc:v,checked:false});
      if(k==='provider') this.set({provider:v,ans0:0,ans1:0});
      if(k==='same'){
        const key=JSON.stringify([s.provider,...W.runsFor('R1',s.provider).slice(0,2).map(x=>x.run_id)]);
        this.set({same:{...s.same,[key]:v}});
      }
    }
    clickItem(k,i){
      if(k==='col') this.set({column:+i});
      if(k==='study') this.set({study:+i,reference:0});
      if(k==='quote') this.set({checked:true,miss:0});
      if(k==='refs') this.set({references:!this.s.references});
      if(k==='quotes') this.set({quotes:!this.s.quotes,ans0:0,ans1:0});
      if(k==='card') this.set({card:!this.s.card,prompt:0});
      if(k==='run') this.start('R1');
    }
  }
  register('cells-lab',Cells);

  const cards=['D1A','D1B'];
  const listFor=id=>services.flatMap(p=>W.runsFor(id,p));
  const ratio=(s,id)=>{
    const rows=listFor(id),marked=rows.filter(r=>Number.isInteger(s.isay[r.run_id]));
    const yes=marked.filter(r=>s.isay[r.run_id]>=0).length;
    return `${id}　${marked.length?yes+'/'+marked.length:'—'}（共 ${rows.length}）`;
  };
  class Demo extends RunLab {
    defaults(){return {provider:'deepseek',cid:'D1A',sample:{},isay:{},conv:''};}
    content(s,tab){
      if(tab===3) return title('课前十二份综述，九份写成“折中”一类')+
        pair(...['只给矩阵','另附茅文'].map((label,i)=>`<b>${cards[i]} · ${label}</b>
          <div class="wr-dots">${Array.from({length:6},(_,j)=>`<i class="${j<4+i?'fill':''}"></i>`).join('')}</div><b>${4+i} / 6</b>`))+
        note('11 月 26 日备课判读。两组都逐家排列，末句均未提出本文的问题。“折中”“折衷”“调和”合计九份。格子只表示份数。');
      if(tab===4) {
        const {scores,invalid}=U.compare(s.conv,L);
        return textBox('conv','每段一行，标明写作方式',s.conv,'模型｜第一段\n模型｜第二段\n独写｜第三段\n独写｜第四段',4)+
          row(button('calc','比较两组')+`<small>${s.computed?'跳过 '+invalid+' 行':'每组至少两段，每段至少两字'}</small>`)+
          (s.computed?pair(...scores.map(x=>title(x.label+'　'+(x.mean==null?'不足两段':x.mean.toFixed(3)))+x.n+' 段 · '+x.pairs+' 对')):'')+
          note('去空白与标点，取相邻两字组成的集合。每对的相似度 = 交集大小 ÷ 并集大小，再求组内平均。C-03 课堂算例。');
      }
      const id=s.cid,p=s.provider,key=id+'|'+p,rs=W.runsFor(id,p);
      const run=rs.find(x=>x.run_id===s.sample[key])||rs[0];
      const head=row(select('cid','条件',id,[['D1A','D1A 矩阵'],['D1B','D1B 加茅文']])+model(s)+
        (rs.length>1?select('sample','回答',run.run_id,rs.map((r,i)=>[r.run_id,'第 '+(i+1)+' 答'])):'')+(tab===0?this.runButton():''));
      if(tab===2) return head+condition(s,id)+note('两组都用课前的前四列。黄彰健一格沿用初填状态，不带入本页以外的判断。');
      const lines=L.splitSentences(run?.reply),i=num(s.sent,lines.length),sel=run?s.isay[run.run_id]:null;
      const hits=U.rules(lines,S.demo1Rules);
      const excerpt=()=>{
        if(!run) return title('尚未载入回答')+note('可用本机材料包或导入的运行记录。也可先看示范段和课前汇总。');
        const pieces=U.chunks(lines[i]||'',69),j=num(s.fragment,pieces.length);
        const [harm,fake]=hits.flags[i]||[[],[]];
        const label=[hits.list[i]?'逐家列举':'',harm.length?'调和':'',fake.length?'共识':''].filter(Boolean).join(' · ');
        const text=W.marked(pieces[j]||'',[['harm',harm],['fake',fake]]);
        return info(run)+row(select('sent','句序',i,lines.map((_,j)=>[j,'第 '+(j+1)+' / '+lines.length+' 句']))+`<small>${label||'未见三类提示'}</small>`)+
          button('mark',text,sel===i,`aria-pressed="${sel===i}"`)+pages('fragment',j,pieces.length);
      };
      if(tab===1) return head+pair(excerpt(),title('讲义 1.3 · 教学构造')+paper(s,'modelParagraph',S.model13,matchMedia('(max-width:760px)').matches?56:105))+
        note('按出发点、反证、追问来写。比较两段的末句，谁提出了自己的问题？');
      const status=sel==null?'未标':sel===-1?'无':'第 '+(sel+1)+' 句';
      return head+excerpt()+this.errorLine(id)+(run?row(button('none','标无',sel===-1)+button('reset','撤销标注')+'我的判断 · '+status):'')+
        note('点句子标出自己的判断。提示词只帮助找句子，须回原文核对。')+
        row(`<b>有判断 / 已标</b>　${ratio(s,'D1A')}　${ratio(s,'D1B')}`);
    }
    edit(k,v){if(k==='conv') this.set({conv:v,computed:false},{redraw:this.s.computed===true});}
    change(k,v){
      const s=this.s,key=s.cid+'|'+s.provider;
      if(k==='provider'||k==='cid') this.set({[k]:v,sent:0,fragment:0,prompt:0});
      if(k==='sample') this.set({sample:{...s.sample,[key]:v},sent:0,fragment:0});
      if(k==='sent') this.set({sent:+v,fragment:0});
    }
    clickItem(k){
      const s=this.s;
      if(k==='calc') this.set({computed:true});
      if(k==='run') this.start(s.cid);
      if(!['mark','none','reset'].includes(k)) return;
      const key=s.cid+'|'+s.provider,rs=W.runsFor(s.cid,s.provider);
      const r=rs.find(x=>x.run_id===s.sample[key])||rs[0]; if(!r) return;
      const isay={...s.isay};
      if(k==='reset') delete isay[r.run_id];
      else Object.defineProperty(isay,r.run_id,{value:k==='none'?-1:num(s.sent,L.splitSentences(r.reply).length),enumerable:true});
      this.set({isay});
    }
  }
  register('isay-lab',Demo);
  W.writing = {RunLab,button,select,row,note,pair,title,num,pages,paper,textBox,model,info,labels,short};
})();
