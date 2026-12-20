/* 第十三周 D12 · 候选，未经教师确认。四类适配从同一基础模型出发。 */
(() => {
  'use strict';
  const { D, Lab, esc, train:T, loadScript } = window.W13;
  const { TF, METHODS, SETS } = T;
  const names = {none:'不再训练', full:'全参数微调', last:'只训末层', lora_fc1_r2:'LoRA · fc1 秩 2', lora_fc1_r4:'LoRA · fc1 秩 4', lora_fc2_r2:'LoRA · fc2 秩 2'};
  const fmt = n => n.toLocaleString('en-US');
  const percent = n => (100*n).toFixed(2)+'%';
  const drop = v => v < 0 ? '升 '+(-v*100).toFixed(2) : (v*100).toFixed(2);
  const title = v => v==='200014740' ? '《雨月物語》' : v;
  const counts = nc => ({none:0,full:38720+65*nc,last:65*nc,lora_fc1_r2:1152,lora_fc1_r4:2304,lora_fc2_r2:2*(64+nc)});
  const same = (a,b) => Object.keys(a).every(k => a[k]===b[k]);
  const rounds = (s,kind) => s.plan==='brief' ? {base:2,adapt:3} : {base:T.EP[kind].base,adapt:T.EP[kind].adapt};
  const initial = () => ({set:'codh',group:6,shots:15,seed:0,engine:'auto',plan:'normal'});
  function clean(s) {
    const def=initial();
    for (const [k,list] of Object.entries({set:['codh','glyph'],shots:[5,15,30],seed:[0,1,2],engine:['auto','pure','webgl'],plan:['normal','brief']}))
      if (list.includes(s[k])) def[k]=s[k];
    def.group=Number.isInteger(s.group) && s.group>=0 && s.group<D.split[def.set].books.length ? s.group : SETS[def.set].newDefault;
    return def;
  }
  const sizeOf = sp => Object.fromEntries(Object.entries(sp).map(([k,v])=>[k,v.length]));
  const pctDelta = (x,y) => Math.abs(100*(x-y)).toFixed(2);
  function results(base,m) {
    return {old:m.old, new:m.new, forget:base.old-m.old};
  }
  function validate(r) {
    const countsHere=counts(r.nc);
    if (!r.base || !r.base.update || r.methods.length!==METHODS.length ||
      r.methods.some((m,i)=>m.meth!==METHODS[i][0] || m.trainable!==countsHere[m.meth] ||
        (i!==0 && !m.update) || [m.old,m.new].some(x=>!Number.isFinite(x)||x<0||x>1))) throw Error('评分或更新记录不完整');
  }

  // 在实际可训练张量中挑一项展示，保留展平下标与训练前后两个数。
  async function trainOne(net,r,d,idx,key,epochs,bs,seed,progress) {
    const k=net.train.at(-1), w=net.P[k], before=Float32Array.from(await w.data());
    await TF.train(net,d,idx,{epochs,bs,seed,lr:0.001,stop:()=>r.stopped,
      onEpoch:async(e,loss)=>progress(key,e+1,loss)});
    if (r.stopped) return;
    const after=await w.data();
    let i=0;
    for (let j=1;j<after.length;j++) if (Math.abs(after[j]-before[j])>Math.abs(after[i]-before[i])) i=j;
    return {key:k,i,before:before[i],after:after[i]};
  }
  async function webgl(r,d,sp,progress) {
    const seed=r.settings.seed;
    const base=tf.tidy(()=>TF.init(d.nc,100+seed));
    const score=async net=>({old:await TF.acc(net,d,sp.oldTest),new:await TF.acc(net,d,sp.newTest)});
    try {
      const update=await trainOne(base,r,d,sp.oldTrain,'base',r.ep.base,64,seed+1,progress);
      if (r.stopped) return;
      r.base={...await score(base),update};
      for (const [meth] of METHODS) {
        if (r.stopped) return;
        if (meth==='none') {
          r.methods.push({meth,trainable:0,new:r.base.new,old:r.base.old});
          progress(); continue;
        }
        const net=tf.tidy(()=>TF.clone(base));
        try {
          if (meth==='last') net.train=['fc2.w','fc2.b'];
          if (meth.startsWith('lora')) {
            const [,layer,rank]=meth.split('_');
            tf.tidy(()=>{ TF.addLoRA(net,layer,+rank.slice(1),11); });
            net.train=[layer+'.A',layer+'.B'];
          }
          const update=await trainOne(net,r,d,sp.adapt,meth,r.ep.adapt,32,seed+2,progress);
          if (r.stopped) return;
          const scores=await score(net);
          if (r.stopped) return;
          r.methods.push({meth,trainable:TF.count(net),update,...scores});
          progress();
        } finally { TF.dispose(net); }
      }
    } finally { TF.dispose(base); }
  }
  function pure(r,d,sp,progress) {
    return new Promise((ok,bad)=>{
      const worker=T.makeWorker();
      const finish=err=>{ worker.terminate(); r.cancel=null; err ? bad(err) : ok(); };
      r.cancel=()=>finish();
      worker.onerror=()=>finish(Error('后台线程未能完成训练'));
      worker.onmessageerror=()=>finish(Error('未收到完整结果'));
      worker.onmessage=({data:m})=>{
        if (r.stopped) return;
        if (m.type==='epoch') progress(m.tag,m.e+1,m.loss);
        if (m.type==='base') r.base=m;
        if (m.type==='method') { r.methods.push(m); progress(); }
        if (m.type==='done') finish();
      };
      try { worker.postMessage({cmd:'adapt',X:d.X,Y:d.Y,nc:d.nc,split:sp,methods:METHODS,baseEpochs:r.ep.base,
        adaptEpochs:r.ep.adapt,lr:0.001,bs:64,seed:r.settings.seed}); }
      catch (err) { finish(err); }
    });
  }

  class Adapt extends Lab {
    defaults(){ return initial(); }
    clean(saved){ return clean(saved); }
    get running(){ return this.run?.phase==='running'; }
    get books(){ return D.split[this.s.set].books; }
    get ref(){ return D.adapt_ref[this.s.set]; }
    get unit(){ return SETS[this.s.set].unit; }
    get active(){ return this.method || 'last'; }
    connectedCallback(){
      super.connectedCallback();
      this.onReturn=()=>{
        if (location.hash==='#D12' && !this.running) {
          if (this.run?.ep && !same(this.run.ep,rounds(this.s,this.run.engine.kind))) this.invalidate();
          this.render();
        }
      };
      window.addEventListener('hashchange',this.onReturn);
    }
    disconnectedCallback(){ if (this.running) this.stop(); }
    invalidate(){
      if (this.run) this.changed=true;
      this.run=null;
    }
    onChange(e){
      const k=e.target.dataset.field;
      if (!k || this.running) return;
      const val=e.target.value;
      const patch={[k]:['group','seed','shots'].includes(k)?Number(val):val};
      if (k==='set') patch.group=SETS[val].newDefault;
      const next=clean({...this.s,...patch});
      if (!same(next,this.s)) {
        this.invalidate(); this.set(next);
        this.querySelector(`[data-field="${k}"]`)?.focus({preventScroll:true});
      }
    }
    onClick(e){
      const b=e.target.closest('button');
      if (!b) return;
      if (b.dataset.method) {
        this.method=b.dataset.method; this.paint();
      }
      if (b.dataset.action==='go') this.go();
      if (b.dataset.action==='stop') this.stop();
      if (b.dataset.action==='source') this.samples();
      if (b.dataset.action==='log') this.log();
      if (b.dataset.action==='next') this.showSamples(1);
      if (b.dataset.action==='prev') this.showSamples(-1);
    }
    stop(){
      const r=this.run;
      if (!this.running || r.stopped) return;
      r.stopped=true; r.cancel?.(); this.paint();
    }
    async go(){
      if (this.running) return;
      const r=this.run={settings:{...this.s},phase:'running',methods:[],curves:{},start:performance.now()};
      const s=r.settings, plan={webgl:rounds(s,'webgl'),pure:rounds(s,'pure')};
      this.changed=false; this.render(); this.querySelector('[data-action=stop]').focus({preventScroll:true});
      const progress=(tag,e,loss)=>{
        if (r.stopped) return;
        if (tag) {
          r.tag=tag; r.e=e; r.loss=loss;
          (r.curves[tag]??=[]).push(loss);
          this.status();
        } else this.paint();
      };
      try {
        const d=await T.getData(s.set);
        if (r.stopped) return;
        r.engine=await T.pickEngine(s.engine);
        if (r.stopped) return;
        r.ep=plan[r.engine.kind]; r.nc=d.nc; r.rev=d.meta.sha256;
        const sp=T.splitAdapt(d,s.group,s.shots,s.seed);
        r.sizes=sizeOf(sp);
        this.paint();
        await (r.engine.kind==='webgl'?webgl:pure)(r,d,sp,progress);
        if (!r.stopped) { validate(r); r.phase='done'; }
      } catch(e) { r.phase='error'; r.err=e.message; }
      finally {
        if (r.stopped) r.phase='stopped';
        if (r.phase!=='done') { r.methods=[]; r.base=null; }
        r.time=(performance.now()-r.start)/1000;
        const focus=this.contains(document.activeElement) && document.activeElement.dataset.action==='stop';
        if (r.engine && r.ep && !same(r.ep,rounds(this.s,r.engine.kind))) this.invalidate();
        this.render();
        if (focus) this.querySelector('[data-action=go]')?.focus({preventScroll:true});
      }
    }
    controls(){
      const s=this.s;
      const select=(key,label,opts)=>`<label>${label}<select data-field="${key}" ${this.running?'disabled':''}>${opts.map(([value,name])=>`<option value="${value}" ${s[key]===value?'selected':''}>${esc(name)}</option>`).join('')}</select></label>`;
      return `<div class="controls">
        ${select('set','材料',[['codh','CODH 字图'],['glyph','中文合成字']])}
        ${select('group','新'+this.unit,this.books.map((v,i)=>[i,title(v)]))}
        ${select('shots','每字',[5,15,30].map(n=>[n,n+' 张']))}
        ${select('plan','轮数',[['normal','常规'],['brief','短训 2＋3']])}
        ${select('seed','种子',[0,1,2].map(n=>[n,n]))}
        ${select('engine','计算',[['auto','自动'],['webgl','WebGL'],['pure','纯 JS']])}
        ${this.running?'<button data-action="stop">停止训练</button>':'<button data-action="go">开始训练</button>'}</div>`;
    }
    status(){
      const r=this.run,s=this.s;
      const spec=kind=>{const ep=rounds(s,kind);return ep.base+'＋'+ep.adapt;};
      let msg=this.changed?'条件已改，本次成绩已清空。请重新训练。':
        `基础＋适配　${s.plan==='brief'?'2＋3 轮，仅作短训观察':(s.engine==='pure'?'':'WebGL '+spec('webgl')+' 轮　')+(s.engine==='webgl'?'':'纯 JS '+spec('pure')+' 轮')}`;
      if (r) {
        const engine=r.engine ? r.engine.label+(r.engine.why?'（自动回退）':'')+' · ' : '';
        if (r.phase==='error') msg='未完成训练。'+r.err+'。请重载或改用纯 JS。';
        if (r.phase==='stopped') msg=engine+`已停止，耗时 ${r.time.toFixed(1)} 秒。本次不计成绩，可重新训练。`;
        if (this.running) msg=r.stopped?'正在停止训练…':engine+(!r.ep?'正在载入本机数据…':!r.tag?'正在训练基础模型…':
          `${r.tag==='base'?'基础模型':names[r.tag]} · 第 ${r.e} / ${r.tag==='base'?r.ep.base:r.ep.adapt} 轮 · 损失 ${r.loss.toFixed(4)} · 已评 ${r.methods.length}/6 行`);
        if (r.phase==='done') msg=engine+`基础 ${r.ep.base} 轮，适配各 ${r.ep.adapt} 轮 · ${r.time.toFixed(1)} 秒${s.plan==='brief'?' · 短训':''}`;
      }
      const target=this.querySelector('.state');
      target.textContent=msg;
      target.classList.toggle('warn',!!this.changed || ['error','stopped'].includes(r?.phase));
    }
    render(){
      const u=this.unit,s=this.s,ref=this.ref, n=s.set==='codh'?10:11;
      const old=(this.books.length-1)*80*n;
      const how=`旧${u}训练 ${fmt(old*.8)} 张，测试 ${fmt(old*.2)} 张。新${u}适配 ${s.shots*n} 张，测试 ${(80-s.shots)*n} 张。`;
      const aligned=this.books[s.group]===ref.new_book && s.shots===ref.shots;
      const rowHeaders=`<th>新${u}</th><th>旧${u}</th><th>旧${u}下降</th>`;
      this.innerHTML=`${this.controls()}
        <div class="info"><span>${how}</span><span class="state" role="status"></span></div>
        <table aria-label="四种适配的正确率及旧材料下降的百分点">
        <thead><tr><th colspan="2">更新哪些参数</th><th class="d12-single" colspan="3">本机单次 · ${esc(title(this.books[s.group]))} · 每字 ${s.shots} 张</th>
        <th class="mean" colspan="3">教师机三次均值 · ${esc(title(ref.new_book))} · 每字 ${ref.shots} 张</th></tr>
        <tr><th>点做法看变化</th><th>参数个数</th>${rowHeaders}${rowHeaders}</tr></thead>
        <tbody>${METHODS.map(([k])=>`<tr data-row="${k}"><th scope="row"><button aria-pressed="false" data-method="${k}">${names[k]}</button></th><td>${fmt(counts(n)[k])}</td>${Array.from({length:6},()=>'<td></td>').join('')}</tr>`).join('')}</tbody></table>
        <div class="reading" aria-live="polite"></div>
        <div class="bottom"><span class="note">${aligned?'':'两栏材料或张数不同。'}fc1 是首个全连接层，fc2 是末层。旧${u}下降取适配前后正确率之差，先相减再舍入，单位为百分点。</span>
        <button data-action="source" ${this.running?'disabled':''}>查字图与来源</button><button data-action="log" ${this.run?.phase==='done'?'':'disabled'}>核对训练记录</button></div>
        <dialog aria-label="回查"><form method="dialog"><button>返回成绩表</button></form><div class="inside"></div></dialog>`;
      this.paint();
    }
    paint(){
      this.status();
      const r=this.run, ref=this.ref.summary, k=this.active;
      for (const [m] of METHODS) {
        const tr=this.querySelector(`[data-row="${m}"]`), sel=k===m;
        tr.classList.toggle('chosen',sel);
        tr.querySelector('button').setAttribute('aria-pressed',String(sel));
        const live=r?.methods.find(x=>x.meth===m), p=ref[m];
        const v=live?results(r.base,live):null;
        const vals=[...(v?[percent(v.new),percent(v.old),drop(v.forget)]:['—','—','—']),percent(p.new_acc),percent(p.old_acc),drop(p.forget)];
        vals.forEach((x,i)=>{const c=tr.cells[i+2]; c.textContent=x; c.dataset.label=(i<3?'本次':'均值')+['新','旧','旧项下降'][i%3];});
      }
      const u=this.unit,p=ref[k], m=r?.methods.find(x=>x.meth===k);
      const formula={none:'作为起点，沿用基础模型',full:'卷积层与两个全连接层一起训练',last:`(64 + 1) × ${this.s.set==='codh'?10:11} = ${p.trainable}`,
        lora_fc1_r2:'(512 + 64) × 2 = 1,152',lora_fc1_r4:'(512 + 64) × 4 = 2,304',lora_fc2_r2:`(64 + ${this.s.set==='codh'?10:11}) × 2 = ${p.trainable}`};
      const movement=(a,b)=>a===b?'持平':(a<b?'升 ':'降 ')+pctDelta(a,b)+' 个百分点';
      const describe=(before,after)=>`新${u}${movement(before.new,after.new)}，旧${u}${movement(before.old,after.old)}`;
      const show=(x)=>({old:x.old_acc,new:x.new_acc});
      this.querySelector('.reading').innerHTML=`<div><b>${names[k]}</b>　${formula[k]}</div>
        <div>${m?'本次　'+describe(r.base,m):'均值　'+describe(show(ref.none),show(p))}</div>
        <strong>教师机均值　末层降 ${drop(ref.last.forget)}，fc1 秩 2 降 ${drop(ref.lora_fc1_r2.forget)} 个百分点。<span>只看参数个数，能预料遗忘多少吗？</span></strong>`;
    }
    async samples(){
      const dialog=this.querySelector('dialog'), box=dialog.querySelector('.inside'),s=this.s;
      box.textContent='正在读取字图…'; dialog.showModal();
      try {
        const d=await T.getData(s.set);
        if (s.set==='codh') await loadScript('data/w13-d12-src.js');
        if (!dialog.open || !dialog.isConnected) return;
        this.sample={d,sp:T.splitAdapt(d,s.group,s.shots,s.seed),pos:0};
        box.innerHTML=`<h2>同一个字，哪几张留作测试？</h2>
          <p>${s.set==='codh'?'CODH《日本古典籍くずし字データセット》 · DOI 10.20676/00000340 · CC BY-SA 4.0。按书抽样，裁字缩放为 32 × 32 灰度图。下列为原包文件名，含书号、图版号和坐标。':'教学合成字图。思源宋体、思源黑体、霞鹜文楷、朱雀仿宋均为 SIL OFL 1.1。字样取自公开字体，没有原书页码。'}</p>
          <div class="pair"></div><button data-action="prev">上一个字</button> <button data-action="next">下一个字</button>
          <p>随课字图从 0 编号。每组取该字的首张，按本次种子 ${s.seed} 划分。数据标识 ${esc(d.meta.sha256)}。</p>
          <p>讲义 3.4、4.1，扩充甲七、乙四。教师机 PyTorch 记录 ${esc(D.sources.adapt[s.set==='codh'?0:1])}，每字 15 张，基础 25 轮、适配 60 轮，种子 0、1、2，学习率 0.001。</p>`;
        this.showSamples(0);
      } catch(e) { box.textContent='字图未能打开。'+e.message; }
    }
    showSamples(by){
      const a=this.sample,{d,sp}=a;
      a.pos=(a.pos+d.nc+by)%d.nc;
      const box=this.querySelector('.pair');
      box.replaceChildren();
      for (const [key,label] of [['oldTrain','旧 · 训练'],['oldTest','旧 · 测试'],['adapt','新 · 适配'],['newTest','新 · 测试']]) {
        const i=sp[key].find(x=>d.Y[x]===a.pos),el=document.createElement('div');
        const ch=d.chars[a.pos],group=d.groups[d.G[i]];
        const src=this.s.set==='codh'?`U+${ch.codePointAt(0).toString(16).toUpperCase()}_${group}_${window.W13_D12_SRC[i]}.jpg`:group;
        el.innerHTML=`<b>${label} · ${ch} · #${i}</b><canvas width="32" height="32" aria-label="字图 ${i}，标注为${ch}"></canvas><code>${esc(src)}</code>`;
        box.append(el);
        const ctx=el.querySelector('canvas').getContext('2d'),img=ctx.createImageData(32,32);
        for (let j=0;j<1024;j++) {
          const v=(1-d.X[i*1024+j])*255;
          img.data.set([v,v,v,255],j*4);
        }
        ctx.putImageData(img,0,0);
      }
    }
    log(){
      const r=this.run;
      if (r?.phase!=='done') return;
      const dialog=this.querySelector('dialog'),s=r.settings;
      const entry=(label,x)=>{const v=x.update;return `<tr><th>${label}</th><td>${v.key}[${v.i}]</td><td>${v.before.toPrecision(7)}</td><td>${v.after.toPrecision(7)}</td></tr>`;};
      dialog.querySelector('.inside').innerHTML=`<h2>本机单次训练 · ${esc(this.books[s.group])}</h2>
        <p>${r.engine.label} · 数据 ${r.rev} · 种子 ${s.seed} · 初始种子 ${s.seed+(r.engine.kind==='webgl'?100:0)} · Adam 0.001 · ${r.time.toFixed(2)} 秒</p>
        <p>基础模型用 ${r.sizes.oldTrain} 张练 ${r.ep.base} 轮，每批 64 张。各方案从同一基础模型起步，用 ${r.sizes.adapt} 张练 ${r.ep.adapt} 轮，每批至多 32 张。新、旧测试各 ${r.sizes.newTest}、${r.sizes.oldTest} 张。</p>
        <p>每段训练抽查一个参与更新的张量，取其中绝对变化最大的一项。下标从 0 起。“不再训练”沿用基础模型。</p>
        <table><thead><tr><th>训练段</th><th>参数与下标</th><th>训练前</th><th>训练后</th></tr></thead>
        <tbody>${entry('基础模型',r.base)}${r.methods.slice(1).map(x=>entry(names[x.meth],x)).join('')}</tbody></table>
        <p>认对张数，按主表从上到下排列，先新后旧。</p>
        ${r.methods.map(m=>`<div>${names[m.meth]}　${Math.round(m.new*r.sizes.newTest)}/${r.sizes.newTest}　${Math.round(m.old*r.sizes.oldTest)}/${r.sizes.oldTest}</div>`).join('')}`;
      dialog.showModal();
    }
  }
  window.Deck.register('w13-adapt',Adapt);
})();
