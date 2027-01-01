/* 第十二周页面组件（三）：第二、三批页 D06、D27、D28｜候选，未经教师确认｜2026-12-02 */
(() => {
  'use strict';
  const { register } = window.Deck;
  const { L, D, esc, tier, Lab, term, pending, srcBox, recMeta, download, cpCast, recShot, castTabs } = window.W12;
  const imgs = (id) => (recMeta(id).images || []);
  const shot = (src, cap) => `<figure class="w12-shot"><img src="${esc(src)}" alt="${esc(cap)}" loading="lazy"><figcaption class="sub">${esc(cap)}</figcaption></figure>`;

  /* ================= D06 环境 ================= */
  class Env extends Lab {
    defaults() { return { picks: {} }; }
    render() {
      const s = this.s; const P = D.pypi; const done = Object.keys(s.picks).length === P.items.length;
      this.out(`<div class="w12-two"><section><h4>环境的两段回放 ${tier('预存回放')}</h4>${castTabs([
        { label: 'B 线②：uv 建项目', html: cpCast(2, 'uv 建项目') },
        { label: 'A 线：锁文件挡住"偷偷换版本"', html: `<w12-cast rec="R-04" track='[{"line_match":"Cargo\\\\.lock","kind":"term","atom":"锁文件"},{"line_match":"cargo build","kind":"term","atom":"构建"}]'></w12-cast>
        <p class="sub">把 Cargo.toml 里 regex 的版本要求改成 =1.13.0，${term('锁文件')}里记的是 1.13.1；加了 --locked，cargo 拒绝改锁文件，直接报错。实际报错原文见回放。</p>` }])}
        ${srcBox('Cargo.toml（TOML 格式，562e87e）', D.dezoomify.cargoToml)}${srcBox('Cargo.lock 开头', D.dezoomify.cargoLock.split('\n').slice(0, 30).join('\n'))}</section>
        <section><h4>包名核验 ${tier('实际计算', '判定')} ${tier('教学构造', '两个编造的名字')}</h4>
        <p>编程智能体推荐了下面五个${term('库')}。哪两个是它编造的？先猜，再看软件包${term('仓库', '仓库', '软件包仓库')} PyPI 的查询结果。</p>
        <table class="items">${P.items.map((it, i) => { const v = s.picks[i]; return `<tr><td><code>${esc(it.name)}</code></td><td><label><input type="radio" name="p${i}" value="real" ${v === 'real' ? 'checked' : ''}> 真的</label> <label><input type="radio" name="p${i}" value="fake" ${v === 'fake' ? 'checked' : ''}> 编造的</label></td><td>${done ? (it.exists ? `存在：${esc(it.version)}（${esc(it.uploaded)}），${esc(it.license)}` : `<span class="nil">查无此包（404）</span>`) + (((v === 'real') === it.exists) ? ' <span class="ok">猜对</span>' : ' <span class="nil">猜错</span>') : ''}</td></tr>`; }).join('')}</table>
        <p class="sub">${esc(P.source)}。案例 C-12：代码模型编造的包名，有人会抢先注册同名的恶意包。</p></section></div>`);
    }
    onChange(e) { const m = e.target.name?.match(/^p(\d)$/); if (m) this.set({ picks: { ...this.s.picks, [m[1]]: e.target.value } }); }
  }
  register('w12-env', Env);


  // D27 原网页保留的各栏照录，下列两栏按案例整理的编号概述。
  const procedure={
    'C-01':['读仓库和测试配置','从 README 找到命令行入口。对照本地小块测试和联网测试，查后者由什么环境变量开启、何时运行、失败会不会阻止合并。'],
    'C-02':['读服务部署清单','按配置列出网页、数据库和任务队列，沿依赖关系查手稿图像从提交到识读要经过哪些服务。'],
    'C-03':['对读事故报告与实验条件','把网关更新、维护减容、流量转移和业务高峰按时间排开，再对照实验室与线上服务器的型号和流量。'],
    'C-04':['追查文件如何生成和分发','权限调整后，查询多返回了重复行。沿着特征文件的生成和推送，查文件放大后何处超过了 200 项上限。'],
    'C-05':['核对各环节所用的字段数','把验证器检查的 21 项与程序提供的 20 项逐一对照，查第 21 项在怎样的匹配条件下会被读取。'],
    'C-06':['复查正则表达式和发布过程','分别查功能是否符合预期、特定输入耗费多少计算时间，以及先前的保护何时被移除。再看规则怎样发布。'],
    'C-07':['复查引文定位的回归测试','对照文档第 198 页和脚本报出的第 197 页，核查匹配起点的句号属于哪页。改取页规则后把这句留作测试。'],
    'C-08':['按时间核对操作记录','将冻结要求、实际执行的命令和智能体对操作的陈述并排，另查平台事后补了哪些防护。'],
    'C-09':['随机分配真实开发任务','把任务分为允许和不允许用 AI 两组。记录实际用时，分别与开发者事前估计和事后自评对照。'],
    'C-10':['随机分组学习新库','热身后限时 35 分钟完成 Trio 任务，再测理解。对比两组成绩，另看参与者怎样使用助手。'],
    'C-11':['对照代码表现与作者自评','两组完成同样的任务。分别评估代码安全性和参与者对自己代码的判断，再比二者是否一致。'],
    'C-12':['逐包核查生成的代码','到软件包仓库核对名称。用同一提示重复生成，看虚构名称是否重现，再测试缓解办法。'],
    'C-13':['用静态分析器评估补全结果','让模型补全指定任务，由厂商的分析器判定有无新缺陷。解读比例时同时核对任务集合和判定办法。'],
    'C-14':['沿命令追踪智能体循环','从一条命令追到独立子进程，再看输出怎样加入历史记录。区分源码所见与 README 报告的评测成绩。'],
    'C-15':['查插件问题报告','对比主智能体直接调用与经子智能体调用时，同一条拦截规则是否生效。这里依据报告者的观察。'],
    'C-16':['追踪抽取中的人工确认','依次查章节定位、提示拟定、抽取和合并。标出人在哪一步核页、试用提示、批准范围和成本。'],
    'C-17':['从时间范围回到证据句','沿人物和日期整理时间块，跨文本比对。从时间范围返回原句，在审核记录中检查谁作了最后决定。']
  };
  const {First,button:b,pick,tabs,line,link}=window.W12.frame;
  const row=(...x)=>`<div class="f-row">${x.join('')}</div>`;
  const roll=(k,i,n)=>row(b(k,Math.max(0,i-1),'上一项',null,i?'':'disabled'),line((i+1)+' / '+n),
    b(k,Math.min(i+1,n-1),'下一项',null,i+1<n?'':'disabled'));
  function divide(text){
    const a=Array.from(text),out=[];
    while(a.length>72){
      const head=a.slice(0,72);
      const sentence=head.findLastIndex(x=>'。；？！'.includes(x));
      const end=sentence>=25?sentence:head.findLastIndex(x=>'，、 /'.includes(x));
      out.push(a.splice(0,end>=25?end+1:72).join(''));
    }
    out.push(a.join(''));
    return out;
  }
  const cards=D.cases.cards;
  function caseParts(c,tab){
    const [method,steps]=procedure[c.id];
    const groups=[
      [['要问什么',c.question],['材料',c.material]],
      [['方法 · 据原册概述',method],['步骤 · 据原册概述',steps]],
      [['发现',c.findings],['局限',c.limits]],
      [['学生可做',c.task],['演示建议 · 原设计',c.demo]],
      [['来源',c.source],['获取与许可 · 据原卡',c.access]]
    ];
    const pair=groups[tab].map(([title,text])=>({title,parts:divide(text||'原卡未列')}));
    return {pair,n:Math.max(...pair.map(x=>x.parts.length))};
  }
  class Cases17 extends First{
    labels=['问题','方法','发现','练习','出处'];
    start(){
      const id=window.Deck.store.get('page:D27',{})?.open;
      return {tab:0,index:Math.max(0,cards.findIndex(c=>c.id===id)),parts:{}};
    }
    heading(){return '一项发现能说明什么？';}
    from(){return '案例整理 · 17 案';}
    words(){return ['仓库','单元测试','回归测试'];}
    render(){super.render();this.classList.add('ex-lab');}
    act(k,v){
      if(k==='index')this.set({index:+v});
      if(k==='part')this.set({parts:{...this.s.parts,[this.s.index+'-'+this.s.tab]:+v}});
    }
    view(){
      const {index:i,tab,parts}=this.s,c=cards[i],{pair,n}=caseParts(c,tab);
      const j=Math.min(n-1,parts[i+'-'+tab]||0);
      return row(pick('index','选案',cards.map(x=>x.id+' '+x.title),i),roll('index',i,cards.length))+
        `<h2>${esc(c.id)}　${esc(c.title)}</h2>`+
        `<div class="f-life ex-pair">${pair.map(a=>{
          const k=Math.min(j,a.parts.length-1);
          return `<article><small>${a.title}　${k+1} / ${a.parts.length}</small><p>${esc(a.parts[k])}</p></article>`;
        }).join('')}</div>`+
        (n>1?row(b('part',j-1,'上一段',null,j?'':'disabled'),line('分段对读'),b('part',j+1,'下一段',null,j+1<n?'':'disabled')):'')+
        line('讲义　'+c.lecture);
    }
  }
  register('w12-cases17',Cases17);

  const stages=['全部','规划','设计','开发','测试','全讲'];
  const resources=stage=>D.resources.items.filter(x=>stage==='全部'||x.stage===stage);
  const dated=['dezoomify（新版）','prd-generator','Learn Git Branching','廖雪峰 Git 教程'];
  class Res extends First{
    start(){
      const st=window.Deck.store.get('page:D28',{})?.st;
      return {tab:Math.max(0,stages.indexOf(st)),indices:{}};
    }
    heading(){return '到哪里查，查什么？';}
    from(){return '工具与资源 · 扩充丁一、丁二';}
    words(){return ['仓库','开源许可证','提交'];}
    render(){super.render();this.classList.add('ex-lab');}
    nav(){return tabs('tab',stages,this.s.tab);}
    act(k,v){if(k==='index')this.set({indices:{...this.s.indices,[this.s.tab]:+v}});}
    view(){
      const {tab,indices}=this.s,list=resources(stages[tab]),i=indices[tab]||0,x=list[i];
      const date=dated.includes(x.name)?'讲义注明查看于 2026-11-28':'讲义此项未单列查看日';
      const note=x.name==='tiny-tiles-demo'?'讲义附录已列。对照乙七，按提交查代码，首次规划没有提交。':
        x.name==='dezoomify-rs'?'进阶　找 tests/live_dezoomers.rs，再查工作流中联网测试的运行条件。':'扫码或点网址打开外部页面。';
      return row(pick('index','资源',list.map(x=>x.name),i),roll('index',i,list.length))+
        `<div class="ex-resource"><article><small>${esc(x.stage)}　/　讲义许可记录　${esc(x.license==='—'?'未列':x.license)}</small>
        <h2>${esc(x.name)}</h2><p>${esc(x.name==='tiny-tiles-demo'?'B 线示例仓库，查阅小工具的开发记录。':x.use)}</p>
        ${link(x.url,x.url)}${line(date)}</article>
        <figure><img alt="${esc(x.name)} 的网址二维码" src="${esc(x.qr)}"></figure></div>`+line(note);
    }
  }
  register('w12-res',Res);
})();
