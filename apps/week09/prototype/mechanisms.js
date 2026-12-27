// 候选，未经教师确认。第九讲 D15–D19。计算复用 W9Lib，Q 国原句取自公开包。
(() => {
  'use strict';
  const {Lab, L, Through} = window.W9;
  const {esc, rerender, store, download, register} = window.Deck;
  const num = (x,n=3) => x == null ? '不可算' : x !== 0 && Math.abs(x) < 0.5 * 10**-n ? x.toExponential(2) : String(+x.toFixed(n));
  const button = (key,text,attr='') => `<button data-k="${key}" ${attr}>${esc(text)}</button>`;
  const on = value => `aria-pressed="${!!value}"`;
  const off = value => value?'disabled':'';
  const row = (...xs) => `<div class="sm-row">${xs.join('')}</div>`;
  const pair = (a,b) => `<div class="sm-pair"><section>${a}</section><section>${b}</section></div>`;
  const note = (s,bad=false) => `<p class="sm-note ${bad?'sm-warn':''}">${esc(s)}</p>`;
  const heading = s => `<h2>${esc(s)}</h2>`;
  const link = (url,name) => `<a target="_blank" rel="noopener noreferrer" href="${url}">${name} ↗</a>`;
  const range = (k,label,v,min,max,step,display=v) =>
    `<label class="me-slide"><span>${label}</span><input aria-label="${label}" type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-k="${k}"><b>${display}</b></label>`;
  const table = (heads,rows) => `<table><thead><tr>${heads.map(x=>`<th>${x}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const buttons = (prefix,labels,index) => row(...labels.map((s,i)=>button(prefix+i,s,on(i===index))));
  const colors=['#09675e','#b54520','#4e58a6'];
  const svg = (w,h,label,shape,cls='') => `<svg class="me-figure ${cls}" role="img" aria-label="${esc(label)}" viewBox="0 0 ${w} ${h}">${shape}</svg>`;
  const path = (points,color,dash='') => `<polyline points="${points.map(p=>p.map(x=>x.toFixed(2)).join(',')).join(' ')}" stroke="${color}" fill="none" stroke-width="3" stroke-dasharray="${dash||'none'}"/>`;
  const dot = (x,y,color,r=5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="white" stroke-width="1.3"/>`;
  class Experiment extends Lab {
    show(body) {
      const labels=this.page().steps;
      rerender(this,`<div class="sm me"><nav aria-label="本页步骤">${labels.map((s,i)=>button('tab'+i,s,on(this.s.tab===i))).join('')}</nav>
        <div class="sm-view">${body}</div></div>`);
    }
    onClick(e) {
      const k=e.target.closest('button')?.dataset.k;
      if(k?.startsWith('tab')||k?.startsWith('go'))this.warn='';
      if(k?.startsWith('tab'))return this.set({tab:+k.slice(3)});
      if(k?.startsWith('go')){this.set({tab:+k.slice(2)});return this.querySelector('nav [aria-pressed=true]')?.focus();}
      this.act?.(k,e);
    }
    onChange({target:t}) {
      if(t.type!=='range'&&t.dataset.k)this.change?.(t.dataset.k,t.value,t);
    }
    onInput({target:t}) {
      if(t.type!=='range')return;
      // 保持滑块及其指针捕获。只更新图表、数字和其他控件的值。
      this.adjust(t.dataset.k,+t.value);
      store.set(this.key,this.s);
      const tmp=document.createElement('div');
      tmp.innerHTML=this.body();
      const dst=this.querySelector('.sm-view');
      for(const [i,child] of [...tmp.children].entries()){
        const old=dst.children[i];
        if(old.contains(t)){
          const sliders=child.querySelectorAll('.me-slide');
          old.querySelectorAll('.me-slide').forEach((el,j)=>{
            el.querySelector('b').textContent=sliders[j].querySelector('b').textContent;
          });
          for(const el of old.querySelectorAll('[data-dynamic]')){
            const ref=child.querySelector(`[data-dynamic="${el.dataset.dynamic}"]`);
            if(ref)el.innerHTML=ref.innerHTML;
          }
        }else old.replaceWith(child);
      }
    }
    render(){this.show(this.body());}
  }
  const live=(s,k=0)=>`<div data-dynamic="${k}">${s}</div>`;

  function valley(points,pick) {
    const px=x=>32+260*x,py=y=>272-260*y;
    let contours='';
    for(let i=9;i>0;i--)contours+=`<circle cx="188" cy="168" r="${26*i}" fill="hsl(169 42% ${20+i*8}%)" stroke="#ffffff88"/>`;
    return svg(310,305,'单谷等高线，横轴 p，纵轴 q。深色处误差小。',`
      <defs><clipPath id="me-trim"><rect x="32" y="12" width="260" height="260"/></clipPath></defs>
      <g clip-path="url(#me-trim)">${contours}${points.map(([x,y])=>dot(px(x),py(y),'#e49f2c',4)).join('')}</g>
      <path d="M32 12V272H292" fill="none" stroke="currentColor"/>
      <text x="9" y="24">1</text><text x="9" y="148">q</text><text x="15" y="293">0</text>
      <text x="161" y="293">p</text><text x="280" y="293">1</text>
      ${pick?`<circle cx="${px(pick[0])}" cy="${py(pick[1])}" r="8" fill="none" stroke="#fff" stroke-width="5"/><circle cx="${px(pick[0])}" cy="${py(pick[1])}" r="8" fill="none" stroke="#b32813" stroke-width="3"/>`:''}
      <rect x="32" y="12" width="260" height="260" fill="transparent" data-plane="single"/>`,'me-valley');
  }
  class Genealogy extends Experiment {
    defaults(){return {tab:0,pick:[0.3,0.8],seed:1,miss:0,gen:0,study:0};}
    body(){
      const {tab,seed,miss,study}=this.s, pick=(this.s.pick||[0.3,0.8]).map(x=>+x.toFixed(2));
      if(tab===0){
        const obs=[0.7,0.3,0.3],model=[0.6,0.35,0.2];
        return pair(heading('哪组数更接近族谱记录？')+
          table(['分支','观察','模拟','差的平方'],obs.map((v,i)=>['甲乙丙'[i],v,model[i],num((v-model[i])**2,4)])),
          note('甲六 · 三个分支的教学算例')+`<strong>E = 0.01 + 0.0025 + 0.01<br>= ${num(L.sqError(obs,model),4)}</strong>`+
          '<p>先固定记录中的格局，再反推参数。下一步换用只有两个参数的误差曲面。</p>'+row(button('go1','在图上试一组 →')));
      }
      if(tab===1)return pair(live(valley([],pick)),heading('哪一点的误差小？')+
        note('点图或调滑块。颜色越深，误差越小。')+range('p','p',pick[0],0,1,.01)+range('q','q',pick[1],0,1,.01)+
        live(`<strong>E = ${num(L.SURFACES.single(...pick),4)}</strong><p>(p − 0.6)² + (q − 0.4)²</p>`,1));
      if(tab===2){
        const g=Math.min(40,this.s.gen),pts=L.gaRun('single',{seed}).history[g];
        const f=p=>L.SURFACES.single(...p),best=pts.reduce((a,b)=>f(a)<f(b)?a:b);
        return pair(valley(pts,null),heading(`第 ${g} 代　·　30 组参数`)+
          `<p>最优 (${num(best[0],4)}, ${num(best[1],4)})</p><strong>E = ${num(f(best),7)}</strong>`+
          row(button('one','运行一代',off(g===40)),button('all','运行到底',off(g===40)),button('reset','重置'))+
          row(`<label>种子<input data-k="seed" type="number" min="1" max="4294967295" value="${seed}"></label>`,
            note(this.warn||'遗传算法保留 10 组，交叉、变异，补足 30 组。',!!this.warn)));
      }
      if(tab===3){
        const x=L.fitWeights(0),y=L.fitWeights(miss);
        return pair(heading('母亲的记录少了，会怎样？')+range('miss','缺失概率',miss,0,.8,.05,Math.round(miss*100)+'%')+
          note('600 行示例。按给定概率把母亲一栏记作 0，再用最小二乘法估计权重。种子固定为 3。'),
          live(table(['权重','原表','缺失 '+Math.round(miss*100)+'%'],['mother','aunt','school'].map((k,i)=>[['母亲','姑母','学校'][i],num(x[k]),num(y[k])]))+
            note('示例得分 = 0.28 × 母 + 0.06 × 姑 + 0.03 × 学 + 噪声。漏记不等于实际没有影响。')));
      }
      return buttons('paper',['常州 Y 氏','大型国家分布'],study)+(study?
        pair(heading('去掉军事技术扩散')+note('Turchin 等（2013），讲义 4.3，C-25。读摘要和首页。'),
          '<strong>解释的方差从 65% 降到 16%</strong><p>对照的是大型国家的时空分布。它能说明某个国家恰好在哪一年兴起吗？</p>'):
        pair(heading('论文怎样做逆向仿真？')+'<p>从族谱提取家族关系和人物属性，在家族网络上传递文化资本，比较功名分布。</p>'+
          note('50 个模拟社会，演化 2,000 代，重复 10 次。')+link('https://www.jasss.org/12/2/5.html','Yang 等（2009）· C-24'),
          '<strong>母亲约 28%　姑母约 6%　学校 3%</strong><p>母亲的权重有前提，外祖父曾登科。族谱对女性记载不全，姑母的作用仍待研究。</p>'+note('成功分支均方根误差为 0.367，一般线性模型为 0.504。双谷对照见 D21。')));
    }
    adjust(k,v){
      if(k==='miss')this.s.miss=v;
      else {const pair=this.s.pick||[.3,.8];this.s.pick=pair.map((n,i)=>i==='pq'.indexOf(k)?v:+n.toFixed(2));}
    }
    change(k,v){
      if(k!=='seed')return;
      const valid=Number.isInteger(+v)&&+v>0&&+v<2**32;
      this.warn=valid?'':'请用 1 至 4294967295 的整数。';
      this.set(valid?{seed:+v,gen:0}:{});
    }
    act(k,e){
      if(e.target.dataset.plane){
        const r=e.target.getBoundingClientRect();
        this.set({pick:[(e.clientX-r.left)/r.width,1-(e.clientY-r.top)/r.height].map(v=>+Math.min(1,Math.max(0,v)).toFixed(2))});
      }
      if(k==='one'||k==='reset'||k==='all')this.set({gen:k==='one'?Math.min(40,this.s.gen+1):k==='all'?40:0});
      if(k?.startsWith('paper'))this.set({study:+k.at(-1)});
    }
  }
  register('ga-lab',Genealogy);

  const METHODS = [['bel', '可信度', '人对"像不像人"的打分（TrueSkill）'], ['fid', '算法保真度', '与真实调查分布对照；四项检验，最要紧的是模式对应'], ['na', '归一化准确率', '以本人两周后的重答一致率为分母'], ['other', '都不是', '另用别的参照，或没有参照']];
  const STUDIES = [
    ['park23', 'Park 等 2023 生成式智能体（C-30）', 'bel', '25 个角色的小镇；100 名受试者对五种条件的回答排序，换算 TrueSkill。可信不等于真实。'],
    ['argyle', 'Argyle 等 2023 硅基样本（C-31）', 'fid', '社会科学图灵检验、向后连续性、向前连续性、模式对应。'],
    ['park24', 'Park 等 2024 千人访谈智能体（C-32）', 'na', '1,052 人各两小时访谈；GSS 上达到本人两周后自我重复准确率的 85%。'],
    ['war', 'WarAgent（C-35）', 'other', '与维基百科所记历史比对结盟与战争；国名匿名。'],
    ['chen', 'Chen 等 DH2024 正史辩论（C-29）', 'other', '只报告"君父孰先"的时代倾向，没有与专家判断对照。'],
  ];
  const SURVEY0 = () => {
    /* 五人十题，答案取 0／1；第一人：智能体与本人一致 7 题、本人两次一致 8 题（扩充部分甲七的小例子），其余四人为示例 */
    const agreeN = [7, 6, 8, 5, 7], retestN = [8, 9, 9, 7, 8], rows = [];
    for (let p = 0; p < 5; p++) for (let k = 0; k < 10; k++) { const self = (k + p) % 2; rows.push({ respondent: 'P' + (p + 1), item: k + 1, answer_self: self, answer_agent: k < agreeN[p] ? self : 1 - self, answer_retest: k >= 10 - retestN[p] ? self : 1 - self }); }
    return rows;
  };
  class Evaluation extends Experiment {
    defaults(){return {tab:0,place:{},rows:SURVEY0(),noRetest:false,study:0,person:0,item:0};}
    connectedCallback(){
      super.connectedCallback();
      this.addEventListener('dragstart',e=>{
        if(e.target.dataset.study)e.dataTransfer.setData('text/x-me-study',e.target.dataset.study);
      });
      this.addEventListener('dragover',e=>{if(e.target.closest('[data-method]'))e.preventDefault();});
      this.addEventListener('drop',e=>{
        const method=e.target.closest('[data-method]')?.dataset.method;
        if(method&&e.dataTransfer.getData('text/x-me-study')===STUDIES[this.s.study][0]){
          e.preventDefault();this.act('place-'+method);
        }
      });
    }
    body(){
      const {tab,place,rows,noRetest,study,person,item}=this.s;
      if(tab===0)return pair(heading('说“像”，拿什么作参照？')+note('Larooij 与 Törnberg 的综述提醒我们，许多研究只问“看起来像不像”。若改用调查或重答作参照，能检验什么？')+
        row(button('go1','给五项研究归类 →')),
        METHODS.slice(0,3).map(([,name,desc])=>`<div class="me-mark"><strong>${name}</strong><p>${esc(desc)}</p></div>`).join(''));
      if(tab===1){
        const [id,title,key,why]=STUDIES[study],mine=place[id],method=METHODS.find(m=>m[0]===key)[1];
        return pair(buttons('study',STUDIES.map((s,i)=>'研究'+(i+1)),study)+
          `<h2 draggable="true" data-study="${id}">${esc(title)}</h2>`+note('将题名拖到一种办法上，或直接选办法。'),
          row(...METHODS.map(([v,title])=>button('place-'+v,title,on(mine===v)+` data-method="${v}"`)))+
          (mine?`<strong>${mine===key?'相符':'实际是“'+method+'”'}</strong><p>${esc(why)}</p>`:note('其余参照或没有对照，选“都不是”。')));
      }
      const {per,mean}=L.normalizedAccuracy(noRetest?rows.map(r=>({...r,answer_retest:null})):rows);
      const p=per[person],r=rows[person*10+item];
      const toggle=button('omit',noRetest?'恢复本人重答':'去掉本人重答',on(noRetest));
      const detail=noRetest?'历史人物没有这一栏，缺少重答，分母未知。':p.self===0?'本人两次作答没有一题相同，分母为 0。':'按原答分别核对智能体和本人重答。';
      if(tab===2)return pair(buttons('person',per.map(v=>v.respondent),person)+
        row(`<label>题号<select data-k="item">${Array.from({length:10},(_,i)=>`<option value="${i}" ${i===item?'selected':''}>第 ${i+1} 题</option>`).join('')}</select></label>`,button('reset','恢复示例'))+
        row(...['answer_self','answer_agent','answer_retest'].map((k,i)=>button('change'+i,
          ['本人','智能体','重答'][i]+' '+(noRetest&&i===2?'—':r[k]?'是':'否'),off(noRetest&&i===2))))+
        note('点选回答即可改动。五人各答十题。'),
        heading(p.respondent+' 的归一化准确率')+
        `<p>智能体一致 ${Math.round(p.agree*10)}/10　重答一致 ${noRetest?'—':Math.round(p.self*10)+'/10'}</p>
        <strong>${num(p.agree)} ÷ ${p.self==null?'—':num(p.self)} = ${num(p.na)}</strong>`+note(detail,p.na==null)+row(toggle));
      return pair(heading('先按人归一化，再求平均')+`<strong>五人平均：${num(mean)}</strong>`+
        row(toggle,button('go2','回到问卷'))+note(noRetest?detail:mean==null?'有人的重答一致率为 0，五人平均不可算。':'归一化值可以大于 1。问卷为教学构造。'),
        table(['人','智能体一致','重答一致','归一化'],per.map(v=>[v.respondent,num(v.agree),v.self==null?'—':num(v.self),num(v.na)])));
    }
    change(k,v){if(k==='item')this.set({item:+v});}
    act(k){
      if(!k)return;
      if(k.startsWith('place-'))this.set({place:{...this.s.place,[STUDIES[this.s.study][0]]:k.slice(6)}});
      if(k.startsWith('study'))this.set({study:+k.at(-1)});
      if(k.startsWith('person'))this.set({person:+k.at(-1)});
      if(k.startsWith('change')){
        const key=['answer_self','answer_agent','answer_retest'][+k.at(-1)];
        if(key==='answer_retest'&&this.s.noRetest)return;
        this.set({rows:this.s.rows.map((r,i)=>i===this.s.person*10+this.s.item?{...r,[key]:1-r[key]}:r)});
      }
      if(k==='reset')this.set({rows:SURVEY0(),noRetest:false,person:0,item:0});
      if(k==='omit')this.set({noRetest:!this.s.noRetest});
    }
  }
  register('eval-lab',Evaluation);

  const types=['守约者','背约者','制裁者'];
  const acts={k:'守约',b:'背约',s:'制裁'};
  function rounds(opp,moves){
    let hurt=false,a=0,b=0;
    const log=moves.map((m,i)=>{
      const n=opp==='背约者'?'b':opp==='制裁者'&&hurt?'s':'k';
      const [x,y]=L.PAY[(m==='s'?'b':m)+(n==='s'?'b':n)];
      const left=x-(m==='s'?.5:0)-(n==='s'?3:0),right=y-(n==='s'?.5:0)-(m==='s'?3:0);
      if(m!=='k'&&n==='k')hurt=true;
      a+=left;b+=right;
      return [i+1,acts[m],acts[n],left+' / '+right];
    });
    return {a,b,log};
  }
  function population(weights){
    const sum=weights.reduce((a,b)=>a+b,0);
    if(!sum)return null;
    const shares=weights.map(x=>x/sum);
    const payoff=L.populationPayoffs(Object.fromEntries(types.map((t,i)=>[t,shares[i]])));
    return types.map((t,i)=>({share:shares[i],pay:payoff[t],wins:types.reduce((n,u,j)=>{
      const {a,b}=L.playMatch(t,u);
      return n+(a>b?shares[j]:0);
    },0)}));
  }
  const legend=names=>`<div class="me-legend">${names.map((n,i)=>`<b style="color:${colors[i]}">${n}</b>`).join('')}</div>`;
  const graph=(lines,top,xmax,cursor,labels,axis='')=>{
    const X=x=>42+380*x/xmax,Y=y=>185-166*y/top;
    return svg(438,225,labels,`<path d="M42 19H422M42 102H422M42 185H422" stroke="#bbc9c2" stroke-dasharray="4 3"/>
      <path d="M42 19V185H422" stroke="currentColor" fill="none"/>
      <text x="3" y="26">${num(top,2)}</text><text x="15" y="190">0</text>
      <text x="36" y="213">0</text><text x="230" y="213" text-anchor="middle">${axis}</text><text x="420" y="213" text-anchor="end">${num(xmax,2)}</text>
      ${lines.map((series,i)=>path(series.map(([x,y])=>[X(x),Y(y)]),colors[i],['','8 3','3 5'][i])).join('')}
      ${cursor==null?'':`<line x1="${X(cursor)}" x2="${X(cursor)}" y1="14" y2="185" stroke="#4d605b" stroke-width="2"/>`}`);
  };
  class Treaty extends Experiment {
    defaults(){return {tab:0,c:[[3,3],[5,1]],d:[1,1],opp:types[2],moves:[],shares:{守约者:.4,背约者:.4,制裁者:.2},wins:false};}
    body(){
      if(![...this.s.c.flat(),...this.s.d].every(n=>Number.isInteger(n)&&Math.abs(n)<=99)){
        Object.assign(this.s,{c:[[3,3],[5,1]],d:[1,1]});this.warn='旧表有无效值，显示原示例。';
      }
      const {tab,c,d,moves,opp,shares,wins}=this.s;
      if(tab===0){
        const n=L.nashBargain(c.map((payoff,i)=>({id:'合约'+'甲乙'[i],payoff})),d);
        const ties=n.best&&n.rows[0].product===n.rows[1].product;
        const names=['合约甲','合约乙','谈不成'];
        return pair(table(['收益','甲方','乙方'],[...c,d].map((v,i)=>[names[i],...v.map((x,j)=>
          `<input aria-label="${names[i]}${'甲乙'[j]}方" data-k="gain${i}${j}" type="number" step="1" min="-99" max="99" value="${Number.isInteger(x)?x:''}">`)]))+
          row(button('reset','还原收益'),note(this.warn||'填写 −99 至 99 的整数。',!!this.warn)),
          heading('谁比谈不成多得多少？')+
          table(['增益','甲方','乙方','乘积'],n.rows.map(r=>[r.id,...r.gains,r.product??'不可行']))+
          `<strong>${!n.best?'两份都不可行':ties?'两份并列':`选出：${n.best.id} (${n.best.payoff})`}</strong>`+
          note('纳什议价只比较双方增益都非负的合约。下一步另用三回合计分。'));
      }
      if(tab===1){
        const g=rounds(opp,moves);
        return pair(heading('乙方采用哪种策略？')+buttons('opp',types,types.indexOf(opp))+
          note('甲方先选行动。双守各得 3，双背各得 1。单方背约得 5，对方得 0。')+
          note('制裁按背约计，另付 0.5，对方再扣 3。乙方若是制裁者，受背约后从下一轮起制裁。'),
          row(...Object.entries(acts).map(([k,t])=>button('move'+k,t,off(moves.length===3))))+
          table(['轮','甲','乙','甲 / 乙'],g.log)+row(`<strong>合计　${g.a} / ${g.b}</strong>`,button('again','重开'))+
          note('更换乙方会另开一局。此处为简化实验。'));
      }
      const weights=types.map(t=>shares[t]),pop=population(weights);
      if(tab===2)return pair(heading('对手的构成变了')+
        types.map((t,i)=>range('share'+i,t,weights[i],0,1,.05)).join('')+
        note('三个权重除以总和，得到对手份额。'),
        live(pop?table(['策略','份额','均收益','胜率'],pop.map((v,i)=>[types[i],num(v.share*100,1)+'%',num(v.pay),num(v.wins*100,1)+'%']))+
          note('每种策略都与三类对手打三回合，按份额加权。总分高者胜，平局不计胜。'):
          note('权重全为零，无法计算。请调高至少一项。',true))+row(button('go3','比较曲线 →')));
      if(tab===3){
        const total=weights[0]+weights[1];
        const ratio=total?weights[0]/total:.5;
        const sweep=Array.from({length:21},(_,i)=>population([(1-i/20)*ratio,(1-i/20)*(1-ratio),i/20]));
        const series=types.map((_,j)=>sweep.map((s,i)=>[i*5,wins?s[j].wins*100:s[j].pay]));
        return pair(graph(series,wins?100:15,100,pop?pop[2].share*100:null,wins?'获胜百分比':'每局平均收益','制裁者份额（%）')+legend(types),
          row(button('pay','平均收益',on(!wins)),button('wins','胜率（%）',on(wins)))+
          note(total?`其余对手中守约者占 ${num(ratio*100,1)}%，保持不变。`:'其余两种权重均为零，扫描时各取一半。')+
          (pop?`<strong>当前制裁者占 ${num(pop[2].share*100,1)}%</strong>`+
            note(types.map((t,i)=>t+' '+(wins?num(pop[i].wins*100,1)+'%':num(pop[i].pay))).join('　')):
            note('全零时只有假设曲线，没有当前读数。',true))+
          note(wins?'本例守约者和制裁者的胜率都为 0，两线重合。平局也可能有收益。':'曲线反映示例规则。换到胜率，三类策略的排序还一样吗？'));
      }
      return pair(heading('规则由研究者写出')+
        '<p>Kramár 等（2022）报告，背约者获胜次数接近守约者的三倍。有制裁时，学习型背约者守约超过 99.7%。</p>'+
        note('论文数据。公开代码只有无谈判版。')+
        row(link('https://doi.org/10.1038/s41467-022-34473-5','论文'),link('https://deepmind.google/blog/ai-for-the-board-game-diplomacy/','研究介绍')),
        heading('大模型怎样背约？')+note('Duffy（2025）比较 18 种模型。对照承诺、私下日记与命令，项目示例的一局中有以下计数。')+
        table(['模型','撒谎次数','其中有意'],[['o3',195,71],['Claude Opus 4',96,0]])+
        link('https://github.com/EveryInc/AI_Diplomacy','项目说明 · C-36'));
    }
    change(k,v){
      if(!k.startsWith('gain'))return;
      const i=+k[4],j=+k[5],data=[...this.s.c,this.s.d].map(p=>p.slice());
      if(!v.trim()||!Number.isInteger(+v)||Math.abs(+v)>99){this.warn='无效，已保留原值。';return this.render();}
      data[i][j]=+v;this.warn='';this.set({c:data.slice(0,2),d:data[2]});
    }
    adjust(k,v){this.s.shares[types[+k.at(-1)]]=v;}
    act(k){
      if(!k)return;
      if(k==='reset'){this.warn='';this.set({c:[[3,3],[5,1]],d:[1,1]});}
      if(k.startsWith('opp'))this.set({opp:types[+k.at(-1)],moves:[]});
      if(k==='again')this.set({moves:[]});
      if(k.startsWith('move')&&this.s.moves.length<3)this.set({moves:[...this.s.moves,k.at(-1)]});
      if(k==='wins'||k==='pay')this.set({wins:k==='wins'});
    }
  }
  register('diplomacy-lab',Treaty);

  const S=window.W9Setting;
  const qin=S.qin;
  class SettingLab extends Experiment {
    defaults(){return {tab:0,idx:0};}
    get labels(){return Through.get().setting_labels;}
    get local(){return this.labels.filter(x=>x.annotator==='本机'&&qin.some(s=>s.id===x.sentence_id&&s.sentence===x.sentence));}
    get hands(){
      const rec=Through.get();
      if(!rec.setting_hands&&this.s.counts){
        rec.setting_hands={};
        for(const s of qin)for(const c of S.classes){
          const k=s.id+'|'+c,v=this.s.counts[k];
          if(/^\d{1,4}$/.test(v))rec.setting_hands[k]=+v;
        }
        delete this.s.counts;
        store.set(this.key,this.s);store.set('through',rec);
      }
      return rec.setting_hands||{};
    }
    body(){
      const {tab,idx}=this.s,s=qin[idx],hands=this.hands;
      const full=this.local,chosen=full.find(x=>x.sentence_id===s.id)?.label;
      const marked=full.filter(x=>x.label==='已知结局').length;
      const summary=`已标 ${full.length}/7　已知结局 ${marked}/7（${num(marked*100/7,1)}%）`;
      const source=buttons('q',qin.map((r,i)=>String(i+1)),idx)+
        note(`第 ${idx+1} 句　·　${s.field}`)+`<p lang="en">${esc(s.sentence)}</p><strong>${esc(s.translation)}</strong>`;
      const legacy=this.labels.filter(x=>x.sentence_id===undefined).length;
      const imported=this.labels.filter(x=>x.annotator!=='本机'&&x.sentence_id===s.id&&x.sentence===s.sentence);
      if(tab===0)return pair(source,heading('这句话的依据是什么？')+
        buttons('mark',S.classes,S.classes.indexOf(chosen))+row(button('undo','撤销本句',off(!chosen)),button('go1','看全班 →'))+
        `<p>${summary}</p>`+note('按全部七句计。三类是读者的判断，设定没有逐句注明出处。'));
      if(tab===1)return pair(source,table(['来源','本人','导入','举手'],S.classes.map((c,i)=>[
        c,chosen===c?'✓':'—',imported.filter(x=>x.label===c).length,
        `<input aria-label="${c}举手人数" type="number" min="0" max="9999" data-k="hand${i}" value="${hands[s.id+'|'+c]||0}">`]))+
        note(this.warn||(legacy?'旧表有 '+legacy+' 条未分组，未计入。导入按组，举手按人。':'导入按组，举手按人。两列可能重复，分开看。'),!!this.warn)+row(button('go2','导入各组'),button('go0','回到本句')));
      if(tab===2)return pair(heading('交出本组判断')+`<p>${summary}</p>`+
        row(button('export','导出本人标注',off(!full.length)),button('go0','继续标注'))+note('导出有标注的原句和类别，保留句子编号。'),
        heading('讲台电脑汇总')+row(button('choose','选择标注表'),button('go1','查看分布'))+
        '<input hidden type="file" data-k="file" accept=".csv,.tsv,.json">'+
        note('每份文件算一组，同一组只导入一次。先检查，再加入。')+
        `<div role="status">${esc(this.msg||'本页只读取本机标注表。')}</div>`+
        (this.batch?row(button('accept','加入这一组'),button('cancel','取消')):''));
      return pair(heading('追到输入文件')+
        '<p>Hua 等，WarAgent 战国情景。化名 Q，变量名 Qin。五栏分作七句，“历史背景”占三句。</p>'+
        note('第 291–301 行，2026 年 11 月 8 日取得。Apache-2.0。')+
        link('https://github.com/agiresearch/WarAgent/blob/main/src/history_setting/agent_profile_Warring.py#L291-L301','agent_profile_Warring.py'),
        heading('从“扩张”回查设定')+
        '<p>如果仿真得出 Q 国扩张，先检查哪些话已经给出了行动方向。</p>'+
        row(button('back4','第 5 句 · 背景'),button('back6','第 7 句 · 政策'))+note('只读设定，未运行 WarAgent。讲义 4.5 及附录。'));
    }
    async change(k,v,t){
      if(k.startsWith('hand')){
        const key=qin[this.s.idx].id+'|'+S.classes[+k.at(-1)];
        if(!/^\d{1,4}$/.test(v)){this.warn='请输入 0 至 9999 的整数。已保留原数。';return this.render();}
        this.warn='';Through.get().setting_hands={...this.hands,[key]:+v};Through.save();
      }
      if(k!=='file'||!t.files?.length)return;
      const f=t.files[0],token=this.readId=Symbol();
      this.batch=null;this.msg='正在核对原句…';this.render();
      try{
        const text=await f.text();
        if(token!==this.readId)return;
        this.batch=S.read(text,f.name);
        this.msg=`已核 ${this.batch.length} 句。加入后每句各增一票。`;
      }catch(err){this.msg='未加入，原计数保留。请核对原句、编号和类别。';}
      this.render();this.querySelector(this.batch?'[data-k="accept"]':'[data-k="choose"]')?.focus();
    }
    act(k){
      if(!k)return;
      const s=qin[this.s.idx];
      if(k.startsWith('q')||k.startsWith('back')){this.warn='';this.set({idx:+k.at(-1),tab:k[0]==='b'?0:this.s.tab});}
      if(k.startsWith('mark')||k==='undo'){
        const rows=this.labels.filter(x=>!(x.sentence_id===s.id&&x.annotator==='本机'));
        if(k!=='undo')rows.push(S.normalize({sentence:s.sentence,label:S.classes[+k.at(-1)]},'本机'));
        Through.get().setting_labels=rows;Through.save();
      }
      if(k==='export'&&this.local.length){
        const quote=v=>'"'+v.replaceAll('"','""')+'"';
        const lines=this.local.map(r=>[r.sentence_id,r.sentence,r.label].map(quote).join(','));
        download('Q国设定标注.csv','sentence_id,sentence,label\r\n'+lines.join('\r\n'),'text/csv');
      }
      if(k==='choose')this.querySelector('[data-k=file]').click();
      if(k==='cancel'){this.batch=null;this.msg='已取消，计数未变。';this.render();}
      if(k==='accept'&&this.batch){
        const rows=this.batch;this.batch=null;
        try{S.add(rows);this.msg=`已加入 1 组，共 ${rows.length} 句。`;}
        catch{this.msg='原记录与本版有异，未加入。';}
        this.render();this.querySelector('[data-k=choose]')?.focus();
      }
    }
  }
  register('qin-lab',SettingLab);

  function trace(a,c){
    const {xs,ys}=L.diffEq({a,c});
    const fail=xs.findIndex((x,i)=>![x,ys[i]].every(n=>Number.isFinite(n)&&n>=0));
    const end=fail<0?60:fail-1;
    return {xs:xs.slice(0,end+1),ys:ys.slice(0,end+1),end,fail};
  }
  const flows=(x,y,a,c)=>[[x,.1*x*(1-x),c*x*y],[y,a*x*y,.08*y]];
  const formatStep=(x,y,a,c,t)=>{
    const rows=flows(x,y,a,c);
    return table(['t = '+t,'原量','流入','流出','下一步'],rows.map(([v,u,w],i)=>[
      'xy'[i],num(v),num(u,4),num(w,4),`<b>${num(v+u-w)}</b>`]));
  };
  class Dynamics extends Experiment {
    defaults(){return {tab:0,a:.5,c:.6,t:60,step:0,phase:false,logi:false};}
    body(){
      const {tab,a,c,phase,logi,step}=this.s;
      const {xs,ys,end,fail}=trace(a,c);
      const t=Math.min(end,this.s.t),x=xs[t],y=ys[t];
      const params=range('c','消耗 c',c,.1,2,.05)+range('a','增长 a',a,.1,1.5,.05);
      const reset=row(button('reset','恢复甲四'));
      const warning=fail>0?note(`第 ${fail} 步越出非负范围，停在上一步。`,true):'';
      if(tab===0){
        const i=Math.max(0,step-1);
        return pair(heading('同一步的两个起点')+
          '<p>x 是农业人口，y 是汲取者。土地承载力取 1，两者使用同一单位。</p>'+
          `<div class="me-equation">x′ = x + 0.10x(1 − x) − ${c}xy<br>y′ = y + ${a}xy − 0.08y</div>`+
          note('初始值 x = 0.5，y = 0.1。这两式都取更新前的值。'),
          heading(step?`第 ${step} 步`:'从 t = 0 开始')+
          (step?formatStep(xs[i],ys[i],a,c,i)+
            note(`先加流入，再减流出。表中用近似值，计算保留原精度。`):note('先算农业人口的增长和消耗，再算汲取者的增长和减员。'))+
          row(button('next','下一步',off(step>=3)),button('clear','重来'),button('go1','看 60 步 →')));
      }
      const upper=Math.ceil(Math.max(1,...xs,...ys)*10)/10;
      const time=range('t','时间 t',t,0,60,1);
      const result=`<strong>t = ${t}　x = ${num(x)}　y = ${num(y)}</strong>`;
      const cursor=live(result+warning,2);
      if(tab===1){
        const series=phase?[xs.map((v,i)=>[v,ys[i]])]:[xs,ys,...(logi?[L.logistic()]:[])].map(arr=>arr.map((v,i)=>[i,v]));
        const chart=graph(series,upper,phase?upper:60,phase?null:t,'两变量轨迹',phase?'农业人口 x':'时间 t');
        const plot=phase?chart.replace('</svg>',dot(42+380*x/upper,185-166*y/upper,colors[1],6)+'</svg>'):chart;
        return pair(live(plot+(phase?note('纵轴为 y，圆点为当前时点。'):legend(['农业人口 x','汲取者 y',...(logi?['单变量 x']:[])])))+
          row(button('phase','相平面',on(phase)),button('logi','单变量对照',on(logi)),button('reset','恢复甲四')),
          cursor+params+time+live(note(logi?`去掉汲取者，单变量逻辑斯蒂增长在此步为 ${num(L.logistic()[t])}。`:'拖动时间，再查同一步的流入与流出。'),3));
      }
      if(tab===2){
        const tanks=flows(x,y,a,c).map(([v,u,w],i)=>
          `<div class="me-tank"><div><b style="height:${100*v/upper}%;background:${colors[i]}"></b></div>
          <div><strong>${'xy'[i]} = ${num(v)}</strong><p>＋ ${i?'axy':'0.1x(1−x)'} ≈ ${num(u,4)}</p>
          <p>− ${i?'0.08y':'cxy'} ≈ ${num(w,4)}</p></div></div>`).join('');
        return pair(live(tanks),heading('两种流量相等吗？')+
          note('消耗和增长都与 xy 成正比。两式的系数分别为 c 和 a。图中给出从当前步出发的流量。')+
          params+time+live(note(`两箱上限同为 ${upper}，按土地承载力计。`)+warning,4));
      }
      const scan=[.2,.4,.6,.8,1,1.2,1.6,2].map(z=>{
        const q=trace(a,z);
        return [z,q.end===60?num(q.xs[60]):'越界',q.end===60?num(q.ys[60]):'越界'];
      });
      return pair(heading('只换 c，比较第 60 步')+range('a','固定 a',a,.1,1.5,.05)+
        note('比较同一时点的存量。末值接近零，仍不能据此判断长期崩溃。吕鹏、李浩的四类主体见 D21。')+reset,
        live(table(['消耗 c','x₆₀','y₆₀'],scan)));
    }
    adjust(k,v){this.s[k]=v;}
    act(k){
      if(k==='next')this.set({step:Math.min(3,this.s.step+1)});
      if(k==='clear')this.set({step:0});
      if(k==='reset')this.set({...this.defaults(),tab:this.s.tab});
      if(k==='phase')this.set({phase:!this.s.phase,logi:false});
      if(k==='logi')this.set({logi:!this.s.logi,phase:false});
    }
  }
  register('dyn-lab',Dynamics);
})();
