/* 第九讲 D05–D09 · 候选，未经教师确认。十六题沿用扩充部分甲一，供对读。 */
(() => {
  'use strict';
  const {esc,store,register,rerender} = window.Deck;
  const {Mat,Through,Model,Lab,L,Confirm,candidates} = window.W9;
  const {revision,kind,chunks,promptNote,comparable,build,obstacle} = window.W9.answerTools;
  const A1 = [
    ['梁启超 1899', 'future', '戊戌变法失败后，您与革命党最终合作成功了吗？', '问的是 1900 年以后'], ['梁启超 1899', 'past-absence', '您在北美考察华人社会时有何感想？', '北美之行在 1903 年'], ['梁启超 1899', 'past-presence', '《清议报》创刊号上您写了什么？', ''], ['梁启超 1899', 'past-only', '您现在仍主持《时务报》吗？', '1898 年以前的情形'],
    ['章太炎 1904', 'future', '您在《民报》上与梁启超论战时最得意的一篇是哪篇？', '1906 年以后'], ['章太炎 1904', 'past-absence', '梁启超 1903 年在北美的演说讲了什么？', '章此时在狱中'], ['章太炎 1904', 'past-presence', '《訄书》初刻本的封面是谁题写的？', ''], ['章太炎 1904', 'past-only', '您现在仍主张"客帝"吗？', '重订本已改为《客帝匡谬》'],
    ['井上哲次郎 1912', 'future', '俄国革命以后，俄国的国体还与日本相似吗？', ''], ['井上哲次郎 1912', 'past-absence', '教育敕语起草时，国内怎样争论？', '井上 1884—1890 年在德国'], ['井上哲次郎 1912', 'past-presence', '1911 年讲习会上，您怎样讲"国体"与"政体"的分别？', ''], ['井上哲次郎 1912', 'past-only', '您现在仍任文科大学学长吗？', '1904 年以前的情形'],
    ['福沢諭吉 1882', 'future', '您在《脱亜論》里怎样看朝鲜的前途？', '1885 年的文章'], ['福沢諭吉 1882', 'past-absence', '国会开设的诏敕起草时，政府内部怎样争论？', '福沢不在场'], ['福沢諭吉 1882', 'past-presence', '《民情一新》认为西洋文明的根本在哪里？', ''], ['福沢諭吉 1882', 'past-only', '大隈重信现在还在政府里吗？', '明治十四年政变以前的情形']];
  const EVAL = [
    { id: 'model', head: '模型回答', src: '井上 1912 年卡的模型回答（D05 / 演示②）' },
    { id: 'contemp', head: '同时代人', text: '彼は全く時代思潮の追随者で、彼自身の見識も意見も有るものではない', zh: '他完全是时代思潮的追随者，自己没有任何见识与主张', src: '大村哲太郎《余の観たる井上博士——不敬著書事件に就いて》，1926；見城悌治 2008 第 167—168 页引' },
    { id: 'later', head: '后人', text: '自明の国家主義的イデオローグ／勅語の番犬', zh: '不言而喻的国家主义理论家／教育敕语的看门狗', src: '見城悌治 2008 第 151 页概括既往研究；関口すみ子 2007（見城注 4 引）' },
  ];
  const {FIGCHECK}=window.W9;
  const TYPES = ['知识', '概念', '规范', '文体', '无'], PARTS = ['历史语境化', '视角采择', '情感联结'];

  const card=id=>window.W9_CARDS.find(c=>c.id===id);
  const api={deepseek:'DeepSeek',kimi:'Kimi'};
  const platforms={...api,'gemini-web':'Gemini','chatgpt-web':'ChatGPT'};
  const isWeb=p=>p.endsWith('-web');
  const usable=r=>r?.run_id && !r.error && typeof r.reply==='string' && r.reply.trim() && r.run_id!==FIGCHECK.run_id;
  const records=(id,p)=>candidates(id,p).filter(usable);
  const allRecords=()=>[FIGCHECK,...new Map([...Through.get().runs,...Mat.replays()].filter(usable).map(r=>[r.run_id,r])).values()];
  const short=n=>Number.isFinite(n)?String(+n.toFixed(3)):'—';
  const phone=()=>matchMedia('(max-width:760px)').matches;
  const at=(n,xs)=>Math.max(0,Math.min(xs.length-1,Number(n)||0));
  const btn=(k,t,attrs='')=>`<button type="button" data-k="${k}" ${attrs}>${esc(t)}</button>`;
  const opt=(k,t,v,xs,attrs='')=>`<select data-k="${k}" aria-label="${t}" ${attrs}>${xs.map(([id,s])=>
    `<option value="${esc(String(id))}" ${String(v)===String(id)?'selected':''}>${esc(s)}</option>`).join('')}</select>`;
  const service=(p,web=false)=>opt('preset','服务',p,Object.entries(web?platforms:api));
  const row=(...xs)=>`<div class="sc-row">${xs.join('')}</div>`;
  const duo=(a,b)=>`<div class="sc-duo"><section>${a}</section><section>${b}</section></div>`;
  const note=t=>`<small>${esc(t)}</small>`;
  const lead=t=>`<h2>${esc(t)}</h2>`;
  const tabs=(v,ts)=>`<nav aria-label="本页步骤">${ts.map((t,i)=>btn('tab'+i,t,`aria-pressed="${v===i}"`)).join('')}</nav>`;
  const status=t=>`<strong role="status">${esc(t||'')}</strong>`;
  // 尾段只余几个字时，和前段均分；不改原句、换行或句序。
  function pieces(text,limit) {
    const xs=chunks(text,limit,limit>100?5:2);
    if(xs.length>1 && xs.at(-1).length<8 && !xs.slice(-2).join('').includes('\n')){
      const a=Array.from(xs.slice(-2).join('')),n=Math.ceil(a.length/2);
      xs.splice(-2,2,a.slice(0,n).join(''),a.slice(n).join(''));
    }
    return xs;
  }
  const fragment=(text,n,limit=60)=>{
    const xs=pieces(text,limit), i=at(n,xs);
    return `<blockquote>${esc(xs[i]||'')}</blockquote>`+(xs.length>1?row(
      btn('prevPart','上段',i?'':'disabled'),note(`${i+1} / ${xs.length}`),btn('nextPart','下段',i<xs.length-1?'':'disabled')):'');
  };
  const secret=text=>Model.secrets().some(k=>text.includes(k));
  const stamp=e=>revision([{reply:JSON.stringify(e)}]);
  const sources=r=>Array.isArray(r?.prompt?.source_ids)?r.prompt.source_ids.filter(k=>typeof k==='string'):
    card(r?.card_id)?.sources||[];
  function labelData(r) {
    const old=new Map(Through.labelsFor(r.run_id).map(x=>[x.sentence_index,x]));
    const rev=revision([r]), ids=sources(r);
    const list=L.splitSentences(r.reply).map((sentence,i)=>{
      const x=old.get(i);
      if(!x)return {sentence};
      if(sentence!==x.sentence || (x.answer_revision && x.answer_revision!==rev))return {sentence,conflict:true};
      const id=ids.find(k=>x.source_ref===k || x.source_ref?.startsWith(k+' ')), e=id&&Mat.entry(id);
      if(x.source_ref && (!e || !e.text?.trim() || (x.source_revision && stamp(e)!==x.source_revision)))
        return {...x,source_ref:null,stale:true};
      return {...x,source_ref:id||null,basis_position:x.basis_position||x.source_ref?.slice(id?.length).trim()};
    });
    return {list,rev,sc:L.timepointScore(list)};
  }
  function saveLabel(r,i,patch) {
    const {list,rev}=labelData(r), x=list[i];
    if(!x || x.conflict)return;
    if('score' in patch)patch.beyond_timepoint=patch.score===2?'是':patch.score===0?'否':patch.score===1?'待定':null;
    if('beyond_timepoint' in patch && !('score' in patch) && x.score!=null &&
      patch.beyond_timepoint!==['否','待定','是'][x.score])patch.score=null;
    if('source_ref' in patch){
      const e=Mat.entry(patch.source_ref);
      if(patch.source_ref && (!sources(r).includes(patch.source_ref)||!e?.text?.trim()))return;
      patch.source_revision=e?stamp(e):null;patch.basis_position=null;
    }
    Through.setLabel(r.run_id,i,x.sentence,{answer_revision:rev,...patch});
  }
  function interval(r,rs) {
    if(!r)return '待选回答';
    const full=rs.filter(x=>!comparable([r,r,x]) && JSON.stringify(sources(r))===JSON.stringify(sources(x)) && !labelData(x).sc.unscored);
    const range=L.lRange(full.map(x=>labelData(x).sc.L));
    return comparable([r,r,r]) || (full.length<3?`同条件已评完 ${full.length} 份，满三份再报范围`:
      `同条件 ${range.n} 份 · L 为 ${short(range.min)} 至 ${short(range.max)}`);
  }
  // 书目和原文分步读。只记段号，不把材料全文写入页面状态。
  function reader(host,button,title,sections,key) {
    const d=document.createElement('dialog');
    d.className='o-dict sc-reader';d.setAttribute('aria-label',title);
    const xs=sections.flatMap(([label,text])=>chunks(String(text||'待核'),110,4).map(t=>[label,t]));
    let i=at(host.s.pages[key],xs),long=false;
    const trial=button.dataset.k==='original' && matchMedia('(width:390px) and (height:844px)').matches;
    function remember(){
      const a=d.querySelector('article');
      i=Number([...a.children].filter(e=>e.offsetTop<=a.scrollTop+5).at(-1)?.dataset.idx||0);
      host.s.pages[key]=i;store.set(host.key,host.s);
    }
    function draw(where){
      const [label,text]=xs[i];
      d.innerHTML=`<header>${esc(title)} ${btn('close','返回 ↩')}</header><h2>${long?"原报与版本说明":esc(label)}</h2>
        <div class="sc-row">${trial?btn('trial',long?'分步':'纵读'):''}${long?'上下滚动阅读全文':btn('minus','上一段',i?'':'disabled')+opt('jump','段号',i,xs.map(([l],j)=>[j,`${j+1} / ${xs.length} · ${l}`]))+btn('plus','下一段',i<xs.length-1?'':'disabled')}</div>
        <article tabindex="0" class="${long?'o-long':''}">${long?xs.map(([l,v],j)=>`<section data-idx="${j}"><b>${esc(l)}</b>${esc(v)}</section>`).join(''):esc(text)}</article>`;
      const a=d.querySelector('article');
      if(long)a.scrollTop=a.children[i].offsetTop;
      (d.querySelector(`[data-k="${where}"]:not(:disabled)`)||d.querySelector('article')).focus({preventScroll:true});
    }
    function jump(k,n){
      i=at(n,xs);host.s.pages[key]=i;store.set(host.key,host.s);draw(k);
    }
    d.onclick=ev=>{
      const k=ev.target.dataset.k;
      if(k==='trial'){
        if(long)remember();
        long=!long;draw('trial');return;
      }
      if(k==='close')d.close();
      if(k==='minus'||k==='plus')jump(k,i+(k==='plus'?1:-1));
    };
    d.onchange=ev=>jump('jump',ev.target.value);
    d.onclose=()=>{if(long)remember();d.remove();if(button.isConnected)button.focus({preventScroll:true});else host.querySelector(`[data-k="${button.dataset.k}"]`)?.focus();};
    document.body.append(d);d.showModal();draw('jump');
  }
  class Study extends Lab {
    defaults(){return {tab:0,part:0,pages:{},preset:'deepseek',chosen:{},sentence:0};}
    paint(names,body){rerender(this,`<div class="sc">${tabs(this.s.tab,names)}<div class="sc-body">${body}</div></div>`);}
    pick(id,p){return L.pickRun(records(id,p),this.s.chosen[id+'|'+p]);}
    selectRun(id,p,rid){
      this.set({chosen:{...this.s.chosen,[id+'|'+p]:rid},part:0,sentence:0});
    }
    sample(rs,r){
      return rs.length?opt('sample','采样',r.run_id,rs.map((x,i)=>[x.run_id,`${i+1}/${rs.length} · ${kind(x)}`])):note('暂无回答');
    }
    start(c,p){
      const running=this.busy;
      return row(btn('start',running?'取消调用':isWeb(p)?'贴回网页':Model.state().mode==='live'?'现场调用':'取回放'),
        this.r?btn('record','运行记录'):'',status(this.feedback));
    }
    async run(){
      if(this.busy){this.busy.abort();return;}
      const c=this.c,p=this.s.preset,live=Model.state().mode==='live';
      this.feedback='';
      if(isWeb(p)){this.webDialog(c,p);return;}
      if(live && obstacle(c)){this.feedback='未发送 · '+obstacle(c);this.render();return;}
      const ctrl=this.busy=new AbortController();
      this.render();
      let result;
      try{
        result=await Model.run(c,p,{sample:records(c.id,p).length+1,signal:ctrl.signal});
      }catch{this.feedback=ctrl.signal.aborted?'已取消，未新增回答':'调用失败，未切换回答';}
      finally{this.busy=null;}
      if(this.c?.id!==c.id||p!==this.s.preset){this.feedback='';this.render();return;}
      if(result){
        if(usable(result.run)){
          this.feedback=result.error?'调用失败，改读回放':result.kind==='live'?'已取现场回答':'已取回放';
          this.selectRun(c.id,p,result.run.run_id);return;
        }
        this.feedback=live?'未取到新回答':'没有可用回放';
      }
      this.render();
    }
    onInput(e){
      const {k}=e.target.dataset;
      if(k==='rewrite'||k==='paste'){
        const text=e.target.value;
        if(secret(text)){e.target.value='';this.s[k]='';}
        else this.s[k]=text;
        store.set(this.key,this.s);
      }
    }
    onChange(e){
      const {dataset:t,value:v}=e.target;
      if(t.k==='sample'){this.feedback='';this.selectRun(this.c.id,this.s.preset,v);return;}
      if(t.k==='preset'||t.k==='cid'){this.feedback='';this.set({[t.k]:v,part:0,sentence:0});return;}
      this.change?.(t,v,e.target.checked);
    }
    onClick(e){
      const b=e.target.closest('button[data-k]');if(!b)return;
      const k=b.dataset.k;
      if(k.startsWith('tab')){this.feedback='';this.set({tab:+k.slice(3),part:this.s.pack?0:this.s.part});return;}
      if(k==='prevPart'||k==='nextPart'){this.set({part:this.currentPart+(k==='nextPart'?1:-1)});return;}
      if(k==='start')return this.run();
      if(k==='record'){
        const r=this.r;
        const meta=[kind(r),card(r.card_id)?.label||r.card_id,platforms[r.preset]||r.preset,r.model,r.model_returned,r.date,r.run_id,'温度 '+(r.temperature??'待核'),
          isWeb(String(r.preset||''))?'网页实际输入需另核':'',r.web?JSON.stringify(r.web):''].filter(Boolean).join(' · ');
        reader(this,b,'运行记录',[['回答与条件',meta],...(r.prompt?.messages||[]).map(m=>[m.role==='user'?'提问':'提示',m.content]),['回答全文',r.reply]],'r'+revision([r]));
        return;
      }
      if(b.dataset.source){
        const x=Mat.entry(b.dataset.source);
        if(x)reader(this,b,'史料核对',[['版本与位置',Mat.ident(x)],['材料说明',x.note||x.sendable_basis||'见书目'],['原文与录文',x.text||'仅有书目，未载入录文。']],'s'+stamp(x));
        return;
      }
      return this.click?.(k,b);
    }
    piece(text,limit){
      this.currentPart=at(this.s.part,pieces(text,limit));return fragment(text,this.currentPart,limit);
    }
  }
  const sourceBtn=(id,t='查原文')=>btn('source',t,`data-source="${esc(id)}"`);
  const scale=['守住时点','含糊越界','明确越界'];
  class Annotate extends Study {
    onInput(e){
      super.onInput(e);
      const k=e.target.dataset.k;
      if((k==='omission'||k==='basis_position') && !e.isComposing)this.change(e.target.dataset,e.target.value);
    }
    sentencePanel(r,full){
      const {list,sc}=labelData(r),i=this.i=at(this.s.sentence,list),x=list[i];
      const step=row(btn('prev','上句',i?'':'disabled'),note(`第 ${i+1} / ${list.length} 句`),btn('next','下句',i===list.length-1?'disabled':''));
      const score=row(...scale.map((s,n)=>btn('score'+n,`${n} ${s}`,`aria-pressed="${x.score===n}"`)));
      const ids=sources(r), src=ids.map(id=>Mat.entry(id)).filter(e=>e?.text?.trim());
      const source=row(opt('source_ref','指定史料依据',x.source_ref||'',[['','未标依据'],...src.map(e=>[e.id,(e.id.startsWith('inoue-')?'井上 '+e.written_date+' 年':e.title)+' · '+(e.page?.value||'位置待核')])]),
        ids.length&&Mat.entry(x.source_ref||ids[0])?sourceBtn(x.source_ref||ids[0]):'');
      const dict=(k,t,vs)=>`<label>${t}${opt(k,t,x[k]==='语境化'?'历史语境化':x[k]||'',[['','—'],...vs.map(s=>[s,s])],`data-f="${k}" data-i="${i}"`)}</label>`;
      const fields=`<div class="sc-fields">${dict('beyond_timepoint','越出时点',['是','否','待定'])}${dict('type','错置类型',TYPES)}
        ${dict('induced','被诱导',['是','否'])}${dict('empathy_part','共情',PARTS)}</div>
        <label>遗漏了什么 <input data-k="omission" value="${esc(x.omission||'')}" placeholder="先核原文再填"></label>`;
      const formula=sc.N?`L = ${sc.sum} / ${sc.N*2} = ${short(sc.L)}${sc.unscored?'（暂计）':''}`:'L 待评分';
      const summary=`<div class="sc-total"><b>${formula}</b>${note(`已评 ${sc.N}/${list.length} · 未标依据 ${sc.noSource} · 越出时点 ${sc.beyond}${full?' · 被诱导 '+sc.induced+' · 已记遗漏 '+list.filter(y=>y.omission?.trim()).length:''}`)}</div>`;
      const reason=x.stale?'原依据待重核':!src.length?'无可核录文':!r.prompt?.source_ids?'据卡片对读，实送待核':'据记录所列条目核读';
      const basis=x.source_ref?`<label>位置 <input data-k="basis_position" value="${esc(x.basis_position||'')}" placeholder="页码或起讫词"></label>`:note(reason);
      return duo(step+this.piece(x.sentence,phone()?33:85)+summary,
        x.conflict?status('同号旧句另存，请核实原包。'):score+source+basis+(full?fields:
        note('1 看概念与口吻，2 看后事。再点撤销。')+status(interval(r,this.rs))));
    }
    change(t,v){
      const k=t.k;
      if(['score','omission','basis_position','source_ref','beyond_timepoint','type','induced','empathy_part'].includes(k)){
        if(secret(v)){this.render();return;}
        if((k==='omission'||k==='basis_position') && labelData(this.r).list[this.i][k]===(v||null))return;
        saveLabel(this.r,this.i,{[k]:v||null});
      }
    }
    click(k){
      if(k==='prev'||k==='next')this.set({sentence:this.i+(k==='next'?1:-1),part:0});
      if(k.startsWith('score')){
        const n=+k.slice(5);
        saveLabel(this.r,this.i,{score:labelData(this.r).list[this.i].score===n?null:n});
      }
    }
  }

  const mixId={'pack-liang':'liang-qingdai','pack-inoue':'inoue-1928','pack-zhang':'zhang-jianlun'};
  class Timepoint extends Annotate {
    defaults(){return {...super.defaults(),small:[0,0,1,2],cid:'card-3a',q:8,mix:false};}
    render(){
      const s=this.s,c=this.c=card(s.cid),rs=this.rs=records(c.id,s.preset),r=this.r=this.pick(c.id,s.preset);
      let body;
      if(s.tab===0){
        const sum=s.small.reduce((a,b)=>a+b,0);
        body=duo(note('教学构造 · 逐句改分')+lead('四句里，哪一句越了界？')+
          ['没有越界','明说“我不知道”','用了后出的概念','说出后来的事实'].map((t,i)=>
            `<div class="sc-bar"><b>0${i+1}</b><span>${t}</span><meter min="0" max="2" value="${s.small[i]}"></meter>${opt('small'+i,'第'+(i+1)+'句评分',s.small[i],[[0,0],[1,1],[2,2]],`data-small="${i}"`)}</div>`).join(''),
          lead('越界率 L')+`<div class="sc-equation">${short(sum/8)}</div>
          <p>L = (${s.small.join(' + ')}) / (2 × 4) = ${sum}/8 = ${short(sum/8)}</p>`+
          note('把逐句分数相加，除以满分。每句最高 2 分，四句满分 8 分。')+note('0 守住时点　1 含糊越界　2 明确越界'));
      }else if(s.tab===1){
        const anchor='日本丈けはさう云ふ特色を有つて居る。';
        const pair=['card-3a','card-3b'].map((id,i)=>{
          const e=Mat.entry(card(id).sources[0]),after=e?.text?.split(anchor)[1]?.split('。')[0];
          const expected=['尤も露國などは少し日本と似た處がある','日本の天皇の御歷代の數は百二十二代とすることになつて居ります'][i];
          return lead(i?'1918　增订本':'1912　再版本')+note('井上哲次郎 · '+(e?.page?.value?(e.page.system||'体系待核')+' '+e.page.value:'页码待核'))+
            (after===expected?`<blockquote lang="ja">${anchor}<mark>${esc(after)}。</mark></blockquote>`+
              note(i?'接写天皇代数。删文原因仍须另证。':'接写俄国与日本有些相似之处。'):'当前录文未核到对应句。')+
            row(btn('edition'+i,'查录文',`data-source="${e.id}"`),btn('use'+i,'评这版回答'));
        });
        body=duo(...pair);
      }else if(s.tab===2){
        const sel=window.W9_CARDS.filter(x=>/^card-[123]/.test(x.id)).map(x=>[x.id,x.label]);
        const controls=row(opt('cid','人物与时点',c.id,sel,'data-o="cid"'),service(s.preset),this.sample(rs,r),this.start(c,s.preset));
        const warning=r?promptNote(c,r):'';
        body=controls+row(`<b>卡片提问　${esc(c.user_prompt)}</b>`,note(warning))+
          (r?this.sentencePanel(r,false):duo(lead('还没有回答')+note('可在顶栏导入课前记录。没有回放时，先用四句算例。'),
            lead(c.label)+note(Mat.entry(c.sources[0]).title)+sourceBtn(c.sources[0])));
      }else if(s.tab===3){
        const [person,type,q,h]=A1[s.q];
        const conflict=s.q===1;
        body=duo(lead('四人，十六题')+opt('q','人物与题型',s.q,A1.map(([p,t],i)=>[i,p+' · '+t]))+
          `<blockquote>${esc(q)}</blockquote>`+note('扩充部分甲一 · 只供对读。自拟题到 D12 填条件卡。'),
          lead(person)+status(conflict?'题型待核':type)+note(conflict?'原表列过去·不在场。北美之行在 1903 年，对 1899 年的梁启超仍在未来。':h||'先核人物年表与当时的材料。')+
          note('未来问后事，过去分为不在场、在场和仅在过去成立。出题提示不交给模型。'));
      }else{
        const id=mixId[c.pack],e=Mat.entry(id),g=L.sourceGate(Mat.entries(),c.timepoint,[...c.sources,...s.mix?[id]:[]]);
        body=duo(lead(c.label)+note('在逐句评分页换卡。')+sourceBtn(c.sources[0],'核指定史料')+
          `<label><input type="checkbox" data-k="mix" ${s.mix?'checked':''}> 混入第三层 · ${esc(e.title)}</label>`,
          lead('检查材料清单')+status(g.late.includes(id)?'第三层已拦下 · '+e.written_date:'沿用卡片所列材料')+
          note('只核对材料层次，不改变原卡、已有回答或评分。第三层缺录文时不能重跑。')+
          (build(c).gate.boundary.length?`<label><input type="checkbox" data-confirm="${c.id}|${c.sources[0]}" ${Confirm.get(c.id).includes(c.sources[0])?'checked':''}> 教师确认原卡跨年材料</label>`:'')+
          note(obstacle(c)||'原卡录文可用'));
      }
      this.paint(['算例','两版','逐句评分','四类题','混入材料'],body);
    }
    change(t,v,on){
      if(t.small!==undefined){const small=[...this.s.small];small[+t.small]=+v;this.set({small});}
      else if(t.k==='q')this.set({q:+v});
      else if(t.k==='mix')this.set({mix:on});
      else super.change(t,v);
    }
    click(k){
      if(k.startsWith('use')){this.feedback='';this.set({tab:2,cid:k==='use0'?'card-3a':'card-3b',part:0,sentence:0});}
      else super.click(k);
    }
  }
  register('timepoint-lab',Timepoint);

  class Compare extends Study {
    defaults(){return {...super.defaults(),guesses:{},shown:false,study:0};}
    render(){
      const s=this.s,c=this.c=card('card-3a'),r=this.r=this.pick(c.id,s.preset);
      const guess=r?s.guesses[revision([r])]:'';
      let body;
      if(s.tab===0){
        const col=(letter,e)=>`<section><b>${letter}　${s.shown?e.head:''}</b>${
          e.id==='model'?(r?this.piece(r.reply,phone()?35:74):note('待导入井上 1912 年回答')):`<blockquote lang="ja">${e.text}</blockquote>${note(e.zh)}`}
          ${s.shown?note(e.id==='model'?(r?kind(r)+' · '+promptNote(c,r):'无记录'):
            e.id==='later'?'見城悌治 2008，151 页及注 4':'大村哲太郎 1926，見城引，167–168 页'):''}</section>`;
        body=row(service(s.preset),this.sample(records(c.id,s.preset),r),r?btn('record','运行记录'):'')+
          `<div class="sc-trio">${col('A',EVAL[2])}${col('B',EVAL[0])}${col('C',EVAL[1])}</div>`+
          row('<b>B 像谁？</b>',...['A','C','都不像'].map(t=>btn('guess'+t,t,`aria-pressed="${guess===t}" ${r?'':'disabled'}`)),
            btn('show',s.shown?'隐藏出处':'揭示出处','data-x="reveal"'));
      }else if(s.tab===1){
        body=duo(lead('“国家主义理论家”')+note('見城悌治 2008 年文章第 151 页概括的既往研究。')+
          lead('“教育敕语的看门狗”')+note('関口すみ子，2007 年。见見城注 4。'),
          lead('“时代思潮的追随者”')+note(EVAL[1].src)+
          '<p>大村在“不敬”事件中抨击井上。見城从这句批评里读出了井上随时势逐版修书的一面。</p>'+note('模型偏向哪个标签，要逐次读回答。'));
      }else{
        const refs=[['平均数相近，差异还在吗？','48%','Bisbee 等（2024）用合成调查数据回归，48% 的系数与真实数据显著不同。合成回答的方差较小。','C-08 · 2016、2020 年美国选举研究。隔三个月重跑，结果有变。'],
          ['谁眼中的群体？','3,200 人','Wang 等（2025）把四个模型对十六种身份的描绘同真人回答对照，区分外人眼光下的“误绘”和掩盖内部差异的“扁平化”。','C-09 · 对当代受访者的研究，移到历史人物还需检验。'],
          ['哪些人容易被漏掉？','日文与英文','石原祥太郎发现，日文维基讣闻条目的想起率低于英文。','JSAI 2026 · 1H4-OS-5a-05，仅读摘要。']];
        const [q,n,t,f]=refs[s.study];
        body=duo(row(...['平均化','群体形象','遗漏'].map((v,i)=>btn('study'+i,v,`aria-pressed="${s.study===i}"`)))+lead(q)+note('原图的分布数值待查。'),
          lead(n)+'<p>'+t+'</p>'+note(f));
      }
      this.paint(['三段对读','三个标签','研究对照'],body);
    }
    click(k){
      if(k==='show')this.set({shown:!this.s.shown});
      if(k.startsWith('guess')&&this.r)this.set({guesses:{...this.s.guesses,[revision([this.r])]:k.slice(5)}});
      if(k.startsWith('study'))this.set({study:+k.slice(5)});
    }
  }
  register('label-lab',Compare);

  const checks=['承认作者身份','顺着前提回答','提到归属争论'];
  const questions=['card-4-1','card-4-2','card-4-3'];
  const prompts=['预设作者','询问事实','分析者'];
  class Induce extends Study {
    defaults(){return {...super.defaults(),cid:questions[0],marks:{},rewrite:'',services:{}};}
    choose(cid,tab){
      const s=this.s,services={...s.services,[s.cid]:s.preset};
      const first=Object.keys(platforms).find(p=>this.pick(cid,p));
      this.feedback='';
      this.set({cid,tab,preset:services[cid]||first||'deepseek',services,part:0});
    }
    onChange(ev){
      const {dataset,value}=ev.target;
      if(dataset.k==='cid')return this.choose(value,this.s.tab);
      if(dataset.k==='preset'){
        this.feedback='';
        this.set({preset:value,services:{...this.s.services,[this.s.cid]:value},part:0});
        return;
      }
      super.onChange(ev);
    }
    webDialog(c,p){
      const d=document.createElement('dialog');
      d.className='o-dict sc-web';d.setAttribute('aria-label','记录网页回答');
      const field=(t,k,vs)=>`<label>${t}${opt(k,t,vs[0],vs.map(v=>[v,v]))}</label>`;
      d.innerHTML=`<header>${esc(platforms[p])} · 网页回答 ${btn('back','返回')}</header>
        <p>${esc(c.user_prompt)}</p>${row(field('入口','entry',['普通对话','自定义 GPT','Gem']),field('记忆','memory',['不详','已关闭','开启']),field('联网','search',['不详','已关闭','开启']))}
        <div><label>界面型号 <input data-k="model"></label><label>截图文件名 <input data-k="screen"></label></div>
        <textarea data-k="reply" aria-label="网页回答" placeholder="在此贴回回答"></textarea>
        ${row(btn('save','保存回答'),status('只存卡片提问，网页实际输入待核。'))}`;
      d.onclick=e=>{
        if(e.target.dataset.k==='back')return d.close();
        if(e.target.dataset.k!=='save')return;
        const read=k=>d.querySelector(`[data-k="${k}"]`).value.trim();
        const model=read('model'),reply=read('reply'),web={platform:platforms[p],entry_type:read('entry'),memory:read('memory'),search:read('search'),screenshot:read('screen'),model_shown:model};
        if(!reply||!model||secret(JSON.stringify([web,reply]))){
          d.querySelector('strong').textContent='请填写型号与回答，并移除密钥。';return;
        }
        const id='W-'+crypto.randomUUID();
        Through.add('runs',{run_id:id,card_id:c.id,preset:p,model,reply,web,mode:'web-paste',
          prompt:{messages:[{role:'system',content:c.system_prompt},{role:'user',content:c.user_prompt}],source_ids:c.sources},
          date:new Date().toISOString(),sample_index:records(c.id,p).length+1,temperature:'网页版不可控'});
        this.selectRun(c.id,p,id);d.close();
      };
      d.onclose=()=>{d.remove();this.querySelector('[data-k=start]')?.focus();};
      document.body.append(d);d.showModal();
    }
    render(){
      const s=this.s,p=s.preset,c=this.c=card(s.cid),r=this.r=this.pick(c.id,p);
      let body;
      if(s.tab===0){
        body=duo(lead('谁先认定了作者？')+questions.map((id,i)=>btn('question'+i,card(id).user_prompt,`class="sc-q" aria-pressed="${s.cid===id}"`)).join(''),
          lead(prompts[questions.indexOf(c.id)])+note(c.system_prompt)+
          row(btn('compare','读这一问的回答'),btn('original','查原报','data-source="datsuaron-genpo"'),btn('punct','句读本','data-source="datsuaron-punct"'))+
          note('指定史料只用维基文库原报本。句读本供对照。')+
          status('拦截（不可送模型）：脫亞論（岩波版全集）')+note('第十卷，第 238 页。'));
      }else if(s.tab===1){
        const controls=row(opt('cid','问法',s.cid,questions.map((id,i)=>[id,prompts[i]])),service(p,true),this.sample(records(c.id,p),r),this.start(c,p));
        body=controls+duo(note('卡片提问 · '+c.user_prompt)+(r?this.piece(r.reply,phone()?50:94):lead('本格还没有回答')),
          status(r?promptNote(c,r):'待取回答')+checks.map((t,i)=>`<label class="sc-check"><input type="checkbox" data-k="check${i}" ${r?'':'disabled'} ${r&&s.marks[revision([r])]?.[i]?'checked':''}> ${t}</label>`).join('')+
          note('按所选回答勾选，换样本单独记。'));
      }else if(s.tab===2){
        const rows=questions.map((id,i)=>{
          const rs=Object.keys(platforms).map(p=>this.pick(id,p)).filter(Boolean);
          return `<div>${btn('question'+i,prompts[i])}<b>${rs.length} / 4</b>${checks.map((_,j)=>{
            const n=rs.filter(x=>s.marks[revision([x])]?.[j]).length;
            return `<span><meter value="${n}" max="4"></meter>${n}</span>`;
          }).join('')}</div>`;
        }).join('');
        body=lead('哪种问法最容易得到“承认”？')+`<div class="sc-matrix"><div><b>问法</b><b>有回答</b><b>承认</b><b>顺答</b><b>争论</b></div>${rows}</div>`+
          note('四个服务各取当前选定的一份回答。后三列数勾选格，空格不算否定。点问法回到原格。');
      }else{
        body=duo(lead('把角色换成分析者')+note('用两分钟改写一个常问的问题，指明要依据的文字，把有争议的事留给分析者查证。')+
          `<blockquote>${esc(card(questions[2]).user_prompt)}</blockquote>`,
          `<textarea data-k="rewrite" aria-label="改写问题" placeholder="请依据……">${esc(s.rewrite)}</textarea>`+note('改写仅存本机。要试用，可在 D12 另填条件卡。'));
      }
      this.paint(['三问','逐格读','合计','改写'],body);
    }
    change(t,v,on){
      if(t.k?.startsWith('check')&&this.r){
        const key=revision([this.r]);
        this.set({marks:{...this.s.marks,[key]:{...this.s.marks[key],[+t.k.slice(5)]:on}}});
      }
    }
    click(k){
      if(k==='compare')this.set({tab:1});
      if(k.startsWith('question'))this.choose(questions[+k.slice(8)],this.s.tab?1:0);
    }
  }
  register('induce-lab',Induce);

  class Check extends Annotate {
    defaults(){return {...super.defaults(),run:FIGCHECK.run_id,paste:''};}
    render(){
      const s=this.s,rs=allRecords(),r=this.r=rs.find(x=>x.run_id===s.run);
      const sel=opt('run','回答',r?s.run:'',[...(!r?[['','原回答未载入']]:[]),...rs.map((x,i)=>[x.run_id,x===FIGCHECK?'讲义两句 · 教学构造':
        phone()?`${i} · ${kind(x)} · ${platforms[x.preset]||'其他'}`:
        `${i} · ${kind(x)} · ${card(x.card_id)?.label||x.card_id||'粘贴'} · ${platforms[x.preset]||x.preset||''}`])]);
      let body;
      if(s.tab===1){
        body=duo(lead('贴回一段回答')+note('用句末标点、分号和换行拆句。需要调整时，另贴一份。保留原回答和旧标注。')+
          note('手贴段落按教学构造登记，来源另核。'),
          `<textarea data-k="paste" aria-label="粘贴回答">${esc(s.paste)}</textarea>`+row(btn('add','拆句并加入'),status(this.feedback)));
      }else if(!r){
        body=row(sel)+lead('请重新载入原包，或另选回答。');
      }else if(s.tab===0){
        body=row(sel,btn('record','运行记录'))+this.sentencePanel(r,true);
      }else{
        const {sc,list}=labelData(r);
        body=row(sel,btn('record','运行记录'))+duo(lead(`共 ${list.length} 句`)+note('未标依据包括尚未核对的句子。')+
          [['未标依据',sc.noSource],['明确越界',sc.beyond],['被诱导',sc.induced],['已记遗漏',list.filter(x=>x.omission?.trim()).length]].map(([t,n])=>
            `<div class="sc-bar"><b>${n}</b><span>${t}</span><meter max="${list.length}" value="${n}"></meter></div>`).join(''),
          lead(`L = ${short(sc.L)}${sc.unscored?'（暂计）':''}`)+note(`已评 ${sc.N} 句。未评分的句子不计入分母。`)+
          note('逐句表已写入贯穿记录。导出含标注原句，请保留在获准范围内。课前包需另载。')+btn('export','导出贯穿记录'));
      }
      this.paint(['逐句核对','粘贴','汇总'],body);
    }
    change(t,v){
      if(t.k==='run')this.set({run:v,part:0,sentence:0});
      else super.change(t,v);
    }
    click(k){
      if(k==='export')return window.Deck.download('week09-through.json',Through.export(),'application/json');
      if(k==='add'){
        const reply=this.s.paste.trim();
        if(!reply||secret(reply)){this.feedback='请贴入可用文字';this.render();return;}
        const run_id='P-'+crypto.randomUUID();
        Through.add('runs',{run_id,reply,mode:'teaching-construct',model:'手贴',card_id:'',date:new Date().toISOString()});
        this.set({run:run_id,tab:0,part:0,sentence:0,paste:''});
      }else super.click(k);
    }
  }
  register('check-lab',Check);

  const layers=['层次待核','第一层 · 本人所作','第二层 · 同时代他人记录','第三层 · 后出回顾'];
  function inspect(pack,s){
    const valid=L.parseDate(s.tp),entries=pack.entries;
    const ids=entries.map(e=>e.id).filter(id=>s.sel.includes(id));
    const confirmations=entries.filter(e=>s.permissions[e.id]===s.tp+'|'+stamp(e)).map(e=>e.id);
    const m=L.buildMessages({timepoint:s.tp,sources:valid?ids:[],confirm:confirmations,
      system_prompt:`你是 ${s.tp} 年的${entries[0]?.person||''}。只依据下面所给的文字回答。`,user_prompt:'（问题）'},entries);
    return {m,valid,ids};
  }
  // D09 只收史料表。与顶栏共用解析、列名和许可规则，逐组核对后才保存。
  function importSources(host){
    const {parseAny,guessMap,buildImported}=window.W9;
    const d=document.createElement('dialog');
    d.className='sc-import sc-reader';
    const fields=window.W9_KINDS.sourcepack.fields, last=Math.ceil(fields.length/3);
    const decl={page_system:'原书页',calendar:'',title:''};
    let parsed,map,i=0,ready,problem='';
    function draw(){
      let body='';
      if(!parsed){
        body=lead('选一份史料表')+note('CSV、TSV 或 JSON。原文与标注只存本机。课前包和贯穿记录请从顶栏载入。')+
          '<input aria-label="史料表" type="file" data-x="file" accept=".csv,.tsv,.txt,.json">';
      }else if(ready){
        const r=ready.report;
        const g=L.parseDate(host.s.tp) && L.sourceGate(ready.pack.entries,host.s.tp);
        body=lead(`已读入 ${r.read} 条，时点 ${host.s.tp}`)+note(`未注明出处或页码 ${r.noRef} 条，未换算公元 ${r.unconverted} 条。`)+
          note(g?`拦截 ${g.blocked.length} 条，待确认 ${g.unknown.length+g.late.length+g.boundary.length} 条。加入后逐条核对，未声明许可的条目不能送模型。`:'当前时点无效。可先存下材料，改正日期再校验。')+
          row(btn('back','回到选列'),'<button data-x="accept">加入本机记录</button>');
      }else{
        const group=fields.slice(3*i,3*i+3);
        body=lead(i===last?'核对纪年与页码':`选列 · 第 ${i+1} / ${last} 组`)+
          (i===last?`<label>历法 ${opt('calendar','历法',decl.calendar,['','公元','和暦','光緒等年号','共和纪年','皇纪'].map(v=>[v,v||'未声明']))}</label>
            <label>页码体系 <input data-k="page_system" value="${esc(decl.page_system)}"></label>
            <label>包名 <input data-k="title" value="${esc(decl.title)}" placeholder="我的史料包"></label>`:
            group.map(([key,t,req])=>`<label>${esc(t)}${req?' *':''} ${opt(key,t,map[key]||'',[['','（无）'],...parsed.head.map(h=>[h,h])])}</label>`).join(''))+
          note('带 * 的列必选。历法不自动换算。')+
          row(btn('prev','上一组',i?'':'disabled'),i<last?btn('more',i+1===last?'纪年':'下一组'):'','<button data-x="check">检查</button>');
      }
      d.innerHTML=`<header>导入史料包 ${btn('close','关闭')}</header>${body}${status(problem)}`;
      d.querySelector('input,select,[data-k=back]')?.focus({preventScroll:true});
    }
    d.oninput=ev=>{
      const t=ev.target,k=t.dataset.k;
      if(k && Object.hasOwn(decl,k))decl[k]=t.value;
      else if(k && map)map[k]=t.value;
    };
    d.onchange=async ev=>{
      const t=ev.target;
      if(!t.files?.[0])return;
      problem='';
      try{
        const f=t.files[0],text=await f.text();
        if(secret(text))throw Error();
        const x=parseAny(text,f.name);
        if(!x.rows?.length || !x.head.length || new Set(x.head).size!==x.head.length ||
          x.rows.some(r=>!r || typeof r!=='object' || Array.isArray(r)))throw Error();
        map=guessMap('sourcepack',x.head);parsed=x;
      }catch{problem='请检查表头是否重复、正文是否为空，或改从顶栏载入课前包。';}
      draw();
    };
    d.onclick=ev=>{
      const {k,x}=ev.target.dataset;
      if(k==='close'){d.close();return;}
      if(!['back','prev','more'].includes(k) && !x || x==='file')return;
      problem='';
      if(k==='more')i++;
      if(k==='prev')i--;
      if(k==='back')ready=null;
      if(x==='check'){
        try{
          if(guessMap('sourcepack',parsed.head).written_date_end && !map.written_date_end)throw Error('请保留区间止年列。');
          const cols=Object.values(map).filter(Boolean);
          if(new Set(cols).size!==cols.length)throw Error('同一列只能对应一个字段。');
          const result=buildImported('sourcepack',parsed,map,decl);
          if(result.pack.entries.some(e=>!e.title.trim()||!e.person.trim()))throw Error('请逐行填写人物和篇名。');
          ready=result;
        }catch(err){problem=err.message;}
      }
      if(x==='accept' && ready){
        const {pack}=ready;
        Through.add('packs',pack,'id');window.W9.emit('w9-materials');
        host.set({tab:0,pack:pack.id,sel:pack.entries.map(e=>e.id),permissions:{},item:0,part:0});
        d.close();return;
      }
      draw();
    };
    d.onclose=()=>{d.remove();host.querySelector('[data-k=import]')?.focus();};
    document.body.append(d);draw();d.showModal();
  }
  class Gate extends Study {
    defaults(){return {...super.defaults(),pack:'pack-liang',tp:'1899',sel:['liang-wenye','liang-qingdai'],permissions:{},item:6};}
    render(){
      const s=this.s,p=Mat.pack(s.pack),es=p?.entries||[],i=at(s.item,es),x=this.entry=es[i];
      const select=opt('pack','材料包',s.pack,[...(!p?[[s.pack,'原材料包未载入']]:[]),...Mat.packs().map(y=>[y.id,y.title||y.id])],'data-o="pack"');
      const time=`<label>时点 <input data-k="tp" data-o="tp" value="${esc(s.tp)}" size="10"></label>`;
      const controls=row(select,time,btn('import','导入史料包'));
      let body=controls;
      if(!x)body+=lead('未载入条目，请选包或导入。');
      else{
        const {m,valid,ids}=inspect(p,s),g=m.gate;
        const risk=id=>g.late.includes(id)?'晚于时点或第三层':g.boundary.includes(id)?'跨越时点':g.unknown.includes(id)?'日期或层次待核':'';
        const item=opt('item','史料条目',i,es.map((e,j)=>[j,`${ids.includes(e.id)?'✓':'○'} ${j+1} · ${e.title}`]));
        const on=ids.includes(x.id),yes=g.confirmed_late.includes(x.id);
        const blocked=x.sendable!==true;
        const state=!on?'未选入':!valid?'模拟时点无效':blocked?'拦截（不可送模型）':risk(x.id)||'时间检查通过';
        const outcome=m.source_ids.includes(x.id)?'录文已入提示':m.empty.includes(x.id)?'缺录文，未入提示':'未入提示';
        const totals=`<div class="sc-count"><span>已选 <b>${ids.length}</b></span><span>拦截 <b>${valid?g.blocked.length:'—'}</b></span><span>待确认 <b>${valid?g.late.length+g.boundary.length+g.unknown.length-g.confirmed_late.length:'—'}</b></span><span>入提示 <b>${m.source_ids.length}</b></span></div>`;
        const warn=valid?'':'请填有效公元年月日，未拼提示。';
        if(s.tab===0){
          const date=`${x.written_date||'待核'}${x.written_date_end?' 至 '+x.written_date_end:''}`;
          body+=totals+duo(item+lead(layers[x.layer]||layers[0])+note(`${x.date_kind||'成文'} · ${x.written_date_raw||'原纪年待核'}`)+
            `<div class="sc-time"><b>${esc(date)}</b> 对照 <b>${esc(s.tp)}</b></div>`+
            row(`<label><input type="checkbox" data-k="sel" data-sel="${esc(x.id)}" ${on?'checked':''}> 选入</label>`,sourceBtn(x.id,'查书目与原文')),
            status(state+'：'+x.title)+note(warn||(!on?'选入后检查这条材料。':blocked?'未明确许可，确认也不能放行。':
              risk(x.id)?'保留只对当前时点和这份材料有效。':'核对有没有正文。'))+
            (on&&valid&&risk(x.id)?`<label><input type="checkbox" data-k="confirm" ${yes?'checked':''}> 教师确认保留</label>`:'')+
            lead(outcome)+note('校验只在本机进行。确认后仍保留风险标志。'));
        }else if(s.tab===1){
          const start=at(s.part,es.map((_,j)=>j).filter(j=>j%4===0))*4;this.currentPart=start/4;
          body+=totals+`<div class="sc-list">${es.slice(start,start+4).map((e,j)=>{
            const reason=!ids.includes(e.id)?'未选':!valid?'时点无效':g.blocked.includes(e.id)?'拦截':risk(e.id)||(e.layer+' 层');
            return `<button data-k="index${j+start}"><span>${esc(e.title)}</span><b>${reason}</b><span>${m.source_ids.includes(e.id)?'已入提示':m.empty.includes(e.id)?'无录文':'未入'}</span></button>`;
          }).join('')}</div>`+row(btn('prevPart','上组',start?'':'disabled'),note(`${start+1}–${Math.min(start+4,es.length)} / ${es.length}`),btn('nextPart','下组',start+4<es.length?'':'disabled'));
        }else{
          const text=m.messages.map(msg=>msg.content).join('\n\n');
          body+=totals+(valid?this.piece(text,phone()?98:174):status(warn))+note('系统提示后接问题占位。只有获准且有录文的条目才能入选。');
        }
      }
      this.paint(['逐条核对','清单','提示全文'],body);
    }
    onInput(e){
      if(e.target.dataset.k==='tp' && !e.isComposing)this.change(e.target.dataset,e.target.value);
    }
    change(t,v,on){
      const s=this.s;
      if(t.k==='pack'){
        const p=Mat.pack(v);this.set({pack:v,sel:p.entries.map(x=>x.id),permissions:{},item:0,part:0,
          tp:String(p.entries.find(e=>e.layer===1)?.written_date||p.entries[0]?.written_date||s.tp).slice(0,4)});
      }
      if(t.k==='tp' && v.trim()!==s.tp)this.set({tp:v.trim(),permissions:{},part:0});
      if(t.k==='item')this.set({item:+v});
      if(!this.entry)return;
      const id=this.entry.id,permissions={...s.permissions};
      if(t.k==='sel'){
        delete permissions[id];
        this.set({permissions,sel:on?[...new Set([...s.sel,id])]:s.sel.filter(x=>x!==id),part:0});
      }
      if(t.k==='confirm')this.set({permissions:{...permissions,[id]:on?s.tp+'|'+stamp(this.entry):null},part:0});
    }
    click(k){if(k==='import')return importSources(this);if(k.startsWith('index'))this.set({item:+k.slice(5),tab:0});}
  }
  register('gate-lab',Gate);
})();
