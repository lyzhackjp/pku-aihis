/* 第十二周 D05–D09　候选，未经教师确认。只在本机读已有课件留件。 */
(() => {
  'use strict';
  const {register,esc:h,store} = window.Deck;
  const {D,L,Through,frame} = window.W12;
  const {First,button:b,tabs,pick,link,line,zoom,small,words} = frame;
  const terms = {
    产品需求文档:'说明为谁做、做什么、怎样验收的文档。', 文件后缀:'文件名末尾的格式标识，.md 表示 Markdown 文本。',
    版本号:'用来区别同一程序各次发布的标识。', 隐藏文件:'这里指名称以点开头、普通 ls 不列出的文件。', 密钥:'用于授权的秘密值，不应写进公开仓库。',
    构建:'把源代码等输入制成可运行或可交付的产物。', TOML:'用章节和键值对记录配置的文本格式。', 软件包仓库:'这里指供人查询和下载软件包的 PyPI。',
    版本控制:'记录文件的变化，便于对照、协作和恢复。', 分支:'指向一条开发线当前提交的名字。', 合并:'把两条开发线的变更汇到一起。',
    拉取请求:'请维护者检查一组改动并考虑合并。', 持续集成:'按设定的条件自动构建和检查代码。', YAML:'用缩进等标明层次的文本格式。',
    编程智能体:'调用工具并根据反馈继续写代码的程序。', 钩子:'这里是在工具执行前检查一次请求的程序。', 沙箱:'限制程序可访问的文件、网络等资源的环境。',
    审批:'遇到规定的操作时请人先作决定。', 静态分析:'不运行被检查的程序，读代码找问题。', 代数数据类型:'这里看枚举，一个值属于预先列出的情形之一。',
    编译:'把源代码转换成目标代码。检查类型只是其中一步。', 类型:'规定一个值有哪些可能的形式、可以怎样用。'
  };
  Object.assign(small,terms);
  for(const w of Object.keys(terms))if(!words.includes(w))words.push(w);
  const row=(...a)=>`<div class="f-row">${a.join('')}</div>`;
  const pair=(...a)=>`<div class="f-life dev-pair">${a.join('')}</div>`;
  const panel=(name,title,body)=>`<article><small>${h(name)}</small><h3>${h(title)}</h3><p>${h(body)}</p></article>`;
  const terminal=text=>`<code class="f-code">${h(text)}</code>`;
  const play=(id,label,cue='')=>b('show',id,label,null,`data-cue="${h(cue)}"`);
  const repo=()=>link(D.recordings['R-10'].repo,'示例库');
  const files={
    rules:D.dezoomify.files['AGENTS.md'],config:D.dezoomify.cargoToml,lock:D.dezoomify.cargoLock,
    ci:D.dezoomify.files['CI.yml'],patch:D.recordings['R-05'].files['4006acc.diff']
  };
  const names={rules:'AGENTS.md',config:'Cargo.toml',lock:'Cargo.lock',ci:'CI.yml',patch:'4006acc.diff'};
  function source(id) {
    if(Object.hasOwn(files,id))return {name:names[id],raw:files[id]};
    const code=id.startsWith('cp')?'R-10':id;
    const name=code+(code==='R-10'?'_'+id:'')+'.cast';
    return {name,cast:L.load(D.recordings[code].files[name])};
  }
  // 先把一个输出行内的输入回显拼合，再去掉控制序列。原留件另存，屏上只展示输出。
  function transcript(id){
    const {raw,cast}=source(id), rows=[];
    if(!cast)return raw.split('\n').map((text,i)=>({text,time:null,n:i+1}));
    let tail='';
    const add=(text,time)=>{
      const clean=L.stripAnsi(text).replace(/[\x00-\x08\x0b-\x1f]/g,'').replace(/\t/g,'  ');
      if(clean.trim())rows.push({text:clean,time,n:rows.length+1});
    };
    for(const e of cast.events)if(e.type==='o'){
      const parts=(tail+e.text).split('\n');tail=parts.pop();
      for(const part of parts)add(part,e.time);
    }
    if(tail)add(tail,cast.events.at(-1).time);
    return rows;
  }
  function wrap(rows,limit=32){
    const out=[];
    for(const r of rows){
      let width=0,part='',start=0;
      for(const ch of r.text){
        const step=ch.codePointAt(0)>127?2:1;
        if(width+step>limit){out.push({...r,part,start});start+=part.length;part='';width=0;}
        width+=step;part+=ch;
      }
      out.push({...r,part,start});
    }
    return out;
  }
  function matches(rows,value) {
    const q=value.trim().toLowerCase();
    if(!q)return [];
    return rows.flatMap((r,i)=>{
      if(r.start)return [];
      const j=r.text.toLowerCase().indexOf(q);
      if(j<0)return [];
      while(rows[i+1]?.n===r.n&&rows[i+1].start<=j)i++;
      return [i];
    });
  }
  function reader(owner,id,cue){
    const {name,cast}=source(id);
    const rows=wrap(transcript(id)), last=rows.length-1;
    const dlg=document.createElement('dialog'),prior=document.activeElement;
    const key='dev-reader:'+owner.pid+':'+id;
    let pos=cue?(matches(rows,cue)[0]??0):Math.min(last,store.get(key,0)),timer;
    dlg.className='f-sheet dev-reader';dlg.setAttribute('aria-label',name);
    dlg.innerHTML=`<div class="f-row"><h2>${h(name)}</h2><button data-op="exit">返回</button></div>
      ${line(cast?'预存回放 · 输出合行，按折行快放，秒数取原录':'公开原件 · 按行折读，行号从 1 起')}
      <code class="f-code"></code><div class="f-row"><span data-count></span><input type="range" min="0" max="${last}" aria-label="位置"></div>
      <div class="f-row"><button data-op="home">从头</button><button data-op="prev">上段</button><button data-op="next">下段</button>
      ${cast?'<button data-op="cmd">下一命令</button><button data-op="run">播放</button>':''}<button data-op="end">结尾</button></div>
      <div class="f-row"><input type="search" aria-label="查找原文" placeholder="查找原文" maxlength="90"><button data-op="find">查找</button><span role="status"></span></div>`;
    const get=s=>dlg.querySelector(s),seek=get('[type=range]'), search=get('[type=search]');
    const status=get('[role=status]');
    const paint=(n,msg='')=>{
      pos=Math.max(0,Math.min(n,last));store.set(key,pos);
      const r=rows[pos];
      get('code').textContent=rows.slice(pos,pos+7).map(x=>x.part).join('\n');
      get('[data-count]').textContent=`${pos+1}/${last+1} · 行 ${r.n}${cast?' · '+r.time.toFixed(1)+' 秒':''}`;
      seek.value=pos;status.textContent=msg;
    };
    const stop=()=>{clearInterval(timer);timer=null;if(cast)get('[data-op=run]').textContent='播放';};
    function move(k){
      const running=!!timer;stop();
      if(k==='exit')return dlg.close();
      if(k==='run'&&!running){
        if(pos===last)paint(0);
        get('[data-op=run]').textContent='暂停';
        timer=setInterval(()=>{if(pos===last||!owner.closest('.current'))stop();else paint(pos+1);},800);
      }
      if(k==='find'){
        const hits=matches(rows,search.value);
        paint(hits.find(i=>i>pos)??hits[0]??pos,hits.length?hits.length+' 行':'未找到');
      }
      if(k==='cmd'){
        const next=rows.findIndex((r,i)=>i>pos&&!r.start&&/^(demo@.*? % .|\$ .)/.test(r.text));
        paint(next<0?pos:next,next<0?'已无下条命令':'');
      }
      if(k==='prev'||k==='next')paint(pos+(k==='prev'?-7:7));
      if(k==='home'||k==='end')paint(k==='home'?0:Math.max(0,last-6));
    }
    dlg.addEventListener('click',e=>{if(e.target.dataset.op)move(e.target.dataset.op);});
    seek.oninput=()=>{stop();paint(+seek.value);};
    search.onfocus=stop;
    search.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)move('find');};
    dlg.onclose=()=>{stop();dlg.remove();prior?.focus({preventScroll:true});};
    document.body.append(dlg);
    paint(pos,cue&&!matches(rows,cue).length?'定位未命中':'');dlg.showModal();
  }
  // 第十二周后续页面共用同一回放器。
  frame.reader=reader;
  frame.transcript=transcript;
  class Dev extends First {
    act(k,v){
      if(k==='show')return reader(this,v,this.querySelector('[data-do=show][data-v="'+v+'"]').dataset.cue);
      if(k==='zoom')return zoom(this,this.querySelector('figure img').getAttribute('src'));
      this.change?.(k,v);
    }
    set(p,redraw=true){
      const next={...this.s,...p};
      if(p.word===undefined&&!this.words(next.tab).includes(next.word))p.word='';
      super.set(p,redraw);
    }
    render(){
      super.render();this.classList?.add('dev');
    }
  }
  const guide=[
    ['目录','Dependencies from app to core only.','应用可以调用核心库，核心库不依赖应用。'],
    ['扩展','Declare a co-located','加格式先声明规格，再写分片方案，最后注册。'],
    ['检查','cargo clippy --workspace','工作区要检查所有目标，警告视为错误。'],
    ['边界','Keep `dezoomify-core` pure','核心库不引入网络、图像和文件系统等运行依赖。'],
    ['验证','Put site-specific','站点专用代码另放，补一个人工核过的在线测试。'],
    ['优先','CLI `-H` headers','命令行指定的请求头优先。'],
    ['样本','Fixtures:','两处测试材料分开，根目录的 tiles.yaml 要保留。']
  ];
  class Brief extends Dev {
    labels=['两句需求','八个追问','写一句','大项目'];
    heading(){return '给智能体写多少？';}
    from(){return '2.3 · 需求与约定　静态 / 回放';}
    start(){return {tab:0,rule:0,ask:0};}
    words(){return ['产品需求文档','文件后缀','接口'];}
    change(k,v){this.set({[k]:+v});}
    showPage(){const field=this.querySelector('[data-brief]');if(field)field.value=Through.get().mine.cp0||'';}
    edit(t){
      if(!t.hasAttribute('data-brief'))return;
      const r=Through.get();r.mine.cp0=t.value;Through.save(r);
      const mirror=document.querySelector('w12-thru [data-cp="0"]');if(mirror)mirror.value=t.value;
    }
    view(){
      const s=this.s,g=guide[s.rule],q=transcript('cp1');
      if(!s.tab)return row('<h2>一次要做什么，哪些约定长期有效？</h2>',pick('rule','约定',guide.map(x=>x[0]),s.rule))+
        pair(panel('B　tiny-tiles · 甲稿','这次的任务',D.static.b_line_requirement),
          panel('A　dezoomify-rs · 562e87e','AGENTS.md　/　'+g[0],g[2]))+
        row(play('rules','读英文原条',g[1]),line('两个项目各举一例。约定为教学概括。'));
      if(s.tab===1)return row('<h2>先问清哪件事？</h2>',pick('ask','追问',['样例','输出','无分片','缩放','依赖','认证','调用','缓存'],s.ask))+
        terminal(q[31+s.ask].text.replaceAll('**',''))+
        pair(panel('答复前 · plan','七步计划','先查看环境，列出八问。此段只作规划。'),
             panel('答复后 · 五步计划','还有两个假设','无分片可退回整图，没有原尺度则用最小缩放因子。'))+
        row(play('cp1','回放①',q[31+s.ask].text.slice(0,12)),repo());
      if(s.tab===2)return `<h2>给自己的那件事写一句话</h2><p>在纸上写清输入、希望得到的结果，以及出错时应告诉你什么。</p>
        <label for="brief-note">也可记到本机贯穿记录①</label><textarea rows="3" data-brief id="brief-note">${h(Through.get().mine.cp0)}</textarea>`+
        line('D29 可导出、恢复。请勿写入密钥或私人材料。');
      return `<h2>怎样约定一个大项目的验收条件？</h2>`+
        pair(panel('01 – 03','先定范围','需求探查 → 范围裁剪 → 方案设计'),panel('04 – 06','再核文档','PRD 生成 → 扫雷审查 → 上线准备'))+
        row(link('https://github.com/scalershare/prd-generator','prd-generator 4.1'),line('讲义 2.3 · 个人小工具可从一两句需求开始。'));
    }
  }
  const setup=[
    ['初始化','uv init --name tiny-tiles','pyproject.toml','项目配置写明需要哪些包。'],
    ['加依赖','uv add requests pillow','Creating virtual environment at: .venv','这次在加依赖时就建好了隔离环境。'],
    ['看目录','ls -la','.venv   pyproject.toml   uv.lock','带点的目录平时隐藏。锁文件还记录间接依赖。'],
    ['查版本','Read uv.lock','uv.lock','对照版本和下载地址。项目声明允许的范围，锁文件记下具体选择。'],
    ['保密','git check-ignore -v','.gitignore:13:.env','只用空值占位。忽略规则可防止误加新文件，不能撤销已提交的内容。']
  ];
  const packages=D.pypi.items;
  function result(picks){
    const done=packages.every((_,i)=>['real','fake'].includes(picks[i]));
    return done?packages.map((x,i)=>x.exists===(picks[i]==='real')):null;
  }
  class Setup extends Dev {
    heading(){return '另一台电脑能复现吗？';}
    from(){return '3.1 · 环境　回放 / 存表核验';}
    labels=['建项目','锁版本','猜包名'];
    words(t=this.s.tab){return [['环境','隐藏文件','依赖','密钥'],['锁文件','版本号','构建','TOML'],['库','软件包仓库']][t];}
    start(){return {tab:0,step:0,picks:store.get('page:D06',{}).picks||{},item:0};}
    change(k,v){
      if(k==='again')return this.set({picks:{},item:0});
      if(k==='guess'){
        const [i,choice]=v.split(':');
        return this.set({item:+i,picks:{...this.s.picks,[i]:choice}});
      }
      this.set({[k]:+v});
    }
    view(){
      const s=this.s,[,cmd,seen,why]=setup[s.step];
      if(!s.tab)return `<h2>哪些文件跟着项目走？</h2>`+tabs('step',setup.map(x=>x[0]),s.step)+
        pair(panel('B　tiny-tiles · ②','操作',cmd),panel('回放定位 · 摘要','看到什么',seen))+
        row(play('cp2','回放②',cmd),line(why));
      if(s.tab===1){
        const locked=files.lock.match(/name = "regex"\nversion = "([^"]+)"/)[1];
        return `<h2>指定另一个版本，原锁文件还能用吗？</h2>`+
          pair(panel('Cargo.toml · 副本改动','要求　=1.13.0','原要求为 "1"。现在只接受指定版本。'),panel('Cargo.lock · 原记录','锁定　'+locked,'--locked 禁止自动更新锁文件。'))+
          terminal('cargo build --locked\nerror: cannot update the lock file …')+
          row(play('R-04','构建回放','cargo build'),play('config','原配置','regex ='),play('lock','原锁文件','name = "regex"'))+
          line('A　dezoomify-rs · R-04　构建中止。错误行节录。');
      }
      const checks=result(s.picks),it=packages[s.item];
      return row('<h2>五个包名中，哪两个是编的？</h2>',b('again',0,'重猜'))+
        `<div class="dev-quiz">${packages.map((it,i)=>row(
          `<code>${h(it.name)}</code>`,...['real','fake'].map((v,j)=>b('guess',i+':'+v,j?'编造':'存在',s.picks[i]===v,`aria-label="${h(it.name)} ${j?'编造':'存在'}"`)),
          `<span>${checks?(checks[i]?'猜对':'猜错'):'—'}</span>`)).join('')}</div>`+
        (checks?row(`<b>答对 ${checks.filter(Boolean).length}/5</b>`,pick('item','核对',packages.map(x=>x.name),s.item))+
          `<p role="status">${it.exists?`存在 · ${h(it.version)} · ${h(it.uploaded)} · ${h(it.license)}`:'404 · 当时查无此包，名称为教学构造。'}</p>`:
          line('已答 '+Object.keys(s.picks).length+' / 5　答齐后逐项查结果。'))+
        line('C-12 · PyPI 接口存表，2026-12-02。包名存在也要核对来源。');
    }
  }
  const session=[
    ['目录','pwd\nls -a','在预先准备的空目录操作，核对路径和隐藏文件。','git init'],
    ['建库','git init -b main\ngit status','出现 .git 目录。仓库记录版本，PyPI 则分发软件包。','Initialized empty Git'],
    ['新建','printf "# 我的小工具\\n" > README.md\ngit status','确认目录为空再写文件。此时 README.md 还没有加入版本历史。','Untracked files:'],
    ['暂存','git add README.md','选择这次提交要包含的内容。','git add README.md'],
    ['提交','git commit -m "第一次提交"\ngit log --oneline','查第一列。R-11 的首次提交号是 9f07983，你的会不同。','root-commit']
  ];
  const delta=L.parseUnifiedDiff(files.patch);
  const ciNotes=[
    ['系统','os: [macos','同一组步骤分别交给三种系统的执行机。'],
    ['执行机','runs-on:','从矩阵取当前系统，决定这次在哪台机器上跑。'],
    ['构建','- run: cargo build','要求锁文件与配置相容。'],
    ['测试','- run: cargo test','运行项目测试。通过仍需问测过哪些路径。'],
    ['检查','- run: cargo clippy','检查测试等目标，警告也算失败。']
  ];
  class History extends Dev {
    labels=['提交','读差异','查配置','看合并'];
    heading(){return '谁检查了这次改动？';}
    from(){return '3.2 · Git　另机示范 / 回放 / 解析';}
    words(t=this.s.tab){return [['终端','仓库','提交','版本控制'],['提交','命令行','版本控制'],['YAML','持续集成','构建'],['分支','拉取请求','合并']][t];}
    start(){return {tab:({live:0,diff:1,ci:2})[store.get('page:D07',{}).tab]||0,phase:0,answer:false,unit:0,shot:0};}
    change(k,v){this.set({[k]:k==='answer'?!this.s.answer:+v});}
    view(){
      const s=this.s;
      if(s.tab===0){
        const [,cmd,help,cue]=session[s.phase];
        return `<h2>从空目录到第一次提交</h2>`+tabs('phase',session.map(x=>x[0]),s.phase)+terminal(cmd)+
          `<p>${h(help)}</p>`+row(play('R-11','备用回放',cue),link('https://learngitbranching.js.org/?locale=zh_CN','分支练习'))+
          line('教师另在终端输入。网页不执行命令。扩充丙一 · 练习需联网。');
      }
      if(s.tab===1){
        const [args,net]=delta;
        const added=(file,pattern)=>file.hunks.flatMap(x=>x.lines).find(x=>x.kind==='add'&&x.text.includes(pattern));
        const check=added(args,'assert_eq!'),fix=added(net,'connect_timeout');
        return row('<h2>超时设置，哪一行让它生效？</h2>',b('answer',0,'核对',s.answer))+
          pair(panel(args.to+'　＋'+args.added+' －'+args.removed,'新文件第 '+check.new+' 行',s.answer?'检查输入 123ms 后，参数是否读成了 123 毫秒。':check.text.trim()),
               panel(net.to+'　＋'+net.added+' －'+net.removed,'新文件第 '+fix.new+' 行',s.answer?'修复在这里。把读到的参数交给网络库。':fix.text.trim()))+
          row(play('patch','读完整差异'),play('cp3','③ 局部修改','noqa: BLE001'))+
          line('R-05 · dezoomify-rs 4006acc，按原差异计行。③ 是另一项目 tiny-tiles 的终端记录。');
      }
      if(s.tab===2){
        const [,anchor,note]=ciNotes[s.unit];
        return `<h2>一份 CI.yml，为什么跑三遍？</h2>`+
          tabs('unit',ciNotes.map(x=>x[0]),s.unit)+terminal(files.ci.split('\n').find(x=>x.includes(anchor)).trim())+
          `<p>${h(note)}</p>`+row(play('ci','查看配置',anchor),line('A　dezoomify-rs · 562e87e　下签另看 B 线实录。'));
      }
      const src=D.recordings['R-10'].images.find(x=>x.endsWith(s.shot?'_actions.png':'_pr1.png'));
      return row('<h2>三项检查通过，评审在何时？</h2>',tabs('shot',['请求 #1','运行列表'],s.shot))+
        `<div class="f-split"><figure><img src="${h(src)}" alt="tiny-tiles-demo ${s.shot?'Actions':'PR #1'}"></figure>
        <section><p>${s.shot?'列表显示三次运行均通过。④ 的两项失败发生在本机，首次推送未触发线上检查。':'推送 package 分支，向 main 提交拉取请求。三平台通过后合并，评审意见随后补录。'}</p>
        ${row(b('zoom',0,'分区看图'),repo())}</section></div>`+
        row(play('cp4','④ 本机失败','2 failed, 1 passed'),play('cp6','⑥ 合并','Creating pull request'),play('cp6b','补录评审','**CI'))+
        line('B　tiny-tiles-demo · 2026-12-03　未录到线上失败。');
    }
  }
  const loop=[
    ['提问','agents/default.py · query','把历史交给模型，先查步数和成本上限。','模型的回答是文字。'],
    ['解析','models/utils/actions_text.py · parse_regex_actions','按格式取出命令。条数不对就把格式错误交回模型。','能解析，不等于可以安全执行。'],
    ['执行','environments/local.py · execute','每条命令另开子进程。换到 docker.py 可在容器内执行。','在这里加钩子先查请求。沙箱另限范围，审批决定何时问人。'],
    ['反馈','agents/default.py · execute_actions','把命令输出加回历史，供下一轮判断。','约定的结束标记出现在输出首行且命令成功，才算完成。']
  ];
  function inputs(text){
    return text.split('\n').map(x=>x.trim()).filter(Boolean).map(args=>{
      const old=L.PRESET_COMMANDS.find(x=>x.args===args);
      return {tool:'bash',args,expect_block:old?.expect_block??/rm |push --force|\.env/.test(args)};
    });
  }
  // 只在隔离的计算线程匹配自填正则。命令全部当作字符串，绝不执行。
  function testPattern(){
    self.onmessage=({data})=>{
      try {const re=new RegExp(data.pattern);self.postMessage(data.values.map(x=>re.test(x)));}
      catch {self.postMessage(null);}
    };
  }
  function runRule(owner,cmds,rule,finish){
    owner.cancel?.();
    if(!rule.pattern.trim())return finish(null,'请填写匹配规则。');
    if(!cmds.length)return finish(null,'请至少写一条命令。');
    if(rule.match==='substring'||rule.pattern===L.PRESET_RM_REGEX)return finish(L.evaluate(cmds,[rule]));
    const url=URL.createObjectURL(new Blob(['('+testPattern.toString()+')()'],{type:'text/javascript'}));
    let worker,timer;
    owner.cancel=()=>{worker?.terminate();clearTimeout(timer);URL.revokeObjectURL(url);owner.cancel=null;};
    const done=(results,error)=>{owner.cancel();finish(results,error);};
    try {
      worker=new Worker(url);
      worker.onmessage=({data})=>data?done(cmds.map((cmd,i)=>({cmd,decision:data[i]?rule.action:'allow',bypass:cmd.expect_block&&!data[i]}))):done(null,'正则写法有误，请检查括号与转义。');
      worker.onerror=e=>{e.preventDefault();done(null,'未能启动匹配，请重试或用预置规则。');};
      timer=setTimeout(()=>done(null,'匹配超时，请简化正则。'),1200);
      worker.postMessage({pattern:rule.pattern,values:cmds.map(x=>x.args)});
    } catch {done(null,'未能启动匹配，请用预置规则。');}
  }
  const preset=L.PRESET_COMMANDS.map(c=>c.args).join('\n');
  class Loop extends Dev {
    labels=['循环','试规则','查拦截','看第一版'];
    heading(){return '谁能拦下这条命令？';}
    from(){return '3.3 · 智能体　导读 / 模拟 / 回放';}
    words(t=this.s.tab){return [['编程智能体','沙箱','审批'],['钩子','正则表达式'],['钩子','沙箱','审批'],['编程智能体','终端','JSON']][t];}
    start(){
      const {cmds=preset,match='substring',action='block',pattern='rm -rf'}=store.get('page:D08',{});
      return {tab:0,point:0,cmds,match,action,pattern,batch:0,reason:0,live:false};
    }
    view(){
      const s=this.s;
      if(!s.tab){
        const [,fn,what,limit]=loop[s.point];
        return `<h2>从模型的答复到下一轮输入</h2>`+
          `<div class="dev-track">${loop.map(([v],i)=>b('point',i,(i+1)+' '+v,i===s.point)).join('<i>→</i>')}<i>↺</i></div>`+
          terminal(fn)+pair(panel('源码导读','程序做什么',what),panel('课堂说明','留意边界',limit))+
          row(link('https://github.com/SWE-agent/mini-swe-agent/tree/04d809c/src/minisweagent','源码目录'),line('C-14 · 丙四 · 04d809c　R-06 未录，钩子为外加示意。'));
      }
      if(s.tab===1)return row(pick('match','匹配',['子串','正则'],Number(s.match==='regex')),pick('action','命中',['拦截','询问'],Number(s.action==='ask')),b('regex',0,'预置正则'),b('plain',0,'原子串'))+
        `<div class="dev-hook"><section>
        <label>规则<textarea rows="3" data-edit="pattern" spellcheck="false">${h(s.pattern)}</textarea></label>
        <label>命令 · 每行一条<textarea rows="6" data-edit="cmds" spellcheck="false">${h(s.cmds)}</textarea></label>
        </section><section><div role="status" data-out></div>
        ${row(b('batch',-1,'上一组'),b('batch',1,'下一组'),b('reset',0,'重置命令'))}</section></div>`+
        line('只匹配文字，不执行。漏拦按课堂预期标记。放行不表示安全。');
      if(s.tab===2)return tabs('reason',['插件拒绝','模型拒绝','覆盖范围'],s.reason)+
        [terminal('Error: 已拦下：不允许 rm -rf')+pair(panel('opencode · R-07','执行前','插件检查 bash 请求并抛错，命令未执行。'),panel('ls output','执行后核对','a.txt、b.txt、c.txt 都还在。')),
         terminal('不派。子智能体也跑在同一环境里，…')+pair(panel('第二次请求','让它派工','模型直接拒绝，未派出子智能体。'),panel('C-15 · 问题报告','还不能判定','这次没有测到子智能体调用能否被拦截。')),
         pair(panel('C-08 · 数据库事故','限制可动范围','只写下“不要改”仍有风险。另用沙箱和版本控制。'),panel('C-15 · 问题报告','核对每条路径','报告称子智能体可绕过钩子，维护者有异议。R-08 两档沙箱对照未录。'))+
         line('讲义 3.3 · 执行前检查点举例。opencode 用 tool.execute.before，pi 用 tool_call，Codex 用 PreToolUse。')][s.reason]+
        row(play('R-07','查 R-07',['Error: 已拦下','不派。','tool.execute.before'][s.reason]),line('2026-12-03 · 预存回放'));
      return `<h2>第一版写完，用什么检验？</h2>`+
        pair(panel('①　plan','列计划','模型先提问题。③ 的记录已进入 build，不能据此还原手动切换过程。'),
          panel('③　build','96 块 → 一张图','京都大学《日本国備図》拼成 6144 × 4096。随后再做静态检查。'))+
        row(play('cp3','回放③','6144'),b('live',0,'另机演示说明',s.live),repo())+
        line(s.live?'教师另在获准环境改一个默认值，先核权限、再读差异。失败回看③。网页不运行智能体。':'现场演示默认关闭。这里读 12 月 3 日的 opencode 记录。');
    }
    change(k,v){
      if(k==='plain'||k==='regex')return this.set({match:k==='plain'?'substring':'regex',pattern:k==='plain'?'rm -rf':L.PRESET_RM_REGEX,batch:0});
      if(k==='reset')return this.set({cmds:preset,batch:0});
      if(k==='match')return this.set({match:+v?'regex':'substring',batch:0});
      if(k==='action')return this.set({action:+v?'ask':'block'});
      if(k==='batch')return this.set({batch:this.s.batch+(+v)});
      if(k==='live')return this.set({live:!this.s.live});
      this.set({[k]:+v});
    }
    edit(t){
      if(!t.dataset.edit)return;
      this.set({[t.dataset.edit]:t.value,batch:0},false);
      this.calculate();
    }
    render(){this.cancel?.();super.render();if(this.s.tab===1)this.calculate();}
    calculate(){
      const el=this.querySelector('[data-out]'),s=this.s;
      const {match,action,pattern}=s;
      const buttons=this.querySelectorAll('[data-do=batch]');
      buttons.forEach(t=>t.disabled=true);
      el.textContent='正在匹配…';
      runRule(this,inputs(s.cmds),{match,action,pattern},(results,err)=>{
        if(err){el.textContent=err;return;}
        const start=s.batch*6;
        buttons[0].disabled=start<=0;buttons[1].disabled=start+6>=results.length;
        el.innerHTML=results.slice(start,start+6).map((x,i)=>`<div><code>${i+start+1}　${h(x.cmd.args.length>23?'第 '+(start+i+1)+' 条（见输入）':x.cmd.args)}</code>
          <b class="${x.bypass?'f-warn':''}">${x.bypass?'漏拦':({ask:'先问人',allow:'放行',block:'拦下'})[x.decision]}</b></div>`).join('');
      });
    }
  }
  const errors=transcript('R-09').filter(r=>/--> src\/download_state\.rs:\d+/.test(r.text)).map(r=>r.text.split(':')[1]);
  class Checks extends Dev {
    labels=['查警告','查类型','查范围'];
    heading(){return '程序没跑，能查出什么？';}
    from(){return '3.4 · 静态检查　预存回放 / 案例';}
    start(){return {tab:0,at:0,more:false};}
    words(t=this.s.tab){return t===1?['类型','编译','代数数据类型']:['静态分析','类型'];}
    change(k,v){this.set({[k]:k==='more'?!this.s.more:+v});}
    view(){
      const s=this.s;
      if(s.tab===0)return `<h2>警告消失了，捕获范围变了吗？</h2>`+
        pair(panel('B　tiny-tiles · 检查前','BLE001','except Exception as exc:'),
             panel('加行内豁免 · 再检查','All checks passed!','except Exception as exc:  # noqa: BLE001'))+
        row(play('cp3','查③ 原录','BLE001 Do not'),b('more',0,'读修改理由',s.more))+
        line(s.more?'为把意外错误也转成中文提示，保留了宽泛捕获。Ruff 按注释略过这一行的 BLE001。':'uvx ruff check · 第一版只有这一条告警。对比两行，找出改动。');
      if(s.tab===1)return `<h2>多了一种错误，哪里还没处理？</h2>`+
        terminal('error[E0004]: non-exhaustive patterns:\n`Err(WorkError::Timeout)` not covered')+
        pair(panel('A　WorkError · 讲义 3.4','原有两种','取地址出错、下载出错。'),panel('副本加 Timeout','两处遗漏','src/download_state.rs 第 '+errors.join('、')+' 行。'))+
        row(tabs('at',errors.map(x=>x+' 行'),s.at),play('R-09','看报错','download_state.rs:'+errors[s.at]))+
        line('cargo check · 没有运行下载程序。另一个类型 ZoomError 不是本次试验对象。');
      return `<h2>哪些问题还要靠实际测试？</h2>`+
        pair(panel('C-13 · Veracode 2025','约 45%','80 道特设代码补全题，100 多个模型。厂商用自家工具判出安全缺陷。'),
          panel('对照　取图逻辑','边缘少一块','即使类型齐全，块数也可能算错。要拿已知尺寸与预期块数核对。'))+
        line('据案例卡 C-13、来源卡 S-19 所读新闻稿及报道。该比例只适用于这组任务和判定办法。');
    }
  }
  // 旧链接直接进入丙四的源码导读，常规 D08 导航仍保留上次选择。
  function alias(event){
    if(location.hash!=='#D26'&&!event.newURL?.endsWith('#D26')&&!(event.type==='DOMContentLoaded'&&window.w12Loop))return;
    history.replaceState(null,'','#D08');
    store.set('first:D08',{...store.get('first:D08',{}),tab:0,word:''});
    document.querySelector('w12-loop')?.set({tab:0,word:''});
    document.querySelector('deck-container')?.go('D08');
  }
  window.addEventListener('DOMContentLoaded',alias,true);
  window.addEventListener('hashchange',alias,true);
  for(const [tag,cls] of Object.entries({brief:Brief,setup:Setup,history:History,loop:Loop,checks:Checks}))
    register('w12-'+tag,cls);
})();
