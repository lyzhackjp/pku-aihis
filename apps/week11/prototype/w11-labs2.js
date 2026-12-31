/* 第十一周 D10–D14　修改与文风。候选，未经教师确认。 */
(()=>{
  'use strict';
  const {esc:h,register,download}=window.Deck,W=window.W11,{Mat:M,Through:T,L}=W;
  const {RunLab,button:b,select:sel,row,note,pair,title,num,pages,paper,textBox,model,info,labels,short}=W.writing;
  const X=window.RevisionTools,U=window.WritingTools,S=window.W11_STATIC,V=window.W11_STATIC2;
  const EX=window.W11_EXAMPLES,P=window.W11_PUBLIC,clone=structuredClone;
  const narrow=()=>matchMedia('(max-width:760px)').matches;
  const field=(k,t,v)=>'<label>'+t+'<input data-k="'+k+'" value="'+h(v||'')+'"></label>';
  const options=(k,t,v,items)=>sel(k,t,v,items.map((a,i)=>[i,a]));
  const choose=(k,t,v,items)=>sel(k,t,v,items.map(a=>[a,a]));
  const intents=S.iterater.map(([x,y])=>[x,y]),zh=Object.fromEntries(intents);
  const intent=r=>sel('intent','意图',r.intention||'',[['','未标意图'],...intents]);
  const decision=r=>sel('decision','处理',r.decision||'',[['','未处理'],['accept','采纳'],['reject','拒绝'],['modify','修改后采纳']]);
  const pos=(rs,k='pos',v=0)=>options(k,'第几处',num(v,rs.length),rs.map((_,i)=>'第 '+(i+1)+' / '+rs.length+' 处'));
  const status=t=>t?'<small role="status">'+h(t)+'</small>':'';
  const change=(s,a,c,limit=60)=>pair('<small>改前</small>'+paper(s,'before',a||'〔无〕',limit),
    '<small>改后</small>'+paper(s,'after',c||'〔无〕',limit));
  const ratio=(a,n)=>n?a+' / '+n+'　'+W.pct(a/n):'—（无分母）';
  const summary=t=>row('<b>模型直接采纳　'+ratio(t.adopted,t.model)+'</b><b>意思改变　'+ratio(t.changed,t.units)+'</b>');
  const defs=[['意图','修改意图说明改动的目的。删去限定语，也可能改变原句的意思。',4],
    ['账本','文风账本保留成对的例句和适用范围。认可某段改法，只能用作例子。',5],
    ['域','域代码把显示文字与来源联系起来。修订后仍要在 Word 中验证。',6]];
  labels.push('这处改动改变了判断吗？','润色改掉了什么？','这条偏好能用在哪儿？','谁提出了这处修改？','告密究竟改变了什么？');
  short.push('修改意图','文风的界线','文风账本 · 进阶','修订与理由','改三段 · 演示③');
  const hints=['3.1　看原标和理由能否对得上。','3.2　查限定、原词、归属和立场。','扩充乙二　把规则和例句分开。',
    '3.3　修订者显示名只供预填，提议者须另核。','3.4　只改网页预览。请在 Word 副本上修订并批注。'];
  const reset={before:0,after:0,context:0,sourcePart:0,section:0};
  class Workshop extends RunLab{
    connectedCallback(){this.classList.add('rev');super.connectedCallback();}
    defaults(){return {provider:'deepseek',sample:{},...this.init()};}
    footer(s){
      const i=+this.pid.slice(1)-10,j=defs.findIndex(([k])=>s.brief===k);
      return '<div class="wr-def">'+row(defs.map(([k],n)=>b('def:'+n,k,n===j)).join('')+b('lookup','词条 ↗'))+
        '<p>'+(j<0?hints[i]:defs[j][1])+'</p></div>'+b('records','备份');
    }
    open(mode,key){
      super.open(mode,key);
      if(mode==='word'){
        this.word=defs.find(([x])=>x===this.s.brief)?.[2]??(this.pid==='D12'?5:4);
        this.render();this.focus('back');
      }
    }
    render(){
      const active=this.contains(document.activeElement)?document.activeElement.dataset.k:null;
      super.render();
      if(active)this.focus(active);
    }
    onInput(e){
      const t=e.target;
      if(t.matches('textarea,input:not([type=file])'))this.edit?.(t.dataset.k,t.value);
    }
    onChange(e){
      if(e.target.matches('input[type=file]')&&e.target.dataset.k!=='restore'){
        const f=e.target.files[0];if(f)this.upload(e.target.dataset.k,f);return;
      }
      if(!e.target.matches('textarea,input:not([type=file])'))return super.onChange(e);
    }
    clickItem(k,i){
      const s=this.s;
      if(k==='def')this.set({brief:s.brief===defs[i][0]?'':defs[i][0]});
      else if(k==='lookup')this.open('word',k);
      else if(k==='go'){
        if(this.pid==='D11'&&i==='D12'){
          Object.assign(T.pageState(i),{tab:1,op:s.pos||0,...reset});
          this.set({},{redraw:false});
        }
        this.jump(i,'go:'+i);
      }
      else if(k==='card')this.set({card:!s.card,prompt:0});
      else if(k==='run')this.start(this.condition());
      else this.act?.(k,i);
    }
    change(k,v){
      const s=this.s;
      if(k==='sample')this.set({sample:{...s.sample,[this.condition()+'|'+s.provider]:v},replyPart:0});
      else if(['provider','cid'].includes(k))this.set({[k]:v,prompt:0,replyPart:0});
      else this.pick(k,v);
    }
    answer(head='',tail=''){
      const s=this.s,id=this.condition(),c=W.card(id),web=id==='W3a',p=web?s.web:s.provider;
      const rs=W.runsFor(id,p),r=rs.find(x=>x.run_id===s.sample[id+'|'+p])||rs[0];
      const top=row(head+(web?sel('web','平台',p,[['chatgpt','ChatGPT'],['gemini','Gemini']]):model(s))+
        (rs.length>1?sel(web?'webRun':'sample','回答',r.run_id,rs.map((x,i)=>[x.run_id,'第 '+(i+1)+' 答'])):'')+
        b('card',s.card?'回回答':'条件'));
      if(s.card){
        const gate=L.gate(c,M.entries());
        const inputs=c.materials.map(m=>m.label+(gate.sendable_ids.includes(m.entry_id)?'（可用）':'（缺件或受限）'));
        return top+title(h(id)+' · '+h(c.title))+paper(s,'prompt',inputs.join('、')+'\n'+c.user_template,112);
      }
      return top+(r?note(h(r.run_id))+(web?note(h([r.origin_mode==='teaching-construct'||r.mode==='teaching-construct'?'教学构造':'网页版',r.web?.model_shown||'型号未录',r.transcription||'录入待核'].join(' · '))):info(r))+paper(s,'replyPart',r.reply,narrow()?78:150):
        title('尚无回答')+note('可从工具载入本机回放。缺件时不能从样稿推断回答全文。'))+
        (web?note('网页版回答在工具中录入。'):row(this.runButton()+this.errorLine(id)))+tail;
    }
  }

  class Intent extends Workshop{
    init(){return {src:'fig10',by:'item',example:clone(EX['edits.fig10'].edits),pos:1,trial:{}};}
    rows(){
      const s=this.s;
      if(s.edits?.length&&s.editsFor==='fig10'){s.example=s.edits;s.edits=null;}
      if(s.src==='fig10')return s.example;
      return T.get().edits.map(r=>{
        const copy=s.trial[r.edit_id];
        return copy?.original===JSON.stringify(r)?copy.row:r;
      });
    }
    content(s,t){
      const es=this.rows(),r=es[num(s.pos,es.length)],a=X.stats(es,s.by);
      const select=row(sel('src','材料',s.src,[['fig10','图 10 · 教学构造'],['own','我的记录 · '+T.get().edits.length]])+
        (r&&t!==1?pos(es,'pos',s.pos):'')+(t===1?sel('by','计数',s.by,[['item','按条'],['chars','按字数']]):''));
      if(t===3){
        const [key,z,en,cn]=S.iterater[num(s.kind,S.iterater.length)];
        return row(options('kind','意图分类',s.kind||0,intents.map(x=>x[1])))+pair(title(h(z))+h(cn),title('ITERATER 表 4')+h(en))+
          note('Du 等，ACL 2022，论文 250。中译为教学转述。五类之外另收“其他”。删去限定、把加剧改成导致，都要查意思有没有改变。');
      }
      if(!r)return select+title('还没有修改记录')+row(b('go:D13','去 D13 读修订')+b('go:D14','去 D14 判两稿'));
      if(t===1){
        const bar=(label,v,total)=>'<div><small>'+label+'</small><strong>'+ratio(v,total)+'</strong><span><i style="width:'+(total?100*v/total:0)+'%"></i></span></div>';
        return select+'<div class="rv-meter">'+bar('直接采纳 ÷ 模型提议',a.adopted,a.model)+bar('意思改变 ÷ 全部修改',a.changed,a.units)+'</div>'+
          note(s.by==='chars'?'每处取删、增两段的较长字数作权重，含标点，最少为 1。':'按全部提议计算。修改后采纳和未处理都不计入直接采纳。')+
          note('意思改变达到一半，建议写“段落改写”。这是本课的提示。未标意图 '+es.filter(x=>!x.intention).length+' 处。');
      }
      if(t===2)return select+note(h([r.document,r.location||'练习第 '+r.para+' 段',r.proposer?.name].filter(Boolean).join(' · ')))+
        change(s,r.before,r.after,narrow()?54:108)+paper(s,'context',(r.reason||'尚无理由').replace('@fig-reg','图 5'),52);
      const flagged=r.intention==='meaning-changed'&&r.intention_shown&&r.intention!==r.intention_shown;
      return select+change(s,...X.fragment(r),48)+row('<span class="'+(flagged?'rv-alert':'')+'">原标 '+h(zh[r.intention_shown]||'—')+'</span>'+intent(r)+decision(r))+
        summary(a)+note((flagged?'原标与判断不同。':'')+(s.src==='own'?'试算只改本页副本。':'试着改变第 2 条的处理。')+(s.by==='chars'?'按字数加权。':'按条计。')+(a.suggestLabel==='段落改写'?'建议写“段落改写”。':''));
    }
    pick(k,v){
      const s=this.s,es=this.rows(),i=num(s.pos,es.length);
      if(k==='intent'||k==='decision'){
        const r={...es[i],[k==='intent'?'intention':k]:v||null};
        if(s.src==='own')s.trial[r.edit_id]={row:r,original:JSON.stringify(T.get().edits[i])};
        else s.example[i]=r;
        this.set({});
      }else this.set({...reset,[k]:['kind','pos'].includes(k)?+v:v,...(k==='src'?{pos:0}:{})});
    }
  }
  register('intent-lab',Intent);

  const examples=EX['style.toy'].pairs[0];
  function comparison(s){
    if(s.src==='own')return {original:s.own||'',revised:s.ownRev||'',from:'自填段落'};
    if(!s.src||s.src==='toy')return {...examples,from:'教学构造'};
    const j=s.src==='jia',id=j?'S1J':'S1',original=M.text(j?'jia-p3':'li2023-p152-153').replace(/〔原刊第\d+页〕/g,'');
    const rs=['deepseek','kimi'].flatMap(p=>W.runsFor(id,p));
    const r=rs.find(x=>x.run_id===s.run)||(!s.run?rs[0]:null);
    return {original,revised:s.paste||(r?X.body(r.reply):''),rs,id,run:r,
      from:s.paste?'粘贴稿':r?(r.origin_mode==='teaching-construct'||r.mode==='teaching-construct'?'教学构造 · ':'')+r.run_id:'缺润色稿'};
  }
  const ready=p=>p.original.trim()&&p.revised.trim();
  const tooLong=p=>[...p.original].length*[...p.revised].length>6000000;
  const bounds=(a,c)=>{
    const d=L.boundsCheck(a,c),diff=L.styleDiff(a,c,V.styleRules.filter(x=>x.rule_id==='R2'));
    return [d.lostHedges.reduce((n,x)=>n+x.before-x.after,0),d.lostQuotes.reduce((n,x)=>n+x.before-x.after,0),
      d.newGeneric.length,Math.max(0,diff.revised.counts.R2.n-diff.original.counts.R2.n)];
  };
  function context(s,p,o){
    if(!o)return change(s,p.original,p.revised,narrow()?58:120);
    const near=(text,i,v,k)=>{
      const a=[...text.slice(0,i)],c=[...text.slice(i+v.length)];
      const parts=U.chunks(v||'∅',32),j=num(s[k],parts.length);
      return '<p class="wr-copy">'+(a.length>10?'…':'')+h(a.slice(-10).join(''))+(j?'…':'')+
        '<mark>'+h(parts[j])+'</mark>'+(j<parts.length-1?'…':'')+h(c.slice(0,10).join(''))+(c.length>10?'…':'')+'</p>'+pages(k,j,parts.length);
    };
    return pair('<small>原段</small>'+near(p.original,o.left,o.a,'before'),'<small>润色稿</small>'+near(p.revised,o.right,o.b,'after'));
  }
  class Style extends Workshop{
    init(){return {src:'toy',own:'',ownRev:'',paste:'',run:'',cid:'S1',rules:clone(V.styleRules),off:{},marks:{},
      nr:{name:'',pattern:''},ex:{y3:{a:30,b:100000},y2:{a:40,b:100000},y:{a:1100,b:100000}}};}
    condition(){return this.s.cid;}
    content(s,t){
      if(t===5)return this.excess(s);
      if(t===4)return this.answer(sel('cid','任务',s.cid,[['S1','S1 润色'],['S2','S2 只列问题'],['S1J','S1J 练习甲']]),
        s.cid==='S2'?note('S2 只列问题，不进入逐字对读。'):row(b('useRun','用这一答对读')));
      const p=comparison(s);
      if(t===1){
        const src=row(sel('src','段落',s.src,[['toy','计数示例'],['li','刊本 152–153 页'],['jia','练习甲第 3 段'],['own','自填']])+b('read','对读 →'));
        if(s.src==='own')return src+pair(textBox('own','原段',s.own,'只存本机',3),textBox('ownRev','润色稿',s.ownRev,'填入改稿',3));
        if(s.src==='toy')return src+change(s,p.original,p.revised)+note('教学构造。试找新添的套语和强化词。');
        return src+row(p.rs.length?sel('run','润色回答',p.run?.run_id||'',[['','选回答'],...p.rs.map(r=>[r.run_id,r.run_id])]):'尚无 '+p.id+' 回答')+
          paper(s,'sourcePart',p.original||'缺原段，请载入本机材料包。',60)+textBox('paste','或粘贴润色正文，优先于回放',s.paste,'切换回答时清空此栏',2)+
          note(s.src==='li'?'李原榛，2023 年《日本文论》，印 152–153 页。对照“之虞”和“之嫌”。':'核对引号中的“於”“發”“與”“關”等字。');
      }
      if(!ready(p))return title(!p.original.trim()?'缺原段':'缺润色稿')+row(b('to:1','选段或自填')+b('to:4','看回答'));
      if(t===2){
        const d=L.boundsCheck(p.original,p.revised),i=num(s.bound,4),v=V.bounds[i];
        const hits=[...d.lostHedges,...d.newGeneric,...d.lostQuotes].map(q=>(q.word||'“'+q.term+'”')+' '+q.before+' → '+q.after);
        return row(options('bound','界线',i,V.bounds.map(x=>x[0]))+b('to:0','回原句'))+title(h(v[1]))+note(h(v[2]))+
          title('限定语、归属或引号用词的变化')+paper(s,'context',hits.join('　')||'未检出这些变化。',88)+note('规则只提示可疑处。改了立场没有，须逐句核对。');
      }
      if(t===3)return this.count(s,p);
      if(tooLong(p))return title('请在选段中截取较短的两段文字。')+row(b('to:1','回选段'));
      const changes=X.differences(p.original,p.revised),i=num(s.pos,changes.length),o=changes[i];
      const marked=Object.values(s.marks).filter(Boolean);
      const count=k=>marked.filter(x=>x===k).length;
      return row('<b>'+h(p.from)+'</b>'+(o?pos(changes,'pos',i):'没有差异')+b('whole',s.whole?'看改动':'看全段'))+
        context(s,p,s.whole?null:o)+(o?row(sel('mark','这处改动',s.marks[i]||'',[['','还未判断'],['ok','只改文风'],['meaning','改了意思'],['source','碰了原文'],['stance','替我选立场']])+
        b('go:D12','去建账 ↗'))+note('已判 '+marked.length+' 处。意思 '+count('meaning')+'，原文 '+count('source')+'，立场 '+count('stance')+'。∅ 表示此处无字。'):'');
    }
    count(s,p){
      if(s.adding)return title('新增词表')+field('name','现象',s.nr.name)+field('pattern','词语，多个用 | 分隔',s.nr.pattern)+
        row(b('add','加入')+b('cancel','取消')+status(this.message));
      const i=num(s.rule,s.rules.length),r=s.rules[i],k=r.rule_id,on=!s.off[k];
      const d=L.styleDiff(p.original,p.revised,[r]);
      const value=(m,z)=>{const c=m.counts[k];return note(z+' · '+m.chars+' 字')+title(!on?'未计':c.n+' 次')+
        (on?note(c.per100==null?'无可计字数':'每百字 '+c.per100.toFixed(2)):'');};
      return row(options('rule','现象',i,s.rules.map(x=>x.name))+b('toggle',on?'停用':'启用')+b('new','加词表'))+
        pair(value(d.original,'原段'),value(d.revised,'润色稿'))+
        title(on&&d.original.chars&&d.revised.chars?'每百字的差　'+(d.delta[k]>0?'+':'')+d.delta[k].toFixed(2):'差值待算')+
        paper(s,'section',r.kind==='regex'?'按句查三个以上的“的”。':'词表　'+r.pattern,62)+note('次数 ÷ 字数 × 100。字数计文字和数字。');
    }
    excess(s){
      const v=X.excess(s.ex),i=num(s.year,3),key=['y3','y2','y'][i],o=s.ex[key];
      return row(options('year','年份',i,['2021','2022','2024'])+b('calc','计算'))+
        row([ ['a','含词篇数'],['b','总篇数'] ].map(([k,z])=>'<label>'+z+'<input type="number" min="0" data-k="'+k+'" value="'+h(String(o[k]))+'"></label>').join(''))+
        '<div class="rv-result">'+(s.dirty?title('改数后请点计算。'):!v?title('篇数须为非负整数，总篇数须大于零且不少于含词篇数。'):
        note('2021、2022、2024 的 p 依次为 '+[v.pm3,v.pm2,v.p].map(x=>x.toPrecision(4)).join('、'))+
        pair(title('预期 q　'+v.q.toPrecision(4))+note(v.maxActive?'按前两年增幅外推两年。':'增幅取零，沿用 2022 年水平。'),
          title('超额比 r　'+v.r.toFixed(2))+note('超额 δ　'+v.delta.toPrecision(4))))+'</div>'+
        note('p＝(含词篇数＋1) ÷ (总篇数＋1)。q＝p₂₂＋2 × max(p₂₂ − p₂₁, 0)。δ＝p₂₄ − q。r＝p₂₄ ÷ q。Kobak 等，2025。数字为教学构造。');
    }
    pick(k,v){
      const s=this.s;
      if(k==='src'||k==='run')this.set({...reset,run:'',paste:'',marks:{},pos:0,[k]:v});
      else if(k==='mark')this.set({marks:{...s.marks,[s.pos||0]:v}});
      else this.set({...reset,[k]:+v});
    }
    edit(k,v){
      const s=this.s;
      if(k==='a'||k==='b'){
        s.ex[['y3','y2','y'][s.year||0]][k]=v;
        this.set({dirty:true},{redraw:false});
        this.querySelector('.rv-result').innerHTML=title('改数后请点计算。');
      }else if(k==='name'||k==='pattern')this.set({nr:{...s.nr,[k]:v}},{redraw:false});
      else this.set({[k]:v,marks:{},pos:0,...reset},{redraw:false});
    }
    act(k){
      const s=this.s;
      if(k==='read')this.set({tab:0,whole:false});
      if(k==='whole')this.set({whole:!s.whole,...reset});
      if(k==='calc')this.set({dirty:false});
      if(k==='toggle'){const id=s.rules[s.rule||0].rule_id;this.set({off:{...s.off,[id]:!s.off[id]}});}
      if(k==='new'||k==='cancel'){this.message='';this.set({adding:k==='new'});}
      if(k==='add'){
        const pattern=[...new Set(s.nr.pattern.split('|').map(t=>t.trim()).filter(Boolean))].join('|');
        if(!s.nr.name.trim()||!pattern){this.message='请写名称和词语';this.render();return;}
        const rule=s.rules.length;
        this.set({rule,rules:[...s.rules,{name:s.nr.name,rule_id:'U'+rule,kind:'wordlist',pattern}],nr:{name:'',pattern:''},adding:false,section:0});
      }
      if(k==='useRun'){
        const rs=W.runsFor(s.cid,s.provider),r=rs.find(x=>x.run_id===s.sample[s.cid+'|'+s.provider])||rs[0];
        if(r)this.set({...reset,src:s.cid==='S1J'?'jia':'li',run:r.run_id,marks:{},pos:0,paste:'',tab:0,whole:false});
        else W.toast('尚无回答。请先选段或自填。');
      }
    }
  }
  register('style-lab',Style);

  const states=['归纳认可','直接要求','原段认可','候选'];
  const fields=[['preference','偏好'],['before','改前'],['after','改后'],['reason','理由'],['source','来源与确认'],['scope','适用范围']];
  const samples=[...P.ledger.entries,...EX['ledger.jia2'].entries.filter(x=>x.status!=='候选')];
  class Ledger extends Workshop{
    init(){return {pick:{},filter:'',entry:'L-019',cid:'S3',form:null};}
    condition(){return this.s.cid;}
    all(){return [...samples,...T.get().ledger];}
    selected(){return this.all().filter(r=>this.s.pick[r.entry_id]&&L.ledgerSnippet([r]));}
    current(){
      const s=this.s,rs=this.all().filter(r=>!s.filter||r.status===s.filter);
      return {rs,r:rs.find(x=>x.entry_id===s.entry)||rs[0]};
    }
    content(s,t){
      const {rs,r}=this.current(),f=s.form;
      if(t===0){
        const head=row(choose('filter','筛选',s.filter||'全部',['全部',...states])+
          (r?sel('entry','条目',r.entry_id,rs.map(x=>[x.entry_id,x.entry_id])):'')+'共 '+rs.length+' 条');
        if(!r)return head+title('没有这类条目')+row(b('to:1','从改动建一条'));
        const [field,label]=fields[num(s.col,fields.length)],id=r.entry_id;
        return head+row('<b>'+h(r.status)+'</b>'+options('col','栏目',s.col||0,fields.map(x=>x[1]))+b('pick',s.pick[id]?'移出提示':'附入提示',!!s.pick[id],L.ledgerSnippet([r])?'':'disabled'))+
          title(h(label)+' · '+(samples.includes(r)?(id.startsWith('L-')?'课程样板':'教学构造'):'我的条目'))+
          paper(s,'section',[r[field]||'此栏未填',...(field==='source'?[r.status_note]:[])].filter(Boolean).join('\n'),105)+
          note('归纳认可、直接要求可附偏好。原段认可只附例句。候选不能附入。')+row(b('to:3','查看已选 '+this.selected().length+' 条'));
      }
      if(t===1){
        const p=comparison(T.pageState('D11')),ops=X.differences(p.original,p.revised);
        const i=num(s.op,ops.length);
        return row(b('go:D11','回 D11 ↗')+(ops.length?pos(ops,'op',i):'')+h(p.from))+
          (ops.length?context(s,p,ops[i]):note(!ready(p)?'缺原段或润色稿。':tooLong(p)?'请在 D11 截取短段。':'两段相同。'))+
          row((ops.length?b('build','从此处建条目'):'')+b('blank','空白条目'))+note('新条目默认候选，只有账本主人可以决定状态。');
      }
      if(t===2){
        if(!f)return title('从一处差异开始')+row(b('to:1','选段')+b('blank','新建空白条目'));
        const [k,z]=fields[num(s.editCol,fields.length)];
        return row(options('editCol','填写栏目',s.editCol||0,fields.map(([k,t])=>t+(f[k]?' ✓':'')))+choose('state','状态',f.status,states))+
          textBox('value',z,f[k]||'','切换栏目保留填写',4)+row(b('store','存入账本')+b('cancel','取消')+status(this.message))+
          note('原段认可须附例句。偏好、前后例、理由、来源、范围与状态合为七栏。');
      }
      if(t===3){
        const picked=this.selected(),snippet=L.ledgerSnippet(picked);
        return row('<b>已选 '+picked.length+' 条</b>'+b('copy','复制全部',false,snippet?'':'disabled')+b('to:0','回账本'))+
          paper(s,'clip',snippet||'先从账本选取与这段话有关的条目。',110)+status(this.message)+
          note((picked.length>5?'条目较多，建议再筛选。':'')+'手选片段只供复制。课前 S3 实际所附的三条不随勾选变化。');
      }
      if(s.answers)return this.answer(sel('cid','任务',s.cid,[['S1','S1 不附'],['S3','S3 附账本']])+b('compare','看计数'));
      const text=M.text('li2023-p152-153').replace(/〔原刊第\d+页〕/g,'');
      const card=id=>{
        const rs=W.runsFor(id,s.provider),r=rs.find(x=>x.run_id===s.sample[id+'|'+s.provider])||rs[0];
        const tag=id==='S3'?'S3 附三条':'S1 不附';
        if(!r)return title(tag)+note('缺回答');
        return row('<b>'+tag+'</b>'+sel(id,'选择 '+id,r.run_id,rs.map((x,i)=>[x.run_id,'第 '+(i+1)+' 答'])))+
          note(h(r.run_id)+(r.origin_mode==='teaching-construct'||r.mode==='teaching-construct'?' · 教学构造':''))+
          (text&&X.body(r.reply)?title(bounds(text,X.body(r.reply)).join('　/　')):note('缺刊本原段或润色正文'));
      };
      return row(model(s)+b('compare','逐答核读'))+pair(card('S1'),card('S3'))+
        note('依次读限定语减少次数、引号词语减少次数、新增泛称种数、套语增加次数。只提示变化。')+
        note('课前 S3 用 '+P.ledger.s3.join('、')+'。另查 Kimi 第一次回答的注号②至⑤。');
    }
    pick(k,v){
      if(k==='S1'||k==='S3')this.set({sample:{...this.s.sample,[k+'|'+this.s.provider]:v},replyPart:0});
      else if(k==='state')this.set({form:{...this.s.form,status:v}});
      else this.set({...reset,[k]:['col','editCol','op'].includes(k)?+v:v==='全部'?'':v});
    }
    edit(k,v){this.s.form[fields[this.s.editCol||0][0]]=v;this.set({},{redraw:false});}
    async act(k){
      const s=this.s;this.message='';
      if(k==='pick'){
        const {r}=this.current();if(!r||!L.ledgerSnippet([r]))return;
        this.set({pick:{...s.pick,[r.entry_id]:!s.pick[r.entry_id]},clip:0});
      }
      if(k==='blank'||k==='build'){
        const p=comparison(T.pageState('D11')),ops=X.differences(p.original,p.revised),o=k==='build'?ops[num(s.op,ops.length)]:null;
        this.set({tab:2,editCol:0,form:{preference:'',before:o?.a||'',after:o?.b||'',reason:'',scope:'',source:o?'D11 · '+p.from:'自拟',status:'候选'}});
      }
      if(k==='store'){
        const f=s.form;
        if(!f.preference.trim()||(f.status==='原段认可'&&!((f.before||'').trim()||(f.after||'').trim()))){
          this.message=!f.preference.trim()?'请先写偏好':'请填例句';this.render();return;
        }
        let n=1;while(this.all().some(x=>x.entry_id==='M-'+n))n++;
        const id='M-'+n;T.get().ledger.push({...f,entry_id:id});
        this.set({form:null,tab:0,col:0,entry:id,filter:'',section:0});
      }
      if(k==='cancel')this.set({form:null,tab:1});
      if(k==='compare')this.set({answers:!s.answers,card:false});
      if(k==='copy'){
        try{await navigator.clipboard.writeText(L.ledgerSnippet(this.selected()));this.message='已复制';}
        catch{this.message='未能复制，请选取文字。';}
        this.render();
      }
    }
  }
  register('ledger-lab',Ledger);

  const docs={word:'jia_revisions.docx',book:'book_preset.docx',a:'demo3a_manual.docx',b:'demo3b_reviser.docx'};
  const file=(k,label)=>'<label>'+label+'<input type="file" data-k="'+k+'" accept=".docx"></label>';
  const sideName=k=>k==='a'?'甲稿':'乙稿';
  class Reader extends Workshop{
    async read(k,source,input){
      const s=this.s,tickets=this.tickets??={},ticket=tickets[k]={record:s},existing=s.docs[k];
      this.message='';
      try{
        const buf=input?await input.arrayBuffer():M.docx(docs[source]);
        if(!buf)throw Error('需本机材料包');
        const d=await X.parse(buf,k,input?.name||docs[source],!!input);
        if(ticket!==tickets[k]||s!==this.s)return;
        d.source=source;
        this.migrate(s,k,d);
        s.docs[k]=d;this.message='';
        if(existing)s.positions[k]=0;
        this.set({...reset,context:null,a:0,b:0,...(existing?{tab:0}:{})});
      }catch(e){
        if(ticket!==tickets[k]||s!==this.s)return;
        this.message=(existing?'原记录保留。':'')+'读取失败，'+String(e.message).slice(0,45);
        this.render();
      }
    }
    async upload(k,f){await this.read(k,'own',f);}
    startDocs(keys){
      for(const k of keys)if(!this.s.docs[k]&&this.tickets?.[k]?.record!==this.s)this.read(k,k);
    }
    display(k){
      const d=this.s.docs[k],i=num(this.s.positions[k],d?.rows.length||0);
      return {d,i,r:d?.rows[i]};
    }
    output(rows){
      if(!rows.length)return;
      download(this.pid+'修改对照表.csv',X.csv(rows),'text/csv');
    }
    send(rows){
      T.get().edits=X.merge(T.get().edits,rows,this.pid);
      this.message='已送入 '+rows.length+' 条，已更新本页上次所送的记录。';this.set({});
    }
    navigate(k,v){
      this.message='';
      this.s.positions[k]=+v;this.set({...reset,context:this.pid==='D14'?null:0,a:0,b:0});
    }
  }
  class Revisions extends Reader{
    init(){return {docs:{},positions:{word:0}};}
    migrate(s,k,d){
      if(s.rows?.length&&!s.migrated){
        d.rows=s.rows;d.name=s.name;d.source=s.src==='fixture'?'word':s.src;
        s.migrated=true;
      }
    }
    content(s,t){
      this.startDocs(['word']);
      const {d,i,r}=this.display('word');
      if(t===3||!r)return title('在本机读取带修订的 Word 稿')+
        row(b('fixture','练习甲 · 构造')+b('book','书稿 · 需本机包'))+file('word','自选 .docx')+
        note('换稿会替换本页当前记录。请先备份。文件不上传，抽取的文字和批注会随本讲记录保存。')+
        note('审阅 → 修订 → 逐项接受或拒绝。无修订时用“比较”核两稿。脚注、域代码和复杂嵌套仍须回 Word 查。')+status(this.message);
      const head=row(pos(d.rows,'index',i)+'<b>'+h(r.location)+'</b>'+h(d.source==='word'?'教学构造':d.source==='book'?'书稿':'自选稿'));
      if(t===0)return head+change(s,...X.fragment(r),50)+
        note('显示名　'+h(r.author||'未录')+'　'+h((r.date||'').slice(0,16)))+
        paper(s,'context','原批注　'+(r.comment||'无'),48)+row(b('to:1','补四栏')+b('to:2','查所在段'));
      if(t===1)return head+change(s,...X.fragment(r),40)+
        row(sel('proposer','提议者',r.proposer.kind,[['author','作者'],['model','模型'],['other','他人']])+intent(r)+decision(r))+
        textBox('why','我的理由（原批注预填）',r.reason||'','据原文说明取舍',2);
      if(t===2)return head+change(s,r.before,r.after,narrow()?66:145)+note('整段按全部修改前后对照。段索引从 0 起，脚注 ID 与印刷注号可能不同。');
      const rows=d.rows.filter(X.marked);
      return paper(s,'sourcePart',d.name,48)+title('标注意图或处理　'+rows.length+' / '+d.rows.length)+summary(X.stats(rows))+
        note('上方只算已标行。全部 '+d.rows.length+' 条含脚注修订 '+d.rows.filter(x=>x.in_footnote).length+' 条，原稿批注 '+(d.comments??'待核')+' 条。')+
        row(b('csv','导出 CSV')+b('send','送全部行')+b('go:D10','去 D10 试算'))+status(this.message);
    }
    edit(k,v){this.display('word').r.reason=v;this.set({},{redraw:false});}
    pick(k,v){
      if(k==='index')return this.navigate('word',v);
      const {r}=this.display('word');
      if(k==='proposer')r.proposer={kind:v,name:null,run_id:null};
      else r[k==='intent'?'intention':k]=v||null;
      this.message='';this.set({});
    }
    act(k){
      if(k==='book'||k==='fixture')return this.read('word',k==='book'?'book':'word');
      const {d}=this.display('word');
      if(k==='csv')this.output(d.rows);
      if(k==='send')this.send(d.rows);
    }
  }
  register('revisions-lab',Revisions);

  const sidePicker=k=>sel('side','审哪一稿',k,[['a','甲稿'],['b','乙稿']]);
  const plan=k=>P['demo3'+k].plan;
  const source14=plan('a').replacements.find(x=>x.note.includes('建议 14'));
  const other14=plan('b').replacements.find(x=>x.old===source14.old);
  const stateName={accept:'接受',reject:'拒绝',modify:'修改后采纳'};
  class Three extends Reader{
    init(){return {docs:{},positions:{a:6,b:6},side:'a',web:'chatgpt'};}
    condition(){return 'W3a';}
    migrate(s,k,d){
      if(s.rows?.[k]&&!s.docs[k]){
        if(s.custom?.[k]){
          d.custom=true;d.name=s.names[k];d.source='own';d.view=[];
          d.rows=s.rows[k].map(x=>({...x,local:x.edit_id,edit_id:'D14:'+k+':'+x.edit_id,
            document:d.name,location:'Word 段 '+x.para_index,proposer:{kind:'other',name:null,run_id:null}}));
        }
        for(const r of d.rows){
          const id=k+':'+r.local;
          Object.assign(r,{decision:s.dec?.[id]||null,intention:s.int?.[id]||null,reason:s.why?.[id]||''});X.guard(r);
        }
      }
    }
    content(s,t){
      this.startDocs(['a','b']);
      if(t===3)return this.original(s);
      if(t===4)return this.origin(s);
      const k=s.side,{d,r,i}=this.display(k);
      if(!r||!s.docs.a||!s.docs.b)return title(this.message?h(this.message):'正在读取两稿')+row(b('retry','重读样稿'));
      const head=row(sidePicker(k)+pos(d.rows,'index',i)+h(this.position(d,r)));
      if(!t){
        const col=j=>{
          const {d,r,i}=this.display(j);
          return row('<b>'+sideName(j)+'</b>'+pos(d.rows,'at'+j,i)+b('judge:'+j,'审这处'))+
            note((d.custom?'自选':j==='a'?'课前 · 据网页版建议':'课前 · 据模型计划')+' · '+h(this.position(d,r)))+
            paper(s,j,r.added||'〔删除〕',narrow()?52:94);
        };
        const a=this.display('a').r,c=this.display('b').r;
        return note('两稿的改后文字 · 同号未必改同一句')+pair(col('a'),col('b'))+
          row((a.removed&&a.removed===c.removed?'删文相同':'请分别查改前文字')+b('to:3','核建议 14')+b('to:4','换稿'));
      }
      if(t===1){
        const need=r.intention==='meaning-changed'&&!r.reason.trim();
        return head+change(s,r.removed,r.added,narrow()?50:92)+
          row(intent(r)+b('accept','接受',r.decision==='accept',need?'disabled':'')+b('reject','拒绝',r.decision==='reject')+b('to:2','预览'))+
          textBox('why','理由 · 意思改变须先写理由才能接受',r.reason,'写明原句的限定或归属',2);
      }
      if(t===2){
        const view=X.focusPreview(d,r);
        if(!view)return head+title('旧备份未存段落，请在来历页重选原文件。');
        const pieces=[],limit=narrow()?92:190;
        for(let j=0;j<view.parts.length;j+=limit)pieces.push(view.parts.slice(j,j+limit));
        const idx=num(s.context??Math.floor(view.focus/limit),pieces.length);
        const html=pieces[idx]?.map(({char,state,hit})=>{
          const text=state==='plain'?h(char):'<'+state+'>'+h(char)+'</'+state+'>';
          return hit?'<mark>'+text+'</mark>':text;
        }).join('');
        return head+row('<b>本处　'+(stateName[r.decision]||'未定')+'</b>'+b('to:1','回取舍'))+
          '<p class="wr-copy">'+(html||'〔整段删除〕')+'</p>'+pages('context',idx,pieces.length)+
          note('黄底标出所选修订，∅ 表示此处无字。未定处保留删除线与下划线。');
      }
      const totals=j=>{
        const d=s.docs[j],rs=d.rows.filter(X.marked);
        return title(sideName(j)+' · 已标 '+rs.length+' / '+d.rows.length)+summary(X.stats(rs));
      };
      return pair(totals('a'),totals('b'))+note('只算已有意图或处理的行。自选稿提议者待核，另在 D13 核实。')+
        row(b('send','送已标行')+b('csv','导出全部 CSV')+b('go:D10','去 D10 试算'))+status(this.message);
    }
    position(d,r){
      const para={2:2,4:4,5:4,7:6}[r.para_index];
      return (!d.custom&&para?'练习第 '+para+' 段 · ':'')+r.location;
    }
    original(s){
      const rs=W.runsFor('W3a','chatgpt'),rec=rs.find(x=>x.run_id===plan('a').source_run);
      const advice=rec?.reply.match(/(?:^|\n)\s*(?:\*\*)?14[.、．][^]*?(?=\n\s*(?:\*\*)?15[.、．]|$)/u)?.[0];
      const header=row(options('evidence','原文对读',s.evidence||0,['课堂示范','两份课前稿','原刊节录','建议原答'])+b('draft','下载练习甲'));
      if(s.evidence===1)return header+note('练习甲第 6 段 · 修订前')+title(h(source14.old))+
        pair(note('甲稿 · Claude 取舍')+h(source14.new),note('乙稿 · Claude 拟计划')+h(other14.new));
      if(s.evidence===2){
        const text=M.text('mao-conclusion'),at=text.indexOf('大大加剧了政变的激烈程度');
        return header+title('茅海建《戊戌政变的时间、过程与原委（三）》')+note('《近代史研究》2002 年第 6 期，原刊第 175 页，第七点。PDF 第 27 页。')+
          (at>=0?paper(s,'sourcePart',text.slice(Math.max(0,at-56),at+56),112):note('未载入相应节录。请回原刊核对，课堂示范仅摘关键措辞。'));
      }
      if(s.evidence===3)return header+title('ChatGPT 第一次 · 建议 14')+
        (advice?info(rec)+paper(s,'sourcePart',advice,112):note('未取得带编号的原答。可在来历页读 W3a 记录。'));
      return header+pair(note('建议 14 · 摘要')+title('对政变的进一步发展产生了影响'),
        note('茅海建 · 原刊第 175 页')+title('“大大加剧了政变的激烈程度”'))+
        title('示范　修改后采纳')+note('政变并非因告密而发生。告密的消息传到北京后，大大加剧了政变的激烈程度。保留“大大”，才能读出判断的强度。');
    }
    origin(s){
      const k=s.side,{d,r}=this.display(k);
      const top=row(options('history','来历',s.history||0,['制作过程','这处理由','舍弃与搁置','W3a 回答','换稿']));
      if(s.history===4)return top+row(sidePicker(k)+b('preset','恢复该侧课前稿'))+
        file(k,'只替换当前一侧的 .docx')+paper(s,'sourcePart',d?.name||'未载入',55)+
        note('换稿会重置该侧决定。只读正文修订，脚注见 D13。原文件不上传。')+status(this.message);
      if(s.history===3)return top+this.answer();
      if(s.history===2){
        const skip=plan('a').skipped,i=num(s.skip,skip.length);
        return top+row(options('skip','未直接采用',i,skip.map(x=>x.item==='四'?'第四部分':'建议 '+x.item)))+paper(s,'sourcePart',skip[i].why,110);
      }
      if(s.history===1&&r){
        const n=!d.custom&&plan(k).replacements.find(x=>x.new===r.added&&x.old===r.removed);
        return top+row(sidePicker(k)+pos(d.rows,'index',this.display(k).i))+
          note('修订者显示名　'+h(r.author||'未录'))+paper(s,'sourcePart',n?.note||'无对应样稿计划。请回写入日志核对。',92);
      }
      return top+title('2026 年 11 月 26 日 · 课前两稿')+
        pair(note('甲稿 · 建议 → 取舍 → 写入')+'ChatGPT 提出 15 条。Claude 经授权采纳 7 条，修改后采纳 1 条。Word 显示“作者”。',
          note('乙稿 · 计划 → 写入')+'Claude 直接拟 8 处修改和理由。Word 显示写入工具名。')+
        note('两稿均由 word-paper-tracked-reviser 写入。审计通过，普通文字脚注保留。含 Zotero 域的稿件另核。');
    }
    edit(k,v){
      const r=this.display(this.s.side).r;r.reason=v;X.guard(r);this.message='';
      this.set({},{redraw:false});
      const btn=this.querySelector('[data-k="accept"]');
      btn.disabled=r.intention==='meaning-changed'&&!v.trim();btn.classList.toggle('lit',r.decision==='accept');
    }
    pick(k,v){
      const s=this.s;this.message='';
      if(k==='index'||k==='ata'||k==='atb')return this.navigate(k==='index'?s.side:k.slice(-1),v);
      if(k==='intent'){const {r}=this.display(s.side);r.intention=v||null;X.guard(r);this.set({context:null});}
      else if(k==='webRun')this.set({sample:{...s.sample,['W3a|'+s.web]:v},replyPart:0});
      else this.set({...reset,context:null,a:0,b:0,replyPart:0,[k]:['side','web'].includes(k)?v:+v});
    }
    act(k,j){
      const s=this.s,{r}=this.display(s.side);
      if(k==='retry'){this.tickets={};this.render();}
      if(k==='judge')this.set({...reset,context:null,tab:1,side:j});
      if(k==='accept'||k==='reject'){r.decision=r.decision===k?null:k;X.guard(r);this.message='';this.set({context:null});}
      if(k==='preset')this.read(s.side,s.side);
      if(k==='draft')download('练习材料甲_修订练习.docx',M.docx('jia_draft.docx'),'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
      if(k==='send'||k==='csv'){
        const all=['a','b'].flatMap(side=>s.docs[side].rows.map(x=>({...x,location:sideName(side)+' · '+x.location})));
        if(k==='send')this.send(all.filter(X.marked));else this.output(all);
      }
    }
  }
  register('three-lab',Three);
})();
