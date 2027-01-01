/* 第十二周 D00–D04　候选，未经教师确认。只使用随课件的公开数据。 */
(() => {
  'use strict';
  const { esc: h, store, register, DATA, pageById } = window.Deck;
  const { D, L, Through, unknown } = window.W12;
  const life = D.static.lifecycle, incidents = D.static.incidents;
  const sv = D.services.services;
  const button = (k, v, text, on, extra = '') =>
    `<button type="button" data-do="${k}" data-v="${h(v)}" ${on == null ? '' : `aria-pressed="${!!on}"`} ${extra}>${h(text)}</button>`;
  const tabs = (k, labels, at) => `<div class="f-row f-tabs">${labels.map((t,i)=>button(k,i,t,at===i)).join('')}</div>`;
  const pick = (k,label,labels,i) => `<label>${h(label)} <select data-field="${k}" aria-label="${h(label)}">${labels.map((x,j)=>`<option value="${j}" ${j===i?'selected':''}>${h(x)}</option>`).join('')}</select></label>`;
  const toggle = (a,k) => a.includes(k) ? a.filter(x=>x!==k) : [...a,k];
  const line = s => `<p class="f-caption">${h(s)}</p>`;
  const steps = (k,i,n) => `<div class="f-row">${button(k,i-1,'上一组',null,i?'':'disabled')}<b>${i+1} / ${n}</b>${button(k,i+1,'下一组',null,i+1<n?'':'disabled')}</div>`;
  const link = (url, text) => `<a href="${h(url)}" target="_blank" rel="noopener noreferrer">${h(text)} ↗</a>`;
  const small = {
    技术栈:'为一个工具选用的语言、框架与配套工具。', 依赖:'本项目要用的其他程序或库。', 环境:'让程序运行所需的系统、工具及其版本。', 仓库:'保存项目文件与版本历史的地方。',
    分片图像:'把各级图像切成小块，浏览器按位置取用。', IIIF:'一组发布和访问数字图像等资源的标准。', 接口:'程序约定怎样交接数据。这里看请求网址。', JSON:'按字段名和值组织数据的文本格式。', 服务器:'这里指通过网络提供图像的计算机。',
    终端:'输入命令、查看文字输出的窗口。', 命令行:'以文字输入程序名、选项和参数。', 提交:'一次保存到版本历史的改动。', 可执行文件:'操作系统能直接启动的程序文件。', 发布:'把一个版本和可下载的文件提供给使用者。', 开源许可证:'说明使用、修改和分发代码的条件。',
    库:'供其他程序调用的一组代码。', 锁文件:'记录本次解析出的包与确切版本。', 服务:'持续运行并响应请求的程序。', 容器:'把程序和运行环境放进相对隔离的单元。', 部署:'把程序配置到实际使用的环境里。', 推送:'事故表里指把新配置下发给使用中的机器。', 运行时:'这里指程序真正运行的时候。', 正则表达式:'用模式查找符合条件的字符串。', 脚本:'交给解释器运行的一段程序。',
    受众:'实际使用工具的人或组织。', 框架:'搭建一类程序时可沿用的基本结构。', 生态:'一种技术周围的库、工具、文档和使用群体。', 上线:'让部署好的服务开始接受实际请求。', 静态类型:'在运行前检查值的类型是否符合约定。',
    Electron:'桌面应用框架。', Flutter:'跨平台界面框架。'
  };
  const concepts=DATA.glossary.categories.flatMap(c=>c.terms);
  const words = [...new Set([...concepts.map(t=>t.term),...Object.keys(small)])];
  function chunks(str,n) {
    const a = [];
    for (const row of str.split('\n')) {
      const chars = Array.from(row);
      while (chars.length) a.push(chars.splice(0,n).join(''));
    }
    return a;
  }
  function sheet(owner, heading, draw) {
    const dlg = document.createElement('dialog');
    dlg.className='f-sheet'; dlg.setAttribute('aria-label',heading);
    const prior = document.activeElement;
    function paint() {
      const key = dlg.querySelector(':focus')?.dataset;
      const index = [...dlg.querySelectorAll('[data-do]')].indexOf(dlg.querySelector(':focus'));
      dlg.innerHTML=`<div class="f-row"><h2>${h(heading)}</h2><button data-back>返回</button></div>${draw()}`;
      if (key) (key.field ? dlg.querySelector(`[data-field="${key.field}"]`) : (dlg.querySelectorAll('[data-do]')[index]?.disabled ? dlg.querySelector('[data-back]') : dlg.querySelectorAll('[data-do]')[index]))?.focus();
    }
    const handle = (e) => {
      const t=e.target.closest('[data-back],[data-do],[data-field]');
      if (!t) return;
      if(t.hasAttribute('data-back')) return dlg.close();
      if((e.type==='change')!==!!t.dataset.field) return;
      const act=t.dataset.do||t.dataset.field;
      if(act==='full') {dlg.close();document.querySelector('deck-container').toggleEntry('concepts','D22');return;}
      if(act==='first') {
        dlg.close(); document.querySelector('deck-container').go(t.dataset.v);
        document.querySelector('deck-slide.current button')?.focus(); return;
      }
      draw(act,t.dataset.v??t.value); paint();
    };
    dlg.addEventListener('click',handle); dlg.addEventListener('change',handle);
    dlg.addEventListener('close',()=>{dlg.remove(); if(owner.closest('.current')) prior?.focus({preventScroll:true});});
    document.body.append(dlg); paint(); dlg.showModal();
  }
  function dictionary(owner, word) {
    let at=Math.max(0,words.indexOf(word)), part=0;
    sheet(owner,'概念与本页用词',(act,v)=>{
      if(act==='lookup') {at=+v;part=0;}
      if(act==='part') part=+v;
      const w=words[at], c=concepts.find(x=>x.term===w), t=D.terms.find(x=>x.atoms.includes(w));
      const first=c?.first_slide||t?.anchors?.find(x=>x.atom===w)?.page||DATA.pages.find(p=>p.term_anchors?.some(a=>a.atom===w))?.id;
      const sections=[...(c?.paragraphs||[]),...Object.entries(c?.fields||{}).map(([k,x])=>({alias:'别称',where:'讲义',problem:'问题',classroom:'举例',confusion:'辨析',history:'应用'}[k]||k)+' · '+x),
        t?.gloss_long,t?.seen_in_demo,...(t?.senses||[]).filter(x=>x.atom===w).map(x=>x.gloss)].filter(Boolean);
      const parts=chunks(sections.join('\n')||small[w],110);
      if(act==='note') unknown.add(w,owner.pid);
      return `<div class="f-row">${pick('lookup','查词',words,at)}${first?button('first',first,'首见 '+first):''}</div>
        <div class="f-reading"><b>${h(w)}</b><p>${h(parts[part])}</p></div>
        ${steps('part',part,parts.length)}${line('课程概念原表 · 扩充甲〇　｜　D22 可另查本机导入表')}
        ${owner.pid==='D22'?'':button('full',0,'D22 概念表')}${button('note',0,unknown.get().some(x=>x.word===w)?'已登记在词语页':'登记到不懂的词')}`;
    });
  }
  class First extends HTMLElement {
    connectedCallback() {
      this.pid=this.closest('deck-slide').getAttribute('slide-id');
      this.className='f-lab'; this.setAttribute('data-onshow','');
      this.key='first:'+this.pid;
      this.s={...this.start(),...store.get(this.key,{})};
      this.addEventListener('click',e=>{
        const b=e.target.closest('[data-do]'); if(!b)return;
        const {do:k,v}=b.dataset;
        if(k==='word') return this.set({word:this.s.word===v?'':v});
        if(k==='dict')return dictionary(this,this.s.word||this.words()[0]);
        if(k==='tab' && +v!==this.s.tab)return this.set({tab:+v,word:''});
        if(k==='tab')return;
        this.act(k,v);
      });
      this.addEventListener('change',e=>{const k=e.target.dataset.field;if(k)this.act(k,e.target.value,e.target);});
      this.addEventListener('input',e=>this.edit?.(e.target));
      this.addEventListener('keydown',e=>{
        if(e.target.closest('button') && /^(Arrow|Home|End)/.test(e.key))e.stopPropagation();
      });
      this.render();
    }
    onShow(){ this.showPage?.(); }
    set(p,redraw=true) { Object.assign(this.s,p);store.set(this.key,this.s);if(redraw)this.render(); }
    render(){
      const old=this.querySelector(':focus')?.dataset;
      const s=this.s, page=pageById(this.pid), names=this.words();
      this.innerHTML=`<header><div><small>${this.pid}　/　${h(this.from())}</small><h1>${h(this.heading?.()||page.title)}</h1></div>${this.nav()}</header>
        <div class="f-stage">${this.view()}</div>
        <footer><div class="f-row">${names.map(w=>button('word',w,w,w===s.word)).join('')}${button('dict',0,'详查 ↗')}</div>
        <span role="status">${h(small[s.word]||'点词看简释，再点收起。')}</span></footer>`;
      if(old){
        const same=old.do==='cell'&&document.activeElement===document.body?this.querySelector('.f-grid [aria-pressed=true]'):[...this.querySelectorAll('button,input,select')].find(b=>old.field?b.dataset.field===old.field:b.dataset.do===old.do&&b.dataset.v===old.v);
        (same&&!same.disabled?same:this.querySelector(`[data-do="${old.do}"]:enabled`))?.focus({preventScroll:true});
      }
    }
    start(){ return {tab:0}; }
    nav(){return tabs('tab',this.labels,this.s.tab);}
  }
  window.W12.frame={First,button,tabs,pick,link,line,sheet,zoom,readLines,small,words};
  class MapPage extends First {
    start(){return {tab:store.get('page:D00',{}).stage||0,extra:false};}
    heading(){return '从研究痛点到工具';}
    from(){return '导入 · 扩充乙〇　静态对照';}
    words(){return ['技术栈','环境','依赖','仓库'];}
    nav(){return tabs('tab',life.stages,this.s.tab);}
    view(){
      const {tab:i,extra}=this.s;
      const cols=[...life.cols];
      if(extra)cols.push({id:'C-17',name:'AI Historian',nature:'案例归纳',cells:['整理六组人物的时间线索','每项判断链接原句，由人审核','用 uv sync --locked 安装','单元测试、冻结输入和评分程序','可据仓库复现，未核分发方式']});
      return `<div class="f-row"><h2>0${i+1}　${life.stages[i]}时，各自要做什么？</h2>${button('extra',0,'＋ C-17',extra)}${button('legend',0,'图例')}</div>
        <div class="f-life">${cols.map(c=>`<article><small>${c.id} · ${c.nature}</small><h3>${h(c.name)}</h3><p>${h(c.cells[i].replaceAll(String.fromCharCode(96),''))}</p></article>`).join('')}</div>
        <div class="f-row"><label for="stage-note">我的工具 · ${life.stages[i]}</label>${line('本机记录　D29 可导出')}</div>
        <textarea id="stage-note" rows="2" placeholder="这一阶段，你要做什么？">${h(Through.get().mine['stage'+i])}</textarea>
        ${line('各格据乙〇同名行，C-17 据案例卡。引文核对器为教学构造。')}`;
    }
    showPage(){ const m=this.querySelector('textarea'); if(m)m.value=Through.get().mine['stage'+this.s.tab]||''; }
    edit(t){if(t.id==='stage-note'){const r=Through.get();r.mine['stage'+this.s.tab]=t.value;Through.save(r);}}
    act(k){
      if(k==='extra')this.set({extra:!this.s.extra});
      if(k==='legend')sheet(this,'运行性质',()=>`<div class="f-reading">实际计算　按你的输入重算<br>实际运行　教师当场操作程序<br>预存回放　课前真实操作留件<br>教学构造　为讲解编写的例子<br>静态　对照原表或原件</div>${line(life.source)}`);
    }
  }


  function validateInfo(raw) {
    const id=raw?.id??raw?.['@id'], t=raw?.tiles?.[0];
    const ok=n=>Number.isSafeInteger(n)&&n>=1&&n<=10000000;
    if(typeof id!=='string'||id.length>150||!/^https?:\/\/[^?#\s<>"]+$/i.test(id)||new URL(id).username||new URL(id).password||
      !Array.isArray(raw.tiles)||![raw.width,raw.height,t?.width,t?.height??t?.width].every(ok)||
      !Array.isArray(t.scaleFactors)||!t.scaleFactors.length||!t.scaleFactors.every(ok))throw Error('请核对图像标识、尺寸和首组分片参数');
    return {width:raw.width,height:raw.height,id:id.replace(/\/$/,''),type:raw.type,tiles:[{width:t.width,height:t.height??t.width,scaleFactors:[...new Set(t.scaleFactors)]}]};
  }
  function grid(info,z) {
    const g=L.fromInfo(info,z);
    const xStep=g.tileW*z,yStep=g.tileH*z;
    const at=(i,j)=>{
      const x=i*xStep,y=j*yStep,w=Math.min(xStep,g.W-x),ht=Math.min(yStep,g.H-y);
      const ow=Math.ceil(w/z),oh=Math.ceil(ht/z);
      const url=g.tileUrl(i,j).replace(/\/\d+,\/0\/(?=default\.jpg$)/,`/${ow},${info.type==='ImageService3'?oh:''}/0/`);
      return {x,y,w,ht,ow,oh,url};
    };
    return {...g,xStep,yStep,at};
  }
  const numbers=['W','H','t'];
  const titles=['京都 · 日本国備図','京都 · 二条御城廻図','史密森尼 · 龚氏文书','斯坦福 · 世界地图','国会图书馆 · 伊能图'];
  class TilePage extends First {
    start(){ return {tab:0,W:5,H:3,t:2,source:0,z:0,x:0,y:0}; }
    from(){return '导入 · 乙二　实际计算';}
    words(){return ['分片图像','IIIF','JSON','接口','服务器'];}
    labels=['手算','馆藏','读入'];
    info(){ const s=this.s;return s.tab===0?{id:'',width:s.W,height:s.H,tiles:[{width:s.t,scaleFactors:[1]}]}:
      s.tab===1?D.iiifInfo[D.iiif[s.source].id]:this.local;}
    view(){
      const s=this.s,m=s.tab===0,local=s.tab===2,info=this.info();
      const input=m?numbers.map((k,i)=>`<label>${['宽','高','边长'][i]} <input type="number" aria-label="${k}" min="1" max="60" value="${s[k]}" data-field="${k}"></label>`).join(''):
        local?'<input aria-label="选 info.json" data-field="file" type="file" accept=".json">':pick('source','图',titles,s.source);
      const msg=`<div class="f-row f-input">${input}${!m&&info?pick('z','缩放',info.tiles[0].scaleFactors.map(n=>n===1?'原大':'1/'+n),s.z):''}${s.tab===1?button('sourceInfo',0,'图源'):''}</div><p class="f-warn" role="alert">${h(this.error)}</p>`;
      if(!info)return msg+'<h2>从本机读取 info.json</h2><p>需要 HTTP(S) 图像标识、宽高、首组 tiles 的宽与 scaleFactors。仅在本页读取，限 1 MiB，不联网。刷新后请重选。</p>';
      const z=info.tiles[0].scaleFactors[s.z]||1, g=grid(info,z);
      const i=Math.min(g.cols-1,s.x),j=Math.min(g.rows-1,s.y),t=g.at(i,j);
      const cells=[];
      if(g.count<=400&&Math.max(g.cols,g.rows)<=60) for(let r=0;r<g.rows;r++)for(let c=0;c<g.cols;c++){
        const edge=(c===g.cols-1&&g.edgeW<g.xStep)||(r===g.rows-1&&g.edgeH<g.yStep);
        const current=c===i&&r===j;
        cells.push(button('cell',c+','+r,'',current,`class="${edge?'edge':''}" tabindex="${current?0:-1}" aria-label="第${c+1}列第${r+1}行"`));
      }
      const axis=(n,w,unit)=>n===1?'1fr':`repeat(${n-1},1fr) ${Math.max(.25,w/unit)}fr`;
      const matrix=cells.length?`<div class="f-grid" style="grid-template-columns:${axis(g.cols,g.edgeW,g.xStep)};grid-template-rows:${axis(g.rows,g.edgeH,g.yStep)}">${cells.join('')}</div>`:
        (g.count>400?'<b>超过 400 块，改用行列定位。</b>':'<b>单边超过 60 格，改用行列定位。</b>');
      const sum=m?L.tiles(s.W,s.H,s.t).reduce((a,[,,w,v])=>a+w*v,0):0;
      return msg+`<div class="f-split f-tile"><section>${matrix}${line('橙色为不满一块的边缘，深蓝为选中格。格宽示意。')}</section>
        <section><small>原图 ${g.W} × ${g.H}　／　每格最多 ${g.xStep} × ${g.yStep} 像素</small>
        <h2>⌈${g.W}/${g.xStep}⌉ × ⌈${g.H}/${g.yStep}⌉</h2><strong>${g.cols} × ${g.rows} ＝ ${g.count} 块</strong>
        ${line(`末列宽 ${g.edgeW}，末行高 ${g.edgeH}。${m?'面积之和 '+sum+' 平方像素。':''}`)}
        <div class="f-row">${['x','y'].map((k,a)=>`<label>${a?'行':'列'} <input type="number" data-field="${k}" value="${(a?j:i)+1}" min="1" max="${a?g.rows:g.cols}"></label>`).join('')}${button('cell',(g.cols-1)+','+(g.rows-1),'右下角')}</div>
        <p>左上 (${t.x}, ${t.y})　宽 ${t.w}，高 ${t.ht}</p>
        ${m?line('宽取边长和剩余宽度中的较小值，高同理。'):`<div class="f-row">输出 ${t.ow} × ${t.oh} ${button('url',0,'小块网址')}</div>`}</section></div>`;
    }
    connectedCallback(){
      super.connectedCallback();
      this.addEventListener('keydown',e=>{
        if(!e.target.matches('[data-do=cell][aria-label]'))return;
        const [x,y]=e.target.dataset.v.split(',').map(Number);
        const move={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
        if(!move)return;
        e.preventDefault();
        this.querySelector(`[data-do=cell][data-v="${x+move[0]},${y+move[1]}"]`)?.click();
        this.querySelector('.f-grid [aria-pressed=true]')?.focus();
      });
    }
    set(p,redraw){
      if('tab' in p){
        this.error='';
        const {tab,x,y,z}=this.s;
        p.saved={...this.s.saved,[tab]:{x,y,z}};
        Object.assign(p,p.saved[p.tab]||{x:0,y:0,z:0});
      }
      super.set(p,redraw);
    }
    async act(k,v,el){
      const s=this.s;
      this.error='';
      if(k==='file'){
        const f=el.files[0];if(!f)return;
        try{
          if(f.size>1048576)throw Error();
          const candidate=validateInfo(JSON.parse(await f.text()));
          if(!el.isConnected)return;
          this.local=candidate;
          this.set({z:0,x:0,y:0});
        }catch{if(el.isConnected){this.error='未读入。核对格式与大小，限 1 MiB。原图保留。';this.render();}}
        return;
      }
      if([...numbers,'x','y'].includes(k)){
        if(!el.validity.valid||!Number.isInteger(+v)||+v<1||+v>+el.max){
          this.error=`请输入 1 至 ${el.max} 的整数。已恢复原值。`;this.render();return;
        }
        this.set(numbers.includes(k)?{[k]:+v,x:0,y:0}:{[k]:+v-1});return;
      }
      if(k==='source'||k==='z')return this.set({x:0,y:0,z:0,[k]:+v});
      if(k==='cell'){
        const [x,y]=v.split(',').map(Number); this.set({x,y});return;
      }
      if(k==='url'){
        const info=this.info(),g=grid(info,info.tiles[0].scaleFactors[s.z]),t=g.at(s.x,s.y);
        sheet(this,'小块网址',()=>`<p>原图区域 ${t.x},${t.y},${t.w},${t.ht}</p><p>输出 ${t.ow} × ${t.oh}</p><code>${h(t.url)}</code>${line('按元数据的图像标识拼接，保留原编码。此处示范 JPG 请求，未发出。R-01 的实际请求另查。')}`);
      }
      if(k==='sourceInfo'){
        const c=D.iiif[s.source];
        sheet(this,'图像来源',()=>`<p>${h(c.object)}</p>${c.preview?`<img src="${c.preview}" alt="缩小预览">`:'未附缩图，仍可计算网格。'}${line(c.credit||c.institution)}${line(c.license+' · '+c.viewed)}<div class="f-row">${link(c.info_json,'info.json')}${c.record_url?link(c.record_url,'藏品页'):''}</div>`);
      }
    }
  }


  function replay(file) {
    const tape=L.load(D.recordings['R-01'].files[file]);
    return tape.events.filter(e=>e.type==='o').map(e=>L.stripAnsi(e.text)).join('')
      .replace(/\r/g,'').replace(/\[ETA:[^\]]+\]/g,'\n$&').replace(/\[(INFO |ERROR)\]/g,'\n$&')
      .split('\n').map(x=>x.trim()).filter(Boolean);
  }
  const shots=['R-01_search.png','R-01_github-home.png','R-01_issues.png','R-01_releases.png'];
  function excerpt(rows,len=44) {
    return rows.flatMap(x=>chunks(x,len));
  }
  class TryPage extends First {
    start(){return {tab:0,shot:0,q:'',pos:[0,0],found:'',live:false};}
    from(){return '1.1 · R-01　预存回放';}
    labels=['找项目','京都','换图','对照'];
    words(){return this.s.tab===0?['仓库','提交','开源许可证','发布']:['终端','命令行','可执行文件','发布'];}
    view(){
      const s=this.s,m=D.recordings['R-01'];
      if(!s.tab) {
        const name=shots[s.shot],src=m.images.find(x=>x.endsWith('/'+name));
        return `${tabs('shot',['搜索','首页','问题','发布'],s.shot)}
          <div class="f-split"><figure><img src="${src}" alt="${h(name)}"></figure>
          <section><small>GitHub · 2026-12-03　未登录</small>
          <h2>${['搜索结果排在前面，就能直接用吗？','仓库还在维护吗？','还有哪些问题没解决？','哪个文件适合自己的电脑？'][s.shot]}</h2>
          <p>${h(m.screenshots[name])}</p><p>${['按星标排序。再查许可证、维护状况、测试与示例。','归档后只读。README 指向新版 dezoomify。','对照问题标题与自己的使用场景，再查归档状态。','这里看发布文件。下一签用源码编译的调试版，macOS 拦截图未录。'][s.shot]}</p>
          ${button('zoom',s.shot,'分区看图')}</section></div>`;
      }
      if(s.tab===3)return `<h2>同一版程序，找到图像以后呢？</h2>
        <div class="f-life"><article><small>京都 · 6144 × 4096</small><strong>96 / 96 块</strong><p>七档中用 echo 6 选最大档。整图 6.2M。</p></article>
        <article><small>史密森尼 · 4160 × 2622</small><strong>0 / 54 块</strong><p>找到图像，取块时收到 HTTP 400。没有输出文件。</p></article></div>
        ${line('据 R-01、R-14。只说明这次 PNG 请求失败。D01 示范的 JPG 地址另算。')}
        <div class="f-row">${button('live',0,'另机演示步骤',s.live)}${s.live?'另在教师终端核对版本与授权，再用京都网址试跑。网页不执行。':''}</div>`;
      const i=s.tab-1,rows=this.rows(i),p=s.pos[i],cur=rows[p];
      const hint=/--max-width|value is required/.test(cur)?'命令行 · 选项后面少了一个值。':/--version|2\.20/.test(cur)?'可执行文件 · 先查版本。':i?'留意 400 与最后的空目录。':'选 6 取最高档。--largest 可跳过提问。';
      return `<div class="f-row"><h2>${i?'史密森尼 · 取块失败':'京都 · 下载整图'}</h2>${line('2026-12-02　Linux · 562e87e 调试版 2.20.0')}</div>
        <div class="f-code"><code>${rows.slice(p,p+5).map(h).join('\n')}</code></div>
        ${line(hint)}<div class="f-row f-play">${[['play',this.timer?'暂停':'播放'],['next','下一命令'],['end','结尾'],['reset','从头']].map(([k,name])=>button(k,i,name)).join('')}<b>${p+1} / ${rows.length}</b></div>
        <input data-field="seek" type="range" aria-label="回放首行" min="0" max="${rows.length-1}" value="${p}">
        <div class="f-row"><input data-search maxlength="80" aria-label="搜索输出" value="${h(s.q)}" placeholder="搜索输出">${button('find',i,'查找')}${h(s.found)}</div>
        ${line('提示符简写为 %。按输出折行回放，时间压缩，可拖动逐行读。')}`;
    }
    rows(i){
      this.cache??=[];
      return this.cache[i]??=excerpt(replay(i?'R-01_si.cast':'R-01.cast').map(x=>x.replace(/^demo@w12 r01 %(?: |$)/,'% ')),36);
    }
    edit(t){if(t.hasAttribute('data-search'))this.set({q:t.value},false);}
    stop(){clearInterval(this.timer);this.timer=null;}
    set(p,redraw){
      if('tab'in p){ this.stop();p.found=''; }
      super.set(p,redraw);
    }
    act(k,v){
      const s=this.s;
      if(k==='shot')return this.set({shot:+v});
      if(k==='zoom')return zoom(this,D.recordings['R-01'].images.find(x=>x.endsWith('/'+shots[+v])));
      if(k==='live')return this.set({live:!s.live});
      const i=s.tab-1,rows=this.rows(i),last=rows.length-1;
      const move=(x,found='')=>{const pos=s.pos.slice();pos[i]=x;this.set({pos,found});};
      if(k==='play'&&!this.timer){
        if(s.pos[i]===last)s.pos[i]=0;
        this.timer=setInterval(()=>{
          if(!this.closest('.current')||s.pos[i]>=last||document.querySelector('dialog[open]')) {this.stop();this.render();return;}
          move(s.pos[i]+1);
        },850);
        this.render();return;
      }
      this.stop();
      if(k==='next'){const n=rows.findIndex((x,j)=>j>s.pos[i]&&x.startsWith('% '));move(n<0?last:n);}
      if(k==='seek')move(+v);
      if(k==='end')move(Math.max(0,last-4));
      if(k==='reset')move(0);
      if(k==='play')this.render();
      if(k==='find'){
        const q=s.q.trim().toLowerCase(),hits=[];
        for(let j=0;j<rows.length;j++){
          const n=rows.slice(j,j+4).join('').toLowerCase().indexOf(q);
          if(q&&n>=0&&n<rows[j].length)hits.push(j);
        }
        move(hits.find(j=>j>s.pos[i])??hits[0]??s.pos[i],hits.length?hits.length+' 行':'未找到');
      }
    }
  }
  function zoom(owner,src) {
    const image=owner.querySelector('figure img');
    const w=image.naturalWidth||1280, ht=image.naturalHeight||(owner.pid==='D02'?860:800);
    let zone=0;
    sheet(owner,'截图分区',(k,v)=>{
      if(k==='zone')zone=+v;
      return `${pick('zone','位置',['左上','中上','右上','左下','中下','右下'],zone)}
       <div class="f-crop" style="aspect-ratio:${2*w}/${3*ht}"><img alt="原图分区" src="${src}" style="transform:translate(${-(zone%3)*100/3}%,${zone>=3?-50:0}%)"></div>${line('同一幅截图，按三列两行分区放大。')}`;
    });
  }
  function affected(off) {
    const down=new Set(off);
    let prev;
    do {
      prev=down.size;
      for(const x of sv)if(x.depends_on.some(d=>down.has(d.service)))down.add(x.name);
    }while(down.size>prev);
    return down;
  }
  const lock=L.parseCargoLock(D.dezoomify.cargoLock);
  const toml=L.parseCargoToml(D.dezoomify.cargoToml);
  const root=lock.find(x=>x.name==='dezoomify-rs');
  const counts=L.buildTree(lock,root.name,toml).counts;
  function children(pkg) {
    return pkg.dependencies.map(spec=>{
      const [name,version]=spec.split(' ');
      return lock.find(p=>p.name===name&&(!version||version===p.version));
    });
  }
  function readLines(owner,title,rows){
    let pos=0;
    const lines=excerpt(rows,32);
    sheet(owner,title,(k,v)=>{
      if(k==='chunk')pos=+v;
      return `<code class="f-code">${lines.slice(pos*7,pos*7+7).map(h).join('\n')}</code>${steps('chunk',pos,Math.ceil(lines.length/7))}`;
    });
  }
  class Dependencies extends First {
    start(){return {tab:0,path:[],off:[],svc:4,stage:0,n:16,incExtra:false,deep:false};}
    labels=['依赖','层次','服务','事故','计时'];
    from(){return '1.2–1.3 · 甲一　'+['读锁文件','静态','模拟推算','静态','实际计算'][this.s.tab];}
    words(){return [['依赖','库','锁文件','运行时'],['脚本','部署','容器'],['服务','服务器','依赖'],['推送','上线'],['正则表达式','运行时']][this.s.tab];}
    view(){
      const s=this.s;
      if(!s.tab){
        const route=[root];
        for(const n of s.path)route.push(children(route.at(-1))[n]);
        const p=route.at(-1),kids=children(p);
        return `<div class="f-life f-count">${[counts.direct,counts.dev,counts.lock_packages].map((x,i)=>`<article><strong>${x}</strong>${['直接依赖','开发依赖','锁内包（含根）'][i]}</article>`).join('')}</div>
          <div class="f-row">${button('root',0,'回根包')}${button('up',0,'上一级',null,s.path.length?'':'disabled')}${button('r2',0,'核 R-02')}${button('deep',0,'展开三层',s.deep)}</div>
          <div class="f-branch"><b>${h(p.name)}　${h(p.version)}</b><span>↓　${kids.length} 项依赖</span>
          ${kids.length?pick('kid','选择',kids.map(x=>x.name+' '+x.version+((p===root&&toml.devDependencies.includes(x.name))?'（开发）':'')),s.kid||0):'已到末端'}
          ${kids.length?button('into',0,'进入所选包'):''}</div>
          ${s.deep?this.trail(p):line('按名称与版本读取 Cargo.lock，依 Cargo.toml 区分开发依赖。dezoomify-rs · 562e87e。')}`;
      }
      if(s.tab===1)return `<h2>多出来的困难，谁来处理？</h2><div class="f-life">
        <article><small>一过性程序 · C-07</small><h3>自己用</h3>39 行引文脚本。作者当场核对，出错就改。</article>
        <article><small>产品 · C-01</small><h3>给陌生人用</h3>dezoomify-rs 约 2.3 万行。核心库只算分片，命令行外壳管网络与文件。</article>
        <article><small>系统 · C-02</small><h3>多个服务协作</h3>eScriptorium 把网页、数据库与任务队列分开部署，任一环节都可能中断。</article></div>
        ${line('讲义图 1、1.3　只做单体应用，能少处理哪些协作问题？')}${button('structure',0,'查看产品目录')}`;
      if(s.tab===2){
        const down=affected(s.off),x=sv[s.svc];
        return `<div class="f-row"><b>关闭 ${s.off.length}　连带 ${down.size-s.off.length}　其余 ${sv.length-down.size}</b>${button('reset',0,'复原')}</div>
          <div class="f-services">${sv.map((o,i)=>button('svc',i,(s.off.includes(o.name)?'关 ':down.has(o.name)?'连 ':'')+o.name,i===s.svc,down.has(o.name)?'class="lost"':'')).join('')}</div>
          <div class="f-row">${button('off',0,s.off.includes(x.name)?'恢复所选':'关闭所选')}${button('basis',0,'依赖依据')}<b>${h(x.name)}</b></div>
          <p>${h(x.provides.join('、'))} · ${s.off.includes(x.name)?'主动关闭':down.has(x.name)?'推算失效':'未受波及'}</p>
          ${line('04e77e5 · 含可选 GPU。按依赖递推，功能为教学概括，nginx → web 为推断。未实际停服。')}`;
      }
      if(s.tab===3){
        const extra=['冻结期间仍执行删除操作','权限为何未拦下，报道未详','扩大经过待核','线上数据库遭删除，条数说法不一','用权限与钩子拦截，交人确认'];
        const cols=s.incExtra?[...incidents.cols,{id:'C-08',name:'Replit · 报道',cells:extra}]:incidents.cols;
        return `${tabs('stage',['触发','潜伏','放大','暴露','防线'],s.stage)}
          <div class="f-events">${cols.map(c=>`<article><small>${h(c.id+'　'+c.name)}</small><p>${h(c.cells[s.stage])}</p></article>`).join('')}</div>
          <div class="f-row">${button('more',0,'＋ C-08',s.incExtra)}${button('basisInc',0,'原表与来源')}${line('甲一 · 环节为教学划分')}</div>`;
      }
      const ms=s.ms||[],max=Math.max(.001,...ms);
      return `<h2>末尾多一个 b，匹配要用多久？</h2><p><code>(a+)+$</code>　输入为 n 个 a 加一个 b。</p>
        <div class="f-row">n = <output>${s.n}</output><input data-field="n" type="range" aria-label="最大长度" min="10" max="25" value="${s.n}">${button('time',0,'计时')}</div>
        <div class="f-times">${ms.map((m,i)=>`<span style="--length:${100*m/max}%">${i+10}　${m.toFixed(2)} ms</span>`).join('')}</div>
        ${line(ms.length?'本机测量 '+s.when+'。读数受精度与运行环境影响。':'C-06 的教学简例，非原规则。按 n 从 10 到所选长度逐次测量。')}`;
    }
    trail(p){
      let a=[p];
      const summary=[1,2,3].map(n=>{
        a=[...new Set(a.flatMap(children))];
        return '第 '+n+' 层 '+a.length+' 包';
      });
      return `<p>${summary.join('　')}</p>${line('从当前包向下逐层去重。点“进入所选包”逐支核对。')}`;
    }
    edit(el){if(el.dataset.field==='n'){this.querySelector('output').textContent=el.value;this.querySelector('.f-times').replaceChildren();}}
    act(k,v){
      const s=this.s;
      if(['svc','stage','kid'].includes(k))return this.set({[k]:+v});
      if(k==='n')return this.set({n:+v,ms:[]});
      if(k==='time'){
        const ms=[],re=/(a+)+$/;
        for(let i=10;i<=Math.min(25,s.n);i++){const t=performance.now();re.test('a'.repeat(i)+'b');ms.push(performance.now()-t);}
        this.set({ms,when:new Date().toLocaleString('zh-CN')});
      }
      if(k==='more')this.set({incExtra:!s.incExtra});
      if(k==='basisInc')readLines(this,'扩充甲一 · 案例出处',D.cases.cards.filter(c=>['C-03','C-04','C-05','C-06','C-08'].includes(c.id)).map(c=>c.id+' '+c.title+' '+c.source+' '+c.access));
      if(k==='off')this.set({off:toggle(s.off,sv[s.svc].name)});
      if(k==='reset')this.set({off:[]});
      if(k==='basis'){
        const x=sv[s.svc];
        sheet(this,x.name+' 的依据',()=>`${line('docker-compose.yml 未列 depends_on。下列关系据配置或说明整理。')}
          <p>${h(x.role)}</p>${x.depends_on.map(d=>`<p>→ ${h(d.service)} · ${h(d.basis_status)}</p>${line(d.basis)}`).join('')||'本表未列出依赖。'}${line(D.services.source)}`);
      }
      if(k==='deep')this.set({deep:!s.deep});
      if(k==='root')this.set({path:[],kid:0});
      if(k==='up')this.set({path:s.path.slice(0,-1),kid:s.path.at(-1)});
      if(k==='into')this.set({path:[...s.path,s.kid||0],kid:0});
      if(k==='r2')readLines(this,'R-02 · cargo tree --depth 1',D.recordings['R-02'].files['cargo-tree-depth1.txt'].split('\n'));
      if(k==='structure')readLines(this,'562e87e · 目录摘录',['dezoomify-rs','AGENTS.md','Cargo.toml　Cargo.lock','dezoomify-core/　核心库','src/　命令行外壳','tests/　benches/　testdata/','.github/workflows/','CI.yml　live-compat.yml','optimized-builds.yml']);
    }
  }

  const AUD = [['C 端（个人消费者）', '双击就能装的安装包；图形界面与使用引导', '新版 dezoomify 的网页与桌面应用'], ['D 端（开发者与专业人员）', '源码、发布到软件包仓库的库；他们自己配环境', 'dezoomify-rs：命令行，从发布页或 Homebrew 安装'], ['B 端（企业与组织）', '采购、合规、安全等产品以外的因素影响很大（本讲不展开）', 'eScriptorium：机构部署的平台']];
  const STACK = [['数据分析、机器学习', 'Python 生态几乎足以胜任', ['data']], ['服务器端', '高并发、轻量服务多用 Go；大型企业系统多用 Java；想前后端统一，可选 TypeScript（Node.js）', ['server']], ['游戏与工业软件', '多用 .NET 平台（以 C# 为主）；大型游戏与重度引擎依赖 C++', []], ['高性能模块、库、嵌入式', 'C、C++ 或 Rust，以便精确控制内存与硬件', ['cli', 'cross']], ['图形界面（桌面）', 'TypeScript＋HTML／CSS 的 Electron（成熟）或 Tauri（轻量）；兼顾美观与性能可考虑 Qt＋QML、Avalonia、Flutter', ['gui', 'cross']], ['移动端', '跨平台首选 Flutter 或 React Native；深度依赖系统特性时用原生', ['cross']], ['极致轻量', '不讲究美观时，直接调用系统原生接口（例如 Windows API 加 GDI 自绘界面），或做成命令行、终端界面', ['cli']]];
  const NEEDS = [['cli', '命令行工具'], ['gui', '要有图形界面'], ['cross', '要跨平台分发'], ['data', '要处理数据'], ['server', '要放在服务器上给多人用']];

  function hits(need){return STACK.map(row=>row[2].some(tag=>need.includes(tag)));}
  class Audience extends First {
    start(){return {tab:0,aud:1,need:['cli','cross'],row:3};}
    from(){return '2.1–2.2 · 图 3　静态材料与筛选';}
    labels=['受众','技术栈','三代工具'];
    words(){return this.s.tab===1?['框架','生态','静态类型','Electron','Flutter']:['受众','技术栈','上线'];}
    view(){
      const s=this.s,m=D.recordings['R-03'];
      if(!s.tab){
        const a=AUD[s.aud],name=['dezoomify-web.png',null,'escriptorium-gitlab.png'][s.aud];
        const src=m.images.find(x=>x.endsWith('/'+name));
        return `${tabs('aud',['个人 C','开发者 D','组织 B'],s.aud)}
          <div class="f-split"><section><small>${a[0]}</small><h2>${a[2]}</h2><p>${a[1]}</p>
          ${line('讲义 2.1　政府与公共机构（G）也要考虑采购与合规，本讲从略。')}</section>
          ${src?`<figure><img src="${src}" alt="${name}"><figcaption>R-03 · 2026-12-02　${s.aud?'GitLab 项目页，未进入平台':'新版首页'} ${button('zoom',0,'分区看图')}</figcaption></figure>`:
            `<section class="f-code"><code>dezoomify-rs --version<br>dezoomify-rs 2.20.0</code><p>R-01 · Linux　源码编译</p>${button('r1',0,'查 D02 原记录')}</section>`}</div>`;
      }
      if(s.tab===2)return `<h2>同一个下载需求，入口怎样变了？</h2><div class="f-life">${['前身 · 在线版','dezoomify-rs','新版 · dezoomify'].map((n,i)=>`<article><small>0${i+1}</small><h3>${n}</h3>${['从网页提交图像网址。','以 Rust 实现，在终端选择分辨率。仓库已归档。','沿用下载器代码，重新提供网页入口。'][i]}</article>`).join('')}</div>${line('据讲义导入及乙〇。新版页面见 R-03。选择时还要看维护、文档、测试和分发条件。')}`;
      const matches=hits(s.need),n=matches.filter(Boolean).length;
      return `<div class="f-row">${NEEDS.map(([k],i)=>`<label><input type="checkbox" data-field="${k}" ${s.need.includes(k)?'checked':''}>${['命令行','图形界面','跨平台','数据','服务器'][i]}</label>`).join('')}</div>
        <div class="f-split f-stack"><div class="f-options">${STACK.map(([label],i)=>button('row',i,(matches[i]?'✓ ':'')+label,i===s.row,matches[i]?'class="hit"':'')).join('')}</div>
        <section><small>相关 ${n} / 7　·　${matches[s.row]?'此行相关':'此行未选中'}</small><h2>${STACK[s.row][0]}</h2><p>${STACK[s.row][1]}</p></section></div>
        ${line('✓ 满足任一勾选条件。对应关系为教学概括，可逐行查全表。')}`;
    }
    act(k,v){
      if(k==='aud'||k==='row')return this.set({[k]:+v});
      if(k==='r1')return readLines(this,'D02 · R-01 版本与用法',replay('R-01.cast').slice(0,6));
      if(k==='zoom')return zoom(this,this.querySelector('figure img').getAttribute('src'));
      const need=toggle(this.s.need,k),visible=hits(need);
      this.set({need,row:visible[this.s.row]?this.s.row:Math.max(0,visible.indexOf(true))});
    }
  }
  // 同一页的旧入口 D23 直接到事故表。其余页面沿用原导航。
  function alias(event){
    if(location.hash!=='#D23' && !event.newURL?.endsWith('#D23') && !(event.type==='DOMContentLoaded'&&window.w12Incident))return;
    history.replaceState(null,'','#D03');
    const deck=document.querySelector('deck-container');
    if(deck?.go)deck.go('D03');
    const page=document.querySelector('w12-deps');
    if(page?.set)page.set({tab:3,word:''});
    else store.set('first:D03',{...store.get('first:D03',{}),tab:3});
  }
  window.addEventListener('hashchange',alias,true);
  window.addEventListener('DOMContentLoaded',alias,true);
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-entry=concepts]');
    const page=document.querySelector('deck-slide.current .f-lab');
    // 末五页和从概念表跳到的首见页，顶栏直接往返 D22。
    if(el&&page&&!page.classList.contains('endpage')&&document.querySelector('deck-container')?.returnTo?.concepts!==page.pid){
      e.stopPropagation();
      dictionary(page,page.s.word||page.words()[0]);
    }
  },true);
  for(const [tag,component] of Object.entries({map:MapPage,tile:TilePage,try:TryPage,deps:Dependencies,stack:Audience}))
    register('w12-'+tag,component);
})();
