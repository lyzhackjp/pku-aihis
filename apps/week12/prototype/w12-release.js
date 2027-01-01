/* 第十二周 4.6–5.3　候选，未经教师确认。日志、配置与回放均取自随站留件。 */
(() => {
  'use strict';
  const {register,esc:h,store}=window.Deck;
  const {D,L,frame}=window.W12;
  const {First,button:b,tabs,pick,line,reader,sheet,zoom,words,small}=frame;
  const glossary={
    日志:'程序运行时依次留下的记录。',级别:'按消息用途和严重程度区分记录。',调试器:'让程序暂停、逐行检查变量的工具。',断点:'运行到这里暂停的标记。',变量:'程序中给数据起的名字。',
    偶发失败:'代码没改，同一测试有时通过，有时失败。',端口:'一台机器上用来区分服务的编号。',cron:'用几个字段规定何时运行任务。',YAML:'用缩进表示层次的文本格式。',
    代码评审:'读改动，核对实现、约定和测试有哪些遗漏。',拉取请求:'请项目接收一组改动，可在合并前讨论。',合并:'把一条分支上的改动并入另一条分支。',
    打包:'把程序和需要的文件整理成交付物。',安装包:'引导使用者把程序装到机器上的文件。',分发:'通过发布页、包管理器等把软件送到用户手里。',平台:'操作系统和处理器的组合。',解释器:'读取并运行脚本的程序。',
    版本标签:'给某一次提交起的固定名称，如 v2.20.0。',签名:'帮助系统核对发布者和文件完整性的标记。',包管理器:'按包名安装、更新软件的工具。',开放平台:'这里指服务方给开发者提供的接口和配套服务。',DOI:'标识论文、数据或软件版本等对象的持久编号。',在线服务:'经网络使用、在服务方机器上运行的功能。'
  };
  Object.assign(small,glossary);
  for(const w of Object.keys(glossary))if(!words.includes(w))words.push(w);
  const row=(...a)=>`<div class="f-row">${a.join('')}</div>`;
  const code=t=>`<code class="f-code">${h(t)}</code>`;
  const duo=(...a)=>`<div class="f-life dev-pair">${a.join('')}</div>`;
  const card=(l,t,x)=>`<article><small>${h(l)}</small><h3>${h(t)}</h3><p>${h(x)}</p></article>`;
  const action=(k,l,disabled=false)=>b(k,0,l,null,disabled?'disabled':'');
  const old=id=>store.get('page:'+id,{})||{};
  const figure=(src,title)=>`<figure><img src="${h(src)}" alt="${h(title)}"><figcaption>${h(title)}　${action('zoom','分区放大')}</figcaption></figure>`;
  const bounded=(n,max)=>Math.min(Math.max(n,0),max);
  const file=k=>D.dezoomify.files[k].split('\n');
  function parts(text,limit){
    const chunks=[];let part='',size=0;
    for(const ch of text){
      const u=ch.codePointAt(0)>127?2:1;
      if(size+u>limit){chunks.push(part);part='';size=0;}
      size+=u;part+=ch;
    }
    return [...chunks,part];
  }
  function moveExcerpt(pos,count,key){
    const last=Math.max(0,count-7);
    if(key==='home')return 0;
    if(key==='end')return last;
    if(key==='prev')return Math.max(0,pos-7);
    if(key==='next'&&pos+7<count)return pos+7;
    return pos;
  }
  function read(owner,title,rows,at=0){
    const lines=rows.flatMap((s,i)=>parts((i+1)+'  '+s,32));
    let pos=rows.slice(0,at).reduce((n,t,i)=>n+parts((i+1)+'  '+t,32).length,0);
    sheet(owner,title,k=>{
      pos=moveExcerpt(pos,lines.length,k);
      return code(lines.slice(pos,pos+7).join('\n'))+row(action('home','开头',!pos),action('prev','上段',!pos),action('next','下段',pos+7>=lines.length),action('end','末段',pos+7>=lines.length))+line('行首为原行号，长行折读。');
    });
  }
  class Page extends First{
    render(){
      super.render();this.classList.add('dev','delivery');
      const hint={运行时:'此处指执行字节码的程序。',接口:'此处指程序向服务方发送请求的 API。'}[this.s.word];
      if(hint)this.querySelector('footer span').textContent=hint;
    }
    act(k,v){
      if(k==='zoom')return zoom(this,this.querySelector('figure img').getAttribute('src'));
      if(k==='show')return reader(this,v,this.cue());
      if(k==='source')return read(this,v,file(v),this.position());
      this.change(k,+v);
    }
  }

  const files=['info.log','debug.log','si-info.log','si-debug.log'];
  const logs=files.map(f=>D.recordings['R-14'].files[f].split('\n').filter(Boolean).map((text,i)=>({
    text,n:i+1,level:text.match(/\b(ERROR|WARN|INFO|DEBUG)\b/)?.[1]||'INFO'
  })));
  const levels=['ERROR','WARN','INFO','DEBUG'];
  const byLevel=({file,lv})=>logs[file].filter(x=>lv[x.level]);
  const evidence=(i,where)=>logs[i].find(x=>x.text.includes(where?'/0,0,512,512/512,512/0/default.png: status=':'info.json: status='));
  function trace(bug){
    const steps=[],out=[];
    const add=(line,vars={})=>steps.push({line,...vars,out:[...out]});
    add(3);
    for(let y=0;y<3;y+=2){
      add(4,{y});
      for(let x=0;x<5;x+=2){
        add(5,{x,y});
        const w=bug?2:Math.min(2,5-x);
        out.push([x,y,w,Math.min(2,3-y)]);add(6,{x,y,w});
      }
    }
    add(7);return steps;
  }
  const area=out=>out.reduce((sum,x)=>sum+x[2]*x[3],0);
  const source=bug=>['def tiles(W, H, t):','    """返回各块坐标和宽高"""','    out = []','    for y in range(0, H, t):','        for x in range(0, W, t):','            out.append((x, y, '+(bug?'t':'min(t, W-x)')+', min(t, H-y)))','    return out'];
  class Logs extends Page{
    labels=['筛日志','对照','调试器','改写'];
    start(){
      const v=old('D15'),file=files.indexOf(v.file);
      return {tab:0,file:file<0?2:file,lv:{ERROR:true,WARN:true,INFO:true,DEBUG:false,...v.lv},at:0,cmp:0,bug:v.bug??true,i:bounded(v.i||0,15),draft:'出错了'};
    }
    heading(){return '请求在哪一步失败？';}
    from(){return '4.6 · '+['R-14 留存日志','R-14 两馆对读','进阶 · 模拟 pdb','进阶 · 扩充甲四'][this.s.tab];}
    words(k=this.s.tab){return [['日志','级别','终端'],['服务器','IIIF','日志'],['调试器','断点','变量'],['日志','级别']][k];}
    change(k,v){
      const s=this.s,rows=byLevel(s);
      if(k==='file')this.set({file:v,at:0});
      if(k==='lv')this.set({lv:{...s.lv,[levels[v]]:!s.lv[levels[v]]},at:0});
      if(k==='cmp')this.set({cmp:v});
      const move={first:0,previous:s.at-1,following:s.at+1,last:rows.length-1,to:v};
      if(Object.hasOwn(move,k))this.set({at:bounded(move[k],rows.length-1)});
      if(k==='open')read(this,files[s.file],logs[s.file].map(x=>x.text),rows[s.at].n-1);
      if(k==='original'){
        const x=evidence(v,s.cmp);
        this.set({tab:0,file:v,word:'',lv:Object.fromEntries(levels.map(l=>[l,true])),at:x.n-1});
      }
      if(k==='bug')this.set({bug:v===0});
      if(k==='reset')this.set({i:0});
      if(k==='step'||k==='continue'){
        const t=trace(s.bug);let i=s.i+1;
        if(k==='continue')while(i<t.length-1&&t[i].line!==6)i++;
        this.set({i:Math.min(i,t.length-1)});
      }
      if(k==='src')read(this,'分片 · 教学示例',source(s.bug));
      if(k==='all')read(this,'改写日志',[s.draft]);
      if(k==='verify')this.set({checked:true});
    }
    edit(t){
      if(t.dataset.field!=='draft')return;
      this.set({draft:t.value,checked:false},false);
      this.querySelector('[data-note]').textContent='只在本机检查三段是否齐全。';
    }
    view(){
      const s=this.s;
      if(s.tab===0){
        const rows=byLevel(s),x=rows[s.at],last=rows.length-1;
        return row(pick('file','记录',['京都 info','京都 debug','史密森尼 info','史密森尼 debug'],s.file),`<b>命中 ${rows.length} / ${logs[s.file].length} 行</b>`)+
          tabsLevels(s.lv)+(x?`<div class="d-log"><small>${files[s.file]}　原行 ${x.n} · ${x.level}</small>${code(parts(x.text,100)[0]+(parts(x.text,100).length>1?'…':''))}</div>`+
          row(action('first','首行',!s.at),action('previous','上一行',!s.at),action('following','下一行',s.at===last),action('last','末行',s.at===last),action('open','原文'))+
          `<input type="range" aria-label="命中顺序" data-field="to" min="0" max="${last}" value="${s.at}">`:line('没有符合条件的行。打开一个级别或换一份记录。'))+
          line('非空行从 1 计。原文可读长行和上下文。调试版 2.20.0，响应头已略。');
      }
      if(s.tab===1)return tabs('cmp',['图像信息','左上小块'],s.cmp)+
        code(s.cmp?'/0,0,512,512/512,512/0/default.png':'/info.json')+
        duo(...[1,3].map(i=>{
          const x=evidence(i,s.cmp),status=x.text.match(/status=(\d+)/)[1];
          return `<article><small>${i===1?'京都':'史密森尼'} · ${files[i]}</small><strong>${status}</strong>${b('original',i,'原行 '+x.n)}</article>`;
        }))+line(s.cmp?'两份记录请求同样大小的小块。京都接受这种写法，史密森尼返回请求错误，随后重试。':'图像信息都取到了。服务器是否接受具体的小块请求，还要再查一行。');
      if(s.tab===3){
        const ok=s.draft.split('｜').map(x=>x.trim());
        return `<h2>把“出错了”改成能追查的一行</h2>`+line('按“做什么｜对谁｜结果”写，用全角竖线分隔。请用虚构材料，不写密码和密钥。')+
          `<input aria-label="改写日志" data-field="draft" value="${h(s.draft)}">`+row(action('verify','检查格式'),action('all','读全行'))+
          `<p data-note role="status">${s.checked?(ok.length===3&&ok.every(Boolean)?'三段齐全。还要回原记录核实内容。':'请写满三段，用两个全角竖线分开。'):'只在本机检查三段是否齐全。'}</p>`;
      }
      const t=trace(s.bug),cur=t[s.i],end=cur.line===7,n=cur.out.length;
      return row(tabs('bug',['宽固定','取较小值'],s.bug?0:1),action('src','看代码'))+
        code('tiles(5, 3, 2)　·　第 '+cur.line+' 行\n'+source(s.bug)[cur.line-1].trim())+
        `<div class="d-steps">${t.at(-1).out.map(([x,y,w,ht],j)=>`<span class="${j<n?'done':''} ${j<n&&x+w>5?'over':''}">${j<n?[x,y,w,ht].join(','):'·'}</span>`).join('')}</div>`+
        line(end?'返回 6 块，面积之和 '+area(cur.out)+'，原图面积 15。':'按行演示执行后的值。x = '+(cur.x??'—')+'，y = '+(cur.y??'—')+'，w = '+(cur.w??'—')+'。每格为 x, y, 宽, 高。')+
        row(action('step','n 下一行',end),action('continue','c 到第 6 行',end),action('reset','重来'))+
        line('第 6 行是断点。换写法时保留步数，对照 x = 4 的边缘。');
    }
  }
  function tabsLevels(lv){
    return row(...levels.map((k,i)=>b('lv',i,k,lv[k])));
  }


  const tests=['test_parse_info','test_tile_grid','test_download_live','test_write_tmpfile','test_resume_after_crash','test_filename_from_title'];
  const names=['解析','分片','联网','临时文件','恢复','命名'];
  const factors=['未选择','网络或服务','共享资源','执行顺序','时间或随机数','并发与等待'];
  const advice=['可以提出假设。矩阵本身无法说明原因。','用保存的响应重跑，再单独核对网站。','各用一个临时目录，检查有无共用的文件或端口。','单独跑一次，再打乱次序。检查谁留下了数据。','固定时间和随机种子，再重跑同一组。','等到条件满足再继续，并给出最长等待时间。'];
  function matrix(){
    const rand=L.rng(12);
    return tests.map((_,i)=>Array.from({length:10},(_,j)=>i===2?rand()<0.3:i===3&&(j===3||j===7)));
  }
  const runs=matrix(),failures=t=>t.filter(Boolean).length;
  const config=[
    [6,'每周一','第 4 行还允许手动触发。'],
    [7,'哪些改动会触发？','第 8–10 行限于联网测试文件和这份工作流。'],
    [26,'哪一步能失败？','联网测试这一步可失败。其他检查是否通过，要分别看。'],
    [29,'如何开启联网？','步骤设置这个环境变量。缺少它时，测试可直接返回。']
  ];
  class Flaky extends Page{
    labels=['十次结果','成因','联网配置'];
    heading(){return '哪些测试时过时不过？';}
    from(){return '4.7 · '+(this.s.tab===2?'562e87e · 原配置':'扩充甲五 · 教学构造');}
    start(){
      const v=old('D16'),map=['','依赖网络或外部服务','共享资源','依赖执行顺序','时间与随机数','并发与等待'];
      return {tab:0,which:v.pick??2,cause:tests.map((_,i)=>Math.max(0,map.indexOf(v.cause?.[i]))),rule:0};
    }
    words(){return [['偶发失败','持续集成'],['端口','偶发失败'],['环境变量','cron','YAML','持续集成']][this.s.tab];}
    position(){return config[this.s.rule][0]-1;}
    change(k,v){
      if(k==='cause'){
        const cause=this.s.cause.slice();cause[this.s.which]=v;this.set({cause});
      }else if(k==='why')this.set({tab:1,word:''});
      else this.set({[k]:v});
    }
    view(){
      const s=this.s,i=s.which,f=failures(runs[i]);
      if(s.tab===2){
        const [n,title,hint]=config[s.rule],fileName='live-compat.yml';
        const lines=file(fileName);
        return row(`<h2>${fileName}</h2>`,b('source',fileName,'查原行'))+
          tabs('rule',['定时','拉取请求','失败','开关'],s.rule)+
          code(lines.slice(n-1,n===7?10:n).map((l,k)=>(n+k)+'  '+l.trim()).join('\n'))+
          duo(card('dezoomify-rs',title,hint),card('对读','隔开两种检查','改代码时先跑离线测试。真实网站会变化，另设联网检查。'));
      }
      const result=`<div class="d-stat"><b>${tests[i]}</b><span>失败率　${f} / 10 = ${f*10}%</span></div>`;
      if(s.tab===1)return row(pick('which','测试',names,i),pick('cause','可能成因',factors,s.cause[i]))+result+
        duo(card('十次记录',f?'第 '+runs[i].flatMap((x,j)=>x?[j+1]:[]).join('、')+' 次失败':'十次都通过',f?'同一项既有通过，也有失败。':'这十次未见偶发失败，不能据此保证下次也通过。'),
          card('你的假设',factors[s.cause[i]],advice[s.cause[i]]))+
        line('按行保存选择，不判正误。没有这十次的真实运行日志。');
      return `<div class="d-matrix" role="group" aria-label="同一份代码的十次运行">
        <div><span>次序</span>${runs[0].map((_,j)=>`<span>${j+1}</span>`).join('')}</div>
        ${runs.map((r,k)=>`<button type="button" data-do="which" data-v="${k}" aria-pressed="${i===k}" aria-label="${tests[k]}，失败 ${failures(r)} 次"><span>${names[k]}</span>${r.map(x=>`<span class="${x?'miss':'hit'}">${x?'×':'✓'}</span>`).join('')}</button>`).join('')}</div>`+
        result+row(line('✓ 通过　× 失败　·　同一提交，构造数据'),action('why','选成因'));
    }
  }

  const order=[
    ['打包','先在本机生成文件，再请求合并 package 分支。','uv run pyinstaller'],
    ['评审未成','命令把评审要求当成了文件名，首次没有得到意见。','Error: File not found'],
    ['合并','三平台检查通过，拉取请求 #1 已合并。','Merged pull request'],
    ['事后补录','改正参数顺序。新会话拿到差异后，还翻读了仓库。','打包不可复现']
  ];
  const opinions=[
    ['打包配置','忽略 *.spec，别人怎样照样打包？','成立。保留配置，或在说明中写全打包命令。','打包不可复现'],
    ['自动检查','三套系统都装了 PyInstaller，却没检验成品。','成立。可在检查中打包并运行 --help，或将打包依赖单列。','CI 从不构建'],
    ['程序入口','直接导入入口会执行命令。评审把打包分析也列为例子。','理由只对一半。入口加保护有益。分析依赖时读导入语句，不能据此断言执行了入口。','缺少 \x60__main__\x60 守卫']
  ];
  class Review extends Page{
    labels=['先后','三条意见','截图'];
    heading(){return '检查通过，还漏了什么？';}
    from(){return '4.8 · tiny-tiles · R-10 ⑥';}
    start(){return {tab:0,phase:1,opinion:0,image:0};}
    words(){return ['拉取请求','持续集成','代码评审','合并'];}
    change(k,v){this.set({[k]:v});}
    cue(){return this.s.tab===0?order[this.s.phase][2]:opinions[this.s.opinion][3];}
    view(){
      const {tab,phase,opinion,image}=this.s;
      if(tab===2)return tabs('image',['拉取请求 #1','Actions'],image)+figure(D.recordings['R-10'].images[image?0:1],image?'三次运行 · 保存的检查页':'已合并 · 意见后贴，12 月 3 日')+line('保存的截图只反映当时的页面。检查结果和补录的评论分开读。');
      if(tab===1){
        const [what,claim,note]=opinions[opinion];
        return tabs('opinion',['① 配置','② 检查','③ 入口'],opinion)+duo(card('评审意见 · 摘要',what,claim),card('课堂判断 · 演示讲稿 6.3','依据够吗？',note))+
          row(b('show','cp6b','读补录原话'),line('按输出行定位，可从头播放。'));
      }
      return tabs('phase',order.map((item,i)=>(i+1)+' '+item[0]),phase)+
        duo(card('本次录制',order[phase][0],order[phase][1]),card('通常的做法','先讨论，再合并','在拉取请求中检视改动和测试。这里有记录的评审意见是在合并以后补上的。'))+
        row(b('show',phase===3?'cp6b':'cp6',phase===3?'补录回放':'⑥ 回放'),line('更换步骤，回到对应的终端输出。'));
    }
  }

  const systems=['Windows','macOS','Linux'];
  const deliver=(run,aud,plats)=>{
    const n=plats.length;
    if(!n)return ['尚未选平台','请先选一个目标平台。','0 个平台','没有据此安排构建。'];
    if(aud===2)return ['机构部署','服务放在哪台服务器上？由谁维护？','先定环境','可用容器组织服务。本讲不展开机构的部署流程。'];
    const person=aud===0;
    if(run===0&&aud===1)return ['源码与锁文件','请使用者用 uv sync 安装依赖后运行。','也可发布到 PyPI','需分别验证所选环境的兼容性。'];
    if(run===2)return ['字节码与运行时',person?'把运行时随程序分平台交付，文件会变大。':'可交程序包，注明所需的运行时和版本。','另一种选择',person?'程序包也可单独交付，但用户须先装运行时。':'随包附带运行时可省去安装步骤。'];
    const notes=['Windows 可做安装包','macOS 核签名与公证','Linux 说明解压与运行方法'];
    return [run===0?'解释器随包交付':'每个平台编译一份',run===0?'可用 PyInstaller 打包，也可用 Nuitka 编译。':'按目标系统分别生成可执行文件。',
      '按本例共 '+n+' 份',person?plats.map(p=>notes[p]).join('。')+'。':'可从发布页下载，或用包管理器安装。'];
  };
  const buildStages=[
    ['打包','用 PyInstaller 将解释器与依赖一并打入文件。','uv run pyinstaller'],
    ['文件','dist/tiny-tiles，终端列作 14M，格式为 Mach-O，处理器为 arm64。','ls -lh dist/tiny-tiles'],
    ['试用','在本机运行 --help，显示了帮助。不能从这一项推断下载也成功。','$ ./dist/tiny-tiles --help'],
    ['补录','评审指出，三平台自动检查没有检验打包产物。','CI 从不构建']
  ];
  const releaseName='optimized-builds.yml';
  class Pack extends Page{
    labels=['交付','打包','发布流程','发布页'];
    heading(){return '交给谁，要打几份包？';}
    from(){return ['5.1 · 讲义图解推演','5.1 · R-10 ⑥ · 预存回放','5.2 · 562e87e · 原配置','5.2 · R-01 · 静态截图'][this.s.tab];}
    start(){
      const v=old('D18');
      return {tab:0,run:Math.max(0,['interp','native','byte'].indexOf(v.run)),aud:Math.max(0,['C','D','B'].indexOf(v.aud)),
        plats:[0,1,2].filter(i=>!v.plats?i!==2:v.plats.includes(systems[i])),stage:0,target:0,event:1};
    }
    words(){return [['打包','安装包','运行时','分发'],['可执行文件','平台','解释器'],['版本标签','发布','持续集成'],['签名','发布','包管理器']][this.s.tab];}
    cue(){return buildStages[this.s.stage][2];}
    position(){return (this.s.event?[56,58,57][this.s.target]:5)-1;}
    change(k,v){
      if(k==='platform'){
        const a=this.s.plats;return this.set({plats:a.includes(v)?a.filter(x=>x!==v):[...a,v].sort()});
      }
      this.set({[k]:v});
    }
    view(){
      const {tab,run,aud,plats,stage,target,event}=this.s;
      if(tab===0){
        const [l,x,r,y]=deliver(run,aud,plats);
        return row(pick('run','运行',['解释执行 · Python','机器码 · Rust','字节码 · Java'],run),pick('aud','给谁',['C 端 · 普通用户','D 端 · 开发者','B 端 · 机构'],aud))+
          row(...systems.map((p,i)=>b('platform',i,p,plats.includes(i))))+
          duo(card('怎样交付',l,x),card('选中 '+plats.length+' 个平台',r,y))+
          line('按每种系统选一种处理器推演。这里只列交付办法，不运行打包命令。');
      }
      if(tab===1)return tabs('stage',buildStages.map(x=>x[0]),stage)+
        duo(card('tiny-tiles · macOS',buildStages[stage][0],buildStages[stage][1]),card('看清范围','只见一份成品','Windows 和 Linux 要分别构建。三项检查通过，不能证明另两份已打出。'))+
        row(b('show',stage===3?'cp6b':'cp6',stage===3?'读补录':'看⑥原录'),line('R-15 没有独立录制。'));
      if(tab===3)return figure(D.recordings['R-01'].images[2],'dezoomify-rs · v2.20.0')+
        line('核对两个 .tgz 和一个 .exe。发布页提供文件，用户还要按系统安装。macOS 首次运行的拦截截图待补。');
      const source=file(releaseName),n=[56,58,57][target];
      return row(tabs('event',['分支推送','版本标签'],event),tabs('target',systems,target))+
        duo(card('第 14、31–32 行 · 构建',systems[target],source[[15,17,19][target]].trim().split(': ')[1]+'，编译后上传为构建产物。'),
          card('第 40 行 · 发布条件',event?'进入发布页':'未进入发布页',event?'第 '+n+' 行 · '+source[n-1].trim().split('/').pop():'master 分支的指定路径有更新，只运行构建。'))+
        code(source[event?7:4].trim().split(' #')[0]+'\n'+source[39].trim())+
        row(b('source',releaseName,'配置原行'),line('dezoomify-rs · v 开头的标签触发发布。'));
    }
  }


  const permits=[
    ['MIT','可以','保留版权和许可声明。','mini-swe-agent、opencode、eScriptorium'],
    ['GPL-3.0','须保留开放条件','分发修改版时沿用 GPL，按许可提供对应源码并保留声明。','dezoomify-rs'],
    ['Apache-2.0','可以','保留许可及相关声明，标出修改。原有 NOTICE 按条款处理。','Codex、atheris']
  ];
  const fields=[['title','名称'],['author','作者'],['version','版本号'],['date','发布日期'],['url','仓库网址']];
  function citation(s){
    const q=x=>JSON.stringify(x);
    const {title,author,version,date,url}=s;
    const missing=fields.filter(([k])=>k!=='url'&&!s[k].trim()).map(x=>x[1]);
    const year=date.slice(0,4);
    const valid=/^\d{4}-\d{2}-\d{2}$/.test(date)&&!isNaN(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date;
    let issue=missing.length?'待填 '+missing.join('、'):!valid?'日期请按年-月-日填写并核对日历。':'';
    if(url&&!issue){
      try{
        const u=new URL(url);
        if(!/^https?:\/\//i.test(url)||/\s/.test(url)||u.username||u.password)throw Error();
      }catch{issue='请核对仓库网址，使用不带账号口令的 http 或 https 地址。';}
    }
    const cff=['cff-version: 1.2.0','message: "Please cite this software."','title: '+q(title),'version: '+q(version),'date-released: '+q(date),'authors:','  - name: '+q(author||'（作者）')];
    if(url)cff.push('repository-code: '+q(url));
    return {issue,cff,ref:[`${author||'（作者）'}. (${valid?year:'待核年份'}). ${title} (Version ${version}) [Computer software]. ${url}`]};
  }
  function preview(s,field){
    const c=citation(s),data=s.format?c.ref:c.cff;
    const index={title:2,version:3,date:4,author:6,url:7}[field];
    const whole=s.format?data.join(''):index!=null?(data[index]||'未填网址，省略这一项。'):data.slice(2).join('  ·  ');
    const sample=parts(whole.replace(/\n/g,'  ·  '),90);
    return code(sample[0]+(sample.length>1?'…':''))+line(c.issue||'草稿仅存本机。核对作者、版本及字段后再用。');
  }
  class Licence extends Page{
    labels=['许可','数据','引用','项目记录'];
    start(){
      const s=old('D19');
      return {tab:0,topic:0,format:0,title:s.title??'tiny-tiles-demo',author:s.author??'',version:s.version??'0.1.0',date:s.date??'2026-12-03',url:s.url??'',record:0};
    }
    from(){return '5.3 · '+['许可要点','讲义核读记录','本机生成草稿','交付清单'][this.s.tab];}
    heading(){return '别人怎样使用和引用？';}
    words(){return [['开源许可证','分发'],['在线服务','开放平台','接口'],['仓库','DOI'],['提交','日志','开源许可证']][this.s.tab];}
    edit(t){
      const k=t.dataset.field;
      if(!fields.some(x=>x[0]===k))return;
      this.set({[k]:t.value},false);
      this.querySelector('[data-preview]').innerHTML=preview(this.s,k);
    }
    change(k,v){
      if(k==='fullText'){
        const c=citation(this.s),rows=this.s.format?c.ref:c.cff;
        let i=0;
        const lines=rows.flatMap(x=>parts(x,32));
        sheet(this,this.s.format?'引文草稿':'CITATION.cff 草稿',op=>{
          if(op==='more')i++;
          if(op==='less')i--;
          return code(lines.slice(i*7,i*7+7).join('\n'))+row(action('less','上一段',!i),line((i+1)+' / '+Math.ceil(lines.length/7)),action('more','下一段',(i+1)*7>=lines.length))+line('长行已折读。未作完整格式验证。');
        });
      }else if(['topic','record','format'].includes(k))this.set({[k]:v});
    }
    view(){
      const s=this.s;
      if(s.tab===0)return tabs('topic',['闭源分发','商用','须保留什么','课程例子'],s.topic)+
        duo(...permits.map(([n,a,c,example])=>card('软件许可',n,[a,'允许商用，仍须遵守许可。',c,example][s.topic])))+
        line('按本课所用版本概括。对外分发前，逐项核对所用代码和依赖的原许可。');
      if(s.tab===1)return `<h2>同一服务，材料交到了哪里？</h2>`+
        duo(card('隐私政策 · 2026-02-10','网页与应用','讲义所读版本提到，去标识化的输入和输出可能用于训练，可在产品设置中关闭。'),
          card('服务协议 · 2026-04-22','开放平台 API','这份协议指向隐私政策，未明确接口材料是否用于训练，也未列保存期限。'))+
        line('DeepSeek · 讲义于 2026-11-29 核读。使用前重查所用服务的现行条款。去向不清时按可能留存处理，未公开材料不送出。');
      if(s.tab===2)return row(tabs('format',['CITATION.cff','引文'],s.format),action('fullText','读完整草稿'))+
        `<div class="d-cite"><div>${fields.map(([k,l])=>`<label>${l}<input type="text" aria-label="${l}" autocomplete="off" data-field="${k}" value="${h(s[k])}"></label>`).join('')}</div><section data-preview aria-live="polite">${preview(s)}</section></div>`+
        line('填写公开信息，不含凭据。作者按单个署名示例填写。不会访问网址或写入仓库。');
      return tabs('record',['说明','核验','引用'],s.record)+[
        duo(card('README','工具做什么？','注明用途、做不到的事、安装步骤和限制。'),card('发布前','哪些文件能公开？','核对清单和许可证。排除未刊材料、受限扫描件和凭据。')),
        duo(card('提交历史','改过哪里？','用版本号和提交号找到改动。'),card('测试与日志','怎样知道没有改坏？','给出用例、结果与可复现的步骤，日志先脱敏。')),
        duo(card('CITATION.cff','署名与版本','把引用信息放在仓库根目录，核对作者、日期和版本。'),card('版本定位','DOI','可为某一版申请持久编号。让读者找得到你实际使用的版本。'))
      ][s.record];
    }
  }
  for(const [tag,cls] of Object.entries({logs:Logs,flaky:Flaky,review:Review,pack:Pack,lic:Licence}))register('w12-'+tag,cls);
})();
