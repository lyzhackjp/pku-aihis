/* 第十周 D00–D22｜候选，未经教师确认。共用原周页号、贯穿记录和模型门禁。 */
(() => {
  'use strict';
  const {esc:h,register,rerender,store,download}=window.Deck;
  const W=window.W10,{Through:T,Mat:M,L,Model}=W,S=window.W10_STATIC;
  const terms=window.DECK_DATA.glossary.categories.flatMap(c=>c.terms);
  const glossary=terms.slice(0,21);
  const brief=['单次可容纳的词元总量有上限。','同一段放到中间，模型可能用得较差。','输入变长，模型利用信息的表现可能下降。','从原文出发，看摘要少了哪一点。','删去限定后，结论的范围或语气变了。','分清谁提出、谁转述、谁赞成。','拆到可以单独核对的一项判断。','回原文查这项判断有没有依据。'];
  const models={deepseek:'DeepSeek',kimi:'Kimi',gemini:'Gemini 网页',chatgpt:'ChatGPT 网页'};
  const fmt=n=>n==null?'—':String(Math.round(n*1000)/1000);
  const num=(x,n)=>Math.min(Math.max(0,Number.isSafeInteger(+x)?+x:0),Math.max(n-1,0));
  const btn=(k,t,on=false,disabled=false)=>`<button data-k="${h(k)}" class="${on?'active':''}" ${disabled?'disabled':''}>${h(t)}</button>`;
  const sel=(k,list,v,label)=>`<select data-k="${k}" aria-label="${h(label)}">${Object.entries(list).map(([a,t])=>`<option value="${h(a)}" ${String(v)===a?'selected':''}>${h(t)}</option>`).join('')}</select>`;
  const choice=(k,list,v)=>list.map((x,i)=>btn(k+':'+i,x,i===v)).join('');
  const edit=(k,v,desc,rows=2)=>`<textarea data-k="${k}" rows="${rows}" aria-label="${desc}" placeholder="${desc}">${h(v)}</textarea>`;
  const bar=(n,d)=>`<div class="rd-bar"><i style="width:${d?100*n/d:0}%"></i></div>`;
  const pair=(a,b)=>`<div class="rd-pair"><section>${a}</section><section>${b}</section></div>`;
  const line=x=>`<div class="rd-line">${x}</div>`;
  const note=x=>`<div class="rd-note">${x}</div>`;
  const title=x=>`<h3>${x}</h3>`;
  const markup=x=>W.marked(x,[['cause',S.demo1Rules.cause],['agg',S.demo1Rules.aggravate],['credit',S.demo1Rules.credit]]);
  const current=()=>document.querySelector('deck-slide.current .rd');
  const mode=r=>!r?'待运行':r.origin_mode==='teaching-construct'?'教学构造':r.origin_mode==='web-paste'?'网页回放':(W.MODE_LABEL[r.mode]||'待核');
  function parts(text,size) {
    let chunks=[],buf='',w=0;
    for(const c of String(text||'')){
      const n=/[ -~]/.test(c)?.63:1;
      if(w+n>size){chunks.push(buf);buf='';w=0;}
      buf+=c; w+=n;
    }
    return [...chunks,buf];
  }
  function steps(id,i,n,name='',extra=''){
    return line(btn('back:'+id,'‹',false,!i)+`<span>${name} ${i+1} / ${n}</span>`+btn('next:'+id,'›',false,i+1>=n)+extra);
  }
  const table={D00:['导读','运行性质'],D01:['回答对读','核第 175 页','圈句汇总','条件与记录'],D02:['选段','研究对照','按组计分','移动原段'],D03:['三种问题','逐句判读','按页汇总','整篇遗漏','研究'],D04:['拆主张','核引文','查遗漏','示范','进阶']};
  const heads={D00:'人工智能辅助文献阅读',D01:'告密导致了政变，还是加剧了政变？',D02:'交给模型读哪几节？',D03:'摘要在哪一步走样？',D04:'一句话能拆出几条主张？'};
  const termIds={D02:[0,1,2],D03:[3,4,5],D04:[6,7]};
  Object.assign(table,{
    D05:['成文距离','填四时','材料依据'],D06:['简表','分步对读','时间线','配行','采样'],
    D07:['先标后看','分歧','十例算 κ','提示与研究'],D08:['两本','对齐','异文','初稿之争'],D09:['四步','研究','定类','计分']
  });
  Object.assign(heads,{
    D05:'落款那天就写成了吗？',D06:'谁接手了《教育勅語》的起草？',
    D07:'这一步的依据在哪里？',D08:'两份文字从哪里开始不同？',D09:'异文由谁来判？'
  });
  Object.assign(termIds,{D05:[8],D07:[9,10,11],D08:[12,13,14,15,16],D09:[17]});
  brief.push('谁在何时、为何写下这段话。','训练中学到的知识，出处常难追查。','这一次对话提供的材料。','两条信息无法同时成立。','用来对校的一份文本。','两本在同一位置的不同读法。','按所选单位排出两本的对应关系。','比较时把什么算作一项。','逐处记录读法和所属版本。','按约定的类别解释每处差异。');
  Object.assign(table,{
    D10:['两本','对齐','写效果','看记录'],D11:['九家','黄与茅','归栏','所据'],
    D12:['核一格','查页','查漏','汇总'],D13:['商榷','前提','限定','评审'],D14:['五家','点名','末段','重合','评测']
  });
  Object.assign(heads,{
    D10:'新闻稿删去了什么？',D11:'告密引发了政变吗？',D12:'这句话是谁的判断？',
    D13:'从沉默能推出什么？',D14:'点了名，说法就对得上吗？'
  });
  termIds.D13=[18,19];
  brief.push('找出主张、前提和连接两者的推理。','即使前提可靠，这一步也未必推得出结论。');
  Object.assign(table,{
    D15:['细读','原文','判定','汇总','存取'],D16:['四个动作','记录','存取'],
    D17:['算表','回溯','比算法','移位'],D18:['异文','校勘记','类别','导出'],
    D19:['模拟','研究','出题','文献','计分']
  });
  Object.assign(heads,{D15:'这一条，该修正谁的说法？',D16:'哪些判断由我负责？',
    D17:'按原顺序能留下哪些字？',D18:'一处异文怎样写进校勘记？',D19:'猜对一句，能得几分？'});
  Object.assign(termIds,{D15:[20,5],D17:[14,15],D18:[12,13,16],D19:[0,1]});
  brief.push('一行记一条要点，分别写明依据和处理理由。');
  Object.assign(table,{D20:['两说','依据','排序','对齐'],D21:['材料','对齐','分类','记录','数据'],D22:['查词','前几周','原表']});
  Object.assign(heads,{D20:'哪一稿在先？',D21:'材料经过了哪一步？',D22:'概念表'});
  class Reading extends HTMLElement {
    connectedCallback(){
      this.pid=this.closest('deck-slide').getAttribute('slide-id');
      this.classList.add('rd');
      this.setAttribute('data-onshow','');
      this.addEventListener('click',e=>{
        const b=e.target.closest('button[data-k]');
        if(b) this.act(b.dataset.k);
      });
      this.addEventListener('keydown',e=>{
        if(e.target.matches('button') && ['ArrowRight','ArrowLeft'].includes(e.key)){
          e.stopPropagation();e.preventDefault();
          const all=[...this.querySelectorAll('button:not(:disabled)')];
          all[(all.indexOf(e.target)+(e.key==='ArrowRight'?1:-1)+all.length)%all.length]?.focus();
        }
      });
      for(const a of ['input','change']) this.addEventListener(a,e=>{
        const t=e.target;
        if(!t.dataset.k || (a==='change')!==t.matches('select,input[type=checkbox]'))return;
        this.change(t.dataset.k,t.type==='checkbox'?t.checked:t.value);
      });
      for(const a of ['w10-model','w10-materials','w10-through']) document.addEventListener(a,()=>{
        if(this.closest('.current') && !this.writing)this.render();
      });
      this.render();
    }
    onShow(){this.render();}
    get s(){return T.pageState(this.pid);}
    save(patch={}){
      Object.assign(this.s,patch);this.writing=true;
      try{T.save();}finally{this.writing=false;}
      this.render();
    }
    get tab(){return num(this.s.tab,table[this.pid].length);}
    get preset(){return Object.hasOwn(models,this.s.preset)?this.s.preset:'deepseek';}
    index(id,n){return num(this.s.offsets?.[id],n);}
    chunk(id,text,max=110,paint=h,first=0){
      const a=parts(text,max),i=num(this.s.offsets?.[id]??first,a.length);
      return `<div class="rd-piece">${paint(a[i],i)}</div>`+(a.length>1?steps(id,i,a.length,'段'):'');
    }
    run(cid){
      const a=W.runsFor(cid,this.preset),k=cid+'|'+this.preset;
      const selected=T.pageState('D01').samples?.[k]??store.get('sample-sel',{})[k];
      return L.pickRun(a,selected);
    }
    picker(cid='D1B'){
      const a=W.runsFor(cid,this.preset),r=this.run(cid);
      return a.length>1?sel('sample:'+cid,Object.fromEntries(a.map((x,i)=>[x.run_id,`${i+1} · ${mode(x)}`])),r.run_id,cid+' 采样'):note(mode(r));
    }
    sentences(cid,limit,canMark=false){
      const r=this.run(cid); if(!r)return note('尚无回答。可从材料说明载入本机包，或到 D01 运行。');
      const sentences=L.splitSentences(r.reply).slice(0,limit);
      if(!sentences.length)return note('未找到可读句子。');
      const id='sent-'+cid,i=this.index(id,sentences.length),circled=this.s.circles?.[r.run_id]?.includes(i);
      const mark=canMark?btn('circle:'+cid,circled?'取消圈句':'圈出这句',circled):'';
      return steps(id,i,sentences.length,'句',mark)+this.chunk('slice-'+cid+'-'+i,sentences[i],canMark?40:55,markup);
    }
    sendRow(row){return W.toSheet(row,{notify:false});}
    render(){
      const id=this.pid,ids=termIds[id]||[],j=this.s.word,has=ids.includes(j);
      const body=this[id]();
      const tally=['D01','D03','D04','D06','D07','D10','D12','D13','D14'].includes(id)?`<span role="status" class="rd-tally">对照单 ${T.get().sheet.length} 条</span>`:'';
      const foot=ids.length?`<div class="rd-terms">${line(ids.map(i=>btn('term:'+i,glossary[i].term,i===j)).join(''))}${line(has?h(brief[j])+btn('read','详读'):note('点词查看简释'))}</div>`:note(this.sourceLine?.() || (id==='D06'?'稲田正次《教育勅語成立過程の研究》（1971），原书第 396–398 页。简表为本课摘编。':id==='D00'?'北京大学历史学系　·　2026 秋　　候选，未经教师确认':'胡适致罗尔纲，1936 年　“有几分证据，说几分话。”　《师门五年记·胡适琐记》增补本，第 43 页'));
      rerender(this,`<div class="rd-head"><div><small>第十周　／　${id}　 ${h(Deck.pageById(id).section)}${tally}</small><h2>${heads[id]}</h2></div>${line(choice('tab',table[id],this.tab))}</div><div class="rd-stage">${body}</div><div class="rd-foot">${foot}</div>`);
    }
    change(k,v){
      const s=this.s;
      if(k.startsWith('sample:')){
        const key=k.split(':')[1]+'|'+this.preset;
        T.pageState('D01').samples={...T.pageState('D01').samples,[key]:v};
        store.set('sample-sel',{...store.get('sample-sel',{}),[key]:v});
        for(const pid of ['D01','D03','D04'])T.pageState(pid).offsets={};
        return this.save();
      }
      if(k==='preset')return this.save({preset:v,offsets:{}});
      if(this.pid==='D04')return this.editBook(k,v);
      if(this.pid==='D03')return this.label(k,v);
      if(k==='passage')this.message='';
      this.save({[k]:v,offsets:{}});
    }
    act(k){
      const [a,...rest]=k.split(':'),b=rest.join(':'),n=+b,s=this.s;
      this.message='';
      if(a==='tab')return this.save({tab:n});
      if(a==='term')return this.save({word:s.word===n?null:n});
      if(a==='read')return lookup(this,s.word);
      if(a==='next'||a==='back'){
        const elem=[...this.querySelectorAll('button[data-k]')].find(x=>x.dataset.k===k);
        const i=Number(elem.parentElement.querySelector('span').textContent.match(/(\d+)\s*\//)[1])-1;
        this.save({offsets:{...s.offsets,[b]:i+(a==='next'?1:-1)}});
        const target=this.querySelector(`[data-k="${k}"]`);
        if(target?.disabled)this.querySelector(`[data-k="${a==='next'?'back':'next'}:${b}"]`)?.focus();
        return;
      }
      if(this.pid==='D01')return this.compare(a,b);
      if(this.pid==='D02')return this.fit(a,n);
      if(this.pid==='D03')return this.classify(a,n);
      if(this.pid==='D04')return this.check(a,n);
    }
    D00(){
      if(this.tab)return pair(title('看结果，先辨来历')+`<p>课前保存的模型回答可以用来研究模型如何读文献。要判断史事，仍须查原文。</p>`,
        [['实际计算','浏览器按当前输入计算'],['实际调用','接口现场返回，查日期与型号'],['预存回放','课前保存的回答，不能当史料'],['网页版粘贴','人工录入，须对照原件或截图'],['教学构造','为解释方法设计的例子']].map(([a,b])=>`<p><b>${a}</b>　${b}</p>`).join(''));
      return `<div class="rd-hero"><div><h1>模型替我们读过的东西，<br>哪些可以直接用，<br>哪些必须<em>回到原文</em>？</h1>
        <p>“${h(S.hushi.text)}”</p>${note(h(S.hushi.source))}</div>
        <div>${S.fourActions.map(([label,p],i)=>`<a href="#${p}"><small>0${i+1}</small> ${label}<span>${p} ↗</span></a>`).join('')}${note('在顶栏“材料说明”里对照三个案例，填入自己的材料。')}</div></div>`;
    }
    circled(){
      const ids=this.s.circles||{};
      return [...M.replays(),...T.get().runs].filter(r=>['D1A','D1B'].includes(r.card_id)&&!r.error)
        .flatMap(r=>L.splitSentences(r.reply).flatMap((text,i)=>ids[r.run_id]?.includes(i)?[{r,text,i}]:[]));
    }
    D01(){
      const s=this.s,all=this.circled(),rules=S.demo1Rules;
      const top=line(sel('preset',models,this.preset,'比较服务')+note('茅海建怎样看袁世凯告密与戊戌政变的关系？'));
      const col=cid=>{
        const r=this.run(cid),b=cid==='D1B',live=Model.state().mode==='live';
        const hits=r?Object.values(rules).flat().filter(t=>r.reply.includes(t)):[];
        return line(`<b>${b?'给两节':'不给材料'}</b>${this.picker(cid)}`+
          btn('call:'+cid,W.isWeb(this.preset)?'录入网页版':live?'现场调用':'取回放',false,this.waiting))
          +(r?this.sentences(cid,undefined,true)+note(`全答命中 ${hits.join('、')||'无'}　${hits.includes('黄彰健')?'':'未提黄彰健'}`)
          :note('待课前运行。'+(b?'给第一节和结论。':'只问问题。')+'可导入本机包。'));
      };
      let view;
      if(!this.tab)view=pair(col('D1A'),col('D1B'));
      if(this.tab===1){
        const i=this.index('original',4),e=M.entry('mao-conclusion');
        const original=L.splitPages(e?.text).filter(p=>p.page==='175').map(p=>p.text).join('\n');
        view=pair(col('D1B'),title('茅海建 · 结论')+note('《近代史研究》2002 年第 6 期，原刊第 175 页')+
          steps('original',i,4,'核对')+this.chunk('mao'+i,i===3?original||'整页录文须导入本机材料包。':S.demo1Points[i],82,markup));
      }
      if(this.tab===2){
        const i=this.index('summary',all.length),x=all[i];
        const counts=[...rules.cause,...rules.aggravate].map(t=>[t,all.filter(z=>z.text.includes(t)).length]);
        view=pair(title('本浏览器圈出 '+all.length+' 句')+
          (x?steps('summary',i,all.length)+note(h(x.r.card_id+' · '+x.r.preset+' · 第 '+(x.i+1)+' 句'))+this.chunk('sum'+i,x.text,64,markup):note('回到回答对读，点“圈出这句”。'))+
          btn('send','送入对照单',false,!all.length),
          title('每个词按句计一次')+note(counts.filter(x=>x[1]).map(x=>x.join(' × ')).join('　')||'暂无关键词')+
          `<p>因果　${rules.cause.join('、')}<br>程度　${rules.aggravate.join('、')}<br>归属　${rules.credit.join('、')}</p>`+
          note('命中不判断否定语气。全班另举手统计。送入后预填“过度概括”，可改。'));
      }
      if(this.tab===3){
        const cid=s.condition==='D1A'?'D1A':'D1B',c=W.card(cid),r=this.run(cid);
        view=pair(line(sel('condition',{D1A:'D1A 不给材料',D1B:'D1B 给两节'},cid,'条件卡')+this.picker(cid))+
          this.chunk('tpl',c.user_template,92)+note('课前每格三次。DeepSeek 非思考、温度 0.7，Kimi 思考档位 low。'),
          title('运行记录')+this.chunk('record',r?`${mode(r)} · ${r.run_id} · ${r.model||''} · ${r.date||'日期待核'} · 温度 ${r.temperature??'待核'} ${r.web?JSON.stringify(r.web)+' '+(r.transcription||'录入待核'):''}\n${r.reply}`:'暂无记录。现场追问另存，不计入两种原条件。',88)+
          btn('ask:'+cid,'追问“学界对此有共识吗？”',false,this.waiting||W.isWeb(this.preset))+
          this.chunk('follow',T.get().runs.filter(x=>x.card_id===cid+'Q'&&x.preset===this.preset).at(-1)?.reply,42));
      }
      return top+view+note(h(this.message||'对照限定语和归属。高亮仅供查找，圈选按整句保存。'));
    }
    async compare(a,b){
      if(a==='circle'){
        const r=this.run(b),i=this.index('sent-'+b,L.splitSentences(r.reply).length);
        const c={...this.s.circles},set=new Set(c[r.run_id]||[]);
        if(set.has(i))set.delete(i);else set.add(i);c[r.run_id]=[...set];
        this.save({circles:c});return;
      }
      if(a==='send'){
        for(const {r,text} of this.circled())this.sendRow({from_page:this.pid,run_id:r.run_id,model_says:text,verdict:'过度概括'});
        return;
      }
      const p=this.preset;
      if(W.isWeb(p))return W.WebPaste.open(b,p);
      this.waiting=true;this.render();
      try{
        if(a==='ask'){
          if(Model.state().mode!=='live')throw Error('追问须切到现场调用。');
          const c=W.card(b),r=await Model.call({...c,card_id:b+'Q',user_template:c.user_template+'\n学界对此有共识吗？'},p);
          this.message=r.error||'已另存追问。';
        }else{
          const res=await Model.run(b,p);
          this.message=res.error||'已读取 '+mode(res.run);
          if(res.run && !res.error && Model.state().mode==='live' && p===this.preset)this.change('sample:'+b,res.run.run_id);
        }
      }catch(e){this.message=e.message;}
      finally{this.waiting=false;this.render();}
    }
    D02(){
      const s=this.s,picks=s.pick||['mao-conclusion'],ids=['mao-history','mao-conclusion'],full=s.scope==='all';
      if(!this.tab){
        const sizes=ids.map(id=>L.readingSize(M.text(id))),used=ids.filter(id=>picks.includes(id)&&M.has(id));
        const {n,tokens}=L.readingSize(used.map(id=>M.text(id)).join(''));
        const part=(i,label,pages)=>`<button class="rd-part ${picks.includes(ids[i])&&sizes[i].n?'active':''}" data-k="pick:${i}" ${!sizes[i].n||full?'disabled':''}><b>${label}</b><span>${sizes[i].n?sizes[i].n+' 字':'需材料包'}</span></button>${note(pages)}`;
        return pair(title('茅海建《戊戌政变的时间、过程与原委》')+note('《近代史研究》2002 年，分三期刊出')+
          part(0,'一　学术史','第 4 期 198–208 页，录文首标 197 页')+
          `<div class="rd-gap">二至六　逐日考订 · 跨三期，未录入</div>`+
          part(1,'七　结论','第 6 期 174–176 页'),
          line(sel('scope',{parts:'只给所选部分',all:'给全文'},full?'all':'parts','阅读范围'))+
          (full?title('全文字数未知')+'编者按估计约十四万字。这里只有两节的录文。<p>Chroma（2025）一项测试中，同一问题从约三百词扩到约十一万词，表现下降。</p>':
          `<strong>${n?n.toLocaleString()+' 字':'—'}</strong>${bar(n,sizes[0].n+sizes[1].n)}${n?`色条表示所选字数占已载入字数的比例。<p>DeepSeek、Kimi 均粗估为 ${tokens} 词元。</p>`:'请选择已载入的节次。'}${note('去页签与空白。汉字、假名各计一词元，其他每四字符约一词元。实际用量看接口记录。')}`));
      }
      if(this.tab===1){
        const rows=[
          ['Liu 等，2024','答案段的位置','问题、段落内容、总长度','开头和结尾好于中段。研究的是同一段在不同位置能否被用到。'],
          ['Chroma，2025','输入长度和干扰句数量','要找的内容和问题','相关部分约三百词，全文约十一万词。讲义所引测试中，读全文时表现下降。'],
          ['Karpinska 等，2024 · NoCha','同一对真假句中的一处细节','同一本小说。两句全对才给分。','当时 GPT-4o 得 55.8%，开放权重模型未超过随机基线 25%。']
        ],i=num(s.study,3),[name,x,y,z]=rows[i];
        return pair(line(choice('study',['位置','篇幅','真假对'],i))+title(name)+`<p>改变　${x}</p><p>固定　${y}</p>`,
          title('这项测试说明什么？')+z+note('据讲义 1.1、扩充甲一。结果限于相应材料与测试条件。'));
      }
      if(this.tab===2){
        const k=s.pair===3?3:2,f=s.flips||0,t=s.hits||0;
        return pair(title('全部判对，才得一分')+line(choice('group',['两句一组','三句一组'],k-2))+
          `<strong>½${' × ½'.repeat(k-1)} = ${100/2**k}%</strong>`+bar(1,2**k)+note('独立猜每句，单句正确率为 50%。换组长重新统计。'),
          title('掷硬币模拟')+`<strong>${t} / ${f}　${f?fmt(t/f):'—'}</strong>`+bar(t,f)+
          line(btn('flip','掷 100 组')+btn('reset','清零'))+note('浏览器随机计算。NoCha 用两句一对，三句是教学扩展。'));
      }
      const runs=T.get().runs.filter(r=>r.card_id==='D02POS'),i=this.index('position',runs.length),r=runs[i];
      const positions=['开头','中段','结尾'],pos=['head','middle','tail'].indexOf(s.pos||'middle');
      return pair(title('只改答案段的位置')+line(choice('pos',positions,pos))+
        edit('passage',s.passage,'贴入第一节中有关萧一山的完整一段')+line(btn('move','现场调用 DeepSeek',false,this.waiting))+
        note(h(this.message||(!M.has('mao-history')?'须导入学术史一节。':'须获准送出，且能唯一定位。'))),
        title('文中如何介绍萧一山的看法？')+
        (r?steps('position',i,runs.length)+note(h(mode(r)+' · '+(r.note||'')))+this.chunk('response'+i,r.error||r.reply,74):note('待运行。保存原问题、调序后的输入与回答，留作逐次比较。')));
    }
    async fit(a,n){
      const s=this.s;
      if(a==='pick'){
        const p=new Set(s.pick||['mao-conclusion']),id=['mao-history','mao-conclusion'][n];
        if(p.has(id))p.delete(id);else p.add(id);
        return this.save({pick:[...p]});
      }
      if(a==='study')return this.save({study:n});
      if(a==='pos')return this.save({pos:['head','middle','tail'][n]});
      if(a==='group'||a==='reset')return this.save({pair:a==='group'?n+2:s.pair,flips:0,hits:0});
      if(a==='flip'){
        let hits=s.hits||0;
        for(let i=0;i<100;i++)if(Array.from({length:s.pair===3?3:2},()=>Math.random()).every(x=>x<.5))hits++;
        return this.save({flips:(s.flips||0)+100,hits});
      }
      const e=M.entry('mao-history'),pos=s.pos||'middle';
      try{
        if(!e?.text||e.sendable!==true)throw Error('原文缺失或未获准发送。');
        const positionText=L.positionPassage(e.text,s.passage||'',pos);
        if(Model.state().mode!=='live')throw Error('请先切换到现场调用。');
        this.waiting=true;this.render();
        const r=await Model.call({card_id:'D02POS',materials:[{entry_id:e.id}],user_template:'下列学术史一节为位置测试而调序。\n{{material:mao-history}}\n文中对萧一山的看法是怎样介绍的？'},'deepseek',{positionText});
        r.note='答案段位置 · '+({head:'开头',middle:'中段',tail:'结尾'})[pos];
        this.save({offsets:{position:T.get().runs.filter(r=>r.card_id==='D02POS').length-1}});
      }catch(e){this.message=e.message;}
      finally{this.waiting=false;this.render();}
    }
    item(){
      const s=this.s,r=this.run('D1B'),a=L.splitSentences(r?.reply).slice(0,12),i=this.index('sent-D1B',a.length);
      const id=r?.run_id,lab=s.labels?.[id]||{},mine=s.ref?.[id]||{},places=s.places?.[id]||{};
      const ref=M.state().refs?.D03,rows=ref?.runs?.[id]||{};
      const given=a.map((x,k)=>rows[k]?.head&&x.startsWith(rows[k].head)?rows[k]:null);
      const key=given.map((g,k)=>mine[k]||g?.type||'');
      return {id,r,i,a,lab,mine,places,ref,given,key};
    }
    D03(){
      const s=this.s,types=['遗漏','说满','归属','无问题'];
      if(!this.tab){
        const k=num(s.type,3),x=S.three[k];
        return pair(line(choice('type',['遗漏','说满','归属'],k))+title(h(x.show))+note('史学例子 · 教学推论')+`<blockquote>${h(x.eg)}</blockquote>`,
          title(k?'摘要 → 原文':'原文 → 摘要')+h(x.how)+note('讲义 1.2，图“三种毛病”。整篇漏掉的内容，须另列原文要点。'));
      }
      if(this.tab===4){
        const i=num(s.paper,3),rows=[
          ['Kim 等，2024 · FABLES','26 部新出版英文小说，3,158 条说法。','摘要偏重书末。让另一模型检查，与读完全书的人判断相差很远。'],
          ['Peters 与 Chin-Yee，2025','十个模型，4,900 份科学论文摘要。','所引三个模型（DeepSeek、ChatGPT-4o、LLaMA 3.3 70B）过度概括占 26% 至 73%。'],
          ['Hagar 等，2025','三种工具根据 300 份文件回答问题。','约三成回答至少一处不符。NotebookLM 约 13%，ChatGPT、Gemini 约 40%。']
        ];
        return pair(line(choice('paper',['小说','论文','文件'],i))+title(rows[i][0])+rows[i][1],title('各自看到了什么？')+rows[i][2]+note('讲义 1.2。三项均未以史学论著为样本。'));
      }
      const {id,r,i,a,lab,mine,places,ref,given,key}=this.item();
      const left=line(sel('preset',models,this.preset,'D1B 服务')+this.picker())+this.sentences('D1B',12);
      if(this.tab===3)return pair(left,title('回看整份回答')+(!ref?'须载入本机包，查三项遗漏。':line(btn('reveal',s.reveal?'收起判定':'显示本课判定'))+(s.reveal?this.chunk('whole',[...ref.whole,ref.judge,ref.note].join('\n'),84):note('请先列出原文最重要的三点。'))));
      if(!a.length)return pair(left,title('等待 D1B 回答')+note('先在 D01 选择“给两节”的回答。每份取前十二句，挑六至八句判读。'));
      if(this.tab===2){
        const pg=places[i]||{},pages=['','4 期','6 期'].flatMap((v,k)=>k?Array.from({length:k===1?12:3},(_,j)=>v+' '+(j+(k===1?197:174))+' 页'):['']);
        const seen=a.map((_,k)=>places[k]).filter(x=>x?.page&&x?.faith);
        const stats=pages.filter(p=>seen.some(x=>x.page===p)).map(p=>{
          const list=seen.filter(x=>x.page===p);return `${p}　${list.filter(x=>x.faith==='忠实').length} / ${list.length}`;
        });
        return pair(left,title('按原刊期页统计')+
          line(sel('page',Object.fromEntries(pages.map(p=>[p,p||'选原刊页'])),pg.page,'期页')+sel('faith',{'':'待判',忠实:'忠实',不忠实:'不忠实'},pg.faith,'忠实度'))+
          note('学生标记，每句选一个主要出处。分子为忠实句，分母为该页已判句。')+this.chunk('stats',stats.join('　')||'暂无完整标记',56));
      }
      const judged=a.filter((_,k)=>lab[k]&&key[k]).length,match=a.filter((_,k)=>lab[k]&&lab[k]===key[k]).length;
      return pair(left,line(sel('lab',{'':'我来定类',...Object.fromEntries(types.map(t=>[t,t]))},lab[i],'我的分类')+
        btn('transfer','送入对照单',false,!lab[i]||lab[i]==='无问题'))+
        note('本机本次回答 · '+types.map(t=>t+' '+a.filter((_,k)=>lab[k]===t).length).join('　'))+
        line(btn('reveal',s.reveal?'收起判定':'显示本课判定'))+
        (s.reveal?line(sel('ref',{'':'教师填',...Object.fromEntries(types.map(t=>[t,t]))},key[i],'本课判定')+note('一致 '+match+' / '+judged+' 双方已判'))+
          this.chunk('why'+i,mine[i]?'页上改判':given[i]?.why||'没有匹配句首的参考判定。',48):note('先自己判断。单句只能提示遗漏，整篇还须对照原文。')));
    }
    label(k,v){
      const {id,i,places}=this.item(),s=this.s;
      const f=k==='lab'?'labels':k==='ref'?'ref':'places';
      const patch=f==='places'?{...places[i],[k]:v}:v;
      this.save({[f]:{...s[f],[id]:{...s[f]?.[id],[i]:patch}}});
    }
    classify(a,n){
      if(a==='reveal')return this.save({reveal:!this.s.reveal});
      if(a==='transfer'){
        const {id,i,lab,a}=this.item();
        return this.sendRow({from_page:'D03',run_id:id,model_says:a[i],verdict:{遗漏:'遗漏',说满:'过度概括',归属:'归属错误'}[lab[i]]});
      }
      this.save({[a]:n});
    }

    // 每个运行号独立保存课堂表。无回答时，手填表与后来载入的回答分开。
    book(){
      const s=this.s,r=this.run('D1B'),k='book:'+(r?.run_id||'');
      s.books??={};
      if(!s.books[k]){
        const legacy=!Object.keys(s.books).length;
        s.books[k]={
          claims:legacy&&s.claims||Array.from({length:5},()=>({text:'',quote:'',verdict:null})),
          points:legacy&&s.points||Array.from({length:3},()=>({text:'',in:null})),
          src:legacy&&s.src||'mao',threshold:legacy?s.threshold??null:null
        };
      }
      const book=s.books[k],{claims,points}=book;
      const i=num(book.row,claims.length),j=num(book.point,points.length);
      const fs=L.factScore(claims.filter(c=>c.text.trim()));
      const pr=L.pointRecall(points.filter(p=>p.text.trim()).map(p=>({in_summary:p.in})));
      return {book,i,j,c:claims[i],p:points[j],r,fs,pr};
    }
    source(book,c){
      const mao=book.src==='mao',ids=mao?['mao-conclusion','mao-history']:[book.src==='chokugo'?'chokugo-seibun':book.src];
      const entries=ids.map(M.entry).filter(e=>e?.text);
      const text=entries.map(e=>e.text).join('\n');
      const q=c.quote&&text?L.quoteCheck(c.quote,text,book.threshold==null?{}:{threshold:book.threshold}):null;
      const entry=entries[0];
      const page=mao?q?.pages.map(n=>(+n>=197?'第 4 期 ':'第 6 期 ')+n+' 页').join('、'):entry?.page?.value;
      const citation=mao?'茅海建《戊戌政变的时间、过程与原委》，《近代史研究》2002 年'+(entries.length===1?'（仅载入一节）':''):entry?.citation||entry?.title;
      return {q,text,entry,page,citation,ids};
    }
    score(fs,pr){
      return `<div class="rd-scores"><div>FActScore　<b>${fs.supported} / ${fs.total}　${fmt(fs.score)}</b>${bar(fs.supported,fs.total)}</div>
      <div>要点召回　<b>${pr.hit} / ${pr.K}　${fmt(pr.recall)}</b>${bar(pr.hit,pr.K)}</div></div>`;
    }
    D04(){
      const {book,c,p,i,j,r,fs,pr}=this.book(),tab=this.tab;
      const {q,text,entry,page,citation,ids}=this.source(book,c);
      const sources={mao:'茅文 · 两节','ems-a':'埃姆斯原电','chokugo':'勅語成文'};
      for(const e of M.entries().filter(e=>e.visibility==='本浏览器'&&e.text))sources[e.id]=e.title;
      const top=line(sel('preset',models,this.preset,'D1B 服务')+this.picker()+sel('src',sources,book.src,'核对用原文'));
      const rows=line(sel('row',book.claims.map((_,k)=>'主张 '+(k+1)),i,'主张序号')+btn('add','加一条')+btn('send','送入对照单',false,!c.text.trim()));
      const fspr=this.score(fs,pr);
      let view;
      if(tab===0)view=pair(title('从回答拆出一个判断')+(r?this.sentences('D1B'):note('尚无给材料的回答，可先手填。换采样分表保存。'))+
        note('有据数 ÷ 已判且写出主张的条数。须自己判断概括。'),
        rows+edit('text',c.text,'一条可单独核对的判断')+line(sel('verdict',{'':'学生判断',有据:'有据',无据:'无据',说宽:'说宽'},c.verdict,'概括判定')+btn('toQuote','贴引文核对'))+this.chunk('claim'+i,c.text,42));
      if(tab===1){
        const thr=book.threshold??q?.threshold??.8;
        const units=q?.quoteUnits||[],start=this.index('units',Math.ceil(units.length/18)),segs=q?.segments||[];
        const count=Math.ceil(units.length/18);
        const marked=units.slice(start*18,start*18+18).map((u,k)=>{
          const at=k+start*18,covered=segs.some(g=>at>=g.q[0]&&at<g.q[1]);
          return `<mark class="${covered?'found':'lost'}">${h(u)}</mark>`;
        }).join(' ');
        const status=q?`<b>${L.QUOTE_STATUS_ZH[q.status]}　${q.m}/${q.n}　${fmt(q.coverage)}</b>`:text?'请贴一句原文':'原文未载入，请导入材料或改选原文。';
        view=pair(rows+edit('quote',c.quote,'贴原文，改一个动词再核对')+
          line(`门槛 <input aria-label="覆盖率门槛" type="range" min="0.05" max="1" step="0.05" data-k="threshold" value="${thr}"> ${fmt(thr)}`+btn('auto','自动'))+
          note('只查字词。红色为未核上，拼接不能当作连续引文。'),
          status+bar(q?.m,q?.n)+`<div class="rd-marks">${marked}</div>`+(count>1?steps('units',start,count):'')+
          line(btn('original','查原文',false,!text)+note(h(page||entry?.page?.system||'')))+
          note('概括判定　'+h(c.verdict||'待学生判断')));
      }
      if(tab===2)view=pair(title('从原文回查摘要')+note('请读过原文的人先列出三条要点。分母是已填写的要点，“部分”和未判均不计入分子。')+
        (r?this.sentences('D1B'):note('D1B 暂无回答。')),
        line(sel('point',book.points.map((_,n)=>'要点 '+(n+1)),j,'要点序号')+btn('omit','送入遗漏',false,p.in!=='no'||!p.text.trim()))+
          edit('pointText',p.text,'原文中最要紧的一点')+line(sel('in',{'':'摘要有没有',yes:'有',partial:'部分',no:'无'},p.in,'摘要是否提及')+note('部分 '+pr.partial+' 条'))+this.chunk('pt'+j,p.text,40));
      if(tab===3){
        const ref=M.state().refs?.D04,d=r&&ref?.runs?.[r.run_id];
        if(!d)view=title('Claude 预存示范')+note('需载入本机包并选中匹配的 D1B 记录。下方为课堂版。');
        else{
          const list=[...d.claims,...d.points],at=this.index('demo',list.length),x=list[at],k=at-d.claims.length;
          const answer=k<0?this.source({src:'mao',threshold:book.threshold},x).q:null;
          const shown=k<0?`${x.text}　${x.verdict}\n${x.quote}　${answer?L.QUOTE_STATUS_ZH[answer.status]+' '+fmt(answer.coverage)+' '+answer.pages.join('、'):'未载入'}`:
            `${ref.points[k]}　${({yes:'有',partial:'部分',no:'无'})[x.in]}`;
          view=pair(title([r.mode,r.origin_mode].includes('teaching-construct')?'示范 · 教学构造':'Claude 示范 · 预存')+steps('demo',at,list.length,k<0?'主张':'要点')+this.chunk('sample'+at,shown+'\n'+(x.why||''),94),
            note('示范按茅文两节复算。下方为课堂版，拆法与判定可不同。')+this.score(L.factScore(d.claims),L.pointRecall(d.points.map(p=>({in_summary:p.in}))))+
            this.chunk('compare'+at,k<0?(book.claims[at]?.text||'课堂同序主张未填'):(book.points[k]?.text||'课堂同序要点未填'),46));
        }
      }
      if(tab===4)view=pair(title('引文核上了，归属呢？')+note('试把“加剧”改成“导致”。按扩充甲二示例，20 / 24 ≈ 0.833，门槛从 0.8 调到 0.9，近似变为未核实。')+
        note('通常连续三字或两个西文词起算。自动门槛 0.8，混合时 0.65。程序不判断谁先提出。'),
        title('MiniCheck · 课后')+note('Tang 等（2024）检验一段原文能否支持一项主张。此处只导出主张和引文，输入格式待核，不运行模型。')+
        line(btn('export','导出主张 JSON')+btn('original','查原文',false,!text))+note('含个人摘录的文件请留在本机。'));
      return top+view+fspr;
    }
    editBook(k,v){
      const {book,c,p}=this.book();
      if(k==='text'||k==='quote'||k==='verdict')c[k]=v;
      if(k==='pointText')p.text=v;
      if(k==='in')p.in=v;
      if(['threshold','point','row'].includes(k))book[k]=+v;
      if(k==='src')book.src=v;
      if(['src','quote','row','point'].includes(k))this.s.offsets={};
      this.syncBook();
    }
    syncBook(){
      const {book,r}=this.book(),t=T.get(),run_id=r?.run_id||null;
      const prefix='D04/'+(run_id||'')+'/';
      t.claims=t.claims.filter(x=>!(x.run_id===run_id&&String(x.claim_id).startsWith(prefix)));
      book.claims.forEach((c,i)=>{if(c.text.trim())t.claims.push({claim_id:prefix+i,run_id,claim_text:c.text,verdict:c.verdict,evidence_quote:c.quote});});
      this.save();
    }
    check(a){
      const {book,c,p,r}=this.book(),run_id=r?.run_id||null;
      if(a==='add'){
        book.row=book.claims.push({text:'',quote:'',verdict:null})-1;
        return this.save({offsets:{}});
      }
      if(a==='toQuote')return this.save({tab:1});
      if(a==='auto'){book.threshold=null;return this.save();}
      if(a==='omit')return this.sendRow({from_page:'D04',run_id,point:p.text,verdict:'遗漏'});
      const {q,text,entry,page,citation,ids}=this.source(book,c);
      if(a==='original')return sourceReader(this,{q,text,entry,page,citation,ids});
      if(a==='send')return this.sendRow({from_page:'D04',run_id,model_says:c.text,verdict:L.verdictToSheet(c.verdict),
        source_ref:{entry_ids:ids,entry_id:ids.length===1?ids[0]:null,citation:[citation,page].filter(Boolean).join(' · '),quote:c.quote||null,
          page:page||null,page_system:book.src==='mao'?'原刊页':entry?.page?.system||'无',
          quote_check:q?{threshold:q.threshold,coverage:q.coverage,status:q.status}:null}});
      if(a==='export')download('w10-claims-minicheck.json',JSON.stringify(L.stripSecrets(book.claims.filter(c=>c.text.trim()).map(c=>({claim:c.text,document:c.quote})),Model.secrets()),null,1),'application/json');
    }
  }
  // 独立查阅时保留原任务 DOM 和键盘焦点。材料、概念均按段切换。
  function panel(label,body,change=()=>{}){
    const origin=document.activeElement,d=document.createElement('dialog');
    d.className='rd-dialog';d.setAttribute('aria-label',label);
    const close=()=>d.close();
    const draw=()=>rerender(d,line(`<b>${label}</b>`+btn('return','返回　Esc'))+body());
    d.addEventListener('click',e=>{
      const k=e.target.closest('button')?.dataset.k;
      if(!k)return;
      if(k==='return')return close();
      change(k,null,close);if(d.open)draw();
    });
    d.addEventListener('change',e=>{
      if(e.target.tagName==='SELECT'){change(e.target.dataset.k,e.target.value,close);draw();}
    });
    d.addEventListener('input',e=>{
      if(e.target.tagName==='TEXTAREA')change(e.target.dataset.k,e.target.value,close,d);
    });
    d.addEventListener('close',()=>{d.remove();origin?.focus({preventScroll:true});});
    document.body.append(d);draw();d.showModal();
  }
  function lookup(host,index=0){
    let n=index,i=0,pages=[];
    panel('第十周 · 概念表',()=>{
      const x=terms[n],f=x.fields;
      pages=[...(x.paragraphs||[]),...[f.problem,f.classroom,f.confusion,f.history]].filter(Boolean).flatMap(t=>parts(t,130));
      return line(sel('word',terms.map(t=>t.term),n,'切换词条')+btn('first','首见 '+x.first_slide))+
        title(h(x.term))+note(h([x.en,f.where].filter(Boolean).join(' · ')))+
        `<p>${h(pages[i])}</p>`+steps('detail',i,pages.length);
    },(k,v,close)=>{
      if(k==='word'){n=+v;i=0;}
      else if(k==='first'){close();host.closest('deck-container').go(terms[n].first_slide);}
      else i+=k.startsWith('next')?1:-1;
    });
  }
  function sourceReader(host,{q,text,entry,citation,ids}){
    let count=0;
    const pages=[],links=[];
    for(const id of ids){
      const e=M.entry(id);if(!e?.text)continue;
      for(const pg of L.splitPages(e.text)){
        const t=pg.text.normalize('NFKC').replace(/[\p{Cc}\p{Cf}]/gu,''),units=L.quoteUnits(t);
        const label=pg.page?'原刊第 '+pg.page+' 页':[e.page?.system,e.page?.value].filter(Boolean).join(' ');
        const ranges=(q?.segments||[]).map(g=>[Math.max(0,g.src[0]-count),Math.min(units.length,g.src[1]-count)]).filter(([a,b])=>b>a).map(([a,b])=>[units[a].start,units[b-1].end]);
        let start=0;
        for(const chunk of parts(t,105)){
          const end=start+chunk.length;
          let html='',at=start;
          for(const [a,b] of ranges.sort((x,y)=>x[0]-y[0])){
            if(b<=at||a>=end)continue;
            html+=h(t.slice(at,Math.max(at,a)))+'<mark>'+h(t.slice(Math.max(at,a),Math.min(b,end)))+'</mark>';
            at=Math.min(b,end);
          }
          if(html)links.push(pages.length);
          pages.push({html:html+h(t.slice(at,end)),label,title:e.title});start=end;
        }
        count+=units.length;
      }
    }
    let i=links[0]||0;
    panel('核对原文 · 规范化读本',()=>{
      const p=pages[i];
      return note(h(p.title+' · '+p.label))+note(h(citation))+
        `<p>${p.html}</p>`+steps('src',i,pages.length)+
        line(btn('match','下一命中',false,!links.length)+note(links.length?'标出参与计算的片段':'没有命中片段'))+
        note('字形按 NFKC 归一，去控制字符。引用请再核原件。');
    },k=>{i=k==='match'?links.find(x=>x>i)??links[0]:i+(k.startsWith('next')?1:-1);});
  }
  function info(){
    const m=S.matrix,own=T.pageState('info').own??={},es=M.entries();
    let t=0,i=0,n=0;
    const count=()=>m.actions.filter(([a])=>own[a]?.trim()).length+' / 4';
    panel('材料说明',()=>{
      const tabs=line(choice('section',['案例','材料','运行与导入'],t));
      if(!t){
        const [a]=m.actions[i];
        return tabs+line(sel('action',m.actions.map(x=>x[1]),i,'动作'))+
          m.cases.map(([c,name])=>{const [txt,p]=m.cells[a+'|'+c];return `<p><a href="#${p}">${name}　${p} ↗</a><br>${h(txt)}</p>`;}).join('')+
          note('扩充乙〇　·　我的材料　<output>'+count()+'</output>')+edit('own',own[a],'课后自填材料和要做的事');
      }
      if(t===1){
        const e=es[i],pages=parts(M.ident(e),140);
        return tabs+line(sel('source',es.map(x=>x.title),i,'选择材料'))+title(e.text?'已载入':'仅有题录，需本机包')+
          `<p>${h(pages[n])}</p>`+steps('meta',n,pages.length)+note('文件可否送模型按条目声明核对，识读结果须回到原件。');
      }
      return tabs+title(M.state().local?'本机包已载入':'尚未载入本机包')+
        note(h(M.state().localMsg))+line(btn('load','导入本机材料包',false,!!M.state().local)+btn('importer','文献导入')+btn('sheet','导入表格'))+
        `<p>随站提供埃姆斯电报两本和《教育勅語》成文。茅文、草案、书翰与课堂记录留在本机。导出后请妥善保管。</p>`+
        note('课前回放 '+M.replays().length+' 条 · 本浏览器运行记录 '+T.get().runs.length+' 条')+
        line(btn('model',Model.state().mode==='live'?'模型 · 现场':'模型 · 回放')+btn('pre','课前运行')+btn('notes','讲者备注'))+
        note('现场需配置接口。课前可先保存回答，网页版在 D01 按截图录入。');
    },(k,v,close,d)=>{
      if(k==='own'){own[m.actions[i][0]]=v;T.save();d.querySelector('output').textContent=count();return;}
      if(k.startsWith('section:')){t=+k.split(':')[1];i=n=0;return;}
      if(k==='source'||k==='action'){i=+v;n=0;return;}
      if(k.includes('meta')){n+=k.startsWith('next')?1:-1;return;}
      const query={load:'[data-local]',importer:'[data-open-importer]',sheet:'[data-w10-import]',model:'[data-open-model]',pre:'[data-open-preclass]',notes:'[data-act=presenter]'}[k];
      close();document.querySelector('.deck-top '+query)?.click();
    });
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('.rd-dialog a'))return e.target.closest('dialog').close();
    const host=current();
    if(!host)return;
    if(e.target.closest('[data-open-info]')){e.stopPropagation();info();}
    if(!['D20','D21','D22'].includes(host.pid) && e.target.closest('[data-act=entry][data-entry=concepts]')){e.stopPropagation();lookup(host,termIds[host.pid]?.[0]??0);}
  },true);
  W.reading={Reading,models,fmt,num,btn,sel,choice,edit,bar,pair,line,note,title,steps,mode,parts,panel,sourceReader};
  for(const name of ['hero-cover10','demo1-lab','fit-lab','three-lab','claims-lab'])register(name,class extends Reading{});
})();
