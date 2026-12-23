/* 候选，未经教师确认。第八周 3.4—4.1。 */
(() => {
  'use strict';
  const W=window.W8, B=window.W8L, G=window.W8L4;
  const {register,esc:e,download,store}=window.Deck;
  const {Opening,words,btn,group,select,line,box,band,split}=window.W8Opening;
  Object.assign(words,{
    度分布:'按度数分组，看每组有多少个节点。',连通分量:'组内任意两点有路可达，组间不通。',
    共现网络:'以同篇或同段出现为连边依据。连边不保证有往来。',
    地名表:'一条记录把名称、时期、隶属和位置联系起来。',坐标误差:'标记的位置与目标位置可能相差多远。',
    坐标参照系:'解释一组坐标所依据的基准和规则。不同基准下同一对数值可能指向不同地点。'
  });
  const row=(...parts)=>`<div class="o-row">${parts.join('')}</div>`;
  const strip=(...parts)=>`<div class="i-strip">${parts.join('')}</div>`;
  const title=t=>`<h3>${t}</h3>`, lead=t=>`<p class="i-call">${t}</p>`;
  const cap=t=>`<div class="o-caption">${t}</div>`, go=(k,t)=>btn(k,'',t,null,'i-go');
  const table=(h,rs)=>`<table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rs.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const field=(k,t,v,attr='')=>`<label class="o-select"><span>${t}</span><input aria-label="${t}" data-field="${k}" value="${e(v)}" ${attr}></label>`;
  const seed=v=>field('seed','种子',v,'type="number" min="1" max="4294967195"');
  const cut=(v,n)=>Math.min(Math.max(0,(+v||0)|0),Math.max(0,n-1));
  const turn=(k,i,n,u='段')=>n<2?'':row(btn(k,Math.max(0,i-1),'上一'+u,null,'','prev'),`${i+1} / ${n}`,btn(k,Math.min(n-1,i+1),'下一'+u,null,'','next'));
  const excerpt=(s,k,t,len=72,paint=e)=>{
    const a=split(t||'暂无内容。',len),i=cut(s[k],a.length);
    return `<p class="i-text">${paint(a[i])}</p>`+turn(k,i,a.length);
  };
  const pick=(k,label,items,v)=>select(k,label,items.map((x,i)=>[i,x]),v);
  const num=v=>Number(v).toFixed(3);
  const pub=()=>W.Pack.pub()||{};
  const label=m=>({toy7:'七人小网 · 构造',padgett:'佛罗伦萨婚姻网','cbdb-wanggui-excerpt':'王珪 · 节录 30 行','cbdb-wanggui':'王珪 · 本机全表','wang2022-shenzong':'神宗朝亲属网','raisanyo-1797':'頼山陽 · 公开',meishi:'梅颸 · 本机','pepys-1660-01':'Pepys · 公开'})[m.id]||m.title||m.id;
  const mat=(kind,id)=>select('mat','材料',W.Mat.list(kind).filter(m=>kind==='network'||m.passages?.length).map(m=>[m.id,label(m)]),id);
  const graph=m=>W.graph(m,{directed:false,allNodes:true});
  const noMat=s=>mat('network',s.mat)+lead('这份材料未载入，请重新导入或另选。');
  class Page extends Opening {
    setup(){this.classList.add('inquiry','evidence');}
    render(){
      if(!this.tabs[+this.s.tab])this.s.tab=0;
      super.render();
    }
    update(k,v){
      if(k==='seed')v=String(Math.max(1,Math.min(4294967195,Math.trunc(+v)||1)));
      super.update(k,v);
    }
  }
  // 保留缺失值，避免把没有可比较边的一次重连画在零点。
  function measure(g,s){
    if(s.metric!=='same')return W.stats(g).avgCC;
    const value=id=>g.nodes[g.index.get(id)]?.attrs?.[s.attr];
    const valid=v=>v!=null&&String(v).trim()!=='';
    const pairs=g.edges.filter(x=>valid(value(x.s))&&valid(value(x.t)));
    return pairs.length?pairs.filter(x=>String(value(x.s))===String(value(x.t))).length/pairs.length:null;
  }
  function simulate(g,s){
    const vals=[];let swaps=0;
    for(let i=0;i<100;i++){
      const r=W.rewire(g,+s.seed+i);swaps+=r.swaps;
      const v=measure(r,s);if(v!=null)vals.push(v);
    }
    return {vals,swaps:swaps/100};
  }
  function histogram(vals,actual){
    const min=Math.min(...vals,actual),max=Math.max(...vals,actual),bins=Array(10).fill(0);
    const pct=x=>max===min ? 0.5 : (x-min)/(max-min);
    vals.forEach(v=>bins[Math.min(9,Math.floor(10*pct(v)))]++);
    return `<div class="v-hist">${bins.map(n=>`<span style="height:${100*n/Math.max(1,...bins)}%"><b>${n||''}</b></span>`).join('')}<i style="left:${pct(actual)*100}%"></i></div>`+
      cap(max===min?'所有读数相同':`${num(min)} 至 ${num(max)} · 橙线为原网，柱上为张数`);
  }
  const signature=(m,s)=>JSON.stringify([m.id,m.edges.map(r=>[r.s,r.t]),m.nodes?.map(n=>[n.id,n.attrs?.[s.attr]]),s.metric,s.attr,s.seed]);
  // 课堂例逐名排位，留足右侧题签空间。重连复用原坐标。
  const families={
    Pazzi:[24,22],Salviati:[177,22],Acciaiuoli:[345,22],
    Ginori:[44,80],Medici:[195,80],Barbadori:[345,80],
    Albizzi:[24,138],Tornabuoni:[177,138],Castellani:[345,138],
    Guadagni:[57,196],Ridolfi:[207,196],Peruzzi:[381,196],
    Lamberteschi:[24,254],Bischeri:[177,254],Strozzi:[345,254]
  };
  class Compare extends Page {
    setup(){
      super.setup();
      this.addEventListener('node-choice',ev=>{
        const block=ev.target.closest('.netwrap');
        if(block)block.querySelector('output').textContent=ev.detail==null?'':String(ev.detail);
      });
    }
    initial={mat:'toy7',metric:'cc',attr:'',seed:'20261102'};
    tabs=['结构','分布','重连','对照','来源'];
    terms=['密度','度分布','连通分量','聚类系数','零模型'];
    // 仅在内存缓存本次材料。刷新时从当前材料与种子实算，不把边表复制进存储。
    update(k,v){
      if(['seed','metric','attr','mat'].includes(k))this.s.sampled=false;
      if(k==='mat')Object.assign(this.s,{attr:'',degPage:0,source:0,edge:0,card:0});
      if(k==='run'){this.s.sampled=true;this.cache=null;return this.save();}
      if(k==='edge')this.s.source=0;
      super.update(k,v);
    }
    view(tab){
      const s=this.s,m=W.Mat.get(s.mat);if(!m)return noMat(s);
      const g=graph(m),st=W.stats(g),{n,m:size,cc,comp}=st;
      const top=mat('network',m.id);
      if(!n)return top+lead('没有有效节点。');
      const coords=n>300?null:m.id==='toy7'?B.toyP(g):m.id==='padgett'?g.nodes.map(x=>families[x.id]):B.posFor(g,'D11|'+m.id,{w:510,h:280});
      const plot=(net,key)=>coords?W.drawGraph(net,coords,{key:'D11|'+key+encodeURIComponent(m.id),w:510,h:280,labels:n<=8||m.id==='padgett'?'all':'none',arrows:false}).replace(/<button[^>]*data-net="table"[\s\S]*?<\/span>/,'<output aria-live="polite"></output>').replace(/<div class="netinfo"[\s\S]*$/,'</div>'):line('超过 300 点，仅列计算结果。');
      if(tab==='结构'){
        const ps=n<=2500?W.pathStats(g):null;
        const info=cap('无向 · 同一对点只计一次')+title(`${n} 点　${size} 边`)+
          lead(n>1?`密度　${size} / ${n*(n-1)/2} ≈ ${num(st.density)}`:'只有一点，不比较密度。')+
          line(`平均度 ${num(st.avgDeg)} · ${comp.count} 个连通分量，最大 ${comp.sizes[0]} 点`)+
          line(ps?`可达点对平均距离 ${num(ps.avg)} · 直径 ${ps.diameter}`:'超过 2500 点，不算距离。')+
          line(m.id==='toy7'?`丙有三个邻点，仅甲乙相连。聚类系数为 1 / 3 ≈ ${cc[g.index.get('丙')].toFixed(2)}。`:`平均聚类系数 ${num(st.avgCC)}，度不足 2 记零。`);
        return top+box(plot(g,'base'),info);
      }
      if(tab==='分布'){
        const h=Object.entries(st.hist),max=Math.max(...Object.values(st.hist)),i=cut(s.degPage,Math.ceil(h.length/5));
        return top+box(title('同样的度，有几个点？')+lead(`度为 1　${st.hist[1]||0} / ${n}`)+line(`最大度 ${Math.max(...st.deg)}。`+(size&&Math.max(...st.deg)===size?'所有边都连着同一点。先看建网方式。':'柱长按人数最多的一组作比较。')),
          h.slice(i*5,i*5+5).map(([k,v])=>`<div class="i-bar">度 ${k}${band(v,max)}<span>${v} 点</span></div>`).join('')+turn('degPage',i,Math.ceil(h.length/5),'组'));
      }
      if(tab==='来源'){
        const edges=m.edges||[],i=cut(s.edge,edges.length),r=edges[i],c=m.card||{};
        return top+box(cap(e(W.Mat.origin(m.id)))+title(e(label(m)))+excerpt(s,'card',[c.author,c.version,c.location,c.unit,c.source,c.license,m.title].filter(Boolean).join(' · '),64),
          !r?line('没有边。'):cap('原表第 '+(i+1)+' 条')+title(e(r.s)+' — '+e(r.t))+turn('edge',i,edges.length,'条')+excerpt(s,'source',[r.type,r.ref||'此行未列出处。'].filter(Boolean).join(' '),48));
      }
      const attrs=[...new Set(g.nodes.flatMap(x=>Object.keys(x.attrs||{})))].filter(k=>!['lat','lng'].includes(k));
      const actual=measure(g,s),ready=s.sampled&&actual!=null;
      if(tab==='对照'){
        if(!ready)return top+lead('先在“重连”生成一组网络。')+btn('tab','2','去重连');
        const r=W.rewire(g,+s.seed);
        const describe=(name,net)=>cap(`${name} · ${size} 边 · ${s.metric==='cc'?'平均聚类':'同属性'} ${measure(net,s)==null?'无有效边':num(measure(net,s))}`)+plot(net,name);
        return top+box(describe('原网',g),describe('第一张',r))+line(`每个点的度不变。这次成功交换 ${r.swaps} 次。`);
      }
      let output=lead('先选指标，再打乱连线。');
      if(actual==null)output=lead(attrs.length?'请选择有可比记录的属性。':'节点表没有可比较的属性。')+line('两端属性都已知，才计入分母。');
      if(ready){
        const key=signature(m,s);
        if(this.cache?.key!==key)this.cache={key,...simulate(g,s)};
        const {vals,swaps}=this.cache,ge=vals.filter(v=>v>=actual-1e-12).length;
        output=cap(`原网 ${num(actual)} · 100 张中 ${vals.length} 张可比`)+histogram(vals,actual)+
          lead(`${ge} 张不低于原网`)+line(`每张平均成功交换 ${+swaps.toFixed(2)} 次。`+(swaps?'这是本次模拟的频数。':'未能重连，不能据此判断。'));
      }
      return top+box(group('metric',[['cc','平均聚类'],['same','同属性比例']],s.metric)+
        (s.metric==='same'&&attrs.length?select('attr','属性',[['','请选择'],...attrs.map(a=>[a,a])],s.attr):'')+
        seed(s.seed)+go('run','生成 100 张随机网络')+line(`保持各点度数。每张尝试交换 ${size*10} 次。`),output);
    }
  }
  register('compare-lab',Compare);

  const rels=['来访','拜访','送行','同行','雇用或役使','书信','馈赠','同席','其他','待判'];
  const diaries=[
    ['春水',25582,83,2072,342],['梅颸',20384,169,1066,330]
  ];
  const ratio=(a,b)=>`${a} / ${b.toLocaleString('en-US')} = ${(a*100/b).toFixed(2)}%`;
  function counts(which){
    const data=diaries.map(([name,events,f,m,u])=>[name,ratio(f,f+m+u),ratio(f,f+m),u,events]);
    const [name,,f,m,u]=diaries[which];
    return box(cap('JBDB · 2026-11-02 · 标为女性的比例')+table(['日记','全部有效编号','已标性别'],data.map(([t,a,b])=>[t,`<b>${a}</b>`,b]))+
      line('按编号去重，排除作者、−1 和空号。事件条数不作分母。'),
      group('diary',[[0,'春水'],[1,'梅颸']],which)+title(`《${name}日記》· ${data[which][4].toLocaleString('en-US')} 条事件`)+
      cap(`女 ${f}　男 ${m}　未标 ${u}`)+`<div class="v-share"><i style="width:${100*f/(m+f+u)}%"></i><i style="width:${100*m/(m+f+u)}%"></i></div>`+
      line('《梅颸日記》有 31 行空号。旧表将它们合计为一人，得 1,566。剔除后为 1,565。')+
      line('两部日记的起讫和记事习惯不同。比例差距从何而来？'));
  }
  const csvCell=x=>'"'+String(x??'').replace(/^(?=\s*[=+@-])/,"'").replaceAll('"','""')+'"';
  function passage(s){
    const m=W.Mat.get(s.mat)||(!W.Mat.get('meishi')&&s.mat==='meishi'?W.Mat.get('raisanyo-1797'):null);
    const ps=m?.passages||[],p=ps.find(x=>x.id===s.pid)||ps.find(x=>x.classroom)||ps.find(x=>x.ednotes?.length)||ps[0];
    if(!p)return {};
    const key=JSON.stringify([m.id,p.id]);
    const rows=s.rows[key]||(['meishi','raisanyo-1797','pepys-1660-01'].includes(m.id)?s.rows[p.id]:null)||[];
    return {m,p,key,rows,dia:m.id==='meishi'?'頼静':m.diarist||'日记作者'};
  }
  function diaryCSV({m,p,rows,dia}){
    return '\uFEFF'+[['材料','段号','日期','出处','起点','称呼','关系','学生性别判读','首次出现字符序（从1起）'],...rows.map(r=>
      [m.id,p.id,p.wareki,p.page,dia,r.who,r.rel,r.gender,offset(p.text,r.who)||'未定位'])].map(x=>x.map(csvCell).join(',')).join('\r\n');
  }
  function offset(text,w){
    const i=text.indexOf(w);return i<0?0:[...text.slice(0,i)].length+1;
  }
  const short=(t,n=14)=>[...t].length>n?[...t].slice(0,n).join('')+'…':t;
  function diaryGraph(dia,rows,index){
    const names=[...new Set(rows.map(x=>x.who))],i=names.indexOf(rows[index].who),part=names.slice(Math.floor(i/5)*5,Math.floor(i/5)*5+5);
    return `<svg viewBox="0 0 380 195" class="v-star" role="img" aria-label="从日记作者到所选称呼，本组最多五项">
      ${part.map((w,j)=>{const y=98+(j-(part.length-1)/2)*38;return `<path d="M86,92 L205,${y-6}" stroke="${w===rows[index].who?'#af4a26':'#789b98'}" stroke-width="3"/><circle cx="205" cy="${y-6}" r="6" fill="#095f5b"/><text x="220" y="${y}">${e(short(w,7))}</text>`;}).join('')}
      <text x="4" y="98">${e(short(dia,4))}</text></svg>`;
  }
  class Diary extends Page {
    initial={mat:'meishi',pid:'BS09',rows:{},pick:'',gender:'不明',rel:'待判',crop:'0',diary:1};
    tabs=['录文','关系','核读','图九','页影','候选'];
    terms=['节点','边表','细读'];
    setup(){
      super.setup();
      this.addEventListener('mouseup',ev=>{
        const sel=window.getSelection();
        if(ev.target.closest('[data-src]')&&sel?.toString().trim())this.update('who',sel.toString().trim());
      });
    }
    render(){
      super.render();
      const im=this.querySelector('.v-photo img');
      if(im){
        const fit=()=>{if(im.naturalWidth)im.parentElement.style.aspectRatio=im.naturalWidth+' / '+im.naturalHeight*(1-this.s.crop/100);};
        if(im.complete)fit();else im.onload=fit;
      }
    }
    async runNER({key,p}){
      const job=this.job={key,busy:true};this.render();
      try{
        const result=await window.W8Live.ner(p.text,['person','personal name']);
        job.result=result;
      }catch(err){
        job.failed=/fetch|network|http|load|import/i.test(err.message)?'载入失败':'运行失败';
      }
      finally{job.busy=false;if(this.job===job)this.render();}
    }
    update(k,v){
      const s=this.s,ctx=passage(s),{key,p,rows}=ctx;
      if(k==='mat'||k==='pid'){
        if(this.job?.busy)window.W8Live?.cancelNer();
        this.job=null;this.error='';
        Object.assign(s,{pick:'',part:0,idx:0,ev:0,ref:0,person:0,nerRow:0});
        if(k==='mat')s.pid='';else if(ctx.m)s.mat=ctx.m.id;
      }
      if(k==='who'||k==='locate'){
        const name=k==='who'?v:rows[+v]?.who;
        if(!name)return;
        const n=offset(p.text,name);
        s.part=Math.floor(Math.max(0,n-1)/68);s.pick=name;s.tab=0;
        this.error=n?'':'录文中未找到这个称呼。';this.save();
        this.querySelector?.('[data-field=pick]')?.focus({preventScroll:true});return;
      }
      if(k==='add'||k==='del'){
        const name=s.pick.trim(),next=rows.slice();
        this.error='';
        if(k==='del')next.splice(+v,1);
        else if(!name||!p.text.includes(name)||[...name].length>32)this.error='请从本条照录 1 至 32 字。';
        else if(rows.some(x=>x.who===name&&x.rel===s.rel))this.error='该称呼与关系已登记。';
        else{next.push({who:name,rel:s.rel,gender:s.gender});s.pick='';s.tab=1;}
        s.idx=cut(k==='del'?+v:next.length-1,next.length);
        s.rows={...s.rows,[key]:next};this.save();
        if(!this.error)this.querySelector?.('[data-o=tab][aria-pressed=true]')?.focus({preventScroll:true});
        return;
      }
      if(k==='csv')return download(ctx.m.id+'_'+p.id+'_边表.csv',diaryCSV(ctx),'text/csv');
      if(k==='ev')s.ref=0;
      if(k==='ner'){s.nerRow=0;return this.runNER(ctx);}
      if(k==='cancel'){this.job=null;window.W8Live?.cancelNer();this.error='已取消识别。';return this.save();}
      if(k==='zoom'){
        const d=document.createElement('dialog'),img=this.querySelector('.v-photo').cloneNode(true);
        d.className='v-zoom';d.append(img);d.insertAdjacentHTML('beforeend','<button>返回录文页影</button>');
        d.onclick=()=>d.close();d.onclose=()=>d.remove();document.body.append(d);d.showModal();return;
      }
      this.error='';super.update(k,v);
    }
    view(tab){
      const s=this.s,{m,p,key,rows,dia}=passage(s);
      if(tab==='图九')return counts(+s.diary);
      if(!p)return mat('events',s.mat)+line('这份日记未载入，请换材料。');
      const local=m.id==='meishi',japan=m.id==='raisanyo-1797';
      const top=strip(mat('events',m.id),select('pid','条目',m.passages.map(x=>[x.id,x.id]),p.id));
      const place=`${e(p.wareki)} · ${e(local?'全書本 p.'+p.page:japan?'印页 '+p.page:p.page||p.id)}`;
      const loc=cap(place);
      if(tab==='录文'){
        const list=(p.persons||[]).filter(x=>p.text.includes(x)),i=cut(s.person,Math.ceil(list.length/3));
        const paint=txt=>s.pick?txt.split(s.pick).map(e).join('<mark>'+e(s.pick)+'</mark>'):e(txt);
        return top+box(loc+`<div data-src>${excerpt(s,'part',p.text,68,paint)}</div>`+
          row(...list.slice(i*3,i*3+3).map(w=>btn('who',w,e(short(w,8)),w===s.pick)))+turn('person',i,Math.ceil(list.length/3),'组')+
          line((s.mat!==m.id?'本机材料包未导入，现读頼山陽。':'')+(japan&&p.id==='RS08'?'“謁”即拜访。括注出自编者。':'选取或照录原文称呼。')),
          field('pick','称呼',s.pick,'data-write maxlength="64"')+strip(select('rel','关系',rels.map(x=>[x,x]),s.rel),select('gender','性别',['不明','女','男'].map(x=>[x,x]),s.gender))+
          row(go('add','记入边表'),`本条 ${rows.length} 行`)+line(this.error||'性别由学生判读。“數子”可记一个称呼，人数待考。'));
      }
      if(tab==='关系'){
        if(!rows.length)return top+loc+lead('这条日记尚未登记关系。')+btn('tab','0','去录文');
        const i=cut(s.idx,rows.length),r=rows[i],names=new Set(rows.map(x=>x.who));
        return top+box(diaryGraph(dia,rows,i)+line(`${rows.length} 条边 · ${names.size} 种称呼，图中每组最多五种。`),
          loc+turn('idx',i,rows.length,'行')+title(e(dia)+' → '+e(r.who))+cap(`${e(r.rel)} · 学生判读 ${e(r.gender)} · 首见字符序 ${offset(p.text,r.who)||'未定位'}`)+
          row(btn('locate',i,'回原句'),btn('del',i,'删本行'),go('csv','导出 CSV')));
      }
      if(tab==='核读'){
        const data=local?W.Pack.local()?.jbdb?.same_day?.find(x=>x.passage===p.id)?.events||[]:p.ednotes||[];
        const i=cut(s.ev,data.length),d=data[i];
        const text=d?local?[d.notes,...(d.sources||[]).map(z=>`来源 ${z.source} · ${z.page||'页码未列'}`),...(d.persons||[]).map(z=>z.name)].join(' / '):d.anchor+' · '+d.note:'本条未附相应记录。';
        return top+box(loc+excerpt(s,'part',p.text,68)+line('本条登记　'+(rows.length?e(short(rows.map(r=>r.who).join('、'),23)):'暂无')),
          cap(local?'JBDB 同日事件':japan?'《偉人日記》编者注':'Wheatley 编本注')+turn('ev',i,data.length,'条')+excerpt(s,'ref',text,58)+
          line(local&&p.id==='BS09'?'同日书信无法证明赴京行程已收入数据库。':japan&&p.id==='RS08'?'编者比定为姫井元哲。辨认身份与判断关系各据哪几个字？':'注释可以帮助辨人，仍须读当天记事。'));
      }
      if(tab==='页影'){
        const src=m.images?.[p.image];
        return top+(!src?loc+line('这条材料未附页影，可回录文核读。'):box(
          `<div class="v-photo"><img alt="${e(p.id)} 页影" src="${e(src)}"></div>`,loc+
          field('crop','藏页脚 '+s.crop+'%',s.crop,'type="range" min="0" max="30"')+go('zoom','放大页影')+line('只改变显示范围，原图保留。')));
      }
      const job=this.job?.key===key?this.job:null,r=job?.result,i=cut(s.nerRow,r?.spans.length||0),a=r?.spans[i];
      return top+box(loc+line('GLiNER multi v2.1 · fp16 · WASM。首次从 Hugging Face 载入约 580 MB，仅在浏览器识别。')+
        (job?.busy?go('cancel','取消识别'):go('ner','识别人物候选')),
        `<div class="nerbox">${r?cap(e(r.model))+line(`${r.seconds} 秒 · 阈值 ${r.threshold} · ${r.spans.length} 个候选`):lead(job?.busy?'正在识别…':job?.failed?'模型'+job.failed+'，请手工核读。':this.error||'先读原文，再比候选。')}${a?turn('nerRow',i,r.spans.length,'项')+btn('who',a.text,e(short(a.text))+' · '+a.score+' → 回文')+line('仅回填称呼，须核读后登记。'):''}</div>`);
    }
  }
  register('diary-lab',Diary);

  // 只修正本页展示版本，不改用作历史模型输入的原始练习。
  const epitaph=()=>String(W.Mat.text('practice2')?.text||'').replace('李氏，以七月','李氏，以嘉祐三年七月');
  const {people,stated}=G.LISHI;
  const pairs=people.flatMap((a,i)=>people.slice(i+1).map(b=>{
    const r=stated.find(([x,y])=>(x===a&&y===b)||(x===b&&y===a));
    return {a,b,rel:r?.[2],quote:r?.[3]};
  })).sort((a,b)=>Number(!!b.rel)-Number(!!a.rel));
  function web(mark,all){
    const P=people.map((_,i)=>[186+132*Math.sin(i*2*Math.PI/9),147-118*Math.cos(i*2*Math.PI/9)]);
    const xy=x=>P[people.indexOf(x)];
    return `<svg viewBox="0 0 372 292" class="v-web" role="img" aria-label="${all?'同篇共现三十六对':'据文编码九对'}">${pairs.filter(p=>p.rel||all).map(p=>{
      const [x,y]=xy(p.a),[u,v]=xy(p.b);
      return `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" stroke="${p.rel?'#12655e':'#bda384'}" stroke-width="${p.rel?3:1.5}" />`;
    }).join('')}${people.map((name,i)=>`<text x="${P[i][0]}" y="${P[i][1]+6}" fill="${[mark.a,mark.b].includes(name)?'#a43c16':'#163437'}">${name}</text>`).join('')}</svg>`;
  }
  const degrees=g=>W.adjacency(g,true).out.map(x=>x.size);
  const topFive=values=>values.map((_,i)=>i).sort((a,b)=>values[b]-values[a]||a-b).slice(0,5);
  function removal(g,s){
    const fn=s.metric==='btw'&&g.nodes.length<=400?W.betweenness:degrees;
    const base=fn(g),top=topFive(base),stay=top.map(()=>0),rand=W.rng(+s.seed);
    for(let i=0;i<+s.reps;i++){
      const gg={...g,edges:g.edges.filter(()=>rand()>=s.p/100)};
      const next=topFive(fn(gg));
      top.forEach((x,j)=>{if(next.includes(x))stay[j]++;});
    }
    return {base,top,stay,rate:stay.reduce((a,b)=>a+b,0)/(+s.reps*top.length)};
  }
  function ranks(xs){
    const order=xs.map((v,i)=>[v,i]).sort((a,b)=>a[0]-b[0]),result=[];
    for(let i=0;i<xs.length;){
      let j=i+1;while(j<xs.length&&order[j][0]===order[i][0])j++;
      for(let k=i;k<j;k++)result[order[k][1]]=0.5*(i+j-1);
      i=j;
    }
    return result;
  }
  function correlation(a,b){
    const A=ranks(a),B=ranks(b),mid=(a.length-1)/2;
    let cross=0,va=0,vb=0;
    for(let i=0;i<a.length;i++){
      const u=A[i]-mid,v=B[i]-mid;cross+=u*v;va+=u*u;vb+=v*v;
    }
    return va&&vb?cross/Math.sqrt(va*vb):null;
  }
  function curve(g,s){
    const rand=W.rng(+s.seed+99),base=[degrees(g),W.clustering(g)];
    return [10,30,50,70,90].map(p=>{
      const a=[[],[]];
      for(let i=0;i<10;i++){
        const gg={...g,edges:g.edges.filter(()=>rand()>=p/100)};
        [degrees(gg),W.clustering(gg)].forEach((v,j)=>{
          const r=correlation(base[j],v);if(r!=null)a[j].push(r);
        });
      }
      return [p+'%',...a.map(q=>q.length?num(q.reduce((x,y)=>x+y)/q.length)+' ('+q.length+')':'无定义')];
    });
  }
  // 用去标点文本定位，显示仍按原有标点。前后段从同一字符边界切开。
  function original(text,quote){
    const chars=[...text],offsets=[];
    chars.forEach((c,i)=>{if(!/[\s，。、：；「」“”！？]/.test(c))offsets.push(i);});
    const i=offsets.map(j=>chars[j]).join('').indexOf(quote);
    if(i<0)return null;
    const a=offsets[i],b=offsets[i+[...quote].length-1]+1;
    const L=Math.max(0,a-32),R=Math.min(chars.length,b+36);
    const pages=[];
    for(let j=L;j>0;j-=72)pages.unshift(e(chars.slice(Math.max(0,j-72),j).join('')));
    const hit=pages.length;
    pages.push(e(chars.slice(L,a).join(''))+'<mark>'+e(chars.slice(a,b).join(''))+'</mark>'+e(chars.slice(b,R).join('')));
    for(let j=R;j<chars.length;j+=72)pages.push(e(chars.slice(j,j+72).join('')));
    return {pages,hit,start:a+1};
  }
  function sourcePanel(s,bio,quote,back){
    const text=bio?W.Mat.text('songshi_w7')?.text:epitaph();
    const src=original(text||'',quote);
    const i=src?cut(s.leaf??src.hit,src.pages.length):0;
    const body=src?`<p class="i-text">${src.pages[i]}</p>`+turn('leaf',i,src.pages.length):line('本段没有定位到引文。');
    return box(cap(bio?'《宋史》卷三一二 · 王珪传':'王珪《華陽集》卷五十一 · 李氏墓志')+body,
      line(bio?'第七周公开节录 · 维基文库，底本未注明。':'四库本节录 · 本课标点，纪年据 CADAL 06049130 第 105 幅补。')+
      (src?cap('引文起于节录第 '+src.start+' 个字符（含标点、换行）'):'')+
      row(src&&i!==src.hit?btn('leaf',src.hit,'回标记处'):'',go('inspect',back)));
  }
  function evidenceNav(s,k){
    if(k==='inspect'){s.inspect=!s.inspect;s.leaf=null;s.only=false;s.listPage=0;s.notePage=0;return true;}
    if(['tab','dir','sel','run'].includes(k)){s.inspect=false;s.leaf=null;}
    return false;
  }
  function wangRows(s,remove=false){
    const full=W.Mat.get('cbdb-wanggui'),m=full||W.Mat.get('cbdb-wanggui-excerpt');
    const rows=(m?.edges||[]).filter(r=>!remove||!W.MEMORIAL.includes(r.type)),i=cut(s.listPage,rows.length),r=rows[i];
    return box(cap('王珪 · '+(full?'本机全表':'公开节录')+' · '+(m?.edges?.length||0)+' 行')+
      (r?title('原表第 '+e(r.row??i+1)+' 行')+line(e([r.s,r.type,r.t].join(' · ')))+turn('listPage',i,rows.length,'行'):line('材料未载入。')),
      line(remove?'已去掉纪念文字，余 '+rows.length+' 行。':'核对关系类型及出处。')+
      excerpt(s,'notePage',r?.ref||'此行未列出处。',52)+go('inspect',remove?'返回判断':'返回复算'));
  }
  class Verify extends Page {
    initial={mat:'wang2022-shenzong',p:'20',reps:'50',seed:'1',metric:'deg',judge:'',dir:'back',rule:'all'};
    tabs=['墓志','原文','删边','相关','判断'];
    terms=['共现网络','边','度','聚类系数'];
    update(k,v){
      if(evidenceNav(this.s,k))return this.save();
      if(k==='listPage')this.s.notePage=0;
      if(k==='rule'&&v==='stated'&&+this.s.pair>=9)this.s.pair=0;
      super.update(k,v);
    }
    view(tab){
      const s=this.s,all=s.rule==='all',choices=all?pairs:pairs.filter(x=>x.rel);
      const i=cut(s.pair,choices.length),pair=choices[i];
      const choose=pick('pair','人物',choices.map(p=>p.a+' — '+p.b),i);
      if(tab==='墓志')return box(web(pair,all),
        group('rule',[['all','同篇共现 36'],['stated','据文编码 9']],s.rule)+
        title('同一组九人，相差 27 对')+choose+
        (pair.rel?cap('据文判读 · '+pair.rel)+`<p class="i-text">${e(pair.quote)}</p>`:lead('只见共现，未编入九对。'))+
        line('绿线据文编码，浅线只见共现。未单列两女。“余”指王珪，“文肅公”指鄭戩。'));
      if(tab==='原文')return box(cap('王珪《華陽集》卷五十一 · 练习二')+
        title('《丹陽郡夫人李氏墓誌銘》')+excerpt(s,'part',epitaph(),70)+
        line('四库本电子录文，本课标点。纪年据 CADAL 06049130 第 105 幅补。'),
        choose+cap(pair.rel||'未单列关系')+line(pair.quote||'两人同时出现在这篇墓志，能据此断定两人交往吗？')+
        line('“子五人”统领后面五个名字。亲属关系由课件据句意编码。'));
      if(tab==='判断'){
        const D=G.D14_DIRS.find(a=>a[0]===s.dir)||G.D14_DIRS[0];
        if(s.inspect)return D[0]==='sens'?wangRows(s,true):sourcePanel(s,D[0]==='indep',D[0]==='indep'?'珪以文學進':'又有姻好之舊','返回判断');
        return box(group('dir',G.D14_DIRS.map(([k,n])=>[k,n]),D[0])+title(D[1])+line(D[2])+line(D[3])+(D[4]?go('inspect',({back:'读李氏墓志',sens:'查保留行',indep:'读王珪传'})[D[0]]):''),
          cap('哪些边可以算作生前交往？')+`<textarea rows="3" data-write data-field="judge" aria-label="我的判断">${e(s.judge)}</textarea>`+line('随机删边测不出材料只来自一方文集造成的偏差。'));
      }
      const m=W.Mat.get(s.mat);if(!m)return noMat(s);
      const g=graph(m),n=g.nodes.length,top=mat('network',m.id);
      if(!n||!g.edges.length)return top+line('没有可删的边。');
      if(tab==='相关'){
        const key=JSON.stringify([s.seed,m.id,m.edges.map(x=>[x.s,x.t]),n]);
        if(this.corr?.key!==key)this.corr={key,rows:curve(g,s)};
        return top+box(title('删边前后的排名有多像？')+seed(s.seed)+line('参照 Ryan 与 Ahnert（2021）的思路模拟。斯皮尔曼等级相关越接近 1，排序越相似。')+
          line('各跑十次，括号内为有效次数。若所有人的值相同，相关系数无定义。'),
          table(['删边概率','度','局部聚类'],this.corr.rows));
      }
      const {base,top:ids,stay,rate}=removal(g,s);
      return top+box(
        cap(`${n} 点 · ${g.edges.length} 边 · 保留所有点`)+
        field('p','删边概率 '+s.p+'%',s.p,'type="range" min="0" max="80" step="5"')+
        strip(pickReps(s.reps),seed(s.seed))+
        (n>400?line('超过 400 点，只按度排。'):group('metric',[['deg','度'],['btw','介数']],s.metric))+
        line('每条边独立删去。并列按原节点顺序取。'),
        lead(`原前 ${ids.length} 名平均保留 ${+(rate*100).toFixed(1)}%`)+
        table(['节点','原值','保留次数'],ids.map((x,j)=>[e(g.nodes[x].label),+base[x].toFixed(2),stay[j]+' / '+s.reps])));
    }
  }
  const pickReps=v=>select('reps','次数',['20','50','100'].map(x=>[x,x]),v);
  register('verify-lab',Verify);

  function medici(m,answer){
    const g=graph(m),idx=g.index.get('Medici'),next=[...W.adjacency(g,true).out[idx]].map(i=>g.nodes[i].id);
    const sub=graph({nodes:g.nodes.filter(x=>x.id!=='Medici'),edges:g.edges.filter(r=>r.s!=='Medici'&&r.t!=='Medici')});
    const listed=[...answer.matchAll(/\(Medici,\s*([A-Za-z]+)\)/g)].map(x=>x[1]);
    return {next,listed,extra:listed.filter(x=>!next.includes(x)),sizes:W.components(sub).sizes,
      btw:W.betweenness(g)[idx],n:g.nodes.length,m:g.edges.length};
  }
  const flags=txt=>G.FIVE.map(a=>a[3].test(txt));
  const taskText=(s,r)=>s.mine??r.bad??'';
  class Agent extends Page {
    initial={run:'agent_bad_padgett',step:'0',section:'code'};
    tabs=['改写','对照','运行','回答','复算'];
    terms=['度','介数中心度','连通分量'];
    update(k,v){
      const s=this.s;
      if(evidenceNav(s,k))return this.save();
      if(k==='listPage')s.notePage=0;
      if(k==='only'){s.only=!s.only;s.listPage=0;return this.save();}
      if(k==='run'){s.step=0;s.truth=0;s.part=0;s.end=0;}
      if(['run','step','section'].includes(k))s.chunk=0;
      if(k==='append'){
        const item=G.FIVE[+v],tasks=pub().texts.agent_tasks;
        const mine=taskText(s,tasks).trim();
        if(!mine.includes(item[2]))s.mine=mine+'\n'+item[2]+'。';
        return this.save();
      }
      if(k==='read'){s.minePage=0;s.read=!s.read;return this.save();}
      if(k==='reset')s.mine=pub().texts.agent_tasks.bad;
      if(k==='check'||k==='reset')return this.save();
      if(k==='task')s.goodPage=0;
      super.update(k,v);
    }
    view(tab){
      const s=this.s,P=pub(),R={...P.runs,...W.Pack.local()?.extra?.runs};
      const keys=Object.keys(R).filter(k=>k.startsWith('agent_')),id=R[s.run]?s.run:keys[0],run=R[id];
      if(!run)return line('未载入运行记录。');
      const pubTask=P.texts.agent_tasks,mine=taskText(s,pubTask),h=flags(mine);
      const top=select('run','课前回放',keys.map(k=>[k,(/cbdb/.test(k)?'王珪 · 本机':'婚姻网')+(/bad/.test(k)?' · 原提法':' · 补充后')]),id);
      if(tab==='改写'&&s.read)return box(cap('我的提法 · 分段核读')+excerpt(s,'minePage',mine,90),
        lead('关键词命中并不保证要求明确。')+line('按五项逐句检查，再和保存的提示对照。')+go('read','返回改写'));
      if(tab==='改写')return box(cap('教学构造 · 点选补句，仅查措辞')+
        `<textarea aria-label="我的提法" rows="8" data-write data-field="mine">${e(mine)}</textarea>`+
        row(go('check','检查措辞'),btn('read','','分段读'),btn('reset','','恢复例题')),
        title(`命中 ${h.filter(Boolean).length} / 5 项`)+G.FIVE.map(([,n,d],i)=>row(btn('append',i,(h[i]?'✓ ':'＋ ')+n,h[i]),line(d))).join(''));
      if(tab==='对照'){
        const second=W.Pack.local()?.extra?.agent_tasks_cbdb,tasks=s.task==='cbdb'&&second?second:pubTask;
        return (second?group('task',[['padgett','婚姻网'],['cbdb','王珪']],tasks===second?'cbdb':'padgett'):'')+
          box(cap('原提法')+excerpt(s,'badPage',tasks.bad,70)+line('“重要”以什么为准？'),
            cap('补充后 · 原提示')+excerpt(s,'goodPage',tasks.good,80)+line('检查有无说明算法、取舍、出处、反事实和判断范围。'));
      }
      const fin=run.final||'',calls=run.calls||[],i=cut(s.step,calls.length),c=calls[i];
      if(tab==='运行'){
        if(!c)return top+line('没有调用记录。');
        const texts={task:run.task,code:c.code||c.reply,output:[c.result?.stdout,c.result?.stderr].filter(Boolean).join('\n')};
        const t=texts[s.section]||'这一步没有该项输出。';
        const chunks=String(t).match(/[^\n]{1,48}|\n/g)||[''];
        const sections=[];let page='';
        for(const piece of chunks){
          if(page.length+piece.length>94||(piece==='\n'&&page.split('\n').length>=5)){sections.push(page);page='';}
          page+=piece;
        }
        if(page)sections.push(page);
        const j=cut(s.chunk,sections.length);
        return top+box(cap('Qwen3-4B-Instruct-2507 · 已保存')+
          pick('step','步骤',calls.map(x=>`第 ${x.step} 步 · ${x.forced_final?'限步收尾':x.code?'写代码':'作答'}`),i)+
          title(`${c.seconds} 秒 · ${c.result?'返回码 '+c.result.returncode:'未执行代码'}`)+
          line(`${e(run.date?.slice(0,10))} · ${e(run.model?.key)} · 指纹 ${e(run.model?.sha256?.slice(0,12))}`),
          group('section',[['task','提示'],['code','代码或回复'],['output','输出']],s.section)+
          `<pre>${e(sections[j])}</pre>`+turn('chunk',j,sections.length));
      }
      const local=/cbdb/.test(id);
      if(tab==='回答'){
        const tests=G.TRUTH[local?'cbdb':'padgett'],j=cut(s.truth,tests.length);
        return top+box(cap('最终回答 · 旧记录')+excerpt(s,'part',fin,74),
          cap('关键词定位 · 不判正误')+turn('truth',j,tests.length,'项')+title(e(tests[j][0]))+
          line(tests[j][1].test(fin)?'找到相似字串，请核对语境。':'未命中此模式。')+
          line('即使分量数命中，最大分量的大小也要独立重算。'));
      }
      if(s.inspect){
        if(local)return top+wangRows(s);
        const edges=P.materials.padgett.edges;
        const rs=edges.map(({s,t},i)=>[i+1,s,t]).filter(([,a,b])=>!s.only||a==='Medici'||b==='Medici');
        const n=Math.ceil(rs.length/5),j=cut(s.listPage,n);
        return top+box(cap('Padgett · 15 个家族 · 原表 '+edges.length+' 条婚姻边')+
          table(['行','家族甲','家族乙'],rs.slice(5*j,5*j+5).map(([index,a,b])=>[index,e(a),e(b)]))+turn('listPage',j,n,'组'),
          cap('NetworkX · florentine_families_graph')+
          line('按原边表顺序编号。两列地位相同，任一列含 Medici 就计入。')+
          row(btn('only','',s.only?'显示全部 20 条':'只看 Medici',!!s.only),go('inspect','返回复算')));
      }
      if(local)return top+title('王珪 · 按行核验')+line('核行数、重复、类型及缺失出处。婚姻网的算法与人名不适用于本表。')+go('inspect','读关系行');
      const a=medici(P.materials.padgett,fin);
      return top+box(cap(`Padgett · ${a.n} 个家族 · ${a.m} 条婚姻边`)+title(`Medici 的度 ${a.next.length} · 介数 ${a.btw}`)+
        line(a.next.join('、'))+lead('删点后各分量　'+a.sizes.join('、'))+line('保留孤点，介数未归一。'),
        cap('与本次回答逐项比对')+(a.listed.length?
          title(`列举 ${a.listed.length} 对，原表不见 ${a.extra.length} 对`)+line('错列 '+e(a.extra.join('、')||'无'))+
          excerpt(s,'end',fin.slice(fin.lastIndexOf('删除')),62):
          title(`度归一化　${a.next.length} / ${a.n-1} ≈ ${num(a.next.length/(a.n-1))}`)+line(e(fin)))+go('inspect','查原边表'));
    }
  }
  register('agent-lab',Agent);


  // 教学构造与真实记录完全分开，只有真实编号进入共享选择。
  const samples=[['甲县','甲县署',1],['乙州','乙州治',2],['丙山','',0]];
  function coverage(it,yr){
    const rows=it.q.map(q=>G.tgGet(q,yr));
    const complete=rows.every(x=>Array.isArray(x?.placenames)&&!(+x['count of total results']>x.placenames.length));
    const options=G.cands(it,yr);
    return {options,bin:!complete?'未查全':!options.length?'无对应':options.length===1?'唯一匹配':'多个候选'};
  }
  function bins(yr){
    const summary={'唯一匹配':[],'多个候选':[],'无对应':[],'未查全':[]};
    for(const it of G.D16_ITEMS)summary[coverage(it,yr).bin].push(it.name);
    return summary;
  }
  function annotate(s,k,v){
    if(k==='yr'){
      s.byYear={...s.byYear,[s.yr]:s.pick};s.pick=s.byYear[v]||{};s.yr=v;
    }
    if(k==='choose')s.pick={...s.pick,[s.sel]:v};
    if(k==='skip')s.notPlace={...s.notPlace,[s.sel]:!s.notPlace[s.sel]};
  }
  class Gazetteer extends Page {
    initial={yr:'1050',sel:'開封',pick:{},notPlace:{},byYear:{},demo:'1',bin:'未查全'};
    tabs=['原句','对账','候选','上图'];
    terms=['地名表','坐标误差','坐标参照系'];
    setup(){
      super.setup();
      const show=this.onShow;
      this.onShow=()=>{show();G.ensureTG(this.s.yr);};
      if(this.closest('.current'))G.ensureTG(this.s.yr);
    }
    // 装配课页时节点会暂离文档。由当前挂载的组件接收进度，避免在移动时退订。
    onQueryProgress(yr){
      if(!this.s||yr!==this.s.yr)return;
      if(this.closest('.current')){
        if(+this.s.tab===3||!G.tgStatus(yr).pending)this.render();
      }else this.dirty=true;
    }
    async query(items){
      if(this.busy)return;
      const yr=this.s.yr;this.busy=true;this.status='正在查询…';this.render();
      let ok=0,fail=0;
      for(const q of new Set(items.flatMap(it=>it.q))){
        try{await G.tgFetch(q,yr);ok++;}catch{fail++;}
      }
      this.busy=false;this.status=`${yr||'不限年'} · 成功 ${ok}，失败 ${fail}。${fail?'保留已有结果。':''}`;
      this.render();
    }
    update(k,v){
      const s=this.s;
      if(evidenceNav(s,k))return this.save();
      if(k==='query')return this.query(G.D16_ITEMS.filter(it=>it.name===s.sel));
      if(k==='all')return this.query(G.D16_ITEMS);
      if(k==='sel'||k==='yr'){s.option=0;s.ref=0;}
      if(k==='yr'){this.status='';s.demoPick='';}
      if(['choose','yr','skip'].includes(k)){
        annotate(s,k,v);this.save();
        if(k==='choose')this.querySelector?.('[data-field=option]')?.focus({preventScroll:true});
        return;
      }
      if(k==='demo')s.demoPick='';
      super.update(k,v);
    }
    view(tab){
      const s=this.s,it=G.D16_ITEMS.find(x=>x.name===s.sel)||G.D16_ITEMS[0];
      const place=select('sel','地名',G.D16_ITEMS.map(x=>[x.name,x.name]),it.name);
      const top=strip(place,group('yr',[['1050','1050 年'],['','不限年']],s.yr));
      const {options,bin}=coverage(it,s.yr),id=s.pick[it.name]??G.defaultPick(it,s.yr);
      const chosen=options.find(p=>p.sys_id===id),skip=s.notPlace[it.name];
      const q=cap('检索 '+it.q.join('、')+' · '+bin+' · '+options.length+' 条');
      const {pending,failed}=G.tgStatus(s.yr),left=bins(s.yr).未查全.length;
      const progress=pending&&left?'后台查询中，'+left+' 处未查全。':failed?'查询失败 '+failed+' 次，'+left+' 处未查全。':left?left+' 处未查全。':'';
      const state=line(this.status||progress||'可在线查 TGAZ 或从顶栏导入本机快照。');
      const load=row(go('query','查此名'),btn('all','','查全部 15 名'));
      if(tab==='原句'){
        if(s.inspect)return top+sourcePanel(s,it.src==='宋史',it.quote,'返回原句');
        const text=it.src==='宋史'?W.Mat.text('songshi_w7')?.text:epitaph();
        const plain=String(text||'').replace(/[\s，。、：；「」“”！？]/g,''),pos=plain.indexOf(it.quote);
        const context=pos>=0?e(plain.slice(Math.max(0,pos-14),pos))+'<mark>'+e(it.quote)+'</mark>'+e(plain.slice(pos+it.quote.length,pos+it.quote.length+17)):e(it.quote);
        return top+box(cap(it.src==='宋史'?'《宋史》卷三一二 · 王珪传':'王珪《華陽集》卷五十一 · 李氏墓志')+
          `<blockquote>${context}</blockquote>`+line('去标点对读 · '+it.kind)+
          btn('skip','',skip?'已排除 · 恢复为地点':'此处不指地点',!!skip),
          q+load+state+line(it.name==='魏'?'以大名府比定魏，仍有疑问。':it.name==='慶'?'简称易误配，暂不预选。':skip?'该名称不再用于选点。':'前缀相同，年代和层级是否相符？')+
          go('inspect',it.src==='宋史'?'回传文':'回墓志'));
      }
      if(tab==='对账'){
        const h=bins(s.yr),[name,example,count]=samples[+s.demo];
        const total=count===1&&!s.yr?2:count;
        return top+box(cap('TGAZ · 按编号去重')+select('bin','分组',Object.entries(h).map(([k,a])=>[k,`${k} · ${a.length} 处`]),s.bin)+
          line(h[s.bin]?.join('、')||'这组为空。')+load+state,
          cap('教学构造 · 不进入地图')+group('demo',samples.map(([x],j)=>[j,x]),s.demo)+
          title(name+' · '+['无对应','唯一匹配','多个候选'][total])+
          (total?row(...Array.from({length:total},(_,j)=>btn('demoPick',j,example+(j?' B':' A'),String(j)===s.demoPick))):line('未检得，仍需考订。'))+
          line(+s.demoPick<total&&s.demoPick!==''?'已选 '+example+(+s.demoPick?' B':' A'):'试换年份。未查全和无对应要分开。'));
      }
      if(tab==='候选'){
        const i=cut(s.option??options.indexOf(chosen),options.length),p=options[i];
        const picked=skip?'已排除':chosen?e(chosen.name)+' · '+e(id):id?'原选择暂不可用':'留空';
        const source=G.fromLive?.(p?.via,s.yr)?'在线结果':'本机快照';
        return top+box(q+load+state+title(picked)+line(it.name==='開封'?'传文作“知開封府”。若只查得县，能直接当府用吗？': '“魏”优先查大名，存疑。“慶”不预选。其余默认取首个有效点。'),
          p?pick('option','备选',options.map(x=>x.name+' · '+x.sys_id),i)+cap(`${source} · ${e(p.years)} · ${e(p['parent name']||'未列隶属')}`)+
          line(`${e(p['feature type'])} · ${e(p['object type'])} · ${G.okCoord(p)?'经 '+p.lng+' 纬 '+p.lat:'缺有效坐标'}`)+
          row(!skip&&G.okCoord(p)&&p['object type']==='POINT'?btn('choose',p.sys_id,'选此点',id===p.sys_id):line('此项不上图。'),btn('choose','','留空')):
          lead(bin==='未查全'?'尚未查全，不能判作无对应。':'已查，无对应。'));
      }
      const pts=Object.entries(G.gazetteerRef()).map(([name,p])=>({id:name,label:name,lng:p.lng,lat:p.lat,r_km:G.TYPE_R(p['feature type'],p['object type']),color:name===it.name?'#b14b28':'#095f5b'}));
      const point=pts.find(x=>x.id===it.name);
      const loading=left&&(pending||this.busy);
      const caption=left?(pts.length?'暂有 '+pts.length+' 个地名上图':loading?'正在查询地名':'结果不完整'):pts.length+' 个地名上图';
      return top+box(pts.length?G.mapSvg(pts,{key:'d16',w:460,h:302,labels:false}):lead(left?'资料未齐，暂不能判断点数。':'没有可用点，请核对候选。'),
        title(caption)+cap(e(it.name)+' · '+(skip?'已排除':point?`经 ${point.lng} 纬 ${point.lat}`:bin==='未查全'?'待查':'未落点'))+
        line('圈示误差为教学设值。县 5、州府军 15、路 150 公里。公开版未配置时不画底图。')+
        line(left?(this.busy?'正在查询…':progress):'保留原文位置。D17、D18 只读取当前可用点。')+
        row(btn('tab','2','查候选'),left&&!loading?go('all','重查 15 名'):''));
    }
  }
  register('gazetteer-lab',Gazetteer);
  window.W8Evidence={measure,simulate,passage,diaryCSV,counts,epitaph,pairs,removal,correlation,curve,medici,flags,coverage,bins,annotate};
})();
