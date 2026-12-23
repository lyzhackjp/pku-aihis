/* 候选，未经教师确认。讲义 2.1、2.3、3.1–3.3。材料、网络与主题算法沿用周内模块。 */
(() => {
  'use strict';
  const {register,esc:e,store,download}=window.Deck;
  const W=window.W8, L=window.W8L3;
  const {Opening,words,btn,group,select,numbered,line,box,band,intro,jump,split}=window.W8Opening;
  Object.assign(words,{
    文本挖掘:'把文本按同一规则切开，比较用字、搭配或主题。',
    关键词在上下文中:'把同一检索词对齐，逐处比较左右文。竖线表示换行。',
    分词:'先划定词的边界，再按词计数。', 'n-gram':'连续取 n 个单位。三个相邻字可取两个重叠的二字串。',
    主题模型:'从一批文本的用词推断主题。名称需要读者据原文判断。',
    节点:'每个点代表一个研究单位，可以是人、家族或篇目。', 边表:'一行记录一次关系，同一对人可能有多行。',
    邻接矩阵:'从行读到列。交叉格记有无关系或记录条数。', 有向网络:'从起点到终点有方向，反过来未必成立。',
    共现网络:'两个名字同见于一篇就连边，两人是否相识还须查证。',
    力导向布局:'让相连的点相互吸引、各点相互排斥，反复调整位置。',
    度:'本页数不同邻点。同一对点有多条记录只算一个邻点。',
    介数中心度:'逐对计算最短路径经过该点的比例，再把各对的贡献相加。',
    社群:'算法按连边划出的组。要判断是否对应历史群体，还需史料。',
    密度:'已有边数除以可能的边数。', 聚类系数:'一个点的邻点之间，实际连边占全部可能连边的比例。'
  });
  const row=(...parts)=>`<div class="o-row">${parts.join('')}</div>`;
  const cap=t=>`<div class="o-caption">${t}</div>`;
  const importBtn=kind=>`<button data-open-import="${kind}">导入${kind==='text'?'文本':'表格'}</button>`;
  const pair=(a,b)=>`<div class="i-strip">${a}${b}</div>`;
  const fmt=n=>Number.isFinite(n)?String(+n.toFixed(2)):'—';
  const clamp=(n,total)=>Math.max(0,Math.min(+n||0,total-1));
  const pager=(key,i,n,unit='段')=>n<=1?'':row(btn(key,Math.max(0,i-1),'上一'+unit,null,'','prev'),
    `<span>${i+1} / ${n}</span>`,btn(key,Math.min(n-1,i+1),'下一'+unit,null,'','next'));
  const excerpt=(text,s,k,len=76,mark=e)=>{
    const pages=split(text,len), i=clamp(s[k],pages.length);
    return `<p class="i-text">${mark(pages[i]||'')}</p>${pager(k,i,pages.length)}`;
  };
  const table=(headers,rows,cls='')=>`<table class="${cls}"><thead><tr>${headers.map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(t=>`<td>${t}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const field=(k,title,v,opts='')=>`<label class="o-select"><span>${title}</span><input data-field="${k}" aria-label="${title}" value="${e(v)}" ${opts}></label>`;
  const write=(key,label,v)=>field(key,label,v||'','data-write maxlength="80"');
  const ticks=(k,label,v,min,max,step)=>field(k,label,v,`type="range" min="${min}" max="${max}" step="${step}"`);
  const csv=v=>'"'+String(v).replaceAll('"','""')+'"';
  const hint=(t)=>`<p class="i-call">${t}</p>`;
  const CB='cbdb-wanggui', EX=CB+'-excerpt';
  class Sheet extends Opening {
    setup(){
      this.classList.add('inquiry');
      this.addEventListener('keydown',ev=>{
        if(ev.isComposing||ev.keyCode===229)return;
        if(ev.target.matches('[data-net]')&&/^Arrow/.test(ev.key))ev.stopPropagation();
        if(ev.target.dataset.field==='q'&&ev.key==='Enter'){
          ev.preventDefault();this.update('q',ev.target.value);
        }
      });
    }
    render(){
      if(this.s.tab==null||!this.tabs[+this.s.tab])this.s.tab=0;
      const net=this.contains(document.activeElement)&&document.activeElement?.dataset.net;
      super.render();
      if(net)this.querySelector(`[data-net="${net}"]`)?.focus({preventScroll:true});
    }
  }
  const texts=[['songshi_w7','《宋史》卷三一二 · 王珪传'],['practice2','李氏墓志 · 节录'],['huayangji','《華陽集》四库本 · 选卷'],['raisanyo_1797','頼山陽 · 東遊旅行日記'],['pepys_1660','Pepys 日记 · 1660 年']];
  const frequency=(text,n,filter,english)=>{
    if(!english)return L.ngrams(text,n,filter);
    const a=new Map();
    for(const w of text.toLowerCase().match(/[a-z]+(?:'[a-z]+)*/g)||[]){
      if(filter&&/^(the|and|of|to|a|in|i|my|with|was|that|it|me|he|his|so|for|at|there|by|but|him|we|is|be|as|her|this|had|on|which|from|they|not|all|did|were)$/.test(w))continue;
      a.set(w,(a.get(w)||0)+1);
    }
    return [...a].sort((a,b)=>b[1]-a[1]);
  };
  // 只有《華陽集》分卷。其余材料的定位不受上次所选卷号影响。
  const senseKey=s=>JSON.stringify(s.mat==='huayangji'?[s.mat,String(s.juan)]:[s.mat]);
  function sensesFor(s){
    const key=senseKey(s);
    if(Object.hasOwn(s.sense,key))return s.sense[key];
    // 旧版把卷号附在每份材料后。合并不同位置，同一位置的旧判冲突时留作未判，保留原记录。
    if(s.mat==='huayangji')return s.sense[s.mat+String(s.juan)]||{};
    const found={};
    for(const [name,values] of Object.entries(s.sense)){
      if(!name.startsWith(s.mat)||!/^(?:all|3[5-9]|[45]\d|60)$/.test(name.slice(s.mat.length)))continue;
      for(const [pos,v] of Object.entries(values)){
        found[pos]=Object.hasOwn(found,pos)&&found[pos]!==v?'':v;
      }
    }
    return found;
  }
  function count(text,s){
    const q=s.q, han=[...text].filter(c=>L.HAN.test(c)).length;
    const hits=L.kwic(text,q,+s.win), senses=sensesFor(s);
    for(const h of hits){
      h.sug=L.suggestSense(h,q);
      h.type=q==='相'?(senses[h.i]??h.sug):'';
    }
    const left=h=>[...h.l].reverse().join('');
    if(s.sort==='l')hits.sort((a,b)=>left(a).localeCompare(left(b)));
    if(s.sort==='r')hits.sort((a,b)=>a.r.localeCompare(b.r));
    return {hits,han,by:L.SENSES.map(([k])=>hits.filter(h=>h.type===k).length)};
  }
  class Concordance extends Sheet {
    initial={mat:'songshi_w7',juan:'51',q:'相',win:'8',sort:'pos',sense:{},stop:true};
    tabs=['计数','归类','切分','原文'];
    terms=['分词','n-gram','关键词在上下文中'];
    setup(){
      super.setup();
      // 在输入期间保留原焦点。按回车或离开输入框后更新结果。
      this.addEventListener('input',ev=>{
        if(ev.target.dataset.field==='q')this.draft=ev.target.value;
      });
    }
    update(k,v){
      const s=this.s;
      if(k==='mat')s.q=({raisanyo_1797:'至',pepys_1660:'my Lord'})[v]??'相';
      if(['mat','juan','q','sort','win'].includes(k)){s.hit=0;s.part=0;s.ref=0;s.coll=0;this.draft=null;}
      if(['mat','juan','stop'].includes(k))s.rank=0;
      if(k==='senseAt'){
        s.sense[senseKey(s)]={...sensesFor(s),[this.current]:v};return this.save();
      }
      if(k==='openText'){s.back=s.tab;s.tab=3;s.part=+v;this.save();this.querySelector('[data-o=backHit]')?.focus();return;}
      if(k==='backHit'){s.tab=s.back;this.save();this.querySelector('[data-o=openText]')?.focus();return;}
      if(k==='tab')delete s.back;
      super.update(k,k==='q'?v.trim():v);
    }
    view(tab){
      const s=this.s,T=L.textOf(s.mat,s.juan),q=s.q;
      const options=[...texts,...W.Mat.list('text').map(m=>[m.id,m.title])];
      const nav=pair(select('mat','材料',options.some(([id])=>id===s.mat)?options:[['','材料已移除'],...options],s.mat),importBtn('text'));
      if(!T)return nav+line('材料未载入，请换一份或重新导入。');
      const juan=s.mat==='huayangji'?select('juan','卷',[['all','35–60 全部'],...Object.keys(W.Mat.text(s.mat)?.juan||{}).map(j=>[j,j])],s.juan):'';
      const text=T.text,{hits,han,by}=count(text,s), i=clamp(s.hit,hits.length), h=hits[i], n=hits.length;
      const english=han<text.length/20, size=[...text].length;
      const top=`<div class="i-source">${nav}${juan}</div>`;
      const context=h=>`<blockquote>${e(h.l)}<mark>${e(q)}</mark>${e(h.r)}</blockquote>`;
      const open=()=>btn('openText',Math.floor([...text.slice(0,h.i)].length/84),'读这一段 ↗');
      if(tab==='原文'){
        const parts=split(text,84), pos=clamp(s.part,parts.length);
        const start=[...text.slice(0,h?.i||0)].length-pos*84, t=parts[pos]||'';
        const marked=h&&start>=0&&start<84?e([...t].slice(0,start).join(''))+'<mark>'+e([...t].slice(start,start+[...q].length).join(''))+'</mark>'+e([...t].slice(start+[...q].length).join('')):e(t);
        return top+box(`<h3>${e(T.title)}</h3>${excerpt(T.ref||'导入文本未标版本',s,'ref',72)}`,
          cap(`电子录文 · 第 ${pos*84+1} 字符起，含标点`)+`<p class="i-text">${marked}</p>`+pager('part',pos,parts.length)+(s.back!=null?btn('backHit','','返回检索处'):''));
      }
      if(tab==='切分'){
        const rank=clamp(s.rank,3),freq=n=>frequency(text,n,s.stop,english).slice(rank*5,rank*5+5);
        const a=freq(1),b=english?[]:freq(2);
        const cell=([g,c]=[])=>g?`${q&&g.includes(q)?'<mark>'+e(g)+'</mark>':e(g)}　<b>${c}</b>`:'—';
        return top+box(`<h2>${english?'去掉虚词，谁排在前面？':'“參知”和“知政”都算词吗？'}</h2>
          <label class="o-check"><input type="checkbox" data-field="stop" ${s.stop?'checked':''}>去掉常用虚词</label>
          ${line(english?'按英文词形计数，合并大小写。':'只数连续汉字。去虚词时，含虚词的字串也去掉。')}${pager('rank',rank,3,'组')}`,
          table(english?['排名','按词']:['排名','按字','按二字串'],a.map((v,j)=>[rank*5+j+1,cell(v),...english?[]:[cell(b[j])]]))+(!a.length?line('这一组没有可计数的单位。'):''));
      }
      if(tab==='归类'){
        if(!h)return top+hint('没有命中。回到“计数”换个检索词。');
        this.current=h.i;
        const sense=q==='相'?select('senseAt','用法',L.SENSES.map(([k,t])=>[k,t+(k&&h.sug===k?' · 建议':'')]),h.type):'';
        return top+box(`${group('sort',[['pos','原序'],['l','左侧'],['r','右侧']],s.sort)}
          ${ticks('win','左右各 '+s.win+' 字符',s.win,2,20,1)}
          ${context(h)}${pager('hit',i,n,'处')}${open()}`,
          sense?`${sense}${line('建议只看相邻一字，可逐处修改。')}
            ${table(['官位','称谓','副词','其他','未判'],[by])}
            ${hint(`官位与称谓合计 ${by[0]+by[1]} / ${n} 处`)}`:
          `<h3>第 ${[...text.slice(0,h.i)].length+1} 字符</h3>${line('按左右文排序，找出反复出现的搭配。再读原文判断所指。')}`);
      }
      const coll=side=>{
        const counts=new Map();
        for(const hit of hits){
          const c=hit[side];if(c&&!/\s/u.test(c))counts.set(c,(counts.get(c)||0)+1);
        }
        return [...counts].sort((a,b)=>b[1]-a[1]).slice(0,6);
      };
      const a=coll('p'),b=coll('n'),j=clamp(s.coll,2);
      const pairs=Array.from({length:Math.max(a.length,b.length)},(_,k)=>[a[k]?e(a[k][0])+'　'+a[k][1]:'—',b[k]?e(b[k][0])+'　'+b[k][1]:'—']).slice(3*j,3*j+3);
      const prompt=s.mat==='raisanyo_1797'?'“至”意为到达。哪些字反复出现在行程记的套式中？':s.mat==='pepys_1660'?'my Lord 是尊称。每次指的都是同一个人吗？':'先数出现次数，再逐处辨认用法。';
      return top+box(`${field('q','检索',q,'maxlength="24" placeholder="输入后按回车"')}
        <div class="i-number"><b>${n}</b> 次</div>${line(`${size} 个字符，含标点 · ${han} 个汉字`)}
        ${line(han&&[...q].length&&[...q].every(x=>L.HAN.test(x))?`每千汉字 ${(n*1000/han).toFixed(1)} 次`:'按原字形检索，区分大小写。')}`,
        !h?hint(q?'没有找到。换个字形或缩短检索词。':'请输入检索词。'):
        cap('相邻一字 · 各列独立排序，略去空白')+table(['左邻　次数','右邻　次数'],pairs)+pager('coll',j,Math.ceil(Math.max(a.length,b.length)/3),'组')+line(prompt));
    }
  }
  register('kwic-lab',Concordance);

  const live=id=>['huayangji','pepys'].includes(id);
  const docs=id=>id==='huayangji'?L.huayangPieces():(W.Mat.text('pepys_1660')?.docs||[]);
  const modeLabel=mode=>({en:'按词',char:'按字',bigram:'二字串'})[mode]||mode;
  function parameters(s){
    const opt={K:+s.K,seed:+s.seed,alpha:+s.alpha,beta:+s.beta,iter:+s.iter};
    if(!Number.isInteger(opt.K)||opt.K<2||opt.K>12||!Number.isInteger(opt.seed)||opt.seed<1||opt.seed>2147483647||
      ![.01,.1,.5,1].includes(opt.alpha)||![.001,.01,.1].includes(opt.beta)||![50,150,300].includes(opt.iter))return null;
    return opt;
  }
  async function fit(id,ps,mode,opt,progress,signal){
    const P=L.ldaPrepare(ps,{mode,minDf:id==='pepys'?5:3});
    if(!P.vocab.length)throw Error('语料未就绪或没有可用的词。');
    const res=await L.ldaGibbs(P,opt,progress,signal);
    if(!res||signal.aborted)return null;
    const topics=L.topWords(res.phi,P.vocab,15).map((words,k)=>{
      const rank=res.theta.map((v,i)=>[ps[i].id,v[k]]).sort((a,b)=>b[1]-a[1]);
      return {k,words,share:rank.reduce((sum,x)=>sum+x[1],0)/ps.length,top_docs:rank.slice(0,3),top20:rank.slice(0,20).map(x=>x[0])};
    });
    const by_year={};
    if(id==='pepys'){
      const months={};
      ps.forEach((p,i)=>(months[p.date.slice(5,7)]??=[]).push(res.theta[i]));
      for(const [k,v] of Object.entries(months))by_year[k]=topics.map(t=>v.reduce((a,b)=>a+b[t.k],0)/v.length);
    }
    const {K,seed,alpha,beta,iter}=opt;
    return {id:`${id}-K${K}-s${seed}-a${alpha}-b${beta}-${mode}-${iter}`,
      label:`${modeLabel(mode)} · K${K} · 种子 ${seed} · α${alpha} β${beta} · ${iter} 轮`,
      kind:'lda',k:K,seed,mode,docs:ps.length,vocab:P.vocab.length,topics,by_year,secs:res.secs,date:new Date().toISOString()};
  }
  const markWords=(text,words,en)=>{
    const set=new Set(words.map(x=>x[0]));
    if(en)return text.split(/([a-z]+(?:'[a-z]+)*)/ig).map(w=>set.has(w.toLowerCase().replace(/'s$/,''))?`<mark>${e(w)}</mark>`:e(w)).join('');
    const arr=[...text], marked=new Set();
    for(let j=0;j<arr.length;j++)for(const w of set)if(w&&arr.slice(j,j+[...w].length).join('')===w)
      for(let k=0;k<[...w].length;k++)marked.add(j+k);
    return arr.map((c,i)=>marked.has(i)?`<mark>${e(c)}</mark>`:e(c)).join('');
  };
  class Topics extends Sheet {
    initial={corpus:'huayangji',K:'6',alpha:'0.1',beta:'0.01',seed:'1',iter:'150',mode:'char',name:{}};
    tabs=['运行','命名','回读','对照','分布','研究'];
    terms=['主题模型','分词'];
    setup(){
      super.setup();
      // 只保存公开语料的统计结果。原文始终按编号从材料库取。
      this.runs=store.get('w8/D07/public-v2',{});
      this.addEventListener('input',ev=>{
        const k=ev.target.dataset.field;
        if(['draftName','revision'].includes(k)&&this.binding){
          this.s.name[this.binding+(k==='revision'?'|2':'')]=ev.target.value;
          store.set(this.key,this.s);
        }
      });
    }
    runs={};
    async launch(){
      const s=this.s,cid=s.corpus,opt=parameters(s);
      if(this.job||!live(cid))return;
      if(!opt){this.message='种子须为 1 到 2147483647 的整数。';return this.render();}
      const job=this.job=new AbortController();
      this.message='';this.render();
      this.querySelector('[data-o=cancel]')?.focus();
      try{
        const r=await fit(cid,docs(cid),cid==='pepys'?'en':s.mode,opt,x=>{
          const label=this.querySelector('output');if(label)label.textContent=`已采样 ${Math.round(x*opt.iter)} / ${opt.iter} 轮`;
        },job.signal);
        if(!r||this.job!==job)return;
        this.runs[cid]=[r,...(this.runs[cid]||[]).filter(v=>v.id!==r.id)].slice(0,6);
        store.set('w8/D07/public-v2',this.runs);
        Object.assign(s,{run:r.id,topic:'',cmp:'',tab:1,part:0,doc:0,rank:0,genre:0,study:0});
      }catch{this.message='本次运行失败，请检查材料后重试。已保留上次结果。';}
      finally{
        if(this.job===job){
          this.job=null;this.save();
          if(this.closest('.current'))this.querySelector(this.message?'[data-o=start]':'[data-field=topic]')?.focus({preventScroll:true});
        }
      }
    }
    update(k,v){
      const s=this.s;
      if(k==='start')return this.launch();
      if(this.job&&['cancel','corpus','tab'].includes(k)){
        this.job.abort();this.job=null;this.message='已取消，未改动已完成的结果。';
        if(k==='cancel'){this.render();this.querySelector('[data-o=start]')?.focus();return;}
      }
      if(['corpus','run','topic','doc'].includes(k))s.part=0;
      if(['corpus','run','topic'].includes(k))Object.assign(s,{doc:0,rank:0,genre:0,study:0,studyNote:0});
      if(['corpus','run'].includes(k))Object.assign(s,{topic:'',cmp:'',details:0});
      if(k==='corpus'){s.run='';this.message='';}
      if(k==='tab'&&v==='0')this.message='';
      super.update(k,v);
    }
    view(tab){
      const s=this.s, id=s.corpus, local=!live(id), C=local?W.Pack.local()?.topics?.[id]:null;
      const runs=local?C?.runs||[]:this.runs[id]||[],run=runs.find(r=>r.id===s.run)||runs[0];
      const choice=select('corpus','语料',L.D07_CORPORA,id);
      const src=id==='huayangji'?'维基文库四库本 · 卷 35–60，按篇题粗分':id==='pepys'?'Project Gutenberg #4200 · 1660 年，按日记条目分篇':'本机材料包 · 保存结果回放';
      if(local&&!run)return box(choice+line(src),hint('未载入这组回放。用顶栏选择本机包，或改用公开语料。')+btn('corpus','huayangji','用《華陽集》'));
      if(this.job)return box(intro('本机浏览器 · LDA','正在抽取主题')+'<output aria-live="polite">准备语料</output>',btn('cancel','','取消运行')+line('取消或离开本签，保留上次完成的结果。'));
      if(tab==='运行'&&!local){
        const selectNum=(k,title,nums)=>select(k,title,nums.map(n=>[n,n]),s[k]);
        return box(choice+cap(src)+intro('LDA · 折叠吉布斯采样','同一批材料，能分出几组词？')+
          line(id==='pepys'?'按英文词形切分，去常用词与日记套语。':'去常用虚词。二字串只取原文相邻的两个汉字。')+
          line('α 越小，每篇的主题往往越集中。β 越小，每个主题的用词往往越集中。'),
          ticks('K','主题数 K = '+s.K,s.K,2,12,1)+field('seed','随机种子',s.seed,'type="number" min="1" max="2147483647"')+
          pair(selectNum('alpha','α',[.01,.1,.5,1]),selectNum('beta','β',[.001,.01,.1]))+
          pair(selectNum('iter','迭代',[50,150,300]),id==='pepys'?'按词':select('mode','切分',[['char','按字'],['bigram','二字串']],s.mode))+
          row(btn('start','','运行 LDA',null,'i-go'),run?btn('tab','1','查看上次结果'):'')+
          line(this.message||'在本机计算。同一语料最多保留六组不同参数。'));
      }
      if(!run)return box(choice+cap(src),hint('请先运行一次，再给主题命名。')+btn('tab','0','去运行'));
      const T=run.topics.find(t=>String(t.k)===String(s.topic))||run.topics.find(t=>t.k===run.exercise)||run.topics[0];
      if(!T)return choice+hint('本次运行没有可供命名的主题。');
      const key=this.binding=`${id}|${run.id}|${T.k}`, name=s.name[key]||'';
      const isB=run.kind==='bertopic';
      const pick=select('run','记录',runs.map(r=>[r.id,r.label]),run.id);
      const theme=select('topic','主题',run.topics.map(t=>[t.k,`#${t.k} · ${t.words.slice(0,4).map(x=>x[0]).join(' ')}`]),T.k);
      const bar=pair(pick,theme);
      if(tab==='运行')return box(choice+pick+cap(src),`<h3>${e(run.runtime)}</h3>`+line(`${e(run.date)} · ${run.docs} 篇 · ${e(run.mode_label||run.mode)} · 种子 ${e(run.seed)}`)+excerpt(C.note||C.title,s,'details'));
      if(tab==='命名'){
        const j=clamp(s.rank,Math.ceil(T.words.length/5)),a=T.words.slice(j*5,j*5+5);
        return bar+box(cap(isB?'代表词 · c-TF-IDF 权重':'代表词 · 主题内概率')+
          a.map(([w,v])=>`<div class="i-bar"><b>${e(w)}</b>${band(Math.max(0,v),T.words[0][1]||1)}<span>${(+v).toFixed(4)}</span></div>`).join('')+pager('rank',j,Math.ceil(T.words.length/5),'组'),
          cap(`${local?'保存结果回放':'浏览器实算 · '+fmt(run.secs)+' 秒'} · ${run.docs} 篇 · 词表 ${run.vocab??'未列'}`)+
          `<h3>${isB?`本类 ${T.n} 篇，另有 ${run.outliers} 篇离群`:`主题 #${T.k} · 平均占比 ${fmt(T.share*100)}%`}</h3>`+
          write('draftName','我拟的题名',name)+line('先看词拟名，再读得分最高的三篇。')+cap(src));
      }
      if(tab==='回读'){
        if(!name.trim())return bar+hint('先在“命名”写下你的判断，再揭开三篇录文。')+row(btn('tab','1','去命名'));
        const a=T.top_docs.slice(0,3),j=clamp(s.doc,a.length),[docId,score]=a[j]||[];
        const d=local?C.docs[docId]:docs(id).find(x=>x.id===docId);
        const pos=d?.juan?'《華陽集》卷'+d.juan:(d?.date||d?.wareki||d?.year||d?.ref||'');
        return bar+box(group('doc',numbered(a.map((_,i)=>'第'+(i+1)+'篇')),j)+
          cap(`${e(docId)} · ${e(pos)} · ${isB?'中心余弦 '+fmt(score):'占比 '+fmt(score*100)+'%'}`)+
          (d?excerpt(d.text,s,'part',id==='pepys'||C?.lang==='en'?138:68,t=>markWords(t,T.words.slice(0,15),id==='pepys'||C?.lang==='en')):hint('材料包未收这篇原文。')),
          write('draftName','初拟',name)+write('revision','改名或理由',s.name[key+'|2'])+line('着色处为本段命中的代表词。判断时还要看前后文。'));
      }
      if(tab==='对照'){
        const other=runs.filter(r=>r.id!==run.id),cmp=other.find(r=>r.id===s.cmp)||other[0];
        if(!cmp)return bar+hint('只有一组结果。改变种子或切分后再运行，便可并排对照。')+row(btn('tab','0','去运行'));
        const matches=L.alignRuns(run.topics.map(t=>t.words),cmp.topics.map(t=>t.words));
        const a=matches[run.topics.indexOf(T)],b=cmp.topics[a.best];
        // 两组参数直接排在各自词表上方，供窄屏并读。控件序号只在当前语料内有效。
        const ordinal=r=>runs.indexOf(r)+1;
        const choices=rs=>rs.map(r=>[r.id,ordinal(r)]);
        const controls='<div class="i-strip i-runs">'+select('run','记录',choices(runs),run.id)+
          select('topic','主题',run.topics.map(t=>[t.k,'#'+t.k]),T.k)+select('cmp','对照',choices(other),cmp.id)+'</div>';
        const list=(r,t)=>`<h3>记录 ${ordinal(r)} · 主题 #${e(t?.k??'—')}</h3><p class="i-settings">${e(r.label)}</p>`+
          `<p class="i-words">${e(t?.words.slice(0,15).map(x=>x[0]).join(' · ')||'无重合词')}</p>`;
        return controls+box(list(run,T)+hint(`最相近一组的杰卡德相似度 ${a.j.toFixed(3)}`),
          list(cmp,b)+line(`各取前十五词，交集除以并集。本次 ${matches.filter(x=>x.j>=.4).length} / ${matches.length} 个主题达到 0.4。低于阈值的仍需回读。`));
      }
      if(tab==='分布'){
        if(id==='huayangji'){
          const m=new Map(docs(id).map(d=>[d.id,L.GENRE(d.juan)])), types=[...new Set(m.values())];
          const j=clamp(s.genre,Math.ceil(run.topics.length/4));
          return bar+box(intro('每组取主题占比最高的 20 篇','模型分出的是文体吗？')+line('按卷粗分为制詞（35–44）、另列（45–48）、碑志祭文等（49–60）。先查材料构成，再解释题材。'),
            table(['主题','制詞','另列','碑志等'],run.topics.slice(j*4,j*4+4).map(t=>['#'+t.k,...types.map(v=>t.top20.filter(x=>m.get(x)===v).length)]))+pager('genre',j,Math.ceil(run.k/4),'组'));
        }
        const series=Object.entries(run.by_year||{}).map(([year,a])=>[year,a[T.k]]).filter(x=>Number.isFinite(x[1])).sort((a,b)=>+a[0]-b[0]);
        return bar+(series.length?box(intro('主题 #'+T.k,(id==='pepys'?'各月':'各年')+'平均比例')+line('横轴只列有数据的时间。先看各期语料量是否可比。'),L.lineChart(series,{label:'主题比例'})):line('这次记录未提供时间分布。'));
      }
      const study=L.STUDIES[id];
      if(!study)return box(choice+line(src),hint('这组公开语料由你命名。原研究的命名与词表随对应语料对照。')+line('本机包可选 Ballard 日记、《清实录》选辑与《梅颸日记》。'));
      if(!name.trim())return bar+hint('先起名，再对照研究者的用词。');
      const ws=new Set(T.words.slice(0,15).map(w=>w[0]));
      const labels=study.labels.map(([l,w])=>[l,w,w.split(/\s+/).filter(x=>ws.has(x)).length]);
      if(study.match==='words')labels.sort((a,b)=>b[2]-a[2]);
      const j=clamp(s.study,labels.length), [l,t,n]=labels[j];
      return bar+box(cap(e(study.who))+`<h3>${e(l)}</h3>`+line(e(t))+pager('study',j,labels.length,'组'),
        write('draftName','我的命名',name)+(study.match==='words'?cap(`与本主题前 15 词重合 ${n} 个`):'')+excerpt(study.note,s,'studyNote',70));
    }
  }
  register('topic-lab',Topics);

  const network=(id)=>W.Mat.get(id)||(id===CB?W.Mat.get(EX):null);
  const netTitle=m=>({[EX]:'王珪 · 公开节录 30 行',[CB]:'王珪 · 本机表',toy7:'七人小网 · 教学构造',adj4:'四人网络 · 教学构造',padgett:'佛罗伦萨婚姻网 · Padgett'})[m.id]||m.title;
  const choose=m=>pair(select('mat','边表',[...(!m?[['','材料已移除']]:[]),...W.Mat.list('network').map(v=>[v.id,netTitle(v)])],m?.id||''),importBtn('network'));
  const label=(m,id)=>m.nodes.find(n=>String(n.id)===String(id))?.label||id;
  const loc=(m,r)=>r.row??m.edges.indexOf(r)+1;
  const relation=(m,r)=>`${label(m,r.s)} → ${label(m,r.t)}`;
  const record=(m,r)=>`${r.row!=null?'原表行':'记录序'} ${loc(m,r)} · ${r.type||'未列关系'} · 年份原值 ${r.time_raw??'未列'}`;
  const ref=r=>!r.ref||r.ref==='[n/a]'?'未列出处，不能据表定案。':r.ref;
  const missing=()=>hint('没有可用记录。换表或检查导入字段。');
  const graphView=(html,side)=>`<div class="o-graph">${html.replace(/<button[^>]*data-net="table"[\s\S]*?<\/span>/,'')}<div>${side}</div></div>`;
  function duplicates(m){
    const pairs=new Map();
    for(const r of m.edges){
      const key=JSON.stringify([String(r.s),String(r.t)].sort());
      if(!pairs.has(key))pairs.set(key,[]);
      pairs.get(key).push(r);
    }
    return [...pairs.values()].filter(rows=>rows.length>1);
  }
  function matrix(ex,dir){
    const m=ex.mat?W.Mat.get(ex.mat):{nodes:[...ex.nodes].map(id=>({id,label:id})),edges:(ex.edges||[]).map(([s,t,type])=>({s,t,type}))};
    if(!m)return null;
    const ids=m.nodes.map(n=>n.id), bip=ex.id==='bip';
    if(bip){
      dir=false;
      const members=p=>ex.inc.filter(x=>x[0]===p).map(x=>x[1]);
      ids.forEach((s,i)=>ids.slice(i+1).forEach(t=>{
        for(const d of members(s))if(members(t).includes(d))m.edges.push({s,t,type:d});
      }));
    }
    const g=W.graph(m,{directed:dir,allNodes:true}), A=ids.map(()=>ids.map(()=>0));
    for(const r of g.edges){
      const a=ids.indexOf(r.s),b=ids.indexOf(r.t);
      A[a][b]=ex.weighted||bip?r.w:1;if(!dir)A[b][a]=A[a][b];
    }
    return {m,g,A,ids,bip,sym:A.every((r,i)=>r.every((v,j)=>v===A[j][i]))};
  }
  const exercises=[['1488','司馬光'],['1036','李徽之'],['2082','俞充'],['449','賈黯'],['8127','狄青'],['7197','周必大']];
  const isCB=m=>[CB,EX].includes(m.id);
  const recordOptions=(m,rows)=>rows.map((r,i)=>[i,`${loc(m,r)} · ${relation(m,r)} · ${r.type||'未列'}`]);
  class Modeling extends Sheet {
    tabs=['矩阵','图解','改写','查重','出处'];
    terms=['边表','邻接矩阵','有向网络'];
    initial={ex:'adj4',dir:'true',mat:CB,sent:{},exercise:2};
    setup(){
      super.setup();
      const s=this.s;
      if(s.tab==='adj'||s.tab==='rows'||s.tab==='dup')s.tab={adj:0,rows:2,dup:3}[s.tab];
      this.addEventListener('node-choice',ev=>{if(ev.detail!=null)this.update('node',ev.detail);});
      this.addEventListener('input',ev=>{
        if(ev.target.dataset.field==='answer'){s.sent[this.answerKey]=ev.target.value;store.set(this.key,s);}
      });
    }
    update(k,v){
      const s=this.s;
      if(k==='ex')s.node='';
      if(k==='mat')Object.assign(s,{exercise:0,pair:0,source:0,entry:0,record:0});
      if(k==='pair')s.entry=0;
      if(['pair','entry','source','mat','exercise'].includes(k))s.part=0;
      if(k==='inspect'){s.returnTab=s.tab;s.source=v;s.part=0;s.tab=4;this.save();this.querySelector('[data-o=resume]')?.focus();return;}
      if(k==='resume'){s.tab=s.returnTab;delete s.returnTab;this.save();this.querySelector('[data-o=inspect]')?.focus();return;}
      if(k==='tab')delete s.returnTab;
      super.update(k,v);
    }
    view(tab){
      const s=this.s, examples=window.W8L.D08_EX;
      if(tab==='矩阵'||tab==='图解'){
        const ex=examples.find(x=>x.id===s.ex)||examples[1],dir=String(s.dir)==='true',result=matrix(ex,dir);
        if(!result)return line('等待公开材料。');
        const {m,g,A,ids,bip,sym}=result;
        const nav=pair(select('ex','构造例',examples.map(x=>[x.id,x.title.split('（')[0]]),ex.id),
          bip?cap('同篇即连边'):group('dir',[['true','有向'],['false','无向']],String(dir)));
        const note=bip?`投影后 ${g.edges.length} 条边。共现不能证明相识。`:`${sym?'沿对角线对称':'矩阵不对称'} · 记录 ${m.edges.length} 行，边 ${g.edges.length} 条。`;
        if(tab==='图解'){
          const positions=bip?[[60,110],[170,110],[310,45],[310,175]]:ex.pos;
          const points=g.nodes.map(n=>positions[ids.indexOf(n.id)]),id=ids.includes(s.node)?s.node:ids[0];
          const st=W.stats(g),j=g.index.get(id);
          return nav+graphView(W.drawGraph(g,points,{w:395,h:210,key:'inquiry8'+ex.id+dir,labels:'all',hi:new Set([id])}),
            select('node','节点',ids.map(x=>[x,x]),id)+hint(g.directed?`出度 ${st.out[j]} · 入度 ${st.in[j]}`:`度 ${st.deg[j]}`)+line(e(ex.note))+line(note));
        }
        const left=bip?table(['人',...ex.texts],ids.map(x=>[x,...ex.texts.map(y=>+ex.inc.some(([p,t])=>p===x&&t===y))])):
          table(['起点','终点','关系'],m.edges.map(r=>[e(r.s),e(r.t),e(r.type||'—')]));
        return nav+box(left+cap(bip?'人 × 文献':ex.weighted?'格中权重按记录条数计算':'按表列顺序试算，切换方向看变化'),
          table(['行↓',...ids],A.map((r,i)=>[ids[i],...r.map(v=>v?'<b>'+v+'</b>':0)]),'i-matrix')+hint(note));
      }
      const m=network(s.mat),top=choose(m);
      if(!m?.edges?.length)return top+missing();
      const rows=m.edges;
      const see=r=>btn('inspect',rows.indexOf(r),'查出处 ↗');
      if(tab==='改写'){
        const list=isCB(m)?exercises.map(([id,name],i)=>[rows.find(r=>String(r.t)===id&&(id!=='2082'||r.type==='推薦')),`${i+1} · ${name}${i===5?'（另练）':''}`]):rows.map((r,i)=>[r,recordOptions(m,[r])[0][1]]);
        const j=clamp(s.exercise,list.length),r=list[j][0];
        const left=select('exercise',isCB(m)?'讲义图':'记录',numbered(list.map(x=>x[1])),j)+line(isCB(m)?'先改写前五行。Y 指对方。0 与 −1 保留原值，不能直接当作纪年。':'按原表关系和方向逐行改写。');
        if(!r)return top+box(left,hint('公开节录未收此行。请查讲义图或导入本机全表。'));
        this.answerKey=m.id+'|'+loc(m,r);
        return top+box(left+`<h3>${e(relation(m,r))}</h3>`+cap(e(record(m,r))),
          write('answer','谁对谁做了什么',s.sent[this.answerKey]??(m.id===CB?s.sent[j]:'') )+see(r)+line('表的起点未必就是动作的发出者。'));
      }
      if(tab==='查重'){
        const dup=duplicates(m),j=clamp(s.pair,dup.length),entries=dup[j];
        if(!entries)return top+hint('没有同一对节点的多行记录。换一张边表再查。');
        const i=clamp(s.entry,entries.length),r=entries[i];
        const tip=isCB(m)?({'2082':'两行关系名相反。对照“實王珪薦”“珪薦俞充帥慶”，再判断谁推荐谁。','40394':'对照两条篇名，查是否为同一篇送别诗序。','7197':'查三篇跋的题名。相同的两人，可以有三件事。'})[r.t]:'';
        return top+box(intro('同一对节点，不分方向',`${dup.length} 对 · ${dup.flat().length} 行`)+
          select('pair','成对记录',dup.map((a,i)=>[i,`${relation(m,a[0])}（${a.length} 行）`]),j)+
          line(tip||'逐条查年份、出处和关系。保留原行，不自动合并。'),
          table(['行序','关系'],entries.slice(Math.floor(i/3)*3,Math.floor(i/3)*3+3).map(x=>[loc(m,x),x===r?`<b>${e(x.type||'未列')}</b>`:e(x.type||'未列')]))+
          pager('entry',i,entries.length,'条')+see(r));
      }
      const j=clamp(s.source,rows.length),r=rows[j];
      return top+box(select('source','记录',recordOptions(m,rows),j)+cap(e(record(m,r)))+
        line(`${e(W.Mat.origin(m.id))} · ${e(m.card?.version||m.card?.location||netTitle(m))}`)+
        (s.returnTab!=null?btn('resume','','返回所选记录'):''),
        `<h3>${e(relation(m,r))}</h3>`+cap('出处栏原值 · 表内引句仍须核书')+excerpt(ref(r),s,'part'));
    }
  }
  register('model-lab',Modeling);

  function sheets(g){
    const rows=a=>a.map(r=>r.map(csv).join(',')).join('\n');
    return {edges:'Source,Target,Type,Label,Weight\n'+rows(g.edges.map(r=>[r.s,r.t,g.directed?'Directed':'Undirected',
      [...new Set(r.recs.map(x=>x.type||''))].join('；'),r.w])),
      nodes:'Id,Label\n'+rows(g.nodes.map(n=>[n.id,n.label]))};
  }
  const nodeOptions=g=>g.nodes.map(n=>[n.id,n.label===n.id?n.label:`${n.label} · ${n.id}`]);
  function svgExport(root){
    const svg=root.querySelector('svg.netsvg').cloneNode(true);
    svg.setAttribute('xmlns','http://www.w3.org/2000/svg');
    const style=document.createElementNS(svg.namespaceURI,'style');
    style.textContent='line{stroke:#57827f}circle{stroke:#125450;stroke-width:2}text{font:16px sans-serif;fill:#143935}.lbl-off{display:none}';
    svg.prepend(style);
    return new XMLSerializer().serializeToString(svg);
  }
  const statsBox=(g,st,id)=>{
    const j=g.index.get(id),neighbors=[...W.adjacency(g,true).out[j]].map(i=>g.nodes[i].label);
    return cap(`${st.n} 点 · ${st.m} 边 · ${g.directed?'有向':'无向'}`)+hint(`${e(g.nodes[j].label)} · ${neighbors.length} 个邻点`);
  };
  class Layout extends Sheet {
    tabs=['表头','布局','指标','导出','截图'];
    terms=['力导向布局','度','边表'];
    initial={mat:'padgett',seed:'7',rep:'1',grav:'0.05',iter:'300'};
    setup(){
      super.setup();
      this.addEventListener('node-choice',ev=>{if(ev.detail!=null)this.update('node',ev.detail);});
      this.addEventListener('error',ev=>{
        if(ev.target.matches?.('[data-shotzoom]'))ev.target.replaceWith('配图未随包载入。请核对同机外置图。');
      },true);
    }
    update(k,v){
      const s=this.s;
      if(k==='mat')Object.assign(s,{node:'',source:0});
      if(k==='node')s.source=0;
      if(['mat','node','source'].includes(k))s.part=0;
      if(k==='preset'){s.seed=s.seed==='7'?'13':'7';return this.save();}
      if(k==='export'){
        const ext=v==='svg'?'svg':'csv';
        const payload=v==='svg'?svgExport(this):'\uFEFF'+sheets(this.g)[v];
        download(`${this.m.id}_${v}.${ext}`,payload,v==='svg'?'image/svg+xml':'text/csv');
        return;
      }
      super.update(k,v);
    }
    view(tab){
      const s=this.s;
      if(tab==='截图'){
        const shots=W.Pack.local()?.extra?.shots, list=shots?.gephi;
        const guide=intro('Gephi · 操作顺序','先导入节点表，再导入边表')+
          line('导入 → 统计 → 布局 → 外观 → 过滤 → 导出。先核节点数和边数，再解释图。');
        if(!list?.length)return box(guide,hint('未载入实机截图。截图依赖本机包和配图。可先在“布局”试算。'));
        const j=Math.max(0,list.findIndex(x=>x.file===s.shot)), r=list[j];
        const src=W.Pack.asset(r.file);
        return box(select('shot','步骤',list.map((x,i)=>[x.file,i+1]),r.file)+line(e(r.caption))+line(e(shots.date)+' · 本机实录'),
          new URL(src).origin===location.origin?`<img class="i-shot" src="${e(src)}" data-shotzoom alt="${e(r.caption)}">`:line('请使用同机配图。'));
      }
      const m=this.m=network(s.mat),top=choose(m);
      if(!m)return top+missing();
      const g=this.g=W.graph(m,{allNodes:true}),st=W.stats(g);
      if(!st.n)return top+missing();
      const id=g.index.has(s.node)?s.node:g.index.has('Medici')?'Medici':g.nodes[0].id;
      const pick=select('node','节点',nodeOptions(g),id);
      const edge=g.edges[0],dir=g.directed?'Directed':'Undirected';
      if(tab==='表头')return top+box(intro('Gephi · 原始行与汇总边',`${m.edges.length} 行 → ${st.m} 条边`)+
        line('去掉自环，按表中方向合并同一对点。Weight 取记录数，忽略原权重。节点表用 Id 与 Label。')+
        line(`${e(m.card?.version||netTitle(m))} · ${e(m.card?.edge_meaning||'以关系列为准')}`),
        table(['原表','边表','首边示例'],[['s','Source',e(edge?.s??'—')],['t','Target',e(edge?.t??'—')],['方向','Type',dir],['type','Label',e(edge?.recs[0]?.type||'—')],['记录数','Weight',edge?.w??0]])+btn('export','edges','下载边表 CSV'));
      if(tab==='指标'){
        const j=g.index.get(id),rows=m.edges.filter(x=>String(x.s)===id||String(x.t)===id),r=rows[clamp(s.source,rows.length)];
        return top+box(pick+statsBox(g,st,id)+line((g.directed?`入度 ${st.in[j]} · 出度 ${st.out[j]}。`:'')+
          '位置来自布局，度来自边表。重复记录按同一邻点计。'),
          r?select('source','原记录',recordOptions(m,rows),clamp(s.source,rows.length))+cap(e(record(m,r)))+excerpt(ref(r),s,'part'):line('此点没有原记录。'));
      }
      const o={w:520,h:298,seed:+s.seed,repulse:+s.rep,gravity:+s.grav,iter:+s.iter,fixed:Object.create(null)};
      if(!Number.isInteger(o.seed)||!s.seed||o.seed<1||o.seed>2147483647)return top+field('seed','随机种子',s.seed,'type=number')+hint('请输入 1 到 2147483647 之间的整数。');
      const key='D09-'+encodeURIComponent(JSON.stringify([m.id,s.seed,s.rep,s.grav,s.iter]));
      const pos=W.layout(g,o).map(([x,y])=>[x*.84+8,y]);
      const plot=W.drawGraph(g,pos,{...o,key,labels:'none',color:i=>g.nodes[i].id===id?'#bc532a':'#f8f5e9',hi:new Set([id])});
      return top+graphView(plot,tab==='导出'?
        statsBox(g,st,id)+row(btn('export','nodes','节点 CSV'),btn('export','edges','边表 CSV'),btn('export','svg','当前图 SVG'))+
        line('CSV 按汇总表导出。SVG 保留当前视野和拖动位置。Gephi 中选择“添加到现有工作区”。'):
        statsBox(g,st,id)+pair(field('seed','种子',s.seed,'type=number'),btn('preset','','换排布'))+
        ticks('rep','斥力 '+s.rep,s.rep,.3,3,.1)+ticks('grav','向心力 '+s.grav,s.grav,0,.5,.01)+ticks('iter','迭代 '+s.iter,s.iter,10,600,10)+
        line('简化力导向算法。点选或拖动节点，去“指标”核原记录。'));
    }
  }
  register('gephi-lab',Layout);

  const {workGraph,toyP}=window.W8L;
  const metrics=g=>({st:W.stats(g),b:g.nodes.length<=400?W.betweenness(g):null});
  const edgeAt=(g,a,b)=>g.edges.find(x=>x.s===a&&x.t===b||x.t===a&&x.s===b);
  function toggle(m,s,a,b){
    if(a===b)return;
    const orig=!!edgeAt(W.graph(m),a,b);
    const i=s.edits.findIndex(([x,y])=>x===a&&y===b||x===b&&y===a);
    if(i>=0)s.edits.splice(i,1);
    else s.edits.push([a,b,orig?'del':'add']);
    s.rank=s.record=s.part=s.path=0;
  }
  class Metrics extends Sheet {
    tabs=['改边','排名','路径','社群','查边'];
    terms=['度','介数中心度','社群'];
    initial={mat:'toy7',edits:[],seed:'1'};
    setup(){
      super.setup();
      this.addEventListener('node-choice',ev=>{
        if(!ev.target.closest('.netwrap'))return;
        if(+this.s.tab===0){
          const id=ev.detail;
          if(id==null)return;
          W.NET.sel.delete(this.keyPlot);
          if(this.s.pick){toggle(this.m,this.s,this.s.pick,id);this.s.pick=null;}
          else this.s.pick=id;
          this.save();
        }else if(ev.detail!=null)this.update('node',ev.detail);
      });
    }
    update(k,v){
      const s=this.s;
      if(k==='reset'||k==='jiaji'){
        Object.assign(s,{edits:[],pick:null,rank:0,record:0,path:0,part:0});
        if(k==='jiaji')toggle(this.m,s,'甲','己');
        return this.save();
      }
      if(k==='flip'){
        if(this.a===this.b){this.error=true;return this.render();}
        toggle(this.m,s,this.a,this.b);s.pick=null;return this.save();
      }
      if(['spA','spB','mat','tab'].includes(k)){s.path=0;s.pick=null;this.error=false;}
      if(k==='node'){s.record=0;s.part=0;}
      if(k==='record')s.part=0;
      super.update(k,v);
    }
    view(tab){
      const s=this.s,m=this.m=network(s.mat),top=choose(m);
      if(!m)return top+missing();
      if(s.editsMat!==m.id)Object.assign(s,{editsMat:m.id,edits:[],node:'',pick:null,spA:'',spB:'',rank:0,path:0,record:0,part:0});
      const base=workGraph(m,[]),g=workGraph(m,s.edits),{st,b}=metrics(g),old=metrics(base),toy=m.id==='toy7';
      if(!st.n)return top+missing();
      const nodes=g.nodes,opts=nodeOptions(g);
      const first=toy?'丁':m.id==='padgett'?'Medici':nodes[0].id;
      const id=g.index.has(s.node)?s.node:first,i=g.index.get(id);
      const pick=select('node','观察',opts,id),name=e(nodes[i].label);
      const a=this.a=g.index.has(s.spA)?s.spA:toy?'甲':nodes[0].id;
      const z=this.b=g.index.has(s.spB)?s.spB:toy?'己':nodes.at(-1).id;
      const ends=pair(select('spA','从',opts,a),select('spB','到',opts,z));
      const plots=part=>{
        const key=this.keyPlot='D10-'+encodeURIComponent(m.id)+'-'+(part?'group':'edit');
        const P=toy?toyP(g):W.layout(base,{w:520,h:285,fixed:Object.create(null)}).map(([x,y])=>[x*.84,y]);
        return W.drawGraph(g,P,{w:520,h:toy?265:285,key,labels:toy?'all':'none',
          hi:new Set([id,s.pick].filter(Boolean)),size:j=>st.n>40?4:9+Math.sqrt(b?.[j]||0)*1.4,
          color:j=>part?W.PALETTE[part[j]%W.PALETTE.length]:nodes[j].id===s.pick?'#efbd72':nodes[j].id===id?'#c85a30':'#f8f5ec',
          edgeColor:x=>x.added?'#c74f29':null});
      };
      const change=`${s.edits.length?'模拟改动 '+s.edits.length+' 条':'原网'} · ${st.n} 点 ${st.m} 边 · 密度 ${st.density.toFixed(2)}`;
      if(tab==='改边')return top+graphView(plots(),cap(change)+pick+
        table([name,'度','介数','聚类系数'],[['原网',old.st.deg[i],fmt(old.b?.[i]),fmt(old.st.cc[i])],['当前',st.deg[i],fmt(b?.[i]),fmt(st.cc[i])]])+
        row(toy?btn('jiaji','','原网添甲—己',null,'i-go'):'',btn('reset','','恢复原网'))+
        line(s.pick?`已选 ${e(label(m,s.pick))}，再点另一点改变连边。`:!b?'超过 400 点，略去介数。点两点改边，键盘用“路径”。':'点两点加删边，键盘用“路径”。圆点大小随介数变化。'));
      if(tab==='排名'){
        const order=nodes.map((_,j)=>j).sort((x,y)=>(b?b[y]-b[x]:0)||st.deg[y]-st.deg[x]);
        const j=clamp(s.rank,Math.ceil(st.n/5)),best=order[0],max=Math.max(...st.deg);
        const compare=(v,u)=>v===u?fmt(v):`${fmt(u)} → <b>${fmt(v)}</b>`;
        return top+box(cap(change)+hint(`度最高 ${e(nodes[st.deg.indexOf(max)].label)}（${max}）`)+
          hint(b?`介数最高 ${e(nodes[best].label)}（${fmt(b[best])}）`:'超过 400 点，按度排序。')+
          line(`并列仅举一例。密度 = 2 × ${st.m} / (${st.n} × ${st.n-1})${st.n<2?'，按 0 计':''}。`)+
          line(m.id==='padgett'?'原始示例只收婚姻关系。不能据此判断经济和庇护关系。':'同一对点的多条记录只计一次，忽略方向和权重。'),
          cap('原网 → 当前，按当前值排序')+table(['节点','度','介数','聚类'],order.slice(j*5,j*5+5).map(k=>[
            e(nodes[k].label),compare(st.deg[k],old.st.deg[k]),compare(b?.[k],old.b?.[k]),compare(st.cc[k],old.st.cc[k])]))+pager('rank',j,Math.ceil(st.n/5),'组'));
      }
      if(tab==='路径'){
        const paths=a!==z&&st.n<=40?W.allShortestPaths(g,a,z):[],j=clamp(s.path,paths.length);
        const through=paths.filter(p=>p.slice(1,-1).includes(id)).length;
        return top+box(ends+row(btn('flip','',edgeAt(g,a,z)?'删去这条边':'连接这两点'),btn('reset','','恢复原网'))+cap(change)+pick,
          a===z?hint('请选择两个不同端点。'):st.n>40?line('只为不超过 40 点的网络列出最短路径。'):
          !paths.length?hint('两点不连通，没有可走的路径。'):
          cap(`共 ${paths.length} 条最短路径 · 每条 ${paths[0].length-1} 步`)+
          `<h3>${paths[j].map(x=>e(label(m,x))).join(' → ')}</h3>`+pager('path',j,paths.length,'条')+
          hint(`这对端点对 ${name} 的介数贡献 ${through} / ${paths.length}`)+line('只数途中经过该点的路径。把所有无序点对的贡献加起来，得到介数。'));
      }
      if(tab==='社群'){
        const part=W.communities(g,+s.seed||1),Q=W.modularity(g,part),count=new Set(part).size;
        return top+graphView(plots(part),pair(field('seed','种子',s.seed,'type=number'),btn('seed',(+s.seed||1)+1,'下一次',null,'','next'))+
          hint(`${count} 群 · Q = ${Q.toFixed(3)}`)+pick+cap(`${name} · 第 ${part[i]+1} 群`)+
          line('贪心局部移动。Q = 同群各点对的实际连边减去按度估计的期望，再求和除以总度数。无边时记 0。'));
      }
      const rows=g.edges.filter(x=>[x.s,x.t].includes(id)).flatMap(x=>x.recs.map(r=>x.added?{...r,s:x.s,t:x.t,added:true}:r));
      const j=clamp(s.record,rows.length),r=rows[j];
      return top+box(pick+cap(change)+hint(`${name} · ${st.deg[i]} 个邻点 · ${rows.length} 条记录`)+
        line('图上经过某个节点的路多，不能直接证明其在历史上居间斡旋。'),
        r?select('record','记录',rows.map((x,k)=>[k,`${label(m,x.s)} — ${label(m,x.t)}`]),j)+
        (r.added?hint('本页模拟添加，原表没有这条边。'):cap(e(record(m,r)))+excerpt(ref(r)+' '+(m.card?.version||netTitle(m)),s,'part')):line('该点在当前图上没有边。'));
    }
  }
  register('metric-lab',Metrics);
  window.W8Inquiry={count,frequency,fit,parameters,markWords,matrix,duplicates,sheets,toggle,metrics,exercises};
})();
