/* 第十二周 4.1–4.5 · 候选，未经教师确认 */
(() => {
  'use strict';
  const {register, esc:h, store, download} = window.Deck;
  const {frame, D, L} = window.W12;
  const {First,button:b,tabs,pick,line,link,readLines,reader,transcript,zoom,small,words}=frame;
  const S=D.static;
  const terms={
    自估:'参与者对自己耗时变化的估计。',置信区间:'按同一方法反复抽样，按预定比例覆盖真值的区间估计。',
    随机分配:'按随机规则决定每项任务能否用 AI。',样本:'本次研究实际观察的人或任务。',
    单元测试:'单独检查一个小单元，例如函数。',集成测试:'检查几个真实部件能否一起工作。',端到端测试:'从入口到结果跑完一条使用路径。',
    冒烟测试:'先用少量检查确认基本功能能用。',回归测试:'以后再改程序，重跑这项检查看旧问题是否重现。',
    测试用例:'一组输入和事先确定的期望结果。',等价类:'程序应按同一规则处理的一组输入。',边界值:'两种处理规则交界处或紧邻交界处的值。',
    环境变量:'系统传给程序的一项有名称的设置。',函数:'接收输入、完成一项工作的代码。',属性测试:'先写下应成立的性质，再生成多组输入检验。',
    模糊测试:'大量尝试生成或改动的输入，观察异常。',变异:'这里改的是输入。D24 改的是程序。',反例:'一组足以推翻所检验性质的输入。',
    程序分支:'条件不同，执行的代码路径也不同。',重现:'用记录的输入和条件再次得到同一结果。',锁文件记录:'把参与安装的包和版本固定下来的记录。'
  };
  Object.assign(small,terms);
  for(const w of Object.keys(terms))if(!words.includes(w))words.push(w);
  const row=(...items)=>`<div class="f-row">${items.join('')}</div>`;
  const pair=(...items)=>`<div class="f-life dev-pair">${items.join('')}</div>`;
  const card=(name,title,text)=>`<article><small>${h(name)}</small><h3>${h(title)}</h3><p>${h(text)}</p></article>`;
  const metric=(name,value,caption)=>`<article><small>${h(name)}</small><strong>${h(value)}</strong>${h(caption)}</article>`;
  const chooser=(k,labels,i)=>tabs(k,labels,i);
  const action=(k,title,disabled=false)=>b(k,0,title,null,disabled?'disabled':'');
  // HTML 解析 textarea 时会吃掉标签后的首个换行。预留一个，原文照存。
  const fieldText=value=>'\n'+h(value);
  const previous=id=>store.get('page:'+id,{})||{};
  const book=(id,label)=>`<a href="#${id}">${h(label)} ↗</a>`;
  class TestPage extends First {
    render(){
      super.render();this.classList?.add('dev','test-lab');
    }
    act(k,v,el){
      if(k==='zoom')return zoom(this,this.querySelector('figure img').getAttribute('src'));
      if(k==='show')return reader(this,v,this.cue());
      this.change(k,v,el);
    }
    set(p,draw=true){
      if(p.word===undefined&&!this.words(p.tab??this.s.tab).includes(this.s.word))p.word='';
      super.set(p,draw);
    }
  }

  const guesses=['变快','差不多','变慢'];
  const papers=['2507.09089','2601.20245','2211.03622'];
  const paper=i=>link('https://arxiv.org/abs/'+papers[i],'论文 '+papers[i]);
  class Studies extends TestPage {
    start(){
      const old=previous('D10'),guess=['faster','same','slower'].indexOf(old.guess);
      return {tab:0,guess,reveal:guess>=0&&!!old.shown,study:0};
    }
    labels=['猜与测','实验条件','另两项研究'];
    from(){return '4.1 · 案例 C-09 至 C-11 · 论文数据';}
    heading(){return '用了 AI，任务做得更快吗？';}
    words(){return ['自估','置信区间','随机分配'];}
    change(k,v){
      if(k==='guess')this.set({guess:+v});
      if(k==='reveal'&&this.s.guess>=0)this.set({reveal:true});
      if(k==='reset')this.set({guess:-1,reveal:false});
      if(k==='study')this.set({study:+v});
    }
    view(){
      const {tab,guess,reveal,study}=this.s,[m,...others]=S.studies.items;
      if(tab===1)return `<h2>METR · 2025 年上半年</h2>`+pair(
        card('谁在做','16 位开发者',m.conditions),
        card('怎样比','246 项任务','在同一位开发者熟悉的项目中，随机决定每项任务能否使用 AI。记录实际耗时，也请本人估计变化。')
      )+line('2026 年 2 月更新指出，后续实验中开发者会选择提交哪些任务。旧结果不宜直接套到新工具或初学者身上。')+
        row(paper(0),link('https://metr.org/blog/2026-02-24-uplift-update/','后续说明'));
      if(tab===2){
        const item=others[study];
        return row(chooser('study',['学会了吗','安全吗'],study),paper(study+1))+
          pair(card(item.id+'　实验条件',study?'Perry 等 · 2023':'Shen 与 Tamkin · 2026',item.conditions),
            card('结果',study?'信心与代码安全':'完成任务与理解新库',item.findings))+
          line(study?'研究限于这些安全任务和当时的模型。':'两组各 26 人，完成 Trio 任务后做理解测验。使用方式的差异来自定性分析。');
      }
      const lead=`<h2>熟悉自己的项目，允许用 AI 时要花多久？</h2>`;
      if(!reveal)return lead+pair(metric('METR · 2025 年上半年','16 人','有经验的开源开发者'),metric('随机分配','246 项','真实任务，每项平均约两小时'))+
        row(chooser('guess',guesses,guess),action('reveal','翻开实测',guess<0))+line('先猜一个方向。与不允许用 AI 时相比，耗时会怎样变？');
      const bars=m.bars.map((x,i)=>`<div><span>${h(x.label)}</span><i><u style="left:${(40+Math.min(0,x.value))*1.25}%;width:${Math.abs(x.value)*1.25}%"></u>${i===2?'<em></em>':''}</i><b>${x.value>0?'+':'−'}${Math.abs(x.value)}%</b></div>`).join('');
      return row(`<h2>你的判断　${guesses[guess]}</h2>`,action('reset','重新猜'))+
        `<div class="t-bars" role="img" aria-label="相对耗时，预计少24%，自估少20%，实测多19%，实测置信区间增加2%到39%"><div><span>耗时变化</span><small>−40% <span>0</span> +40%</small></div>${bars}</div>`+
        line('以不允许用 AI 为基准。左侧省时，右侧费时。细线是实测的置信区间，+2% 至 +39%。')+
        line('METR · 16 人，246 项任务。三项数字取自研究，猜测不参与计算。');
    }
  }

  const kinds=[S.test_grain,S.test_goal];
  const hints=[
    ['只考察一个模块里的小单元。','把网络隔开，给整个核心库喂字节。','几个真实部件能否配合？','从真实网站一直跑到输出文件。','是否满足要求要有人亲自核过。'],
    ['先确认程序能进入后续检查。','检查旧问题有没有又出现。','限制的是两个部件之间的依赖关系。','比较同一操作的资源或时间开销。','同一程序能在哪些环境运行？']
  ];
  const runCounts=()=>transcript('R-12').flatMap(({text})=>{
    const m=text.match(/test result: ok\.\s+(\d+) passed/);return m?[Number(m[1])]:[];
  });
  const attempts=(set,answers)=>set.items.filter((x,i)=>answers[i]===x.answer).length;
  class Kinds extends TestPage {
    labels=['颗粒度','目标','金字塔','回放'];
    start(){const old=previous('D11');return {tab:0,at:[0,0],answers:[old.grain||{},old.goal||{}],record:0,example:0};}
    from(){return '4.2 · 图 4、5 · dezoomify-rs 562e87e';}
    heading(){return '这项测试检查了什么？';}
    words(k=this.s.tab){return [['单元测试','集成测试','端到端测试'],['冒烟测试','回归测试'],['单元测试','端到端测试'],['函数','环境变量','编译','构建']][k];}
    connectedCallback(){
      super.connectedCallback();
      this.addEventListener('dragstart',e=>{if(e.target.matches('[draggable=true]')){this.drag=e.target;e.dataTransfer.setData('text/plain','课堂分类');}});
      this.addEventListener('dragover',e=>{if(this.drag&&e.target.closest('[data-bin]'))e.preventDefault();});
      this.addEventListener('dragend',()=>{this.drag=null;});
      this.addEventListener('drop',e=>{
        const bin=e.target.closest('[data-bin]');
        if(this.drag&&this.contains(this.drag)&&bin){e.preventDefault();this.change('bin',bin.dataset.bin);}
        this.drag=null;
      });
    }
    cue(){return ['Compiling','Finished','running 34 tests','34 passed','running 8 tests'][this.s.record];}
    change(k,v){
      const {tab,at,answers}=this.s;
      if(k==='at')this.set({at:at.map((x,i)=>i===tab?+v:x)});
      if(k==='bin'||k==='choice'){
        const val=k==='choice'?+v-1:+v;
        const next={...answers[tab],[at[tab]]:kinds[tab].bins[val]||''};
        this.set({answers:answers.map((x,i)=>i===tab?next:x)});
      }
      if(k==='record'||k==='example')this.set({[k]:+v});
      if(k==='code')readLines(this,'live_dezoomers.rs · 562e87e',D.dezoomify.files['live_dezoomers.head.rs'].split('\n').map((x,i)=>`${i+1}  ${x}`));
    }
    view(){
      const {tab,at,answers,record,example}=this.s;
      if(tab<2){
        const fig=kinds[tab],i=at[tab],item=fig.items[i],v=answers[tab][i],right=v===item.answer;
        const chip=fig.bins.map((name,j)=>b('bin',j,name,v===name,`data-bin="${j}"`)).join('');
        const file=item.file||['.github/workflows/CI.yml','.github/workflows/CI.yml','dezoomify-core/tests/dependency_architecture.rs','benches/local_dezoomifying.rs','.github/workflows/CI.yml'][i];
        const anchor=(tab?['35','40','37','8','16-L17']:['576','62','15','1-L4','62-L63'])[i];
        return row(chooser('at',fig.items.map((x,n)=>`${n+1}${answers[tab][n]===x.answer?' ✓':''}`),i),
          `<b>答对 ${attempts(fig,answers[tab])} / ${fig.items.length}</b>`)+
          `<div class="t-question" draggable="true"><small>${tab?'图 5 · 目的是什么':'图 4 · 测多大的范围'}</small><h3>${h(item.name)}</h3></div>
          <div class="t-bins">${chip}</div>`+
          row(pick('choice','分类',['未选择',...fig.bins],fig.bins.indexOf(v)+1),
            link('https://github.com/dezoomify/dezoomify-rs/blob/562e87e7a4797c3b12a4d2519ef14f2163f7b1d8/'+file+'#L'+anchor,'查源码'))+
          `<p role="status" class="${right?'t-right':'t-hint'}">${v?(right?'答对了。':'再想想。')+h(hints[tab][i]):'拖到相应类别，或直接点选。五题可以分别修改。'}</p>`;
      }
      if(tab===2)return row(chooser('example',['下载工具','引文核对器'],example))+
        `<div class="f-split"><div class="t-pyramid">${(example?['核一本书的引文和页码','连起检索与跨页定位','检查起始页的计算']:['联网跑完全程','预存小块接到拼图','单个函数与独立部件']).map(x=>`<div>${x}</div>`).join('')}</div>
          <section><h2>哪些测试值得多写？</h2><p>底层用例通常更快、更便宜。越靠近全程测试，越要挑关键路径，避免把网络波动当成程序错误。</p>${line(example?'教学构造 · 引文核对器。层宽只表示建议的相对数量。':'甲二 · 用替身代替外部服务，就能只测部件内部。层宽示意，不按实测数量。')}</section></div>`;
      const counts=runCounts(),total=counts.reduce((x,y)=>x+y,0),live=counts[5];
      return row(pick('record','R-12',['编译','构建完成','联网组','联网结果','本地组'],record),b('show','R-12','看原行'),action('code','看源码'))+
        `<h2>报告通过，就一定访问了网站吗？</h2>`+
        pair(metric('报告通过',total,'9 组结果相加'),metric('其中提前返回',live,'未开启联网测试'),metric('扣除这组',total-live,'其余报告通过'))+
        `<code class="f-code">${h(D.dezoomify.files['live_dezoomers.head.rs'].split('\n').slice(1,4).join('\n'))}</code>`+
        line('tests/live_dezoomers.rs 第 2–4 行。未设这个变量，函数直接返回。余数只按报告相减。');
    }
  }

  // 示例用例（教学构造；期望值都写明从哪里知道）
  const CASE_EX = [
    { name: 'tiny-tiles：分片计算', task: '给定图像宽 W、高 H、小块边长 t，算出全部小块的位置与宽高',
      rows: { normal: { in: 'W=5，H=3，t=2', out: '6 块，面积之和 15；最右一列宽 1、最下一行高 1（手算，见 D01）' },
        edge: { in: 'W=1，H=1，t=2（图比一块还小）', out: '只有 1 块，宽高都是 1（手算；Hypothesis 缩小出的反例正是这一组）' },
        bad: { in: 't=0', out: '报错"小块边长必须是正整数"，不进入死循环（需求：出了错要用中文说清楚）' } } },
    { name: 'tiny-tiles：下载整图', task: '给一个 IIIF info.json 网址，下载最高分辨率的全部小块并拼成整图',
      rows: { normal: { in: '京都大学《日本国備図》的 info.json', out: '得到 6144×4096 的整图，共 96 块（info.json 里写的最大尺寸；R-01 实测）' },
        edge: { in: '同馆《二条御城廻図》，3072×2048，正好是块边长的整数倍', out: '24 块，没有不满一块的边缘小块，整图尺寸不变' },
        bad: { in: '服务器对小块一律回 400 的那张图', out: '用中文报出"下载小块"这一步失败及状态码，不生成残缺的整图（R-14 日志）' } } },
    { name: '引文核对器：起始页', task: '给一段引文和带页码的原文，判断是否逐字相同，并报出起始页',
      rows: { normal: { in: '原文第 120 页中间截取的一句', out: '"逐字相同"，起始页 120（翻原书核对）' },
        edge: { in: '从第 197 页最后一句跨到第 198 页的引文', out: '起始页报 197，而不是 198（案例 C-07 的错误就在这里）' },
        bad: { in: '空引文；或原文没有页码标记', out: '报错说明缺什么，不给出页码' } } },
    { name: '和历与公历换算', task: '把"明治××年"一类和历年份换算成公历年份',
      rows: { normal: { in: '明治 10 年', out: '1877 年（年表）' },
        edge: { in: '明治 45 年／大正元年', out: '都是 1912 年；改元那年两个年号并存（年表）' },
        bad: { in: '明治 50 年', out: '报错"明治只到 45 年"，不推算出 1917 年' } } },
  ];
  const KINDS3 = [['normal', '正常', '这条输入在"一般情况"的哪一类里？同一类里换一个值，结果该不该一样？（等价类）'], ['edge', '边界', '它是不是正好落在"刚好可以"与"刚好不行"的交界上？（边界值）'], ['bad', '错误输入', '程序遇到它时，应该给出什么样的报错，而不是崩溃或给出错的结果？（错误输入）']];
  const clone=x=>JSON.parse(JSON.stringify(x));
  const blank=()=>({task:'',rows:Object.fromEntries(KINDS3.map(([k])=>[k,{in:'',out:''}]))});
  const full=s=>KINDS3.every(([k])=>s.rows[k].in.trim()&&s.rows[k].out.trim());
  const backup=s=>({format:'week12-cases/1',task:s.task,rows:clone(s.rows)});
  function restore(x){
    if(x?.format!=='week12-cases/1'||typeof x.task!=='string'||x.task.includes('\r'))throw Error();
    const out=blank();
    out.task=x.task;
    for(const [k] of KINDS3)for(const f of ['in','out']){
      const v=x.rows?.[k]?.[f];if(typeof v!=='string')throw Error();
      out.rows[k][f]=v;
    }
    return out;
  }
  const markdown=s=>['# 三条测试用例','要做的事：'+s.task,...KINDS3.map(([k,l])=>
    `## ${l}\n- 输入：${s.rows[k].in}\n- 期望输出：${s.rows[k].out}`)].join('\n\n')+'\n';
  class Cases extends TestPage {
    start(){
      let x=blank();
      try{x=restore(backup(previous('D12')));}catch{}
      return {...x,tab:0,ex:0,kind:0};
    }
    labels=['填写','示例','自查','保存'];
    heading(){return '写三条测试用例';}
    from(){return '4.3 · 练习 · 只存本机浏览器';}
    words(){return ['测试用例','等价类','边界值'];}
    edit(el){
      const key=el.dataset.field;
      if(!['task','in','out'].includes(key))return;
      const k=KINDS3[this.s.kind][0];
      this.staged=null;
      this.set(key==='task'?{task:el.value}:{rows:{...this.s.rows,[k]:{...this.s.rows[k],[key]:el.value}}},false);
      this.querySelector('[data-total]').textContent=this.count();
    }
    count(){return KINDS3.flatMap(([k])=>[this.s.rows[k].in,this.s.rows[k].out]).filter(t=>t.trim()).length+' / 6 格';}
    async change(k,v,el){
      if(k==='kind'||k==='ex'){this.fillAt=null;return this.set({[k]:+v});}
      if(k==='apply'){
        this.staged=null;
        if(this.fillAt!==this.s.ex&&(this.s.task||KINDS3.some(([key])=>Object.values(this.s.rows[key]).some(Boolean)))){
          this.fillAt=this.s.ex;return this.render();
        }
        const {task,rows}=CASE_EX[this.s.ex];this.fillAt=null;
        this.set({task,rows:clone(rows),tab:0});this.querySelector('[data-field=task]').focus();
      }
      if(k==='cancel'){this.fillAt=null;this.staged=null;this.msg='原表已保留。';this.render();}
      if(k==='md')download('三条测试用例.md',markdown(this.s));
      if(k==='json')download('三条测试用例.json',JSON.stringify(backup(this.s),null,2),'application/json');
      if(k==='file'){
        const file=el.files[0];if(!file)return;
        this.staged=null;
        try{
          const x=restore(JSON.parse(await file.text()));
          if(!el.isConnected||el.files[0]!==file)return;
          this.staged=x;this.msg='已核对六格格式。确认后才会替换原表。';
        }catch{if(!el.isConnected||el.files[0]!==file)return;this.msg='文件格式不符，保留原表。';}
        this.render();
      }
      if(k==='restore'&&this.staged){
        const x=this.staged;this.staged=null;this.msg='';
        this.set({...x,tab:0});this.querySelector('[data-field=task]').focus();
      }
    }
    set(p,draw=true){
      if(p.tab!==undefined||p.word!==undefined){this.fillAt=null;this.staged=null;this.msg='';}
      super.set(p,draw);
    }
    view(){
      const s=this.s,[k,label,q]=KINDS3[s.kind],example=CASE_EX[s.ex],r=example.rows[k];
      const select=chooser('kind',KINDS3.map(x=>x[1]),s.kind);
      const total=`<b data-total>${this.count()}</b>`;
      if(!s.tab)return row(select,total)+
        `<label class="t-task">要做的事 <textarea rows="2" data-field="task" placeholder="例如，核对跨页引文">${fieldText(s.task)}</textarea></label>
        <div class="f-split"><label>${label} · 给什么输入？<textarea rows="4" data-field="in">${fieldText(s.rows[k].in)}</textarea></label>
        <label>期望什么输出？依据在哪里？<textarea rows="4" data-field="out">${fieldText(s.rows[k].out)}</textarea></label></div>`+
        line('也可以写在纸上。三组各填两格再自查，任务名不计入六格。');
      if(s.tab===1)return row(pick('ex','教学构造',CASE_EX.map(x=>x.name),s.ex),select)+
        `<h3>${h(example.task)}</h3>`+pair(card(label,'输入',r.in),card('核对依据','期望',r.out))+
        (this.fillAt===s.ex?row('将覆盖任务和六格。',action('apply','确认替换'),action('cancel','取消')):row(action('apply','整组填入'),line('先看示例，填入后仍可改写。')));
      if(s.tab===2){
        if(!full(s))return `<h2>先补齐输入和期望</h2>`+row(total)+KINDS3.map(([key,l])=>row(`<b>${l}</b>`,s.rows[key].in.trim()?'已填输入':'缺输入',s.rows[key].out.trim()?'已填期望':'缺期望')).join('')+line('空白不计。填写未完，也可以保存草稿。');
        return row(select,total)+`<h2>${h(q)}</h2>`+
          `<div class="f-split">${['in','out'].map((f,i)=>`<label>${i?'期望':'输入'}<textarea rows="4" readonly>${fieldText(s.rows[k][f])}</textarea></label>`).join('')}</div>`+
          line('把自己的期望同手算、原书或可信工具的结果核对。填齐只表示有内容。');
      }
      return row(total,action('md','导出 Markdown'),action('json','备份 JSON'))+
        `<h2>在另一台电脑上接着写</h2><p>Markdown 供阅读。请用本页的 JSON 备份恢复三条用例。未填完的格子也会保留。</p>
        <label class="t-file">读入备份 <input type="file" accept=".json" data-field="file"></label><p role="status">${h(this.msg||'读入前请先备份当前草稿。')}</p>`+
        (this.staged?row(action('restore','确认恢复'),action('cancel','取消')):'');
    }
  }

  // 对大网格分开累计一行的宽和一列的高，避免在课堂机上分配数百万个数组。
  const variants=Object.keys(L.VARIANTS);
  const names=['正确 · 取剩余宽与 t 的较小者','错误一 · 宽总取 t','错误二 · 丢掉不满的小块','错误三 · 用 H 代替 W'];
  function sides(variant,{W,H,t}){
    const floor=variant==='drop-partial',round=floor?Math.floor:Math.ceil;
    const nx=round(W/t),ny=round(H/t);
    let width=0;
    for(let j=0;j<nx;j++)width+=variant==='edge-width-t'?t:Math.min(t,(variant==='swap-wh'?H:W)-j*t);
    return [[nx*ny,L.countFormula(W,H,t)],[width*(floor?ny*t:H),W*H]];
  }
  function verify(idx,seed,n){
    const variant=variants[idx],xs=L.gen(seed,n);
    return [0,1].map(prop=>{
      const fails=x=>{const [a,b]=sides(variant,x)[prop];return a!==b;};
      const at=xs.findIndex(fails);
      if(at<0)return {passed:n,steps:[]};
      const steps=[xs[at]];
      let changed=true;
      while(changed){
        changed=false;
        for(const key of ['W','H','t']){
          const x=steps.at(-1);
          for(const val of [Math.floor(x[key]/2),x[key]-1]){
            if(val<1)continue;
            const next={...x,[key]:val};
            if(fails(next)){steps.push(next);changed=true;break;}
          }
        }
      }
      return {passed:at,steps};
    });
  }
  const recs=[
    ['④ 故意改错','cp4','2 failed, 1 passed','把边缘宽度写死，两条测试失败，一条通过。回放中反例由智能体转述。'],
    ['④ 缩小','cp4','Failing test case:','图宽和高各 1，小块宽 2、高 1。与网页的方块例子分别读。'],
    ['④ 改回','cp4','3 passed in 0.61s','本机三条通过。这次推送没有对应的线上运行记录。'],
    ['⑤ 随机一','cp5','CRASH after 65','第 65 个输入，列表里有非字符串，连接文字时报 TypeError。'],
    ['⑤ 随机二','cp5','CRASH after 21927','第 21927 个输入，图宽为负无穷，转整数时报 OverflowError。'],
    ['⑤ 一分钟','cp5','NO_CRASH examples=106391','修好前两处后，60 秒内试了 106391 个输入，未见崩溃。'],
    ['⑤ 定向','cp5','UNEXPECTED','再专门试畸形网址。IPv6 地址缺右括号，拼网址时报 ValueError。'],
    ['⑤ 回归','cp5','6 passed in 0.68s','补入回归测试，六条通过。提交 a0b9bb9 留在 package 分支。'],
    ['⑤ 再一分钟','cp5','NO_CRASH examples=107431','修好第三处又跑 60 秒，107431 个输入未见崩溃。']
  ];
  const kyoto=JSON.stringify(D.iiifInfo['jp-kyoto-RB00000128'],null,1);
  const validSeed=x=>/^[1-9]\d{0,8}$/.test(x);
  const triple=x=>`${x.W} × ${x.H}　t = ${x.t}`;
  class Props extends TestPage {
    labels=['手算','检验','变异','④⑤','进阶'];
    heading(){return '哪些输入会让程序出错？';}
    from(){return '4.4 · '+['分片计算','属性测试 · 实算','模糊测试 · 教学解析器','R-10 · 预存回放','甲三 · 乙二至四'][this.s.tab];}
    words(k=this.s.tab){return [['函数','属性测试'],['属性测试','反例'],['模糊测试','变异','JSON','重现'],['回归测试','程序分支'],['反例','程序分支']][k];}
    start(){
      const old=previous('D13');
      return {tab:({prop:0,fuzz:2,rec:3})[old.tab]||0,variant:Math.max(0,variants.indexOf(old.variant)),n:old.n===1000?1:0,
        seed:String(old.seed??1),ran:false,prop:1,step:0,fseed:String(old.fseed??1),fn:old.fn===200?0:1,fran:false,crash:0,rec:0,advanced:0};
    }
    cue(){return recs[this.s.rec][2];}
    controls(fuzz){
      const s=this.s,k=fuzz?'fseed':'seed',n=fuzz?'fn':'n';
      return row(pick(n,fuzz?'次数':'组数',fuzz?['200','1000']:['100','1000'],s[n]),
        `<label>种子 <input data-field="${k}" inputmode="numeric" value="${h(s[k])}" aria-label="种子"></label>`,
        action(fuzz?'mutate':'run',fuzz?'开始':'生成并检验'));
    }
    edit(t){
      const k=t.dataset.field;
      if(k!=='seed'&&k!=='fseed')return;
      this.replayed='';
      this.set({[k]:t.value,[k==='seed'?'ran':'fran']:false},false);
      this.querySelector('[data-report]').innerHTML=this.prompt(k);
    }
    prompt(k){return validSeed(this.s[k])?line('设置已就绪，请运行。'):`<p class="f-warn">种子请输入 1 至 999999999 之间的整数，不加前导零。</p>`;}
    compute(){
      const s=this.s,key=[s.variant,s.seed,s.n].join('/');
      if(this.last!==key){this.result=verify(s.variant,+s.seed,s.n?1000:100);this.last=key;}
      return this.result;
    }
    fuzz(){
      const s=this.s,key=[s.fseed,s.fn].join('/');
      if(this.fkey!==key){this.results=L.run(kyoto,{seed:+s.fseed,n:s.fn?1000:200});this.fkey=key;}
      return this.results;
    }
    change(k,v){
      const s=this.s;
      if(k==='variant'||k==='n')this.set({[k]:+v,ran:false,step:0});
      if(k==='fn'){this.replayed='';this.set({fn:+v,fran:false,crash:0});}
      if(k==='run'&&validSeed(s.seed))this.set({ran:true,step:0,prop:1});
      if(k==='prop')this.set({prop:+v,step:0});
      if(k==='rec'||k==='advanced')this.set({[k]:+v});
      // 重绘按操作名恢复焦点，目标序号只用于更新当前步。
      if(k==='prevStep'||k==='nextStep'||k==='lastStep'){
        const last=this.compute()[s.prop].steps.length-1;
        if(last<0)return;
        const i=Math.min(s.step,last);
        const step=k==='lastStep'?last:k==='nextStep'?Math.min(i+1,last):Math.max(0,i-1);
        if(step!==s.step)this.set({step});
      }
      if(k==='mutate'&&validSeed(s.fseed)){this.replayed='';this.set({fran:true,crash:0});}
      if(k==='crash'){this.replayed='';this.set({crash:+v});}
      if(k==='raw')readLines(this,'京都 · info.json',kyoto.split('\n'));
      if(k==='source')readLines(this,'教学解析器',L.parseInfo.toString().split('\n'));
      if(k==='inspect'||k==='save'||k==='retry'){
        const c=this.fuzz().crashes[s.crash];
        if(k==='inspect')readLines(this,'变异输入 · 第 '+(c.index+1)+' 次',c.input.split('\n'));
        if(k==='save')download('crash-'+(c.index+1)+'.json',c.input,'application/json');
        if(k==='retry'){
          try{L.parseInfo(c.input);this.replayed='未能重现';}
          catch(e){this.replayed='重现 · '+e.name+' · '+e.message;}
          this.render();
        }
      }
    }
    manual(){
      const s=this.s,blocks=L.tiles(5,3,2,variants[s.variant]),sum=blocks.reduce((a,[,,w,h])=>a+w*h,0);
      return `<div class="f-split"><section><h2>图宽 5、高 3，边长 2</h2>
        <div class="t-grid">${blocks.map(([x,y,w,t])=>`<div class="${w!==Math.min(2,5-x)?'t-error':''}" style="grid-area:${y/2+1}/${x/2+1}"><small>起点 ${x}, ${y}</small><b>${w} × ${t}</b></div>`).join('')}</div>
        ${line('按位置列出宽 × 高。斜纹为空缺，橙色标记宽度错误。')}</section>
        <section>${pair(metric('块数',blocks.length+' / 6','⌈W/t⌉ × ⌈H/t⌉'),metric('面积和',sum+' / 15','Σ wᵢhᵢ 对照 WH'))}
        <p>${['右边只剩一列像素，最下一行只剩一行像素。','块数仍对，右边两块各多算了一列。','只留下完整小块，最右一列和底行都丢了。','把宽写成高，末列甚至算出负宽。这里保留负数，便于找错。'][s.variant]}</p></section></div>`;
    }
    checkView(){
      const s=this.s;
      if(!s.ran||!validSeed(s.seed))return this.prompt('seed')+line('两条性质各检查到首个失败。相同种子生成同一批输入。');
      const r=this.compute(),total=s.n?1000:100,part=r[s.prop],steps=part.steps;
      const summary=row(...r.map(({passed,steps},i)=>b('prop',i,(i?'面积':'块数')+' · '+(steps.length?'第 '+(passed+1)+' 组失败':passed+'/'+total+' 通过'),i===s.prop)));
      if(!steps.length)return summary+`<h2>这 ${total} 组都满足${s.prop?'面积相等':'块数相等'}</h2>`+line('样本通过不能证明对所有输入都成立。可以换一条性质或改一个写法再测。');
      const i=Math.min(s.step,steps.length-1),x=steps[i],sidesNow=sides(variants[s.variant],x)[s.prop];
      return summary+pair(card('首个反例 · 宽 × 高',triple(steps[0]),'依次尝试减半、减一，仍失败才保留。'),
        card('第 '+(i+1)+' / '+steps.length+' 步',triple(x),(s.prop?'面积':'块数')+'实得 '+sidesNow[0]+'，应为 '+sidesNow[1]+'。'))+
        row(action('prevStep','上步'),action('nextStep','下步'),action('lastStep','缩到最后'))+
        line('页面用贪心法缩小，未保证全局最小。乙二的 Python 留件另读。');
    }
    fuzzView(){
      const s=this.s;
      if(!s.fran||!validSeed(s.fseed))return this.prompt('fseed')+line('变异京都《日本国備図》的描述文件。格式不符时应正常拒绝。解析器漏查块宽，可能抛出异常。');
      const {counts,crashes}=this.fuzz(),c=crashes[s.crash];
      return pair(metric('成功',counts.ok,'次'),metric('拒绝',counts.format,'次'),metric('崩溃',counts.crash,'次'))+
        (c?row(pick('crash','去重后',crashes.map(x=>'第 '+(x.index+1)+' 次'),s.crash),action('inspect','看输入'),action('retry','重现'),action('save','下载'))+
          `<p role="status">${h(this.replayed||c.error.name+' · '+c.error.message)}</p>`:line('这次没有崩溃。可改用种子 1、1000 次。'))+
        line('只做随机变异。正常拒绝计入格式错误，同一输入多次崩溃只存一份。');
    }
    view(){
      const s=this.s,variant=row(pick('variant','写法',names,s.variant),line(s.variant>1?'教学构造':'扩充乙二'));
      if(!s.tab)return variant+this.manual();
      if(s.tab===1)return variant+this.controls(false)+`<section data-report>${this.checkView()}</section>`;
      if(s.tab===2)return row(action('raw','初始输入'),action('source','看解析器'),line('京都 · 教学构造'))+this.controls(true)+`<section data-report>${this.fuzzView()}</section>`;
      if(s.tab===3){
        const [name,id,,text]=recs[s.rec];
        return row(pick('rec','定位',recs.map(x=>x[0]),s.rec),b('show',id,'看回放'))+
          pair(card('检查点 · '+name,id==='cp4'?'分片函数':'解析函数',text),
            id==='cp4'?card('对读 · 乙二','相似的反例','乙二另跑 Python，边缘写死时图为 1 × 1，t 为 2。原样运行大输入还可能超时。'):
            card('校读 · 讲稿 5.3','随机两处，定向一处','摘要合写了三处。atheris 未装成，改用 Hypothesis。第一轮跑满一分钟以后才专门测试网址。'))+
          row(link(D.recordings['R-10'].repo,'示例库'),line('回放按原录输出定位，不在浏览器执行命令。'));
      }
      return chooser('advanced',['缩小','覆盖','另两种实验'],s.advanced)+[
        pair(card('甲三 · 固定边长','93847 × 2','t = 512。先试原来的反例。'),card('课堂示意','513 × 1','第二块只剩一列，仍能看出边缘宽度的错误。此例和网页的逐步缩小分开读。')),
        pair(card('页面 · 随机变异','修改输入','删一个字符、截短、替换数字或重复一段，再看程序怎样处理。'),card('乙三 · 覆盖率引导','保留走到新分支的输入','再以这些输入为起点继续变异。本页没有实测覆盖率曲线。')),
        row(book('D03','事故与正则计时 · C-06'),book('D24','改程序再测 · 乙四'),line('D03 在计时签，D24 看测试能否检出人为改动。用页号 D13 回本页。'))
      ][s.advanced];
    }
  }


  const win=D.recordings['R-13'];
  const steps=win.steps, stuck=steps.filter(x=>x.stuck);
  const group=[steps.slice(0,4),steps.slice(4),stuck,stuck];
  function recordRows(n){
    const raw=win.files['R-13_记录.txt'].split('\n');
    const a=raw.findIndex(s=>s.startsWith('==== '+n+' ')),end=raw.findIndex(s=>s.startsWith('==== '+(n+1)+' '));
    return raw.slice(a,end<0?undefined:end);
  }
  const shotFor=n=>n<6?0:n===6?1:2;
  class Windows extends TestPage {
    labels=['取得','运行','卡点','改进','环境'];
    start(){
      const old=previous('D14');
      return {tab:[0,1,2,3].includes(old.step)?old.step:0,at:[0,0,0,0],shot:null,mine:typeof old.mine==='string'?old.mine:''};
    }
    from(){return '4.5 · R-13 · Windows · 2026-12-03';}
    heading(){return '换一台电脑，卡在哪一步？';}
    words(){return ['环境','锁文件','回归测试'];}
    edit(el){if(el.dataset.field==='mine')this.set({mine:el.value},false);}
    set(p,draw=true){if(p.tab!==undefined)p.shot=null;super.set(p,draw);}
    change(k,v){
      const {at,tab}=this.s;
      if(k==='at')this.set({at:at.map((x,i)=>tab===i?+v:(tab===2&&i===3)||(tab===3&&i===2)?+v:x),shot:null});
      if(k==='shot')this.set({shot:+v});
      if(k==='text'){
        const n=group[tab][at[tab]].n;
        readLines(this,'R-13 · 第 '+n+' 步',recordRows(n));
      }
      if(k==='raw')readLines(this,'R-13 · 文字记录',win.files['R-13_记录.txt'].split('\n'));
    }
    view(){
      const {tab,at,shot,mine}=this.s;
      if(tab===4)return pair(card('实际环境','已有开发工具',win.machine),card('记录边界','据录屏补录',win.limit))+
        row(action('raw','读文字记录'),line('不能推断全新机器上的结果。卡点与建议据记录整理，待教师核。'));
      const list=group[tab],x=list[at[tab]],i=shot??shotFor(x.n);
      const result=x.n===6?'CPython 3.12.16。解析 22 个包，下载 21 个。':x.result;
      const top=row(chooser('at',list.map(y=>'第 '+y.n+' 步'),at[tab]));
      const obs=`<small>第 ${x.n} 步 · ${h(x.what)}</small><h3>${h(result)}</h3>`;
      const note=line('外部程序输出据录屏补录。已有工具。卡点与建议待教师核。');
      if(tab===3)return top+pair(card('第 '+x.n+' 步 · '+x.what,x.stuck,result),card('待核建议','改进或回归测试',x.fix))+
        `<label>还有哪个问题没试过？<textarea rows="2" data-field="mine" placeholder="例如，下载中途断网怎么办？">${fieldText(mine)}</textarea></label>`+
        row(action('text','查记录'),note);
      return top+`<div class="f-split"><section>${obs}${x.stuck?`<p class="t-hint">${h(x.stuck)}</p>`:''}
        ${row(action('text','查记录'),x.n<3?line('此步只有文字，截图另示后续操作。'):x.n===6?line('按补录区分解析数与下载数。'):'')}
        </section><section>${row(pick('shot','截图',['第 3–6 步','第 6 步同步','第 7–9 步'],i),action('zoom','分区放大'))}
        <figure><img src="${h(win.images[i])}" alt="${h(Object.values(win.screenshots)[i])}"><figcaption>${h(Object.values(win.screenshots)[i])}</figcaption></figure></section></div>`+note;
    }
  }
  for(const [name,c] of Object.entries({studies:Studies,kinds:Kinds,cases:Cases,props:Props,d14:Windows}))register('w12-'+name,c);
})();
