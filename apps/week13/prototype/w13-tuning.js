/* 第十三周 D10、D11、D13–D15。候选，未经教师确认。 */
(() => {
  'use strict';
  const {register,esc:h,pageById,store}=window.Deck;
  const {D,through:T,num,pct,gb,study,diffMark}=window.W13;
  const {First,btn,row,note,group,select,pair,table,brief,remember}=study;
  const C=D.c04, R=C.runs, P=D.ocr.pages[0], G=D.gui;
  const M=Object.fromEntries(D.ocr.models.map(x=>[x.key,x]));
  const fields=Object.keys(C.example.zs);
  const q=t=>`<h2>${t}</h2>`, box=t=>`<div class="f-answer">${t}</div>`;
  const keys=['hk_zs','hk_ft','p_18','p_18_lv'];
  const names=['honkoku 原','honkoku 调','VL 1.8 原','VL 1.8 调'];
  const lines=i=>group('line',P.lines.map((_,j)=>j+1),i);
  const link=()=>btn('entry','through','查贯穿记录');
  const choices=(k,a)=>row(a.map(v=>btn(k,v,v,T.get()[k]===v)).join(''));
  const rate=x=>pct(x,2);
  const ranges=(s,limits)=>{
    for(const [k,n] of Object.entries(limits))if(!Number.isInteger(s[k])||s[k]<0||s[k]>=n)s[k]=0;
  };
  const pieces=(str,n)=>Array.from(str).reduce((a,c,i)=>{
    if(i%n===0)a.push('');a[a.length-1]+=c;return a;
  },[]);
  function passage(str,i,n,segments){
    const a=segments||pieces(str,n);
    return row(btn('part',i-1,'上一段',null,i===0)+`<b>分屏 ${i+1} / ${a.length}</b>`+btn('part',i+1,'下一段',null,i>=a.length-1))
      +`<div class="t-text">${h(a[i])}</div>`;
  }
  Object.assign(brief,{
    有监督微调:'给出输入与期望输出，训练模型按样例作答。',
    偏好优化:'比较几个回答的好坏，据此调整模型的输出倾向。',
    奖励模型:'从人的选择中学习给回答打分。',
    可验证奖励:'按事先写明的规则核对答案后给分。',
    组相对策略优化:'同题多答，用组内相对得分引导参数更新。',
    近端策略优化:'PPO 用裁剪等办法减小策略更新幅度过大的风险。',
    直接偏好优化:'用成对的选择训练模型，直接提高选中回答的相对偏好。',
    价值模型:'估计从当前状态出发还能得到多少回报。',
    损失曲线:'将训练各步的误差指标连成线，分开看训练集和验证集。',
    超参数:'训练前选定的设置，如学习率和每批条数。',
    秩:'LoRA 中两个小矩阵共用的中间维数。'
  });
  class Lesson extends First{
    get labels(){return pageById(this.pid).steps;}
    act(k,v){
      if(['where','unpublished','verifiable'].includes(k)){
        remember(k,T.get()[k]===v?'':v);this.render();return;
      }
      this.set({[k]:+v});
    }
  }

  // 3.2　展示整条样本，另用全训练集字数说明掩码。
  const S=D.sft, A=JSON.parse(S.example.assistant), items=Object.keys(A);
  const quiz=[
    ['按固定格式抽出字、籍贯和出身','适合','字段和取值规则都能用样例说明。'],
    ['查一部未刊日记里某天写了什么','先检索','几百对问答不足以保证事实准确。可在本机查原文。'],
    ['按自己的规范录くずし字行图','适合','把一张行图和按规范写好的录文配成一对。'],
    ['让一段史料解释更深刻','暂不适合','先说清判断标准，才能挑选训练样本和检验效果。']
  ];
  class Sft extends Lesson{
    from(){return '3.2　·　训练样本与回放';}
    start(){return {sample:0,item:items.indexOf('享年'),part:0,mask:true,ans:'',test:0};}
    clean(){
      ranges(this.s,{sample:3,item:items.length,part:pieces(S.example.user,112).length,test:2});
      if(!/^[0-3](,[0-3])*$/.test(this.s.ans))this.s.ans='';
    }
    words(){return ['有监督微调','标签','训练集'];}
    act(k,v){
      if(k==='mask')return this.set({mask:v==='1'});
      if(k==='reveal'){
        const a=new Set(this.s.ans.split(',').filter(Boolean));
        if(a.has(v))a.delete(v);else a.add(v);
        return this.set({ans:[...a].join(',')});
      }
      super.act(k,v);
    }
    view(){
      const s=this.s;
      if(!s.step){
        const k=items[s.item],a=A[k];
        return q('“年七十五”该填在哪一格？')+group('sample',['一对问答','输入全文','逐项输出'],s.sample)
          +(!s.sample?pair('<small>输入　·　《宋史》卷三二八《安燾傳》</small><p>按下列欄位抽取主傳傳主的資訊，輸出 JSON……</p><p>……閱再歲，始復通議大夫，還洛卒，<mark>年七十五</mark>。</p>',
           '<small>期望输出　·　享年</small><strong>七十五</strong><p>依據　'+h(A.享年.依據)+'</p><p>判斷　'+h(A.享年.判斷)+'</p>'):
            s.sample===1?passage(S.example.user,s.part,112):
            row(select('item','回答中的字段',items,s.item))+box(`<div class="t-code">${h(JSON.stringify({[k]:a},null,2))}</div>`))
          +note('train.jsonl 第 84 行 · SS328-02 第 2 段 · 提示与回答合计字数最少的一条。');
      }
      if(s.step===1){
        const total=S.user_chars+S.asst_chars,n=s.mask?S.asst_chars:total;
        return q('哪些字用来计算损失？')+group('mask',['提示和回答','只算回答'],+s.mask)
          +`<div class="t-mask"><span class="${s.mask?'skip':''}" style="flex:${S.user_chars}">提示　${num(S.user_chars)}</span><span style="flex:${S.asst_chars}">回答　${num(S.asst_chars)}</span></div>`
          +box(`<strong>${num(n)} ÷ ${num(total)} ≈ ${pct(n/total,1)}</strong>${s.mask?'仍读入提示，只在回答处计算损失。本次训练采用此法。':'提示里的抽取指令和传文也参与计算。'}`)
          +note('训练集共 '+S.n+' 段。这里按字数示意，训练时按词元计算。');
      }
      if(s.step===2)return q('哪件事有明确的期望输出？')+quiz.map(([task,answer,why],i)=>
        row(btn('reveal',i,task,s.ans.split(',').includes(String(i)))+(s.ans.split(',').includes(String(i))?`<span>${answer}　${why}</span>`:''))).join('')
        +note('教学构造 · 逐个点开判断，再点收回。');
      return q('格式写对了，内容也对了吗？')+group('test',['格式与取值','进阶 · 分开看空项'],s.test)
        +table(s.test?['模型','有值 124 格','空值 129 格']:['模型','合法 JSON','严格正确率'],R.map(r=>[r.label,...(s.test?[r.by_gold_value.has.strict,r.by_gold_value.none.strict]:[r.format_valid,r.macro_strict]).map(x=>pct(x,1))]))
        +note('B2、B4 · 23 段 × 11 项。格式按段检查，取值按格检查。空项的来由须回查标注规范。')
        +row(btn('go','D13','查《韓琦傳》'));
    }
  }
  register('w13-sft',Sft);

  // 3.3　沿用课堂简化规则。距离和分母都按码点计。
  const methods=[
    ['RLHF','人给回答排序','训练奖励模型打分','用 PPO 等方法调整模型','早期 ChatGPT 一类对话模型'],
    ['DPO','人选出较好的回答','把选中和拒绝的回答配对','直接优化相对偏好','Tülu 3'],
    ['RLVR','先定判分规则','程序核对每个回答','用得分引导训练','DeepSeek-R1、Tülu 3'],
    ['GRPO','同一题生成多个回答','规则或奖励模型给分','用组内差别引导训练','DeepSeekMath、DeepSeek-R1']
  ];
  const norm=x=>[...(x||'').normalize('NFD').replace(/[゙゚]/g,'').normalize('NFC').replace(/[。、・，．〇○◯●「」『』（）\s]/g,'').replace(/[〱〲ゝゞヽヾ]/g,'ゝ')];
  function score(gold,pred,mode){
    const a=norm(gold),b=norm(pred);
    let prev=Array.from({length:b.length+1},(_,i)=>i);
    a.forEach((c,i)=>{
      const row=[i+1];
      b.forEach((d,j)=>row.push(Math.min(prev[j+1]+1,row[j]+1,prev[j]+(c!==d))));
      prev=row;
    });
    const e=prev.at(-1);
    return [e,mode==='exact'?Number(!e):Math.max(0,1-e/Math.max(1,a.length))];
  }
  function advantage(r){
    const m=r.reduce((x,y)=>x+y)/r.length,sd=Math.sqrt(r.reduce((x,y)=>x+(y-m)**2,0)/r.length);
    return {m,sd,a:r.map(x=>sd?(x-m)/sd:0)};
  }
  const params=[
    [['rho','新旧概率比 ρ',.2,2.5,.05,1.5],['eps','裁剪幅度 ε',.05,.5,.05,.2],['A','优势 A',-2,2,.1,1]],
    [['dw','选中回答',-2,2,.1,.5],['dl','拒绝回答',-2,2,.1,-.5],['beta','系数 β',.05,1,.05,.1]]
  ];
  class Reward extends Lesson{
    title='偏好与奖励';
    from(){return '3.3　·　回放与实际计算';}
    start(){return {method:0,line:0,mode:'exact',r:'1,0,0,1,0,1,1,0',algo:0,...Object.fromEntries(params.flat().map(([k,,,,,v])=>[k,v]))};}
    clean(){
      const s=this.s;
      ranges(s,{method:4,line:P.lines.length,algo:2});
      if(!/^[01](,[01]){7}$/.test(s.r))s.r=this.start().r;
      if(s.mode!=='cer')s.mode='exact';
      const saved=store.get('page:'+this.pid,{});
      // 原四栏的最后一栏是验证。新版多存 method 和 algo，进阶仍按序号 3 恢复。
      if(saved?.step===3&&!Object.hasOwn(saved,'method')&&!Object.hasOwn(saved,'algo'))s.step=4;
      for(const [k,,lo,hi,step,d] of params.flat()){
        const v=saved?.[k];s[k]=Number.isFinite(v)&&v>=lo&&v<=hi&&Math.abs(Math.round((v-lo)/step)-(v-lo)/step)<1e-7?v:d;
      }
    }
    words(){
      if(this.s.step===3)return this.s.algo?['直接偏好优化','偏好优化']:['近端策略优化','价值模型'];
      return this.s.step===2?['组相对策略优化','价值模型']:['可验证奖励','奖励模型','偏好优化'];
    }
    act(k,v){
      if(k==='mode')return this.set({mode:+v?'cer':'exact'});
      if(k==='flip'){
        const r=this.s.r.split(',');r[v]=r[v]==='0'?'1':'0';return this.set({r:r.join(',')});
      }
      super.act(k,v);
    }
    edit(t){
      const k=t.dataset.knob;
      if(!k)return;
      this.set({[k]:+t.value},false);
      t.nextElementSibling.textContent=(+t.value).toFixed(2);
      this.querySelector('.t-math').innerHTML=this.formula();
    }
    formula(){
      const {algo,rho,eps,A,dw,dl,beta}=this.s;
      if(algo)return `<b>−log σ[β × (选中 − 拒绝)] = ${Math.log1p(Math.exp(-beta*(dw-dl))).toFixed(3)}</b>`
        +note('两项均为新模型与参照模型给该回答的概率之比取对数。差越大，损失越小。');
      const clip=Math.min(1+eps,Math.max(1-eps,rho));
      return `<b>min(ρA, clip(ρ) × A) = min(${(rho*A).toFixed(2)}, ${(clip*A).toFixed(2)}) = ${Math.min(rho*A,clip*A).toFixed(2)}</b>`
        +note(`把 ρ 限在 [${(1-eps).toFixed(2)}, ${(1+eps).toFixed(2)}] 得到第二项。${rho*A>clip*A?'取裁剪项。':'保留原项。'}试把优势改成负数。`);
    }
    view(){
      const s=this.s;
      if(!s.step){
        const [,a,b,c,d]=methods[s.method];
        return q('谁来判断回答的好坏？')+group('method',methods.map(x=>x[0]),s.method)
          +`<div class="t-path">${[a,b,c].map((t,i)=>`<article><small>0${i+1}</small><h3>${t}</h3></article>`).join('')}</div>`
          +box(['基于人类反馈的强化学习','直接偏好优化','可验证奖励的强化学习','组相对策略优化'][s.method]+'　·　'+d)
          +note('讲义 3.3 · GRPO 说明怎样利用一组得分。它可以采用不同的评分办法。');
      }
      if(s.step===1){
        const l=P.lines[s.line],n=norm(l.gold).length;
        return q('同一行，换规则后得几分？')+lines(s.line)+group('mode',['全对得 1','1 − 字错误率'],+(s.mode==='cer'))
          +`<p>标准　${h(l.gold)}</p>`+table(['输出','识读回放','距离','奖励'],keys.map((k,i)=>{
            const p=l.preds[k],[e,r]=score(l.gold,p,s.mode);return [names[i],h(p||'（空）'),e,r.toFixed(2)];
          }))+note(`B3、B5、B6 · CODH ${P.page}。略去句读、合并清浊和踊字，标准 ${n} 字。${s.mode==='exact'?'距离为 0 得 1，否则得 0。':'奖励取 0 和 1 − 距离 ÷ '+n+' 中较大者。'}`);
      }
      if(s.step===2){
        const r=s.r.split(',').map(Number),{m,sd,a}=advantage(r);
        return q('同题八答，哪几个高于平均？')+`<div class="t-group">${r.map((x,i)=>`<article><small>${i+1}</small>${btn('flip',i,x,!!x)}<i style="--bar:${Math.abs(a[i])*34}%;--side:${a[i]<0?'50%':'auto'}"></i><b>${a[i].toFixed(2)}</b></article>`).join('')}</div>`
          +box(`<b>平均 ${m.toFixed(3)}　总体标准差 ${sd.toFixed(3)}</b><p>${sd?'优势 =（奖励 − 平均）÷ 标准差':'同分，没有组内差别。分母为零，演示约定优势全取 0。'}</p>`)
          +note('教学构造 · 独立于识读四例。点 0 或 1 改奖励，下方显示各自的优势。简化演示省去裁剪与 KL 项。');
      }
      if(s.step===3)return q(s.algo?'两种回答的差距怎样影响损失？':'裁剪后该取哪一项？')+group('algo',['PPO','DPO'],s.algo)
        +params[s.algo].map(([k,name,lo,hi,step])=>`<label class="t-slide">${name}<input type="range" data-knob="${k}" min="${lo}" max="${hi}" step="${step}" value="${s[k]}"><output>${s[k].toFixed(2)}</output></label>`).join('')
        +`<div class="t-math f-answer" aria-live="polite">${this.formula()}</div>`+note('扩充甲六 · 教学算例，移动滑块重算。');
      return q('你的任务能交给程序判对错吗？')+pair('<h3>给定标准，可逐项核对</h3>识读与录文、干支与历表、引文与原句。','<h3>还要读史料</h3>解释是否合理，人物为何这样做。')
        +choices('verifiable',['能，写得出评分程序','部分能','不能'])+row(link())+note('选择存入本机贯穿记录。再点同一项可撤销。');
    }
  }
  register('w13-reward',Reward);

  // 4.2　按原回放取数。原文和字段按索引回读，不重新评分。
  const curve=(sets,mark)=>`<div class="t-curve">${window.W13.lineChart(sets.map(([name,pts],i)=>({name,pts,cls:'s'+(i+1)})),
    {w:400,h:145,ylab:'损失',xlab:'训练步数',ymin:0,marks:mark?[{x:mark,label:'选用'}]:[]})}</div>`;
  const duration=t=>Math.floor(Math.round(t)/60)+' 分 '+Math.round(t)%60+' 秒';
  const han=C.example;
  const citation='《宋史》卷三一二《韓琦傳》· 维基文库修订 1480739 · SS312-01';
  // 保留原标点与换行，优先在句末换屏。极长句才拆到逗号。
  function bySentence(str,limit){
    const chunks=[];
    let a=Array.from(str);
    while(a.length>limit){
      const prefix=a.slice(0,limit);
      let end=prefix.lastIndexOf('。')+1;
      if(end<limit/2)end=Math.max(end,prefix.lastIndexOf('，')+1,prefix.lastIndexOf('；')+1);
      chunks.push(a.splice(0,end||limit).join(''));
    }
    if(a.length)chunks.push(a.join(''));
    return chunks;
  }
  const excerpt=bySentence(han.passage,108);
  const rankPart=excerpt.findIndex(t=>t.includes('封儀國公'));
  const grade=x=>`<span class="t-${x.strict?'ok':x.lenient?'near':'wrong'}">${h(x.pred??'空')} · ${x.strict?'严格对':x.lenient?'仅宽松对':'错'}</span>`;
  class Finetune extends Lesson{
    title='微调前后';
    from(){return '4.2　·　演示⑤　课前回放';}
    start(){return {field:6,detail:0,part:0,line:0,ocr:0,cost:0,by:0};}
    clean(){
      const old=store.get('page:'+this.pid,{});
      if(old?.line==null&&Number.isInteger(old?.ocrLine))this.s.line=old.ocrLine;
      ranges(this.s,{field:fields.length,detail:2,part:excerpt.length,line:P.lines.length,ocr:4,cost:3,by:2});
    }
    act(k,v){
      if(k==='locate')return this.set({part:rankPart,detail:1});
      if(k==='start')return this.set({part:0});
      super.act(k,v);
    }
    words(){return [['零样本','测试集'],['LoRA','测试集'],['标签','零样本'],['流水线','视觉语言模型'],['损失曲线','超参数','早停']][this.s.step];}
    view(){
      const s=this.s,f=fields[s.field];
      if(s.step<2){
        const a=s.step?R:R.slice(0,3);
        return q(s.step?'1.7B 微调后超过 4B 原模型了吗？':'不训练，能抽对多少？')
          +row(group('by',['合计','进阶 · 单项'],s.by)+(s.by?select('field','字段',fields,s.field):''))
          +table(s.by?['Qwen3',f+' 严格', '答对段数']:['Qwen3','合法 JSON','严格','任命 F1'],a.map(x=>s.by?
            [x.label,rate(x.field_acc[f].strict),Math.round(x.field_acc[f].strict*23)+' / 23']:
            [x.label,pct(x.format_valid),pct(x.macro_strict),x.zaizhi.zaizhi_lenient.f1.toFixed(2)]))
          +note('王珪传抽取项目 · B2、B4 · 《宋史》训练 120 段，验证 21 段，测试 23 段。'+(s.by?'每段一项，按原标签严格核对。':'严格核 11 个单值字段，宰執任命另算宽松 F1。'));
      }
      if(s.step===2){
        const z=han.zs[f],a=han.ft[f];
        const panel=row(select('field','第一段',fields,s.field)+group('detail',['对照','原段'],s.detail));
        if(s.detail)return q('《韓琦傳》第一段')+panel
          +row(btn('start',0,'段首')+btn('locate',0,'定位封爵',s.part===rankPart))
          +passage(han.passage,s.part,108,excerpt)+note(citation+' · 共三段。');
        return q('《韓琦傳》这项为什么这样标？')+panel
          +(f==='封爵'?pair('<small>第一段　·　有记载，未取</small><p>遷昭文館大學士、監修國史，<mark>封儀國公</mark>。</p>',
            '<small>第二段　·　取末次封爵</small><p>太后還政，拜琦右僕射，<mark>封魏國公</mark>。</p>'):
            box(f==='出身'?'弱冠舉進士，名在第二。':f==='初任'?'授將作監丞、通判淄州，入直集賢院、監左藏庫。':f==='字'||f==='籍貫'?'韓琦，字稚圭，相州安陽人。':'此项在第一段的标签为空。可点“原段”核读传文。'))
          +table(['首段标注','4B 零样本','4B ＋ LoRA'],[[h(z.gold??'空'),grade(z),grade(a)]])
          +note(f==='封爵'?'v0.2 按全传末次封爵取魏國公。两次回答都有原文依据，按首段标签均算错。':f==='出身'?'严格要求字面相同。宽松判定允许一方包含另一方。':'按原记录逐项核对。')
          +row(btn('locate',0,'定位封爵')+note(citation));
      }
      if(s.step===3){
        const controls=group('ocr',['总分','行图','罕见字','视觉层'],s.ocr);
        if(s.ocr===0)return q('同一批行图，错误率降了多少？')+controls
          +table(['模型','零样本','微调后'],[['honkoku-ocr',rate(M.hk_zs.cer.fold_voicing),rate(M.hk_ft.cer.fold_voicing)],
            ['PaddleOCR-VL 1.8',rate(M.p_18.cer.fold_voicing),rate(M.p_18_lv.cer.fold_voicing)]])
          +box('前者全参数训练三轮，后者用 LoRA 调语言和视觉。起点不同，降幅和最终水平要分开看。')
          +note(`B3、B5、B6 · CODH ${num(M.hk_zs.n)} 行，归一清浊。插入也计错，错误率可超过 100%。`);
        if(s.ocr===1){
          const l=P.lines[s.line];
          const text=(label,str)=>`<div><b>${label}</b><p>${str}</p></div>`;
          return controls+lines(s.line)+`<div class="f-read"><img alt="第 ${s.line+1} 行" src="${h(l.img)}"><div>${text('标准',h(l.gold))}${keys.map((k,i)=>text(names[i],l.preds[k]?diffMark(l.gold,l.preds[k]):'（空）')).join('')}</div></div>`
            +note(`CODH ${P.page} · CC BY-SA 4.0 · 按字面对读，黄为替换，蓝点为遗漏，红为多出。`);
        }
        if(s.ocr===2)return q('总分变好，罕见字也更准吗？')+controls
          +table(['honkoku-ocr','微调前','微调后'],['common','rare'].map((k,i)=>[i?'罕见字':'常见字',rate(M.hk_zs.by_freq[k]),rate(M.hk_ft.by_freq[k])]))
          +note('B3、B5 · 测试集出现不到 20 次为罕见字。分组只算替换和遗漏，总分另算插入。');
        return q('勾选视觉训练，参数就变了吗？')+controls+table(['PaddleOCR-VL 1.8','字错误率'],
          ['p_18_lang','p_18_vis0','p_18_lv'].map((k,i)=>[['只调语言','加选视觉，未生效','逐层指定语言与视觉'][i],rate(M[k].cer.fold_voicing)]))
          +note('B6a–c · 前两组输出相同。核过工具只按预设名称找视觉模块，漏掉 visual，第三次逐层指定。');
      }
      const t=C.train,o=D.ocr.train,ctrl=group('cost',['抽取','验证损失','进阶 · 识读'],s.cost);
      if(!s.cost)return q('两次抽取训练各用了多少资源？')+ctrl
        +table(['模型','训练用时','内存峰值','选用步 / 总步'],Object.entries(t).map(([k,x])=>[k,duration(x.seconds),gb(x.peak_bytes),x.best.best_iter+' / '+x.best.last_iter]))
        +note('B4 · 教师 Mac，MLX-LM，LoRA，学习率 1e−5。按验证损失选用保存的版本。');
      if(s.cost===1)return q('4B 为什么选第 200 步？')+ctrl
        +curve([['4B 训练',t['4B'].curve.train],['4B 验证',t['4B'].curve.val],['1.7B 验证',t['1.7B'].curve.val]],t['4B'].best.best_iter)
        +note('B4 · 每 40 步保存。4B 第 200 和 240 步的验证损失均显示 0.019，原记录选第 200 步。第 360 步显示 0.020。');
      return q('哪次训练因时间限制停下？')+ctrl+table(['设置','用时'],[['honkoku-ocr 三轮',duration(o.hk_ft.seconds)],['VL 只调语言',duration(o.p_18_lang.seconds)],['VL 语言和视觉',duration(o.p_18_lv.seconds)]])
        +note('B5、B6 · honkoku-ocr 第 2 轮验证损失最低。语言与视觉合调时约 1.9 轮触及 75 分钟上限，验证损失仍在下降。');
    }
  }
  register('w13-finetune',Finetune);

  // 4.3　C-07 的配置与日志。保留界面输入、落盘字段和验证集例外。
  const gui=[
    ['模型','Model path','model_name_or_path','模型路径','model','模型 → 本机'],
    ['关闭思考','取消 Enable thinking','enable_thinking','模板','template','沿用模型模板'],
    ['LoRA 秩','LoRA rank','lora_rank','lora_rank','lora_rank','Rank'],
    ['LoRA alpha','LoRA alpha','lora_alpha','lora_alpha','lora_alpha','Alpha'],
    ['学习率','Learning rate','learning_rate','学习率','learning_rate','学习率'],
    ['每批条数','Batch size','per_device_train_batch_size','batch_size','per_device_train_batch_size','批大小'],
    ['梯度累积','Gradient accumulation','gradient_accumulation_steps','梯度累加','gradient_accumulation_steps','梯度累积'],
    ['最长长度','Cutoff length','cutoff_len','max_length','max_length','上下文'],
    ['步数','Extra arguments','max_steps','高级参数','max_steps','最大步数'],
    ['按卷留出验证集','Extra arguments','eval_dataset','其他高级参数','val_dataset','上传评估文件']
  ];
  const platforms=['LlamaFactory','ms-swift','Unsloth'];
  const defaults=[
    ['Val size 按比例随机抽，不能保证同卷材料不跨组。Enable thinking 默认勾选，重启后还要核路径是否被截断。','Apache-2.0 · 有监督微调、奖励模型、PPO、DPO，全参数、冻结、LoRA、QLoRA。'],
    ['预选 Qwen2.5-7B-Instruct，可能下载大模型。学习率 1e−4，累积 16，权重衰减 0.1，dropout 0.05。设备菜单只列 cpu。','Apache-2.0 · 支持 GRPO 等。这次网页端无法做 PPO。关掉界面仍须核实后台训练是否停止。'],
    ['秩和 alpha 均为 16，学习率 5e−5，长度 1,024，30 步，预热 5 步。选模型后改为 16 位 LoRA。','核心 Apache-2.0，界面 AGPL-3.0 · LoRA、QLoRA、全参数、GRPO、DPO。首次启动另装环境并设密码。']
  ];
  const procedure=[
    ['打开本机界面','bash runs/C07_gui/launch.sh lf'],
    ['核模型与模板','Model path 选本机 Qwen3-0.6B，取消 Enable thinking。'],
    ['选训练集','Dataset 选 w13_wanggui_train，共 120 段。'],
    ['设参数','LoRA rank 8，alpha 160，学习率 1e−5，批 1，累积 4，Cutoff 4096。'],
    ['另指定验证集','Extra arguments　'+G.lf.extra_args],
    ['核命令再训练','点“预览命令”，对照验证集名称和步数。开始后读损失曲线。'],
    ['保存记录','打开 training_args.yaml，逐项与界面核对，连同日志保留。正式测试另做。']
  ];
  class Gui extends Lesson{
    title='界面与配置';
    from(){return '4.3　·　演示⑨　C-07 回放';}
    start(){return {setting:9,tool:0,graph:0,op:0};}
    act(k,v){if(k==='config')return this.set({step:1,word:''});super.act(k,v);}
    clean(){ranges(this.s,{setting:gui.length,tool:3,graph:2,op:procedure.length});}
    words(){return ['验证集','超参数','LoRA'];}
    view(){
      const s=this.s,all=[G.lf,G.swift,G.unsloth];
      if(!s.step)return q('同样跑 50 步，哪些条件不同？')
        +table(['工具','后端','用时','验证损失'],all.map((x,i)=>[platforms[i],i<2?'MPS':'MLX',duration(x.seconds),x.eval.at(-1)[1].toFixed(4)]))
        +box('王珪传抽取项目，Qwen3-0.6B，训练 120 段、验证 21 段。前两家用 PyTorch，Unsloth 采用 16 位和 5 步预热。')
        +note(`2026-12-07 教师 Mac · LlamaFactory ${G.lf.version}、ms-swift ${G.swift.version}、Unsloth 桌面版。没有测试成绩。`);
      if(s.step===1){
        const [,u,a,v,b,c]=gui[s.setting];
        const config=(name,ui,k,x,file)=>{
          const value=String(x[k]).replace(/^~.*models--Qwen--([^/]+)\/snapshots\/(\w{7}).*$/,'$1 · $2');
          return `<small>${name}　·　${file}</small><h3>${h(ui)}</h3><p class="t-code">${h(k)} = ${h(value)}</p>`;
        };
        return q('点选的值存在哪里？')+row(select('setting','配置项',gui.map(x=>x[0]),s.setting))
          +pair(config(platforms[0],u,a,G.lf.args,'training_args.yaml'),config(platforms[1],v,b,G.swift.args,'args.json'))
          +box('Unsloth 界面　·　'+c)
          +note(s.setting===9?'按卷预先分好 21 段验证材料，另行指定。Val size 随机抽取无法保证按卷隔离。':'按记录列出字段和值。模型路径只列模型名与修订前七位。');
      }
      if(s.step===2)return q('哪些默认值需要改？')+group('tool',platforms,s.tool)
        +box(defaults[s.tool][0])+note('进阶 · 课前工具记录　'+defaults[s.tool][1])
        +row(btn('go','D07','查分组划分')+btn('config',1,'回查配置'));
      if(s.step===3){
        const k=s.graph?'train':'eval';
        return q(s.graph?'训练损失怎样变化？':'验证损失降了，抽取就更准吗？')+group('graph',['验证损失','训练损失'],s.graph)
          +curve(all.slice(0,s.graph?2:3).map((x,i)=>[platforms[i],x[k]]))
          +note(s.graph?'只列有逐步训练损失记录的两家。横轴为训练步数。':'第 25 和 50 步核验证集。损失下降不能代替测试集逐项评分。')
          +row(btn('go','D13','看抽取测试'));
      }
      return q('在教师机上怎样操作？')+group('op',procedure.map((_,i)=>i+1),s.op)
        +box(`<h3>${s.op+1}　${procedure[s.op][0]}</h3><p class="t-code">${h(procedure[s.op][1])}</p>`)
        +note('LlamaFactory 七步清单 · 现场另开教师机，受阻可回看本页的配置和曲线。本页不启动训练。');
    }
  }
  register('w13-gui',Gui);

  // 4.4　历史价目。只给出估算，不与任何服务连接。
  const questions=[
    ['code','要自己写代码吗？',[['不写','看 LlamaFactory、ms-swift 或 Unsloth 的界面。'],['写','可用 Transformers、PEFT、TRL 组合训练。XTuner 面向大规模训练。']]],
    ['hw','手头能用哪种硬件？',[['NVIDIA 显卡','按显存和框架支持选工具，先试一小批。'],['苹果电脑','MLX-LM、MLX-VLM。C-07 也试过三种界面。PaddleOCR-VL 训练另换了工具。'],['都没有','先查可用的校内设备。考虑租用之前，先核材料权限。']]],
    ['task','要训练模型做什么？',[['文本或视觉语言模型','可从三种界面或 Transformers 等工具入手，再核模型支持。'],['历史手稿识读','可查 kraken、honkoku-ocr、NDLOCR-Lite 的训练说明，以及 PaddleOCR 的工具。']]],
    ['out','材料可以离开本机吗？',[['不能','只用本机。'],['能','有权限时再考虑远端设备。']]]
  ];
  const prices=[['T4 小型',.4],['L4',.8],['A10G 小型',1],['A100 大型',2.5],['RTX 4090 · 24 GB',1.92],['A800 · 80 GB',7.36],['A100 · 80 GB',10.75]];
  class Cloud extends Lesson{
    title='在哪里训练';
    from(){return '4.4　·　条件选择与估价';}
    start(){return {code:'',hw:'',task:'',out:'',plat:2,hours:'2',retry:false};}
    clean(){
      ranges(this.s,{plat:prices.length});
      const old=store.get('page:'+this.pid,{});
      if(Number.isFinite(old?.hours))this.s.hours=String(old.hours);
      questions.forEach(([k,,opts])=>{if(!opts.some(([v])=>this.s[k]===v))this.s[k]='';});
    }
    words(){return ['LoRA','训练集','测试集'];}
    act(k,v){
      if(k==='next')return this.set({step:+v,word:''});
      if(k==='retry')return this.set({retry:!this.s.retry});
      const [key,,opts]=questions[this.s.step]||[];
      if(k==='pick'){
        const next=opts[+v][0];
        return this.set({[key]:this.s[key]===next?'':next});
      }
      super.act(k,v);
    }
    edit(t){
      if(!t.matches('[data-hours]'))return;
      this.set({hours:t.value},false);this.querySelector('.t-cost').innerHTML=this.cost();
    }
    cost(){
      const s=this.s,[,p]=prices[s.plat],u=s.plat<4?'美元':'元',n=Number(s.hours);
      if(!/^(?:\d+\.?\d*|\.\d+)$/.test(s.hours.trim())||!Number.isFinite(n)||n>Number.MAX_SAFE_INTEGER/(p*2*100))
        return '<b>请输入有效的非负小时数。</b>';
      return `<strong>${(p*n*(s.retry?2:1)).toFixed(2)} ${u}</strong>${n} 小时 × ${p.toFixed(2)} ${u}／小时${s.retry?' × 2 次':''}`;
    }
    warning(){
      const {unpublished,where}=T.get(),local=this.s.out==='不能'||unpublished==='是';
      if(unpublished==='是'&&this.s.out==='能')return '条件冲突 · 含未刊材料，按本课约定只用本机。';
      if(local&&where&&where!=='本机')return '地点冲突 · 材料只留本机，请重新选择训练地点。';
      if(local)return '只用本机。未刊档案、日记和录文不上传。';
      if(this.s.out!=='能'||unpublished!=='否')return '先核对材料许可和未刊标记。云端训练会把材料交给第三方。';
      return '本课举例有 Kaggle、Colab、魔搭、AutoDL 与付费训练平台。使用前另核授权。';
    }
    view(){
      const s=this.s;
      if(s.step===4)return q('进阶 · 如果完整重跑一次呢？')
        +row(select('plat','设备',prices.map(([n],i)=>(i<4?'HF Jobs ':'优云智算 ')+n),s.plat))
        +row(`<label>预计小时数 <input data-hours inputmode="decimal" value="${h(s.hours)}"></label>`+btn('retry',0,'失败重来一次',s.retry))
        +`<div class="t-cost f-answer" role="status">${this.cost()}</div>`
        +note('扩充丙五 · 2026-12-04 历史单价。仅算设备时费，未计存储。免费额度另核。')
        +note(this.warning());
      const [k,title,opts]=questions[s.step];
      const i=opts.findIndex(([v])=>v===s[k]);
      const head=q(title)+group('pick',opts.map(x=>x[0]),i);
      if(s.step===3)return head+row('<b>含未刊材料</b>'+choices('unpublished',['是','否']))
        +row('<b>计划地点</b>'+choices('where',['本机','学校或实验室服务器','云端租用']))
        +box(this.warning())+row(link()+btn('go','D16','核对云端会话'))
        +note('后两项写入本机贯穿记录。估价不上传材料，也不租用设备。');
      return head+`<div class="t-plan">${opts.map(([v,t],j)=>`<article class="${j===i?'active':''}"><h3>${v}</h3><p>${t}</p></article>`).join('')}</div>`
        +note(questions.map(([key,t],idx)=>this.labels[idx]+' · '+(s[key]||'待选')).join('　'))
        +row(btn('next',s.step+1,'下一问'));
    }
  }
  register('w13-cloud',Cloud);
})();
