/* 第十三周 D21 · 课前准备。候选，未经教师确认。
   页内状态只保留到刷新，跨次只写成功的测速摘要。 */
(() => {
  'use strict';
  const {register, store, esc:h} = window.Deck;
  const {train:T, study, num} = window.W13;
  const {First, btn, row, note, pair, metric, table} = study;
  const {TF, EP} = T;
  const standard = {webgl:{...EP.webgl}, pure:{...EP.pure}};
  const labels = ['准备','环境','字图','预热','测速'];
  const verbs = ['一键准备','检查','载入','预热','测速'];
  const empty = () => ({states:['待查','待载入','待预热','待测速']});
  const seconds = x => x<.01 ? '<0.01 秒' : x.toFixed(2)+' 秒';
  const engine = kind => kind==='webgl' ? 'WebGL' : '纯 JS';
  const positive = x => Number.isFinite(x) && x>0;
  function estimate(b, ep) {
    const per = b.sec/b.n;
    const d07 = 2*ep.split*b.n;
    const d12 = ep.base*b.old + ep.adapt*b.adapt*b.methods;
    return [d07,d12].map(n=>Math.max(1,Math.round(n*per)));
  }
  function rounds(on) {
    for(const [kind,values] of Object.entries(standard))
      for(const [key,n] of Object.entries(values))
        EP[kind][key] = on ? Math.max(1,Math.round(n/2)) : n;
  }

  // 原始数据包的修订号与随站解码后字节的摘要分列。
  const assets = {
    codh:[5600,10,7,'d36fe5efe3262c7f','ab94d3e6a939feb3eb13c9c66c9b59f094cc2b36d2cd07e197727529dd1fa730'],
    glyph:[3520,11,4,'4109c0977314a30f','3fd561df9f8c174751114216ab13fc892443eb916969a8f79443dcd7710af20d']
  };
  async function load(key) {
    const t=performance.now(), d=await T.getData(key);
    const [n,nc,g,rev,hash]=assets[key];
    const raw=Uint8Array.from(atob(d.meta.b64),c=>c.charCodeAt(0));
    if(d.N!==n || d.nc!==nc || d.groups.length!==g || d.meta.sha256!==rev ||
       raw.length!==n*1026 || d.X.length!==n*1024 || d.Y.length!==n || d.G.length!==n)
      throw Error('shape');
    const counts=new Uint32Array(nc*g);
    for(let i=0;i<n;i++){
      if(d.Y[i]>=nc||d.G[i]>=g)throw Error('labels');
      counts[d.G[i]*nc+d.Y[i]]++;
    }
    if(counts.some(v=>v!==n/(nc*g)))throw Error('groups');
    const verified=!!globalThis.crypto?.subtle;
    if(verified){
      const digest=await crypto.subtle.digest('SHA-256',raw);
      if([...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('')!==hash)
        throw Error('data');
    }
    return {n,nc,g,rev,verified,time:(performance.now()-t)/1000};
  }
  async function gpu(job,d,sp,warm) {
    const net=tf.tidy(()=>TF.init(d.nc,warm?7:100));
    try {
      const key=net.train.at(-1), w=net.P[key];
      const before=Float32Array.from(await w.data());
      const times=[];
      await TF.train(net,d,warm?sp.tr.slice(0,512):sp.tr,{
        epochs:warm?2:1,lr:.001,bs:64,seed:warm?1:99,stop:()=>job.stopped,
        onEpoch:async(e,loss,sec)=>times.push({sec,loss})
      });
      if(job.stopped) return;
      if(warm) return times.map(x=>x.sec);
      const after=await w.data();
      let i=0;
      for(let j=1;j<after.length;j++)
        if(Math.abs(after[j]-before[j])>Math.abs(after[i]-before[i]))i=j;
      return {...times[0],val:await TF.acc(net,d,sp.va),update:{key,i,before:before[i],after:after[i]}};
    } finally {TF.dispose(net);}
  }
  async function cpu(job,d,split) {
    const w=T.makeWorker();
    try {
      return await new Promise((resolve,reject)=>{
        job.cancel=()=>resolve(null);
        w.onerror=w.onmessageerror=()=>reject(Error('worker'));
        w.onmessage=({data:m})=>{
          if(m.type==='epoch' && m.tag==='book' && m.e===0)resolve(m);
          else reject(Error('epoch'));
        };
        w.postMessage({cmd:'split',X:d.X,Y:d.Y,nc:d.nc,split,epochs:1,lr:.001,bs:64,seed:0});
      });
    } finally {job.cancel=null;w.terminate();}
  }
  function checked(b) {
    const u=b?.update;
    return positive(b?.sec) && Number.isFinite(b.loss) && Number.isFinite(b.val) && b.val>=0 && b.val<=1 &&
      u?.key==='fc2.b' && Number.isInteger(u.i) && u.i>=0 && u.i<10 &&
      Number.isFinite(u.before) && Number.isFinite(u.after) && u.before!==u.after;
  }
  function summary(b,kind) {
    const [a,c]=estimate(b,standard[kind]);
    const at=new Date().toLocaleString('zh-CN',{hour12:false});
    return {at,summary:`${engine(kind)} 一轮 ${seconds(b.sec)}，默认 D07 约 ${a} 秒、D12 约 ${c} 秒`};
  }

  class Prep extends First {
    title='课前准备';
    labels=labels;
    info=empty();
    half=false;
    mode=0;
    start(){return {};}
    from(){return '演示⑧　·　本机实测';}
    words(){return ['训练集','验证集','微调'];}
    clean(){this.s.step=0;this.s.word='';}
    disconnectedCallback(){this.stop();}
    stop(){
      if(!this.job)return;
      this.job.stopped=true;
      this.job.cancel?.();
    }
    act(k,v){
      if(k==='run' && this.job)return this.stop();
      if(this.job)return;
      if(k==='mode' && this.mode!==+v){
        this.mode=+v;
        this.info=empty();
        this.render();
      }
      if(k==='half'){
        this.half=!this.half;
        rounds(this.half);
        // 顶栏用 replaceState 返回，不触发旧适配页的 hashchange。
        const page=document.querySelector('w13-adapt');
        if(page && !page.onShow){
          page.setAttribute('data-onshow','');
          page.onShow=()=>page.onReturn();
        }
        this.render();
      }
      if(k==='run')return this.run(+v);
    }
    // 重做某一项时不沿用依赖它的旧结果。
    async run(step) {
      const job=this.job={stopped:false};
      const i=this.info;
      const slide=this.closest('deck-slide');
      const watch=new MutationObserver(()=>{if(!slide.classList.contains('current'))this.stop();});
      watch.observe(slide,{attributes:true,attributeFilter:['class']});
      const wanted=step || 4;
      const pending=i.states.findIndex(s=>!['完成','免预热'].includes(s));
      const first=!step?1:pending<0?step:Math.min(step,pending+1);
      i.error='';i.bench=null;
      if(first<=3)i.warm=null;
      if(first<=2)i.sets=null;
      if(first===1)i.env=null;
      i.states.splice(first-1,4,...empty().states.slice(first-1));
      let n=first;
      try {
        for(;n<=wanted;n++){
          i.states[n-1]='进行中';
          this.render();
          if(n===1){
            const canvas=document.createElement('canvas');
            const gl=canvas.getContext('webgl2')?'WebGL 2':canvas.getContext('webgl')?'WebGL 1':'未检出';
            const e=await T.pickEngine(this.mode?'pure':'auto');
            if(!job.stopped)i.env={gl,kind:e.kind,label:e.label,why:!!e.why,
              browser:(navigator.userAgent.match(/(?:Edg|Chrome|Firefox|Version)\/\d+/)||['未报告'])[0],
              cores:navigator.hardwareConcurrency||'未报告',mem:navigator.deviceMemory?`约 ${navigator.deviceMemory} GB`:'未报告'};
          }else if(n===2){
            const a=await load('codh');
            if(!job.stopped){
              const b=await load('glyph');
              if(!job.stopped)i.sets=[a,b];
            }
          }else if(n===3 && i.env.kind==='pure'){
            i.states[n-1]='免预热';
            continue;
          }else{
            const d=await T.getData('codh'),split=T.splitByGroup(d,1,0);
            if(!job.stopped){
              const result=i.env.kind==='pure'?await cpu(job,d,split):await gpu(job,d,split.book,n===3);
              if(!job.stopped && n===3){
                if(result.length!==2||!result.every(positive))throw Error('warm');
                i.warm=result;
              }else if(!job.stopped){
                if(!checked(result))throw Error('bench');
                const sp=T.splitAdapt(d,6,15,0);
                i.bench={...result,n:split.book.tr.length,va:split.book.va.length,
                  old:sp.oldTrain.length,adapt:sp.adapt.length,methods:T.METHODS.filter(([k])=>k!=='none').length};
                const p=summary(i.bench,i.env.kind);
                store.set('prep',p);
                i.unsaved=store.get('prep',null)?.at!==p.at || store.get('prep',null)?.summary!==p.summary;
              }
            }
          }
          if(job.stopped)break;
          i.states[n-1]='完成';
        }
      }catch{
        i.error=['','检查失败，请改试纯 JS。','字图载入或校验失败，请检查本站文件并刷新。','预热失败，请到「环境」改试纯 JS。','测速未完成，请重试或看教师演示。'][n];
      }finally{
        watch.disconnect();
        if(job.stopped||i.error){
          i.states[n-1]=job.stopped?'已取消':'失败';
          if(job.stopped)i.error='已取消，未改上次记录。';
        }
        this.job=null;
        this.render();
      }
    }
    stages(){
      return `<div class="prep-route" aria-label="准备进度">${this.info.states.map((s,j)=>
        `<div data-state="${s}"><b>0${j+1}　${labels[j+1]}</b><span>${s}</span></div>`).join('')}</div>`;
    }
    timing(){
      const {bench:b,env}=this.info, ep=EP[env.kind];
      const current=estimate(b,ep), normal=estimate(b,standard[env.kind]);
      const width=Math.max(...normal);
      return `<div class="prep-times">${['D07　两种划分','D12　新书适配'].map((title,j)=>
        `<article><b>${title}</b><strong>约 ${current[j]} 秒</strong>
        <div aria-hidden="true"><i style="width:${100*current[j]/width}%"></i></div>
        <p>${j?`基础 ${ep.base} 轮，适配各 ${ep.adapt} 轮`:`两次各 ${ep.split} 轮`}</p>
        ${this.half?note(`默认约 ${normal[j]} 秒`):''}</article>`).join('')}</div>`;
    }
    view(){
      const i=this.info,b=i.bench,e=i.env,k=this.s.step;
      const active=i.states.indexOf('进行中')+1;
      const progress=active?`正在${verbs[active]}…`:'';
      const run=btn('run',k,this.job?'取消':k?'开始'+verbs[k]:verbs[k]);
      const practice=row(btn('go','D07','D07 两种划分 ↗')+btn('go','D12','D12 新书适配 ↗'));
      const last=store.get('prep',null);
      const old=typeof last?.summary==='string'&&last.summary.length<96&&typeof last.at==='string'&&last.at.length<32?
        note(`上次记录　${last.at}　${last.summary}。刷新后须重新准备。`):'';
      let body='';
      if(k===0){
        body=`<h2>${b?'按本机速度，两页各要等多久？':'这台电脑能跟上课堂训练吗？'}</h2>`+this.stages()
          +(b?this.timing()+note(`${engine(e.kind)} · ${num(b.n)} 张实测一轮 ${seconds(b.sec)}。按每张用时估算，不含验证及绘图。`)
            :`<p>用随课件的字图训练一轮，再估算两页用时。数据留在本机。</p>`
            +note('可一键完成，也可从「环境」开始分步做。没有 WebGL 时自动改用纯 JS。')+old);
      }else if(k===1){
        body='<h2>浏览器用哪种方式计算？</h2>'
          +row(['自动选择','只测纯 JS'].map((v,j)=>btn('mode',j,v,this.mode===j,!!this.job)).join(''))
          +(e?pair(metric('本次测速',h(engine(e.kind)),e.why?'TF.js 未能使用 WebGL，已转后台线程。':e.label),
            table(['浏览器报告','本机'],[['标识',h(e.browser)],['绘图接口',e.gl],['逻辑处理器',e.cores],['内存',e.mem]]))
            :note('自动选择会尝试随站的 TensorFlow.js 4.22.0 和 WebGL。纯 JS 在后台线程计算。'))
          +note('此处选择只管测速。D07、D12 可另选计算方式，两种方式的速度和成绩可能不同。');
      }else if(k===2){
        const source=['CODH くずし字 · CC BY-SA 4.0','中文合成字形 · 四款 OFL 字体'];
        body='<h2>两套字图都载入了吗？</h2>'
          +(i.sets?pair(...i.sets.map((x,j)=>metric(source[j],num(x.n)+' 张',`${x.g} ${j?'种字体':'部书'} × ${x.nc} 字 × ${x.n/(x.nc*x.g)} 张`)
              +note(`原包版本 ${x.rev}`)+note(`${x.verified?'字节校验通过':'只核结构及分组，未核摘要'} · ${x.time<.05?'已在内存，核对不足 0.05 秒':'载入与核对 '+seconds(x.time)}`)))
            :pair(...source.map((s,j)=>metric(s,j?'中文':'日文',j?'区分己、已、巳等形近字。':'按书分组，留出一整部书。'))))
          +note('32 × 32 像素。两套都可用于 D07 和 D12，本页只用 CODH 测速。刷新后须重新载入。');
      }else if(k===3){
        body='<h2>同样 512 张，两轮用时相差多少？</h2>'
          +(i.warm?`<div class="f-chart">${i.warm.map((sec,j)=>`<div><b>第 ${j+1} 轮</b><span class="f-scale"><i style="width:${100*sec/Math.max(...i.warm)}%"></i></span><b>${seconds(sec)}</b></div>`).join('')}</div>`
            +note(i.warm[0]<1?'第一轮已不足一秒，不能单凭这次计时判断原因。':'两轮都只量训练时间。')
            :`<p>${e?.kind==='pure'?'纯 JS 无需 WebGL 预热。':'WebGL 第一次计算可能要编译程序。先用小批字图训练两轮。'}</p>`)
          +note('B10 教师机每轮 4,800 张，首轮 10.5 秒、后续约 1.8 秒。这里用小样本，只比较本机两轮。刷新后须再准备。');
      }else{
        body='<h2>训练一轮，怎样估算两页用时？</h2>'
          +(b?`<p><b>${engine(e.kind)} · 一轮 ${seconds(b.sec)}</b>　验证准确率 ${(b.val*100).toFixed(1)}%　损失 ${b.loss.toFixed(3)}</p>`
            +note(`末层偏置 ${b.update.key}[${b.update.i}]　${b.update.before.toPrecision(5)} → ${b.update.after.toPrecision(5)}`)
            :'<p>用 D07 按书划分的训练集跑一轮，按每张用时估算两页训练时间。</p>')
          +table(['按 CODH 常规设置','每次训练的张数与次数'],[
            ['D07 划分','4,800 张 × 2 次'],['D12 基础','3,840 张 × 1 次'],['D12 适配','150 张 × 5 次']])
          +note('D07 留第 2 部书的 800 张验证，D12 留《雨月物語》，每字取 15 张。每次张数还要乘轮数。不训练的对照不计。')
          +note('B11 教师机曾估 65、64 秒，实测 68、73 秒。到「准备」看本机估时。');
      }
      const show=b && k===0;
      const change=btn('half',0,this.half?'恢复轮数':'本次轮数减半',this.half);
      const advice=show&&Math.max(...estimate(b,EP[e.kind]))>180?
        (this.half?'仍有一页超过 3 分钟，可看教师演示。':'有一页超过 3 分钟，可减半或看教师演示。'):'';
      const message=i.error||progress||advice||(k===0&&b?'已就绪':k?i.states[k-1]:'');
      const limitation=show?note((i.unsaved?'摘要未能保存。':'')+(this.mode?'两页需另选纯 JS。':'')+
        '减半按轮取整，刷新恢复。试跑、短训另计，成绩可能变化。'):this.half?note('本次已减半，刷新后恢复。'):'';
      return body+row(run+(show||(this.half&&!this.job&&k===0)?change:'')+`<b role="status" class="${advice||i.error?'f-warn':''}">${message}</b>`)
        +limitation+(k===0&&!this.job?practice:'');
    }
  }
  register('w13-prep',Prep);
})();
