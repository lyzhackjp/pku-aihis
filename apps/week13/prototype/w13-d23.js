/* 候选，未经教师确认。第十三周 D23。随课 TinyVGG 的第一层，第一个输出通道。 */
(() => {
  'use strict';
  const path = 'cnn-explainer/assets/';
  const pictures = [['pizza','披萨'], ['espresso','咖啡'], ['panda','小熊猫'], ['boat','救生艇'],
    ['bug','瓢虫'], ['pepper','甜椒'], ['bus','校车'], ['koala','考拉'], ['orange','橙子'], ['car','跑车']];
  const names = ['红','绿','蓝'];
  const fmt = (v,n=4) => (Math.abs(v)<0.5/10**n ? 0 : v).toFixed(n).replace('-', '−');
  const clamp = i => Math.max(0, Math.min(61,i));
  const imageName = i => pictures[i][0]+'_1.jpeg';
  function weights(buffer) {
    if (buffer.byteLength!==79680) throw Error('权重大小不符');
    const view = new DataView(buffer);
    // model.json 的前两项依次为 [高, 宽, 输入通道, 输出通道] 和 [输出通道]。
    const values = Array.from({length:28},(_,i)=>view.getFloat32(i*10*4,true));
    if (!values.every(Number.isFinite)) throw Error('权重无法读取');
    return {bias:values.pop(), kernel:values};
  }
  function cell(rgba,w,y,x) {
    if (rgba.length!==64*64*4 || ![y,x].every(v=>Number.isInteger(v)&&v>=0&&v<62)) throw RangeError('超出图像范围');
    const channels = names.map((name,c)=>{
      const items=Array.from({length:9},(_,k)=>{
        const row=y+Math.floor(k/3), col=x+k%3;
        const raw=rgba[4*(64*row+col)+c], value=raw/255, factor=w.kernel[k*3+c];
        return {row,col,raw,value,factor,product:value*factor};
      });
      return {name,items,total:items.reduce((s,t)=>s+t.product,0)};
    });
    const z=channels.reduce((s,t)=>s+t.total,w.bias);
    return {channels,z,activation:Math.max(0,z)};
  }
  const supported = protocol => /^https?:$/.test(protocol);
  async function readWeights(signal) {
    const res=await fetch(path+'data/group1-shard1of1.bin',{signal});
    if (!res.ok) throw Error('缺少随课权重');
    const buf=await res.arrayBuffer();
    if (self.crypto?.subtle) {
      const sha=await crypto.subtle.digest('SHA-256',buf);
      if (Array.from(new Uint8Array(sha),b=>b.toString(16).padStart(2,'0')).join('')!=='306666f2a1cc2a0a8f7b3422617daac5ecdca20c707ab44b721522be1fe3f630') throw Error('权重版本不符');
    }
    return weights(buf);
  }
  async function pixels(id,signal) {
    const res=await fetch(path+'img/'+imageName(id),{signal});
    if (!res.ok) throw Error('图片缺失');
    const src=await createImageBitmap(await res.blob());
    try {
      if(src.width!==64||src.height!==64) throw Error('尺寸不符');
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=64;
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(src,0,0);
      return ctx.getImageData(0,0,64,64).data;
    } finally { src.close(); }
  }
  if (typeof window==='undefined') {module.exports={weights,cell,supported,clamp,readWeights,pictures};return;}
  const {esc}=window.Deck;
  class Lens extends HTMLElement {
    connectedCallback() {
      this.dataset.onshow='';
      this.idPic=this.y=this.x=this.c=0;
      this.expanded=true;
      this.addEventListener('click',e=>this.act(e));
      this.addEventListener('change',e=>{if(e.target.matches('select')) this.load(+e.target.value);});
      this.addEventListener('keydown',e=>{
        if(e.isComposing || !e.target.matches('[data-do="grid"]')) return;
        const dir={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowDown:[1,0],ArrowUp:[-1,0]}[e.key];
        if(!dir) return;
        e.stopPropagation(); e.preventDefault();
        this.y=clamp(this.y+dir[0]);this.x=clamp(this.x+dir[1]);this.draw();
      });
      this.innerHTML='<div class="lens"></div><dialog aria-labelledby="lensTitle"></dialog>';
      this.panel=this.querySelector('.lens');
      this.dialog=this.querySelector('dialog');
      this.dialog.addEventListener('close',()=>{this.dialog.innerHTML='';});
      if(this.closest('deck-slide').classList.contains('current')) this.onShow();
    }
    onShow() {
      if(this.started) return;
      this.started=true;
      if (!supported(location.protocol)) {
        this.panel.innerHTML='<h2>请用本机网页服务打开</h2><p>直接打开文件时无法读取模型和图片。请在第十三周公开课件目录运行下列命令，再打开下方地址。</p><pre>python3 -m http.server 8013 --bind 127.0.0.1</pre><p>http://127.0.0.1:8013/#D23</p><a href="#D22">回 D22 看灰度字图</a>';
        return;
      }
      this.load(this.idPic);
    }
    async load(id) {
      this.request?.abort();
      const job=this.request=new AbortController();
      this.idPic=id;this.rgba=null;
      const active=this.contains(document.activeElement);
      this.panel.innerHTML='<p role="status">读取随课图片和 TinyVGG 权重…</p><button data-do="stop">取消载入</button>';
      try {
        const [rgb,w]=await Promise.all([pixels(id,job.signal),this.w || readWeights(job.signal)]);
        if(job.signal.aborted || this.request!==job) return;
        this.rgba=rgb;this.w=w;
        this.draw();
        if (active) this.querySelector('select').focus({preventScroll:true});
      } catch(err) {
        if(job.signal.aborted || this.request!==job) return;
        job.abort();
        this.error('未能读取'+pictures[id][1]+'图或权重。请检查随课图片和模型文件，再试一次。');
      }
    }
    error(msg) {
      this.rgba=null;
      this.panel.innerHTML='<h2>尚无计算结果</h2><p role="alert">'+msg+'</p><p><button data-do="retry">重新载入</button>　<a href="#D22">回 D22 看灰度字图</a></p>';
      this.panel.querySelector('button').focus({preventScroll:true});
    }
    act(e) {
      const b=e.target.closest('[data-do]');
      if(!b)return;
      const cmd=b.dataset.do;
      if(cmd==='retry') return this.load(this.idPic);
      if(cmd==='stop') {this.request.abort();this.error('已取消载入。');return;}
      if(!this.rgba)return;
      if(cmd==='grid'){
        if(e.detail===0) return this.open('source');
        const bounds=b.getBoundingClientRect();
        this.y=clamp(Math.floor((e.clientY-bounds.top)/bounds.height*64)-1);
        this.x=clamp(Math.floor((e.clientX-bounds.left)/bounds.width*64)-1);
      } else if(cmd==='origin'){this.x=this.y=0;}
      else if(cmd==='toggle')this.expanded=!this.expanded;
      else if(cmd==='channel'){this.c=+b.dataset.n;this.expanded=true;}
      else return this.open(cmd,b.dataset.n);
      this.draw();
    }
    photo() {
      return '<img alt="'+pictures[this.idPic][1]+'原图" src="'+path+'img/'+imageName(this.idPic)+'"><i style="top:'+this.y/64*100+'%;left:'+this.x/64*100+'%"></i>';
    }
    draw() {
      const {channels,z,activation}=cell(this.rgba,this.w,this.y,this.x);
      const current=channels[this.c],pos='第 '+(this.y+1)+' 行，第 '+(this.x+1)+' 列';
      const old=this.panel.contains(document.activeElement)?document.activeElement.dataset:null;
      this.panel.innerHTML=`
        <div class="tools">
          <label>换图 <select>${pictures.map(([,title],i)=>`<option value="${i}" ${this.idPic===i?'selected':''}>${title}</option>`).join('')}</select></label>
          <strong aria-live="polite">${pos}　卷积值 ${fmt(z)}</strong>
          <button data-do="origin">回左上角</button>
          <button data-do="source">放大原图与来源</button>
          <button class="primary" data-do="network">打开完整网络</button>
        </div>
        <div class="parts">
          <section><h2>原图中的九个像素</h2>
            <button class="photo" data-do="grid" aria-label="点图选位置，方向键逐格移动，回车放大。${pos}">${this.photo()}</button>
            <p>点图或用方向键移动方框。</p>
            <small>原图 64 × 64。卷积核每次移一格，不补边。每边 64 − 3 + 1 = 62 格。</small>
          </section>
          <section>
            <div class="row"><h2>${current.name}通道</h2><button data-do="toggle" aria-expanded="${this.expanded}">${this.expanded?'收起':'展开'}九项乘加</button></div>
            ${this.expanded?`<div class="products">${current.items.map((t,i)=>`<button data-do="term" data-n="${i}" aria-label="第 ${t.row+1} 行第 ${t.col+1} 列，${current.name}通道，查看乘积 ${fmt(t.product)}"><span>${fmt(t.value,3)} × ${fmt(t.factor,3)}</span><b>${fmt(t.product)}</b></button>`).join('')}</div>
            <div class="sum">九项相加 <b>${fmt(current.total)}</b></div>
            <small>像素值先除以 255，再乘对应权重。点各格查原数。显示值取近似数，计算用未舍入的数。</small>`:`<p>红、绿、蓝三个通道共用这九个位置，各有九个权重。点各通道的小计，展开对应的九项乘积。</p>`}
          </section>
          <section><h2>三个小计加一次偏置</h2>
          <div class="totals">${channels.map((t,i)=>`<button data-do="channel" data-n="${i}" aria-pressed="${i===this.c&&this.expanded}"><span>${t.name}通道</span><b>${fmt(t.total)}</b></button>`).join('')}
          <div><span>偏置</span><b>${fmt(this.w.bias)}</b></div></div>
          <div class="result"><span>卷积值</span><b>${fmt(z)}</b></div>
          <div class="result"><span>ReLU 输出</span><b>${fmt(activation)}</b></div>
          <small>点各通道的小计可查乘积。ReLU 把负数换成 0，其余数值保留。</small>
          </section>
        </div>
        <div class="lesson"><b>换图后，哪些数没变？</b> 这里用训练好的权重做前向计算。回到 <a href="#D22">D22</a>，在第四站看训练怎样改变权重。</div>
        <div class="credit">CNN Explainer · TinyVGG · conv_1_1 第一个卷积核　© 2020 Polo Club of Data Science · MIT</div>`;
      if(old?.do) this.panel.querySelector('[data-do="'+old.do+'"]'+(old.n==null?'':'[data-n="'+old.n+'"]'))?.focus({preventScroll:true});
    }
    open(cmd,n) {
      const d=this.dialog, pic=pictures[this.idPic][1], url='cnn-explainer/index.html';
      let title,content;
      if(cmd==='network'){
        title='CNN Explainer';
        content=`<p>完整网络独立从咖啡图开始。选披萨，点 conv_1_1 首格，再点红通道。窄屏可在图内横向滚动。<a href="${url}" target="_blank" rel="noopener">新标签页打开 ↗</a></p>
          <div class="pan" tabindex="0"><iframe title="CNN Explainer 随课副本" src="${url}"></iframe></div>`;
      } else if(cmd==='term'){
        const t=cell(this.rgba,this.w,this.y,this.x).channels[this.c].items[n];
        title=pic+' · '+names[this.c]+'通道';
        content=`<p>原图第 ${t.row+1} 行，第 ${t.col+1} 列</p><p>像素值　${t.raw} ÷ 255 ≈ ${fmt(t.value,7)}</p>
          <p>权重　${fmt(t.factor,7)}</p><p>两数相乘 ≈ <b>${fmt(t.product,7)}</b></p><small>卷积核内第 ${Math.floor(n/3)+1} 行，第 ${n%3+1} 列。位置从 1 数起。</small>`;
      } else {
        title=pic+' · 原图与来源';
        content=`<div class="source"><div class="photo">${this.photo()}</div><div>
          <p><b>${imageName(this.idPic)}</b>　Tiny ImageNet 随附示例</p>
          <p>原图第 ${this.y+1}–${this.y+3} 行、第 ${this.x+1}–${this.x+3} 列，均从 1 数起。方框的左上角对应卷积图中的这一格。</p>
          <p>Zijie J. Wang 等，CNN Explainer，IEEE TVCG，2020。随课副本取自 poloclub/cnn-explainer，gh-pages 版 76879ce。图见 assets/img，权重见 assets/data。</p>
          <p>TinyVGG 用四层卷积、两层池化分辨十类物体。D22 用三层卷积辨认 11 个形近字，输入为 32 × 32 的灰度图。</p>
          <p>照片能演示像素怎样参与计算。判断写本里两笔是否连写，还要核对原页、上下字和书写习惯。</p></div></div>`;
      }
      d.className=cmd;
      d.innerHTML=`<header><h2 id="lensTitle">${esc(title)}</h2><form method="dialog"><button autofocus>返回所选格</button></form></header>${content}`;
      d.showModal();d.scrollTop=0;
    }
  }
  window.Deck.register('w13-cnnx',Lens);
})();
