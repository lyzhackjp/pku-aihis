/* 第十三周 D05–D09　候选，未经教师确认。训练只在 D07 本机运行。 */
(() => {
  'use strict';
  const {register, pageById, esc:h} = window.Deck;
  const {D, through, train, num, pct, study} = window.W13;
  const {First, btn,row,note,group,select,pair,metric,table,field,brief,remember,folds}=study;
  const {W13_NDLCONV:N, W13_AUG:A}=window;
  Object.assign(brief,{
    标签:'给每个训练样本配的答案。识读任务里就是依一定规范写的录文。',
    长尾:'少数类别很常见，大量类别各自只出现几次。',
    标注噪声:'答案标错或标准不一致，都会让训练样本传递互相矛盾的信息。',
    预处理:'在读入之前，按模型要求整理图像、文字和标签。',
    特征:'描述材料的一项信息，如行图的宽度。',特征工程:'人先选择并计算用来描述材料的特征。',
    表示学习:'网络在训练中自己学出描述输入的方式。',对话模板:'把提问和回答排列成模型约定的输入格式。',
    过拟合:'训练表现继续改善，在没见过的材料上却变差。',早停:'根据验证成绩决定何时停止训练。',
    分组划分:'同一本书或同一位书写者的样本整组放进同一份。',
    数据增强:'在不改变答案的前提下变换原样本，增加训练材料。',合成数据:'按规则生成新样本，如用字体把文字印成图。',
    从零预训练:'从随机参数开始，用大批材料学习一般规律。',继续预训练:'在已有模型上，用领域材料接着做预训练。',
    后训练:'预训练之后，进一步训练模型按要求作答。',灾难性遗忘:'适应新任务之后，原有能力显著下降。'
  });
  const heading=t=>`<h2>${t}</h2>`;
  const answer=t=>`<div class="f-answer">${t}</div>`;
  const rate=x=>pct(x,2);
  const ramp=(labels,values,max,selected=-1)=>`<div class="s-bars">${labels.map((x,i)=>
    `<div class="${i===selected?'s-sel':''}"><b>${x}</b><i class="f-scale"><i style="width:${100*values[i][0]/max}%"></i></i><b>${values[i][1]}</b></div>`).join('')}</div>`;
  const check=(s,limits)=>{for(const [k,n] of Object.entries(limits))if(!Number.isInteger(s[k])||s[k]<0||s[k]>=n)s[k]=0;};
  class Page extends First{
    get labels(){return pageById(this.pid).steps;}
    act(k,v){if(Object.hasOwn(this.start(),k))this.set({[k]:+v});}
  }

  class Traits extends Page {
    title='史料数据的四个特点';
    from(){return '2.1　·　'+['B3 回放','字频统计','B3、B6 回放','B7 回放','标签核对 v0.2','本机草稿'][this.s.step];}
    start(){return {norm:0,model:0,task:0};}
    clean(){check(this.s,{norm:3,model:2,task:2});}
    words(){return ['标签','长尾','标注噪声'];}
    view(){
      const s=this.s,L=D.longtail,R=through.get();
      if(s.step===0){
        const m=D.ocr.models.find(x=>x.key==='hk_zs').cer, a=[m.content,m.no_punct,m.fold_voicing];
        return heading('同一份录文，怎样算读错？')
          +group('norm',['去标记','再去句读','再合清浊'],s.norm)
          +ramp(['去注音等标记','再去句读','清浊、踊字归一'],a.map(v=>[v,rate(v)]),.15,s.norm)
          +answer(['注音、返点等结构标记不计。训练时如果删去这些标记，模型也可能丢掉标注它们的能力。',
            '再去掉标点。分数变了，模型没有重新读图。','再合并清音与浊音，统一踊字。要研究原字形，哪些差异必须保留？'][s.norm])
          +note('honkoku-ocr 零样本 · 同一批 1,000 行，标准录文和输出按同一规则处理。');
      }
      if(s.step===1){
        const points=L.counts.map((n,i)=>`${(i*600/(L.counts.length-1)).toFixed(2)},${(118-110*Math.log10(n)/3).toFixed(2)}`).join(' ');
        return heading(`${num(L.n_types)} 种字，有多少只见一次？`)
          +`<figure><svg class="s-freq" viewBox="-2 0 605 125" role="img" aria-label="按频次从多到少。纵轴为次数的常用对数">${[0,1,2,3].map(n=>`<path d="M0 ${118-n*110/3}h600" stroke="#bccbc7"/>`).join('')}<polyline stroke="#096761" stroke-width="3" fill="none" points="${points}"/></svg>
          <figcaption>从左到右按频次递减。横线自下而上为 1、10、100、1,000 次。</figcaption></figure>`
          +pair(metric(`至少 ${L.common_min} 次`,L.n_common_types+' 种',`占 ${num(L.n_chars)} 个字次的 ${pct(L.chars_in_common/L.n_chars)}`),
            metric('只出现一次',L.n_single+' 种',`占全部字种的 ${pct(L.n_single/L.n_types)}`))
          +note('CODH 测试集 1,000 行 · 前八位（次）　'+L.top.slice(0,8).map(([x,n])=>x+' '+n).join('　'));
      }
      if(s.step===2){
        const [x,y]=s.model?['p_18','p_18_lv']:['hk_zs','hk_ft'];
        const rows=[x,y].map(k=>L.by_model.find(z=>z.key===k));
        return heading('微调后，哪些字读得更准？')
          +group('model',['honkoku-ocr','PaddleOCR-VL 1.8'],s.model)
          +table(['同一千行','常用字','罕见字','总字错误率'],rows.map((m,i)=>[i?s.model?'双路 LoRA':'全参 3 轮':'零样本',rate(m.by_freq.common),rate(m.by_freq.rare),rate(m.cer)]))
          +answer(s.model?'零样本时常用字错读比例更高。总字错误率还算多写的字，可以超过 100%。':'总体字错误率降了，罕见字错读比例却升了。人名、地名中有哪些字值得单查？')
          +note(`清浊归一后，常用字出现至少 20 次，共 ${num(rows[0].chars.common)} 字次，罕见字 ${num(rows[0].chars.rare)} 字次。分列只计替换和删除。参见 ocr_metrics.py。`);
      }
      if(s.step===3){
        const m=D.split.codh.mean;
        return heading('验证时，模型见过这部书吗？')
          +pair(metric('留一整部书',rate(m.by_book_mean),'验证图来自未见过的书'),metric('随机抽字图',rate(m.random_mean),'训练和验证可能来自同一部书'))
          +answer('同书的刻工、纸墨和扫描条件往往相近。要读新书，留书验证更接近实际用途。')
          +row(btn('go','D01','D01 看七部书')+btn('go','D07','D07 亲自划分'))+note('CODH 字图 · 七组各三次的平均验证准确率。');
      }
      if(s.step===4)return heading('找得到依据，判断就对了吗？')
        +pair(metric('《宋史》列传','138 篇','智能体起草标签，按卷划分'),metric('依据逐字核对','879 条','程序检查均能在原文中找到'))
        +answer('同一段文字，有人当作实授，有人当作追赠。程序能找到这段话，官职如何标注还得回到上下文核对。')
        +note('实授与追赠为教学举例。少量错标也可能影响小样本训练，应抽查并记录分歧。');
      return heading('给自己的材料留一份记录')+group('task',['来源与规范','长尾与抽查'],s.task)
        +(s.task?field('tail','可能少见的字或类别',R.tail)+field('noise','抽查哪些标签，怎样记录分歧？',R.noise)
          :field('source','材料来源与许可',R.source)+field('norm','照录还是归一？写下你的规范。',R.norm))
        +row(btn('entry','through','查看贯穿记录')+btn('go','D18','查看模型卡'))+note('输入即记在本浏览器。来源与许可也供模型卡使用。');
    }
  }
  register('w13-traits',Traits);

  class Convert extends Page{
    title='48 行录文怎样变成训练数据？';
    start(){return {run:0,pic:0,order:0,load:1};}
    from(){return '2.2　·　演示②　D23_cloud 回放';}
    words(){return this.s.step===1?['预处理','特征','特征工程','表示学习']:['预处理','标签','对话模板'];}
    clean(){check(this.s,{run:3,pic:N?.image.examples.length||1,order:3,load:2});}
    view(){
      if(!N)return answer('未载入行图记录。请检查 w13-ndl.js 后刷新。');
      const s=this.s, c=N.charset, sp=N.split, l=N.load;
      if(s.step===0){
        const x=N.steps[s.run];
        return group('run',['① 照说明书','② 改文件名','③ 移字表'],s.run)
          +heading(x.t+`　<span class="${x.ok?'':'f-warn'}">${x.ok?'成功':'失败'}</span>`)
          +`<pre class="s-run">$ ${h(x.cmd)}\n${h(x.out)}</pre>`+answer(h(x.note))
          +note('两书各取 24 行。出处页可核说明与代码的四处出入。');
      }
      if(s.step===1){
        const p=N.image.examples[s.pic];
        return row(select('pic','行图',N.image.examples.map((x,i)=>`${i+1} · ${x.text.slice(0,7)}`),s.pic)+note('第 2 至 6 例供进阶对读'))
          +`<div class="s-turn"><img src="${p.img_before}" alt="转换前的原行"><div><h3>${p.before.join(' × ')} → ${p.after.join(' × ')} 像素</h3><img src="${p.img_after}" alt="转换后的横行"><p>${h(p.text)}</p></div></div>`
          +note(N.image.rule)+note('宽 × 高。图按比例展示，训练时还要调到指定尺寸。D08 继续看横排增强。');
      }
      if(s.step===2)return heading(`字表有 ${num(c.size)} 字，仍漏掉了什么？`)
        +note(`查两部书的全部 ${c.lines} 行，其中 ${c.bad_lines} 行有表外字。另抽 48 行做转换。`)
        +`<div class="s-lines">${c.examples.map(t=>`<p>${[...t].map(x=>c.bad_chars.includes(x)?`<mark>${x}</mark>`:h(x)).join('')}</p>`).join('')}</div>`
        +answer('对应表 mappingskanji 为空，转换时照录。到「读入」再找“杦”。');
      if(s.step===3)return heading('固定种子 0，验证行就固定了吗？')
        +group('order',['原文件次序','按名排序','倒序'],s.order)
        +table(['验证行号','共 2 行'],sp.orders[s.order].val.map((x,i)=>[i+1,h(x)]))
        +answer('48 行按 95∶5 抽签，46 行训练。文件排序改变，同一次抽签就会抽中不同的行。')
        +note(`同文「${sp.dup.text}」可能分到两份。行号 ${sp.dup.ids.join('、')}。`);
      if(s.step===4)return heading('文件里有 46 行，读进来几行？')
        +group('load',['PARSeq 默认','NDL 配置'],s.load)
        +answer(`<strong>${l.rows[s.load].kept} / 46 行</strong>${s.load?'关闭两项处理，行都在。再看字。':'去空白、正规化都开启。分解后只留 ASCII，日文标签被清空。'}`)
        +(s.load?`<div class="s-lines"><p>写入　${h(l.changed.from).replace('杦','<mark>杦</mark>')}</p><p>读出　${h(l.changed.to)}</p></div>`+note('图上仍有“杦”。读入时按字表过滤，标签里少了一个字。'):note('改用 NDL 配置，核对读出的标签。'));
      return heading('从说明书回到代码')+table(['检查项','说明书','实际'],[
        ['脚本名','convertkotensekidata2lmdb.py','convertndlocrdata2lmdb.py'],['字表目录','configs/','configs/charset/'],['验证目录','validdata','valdata'],['配置名','main_tiny256','main_tiny384 / 512 / 768']])
        +note(`${N.meta.repo} · ${N.meta.commit.slice(0,7)} · ${N.meta.script} · PARSeq ${N.meta.parseq_commit.slice(0,7)}`)+note(N.meta.run)+note('D23_cloud_20261207 为运行记录名。演示③见 D08。');
    }
  }
  register('w13-ndl-conv',Convert);

  const engines=['auto','webgl','pure'], datasets=['codh','glyph'];
  const tags=['book','random'];
  function plan(s){
    const rounds=k=>s.brief?1:train.EP[k].split;
    return {set:s.set,group:s.group,seed:s.seed,engine:s.engine,brief:s.brief,
      webgl:rounds('webgl'),pure:rounds('pure')};
  }
  const stamp=s=>JSON.stringify(plan(s));
  function complete(r){
    return tags.every(t=>{
      const a=r.curves[t],u=a.at(-1)?.update;
      return a.length===r.epochs&&a.every((x,i)=>x.e===i+1&&Number.isFinite(x.loss)&&Number.isFinite(x.sec)&&x.val>=0&&x.val<=1&&Number.isFinite(x.val))
        &&u&&Number.isFinite(u.before)&&Number.isFinite(u.after)&&u.before!==u.after;
    });
  }
  async function webglRun(r,d,split,report){
    const {TF}=train, seed=r.plan.seed;
    for(const tag of tags){
      if(r.stopped)return;
      const net=TF.init(d.nc,100+seed);
      try{
        const key=net.train.at(-1), w=net.P[key], before=Float32Array.from(await w.data());
        await TF.train(net,d,split[tag].tr,{epochs:r.epochs,lr:.001,bs:64,seed:seed+99,stop:()=>r.stopped,
          onEpoch:async(e,loss,sec)=>{
            const val=await TF.acc(net,d,split[tag].va), after=await w.data();
            let i=0;
            for(let j=1;j<after.length;j++)if(Math.abs(after[j]-before[j])>Math.abs(after[i]-before[i]))i=j;
            report(tag,{e:e+1,loss,sec,val,update:{key,i,before:before[i],after:after[i]}});
          }});
      }finally{TF.dispose(net);}
    }
  }
  function workerRun(r,d,split,report){
    return new Promise((resolve,reject)=>{
      const w=train.makeWorker();
      const end=err=>{w.terminate();r.cancel=null;if(err)reject(err);else resolve();};
      r.cancel=()=>end();
      w.onerror=w.onmessageerror=()=>end(Error('计算线程中断'));
      w.onmessage=({data:m})=>{
        if(m.type==='epoch')report(m.tag,{e:m.e+1,loss:m.loss,val:m.val,sec:m.sec,update:m.update});
        if(m.type==='done')end();
      };
      try{w.postMessage({cmd:'split',X:d.X,Y:d.Y,nc:d.nc,split,epochs:r.epochs,lr:.001,bs:64,seed:r.plan.seed});}
      catch(err){end(err);}
    });
  }
  const splitMemo='D07:split:v1';
  function curves(r){
    const label=["留组","随机"];

    const plot=tags.map((t,i)=>{
      const a=r.curves[t],p=a.map(x=>[45+435*x.e/r.epochs,151-140*x.val]);
      return `<g stroke="${i?'#aa4323':'#096761'}" fill="${i?'#aa4323':'#096761'}"><polyline points="${p.join(' ')}" stroke-width="3" fill="none" ${i?'stroke-dasharray="6 4"':''}/>${p.map(([x,y])=>i?`<rect x="${x-4}" y="${y-4}" width="8" height="8"/>`:`<circle cx="${x}" cy="${y}" r="4"/>`).join('')}</g>`;
    }).join('');
    return `<svg class="s-plot" viewBox="0 0 520 188" role="img" aria-label="每轮验证准确率。圆点留组，方块随机。"><g fill="#385463" font-size="17">
      ${[0,50,100].map(n=>`<text x="0" y="${157-n*1.4}">${n}%</text><path d="M45 ${151-n*1.4}h435" stroke="#a5b9bb"/>`).join('')}
      <text x="43" y="176">0</text><text x="480" y="176" text-anchor="end">第 ${r.epochs} 轮</text></g>${plot}</svg>`
      +row(tags.map((t,i)=>`<b class="s-key">${i?'■':'●'} ${label[i]} ${r.curves[t].length}/${r.epochs}　${rate(r.curves[t].at(-1)?.val)}</b>`).join(''));
  }
  class Split extends Page{
    title='两种划分，两个分数';
    from(){return '2.3　·　演示⑧　'+(this.s.step===2?'本机与教师机回放':'本机计算');}
    words(){return this.s.step===1?['验证集','过拟合','早停','测试集']:['训练集','分组划分','数据泄漏'];}
    start(){return {set:'codh',group:1,engine:'auto',seed:0,brief:0};}
    clean(){
      const s=this.s;
      if(!datasets.includes(s.set))s.set='codh';
      if(!engines.includes(s.engine))s.engine='auto';
      check(s,{seed:3,brief:2,group:D.split[s.set].books.length});
      const r=window.Deck.store.get(splitMemo,null);
      try{
        if(r?.phase==='done'&&typeof r.revision==='string'&&/^[0-9a-f]{16}$/.test(r.revision)
          &&Number.isFinite(r.sec)&&[r.tr,r.va,r.inTrain].every(Number.isInteger)&&JSON.stringify(r.plan)===stamp(s)&&['webgl','pure'].includes(r.kind)
          &&r.epochs===r.plan[r.kind]&&complete(r))this.run={...r,recalled:true};
      }catch{ /* 无效旧记录不进入课堂比较。 */ }
    }
    get busy(){return this.run?.phase==='running';}
    onShow(){
      if(this.run&&!this.busy&&JSON.stringify(this.run.plan)!==stamp(this.s))this.clear();
      this.render();
    }
    clear(){this.run=null;window.Deck.store.del(splitMemo);}
    disconnectedCallback(){this.stop();}
    stop(){
      if(!this.busy)return;
      this.run.stopped=true;this.run.cancel?.();this.render();
    }
    act(k,v){
      if(k==='stop')return this.stop();
      if(this.busy)return;
      if(k==='start')return this.go();
      if(!['set','group','engine','seed','brief'].includes(k))return;
      const prev=stamp(this.s);
      const next=k==='set'?{set:datasets[+v],group:1}:{[k]:k==='engine'?engines[+v]:+v};
      if(stamp({...this.s,...next})===prev)return;
      this.clear();this.set(next);
    }
    async go(){
      if(this.busy)return;
      this.clear();
      const t=performance.now(),p=plan(this.s);
      const r=this.run={phase:'running',plan:p,stopped:false,curves:{book:[],random:[]}};
      this.set({step:1,word:''});
      this.querySelector('[data-do="stop"]')?.focus();
      try{
        const d=await train.getData(p.set);
        if(!r.stopped){
          const sp=train.splitByGroup(d,p.group,p.seed);
          if(!sp.book.va.length||!sp.book.tr.length||d.groups[p.group]!==D.split[p.set].books[p.group])throw Error('字图分组不符');
          const eng=await train.pickEngine(p.engine);
          r.kind=eng.kind;r.fallback=!!eng.why;r.epochs=p[r.kind];
          r.tr=sp.book.tr.length;r.va=sp.book.va.length;r.revision=d.meta.sha256;
          r.inTrain=sp.random.tr.filter(i=>d.G[i]===p.group).length;
          this.render();
          const report=(tag,x)=>{if(!r.stopped){r.curves[tag].push(x);this.render();}};
          if(!r.stopped)await (r.kind==='pure'?workerRun:webglRun)(r,d,sp,report);
          if(!r.stopped&&!complete(r))throw Error('更新或成绩不完整');
        }
        r.phase=r.stopped?'stopped':'done';
      }catch(err){r.phase=r.stopped?'stopped':'error';r.error=err.message;}
      r.sec=(performance.now()-t)/1000;
      if(JSON.stringify(r.plan)!==stamp(this.s))this.clear();
      else if(r.phase==='done')window.Deck.store.set(splitMemo,r);
      const focused=this.querySelector('[data-do="stop"]:focus');
      this.render();
      if(focused)this.querySelector('[data-do="start"]')?.focus({preventScroll:true});
    }
    view(){
      const s=this.s,ref=D.split[s.set],unit=train.SETS[s.set].unit,book=ref.books[s.group],r=this.run;
      const done=r?.phase==='done', p=plan(s), isBook=s.set==='codh';
      const runButton=this.busy?btn('stop',0,r.stopped?'正在停止':'停止训练'):btn('start',0,r?'重新训练':'开始训练');
      const summary=`留${unit} ${book}　·　种子 ${s.seed}`;
      const status=!r?'还未训练':r.phase==='error'?'训练失败，请检查本机资源后刷新，或换用纯 JS。':
        r.stopped?'已取消，本次不计分':!r.kind?'正在准备字图与引擎':`${r.recalled?'上次完成 · ':done?'本次完成 · ':'训练中 · '}${r.kind==='pure'?'纯 JS':'TF.js WebGL'}${r.fallback?'（自动回退）':''}${done?' · '+Number(r.sec).toFixed(1)+' 秒':''}`;
      const controls=row(runButton+`<span role="status">${h(status)}</span>`);
      if(s.step===0){
        const n=isBook?800:880,k=ref.books.length;
        return heading('要认新'+unit+'，怎样留出验证图？')
          +`<div class="s-controls">${[select('set','材料',['CODH · 七书十字','合成 · 四字体十一字'],datasets.indexOf(s.set)),
            select('group','留出的'+unit,ref.books,s.group),select('engine','计算',['自动','TF.js WebGL','纯 JS'],engines.indexOf(s.engine)),
            select('seed','种子',[0,1,2],s.seed),select('brief','轮数',['常规','试跑各 1 轮'],s.brief)].join('').replaceAll('<select ',this.busy?'<select disabled ':'<select ')} </div>`
          +pair(...['整组留出','按图随机'].map((label,i)=>`<b>${label}</b><div class="f-books" style="--fraction:${100/k}%">${ref.books.map((_,j)=>`<i class="${i?'mixed':j===s.group?'out':''}">${j+1}</i>`).join('')}</div>`))
          +note(`示意图中棕色为验证。各用 ${num((k-1)*n)} 张训练、${n} 张验证。${isBook?'CODH · CC BY-SA 4.0':'公开字体合成字图，仅供比较字体'}。`)
          +controls+note(`两种划分分别从相同初值训练。WebGL 各 ${p.webgl} 轮，纯 JS 各 ${p.pure} 轮。试跑只看流程。`);
      }
      const lead=row(`<b>${h(summary)}</b>`+note(r?.epochs?`每组 ${Number(r.epochs)} 轮　·　${num(r.tr)} 训 / ${num(r.va)} 验`:'两次训练依次运行'));
      if(s.step===1)return lead+(r?.kind&&(done||this.busy)?curves(r):answer(r?.error?h(r.error):'圆点看整组留出，方块看随机抽图。每轮用验证集算一次准确率。'))
        +controls+note(done?'到「比分」看同序随机折，到「参数」查更新。':'选完方法后，最终评估还需要另留测试集。');
      if(s.step===2){
        const [,a,b]=folds(ref)[s.group];
        const v=tags.map(t=>done?r.curves[t].at(-1).val:null);
        const scores=(t,x,y)=>[t,rate(x),rate(y),x==null||y==null?'—':((y-x)*100).toFixed(2)];
        return lead+heading('验证准确率相差多少？')
          +table(['来源','留'+unit,'随机','差值¹'],[scores(done&&r.recalled?'上次本机':'本机',...v),scores('教师机',a,b)])
          +note(`¹ 随机减留组，单位为百分点。${isBook?'B7':'B9'} · 教师机 PyTorch 25 轮，三个种子的均值。随机第 ${s.group+1} 组按序对照，并非只考这${isBook?'部书':'种字体'}。`)
          +answer((s.brief?'试跑只看流程。':'')+`将来要${train.SETS[s.set].unseen}，先看整组留出一列。两列验证图数相同，题目不同。`)+controls;
      }
      const timing=k=>D.browser_ref.filter(x=>x.impl===k).at(-1).steady_mean.toFixed(2);
      const steps=done?tags.flatMap(t=>r.curves[t]):[];
      return lead+heading('进阶 · 参数真的变了吗？')
        +(done?table(['末层偏置','训练前','末轮后'],tags.map((t,i)=>{
          const u=r.curves[t].at(-1).update;
          return [(i?'随机':'留组')+' ['+Number(u.i)+']',u.before.toFixed(5),u.after.toFixed(5)];
        }))+note(`各取 fc2.b 变化最大的一项。Adam · 学习率 0.001 · 每批 64。平均每轮训练 ${(steps.reduce((a,x)=>a+x.sec,0)/steps.length).toFixed(2)} 秒，不含验证。字图版本 ${r.revision}。`)
          +note(`所选组有 ${num(r.inTrain)} 张进入随机训练，整组留出时为 0 张。`):answer('完成两次训练后，比较最后一层偏置在训练前后的数值。'))
        +note(`计时参考 · B10 教师机浏览器字图每轮 WebGL ${timing('tfjs-webgl')} 秒、纯 JS ${timing('pure')} 秒。本组材料 PyTorch 约 ${ref.sec_per_epoch.toFixed(2)} 秒。`)+controls;
    }
  }
  register('w13-train',Split);

  const ops=['自动对比度','直方图均衡','黑白反转','旋转','减少色阶','亮部反转','加亮后反转','饱和度','对比度','亮度','水平错切','垂直错切','左右平移','上下平移','模糊','噪点'];
  const geo=[3,10,11,12,13];
  const opName=x=>ops[A.meta.ops.indexOf(x.op)]+(x.args?.length?' '+x.args.join('、'):'');
  function originals(i,src,caption){
    return `<div class="s-gallery"><figure><img src="${i.orig}" alt="原图"><figcaption>原图 · ${i.size.join(' × ')}</figcaption></figure>
      <figure><img src="${src}" alt="增强图"><figcaption>${h(caption)}</figcaption></figure></div>`;
  }
  class Augment extends Page{
    title='增强以后，录文还对得上吗？';
    from(){return '2.4　·　演示③　D23_cloud 回放';}
    start(){return {im:0,op:10,combo:0,geo:1};}
    words(){return ['数据增强','合成数据','标签'];}
    clean(){check(this.s,{im:3,op:16,combo:8,geo:5});}
    view(){
      if(!A)return answer('未载入增强记录。请检查 w13-aug.js 后刷新。');
      const s=this.s,i=A.images[s.im],ink=i.ink,m=A.minhon;
      const label=select('im','录文',A.images.map(x=>x.text),s.im);
      const cite=note('CODH 日本古典籍字形数据集 · CC BY-SA 4.0　/　PARSeq 1902db0');
      if(s.step===0){
        const o=i.single[s.op], vals=Object.entries(ink.single).filter(([k])=>k.startsWith(o.op+'(')&&k.endsWith('|A'));
        return row(label+select('op','操作',ops,s.op))+originals(i,o.img,opName(o)+' · '+o.out_size.join(' × '))
          +answer(vals.length?`竖排原图做这种变换，墨迹剩下 ${vals.map(([k,v])=>k.slice(k.indexOf('(')+1,k.indexOf(')'))+' 时 '+rate(v)).join('，')}。`:
            '这项操作改变颜色、明暗或清晰度。请对着上方录文逐字核读。')+cite;
      }
      if(s.step===1){
        const c=i.combo[s.combo],m=A.meta;
        return row(label+select('combo','种子',i.combo.map((_,j)=>j<2?j:'进阶 '+j),s.combo))
          +originals(i,c.img,'组合结果 · 种子 '+s.combo)
          +`<div class="s-combo">${c.steps.map(x=>`<span class="${x.skipped?'skip':''}">${h(opName(x))} · ${x.skipped?'跳过':'生效'}</span>`).join('')}</div>`
          +note(`从 ${m.ops.length} 种中抽 ${m.num_layers} 次，各有 ${pct(m.prob,0)} 概率生效，强度 ${m.magnitude}。`)+cite;
      }
      if(s.step===2)return row(label)+heading('同一行，转横以后损失多少？')
        +table(['各 500 次','平均保留','损失超两成'],['A','B'].map((k,j)=>[j?'B 转横':'A 竖排',rate(ink[k].mean_kept),rate(ink[k].share_lost_over_20pct)]))
        +answer('把墨迹单独做成一张图，照样旋转、错切或平移，比较变换前后的墨迹总量。这里仅统计几何变换。')
        +note('这里只看选中的一行。「分组」换用另两部书的 48 行。')+cite;
      if(s.step===3)return heading('行越长，越容易把字推出画面吗？')
        +note('みんなで翻刻 · CC BY-SA 4.0　/　D06 转横、缩小后的行图，各抽 500 次，只统计几何变换。')
        +ramp(m.bins.map(b=>b.label+' · '+b.n+' 行'),m.bins.map(b=>[b.lost20,rate(b.lost20)]),.15,2)
        +answer(`按宽高比分组。${m.n} 行合计，损失超过两成墨迹的占 ${rate(m.lost20)}。最后一组只有 1 行。`)
        +row(btn('go','D06','回看转换')+note('墨迹损失不等于识读错误率。'));
      const o=A.meta.ops[geo[s.geo]];
      const records=Object.keys(ink.single).filter(k=>k.startsWith(o+'(')&&k.endsWith('|A')).map(k=>k.split('|')[0]);
      return row(label+select('geo','变换',geo.map(j=>ops[j]),s.geo))
        +heading('单次变换后，还剩多少墨迹？')
        +table(['强度 5','A 竖排','B 转横'],records.map(k=>[k.slice(k.indexOf('(')),rate(ink.single[k+'|A']),rate(ink.single[k+'|B'])]))
        +answer('以垂直错切 0.1 为例，每往右 1 像素，上下挪 0.1 像素。图宽为图高的 4 倍，右端挪 0.4 个图高。宽为 10 倍，就挪了整整一个图高。')
        +note('PARSeq · strhub/data/augment.py　默认输入 128 × 32。增强对训练成绩的影响还需另测。')+cite;
    }
  }
  register('w13-augment',Augment);

  const routes=[
    ['从零预训练','从随机参数开始','大量无标注文字或图文','全部参数','Lüshi-1840 用 12,262 部书，约十亿参数。小模型也需要研究团队投入算力。'],
    ['继续预训练','从已有模型接着学','某个领域的大批无标注文字','全部或大部分参数','“荀子”兼用古今汉语。SikuRoBERTa 用《四库全书》全文。需要相应的训练算力。'],
    ['有监督微调','后训练 · 按示例作答','输入和期望输出配成对','全参数或只训 LoRA','个人可用 LoRA。本课把《宋史》列传做成问答，训练集共 120 段。'],
    ['偏好与强化学习','后训练 · 比较回答或检验对错','人的排序或可检验的答案','全参数或只调整部分参数','如 DeepSeek-R1、Tülu 3。大规模训练多由模型发布方承担。见 D11。']
  ];
  const picks=['不训练（提示、检索、限定格式）','LoRA 有监督微调','继续预训练','偏好或强化学习','从零预训练'];
  class Layers extends Page{
    title='训练的三个层次';
    from(){return '3.1　·　'+['讲义示例','讲义与训练记录','讲义 · 案例 C-08','B7b 回放','本机草稿'][this.s.step];}
    words(){return this.s.step===3?['微调','LoRA','灾难性遗忘']:['从零预训练','继续预训练','后训练'];}
    start(){return {which:2,date:0};}
    clean(){check(this.s,{which:4,date:2});}
    act(k,v){
      if(k!=='pick')return super.act(k,v);
      const choice=picks[+v];remember('layer',through.get().layer===choice?'':choice);this.render();
    }
    view(){
      const s=this.s;
      if(s.step===0){
        const a=routes[s.which];
        return heading('训练从哪里开始？')
          +`<div class="s-routes">${['从零预训练','继续预训练','后训练'].map((x,i)=>`<div><small>${i+1}　${x}</small>${(i<2?[i]:[2,3]).map(j=>btn('which',j,routes[j][0],j===s.which)).join('')}</div>`).join('')}</div>`
          +answer(`<h3>${a[1]}</h3>${a[2]} → ${a[3]}`)+note(a[4])+note('三种起点可按任务选用，已有模型也可以直接微调。');
      }
      if(s.step===1){
        const n=D.sft.user_chars+D.sft.asst_chars;
        return heading('三次训练各用了多少字？')
          +ramp(['Lüshi-1840','荀子','本讲微调'],[[Math.log10(1.28e9),'12.8 亿'],[Math.log10(4e9),'约 40 亿'],[Math.log10(n),num(n)]],10,2)
          +note(`条长按字数的常用对数绘制。前两例据讲义 3.1。微调数 ${num(D.sft.user_chars)} ＋ ${num(D.sft.asst_chars)}，即 ${D.sft.n} 段提示与回答之和。`)
          +answer(`“荀子”的字数约为本讲微调的 ${num(Math.round(4e9/n))} 倍。另看参数，Codex 操作的那次 LoRA 训练只更新了 ${h(D.codex.checks.train.trainable_pct)}%。`);
      }
      if(s.step===2)return heading('说“只读到 1840 年”，凭什么？')
        +group('date',['初次筛书','重建书目后'],s.date)
        +pair(metric('目标','1840 年','只用此前成书的材料'),metric('审计所见',s.date?'仍有晚出材料':'1644 年',s.date?'换一套标记查出，几种探针都没检出。':'初筛所得的截止年，却混进了 20 世纪的文字。'))
        +answer('一部书成于何时？所用版本的增补、注疏又成于何时？只问模型几个问题，不能替代书目和版本核验。')
        +note('据讲义 3.1 · Alex Liu 的 Lüshi-1840 研究。');
      if(s.step===3){
        const a=D.adapt_ref.codh.summary;
        return heading('参数改得越多，旧书就忘得越多？')
          +table(['做法','可训练参数','新书','旧书降幅¹'],[['full','全参数'],['last','只训末层'],['lora_fc1_r2','fc1 秩 2'],['lora_fc1_r4','fc1 秩 4']].map(([k,t])=>[t,num(a[k].trainable),rate(a[k].new_acc),(100*a[k].forget).toFixed(2)]))
          +note('¹ 适配前减适配后，单位为百分点。教师机 ·《雨月物語》每字 15 张，三次均值。末两项用 LoRA。')
          +answer('只训末层比 fc1 秩 2 更新的参数少，旧书成绩反而降得更多。更新位置也变了。')
          +row(btn('go','D12','D12 做单次实验')+note('进阶 · 扩充甲七'));
      }
      const chosen=through.get().layer;
      return heading('你的任务，准备改动哪一层？')
        +`<div class="s-picks">${picks.map((x,i)=>btn('pick',i,x,x===chosen)).join('')}</div>`
        +answer(chosen?'已记入贯穿记录　'+h(chosen):'先试提示、检索或限定格式，再决定是否训练。')
        +row(btn('entry','through','查贯穿记录')+note('再点已选项取消。'));
    }
  }
  register('w13-layers',Layers);
})();
