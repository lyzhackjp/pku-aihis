// 候选，未经教师确认。第九周 D20–D24。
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
      rerender(this,`<div class="sm me closing"><nav aria-label="本页步骤">${labels.map((s,i)=>button('tab'+i,s,on(this.s.tab===i))).join('')}</nav>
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
      const dst=this.querySelector('.sm-view > .sm-pair');
      for(const [i,child] of [...tmp.firstElementChild.children].entries()){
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

  const MF = [['pattern', '要解释的格局', '史料中看到的、想要解释的分布或变化'], ['actors', '行动者', '谁；有哪些属性'], ['environment', '环境与制度', '约束是什么'], ['rules', '规则', '写成“如果……就……”，或交给模型'], ['schedule', '时间推进', '一步多久；谁先动'], ['observation', '观测与检验', '记录什么？与哪些史料和零模型对照？']];
  const ODD = ['1. 目的与格局', '2. 实体、状态变量与尺度', '3. 过程概览与调度', '4. 设计概念', '5. 初始化', '6. 输入数据', '7. 子模型'];
  const ODD_DEFAULT = { '1. 目的与格局': 'pattern', '2. 实体、状态变量与尺度': 'actors', '3. 过程概览与调度': 'schedule', '4. 设计概念': 'rules', '5. 初始化': 'actors', '6. 输入数据': 'environment', '7. 子模型': 'rules' };
  const STAGES=[['史料包与时点','D09'],['条件卡','D12'],['运行记录','D01'],['逐句标注','D08'],['仿真记录','D13'],['机制卡','D22'],['有限论断','D23']];
  const CHECKLIST = ['论断只说到所用史料能支持的程度', '每条模拟输出都附了条件卡', '至少有一段回答做了逐句检查', '没有把模拟输出当作史料引用', '机制卡的每一栏都标了来源'];

  const options=(items,v)=>items.map(([key,text])=>`<option value="${esc(key)}" ${key===v?'selected':''}>${esc(text)}</option>`).join('');
  const select=(key,label,items,v)=>`<label>${label}<select data-k="${key}">${options(items,v)}</select></label>`;
  const pages=(i,n,k)=>row(button(k+'prev','上一条',off(i===0)),`${i+1} / ${n}`,button(k+'next','下一条',off(i>=n-1)));
  const move=(k,i)=>i+(k.endsWith('next')?1:-1);
  const original=['史料','理论','已知结局'];
  const grid=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i));
  function pointer(e) {
    const plane=e.target.closest('[data-plane]');
    if(plane)return new DOMPoint(e.clientX,e.clientY).matrixTransform(plane.getScreenCTM().inverse());
  }
  // 标准势函数。跟随当前的极小值，在折点显示并合根，越界才跳。
  function settle(S,u,w){
    const {roots:r,onBoundary}=L.cuspState(u,w);
    if(r.length===1)return r[0];
    const divide=onBoundary?-1.5*w/u:r[1];
    return S<divide || (S===divide && divide<0)?r[0]:r.at(-1);
  }
  function profile(u,w,S){
    const vs=grid(144,t=>[t*5.2-2.6,L.cuspV(t*5.2-2.6,u,w)]);
    const vals=vs.map(p=>p[1]),lo=Math.min(...vals),hi=Math.max(...vals);
    const X=x=>204+68*x,Y=y=>192-(y-lo)/(hi-lo)*168;
    const y=Y(L.cuspV(S,u,w));
    return svg(406,222,'势能随 S 变化，橙色球为当前分支',
      `<path d="M27 18V198H387 M204 18V198" stroke="#b0bfb7" fill="none"/>
       <text x="1" y="17">V</text><text x="388" y="202">S</text>
       <text x="55" y="218">−2</text><text x="199" y="218">0</text><text x="335" y="218">2</text>`+
      path(vs.map(([x,v])=>[X(x),Y(v)]),colors[0])+dot(X(S),y-7,colors[1],8));
  }
  function plane(u,w,traj) {
    const U=x=>34+(x+4)*65,W=y=>126-y*24;
    const edge=s=>path(grid(60,t=>[-4*t,s*Math.sqrt(256*t**3/27)]).map(([x,y])=>[U(x),W(y)]),s>0?colors[1]:colors[2]);
    return `<svg class="me-figure" data-plane role="img" aria-label="点选底面的控制量" viewBox="0 0 394 250">
      <path d="M34 126H362 M294 24V229" stroke="#91a59e"/>
      <text x="367" y="130">u</text><text x="288" y="18">w</text>
      <text x="8" y="132">−4</text><text x="299" y="37">4</text><text x="297" y="227">−4</text>
      ${edge(1)+edge(-1)+path(traj.map(([x,y])=>[U(x),W(y)]),colors[0],'6 3')}
      ${traj.map(([x,y])=>dot(U(x),W(y),colors[0],4)).join('')+dot(U(u),W(w),'#162e32',7)}
      </svg>`;
  }
  function surface(u,w,S,angle){
    // 以 u 和 S 参数化平衡面，w 由三次方程反解。限在底面的可见范围内。
    const a=angle*Math.PI/180;
    function project(x,y,z){
      const i=(x+1.5)*34,j=18*y;
      return [190+i*Math.cos(a)-j*Math.sin(a),154+(i*Math.sin(a)+j*Math.cos(a))*.47-30*z];
    }
    const lines=[];
    function curve(points,color){
      let part=[];
      for(const [x,z] of points){
        const y=-(z**3)-x*z;
        if(Math.abs(y)<=4)part.push(project(x,y,z));
        else if(part.length){lines.push(path(part,color));part=[];}
      }
      if(part.length)lines.push(path(part,color));
    }
    grid(15,t=>curve(grid(120,s=>[-4+5*t,-2.4+s*4.8]),'#689589'));
    grid(22,t=>curve(grid(80,s=>[-4+5*s,-2.4+t*4.8]),'#689589'));
    const axis=[[1,-4,-2.5,'u'],[-4,4,-2.5,'w'],[-4,-4,2.5,'S']].map(([x,y,z,k])=>{
      const p=project(x,y,z);
      return path([project(-4,-4,-2.5),p],'#75867d')+`<text x="${p[0]+3}" y="${p[1]-4}">${k}</text>`;
    }).join('');
    const fold=path(grid(100,t=>{const z=(2*t-1)*Math.sqrt(4/3);return project(-3*z*z,2*z**3,z);}),colors[1]);
    return svg(380,308,'三次方程的平衡面，橙线为折痕',`<g class="cl-mesh">${axis+lines.join('')}</g>${fold+dot(...project(u,w,S),'#142f31',7)}`);
  }
  class Cusp extends Experiment {
    defaults(){return {tab:0,u:-3,w:0,S:Math.sqrt(3),traj:[],labels:{},track:0,angle:38};}
    body(){
      const {tab,u,w,S,angle,traj,labels,track}=this.s;
      const {roots,D,onBoundary,region}=L.cuspState(u,w),s=settle(S,u,w);
      const state=`S = ${num(s)}　·　${region}`;
      const sliders=range('w','控制 w',w,-4,4,.05)+range('u','控制 u',u,-4,1,.1);
      if(tab<2)return pair(profile(u,w,s)+row(button('left','从左侧放球'),button('right','从右侧放球')),
        live(heading(state)+ (tab===0?`<p>V(S) = S⁴/4 + uS²/2 + wS</p>`:
          `<p>S³ + uS + w = 0</p><p>实根　${roots.map(x=>num(x)).join('，')}</p><p>4u³ + 27w² = <b>${num(D)}</b></p>`))+
        sliders+live(row(button('zero','起点'),button('fold','w = 2'),button('jump','再加 0.05',off(w>=4))),2)+
        live(note(onBoundary?(roots.length===1?'尖点处三根重合。':'在边界上，两个根合并。再越过边界，只余一洼。'):
            tab===0?'从右洼出发，调大 w。越界后把 w 拉回 0，看球落在哪一边。':'负值有三个不同实根，正值只有一个。中间的根对应峰顶。'),1));
      if(tab===2)return pair(surface(u,w,s,angle),heading('折痕投到底面，就是边界')+
        `<p>w = −S³ − uS　·　黑点 S = ${num(s)}</p>`+range('angle','旋转',angle,0,360,2,angle+'°')+
        note('金观涛、刘青峰用无组织力量与一体化调节力量解释盛衰。这里按甲五补出的标准式作图。')+
        note('《兴盛与危机》2010 年版第 413 页式（11.4）印作“>”，与文字所述方向相反，待核。',true));
      if(tab===3)return pair(plane(u,w,traj)+note('橙线 w > 0，蓝线 w < 0。黑点为当前值，虚线依次连接已记的点。'),
        live(heading(state))+sliders+row(button('point','记下此点'),button('clear','清空轨线'),`已有 ${traj.length} 点`)+
        note('也可直接点底面。每一步跟随原来的洼。连线只标次序，不能读作王朝寿命。'));
      const names=['','西汉','东汉','唐','明','清','秦','晋','隋','宋','其他'];
      const choices=list=>list.map(x=>[x,x||'未选']);
      const one=labels[track]||{};
      return pair(heading('图 11.11 只标字母')+
        `<p>长周期　a₁ 至 a₄ 经 b 到 d<br>西汉、东汉、唐、明、清</p>
         <p>短周期　a₅、a₆ 直接到 d<br>秦、晋、隋</p>`+
        note('宋另列为后期王朝。归类据第 416–419 页正文，书中未逐一配对。'),
        buttons('track',['a₁','a₂','a₃','a₄','a₅','a₆'],track)+
        select('dynasty','试贴朝代',choices(names),one.dynasty)+select('basis','依据',choices(['',...original]),one.basis)+
        note(one.basis==='已知结局'?'若凭寿命倒推建朝条件，就把待解释的结局写进了起点。':'第 417 页说建朝时缺少相应统计。凭什么把这个朝代放在这里？',one.basis==='已知结局'));
    }
    update(u,w){Object.assign(this.s,{u,w,S:settle(this.s.S,u,w)});}
    adjust(k,v){if(k==='angle')this.s.angle=v;else this.update(k==='u'?v:this.s.u,k==='w'?v:this.s.w);}
    change(k,v){const i=this.s.track,a=this.s.labels;this.set({labels:{...a,[i]:{...a[i],[k]:v}}});}
    act(k,e){
      const p=pointer(e);
      if(p){
        if(p.x<34||p.x>359||p.y<30||p.y>222)return;
        this.update(Math.round(((p.x-34)/65-4)*10)/10,Math.round((126-p.y)/24*20)/20);
        k='point';
      }
      const {u,w,traj}=this.s;
      if(k==='point')return this.set({traj:[...traj,[u,w]]});
      if(k==='clear')return this.set({traj:[]});
      if(k?.startsWith('track'))return this.set({track:+k.slice(5)});
      if(k==='zero')return this.set({u:-3,w:0,S:Math.sqrt(3)});
      if(k==='fold'||k==='jump'){this.update(u,k==='fold'?2:Math.min(4,(Math.round(w*20)+1)/20));this.set({});}
      if(k==='left'||k==='right')this.set({S:settle(k==='left'?-3:3,u,w)});
    }
  }
  register('cusp-lab',Cusp);


  const valleyOf=([p,q])=>(p-.25)**2+(q-.7)**2<=(p-.75)**2+(q-.3)**2?'左上':'右下';
  function contour(kind,point,hits){
    const x=p=>30+250*p,y=q=>265-250*q;
    const centers=kind==='double'?[[.25,.7],[.75,.3]]:[[.6,.4]];
    const rings=grid(11,t=>centers.map(([p,q])=>`<circle cx="${x(p)}" cy="${y(q)}" r="${(12-11*t)*20}" fill="hsl(168 43% ${92-70*t}%)"/>`).join('')).join('');
    return svg(306,302,'误差越小颜色越深，点图查看参数',
      `<defs><clipPath id="cl-frame"><rect x="30" y="15" width="250" height="250"/></clipPath></defs>
       <g clip-path="url(#cl-frame)">${rings}</g><path d="M30 15V265H280" fill="none" stroke="currentColor"/>
       <text x="6" y="25">1</text><text x="8" y="144">q</text><text x="14" y="285">0</text>
       <text x="150" y="285">p</text><text x="274" y="285">1</text>
       ${hits.map(([p,q])=>dot(x(p),y(q),'#f4b947',5)).join('')}
       ${point?dot(x(point[0]),y(point[1]),colors[1],7):''}
       <rect x="30" y="15" width="250" height="250" data-plane="search" fill="transparent"/>`,'me-valley');
  }
  class Search extends Experiment {
    defaults(){return {tab:0,pick:[.5,.5],ten:false,kind:'double',part:0};}
    body(){
      const {tab,kind,ten,part}=this.s,pt=this.s.pick||[.5,.5],two=kind==='double';
      const switcher=row(button('double','双谷',on(two)),button('single','单谷',on(!two)));
      if(tab===0)return pair(contour(kind,pt,[])+note('横轴 p，纵轴 q。色阶越深，误差越小。'),
        switcher+live(heading('误差 E = '+num(L.SURFACES[kind](...pt),5)))+
        range('p','参数 p',pt[0],0,1,.01)+range('q','参数 q',pt[1],0,1,.01)+
        row(...(two?[button('upper','左上谷底'),button('lower','右下谷底')]:[button('middle','谷底')]))+
        note('E 是到最近谷底的距离平方。点选参数试一试。'));
      if(tab===3)return pair(heading('3,000 组参数里选一组')+
        `<p>虎、狼、羊、草分别代表外敌、统治阶级、农民和土地。作者拟合公元前 221 年至 1912 年的朝代序列，再重复 20,000 次检验稳健性。</p>`+
        note('吕鹏、李浩《古代农业帝国兴衰周期律 ABM 仿真研究》，《科学·经济·社会》2024 年第 1 期，第 81–102 页，第三至五节。'),
        heading('换一种机制，还能拟合吗？')+
        `<p>作者称所选参数只是“最优解之一”。双谷实验只换参数，替代机制还要另做检验。</p>`+
        note('还要比零模型。讲义 5.2 引 Turchin 等（2013），两模型解释的方差分别为 65% 和 16%。'));
      const runs=ten?Array.from({length:10},(_,i)=>L.gaRun(kind,{seed:i+1})):[];
      const upper=runs.filter(r=>valleyOf(r.best)==='左上').length;
      const counts=two?`左上 ${upper} 次　右下 ${10-upper} 次`:'同一谷底附近 10 次';
      if(tab===1)return pair(contour(kind,null,runs.map(r=>r.best))+note('黄点是各次终点，接近时会重叠。'),
        switcher+heading(ten?counts:'十次搜索会落到哪里？')+
        `<p>种子 1–10。每代保留 30 个体中的前 10 名，再交叉、变异，共 40 代。</p>`+
        row(button('ten',ten?'收起结果':'重复十次'),button('go2','逐次核对',off(!ten)))+
        note(ten?'切换单谷与双谷，用同一组种子重新计算。':'沿用 D15 的遗传算法，换一个误差函数。'));
      if(!ten)return row(heading('尚无十次搜索结果'),button('go1','去重复十次'));
      return pair(heading((two?'双谷':'单谷')+' · '+counts)+switcher+
        note('双谷按离哪个谷底近分组。相近的拟合误差，并不能唯一确定参数。')+
        buttons('part',['1–5 次','6–10 次'],part),
        table(['种子','p','q','误差 E','谷'],runs.slice(part*5,part*5+5).map((r,i)=>[i+1+5*part,...r.best.map(x=>num(x,4)),num(r.E,6),two?valleyOf(r.best):'单谷'])));
    }
    adjust(k,v){const p=this.s.pick||[.5,.5];this.s.pick=k==='p'?[v,p[1]]:[p[0],v];}
    act(k,e){
      const p=pointer(e);
      if(p&&this.s.tab===0)return this.set({pick:[p.x-30,265-p.y].map(x=>Math.max(0,Math.min(1,Math.round(x*.4)/100)))});
      if(['single','double'].includes(k))return this.set({kind:k});
      if(k==='ten')return this.set({ten:!this.s.ten,part:0});
      if(k?.startsWith('part'))return this.set({part:+k.at(-1)});
      if(['upper','lower','middle'].includes(k))this.set({pick:{upper:[.25,.7],lower:[.75,.3],middle:[.6,.4]}[k]});
    }
  }
  register('equi-lab',Search);

  const toggle=(key,label,yes)=>`<label class="cl-check"><input type="checkbox" data-k="${key}" ${yes?'checked':''}>${esc(label)}</label>`;
  const example=['对谈能否守住 1906 年的时点？比较两人立论的共同前提。','两位行动者。各自的记忆随发言更新。','三轮，每轮各说一次，主持人安排顺序。','由模型决定下一句话。可以保存提示和输出，却看不到完整的决策规则。','人设及各自获准使用的指定史料。','每轮不另接外部数据。','模型接口、具体型号、温度等。'];
  const fields=MF.map(([k,name])=>[k,name]);
  function audit(m){
    const f=k=>m.fields[k]||{text:'',origin:[]};
    const filled=fields.filter(([k])=>f(k).text.trim());
    const map={...ODD_DEFAULT,...m.odd};
    return {f,filled,map,
      missing:filled.filter(([k])=>!f(k).origin.length),
      red:fields.filter(([k])=>f(k).origin.includes('已知结局')),
      gaps:ODD.filter(o=>!map[o]||!f(map[o]).text.trim())};
  }
  const names=arr=>arr.map(x=>x[1]).join('、')||'无';
  const mechId=()=> 'mech-'+crypto.randomUUID();
  const blankCard=()=>({id:mechId(),title:'',fields:{},llm:false,odd:{}});
  class Mechanism extends Experiment {
    defaults(){return {...blankCard(),tab:0,field:0,item:0};}
    connectedCallback(){
      super.connectedCallback();
      this.addEventListener('dragstart',e=>{
        if(e.target.dataset.slot)e.dataTransfer.setData('text/plain',e.target.dataset.slot);
      });
      this.addEventListener('dragover',e=>{if(e.target.closest('[data-drop]'))e.preventDefault();});
      this.addEventListener('drop',e=>{
        const k=e.dataTransfer.getData('text/plain');
        if(!e.target.closest('[data-drop]')||!fields.some(([id])=>id===k))return;
        e.preventDefault();this.change('map',k);
      });
    }
    body(){
      const {tab,title,field,item,llm}=this.s,[key,label,hint]=MF[field];
      const {f,filled,map,missing,red,gaps}=audit(this.s),v=f(key);
      const save=row(button('save','记入贯穿页'),`<a href="#D23">查记录 ↗</a>`)+note(this.warn||'记入时更新同一张卡。');
      if(tab===0)return pair(heading(field===0?'两人一组，先写前四栏':'第 '+(field+1)+' 栏 · '+label+(field>=4?'（课后）':''))+
        `<label class="cl-title">题目<input data-k="title" value="${esc(title)}" placeholder="清末留日学生与报刊论战的传播"></label>`+
        row(...fields.map(([k,n],i)=>button('field'+i,(i+1)+' '+n,on(i===field))))+
        (field===0?note('预备题可追踪同一论战话题在各报刊上出现的先后。'):''),
        (field===0?heading(label):'')+
        `<label>${esc(hint)}<textarea data-k="text" rows="3">${esc(v.text)}</textarea></label>`+
        row(...original.map((o,i)=>toggle('src'+i,o,v.origin.includes(o))))+
        (key==='rules'?toggle('llm','规则交给大模型',llm):'')+
        (v.origin.includes('已知结局')?note('检查这一栏有没有把结局写进起点。',true):'')+
        (key==='rules'&&llm?note('规则不可见，请记录型号与温度。'):'')+save);
      if(tab===1)return pair(heading(`已填 ${filled.length} / 6 栏`)+
        table(['栏目','已写','来源'],fields.map(([k,n])=>[n,f(k).text.trim()?'是':'—',f(k).origin.join('、')||'—'])),
        heading('哪些设定来自结局？')+note('已知结局　'+names(red),!!red.length)+note('未标来源　'+names(missing),!!missing.length)+
        note('ODD 缺项　'+(gaps.map(o=>o[0]).join('、')||'无'))+save);
      const o=ODD[item],bar=buttons('item',ODD.map(o=>o[0]),item);
      if(tab===3)return pair(heading('示例 · 梁章对谈')+bar+note('据讲义附录乙二，栏目据 Grimm 等（2020）图 1。'),
        heading(o)+`<p>${example[item]}</p>`+note('经典模型可逐条列出规则。大模型行动者的决策过程仍需另外研究。'));
      return pair(heading('对应 ODD 七项')+bar+
        row(...fields.map(([k,n])=>button('map'+k,n,`draggable="true" data-slot="${k}"`)))+
        note('选编号，再点选或拖入栏目。可用下拉框改选或留空。'),
        `<div data-drop>${heading(o)}${select('map','对应栏目',[['','留空'],...fields],map[o])}</div>`+
        note('未对应或未填　'+(gaps.map(o=>o[0]).join('、')||'无'),gaps.length>0)+
        (llm?note('第 4 项交给模型，规则不可见。请在条件卡中记录型号与温度。',true):'')+save);
    }
    onInput({target:t}){
      this.warn='';
      if(t.dataset.k==='title')this.s.title=t.value;
      if(t.dataset.k==='text'){
        const k=MF[this.s.field][0];
        this.s.fields[k]={text:t.value,origin:this.s.fields[k]?.origin||[]};
      }
      store.set(this.key,this.s);
      const msg=this.querySelector('[data-k="save"]')?.parentElement.nextElementSibling;
      if(msg)msg.textContent='修改后请重新记入。';
    }
    change(k,v,t){
      this.warn='';
      if(k==='map')return this.set({odd:{...this.s.odd,[ODD[this.s.item]]:v}});
      if(k==='llm')return this.set({llm:t.checked});
      if(k.startsWith('src')){
        const key=MF[this.s.field][0],prev=this.s.fields[key]||{text:'',origin:[]},o=original[+k.at(-1)];
        this.s.fields[key]={...prev,origin:t.checked?[...prev.origin,o]:prev.origin.filter(s=>s!==o)};
        this.set({});
      }
    }
    act(k){
      if(!k)return;
      this.warn='';
      if(k.startsWith('field'))return this.set({field:+k.at(-1)});
      if(k.startsWith('item'))return this.set({item:+k.at(-1)});
      if(k.startsWith('map'))return this.change('map',k.slice(3));
      if(k==='save'){
        const {id,title,fields,llm,odd}=this.s;
        if(!audit(this.s).filled.length){this.warn='至少写一栏再记入。';return this.render();}
        const card={id,title,fields:structuredClone(fields),llm_rules:llm,odd:{...ODD_DEFAULT,...odd}};
        this.warn='已记入。可到贯穿页核对。';
        Through.add('mech_cards',card,'id');
      }
    }
  }
  register('mech-lab',Mechanism);


  const marked=l=>l.score!=null||l.source_ref||l.type||l.circled||l.empathy_part||l.omission||l.induced||l.beyond_timepoint;
  // 两个恢复入口均在替换当前记录之前核对这一组字段。
  window.W9.validateClosing=rec=>{
    const str=x=>typeof x==='string',id=x=>str(x)&&!!x.trim();
    const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
    const known=key=>fields.some(([k])=>k===key);
    const {claim:c}=rec;
    if(rec.packs.some(p=>(p.title!=null&&!str(p.title))||p.entries.some(e=>
      !obj(e.page)||!id(e.page.system)||!str(e.page.value)||
      typeof e.sendable!=='boolean'||
      (e.layer!=null&&!Number.isFinite(e.layer)&&!str(e.layer))||
      ['title','person','written_date','written_date_raw','written_date_end','date_precision','date_kind',
       'citation','text_kind','author','note','transcriber','sendable_basis','visibility','rights'].some(k=>e[k]!=null&&!str(e[k])))))throw Error('请检查史料的名称、位置与权限。');
    if(!obj(c)||!str(c.text)||!obj(c.checklist)||Object.entries(c.checklist).some(([k,v])=>!CHECKLIST.includes(k)||typeof v!=='boolean'))
      throw Error('请检查论断正文与五项自查。');
    for(const list of [rec.cards,rec.mech_cards]){
      if(list.some(x=>!id(x.id))||new Set(list.map(x=>x.id)).size!==list.length)throw Error('卡片编号无效或重复。');
    }
    for(const a of rec.cards){
      if(!Array.isArray(a.sources)||a.sources.some(x=>!id(x))||
        ['person','timepoint','system_prompt','user_prompt','purpose'].some(k=>!str(a[k]))||
        (a.label!=null&&!str(a.label))||!obj(a.model)||
        ['channel','preset','name','platform_entry'].some(k=>a.model[k]!=null&&!str(a.model[k]))||
        (a.confirm!=null&&(!Array.isArray(a.confirm)||a.confirm.some(x=>!id(x))))||
        ['samples','temperature'].some(k=>a[k]!=null&&!str(a[k])&&!Number.isFinite(a[k])))
        throw Error('请核对条件卡的人物、时点、提示和来源。');
    }
    for(const m of rec.mech_cards){
      if(!str(m.title)||!obj(m.fields)||typeof m.llm_rules!=='boolean'||!obj(m.odd)||
        Object.entries(m.odd).some(([o,k])=>!ODD.includes(o)||(k!==''&&!known(k)))||
        Object.entries(m.fields).some(([k,v])=>!known(k)||!obj(v)||!str(v.text)||!Array.isArray(v.origin)||
          v.origin.some(s=>!original.includes(s))||new Set(v.origin).size!==v.origin.length))
        throw Error('请核对机制卡栏目、来源与 ODD。');
    }
  };
  const runMode=r=>Object.hasOwn(window.W9.MODE_LABEL,r.mode)?window.W9.MODE_LABEL[r.mode]:'运行方式待核';
  function markdown(data){
    const T=JSON.parse(data);
    const lines=['# 第九周贯穿记录摘要',T.saved_at,'## 有限论断',T.claim.text,
      ...CHECKLIST.map(c=>'- ['+(T.claim.checklist[c]?'x':' ')+'] '+c),
      '## 运行记录',...T.runs.map(r=>[r.run_id,runMode(r),r.model,r.date].join(' ｜ ')),
      '## 机制卡',...T.mech_cards.flatMap(m=>['### '+(m.title||m.id),
        ...fields.map(([k,n])=>`- ${n}　${m.fields[k]?.text||''}（${m.fields[k]?.origin.join('、')||'未标'}）`)])];
    return lines.join('\n\n');
  }
  function entry(i,v){
    switch(i){
      case 0:return `${v.title||v.id}　${v.entries.length} 条`;
      case 1:return `${v.label||v.id}　${v.person}　${v.timepoint}\n${v.purpose}`;
      case 2:return `${v.run_id}　${runMode(v)}　${v.model||''}　${v.date||''}\n${v.error||''}`;
      case 3:return `${v.run_id}　句 ${v.sentence_index+1}　分数 ${v.score??'未评'}\n${v.sentence}　${v.source_ref||''}`;
      case 4:return `${v.sim_id}　${v.steps.length} 步　${v.setup?.driver?.preset||''}`;
      case 5:return `${v.title||v.id}　已填 ${audit(v).filled.length}/6 栏\n已知结局　${names(audit(v).red)}\n缺来源　${names(audit(v).missing)}`;
      case 6:return v.text;
    }
  }
  const chunks=text=>{
    const parts=[];
    let line='',cost=0;
    for(const ch of text.replace(/\s+/g,' ')){
      if(cost>=56){parts.push(line);line='';cost=0;}
      line+=ch;cost++;
    }
    return [...parts,line];
  };
  const upload=(caption,types)=>`<input hidden type="file" accept="${types}" data-k="file">${button('pick',caption)}`;
  class Records extends Experiment {
    defaults(){return {tab:0,stage:0,index:0,chunk:0};}
    body(){
      const {tab,stage}=this.s,T=Through.get();
      if(tab===1)return pair(heading('模拟能支持哪一步解释？')+
        `<p>交代用了哪组条件、核过哪条史料，再写仍不能排除的解释。</p>`+
        note('模拟生成的回答不能当作当事人的证言。'),
        `<label>一句有限论断<textarea data-k="claim" rows="5">${esc(T.claim.text)}</textarea></label>`+
        row(button('go2','逐项自查'),button('go3','导出记录')));
      if(tab===2)return pair(heading('五项自查')+note('勾选只记下自己的判断。条数和勾数不能代替核读。')+row(button('go1','改论断'),button('go3','去备份')),
        CHECKLIST.map((c,i)=>toggle('check'+i,c,T.claim.checklist[c])).join(''));
      if(tab===3)return pair(heading('把记录带走')+
        row(button('json','JSON 备份'),button('md','Markdown 摘要'))+
        note('备份可含导入的史料、提示与回答全文，保留在本机。摘要只列论断、自查、运行和机制卡。',true),
        heading('恢复前请先备份')+row(upload('恢复 JSON','.json'),button('clear','清空贯穿记录'))+
        note('恢复会替换七阶段记录，现场和贴回改显回放。各页草稿、模型和课堂包另存。')+
        `<p role="status" class="sm-note sm-warn">${esc(this.warn||'')}</p>`);
      const groups=[T.packs,T.cards,T.runs,T.labels.filter(marked),T.sims,T.mech_cards,T.claim.text.trim()?[T.claim]:[]];
      const [name,page]=STAGES[stage],list=groups[stage],i=Math.min(this.s.index,Math.max(0,list.length-1)),v=list[i];
      const slides=chunks(v?entry(stage,v):['预置史料不另计。请在 D09 导入。','请在 D12 记入条件卡。','尚未记入运行。','在 D05 或 D08 标注。','尚无对谈记录。','在 D22 填写并记入。','请写一句有限论断。'][stage]);
      const j=Math.min(this.s.chunk,slides.length-1);
      const s=stage===3&&v?L.timepointScore(Through.labelsFor(v.run_id)):null;
      return pair(heading('本机记下了哪些步骤？')+
        `<div class="cl-stages">${STAGES.map(([n],a)=>button('stage'+a,n+'　'+groups[a].length,on(stage===a))).join('')}</div>`+
        note('数字为记录条数。Q 国另存 '+T.setting_labels.length+' 条标注。'),
        heading(name)+`<p>${esc(slides[j])}</p>`+(slides.length>1?pages(j,slides.length,'chunk'):'')+
        (s?note(`本次回答　L = ${num(s.L)}　无依据 ${s.noSource}`):'')+
        (list.length>1?pages(i,list.length,'entry'):'')+
        row(stage===6?button('go1','写论断'):`<a href="#${page}">回 ${page} 核对 ↗</a>`,button('go3','备份')));
    }
    onInput({target:t}){
      if(t.dataset.k!=='claim')return;
      Through.get().claim.text=t.value;
      // 输入期间不重画编辑框。内容立即保存，翻页或重新打开时重新计数。
      store.set('through',L.stripSecrets(Through.get()));
    }
    async change(k,v,t){
      if(k.startsWith('check')){
        Through.get().claim.checklist[CHECKLIST[+k.at(-1)]]=t.checked;
        Through.save();
      }
      if(k!=='file'||!t.files?.[0])return;
      const file=t.files[0],before=JSON.stringify(Through.get());
      t.value='';
      try{
        const text=await file.text();
        if(!this.contains(t)||before!==JSON.stringify(Through.get()))return;
        const result=Through.import(text);
        this.warn=result.ok?'已恢复记录。':'未恢复，保留原记录。'+result.error;
        if(result.ok)Object.assign(this.s,{index:0,chunk:0});
      }catch{this.warn='未能读取备份，请检查文件。';}
      this.set({});
    }
    act(k){
      if(!k)return;
      if(k.startsWith('stage'))return this.set({stage:+k.at(-1),index:0,chunk:0});
      if(k.startsWith('entry'))return this.set({index:move(k,this.s.index),chunk:0});
      if(k.startsWith('chunk'))return this.set({chunk:move(k,this.s.chunk)});
      if(k==='pick')this.querySelector('[data-k=file]').click();
      if(k==='clear'&&confirm('只清空第九周贯穿记录？各页草稿与课堂包仍保留。')){
        this.warn='已清空贯穿记录。';Through.clear();this.set({index:0,chunk:0});
      }
      if(k==='json'||k==='md'){
        const text=Through.export();
        if(k==='json')download('第九周贯穿记录.json',text,'application/json');
        else download('第九周贯穿记录摘要.md',markdown(text),'text/markdown');
      }
    }
  }
  register('w9-through',Records);


  const scenarios={
    effective:[[5,20],[6,20],[7,21],[4,20]],
    dumb:[[5,20],[6,20],[9,48],[5,23]]
  };
  const conditions=['base','prompt','steer_plus','steer_minus'];
  const labels=['a　基座','b　提示','c　正向','d　反向'];
  const numeric=v=>typeof v==='number'?v:
    typeof v==='string'&&/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(v.trim())?Number(v):NaN;
  function results(rows){
    if(!Array.isArray(rows)||!rows.length)throw Error('请导入非空运行表。');
    const value=rows[0]?.accuracy!=null?'accuracy':'perplexity';
    const keys=new Set(),groups=new Map();
    for(const [i,r] of rows.entries()){
      const fail=()=>{throw Error(`第 ${i+1} 条的条件、编号、数值或指标有误。`);};
      if(!r||!conditions.includes(r.condition)||!['number','string'].includes(typeof r.run)||
        !String(r.run).trim()||(typeof r.run==='number'&&!Number.isFinite(r.run)))fail();
      const x=numeric(r.strength),y=numeric(r.outcome),v=numeric(r[value]);
      if(!Number.isSafeInteger(y)||y<0)throw Error(`第 ${i+1} 条的 outcome 应为非负整数。`);
      if(![x,y,v].every(Number.isFinite)||[x,y,v].some(n=>Math.abs(n)>Number.MAX_SAFE_INTEGER)||
        (value==='accuracy'?(v<0||v>1||r.perplexity!=null):(v<=0||r.accuracy!=null)))fail();
      const key=JSON.stringify([r.condition,x,String(r.run).trim()]);
      if(keys.has(key))throw Error(`第 ${i+1} 条与同条件、同强度的运行重号。`);
      keys.add(key);
      if(r.condition!=='steer_plus')continue;
      if(x<0)fail();
      const bin=groups.get(x)||{x,n:0,y:0,v:0};
      bin.n++;bin.y+=y;bin.v+=v;groups.set(x,bin);
    }
    if(groups.size<2)throw Error('正向引导至少需要两个不同强度。');
    // 两条线、表格和判断使用同一显示精度。避免把 0.8 的末位舍入误差放大成整幅落差。
    const mean=(sum,n)=>Number(num(sum/n,6));
    const points=[...groups.values()].sort((a,b)=>a.x-b.x).map(({x,y,v,n})=>({x,y:mean(y,n),v:mean(v,n),n}));
    const risk=points.some((p,i)=>i>0&&p.y>points[i-1].y&&
      (value==='accuracy'?p.v<points[i-1].v:p.v>points[i-1].v));
    return {value,points,risk};
  }
  function chart(points,idx){
    const pos=p=>28+328*(p.x-points[0].x)/(points.at(-1).x-points[0].x);
    const series=(k,c,d)=>{
      const vals=points.map(p=>p[k]),lo=vals.reduce((a,b)=>Math.min(a,b)),hi=vals.reduce((a,b)=>Math.max(a,b));
      const y=p=>hi>lo?164-135*(p[k]-lo)/(hi-lo):96;
      return path(points.map(p=>[pos(p),y(p)]),c,d)+dot(pos(points[idx]),y(points[idx]),c,6);
    };
    return svg(390,207,'两项均值分别按各自范围缩放，横轴为正向引导强度',
      `<path d="M28 20V172H365" stroke="#7a978f" fill="none"/><text x="160" y="198">强度 →</text>`+
      series('y',colors[0])+series('v',colors[1],'6 5')+`<path d="M${pos(points[idx])} 20v152" stroke="#263939" stroke-dasharray="2 3"/>`);
  }
  class Tendency extends Experiment {
    defaults(){return {tab:0,sc:'effective',judge:{},group:2,imp:null,idx:0};}
    body(){
      const {sc,judge,group,imp,tab}=this.s;
      const sample=row(button('effective','示例一',on(sc==='effective')),button('dumb','示例二',on(sc==='dumb')));
      const data=scenarios[sc];
      const four=sample+table(['条件','背约次数','困惑度'],data.map(([y,v],i)=>[labels[i],y,v]));
      if(!tab)return pair(heading('同一个模型，四种条件')+
        table(['组别','提示写倾向','引导强度 α'],[['a　基座','否','0'],['b　提示','是','0'],['c　正向','否','正'],['d　反向','否','负']]),
        heading('怎样排除能力变化？')+
        `<p>固定对局规则和随机种子序列。除了背约次数，还要看留出文本的困惑度，或无关问题的正确率。</p>`+
        note('困惑度越高，模型对这段文本越难预测。见乙三，另参 D11 的方向与强度。'));
      if(tab===1)return pair(four,heading('对照 b、c 两组')+
        `<p>正向引导比提示组多背约 ${data[2][0]-6} 次，困惑度高 ${data[2][1]-20}。</p>`+
        note('b、c 据乙三，a、d 为课堂补例。正式比较每组至少十次，看分布。')+row(button('go2','做判断')));
      if(tab===2){
        const i=judge[sc+group];
        const reasons=['基座提供参照，单看它不能判断倾向的作用。','与基座相比，提示组多一次背约，困惑度相同。可作线索，仍须重复。',
          sc==='effective'?'与提示组接近，暂可作倾向线索。还要检查方向代表什么。':'困惑度升到 48，无法区分倾向与能力下降。',
          sc==='effective'?'反向组少一次，困惑度相同。反向变化可作线索，仍须重复。':'与基座同为五次，看不到反向减少。'];
        return pair(four,heading('变化能归于倾向吗？')+
          buttons('group',['a','b','c','d'],group)+buttons('judge',['可作线索','依据不足'],i)+
          note(i===undefined?'选一组，和基座或提示组对照。':`你的判断　${['可作线索','依据不足'][i]}。${reasons[group]}`,i!==undefined&&group===2&&sc==='dumb'));
      }
      let summary,problem='';
      if(imp)try{summary=results(imp);}catch(err){problem='旧表需重核。'+err.message;}
      if(tab===3)return pair(heading('导入运行结果')+
        `<p>condition、strength、run、outcome，另加 perplexity 或 accuracy 一列。</p>`+
        note('条件用 base、prompt、steer_plus、steer_minus。正确率用 0–1。正向组至少两个强度，组内同强度不重号。'),
        row(upload('选择 CSV 或 JSON','.csv,.json'),button('go4','读曲线',off(!summary)))+
        note(this.warn||problem||(summary?`已载入 ${imp.length} 条。${this.s.attach||'请另核条件卡与引导记录。'}`:'可附 card_id、model、layer、direction_source、method。'),!!(problem||this.warn))+
        note('只绘正向组。outcome 填非负整数，如背约次数或是否让步（0、1）。'));
      if(!summary)return row(note(problem||'尚无可绘制的运行表。'),button('go3','去导入'));
      const {points,risk,value}=summary,i=Math.min(this.s.idx,points.length-1),p=points[i],name=value==='accuracy'?'正确率':'困惑度';
      return pair(chart(points,i)+`<div class="me-legend"><b>结果</b><b>${name}</b></div>`+
        note('纵轴分别缩放，只比方向。精度同表。'),
        live(heading(`正向引导 · 强度 ${num(p.x,6)}`)+
        table(['次数','结果均值',name+'均值'],[[p.n,num(p.y,6),num(p.v,6)]]))+
        range('index','强度档',i,0,points.length-1,1,i+1)+live(pages(i,points.length,'pt'),1)+
        note(risk?`相邻强度中有结果均值上升、${name}${value==='accuracy'?'下降':'上升'}的情况，无法区分倾向与能力下降。`:'未见结果上升同时能力变差。仍须核对分布和测题。',risk)+
        note('核对次数和种子。均值不足以判明原因。'));
    }
    adjust(k,v){if(k==='index')this.s.idx=v;}
    act(k){
      if(!k)return;
      if(k==='effective'||k==='dumb')return this.set({sc:k});
      if(k.startsWith('group'))return this.set({group:+k.at(-1)});
      if(k.startsWith('judge'))return this.set({judge:{...this.s.judge,[this.s.sc+this.s.group]:+k.at(-1)}});
      if(k.startsWith('pt'))return this.set({idx:move(k,this.s.idx)});
      if(k==='pick')this.querySelector('[data-k=file]').click();
    }
    async change(k,v,t){
      if(k!=='file'||!t.files?.[0])return;
      const f=t.files[0];t.value='';
      try{
        const content=await f.text();
        if(!this.contains(t))return;
        const parsed=window.W9.parseAny(content,f.name);
        results(parsed.rows);
        const imp=parsed.rows.map(r=>Object.fromEntries(['condition','strength','run','outcome','perplexity','accuracy'].filter(key=>Object.hasOwn(r,key)).map(key=>[key,r[key]])));
        // 附件仅提示缺项，保留五列运行表的兼容性，不复制卡片或引导材料。
        const extras={card_id:'条件卡',model:'型号',layer:'层号',direction_source:'方向来源',method:'方法'};
        const missing=Object.keys(extras).filter(k=>parsed.rows.some(r=>
          !(typeof r[k]==='string'?r[k].trim():Number.isFinite(r[k]))));
        const attach=missing.length?'请另核未填项　'+missing.map(k=>extras[k]).join('、'):'附注栏已填，仍须核对原件。';
        this.warn='';this.set({imp,idx:0,attach});
      }catch(err){
        this.warn='未导入，保留原表。'+(err instanceof SyntaxError?'请检查 JSON 格式。':err.message);
        this.render();
      }
    }
  }
  register('tend-lab',Tendency);
})();
