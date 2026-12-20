// 候选，未经教师确认。独立入口只使用目录索引。课件在跟随原链接时加载。
export function directory({weeks,tasks},matches,changeQuery){
  const el=id=>document.getElementById(id);
  const week=w=>weeks.find(x=>x.w===w);
  const pages=weeks.flatMap(x=>x.list), key=p=>p.w+'/'+p.id;
  const get=k=>pages.find(p=>key(p)===k);
  const list=el('list'), query=el('query'), filter=el('filter');
  const tag=(name,cls,text)=>{
    const item=document.createElement(name);
    item.className=cls;
    item.textContent=text;
    return item;
  };
  const span=(cls,text)=>tag('span',cls,text);
  const link=(a,p)=>{
    a.href='week'+p.w+'/#'+p.id;
    a.dataset.route=key(p);
    return a;
  };
  const showResume=()=>{
    let p;
    try{p=get(localStorage.getItem('aihis:last:v1'));}catch{}
    const a=el('resume');
    a.hidden=!p;
    if(p){
      link(a,p);
      a.textContent='继续上次 '+key(p);
      a.title=p.title;
    }
  };
  const defaults=()=>({tab:'weeks',group:'',w:'',q:'',start:0,source:'',focus:'',beforeSearch:null});
  const restore=()=>{
    let s=history.state?.directory;
    if(!s&&location.hash==='#return'){
      try{s=JSON.parse(sessionStorage.getItem('aihis:directory:v1'));}catch{}
    }
    const d=defaults();
    if(!s||!['weeks','tasks'].includes(s.tab))return d;
    d.tab=s.tab;
    if(typeof s.group==='string'&&(s.tab==='weeks'?week(s.group):/^[0-4]$/.test(s.group)))d.group=s.group;
    if(week(s.w))d.w=s.w;
    if(typeof s.q==='string')d.q=s.q.slice(0,80);
    if(Number.isSafeInteger(s.start)&&s.start>0)d.start=s.start;
    if(get(s.source))d.source=s.source;
    const origin=s.beforeSearch;
    if(d.q.trim()&&origin&&typeof origin==='object'){
      d.beforeSearch={
        w:week(origin.w)?origin.w:'',
        start:Number.isSafeInteger(origin.start)&&origin.start>=0?origin.start:0,
        source:get(origin.source)?origin.source:''
      };
    }
    if(typeof s.focus==='string')d.focus=s.focus;
    return d;
  };
  let state=restore(), size=1;
  query.value=state.q;
  function save(departing=false){
    // 自由检索词只随当前标签的返回位置保留，不放入网址、跨标签记录或网络请求。
    try{history.replaceState({directory:{...state}},'',location.pathname+location.search);}catch{}
    if(departing)try{sessionStorage.setItem('aihis:directory:v1',JSON.stringify(state));}catch{}
  }
  function move(change,focus='heading'){
    state={...state,...change,focus};
    query.value=state.q;
    draw(focus);
  }
  function reset(tab){
    move({...defaults(),tab});
  }
  function cancelSearch(){
    move(changeQuery(state,''),'query');
  }
  function up(){
    if(state.source)return move({source:''},'from-'+state.source);
    if(state.q.trim())return cancelSearch();
    if(state.group)return move({group:'',start:0,w:''},'group-'+state.group);
  }
  function detail(p){
    const meta=week(p.w), block=tag('div','detail','');
    block.append(tag('h3','',key(p)+'　'+p.title),
      tag('p','',meta.title+(p.section?' · '+p.section:'')),
      tag('p','','随课件提供　'+meta.supplied),
      tag('p','','可选材料　'+meta.local+'　·　'+meta.needs),
      tag('p','','目录依据　第 '+Number(p.w)+' 周演示页表第 '+(meta.list.indexOf(p)+1)+' 项'+
        (p.old.length?'，原 '+p.old.join('、')+' 并入 '+p.id:'')));
    const a=link(tag('a','primary','打开 '+p.id+' →'),p);
    a.id='open-source';
    block.append(a);
    return block;
  }
  function pageRow(p){
    const item=tag('div','item','');
    const a=link(tag('a','row',''),p);
    a.id='go-'+key(p);
    const title=span('title',p.title);
    if(p.old.length)title.append(span('old','原 '+p.old.join('、')));
    a.append(span('code',key(p)),title);
    const source=tag('button','source','来源');
    source.id='from-'+key(p);
    source.setAttribute('aria-label',key(p)+' 来源');
    source.onclick=()=>move({source:key(p)});
    item.append(a,source);
    return item;
  }
  function groupRow(x){
    const b=tag('button','group','');
    b.id='group-'+x.group;
    b.onclick=()=>move({group:x.group,w:'',start:0});
    if(x.w)b.append(span('num',x.w));
    b.append(span('topic',x.label));
    if(x.prompt)b.append(span('prompt',x.prompt));
    b.append(span('count',x.count+' 页'),span('go','→'));
    return b;
  }
  function draw(focus){
    const {tab,group,q,w,source}=state;
    const search=!!q.trim(), byWeek=tab==='weeks', groups=!group&&!search;
    const selection=byWeek?week(group):null;
    const record=get(source);
    el('weeks').setAttribute('aria-pressed',!search&&byWeek);
    el('tasks').setAttribute('aria-pressed',!search&&!byWeek);
    el('clear').hidden=!q;
    el('up').hidden=groups&&!record;
    el('up').textContent=record?'← 返回':search?'← 取消':byWeek?'← 周次':'← 任务';
    el('heading').textContent=record?'材料来源与运行条件':search?'全课检索':
      groups?(byWeek?'课堂目录':'从研究任务开始'):byWeek?selection.title:tasks[Number(group)][0];
    el('hint').textContent=groups?'第一、二周尚未开放':'按周号与页号定位 · 来源可回查';
    filter.hidden=!!record||groups||(!search&&byWeek);
    showResume();
    let data=search?pages.filter(p=>matches(p,q)):groups?
      (byWeek?weeks.map(x=>({...x,group:x.w,label:x.title.split(' · ')[1],count:x.list.length})):
        tasks.map(([label,prompt],i)=>({label,prompt,group:String(i),count:pages.filter(p=>p.task===i).length}))):
      byWeek?selection.list:pages.filter(p=>p.task===Number(group));
    if(!filter.hidden){
      filter.hidden=data.length===0;
      const options=[new Option('全部周次',''),...weeks.filter(m=>data.some(p=>p.w===m.w))
        .map(m=>new Option('第 '+Number(m.w)+' 周',m.w))];
      filter.replaceChildren(...options);
      if(options.some(opt=>opt.value===w))filter.value=w;
      else state.w='';
      if(state.w)data=data.filter(p=>p.w===state.w);
    }
    const empty=!data.length;
    const prev=el('prev'), next=el('next');
    prev.hidden=next.hidden=!!record||empty;
    list.className=record||empty?'one':groups?tab:'pages';
    list.replaceChildren();
    const phone=innerWidth<=620, columns=groups&&byWeek&&innerWidth>880?2:1;
    // 为最长的页题和旧号留两到三行。换尺寸仍以所选条目为锚点。
    const rowMin=phone?(groups?78:92):groups?(byWeek?61:65):57;
    const limit=groups?(byWeek?6:5):8;
    size=Math.max(1,Math.min(limit,Math.floor(list.clientHeight/rowMin)))*columns;
    const chosen=data.findIndex(x=>groups?'group-'+x.group===focus:['from-'+key(x),'go-'+key(x)].includes(focus));
    const index=chosen>=0?chosen:Math.min(state.start,Math.max(0,data.length-1));
    const start=state.start=Math.floor(index/size)*size;
    const end=Math.min(start+size,data.length);
    const subset=data.slice(start,end);
    const lines=record||empty?1:Math.ceil(subset.length/columns);
    list.classList.toggle('short',!record&&!empty&&lines<3);
    list.classList.toggle('single',!record&&!groups&&data.length===1);
    list.style.setProperty('--lines',lines);
    if(record)list.append(detail(record));
    else if(empty){
      const block=tag('div','detail','');
      block.append(tag('h3','','没有找到对应页'),tag('p','','请换一个页题中的词，或输入周号和页号，如 08/D12。'));
      const retry=tag('button','primary','清空再查');
      retry.onclick=cancelSearch;
      block.append(retry);
      list.append(block);
    }else{
      list.append(...subset.map(groups?groupRow:pageRow));
      if(!groups&&data.length===1){
        const p=data[0], meta=week(p.w);
        const context=tag('div','context','');
        context.append(tag('p','',meta.title+(p.section?' · '+p.section:'')),
          tag('p','','随课件提供　'+meta.supplied),tag('p','','运行条件　'+meta.needs));
        list.append(context);
      }
    }
    const unit=groups?(byWeek?' 周':' 项'):' 页';
    const range=groups&&byWeek?'第 '+Number(subset[0].w)+'–'+Number(subset.at(-1).w)+' 周':
      (start+1)+'–'+end+' / '+data.length+unit;
    el('status').textContent=record?key(record):empty?'0 页':groups&&byWeek?
      range+' · 共 '+pages.length+' 页':data.length<=size?'共 '+data.length+unit:range;
    prev.hidden=next.hidden=!!record||data.length<=size;
    prev.disabled=start===0;
    next.disabled=end===data.length;
    if(focus){
      let target=el(focus);
      if(!target||target.disabled||target.hidden)target=el('heading');
      target.focus({preventScroll:true});
    }
    save();
  }
  el('weeks').onclick=()=>reset('weeks');
  el('tasks').onclick=()=>reset('tasks');
  el('up').onclick=up;
  el('clear').onclick=cancelSearch;
  el('prev').onclick=()=>move({start:Math.max(0,state.start-size)},'prev');
  el('next').onclick=()=>move({start:state.start+size},'next');
  filter.onchange=()=>move({w:filter.value,start:0},'filter');
  function search(){
    if(state.q===query.value)return;
    Object.assign(state,changeQuery(state,query.value),{focus:'query'});
    draw();
  }
  query.addEventListener('input',e=>{if(!e.isComposing)search();});
  query.addEventListener('compositionend',search);
  document.addEventListener('keydown',e=>{
    if(e.isComposing||e.keyCode===229||e.altKey||e.metaKey||e.ctrlKey)return;
    if(e.key==='Escape'&&!el('up').hidden){e.preventDefault();up();return;}
    if(e.target===query||e.target===filter)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      const button=el(e.key==='ArrowLeft'?'prev':'next');
      if(!button.hidden&&!button.disabled){e.preventDefault();button.click();}
    }
  });
  document.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(!a||!a.id)return;
    state.focus=a.id;
    save(true);
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)draw(state.focus);});
  window.addEventListener('resize',()=>draw(document.activeElement.id||undefined));
  draw(state.focus);
}
