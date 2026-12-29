/* 第十周 D05–D09　候选，未经教师确认。 */
(() => {
  'use strict';
  const {esc:h,register,download}=window.Deck;
  const W=window.W10,{Through:T,Mat:M,L,Model}=W,S=window.W10_STATIC;
  const {Reading,models,fmt,num,btn,sel,choice,edit,bar,pair,line,note,title,steps,mode,parts,panel}=W.reading;
  const CW = [
    { doc_id: 'ems-a', title: '阿贝肯原电', event: '1870-07-13', signed: '1870-07-13', alt: [], printed: '', note: '内部报告，后收入俾斯麦全集', basis: 'GHDI 德文页' },
    { doc_id: 'ems-b', title: '俾斯麦新闻稿', event: '1870-07-13', signed: '1870-07-13', alt: [], printed: '1870-07-13', note: '同日发布', basis: 'GHDI' },
    { doc_id: 'ems-memoir', title: '俾斯麦回忆录相关一段', event: '1870-07-13', signed: '', alt: [{ date: '1890', certainty: '约数', basis: '事后约二十年（约数，待核 A-04）' }], printed: '', note: 'GHDI 编者提醒须审慎使用', basis: 'GHDI 编者按' },
    { doc_id: 'yuan', title: '袁世凯《戊戌日记》', event_raw: '光绪二十四年八月初三至初五日前后', event: '1898-09-20', signed_raw: '八月十四日记于天津督署', signed: '1898-09-29', alt: [{ date: '1904', certainty: '推测', basis: '刘凤翰 1969 推测为光绪三十年以后补作（第 141、148 页）' }], printed_raw: '宣统元年（南通本）', printed: '1909', note: '另有 1926 年《申报》本、北京历史博物馆藏钞本', basis: '刘凤翰 1969；成文时间有争议' },
    { doc_id: 'inoue-t', title: '井上哲次郎的回忆（『釈明教育勅語衍義』）', event_raw: '明治二十四年', event: '1891', signed_raw: '昭和十七年十月', signed: '1942-10', alt: [], printed: '1942-10', note: '作者自承"もう五十二年も前のことで正確なことは云へない"', basis: '稲田第 338 页引；原书页码待核（B-04）' },
  ];

  const turns=[
    ['2月17日','地方官会议开会，20 日起讨论德育建议。',1],
    ['2月25日','会议通过建议，次日各知事向榎本武揚提出。',1],
    ['3月7日','天皇临御阁议，讨论德育。年表另记可能为 14 日。',2],
    ['3月中下旬','榎本武揚奉命起草勅諭案。',2],
    ['5月17日','芳川顕正任文部大臣，同日奉命起草。',2],
    ['6月10日前后','中村正直案送交文部大臣。',3],
    ['6月17日','元田永孚另作《教育大旨》案，后有再修正案。',5],
    ['6月20日','井上毅向山県呈初稿，另致书批评中村案。',4],
    ['6月25日','井上再次致书山県，讨论勅語的性质。',4],
    ['6月29日','井上将初稿送元田，请他提出修改意见。',5],
    ['6月30日','元田把署前一日的修正意见寄给井上。',5],
    ['7月上旬','元田再次寄出修正意见。年表引 7 月 18 日书翰。',5],
    ['7月23日','井上将次稿送山県。简表第 6 行从征求意见写起，略去此步。',6],
    ['8月上旬','文部大臣征询島田重礼等，修井上次稿为甲案，列中村案为乙案。',6],
    ['8月10日前后','甲案以文部上奏案奉呈，天皇命元田复核。',6],
    ['8月26日','元田将上奏案的修正案寄给井上征求意见。',6],
    ['8月28日','井上拟修正意见，提出删去“国憲国法”，30 日送达元田。',6],
    ['8月31日','元田再改，寄井上请修正。',6],
    ['9月26日','阁议议定文部所提方案和下赐方式，随后仍有修改。',7],
    ['10月21日','山県、芳川呈内阁上奏案。',8],
    ['10月22日','天皇改定在宫中下赐，并遣侍从长问元田。',8],
    ['10月24日','元田奉答，天皇命据此修正并裁可。',9],
    ['10月30日','天皇于宫中向山県、芳川下赐。',10]
  ];
  const conds={D2A:'不给材料',D2B:'给年表',D2C:'年表＋标注'};
  const labels=['材料','自知','推测'], cats=S.emsCategories.map(x=>x[1]);
  const toyA=['删','删','改述','改述','语气','事实','删','改述','语气','删'];
  const toyB=['删','删','改述','语气','语气','事实','删','事实','语气','删'];
  const toyKeys=['删','改述','语气','事实'];
  const norms={kyujitai:'旧字形',odoriji:'踊字',dakuten:'浊点',width:'全半角',punct:'略标点'};
  const wits={'inoue-kaigo-draft':'海後复原本','chokugo-seibun':'勅語成文',own:'自填文字'};
  const stat=(n,t)=>`<div><strong>${h(n)}</strong>${note(t)}</div>`;
  const strip=(...cells)=>`<div class="rd-scores">${cells.join('')}</div>`;
  const jump=(p,label)=>`<a href="#${p}">${label} ↗</a>`;
  const setAt=(s,id,v)=>({...s.offsets,[id]:v});
  function days(a){
    if(a.lo==null)return a.label;
    return (a.lo===a.hi?a.lo:a.lo+'–'+a.hi)+' 日';
  }
  function readAt(label,text,start,end,source){
    const rows=parts(text,100);
    let sum=0;
    const list=rows.map(x=>{
      const p=sum;sum+=x.length;
      const lo=Math.max(0,start-p),hi=Math.min(x.length,end-p);
      return {at:p,html:hi>lo?h(x.slice(0,lo))+'<mark>'+h(x.slice(lo,hi))+'</mark>'+h(x.slice(hi)):h(x)};
    });
    let i=list.findLastIndex(v=>v.at<=start);
    const hit=i;
    panel(label,()=>note(h(source))+`<p>${list[i].html}</p>`+
      steps('src',i,list.length,'段',btn('home','回定位')),k=>{i=k==='home'?hit:i+(k==='next:src'?1:-1);});
  }
  function matrix(ag,short){
    const name=i=>short?.[i]||ag.labels[i];
    return `<table class="rd-matrix"><thead><tr><th>甲＼乙</th>${ag.labels.map((_,i)=>'<th>'+h(name(i))+'</th>').join('')}</tr></thead><tbody>${ag.matrix.map((row,i)=>
      '<tr><th>'+h(name(i))+'</th>'+row.map((n,j)=>`<td class="${i===j?'same':''}">${n?btn('cell:'+i+'-'+j,String(n)):0}</td>`).join('')+'</tr>').join('')}</tbody></table>`;
  }
  function metrics(ag){
    return strip(stat(fmt(ag.po),'实际一致 pₒ'),stat(fmt(ag.pe),'偶然一致 pₑ'),stat(fmt(ag.kappa),'κ 系数'))+
      note('κ = (pₒ − pₑ) / (1 − pₑ)　'+(!ag.N?'无可比项':ag.pe===1?'分母为零':'可比 '+ag.N+' 项'));
  }
  class Examine extends Reading {
    connectedCallback(){this.classList.add('rd-ex');super.connectedCallback();}
    run(cid){
      const k=cid+'|'+this.preset;
      return L.pickRun(W.runsFor(cid,this.preset),this.s.samples?.[k]??Deck.store.get('sample-sel',{})[k]);
    }
    change(k,v){
      const s=this.s;
      if(k.startsWith('sample:')||k==='preset'){
        if(this.pid==='D07')s.reveal=false;
        if(k==='preset')return super.change(k,v);
        const key=k.slice(7)+'|'+this.preset;
        Deck.store.set('sample-sel',{...Deck.store.get('sample-sel',{}),[key]:v});
        return this.save({samples:{...s.samples,[key]:v},offsets:{}});
      }
      this.message='';
      if(k==='doc')return this.save({doc:+v,offsets:{}});
      if(k==='thr')return this.save({thr:Math.min(999999,Math.max(0,Math.floor(+v)||0))});
      if(k.startsWith('time:')){
        const id=this.doc.doc_id;
        return this.save({edits:{...s.edits,[id]:{...s.edits?.[id],[k.slice(5)]:v.trim()}}});
      }
      if(k==='use')return this.save({use:{...s.use,[this.doc.doc_id]:v}});
      if(k==='turn'||k==='base'||k==='variant')return this.save({offsets:setAt(s,k,+v)});
      if(k==='cond')return this.save({cond:v==='paste'?s.cond||'D2B':v,usePaste:v==='paste',offsets:{}});
      if(k==='paste')return this.save({paste:v,pastedRows:{},offsets:{}});
      if(k==='row'){
        const {rid,r}=this.chain;
        if(s.usePaste)return this.save({pastedRows:{...s.pastedRows,[r.step_id]:v}});
        return this.save({rows:{...s.rows,[rid]:{...s.rows?.[rid],[r.step_id]:v}}});
      }
      if(k==='toy'){
        const list=[...(s.toyB||toyB)];list[this.index('toy',10)]=v;
        return this.save({toyB:list});
      }
      if(k==='category')return this.grade(v);
      if(['ta','tb','a','b','algorithm','unit'].includes(k))return this.save({[k]:v,offsets:{}});
    }
    act(k){
      const [a,...tail]=k.split(':'),b=tail.join(':'),s=this.s;
      if(['tab','term','read','next','back'].includes(a))return super.act(k);
      if(a==='go')return this.save({tab:+b});
      if(a==='call')return this.compare(a,b);
      if(a==='basis')return this.change('use',b);
      if(a==='expand')return this.save({fromPair:this.tab===3,tab:1,offsets:setAt(s,'turn',turns.findIndex(t=>t[2]===+b))});
      if(a==='yearbook')return this.yearbook(b);
      if(a==='src')return this.original(b);
      if(a==='basePick'||a==='fold')return this.save({tab:a==='fold'&&s.fromPair?3:0,fromPair:false,offsets:setAt(s,'base',+b-(a==='fold'?1:0))});
      if(a==='job')return this.save({offsets:setAt(s,'job',+b)});
      if(a==='sheet')return this.sendRow(this.row);
      if(a==='record'){
        const run=this.run(b),c=W.card(b),text=[c.title,c.question,'',run?.run_id,run?.model,run?.date,run?.reply].filter(Boolean).join('\n');
        return readAt('条件与记录 · '+b,text,0,0,mode(run)+'　'+models[this.preset]);
      }
      if(a==='label'){
        const {run,x}=this.layer,id=run.run_id;
        return this.save({mine:{...s.mine,[id]:{...s.mine?.[id],[x.step_id]:labels[+b]}}});
      }
      if(a==='reveal')return this.save({reveal:!s.reveal});
      if(a==='cell'){
        const [i,j]=b.split('-').map(Number),{pairs,ag,index,tab}=this.scoring;
        const hits=pairs.filter(p=>p.label_a===ag.labels[i]&&p.label_b===ag.labels[j]);
        const offset=hits.find(x=>x.item_id>this.index(index,100000))||hits[0];
        return this.save({tab,offsets:setAt(s,index,offset.item_id)});
      }
      if(a==='norm'){
        const next=new Set(s.normalize);if(next.has(b))next.delete(b);else next.add(b);
        return this.save({normalize:[...next],offsets:{}});
      }
      if(a==='eight')return this.save({eight:s.eight===false,offsets:{}});
      if(a==='tei')return this.tei();
      if(a==='example')return this.grade(null);
      if(a==='reset'){
        const id=this.doc.doc_id, edits={...s.edits}, use={...s.use};
        delete edits[id]; delete use[id];
        return this.save({edits,use,offsets:{}});
      }
    }
    D05(){
      const s=this.s,docs=[...CW,...T.get().chengwen.map((x,i)=>({
        doc_id:'table-'+i,title:String(x.title||'导入项'),event:x.event_date,event_raw:x.event_date_raw,
        signed:x.signed_date,signed_raw:x.signed_date_raw,printed:x.printed_date,printed_raw:x.printed_date_raw,
        note:x.versions,basis:x.basis,alt:String(x.written_alt_raw||'').split(/[;；]/).filter(Boolean).map(date=>({date,certainty:'推定',basis:x.basis}))
      }))];
      const i=num(s.doc??3,docs.length),d=docs[i],id=d.doc_id,r=this.doc={...d,...s.edits?.[id]},thr=s.thr??30;
      const {use,alt,when,basis}=L.writingChoice(r,s.use?.[id]);
      const gap=L.dateGap(r.event,when,thr),printed=L.dateGap(r.event,r.printed);
      const top=line(sel('doc',docs.map(x=>x.title),i,'选择文本')+note('讲义 2.1　·　扩充乙二'));
      const field=(k,label)=>`<label>${label} <input data-k="time:${k}" value="${h(r[k])}" placeholder="年-月-日" size="11" maxlength="10"></label>`;
      if(this.tab===1)return top+pair(title('原纪年与公历')+field('event','事件')+note(h(d.event_raw||'事件原纪年未列'))+
        field('signed','自署')+note(h(d.signed_raw||'未另列原纪年')),
        title('另拟成文时间')+field('own','成文')+field('printed','公开')+note(h(d.printed_raw||'首次公开待据本子核对'))+
        line(btn('basis:own','采用自填',use==='own')+btn('reset','恢复此本')))+
        note('公历如 1898、1898-09、1898-09-29。改值只用于试算。可从材料说明导入成文表。');
      if(this.tab===2)return top+pair(title('材料与版本')+this.chunk('edition',d.note||'版本待查',74)+note(h(d.basis)),
        title('成文的依据')+this.chunk('basis',d.alt.map(x=>x.basis).join(' ')||'暂以所署或刊年作观察点，实写日期仍须核对。',78)+
        note(['内部报告，读国王如何叙述会面。','公开稿，读公众接到的消息。','晚年叙述还要与原电对校。','以 9 月 20 日作事件参照日。南通本的刊年不能倒证成文。','“已是五十二年前的事了，说不准确。”教学转述，非已出版译文。'][i]||'导入记录保留原纪年。')+
        (i<2?jump('D10','对读埃姆斯电报'):''));
      const options={signed:'按自署',...Object.fromEntries(d.alt.map((x,j)=>['alt'+j,x.certainty+' '+x.date])),own:'按自填'};
      return top+pair(title('采信哪一个时间？')+line(sel('use',options,use,'成文依据'))+
        `<div class="rd-track ${alt?'uncertain':''}"><div>事件　${h(r.event||'待查')}</div><div>成文　${h(when||'待查')} ${id==='yuan'&&alt?'以后（推测）':''}</div><div>公开　${h(r.printed||'待查')}</div></div>`+
        this.chunk('dates',basis,48,x=>note(h(x))),
        title(gap.label)+strip(stat(days(gap),'成文距事件'),stat(days(printed),'公开距事件'))+
        line(`<label>“当时”限 <input data-k="thr" size="5" inputmode="numeric" value="${thr}"> 日内</label>`)+
        note('阈值为本课约定。'+(id==='yuan'&&alt?'只按 1904 年作下限试算，实际可能更晚。':'只知年月时按可能的日数范围计算。')));
    }

    yearbook(date){
      const text=M.text('inada-chronology-1890'),hits=L.dateHits(text,date);
      let i=0;
      panel('稲田年表 · 1890 年条',()=>{
        const [a,n]=hits[i]||[];
        return note('《教育勅語成立過程の研究》原书第 396–398 页，录文待逐字复核。')+
          (hits.length?steps('hit',i,hits.length,h(date))+`<p>${h(text.slice(Math.max(0,a-16),a))}<mark>${h(text.slice(a,a+n))}</mark>${h(text.slice(a+n,a+92))}</p>`+
            note('只定位月日。请对照人名、动作与收发方向。'):note(text?(!L.monthDayForms(date).length?'日期无法识别，须手核标注和录文。':'未找到该日期写法，须回书核查。'):'请从材料说明载入本机年表录文。'));
      },k=>{i+=k.startsWith('next')?1:-1;});
    }
    D06(){
      const s=this.s,cid=s.cond||'D2B',paste=s.usePaste,base=S.chain;
      const j=this.index('base',base.length),b=base[j],k=this.index('turn',turns.length),[date,detail,no]=turns[k];
      const entry=x=>title(h(x.date_raw))+`<p>${h(x.action)}</p>`;
      if(!this.tab)return pair(line(sel('base',base.map(x=>'第 '+x.row+' 行 · '+x.date_raw),j,'简表行'))+entry(b)+
        line(btn('expand:'+b.row,'展开对读')+btn('go:2','核时间线')),
        title('1890　起草经过')+`<div class="rd-route">${base.map((x,i)=>btn('basePick:'+i,String(x.row),i===j)).join('')}</div>`+
        note('讲义简表把同一条线索合在一行。第 5 行从 6 月 17 日写起，早于第 4 行的 20 日。')+
        note('初稿的判定有分歧。'+jump('D08','查两说')+'　'+jump('D20','对读草案')));
      if(this.tab===1)return pair(title('简表 · 第 '+no+' 行')+entry(base[no-1])+line(btn('fold:'+no,s.fromPair?'回配行':'收回简表')),
        line(sel('turn',turns.map(x=>x[0]),k,'年表分步')+btn('yearbook:'+date,'查录文'))+
        `<h3>${h(date)}</h3><div class="rd-step">${h(detail)}</div>`+
        steps('turn',k,turns.length,'年表')+note('本课据年表转述。展开不改变简表的行数。'));
      const run=paste?null:this.run(cid),rid=paste?'paste':run?.run_id,raw=paste?s.paste:run?.reply;
      const options=line(sel('cond',{...conds,paste:'粘贴一份'},paste?'paste':cid,'运行条件')+
        (paste?note('自行粘贴'):sel('preset',models,this.preset,'服务')+this.picker(cid)));
      const parse=(text,id)=>L.suggestRows(base,L.parseTimeline(text,{run_id:id}));
      const over=(paste?s.pastedRows||s.rows?.paste:s.rows?.[rid])||{};
      const result=L.matchTimeline(base,parse(raw,rid).map(x=>Object.hasOwn(over,x.step_id)?
        {...x,base_row:+over[x.step_id]||null,manual:true}:x));
      const n=result.rows.length,i=this.index('step',n),r=result.rows[i];
      this.chain={rid,r};
      if(this.tab===2)return options+pair(
        paste?title('每行写一步')+edit('paste',raw,'如 6月20日 井上毅呈稿',4):
        title('《教育勅語》起草时间线')+this.chunk('ask',W.card(cid).question,60)+
        line(btn('record:'+cid,'条件与记录')+btn('call:'+cid,W.isWeb(this.preset)?'录入网页版':Model.state().mode==='live'?'现场调用':'取回放',false,this.waiting)),
        title('识别出 '+n+' 步')+this.chunk('reply',raw||'暂无回答。可导入本机包，或选择粘贴。',68)+
        line(btn('go:3','逐步配行',false,!n))+note(h(this.message||'留意拒答和未识别的日期。差异也可能来自研究依据不同。')));
      if(this.tab===4){
        const samples=paste?[]:W.runsFor(cid,this.preset).slice(0,3).map(x=>parse(x.reply,x.run_id).map(v=>v.base_row).filter(Boolean));
        const pj=L.pairwiseJaccard(samples);
        return options+pair(title('哪些行反复出现？')+(samples.length?samples.map((x,i)=>line('第 '+(i+1)+' 次　'+([...new Set(x)].join('、')||'没有对应行'))).join(''):note('须有同一条件、同一服务的运行记录。')),
          title('Jaccard　'+fmt(pj.mean))+note('两次共有的行数 ÷ 至少一次出现的行数')+
          note('按预填行，两两比较后取平均。两组都空时不计。')+note(pj.pairs.length?'依次 '+pj.pairs.map(fmt).join('、'):'至少需要两次采样。')+
          note('课前记录中，不给年表时 DeepSeek 三次拒答，Kimi 三次都没有提到中村正直。'));
      }
      if(!r)return options+title('尚无可配的步骤')+note('回时间线看回答是否拒答，或检查每行有没有月日和事项。')+line(btn('go:2','回时间线'));
      const br=base[r.base_row-1],miss=result.missing.map(x=>x.base_row);
      this.row={from_page:'D06',run_id:run?.run_id||null,point:br?.action||null,model_says:r.date_raw+' '+r.action,
        reason:(paste?'自行粘贴':'时间线')+' · 简表'+(br?'第 '+br.row+' 行':'无对应')+' · '+r.match+'，待核'};
      return options+pair(steps('step',i,n,'步骤')+title(h(r.date_raw))+this.chunk('line'+i,r.action,36)+
        line(sel('row',{'':'多出',...Object.fromEntries(base.map(x=>[x.row,'第 '+x.row+' 行']))},r.base_row||'','手配简表')+
          btn('sheet','送入对照单')),
        line('<b>'+h(r.match)+'</b>　'+(r.manual?'手配':'预填')+(br?btn('expand:'+br.row,'展开对读'):''))+
        (br?note(h(br.date_raw+'　'+br.action)):note('暂无对应行，可手动改配。'))+
        note('缺行 '+(miss.join('、')||'无')+'。按行首日期算，合并项另核。'))+
        strip(...Object.entries(result.count).map(([x,y])=>stat(y,x)))+
        note(r.note||'日“前后”±5 日，“以后”30 日，月按整月。相合只表区间相交，事项仍待核。');
    }
    D07(){
      const s=this.s,run=this.run('D2C'),sid=run?.run_id,list=L.parseTimeline(run?.reply,{run_id:sid});
      const i=this.index('layer',list.length),x=list[i],mine=s.mine?.[sid]||{};
      const top=line(sel('preset',models,this.preset,'服务')+this.picker('D2C')+
        (run?btn('reveal',s.reveal?'遮住标注':'揭开标注',s.reveal):btn('call:D2C',W.isWeb(this.preset)?'录入网页版':Model.state().mode==='live'?'现场调用':'取回放',false,this.waiting)));
      this.layer={run,x};
      if(this.tab===3)return pair(title('逐句标注的提示')+`<p>每一句后面用方括号标注。［材料：位置］表示依据在我给你的材料中，请写出位置。［自知］表示依据是你自己的知识。［推测］表示这是你的推断。</p>`+note('讲义 2.3　·　可选中文本复制'),
        title('两段材料互相矛盾时')+note('Hou 等，WikiContradict（2024）。取维基百科 253 例冲突，人评五个模型。需推理才能发现的矛盾尤其容易被略过。')+
        note('由事实冲突类推到史学解释之争，仍须另证。俾斯麦回忆录原段待核。'));
      if(this.tab===2){
        const values=s.toyB||toyB,j=this.index('toy',10);
        const pairs=toyA.map((a,n)=>({item_id:n,label_a:a,label_b:values[n]})),ag=L.agreement(pairs,toyKeys);
        this.scoring={ag,pairs,index:'toy',tab:2};
        return pair(title('十处异文 · 教学构造')+steps('toy',j,10,'例')+
          line('甲　'+toyA[j]+'　乙 '+sel('toy',Object.fromEntries(toyKeys.map(t=>[t,t])),values[j],'乙的标注'))+
          metrics(ag),matrix(ag)+note('行看甲，列看乙。点数字查例。pₑ 是各类行、列占比乘积之和。'));
      }
      if(!x)return top+pair(title('先看同一份 D2C')+note(h(this.message||'D2B 与 D2C 是两次运行，步骤可能不同。先遮住 D2C 的自标，再逐条判断。')),
        title(run?'未识别出时间线':'还没有这份记录')+note('从材料说明导入本机包，或回 D06 选“年表＋标注”。')+
        line(jump('D06','看时间线')+btn('go:2','试算十例')));
      const pairs=list.map((v,n)=>({item_id:n,label_a:mine[v.step_id],label_b:v.label}));
      const ag=L.agreement(pairs,labels);
      this.scoring={ag,pairs,index:'layer',tab:0};
      if(this.tab===1)return top+(!s.reveal?title('揭开标注后再比较。'):pair(
        title('甲为学生，乙为模型')+metrics(ag)+note('只计双方都标的步骤。相同的标法也可能有误。'),
        matrix(ag)+note('点数字回看这组步骤。对角线以外是分歧。')));
      const date=x.label_date||x.date_raw,source=M.text('inada-chronology-1890')||'';
      const hits=L.dateHits(source,date);
      this.row={from_page:'D07',run_id:sid,model_says:x.date_raw+' '+x.action,reason:'模型标注 '+(x.label||'未标')+' '+(x.label_date||'')+'，学生标注 '+(mine[x.step_id]||'未标')+'。待核年表。'};
      return top+pair(steps('layer',i,list.length,'步骤')+title(h(x.date_raw))+this.chunk('item'+i,x.action,54)+
        line('我选 '+choice('label',labels,labels.indexOf(mine[x.step_id]))),
        !s.reveal?title('模型标注已遮住')+note('看年表能否支持整句话。自知、推测只作待查线索。'):
        title('模型 · '+h(x.label||'未标'))+(x.label==='材料'?this.chunk('ref'+i,date,38)+
          note(!source?'未载入年表录文。':!L.monthDayForms(date).length?'日期无法识别，须手核。':!hits.length?'未找到该月日写法，须另查。':'月日命中 '+hits.length+' 处。人名和动作还要再核。'):'')+
          line((x.label==='材料'?btn('yearbook:'+date,'查录文'):'')+btn('sheet','送入对照单')))+
        note('只比较同一份 D2C 的同一步。');
    }

    D08(){
      const s=this.s,a=s.a||'inoue-kaigo-draft',b=s.b||'chokugo-seibun';
      const text=(id,key)=>id==='own'?s[key]||'':M.text(id)||'';
      const A=text(a,'ta'),B=text(b,'tb'),unit=s.unit||'char',algorithm=s.algorithm||'difflib',normalize=s.normalize||[];
      if(this.tab===3){
        const j=this.index('reason',3),col=r=>title(h(r.label))+this.chunk('why'+j+r.label[0],r.reasons[j],62)+note(h(r.source));
        return steps('reason',j,3,'看依据')+pair(col(S.firstDraft.kaigo),col(S.firstDraft.inada))+
          note('芳川文书本未录全文。程序指出差别，先后须另证。 '+jump('D17','LCS 逐格演算')+'　'+jump('D18','校勘记'));
      }
      const error=!A.trim()||!B.trim()?([a,b].includes('inoue-kaigo-draft')&&!M.has('inoue-kaigo-draft')?
        '海後复原本须导入本机包，也可改选自填文字。':'请填入两段文字。'):
        A.length>4000||B.length>4000||A.length*B.length>4000000?'请截取较短的对应段落，两本各限 4000 个码元，长度乘积不超过 400 万。':'';
      const res=error?null:L.align(A,B,{unit,algorithm,normalize});
      const summary=res?strip(stat(res.stats.a,'甲 · '+(unit==='char'?'字':'词')),stat(res.stats.b,'乙 · '+(unit==='char'?'字':'词')),
        stat(res.stats.equal,'相同单位'),stat(res.stats.variants,'异文处数')):note(error);
      this.match={res,A,B,a,b};
      if(!this.tab){
        const col=(name,k,id,v)=>line(title(name)+sel(k,wits,id,name+'本'))+
          (id==='own'?edit('t'+k,v,'输入'+name+'本文字',3):this.chunk('wit'+k,v||'未载入录文。',54))+
          note(id==='own'?'自填试算，引用需另核来源。':id==='inoue-kaigo-draft'?'《海後宗臣著作集》第十卷第 370–371 页。除去添改的复原文本，录文待核。':'国立公文書館藏《教育勅語》原本，1890 年 10 月 30 日。');
        return pair(col('甲','a',a,A),col('乙','b',b,B))+summary;
      }
      if(this.tab===1)return pair(title('每次只改一个条件')+
        line(sel('unit',{char:'逐字',word:'按词'},unit,'比对单位')+sel('algorithm',{difflib:'difflib',lcs:'LCS'},algorithm,'对齐算法'))+
        line(Object.entries(norms).map(([key,t])=>btn('norm:'+key,t,normalize.includes(key))).join(''))+
        note('仅归一比较用的字形。中日文分词随浏览器版本而异。'),
        title('甲乙对齐')+summary+(res?bar(res.stats.equal,Math.max(res.stats.a,res.stats.b))+
          note('相同单位 ÷ 较长一方的单位数。两本均略过空白。')+line(btn('go:2','逐处读异文')):line(btn('go:0','回两本'))));
      if(!res)return summary+line(btn('go:0','回两本'));
      const standard=a==='inoue-kaigo-draft'&&b==='chokugo-seibun',near=standard&&s.eight!==false;
      const list=near?res.variants.filter(v=>{
        const lo=v.a_span?.[0]??res.unitsA[v.a_units[0]]?.start??A.length;
        const hi=v.a_span?.[1]??lo;
        return S.alignEight.some(k=>A.slice(Math.max(0,lo-4),hi+4).includes(k)||v.a_text.includes(k.slice(0,2)));
      }):res.variants;
      const j=this.index('variant',list.length),v=this.variant=list[j];
      const column=(key,name)=>{
        const span=v[key+'_span'],str=v[key+'_text'];
        return line(title(name+'　'+(span?span.join('–'):'空位'))+btn('src:'+key,'回'+name+'本'))+
          this.chunk('var'+key+j,str||'此处无字',64);
      };
      return line((standard?btn('eight',near?'八处附近':'全部',near):'')+
        note('显示 '+list.length+' / '+res.variants.length+' 处')+btn('tei','导出 TEI'))+
        (v?steps('variant',j,list.length,v.variant_id+' · '+v.op)+pair(column('a','甲'),column('b','乙')):
          title(near?'八处附近未检出异文，请切到全部。':'按当前设置没有异文。'))+
        note('原文 UTF-16 下标从 0 起，右端不含。TEI 导出全部对齐片段，归一后相同处取甲本。');
    }
    original(key){
      const {res,A,B,a,b}=this.match,isA=key==='a',v=this.variant,t=isA?A:B;
      const at=v[key+'_span'],pos=(isA?res.unitsA:res.unitsB)[v[key+'_units'][0]]?.start??t.length;
      readAt((isA?'甲本':'乙本')+' · '+v.variant_id,t,at?.[0]??pos,at?.[1]??pos,
        wits[isA?a:b]+'　'+(at?'异文下标 '+at.join('–'):'空位在下标 '+pos+' 前，末尾按全长计'));
    }
    tei(){
      const {res,A,a,b}=this.match;
      const data=L.toTEI(res,A,[{id:'A',label:wits[a]},{id:'B',label:wits[b]}]);
      const xml='<div xmlns="http://www.tei-c.org/ns/1.0">'+data+'</div>';
      download('w10-align.tei.xml',xml,'application/xml');
    }
    passage(key,raw){
      const pages=[''];
      for(const word of (raw||'此处无字').split(' ')){
        const i=pages.length-1;
        if(pages[i].length+word.length>78)pages.push(word);
        else pages[i]+=(pages[i]?' ':'')+word;
      }
      const j=this.index(key,pages.length);
      return '<div class="rd-piece" lang="de">'+h(pages[j])+'</div>'+(pages.length>1?steps(key,j,pages.length,'段'):'');
    }
    D09(){
      const s=this.s;
      if(!this.tab){
        const i=this.index('job',4),[task,who,record,pages]=S.division[i];
        return pair(title('版本比对的四个步骤')+
          ['定单位','列异文','分类型','作判断'].map((v,k)=>btn('job:'+k,'0'+(k+1)+'　'+v,k===i)).join(''),
          title(task)+`<p class="rd-step">${who}</p>`+note(i===1?'按选定规则逐项对齐。记录版本、程序和设置。':record)+
          line(pages.split('、').map(p=>jump(p,p)).join('　')))+
          note('陈垣论理校，“最高妙者此法，最危险者亦此法。”只凭文理推断，容易漏看本子间的实际差异。');
      }
      if(this.tab===1)return pair(title('直接列异文')+note('Beshero-Bondar　·　Balisage 2023')+
        '<p>ChatGPT 和 Claude 对读《弗兰肯斯坦》几个本子，漏标点、漏词序变化，也把相同处报成异文。</p>'+
        note('项目由编者标明比对单位，再交 CollateX 对齐。'),
        title('对齐以后再分类')+note('Turnbull　·　Rdgai 2025')+
        '<p>阿拉伯语《约翰福音》第 8 章，800 多处异文。每类给 10 例时，Claude 3.5 Sonnet 准确率达 91.4%。</p>'+
        note('换文献要重新验证。此处练习沿用固定的 C02A 回答。'));
      const rows=window.W10_EMS_TABLE,ids=rows.map(x=>x.id),ex=s.ex||[],mine=s.mine||{},run=this.run('C02A');
      const {ag,model,pairs}=L.scoreVariants(run?.reply,ids,cats,mine,ex);
      const i=this.index('ems',rows.length),v=this.ems=rows[i],id=v.id;
      this.scoring={ag,pairs:pairs.map(p=>({...p,item_id:ids.indexOf(p.item_id)})),index:'ems',tab:2};
      const top=line(sel('preset',models,this.preset,'服务')+this.picker('C02A')+note('示例 '+ex.length+' / 4')+(run?btn('record:C02A','记录'):''));
      if(this.tab===3)return top+pair(title('以你的标注作参照')+metrics(ag)+
        note('排除示例后剩 '+(ids.length-ex.length)+' 处。只计双方都有单一类别的项目。'),
        (run?matrix(ag,['删','转述','语气','事实'])+note('行看学生，列看模型。点数字回看异文。'):
          title('未载入 C02A')+note('请导入本机记录，再核双方标注。'))+
        note('示例只从评分中排除。模型没读过你选的示例。'));
      return top+steps('ems',i,rows.length,id+' · '+v.op)+
        pair(title('甲　阿贝肯原电')+this.passage('ema'+i,v.a),
          title('乙　俾斯麦新闻稿')+this.passage('emb'+i,v.b))+
        line(sel('category',Object.fromEntries(['',...cats].map(c=>[c,c||'我来定类'])),mine[id]||'','学生分类')+
          btn('example',ex.includes(id)?'移出示例':'列为示例',ex.includes(id),!ex.includes(id)&&(ex.length>=4||!mine[id])))+
        note('C02A　'+h(model[id]||(run?'缺项、重复或类别不明':'待载入'))+'　·　可比 '+ag.N+' 处　κ '+fmt(ag.kappa))+
        note('GHDI，1870 年 7 月 13 日。按词与标点对齐。'+jump('D10','查两本及中译'));
    }
    grade(v){
      const s=this.s,id=this.ems.id,mine={...s.mine},xs=new Set(s.ex);
      if(v===null){if(xs.has(id))xs.delete(id);else xs.add(id);}
      else if(v)mine[id]=v;
      else{delete mine[id];xs.delete(id);}
      const rec=T.get();
      rec.varlabels=rec.varlabels.filter(r=>!(r.variant_id===id&&r.labeler==='student'));
      if(mine[id])rec.varlabels.push({variant_id:id,category:mine[id],labeler:'student',is_example:xs.has(id)});
      this.save({mine,ex:[...xs]});
    }
  }
  for(const name of ['chengwen-lab','chain-lab','layers-lab','align8-lab','division-lab'])register(name,class extends Examine{});
})();
