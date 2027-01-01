/* 第十三周 ⑦：部署链｜候选，未经教师确认｜2026-12-07
   全部数字取自 data/w13-data.js（由 scripts/build-data.py 从教师 Mac 上的运行记录生成）。 */
(() => {
  'use strict';
  const MATS = [['q_proj', 2560, 4096], ['k_proj', 2560, 1024], ['v_proj', 2560, 1024], ['o_proj', 4096, 2560], ['gate_proj', 2560, 9728], ['up_proj', 2560, 9728], ['down_proj', 9728, 2560]];
  const {register,esc:h}=window.Deck;
  const {D,study,pct,num}=window.W13;
  const {First,btn,row,note,group,select,pair,metric,table,brief}=study;
  Object.assign(brief,{
    适配器:'与原模型搭配使用，保存微调时学到的增量。',safetensors:'按名称、形状和数据类型保存张量的文件格式。',GGUF:'可同时保存权重与模型结构说明的文件格式。',
    ONNX:'用计算图表示模型，写明算子和连接。',pickle:'Python 对象序列化格式。只从可信来源加载。'
  });
  const P=D.deploy,S=P.stages,N=P.netron,n=P.segments*11;
  const names=['适配器','合并','f16','Q4_K_M'];
  const size=x=>x.bytes>1e9?(x.bytes/1e9).toFixed(2)+' GB':(x.bytes/1e6).toFixed(1)+' MB';
  const fmt=x=>Math.round(P.segments*x.format_valid);
  const hit=x=>Math.round(n*x);
  function grid(s){
    const x=N[s.shot],w=x.shown[0],z=s.zoom?2:Math.min(1,300/w);
    return {x,w,z,cols:s.zoom?Math.ceil(w*z/300):1,rows:Math.ceil(16*z)};
  }
  class Deploy extends First{
    title='转成另一种文件，再考一次';
    labels=['文件','复测','错例','看图','算参数'];
    start(){return {file:0,shot:0,block:0,zoom:0,across:0,calc:0,diag:0,mat:0};}
    clean(){
      const s=this.s,old=window.Deck.store.get('page:D17',{});
      if(old.step===3&&old.calc==null&&old.shot!=null)s.shot=old.shot;
      if(!s.calc&&old.calc==null&&old.r>0&&old.layers>0&&old.r<=64&&old.layers<=64)
        s.calc=(old.r-1)*64+old.layers-1;
      else if(old.calc==null)s.calc=7*64+15;
      for(const [k,m] of Object.entries({file:4,shot:4,zoom:2,calc:4096,diag:3,mat:7}))
        if(!Number.isInteger(s[k])||s[k]<0||s[k]>=m)s[k]=0;
      const {cols,rows}=grid(s);
      if(!Number.isInteger(s.across)||s.across<0||s.across>=cols)s.across=0;
      if(!Number.isInteger(s.block)||s.block<0||s.block>=rows)s.block=0;
    }
    words(){return this.s.step===4?['秩','适配器','LoRA']:['safetensors','GGUF','ONNX','pickle'];}
    from(){return ['B4 → B8　·　预存回放','B8　·　同一批测试','B8　·　预存输出','Netron　·　原图裁段','LoRA　·　实际计算'][this.s.step];}
    act(k,v){
      const s=this.s;
      if(k==='shot'||k==='zoom')return this.set({[k]:+v,block:0,across:k==='zoom'&&+v?Math.floor(N[s.shot].shown[0]/300):0});
      if(k==='rank'||k==='layers')return this.set({calc:k==='rank'?+v*64+s.calc%64:s.calc-s.calc%64+(+v)});
      this.set({[k]:+v});
    }
    diagram(){
      const s=this.s,{x,w,z,cols,rows}=grid(s);
      const offset=Math.min(s.across,cols-1)*(w*z-300)/Math.max(cols-1,1);
      const y=s.block*(3200-200/z)/(rows-1);
      return group('shot',['适配器','合并','GGUF','ONNX'],s.shot)
        +`<div class="netron"><svg viewBox="0 0 300 200" role="img" aria-label="${h(x.cap)} 局部"><image href="${h(x.src)}" x="${cols===1?(300-w*z)/2:-offset}" y="${-y*z}" width="${w*z}" height="${3200*z}"/></svg>
        <div><h3>${h(x.cap)}</h3>${['每个模块存两张矩阵，切到“算参数”分项计算。','这里是第 1 份权重。矩阵各自列出，未标出连接。','结构图的维度顺序与上一图相反，2560 × 151936 对 151936 × 2560。','另一个模型的编码器。可查量化算子 DynamicQuantizeLinear 和 ConvInteger。'][s.shot]}
        ${note(`原高 ${num(x.full[1])}，仅收顶部 3,200 像素。${x.orig}`)}</div></div>`
        +row(select('block','纵向',Array.from({length:rows},(_,i)=>i+1),s.block)+select('across','横向',Array.from({length:cols},(_,i)=>i+1),Math.min(s.across,cols-1))+btn('zoom',1-s.zoom,s.zoom?'全宽':'放大',!!s.zoom));
    }
    view(){
      const s=this.s,i=s.file,x=S[i],b=P.q4bad;
      if(s.step===0)return group('file',names,i)+pair(metric(h(x.label),size(x),x.fmt),`<h3>${h(x.tool)}</h3>${[
        '只保存增量，使用时还要加载原模型。','把增量加回原权重，得到完整模型。',`用时 ${P.convert_seconds} 秒转成 GGUF，交给 Ollama。`,
        `量化用时 ${P.quantize_seconds} 秒，体积约为 f16 的 ${pct(x.bytes/S[2].bytes)}。`][i]}`)
        +note(`Qwen3-4B-Instruct-2507　·　llama.cpp ${P.llamacpp.slice(0,8)}　·　大小按十进制。转换用时与复测用时分列。`);
      if(s.step===1)return `<h2>同样的 ${P.segments} 段，哪些还能读入？</h2>`
        +table(['文件','大小','合法段','严格命中','秒'],S.map((m,j)=>[names[j],size(m),fmt(m)+'/'+P.segments,hit(m.score)+'/'+n,m.seconds||'—']))
        +note('每段 11 项。合并后命中数不变，转 f16 少 1 项。量化后 4 段 JSON 不合法，下一栏查其中一段。横线表示未列用时。');
      if(s.step===2){
        const str=b.snippet,frag=str.slice(str.indexOf('"卒年"'),str.indexOf(', "享年"'));
        return group('diag',['找错','原输出','修复诊断'],s.diag)+`<h3>${h(b.id)}　第 ${b.chunk} 段　·　模型输出节录</h3>`
          +(s.diag===1?`<code class="snippet">${h(str)}</code>`:`<code class="snippet">${h(frag).replace('&quot;&quot;,',s.diag?'<del>&quot;&quot;,</del>':'<mark>&quot;&quot;,</mark>')}</code>`)
          +(s.diag===2?table(['Q4_K_M','合法段','严格命中'],[['原样',fmt(S[3])+'/23',hit(S[3].score)+'/253'],['删后复查',fmt(P.repaired_diag)+'/23',hit(P.repaired_diag.macro_strict)+'/253']])
            +note('仅用于查错。正式成绩仍按原输出计算，部署时需校验格式、出错重试。')
          :note('“卒年”里多了一个空字符串，后面直接跟逗号，缺了冒号和值。四段都出现同样的格式错误。'));
      }
      if(s.step===3)return this.diagram();
      const r=Math.floor(s.calc/64)+1,l=s.calc%64+1,a=Array.from({length:64},(_,i)=>i+1);
      const [name,d,k]=MATS[s.mat],sum=MATS.reduce((t,[,m,n])=>t+r*(m+n),0),total=sum*l;
      return row(select('rank','秩',a,r-1)+select('layers','层数',a,l-1)+select('mat','矩阵',MATS.map(m=>m[0]),s.mat))
        +pair(metric(h(name),num(r*(d+k)),`${r} × (${d} + ${k})，这一层的两张小矩阵`),
          metric('每层七组相加，再乘层数',num(total),`${num(sum)} × ${l}，每个数 4 字节，约 ${(total*4/1e6).toFixed(1)} MB`))
        +row(btn('calc',463,'还原秩 8、16 层'))+note('训练日志为 7.340M，适配器文件 29.4 MB。改数只做算术估算，不改变权重和复测分数。');
    }
  }
  register('w13-deploy',Deploy);
})();
